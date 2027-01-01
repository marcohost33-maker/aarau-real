// Prüft Web-Ausgabe und einzelne Datei in weiteren Browsern über deren eigenen WebDriver, ohne zusätzliche Pakete.
// Aufruf: node tests/browsertest.mjs firefox | webkitgtk | safari | iphone
// AARAU_TREIBER=<Pfad> und AARAU_BROWSER=<Pfad> wählen andere Programme, AARAU_BELEGE=<Ordner> speichert Bilder.
import { execFile, execFileSync, spawn } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { request } from "node:http";
import { createServer } from "node:net";
import { cpus, loadavg, tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { inflateSync } from "node:zlib";
import assert from "node:assert/strict";
import { ablage, abdruck, root, server } from "./webserver.mjs";
const art = process.argv[2], out = process.env.AARAU_BELEGE, programm = process.env.AARAU_BROWSER, lauf = promisify(execFile), schlaf = ms => new Promise(r => setTimeout(r, ms));
const arten = {
  firefox: { treiber: "geckodriver", port: p => ["--port", String(p), "--websocket-port", String(p + 1)], wunsch: { browserName: "firefox", webSocketUrl: true, "moz:firefoxOptions": { ...programm && { binary: programm }, args: [...process.env.DISPLAY ? [] : ["-headless"], "-width", "640", "-height", "400"], prefs: { "webgl.force-enabled": true } } } },
  webkitgtk: { treiber: "WebKitWebDriver", port: p => ["--port=" + p], wunsch: { "webkitgtk:browserOptions": { binary: programm || "/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser", args: ["--automation"] } } },
  safari: { treiber: "safaridriver", port: p => ["-p", String(p)], wunsch: { browserName: "safari" } },
  iphone: { treiber: "safaridriver", port: p => ["-p", String(p)], wunsch: { browserName: "safari", platformName: "iOS", "safari:useSimulator": true, "safari:deviceType": "iPhone" } },
};
assert.ok(arten[art], "Browser angeben: " + Object.keys(arten).join(", "));
const { treiber, port: schalter, wunsch } = arten[art], port = await new Promise(r => { const s = createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); });
const t0 = Date.now(), zeit = () => ((Date.now() - t0) / 1000).toFixed(0) + " s" + (art === "iphone" ? `, Last ${loadavg()[0].toFixed(0)}` : "");
// Anteil freier Rechenzeit während der nächsten zehn Sekunden
const frei = async () => { const summe = () => cpus().reduce(([i, g], c) => [i + c.times.idle, g + Object.values(c.times).reduce((a, b) => a + b)], [0, 0]), a = summe(); await schlaf(10000); const b = summe(); return (b[0] - a[0]) / (b[1] - a[1]); };
let geraet = null;
if (art === "iphone") {
  // Der Simulator braucht Minuten zum Hochfahren, länger als safaridriver wartet. Darum zuerst starten und Safari öffnen.
  const simctl = (...a) => execFileSync("xcrun", ["simctl", ...a], { encoding: "utf8", timeout: 420000 }), alle = Object.entries(JSON.parse(simctl("list", "devices", "available", "-j")).devices);
  let system; [system, geraet] = alle.filter(([n]) => n.includes("iOS")).flatMap(([n, g]) => g.filter(x => x.name.startsWith("iPhone")).map(x => [n.split(".").pop(), x])).at(-1);
  if (geraet.state !== "Booted") simctl("boot", geraet.udid); simctl("bootstatus", geraet.udid, "-b"); console.log(`iphone: ${geraet.name}, ${system}, hochgefahren nach ${zeit()}`);
  // Nach dem Hochfahren arbeitet iOS minutenlang im Hintergrund. Auf den kleinen GitHub-Rechnern dauerte ein Foto dann Minuten, und Seitenaufrufe liefen ab. Darum höchstens acht Minuten auf Ruhe warten.
  for (const ende = Date.now() + 480000; ;) { const f = await frei(); if (f > .4 || Date.now() > ende) { console.log(`iphone: ${(100 * f).toFixed(0)} % Rechenzeit frei nach ${zeit()}`); break; } }
  simctl("launch", geraet.udid, "com.apple.mobilesafari"); await schlaf(8000); wunsch["safari:deviceUDID"] = geraet.udid; delete wunsch["safari:deviceType"];
}
const prozess = spawn(process.env.AARAU_TREIBER || treiber, schalter(port), { stdio: ["ignore", "ignore", "inherit"] });
prozess.on("error", e => { console.error("Treiber startet nicht: " + e.message); process.exit(1); });
let sitzung = "", bidi = null;
// Jeder Aufruf hat seine eigene Verbindung: Der Treiber schliesst ruhende, während ein langsames Foto entsteht.
async function ruf(weg, inhalt, ms = 120000) {
  const { ok, text } = await new Promise((r, e) => {
    const a = request({ host: "127.0.0.1", port, path: sitzung + weg || "/", agent: false, timeout: ms, method: inhalt === undefined ? "GET" : inhalt === null ? "DELETE" : "POST", headers: { "content-type": "application/json" } }, x => { const t = []; x.on("data", d => t.push(d)); x.on("error", e); x.on("end", () => r({ ok: x.statusCode < 300, text: Buffer.concat(t).toString() })); });
    a.on("timeout", () => a.destroy(Error(`${weg}: keine Antwort nach ${ms / 1000} s`))); a.on("error", x => e(Error(`${weg}: ${x.message}${prozess.exitCode ?? prozess.signalCode ? `, Treiber beendet (${prozess.exitCode ?? prozess.signalCode})` : ""}`))); a.end(inhalt ? JSON.stringify(inhalt) : undefined);
  }), v = JSON.parse(text).value;
  if (!ok) throw Error(`${weg}: ${v?.error} ${String(v?.message).slice(0, 300)}`); return v;
}
// Firefox führt klassische WebDriver-Skripte in einer Sandbox aus, die let und const der Seite nicht sieht. BiDi rechnet in der Seite selbst.
async function verbinde(url) {
  const ws = new WebSocket(url), offen = new Map(), fehler = []; let n = 0; await new Promise((r, e) => { ws.onopen = r; ws.onerror = () => e(Error("BiDi nicht erreichbar")); });
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.method === "log.entryAdded" && d.params.level === "error") fehler.push(d.params.text); const o = offen.get(d.id); if (o) { offen.delete(d.id); d.type === "error" ? o[1](Error(d.message)) : o[0](d.result); } };
  const sende = (method, params) => new Promise((r, e) => { offen.set(++n, [r, e]); ws.send(JSON.stringify({ id: n, method, params })); });
  await sende("session.subscribe", { events: ["log.entryAdded"] }); return { sende, fehler, zu: () => ws.close() };
}
// Rechnet einen Ausdruck in der Seite und gibt sein Ergebnis zurück. Versprechen werden abgewartet.
async function seite(ausdruck) {
  const code = `(async()=>JSON.stringify([await (${ausdruck})]))()`; let v;
  if (bidi) {
    const context = (await bidi.sende("browsingContext.getTree", { maxDepth: 0 })).contexts[0].context, r = await bidi.sende("script.evaluate", { expression: code, target: { context }, awaitPromise: true });
    if (r.type === "exception") throw Error(r.exceptionDetails.text); v = r.result.value;
  } else {
    v = await ruf("/execute/async", { script: `const fertig=arguments[arguments.length-1];${code}.then(fertig,e=>fertig("!"+e+" "+(e&&e.stack||"")))`, args: [] }); if (v?.[0] === "!") throw Error(v.slice(1, 500));
  }
  return JSON.parse(v)[0];
}
// Kurze Abfrage für Wartezeiten. Der Umweg über ein Versprechen kann beim Neuladen verloren gehen, dann antwortet der Treiber minutenlang nicht.
const frage = async was => bidi ? seite(was) : JSON.parse(await ruf("/execute/sync", { script: `return JSON.stringify([${was}])`, args: [] }, 30000))[0];
const zustand = "[location.pathname,document.readyState,typeof ready!=='undefined'&&ready,typeof flat!=='undefined'&&flat,document.visibilityState,Math.round(performance.now()/1000)+' s',document.getElementById('status')?.textContent,document.body&&document.body.innerText.replace(/\\s+/g,' ').slice(0,200)]";
const warte = async (was, ms = art === "iphone" ? 240000 : 90000) => {
  const ende = Date.now() + ms; let e, stumm = 0;
  for (;;) {
    try { if (await frage(was)) { if (stumm) console.log(`${art}: ${stumm} Abfragen ohne Antwort (${e.message}), danach bereit · ${zeit()}`); return; } } catch (x) { e = x; if (/keine Antwort/.test(x.message)) stumm++; }
    assert.ok(Date.now() < ende, `Zeit abgelaufen: ${was} · ${e || ""} · ${await frage(zustand).catch(String)} · Anfragen ${s.anfragen.slice(-12)}`); await schlaf(250);
  }
};
const gehe = url => ruf("/url", { url }, 260000), bereit = () => warte("typeof ready!=='undefined'&&ready"), gespeichert = () => warte("!document.getElementById('offlineWeg').hidden");
const bloecke = [...ablage.keys()].filter(n => n.startsWith("daten/")), geholt = s => s.anfragen.filter(n => n.startsWith("daten/"));

// Zählt Farben an 64 × 48 Stellen des gezeichneten Bildes, direkt aus WebGL im selben Schritt wie das Zeichnen. Der Umweg über eine 2D-Leinwand lieferte in Safari ein leeres Bild.
const gezeichnet = "(()=>{renderer.render(scene,camera);const g=renderer.getContext(),w=g.drawingBufferWidth,h=g.drawingBufferHeight,d=new Uint8Array(w*h*4),s=new Set();g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,d);for(let y=0;y<48;y++)for(let x=0;x<64;x++){const i=((y*h/48|0)*w+(x*w/64|0))*4;s.add(d[i]>>3<<10|d[i+1]>>3<<5|d[i+2]>>3)}return s.size})()";
// Dasselbe in einem Foto, also in dem, was man sieht. Nicht jedes Foto kann WebGL zeigen, darum gibt es zwei Quellen und eine Kontrollseite.
async function foto(name) {
  const quellen = { browser: async () => Buffer.from(await ruf("/screenshot"), "base64"), schirm: async () => {
    const datei = path.join(out || tmpdir(), `${art}-${name}-schirm.png`); if (art === "safari") await lauf("screencapture", ["-x", datei], { timeout: 30000 }); else if (geraet) await lauf("xcrun", ["simctl", "io", geraet.udid, "screenshot", datei], { timeout: 60000 }); else return null; return readFile(datei); } };
  const r = { text: "", zahl: 0, skizze: "" };
  for (const [q, f] of Object.entries(quellen)) { let b; try { const png = await f(); if (!png) continue; if (out) await writeFile(path.join(out, `${art}-${name}-${q}.png`), png); b = farben(png); } catch (e) { b = { zahl: 0, skizze: String(e).slice(0, 300) }; } r.text += `${r.text && ", "}${q} ${b.zahl}`; if (b.zahl >= r.zahl) Object.assign(r, b); }
  return r;
}
function farben(png) {
  const teile = [];
  const w = png.readUInt32BE(16), h = png.readUInt32BE(20), k = { 2: 3, 6: 4 }[png[25]]; assert.ok(png[24] === 8 && k && !png[28], "Unbekanntes PNG");
  for (let i = 8; i < png.length;) { const n = png.readUInt32BE(i); if (png.toString("latin1", i + 4, i + 8) === "IDAT") teile.push(png.subarray(i + 8, i + 8 + n)); i += n + 12; }
  const roh = inflateSync(Buffer.concat(teile)), zeile = w * k; let vor = Buffer.alloc(zeile); const satz = new Set(), skizze = [], wann = new Set(Array.from({ length: 24 }, (_, i) => Math.floor(h * (.25 + .5 * i / 24))));
  for (let y = 0, i = 0; y < h; y++) {
    const filter = roh[i++], jetzt = Buffer.from(roh.subarray(i, i += zeile));
    for (let x = 0; x < zeile; x++) { const a = x < k ? 0 : jetzt[x - k], b = vor[x], c = x < k ? 0 : vor[x - k], p = a + b - c, da = Math.abs(p - a), db = Math.abs(p - b), dc = Math.abs(p - c); jetzt[x] += [0, a, b, a + b >> 1, da <= db && da <= dc ? a : db <= dc ? b : c][filter]; }
    if (wann.has(y)) skizze.push(Array.from({ length: 64 }, (_, n) => { const x = Math.floor(w * n / 64) * k, [r, g, b] = jetzt.subarray(x, x + 3); satz.add(r >> 3 << 10 | g >> 3 << 5 | b >> 3); return " .:-=+*#%@"[(r + g + b) / 77 | 0]; }).join(""));
    vor = jetzt;
  }
  return { zahl: satz.size, skizze: skizze.join("\n") };
}
// Läuft 3D nicht, sagt die App nur «nicht verfügbar». Dieselbe Seite ohne Richtlinie und mit mitgeschriebenen Meldungen nennt den Grund.
async function grund() {
  const mit = "<script>window.meld=[];for(const k of ['warn','error']){const o=console[k];console[k]=(...a)=>{meld.push(k+': '+a.map(x=>x&&x.stack?x+' '+x.stack:String(x)).join(' ').slice(0,900));o.apply(console,a)}}addEventListener('error',e=>meld.push('fehler: '+e.message+' '+e.lineno))</script>";
  s.dateien.set("grund.html", Buffer.from(ablage.get("index.html").toString().replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, mit)));
  await gehe(new URL("grund.html", s.url).href); await bereit(); await schlaf(2000);
  return JSON.stringify(await seite("(()=>{const g=renderer&&renderer.getContext(),i=g&&g.getExtension('WEBGL_debug_renderer_info');return{flat,noGL,meld,grafik:i&&g.getParameter(i.UNMASKED_RENDERER_WEBGL),verloren:g&&g.isContextLost(),dpr:devicePixelRatio,browser:navigator.userAgent}})()"), null, 1);
}
const s = await server(); s.dateien.set("/aarau-real/eine.html", await readFile(process.env.AARAU_DATEI || path.join(root, "Aarau_Real_R21_1.html")));
try {
  for (let i = 0; ; i++) try { await ruf("/status", undefined, 5000); break; } catch (e) { if (i > 240) throw e; await schlaf(500); }
  let k; for (let i = 0; !k; i++) try { k = await ruf("/session", { capabilities: { alwaysMatch: wunsch } }, 300000); } catch (e) { if (i > 2) throw e; console.log("Sitzung kam nicht zustande, neuer Versuch: " + e.message.slice(0, 120)); await schlaf(10000); } sitzung = "/session/" + k.sessionId; if (k.capabilities.webSocketUrl) bidi = await verbinde(k.capabilities.webSocketUrl);
  await ruf("/timeouts", { script: 90000, pageLoad: art === "iphone" ? 240000 : 90000 });
  console.log(`${art}: ${k.capabilities.browserName} ${k.capabilities.browserVersion} ${k.capabilities.platformName || ""} · Sitzung nach ${zeit()}`);

  await gehe(s.url); await bereit(); await gespeichert();
  const g = await seite("({flat,noGL,gl:renderer&&renderer.capabilities.isWebGL2,groesste:renderer&&renderer.capabilities.maxTextureSize,fehler:renderer&&renderer.getContext().getError(),info:document.getElementById('offlineInfo').textContent})");
  if (g.flat || g.noGL || g.fehler) assert.fail(`3D läuft nicht: ${JSON.stringify(g)}\n${await grund().catch(String)}`);
  const modell = await seite(`(${abdruck})()`); assert.deepEqual(geholt(s).sort(), bloecke.sort(), "Block fehlt oder doppelt geladen");
  console.log(`${art}: 3D mit WebGL ${g.gl ? 2 : 1}, Texturen bis ${g.groesste} · Erststart nach ${zeit()} · ${g.info}`);

  // Gezeichnetes Bild, laufende Bilder und ein Stück zu Fuss.
  if (art === "safari") await ruf("/window/maximize", {}).catch(e => console.log("Fenster bleibt klein: " + e.message));
  await seite("arrive(3)"); await schlaf(1500); const region = { ...await foto("region"), gl: await seite(gezeichnet) };
  const weg = await seite("(()=>{visit(1);if(P.fly)land();const x=P.x,z=P.z;keys.add('KeyW');let l=0;for(let i=0;i<90;i++){tick(1/60);l=Math.max(l,Math.abs(P.y-ground(P.x,P.z)-1.7))}keys.clear();return[Math.hypot(P.x-x,P.z-z),l]})()");
  await schlaf(1500); const gasse = { ...await foto("gasse"), gl: await seite(gezeichnet) };
  const bilder = await seite("new Promise(f=>{let n=0;const e=performance.now()+2000,b=()=>{n++;performance.now()<e?requestAnimationFrame(b):f(n)};requestAnimationFrame(b)})");
  const farbig = `${region.gl} und ${gasse.gl} Farben gezeichnet, im Foto ${region.text} und ${gasse.text}`;
  assert.ok(region.gl > 60 && gasse.gl > 60, "Bild leer: " + farbig);
  if (region.zahl <= 60 || gasse.zahl <= 60) {
    // Zeigt das Foto eine winzige WebGL-Seite, muss es auch die App zeigen. Sonst sagt es nichts aus.
    s.dateien.set("kontrolle.html", Buffer.from("<!doctype html><style>body{margin:0;background:#183339}canvas{width:100vw;height:100vh;display:block}</style><canvas id=c width=640 height=480></canvas><script>const g=c.getContext('webgl2',{alpha:false});g.enable(g.SCISSOR_TEST);(function b(){for(let i=0;i<192;i++){g.scissor(i%16*40,(i/16|0)*40,40,40);g.clearColor(i%16/15,(i/16|0)/11,.5,1);g.clear(g.COLOR_BUFFER_BIT)}requestAnimationFrame(b)})()</script>"));
    await gehe(new URL("kontrolle.html", s.url).href); await schlaf(1500); const k = await foto("kontrolle"); await gehe(s.url); await bereit(); await gespeichert();
    assert.ok(k.zahl <= 60, `Bild nicht sichtbar: ${farbig}, Kontrollseite ${k.text}\n${region.skizze}\n\n${gasse.skizze}`);
    console.log(`${art}: Das Foto zeigt hier auch eine einfache WebGL-Seite nicht (${k.text} Farben) und zählt darum nicht.`);
  }
  assert.ok(weg[0] > 1 && weg[1] < .5, "Gehen: " + weg); assert.ok(bilder > 2, "Es entstehen keine Bilder");
  console.log(`${art}: ${farbig}, ${weg[0].toFixed(2)} m gegangen, ${bilder} Bilder in 2 s · ${zeit()}`);

  if (art !== "iphone") {
    // Echte Tastendrücke mit «Nur Pfeiltasten»: Das Umsetzen der Taste muss in jedem Browser greifen und beim Loslassen enden.
    const taste = async (typ, wert) => ruf("/actions", { actions: [{ type: "key", id: "t", actions: [{ type: typ, value: wert }] }] });
    await seite("(()=>{visit(1);if(P.fly)land();$('layout').value='arrows';$('layout').dispatchEvent(new Event('change',{bubbles:true}));document.activeElement.blur()})()");
    await taste("keyDown", "\uE013"); const unten = await seite("[...keys]"); await taste("keyUp", "\uE013"); await taste("keyDown", "d"); const d = await seite("[...keys]"); await taste("keyUp", "d");
    assert.deepEqual([unten, d, await seite("[...keys]")], [["KeyW"], [], []], "Nur Pfeiltasten"); await seite("(()=>{$('layout').value='normal';$('layout').dispatchEvent(new Event('change',{bubbles:true}))})()");
  }

  // Zweiter Start aus dem Lager, dann ganz ohne Server.
  s.anfragen.length = 0; await gehe(s.url); await bereit(); await gespeichert(); assert.deepEqual(geholt(s), [], "Blöcke erneut geladen");
  const offline = /startet hier auch ohne Netz/.test(await seite("document.getElementById('offlineInfo').textContent"));
  assert.ok(offline, "Kein Start ohne Netz: " + await seite("document.getElementById('offlineInfo').textContent"));
  // Mehrmals neu laden: WebKit zeigte dabei eine weisse Seite, solange der Service Worker mit einem Blob antwortete.
  const dauer = []; for (let i = 0; i < 5; i++) { const t = Date.now(); await ruf("/refresh", {}, 260000); await bereit(); dauer.push(((Date.now() - t) / 1000).toFixed(1)); }
  s.eingriff = () => "weg"; await gehe(s.url); await bereit(); assert.deepEqual(await seite(`(${abdruck})()`), modell, "Offline-Modell weicht ab");
  s.eingriff = null; await gespeichert(); await seite("$('offlineWeg').click()"); await warte("$('offlineInfo').textContent.startsWith('Entfernt')"); assert.deepEqual(await seite("caches.keys()"), []);
  console.log(`${art}: zweiter Start aus dem Lager, fünfmal neu geladen (${dauer.join(", ")} s), Start ohne Server, danach restlos entfernt · ${zeit()}`);

  await gehe(new URL("../eine.html", s.url).href); await bereit(); assert.ok(!await seite("flat"), "Einzelne Datei ohne 3D"); assert.deepEqual(await seite(`(${abdruck})()`), modell, "Modell weicht von der einzelnen Datei ab");
  if (bidi) assert.deepEqual(bidi.fehler.filter(f => !/NetworkError|Failed to fetch|Load failed/.test(f)), [], "Fehlermeldungen");
  console.log(`${art}: einzelne Datei mit gleichem Modell · Browsertest bestanden nach ${zeit()}`);
} catch (e) {
  // Ist der Rechner überlastet, sagt das mehr als die abgelaufene Zeit.
  if (art === "iphone") console.log(`iphone: gescheitert nach ${zeit()}\n${execFileSync("sh", ["-c", "sysctl vm.swapusage; ps -Aceo pcpu,rss,comm -r | head -9"], { encoding: "utf8" })}`);
  throw e;
} finally {
  if (sitzung) await ruf("", null, 20000).catch(() => 0); bidi?.zu(); prozess.kill(); s.zu();
}
