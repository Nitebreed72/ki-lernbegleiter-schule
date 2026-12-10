# KI Lernapp

Offline-Lern-App zum Umgang mit KI für Jugendliche ab 15 (Gymnasium NRW, Selbstlernen mit Eltern). Acht Blöcke, Selbsttests, Werkzeuge, Glossar Deutsch/Englisch, Lernfolien und Elternhandout als PDF.

## Starten (Einzelplatz)

1. Den Ordner `app` an einen beliebigen Ort auf dem Rechner kopieren, z. B. in „Dokumente“.
2. Darin `index.html` doppelklicken. Die App öffnet sich im Standardbrowser (Edge, Chrome oder Firefox).
3. Für schnellen Zugriff von Hand eine Verknüpfung anlegen: Rechtsklick auf `index.html`, „Senden an“, „Desktop (Verknüpfung erstellen)“.

Keine Installation, kein Internet, keine Administratorrechte. Die App lädt nichts nach und sendet nichts. Der Fortschritt liegt im Browser dieses Rechners und dieses Benutzerkontos; wer einen anderen Browser nimmt, beginnt neu.

## Inhalte ändern

Einzige Quelle ist `content/inhaltsbasis.md`. Danach aus dem Wurzelordner:

```
python3 werkzeuge/daten_erzeugen.py      # schreibt app/daten/inhalt.js
node werkzeuge/unterlagen_erzeugen.js    # schreibt app/unterlagen/*.pdf (braucht Playwright mit Chromium)
node tests/pruefen.js                    # Schnelltest
```

`app/daten/inhalt.js` und die PDFs nie von Hand ändern.
