"""Encode actual triangulated roofs and walls in 250 m cells. No invented building heights."""
import numpy as np,shapely as s,zipfile,json,gzip,struct,re
from pathlib import Path
from collections import defaultdict,Counter
from concurrent.futures import ProcessPoolExecutor
mun=json.load(open('borders.json'))
polys=[s.from_wkt(r['shape']) for r in mun]
zone=s.union_all(polys).buffer(450)
for x,z in [(741,4745),(-2622,3017),(4673,4246),(6519,1522)]:zone=zone.union(s.Point(x,z).buffer(1180))
s.prepare(zone)
for p in polys:s.prepare(p)
known={a[0] for a in json.load(open('model-index.json'))}
def parse(path):
 out=[];stats=Counter()
 with zipfile.ZipFile(path) as archive,archive.open(archive.namelist()[0]) as f:
  b=b''
  while c:=f.read(4194304):
   parts=(b+c).split(b'</bldg:Building>');b=parts.pop()
   for v in parts:
    m=re.search(rb'<gml:posList>([^<]+)',v)
    if not m:continue
    x,y,h=map(float,m[1].split()[:3])
    if not s.intersects_xy(zone,x-2645200,1249900-y):continue
    uid=re.search(rb'<bldg:Building gml:id="(.*?)"',v)[1].decode()
    if uid in known:continue
    kinds={b'Roof':[],b'Wall':[]}
    for typ,vv in re.findall(rb'<bldg:(Roof|Wall)Surface [^>]*>(.*?)</bldg:\1Surface>',v,re.S):
     kinds[typ].extend(re.findall(rb'<gml:posList>([^<]+)',vv))
    if not any(kinds.values()):stats['empty']+=1;continue
    pts=np.fromstring(b' '.join(kinds[b'Roof']+kinds[b'Wall']),sep=' ')
    if pts.size!=12*sum(map(len,kinds.values())):stats['unhandled']+=1;continue
    pts=pts.reshape(-1,4,3)[:,:3,[0,2,1]].reshape(-1,3)
    pts=(pts-[2645200,350,1249900])*[1,1,-1]
    x,_,z=pts.mean(0)
    if not(-6200<x<9800 and -5100<z<5900):continue
    i=int((x+6200)//250);j=int((z+5100)//250)
    base=np.array([i*250-6200,0,j*250-5100])
    p=np.rint((pts-base)*8)
    assert p.min()>-32768 and p.max()<32768
    p=p.astype('<i2')
    vertices={};indices=[]
    for k in range(0,len(p),3):
     tri=[vertices.setdefault(q.tobytes(),len(vertices)) for q in p[k:k+3]]
     indices.extend(tri)
    n=len(vertices);nr=len(kinds[b'Roof']);nw=len(kinds[b'Wall'])
    assert max(n,nr,nw)<65536
    raw=struct.pack('<HHH',n,nr,nw)+b''.join(vertices.keys())+np.asarray(indices,dtype='u1' if n<=256 else '<u2').tobytes()
    town=next((r['id'] for r,poly in zip(mun,polys) if s.intersects_xy(poly,x,z)),0)
    out.append((uid,j*64+i,town,nr,nw,raw))
 print(path,len(out),stats,flush=True)
 return out,stats
if __name__=='__main__':
 cells=defaultdict(list);seen=set();counts=Counter();stats=Counter();index=[]
 with ProcessPoolExecutor(3) as pool:
  for group,extra in pool.map(parse,sorted(Path('tiles').glob('*.zip'))):
   stats+=extra
   for uid,k,town,nr,nw,raw in group:
    if uid in seen:stats['dup']+=1;continue
    seen.add(uid);cells[k].append(raw);counts[town]+=1
    stats['roof']+=nr;stats['wall']+=nw;index.append((uid,k,town))
 stats['cells']=len(cells);stats['objects']=len(seen)
 assert len(seen)>16000 and stats['unhandled']==0
 payload=b''.join(struct.pack('<HHI',k,len(a),sum(map(len,a)))+b''.join(a) for k,a in sorted(cells.items()))
 Path('region.gz').write_bytes(gzip.compress(payload,6,mtime=0))
 Path('regional-index.gz').write_bytes(gzip.compress(json.dumps(index).encode(),6,mtime=0))
 Path('inventory.json').write_text(json.dumps(dict(summary=stats,counts=counts),indent=2))
 print(stats,counts,len(payload))
