// Prüft die Bedienung der Auslieferung: Dialoge auf kleinen Bildschirmen mit breiter und grosser Schrift, eigene Tasten, Speichern und Zurücksetzen.
// AARAU_BELEGE=<Ordner> speichert Bilder. AARAU_TEIL=dialoge, tasten oder speicher fährt nur einen Teil.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";
const root = path.resolve(import.meta.dirname, ".."), out = process.env.AARAU_BELEGE, teil = process.env.AARAU_TEIL;
const { chromium } = createRequire(process.env.AARAU_MODULE || path.join(root, "tests/package.json"))("playwright");
const file = pathToFileURL(process.env.AARAU_DATEI || path.join(root, "Aarau_Real_R11.html")).href, WAHL = "aarau-real-bedienung";
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] }), fehler = [];
async function oeffne(vorab = "") {
  const c = await browser.newContext({ viewport: { width: 320, height: 568 }, hasTouch: true, offline: true }), p = await c.newPage(); p.setDefaultTimeout(120000);
  p.on("pageerror", e => fehler.push(String(e))); p.on("console", m => m.type() === "error" && fehler.push(m.text().slice(0, 300)));
  await p.addInitScript("window.requestAnimationFrame=f=>(window.naechstesBild=f,1);window.uhr=1e6;" + vorab);
  await p.goto(file); await bereit(p); return p;
}
const bereit = async p => { const ende = Date.now() + 90000; while (!await p.evaluate("typeof ready!=='undefined'&&ready").catch(() => false)) { assert.ok(Date.now() < ende, "nicht bereit: " + fehler); await p.waitForTimeout(200); }
  // Hier zählt die Bewegung, nicht das Bild. Mit Softwaregrafik wäre das Zeichnen der langsamste Teil.
  await p.evaluate("if(renderer)renderer.render=()=>{}"); };
const setze = (p, id, wert) => p.evaluate(([id, w]) => { const e = $(id); if (typeof w === "boolean") e.checked = w; else e.value = w; e.dispatchEvent(new Event("change")); }, [id, wert]);
// Stellt einen Befehl über sein Auswahlfeld auf eine Taste.
const lege = (p, i, code) => p.evaluate(([i, c]) => { const e = document.querySelectorAll("#belegung select")[i]; e.value = c; e.dispatchEvent(new Event("change")); }, [i, code]);
const stelle = p => p.evaluate("visit(1);if(P.fly)land();[P.x,P.z]");
// Drückt eine echte Taste, rechnet eine halbe Sekunde und lässt los. vor: Weg in Blickrichtung.
const druck = async (p, taste) => {
  await p.keyboard.down(taste);
  const r = await p.evaluate(() => { const a = { ...P }; for (let i = 0; i < 30; i++) naechstesBild(uhr += 17); return { vor: (P.x - a.x) * sin(a.yaw) - (P.z - a.z) * cos(a.yaw), weg: hypot(P.x - a.x, P.z - a.z) }; });
  await p.keyboard.up(taste); assert.deepEqual(await p.evaluate("[...keys]"), [], "Taste hängt: " + taste); return r;
};
const offen = p => p.evaluate("$('shade').hidden?null:$('dest').hidden?'prefs':'dest'");

async function dialoge() {
  const p = await oeffne(), neu = await p.evaluate("!!$('gross')"), funde = [];
  for (const [w, h] of [[320, 568], [390, 844], [568, 320], [768, 480]]) for (const gross of neu ? [false, true] : [false]) for (const schrift of ["normal", "breit"]) for (const seite of ["prefs", "stadt", "region"]) {
    await p.setViewportSize({ width: w, height: h });
    if (neu) { await setze(p, "gross", gross); await setze(p, "tasten", "eigene"); }
    const r = await p.evaluate(([seite, schrift, gross]) => {
      modal(seite === "prefs" ? "prefs" : "dest"); if (seite !== "prefs") switchArea(seite === "region");
      const m = document.querySelector(".modal"), alle = [...m.querySelectorAll("*")], q = m.getBoundingClientRect(), voll = getComputedStyle(m);
      // Monospace mit 1,6 px Sperrung ist breiter als die Systemschriften von Linux, Android und iOS.
      if (schrift === "breit") for (const e of alle) { e.style.letterSpacing = "1.6px"; e.style.fontFamily = "monospace"; }
      const name = e => e.id || e.tagName + " " + e.textContent.trim().slice(0, 20), sicht = alle.filter(e => !e.closest("svg") && e.getClientRects().length);
      const quer = sicht.filter(e => { const b = e.getBoundingClientRect(); return b.left < q.left - 1 || b.right > q.right + 1 || !e.matches("select,input,option,canvas") && e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1; }).map(name);
      const klein = gross ? sicht.filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 18).map(name) : [];
      const zu = () => { const b = $("close").getBoundingClientRect(); return b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight && $("close").contains(document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2)); };
      const oben = zu(); m.scrollTop = 1e6; const unten = zu(); m.scrollTop = 0;
      return { quer, klein, zu: oben && unten, rollt: m.scrollWidth > m.clientWidth, hoch: voll.overflowY };
    }, [seite, schrift, gross]);
    if (out && w < 400) { await p.screenshot({ path: path.join(out, `${seite}-${w}-${gross ? "gross" : "klein"}-${schrift}.png`) }); if (seite === "prefs" && neu) { await p.evaluate("$('tasten').scrollIntoView()"); await p.screenshot({ path: path.join(out, `tasten-${w}-${gross ? "gross" : "klein"}-${schrift}.png`) }); } }
    await p.evaluate("for(const e of document.querySelectorAll('.modal *'))e.style.letterSpacing=e.style.fontFamily='';modal()");
    if (r.quer.length || r.klein.length || !r.zu || r.rollt) funde.push(`${seite} ${w}x${h} ${gross ? "gross" : "klein"} ${schrift}: ${JSON.stringify(r)}`);
  }
  assert.deepEqual(funde, [], "Dialog läuft hinaus oder Schrift zu klein");
  assert.ok(neu, "Grosse Menüschrift fehlt");
  console.log("Dialoge: 48 Ansichten von 320 bis 768 px, normal, breit und gross. Nichts läuft hinaus, Schliessen bleibt antippbar"); await p.context().close();
}

const belegt = p => p.evaluate("[...document.querySelectorAll('#belegung select')].map(e=>e.value)");
async function tasten() {
  const p = await oeffne(), lager = () => p.evaluate(k => localStorage.getItem(k), WAHL), felder = () => belegt(p);
  assert.equal(await p.evaluate("$('tasten').options.length"), 3, "Eigene Tasten fehlen");
  assert.equal(await lager(), null, "Ohne Wahl wird schon gespeichert");
  const normal = await felder(); assert.equal(normal.length, 10); assert.equal(await p.evaluate("$('hilfe').textContent"), "WASD gehen · Pfeile blicken · Umschalt schneller · Q/E Höhe · F Modus · M Karte · L Licht · R Start · Esc schliessen");
  const gleich = [...new Set(await p.evaluate("[...document.querySelectorAll('#belegung option')].map(o=>o.value)"))]; assert.equal(gleich.length, 36);

  // W und S tauschen, Karte auf 7, Licht auf die Taste, die auf Schweizer Tastaturen Z heisst.
  await setze(p, "tasten", "eigene"); await lege(p, 0, "KeyS"); assert.deepEqual((await felder()).slice(0, 2), ["KeyS", "KeyW"], "Tasten nicht getauscht"); assert.match(await p.textContent("#gemerkt"), /Rückwärts.*auf W/);
  await lege(p, 7, "Digit7"); await lege(p, 8, "KeyY"); assert.equal(await p.evaluate("document.querySelectorAll('#belegung select')[8].selectedOptions[0].text"), "Z");
  assert.match(await p.evaluate("$('hilfe').textContent"), /^SAWD gehen .* 7 Karte · Z Licht/); assert.deepEqual(await p.evaluate("[$('places').title,$('sun').title,$('walk').title]"), ["Stadtplan · 7", "Licht wechseln · Z", "Zu Fuss · F"]);
  const wirkt = async wann => {
    await stelle(p); assert.ok((await druck(p, "KeyS")).vor > .5, wann + ": S geht nicht vorwärts"); await stelle(p); assert.ok((await druck(p, "KeyW")).vor < -.5, wann + ": W geht nicht rückwärts");
    assert.ok((await druck(p, "KeyX")).weg === 0, wann + ": freie Taste wirkt"); await p.keyboard.press("KeyM"); assert.equal(await offen(p), null, wann + ": alte Kartentaste wirkt noch");
    await p.keyboard.press("Digit7"); assert.equal(await offen(p), "dest", wann + ": 7 öffnet die Karte nicht"); await p.keyboard.press("Escape"); assert.equal(await offen(p), null, wann + ": Esc schliesst nicht");
    const tag = await p.evaluate("day"); await p.keyboard.press("KeyY"); assert.notEqual(await p.evaluate("day"), tag, wann + ": Licht"); await p.keyboard.press("KeyY");
  };
  await wirkt("sofort"); await setze(p, "gross", true); await p.reload(); await bereit(p);
  assert.deepEqual(await p.evaluate("[$('tasten').value,$('gross').checked,document.body.classList.contains('gross')]"), ["eigene", true, true], "Wahl nach dem Neuladen weg"); await wirkt("nach dem Neuladen");

  // Die Einstellungen bleiben mit der Tastatur allein erreichbar, auch wenn jeder Befehl auf einer Ziffer liegt.
  for (let i = 0; i < 10; i++) await lege(p, i, "Digit" + i);
  await p.evaluate("document.activeElement.blur()"); let n = 0; while (await p.evaluate("document.activeElement.id") !== "settings") { assert.ok(n++ < 12, "Einstellungen mit Tab nicht erreichbar"); await p.keyboard.press("Tab"); }
  await p.keyboard.press("Enter"); assert.equal(await offen(p), "prefs", "Einstellungen lassen sich nicht öffnen"); await p.keyboard.press("Escape"); assert.equal(await offen(p), null);
  await p.touchscreen.tap(...await p.evaluate("(b=>[b.x+b.width/2,b.y+b.height/2])($('settings').getBoundingClientRect())")); assert.equal(await offen(p), "prefs", "Antippen öffnet die Einstellungen nicht"); await p.evaluate("modal()");
  // Tour: Leertaste hält an, eine freie Taste stört nicht, eine belegte beendet.
  await p.evaluate("begin(false)"); await p.keyboard.press("Space"); assert.ok(await p.evaluate("tour.paused")); await p.keyboard.press("KeyF"); assert.ok(await p.evaluate("!!tour"), "Freie Taste beendet die Tour"); await p.keyboard.press("Digit0"); assert.ok(await p.evaluate("!tour"));
  // Touch und Gamepad hängen nicht an der Belegung.
  await stelle(p); const [x, y] = await p.evaluate("(b=>[b.x+b.width/2,b.y+b.height/2])($('move').getBoundingClientRect())"), cdp = await p.context().newCDPSession(p), finger = (type, ...o) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: o.map(([x, y]) => ({ x, y })) });
  await finger("touchStart", [x, y]); await finger("touchMove", [x, y - 26]); const zug = await p.evaluate("(()=>{const a={...P};for(let i=0;i<30;i++)naechstesBild(uhr+=17);return hypot(P.x-a.x,P.z-a.z)})()"); await finger("touchEnd"); assert.ok(zug > .5, "Steuerfeld geht nicht: " + zug);
  const g = await p.evaluate(() => {
    const pad = { connected: true, mapping: "standard", axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }, bild = (n = 1) => { for (let i = 0; i < n; i++) naechstesBild(uhr += 17); }, knopf = i => { pad.buttons[i] = { pressed: true, value: 1 }; bild(); pad.buttons[i] = { pressed: false, value: 0 }; bild(); }, aus = {};
    navigator.getGamepads = () => [pad]; document.hasFocus = () => true; const e = new Event("gamepadconnected"); e.gamepad = pad; window.dispatchEvent(e); bild(2);
    visit(1); if (P.fly) land(); const a = { ...P }; pad.axes = [0, -1, 0, 0]; bild(30); pad.axes = [0, 0, 0, 0]; bild(); aus.weg = hypot(P.x - a.x, P.z - a.z);
    knopf(7); knopf(9); aus.menu = !$("shade").hidden && !$("prefs").hidden;
    // Mit dem Steuerkreuz durch die Liste: von Ziffer 0 rückwärts über die Buchstaben. Nur das Ziel zählt.
    const feld = document.querySelector("#belegung select"); feld.focus(); for (let i = 0; i < 3; i++) knopf(14); aus.feld = feld.value; aus.rest = belegung.slice(1).join(); knopf(1); aus.zu = $("shade").hidden; pad.connected = false; bild(); return aus;
  });
  assert.ok(g.weg > .5 && g.menu && g.zu, "Gamepad: " + JSON.stringify(g)); assert.deepEqual([g.feld, g.rest], ["KeyX", "Digit1,Digit2,Digit3,Digit4,Digit5,Digit6,Digit7,Digit8,Digit9"]);

  // Zurücksetzen löscht auch das Gespeicherte.
  await p.evaluate("modal('prefs');$('zurueck').click()"); assert.deepEqual(await felder(), normal); assert.deepEqual([await lager(), await p.evaluate("[$('tasten').value,$('gross').checked,$('zurueck').hidden,document.activeElement.id].join()"), await offen(p)], [null, "alle,false,true,tasten", "prefs"]);
  await p.evaluate("modal()"); await stelle(p); assert.ok((await druck(p, "KeyW")).vor > .5, "W geht nach dem Zurücksetzen nicht vorwärts"); await p.reload(); await bereit(p); assert.deepEqual([await felder(), await p.evaluate("$('tasten').value")], [normal, "alle"]);

  // Blättern mit Pfeiltasten oder Gamepad streift vergebene Tasten. Am Ende darf nur mit der Zieltaste getauscht sein.
  await setze(p, "tasten", "eigene"); await p.evaluate(() => { const e = document.querySelector("#belegung select"); for (const c of ["KeyV", "KeyU", "KeyT", "KeyS", "KeyR", "KeyQ"]) { e.value = c; e.dispatchEvent(new Event("change")); } e.onblur(); });
  assert.deepEqual(await felder(), ["KeyQ", "KeyS", "KeyA", "KeyD", "KeyE", "KeyW", "KeyF", "KeyM", "KeyL", "KeyR"], "Zwischenschritte haben andere Tasten verschoben");
  // Einmal gewählt, bleibt der Wechsel zurück zu den Buchstaben und zu den Pfeilen möglich, ohne dass etwas hängt.
  await setze(p, "tasten", "alle"); await stelle(p); assert.ok((await druck(p, "KeyW")).vor > .5); await setze(p, "tasten", "pfeile"); await stelle(p); assert.ok((await druck(p, "ArrowUp")).vor > .5 && (await druck(p, "KeyQ")).weg === 0);
  await p.context().close();
  console.log("Tasten: getauscht, gespeichert, neu geladen, zurückgesetzt. Menü mit Tab, Antippen und Gamepad immer erreichbar");
}

async function speicher() {
  // Fremder oder beschädigter Inhalt darf keinen Befehl unerreichbar machen.
  const q = await oeffne(), normal = await belegt(q), gut = normal.map((c, i) => "Digit" + i), schlecht = ["", "x", "null", "[]", "{}", JSON.stringify({ tasten: "eigene", belegung: gut.slice(1) }), JSON.stringify({ tasten: "eigene", belegung: gut.map(() => "KeyA") }), JSON.stringify({ tasten: "eigene", belegung: [...gut.slice(1), "Escape"] }), JSON.stringify({ tasten: "eigene", belegung: [...gut.slice(1), 5] }), JSON.stringify({ tasten: "fremd", belegung: gut }), JSON.stringify({ tasten: "eigene", belegung: "Digit0123" })];
  // Beim Start läuft dieselbe Funktion. Das Neuladen selbst prüft der Teil «tasten», hier zählt nur, was sie annimmt.
  for (const s of [...schlecht, JSON.stringify({ tasten: "eigene", belegung: gut })]) { const r = await q.evaluate(([k, s]) => { localStorage.setItem(k, s); belegung = gewohnt(); $("tasten").value = "alle"; ladeBedienung(); return [$("tasten").value, belegung.join()]; }, [WAHL, s]); assert.deepEqual(r, !schlecht.includes(s) ? ["eigene", gut.join()] : ["alle", normal.join()], "Gespeichertes " + s); }
  await q.context().close();
  // Browser sperrt den Speicher: Die App startet, die Wahl gilt, der Hinweis ist ehrlich.
  const z = await oeffne("Object.defineProperty(window,'localStorage',{get(){throw new DOMException('gesperrt','SecurityError')}});");
  await setze(z, "tasten", "eigene"); await lege(z, 0, "KeyP"); assert.match(await z.textContent("#gemerkt"), /speichert hier nichts/); await stelle(z); assert.ok((await druck(z, "KeyP")).vor > .5); await z.context().close();
  console.log("Speicher: zwölf Inhalte geprüft, nur der vollständige gilt. Gesperrter Speicher schadet nicht");
}
try { for (const [name, f] of Object.entries({ dialoge, tasten, speicher })) if (!teil || teil === name) await f(); assert.deepEqual(fehler, []); } finally { await browser.close(); }
console.log("Bedienungstest bestanden");
