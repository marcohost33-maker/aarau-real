import os,json,sys,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
f=Path(sys.argv[1]).resolve()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME')or None,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=b.new_page(offline=True,has_touch=True,viewport={'width':760,'height':480})
 page.add_init_script("window.requestAnimationFrame=f=>window.advance=f")
 page.on("pageerror",lambda e:print(e,flush=True))
 page.goto(f.as_uri());page.wait_for_function('ready',polling=100,timeout=180000)
 assert not page.evaluate('flat')
 probe=Path("src/sides.js").read_text()
 a=page.evaluate(probe,0)
 a["oblique"]=[page.evaluate(probe,d) for d in [-.25,.25]]
 a['html']=hashlib.sha256(f.read_bytes()).hexdigest()
 print(a['totals'],flush=True)
 if page.evaluate("typeof levelsAt==='function'"):a['layers']=page.evaluate(Path('src/layer-test.js').read_text())
 Path(sys.argv[2]).write_text(json.dumps(a))
 page.evaluate('visit(1);advance(16)')
 page.screenshot(path=sys.argv[2]+'.jpg',timeout=120000,quality=92)
 b.close()
