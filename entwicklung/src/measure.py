"""Decompose a relocation into JS preparation, render submission and a forced completion.
The barrier is diagnostic and deliberately absent from the application."""
from pathlib import Path
import os,json,hashlib,statistics,sys
from playwright.sync_api import sync_playwright
path=Path(sys.argv[1]).resolve()
out={'hash':hashlib.sha256(path.read_bytes()).hexdigest(),'runs':{}}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME')or None,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=b.new_page(offline=True,viewport=dict(width=480,height=300))
 page.add_init_script("window.requestAnimationFrame=f=>window.single=f")
 page.goto(path.as_uri(),timeout=180000);page.wait_for_function('ready',polling=100,timeout=180000)
 assert not page.evaluate("flat")
 page.evaluate("""()=>{
  $('mode').value='eco';$('mode').onchange();
  const gl=renderer.getContext(),px=new Uint8Array(4);
  const read=()=>{gl.readPixels(100,100,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)};
  let data={};
  function timed(label,f){return function(...args){const t=performance.now();let q=f.apply(this,args);data[label]=(data[label]||0)+performance.now()-t;return q}}
  localPlan=timed('plan',localPlan);lod=timed('lod',lod);regionalMesh=timed('build',regionalMesh);
  renderer.render=timed('submit',renderer.render);
  single(50);read();
  window.bench=id=>{
   data={id,build:0,plan:0};let t=performance.now();arrive(id);single(t);let u=performance.now();read();
   const v=performance.now();data.wait=v-u;data.total=v-t;
   data.calls=renderer.info.render.calls;data.triangles=renderer.info.render.triangles;
   if(gl.getError()||px[3]!==255)throw Error('WebGL');
   return data
  };
  window.noArt=()=>{lightMaterial.fragmentShader=simple.replace(/if\\(k==10\\.\\)\\{[^}]+\\}/,'');lightMaterial.needsUpdate=true};
  window.noPlan=()=>{localPlan=()=>{}};
 }""")
 for scenario in ['base']+sys.argv[3:]:
  if scenario!='base':page.evaluate(scenario+'()')
  page.evaluate('bench(4)')
  a=out['runs'][scenario]=[page.evaluate('bench',i)for i in [1,3,9,7,11,1,3,9,7,11]]
  print(scenario,{k:round(statistics.median(s[k] for s in a),1) for k in a[0]},flush=True)
 Path(sys.argv[2]).write_text(json.dumps(out,indent=1))
 b.close()
