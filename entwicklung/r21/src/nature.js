// One continuous phase per mode. Slider changes alter velocity, never elapsed time.
const climate={wind:.58,waves:.61,angle:-22*Math.PI/180,drift:0,phase:[0,0,0,0],draws:0,lastMirror:null};
const mirrorCamera=new T.PerspectiveCamera(),mirrorPoint=new T.Vector3();
let riverTarget=null;
Object.assign(uniforms,{
 hydro:{value:null},reflected:{value:null},mirrorOn:{value:0},waterLevel:{value:14.58},
 mirrorProject:{value:new T.Matrix4()},isMirror:{value:0},breeze:{value:new T.Vector2(.929,-.37)},
 windPower:{value:.58},waveAmount:{value:.88},flowClock:{value:0},airPhase:{value:new T.Vector4()}
});
async function loadHydro(){
 const packet=binaryBytes(HYDRO_DATA);
 const a=new Uint8Array(await new Response(new Blob([packet]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 if(a.byteLength!==800*600*4)throw Error('Strömungskarte unvollständig');
 const tex=new T.DataTexture(a,800,600,T.RGBAFormat);
 tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 uniforms.hydro.value=tex
}
$('airStop').checked=motionPref.matches;
for(const id of ['airPower','airAngle','clearWater','ripple','airStop','mirrorWater']){
 $(id).oninput=()=>{changed=true;climate.lastMirror=null};
}
// Parameters describe a visual reference column, not a measured Aare cross-section.
const spectrum=[[1.9,-.84],[3.14,2.87],[9.1,-3.8],[3.8,9.1],[20.1,6.8],[-7.5,23.6]];
const angular=spectrum.map(([x,z])=>{
 const k=hypot(x,z);
 return sqrt((9.81*k+.072/998*k*k*k)*Math.tanh(2.4*k))
});
const gustAxes=[[.093,.043],[-.045,.123],[.34,-.12],[-.22,.56]];
const wrapPhase=p=>p-2*PI*floor(p/(2*PI));
Object.assign(climate,{clarity:.55,windTravel:[0,0,0,0],sea:[0,0,0,0,0,0]});
Object.assign(uniforms,{
 windTravel:{value:new T.Vector4()},wavePhase:{value:new T.Vector4()},shortPhase:{value:new T.Vector2()},
 clarity:{value:.55},pixelAngle:{value:.002}
});
function stepNature(dt){
 const c=climate,rate=$('airStop').checked?0:dt;
 const k=-Math.expm1(-rate*3),target=+$('airPower').value*.01;
 const diff=+$('airAngle').value*PI/180-c.angle;
 const turn=atan2(sin(diff),cos(diff));
 // Time integral of an exponential ramp. Integrate direction in world
 // space via Simpson quadrature to avoid frame-rate-dependent phase jumps.
 const integral=target*rate+(c.wind-target)*k/3;
 if(rate>0){
  let ux=0,uz=0;
  for(let n=0;n<3;n++){
   const q=-Math.expm1(-1.5*n*rate),a=c.angle+turn*q;
   const step=rate*(n===1?4:1)/6*(4+6*(c.wind+(target-c.wind)*q));
   ux+=cos(a)*step;uz+=sin(a)*step
  }
  for(let j=0;j<4;j++){
   const f=gustAxes[j];
   c.windTravel[j]=wrapPhase(c.windTravel[j]+f[0]*ux+f[1]*uz);
   c.phase[j]=wrapPhase(c.phase[j]+rate*[1.06,.54,2.02,3.6][j]+integral*[.33,.28,.71,.86][j])
  }
  for(let j=0;j<6;j++)c.sea[j]=wrapPhase(c.sea[j]+rate*angular[j]);
  c.wind+=(target-c.wind)*k;
  c.waves+=(+$('ripple').value*.01-c.waves)*k;
  c.clarity+=(+$('clearWater').value*.01-c.clarity)*k;
  c.angle+=turn*k;c.drift=(c.drift+rate)%4;
 }
 uniforms.airPhase.value.fromArray(c.phase);uniforms.windTravel.value.fromArray(c.windTravel);
 uniforms.wavePhase.value.fromArray(c.sea);uniforms.shortPhase.value.fromArray(c.sea,4);
 uniforms.breeze.value.set(cos(c.angle),sin(c.angle));
 uniforms.windPower.value=c.wind;uniforms.clarity.value=c.clarity;
 uniforms.waveAmount.value=.14+1.22*c.waves;
 uniforms.flowClock.value=c.drift;uniforms.time.value=clock+=rate
}
function renderWater(eco){
 const U=uniforms,p=camera.position;
 U.pixelAngle.value=2*Math.tan(camera.fov*PI/360)/max(1,renderer.domElement.height);
 U.mirrorOn.value=0;
 if(eco||!$('mirrorWater').checked||p.x< -130||p.x>1290||p.z< -160||p.z>670||p.y>76)return;
 const level=14.43+.00091*max(0,550-p.x),strength=ease((p.y-level)/.96)*ease((76-p.y)/32)
     *ease((670-p.z)/170)*ease((1290-p.x)/155)*ease((p.x+130)/140)*ease((p.z+160)/170);
 if(strength<=0)return;
 const sharp=$('mode').value==='max',size=sharp?768:quality<.8?288:448;
 const oldView=climate.lastMirror,age=clock-climate.mirrorTime;
 // In automatic mode only, retain the exact old projection with its texture.
 // Never mix an old render target with new projection coordinates.
 const dx=oldView?p.x-oldView.x:0,dz=oldView?p.z-oldView.z:0;
 const dy=oldView?p.y-oldView.y:0;
 const angle=oldView?1-abs(camera.quaternion.dot(oldView.q)):0;
 const moving=dx!==0||dz!==0||dy!==0||angle>1e-12;
 const refresh=!oldView||oldView.day!==day||oldView.fov!==camera.fov||
  oldView.aspect!==camera.aspect||oldView.size!==size||age<0||
  (moving?(sharp||$('airStop').checked||age>=1/24||dx*dx+dz*dz>.125**2||abs(dy)>.02||angle>.0000125):
   age>(sharp?.09:.22));
 if(!riverTarget||riverTarget.width!==size){
  riverTarget?.dispose();riverTarget=new T.WebGLRenderTarget(size,Math.round(size*.62),{depthBuffer:true,stencilBuffer:false});
  climate.lastMirror=null
 }
 if(!climate.lastMirror||refresh){
  const cam=mirrorCamera;
  cam.copy(camera);cam.position.y=2*level-p.y;
  camera.getWorldDirection(mirrorPoint);mirrorPoint.y*=-1;mirrorPoint.add(cam.position);
  cam.up.set(0,-1,0);cam.lookAt(mirrorPoint);cam.updateMatrixWorld(true);
  U.mirrorProject.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  U.waterLevel.value=level;U.isMirror.value=1;U.reflected.value=null;
  const before=renderer.getRenderTarget();
  try{
   for(const m of activeTrees){m.userData.restoreTree=m.visible;m.visible=false}
   for(const m of herbPlots){m.userData.restoreGrass=m.visible;m.visible=false}
   renderer.setRenderTarget(riverTarget);renderer.render(scene,cam);
   climate.mirrorCalls=renderer.info.render.calls;climate.mirrorTris=renderer.info.render.triangles;climate.draws++;climate.mirrorTime=clock;
   const snapshot=oldView||{q:new T.Quaternion()};
   snapshot.q.copy(camera.quaternion);snapshot.x=p.x;snapshot.y=p.y;snapshot.z=p.z;
   snapshot.day=day;snapshot.fov=camera.fov;snapshot.aspect=camera.aspect;snapshot.size=size;
   climate.lastMirror=snapshot
  }finally{
   for(const m of activeTrees)m.visible=m.userData.restoreTree;
   for(const m of herbPlots)m.visible=m.userData.restoreGrass;
   renderer.setRenderTarget(before);U.isMirror.value=0
  }
 }
 U.reflected.value=riverTarget.texture;U.mirrorOn.value=strength
}
// One indexed fan shared by every patch. Its blades have independent
// tangents, heights and attachment points, with no transparency test.
const herbPlots=[];
const bladeVertex=`
attribute vec4 root;
attribute vec2 variation;
varying vec3 herbColor;
uniform vec3 sun;
uniform float evening;
/*BREEZE*/
void main(){
 float a=root.w*6.2831853;
 mat2 rotation=mat2(cos(a),sin(a),-sin(a),cos(a));
 float range=length(root.xyz-cameraPosition);
 float fade=1.-smoothstep(13.+4.*root.w,25.+4.*root.w,range);
 vec3 p=root.xyz;
 p.xz+=rotation*position.xz*fade;
 float h=variation.x*position.y*fade;
 p.y+=h;
 p=bendPlant(p,uv.y,variation.x*uv.x*fade,root.w,true);
 float lit=clamp(.42+.27*root.w+.17*variation.y+.22*uv.x,0.,1.);
 vec3 c=mix(vec3(.112,.192,.071),vec3(.547,.627,.263),lit);
 vec2 facet=rotation*vec2(normal.x,normal.z);
 float light=.79+.22*abs(dot(facet,normalize(sun.xz)));
 float back=pow(max(dot(normalize(p-cameraPosition),normalize(sun)),0.),3.);
 c*=light*(.59+.56*uv.y+.26*back);
 herbColor=c*mix(vec3(1.),vec3(1.09,.88,.66),evening);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
function seedMeadows(){
 const material=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:bladeVertex,
  fragmentShader:'varying vec3 herbColor;void main(){gl_FragColor=vec4(herbColor,1.);}'});
 const pos=[],uv=[],index=[],norm=[];
 for(let k=0;k<8;k++){
  const a=k*2.39996323,t=a+.89*sin(7.1*k),r=.018+.067*sqrt(k/8),w=.009+.005*(.5+.5*sin(15*k));
  const h=.56+.43*(.5+.5*cos(5.73*k)),lean=.06+.16*k/8;
  const add=(f,sign)=>{
   const radius=r+lean*f*f;
   pos.push(cos(a)*radius+sign*w*cos(t),h*f,sin(a)*radius+sign*w*sin(t));
   uv.push(h,f);norm.push(-sin(t),0,cos(t))
  };
  add(0,-1);add(0,1);add(.52,-.65);add(.52,.65);add(1,0);
  const j=k*5;index.push(j,j+1,j+2,j+1,j+3,j+2,j+2,j+3,j+4)
 }
 const common=[new T.Float32BufferAttribute(pos,3),new T.Float32BufferAttribute(uv,2),new T.Float32BufferAttribute(norm,3)];
 const topology=new T.Uint16BufferAttribute(index,1);
 let state=2907;
 const rand=()=>((state=Math.imul(1664525,state)+1013904223|0)>>>0)/4294967296;
 const batches=new Map();
 const free=(x,z)=>surface[pixel(x,z)]===5&&bridgeIndex(x,z)<0&&!solid(x,z);
 for(let j=0;j<135000;j++){
  const x=rand()*1500+36,z=rand()*680+5;
  if(!free(x,z))continue;
  for(let n=0;n<7;n++){
   const X=x+rand()*2.6-1.3,Z=z+rand()*2.6-1.3;
   if(!free(X,Z))continue;
   const height=.245+.355*rand(),angle=rand(),tone=rand(),jitter=rand();
   if(!free(X-.08,Z)||!free(X+.08,Z)||!free(X,Z-.08)||!free(X,Z+.08))continue;
   const k=floor(X/15)+128*floor(Z/15);
   if(!batches.has(k))batches.set(k,{roots:[],vars:[],box:new T.Box3()});
   const {roots,vars,box}=batches.get(k);
   const y=terrainHeight(X,Z)-.055;
   roots.push(X,y,Z,angle);vars.push(height*(.86+.22*jitter),tone);
   box.expandByPoint(new T.Vector3(X,y,Z))
  }
 }
 for(const {roots,vars,box} of batches.values()){
  const g=new T.InstancedBufferGeometry();
  g.setAttribute('position',common[0]);g.setAttribute('uv',common[1]);g.setAttribute('normal',common[2]);g.setIndex(topology);
  g.setAttribute('root',new T.InstancedBufferAttribute(new Float32Array(roots),4));
  g.setAttribute('variation',new T.InstancedBufferAttribute(new Float32Array(vars),2));
  g.instanceCount=roots.length/4;
  g.boundingSphere=box.getBoundingSphere(new T.Sphere());g.boundingSphere.radius+=1;
  const m=new T.Mesh(g,material);m.userData.grass=true;herbPlots.push(m);m.visible=false;scene.add(m)
 }
}
$('goRiver').onclick=()=>{
 if(flat)return;
 modal();visit(0);
 Object.assign(P,{name:'Aare',x:183,y:16.55,z:357,yaw:1.37,pitch:-.095,fly:true,fast:false});
 sync()
};
const natureViews={
 goCrown:['Baumkrone',469,246,-2.034,.66],
 goGrove:['Unter den Bäumen',880,101,-.983,.76],
 goBank:['Aareufer',469,246,3.78,-.13],
 goMeadow:['Aarewiese',879,99,2.35,-.115],
 goArch:['Im Brückenbogen',328,327.5,1.57,-.095],
 goWake:['Hinter der Brücke',430,330,4.74,-.11]
};
for(const [id,[name,x,z,yaw,pitch]] of Object.entries(natureViews)){
 $(id).onclick=()=>{
  if(flat)return;
  modal();visit(0);
  const y=id==='goCrown'?terrainHeight(x,z)+5:id==='goWake'||id==='goArch'?16.75:terrainHeight(x,z)+1.42;
  Object.assign(P,{name,x,y,z,yaw,pitch,fly:true,fast:false});sync()
 }
}
for(const [id,preset]of Object.entries({stillAir:[0,-22,12],riverAir:[58,-22,61],gustAir:[92,25,84]})){
 $(id).onclick=()=>{
  ['airPower','airAngle','ripple'].forEach((name,i)=>$(name).value=preset[i]);
  $('airStop').checked=false;climate.lastMirror=null;changed=true;
  $('airNote').textContent=$(id).textContent+' · Wind '+preset[0]+' % · Wellen '+preset[2]+' %'
 }
}
