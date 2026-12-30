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
 import base64
 out['math']=ev("""()=>{
  let err=0;
  for(let n=0;n<100;n++){
   const q=[[.1,.03+n*.002],[.98-.002*n,.18],[.98,.78+.002*n],[.05+n*.002,.95]];
   const [a,b,c,d,e,f,g,h]=squareProject(q);
   [[0,0],[1,0],[1,1],[0,1]].forEach(([u,v],i)=>{
    const D=1+g*u+h*v;err=max(err,hypot((a*u+b*v+c)/D-q[i][0],(d*u+e*v+f)/D-q[i][1]))
   })
  }
  return [err,...[[[0,0],[1,1],[1,0],[0,1]],[[0,0],[0,0],[1,1],[0,1]],[[0,0],[1,0],[NaN,1],[0,1]]].map(q=>squareProject(q)===null)]
 }""")
 assert out['math'][0]<1e-12 and all(out['math'][1:])
 ev("showArt(0);single(30)")
 def load(demo=False):
  data=ev("""demo=>{
   const c=document.createElement('canvas');c.width=800;c.height=400;
   const t=c.getContext('2d');t.fillStyle='#bdd3cc';t.fillRect(0,0,800,400);
   if(demo){
    t.save();t.translate(80,360);t.scale(1.25,1.25);t.rotate(-PI/2);
    t.drawImage(uniforms.facades.value.image,256,1536,256,512,0,0,256,512);t.restore()
   }else for(const [i,color] of ['#ff0000','#00ff00','#0000ff','#ffff00'].entries()){
    t.fillStyle=color;t.fillRect(i%2*400,floor(i/2)*200,400,200)
   }
   return c.toDataURL().split(',')[1]
  }""",demo)
  tab.set_input_files('#photoInput',dict(name='pattern.png',mimeType='image/png',buffer=base64.b64decode(data)))
  tab.wait_for_function("!$('mountPhoto').disabled",polling=100,timeout=30000)
 def draw():
  return ev("""()=>{
   single(performance.now());let g=renderer.getContext(),buf=new Uint8Array(4);
   g.readPixels(g.drawingBufferWidth>>1,g.drawingBufferHeight>>1,1,1,g.RGBA,g.UNSIGNED_BYTE,buf);
   return [Array.from(buf),g.getError(),photoSlots.size,renderer.info.memory.textures]
  }""")
 tap('editPhoto')
 tab.set_input_files('#photoInput',dict(name='broken.png',mimeType='image/png',buffer=b'wrong image'))
 tab.wait_for_function("$('acheck').textContent.includes('nicht lesbar')",polling=100)
 assert ev("$('mountPhoto').disabled")
 load()
 out['samples']=ev("""()=>[[100,60],[412,60],[100,196],[412,196]].map(([x,y])=>Array.from($('asample').getContext('2d').getImageData(x,y,1,1).data))""")
 assert out['samples']==[[255,0,0,255],[0,255,0,255],[0,0,255,255],[255,255,0,255]]
 box=tab.locator('.pin').first.bounding_box();x=box['x']+22;y=box['y']+22
 tab.mouse.move(x,y);tab.mouse.down();tab.mouse.move(x+25,y+14,steps=4);tab.mouse.up()
 assert ev("parseFloat(document.querySelector('.pin').style.left)>12")
 tab.keyboard.press('ArrowRight');assert ev("tour.n===0&&$('align').open")
 tap('undoPins');tap('mountPhoto')
 tab.wait_for_function("!$('align').open",polling=100)
 out['mounted']=draw();assert out['mounted'][1:3]==[0,1]
 tab.screenshot(timeout=120000,path='sample-3d.jpg',quality=91)
 tap('nextArt');out['next']=draw()
 assert ev("$('artStatus').textContent==='Freie Gestaltung'&&photoSlots.has(7)&&!photoSlots.has(1)")
 tap('prevArt');tap('editPhoto')
 with tab.expect_download(timeout=30000)as d:tap('saveNotes')
 meta=json.loads(Path(d.value.path()).read_text())
 assert meta['front']==7 and set(meta)==set('schema front bay bays imageSHA256 input corners'.split()) and meta['schema']=='AarauReal/9' and meta['input']==[800,400] and 'pattern.png' not in str(meta)
 out['export']=list(meta)
 assert len(meta['imageSHA256'])==64
 # Close, reload the actual build, choose a new original and import without trusting derived data.
 tab.reload(timeout=180000);tab.wait_for_function('ready',polling=100,timeout=180000)
 ev("()=>{$('mode').value='eco';$('mode').onchange();showArt(0);single(100)}")
 assert ev("!photoSlots.size")
 tap('editPhoto')
 def restore(record,ok):
  ev("document.getElementById('acheck').textContent=''")
  tab.set_input_files('#jsonInput',dict(name='alignment.json',mimeType='application/json',buffer=json.dumps(record).encode()))
  tab.wait_for_function("$('acheck').textContent.length>0",polling=100)
  assert ev("$('acheck').dataset.error!=='true'")==ok
  return ev("$('acheck').textContent")
 load(True)
 out['differentImage']=restore(meta,False)
 load()
 out['wrongField']=restore(dict(meta,bay=99),False)
 out['invalidQuad']=restore(dict(meta,corners=[[0,0]]*4),False)
 out['shapeError']=restore(dict(meta,corners=[[.1,.1],[.9,.1],[.9,.9],[.1,[.9]]]),False)
 out['legacy8']=restore(dict(meta,schema='AarauReal/8',homography=[0]*8,lv95=[[0,0]]*4),True)
 out['oldFormat']=restore(dict(meta,schema='AarauReal/7'),False)
 # Single pointer alternative to dragging.
 ev("document.querySelectorAll('#corners button')[0].id='one'")
 tap('one')
 box=tab.locator('#aplane').bounding_box()
 tab.touchscreen.tap(box['x']+.32*box['width'],box['y']+.38*box['height'])
 assert ev("parseFloat(document.querySelector('.pin').style.left)>26")
 out['reimport']=restore(dict(meta,homography=[0]*8),True)
 assert ev("parseFloat(document.querySelector('.pin').style.left)===10")
 assert out['samples']==ev('''()=>[[100,60],[412,60],[100,196],[412,196]].map(([x,y])=>Array.from($('asample').getContext('2d').getImageData(x,y,1,1).data))''')
 tap('mountPhoto');out['restored']=draw()
 assert out['restored'][1:3]==[0,1]
 tap('editPhoto');load(True)
 assert ev("$('saveNotes').hidden")
 for w,h in [(320,568),(667,375),(1280,720)]:
  tab.set_viewport_size(dict(width=w,height=h));ev("resize()");tab.wait_for_timeout(220)
  assert ev("""()=>{let a=$('align');return a.clientWidth>=a.scrollWidth-1&&a.getBoundingClientRect().width<=innerWidth}""")
  out['screens'].append([w,h])
  if w==1280:tab.screenshot(timeout=120000,path='Aarau_Real_R10_Fotopruefung.jpg',quality=94)
 tap('mountPhoto');out['replace']=draw()
 assert out['replace'][1:3]==[0,1]
 tap('editPhoto');tap('removePhoto');out['remove']=draw()
 assert out['remove'][1:3]==[0,0]
 tap('editPhoto');tab.keyboard.press('Escape');tab.wait_for_function("!$('align').open",polling=100,timeout=5000)
 assert ev("tour.art&&tour.n===0&&photoSlots.size===0")
 tab.wait_for_function("!$('align').open",polling=100)
 tap('editPhoto');load();tap('mountPhoto');draw()
 ev("()=>{stopTour();visit(1);startTiming();journey={rows:[],median:1,max:2};modal('prefs')}")
 tap('clearLocal')
 out['cleared']=ev("[photoSlots.size,capture,journey,$('getLog').hidden,$('getJourney').hidden]")
 assert out['cleared']==[0,None,None,True,True]
 print(out,errors,flush=True)
 assert not errors and not out['network']
 b.close()
Path('photo-test.json').write_text(json.dumps(out,indent=1))
