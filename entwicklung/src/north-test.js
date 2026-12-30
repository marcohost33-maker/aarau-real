()=>{
 pickIndex=1;selectWalk(1);const runs=[];
 for(let rev of [false,true]){
  if(backwards!==rev)$('direction').click();
  $('northStart').click();
  let start=[P.x,P.z];$('pause').click();let old=tour.d;tick(1/60);
  let paused=tour.d===old&&tour.paused;
  $('distance').value=1234;$('distance').oninput({target:$('distance')});
  let seek=tour.d===1234&&valid(P.x,P.z);$('distance').value=0;$('distance').oninput({target:$('distance')});
  $('pause').click();
  if(rev)for(let j=0;j<4;j++)$('rate').click();
  let n=0,maxDelta=0,rate=tour.rate,names=new Set();
  while(tour&&n<110000){
   let old=P.y;tick(1/60);maxDelta=max(maxDelta,abs(P.y-old));names.add(P.name);n++
  }
  runs.push({start,end:[P.x,P.z],maxDelta,rate,n,paused,seek,names:[...names],released:!tour&&!P.fly&&$('stop').hidden&&$('trail').hidden&&!$('look').hidden&&!$('move').hidden})
 }
 const both=[];
 for(let rev of [false,true]){
  let prev=null,maxDelta=0,bad=0,n=Math.ceil(northLength/.03);
  for(let k=0;k<=n;k++){
   let [x,z]=northPoint((rev?n-k:k)*northLength/n);
   let h=ground(x,z);
   if(prev!=null)maxDelta=max(maxDelta,abs(prev-h));
   if(!valid(x,z)||!Number.isFinite(h))bad++;
   prev=h
  }
  both.push({n:n+1,bad,maxDelta})
 }
 return {length:northLength,rombach,runs,both}
}
