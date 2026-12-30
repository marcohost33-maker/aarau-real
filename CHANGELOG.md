# Änderungen

## R7.1 · 30. Dezember 2026

Erste öffentliche Fassung. Modell, Steuerung und Darstellung sind gleich wie in R7.

- **Sicherheitsrichtlinie:** Der Browser sperrt Datenabrufe, das Nachladen fremder Inhalte und fremde Skripte.
- **Startseite** `index.html`, Symbol und Beschreibung.

## R7 · 30. Dezember 2026

Interne Fassung. Auf ihr beruhen alle Messwerte in [docs/PRUEFUNG.md](docs/PRUEFUNG.md).

- **Ortswechsel schneller:** im Prüfstand Median 220,8 ms statt 448,6 ms in R6 (je 20 Wechsel, Chromium mit Softwaregrafik).
- **Brücken und Zufahrten:** 15 999 von 16 079 seitlichen Wegen sind begehbar, 596 mehr als in R6. Die 80 offenen Fälle zeigt die Ansicht der Höhenprofile.
- **Eigenes Dachfoto:** ein Bild vom eigenen Gerät auf eines von fünf Dachfeldern der Rathausgasse legen. Es verlässt das Gerät nicht.
- **Gerätetest:** Bildabstände auf dem eigenen Gerät messen und als JSON sichern.

Für die Veröffentlichung wurden `build.py` und `review.py` auf UTF-8 und feste Zeilenenden gestellt. Der Nachbau von R7 ist bytegleich geblieben.
