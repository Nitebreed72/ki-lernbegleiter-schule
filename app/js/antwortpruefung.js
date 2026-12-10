/* Antwortprüfung für Selbsttest und Block 0.
 * Offline und ohne KI: Plausibilitätsprüfung vor dem Aufdecken, Begriffsvergleich danach.
 * Keine Bedeutungsprüfung. Verneinungen („nicht X“) werden nicht erkannt.
 * Browser: window.KI_ANTWORT, Node (Tests): module.exports.
 */
(function (global) {
  'use strict';

  var STOPPWOERTER = ('der die das den dem des ein eine einer einen einem eines und oder aber nicht kein keine ist sind war '
    + 'wird werden wurde mit von vom zu zum zur im in an am auf aus bei für fuer über ueber unter durch als auch nur noch '
    + 'so wie was wer wo es er sie ich du man sich dass daß wenn dann weil denn da hier dort sehr mehr weniger ja nein '
    + 'halt eben mal also dies diese dieser dieses jede jeder jedes alle alles etwas nichts viel viele immer schon').split(' ');

  function normalisieren(s) {
    return String(s || '').toLowerCase()
      .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function tokens(s) {
    var n = normalisieren(s);
    return n ? n.split(' ') : [];
  }

  // Wörter: Token mit mindestens einem Buchstaben oder einer Ziffer (im Originaltext gezählt).
  function woerter(s) {
    return String(s || '').split(/\s+/).filter(function (w) { return /[0-9A-Za-zÀ-ɏ]/.test(w); }).length;
  }

  // Mindestwortzahl: Hälfte der Lösung ohne Klammerzusätze, mindestens 2, höchstens 8.
  function mindestWoerter(loesung) {
    var n = woerter(String(loesung || '').replace(/\([^)]*\)/g, ' '));
    return Math.max(2, Math.min(8, Math.ceil(n / 2)));
  }

  function istInhaltswort(t) {
    return (t.length >= 3 || /\d/.test(t)) && STOPPWOERTER.indexOf(t) === -1;
  }

  /* Plausibilität vor dem Aufdecken. Gibt { ok, grund, anzahl, minimum } zurück.
   * Prüft: Mindestwortzahl, Wiederholungen, Buchstabensalat, abgeschriebene Frage. */
  function plausibel(antwort, frage, loesung) {
    var minimum = mindestWoerter(loesung);
    var t = tokens(antwort);
    var anzahl = woerter(antwort);
    var erg = { ok: false, grund: '', anzahl: anzahl, minimum: minimum };
    if (anzahl < minimum) {
      erg.grund = anzahl + ' von mindestens ' + minimum + ' Wörtern.';
      return erg;
    }
    var haeufig = {};
    t.forEach(function (w) { haeufig[w] = (haeufig[w] || 0) + 1; });
    var verschieden = Object.keys(haeufig).length;
    if (t.length >= 3 && verschieden < Math.ceil(t.length * 0.6)) {
      erg.grund = 'Zu viele Wiederholungen. Schreib deine Antwort in eigenen Worten.';
      return erg;
    }
    var buchstabenWoerter = t.filter(function (w) { return /^[a-z]{4,}$/.test(w); });
    var ohneVokal = buchstabenWoerter.filter(function (w) { return !/[aeiouy]/.test(w); });
    var gleicheZeichen = t.filter(function (w) { return /^(.)\1{2,}$/.test(w); });
    if (ohneVokal.length + gleicheZeichen.length > 0 && (ohneVokal.length + gleicheZeichen.length) >= Math.ceil(t.length * 0.3)) {
      erg.grund = 'Das sieht nicht nach Wörtern aus. Schreib eine kurze Antwort in ganzen Wörtern.';
      return erg;
    }
    var inhalt = t.filter(istInhaltswort);
    if (!inhalt.length) {
      erg.grund = 'Nur Füllwörter. Nenne mindestens einen Fachbegriff oder eine Aussage.';
      return erg;
    }
    var fragWoerter = tokens(frage);
    var neu = inhalt.filter(function (w) { return fragWoerter.indexOf(w) === -1; });
    if (!neu.length) {
      erg.grund = 'Das steht schon in der Frage. Was ist deine Antwort darauf?';
      return erg;
    }
    erg.ok = true;
    return erg;
  }

  // Ein Begriff passt, wenn er als ganzes Token (kurze Begriffe bis 3 Zeichen)
  // oder als Wortanfang (längere Begriffe) bzw. als Wortfolge vorkommt.
  function begriffPasst(normText, toks, begriff) {
    var b = normalisieren(begriff);
    if (!b) return false;
    if (b.indexOf(' ') !== -1) {
      // Wortfolge: Anfang an Wortgrenze; endet sie auf ein kurzes Wort, auch das Ende an Wortgrenze.
      var letztes = b.split(' ').pop();
      return (' ' + normText + ' ').indexOf(' ' + b + (letztes.length <= 3 ? ' ' : '')) !== -1;
    }
    if (b.length <= 3) return toks.indexOf(b) !== -1;
    return toks.some(function (t) { return t.indexOf(b) === 0; });
  }

  /* Begriffsvergleich nach dem Aufdecken.
   * stufe: 'richtung' (mindestens die Hälfte der Kerngruppen), 'teilweise' (mindestens eine), 'keine'. */
  function vergleichen(antwort, eintrag) {
    var normText = normalisieren(antwort);
    var toks = normText ? normText.split(' ') : [];
    var gefunden = [], fehlend = [];
    (eintrag && eintrag.kern || []).forEach(function (g) {
      var treffer = g.begriffe.some(function (b) { return begriffPasst(normText, toks, b); });
      (treffer ? gefunden : fehlend).push(g.name);
    });
    var fehlvorstellungen = (eintrag && eintrag.fehlvorstellungen || []).filter(function (b) { return begriffPasst(normText, toks, b); });
    var gesamt = gefunden.length + fehlend.length;
    var stufe = 'keine';
    if (gesamt && gefunden.length >= Math.ceil(gesamt / 2)) stufe = 'richtung';
    else if (gefunden.length) stufe = 'teilweise';
    return { stufe: stufe, gefunden: gefunden, fehlend: fehlend, gesamt: gesamt, fehlvorstellungen: fehlvorstellungen };
  }

  var api = {
    normalisieren: normalisieren, woerter: woerter, mindestWoerter: mindestWoerter,
    plausibel: plausibel, vergleichen: vergleichen
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.KI_ANTWORT = api;
})(typeof window !== 'undefined' ? window : this);
