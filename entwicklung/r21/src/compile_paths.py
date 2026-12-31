"""Reject misplaced, untested or incomplete offline suggestions at build time."""
import json,hashlib,math
from pathlib import Path
def compile_paths(include_side=True):
 if not __debug__:raise RuntimeError("Use Python without -O")
 def load(f):return json.loads(Path(f).read_bytes())
 original=load('spans18.json')
 keys={(k,*v[:4],dict(original['cases'][ord(k[0])-65])[v[2]]) for k,r in original['results'].items()for v in r['exceptions']}
 routes=load('transfer/wege.json')['results']
 assert len(keys)==len(routes)==749 and {tuple(r['key'])for r in routes}==keys
 add=load('transfer/neighbours.json')['results']
 assert len(add)==4
 out=[]
 for i,row in enumerate(routes+add):
  path=row['path']
  assert path[0]==row['a']and path[-1]==row['b'] and len(path)<=32 and row['n']==24 and 0<=row['peak']<.005
  assert all(len(p)==2 and all(math.isfinite(v) for v in p)for p in path)
  edges=[math.dist(a,b)for a,b in zip(path,path[1:])]
  assert min(edges)>1e-6 and math.isclose(sum(edges),row['total']) and math.isclose(math.dist(path[0],path[-1]),row['dist'])
  out.append(dict(key=row['key'],path=path,total=row['total'],dist=row['dist'],extra=i>=749))
 assert len(set(tuple(v['key'])for v in out))==753
 if include_side:
  lookup={tuple(v['key']):i for i,v in enumerate(out[:749])}
  seen=set()
  for v in load('parallel-paths19.json')['rows']:
   off=v['off']
   key=tuple(v['key'])
   assert key in lookup and off in (-.05,.05) and (key,off)not in seen
   seen.add((key,off))
   base=out[lookup[key]]
   (x,z),(u,w)=base['path'][0],base['path'][-1]
   dx,dz=(w-z)*-off/base['dist'],(u-x)*off/base['dist']
   path=v['path']
   assert 2<=len(path)<=32 and all(len(p)==2 and all(math.isfinite(a) for a in p)for p in path)
   assert math.dist(path[0],[x+dx,z+dz])<1e-8 and math.dist(path[-1],[u+dx,w+dz])<1e-8
   edges=[math.dist(a,b)for a,b in zip(path,path[1:])]
   assert min(edges)>1e-6 and not v['test']['failures'] and v['test']['peak']<.005
   out.append(dict(key=v['key'],path=path,total=sum(edges),dist=math.dist(path[0],path[-1]),extra=False,off=off,parent=lookup[key]))
  assert len(seen)==64 and len({key for key,off in seen})==32
  out.extend(additional(load))
 return json.dumps(out,separators=(',',':'),allow_nan=False)

def additional(load):
 # Immutable IDs 818…1025 and 1026…1232. Link each candidate to its
 # original exception and both endpoints before accepting a revised route.
 replacements=load('report21/plan0.json')['rows']
 fixed={tuple(r['key']):r for r in replacements}
 assert len(fixed)==len(replacements)
 out=[];seen=set()
 for name,ref,n,group in [('refined20','holdout20',208,'K'),('reserve-paths20','reserve20',207,'P')]:
  old=load(name+'.json');suite=load(ref+'.json')
  angles=dict(suite['cases'])
  keys=suite['results'][1]['strict']['exceptions']
  assert len(old['rows'])==len(keys)==n and old['sha256']==suite['results'][1]['sha256']
  assert not old['errors'] and len(old['checks'])==4*n
  assert {(i,r,f) for i,r,f,_,done,err in old['checks']if done and 0<=err<.005}=={(i,r,f)for i in range(n)for r in [True,False]for f in [True,False]}
  for v,case in zip(old['rows'],keys,strict=True):
   key=v['key'];k=tuple(key)
   assert key==['Ks',*case[:4],angles[case[2]]] and k not in seen
   seen.add(k)
   row=fixed.pop(k,v);ps=row['path']
   assert row['n']==24 and 0<=row['peak']<.005 and 2<=len(ps)<=32
   assert ps[0]==v['a']==row['a']and ps[-1]==v['b']==row['b']
   assert all(len(p)==2 and all(type(x) in [float,int] and math.isfinite(x)for x in p) for p in ps)
   legs=[math.dist(a,b)for a,b in zip(ps,ps[1:])]
   length=sum(legs);direct=math.dist(ps[0],ps[-1])
   assert min(legs)>1e-6 and direct>1e-6 and math.isclose(length,row['total']) and math.isclose(direct,row['dist'])
   out.append(dict(key=key,path=ps,total=length,dist=direct,extra=False,series=group,replanned=row is not v))
 assert not fixed and len(out)==415
 return out
