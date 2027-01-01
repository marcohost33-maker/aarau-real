<h1 align="center">Aarau Real</h1>

<p align="center"><b><a href="https://aarau-real.pages.dev/">▶ Im Browser öffnen</a></b> &nbsp;·&nbsp; Fassung R21.3 &nbsp;·&nbsp; Geodaten bearbeitet, © swisstopo, Ferne aus Copernicus-Daten</p>
<p align="center"><sub>Aarau und Umgebung in 3D · läuft offline · ohne Konto · sendet keine Daten</sub></p>

<p align="center"><img src="docs/region.jpg" width="760" alt="Bildschirmfoto: schräger Blick von oben auf Buchs bei Aarau mit Häusern, Bäumen, Strassen und einem türkisfarbenen Bach. Unten liegen zwei runde Steuerfelder und die Knöpfe Zu Fuss und Flug."></p>

Geh zu Fuss durch die Rathausgasse, flieg über die Aare oder wandere von Aarau nach Küttigen, Biberstein oder Gränichen. Gebäude, Gelände, Strassen und Gewässer stammen aus amtlichen Geodaten. Fassaden, Bäume und Licht sind nachempfunden.

<p align="center"><img src="docs/rathausgasse.jpg" width="760" alt="Bildschirmfoto: die Rathausgasse auf Augenhöhe mit Schaufenstern, Blumenkästen, bemalten Dachuntersichten und einem roten Sonnenschirm."></p>

*English summary:* Explore Aarau, Switzerland, and its neighbouring towns in 3D, on foot or from the air. Buildings, terrain and roads come from official swisstopo geodata, the distant Jura and Alps from Copernicus satellite data; façades, trees and light are approximations. It runs in the browser, works offline after the first start, is also available as a single HTML file, and sends no data. The interface is in German. The source is public to read, but this is not open source, see [LICENSE.md](LICENSE.md).

## So startest du

Am einfachsten im Browser: **https://aarau-real.pages.dev/** Der Link führt direkt in die App und bleibt bei neuen Fassungen gleich. Der erste Start lädt 21 MB und zeigt den Fortschritt. Danach startet die App in diesem Browser auch ohne Netz. In den Einstellungen lässt sich das Gespeicherte wieder entfernen.

**Als App installieren:** in Chrome oder Edge über das Menü *App installieren*, auf iPhone und iPad in Safari über *Teilen* und *Zum Home-Bildschirm*. Neue Fassungen kommen beim nächsten Start mit Netz von selbst. Beschreibung und Download stehen auf der [Startseite](https://marcohost33-maker.github.io/aarau-real/#info).

Die bisherige Adresse `marcohost33-maker.github.io/aarau-real` läuft weiter. Der Browser trennt die beiden: Wer die App dort schon gespeichert oder installiert hat, kann sie weiter nutzen; an der neuen Adresse lädt sie beim ersten Start noch einmal 21 MB.

Auf iPhone und iPad löscht Safari solche Daten nach sieben Tagen Nutzung ohne Besuch der Seite. Mit *Zum Home-Bildschirm* bleibt die App erhalten.

Als einzelne Datei, ganz ohne Server:

1. [Aarau_Real_R21_3.html](Aarau_Real_R21_3.html) öffnen und *Download raw file* drücken. Die Datei ist 29,8 MB gross.
2. Die Datei mit einem aktuellen Browser öffnen. JavaScript muss aktiv sein. Der Start braucht einen Moment.
   - Die Vorschau der Dateien-App auf iPhone und iPad führt kein JavaScript aus. Die Datei dort in einem Browser öffnen.

Ruckelt es, wähle in den Einstellungen **Sparsam**. Ohne nutzbares WebGL erscheint eine 2D-Luftbildkarte mit denselben 17 Zielen.

## Bedienung

| Aktion | Tastatur | Touch und Maus | Gamepad |
|---|---|---|---|
| Gehen, fliegen | **W A S D** | linkes Steuerfeld | linker Stick |
| Umsehen | **Pfeiltasten** | rechtes Steuerfeld oder im Bild ziehen | rechter Stick |
| Schneller | **Umschalt** | Knopf mit Doppelpfeil | **RB** |
| Zu Fuss oder Flug | **F** | Knöpfe unten | **A** |
| Höhe im Flug | **E**, **Q** | **+** und **−** | **RT**, **LT** |
| Orte und Karte | **M** | *Orte & Region* | **Y** |
| Licht wechseln | **L** | Sonnensymbol | **X** |
| Springen zu Fuss | **Leertaste** | Knopf mit Pfeil nach oben | **LB** |
| Zurück zum Ausgangspunkt | **R** | – | **Zurück** |
| Tour anhalten | **Leertaste** | *Pause* | **A** |
| Menü schliessen | **Esc** | × | **B** |

**Eigene Tasten:** In den Einstellungen unter *Tastatur* lassen sich zehn Befehle auf andere Buchstaben oder Ziffern legen. Ist eine Taste schon vergeben, tauschen die beiden Befehle. Buchstaben sind nach Schweizer Tastatur beschriftet. Pfeile, Umschalt, Leertaste, Tab und Esc bleiben fest, Menü und Einstellungen sind also immer erreichbar.

**Grosse Menüschrift** zeigt alle Texte der Menüs mit mindestens 18 Pixeln.

Schriftgrösse und Tasten merkt sich der Browser auf diesem Gerät nur, wenn du das Häkchen zum Speichern setzt. Ohne Häkchen gelten sie bis zum Schliessen. Sonst speichert die App nichts über dich.

Die meisten anderen Tasten und ein Tipp ins Bild beenden eine laufende Tour. In der flachen Karte ohne 3D sind **F** und **L** ohne Wirkung.

Mit *Ruhige Kamera beim Gehen* wippt das Bild beim Gehen nicht. Die Voreinstellung folgt dem Gerät.

Mit *Tastatur: Nur Pfeile* in den Einstellungen geht alles einhändig: **↑ ↓** gehen, **← →** drehen, **Bild ↑ ↓** Höhe im Flug. Buchstaben sind dann ohne Wirkung. Im Gamepad-Menü wählt das Steuerkreuz und **A** bestätigt. Die Namen der Knöpfe folgen der üblichen Anordnung, je nach Gerät heissen sie anders.

## Was es zu sehen gibt

- **Aarau Stadt:** acht Ansichten, ein Spaziergang von der Kettenbrücke zur Rathausgasse und ein Rundflug von 52 Sekunden.
- **Region:** Aarau und alle neun Nachbargemeinden, dazu drei Ortsteile und vier weitere Orte. 16 Touren ab der Rathausgasse, in beide Richtungen, von 1,2 bis 8,3 km.
- **Ferne:** Vom Flug aus siehst du Jura, Schwarzwald, Seen und Alpen bis 200 km weit, aus Satellitendaten. Unter *Sicht* stellst du ein, wie klar die Luft ist, von 5 bis 150 km. Abends glühen die Gipfel nach, wenn das Tal schon im Schatten liegt.
- **Licht und Wetter:** Der Sonnenstand ist für Aarau gerechnet. In den Einstellungen wählst du Datum und Uhrzeit, lässt die Zeit laufen oder nimmst das Licht von jetzt. Auch Mond, Mondphase und der Schatten der Hügel sind gerechnet. Dazu Wolken mit Schatten, Nebel über der Aare, Herbstlaub und erleuchtete Fenster in der Nacht.
- **Tiere:** Stockenten und Schwäne schwimmen in der Strömung der Aare und weichen aus, wenn du ihnen nahekommst. Krähen fliegen das ganze Jahr, Mauersegler im Sommer und Lachmöwen im Winter.
- **Bemalte Dachhimmel:** fünf Nahansichten in der Rathausgasse. Die Malereien sind freie Entwürfe. Du kannst ein eigenes Foto auf ein Dachfeld legen; es bleibt auf deinem Gerät. Die Zuordnung lässt sich als JSON sichern und mit demselben Originalbild wieder laden.
- **Höhenprofile der Brücken:** [Aarau_Real_R10_Brueckenprofile.html](Aarau_Real_R10_Brueckenprofile.html) vergleicht R8, R9 und R10 an 48 Stellen, an denen Brücke und Gelände in R8 nicht zusammenpassten. In R10 liegen alle innerhalb der Prüfschwelle.

<p align="center"><img src="docs/ferne.jpg" width="760" alt="Bildschirmfoto: Flug über Aarau nach Süden. Hinter Wäldern, Feldern und Hügeln stehen am Horizont die verschneiten Alpen."></p>

<p align="center"><img src="docs/orte.jpg" width="760" alt="Bildschirmfoto: das Menü Orte in Aarau mit einer Luftbildkarte, acht nummerierten Zielen und den Knöpfen Spaziergang, Rundflug und Bemalte Dachhimmel."></p>

<p align="center"><img src="docs/abend.jpg" width="760" alt="Bildschirmfoto: Abend an der Aare. Die Sonne steht knapp über dem Hügel und spiegelt sich als goldener Streifen im Wasser, Wolken leuchten, am Ufer stehen Bäume."></p>

## Grenzen

- Aarau Real ist eine virtuelle Erkundung, **keine Navigationshilfe**. Die Touren folgen Strassenachsen und können über Fahrbahnen führen.
- Fassaden, Vegetation, Strassenbreiten und Brückenbauten sind Annäherungen. Vom Licht sind nur Stand von Sonne und Mond, Mondphase, Finsternisse und der Schatten der Hügel gerechnet. Farben, Wolken, Nebel, beleuchtete Fenster, Lichter der Orte und Tiere sind Darstellung, keine Beobachtung. Innenräume gibt es nicht.
- Die Ferne ausserhalb des Modells ist grob: aus der Nähe unscharf, ohne Häuser. Spitze Gipfel sind bis 90 m zu tief, das Finsteraarhorn über 200 m. Die Schneegrenze folgt nur der Jahreszeit, nicht dem Wetter.
- In R10 waren 30 von 31 990 zusätzlich geprüften Wegen an Brückenzufahrten nicht sauber begehbar. R21 hat neu gebaute Zufahrten. Die 1232 geführten Wege darüber bestehen in beide Richtungen, auch mit der Hanggrenze 45°. Die alten Wegreihen quer über die Zufahrten sind an R21 noch nicht gemessen.
- R21.3 ist mit Softwaregrafik in Chromium geprüft. Dort braucht ein Bild je nach Ort 23 bis 37 % mehr Zeit als in R21. Mit *Sicht* auf 0 entfällt die Ferne. Auf echter Grafik ist das nicht gemessen. Firefox, Safari und der iPhone-Simulator laufen in der CI. Tests auf echten Handys und mit echten Gamepads stehen aus.
- Das Projekt ist privat und kein Angebot der Stadt Aarau, eines Kantons, des Bundes oder von swisstopo.

## Nachbauen und prüfen

Die App entsteht ohne Netz aus den Dateien in [`entwicklung/`](entwicklung/README.md) und ist bytegleich nachbaubar. Bei jeder Änderung prüft die CI den Nachbau, die Prüfsummen, die Messprotokolle, die Geodaten, den Start in Chromium, Firefox, WebKit, Safari und im iPhone-Simulator, Stand von Sonne und Mond, Licht, Ferne, Bodenränder, Tiere und Bewegung und die Web-Ausgabe samt Offline-Start und Update. Eine Gegenprobe baut 33 Fehler ein und verlangt, dass jeder gefunden wird. Messwerte und Grenzen stehen in [docs/PRUEFUNG.md](docs/PRUEFUNG.md), Neuerungen in [CHANGELOG.md](CHANGELOG.md), die nächsten Schritte in [ROADMAP.md](ROADMAP.md).

## Rechte

Eigener Anteil: © 2026 Coworker Research / Coworkerz, **alle Rechte vorbehalten**. Private Nutzung ist erlaubt. Weitergabe, Änderung und kommerzielle Nutzung brauchen eine schriftliche Zustimmung, siehe [LICENSE.md](LICENSE.md).

Geodaten: Bundesamt für Landestopografie swisstopo, bearbeitet. Ferne: Copernicus-Höhenmodell, Sentinel-2 und ESA WorldCover, bearbeitet. Für sie und für Three.js gelten deren eigene Bedingungen, siehe [DRITTRECHTE.md](DRITTRECHTE.md).
