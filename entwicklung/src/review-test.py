from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright()as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME')or None)
 tab=b.new_page(offline=True,viewport=dict(width=375,height=667))
 errors=[];tab.on('pageerror',lambda e:errors.append(str(e)))
 tab.goto(Path("Aarau_Real_R10_Brueckenprofile.html").resolve().as_uri())
 tab.wait_for_function("ortho.naturalWidth===4040&&ortho.naturalHeight===2775")
 for w,h in [(320,568),(375,667),(1280,720)]:
  tab.set_viewport_size(dict(width=w,height=h))
  assert tab.evaluate("""()=>{
    el('statusFilter').value='recent';filter();const ok=group.length===6&&group.every(r=>r.prev>.07);
    el('statusFilter').value='all';filter();if(group.length!==48)return false;
    for(let j=0;j<48;j++){
     el('scale').value=[400,1500,5000][j%3];select(j);
     const c=el('loc'),px=c.getContext('2d').getImageData(...c.dataset.probe.split(",").map(Number),1,1).data;
     if(px[0]!==255||px[1]!==180||px[2]!==116||!el('near').textContent)return false;
     if(+slider.value!==Math.round(row.at*(row.profile.length-1))||document.body.scrollWidth>innerWidth)return false
    }
    el('next').click();if(+list.value!==0)return false;
    let n=0;
    for(const a of [-.25,0,.25])for(const k of ['true','false']){
     el('direction').value=a;el('kind').value=k;filter();n+=group.length
    }
    el('direction').value=el('kind').value='all';filter();
    for(const [f,total] of [['open',0],['fixed',48],['all',48],['recent',6]]){
      el('statusFilter').value=f;el('statusFilter').dispatchEvent(new Event('change'));
      if(group.length!==total||group.some(r=>r.was.length!==r.profile.length||r.initial<=.07||r.first.length!==r.profile.length))return false
    }
    return ok&&n===48
  }"""),w
  if w==1280:tab.screenshot(path='profiles.jpg',quality=89,full_page=True)
 assert not errors
 print('48 profiles, 3 viewports and all filter combinations OK')
 b.close()
