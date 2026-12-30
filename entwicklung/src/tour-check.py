from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os,hashlib
f=Path('Aarau_Real_R10.html').resolve()
result={'html':hashlib.sha256(f.read_bytes()).hexdigest(),'routes':[]}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 tab=b.new_page(offline=True,viewport=dict(width=420,height=730))
 tab.add_init_script("window.requestAnimationFrame=f=>window.advance=f")
 tab.goto(f.as_uri(),timeout=180000);tab.wait_for_function('ready',polling=100,timeout=180000)
 assert not tab.evaluate('flat')
 for i in range(1,17):
  row=tab.evaluate("""i=>{
  let r={goal:names[i],trips:[]};
  for(let rev of [false,true]){
   $('places').click();$('areaTab').click();$('villages').querySelectorAll('button')[i].click();
   if(backwards!==rev)$('direction').click();
   r.length=northLength;
   let dest=rev?track[0]:track.at(-1);
   $('northStart').click();
   if(!tour)throw Error(names[i]);
   $('pause').click();$('distance').value=Math.round(northLength*.62);$('distance').dispatchEvent(new Event('input'));
   let ok=tour.paused&&abs(tour.d-northLength*.62)<1;
   $('distance').value=0;$('distance').dispatchEvent(new Event('input'));$('pause').click();
   for(let j=0;j<4;j++)$('rate').click();
   let count=0,dt=1/60;
   while(tour&&count<24000){tick(dt);count++}
   r.trips.push({rev,ok,count,x:P.x,z:P.z,success:!tour&&$('trail').hidden&&!P.fly&&valid(P.x,P.z)&&hypot(P.x-dest[0],P.z-dest[1])<.001})
  }
  return r}""",i)
  print(row,flush=True);result['routes'].append(row)
 b.close()
Path('itineraries.json').write_text(json.dumps(result,indent=1,ensure_ascii=False))
assert all(r['ok'] and r['success']for a in result['routes'] for r in a['trips'])
