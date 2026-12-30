"""Pair virtual traversals by key. Archive failures individually for field follow-up."""
import csv,json
from pathlib import Path
def compare(data):
 summary={};changes=[]
 for label in 'A B C D E F As Bs Es Fs'.split():
  a,b=[data[label[0]+str(i)+label[1:]]for i in (9,10)]
  x,y=[{tuple(row[:4]):row[4] for row in q['out']} for q in (a,b)]
  assert x.keys()==y.keys() and len(x)==a['n']==b['n']
  assert len(x)==len(a['out'])==len(b['out'])
  wins={k for k in x if x[k]==7};new={k for k in y if y[k]==7}
  diff=sum(bool(v&2)!=bool(v&4)for v in y.values())
  summary[label]=[len(x),len(wins),len(new),len(new-wins),len(wins-new),diff]
  err={tuple(row[:4]):row[5:] for row in b['exceptions']}
  for k,v in y.items():
   if x[k]==7 and v==7:continue
   note='neu bestanden' if v==7 else 'neu auffällig' if x[k]==7 else 'weiter prüfen'
   changes.append([label,*k,x[k],v,note,*[round(n*1000,4)for n in err.get(k,())],*(['']*3 if v==7 else [])])
 return summary,changes
if __name__=='__main__':
 s,rows=compare(json.loads(Path('series.json').read_text())['results'])
 Path('comparison-stats.json').write_text(json.dumps(s,indent=2))
 with open('Abweichungen.csv','w',encoding='utf-8-sig',newline='')as f:
  writer=csv.writer(f,delimiter=';')
  writer.writerow('Reihe Achse Ende Anteil Richtung R9 R10 Befund Gehfehler_mm Sprintfehler_mm Stufe_mm'.split())
  writer.writerows(rows)
 for k,r in s.items():print(k,*r)
