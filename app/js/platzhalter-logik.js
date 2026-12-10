/* Platzhalter-Logik für das Werkzeug „Daten schützen“.
 * Läuft vollständig lokal, speichert nichts, sendet nichts.
 * Automatisch: Mailadressen (MAIL_n), Webadressen (LINK_n), Telefonnummern (TELEFON_n).
 * Von Hand markiert: PERSON_n, ORT_n, SCHULE_n.
 * Browser: window.KI_PLATZHALTER, Node (Tests): module.exports.
 */
(function (global) {
  'use strict';

  var TYPEN = ['PERSON', 'ORT', 'SCHULE', 'MAIL', 'TELEFON', 'LINK'];
  var HAND = ['PERSON', 'ORT', 'SCHULE'];

  var RE_MAIL = /[A-Za-z0-9._%+-]+@(?:[A-Za-z0-9À-ɏ-]+\.)+[A-Za-z]{2,63}/g;
  // Webadresse mit Schema oder www., sonst Domain mit Pfad.
  var RE_LINK = /(?:https?:\/\/|www\.)[^\s<>"'„“]+|(?:[A-Za-z0-9À-ɏ-]+\.)+(?:de|com|net|org|info|eu|io|nrw|at|ch)(?:\/[^\s<>"'„“]*)?/gi;
  // Telefonnummer: +49 oder 0, danach Ziffern mit Leerzeichen, Schrägstrich, Bindestrich oder Klammern; mindestens 7 Ziffern.
  var RE_TELEFON = /(?:\+\d{2,3}|\(0\d{2,5}\)|0\d{2,5})[\s\/-]?\d[\d\s\/-]{4,}\d/g;
  var RE_VORHANDEN = /\b(PERSON|ORT|SCHULE|MAIL|TELEFON|LINK)_(\d+)\b/g;

  function neuerZustand(text) {
    var zaehler = {};
    TYPEN.forEach(function (t) { zaehler[t] = 0; });
    String(text || '').replace(RE_VORHANDEN, function (all, typ, n) {
      zaehler[typ] = Math.max(zaehler[typ], Number(n));
      return all;
    });
    return { zaehler: zaehler, zuordnung: {}, liste: [] };
  }

  function platzhalterFuer(zustand, typ, wert) {
    var k = typ + '\u0000' + String(wert).toLowerCase().replace(/[\s\/()-]/g, typ === 'TELEFON' ? '' : '$&');
    if (!zustand.zuordnung[k]) {
      zustand.zaehler[typ] += 1;
      var p = typ + '_' + zustand.zaehler[typ];
      zustand.zuordnung[k] = p;
      zustand.liste.push({ platzhalter: p, typ: typ, klarwert: wert });
    }
    return zustand.zuordnung[k];
  }

  function ziffern(s) { return (s.match(/\d/g) || []).length; }

  function ersetzen(text, zustand) {
    var t = String(text || '');
    zustand = zustand || neuerZustand(t);
    t = t.replace(RE_MAIL, function (m) { return platzhalterFuer(zustand, 'MAIL', m); });
    t = t.replace(RE_LINK, function (m) {
      if (/^(?:MAIL|LINK|TELEFON|PERSON|ORT|SCHULE)_\d+$/.test(m)) return m;
      var sauber = m.replace(/[.,;:!?)]+$/, '');
      return platzhalterFuer(zustand, 'LINK', sauber) + m.slice(sauber.length);
    });
    t = t.replace(RE_TELEFON, function (m, o, s) {
      var vor = o > 0 ? s[o - 1] : '';
      if (/[0-9A-Za-z_]/.test(vor)) return m;
      if (ziffern(m) < 7 || ziffern(m) > 15) return m;
      if (/^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}$/.test(m.trim())) return m; // Datum
      return platzhalterFuer(zustand, 'TELEFON', m.trim());
    });
    return { text: t, zustand: zustand };
  }

  function markieren(text, wert, typ, zustand) {
    wert = String(wert || '').trim();
    if (!wert || HAND.indexOf(typ) === -1) return { text: text, zustand: zustand, platzhalter: null };
    RE_VORHANDEN.lastIndex = 0;
    if (RE_VORHANDEN.test(wert)) { RE_VORHANDEN.lastIndex = 0; return { text: text, zustand: zustand, platzhalter: null }; }
    RE_VORHANDEN.lastIndex = 0;
    var p = platzhalterFuer(zustand, typ, wert);
    var esc = wert.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var re = new RegExp('(^|[^A-Za-z0-9À-ɏ_])' + esc + '(?=$|[^A-Za-z0-9À-ɏ_])', 'gi');
    return { text: text.replace(re, function (all, vor) { return vor + p; }), zustand: zustand, platzhalter: p };
  }

  function zurueckuebersetzen(text, zustand) {
    var map = {};
    zustand.liste.forEach(function (e) { map[e.platzhalter] = e.klarwert; });
    return String(text || '').replace(RE_VORHANDEN, function (all) {
      return Object.prototype.hasOwnProperty.call(map, all) ? map[all] : all;
    });
  }

  var api = { neuerZustand: neuerZustand, ersetzen: ersetzen, markieren: markieren, zurueckuebersetzen: zurueckuebersetzen, TYPEN: TYPEN, HAND: HAND };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.KI_PLATZHALTER = api;
})(typeof window !== 'undefined' ? window : this);
