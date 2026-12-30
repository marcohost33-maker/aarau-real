# Aarau Real R7 · Messprotokoll

30. Dezember 2026 · Vergleich der ausgelieferten R6 mit R7 in derselben Umgebung. Die Messungen gelten für den Browserprüfstand.

## Wechsel zwischen Gemeinden

Je Vergleich wurden die beiden Fassungen einmal in der Reihenfolge R6, R7, R7, R6 und einmal in umgekehrter Reihenfolge gestartet. Nach einem Aufwärmbild wechselte jede Browserinstanz zu denselben fünf Zielen. Die Zeit umfasst Szenenaufbau, Rendern und synchrones Auslesen eines Pixels. Chromium 143 mit SwiftShader, Sparmodus, 345 × 216 Renderpixel. Die App selbst liest im normalen Zeichenablauf keine Testpixel aus.

| Zeit in Millisekunden | R6 | R7 |
|---|---:|---:|
| Median der ersten 10 Wechsel | 461,5 | 235,2 |
| Median der zweiten 10 Wechsel | 447,6 | 200,7 |
| Median aller 20 Wechsel | 448,6 | 220,8 |
| Kleinster Einzelwert | 280,0 | 150,2 |
| Grösster Einzelwert | 816,4 | 273,2 |

Die Medianzeit sank in diesem Test um 50,8 %. Beide Fassungen erreichten im Median 60 Zeichenaufrufe, 76 145 Dreiecke und 222 Geometrien. Die neue Einzeldatei ist 18 023 Byte grösser. Der frühere R6-Messwert von 555 ms stammt aus einer anderen Messreihe. Für den Vergleich wurden beide Artefakte neu gemessen.

In einem separaten Diagnoseversuch dauerte ein R6-Wechsel im Median 337,5 ms. Ohne den Ornamentzweig waren es 318,5 ms, ohne diesen Zweig und ohne Aktualisierung des Strassenplans 94,0 ms. Aus dem letzten Versuch fehlt ein Teil der Darstellung. Er dient nur zur Eingrenzung. Die Ergebnisse isolieren keine einzelne GPU-Operation. Die Teilzeitmessung enthält Browserwarteschlangen. Mediane einzelner Phasen addieren sich nicht zwingend zum Gesamtmedian. Die Dateien prof6.json und prof7.json enthalten alle Rohwerte.

## Querwege und Brücken

| Richtung | R6 bestanden | R7 bestanden | Auswertbar | R7 offen |
|---|---:|---:|---:|---:|
| Senkrecht | 5 367 | 5 370 | 5 380 | 10 |
| Schräg zurück | 4 780 | 5 285 | 5 324 | 39 |
| Schräg vorwärts | 5 256 | 5 344 | 5 375 | 31 |
| Gesamt | 15 403 | 15 999 | 16 079 | 80 |

Die Proben nutzen vier Längspositionen je Zufahrt und zwei Seiten. Die schräge Linie verschiebt sich je Meter quer zusätzlich um 25 cm in Längsrichtung. Pro Richtung starteten 5 624 Kandidaten. Wasser, Gebäude, sonstige Blockaden und Endpunkte auf weiteren Brückenflächen werden getrennt gezählt und aus dieser Stichprobe herausgenommen. Die Auswertung vergleicht die Identität sämtlicher Fälle. Kein zuvor bestandener Seitenweg fiel aus. Der seitliche Prüfschritt blieb höchstens 2,8 cm lang. Die Steuerung sperrt weiterhin Höhensprünge über 7 cm je Bewegungsteilschritt. Bestehen bedeutet hier simulierte Durchgängigkeit. Eine realistische Steigung oder ein öffentlich benutzbarer Fussweg wird damit nicht nachgewiesen.

- Die senkrechten Problemstellen der Achsen 262 und 330 bestehen. Die zehn übrigen senkrechten Fehler liegen an den Achsen 329 und 362. Auf den geschätzten Verlängerungen erreichen die Abweichungen mehrere Meter. Alle 80 offenen Fälle sind unter Aarau_Real_R7_Brueckenprofile.html einzeln auswertbar. 73 betreffen die Gruppe mit hohem Geländeversatz, 40 geschätzte Zufahrten. Die Gruppen überschneiden sich.
- Alle 377 Achsen gelangen beim Gehen und Sprinten in beiden Richtungen ans Ziel. Bei 342 davon liegen auf beiden Seiten eigene Anschlussketten vor. Alle 717 modellierten Zufahrten bestehen die Längsprobe, 39 bleiben Schätzungen.
- Bei bekanntem vorherigem Niveau bestehen 377 von 377 Deckachsen mit 327 448 Höhenproben. Ohne Referenz sind es 376. Der gemeinsame Kartenpunkt von 51 und 282 in Buchs bleibt ohne Ebene mehrdeutig. Die simulierten Starts über beide Menütasten wurden auf vier Bildschirmgrössen geprüft.
- Bei geradliniger Verlängerung der Deckachsen bestehen 329 von 377 gegenüber 310 in R6. Dieses Verfahren folgt keinen abbiegenden Wegen und hat keine Information zur vorherigen Höhe.

## Bilder, Bedienung und Daten

- Die neue Vorauswahl für Strassen lieferte im Vergleich mit derselben Zeichenroutine ohne Vorauswahl auf zehn Kartenflächen keine abweichenden Farbkanäle. Bei 395 364 Dreiecken in 151 Kachelbeobachtungen lag die grösste Komponentenabweichung gegenüber den Standardnormalen von Three.js unter 0,00000006.
- Die Projektionsprüfung verglich die vier Ecken von 100 Vierecken und verwarf drei ungültige Eingaben. Ein Vierfarbbild bestätigte die Orientierung. Ersetzen und Entfernen änderten die Texturzahl wie erwartet. Der Test kontrollierte Dateiimport, fehlerhafte Datei, Maus, Tastatur, Vorschau, getrennte Motivzuordnung und JSON-Export. Die Beispielansicht zeigt ein programmgeneriertes Ornament, keine verifizierte Originalaufnahme.
- Die Zeitmessung wurde mit kontrollierten Bildintervallen von 20, 60 und 30 ms geprüft. Der Median betrug 30 ms, P95 lag bei 60 ms. Ein künstlicher Zeitverlauf bestätigte das Ende nach 600 erfassten Sekunden. Es lief kein zehnminütiger physischer Gerätetest. Es wurden weder Temperatur noch maximaler Systemspeicher gemessen.
- Chromium prüfte 3D, 2D, zwei gleichzeitige Berührungen, Kontextverlust und Wiederherstellung. WebKit 26.5 prüfte den Ortswechsel von Buchs nach Rupperswil und die Bewegung. Firefox 153 und Chromium prüften den 2D-Ersatzmodus mit und ohne Dekompressionsfunktion. Alle 16 Touren wurden in beiden Richtungen simuliert. Die neue Fotofunktion wurde unter Chromium geprüft.
- Die separate Profilansicht wurde über alle Fälle und Filterkombinationen bei 320, 375 und 1 280 Pixeln Breite geprüft. Die browserbasierten Tests ersetzen keine Prüfung auf iPhone SE, Android und Laptop.
