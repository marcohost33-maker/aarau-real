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
assert tests['html']==hashlib.sha256(Path('Aarau_Real_R7.html').read_bytes()).hexdigest()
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
assert {(r['browser'],r['nozip']) for r in fallback['runs']}=={(k,v) for k in ['chromium','firefox'] for v in [True,False]}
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
assert base['sha256']=='5609de3478cd0a6354bd85d033f466e9e9e99aeca4594ccad41f5f45767c8783'
assert after['sha256']==tests['html']
for rows,expected in [(base,310),(after,329)]:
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
for i,row in enumerate([base,after],6):
 c=read('cost')['Aarau_Real_R'+str(i)]
 assert c['hash']==row['sha256'] and len(c['runs'])==2
 for samples in c['runs']:
  assert [s['idx'] for s in samples]==[1,3,9,7,11]
  assert all(s['error']==0 and s['size']==[345,216] and s['rgba'][3]==255 and s['ms']>0 for s in samples)
 for k,v in c['median'].items():assert v==statistics.median(s[k] for run in c['runs'] for s in run)
 print('R'+str(i),c['median'])
print('R7 · Offline-Tests, Regionswechsel, Nordtour, Geh- und Sprintproben bestätigt.')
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
before,now=read('sides6'),read('sides7')
assert before['html']==base['sha256'] and now['html']==tests['html']
assert len(before['oblique'])==len(now['oblique'])==2
for old,new,counts in zip([before]+before['oblique'],[now]+now['oblique'],[(5367,5370,5380),(4780,5285,5324),(5256,5344,5375)]):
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
for i,model in enumerate([base,after],6):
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
assert len(profiles['rows'])==80 and sum(r['high']for r in profiles['rows'])==73
for r in profiles['rows']:
 pts=r['profile'];k=round((len(pts)-1)*r['at'])
 assert 0<k<len(pts) and abs(abs(pts[k][2]-pts[k-1][2])-r['maxJump'])<=.00101
for i,d in enumerate([base,after],6):
 a=read('prof'+str(i));assert a['hash']==d['sha256'] and len(a['runs']['base'])==10
print('Fotoprüfung, Bildzeiten, Strassenzeichnung, Normalen und 80 Höhenprofile geprüft.')
