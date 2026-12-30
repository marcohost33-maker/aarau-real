import shapely as s,numpy as np,json,gzip,sys
from shapely.affinity import affine_transform
from pyogrio.raw import read
from pathlib import Path
from rasterio.features import rasterize
from rasterio import Affine
from collections import Counter
from math import atan2
root=Path(sys.argv[1] if len(sys.argv)>1 else '.')
bbox=(2638920,1243900,2655080,1255000)
def rows(name):
 m,_,g,f=read(root/(name+'.shp'),bbox=bbox,encoding='utf8')
 for i,p in enumerate(s.from_wkb(g)):
  if not p.intersects(s.box(*bbox)):continue
  yield {k:str(a[i]) for k,a in zip(m['fields'],f)},affine_transform(p,[1,0,0,-1,-2645200,1249900])
roads=list(rows('STRASSE'))
land=list(rows('BODENBEDECKUNG_WEST'))
print(len(roads),len(land),Counter(r['OBJEKTART']for r,g in roads),Counter(r['KUNSTBAUTE']for r,g in roads),flush=True)
def width(r):
 k=r['OBJEKTART']
 return float(k.split('m')[0]) if 'm' in k else 6
def available(r):return r['KUNSTBAUTE'] not in ['Unterfuehrung','Tunnel','in/auf Gebaeude'] and r['OBJEKTART']!='Verbindung'
def water(r):return 'Gewaesser' in r['OBJEKTART'] or 'Fliess' in r['OBJEKTART']
def shapes():
 for r,g in land:
  if not water(r):yield g,5
 for r,g in roads:
  if available(r):yield g.buffer(max(1.9,width(r)/2),quad_segs=3),2 if r['BELAGSART']=='Natur' else 1
 for r,g in land:
  if water(r):yield g,4
arr=rasterize(list(shapes()),out_shape=(2775,4040),transform=Affine(4,0,-6280,0,4,-5100),dtype='uint8')
Path('land.gz').write_bytes(gzip.compress(arr.tobytes(),8,mtime=0))
if '--mask-only' in sys.argv:sys.exit(0)
poly={v['id']:s.from_wkt(v['shape']) for v in json.load(open('borders.json'))}
lookup={r['NAME']:p for r,p in rows('SIEDLUNGSNAME_ZENTRUM')}
stops=[]
for name,key in zip(['Aarau','Küttigen','Biberstein','Buchs AG','Suhr','Unterentfelden','Eppenberg','Erlinsbach SO','Erlinsbach','Rupperswil','Aarau Rohr','Rombach','Wöschnau','Oberentfelden','Schönenwerd','Gränichen','Hunzenschwil'],[4001,4008,4002,4003,4012,4013,2574,2503,4005,4206,4001,4008,2574,0,0,0,0]):
 c=lookup[name];options=[]
 for r,g in roads:
  if (not available(r) or width(r)<3 or r['STRNAME']=='None' or r['BELAGSART']!='Hart' or g.length<15 or r['KUNSTBAUTE']!='Keine' or r['OBJEKTART'].startswith('Auto')):continue
  if c.distance(g)>340:continue
  d=np.clip(g.project(c),5,g.length-5);q=g.interpolate(d)
  if key and not poly[key].contains(q):continue
  a,b=[g.interpolate(d+j) for j in [-4,4]]
  opts=[round(q.x,2),round(q.y,2),round(atan2(b.x-a.x,a.y-b.y),4),r['STRNAME']]
  options.append((c.distance(q)+25*(width(r)<4)+max(0,35-g.length),opts))
 print(name,key,round(c.x),round(c.y),sorted(options)[:1],flush=True)
 stops.append([name,key,round(c.x),round(c.y),[v for _,v in sorted(options)[:8]]])
Path('centres.json').write_text(json.dumps(stops,ensure_ascii=False))
bridges=[]
for r,g in roads:
 if r['KUNSTBAUTE']!='Bruecke' or g.geom_type!='LineString':continue
 if g.length<5 or g.length>1000 or not g.has_z:continue
 if g.intersects(s.box(-1,-1,1601,1201)):continue
 if not g.intersects(s.box(-6200,-5100,9800,5900)):continue
 bridges.append([width(r),[[round(x,2),round(z,2),round(y-350,2)] for x,z,y in g.coords]])
print('bridges',len(bridges))
Path('spans.json').write_text(json.dumps(bridges))
