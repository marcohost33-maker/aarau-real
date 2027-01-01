"""Unser Zusatz zum Flusswasser von R21: Was die Entfernung ausblendet, wandert als Rauheit in Glanz und Spiegelung.

Verfahren aus NIGIN Wasserwelt 5.15.1 (eigenes Projekt). Die Lieferung bleibt unverändert, jede Ersetzung muss genau einmal greifen.
Die Stufe «sparsam» zeichnet ihr Wasser mit einem anderen Schattierer (eco.js) und ist nicht betroffen.
"""
from pathlib import Path

GLSL = (Path(__file__).resolve().parent / 'src' / 'glanz.glsl').read_text(encoding='utf-8')
SCHRITTE = [
    ('uniform vec2 breeze;\nfloat turbulence(', 'uniform vec2 breeze;\nuniform vec4 windTravel;\n' + GLSL + 'float turbulence('),
    # Böen ziehen mit demselben Wind über den Fluss, der auch Gras und Kronen bewegt.
    (' float riffle=.25+.75*windPower;\n',
     ' float boe=.53+.24*sin(dot(x,vec2(.093,.043))-windTravel.x+.86*sin(dot(x,vec2(-.045,.123))-windTravel.y))\n'
     '          +.15*sin(dot(x,vec2(.34,-.12))-windTravel.z);\n'
     ' float riffle=(.25+.75*windPower)*(.6+.8*boe);\n'),
    # Wie weit die mittleren Wellen sichtbar bleiben, entscheidet ihre Grösse im Bild (footprint), nicht mehr schon die Entfernung ab 38 m.
    ('float closeUp=1.-smoothstep(38.,178.,meters);', 'float closeUp=1.-smoothstep(60.,420.,meters);'),
    # Varianz je Achse jeder Wellengruppe mal dem Anteil, den die Ausblendung wegnimmt. Mit dem Gewicht w bleibt w² der Varianz sichtbar.
    (' slope*=waveAmount*(.77+.38*reach+.86*wake);\n',
     ' float hub=waveAmount*(.77+.38*reach+.86*wake),lang=1.-smoothstep(.8,2.8,footprint),koernig=fine*rough;\n'
     ' slope*=hub;\n'
     ' float rest=hub*hub*(.00037*(1.-lang*lang)+.00086*(1.-koernig*koernig)+riffle*riffle*(.00035*(1.-fine*fine)+.00043*(1.-micro*micro)));\n'
     # Rippen unter einem Dezimeter zeichnet R21 nie. Ihre Neigung wächst mit dem Wind (Cox und Munk 1954), in Böen mehr.
     ' float rippen=.0055*windPower*boe*boe*waveAmount;\n rest+=rippen*(1.-micro);\n'
     ' float streu=sqrt(rest);\n vec3 sunRay=normalize(sun);\n'),
    (' float fresnel=waterF(incidence);\n',
     ' float fresnel=rauhF(incidence,rest);\n R=normalize(vec3(R.x,max(.004,R.y+.3*streu*(1.-incidence)),R.z));\n'),
    # Was dicht hinter dem Wasser steht, verwischt weniger als der Himmel. Das Spiegelbild kennt keine Tiefe, darum nur knapp die Hälfte von .47.
    ('  reflectedColor=texture2D(reflected,clamp(uv,.001,.999)).rgb;\n',
     '  reflectedColor=spiegelung(uv,streu*.2*smoothstep(.02,1.7,meters));\n'),
    # Die kleine Sonnenscheibe des Himmels steckt schon im Glanz.
    ('mix(sky(R),reflectedColor,weight);', 'mix(sky(R)-vec3(1.,.84,.55)*.9*pow(max(dot(R,sunRay),0.),480.),reflectedColor,weight);'),
    (' vec3 sunRay=normalize(sun);\n float spec=max(dot(sunRay,R),0.);\n', ' vec3 H=normalize(sunRay-look);\n'),
    ('glow*(.20*pow(spec,46.)+1.38*pow(spec,480.));',
     # Zwei Anteile: die gezeichneten Wellen funkeln, die Rippen darauf legen einen breiten Schein darum.
     'glow*(.5*sonnenGlanz(dot(N,H),incidence,dot(H,sunRay),rest+.0005)\n'
     '  +.7*sonnenGlanz(dot(N,H),incidence,dot(H,sunRay),rest+rippen+.004));'),
    # Kleinere Stufen des Spiegelbilds. WebGL 1 kann sie bei dieser Bildgrösse nicht und nimmt die drei Abfragen ohne Stufe.
    ('{depthBuffer:true,stencilBuffer:false});\n  climate.lastMirror=null',
     '{depthBuffer:true,stencilBuffer:false,...(renderer.capabilities.isWebGL2?{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}:{})});\n  climate.lastMirror=null'),
]


# Ohne grössere Reichweite der Wellen, ohne fünffache Abfrage und ohne kleinere Stufen des Spiegelbilds. Genau diese drei Schritte machten das Ganze teuer.
SPARSAM = [SCHRITTE[i] for i in (0, 1, 3, 4, 7, 8)]


def glanz(ersetze):
    for alt, neu in SPARSAM:
        ersetze(alt, neu)
    return len(SPARSAM)


def wasser(ersetze):
    for alt, neu in SCHRITTE:
        ersetze(alt, neu)
    return len(SCHRITTE)
