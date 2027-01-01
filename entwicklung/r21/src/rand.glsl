uniform sampler2D randKarte;
uniform vec3 randOrt;
// Stärkste Klasse, zweite Klasse und Anteil der stärksten, aus vier Zellen gemischt. Ausserhalb des Fensters gilt die Zelle allein.
vec3 bodenKlassen(vec2 p,float zelle){
 vec2 g=(p-randOrt.xy)*2.-.5,i=floor(g),f=g-i;
 if(randOrt.z<.5||min(i.x,i.y)<0.||max(i.x,i.y)>382.)return vec3(zelle,zelle,1.);
 vec4 m=texture2D(randKarte,(floor(g+.5)+.5)/384.);
 if(m.a<.5){float r=floor(m.r*255.+.5);return vec3(r,r,1.);}
 vec4 u=vec4(0.);vec2 v=vec2(0.);
 for(int k=0;k<4;k++){
  vec2 o=k==0?vec2(0.):k==1?vec2(1.,0.):k==2?vec2(0.,1.):vec2(1.);
  vec3 s=texture2D(randKarte,(i+o+.5)/384.).rgb;
  float w=(o.x>.5?f.x:1.-f.x)*(o.y>.5?f.y:1.-f.y),a=floor(s.x*255.+.5),b=floor(s.y*255.+.5);
  u+=w*(s.z*vec4(equal(vec4(a),vec4(0.,1.,2.,3.)))+(1.-s.z)*vec4(equal(vec4(b),vec4(0.,1.,2.,3.))));
  v+=w*(s.z*vec2(equal(vec2(a),vec2(4.,5.)))+(1.-s.z)*vec2(equal(vec2(b),vec2(4.,5.))));
 }
 vec2 e=vec2(0.,-1.),z=vec2(0.,0.);
 for(int k=0;k<6;k++){
  float w=k<4?(k==0?u.x:k==1?u.y:k==2?u.z:u.w):(k==4?v.x:v.y);
  if(w>e.y){z=e;e=vec2(float(k),w);}else if(w>z.y)z=vec2(float(k),w);
 }
 if(z.y<=0.)return vec3(e.x,e.x,1.);
 return vec3(e.x,z.x,e.y/(e.y+z.y));
}
