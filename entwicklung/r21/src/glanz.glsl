// Rauheit aus nicht aufgelösten Wellen, nach NIGIN Wasserwelt 5.15.1 (eigenes Projekt). s2 ist die Varianz der Neigung.
// Raue Flächen spiegeln bei flachem Blick weniger. Bei s2=0 bleibt das genaue waterF.
float rauhF(float c,float s2){
 float g=sqrt(s2),u=1.-min(max(c,0.),1.);
 float rauh=.02037+.97963*pow(u,5.*exp(-2.69*g))/(1.+22.7*pow(g,1.5));
 return min(1.,waterF(1.-u)*rauh/(.02037+.97963*pow(u,5.)));
}
// Beckmann-Verteilung der Wellenflächen um die mittlere Neigung.
float glanzD(float nh,float s2){
 float q=min(max(nh*nh,.01),1.);
 return exp((q-1.)/(2.*q*s2))/(6.283185*s2*q*q);
}
// Sonnenanteil je Blickrichtung. Die Grenze hält einzelne Bildpunkte vom Flimmern ab.
float sonnenGlanz(float nh,float nv,float vh,float s2){
 float f=.02037+.97963*pow(1.-min(max(vh,0.),1.),5.);
 return min(4.,glanzD(nh,s2)*f/max(.12,4.*nv));
}
// Raues Wasser zieht Spiegelbilder in die Länge, kaum in die Breite: fünf Abfragen entlang der Blickrichtung, leicht verkleinert.
vec3 spiegelung(vec2 uv,float streuung){
#if __VERSION__>=300
 float stufe=log2(max(1.,.5*streuung*float(textureSize(reflected,0).y)));
 #define SPIEGEL(p) textureLod(reflected,clamp(p,.001,.999),stufe).rgb
#else
 #define SPIEGEL(p) texture2D(reflected,clamp(p,.001,.999)).rgb
#endif
 vec2 a=vec2(0.,.8*streuung);
 return SPIEGEL(uv)*.332+(SPIEGEL(uv+a)+SPIEGEL(uv-a))*.2415+(SPIEGEL(uv+2.*a)+SPIEGEL(uv-2.*a))*.0925;
}
