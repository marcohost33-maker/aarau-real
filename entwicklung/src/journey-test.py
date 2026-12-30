"""Use native rendering callbacks and real button events. No timing overrides."""
import json,os,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
html=Path('Aarau_Real_R10.html').resolve()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME')or None,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 tab=b.new_page(offline=True,has_touch=True,viewport={'width':375,'height':667})
 errors=[];tab.on('pageerror',lambda e:errors.append(str(e)))
 tab.goto(html.as_uri(),timeout=180000);tab.wait_for_function('ready&&!flat',polling=100,timeout=180000)
 ev=tab.evaluate
 ev("""()=>{$('mode').value='eco';$('mode').onchange();visit(1)}""")
 pose=ev("[P.x,P.y,P.z,P.yaw,P.pitch,P.fly,regionSelected,pickIndex]")
 tab.tap('#settings');tab.tap('#startJourney')
 tab.wait_for_function('travel?.rows.length>=1',polling=100,timeout=60000)
 tab.keyboard.press('Escape')
 tab.wait_for_function("!travel&&!$('prefs').hidden&&!$('shade').hidden",polling=100)
 assert ev("[P.x,P.y,P.z,P.yaw,P.pitch,P.fly,regionSelected,pickIndex]")==pose
 assert ev("journey===null")
 tab.tap('#startJourney')
 tab.wait_for_function('!travel&&journey?.rows.length===10',polling=100,timeout=120000)
 assert ev("[P.x,P.y,P.z,P.yaw,P.pitch,P.fly,regionSelected,pickIndex]")==pose
 with tab.expect_download()as d:tab.tap('#getJourney')
 result=json.loads(Path(d.value.path()).read_text())
 assert [v['index']for v in result['rows']]==[1,3,9,7,11]*2 and all(v['nextFrameMs']>0 and v['calls']>0 for v in result['rows'])
 assert not errors,errors
 print(result['median'],result['max'],flush=True)
 result.update(hash=hashlib.sha256(html.read_bytes()).hexdigest(),cancelledAndRestored=True,engine=b.version)
 Path('journey.json').write_text(json.dumps(result,indent=1))
 b.close()
