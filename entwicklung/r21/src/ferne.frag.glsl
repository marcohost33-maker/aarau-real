varying vec3 wp,anteil;
varying vec2 st;
varying float orte;
uniform float innen,nacht,wach,schnee;
uniform vec3 quelle,lichtA,lichtS,lichtHoch,himmelZ,sonnenFarbe;
uniform sampler2D hills,fernFarbe,fernForm;
/*DUNST*/
void main(){
 vec3 v=wp-cameraPosition;float d=length(v);v/=d;
 vec3 col,schein=vec3(0.);
 if(innen>.5){
  if(length(wp.xz-cameraPosition.xz)<3150.)discard;
  col=texture2D(hills,st).rgb*(lichtA+.68*frei*lichtS);
  schein=nacht*wach*ortsLicht(wp.xz,orte,-v.y/d)*vec3(.95,.66,.36);
 }else{
  vec3 form=texture2D(fernForm,st).rgb;
  col=texture2D(fernFarbe,st).rgb;
  // Das Satellitenbild hat am Modellrand 25 bis 50 m je Bildpunkt. Nahe davor gibt Rauschen dem Wald und den Feldern etwas Korn.
  if(d<8000.)col*=1.+(1.-smoothstep(2500.,8000.,d))*(.34*korn(wp.xz/13.)+.26*korn(wp.xz/37.)-.30);
  vec3 N=vec3(form.r*2.-1.,0.,form.g*2.-1.);N.y=sqrt(max(.04,1.-dot(N.xz,N.xz)));
  if(form.b>.8){
   // Seen spiegeln flach gesehen den Himmel über dem Horizont.
   float s=pow(1.-clamp(-v.y,0.,1.),5.);
   col=mix(col*(lichtA+.5*frei*lichtS),mix(fernG,fernS,zurSonne(v)),.05+.75*s);
  }else{
   // Die Schneegrenze steigt und fällt mit dem Datum. Steile Wände bleiben dunkel.
   float weiss=smoothstep(-180.,260.,wp.y+350.-schnee+500.*(N.y-.85))*smoothstep(.42,.72,N.y);
   col=mix(col,vec3(.90,.93,.97),weiss);
   float dif=clamp(.68+1.15*(dot(N,quelle)-quelle.y),0.,1.45);
   col*=lichtA+frei*dif*mix(lichtS,lichtHoch,smoothstep(250.,2600.,wp.y));
   schein=nacht*wach*ortsLicht(wp.xz,min(1.,form.b*1.7),-v.y/d)*vec3(.95,.66,.36);
  }
 }
 vec3 f=anteil;
 if(nebel.x>0.)f=1.-(1.-f)*exp(-nebelWeg(wp.y,d));
 // Gipfel ragen über den Horizont. Dort hat die Luft davor die Farbe, die der Himmel in dieser Höhe zeigt, sonst stünde ein heller Streifen vor dem Blau.
 vec3 luft=mix(fernG,fernS,zurSonne(v));
 if(v.y>0.){float h=min(v.y*1.45,1.);h*=h/(h+.06*(1.-smoothstep(.12,.45,sonne.y))+.00001);luft=mix(luft,himmelZ,pow(h,.6));}
 luft+=sonnenFarbe*.36*pow(max(0.,dot(v,sonne)),16.);
 gl_FragColor=vec4(mix(col+schein,luft,f),1.);
}
