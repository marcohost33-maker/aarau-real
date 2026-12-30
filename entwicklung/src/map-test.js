()=>{
 const result={destinations:[]};
 let now=4000;
 for(let i=0;i<targets.length;i++){
  $('places').click();$('areaTab').click();$('villages').querySelectorAll('button')[i].click();$('enter').click();
  let name=names[i],passed=$('shade').hidden&&P.name===name&&P.fly&&Math.abs(P.x-targets[i].x)<210;
  let r={name,passed};
  if(!flat){
   let gl=renderer.getContext(),sample=new Uint8Array(4);
   nextFrame(now+=17);gl.readPixels(gl.drawingBufferWidth>>1,gl.drawingBufferHeight>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,sample);
   r.view=[gl.getError(),...sample];r.passed&&=r.view[0]===0&&sample[3]===255;
   r.tiles=liveTiles.size;r.triangles=renderer.info.render.triangles;r.calls=renderer.info.render.calls;
   $('places').click();$('onFoot').click();let x=P.x,z=P.z;
   const start=bestStart(i);keys.add('KeyW');for(let n=0;n<600;n++)tick(1/60);keys.clear();
   r.start=[x,z];r.street=start?.street;r.walked=hypot(P.x-x,P.z-z);
   nextFrame(now+=17);gl.readPixels(gl.drawingBufferWidth>>1,gl.drawingBufferHeight>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,sample);
   r.foot=[gl.getError(),...sample];r.passed&&=!!start&&!P.fly&&valid(P.x,P.z)&&r.walked>16.65&&r.foot[0]===0&&sample[3]===255;
  }else{
   nextFrame(now+=17);r.passed&&=P.x===targets[i].x&&P.z===targets[i].z&&$('flat').getContext('2d').getImageData(320,180,1,1).data[3]===255;
  }
  result.destinations.push(r)
 }
 if(flat)return result;
 startRegional();tick(1/60);$('pause').click();let t=tour.time;tick(1/60);result.paused=tour.time===t;
 $('pause').click();$('rate').click();$('rate').click();
 const townset=new Set();result.altitude=Infinity;let frames=0;
 while(tour&&frames<3000){
  tick(1/60);frames++;
  result.altitude=min(result.altitude,P.y-max(ground(P.x,P.z),roof(P.x,P.z)));
  for(const a of targets.slice(0,10))if(hypot(P.x-a.x,P.z-a.z)<55)townset.add(a.name)
 }
 result.flightTowns=Array.from(townset);result.ended=!tour&&hypot(P.x-486,P.z-653)<.1;
 result.seamMax=0;result.walkedEdges=0;
 for(let [x,z,dx,dz] of [[0,0,1,0],[1600,0,-1,0],[0,0,0,1],[0,1200,0,-1]]){
  let found=false;
  for(let i=15;i<(dx?1185:1585);i+=1){
   let u=x+(dx?0:i),v=z+(dx?i:0);
   let l=ground(u-.001*dx,v-.001*dz),h=ground(u+.001*dx,v+.001*dz);
   result.seamMax=max(result.seamMax,abs(l-h));
   if(found)continue;
   P.x=u-1.5*dx;P.z=v-1.5*dz;P.y=ground(P.x,P.z)+P.height;P.fly=false;P.yaw=atan2(dx,-dz);
   if(!valid(P.x,P.z))continue;
   keys.add('KeyW');for(let j=0;j<120;j++)tick(1/60);keys.clear();
   if(core(P.x,P.z)&&hypot(P.x-u,P.z-v)>1.5){result.walkedEdges++;found=true}
  }
 }
 result.solid=false;
 for(const cell of blocks.values()){
  for(const b of cell.list){let x=(b.l+b.r)/2,z=(b.b+b.t)/2;if(!core(x,z)&&solid(x,z)&&!valid(x,z)&&roof(x,z)>ground(x,z)){result.solid=true;break}}
  if(result.solid)break
 }
 arrive(9);lod();let old=new Set(liveTiles.keys());arrive(7);lod();
 result.reused=old.size>0&&liveTiles.size>0&&[...liveTiles.keys()].every(i=>!old.has(i));
 return result
}
