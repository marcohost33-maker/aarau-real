const icons={
 places:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v18',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 settings:'M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9M6 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M8 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 full:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
 close:'M5 5l14 14M19 5L5 19',up:'M4 12h16M12 4v18',down:'M4 12h18',
 walk:'M13 4a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0M5 13l2-4 5-1 3 4 4 1M12 8l-2 6 5 3 1 5M10 14l-1 4-4 3',
 fly:'M3 11L21 3l-7 18-3-8zM11 13L21 3',speed:'M5 5l7 7-7 7M12 5l7 7-7 7',
 move:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',
 look:'M2 12Q12-3 22 12Q12 27 2 12M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0'};
for(const [id,path] of Object.entries(icons))($(id).querySelector('.knob')||$(id)).insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>');
let changed=true,lastDraw='',lastQuality=0,drawCount=0;
let timer,flat=false,noGL=false,sw=0,sh=0,bob=0,sens=1,frame=0,steps=0,dist=0,prevFocus;
const air=new Image(),horizon=new Image(),keys=new Set(),samples=[],pads={move:{x:0,z:0},look:{x:0,z:0}},contacts=new Map();
function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2300)}
function resize(){
 changed=true;sw=max(1,innerWidth);sh=max(1,innerHeight);
 if(camera){camera.aspect=sw/sh;camera.fov=+$('fov').value;camera.updateProjectionMatrix()}
 paintPending=true;clearInputs()
}
function sync(){
 changed=true;
 $('fly').querySelector('span').textContent=$('veil').checked?'Frei':'Flug';
 $('where').textContent=flat?'Stadtplan':P.name;
 for(let [i,b] of [['walk',!P.fly],['fly',P.fly],['speed',P.fast],['sun',day>0]]){$(i).classList.toggle('on',b);$(i).setAttribute('aria-pressed',b)}
 $('tours').hidden=$('jumpWay').hidden=$('bendBox').hidden=flat;$('up').setAttribute('aria-label',flat?'Vergrössern':'Höher');$('down').setAttribute('aria-label',flat?'Verkleinern':'Tiefer');$('height').hidden=!P.fly&&!flat;$('dot').hidden=P.fly||flat;$('sun').hidden=flat;$('bar').hidden=flat;
 $('goRiver').disabled=flat;$('natureViews').hidden=flat;$('look').hidden=flat;$('flat').hidden=!flat;$('view').hidden=flat
}
function visit(i){pathAssist=null;$('veil').checked=false;$('fly').dataset.free='false';regionSelected=false;
 stopTour();
 let [name,x,z,h,yaw,pitch]=spots[i];Object.assign(P,{name,x,z,y:flat?(h||70):(h||ground(x,z)+P.height),yaw,pitch,fly:!!h});bob=0;clearInputs();sync()
}
function land(){takeOffOrLand()}
function toggleLight(){
 if(flat||!renderer||ctxLost)return;
 changed=true;day=1-day;uniforms.evening.value=day;uniforms.sun.value.set(day?-1.44:-.7,1,day?.41:.62);bake();$('sun').classList.toggle('on',!!day);$('sun').setAttribute('aria-pressed',!!day);toast(day?'Abendlicht':'Tageslicht')
}
function clearInputs(){
 lastPose=null;held.clear();keys.clear();for(let {el,id} of [...contacts.values()])if(el.hasPointerCapture(id))el.releasePointerCapture(id);
 contacts.clear();for(let [k,v] of Object.entries(pads)){v.x=v.z=0;$(k).firstElementChild.style.transform=''}
}
function steer(x,z,dead=.13){let r=hypot(x,z),k=clamp((r-dead)/(1-dead))/(r||1);return {x:x*k,z:z*k}}
for(let id of ['move','look','view','up','down','flat']){
 const el=$(id);
 const track=e=>{
 let c=contacts.get(e.pointerId);if(!c||c.el!==el)return;
 if(pads[id]){
 let b=el.getBoundingClientRect(),r=b.width*.37,x=(e.clientX-b.left-b.width/2)/r,z=(e.clientY-b.top-b.height/2)/r;
 Object.assign(pads[id],steer(x,z));let k=r/max(1,hypot(x,z));el.firstElementChild.style.transform='translate('+x*k+'px,'+z*k+'px)'
 }else if(id==='view'){P.yaw+=(e.clientX-c.x)*.004*sens;P.pitch=clamp(P.pitch-(e.clientY-c.y)*.0037*sens,-1.51,1.5)}
 else if(id==='flat'){panFlat(e.clientX-c.x,e.clientY-c.y)}
 c.x=e.clientX;c.y=e.clientY
 };
 el.onpointerdown=e=>{
 if(e.button!==0||[...contacts.values()].some(c=>c.el===el))return;
 el.setPointerCapture(e.pointerId);contacts.set(e.pointerId,{el,id:e.pointerId,x:e.clientX,y:e.clientY});
 if(id==='up'||id==='down'){keys.add(id);const delta=id==='up'?1:-1;if(flat)P.y=clamp(P.y-delta*24,28,1050);else if(P.fly)drift(P.x,P.z,delta*.11)}
 track(e)
 };
 el.onpointermove=track;
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
 if(contacts.get(e.pointerId)?.el!==el)return;contacts.delete(e.pointerId);keys.delete(id);
 if(pads[id]){pads[id].x=pads[id].z=0;el.firstElementChild.style.transform=''}
 }
}
const motionPref=matchMedia('(prefers-reduced-motion: reduce)');
let calm=motionPref.matches,manualMotion=false;
function setCalm(v){
 calm=$('calm').checked=v;
 if(v)bob=0;
 changed=true
}
setCalm(calm);
motionPref.addEventListener?.('change',e=>{if(!manualMotion)setCalm(e.matches)});
$('calm').onchange=()=>{manualMotion=true;setCalm($('calm').checked)};
function tick(dt){
 if(tour){if(tour.bend)bendStep(dt);else if(tour.north)northStep(dt);else if(tour.regional)flyRegion(dt);else tourFrame(dt);if(calm)bob=0;return}
 let test=k=>+keys.has(k),input=steer(pads.move.x+test('KeyD')-test('KeyA'),pads.move.z+test('KeyS')-test('KeyW'),0);
 const lowFlight=P.fly&&!flat&&P.y<(core(P.x,P.z)?sampling(P.x,P.z):regionHeight(P.x,P.z))+9;
 let run=P.fast||test('ShiftLeft')||test('ShiftRight'),rate=flat?(run?800:210):P.fly?(lowFlight?(run?9:3.4):(run?112:24)):(run?4.6:1.68);
 let r=dt*rate;
 if(!flat){P.yaw+=(pads.look.x+test('ArrowRight')-test('ArrowLeft'))*dt*1.91*sens;
 P.pitch=clamp(P.pitch-(pads.look.z+test('ArrowDown')-test('ArrowUp'))*dt*1.42*sens,-1.51,1.5)}
 let a=flat?0:P.yaw,dx=r*(input.x*cos(a)-input.z*sin(a)),dz=r*(input.x*sin(a)+input.z*cos(a));
 if(!flat&&pathAssist){const step=followAssist(input,r,dx,dz);dx=step[0];dz=step[1]}
 integrateMotion(dx,dz,dt,false,test,run,lowFlight)
}
function integrateMotion(dx,dz,dt,strict,test,run,lowFlight){
 let nx=clamp(P.x+dx,minX+6,maxX-6),nz=clamp(P.z+dz,minZ+6,maxZ-6),x=P.x,z=P.z;
 if(P.fly||flat){
 const direction=test('up')+test('KeyE')-test('down')-test('KeyQ');
 if(flat){P.x=nx;P.z=nz;P.y=clamp(P.y-dt*direction*(run?49:19)*6,28,1050)}
 else drift(nx,nz,dt*direction*(lowFlight?(run?6:2.4):(run?49:19)));
 }else{
 let prev=feetAt(x,z,P.y-P.height);const slopeLimit=(strict||$('slope').checked)?1:2.5;
 const contact={direct:false};
 function moveTo(X,Z){
  let h;
  if(core(X,Z)){
   h=coreStep(X,Z,prev);if(h===null)return false;
  }else{
   contact.direct=false;
   h=spanAt(X,Z,prev,true,contact);
   if(lowerRoad(X,Z,h,prev)){h=regionHeight(X,Z);contact.direct=false}
   if(!valid(X,Z,contact.direct))return false;
   if(h===null)h=regionHeight(X,Z)
  }
  // Preserve the 7 cm discontinuity gate. Test the local grade first.
  const allowed=allowedStep(X-P.x,Z-P.z,slopeLimit);
  if(!Number.isFinite(h)||abs(h-prev)>.07)return false;
  if(abs(h-prev)>allowed){
   // Compare short steps over a fixed 28 mm footprint in normal bridge mode.
   // Never step across a >70 mm height change. Strict slopes stay pointwise.
   const d=hypot(X-P.x,Z-P.z);
   if(slopeLimit===1||!nearDeck||d<1e-7)return false;
   const dx=(X-P.x)*(.028-d)/(2*d),dz=(Z-P.z)*(.028-d)/(2*d);
   const L=feetAt(P.x-dx,P.z-dz,prev),R=feetAt(X+dx,Z+dz,h);
   if(!Number.isFinite(L+R)||max(L,R,h,prev)-min(L,R,h,prev)>.07)return false
  }
  // A coarse chord can hide a sharp crest. Recheck the near-limit portion
  // before committing either coordinate. A rejected trial leaves P unchanged.
  if(nearDeck&&slopeLimit===1&&allowed>.001&&abs(h-prev)>.50*allowed){
   let lastH=prev;const count=Math.ceil(allowed/.0005);
   for(let i=1;i<=count;i++){
    const H=i===count?h:feetAt(P.x+(X-P.x)*i/count,P.z+(Z-P.z)*i/count,lastH);
    if(!Number.isFinite(H)||abs(H-lastH)>allowed/count+1e-9)return false;
    lastH=H
   }
  }
  prev=h;P.x=X;P.z=Z;return true
 }
 const nearDeck=bridgeBins.has(cell32(x,z))||bridgeBins.has(cell32(nx,nz));
 const n=Math.ceil(hypot(nx-x,nz-z)/(nearDeck ? .0094 : .029));
 for(let i=1;i<=n;i++){
  let u=P.x+(nx-x)/n,v=P.z+(nz-z)/n;
  if(!moveTo(u,v)){if(slopeLimit===1&&nearDeck)break;moveTo(u,P.z);moveTo(P.x,v)}
 }
 P.y+=(prev+P.height-P.y)*.24
 }
 let len=hypot(P.x-x,P.z-z);dist+=len;bob+=((!calm&&len>0&&!P.fly&&!flat?.026*sin(dist*8):0)-bob)*.27;steps++
}
function drawCity(){
 let c=$('map').getContext('2d');c.drawImage(air,0,0,960,720);c.fillStyle='#081f2990';c.fillRect(0,0,960,720);
 c.beginPath();for(let [x,z] of walkPoints)c.lineTo(x*.6,z*.6);c.lineWidth=7;c.strokeStyle='#86efd3';c.stroke();
 c.font='bold 26px system-ui';c.textAlign='center';for(let [i,[name,x,z]] of spots.entries()){
 c.beginPath();c.arc(.6*x,.6*z,18,0,PI*2);c.fillStyle='#e44936';c.fill();c.fillStyle='white';c.fillText(i+1,.6*x,.6*z+9)}
 c.save();c.translate(P.x*.6,P.z*.6);c.rotate(P.yaw);c.beginPath();c.moveTo(0,-44);c.lineTo(12,-19);c.lineTo(-12,-19);c.closePath();c.fillStyle='#3edbea';c.fill();c.restore();
 c.beginPath();c.arc(.6*P.x,.6*P.z,8,0,PI*2);c.fillStyle='#3edbea';c.fill();c.strokeStyle='white';c.lineWidth=4;c.stroke()
}
function modal(id){
 pauseTiming();if(id==='prefs')reportTiming();
 if(id){if(id==='dest')pathAssist=null;stopTour();prevFocus=document.activeElement}
 clearInputs();changed=true;paintPending=true;acc=last=0;samples.length=0;
 for(let el of document.body.children)if(!['shade','loading'].includes(el.id)&&el.tagName!=='SCRIPT')el.inert=!!id;
 $('shade').hidden=!id;
 if(!id){prevFocus?.focus();prevFocus=null;return}
 $('dest').hidden=id!=='dest';$('prefs').hidden=id!=='prefs';$('caption').textContent=id==='dest'?'Orte in Aarau':'Einstellungen';
 if(id==='dest')switchArea(regionSelected||!core(P.x,P.z));$('close').focus({preventScroll:true});document.querySelector('.modal').scrollTop=0
}
spots.forEach(([name],i)=>{let b=document.createElement('button');b.innerHTML='<span>0'+(i+1)+'</span>'+name;b.onclick=()=>{modal();visit(i)};$('list').appendChild(b)});
$('map').onclick=e=>{if(regionSelected){atlasClick(e);return}let b=e.target.getBoundingClientRect(),x=1600*(e.clientX-b.left)/b.width,z=1200*(e.clientY-b.top)/b.height;
 let i=spots.findIndex(([,X,Z])=>hypot(x-X,z-Z)<38);modal();if(i>=0){visit(i);return}
 Object.assign(P,{x:clamp(x,minX+6,maxX-6),z:clamp(z,minZ+6,maxZ-6),y:ground(x,z)+98,fly:true,pitch:-1.14,yaw:0,name:'Freier Flug'});sync()};
$('places').onclick=()=>modal('dest');$('settings').onclick=()=>modal('prefs');$('close').onclick=()=>modal();$('shade').onclick=e=>{if(e.target===$('shade'))modal()};
$('sun').onclick=toggleLight;$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Vollbild ist hier nicht verfügbar')}};
if(!document.fullscreenEnabled)$('full').hidden=true;
$('speed').onclick=()=>{P.fast=!P.fast;sync()};$('walk').onclick=()=>{if(P.fly)land()};$('fly').onclick=()=>{if(!P.fly)land()};
let atlasPose=null;
$('mode').onchange=()=>{
 const wasFlat=flat;
 let econ=$('mode').value==='eco';
 if(renderer)for(let key of ['aerial','facades','foliage','hills']){let t=uniforms[key].value;t.anisotropy=econ?1:min(4,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true}
 flat=noGL||$('mode').value==='cpu';
 // The map uses P.y for zoom. Never interpret a zoom value as a 3D altitude.
 if(!wasFlat&&flat)atlasPose={...P};
 if(wasFlat&&!flat){
  const saved=atlasPose;atlasPose=null;
  if(saved&&P.x===saved.x&&P.z===saved.z)Object.assign(P,saved);
  else if(P.fly)P.y=max(saved?.fly?saved.y:0,ground(P.x,P.z)+24,roof(P.x,P.z)+5);
  else if(valid(P.x,P.z))P.y=arrivalHeight(P.x,P.z,saved&&!saved.fly?saved.y-P.height:ground(P.x,P.z))+P.height;
  else if(!nearLand()){P.fly=true;P.y=max(ground(P.x,P.z)+100,roof(P.x,P.z)+5)}
 }
 quality=1;resize();sync();reportTiming()};
$('metrics').onchange=()=>$('stats').hidden=!$('metrics').checked;
$('sense').oninput=()=>sens=+$('sense').value;$('fov').oninput=resize;
onkeydown=e=>{
 if($('align').open||travel)return;
 if(e.code==='Escape'){if(!$('shade').hidden)modal();return}
 if(e.code==='Tab'&&!$('shade').hidden){
 let a=Array.from($('shade').querySelectorAll('button,input,select')).filter(el=>!el.disabled&&el.getClientRects().length);
 if(e.shiftKey&&document.activeElement===a[0]){e.preventDefault();a.at(-1).focus()}
 else if(!e.shiftKey&&document.activeElement===a.at(-1)){e.preventDefault();a[0].focus()}
 return
 }
 if(!$('shade').hidden||!ready||e.altKey||e.ctrlKey||e.metaKey)return;
 const code=logicalKey(e.code);
 if(!code||e.isComposing||e.repeat&&!held.has(e.code))return;
 if(['KeyM','KeyF','KeyL','KeyR'].includes(code)){if(!e.repeat)({KeyM:()=>modal('dest'),KeyF:land,KeyL:toggleLight,KeyR:()=>visit(0)})[code]();return}
 if(e.code.startsWith('Arrow')||e.code.startsWith('Page'))e.preventDefault();held.set(e.code,code);keys.add(code)
};
onkeyup=e=>{if(held.has(e.code))keys.delete(held.get(e.code));held.delete(e.code)};onresize=resize;onblur=()=>{clearInputs();acc=last=0;pauseTiming()};
window.addEventListener('pagehide',()=>{clearInputs();acc=last=0;pauseTiming()});
document.addEventListener('visibilitychange',()=>{clearInputs();acc=last=0;samples.length=0});
let last=0,acc=0,stat=0;
function render(now){
 requestAnimationFrame(render);
 lesePad();
 let ms=last?max(0,now-last):0;last=now;
 if(document.hidden||!$('shade').hidden||$('align').open||ctxLost&&!flat){pauseTiming();paintPaused();last=0;return}
 if(travel){travelFrame(now);if(!travel){paintPaused();return}}
 else{acc+=min(.1,ms/1000);while(acc>=1/60){advanceWorld(1/60);acc-=1/60}}
 if(calm||abs(bob)<.00001)bob=0;
 let state=[P.x,P.z,P.y,P.yaw,P.pitch,bob,flat,day].join('|');
 let eco=$('mode').value==='eco';
 if((flat||eco||$('airStop').checked||tour?.paused)&&!changed&&lastDraw===state){
  if(!$('stats').hidden)$('stats').textContent=(flat?'2D':'3D')+' · Bild ruht\nLV95 '+(2645200+P.x).toFixed(1)+' / '+(1249900-P.z).toFixed(1);
  pauseTiming();samples.length=0;return
 }
 if(changed){samples.length=0;stat=now}
 if(!flat&&!changed&&!travel&&$('mode').value==='auto'&&now-lastQuality>2300&&now-stat>1250&&samples.length>=4){
  const a=samples.concat(ms>0&&ms<1500?[ms]:[]).sort((a,b)=>a-b),p50=a[floor(a.length*.5)],p95=a[floor(a.length*.95)];
  const next=p95>42||p50>29?max(.64,quality-.1):p95<21&&p50<18?min(1.15,quality+.045):quality;
  if(next!==quality){lastQuality=now;quality=next;paintPending=true}
 }
 if(paintPending)prepareBuffer();
 lastDraw=state;drawCount++;
 if(flat){pauseTiming();drawFlat()}else{
 stepNature(min(.1,ms/1000));placeCamera(eco);
 if(changed||!(frame%4)||tour?.regional)lod();
 uniforms.eco.value=eco?1:0;localTreeLOD(eco);renderWater(eco);renderer.render(scene,camera);recordTiming(now)
 }
 finishBoot();changed=false;frame++;if(ms>0&&ms<1500)samples.push(ms);
 if(now-stat>1250&&samples.length>=5){
 let s=samples.splice(0).sort((a,b)=>a-b),p50=s[floor(s.length*.5)],p95=s[floor(s.length*.95)];
 let label=spots.slice(1).sort((a,b)=>hypot(P.x-a[1],P.z-a[2])-hypot(P.x-b[1],P.z-b[2]))[0];
 if(!flat&&!tour?.bend&&!tour?.walk&&!tour?.art&&!tour?.regional)$('where').textContent=pathAssist?.name||(!core(P.x,P.z)?regionLabel(P.x,P.z):P.fly&&P.y>115?(P.x<710&&P.z>410&&P.z<950?'Altstadt':'Aarau'):hypot(P.x-label[1],P.z-label[2])<95?label[0]:'Aarau');
 $('stats').textContent=(flat?'2D':$('view').width+' × '+$('view').height+' · '+renderer.info.render.calls+' Aufrufe')+'\n'+Math.round(1000/p50)+' FPS Median · P95 '+Math.round(p95)+' ms\nLV95 '+(2645200+P.x).toFixed(1)+' / '+(1249900-P.z).toFixed(1)+(flat?'':'\nAugenhöhe '+(350+P.y).toFixed(1)+' m ü. M.');stat=now
 }
}
async function boot(){
 beginBoot();air.src=PHOTO;horizon.src=FAR;await Promise.all([air.decode(),horizon.decode()]);
 try{
 if(failedStarts>=2){$('retry3d').hidden=false;noGL=flat=true;$('mode').disabled=true;resize();visit(0);regionSelected=true;ready=true;$('loading').hidden=true;requestAnimationFrame(render);return}
 if(!window.DecompressionStream)throw Error('Dekompression fehlt');
 const opts={antialias:devicePixelRatio<1.4&&innerWidth>980,powerPreference:'high-performance',alpha:false};
 const context=$('view').getContext('webgl2',opts)||$('view').getContext('webgl',opts);
 if(!context)throw Error('Kein WebGL');
 $('status').textContent='Gelände und Gebäudedaten werden vorbereitet …';
 await Promise.all([loadData(),loadSurface(),loadRegion(),loadHydro()]);
 renderer=new T.WebGLRenderer({canvas:$('view'),context,...opts});
 if(renderer.capabilities.maxTextureSize<4096)throw Error('Texturlimit');
 camera=new T.PerspectiveCamera(62,1,.16,9800);scene=new T.Scene();
 for(let [k,v] of Object.entries({aerial:new T.Texture(air),hills:new T.Texture(horizon),facades:facade(),foliage:leaves()})){uniforms[k]={value:v};v.needsUpdate=true;v.anisotropy=min(4,renderer.capabilities.getMaxAnisotropy())}
 const cm=new T.DataTexture(surface,3200,2400,renderer.capabilities.isWebGL2?T.RedFormat:T.LuminanceFormat,T.UnsignedByteType);
 cm.minFilter=cm.magFilter=T.NearestFilter;cm.needsUpdate=true;uniforms.coverMap={value:cm};
 const reg=new T.DataTexture(landMask,4040,2775,renderer.capabilities.isWebGL2?T.RedFormat:T.LuminanceFormat,T.UnsignedByteType);
 reg.minFilter=reg.magFilter=T.NearestFilter;reg.needsUpdate=true;uniforms.regional={value:reg};
 waterTile();world=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide});
 lightMaterial=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:simple,side:T.DoubleSide});
 treeMaterial=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:branches,side:T.DoubleSide});
 landscape();landmarks();seedMeadows();finishNearTrees();resize();bake();
 $('view').addEventListener('webglcontextlost',e=>{e.preventDefault();ctxLost=true;clearInputs();toast('Grafik pausiert')});
 $('view').addEventListener('webglcontextrestored',()=>{
 // Restored WebGL contexts own fresh handles. Keep the CPU arrays, drop old disposal callbacks.
 for(const m of scene.children){
  const old=m.geometry,g=old.isInstancedBufferGeometry?new T.InstancedBufferGeometry():new T.BufferGeometry();
  if(old.isInstancedBufferGeometry)g.instanceCount=old.instanceCount;
  for(const [name,attribute] of Object.entries(old.attributes))g.setAttribute(name,attribute);
  if(old.index)g.setIndex(old.index);
  g.setDrawRange(old.drawRange.start,old.drawRange.count);
  g.boundingSphere=old.boundingSphere;g.boundingBox=old.boundingBox;
  m.geometry=g
 }
 for(const {obj} of photoSlots.values())obj.material.map.needsUpdate=true;
 twigMap.needsUpdate=true;riverTarget=null;climate.lastMirror=null;uniforms.hydro.value.needsUpdate=true;uniforms.mirrorOn.value=0;uniforms.reflected.value=null;
 shadow=null;roadOrigin=null;uniforms.depthTex.value=null;
 for(const key of ['rivers','regional','coverMap','aerial','hills','facades','foliage','roads'])uniforms[key].value.needsUpdate=true;
 bake();ctxLost=false;bufferKey='';paintPending=changed=true;last=0;toast('Grafik wiederhergestellt')
});
 }catch(err){console.warn(err);renderer=null;noGL=flat=true;$('mode').value='cpu';$('mode').disabled=true;toast('3D nicht verfügbar · Luftbild aktiv')}
 if(failedStarts===1&&!flat)$('mode').onchange();resize();visit(0);regionSelected=true;ready=true;$('loading').hidden=true;requestAnimationFrame(render)
}
function startApp(){boot().catch(e=>{$('status').textContent='Laden fehlgeschlagen. Bitte im Browser öffnen.';console.error(e)});
}
