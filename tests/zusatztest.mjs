// Prüft den Zusatz der Auslieferung: Bewegung bitgleich mit dem gemessenen Modell R11, gleichmässiges Bild, Gamepad, nur Pfeiltasten.
// Braucht aus entwicklung/ die gemessene R10 (src/build.py) und das Modell R11 (src/ausliefern.py). Gezeichnet wird nur auf Abruf, die Bildzeiten sind simuliert.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";
const root = path.resolve(import.meta.dirname, "..");
const { chromium } = createRequire(process.env.AARAU_MODULE || path.join(root, "tests/package.json"))("playwright");
const NEU = process.env.AARAU_DATEI || path.join(root, "Aarau_Real_R11.html"), R10 = path.join(root, "entwicklung/Aarau_Real_R10.html"), MODELL = path.join(root, "entwicklung/Aarau_Real_R11_Modell.html");
async function oeffne(datei, vorab = "") {
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] });
  const page = await (await browser.newContext({ viewport: { width: 480, height: 320 }, offline: true })).newPage(), fehler = [];
  page.on("pageerror", e => fehler.push(String(e)));
  page.on("console", m => m.type() === "error" && fehler.push(m.text().slice(0, 300)));
  await page.addInitScript("window.requestAnimationFrame=f=>(window.naechstesBild=f,1);" + vorab);
  await page.goto(pathToFileURL(datei).href);
  const ende = Date.now() + 120000;
  while (!await page.evaluate("ready")) { assert.ok(Date.now() < ende, "nicht bereit: " + fehler); await page.waitForTimeout(200); }
  // Zeichnen ist hier unwichtig und mit Softwaregrafik langsam. Die Kamera wird trotzdem gesetzt.
  await page.evaluate("if(renderer){window.echtesZeichnen=renderer.render;renderer.render=()=>{}}window.uhr=1e6");
  return { browser, page, fehler };
}
// Gehen mit Anstossen, Sprint, Drehen, Flug, Rundflug, zwei Touren und Regionalflug. Ergebnis: jede Lage auf das letzte Bit.
const spur = () => {
  const aus = [], halte = () => aus.push(P.x, P.y, P.z, P.yaw, P.pitch, bob);
  const lauf = (n, ...k) => { keys.clear(); k.forEach(c => keys.add(c)); for (let i = 0; i < n; i++) { tick(1 / 60); halte(); } keys.clear(); };
  for (let i = 0; i < spots.length; i++) { visit(i); if (P.fly) land(); lauf(240, "KeyW"); lauf(200, "KeyW", "ArrowRight", "ShiftLeft"); lauf(120, "KeyS", "KeyA"); land(); lauf(120, "KeyW", "KeyE", "ArrowUp"); }
  begin(false); lauf(3200); begin(true); $("rate").click(); $("rate").click(); lauf(6000);
  for (const [ziel, rueck] of [[1, false], [9, true]]) { pickIndex = ziel; if (backwards !== rueck) $("direction").click(); northBegin(); for (let j = 0; j < 4; j++) $("rate").click(); lauf(3000); stopTour(); }
  startRegional(); for (let j = 0; j < 2; j++) $("rate").click(); lauf(2000); stopTour();
  const b = new Uint8Array(new Float64Array(aus).buffer); let h = 14695981039346656037n;
  for (const x of b) h = (h ^ BigInt(x)) * 1099511628211n & 0xffffffffffffffffn;
  return { n: aus.length, h: h.toString(16), endlich: aus.every(Number.isFinite) };
};
// Weg der Kamera je Bild, geteilt durch die vergangene Zeit. Gleichmässig heisst: Streuung nahe null.
const takt = () => {
  const muster = { "30 Hz": i => i * 1000 / 30, "60 Hz": i => i * 1000 / 60, "60 Hz auf 1 ms gerundet": i => Math.round(i * 1000 / 60), "60 Hz ±0,3 ms": i => i * 1000 / 60 + .3 * Math.sin(i * 12.9898), "75 Hz": i => i * 1000 / 75, "90 Hz": i => i * 1000 / 90, "120 Hz": i => i * 1000 / 120, "144 Hz": i => i * 1000 / 144 };
  return Object.entries(muster).map(([name, f]) => {
    visit(0); P.y = 300; P.yaw = 0; keys.clear(); keys.add("KeyW"); last = 0; acc = 0; const v = []; let a;
    for (let i = 0; i < 300; i++) { naechstesBild(uhr + f(i)); const p = [camera.position.x, camera.position.z]; if (a && i > 20) v.push(hypot(p[0] - a[0], p[1] - a[1]) / (f(i) - f(i - 1)) * 1000); a = p; }
    uhr += 1e5; keys.clear(); const m = v.reduce((x, y) => x + y) / v.length;
    return { name, tempo: m, streuung: 100 * Math.sqrt(v.reduce((x, y) => x + (y - m) ** 2, 0) / v.length) / m, still: 100 * v.filter(x => x < .05 * m).length / v.length };
  });
};
// Zuerst die Bewegung: Zusatz und Bedienung dürfen am Modell R11 nichts ändern.
{
  const werte = []; for (const datei of [MODELL, NEU]) { const x = await oeffne(datei); try { werte.push(await x.page.evaluate(spur)); assert.deepEqual(x.fehler, []); } finally { await x.browser.close(); } }
  const [a, b] = werte; assert.ok(a.endlich && a.n > 100000); assert.deepEqual(b, a, "Bewegung weicht vom Modell R11 ab");
  console.log(`Bewegung: ${a.n} Werte bitgleich mit dem Modell R11`);
}
const [alt, neu] = await Promise.all([oeffne(R10), oeffne(NEU)]);
// Safari 27.2 konnte die Fassadentextur nicht zurücklesen. Die gemessene R10 verliert dabei die 3D-Ansicht, die Auslieferung nicht.
for (const [datei, dreiD] of [[R10, false], [NEU, true]]) {
  const x = await oeffne(datei, "CanvasRenderingContext2D.prototype.getImageData=()=>{throw new DOMException('The object is in an invalid state.','InvalidStateError')}");
  try { assert.equal(await x.page.evaluate("!flat&&!noGL"), dreiD, "3D ohne lesbare Leinwand: " + path.basename(datei)); } finally { await x.browser.close(); }
}
console.log("3D bleibt, wenn eine Leinwand nicht lesbar ist");
try {
  const [vor, nach] = await Promise.all([alt.page.evaluate(takt), neu.page.evaluate(takt)]);
  for (const [i, t] of nach.entries()) {
    assert.ok(t.streuung < 1 && Math.abs(t.tempo - 24) < .1, `${t.name}: ${t.streuung} % Streuung, ${t.tempo} m/s`);
    console.log(`Bildtakt ${t.name}: Streuung ${vor[i].streuung.toFixed(0)} % in R10, ${t.streuung.toFixed(2)} % jetzt; stehende Bilder ${vor[i].still.toFixed(0)} % und ${t.still.toFixed(0)} %`);
  }
  // Gegenprobe: Dieselbe Messung muss das Ruckeln der R10 finden.
  assert.ok(vor.find(t => t.name === "120 Hz").streuung > 80 && vor.find(t => t.name === "60 Hz ±0,3 ms").streuung > 20, "Messung findet das Ruckeln der R10 nicht");

  // Nach jedem Bildaufruf muss ein Bild stehen. Hier zeichnet die App wirklich. R10 zeigte beim Qualitätswechsel und nach dem Drehen bei offenem Dialog eine leere Fläche.
  const flaeche = () => {
    const g = renderer.getContext(), stumm = renderer.render, farben = c => {
      let a; if (c) a = c.getImageData(0, 0, sw, sh).data; else { const w = g.drawingBufferWidth, h = g.drawingBufferHeight; a = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, a); }
      const s = new Set(); for (let i = 0; i < a.length; i += 388) s.add(a[i] >> 3 << 10 | a[i + 1] >> 3 << 5 | a[i + 2] >> 3); return s.size; };
    renderer.render = echtesZeichnen; const aus = {}, bild = ms => naechstesBild(uhr += ms), karte = $("flat").getContext("2d", { willReadFrequently: true });
    visit(1); if (P.fly) land(); lastQuality = 0; const q = quality; let n = 0; while (quality === q && n++ < 60) bild(60); aus.wechsel = quality < q; aus.qualitaet = farben();
    modal("prefs"); onresize(); bild(17); aus.gedreht = farben(); $("mode").value = "eco"; $("mode").onchange(); bild(17); aus.sparmodus = farben();
    $("mode").value = "cpu"; $("mode").onchange(); bild(17); aus.karte = farben(karte); modal(); $("mode").value = "auto"; $("mode").onchange(); bild(17); renderer.render = stumm; return aus;
  };
  const [leer, voll] = await Promise.all([alt.page.evaluate(flaeche), neu.page.evaluate(flaeche)]);
  assert.ok(leer.wechsel && [leer.qualitaet, leer.gedreht, leer.sparmodus, leer.karte].every(n => n === 1), "Messung findet die leeren Bilder der R10 nicht: " + JSON.stringify(leer));
  assert.ok(voll.wechsel && [voll.qualitaet, voll.gedreht, voll.sparmodus, voll.karte].every(n => n > 60), "Leeres Bild: " + JSON.stringify(voll));
  console.log(`Kein leeres Bild: beim Qualitätswechsel ${voll.qualitaet} Farben statt ${leer.qualitaet}, hinter dem offenen Dialog ${voll.gedreht} statt ${leer.gedreht}`);

  const p = neu.page;
  const sprung = await p.evaluate(() => {
    const bild = ms => naechstesBild(uhr += ms), ab = () => hypot(camera.position.x - P.x, camera.position.y - P.y - bob, camera.position.z - P.z);
    visit(0); keys.add("KeyW"); for (let i = 0; i < 9; i++) bild(7); const unterwegs = ab(); keys.clear();
    visit(1); bild(3); const nachWechsel = ab();
    const y = camera.rotation.y; P.yaw += .1; bild(1); const ziehen = y - camera.rotation.y;
    // Drehen über den Nullpunkt des Winkels: kein Bild darf herumwirbeln.
    visit(0); P.yaw = 3.1; let wirbel = 0, w = camera.rotation.y; keys.add("ArrowRight"); bild(8); w = camera.rotation.y;
    for (let i = 0; i < 60; i++) { if (i === 5) P.yaw -= 2 * PI; bild(8); let d = camera.rotation.y - w; d -= 2 * PI * Math.round(d / (2 * PI)); wirbel = max(wirbel, abs(d)); w = camera.rotation.y; } keys.clear();
    visit(0); $("mode").value = "eco"; $("mode").onchange(); keys.add("KeyW"); let eco = 0; for (let i = 0; i < 20; i++) { bild(7); eco = max(eco, i && ab()); } keys.clear();
    for (let i = 0; i < 30; i++) bild(17); const n = drawCount; for (let i = 0; i < 60; i++) bild(17); const ruhe = drawCount - n; $("mode").value = "auto"; $("mode").onchange();
    return { unterwegs, nachWechsel, ziehen, wirbel, eco, ruhe };
  });
  assert.ok(sprung.unterwegs > .001 && sprung.unterwegs <= .4 + 1e-6, "Zwischenbild fehlt: " + sprung.unterwegs);
  assert.ok(sprung.nachWechsel < 1e-9 && Math.abs(sprung.ziehen - .1) < 1e-9, "Ortswechsel oder Ziehen verzögert: " + JSON.stringify(sprung));
  assert.ok(sprung.wirbel < .05 && sprung.eco < 1e-9 && sprung.ruhe === 0, "Drehung oder Sparmodus: " + JSON.stringify(sprung));
  // «Bewegung reduzieren» im System: Die Kamera wippt beim Gehen nicht, der Weg bleibt derselbe. Übrig bleibt höchstens das Gelände eines Schritts.
  const wippen = () => { visit(1); if (P.fly) land(); dist = acc = last = 0; keys.add("KeyW"); let m = 0, stufe = 0; for (let i = 0; i < 60; i++) { const y = P.y; naechstesBild(uhr += 1000 / 60); m = max(m, abs(camera.position.y - P.y)); stufe = max(stufe, abs(P.y - y)); } keys.clear(); return { m, stufe, x: P.x, z: P.z }; };
  const mit = await p.evaluate(wippen); await p.emulateMedia({ reducedMotion: "reduce" });
  // Die App erfährt den Wechsel über ein Ereignis, das der Browser erst mit dem nächsten Bild schickt.
  for (let i = 0; !await p.evaluate("calm"); i++) { assert.ok(i < 100, "Vorgabe des Systems kommt nicht an"); await p.waitForTimeout(100); }
  const ohne = await p.evaluate(wippen);
  // Die eigene Wahl in den Einstellungen geht der Vorgabe des Systems vor.
  await p.evaluate("$('calm').checked=false;$('calm').onchange()"); const gewollt = await p.evaluate(wippen); assert.ok(gewollt.m > .015, "Eigene Wahl wirkt nicht: " + gewollt.m); await p.emulateMedia({ reducedMotion: "no-preference" });
  assert.ok(mit.m > .015 && ohne.stufe < .003 && ohne.m <= ohne.stufe + 1e-9, "Wippen: " + JSON.stringify({ mit, ohne })); assert.deepEqual([ohne.x, ohne.z], [mit.x, mit.z]);
  console.log("Zwischenbilder: Ortswechsel und Ziehen sofort, Drehung stetig, Sparmodus ruht, kein Wippen bei reduzierter Bewegung");

  const g = await p.evaluate(() => {
    const knopf = i => { pad.buttons[i] = { pressed: true, value: 1 }; bild(); pad.buttons[i] = { pressed: false, value: 0 }; bild(); }, bild = (n = 1) => { for (let i = 0; i < n; i++) naechstesBild(uhr += 17); };
    const pad = { connected: true, mapping: "standard", axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }, aus = {};
    let abfragen = 0; navigator.getGamepads = () => (abfragen++, [null, pad]); document.hasFocus = () => true;
    visit(1); if (P.fly) land(); bild(5); aus.ohneAnmeldung = abfragen;
    const e = new Event("gamepadconnected"); e.gamepad = pad; window.dispatchEvent(e);
    // Der Druck, mit dem der Browser das Gerät erst meldet, darf nichts auslösen.
    pad.buttons[0] = { pressed: true, value: 1 }; bild(3); aus.geweckt = P.fly; pad.buttons[0] = { pressed: false, value: 0 }; bild();
    let x = P.x, z = P.z; pad.axes = [.1, -.1, .05, 0]; bild(30); aus.totzone = hypot(P.x - x, P.z - z);
    pad.axes = [0, -1, 0, 0]; bild(60); aus.gehen = hypot(P.x - x, P.z - z); x = P.x; z = P.z; pad.buttons[5] = { pressed: true, value: 1 }; bild(30); aus.schnell = hypot(P.x - x, P.z - z); pad.buttons[5] = { pressed: false, value: 0 };
    pad.axes = [0, 0, 1, 0]; const yaw = P.yaw; bild(30); aus.blick = P.yaw - yaw; pad.axes = [0, 0, 0, 0]; bild();
    aus.sauber = keys.size === 0 && !pads.move.x && !pads.move.z && !pads.look.x;
    knopf(0); aus.flug = P.fly; const y = P.y; pad.buttons[7] = { pressed: false, value: 1 }; bild(30); pad.buttons[7].value = 0; aus.steigt = P.y - y;
    knopf(2); aus.abend = day; knopf(2);
    knopf(9); aus.menu = !$("shade").hidden && !$("prefs").hidden; knopf(13); aus.fokus = document.activeElement.id; knopf(15); aus.wahl = $("mode").value; knopf(14); knopf(13); const s = +$("sense").value; knopf(15); aus.regler = +$("sense").value > s; knopf(14); knopf(1); aus.zu = $("shade").hidden;
    knopf(3); aus.orte = !$("dest").hidden && !$("shade").hidden; knopf(1);
    begin(false); bild(5); knopf(0); aus.pause = tour.paused; const t = tour.time; bild(5); aus.steht = tour.time === t; knopf(1); aus.ende = tour === null;
    visit(1); if (P.fly) land(); pad.axes = [0, -1]; bild(5); aus.zahlen = [P.x, P.yaw, P.pitch].every(Number.isFinite); pad.axes = [0, 0, 0, 0]; bild();
    pad.connected = false; x = P.x; pad.axes = [1, 0, 0, 0]; bild(10); aus.getrennt = P.x - x; return aus;
  });
  assert.equal(g.ohneAnmeldung, 0, "Gamepad wird ohne Gerät abgefragt"); assert.equal(g.totzone, 0); assert.ok(g.gehen > 1 && g.schnell > g.gehen * .8 && g.blick > .5 && g.steigt > 5, JSON.stringify(g));
  assert.ok(!g.geweckt && g.zahlen, "Weckdruck löst etwas aus oder Achsen fehlen: " + JSON.stringify(g));
  assert.ok(g.sauber && g.flug && g.abend === 1 && g.menu && g.fokus === "mode" && g.wahl === "eco" && g.regler && g.zu && g.orte && g.pause && g.steht && g.ende && g.getrennt === 0, JSON.stringify(g));
  console.log(`Gamepad: ${g.gehen.toFixed(2)} m in 1 s, schneller mit RB, Blick, Höhe, Menü und Tour bedienbar`);

  // Echte Tastendrücke. Zuerst die gewohnte Belegung, dann nur Pfeiltasten.
  const druck = async (taste, bilder = 30) => { await p.keyboard.down(taste); const r = await p.evaluate(n => { const a = { ...P }, t = tour; for (let i = 0; i < n; i++) naechstesBild(uhr += 17); return { weg: hypot(P.x - a.x, P.z - a.z), yaw: P.yaw - a.yaw, pitch: P.pitch - a.pitch, y: P.y - a.y, tour: !!tour }; }, bilder); await p.keyboard.up(taste); return r; };
  await p.evaluate("visit(1);if(P.fly)land()");
  assert.ok((await druck("w")).weg > .5 && (await druck("ArrowUp")).pitch > .1, "gewohnte Tasten gehen nicht mehr");
  await p.evaluate("$('tasten').value='pfeile';$('tasten').onchange();visit(1);if(P.fly)land()");
  const vorn = await druck("ArrowUp"), dreh = await druck("ArrowRight"), w = await druck("w"), stand = await p.evaluate("[P.fly,day,$('shade').hidden]");
  for (const t of ["f", "l", "m", "r"]) await druck(t, 1);
  assert.ok(vorn.weg > .5 && vorn.pitch === 0 && dreh.yaw > .1 && w.weg === 0, JSON.stringify({ vorn, dreh, w }));
  assert.deepEqual(await p.evaluate("[P.fly,day,$('shade').hidden]"), stand, "Ein Buchstabe wirkt noch");
  await p.evaluate("if(!P.fly)land()"); assert.ok((await druck("PageUp")).y > 3 && (await druck("PageDown")).y < -3, "Höhe im Flug");
  await p.evaluate("begin(false)"); assert.ok((await druck("x", 2)).tour, "Buchstabe beendet die Tour"); await p.keyboard.press("Space"); assert.ok(await p.evaluate("tour.paused")); assert.ok(!(await druck("ArrowUp", 2)).tour);
  // Ctrl statt Umschalt erwischt: Die Taste darf nicht hängen bleiben.
  await p.evaluate("visit(1);if(P.fly)land()"); await p.keyboard.down("ArrowUp"); await p.keyboard.down("Control"); await p.keyboard.up("ArrowUp"); await p.keyboard.up("Control");
  assert.equal(await p.evaluate("keys.size"), 0, "Taste hängt");
  // Wiederholt die gehaltene Taste, während Ctrl gedrückt ist, darf auch die nicht übersetzte Taste nicht bleiben.
  await p.keyboard.down("ArrowUp"); await p.keyboard.down("Control"); await p.keyboard.down("ArrowUp"); await p.keyboard.up("Control"); await p.keyboard.up("ArrowUp");
  assert.deepEqual(await p.evaluate("[...keys]"), [], "Taste hängt nach Ctrl");
  // Ausserhalb des Fensters losgelassen: Die Seite sieht nur «blur». Danach gilt wieder die gewohnte Belegung, W und Pfeil bleiben getrennt.
  const wahl = w => p.evaluate(x => { $("tasten").value = x; $("tasten").onchange(); }, w), taste = (typ, code) => p.evaluate(([t, c]) => { document.body.dispatchEvent(new KeyboardEvent(t, { code: c, key: c, bubbles: true, cancelable: true })); return [...keys]; }, [typ, code]);
  assert.deepEqual(await taste("keydown", "ArrowUp"), ["KeyW"]); await p.evaluate("window.dispatchEvent(new Event('blur'))"); await wahl("alle");
  await taste("keydown", "KeyW"); assert.deepEqual(await taste("keydown", "ArrowUp"), ["KeyW", "ArrowUp"]); assert.deepEqual(await taste("keyup", "ArrowUp"), ["KeyW"], "Taste hängt nach dem Wechsel der Belegung"); assert.deepEqual(await taste("keyup", "KeyW"), []); await wahl("pfeile");
  await p.evaluate("$('mode').value='cpu';$('mode').onchange()"); const karte = [await p.evaluate("P.x"), (await druck("ArrowRight")).weg, await p.evaluate("P.x"), (await druck("ArrowLeft")).weg];
  assert.ok(karte[1] > 10 && karte[2] > karte[0] && karte[3] > 10, "Karte lässt sich nicht seitlich schieben: " + karte); await p.evaluate("$('mode').value='auto';$('mode').onchange()"); await p.evaluate("$('tasten').value='alle';$('tasten').onchange()");
  // Geht das Loslassen verloren oder wechselt die Belegung dazwischen, darf danach keine Taste hängen.
  const haenger = await p.evaluate(() => {
    const taste = (art, code, ctrlKey = false) => document.body.dispatchEvent(new KeyboardEvent(art, { code, ctrlKey, bubbles: true, cancelable: true }));
    const ab = c => taste("keydown", c), auf = c => taste("keyup", c), weg = () => window.dispatchEvent(new Event("blur"));
    const stelle = (id, wert) => { $(id).value = wert; $(id).onchange(); }, aus = {}, frisch = () => { stelle("mode", "auto"); stelle("tasten", "pfeile"); visit(1); if (P.fly) land(); };
    const ende = name => { aus[name] = [...keys]; keys.clear(); };
    frisch(); ab("ArrowUp"); weg(); stelle("tasten", "alle"); ab("ArrowUp"); auf("ArrowUp"); const neigung = P.pitch; for (let i = 0; i < 30; i++) tick(1 / 60); aus.kippt = P.pitch - neigung; ende("fokusverlust");
    frisch(); ab("ArrowUp"); stelle("tasten", "alle"); ab("ArrowUp"); auf("ArrowUp"); ende("wechselBeimHalten");
    frisch(); stelle("mode", "cpu"); ab("ArrowLeft"); weg(); stelle("mode", "auto"); ab("ArrowLeft"); auf("ArrowLeft"); ende("karteDann3D");
    frisch(); begin(false); ab("ArrowUp"); aus.geht = keys.has("KeyW") && !tour; auf("ArrowUp"); ende("tourende");
    // Zufällige Folgen aus Drücken, Loslassen, Fokusverlust, Belegung, Ansicht und Gamepad. Wer alles loslässt, hält nichts mehr.
    let z = 1, faelle = 0; const w = n => (z = z * 48271 % 2147483647) % n, codes = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", "KeyW", "KeyE", "ShiftLeft"], unten = new Set(), folge = [];
    frisch(); aus.zufall = [];
    for (let i = 0; i < 4000 && !aus.zufall.length; i++) {
      const c = codes[w(codes.length)], was = w(40); let tat;
      if (was < 18) { const strg = w(6) === 0; tat = "ab " + c + (strg ? "+Strg" : ""); taste("keydown", c, strg); unten.add(c); }
      else if (was < 32) { tat = "auf " + c; auf(c); unten.delete(c); }
      else if (was < 34) { tat = "blur"; weg(); unten.clear(); }
      else if (was < 36) { tat = "tasten"; stelle("tasten", $("tasten").value === "alle" ? "pfeile" : "alle"); }
      else if (was < 37) { tat = "ansicht"; stelle("mode", flat ? "auto" : "cpu"); }
      else { tat = "gamepad"; pad = { buttons: Array.from({ length: 17 }, (_, k) => ({ pressed: k > 4 && k < 8 && w(2) === 0, value: 0 })), axes: [0, 0, 0, 0] }; tick(1 / 60); pad = null; }
      folge.push(tat);
      if (w(12) === 0) { unten.forEach(auf); unten.clear(); faelle++; folge.push("alle auf"); if (keys.size) aus.zufall = [...keys, "nach", ...folge.slice(-12)]; }
    }
    aus.genug = faelle > 200 || aus.zufall.length > 0; frisch(); return aus;
  });
  assert.deepEqual(haenger, { kippt: 0, fokusverlust: [], wechselBeimHalten: [], karteDann3D: [], geht: true, tourende: [], zufall: [], genug: true }, "Taste hängt nach verlorenem Loslassen");
  await p.evaluate("$('tasten').value='alle';$('tasten').onchange()");
  console.log("Nur Pfeiltasten: gehen, drehen, Höhe, Karte schieben; Buchstaben ohne Wirkung, keine Taste hängt");

  const stau = await p.evaluate(() => {
    const gl = renderer.getContext(), echt = gl.clientWaitSync.bind(gl); visit(0); startTiming(); for (let i = 0; i < 5; i++) naechstesBild(uhr += 17);
    gl.clientWaitSync = () => gl.TIMEOUT_EXPIRED; startTiming(); for (let i = 0; i < 5; i++) naechstesBild(uhr += 17); const voll = captureStats(); gl.clientWaitSync = echt;
    startTiming(); for (let i = 0; i < 3; i++) naechstesBild(uhr += 17); capture.live = false; return { voll: voll.maxFramesPending, version: voll.version, delivery: voll.delivery, fehler: gl.getError() };
  });
  assert.deepEqual(stau, { voll: 4, version: "R10", delivery: "R11", fehler: 0 }); console.log("Gerätetest zählt wartende Bilder");
  assert.deepEqual(alt.fehler, []); assert.deepEqual(neu.fehler, []);
} finally { await alt.browser.close(); await neu.browser.close(); }
console.log("Zusatztest bestanden");
