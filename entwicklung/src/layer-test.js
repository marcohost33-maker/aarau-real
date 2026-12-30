()=>{
 let failed=[],samples=0,maxStep=0;
 for(const [id,[w,line]] of atlas.spans.entries()){
  let worst=0,prev=line[0][2]+.055,err=0,bad=0;
  for(let i=1;i<line.length;i++){
   let a=line[i-1],b=line[i],n=Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/.03);
   for(let j=i===1?0:1;j<=n;j++){
    const t=j/n,x=a[0]+t*(b[0]-a[0]),z=a[1]+t*(b[1]-a[1]),h=ground(x,z,prev);
    if(!valid(x,z))bad++;
    worst=max(worst,abs(h-prev));err=max(err,abs(h-(a[2]+t*(b[2]-a[2])+.055)));
    samples++;prev=h
   }
  }
  maxStep=max(worst,maxStep);if(worst>.07||err>.01||bad)failed.push({id,worst,err,bad})
 }
 const x=2936.67,z=1083.62;
 return {samples,maxStep,failed,count:atlas.spans.length,levels:levelsAt(x,z),terrain:regionHeight(x,z)}
}
