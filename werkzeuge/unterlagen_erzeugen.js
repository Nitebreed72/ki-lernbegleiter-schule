/* Erzeugt Lernfolien je Block und das Elternhandout als PDF in app/unterlagen/.
 * Quelle: app/daten/inhalt.js (aus der Inhaltsbasis erzeugt). Nichts wird erfunden.
 * Aufruf aus dem Repository-Wurzelordner: node werkzeuge/unterlagen_erzeugen.js
 * Braucht Playwright mit Chromium (nur für die Erzeugung, nicht für die App).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { chromium } = require('playwright');

const WURZEL = path.resolve(__dirname, '..');
const ZIEL = path.join(WURZEL, 'app', 'unterlagen');
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(WURZEL, 'app', 'daten', 'inhalt.js'), 'utf8'), ctx);
const D = ctx.window.KI_DATEN;
const STAND = '10.12.2026';
const bildUri = nr => 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(WURZEL, 'app', 'bilder', 'block' + nr + '.svg')).toString('base64');

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const zwei = n => (n < 10 ? '0' : '') + n;
const quelle = s => String(s || '').replace(/\bQ(\d+)\b/g, 'Quelle $1');

// Nur flächige Farben: keine Verläufe, keine Transparenz, keine Schatten.
// Manche PDF-Betrachter stellen Verläufe mit transparenten Stopps dunkel dar (Fehler in 0.2: Merksatz 3).
const FARBE = { grund: '#e9ecf3', text: '#161a2b', text2: '#59607a', du: '#4f3fe0', dunkel: '#161a2b', linie: '#d5dae6',
  fakt: '#0a7a4b', einsch: '#8a5a00', einschRand: '#c9a03a', stempel: '#d1193f', hinweis: '#fff6d1', eltern: '#e8f6ef' };
const AVATAR = ['#161a2b', '#4f3fe0', '#9a5b00', '#c8173c', '#0a7a4b', '#0369a1', '#b93c0b', '#6d32d9'];

const CSS_GRUND = `
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "Segoe UI", system-ui, Roboto, Arial, sans-serif; color: ${FARBE.text}; }
  .marke { display: inline-flex; align-items: center; gap: 8px; font-weight: 800; }
  .zeichen { display: inline-grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: ${FARBE.dunkel}; color: #fff; font-size: 12px; }
  .fakt, .einsch { display: inline-block; font-size: 14px; font-weight: 800; letter-spacing: .04em; text-transform: uppercase; padding: 0 9px; border-radius: 99px; border: 2px solid; margin-top: 5px; font-size: 12.5px; }
  .fakt { color: ${FARBE.fakt}; border-color: ${FARBE.fakt}; } .einsch { color: ${FARBE.einsch}; border-color: ${FARBE.einschRand}; border-style: dashed; }
`;

function etikett(k) {
  if (!k) return '';
  return `<br><span class="${/^Fakt/.test(k) ? 'fakt' : 'einsch'}">${esc(quelle(k))}</span>`;
}

const du = t => `<div class="z du"><div class="b"><span class="abs">Du</span>${esc(t)}</div></div>`;
const app = (inhalt, kl) => `<div class="z app"><div class="b ${kl || ''}"><span class="abs">Lernapp</span>${inhalt}</div></div>`;
const sys = (t, kl) => `<p class="sys ${kl || ''}">${esc(t)}</p>`;

function folie(inhalt, b, dunkel, teilbar) {
  return `<section class="folie${dunkel ? ' dunkel' : ''}${teilbar ? ' teilbar' : ''}">${inhalt}<footer><span class="marke"><span class="zeichen">KI</span>Lernapp</span><span>Block ${b.nr} · ${esc(b.titel)} · <span class="seitennr"></span></span></footer></section>`;
}

function kopf(b, was) {
  return `<header class="kopf"><span class="av" style="background:${AVATAR[b.nr % 8]}">${b.nr}</span><div><p class="was">${esc(was)}</p><p class="tt">${esc(b.titel)}</p></div></header>`;
}

function lernfolien(b) {
  const f = [];
  f.push({ dunkel: true, html: `<div class="titel"><div><p class="nr"><span class="av" style="background:${AVATAR[b.nr % 8]}">${b.nr}</span>Block ${b.nr}</p><h1>${esc(b.titel)}</h1><div class="motto">${esc(b.motto)}</div></div><div class="titelbild"><img src="${bildUri(b.nr)}" alt=""></div></div>` });
  f.push({ html: kopf(b, 'Darum geht es') + `<div class="chat">${sys('Ziel', 'klein')}<p class="ziel">${esc(b.lernziele)}</p>${b.hinweis ? sys(b.hinweis, 'gelb') : ''}</div>` });
  f.push({ html: kopf(b, 'Auf einen Blick') + `<div class="blick"><div class="bildblase"><img src="${bildUri(b.nr)}" alt="${esc(b.bild)}"></div>${app(`<p>${esc(b.bild)}</p>`)}</div>` });
  // Das Wichtigste: eine teilbare Folie, die beim Erzeugen nach gemessener Höhe auf mehrere Folien verteilt wird
  f.push({ teilbar: true, html: kopf(b, 'Das Wichtigste') + `<div class="chat">${b.kurzinhalt.map(k => `<div class="paar">${k.frage ? du(k.frage) : ''}${app(`${esc(k.text)}${etikett(k.kennzeichnung)}`)}</div>`).join('')}</div>` });
  if (b.vorlagen) {
    for (let i = 0; i < b.vorlagen.length; i += 3) {
      f.push({ html: kopf(b, 'Lern-Vorlagen zum Kopieren') + `<div class="chat">${b.vorlagen.slice(i, i + 3).map(v => app(`<b>${esc(v.id)} ${esc(v.titel)}</b><p class="vorlage">${esc(v.text)}</p>`, 'breit')).join('')}</div>` });
    }
  }
  f.push({ html: kopf(b, 'Fachbegriffe · key terms') + `<div class="chat">${du('Welche Fachbegriffe brauche ich?')}${app(`<table><tr><th>Deutsch</th><th>English</th><th>Bedeutung</th></tr>${b.fachbegriffe.map(x => `<tr><td>${esc(x.de)}</td><td class="en">${esc(x.en)}</td><td>${esc(x.erklaerung)}</td></tr>`).join('')}</table>`, 'breit')}</div>` });
  f.push({ html: kopf(b, 'Merksätze') + `<div class="chat">${du('Was nehme ich mit?')}${b.merksaetze.map((m, i) => app(`<b class="mnr">${i + 1}.</b> ${esc(m)}${i === 0 ? '<span class="stempel">Merken</span>' : ''}`, 'merk')).join('')}</div>` });
  f.push({ html: kopf(b, 'Teste dich') + `<div class="chat">${b.selbsttest.map((q, i) => app(`<b>${i + 1}.</b> ${esc(q.frage)}`, 'frage')).join('')}${sys('Antworten schreiben und mit der Lösung vergleichen: Selbsttest in der App.', 'klein')}</div>` });
  f.push({ html: kopf(b, 'Für zu Hause') + `<div class="chat">${du('Und was sage ich meinen Eltern?')}${app(`<b>Für deine Eltern</b><p>${esc(b.elternhinweis)}</p>`, 'eltern')}<p class="leise">Mit KI-Unterstützung erstellt (Claude Opus 5.5, Anthropic), ${STAND}. Quellen: Seite „Über“ in der App.</p></div>` });
  const css = CSS_GRUND + `
    @page { size: 297mm 167mm; margin: 0; }
    .folie { width: 297mm; height: 167mm; padding: 11mm 18mm 15mm; position: relative; page-break-after: always; overflow: hidden; background: ${FARBE.grund}; }
    .folie.dunkel { background: ${FARBE.dunkel}; color: #fff; }
    .folie footer { position: absolute; left: 18mm; right: 18mm; bottom: 6mm; display: flex; justify-content: space-between; font-size: 13px; color: ${FARBE.text2}; }
    .folie.dunkel footer { color: #b9bdd0; } .folie.dunkel .zeichen { background: #fff; color: ${FARBE.dunkel}; }
    .av { display: inline-grid; place-items: center; width: 46px; height: 46px; border-radius: 50%; color: #fff; font-weight: 900; font-size: 22px; flex: none; }
    .kopf { display: flex; gap: 14px; align-items: center; margin: 0 0 10px; }
    .kopf p { margin: 0; } .was { font-size: 30px; font-weight: 800; line-height: 1.1; } .tt { font-size: 15px; color: ${FARBE.text2}; }
    .titel { height: 100%; display: grid; grid-template-columns: 1fr 1fr; gap: 34px; align-items: center; }
    .nr { display: flex; align-items: center; gap: 14px; font-size: 20px; font-weight: 700; color: #b9bdd0; margin: 0 0 14px; }
    h1 { font-size: 56px; line-height: 1.05; margin: 0 0 26px; font-weight: 900; }
    .motto { display: inline-block; background: #fff; color: ${FARBE.text}; font-size: 26px; font-weight: 600; line-height: 1.3; padding: 14px 20px; border-radius: 24px 24px 24px 6px; }
    .titelbild { background: #fff; border-radius: 22px; padding: 10px; } .titelbild img { width: 100%; display: block; border-radius: 14px; }
    .chat, .paar { display: flex; flex-direction: column; gap: 8px; } .chat { gap: 16px; }
    .z { display: flex; } .z.du { justify-content: flex-end; }
    .b { position: relative; max-width: 80%; padding: 8px 18px 11px; border-radius: 22px; font-size: 21px; line-height: 1.34; }
    .app .b { background: #fff; border-bottom-left-radius: 6px; } .du .b { background: ${FARBE.du}; color: #fff; border-bottom-right-radius: 6px; }
    .abs { display: block; font-size: 11px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; color: ${FARBE.text2}; margin-bottom: 2px; }
    .du .abs { color: #dcd8ff; text-align: right; }
    .b p { margin: 6px 0 0; }
    .breit { max-width: 100%; width: 100%; font-size: 19px; }
    .vorlage { font-family: Consolas, "DejaVu Sans Mono", monospace; font-size: 16px; background: ${FARBE.grund}; border-radius: 10px; padding: 8px 12px; }
    table { border-collapse: collapse; width: 100%; font-size: 18px; margin-top: 4px; } th, td { border-bottom: 1px solid ${FARBE.linie}; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { font-size: 13px; text-transform: uppercase; letter-spacing: .05em; color: ${FARBE.text2}; }
    td:first-child { font-weight: 700; width: 22%; } .en { font-style: italic; width: 22%; color: ${FARBE.du}; }
    .merk { font-size: 28px; font-weight: 700; border-left: 7px solid ${FARBE.stempel}; padding-right: 30px; }
    .mnr { color: ${FARBE.stempel}; }
    .stempel { position: absolute; right: -22px; top: -16px; transform: rotate(9deg); border: 3px solid ${FARBE.stempel}; color: ${FARBE.stempel}; background: #fff; font-weight: 900; font-size: 15px; letter-spacing: .08em; text-transform: uppercase; padding: 3px 10px; border-radius: 9px; }
    .frage { font-size: 22px; }
    .eltern .b, .b.eltern { background: ${FARBE.eltern}; border-left: 7px solid ${FARBE.fakt}; font-size: 24px; max-width: 92%; }
    .sys { align-self: center; text-align: center; background: #fff; border: 1px solid ${FARBE.linie}; border-radius: 99px; padding: 6px 18px; font-size: 18px; color: ${FARBE.text2}; margin: 0; }
    .sys.gelb { background: ${FARBE.hinweis}; border-color: ${FARBE.einschRand}; color: ${FARBE.text}; border-radius: 16px; font-size: 20px; max-width: 90%; }
    .sys.klein { font-size: 15px; }
    .ziel { background: #fff; border-radius: 22px; padding: 22px 28px; font-size: 32px; line-height: 1.38; font-weight: 600; margin: 0; }
    .blick { display: grid; grid-template-columns: 1.3fr 1fr; gap: 24px; align-items: center; }
    .bildblase { background: #fff; border-radius: 22px; padding: 10px; } .bildblase img { width: 100%; display: block; border-radius: 14px; }
    .blick .b { max-width: 100%; font-size: 21px; }
    .leise { font-size: 14px; color: ${FARBE.text2}; margin: 6px 0 0; }
  `;
  return `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Block ${b.nr}: ${esc(b.titel)}</title><style>${css}</style></head><body>${f.map(x => folie(x.html, b, x.dunkel, x.teilbar)).join('')}</body></html>`;
}

function elternhandout() {
  const q = D.quellen;
  const css = CSS_GRUND + `
    @page { size: A4; margin: 14mm 15mm; }
    body { font-size: 10.5pt; line-height: 1.4; }
    h1 { font-size: 19pt; margin: 6px 0 2px; } h2 { font-size: 12.5pt; color: #4f3fe0; margin: 12px 0 4px; }
    p { margin: 3px 0; } ul { margin: 3px 0; padding-left: 18px; } li { margin: 2px 0; }
    table { border-collapse: collapse; width: 100%; font-size: 9pt; } td, th { border: 1px solid #d9dbe0; padding: 3px 5px; text-align: left; vertical-align: top; } th { background: #eef1ff; }
    .hilfe { border-left: 5px solid #0a7a4b; background: #e8f6ef; padding: 6px 10px; margin-top: 6px; }
    .leise { font-size: 8.5pt; color: #59607a; }
  `;
  const bloecke = D.bloecke.map(b => `<li><b>Block ${b.nr}: ${esc(b.titel)}.</b> ${esc(b.elternhinweis)}</li>`).join('');
  const rf = D.rahmenfakten.zeilen.map(z => `<tr><td>${esc(z.aussage)}</td><td>${esc(z.kennzeichnung)}</td><td>${esc(quelle(z.quelle))}</td></tr>`).join('');
  return `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Elternhandout KI Lernapp</title><style>${css}</style></head><body>
  <span class="marke"><span class="zeichen">KI</span>Lernapp</span>
  <h1>Elternhandout: KI sinnvoll nutzen</h1>
  <p>Die KI Lernapp begleitet Jugendliche ab 15 beim Selbstlernen zum Umgang mit KI. Sie läuft ohne Installation und ohne Internet im Browser, sendet nichts und enthält selbst keine KI. Gespeichert wird nur der Lernfortschritt im Browser dieses Rechners.</p>
  <h2>Starten</h2><p>Im Ordner der App die Datei <b>index.html</b> doppelklicken. Für schnellen Zugriff: Rechtsklick auf index.html, „Senden an“, „Desktop (Verknüpfung erstellen)“.</p>
  <h2>Die Blöcke und Ihre Gesprächsfragen</h2><p>Block 0 ist eine Selbsteinschätzung ohne Noten. Jeder weitere Block dauert etwa 20 bis 30 Minuten.</p><ul>${bloecke}</ul>
  <h2>Altersgrenzen und Schulregeln (Stand ${esc(D.rahmenfakten.stand)})</h2>
  <table><tr><th>Aussage</th><th>Art</th><th>Quelle</th></tr>${rf}</table>
  <p class="leise">Quellen: ${[1, 2, 3, 4, 5].map(n => n + ': ' + esc(q[n])).join(' · ')}</p>
  <h2>Hilfe</h2><div class="hilfe"><p>${esc(q['9'].split(' Quelle:')[0])}</p><p>${esc(q['10'].split(' Quelle')[0])}</p><p>In akuter Gefahr: 112.</p></div>
  <p class="leise" style="margin-top:10px">Mit KI-Unterstützung erstellt (Claude Opus 5.5, Anthropic), ${STAND}. Gelesen und freigegeben durch ____________ am ____________</p>
  </body></html>`;
}

(async () => {
  fs.mkdirSync(ZIEL, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  async function pdf(html, datei, opts) {
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluate(() => {
      const unten = f => f.querySelector('footer').getBoundingClientRect().top - 6;
      const voll = f => f.querySelector('.chat').getBoundingClientRect().bottom > unten(f);
      document.querySelectorAll('.folie.teilbar').forEach(start => {
        const teile = [start];
        let akt = start;
        while (voll(akt) && akt.querySelectorAll('.paar').length > 1) {
          let neu = akt.nextElementSibling && akt.nextElementSibling.classList.contains('neu-teil') ? akt.nextElementSibling : null;
          if (!neu) {
            neu = akt.cloneNode(true); neu.classList.add('neu-teil');
            neu.querySelector('.chat').replaceChildren();
            akt.after(neu); teile.push(neu);
          }
          const paare = akt.querySelectorAll('.paar');
          neu.querySelector('.chat').prepend(paare[paare.length - 1]);
          if (!voll(akt)) akt = neu;
        }
        if (teile.length > 1) teile.forEach((t, i) => { t.querySelector('.was').textContent += ' (' + (i + 1) + '/' + teile.length + ')'; });
      });
      const alle = document.querySelectorAll('.folie');
      alle.forEach((f, i) => { const s = f.querySelector('.seitennr'); if (s) s.textContent = (i + 1) + '/' + alle.length; });
    });
    const zuVoll = await page.evaluate(() => Array.from(document.querySelectorAll('.folie')).map((f, i) => {
      const fuss = f.querySelector('footer').getBoundingClientRect().top;
      const kinder = Array.from(f.children).filter(k => k.tagName !== 'FOOTER');
      const unten = Math.max.apply(null, kinder.map(k => k.getBoundingClientRect().bottom));
      return unten > fuss - 4 ? i + 1 : 0;
    }).filter(Boolean));
    if (zuVoll.length) console.warn('ZU VOLL:', datei, 'Folien', zuVoll.join(', '));
    await page.pdf(Object.assign({ path: path.join(ZIEL, datei), printBackground: true, preferCSSPageSize: true }, opts || {}));
    console.log('geschrieben:', path.join('app', 'unterlagen', datei));
  }
  for (const b of D.bloecke) await pdf(lernfolien(b), `Block_${zwei(b.nr)}_Lernfolien.pdf`);
  await pdf(elternhandout(), 'Elternhandout.pdf');
  if (process.argv.includes('--html')) {
    D.bloecke.forEach(b => fs.writeFileSync('/tmp/folien_b' + b.nr + '.html', lernfolien(b)));
  }
  await browser.close();
})();
