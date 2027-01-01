uniform vec4 nebel;
uniform vec3 dunst,dunstSonne,sonne;
varying float frei;
// Zur tiefen Sonne hin ist die Luft heller und wärmer als gegenüber.
float zurSonne(vec3 v){float a=.5+.5*dot(v.xz,sonne.xz)/max(.0001,length(v.xz)*length(sonne.xz));a*=a;return a*a;}
// Nebel, der mit der Höhe exponentiell abnimmt, entlang des Blicks genau summiert.
float nebelWeg(float y,float d){
 float a=exp(-max(-1.,(cameraPosition.y-nebel.y)/nebel.z)),b=clamp((y-cameraPosition.y)/nebel.z,-30.,30.);
 return min(60.,nebel.x*d*a*(abs(b)>.001?(1.-exp(-b))/b:1.-.5*b));
}
/*FERN*/
vec3 inLuft(vec3 c,vec3 v,float y,float d,float fern){
 vec3 f=vec3(fern),hell=dunst,warm=dunstSonne;
 if(sicht.z>0.){f=luftAnteil(.5*(cameraPosition.y+y),d);hell=fernG;warm=fernS;}
 if(nebel.x>0.)f=1.-(1.-f)*exp(-nebelWeg(y,d));
 return mix(c,mix(hell,warm,zurSonne(v)),f);
}
