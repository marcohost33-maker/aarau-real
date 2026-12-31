// Local, repeatable branch geometry. No additional collision shape or tree positions.
const nearTrees=[],treeBatches=new Map(),woodGrid=new Map(),activeTrees=[];
const woodKey=(i,j)=>i+65536*j;
let twigMap;
function addNearTree(x,y,z,h,w,seed){
 const k=floor(x/24)+128*floor(z/24);
 if(!treeBatches.has(k))treeBatches.set(k,[]);
 treeBatches.get(k).push([x,y-.35,z,h,w,seed])
}
function makeTwigs(){
 let state=34679;
 const rand=()=>((state=Math.imul(1664525,state)+1013904223|0)>>>0)/4294967296;
 return canvasTexture(512,512,c=>{
  const clumps=[];
  for(let i=0;i<85;i++){
   const a=i*2.39996,r=190*sqrt((i+.3)/85)*(.81+.19*rand()),x=256+r*cos(a),y=251+r*sin(a);
   const value=.53+.36*rand()+.20*(1-y/512);
   c.strokeStyle='#524b32';c.lineWidth=1+2*rand();c.beginPath();c.moveTo(256,366);c.quadraticCurveTo(244,y+79,x,y);c.stroke();
   clumps.push([x,y,value,a])
  }
  for(let [x,y,v,a]of clumps)for(let j=0;j<77;j++){
   const q=rand()*2*PI,r=52*sqrt(rand()),u=x+cos(q)*r,t=y+sin(q)*r;
   const k=v*(.56+.56*rand())*(1-.17*r/52);
   c.fillStyle='rgb('+floor(k*122)+','+floor(k*158)+','+floor(k*69)+')';
   c.beginPath();c.ellipse(u,t,4+rand()*7,2+rand()*3,q+.45*a,0,2*PI);c.fill()
  }
 })
}
const localVertex=`
attribute vec4 origin;
attribute vec2 form;
attribute vec2 detail;
varying vec2 st;
varying vec3 shadeColor;
varying float timber,weight;
uniform vec3 sun;
uniform float evening;
/*BREEZE*/
void main(){
 float h=origin.w,seed=form.y;
 vec3 foot=origin.xyz;
 float range=distance(foot,cameraPosition);
 weight=1.-smoothstep(14.,27.,range);
 if(range>=27.0){gl_Position=vec4(2.,2.,2.,1.);return;}
 float a=seed*6.2831853;
 mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
 float radius=clamp(h*.0125,.066,.33);
 float width=form.x*(seed>.5&&seed<.75?.76:1.);
 vec3 p=vec3(0.,h*position.y,0.);
 p.xz=turn*(position.xz*width+normal.xz*detail.x*radius);
 vec3 point=bendPlant(foot+p,position.y,h,seed,false);
 timber=detail.y;
 st=uv;
 vec3 l=normalize(sun);
 float light=max(0.,dot(l,normalize(vec3((turn*normal.xz).x,normal.y,(turn*normal.xz).y))));
 if(timber<.5){
  float ripple=sin(dot(p.xz,vec2(2.4,-1.7))+airPhase.z+seed*8.);
  point.xz+=windPower*uv.y*uv.y*.042*ripple*breeze;
  float back=pow(max(0.,dot(normalize(point-cameraPosition),l)),3.);
  float sh=.58+.38*light+.2*position.y+.025*ripple*windPower;
  shadeColor=mix(vec3(.79,1.,.77),vec3(1.04,.96,.78),seed)*sh+vec3(.17,.14,.023)*back;
 }else{
  shadeColor=vec3(.375,.293,.205)*(.51+.61*light)*(.83+.17*seed);
 }
 shadeColor*=mix(vec3(1.),vec3(1.07,.90,.75),evening);
 gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}`;
function finishNearTrees(){
 const P=[],N=[],UV=[],D=[],I=[];
 const put=(x,y,z,nx,ny,nz,s,t,r,type)=>{P.push(x,y,z);N.push(nx,ny,nz);UV.push(s,t);D.push(r,type)};
 // A tapering trunk and whorls with an elbow, sharing their attachments with the leaf fans.
 function limb(p,q,r,R,n){
  const first=P.length/3;
  for(let j=0;j<=n;j++){
   const a=j*PI*2/n,c=cos(a),s=sin(a);
   for(const [v,w]of [[p,r],[q,R]])put(...v,c,0,s,j/n,v[1],w,1);
   const i=first+j*2;
   if(j)I.push(i-2,i-1,i,i,i-1,i+1)
  }
 }
 limb([0,-.021,0],[0,.12,0],1.39,1,10);
 limb([0,.12,0],[0,.42,0],1,.78,10);
 limb([0,.42,0],[0,.84,0],.78,.12,8);
 for(let k=0;k<16;k++){
  const a=k*2.399963,c=cos(a),s=sin(a),t=(k+.5)/16;
  const z=.418+.44*t,r=.57*sqrt(1-t*t)*(.90+.1*sin(k*8.4));
  const tip=[c*r,z,s*r],mid=[r*.49*c,z-.097,r*.49*s];
  limb([0,z-.17,0],mid,.42,.23,5);limb(mid,tip,.23,.06,4);
  for(let f=0;f<3;f++){
   const ang=a+f*PI/3,b=P.length/3;
   for(const [u,v]of [[0,0],[1,0],[0,1],[1,1]]){
    const side=(u-.5)*.83,lean=(v-.5)*(.21+.18*f);
    put(tip[0]+side*cos(ang)+lean*sin(ang),z+(v-.5)*.34,tip[2]+side*sin(ang)-lean*cos(ang),c,.18+.64*v,s,u,v,0,0)
   }
   I.push(b,b+1,b+2,b+2,b+1,b+3)
  }
 }
 twigMap=makeTwigs();uniforms.twigMap={value:twigMap};uniforms.localTrees={value:1};
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms,vertexShader:localVertex,fragmentShader:`
 varying vec2 st;
 varying vec3 shadeColor;
 varying float timber,weight;
 uniform sampler2D twigMap;
 void main(){
  vec3 c=shadeColor;
  if(timber<.5){
   vec4 leaf=texture2D(twigMap,st,-.18);
   if(leaf.a<.33+.68*(1.-weight))discard;
   c*=leaf.rgb*(.88+.16*st.y);
  }else{
   float grain=sin(6.283185*(st.x*29.+.31*sin(st.y*77.+st.x*12.)));
   c*=.91+.12*grain+.09*sin(6.283185*st.x*11.+st.y*9.);
  }
  if(weight<.999&&fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))>=weight)discard;
  gl_FragColor=vec4(c,1.);
 }`});
 const attrs={position:new T.Float32BufferAttribute(P,3),normal:new T.Float32BufferAttribute(N,3),uv:new T.Float32BufferAttribute(UV,2),detail:new T.Float32BufferAttribute(D,2)};
 const index=new T.Uint16BufferAttribute(I,1);
 for(const rows of treeBatches.values()){
  const g=new T.InstancedBufferGeometry(),box=new T.Box3(),rootBox=new T.Box3(),origins=[],forms=[];
  for(const [x,y,z,h,w,seed]of rows){
   origins.push(x,y,z,h);forms.push(w,seed);
   rootBox.expandByPoint(new T.Vector3(x,y,z));
   const r=w*1.42+h*.07+1;
   box.expandByPoint(new T.Vector3(x-r,y-1,z-r));box.expandByPoint(new T.Vector3(x+r,y+h*1.08,z+r))
  }
  for(const [key,attr]of Object.entries(attrs))g.setAttribute(key,attr);
  g.setAttribute('origin',new T.InstancedBufferAttribute(new Float32Array(origins),4));
  g.setAttribute('form',new T.InstancedBufferAttribute(new Float32Array(forms),2));
  g.setIndex(index);g.instanceCount=rows.length;g.boundingSphere=box.getBoundingSphere(new T.Sphere());
  const m=new T.Mesh(g,mat);m.userData.nearTree=true;m.userData.roots=rootBox;
  // Expand each root box by the existing 29 m visibility distance once.
  // The exact 3D box test still decides which groups reach the renderer.
  for(let i=floor((rootBox.min.x-29)/32);i<=floor((rootBox.max.x+29)/32);i++)
  for(let j=floor((rootBox.min.z-29)/32);j<=floor((rootBox.max.z+29)/32);j++)
   storeBin(woodGrid,woodKey(i,j),m);
  m.visible=false;m.renderOrder=2;scene.add(m);nearTrees.push(m)
 }
 treeBatches.clear()
}
function localTreeLOD(eco){
 const enabled=!eco&&$('closeTrees').checked;
 uniforms.localTrees.value=enabled?1:0;
 for(const mesh of activeTrees)mesh.visible=false;
 activeTrees.length=0;
 if(!enabled)return;
 const p=camera.position,group=woodGrid.get(woodKey(floor(p.x/32),floor(p.z/32)));
 if(group)for(const mesh of group)if(mesh.userData.roots.distanceToPoint(p)<29){
  mesh.visible=true;activeTrees.push(mesh)
 }
}
$('closeTrees').onchange=()=>{changed=true;climate.lastMirror=null};
