// Web-Ausgabe: holt die Datenblöcke einzeln vom eigenen Server, prüft jeden und behält ihn für den nächsten Start.
// Die App dahinter ist dieselbe wie in der einzelnen Datei. Hier werden nur ihre beiden Lesefunktionen ersetzt.
const BLOECKE=/*BLOECKE*/,KENNUNG='/*KENNUNG*/';
const geladen=new Map(),ablagen=[],LAGER='aarau-real-daten',SEITE='aarau-real-seite';
const mb=n=>(n/1e6).toFixed(1).replace('.',',');
binaryBytes=name=>{const b=geladen.get(name);geladen.delete(name);if(!b)throw Error('Block fehlt: '+name);return b};
uncompress=async name=>new Response(new Blob([binaryBytes(name)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
async function stimmt(bytes,summe){
 if(!crypto.subtle)return true;
 const h=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
 return Array.from(h,x=>x.toString(16).padStart(2,'0')).join('')===summe
}
const oeffneLager=async name=>{try{return await caches.open(name)}catch{return null}};
async function vomServer(url,groesse,summe,frisch,zaehle){
 // Bricht ab, wenn 45 s lang nichts ankommt. Die Grösse ist bekannt, der Fortschritt hängt also nicht von Content-Length ab.
 const halt=new AbortController();let uhr;
 const wecke=()=>{clearTimeout(uhr);uhr=setTimeout(()=>halt.abort(),45000)};
 try{
  wecke();const antwort=await fetch(url,{signal:halt.signal,cache:frisch?'reload':'default'});
  if(!antwort.ok)throw Error('HTTP '+antwort.status);
  const ziel=new Uint8Array(groesse),leser=antwort.body.getReader();let n=0;
  for(;;){
   const {done,value}=await leser.read();if(done)break;
   if(n+value.length>groesse)throw Error('zu lang');
   ziel.set(value,n);n+=value.length;wecke();zaehle(n)
  }
  if(n!==groesse||!await stimmt(ziel,summe))throw Error('Prüfwert stimmt nicht');
  return ziel
 }finally{clearTimeout(uhr)}
}
async function holeBlock([name,datei,groesse,summe],zaehle){
 const url='daten/'+datei,lager=await oeffneLager(LAGER);
 try{
  const alt=await lager?.match(url);
  if(alt){
   const bytes=new Uint8Array(await alt.arrayBuffer());
   if(bytes.length===groesse&&await stimmt(bytes,summe)){zaehle(groesse);geladen.set(name,bytes);return}
   await lager.delete(url)
  }
 }catch(e){console.warn('Lager nicht lesbar',e)}
 for(let versuch=0;;versuch++)try{
  const bytes=await vomServer(url,groesse,summe,versuch>0,zaehle);
  geladen.set(name,bytes);if(lager)ablagen.push(lager.put(url,new Response(bytes)));return
 }catch(e){
  zaehle(0);if(versuch===2)throw e;
  await new Promise(r=>setTimeout(r,1000+versuch*2000))
 }
}
async function ladeAlles(){
 const alles=BLOECKE.reduce((s,b)=>s+b[2],0),stand=BLOECKE.map(()=>0);$('ladung').max=alles;
 const zeige=()=>{const n=stand.reduce((a,b)=>a+b);$('ladung').value=n;$('status').textContent=mb(n)+' von '+mb(alles)+'\u00a0MB geladen'};
 // Alle Blöcke zu Ende laden, auch wenn einer fehlt: «Nochmals» holt dann nur noch diesen.
 const fehler=(await Promise.allSettled(BLOECKE.map((b,i)=>holeBlock(b,n=>{stand[i]=n;zeige()})))).find(r=>r.reason);
 if(fehler){await Promise.allSettled(ablagen);throw fehler.reason}
 const bild=name=>URL.createObjectURL(new Blob([binaryBytes(name)],{type:'image/webp'}));
 PHOTO=bild('ortho');FAR=bild('region');$('ladung').hidden=true;$('status').textContent='Aarau und Umgebung werden aufgebaut …'
}
// Die Seite kommt erst ins Lager, wenn alle ihre Blöcke nachweislich dort liegen. Offline passt so immer beides zusammen.
async function behalte(){
 let text='Ohne Netz startet die App in diesem Browser nicht. Dafür gibt es die einzelne Datei.',neuer=false;
 const url=b=>new URL('daten/'+b[1],location).href;
 try{
  const alles=(await Promise.allSettled(ablagen)).every(r=>r.status==='fulfilled'),seite=await caches.open(SEITE),lager=await caches.open(LAGER);
  let da=0;for(const b of BLOECKE)if(await lager.match(url(b)))da++;
  if(da<BLOECKE.length)text=alles?'Noch nicht alles gespeichert. Der nächste Start mit Netz ergänzt den Rest.':'Auf diesem Gerät liess sich nicht alles speichern. Ohne Netz hilft die einzelne Datei.';
  else{
   try{
    const antwort=await fetch('./',{cache:'no-cache',signal:AbortSignal.timeout(20000)}),html=await antwort.text();
    if(antwort.ok&&html.includes(KENNUNG))await seite.put('./',new Response(html,{headers:{'content-type':'text/html; charset=utf-8'}}));else neuer=antwort.ok
   }catch(e){console.warn('Seite nicht abgelegt',e)}
   const kopie=await seite.match('./');
   if(kopie&&(await kopie.text()).includes(KENNUNG)){
    const gueltig=new Set(BLOECKE.map(url));
    for(const r of await lager.keys())if(!gueltig.has(r.url))await lager.delete(r);
    await navigator.serviceWorker.register('sw.js');
    // Vom Startbildschirm aus darf der Browser die Daten auf Dauer behalten. In einem Tab nicht: Firefox fragt dort nach.
    if(navigator.standalone||matchMedia('(display-mode:standalone)').matches)await navigator.storage?.persist?.().catch(()=>0);
    text='Die App startet hier auch ohne Netz. Sie belegt '+mb(BLOECKE.reduce((s,b)=>s+b[2],0))+'\u00a0MB. Bilder und Standorte werden nicht gespeichert.'
   }
  }
 }catch(e){console.warn('Kein Start ohne Netz',e)}
 $('offlineInfo').textContent=text+(neuer?' Eine andere Fassung ist da: Seite neu laden.':'');
 // Was gespeichert ist, lässt sich immer entfernen, auch wenn es für den Start ohne Netz nicht reicht.
 try{for(const n of [LAGER,SEITE])if((await (await caches.open(n)).keys()).length)$('offlineWeg').hidden=false}catch{}
}
$('offlineWeg').onclick=async()=>{
 $('offlineWeg').hidden=true;
 // Auf derselben Adresse können andere Projekte liegen. Nur die eigenen Lager werden gelöscht.
 for(const n of await caches.keys())if(n===LAGER||n===SEITE)await caches.delete(n);
 for(const r of await navigator.serviceWorker?.getRegistrations()??[])if(r.scope===new URL('./',location).href)await r.unregister();
 $('offlineInfo').textContent='Entfernt. Der nächste Start lädt die Daten neu und speichert sie wieder.'
};
// iOS beendet Seiten mit viel Speicherbedarf ohne Ereignis und lädt sie neu, notfalls immer wieder. Eine Notiz in diesem Tab zählt solche Abbrüche:
// Nach dem ersten startet die App im Sparmodus, nach dem zweiten ohne 3D. Eine Minute ohne Abbruch oder ein neuer Tab beginnt von vorn.
const NOTIZ='aarau-real-abbruch',notiere=n=>{try{n?sessionStorage.setItem(NOTIZ,n):sessionStorage.removeItem(NOTIZ)}catch{}};
function starte(){
 let mal=0;try{mal=+sessionStorage.getItem(NOTIZ)||0}catch{}
 // Verlassen und Wegwischen sind keine Abbrüche: Nur solange die App sichtbar läuft, steht einer mehr in der Notiz.
 const laeuft=()=>notiere(document.hidden?mal:mal+1);
 laeuft();document.addEventListener('visibilitychange',laeuft);addEventListener('pagehide',()=>notiere(mal));addEventListener('pageshow',laeuft);
 setTimeout(()=>{mal=0;laeuft()},60000);
 if(mal===1)$('mode').value='eco';
 if(mal>1){const hole=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(art,...rest){return /webgl/.test(art)?null:hole.call(this,art,...rest)}}
 startApp();
 if(mal){const uhr=setInterval(()=>{if(ready){clearInterval(uhr);toast(mal>1?'3D brach mehrmals ab · Luftbild aktiv':'Letzter Start brach ab · Sparmodus aktiv')}},200)}
}
// Zwei Fenster mit verschiedenen Fassungen räumen nacheinander auf, nie gleichzeitig.
ladeAlles().then(()=>{starte();return navigator.locks?navigator.locks.request(LAGER,behalte):behalte()},e=>{
 console.warn(e);$('ladung').hidden=true;
 $('status').textContent=location.protocol==='file:'?'Diese Ausgabe braucht einen Webserver. Für das eigene Gerät gibt es die einzelne Datei.':'Die Kartendaten kamen nicht vollständig an. Bereits geladene Teile bleiben erhalten.';
 $('nochmals').hidden=location.protocol==='file:'
});
$('nochmals').onclick=()=>location.reload();
