// AARAU_WEB=<Ordner> und AARAU_BASIS=/ prüfen den Ordner für Cloudflare an der Wurzel. AARAU_TEIL=ablauf,update,stoerung,lager,abbruch,startseite fährt einzelne Teile nacheinander.
// Prüft die Web-Ausgabe an einem eigenen Server: gleiches Modell wie die einzelne Datei, Fortschritt, Prüfwerte, offline, Update, Löschen.
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { gzipSync, gunzipSync } from "node:zlib";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { BASIS, ablage, abdruck as fingerabdruck, root, server, sha } from "./webserver.mjs";
const out = process.env.AARAU_BELEGE;
const { chromium } = createRequire(process.env.AARAU_MODULE || path.join(root, "tests/package.json"))("playwright");
const DATEI = process.env.AARAU_DATEI || path.join(root, "Aarau_Real_R21_3.html");
async function besuch(browser, fremd = false) {
  const c = await browser.newContext({ viewport: { width: 640, height: 400 } }), p = await c.newPage(), fehler = [];
  p.on("pageerror", e => fehler.push(String(e))); c.on("request", r => /^(https?|wss?):\/\/(?!127\.0\.0\.1)/.test(r.url()) && fehler.push("fremde Adresse " + r.url()));
  await p.addInitScript("window.requestAnimationFrame=f=>(window.naechstesBild=f,1);document.addEventListener('securitypolicyviolation',e=>(window.verstoss=window.verstoss||[]).push(e.violatedDirective+' '+e.blockedURI))");
  return { c, p, fehler };
}
const warte = async (p, was, ms = 45000) => { const ende = Date.now() + ms; for (;;) { try { if (await p.evaluate(was)) return; } catch { /* Seite lädt gerade */ } assert.ok(Date.now() < ende, "Zeit abgelaufen: " + was + " · " + await p.evaluate("document.body.innerText").catch(() => "")); await p.waitForTimeout(100); } };
const bereit = p => warte(p, "typeof ready!=='undefined'&&ready"), gespeichert = p => warte(p, "!document.getElementById('offlineWeg').hidden");
const inhalt = p => p.evaluate(async () => { const r = {}; for (const n of await caches.keys()) r[n] = (await (await caches.open(n)).keys()).map(q => q.url.split("/").pop()).sort(); return r; });
const abdruck = p => p.evaluate(fingerabdruck);
const start = () => chromium.launch({ args: process.env.AARAU_GRAFIK?.split(" ") ?? ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] });
const ANZAHL = [...ablage.keys()].filter(n => n.startsWith("daten/")).length;

async function ablauf() {
  const browser = await start(), s = await server(), { c, p, fehler } = await besuch(browser);
  try {
    await p.addInitScript("window.verlauf=[];new MutationObserver(()=>{const e=document.getElementById('ladung');if(e&&!e.hidden)verlauf.push(e.value)}).observe(document,{subtree:true,childList:true,characterData:true})");
    s.zeit = 3; await p.goto(s.url); await warte(p, "document.getElementById('ladung').value>0"); if (out) await p.screenshot({ path: path.join(out, "web-laden.jpg"), type: "jpeg", quality: 88 });
    await p.evaluate("caches.open('fremdes-projekt').then(c=>c.put('/x',new Response('x')))");
    await bereit(p); await gespeichert(p); s.zeit = 0;
    const v = await p.evaluate("[verlauf,$('ladung').max]"), bloecke = [...ablage.keys()].filter(n => n.startsWith("daten/"));
    const zurueck = v[0].findIndex((x, i) => i && x < v[0][i - 1]);
    assert.ok(new Set(v[0]).size >= 10 && zurueck < 0 && v[0].at(-1) === v[1], `Fortschritt nicht stetig bis zum Ende: ${v[0].length} Schritte, zurück bei ${zurueck}, Ende ${v[0].at(-1)} von ${v[1]}`);
    assert.deepEqual(s.anfragen.filter(n => n.startsWith("daten/")).sort(), bloecke.sort(), "Block fehlt oder doppelt geladen");
    const f = await besuch(browser); await f.p.goto(pathToFileURL(DATEI).href); await bereit(f.p);
    const [a, b] = [await abdruck(p), await abdruck(f.p)]; await f.c.close(); assert.deepEqual(a, b, "Modell weicht von der einzelnen Datei ab");
    console.log(`Erststart: ${v[0].length} Fortschritte, ${bloecke.length} Blöcke je einmal geladen, Modell gleich wie in der einzelnen Datei`);

    let l = await inhalt(p); assert.equal(l["aarau-real-daten"].length, bloecke.length); assert.equal(l["aarau-real-seite"].length, 1);
    s.anfragen.length = 0; await p.reload(); await bereit(p); await gespeichert(p); assert.deepEqual(s.anfragen.filter(n => n.startsWith("daten/")), [], "Blöcke erneut geladen");
    s.eingriff = () => "weg"; await p.reload(); await bereit(p); await gespeichert(p); assert.deepEqual(await abdruck(p), b, "Offline-Modell weicht ab");
    if (out) { await p.evaluate("$('settings').click();$('offline').scrollIntoView()"); await p.screenshot({ path: path.join(out, "web-offline.jpg"), type: "jpeg", quality: 88 }); }
    // Vor dem hängenden Server, sonst wartet diese Anfrage hinter jener und die Zeitgrenze greift statt der Prüfung auf Vollständigkeit.
    s.eingriff = n => n === "index.html" ? "halb" : null; s.halbe = 0; await p.goto(s.url, { timeout: 20000 }); await bereit(p); assert.ok(s.halbe > 0, "Abbruch mitten in der Seite fand nicht statt");
    s.eingriff = n => n === "index.html" ? "haengt" : null; const t = Date.now(); await p.goto(s.url, { waitUntil: "commit" }); await bereit(p); assert.ok(Date.now() - t < 30000);
    s.eingriff = n => n === "index.html" ? 503 : null; await p.goto(s.url); await bereit(p);
    s.eingriff = n => n === "index.html" ? 404 : null; assert.equal((await p.goto(s.url)).status(), 404, "Zurückgezogene Seite erscheint aus dem Lager");
    console.log("Zweiter Start ohne neuen Abruf. Ohne Netz, bei hängendem Server, Abbruch mitten in der Seite und Fehler 503 startet die Kopie, bei 404 nicht");
    assert.deepEqual(fehler, []); assert.deepEqual(await p.evaluate("window.verstoss||[]"), [], "Verstoss gegen die Richtlinie");
  } finally { await browser.close(); s.zu(); }
}
async function update() {
  const browser = await start(), s = await server(), { p, fehler } = await besuch(browser), bloecke = [...ablage.keys()].filter(n => n.startsWith("daten/")); let l;
  try {
    await p.goto(s.url); await p.evaluate("caches.open('fremdes-projekt').then(c=>c.put('/x',new Response('x')))"); await bereit(p); await gespeichert(p);

    // Neue Fassung mit einem geänderten Block. Zuerst fehlt der Block auf dem Server, dann ist er da.
    const [alt] = bloecke.filter(n => n.includes("surface")), neu = gzipSync(gunzipSync(ablage.get(alt)), { level: 1 }), neuName = `daten/surface-${sha(neu).slice(0, 12)}.bin`;
    assert.notEqual(neuName, alt); let html = ablage.get("index.html").toString(); const skript = html.match(/<script>(\/\/ Web-Ausgabe.*?)<\/script>/s)[1];
    const kennung = skript.match(/KENNUNG='([0-9a-f]{64})'/)[1], anders = skript.replace(kennung, sha("neu")).replace(alt.slice(6), neuName.slice(6)).replace(`,${ablage.get(alt).length},"${sha(ablage.get(alt))}"`, `,${neu.length},"${sha(neu)}"`);
    const csp = t => `'sha256-${createHash("sha256").update(t).digest("base64")}'`; html = html.replace(csp(skript), csp(anders)).replace(skript, () => anders);
    s.dateien.set("index.html", Buffer.from(html)); s.eingriff = null;
    await p.goto(s.url); await warte(p, "!document.getElementById('nochmals').hidden"); l = await inhalt(p); assert.ok(l["aarau-real-daten"].includes(alt.slice(6)), "Alter Block zu früh gelöscht");
    s.eingriff = () => "weg"; await p.goto(s.url); await bereit(p); assert.equal(await p.evaluate("KENNUNG"), kennung, "Nach halbem Update startet offline nicht die alte Fassung");
    s.eingriff = null; s.dateien.set(neuName, neu); s.anfragen.length = 0; await p.goto(s.url); await bereit(p); await gespeichert(p);
    l = await inhalt(p); assert.deepEqual(s.anfragen.filter(n => n.startsWith("daten/")), [neuName], "Update lädt mehr als den geänderten Block"); assert.ok(l["aarau-real-daten"].includes(neuName.slice(6)) && !l["aarau-real-daten"].includes(alt.slice(6)) && l["aarau-real-daten"].length === bloecke.length);
    s.eingriff = () => "weg"; await p.goto(s.url); await bereit(p); assert.equal(await p.evaluate("KENNUNG"), sha("neu")); s.eingriff = null; await gespeichert(p);
    console.log("Update: halb geladen bleibt die alte Fassung offline nutzbar, danach wird nur der geänderte Block geholt und der alte gelöscht");

    await p.evaluate("$('offlineWeg').click()"); await warte(p, "$('offlineInfo').textContent.startsWith('Entfernt')");
    assert.deepEqual(await inhalt(p), { "fremdes-projekt": ["x"] }); assert.equal(await p.evaluate("navigator.serviceWorker.getRegistrations().then(r=>r.length)"), 0);
    console.log("Löschen entfernt alle eigenen Daten und lässt fremde stehen");
    assert.deepEqual(fehler, []); assert.deepEqual(await p.evaluate("window.verstoss||[]"), [], "Verstoss gegen die Richtlinie");
  } finally { await browser.close(); s.zu(); }
}
async function stoerung() {
  const browser = await start(), s = await server();
  try {
    const eins = await besuch(browser); let mal = 0; s.eingriff = n => n.includes("relief") && !mal++ ? "kaputt" : null;
    await eins.p.goto(s.url); await bereit(eins.p); await gespeichert(eins.p); assert.equal(mal, 2, "Beschädigter Block nicht neu geholt"); await eins.c.close();
    const zwei = await besuch(browser); s.eingriff = n => n.includes("relief") ? "kaputt" : null; await zwei.p.goto(s.url); await warte(zwei.p, "!document.getElementById('nochmals').hidden");
    const l = await inhalt(zwei.p); assert.ok(!(await zwei.p.evaluate("ready")) && !l["aarau-real-daten"].some(n => n.includes("relief")) && !l["aarau-real-seite"], "Beschädigter Block angenommen");
    assert.equal(l["aarau-real-daten"].length, ANZAHL - 1, "Übrige Blöcke nicht behalten"); await zwei.p.waitForTimeout(500); assert.match(await zwei.p.textContent("#status"), /nicht vollständig/, "Fehlertext überschrieben");
    if (out) await zwei.p.screenshot({ path: path.join(out, "web-fehler.jpg"), type: "jpeg", quality: 88 });
    s.eingriff = null; s.anfragen.length = 0; await zwei.p.click("#nochmals"); await bereit(zwei.p); assert.deepEqual(s.anfragen.filter(n => n.startsWith("daten/")).map(n => n.slice(6, 12)), ["relief"], "Nochmals lädt alles neu"); await zwei.c.close();
    console.log("Störungen: beschädigter Block wird erkannt und neu geholt, nie gespeichert; Nochmals lädt nur das Fehlende");
  } finally { await browser.close(); s.zu(); }
}
async function lager() {
  const browser = await start(), s = await server();
  try {
    // Browser ohne Lager, etwa im privaten Fenster: Die App startet trotzdem.
    const drei = await besuch(browser); await drei.p.addInitScript("Object.defineProperty(window,'caches',{value:{open:()=>Promise.reject(Error('gesperrt')),keys:async()=>[]}})"); await drei.p.goto(s.url); await bereit(drei.p); await warte(drei.p, "$('offlineInfo').textContent.includes('startet die App in diesem Browser nicht')"); assert.deepEqual(drei.fehler, []);
    await drei.c.close();
    // Ein Block passt nicht mehr ins Lager: keine Seite ablegen, ehrlich melden, das Übrige entfernbar.
    const vier = await besuch(browser); await vier.p.addInitScript("{const put=Cache.prototype.put;Cache.prototype.put=function(u,r){return String(u).includes('region-')?Promise.reject(new DOMException('voll','QuotaExceededError')):put.call(this,u,r)}}"); await vier.p.goto(s.url); await bereit(vier.p); await gespeichert(vier.p);
    let v = await inhalt(vier.p); assert.match(await vier.p.textContent("#offlineInfo"), /nicht alles speichern/); assert.equal(v["aarau-real-seite"].length, 0, "Seite ohne ihre Blöcke abgelegt"); assert.equal(v["aarau-real-daten"].length, ANZAHL - 2);
    await vier.p.evaluate("$('offlineWeg').click()"); await warte(vier.p, "$('offlineInfo').textContent.startsWith('Entfernt')"); assert.deepEqual(await inhalt(vier.p), {}); await vier.c.close();
    // Ein Block wird langsam abgelegt: Die Seite darf erst folgen, wenn er liegt. Der Service Worker fehlt: keine falsche Zusage, aber entfernbar.
    const fuenf = await besuch(browser); await fuenf.p.addInitScript("{const put=Cache.prototype.put;Cache.prototype.put=async function(u,r){if(String(u).includes('surface'))await new Promise(f=>setTimeout(f,2500));if(u==='./')window.beiSeite=(await (await caches.open('aarau-real-daten')).keys()).length;return put.call(this,u,r)};ServiceWorkerContainer.prototype.register=()=>Promise.reject(Error('gesperrt'))}"); await fuenf.p.goto(s.url); await bereit(fuenf.p); await gespeichert(fuenf.p);
    assert.equal(await fuenf.p.evaluate("beiSeite"), ANZAHL, "Seite vor ihren Blöcken abgelegt"); assert.match(await fuenf.p.textContent("#offlineInfo"), /startet die App in diesem Browser nicht/); await fuenf.c.close();
    // Ein anderes Fenster hat während des Starts einen Block gelöscht: keine Zusage, der nächste Start ergänzt ihn.
    const sechs = await besuch(browser); await sechs.p.addInitScript("{const o=CacheStorage.prototype.open;CacheStorage.prototype.open=async function(n){const c=await o.call(this,n);if(n==='aarau-real-seite'&&!window.einmal){window.einmal=1;const d=await o.call(this,'aarau-real-daten');for(const r of await d.keys())if(r.url.includes('roads'))await d.delete(r)}return c}}"); await sechs.p.goto(s.url); await bereit(sechs.p); await gespeichert(sechs.p);
    assert.match(await sechs.p.textContent("#offlineInfo"), /nächste Start mit Netz/); v = await inhalt(sechs.p); assert.equal(v["aarau-real-seite"].length, 0);
    console.log("Lager: Seite nur mit allen Blöcken, voller Speicher und fehlender Service Worker ehrlich gemeldet und immer entfernbar; ohne Lager startet die App auch");
  } finally { await browser.close(); s.zu(); }
}
// Der bekannte Link führt ohne Zwischenschritt in die App, die sich installieren lässt. Mit #info bleibt die Startseite stehen.
async function startseite() {
  const browser = await start(), s = await server(), { p, fehler } = await besuch(browser);
  try {
    const link = new URL("../index.html", s.url).href; s.dateien.set("/aarau-real/index.html", await readFile(path.join(root, "index.html")));
    await p.goto(link + "#info"); await p.waitForTimeout(300); assert.equal(p.url(), link + "#info"); assert.deepEqual(await p.evaluate("(window.verstoss||[]).filter(x=>!x.startsWith('img'))"), []);
    await p.goto("about:blank"); await p.goto(link).catch(() => 0); await p.waitForURL(s.url, { waitUntil: "commit", timeout: 20000 }); await bereit(p);
    const m = JSON.parse(ablage.get("manifest.webmanifest")), von = new URL("manifest.webmanifest", s.url); assert.equal(await p.evaluate("document.querySelector('link[rel=manifest]').href"), von.href);
    assert.deepEqual([new URL(m.start_url, von).href, new URL(m.scope, von).href, m.display], [s.url, s.url, "standalone"]); for (const b of m.icons) assert.ok(ablage.has(b.src), "Symbol fehlt: " + b.src);
    assert.deepEqual(fehler, []); console.log("Bekannter Link: direkt in der App, Manifest zeigt auf dieselbe feste Adresse");
  } finally { await browser.close(); s.zu(); }
}
// Stirbt die Seite ohne Ereignis, bleibt im Tab eine Notiz. Normales Neuladen darf keine hinterlassen.
async function abbruch() {
  const browser = await start(), s = await server();
  try {
    const { p } = await besuch(browser), art = () => p.evaluate("[$('mode').value,flat,sessionStorage.getItem('aarau-real-abbruch')]"), seite = async () => { await p.goto(s.url); await bereit(p); return art(); };
    assert.deepEqual(await seite(), ["auto", false, "1"]); assert.deepEqual(await seite(), ["auto", false, "1"], "Normales Neuladen gilt als Abbruch");
    // So sieht der Tab aus, nachdem das System die Seite beendet hat: Die Notiz blieb stehen.
    const stirb = async n => { await p.goto(new URL("fehlt", s.url).href); await p.evaluate(n => sessionStorage.setItem("aarau-real-abbruch", n), n); };
    await stirb(1); assert.deepEqual(await seite(), ["eco", false, "2"], "Nach einem Abbruch nicht im Sparmodus"); await warte(p, "$('toast').textContent.includes('Sparmodus')");
    await stirb(2); assert.deepEqual(await seite(), ["cpu", true, "3"], "Nach zwei Abbrüchen noch 3D"); await warte(p, "$('toast').textContent.includes('mehrmals')");
    await p.goto("about:blank"); await p.goto(new URL("fehlt", s.url).href); assert.equal(await p.evaluate("sessionStorage.getItem('aarau-real-abbruch')"), "2", "Verlassen zählt als Abbruch");
    console.log("Abbrüche: normales Neuladen zählt nicht, nach einem startet der Sparmodus, nach zweien das Luftbild ohne 3D");
  } finally { await browser.close(); s.zu(); }
}
const alle = { ablauf, update, stoerung, lager, abbruch, ...BASIS === "/" ? {} : { startseite } }, teile = process.env.AARAU_TEIL?.split(",");
if (teile) for (const t of teile) { assert.ok(alle[t], "Unbekannter Teil: " + t); await alle[t](); } else await Promise.all(Object.values(alle).map(f => f()));
console.log("Webtest bestanden" + (teile ? ", nur Teil " + teile : ""));
