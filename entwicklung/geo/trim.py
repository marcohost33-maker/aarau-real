"""Find street-facing long wall edges near Rathausgasse, excluding roof facets."""
import numpy as np, json, math
from shapely import LineString,Point
from pathlib import Path
axis=LineString(np.asarray(json.load(open('axes.json'))[0])[24:,:2])
raw=json.load(open('raw.json'))
features=[]
for uid,kind,x,z,n,m in json.load(open('model-index.json')):
 if kind!=1 or axis.distance(Point(x,z))>36:continue
 found={}
 for r in raw[uid]['WallSurface']:
  p=np.array(r[0]);E=p[:,[0,2]]
  d=((E[:,None]-E[None])**2).sum(axis=2)
  i,j=np.unravel_index(d.argmax(),d.shape)
  u,v=E[i],E[j];w=np.linalg.norm(u-v)
  if not 3.3<w<30:continue
  c=(u+v)*.5
  pt=Point(c);q=axis.interpolate(axis.project(pt))
  delta=np.asarray(q.coords[0])-c;gap=np.linalg.norm(delta)
  if not 3<gap<9.9 or abs(delta@(v-u))/gap/w>.29:continue
  dy=np.array([-(v-u)[1],(v-u)[0]])/w
  if dy@delta<0:dy=-dy
  a,b=sorted((tuple(u),tuple(v)))
  floor=axis.project(pt)/axis.length*1.85+32.5
  # A gable apex must never carry a horizontal cornice.
  heights=[]
  for endpoint in (u,v):
   ys=[vertex[1] for poly in raw[uid]['WallSurface'] for vertex in poly[0] if abs(vertex[0]-endpoint[0])<.04 and abs(vertex[2]-endpoint[1])<.04 and vertex[1]>floor+7.5]
   if ys:heights.append(min(ys))
  if len(heights)!=2:continue
  eave=min(heights)-.38
  if eave-floor<8 or eave-floor>25:continue
  key=(a,b)
  if key in found and found[key][-1]>eave:continue
  found[key]=[*a,*b,*dy,floor,eave]
 for f in found.values():features.append(np.round(f,3).tolist())
accepted=[];segments=[]
for r in sorted(features,key=lambda r:-math.hypot(r[0]-r[2],r[1]-r[3])):
 line=LineString([r[:2],r[2:4]])
 if any(line.intersection(s.buffer(.42,cap_style=2)).length>.4 for s in segments):continue
 accepted.append(r);segments.append(line)
features=accepted
Path('fronts.json').write_text(json.dumps(features))
print(len(features),features[:3])
