// Öffnet die ausgelieferte Datei ohne Netz, geht ein Stück und wechselt den Ort. AARAU_BELEGE=<Ordner> speichert Bilder.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const root = path.resolve(import.meta.dirname, "..");
const { chromium } = createRequire(process.env.AARAU_MODULE || path.join(root, "tests/package.json"))("playwright");
const file = pathToFileURL(process.env.AARAU_DATEI || path.join(root, "Aarau_Real_R21_3.html")).href, out = process.env.AARAU_BELEGE;
async function open(viewport, gl, touch) {
  const browser = await chromium.launch({ args: gl ? ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] : ["--disable-webgl", "--disable-3d-apis"] });
  const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, offline: true }), page = await context.newPage(), errors = [], net = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => m.type() === "error" && errors.push(m.text().slice(0, 300)));
  page.on("request", r => /^(https?|wss?):/.test(r.url()) && net.push(r.url()));
  // Bilder nur auf Abruf zeichnen: mit Softwaregrafik bleibt der Test so schnell und wiederholbar.
  await page.addInitScript("window.requestAnimationFrame=f=>(window.naechstesBild=f,1)");
  await page.goto(file);
  // Nicht waitForFunction: Das braucht eval, und genau das sperrt die Sicherheitsrichtlinie der App.
  const ende = Date.now() + 120000;
  while (!await page.evaluate("ready")) { assert.ok(Date.now() < ende, "App nach 120 s nicht bereit: " + errors); await page.waitForTimeout(200); }
  return { browser, page, errors, net };
}
const shot = async (page, name) => { if (out) await page.screenshot({ path: path.join(out, name + ".jpg"), type: "jpeg", quality: 88 }); };
// Zählt Farben im gezeichneten Bild. Eine leere oder einfarbige Fläche hat nur wenige.
const colours = page => page.evaluate(() => {
  naechstesBild(performance.now());
  const c = document.createElement("canvas"); c.width = 64; c.height = 48; const x = c.getContext("2d");
  x.drawImage(flat ? document.querySelector("#flat") : renderer.domElement, 0, 0, 64, 48);
  const d = x.getImageData(0, 0, 64, 48).data, s = new Set(); for (let i = 0; i < d.length; i += 4) s.add(d[i] >> 3 << 10 | d[i + 1] >> 3 << 5 | d[i + 2] >> 3); return s.size; });
for (const [name, viewport, gl, touch] of [["gross", { width: 1280, height: 720 }, true, false], ["handy", { width: 390, height: 844 }, true, true], ["ohne-3d", { width: 390, height: 844 }, false, true]]) {
  const { browser, page, errors, net } = await open(viewport, gl, touch);
  try {
    assert.equal(await page.evaluate("flat"), !gl, name + ": falsche Darstellungsart");
    await page.evaluate("arrive(3)");
    const region = await colours(page); assert.ok(region > 60, `${name}: Region leer (${region} Farben)`); await shot(page, name + "-region");
    if (gl) {
      // Mit der Taste W durch die Rathausgasse: Die Figur muss sich bewegen und auf dem Boden bleiben.
      const walk = await page.evaluate(() => { visit(1); if (P.fly) land(); const x = P.x, z = P.z; keys.add("KeyW"); let gap = 0; for (let i = 0; i < 90; i++) { tick(1 / 60); gap = Math.max(gap, Math.abs(P.y - ground(P.x, P.z) - 1.7)); } keys.clear(); return { way: Math.hypot(P.x - x, P.z - z), gap }; });
      assert.ok(walk.way > 1, `${name}: nur ${walk.way} m gegangen`); assert.ok(walk.gap < .5, `${name}: ${walk.gap} m neben der Augenhöhe`);
      const street = await colours(page); assert.ok(street > 60, `${name}: Gasse leer (${street} Farben)`); await shot(page, name + "-gasse");
      console.log(`${name}: ${walk.way.toFixed(2)} m gegangen, Augenhöhe auf ${walk.gap.toFixed(3)} m genau, ${region}/${street} Farben`);
      // Eigenes Dachfoto: Bild laden, einsetzen, Zuordnung sichern und wieder laden. Die Sicherheitsrichtlinie muss das zulassen.
      const bild = Buffer.from(await page.evaluate(() => { showArt(0); naechstesBild(performance.now()); const c = document.createElement("canvas"); c.width = 400; c.height = 200; const x = c.getContext("2d"); x.fillStyle = "#c33"; x.fillRect(0, 0, 200, 200); x.fillStyle = "#3a6"; x.fillRect(200, 0, 200, 200); return c.toDataURL().split(",")[1]; }), "base64");
      // Das Ereignis «close» kommt nach dem Schliessen verzögert. Öffnet der Test vorher wieder, räumt es die neue Auswahl ab.
      const zu = knopf => page.evaluate(k => new Promise(r => { $("align").addEventListener("close", () => r(), { once: true }); k ? $(k).click() : $("align").close(); }), knopf);
      const waehle = async () => { await page.evaluate(() => $("editPhoto").click()); await page.setInputFiles("#photoInput", { name: "privat.png", mimeType: "image/png", buffer: bild }); await page.waitForFunction(() => !$("mountPhoto").disabled, null, { polling: 100, timeout: 20000 }); };
      await waehle(); await zu("mountPhoto");
      await page.evaluate(() => $("editPhoto").click());
      const [d] = await Promise.all([page.waitForEvent("download", { timeout: 20000 }), page.evaluate(() => $("saveNotes").click())]);
      const json = await readFile(await d.path()), daten = JSON.parse(json);
      assert.match(daten.imageSHA256, /^[0-9a-f]{64}$/, name + ": Bildprüfwert fehlt"); assert.ok(!json.includes("privat.png") && !json.includes("data:"), name + ": JSON verrät Bild oder Dateinamen");
      await zu(); await waehle();
      await page.setInputFiles("#jsonInput", { name: "zuordnung.json", mimeType: "application/json", buffer: json });
      await page.waitForFunction(() => $("acheck").textContent.includes("stimmen überein"), null, { polling: 100, timeout: 20000 });
      await zu("mountPhoto");
      assert.deepEqual(await page.evaluate(() => { const n = photoSlots.size; startTiming(); $("clearLocal").click(); return [n, photoSlots.size, captureStats() ?? null]; }), [1, 0, null], name + ": Fotos und Messungen nicht entfernt");
      console.log(`${name}: Dachfoto eingesetzt, Zuordnung gesichert, wieder geladen und entfernt`);
    } else console.log(`${name}: Luftbildkarte mit ${region} Farben`);
    await page.evaluate("$('places').click()"); assert.ok(await page.isVisible("#list button, #dest button"), name + ": Ortswahl fehlt"); await shot(page, name + "-orte");
    assert.match(await page.evaluate("document.body.textContent"), /© ?swisstopo/, name + ": Quellenangabe fehlt");
    const wide = await page.evaluate("document.documentElement.scrollWidth-innerWidth"); assert.ok(wide <= 0, `${name}: ${wide} px zu breit`);
    assert.deepEqual(errors, [], name + ": Fehlermeldungen"); assert.deepEqual(net, [], name + ": Netzaufrufe");
    // Kleine Bildschirme, breitere und grössere Schrift: Auch ganz unten im Dialog bleibt Schliessen sichtbar und antippbar, nichts läuft quer hinaus.
    for (const [width, height] of [[568, 320], [320, 568]]) for (const schrift of ["normal", "breit", "gross", "breit und gross"]) {
      await page.setViewportSize({ width, height });
      const mass = await page.evaluate(schrift => ["prefs", "dest"].map(d => {
        modal(d); const m = document.querySelector(".modal"), alle = [...m.querySelectorAll("*")], px = alle.map(e => parseFloat(getComputedStyle(e).fontSize));
        alle.forEach((e, i) => { if (schrift.includes("breit")) e.style.letterSpacing = ".12em"; if (schrift.includes("gross")) e.style.fontSize = 1.3 * px[i] + "px"; });
        const frei = () => { const q = $("close").getBoundingClientRect(); return q.left >= 0 && q.top >= 0 && q.right <= innerWidth && q.bottom <= innerHeight && $("close").contains(document.elementFromPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2)); };
        const oben = frei(); m.scrollTop = 1e6; const r = [oben, frei(), m.scrollWidth <= m.clientWidth]; alle.forEach(e => { e.style.letterSpacing = e.style.fontSize = ""; }); modal(); return r;
      }), schrift);
      assert.deepEqual(mass, [[true, true, true], [true, true, true]], `${name}: Dialog ${width}x${height}, Schrift ${schrift}`);
    }
    // Zum Schluss selbst versuchen, was die Richtlinie verbieten muss.
    const gesperrt = await page.evaluate(async () => { const v = []; document.addEventListener("securitypolicyviolation", e => v.push(e.effectiveDirective));
      await fetch("https://example.com/").catch(() => 0); const s = document.createElement("script"); s.textContent = "window.fremd=1"; document.body.append(s);
      await new Promise(r => setTimeout(r, 100)); return { v, fremd: "fremd" in window }; });
    assert.ok(gesperrt.v.includes("connect-src") && gesperrt.v.some(d => d.startsWith("script-src")) && !gesperrt.fremd, `${name}: Richtlinie sperrt nicht: ${JSON.stringify(gesperrt)}`);
  } finally { await browser.close(); }
}
// Brückenprofile: öffnen, blättern, Karte umstellen. Die Richtlinie darf nichts davon sperren.
{
  const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 900, height: 900 }, offline: true })).newPage(), fehler = [];
  page.on("pageerror", e => fehler.push(String(e))); page.on("console", m => fehler.push(m.text().slice(0, 300)));
  await page.goto(pathToFileURL(path.join(root, "Aarau_Real_R10_Brueckenprofile.html")).href);
  // Zuerst erscheinen die sechs Wege, die in R9 noch über 7 cm lagen.
  const wege = () => page.evaluate("document.querySelector('#cases').options.length"); assert.equal(await wege(), 6); await page.selectOption("#statusFilter", "open"); assert.ok(await page.isVisible("#empty")); await page.selectOption("#statusFilter", "all");
  const vorher = await page.textContent("#peak"); for (let i = 0; i < 40; i++) await page.click("#next"); await page.selectOption("#scale", "1500");
  assert.equal(await wege(), 48); assert.notEqual(await page.textContent("#peak"), vorher); assert.deepEqual(fehler, []);
  console.log("Brückenprofile: 48 Wege, blättern und Karte in Ordnung"); await browser.close();
}
console.log("Rauchtest bestanden");
