// --- Schatten der Hügel ---
// Für jeden Punkt eines Gitters von 40 m die Höhe, ab der das Licht ankommt. Ein Durchlauf von der Lichtseite her genügt, weil jede Spalte nur die vorige braucht.
const BERG={nx:404,nz:278,m:40,h:null};
const bergKarte=new T.DataTexture(new Uint8Array(BERG.nx*BERG.nz*4),BERG.nx,BERG.nz,T.RGBAFormat,T.UnsignedByteType);
bergKarte.minFilter=bergKarte.magFilter=T.NearestFilter;
Object.assign(uniforms,{bergKarte:{value:bergKarte},bergAn:{value:0}});
function bergGitter(){
 if(BERG.h)return BERG.h;
 const {nx,nz,m}=BERG,h=new Float32Array(nx*nz);
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)h[j*nx+i]=regionHeight(min(maxX-1,minX+i*m),min(maxZ-1,minZ+j*m));
 return BERG.h=h
}
function bergSchatten(az,hoch){
 const {nx,nz,m}=BERG,h=bergGitter(),s=new Float32Array(nx*nz).fill(-1e4),ux=sin(az*GRAD),uz=-cos(az*GRAD),quer=abs(ux)>=abs(uz);
 const n=quer?nx:nz,q=quer?nz:nx,vor=(quer?ux:uz)>0?1:-1,seit=(quer?uz:ux)/abs(quer?ux:uz),ab=m/abs(quer?ux:uz)*Math.tan(hoch*GRAD);
 const ort=(a,b)=>quer?b*nx+a:a*nx+b,fern=fernSchatten(az,hoch);
 // Am Rand beginnt der Durchlauf mit dem Schatten der Hügel ausserhalb des Modells.
 const vomRand=(a,b)=>{const o=ort(a,b);s[o]=fern(minX+o%nx*m,minZ+floor(o/nx)*m)};
 if(fern)for(let b=0;b<q;b++)vomRand(vor>0?n-1:0,b);
 for(let k=1;k<n;k++){
  const a=vor>0?n-1-k:k,zur=a+vor;
  for(let b=0;b<q;b++){
   const y=b+seit,i=floor(y),f=y-i;if(i<0||i+1>=q){if(fern)vomRand(a,b);continue}
   const u=ort(zur,i),v=ort(zur,i+1);
   s[ort(a,b)]=max(h[u],s[u])*(1-f)+max(h[v],s[v])*f-ab
  }
 }
 return s
}
function setzeBerg(az,hoch){
 const an=regionReady&&renderer&&renderer.capabilities.maxVertexTextures>0&&hoch>-1&&hoch<20;
 uniforms.bergAn.value=+!!an;if(!an)return;
 const s=bergSchatten(az,hoch),d=bergKarte.image.data;
 for(let i=0;i<s.length;i++){const v=clamp(Math.round((s[i]+300)*40),0,65535);d[4*i]=v>>8;d[4*i+1]=v&255}
 bergKarte.needsUpdate=true
}
// Höhe des Geländes im Modell über dem Horizont in Grad, mit Erdkrümmung und Strahlenbrechung. Was weiter weg liegt, rechnet fernHorizont. Richtungen im Landesgitter.
function bergWinkel(x,z,az){
 const y=regionHeight(x,z)+1.7,ux=sin(az*GRAD),uz=-cos(az*GRAD);let w=-9;
 for(let s=60;s<12000;s+=s<600?15:30){
  const X=x+ux*s,Z=z+uz*s;if(X<minX+5||X>maxX-15||Z<minZ+5||Z>maxZ-15)break;
  w=max(w,(regionHeight(X,Z)-y-s*s/14646000)/s)
 }
 return Math.atan(w)/GRAD
}
// Erster und letzter Sonnenstrahl in der Rathausgasse, über den Hügeln statt am freien Horizont.
const bergProfil=[];
function bergzeiten(tag){
 const start=ortszeit(tag,0);let erst=null,letzt=null;
 if(!bergProfil.length){const fern=fernHorizont(494,regionHeight(494,626)+1.7,626,360);for(let a=0;a<360;a++)bergProfil.push(max(bergWinkel(494,626,a+.5),Math.atan(fern[a])/GRAD))}
 for(let m=0;m<1440;m++){
  const {az,hoch}=sonnenstand(start+m*6e4);if(hoch<-.3)continue;
  const r=(az-FERN.gitter+359.5)%360,i=floor(r),f=r-i;
  if(hoch+.267>bergProfil[i]*(1-f)+bergProfil[(i+1)%360]*f){erst??=m;letzt=m}
 }
 return erst===null?null:[erst,letzt].map(m=>ausMs(start+m*6e4)[1])
}
