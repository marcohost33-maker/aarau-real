# Aarau Real R11 nachbauen und prüfen

Alle Befehle in diesem Ordner ausführen, mit Python 3.12. Für Nachbau und Datenprüfung genügt die Standardbibliothek. Unter Windows vorher `PYTHONUTF8=1` setzen.

| Zweck | Befehl |
|---|---|
| Gemessene App R10 neu bauen, ohne Netz | `python src/build.py` |
| Daraus das Modell R11 und die Auslieferung R11 erzeugen | `python src/ausliefern.py` |
| Daraus die Web-Ausgabe erzeugen, Ordner `web/` | `python src/web.py` |
| Ansicht der Höhenprofile neu bauen | `python src/review.py` |
| Messprotokolle gegen die gebaute App prüfen | `python src/audit.py` |
| Stadtachsen und Bodenklassen prüfen | `python src/surface-audit.py` |
| Regionsdaten prüfen | `python region/checkdata.py` |
| Ordner für Cloudflare Pages aus einem Commit | `python src/bereitstellen.py <Commit> <Ordner>` |
| Lokaler Server, nur auf diesem Gerät | `python src/serve.py` |

`ausliefern.py` nimmt nur eine R10 an, deren Prüfsumme zu den Messprotokollen passt. Es tauscht darin `src/decks.js` gegen `src/decks11.js`, die Brückenzufahrten von R11, und legt dieses Modell als `Aarau_Real_R11_Modell.html` ab. Dessen Prüfsumme muss zu `zufahrten.json` passen. Danach ergänzt es den Zusatz `src/zusatz.js` (Zwischenbilder, Gamepad, Wahl der Tasten, grosse Menüschrift), Sicherheitsrichtlinie, Beschreibung, Symbol und Fassungsnummer. `web.py` zerlegt genau diese Datei in Seite und Datenblöcke und ergänzt `src/web/`. R11, `web/` und die Höhenprofile müssen bytegleich mit den Dateien im Hauptordner sein. Das prüft auch die CI.

`ausliefern.py` ändert einzelne Stellen im Text der gemessenen App. Jede muss genau so oft vorkommen wie erwartet, sonst bricht der Bau ab. `decks.js` bleibt, weil alle Messprotokolle der R10 an deren Prüfsumme hängen. Wird das Modell das nächste Mal ganz neu vermessen, ersetzt `decks11.js` die alte Datei. Bewegung und Kollision laufen durch das `tick()` des Modells. Für eine neue gemessene Fassung bleibt der Zusatz gleich, solange diese Stellen bestehen.

## R21, die Auslieferung

`r21/` enthält das gelieferte Modell R21: Aare, Himmel, Bäume, Durchgänge und 1232 geführte Wege. Im Ordner liegen nur Dateien, die von R10 abweichen. Der Rest kommt aus diesem Ordner.

| Zweck | Befehl |
|---|---|
| Modell R21 bauen, bytegleich mit der Lieferung | `python r21/bauen.py` |
| Daraus die Auslieferung R21 erzeugen | `python r21/ausliefern.py` |
| Daraus die Web-Ausgabe erzeugen, Ordner `r21/web/` | `python src/web.py r21` |
| Bedienung prüfen, im Hauptordner | `node tests/r21test.mjs` |
| Update von einer alten Fassung prüfen | `AARAU_ALT=<alter Ordner web> node tests/updatetest.mjs` |

R21 hat Gamepad, eigene Tasten, grosse Schrift und Zwischenbilder selbst. `src/zusatz.js` und `src/decks11.js` gehören darum nicht hinein, sonst wirkte jeder Druck doppelt. `r21/ausliefern.py` ergänzt Sicherheitsrichtlinie, Beschreibung, Symbol, Vorlesenamen und die Tastennamen nach Schweizer Tastatur. Der Hauptordner, `web/` und die CI beruhen auf R21.

`r21/wasser.py` und `src/glanz.glsl` sind ein Versuch für raueres Flusswasser in der Ferne. Er ist nicht in der Auslieferung. `python r21/ausliefern.py wasser` baut ihn ein, danach ohne Angabe neu bauen.

## Browserprüfungen

Die Auslieferung prüfen `tests/rauchtest.mjs`, `tests/r21test.mjs` und `tests/webtest.mjs` im Hauptordner mit Node und Playwright. `tests/bedienungstest.mjs`, `tests/zusatztest.mjs` und `tests/brueckentest.mjs` gehören zum Zwischenstand R11. Der Zusatztest und `tests/brueckentest.mjs` brauchen vorher `python src/build.py` und `python src/ausliefern.py`. Der Brückentest vergleicht eine Wegreihe mit `zufahrten.json`; mit `AARAU_REIHEN=ABCDEFGHIJKL0` läuft die ganze Messung. `tests/browsertest.mjs` prüft weitere Browser über deren eigenen WebDriver, ohne zusätzliche Pakete: `node tests/browsertest.mjs firefox`, `webkitgtk`, `safari` oder `iphone` (Simulator, nur auf einem Mac mit Xcode).

Die gemessene R10 prüfen die Python-Skripte: `python -m pip install -r requirements.txt` und `python -m playwright install chromium webkit`, danach zum Beispiel `python src/qa.py`, `python src/tour-check.py`, `python src/device-test.py`, `python src/photo-test.py` oder `python src/journey-test.py`. Diese Läufe überschreiben die zugehörigen JSON-Protokolle; `audit.py` vergleicht genau diese Werte.

Die Vergleiche mit R9 (`baseline.json`, `comparison9.json`, `profiles8.json`, `profiles9.json`, `sides9.json`, `prof9.json`, `series.json`, `grades.json`, `ticks.json`, `cost*.json`) und mit R5 bis R8 (`history.json`) sind als Messprotokolle enthalten. Die älteren Fassungen selbst gehören nicht zu diesem Ordner. `history.py` und die R9-Seite der Vergleiche lassen sich hier also nicht wiederholen. `Abweichungen.csv` nennt jeden Weg, der in R9 oder R10 nicht alle drei Prüfungen bestand; `src/compare-runs.py` berechnet sie neu aus `series.json`.

## Neuimport aus den Originaldaten

Optional, mehrere GB. `python src/rebuild.py` lädt und prüft die Quellen des Stadtkerns und baut neu. `python region/download.py` lädt die 453 Regionaldateien und vergleicht ihre Prüfsummen. Die übrigen Skripte in `region/` wandeln sie um. Andere Datenstände oder GDAL-Versionen können abweichende Ergebnisse liefern.

## Bezugsrahmen

X = E − 2 645 200, Z = 1 249 900 − N, Y = Höhe (LN02) − 350, alles in Metern, Landeskoordinaten LV95. Das Rechteck reicht von E 2 638 920 bis 2 655 080 und N 1 243 900 bis 1 255 000.
