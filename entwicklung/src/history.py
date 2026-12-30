"""Re-check the four supplied packages without modifying any archived file."""
import sys,json,hashlib,subprocess,zipfile,os,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
assert len(sys.argv)==5
def digest(x):return hashlib.sha256(x).hexdigest()
report=[]
with sync_playwright() as pw:
 for i,path in enumerate(sys.argv[1:],5):
  path=Path(path).resolve()
  with tempfile.TemporaryDirectory()as work:
   root=Path(work)
   with zipfile.ZipFile(path)as z:
    assert all((root/t).resolve().is_relative_to(root)for t in z.namelist())
    z.extractall(root)
   entries=(root/'SHA256SUMS.txt').read_text().splitlines()
   for line in entries:
    h,name=line.split(None,1);assert digest((root/name).read_bytes())==h
   f=root/('Aarau_Real_R%d.html'%i);sha=digest(f.read_bytes())
   for a in ['src/audit.py','src/build.py']:
    subprocess.run([sys.executable,a],cwd=root,check=True,stdout=subprocess.DEVNULL)
   assert digest(f.read_bytes())==sha
   b=pw.chromium.launch(executable_path=os.getenv('CHROME')or None,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
   page=b.new_page(offline=True,viewport={'width':480,'height':300})
   errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
   page.add_init_script("window.requestAnimationFrame=f=>window.advance=f")
   page.goto(f.as_uri(),timeout=180000);page.wait_for_function("ready",polling=100,timeout=180000)
   assert not page.evaluate("flat")
   stats=page.evaluate(Path('src/spans-test.js').read_text())
   stats.pop('results')
   stats['minWalk']=min(stats.pop('walk'))
   stats.update(html=sha,zip=digest(path.read_bytes()),manifest=len(entries),version=i,engine=b.version)
   stats['views']=page.evaluate("""()=>{
    $('mode').value='eco';$('mode').onchange();
    const g=renderer.getContext(),buf=new Uint8Array(4);
    return [3,1,9].map((id,j)=>{
     arrive(id);advance(130+j*17);g.readPixels(100,100,1,1,g.RGBA,g.UNSIGNED_BYTE,buf);
     return [P.name,renderer.info.render.calls,g.getError(),buf[3]]
    })
   }""")
   assert not errors and all(a[1]>0 and a[2:]==[0,255] for a in stats['views'])
   b.close()
   report.append(stats)
   print(i,len(entries),sha[:10],stats['full'],stats['minWalk'],flush=True)
   Path('history.json').write_text(json.dumps(report,indent=1))
