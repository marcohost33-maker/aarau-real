// Zusatz der Auslieferung: ruhigeres Bild ohne schwarzes Aufblitzen, Gamepad, Wahl der Tasten, grosse Menüschrift, Rückstau im Gerätetest.
// Bewegung und Kollision bleiben die des gemessenen Modells: Jeder Schritt läuft durch dessen tick().

// --- Bild zwischen zwei Schritten ---
// Die App rechnet in festen Schritten von 1/60 s. Ohne Zwischenstellung zeigt ein Bild null, einen oder zwei Schritte.
const r10Tick=tick,r10Render=render,r10Record=recordTiming,r10Stats=captureStats;
const lage=()=>[P.x,P.y,P.z,P.yaw,P.pitch,bob];
let vorher=lage(),nachher=vorher;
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
 camera.position.set(x,y+b,z);camera.rotation.set(pitch,-yaw,0,'YXZ')
}

// --- Kein leeres Bild ---
// Eine neue Auflösung löscht die Leinwand. R10 zeichnete danach erst beim nächsten Bild und bei offenem Dialog gar nicht:
// Bei jedem Wechsel der automatischen Qualität blitzte es schwarz, nach dem Drehen des Geräts blieb der Hintergrund leer.
let leer=false;
const r10Resize=resize;
resize=onresize=()=>{r10Resize();leer=true};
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
  r10Tick(dt);
  [m.x,m.z,l.x,l.z]=alt;dazu.forEach(k=>keys.delete(k))
 }else r10Tick(dt);
 nachher=lage()
};
render=now=>{lesePad();r10Render(now);if(leer)fuelle()};

// --- Tastatur: eigene Tasten oder nur Pfeiltasten, einhändig und ohne Kürzel aus einzelnen Buchstaben (WCAG 2.1.4) ---
// Belegbar sind nur Buchstaben und Ziffern, jede höchstens einmal. Pfeile, Umschalt, Leertaste, Tab, Enter und Esc bleiben fest: Menü und Einstellungen sind so immer erreichbar.
const BEFEHLE=[['KeyW','Vorwärts'],['KeyS','Rückwärts'],['KeyA','Nach links'],['KeyD','Nach rechts'],['KeyE','Höher'],['KeyQ','Tiefer'],['KeyF','Zu Fuss oder Flug'],['KeyM','Orte und Karte'],['KeyL','Licht'],['KeyR','Zum Ausgangspunkt']];
const TASTE=/^(Key[A-Z]|Digit[0-9])$/,gewohnt=()=>BEFEHLE.map(b=>b[0]);
let belegung=gewohnt();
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
 const art=$('tasten').value;
 if(art==='alle'||e.altKey||e.ctrlKey||e.metaKey)return;
 if(art==='eigene'){
  // Im Menü bleiben Buchstaben frei, dort wählen sie in den Listen.
  if(!TASTE.test(e.code)||$('align').open||!$('shade').hidden)return;
  const c=BEFEHLE[belegung.indexOf(e.code)]?.[0];
  if(!c){e.stopImmediatePropagation();return}
  uebersetzt.set(e.code,c);Object.defineProperty(e,'code',{value:c});return
 }
 if(/^(Key|Digit)/.test(e.code)){e.stopImmediatePropagation();return}
 const c=nurPfeile[e.code]||flat&&flachPfeile[e.code];
 if(!c||tour?.art||$('align').open||!$('shade').hidden||e.target.matches?.('input,select'))return;
 e.preventDefault();keys.delete(e.code);uebersetzt.set(e.code,c);Object.defineProperty(e,'code',{value:c})
}
// Nicht in clearInputs: Das läuft auch mitten in einem Tastendruck, der eine Tour beendet, und die Taste bliebe hängen.
const r10Blur=onblur;
onblur=e=>{r10Blur(e);uebersetzt.clear()};

// --- Schrift und Tasten bleiben in diesem Browser, bis man sie zurücksetzt. Gespeichert wird nur, was vom Standard abweicht. ---
const WAHL='aarau-real-bedienung';
// «code» nennt die Lage auf einer US-Tastatur. Beschriftet ist nach Schweizer Tastatur, dort sind Y und Z vertauscht.
const nameVon=c=>({KeyY:'Z',KeyZ:'Y'})[c]||c.at(-1);
const allesGewohnt=()=>$('tasten').value==='alle'&&!$('gross').checked&&String(belegung)===String(gewohnt());
function zeigeBedienung(){
 const art=$('tasten').value,k=(art==='eigene'?belegung:gewohnt()).map(nameVon);
 document.body.classList.toggle('gross',$('gross').checked);
 $('belegung').hidden=art!=='eigene';$('zurueck').hidden=allesGewohnt();
 $('hilfe').textContent=art==='pfeile'?'↑ ↓ gehen · ← → drehen · Bild ↑ ↓ Höhe · Umschalt schneller · Esc schliessen'
  :k[0]+k[2]+k[1]+k[3]+' gehen · Pfeile blicken · Umschalt schneller · '+k[5]+'/'+k[4]+' Höhe · '+k[6]+' Modus · '+k[7]+' Karte · '+k[8]+' Licht · '+k[9]+' Start · Esc schliessen';
 for(const [id,i] of [['walk',6],['fly',6],['places',7],['sun',8],['up',4],['down',5]])$(id).title=$(id).title.split(' · ')[0]+(art==='pfeile'?'':' · '+k[i]);
 document.querySelectorAll('#belegung select').forEach((e,i)=>e.value=belegung[i])
}
function neueBedienung(hinweis=''){
 clearInputs();uebersetzt.clear();zeigeBedienung();
 let text=allesGewohnt()?'':'In diesem Browser gespeichert.';
 try{
  if(allesGewohnt())localStorage.removeItem(WAHL);
  else localStorage.setItem(WAHL,JSON.stringify({tasten:$('tasten').value,belegung,gross:$('gross').checked}))
 }catch{text='Dieser Browser speichert hier nichts. Die Wahl gilt bis zum Schliessen.'}
 $('gemerkt').textContent=[hinweis,text].filter(Boolean).join(' ')
}
let betreten={};
BEFEHLE.forEach(([,name],i)=>{
 const zeile=document.createElement('label'),e=document.createElement('select');
 for(const z of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')e.add(new Option(z,'Key'+({Y:'Z',Z:'Y'}[z]||z)));
 for(let z=0;z<10;z++)e.add(new Option(z,'Digit'+z));
 // Ist die Taste schon vergeben, tauschen beide. Pfeiltasten und Gamepad blättern durch die Liste: Getauscht wird immer gegen den Stand beim Betreten des Felds, sonst verschöbe jeder Zwischenschritt eine andere Taste.
 e.onchange=()=>{
  if(betreten.e!==e)betreten={e,stand:belegung};
  const vor=betreten.stand,j=vor.indexOf(e.value);
  belegung=vor.map((c,n)=>n===i?e.value:n===j?vor[i]:c);
  neueBedienung(j>=0&&j!==i?'«'+BEFEHLE[j][1]+'» liegt jetzt auf '+nameVon(vor[i])+'.':'')
 };
 e.onblur=()=>betreten={};
 zeile.append(name,e);$('belegung').append(zeile)
});
function ladeBedienung(){try{
 const w=JSON.parse(localStorage.getItem(WAHL));
 // Nur übernehmen, was vollständig stimmt. Eine doppelte oder fremde Taste könnte sonst einen Befehl unerreichbar machen.
 if(w&&['alle','pfeile','eigene'].includes(w.tasten)&&Array.isArray(w.belegung)&&w.belegung.length===BEFEHLE.length&&w.belegung.every(c=>typeof c==='string'&&TASTE.test(c))&&new Set(w.belegung).size===BEFEHLE.length){
  $('tasten').value=w.tasten;belegung=w.belegung;$('gross').checked=w.gross===true
 }
}catch{/* gesperrter Speicher oder fremder Inhalt: Es gilt der Standard */}}
ladeBedienung();zeigeBedienung();
$('tasten').onchange=$('gross').onchange=()=>neueBedienung();
$('zurueck').onclick=()=>{$('tasten').value='alle';$('gross').checked=false;belegung=gewohnt();betreten={};$('tasten').focus();neueBedienung('Schrift und Tasten sind wieder im Standard.')};

// --- Rückstau: Wie viele Bilder liegen bei der Grafik, wenn das nächste gezeichnet wird? Fragt nur nach, wartet nie. ---
recordTiming=now=>{
 r10Record(now);
 const c=capture,gl=renderer.getContext();
 if(!c?.live||!gl.fenceSync||ctxLost)return;
 c.zaeune=(c.zaeune||[]).filter(z=>{
  if(gl.clientWaitSync(z,0,0)===gl.TIMEOUT_EXPIRED)return true;
  gl.deleteSync(z);return false
 });
 c.stau=max(c.stau||0,c.zaeune.length);
 const z=c.zaeune.length<8&&gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(z)c.zaeune.push(z)
};
captureStats=()=>{const r=r10Stats();return r&&{...r,delivery:'R11',maxFramesPending:capture.stau??null}};
