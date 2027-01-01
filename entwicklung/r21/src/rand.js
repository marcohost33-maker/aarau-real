// --- Glatte Ränder zwischen Asphalt, Pflaster, Wiese und Wasser ---
// Die Bodenkarte hat Zellen von 50 cm. Hart abgelesen gibt jeder schräge Rand eine Treppe. Hier entsteht um die Kamera eine Karte mit den zwei stärksten Klassen je Zelle und ihrem Anteil.
// Zwei Breiten: Die grosse glättet lange flache Treppen, die kleine erhält schmale Wege und Ecken. Wo die grosse eine Zelle umfärben würde, gilt die kleine.
// Begehbarkeit, Ufer und Kollision lesen weiterhin die ursprüngliche Karte.
const RAND_N=384,RAND_R=9,RAND_S=RAND_N+2*RAND_R;
const randKarte=new T.DataTexture(new Uint8Array(RAND_N*RAND_N*4),RAND_N,RAND_N,T.RGBAFormat,T.UnsignedByteType);
randKarte.minFilter=randKarte.magFilter=T.NearestFilter;
Object.assign(uniforms,{randKarte:{value:randKarte},randOrt:{value:new T.Vector3(0,0,0)}});
const rand={x:NaN,z:NaN,px:NaN,pz:NaN,lauf:null,aus:false};
// Gleitender Mittelwert über 2r+1 Zellen in beiden Richtungen, Aufwand unabhängig von r.
function kasten(a,b,r){
 const n=RAND_S,k=1/(2*r+1);
 for(let j=0;j<n;j++){
  const o=j*n;let s=a[o]*(r+1);for(let i=1;i<=r;i++)s+=a[o+i];
  for(let i=0;i<n;i++){b[o+i]=s*k;s+=a[o+min(n-1,i+r+1)]-a[o+max(0,i-r)]}
 }
 const spalte=new Float32Array(n);
 for(let i=0;i<n;i++)spalte[i]=b[i]*(r+1);
 for(let j=1;j<=r;j++)for(let i=0;i<n;i++)spalte[i]+=b[j*n+i];
 for(let j=0;j<n;j++){
  const o=j*n,u=min(n-1,j+r+1)*n,v=max(0,j-r)*n;
  for(let i=0;i<n;i++){a[o+i]=spalte[i]*k;spalte[i]+=b[u+i]-b[v+i]}
 }
}
function* randBauen(x0,z0){
 const n=RAND_S,g=n*n,k=new Uint8Array(g),hilf=new Float32Array(g),da=new Set();
 for(let j=0;j<n;j++){
  const z=clamp(z0+j-RAND_R,0,2399)*3200;
  for(let i=0;i<n;i++){const c=surface[z+clamp(x0+i-RAND_R,0,3199)];k[j*n+i]=c;da.add(c)}
 }
 const klein=new Map(),gross=new Map(),sieger=new Float32Array(g).fill(-1),wer=new Uint8Array(g);
 for(const c of da){
  const a=new Float32Array(g);for(let i=0;i<g;i++)a[i]=+(k[i]===c);
  kasten(a,hilf,1);kasten(a,hilf,1);klein.set(c,a.slice());yield;
  kasten(a,hilf,2);kasten(a,hilf,2);gross.set(c,a);
  for(let i=0;i<g;i++)if(a[i]>sieger[i]){sieger[i]=a[i];wer[i]=c}
  yield
 }
 const eng=new Float32Array(g);for(let i=0;i<g;i++)eng[i]=+(wer[i]!==k[i]);
 kasten(eng,hilf,2);kasten(eng,hilf,2);yield;
 const aus=new Uint8Array(RAND_N*RAND_N*4),klassen=[...da];
 for(let j=0;j<RAND_N;j++){if(j%48===47)yield;for(let i=0;i<RAND_N;i++){
  const q=(j+RAND_R)*n+i+RAND_R,m=min(1,eng[q]*6),o=(j*RAND_N+i)*4;let a=k[q],b=a,wa=-1,wb=0;
  for(const c of klassen){const w=gross.get(c)[q]*(1-m)+klein.get(c)[q]*m;if(w>wa){wb=wa;b=a;wa=w;a=c}else if(w>wb){wb=w;b=c}}
  if(wb<.002){b=a;wb=0}
  aus[o]=a;aus[o+1]=b;aus[o+2]=Math.round(255*wa/(wa+wb));aus[o+3]=255
 }}
 // Vierter Wert: Deckt in dieser Zelle und ihren acht Nachbarn dieselbe Klasse voll, also mit mindestens neun Zehnteln, genügt dem Schattierer ein einziger Zugriff.
 const N=RAND_N;
 for(let j=1;j<N-1;j++){if(j%96===95)yield;for(let i=1;i<N-1;i++){
  const o=(j*N+i)*4,c=aus[o];let rein=aus[o+2]>229;
  for(let v=-N;rein&&v<=N;v+=N)for(let u=-1;u<2;u++){const q=o+4*(u+v);if(aus[q]!==c||aus[q+2]<230){rein=false;break}}
  aus[o+3]=rein?0:255
 }}
 return aus
}
function randSchritt(dt){
 if(rand.aus||!surface||P.x<-60||P.z<-60||P.x>1660||P.z>1260){uniforms.randOrt.value.z=0;return}
 const weit=max(abs(P.x-rand.x),abs(P.z-rand.z)),weg=hypot(P.x-rand.px,P.z-rand.pz);rand.px=P.x;rand.pz=P.z;
 // Nach einem Ortswechsel sofort, beim Gehen und Fliegen in kleinen Stücken über mehrere Bilder. Im schnellen Flug ruht der Bau, ausserhalb des Fensters gelten die Zellen.
 const sofort=!(weg<25);
 if(sofort||!rand.lauf&&weit>12&&weg<60*dt+.01){const x=floor(P.x*2)-RAND_N/2,z=floor(P.z*2)-RAND_N/2;rand.neu=[P.x,P.z,x/2,z/2];rand.lauf=randBauen(x,z)}
 if(!rand.lauf)return;
 let s;do s=rand.lauf.next();while(sofort&&!s.done);
 if(s.done){
  randKarte.image.data.set(s.value);randKarte.needsUpdate=true;
  const [x,z,u,v]=rand.neu;rand.x=x;rand.z=z;rand.lauf=null;uniforms.randOrt.value.set(u,v,1);changed=paintPending=true
 }
}
