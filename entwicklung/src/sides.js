(angle=0)=>{
 let totals=[],failed=[],keysPass=[];
 for(const f of angle?[.40,.60,.75,.90]:[.55,.70,.85,.95]){
 let count=0,ok=0,wetEnd=0,solidEnd=0,other=0,interior=0;
 for(const {chain:c,id,side,radius:r,linked} of approaches){
  if(linked!==null)continue;
  let s=f*c.at(-1)[3],i=c.findIndex(p=>p[3]>=s),p=c[i-1],q=c[i],t=(s-p[3])/(q[3]-p[3]);
  let dx=q[0]-p[0],dz=q[1]-p[1],L=hypot(dx,dz),x=p[0]+t*dx,z=p[1]+t*dz;
  for(let dir of [-1,1]){
   count++;
   const steps=Math.ceil((r+.6)*hypot(1,angle)/.028),u=(dir*dz+angle*dx)/L*(r+.6),v=(-dir*dx+angle*dz)/L*(r+.6);
   let last=ground(x,z),delta=0,blocked=0,w=0,k=0,peak;
   for(let a=1;a<=steps;a++){
    const X=x+u*a/steps,Z=z+v*a/steps,H=ground(X,Z,last);
    if(!valid(X,Z))blocked++;
    if(wet(X,Z))w++;if(solid(X,Z))k++;
    if(abs(H-last)>delta){delta=abs(H-last);peak=a/steps}
    last=H
   }
   if(w){wetEnd++;continue}
   if(k){solidEnd++;continue}
   if(blocked){interior++;continue}
   if(spanAt(x+u,z+v)!==null){other++;continue}
   if(delta<=.07){ok++;keysPass.push([id,side,dir,f])}else failed.push([id,side,dir,f,delta,peak])
  }
 }
 totals.push({f,count,ok,wetEnd,solidEnd,other,interior,eligible:count-wetEnd-solidEnd-other-interior})
 }
 return {totals,failed,keysPass}
}
