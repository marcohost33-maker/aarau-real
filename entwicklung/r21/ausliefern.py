"""Macht aus dem gelieferten Modell R21 die Auslieferung R21: Sicherheitsrichtlinie, Beschreibung, Symbol, Vorlesenamen, Tastennamen nach Schweizer Tastatur.

R21 bringt Gamepad, eigene Tasten, grosse Menüschrift, Zwischenbilder und den Rückstau im Gerätetest selbst mit. Der Zusatz von R11 (src/zusatz.js) gehört darum
nicht hierher: Zwei Schichten würden jeden Druck doppelt auswerten. Bewegung und Kollision bleiben unverändert. Jede Ersetzung muss genau einmal greifen.
"""
import base64
import hashlib
import os
import re
import sys
from pathlib import Path

R21 = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(R21.parent / 'src'))
os.chdir(R21)
from richtlinie import richtlinie  # noqa: E402
from erweitern import erweitere  # noqa: E402
from wasser import glanz, wasser  # noqa: E402

SOLL = 'f6f1dbe03c44d6b27126677f37c4c6b7d619b4d2b35bf68c087fbd7df5ed21af'
s = Path('Aarau_Real_R21_Modell.html').read_text(encoding='utf-8')
assert hashlib.sha256(s.encode('utf-8')).hexdigest() == SOLL, 'nicht das gelieferte Modell R21'


def ersetze(alt, neu):
    global s
    assert s.count(alt) == 1, (alt[:60], s.count(alt))
    s = s.replace(alt, neu)


# Fehlt Speicher, kann Safari eine von der Grafik gezeichnete Leinwand nicht zurücklesen (WebKit 259676). R21 zeichnet nur die Fassade im Hauptspeicher.
# Hier alle. Die Körnung kommt zuletzt: Scheitert sie, bleibt die Fläche ohne Körnung, statt dass die ganze 3D-Ansicht verloren geht.
ersetze("draw(c.getContext('2d',{willReadFrequently:w===2048}));let t=new T.CanvasTexture(c)",
        "try{draw(c.getContext('2d',{willReadFrequently:true}))}catch(e){console.warn(e)}let t=new T.CanvasTexture(c)")
# Die Sicherheitsrichtlinie sperrt Stile am Element. Dieselben Angaben stehen darum im Stilblock.
ersetze('<label style="display:flex;gap:9px;align-items:center"><input id="noHeight" type="checkbox" style="width:22px;min-width:22px;height:22px">',
        '<label id="noHeightZeile"><input id="noHeight" type="checkbox">')
ersetze('</style></head>', '#routeBox #noHeightZeile{display:flex;gap:9px;align-items:center}#routeBox #noHeight{width:22px;min-width:22px;height:22px}</style></head>')
# Mit dem Gamepad liessen sich Aufklappzeilen weder anwählen noch öffnen, Wegsuche und Umwege blieben unerreichbar.
ersetze("querySelectorAll('button,input,select')].filter(e=>!e.disabled&&", "querySelectorAll('button,input,select,summary')].filter(e=>!e.disabled&&")
# Grosse Menüschrift erreichte die beiden Aufklappzeilen nicht. Mit breiten Schriften schoben die Ortsknöpfe und die Dialogtitel den Dialog auf 320 px quer hinaus.
ersetze('</style></head>', '.readable .modal summary{font-size:18px!important}#list button{min-width:0;white-space:normal;overflow-wrap:anywhere}.modal .title>*,.modal #dest>*,.modal :is(button,summary,small,p,b,span){min-width:0;overflow-wrap:anywhere}.modal :is(#options,#tabs) button{flex:1 1 125px;max-width:100%;white-space:normal}</style></head>')
# Sprachsteuerung braucht bei Knöpfen den sichtbaren Namen, auch wenn «Flug» zu «Frei» wechselt.
ersetze('aria-label="Orte und Region"', 'aria-label="Orte &amp; Region"')
ersetze("$('fly').querySelector('span').textContent=$('veil').checked?'Frei':'Flug';",
        "$('fly').querySelector('span').textContent=$('veil').checked?'Frei':'Flug';$('fly').setAttribute('aria-label',$('veil').checked?'Frei · Flug':'Flug');")
# «code» nennt die Lage auf einer US-Tastatur. Beschriftet wird nach Schweizer Tastatur, dort sind Y und Z vertauscht.
ersetze('let mapping=defaults(),held=new Map();', "const nameVon=k=>({KeyY:'Z',KeyZ:'Y'})[k]||k.at(-1);\nlet betreten={},mapping=defaults(),held=new Map();")
ersetze("label+' '+(own?mapping[i]:k).at(-1)", "label+' '+nameVon(own?mapping[i]:k)")
ersetze('(own?mapping:defaults())[key].at(-1)', 'nameVon((own?mapping:defaults())[key])')
ersetze("e.add(new Option(c,(c<='9'?'Digit':'Key')+c))", "e.add(new Option(c,c<='9'?'Digit'+c:'Key'+({Y:'Z',Z:'Y'}[c]||c)))")
# Pfeiltasten und Gamepad blättern durch die Liste: Getauscht wird gegen den Stand beim Betreten des Felds, sonst verschöbe jeder Zwischenschritt eine andere Taste.
ersetze("   const j=mapping.indexOf(e.value);\n   if(j>=0){mapping[j]=mapping[i];$('bindList').querySelectorAll('select')[j].value=mapping[j]}\n   mapping[i]=e.value;refreshControls(true);\n   if(j>=0)",
        "   if(betreten.e!==e)betreten={e,stand:mapping};\n   const vor=betreten.stand,j=vor.indexOf(e.value);\n   mapping=vor.map((c,n)=>n===i?e.value:n===j?vor[i]:c);\n"
        "   $('bindList').querySelectorAll('select').forEach((x,n)=>x.value=mapping[n]);refreshControls(true);\n   if(j>=0&&j!==i)")
ersetze("' Tasten getauscht mit «'+bindings[j][1]+'».'\n  }", "' Tasten getauscht mit «'+bindings[j][1]+'».'\n  };\n  e.onblur=()=>betreten={}")
ersetze('<div id="bindList" hidden></div>', '<div id="bindList" role="group" aria-label="Eigene Tasten" hidden></div>')
# Ohne Angabe entsteht R21.2. «r21» baut die Lieferung R21 wie bisher, «wasser» dazu das volle Wasser, das am Tag nicht klar besser und zu teuer je Bild war.
assert sys.argv[1:] in ([], ['r21'], ['wasser']), 'Aufruf: ausliefern.py [r21|wasser]'
NEU = not sys.argv[1:]
ZIEL = 'Aarau_Real_R21_2.html' if NEU else 'Aarau_Real_R21.html'
if NEU:
    print('Wasserglanz:', glanz(ersetze), 'Ersetzungen, Erweiterung:', erweitere(ersetze), 'Ersetzungen')
elif sys.argv[1] == 'wasser':
    print('Wasser:', wasser(ersetze), 'Ersetzungen')
symbol = ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='#152727'/>"
          "<path d='M8 46q12-9 24 0t24 0v8H8z' fill='#3aa6a6'/><path d='M14 42V28l9-8 9 8v14zM34 42V24l8-12 8 12v18z' fill='#f3e4c8'/>"
          "<path d='M12 29l11-10 11 10M33 25l9-14 9 14' fill='none' stroke='#c8553d' stroke-width='4'/></svg>")
# Daten und Skripte zählen nicht: In three.min.js steht «style=» als Text.
rest = re.sub(r'<(script|style)\b[^>]*>.*?</\1>', '', s, flags=re.S)
assert not re.search(r'<[^>]+\s(style|on[a-z]+)=', rest), 'Stil oder Skript am Element: Die Sicherheitsrichtlinie würde es sperren'
ersetze('<head><meta charset="utf-8">', '<head><meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="%s">\n'
        '<meta name="description" content="Aarau und seine Nachbargemeinden in 3D, zu Fuss oder im Flug. Läuft offline. Geodaten © swisstopo.">\n'
        '<link rel="icon" href="data:image/svg+xml;base64,%s">' % (richtlinie(s), base64.b64encode(symbol.encode()).decode()))
Path(ZIEL).write_text(s, encoding='utf-8', newline='\n')
print('Auslieferung', ZIEL, hashlib.sha256(s.encode('utf-8')).hexdigest())
