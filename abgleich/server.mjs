// Charlemos-Abgleich: kleiner Speicher für die Synology (oder jeden anderen Rechner mit Node.js ab 22.23.4).
// Einrichtung: ANLEITUNG.md. Der Zugangswert steht in zugang.txt neben dieser Datei, die Daten liegen im Ordner daten.
// Er bekommt nur verschlüsselte Teile, prüft die Unterschrift jeder Anfrage und nimmt Änderungen nur an,
// wenn das Gerät vorher den neuesten Stand geholt hat. Keine weiteren Pakete nötig.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, createHmac, timingSafeEqual, randomUUID } from 'node:crypto';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const ZUGANGSDATEI = path.join(HIER, 'zugang.txt');
const ZUGANG = (process.env.ZUGANG || (fs.existsSync(ZUGANGSDATEI) ? fs.readFileSync(ZUGANGSDATEI, 'utf8') : '')).replace(/[^0-9a-f]/gi, '').toLowerCase();
const ORDNER = process.env.ORDNER || path.join(HIER, 'daten');
const PORT = Number(process.env.PORT || 8377);
const HERKUNFT = (process.env.HERKUNFT || 'https://richard241060.github.io').split(',').map((s) => s.trim());
const NETZ = (process.env.NETZ || '192.168.178.').split(',').map((s) => s.trim());   // nur Geräte aus dem Heimnetz
const MAX_ANFRAGE = 5 * 1024 * 1024;
const MAX_TEILE = 200;
const SICHERUNGEN = 30;               // so viele Tagesstände bleiben erhalten
const ZEITFENSTER = 10 * 60 * 1000;   // so weit dürfen die Uhren auseinanderliegen
const NAME = /^[A-Za-z0-9.]{1,60}$/;

const [haupt, neben, stelle] = process.versions.node.split('.').map(Number);
if (haupt < 22 || (haupt === 22 && (neben < 23 || (neben === 23 && stelle < 4)))) {
  console.error('Node.js ' + process.versions.node + ' ist zu alt. Nötig ist mindestens 22.23.4 (Sicherheitslücke Synology-SA-26:15).');
  process.exit(3);
}
if (!/^[0-9a-f]{64}$/.test(ZUGANG)) {
  console.error('Der Zugangswert in zugang.txt fehlt oder ist unvollständig (64 Zeichen). Charlemos zeigt ihn unter Einstellungen bei „Neuen Code erzeugen“.');
  process.exit(3);
}

const DATEI = path.join(ORDNER, 'stand.json');
const kennung = randomUUID();         // ändert sich bei jedem Start: Die Geräte holen dann einmal alles neu
let stand = { version: 0, teile: {} };

try {
  fs.mkdirSync(path.join(ORDNER, 'sicherung'), { recursive: true });
  if (fs.existsSync(DATEI)) stand = JSON.parse(fs.readFileSync(DATEI, 'utf8')); // beschädigt: lieber nicht starten als leer weitermachen
  if (!stand || typeof stand.version !== 'number' || !stand.teile || typeof stand.teile !== 'object') throw new Error('stand.json hat einen unerwarteten Inhalt');
} catch (e) {
  // Exit-Code 3: start.sh wiederholt nicht alle 10 Sekunden, was sich nur von Hand beheben lässt
  console.error('Der Ordner daten oder stand.json ist nicht lesbar (' + e.message + '). Erst beheben, dann die Aufgabe neu ausführen.');
  process.exit(3);
}

function schreiben(neu) {
  const tag = new Date().toISOString().slice(0, 10);
  const kopie = path.join(ORDNER, 'sicherung', 'stand-' + tag + '.json');
  if (fs.existsSync(DATEI) && !fs.existsSync(kopie)) {
    fs.copyFileSync(DATEI, kopie);
    const alle = fs.readdirSync(path.join(ORDNER, 'sicherung')).filter((n) => /^stand-\d{4}-\d\d-\d\d\.json$/.test(n)).sort();
    for (const n of alle.slice(0, -SICHERUNGEN)) fs.unlinkSync(path.join(ORDNER, 'sicherung', n));
  }
  const tmp = DATEI + '.neu';
  const f = fs.openSync(tmp, 'w');
  try { fs.writeFileSync(f, JSON.stringify(neu)); fs.fsyncSync(f); } finally { fs.closeSync(f); }
  fs.renameSync(tmp, DATEI);
}

// Vor dem Lesen des Inhalts: Kommt die Anfrage aus dem Heimnetz und trägt sie überhaupt eine Unterschrift?
function ausHeimnetz(req) {
  const ip = req.socket.remoteAddress || '';
  return ip === '127.0.0.1' || NETZ.some((n) => ip.startsWith(n));
}
function unterschriftOk(req, koerper) {
  const zeit = String(req.headers['x-zeit'] || '');
  const sig = String(req.headers['x-signatur'] || '');
  if (!/^\d{1,16}$/.test(zeit) || !/^[0-9a-f]{64}$/.test(sig)) return false;
  if (Math.abs(Date.now() - Number(zeit)) > ZEITFENSTER) return false;
  const text = [req.method, req.url, zeit, createHash('sha256').update(koerper).digest('hex')].join('\n');
  const soll = createHmac('sha256', Buffer.from(ZUGANG, 'hex')).update(text).digest();
  return timingSafeEqual(soll, Buffer.from(sig, 'hex'));
}

function lesen(req) {
  return new Promise((ok, fehler) => {
    const stuecke = []; let n = 0;
    req.on('data', (c) => {
      n += c.length;
      if (n > MAX_ANFRAGE) { fehler(Object.assign(new Error('zu groß'), { status: 413 })); req.destroy(); } else stuecke.push(c);
    });
    req.on('end', () => ok(Buffer.concat(stuecke)));
    req.on('error', fehler);
  });
}

function holen(url) {
  const seit = url.searchParams.get('kennung') === kennung ? Number(url.searchParams.get('seit')) || 0 : 0;
  const teile = {};
  for (const [name, t] of Object.entries(stand.teile)) if (t.v > seit) teile[name] = t.d;
  return [200, { kennung, version: stand.version, teile, voll: seit === 0 }];
}

function aendern(koerper) {
  let a;
  try { a = JSON.parse(koerper.toString('utf8')); } catch { return [400, { fehler: 'kein JSON' }]; }
  if (!a || typeof a.teile !== 'object' || a.teile === null || !Array.isArray(a.weg)) return [400, { fehler: 'unvollständig' }];
  if (a.kennung !== kennung || a.basis !== stand.version) return [409, { fehler: 'veraltet' }];
  const eintraege = Object.entries(a.teile);
  if (!eintraege.every(([n, d]) => NAME.test(n) && typeof d === 'string')) return [400, { fehler: 'ungültiger Teil' }];
  const neu = { version: stand.version + 1, teile: { ...stand.teile } };
  for (const n of a.weg) if (typeof n === 'string' && n.startsWith('g.')) delete neu.teile[n];
  for (const [n, d] of eintraege) neu.teile[n] = { v: neu.version, d };
  if (Object.keys(neu.teile).length > MAX_TEILE) return [413, { fehler: 'zu viele Teile' }];
  schreiben(neu);       // erst auf die Platte, dann gilt der neue Stand
  stand = neu;
  return [200, { kennung, version: stand.version }];
}

const server = http.createServer(async (req, res) => {
  if (!ausHeimnetz(req)) { req.socket.destroy(); return; }
  const kopf = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Vary: 'Origin' };
  const von = req.headers.origin;
  if (von && HERKUNFT.includes(von)) {
    kopf['Access-Control-Allow-Origin'] = von;
    kopf['Access-Control-Allow-Headers'] = 'content-type, x-zeit, x-signatur';
    kopf['Access-Control-Allow-Methods'] = 'GET, POST';
    kopf['Access-Control-Max-Age'] = '600';
  }
  const antwort = (status, daten) => { res.writeHead(status, kopf); res.end(daten === undefined ? '' : JSON.stringify(daten)); };
  try {
    if (req.method === 'OPTIONS') return antwort(204);
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/' && req.method === 'GET') return antwort(200, { dienst: 'charlemos-abgleich', bereit: true });
    if (url.pathname !== '/stand') return antwort(404, { fehler: 'unbekannt' });
    if (!req.headers['x-signatur']) return antwort(401, { fehler: 'Zugang', zeit: Date.now() });
    const koerper = await lesen(req);
    if (!unterschriftOk(req, koerper)) return antwort(401, { fehler: 'Zugang', zeit: Date.now() });
    if (req.method === 'GET') return antwort(...holen(url));
    if (req.method === 'POST') return antwort(...aendern(koerper));
    return antwort(405, { fehler: 'Methode' });
  } catch (e) {
    console.error(new Date().toISOString(), e.message);
    if (!res.headersSent) antwort(e.status || 500, { fehler: 'Speicherfehler' });
  }
});
server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? 'Port ' + PORT + ' ist belegt. Läuft der Speicher schon?' : e.message); process.exit(3); });
server.maxConnections = 20;
server.requestTimeout = 30000;
// Nur IPv4: Über IPv6 hätte die Synology sonst womöglich eine Adresse, die auch außerhalb des Heimnetzes gilt.
server.listen(PORT, '0.0.0.0', () => console.log('Charlemos-Abgleich bereit auf Port ' + PORT + ', Stand ' + stand.version));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => server.close(() => process.exit(0)));
