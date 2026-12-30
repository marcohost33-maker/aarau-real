import json,shapely as s,gzip,numpy as np
from pathlib import Path
def read(n):return json.load(open(n+'.json'))
out=[]
for m in read('borders'):
 p=s.from_wkt(m['shape'])
 print(m['name'],p.geom_type,len(p.interiors))
 out.append([m['id'],m['name'],round(m['area']/1e6,3),np.round(s.get_coordinates(p.simplify(2)),1).tolist()])
meta=dict(municipal=out,centres=read('centres'),spans=read('spans'),stats=read('inventory'))
Path('atlas.json').write_text(json.dumps(meta,separators=(',',':'),ensure_ascii=False))
