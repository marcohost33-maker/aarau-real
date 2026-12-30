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
   const pad=approach?(line.bank||0):0;
   const reach=radius+pad,loX=min(x,u)-reach,hiX=max(x,u)+reach,loZ=min(z,v)-reach,hiZ=max(z,v)+reach;
   const e={loX,hiX,loZ,hiZ,id,line,linked,start:line[j-1][3],x,z,h,dx,dz,L,radius,dh:y-h,approach,outer:j===line.length-1,first:j===1};
   for(let i=floor(loX/32);i<=floor(hiX/32);i++)
   for(let k=floor(loZ/32);k<=floor(hiZ/32);k++)storeBin(bridgeBins,i+k*1024,e)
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
   // Keep measured vertices and linked roads. On elevated estimates bound the
   // new longitudinal grade by the previous model's maximum on this same line.
   let envelopeLimit=0,oldY=chain[0][2],oldD=0;
   if(approx&&!other&&delta>1.5){
    for(const [x,z,h,s] of chain.slice(1)){
     const h0=h+(regionHeight(x,z)-.055-h)*ease((s/length-.18)/.82);
     envelopeLimit=max(envelopeLimit,abs(h0-oldY)/(s-oldD));oldD=s;oldY=h0
    }
   }
   for(const p of chain){
    if(other&&last===other[0])break;
    const f=approx&&delta>1.5?feather(p[3]/(length*.65),.075):merge>=0&&length>merge?ease((p[3]-merge)/(length-merge)):ease((p[3]/length-.18)/.82);
    p[2]+=(regionHeight(p[0],p[1])-.055-p[2])*f
   }
   if(envelopeLimit>0){
    for(let j=1;j<chain.length;j++){
     const p=chain[j],q=chain[j-1],step=envelopeLimit*(p[3]-q[3]);
     p[2]=clamp(p[2],q[2]-step,q[2]+step)
    }
    chain.at(-1)[2]=oldY;
    for(let j=chain.length-2;j>=1;j--){
     const p=chain[j],q=chain[j+1],step=envelopeLimit*(q[3]-p[3]);
     p[2]=clamp(p[2],q[2]-step,q[2]+step)
    }
   }
   chain.high=chain.some(([x,z,h])=>abs(h+.055-regionHeight(x,z))>max(2,1.2*radius));
   // A raised, inferred connector needs room to meet dry terrain laterally.
   // Never add walkable area or alter the span mask for a skirt.
   chain.bent=!approx&&!chain.high&&chain.every((p,i,c)=>!i||abs(p[2]-c[i-1][2])<=.40*(p[3]-c[i-1][3]))&&chain.some((p,i,c)=>{
    if(!i||i===c.length-1)return false;
    let a=c[i-1],b=c[i+1];
    return abs((p[0]-a[0])*(b[1]-p[1])-(p[1]-a[1])*(b[0]-p[0]))>1e-7
   });
   chain.bank=chain.high&&approx&&!other?.52:0;
   if(!approx&&!other&&length<radius&&delta<.8){
    chain.short=true;line[side?'skirtEnd':'skirtStart']=true
   }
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
function bankWidth(line,length){
 if(!line.bank)return 0;
 const t=length/line.at(-1)[3];
 return line.bank*ease(t/.24)*(1-ease((t-.50)/.40))
}
function shoulder(line,length,lateral,radius,drop){
 const t=length/line.at(-1)[3],u=lateral/(radius-.18+bankWidth(line,length));
 const steep=ease((abs(drop)/max(1,radius-.18)-.42)/.9);
 const end=.12+.04*steep;
 const taper=max(.25,1-.72*ease((t-.56)/.38));
 return (line.short?1:ease(t/end))*feather(u/taper,.115)
}
function spanAt(x,z,reference,withBank=false,contact=null){
 const entries=bridgeBins.get(cell32(x,z));if(!entries)return null;
 let winner,along=0,d2=0,score=Infinity,extra=false;
 for(const e of entries){
  if(x<e.loX||x>e.hiX||z<e.loZ||z>e.hiZ)continue;
  let u=x-e.x,v=z-e.z,k=(u*e.dx+v*e.dz)/(e.L*e.L);
  if(k<0&&e.first&&k*e.L<-.015||k>1&&e.outer&&(k-1)*e.L>.015)continue;
  let t=clamp(k),d=(u-t*e.dx)**2+(v-t*e.dz)**2;
  const outside=d>(e.radius-.18)**2;
  if(outside){
   if(!withBank||score<2e4||!e.approach||!e.line.bank||d>(e.radius-.18+bankWidth(e.line,e.start+t*e.L))**2)continue
  }
  // A round segment cap must never take over past the end of the whole polyline.
  if((k<0||k>1)&&e.approach){
   const tail=e.line.at(-1),prev=e.line.at(-2);
   if((x-tail[0])*(tail[0]-prev[0])+(z-tail[1])*(tail[1]-prev[1])>.0001)continue
  }
  let cost=(outside?2e4:0)+d+(e.approach?.00001:0);
  // At stacked crossings preserve the level occupied by the walker.
  if(!e.approach&&Number.isFinite(reference)&&abs(e.h+e.dh*t+.055-reference)>.42)cost+=1e4;
  if(cost>=score)continue;
  winner=e;along=t;d2=d;extra=outside;score=cost
 }
 if(!winner)return null;
 const e=winner,h=e.h+e.dh*along+.055;
 if(contact)contact.direct=!extra;
 if(extra&&(wet(x,z)||solid(x,z)))return null;
 // A sharp bend can switch from a short connector to the deck before the
 // outer edge. Match the crossfall on both sides of this shared seam.
 if(!e.approach&&d2>.00001&&(e.first&&e.line.skirtStart||e.outer&&e.line.skirtEnd)){
  const s=min(e.first&&e.line.skirtStart?along*e.L:Infinity,e.outer&&e.line.skirtEnd?(1-along)*e.L:Infinity);
  if(s<1.5&&!wet(x,z)){
   const g=regionHeight(x,z);
   return h+(g-h)*feather(sqrt(d2)/(e.radius-.18),.115)*(1-ease((s-.8)/.7))*(1-ease((abs(g-h)-.8)/.4))
  }
 }
 if(e.approach&&!e.linked&&d2>.00001&&(extra||!wet(x,z))){
  const g=regionHeight(x,z),d=sqrt(d2),s=e.start+along*e.L;
  const a=h+(g-h)*shoulder(e.line,s,d,e.radius,g-h);
  // Compact, continuous weighting at inside bends. Include segment ends:
  // dropping a neighbouring projection at its endpoint would create a step.
  if(!extra&&d>.015&&e.line.bent){
   let weights=1,sum=a;
   for(const f of entries){
    if(e.line!==f.line||e===f)continue;
    const u=x-f.x,v=z-f.z,k=clamp((u*f.dx+v*f.dz)/(f.L*f.L));
    const D=sqrt((u-k*f.dx)**2+(v-k*f.dz)**2);
    if(D-d>=.085||D>=e.radius-.18)continue;
    const H=f.h+k*f.dh+.055,S=f.start+k*f.L;
    const b=H+(g-H)*shoulder(f.line,S,D,e.radius,g-H);
    const w=(1-ease((D-d)/.085))*ease((e.radius-.18-D)/.085)*(1-ease((abs(a-b)-.065)/.055));
    weights+=w;sum+=w*b
   }
   return a+(sum/weights-a)*ease((d-.015)/.15)*ease((s-2)/2)
  }
  return a
 }
 return h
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
   const width=radius+bankWidth(chain,length),r=1-.18/width;
   for(let i of [-1,-r,-.75*r,-.5*r,-.25*r,0,.25*r,.5*r,.75*r,r,1]){
    let X=x+i*width*dz/L,Z=z-i*width*dx/L;
    const drop=regionHeight(X,Z)-h-.055;
    const edge=linked!==null||wet(X,Z)?0:shoulder(chain,length,abs(i)*width,radius,drop);
    p.push(X,h+.064+edge*drop,Z);
    tag.push(8,.39,.397,.39);uv.push(0,0)
   }
   if(j)for(let a=k-11;a<k-1;a++)idx.push(a,a+11,a+1,a+1,a+11,a+12)
  }
 }
 for(const {p,tag,uv,idx} of groups.values())chunks.push(mesh(p,tag,uv,idx))
}
