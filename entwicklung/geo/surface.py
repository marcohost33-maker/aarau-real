from pathlib import Path
from rasterio.features import rasterize
from rasterio import Affine
from shapely import from_wkt,Point
import numpy as np,json,gzip
from collections import Counter
def read(n):return [(r,from_wkt(g)) for r,g in json.load(open(n+'.json'))]
roads=read('STRASSE');land=read('BODENBEDECKUNG_WEST')
def shapes():
 for r,g in land:
  if 'Gewaesser' not in r['OBJEKTART'] and 'Fliess' not in r['OBJEKTART']:yield g,5
 for r,g in roads:
  if r['KUNSTBAUTE'] in ['Unterfuehrung','Tunnel','in/auf Gebaeude'] or r['OBJEKTART']=='Verbindung':continue
  w=float(r['OBJEKTART'].split('m')[0]) if 'm' in r['OBJEKTART'] else 6
  x,y=g.centroid.coords[0]
  kind=3 if (370<x<635 and 508<y<746 and r['STRNAME']!='Graben') or r['STRNAME']=='Bahnhofplatz' else 2 if r['BELAGSART']=='Natur' else 1
  yield g.buffer(w*.5,quad_segs=4),kind
 for r,g in land:
  if 'Gewaesser' in r['OBJEKTART'] or 'Fliess' in r['OBJEKTART']:yield g,4
arr=rasterize(list(shapes()),out_shape=(2400,3200),transform=Affine.scale(.5),dtype='uint8')
Path('surface.gz').write_bytes(gzip.compress(arr.tobytes(),6,mtime=0))
def chain(name,start,end):
 pts=[start];ids=[]
 while np.linalg.norm(np.subtract(pts[-1][:2],end))>.025:
  for r,g in roads:
   if r['STRNAME']!=name or r['UUID'] in ids:continue
   line=list(g.coords)
   if np.linalg.norm(np.subtract(line[-1][:2],pts[-1][:2]))<.02:line.reverse()
   if np.linalg.norm(np.subtract(line[0][:2],pts[-1][:2]))>.02:continue
   if line[-1][1]<line[0][1]:continue
   ids.append(r['UUID']);pts.extend(line[1:]);break
  else:raise RuntimeError(pts[-1])
 return [[round(x,3),round(z,3),round(y-350,3)] for x,z,y in pts]
main=chain('Küttigerstrasse',(322.976,267.806,370.316),(386.318,389.911))
main.insert(0,[318.964,260.445,20.182])
main+=chain('Zollrain',(386.318,389.911,371.856),(468.586,539.316))[1:]
main+=chain('Rathausgasse',(468.586,539.316,381.176),(532.26,684.75))[1:]
n=chain('Zurlindensteg',(753.604,48.591,365.986),(814.453,99.676))
s=chain('Zurlindensteg',(850.978,147.891,367.268),(899.849,257.024))
json.dump([main,n,s],open('axes.json','w'))
h=np.frombuffer(gzip.decompress(Path('city.gz').read_bytes()),dtype='<i2',count=480000,offset=8).reshape(600,800)/100
from scipy.ndimage import map_coordinates
z,x=np.ogrid[:2400,:3200]
hm=map_coordinates(h,np.broadcast_arrays(z/4-.375,x/4-.375),order=1,mode='nearest')
old=(hm<14.96)&(z*.5+.25<535)&(z*.5+.25<545-(x*.5+.25)*.245)
water=arr==4
d=dict(roads=len(roads),land=len(land),classes=np.bincount(arr.flatten()).tolist(),water_m2=water.sum()*.25,missed_m2=(~old&water).sum()*.25,excess_m2=(old&~water).sum()*.25,main_m=np.linalg.norm(np.diff(main,axis=0),axis=1).sum())
print(d);json.dump(d,open('surface-stats.json','w'),indent=2)
print(main,n,s)
