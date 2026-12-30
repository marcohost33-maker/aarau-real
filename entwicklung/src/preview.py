"""Capture a real offline WebGL frame of the app without any image postprocessing."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME')or None,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=b.new_page(viewport=dict(width=1300,height=800),device_scale_factor=1,offline=True)
 page.add_init_script('window.requestAnimationFrame=f=>window.single=f')
 page.goto(Path('Aarau_Real_R10.html').resolve().as_uri())
 page.wait_for_function('ready',polling=100,timeout=180000)
 assert not page.evaluate('flat')
 page.evaluate("""()=>{$('mode').value='max';$('mode').onchange();showArt(0);single(100);renderer.getContext().finish()}""")
 page.screenshot(path='Aarau_Real_R10_Dachhimmel.jpg',quality=94)
 b.close()
