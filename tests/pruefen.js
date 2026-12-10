/* Schnelltest ohne Abhängigkeiten: node tests/pruefen.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const P = require('../app/js/platzhalter-logik.js');
const A = require('../app/js/antwortpruefung.js');

const t = 'PERSON aus Köln: 0221 123456, +49 170 1234567, a.b@example.de, www.example.de/x. Am 12.03.2026, Note 1,3. Nochmal 0221 123456.';
const r = P.ersetzen(t);
assert.ok(!/0221|170 1234567|example/.test(r.text), r.text);
assert.ok(/12\.03\.2026/.test(r.text), 'Datum bleibt');
assert.strictEqual((r.text.match(/TELEFON_1/g) || []).length, 2, 'gleicher Wert, gleicher Platzhalter');
const m = P.markieren(r.text, 'Köln', 'ORT', r.zustand);
assert.ok(/ORT_1/.test(m.text));
assert.strictEqual(P.zurueckuebersetzen(m.text, m.zustand), t);

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'app', 'daten', 'inhalt.js'), 'utf8'), ctx);
const D = ctx.window.KI_DATEN;
const fragen = D.block0.fragen.concat(...D.bloecke.map(b => b.selbsttest));
fragen.forEach(f => {
  const kb = D.kernbegriffe[f.id];
  assert.ok(kb && kb.kern.length, 'Kernbegriffe für ' + f.id);
  assert.notStrictEqual(A.vergleichen(f.loesung, kb).stufe, 'keine', 'Lösung trifft eigene Kernbegriffe nicht: ' + f.id);
});
const verboten = /OpSi|Dienststelle|Behörde|Consultant|SIEM|VS-NfD|Kölsch/;
['app/daten/inhalt.js', 'app/js/app.js', 'app/index.html'].forEach(d => {
  assert.ok(!verboten.test(fs.readFileSync(path.join(__dirname, '..', d), 'utf8')), 'Fremdinhalt in ' + d);
});
console.log('ok:', fragen.length, 'Fragen, Platzhalter, Prüf-grep');
