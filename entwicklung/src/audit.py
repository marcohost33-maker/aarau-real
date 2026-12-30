"""Offline control of the binary model, source index and measured test build."""
import gzip,struct,json,hashlib
from pathlib import Path
b=gzip.decompress(Path('city.gz').read_bytes())
n,t=struct.unpack_from('<II',b)
offset=8+800*600*2+300*300*2+3200*2400//8+t*6
index=json.loads(Path('model-index.json').read_bytes())
assert len(index)==n and len(set(row[0] for row in index))==n
r=w=0
for uid,kind,x,z,a,c in index:
 k,h,nr,nw=struct.unpack_from('<HHHH',b,offset);offset+=8
 assert (kind,a,c)==(k,nr,nw) and 0<h<16000
 offset+=(nr+nw)*18;r+=nr;w+=nw
assert offset==len(b)
stats=json.loads(Path('stats.json').read_bytes())
assert (n,t,r,w)==tuple(stats[k] for k in ['objects','trees','roofTriangles','wallTriangles'])
tests=json.loads(Path('tests.json').read_bytes())
assert tests['html']==hashlib.sha256(Path('Aarau_Real_R10.html').read_bytes()).hexdigest()
for k in ('cpu','webgl'):
 assert not tests[k]['errors'] and not tests[k]['network'] and all(a[-1] for a in tests[k]['controls'])
assert tests['webgl']['restored'] and tests['webgl']['touch'][0]==2
assert tests['webgl']['bridge']['blocked']==0
assert len(tests['webgl']['frames'])==8
print('Geometrie, Modellindex und Prüfstand stimmen überein.')
gl=tests['webgl']
p=gl['paths']
assert len(p['axes'])==3 and all(len(a)==3 for a in p['axes'])
lanes=sum(p['axes'],[])
assert sum(a[1] for a in lanes)==26271 and all(a[2]==a[5]==0 and a[4]<.07 for a in lanes)
assert p['route'][1]==0 and abs(p['route'][0]-478.58447)<.001
assert p['arrival'][:3]==[16695,519.477,668.199] and p['labels']==[True,False]
assert gl['idleEco']==[0,1] and not tests['cpu']['idle2d']
assert all(tests[k]['focus'] for k in ('webgl','cpu'))
assert tests['loopback']['sha256']==tests['html']
assert len(gl['starts'])==5 and all(v[1] for v in gl['starts'])
assert all(a[4]==0 and a[3][3]==255 for a in gl['frames'])
assert gl['obstacles']==[False,False,False,False,True]
fallback=json.loads(Path('fallback.json').read_text())
assert fallback['html']==tests['html']
assert {(r['browser'],r['nozip']) for r in fallback['runs']}=={(k,v) for k in ['chromium','webkit'] for v in [True,False]}
assert all(r['result']==[True,'Rathausgasse',True,True,True,True,True] for r in fallback['runs'])
z=gl['regional']
for mode in ('webgl','cpu'):
 rows=tests[mode]['regional']['destinations']
 assert len(rows)==len(set(q['name'] for q in rows))==17 and all(q['passed'] for q in rows)
assert z['paused'] and z['ended'] and z['walkedEdges']==4 and len(z['flightTowns'])==10
assert z['seamMax']<.07 and z['solid'] and z['reused'] and z['altitude']>100
assert all(r['walked']>16.65 and r['foot'][0]==r['view'][0]==0 for r in z['destinations'])
print('Integration von 17 Zielen, Regionalflug und Kachelwechsel bestätigt.')
def read(name):return json.loads(Path(name+'.json').read_text())
wk=read('webkit')
assert wk['html']==tests['html'] and not wk['errors'] and not wk['result']['flat'] and wk['result']['move']>2
ui=read('ui')
assert ui['html']==tests['html'] and len(ui['screens'])==7
base,after=read('baseline'),read('diagnostics')
assert base['sha256']=='130fef26d5c2b8e8f131f100ea71b49fee32f675ffd3c13d424a83c1871a9849'
assert after['sha256']==tests['html']
for rows,expected in [(base,350),(after,350)]:
 assert len(rows['results'])==377 and sum(x['n'] for x in rows['results'])==rows['n']==321215
 assert [x['id'] for x in rows['results']]==list(range(377))
 assert sum(not x['bad'] and x['maxStep']<=.07 for x in rows['results'])==expected==rows['full']
 assert len(rows['walk'])==17 and min(rows['walk'])>34.99
assert all(x['n']==y['n'] and (not x['pass'] or y['pass']) for x,y in zip(base['results'],after['results']))
a=after['connected']
assert (a['decks']['pass'],a['ramps']['pass'],a['estimated'])==(376,717,39)
assert {r['id'] for r in a['decks']['failed']}=={282}
assert len(a['ramps']['failed'])==0
assert [r['fast'] for r in after['controller']]==[False,True]
for row in after['controller']:
 assert row['passed']==377 and not row['failed']
 assert row['complete']==342
north=after['north']
assert abs(north['length']-2948.990440103)<.000001
assert len(north['both'])==2 and all(r['bad']==0 and r['n']==98301 and r['maxDelta']<.011 for r in north['both'])
a,b=north['runs']
assert a['start']==b['end']==[519.477,668.199] and b['start']==a['end']==[810.031,-1878.716]
assert (a['rate'],b['rate'])==(1,16) and a['names']==b['names'][::-1] and len(a['names'])==4
assert all(r['paused'] and r['seek'] and r['released'] for r in [a,b])
import statistics
for i,row in enumerate([base,after],9):
 c=read('cost')['Aarau_Real_R'+str(i)]
 assert c['hash']==row['sha256'] and len(c['runs'])==2
 for samples in c['runs']:
  assert [s['idx'] for s in samples]==[1,3,9,7,11]
  assert all(s['error']==0 and s['size']==[345,216] and s['rgba'][3]==255 and s['ms']>0 for s in samples)
 for k,v in c['median'].items():assert v==statistics.median(s[k] for run in c['runs'] for s in run)
 print('R'+str(i),c['median'])
print('R10 · Offline-Tests, Regionswechsel, Nordtour, Geh- und Sprintproben bestätigt.')
trips=read('itineraries');repeat=read('revisit')
assert trips['html']==repeat['html']==tests['html'] and len(trips['routes'])==16
assert [r['goal']for r in trips['routes']]==[r['name']for r in gl['regional']['destinations'][1:]]
for i,r in enumerate(trips['routes'],1):
 a,b=r['trips']
 assert not a['rev'] and b['rev'] and a['ok'] and b['ok'] and a['success'] and b['success']
 assert (b['x'],b['z'])==(519.477,668.199)
 if i>1:
  route=read('routes')[str(i)];ref=read('route-index')[str(i)]
  assert abs(ref['length']-r['length'])<1e-6 and ref['offset']<12
  assert [a['x'],a['z']]==route['points'][-1] and route['points'][0]==[519.477,668.199]
assert not repeat['errors'] and not repeat['miss'] and repeat['water'] and not repeat['inside'] and repeat['total']==66023
assert len(repeat['stamps'])==15
print('16 Regionaltouren, beide Richtungen. Summe der einfachen Wege',sum(v['length']for v in trips['routes']))
for k in ('geometry','textures','cells','ground','scene'):
 assert [r[k]for r in repeat['stamps'][5:10]]==[r[k]for r in repeat['stamps'][10:]]
assert repeat['retained']==66019 and repeat['probe']==324135
assert tests['loopback']['bounds']==[2638920,1243900,2655080,1255000]
before,now=read('sides9'),read('sides10')
assert before['html']==base['sha256'] and now['html']==tests['html']
assert len(before['oblique'])==len(now['oblique'])==2
for old,new,counts in zip([before]+before['oblique'],[now]+now['oblique'],[(5380,5380,5380),(5320,5324,5324),(5373,5375,5375)]):
 def ids(q):
  ok=set(map(tuple,q['keysPass']))
  bad={tuple(v[:4])for v in q['failed']}
  assert all(v[4]>.07 for v in q['failed'])
  assert not ok&bad and len(ok)==sum(t['ok']for t in q['totals'])
  assert len(ok|bad)==sum(t['eligible']for t in q['totals'])
  return ok,ok|bad
 a,b=ids(old);c,d=ids(new)
 assert b==d and a<=c and (len(a),len(c),len(b))==counts
 print('Seitenwege',len(a),'→',len(c),'von',len(d))
layer=now['layers']
assert not layer['failed'] and layer['samples']==327448 and layer['count']==377 and layer['maxStep']<.007
assert [r['id']for r in layer['levels']]==[51,282]
assert abs(layer['levels'][0]['y']-layer['levels'][1]['y']-4.28)<1e-6
v=read('discovery')
assert v['html']==tests['html'] and not v['network'] and len(v['screens'])==4
assert len(v['walks'])==8 and len(v['frames'])==12
for i,(h,dist,peak,near,fly,city) in enumerate(v['walks']):
 assert abs(h-layer['levels'][i%2]['y'])<.1 and dist>5.7 and peak<.11 and near<.02 and not fly and city=='Buchs (AG)'
assert all(f['valid'] and not f['gl'] and f['rgba'][3]==255 and f['calls']>5 for f in v['frames'])
for mode in ['eco','auto']:assert [f['index'] for f in v['frames'] if f['mode']==mode and f.get('index') is not None]==list(range(5))
assert len(read('clearance'))==len(read('fronts'))==33 and all(0<=d<2 for d in read('clearance'))
print('Dachhimmel und Ebenenwechsel geprüft.')
pair=[read('cost'),read('cost-baab')]
assert list(pair[0])==list(reversed(pair[1]))
for i,model in enumerate([base,after],9):
 rows=[]
 for run in pair:
  c=run['Aarau_Real_R'+str(i)]
  assert c['hash']==model['sha256'] and len(c['runs'])==2
  for s in c['runs']:
   assert [r['idx'] for r in s]==[1,3,9,7,11] and all(r['error']==0 and r['ms']>0 and r['size']==[345,216] and r['rgba'][3]==255 for r in s)
   rows.extend(s)
  for k,v in c['median'].items():assert v==statistics.median(s[k] for block in c['runs']for s in block)
 print('R'+str(i),'20 Ortswechsel, Median in ms',statistics.median(x['ms']for x in rows))
photo,device,profiles=read('photo-test'),read('device-test'),read('profiles')
assert photo['html']==device['html']==profiles['hash']==tests['html'] and not photo['network']
assert photo['math'][0]<1e-12 and all(photo['math'][1:]) and len(photo['screens'])==3
assert photo['samples']==[[255,0,0,255],[0,255,0,255],[0,0,255,255],[255,255,0,255]]
assert photo['mounted'][1:]==photo['replace'][1:] and photo['remove'][2]==0 and photo['remove'][3]==photo['mounted'][3]-1
assert [device['trial'][k]for k in ['intervals','medianMs','p95Ms','over50Ms']]==[3,30,60,1]
assert device['limit']['activeSeconds']==600 and not device['limit']['running']
assert device['geometry']['worst']<1e-5 and device['geometry']['triangles']>100000
assert len(device['plan'])==10 and not any(t['bad'] for t in device['plan'])
fields=['id','side','dir','f','maxJump','at']
assert [[r['angle']]+[r[k]for k in fields]for r in profiles['rows']]==[[a,*f]for a,g in zip([0,-.25,.25],[now]+now['oblique'])for f in g['failed']]
assert not profiles['rows']
for r in profiles['rows']:
 pts=r['profile'];k=round((len(pts)-1)*r['at'])
 assert 0<k<len(pts) and abs(abs(pts[k][2]-pts[k-1][2])-r['maxJump'])<=.00101
for i,d in enumerate([base,after],9):
 a=read('prof'+str(i));assert a['hash']==d['sha256'] and len(a['runs']['base'])==10
print('Fotoprüfung, Bildzeiten, Strassenzeichnung, Normalen und 6 Höhenprofile geprüft.')
h=read('history')
assert [x['version']for x in h]==list(range(5,9))
assert [x['full']for x in h]==[304,310,329,346] and [x['manifest']for x in h]==[107,122,140,155]
assert h[-1]['html']=='c8651b6e0a526a5d9e6e097762c54595e33199687ef7eb6e6524a40ed92be24a'
assert all(x['n']==321215 and x['minWalk']>34.99 and len(x['views'])==3 and all(v[1]>0 and v[2:]==[0,255]for v in x['views'])for x in h)
old=read('profiles9');comp=read('comparison');all9=read('comparison9')
assert old['hash']==all9['hash']==base['sha256'] and comp['hash']==tests['html']
assert len(comp['rows'])==len(all9['rows'])==48 and len(old['rows'])==6
assert [{k:v for k,v in r.items() if k not in ('prev','was')}for r in all9['rows']if r['maxJump']>.07]==old['rows']
assert all(r['maxJump']<=.07 for r in comp['rows'])
for u,v,start in zip(all9['rows'],comp['rows'],read('profiles8')['rows'],strict=True):
 assert v['prev']==u['maxJump'] and v['was']==[p[2] for p in u['profile']]
 assert v['initial']==u['prev']==start['maxJump']>.07 and v['first']==u['was']==[p[2]for p in start['profile']]
 assert all(start[k]==u[k]==v[k] for k in ('angle','id','side','f','dir'))
 assert [[p[0],p[1],p[3]]for p in u['profile']]==[[p[0],p[1],p[3]]for p in v['profile']]
 for seq,peak in [(v['first'],v['initial']),(v['was'],v['prev']),([p[2]for p in v['profile']],v['maxJump'])]:
  assert abs(max(abs(a-b)for a,b in zip(seq,seq[1:]))-peak)<.00101
assert 'imageSHA256' in photo['export'] and 'filename' not in photo['export']
assert photo['restored']==photo['mounted'] and 'überein' in photo['reimport']
assert all(s in photo[k]for k,s in [('differentImage','nicht überein'),('wrongField','anderen Dachfeld'),('invalidQuad','Keine gültige'),('oldFormat','R7')])
j=read('journey')
assert j['hash']==tests['html'] and j['cancelledAndRestored'] and j['version']=='R10'
assert [r['index'] for r in j['rows']]==[1,3,9,7,11]*2
dur=[r['nextFrameMs'] for r in j['rows']]
assert min(dur)>0 and statistics.median(dur)==j['median'] and max(dur)==j['max']
assert set(photo['export'])==set('schema front bay bays imageSHA256 input corners'.split())
assert photo['cleared']==[0,None,None,True,True] and 'überein' in photo['legacy8'] and 'Keine gültige' in photo['shapeError']
assert {r['id'] for r in old['rows']}=={329,300}
g=read('grades')
assert [g['runs'][i]['hash'] for i in ('9','10')]==[base['sha256'],tests['html']]
l,r=[g['runs'][i]['rows']for i in ('9','10')]
assert len(l)==len(r)==717
changes=[]
for a,b in zip(l,r):
 assert all(a[k]==b[k] for k in ['id','side','linked','approx'])
 assert [p[:2]for p in a['chain']]==[p[:2]for p in b['chain']]
 assert a['chain'][0]==b['chain'][0] and a['chain'][-1]==b['chain'][-1]
 for row in [a,b]:
  chain=row['chain']
  import math
  peak=max(abs(u[2]-v[2])/math.dist(u[:2],v[:2])for u,v in zip(chain,chain[1:]))
  assert abs(peak-row['peak'])<1e-8
 assert b['peak']<=a['peak']+1e-8
 if a['chain']!=b['chain']:
  assert a['approx'] and a['linked'] is None
  changes.append([a['id'],a['side'],a['peak'],b['peak']])
assert len(changes)==0 and changes==g['changed']
series=read('series')
assert len(series['results'])==20 and len(series['cases'])==6
assert series['cases']==[[[.32,-.45],[.48,.45],[.66,-.35],[.87,.35]],[[.27,.63],[.53,-.57],[.72,.11],[.83,-.17]],[[.38,-.54],[.59,.37],[.79,-.07],[.93,.62]],[[.343,.48],[.51,-.22],[.691,.56],[.812,-.36]],[[.296,-.38],[.426,.53],[.637,-.19],[.886,.28]],[[.365,.29],[.464,-.41],[.702,.19],[.903,-.52]]]
for label,expect in read('comparison-stats').items():
 n,prior,current,delta,loss,ms=expect
 rows=[]
 for i,d,hits in [(9,base,prior),(10,after,current)]:
  q=series['results'][label[0]+str(i)+label[1:]]
  assert q['hash']==d['sha256']
  m={tuple(k[:4]):k[4]for k in q['out']};rows.append(m)
  assert len(m)==q['n']==n==len(q['out']) and all(0<=a<=7 for a in m.values())
  assert q['counts']==[sum(v&k==k for v in m.values())for k in (1,2,4,7)]
  assert q['mismatch']==sum(bool(v&2)!=bool(v&4)for v in m.values())
  assert hits==q['counts'][3]
  assert {tuple(r[:5])for r in q['exceptions']}=={k+(v,) for k,v in m.items() if v!=7}
  if i==10:assert q['mismatch']==ms
 a,b=rows;assert a.keys()==b.keys()
 improved=[k for k in a if a[k]!=7 and b[k]==7]
 regressed=[k for k in a if a[k]==7 and b[k]!=7]
 assert (len(improved),len(regressed))==(delta,loss)
 print(label,'Neu bestanden',len(improved),'entfallen',len(regressed),'Geschwindigkeitsdifferenzen',ms)
 if label in 'ABCDEF':assert not regressed and ms==0
 if label=='As':
  assert {k[0] for k in a if bool(a[k]&2)!=bool(a[k]&4)}=={173,191}
  assert all(bool(b[k]&2)==bool(b[k]&4)for k in b if k[0] in (173,191))
assert set(read('comparison-stats'))==set('A B C D E F As Bs Es Fs'.split())
print('R5 bis R8, beide Fotoformate, Ortswechsel und sechs zusätzliche Wegreihen bestätigt.')
ticks=read('ticks')
assert [t['version'] for t in ticks]==[9,10,10,9]
for t in ticks:
 assert t['hash']==(base if t['version']==9 else after)['sha256']
 assert [r['fast'] for r in t['rows']]==[False,True]*6 and all(not r['bad'] and r['count']==11616 and r['ms']>0 for r in t['rows'])
for i in [9,10]:
 for fast in [False,True]:
  print('R',i,'Sprint',fast,'µs',statistics.median(r['ms']*1000/r['count']for t in ticks if t['version']==i for r in t['rows'] if r['fast']==fast))
release=read('release')
assert release['hash']==tests['html'] and not release['issues'] and len(release['head'])==4
assert release['calm'][0]==release['normal'][0]>1.64 and release['calm'][1:]==[0,0,0,0] and release['normal'][1]>.01
assert tests['loopback']['version']=='R10'
assert sum(x['manifest']for x in h)==524
import csv
print('CPU-Messblöcke und R10-Start geprüft.')
import importlib.util
spec=importlib.util.spec_from_file_location('diff','src/compare-runs.py')
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
counts,changes=mod.compare(series['results'])
assert counts==read('comparison-stats')
with open('Abweichungen.csv',encoding='utf-8-sig')as f:rows=list(csv.reader(f,delimiter=';'))
assert rows[1:]==[list(map(str,row))for row in changes] and all(len(row)==11 for row in rows)
assert [sum(counts[k][j]for k in 'ABCDEF')for j in range(6)]==[31990,31926,31960,34,0,0]
assert [sum(counts[k+'s'][j]for k in 'ABEF')for j in range(6)]==[21301,20917,20920,80,77,1]
print('Alle Schlüssel, Übergänge und Abweichungen stimmen überein.')
