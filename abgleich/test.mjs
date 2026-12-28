// Tests für den Abgleich. Aufruf: node abgleich/test.mjs (Node.js ab Version 22, keine Pakete nötig)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import test from 'node:test';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const seite = fs.readFileSync(path.join(HIER, '..', 'index.html'), 'utf8');
const stueck = (a, b) => { const i = seite.indexOf(a), j = seite.indexOf(b, i); assert.ok(i > 0 && j > i, a); return seite.slice(i, j); };
const { A, karteBewerten } = new Function(
  stueck('  var FSRS = (function () {', '  window.CharlemosFSRS') + 'var DAY = 864e5;' +
  stueck('  function karteBewerten(', '  function rateCard(') +
  stueck('  /* ==== ABGLEICH-KERN', '  /* ==== ENDE ABGLEICH-KERN') + 'return { A: Abgleich, karteBewerten };')();

const T0 = 1.79e12, TAG = 864e5;
let saat = 7; const zufall = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
const geraet = (o = {}) => new Map(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
const lies = (m) => A.ausSpeicher((k) => (m.has(k) ? m.get(k) : null));
const ablegen = (z) => { const m = new Map(Object.entries(A.inSpeicher(z))); m.set('gespraeche', JSON.stringify(z.gespraeche.filter((x) => z.g[x.id]))); for (const id in z.g) m.set('g.' + id, JSON.stringify(z.g[id])); return m; };
const j = (m, k) => JSON.parse(m.get(k));
const gleich = (x, y) => assert.equal(A.kanon(A.zerlegen(x)), A.kanon(A.zerlegen(y)));
const wort = (es, l = '1') => [es, 'de-' + es, '', 0, l];
const bewerte = (c, g, t) => { if (c && !c.v) { c.b = [c.s, c.d, c.n, c.f, c.t]; c.v = []; } c = karteBewerten(c, g, t); (c.v ||= []).push([t, g]); return c; };

test('Handy mit echtem Stand, Pad leer: das Handy bleibt vollständig, das Pad bekommt alles', () => {
  const start = [{ id: 'chat-1', zeit: 5, frage: 'x' }];
  const handy = geraet({ profil: { niveau: 'A2', ziel: 'Reise' }, kursstand: { lektion: '10' }, level: 'A2', vocab: [wort('casa'), wort('perro'), wort('tinto', 'Gespräch')],
    fsrs: { casa: { s: 2.4, d: 5, n: 3, f: 1, t: T0, due: T0 + TAG } }, kurs: { titel: 'K', einheiten: [] }, erklaerungen: start, fehler: [{ zeit: 3, kategorie: 'a', original: 'o', richtig: 'r' }],
    gespraeche: [{ id: 'gabc', zeit: 9, titel: 't', n: 2 }], 'g.gabc': { log: [1, 2] } });
  const pad = geraet({ erklaerungen: start });
  for (const z of [A.mischen(lies(handy), lies(pad)), A.mischen(lies(pad), lies(handy))]) {
    gleich(z, lies(handy));
    const neu = ablegen(z);
    for (const k of ['profil', 'kursstand', 'vocab', 'kurs', 'fehler', 'g.gabc', 'erklaerungen']) assert.deepEqual(j(neu, k), j(handy, k), k);
    const { b, v, ...rest } = j(neu, 'fsrs').casa; const { due, ...soll } = j(handy, 'fsrs').casa; delete rest.due;
    assert.deepEqual(rest, soll);
  }
});

test('Vokabeln: Üben auf zwei Geräten ergibt denselben Stand wie auf einem', () => {
  for (let i = 0; i < 500; i++) {
    const alt = zufall() < 0.5 ? { s: 2.4, d: 5, n: 1, f: 0, t: T0 - TAG, due: T0 } : null;
    const kopie = () => (alt ? { ...alt } : null);
    let eins = kopie(), a = kopie(), b = kopie(), t = T0;
    for (let n = 2 + Math.floor(zufall() * 8); n--;) {
      t += 1 + Math.floor(zufall() * 5 * TAG); const g = 1 + Math.floor(zufall() * 4);
      eins = bewerte(eins, g, t);
      if (zufall() < 0.5) a = bewerte(a, g, t); else b = bewerte(b, g, t);
    }
    const x = lies(geraet({ fsrs: a ? { k: a } : {} })), y = lies(geraet({ fsrs: b ? { k: b } : {} }));
    const z = A.mischen(x, y);
    assert.equal(A.kanon(j(ablegen(z), 'fsrs').k), A.kanon(eins));
    gleich(z, A.mischen(y, x)); gleich(z, A.mischen(z, y)); gleich(z, lies(ablegen(z)));
  }
});

test('Vokabeln: Was eine Fassung ohne Verlauf dazwischen geübt hat, bleibt', () => {
  for (const danachHierGeuebt of [false, true]) {
    const R = new Function('karteBewerten', 'Abgleich', 'var cards = {};' + stueck('  function rateCard(', '  function fachOf(') + 'return { rateCard, cards };')(karteBewerten, A);
    R.rateCard('k', 3, T0); R.rateCard('k', 3, T0 + 2 * TAG);
    karteBewerten(karteBewerten(R.cards.k, 1, T0 + 5 * TAG), 3, T0 + 6 * TAG);   // vorige Fassung: rechnet fort, lässt b und v stehen
    if (danachHierGeuebt) R.rateCard('k', 2, T0 + 8 * TAG);
    const k = R.cards.k, z = j(ablegen(A.mischen(lies(geraet({ fsrs: { k } })), lies(geraet()))), 'fsrs').k;
    assert.deepEqual([z.s, z.d, z.n, z.f, z.t], [k.s, k.d, k.n, k.f, k.t], String(danachHierGeuebt));
  }
});

test('Zurücksetzen und Löschen wirken auf beiden Geräten, danach Geübtes bleibt', () => {
  const karte = bewerte(bewerte(null, 3, T0), 3, T0 + TAG);
  const a = geraet({ fsrs: { k: bewerte(null, 3, T0 + 5 * TAG) }, meta: { nullK: T0 + 2 * TAG, nullP: T0 }, vocab: [] });
  const b = geraet({ fsrs: { k: karte, m: karte }, profil: { ziel: 'x' }, vocab: [wort('tinto', 'Gespräch')], meta: { da: { tinto: T0 } } });
  const z = ablegen(A.mischen(lies(a), lies(b)));
  assert.deepEqual(Object.keys(j(z, 'fsrs')), ['k']); assert.equal(j(z, 'fsrs').k.n, 1); assert.deepEqual(j(z, 'profil'), {});
  const weg = geraet({ vocab: [], meta: { weg: { tinto: T0 + 1 } } });
  assert.deepEqual(j(ablegen(A.mischen(lies(b), lies(weg))), 'vocab'), []);
  const wieder = geraet({ vocab: [wort('tinto', 'Gespräch')], meta: { da: { tinto: T0 + 2 } } });
  assert.equal(j(ablegen(A.mischen(lies(wieder), lies(weg))), 'vocab').length, 1);
  // Ältere Sicherung bewusst zurückholen
  const zurueck = geraet({ fsrs: {}, meta: { nullK: T0 + 2 * TAG, aufK: T0 + 3 * TAG } });
  assert.equal(j(ablegen(A.mischen(lies(zurueck), lies(b))), 'fsrs').m.n, 2);
});

test('Profil je Angabe, Kurspaket nach Ladezeit', () => {
  const a = geraet({ profil: { ziel: 'alt', niveau: 'B1' }, meta: { t: { 'p.ziel': 1, 'p.niveau': 9 }, liste: 5 }, vocab: [wort('neu')] });
  const b = geraet({ profil: { ziel: 'neu', niveau: 'A2' }, meta: { t: { 'p.ziel': 2, 'p.niveau': 3 }, liste: 4 }, vocab: [wort('x'), wort('y')] });
  const z = ablegen(A.mischen(lies(a), lies(b)));
  assert.deepEqual(j(z, 'profil'), { ziel: 'neu', niveau: 'B1' }); assert.equal(j(z, 'vocab')[0][0], 'neu');
});

test('Gespräche: fortgesetzt gewinnt, beidseitig fortgesetzt behält beide', () => {
  const id = 'g' + T0.toString(36), g = (zeit, log) => geraet({ gespraeche: [{ id, zeit, titel: 'T', n: 1 }], ['g.' + id]: { log } });
  const vor = lies(g(10, ['a'])), a = lies(g(20, ['a', 'b'])), b = lies(g(30, ['a', 'c']));
  gleich(A.mischen(vor, a, { [id]: 10 }), a); gleich(A.mischen(a, vor), a);
  for (const z of [A.mischen(a, b, { [id]: 10 }), A.mischen(b, a, { [id]: 10 })]) {
    assert.equal(z.gespraeche.length, 2); assert.deepEqual(z.g[id].log, ['a', 'c']);
    assert.deepEqual(Object.values(z.g).map((x) => x.log.at(-1)).sort(), ['b', 'c']);
  }
});

test('Obergrenzen und doppelte Einträge', () => {
  const e = (von, n) => Array.from({ length: n }, (_, i) => ({ id: 'e' + (von + i), zeit: von + i }));
  const z = A.mischen(lies(geraet({ erklaerungen: e(0, 300) })), lies(geraet({ erklaerungen: e(200, 300) })));
  assert.equal(z.erkl.length, 400); assert.equal(z.erkl[0].id, 'e499'); assert.equal(new Set(z.erkl.map((x) => x.id)).size, 400);
});

test('Code und Verschlüsselung', async () => {
  const c = A.codeNeu(); assert.match(c, /^([0-9A-Z]{4}-){6}[0-9A-Z]{4}$/);
  assert.equal(A.codeLesen(c.toLowerCase().replaceAll('-', ' ').replaceAll('0', 'o').replaceAll('1', 'l')), c.replaceAll('-', ''));
  assert.equal(A.codeLesen(c.slice(1)), '');
  const k = await A.schluessel(c), p = await A.packen(k, 'erkl', { x: 'geheim ñ €' });
  assert.deepEqual(await A.auspacken(k, 'erkl', p), { x: 'geheim ñ €' });
  assert.ok(!Buffer.from(p, 'base64').toString('latin1').includes('geheim'));
  await assert.rejects(A.auspacken(k, 'fehler', p));
  await assert.rejects(A.auspacken(await A.schluessel(A.codeNeu()), 'erkl', p));
});

test('Speicher: Zugang, Versionen, Sicherung, Neustart', async (t) => {
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'charlemos-')), PORT = '18377', url = 'http://127.0.0.1:' + PORT;
  const k = await A.schluessel(A.codeNeu());
  let p;
  const starten = async (zugang = k.zugang) => {
    p = spawn(process.execPath, [path.join(HIER, 'server.mjs')], { env: { ...process.env, ZUGANG: zugang, ORDNER: ordner, PORT }, stdio: 'ignore' });
    for (let i = 0; i < 100; i++) { try { await fetch(url); return; } catch { if (p.exitCode !== null) return; await new Promise((r) => setTimeout(r, 50)); } }
  };
  const stoppen = () => new Promise((r) => { p.on('exit', r); p.kill(); });
  t.after(() => { p.kill(); fs.rmSync(ordner, { recursive: true }); });
  const frage = async (methode, pfad, daten, schluessel = k, zeit = Date.now()) => {
    const koerper = daten ? JSON.stringify(daten) : '';
    const r = await fetch(url + pfad, { method: methode, body: koerper || undefined, headers: { ...await A.unterschreiben(schluessel, methode, pfad, koerper, zeit), connection: 'close' } });
    return [r.status, await r.json()];
  };
  await starten();
  assert.equal((await fetch(url + '/stand')).status, 401);
  assert.equal((await frage('GET', '/stand', null, await A.schluessel(A.codeNeu())))[0], 401);
  const [st, alt] = await frage('GET', '/stand', null, k, 1000); assert.equal(st, 401); assert.ok(Math.abs(alt.zeit - Date.now()) < 5000);
  let [, r] = await frage('GET', '/stand'); assert.equal(r.version, 0);
  const senden = (basis, teile, weg = []) => frage('POST', '/stand', { kennung: r.kennung, basis, teile, weg });
  assert.equal((await senden(0, { erkl: 'A', 'g.x': 'B' }))[1].version, 1);
  assert.equal((await senden(0, { erkl: 'Z' }))[0], 409);
  assert.equal((await senden(1, { fehler: 'C' }, ['g.x']))[1].version, 2);
  assert.equal((await senden(2, { '../x': 'C' }))[0], 400);
  assert.deepEqual((await frage('GET', '/stand?seit=1&kennung=' + r.kennung))[1].teile, { fehler: 'C' });
  assert.equal(fs.readdirSync(path.join(ordner, 'sicherung')).length, 1);
  await stoppen(); await starten();
  const [, n] = await frage('GET', '/stand?seit=2&kennung=' + r.kennung);
  assert.equal(n.voll, true); assert.deepEqual(n.teile, { erkl: 'A', fehler: 'C' });
  assert.equal((await senden(2, { erkl: 'Y' }))[0], 409);
  const cors = await fetch(url + '/stand', { method: 'OPTIONS', headers: { origin: 'https://fremd.example' } }); assert.equal(cors.headers.get('access-control-allow-origin'), null);
  await stoppen(); await starten('zu kurz'); assert.equal(p.exitCode, 3);
});

test('Speicher: Ein unlesbarer Stand startet nicht und wird nicht alle 10 Sekunden wiederholt', async () => {
  for (const inhalt of ['{"version":3,"teile":{"erkl', '{}']) {
    const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'charlemos-'));
    fs.writeFileSync(path.join(ordner, 'stand.json'), inhalt);
    const p = spawn(process.execPath, [path.join(HIER, 'server.mjs')], { env: { ...process.env, ZUGANG: 'a'.repeat(64), ORDNER: ordner, PORT: '18377' }, stdio: 'ignore' });
    const code = await new Promise((r) => { const uhr = setTimeout(() => { p.kill(); r('läuft'); }, 3000); p.on('exit', (c) => { clearTimeout(uhr); r(c); }); });
    fs.rmSync(ordner, { recursive: true });
    assert.equal(code, 3, inhalt);
  }
});
