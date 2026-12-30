from playwright.sync_api import sync_playwright
from pathlib import Path
import json,time,os,sys,subprocess,urllib.request,hashlib,statistics
html=Path('Aarau_Real_R10.html').resolve()
results={'html':hashlib.sha256(html.read_bytes()).hexdigest()}
server=subprocess.Popen([sys.executable,'src/serve.py','--no-browser'],stdout=subprocess.PIPE,text=True)
try:
 url=server.stdout.readline().strip()
 assert urllib.request.urlopen(url).read()==html.read_bytes()
 api=json.load(urllib.request.urlopen(url+'api/model'))
 assert api['objects']==1759 and api['sha256']==results['html']
 results['loopback']=api
finally:server.terminate();server.wait()
with sync_playwright() as p:
 for cpu in (True,False):
  browser=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--no-sandbox']+(['--disable-webgl'] if cpu else ['--enable-unsafe-swiftshader','--use-angle=swiftshader']))
  ctx=browser.new_context(viewport={'width':640,'height':360},is_mobile=True,has_touch=True,offline=True)
  page=ctx.new_page()
  errors=[];network=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda m:errors.append(m.text[:500]) if m.type=='error' else None)
  page.on('request',lambda r:network.append(r.url[:90]) if r.url.startswith('http') else None)
  page.add_init_script("window.requestAnimationFrame=f=>window.nextFrame=f")
  t=time.monotonic();page.goto(html.as_uri());page.wait_for_function("ready",polling=100,timeout=180000)
  ev=page.evaluate
  assert ev('flat')==cpu
  out=results['cpu' if cpu else 'webgl']={'browser':browser.version,'bootToReadySeconds':round(time.monotonic()-t,3)}
  out['controls']=[]
  for w,h in [(320,568),(375,667),(390,844),(412,830),(456,820),(667,375),(1280,720),(640,360)]:
   page.set_viewport_size({'width':w,'height':h})
   ok=ev('''()=>{resize();let r=['move','look','bar','height','header','nav'].map(k=>(document.getElementById(k)||document.querySelector(k))).filter(e=>!e.hidden).map(e=>e.getBoundingClientRect());return r.every((a,i)=>a.x>=0&&a.y>=0&&a.right<=innerWidth+.1&&a.bottom<=innerHeight+.1&&r.every((b,j)=>i===j||b.x>=a.right||b.right<=a.x||b.y>=a.bottom||b.bottom<=a.y))}''')
   out["controls"].append([w,h,ok]);print(w,h,ok,flush=True)
  ev('''()=>{$('places').click();$('cityTab').click();$('list').children[1].click();nextFrame(20)}''')
  assert ev('P.name')=='Rathausgasse'
  out['focus']=ev("""()=>{let b=$('settings');b.focus();b.click();let ok=$('close')===document.activeElement&&$('places').parentNode.inert;modal();return ok&&document.activeElement===b&&!$('places').parentNode.inert}""")
  assert out['focus'] and all(v[-1] for v in out['controls'])
  if cpu:
   out['idle2d']=ev("nextFrame(27);let n=drawCount;for(let j=0;j<90;j++)nextFrame(44+j*17);drawCount-n")
   assert out['idle2d']==0
   assert ev("nextFrame(28);document.querySelector('#flat').getContext('2d').getImageData(80,80,1,1).data[3]")==255
  else:
   out['starts']=ev('spots.filter(s=>!s[3]).map(([n,x,z])=>[n,valid(x,z),ground(x,z)])')
   assert all(r[1] for r in out['starts'])
   check=out["paths"]=ev(Path('src/track-test.js').read_text())
   assert check['route'][1]==0 and abs(check['arrival'][1]-519.477)<.001
   assert all(not r[2] and not r[5] and r[4]<.07 for a in check['axes'] for r in a)
   assert ev("""()=>{begin(true);tick(1/60);pauseTour();let z=P.z;tick(1/60);let ok=P.z===z;stopTour();visit(1);return ok}""")
   out['bridge']=ev('''()=>{let prev=0,n=0,blocked=0,d=0;for(let z=258;z<=452;z+=.06){let x=320+(z-260)*.5,y=ground(x,z);if(!valid(x,z))blocked++;if(n)d=Math.max(d,Math.abs(prev-y));n++;prev=y}return {samples:n,blocked,maxDelta:d}}''')
   assert out['bridge']['blocked']==0 and out['bridge']['maxDelta']<.07
   cdp=ctx.new_cdp_session(page)
   def touch(kind,pts):
    cdp.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[dict(id=i,x=x,y=y) for i,x,y in pts]))
   left=(1,54,280);right=(2,586,301)
   touch('touchStart',[left]);touch('touchStart',[left,right]);touch('touchMove',[(1,54,271),(2,613,301)])
   out['touch']=ev('''()=>{let x=P.x,z=P.z,y=P.yaw;for(let i=0;i<40;i++)tick(1/60);return [contacts.size,hypot(P.x-x,P.z-z),P.yaw-y]}''')
   print(out,flush=True)
   assert out['touch'][0]==2 and min(out['touch'][1:])>.05
   touch('touchCancel',[]);assert ev('contacts.size===0&&!pads.look.x&&!pads.move.z')
   ev('visit(1);keys.add("KeyW");window.dispatchEvent(new Event("blur"))');assert ev('keys.size===0')
   out['tour']=ev('''()=>{startTour();let low=1e3;for(let i=0;i<3122;i++){tick(1/60);low=Math.min(low,P.y-ground(P.x,P.z))}return [!tour,low,P.x,P.z]}''')
   assert out['tour'][0] and out['tour'][1]>50
   out['frames']=[]
   for i in range(8):
    t=time.monotonic()
    view=ev('''i=>{visit(i);lod();nextFrame(40+i*16);let g=renderer.getContext(),buf=new Uint8Array(4);g.readPixels(320,180,1,1,g.RGBA,g.UNSIGNED_BYTE,buf);return [P.name,renderer.info.render.calls,renderer.info.render.triangles,Array.from(buf),g.getError()]}''',i)
    out['frames'].append(view+[round(1000*(time.monotonic()-t),2)])
    assert view[-1]==0 and view[-2][3]==255
   out['idleEco']=ev("""()=>{visit(0);$('mode').value='eco';$('mode').onchange();nextFrame(240);let n=drawCount;for(let i=0;i<90;i++)nextFrame(255+i*16);let count=drawCount-n;P.yaw+=.05;nextFrame(1740);return [count,drawCount-n]}""")
   assert out['idleEco']==[0,1]
   out['obstacles']=ev("""()=>[valid(1039,738),valid(1020,710),valid(...decor[0]),valid(210,335),valid(878.69,210)]""")
   assert out['obstacles']==[False,False,False,False,True]
   ev('toggleLight();nextFrame(1777)');assert ev('day===1')
   ev("window.ext=renderer.getContext().getExtension('WEBGL_lose_context');if(ext)ext.loseContext()")
   if ev('!!ext'):
    page.wait_for_function('ctxLost',polling=100);page.wait_for_timeout(400);ev('ext.restoreContext()')
    page.wait_for_function('!ctxLost',polling=100,timeout=60000);ev('nextFrame(300)');out['restored']=ev('renderer.getContext().getError()===0')
  out['regional']=ev(Path('src/map-test.js').read_text())
  print('regional',out['regional'],flush=True)
  z=out['regional']
  assert len(z['destinations'])==17 and all(q['passed'] for q in z['destinations'])
  if not cpu:
   assert z['ended'] and z['altitude']>100 and z['paused'] and z['seamMax']<.07
   assert len(z['flightTowns'])==10 and z['walkedEdges']==4 and z['solid'] and z['reused']
  out['errors']=errors;out['network']=network
  print(out,flush=True);assert not errors and not network
  browser.close()
Path('tests.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
