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

const CSS_GRUND = `
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "Segoe UI", system-ui, Roboto, Arial, sans-serif; color: #1d2433; }
  .marke { display: inline-flex; align-items: center; gap: 8px; font-weight: 700; }
  .zeichen { display: inline-grid; place-items: center; width: 30px; height: 30px; border-radius: 7px; background: #1e40af; color: #fff; font-size: 13px; }
  .fakt, .einsch { font-size: .62em; padding: 1px 7px; border-radius: 99px; border: 1.5px solid; white-space: nowrap; margin-left: 6px; vertical-align: .15em; }
  .fakt { color: #1e40af; background: #eef2ff; } .einsch { color: #4b5565; border-style: dashed !important; }
`;

function etikett(k) {
  if (!k) return '';
  return `<span class="${/^Fakt/.test(k) ? 'fakt' : 'einsch'}">${esc(quelle(k))}</span>`;
}

function folie(inhalt, nr, gesamt, blockNr) {
  return `<section class="folie">${inhalt}<footer><span class="marke"><span class="zeichen">KI</span>Lernapp</span><span>Block ${blockNr} · ${nr}/${gesamt}</span></footer></section>`;
}

function lernfolien(b) {
  const f = [];
  f.push(`<div class="titel"><div><p class="nr">Block ${b.nr}</p><h1>${esc(b.titel)}</h1><p class="motto">${esc(b.motto)}</p></div><img class="titelbild" src="${bildUri(b.nr)}" alt=""></div>`);
  f.push(`<h2>Darum geht es</h2><p class="gross">${esc(b.lernziele)}</p>${b.hinweis ? `<div class="hinweis">${esc(b.hinweis)}</div>` : ''}`);
  f.push(`<h2>Auf einen Blick</h2><div class="blick"><img src="${bildUri(b.nr)}" alt="${esc(b.bild)}"><p>${esc(b.bild)}</p></div>`);
  for (let i = 0; i < b.kurzinhalt.length; i += 2) {
    const teil = b.kurzinhalt.slice(i, i + 2);
    f.push(`<h2>Das Wichtigste${b.kurzinhalt.length > 2 ? ` (${i / 2 + 1}/${Math.ceil(b.kurzinhalt.length / 2)})` : ''}</h2><ul>${teil.map(k => `<li>${esc(k.text)}${etikett(k.kennzeichnung)}</li>`).join('')}</ul>`);
  }
  if (b.vorlagen) {
    for (let i = 0; i < b.vorlagen.length; i += 3) {
      f.push(`<h2>Lern-Vorlagen</h2><ul class="klein">${b.vorlagen.slice(i, i + 3).map(v => `<li><b>${esc(v.id)} ${esc(v.titel)}:</b> „${esc(v.text)}“</li>`).join('')}</ul>`);
    }
  }
  f.push(`<h2>Fachbegriffe · <i>key terms</i></h2><table>${b.fachbegriffe.map(x => `<tr><td>${esc(x.de)}</td><td class="en">${esc(x.en)}</td><td>${esc(x.erklaerung)}</td></tr>`).join('')}</table>`);
  f.push(`<h2>Merksätze</h2><ol class="merk">${b.merksaetze.map(m => `<li><span>${esc(m)}</span></li>`).join('')}</ol>`);
  f.push(`<h2>Teste dich</h2><ol class="klein">${b.selbsttest.map(q => `<li>${esc(q.frage)}</li>`).join('')}</ol><p class="leise">Antworten und Lösungen: Selbsttest in der App.</p>`);
  f.push(`<h2>Für zu Hause</h2><div class="eltern">${esc(b.elternhinweis)}</div><p class="leise">Mit KI-Unterstützung erstellt (Claude Opus 5.5, Anthropic), ${STAND}. Quellen: Seite „Über“ in der App.</p>`);
  const css = CSS_GRUND + `
    @page { size: 297mm 167mm; margin: 0; }
    .folie { width: 297mm; height: 167mm; padding: 14mm 18mm 16mm 26mm; position: relative; page-break-after: always; overflow: hidden; background-color: #fff; background-image: linear-gradient(90deg, transparent 17mm, #e8a0a0 17mm, #e8a0a0 calc(17mm + 1.5px), transparent calc(17mm + 1.5px)), linear-gradient(#e7ecf5 1px, transparent 1px), linear-gradient(90deg, #e7ecf5 1px, transparent 1px); background-size: 100% 100%, 5mm 5mm, 5mm 5mm; }
    .folie footer { position: absolute; left: 26mm; right: 18mm; bottom: 7mm; display: flex; justify-content: space-between; font-size: 14px; color: #4a5263; }
    h1 { font-size: 60px; margin: 0 0 10px; } h2 { font-size: 38px; margin: 0 0 24px; color: #1e40af; }
    .titel { height: 100%; display: grid; grid-template-columns: 1fr 1.1fr; gap: 28px; align-items: center; }
    .titelbild { width: 100%; border-radius: 14px; border: 1px solid #d8dee8; box-shadow: 0 8px 24px rgba(20,30,60,.10); }
    .blick { display: grid; grid-template-columns: 1.35fr 1fr; gap: 30px; align-items: center; }
    .blick img { width: 100%; border-radius: 12px; border: 1px solid #d8dee8; }
    .blick p { font-size: 22px; line-height: 1.45; margin: 0; }
    .nr { font-weight: 700; color: #1e40af; letter-spacing: .08em; text-transform: uppercase; margin: 0 0 6px; }
    .motto { font-size: 30px; font-weight: 600; color: #1e40af; margin: 0; padding-left: 16px; border-left: 4px solid #b91c1c; }
    .gross { font-size: 34px; line-height: 1.45; }
    ul, ol { font-size: 26px; line-height: 1.45; padding-left: 26px; margin: 0; } li { margin: 0 0 16px; }
    .klein { font-size: 22px; } .klein li { margin-bottom: 12px; }
    table { border-collapse: collapse; width: 100%; font-size: 21px; } td { border-bottom: 1px solid #d9dbe0; padding: 9px 10px; vertical-align: top; }
    td:first-child { font-weight: 600; width: 24%; } .en { font-style: italic; width: 24%; color: #1e40af; }
    .merk { list-style: none; padding: 0; counter-reset: m; } .merk li { counter-increment: m; font-size: 34px; font-weight: 600; padding: 8px 0 8px 64px; margin-bottom: 22px; position: relative; } .merk li span { background: linear-gradient(transparent 14%, #ffe45c 14%, #ffe45c 88%, transparent 88%); padding: 0 6px; }
    .merk li::before { content: counter(m); position: absolute; left: 0; top: 8px; width: 44px; height: 44px; border-radius: 50%; background: #1e40af; color: #fff; display: grid; place-items: center; font-size: 22px; }
    .hinweis { margin-top: 24px; padding: 14px 18px; border-left: 6px solid #c98a12; background: #fff6e0; font-size: 22px; }
    .eltern { padding: 18px 22px; border-left: 7px solid #1e40af; background: #eef2ff; font-size: 28px; line-height: 1.45; }
    .leise { font-size: 15px; color: #4a5263; margin-top: 16px; }
  `;
  return `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Block ${b.nr}: ${esc(b.titel)}</title><style>${css}</style></head><body>${f.map((x, i) => folie(x, i + 1, f.length, b.nr)).join('')}</body></html>`;
}

function elternhandout() {
  const q = D.quellen;
  const css = CSS_GRUND + `
    @page { size: A4; margin: 14mm 15mm; }
    body { font-size: 10.5pt; line-height: 1.4; }
    h1 { font-size: 19pt; margin: 6px 0 2px; } h2 { font-size: 12.5pt; color: #1e40af; margin: 12px 0 4px; }
    p { margin: 3px 0; } ul { margin: 3px 0; padding-left: 18px; } li { margin: 2px 0; }
    table { border-collapse: collapse; width: 100%; font-size: 9pt; } td, th { border: 1px solid #d9dbe0; padding: 3px 5px; text-align: left; vertical-align: top; } th { background: #eef2ff; }
    .hilfe { border-left: 5px solid #1e40af; background: #eef2ff; padding: 6px 10px; margin-top: 6px; }
    .leise { font-size: 8.5pt; color: #4a5263; }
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
    fs.writeFileSync('/tmp/folien_b1.html', lernfolien(D.bloecke[0]));
  }
  await browser.close();
})();
