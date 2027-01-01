// --- Sonnenstand, Tageslicht, Wolken und Nebel ---
// Sonnenort nach Meeus, Astronomical Algorithms, Kap. 25 (niedrige Genauigkeit), Ort Aarau. Azimut ab geografisch Nord über Osten.
// Das Modell liegt im Landesgitter LV95. Dessen Nord weicht in Aarau um 0,442° ab (FERN.gitter), jede Richtung wird darum beim Übergang ins Modell gedreht.
const AARAU=[47.3925,8.0444],GRAD=PI/180;
function sonnenstand(ms){
 const d=ms/864e5-10957.5,t=d/36525,rund=x=>x-360*floor(x/360);
 const l=280.46646+t*(36000.76983+t*.0003032),m=(357.52911+t*(35999.05029-t*.0001537))*GRAD;
 const c=(1.914602-t*(.004817+t*.000014))*sin(m)+(.019993-.000101*t)*sin(2*m)+.000289*sin(3*m);
 const om=(125.04-1934.136*t)*GRAD,la=(l+c-.00569-.00478*sin(om))*GRAD,ep=(23.4392911-t*.0130042+.00256*cos(om))*GRAD;
 const ra=atan2(cos(ep)*sin(la),cos(la)),de=Math.asin(sin(ep)*sin(la)),b=AARAU[0]*GRAD;
 const stern=rund(280.46061837+360.98564736629*d+AARAU[1]),H=stern*GRAD-ra;
 const wahr=Math.asin(sin(b)*sin(de)+cos(b)*cos(de)*cos(H))/GRAD;
 const az=rund(180+atan2(sin(H),cos(H)*sin(b)-Math.tan(de)*cos(b))/GRAD);
 // Strahlenbrechung nach Sæmundsson. Unter dem Horizont läuft sie aus, statt an der Polstelle auszubrechen.
 const r=wahr>-1?1.02/Math.tan((wahr+10.3/(wahr+5.11))*GRAD)/60:0;
 return {az,wahr,hoch:wahr+max(0,r)}
}
// Sommerzeit: letzter Sonntag im März bis letzter Sonntag im Oktober, Wechsel um 01:00 UTC.
function letzterSonntag(jahr,monat){const t=new Date(Date.UTC(jahr,monat+1,0,1));t.setUTCDate(t.getUTCDate()-t.getUTCDay());return +t}
const zeitzone=ms=>{const j=new Date(ms).getUTCFullYear();return ms>=letzterSonntag(j,2)&&ms<letzterSonntag(j,9)?120:60};
function ortszeit(tag,minuten){
 const [j,m,d]=tag.split('-').map(Number),roh=Date.UTC(j,m-1,d)+minuten*6e4;
 const a=roh-zeitzone(roh-36e5)*6e4;
 return a
}
const ausMs=ms=>{const t=new Date(ms+zeitzone(ms)*6e4);return [t.toISOString().slice(0,10),t.getUTCHours()*60+t.getUTCMinutes()+t.getUTCSeconds()/60]};
const alsUhr=m=>{m=Math.round(m)%1440;return String(floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
// Auf- und Untergang des oberen Sonnenrands am freien Horizont. Die Hügel rechnet bergzeiten.
function sonnenzeiten(tag){
 const start=ortszeit(tag,0),f=m=>sonnenstand(start+m*6e4).wahr+.833,aus=[null,null];
 for(let m=0;m<1440;m+=20){
  const a=f(m),b=f(m+20);if(a<0===b<0)continue;
  let u=m,v=m+20;for(let i=0;i<14;i++){const w=(u+v)/2;if(f(w)<0===a<0)u=w;else v=w}
  aus[a<0?0:1]=ausMs(start+u*6e4)[1]
 }
 return aus
}
// Luftweg nach Kasten und Young 1989. Streuung und Dunst für Rot, Grün und Blau bei 680, 550 und 440 nm:
// Rayleigh auf 385 m ü. M. und klare Luft nach Ångström (Trübung .05, Exponent 1.3).
const luftweg=h=>{h=max(-.5,h);return 1/(sin(max(0,h)*GRAD)+.50572*Math.pow(h+6.07995,-1.6364))};
const TIEFE=[.68,.55,.44].map(w=>.008735*Math.pow(w,-4.08)*.955+.05*Math.pow(w,-1.3));
const durchlass=h=>TIEFE.map(t=>Math.exp(-t*luftweg(h)));
const HELL=[.2126,.7152,.0722],helligkeit=c=>c.reduce((s,x,i)=>s+x*HELL[i],0);
// Das feste Taglicht von R21 steht auf 46,9° im Südwesten, wie am 16. August um 15:40 Uhr. Dort gibt die Rechnung genau dessen Farben.
const TAG={tag:'2026-08-16',minuten:940,sonne:[-.7,1,.62]},ABEND={tag:'2026-08-16',minuten:1195};
const MITTAG=Math.atan(1/hypot(TAG.sonne[0],TAG.sonne[2]))/GRAD;
const BASIS={a:[.73,.79,.88],s:[.48,.42,.34]},NORMAL=durchlass(MITTAG);
// Stützwerte des Himmels je Sonnenhöhe: Umgebungslicht, Horizont gegenüber der Sonne, Horizont zur Sonne, Zenit, Dunst gegenüber, Dunst zur Sonne, Wolken.
// Die Farben waren zuerst nach Auge gesetzt. Gegen eine Streuungsrechnung mit Ozon (himmelsfarben.py) geprüft: Ihre Änderung mit der Sonnenhöhe stimmt auf wenige Hundertstel,
// nur der Horizont gegenüber der tiefen Sonne war zu blau. Dort steht jetzt ein Wert zwischen Rechnung und Augeneindruck, denn das Auge gleicht warmes Licht zum Teil aus.
const HIMMEL=[
 [-18,[.15,.17,.25],[.022,.032,.066],[.024,.034,.068],[.008,.014,.038],[.020,.028,.056],[.021,.029,.057],[.030,.035,.055]],
 [-12,[.165,.19,.285],[.042,.066,.135],[.088,.105,.165],[.018,.034,.092],[.038,.058,.115],[.066,.082,.135],[.050,.062,.105]],
 [-6,[.225,.26,.38],[.18,.215,.31],[.49,.375,.31],[.055,.118,.245],[.16,.19,.265],[.365,.305,.28],[.20,.20,.29]],
 [-2,[.32,.345,.46],[.355,.36,.455],[.81,.57,.41],[.125,.23,.39],[.32,.33,.415],[.67,.515,.41],[.58,.42,.42]],
 [1,[.44,.45,.54],[.61,.52,.50],[1.,.67,.36],[.175,.32,.495],[.54,.48,.475],[.86,.63,.46],[.90,.66,.55]],
 [6,[.56,.58,.66],[.745,.72,.68],[.98,.81,.56],[.22,.42,.62],[.68,.67,.645],[.90,.76,.61],[1.,.84,.70]],
 [15,[.66,.70,.78],[.83,.85,.84],[.95,.895,.78],[.235,.48,.72],[.77,.81,.815],[.89,.85,.79],[1.,.93,.85]],
 [30,[.715,.77,.855],[.87,.91,.94],[.90,.92,.92],[.24,.51,.77],[.81,.87,.925],[.83,.875,.91],[1.,.97,.93]],
 [40,BASIS.a,[.88,.92,.95],[.88,.92,.95],[.24,.52,.78],[.82,.88,.94],[.82,.88,.94],[1.,.98,.95]]
];
function himmelBei(h){
 if(h>=40)return HIMMEL.at(-1).slice(1);
 if(h<=-18)return HIMMEL[0].slice(1);
 const i=HIMMEL.findIndex(r=>r[0]>h),a=HIMMEL[i-1],b=HIMMEL[i],u=(h-a[0])/(b[0]-a[0]);
 return a.slice(1).map((c,k)=>c.map((x,j)=>x+(b[k+1][j]-x)*u))
}
// Reine Rechnung ohne Grafik, damit Tests sie prüfen können. h: scheinbare Sonnenhöhe, bedeckt: 0 bis 1.
function tageslicht(h,bedeckt=0){
 const [a,g,s,z,dg,ds,w]=himmelBei(h).map(c=>c.slice()),roh=durchlass(h).map((x,i)=>x/NORMAL[i]),weiss=helligkeit(roh),t=roh.map(x=>x+.2*(weiss-x));
 // Farbe aus der Luft, zu einem Fünftel ausgeglichen, Helligkeit wie ein Auge, das sich anpasst: Vom Abfall bleibt die Wurzel.
 const l=helligkeit(t),auf=clamp((h+.27)/.54),k=auf*auf*(3-2*auf)*Math.pow(l,.5)/l*(1-.96*bedeckt);
 const direkt=t.map((x,i)=>BASIS.s[i]*min(2.2,x*k));
 for(const c of [a,g,s,z,dg,ds,w]){const grau=helligkeit(c)*(c===z?1.75:c===w?.78:c===a?1.03:.93);for(let i=0;i<3;i++)c[i]+=(grau*[.98,1,1.03][i]-c[i])*bedeckt*.88}
 return {a,g,s,z,dg,ds,w,direkt,rel:t.map(x=>min(2.2,x*k)),nacht:ease((1-h)/6.5),sterne:ease((-7-h)/8)*(1-bedeckt)}
}
// Anteil beleuchteter Zimmer über den Tag, grob nach Schlaf- und Wachzeiten.
const WACH=[[0,.16],[1,.07],[2,.035],[4.5,.03],[5.5,.12],[7,.45],[8.5,.38],[16,.38],[18,.55],[21,.62],[22.5,.42],[23.5,.22],[24,.16]];
const wachBei=m=>{m=m/60;const i=max(1,WACH.findIndex(r=>r[0]>=m)),a=WACH[i-1],b=WACH[i];return a[1]+(b[1]-a[1])*(m-a[0])/(b[0]-a[0])};
const imBild=()=>licht.art==='tag'?TAG:licht.art==='abend'?ABEND:licht;
const licht={art:'tag',tag:TAG.tag,minuten:TAG.minuten,nr:0,hoch:MITTAG,az:228.5,gebacken:null,weg:[0,0],staerke:1,ablauf:0,anzeige:-1};
const farbe=()=>({value:new T.Vector3()});
Object.assign(uniforms,{
 lichtA:farbe(),lichtS:farbe(),gesamt:{value:new T.Vector3(1,1,1)},himmelG:farbe(),himmelS:farbe(),himmelZ:farbe(),dunst:farbe(),dunstSonne:farbe(),wolkenFarbe:farbe(),
 sonnenFarbe:farbe(),glanzFarbe:farbe(),sonne:{value:new T.Vector3(...TAG.sonne).normalize()},quelle:{value:new T.Vector3(...TAG.sonne).normalize()},mond:{value:new T.Vector4(0,1,0,0)},tonA:farbe(),tonS:farbe(),
 nacht:{value:0},wach:{value:0},sterne:{value:0},bezug:{value:0},herbst:{value:new T.Vector2()},
 wolken:{value:new T.Vector4(0,0,1/700,.72)},wolkenRand:{value:new T.Vector2(.48,.8)},wolkenWeg:{value:new T.Vector2()},nebel:{value:new T.Vector4(0,22,22,1)}
});
// Laub in den Tieflagen des Mittellands. Erster Wert: Färbung ab Ende September, am stärksten um den 1. November. Zweiter Wert: kahl von Ende November bis in den April.
function laubfarbe(tag){
 const [,m,d]=tag.split('-').map(Number),n=(m-1)*30.4+d;
 return [n>180?ease((n-262)/42):1-ease((n-92)/12),n>180?ease((n-314)/24):1-ease((n-88)/24)]
}
function sonnePeilen(){
 if(licht.art==='tag')return {az:atan2(TAG.sonne[0],-TAG.sonne[2])/GRAD+360+FERN.gitter,hoch:MITTAG,wahr:MITTAG,mond:null};
 const im=imBild(),ms=ortszeit(im.tag,im.minuten);return {...sonnenstand(ms),mond:mondstand(ms)}
}
function setzeLicht(){
 const U=uniforms,peil=sonnePeilen(),{az,hoch,mond}=peil,b=+$('bewoelkung').value*.01,dicht=ease((b-.62)/.38),n=+$('nebelDichte').value*.01;
 const f=tageslicht(hoch,dicht),setze=(k,c)=>U[k].value.set(...c),zeige=(v,a,h)=>{const c=cos(h*GRAD);a-=FERN.gitter;v.set(sin(a*GRAD)*c,sin(h*GRAD),-cos(a*GRAD)*c)};
 // Finsternis: Das Auge passt sich an, darum wie beim tiefen Stand die Wurzel.
 const abstand=mond?trennung(peil,mond):180,fehlt=mond&&hoch>-1?bedeckung(abstand,mond.weit):0;licht.fehlt=fehlt;
 if(fehlt){const k=sqrt(max(.0004,1-fehlt));for(const c of [f.a,f.g,f.s,f.z,f.dg,f.ds,f.w,f.direkt,f.rel])for(let i=0;i<3;i++)c[i]*=k}
 // Nach der Dämmerung wirft der Mond das Licht. Vollmond gibt etwa einen Drittel des Umgebungslichts, der Halbmond entsprechend weniger.
 const helle=mond&&hoch<-5&&mond.hoch>-.3?sqrt(mondHelle(abstand))*ease((-5-hoch)/5)*ease((mond.hoch+.3)/8)*(1-.96*dicht):0,ausMond=helle>.02;
 if(ausMond){f.direkt=[.125,.155,.20].map(x=>x*helle);f.rel=[.30,.33,.38].map(x=>x*helle)}
 const q=ausMond?mond:peil;licht.mond=mond;licht.helle=helle;
 licht.az=az;licht.hoch=hoch;licht.staerke=helligkeit(f.direkt)/helligkeit(BASIS.s);
 zeige(U.sonne.value,az,hoch);zeige(U.quelle.value,q.az,q.hoch);setzeBerg(q.az-FERN.gitter,q.hoch);
 if(mond&&mond.hoch>-1){zeige(U.mond.value,mond.az,mond.hoch);U.mond.value.w=(.10+.9*ease((3-hoch)/12))*(1-dicht)*ease((mond.hoch+1)/2)}else U.mond.value.w=0;
 setze('lichtA',f.a);setze('lichtS',f.direkt);setze('himmelG',f.g);setze('himmelS',f.s);setze('himmelZ',f.z);setze('dunst',f.dg);setze('dunstSonne',f.ds);setze('wolkenFarbe',f.w);
 setze('sonnenFarbe',ausMond?[0,0,0]:[1,.84,.55].map((x,i)=>x*min(1.35,f.rel[i])));setze('glanzFarbe',[1,.965,.83].map((x,i)=>x*f.rel[i]));
 const ganz=BASIS.a.map((x,i)=>x+.62*BASIS.s[i]);
 setze('tonA',f.a.map((x,i)=>x/ganz[i]));setze('tonS',f.direkt.map((x,i)=>.62*x/ganz[i]));
 U.gesamt.value.copy(U.tonA.value).add(U.tonS.value);
 const im=imBild();
 U.nacht.value=max(f.nacht,.55*dicht*ease((8-hoch)/8));U.wach.value=wachBei(im.minuten);U.sterne.value=f.sterne;
 U.herbst.value.set(...laubfarbe(im.tag));U.schnee.value=schneegrenze(im.tag);
 setze('lichtHoch',ausMond?f.direkt:gipfellicht(hoch).map(x=>x*(1-.96*dicht)*(fehlt?sqrt(max(.0004,1-fehlt)):1)));
 const rand=b<.5?1.05+(.48-1.05)*b*2:.48-.58*(b*2-1);U.wolkenRand.value.set(rand,rand+.32);
 U.wolken.value.w=licht.staerke>.01?.72*(1-dicht):0;
 U.nebel.value.x=.045*n*n;U.nebel.value.w=1/max(.1,sin(q.hoch*GRAD));
 // Der Schatten braucht eine Richtung, die auf die Höhenkarte passt: nie flacher als 8°. Himmel, Schein und Glanz nehmen die wahre.
 const s=licht.art==='tag'?TAG.sonne:(l=>[sin((q.az-FERN.gitter)*GRAD)*l,1,-cos((q.az-FERN.gitter)*GRAD)*l])(1/Math.tan(max(8,q.hoch)*GRAD));
 const alt=licht.gebacken,drehung=alt?Math.acos(clamp((alt[0]*s[0]+1+alt[2]*s[2])/hypot(...alt)/hypot(...s),-1,1))/GRAD:99;
 if(drehung>(licht.ablauf>1?1:.3)&&(hoch>-1.5||ausMond||!alt)){
  U.sun.value.set(...s);U.bezug.value=hypot(s[0],s[2])>2?30:0;licht.gebacken=s;licht.nr++;licht.backen=true
 }else if(abs((licht.plan??1)-licht.staerke)>.12)licht.nr++;
 wolkenZiehen(0);changed=paintPending=true;climate.lastMirror=null;zeigeLicht()
}
// Höchstens eine Schattenkarte je Bild, auch wenn der Regler schneller läuft.
function backeSchatten(){if(licht.backen&&renderer&&!ctxLost&&shadow){licht.backen=false;bake()}}
function wolkenZiehen(dt){
 // Wolken auf 1400 m über der Stadt, schneller als der Wind am Boden. Der Himmel und der Schatten nehmen denselben Versatz.
 const v=(3+9*climate.wind)*dt/700,U=uniforms,s=U.quelle.value,q=2/(max(.05,s.y)+.07);
 licht.weg[0]-=cos(climate.angle)*v;licht.weg[1]-=sin(climate.angle)*v;
 U.wolkenWeg.value.fromArray(licht.weg);U.wolken.value.x=s.x*q+licht.weg[0];U.wolken.value.y=s.z*q+licht.weg[1]
}
function stepLicht(dt){
 if(licht.ablauf&&licht.art==='uhr'&&!$('airStop').checked){
  let ms=ortszeit(licht.tag,licht.minuten)+dt*1000*licht.ablauf;
  [licht.tag,licht.minuten]=ausMs(ms);
  const {hoch,az}=sonnenstand(ms);
  if(abs(hoch-licht.hoch)>.12||abs(az-licht.az)>.3)setzeLicht()
 }
 wolkenZiehen($('airStop').checked?0:dt);backeSchatten()
}
const WIND=['Norden','Nordosten','Osten','Südosten','Süden','Südwesten','Westen','Nordwesten'];
let bergTag=[];const zeiten=tag=>{if(bergTag[0]!==tag&&regionReady)bergTag=[tag,bergzeiten(tag)];return bergTag[1]};
function zeigeLicht(){
 const im=imBild(),h=Math.round(licht.hoch),[auf,unter]=sonnenzeiten(im.tag),berg=zeiten(im.tag),m0=licht.mond;
 $('lichtArt').value=licht.art;$('zeitwahl').hidden=licht.art!=='uhr';
 if(document.activeElement!==$('tagwahl'))$('tagwahl').value=im.tag;
 $('uhrzeit').value=Math.round(im.minuten);$('uhrzeit').setAttribute('aria-valuetext',alsUhr(im.minuten)+' Uhr');$('uhrText').textContent=alsUhr(im.minuten);
 const [,m,d]=im.tag.split('-').map(Number);
 $('lichtInfo').textContent=d+'.'+m+'., '+alsUhr(im.minuten)+' Uhr · Sonne '+(h<0?(-h)+'° unter dem Horizont':h+'° hoch im '+WIND[Math.round(licht.az/45)%8])+'. Aufgang '+alsUhr(auf)+', Untergang '+alsUhr(unter)+' am freien Horizont.'+(berg?' In der Rathausgasse über den Hügeln von '+alsUhr(berg[0])+' bis '+alsUhr(berg[1])+', Häuser nicht gerechnet.':'')+(licht.fehlt>.005?' Sonnenfinsternis, '+Math.round(licht.fehlt*100)+' % bedeckt.':'')+(m0&&m0.hoch>0?' Mond '+Math.round(m0.hoch)+'° hoch im '+WIND[Math.round(m0.az/45)%8]+', zu '+Math.round(50*(1-cos(trennung({az:licht.az,wahr:licht.hoch},m0)*GRAD)))+' % beleuchtet.':'');
 day=+(licht.art==='abend');$('sun').classList.toggle('on',!!day);$('sun').setAttribute('aria-pressed',!!day)
}
function waehleLicht(art){
 if(art==='uhr'&&licht.art!=='uhr'){const im=imBild();licht.tag=im.tag;licht.minuten=im.minuten}
 licht.art=art;licht.ablauf=art==='uhr'?+$('ablauf').value:0;setzeLicht()
}
function toggleLight(){
 if(flat||!renderer||ctxLost)return;
 waehleLicht(licht.art==='abend'?'tag':'abend');toast(day?'Abendlicht':'Tageslicht')
}
$('sun').onclick=toggleLight;
$('lichtArt').onchange=()=>waehleLicht($('lichtArt').value);
$('tagwahl').onchange=()=>{if(/^20\d\d-\d\d-\d\d$/.test($('tagwahl').value)){licht.tag=$('tagwahl').value;setzeLicht()}};
$('uhrzeit').oninput=()=>{licht.minuten=+$('uhrzeit').value;setzeLicht()};
$('ablauf').onchange=()=>{licht.ablauf=+$('ablauf').value;changed=true};
$('jetzt').onclick=()=>{licht.art='uhr';[licht.tag,licht.minuten]=ausMs(Date.now());licht.ablauf=+$('ablauf').value;setzeLicht()};
for(const id of ['bewoelkung','nebelDichte'])$(id).oninput=setzeLicht;
uniforms.fernG=uniforms.himmelG;uniforms.fernS=uniforms.himmelS;setzeSicht();
setzeLicht();
