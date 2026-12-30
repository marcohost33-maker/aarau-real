// LV95, X east, Z south. The inner model retains its own half-metre collision grid.
const atlas=REGION_META;
const minX=-6280,maxX=9880,minZ=-5100,maxZ=6000,buildingWest=-6200;
const core=(x,z)=>x>=0&&x<1600&&z>=0&&z<1200;
const coverIndex=(x,z)=>floor((z-minZ)*.25)*4040+floor((x-minX)*.25);
let heights,landMask,pack3,regionReady=false;
const blocks=new Map(),terrainTiles=new Map(),liveTiles=new Map(),bridgeBins=new Map(),refs=new Map();
async function uncompress(name){
 const source=document.getElementById(name),str=source.textContent;
 const data=binaryBytes(str);source.remove();
 return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
function storeBin(map,id,r){const a=map.get(id);if(a)a.push(r);else map.set(id,[r])}
const cell32=(x,z)=>floor(x/32)+1024*floor(z/32);
async function loadRegion(){
 heights=new Int16Array(await uncompress('dtms'));
 if(heights.length!==1617*1111)throw Error('Höhenraster');
 for(let j=0;j<heights.length;j+=1617)for(let k=1;k<=1616;k++)heights[j+k]+=heights[j+k-1];
 landMask=new Uint8Array(await uncompress('coverr'));
 if(landMask.length!==11211000)throw Error('Bodenraster');
 pack3=new DataView(await uncompress('buildings'));
 const D=pack3;let o=0,count=0;
 while(o<D.byteLength){
  const id=D.getUint16(o,true),n=D.getUint16(o+2,true),end=o+8+D.getUint32(o+4,true);
  const x0=buildingWest+id%64*250,z0=minZ+floor(id/64)*250;
  const cell={id,x0,z0,list:[]};blocks.set(id,cell);o+=8;
  for(let j=0;j<n;j++){
   const nv=D.getUint16(o,true),nr=D.getUint16(o+2,true),nw=D.getUint16(o+4,true);
   o+=6;
   let l=1e6,r=-1e6,t=1e6,b=-1e6,lo=1e6,hi=-1e6;
   for(let i=o;i<o+nv*6;i+=6){
    let x=x0+D.getInt16(i,true)/8,y=D.getInt16(i+2,true)/8,z=z0+D.getInt16(i+4,true)/8;
    l=min(l,x);r=max(r,x);t=min(t,z);b=max(b,z);lo=min(lo,y);hi=max(hi,y)
   }
   const record={x0,z0,o,nv,nr,nw,l,r,t,b,lo,hi,idx:o+nv*6,step:nv>256?2:1};
   cell.list.push(record);
   for(let u=floor(l/32);u<=floor(r/32);u++)for(let v=floor(t/32);v<=floor(b/32);v++)storeBin(refs,u+1024*v,record);
   o=record.idx+(nr+nw)*3*record.step;count++
  }
  if(o!==end)throw Error('Ungültige Gebäudekachel')
 }
 if(count!==atlas.stats.summary.objects||blocks.size!==atlas.stats.summary.cells)throw Error('Unvollständiges Umland');
 await loadShore();prepareSpans();await loadTrees();
 await roadData();regionReady=true
}
function vertexOffset(b,i){return b.o+6*(b.step===1?pack3.getUint8(b.idx+i):pack3.getUint16(b.idx+i*2,true))}
function envelope(x,z){
 let list=refs.get(cell32(x,z)),top=-Infinity;
 if(!list)return top;
 for(const b of list){
  if(x<b.l||x>b.r||z<b.t||z>b.b||top>=b.hi)continue;
  const u=(x-b.x0)*8,v=(z-b.z0)*8;
  for(let i=0;i<b.nr*3;i+=3){
   let a=vertexOffset(b,i),c=vertexOffset(b,i+1),e=vertexOffset(b,i+2);
   let ax=pack3.getInt16(a,true)-u,az=pack3.getInt16(a+4,true)-v,cx=pack3.getInt16(c,true)-u,cz=pack3.getInt16(c+4,true)-v,ex=pack3.getInt16(e,true)-u,ez=pack3.getInt16(e+4,true)-v;
   let A=ax*cz-az*cx,B=cx*ez-cz*ex,C=ex*az-ez*ax;
   if(abs(A+B+C)>.001&&((A>=0&&B>=0&&C>=0)||(A<=0&&B<=0&&C<=0))){top=b.hi;break}
  }
 }
 return top
}
function baseHeight(x,z){
 if(x>=0&&z>=0&&x<=1600&&z<=1200)return sampling(x,z);
 const i=clamp(Math.round((x-minX)/10),0,1616)+1617*clamp(Math.round((z-minZ)/10),0,1110);
 return heights?.[i]*.1||0
}
function nodeHeight(x,z){
 if(x>=0&&z>=0&&x<=1600&&z<=1200)return sampling(x,z);
 // Neighbouring 400 m sectors share all points on their 40 m edges.
 if(x%400===0&&z%40!==0&&x!==0&&x!==1600){let a=40*floor(z/40),t=(z-a)/40;return baseHeight(x,a)*(1-t)+baseHeight(x,a+40)*t}
 if(z%400===0&&x%40!==0&&z!==0&&z!==1200){let a=40*floor(x/40),t=(x-a)/40;return baseHeight(a,z)*(1-t)+baseHeight(a+40,z)*t}
 return baseHeight(x,z)
}
function regionHeight(x,z){
 const i=10*floor(x/10),j=10*floor(z/10),a=(x-i)/10,b=(z-j)/10;
 const u=nodeHeight(i+10,j),v=nodeHeight(i,j+10);
 return a+b<=1?(1-a-b)*nodeHeight(i,j)+a*u+b*v:(a+b-1)*nodeHeight(i+10,j+10)+(1-b)*u+(1-a)*v
}
function regionalMesh(cell){
 const count=cell.list.reduce((n,b)=>n+3*(b.nr+b.nw),0);
 const p=new Float32Array(count*3),tags=new Float32Array(count*4),uv=new Float32Array(count*2);
 let pi=0,ti=0,ui=0;
 const normals=new Float32Array(count*3);
 for(const b of cell.list){
  const tint=.5+.48*sin(11*b.l+4*b.t),groundLevel=max(b.lo,regionHeight((b.l+b.r)/2,(b.t+b.b)/2));
  for(let i=0;i<(b.nr+b.nw)*3;i+=3){
   const wall=i>=b.nr*3,a=vertexOffset(b,i),u=vertexOffset(b,i+1),v=vertexOffset(b,i+2);
   let dx=pack3.getInt16(u,true)-pack3.getInt16(a,true),dz=pack3.getInt16(u+4,true)-pack3.getInt16(a+4,true);
   if(!dx&&!dz){dx=pack3.getInt16(v,true)-pack3.getInt16(a,true);dz=pack3.getInt16(v+4,true)-pack3.getInt16(a+4,true)}
   const L=(hypot(dx,dz)||1)*(dx<0||dx===0&&dz<0?-1:1);
   for(let j=0;j<3;j++){
    const h=j===0?a:j===1?u:v;
    const x=b.x0+pack3.getInt16(h,true)/8,y=pack3.getInt16(h+2,true)/8,z=b.z0+pack3.getInt16(h+4,true)/8;
    p[pi++]=x;p[pi++]=wall&&y<=b.lo+.08?min(y,regionHeight(x,z)-.3):y;p[pi++]=z;
    tags[ti++]=wall?2:1;tags[ti++]=tint;tags[ti++]=groundLevel;tags[ti++]=(b.r-b.l>42||b.b-b.t>42)?7:6;
    uv[ui++]=(x*dx+z*dz)/L;uv[ui++]=y
   }
   // Each triangle has its own vertices. The shader uses flat face normals.
   const k=pi-9,ax=p[k+3]-p[k],ay=p[k+4]-p[k+1],az=p[k+5]-p[k+2];
   const bx=p[k+6]-p[k],by=p[k+7]-p[k+1],bz=p[k+8]-p[k+2];
   const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,inv=1/(sqrt(x*x+y*y+z*z)||1);
   for(let j=k;j<pi;j+=3){normals[j]=x*inv;normals[j+1]=y*inv;normals[j+2]=z*inv}
  }
 }
 return mesh(p,tags,uv,null,world,normals)
}
function groundTile(x,z,step){
 let p=[],tag=[],uv=[],idx=[],n=400/step;
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
  let X=x+i*step,Z=z+j*step,k=j*(n+1)+i;
  p.push(X,nodeHeight(X,Z),Z);tag.push(6,0,0,0);uv.push(0,0);
  if(j<n&&i<n)idx.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)
 }
 let obj=mesh(p,tag,uv,idx);obj.renderOrder=1;obj.userData.step=step;
 return obj
}
function woodland(x,z){
 let p=[],uv=[],tag=[],idx=[];
 let n=((x+65536)*397^(z+65421)*701)>>>0,rand=()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296);
 for(let i=0;i<440;i++){
  let X=x+rand()*400,Z=z+rand()*400,h=9+rand()*13,w=h*.32,v=rand();
  if(X<minX||X>=maxX||Z<minZ||Z>=maxZ||landMask[coverIndex(X,Z)]!==5)continue;
  const y=regionHeight(X,Z)-1;
  for(let a=0;a<2;a++){
   let k=p.length/3,dx=w*cos(v*5+a*PI/2),dz=w*sin(v*5+a*PI/2);
   for(let [s,t] of [[0,0],[1,0],[0,1],[1,1]]){p.push(X+(s*2-1)*dx,y+h*t,Z+(s*2-1)*dz);tag.push(5,v,0,0);uv.push(s,t)}
   idx.push(k,k+1,k+2,k+1,k+3,k+2)
  }
 }
 addCrowns(x,z,p,uv,tag,idx);
 if(!p.length)return null;
 let obj=mesh(p,tag,uv,idx,treeMaterial);obj.renderOrder=2;return obj
}
function addSpans(){
 rampMeshes();
 for(const [w,line] of atlas.spans){
  const p=[],tags=[],uv=[],idx=[];
  function face(a,b,c,d,color){
   let i=p.length/3;
   for(let v of [a,b,c,d]){p.push(...v);tags.push(8,...color);uv.push(0,0)}
   idx.push(i,i+1,i+2,i,i+2,i+3)
  }
  let prev,lastCentre;
  for(let i=0;i<line.length;i++){
   let a=line[max(0,i-1)],b=line[min(line.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],L=hypot(dx,dz)||1;
   let [x,z,h]=line[i],half=max(1.25,w*.5+.28);
   let point=(side,t)=>[x+side*dz/L*half,h+.055+t,z-side*dx/L*half];
   if(prev){
    face(prev(-1,0),prev(1,0),point(1,0),point(-1,0),[.39,.397,.39]);
    // Deck soffit and steel balustrades. Keep posts on the edge outside the walkable half width.
    face(prev(1,-.48),prev(-1,-.48),point(-1,-.48),point(1,-.48),[.31,.32,.32]);
    const len=hypot(x-lastCentre[0],z-lastCentre[1]),posts=Math.ceil(len/1.95);
    for(let a of [-1,1]){
     const side=a*(1-.12/half);
     for(let [r,t,color] of [[-.48,.08,[.63,.61,.56]],[.53,.57,[.29,.33,.34]],[1,1.08,[.23,.27,.29]]])
      face(prev(a,r),prev(a,t),point(a,t),point(a,r),color);
     face(prev(a,1.08),prev(side,1.08),point(side,1.08),point(a,1.08),[.71,.72,.69]);
     face(prev(a,.08),prev(side,.08),point(side,.08),point(a,.08),[.71,.70,.65]);
     const mix=(t,h,s=a)=>prev(s,h).map((v,j)=>v+t*(point(s,h)[j]-v));
     for(let j=0;j<posts;j++){
      const f=j/posts,g=min(1,f+.073/len);
      face(mix(f,0),mix(g,0),mix(g,1.03),mix(f,1.03),[.25,.3,.31]);
      face(mix(f,0),mix(f,0,side),mix(f,1.03,side),mix(f,1.03),[.39,.43,.44])
     }
    }
   }
   lastCentre=[x,z];prev=point
  }
  if(p.length)chunks.push(mesh(p,tags,uv,idx))
 }
}
const eraseMesh=m=>{if(m){scene.remove(m);m.geometry.dispose()}};
let lodAnchor;
function regionsLOD(eco){
 const X=P.x,Z=P.z;
 const limit=eco?(P.fly?660:230):(P.fly?920:410);
 refreshWater();localPlan();
 const sky=scene.getObjectByName('sky');sky.position.set(X,P.y,Z);
 if(lodAnchor&&lodAnchor.limit===limit&&hypot(X-lodAnchor.X,Z-lodAnchor.Z)<10&&!changed)return;
 lodAnchor={X,Z,limit};
 const near=new Set(),tiles=new Set();
 for(let i=max(0,floor((X-buildingWest-limit-100)/250));i<=min(63,floor((X-buildingWest+limit+100)/250));i++)
 for(let j=max(0,floor((Z-minZ-limit-100)/250));j<=min(43,floor((Z-minZ+limit+100)/250));j++){
  const k=i+j*64,cell=blocks.get(k);
  if(!cell||hypot(cell.x0+125-X,cell.z0+125-Z)>limit+180)continue;
  near.add(k);
  if(!liveTiles.has(k))liveTiles.set(k,regionalMesh(cell));
  liveTiles.get(k).visible=true
 }
 for(const [id,m] of liveTiles)if(!near.has(id)){
  const c=blocks.get(id);m.visible=false;
  if(hypot(c.x0+125-X,c.z0+125-Z)>limit+420){eraseMesh(m);liveTiles.delete(id)}
 }
 const reach=eco?2250:3200,mx=floor(X/400),mz=floor(Z/400);
 for(let i=max(-16,mx-9);i<=min(24,mx+9);i++)for(let j=max(-13,mz-9);j<=min(14,mz+9);j++){
  let x=i*400,z=j*400;if(core(x,z))continue;
  let d=hypot(x+200-X,z+200-Z);if(d>reach+285)continue;
  let k=i+j*64;tiles.add(k);
  const edge=x>=-400&&x<=1600&&z>=-400&&z<=1200;
  let step=d<(eco?495:715)||edge?10:40;
  let entry=terrainTiles.get(k);
  if(!entry||entry.m.userData.step!==step){
   if(entry)eraseMesh(entry.m);
   entry={m:groundTile(x,z,step),wood:entry?.wood};terrainTiles.set(k,entry)
  }
  if(d<(eco?430:730)){if(entry.wood===undefined)entry.wood=woodland(x,z);if(entry.wood)entry.wood.visible=true}
  else if(entry.wood)entry.wood.visible=false;
 }
 for(const [k,e] of terrainTiles)if(!tiles.has(k)){eraseMesh(e.m);eraseMesh(e.wood);terrainTiles.delete(k)}

}
// Local plan texture. Vector centre lines stay crisp at eye level, independent of the regional overview.
const ways=new Map(),roadLayer=document.createElement('canvas');
let roadOrigin=null;
async function roadData(){
 const raw=new DataView(await uncompress('rways'));
 for(let o=0;o<raw.byteLength;){
  const w=raw.getUint8(o),natural=raw.getUint8(o+1),n=raw.getUint16(o+2,true);o+=4;
  let path=new Path2D(),l=1e7,t=1e7,r=-1e7,b=-1e7;
  for(let i=0;i<n;i++,o+=4){
   const x=minX+raw.getUint16(o,true)/4,z=minZ+raw.getUint16(o+2,true)/4;
   if(i===0)path.moveTo(x,z);else path.lineTo(x,z);
   l=min(x,l);r=max(x,r);t=min(t,z);b=max(b,z)
  }
  let item={path,w,natural,l,t,r,b};
  for(let i=floor(l/250);i<=floor(r/250);i++)for(let j=floor(t/250);j<=floor(b/250);j++)storeBin(ways,i+256*j,item)
 }
 roadLayer.width=roadLayer.height=1024;
 const tex=new T.CanvasTexture(roadLayer);tex.flipY=false;tex.anisotropy=4;
 uniforms.roads={value:tex};uniforms.plan={value:new T.Vector3(0,0,1)}
}
function silhouette(c,b,sun){
 const points=[];
 for(let p=b.o;p<b.idx;p+=6){
  let h=max(0,pack3.getInt16(p+2,true)/8-b.lo);
  points.push([b.x0+pack3.getInt16(p,true)/8-sun.x*h,b.z0+pack3.getInt16(p+4,true)/8-sun.z*h])
 }
 points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const hull=[];
 for(let loop=0;loop<2;loop++){
  let first=hull.length;
  for(let v of points){
   while(hull.length>=first+2){
    const a=hull[hull.length-2],b=hull[hull.length-1];
    if((b[0]-a[0])*(v[1]-a[1])-(b[1]-a[1])*(v[0]-a[0])>0)break;
    hull.pop()
   }
   hull.push(v)
  }
  hull.pop();points.reverse()
 }
 if(hull.length<3)return;
 c.moveTo(...hull[0]);for(let a of hull)c.lineTo(...a);c.closePath()
}
function localPlan(){
 const x=P.x,z=P.z,w=P.fly?1024:128;
 if(core(x,z)&&min(x,1600-x,z,1200-z)>125)return;
 if(roadOrigin&&roadOrigin.w===w&&roadOrigin.day===day&&max(abs(x-roadOrigin.x),abs(z-roadOrigin.z))<w*.235)return;
 roadOrigin={x,z,w,day};
 let k=1024/w,a=Math.round(x*k)/k-w*.5,b=Math.round(z*k)/k-w*.5;
 let c=roadLayer.getContext('2d',{willReadFrequently:true});c.resetTransform();c.clearRect(0,0,1024,1024);
 c.setTransform(k,0,0,k,-a*k,-b*k);c.lineJoin=c.lineCap='round';
 let lines=new Set();
 for(let i=floor((a-8)/250);i<=floor((a+w+8)/250);i++)for(let j=floor((b-8)/250);j<=floor((b+w+8)/250);j++){
  const cell=ways.get(i+256*j);if(cell)for(let line of cell){const margin=line.w*.5+2;if(line.l<=a+w+margin&&line.r>=a-margin&&line.t<=b+w+margin&&line.b>=b-margin)lines.add(line)}
 }
 for(let edge of [true,false])for(let {w:r,natural,path} of lines){
  c.strokeStyle=natural?'#af9b79':edge?'#a8a79d':r>=6?'#57595a':'#686966';
  c.lineWidth=r+(edge&&!natural?(r>=4?1.8:.38):0);c.stroke(path)
 }
 c.lineCap='butt';c.setLineDash([4.5,7.5]);c.strokeStyle='#d6d5c2';c.lineWidth=.155;
 for(const {w:r,natural,path} of lines)if(!natural&&r>=6)c.stroke(path);
 c.setLineDash([]);c.fillStyle='rgba(14,24,36,.36)';c.beginPath();
 for(let i=floor((a-buildingWest-80)/250);i<=floor((a-buildingWest+w+80)/250);i++)for(let j=floor((b-minZ-80)/250);j<=floor((b-minZ+w+80)/250);j++){
  if(i<0||i>63)continue;
  const group=blocks.get(i+64*j);if(!group)continue;
  for(let box of group.list)if(box.r>a-65&&box.l<a+w+65&&box.b>b-65&&box.t<b+w+65)silhouette(c,box,uniforms.sun.value)
 }
 c.fill();if(!P.fly)treeShadows(c,a,b,w);uniforms.roads.value.needsUpdate=true;uniforms.plan.value.set(a,b,w)
}
