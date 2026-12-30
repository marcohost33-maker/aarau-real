()=>{
 // Follow each centreline using the free movement controller. No position resets inside a traversal.
 function follow(points,fast){
  const speed=fast?4.6:1.68;
  const [x,z,h]=points[0];
  Object.assign(P,{x,z,fly:false,fast,y:h+.055+P.height});
  if(!valid(x,z))return 'start';
  for(let i=1;i<points.length;i++){
   let a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],L=hypot(dx,dz);
   if(!L)continue;
   P.yaw=atan2(dx,-dz);
   const n=Math.ceil(L*60/speed);
   for(let k=1;k<=n;k++){
    tick(L/n/speed);
    if(hypot(P.x-a[0]-dx*k/n,P.z-a[1]-dz*k/n)>.005)return 'position';
    if(abs(P.y-P.height-.055-a[2]-(b[2]-a[2])*k/n)>.45)return 'level'
   }
  }
  return null
 }
 keys.add('KeyW');
 const runs=[];
 for(let fast of [false,true]){
  let failed=[],byId=new Map(),complete=0;
  for(let a of approaches)byId.set(a.id+':'+a.side,a.chain);
  for(let [id,[w,deck]] of atlas.spans.entries()){
   let first=byId.get(id+':0'),last=byId.get(id+':1');
   let points=(first?first.slice(1).reverse():[]).concat(deck,last?last.slice(1):[]);
   if(first&&last)complete++;
   let forward=follow(points,fast),backward=follow(points.reverse(),fast);
   if(forward||backward)failed.push({id,forward,backward})
  }
  runs.push({fast,complete,failed,passed:atlas.spans.length-failed.length})
 }
 keys.clear();P.fast=false;
 return runs
}
