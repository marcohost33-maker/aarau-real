()=>{
 function scan(line,over){
  let bad=0,maxStep=0,prev=null,n=0,where;
  for(let i=1;i<line.length;i++){
   let a=line[i-1],b=line[i],L=hypot(a[0]-b[0],a[1]-b[1]),count=Math.ceil(L/.03);
   for(let j=i===1?0:1;j<=count+Number(over&&i===line.length-1);j++){
    let x=a[0]+j/count*(b[0]-a[0]),z=a[1]+j/count*(b[1]-a[1]),h=ground(x,z);
    if(!valid(x,z))bad++;
    if(prev!==null&&abs(h-prev)>maxStep){maxStep=abs(h-prev);where=[x,z,prev,h]}
    prev=h;n++
   }
  }
  return {bad,maxStep,n,pass:!bad&&maxStep<=.07,where}
 }
 const decks=atlas.spans.map(([w,line],id)=>({id,...scan(line,false)}));
 const ramps=approaches.map(({id,side,chain,approx})=>({id,side,approx,...scan(chain,true)}));
 const summarize=rows=>({n:rows.length,count:rows.reduce((a,r)=>a+r.n,0),pass:rows.filter(r=>r.pass).length,failed:rows.filter(r=>!r.pass)});
 return {decks:summarize(decks),ramps:summarize(ramps),estimated:ramps.filter(r=>r.approx).length}
}
