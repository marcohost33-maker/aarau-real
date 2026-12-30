import pyogrio as o,shapely as s,json,numpy as np
from shapely.affinity import affine_transform
from pathlib import Path
m,_,w,f=o.raw.read('b26.zip',layer=1,bbox=(2635000,1239000,2656000,1259000))
def col(k):return f[list(m['fields']).index(k)]
a=s.force_2d(s.from_wkb(w))
names=col('NAME')
city=a[list(names).index('Aarau')]
cells=[]
for i,p in enumerate(a):
 length=p.boundary.intersection(city.boundary).length
 if p.intersects(city):
  print(names[i],length,p.area/1e6,p.bounds)
 if length<1:continue
 local=affine_transform(p,[1,0,0,-1,-2645200,1249900])
 cells.append(dict(name=names[i],id=int(col('BFS_NUMMER')[i]),area=p.area,length=0 if names[i]=='Aarau' else length,shape=s.to_wkt(local,rounding_precision=3)))
print(s.union_all(a[s.intersects(a,city)]).bounds)
Path('borders.json').write_text(json.dumps(sorted(cells,key=lambda c:c['id']),ensure_ascii=False))
