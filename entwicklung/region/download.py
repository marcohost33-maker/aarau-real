from pathlib import Path
import subprocess,hashlib,json,concurrent.futures as cf
def download(item):
 n,u=item;dest=Path(n);dest.parent.mkdir(parents=True,exist_ok=True)
 if not dest.exists():
  temp=dest.with_suffix('.part')
  subprocess.run(['curl','--retry','3','--max-time','200','-fLsS',u,'-o',str(temp)],check=True)
  temp.replace(dest)
 with dest.open('rb') as f:h=hashlib.file_digest(f,'sha256').hexdigest()
 print(n,dest.stat().st_size,flush=True)
 return n,h
def fetch(urls):
 with cf.ThreadPoolExecutor(6) as p:return dict(p.map(download,urls.items()))
if __name__=='__main__':
 src=json.load(open('region/sources.json'))
 if fetch(src)!=json.load(open('region/checks.json')):raise RuntimeError('Geänderte Regionalquelle')
