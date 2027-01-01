uniform vec4 sicht;
uniform vec3 fernG,fernS;
float streu(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float korn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(streu(i),streu(i+vec2(1.,0.)),f.x),mix(streu(i+vec2(0.,1.)),streu(i+1.),f.x),f.y);}
float lampen(vec2 p,float zelle){vec2 i=floor(p/zelle),o=fract(p/zelle)-.2-.6*vec2(streu(i+.5),streu(i+7.3));return step(.3,streu(i))*(.7+streu(i+3.1))*smoothstep(.19,.05,length(o));}
// Lichter der Orte in der Ferne: nahe einzelne Lampen, weiter weg Gruppen, zuletzt ein Schimmer. Jede Stufe endet, bevor sie feiner als ein Bildpunkt wird, sonst flimmerte es.
float ortsLicht(vec2 p,float anteil,float flach){
 if(anteil<.01)return 0.;
 float a=smoothstep(.002,.0045,20.*flach),b=smoothstep(.002,.0045,75.*flach),c=smoothstep(.001,.004,260.*flach),l=.25;
 if(c>0.&&b<1.){float n=korn(p/260.);l=mix(l,.1+n*n*.7,c);}
 if(b>0.&&a<1.)l=mix(l,l*.35+1.5*lampen(p,75.),b);
 if(a>0.)l=mix(l,.06+1.6*lampen(p,20.),a);
 return anteil*l;
}
// Anteil der Luft vor dem Gegenstand nach Koschmieder, je Farbe. Dunst nimmt mit 1,2 km Höhe auf ein Drittel ab, reine Luft mit 8 km.
vec3 luftAnteil(float oben,float d){
 return 1.-exp(-d*(sicht.x*exp(-max(0.,oben-35.)/1200.)*vec3(.76,1.,1.34)+sicht.y*exp(-max(0.,oben-35.)/8000.)*vec3(.42,1.,2.49)));
}
