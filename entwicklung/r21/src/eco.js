const treeUV=`
vec2 canopyUV(vec2 p,float seed){
 float atlas=min(3.,floor(seed*4.));
 return .5*(vec2(mod(atlas,2.),floor(atlas*.5))+clamp(p,.007,.993));
}`;
// Compact static-ground path. Alpha testing remains isolated in the foliage shader.
const simple=`
varying vec3 wp,n;
varying vec4 info;
varying vec2 st;
uniform vec3 plan;uniform vec2 bank;uniform sampler2D rivers;uniform sampler2D roads,coverMap,regional,aerial,hills,facades,depthTex;
uniform vec3 sun;
uniform float evening,time;
void main(){
 vec3 dir=wp-cameraPosition;
 float d=length(dir);
 float k=floor(info.x+.5);
 if(k==10.){
  vec3 rgb=texture2D(facades,st,-.35).rgb;
  gl_FragColor=vec4(rgb*mix(vec3(.96,.965,1.),vec3(1.,.79,.60),evening),1.);return;
 }
 vec2 uv=vec2(wp.x/1600.,1.-wp.z/1200.);
 vec3 c;
 if(k==9.){gl_FragColor=vec4(mix(vec3(.89,.92,.94),vec3(.25,.54,.8),smoothstep(0.,.72,dir.y/d)),1.);return;}
 vec2 rv=(wp.xz+vec2(6280.,5100.))/vec2(16160.,11100.);
 if(k==6.){
 float v=floor(texture2D(regional,rv).r*255.+.5);
 vec2 bankUV=(wp.xz-bank)/512.;
 if(max(abs(bankUV.x-.5),abs(bankUV.y-.5))<.499){
  float water=texture2D(rivers,bankUV).r;
  if(water>=.5)v=4.;else if(v==4.)v=0.;
 }
 c=texture2D(hills,vec2(rv.x,1.-rv.y)).rgb;
 if(v==4.)c=vec3(.18,.4,.41)+.02*sin(wp.x*2.+wp.z*3.-time);
 else{
 vec2 q=(wp.xz-plan.xy)/plan.z;
 float r=max(abs(q.x-.5),abs(q.y-.5));
 if(r<.5){vec4 o=texture2D(roads,q);c=mix(c,o.rgb,o.a*(1.-smoothstep(.37,.5,r)));}
 }
 }
 else if(k==0.){
 float v=floor(texture2D(coverMap,vec2(uv.x,1.-uv.y)).r*255.+.5);
 c=texture2D(aerial,uv).rgb;
 if(v==4.)c=mix(vec3(.12,.36,.33),vec3(.53,.72,.78),.16+.57*(1.-abs(dir.y/d)))+.024*sin(wp.x*1.5+wp.z*4.-time);
 else if(d<55.){
 vec3 paving=texture2D(facades,(vec2(2.,0.)+fract(wp.xz/vec2(2.8,5.6)))*vec2(.125,.25)).rgb;
 if(v==1.)paving=vec3(.35,.36,.38);
 if(v==2.)paving*=vec3(1.,.89,.73);
 if(v==5.||(v==0.&&c.g>c.r+.056))paving=vec3(.32,.42,.19);
 c=mix(paving,c,smoothstep(10.,55.,d));
 }
 }else if(k==1.){
 c=mix(((min(uv.x,uv.y)<0.||max(uv.x,uv.y)>1.)?texture2D(hills,vec2(rv.x,1.-rv.y)).rgb:texture2D(aerial,uv).rgb)*1.1,vec3(.62,.37,.23),.4*smoothstep(.04,.25,1.-abs(n.y)));
 if(abs(info.w-2.)<.1)c=vec3(.76,.81,.87);
 }else if(k==2.){
 float base=wp.y-info.z,style=floor(info.w+.5);
 float row=(style==5.||(style==0.&&info.y<.32))?2.:(base<4.?1.:0.);
 if(style==6.)row=0.;if(style==7.)row=2.;
 vec2 tile=fract(vec2(st.x/(style==5.?4.8:2.72),row==0.?(style==6.?base:base-4.)/3.32:base/(row==1.?4.:3.78)));
 c=texture2D(facades,(vec2(floor(info.y*7.99),3.-row)+.01+.98*tile)*vec2(.125,.25)).rgb;
 if(style==3.||style==4.){c=vec3(.94,.90,.81);
 if(style==3.){vec2 q=vec2(st.x,wp.y-60.5);if(length(q)<3.42)c=length(q)>3.1?vec3(.95,.74,.36):vec3(.14,.17,.19);}
 if(style==4.&&abs(tile.x-.5)<.18&&base>1.7&&base<7.)c=vec3(.24,.28,.33);}
 }else c=info.yzw;
 vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;
 float light=max(0.,dot(N,normalize(sun)));
 if(d<175.&&wp.x>0.&&wp.z>0.&&wp.x<1600.&&wp.z<1200.){
 vec3 p=wp+.25*N;
 vec2 q=(p.xz-sun.xz*p.y+vec2(220.,180.))/vec2(2048.,1536.);
 vec2 m=texture2D(depthTex,q).rg;light*=smoothstep(-.7,.22,p.y-dot(m,vec2(128.,128./255.))+1.19);
 }
 c*=vec3(.74,.79,.87)+light*vec3(.46,.42,.32);
 c*=mix(vec3(1.),vec3(1.1,.95,.81),evening);
 gl_FragColor=vec4(mix(c,vec3(.82,.88,.94),smoothstep(100.,2220.,d)),1.);
}`;
const branches=`
varying vec4 info;
varying vec3 wp;
varying vec2 st;
uniform sampler2D foliage;
${treeUV}
uniform float evening,isMirror,waterLevel,windPower,localTrees;
uniform vec3 sun;
uniform vec4 airPhase;
void main(){
 if(isMirror>.5&&wp.y<waterLevel)discard;
 if(localTrees>.5&&isMirror<.5&&info.w<0.&&fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))) < -info.w)discard;
 vec4 leaf=texture2D(foliage,canopyUV(st,info.y),-.25);if(leaf.a<.36)discard;
 vec3 c=leaf.rgb*mix(vec3(.9,1.,.89),vec3(1.26,1.13,.98),fract(info.y*4.))*mix(vec3(1.),vec3(1.07,.91,.76),evening);
 vec3 ray=normalize(wp-cameraPosition);
 vec2 disk=vec2(st.x-.5,st.y-.59)*2.;
 float depth=sqrt(max(.0,1.-dot(disk,disk)));
 vec3 across=normalize(vec3(-ray.z,.001,ray.x));
 vec3 crown=normalize(across*disk.x+vec3(.0,disk.y,.0)-ray*depth);
 float facing=max(.0,dot(crown,normalize(sun)));
 float backs=pow(max(.0,dot(normalize(sun),ray)),3.);
 float flutter=sin(dot(st,vec2(29.,18.))+info.y*9.+airPhase.z)*.036*windPower;
 float leaves=smoothstep(.19,.37,st.y);
 vec3 tint=mix(vec3(.86,1.01,.92),vec3(1.09,.97,.78),info.y);
 c*=mix(vec3(.92),tint*(.68+.36*facing+.18*st.y+flutter),leaves);
 c+=vec3(.15,.16,.045)*backs*leaves*(1.-.55*depth);
 if(info.w>.5){
  c*=.72+.42*smoothstep(.18,.88,st.y);
  c=mix(c,vec3(.35,.40,.17),.11*info.y);
 }
 gl_FragColor=vec4(mix(c,vec3(.82,.88,.94),smoothstep(90.,2050.,length(wp-cameraPosition))),1.);
}`;
let lightMaterial,treeMaterial;
