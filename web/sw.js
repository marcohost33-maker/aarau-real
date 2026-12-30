// Öffnet die Seite ohne Netz aus dem Lager. Mit Netz gilt die Antwort des Servers. Die Datenblöcke verwaltet die Seite selbst.
addEventListener('install',()=>skipWaiting());
addEventListener('activate',e=>e.waitUntil(clients.claim()));
addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(seite(e.request))});
async function seite(anfrage){
 const kopie=await caches.open('aarau-real-seite').then(c=>c.match('./')).catch(()=>null);
 // no-cache fragt immer beim Server nach: Der Zwischenspeicher könnte eine neue Seite haben, deren Blöcke noch fehlen.
 if(!kopie)return fetch(anfrage,{cache:'no-cache'});
 // Zur Kopie führen: Netzfehler, Serverfehler, 4 s ohne neue Daten oder 10 s insgesamt. Eine zurückgezogene Seite (404) bleibt zurückgezogen.
 // Die Seite wird ganz gelesen, bevor sie zählt. Reisst die Verbindung mitten darin, bliebe sonst eine halbe Seite stehen.
 const halt=new AbortController(),ende=setTimeout(()=>halt.abort(),10000);let uhr;
 const wecke=()=>{clearTimeout(uhr);uhr=setTimeout(()=>halt.abort(),4000)};
 try{
  wecke();const antwort=await fetch(anfrage,{cache:'no-cache',signal:halt.signal});
  if(antwort.status>=500)return kopie;
  if(!antwort.ok)return antwort;
  const teile=[];let n=0;
  for(const leser=antwort.body.getReader();;){const {done,value}=await leser.read();if(done)break;teile.push(value);n+=value.length;wecke()}
  // Bytes, kein Blob: WebKit liest eine Blob-Antwort über deren blob:-Adresse nach. Fehlt sie dann schon, bleibt die Seite weiss (WebKitBlobResource 1).
  const bytes=new Uint8Array(n);n=0;for(const t of teile){bytes.set(t,n);n+=t.length}
  return new Response(bytes,{headers:{'content-type':antwort.headers.get('content-type')||'text/html; charset=utf-8'}})
 }catch{return kopie}
 finally{clearTimeout(uhr);clearTimeout(ende)}
}
