// Each span keeps its measured vertices. Approach corridors follow connected street geometry.
const connections=LINK_DATA,approaches=[];
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
function prepareSpans(){
 const joints=new Map(),ends=[];
 for(const [id,[w,a]] of atlas.spans.entries())for(const point of [a[0],a.at(-1)]){storeBin(joints,point.join(','),id);ends.push([point,id])}
 // Repeated directed edges mark ramps that converge onto the same street.
 const shared=new Map();
 for(const row of connections)for(const [,path] of row)for(let j=1;j<path.length;j++){
  const key=path[j-1].join(',')+'>'+path[j].join(',');
  shared.set(key,(shared.get(key)||0)+1)
 }
 function register(id,line,radius,approach,linked=false){
  for(let j=1;j<line.length;j++){
   const [x,z,h]=line[j-1],[u,v,y]=line[j],dx=u-x,dz=v-z,L=hypot(dx,dz);
   if(L<.001)continue;
   const e={id,line,linked,start:line[j-1][3],x,z,h,dx,dz,L,radius,dh:y-h,approach,outer:j===line.length-1,first:j===1};
   for(let i=floor((min(x,u)-radius)/32);i<=floor((max(x,u)+radius)/32);i++)
   for(let k=floor((min(z,v)-radius)/32);k<=floor((max(z,v)+radius)/32);k++)storeBin(bridgeBins,i+k*1024,e)
  }
 }
 for(const [id,[width,line]] of atlas.spans.entries()){
  const radius=max(1.25,width*.5+.28);
  register(id,line,radius,false);
  for(let side=0;side<2;side++){
   const a=side?line.at(-1):line[0],b=side?line.at(-2):line[1];
   let pts=connections[id][side][1];
   if(!pts.length&&joints.get(a.join(',')).length>1)continue;
   let approx=false;
   // Adjacent carriageways can meet a common deck on separate centre lines.
   if(!pts.length){
    let norm=hypot(a[0]-b[0],a[1]-b[1])||1;
    const near=ends.filter(([q,i])=>{
     if(i===id||abs(q[2]-a[2])>.14||hypot(q[0]-a[0],q[1]-a[1])>min(1.4,radius*.6))return false;
     let other=atlas.spans[i][1],next=other[0]===q?other[1]:other.at(-2);
     return ((a[0]-b[0])*(next[0]-q[0])+(a[1]-b[1])*(next[1]-q[1]))>norm*hypot(next[0]-q[0],next[1]-q[1])*.93
    });
    if(near.length){pts=[near[0][0]];approx=true}
   }
   if(!pts.length){
    const l=hypot(a[0]-b[0],a[1]-b[1]);if(!l)continue;
    pts=[[a[0]+8*(a[0]-b[0])/l,a[1]+8*(a[1]-b[1])/l,a[2]]];approx=true
   }
   let chain=[[...a,0]],d=0,last=a;
   const delta=abs(regionHeight(a[0],a[1])-a[2]);
   let merge=-1,cursor=a,arc=0;
   for(let i=0;i<pts.length;i++){
    const q=pts[i];
    if(i&&shared.get(cursor.join(',')+'>'+q.join(','))>1&&arc<10&&merge<0)merge=arc;
    if(ends.some(([point,idx])=>idx!==id&&hypot(point[0]-q[0],point[1]-q[1],point[2]-q[2])<.012)){
     pts=pts.slice(0,i+1);break
    }
    arc+=hypot(cursor[0]-q[0],cursor[1]-q[1]);cursor=q
   }
   const lastPoint=pts.at(-1);
   const other=ends.find(([p,i])=>i!==id&&hypot(p[0]-lastPoint[0],p[1]-lastPoint[1],p[2]-lastPoint[2])<.012);
   if(other)pts=pts.slice(0,-1).concat([other[0]]);
   const limit=other?Infinity:merge>=0?merge+9:clamp(9+4*delta,9,24);
   outer:for(let p of pts){
    let L=hypot(p[0]-last[0],p[1]-last[1]);if(L<.01)continue;
    for(let j=1;j<=Math.ceil(L);j++){
     let k=j/Math.ceil(L),x=last[0]+(p[0]-last[0])*k,z=last[1]+(p[1]-last[1])*k,h=last[2]+(p[2]-last[2])*k;
     if(core(x,z)||!Number.isFinite(h)||abs(h-a[2])>9||solid(x,z))break outer;
     chain.push([x,z,h,d+k*L]);
     if(d+k*L>=limit&&!wet(x,z))break outer
    }
    d+=L;last=p
   }
   // A projected approach can end at a wall. Back up to the last clear exit.
   if(approx&&!other){
    function clearEnd([x,z]){
     for(let [u,v] of [[0,0],[.45,0],[-.45,0],[0,.45],[0,-.45]])if(wet(x+u,z+v)||solid(x+u,z+v))return false;
     return true
    }
    const exit=chain.findLastIndex(p=>p[3]>=2&&clearEnd(p));
    if(exit>0)chain.length=exit+1
   }
   const length=chain.at(-1)[3];
   if(length<.5&&!other||length===0)continue;
   for(const p of chain){
    if(other&&last===other[0])break;
    const f=merge>=0&&length>merge?ease((p[3]-merge)/(length-merge)):ease((p[3]/length-.18)/.82);
    p[2]+=(regionHeight(p[0],p[1])-.055-p[2])*f
   }
   chain.high=chain.some(([x,z,h])=>abs(h+.055-regionHeight(x,z))>max(2,1.2*radius));
   approaches.push({id,side,chain,radius,approx,linked:other&&last===other[0]?other[1]:null});
   register(id,chain,radius,true,!!other&&last===other[0])
  }
 }
}
// Hierarchical samples at true deck crossings. Do not merge neighbouring ramps.
function levelsAt(x,z){
 const levels=new Map();
 for(const e of bridgeBins.get(cell32(x,z))||[]){
  if(e.approach)continue;
  const u=x-e.x,v=z-e.z,t=clamp((u*e.dx+v*e.dz)/(e.L*e.L));
  const d=hypot(u-e.dx*t,v-e.dz*t);
  if(d>e.radius-.18||d>=(levels.get(e.id)?.d??Infinity))continue;
  levels.set(e.id,{id:e.id,d,y:e.h+t*e.dh+.055,yaw:atan2(e.dx,-e.dz)})
 }
 return Array.from(levels.values()).sort((a,b)=>b.y-a.y)
}
function shoulder(line,length,lateral,radius,drop){
 const t=length/line.at(-1)[3],u=lateral/(radius-.18);
 // Weight the blend by the local height, not the worst station of a long ramp.
 // Tall shoulders retain the slower transition, especially above the river.
 const steep=ease((abs(drop)/max(1,radius-.18)-.42)/.9);
 const end=.16+(line.high?.36:.12)*steep;
 const open=ease((t-.02-.04*steep)/max(.1,end-.02-.04*steep));
 return open*ease(u/max(.25,1-.72*ease((t-.56)/.38)))
}
function spanAt(x,z,reference){
 const entries=bridgeBins.get(cell32(x,z));if(!entries)return null;
 let best=null,score=Infinity;
 for(const e of entries){
  let u=x-e.x,v=z-e.z,k=(u*e.dx+v*e.dz)/(e.L*e.L);
  if(k<0&&e.first&&k*e.L<-.015||k>1&&e.outer&&(k-1)*e.L>.015)continue;
  let t=clamp(k),d=(u-t*e.dx)**2+(v-t*e.dz)**2;
  if(d>(e.radius-.18)**2)continue;
  // A round segment cap must never take over past the end of the whole polyline.
  if((k<0||k>1)&&e.approach){
   const tail=e.line.at(-1),prev=e.line.at(-2);
   if((x-tail[0])*(tail[0]-prev[0])+(z-tail[1])*(tail[1]-prev[1])>.0001)continue
  }
  let cost=d+(e.approach?.00001:0);
  // At stacked crossings preserve the level occupied by the walker.
  if(!e.approach&&Number.isFinite(reference)&&abs(e.h+e.dh*t+.055-reference)>.42)cost+=1e4;
  if(cost>=score)continue;
  best=e.h+e.dh*t+.055;
  if(e.approach&&!e.linked&&d>.00001&&!wet(x,z)){
   const drop=regionHeight(x,z)-best;
   const fade=shoulder(e.line,e.start+t*e.L,sqrt(d),e.radius,drop);
   if(fade>0)best+=drop*fade
  }
  score=cost
 }
 return best
}
function rampMeshes(){
 let groups=new Map();
 for(const {id,chain,radius,linked} of approaches){
  if(linked!==null&&linked<id&&approaches.some(r=>r.id===linked&&r.linked===id))continue;
  let key=floor(chain[0][0]/400)+64*floor(chain[0][1]/400);
  if(!groups.has(key))groups.set(key,{p:[],tag:[],uv:[],idx:[]});
  let {p,tag,uv,idx}=groups.get(key);
  for(let j=0;j<chain.length;j++){
   let a=chain[max(j-1,0)],b=chain[min(j+1,chain.length-1)],dx=b[0]-a[0],dz=b[1]-a[1],L=hypot(dx,dz)||1;
   let [x,z,h,length]=chain[j],k=p.length/3;
   const r=1-.18/radius;
   for(let i of [-1,-r,-.75*r,-.5*r,-.25*r,0,.25*r,.5*r,.75*r,r,1]){
    let X=x+i*radius*dz/L,Z=z-i*radius*dx/L;
    const drop=regionHeight(X,Z)-h-.055;
    const edge=linked!==null||wet(X,Z)?0:shoulder(chain,length,abs(i)*radius,radius,drop);
    p.push(X,h+.064+edge*drop,Z);
    tag.push(8,.39,.397,.39);uv.push(0,0)
   }
   if(j)for(let a=k-11;a<k-1;a++)idx.push(a,a+11,a+1,a+1,a+11,a+12)
  }
 }
 for(const {p,tag,uv,idx} of groups.values())chunks.push(mesh(p,tag,uv,idx))
}
