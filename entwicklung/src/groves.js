// Store only quantized record offsets per 400 m tile. Decode detailed geometry on demand.
let crowns;
const treeCells=new Map();
const treeKey=(x,z)=>floor(x/400)+64*floor(z/400);
const treeX=i=>minX+crowns[i]*.25,treeZ=i=>minZ+crowns[i+1]*.25;
async function loadTrees(){
 crowns=new Uint16Array(await uncompress('groves'));
 if(crowns.length!==66023*3)throw Error('Baumdaten unvollständig');
 for(let i=0;i<crowns.length;i+=3)storeBin(treeCells,treeKey(treeX(i),treeZ(i)),i)
}
function crownRecords(x,z){
 const key=treeKey(x,z),raw=treeCells.get(key);
 if(!raw)return [];
 if(raw.clean)return raw;
 const usable=raw.filter(i=>{
  let a=treeX(i),b=treeZ(i);
  return !shoreWet(a,b)&&!solid(a,b)&&spanAt(a,b)===null
 });
 usable.clean=true;treeCells.set(key,usable);return usable
}
function addCrowns(x,z,p,uv,tag,idx){
 for(let j of crownRecords(x,z)){
  const X=treeX(j),Z=treeZ(j),h=crowns[j+2]*.1;
  const v=((Math.imul(j+111,1597334677)>>>0)%10000)/10000;
  const y=regionHeight(X,Z)-.24,w=clamp(h*(.29+.135*v),1.5,7.9);
  for(let a=0;a<3;a++){
   let dx=w*cos(v*4+a*PI/3),dz=w*sin(v*4+a*PI/3),k=p.length/3;
   for(let [s,t] of [[0,0],[1,0],[0,1],[1,1]]){
    p.push(X+(2*s-1)*dx,y+(h+.24)*t,Z+(2*s-1)*dz);
    uv.push(s,t);tag.push(5,v,h,1)
   }
   idx.push(k,k+1,k+2,k+1,k+3,k+2)
  }
 }
}
function treeShadows(c,a,b,w){
 const sun=uniforms.sun.value,angle=atan2(-sun.z,-sun.x),stretch=hypot(sun.x,sun.z);
 c.beginPath();
 for(let i=floor((a-75)/400);i<=floor((a+w+75)/400);i++)for(let j=floor((b-75)/400);j<=floor((b+w+75)/400);j++){
  for(let n of crownRecords(i*400,j*400)){
   const x=treeX(n),z=treeZ(n),h=crowns[n+2]*.1;
   if(x<a-74||x>a+w+74||z<b-74||z>b+w+74)continue;
   const u=x-.63*sun.x*h,v=z-.63*sun.z*h,rx=min(h*.30,7.5),ry=rx*max(1,stretch);
   c.moveTo(x,z);c.lineTo(x+.23,z+.11);c.lineTo(u+.20,v+.1);c.lineTo(u,v);c.closePath();
   c.moveTo(u+ry*cos(angle),v+ry*sin(angle));c.ellipse(u,v,ry,rx,angle,0,PI*2)
  }
 }
 c.fillStyle='rgba(14,29,37,.31)';c.fill()
}
