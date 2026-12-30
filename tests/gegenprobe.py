"""Baut Fehler in eine Kopie ein. Jeder muss genau die passende Meldung von pruefen.py auslösen."""
import shutil
import sys
import tempfile
from pathlib import Path

import pruefen

ROOT = Path(__file__).resolve().parent.parent


def an(datei, text):
    def tu(k):
        with (k / datei).open("a", encoding="utf-8", newline="\n") as f:
            f.write(text)
        return datei
    return tu


def ersetze(datei, alt, neu):
    def tu(k):
        t = (k / datei).read_text(encoding="utf-8")
        assert alt in t, (datei, alt)
        (k / datei).write_text(t.replace(alt, neu), encoding="utf-8", newline="\n")
        return datei
    return tu


FAELLE = [
    ("veränderte Datei", an("CHANGELOG.md", "x"), False, "SHA256SUMS"),
    ("fremde Datei", an("zusatz.txt", "x"), False, "SHA256SUMS"),
    ("Drive-Link", an("README.md", "https://drive." + "google.com/x"), True, "Interna"),
    ("private Mail", an("entwicklung/src/app.js", "// jemand" + "@example.com"), True, "Interna"),
    ("Pfad vom Rechner", an("entwicklung/README.md", "C:" + "\\Users\\x"), True, "Interna"),
    ("Netzaufruf", an("entwicklung/src/app.js", "fetch('/x')"), True, "Netz oder Speicher"),
    ("fremdes Skript", an("entwicklung/src/template.html", '<script src="x.js"></script>'), True, "Netz oder Speicher"),
    ("Quellenangabe fehlt in der App", ersetze(pruefen.APP, "© swisstopo", "©"), True, "swisstopo in der App"),
    ("Quellenangabe fehlt im README", ersetze("README.md", "© swisstopo", ""), True, "swisstopo im README"),
    ("MIT-Text entfernt", ersetze(pruefen.APP, "Permission is hereby granted, free of charge", ""), True, "MIT-Text"),
    ("Lizenz erfasst fremde Daten", ersetze("LICENSE.md", "nicht** für fremde Bestandteile", "auch** für alles"), True, "Ausnahme"),
    ("CSP öffnet das Netz", ersetze(pruefen.APP, "connect-src 'none'", "connect-src data:"), True, "CSP lässt Netz zu"),
    ("CSP erlaubt fremde Skripte", ersetze(pruefen.APP, "object-src 'none'", "object-src 'unsafe-inline'"), True, "unsichere Ausnahme"),
    ("Stil nach dem Bau geändert", ersetze("index.html", "margin:auto", "margin:0"), True, "CSP-Prüfsumme für style"),
    ("falsche Fassung", ersetze("index.html", "R8.1", "R8"), True, "Fassung R8.1"),
    ("toter Verweis", an("README.md", "\n[x](docs/fehlt.md)"), True, "Ziel fehlt"),
]
schlecht = [f"Original: {f}" for f in pruefen.pruefe(ROOT)]
with tempfile.TemporaryDirectory() as d:
    kopie = Path(d) / "r"
    shutil.copytree(ROOT, kopie, ignore=shutil.ignore_patterns(".git", "node_modules", "__pycache__", "belege"))
    for name, tu, neu_summieren, erwartet in FAELLE:
        datei = tu(kopie)
        if neu_summieren:
            (kopie / "SHA256SUMS.txt").write_text(pruefen.summen(kopie), encoding="utf-8", newline="\n")
        funde = pruefen.pruefe(kopie)
        # Wer die App ändert, verletzt zu Recht auch ihre CSP-Prüfsumme.
        gut = any(erwartet in f for f in funde) and all(erwartet in f or f.startswith(pruefen.APP + ": CSP-Prüf") for f in funde)
        print("gefunden   " if gut else "ÜBERSEHEN  ", name, "" if gut else funde)
        if not gut:
            schlecht.append(name)
        for n in (datei, "SHA256SUMS.txt"):
            (kopie / n).unlink()
            if (ROOT / n).exists():
                shutil.copyfile(ROOT / n, kopie / n)
    schlecht += [f"nicht zurückgesetzt: {f}" for f in pruefen.pruefe(kopie)]
print(f"{len(FAELLE)} eingebaute Fehler, {len(schlecht)} Abweichungen")
sys.exit(bool(schlecht))
