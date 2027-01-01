"""Prüft das Repository: Prüfsummen, Rechteangaben, keine Interna, keine Netzaufrufe. Aufruf: python tests/pruefen.py [Ordner]"""
import base64
import hashlib
import json
import re
import sys
from pathlib import Path

APP = "Aarau_Real_R21_3.html"
WEB = "web/index.html"
PROFILE = "Aarau_Real_R10_Brueckenprofile.html"
FASSUNG = "R21.3"
GROESSE = 50 * 1024 * 1024
INTERNA = re.compile(rb"drive\.google|docs\.google|[A-Za-z]:\\+Users\\|/home/[a-z]|/Users/[a-z]|"
                     rb"gh[pousr]_[A-Za-z0-9]{30}|github_pat_|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY|"
                     rb"[A-Za-z0-9._%+-]+@(?!users\.noreply\.github\.com)[A-Za-z0-9-]+\.(?:com|ch|net|org|de)\b")
NETZ = re.compile(r"\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts|getUserMedia|geolocation|"
                  r"localStorage|sessionStorage|indexedDB|document\.cookie|<script[^>]+src=|<link[^>]+href=|<iframe")


def dateien(root):
    aus = {".git", "node_modules", "__pycache__", "belege"}
    # Nach Text sortiert: Als Pfad verglichen, zählt Gross- und Kleinschreibung unter Windows nicht und unter Linux schon.
    for p in sorted(root.rglob("*"), key=lambda p: p.relative_to(root).as_posix()):
        teil = p.relative_to(root)
        if p.is_file() and not aus & set(teil.parts) and not (teil.parts[0] == "entwicklung" and (p.name.startswith("Aarau_Real_") or teil.parts[1] == "web" or teil.parts[1:3] == ("r21", "web"))):
            yield p, teil.as_posix()


def summen(root):
    return "".join(f"{hashlib.sha256(p.read_bytes()).hexdigest()}  {n}\n" for p, n in dateien(root) if n != "SHA256SUMS.txt")


def richtlinie(html, web=False):
    """Fehler in der Content-Security-Policy: Netz offen, unsichere Ausnahme oder Prüfsumme passt nicht zum Inhalt.

    Die Web-Ausgabe darf nur vom eigenen Server laden, alle anderen Seiten von nirgends.
    """
    m = re.search(r'http-equiv="Content-Security-Policy" content="([^"]*)"', html)
    if not m:
        return ["CSP fehlt"]
    regeln = {r.split()[0]: r.split()[1:] for r in m.group(1).split(";") if r.strip()}
    netz = ["'self'"] if web else ["'none'"]
    zu = all(regeln.get(r, ["'none'"]) == netz for r in ("connect-src", "manifest-src", "worker-src"))
    fehler = [] if regeln.get("default-src") == ["'none'"] and zu else ["CSP lässt Netz zu"]
    # Alles, was nicht hier steht, muss gesperrt sein. base-uri und form-action fallen nicht auf default-src zurück.
    rest = {r: w for r, w in regeln.items() if r not in ("default-src", "connect-src", "manifest-src", "worker-src", "script-src", "style-src")}
    bilder = set(rest.pop("img-src", []))
    if not bilder <= {"'self'", "data:", "blob:"} or not {"base-uri", "form-action"} <= set(rest) or any(w != ["'none'"] for w in rest.values()):
        fehler.append("CSP hat eine unsichere Ausnahme")
    for tag in ("script", "style"):
        soll = {"'sha256-%s'" % base64.b64encode(hashlib.sha256(x.encode("utf-8")).digest()).decode()
                for x in re.findall(rf"<{tag}>(.*?)</{tag}>", html, re.S)}
        if soll != set(regeln.get(tag + "-src", [])):
            fehler.append(f"CSP-Prüfsumme für {tag} passt nicht")
    # Stilangaben direkt am Element sperrt die Richtlinie. Der Nachbau aus einer neuen Lieferung brachte sie schon einmal zurück.
    if re.search(r"<[a-z][^<>]*\sstyle\s*=", re.sub(r"<script.*?</script>", "", html, flags=re.S), re.I):
        fehler.append("Stil direkt am Element, die CSP sperrt ihn")
    return fehler


def bloecke(root):
    """Datenblöcke der Web-Ausgabe: Grösse, SHA-256 und Name wie in der Seite angegeben, Inhalt gleich wie in entwicklung/ oder entwicklung/r21/."""
    m = re.search(r"const BLOECKE=(\[\[.*?\]\]),", (root / WEB).read_text(encoding="utf-8"))
    liste = json.loads(m.group(1)) if m else []
    ort = root / "web" / "daten"
    quelle = {hashlib.sha256(p.read_bytes()).hexdigest() for e in ("*.gz", "*.webp", "r21/*.gz", "r21/passage/*.gz", "r21/fern/*") for p in (root / "entwicklung").glob(e)}
    fehler = [] if len(liste) == 13 and {b[1] for b in liste} == {p.name for p in ort.iterdir()} else ["Liste der Datenblöcke passt nicht zum Ordner"]
    for _, name, groesse, summe in liste:
        b = (ort / name).read_bytes() if (ort / name).is_file() else None
        if b is not None and (len(b) != groesse or hashlib.sha256(b).hexdigest() != summe or summe[:12] not in name or summe not in quelle):
            fehler.append(f"Datenblock {name} passt nicht")
    return fehler


def pruefe(root):
    fehler = []
    soll = root / "SHA256SUMS.txt"
    if not soll.is_file() or soll.read_text(encoding="utf-8") != summen(root):
        fehler.append("SHA256SUMS.txt passt nicht zu den Dateien")
    for p, n in dateien(root):
        b = p.read_bytes()
        if len(b) > GROESSE:
            fehler.append(f"{n}: grösser als 50 MB")
        if n != "tests/pruefen.py" and n != "tests/gegenprobe.py" and p.suffix not in {".gz", ".webp", ".jpg", ".png", ".bin"}:
            # Lange Zeichenketten ohne Leerraum sind eingebettete Daten, dort wären Treffer Zufall.
            for t in INTERNA.finditer(re.sub(rb"[A-Za-z0-9+/=]{400,}", b"", b)):
                fehler.append(f"{n}: Interna oder Schlüssel: {t.group()[:40]!r}")
    quelle = root / "entwicklung" / "src"
    neu = root / "entwicklung" / "r21" / "src"
    for p in [*quelle.glob("*.js"), *quelle.glob("*.html"), *neu.glob("*.js"), *neu.glob("*.html")]:
        if p.name != "three.min.js" and not p.name.endswith("-test.js"):
            text = p.read_text(encoding="utf-8")
            if p.name == "zusatz.js":
                # Einzige Ausnahme beim Speichern: Schrift und Tasten, wenn jemand sie ändert.
                text = re.sub(r"\blocalStorage\.(?:get|set|remove)Item\(WAHL\b", "", text)
            if p.parent == neu and p.name == "comfort.js":
                # In R21 dasselbe, nur mit Haken, dazu die Notiz über Abbrüche beim Start, die mit dem Tab verschwindet.
                text = re.sub(r"\blocalStorage\.(?:get|set|remove)Item\(configKey\b|\bsessionStorage\.(?:get|set|remove)Item\(startKey\b", "", text)
            for t in NETZ.finditer(text):
                fehler.append(f"{p.name}: Netz oder Speicher: {t.group()}")
    # Die Web-Ausgabe darf eigene Dateien holen und behalten, aber keine fremde Adresse kennen und sonst nichts speichern.
    for p in [*(quelle / "web").glob("*.js"), root / "web" / "sw.js", root / "web" / "manifest.webmanifest"]:
        # Einzige Ausnahme beim Speichern: die Notiz über Abbrüche, die mit dem Tab verschwindet.
        text = re.sub(r"\bsessionStorage\.(?:get|set|remove)Item\(NOTIZ\b", "", p.read_text(encoding="utf-8"))
        for t in re.finditer(r"https?:|[\"'`]//|" + NETZ.pattern.replace(r"\bfetch\s*\(|", ""), text):
            fehler.append(f"{p.relative_to(root).as_posix()}: fremde Adresse oder Speicher: {t.group()}")
    # WebKit zeigt sonst beim Neuladen zeitweise eine weisse Seite (WebKitBlobResource 1).
    for p in (quelle / "web" / "sw.js", root / "web" / "sw.js"):
        if re.search(r"\bBlob\b|\.blob\(", re.sub(r"//.*", "", p.read_text(encoding="utf-8"))):
            fehler.append(f"{p.relative_to(root).as_posix()}: antwortet mit einem Blob")
    fehler += bloecke(root)
    app = (root / APP).read_text(encoding="utf-8")
    web = (root / WEB).read_text(encoding="utf-8")
    fehler += [f"{PROFILE}: {f}" for f in richtlinie((root / PROFILE).read_text(encoding="utf-8"))]
    for n, text in ((APP, app), (WEB, web), ("index.html", (root / "index.html").read_text(encoding="utf-8"))):
        fehler += [f"{n}: {f}" for f in richtlinie(text, n == WEB)]
        # Der Dateiname im Link nennt die Fassung auch. Es zählt die Angabe, die man liest.
        if ("Fassung " if n == "index.html" else "Aarau Real ") + FASSUNG not in text:
            fehler.append(f"{n}: Fassung {FASSUNG} fehlt")
    for was, muster, text in [
        ("swisstopo in der App", "© swisstopo", app), ("MIT-Text in der App", "Permission is hereby granted, free of charge", app),
        ("Copernicus in der App", "produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018", app), ("Copernicus in der Web-Ausgabe", "produced using Copernicus WorldDEM-30", web),
        ("swisstopo in der Web-Ausgabe", "© swisstopo", web), ("MIT-Text in der Web-Ausgabe", "Permission is hereby granted, free of charge", web),
        ("swisstopo im README", "© swisstopo", (root / "README.md").read_text(encoding="utf-8")),
        ("Rechtevorbehalt", "Alle Rechte vorbehalten", (root / "LICENSE.md").read_text(encoding="utf-8")),
        ("Ausnahme für fremde Teile", "nicht** für fremde Bestandteile", (root / "LICENSE.md").read_text(encoding="utf-8")),
        ("Quellen", "data.geo.admin.ch", (root / "entwicklung/region/sources.json").read_text(encoding="utf-8")),
    ]:
        if muster not in text:
            fehler.append(f"{was} fehlt")
    for p in [*root.glob("*.md"), root / "index.html"]:
        for ziel in re.findall(r"(?:\]\(|(?:src|href)=\")(?!https?:|#|mailto:)([^)\"#]+)", p.read_text(encoding="utf-8")):
            if not (root / ziel).exists():
                fehler.append(f"{p.name}: Ziel fehlt: {ziel}")
    return fehler


if __name__ == "__main__":
    if sys.argv[1:] == ["--summen"]:
        ort = Path(__file__).resolve().parent.parent
        (ort / "SHA256SUMS.txt").write_text(summen(ort), encoding="utf-8", newline="\n")
        sys.exit()
    alle = pruefe(Path(sys.argv[1]) if sys.argv[1:] else Path(__file__).resolve().parent.parent)
    print("\n".join(alle) or "Repository in Ordnung")
    sys.exit(bool(alle))
