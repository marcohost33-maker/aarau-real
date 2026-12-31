// Rechnet die Formeln des Flusswassers nach, aus demselben Text, den die Grafik übersetzt: src/glanz.glsl und waterF aus src/river.glsl.
import { readFile } from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
const root = path.resolve(import.meta.dirname, ".."), src = path.join(root, "entwicklung/r21/src");
const glanz = await readFile(path.join(src, "glanz.glsl"), "utf8"), fluss = await readFile(path.join(src, "river.glsl"), "utf8");
// Nur Funktionen aus reinen Zahlen lassen sich so übersetzen. Alles andere bleibt bewusst liegen.
const js = (glanz + fluss).match(/^float \w+\((?:float \w+,?)+\)\{\n(?: .*\n)+\}/gm).map(f => f.replace(/^float (\w+)\(([^)]*)\)/, (_, n, a) => `function ${n}(${a.replaceAll("float ", "")})`).replace(/^ (?:const )?float /gm, " let ")).join("\n");
const { waterF, rauhF, glanzD, sonnenGlanz } = new Function(`const {pow,exp,sqrt,min,max}=Math;${js};return {waterF,rauhF,glanzD,sonnenGlanz}`)();
const VAR = [0, 1e-12, 1e-6, .0005, .002, .0045, .01, .03], KLEINSTE = .0005, stufen = n => Array.from({ length: n + 1 }, (_, i) => i / n);
for (const s2 of VAR) {
  let vor = Infinity;
  for (const c of stufen(1000)) {
    const f = rauhF(c, s2); assert.ok(f >= 0 && f <= 1, `Fresnel ${f} bei NoV ${c}, Varianz ${s2}`); assert.ok(f <= vor + 1e-12, `Fresnel fällt zum flachen Blick hin: NoV ${c}, Varianz ${s2}`); vor = f;
    if (!s2) assert.ok(Math.abs(f - waterF(c)) < 1e-12, "Glattes Wasser weicht von der genauen Formel ab");
  }
}
assert.ok(rauhF(0, .0045) < .85 && rauhF(0, .0045) > .5, "Raues Wasser spiegelt bei flachem Blick nicht weniger"); assert.ok(rauhF(-1e-7, .002) <= 1 && rauhF(1 + 1e-7, .002) >= 0, "Rundungsfehler am Rand");
for (const s2 of VAR.filter(v => v >= KLEINSTE)) {
  // Die Verteilung ist auf eins normiert: Was breiter wird, wird gleich viel schwächer. Integral von D·cos über die Halbkugel.
  let summe = 0; const n = 20000; for (let i = 0; i < n; i++) { const t = (i + .5) / n * Math.PI / 2; summe += glanzD(Math.cos(t), s2) * Math.cos(t) * Math.sin(t) * Math.PI / 2 / n * 2 * Math.PI; } assert.ok(Math.abs(summe - 1) < .002, `Verteilung nicht normiert: ${summe} bei ${s2}`);
  for (const nh of stufen(200)) for (const nv of stufen(20)) for (const vh of [-1e-7, 0, .5, 1, 1 + 1e-7]) { const d = glanzD(nh, s2), g = sonnenGlanz(nh, nv, vh, s2); assert.ok(d >= 0 && Number.isFinite(d), `Verteilung ${d}`); assert.ok(g >= 0 && g <= 4, `Glanz ${g} bei NoH ${nh}, NoV ${nv}`); }
}
// Die Rauheit im Glanz fällt nie unter den hier geprüften kleinsten Wert. Eine Auslieferung mit neuem Wasser trägt diesen Text, und «sparsam» behält sein Wasser.
const wasser = await readFile(path.join(root, "entwicklung/r21/wasser.py"), "utf8"), boden = [...wasser.matchAll(/dot\(H,sunRay\),rest(?:\+rippen)?\+(\.\d+)\)/g)].map(m => +m[1]); assert.ok(boden.length === 2 && Math.min(...boden) >= KLEINSTE, "Kleinste Varianz: " + boden);
// AARAU_HTML=<Datei>;<Datei> prüft Auslieferungen, die mit «ausliefern.py wasser» gebaut sind.
const eco = (await readFile(path.join(src, "eco.js"), "utf8")).match(/const simple=`[^`]*`/)[0];
for (const n of process.env.AARAU_HTML?.split(";") ?? []) { const h = await readFile(n, "utf8"); assert.ok(h.includes(glanz), n + " enthält ein anderes Wasser"); assert.ok(h.includes(eco), n + ": Wasser der Stufe «sparsam» verändert"); }
console.log("Wasserformeln: Fresnel zwischen 0 und 1 und steigend zum flachen Blick, Verteilung normiert und nie negativ, keine ungültigen Zahlen");
