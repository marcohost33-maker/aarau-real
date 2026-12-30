"""TLM polygons at half-metre sample spacing near regional banks, sparse storage."""
import gzip,struct,sys,json,hashlib
from pathlib import Path
from pyogrio.raw import read
from rasterio.features import rasterize
from rasterio import Affine
import shapely as sh,numpy as np
bbox=(2638920,1243900,2655080,1255000)
m,_,g,f=read(Path(sys.argv[1])/'BODENBEDECKUNG_WEST.shp',bbox=bbox,encoding='utf8')
rows=[sh.from_wkb(p) for p,k in zip(g,f[list(m['fields']).index('OBJEKTART')])if 'Gewaesser' in k or 'Fliess' in k]
tree=sh.STRtree(rows);data=bytearray()
counter=0;area=0
for row in range(0,174,4):
 n=1255000-row*64
 sel=[rows[k]for k in tree.query(sh.box(2638920,n-256,2655080,n))]
 if not sel:continue
 a=rasterize([(obj,1) for obj in sel],out_shape=(512,253*128),transform=Affine(.5,0,2638920,0,-.5,n),dtype='uint8')
 a[:,32320:]=0
 if row*128+512>22200:a[22200-row*128:]=0
 tiles=a.reshape(4,128,253,128).transpose(0,2,1,3).reshape(-1,128,128)
 for k in np.where(tiles.any(axis=(1,2)))[0]:
  data+=struct.pack('<H',row*253+k)+np.packbits(tiles[k],bitorder='little').tobytes()
  counter+=1;area+=int(tiles[k].sum())*.25
Path('shore.gz').write_bytes(gzip.compress(data,9,mtime=0))
stats=dict(records=len(rows),tiles=counter,area=area,sha256=hashlib.sha256(data).hexdigest())
Path('shore.json').write_text(json.dumps(stats,indent=1))
print(stats)
