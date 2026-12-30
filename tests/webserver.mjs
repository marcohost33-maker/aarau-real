// Gemeinsam für webtest.mjs und browsertest.mjs: ein Server, der sich wie GitHub Pages verhält, und der Fingerabdruck des Modells.
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
export const root = path.resolve(import.meta.dirname, ".."), BASIS = process.env.AARAU_BASIS || "/aarau-real/web/";
const WEB = process.env.AARAU_WEB || path.join(root, "web");
export const sha = b => createHash("sha256").update(b).digest("hex");
export const ablage = new Map();
for (const n of await readdir(WEB, { recursive: true })) if (/\.\w+$/.test(n)) ablage.set(n.split(path.sep).join("/"), await readFile(path.join(WEB, n)));
const art = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", png: "image/png", webmanifest: "application/manifest+json", bin: "application/octet-stream" };
// Verhält sich wie GitHub Pages: Unterordner, die Seite 600 s im Zwischenspeicher, ohne Content-Length.
// Blöcke sind ausnahmsweise no-store: Sonst würde der HTTP-Zwischenspeicher verdecken, dass im Lager etwas fehlt.
export async function server() {
  const s = { dateien: new Map(ablage), eingriff: null, anfragen: [], zeit: 0 };
  const h = createServer(async (q, a) => {
    const n = q.url.split("?")[0].replace(BASIS, "") || "index.html"; s.anfragen.push(n); const e = s.eingriff?.(n);
    if (e === "weg") return q.socket.destroy(); if (e === "haengt") return;
    let b = s.dateien.get(n); if (!b || typeof e === "number") { a.writeHead(typeof e === "number" ? e : 404, { "content-type": "text/plain" }); return a.end("Fehler"); }
    if (e === "kaputt") { b = Buffer.from(b); b[b.length >> 1] ^= 1; }
    a.writeHead(200, { "content-type": art[n.split(".").pop()], "cache-control": n.startsWith("daten/") ? "no-store" : "max-age=600" });
    if (e === "halb") { s.halbe++; a.write(b.subarray(0, 300000)); return setTimeout(() => q.socket.destroy(), 300); }
    for (let i = 0; i < b.length; i += 262144) { a.write(b.subarray(i, i + 262144)); if (s.zeit) await new Promise(r => setTimeout(r, s.zeit)); } a.end();
  });
  await new Promise(r => h.listen(0, "127.0.0.1", r)); s.url = `http://127.0.0.1:${h.address().port}${BASIS}`; s.zu = () => { h.closeAllConnections(); h.close(); }; return s;
}
// Fingerabdruck von Gelände, Boden, Gebäuden, Kronen, Bildern und 20 000 Bodenhöhen.
export const abdruck = async () => {
  const f = async b => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", b)), x => x.toString(16).padStart(2, "0")).join("").slice(0, 16), h = new Float64Array(20000);
  for (let i = 0; i < h.length; i++) h[i] = ground(minX + 9 + i * 7919 % 16140, minZ + 9 + i * 104729 % 11080);
  const bild = b => { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(b, 0, 0, 256, 256); return x.getImageData(0, 0, 256, 256).data; };
  return { gelaende: await f(heights), boden: await f(landMask), stadt: await f(surface), haeuser: await f(pack3), kronen: await f(crowns), hoehen: await f(h), luftbild: await f(bild(air)), region: await f(bild(horizon)), zu: BLOCKFREI() };
  function BLOCKFREI() { return typeof geladen === "undefined" ? 0 : geladen.size; }
};
