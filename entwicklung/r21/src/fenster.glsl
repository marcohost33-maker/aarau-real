// Welche Fenster leuchten, ist Zufall je Zimmer, nicht Beobachtung. Der Anteil folgt der Uhrzeit.
vec3 fensterLicht(vec3 bild,vec2 zelle,float reihe,float haus){
 vec2 f=fract(zelle),n=floor(zelle)+floor(haus*997.)*vec2(7.,13.);
 vec2 innen=reihe==1.?smoothstep(vec2(.10,.15),vec2(.13,.19),f)*(1.-smoothstep(vec2(.86,.79),vec2(.89,.82),f))
                     :smoothstep(vec2(.27,.29),vec2(.30,.32),f)*(1.-smoothstep(vec2(.69,.80),vec2(.72,.84),f));
 if(reihe==2.)innen=vec2(1.);
 float glas=innen.x*innen.y*(1.-smoothstep(.34,.52,max(bild.r,bild.g)));
 float an=step(hash(n+3.7),reihe==1.?min(.85,1.7*wach):reihe==2.?.55*wach:wach);
 float art=hash(n+41.3);
 vec3 farbe=mix(vec3(1.,.66,.33),vec3(.95,.88,.74),reihe==2.?.6+.4*art:art*art);
 return farbe*glas*an*(.42+.45*hash(n+17.9))*(.75+.5*f.y)*nacht;
}
