// 64 m squares, 0.5 m pixels. The same bits feed ground checks and the local GPU texture.
let waterBits,waterOrigin;
const coast=new Int32Array(253*174).fill(-1);
async function loadShore(){
 const data=await uncompress('bankdata'),view=new DataView(data);
 if(data.byteLength!==2125*2050)throw Error('Unvollständiges Ufermodell');
 waterBits=new Uint8Array(data);
 for(let at=0;at<data.byteLength;at+=2050){
  const id=view.getUint16(at,true);
  if(id>=coast.length||coast[id]!==-1)throw Error('Uferindex');
  coast[id]=at+2
 }
}
function shoreWet(x,z){
 const u=floor((x-minX)*2),v=floor((z-minZ)*2);
 if(u<0||v<0||u>=32320||v>=22200)return false;
 const o=coast[(u>>7)+253*(v>>7)];
 return o>=0&&!!(waterBits[o+(v&127)*16+((u&127)>>3)]&(1<<(u&7)))
}
function waterTile(){
 const tex=new T.DataTexture(new Uint8Array(1024*1024),1024,1024,renderer.capabilities.isWebGL2?T.RedFormat:T.LuminanceFormat,T.UnsignedByteType);
 tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 uniforms.rivers={value:tex};uniforms.bank={value:new T.Vector2()}
}
function refreshWater(){
 const x=floor((P.x-minX)/64),z=floor((P.z-minZ)/64);
 if(waterOrigin&&abs(x-waterOrigin.x)<2&&abs(z-waterOrigin.z)<2)return;
 waterOrigin={x,z};const tex=uniforms.rivers.value,bytes=tex.image.data;
 bytes.fill(0);
 for(let j=0;j<8;j++)for(let i=0;i<8;i++){
  const u=x+i-4,v=z+j-4;
  if(u<0||v<0||u>=253||v>=174)continue;
  let o=coast[u+v*253];if(o<0)continue;
  for(let r=0;r<128;r++){
   let d=(j*128+r)*1024+i*128;
   for(let k=0;k<16;k++){
    const b=waterBits[o++];if(!b){d+=8;continue}
    for(let t=0;t<8;t++)bytes[d++]=(b>>t&1)*255
   }
  }
 }
 uniforms.bank.value.set(minX+(x-4)*64,minZ+(z-4)*64);tex.needsUpdate=true
}
