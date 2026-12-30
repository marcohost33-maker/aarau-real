import numpy as np,rasterio as rio,glob,json,struct,gzip,hashlib
from rasterio.merge import merge
from rasterio.enums import Resampling
from rasterio.features import rasterize
from scipy.ndimage import maximum_filter, gaussian_filter, binary_dilation
from pathlib import Path
def mosaic(glb,bounds,res):
 return merge(sorted(glob.glob(glb)),bounds=bounds,res=res,resampling=Resampling.average)[0]
far=(2643000,1246000,2649000,1252000)
h=mosaic('farfield/h*.tif',far,20)[0]
assert h.min()>250
a=mosaic('farfield/i*.tif',far,6000/1536)
with rio.open('horizon.webp','w',driver='WEBP',count=3,width=1536,height=1536,dtype='uint8',quality=76) as d:d.write(a[:3])
dtm=np.load('dtm.npy')-350
dsm=mosaic('dsm*.tif',(2645200,1248700,2646800,1249900),2)[0]-350
raw=json.load(open('raw.json'))
mesh=bytearray()
n=nr=nw=dup=0
polys=[];seen=set();index=[]
landmarks=json.loads(Path(__file__).with_name('landmarks.json').read_text())
if not set(landmarks).issubset(raw):raise ValueError('Fehlende Referenzgebäude')
for uid,v in raw.items():
 if any(len(r)!=1 or len(r[0])!=3 for faces in v.values() for r in faces):raise ValueError('Keine einfache Triangulierung '+uid)
 r,w,g=[np.array([p[0] for p in v.get(k+'Surface',[])],dtype=float).reshape(-1,3,3) for k in ('Roof','Wall','Ground')]
 p=np.concatenate((r,w)).reshape(-1,3)
 if not len(p):continue
 x,y,z=p.mean(0)
 if not(0<x<1600 and 0<z<1200):continue
 key=tuple(np.round(np.r_[p.min(0),p.max(0)],2))
 if key in seen:raise ValueError('Objekte mit gleichen Hüllmassen prüfen '+uid)
 seen.add(key)
 kind=1 if 340<x<645 and 460<z<775 else 0
 kind=landmarks.get(uid,kind)
 t=dtm[(p[:,2]//2).astype(int).clip(0,599),(p[:,0]//2).astype(int).clip(0,799)]
 floor=max(p[:,1].min(),float(np.median(t)))
 data=np.rint((p+[128,0,128])*[32,100,32])
 assert data.min()>=0 and data.max()<65536
 mesh+=struct.pack('<HHHH',kind,round(floor*100),len(r),len(w))+data.astype('<u2').tobytes()
 for face in g:polys.append({'type':'Polygon','coordinates':[face[:,[0,2]].tolist()]})
 index.append([uid,kind,round(x,2),round(z,2),len(r),len(w)])
 n+=1;nr+=len(r);nw+=len(w)
mask=rasterize(polys,out_shape=(2400,3200),transform=rio.Affine.scale(.5),dtype='uint8')
with rio.open('ortho.webp') as ds:rgb=ds.read(out_shape=(3,600,800),resampling=Resampling.average).astype(float)
green=(rgb[1]>rgb[0]*1.045)&(rgb[1]>rgb[2]*1.05)
height=gaussian_filter((dsm-dtm),.78)
tops=(maximum_filter(height,4)==height)&green&(height>3.5)&(height<39)&~binary_dilation(mask.reshape(600,4,800,4).max(axis=(1,3)),iterations=1)
trees=np.array([[x*2+1,z*2+1,round(height[z,x]*100)] for z,x in np.argwhere(tops) if not (300<x*2<425 and 254<z*2<441 and abs(x*2-320-(z*2-260)*.5)<13)],dtype='<u2')
blob=struct.pack('<II',n,len(trees))+Path('dtm.bin').read_bytes()+np.rint((h-350)*10).astype('<i2').tobytes()+np.packbits(mask,bitorder='little').tobytes()+trees.tobytes()+mesh
Path('city.gz').write_bytes(gzip.compress(blob,6,mtime=0))
json.dump(index,open('model-index.json','w'))
s=dict(objects=n,roofTriangles=nr,wallTriangles=nw,duplicateBounds=dup,trees=len(trees),bytes=len(blob),maskPixels=int(mask.sum()))
json.dump(s,open('stats.json','w'),indent=2);print(s)
np.save('mask.npy',mask)
