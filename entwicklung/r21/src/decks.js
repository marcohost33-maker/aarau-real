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
  let prior;
  for(let j=1;j<line.length;j++){
   const [x,z,h]=line[j-1],[u,v,y]=line[j],dx=u-x,dz=v-z,L=hypot(dx,dz);
   if(L<.001)continue;
   const pad=approach?(line.bank||0):0;
   const reach=radius+pad,loX=min(x,u)-reach,hiX=max(x,u)+reach,loZ=min(z,v)-reach,hiZ=max(z,v)+reach;
   const e={loX,hiX,loZ,hiZ,id,line,linked,start:line[j-1][3],x,z,h,dx,dz,L,radius,dh:y-h,approach,outer:j===line.length-1,first:j===1};
   // Consecutive samples may meet at an angle even on a nominally straight approach.
   if(prior&&approach&&!linked){
    const dot=(prior.dx*dx+prior.dz*dz)/(prior.L*L);
    if(dot>.80&&dot<.9999999){e.before=prior;prior.after=e}
   }
   prior=e;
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
   const hollow=approx&&!other&&length>=6&&chain[0][2]+.055<regionHeight(a[0],a[1])&&chain.some(([x,z,h,s])=>s<=length*.6&&!wet(x,z)&&regionHeight(x,z)-h-.055>radius);
   let envelopeLimit=0,oldY=chain[0][2],oldD=0;
   if(approx&&!other&&delta>1.5){
    for(const [x,z,h,s] of chain.slice(1)){
     const h0=h+(regionHeight(x,z)-.055-h)*ease((s/length-.18)/.82);
     envelopeLimit=max(envelopeLimit,abs(h0-oldY)/(s-oldD));oldD=s;oldY=h0
    }
   }
   for(const p of chain){
    if(other&&last===other[0])break;
    const f=approx&&(delta>1.5||hollow)?feather(p[3]/(length*(hollow?.47:.65)),.075):merge>=0&&length>merge?ease((p[3]-merge)/(length-merge)):ease((p[3]/length-.18)/.82);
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
   chain.hollow=hollow;chain.inferred=approx&&!other;
   chain.high=chain.some(([x,z,h])=>abs(h+.055-regionHeight(x,z))>max(2,1.2*radius));
   // A raised, inferred connector needs room to meet dry terrain laterally.
   // Never add walkable area or alter the span mask for a skirt.
   chain.bent=!approx&&!chain.high&&chain.every((p,i,c)=>!i||abs(p[2]-c[i-1][2])<=.40*(p[3]-c[i-1][3]))&&chain.some((p,i,c)=>{
    if(!i||i===c.length-1)return false;
    let a=c[i-1],b=c[i+1];
    return abs((p[0]-a[0])*(b[1]-p[1])-(p[1]-a[1])*(b[0]-p[0]))>1e-7
   });
   // Lateral transition remains outside the direct-contact radius. The land mask
   // remains authoritative even when the visual shoulder is wider than the road.
   // Use the residual cross slope in the middle portion, away from both joints.
   chain.bank=chain.high&&!other&&(approx||chain.some(([x,z,h,s])=>
    s>=.24*length&&s<=.5*length&&abs(h+.055-regionHeight(x,z))>1.6*(radius-.18)))?(approx?.78:.72):0;
   // Dry, truncated extrapolation: use the terrain shoulder, never the
   // contact mask, to distribute the crossfall. Leave the deck radius unchanged.
   chain.compact=chain.inferred&&!chain.high&&!chain.bank&&length<2.5*radius;
   if(chain.compact){
    const rise=abs(chain[0][2]+.055-regionHeight(chain[0][0],chain[0][1]));
    chain.bank=clamp(rise*1.25-(radius-.18),0,.14)
   }
   if(approx&&chain.bank&&!chain.compact){
    // Maximum gradient of a nearly linear feather is larger than its mean.
    // Give the steepest estimated banks extra width without enlarging the deck.
    const head=abs(chain[0][2]+.055-regionHeight(chain[0][0],chain[0][1]));
    chain.bank+=.37*ease((head/(radius-.18)-4.5)/.95)
   }
   // If the connector is shorter than the full corridor width, its
   // longitudinal blend can run out before the transverse shoulder meets
   // the deck. Share the crossfall across this seam on low, surveyed links.
   if(!approx&&!other&&length<2*radius&&delta<.8){
    chain.short=true;line[side?'skirtEnd':'skirtStart']=true
   }
   // A bent, low approach can expose a strip of the perpendicular deck on dry land.
   // Retain only real corners in the polyline. Collinear subdivision points
   // must not acquire extra influence around the centre of the road.
   chain.corners=[];
   if(chain.bent)for(let i=1;i+1<chain.length;i++){
    const A=chain[i-1],B=chain[i],C=chain[i+1];
    if(abs((B[0]-A[0])*(C[1]-B[1])-(B[1]-A[1])*(C[0]-B[0]))>.045*(C[3]-B[3])*(B[3]-A[3]))chain.corners.push(B[3])
   }
   const turnsBack=chain.some((p,i)=>{
    if(!i||i===chain.length-1||p[3]>2*radius)return false;
    const m=chain[i-1],n=chain[i+1];
    return (p[0]-m[0])*(n[0]-p[0])+(p[1]-m[1])*(n[1]-p[1])<.15*(p[3]-m[3])*(n[3]-p[3])
   });
   if(turnsBack&&chain.bent&&!other&&delta<.35){chain.hairpin=true;line[side?'skirtEnd':'skirtStart']=true}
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
 if(line.compact){const t=length/line.at(-1)[3];return line.bank*ease(length/.16)*(1-ease((t-.55)/.4))}
 const t=length/line.at(-1)[3];
 const width=min(line.bank,.78)+max(0,line.bank-.78)*(1-ease((t-.27)/.26));
 return width*ease(t/.16)*(1-ease((t-.50)/.40))
}
function shoulder(line,length,lateral,radius,drop){
 const t=length/line.at(-1)[3],u=lateral/(radius-.18+bankWidth(line,length));
 const steep=ease((abs(drop)/max(1,radius-.18)-.42)/.9);
 const end=.12+.04*steep;
 const taper=max(.25,1-.72*ease((t-.56)/.38));
 // A long ramp used to keep a fraction of its deck elevation right up to
 // the lateral cut. Complete the dry crossfall within a short collar.
 // Do not change elevated banks, bent projections or shared deck links.
 const lead=line.short?1:ease(max(t/end,line.bank||line.bent?0:length/.32));
 // A dry, low connector can be shorter than its own width. Blend only its
 // exposed side at the inner cap. The centre and elevated structures stay fixed.
 if(line.short&&line.length===2&&!line.high){
  const edge=ease((lateral-.25)/.35)*(1-ease(length/.3))*(1-ease((abs(drop)-.12)/.048));
  const base=lead*feather(u/taper,.115);
  return base+(1-base)*edge
 }
 // Complete the dry lateral blend even if the longitudinal lead is unfinished.
 // Only applies to short, unlinked synthetic connectors with no surveyed bends.
 if(line.compact){
  const a=feather(u/taper,.03);
  return (lead+(1-lead)*ease(u))*a
 }
 // At an unlinked bent tip feather small residuals before losing the projection.
 if(line.bent&&!line.high&&length>line.at(-1)[3]-.18){
  const k=ease((length-line.at(-1)[3]+.18)/.18)*(1-ease((abs(drop)-.018)/.018))*ease(lateral/.095);
  const base=(lead+(1-lead)*ease((u-.42)/.58))*feather(clamp(u/taper),.115);
  return base+(1-base)*k
 }
 if(!line.bank&&!line.bent)return lead*feather(u/taper,.115);
 // At a dry outer edge the weight must reach unity even near the start.
 const z=clamp(u/taper);
 const edge=line.bank?feather(z+.15*z*z*(1-z),.035):feather(z,.115);
 return (lead+(1-lead)*ease((u-.42)/.58))*edge
}
// A hairpin can have two projections on a low, dry shoulder. Taper both
// towards the same terrain. Retain the centreline and elevated structures.
function dryHeight(e,g,h,s,d,t){
 const a=h+(g-h)*shoulder(e.line,s,d,e.radius,g-h);
 if(e.line.hairpin)return a+(g-a)*ease((d/e.radius-.31)/.18)*(1-ease((abs(g-h)-.035)/.045));
 if(!e.line.bent&&e.radius>2.5&&!e.line.high){
  const end=e.outer?ease((.32-(1-t)*e.L)/.32)*(1-ease((abs(g-h)-.022)/.018)):0;
  const edge=ease((d/e.radius-.34)/.16)*ease((s/e.line.at(-1)[3]-.55)/.16)*(1-ease((abs(g-a)-.012)/.024));
  return a+(g-a)*max(end,edge)
 }
 return a
}
// Approach the same height from both sides of an interior projection switch.
// Only adjacent segments on the same dry approach participate. The tie distance
// is measured along the bisector, avoiding unstable division by a small angle.
function jointHeight(e,along,x,z,g,d,a,old){
 const fromStart=e.L*along;
 const f=fromStart<e.L*.5?e.before:e.after;
 if(!f||d<.001||d>e.radius-.18)return old;
 const U=x-f.x,V=z-f.z,l=(U*f.dx+V*f.dz)/f.L;
 const nearA=f===e.before?fromStart:e.L-fromStart,nearB=f===e.before?f.L-l:l;
 const a0=f===e.before?f:e,a1=f===e.before?e:f;
 const inner=(a0.dx*a1.dz-a0.dz*a1.dx)*(a0.dx*(z-a1.z)-a0.dz*(x-a1.x))>0;
 // Leave the centreline of a narrow inside turn untouched. Increase
 // the support gradually only on a steep, monotonic surveyed turn.
 const narrow=inner&&e.dh*f.dh>0&&!e.line.bent&&!e.line.high&&!e.line.inferred&&e.radius<1.5;
 const blend=narrow?ease((d-.12)/.25)*ease((nearA+nearB-.04)/.12):0;
 const spread=min(.075+.085*blend,(.16+.08*blend)*min(e.L,f.L));
 const sep=abs(nearA-nearB)*.5;
 if(sep>=spread||nearA+nearB<=0)return old;
 const k=clamp(l/f.L),D=hypot(U-k*f.dx,V-k*f.dz);
 if(D>=e.radius-.18)return old;
 const H=f.h+k*f.dh+.055,b=dryHeight(f,g,H,f.start+k*f.L,D,k);
 const strength=(1-ease(sep/spread))*ease((nearA+nearB)/.002)*
    ease((e.radius-.18-max(d,D))/.04)*(1-ease((abs(a-b)-(.035+.058*blend))/(.025+.005*blend)))*ease(d/.035);
 return old+((a+b)*.5-old)*strength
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
   // The round cap of an earlier collinear station must not reappear
   // outside a narrowing bank after its own axial interval ends.
   if(e.line.inferred&&(e.line.bank>1||e.line.compact)&&(k<0||k>1))continue;
   if(!withBank||score<2e4||!e.approach||!e.line.bank||d>(e.radius-.18+bankWidth(e.line,e.start+t*e.L))**2)continue
  }
  // A round segment cap must never take over past the end of the whole polyline.
  if((k<0||k>1)&&e.approach){
   const tail=e.line.at(-1),prev=e.line.at(-2);
   if((!e.line.bent||e.start+t*e.L>tail[3]-e.radius)&&(x-tail[0])*(tail[0]-prev[0])+(z-tail[1])*(tail[1]-prev[1])>.0001)continue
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
   return h+(g-h)*feather(sqrt(d2)/(e.radius-.18),.115)*(1-ease((s-(e.radius>4?1.0:.8))/(e.radius>4?.5:.7)))*(1-ease((abs(g-h)-(e.radius>4?1.62:1.45))/.45))
  }
 }
 if(e.approach&&!e.linked&&d2>.00001&&(extra||!wet(x,z))){
  const g=regionHeight(x,z),d=sqrt(d2),s=e.start+along*e.L;
  const a=dryHeight(e,g,h,s,d,along);
  // Compact, continuous weighting at inside bends. Include segment ends:
  // dropping a neighbouring projection at its endpoint would create a step.
  const paired=!e.line.high&&!e.line.bent&&e.radius>2.5&&d>.24&&abs(g-a)<.09;
  if(!extra&&d>.001&&(e.line.bent||paired)){
   let weights=1,sum=a;
   for(const f of entries){
    if(e===f||!f.approach||f.linked)continue;
    const same=e.line===f.line;
    if(same?!e.line.bent:(!paired||f.line.high||f.line.bent||e.radius!==f.radius||
      (e.dx*f.dx+e.dz*f.dz)<.997*e.L*f.L))continue;
    const u=x-f.x,v=z-f.z,k=clamp((u*f.dx+v*f.dz)/(f.L*f.L));
    const D=sqrt((u-k*f.dx)**2+(v-k*f.dz)**2);
    if(!same&&(k===0&&f.first||k===1&&f.outer))continue;
    if(D-d>=.085||D>=f.radius-.18)continue;
    const H=f.h+k*f.dh+.055,S=f.start+k*f.L;
    const b=dryHeight(f,g,H,S,D,k);
    const w=(1-ease((D-d)/.085))*ease((f.radius-.18-D)/.085)*(1-ease((abs(a-b)-.065)/.055))*(same?1:1-ease((max(abs(g-a),abs(g-b))-.035)/.055));
    weights+=w;sum+=w*b
   }
   let joint=paired?1:0;
   if(e.line.bent)for(const station of e.line.corners)joint=max(joint,1-ease((abs(s-station)-.5)/.75));
   const old=ease((d-.015)/.15)*ease((s-2)/2);
   const gain=ease((d-.001)/.045)*(e.line.hairpin?ease(s/.55):ease((s-1.45)/1.1));
   // Strong crossfall needs the original, longer transition.
   joint*=1-ease((abs(g-a)/(e.radius-.18)-.32)/.13);
   const blended=a+(sum/weights-a)*(old+(gain-old)*joint);
   return e.before||e.after?jointHeight(e,along,x,z,g,d,a,blended):blended
  }
  return !extra&&(e.before||e.after)?jointHeight(e,along,x,z,g,d,a,a):a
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
  // Sample the collar explicitly for display as well as for foot contact.
  const stations=chain.slice();
  if(linked===null&&(!chain.bank||chain.compact)&&!chain.bent&&!chain.short){
   for(const s of [.08,.16,.24,.32]){
    const j=stations.findIndex(p=>p[3]>=s);if(j<1)continue;
    const a=stations[j-1],b=stations[j],f=(s-a[3])/(b[3]-a[3]);
    if(f>1e-6&&f<1-1e-6)stations.splice(j,0,[...a.slice(0,3).map((v,k)=>v+(b[k]-v)*f),s])
   }
  }
  for(let j=0;j<stations.length;j++){
   let a=stations[max(j-1,0)],b=stations[min(j+1,stations.length-1)],dx=b[0]-a[0],dz=b[1]-a[1],L=hypot(dx,dz)||1;
   let [x,z,h,length]=stations[j],k=p.length/3;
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
