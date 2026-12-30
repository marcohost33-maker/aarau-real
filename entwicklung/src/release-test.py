"""Serve the exact release over loopback. Verify privacy headers and movement preference."""
import os,json,hashlib,sys,subprocess,urllib.request,urllib.error
from pathlib import Path
from playwright.sync_api import sync_playwright
file=Path('Aarau_Real_R10.html')
out={'hash':hashlib.sha256(file.read_bytes()).hexdigest(),'head':[]}
server=subprocess.Popen([sys.executable,'src/serve.py','--no-browser'],stdout=subprocess.PIPE,text=True)
try:
 url=server.stdout.readline().strip()
 assert url.startswith('http://127.0.0.1:')
 for path in ('','index.html',file.name,'api/model'):
  with urllib.request.urlopen(urllib.request.Request(url+path,method='HEAD'))as r:
   size=int(r.headers['Content-Length'])
   assert r.status==200 and r.read()==b'' and (size==file.stat().st_size or path=='api/model')
   assert r.headers['Cache-Control']=='no-store' and r.headers['Referrer-Policy']=='no-referrer'
   assert r.headers['X-Content-Type-Options']=='nosniff' and "connect-src 'none'" in r.headers['Content-Security-Policy']
   out['head'].append([path,size])
 try:urllib.request.urlopen(url+'missing')
 except urllib.error.HTTPError as e:assert e.code==404
 else:raise AssertionError('missing path')
 with sync_playwright()as pw:
  b=pw.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  a=b.new_page(reduced_motion='reduce',viewport=dict(width=375,height=667))
  errors=[];net=[]
  a.on('pageerror',lambda e:errors.append(str(e)))
  a.on('request',lambda r:net.append(r.url[:80]) if r.url.startswith('http') and not r.url.startswith(url)else None)
  a.add_init_script("window.requestAnimationFrame=f=>window.advance=f;window.violations=[];document.addEventListener('securitypolicyviolation',e=>violations.push(e.violatedDirective))")
  a.goto(url,timeout=180000);a.locator('#loading').wait_for(state='hidden',timeout=180000)
  assert a.evaluate("!flat&&calm&&$('calm').checked")
  act="""()=>{visit(1);keys.add('KeyW');let z=P.z,x=P.x,peak=0;for(let j=0;j<60;j++){tick(1/60);peak=max(peak,abs(bob))}dispatchEvent(new Event('blur'));return [hypot(P.x-x,P.z-z),peak,keys.size,acc,last]}"""
  out['calm']=a.evaluate(act)
  a.emulate_media(reduced_motion='no-preference')
  a.wait_for_timeout(400);assert a.evaluate('!calm')
  out['normal']=a.evaluate(act)
  assert out['calm'][0]>1.64 and out['calm'][0]==out['normal'][0] and out['calm'][1:]==[0,0,0,0] and out['normal'][1]>.01
  a.evaluate("()=>{modal('prefs');$('calm').click();modal();advance(16)}")
  a.emulate_media(reduced_motion='reduce');a.wait_for_timeout(150);a.emulate_media(reduced_motion='no-preference');a.wait_for_timeout(150)
  assert a.evaluate("manualMotion&&calm")
  out['issues']=errors+net+a.evaluate('violations')
  assert not out['issues'],out
  b.close()
finally:server.terminate();server.wait()
print(out)
Path('release.json').write_text(json.dumps(out))
