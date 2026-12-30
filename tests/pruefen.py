"""Prüft das Repository: Prüfsummen, Rechteangaben, keine Interna, keine Netzaufrufe. Aufruf: python tests/pruefen.py [Ordner]"""
import base64
import hashlib
import re
import sys
from pathlib import Path

APP = "Aarau_Real_R7_1.html"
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
        if p.is_file() and not aus & set(teil.parts) and not (teil.parts[0] == "entwicklung" and p.name.startswith("Aarau_Real_")):
            yield p, teil.as_posix()


def summen(root):
    return "".join(f"{hashlib.sha256(p.read_bytes()).hexdigest()}  {n}\n" for p, n in dateien(root) if n != "SHA256SUMS.txt")


def richtlinie(html):
    """Fehler in der Content-Security-Policy: Netz offen, unsichere Ausnahme oder Prüfsumme passt nicht zum Inhalt."""
    m = re.search(r'http-equiv="Content-Security-Policy" content="([^"]*)"', html)
    if not m:
        return ["CSP fehlt"]
    regeln = {r.split()[0]: r.split()[1:] for r in m.group(1).split(";") if r.strip()}
    fehler = [] if regeln.get("default-src") == ["'none'"] and "'none'" in regeln.get("connect-src", ["'none'"]) else ["CSP lässt Netz zu"]
    if re.search(r"unsafe|https?:|\*", m.group(1)):
        fehler.append("CSP hat eine unsichere Ausnahme")
    for tag in ("script", "style"):
        soll = {"'sha256-%s'" % base64.b64encode(hashlib.sha256(x.encode("utf-8")).digest()).decode()
                for x in re.findall(rf"<{tag}>(.*?)</{tag}>", html, re.S)}
        if soll != set(regeln.get(tag + "-src", [])):
            fehler.append(f"CSP-Prüfsumme für {tag} passt nicht")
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
        if n != "tests/pruefen.py" and n != "tests/gegenprobe.py" and p.suffix not in {".gz", ".webp", ".jpg"}:
            # Lange Zeichenketten ohne Leerraum sind eingebettete Daten, dort wären Treffer Zufall.
            for t in INTERNA.finditer(re.sub(rb"[A-Za-z0-9+/=]{400,}", b"", b)):
                fehler.append(f"{n}: Interna oder Schlüssel: {t.group()[:40]!r}")
    quelle = root / "entwicklung" / "src"
    for p in [*quelle.glob("*.js"), *quelle.glob("*.html")]:
        if p.name != "three.min.js" and not p.name.endswith("-test.js"):
            for t in NETZ.finditer(p.read_text(encoding="utf-8")):
                fehler.append(f"{p.name}: Netz oder Speicher: {t.group()}")
    app = (root / APP).read_text(encoding="utf-8")
    for n, text in ((APP, app), ("index.html", (root / "index.html").read_text(encoding="utf-8"))):
        fehler += [f"{n}: {f}" for f in richtlinie(text)]
        if "R7.1" not in text:
            fehler.append(f"{n}: Fassung R7.1 fehlt")
    for was, muster, text in [
        ("swisstopo in der App", "© swisstopo", app), ("MIT-Text in der App", "Permission is hereby granted, free of charge", app),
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
