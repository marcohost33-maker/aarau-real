from pathlib import Path
import rasterio as rio,numpy as np,gzip,json
from rasterio.enums import Resampling
import scipy.ndimage as nd
h=np.empty((5550,8080),np.float32)
im=np.empty((3,2775,4040),np.uint8)
for i in range(-1,17):
 for j in range(12):
  name=str(2639+i)+'-'+str(1254-j)+'.tif'
  x=max(0,i*500+40);z=j*500;left=max(0,-i*500-40)
  W=min(500-left,8080-x);H=min(500,5550-z)
  with rio.open('tiles/h'+name) as d:
   assert d.bounds.left==1000*(i+2639) and d.bounds.bottom==1000*(1254-j)
   h[z:z+H,x:x+W]=d.read(1)[:H,left:left+W]
  with rio.open('tiles/i'+name) as d:im[:,z//2:(z+H)//2,x//2:(x+W)//2]=d.read(out_shape=(3,250,250),resampling=Resampling.average)[:3,:H//2,left//2:(left+W)//2]
print(h.min(),h.max(),im.shape)
assert h.min()>300 and h.max()<1100
with rio.open('region.webp','w',driver='WEBP',count=3,width=4040,height=2775,dtype='uint8',quality=79) as dest:dest.write(im)
grid=np.mgrid[0:5551:5,0:8081:5]-.5
dt=np.rint((nd.map_coordinates(h,grid,order=1,mode='nearest')-350)*10).astype('<i2')
dt[:,1:]=dt[:,1:]-dt[:,:-1]
Path('relief.gz').write_bytes(gzip.compress(dt.tobytes(),6,mtime=0))
