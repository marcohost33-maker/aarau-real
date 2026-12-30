"""Standalone profile comparison with the same north-up LV95 orthophoto as the app."""
from pathlib import Path
import json,base64
from richtlinie import richtlinie
d=json.loads(Path('comparison.json').read_text(encoding='utf-8'))
axes=json.loads(Path('spans.json').read_text(encoding='utf-8'))
ids=sorted({r['id']for r in d['rows']})
d['axes']={i:[[round(2645200+x,3),round(1249900-z,3)]for x,z,h in axes[i][1]]for i in ids}
d['towns']=[[t[0],2645200+t[2],1249900-t[3]]for t in json.loads(Path('centres.json').read_text(encoding='utf-8'))]
for r in d['rows']:
 assert all(2638920<=p[0]<=2655080 and 1243900<=p[1]<=1255000 for p in r['profile'])
page=Path('src/profiles.html').read_text(encoding='utf-8').replace('ORTHO_IMAGE',base64.b64encode(Path('region.webp').read_bytes()).decode())
page=page.replace('DATA_ROWS',json.dumps(d,separators=(',',':'),ensure_ascii=False).replace('<','\\u003c'))
head='<!doctype html><html lang="de-CH"><meta charset="utf-8">'
assert page.startswith(head)
page=head+'\n<meta http-equiv="Content-Security-Policy" content="%s">'%richtlinie(page)+page[len(head):]
Path('Aarau_Real_R10_Brueckenprofile.html').write_text(page,encoding='utf-8',newline='\n')
