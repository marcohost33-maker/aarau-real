attribute vec4 farbe,ort,lage;
attribute vec3 ton;
varying vec3 vc,wp;
uniform vec3 lichtA,lichtS,sun;
uniform float nacht;
/*LUFT*/
void main(){
 vec3 p=position,n=normal;
 if(farbe.w!=0.){
  // Flügel: der äussere Teil läuft dem inneren nach, darum der Knick.
  float w=lage.w*farbe.w*(1.+.5*smoothstep(.2,.5,abs(p.z))),c=cos(w),s=sin(w);
  p.x-=.35*max(0.,abs(p.z)-.2);p.yz=vec2(c*p.y+s*p.z,-s*p.y+c*p.z);n.yz=vec2(c*n.y+s*n.z,-s*n.y+c*n.z);
 }
 // Nicken, Rollen, Gieren.
 float a=cos(lage.y),b=sin(lage.y),c=cos(lage.z),s=sin(lage.z),e=cos(ort.w),f=sin(ort.w);
 p.yz=vec2(c*p.y-s*p.z,s*p.y+c*p.z);n.yz=vec2(c*n.y-s*n.z,s*n.y+c*n.z);
 p.xy=vec2(a*p.x-b*p.y,b*p.x+a*p.y);n.xy=vec2(a*n.x-b*n.y,b*n.x+a*n.y);
 p.xz=vec2(e*p.x-f*p.z,f*p.x+e*p.z);n.xz=vec2(e*n.x-f*n.z,f*n.x+e*n.z);
 wp=ort.xyz+p*lage.x;
 frei=direktesLicht(wp);
 // ton.x < 0 heisst Weibchen: braun gesprenkelt statt grau mit grünem Kopf.
 vec3 grund=ton.x<0.?mix(vec3(.40,.30,.19),farbe.rgb,step(.6,farbe.r)*step(farbe.b,.3)):farbe.rgb*ton;
 float unten=.72+.28*n.y;
 vc=grund*(lichtA*unten+frei*lichtS*max(0.,dot(n,normalize(sun))))+nacht*grund*vec3(.05,.045,.035);
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}
