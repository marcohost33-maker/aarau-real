"""Local, read-only HTTP entry point. No external listener or cloud service."""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit
from pathlib import Path
from hashlib import sha256
import json,webbrowser,threading,sys
root=Path(__file__).resolve().parent.parent
data=(root/'Aarau_Real_R10.html').read_bytes()
digest=sha256(data).hexdigest()
stats=json.loads((root/'stats.json').read_bytes())
class App(BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_HEAD(self):self.do_GET()
 def end_headers(self):
  self.send_header("Cache-Control","no-store")
  self.send_header("X-Content-Type-Options","nosniff")
  self.send_header("Referrer-Policy","no-referrer")
  self.send_header("Permissions-Policy","camera=(), microphone=(), geolocation=()")
  self.send_header("Content-Security-Policy","default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
  super().end_headers()
 def do_GET(self):
  path=urlsplit(self.path).path
  if path in ('/','/index.html','/Aarau_Real_R10.html'): body,mime=data,'text/html; charset=utf-8'
  elif path=='/api/model':body,mime=json.dumps(dict(stats,version='R10',sha256=digest,crs='EPSG:2056',bounds=[2638920,1243900,2655080,1255000],region=json.loads((root/"inventory.json").read_text()),coreBounds=[2645200,1248700,2646800,1249900])).encode(),'application/json'
  else:return self.send_error(404)
  self.send_response(200);self.send_header('Content-Type',mime);self.send_header('Content-Length',str(len(body)))
  self.end_headers()
  if self.command!='HEAD':self.wfile.write(body)
if __name__=='__main__':
 with ThreadingHTTPServer(('127.0.0.1',0),App) as server:
  url='http://127.0.0.1:%d/'%server.server_port
  print(url,flush=True)
  if '--no-browser' not in sys.argv:threading.Timer(.4,webbrowser.open,args=(url,)).start()
  try:server.serve_forever()
  except KeyboardInterrupt:pass
