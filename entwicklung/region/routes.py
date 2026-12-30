"""Route selection on the TLM network with iterative rejection by the actual browser collision model."""
import os,sys,json,math,heapq,hashlib
from collections import defaultdict
from pathlib import Path
import shapely as s,numpy as np
from pyogrio.raw import read
from playwright.sync_api import sync_playwright
src=Path(sys.argv[1]); html=Path(sys.argv[2]).resolve()
m,_,g,f=read(src/'STRASSE.shp',bbox=(2641500,1244500,2652700,1252400),encoding='utf8')
def field(k):return f[list(m['fields']).index(k)]
names,kinds,how,uid=[field(k) for k in ['STRNAME','OBJEKTART','KUNSTBAUTE','UUID']]
graph=defaultdict(dict);coords=[];ids={}
def node(p):
 q=tuple(p)
 if q not in ids:ids[q]=len(coords);coords.append(q)
 return ids[q]
for i,obj in enumerate(s.from_wkb(g)):
 if obj.geom_type!='LineString' or not obj.has_z or how[i] not in ['Keine','Bruecke','Gedeckte Bruecke','k_W','Verkehrsinsel'] or 'm' not in kinds[i]:continue
 if not kinds[i][0].isdigit():continue
 w=float(kinds[i].split('m')[0])
 pts=np.rint((np.asarray(obj.coords)-[2645200,1249900,350])*[1000,-1000,1000]).astype(int)
 a=node(pts[0])
 for p in pts[1:]:
  b=node(p)
  d=math.dist(coords[a][:2],coords[b][:2])*.001
  if d>.009 and abs(coords[a][2]-coords[b][2])<d*420+80:
   cost=d*(1+(.065 if not names[i] else 0)+(.045 if w<3 else 0)+(.15 if w>=8 else 0))
   graph[a][b]=graph[b][a]=(cost,i)
  a=b
points=[[int(x)/1000,int(z)/1000]for x,z,h in coords]
origin=ids[(519477,668199,34289)];print(len(points),len(graph),origin,flush=True)
starts=json.load(open('region/anchors.json'))
dest=[sorted(graph,key=lambda j:math.dist(points[j],p))[:120] for p in starts]
def build():
 dist={origin:0};prev={};q=[(0,origin)]
 while q:
  d,u=heapq.heappop(q)
  if d>dist[u]:continue
  for v,(cost,i) in graph[u].items():
   if d+cost<dist.get(v,math.inf):
    dist[v]=d+cost;prev[v]=u;heapq.heappush(q,(d+cost,v))
 result={}
 for j in range(2,len(dest)):
  v=min((i for i in dest[j] if i in prev),key=lambda i:math.dist(points[i],starts[j])+.015*dist[i],default=None)
  if v is None:continue
  arr=[v]
  while v!=origin:v=prev[v];arr.append(v)
  result[j]=arr[::-1]
 return result
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 tab=b.new_page(offline=True);tab.add_init_script('window.requestAnimationFrame=f=>window.step=f')
 tab.goto(html.as_uri(),timeout=90000);tab.wait_for_function('ready',polling=100,timeout=90000)
 assert not tab.evaluate('flat')
 known=set()
 for iteration in range(120):
  plans=build()
  todo=sorted(set((min(a,b),max(a,b))for r in plans.values()for a,b in zip(r,r[1:]))-known)
  if not todo:break
  bad=tab.evaluate('''rows=>{let fail=[];
   rows.forEach(([x,z,u,v],i)=>{
    let n=Math.ceil(hypot(u-x,v-z)/.028),last=ground(x,z);
    for(let j=0;j<=n;j++){
     let X=x+(u-x)*j/n,Z=z+(v-z)*j/n,h=ground(X,Z);
     if(!Number.isFinite(h)||!valid(X,Z)||abs(h-last)>.045){fail.push(i);break}
     last=h
    }
   });return fail}''',[points[a]+points[c]for a,c in todo])
  known.update(todo)
  print(iteration,len(plans),len(todo),len(bad),flush=True)
  for k in bad:
   u,v=todo[k];del graph[u][v];del graph[v][u]
  if not bad:break
 else:raise ValueError('no solution')
 b.close()
result={};refs={}
for i,arr in plans.items():
 xy=[points[j] for j in arr]
 length=sum(math.dist(a,b)for a,b in zip(xy,xy[1:]))
 end=round(math.dist(xy[-1],starts[i]),2)
 print(i,len(arr),round(length),end,xy[-1])
 if end>210:continue
 streets=[]
 for j,(x,y) in enumerate(zip(arr,arr[1:])):
  k=graph[x][y][1];name=str(names[k] or 'Verbindungsweg')
  if not streets or streets[-1][1]!=name:streets.append([j,name])
 result[i]=dict(points=xy,streets=streets)
 refs[i]=dict(offset=end,length=length,segments=list(dict.fromkeys(str(uid[graph[x][y][1]])for x,y in zip(arr,arr[1:]))))
assert set(result)==set(range(2,17))
Path('routes.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')))
Path('route-index.json').write_text(json.dumps(refs,ensure_ascii=False,indent=1))
