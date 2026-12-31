const T=THREE, $=id=>document.getElementById(id), {sin,cos,atan2,hypot,min,max,PI,sqrt,abs,floor}=Math, clamp=(x,a=0,b=1)=>min(b,max(a,x));
let seed=2231;function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const spots=[
 ['Altstadt',675,889,166,-.67,-.44],
 ['Rathausgasse',494,626,0,-.635,.115],
 ['Kettenbrücke',349.5,334,0,2.69,.045],
 ['Bahnhofplatz',1008,716,0,2.11,.19],
 ['Stadtkirche',439,649,0,-.95,.5],
 ['Aareblick',210,335,47,1.99,-.23],
 ['Oberturm',579,797,76,-.44,-.24],
 ['Zurlindensteg',878.69,210,0,-.41,.035]
];
const P={x:0,z:0,y:0,yaw:0,pitch:0,fly:true,fast:false,name:'Altstadt',height:1.68};
let headroom=new Uint16Array(800*600),dtm=new Int16Array(480000),mask=new Uint8Array(960000),far,trees,objects,renderer,scene,camera,ortho,terrainTex,world,shadow,forest,gl,clock=0,day=0,quality=1,ready=false,ctxLost=false;
const sampling=(x,z)=>cutSurface(x,z,rawTerrain(x,z));
const rawTerrain=(x,z)=>{
 x=clamp((x-1)*.5,0,798.9999);z=clamp((z-1)*.5,0,598.9999);
 let i=floor(x)+floor(z)*800,u=x%1,v=z%1;
 return ((dtm[i]*(1-u)+dtm[i+1]*u)*(1-v)+(dtm[i+800]*(1-u)+dtm[i+801]*u)*v)/100
};
async function loadData(){
 let u=binaryBytes(DATA), b=await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 let o=0,read=(C,n)=>{let a=new C(b,o,n);o+=n*C.BYTES_PER_ELEMENT;return a};
 let [nb,nt]=read(Uint32Array,2);dtm=read(Int16Array,480000);far=read(Int16Array,90000);
 mask=read(Uint8Array,960000);trees=read(Uint16Array,nt*3);objects=[];
 for(let i=0;i<nb;i++){let [kind,h,n,m]=read(Uint16Array,4);objects.push({kind,h:h/100,n,m,arr:read(Uint16Array,(n+m)*9)})}
 if(o!==b.byteLength)throw Error('Unvollständiges Stadtmodell');
}
function canvasTexture(w,h,draw){let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d',{willReadFrequently:w===2048}));let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
function facade(){
 return canvasTexture(2048,2048,c=>{
 // Eight columns, four rows. Each cell is a repeatable facade bay.
 const rect=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
 const line=(x,y,X,Y,w,k)=>{c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=k;c.lineWidth=w;c.stroke()};
 const colors=['#efe4cb','#d5b69b','#e9e7da','#d8c59e','#d9dfd0','#e6c79d','#d8d2ca','#eed7cc'];
 for(let i=0;i<8;i++)for(let j=0;j<4;j++){
 c.save();c.translate(i*256,j*512);c.beginPath();c.rect(0,0,256,512);c.clip();
 rect(0,0,256,512,colors[i]);let dark=['#41564c','#603b34','#586866','#664b40','#44544a','#854c42','#323d4b','#64524a'][i];
 function windowBay(x,y,w,h,shutters){
  rect(x-11,y-8,w+28,h+29,'rgba(32,21,25,.23)');rect(x-12,y-13,w+24,h+28,'#b3a796');rect(x-9,y-9,w+18,h+18,'#eee6d4');
  let g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#728c98');g.addColorStop(.5,'#3d5059');g.addColorStop(1,'#232b2e');
  rect(x,y,w,h,g);
  for(let k=0;k<7;k++)rect(x+w*k/7,y+h*(.42+random()*.13),w/7+1,h*.43,'#18212362');
  rect(x,y,w,15,'#1b1f2470');rect(x,y,7,h,'#1d202448');rect(x+w/2-3,y,6,h,'#f1e8d6');
  for(let k=1;k<4;k++)rect(x,y+k*h/4,w,k==1?7:3,'#efe4ce');
  rect(x-16,y+h+10,w+32,13,'#857d71');rect(x-18,y+h+8,w+36,7,'#fff4de');
  if(shutters)for(let x0 of [x-56,x+w+13]){
   rect(x0+4,y-4,45,h+18,'#0004');rect(x0,y-6,43,h+14,dark);
   for(let v=y+4;v<y+h;v+=8)rect(x0+4,v,35,3,'#fff2')
  }
 }
 if(j==0){
 windowBay(74,88,108,269,i%3!==2);rect(0,492,256,4,'#0001');
 if(i%3!==1){
 rect(56,347,146,42,'#17162244');rect(56,345,142,30,'#784632');rect(51,341,153,8,'#b97854');
 for(let k=0;k<87;k++){
 let x=57+random()*141,y=302+random()*46;
 c.fillStyle=['#31482c','#486334','#677e40','#223c2b'][k%4];
 c.beginPath();c.ellipse(x,y,8,4,random()*3,0,PI*2);c.fill();
 if(k%3===0){c.fillStyle=['#ac2336','#db4438','#ef7564','#f5cfba'][k%4];c.beginPath();c.arc(x,y-5,4+random()*3,0,PI*2);c.fill()}
 }
 }
 }
 if(j==1){
  rect(0,430,256,82,'#948a7b');rect(0,12,256,27,'#0003');rect(0,0,256,19,'#faead3');
  rect(14,70,228,443,'#655949');rect(21,77,214,434,dark);rect(30,101,196,326,'#293641');
  for(let x=35;x<217;x+=12)rect(x,112,10,random()*220+30,'#97b3bc33');
  let light=c.createLinearGradient(0,140,0,430);
 light.addColorStop(0,'#32455345');light.addColorStop(.6,'#1d283199');light.addColorStop(1,'#b2784188');rect(30,101,196,324,light);
 for(let h of [254,335,416]){
 rect(33,h,190,5,'#825332');
 for(let k=0;k<8;k++){let v=13+random()*33;rect(42+k*21,h-v,9+random()*8,v,['#a27d4ca0','#e4d0a073','#924b35a8','#77887982'][(k+i)%4])}
 }
 for(let k of [66,149,196]){let lamp=c.createRadialGradient(k,161,1,k,161,38);lamp.addColorStop(0,'#fff1cf');lamp.addColorStop(.12,'#ffd68e9f');lamp.addColorStop(1,'#f8b85400');rect(k-35,126,70,70,lamp)}
 rect(28,190,201,9,dark);rect(122,100,10,365,dark);rect(29,423,197,15,'#17191e');
  for(let k=0;k<6;k++)rect(45+k*28,375-random()*35,18,42,'#dfb57969');
  if(i%2==0){rect(12,72,232,55,'#293a35');rect(24,81,208,3,'#aa976a');rect(24,113,208,2,'#aa976a')}
 }
 if(j==2){
 let g=c.createLinearGradient(0,0,110,510);g.addColorStop(0,'#80a9bf');g.addColorStop(.5,'#527083');g.addColorStop(1,'#283841');
 rect(0,0,256,512,g);for(let x=0;x<256;x+=64){rect(x,0,4,512,'#23313b');rect(x+4,0,2,512,'#c1cbd2');rect(x+7,224+random()*60,51,200,'#111b2433')}
 rect(0,462,256,50,'#303a42');rect(0,457,256,6,'#98a3a6');rect(0,0,256,40,'#14263655')
 }
 if(j==3){
 rect(0,0,256,512,'#988d79');for(let y=0;y<512;y+=16)for(let x=-(y%32);x<256;x+=32){let v=142+random()*38;rect(x,y,31,15,'rgb('+v+','+(v-3)+','+(v-10)+')');rect(x,y,31,1,'#fff3')}
 }
 if(j===3&&i!==2)paintedPanel(c,i);
 c.restore()
 }
 let img;
 try{img=c.getImageData(0,0,2048,2048)}catch(err){
  // Keep the PRNG stream identical for all subsequent objects.
  for(let i=0;i<2048*2048;i++)random();
  console.warn('Fassaden ohne Körnung',err.name);return
 }
 const a=img.data;
 for(let i=0;i<a.length;i+=4){let v=(random()-.5)*15;for(let j=0;j<3;j++)a[i+j]+=v}c.putImageData(img,0,0)
 })
}
function legacyLeaves(){return canvasTexture(512,512,c=>{
 function branch(x,y,l,a,d){
 const X=x+sin(a)*l,Y=y-cos(a)*l;c.strokeStyle='#534735';c.lineWidth=d*d*.44;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
 if(d>1)for(let i=-1;i<=1;i++)branch(X,Y,l*.68,a+i*(.35+random()*.42),d-1)
 }
 branch(257,522,111,0,5);
 let clusters=[];
 for(let k=0;k<235;k++){let q=random()*2*PI,r=sqrt(random())*(.77+.23*random()),x=256+cos(q)*r*208,y=219+sin(q)*r*172;
 clusters.push([x,y,random()*.32+.32+.32*(1-r*r)+(200-y)/750-(x-250)/1400])}
 clusters.sort((a,b)=>a[2]-b[2]);
 for(let [x,y,v] of clusters)for(let j=0;j<112;j++){
 let q=random()*PI*2,r=sqrt(random())*28,X=x+r*cos(q),Y=y+r*sin(q),k=v*(.6+random()*.5)+(y-Y)/180;
 c.fillStyle='rgb('+floor(100*k)+','+floor(138*k)+','+floor(66*k)+')';c.beginPath();c.ellipse(X,Y,2+random()*5,2+random()*2,q,0,PI*2);c.fill()
 }
})}
// Keep the established random sequence for all subsequent city geometry.
function leaves(){
 const first=legacyLeaves();
 const field=canvasTexture(1024,1024,c=>{
  c.drawImage(first.image,0,512);
  let v=98741;
  const rand=()=>((v=Math.imul(v,1664525)+1013904223>>>0)/4294967296);
  for(let j=1;j<=3;j++){
   c.save();c.translate((j%2)*512,j<2?512:0);
   c.beginPath();c.rect(3,2,506,510);c.clip();
   const lobes=[],spread=[0,155,107,175][j],base=[0,327,365,307][j];
   function limb(x,y,X,Y,w){
    c.beginPath();c.moveTo(x-w,y);c.lineTo(X-w*.45,Y);
    c.lineTo(X+w*.45,Y);c.lineTo(x+w,y);c.closePath();c.fillStyle='#544632';c.fill();
    c.strokeStyle='#897255';c.lineWidth=w*.31;c.beginPath();c.moveTo(x-w*.6,y);c.lineTo(X-w*.24,Y);c.stroke()
   }
   limb(256,514,252,base,10);
   for(let m=0;m<23;m++){
    const angle=m*2.399,rr=Math.sqrt((m+.5)/23),u=rr*cos(angle),z=rr*sin(angle);
    const x=250+u*spread+z*(j===3?-32:18),y=198+z*(j===2?153:119)+rand()*19;
    let knee=256+.44*(x-256)+(rand()-.5)*32,mid=base+.49*(y-base);
    limb(253,base+5,knee,mid,3+rand()*3);limb(knee,mid,x,y,2.5);
    for(let n=0;n<9;n++){
     const t=rand()*PI*2,r=sqrt(rand())*(j===2?35:43);
     lobes.push([x+r*cos(t),y+r*sin(t),(.45+.38*rand()-.14*u-.16*z),rand()])
    }
   }
   lobes.sort((a,b)=>a[3]-b[3]);
   const tint=[[0],[96,131,57],[121,147,77],[88,129,76]][j];
   for(const [x,y,l,layer]of lobes)for(let m=0;m<82;m++){
    const a=rand()*2*PI,r=sqrt(rand()),dx=cos(a)*r*30,dy=sin(a)*r*(j===3?31:23);
    const h=(.66+.44*rand())*(l+.25*layer-.18*r-.009*dy-.004*dx);
    c.fillStyle='rgb('+tint.map(k=>floor(max(.18,h)*k)).join(',')+')';
    c.beginPath();c.ellipse(x+dx,y+dy,2+rand()*6,1+rand()*3,j===3?1.26+.4*rand():a,0,2*PI);c.fill()
   }
   c.restore()
  }
 });
 first.dispose();return field
}
const vertex=`
attribute vec3 crownBase;
attribute vec4 tag;
varying vec4 info;
varying vec3 wp,n;
varying vec2 st;
uniform float time;
/*BREEZE*/
void main(){
 info=tag; n=normal; st=uv; wp=position;if(tag.x==9.)wp+=cameraPosition;
 if(tag.x==5.){wp=bendPlant(wp,uv.y,tag.z,tag.y,false);if(tag.w==0.)info.w=-(1.-smoothstep(14.,27.,distance(cameraPosition,crownBase)));}
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`;
const fragment=`
varying vec4 info;
varying vec3 wp,n;
varying vec2 st;
uniform sampler2D coverMap,regional,roads;uniform vec3 plan;uniform vec2 bank;uniform sampler2D rivers;
uniform sampler2D aerial,hills,facades,foliage,depthTex;
uniform vec3 sun;
uniform float eco,time,evening,shadowSize;
float distLine(vec2 p,vec2 a,vec2 b){
 vec2 v=b-a;return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.));
}
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
vec3 sky(vec3 v){
 if(eco>.5)return mix(vec3(.87,.91,.94),vec3(.34,.55,.75),smoothstep(.0,.75,v.y));
 float h=max(.0,v.y),s=max(0.,dot(v,normalize(sun)));
 vec3 low=mix(vec3(.88,.92,.95),vec3(1.,.77,.55),evening);
 vec3 c=mix(low,vec3(.24,.52,.78),pow(min(h*1.45,1.),.6));
 vec2 uv=v.xz/(h+.07)*2.+vec2(.0018,-.0007)*time;
 float cl=noise(uv)*.56+noise(uv*2.8)*.29+noise(uv*7.)*.15;
 c=mix(c,vec3(1.,.98,.95),smoothstep(.48,.8,cl)*.77*smoothstep(.0,.26,h));
 return c+vec3(1.,.84,.55)*(.36*pow(s,16.)+.9*pow(s,480.));
}
uniform float isMirror;
/*RIVER*/
float shade(vec3 p){
 vec2 q=(p.xz-sun.xz*p.y+vec2(220.,180.))/vec2(2048.,1536.);
 if(min(q.x,q.y)<0.||max(q.x,q.y)>1.)return 1.;
 if(eco>.5){vec2 m=texture2D(depthTex,q).rg;return smoothstep(-.7,.22,p.y-dot(m,vec2(128.,128./255.))+1.19);}
 float t=0.;
 for(int i=0;i<2;i++)for(int j=0;j<2;j++){
 vec2 m=texture2D(depthTex,q+(vec2(float(i),float(j))-.5)/shadowSize).rg;
 t+=smoothstep(-.55,.18,p.y-dot(m,vec2(128.,128./255.))+1.18);}
 return t*.25;
}
void main(){
 vec3 V=wp-cameraPosition;float d=length(V); V=normalize(V);
 float k=floor(info.x+.5);
 if(isMirror>.5&&k!=9.&&wp.y<waterLevel+.025)discard;
 if((k==0.||k==2.||k==1.)&&wp.x>360.&&wp.x<391.&&wp.z>384.&&wp.z<419.&&wp.y>16.48&&wp.y<19.52){
  if(distLine(wp.xz,vec2(389.702,416.21),vec2(386.837,417.708))<.97 ||
distLine(wp.xz,vec2(386.837,417.708),vec2(381.572,407.676))<.97 ||
distLine(wp.xz,vec2(381.572,407.676),vec2(380.194,405.369))<.97 ||
distLine(wp.xz,vec2(380.194,405.369),vec2(379.785,405.082))<.97 ||
distLine(wp.xz,vec2(379.785,405.082),vec2(376.907,403.06))<.97 ||
distLine(wp.xz,vec2(376.907,403.06),vec2(373.513,401.337))<.97 ||
distLine(wp.xz,vec2(373.513,401.337),vec2(364.473,389.961))<.97 ||
distLine(wp.xz,vec2(364.473,389.961),vec2(361.61,385.874))<.97)discard;
 }
 if(k==10.){
  vec3 rgb=texture2D(facades,st,-.35).rgb;
  gl_FragColor=vec4(rgb*mix(vec3(.96,.965,1.),vec3(1.,.79,.60),evening),1.);return;
 }
 if(k==9.){gl_FragColor=vec4(eco>.5?mix(vec3(.84,.91,.98),vec3(.25,.53,.81),smoothstep(.0,.75,V.y)):sky(V),1.);return;}
 vec2 uv=vec2(wp.x/1600.,1.-wp.z/1200.);
 vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;
 vec3 col;float sh=(k==6.||(eco>.5&&d>130.))?1.:shade(wp+N*.24);float dif=max(0.,dot(N,normalize(sun)));
 float cover=0.;
 if(k==0.){cover=floor(texture2D(coverMap,vec2(uv.x,1.-uv.y)).r*255.+.5);if(cover==4.)k=7.;}
 vec2 rv=(wp.xz+vec2(6280.,5100.))/vec2(16160.,11100.);
 if(k==6.){
 float land=floor(texture2D(regional,rv).r*255.+.5);
 vec2 bankUV=(wp.xz-bank)/512.;
 if(max(abs(bankUV.x-.5),abs(bankUV.y-.5))<.499){
  float water=texture2D(rivers,bankUV).r;
  if(water>=.5)land=4.;else if(land==4.)land=0.;
 }
 col=texture2D(hills,vec2(rv.x,1.-rv.y)).rgb;
 if(land==4.){
  if(isMirror>.5)discard;
  col=riverLight(wp,V,d,1.,false);
 }else if(d<105.){
  vec3 local=land==5.?vec3(.25,.34,.16):mix(col,vec3(.32,.4,.18),.6);
  local*=.8+.21*noise(wp.xz*14.)+.105*noise(wp.xz*62.);
  col=mix(local,col,smoothstep(14.,105.,d));
 }
 if(land!=4.){
 vec2 q=(wp.xz-plan.xy)/plan.z;
 float r=max(abs(q.x-.5),abs(q.y-.5));
 if(r<.5){
 vec4 overlay=texture2D(roads,q);
 vec3 roadColor=overlay.rgb;
 if(d<64.)roadColor*=.85+.24*noise(wp.xz*32.)+.06*noise(wp.xz*2.3);
 col=mix(col,roadColor,overlay.a*(1.-smoothstep(.37,.5,r)));
 }}
 dif=.68;
 }else if(k==0.){
 col=texture2D(aerial,uv).rgb;
 float near=1.-smoothstep(12.,67.,d);
 if(near>0.){
 vec2 tile=fract(wp.xz/vec2(2.8,5.6));
 vec3 stone=texture2D(facades,vec2((2.+tile.x)/8.,tile.y*.25),-1.).rgb;
 float plant=smoothstep(.015,.085,col.g-col.r);
 if(length(wp.xz-vec2(1034.,715.))<40.)plant=0.;vec3 paving=mix(stone*.89,vec3(.36,.46,.22)*(.85+noise(wp.xz*6.)*.32),plant);
 if(cover==1.)paving=vec3(.365,.373,.38)*(.88+.22*noise(wp.xz*22.)+.06*noise(wp.xz));
 else if(cover==2.)paving=vec3(.67,.6,.5)*(.82+.33*noise(wp.xz*28.));
 else if(cover==3.)paving=vec3(.99,.97,.955)*stone;
 else if(cover==5.)paving=mix(vec3(.132,.208,.071),vec3(.47,.54,.22),.36*noise(wp.xz*.54)+.2*noise(wp.xz*3.)+.23*noise(wp.xz*18.)+.21*noise(wp.xz*63.));
 col=mix(col,paving,near*.94);
 }
 }else if(k==1.){
 vec3 aerialColor=(min(uv.x,uv.y)<0.||max(uv.x,uv.y)>1.)?texture2D(hills,vec2(rv.x,1.-rv.y)).rgb:texture2D(aerial,uv).rgb;
 float slope=1.-abs(N.y);
 vec3 clay=mix(vec3(.68,.355,.205),vec3(.47,.335,.28),info.y);
 vec2 slopeDir=normalize(N.xz+vec2(.0001,.0002));
 vec2 tiles=vec2(dot(wp.xz,slopeDir.yx*vec2(-1.,1.))*5.4,dot(wp.xz,slopeDir)*3.6);
 float edge=smoothstep(.02,.1,fract(tiles.y));
 clay*=.80+.12*edge+.15*hash(floor(tiles))+.04*sin(6.283*tiles.x);
 col=mix(aerialColor*1.15,clay,smoothstep(.02,.12,slope)*.55);
 if(eco<.5)col*=.94+.08*noise(wp.xz*4.);
 if(abs(info.w-2.)<.1){
 vec2 cable=fract(mat2(.93,.37,-.37,.93)*wp.xz*.85);
 col=mix(vec3(.50,.61,.77),vec3(.99,.96,.92),.56+.2*noise(wp.xz*22.));
 col*=.69+.31*smoothstep(.005,.043,min(cable.x,cable.y));dif=.71;sh=1.;}
 if(abs(info.w-3.5)<.6)col=mix(col,vec3(.26,.24,.22),.49);
 }else if(k==2.){
 float old=floor(info.w+.5),base=wp.y-info.z,aa=floor(info.y*7.99);
 float row=(old==5.|| (old==0.&&info.y<.32))?2.:(base<4.?1.:0.);
 if(old==6.)row=0.;if(old==7.)row=2.;
 vec2 tile=vec2(st.x/(old==5.?4.8:2.72),(base-4.)/3.32);
 if(old==6.)tile.y=base/3.32;
 if(row==1.)tile.y=base*.25;
 if(row==2.)tile.y=base/3.78;
 vec2 a=(vec2(aa,3.-row)+.006+.988*fract(tile))/vec2(8.,4.);
 col=texture2D(facades,a,-.62).rgb;
 if(old==6.){col*=mix(vec3(.72,.7,.67),vec3(1.),smoothstep(.2,.65,base));if(base<.25)col=vec3(.36,.34,.31);}
 if(old==1.){
 vec2 local=fract(tile);
 float glass=(1.-smoothstep(.29,.44,max(col.r,col.g)))*smoothstep(.04,.22,local.y);
 col+=vec3(.12,.155,.165)*glass*(.25+pow(1.-abs(dot(N,V)),2.));
 if(eco<.5)col*=.92+.115*info.y+.032*noise(vec2(st.x,wp.y)*1.3);
 if(row==1.)col*=.68+.32*smoothstep(.0,.42,1.-local.y);
 }
 if(row==2.)col+=vec3(.12,.15,.17)*(.22+noise(vec2(st.x*.14,wp.y*.13)));
 if(old==5.&&wp.x>1032.&&wp.x<1053.&&wp.z<760.){
 vec2 qp=vec2((wp.x-1042.)*1.08,wp.y-49.);
 float rr=length(qp);
 if(rr<3.8){float arc=atan(qp.x,qp.y);
 col=vec3(.83,.87,.86);
 if(rr>3.6||rr>3.13&&cos(12.*arc)>.9||abs(qp.x+.68*qp.y)<.13&&qp.y>-.32&&qp.y<2.6||abs(qp.y-.52*qp.x)<.16&&qp.x>-.33&&qp.x<1.92)col=vec3(.08,.1,.12);
 }}
 if(old==1.&&base>4.&&mod(base-4.,3.32)<.125)col*=.81;
 if(old==3.||old==4.){col=vec3(.94,.90,.81)*(.96+.06*noise(st*3.));
 if(old==4.){
 float arch=abs(fract(st.x/4.2)-.5)*4.2;
 float y=wp.y-37.1;
 if(arch<1.05&&y>0.&&y<4.2+sqrt(max(0.,1.21-arch*arch))){
 col=vec3(.22,.26,.28);
 if(arch<.07||arch>.92||mod(y,1.25)<.07)col=vec3(.68,.62,.54);}
 if(wp.y>46.&&wp.y<48.6&&arch<.88)col=vec3(.24,.22,.18);
 }
 if(old==3.){vec2 q=vec2(st.x,wp.y-60.5);
 float rad=length(q);if(rad<3.45){
 col=vec3(.16,.19,.22);float arc=atan(q.x,q.y);
 if(rad>3.14||rad>2.57&&cos(12.*arc)>.93||abs(q.x+.66*q.y)<.13&&q.y>-.3&&q.y<2.25||abs(q.y-.46*q.x)<.14&&q.x>-.3&&q.x<1.85)col=vec3(.98,.77,.35);
 }if(wp.y>64.4||abs(wp.y-55.)<.23)col*=.63;}}
 if(base<.21)col*=.67;
 col*=.77+.23*smoothstep(-.3,2.7,base);
 }else if(k==7.){
 if(isMirror>.5)discard;
 col=riverLight(wp,V,d,sh,true);
 float mist=1.-exp(-.00029*d-.00000013*d*d);
 gl_FragColor=vec4(mix(col*mix(vec3(1.),vec3(1.03,.91,.82),evening),vec3(.82,.88,.94),mist),1.);return;
 }else{col=info.yzw;
 if(eco<.5)col*=.945+.075*noise(wp.xz*7.+wp.y)+.042*noise(wp.xz*42.);
 if(abs(N.y)>.55)dif=.76;
 }
 vec3 light=mix(vec3(.73,.79,.88),vec3(.6,.64,.77),evening)+sh*dif*mix(vec3(.48,.42,.34),vec3(.69,.43,.21),evening);
 col*=light;
 float fog=1.-exp(-.00032*d-.00000013*d*d);
 gl_FragColor=vec4(mix(col,vec3(.82,.88,.94),max(fog,smoothstep(2200.,3100.,d))),1.);
}`;
const uniforms={eco:{value:0},time:{value:0},evening:{value:0},sun:{value:new T.Vector3(-.7,1,.62)},depthTex:{value:null},shadowSize:{value:2048}};
let chunks=[],lods=[];
function mesh(p,tag,uv,index,mat=world,normals=null){
 const g=new T.BufferGeometry();
 for(let [name,a,k] of [['position',p,3],['tag',tag,4],['uv',uv,2]])g.setAttribute(name,a instanceof Float32Array?new T.BufferAttribute(a,k):new T.Float32BufferAttribute(a,k));
 if(index)g.setIndex(index);
 if(normals)g.setAttribute('normal',new T.BufferAttribute(normals,3));else g.computeVertexNormals();
 g.computeBoundingSphere();
 let m=new T.Mesh(g,mat);scene.add(m);return m
}
function landscape(){
 function grid(x0,z0,w,h,s,kind,get,skip){
 let p=[],tag=[],uv=[],idx=[];
 for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
 let x=x0+i*s,z=z0+j*s;p.push(x,get(x,z),z);tag.push(kind,0,0,0);uv.push(0,0);
 let a=j*(w+1)+i,b=a+w+1;
 if(j<h&&i<w&&(!skip||!skip(x,z)))idx.push(a,b,a+1,a+1,b,b+1)
 }
 return mesh(p,tag,uv,idx)
 }
 // One low-resolution draw per 400 m sector. Re-index only when a detail patch changes.
 for(let z=0;z<1200;z+=400)for(let x=0;x<1600;x+=400){
 const low=grid(x,z,40,40,10,0,terrainHeight),cells=[];
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){
 let X=x+100*i,Z=z+100*j;
 cells.push({x:X+50,z:Z+50,high:()=>grid(X,Z,50,50,2,0,(u,v)=>{
 if(u%100===0)return terrainHeight(u,v-v%10)*(1-v%10/10)+terrainHeight(u,v-v%10+10)*(v%10)/10;
 if(v%100===0)return terrainHeight(u-u%10,v)*(1-u%10/10)+terrainHeight(u-u%10+10,v)*(u%10)/10;
 return terrainHeight(u,v)})})
 }
 lods.push({low,cells,bits:0})
 }
 let buffer=new Map();
 objects.forEach(({kind,h,n,m,arr},i)=>{
 let key=floor((arr[0]/32-128)/160)+16*floor((arr[2]/32-128)/160);
 if(!buffer.has(key))buffer.set(key,{p:[],tag:[],uv:[]});
 let {p,tag,uv}=buffer.get(key),color=random();
 // Conservative flight clearance from the upper envelope of roof triangles.
 for(let j=0;j<n*9;j+=9){
 const x0=clamp(floor(min(arr[j],arr[j+3],arr[j+6])/64)-64,0,799),x1=clamp(floor(max(arr[j],arr[j+3],arr[j+6])/64)-64,0,799);
 const z0=clamp(floor(min(arr[j+2],arr[j+5],arr[j+8])/64)-64,0,599),z1=clamp(floor(max(arr[j+2],arr[j+5],arr[j+8])/64)-64,0,599);
 const y=max(arr[j+1],arr[j+4],arr[j+7]);
 for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)headroom[z*800+x]=max(headroom[z*800+x],y)
 }
 for(let j=0;j<(n+m)*9;j+=9){
 let wall=j>=n*9,x=arr[j]/32-128,z=arr[j+2]/32-128;
 let dx=(arr[j+3]-arr[j])/32,dz=(arr[j+5]-arr[j+2])/32;
 if(hypot(dx,dz)<.1){dx=(arr[j+6]-arr[j])/32;dz=(arr[j+8]-arr[j+2])/32}
 let l=hypot(dx,dz)||1;dx/=l;dz/=l;
 if(dx<-.01||abs(dx)<.01&&dz<0){dx=-dx;dz=-dz}
 let a=atan2(dz,dx);a=Math.round(a*80)/80;dx=cos(a);dz=sin(a);
 for(let v=j;v<j+9;v+=3){
 let X=arr[v]/32-128,Y=arr[v+1]/100,Z=arr[v+2]/32-128;
 p.push(X,Y,Z);tag.push(wall?2:1,color,h,kind);
 uv.push((X-(kind===3?540.07:x))*dx+(Z-(kind===3?715.4:z))*dz+(kind===3?0:x*dx+z*dz),Y);
 }
 }
 });
 for(let b of buffer.values())chunks.push(mesh(b.p,b.tag,b.uv));
 objects=null;
 let groups=new Map();
 for(let j=0;j<trees.length;j+=3){
 // Crown-derived centre fell on the footpath. Move its visible trunk and collider together.
 let x=trees[j],z=trees[j+1];if(x===263&&z===871)x+=1.65;
 const h=trees[j+2]/100,y=sampling(x,z),w=h*(.27+.16*random()),v=random();
 if(bridgeIndex(x,z)>=0||wet(x,z)||surface[pixel(x,z)]===1||surface[pixel(x,z)]===3)continue;registerTree(x,z);addNearTree(x,y,z,h,w,v);let key=floor(x/260)+8*floor(z/260);
 if(!groups.has(key))groups.set(key,{p:[],tag:[],uv:[],idx:[],origins:[]});
 let {p,tag,uv,idx}=groups.get(key);
 for(let a=0;a<3;a++){
 let dx=cos(a*PI/3+v)*w,dz=sin(a*PI/3+v)*w,s=p.length/3;
 for(let j=0;j<=4;j++)for(let u of [0,1]){
  let t=j*.25;p.push(x+(u*2-1)*dx,y+t*h-.35,z+(u*2-1)*dz);tag.push(5,v,h,0);groups.get(key).origins.push(x,y-.35,z);uv.push(u,t)
 }
 for(let m=s;m<s+8;m+=2)idx.push(m,m+1,m+2,m+1,m+3,m+2)
 }
 }
 for(let b of groups.values()){let stand=mesh(b.p,b.tag,b.uv,b.idx,treeMaterial);stand.geometry.setAttribute("crownBase",new T.Float32BufferAttribute(b.origins,3));stand.renderOrder=2;chunks.push(stand)}
 const skybox=new T.BoxGeometry(8000,8000,8000),t=new Float32Array(24*4);for(let k=0;k<24;k++)t[4*k]=9;
 skybox.setAttribute('tag',new T.BufferAttribute(t,4));let sky=new T.Mesh(skybox,world);sky.position.set(800,0,600);scene.add(sky);sky.name='sky';sky.renderOrder=3;addSpans();
}
function landmarks(){
 let p=[],tag=[],uv=[],idx=[];
 function quad(a,b,c,d,color){
 let i=p.length/3;
 for(let v of [a,b,c,d]){p.push(...v);tag.push(8,...color);uv.push(0,0)}
 idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 const stone=[.76,.74,.69],metal=[.25,.28,.3],white=[.92,.90,.80];
 makeVaults(quad,finishBatch);
 footbridges(quad);
 function finishBatch(x,z,r){const batch=mesh(p,tag,uv,idx);batch.userData={x,z,r};chunks.push(batch);p=[];tag=[];uv=[];idx=[]}
 finishBatch(824,156,150);
 function panel(points,col,id,j,count){
  if(j===floor(count/2))artFields.set(id,{points,j,count});
  const n=p.length/3;
  points.forEach((v,i)=>{p.push(...v);tag.push(10,0,0,0);uv.push((col+(i<2?.014:.986))/8,(i===1||i===2?.993:.007)/4)});
  idx.push(n,n+1,n+2,n,n+2,n+3)
 }
 street(quad,panel);finishBatch(485,614,125);
 function at(z,w,y){const x=along(0,z)+w*edgeScale[0],fade=clamp(min(z-260,450-z)/6);return [x,(1-fade)*(sampling(x,z)+.025)+fade*road(z)+y,z]}
 function strip(z,q,l,r,y,b,c){quad(at(z,l,y),at(q,l,b),at(q,r,b),at(z,r,y),c)}
 for(let z=260;z<450;z+=2){
 let q=z+2;
 strip(z,q,-9.1,9.1,0,0,[.37,.38,.39]);if(z%6===0)strip(z,q,-.07,.07,.025,.025,white);
 for(let f of [-1,1]){
 const arc=bridgeArc;
 strip(z,q,5.45*f,9.1*f,.14,.14,stone);
 quad(at(z,5.45*f,0),at(q,5.45*f,0),at(q,5.45*f,.14),at(z,5.45*f,.14),stone);
 if(z>=274&&z<386){
 quad(at(z,9*f,.14),at(q,9*f,.14),at(q,9*f,arc(q)),at(z,9*f,arc(z)),stone);
 quad(at(z,-9,arc(z)),at(q,-9,arc(q)),at(q,9,arc(q)),at(z,9,arc(z)),[.47,.46,.43]);
 }
 if(z>=268&&z<440&&!streetGate(0,f,z+1)){
 quad(at(z,9*f,.14),at(q,9*f,.14),at(q,9*f,1.31),at(z,9*f,1.31),stone);
 strip(z,q,8.78*f,9.1*f,1.31,1.31,white)
 }
 }
 }
 for(let z of [311,344])for(let f of [-1,1]){
 quad(at(z-1.15,9*f,-4.8),at(z+1.15,9*f,-4.8),at(z+1.15,9*f,-8),at(z-1.15,9*f,-8),stone)
 }
 finishBatch(365,355,175);makeRailway(quad,finishBatch);
 function pole(x,z,y,b,r,col){
 for(let a=0;a<8;a++){
 let v=(j,h)=>[x+cos(j*PI/4)*r,h,z+sin(j*PI/4)*r];quad(v(a,y),v(a,b),v(a+1,b),v(a+1,y),col)
 }}
 // Eleven piers below the roof-only CityGML object.
 for(let [x,z] of stops)pole(x,z,33,41.55,.19,metal);
 // Approximate static transit vehicle, no route information.
 const bx=1039,bz=738,by=sampling(bx,bz);
 const bus=(x,y,z)=>[bx+.924*x+.383*z,by+y,bz-.383*x+.924*z];
 const yellow=[.99,.69,.03],glass=[.115,.179,.208],rubber=[.065,.064,.07];
 for(let side of [-1,1]){
 let z=side*1.23,x=side*5.82;
 for(let [y,h,c] of [[.28,1.05,yellow],[1.05,2.81,glass],[2.81,3.09,metal]]){
 quad(bus(-5.82,y,z),bus(5.82,y,z),bus(5.82,h,z),bus(-5.82,h,z),c);
 quad(bus(x,y,-1.23),bus(x,y,1.23),bus(x,h,1.23),bus(x,h,-1.23),c)
 }
 for(let j=-5;j<6;j+=1.35)quad(bus(j,1.05,z*1.003),bus(j+.08,1.05,z*1.003),bus(j+.08,2.82,z*1.003),bus(j,2.82,z*1.003),rubber);
 for(let a of [-3.8,3.55])for(let j=0;j<16;j++){
 let wh=(t,r)=>bus(a+cos(t*PI/8)*r,.5+sin(t*PI/8)*r,z*1.02);
 quad(wh(j,.54),wh(j+1,.54),wh(j+1,.24),wh(j,.24),rubber);
 quad(wh(j,.24),wh(j+1,.24),wh(j+1,0),wh(j,0),stone)
 }
 }
 quad(bus(-5.82,3.09,-1.23),bus(5.82,3.09,-1.23),bus(5.82,3.09,1.23),bus(-5.82,3.09,1.23),white);
 finishBatch(1034,721,65);
 // Café parasols and terrace furniture along Rathausgasse.
 for(let i=0;i<9;i++){
 let z=584+i*7.7,x=445+(z-565)*.77+(i%4===0?-4:4),y=sampling(x,z);
 if(!valid(x,z)||abs(x-along(0,z))<2.1)continue;decor.push([x,z]);
 pole(x,z,y-.25,y+2.63,.035,metal);pole(x,z,y,y+.74,.06,metal);
 for(let f of [-1,1]){
 let seat=(u,h,v)=>[x+u,y+h,z+f*(.83+v)],wood=i%2?[.46,.22,.13]:[.5,.26,.17];
 for(let a of [-.19,.19])for(let b of [-.19,.19])pole(x+a,z+f*(.83+b),y-.08,y+(b>0?.88:.43),.018,metal);
 quad(seat(-.22,.45,-.2),seat(.22,.45,-.2),seat(.22,.45,.2),seat(-.22,.45,.2),wood);
 for(let h of [.59,.73])quad(seat(-.22,h,.2),seat(.22,h,.2),seat(.22,h+.11,.2),seat(-.22,h+.11,.2),wood)
 }

 for(let k=0;k<12;k++){
 let pt=(a,r,v)=>[x+cos(a*PI/6)*r,y+v,z+sin(a*PI/6)*r];
 quad(pt(k,1.48,2.25),pt(k+1,1.48,2.25),pt(k+1,.05,2.72),pt(k,.05,2.72),i%3?white:[.49,.21,.16]);
 quad(pt(k,1.48,2.25),pt(k+1,1.48,2.25),pt(k+1,1.48,2.12),pt(k,1.48,2.12),i%3?white:[.49,.21,.16]);
 quad(pt(k,.55,.77),pt(k+1,.55,.77),pt(k+1,0,.77),pt(k,0,.77),[.48,.32,.2])
 }
 }
 finishBatch(485,615,72)
}
function bake(){
 const sun=uniforms.sun.value;
 if(!shadow){
 let size=min(renderer.capabilities.maxTextureSize,innerWidth<1000?2048:4096);uniforms.shadowSize.value=size;
 shadow=new T.WebGLRenderTarget(size,size*3/4,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});
 }
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{sun:{value:sun},foliage:uniforms.foliage},vertexShader:`
 attribute vec4 tag;uniform vec3 sun;varying vec3 p;varying vec2 st;varying float k;
 ${treeUV}
 void main(){p=position;st=canopyUV(uv,tag.y);k=tag.x;vec2 q=(position.xz-sun.xz*position.y+vec2(220.,180.))/vec2(2048.,1536.);gl_Position=vec4(2.*q-1.,1.-position.y/64.,1.);}`,
 fragmentShader:`varying vec3 p;varying vec2 st;varying float k;uniform sampler2D foliage;
 void main(){if(abs(k-5.)<.1&&texture2D(foliage,st).a<.48)discard;float y=p.y/128.;gl_FragColor=vec4(floor(y*255.)/255.,fract(y*255.),0.,1.);}`});
 scene.overrideMaterial=mat;let saved=scene.children.map(m=>m.visible);scene.children.forEach(m=>{m.frustumCulled=false;m.visible=!m.userData.nearTree&&!m.userData.grass&&!m.userData.customPhoto&&m.name!=='sky'&&m.geometry.boundingSphere!==null&&m.geometry.boundingSphere.center.x>-180&&m.geometry.boundingSphere.center.x<1780&&m.geometry.boundingSphere.center.z>-160&&m.geometry.boundingSphere.center.z<1360});
 renderer.setRenderTarget(shadow);renderer.setClearColor(0);renderer.render(scene,camera);renderer.setRenderTarget(null);
 scene.children.forEach((m,i)=>{m.frustumCulled=true;m.visible=saved[i]});scene.overrideMaterial=null;mat.dispose();uniforms.depthTex.value=shadow.texture
}
function lod(){
 let eco=$('mode').value==='eco';let d=eco?(P.fly?725:260):(P.fly?980:460);
 regionsLOD(eco);
 for(const plot of herbPlots){
  const bound=plot.geometry.boundingSphere;
  plot.visible=!eco&&hypot(bound.center.x-P.x,bound.center.z-P.z,bound.center.y-P.y)<29+bound.radius
 }
 for(let m of scene.children)if(!m.userData.nearTree&&!m.userData.grass&&m.material!==treeMaterial&&!m.userData.customPhoto)m.material=eco?lightMaterial:world;
 for(const {obj} of photoSlots.values()){
  const center=obj.geometry.boundingSphere.center;
  obj.visible=hypot(P.x-center.x,P.z-center.z)<150;
  obj.material.color.setRGB(1,day?.79:1,day?.60:1)
 }
 for(let m of chunks){let s=m.geometry.boundingSphere;m.visible=hypot(s.center.x-P.x,s.center.z-P.z)<(m.userData.r?min(d,m.userData.r+175):d)+s.radius}
 for(let sector of lods){
 const sphere=sector.low.geometry.boundingSphere;
 sector.low.visible=hypot(sphere.center.x-P.x,sphere.center.z-P.z)<(eco?2250:3200)+sphere.radius;
 let bits=0;
 sector.cells.forEach((l,i)=>{
 let near=hypot(l.x-P.x,l.z-P.z)<(P.fly?(eco&&P.y>115?0:90):113);
 if(near){bits|=1<<i;if(!l.fine)l.fine=l.high()}
 else if(l.fine&&hypot(l.x-P.x,l.z-P.z)>335){scene.remove(l.fine);l.fine.geometry.dispose();l.fine=null}
 if(l.fine)l.fine.visible=near
 });
 if(bits===sector.bits)continue;
 sector.bits=bits;
 const g=sector.low.geometry,attr=g.index,ar=attr.array;let offset=0;
 for(let j=0;j<40;j++)for(let i=0;i<40;i++){
 if(bits&(1<<(floor(i/10)+4*floor(j/10))))continue;
 let a=j*41+i,b=a+41;
 ar[offset++]=a;ar[offset++]=b;ar[offset++]=a+1;ar[offset++]=a+1;ar[offset++]=b;ar[offset++]=b+1;
 }
 attr.needsUpdate=true;g.setDrawRange(0,offset)
 }
 if(eco)for(let m of scene.children)if(m.material===world)m.material=lightMaterial;
}
