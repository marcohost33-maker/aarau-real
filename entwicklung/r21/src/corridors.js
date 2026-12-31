// Local section geometry derived from the LN02 polylines in passage/profiles.json.
// All distances are in metres. These are model cross-sections, not surveyed widths.
const profiles=PROFILE_DATA;
const cutLines=profiles.cuts.map(({path,r,fade})=>({path:tracks(path),r,fade}));
const bahn=tracks(profiles.bahn)[0];
function railSection(x,z){
 if(x<1384||x>1467||z<615||z>683)return;
 const t=(x-bahn.x)*bahn.dx+(z-bahn.z)*bahn.dz;
 const d=(x-bahn.x)*bahn.dz-(z-bahn.z)*bahn.dx;
 if(t< -4||t>bahn.L+4||abs(d)>10)return;
 return {t,d,y:bahn.h+bahn.dh*t/bahn.L}
}
function covered(p){
 return p&&p.t>=2&&p.t<=bahn.L-8&&abs(p.d)<=5.7
}
function cutSurface(x,z,h){
 const p=railSection(x,z);
 if(p){
  const k=ease(min((10-abs(p.d))/4,(p.t+4)/4,(bahn.L+4-p.t)/4));
  return h+(p.y-h)*k
 }
 if(!(x>309&&x<414&&z>267&&z<393||x>134&&x<156&&z>1145&&z<1169))return h;
 let weight=0,level=h;
 for(const a of cutLines){
  const q=nearestOn(a.path,x,z),w=ease((a.r+a.fade-q.d)/a.fade);
  if(w>weight){weight=w;level=q.y}
 }
 return h+(level-h)*weight
}
// Junctions only on the surveyed approach side. Leave the opposite parapet intact.
function streetGate(j,side,z){
 if(j===0)return side<0?z>=274&&z<278||z>=392&&z<396:z>=266&&z<268||z>=386&&z<394;
 const a=axes[j];return z<a[0][1]+3||z>a.at(-1)[1]-3
}
function edgeHeight(x,z,h){
 if(x<295||x>441||z<262||z>400)return h;
 const w=lane(x,z),d=abs(w)-9.1;
 if(d<0||d>2.8)return h;
 const range=w<0?[[274,278],[392,396]]:[[266,268],[386,394]];
 for(const [a,b] of range){
  const k=ease(1-d/2.8)*ease(min(z-a+1,b+1-z));
  if(k>0)return h+(road(z)+.14-h)*k
 }
 return h
}
// Side openings at the two riverbanks, outside the central river spans.
function bridgeArc(v){
 const arch=-1.3-5.9*Math.pow(abs((clamp((v-278)/33,0,2.9999)%1-.5)*2),2);
 const bank=min(v-274,386-v);
 return -.73+(arch+.73)*ease((bank-10)/5)
}
function makeRailway(quad,batch){
 const v=(t,u,b)=>[bahn.x+bahn.dx*t+bahn.dz*u,bahn.h+bahn.dh*t/bahn.L+b,bahn.z+bahn.dz*t-bahn.dx*u];
 const at=(t,u)=>v(t,u,5.19);
 const concrete=[.57,.56,.525],trim=[.23,.29,.31],chalk=[.91,.87,.77];
 const n=Math.ceil((bahn.L-10)/2.6);
 for(let i=0;i<n;i++){
  const t=2+(bahn.L-10)*i/n,q=2+(bahn.L-10)*(i+1)/n;
  const strip=(a,y,b,h,c)=>quad(v(t,a,y),v(q,a,y),v(q,b,h),v(t,b,h),c);
  strip(-5.7,4.48,5.7,4.48,[.38,.39,.38]);
  quad(at(t,-5.7),at(t,5.7),at(q,5.7),at(q,-5.7),[.38,.365,.35]);
  for(const f of [-1,1]){
   const w=5.7*f;
   strip(w,-.5,w,5.19,i%2?[.55,.55,.515]:concrete);
   strip(w*.998,.9,w*.998,1.08,[.105,.385,.39]);
   strip(4.94*f,.035,5.06*f,.035,chalk);
   const edge=s=>{const [x,_,z]=v(s,10*f,0);return [x,sampling(x,z),z]};
   quad(at(t,w),edge(t),edge(q),at(q,w),[.4,.395,.35]);
   if(i%3===0)strip(f*3.6,4.46,f*4.05,4.46,[1,.925,.72]);
   if(i%2===0)strip(0,.035,.11*f,.035,chalk);
   for(const s of [t,q]){
    if(s>2.0001&&s<bahn.L-8.0001)continue;
    quad(v(s,w,4.47),v(s,0,4.47),at(s,0),at(s,w),concrete);
    quad(v(s,w,-.4),v(s,10*f,-.4),edge(s),at(s,w),trim)
   }
  }
 }
 batch(1426,650,56)
}
