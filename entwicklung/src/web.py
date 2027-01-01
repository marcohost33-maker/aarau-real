"""Macht aus der Auslieferung R11 die Web-Ausgabe: kleine Seite, Datenblöcke einzeln, Service Worker, Manifest.

Die Blöcke sind bytegleich mit den Dateien in diesem Ordner. Der Name enthält den Anfang ihres SHA-256.
"""
import base64
import hashlib
import json
import re
import shutil
import sys
from pathlib import Path

from richtlinie import richtlinie

QUELLE = Path(__file__).parent / 'web'
# «r21» als Angabe baut stattdessen r21/web/ aus r21/Aarau_Real_R21_3.html. Was R21 nicht geändert hat, kommt weiter aus diesem Ordner.
assert sys.argv[1:] in ([], ['r21']), 'Aufruf: web.py [r21]'
NEU = sys.argv[1:] == ['r21']
ORDNER = Path('r21' if NEU else '.')
ZIEL = ORDNER / 'web'
SKRIPT = {'bankdata': 'shore.gz', 'groves': 'canopy.gz', 'rways': 'roads.gz', 'dtms': 'relief.gz', 'coverr': 'land.gz', 'buildings': 'region.gz'}
if NEU:
    SKRIPT |= {'fernnetz': 'fern/fern.gz', 'fernbild': 'fern/fern.webp'}
KONSTANTE = {'COVER': ('surface', 'surface.gz', ''), 'DATA': ('city', 'city.gz', ''),
             'PHOTO': ('ortho', 'ortho.webp', 'data:image/webp;base64,'), 'FAR': ('region', 'region.webp', 'data:image/webp;base64,')}
s = (ORDNER / ('Aarau_Real_R21_3.html' if NEU else 'Aarau_Real_R11.html')).read_text(encoding='utf-8')
bloecke = []


def ersetze(alt, neu):
    global s
    assert s.count(alt) == 1, (alt[:60], s.count(alt))
    s = s.replace(alt, neu)


def block(name, datei, eingebettet):
    b = next(p for p in (ORDNER / datei, Path(datei)) if p.exists()).read_bytes()
    assert base64.b64decode(eingebettet, validate=True) == b, datei + ' ist nicht der Block der App'
    h = hashlib.sha256(b).hexdigest()
    ziel = '%s-%s.bin' % (Path(datei).stem +('-bild' if datei.endswith('webp') else ''), h[:12])
    (ZIEL / 'daten' / ziel).write_bytes(b)
    bloecke.append([name, ziel, len(b), h])


if ZIEL.exists():
    shutil.rmtree(ZIEL)
(ZIEL / 'daten').mkdir(parents=True)
for i, datei in SKRIPT.items():
    a = '<script type="application/octet-stream" id="%s">' % i
    m = re.search(re.escape(a) + '([A-Za-z0-9+/=]+)</script>', s)
    block(i, datei, m.group(1))
    ersetze(m.group(0), '')
m = re.search('const COVER="([^"]+)",DATA="([^"]+)",PHOTO="([^"]+)",FAR="([^"]+)";', s)
for (name, datei, vorsatz), wert in zip(KONSTANTE.values(), m.groups()):
    assert wert.startswith(vorsatz)
    block(name, datei, wert[len(vorsatz):])
ersetze(m.group(0), "const COVER='surface',DATA='city';let PHOTO,FAR;")
if NEU:
    # Der Lader ersetzt binaryBytes durch einen Zugriff nach Namen. Auch das Flussfeld muss darum ein Block sein, sonst bricht der Start ab.
    m = re.search(r'const packet=binaryBytes\("([A-Za-z0-9+/=]+)"\);', s)
    block('river', 'passage/river.gz', m.group(1))
    ersetze(m.group(0), "const packet=binaryBytes('river');")
ersetze('\nstartApp()\n;', '\n;')
ersetze('Aarau und Umgebung werden geladen …</small>', 'Kartendaten werden geladen …</small><progress id="ladung" value="0" aria-label="Kartendaten"></progress>'
        '<button id="nochmals" hidden>Nochmals versuchen</button>')
ersetze('<section id="privateData">', '<section id="offline"><b>Offline auf diesem Gerät</b><small id="offlineInfo">Wird vorbereitet …</small>'
        '<button id="offlineWeg" hidden>Gespeichertes entfernen</button></section>\n<section id="privateData">')
ersetze('</style></head>', '#ladung{display:block;width:min(70vw,260px);height:8px;margin:14px auto 0;accent-color:#9fefcf}#nochmals{margin:14px auto 0;background:#235f5b}'
        '#offline{background:#1d383e;padding:12px;border-radius:12px;margin-top:12px}#offline small{display:block;margin:6px 0 0;line-height:1.5}'
        '#offline button{background:#34525a;font-size:13px;margin-top:10px}</style></head>')
ersetze('<link rel="icon"', '<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="symbol-180.png">\n<link rel="icon"')
ersetze('zu Fuss oder im Flug. Läuft offline.', 'zu Fuss oder im Flug. Nach dem ersten Start auch offline.')
lader = (QUELLE / 'lader.js').read_text(encoding='utf-8').replace('/*BLOECKE*/', json.dumps(bloecke, separators=(',', ':')))
if NEU:
    # «3D erneut starten» gehört zu R21. Zählt der Lader noch zwei Abbrüche, sperrte er WebGL auch nach diesem Neustart.
    start = '\n startApp();\n'
    assert lader.count(start) == 1
    lader = lader.replace(start, "\n $('retry3d').addEventListener('click',()=>{mal=0});" + start)
ersetze('</script></body></html>', '</script><script>' + lader + '</script></body></html>')
s = re.sub(r'(http-equiv="Content-Security-Policy" content=")[^"]*', lambda m: m.group(1), s, count=1)
ersetze('/*KENNUNG*/', hashlib.sha256(s.encode('utf-8')).hexdigest())
ersetze('http-equiv="Content-Security-Policy" content="', 'http-equiv="Content-Security-Policy" content="' + richtlinie(s, web=True))
(ZIEL / 'index.html').write_text(s, encoding='utf-8', newline='\n')
for p in sorted(QUELLE.iterdir()):
    if p.name != 'lader.js':
        shutil.copyfile(p, ZIEL / p.name)
print(len(bloecke), 'Blöcke', sum(b[2] for b in bloecke), 'Bytes, Seite', (ZIEL / 'index.html').stat().st_size)
