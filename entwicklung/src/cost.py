"""ABBA, same process configuration, synchronised pixel retrieval for virtual relocations."""
from pathlib import Path
import os,sys,hashlib,json,statistics
from playwright.sync_api import sync_playwright
paths=[Path(i).resolve() for i in sys.argv[1:]]
assert len(paths)==2
out={f.stem:dict(hash=hashlib.sha256(f.read_bytes()).hexdigest(),runs=[]) for f in paths}
with sync_playwright() as p:
 for f in paths+paths[::-1]:
  b=p.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  tab=b.new_page(viewport=dict(width=480,height=300),offline=True)
  tab.add_init_script('window.requestAnimationFrame=f=>window.single=f')
  tab.goto(f.as_uri(),timeout=180000);tab.wait_for_function('ready',polling=100,timeout=180000)
  assert not tab.evaluate('flat')
  rows=tab.evaluate("""()=>{
   $('mode').value='eco';$('mode').onchange();
   const gl=renderer.getContext(),pix=new Uint8Array(4);
   function syncPixel(){gl.readPixels(100,100,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pix)}
   single(100);syncPixel();
   return [1,3,9,7,11].map((idx,j)=>{
    let t=performance.now();arrive(idx);single(120+20*j);syncPixel();
    return {ms:performance.now()-t,idx,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometry:renderer.info.memory.geometries,error:gl.getError(),rgba:[...pix],size:[gl.drawingBufferWidth,gl.drawingBufferHeight]}
   })
  }""")
  assert all(a['rgba'][3]==255 and a['error']==0 and a['size']==[345,216] for a in rows)
  out[f.stem]['runs'].append(rows);print(f.name,[round(r['ms']) for r in rows],flush=True)
  b.close()
for name,d in out.items():
 d['median']={k:statistics.median(row[k]for run in d['runs']for row in run)for k in ['ms','calls','triangles','geometry']}
 print(name,d['median'])
Path('cost.json').write_text(json.dumps(out,indent=1))
