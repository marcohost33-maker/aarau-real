uniform vec4 wolken,nebel;
uniform vec2 wolkenRand;
varying float frei;
// Dieselben Zufallszahlen wie am Himmel. Der Schatten am Boden gehört darum zur Wolke, die man sieht.
float wHash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float wNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wHash(i),wHash(i+vec2(1,0)),f.x),mix(wHash(i+vec2(0,1)),wHash(i+1.),f.x),f.y);}
/*BERG*/
// Anteil des Sonnenlichts nach Wolke, Nebel und Hügel. Je Eckpunkt genügt: Die kleinste Wolkenform misst 250 m, das Gelände ist alle 2 bis 50 m unterteilt.
float wolkenLicht(vec3 p){
 float w=1.;
 if(wolken.w>0.){
  vec2 q=p.xz*wolken.z+wolken.xy;
  w-=wolken.w*smoothstep(wolkenRand.x,wolkenRand.y,wNoise(q)*.56+wNoise(q*2.8)*.29+.075);
 }
 if(nebel.x>0.)w*=exp(-nebel.x*nebel.z*nebel.w*exp(-max(-1.,(p.y-nebel.y)/nebel.z)));
 return w;
}
float direktesLicht(vec3 p){return wolkenLicht(p)*bergLicht(p);}
