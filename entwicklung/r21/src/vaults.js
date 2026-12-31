// Interpretive lining. Extents of the gate are from the two wall reveals of the local mesh.
function makeVaults(quad,batch){
 const stone=[.68,.61,.50],inset=[.37,.34,.29],metal=[.18,.23,.22],light=[1,.855,.56];
 const grey=(c,k)=>c.map(v=>v*k);
 const gate=(t,u,h)=>[546.22+3.235*t+.925*u,34.34-.07*t+h,708.97+7.86*t-.381*u];
 const arc=(t,a,r=1)=>gate(t,2.38*cos(a)*r,2.29+1.30*sin(a)*r);
 for(let n=0;n<28;n++){
  const a=n*PI/28,b=(n+1)*PI/28;
  const c=grey(stone,.80+.028*(n%3));
  quad(arc(0,a),arc(1,a),arc(1,b),arc(0,b),c);
  for(const t of [-.024,1.024]){
   const e=t<0?.03:.97;
   quad(arc(t,a),arc(t,b),arc(t,b,1.093),arc(t,a,1.093),grey(stone,1.04+.06*(n%3)));
   quad(arc(t,a),arc(e,a),arc(e,b),arc(t,b),stone);
   quad(arc(e,a,1.05),arc(e,b,1.05),gate(e,2.5*cos(b),3.9),gate(e,2.5*cos(a),3.9),inset)
  }
 }
 for(let side of [-1,1]){
  for(let i=0;i<14;i++){
   let t=i/14,k=(i+1)/14;
   for(let j=0;j<6;j++){
    let u=2.38*side,h=(j-1)*.46;
    quad(gate(t,u,h),gate(k,u,h),gate(k,u,h+.46),gate(t,u,h+.46),grey(stone,.81+((j*7+i*3)%5)*.017))
   }
  }
  for(let t of [-.024,1.024]){
   for(let j=0;j<7;j++){
    const u=side*2.38,h=j*.37-.3;
    quad(gate(t,u,h),gate(t,u+side*.23,h),gate(t,u+side*.23,h+.36),gate(t,u,h+.36),grey(stone,1.08+.06*(j%2)))
   }
  }
  for(let t of [.19,.79]){
   const u=side*2.36;
   quad(gate(t,u,1.66),gate(t+.065,u,1.66),gate(t+.065,u,2.19),gate(t,u,2.19),metal);
   quad(gate(t+.01,.993*u,1.73),gate(t+.055,.993*u,1.73),gate(t+.055,.993*u,2.12),gate(t+.01,.993*u,2.12),light)
  }
 }
 // Limestone spandrels, cornice and voussoirs close the gap at the lintel.
 for(const [t,sign] of [[-.028,-1],[1.028,1]]){
  const panel=(u,y,v,h,c,s=t)=>quad(gate(s,u,y),gate(s,v,y),gate(s,v,h),gate(s,u,h),c);
  panel(-2.62,3.86,2.62,4.57,[.82,.78,.685]);
  panel(-2.70,4.43,2.70,4.61,stone,t+.01*sign);
  panel(-2.71,4.60,2.71,4.68,metal,t+.014*sign);
  panel(-.22,3.5,.22,4.06,[.84,.74,.56],t+.008*sign);
  for(let j=0;j<28;j++){
   const A=j*PI/28,B=(j+1)*PI/28;
   quad(arc(t,A,1.092),arc(t,B,1.092),gate(t,2.60*cos(B),3.87),gate(t,2.60*cos(A),3.87),[.82,.78,.685]);
   quad(arc(t,A),arc(t,A+.006),arc(t,A+.006,1.09),arc(t,A,1.09),inset);
  }
 }
 batch(548,713,22);
 // Soffit under the low lintels on the narrow lane. Bottom edge of the mesh is 37.07 m.
 const lintel=(s,u,h)=>[614.57-.9372*s+.3488*u,h,778.10+.3488*s+.9372*u];
 for(let k=0;k<49;k++){
  const a=k*.84,b=a+.84,c=grey([.58,.54,.49],.94+.04*(k%2));
  quad(lintel(a,-.92,37.06),lintel(b,-.92,37.06),lintel(b,.92,37.06),lintel(a,.92,37.06),c);
  if(k%6===2){
   quad(lintel(a,-.24,37.045),lintel(b,-.24,37.045),lintel(b,.24,37.045),lintel(a,.24,37.045),metal);
   quad(lintel(a+.07,-.185,37.03),lintel(b-.07,-.185,37.03),lintel(b-.07,.185,37.03),lintel(a+.07,.185,37.03),light)
  }
 }
 batch(595,785,36);
 // Shared mitred sections follow the same path and stationing as collision.
 const joint=tube.map((p,i)=>{
  const a=tubeLines[max(0,i-1)],b=tubeLines[min(i,tubeLines.length-1)];
  const q=max(.8,1+a.dx*b.dx+a.dz*b.dz);
  return [(a.dz+b.dz)/q,-(a.dx+b.dx)/q]
 });
 tubeLines.forEach((a,i)=>{
  const pt=(t,u,h)=>{
   let f=t/a.L,j=joint[i],b=joint[i+1],x=a.x+a.dx*t+(j[0]*(1-f)+b[0]*f)*u,z=a.z+a.dz*t+(j[1]*(1-f)+b[1]*f)*u;
   const s=a.s+t,d=min(s,tubeLength-s),y=a.h+f*a.dh;
   return [x,y+h+(sampling(x,z)-y)*(1-ease(d/1.45)),z]
  };
  const count=Math.ceil(a.L/.85);
  for(let k=0;k<count;k++){
   const t=a.L*k/count,q=a.L*(k+1)/count,d=(t+q)/2+a.s;
   const strip=(u,h,v,g,c)=>quad(pt(t,u,h),pt(q,u,h),pt(q,v,g),pt(t,v,g),c);
   strip(-.952,.016,.952,.016,grey([.45,.44,.415],.94+.05*(k%2)));
   const covered=d>1.95&&d<tubeLength-3.05;
   if(covered)strip(-.96,2.51,.96,2.51,[.57,.56,.51]);
   for(const sign of [1,-1]){
    const w=.95*sign;
    strip(.8*sign,.022,.84*sign,.022,[.76,.68,.45]);
    strip(w,0,w,covered?2.52:1.05,grey([.55,.585,.56],.93+.045*(k%3)));
    strip(.945*sign,.18,.945*sign,.27,[.075,.355,.342]);
    strip(.92*sign,.88,.92*sign,.94,metal);
    if(covered){
     strip(w,2.22,.72*sign,2.51,[.42,.445,.453]);
     strip(.938*sign,1.92,.938*sign,1.97,[.14,.3,.32])
    }
   }
   if(covered&&k%4===1)strip(-.36,2.485,.36,2.485,light);
  }
 });
 batch(376,401,38)
}
