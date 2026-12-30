"""Compare two builds with identical controller scripts. Group F is withheld from tuning."""
import json,hashlib,os
from pathlib import Path
from playwright.sync_api import sync_playwright
cases=[[[.32,-.45],[.48,.45],[.66,-.35],[.87,.35]],[[.27,.63],[.53,-.57],[.72,.11],[.83,-.17]],[[.38,-.54],[.59,.37],[.79,-.07],[.93,.62]],[[.343,.48],[.51,-.22],[.691,.56],[.812,-.36]]]
cases.append([[.296,-.38],[.426,.53],[.637,-.19],[.886,.28]])
cases.append([[.365,.29],[.464,-.41],[.702,.19],[.903,-.52]])
src=Path('src/independent.js').read_text()
base='[[.32,-.45],[.48,.45],[.66,-.35],[.87,.35]]'
assert src.count(base)==1
out=dict(cases=cases,results={})
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for v in (10,9):
  html=Path(f'Aarau_Real_R{v}.html').resolve()
  tab=b.new_page(offline=True,viewport=dict(width=760,height=480))
  tab.add_init_script('window.requestAnimationFrame=f=>window.advance=f')
  tab.goto(html.as_uri(),timeout=180000);tab.wait_for_function('ready',polling=100,timeout=180000)
  assert not tab.evaluate('flat')
  for label,case in zip('ABCDEF',cases):
   for strict in ([False,True] if label in 'ABEF' else [False]):
    tab.evaluate("v=>document.getElementById('slope').checked=v",strict)
    data=tab.evaluate(src.replace(base,json.dumps(case)))
    data['hash']=hashlib.sha256(html.read_bytes()).hexdigest()
    key=label+str(v)+('s' if strict else '')
    out['results'][key]=data
    print(key,data['n'],data['counts'],data['mismatch'],len(data['steep']),flush=True)
    Path('series.json').write_text(json.dumps(out,separators=(',',':')))
  tab.close()
 b.close()
