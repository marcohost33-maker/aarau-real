"""Untuned validation set for the frozen R8 build. Reuses the movement and sampling harness."""
import json,hashlib,os
from pathlib import Path
from playwright.sync_api import sync_playwright
cases=[[.27,.63],[.53,-.57],[.72,.11],[.83,-.17]]
src=Path('src/independent.js').read_text()
base='[[.32,-.45],[.48,.45],[.66,-.35],[.87,.35]]'
assert src.count(base)==1
results={}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for v in (7,8):
  html=Path(f'Aarau_Real_R{v}.html').resolve()
  tab=b.new_page(offline=True,viewport=dict(width=760,height=480))
  tab.add_init_script('window.requestAnimationFrame=f=>window.advance=f')
  tab.goto(html.as_uri(),timeout=90000);tab.wait_for_function('ready',polling=100,timeout=90000)
  assert not tab.evaluate('flat')
  data=tab.evaluate(src.replace(base,json.dumps(cases)))
  data['hash']=hashlib.sha256(html.read_bytes()).hexdigest()
  results[str(v)]=data
  print(v,data['counts'],data['n'],data['mismatch'],flush=True)
  tab.close()
 b.close()
Path('validation.json').write_text(json.dumps(dict(cases=cases,results=results),separators=(',',':')))
