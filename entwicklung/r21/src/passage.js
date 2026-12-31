// Clearance envelopes computed against the local city mesh, only near road axes.
const passageData=PASSAGE_DATA,passCells=new Map(),tube=passageData.tunnel;
const passKey=(x,z)=>floor(x/2)+1024*floor(z/2);
for(const a of Object.values(passageData.discs))for(const p of a){
 const [x,z,r]=p,R=r/100;p[2]=R*R;
 for(let i=floor((x-R)/2);i<=floor((x+R)/2);i++)for(let j=floor((z-R)/2);j<=floor((z+R)/2);j++){
  const k=i+j*1024;if(!passCells.has(k))passCells.set(k,[]);passCells.get(k).push(p)
 }
}
function insideWay(x,z){
 const list=passCells.get(passKey(x,z));if(!list)return false;
 for(const p of list)if((p[0]-x)**2+(p[1]-z)**2<=p[2])return true;
 return false
}
// Lower the view before a lintel without moving the support point or the slope reference.
const lowBins=new Map();
for(const [x,z,r] of passageData.low){
 for(let i=floor((x-2.8)/8);i<=floor((x+2.8)/8);i++)for(let j=floor((z-2.8)/8);j<=floor((z+2.8)/8);j++){
  const k=i+j*256;if(!lowBins.has(k))lowBins.set(k,[]);lowBins.get(k).push([x,z,r/100])
 }
}
function duckAt(x,z){
 const a=lowBins.get(floor(x/8)+floor(z/8)*256);if(!a)return 0;
 let d=2;for(const p of a)d=min(d,hypot(p[0]-x,p[1]-z)-p[2]);
 return .41*(1-ease((d-.06)/1.45))
}
const tracks=path=>{
 let d=0;
 return path.slice(1).map(([x,z,h],j)=>{
  const [u,v,y]=path[j],dx=x-u,dz=z-v,L=hypot(dx,dz),s=d;d+=L;
  return {x:u,z:v,h:y,dx:dx/L,dz:dz/L,dh:h-y,L,s}
 })
};
const tubeLines=tracks(tube),tubeLength=tubeLines.at(-1).s+tubeLines.at(-1).L;
function nearestOn(path,x,z){
 let best=Infinity,point;
 for(const a of path){
  const t=clamp((x-a.x)*a.dx+(z-a.z)*a.dz,0,a.L);
  const X=a.x+t*a.dx,Z=a.z+t*a.dz,q=(x-X)**2+(z-Z)**2;
  if(q<best){best=q;point={x:X,z:Z,d:sqrt(q),y:a.h+a.dh*t/a.L,s:a.s+t,seg:a}}
 }
 return point
}
function underpass(x,z){
 if(x<360||x>391||z<384||z>419)return null;
 const p=nearestOn(tubeLines,x,z);
 if(p.d>.74)return null;
 const edge=min(p.s,tubeLength-p.s);
 if(edge<.001&&p.d>.2)return null;
 if(edge<1.45)p.y+=(sampling(x,z)-p.y)*(1-ease(edge/1.45));
 return p
}
function coreBottom(j,x,z){
 if(j!==0)return deck(j,x,z)-.34;
 if(z<274||z>=386)return road(z)-.47;
 const arc=bridgeArc;
 const q=2*floor(z/2);
 return road(z)+arc(q)+(arc(q+2)-arc(q))*(z-q)/2
}
// The reference is the previous support height, never the topmost projected surface.
function coreStep(x,z,prev){
 const p=underpass(x,z);
 if(p&&abs(prev-p.y)<.62)return p.y;
 const g=ground(x,z,prev),b=bridgeIndex(x,z);
 if(b>=0&&prev<g-1.93){
  const low=sampling(x,z);
  if(abs(prev-low)<.45&&coreBottom(b,x,z)-low>=2.05&&!wet(x,z)&&!solid(x,z)&&!blocked(x,z))return low;
  return null
 }
 return valid(x,z)?g:null
}
function lowerRoad(x,z,h,prev){
 if(h===null||h-prev<2.48)return false;
 const g=regionHeight(x,z);
 if(abs(g-prev)>.36||h-g<2.48||wet(x,z)||solid(x,z))return false;
 const list=levelsAt(x,z);
 return list.some(e=>e.y-g>=2.48)&&!list.some(e=>e.y>g+.1&&e.y-g<2.48)
}
function feetAt(x,z,ref){
 if(core(x,z)){
  const p=underpass(x,z);if(p&&abs(p.y-ref)<1.5)return p.y;
  const j=bridgeIndex(x,z),base=sampling(x,z);
  if(j>=0&&ref<ground(x,z)-1.9&&coreBottom(j,x,z)>base+2.05)return base;
  return ground(x,z,ref)
 }
 const h=spanAt(x,z,ref,true);
 return h===null||lowerRoad(x,z,h,ref)?regionHeight(x,z):h
}
// A vertical interval around the actual camera height between solids.
function flightSpace(x,z,y){
 let low=-Infinity,high=1050,wall=false;
 function slab(a,b){
  if(y<a)high=min(high,a-.21);
  else if(y>b)low=max(low,b+.24);
  else wall=true
 }
 if(core(x,z)){
  const tunnel=underpass(x,z);
  if(tunnel&&y<tunnel.y+2.51){
   return [tunnel.y+.47,tunnel.y+2.20]
  }
  const g=sampling(x,z),j=bridgeIndex(x,z);
  low=g+.52;
  const section=railSection(x,z);
  if(covered(section)){
   if(abs(section.d)>5.48&&y<section.y+5.19)return null;
   slab(section.y+4.48,section.y+5.19)
  }
  if(j>=0){
   const h=ground(x,z),side=j===0?abs(lane(x,z))>8.5:abs(x-along(j,z))>edgeScale[j]*1.02;
   slab(coreBottom(j,x,z),h+(side&&!streetGate(j,j?1:lane(x,z),z)&&(j||z>=268&&z<440)?1.35:.08))
  }else if(solid(x,z)){
   if(insideWay(x,z)&&y<=g+2.05)high=g+1.765-duckAt(x,z);
   else low=max(low,roof(x,z)-1.6,g+2.5)
  }else if(y<g+2.45&&blocked(x,z))wall=true;
  else if(y<g+2.05&&insideWay(x,z))high=g+1.765-duckAt(x,z);
 }else{
  low=regionHeight(x,z)+.52;
  const top=envelope(x,z);if(Number.isFinite(top))low=max(low,top+.35);
  const parts=bridgeBins.get(cell32(x,z));
  if(parts){
   for(const a of parts){
    if(x<a.loX||x>a.hiX||z<a.loZ||z>a.hiZ)continue;
    const u=x-a.x,v=z-a.z,t=(u*a.dx+v*a.dz)/(a.L*a.L);
    if(t<0&&a.first||t>1&&a.outer)continue;
    const w=clamp(t),d=hypot(u-w*a.dx,v-w*a.dz);
    if(d>a.radius+.13)continue;
    const h=a.h+a.dh*w+.055;
    if(a.approach){const q=spanAt(x,z,y,true);if(q!==null&&abs(q-h)<1.25)slab(q-.13,q+.04)}
    else slab(h-.48,h+(d>a.radius-.31?1.10:.03))
   }
  }
 }
 return wall||low>high?null:[low,high]
}
function airborne(x,z,y){
 const space=flightSpace(x,z,y);
 return !!space&&y>=space[0]-.001&&y<=space[1]+.001
}
function drift(nx,nz,dy){
 if($('veil').checked){P.x=nx;P.z=nz;P.y=clamp(P.y+dy,-55,1050);return}
 if(nx===P.x&&nz===P.z&&!dy)return;
 const dx=nx-P.x,dz=nz-P.z,n=Math.max(1,Math.ceil(hypot(dx,dz,dy)/.095));
 let x0=P.x,z0=P.z;
 const tryAir=(x,z)=>{
  const span=flightSpace(x,z,P.y);
  if(!span||P.y>span[1]+.045||P.y<span[0]-.045)return false;
  P.y=clamp(P.y,span[0],span[1]);
  P.x=x;P.z=z;return true
 };
 for(let i=1;i<=n;i++){
  if(dy){
   const v=flightSpace(P.x,P.z,P.y);
   if(v)P.y=clamp(P.y+dy/n,v[0],v[1])
  }
  const X=i===n?nx:x0+i*dx/n,Z=i===n?nz:z0+i*dz/n;
  if(dx||dz)if(!tryAir(X,Z)){
   if(dx)tryAir(X,P.z);if(dz)tryAir(P.x,Z);
   // A slide must not accumulate a longer, untested movement on the next step.
   x0=P.x-i*dx/n;z0=P.z-i*dz/n;
   nx=x0+dx;nz=z0+dz;
  }
 }
}
function takeOffOrLand(){
 if(flat)return;
 if(!P.fly){
  P.fly=true;const fromY=P.y;P.y-=duckAt(P.x,P.z);P.pitch=clamp(P.pitch,-.32,.32);
  if(!$('veil').checked&&!airborne(P.x,P.z,P.y)){
   const s=flightSpace(P.x,P.z,P.y);
   if(!s||s[0]>P.y+.6){P.fly=false;P.y=fromY;toast('Hier ist der Start zu eng');return}
   P.y=clamp(P.y,s[0],s[1])
  }
 }else{
  const x=P.x,z=P.z,ref=P.y-P.height;
  let h=feetAt(x,z,ref),ok=valid(x,z);
  const tubePos=underpass(x,z),section=railSection(x,z);
  if(covered(section))h=section.y+(P.y>=section.y+5.19?5.19:0);
  if(tubePos&&P.y<tubePos.y+2.55){h=tubePos.y;ok=true}
  else if(core(x,z)&&bridgeIndex(x,z)>=0&&P.y<ground(x,z)-.12){
   h=sampling(x,z);ok=!wet(x,z)&&!solid(x,z)&&!blocked(x,z)&&coreBottom(bridgeIndex(x,z),x,z)>h+2.04
  }else if(!core(x,z)){
   const surfaceY=regionHeight(x,z),levels=levelsAt(x,z);
   if(levels.length){
    const support=levels.find(e=>e.y<=P.y+.04);
    h=support?support.y:surfaceY;
    ok=support?true:!wet(x,z)&&!solid(x,z);
    if(levels.some(e=>e.y>h+.10&&e.y<h+2.48))ok=false
   }
  }
  if(!ok||h>P.y+.08){toast('Kein Boden direkt darunter · weiterfliegen');return}
  P.fly=false;P.pitch=0;P.y=h+P.height
 }
 bob=0;clearInputs();sync()
}
// Paths are an optional steering aid only. They never write the player position during motion.
let pathAssist=null;
const entries=[
 ['Obertor','Durch den Torbogen',[[543.358,703.204],[545.102,706.917],[547.112,711.15],[550.224,717.225],[551.219,721.162],[551.642,725.734],[551.798,730.387]],0],
 ['Buggeligässli','Schmale Gasse',[[618.331,776.77],[614.855,777.992],[575.406,792.676],[568.94,794.798]],0],
 ['Ufergang','Unter der Zufahrt',[...tube].reverse(),0],
 ['Aare · Tiefflug','Unter dem Brückenbogen',[[329,327.5],[380,327.5]],16.87],
 ['Zwischen den Toren','Von der Rathausgasse',[[524.149,673.195],[532.26,684.75],[538.171,693.171],[539.783,696.205]],0],
 ['Buchs AG','Untere Brückenebene',null,0],
 ['Buchserstrasse','Unter den Gleisen',[[1459.11,673.72],[1455.498,671.156],[1395.139,626.215],[1392.26,624.09]],0],
 ['Nordufer','Unter dem Brückenkopf',[[340.608,278.508],[322.298,282.727],[316.324,284.103]],0],
 ['Philosophenweg','Am Südufer entlang',[[366,384.176],[380.078,378.732],[394.96,373.47]],0],
 ['Mühlemattstrasse','Unter der Zufahrt',[[397.2,438.747],[407.954,432.191],[420.85,424.615]],0]
];
function enterWay(index,reverse=false){
 if(flat)return;
 modal();stopTour();clearInputs();pathAssist=null;
 $('veil').checked=false;$('fly').dataset.free='false';
 const [name,_,line,alt]=entries[index];
 if(!line){crossing(1);return}
 const points=reverse?line.slice().reverse():line;
 const path=tracks(points.map(([x,z,h])=>[x,z,h??(index>=6?sampling(x,z):ground(x,z))]));
 const a=path[0];
 Object.assign(P,{name,x:a.x,z:a.z,y:alt||a.h+P.height,yaw:atan2(a.dx,-a.dz),pitch:.035,fast:false,fly:!!alt});
 regionSelected=false;bob=0;sync();
 if($('assist').checked)pathAssist={path,name,length:path.at(-1).s+path.at(-1).L};
 toast(pathAssist?'Vorwärts folgt der Spur · seitwärts lösen':name)
}
function followAssist(input,r,dx,dz){
 const {path,length}=pathAssist,q=nearestOn(path,P.x,P.z);
 if(abs(input.x)>.23||q.d>.68||$('veil').checked){
  pathAssist=null;return [dx,dz]
 }
 if(abs(input.z)<.01)return [0,0];
 const s=clamp(q.s-input.z*r,0,length);
 if(abs(s-q.s)<1e-8){pathAssist=null;return [dx,dz]}
 const a=path.find(a=>a.s+a.L>=s)||path.at(-1);
 const u=a.x+(s-a.s)*a.dx-P.x,v=a.z+(s-a.s)*a.dz-P.z;
 let k=min(1,r/(hypot(u,v)||1));
 // Regulate only guided walking on steep relief. Shorten the requested move
 // before collision checks, so the eye and support stay close on descents.
 if(!P.fly&&k>0){
  const h=feetAt(P.x,P.z,P.y-P.height);
  for(let step=0;step<3;step++){
   const rise=abs(feetAt(P.x+u*k,P.z+v*k,h)-h);
   if(rise<=.055)break;
   k*=max(.12,.054/rise)
  }
 }
 if(pathAssist.last!==a){
  if(pathAssist.last)pathAssist.offset=atan2(a.dx,-a.dz);
  pathAssist.last=a
 }
 if(pathAssist.offset!==undefined&&!pads.look.x&&!keys.has('ArrowLeft')&&!keys.has('ArrowRight')){
  const turn=pathAssist.offset-P.yaw;
  P.yaw+=clamp(atan2(sin(turn),cos(turn)),-.034,.034);
  if(abs(atan2(sin(turn),cos(turn)))<.034)delete pathAssist.offset
 }
 return [u*k,v*k]
}
entries.forEach(([name,label],i)=>{
 const el=document.createElement('button');
 el.innerHTML='<b>'+name+'</b><small>'+label+'</small>';
 el.onclick=()=>enterWay(i,$('flipWay').checked);$('passChoices').append(el)
});
$('assist').onchange=()=>{if(!$('assist').checked)pathAssist=null};
$('veil').onchange=()=>{
 const box=$('veil');pathAssist=null;
 if(box.checked&&!flat){P.fly=true;bob=0}
 if(!box.checked&&!flat&&P.fly&&!airborne(P.x,P.z,P.y)){
  const h=max(ground(P.x,P.z)+9,roof(P.x,P.z)+4,...levelsAt(P.x,P.z).map(e=>e.y+5));
  P.y=max(h,P.y);
  if(!airborne(P.x,P.z,P.y))visit(0)
 }
 $('fly').dataset.free=String(box.checked);clearInputs();sync()
};

$('jumpWay').onclick=()=>{
 switchArea(false);
 const el=$('passChoices').firstElementChild;
 el.focus({preventScroll:true});$('passMenu').scrollIntoView({block:'nearest'})
};
