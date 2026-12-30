"""Standalone validation of cell indexes, quantized geometry, metadata and coverage."""
from pathlib import Path
import gzip,json,struct,math
from collections import Counter
from hashlib import sha256
def read(n):return json.loads(Path(n+'.json').read_bytes())
a=read('atlas');inventory=read('inventory')
assert inventory==a['stats']
cities=read('borders')
assert {c['id'] for c in cities}=={4001,4002,4003,4005,4008,4012,4013,4206,2574,2503}
assert abs(sum(c['length'] for c in cities)-23576.475)<.01
assert abs(sum(c['area'] for c in cities)-73910471.78)<.01
region=json.loads(gzip.decompress(Path('regional-index.gz').read_bytes()))
known=read('model-index')
assert len(set(r[0] for r in region+known))==len(region)+len(known)==30002
assert Counter(str(r[2]) for r in region)==inventory['counts']
n=0;walls=0;roofs=0;seen={};raw=gzip.decompress(Path('region.gz').read_bytes());o=0
while o<len(raw):
 k,count,size=struct.unpack_from('<HHI',raw,o);o+=8
 assert k not in seen and 0<=k<64*44
 seen[k]=count;end=o+size
 for i in range(count):
  v,r,w=struct.unpack_from('<HHH',raw,o);o+=6
  assert v>=3 and r+w>0
  o+=v*6
  fmt='H' if v>256 else 'B'
  idx=struct.unpack_from('<'+str(3*(r+w))+fmt,raw,o)
  assert max(idx)<v
  o+=len(idx)*(2 if v>256 else 1)
  n+=1;walls+=w;roofs+=r
 assert o==end
assert n==len(region) and seen==Counter(r[1] for r in region)
assert (roofs,walls)==(470791,1031347)
assert len(gzip.decompress(Path('relief.gz').read_bytes()))==1617*1111*2
land=gzip.decompress(Path('land.gz').read_bytes())
assert len(land)==11211000 and set(land)=={0,1,2,4,5}
roads=gzip.decompress(Path('roads.gz').read_bytes());o=nr=0
while o<len(roads):
 w,nat,N=struct.unpack_from('<BBH',roads,o);assert 0<w<=12 and nat<2 and N>=2
 o+=4+4*N;nr+=1
assert o==len(roads)
assert len(read('region/sources'))==453 and set(read('region/sources'))==set(read('region/checks'))
assert len(a['centres'])==17 and len(a['spans'])==377
print(n,len(seen),roofs,walls,nr,'Region und Datenintegrität OK')
for name in ['shore','canopy']:
 meta=read(name);raw=gzip.decompress(Path(name+'.gz').read_bytes())
 assert sha256(raw).hexdigest()==meta['sha256']
 if name=='shore':
  assert len(raw)==meta['tiles']*2050
  ids={struct.unpack_from('<H',raw,k)[0] for k in range(0,len(raw),2050)}
  assert len(ids)==2125 and max(ids)<174*253
 else:
  assert len(raw)==meta['n']*6
  for x,z,y in struct.iter_unpack('<HHH',raw):
   assert x<64640 and z<44400 and 40<=y<=430
   assert not (25120<=x<31520 and 20400<=z<25200)
print('Uferkacheln und Kronenpunkte geprüft.')
