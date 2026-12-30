// Decorative interpretation. Endpoints come from the GML wall mesh.
// Colours, moulding, canopies and brass lamps are intentionally parametric.
function street(quad,panel){
 const fronts=paintedFronts;
 const brass=[.65,.48,.23],charcoal=[.15,.195,.21],linen=[.96,.88,.70],umber=[.32,.22,.17];
 fronts.forEach(([a,b,c,d,nx,nz,base,top],index)=>{
 const w=hypot(c-a,d-b),v=(s,h,l)=>[a+(c-a)*s/w+nx*l,base+h,b+(d-b)*s/w+nz*l];
 const h=top-base,accent=[[.49,.18,.13],[.18,.33,.3],[.22,.29,.36],[.55,.33,.21]][index%4];
 function band(y,z,Y,Z,col,x=.01,X=w-.01){quad(v(x,y,z),v(X,y,z),v(X,Y,Z),v(x,Y,Z),col)}
 band(3.93,.03,4.1,.23,umber);band(4.1,.23,4.22,.23,linen);band(4.22,.23,4.26,0,brass);

 // Recessed painted soffit, fascia and projecting timber ribs in metres.
 const N=Math.max(1,Math.round(w/3.25)),col=motifs[index%7];
 band(h+.10,1.62,h+.30,1.62,umber);band(h+.30,1.62,h+.44,0,umber);
 band(h+.095,1.626,h+.138,1.626,brass);band(h-.34,.015,h-.24,.09,accent);
 for(let j=0;j<N;j++){
  const x=w*j/N,X=w*(j+1)/N;
  panel([v(x,h-.24,.055),v(X,h-.24,.055),v(X,h+.1,1.62),v(x,h+.1,1.62)],col,index,j,N)
 }
 for(let j=0;j<=N;j++){
  const x=max(.005,w*j/N-.064),X=min(w-.005,w*j/N+.064);
  band(h-.35,.03,h-.005,1.625,linen,x,X);band(h-.31,.03,h+.035,1.625,brass,x,X);
  for(let l of [x,X])quad(v(l,h-.35,.03),v(l,h-.005,1.625),v(l,h+.12,1.625),v(l,h-.22,.03),umber);
  band(h-.005,1.625,h+.125,1.625,accent,x,X)
 }
 if(w>=4.4&&index%3!==1){
 const k=Math.ceil(w/.34);
 for(let j=0;j<k;j++){
 let m=.24+(w-.48)*j/k,M=.24+(w-.48)*(j+1)/k;
 const color=j%2?linen:accent;
 band(3.64,.08,2.92,.82,color,m,M);band(2.92,.82,2.72,.82,color,m,M)
 }
 }
 if(w<4.7)return;
 const x=.67;
 band(4.96,0,4.96,1.06,charcoal,x-.055,x+.055);
 quad(v(x,4.92,0),v(x,4.35,0),v(x,4.88,.83),v(x,4.96,.83),charcoal);
 for(let k=0;k<6;k++){
 const lamp=(i,y,r)=>v(x+cos(i*PI/3)*r,y,.91+sin(i*PI/3)*r);
 for(let [y,r,Y,R,color] of [[4.96,.05,4.8,.20,charcoal],[4.8,.2,4.76,.2,brass],[4.76,.17,4.36,.13,linen],[4.36,.14,4.27,.04,charcoal]])
 quad(lamp(k,y,r),lamp(k+1,y,r),lamp(k+1,Y,R),lamp(k,Y,R),color)
 }
 })
}
