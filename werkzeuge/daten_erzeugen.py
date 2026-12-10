"""Erzeugt app/daten/inhalt.js aus content/inhaltsbasis.md.

Aufruf aus dem Repository-Wurzelordner: python3 werkzeuge/daten_erzeugen.py
Die Inhaltsbasis ist die einzige Quelle. Dieses Skript erfindet nichts, es formt nur um.
Bricht mit Fehlermeldung ab, wenn ein erwarteter Abschnitt fehlt.
"""
import json
import re
import sys
from pathlib import Path

WURZEL = Path(__file__).resolve().parent.parent
QUELLE = WURZEL / "content" / "inhaltsbasis.md"
ZIEL = WURZEL / "app" / "daten" / "inhalt.js"

KENNZ = re.compile(r"\s*\(((?:Fakt|Einschätzung|Annahme|Formulierung)[^()]*(?:\([^()]*\)[^()]*)*)\)\s*$")


def fehler(text):
    sys.exit("Fehler: " + text)


def abschnitte(text):
    teile = re.split(r"^## ", text, flags=re.M)
    erg = {}
    for t in teile[1:]:
        kopf, _, rumpf = t.partition("\n")
        erg[kopf.strip()] = rumpf
    return erg


def feld(rumpf, name):
    m = re.search(r"^\*\*" + re.escape(name) + r":\*\*\s*(.*)$", rumpf, flags=re.M)
    return m.group(1).strip() if m else None


def liste_nach(rumpf, name, nummeriert=False):
    m = re.search(r"^\*\*" + re.escape(name) + r"(?:[^*]*:\*\*|\*\*[^\n]*:)\s*\n(.*?)(?=\n\*\*|\n## |\Z)", rumpf, flags=re.M | re.S)
    if not m:
        return None
    muster = r"^\d+\.\s+(.*)$" if nummeriert else r"^-\s+(.*)$"
    return [z.strip() for z in re.findall(muster, m.group(1), flags=re.M)]


def kennzeichnung(satz):
    m = KENNZ.search(satz)
    if not m:
        return {"text": satz, "kennzeichnung": None}
    return {"text": satz[: m.start()].rstrip(), "kennzeichnung": m.group(1)}


def frage_antwort(z):
    if "→" not in z:
        fehler("Frage ohne Lösung: " + z)
    f, _, a = z.partition("→")
    return f.strip(), a.strip()


def fachbegriffe(zeile):
    erg = []
    for teil in (zeile or "").split(";"):
        teil = teil.strip()
        if not teil:
            continue
        m = re.match(r"(.+?)\s*=\s*(.+?):\s*(.+)$", teil)
        if not m:
            fehler("Fachbegriff unlesbar: " + teil)
        erg.append({"de": m.group(1), "en": m.group(2), "erklaerung": m.group(3)})
    return erg


def tabelle(rumpf):
    zeilen = [z for z in rumpf.splitlines() if z.startswith("|")]
    if len(zeilen) < 3:
        return []
    return [[c.strip() for c in z.strip("|").split("|")] for z in zeilen[2:]]


def main():
    text = QUELLE.read_text(encoding="utf-8")
    ab = abschnitte(text)
    daten = {}

    titel = re.search(r"^# Inhaltsbasis (.+?) \(v([\d.]+)\)", text, flags=re.M)
    daten["meta"] = {"titel": titel.group(1), "inhaltsversion": titel.group(2),
                     "status": feld(text, "Status")}

    # Abschnitt 1: Rahmenfakten
    r1 = next(v for k, v in ab.items() if k.startswith("1. "))
    m = re.search(r"Stand der Prüfung: (\d{2}\.\d{2}\.\d{4})", r1)
    daten["rahmenfakten"] = {"stand": m.group(1) if m else None,
                             "zeilen": [{"aussage": z[0], "kennzeichnung": z[1], "quelle": z[2]} for z in tabelle(r1)]}

    # Abschnitt 2: Quellen
    r2 = next(v for k, v in ab.items() if k.startswith("2. "))
    daten["quellen"] = {m.group(1): m.group(2).strip() for m in re.finditer(r"^(\d+)\.\s+(.*)$", r2, flags=re.M)}

    # Block 0
    r0 = next(v for k, v in ab.items() if "Block 0" in k)
    titel0 = next(k for k in ab if "Block 0" in k).split(":", 1)[1].strip()
    faehigkeiten = [{"name": z[0], "worum": z[1], "vertieft": z[2]} for z in tabelle(r0)]
    fragen0 = []
    gruppe = None
    teil = r0.split("**Einstiegsfragen", 1)[1].split("**Auswertung", 1)[0]
    for z in teil.splitlines():
        g = re.match(r"^\*(.+)\*$", z.strip())
        if g:
            gruppe = g.group(1)
            continue
        q = re.match(r"^(\d+)\.\s+(.*)$", z.strip())
        if q:
            f, a = frage_antwort(q.group(2))
            fragen0.append({"id": "b0-q" + q.group(1), "faehigkeit": gruppe, "frage": f, "loesung": a})
    daten["block0"] = {"nr": 0, "titel": titel0, "motto": feld(r0, "Motto"), "bild": feld(r0, "Bild"), "zweck": feld(r0, "Zweck"),
                       "faehigkeiten": faehigkeiten, "fragen": fragen0, "auswertung": feld(r0, "Auswertung")}

    # Blöcke 1 bis 7
    bloecke = []
    for kopf, rumpf in ab.items():
        m = re.match(r"\d+\. Block (\d+): (.+)$", kopf)
        if not m or m.group(1) == "0":
            continue
        nr = int(m.group(1))
        b = {"nr": nr, "titel": m.group(2).strip(), "lernziele": feld(rumpf, "Lernziele"),
             "motto": feld(rumpf, "Motto"), "bild": feld(rumpf, "Bild"), "hinweis": feld(rumpf, "Hinweis"),
             "fachbegriffe": fachbegriffe(feld(rumpf, "Fachbegriffe")),
             "kurzinhalt": [kennzeichnung(s) for s in (liste_nach(rumpf, "Kurzinhalt") or [])],
             "merksaetze": liste_nach(rumpf, "Merksätze", True) or [],
             "elternhinweis": feld(rumpf, "Elternhinweis"),
             "selbsttest": []}
        for i, z in enumerate(liste_nach(rumpf, "Selbsttest", True) or [], 1):
            f, a = frage_antwort(z)
            b["selbsttest"].append({"id": "b%d-q%d" % (nr, i), "frage": f, "loesung": a})
        chat = liste_nach(rumpf, "Chatfragen") or []
        if len(chat) != len(b["kurzinhalt"]):
            fehler("Block %d: %d Chatfragen für %d Punkte im Kurzinhalt" % (nr, len(chat), len(b["kurzinhalt"])))
        for k, f in zip(b["kurzinhalt"], chat):
            k["frage"] = None if f == "…" else f
        vorl = liste_nach(rumpf, "Lern-Vorlagen")
        if vorl:
            b["vorlagen"] = []
            for v in vorl:
                vm = re.match(r"(L\d+)\s+(.+?):\s*„(.+)“$", v)
                if not vm:
                    fehler("Vorlage unlesbar: " + v)
                b["vorlagen"].append({"id": vm.group(1), "titel": vm.group(2), "text": vm.group(3)})
        for pflicht in ("lernziele", "motto", "bild", "elternhinweis"):
            if not b[pflicht]:
                fehler("Block %d ohne %s" % (nr, pflicht))
        if not (b["kurzinhalt"] and b["merksaetze"] and b["selbsttest"] and b["fachbegriffe"]):
            fehler("Block %d unvollständig" % nr)
        bloecke.append(b)
    bloecke.sort(key=lambda b: b["nr"])
    daten["bloecke"] = bloecke

    # Werkzeuge
    r11 = next(v for k, v in ab.items() if k.startswith("11. "))
    unter = dict((k.strip(), v) for k, v in (t.partition("\n")[::2] for t in re.split(r"^### ", r11, flags=re.M)[1:]))
    t1 = next(v for k, v in unter.items() if k.startswith("11.1"))
    daten["datenschutz_text"] = t1.strip()
    t2 = next(v for k, v in unter.items() if k.startswith("11.2"))
    schritte = []
    for q in re.findall(r"^\d+\.\s+(.*)$", t2, flags=re.M):
        f, _, rest = q.partition(" Ja → ")
        schritte.append({"frage": f.strip(), "ergebnis": rest.strip()})
    sonst = re.search(r"^Sonst → (.*)$", t2, flags=re.M)
    daten["chatcheck"] = {"schritte": schritte, "sonst": sonst.group(1).strip() if sonst else None}
    t3 = next(v for k, v in unter.items() if k.startswith("11.3"))
    mythen = []
    for m in re.finditer(r"^- (m\d+) (richtig|falsch): „(.+?)“ (?:Richtig|Einschätzung): (.*)$", t3, flags=re.M):
        mythen.append({"id": m.group(1), "stimmt": m.group(2) == "richtig", "aussage": m.group(3), "erklaerung": m.group(4)})
    if len(mythen) < 5:
        fehler("Mythen-Check unvollständig")
    daten["mythen"] = mythen

    # Kernbegriffe
    r12 = next(v for k, v in ab.items() if k.startswith("12. "))
    kern = {}
    for z in re.findall(r"^- (b\d-q\d+) \| (.*)$", r12, flags=re.M):
        fid, rest = z
        teile = [t.strip() for t in rest.split("|")]
        gruppen = []
        fehl = []
        for t in teile:
            if t.startswith("Kern:"):
                for g in re.finditer(r"([^;()]+?)\s*\(([^()]*)\)", t[5:]):
                    gruppen.append({"name": g.group(1).strip(), "begriffe": [b.strip() for b in g.group(2).split(",") if b.strip()]})
            elif t.startswith("Fehlvorstellung:"):
                fehl = [b.strip() for b in t[16:].split(",") if b.strip()]
        kern[fid] = {"kern": gruppen, "fehlvorstellungen": fehl}
    alle_ids = [f["id"] for f in fragen0] + [f["id"] for b in bloecke for f in b["selbsttest"]]
    fehlend = [i for i in alle_ids if i not in kern]
    if fehlend:
        fehler("Kernbegriffe fehlen für " + ", ".join(fehlend))
    daten["kernbegriffe"] = kern

    js = ("/* Erzeugt aus content/inhaltsbasis.md mit werkzeuge/daten_erzeugen.py. Nicht von Hand ändern. */\n"
          "window.KI_DATEN = " + json.dumps(daten, ensure_ascii=False, indent=1) + ";\n")
    ZIEL.parent.mkdir(parents=True, exist_ok=True)
    ZIEL.write_text(js, encoding="utf-8")
    print("geschrieben:", ZIEL.relative_to(WURZEL), "Blöcke:", len(bloecke), "Fragen:", len(alle_ids))


if __name__ == "__main__":
    main()
