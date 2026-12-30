from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright()as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME')or None)
 tab=b.new_page(offline=True,viewport=dict(width=375,height=667))
 errors=[];tab.on('pageerror',lambda e:errors.append(str(e)))
 tab.goto(Path("Aarau_Real_R7_Brueckenprofile.html").resolve().as_uri())
 for w,h in [(320,568),(375,667),(1280,720)]:
  tab.set_viewport_size(dict(width=w,height=h))
  assert tab.evaluate("""()=>{
    filter();const ok=group.length===80;
    for(let j=0;j<80;j++){
     select(j);
     if(+slider.value!==Math.round(row.at*(row.profile.length-1))||document.body.scrollWidth>innerWidth)return false
    }
    el('next').click();if(+list.value!==0)return false;
    let n=0;
    for(const a of [-.25,0,.25])for(const k of ['true','false']){
     el('direction').value=a;el('kind').value=k;filter();n+=group.length
    }
    el('direction').value=el('kind').value='all';filter();
    return ok&&n===80
  }"""),w
  if w==1280:tab.screenshot(path='profiles.jpg',quality=89)
 assert not errors
 print('80 profiles, 3 viewports and all filter combinations OK')
 b.close()
