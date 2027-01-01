varying vec3 wp,anteil;
varying vec2 st;
varying float orte;
uniform float innen,nacht;
/*LUFT*/
uniform vec4 sicht;
// Mittel einer mit der Höhe abnehmenden Dichte zwischen zwei Höhen.
float mittel(float a,float b,float h){
 a=max(0.,a-35.)/h;b=max(0.,b-35.)/h;float q=b-a;
 return abs(q)>.01?(exp(-a)-exp(-b))/q:exp(-.5*(a+b));
}
void main(){
 wp=position;st=uv;orte=innen>.5&&nacht>0.?ortsAnteil(wp.xz):0.;
 vec3 v=position-cameraPosition;float d=length(v);
 frei=innen>.5?direktesLicht(position):wolkenLicht(position);
 anteil=1.-exp(-d*(sicht.x*mittel(cameraPosition.y,position.y,1200.)*vec3(.76,1.,1.34)+sicht.y*mittel(cameraPosition.y,position.y,8000.)*vec3(.42,1.,2.49)));
 // Erdkrümmung und Strahlenbrechung senken, was fern liegt.
 vec4 c=projectionMatrix*viewMatrix*vec4(position.x,position.y-dot(v.xz,v.xz)/14646000.,position.z,1.);
 // Die Kamera reicht 9,8 km weit. Ab 3,4 km wird die Tiefe logarithmisch gestaffelt, damit 200 km Platz haben und nahe Hügel ferne verdecken.
 if(c.w>3400.)c.z=c.w*(TIEFE_AB+(.9999988-TIEFE_AB)*log(c.w/3400.)/4.31);
 gl_Position=c;
}
