"""Baut das gelieferte Modell R21 aus den Quellen nach, bytegleich mit der Lieferung.

Dieser Ordner enthält nur, was sich gegenüber R10 geändert hat. Alles andere kommt aus dem Ordner darüber.
Die Reihenfolge der Teile ist die der Lieferung: Spätere Skripte überschreiben Funktionen früherer.
"""
import base64
import hashlib
import os
import sys
from pathlib import Path

R21 = Path(__file__).resolve().parent
R10 = R21.parent
SOLL = 'f6f1dbe03c44d6b27126677f37c4c6b7d619b4d2b35bf68c087fbd7df5ed21af'
sys.dont_write_bytecode = True
sys.path.insert(0, str(R21 / 'src'))
os.chdir(R21)  # compile_paths.py liest seine Daten von hier
from compile_paths import compile_paths  # noqa: E402


def finde(name):
    return next(p for p in (R21 / name, R10 / name) if p.exists())


def text(name):
    return finde(name).read_text(encoding='utf-8')


def src(name):
    return text('src/' + name)


def daten(name):
    return base64.b64encode(finde(name).read_bytes()).decode()


luft = src('air.glsl')
szene = (src('core9.js') + src('decks.js').replace('LINK_DATA', text('connections.json'))
         + src('terrain.js').replace('AXIS_JSON', text('axes.json'))
         + (src('paint.js') + src('street.js')).replace('FRONTS_JSON', text('fronts.json')).replace('DROP_DATA', text('clearance.json'))
         + src('eco.js') + src('shore.js') + src('groves.js') + src('vaults.js')
         + src('scene.js').replace('/*BREEZE*/', luft).replace('/*RIVER*/', src('river.glsl'))
         + src('region.js').replace('REGION_META', text('atlas.json')))
app = (src('passage.js').replace('PASSAGE_DATA', text('passage/contact.json'))
       + src('corridors.js').replace('PROFILE_DATA', text('passage/profiles.json'))
       + src('streets.js').replace('CITY_AXES', text('passage/axes.json')).replace('CITY_ENDS', text('passage/starts.json'))
       + src('tour.js') + src('app.js') + src('canopy.js').replace('/*BREEZE*/', luft)
       + src('nature.js').replace('/*BREEZE*/', luft).replace('HYDRO_DATA', '"' + daten('passage/river.gz') + '"')
       + src('comfort.js')
       + src('north.js').replace('TOUR_DATA', text('routes.json')).replace('NORTH_DATA', text('walk.json'))
       + ''.join(src(n) + ';\n' for n in ('atlas.js', 'discover.js', 'alignment.js', 'timing.js', 'travel.js'))
       + src('detours.js').replace('DETOUR_DATA', compile_paths()))
s = (src('template.html').replace('<!--BEND-->', src('detours.html')).replace('/*BENDSTYLE*/', src('detours.css'))
     .replace('/*ALIGNSTYLE*/', src('alignment.css')).replace('<!--ALIGN-->', src('alignment.html')))
for marke, wert in (
        ('/*THREE*/', '/*\n' + src('Three-LICENSE.txt') + '\n*/\n' + src('three.min.js')), ('/*SCENE*/', szene), ('/*APP*/', app),
        ('COVER64', daten('surface.gz')), ('DATA64', daten('city.gz')), ('BANKPACK', daten('shore.gz')), ('TREEPACK', daten('canopy.gz')),
        ('R3ROADS', daten('roads.gz')), ('R3DATA', daten('region.gz')), ('R3LAND', daten('land.gz')), ('R3HEIGHT', daten('relief.gz')),
        ('PHOTO64', daten('ortho.webp')), ('FAR64', daten('region.webp'))):
    assert s.count(marke) == 1, (marke, s.count(marke))
    s = s.replace(marke, wert)
ist = hashlib.sha256(s.encode('utf-8')).hexdigest()
assert ist == SOLL, 'nicht das gelieferte Modell R21: ' + ist
Path('Aarau_Real_R21_Modell.html').write_text(s, encoding='utf-8', newline='\n')
print('Modell R21 bytegleich mit der Lieferung', ist[:16])
