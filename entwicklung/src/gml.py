import re,zipfile,json,numpy as np
out={}
for k in ('6.zip','7.zip'):
 z=zipfile.ZipFile(k)
 with z.open(z.namelist()[0]) as f:
  b=b''
  while c:=f.read(4194304):
   parts=(b+c).split(b'</bldg:Building>');b=parts.pop()
   for v in parts:
    a=re.search(b'<gml:posList>([^<]+)',v)
    if not a:continue
    x,y,h=map(float,a[1].split()[:3])
    if not (2645100<x<2646900 and 1248600<y<1250000):continue
    uid=re.search(b'<bldg:Building gml:id="(.*?)"',v)[1].decode()
    surfs={}
    for typ,val in re.findall(rb'<bldg:(\w+Surface) gml:id=.*?>(.*?)</bldg:\1>',v,re.S):
     for face in re.findall(rb'<gml:Polygon .*?>(.*?)</gml:Polygon>',val,re.S):
      rings=[]
      for s in re.findall(b'<gml:posList>([^<]+)',face):
       p=np.fromstring(s,sep=' ').reshape(-1,3)[:-1]
       p=(p[:,[0,2,1]]-[2645200,350,1249900])*[1,1,-1]
       if len(p)>2:rings.append(p.round(3).tolist())
      if rings:surfs.setdefault(typ.decode(),[]).append(rings)
    out[uid]=surfs
print(len(out),{k:sum(len(v.get(k,[])) for v in out.values()) for k in set().union(*[v.keys() for v in out.values()])})
json.dump(out,open('raw.json','w'),separators=(',',':'))
