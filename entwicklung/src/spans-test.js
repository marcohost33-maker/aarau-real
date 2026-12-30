()=>{
 let results=[];
 for(let [id,[width,line]] of atlas.spans.entries()){
  let xs=[],maxStep=0,bad=0,peak=0,prev=null,n=0;
  for(let j=1;j<line.length;j++){
   let [x,z,h]=line[j-1],[u,v,y]=line[j],L=hypot(x-u,z-v);
   if(!L)continue;
   let count=Math.ceil(L/.04);
   for(let k=j===1?-100:1;k<=count+(j===line.length-1?100:0);k++){
    let t=k/count,X=x+(u-x)*t,Z=z+(v-z)*t,H=ground(X,Z);
    if(!valid(X,Z))bad++;
    if(prev!==null)maxStep=max(maxStep,abs(H-prev));
    if(k>=0&&k<=count)peak=max(peak,abs(H-(h+(y-h)*t+.055)));
    prev=H;n++
   }
  }
  results.push({id,n,bad,maxStep,peak,pass:bad===0&&maxStep<=.07})
 }
 const full=results.filter(a=>a.pass).length;
 const d=results.map(a=>a.maxStep).sort((a,b)=>a-b);
 const walk=[];for(let i=0;i<17;i++){arrive(i,true);let [x,z]=[P.x,P.z];keys.add('KeyW');for(let j=0;j<1250;j++)tick(1/60);keys.clear();walk.push(hypot(P.x-x,P.z-z))}
 return {results,walk,full,n:results.reduce((s,a)=>s+a.n,0),bad:results.filter(a=>a.bad).length,maxStep:d.at(-1),median:d[188],p95:d[358],above7:results.filter(a=>a.maxStep>.07).length,peak:results.filter(a=>a.peak>.1).length}
}
