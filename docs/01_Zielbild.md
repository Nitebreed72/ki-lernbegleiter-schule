# Zielbild

Stand 10.12.2026, Entwurf.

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
- Architektur wie Vorgängerversion: `file://`, Daten als `.js`-Dateien, Fortschritt in `localStorage`, kein Login, kein Server.
- Neutrales Design ohne Bezug zu einer Organisation.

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
| S10 | Fragen-Check | KANN |

## Nicht-Ziele

Keine KI im Programm, kein Chat, kein Login, keine Erfassung von Ergebnissen, keine Bewertung von Personen, keine Produktempfehlung.
