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

## Auslieferung R8.1

R8 wurde aus den Dateien dieses Repositorys bytegleich nachgebaut. R8.1 ergänzt nur Sicherheitsrichtlinie, Beschreibung, Symbol und Fassungsnummer. Der Rauchtest öffnet R8.1 ohne Netz in drei Ansichten, geht ein Stück, setzt ein Dachfoto ein, sichert die Zuordnung und lädt sie wieder.
