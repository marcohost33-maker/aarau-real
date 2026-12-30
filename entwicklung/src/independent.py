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
 d=page.evaluate(Path('src/independent.js').read_text())
 d['hash']=hashlib.sha256(f.read_bytes()).hexdigest()
 print(d['n'],d['counts'],d['mismatch'],len(d['steep']),flush=True)
 Path(sys.argv[2]).write_text(json.dumps(d,separators=(',',':')))
 if len(sys.argv)>3:
  page.evaluate("document.getElementById('slope').checked=true")
  d=page.evaluate(Path('src/independent.js').read_text())
  d['hash']=hashlib.sha256(f.read_bytes()).hexdigest()
  Path(sys.argv[3]).write_text(json.dumps(d,separators=(',',':')))
  print('45 degrees',d['n'],d['counts'],d['mismatch'],len(d['steep']),flush=True)
 b.close()
