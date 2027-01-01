// Prüft den Weg eines Geräts von der veröffentlichten Fassung zur neuen, an derselben Adresse und mit echtem Browserprofil.
// AARAU_ALT=<Ordner web der alten Fassung> AARAU_WEB=<neuer Ordner> AARAU_TEIL=update oder abbruch. Alte Fassung holen: git archive <Commit> web | tar -x -C <Ordner>
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { brotliCompressSync, constants } from "node:zlib";
import { mkdtemp, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { abdruck as fingerabdruck, root } from "./webserver.mjs";
const { chromium } = createRequire(process.env.AARAU_MODULE || path.join(root, "tests/package.json"))("playwright"), teil = process.env.AARAU_TEIL;
const lies = async ordner => { const m = new Map(); for (const n of await readdir(ordner, { recursive: true })) if (/\.\w+$/.test(n)) m.set(n.split(path.sep).join("/"), await readFile(path.join(ordner, n))); return m; };
assert.ok(process.env.AARAU_ALT, "AARAU_ALT fehlt");
const alt = await lies(process.env.AARAU_ALT), neu = await lies(process.env.AARAU_WEB || path.join(root, "web"));
const kennung = w => w.get("index.html").toString().match(/KENNUNG='([0-9a-f]{64})'/)[1], bloecke = w => [...w.keys()].filter(n => n.startsWith("daten/")).map(n => n.slice(6)).sort();
assert.notEqual(kennung(alt), kennung(neu), "Alt und neu sind dieselbe Fassung");
// Wie Cloudflare Pages am 31.12.2026: Text mit Brotli, Seite und sw.js no-cache ohne ETag für die Seite, Blöcke unveränderlich.
const art = { html: "text/html; charset=utf-8", js: "application/javascript", png: "image/png", webmanifest: "application/manifest+json", bin: "application/octet-stream" }, klein = new Map();
const s = { dateien: alt, eingriff: null, bytes: 0, anfragen: [] };
const h = createServer((q, a) => {
  const n = q.url.split("?")[0].slice(1) || "index.html", e = s.eingriff?.(n), roh = s.dateien.get(n); s.anfragen.push(n);
  if (e === "weg") return q.socket.destroy(); if (!roh) { a.writeHead(404); return a.end(); }
  const text = /html|js|webmanifest/.test(n.split(".").pop()); if (text && !klein.has(roh)) klein.set(roh, brotliCompressSync(roh, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } }));
  const b = text ? klein.get(roh) : roh; a.writeHead(200, { "content-type": art[n.split(".").pop()], "cache-control": n.startsWith("daten/") ? "public, max-age=31536000, immutable" : "no-cache", "content-length": b.length, ...text ? { "content-encoding": "br" } : {} });
  if (e === "halb") { s.bytes += b.length >> 1; return a.write(b.subarray(0, b.length >> 1), () => setTimeout(() => q.socket.destroy(), 200)); }
  s.bytes += b.length; a.end(b);
});
await new Promise(r => h.listen(+process.env.AARAU_PORT || 0, "127.0.0.1", r)); const url = `http://127.0.0.1:${h.address().port}/`;
const warte = async (p, was, ms = 60000) => { const ende = Date.now() + ms; for (;;) { try { if (await p.evaluate(was)) return; } catch { /* Seite lädt gerade */ } assert.ok(Date.now() < ende, "Zeit abgelaufen: " + was + " · " + await p.evaluate("document.body.innerText").catch(() => "")); await p.waitForTimeout(100); } };
const bereit = p => warte(p, "typeof ready!=='undefined'&&ready"), gespeichert = p => warte(p, "!document.getElementById('offlineWeg').hidden");
const lager = p => p.evaluate(async () => { const r = []; for (const q of await (await caches.open("aarau-real-daten")).keys()) r.push(q.url.split("/").pop()); return r.sort(); });
const fassung = p => p.evaluate("KENNUNG"), abdruck = p => p.evaluate(fingerabdruck), mb = n => (n / 1e6).toFixed(2);
// Ein privates Fenster zählt Abrufe falsch. Darum ein echtes Profil auf der Platte.
async function geraet() {
  const c = await chromium.launchPersistentContext(await mkdtemp(path.join(tmpdir(), "aarau-update-")), { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, args: process.env.AARAU_GRAFIK?.split(" ") ?? ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] }), p = await c.newPage(), fehler = [];
  p.on("pageerror", e => fehler.push(String(e)));
  // Jedes Löschen notieren: Welche Seite lag da im Lager, und waren alle Blöcke der neuen Fassung schon da?
  await p.addInitScript(() => { window.requestAnimationFrame = f => (window.naechstesBild = f, 1); window.geloescht = []; const weg = Cache.prototype.delete;
    Cache.prototype.delete = async function (r) { const k = await (await caches.open("aarau-real-seite")).match("./"), da = (await (await caches.open("aarau-real-daten")).keys()).map(q => q.url.split("/").pop()); geloescht.push({ was: String(r.url ?? r).split("/").pop(), seite: k ? (await k.text()).match(/KENNUNG='([0-9a-f]{64})'/)[1] : null, da }); return weg.call(this, r); }; });
  s.dateien = alt; s.eingriff = null; s.bytes = 0; await p.goto(url); await bereit(p); await gespeichert(p); await warte(p, "navigator.serviceWorker.controller!==null");
  assert.equal(await fassung(p), kennung(alt)); assert.deepEqual(await lager(p), bloecke(alt)); return { c, p, fehler, erst: s.bytes };
}
const oeffne = async p => { await p.goto(url, { timeout: 45000 }).catch(() => 0); };

async function update() {
  const { c, p, fehler, erst } = await geraet(), wahl = JSON.stringify({ map: ["KeyT", "KeyS", "KeyA", "KeyD", "KeyE", "KeyQ", "KeyF", "KeyM", "KeyL", "KeyR"], type: "own", big: true });
  await p.evaluate(w => { localStorage.setItem("aarau.r11.input", w); localStorage.setItem("fremd", "bleibt"); }, wahl);
  s.eingriff = () => "weg"; await oeffne(p); await bereit(p); assert.equal(await fassung(p), kennung(alt), "Alte Fassung startet offline nicht"); s.eingriff = null;
  // Neue Fassung an derselben Adresse. Nach einer neuen sw.js selbst suchen lassen, der Browser täte es erst irgendwann.
  s.dateien = neu; s.bytes = 0; s.anfragen.length = 0; await p.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.update())"); await oeffne(p); await bereit(p);
  assert.equal(await fassung(p), kennung(neu), "Neue Fassung erscheint nicht beim ersten Öffnen"); await gespeichert(p);
  let l; for (let i = 0; i < 40; i++) { l = await lager(p); if (l.join() === bloecke(neu).join()) break; await p.waitForTimeout(250); } assert.deepEqual(l, bloecke(neu), "Lager passt nicht zur neuen Fassung");
  const geholt = s.anfragen.filter(n => n.startsWith("daten/")).map(n => n.slice(6)).sort(), fremd = bloecke(neu).filter(n => !alt.has("daten/" + n)); assert.deepEqual(geholt, fremd, "Update holt mehr als die geänderten Blöcke");
  const weg = await p.evaluate("geloescht"); assert.deepEqual(weg.map(x => x.was).sort(), bloecke(alt).filter(n => !neu.has("daten/" + n)), "Falsche Blöcke gelöscht");
  for (const x of weg) assert.ok(x.seite === kennung(neu) && bloecke(neu).every(n => x.da.includes(n)), "Gelöscht, bevor die neue Fassung vollständig war: " + x.was);
  console.log(`Update: beim ersten Öffnen da, ${mb(s.bytes)} MB geladen (Erststart alt ${mb(erst)} MB), neu geholt ${geholt.join(", ") || "nur die Seite"}, danach gelöscht ${weg.map(x => x.was).join(", ") || "nichts"}`);
  const online = await abdruck(p); s.eingriff = () => "weg"; await oeffne(p); await bereit(p); assert.equal(await fassung(p), kennung(neu)); assert.deepEqual(await abdruck(p), online, "Offline-Modell weicht ab");
  assert.deepEqual(await p.evaluate("[localStorage.getItem('aarau.r11.input'),localStorage.getItem('fremd'),$('layout').value,$('big').checked,mapping[0]]"), [wahl, "bleibt", "own", true, "KeyT"], "Einstellungen verloren");
  console.log("Danach startet die neue Fassung ohne Netz, Tasten und grosse Schrift bleiben"); assert.deepEqual(fehler, []); await c.close();
}
async function abbruch() {
  const { c, p } = await geraet(), vorher = await abdruck(p), neuer = bloecke(neu).filter(n => !alt.has("daten/" + n)), gross = neuer.map(n => [neu.get("daten/" + n).length, n]).sort((a, b) => b[0] - a[0])[0]?.[1];
  const altGanz = async was => { s.eingriff = () => "weg"; await oeffne(p); await bereit(p); assert.equal(await fassung(p), kennung(alt), was + ": nicht die alte Fassung"); assert.deepEqual(await abdruck(p), vorher, was + ": altes Modell unvollständig"); const l = await lager(p); assert.ok(bloecke(alt).every(n => l.includes(n)), was + ": alter Block fehlt"); };
  s.dateien = neu; s.eingriff = n => n === "index.html" ? "halb" : null; await oeffne(p); await bereit(p); assert.equal(await fassung(p), kennung(alt), "Halbe Seite: nicht die alte Fassung"); await altGanz("Seite halb");
  // Ändert sich nur die Seite, gibt es keinen Block, der abreissen könnte.
  if (gross) { s.eingriff = n => n.endsWith(gross) ? "halb" : null; await oeffne(p); await warte(p, "!document.getElementById('nochmals').hidden"); assert.equal(await p.evaluate("ready"), false, "Startet trotz fehlendem Block"); await altGanz("Block halb"); }
  // Alle Blöcke da, aber die Seite lässt sich nicht mehr ablegen: Der zweite Abruf der Seite bricht ab.
  let mal = 0; s.eingriff = n => n === "index.html" && ++mal > 1 ? "weg" : null; await oeffne(p); await bereit(p); assert.equal(await fassung(p), kennung(neu)); await gespeichert(p); await p.waitForTimeout(500); assert.ok(mal > 1, "Zweiter Abruf fand nicht statt"); await altGanz("Seite nicht abgelegt");
  s.eingriff = null; await oeffne(p); await bereit(p); await gespeichert(p); assert.equal(await fassung(p), kennung(neu)); assert.deepEqual(await lager(p), bloecke(neu));
  console.log((gross ? "Abbruch in der Seite, in einem Block und vor dem Ablegen:" : "Kein Block geändert. Abbruch in der Seite und vor dem Ablegen:") + " Ohne Netz startet immer die alte Fassung vollständig, danach gelingt das Update"); await c.close();
}
try { for (const [n, f] of Object.entries({ update, abbruch })) if (!teil || teil === n) await f(); console.log("Updatetest bestanden"); } finally { h.closeAllConnections(); h.close(); }
