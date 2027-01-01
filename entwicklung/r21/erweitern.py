"""Unsere Erweiterung R21.3 über dem gelieferten Modell R21: Ferne, Sicht, Sonne, Mond, Hügelschatten, Himmel, Nebel, Wolkenschatten, Nacht, Wasserglanz, glatte Bodenränder, Vögel, Sprung und Gehtempo.

Das Modell selbst bleibt unverändert und wird weiterhin bytegleich nachgebaut. Jede Ersetzung muss genau einmal greifen.
Auf dem festen Taglicht ohne Wolkenschatten und mit Sicht 0 zeichnet die Erweiterung Stadt und Pflanzen wie R21 (tests/lichttest.mjs vergleicht die Bilder).
"""
import base64
import re
from pathlib import Path

SRC = Path(__file__).resolve().parent / 'src'


def text(name):
    """Quelltext. Schattierer ohne Kommentare: WebGL 1 nimmt nach Norm nur ASCII an, und die Erklärungen gehören nicht in die Auslieferung."""
    s = (SRC / name).read_text(encoding='utf-8')
    if name.endswith('.glsl'):
        s = re.sub(r'^ *//.*\n', '', s, flags=re.M)
        assert s.isascii(), name
    return s


LUFT, DUNST, NACHT = text('luft.glsl').replace('/*BERG*/\n', text('berg.glsl')), text('dunst.glsl').replace('/*FERN*/\n', text('fern.glsl')), text('nacht.glsl')
ENDE = '\npopulateBends()\n'
BEDIENUNG = '''<section class="choice"><b>Licht und Wetter</b>
<label>Licht<select id="lichtArt"><option value="tag">Tag</option><option value="abend">Abend</option><option value="uhr">Nach Uhrzeit</option></select></label>
<div id="zeitwahl" hidden><label>Datum<input id="tagwahl" type="date" min="2000-01-01" max="2099-12-31"></label>
<label><span>Uhrzeit <b id="uhrText"></b></span><input id="uhrzeit" type="range" min="0" max="1439" step="1" value="940" aria-label="Uhrzeit"></label>
<label>Ablauf<select id="ablauf"><option value="0">Steht</option><option value="1">Echtzeit</option><option value="120">Zeitraffer</option></select></label></div>
<div class="windSet"><button type="button" id="jetzt">Licht von jetzt</button></div>
<small id="lichtInfo" role="status"></small>
<label>Wolken<input id="bewoelkung" type="range" min="0" max="100" value="50"></label>
<label>Nebel über der Aare<input id="nebelDichte" type="range" min="0" max="100" value="0"></label>
<label><span>Sicht <b id="sichtText"></b></span><input id="sichtweite" type="range" min="0" max="150" step="5" value="60" aria-label="Sichtweite in Kilometern"></label>
<label>Vögel<input id="voegel" type="checkbox" checked></label>
<small>Sonnenstand gerechnet für Aarau. Farben, Wolken, Nebel, beleuchtete Fenster und Vögel sind Darstellung, keine Beobachtung. Mondstand, Mondphase und Schatten der Hügel sind gerechnet. Die Ferne stammt aus Satellitendaten, die Schneegrenze folgt grob der Jahreszeit.</small></section>
'''


# Die Farben der Beläge nah an der Kamera, Zeichen für Zeichen aus R21. In R21.2 stehen sie in einer Funktion, weil am Rand zwei gebraucht werden.
ALTBELAG = ''' if(cover==1.)paving=vec3(.365,.373,.38)*(.88+.22*noise(wp.xz*22.)+.06*noise(wp.xz));
 else if(cover==2.)paving=vec3(.67,.6,.5)*(.82+.33*noise(wp.xz*28.));
 else if(cover==3.)paving=vec3(.99,.97,.955)*stone;
 else if(cover==5.)paving=mix(vec3(.132,.208,.071),vec3(.47,.54,.22),.36*noise(wp.xz*.54)+.2*noise(wp.xz*3.)+.23*noise(wp.xz*18.)+.21*noise(wp.xz*63.));
'''
BELAG = 'vec3 belag(float cover,vec3 stone,float plant){\n vec3 paving=mix(stone*.89,vec3(.36,.46,.22)*(.85+noise(wp.xz*6.)*.32),plant);\n' + ALTBELAG + ' return paving;\n}\n'


def erweitere(ersetze):
    n = 0

    def e(alt, neu):
        nonlocal n
        ersetze(alt, neu)
        n += 1

    e((SRC / 'glanz.glsl').read_text(encoding='utf-8'), text('glanz.glsl'))
    # --- Welt ---
    e('varying vec3 wp,n;\nvarying vec2 st;\nuniform float time;\n', 'varying vec3 wp,n;\nvarying vec2 st;\nvarying float orte;\nuniform float time,nacht;\nuniform vec4 sicht;\n' + LUFT)
    e(" gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);\n}`;\nconst fragment=`", " frei=tag.x==9.?1.:direktesLicht(wp);orte=nacht>0.&&sicht.z>0.&&(tag.x==0.||tag.x==6.)?ortsAnteil(wp.xz):0.;\n gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);\n if(tag.x==9.)gl_Position.z=gl_Position.w*.9999999;\n}`;\nconst fragment=`")
    e('uniform float eco,time,evening,shadowSize;\n', 'uniform float eco,time,shadowSize,bezug;\nvarying float orte;\nfloat scheibe=1.;\n' + NACHT + DUNST)
    e(''' float h=max(.0,v.y),s=max(0.,dot(v,normalize(sun)));
 vec3 low=mix(vec3(.88,.92,.95),vec3(1.,.77,.55),evening);
 vec3 c=mix(low,vec3(.24,.52,.78),pow(min(h*1.45,1.),.6));
 vec2 uv=v.xz/(h+.07)*2.+vec2(.0018,-.0007)*time;
''', ''' float h=max(.0,v.y),s=max(0.,dot(v,sonne));
 vec3 low=mix(himmelG,himmelS,zurSonne(v));
 // Die Wurzel setzt am Horizont steil an. Bei tiefer Sonne stand dort eine Kante quer durch den Himmel, darum beginnt der Verlauf dann flach.
 float hoehe=min(h*1.45,1.);hoehe*=hoehe/(hoehe+.06*(1.-smoothstep(.12,.45,sonne.y))+.00001);
 vec3 c=mix(low,himmelZ,pow(hoehe,.6));
 vec2 uv=v.xz/(h+.07)*2.+wolkenWeg+cameraPosition.xz*wolken.z;
''')
    e(''' c=mix(c,vec3(1.,.98,.95),smoothstep(.48,.8,cl)*.77*smoothstep(.0,.26,h));
 return c+vec3(1.,.84,.55)*(.36*pow(s,16.)+.9*pow(s,480.));
}
uniform float isMirror;''', ''' float decke=smoothstep(wolkenRand.x,wolkenRand.y,cl)*.77*smoothstep(.0,.26,h);
 if(sterne>0.){
  vec3 q=v*210.,z=floor(q);float a=hash(z.xy+z.z*37.1);
  c+=step(.9975,a)*sterne*smoothstep(.02,.2,h)*(.35+.65*hash(z.yz+7.))*smoothstep(.42,.1,length(fract(q)-.5))*vec3(.85,.9,1.);
 }
 // Wolken vor der Sonne leuchten am dünnen Rand und decken die Scheibe ab.
 c=mix(c,wolkenFarbe,decke);
 // Mond in wahrer Grösse. Die Sichel folgt aus der Richtung zur Sonne.
 if(mond.w>0.&&scheibe>0.){
  float m=dot(v,mond.xyz);
  if(m>.9995){
   vec3 o=(v-mond.xyz*m)/.00452;float r2=dot(o,o);
   if(r2<1.2){vec3 mn=o-mond.xyz*sqrt(max(0.,1.-r2));
    c+=mond.w*(1.-decke)*smoothstep(1.2,.85,r2)*(.02+smoothstep(-.03,.12,dot(mn,sonne)))*(.80+.30*noise(mn.xy*2.3+mn.z*1.7+4.))*vec3(.96,.94,.87);}
  }
 }
 return c+sonnenFarbe*(.36*pow(s,16.)+.9*scheibe*pow(s,480.))*(1.-.9*decke);
}
''' + text('fenster.glsl') + 'uniform float isMirror;')
    e(" if(eco>.5)return mix(vec3(.87,.91,.94),vec3(.34,.55,.75),smoothstep(.0,.75,v.y));\n",
      " if(eco>.5)return mix(himmelG*vec3(.9886,.9891,.9895),himmelZ*vec3(1.4167,1.0577,.9615),smoothstep(.0,.75,v.y));\n")
    e('vec2 q=(p.xz-sun.xz*p.y+vec2(220.,180.))/vec2(2048.,1536.);\n if(min', 'vec2 q=(p.xz-sun.xz*(p.y-bezug)+vec2(220.,180.))/vec2(2048.,1536.);\n if(min')
    e("  gl_FragColor=vec4(rgb*mix(vec3(.96,.965,1.),vec3(1.,.79,.60),evening),1.);return;\n }\n if(k==9.){gl_FragColor=vec4(eco>.5?mix(vec3(.84,.91,.98),vec3(.25,.53,.81),smoothstep(.0,.75,V.y)):sky(V),1.);return;}",
      "  gl_FragColor=vec4(rgb*(vec3(.96,.965,1.)*gesamt+nacht*vec3(.42,.34,.24)),1.);return;\n }\n"
      " if(k==9.){vec3 oben=eco>.5?mix(himmelG*vec3(.9545,.9891,1.0316),himmelZ*vec3(1.0417,1.0192,1.0385),smoothstep(.0,.75,V.y)):sky(V);\n"
      "  if(nebel.x>0.)oben=mix(oben,mix(dunst,dunstSonne,zurSonne(V)),1.-exp(-nebel.x*nebel.z*exp(-max(-1.,(cameraPosition.y-nebel.y)/nebel.z))/max(.015,V.y)));\n"
      "  gl_FragColor=vec4(oben,1.);return;}")
    e(" float cover=0.;\n", " sh*=frei;float cover=0.,lampe=0.;vec3 fenster=vec3(0.),boden=vec3(0.,0.,1.);\n")
    # --- Bodenränder: zwei Beläge je Bildpunkt, gemischt nach der geglätteten Karte ---
    e("if(k==0.){cover=floor(texture2D(coverMap,vec2(uv.x,1.-uv.y)).r*255.+.5);if(cover==4.)k=7.;}",
      "if(k==0.){boden=bodenKlassen(wp.xz,floor(texture2D(coverMap,vec2(uv.x,1.-uv.y)).r*255.+.5));cover=boden.x;if(cover==4.)k=7.;}")
    e("void main(){\n vec3 V=wp-cameraPosition;float d=length(V); V=normalize(V);\n", text('rand.glsl') + text('deckung.glsl') + BELAG + "void main(){\n vec3 V=wp-cameraPosition;float d=length(V); V=normalize(V);\n")
    e("plant=0.;vec3 paving=mix(stone*.89,vec3(.36,.46,.22)*(.85+noise(wp.xz*6.)*.32),plant);\n" + ALTBELAG,
      "plant=0.;vec3 paving=belag(cover,stone,plant);\n"
      " if(boden.y!=cover&&boden.y!=4.){float deck=deckung(boden,wp.xz,d,abs(V.y));if(deck<1.)paving=mix(belag(boden.y,stone,plant),paving,deck);}\n")
    e("  float v=floor(texture2D(coverMap,vec2(uv.x,1.-uv.y)).r*255.+.5);\n c=texture2D(aerial,uv).rgb;\n"[1:],
      " vec3 boden=bodenKlassen(wp.xz,floor(texture2D(coverMap,vec2(uv.x,1.-uv.y)).r*255.+.5));float v=boden.x;\n c=texture2D(aerial,uv).rgb;\n")
    e("col=mix(col,roadColor,overlay.a*(1.-smoothstep(.37,.5,r)));", "col=mix(col,roadColor,overlay.a*(1.-smoothstep(.37,.5,r)));lampe=.55*overlay.a*(1.-smoothstep(.37,.5,r));")
    e(" col=texture2D(aerial,uv).rgb;\n float near=", " col=texture2D(aerial,uv).rgb;\n lampe=cover==1.||cover==3.?.75:cover==5.?.12:.5;\n float near=")
    e(" col=texture2D(facades,a,-.62).rgb;\n", " col=texture2D(facades,a,-.62).rgb;\n if(nacht>0.){if(old!=3.&&old!=4.)fenster=fensterLicht(col,tile,row,info.y);lampe=.8*exp(-max(0.,base)*.3);}\n")
    e(" gl_FragColor=vec4(mix(col*mix(vec3(1.),vec3(1.03,.91,.82),evening),vec3(.82,.88,.94),mist),1.);return;", " gl_FragColor=vec4(inLuft(col,V,wp.y,d,mist),1.);return;")
    e(" vec3 light=mix(vec3(.73,.79,.88),vec3(.6,.64,.77),evening)+sh*dif*mix(vec3(.48,.42,.34),vec3(.69,.43,.21),evening);\n col*=light;\n",
      " vec3 light=lichtA+sh*dif*lichtS;\n"
      " if(nacht>0.)light+=nacht*lampe*(.7+.3*noise(wp.xz*.07))*vec3(.78,.60,.40);\n col=col*light+fenster;\n"
      " if(orte>0.&&d>700.)col+=smoothstep(700.,1100.,d)*nacht*wach*ortsLicht(wp.xz,orte,-V.y/d)*vec3(.95,.66,.36);\n")
    e(" gl_FragColor=vec4(mix(col,vec3(.82,.88,.94),max(fog,smoothstep(2200.,3100.,d))),1.);", " gl_FragColor=vec4(inLuft(col,V,wp.y,d,max(fog,smoothstep(2200.,3100.,d))),1.);")
    e(" }else{col=info.yzw;\n if(eco<.5)", " }else{col=info.yzw;lampe=.45;\n if(eco<.5)")
    # --- Schattenkarte: Bei tiefer Sonne zählt die Höhe ab 30 statt ab 0, sonst fiele der Schatten über den Kartenrand. ---
    e(" const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{sun:{value:sun},foliage:uniforms.foliage},vertexShader:`\n attribute vec4 tag;uniform vec3 sun;",
      " const mat=schattenMaterial||=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{sun:{value:sun},bezug:uniforms.bezug,foliage:uniforms.foliage},vertexShader:`\n attribute vec4 tag;uniform vec3 sun;uniform float bezug;")
    e("vec2 q=(position.xz-sun.xz*position.y+vec2(220.,180.))", "vec2 q=(position.xz-sun.xz*(position.y-bezug)+vec2(220.,180.))")
    e("scene.overrideMaterial=null;mat.dispose();uniforms.depthTex", "scene.overrideMaterial=null;uniforms.depthTex")
    e("function bake(){\n", "let schattenMaterial=null;\nfunction bake(){\n")
    e("obj.material.color.setRGB(1,day?.79:1,day?.60:1)", "obj.material.color.copy(new T.Color(...uniforms.gesamt.value.toArray().map(x=>min(1,x+.4*uniforms.nacht.value))))")
    # --- Sparsam ---
    e("uniform sampler2D roads,coverMap,regional,aerial,hills,facades,depthTex;\nuniform vec3 sun;\nuniform float evening,time;\n",
      "uniform sampler2D roads,coverMap,regional,aerial,hills,facades,depthTex;\nuniform vec3 sun,lichtA,lichtS,gesamt,himmelG,himmelZ;\nuniform float time,nacht,bezug;\n" + DUNST + text('rand.glsl'))
    e("  gl_FragColor=vec4(rgb*mix(vec3(.96,.965,1.),vec3(1.,.79,.60),evening),1.);return;\n }\n vec2 uv", "  gl_FragColor=vec4(rgb*(vec3(.96,.965,1.)*gesamt+nacht*vec3(.42,.34,.24)),1.);return;\n }\n vec2 uv")
    e("gl_FragColor=vec4(mix(vec3(.89,.92,.94),vec3(.25,.54,.8),smoothstep(0.,.72,dir.y/d)),1.);return;", "gl_FragColor=vec4(mix(himmelG*vec3(1.0114,1.,.9895),himmelZ*vec3(1.0417,1.0385,1.0256),smoothstep(0.,.72,dir.y/d)),1.);return;")
    e("vec2 q=(p.xz-sun.xz*p.y+vec2(220.,180.))/vec2(2048.,1536.);\n vec2 m", "vec2 q=(p.xz-sun.xz*(p.y-bezug)+vec2(220.,180.))/vec2(2048.,1536.);\n vec2 m")
    e(" c*=vec3(.74,.79,.87)+light*vec3(.46,.42,.32);\n c*=mix(vec3(1.),vec3(1.1,.95,.81),evening);\n gl_FragColor=vec4(mix(c,vec3(.82,.88,.94),smoothstep(100.,2220.,d)),1.);",
      " c*=lichtA*vec3(1.0137,1.,.9886)+light*frei*lichtS*vec3(.9583,1.,.9412)+nacht*vec3(.13,.105,.075);\n gl_FragColor=vec4(inLuft(c,dir/d,wp.y,d,smoothstep(100.,2220.,d)),1.);")
    # --- Bäume in der Ferne ---
    e("uniform float evening,isMirror,waterLevel,windPower,localTrees;\n", "uniform float isMirror,waterLevel,windPower,localTrees;\nuniform vec3 tonA,tonS;\n" + DUNST)
    e("*mix(vec3(1.),vec3(1.07,.91,.76),evening);\n vec3 ray=normalize(wp-cameraPosition);", ";\n float blatt=smoothstep(.0,.03,leaf.g-leaf.r);if(gefallen(st,fract(info.y*7.3),blatt))discard;\n c=herbstLaub(c,fract(info.y*7.3),blatt);\n vec3 ray=normalize(wp-cameraPosition);")
    e(" gl_FragColor=vec4(mix(c,vec3(.82,.88,.94),smoothstep(90.,2050.,length(wp-cameraPosition))),1.);", " c*=tonA+tonS*frei;\n float fern=length(wp-cameraPosition);\n gl_FragColor=vec4(inLuft(c,ray,wp.y,fern,smoothstep(90.,2050.,fern)),1.);")
    e("varying vec2 st;\nuniform sampler2D foliage;\n${treeUV}\n", "varying vec2 st;\nuniform sampler2D foliage;\n${treeUV}\n${HERBST}\n")
    e("const branches=`", "const HERBST=`" + text('herbst.glsl') + "`;\nconst branches=`")
    # --- Bäume und Gras in der Nähe ---
    e("varying float timber,weight;\nuniform vec3 sun;\nuniform float evening;\n", "varying float timber,weight,saat;\nvarying vec3 ort;\nuniform vec3 sun,tonA,tonS;\n" + LUFT)
    e(" float h=origin.w,seed=form.y;\n", " float h=origin.w,seed=form.y;saat=seed;frei=1.;ort=origin.xyz;\n")
    e(" shadeColor*=mix(vec3(1.),vec3(1.07,.90,.75),evening);\n", " frei=direktesLicht(point);ort=point;shadeColor*=tonA+tonS*frei;\n")
    e(" varying float timber,weight;\n uniform sampler2D twigMap;\n", " varying float timber,weight,saat;varying vec3 ort;\n uniform sampler2D twigMap;\n" + DUNST + "${HERBST}\n")
    e("   c*=leaf.rgb*(.88+.16*st.y);\n", "   if(gefallen(st,fract(saat*7.3),1.))discard;\n   c*=herbstLaub(leaf.rgb,fract(saat*7.3),1.)*(.88+.16*st.y);\n")
    e("  gl_FragColor=vec4(c,1.);\n }`});\n const attrs", "  if(nebel.x>0.){vec3 v=ort-cameraPosition;float d=length(v);c=inLuft(c,v/d,ort.y,d,0.);}\n  gl_FragColor=vec4(c,1.);\n }`});\n const attrs")
    e("varying vec3 herbColor;\nuniform vec3 sun;\nuniform float evening;\n", "varying vec3 herbColor;\nuniform vec3 sun,tonA,tonS,dunst;\n" + LUFT)
    e(" herbColor=c*mix(vec3(1.),vec3(1.09,.88,.66),evening);\n", " frei=direktesLicht(p);herbColor=c*(tonA+tonS*frei);\n if(nebel.x>0.)herbColor=mix(dunst,herbColor,exp(-nebel.x*range*exp(-max(-1.,(p.y-nebel.y)/nebel.z))));\n")
    # --- Wasser: Licht, Schein und Spiegelung ---
    e(" body*=.60+.4*shadowing;\n", " body*=(.60+.4*shadowing)*gesamt;\n")
    e(" vec3 glow=mix(vec3(1.,.965,.83),vec3(1.,.63,.29),evening);\n", " vec3 glow=glanzFarbe;\n")
    e(" return mix(result,vec3(.82,.91,.88),white);", " return mix(result,vec3(.82,.91,.88)*gesamt,white);")
    e(" float streu=sqrt(rest);\n vec3 sunRay=normalize(sun);\n", " float streu=sqrt(rest);\n vec3 sunRay=quelle;\n")
    # Lichtlinien am Grund: R21 zeichnet eine einzelne Höhenlinie des Rauschens, im Bild lange Würmer. Zwei gegeneinander verzerrte Kämme geben ein Netz, das reisst und schliesst wie unter echten Wellen.
    e(" float peak=max(0.,1.-abs(q+r-1.)*4.5);\n float caustic=peak*peak*peak;\n bed+=micro*shadowing*caustic*vec3(.18,.19,.132);\n",
      " if(micro>0.&&shadowing>.05&&transmission.g>.06){\n  vec2 w=x*1.9+1.7*vec2(q,r)+6.*slope;\n"
      "  float a=1.-abs(2.*noise(w+vec2(.23,-.17)*time)-1.),b=1.-abs(2.*noise(w.yx*1.37+vec2(4.1,-.9)-vec2(.19,.21)*time)-1.),netz=max(a*a*b,b*b*a*.9);\n"
      "  netz*=netz;netz*=netz;bed+=micro*shadowing*netz*glanzFarbe*vec3(.34,.35,.27);\n }\n")
    # Abseits der Spiegelrichtung ist der Glanz kleiner als ein Farbschritt. Dort entfällt die Rechnung.
    e(" result+=shadowing*glow*(.5*sonnenGlanz(dot(N,H),incidence,dot(H,sunRay),rest+.0005)\n  +.7*sonnenGlanz(dot(N,H),incidence,dot(H,sunRay),rest+rippen+.004));\n",
      " float nh=dot(N,H);\n if(shadowing>.01&&1.-nh*nh<24.*(rest+rippen+.004)*nh*nh){\n  float vh=dot(H,sunRay);\n"
      "  result+=shadowing*glow*(.5*sonnenGlanz(nh,incidence,vh,rest+.0005)+.7*sonnenGlanz(nh,incidence,vh,rest+rippen+.004));\n }\n")
    # Die Sonnenscheibe des Himmels steckt schon im Glanz.
    e(" if(weight<1.)reflectedColor=mix(sky(R),reflectedColor,weight);\n", " if(weight<1.){scheibe=0.;reflectedColor=mix(sky(R),reflectedColor,weight);scheibe=1.;}\n")
    e("  col=riverLight(wp,V,d,1.,false);\n", "  col=riverLight(wp,V,d,frei,false);\n")
    # --- Ablauf ---
    e(" const refresh=!oldView||oldView.day!==day||", " const refresh=!oldView||oldView.day!==licht.nr||")
    e("   snapshot.day=day;", "   snapshot.day=licht.nr;")
    e("roadOrigin.day===day&&", "roadOrigin.day===licht.nr&&")
    e(" roadOrigin={x,z,w,day};", " roadOrigin={x,z,w,day:licht.nr};licht.plan=licht.staerke;")
    e("c.fillStyle='rgba(14,24,36,.36)'", "c.fillStyle='rgba(14,24,36,'+(.36*min(1,licht.staerke)).toFixed(3)+')'")
    e("c.fillStyle='rgba(14,29,37,.31)'", "c.fillStyle='rgba(14,29,37,'+(.31*min(1,licht.staerke)).toFixed(3)+')'")
    e(" changed=true;day=1-day;uniforms.evening.value=day;uniforms.sun.value.set(day?-1.44:-.7,1,day?.41:.62);bake();$('sun').classList.toggle('on',!!day);$('sun').setAttribute('aria-pressed',!!day);toast(day?'Abendlicht':'Tageslicht')\n",
      " waehleLicht(licht.art==='abend'?'tag':'abend');toast(day?'Abendlicht':'Tageslicht')\n")
    e(" landscape();landmarks();seedMeadows();finishNearTrees();resize();bake();", " landscape();landmarks();seedMeadows();finishNearTrees();setzeLeben();setzeLicht();resize();bake();")
    e("placeCamera(eco);uniforms.eco.value=eco?1:0;lod();localTreeLOD(eco)", "backeSchatten();randSchritt(1);placeCamera(eco);uniforms.eco.value=eco?1:0;lod();localTreeLOD(eco)")
    e(" uniforms.hydro.value=tex\n", " uniforms.hydro.value=tex;strom=a\n")
    e(" stepNature(min(.1,ms/1000));placeCamera(eco);\n", " stepLicht(min(.1,ms/1000));stepNature(min(.1,ms/1000));randSchritt(min(.1,ms/1000));placeCamera(eco);stepLeben(min(.1,ms/1000));\n")
    e("let state=[P.x,P.z,P.y,P.yaw,P.pitch,bob,flat,day].join('|');", "let state=[P.x,P.z,P.y,P.yaw,P.pitch,bob,flat,day,gang.hop,gang.feder,licht.ablauf].join('|');")
    e("uniforms[key].value.needsUpdate=true;\n bake();", "if(uniforms[key].value)uniforms[key].value.needsUpdate=true;\n bake();")
    e("for(const key of ['rivers','regional',", "for(const key of ['randKarte','bergKarte','fernFarbe','fernForm','rivers','regional',")
    # Der Bericht des Gerätetests nannte immer R21. Zwei Messungen liessen sich darum nicht auseinanderhalten.
    e("return {version:'R21',", "return {version:'R21.3',licht:licht.art,sichtKm:uniforms.sicht.value.w,ferne:uniforms.sicht.value.z>0,bodenraender:uniforms.randOrt.value.z>0,")
    e("a.download='Aarau_Real_R21_Geraetetest.json'", "a.download='Aarau_Real_R21_3_Geraetetest.json'")
    # --- Bewegung ---
    # Die Ebene unter den Füssen ist ein Zustand. R21 las sie jedes Bild neu aus der geglätteten Augenhöhe ab, mit 1,5 m Spielraum, der Schritt selbst lässt 0,62 m zu.
    # Neben dem Tunnelmund an der Kettenbrücke sprang die Figur darum bis 1,9 m hinauf oder hinunter. Gelesen wird nur noch, wenn jemand sie versetzt hat.
    e("const p=underpass(x,z);if(p&&abs(p.y-ref)<1.5)return p.y;", "const p=underpass(x,z);if(p&&abs(p.y-ref)<1.5&&abs(p.y-ref)<=abs(sampling(x,z)-ref))return p.y;")
    # Am Tunnelmund liegt das Ufer weniger als 0,62 m über dem Weg. R21 nahm dann immer den Tunnel, die Stufe von 7 cm sperrte jeden Schritt. Es zählt der Tunnel, wo beide bis auf 12 mm zusammenfallen, sonst die nähere Fläche.
    e(" if(p&&abs(prev-p.y)<.62)return p.y;\n", " if(p&&abs(prev-p.y)<.62&&(abs(prev-p.y)<=.012||abs(prev-p.y)<=abs(prev-sampling(x,z))))return p.y;\n")
    # Unter dem Brückenkopf liess sich eine Stelle betreten, aus der kein Schritt mehr zurückführte. Eintritt nur, wenn auch der Rückweg um eine volle Stufe von 7 cm offen bleibt.
    e("  if(abs(prev-low)<.45&&coreBottom(b,x,z)-low>=2.05&&", "  if(abs(prev-low)<.45&&low<g-2&&coreBottom(b,x,z)-low>=2.05&&")
    e(" let prev=feetAt(x,z,P.y-P.height);const slopeLimit=", " let prev=stand.x===x&&stand.z===z&&stand.auge===P.y?stand.fuss:feetAt(x,z,P.y-P.height);const slopeLimit=")
    e(" P.y+=(prev+P.height-P.y)*.24\n", " P.y+=(prev+P.height-P.y)*.24;stand.x=P.x;stand.z=P.z;stand.auge=P.y;stand.fuss=prev\n")
    e("(run?4.6:1.68);\n let r=dt*rate;", "(run?4.6:1.68);\n let r=dt*rate*(P.fly||flat?1:anlauf(dt,hypot(input.x,input.z)));")
    e(" integrateMotion(dx,dz,dt,false,test,run,lowFlight)\n}", " if(P.fly&&!flat)[dx,dz]=gleiten(dt,dx,dz);else gang.vx=gang.vz=0;\n const von=[P.x,P.y,P.z];\n integrateMotion(dx,dz,dt,false,test,run,lowFlight);nachSchritt(dt,...von)\n}")
    e("camera.position.set(p[0],p[1]+(calm?0:p[5])-(P.fly?0:duckAt(p[0],p[2])),p[2]);", "camera.position.set(p[0],p[1]+(calm?0:p[5])+sprungHoehe()-(P.fly?0:duckAt(p[0],p[2])),p[2]);")
    e("function clearInputs(){\n lastPose=null;", "function clearInputs(){\n ruhig();lastPose=null;")
    e(" ({0:land,2:toggleLight,3:()=>modal('dest')", " ({0:land,2:toggleLight,4:springe,3:()=>modal('dest')")
    # --- Ferne ---
    for i, name in (('fernnetz', 'fern.gz'), ('fernbild', 'fern.webp')):
        e('<script type="application/octet-stream" id="dtms">', '<script type="application/octet-stream" id="%s">%s</script>\n<script type="application/octet-stream" id="dtms">'
          % (i, base64.b64encode((SRC.parent / 'fern' / name).read_bytes()).decode()))
    # Ohne die Ferne bleibt die Stadt ganz, darum hält ein Fehler dort den Start nicht auf.
    e("loadRegion(),loadHydro()]);", "loadRegion(),loadHydro(),loadFern().catch(e=>console.warn('Ohne Ferne',e))]);")
    e("localTreeLOD(eco);renderWater(eco);renderer.render(scene,camera);", "localTreeLOD(eco);zeigeFern(eco);renderWater(eco);renderer.render(scene,camera);")
    e("   for(const m of activeTrees){m.userData.restoreTree=m.visible;m.visible=false}\n", "   for(const m of FERN.teile){m.userData.war=m.visible;m.visible=false}\n   for(const m of activeTrees){m.userData.restoreTree=m.visible;m.visible=false}\n")
    e("   for(const m of activeTrees)m.visible=m.userData.restoreTree;\n", "   for(const m of FERN.teile)m.visible=m.userData.war;\n   for(const m of activeTrees)m.visible=m.userData.restoreTree;\n")
    # --- Aus R21 geerbt ---
    # Bei angehaltener Natur blieben die Regler für Wasserklarheit und Wellen ohne Wirkung. Beide ändern das Aussehen, nicht die Bewegung.
    e("  c.clarity+=(+$('clearWater').value*.01-c.clarity)*k;\n", "")
    e("  c.waves+=(+$('ripple').value*.01-c.waves)*k;\n", "")
    e(" const k=-Math.expm1(-rate*3),target=", " const weich=rate>0?-Math.expm1(-rate*3):1;c.clarity+=(+$('clearWater').value*.01-c.clarity)*weich;c.waves+=(+$('ripple').value*.01-c.waves)*weich;\n const k=-Math.expm1(-rate*3),target=")
    # Bei 20, 40 oder 60 Bildern traf der Rang für 95 % eines zu hoch, bei 20 das langsamste. Der Gerätetest zählte schon richtig.
    e("p50=a[floor(a.length*.5)],p95=a[floor(a.length*.95)];", "p50=a[Math.ceil(a.length*.5)-1],p95=a[Math.ceil(a.length*.95)-1];")
    e("p50=s[floor(s.length*.5)],p95=s[floor(s.length*.95)];", "p50=s[Math.ceil(s.length*.5)-1],p95=s[Math.ceil(s.length*.95)-1];")
    # --- Bedienung und Texte ---
    e('<section class="choice"><b>Aare und Natur</b>', BEDIENUNG + '<section class="choice"><b>Aare und Natur</b>')
    e('</style></head>', '#sprungFeld{bottom:calc(var(--b) + var(--pad) + 14px);right:var(--s);padding:3px}#sprung{padding:0;width:50px;height:50px;touch-action:none;display:grid;place-items:center}#sprung svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}#zeitwahl{margin:6px 0}#zeitwahl b{font-variant-numeric:tabular-nums}#prefs input[type=date]{min-width:0;max-width:60%;min-height:44px;font:inherit;color:#fff;background:#284147;border:1px solid #59837c;border-radius:10px;padding:0 9px;color-scheme:dark}</style></head>')
    e('<p>Leertaste pausiert eine Tour. Zum Abbrechen', '<p>Leertaste springt beim Gehen und pausiert eine Tour. Zum Abbrechen')
    e('X wechselt das Licht, Y öffnet die Karte. RB beschleunigt,', 'X wechselt das Licht, Y öffnet die Karte. LB springt, RB beschleunigt,')
    e(':is(#move,#look,#bar,#height,', ':is(#move,#look,#bar,#height,#sprungFeld,')
    e('<div id="bar" class="panel">', '<div class="panel" id="sprungFeld" hidden><button id="sprung" title="Springen · Leertaste" aria-label="Springen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7 9l5-5 5 5M4 20c3-2.6 13-2.6 16 0"/></svg></button></div>\n<div id="bar" class="panel">')
    e("$('height').hidden=!P.fly&&!flat;", "$('height').hidden=!P.fly&&!flat;$('sprungFeld').hidden=P.fly||flat;")
    e('<title>Aarau Real R21 · ', '<title>Aarau Real R21.3 · ')
    e('© swisstopo · Aarau Real R21</div>', '© swisstopo · Aarau Real R21.3</div>')
    e('<small>Modellstand R21 · ', '<small>Modellstand R21, Erweiterung R21.3 · ')
    # Die Rechteangaben im Wortlaut der Anbieter, darum englisch.
    e('Die 2D-Ansicht verwendet das Luftbild.</small>', 'Die 2D-Ansicht verwendet das Luftbild.</small>\n<small lang="en"><span lang="de">Ferne ausserhalb des Modells:</span> produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. Contains modified Copernicus Sentinel data 2018–2021. © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium, CC BY 4.0. The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.</small>')
    vogel = ('const VOGEL_VERT=`' + text('vogel.glsl').replace('/*LUFT*/', LUFT) + '`,VOGEL_FRAG=`' + text('vogelbild.glsl').replace('/*DUNST*/', DUNST) + '`;\n')
    ferne = ('const FERN_VERT=`' + text('ferne.vert.glsl').replace('/*LUFT*/\n', LUFT) + '`,FERN_FRAG=`' + text('ferne.frag.glsl').replace('/*DUNST*/\n', DUNST) + '`;\n')
    e(ENDE, ENDE + ';\n' + vogel + ferne + text('mond.js') + text('fern.js') + text('berg.js') + text('rand.js') + text('licht.js') + text('leben.js') + text('schritt.js'))
    return n
