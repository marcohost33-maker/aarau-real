"""Measure steady CPU simulation cost on deck centre lines. No drawing inside timed regions."""
import os,hashlib,json,statistics
from pathlib import Path
from playwright.sync_api import sync_playwright
out=[]
with sync_playwright()as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for i in (9,10,10,9):
  path=Path('Aarau_Real_R%d.html'%i).resolve()
  tab=b.new_page(offline=True,viewport=dict(width=480,height=300))
  tab.add_init_script('window.requestAnimationFrame=f=>window.single=f')
  tab.goto(path.as_uri(),timeout=180000);tab.wait_for_function("ready",polling=100,timeout=180000)
  a=tab.evaluate("""()=>{
   stopTour();clearInputs();keys.add('KeyW');
   const lines=atlas.spans.map(x=>x[1].slice(0,2)).filter(([a,b])=>hypot(b[0]-a[0],b[1]-a[1])>=3);
   function run(fast){
    let count=0,bad=0;
    const start=performance.now();
    for(const [[x,z,h],[X,Z]] of lines){
     Object.assign(P,{x,z,y:h+.055+P.height,fast,fly:false,yaw:atan2(X-x,z-Z)});
     for(let j=0;j<32;j++){tick(1/60);count++}
     if(abs(hypot(P.x-x,P.z-z)-32*(fast?4.6:1.68)/60)>.005)bad++
    }
    return {fast,count,bad,ms:performance.now()-start}
   }
   run(false);run(true);let r=[];for(let j=0;j<6;j++)r.push(run(false),run(true));clearInputs();return r
  }""")
  assert all(x['ms']>0 and not x['bad'] for x in a)
  out.append(dict(version=i,hash=hashlib.sha256(path.read_bytes()).hexdigest(),rows=a))
  tab.close()
 b.close()
for i in (9,10):
 for f in (False,True):
  rows=[r for o in out if o['version']==i for r in o['rows'] if r['fast']==f]
  print(i,f,rows[0]['count'],statistics.median(x['ms']/x['count']*1000 for x in rows))
Path('ticks.json').write_text(json.dumps(out,indent=2))
