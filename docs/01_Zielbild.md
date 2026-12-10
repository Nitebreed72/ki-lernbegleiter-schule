# Zielbild

Stand 10.12.2026, App-Version 0.3.0.

## Zweck

Jugendliche ab 15 lernen zu Hause, KI sinnvoll, ehrlich und sicher zu nutzen: verstehen, wie Sprachmodelle arbeiten, mit KI lernen statt abschreiben, Regeln der Schule kennen, Antworten prüfen, Daten schützen, Fakes erkennen, Chatbots als Gesprächspartner einordnen.

## Nutzer

- Schülerinnen und Schüler ab 15, Gymnasium NRW (auch bilingual)
- Eltern als Begleitung (Elternhinweis je Block, Elternhandout)

## Entscheidungen (10.12.2026, Auftraggeber)

- Eigenes privates Repository ohne Historie der Vorgängerversion. Übernommen wird nur bereinigter Programmcode, keine Inhalte.
- Einsatz: Selbstlernen, Eltern begleiten.
- NRW, bilinguales Gymnasium. Englische Teile nur nach ausdrücklicher Entscheidung.
- Kein Export von Ergebnissen.
- Fachliche und pädagogische Gegenlese durch die Eltern.
- Themen: Block 0 Wo stehe ich, 1 Wie ein Sprachmodell tickt, 2 Gut fragen und mit KI lernen, 3 Hausaufgaben, Referate, Prüfungen, 4 Prüfen statt glauben, 5 Meine Daten und die Daten anderer, 6 Fakes und Betrug, 7 KI als Freund?
- Einzelplatz: ein Rechner, Start per Doppelklick auf `app/index.html` (`file://`), keine Installation, kein Team-Betrieb.
- Daten als `.js`-Datei, erzeugt aus der Inhaltsbasis (`werkzeuge/daten_erzeugen.py`). Fortschritt in `localStorage` (Präfix `ki-lernapp:`), kein Login, kein Server.
- Titel „KI Lernapp“, neue Mottos, englische Fachbegriffe je Block und Glossar, Lernfolien je Block und Elternhandout als PDF (`werkzeuge/unterlagen_erzeugen.js`).
- Neutrales Design ohne Bezug zu einer Organisation. Gestaltung „Chatverlauf“ (Entscheidung 10.12.2026): Blockliste links wie eine Chatliste, jeder Block als Gespräch zwischen „Du“ und „Lernapp“, Etiketten Fakt/Einschätzung, Stempel „Merken“. Lernfolien im selben Stil, nur flächige Farben (keine Farbverläufe, weil manche PDF-Betrachter sie dunkel darstellen).

## Funktionen

| Nr. | Funktion | Priorität |
|---|---|---|
| S1 | Startseite mit Lernpfad und Fortschritt | MUSS |
| S2 | Blockseite: Lernziele, Kurzinhalt, Merksätze, Elternhinweis, Link auf Lernfolien | MUSS |
| S3 | Selbsttest mit Antwortfeld, Plausibilitätsprüfung und Begriffsabgleich | MUSS |
| S4 | Block 0 Wo stehe ich | MUSS |
| S5 | Frage-Baukasten mit Lern-Vorlagen | MUSS |
| S6 | Daten schützen (Platzhalter) | MUSS |
| S7 | Darf das in den Chat? | SOLL |
| S8 | Mythen-Check | SOLL |
| S9 | Elternseite: Überblick, Altersgrenzen mit Datum, Hilfsangebote | MUSS |
| S10 | Fragen-Check | KANN, nicht umgesetzt |
| S11 | Glossar Deutsch/Englisch | MUSS |
| S12 | Lernfolien je Block, Elternhandout (PDF) | MUSS |

## Nicht-Ziele

Keine KI im Programm, kein echter Chat (die Chat-Darstellung besteht aus vorab geschriebenen Texten der Inhaltsbasis), kein Login, keine Erfassung von Ergebnissen, keine Bewertung von Personen, keine Produktempfehlung.
