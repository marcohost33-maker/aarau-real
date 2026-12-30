"""Evaluate estimated ramp grades independently of rendering; keep all historical keys."""
import json,os,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
out={}
with sync_playwright()as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME')or None,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for i in [9,10]:
  tab=b.new_page(offline=True)
  tab.add_init_script('window.requestAnimationFrame=f=>window.single=f')
  f=Path(f'Aarau_Real_R{i}.html').resolve()
  tab.goto(f.as_uri(),timeout=120000);tab.wait_for_function("ready",polling=100,timeout=120000)
  a=tab.evaluate("""()=>approaches.map(({chain:c,id,side,approx,linked})=>{
    let peak=0;
    for(let i=1;i<c.length;i++)peak=Math.max(peak,Math.abs(c[i][2]-c[i-1][2])/Math.hypot(c[i][0]-c[i-1][0],c[i][1]-c[i-1][1]));
    return {id,side,approx,linked,peak,chain:c}
   })""")
  out[i]=dict(hash=hashlib.sha256(f.read_bytes()).hexdigest(),rows=a)
  tab.close()
 b.close()
assert len(out[9]['rows'])==len(out[10]['rows'])==717
changes=[]
for a,b in zip(out[9]['rows'],out[10]['rows']):
 assert [a[k]for k in ('id','side','approx','linked')]==[b[k]for k in ('id','side','approx','linked')]
 assert [p[:2]for p in a['chain']]==[p[:2]for p in b['chain']]
 assert a['chain'][0]==b['chain'][0] and a['chain'][-1]==b['chain'][-1]
 assert b['peak']<=a['peak']+1e-9
 if a['chain']!=b['chain']:
  assert a['approx'] and a['linked'] is None
  changes.append([a['id'],a['side'],a['peak'],b['peak']])
print(len(changes),changes)
Path('grades.json').write_text(json.dumps(dict(runs=out,changed=changes),separators=(',',':')))
