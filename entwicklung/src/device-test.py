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
 tap('settings');tap('beginLog')
 assert ev("capture.live&&$('shade').hidden")
 out['trial']=ev("""()=>{
  visit(1);single(101);P.yaw+=.01;single(121);P.yaw+=.01;single(181);
  single(221);P.yaw+=.01;single(3000);P.yaw+=.01;single(3030);return captureStats()
 }""")
 assert [out['trial'][k]for k in ['intervals','medianMs','p95Ms','over50Ms']]==[3,30,60,1],out
 tap('settings');ev("single(5000)");tap('beginLog')
 with tab.expect_download(timeout=30000)as d:tap('getLog')
 report=json.loads(Path(d.value.path()).read_text())
 assert report==dict(out['trial'],running=False)
 out['trial']=report
 tap('beginLog')
 out['limit']=ev("""()=>{
  for(let j=0;j<=30001;j++)recordTiming(j*20);return captureStats()
 }""")
 assert out['limit']['activeSeconds']==600 and not out['limit']['running']
 # Independent object-space check on all currently loaded building tiles.
 out['geometry']=ev("""()=>{
  let worst=0,n=0,tiles=0;
  for(const id of [1,3,9,7,11]){
   arrive(id);lod();
   for(const m of liveTiles.values()){
    if(!m.visible)continue;
    const g=m.geometry,source=g.attributes.normal,copy=new T.BufferGeometry();
    copy.setAttribute('position',g.attributes.position);copy.computeVertexNormals();
    const ref=copy.attributes.normal.array;
    for(let i=0;i<ref.length;i++)worst=max(worst,abs(source.array[i]-ref[i]));
    n+=ref.length/9;tiles++;copy.dispose()
   }
  }
  return {tiles,triangles:n,worst}
 }""")
 assert out['geometry']['triangles']>100000 and out['geometry']['worst']<.00001
 # Compare the filtered tile drawing to the same source with all original road candidates.
 out['plan']=ev("""()=>{
  const result=[],ctx=roadLayer.getContext('2d'),orig=new Map();
  for(const a of ways.values())for(const l of a)if(!orig.has(l))orig.set(l,[l.l,l.r,l.b,l.t]);
  for(const foot of [true,false])for(const i of [1,3,9,7,11]){
   arrive(i,foot);roadOrigin=null;localPlan();
   const before=ctx.getImageData(0,0,1024,1024).data;
   for(const [l] of orig){l.l=l.t=-Infinity;l.r=l.b=Infinity}
   roadOrigin=null;localPlan();
   const after=ctx.getImageData(0,0,1024,1024).data;let bad=0;
   for(let j=0;j<after.length;j++)if(before[j]!==after[j])bad++;
   for(const [l,a] of orig)[l.l,l.r,l.b,l.t]=a;
   result.push({foot,i,bad})
  }
  return result
 }""")
 print(out,errors,flush=True)
 assert all(p['bad']==0 for p in out['plan'])and not errors
 b.close()
Path('device-test.json').write_text(json.dumps(out,indent=1))
