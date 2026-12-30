import shapely as s, numpy as np,json
from pyogrio.raw import read
from shapely.affinity import affine_transform
from collections import Counter
bbox=(2645200,1248700,2646800,1249900)
for kind in ['BODENBEDECKUNG_WEST','STRASSE']:
 meta,_,g,f=read(kind+'.shp',bbox=bbox,encoding='utf8')
 print(kind,len(g),meta['fields'],Counter(f[11]))
 records=[]
 for i,geom in enumerate(s.from_wkb(g)):
  row=dict(zip(meta['fields'],[str(t[i]) for t in f]))
  loc=affine_transform(geom.intersection(s.box(*bbox)),[1,0,0,-1,-2645200,1249900])
  if not loc.is_empty:records.append([row,s.to_wkt(loc,rounding_precision=3)])
 print(len(records),records[0][0])
 json.dump(records,open(kind+'.json','w'))
