"""Macht aus der gemessenen R7 die Auslieferung R7.1: Sicherheitsrichtlinie, Beschreibung, Symbol, Fassungsnummer.

Modell, Steuerung und Darstellung bleiben gleich. Jede Ersetzung muss genau einmal greifen.
"""
import base64
import hashlib
import json
import re
from pathlib import Path

s = Path('Aarau_Real_R7.html').read_text(encoding='utf-8')
gemessen = json.loads(Path('tests.json').read_text(encoding='utf-8'))['html']
assert hashlib.sha256(s.encode('utf-8')).hexdigest() == gemessen, 'nicht die gemessene R7'


def ersetze(alt, neu):
    global s
    assert s.count(alt) == 1, (alt[:60], s.count(alt))
    s = s.replace(alt, neu)


def summen(tag, text):
    """SHA-256 aller ausgeführten Blöcke. Eingebettete Daten (type=application/octet-stream) laufen nicht."""
    b = re.findall(r'<%s>(.*?)</%s>' % (tag, tag), text, re.S)
    assert b
    return ' '.join("'sha256-%s'" % base64.b64encode(hashlib.sha256(x.encode('utf-8')).digest()).decode() for x in b)


ersetze('© swisstopo · Aarau Real R7<', '© swisstopo · Aarau Real R7.1<')
symbol = ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='#152727'/>"
          "<path d='M8 46q12-9 24 0t24 0v8H8z' fill='#3aa6a6'/><path d='M14 42V28l9-8 9 8v14zM34 42V24l8-12 8 12v18z' fill='#f3e4c8'/>"
          "<path d='M12 29l11-10 11 10M33 25l9-14 9 14' fill='none' stroke='#c8553d' stroke-width='4'/></svg>")
csp = ("default-src 'none'; connect-src 'none'; script-src %s; style-src %s; img-src data: blob:; object-src 'none'; "
       "frame-src 'none'; base-uri 'none'; form-action 'none'") % (summen('script', s), summen('style', s))
ersetze('<head><meta charset="utf-8">', '<head><meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="%s">\n'
        '<meta name="description" content="Aarau und seine Nachbargemeinden in 3D, zu Fuss oder im Flug. Läuft offline. Geodaten © swisstopo.">\n'
        '<link rel="icon" href="data:image/svg+xml;base64,%s">' % (csp, base64.b64encode(symbol.encode()).decode()))
Path('Aarau_Real_R7_1.html').write_text(s, encoding='utf-8', newline='\n')
