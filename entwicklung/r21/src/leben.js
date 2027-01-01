// --- Vögel: Enten und Schwäne in der Strömung der Aare, Schwärme über der Stadt ---
// Anzahl, Plätze und Wege sind erfunden. Arten und Jahreszeit passen zur Gegend, gezählt wurde nicht.
let strom=null;
function stroemung(x,z){
 const k=4*(clamp(floor(z*.5),0,599)*800+clamp(floor(x*.5),0,799)),w=(strom[k]/255-.5)*2.5,mitte=strom[k+1]/255;
 const v=.43+.63*ease((mitte-.01)/.35);return [cos(w)*v,sin(w)*v,mitte]
}
const pegel=x=>14.43+.00091*max(0,550-x);
const schwimmbar=(x,z,r=.7)=>x>4&&z>4&&x<1596&&z<1196&&wet(x,z)&&wet(x-r,z)&&wet(x+r,z)&&wet(x,z-r)&&wet(x,z+r)&&!blocked(x,z);
// Stockenten schwimmen auf Dauer bis etwa 0,7 m/s. Wird jemand lästig, kurz schneller.
const ART={ente:{tempo:.7,flucht:1.15,zahl:26},schwan:{tempo:.75,flucht:1.1,zahl:4}};
const schwimmer=[],flieger=[];
let lebenRest=0,lebenZeit=0,schwarm=null,enten=null,schwaene=null;
function zufallsreihe(v){return()=>((v=Math.imul(v,1664525)+1013904223>>>0)/4294967296)}
function setzeSchwimmer(){
 const r=zufallsreihe(4711);let gruppe=null,versuch=0;
 for(const [art,a] of Object.entries(ART))for(let n=0;n<a.zahl&&versuch<60000;versuch++){
  if(!gruppe||r()<.25&&n%(art==='ente'?4:2)===0){
   const x=60+1400*r(),z=40+640*r();if(!schwimmbar(x,z,2.5)||hypot(...stroemung(x,z).slice(0,2))>.62)continue;gruppe=[x,z]
  }
  const x=gruppe[0]+(r()-.5)*9,z=gruppe[1]+(r()-.5)*9;if(!schwimmbar(x,z,1)||hypot(...stroemung(x,z).slice(0,2))>.66)continue;
  schwimmer.push({art,x,z,heimX:x,heimZ:z,blick:r()*2*PI,tempo:0,lust:r()*9,n:r()});n++;
  if(n===a.zahl||n%(art==='ente'?4:2)===0)gruppe=null
 }
}
// Ein Schritt ist immer 1/30 s. Die Figur will an ihren Platz, schwimmt gegen die Strömung an und weicht aus, wenn man ihr zu nahe kommt.
function schwimmSchritt(s,dt,wer){
 const a=ART[s.art],[fx,fz]=stroemung(s.x,s.z);s.lust+=dt;
 const streif=s.lust*.11+s.n*40,zx=s.heimX+3.5*sin(streif)-s.x,zz=s.heimZ+3.5*cos(streif*1.3)-s.z,weit=hypot(zx,zz)||1,zug=min(.5,weit*.22);
 let ux=zx/weit*zug-fx,uz=zz/weit*zug-fz,grenze=a.tempo;
 const ex=s.x-wer.x,ez=s.z-wer.z,nah=hypot(ex,ez);
 if(nah<7&&wer.y-pegel(s.x)<7){const k=1.6*(1-nah/7)/(nah||1);ux+=ex*k;uz+=ez*k;grenze=a.flucht}
 const soll=hypot(ux,uz),ziel=atan2(uz,ux),dreh=atan2(sin(ziel-s.blick),cos(ziel-s.blick));
 if(soll>.03)s.blick+=clamp(dreh,-1.7*dt,1.7*dt);
 s.tempo+=(min(grenze,soll)*max(0,cos(dreh))-s.tempo)*min(1,dt*1.8);
 const x=s.x+(fx+cos(s.blick)*s.tempo)*dt,z=s.z+(fz+sin(s.blick)*s.tempo)*dt;
 if(schwimmbar(x,z)){s.x=x;s.z=z}else if(schwimmbar(x,s.z))s.x=x;else if(schwimmbar(s.x,z))s.z=z
}
// Bahn: zwei überlagerte Kreise. Das Tempo liegt zwischen .88·v1 − v2 und v1 + v2, kein Vogel steht in der Luft. Die Schräglage folgt aus der Querbeschleunigung.
const SCHWARM=[
 {name:'Rabenkrähe',zahl:7,von:0,bis:366,mitte:[470,600],hoch:78,r:[62,21],v:[8.6,2.2],schlag:4.3,spann:.95,farbe:[.055,.058,.068]},
 {name:'Lachmöwe',zahl:12,von:275,bis:456,mitte:[520,300],hoch:34,r:[74,24],v:[8.2,2.1],schlag:3.1,spann:1.0,farbe:[.90,.91,.93]},
 {name:'Mauersegler',zahl:16,von:121,bis:217,mitte:[600,715],hoch:86,r:[96,33],v:[13,3.4],schlag:7.5,spann:.42,farbe:[.115,.10,.09]}
];
function setzeFlieger(){
 const r=zufallsreihe(815);
 // Über das höchste Dach, das die Bahnen des Schwarms erreichen, auch über die Türme. «hoch» ist nur der Wunsch.
 for(const s of SCHWARM){
  const weit=1.2*(s.r[0]+s.r[1]),[mx,mz]=s.mitte;let dach=0;
  for(let z=mz-weit;z<=mz+weit;z+=2)for(let x=mx-weit;x<=mx+weit;x+=2)dach=max(dach,core(x,z)?headroom[floor(z/2)*800+floor(x/2)]*.01:envelope(x,z)||0);
  s.boden=dach
 }
 for(const s of SCHWARM)for(let i=0;i<s.zahl;i++){
  const k=.8+.4*r(),q=.8+.4*r();
  flieger.push({s,r1:s.r[0]*k,r2:s.r[1]*q,w1:s.v[0]/(s.r[0]*k)*(s.name==='Lachmöwe'&&i%2?-1:1),w2:s.v[1]/(s.r[1]*q),p1:i*.23+r()*.5,p2:r()*6.28,y:max(s.hoch,s.boden+10)+r()*(s.name==='Mauersegler'?26:10),n:r()})
 }
}
function flugbahn(f,t){
 const a=f.w1*t+f.p1,b=f.w2*t+f.p2,[mx,mz]=f.s.mitte;
 const x=mx+f.r1*cos(a)+f.r2*cos(b),z=mz+f.r1*sin(a)*.88+f.r2*sin(b),y=f.y+3.5*sin(.31*t+f.p2)+1.6*sin(.83*t+f.p1*9);
 const vx=-f.r1*f.w1*sin(a)-f.r2*f.w2*sin(b),vz=f.r1*f.w1*cos(a)*.88+f.r2*f.w2*cos(b),vy=1.085*cos(.31*t+f.p2)+1.328*cos(.83*t+f.p1*9);
 const ax=-f.r1*f.w1*f.w1*cos(a)-f.r2*f.w2*f.w2*cos(b),az=-f.r1*f.w1*f.w1*sin(a)*.88-f.r2*f.w2*f.w2*sin(b),v=hypot(vx,vz)||1;
 return {x,y,z,vx,vy,vz,v,quer:atan2((vx*az-vz*ax)/v,9.81)}
}
const imJahr=tag=>{const [,m,d]=tag.split('-').map(Number);return floor((Date.UTC(2023,m-1,d)-Date.UTC(2023,0,1))/864e5)+1};
const daheim=(s,n)=>n>=s.von&&n<=s.bis||n+365>=s.von&&n+365<=s.bis;
function koerper(teile){
 const p=[],n=[],c=[],idx=[];
 // Ein Ellipsoid aus Mitte, Halbachsen und Farbe. Schnabel, Hals und Schwanz sind dieselbe Form.
 for(const [mx,my,mz,rx,ry,rz,farbe,flugel=0,N=7,M=5] of teile){
  const s=p.length/3;
  for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
   const v=PI*j/M,u=2*PI*i/N,x=cos(v),y=sin(v)*sin(u),z=sin(v)*cos(u);
   p.push(mx+x*rx,my+y*ry,mz+z*rz);const l=hypot(x/rx,y/ry,z/rz);n.push(x/rx/l,y/ry/l,z/rz/l);c.push(...farbe,flugel);
   if(i<N&&j<M){const k=s+j*(N+1)+i;idx.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)}
  }
 }
 const g=new T.InstancedBufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('farbe',new T.Float32BufferAttribute(c,4));g.setIndex(idx);return g
}
function vogelGitter(g,zahl,material){
 for(const [k,m] of [['ort',4],['lage',4],['ton',3]]){const a=new T.InstancedBufferAttribute(new Float32Array(zahl*m),m);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a)}
 g.instanceCount=0;g.boundingSphere=new T.Sphere(new T.Vector3(800,0,600),1e5);
 const m=new T.Mesh(g,material);
 // Wie die Gräser: eigenes Material behalten und nicht in die Schattenkarte zeichnen.
 m.userData.grass=true;m.visible=false;scene.add(m);return m
}
// Zwischen groben und feinen Geländeteilen blieben haarfeine Ritzen, durch die der helle Himmel als Punkte im dunklen Wasser stand. Darunter liegt jetzt noch einmal Wasser.
// Direkt unter der Kamera liegt keine: Steht sie genau über einer Kachelecke, schnitt der Software-Zeichner das Dreieck falsch ab und deckte das nahe Wasser flach zu. Ritzen gibt es erst ab rund 20 m.
let unterlage=null;
function unterlageAussparen(){
 const q=camera.position,u=unterlage.userData;
 if(hypot(q.x-u.x,q.z-u.z)<2)return;
 u.x=q.x;u.z=q.z;const a=unterlage.geometry.attributes.position,i=unterlage.geometry.index;let n=0;
 for(let k=0;k<a.count;k+=4)if(hypot(a.getX(k)+5-q.x,a.getZ(k)+5-q.z)>12)for(const o of [0,1,2,2,1,3])i.array[n++]=k+o;
 i.needsUpdate=true;unterlage.geometry.setDrawRange(0,n)
}
function setzeUnterlage(){
 const p=[],tag=[],uv=[],idx=[];
 for(let z=0;z<1200;z+=10)for(let x=0;x<1600;x+=10){
  let tief=99,nass=true;
  for(const u of [0,5,9.9])for(const v of [0,5,9.9]){nass&&=wet(x+u,z+v);tief=min(tief,terrainHeight(x+u,z+v))}
  if(!nass)continue;
  const k=p.length/3;for(const [u,v] of [[0,0],[0,10],[10,0],[10,10]]){p.push(x+u,tief-.3,z+v);tag.push(0,0,0,0);uv.push(0,0)}
  idx.push(k,k+1,k+2,k+2,k+1,k+3)
 }
 const m=unterlage=mesh(p,tag,uv,idx);m.renderOrder=2.5;m.name='unterlage'
}
function setzeLeben(){
 setzeUnterlage();
 const material=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:VOGEL_VERT,fragmentShader:VOGEL_FRAG});
 const braun=[.42,.33,.22],grau=[.62,.60,.56],weiss=[.93,.93,.90];
 const ente=koerper([[0,.055,0,.25,.085,.105,grau],[.17,.065,0,.10,.075,.085,[.30,.17,.10]],[-.23,.095,0,.09,.035,.05,[.10,.10,.10]],
  [.235,.155,0,.035,.085,.032,[.06,.25,.16],0,6,4],[.265,.225,0,.055,.042,.038,[.05,.27,.17],0,6,4],[.335,.215,0,.045,.012,.022,[.80,.66,.16],0,5,3],[-.02,.085,.085,.17,.045,.03,braun,0,6,4],[-.02,.085,-.085,.17,.045,.03,braun,0,6,4]]);
 const schwan=koerper([[0,.15,0,.52,.20,.25,weiss],[-.50,.28,0,.17,.07,.09,weiss],[-.05,.27,.16,.38,.13,.07,weiss],[-.05,.27,-.16,.38,.13,.07,weiss],
  [.47,.30,0,.10,.19,.065,weiss,0,6,4],[.53,.52,0,.05,.19,.045,weiss,0,6,4],[.55,.70,0,.06,.10,.045,weiss,0,6,4],[.62,.77,0,.095,.055,.05,weiss,0,6,4],[.74,.745,0,.065,.018,.025,[.88,.40,.12],0,5,3],[.685,.79,0,.022,.022,.022,[.06,.06,.06],0,4,3]]);
 // Spannweite 1. Die Flügel (farbe.w = Seite) dreht der Schattierer um die Körperachse.
 const fliegend=koerper([[0,0,0,.24,.055,.055,[1,1,1]],[.22,.02,0,.06,.04,.04,[1,1,1],0,5,3],[-.25,.005,0,.10,.012,.06,[.9,.9,.9],0,5,3],[.02,.02,.26,.085,.012,.24,[.95,.95,.95],1,6,4],[.02,.02,-.26,.085,.012,.24,[.95,.95,.95],-1,6,4]]);
 enten=vogelGitter(ente,ART.ente.zahl,material);schwaene=vogelGitter(schwan,ART.schwan.zahl,material);schwarm=vogelGitter(fliegend,SCHWARM.reduce((s,a)=>s+a.zahl,0),material);
 setzeSchwimmer();setzeFlieger()
}
function stepLeben(dt){
 if(!enten)return;
 unterlageAussparen();
 const ein=$('voegel').checked,hell=licht.hoch>-5,stand=$('airStop').checked;
 if(!stand)lebenZeit+=dt;
 const q=camera.position,nahe=ein&&hypot(q.x-760,q.z-340)<1150&&q.y<190;
 enten.visible=schwaene.visible=nahe;schwarm.visible=ein&&hell&&hypot(q.x-540,q.z-540)<900;
 if(nahe){
  lebenRest=min(.2,lebenRest+(stand?0:dt));
  for(;lebenRest>=1/30;lebenRest-=1/30)for(const s of schwimmer)schwimmSchritt(s,1/30,q);
  const zahl={ente:0,schwan:0},S=climate.sea,hub=uniforms.waveAmount.value;
  for(const s of schwimmer){
   const k=zahl[s.art]++,g=(s.art==='ente'?enten:schwaene).geometry.attributes;
   // Dieselben zwei langen Wellen, die das Wasser zeichnet: Höhe aus der Phase, Neigung aus der Steigung.
   const a=s.x*1.9-s.z*.84-S[0],b=s.x*3.14+s.z*2.87-S[1],hoehe=hub*(.0137*sin(a)+.0061*sin(b)),nx=hub*(.026*cos(a)+.019*cos(b)),nz=hub*(-.01149*cos(a)+.01737*cos(b));
   const weib=s.art==='ente'&&s.n>.55;
   g.ort.setXYZW(k,s.x,pegel(s.x)+hoehe,s.z,s.blick);g.lage.setXYZW(k,(s.art==='ente'?.95:1)+.12*s.n,nx*cos(s.blick)+nz*sin(s.blick),-nx*sin(s.blick)+nz*cos(s.blick),0);
   g.ton.setXYZ(k,...(weib?[-1,.9,1]:[1,1,1]))
  }
  for(const [m,n] of [[enten,zahl.ente],[schwaene,zahl.schwan]]){m.geometry.instanceCount=n;for(const k of ['ort','lage','ton'])m.geometry.attributes[k].needsUpdate=true}
 }
 if(schwarm.visible){
  const n=imJahr(imBild().tag),g=schwarm.geometry.attributes;let k=0;
  for(const f of flieger)if(daheim(f.s,n)){
   const b=flugbahn(f,lebenZeit),gleiten=ease(3*sin(lebenZeit*.7+f.n*20)+.2),schlag=(1-gleiten)*.62*sin(2*PI*f.s.schlag*lebenZeit+f.n*50)+.13;
   g.ort.setXYZW(k,b.x,b.y,b.z,atan2(b.vz,b.vx));g.lage.setXYZW(k,f.s.spann,atan2(b.vy,b.v),b.quer,schlag);g.ton.setXYZ(k,...f.s.farbe);k++
  }
  schwarm.geometry.instanceCount=k;for(const a of ['ort','lage','ton'])g[a].needsUpdate=true
 }
}
$('voegel').onchange=()=>{changed=true;climate.lastMirror=null};
