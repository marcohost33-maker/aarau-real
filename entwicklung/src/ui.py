"""Test browser hit testing, real pointer and keyboard events with no network."""
from playwright.sync_api import sync_playwright
import json,os,hashlib
from pathlib import Path
path=Path('Aarau_Real_R10.html').resolve()
out=dict(html=hashlib.sha256(path.read_bytes()).hexdigest(),screens=[])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 tab=b.new_page(offline=True,has_touch=True,is_mobile=True,viewport={'width':375,'height':667})
 errors=[];tab.on('pageerror',lambda e:errors.append(str(e)))
 tab.add_init_script('window.requestAnimationFrame=f=>window.single=f')
 tab.goto(path.as_uri());tab.wait_for_function('ready',polling=100,timeout=180000)
 ev=tab.evaluate
 ev("()=>{$('mode').value='eco';$('mode').onchange()}")
 def tap(name):
  x,y,ok=ev("""name=>{let e=$(name);e.scrollIntoView({block:'center'});let b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;return [x,y,e.contains(document.elementFromPoint(x,y))]}""",name)
  assert ok,(name,x,y)
  tab.touchscreen.tap(x,y)
 for w,h in [(320,568),(375,667),(667,375),(568,320),(390,844),(641,690),(1280,720)]:
  tab.set_viewport_size(dict(width=w,height=h));ev("resize();visit(0)")
  tap('places');tap('areaTab');tap('direction');tap('northStart')
  assert ev('tour.north&&tour.reverse===backwards')
  tap('pause');tap('rate');tap('distance')
  assert ev('tour.paused&&tour.rate===2&&Math.abs(tour.d-1474.5)<5')
  ev("$('distance').focus()");old=ev('tour.d');tab.keyboard.press('ArrowRight');assert ev('tour.d')==old+1
  assert ev("""()=>{let a=$('stop').getBoundingClientRect();return a.x>=0&&a.right<=innerWidth&&a.bottom<=innerHeight&&a.y>document.querySelector('nav').getBoundingClientRect().bottom}""")
  if w==375:
   ev("single(100)");tab.wait_for_timeout(1500);tab.screenshot(timeout=120000,path='Tour.jpg',quality=93)
  tap('end');assert ev("!tour&&!$('look').hidden&&$('trail').hidden")
  out['screens'].append([w,h]);print(w,h,flush=True)
 assert not errors
 b.close()
Path('ui.json').write_text(json.dumps(out,indent=1))
