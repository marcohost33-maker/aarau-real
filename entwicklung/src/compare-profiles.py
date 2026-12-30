"""Generate local review profiles at failed side exits. Does not change the test set."""
import json,os,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
html=Path("Aarau_Real_R10.html").resolve()
old=json.load(open("comparison9.json"))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME')or None,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 tab=b.new_page(offline=True,viewport=dict(width=480,height=300))
 tab.add_init_script('window.requestAnimationFrame=f=>window.step=f')
 tab.goto(html.as_uri(),timeout=180000);tab.wait_for_function('ready',polling=100,timeout=180000)
 assert not tab.evaluate('flat')
 params=[[r[k]for k in ['angle','id','side','dir','f','maxJump','at']]for r in old['rows']]
 rows=tab.evaluate("""cases=>cases.map(([angle,id,side,dir,f,step,at])=>{
 const {chain:c,radius:r,high,approx}=approaches.find(a=>a.id===id&&a.side===side);
 let s=f*c.at(-1)[3],i=c.findIndex(p=>p[3]>=s),p=c[i-1],q=c[i],t=(s-p[3])/(q[3]-p[3]);
 const dx=q[0]-p[0],dz=q[1]-p[1],L=hypot(dx,dz),x=p[0]+t*dx,z=p[1]+t*dz;
 const n=Math.ceil((r+.6)*hypot(1,angle)/.028),u=(dir*dz+angle*dx)/L*(r+.6),v=(-dir*dx+angle*dz)/L*(r+.6);
 let H=ground(x,z),worst=0,dist=0,profile=[];
 for(let j=0;j<=n;j++){
  let X=x+u*j/n,Z=z+v*j/n,Y=ground(X,Z,H);
  if(abs(Y-H)>worst){worst=abs(Y-H);dist=j/n}
  profile.push([2645200+X,1249900-Z,350+Y,350+regionHeight(X,Z)].map(num=>Math.round(num*1000)/1000));H=Y
 }
 
 return {id,side,dir,angle,f,high:c.high,approx,radius:r,maxJump:worst,at:dist,profile,prev:step}
})""",params)
 b.close()
for r,v in zip(rows,old['rows']):
 assert len(v['profile'])==len(r['profile'])
 assert all([p[0],p[1],p[3]]==[q[0],q[1],q[3]] for p,q in zip(v['profile'],r['profile']))
 r['was']=[p[2] for p in v['profile']]
 r['first']=v['was'];r['initial']=v['prev']
actual=json.load(open("profiles.json"))
assert [{k:v for k,v in r.items()if k not in ['prev','was','first','initial']}for r in rows if r['maxJump']>.07]==actual['rows']
print(len(rows),sum(r['maxJump']<=.07 for r in rows))
Path('comparison.json').write_text(json.dumps(dict(hash=hashlib.sha256(html.read_bytes()).hexdigest(),rows=rows),separators=(',',':')))
