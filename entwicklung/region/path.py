import heapq,math,json,itertools
from pathlib import Path
from collections import defaultdict,Counter
graph=defaultdict(list)
for n,w,k,uid,pts in json.load(open('north-roads.json')):
 if k not in ['Keine','Bruecke','k_W'] or w in ['Verbindung','Autobahn','Einfahrt','Ausfahrt']:continue
 for a,b in zip(pts,pts[1:]):
  cost=math.dist(a[:2],b[:2])*(1 if n in ['Küttigerstrasse','Hauptstrasse','Bibersteinerstrasse','Neue Stockstrasse','Rombachstrasse'] else 1.6 if n!='None' else 2.4)
  graph[tuple(a)].append((cost,tuple(b),n,uid));graph[tuple(b)].append((cost,tuple(a),n,uid))
def route(u,v):
 a,b=[min(graph,key=lambda p:math.dist(p[:2],c)) for c in [u,v]]
 queue=[(0,a)];seen=set();pred={}
 while queue:
  cost,t=heapq.heappop(queue)
  if t in seen:continue
  seen.add(t)
  if t==b:break
  for step,r,n,uid in graph[t]:
   new=cost+step
   if r not in seen and (r not in pred or new<pred[r][0]):
    pred[r]=new,t,n,uid;heapq.heappush(queue,(new,r))
 rows=[]
 while b!=a:
  _,t,n,uid=pred[b];rows.append((b,n,uid));b=t
 rows.append((a,*rows[-1][1:]))
 return rows[::-1]
rows=route([318.964,260.445],[462.286,-344.837])
cut=len(rows)-1
rows+=route([462.286,-344.837],[810.031,-1878.716])[1:]
print(len(rows),rows[0],rows[cut],rows[-1],Counter(a[1] for a in rows),sum(math.dist(a[0][:2],b[0][:2])for a,b in zip(rows,rows[1:])))
Path('walk.json').write_text(json.dumps(dict(points=[a[0][:2] for a in rows],cut=cut,refs=list(dict.fromkeys(r[2]for r in rows))),ensure_ascii=False))
