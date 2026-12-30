"""Exercise offline fallback without a 3D context, also without decompression streams."""
import os, json, hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
html=Path('Aarau_Real_R8.html').resolve()
out=dict(html=hashlib.sha256(html.read_bytes()).hexdigest(),runs=[])
with sync_playwright() as p:
 for engine in [p.chromium,p.firefox]:
  chrome=engine.name=='chromium'
  path=os.getenv('CHROME' if chrome else 'FIREFOX_BIN')
  opts=dict(args=['--disable-webgl']) if chrome else dict(firefox_user_prefs={'webgl.disabled':True})
  b=engine.launch(executable_path=path or None,**opts)
  try:
   for nozip in (True,False):
    page=b.new_page(no_viewport=True,offline=True)
    errors=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    if nozip:page.add_init_script('window.DecompressionStream=undefined')
    page.goto(html.as_uri())
    page.wait_for_function('ready && frame>0',timeout=45000)
    r=page.evaluate("""()=>{
      $('places').click();$('cityTab').click();$('list').children[1].click();
      const x=P.x;keys.add('KeyD');tick(1/60);keys.clear();
      const city=P.name,move=P.x>x;
      $('places').click();$('areaTab').click();$('villages').querySelectorAll('button')[9].click();$('enter').click();drawFlat();
      return [flat,city,move,Number.isFinite(P.y),$('tours').hidden,!$('flat').hidden,P.x===6782&&P.z===-568]
    }""")
    assert r==[True,'Rathausgasse',True,True,True,True,True] and not errors,(r,errors)
    out['runs'].append(dict(browser=engine.name,version=b.version,nozip=nozip,result=r))
    page.close()
  finally:b.close()
print(out)
Path('fallback.json').write_text(json.dumps(out,indent=2))
