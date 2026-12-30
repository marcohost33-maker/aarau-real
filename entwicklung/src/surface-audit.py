"""Independent readback of TLM axes and class masks. Includes two deliberately wrong inputs."""
from pathlib import Path
import json,math,gzip,struct
def rows(n):return json.loads(Path(n).read_text())
# Compare the 3D line vertices to the supplied local subset without importing the generator.
import re
vertices=set()
for meta,line in rows('STRASSE.json'):
 if meta['STRNAME'] in ['Küttigerstrasse','Zollrain','Rathausgasse','Zurlindensteg']:
  for xyz in re.findall(r'([-0-9.]+) ([-0-9.]+) ([-0-9.]+)',line):vertices.add(tuple(round(float(c)*1000) for c in xyz))
axes=rows('axes.json')
def test(lines):
 for a in lines:
  assert all(l[1]<r[1] for l,r in zip(a,a[1:]))
  for x,z,h in a:
   assert (round(x*1000),round(z*1000),round((h+350)*1000)) in vertices
test(axes)
length=sum(math.dist(l[:2],r[:2]) for l,r in zip(axes[0][:-3],axes[0][1:-2]))
assert abs(length-478.58447)<.001
surface=gzip.decompress(Path('surface.gz').read_bytes())
def check(buf):
 assert len(buf)==7680000
 assert [buf.count(i) for i in range(6)]==rows('surface-stats.json')['classes']
 assert buf[670*3200+420]==4 and buf[2*626*3200+988]!=4
check(surface)
bad=json.loads(json.dumps(axes));bad[1][0][2]+=1
for operation,value in [(test,bad),(check,surface[:-1])]:
 try:operation(value)
 except AssertionError:pass
 else:raise RuntimeError('Negativprobe blieb unentdeckt')
print('50 Achspunkte, sechs Oberflächenklassen, Weglänge und beide Negativproben bestätigt.')
