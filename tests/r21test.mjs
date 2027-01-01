// Prüft die Bedienung der Auslieferung R21: Dialoge bis 320 px, eigene Tasten mit Schweizer Beschriftung, Gamepad genau einmal, Vorlesenamen, keine Verstösse gegen die Richtlinie.
// AARAU_DATEI=<Datei> prüft eine andere Fassung. AARAU_TEIL=dialoge oder tasten fährt nur einen Teil, AARAU_GROESSE=320x568 dabei nur diese Fenstergrösse (12 von 48 Ansichten).
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";
const root = path.resolve(import.meta.dirname, ".."), teil = process.env.AARAU_TEIL;
const { chromium } = createRequire(process.env.AARAU_MODULE || path.join(root, "tests/package.json"))("playwright");
const file = pathToFileURL(process.env.AARAU_DATEI || path.join(root, "Aarau_Real_R21_1.html")).href;
const GROESSEN = [[320, 568], [390, 844], [568, 320], [768, 480]], nur = process.env.AARAU_GROESSE, groessen = GROESSEN.filter(g => !nur || g.join("x") === nur); assert.ok(groessen.length, "Unbekannte Grösse: " + nur);
const browser = await chromium.launch({ args: process.env.AARAU_GRAFIK?.split(" ") ?? ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] }), fehler = [];
async function oeffne() {
  const c = await browser.newContext({ viewport: { width: 320, height: 568 }, hasTouch: true, offline: true }), p = await c.newPage(); p.setDefaultTimeout(60000);
  p.on("pageerror", e => fehler.push(String(e))); p.on("console", m => m.type() === "error" && fehler.push(m.text().slice(0, 300)));
  await p.addInitScript("window.requestAnimationFrame=f=>(window.naechstesBild=f,1);window.uhr=1e6;document.addEventListener('securitypolicyviolation',e=>(window.verstoss=window.verstoss||[]).push(e.violatedDirective+' '+e.sourceFile+':'+e.lineNumber))");
  await p.goto(file); const ende = Date.now() + 120000;
  while (!await p.evaluate("typeof ready!=='undefined'&&ready").catch(() => false)) { assert.ok(Date.now() < ende, "nicht bereit: " + fehler); await p.waitForTimeout(200); }
  // Ein echtes Bild, danach zählt nur noch die Bewegung. Mit Softwaregrafik wäre das Zeichnen der langsamste Teil.
  await p.evaluate("naechstesBild(uhr+=17);if(renderer){renderer.render=()=>{};renderWater=()=>{}}"); return p;
}
const setze = (p, id, wert) => p.evaluate(([id, w]) => { const e = $(id); if (typeof w === "boolean") e.checked = w; else e.value = w; e.dispatchEvent(new Event("change")); }, [id, wert]);
const lege = (p, i, code) => p.evaluate(([i, c]) => { const e = document.querySelectorAll("#bindList select")[i]; e.value = c; e.dispatchEvent(new Event("change")); }, [i, code]);
const stelle = p => p.evaluate("visit(1);if(P.fly)land();naechstesBild(uhr+=17)");
const druck = async (p, taste) => {
  await p.keyboard.down(taste);
  const r = await p.evaluate(() => { const a = { ...P }; for (let i = 0; i < 30; i++) naechstesBild(uhr += 17); return (P.x - a.x) * sin(a.yaw) - (P.z - a.z) * cos(a.yaw) + 0; }); // + 0: aus −0 wird 0
  await p.keyboard.up(taste); assert.deepEqual(await p.evaluate("[...keys]"), [], "Taste hängt: " + taste); return r;
};
const offen = p => p.evaluate("$('shade').hidden?null:$('dest').hidden?'prefs':'dest'");

async function dialoge() {
  const p = await oeffne(), funde = []; let n = 0;
  for (const [w, h] of groessen) for (const gross of [false, true]) for (const schrift of ["normal", "breit"]) for (const seite of ["prefs", "stadt", "region"]) {
    await p.setViewportSize({ width: w, height: h }); await setze(p, "big", gross); await setze(p, "layout", "own");
    const r = await p.evaluate(([seite, schrift, gross]) => {
      modal(seite === "prefs" ? "prefs" : "dest"); if (seite !== "prefs") switchArea(seite === "region");
      const m = document.querySelector(".modal"); for (const d of m.querySelectorAll("details")) d.open = true;
      const alle = [...m.querySelectorAll("*")], q = m.getBoundingClientRect();
      // Monospace mit 1,6 px Sperrung ist breiter als die Systemschriften von Linux, Android und iOS.
      if (schrift === "breit") for (const e of alle) { e.style.letterSpacing = "1.6px"; e.style.fontFamily = "monospace"; }
      const name = e => e.id || e.tagName + " " + e.textContent.trim().slice(0, 20), sicht = alle.filter(e => !e.closest("svg") && e.getClientRects().length);
      const quer = sicht.filter(e => { const b = e.getBoundingClientRect(); return b.left < q.left - 1 || b.right > q.right + 1 || !e.matches("select,input,option,canvas") && e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1; }).map(name);
      const klein = gross ? sicht.filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 18).map(name) : [];
      const zu = () => { const b = $("close").getBoundingClientRect(); return b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight && $("close").contains(document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2)); };
      const oben = zu(); m.scrollTop = 1e6; const unten = zu(); m.scrollTop = 0; const rollt = m.scrollWidth > m.clientWidth;
      for (const e of alle) e.style.letterSpacing = e.style.fontFamily = ""; modal();
      return { quer, klein, zu: oben && unten, rollt };
    }, [seite, schrift, gross]);
    n++; if (r.quer.length || r.klein.length || !r.zu || r.rollt) funde.push(`${seite} ${w}x${h} ${gross ? "gross" : "klein"} ${schrift}: ${JSON.stringify(r)}`);
  }
  if (funde.length) console.log(funde.join("\n"));
  assert.equal(funde.length, 0, `Dialog läuft hinaus oder Schrift zu klein: ${funde.length} von ${n}`);
  assert.equal(n, 12 * groessen.length); console.log(`Dialoge: ${n} Ansichten in ${groessen.map(g => g.join("x")).join(", ")}, nichts läuft hinaus, Schliessen bleibt antippbar`); await p.context().close();
}

async function tasten() {
  const p = await oeffne();
  assert.deepEqual(await p.evaluate("[flat,$('places').getAttribute('aria-label'),$('move').getAttribute('role'),$('look').getAttribute('role'),$('view').getAttribute('aria-label'),$('fly').getAttribute('aria-label')]"), [false, "Orte & Region", "group", "group", "3D-Ansicht von Aarau", "Flug"]);
  // Jeder sichtbare Knopf und jedes Feld im Menü braucht einen Namen.
  assert.deepEqual(await p.evaluate("[...document.querySelectorAll('button,select,input:not([type=file])')].filter(e=>!(e.getAttribute('aria-label')||e.textContent.trim()&&e.matches('button')||e.title||e.labels?.length)).map(e=>e.id||e.outerHTML.slice(0,80))"), [], "Ohne Vorlesenamen");
  await stelle(p); assert.ok(await druck(p, "KeyW") > .5, "W geht nicht vorwärts"); await stelle(p); assert.ok(await druck(p, "KeyS") < -.5, "S geht nicht rückwärts");
  // Eigene Tasten: Licht auf die Taste, die auf Schweizer Tastaturen Z heisst (Lage KeyY).
  await setze(p, "layout", "own"); await lege(p, 0, "KeyS"); await lege(p, 7, "Digit7"); await lege(p, 8, "KeyY");
  assert.equal(await p.evaluate("document.querySelectorAll('#bindList select')[8].selectedOptions[0].text"), "Z", "Falsche Beschriftung");
  assert.deepEqual(await p.evaluate("[$('places').title,$('sun').title]"), ["Orte & Region · 7", "Licht wechseln · Z"]); assert.match(await p.textContent("#keyHints"), /Karte 7 · Licht Z/);
  await stelle(p); assert.ok(await druck(p, "KeyS") > .5, "S geht nicht vorwärts"); await stelle(p); assert.ok(await druck(p, "KeyW") < -.5, "W geht nicht rückwärts"); assert.equal(await druck(p, "KeyX"), 0, "Freie Taste wirkt");
  await p.keyboard.press("KeyM"); assert.equal(await offen(p), null, "Alte Kartentaste wirkt noch"); await p.keyboard.press("Digit7"); assert.equal(await offen(p), "dest"); await p.keyboard.press("Escape"); assert.equal(await offen(p), null);
  // Wer mit Pfeiltaste oder Gamepad durch die Liste blättert, tauscht nur mit der Taste, bei der er ankommt. Jeder Zwischenschritt würde sonst eine andere verschieben.
  const belegung = () => p.evaluate("[...document.querySelectorAll('#bindList select')].map((e,i)=>{if(e.value!==mapping[i])throw Error('Feld zeigt etwas anderes');return e.value.at(-1)}).join('')"), vorher = await belegung();
  await lege(p, 1, "KeyA"); await lege(p, 1, "KeyB"); assert.equal(await belegung(), "SBADEQF7YR", "Zwischenschritt verschiebt eine andere Taste"); await lege(p, 1, "KeyW"); assert.equal(await belegung(), vorher, "Zurückblättern stellt den Stand nicht wieder her");
  await lege(p, 1, "KeyD"); assert.equal(await belegung(), "SDAWEQF7YR", "Tausch"); await p.evaluate("document.querySelectorAll('#bindList select')[1].dispatchEvent(new Event('blur'))"); await lege(p, 1, "KeyW"); assert.equal(await belegung(), vorher);
  const tag = await p.evaluate("day"); await p.keyboard.press("KeyY"); assert.notEqual(await p.evaluate("day"), tag, "Licht"); await p.keyboard.press("KeyY");
  await setze(p, "layout", "arrows"); await stelle(p); assert.ok(await druck(p, "ArrowUp") > .5, "Pfeil geht nicht vorwärts"); assert.equal(await druck(p, "KeyW"), 0, "Buchstabe wirkt trotz «Nur Pfeile»"); await setze(p, "layout", "normal");
  // Gamepad: Ein Druck auf A schaltet genau einmal um. Zwei Schichten höben sich auf.
  const g = await p.evaluate(() => {
    const pad = { connected: true, index: 0, id: "Test", mapping: "standard", axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }, aus = {};
    const bild = (n = 1) => { for (let i = 0; i < n; i++) naechstesBild(uhr += 17); }, knopf = i => { pad.buttons[i] = { pressed: true, value: 1 }; bild(); pad.buttons[i] = { pressed: false, value: 0 }; bild(); };
    navigator.getGamepads = () => [pad]; document.hasFocus = () => true; const e = new Event("gamepadconnected"); e.gamepad = pad; window.dispatchEvent(e); bild(2);
    visit(1); if (P.fly) land(); let mal = 0; const alt = land; land = () => { mal++; alt(); }; knopf(0); aus.umschalten = mal; aus.fliegt = P.fly; land = alt; if (P.fly) land();
    visit(1); if (P.fly) land(); const a = { ...P }; pad.axes = [0, -1, 0, 0]; bild(30); pad.axes = [0, 0, 0, 0]; bild(); aus.weg = hypot(P.x - a.x, P.z - a.z);
    knopf(9); aus.menu = !$("shade").hidden && !$("prefs").hidden; knopf(1); aus.zu = $("shade").hidden;
    // Aufklappzeilen: Das Steuerkreuz muss jede sichtbare erreichen, A muss sie öffnen.
    modal("dest"); const zeilen = [...$("shade").querySelectorAll("summary")].filter(e => e.getClientRects().length), erreicht = new Set();
    for (let i = 0; i < 400 && erreicht.size < zeilen.length; i++) { knopf(13); const e = document.activeElement; if (zeilen.includes(e) && !erreicht.has(e)) { const vor = e.parentElement.open; knopf(0); if (e.parentElement.open !== vor) erreicht.add(e); knopf(0); } }
    aus.zeilen = zeilen.length; aus.erreicht = erreicht.size; modal(); pad.connected = false; bild(); return aus;
  });
  assert.ok(g.umschalten === 1 && g.fliegt && g.weg > .5 && g.weg < 2 && g.menu && g.zu && g.zeilen > 0 && g.erreicht === g.zeilen, "Gamepad: " + JSON.stringify(g));
  assert.deepEqual(await p.evaluate("window.verstoss||[]"), [], "Verstoss gegen die Richtlinie");
  console.log("Tasten, Gamepad und Vorlesenamen in Ordnung", JSON.stringify(g)); await p.context().close();
}
try { for (const [name, f] of Object.entries({ tasten, dialoge })) if (!teil || teil === name) await f(); assert.deepEqual(fehler, []); } finally { await browser.close(); }
console.log("R21-Test bestanden");
