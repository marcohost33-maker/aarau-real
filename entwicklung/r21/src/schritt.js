// --- Gehen mit Anlauf und Steigung, Sprung, Ausgleiten im Flug ---
// Nur das Tempo ändert sich. Ob ein Schritt erlaubt ist, entscheidet weiterhin allein integrateMotion.
const stand={x:NaN,z:NaN,auge:NaN,fuss:0};
const gang={lauf:0,steil:0,tempo:1,vx:0,vz:0,hop:0,alt:0,vy:0,feder:0,federV:0};
const ERDE=9.81,ABSPRUNG=2.4; // 29 cm hoch. Mit 1,68 m Augenhöhe bleibt der Blick unter dem niedrigsten Durchgang von 2,04 m.
// Form nach Tobler 1993: bergauf und steil bergab langsamer. Auf flachem Gefälle nicht schneller, das bestätigen GPS-Messungen nicht.
const steigTempo=s=>clamp(Math.exp(-3.5*(abs(s+.05)-.05)),.35,1);
function anlauf(dt,staerke){
 // Aus dem Stand in rund 0,2 s auf volles Tempo. Loslassen hält sofort, damit niemand über eine Kante rutscht.
 gang.lauf=staerke>0?min(1,gang.lauf+dt/.2):0;
 return gang.lauf*(2-gang.lauf)*gang.tempo
}
function gleiten(dt,dx,dz){
 const k=-Math.expm1(-dt/.16);gang.vx+=(dx/dt-gang.vx)*k;gang.vz+=(dz/dt-gang.vz)*k;
 if(!dx&&!dz&&hypot(gang.vx,gang.vz)<.05)gang.vx=gang.vz=0;
 return [gang.vx*dt,gang.vz*dt]
}
function nachSchritt(dt,x,y,z){
 const weg=hypot(P.x-x,P.z-z),fuss=!P.fly&&!flat;
 const k=-Math.expm1(-dt/.3);
 if(fuss&&weg>.0005)gang.steil+=(clamp((P.y-y)/weg,-2.5,2.5)-gang.steil)*k;else if(!weg)gang.steil*=1-k;
 gang.tempo=fuss?steigTempo(gang.steil):1;
 springSchritt(dt,fuss)
}
function springSchritt(dt,fuss){
 gang.alt=gang.hop;
 if(!fuss){gang.hop=gang.alt=gang.vy=gang.feder=gang.federV=0;return}
 if(gang.hop>0||gang.vy>0){
  // Wurf ohne Luftwiderstand, je Schritt genau.
  gang.hop+=gang.vy*dt-.5*ERDE*dt*dt;gang.vy-=ERDE*dt;
  if(gang.hop<=0){gang.federV=calm?0:max(-1.1,gang.vy*.38);gang.hop=gang.vy=0}
 }
 // Die Knie fangen die Landung ab: kritisch gedämpfte Feder, schwingt nicht nach.
 if(gang.feder||gang.federV){
  const w=16,c=gang.federV+w*gang.feder,e=Math.exp(-w*dt);gang.feder=(gang.feder+c*dt)*e;gang.federV=(c-w*(gang.feder/e))*e;
  if(abs(gang.feder)+abs(gang.federV)*.05<.0004)gang.feder=gang.federV=0
 }
}
function springe(){
 if(P.fly||flat||tour||travel||gang.hop>0||gang.vy>0||duckAt(P.x,P.z)>0)return false;
 gang.vy=ABSPRUNG;return true
}
const sprungHoehe=()=>P.fly||flat?0:gang.alt+(gang.hop-gang.alt)*clamp(acc*60)+gang.feder;
function ruhig(){gang.lauf=gang.vx=gang.vz=gang.hop=gang.alt=gang.vy=gang.feder=gang.federV=0}
// Die Leertaste löst auf Knöpfen und Feldern weiterhin diese aus und springt nur sonst.
addEventListener('keydown',e=>{
 if(e.code!=='Space'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||!ready||!$('shade').hidden||$('align').open||travel||tour)return;
 if(document.activeElement?.closest('button,input,select,summary,a'))return;
 if(springe())e.preventDefault()
});
// Nach einem Klick behält ein Knopf sonst den Fokus, und die Leertaste löste ihn nochmals aus. Wer mit der Tastatur bedient, behält ihn.
for(const id of ['walk','fly','speed','sun','sprung'])$(id).addEventListener('click',e=>{if(e.detail)e.currentTarget.blur()});
// Sprungknopf: Beim Berühren, nicht erst beim Loslassen. Neben dem Daumen auf dem Gehfeld gibt iOS für den zweiten Finger gar keinen Klick. Der Klick bleibt für Tastatur und Bildschirmleser.
let knopfZeit=-1e9;
$('sprung').addEventListener('pointerdown',e=>{if(e.button!==0)return;knopfZeit=performance.now();springe()});
$('sprung').addEventListener('click',()=>{if(performance.now()-knopfZeit>1500)springe()});
