()=>{
 // Different fractions and angles than the published comparison. Query each line in both
 // controller modes and by independent sampling. Never use the contact result as the oracle.
 const out=[],slowKeys=[],maxima=[];
 const start=P.fast;stopTour();clearInputs();keys.add('KeyW');
 function drive(x,z,u,v,fast){
  let L=hypot(u,v),speed=fast?4.6:1.68,n=Math.ceil(L*60/speed);
  Object.assign(P,{x,z,y:ground(x,z)+P.height,fly:false,fast,yaw:atan2(u,-v)});
  for(let j=0;j<n;j++)tick(min(1/60,L/speed-j/60));
  return hypot(P.x-x-u,P.z-z-v)
 }
 for(const {id,side,chain:c,radius:r,linked} of approaches){
  if(linked!==null)continue;
  for(const [f,angle] of [[.32,-.45],[.48,.45],[.66,-.35],[.87,.35]]){
   let s=f*c.at(-1)[3],i=c.findIndex(p=>p[3]>=s),p=c[i-1],q=c[i],t=(s-p[3])/(q[3]-p[3]);
   let dx=q[0]-p[0],dz=q[1]-p[1],L=hypot(dx,dz),x=p[0]+t*dx,z=p[1]+t*dz;
   for(const dir of [-1,1]){
    const u=(dir*dz+angle*dx)/L*(r+.6),v=(-dir*dx+angle*dz)/L*(r+.6);
    if(spanAt(x+u,z+v)!==null)continue;
    const d=hypot(u,v),n=Math.ceil(d/.027);
    let last=ground(x,z),peak=0,blocked=false;
    for(let j=0;j<=n;j++){
     let X=x+u*j/n,Z=z+v*j/n,H=ground(X,Z,last);
     if(!valid(X,Z)||wet(X,Z)||solid(X,Z)){blocked=true;break}
     peak=max(peak,abs(last-H));last=H
    }
    if(blocked)continue;
    const a=drive(x,z,u,v,false),b=drive(x,z,u,v,true);
    const flags=(peak<=.07?1:0)+(a<.005?2:0)+(b<.005?4:0);
    out.push([id,side,f,dir,flags]);
    if(flags!==7)slowKeys.push([id,side,f,dir,flags,a,b,peak]);
    if(peak*n/d>1)maxima.push([id,side,f,dir,peak*n/d])
   }
  }
 }
 clearInputs();P.fast=start;
 return {counts:[1,2,4,7].map(k=>out.filter(r=>(r[4]&k)===k).length),n:out.length,mismatch:out.filter(r=>!!(r[4]&2)!==!!(r[4]&4)).length,steep:maxima,out,exceptions:slowKeys}
}
