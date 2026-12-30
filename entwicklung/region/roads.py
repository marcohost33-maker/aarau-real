from pathlib import Path
from pyogrio.raw import read
from shapely import from_wkb,simplify
import numpy as np, gzip, struct,sys
m,_,g,f=read(Path(sys.argv[1] if len(sys.argv)>1 else '.')/'STRASSE.shp',bbox=(2638920,1243900,2655080,1255000),encoding='utf8')
def val(k):return f[list(m['fields']).index(k)]
kind,valb,cover=val('OBJEKTART'),val('KUNSTBAUTE'),val('BELAGSART')
blob=bytearray()
for i,line in enumerate(simplify(from_wkb(g),.18)):
 if valb[i] in ['Tunnel','Unterfuehrung','in/auf Gebaeude'] or kind[i]=='Verbindung':continue
 w=int(kind[i].split('m')[0]) if 'm' in kind[i] else (10 if kind[i]=='Autobahn' else 6)
 for obj in (line.geoms if line.geom_type=='MultiLineString' else [line]):
  a=np.asarray(obj.coords)
  if len(a)<2:continue
  p=np.rint((a[:,:2]-[2645200,1249900])*[4,-4])
  assert p.min()>-32768 and p.max()<65536
  p[:,0]+=25120;p[:,1]+=20400
  if p.max()>=65536 or p.min()<0:
   p=np.clip(p,0,65535)
  blob+=struct.pack('<BBH',w,int(cover[i]=='Natur'),len(p))+p.astype('<u2').tobytes()
Path('roads.gz').write_bytes(gzip.compress(blob,7,mtime=0))
print(len(blob))
