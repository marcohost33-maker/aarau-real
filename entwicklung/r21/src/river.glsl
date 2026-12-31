uniform vec4 wavePhase;
uniform vec2 shortPhase;
uniform float windPower,clarity,pixelAngle;
// Exact unpolarized Fresnel at the air/water interface.
float waterF(float ci){
 const float eta=1.333;
 float ct=sqrt(1.-(1.-ci*ci)/(eta*eta));
 float s=(ci-eta*ct)/(ci+eta*ct),p=(eta*ci-ct)/(eta*ci+ct);
 return .5*(s*s+p*p);
}
// Long and short waves share world coordinates. Advect two noise layers
// in staggered cycles so variable speed cannot stretch them indefinitely.
uniform sampler2D hydro,reflected;
uniform mat4 mirrorProject;
uniform float mirrorOn,waterLevel,waveAmount,flowClock;
uniform vec2 breeze;
float turbulence(vec2 p,vec2 speed){
 float t=fract(flowClock*.25),v=fract(t+.5);
 float w=.5-.5*cos(6.283185*t);
 return mix(noise(p-speed*4.*v+17.),noise(p-speed*4.*t),w);
}
vec3 riverLight(vec3 point,vec3 look,float meters,float shadowing,bool city){
 vec2 x=point.xz;
 vec4 f=city?texture2D(hydro,x/vec2(1600.,1200.)):vec4(.39,.48,0.,1.);
 float angle=(f.r-.5)*2.5;
 vec2 dir=vec2(cos(angle),sin(angle));
 float reach=smoothstep(.01,.36,f.g);
 vec2 velocity=dir*(.43+.63*reach);
 float closeUp=1.-smoothstep(38.,178.,meters);
 float glancing=abs(look.y);
 float resolved=closeUp*smoothstep(.008,.15,glancing);
 float wake=f.b;
 vec2 wind=normalize(breeze+vec2(.0001,0.));

 // Each wave has a fixed vector and an integrated phase. Wind changes
 // the weights of crossing short waves without rotating the whole field.
 float footprint=meters*pixelAngle/max(.035,glancing);
 float micro=1.-smoothstep(.052,.17,footprint);
 float medium=1.-smoothstep(.17,.5,footprint);
 float fine=resolved*medium;
 // Do not sample detail once the pixel spans several wavelengths.
 float rough=1.-smoothstep(.25,.9,footprint);
 float q=.5,r=.5;
 if(rough>0.){
  vec2 freq=vec2(1.35,2.45);
  q=mix(.5,turbulence(x*freq,velocity*freq),rough);
  r=mix(.5,turbulence(x*3.8+vec2(13.2,2.),velocity*3.8),rough);
 }
 vec2 slope=vec2(0.);
 if(footprint<2.8){
 slope=vec2(.026,-.01149)*cos(dot(x,vec2(1.9,-.84))-wavePhase.x)
           +vec2(.019,.01737)*cos(dot(x,vec2(3.14,2.87))-wavePhase.y);
 slope*=1.-smoothstep(.8,2.8,footprint);
 }
 float riffle=.25+.75*windPower;
 if(fine>0.){
 float across=abs(dot(wind,vec2(.923,-.385)));
 float wt=.22+.78*across*across;
 vec2 broad=vec2(.035,-.0146)*wt*cos(dot(x,vec2(9.1,-3.8))-wavePhase.z+q*1.6)
           +vec2(.0146,.035)*(1.22-wt)*cos(dot(x,vec2(3.8,9.1))-wavePhase.w+r*1.6);
 slope+=fine*((q-.5)*vec2(.094,.155)+(r-.5)*vec2(-.083,.10)+broad*riffle);
 }
 if(micro>0.){
 vec2 capillary=vec2(.028,.00947)*cos(dot(x,vec2(20.1,6.8))-shortPhase.x+q*3.)
                +vec2(-.0089,.028)*cos(dot(x,vec2(-7.5,23.6))-shortPhase.y+r*3.);
 slope+=micro*riffle*capillary;
 }
 slope*=waveAmount*(.77+.38*reach+.86*wake);
 vec3 N=normalize(vec3(slope.x,1.,slope.y));
 vec3 R=reflect(look,N);
 float incidence=clamp(dot(-look,N),0.,1.);
 float fresnel=waterF(incidence);
 vec3 reflectedColor=vec3(0.);
 float weight=0.;
 if(mirrorOn>0.&&city){
  vec4 clip=mirrorProject*vec4(x.x,waterLevel,x.y,1.);
  vec2 uv=clip.xy/max(.001,clip.w)*.5+.5;
  uv+=vec2(dot(slope,vec2(look.z,-look.x)),dot(slope,look.xz))*
      vec2(.18,.47)*smoothstep(.02,1.7,meters);
  float mask=smoothstep(.0,.055,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
  weight=mask*mirrorOn*smoothstep(.01,.35,clip.w);
  reflectedColor=texture2D(reflected,clamp(uv,.001,.999)).rgb;
 }
 if(weight<1.)reflectedColor=mix(sky(R),reflectedColor,weight);
 // Distance to the bank is an optical depth proxy, never bathymetry.
 float depth=.16+3.45*smoothstep(.0,.46,f.g);
 float path=depth*(1.+inversesqrt(1.-(1.-incidence*incidence)/1.776889));
 vec3 transmission=exp(-vec3(.28,.137,.103)*(2.95-1.94*clarity)*path);
 vec3 deep=mix(vec3(.046,.246,.247),vec3(.055,.345,.342),q*.64+.32*f.a);
 float stones=.5;
 if(micro>0.)stones=mix(.5,noise(x*7.7+2.3*slope),micro);
 vec3 bed=vec3(.36,.43,.331)*(.71+.37*stones+.18*r);
 float peak=max(0.,1.-abs(q+r-1.)*4.5);
 float caustic=peak*peak*peak;
 bed+=micro*shadowing*caustic*vec3(.18,.19,.132);
 vec3 body=mix(deep,bed,transmission);
 body*=.60+.4*shadowing;
 vec3 sunRay=normalize(sun);
 float spec=max(dot(sunRay,R),0.);
 vec3 glow=mix(vec3(1.,.965,.83),vec3(1.,.63,.29),evening);
 vec3 result=mix(body,reflectedColor,fresnel);
 result+=shadowing*glow*(.20*pow(spec,46.)+1.38*pow(spec,480.));
 float flakes=smoothstep(.64,.86,.45*q+.55*r);
 float white=flakes*min(.66,.65*wake+.18*(1.-smoothstep(.0,.058,f.g)))*fine*waveAmount;
 return mix(result,vec3(.82,.91,.88),white);
}
