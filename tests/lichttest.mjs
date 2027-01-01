// Prüft die Erweiterung R21.1: Sonnenstand gegen astropy, Lichtmodell, Bildvergleich mit R21, Wolken, Uhr, Vögel, Sprung, Ebene unter den Füssen und Grafik nach Kontextverlust.
// AARAU_TEIL=rechnung, bild, leben, bewegung oder wege fährt nur einen Teil. AARAU_DATEI=<Datei> prüft eine andere Fassung.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const root = path.resolve(import.meta.dirname, ".."), teil = process.env.AARAU_TEIL;
const NEU = process.env.AARAU_DATEI || path.join(root, "Aarau_Real_R21_1.html"), ALT = path.join(root, "Aarau_Real_R21.html");
const SW = ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"];
let browser;
async function oeffne(datei, w = 640, h = 400, vorher = "") {
  const { chromium } = createRequire(process.env.AARAU_MODULE || path.join(root, "tests/package.json"))("playwright");
  browser ??= chromium.launch({ args: SW });
  const c = await (await browser).newContext({ viewport: { width: w, height: h }, offline: true }), p = await c.newPage(), fehler = [];
  p.on("pageerror", e => fehler.push(String(e))); p.on("console", m => m.type() === "error" && fehler.push(m.text().slice(0, 600)));
  await p.addInitScript("window.requestAnimationFrame=f=>(window.naechstesBild=f,1);window.uhr=1e6;" + vorher);
  await p.goto(pathToFileURL(datei).href); const ende = Date.now() + 120000;
  while (!await p.evaluate("typeof ready!=='undefined'&&ready").catch(() => false)) { assert.ok(Date.now() < ende, "nicht bereit: " + fehler); await p.waitForTimeout(150); }
  return { p, fehler, zu: async () => { assert.deepEqual(fehler, []); await c.close(); } };
}
const nah = (a, b, e, was) => assert.ok(Math.abs(a - b) <= e, `${was}: ${a} statt ${b}`);

async function rechnung() {
  // Derselbe Text wie in der App, ohne Grafik und Bedienung.
  const s = await readFile(path.join(root, "entwicklung/r21/src/licht.js"), "utf8"), kopf = s.slice(0, s.indexOf("const imBild="));
  const baue = t => new Function(`const {sin,cos,atan2,floor,hypot,min,max,abs,PI}=Math,clamp=(x,a=0,b=1)=>min(b,max(a,x)),ease=t=>{t=clamp(t);return t*t*(3-2*t)};${t};return {sonnenstand,sonnenzeiten,ortszeit,ausMs,alsUhr,tageslicht,durchlass,luftweg,wachBei,BASIS,MITTAG,TAG,ABEND,zeitzone}`)();
  const L = baue(kopf + s.slice(s.indexOf("function laubfarbe"), s.indexOf("function sonnePeilen")) + ";globalThis.laubfarbe=laubfarbe");
  const ref = JSON.parse(await readFile(path.join(root, "tests/sonnenstand.json"), "utf8")).werte; let az = 0, hoch = 0;
  const weicht = (M, t, a, h) => { const q = M.sonnenstand(t * 1000); return [Math.abs((q.az - a + 540) % 360 - 180) * Math.cos(h * Math.PI / 180), Math.abs(q.wahr - h)]; };
  for (const [t, a, h] of ref) { const d = weicht(L, t, a, h); az = Math.max(az, d[0]); hoch = Math.max(hoch, d[1]); }
  assert.ok(ref.length > 200 && az < .03 && hoch < .03, `Sonnenstand weicht ab: Azimut ${az}, Höhe ${hoch}`);
  // Gegenprobe: Ein Ort 20 km daneben muss auffallen.
  const falsch = baue(kopf.replace("47.3925,8.0444", "47.3925,8.31")); assert.ok(Math.max(...ref.map(([t, a, h]) => weicht(falsch, t, a, h)[1])) > .1, "Gegenprobe Ort bleibt unbemerkt");
  // Sommerzeit: eine Minute vor und nach dem Wechsel, dazu hin und zurück über ein ganzes Jahr.
  for (const [tag, m, utc] of [["2026-03-29", 119, "2026-03-29T00:59"], ["2026-03-29", 180, "2026-03-29T01:00"], ["2026-10-25", 180, "2026-10-25T02:00"], ["2026-10-25", 60, "2026-10-24T23:00"], ["2027-01-01", 0, "2026-12-31T23:00"]]) assert.equal(new Date(L.ortszeit(tag, m)).toISOString().slice(0, 16), utc, tag + " " + m);
  for (let i = 0; i < 365; i++) { const tag = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), [t, m] = L.ausMs(L.ortszeit(tag, 720)); assert.deepEqual([t, m], [tag, 720]); const [auf, unter] = L.sonnenzeiten(tag); assert.ok(auf > 320 && auf < 510 && unter > 990 && unter < 1295, tag + " " + auf + " " + unter); }
  // Auf 46,9° genau die Farben von R21. Sonst überall endlich, nie negativ, ohne Sprünge, und die Sonne wird zum Horizont hin röter und schwächer.
  const t = L.tageslicht(L.MITTAG); for (const i of [0, 1, 2]) { nah(t.a[i], L.BASIS.a[i], 1e-12, "Umgebungslicht"); nah(t.direkt[i], L.BASIS.s[i], 1e-12, "Sonnenlicht"); }
  const tagSonne = L.sonnenstand(L.ortszeit(L.TAG.tag, L.TAG.minuten)); nah(tagSonne.wahr, L.MITTAG, .3, "Taglicht passt nicht zum 16. August"); nah(tagSonne.az, 228.5, .8, "Richtung des Taglichts");
  let vor = null, rot = Infinity;
  for (const bedeckt of [0, .5, 1]) { vor = null; for (let h = -30; h <= 67; h += .05) {
    const f = L.tageslicht(h, bedeckt), alle = [...f.a, ...f.g, ...f.s, ...f.z, ...f.dg, ...f.ds, ...f.w, ...f.direkt, ...f.rel, f.nacht, f.sterne];
    assert.ok(alle.every(x => Number.isFinite(x) && x >= 0 && x <= 2.3), "Licht ungültig bei " + h); if (h < -.3) assert.ok(f.direkt.every(x => x === 0), "Sonne scheint unter dem Horizont: " + h);
    if (vor) assert.ok(alle.every((x, i) => Math.abs(x - vor[i]) < .07), "Lichtsprung bei " + h); vor = alle;
    if (!bedeckt && h > 1) { const r = f.direkt[0] / f.direkt[2]; assert.ok(r <= rot + 1e-9, "Sonne wird beim Steigen röter: " + h); rot = r; } } rot = Infinity; }
  nah(L.luftweg(90), 1, .001, "Luftweg im Zenit"); nah(L.luftweg(0), 37.9, .2, "Luftweg am Horizont"); nah(L.luftweg(30), 1.994, .003, "Luftweg bei 30°");
  for (let m = 0; m < 1440; m++) { const w = L.wachBei(m); assert.ok(w > 0 && w < 1, "Fenster " + m); }
  const ende = globalThis.laubfarbe("2026-12-31"), start = globalThis.laubfarbe("2027-01-01"); assert.deepEqual(ende.map(x => +x.toFixed(6)), start.map(x => +x.toFixed(6)), "Laub springt am Neujahr"); assert.deepEqual(globalThis.laubfarbe("2026-08-16"), [0, 0]);
  console.log(`Sonnenstand: ${ref.length} Zeitpunkte 2024 bis 2026, höchstens ${Math.max(az, hoch).toFixed(3)}° neben astropy. Sommerzeit, Auf- und Untergang, Licht von −30° bis 67° in Ordnung`);
}

async function bild() {
  // Ohne Wolkenschatten, Vögel und Wasser im Bild muss das feste Taglicht dasselbe Bild geben wie R21. Das Wasser ist bewusst anders.
  const orte = [["Gasse", 494, 626, null, -.635, .05], ["Bahnhof", 1008, 716, null, 2.11, -.1], ["Dächer", 780, 980, 120, 2.6, -.75]];
  const nimm = async (p, eco, o) => p.evaluate(([eco, [, x, z, y, yaw, pitch]]) => {
    $("mode").value = eco; quality = 1; Object.assign(P, { x, z, y: y ?? ground(x, z) + 1.7, yaw, pitch, fly: true }); climate.lastMirror = null; lastPose = null; paintPending = true;
    for (let i = 0; i < 2; i++) { changed = true; naechstesBild(uhr += 17); }
    const c = document.createElement("canvas"); c.width = 640; c.height = 400; c.getContext("2d").drawImage(renderer.domElement, 0, 0, 640, 400); return c.toDataURL(); }, [eco, o]);
  const gleich = (p, a, b) => p.evaluate(async u => { const [x, y] = await Promise.all(u.map(async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement("canvas"); c.width = 640; c.height = 400; const q = c.getContext("2d"); q.drawImage(i, 0, 0); return q.getImageData(0, 0, 640, 400).data; })); let m = 0, n = 0; for (let i = 0; i < x.length; i++) { const d = Math.abs(x[i] - y[i]); m = Math.max(m, d); n += d > 1; } return [m, n]; }, [a, b]);
  const [A, N] = await Promise.all([oeffne(ALT), oeffne(NEU)]);
  await A.p.evaluate("$('airStop').checked=true"); await N.p.evaluate("$('airStop').checked=true;$('voegel').checked=false;wolkenZiehen=()=>{};uniforms.wolken.value.set(0,0,0,0)");
  let groesste = 0; for (const eco of ["auto", "eco"]) for (const o of orte) { const [m, n] = await gleich(N.p, await nimm(A.p, eco, o), await nimm(N.p, eco, o)); groesste = Math.max(groesste, m); assert.ok(n <= 12, `${eco} ${o[0]}: ${n} Farbwerte weichen ab, höchstens ${m}`); }
  await N.p.evaluate("uniforms.lichtA.value.x*=1.03"); const [, n] = await gleich(N.p, await nimm(A.p, "auto", orte[0]), await nimm(N.p, "auto", orte[0])); assert.ok(n > 1000, "Gegenprobe: 3 % mehr Rot bleibt unbemerkt"); await A.zu(); await N.zu();
  console.log(`Bildvergleich mit R21: ${orte.length * 2} Ansichten, grösster Unterschied ${groesste} von 255. 3 % falsches Licht fällt auf`);
}

async function leben() {
  const { p, zu } = await oeffne(NEU), setze = (id, w, art = "change") => p.evaluate(([id, w, art]) => { const e = $(id); if (typeof w === "boolean") e.checked = w; else e.value = w; e.dispatchEvent(new Event(art)); }, [id, w, art]);
  // Uhr: Auswahl, Datum, Regler, Text und die Schattenkarte, die höchstens einmal je Bild entsteht.
  await p.evaluate("window.gebacken=0;const alt=bake;bake=()=>{gebacken++;alt()}"); await setze("lichtArt", "uhr"); assert.equal(await p.evaluate("$('zeitwahl').hidden"), false);
  await setze("tagwahl", "2026-06-21"); for (let m = 400; m < 800; m += 10) await setze("uhrzeit", m, "input"); await setze("uhrzeit", 810, "input");
  await p.evaluate("naechstesBild(uhr+=17);naechstesBild(uhr+=17)"); assert.equal(await p.evaluate("gebacken"), 1, "Schattenkarte mehrfach gezeichnet"); assert.match(await p.textContent("#lichtInfo"), /^21\.6\., 13:30 Uhr · Sonne 66° hoch im Süden\. Aufgang 05:3\d, Untergang 21:2\d/);
  // Was die Kamera vor der Sonne sieht, wirft an ihrem Ort den Schatten: gleicher Ausschnitt der Wolkenkarte.
  const wolke = await p.evaluate("[uniforms.wolken.value.toArray(),uniforms.wolkenWeg.value.toArray(),uniforms.sonne.value.toArray()]"); for (const i of [0, 1]) nah(wolke[0][i], wolke[1][i] + 2 * wolke[2][i * 2] / (wolke[2][1] + .07), 1e-6, "Wolkenschatten passt nicht zum Himmel");
  await setze("ablauf", "120"); await p.evaluate("for(let i=0;i<60;i++)naechstesBild(uhr+=100)"); const spaeter = await p.evaluate("[licht.tag,licht.minuten]"); assert.equal(spaeter[0], "2026-06-21"); nah(spaeter[1], 822, .5, "Zeitraffer"); await setze("ablauf", "0");
  for (const [tag, m, arten] of [["2026-06-21", 720, "Mauersegler,Rabenkrähe"], ["2026-12-10", 720, "Lachmöwe,Rabenkrähe"], ["2026-09-10", 720, "Rabenkrähe"], ["2026-06-21", 60, ""]]) {
    await setze("tagwahl", tag); await setze("uhrzeit", m, "input"); await p.evaluate("visit(0);naechstesBild(uhr+=17)");
    assert.equal(await p.evaluate("schwarm.visible?[...new Set(flieger.filter(f=>daheim(f.s,imJahr(licht.tag))).map(f=>f.s.name))].sort().join():''"), arten, tag + " " + m);
  }
  // Nacht: Fenster leuchten, der Rest wird dunkel. Nebel nimmt Farbe, Wolkendecke den Schatten.
  const hell = () => p.evaluate(() => { visit(1); changed = paintPending = true; for (let i = 0; i < 2; i++) naechstesBild(uhr += 17); const c = document.createElement("canvas"); c.width = 160; c.height = 100; const q = c.getContext("2d"); q.drawImage(renderer.domElement, 0, 0, 160, 100); const d = q.getImageData(0, 0, 160, 100).data, l = []; for (let i = 0; i < d.length; i += 4) l.push(.2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]); l.sort((a, b) => a - b); return [l[l.length >> 1], l[floor(l.length * .98)]]; });
  await setze("lichtArt", "tag"); const tag = await hell(); await setze("lichtArt", "uhr"); await setze("tagwahl", "2026-11-20"); await setze("uhrzeit", 1260, "input"); const nacht = await hell(); assert.ok(nacht[0] < .45 * tag[0] && nacht[1] > 90, `Nacht ${nacht}, Tag ${tag}`);
  await setze("lichtArt", "tag"); await setze("bewoelkung", 100, "input"); assert.ok(await p.evaluate("uniforms.lichtS.value.x<.05&&uniforms.wolken.value.w===0"), "Unter der Wolkendecke scheint die Sonne"); await setze("bewoelkung", 50, "input");
  // Zehn Minuten Schwimmen: nie an Land, nie schneller als erlaubt, am Platz. Kommt jemand nahe, weichen sie aus.
  const e = await p.evaluate(() => { const aus = { n: schwimmer.length, land: 0, tempo: 0, weit: 0 }, weg = { x: -999, y: 0, z: 0 };
    for (let i = 0; i < 18000; i++) for (const s of schwimmer) { schwimmSchritt(s, 1 / 30, weg); if (!wet(s.x, s.z) || !Number.isFinite(s.x + s.z + s.blick + s.tempo)) aus.land++; aus.tempo = max(aus.tempo, s.tempo); aus.weit = max(aus.weit, hypot(s.x - s.heimX, s.z - s.heimZ)); }
    aus.flucht = schwimmer.map(s => { const w = { x: s.x + 1.5, y: pegel(s.x) + 1, z: s.z }; for (let i = 0; i < 300; i++) schwimmSchritt(s, 1 / 30, w); return hypot(s.x - w.x, s.z - w.z); }).sort((a, b) => a - b); return aus; });
  assert.ok(e.n === 30 && e.land === 0 && e.tempo <= .7500001 && e.weit < 20 && e.flucht[15] > 4, "Wasservögel: " + JSON.stringify(e));
  const f = await p.evaluate(() => { const aus = { luft: 1e9, min: 1e9, max: 0, ableitung: 0 }; for (const a of flieger) for (let t = .13; t < 900; t += .37) { const q = flugbahn(a, t), r = flugbahn(a, t + 1e-4); aus.luft = min(aus.luft, q.y - max(roof(q.x, q.z) - 2, ground(q.x, q.z))); aus.min = min(aus.min, q.v); aus.max = max(aus.max, q.v); if (t < 20) aus.ableitung = max(aus.ableitung, hypot((r.x - q.x) / 1e-4 - q.vx, (r.y - q.y) / 1e-4 - q.vy, (r.z - q.z) / 1e-4 - q.vz)); } return aus; });
  assert.ok(f.luft > 5 && f.min > 4.5 && f.max < 17 && f.ableitung < .02, "Flugbahnen: " + JSON.stringify(f));
  await zu();
  // Verlorene Grafik: Vögel, Himmel und Schatten müssen nach der Rückkehr ohne Fehler weiterlaufen. Dazu einmal WebGL 1.
  const k = await oeffne(NEU); await k.p.evaluate("naechstesBild(uhr+=17);window.ext=renderer.getContext().getExtension('WEBGL_lose_context');ext.loseContext()"); await k.p.waitForFunction("ctxLost", null, { polling: 50 }).catch(() => {}); for (let i = 0; i < 40 && !await k.p.evaluate("ctxLost"); i++) await k.p.waitForTimeout(50);
  assert.equal(await k.p.evaluate("ctxLost"), true); await k.p.evaluate("toggleLight();$('lichtArt').value='abend';waehleLicht('abend');ext.restoreContext()"); for (let i = 0; i < 100 && await k.p.evaluate("ctxLost"); i++) await k.p.waitForTimeout(50);
  const farben = () => { naechstesBild(uhr += 17); changed = true; naechstesBild(uhr += 17); const c = document.createElement("canvas"); c.width = 64; c.height = 48; const q = c.getContext("2d"); q.drawImage(renderer.domElement, 0, 0, 64, 48); const d = q.getImageData(0, 0, 64, 48).data, s = new Set(); for (let i = 0; i < d.length; i += 4) s.add(d[i] >> 3 << 10 | d[i + 1] >> 3 << 5 | d[i + 2] >> 3); return s.size; };
  assert.ok(await k.p.evaluate(farben) > 60, "Bild nach der Rückkehr leer"); await k.zu();
  const g1 = await oeffne(NEU, 640, 400, "const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(a,...r){return a==='webgl2'?null:g.call(this,a,...r)};"); assert.equal(await g1.p.evaluate("renderer.capabilities.isWebGL2"), false); await g1.p.evaluate("waehleLicht('abend')"); assert.ok(await g1.p.evaluate(farben) > 60, "WebGL 1 zeichnet nichts"); await g1.zu();
  console.log(`Uhr, Wolken, Nacht in Ordnung. ${e.n} Wasservögel 10 min im Wasser, ${f.min.toFixed(1)} bis ${f.max.toFixed(1)} m/s im Flug, mindestens ${f.luft.toFixed(0)} m über Dach. Kontextverlust und WebGL 1 überstanden`);
}

async function bewegung() {
  const { p, zu } = await oeffne(NEU, 320, 240);
  const r = await p.evaluate(() => { const aus = {}; visit(1); if (P.fly) land(); const y = P.y; for (let i = 0; i < 60; i++) tick(1 / 60);
    aus.ja = springe(); aus.nochmals = springe(); let h = 0, n = 0; do { tick(1 / 60); h = max(h, gang.hop); n++; } while (gang.hop > 0 && n < 200); aus.hoch = h; aus.dauer = n / 60; aus.stand = abs(P.y - y); aus.feder = 0; for (let i = 0; i < 90; i++) { tick(1 / 60); aus.feder = min(aus.feder, gang.feder); } aus.ruhe = gang.feder;
    keys.add("KeyW"); let x = P.x, z = P.z; tick(1 / 60); aus.erster = hypot(P.x - x, P.z - z) * 60; for (let i = 0; i < 30; i++) tick(1 / 60); x = P.x; z = P.z; tick(1 / 60); aus.voll = hypot(P.x - x, P.z - z) * 60; keys.clear(); x = P.x; tick(1 / 60); aus.halt = P.x - x;
    aus.steigung = [-.5, -.1, -.05, 0, .1, .3, 1].map(steigTempo); visit(0); aus.flug = springe(); keys.add("KeyW"); for (let i = 0; i < 60; i++) tick(1 / 60); keys.clear(); x = P.x; z = P.z; for (let i = 0; i < 90; i++) tick(1 / 60); aus.gleiten = hypot(P.x - x, P.z - z); x = P.x; tick(1 / 60); aus.still = P.x - x; return aus; });
  assert.ok(r.ja && !r.nochmals && !r.flug, "Sprung: " + JSON.stringify(r)); nah(r.hoch, 2.4 ** 2 / 2 / 9.81, .002, "Sprunghöhe"); nah(r.dauer, 2 * 2.4 / 9.81, .02, "Flugzeit"); assert.ok(r.stand < 1e-6 && r.feder < -.005 && r.feder > -.08 && r.ruhe === 0, "Landung: " + JSON.stringify(r));
  assert.ok(r.erster < .5 && r.voll > 1.5 && r.voll <= 1.681 && r.halt === 0 && r.gleiten > 1 && r.gleiten < 6 && r.still === 0, "Anlauf: " + JSON.stringify(r)); assert.ok(r.steigung[2] === 1 && r.steigung[3] === 1 && r.steigung.every(x => x >= .35 && x <= 1) && r.steigung[4] > r.steigung[5], "Steigung: " + r.steigung);
  // Leertaste: springt, aber nicht auf einem Knopf mit Tastaturfokus und nicht im Menü. Nach einem Mausklick springt sie.
  await p.evaluate("visit(1);if(P.fly)land();document.activeElement.blur()"); await p.keyboard.press("Space"); assert.ok(await p.evaluate("gang.vy>0"), "Leertaste springt nicht"); await p.evaluate("ruhig();$('speed').focus()"); const schnell = await p.evaluate("P.fast"); await p.keyboard.press("Space"); assert.deepEqual(await p.evaluate("[gang.vy,P.fast]"), [0, !schnell], "Leertaste auf einem Knopf");
  await p.evaluate("document.activeElement.blur()"); await p.click("#walk"); await p.keyboard.press("Space"); assert.deepEqual(await p.evaluate("[gang.vy>0,P.fly]"), [true, false], "Leertaste nach Klick"); await p.evaluate("ruhig();modal('prefs')"); await p.evaluate("document.activeElement.blur()"); await p.keyboard.press("Space"); assert.equal(await p.evaluate("gang.vy"), 0); await p.evaluate("modal()");
  // Zufallsgang um die Kettenbrücke, wo Strasse, Ufer und Tunnel übereinander liegen. R21 sprang hier bis 1,9 m und hatte Stellen ohne Ausweg.
  const gang = seite => seite.evaluate(() => { toast = () => {}; let v = 15851; const r = () => ((v = Math.imul(v, 1664525) + 1013904223 >>> 0) / 4294967296), aus = { schritte: 0, sprung: 0, falle: 0, wasser: 0, haus: 0 }, neu = typeof stand !== "undefined";
    for (let s = 0; s < 2600;) { const x = 385 + (r() - .5) * 80, z = 415 + (r() - .5) * 80; if (hypot(x - 385, z - 415) > 40 || !valid(x, z) || solid(x, z) || wet(x, z)) continue; s++; visit(0); Object.assign(P, { x, z, y: ground(x, z) + 1.68, fly: false, yaw: r() * 6.28, pitch: 0, fast: r() < .5 }); tick(1 / 60); let fest = 0, alt = neu ? stand.fuss : feetAt(P.x, P.z, P.y - P.height);
      for (let i = 0; i < 1200; i++) { if (i % 45 === 0) P.yaw += (r() - .5) * 2.4; keys.add("KeyW"); const a = P.x, b = P.z; tick(1 / 60); aus.schritte++; const h = neu ? stand.fuss : feetAt(P.x, P.z, P.y - P.height); if (!(abs(h - alt) < .35)) aus.sprung++; alt = h; if (wet(P.x, P.z) && h <= sampling(P.x, P.z) + .3) aus.wasser++; if (!valid(P.x, P.z) && !underpass(P.x, P.z) && bridgeIndex(P.x, P.z) < 0) aus.haus++;
        if (hypot(P.x - a, P.z - b) < .0005) { fest++; P.yaw += 1.3 * (r() - .3); } else fest = 0;
        if (fest > 90) { let frei = false; const q = { ...P }; for (let k = 0; k < 24 && !frei; k++) { Object.assign(P, q); P.yaw = k * PI / 12; for (let j = 0; j < 12; j++) tick(1 / 60); frei = hypot(P.x - q.x, P.z - q.z) > .05; } if (!frei) { aus.falle++; break; } fest = 0; alt = neu ? stand.fuss : feetAt(P.x, P.z, P.y - P.height); } } keys.clear(); } return aus; });
  const a = await oeffne(ALT, 320, 240), [n, alt] = await Promise.all([gang(p), gang(a.p)]); await a.zu();
  assert.ok(n.schritte > 2e6 && !n.sprung && !n.falle && !n.wasser && !n.haus, "Zufallsgang R21.1: " + JSON.stringify(n)); assert.ok(alt.sprung > 0 && alt.falle > 0, "Gegenprobe: Der Zufallsgang findet die Fehler von R21 nicht mehr: " + JSON.stringify(alt)); await zu();
  console.log(`Sprung ${(r.hoch * 100).toFixed(0)} cm, Anlauf, Steigung, Leertaste in Ordnung. Zufallsgang an der Kettenbrücke: ${n.schritte} Schritte ohne Höhensprung und Falle, R21 im selben Test ${alt.sprung} Sprünge und ${alt.falle} Fallen`);
}

async function wege() {
  // Alle geführten Wege, beide Richtungen, im Sprint bei 45°: Kein Weg aus R21 darf verloren gehen. Dazu die Durchgänge mit Spurhilfe.
  const lauf = async rueck => { const { p, zu } = await oeffne(NEU, 320, 240); const r = await p.evaluate(rueck => { toast = () => {}; modal = () => {}; sync = () => {}; turnTo = () => {}; const offen = [], pass = [];
    for (let i = 0; i < alternatives.length; i++) { if (!startBend(i, rueck)) { offen.push(i); continue; } const s = tour; s.rate = 2; let n = 0; while (tour === s && n++ < 60000) bendStep(1 / 60); if (!s.complete) offen.push(i); }
    for (let i = 0; i < entries.length; i++) if (entries[i][2]) for (const schnell of [false, true]) { enterWay(i, rueck); P.fast = schnell; const z = rueck ? entries[i][2][0] : entries[i][2].at(-1); keys.add("KeyW"); let d = 99; for (let n = 0; n < 5400 && pathAssist; n++) { tick(1 / 60); d = min(d, hypot(P.x - z[0], P.z - z[1])); } keys.clear(); if (d > .1) pass.push(entries[i][0] + " " + d.toFixed(2)); }
    return { n: alternatives.length, offen, pass }; }, rueck); await zu(); return r; };
  for (const r of await Promise.all([lauf(false), lauf(true)])) { assert.equal(r.n, 1232); assert.deepEqual([r.offen, r.pass], [[], []], "Weg verloren"); }
  console.log("Wege: 1232 geführte Wege und 9 Durchgänge, je in beiden Richtungen, alle erreicht");
}
try { const T = { rechnung, bild, leben, bewegung, wege }; assert.ok(!teil || T[teil], "Unbekannter Teil"); for (const [n, f] of Object.entries(T)) if (!teil || teil === n) await f(); } finally { await (await browser)?.close(); }
console.log("Lichttest bestanden");
