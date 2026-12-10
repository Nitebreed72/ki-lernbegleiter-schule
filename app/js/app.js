/* KI Lernapp
 * Vanilla JavaScript, keine externen Ressourcen, keine Netzwerkzugriffe.
 * Texte werden ausschließlich per textContent gesetzt.
 */
(function () {
  'use strict';

  var APP = {
    version: '0.2.0',
    stand: '10.12.2026',
    modell: 'Claude Opus 5.5',
    hersteller: 'Anthropic'
  };

  var DATEN = window.KI_DATEN || {};
  var BLOECKE = DATEN.bloecke || [];
  var B0 = DATEN.block0 || { fragen: [], faehigkeiten: [] };
  var aufraeumen = null; // Ansichten mit Eingaben setzen hier ihre Leer-Funktion

  /* ---------- Hilfsfunktionen ---------- */

  function el(tag, attrs, kinder) {
    var e = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'text') e.textContent = v;
        else if (k === 'class') e.className = v;
        else if (k.indexOf('on') === 0 && typeof v === 'function') e.addEventListener(k.slice(2), v);
        else e.setAttribute(k, v === true ? '' : String(v));
      });
    }
    (kinder || []).forEach(function (k) {
      if (k === null || k === undefined || k === false) return;
      e.appendChild(typeof k === 'string' ? document.createTextNode(k) : k);
    });
    return e;
  }

  function zweistellig(n) { return (n < 10 ? '0' : '') + n; }

  function quelleText(s) {
    return String(s || '').replace(/\bQ(\d+)\b/g, 'Quelle $1').replace(/Quelle (\d+) bis Q(\d+)/g, 'Quellen $1 bis $2');
  }

  var speicher = {
    praefix: 'ki-lernapp:',
    lesen: function (k, standard) {
      try { var w = window.localStorage.getItem(this.praefix + k); return w === null ? standard : JSON.parse(w); }
      catch (e) { return standard; }
    },
    schreiben: function (k, v) {
      try { window.localStorage.setItem(this.praefix + k, JSON.stringify(v)); return true; }
      catch (e) { return false; }
    },
    loeschenAlle: function () {
      try {
        var weg = [];
        for (var i = 0; i < window.localStorage.length; i++) {
          var k = window.localStorage.key(i);
          if (k && k.indexOf(this.praefix) === 0) weg.push(k);
        }
        weg.forEach(function (k) { window.localStorage.removeItem(k); });
        return true;
      } catch (e) { return false; }
    }
  };

  var fortschritt = {
    antworten: function () { return speicher.lesen('antworten', {}); },
    antwort: function (id) { return this.antworten()[id] || null; },
    setze: function (id, wert) {
      var a = this.antworten();
      if (wert) a[id] = wert; else delete a[id];
      return speicher.schreiben('antworten', a);
    },
    gelesen: function (nr) { return !!speicher.lesen('gelesen', {})[nr]; },
    setzeGelesen: function (nr, wert) {
      var g = speicher.lesen('gelesen', {});
      if (wert) g[nr] = true; else delete g[nr];
      return speicher.schreiben('gelesen', g);
    }
  };

  function blockNachNr(nr) {
    for (var i = 0; i < BLOECKE.length; i++) if (BLOECKE[i].nr === nr) return BLOECKE[i];
    return null;
  }

  function zaehle(fragen) {
    var g = 0, n = 0;
    fragen.forEach(function (f) {
      var a = fortschritt.antwort(f.id);
      if (a === 'gewusst') g++; else if (a === 'nicht_gewusst') n++;
    });
    return { gewusst: g, nicht: n, offen: fragen.length - g - n, gesamt: fragen.length };
  }

  function textfeld(tag, attrs) {
    // Ohne Rechtschreibprüfung: Die erweiterte Prüfung mancher Browser sendet Text an Online-Dienste.
    var a = { spellcheck: 'false', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off',
      'data-gramm': 'false', 'data-gramm_editor': 'false', 'data-enable-grammarly': 'false' };
    Object.keys(attrs || {}).forEach(function (k) { a[k] = attrs[k]; });
    return el(tag, a);
  }

  function kopieren(text, statusEl, ersatzFeld) {
    function rueckfall() {
      if (ersatzFeld) { ersatzFeld.focus(); ersatzFeld.select(); }
      statusEl.textContent = 'Automatisches Kopieren geht hier nicht. Der Text ist markiert: Strg+C drücken.';
    }
    if (!text) { statusEl.textContent = 'Es gibt noch nichts zu kopieren.'; return; }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { statusEl.textContent = 'In die Zwischenablage kopiert.'; }, rueckfall);
      } else rueckfall();
    } catch (e) { rueckfall(); }
  }

  function etikett(k) {
    if (!k) return null;
    var cls = /^Fakt/.test(k) ? 'etikett etikett-fakt' : /^Einsch/.test(k) ? 'etikett etikett-einschaetzung' : 'etikett';
    return el('span', { class: cls, text: quelleText(k) });
  }

  function kasten(art, titel, kinder) {
    return el('div', { class: 'kasten kasten-' + art }, [el('p', { class: 'kasten-titel', text: titel })].concat(kinder));
  }

  function unterlagenLink(datei, text) {
    return el('a', { class: 'knopf', href: 'unterlagen/' + datei, target: '_blank', rel: 'noopener', text: text });
  }

  /* ---------- Startseite ---------- */

  function ansichtStart() {
    var karten = el('ul', { class: 'karten' });
    var z0 = zaehle(B0.fragen);
    karten.appendChild(blockKarte(0, B0.titel, B0.motto, z0, '#/block/0'));
    BLOECKE.forEach(function (b) {
      karten.appendChild(blockKarte(b.nr, b.titel, b.motto, zaehle(b.selbsttest), '#/block/' + b.nr));
    });
    return [
      el('div', { class: 'start-kopf' }, [
        el('h1', null, ['KI sinnvoll nutzen, ', el('span', { class: 'markiert', text: 'ohne sich selbst auszutricksen' })]),
        el('p', { class: 'einleitung', text: 'Acht kurze Blöcke zu KI im Schulalltag: wie Sprachmodelle arbeiten, wie du mit KI lernst statt abschreibst, was in der Schule gilt, wie du Antworten prüfst, deine Daten schützt, Fakes erkennst und Chatbots einordnest.' }),
        el('p', { text: 'Fang mit Block 0 an, wenn du wissen willst, wo du stehst. Block 1 zuerst, danach in beliebiger Reihenfolge. Jeder Block dauert etwa 20 bis 30 Minuten.' })
      ]),
      karten,
      kasten('eltern', 'Für Eltern', [el('p', null, ['Jeder Block endet mit einem Elternhinweis und einer Gesprächsfrage. Überblick, Altersgrenzen der KI-Dienste und Hilfsangebote: ', el('a', { href: '#/eltern', text: 'Seite für Eltern' }), '.'])])
    ];
  }

  function blockKarte(nr, titel, motto, z, href) {
    var anteil = z.gesamt ? Math.round(100 * z.gewusst / z.gesamt) : 0;
    return el('li', { class: 'karte' }, [
      el('div', { class: 'karte-bild' }, [el('img', { src: 'bilder/block' + nr + '.svg', alt: '', width: '640', height: '400' })]),
      el('span', { class: 'nummer', text: 'Block ' + nr }),
      el('h3', null, [el('a', { href: href, text: titel })]),
      el('p', { class: 'motto', text: motto }),
      el('p', { class: 'sekundaer', text: z.gewusst + ' von ' + z.gesamt + ' Testfragen gewusst' + (nr && fortschritt.gelesen(nr) ? ' · gelesen' : '') }),
      el('div', { class: 'balken', role: 'img', 'aria-label': anteil + ' Prozent gewusst' }, [el('span', { style: null })])
    ]);
  }

  /* ---------- Blockseite ---------- */

  function ansichtBlock(nr) {
    var b = blockNachNr(nr);
    if (!b) return ansichtNichtGefunden();
    var teile = [
      el('div', { class: 'kopf' }, [
        el('div', null, [
          el('p', { class: 'sekundaer', text: 'Block ' + b.nr + ' von ' + BLOECKE.length }),
          el('h1', { text: b.titel }),
          el('p', { class: 'motto', text: b.motto }),
          el('p', { class: 'einleitung' }, [el('strong', { text: 'Ziel: ' }), b.lernziele])
        ]),
        bild(b.nr, b.bild)
      ])
    ];
    if (b.hinweis) teile.push(kasten('hinweis', 'Hinweis', [el('p', { text: b.hinweis })]));
    teile.push(el('h2', { text: 'Das Wichtigste' }));
    teile.push(el('ul', { class: 'inhaltsliste' }, b.kurzinhalt.map(function (k) {
      return el('li', null, [k.text, etikett(k.kennzeichnung)]);
    })));
    teile.push(el('p', { class: 'sekundaer', text: 'Fakt: belegbar, Quelle siehe „Über“. Einschätzung: begründete Meinung der Autoren.' }));
    if (b.vorlagen) {
      teile.push(el('h2', { text: 'Lern-Vorlagen' }));
      teile.push(el('p', null, ['Zum Kopieren oder im ', el('a', { href: '#/baukasten', text: 'Frage-Baukasten' }), ' einfügen. Eckige Klammern durch deine Angaben ersetzen.']));
      teile.push(vorlagenListe(b.vorlagen));
    }
    teile.push(el('h2', { text: 'Fachbegriffe' }));
    teile.push(begriffeTabelle(b.fachbegriffe));
    teile.push(el('h2', { text: 'Merksätze' }));
    teile.push(el('ol', { class: 'merksaetze' }, b.merksaetze.map(function (m) { return el('li', null, [el('span', { text: m })]); })));
    teile.push(kasten('eltern', 'Elternhinweis', [el('p', { text: b.elternhinweis })]));

    var gelesenKnopf = el('button', { type: 'button', 'aria-pressed': fortschritt.gelesen(nr) ? 'true' : 'false', text: 'Als gelesen markieren' });
    gelesenKnopf.addEventListener('click', function () {
      var neu = !fortschritt.gelesen(nr);
      fortschritt.setzeGelesen(nr, neu);
      gelesenKnopf.setAttribute('aria-pressed', neu ? 'true' : 'false');
    });
    teile.push(el('div', { class: 'werkzeugleiste' }, [
      el('a', { class: 'knopf primaer', href: '#/block/' + nr + '/selbsttest', text: 'Selbsttest (' + b.selbsttest.length + ' Fragen)' }),
      unterlagenLink('Block_' + zweistellig(nr) + '_Lernfolien.pdf', 'Lernfolien (PDF)'),
      gelesenKnopf
    ]));
    teile.push(blaettern(nr));
    return teile;
  }

  function bild(nr, alt) {
    return el('figure', { class: 'bild' }, [el('img', { src: 'bilder/block' + nr + '.svg', alt: alt || '', width: '640', height: '400' })]);
  }

  function blaettern(nr) {
    var vor = nr > 0 ? el('a', { href: '#/block/' + (nr - 1), text: '← Block ' + (nr - 1) }) : el('span');
    var nach = blockNachNr(nr + 1) ? el('a', { href: '#/block/' + (nr + 1), text: 'Block ' + (nr + 1) + ' →' }) : el('a', { href: '#/', text: 'Zum Lernpfad' });
    return el('nav', { class: 'blaettern', 'aria-label': 'Blättern' }, [vor, nach]);
  }

  function begriffeTabelle(liste) {
    return el('table', null, [
      el('thead', null, [el('tr', null, [el('th', { text: 'Deutsch' }), el('th', { text: 'Englisch' }), el('th', { text: 'Bedeutung' })])]),
      el('tbody', null, liste.map(function (f) {
        return el('tr', null, [el('td', { text: f.de }), el('td', { lang: 'en', text: f.en }), el('td', { text: f.erklaerung })]);
      }))
    ]);
  }

  function vorlagenListe(vorlagen) {
    return el('div', null, vorlagen.map(function (v) {
      var status = el('span', { class: 'sekundaer', role: 'status' });
      var text = el('p', { class: 'vorschau', text: v.text });
      return el('div', { class: 'kasten' }, [
        el('p', { class: 'kasten-titel', text: v.id + ' ' + v.titel }), text,
        el('div', { class: 'werkzeugleiste' }, [el('button', { type: 'button', text: 'Kopieren', onclick: function () { kopieren(v.text, status, null); } }), status])
      ]);
    }));
  }

  /* ---------- Selbsttest und Block 0 ---------- */

  function fragenListe(fragen, beiAenderung) {
    var A = window.KI_ANTWORT;
    var liste = el('ol', { class: 'fragen' });
    var STUFEN = { richtung: 'Richtung stimmt.', teilweise: 'Teilweise.', keine: 'Kein Kernbegriff gefunden. Vermutlich eine andere Richtung oder andere Worte.' };

    function karte(f, index) {
      var kb = (DATEN.kernbegriffe || {})[f.id] || null;
      var feldId = 'antwort-' + f.id, loesungId = 'loesung-' + f.id, zaehlerId = 'zaehler-' + f.id;
      var feld = textfeld('textarea', { id: feldId, rows: '3', 'aria-describedby': zaehlerId });
      var zaehler = el('p', { class: 'sekundaer', id: zaehlerId, 'aria-live': 'polite' });
      var eigene = el('p');
      var abgleich = el('div', { class: 'abgleich', role: 'status' });
      var loesung = el('div', { id: loesungId, hidden: true }, [
        el('div', { class: 'vergleich' }, [
          el('div', null, [el('p', { class: 'vergleich-titel', text: 'Deine Antwort' }), eigene]),
          el('div', { class: 'loesung' }, [el('p', { class: 'vergleich-titel', text: 'Lösung' }), el('p', { text: f.loesung })])
        ]), abgleich
      ]);
      var aufdecken = el('button', { type: 'button', class: 'primaer', 'aria-controls': loesungId, text: 'Mit Lösung vergleichen' });
      var weissNicht = el('button', { type: 'button', 'aria-controls': loesungId, text: 'Weiß ich nicht' });
      var bewertung = el('div', { class: 'werkzeugleiste', role: 'group', 'aria-label': 'Selbsteinschätzung', hidden: true });
      var status = el('span', { class: 'frage-status' });
      var rueckfrage = el('p', { class: 'sekundaer', role: 'status' });
      var stufe = null, bestaetigt = false;

      function pruefen() {
        var r = A.plausibel(feld.value, f.frage, f.loesung);
        aufdecken.disabled = !r.ok;
        zaehler.textContent = r.ok ? 'Du kannst jetzt vergleichen.' : r.grund + ' Danach lässt sich die Lösung aufdecken.';
      }
      function zeigen(text, weissEsNicht) {
        eigene.textContent = text || '(keine eigene Antwort)';
        loesung.hidden = false; bewertung.hidden = false;
        feld.readOnly = true; aufdecken.hidden = true; weissNicht.hidden = true; zaehler.textContent = '';
        if (weissEsNicht) { stufe = 'weiss_nicht'; return; }
        var v = A.vergleichen(text, kb);
        stufe = v.stufe;
        var k = [el('p', null, [el('strong', { text: 'Begriffsabgleich: ' }), STUFEN[v.stufe] + ' ' + v.gefunden.length + ' von ' + v.gesamt + ' Kernpunkten genannt.'])];
        if (v.gefunden.length) k.push(el('p', { text: 'Genannt: ' + v.gefunden.join(', ') + '.' }));
        if (v.fehlend.length) k.push(el('p', { text: 'Fehlt: ' + v.fehlend.join(', ') + '.' }));
        if (v.fehlvorstellungen.length) k.push(el('p', { class: 'warnung', text: 'In deiner Antwort steckt ein Begriff einer typischen Fehlvorstellung („' + v.fehlvorstellungen.join('“, „') + '“). Vergleiche genau mit der Lösung.' }));
        k.push(el('p', { class: 'sekundaer', text: 'Die App vergleicht nur Wörter, nicht die Bedeutung. „Nicht X“ erkennt sie nicht. Ob du es gewusst hast, entscheidest du.' }));
        abgleich.replaceChildren.apply(abgleich, k);
      }
      function setze(wert) { fortschritt.setze(f.id, wert); aktualisieren(); if (beiAenderung) beiAenderung(); }
      var kJa = el('button', { type: 'button', text: 'Gewusst' });
      var kNein = el('button', { type: 'button', text: 'Nicht gewusst' });
      kJa.addEventListener('click', function () {
        if (fortschritt.antwort(f.id) === 'gewusst') { setze(null); return; }
        if (stufe === 'keine' && !bestaetigt) {
          bestaetigt = true; kJa.textContent = 'Trotzdem gewusst';
          rueckfrage.textContent = 'Die App hat keinen Kernpunkt gefunden. Steht in deiner Antwort wirklich dasselbe wie in der Lösung? Dann noch einmal klicken.';
          return;
        }
        rueckfrage.textContent = ''; setze('gewusst');
      });
      kNein.addEventListener('click', function () { rueckfrage.textContent = ''; setze(fortschritt.antwort(f.id) === 'nicht_gewusst' ? null : 'nicht_gewusst'); });
      bewertung.appendChild(el('span', { class: 'sekundaer', text: 'Selbst einschätzen:' }));
      bewertung.appendChild(kJa); bewertung.appendChild(kNein);
      function aktualisieren() {
        var a = fortschritt.antwort(f.id);
        kJa.setAttribute('aria-pressed', a === 'gewusst' ? 'true' : 'false');
        kNein.setAttribute('aria-pressed', a === 'nicht_gewusst' ? 'true' : 'false');
        if (a === 'gewusst') kJa.textContent = 'Gewusst';
        status.textContent = a === 'gewusst' ? 'Gewusst' : a === 'nicht_gewusst' ? 'Nicht gewusst' : 'Offen';
      }
      feld.addEventListener('input', pruefen);
      aufdecken.addEventListener('click', function () { if (A.plausibel(feld.value, f.frage, f.loesung).ok) zeigen(feld.value.trim(), false); });
      weissNicht.addEventListener('click', function () { zeigen('', true); setze('nicht_gewusst'); });
      pruefen(); aktualisieren();
      return el('li', { class: 'frage' }, [
        el('div', { class: 'frage-kopf' }, [el('p', { class: 'frage-text', text: (index + 1) + '. ' + f.frage }), status]),
        el('label', { for: feldId }, ['Deine Antwort ', el('span', { class: 'sekundaer', text: '(wird nicht gespeichert)' })]),
        feld, zaehler,
        el('div', { class: 'werkzeugleiste' }, [aufdecken, weissNicht]),
        loesung, bewertung, rueckfrage
      ]);
    }
    function aufbauen() {
      liste.replaceChildren.apply(liste, fragen.map(karte));
      if (beiAenderung) beiAenderung();
    }
    aufbauen();
    return { element: liste, aufbauen: aufbauen };
  }

  function testSeite(titel, einleitung, fragen, zusatz, nr) {
    var auswertung = el('p', { class: 'auswertung', role: 'status', 'aria-live': 'polite' });
    var zusatzFeld = el('div');
    function auswerten() {
      var z = zaehle(fragen);
      auswertung.textContent = z.gewusst + ' von ' + z.gesamt + ' gewusst, ' + z.nicht + ' nicht gewusst, ' + z.offen + ' offen.';
      if (zusatz) zusatz(zusatzFeld);
    }
    var liste = fragenListe(fragen, auswerten);
    var reset = el('button', { type: 'button', text: 'Ergebnis zurücksetzen', onclick: function () {
      fragen.forEach(function (f) { fortschritt.setze(f.id, null); });
      liste.aufbauen();
    } });
    return [
      el('h1', { text: titel }),
      el('p', { text: einleitung }),
      el('div', { class: 'werkzeugleiste' }, [reset]),
      auswertung, liste.element, zusatzFeld, blaettern(nr)
    ];
  }

  function ansichtSelbsttest(nr) {
    var b = blockNachNr(nr);
    if (!b) return ansichtNichtGefunden();
    return testSeite('Selbsttest: ' + b.titel,
      'Erst eine eigene Antwort schreiben, dann mit der Lösung vergleichen. Deine Antwort wird nicht gespeichert, nur deine Einschätzung „gewusst“ oder „nicht gewusst“ bleibt in diesem Browser. Keine Noten.',
      b.selbsttest, null, nr);
  }

  function ansichtBlock0() {
    var fragen = B0.fragen;
    function empfehlung(feld) {
      var kinder = [el('h2', { text: 'Deine Auswertung' })];
      var offen = zaehle(fragen).offen;
      if (offen) { kinder.push(el('p', { class: 'sekundaer', text: 'Noch ' + offen + ' Fragen offen. Die Empfehlung erscheint, wenn alle beantwortet sind.' })); }
      else {
        var empf = [];
        B0.faehigkeiten.forEach(function (fa) {
          var eigene = fragen.filter(function (f) { return f.faehigkeit === fa.name; });
          var z = zaehle(eigene);
          kinder.push(el('p', null, [el('strong', { text: fa.name + ': ' }), z.gewusst + ' von ' + z.gesamt + ' gewusst.']));
          if (z.gewusst <= Math.floor(z.gesamt / 2)) empf.push(fa.name + ': ' + fa.vertieft);
        });
        kinder.push(el('p', { text: empf.length ? 'Lohnt sich besonders: ' + empf.join(' · ') + '.' : 'Überall solide. Fang trotzdem mit Block 1 an, dann in der Reihenfolge, die dich interessiert.' }));
      }
      feld.replaceChildren.apply(feld, kinder);
    }
    var tabelle = el('table', null, [
      el('thead', null, [el('tr', null, [el('th', { text: 'Fähigkeit' }), el('th', { text: 'Worum es geht' }), el('th', { text: 'Vertieft in' })])]),
      el('tbody', null, B0.faehigkeiten.map(function (f) { return el('tr', null, [el('td', { text: f.name }), el('td', { text: f.worum }), el('td', { text: f.vertieft })]); }))
    ]);
    var seite = testSeite('Block 0: ' + B0.titel, B0.zweck, fragen, empfehlung, 0);
    seite.splice(1, 0, el('p', { class: 'motto', text: B0.motto }), bild(0, B0.bild), tabelle);
    return seite;
  }

  /* ---------- Frage-Baukasten ---------- */

  var BAUSTEINE = [
    { id: 'ziel', name: 'Ziel', hilfe: 'Was willst du erreichen?', beispiel: 'Ich will verstehen, wie die Photosynthese abläuft.' },
    { id: 'hintergrund', name: 'Hintergrund', hilfe: 'Fach, Klasse, was du schon kannst', beispiel: 'Biologie, Klasse 10. Ich kenne Chlorophyll, aber nicht die Dunkelreaktion.' },
    { id: 'form', name: 'Form', hilfe: 'Wie soll die Antwort aussehen?', beispiel: 'Kurze Erklärung mit einem Alltagsbeispiel, höchstens 10 Sätze.' },
    { id: 'grenzen', name: 'Grenzen', hilfe: 'Was soll die KI nicht tun?', beispiel: 'Verrate keine Lösungen zu meinen Aufgaben.' },
    { id: 'pruefung', name: 'Prüfung', hilfe: 'Woran merkst du, ob die Antwort passt?', beispiel: 'Stelle mir am Ende zwei Fragen, mit denen ich prüfen kann, ob ich es verstanden habe.' },
    { id: 'rolle', name: 'Rolle (optional)', hilfe: 'Wie soll die KI auftreten?', beispiel: 'Erkläre wie eine geduldige Nachhilfelehrerin.' }
  ];

  function ansichtBaukasten() {
    var felder = {};
    var vorschau = el('p', { class: 'vorschau', 'aria-live': 'polite' });
    var status = el('span', { class: 'sekundaer', role: 'status' });
    var ehrlich = el('input', { type: 'checkbox', id: 'ehrlich' });
    var ehrlichText = (function () {
      var v = (blockNachNr(2) || {}).vorlagen || [];
      for (var i = 0; i < v.length; i++) if (v[i].id === 'L7') return v[i].text;
      return '';
    })();
    function zusammensetzen() {
      var teile = [];
      BAUSTEINE.forEach(function (b) { var w = felder[b.id].value.trim(); if (w) teile.push(w); });
      if (ehrlich.checked && ehrlichText) teile.push(ehrlichText);
      return teile.join('\n\n');
    }
    function aktualisieren() { vorschau.textContent = zusammensetzen() || 'Hier erscheint deine Frage.'; }
    var formular = BAUSTEINE.map(function (b) {
      felder[b.id] = textfeld('textarea', { id: 'bk-' + b.id, rows: '2', placeholder: 'z. B. ' + b.beispiel });
      felder[b.id].addEventListener('input', aktualisieren);
      return el('div', null, [el('label', { for: 'bk-' + b.id }, [b.name + ' ', el('span', { class: 'sekundaer', text: b.hilfe })]), felder[b.id]]);
    });
    ehrlich.addEventListener('change', aktualisieren);
    var vorlagen = ((blockNachNr(2) || {}).vorlagen || []).filter(function (v) { return v.id !== 'L7'; });
    var auswahl = el('select', { id: 'vorlage-wahl' }, [el('option', { value: '', text: 'Vorlage wählen …' })].concat(vorlagen.map(function (v) { return el('option', { value: v.id, text: v.id + ' ' + v.titel }); })));
    var einfuegen = el('button', { type: 'button', text: 'In „Ziel“ einfügen', onclick: function () {
      var v = vorlagen.filter(function (x) { return x.id === auswahl.value; })[0];
      if (!v) { status.textContent = 'Erst eine Vorlage wählen.'; return; }
      felder.ziel.value = v.text; aktualisieren(); felder.ziel.focus();
      status.textContent = 'Vorlage eingefügt. Eckige Klammern ersetzen.';
    } });
    var leeren = el('button', { type: 'button', text: 'Alles leeren', onclick: function () {
      BAUSTEINE.forEach(function (b) { felder[b.id].value = ''; }); ehrlich.checked = false; aktualisieren(); status.textContent = 'Geleert.';
    } });
    aufraeumen = function () { BAUSTEINE.forEach(function (b) { felder[b.id].value = ''; }); };
    aktualisieren();
    return [
      el('h1', { text: 'Frage-Baukasten' }),
      el('p', { text: 'Baue deine Frage an die KI aus fünf Bausteinen. Was du hier schreibst, bleibt in diesem Fenster und wird nicht gespeichert. Die App schickt nichts an eine KI: Du kopierst die Frage selbst in das Werkzeug, das du nutzen darfst.' }),
      el('div', { class: 'werkzeugleiste' }, [el('label', { for: 'vorlage-wahl', class: 'sekundaer', text: 'Lern-Vorlage:' }), auswahl, einfuegen]),
      el('div', null, formular),
      el('label', { for: 'ehrlich' }, [ehrlich, ' Ehrlich bleiben anhängen: ', el('span', { class: 'sekundaer', text: ehrlichText })]),
      el('h2', { text: 'Deine Frage' }), vorschau,
      el('div', { class: 'werkzeugleiste' }, [
        el('button', { type: 'button', class: 'primaer', text: 'Kopieren', onclick: function () { kopieren(zusammensetzen(), status, null); } }),
        leeren, status
      ]),
      kasten('hinweis', 'Vor dem Absenden', [el('p', null, ['Stehen Namen, Adressen oder Telefonnummern drin? Dann erst ', el('a', { href: '#/werkzeuge/datenschutz', text: 'Daten schützen' }), '.'])])
    ];
  }

  /* ---------- Werkzeuge ---------- */

  function ansichtWerkzeuge() {
    var liste = [
      ['#/werkzeuge/datenschutz', 'Daten schützen', 'Namen, Telefonnummern, Mail- und Webadressen vor dem Einfügen durch Platzhalter ersetzen.'],
      ['#/werkzeuge/chatcheck', 'Darf das in den Chat?', 'Fünf Fragen, bevor du etwas in einen KI-Chat schreibst oder hochlädst.'],
      ['#/werkzeuge/mythen', 'Mythen-Check', 'Richtig oder falsch? Typische Annahmen über KI.'],
      ['#/baukasten', 'Frage-Baukasten', 'Gute Fragen an die KI bauen, mit Lern-Vorlagen.'],
      ['#/glossar', 'Glossar', 'Alle Fachbegriffe auf Deutsch und Englisch.']
    ];
    return [
      el('h1', { text: 'Werkzeuge' }),
      el('ul', { class: 'karten' }, liste.map(function (w) {
        return el('li', { class: 'karte' }, [el('h3', null, [el('a', { href: w[0], text: w[1] })]), el('p', { class: 'sekundaer', text: w[2] })]);
      }))
    ];
  }

  function ansichtDatenschutz() {
    var P = window.KI_PLATZHALTER;
    var zustand = null;
    var eingabe = textfeld('textarea', { id: 'ds-eingabe', rows: '8', placeholder: 'Text hier einfügen …' });
    var ausgabe = textfeld('textarea', { id: 'ds-ausgabe', rows: '8', readonly: true });
    var wert = textfeld('input', { type: 'text', id: 'ds-wert', placeholder: 'z. B. einen Namen' });
    var typ = el('select', { id: 'ds-typ' }, P.HAND.map(function (t) { return el('option', { value: t, text: t }); }));
    var status = el('p', { class: 'sekundaer', role: 'status' });
    var tabelle = el('tbody');
    function tabelleZeigen() {
      tabelle.replaceChildren.apply(tabelle, (zustand ? zustand.liste : []).map(function (e) {
        return el('tr', null, [el('td', { text: e.platzhalter }), el('td', { text: e.klarwert })]);
      }));
    }
    function automatisch() {
      zustand = P.neuerZustand(eingabe.value);
      var r = P.ersetzen(eingabe.value, zustand);
      ausgabe.value = r.text; tabelleZeigen();
      status.textContent = zustand.liste.length + ' Stellen ersetzt. Namen, Orte und Schulen jetzt selbst markieren.';
    }
    function markieren() {
      if (!zustand) automatisch();
      var r = P.markieren(ausgabe.value, wert.value, typ.value, zustand);
      if (!r.platzhalter) { status.textContent = 'Erst einen Wert eintragen.'; return; }
      var vorher = ausgabe.value;
      ausgabe.value = r.text; tabelleZeigen();
      status.textContent = vorher === r.text ? '„' + wert.value + '“ kommt im Text nicht vor.' : '„' + wert.value + '“ ist jetzt ' + r.platzhalter + '.';
      wert.value = ''; wert.focus();
    }
    function leeren() { eingabe.value = ''; ausgabe.value = ''; wert.value = ''; zustand = null; tabelleZeigen(); }
    aufraeumen = leeren;
    var kStatus = el('span', { class: 'sekundaer', role: 'status' });
    return [
      el('h1', { text: 'Daten schützen' }),
      el('p', { text: 'Bevor du einen Text in einen KI-Chat kopierst: Mailadressen, Webadressen und Telefonnummern ersetzt die App automatisch. Namen, Orte und Schulen markierst du selbst. Alles bleibt in diesem Fenster, nichts wird gespeichert oder gesendet.' }),
      el('label', { for: 'ds-eingabe', text: '1. Text einfügen' }), eingabe,
      el('div', { class: 'werkzeugleiste' }, [el('button', { type: 'button', class: 'primaer', text: 'Automatisch ersetzen', onclick: automatisch })]),
      el('label', { for: 'ds-wert', text: '2. Namen, Orte, Schulen selbst markieren' }),
      el('div', { class: 'werkzeugleiste' }, [wert, el('label', { for: 'ds-typ', class: 'sekundaer', text: 'als' }), typ, el('button', { type: 'button', text: 'Ersetzen', onclick: markieren })]),
      status,
      el('label', { for: 'ds-ausgabe', text: '3. Ergebnis prüfen und kopieren' }), ausgabe,
      el('div', { class: 'werkzeugleiste' }, [
        el('button', { type: 'button', class: 'primaer', text: 'Ergebnis kopieren', onclick: function () { kopieren(ausgabe.value, kStatus, ausgabe); } }),
        el('button', { type: 'button', text: 'Alles leeren', onclick: leeren }), kStatus
      ]),
      el('h2', { text: 'Zuordnung' }),
      el('p', { class: 'sekundaer', text: 'Nur für dich, damit du die Antwort der KI zurückübersetzen kannst. Verschwindet beim Verlassen der Seite.' }),
      el('table', { class: 'platzhalter-tabelle' }, [el('thead', null, [el('tr', null, [el('th', { text: 'Platzhalter' }), el('th', { text: 'Echter Wert' })])]), tabelle]),
      kasten('hinweis', 'Grenzen', [el('p', { text: 'Die Erkennung findet nicht alles, etwa Spitznamen, Benutzernamen in sozialen Netzwerken oder Beschreibungen wie „meine Tante in Bonn“. Lies das Ergebnis selbst noch einmal.' })])
    ];
  }

  function ansichtChatcheck() {
    var cc = DATEN.chatcheck || { schritte: [] };
    var bereich = el('div', { 'aria-live': 'polite' });
    function schritt(i) {
      if (i >= cc.schritte.length) return ergebnis(cc.sonst, true);
      var s = cc.schritte[i];
      bereich.replaceChildren(
        el('p', { class: 'sekundaer', text: 'Frage ' + (i + 1) + ' von ' + cc.schritte.length }),
        el('p', { class: 'frage-text', text: s.frage }),
        el('div', { class: 'werkzeugleiste' }, [
          el('button', { type: 'button', class: 'primaer', text: 'Ja', onclick: function () { ergebnis(s.ergebnis, false); } }),
          el('button', { type: 'button', text: 'Nein', onclick: function () { schritt(i + 1); } })
        ])
      );
      var k = bereich.querySelector('button'); if (k) k.focus();
    }
    function ergebnis(text, gruen) {
      bereich.replaceChildren(
        kasten(gruen ? 'eltern' : 'hinweis', 'Ergebnis', [el('p', { text: text })]),
        el('p', { class: 'sekundaer', text: 'Im Zweifel: lieber nicht, oder erst Eltern oder Lehrkraft fragen.' }),
        el('button', { type: 'button', text: 'Noch einmal', onclick: function () { schritt(0); } })
      );
    }
    schritt(0);
    return [el('h1', { text: 'Darf das in den Chat?' }), el('p', { text: 'Denk an das, was du in einen KI-Chat schreiben oder hochladen willst. Das erste Ja entscheidet.' }), bereich];
  }

  function ansichtMythen() {
    var mythen = (DATEN.mythen || []).slice();
    for (var i = mythen.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = mythen[i]; mythen[i] = mythen[j]; mythen[j] = t; }
    var punkte = 0, pos = 0;
    var bereich = el('div', { 'aria-live': 'polite' });
    function zeige() {
      if (pos >= mythen.length) {
        bereich.replaceChildren(el('p', { class: 'auswertung', text: punkte + ' von ' + mythen.length + ' richtig eingeschätzt.' }),
          el('button', { type: 'button', text: 'Neue Runde', onclick: function () { punkte = 0; pos = 0; zeige(); } }));
        return;
      }
      var m = mythen[pos];
      var antwort = el('div');
      function waehle(sagt) {
        var ok = sagt === m.stimmt; if (ok) punkte++;
        antwort.replaceChildren(
          el('p', { class: ok ? 'auswertung' : 'warnung', text: (ok ? 'Richtig erkannt. ' : 'Daneben. ') + 'Die Aussage ist ' + (m.stimmt ? 'richtig.' : 'falsch.') }),
          el('p', { text: m.erklaerung }),
          el('button', { type: 'button', class: 'primaer', text: 'Weiter', onclick: function () { pos++; zeige(); } })
        );
        bereich.querySelectorAll('.wahl').forEach(function (b) { b.disabled = true; });
        antwort.querySelector('button').focus();
      }
      bereich.replaceChildren(
        el('p', { class: 'sekundaer', text: 'Aussage ' + (pos + 1) + ' von ' + mythen.length }),
        el('p', { class: 'frage-text', text: '„' + m.aussage + '“' }),
        el('div', { class: 'werkzeugleiste' }, [
          el('button', { type: 'button', class: 'wahl', text: 'Stimmt', onclick: function () { waehle(true); } }),
          el('button', { type: 'button', class: 'wahl', text: 'Stimmt nicht', onclick: function () { waehle(false); } })
        ]), antwort
      );
    }
    zeige();
    return [el('h1', { text: 'Mythen-Check' }), el('p', { text: 'Stimmt das oder nicht? Nichts wird gespeichert.' }), bereich];
  }

  function ansichtGlossar() {
    var alle = [];
    BLOECKE.forEach(function (b) { b.fachbegriffe.forEach(function (f) { alle.push({ f: f, nr: b.nr }); }); });
    alle.sort(function (a, b) { return a.f.de.localeCompare(b.f.de, 'de'); });
    var suche = textfeld('input', { type: 'search', id: 'gl-suche', placeholder: 'Deutsch oder Englisch …' });
    var tbody = el('tbody');
    function filtern() {
      var q = suche.value.trim().toLowerCase();
      var treffer = alle.filter(function (x) { return !q || (x.f.de + ' ' + x.f.en + ' ' + x.f.erklaerung).toLowerCase().indexOf(q) !== -1; });
      tbody.replaceChildren.apply(tbody, treffer.map(function (x) {
        return el('tr', null, [el('td', { text: x.f.de }), el('td', { lang: 'en', text: x.f.en }), el('td', { text: x.f.erklaerung }), el('td', null, [el('a', { href: '#/block/' + x.nr, text: 'Block ' + x.nr })])]);
      }));
    }
    suche.addEventListener('input', filtern);
    filtern();
    return [
      el('h1', { text: 'Glossar' }), el('p', { text: 'Alle Fachbegriffe aus den Blöcken, Deutsch und Englisch. Praktisch, wenn du im bilingualen Unterricht oder in englischen Quellen darauf stößt.' }),
      el('label', { for: 'gl-suche', text: 'Suchen' }), suche,
      el('table', null, [el('thead', null, [el('tr', null, [el('th', { text: 'Deutsch' }), el('th', { text: 'Englisch' }), el('th', { text: 'Bedeutung' }), el('th', { text: 'Block' })])]), tbody])
    ];
  }

  /* ---------- Eltern ---------- */

  function ansichtEltern() {
    var rf = DATEN.rahmenfakten || { zeilen: [] };
    var q = DATEN.quellen || {};
    return [
      el('h1', { text: 'Für Eltern' }),
      el('p', { class: 'einleitung', text: 'Die App ist für das Selbstlernen ab 15 gedacht, mit Ihnen als Begleitung. Sie läuft offline, sendet nichts und enthält keine KI. Fortschritt und Einstellungen bleiben im Browser dieses Rechners.' }),
      el('div', { class: 'werkzeugleiste' }, [unterlagenLink('Elternhandout.pdf', 'Elternhandout (PDF, zum Ausdrucken)')]),
      el('h2', { text: 'So können Sie begleiten' }),
      el('ul', { class: 'inhaltsliste' }, [
        el('li', { text: 'Jeder Block endet mit einem Elternhinweis und einer Gesprächsfrage. Ein kurzes Gespräch danach bringt mehr als eine Kontrolle der Selbsttests.' }),
        el('li', { text: 'Block 5 und 6 eignen sich, um gemeinsam Einstellungen der genutzten Dienste anzusehen und ein Familien-Codewort zu vereinbaren.' }),
        el('li', { text: 'Block 7 berührt Einsamkeit und psychische Belastung. Bitte vorher selbst lesen.' })
      ]),
      el('h2', { text: 'Elternhinweise aller Blöcke' }),
      el('ul', { class: 'inhaltsliste' }, BLOECKE.map(function (b) { return el('li', null, [el('a', { href: '#/block/' + b.nr, text: 'Block ' + b.nr + ': ' + b.titel }), '. ' + b.elternhinweis]); })),
      el('h2', { text: 'Altersgrenzen und Schulregeln' }),
      el('p', { class: 'sekundaer', text: 'Stand der Prüfung: ' + rf.stand + '. Nutzungsbedingungen ändern sich. Vor der Anmeldung selbst nachsehen.' }),
      el('table', null, [
        el('thead', null, [el('tr', null, [el('th', { text: 'Aussage' }), el('th', { text: 'Art' }), el('th', { text: 'Quelle' })])]),
        el('tbody', null, rf.zeilen.map(function (z) { return el('tr', null, [el('td', { text: z.aussage }), el('td', { text: z.kennzeichnung }), el('td', { text: quelleText(z.quelle) })]); }))
      ]),
      el('p', null, ['Quellen mit Datum: ', el('a', { href: '#/ueber', text: 'Über diese App' }), '.']),
      el('h2', { text: 'Hilfe' }),
      el('div', { class: 'kasten kasten-eltern hilfe' }, [
        el('p', { text: q['9'] ? q['9'].split(' Quelle:')[0] : '' }),
        el('p', { text: q['10'] ? q['10'].split(' Quelle')[0] : '' }),
        el('p', { text: 'In akuter Gefahr: 112.' })
      ])
    ];
  }

  /* ---------- Über ---------- */

  function ansichtUeber() {
    var q = DATEN.quellen || {};
    var status = el('p', { class: 'sekundaer', role: 'status' });
    return [
      el('h1', { text: 'Über diese App' }),
      el('p', { text: 'KI Lernapp, Version ' + APP.version + ', Inhaltsstand ' + (DATEN.meta || {}).inhaltsversion + '.' }),
      el('p', { class: 'sekundaer', text: (DATEN.meta || {}).status }),
      el('h2', { text: 'Was die App tut und was nicht' }),
      el('ul', { class: 'inhaltsliste' }, [
        el('li', { text: 'Läuft ohne Installation und ohne Internet direkt im Browser.' }),
        el('li', { text: 'Lädt nichts nach und sendet nichts. Keine KI, kein Konto, keine Werbung, keine Statistik.' }),
        el('li', { text: 'Speichert nur „gelesen“ und „gewusst/nicht gewusst“ im Browser dieses Rechners. Antworttexte und Eingaben in den Werkzeugen werden nie gespeichert.' })
      ]),
      el('div', { class: 'werkzeugleiste' }, [el('button', { type: 'button', text: 'Fortschritt löschen', onclick: function () {
        status.textContent = speicher.loeschenAlle() ? 'Fortschritt gelöscht.' : 'Der Speicher dieses Browsers ist nicht erreichbar.';
      } }), status]),
      kasten('hinweis', 'Mit KI-Unterstützung erstellt', [
        el('p', { text: 'Inhalte, Programm und Lernfolien wurden mit ' + APP.modell + ' (' + APP.hersteller + ') erstellt, Stand ' + APP.stand + '. Auftrag: Lern-App zum Umgang mit KI für Jugendliche ab 15 erstellen.' }),
        el('p', { text: 'Gelesen und freigegeben durch ____________ am ____________' })
      ]),
      el('h2', { text: 'Quellen' }),
      el('ol', { class: 'inhaltsliste' }, Object.keys(q).sort(function (a, b) { return a - b; }).map(function (k) { return el('li', { value: k, text: q[k] }); })),
      el('p', { class: 'sekundaer', text: 'Links in den Quellen sind nur zum Abschreiben gedacht. Die App öffnet sie nicht.' })
    ];
  }

  function ansichtNichtGefunden() {
    return [el('h1', { text: 'Seite nicht gefunden' }), el('p', null, [el('a', { href: '#/', text: 'Zum Lernpfad' })])];
  }

  /* ---------- Routing ---------- */

  var ROUTEN = [
    { muster: /^\/?$/, ansicht: ansichtStart, nav: '#/' },
    { muster: /^\/block\/0(?:\/selbsttest)?$/, ansicht: ansichtBlock0, nav: '#/' },
    { muster: /^\/block\/(\d+)$/, ansicht: function (m) { return ansichtBlock(Number(m[1])); }, nav: '#/' },
    { muster: /^\/block\/(\d+)\/selbsttest$/, ansicht: function (m) { return ansichtSelbsttest(Number(m[1])); }, nav: '#/' },
    { muster: /^\/baukasten$/, ansicht: ansichtBaukasten, nav: '#/baukasten' },
    { muster: /^\/werkzeuge$/, ansicht: ansichtWerkzeuge, nav: '#/werkzeuge' },
    { muster: /^\/werkzeuge\/datenschutz$/, ansicht: ansichtDatenschutz, nav: '#/werkzeuge' },
    { muster: /^\/werkzeuge\/chatcheck$/, ansicht: ansichtChatcheck, nav: '#/werkzeuge' },
    { muster: /^\/werkzeuge\/mythen$/, ansicht: ansichtMythen, nav: '#/werkzeuge' },
    { muster: /^\/glossar$/, ansicht: ansichtGlossar, nav: '#/glossar' },
    { muster: /^\/eltern$/, ansicht: ansichtEltern, nav: '#/eltern' },
    { muster: /^\/ueber$/, ansicht: ansichtUeber, nav: '#/ueber' }
  ];

  function zeigen() {
    var pfad = (window.location.hash || '').replace(/^#/, '');
    if (pfad === 'inhalt') return;
    var main = document.getElementById('inhalt');
    var treffer = null, m = null;
    for (var i = 0; i < ROUTEN.length; i++) { m = ROUTEN[i].muster.exec(pfad); if (m) { treffer = ROUTEN[i]; break; } }
    if (aufraeumen) { aufraeumen(); aufraeumen = null; }
    var knoten = (treffer ? treffer.ansicht(m) : ansichtNichtGefunden()).filter(function (k) { return k; });
    main.replaceChildren.apply(main, knoten);
    // Fortschrittsbalken nachträglich setzen (style-Attribut per CSSOM, CSP-konform)
    main.querySelectorAll('.balken').forEach(function (b) {
      var p = /(\d+) Prozent/.exec(b.getAttribute('aria-label') || '');
      b.firstChild.style.width = (p ? p[1] : 0) + '%';
    });
    var h1 = main.querySelector('h1');
    document.title = (h1 ? h1.textContent + ' · ' : '') + 'KI Lernapp';
    var nav = treffer ? treffer.nav : null;
    document.querySelectorAll('.hauptnavigation a').forEach(function (a) {
      if (a.getAttribute('href') === nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0);
    if (zeigen.schonGezeigt) main.focus();
    zeigen.schonGezeigt = true;
  }

  document.getElementById('ki-kurzvermerk').textContent =
    'KI Lernapp ' + APP.version + ' · Mit KI-Unterstützung erstellt (' + APP.modell + ', ' + APP.hersteller + '), ' + APP.stand;
  document.getElementById('sprunglink').addEventListener('click', function (e) { e.preventDefault(); document.getElementById('inhalt').focus(); });
  window.addEventListener('hashchange', zeigen);
  window.addEventListener('pagehide', function () {
    if (aufraeumen) aufraeumen();
    document.querySelectorAll('main textarea, main input').forEach(function (f) { if (f.type !== 'checkbox') f.value = ''; });
  });
  zeigen();
})();
