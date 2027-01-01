// Prüft die Ferne in R21.3: Lage und Höhe bekannter Gipfel, Umriss im Bild, Dunst nach Sichtweite, Landesgitter, Schatten von ausserhalb, Gipfellicht, Ausfall der Daten, dazu zwei aus R21 geerbte Fehler.
// AARAU_TEIL=gelaende, licht oder geerbt fährt nur einen Teil. AARAU_DATEI=<Datei> prüft eine andere Fassung.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";
import os from "node:os";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const root = path.resolve(import.meta.dirname, ".."), teil = process.env.AARAU_TEIL;
const NEU = process.env.AARAU_DATEI || path.join(root, "Aarau_Real_R21_3.html"), ALT = path.join(root, "Aarau_Real_R21.html");
let browser;
async function oeffne(datei, w = 640, h = 400) {
  const { chromium } = createRequire(process.env.AARAU_MODULE || path.join(root, "tests/package.json"))("playwright");
  browser ??= chromium.launch({ args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] });
  const c = await (await browser).newContext({ viewport: { width: w, height: h }, offline: true }), p = await c.newPage(), fehler = [];
  p.on("pageerror", e => fehler.push(String(e))); p.on("console", m => m.type() === "error" && fehler.push(m.text().slice(0, 600)));
  await p.addInitScript("window.requestAnimationFrame=f=>(window.naechstesBild=f,1);window.uhr=1e6");
  await p.goto(pathToFileURL(datei).href); const ende = Date.now() + 120000;
  while (!await p.evaluate("typeof ready!=='undefined'&&ready").catch(() => false)) { assert.ok(Date.now() < ende, "nicht bereit: " + fehler); await p.waitForTimeout(150); }
  return { p, zu: async () => { assert.deepEqual(fehler, []); await c.close(); } };
}
const nah = (a, b, e, was) => assert.ok(Math.abs(a - b) <= e, `${was}: ${a} statt ${b}`);
// WGS84 nach LV95, Näherungsformeln von swisstopo, auf 1 m genau. Unabhängig vom Weg, auf dem die Daten entstanden sind.
const lv95 = (la, lo) => { const p = (la * 3600 - 169028.66) / 1e4, l = (lo * 3600 - 26782.5) / 1e4; return [2600072.37 + 211455.93 * l - 10938.51 * l * p - .36 * l * p * p - 44.54 * l ** 3, 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p ** 3]; };

async function gelaende() {
  // Höhen nach Landeskarte. Das Satellitenmodell hat 30 m Maschenweite und glättet spitze Gipfel, am Finsteraarhorn um 190 m.
  const gipfel = [["Jungfrau", 46.5368, 7.9626, 4158], ["Mönch", 46.5583, 7.9972, 4110], ["Eiger", 46.5776, 8.0053, 3967], ["Titlis", 46.7719, 8.4378, 3238], ["Säntis", 47.2493, 9.3433, 2502], ["Rigi", 47.0567, 8.4853, 1798], ["Tödi", 46.8111, 8.9147, 3614], ["Feldberg", 47.8739, 8.0042, 1493], ["Hasenmatt", 47.2433, 7.4503, 1445], ["Mont Blanc", 45.8326, 6.8652, 4808]];
  const { p, zu } = await oeffne(NEU, 900, 400);
  const g = await p.evaluate(G => G.map(([n, E, N, h]) => { const x = E - 2645200, z = 1249900 - N, D = FERN.daten.p; let b = -1e9, ab = 0; for (let i = 0; i < D.length; i += 3) { const d = hypot(D[i] - x, D[i + 2] - z); if (d < 800 && D[i + 1] > b) { b = D[i + 1]; ab = d; } } return [n, b + 350 - h, ab / hypot(x - 675, z - 889) / GRAD]; }), gipfel.map(([n, la, lo, h]) => [n, ...lv95(la, lo), h]));
  for (const [n, dh, w] of g) assert.ok(dh > -110 && dh < 25 && w < .35, `${n}: ${dh.toFixed(0)} m, ${w.toFixed(2)}° daneben`);
  // Umriss der gezeichneten Ferne gegen den Horizont, den die App für Sonne und Schatten rechnet. Gegenprobe: um 3° gedreht.
  const umriss = await p.evaluate(() => { $("mode").value = "auto"; const aus = [], schief = [];
    for (const yaw of [2.95, 1.6, 0, -1.6]) { Object.assign(P, { x: 675, z: 889, y: 1040, yaw, pitch: -.05, fly: true }); changed = true; naechstesBild(uhr += 17);
      const w = fernHorizont(675, camera.position.y, 889, 3600), war = scene.children.map(m => m.visible); scene.children.forEach(m => m.visible = !!m.userData.ferne && m.visible);
      const g = renderer.getContext(), W = g.drawingBufferWidth, H = g.drawingBufferHeight; renderer.setRenderTarget(null); renderer.setClearColor(0xff00ff, 1); renderer.render(scene, camera); const px = new Uint8Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, px); scene.children.forEach((m, i) => m.visible = war[i]);
      const f = Math.tan(camera.fov * GRAD / 2);
      for (let i = 2; i < W; i += 3) { let j = H - 1; while (j > 0 && px[4 * (j * W + i)] === 255 && px[4 * (j * W + i) + 1] === 0 && px[4 * (j * W + i) + 2] === 255) j--;
        const v = new T.Vector3((2 * (i + .5) / W - 1) * f * W / H, (2 * (j + 1) / H - 1) * f, -1).applyQuaternion(camera.quaternion), a = floor((atan2(v.x, -v.z) / (2 * PI) + 1) % 1 * 3600), h = v.y / hypot(v.x, v.z), best = o => max(...[3599, 0, 1].map(k => w[(a + o + k) % 3600]));
        aus.push(abs(h - best(0)) / GRAD); schief.push(abs(h - best(30)) / GRAD); } }
    const q = a => a.sort((x, y) => x - y)[floor(a.length * .95)]; return [aus.length, q(aus), q(schief), 62 / renderer.getContext().drawingBufferHeight]; });
  assert.ok(umriss[0] > 1000 && umriss[1] < umriss[3] && umriss[2] > 1.5 * umriss[3], "Umriss: " + umriss);
  // Nichts Fernes verdeckt Nahes: Mit und ohne Ferne bleibt der Boden unter 3 km im Bild gleich.
  const verdeckt = await p.evaluate(() => { Object.assign(P, { x: 675, z: 889, y: 300, yaw: 2.9, pitch: -.9, fly: true }); const nimm = an => { const alt = zeigeFern; if (!an) zeigeFern = e => { alt(e); for (const m of FERN.teile) m.visible = false; }; changed = paintPending = true; climate.lastMirror = null; naechstesBild(uhr); const g = renderer.getContext(), a = new Uint8Array(g.drawingBufferWidth * g.drawingBufferHeight * 4); g.readPixels(0, 0, g.drawingBufferWidth, g.drawingBufferHeight, g.RGBA, g.UNSIGNED_BYTE, a); zeigeFern = alt; return a; }; $("airStop").checked = true; nimm(true); const a = nimm(true), b = nimm(false); return a.reduce((n, x, i) => n + (x !== b[i]), 0); });
  assert.equal(verdeckt, 0, "Die Ferne steht vor dem Nahen"); await zu();
  // Kaputte Daten: Die Stadt startet trotzdem.
  const ort = await mkdtemp(path.join(os.tmpdir(), "ferne-")); try { const s = await readFile(NEU, "utf8"), kaputt = s.replace(/(id="fernnetz">)[^<]+/, "$1H4sIAAAAAAAA"); assert.ok(kaputt.length < s.length - 1e5); const d = path.join(ort, "a.html"); await writeFile(d, kaputt); const k = await oeffne(d); assert.deepEqual(await k.p.evaluate("naechstesBild(uhr+=17);setzeBerg(230,5);[FERN.daten,flat,FERN.teile.length,bergzeiten('2026-06-21').length]"), [null, false, 0, 2], "Start ohne Ferne"); await k.zu(); } finally { await rm(ort, { recursive: true }); }
  console.log(`Ferne: ${g.length} Gipfel, Höhe ${Math.min(...g.map(x => x[1])).toFixed(0)} bis ${Math.max(...g.map(x => x[1])).toFixed(0)} m, Richtung auf ${Math.max(...g.map(x => x[2])).toFixed(2)}°. Umriss zu 95 % auf ${umriss[1].toFixed(2)}° (ein Bildpunkt ${umriss[3].toFixed(2)}°)`);
}

async function licht() {
  const { p, zu } = await oeffne(NEU);
  // Landesgitter: Nordrichtung am Ort aus zwei Punkten derselben geografischen Länge.
  const [e0, n0] = lv95(47.3925, 8.0444), [e1, n1] = lv95(47.4025, 8.0444), dreh = Math.atan2(e1 - e0, n1 - n0) * 180 / Math.PI;
  const az = await p.evaluate(() => { licht.art = "uhr"; licht.tag = "2026-06-21"; licht.minuten = 600; $("bewoelkung").value = 0; setzeLicht(); const q = uniforms.quelle.value, s = uniforms.sun.value, w = sonnenstand(ortszeit("2026-06-21", 600)).az, r = v => (atan2(v.x, -v.z) / GRAD + 360) % 360; return [r(q) - w, r(s) - w, r(uniforms.sonne.value) - w]; });
  for (const a of az) nah(a, dreh, .01, "Richtung im Landesgitter");
  // Dunst: Bei der eingestellten Sichtweite bleiben 2 % Gegensatz. 0 schaltet Ferne und neuen Dunst aus.
  const s = await p.evaluate(() => [5, 15, 60, 150, 0].map(km => { $("sichtweite").value = km; $("sichtweite").oninput(); changed = true; naechstesBild(uhr += 17); const v = uniforms.sicht.value; return [km, Math.exp(-km * 1000 * (v.x + v.y)), v.z, FERN.teile.filter(m => m.visible).length, $("sichtText").textContent]; }));
  for (const [km, rest, an, n, text] of s) { assert.equal(an, +(km > 0)); assert.equal(n > 0, km > 0); assert.equal(text, km ? km + " km" : "nah wie in R21"); if (km) nah(rest, .02, .0005, "Gegensatz bei " + km + " km"); }
  // Im Bild: Je weiter die Sicht, desto mehr Gegensatz am Horizont. Sparsam zeichnet keine Ferne.
  const k = await p.evaluate(() => { licht.art = "tag"; setzeLicht(); const aus = []; for (const km of [10, 30, 60, 150]) { $("sichtweite").value = km; setzeSicht(); Object.assign(P, { x: 675, z: 889, y: 500, yaw: 2.95, pitch: -.03, fly: true }); changed = paintPending = true; naechstesBild(uhr += 17); const g = renderer.getContext(), W = g.drawingBufferWidth, H = g.drawingBufferHeight, h = floor(H * .1), px = new Uint8Array(W * h * 4); g.readPixels(0, floor(H * .40), W, h, g.RGBA, g.UNSIGNED_BYTE, px); let m = 0, q = 0, n = 0; for (let i = 1; i < px.length; i += 4) { m += px[i]; q += px[i] ** 2; n++; } aus.push(sqrt(q / n - (m / n) ** 2)); } $("mode").value = "eco"; changed = true; naechstesBild(uhr += 17); aus.push(FERN.teile.filter(m => m.visible).length); $("mode").value = "auto"; return aus; });
  assert.ok(k[0] < k[1] && k[1] < k[2] && k[2] < k[3] && k[4] === 0, "Gegensatz nach Sichtweite: " + k);
  // Schatten von ausserhalb: am Rand des Modells derselbe Entscheid wie mit dem gerechneten Horizont.
  const f = await p.evaluate(() => { let v = 3, gut = 0, n = 0, dunkel = 0; const r = () => ((v = Math.imul(v, 1664525) + 1013904223 >>> 0) / 4294967296); for (const [a, h] of [[232, 2], [300, 3], [122, 1.5], [60, 2.5]]) { const s = fernSchatten(a, h); for (let i = 0; i < 12; i++) { const x = minX + r() * 16000, z = minZ + r() * 11000, y = regionHeight(x, z), w = fernHorizont(x, y, z, 720)[floor(a * 2)], t = Math.tan(h * GRAD); if (abs(w - t) < .003) continue; n++; dunkel += w > t; gut += w > t === s(x, z) > y; } } 
    // Mit dem Gelände zusammen: Dunkel ist, was ein Hügel im Modell oder einer ausserhalb verdeckt, sonst nichts.
    const D = FERN.daten; let eins = 0, mehr = 0, m = 0; for (const [a, h] of [[232, 2], [300, 3], [122, 1.5], [60, 2.5]]) { const s = bergSchatten(a, h), fern = fernSchatten(a, h); FERN.daten = null; const nur = bergSchatten(a, h); FERN.daten = D; for (let j = 4; j < BERG.nz - 4; j += 3) for (let i = 4; i < BERG.nx - 4; i += 3) { const k = j * BERG.nx + i, y = BERG.h[k], soll = y < nur[k] || y < fern(minX + i * 40, minZ + j * 40); m++; eins += soll === y < s[k]; mehr += y < s[k] && y >= nur[k]; } }
    return [gut / n, dunkel, n, eins / m, mehr / m]; });
  assert.ok(f[0] > .93 && f[1] >= 3 && f[3] > .97 && f[4] > .01, "Schatten von ausserhalb: " + f);
  // Gipfellicht: auf Taglicht wie unten, kurz nach Sonnenuntergang noch rot, danach nichts. Schneegrenze im Jahreslauf ohne Sprung.
  const g = await p.evaluate(() => [gipfellicht(MITTAG), gipfellicht(-.8), gipfellicht(-3), schneegrenze("2026-01-15"), schneegrenze("2026-08-15"), ...[["2026-12-31", "2027-01-01"], ["2026-02-28", "2026-03-01"]].map(([a, b]) => abs(schneegrenze(a) - schneegrenze(b)))]);
  g[0].forEach((x, i) => nah(x, [.48, .42, .34][i], .07, "Gipfellicht am Tag")); assert.ok(g[1][0] > .1 && g[1][0] > 1.5 * g[1][2] && g[2].every(x => x < .01), "Alpenglühen: " + JSON.stringify(g.slice(1, 3))); assert.ok(g[3] === 1000 && g[4] > 3000 && g[5] < 30 && g[6] < 40, "Schneegrenze: " + g.slice(3)); await zu();
  console.log(`Landesgitter ${dreh.toFixed(3)}°. 2 % Gegensatz bei jeder Sichtweite. Schatten von ausserhalb zu ${(f[0] * 100).toFixed(0)} % wie der Einzelblick, im Modell eingerechnet zu ${(f[3] * 100).toFixed(1)} %, sie verdunkeln ${(f[4] * 100).toFixed(0)} % mehr Fläche. Gipfellicht und Schneegrenze in Ordnung`);
}

async function geerbt() {
  const lauf = async datei => { const { p, zu } = await oeffne(datei, 320, 240); const r = await p.evaluate(() => {
    // Wasserklarheit und Wellen bei angehaltener Natur.
    visit(0); $("airStop").checked = true; for (let i = 0; i < 3; i++) { changed = true; naechstesBild(uhr += 100); } const vor = climate.clarity; $("clearWater").value = vor > .5 ? 10 : 90; changed = true; for (let i = 0; i < 3; i++) { changed = true; naechstesBild(uhr += 100); } const klar = abs(climate.clarity - $("clearWater").value / 100) < .01;
    // 20 Bilder: eines zu 17, 18 zu 59 und eines zu 200 ms. 95 % sind höchstens 59 ms.
    $("airStop").checked = false; $("stats").hidden = false; $("mode").value = "max"; changed = true; naechstesBild(uhr += 17); naechstesBild(uhr += 200); for (let i = 0; i < 18; i++) naechstesBild(uhr += 59); return [klar, +/P95 (\d+) ms/.exec($("stats").textContent)?.[1]]; }); await zu(); return r; };
  const [n, a] = await Promise.all([lauf(NEU), lauf(ALT)]); assert.deepEqual(n, [true, 59], "Geerbte Fehler"); assert.deepEqual(a, [false, 200], "Gegenprobe: R21 zeigt die Fehler nicht mehr");
  console.log("Wasserklarheit wirkt auch bei angehaltener Natur, 95-Prozent-Wert hat den richtigen Rang. R21 im selben Test mit beiden Fehlern");
}
try { const T = { gelaende, licht, geerbt }; assert.ok(!teil || T[teil], "Unbekannter Teil"); for (const [n, f] of Object.entries(T)) if (!teil || teil === n) await f(); } finally { await (await browser)?.close(); }
console.log("Ferntest bestanden");
