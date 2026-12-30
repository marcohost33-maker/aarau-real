"""Same independent probes against any Aarau Real R9 or R10 standalone."""
import json,hashlib,os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
f=Path(sys.argv[1]).resolve()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 tab=b.new_page(viewport={'width':660,'height':355},offline=True,has_touch=True)
 tab.add_init_script("window.requestAnimationFrame=f=>window.drawOne=f")
 tab.goto(f.as_uri(),timeout=180000);tab.wait_for_function('ready',polling=100,timeout=180000)
 assert not tab.evaluate("flat")
 a=tab.evaluate(Path('src/spans-test.js').read_text())
 a['sha256']=hashlib.sha256(f.read_bytes()).hexdigest()
 print({k:v for k,v in a.items() if k!='results'},flush=True)
 if tab.evaluate("typeof approaches!=='undefined'"):a['connected']=tab.evaluate(Path('src/connected-test.js').read_text())
 if tab.evaluate("typeof northPoint==='function'"):a['north']=tab.evaluate(Path('src/north-test.js').read_text())
 if tab.evaluate("typeof approaches!=='undefined'"):a['controller']=tab.evaluate(Path('src/drive-test.js').read_text())
 Path(sys.argv[2]).write_text(json.dumps(a,indent=1))
 b.close()
