// Aarau Real R9. Pure helpers shared with the offline app and transfer tests.
function allowedStep(dx,dz,slope){
 return Math.min(.07,Math.hypot(dx,dz)*slope+1e-8)
}
function dimensionsOK(w,h){
 return Number.isInteger(w)&&Number.isInteger(h)&&Math.min(w,h)>=64&&w*h<=36000000&&Math.max(w/h,h/w)<=8
}
// Inspect a bounded prefix before allocating a decoded image. Recheck dimensions after decode.
function photoInfo(buffer,type){
 const bytes=new Uint8Array(buffer),v=new DataView(buffer),n=bytes.length;
 const id=i=>String.fromCharCode(...bytes.subarray(i,i+4));
 const ok=(x,y)=>dimensionsOK(x,y)?[x,y]:null;
 if(n<30)return null;
 if(type==='image/png'&&v.getUint32(0)===0x89504e47&&v.getUint32(4)===0x0d0a1a0a&&id(12)==='IHDR'){
  for(let i=8;i+8<=n;i+=12+v.getUint32(i)){
   if(id(i+4)==='acTL')return null;
   if(id(i+4)==='IDAT')break
  }
  return ok(v.getUint32(16),v.getUint32(20))
 }
 if(type==='image/webp'&&id(0)==='RIFF'&&id(8)==='WEBP'){
  const k=id(12);
  if(k==='VP8X'&&!(bytes[20]&2)){
   const u=i=>bytes[i]+256*bytes[i+1]+65536*bytes[i+2];
   return ok(u(24)+1,u(27)+1)
  }
  if(k==='VP8L'&&bytes[20]===47){
   const q=v.getUint32(21,true);return ok(1+(q&16383),1+((q>>>14)&16383))
  }
  if(k==='VP8 '&&bytes[23]===157&&bytes[24]===1&&bytes[25]===42)
   return ok(v.getUint16(26,true)&16383,v.getUint16(28,true)&16383)
 }
 if(type==='image/jpeg'&&v.getUint16(0)===65496){
  let i=2;
  while(i+9<=n&&bytes[i]===255){
   while(i<n&&bytes[i]===255)i++;
   if(i+8>n)return null;
   const marker=bytes[i++],size=v.getUint16(i);
   if(size<2||marker===218||marker===217)return null;
   if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker))
    return size>=8?ok(v.getUint16(i+5),v.getUint16(i+3)):null;
   i+=size
  }
 }
 return null
}
function alignmentRecord(meta){
 const {front,bay,bays,imageSHA256,input,corners}=meta;
 return {schema:'AarauReal/9',front,bay,bays,imageSHA256,input:input.slice(),corners:corners.map(p=>p.slice())}
}
// Unit-area trapezoidal derivative. Endpoint tangents are zero and
// the peak gradient is 1/(1-rim), compared with 1.5 for cubic smoothstep.
function feather(x,rim=.14){
 const t=Math.max(0,Math.min(1,x)),a=Math.min(t,1-t);
 const y=(a<rim?a*a/(2*rim):a-rim/2)/(1-rim);
 return t>.5?1-y:y
}
// Project the unit square into a clockwise, convex quadrilateral (screen y increases down).
function squareProject(p){
 if(!Array.isArray(p)||p.length!==4||!p.every(q=>Array.isArray(q)&&q.length===2)||!p.flat().every(n=>Number.isFinite(n)&&n>=0&&n<=1))return null;
 for(let i=0;i<4;i++){
  const [a,b]=p[i],[c,d]=p[(i+1)%4],[e,f]=p[(i+2)%4];
  if((c-a)*(f-b)-(d-b)*(e-a)<.0025)return null
 }
 const [[x,y],[r,s],[a,b],[l,t]]=p;
 const dx=r-a,dy=s-b,ex=l-a,ey=t-b,rx=x-r+a-l,ry=y-s+b-t,det=dx*ey-ex*dy;
 const g=(rx*ey-ex*ry)/det,h=(dx*ry-rx*dy)/det;
 if(!Number.isFinite(g)||!Number.isFinite(h)||Math.min(1+g,1+h,1+g+h)<.001)return null;
 return [r-x+g*r,l-x+h*l,x,s-y+g*s,t-y+h*t,y,g,h]
}
