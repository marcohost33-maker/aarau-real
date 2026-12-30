"""Count resident objects during return visits. Also cross-check local water texels vs global collision data."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os,hashlib
f=Path('Aarau_Real_R10.html').resolve()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 tab=b.new_page(offline=True,viewport=dict(width=480,height=300))
 tab.add_init_script('window.requestAnimationFrame=f=>window.advance=f')
 tab.goto(f.as_uri(),timeout=180000);tab.wait_for_function('ready',polling=100,timeout=180000)
 assert not tab.evaluate('flat')
 result=tab.evaluate("""()=>{
 let total=0,inside=0,stamps=[],errors=0,retained=0,water=0,probe=0,miss=0;
 for(let [k,arr] of [...treeCells]){
  let j=arr[0];total+=arr.length;
  let group=crownRecords(treeX(j),treeZ(j));retained+=group.length;
  for(let p of group)if(core(treeX(p),treeZ(p)))inside++
 }
 $('mode').value='eco';$('mode').onchange();
 const gl=renderer.getContext(),px=new Uint8Array(4);
 for(let pass=0;pass<3;pass++)for(let id of [3,9,7,11,1]){
  arrive(id,true);advance(100+stamps.length*20);
  gl.readPixels(120,110,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
  if(gl.getError()||px[3]!==255)errors++;
  const layer=uniforms.rivers.value.image.data,{x,z}=P,base=uniforms.bank.value;
  for(let v=0;v<1024;v+=7)for(let u=0;u<1024;u+=7){
   const wetHere=shoreWet(base.x+(u+.5)/2,base.y+(v+.5)/2);
   probe++;if(wetHere)water++;
   if(wetHere!==!!layer[u+v*1024])miss++
  }
  stamps.push({pass,id,geometry:renderer.info.memory.geometries,textures:renderer.info.memory.textures,cells:liveTiles.size,ground:terrainTiles.size,scene:scene.children.length})
 }
 return {total,retained,inside,water,probe,miss,stamps,errors}
 }""")
 result['html']=hashlib.sha256(f.read_bytes()).hexdigest()
 print(result)
 Path('revisit.json').write_text(json.dumps(result,indent=1))
 assert not result['miss'] and result['water'] and not result['errors'] and not result['inside']
 b.close()
