"""swissTLM3D crown locations and local 2 m swissALTI3D heights. Regional area outside R2 only."""
from pyogrio.raw import read
import numpy as np,shapely as sh,gzip,hashlib,json,sys,rasterio as rio
from pathlib import Path
from collections import Counter
root=Path(sys.argv[1])
m,_,g,f=read(root/'EINZELBAUM_WEST.shp',bbox=(2638920,1243900,2655080,1255000),encoding='utf8')
print(len(g),m['fields'],flush=True)
xyz=sh.get_coordinates(sh.from_wkb(g),include_z=True);assert len(xyz)==len(g)
x,y,h=xyz.T
X=x-2645200;Z=1249900-y
terrain=np.full(len(x),np.nan)
for i,j in sorted(set(zip(x.astype(int)//1000,y.astype(int)//1000))):
 a=((x//1000)==i)&((y//1000)==j)
 with rio.open(f'tiles/h{i}-{j}.tif')as d:
  data=d.read(1)
  terrain[a]=data[np.clip(((d.bounds.top-y[a])/2).astype(int),0,499),np.clip(((x[a]-d.bounds.left)/2).astype(int),0,499)]
height=h-terrain
print(np.percentile(height,[0,5,50,95,100]),flush=True)
a=np.rint((X+6280)*4).astype(int);b=np.rint((Z+5100)*4).astype(int)
land=np.frombuffer(gzip.decompress(Path('land.gz').read_bytes()),'u1').reshape(2775,4040)
keep=(a>=0)&(a<64640)&(b>=0)&(b<44400)&~((a>=25120)&(a<31520)&(b>=20400)&(b<25200))
keep&=(height>=4)&(height<=43)&np.isfinite(height)
cover=land[b.clip(0,44399)//16,a.clip(0,64639)//16]
print(Counter(cover[keep]))
keep&=cover==0
rows=np.stack([a[keep],b[keep],np.rint(height[keep]*10)],axis=1).astype('<u2')
rows=rows[np.lexsort((rows[:,0],rows[:,1]))]
raw=rows.tobytes()
Path('canopy.gz').write_bytes(gzip.compress(raw,9,mtime=0))
import zipfile
out=dict(points=len(g),n=len(rows),quantization=[.25,.25,.1],sha256=hashlib.sha256(raw).hexdigest(),min=float(rows[:,2].min()/10),median=float(np.median(rows[:,2])/10),max=float(rows[:,2].max()/10))
print(out)
Path('canopy.json').write_text(json.dumps(out,indent=1))
