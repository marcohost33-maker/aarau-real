"""Optional full rebuild from pinned swisstopo source files. Run from package root."""
import json,subprocess,sys,hashlib,concurrent.futures
from pathlib import Path
from urllib.request import urlopen
from shutil import copyfileobj
def get(row):
 name,url=row
 path=Path(name)
 path.parent.mkdir(exist_ok=True,parents=True)
 if not path.is_file():
  partial=path.with_suffix('.part')
  with urlopen(url,timeout=120) as src, partial.open('wb') as dest:copyfileobj(src,dest)
  partial.replace(path)
 with path.open('rb') as stream:digest=hashlib.file_digest(stream,'sha256').hexdigest()
 if digest!=checks[name]:raise RuntimeError('Geänderte Quelle, manuell abgleichen: '+name)
if __name__=='__main__':
 checks=json.loads(Path('src/checks.json').read_text())
 with concurrent.futures.ThreadPoolExecutor(4) as pool:list(pool.map(get,json.loads(Path('src/sources.json').read_text()).items()))
 for step in ['src/gml','src/terrain','src/pack','geo/surface','geo/trim','src/build']:subprocess.run([sys.executable,step+'.py'],check=True)
