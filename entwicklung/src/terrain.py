import numpy as np, rasterio as rio,glob
from rasterio.merge import merge
from rasterio.enums import Resampling
from pathlib import Path
for code,res,n in [('a',2,'dtm'),('i',1600/4096,'ortho')]:
 a,transform=merge(sorted(glob.glob('swiss'+code+'*.tif')),bounds=(2645200,1248700,2646800,1249900),res=res,resampling=Resampling.average)
 print(n,a.shape,a.min(),a.max(),transform)
 if code=='a':
  np.save('dtm.npy',a[0])
  Path('dtm.bin').write_bytes(np.rint((a[0]-350)*100).astype('<i2').tobytes())
 else:
  with rio.open('ortho.webp','w',driver='WEBP',count=3,width=4096,height=3072,dtype='uint8',quality=86) as ds:ds.write(a[:3])
