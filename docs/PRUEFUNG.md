# Aarau Real R8 · Messprotokoll

30. Dezember 2026 · Vergleich von R7 und R8 in derselben Umgebung, Chromium 143 mit Softwaregrafik. Die Rohwerte liegen in [`entwicklung/`](../entwicklung/README.md) und werden von `src/audit.py` geprüft. Auf echten Handys wurde nicht gemessen.

## Seitliche Wege an Brücken

| Richtung | R7 bestanden | R8 bestanden | Auswertbar | R8 offen |
|---|---:|---:|---:|---:|
| Senkrecht | 5 370 | 5 370 | 5 380 | 10 |
| Schräg zurück | 5 285 | 5 305 | 5 324 | 19 |
| Schräg vorwärts | 5 344 | 5 356 | 5 375 | 19 |
| Gesamt | 15 999 | 16 031 | 16 079 | 48 |

- Ein Weg besteht, wenn kein Höhensprung zwischen zwei Messpunkten über 7 cm liegt. Die Punkte liegen höchstens 2,8 cm auseinander. Kein in R7 bestandener Weg fiel zurück.
- 38 der 48 offenen Wege liegen an den Achsen 329 und 362, 40 an geschätzten Zufahrten. Die Gruppen überschneiden sich. Der grösste Sprung misst 1,447 m.
- Die Ansicht `Aarau_Real_R8_Brueckenprofile.html` zeigt alle 80 in R7 offenen Wege im Vergleich.
- Bestehen heisst: im Modell begehbar. Über echte Wege sagt das nichts aus.

## Achsen und Touren

| Prüfung | R7 | R8 |
|---|---:|---:|
| Geradlinig verlängerte Achsen bestanden | 329 von 377 | 346 von 377 |
| Achsen mit Steuerung begangen, Gehen und Sprint, beide Richtungen | 377 von 377 | 377 von 377 |
| Modellierte Zufahrten in Längsrichtung, 39 davon geschätzt | 717 von 717 | 717 von 717 |

Alle 16 Touren liefen in beide Richtungen durch, zusammen 69,166 km einfache Weglänge. Alle 17 Ziele wurden in 3D und 2D geöffnet.

## Gegenprobe mit der Steuerung

Zusätzliche Wege wurden als Höhenprofil, im Gehen und im Sprint geprüft. Reihe A half bei der Wahl der Übergangsbreite. Reihe B wurde erst nach dem Festlegen von R8 gewählt.

| Reihe | Höhenprofil | Gehen | Sprint | Alle drei | Gehen und Sprint verschieden |
|---|---:|---:|---:|---:|---:|
| A · R7, 5 343 Wege | 5 166 | 5 168 | 5 170 | 5 166 | 2 |
| A · R8 | 5 298 | 5 298 | 5 298 | 5 298 | 0 |
| A · R8 mit Hanggrenze 45° | 5 298 | 5 204 | 5 202 | 5 202 | 2 |
| B · R7, 5 305 Wege | 5 251 | 5 253 | 5 253 | 5 251 | 0 |
| B · R8 | 5 272 | 5 273 | 5 272 | 5 271 | 1 |

- In Reihe B bleibt der Sprint an Achse 66 um 24,47 mm neben dem Ziel, Gehen gelingt. An Achse 362 erreichen beide das Ziel trotz eines Sprungs von 75,05 mm. Profil, Gehen und Sprint liefern also nicht immer dasselbe Ergebnis.
- An Achse 329 entfielen in Reihe A ein Gehziel und drei Sprintziele, die in R7 trotz zu steiler Stelle erreichbar waren.
- Die Hanggrenze 45° ist ein Versuch: An den Achsen 237 und 310 weichen Gehen und Sprint voneinander ab.

## Ortswechsel

Zwei Reihen mit vertauschter Reihenfolge, je Fassung 20 Wechsel zu fünf festen Zielen, Sparmodus, 345 × 216 Renderpixel, mit erzwungenem Auslesen eines Pixels.

| Zeit in Millisekunden | R7 | R8 |
|---|---:|---:|
| Median Reihe R7, R8, R8, R7 | 291,75 | 265,80 |
| Median Reihe R8, R7, R7, R8 | 186,20 | 182,15 |
| Median aller 20 Wechsel | 220,35 | 211,25 |

Die beiden Reihen unterscheiden sich viel stärker als die Fassungen. Ein Tempogewinn ist damit **nicht** belegt. Der eingebaute Test misst etwas anderes, nämlich die Zeit bis zum nächsten Bildaufruf: hier 146,3 ms im Median und 216,5 ms im Maximum.

## Dachfoto und Bedienung

- Ausrichtung, Ersetzen und Entfernen wurden mit einem Prüfbild aus vier Farben kontrolliert. Falsches Bild, falsches Dachfeld, ungültiges Viereck und altes Format wurden abgewiesen. Mit dem richtigen Original liess sich die Zuordnung nach dem Neuladen wieder verwenden.
- Der Ortswechseltest liess sich abbrechen und kehrte zum Ausgangspunkt zurück. Die Grenze von zehn Minuten im Gerätetest wurde mit simulierten Zeiten geprüft, nicht mit einem echten Lauf.
- WebKit startete und bewegte sich. Den 2D-Ersatzmodus prüften Chromium und Firefox.

## Auslieferung R8.2

R8 wurde aus den Dateien dieses Repositorys bytegleich nachgebaut. Die 16 079 seitlichen Wege wurden an R8.1 nochmals gemessen: gleiche Zahlen und gleiche 48 offenen Wege wie im Protokoll. R8.2 ergänzt Sicherheitsrichtlinie, Beschreibung, Symbol, Fassungsnummer und den Zusatz `zusatz.js`. Bewegung, Bildtakt, Bedienung und Web-Ausgabe prüft auch die CI, dazu den Start in Firefox, WebKit, Safari und im iPhone-Simulator.

**Bewegung.** Ein fester Ablauf aus Gehen, Sprint, Flug, Rundflug, zwei Touren und Regionalflug ergibt in R8 und R8.2 dieselben 135 840 Zahlen, auf das letzte Bit.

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

**Prüfung der Prüfungen.** Sieben gezielt eingebaute Programmfehler in Lader, Service Worker und Zusatz wurden von den Tests gefunden, dazu acht weitere in den Korrekturen für leere Bilder, Textur, Wippen und Absturzschutz und die 27 Fehler der Gegenprobe im Repository. Das Einbauen dieser fünfzehn Programmfehler läuft nicht in der CI. Unentdeckt blieb, das Ereignis `pagehide` im Absturzschutz wegzulassen: Es sichert nur ältere Browser ab, die beim Verlassen kein `visibilitychange` melden. Bildtakt, leere Bilder und die nicht lesbare Leinwand misst der Zusatztest auch an R8 und verlangt, dass er die Fehler dort findet.

| Zeit bis zum Start, 50 Mbit/s, zwei Läufe | Einzelne Datei | Web-Ausgabe |
|---|---:|---:|
| Erster Start | 5,6 und 6,3 s | 5,2 und 5,2 s |
| Zweiter Start | 5,4 und 5,4 s | 1,8 und 1,8 s |

Beim zweiten Start lud der Prüfbrowser die einzelne Datei erneut. Ein Browser mit grösserem Zwischenspeicher kann sie behalten und ist dann schneller.

**Speicher.** Chromium mit Softwaregrafik, 390 × 664 Punkte, fünf Läufe je Ausgabe. Der Seitenprozess brauchte beim Start höchstens 687 bis 770 MB mit der einzelnen Datei und 691 bis 740 MB mit der Web-Ausgabe; ein Unterschied ist damit nicht belegt. Dazu kommen rund 220 MB für Texturen und Geometrie. Auf Handys mit wenig Speicher kann der Browser die Seite deshalb abbrechen. Dafür gibt es den Schutz vor Absturzschleifen: In WebKit wurde der Seitenprozess hart beendet, der nächste Start lief im Sparmodus, der übernächste mit dem Luftbild.

**Bedienung.** Gamepad und Menüwahl wurden mit einem simulierten Gerät geprüft, *Nur Pfeiltasten* mit echten Tastendrücken im Browser. Der Rauchtest öffnet die einzelne Datei ohne Netz in drei Ansichten, geht ein Stück, setzt ein Dachfoto ein, sichert die Zuordnung und lädt sie wieder. Gamepad und Dachfoto wurden nur in Chromium geprüft.

**Weitere Browser.** Je Browser ein vollständiger Ablauf in der CI: Start aus dem Netz, Gehen, zweiter Start aus dem Speicher, fünfmal neu laden, Start ohne Server, alles entfernen, danach die einzelne Datei. Das Modell muss dreimal gleich sein: aus dem Netz, ohne Server und in der einzelnen Datei.

| Browser | 3D | Farben im Foto, Region und Gasse | Ablauf |
|---|---|---:|---|
| Firefox 162, Linux | ja | 458 und 360 | bestanden |
| WebKitGTK 2.52.6, Linux | ja | 512 und 380 | bestanden |
| Safari 27.2, macOS 26 | ja | 475 und 379 | bestanden |
| Safari 26.2, iPhone-16e-Simulator mit iOS 26.2 | ja | 425 und 361 | bestanden |

- Dabei fielen zwei Fehler auf, die Chromium nie zeigte. Nach dem Neuladen blieb die Seite in WebKit zeitweise weiss, weil der Service Worker mit einem Blob antwortete. In Safari ging die 3D-Ansicht verloren, wenn sich die Fassadentextur nicht zurücklesen liess. Beides ist behoben.
- Einzelne GitHub-Rechner mit macOS zeigen in Safari gar kein WebGL an, auch keine einfache Testseite. Der Test erkennt das an einer Kontrollseite und verlässt sich dann auf das von WebGL berechnete Bild.
- Der Simulator nutzt die Grafik und den Speicher des Macs. Tempo, Speichergrenze und Wärme eines echten iPhones zeigt er nicht.

**Zugänglichkeit.** axe-core 4.14.1 findet auf der Startseite nichts. In der App bleiben zwei Hinweise mittlerer Stufe: Der Seitenzoom ist gesperrt, und die Bedienelemente liegen ausserhalb von Seitenbereichen.
