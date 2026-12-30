from pathlib import Path
import os,json,hashlib
from playwright.sync_api import sync_playwright
path=Path('Aarau_Real_R10.html').resolve()
with sync_playwright() as p:
 b=p.webkit.launch(executable_path=os.getenv('WEBKIT_BIN') or None)
 page=b.new_page(no_viewport=True,offline=False)
 errs=[]
 page.on('pageerror',lambda e:errs.append(str(e)))
 page.route('http*://**',lambda route:route.abort());page.goto(path.as_uri(),timeout=60000)
 page.wait_for_function('ready && frame>0',timeout=180000)
 d=page.evaluate("""()=>{
  $('places').click();$('areaTab').click();$('villages').querySelectorAll('button')[3].click();$('enter').click();
  let initial=P.name;
  $('places').click();$('villages').querySelectorAll('button')[9].click();if(flat)$('enter').click();else $('onFoot').click();
  let x=P.x,z=P.z;keys.add('KeyW');for(let i=0;i<80;i++)tick(1/60);keys.clear();
  return {flat,initial,target:P.name,move:hypot(P.x-x,P.z-z)}
 }""")
 page.wait_for_timeout(750)
 out=dict(browser=b.version,html=hashlib.sha256(path.read_bytes()).hexdigest(),result=d,errors=errs)
 print(out)
 assert d['move']>1 and d['target']=='Rupperswil' and d['initial']=='Buchs AG' and not errs
 Path('webkit.json').write_text(json.dumps(out,indent=2))
 b.close()
