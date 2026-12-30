# Sicherheit und Datenschutz

- Die App läuft vollständig im Browser und braucht nach dem Herunterladen keine Verbindung. Sie ruft keine Server auf und kennt weder Konto noch Tracking.
- Sie speichert nichts im Browser. Ein selbst gewähltes Dachfoto bleibt im Arbeitsspeicher und verschwindet beim Neuladen. Die exportierten JSON-Dateien enthalten keine Bilddaten und keine Dateinamen.
- Die gesicherte Zuordnung eines Dachfotos enthält den Standort im Modell und einen SHA-256-Prüfwert des Originalbilds. Wer dasselbe Bild schon besitzt, kann es damit zuordnen. Gib die Datei nur weiter, wenn das in Ordnung ist.
- Die Prüfsummen in `SHA256SUMS.txt` zeigen Übertragungsfehler. Gegen jemanden mit Schreibzugriff auf dieses Repository schützen sie nicht.
- Eine Content-Security-Policy in der App-Datei sperrt Datenabrufe und das Nachladen fremder Inhalte und erlaubt nur genau die Skripte und Stile, die beim Bau eingetragen wurden. Das gilt auch beim Öffnen vom eigenen Gerät. Die Ansicht der Brückenprofile hat noch keine solche Richtlinie.

Eine Schwachstelle bitte vertraulich über **Security → Report a vulnerability** melden, nicht als öffentliches Issue. Unterstützt wird die jeweils neueste Fassung.
