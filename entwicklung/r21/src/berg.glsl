#ifdef VERTEX_TEXTURES
uniform float bergAn;
uniform sampler2D bergKarte;
float bergHoehe(vec2 i){vec2 s=texture2D(bergKarte,(i+.5)/vec2(404.,278.)).rg;return dot(floor(s*255.+.5),vec2(256.,1.))*.025-300.;}
// Liegt der Punkt im Schatten eines Hügels? Die Karte nennt je Ort die Höhe, ab der die Sonne scheint.
float bergLicht(vec3 p){
 if(bergAn<.5)return 1.;
 vec2 g=clamp((p.xz+vec2(6280.,5100.))/40.,vec2(0.),vec2(402.99,276.99)),i=floor(g),f=g-i;
 float h=mix(mix(bergHoehe(i),bergHoehe(i+vec2(1.,0.)),f.x),mix(bergHoehe(i+vec2(0.,1.)),bergHoehe(i+1.),f.x),f.y);
 return smoothstep(-6.,0.,p.y-h);
}
// Dritter Kanal: wie dicht hier Häuser stehen, für die Lichter der Orte bei Nacht.
float ortsAnteil(vec2 p){return texture2D(bergKarte,(floor((p+vec2(6280.,5100.))/40.+.5)+.5)/vec2(404.,278.)).b;}
#else
float ortsAnteil(vec2 p){return 0.;}
float bergLicht(vec3 p){return 1.;}
#endif
