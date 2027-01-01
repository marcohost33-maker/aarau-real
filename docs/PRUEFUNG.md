# Aarau Real · Messprotokoll

1. Januar 2027 · Zuerst R21.3, R21.2 und R21.1, dann die Brückenzufahrten von R11, darunter das Protokoll der R10, auf der alles andere beruht.

## Erweiterung R21.3

Werkzeug: `tests/ferntest.mjs`, Chromium mit Softwaregrafik. Echte Handys und echte Grafik sind nicht gemessen. Alle Prüfungen von R21.2 und R21.1 weiter unten bestehen auch hier, den Bildvergleich mit R21 auf Sicht 0.

| Prüfung | Ergebnis |
|---|---|
| Zehn bekannte Gipfel, Lage nach Landeskarte, umgerechnet mit den Formeln von swisstopo | Richtung auf 0,23° genau |
| Höhe derselben Gipfel | 0 bis 86 m zu tief |
| Umriss im Bild gegen den gerechneten Horizont, vier Blickrichtungen | zu 95 % auf 0,09° gleich, ein Bildpunkt misst 0,15° |
| Umriss des Netzes gegen das volle Höhenmodell, fünf Standorte | zu 95 % auf 0,07° gleich, höchstens 0,22° |
| Horizont in der Rathausgasse gegen das volle Höhenmodell, 98 von 360 Richtungen, in denen die Ferne höher steht | Mitte 0,04° tiefer, höchstens 1,0° |
| Gegensatz bei der eingestellten Sichtweite, 5 bis 150 km | 2 %, wie nach Koschmieder verlangt |
| Nordrichtung des Landesgitters in Aarau | 0,442° neben geografisch Nord, Sonne und Schatten folgen auf 0,01° |
| Schatten von ausserhalb gegen den Blick vom einzelnen Punkt | zu 98 % gleich |
| Bild unter 3 km mit und ohne Ferne | gleich |
| Start mit kaputten Ferndaten | Stadt startet, Ferne fehlt |
| Wasserklarheit bei angehaltener Natur, Rang des 95-Prozent-Werts | richtig, R21 fällt im selben Test durch |

**Grenzen der Höhen.** Das Satellitenmodell hat 30 m Maschenweite und glättet spitze Gipfel. Am Finsteraarhorn nennt es selbst schon 4086 statt 4274 m, das Netz der App 4041 m. Sichtbar sind das 0,14°, also zwei bis drei Bildpunkte auf einem grossen Bildschirm. Es steht darum nicht unter den zehn Gipfeln im Test. Auch Pilatus und Belchenflue fehlen dort: Der höchste Punkt des Höhenmodells liegt rund 1 km neben den Koordinaten, die ich für sie angesetzt hatte. Sie sind also nicht bestätigt.

**Der Fehler der Himmelsrichtung** stammt von mir aus R21.1. Die Sonne wird ab geografisch Nord gerechnet, das Modell liegt aber im Landesgitter. Der Vergleich mit astropy sah das nicht, weil er vor der Umrechnung prüft. Jetzt prüft der Test die Richtung im Modell selbst.

**Himmelsfarben.** `r21/himmelsfarben.py` rechnet Streuung an Luft, Dunst und Ozon mit Mehrfachstreuung nach Hillaire (2020). Ohne Ozon liegt das Verhältnis von Grün zu Blau höchstens 0,04 neben dem veröffentlichten Modell von Hosek und Wilkie (2012), das von Rot zu Blau oben am Himmel höchstens 0,06 und am Horizont bis 0,36. Jenes Modell kennt kein Ozon. Verglichen wird, wie sich die Farben gegenüber 40° Sonnenhöhe ändern. Die von Hand gesetzte Tabelle traf das fast überall auf wenige Hundertstel. Zu blau war der Horizont gegenüber der tiefen Sonne: bei 6° stand dort Blau 0,78, gerechnet sind 0,60. Jetzt steht 0,68, weil das Auge warmes Licht zum Teil ausgleicht. Dieser Abzug ist eine Wahl, keine Messung.

**Farben der Ferne.** Je Farbe sind Mittelwert und Streuung auf das Luftbild des Modells abgeglichen. Im Gebiet des Modells stimmen danach Wald auf 0,005, Wiesen, Äcker und Siedlungen auf 0,05 und Wasser auf 0,07 überein, auf einer Skala von 0 bis 1. Ein Fehler fiel erst beim Ansehen auf: Ich hatte die Schattierung der Hänge noch einmal herausgerechnet, obwohl sie in den Daten schon fehlt. Waldhänge im Norden waren darum zu hell. Ohne diesen Schritt sind steile Waldhänge auf der Schattenseite noch 13 bis 23 % heller als Wald in der Ebene, je nach Farbe.

**Kosten.** Zeit je Bild, abwechselnd gemessen, Median aus 16 Bildern, Softwaregrafik.

| Ort | R21.2 zu R21 | R21.3 zu R21 |
|---|---:|---:|
| Flug | 1,07 | 1,26 |
| Gasse | 1,12 | 1,23 |
| Wiese | 1,11 | 1,24 |
| Aare | 1,21 | 1,34 |
| Ufer | 1,22 | 1,37 |

Die Ferne selbst braucht davon 9 ms je Bild am Ufer, 11 in der Gasse und 18 im Flug, bei 115 bis 180 ms insgesamt. Im Flug geht das meiste in ihre Farben, am Boden etwa die Hälfte in ihre rund 70 000 Dreiecke. Auf echter Grafik ist nichts gemessen. Mit *Sicht* auf 0 oder in *Sparsam* entfällt die Ferne.

## Erweiterung R21.2

Werkzeug: `tests/lichttest.mjs`, Chromium mit Softwaregrafik. Echte Handys und echte Grafik sind nicht gemessen. Alle Prüfungen von R21.1 weiter unten bestehen auch hier.

| Prüfung | Ergebnis |
|---|---|
| Mondstand gegen astropy, 256 Zeitpunkte von 2000 bis 2099 | höchstens 0,019° daneben, Schwelle 0,05° |
| Finsternis vom 12. August 2026 | 90,4 % um 20:18 Uhr. Veröffentlicht für Zürich: 90 bis 90,6 % um 20:17 bis 20:18 Uhr |
| Hügelschatten gegen einen einzelnen Strahl je Punkt, 3500 Punkte | zu 98,4 % gleich |
| Hügelhorizont in der Rathausgasse gegen das Höhenmodell Copernicus GLO-30, ab 900 m Abstand, im Gebiet der App | im Mittel (Median) 0,23° tiefer, höchstens 1,6° |
| Glatte Bodenränder, vier Ausschnitte, 589 824 Zellen | 738 Zellen wechseln die Klasse, höchstens 71 cm weit |
| Künstlicher Rand mit Steigung 1 zu 7 | Stufe 1 cm statt 50 cm |
| Nahes Wasser über den Kachelecken der Unterlage, 40 Orte | 0 zugedeckt, ohne die Korrektur 26 |
| Sprungknopf, vier Bildschirmgrössen ab 320 Pixeln | 50 Pixel gross, überdeckt nichts, springt auch beim Gehen |

Copernicus misst die Oberfläche samt Wald und Dächern, die App das Gelände. Darum liegt der Horizont der App meist etwas tiefer. Der Vergleich war einmalig und ist kein Teil der Tests.

**Der Fehler im nahen Wasser** kam mit R21.1 und blieb unentdeckt, weil der Bildvergleich das Wasser ausliess. Er trat auf, wenn die Kamera genau über einer Ecke des 10-m-Rasters stand. An solchen Orten waren 194 von 350 Bildern betroffen, an zufälligen Orten etwa so viele wie in R21. Ob er auch auf echter Grafik auftrat, ist nicht bekannt.

**Kosten.** Zeit je Bild im Verhältnis zu R21, abwechselnd gemessen, Median aus 16 Bildern. Beide Fassungen im selben Lauf, Flug und Aare aus dem Lauf davor.

| Ort | R21.1 zu R21 | R21.2 zu R21 |
|---|---:|---:|
| Gasse | 1,07 | 1,09 |
| Flug | 1,08 | 1,08 |
| Wiese | 1,09 | 1,10 |
| Aare | 1,20 | 1,19 |
| Ufer | 1,11 | 1,21 |

Am Ufer füllt ein Weg mit zwei Rändern das Bild, das ist der ungünstigste Fall für die glatten Ränder.

## Erweiterung R21.1

Werkzeug: `tests/lichttest.mjs`, Chromium mit Softwaregrafik. Echte Handys und echte Grafik sind nicht gemessen.

| Prüfung | Ergebnis |
|---|---|
| Sonnenstand gegen astropy, 3576 Zeitpunkte in drei Jahren | höchstens 0,012° daneben |
| Davon fest im Test, 256 Zeitpunkte | höchstens 0,012° daneben, Schwelle 0,03° |
| Bild gegen R21, sechs Ansichten an Land, ohne Wolkenschatten und Vögel | höchstens 1 von 255 Stufen Unterschied |
| Geführte Wege im Sprint bei 45°, beide Richtungen | 1232 von 1232 |
| Neun Durchgänge mit Spurhilfe, Gehen und Sprint, beide Richtungen | alle erreicht |
| Wasservögel, 30 Tiere, 10 Minuten | nie an Land, höchstens 0,75 m/s |
| Schwärme, 15 Minuten | mindestens 10 m über Dach |
| Sprung | 29 cm hoch, Augenhöhe danach gleich |

**Zufallsgang.** Eine Figur läuft ab zufälligen Punkten, dreht zufällig und stösst überall an. Gezählt werden Höhensprünge ab 35 cm und Stellen, aus denen keine von 24 Richtungen hinausführt. Beide Fassungen laufen dieselbe Reihe um die Kettenbrücke.

| 2600 Starts, rund 3 Millionen Schritte | R21 | R21.1 |
|---|---:|---:|
| Höhensprünge | 75 | 0 |
| Stellen ohne Ausweg | 9 | 0 |

Ursache: R21 las die Ebene unter den Füssen in jedem Bild neu aus der geglätteten Augenhöhe, mit 1,5 m Spielraum. Wo Strasse, Ufer und Tunnel übereinander liegen, traf es manchmal die falsche. R21.1 merkt sich die Ebene. Zusätzliche Läufe am Endstand mit anderen Zufallszahlen, 68 Millionen Schritte im ganzen Gebiet und 60 Millionen um die Kettenbrücke, fanden nichts mehr. Ein Beweis ist das nicht.

**Kosten.** Zeit je Bild im Verhältnis zu R21, abwechselnd gemessen, Median aus 16 Bildern.

| Ort | R21.1 zu R21 |
|---|---:|
| Gasse | 1,08 |
| Flug | 1,09 |
| Wiese | 1,09 |
| Ufer | 1,13 |
| Aare | 1,21 |

Gerechnet sind nur Sonnenstand und Strömung. Farben, Wolken, Nebel, Fenster und die Zahl der Tiere sind gewählt.

## Brückenzufahrten von R11

R11 ist ein Zwischenstand und wurde nicht veröffentlicht. Darum ist die Messung unvollständig. Werkzeug: `tests/brueckentest.mjs`, Werte in `entwicklung/zufahrten.json`, Chromium 153.

| Messung | R10 | R11 |
|---|---:|---:|
| Wegreihe G, quer über die Zufahrten, ohne Hanggrenze | nicht gelaufen | 5299 von 5299 |
| Wegreihe G mit Hanggrenze 45° | nicht gelaufen | 5187 von 5299 |
| Seitenwege auf den Brücken, drei Lagen | 16 079 von 16 079 | 16 079 von 16 079 |
| Zufahrten in Längsrichtung | 717 von 717 | 717 von 717 |
| Brückenachsen ganz begehbar | 350 von 377 | 358 von 377 |
| Wegreihen A bis F | siehe unten | nicht gelaufen |
| Wegreihen H bis L | nicht gelaufen | nicht gelaufen |

Keine Achse, die in R10 bestand, fällt in R11 durch.

## Messprotokoll der R10

30. Dezember 2026 · Vergleich von R9 und R10 in derselben Umgebung, Chromium mit Softwaregrafik. Die Rohwerte liegen in [`entwicklung/`](../entwicklung/README.md) und werden von `src/audit.py` geprüft. Auf echten Handys wurde nicht gemessen. R9 war eine interne Fassung.

## Seitliche Wege an Brücken

| Richtung | R8 bestanden | R9 bestanden | R10 bestanden | Auswertbar |
|---|---:|---:|---:|---:|
| Senkrecht | 5 370 | 5 380 | 5 380 | 5 380 |
| Schräg zurück | 5 305 | 5 320 | 5 324 | 5 324 |
| Schräg vorwärts | 5 356 | 5 373 | 5 375 | 5 375 |
| Gesamt | 16 031 | 16 073 | 16 079 | 16 079 |

- Ein Weg besteht, wenn kein Höhensprung zwischen zwei Messpunkten über 7 cm liegt. Die Punkte liegen höchstens 2,8 cm auseinander. Kein in R9 bestandener Weg fiel zurück.
- Die sechs in R9 offenen Wege liegen an den Achsen 300 und 329. Der grösste Sprung sank von 43,72 auf 1,87 cm. Grösster Sprung der sechs in R10: 6,62 cm.
- Die Ansicht `Aarau_Real_R10_Brueckenprofile.html` zeigt alle 48 in R8 offenen Wege mit R8, R9 und R10.
- Bestehen heisst: im Modell begehbar. Über echte Wege sagt das nichts aus. Die Böschung an geschätzten Zufahrten ist eine Annahme.

## Achsen und Touren

| Prüfung | R9 | R10 |
|---|---:|---:|
| Geradlinig verlängerte Achsen bestanden | 350 von 377 | 350 von 377 |
| Achsen mit Steuerung begangen, Gehen und Sprint, beide Richtungen | 377 von 377 | 377 von 377 |
| Modellierte Zufahrten in Längsrichtung, 39 davon geschätzt | 717 von 717 | 717 von 717 |

Alle 16 Touren liefen in beide Richtungen durch, zusammen 69,166 km einfache Weglänge. Alle 17 Ziele wurden in 3D und 2D geöffnet.

## Gegenprobe mit der Steuerung

Sechs zusätzliche Reihen von Wegen wurden als Höhenprofil, im Gehen und im Sprint geprüft. Reihe F wurde erst am festgelegten Endstand gemessen.

| Reihen | Wege | R9, alle drei bestanden | R10 | Neu bestanden | Entfallen | Gehen und Sprint verschieden in R10 |
|---|---:|---:|---:|---:|---:|---:|
| A bis F, normale Einstellung | 31 990 | 31 926 | 31 960 | 34 | 0 | 0 |
| A, B, E und F mit Hanggrenze 45° | 21 301 | 20 917 | 20 920 | 80 | 77 | 1 |

- Von den 30 offenen Wegen scheitern 23 an allen drei Prüfungen. Vier erreichen das Ziel trotz zu grosser Stufe, drei verfehlen es trotz gültigem Profil. Jeder steht in `entwicklung/Abweichungen.csv`.
- Die Hanggrenze 45° bleibt ein Versuch und ist ausgeschaltet: 77 früher begehbare Wege entfielen. An Achse 200 erreicht Gehen das Ziel, beim Sprint fehlen rund 0,84 m.

## Tempo

| Messung | R9 | R10 |
|---|---:|---:|
| Gehen an Brücken, Median je Schritt | 2,78 µs | 1,58 µs |
| Sprint an Brücken, Median je Schritt | 6,38 µs | 2,90 µs |
| Ortswechsel, Reihe R9, R10, R10, R9 | 178,65 ms | 193,35 ms |
| Ortswechsel, Reihe R10, R9, R9, R10 | 246,50 ms | 182,20 ms |

Die Steuerung wurde schneller. Bei den Ortswechseln widersprechen sich die beiden Reihen, ein Gewinn ist dort **nicht** belegt. Der eingebaute Test misst die Zeit bis zum nächsten Bildaufruf: 186,45 ms im Median, höchstens 240,80 ms.

## Dachfoto und Bedienung

- Ausrichtung, Ersetzen und Entfernen wurden mit einem Prüfbild aus vier Farben kontrolliert. Falsches Bild, falsches Dachfeld, ungültiges Viereck und das Format von R7 wurden abgewiesen. Zuordnungen aus R8 bleiben lesbar.
- *Ruhige Kamera beim Gehen:* gleicher Weg von 1,68 m in 60 Schritten, die Bewegung des Kopfs sank von höchstens 2,11 cm auf null.
- WebKit startete und bewegte sich. Den 2D-Ersatzmodus prüften Chromium und WebKit.

## Auslieferung R10.1 und R11

**R11** nutzt dieselbe Auslieferung wie R10.1. Neu sind die Brückenzufahrten, die eigenen Tasten und die grosse Menüschrift. `tests/bedienungstest.mjs` prüft 48 Ansichten der Dialoge von 320 bis 768 Pixeln, dazu Tausch, Neuladen, Zurücksetzen, beschädigten und gesperrten Speicher und dass Einstellungen mit Tab, Antippen und Gamepad erreichbar bleiben. Die übrigen Angaben in diesem Abschnitt wurden an R10.1 oder früher gemessen. Die Bewegung mit und ohne Zusatz, die Web-Ausgabe und die anderen Browser sind an R11 nicht gelaufen.

R10 wurde aus den Dateien dieses Repositorys bytegleich nachgebaut. R10.1 ergänzt Sicherheitsrichtlinie, Beschreibung, Symbol, Fassungsnummer und den Zusatz `zusatz.js`. Bewegung, Bildtakt, Bedienung und Web-Ausgabe prüft auch die CI, dazu den Start in Firefox, WebKit, Safari und im iPhone-Simulator. Tabellen mit R8 und R8.2 wurden an jenen Fassungen gemessen; der Code dahinter ist unverändert, die Tests laufen auch an R10.1.

**Wechsel von R8.2 auf R10.1.** In Chromium mit der echten R8.2 geprüft: gespeicherte App, zwei Fenster, Abbruch mitten im Update, danach Start ohne Netz. Beim Abbruch startet R8.2 weiter. Das Update holt nur die Seite, kein Datenblock ändert sich. Ein offenes Fenster mit R8.2 läuft weiter.

**Bewegung.** Ein fester Ablauf aus Gehen, Sprint, Flug, Rundflug, zwei Touren und Regionalflug ergibt in R10 und R10.1 dieselben 135 840 Zahlen, auf das letzte Bit.

**Bildtakt.** Weg der Kamera je Bild bei gleichförmigem Flug, geteilt durch die vergangene Zeit. Die Bildzeiten sind simuliert. Gleichmässig heisst: keine Streuung.

| Bildtakt | Streuung R8 | Stehende Bilder R8 | Streuung R8.2 | Stehende Bilder R8.2 |
|---|---:|---:|---:|---:|
| 30 Hz | 41 % | 0 % | 0 % | 0 % |
| 60 Hz | 82 % | 33 % | 0 % | 0 % |
| 60 Hz, um 0,3 ms schwankend | 37 % | 7 % | 0 % | 0 % |
| 90 Hz | 71 % | 33 % | 0 % | 0 % |
| 120 Hz | 100 % | 50 % | 0 % | 0 % |
| 144 Hz | 119 % | 58 % | 0 % | 0 % |

- Bei 60 Hz hängt das Ruckeln von R8 am genauen Takt des Bildschirms: Mit 59,94 Hz trat es in 400 Bildern nicht auf.
- Die Zwischenstellung zeigt die Bewegung höchstens einen Schritt später, also bis zu 16,7 ms. Ziehen im Bild und Ortswechsel wirken sofort. Der Sparmodus zeigt wie bisher ganze Schritte.
- Ob es auf einem echten Bildschirm sichtbar ruhiger wirkt, wurde nicht geprüft.

**Leere Bilder.** Eine neue Auflösung löscht die Leinwand. R8 ändert sie nach dem Zeichnen und zeichnet bei offenem Dialog nicht nach. Gezählt sind die Farben im fertigen Bild, eine leere Fläche hat eine.

| Nach diesem Ereignis | Farben R8 | Farben R8.2 |
|---|---:|---:|
| Wechsel der automatischen Bildqualität | 1 | 417 |
| Neue Fenstergrösse bei offenen Einstellungen | 1 | 417 |

Am Bildschirm von WebKitGTK waren vor der Korrektur 4 von 160 Aufnahmen leer, danach keine von 160.

**Rückstau.** Mit Softwaregrafik in Chromium wartete beim Zeichnen in einer Messung mit 151 Bildern kein früheres Bild, in einem Gerätetest mit 127 Bildern höchstens eines. Eine Begrenzung auf zwei hätte also nichts bewirkt und wurde nicht eingebaut.

**Web-Ausgabe.** Gelände, Boden, Gebäude, Bäume, Luftbilder und 20 000 Bodenhöhen sind gleich wie in der einzelnen Datei. Ein beschädigter Block wird erkannt, neu geholt und nie gespeichert. Ohne Netz, bei hängendem Server, bei Abbruch mitten in der Seite und bei Fehler 503 startet die gespeicherte Fassung. Bricht ein Update ab, bleibt die alte offline nutzbar. Eine zurückgezogene Seite (404) erscheint nicht aus dem Speicher. Die Seite wird erst abgelegt, wenn alle Blöcke gespeichert sind.

**Prüfung der Prüfungen.** Sieben gezielt eingebaute Programmfehler in Lader, Service Worker und Zusatz wurden von den Tests gefunden, dazu acht weitere in den Korrekturen für leere Bilder, Textur, Wippen und Absturzschutz und die 30 Fehler der Gegenprobe im Repository. Das Einbauen dieser fünfzehn Programmfehler läuft nicht in der CI. Unentdeckt blieb, das Ereignis `pagehide` im Absturzschutz wegzulassen: Es sichert nur ältere Browser ab, die beim Verlassen kein `visibilitychange` melden. Bildtakt, leere Bilder und die nicht lesbare Leinwand misst der Zusatztest auch an R8 und verlangt, dass er die Fehler dort findet.

| Zeit bis zum Start, 50 Mbit/s, zwei Läufe | Einzelne Datei | Web-Ausgabe |
|---|---:|---:|
| Erster Start | 5,6 und 6,3 s | 5,2 und 5,2 s |
| Zweiter Start | 5,4 und 5,4 s | 1,8 und 1,8 s |

Beim zweiten Start lud der Prüfbrowser die einzelne Datei erneut. Ein Browser mit grösserem Zwischenspeicher kann sie behalten und ist dann schneller.

**Speicher.** Chromium mit Softwaregrafik, 390 × 664 Punkte, fünf Läufe je Ausgabe. Der Seitenprozess brauchte beim Start höchstens 687 bis 770 MB mit der einzelnen Datei und 691 bis 740 MB mit der Web-Ausgabe; ein Unterschied ist damit nicht belegt. Dazu kommen rund 220 MB für Texturen und Geometrie. Auf Handys mit wenig Speicher kann der Browser die Seite deshalb abbrechen. Dafür gibt es den Schutz vor Absturzschleifen: In WebKit wurde der Seitenprozess hart beendet, der nächste Start lief im Sparmodus, der übernächste mit dem Luftbild.

**Bedienung.** Gamepad und Menüwahl wurden mit einem simulierten Gerät geprüft, *Nur Pfeiltasten* mit echten Tastendrücken im Browser. Der Rauchtest öffnet die einzelne Datei ohne Netz in drei Ansichten, geht ein Stück, setzt ein Dachfoto ein, sichert die Zuordnung und lädt sie wieder. Gamepad und Dachfoto wurden nur in Chromium geprüft.

**Weitere Browser.** An R8.2 gemessen. Je Browser ein vollständiger Ablauf in der CI: Start aus dem Netz, Gehen, zweiter Start aus dem Speicher, fünfmal neu laden, Start ohne Server, alles entfernen, danach die einzelne Datei. Das Modell muss dreimal gleich sein: aus dem Netz, ohne Server und in der einzelnen Datei.

| Browser | 3D | Farben im Foto, Region und Gasse | Ablauf |
|---|---|---:|---|
| Firefox 162, Linux | ja | 458 und 360 | bestanden |
| WebKitGTK 2.52.6, Linux | ja | 512 und 380 | bestanden |
| Safari 27.2, macOS 26 | ja | 475 und 379 | bestanden |
| Safari 26.2, iPhone-16e-Simulator mit iOS 26.2 | ja | 425 und 361 | bestanden |

- Dabei fielen zwei Fehler auf, die Chromium nie zeigte. Nach dem Neuladen blieb die Seite in WebKit zeitweise weiss, weil der Service Worker mit einem Blob antwortete. In Safari ging die 3D-Ansicht verloren, wenn sich die Fassadentextur nicht zurücklesen liess. Beides ist behoben.
- Einzelne GitHub-Rechner mit macOS zeigen in Safari gar kein WebGL an, auch keine einfache Testseite. Der Test erkennt das an einer Kontrollseite und verlässt sich dann auf das von WebGL berechnete Bild.
- Der Simulator nutzt die Grafik und den Speicher des Macs. Tempo, Speichergrenze und Wärme eines echten iPhones zeigt er nicht.

**Zugänglichkeit.** An R8.2 gemessen: axe-core 4.14.1 findet auf der Startseite nichts. In der App bleiben zwei Hinweise mittlerer Stufe: Der Seitenzoom ist gesperrt, und die Bedienelemente liegen ausserhalb von Seitenbereichen.
