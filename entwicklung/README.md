# Aarau Real R7 nachbauen und prüfen

Alle Befehle in diesem Ordner ausführen, mit Python 3.12. Für Nachbau und Datenprüfung genügt die Standardbibliothek. Unter Windows vorher `PYTHONUTF8=1` setzen.

| Zweck | Befehl |
|---|---|
| Gemessene App R7 neu bauen, ohne Netz | `python src/build.py` |
| Daraus die Auslieferung R7.1 erzeugen | `python src/ausliefern.py` |
| Ansicht der Höhenprofile neu bauen | `python src/review.py` |
| Messprotokolle gegen die gebaute App prüfen | `python src/audit.py` |
| Stadtachsen und Bodenklassen prüfen | `python src/surface-audit.py` |
| Regionsdaten prüfen | `python region/checkdata.py` |
| Lokaler Server, nur auf diesem Gerät | `python src/serve.py` |

`ausliefern.py` nimmt nur eine R7 an, deren Prüfsumme zu den Messprotokollen passt. Es ergänzt Sicherheitsrichtlinie, Beschreibung, Symbol und Fassungsnummer. R7.1 und die Höhenprofile müssen bytegleich mit den Dateien im Hauptordner sein. Das prüft auch die CI.

## Browserprüfungen

`python -m pip install -r requirements.txt` und `python -m playwright install chromium firefox`, danach zum Beispiel `python src/qa.py`, `python src/tour-check.py`, `python src/device-test.py` oder `python src/photo-test.py`. Diese Läufe überschreiben die zugehörigen JSON-Protokolle; `audit.py` vergleicht genau diese Werte.

Die Vergleiche mit R6 (`baseline.json`, `sides6.json`, `prof6.json`, `cost*.json`) sind als Messprotokolle enthalten. R6 selbst ist nicht Teil dieses Repositorys, diese Messungen lassen sich hier also nicht wiederholen.

## Neuimport aus den Originaldaten

Optional, mehrere GB. `python src/rebuild.py` lädt und prüft die Quellen des Stadtkerns und baut neu. `python region/download.py` lädt die 453 Regionaldateien und vergleicht ihre Prüfsummen. Die übrigen Skripte in `region/` wandeln sie um. Andere Datenstände oder GDAL-Versionen können abweichende Ergebnisse liefern.

## Bezugsrahmen

X = E − 2 645 200, Z = 1 249 900 − N, Y = Höhe (LN02) − 350, alles in Metern, Landeskoordinaten LV95. Das Rechteck reicht von E 2 638 920 bis 2 655 080 und N 1 243 900 bis 1 255 000.
