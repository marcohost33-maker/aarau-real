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
 out.update(walks=[],frames=[],network=[])
 tab.on("request",lambda req:out['network'].append(req.url) if req.url.startswith(("http:","https:")) else None)
 def frame():
  values=ev("""()=>{
   single(performance.now());
   const g=renderer.getContext(),v=new Uint8Array(4);
   g.readPixels(g.drawingBufferWidth>>1,g.drawingBufferHeight>>1,1,1,g.RGBA,g.UNSIGNED_BYTE,v);
   return {mode:$('mode').value,index:tour?.n,rgba:[...v],gl:g.getError(),valid:valid(P.x,P.z),calls:renderer.info.render.calls}
  }""")
  assert values['valid'] and values['gl']==0 and values['rgba'][3]==255 and values['calls']>5,values
  out['frames'].append(values)
 for w,h in [(320,568),(375,667),(667,375),(1280,720)]:
  tab.set_viewport_size(dict(width=w,height=h));ev("resize();visit(0)")
  if w==667:ev("$('mode').value='auto';$('mode').onchange()")
  tap('places');tap('cityTab');tap('openArt')
  assert ev("""()=>{const r=$('gallery').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&tour.art&&tour.paused}""")
  for j in range(5):
   assert ev('tour.n')==j
   if w in (375,667):
    frame()
    if w==667:tab.screenshot(timeout=120000,path='art'+str(j)+'.jpg',quality=93)
    if w==375 and j==2:tab.screenshot(timeout=120000,path='phone.jpg',quality=93)
   tap('nextArt')
  assert ev('tour.n')==0
  tap('prevArt');assert ev('tour.n')==4
  tab.keyboard.press('ArrowRight');assert ev('tour.n')==0
  if w in (375,667):tab.keyboard.press('Escape')
  else:tap('endArt')
  assert ev("!tour&&!P.fly&&$('gallery').hidden&&!$('look').hidden&&P.x===494")
  for j,name in enumerate(['upper','lower']):
   tap('places');tap('areaTab')
   ev("""document.querySelector('#villages [data-index="3"]').id='testTown'""")
   tap('testTown');tap(name)
   if w==667:frame()
   result=ev("""()=>{
    let x=P.x,z=P.z,h=P.y-P.height,peak=0,mind=99;
    keys.add('KeyW');
    for(let i=0;i<205;i++){
     tick(1/60);mind=min(mind,hypot(P.x-2936.67,P.z-1083.62));
     peak=max(peak,abs(P.y-P.height-h))
    }
    keys.clear();
    return [h,hypot(P.x-x,P.z-z),peak,mind,P.fly,regionLabel(P.x,P.z)]
   }""")
   assert abs(result[0]-[32.955,28.675][j])<.1 and result[1]>5.7 and result[2]<.11 and result[3]<.02 and not result[4] and result[5]=='Buchs (AG)',result
   out['walks'].append(result)
  out['screens'].append([w,h]);print(w,h,flush=True)
 ev("$('mode').value='cpu';$('mode').onchange()")
 tap('places');assert ev("$('levels').hidden");tap('cityTab');assert ev("!$('openArt').getClientRects().length")
 assert not errors and not out['network'],errors
 b.close()
Path('discovery.json').write_text(json.dumps(out,indent=1))
