
// The renderer owns the pixel buffer. Adjust it only inside a drawing callback.
let paintPending=true,bufferKey='',lastPose=null;
function prepareBuffer(){
 if(flat){
  const c=$('flat'),ratio=min(devicePixelRatio||1,2,sqrt(2050000/(sw*sh)));
  const w=max(1,floor(sw*ratio)),h=max(1,floor(sh*ratio));
  if(c.width!==w)c.width=w;
  if(c.height!==h)c.height=h;
  c.getContext('2d').setTransform(w/sw,0,0,h/sh,0,0);
 }else{
  const mode=$('mode').value,q=mode==='eco'?.72:mode==='max'?1.7:quality;
  const ratio=min((devicePixelRatio||1)*q,1.32*q,sqrt((mode==='eco'?680000:mode==='max'?4200000:2050000)/(sw*sh)));
  const key=[sw,sh,floor(sw*ratio),floor(sh*ratio)].join('/');
  if(key!==bufferKey){renderer.setDrawingBufferSize(sw,sh,ratio);bufferKey=key}
 }
 paintPending=false
}
function pose(){return [P.x,P.y,P.z,P.yaw,P.pitch,bob]}
function advanceWorld(dt){
 const a=pose(),was=tour;
 stepWithController(dt);
 lastPose=was===tour?[a,pose()]:null
}
function placeCamera(eco){
 const p=pose();
 if(lastPose&&!flat&&!eco&&!travel&&!tour?.paused&&!tour?.art){
  const [a,b]=lastPose,u=1-clamp(acc*60);
  if(p[0]===b[0]&&p[1]===b[1]&&p[2]===b[2]&&hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])<8){
   for(let i=0;i<6;i++){
    let d=b[i]-a[i];
    if(i===3)d-=2*PI*Math.round(d/(2*PI));
    p[i]-=u*d
   }
  }
 }
 camera.position.set(p[0],p[1]+(calm?0:p[5])-(P.fly?0:duckAt(p[0],p[2])),p[2]);
 camera.rotation.set(clamp(p[4],-1.51,1.5),-p[3],0,'YXZ')
}
function paintPaused(){
 if(!paintPending||!ready||document.hidden||ctxLost&&!flat)return;
 prepareBuffer();
 if(flat)drawFlat();
 else{
  const eco=$('mode').value==='eco';
  placeCamera(eco);uniforms.eco.value=eco?1:0;lod();localTreeLOD(eco);renderWater(eco);renderer.render(scene,camera)
 }
}

// An interrupted first draw is a signal, not proof of an out-of-memory error.
const startKey='aarau.r19.boot';
let failedStarts=0,firstPaint=true;
try{failedStarts=clamp(Number(sessionStorage.getItem(startKey))||0,0,2)}catch{}
function beginBoot(){
 if(failedStarts>0)$('mode').value=failedStarts===1?'eco':'cpu';
 try{sessionStorage.setItem(startKey,String(min(2,failedStarts+1)))}catch{}
}
function finishBoot(){
 if(!firstPaint)return;
 firstPaint=false;
 try{sessionStorage.removeItem(startKey)}catch{}
 if(failedStarts)toast(failedStarts===1?'Neustart im Sparmodus':'Neustart im Luftbild · 3D in Einstellungen erneut starten')
}
addEventListener('pagehide',()=>{try{sessionStorage.removeItem(startKey)}catch{}});
$('retry3d').onclick=()=>{try{sessionStorage.removeItem(startKey)}catch{} location.reload()};

// Bindings use physical keys. Only an explicit choice is written to local storage.
const configKey='aarau.r11.input',bindings=[
 ['KeyW','Vorwärts'],['KeyS','Rückwärts'],['KeyA','Nach links'],['KeyD','Nach rechts'],
 ['KeyE','Höher'],['KeyQ','Tiefer'],['KeyF','Gehen / Flug'],['KeyM','Karte'],['KeyL','Licht'],['KeyR','Startpunkt']
];
const defaults=()=>bindings.map(([k])=>k);
let mapping=defaults(),held=new Map();
const legalKey=k=>typeof k==='string'&&/^(?:Key[A-Z]|Digit[0-9])$/.test(k);
function validControls(o){
 return o&&Array.isArray(o.map)&&o.map.length===bindings.length&&o.map.every(legalKey)&&
  new Set(o.map).size===o.map.length&&['normal','arrows','own'].includes(o.type)&&typeof o.big==='boolean'
}
function profileValues(){return {map:mapping.slice(),type:$('layout').value,big:$('big').checked}}
function restoreControls(){
 try{
  const o=JSON.parse(localStorage.getItem(configKey));
  if(!validControls(o))return;
  mapping=o.map;$('layout').value=o.type;$('big').checked=o.big===true;$('saveKeys').checked=true
 }catch{}
}
function refreshControls(save){
 if(save)profileSerial++;
 const own=$('layout').value==='own',arrows=$('layout').value==='arrows';
 $('bindList').hidden=!own;
 $('keyHints').textContent=arrows?'↑ ↓ bewegen · ← → drehen oder Karte verschieben · Bild ↑ ↓ Höhe. Buchstabenkürzel sind aus.':
 bindings.map(([k,label],i)=>label+' '+(own?mapping[i]:k).at(-1)).join(' · ');
 document.body.classList.toggle('readable',$('big').checked);
 for(const [id,key] of [['walk',6],['fly',6],['places',7],['sun',8],['up',4],['down',5]]){
  const e=$(id);e.title=e.getAttribute('aria-label')+(arrows?'':' · '+(own?mapping:defaults())[key].at(-1))
 }
 if(!save){
  if($('saveKeys').checked)$('saveInfo').textContent='Gespeicherte Einstellungen geladen.';
  return
 }
 clearInputs();
 try{
  if($('saveKeys').checked){
   localStorage.setItem(configKey,JSON.stringify(profileValues()));
   $('saveInfo').textContent='In diesem Browser für diese Adresse gespeichert.'
  }else{localStorage.removeItem(configKey);$('saveInfo').textContent='Nur für diese Sitzung.'}
 }catch{$('saveInfo').textContent='Browserspeicher gesperrt. Änderungen gelten für diese Sitzung.'}
}
function renderKeys(){
 $('bindList').replaceChildren();
 bindings.forEach(([k,name],i)=>{
  const row=document.createElement('label'),e=document.createElement('select');
  row.append(name,e);$('bindList').append(row);
  for(const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789')e.add(new Option(c,(c<='9'?'Digit':'Key')+c));
  e.value=mapping[i];
  e.onchange=()=>{
   const j=mapping.indexOf(e.value);
   if(j>=0){mapping[j]=mapping[i];$('bindList').querySelectorAll('select')[j].value=mapping[j]}
   mapping[i]=e.value;refreshControls(true);
   if(j>=0)$('saveInfo').textContent+=' Tasten getauscht mit «'+bindings[j][1]+'».'
  }
 })
}
let profileSerial=0;
restoreControls();renderKeys();refreshControls(false);
$('profileSave').onclick=()=>{
 const blob=new Blob([JSON.stringify({format:'aarau.controls.v1',...profileValues()},null,2)],{type:'application/json'});
 const link=document.createElement('a');
 link.href=URL.createObjectURL(blob);link.download='Aarau_Bedienung.json';link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),5000);
 $('presetMessage').textContent='Export angefordert. Die Datei enthält Schriftgrösse und Tastaturbelegung.'
};
$('profileLoad').onclick=()=>{$('profileFile').value='';$('profileFile').click()};
$('profileFile').onchange=async()=>{
 const file=$('profileFile').files[0];if(!file)return;
 const rev=++profileSerial;
 try{
  if(file.size>4096)throw Error();
  const data=JSON.parse(await file.text());
  if(rev!==profileSerial)return;
  if(!validControls(data)||data.format!=='aarau.controls.v1'||Object.keys(data).length!==4)throw Error();
  mapping=data.map.slice();$('layout').value=data.type;$('big').checked=data.big;
  renderKeys();refreshControls(true);
  $('presetMessage').textContent='Profil geladen. Die Speicherwahl dieses Geräts bleibt erhalten.'
 }catch{if(rev===profileSerial)$('presetMessage').textContent='Profil ungültig. Deine bisherigen Einstellungen bleiben erhalten.'}
};
for(let id of ['layout','big','saveKeys'])$(id).onchange=()=>refreshControls(true);
$('resetKeys').onclick=()=>{$('presetMessage').textContent='Standardbelegung wiederhergestellt.';mapping=defaults();$('layout').value='normal';$('big').checked=$('saveKeys').checked=false;renderKeys();refreshControls(true)};
function logicalKey(code){
 const mode=$('layout').value;
 if(mode==='arrows'){
  if(legalKey(code))return '';
  return ({ArrowUp:'KeyW',ArrowDown:'KeyS',PageUp:'KeyE',PageDown:'KeyQ'})[code]||(flat&&({ArrowLeft:'KeyA',ArrowRight:'KeyD'})[code])||code
 }
 if(mode==='own'&&legalKey(code))return bindings[mapping.indexOf(code)]?.[0]||'';
 return code
}
// --- Gamepad mit Standardbelegung ---
let pad=null,gedrueckt=[],padIdentity=null;
function forgetPad(){pad=null;padIdentity=null;gedrueckt=[]}
window.addEventListener('gamepaddisconnected',e=>{if(pad?.index===e.gamepad.index)forgetPad()});
window.addEventListener('blur',forgetPad);
const padTasten=[[5,'ShiftLeft'],[6,'KeyQ'],[7,'KeyE']],padAn=i=>!!pad.buttons[i]&&(pad.buttons[i].pressed||pad.buttons[i].value>.4);
window.addEventListener('gamepadconnected',e=>{
 toast(e.gamepad.mapping==='standard'?'Gamepad bereit · Belegung in den Einstellungen':'Dieses Gamepad hat keine Standardbelegung')
});
function lesePad(){
 pad=null;
 if(!document.hidden&&document.hasFocus()){
  try{for(const g of navigator.getGamepads())if(g?.connected&&g.mapping==='standard'){pad=g;break}}catch{}
 }
 const next=pad?[pad.index,pad.id,pad.mapping]:null;
 const neuDa=!padIdentity||!next||next.some((v,i)=>v!==padIdentity[i]);
 padIdentity=next;
 const an=pad?pad.buttons.map((_,i)=>padAn(i)):[],neu=neuDa?[]:an.flatMap((v,i)=>v&&!gedrueckt[i]?[i]:[]);
 // Browser melden ein Gamepad erst nach einem Knopfdruck. Dieser erste Druck weckt nur.
 gedrueckt=an;if(neu.length)padKnopf(neu[0])
}
function padKnopf(i){
 if(travel){if(i===1)endJourney();return}
 if($('align').open){if(i===1)$('align').close();return}
 if(!$('shade').hidden){padMenu(i);return}
 if(tour?.art){if(i===1)$('endArt').click();else if(i===14||i===15)showArt(tour.n+(i===14?-1:1));return}
 if(tour){if(i===0)pauseTour();else if(i===1)stopTour();return}
 ({0:land,2:toggleLight,3:()=>modal('dest'),8:()=>visit(0),9:()=>modal('prefs')})[i]?.()
}
function padMenu(i){
 if(i===1||i===9){modal();return}
 const alle=[...$('shade').querySelectorAll('button,input,select')].filter(e=>!e.disabled&&e.getClientRects().length);
 const e=document.activeElement,k=alle.indexOf(e),seite=i===15?1:i===14?-1:0;
 if(i===0){if(k>=0&&!e.matches('select'))e.click()}
 else if(seite&&e.matches('select')){const n=clamp(e.selectedIndex+seite,0,e.length-1);if(n!==e.selectedIndex){e.selectedIndex=n;e.dispatchEvent(new Event('change'))}}
 else if(seite&&e.matches('input[type=range]')){e[seite>0?'stepUp':'stepDown']();e.dispatchEvent(new Event('input'))}
 else if(alle.length&&i>=12&&i<=15)alle[(k+(i===12||i===14?-1:1)+alle.length)%alle.length].focus({focusVisible:true})
}

function stepWithController(dt){
 if(pad&&!tour){
  const m=pads.move,l=pads.look,alt=[m.x,m.z,l.x,l.z],[ax=0,az=0,bx=0,bz=0]=pad.axes,a=steer(ax,az,.15),b=steer(bx,bz,.15);
  const dazu=padTasten.flatMap(([i,k])=>padAn(i)&&!keys.has(k)?[k]:[]);
  m.x+=a.x;m.z+=a.z;l.x=clamp(l.x+b.x,-1,1);l.z=clamp(l.z+b.z,-1,1);dazu.forEach(k=>keys.add(k));
  try{tick(dt)}finally{[m.x,m.z,l.x,l.z]=alt;dazu.forEach(k=>keys.delete(k))}
 }else tick(dt);

};

