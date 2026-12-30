"""Take unedited screenshots from the actual offline build."""
import os
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=b.new_page(viewport={'width':1180,'height':724},offline=True)
 page.add_init_script('window.requestAnimationFrame=f=>window.captureFrame=f')
 page.goto(Path('Aarau_Real_R10.html').resolve().as_uri())
 page.wait_for_function('ready',polling=100,timeout=180000)
 assert not page.evaluate('flat')
 page.evaluate("()=>{arrive(3);captureFrame(100);}")
 page.screenshot(path="Buchs.jpg",quality=92)
 page.evaluate("()=>{$('places').click();choose(3)}")
 page.screenshot(path="Region.jpg",quality=92)
 page.set_viewport_size({'width':375,'height':667})
 page.evaluate("()=>{resize();arrive(11,true);captureFrame(140);}")
 page.wait_for_timeout(2500)
 page.screenshot(path="Rombach.jpg",quality=92)
 b.close()
