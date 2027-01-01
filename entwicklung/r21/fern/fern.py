"""Ferne um das Modell: Gelände, Farben und Ortschaften bis 200 km, aus freien Satellitendaten.

Die App braucht nur fern.gz und fern.webp. Dieses Skript zeigt, wie sie entstanden sind, und läuft nicht beim Bauen mit.
Aufruf: python fern.py <Arbeitsordner> [bild|netz]. Mit «bild» entsteht nur fern.webp neu, mit «netz» nur fern.gz. Es lädt rund 1,1 GB. Nötig: numpy scipy rasterio pyproj pydelatin pillow.

Höhen: Copernicus GLO-30. Farben: Sentinel-2, mittlerer Wert klarer Sommertage 2018 bis 2021. Ortschaften: ESA WorldCover 2021.
"""
import gzip
import json
import os
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image
from pydelatin import Delatin
from pyproj import Transformer
from scipy.ndimage import binary_dilation, gaussian_filter

HIER, ARBEIT = Path(__file__).resolve().parent, Path(sys.argv[1])
os.environ.update(AWS_NO_SIGN_REQUEST='YES', GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='1')
if os.environ.get('SSL_CERT_FILE'):
    os.environ['CURL_CA_BUNDLE'] = os.environ['SSL_CERT_FILE']
SZENEN = json.loads((HIER / 'szenen.json').read_text())
HOEHE = 'https://copernicus-dem-30m.s3.amazonaws.com/{0}/{0}.tif'
FARBE = '/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/'
DECKE = '/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N{}E{:03d}_Map.tif'
WGS = Transformer.from_crs(2056, 4326, always_xy=True)
# Dieselben Zahlen stehen in src/fern.js: Mitte und halbe Ausdehnung des Modells, Zahl der Richtungen und Ringe.
MX, MZ, HX, HZ, NA, NR = 1800., 450., 8080., 5550., 3600, 700
ERDE, NULL = 2 * 6371000 / (1 - .13), 400.


def rahmen(a):
    """Innen der Rand des Modells mit 1,5 % Überlappung, aussen 200 km, nach Norden 120 km."""
    s, c = np.sin(a), -np.cos(a)
    innen = np.minimum(HX / np.maximum(np.abs(s), 1e-9), HZ / np.maximum(np.abs(c), 1e-9)) * .985
    return innen, 120e3 + 80e3 * np.clip((c + .55) / .5, 0, 1)


def strahl(a, u):
    innen, aussen = rahmen(a)
    return innen ** (1 - u) * aussen ** u


def orte(na, nr, k=1):
    """Mitten der Zellen eines Rasters aus Richtung und Entfernung, k mal k Stichproben je Zelle."""
    for dj in (np.arange(k) + .5) / k - .5:
        for di in (np.arange(k) + .5) / k - .5:
            a = ((np.arange(na) + .5 + di) * 2 * np.pi / na)[None]
            u = ((np.arange(nr) + dj) / (nr - 1) if nr == NR else (np.arange(nr) + .5 + dj) / nr)[:, None]
            r = strahl(a, u)
            yield MX + np.sin(a) * r, MZ - np.cos(a) * r


def grad(x, z):
    return WGS.transform(2645200 + x, 1249900 - z)


# --- Höhen ---
kacheln = {}


def hole(yx):
    n = 'Copernicus_DSM_COG_10_N{:02d}_00_E{:03d}_00_DEM'.format(*yx)
    p = ARBEIT / (n + '.tif')
    if not p.exists():
        urllib.request.urlretrieve(HOEHE.format(n), str(p) + '.teil')
        os.replace(str(p) + '.teil', p)
    with rasterio.open(p) as d:
        return yx, d.read(1), d.transform


def hoehe(x, z):
    lo, la = grad(x, z)
    out = np.full(lo.shape, np.nan, np.float32)
    for (y, e), (h, t) in kacheln.items():
        m = (np.floor(la) == y) & (np.floor(lo) == e)
        if m.any():
            c, r = (lo[m] - t.c) / t.a - .5, (la[m] - t.f) / t.e - .5
            i, j = np.clip(np.floor(c).astype(int), 0, h.shape[1] - 2), np.clip(np.floor(r).astype(int), 0, h.shape[0] - 2)
            f, g = np.clip(c - i, 0, 1), np.clip(r - j, 0, 1)
            out[m] = (h[j, i] * (1 - f) + h[j, i + 1] * f) * (1 - g) + (h[j + 1, i] * (1 - f) + h[j + 1, i + 1] * f) * g
    assert not np.isnan(out).any(), 'Höhen fehlen'
    return out


# --- Was ist vom Modell aus zu sehen? Nur das braucht feine Dreiecke. ---
def sichtbar(x0, z0, y0, X, Z, h, modell, tol=.0006, nb=7200):
    d = np.hypot(X - x0, Z - z0)
    w = (h - y0 - d * d / ERDE) / d
    a = ((np.arctan2(X - x0, z0 - Z) % (2 * np.pi)) / (2 * np.pi) * nb).astype(int) % nb
    o = np.argsort(d.ravel())
    o = o[np.argsort(a.ravel()[o], kind='stable')]
    A, W = a.ravel()[o], w.ravel()[o]
    hoch = np.maximum.accumulate(W + A * 10.)
    vor, neu = np.r_[-1e9, hoch[:-1]], np.r_[True, A[1:] != A[:-1]]
    b, s = np.arange(nb) * 2 * np.pi / nb, np.arange(200, 14000, 20.)
    i, j = np.rint((x0 + np.sin(b)[:, None] * s + 6300) / 20).astype(int), np.rint((z0 - np.cos(b)[:, None] * s + 5120) / 20).astype(int)
    g = (i >= 0) & (j >= 0) & (i < modell.shape[1]) & (j < modell.shape[0])
    huegel = np.where(g, (modell[np.clip(j, 0, modell.shape[0] - 1), np.clip(i, 0, modell.shape[1] - 1)] - y0 - s * s / ERDE) / s, -9).max(1)
    out = np.zeros(d.size, bool)
    out[o[(neu | (W + A * 10. >= vor - tol)) & (W >= huegel[A] - tol)]] = True
    return out.reshape(d.shape)


def netz(h, X, Z, R, modell):
    boden = np.zeros(h.shape, bool)
    tief = boden.copy()
    for hoch in (1.7, 60, 200):
        for x0 in (-5000, -1500, 800, 3500, 7000, 9000):
            for z0 in (-4500, -2000, 600, 3000, 5500):
                v = sichtbar(x0, z0, modell[int((z0 + 5120) / 20), int((x0 + 6300) / 20)] + hoch, X, Z, h, modell)
                tief |= v
                if hoch < 200:
                    boden |= v
    weich = lambda m: np.clip(1.6 * gaussian_filter(binary_dilation(m, iterations=2).astype(np.float32), 2, mode=('nearest', 'wrap')), 0, 1)
    glatt = lambda s: gaussian_filter(h, s, mode=('nearest', 'wrap'))
    g, t = weich(boden), weich(tief)
    h = h * g + (1 - g) * (glatt((1.5, 4)) * t + (1 - t) * glatt((4, 10)))
    w = (h - NULL - R * R / ERDE) / R * 1000                                   # Tausendstel, also überall derselbe Winkelfehler
    w, h = (np.concatenate([q, q[:, :4]], 1).astype(np.float32) for q in (w, h))  # Die Naht im Norden überlappt
    d = Delatin(w[::-1].copy(), max_error=1.4)                                  # Delatin zählt die Zeilen von unten
    i, j = d.vertices[:, 0].astype(int), d.vertices[:, 1].astype(int)
    assert np.abs(w[j, i] - d.vertices[:, 2]).max() < 1e-3
    return i, j, h[j, i], d.triangles


# --- Farben ---
def szene(a):
    k, n, b = a
    jahr, monat = n[10:14], str(int(n[14:16]))
    p = '%s%s/%s/%s/%s/%s.tif' % (FARBE, k, jahr, monat, n, b)
    with rasterio.open(p) as d:
        stufe = d.overviews(1).index(int((40 if k == '32/T/MT' else 160) / d.res[0]))
    with rasterio.open(p, overview_level=stufe) as d:
        return a, d.read(1), d.transform, d.crs.to_epsg()


def farben(bilder, x, z, tiefe=14):
    lo, la = grad(x, z)
    feld, zahl, netze = np.full((tiefe, 3) + x.shape, np.nan, np.float32), np.zeros(x.shape, int), {}
    for d in bilder.values():
        a, t, e = d['B04']
        if e not in netze:
            netze[e] = Transformer.from_crs(4326, e, always_xy=True).transform(lo, la)
        X, Y = netze[e]
        lage = lambda q, s: (((Y - s.f) / s.e).astype(int), ((X - s.c) / s.a).astype(int))
        r, c = lage(a, t)
        m = (X >= t.c) & (Y <= t.f) & (r < a.shape[0]) & (c < a.shape[1])
        s, ts, _ = d['SCL']
        rs, cs = lage(s, ts)
        m[m] = np.isin(s[np.minimum(rs[m], s.shape[0] - 1), np.minimum(cs[m], s.shape[1] - 1)], (2, 4, 5, 6, 7, 11)) & (a[r[m], c[m]] > 0)
        m &= zahl < tiefe
        i = np.nonzero(m)
        for q, b in enumerate(('B04', 'B03', 'B02')):
            feld[(zahl[i], q) + i] = d[b][0][r[i], c[i]]
        zahl[i] += 1
    return np.nanmedian(feld, 0)


def main():
    with ThreadPoolExecutor(8) as p:
        for k, h, t in p.map(hole, [(y, x) for y in range(45, 49) for x in range(5, 11)]):
            kacheln[k] = (h, t)
    if 'bild' not in sys.argv:
        dreiecke()
    if 'netz' not in sys.argv:
        bild()


def dreiecke():
    h = np.max([hoehe(x, z) for x, z in orte(NA, NR, 3)], 0)
    (X, Z), = orte(NA, NR)
    R = np.hypot(X - MX, Z - MZ)
    gx, gz = np.meshgrid(np.arange(-6300, 9901, 20.), np.arange(-5120, 6021, 20.))
    modell = np.mean([hoehe(gx + a, gz + b) for a in (-5, 5) for b in (-5, 5)], 0)
    i, j, hv, tri = netz(h, X, Z, R, modell)
    print(len(i), 'Ecken', len(tri), 'Dreiecke')
    # Sechzehn Sektoren, damit die App nur zeichnet, was im Blick liegt. Ecken und Dreiecke so geordnet, dass benachbarte nah beieinander stehen.
    sektor = np.minimum(i[tri].min(1) * 16 // NA, 15)
    o = np.lexsort((i[tri].min(1), j[tri].min(1) // 8, sektor))
    tri = tri[o]
    neu = np.full(len(i), -1)
    _, erst = np.unique(tri.ravel(), return_index=True)
    folge = tri.ravel()[np.sort(erst)]
    neu[folge] = np.arange(len(folge))
    i, j, hv, tri = i[folge], j[folge], np.rint((hv[folge] - 350 + 300) * 10).astype(int), neu[tri]
    assert len(i) < 65536 and hv.min() >= 0 and hv.max() < 65536
    diff = lambda a: np.diff(a, prepend=0).astype('<u2').view('u1').reshape(-1, 2).T.tobytes()
    roh = np.array([len(i), len(tri)] + list(np.bincount(sektor, minlength=16)), '<u4').tobytes() + b''.join(map(diff, (i, j, hv, tri.ravel())))
    (HIER / 'fern.gz').write_bytes(gzip.compress(roh, 9, mtime=0))


def bild():
    # --- Bild: oben Farbe, unten Neigung nach Ost und Süd und Nutzung: 0 bis 0,6 Anteil überbauter Fläche, 1 See ---
    TA, TR = 2048, 512
    bilder = {}
    with ThreadPoolExecutor(32) as p:
        for (k, n, b), a, t, e in p.map(szene, [(k, n, b) for k, l in SZENEN.items() for n in l for b in ('B04', 'B03', 'B02', 'SCL')]):
            bilder.setdefault(n, {})[b] = (a, t, e)
    (x, z), = orte(TA, TR)
    fern = farben(bilder, x, z)
    gx, gz = np.meshgrid(np.arange(-6200, 9801, 40.), np.arange(-5000, 5901, 40.))
    nah = farben(bilder, gx, gz)
    hoch = np.mean([hoehe(a, b) for a, b in orte(TA, TR, 3)], 0).astype(float)
    r, a = np.hypot(x - MX, z - MZ), (np.arange(TA) + .5) * 2 * np.pi / TA
    # Steigung längs und quer zum Strahl, dann nach Ost und Süd gedreht. Am Rand nach Modellgrösse folgt der Ring dem Rechteck, darum über die Koordinaten.
    hu, ha = np.gradient(hoch, axis=0), (np.roll(hoch, -1, 1) - np.roll(hoch, 1, 1)) / 2
    xu, zu, xa, za = np.gradient(x, axis=0), np.gradient(z, axis=0), (np.roll(x, -1, 1) - np.roll(x, 1, 1)) / 2, (np.roll(z, -1, 1) - np.roll(z, 1, 1)) / 2
    det = xu * za - xa * zu
    sx, sz = (hu * za - ha * zu) / det, (ha * xu - hu * xa) / det
    N = np.stack([-sx, np.ones_like(sx), -sz]) / np.sqrt(1 + sx * sx + sz * sz)
    # Die Schattierung der Hänge ist in diesen Daten (Stufe L2A) schon herausgerechnet, eher zu stark: Wald auf der Schattenseite ist im Rohwert bis 30 % heller, gemessen an 260 000 Bildpunkten. Darum hier kein zweiter Ausgleich.
    # Auf das Luftbild des Modells abgleichen, damit am Übergang dieselben Farben stehen.
    ort = Image.open(HIER.parent.parent / 'region.webp').convert('RGB')
    s = ort.size[0] / 16160
    ziel = np.asarray(ort.resize(gx.shape[::-1], Image.BOX, box=(60 * s, 80 * s, 16060 * s + 40 * s, 11000 * s)), float).reshape(-1, 3) / 255
    kurve = lambda q: np.clip(np.nan_to_num(q) / 3000, 0, 4) ** (1 / 2.2)
    q = kurve(nah).reshape(3, -1).T
    # Mittelwert und Streuung je Farbe. Eine Ausgleichsrechnung dämpft Gegensätze, Seen und Äcker wurden dabei grau.
    mal = ziel.std(0) / q.std(0)
    print('Abgleich: Faktor', mal.round(3), 'Versatz', (ziel.mean(0) - q.mean(0) * mal).round(3))
    farbe = np.clip((kurve(fern) - q.mean(0)[:, None, None]) * mal[:, None, None] + ziel.mean(0)[:, None, None], 0, 1)
    orts, see = np.zeros((TR, TA)), np.zeros((TR, TA))
    decke = {}
    for y in (45, 48):
        for e in (3, 6, 9):
            with rasterio.open(DECKE.format(y, e), overview_level=1) as d:
                decke[y, e] = (d.read(1), d.transform)
    for a, b in orte(TA, TR, 3):
        lo, la = grad(a, b)
        for (y, e), (k, t) in decke.items():
            m = (la >= y) & (la < y + 3) & (lo >= e) & (lo < e + 3)
            w = k[np.clip(((la[m] - t.f) / t.e).astype(int), 0, k.shape[0] - 1), np.clip(((lo[m] - t.c) / t.a).astype(int), 0, k.shape[1] - 1)]
            orts[m] += (w == 50) / 9
            see[m] += (w == 80) / 9
    unten = np.stack([N[0] * .5 + .5, N[2] * .5 + .5, np.where(see > .6, 1, orts * .6)])
    Image.fromarray((np.moveaxis(np.concatenate([farbe, unten], 1), 0, -1) * 255 + .5).astype('uint8')).save(HIER / 'fern.webp', quality=82, method=6)
    print((HIER / 'fern.gz').stat().st_size, (HIER / 'fern.webp').stat().st_size)


if __name__ == '__main__':
    main()
