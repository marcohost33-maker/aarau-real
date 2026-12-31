// Seitliche Wege an den Brückenzufahrten: Höhenprofil, Gehen und Sprint, an der gemessenen R10 und am Modell R11.
// Braucht beide Modelle aus entwicklung/: src/build.py und src/ausliefern.py. Jeder Wert muss zu entwicklung/zufahrten.json passen.
// AARAU_REIHEN=ABCDEFGHIJKL0 misst alles, 0 steht für Seitenwege, Achsen und Ebenen. Ohne Angabe laufen G und 0 am Modell R11. AARAU_MODELL=R10 misst die R10.
// AARAU_PROTOKOLL=<Datei> ergänzt dort die Messwerte, statt zu vergleichen. So lässt sich die ganze Messung in Teile schneiden.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import path from "node:path";
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const root = path.resolve(import.meta.dirname, ".."), quelle = path.join(root, "entwicklung/src");
const { chromium } = createRequire(process.env.AARAU_MODULE || path.join(root, "tests/package.json"))("playwright");
const DATEI = { R10: process.env.AARAU_R10 || path.join(root, "entwicklung/Aarau_Real_R10.html"), R11: process.env.AARAU_R11 || path.join(root, "entwicklung/Aarau_Real_R11_Modell.html") };
// Je Reihe vier Stellen der Zufahrt und die Richtung quer dazu. A bis F sind die Reihen der R10. An A bis J wurden die Zufahrten von R11 entwickelt.
// K und L kamen erst danach dazu, als Gegenprobe an Stellen, auf die niemand hingearbeitet hat. Gemessen sind bisher G an R11 und 0 an beiden Modellen.
const REIHEN = {
  A: [[.32, -.45], [.48, .45], [.66, -.35], [.87, .35]], B: [[.27, .63], [.53, -.57], [.72, .11], [.83, -.17]], C: [[.38, -.54], [.59, .37], [.79, -.07], [.93, .62]],
  D: [[.343, .48], [.51, -.22], [.691, .56], [.812, -.36]], E: [[.296, -.38], [.426, .53], [.637, -.19], [.886, .28]], F: [[.365, .29], [.464, -.41], [.702, .19], [.903, -.52]],
  G: [[.241, .32], [.407, -.49], [.615, .275], [.853, -.31]], H: [[.286, .295], [.446, -.31], [.679, .343], [.894, -.284]], I: [[.221, .374], [.468, -.251], [.713, .304], [.913, -.215]], J: [[.292, -.234], [.417, .316], [.641, -.235], [.865, .288]],
  K: [[.253, .41], [.445, -.27], [.583, .52], [.777, -.44]], L: [[.31, -.15], [.495, .35], [.735, -.58], [.945, .2]],
};
const wahl = (process.env.AARAU_REIHEN || "G0").split(""), schreiben = process.env.AARAU_PROTOKOLL, soll = JSON.parse(await readFile(schreiben || path.join(root, "entwicklung/zufahrten.json"), "utf8").catch(e => { if (schreiben) return "{}"; throw e; })), modelle = process.env.AARAU_MODELL ? [process.env.AARAU_MODELL] : ["R11"];
const lies = n => readFile(path.join(quelle, n), "utf8"), [frei, seiten, ebenen, verbunden, achsen] = await Promise.all(["independent.js", "sides.js", "layer-test.js", "connected-test.js", "spans-test.js"].map(lies));
const platz = JSON.stringify(REIHEN.A).replaceAll("0.", "."); assert.equal(frei.split(platz).length, 2, "Die Wegreihe in independent.js wurde nicht gefunden");
assert.ok(wahl.every(k => k === "0" || REIHEN[k]) && modelle.every(m => DATEI[m]), "Unbekannte Reihe oder unbekanntes Modell");
for (const m of modelle) {
  const inhalt = await readFile(DATEI[m]), browser = await chromium.launch({ args: ["--disable-webgl", "--disable-3d-apis"] });
  try {
    const page = await (await browser.newContext({ viewport: { width: 320, height: 200 }, offline: true })).newPage(), fehler = [];
    page.on("pageerror", e => fehler.push(String(e)));
    await page.addInitScript("window.requestAnimationFrame=f=>(window.naechstesBild=f,1)");
    await page.goto(pathToFileURL(DATEI[m]).href, { timeout: 120000 });
    const ende = Date.now() + 120000; while (!await page.evaluate("ready")) { assert.ok(Date.now() < ende, "nicht bereit: " + fehler); await page.waitForTimeout(200); }
    // Gemessen wird nur Gelände und Bewegung. Ohne Grafik startet die App schneller, lädt das Gelände aber erst auf Verlangen.
    await page.evaluate(async () => { if (!regionReady) await Promise.all([loadData(), loadSurface(), loadRegion()]); flat = false; });
    const sha256 = createHash("sha256").update(inhalt).digest("hex"), r = { reihen: {} }, alt = soll[m];
    assert.ok(schreiben || alt?.sha256 === sha256, m + " ist nicht das gemessene Modell");
    for (const k of wahl.filter(k => k !== "0")) for (const steil of [false, true]) {
      await page.evaluate(v => { $("slope").checked = v; }, steil);
      const d = await page.evaluate(`(${frei.trim().replace(platz, JSON.stringify(REIHEN[k]))})()`);
      // Ein Weg besteht, wenn alle drei Prüfungen ihn schaffen. Der Rest wird mit seiner Kennung festgehalten.
      r.reihen[k + (steil ? "s" : "")] = { n: d.n, bestanden: d.counts[3], verschieden: d.mismatch, offen: d.exceptions.map(e => e.slice(0, 5)) };
      console.log(m, k + (steil ? " 45°" : ""), d.n, d.counts[3]);
      // Ohne Hanggrenze muss in R11 jeder Weg bestehen. In R10 muss dieselbe Messung offene Wege finden, sonst misst sie nichts.
      if (!steil) assert.ok(d.n > 5000 && (m === "R11" ? d.counts[3] === d.n : d.counts[3] < d.n), `${m} Reihe ${k}: ${d.counts[3]} von ${d.n}`);
    }
    await page.evaluate(() => { $("slope").checked = false; });
    if (wahl.includes("0")) {
      r.seiten = []; for (const w of [0, -.25, .25]) { const d = await page.evaluate(`(${seiten.trim()})(${w})`); r.seiten.push([d.keysPass.length, d.failed.length]); }
      const e = await page.evaluate(`(${ebenen.trim()})()`), v = await page.evaluate(`(${verbunden.trim()})()`), a = await page.evaluate(`(${achsen.trim()})()`);
      r.ebenen = { proben: e.samples, offen: e.failed.length, sprung: e.maxStep }; r.zufahrten = [v.ramps.pass, v.ramps.n]; r.bruecken = [v.decks.pass, v.decks.n];
      r.achsen = { bestanden: a.full, von: a.results.length, proben: a.n, wege: Math.min(...a.walk) }; r.achsenOffen = a.results.filter(x => !x.pass).map(x => x.id);
      console.log(m, JSON.stringify({ ...r, reihen: undefined, achsenOffen: undefined }));
    }
    assert.deepEqual(fehler, []);
    if (schreiben) { soll[m] = { ...(alt?.sha256 === sha256 ? alt : {}), sha256, browser: browser.version(), ...r, reihen: { ...(alt?.sha256 === sha256 ? alt.reihen : {}), ...r.reihen } }; await writeFile(schreiben, JSON.stringify(soll, null, 1) + "\n"); }
    else for (const [k, v] of [...Object.entries(r.reihen).map(([k, v]) => [["reihen", k], v]), ...Object.entries(r).filter(([k]) => k !== "reihen").map(([k, v]) => [[k], v])]) assert.deepEqual(v, k.reduce((o, n) => o?.[n], alt), `${m} ${k.join(" ")}: anders als im Messprotokoll`);
  } finally { await browser.close(); }
}
console.log("Brückentest bestanden");
