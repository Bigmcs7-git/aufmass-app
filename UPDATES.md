# Aufmaß-App – Update-Protokoll

Die Version steht unten auf der Startseite der App („Aufmaß-App Version …“).

Nummern wie bei Nullura: **HAUPT.ERWEITERUNG.KORREKTUR**
- Korrektur (Fehler, Optik, Texte) → hintere Zahl (1.2.3 → 1.2.4)
- Erweiterung (neue Funktion) → mittlere Zahl (1.2.4 → 1.3.0)
- Großes Update (neuer Bereich, Dateiformat geändert) → vordere Zahl (1.3.0 → 2.0.0)

Bei jedem Update: `VERSION` in `app.js` **und** `sw.js` erhöhen (sonst behalten die Handys die alte Fassung;
`node tests.mjs` prüft, dass beide gleich sind), Eintrag hier oben ergänzen, dann committen und pushen.
Bilder: Handy-Bildschirmfoto nach `bilder/updates/<version>_<kurzname>.png`, Neues rot umrandet, nur Testbaustellen.

---

## 1.0.0 – 02.12.2026 – Start der Versionsnummern
- Die App zeigt unten auf der Startseite ihre Versionsnummer.
- Stand bis hier: Räume aufmessen, Laser Bosch GLM 150-27 C, Hausgrundriss, Anmeldung mit Nullura-Konto, unterschriebener Export.
