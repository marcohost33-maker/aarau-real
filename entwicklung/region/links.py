from collections import defaultdict,Counter
from pathlib import Path
from pyogrio.raw import read
import numpy as np,shapely as s,json,math,sys
raw=Path(sys.argv[1] if len(sys.argv)>1 else '.')
m,_,g,f=read(raw/'STRASSE.shp',bbox=(2638950,1243950,2655050,1255050),encoding='utf8')
def field(k):return f[list(m['fields']).index(k)]
names,kind,how,uid=[field(k) for k in ['STRNAME','OBJEKTART','KUNSTBAUTE','UUID']]
neighbours=defaultdict(list);north=[];backup={}
for i,obj in enumerate(s.from_wkb(g)):
 if obj.geom_type!='LineString':continue
 a=np.asarray(obj.coords)
 q=np.round((a[:,[0,1,2]]-[2645200,1249900,350])*[1,-1,1],3)
 if obj.intersects(s.box(2645250,1249560,2646370,1251980)):north.append([str(names[i]),str(kind[i]),str(how[i]),str(uid[i]),q.tolist()])
 for p in [q,q[::-1]]:
  key=tuple(p[0])
  if how[i]=='Bruecke':
   def loc(a):
    x,y,h=map(float,a)
    return round(x-2645200,2),round(1249900-y,2),round(h-350,2)
   start=0 if p is q else -1
   backup[loc(a[start]),loc(a[-1-start])]=(i,key)
  if how[i] in ('Keine','Treppe','k_W','Verkehrsinsel','Bruecke','Gedeckte Bruecke') and kind[i]!='Verbindung':neighbours[key].append((i,p))
def unit(a):return a/(np.linalg.norm(a)+1e-12)
def extend(points):
 first,last=tuple(points[0]),tuple(points[-1]);match=backup.get((first,last))
 if match is None:return [None,[]]
 source,first=match
 direction=unit(np.subtract(points[0][:2],points[1][:2]))
 dest=first;result=[];dist=0;used={source}
 for _ in range(14):
  choices=[]
  for i,p in neighbours.get(dest,[]):
   if i in used:continue
   a=p[min(2,len(p)-1),:2]-p[0,:2];cos=direction@unit(a)
   if cos<-.12:continue
   choices.append((cos+.34*(names[i]==names[source] and names[i]!=None)+.19*(kind[i]==kind[source]),i,p))
  if not choices:break
  _,i,p=max(choices,key=lambda c:c[0])
  if how[i] in ('Bruecke','Gedeckte Bruecke'):break
  used.add(i)
  for a,b in zip(p,p[1:]):
   d=np.linalg.norm((b-a)[:2])
   if d<.01:continue
   if dist+d>=26:
    result.append(np.round(a+(b-a)*(26-dist)/d,3).tolist());dist=26;break
   dist+=d;result.append(b.tolist())
  if dist>=25.99:break
  dest=tuple(p[-1]);direction=unit(p[-1,:2]-p[-2,:2])
 return [str(uid[source]),result]
spans=json.load(open('spans.json'))
out=[[extend(p),extend(p[::-1])] for _,p in spans]
print('match',Counter(a[0] is not None for row in out for a in row),'link',Counter(bool(a[1]) for row in out for a in row))
Path('connections.json').write_text(json.dumps(out,separators=(',',':')))
Path('north-roads.json').write_text(json.dumps(north,ensure_ascii=False))
