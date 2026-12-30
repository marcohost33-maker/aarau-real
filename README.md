<h1 align="center">Aarau Real</h1>

<p align="center"><b><a href="https://marcohost33-maker.github.io/aarau-real/">▶ Im Browser öffnen</a></b> &nbsp;·&nbsp; Fassung R8.1 &nbsp;·&nbsp; Geodaten bearbeitet, © swisstopo</p>
<p align="center"><sub>Aarau und Umgebung in 3D · eine Datei · läuft offline · ohne Konto · sendet keine Daten</sub></p>

<p align="center"><img src="docs/region.jpg" width="760" alt="Bildschirmfoto: schräger Blick von oben auf Buchs bei Aarau mit Häusern, Bäumen, Strassen und einem türkisfarbenen Bach. Unten liegen zwei runde Steuerfelder und die Knöpfe Zu Fuss und Flug."></p>

Geh zu Fuss durch die Rathausgasse, flieg über die Aare oder wandere von Aarau nach Küttigen, Biberstein oder Gränichen. Gebäude, Gelände, Strassen und Gewässer stammen aus amtlichen Geodaten. Fassaden, Bäume und Licht sind nachempfunden.

<p align="center"><img src="docs/rathausgasse.jpg" width="760" alt="Bildschirmfoto: die Rathausgasse auf Augenhöhe mit Schaufenstern, Blumenkästen, bemalten Dachuntersichten und einem roten Sonnenschirm."></p>

*English summary:* Explore Aarau, Switzerland, and its neighbouring towns in 3D, on foot or from the air. Buildings, terrain and roads come from official swisstopo geodata; façades, trees and light are approximations. One HTML file that runs offline and sends no data. The interface is in German. The source is public to read, but this is not open source, see [LICENSE.md](LICENSE.md).

## So startest du

Am einfachsten im Browser: **https://marcohost33-maker.github.io/aarau-real/** Der erste Start lädt 27,7 MB.

Ohne Netz:

1. [Aarau_Real_R8_1.html](Aarau_Real_R8_1.html) öffnen und *Download raw file* drücken. Die Datei ist 27,7 MB gross.
2. Die Datei mit einem aktuellen Browser öffnen. JavaScript muss aktiv sein. Der Start braucht einen Moment.
   - Die Vorschau der Dateien-App auf iPhone und iPad führt kein JavaScript aus. Die Datei dort in einem Browser öffnen.

Ruckelt es, wähle in den Einstellungen **Sparsam**. Ohne nutzbares WebGL erscheint eine 2D-Luftbildkarte mit denselben 17 Zielen.

## Bedienung

| Aktion | Tastatur | Touch und Maus |
|---|---|---|
| Gehen, fliegen | **W A S D** | linkes Steuerfeld |
| Umsehen | **Pfeiltasten** | rechtes Steuerfeld oder im Bild ziehen |
| Schneller | **Umschalt** | Knopf mit Doppelpfeil |
| Zu Fuss oder Flug | **F** | Knöpfe unten |
| Höhe im Flug | **E**, **Q** | **+** und **−** |
| Orte und Karte | **M** | *Orte & Region* |
| Licht wechseln | **L** | Sonnensymbol |
| Zurück zum Ausgangspunkt | **R** | – |
| Tour anhalten | **Leertaste** | *Pause* |
| Menü schliessen | **Esc** | × |

Die meisten anderen Tasten und ein Tipp ins Bild beenden eine laufende Tour. In der flachen Karte ohne 3D sind **F** und **L** ohne Wirkung.

## Was es zu sehen gibt

- **Aarau Stadt:** acht Ansichten, ein Spaziergang von der Kettenbrücke zur Rathausgasse und ein Rundflug von 52 Sekunden.
- **Region:** Aarau und alle neun Nachbargemeinden, dazu drei Ortsteile und vier weitere Orte. 16 Touren ab der Rathausgasse, in beide Richtungen, von 1,2 bis 8,3 km.
- **Bemalte Dachhimmel:** fünf Nahansichten in der Rathausgasse. Die Malereien sind freie Entwürfe. Du kannst ein eigenes Foto auf ein Dachfeld legen; es bleibt auf deinem Gerät. Die Zuordnung lässt sich als JSON sichern und mit demselben Originalbild wieder laden.
- **Höhenprofile der Brücken:** [Aarau_Real_R8_Brueckenprofile.html](Aarau_Real_R8_Brueckenprofile.html) vergleicht R7 und R8 an 80 Stellen, an denen Brücke und Gelände nicht zusammenpassten. 48 davon sind noch offen.

<p align="center"><img src="docs/orte.jpg" width="760" alt="Bildschirmfoto: das Menü Orte in Aarau mit einer Luftbildkarte, acht nummerierten Zielen und den Knöpfen Spaziergang, Rundflug und Bemalte Dachhimmel."></p>

## Grenzen

- Aarau Real ist eine virtuelle Erkundung, **keine Navigationshilfe**. Die Touren folgen Strassenachsen und können über Fahrbahnen führen.
- Fassaden, Vegetation, Licht, Strassenbreiten und Brückenbauten sind Annäherungen. Innenräume gibt es nicht.
- 48 von 16 079 geprüften seitlichen Wegen an Brückenzufahrten sind noch nicht begehbar.
- Geprüft wurde in Browsern am Rechner. Tests auf echten Handys stehen aus.
- Das Projekt ist privat und kein Angebot der Stadt Aarau, eines Kantons, des Bundes oder von swisstopo.

## Nachbauen und prüfen

Die App entsteht ohne Netz aus den Dateien in [`entwicklung/`](entwicklung/README.md) und ist bytegleich nachbaubar. Bei jeder Änderung prüft die CI den Nachbau, die Prüfsummen, die Messprotokolle, die Geodaten und den Start in Chromium. Eine Gegenprobe baut sechzehn Fehler ein und verlangt, dass jeder gefunden wird. Messwerte und Grenzen stehen in [docs/PRUEFUNG.md](docs/PRUEFUNG.md), Neuerungen in [CHANGELOG.md](CHANGELOG.md), die nächsten Schritte in [ROADMAP.md](ROADMAP.md).

## Rechte

Eigener Anteil: © 2026 Coworker Research / Coworkerz, **alle Rechte vorbehalten**. Private Nutzung ist erlaubt. Weitergabe, Änderung und kommerzielle Nutzung brauchen eine schriftliche Zustimmung, siehe [LICENSE.md](LICENSE.md).

Geodaten: Bundesamt für Landestopografie swisstopo, bearbeitet. Für sie und für Three.js gelten deren eigene Bedingungen, siehe [DRITTRECHTE.md](DRITTRECHTE.md).
