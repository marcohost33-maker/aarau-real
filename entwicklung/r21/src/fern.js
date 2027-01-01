// --- Ferne: Jura, Mittelland, Schwarzwald und Alpen bis 200 km ---
// Dieselben Zahlen wie in fern/fern.py. Netz und Bild liegen auf einem Raster aus Richtung und Entfernung um die Mitte des Modells.
const FERN={mx:1800,mz:450,hx:8080,hz:5550,na:3600,nr:700,daten:null,bild:null,teile:[],kanten:null,gitter:.442};
function fernOrt(i,u){
 const a=(i+.5)*2*PI/FERN.na,s=sin(a),c=-cos(a),innen=min(FERN.hx/max(abs(s),1e-9),FERN.hz/max(abs(c),1e-9))*.985;
 const r=Math.pow(innen,1-u)*Math.pow(12e4+8e4*clamp((c+.55)/.5),u);
 return [FERN.mx+s*r,FERN.mz+c*r]
}
async function loadFern(){
 const b=await uncompress('fernnetz'),kopf=new Uint32Array(b,0,18),[nv,nt]=kopf;let o=72;
 const lies=n=>{const a=new Uint16Array(n),q=new Uint8Array(b,o,2*n);for(let i=0,v=0;i<n;i++)a[i]=v=v+q[i]+256*q[n+i]&65535;o+=2*n;return a};
 const I=lies(nv),J=lies(nv),H=lies(nv),ecken=lies(3*nt),p=new Float32Array(3*nv),uv=new Float32Array(2*nv);
 if(o!==b.byteLength)throw Error('Ferne unvollständig');
 for(let k=0;k<nv;k++){
  const u=J[k]/(FERN.nr-1),[x,z]=fernOrt(I[k],u);
  p[3*k]=x;p[3*k+1]=H[k]/10-300;p[3*k+2]=z;uv[2*k]=(I[k]+.5)/FERN.na;uv[2*k+1]=u
 }
 const bild=new Image(),e=document.getElementById('fernbild'),url=URL.createObjectURL(new Blob([binaryBytes(e?e.textContent:'fernbild')],{type:'image/webp'}));e?.remove();
 bild.src=url;await bild.decode();URL.revokeObjectURL(url);
 FERN.daten={p,uv,ecken,je:kopf.slice(2)};FERN.bild=bild
}
Object.assign(uniforms,{sicht:{value:new T.Vector4()},lichtHoch:{value:new T.Vector3()},schnee:{value:2900},fernFarbe:{value:null},fernForm:{value:null}});
// Grobes Netz über dem Modell selbst. Die Kacheln von R21 reichen 3,2 km weit, dahinter steht dieses. Waldflächen liegen 14 m höher.
function fernInnen(){
 const nx=202,nz=139,p=new Float32Array((nx+1)*(nz+1)*3),uv=new Float32Array((nx+1)*(nz+1)*2);
 for(let j=0,k=0;j<=nz;j++)for(let i=0;i<=nx;i++,k++){
  const x=minX+16160*i/nx,z=minZ+11100*j/nz;let hoch=-1e9,summe=0,wald=0;
  for(const u of [-27,0,27])for(const v of [-27,0,27]){
   const X=clamp(x+u,minX,maxX-1),Z=clamp(z+v,minZ,maxZ-1),h=baseHeight(X,Z);hoch=max(hoch,h);summe+=h;wald+=landMask[coverIndex(X,Z)]===5
  }
  p.set([x,.6*hoch+.4*summe/9+14*wald/9,z],3*k);uv.set([i/nx,1-j/nz],2*k)
 }
 const teile=[];
 // Kacheln von 2 km: Was ganz innerhalb der 3,15 km liegt, zeigt die Karte von R21 schon und wird nicht gezeichnet.
 for(let b=0;b<6;b++)for(let a=0;a<8;a++){
  const idx=[];
  for(let j=floor(nz*b/6);j<floor(nz*(b+1)/6);j++)for(let i=floor(nx*a/8);i<floor(nx*(a+1)/8);i++){const k=j*(nx+1)+i,l=k+nx+1;idx.push(k,l,k+1,k+1,l,l+1)}
  teile.push(new Uint16Array(idx))
 }
 return {p,uv,teile}
}
// Häuserdichte je Zelle von 40 m, in den freien Kanal der Hügelkarte.
function ortsdichte(){
 const {nx,nz,m}=BERG,w=new Float32Array(nx*nz);
 for(const {list} of blocks.values())for(const b of list){
  const a=max(0,Math.round((b.l-minX)/m)),c=min(nx-1,Math.round((b.r-minX)/m)),e=max(0,Math.round((b.t-minZ)/m)),f=min(nz-1,Math.round((b.b-minZ)/m)),teil=(b.r-b.l)*(b.b-b.t)/((c-a+1)*(f-e+1)*m*m);
  for(let j=e;j<=f;j++)for(let i=a;i<=c;i++)w[j*nx+i]+=teil
 }
 const d=bergKarte.image.data;for(let i=0;i<w.length;i++)d[4*i+2]=min(255,Math.round(w[i]*3.2*255));
 bergKarte.needsUpdate=true
}
function baueFern(){
 ortsdichte();
 const halb=y=>{const c=document.createElement('canvas');c.width=2048;c.height=512;c.getContext('2d').drawImage(FERN.bild,0,-y);const t=new T.CanvasTexture(c);t.flipY=false;t.wrapS=T.RepeatWrapping;t.anisotropy=min(4,renderer.capabilities.getMaxAnisotropy());return t};
 uniforms.fernFarbe.value=halb(0);uniforms.fernForm.value=halb(512);FERN.bild=null;
 const n=.16,f=9800,ab=(f+n)/(f-n)-2*f*n/((f-n)*3400),D=FERN.daten,innen=fernInnen();
 const stoff=i=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...uniforms,innen:{value:i}},vertexShader:FERN_VERT.replaceAll('TIEFE_AB',ab.toFixed(9)),fragmentShader:FERN_FRAG});
 function netz(p,uv,teile,mat){
  const ort=new T.BufferAttribute(p,3),bild=new T.BufferAttribute(uv,2);
  for(const t of teile){
   const g=new T.BufferGeometry();g.setAttribute('position',ort);g.setAttribute('uv',bild);g.setIndex(new T.BufferAttribute(t,1));
   // Hüllpunkte für die eigene Sichtprüfung. Die von Three.js würde alles jenseits von 9,8 km weglassen.
   const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const k of t)for(let a=0;a<3;a++){lo[a]=min(lo[a],p[3*k+a]);hi[a]=max(hi[a],p[3*k+a])}
   g.boundingSphere=new T.Sphere(new T.Vector3(0,0,0),1e9);
   const m=new T.Mesh(g,mat);m.frustumCulled=false;m.renderOrder=2.5;m.matrixAutoUpdate=false;m.userData.customPhoto=m.userData.ferne=true;m.userData.kasten=[lo,hi];m.userData.innen=mat.uniforms.innen.value>0;m.visible=false;scene.add(m);FERN.teile.push(m)
  }
 }
 netz(innen.p,innen.uv,innen.teile,stoff(1));
 let o=0;const sektoren=Array.from(D.je,n=>D.ecken.subarray(o,o+=3*n));netz(D.p,D.uv,sektoren,stoff(0))
}
const fernMatrix=new T.Matrix4(),fernEbene=[new T.Vector4(),new T.Vector4()];
// Zeichnen, was zwischen dem linken und rechten Bildrand liegt. Geprüft wird der Kasten um jedes Teil.
function zeigeFern(eco){
 const an=!eco&&!flat&&uniforms.sicht.value.w>0&&!!FERN.daten;uniforms.sicht.value.z=+an;
 if(an&&!FERN.teile.length)baueFern();
 if(!an){for(const m of FERN.teile)m.visible=false;return}
 camera.updateMatrixWorld();const e=fernMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements;
 fernEbene.forEach((q,i)=>{const s=i?-1:1;q.set(e[3]+s*e[0],e[7]+s*e[4],e[11]+s*e[8],e[15]+s*e[12])});
 const {x,z}=camera.position;
 for(const m of FERN.teile){const [a,b]=m.userData.kasten;m.visible=(!m.userData.innen||hypot(max(x-a[0],b[0]-x),max(z-a[2],b[2]-z))>3150)&&fernEbene.every(q=>q.x*(q.x>0?b[0]:a[0])+q.y*(q.y>0?b[1]:a[1])+q.z*(q.z>0?b[2]:a[2])+q.w>-400)}
}
// Sichtweite nach Koschmieder: Dort bleiben 2 % des Gegensatzes. 0 zeichnet den Dunst von R21, der nach 3,1 km alles deckt.
function setzeSicht(){
 const km=+$('sichtweite').value,ganz=km?3.912/(km*1000):0,rein=1.1e-5;
 uniforms.sicht.value.set(max(1e-6,ganz-rein),km?rein:0,uniforms.sicht.value.z,km);
 $('sichtText').textContent=km?km+' km':'nah wie in R21';changed=paintPending=true;climate.lastMirror=null
}
$('sichtweite').oninput=setzeSicht;
// Schneegrenze in m ü. M. zur Monatsmitte, grob nach Jahreszeit am Alpennordhang.
const SCHNEE=[1000,1000,1250,1700,2200,2700,3050,3150,2950,2450,1750,1200];
function schneegrenze(tag){const [,m,d]=tag.split('-').map(Number),t=m-1+(d-15)/30.4,i=floor(t),f=t-i;return SCHNEE[(i+12)%12]*(1-f)+SCHNEE[(i+1)%12]*f}
// Direktes Licht auf 3000 m. Oben reicht der Blick unter den flachen Horizont, darum glühen Gipfel, wenn das Tal schon im Schatten liegt.
function gipfellicht(h){
 const z=3,R=6371,tief=h<0?z-R*(1-cos(h*GRAD)):z,weg=h<0?38*(2-Math.exp(h/.6)):luftweg(h);
 const t=[.68,.55,.44].map((w,i)=>Math.exp(-weg*(.008735*Math.pow(w,-4.08)*Math.exp(-tief/8)+.05*Math.pow(w,-1.3)*Math.exp(-tief/1.2)))/NORMAL[i]);
 const l=helligkeit(t),k=ease((tief-.2)/1.3)*Math.pow(max(l,1e-6),.5)/max(l,1e-6);
 return t.map((x,i)=>BASIS.s[i]*min(2.4,(x+.1*(l-x))*k))
}
// Horizont aus der Ferne: je Richtung der höchste Winkel aller Kanten des Netzes, von einem Punkt aus gesehen.
function fernHorizont(x,y,z,n=720){
 const w=new Float32Array(n).fill(-9),D=FERN.daten;if(!D)return w;
 const nv=D.p.length/3,A=new Float32Array(nv),H=new Float32Array(nv);
 for(let k=0;k<nv;k++){const dx=D.p[3*k]-x,dz=D.p[3*k+2]-z,d=hypot(dx,dz);A[k]=(atan2(dx,-dz)/(2*PI)+1)%1*n;H[k]=d<200?-9:(D.p[3*k+1]-y)/d-d/14646000}
 const kante=(a,b)=>{let u=A[a],v=A[b],p=H[a],q=H[b];if(abs(u-v)>n/2){if(u<v)u+=n;else v+=n}if(u>v)[u,v,p,q]=[v,u,q,p];
  const i0=Math.ceil(u-.5),i1=floor(v-.5);for(let i=i0;i<=i1;i++){const h=p+(q-p)*(i+.5-u)/max(v-u,1e-6),j=(i+n)%n;if(h>w[j])w[j]=h}
  const s=floor(u)%n,t=floor(v)%n;if(p>w[s])w[s]=p;if(q>w[t])w[t]=q};
 for(let i=0,E=D.ecken;i<E.length;i+=3){kante(E[i],E[i+1]);kante(E[i+1],E[i+2]);kante(E[i+2],E[i])}
 return w
}
// Für das Schattenfeld im Modell: Wie hoch liegt die Schattengrenze, die Hügel ausserhalb auf den Rand werfen? Quer zur Sonne in Streifen von 40 m.
function fernSchatten(az,hoch){
 const D=FERN.daten;if(!D)return null;
 const ux=sin(az*GRAD),uz=-cos(az*GRAD),t=Math.tan(hoch*GRAD),n=560,s=new Float32Array(n).fill(-1e4),nv=D.p.length/3,Q=new Float32Array(nv),V=new Float32Array(nv);
 for(let k=0;k<nv;k++){const dx=D.p[3*k]-FERN.mx,dz=D.p[3*k+2]-FERN.mz,l=dx*ux+dz*uz;Q[k]=(dx*-uz+dz*ux)/40+n/2;V[k]=l<2000?NaN:D.p[3*k+1]-l*t-l*l/14646000}
 const kante=(a,b)=>{let u=Q[a],v=Q[b],p=V[a],q=V[b];if(p!==p||q!==q||max(u,v)<0||min(u,v)>=n)return;if(u>v)[u,v,p,q]=[v,u,q,p];
  for(let i=max(0,Math.ceil(u));i<=min(n-1,floor(v));i++){const h=p+(q-p)*(i-u)/max(v-u,1e-6);if(h>s[i])s[i]=h}};
 for(let i=0,E=D.ecken;i<E.length;i+=3){kante(E[i],E[i+1]);kante(E[i+1],E[i+2]);kante(E[i+2],E[i])}
 // Schattenhöhe am Punkt (x,z): Wert des Streifens plus Weg bis dorthin mal Steigung.
 return (x,z)=>{const dx=x-FERN.mx,dz=z-FERN.mz,q=(dx*-uz+dz*ux)/40+n/2,i=floor(q);return i<0||i>=n-1?-1e4:max(s[i],s[i+1])+(dx*ux+dz*uz)*t}
}
