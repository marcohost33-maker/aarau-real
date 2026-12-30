"""Independent comparison against the unclipped and unsimplified municipal shapes."""
from pathlib import Path
import shapely as s,json
rows=json.loads(Path('borders.json').read_text())
areas={r['id']:s.from_wkt(r['shape']) for r in rows}
city=areas[4001]
lengths={k:city.boundary.intersection(a.boundary).length for k,a in areas.items() if k!=4001}
assert len(lengths)==9 and min(lengths.values())>275 and abs(sum(lengths.values())-city.length)<.001
assert s.box(-6200,-5100,9800,5900).covers(s.union_all(list(areas.values())))
destinations=json.loads(Path('tests.json').read_bytes())['webgl']['regional']['destinations']
ids=[4001,4008,4002,4003,4012,4013,2574,2503,4005,4206,4001,4008,2574]
for r,k in zip(destinations,ids):
 assert s.contains_xy(areas[k],*r['start']),r
 print(r['name'],k)
assert not s.contains_xy(areas[2503],*destinations[8]['start'])
assert not s.contains_xy(areas[4005],*destinations[7]['start'])
print('9 Nachbarn, Grenzschluss und 13 Startpunkte geprüft')
trips=json.loads(Path('itineraries.json').read_bytes())['routes']
for t,k in zip(trips,ids[1:]):
 a,b=t['trips']
 assert s.contains_xy(areas[k],a['x'],a['z']),t['goal']
 assert s.contains_xy(city,b['x'],b['z'])
print('Zielgemeinden von 12 Touren und Rückkehr zur Rathausgasse geprüft')
