# Sicherheit und Datenschutz

- Die App läuft vollständig im Browser und kennt weder Konto noch Tracking.
- **Die einzelne Datei** ruft keine Server auf.
- **Schrift und Tasten:** Änderst du sie, merkt sich der Browser deine Wahl unter `aarau-real-bedienung`, bis du sie zurücksetzt. Der Eintrag enthält nur die Tastenwahl und ob die grosse Schrift an ist. Er bleibt auf dem Gerät. Ohne Änderung wird nichts angelegt.
- **Die Web-Ausgabe** holt ihre eigenen Dateien vom selben Server, prüft jeden Datenblock mit SHA-256 und behält Seite und Datenblöcke für den Start ohne Netz. Dazu merkt sie sich, ob der letzte Start abgebrochen ist. Diese Notiz ist eine Zahl und verschwindet mit dem Tab. Sonst speichert sie nichts. *Einstellungen → Gespeichertes entfernen* löscht Seite und Datenblöcke wieder. Der Betreiber des Servers sieht wie bei jeder Webseite die Abrufe: Cloudflare bei aarau-real.pages.dev, GitHub bei der bisherigen Adresse.
- Ein selbst gewähltes Dachfoto bleibt im Arbeitsspeicher und verschwindet beim Neuladen. Die exportierten JSON-Dateien enthalten keine Bilddaten und keine Dateinamen.
- Die gesicherte Zuordnung eines Dachfotos enthält den Standort im Modell und einen SHA-256-Prüfwert des Originalbilds. Wer dasselbe Bild schon besitzt, kann es damit zuordnen. Gib die Datei nur weiter, wenn das in Ordnung ist.
- Die Prüfsummen in `SHA256SUMS.txt` zeigen Übertragungsfehler. Gegen jemanden mit Schreibzugriff auf dieses Repository schützen sie nicht.
- Eine Content-Security-Policy in jeder Seite sperrt Datenabrufe und das Nachladen fremder Inhalte und erlaubt nur genau die Skripte und Stile, die beim Bau eingetragen wurden. Das gilt auch beim Öffnen vom eigenen Gerät. Nur die Web-Ausgabe darf laden, und zwar ausschliesslich vom eigenen Server.

Eine Schwachstelle bitte vertraulich über **Security → Report a vulnerability** melden, nicht als öffentliches Issue. Unterstützt wird die jeweils neueste Fassung.
