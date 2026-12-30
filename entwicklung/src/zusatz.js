// Zusatz der Auslieferung: ruhigeres Bild ohne schwarzes Aufblitzen, Gamepad, Bedienung nur mit Pfeiltasten, Rückstau im Gerätetest.
// Modell, Bewegung und Kollision bleiben die gemessene R8: Jeder Schritt läuft durch deren tick().

// --- Bild zwischen zwei Schritten ---
// Die App rechnet in festen Schritten von 1/60 s. Ohne Zwischenstellung zeigt ein Bild null, einen oder zwei Schritte.
const r8Tick=tick,r8Render=render,r8Record=recordTiming,r8Stats=captureStats;
const lage=()=>[P.x,P.y,P.z,P.yaw,P.pitch,bob];
let vorher=lage(),nachher=vorher;
// Wer im System «Bewegung reduzieren» wählt, geht ohne Wippen der Kamera.
const ruhig=matchMedia('(prefers-reduced-motion:reduce)');
function stelleKamera(eco){
 leer=false;
 const jetzt=lage();
 // Nur der Weg des letzten Schritts wird verteilt. Ein Ortswechsel ausserhalb davon und Ziehen im Bild wirken sofort.
 const ruht=eco||tour?.paused||jetzt.some((v,i)=>i<3&&v!==nachher[i]),rest=ruht?0:1-clamp(acc*60);
 const [x,y,z,yaw,pitch,b]=jetzt.map((v,i)=>{
  let d=nachher[i]-vorher[i];
  if(i===3)d-=2*PI*Math.round(d/(2*PI));
  return v-rest*d
 });
 camera.position.set(x,ruhig.matches?y:y+b,z);camera.rotation.set(pitch,-yaw,0,'YXZ')
}

// --- Kein leeres Bild ---
// Eine neue Auflösung löscht die Leinwand. R8 zeichnete danach erst beim nächsten Bild und bei offenem Dialog gar nicht:
// Bei jedem Wechsel der automatischen Qualität blitzte es schwarz, nach dem Drehen des Geräts blieb der Hintergrund leer.
let leer=false;
const r8Resize=resize;
resize=onresize=()=>{r8Resize();leer=true};
function fuelle(){
 leer=false;
 if(flat)drawFlat();
 else if(renderer&&!ctxLost){const eco=$('mode').value==='eco';stelleKamera(eco);uniforms.eco.value=eco?1:0;renderer.render(scene,camera)}
}

// --- Gamepad mit Standardbelegung ---
let padDa=false,pad=null,gedrueckt=[];
const padTasten=[[5,'ShiftLeft'],[6,'KeyQ'],[7,'KeyE']],padAn=i=>!!pad.buttons[i]&&(pad.buttons[i].pressed||pad.buttons[i].value>.4);
window.addEventListener('gamepadconnected',e=>{
 padDa=true;toast(e.gamepad.mapping==='standard'?'Gamepad bereit · Belegung in den Einstellungen':'Dieses Gamepad hat keine Standardbelegung')
});
function lesePad(){
 const neuDa=!pad;pad=null;
 if(padDa&&document.hasFocus())for(const g of navigator.getGamepads())if(g?.connected&&g.mapping==='standard'){pad=g;break}
 const an=pad?pad.buttons.map((_,i)=>padAn(i)):[],neu=neuDa?[]:an.flatMap((v,i)=>v&&!gedrueckt[i]?[i]:[]);
 // Browser melden ein Gamepad erst nach einem Knopfdruck. Dieser erste Druck weckt nur.
 gedrueckt=an;neu.forEach(padKnopf)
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
 if(i===0){if(k>=0)e.click()}
 else if(seite&&e.matches('select')){const n=clamp(e.selectedIndex+seite,0,e.length-1);if(n!==e.selectedIndex){e.selectedIndex=n;e.dispatchEvent(new Event('change'))}}
 else if(seite&&e.matches('input[type=range]')){e[seite>0?'stepUp':'stepDown']();e.dispatchEvent(new Event('input'))}
 else if(i>=12&&i<=15)alle[(k+(i===12||i===14?-1:1)+alle.length)%alle.length].focus({focusVisible:true})
}
tick=dt=>{
 vorher=lage();
 if(pad&&!tour){
  const m=pads.move,l=pads.look,alt=[m.x,m.z,l.x,l.z],[ax=0,az=0,bx=0,bz=0]=pad.axes,a=steer(ax,az,.15),b=steer(bx,bz,.15);
  const dazu=padTasten.flatMap(([i,k])=>padAn(i)&&!keys.has(k)?[k]:[]);
  m.x+=a.x;m.z+=a.z;l.x=clamp(l.x+b.x,-1,1);l.z=clamp(l.z+b.z,-1,1);dazu.forEach(k=>keys.add(k));
  r8Tick(dt);
  [m.x,m.z,l.x,l.z]=alt;dazu.forEach(k=>keys.delete(k))
 }else r8Tick(dt);
 nachher=lage()
};
render=now=>{lesePad();r8Render(now);if(leer)fuelle()};

// --- Nur Pfeiltasten: einhändig und ohne Kürzel aus einzelnen Buchstaben (WCAG 2.1.4) ---
const nurPfeile={ArrowUp:'KeyW',ArrowDown:'KeyS',PageUp:'KeyE',PageDown:'KeyQ'},flachPfeile={ArrowLeft:'KeyA',ArrowRight:'KeyD'};
const uebersetzt=new Map();
function uebersetze(e){
 // Jede Taste löst genau das, was ihr letzter Druck gesetzt hat. Geht das Loslassen verloren, etwa in einem anderen Fenster, zählt erst der nächste Druck.
 const alt=uebersetzt.get(e.code);uebersetzt.delete(e.code);
 if(e.type==='keyup'){
  // Loslassen gilt immer, auch wenn inzwischen Ctrl gedrückt oder ein Menü offen ist. Sonst hängt die Taste.
  if(alt)Object.defineProperty(e,'code',{value:alt});
  return
 }
 if(alt)keys.delete(alt);
 if($('tasten').value!=='pfeile'||e.altKey||e.ctrlKey||e.metaKey)return;
 if(/^(Key|Digit)/.test(e.code)){e.stopImmediatePropagation();return}
 const c=nurPfeile[e.code]||flat&&flachPfeile[e.code];
 if(!c||tour?.art||$('align').open||!$('shade').hidden||e.target.matches?.('input,select'))return;
 e.preventDefault();keys.delete(e.code);uebersetzt.set(e.code,c);Object.defineProperty(e,'code',{value:c})
}
// Nicht in clearInputs: Das läuft auch mitten in einem Tastendruck, der eine Tour beendet, und die Taste bliebe hängen.
const r8Blur=onblur;
onblur=e=>{r8Blur(e);uebersetzt.clear()};
$('tasten').onchange=()=>{clearInputs();uebersetzt.clear()};

// --- Rückstau: Wie viele Bilder liegen bei der Grafik, wenn das nächste gezeichnet wird? Fragt nur nach, wartet nie. ---
recordTiming=now=>{
 r8Record(now);
 const c=capture,gl=renderer.getContext();
 if(!c?.live||!gl.fenceSync||ctxLost)return;
 c.zaeune=(c.zaeune||[]).filter(z=>{
  if(gl.clientWaitSync(z,0,0)===gl.TIMEOUT_EXPIRED)return true;
  gl.deleteSync(z);return false
 });
 c.stau=max(c.stau||0,c.zaeune.length);
 const z=c.zaeune.length<8&&gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(z)c.zaeune.push(z)
};
captureStats=()=>{const r=r8Stats();return r&&{...r,delivery:'R8.2',maxFramesPending:capture.stau??null}};
