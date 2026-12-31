// Clipped swissTLM3D axes in local X, Z and LN02 minus 350 m.
function binaryBytes(str){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(str);
 const bytes=atob(str),out=new Uint8Array(bytes.length);
 for(let i=0;i<out.length;i++)out[i]=bytes.charCodeAt(i);
 return out
}
const axes=AXIS_JSON;
let surface=new Uint8Array(0),decor=[],trunks=new Map();
const stops=[[1020,710],[1026,704],[1038,701],[1046,702],[1052,710],[1056,723],[1052,728],[1041,726],[1031,731],[1021,726],[1034,718]];
function along(index,z,component=0){
 const a=axes[index];
 let j=1;while(j<a.length-1&&a[j][1]<z)j++;
 const l=a[j-1],r=a[j];
 return l[component]+(r[component]-l[component])*(z-l[1])/(r[1]-l[1])
}
const lane=(x,z)=>(x-along(0,z))/1.124;
const road=z=>along(0,z,2)+.045;
const edgeScale=[1.124,1.54,1.09];
function bridgeIndex(x,z){
 if(z>=260&&z<=450&&x<450&&abs(lane(x,z))<9.1)return 0;
 if(x>740&&x<910&&z<260)for(let j=1;j<=2;j++){
 const a=axes[j];
 if(z>=a[0][1]&&z<=a[a.length-1][1]&&abs(x-along(j,z))<1.38*edgeScale[j])return j
 }
 return -1
}
function deck(j,x,z){
 return j===0?road(z)+.14*clamp((abs(lane(x,z))-5.32)/.26):along(j,z,2)+.04
}
function ground(x,z,reference){
 if(!core(x,z))return spanAt(x,z,reference,true)??regionHeight(x,z);
 const j=bridgeIndex(x,z);
 if(j<0){
  const edge=min(x,z,1600-x,1200-z);
  if(edge>=10){
   const p=railSection(x,z);
   if(covered(p)&&(!Number.isFinite(reference)||reference>p.y+3))return p.y+5.19;
   return edgeHeight(x,z,sampling(x,z))
  }
  let t=clamp(edge/10);return t*sampling(x,z)+(1-t)*regionHeight(x,z)
 }
 let a=axes[j],first=j?a[0][1]:260,end=j?a[a.length-1][1]:450;
 let blend=clamp(min(z-first,end-z)/(j?1.55:6));
 return sampling(x,z)*(1-blend)+deck(j,x,z)*blend
}
function terrainHeight(x,z){
 let h=ground(x,z),j=bridgeIndex(x,z);
 if(railSection(x,z))return sampling(x,z);
 if(j>=0)h=min(sampling(x,z),h-.055);
 return h
}
function roof(x,z){if(!core(x,z))return envelope(x,z)+2;return solid(x,z)?headroom[floor(z/2)*800+floor(x/2)]*.01+2:0}
function pixel(x,z){return floor(z*2)*3200+floor(x*2)}
function solid(x,z){if(!core(x,z))return Number.isFinite(envelope(x,z));let i=pixel(x,z);return !!(mask[i>>3]&(1<<(i&7)))}
function wet(x,z){if(!core(x,z))return shoreWet(x,z);return surface[pixel(x,z)]===4}
function blocked(x,z){
 if(x>1028&&x<1050&&z>730&&z<746){
 let u=x-1039,v=z-738;
 if(abs(.924*u-.383*v)<6.2&&abs(.383*u+.924*v)<1.6)return true
 }
 if(x>1015&&x<1060&&z>696&&z<736&&stops.some(([u,v])=>(u-x)**2+(v-z)**2<.30))return true;
 if(x>445&&x<525&&z>580&&z<650&&decor.some(([u,v])=>(u-x)**2+(v-z)**2<1.55))return true;
 const k=floor(z/8)*210+floor(x/8);
 return trunks.get(k)?.some(([u,v])=>(u-x)**2+(v-z)**2<.34)||false
}
const coreProbe=[[.35,0],[-.35,0],[0,.35],[0,-.35],[.25,.25],[.25,-.25],[-.25,.25],[-.25,-.25]];
function valid(x,z,direct){
 if(x<minX+5||z<minZ+5||x>maxX-5||z>maxZ-5)return false;
 if(!core(x,z)){
  if(direct??(spanAt(x,z)!==null))return true;
  if(wet(x,z)||solid(x,z))return false;
  for(let [u,v] of [[.34,0],[-.34,0],[0,.34],[0,-.34]])if(solid(x+u,z+v)||wet(x+u,z+v))return false;
  return true
 }
 const b=bridgeIndex(x,z);
 if(b===0)return abs(lane(x,z))<=8.58||z<268||z>=440||streetGate(0,lane(x,z),z);
 if(b>0)return abs(x-along(b,z))<1.05*edgeScale[b]||streetGate(b,1,z);
 const portal=railSection(x,z);
 if(covered(portal)&&abs(portal.d)>5.42)return false;
 if(wet(x,z)||blocked(x,z))return false;
 let needsOpening=solid(x,z);
 for(const [u,v] of coreProbe){
  if(wet(x+u,z+v))return false;
  if(!needsOpening&&solid(x+u,z+v))needsOpening=true
 }
 return !needsOpening||insideWay(x,z)
}
function registerTree(x,z){
 for(let u of [-1,1])for(let v of [-1,1]){
 let k=floor((z+v)/8)*210+floor((x+u)/8);
 if(!trunks.has(k))trunks.set(k,[]);
 let a=trunks.get(k);if(!a.length||a.at(-1)[0]!==x||a.at(-1)[1]!==z)a.push([x,z])
 }
}
async function loadSurface(){
 const bytes=binaryBytes(COVER);
 surface=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 if(surface.length!==7680000)throw Error('Unvollständige Bodenkarte')
}
function footbridges(quad){
 const wood=[.52,.415,.31],steel=[.31,.35,.36],aluminium=[.78,.81,.81];
 for(let j of [1,2]){
  let path=axes[j],end=path.at(-1)[1];
  const v=(z,w,h)=>[along(j,z)+edgeScale[j]*w,along(j,z,2)+.04+h,z];
  for(let s=path[0][1];s<end;s+=1.5){
   let t=min(s+1.5,end);
   quad(v(s,-1.38,0),v(t,-1.38,0),v(t,1.38,0),v(s,1.38,0),wood);
   quad(v(s,-1.38,-.32),v(t,-1.38,-.32),v(t,1.38,-.32),v(s,1.38,-.32),steel);
   for(let f of [-1.33,1.33]){
    if(streetGate(j,f,(s+t)/2))continue;
    for(let [h,r] of [[-.34,.36],[.35,.05],[.74,.05],[1.09,.085]])quad(v(s,f,h),v(t,f,h),v(t,f,h+r),v(s,f,h+r),h>1?aluminium:steel);
    quad(v(s,f,0),v(s+.085,f,0),v(s+.085,f,1.14),v(s,f,1.14),steel)
   }
  }
 }
}
