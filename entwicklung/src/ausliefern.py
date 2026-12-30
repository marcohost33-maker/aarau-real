"""Macht aus der gemessenen R10 die Auslieferung R10.1: Zusatz (zusatz.js), Sicherheitsrichtlinie, Beschreibung, Symbol, Fassungsnummer.

Modell, Bewegung und Kollision bleiben gleich. Jede Ersetzung muss genau einmal greifen.
"""
import base64
import hashlib
import json
from pathlib import Path

from richtlinie import richtlinie

s = Path('Aarau_Real_R10.html').read_text(encoding='utf-8')
gemessen = json.loads(Path('tests.json').read_text(encoding='utf-8'))['html']
assert hashlib.sha256(s.encode('utf-8')).hexdigest() == gemessen, 'nicht die gemessene R10'


def ersetze(alt, neu):
    global s
    assert s.count(alt) == 1, (alt[:60], s.count(alt))
    s = s.replace(alt, neu)


ersetze('© swisstopo · Aarau Real R10<', '© swisstopo · Aarau Real R10.1<')
# Die Tasten müssen vor den Zuhörern der Tour übersetzt sein, darum steht dieser Zuhörer am Anfang.
ersetze('<script>const COVER=', '<script>for(const art of ["keydown","keyup"])window.addEventListener(art,e=>uebersetze(e),true);\nconst COVER=')
ersetze("camera.position.set(P.x,P.y+bob,P.z);camera.rotation.set(P.pitch,-P.yaw,0,'YXZ');", 'stelleKamera(eco);')
# Die automatische Qualität ändert die Auflösung nach dem Zeichnen und löscht damit das fertige Bild. Der Zusatz zeichnet es neu.
ersetze('renderer.setPixelRatio(scale)}', 'renderer.setPixelRatio(scale);leer=true}')
# Fehlt Speicher, kann Safari eine von der Grafik gezeichnete Leinwand nicht zurücklesen (WebKit 259676). Dann ging die ganze 3D-Ansicht verloren.
# Darum im Hauptspeicher zeichnen. Die Körnung der Fassaden kommt zuletzt: Scheitert sie, bleibt die Fassade ohne Körnung.
ersetze("draw(c.getContext('2d'));let t=new T.CanvasTexture(c)",
        "try{draw(c.getContext('2d',{willReadFrequently:true}))}catch(e){console.warn(e)}let t=new T.CanvasTexture(c)")
# Vorlesehilfen brauchen für die beiden Steuerflächen eine Rolle, Sprachsteuerung beim Knopf den sichtbaren Namen.
for flaeche in ('id="move"', 'id="look"'):
    ersetze('<div class="pad" ' + flaeche, '<div class="pad" role="group" ' + flaeche)
ersetze('aria-label="Orte und Region"', 'aria-label="Orte &amp; Region"')
ersetze('<label>Hanggrenze beim Gehen · 45°<input type="checkbox" id="slope"></label>\n',
        '<label>Hanggrenze beim Gehen · 45°<input type="checkbox" id="slope"></label>\n'
        '<label>Tastatur<select id="tasten"><option value="alle">Buchstaben und Pfeile</option><option value="pfeile">Nur Pfeiltasten</option></select></label>\n')
ersetze('L Licht · R Start · Esc schliessen</p>\n',
        'L Licht · R Start · Esc schliessen</p>\n'
        '<p><b>Nur Pfeiltasten:</b> ↑ ↓ gehen · ← → drehen · Bild ↑ ↓ Höhe · Umschalt schneller. Buchstaben sind dann ohne Wirkung.</p>\n'
        '<p><b>Gamepad:</b> links bewegen, rechts umsehen · A zu Fuss oder Flug · B zurück · X Licht · Y Orte · RB schneller · LT RT Höhe · Start Einstellungen · Steuerkreuz und A im Menü. In einer Tour: A Pause, B Ende.</p>\n')
# Die Titelzeile der Dialoge bleibt beim Scrollen stehen, damit Schliessen immer erreichbar ist. Knöpfe und Auswahlfelder brechen um, statt den Dialog zu verbreitern.
ersetze('</style></head>', '.modal button{min-width:0;overflow-wrap:anywhere}.modal label{flex-wrap:wrap}.modal select{max-width:100%}.title{position:sticky;top:-18px;z-index:2;margin:-18px -20px 0;padding:18px 20px 4px;background:#122327}'
        '@media(max-width:640px),(max-height:490px){.title{top:-10px;margin:-10px -14px 0;padding:10px 14px 4px}}</style></head>')
zusatz = (Path(__file__).parent / 'zusatz.js').read_text(encoding='utf-8')
ersetze('\n</script></body></html>', '\n</script><script>' + zusatz + '</script></body></html>')
symbol = ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='#152727'/>"
          "<path d='M8 46q12-9 24 0t24 0v8H8z' fill='#3aa6a6'/><path d='M14 42V28l9-8 9 8v14zM34 42V24l8-12 8 12v18z' fill='#f3e4c8'/>"
          "<path d='M12 29l11-10 11 10M33 25l9-14 9 14' fill='none' stroke='#c8553d' stroke-width='4'/></svg>")
ersetze('<head><meta charset="utf-8">', '<head><meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="%s">\n'
        '<meta name="description" content="Aarau und seine Nachbargemeinden in 3D, zu Fuss oder im Flug. Läuft offline. Geodaten © swisstopo.">\n'
        '<link rel="icon" href="data:image/svg+xml;base64,%s">' % (richtlinie(s), base64.b64encode(symbol.encode()).decode()))
Path('Aarau_Real_R10_1.html').write_text(s, encoding='utf-8', newline='\n')
