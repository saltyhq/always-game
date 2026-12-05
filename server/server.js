// Always: static file server + WebSocket room relay.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = +process.env.PORT || 8787;
// Set only on the legacy Oregon service so always-game.onrender.com room links still work.
// The Virginia service must NOT have this set, or it would bounce players back to itself.
const REDIRECT_TO = (process.env.REDIRECT_TO || '').replace(/\/$/, '');
const PUB = path.join(__dirname, '..', 'public');
const SAVE_FILE = path.join(__dirname, 'saves.json');
const MIME = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css',
  '.png':'image/png', '.json':'application/json', '.webmanifest':'application/manifest+json', '.svg':'image/svg+xml' };

let saves = {};
try { saves = JSON.parse(fs.readFileSync(SAVE_FILE, 'utf8')); } catch (e) {}
let saveTimer = null;
function persist() { clearTimeout(saveTimer); saveTimer = setTimeout(() => fs.writeFile(SAVE_FILE, JSON.stringify(saves), () => {}), 500); }

const server = http.createServer((req, res) => {
  let u = decodeURIComponent((req.url || '/').split('?')[0]);
  if (u === '/health' || u === '/healthz') { res.writeHead(200, {'content-type':'text/plain'}); return res.end('ok'); }
  // Keep health checks here; send every other HTTP request (pages, room links, assets) to the east host.
  // WebSocket upgrades are not 302'd — once the page is on the new host, the game opens /ws there.
  if (REDIRECT_TO && req.headers.upgrade !== 'websocket') {
    const dest = REDIRECT_TO + (req.url || '/');
    res.writeHead(302, { Location: dest, 'cache-control': 'no-cache' });
    return res.end();
  }
  if (u === '/' || u === '') u = '/index.html';
  const fp = path.normalize(path.join(PUB, u));
  if (!fp.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(fp, (err, data) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': MIME[path.extname(fp)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    if (u === '/index.html') {
      // absolute share-card URL so the Messages link preview shows the art
      const proto = (req.headers['x-forwarded-proto'] || 'http').split(',')[0]; const host = req.headers['x-forwarded-host'] || req.headers.host || '';
      const room = (req.url.match(/[?&]room=([A-Za-z]{4})/) || [])[1];
      let html = data.toString('utf8').replace('content="icons/og.png"', 'content="' + proto + '://' + host + '/icons/og.png"');
      if (room) html = html.replace('content="Always: a two-player journey"', 'content="Join my room ' + room.toUpperCase() + ' in Always"');
      return res.end(html);
    }
    res.end(data);
  });
});

const rooms = new Map(); // code -> {host, guest}
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ';
function newCode() { let c; do { c = ''; for (let i = 0; i < 4; i++) c += LETTERS[Math.floor(Math.random() * LETTERS.length)]; } while (rooms.has(c)); return c; }
// Optional network simulation for tests only (never set in production): NET_SIM="lagMs,jitterMs,spikeProb,spikeMs".
// Each client<->server leg gets lag/2 (+-jitter/2) each way, so client RTT ~= lag and phone-to-phone one-way ~= lag. Order is kept (TCP).
const SIM = (process.env.NET_SIM || '').split(',').map(Number); const simOn = SIM[0] > 0 || SIM[1] > 0;
function simDelay(ws, dir) { const k = dir + 'At'; const base = (SIM[0] || 0) / 2 + (Math.random() - 0.5) * (SIM[1] || 0) + (Math.random() < (SIM[2] || 0) ? (SIM[3] || 200) : 0); const at = Math.max(Date.now() + Math.max(0, base), ws[k] || 0); ws[k] = at; return at - Date.now(); }
function rawSend(ws, s) { if (ws && ws.readyState === 1) ws.send(s); }
function send(ws, o) { const s = typeof o === 'string' ? o : JSON.stringify(o); if (!ws || ws.readyState !== 1) return; if (simOn) setTimeout(() => rawSend(ws, s), simDelay(ws, 'out')); else ws.send(s); }

const wss = new WebSocketServer({ server, perMessageDeflate: false });
wss.on('connection', (ws, req) => {
  ws.room = null; ws.role = null; ws.isAlive = true;
  try { req.socket.setNoDelay(true); } catch (e) {} // no Nagle batching: small state packets go out immediately
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', (buf) => { if (simOn) { const s = buf.toString(); setTimeout(() => handle(ws, s), simDelay(ws, 'in')); } else handle(ws, buf.toString()); });
  ws.on('close', () => onClose(ws));
});
function handle(ws, s) {
  {
    if (ws.room && (s.charCodeAt(0) !== 123 || s.startsWith('{"t"'))) { relay(ws, s); return; } // game traffic: relay without parsing
    let m; try { m = JSON.parse(s); } catch (e) { return; }
    if (!m.c) { relay(ws, s); return; }
    if (m.c === 'host') {
      let code = (m.code || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
      const ex = code.length === 4 && rooms.get(code);
      const same = ex && ex.host && m.cid && ex.host.cid === m.cid; // the same phone coming back (WiFi blip / reload): take its room back
      if (same && ex.host !== ws) { const old = ex.host; ex.host = null; try { old.terminate(); } catch (e) {} }
      if (code.length !== 4 || (ex && ex.host && ex.host.readyState === 1 && ex.host !== ws)) code = newCode();
      ws.cid = m.cid;
      const r = rooms.get(code) || { host: null, guest: null };
      r.host = ws; rooms.set(code, r); ws.room = code; ws.role = 'host';
      send(ws, { c: 'hosted', code, save: saves[code] || null, guest: !!(r.guest && r.guest.readyState === 1) });
      if (r.guest) send(r.guest, { c: 'hostback' });
    } else if (m.c === 'join') {
      const code = (m.code || '').toUpperCase();
      const r = rooms.get(code);
      if (!r || !r.host || r.host.readyState !== 1) return send(ws, { c: 'error', msg: 'Room ' + code + ' is not open. Ask your friend to open the game.' });
      if (r.guest && r.guest.readyState === 1 && r.guest !== ws) { try { r.guest.close(); } catch (e) {} }
      r.guest = ws; ws.room = code; ws.role = 'guest';
      send(ws, { c: 'joined', code });
      send(r.host, { c: 'guest' });
    } else if (m.c === 'save') {
      if (ws.role === 'host' && ws.room) { saves[ws.room] = m.data; persist(); }
    } else if (m.c === 'ping') {
      send(ws, { c: 'pong', t: m.t, st: Date.now() });
    } else if (m.c === 'signal') {
      // WebRTC offer/answer/ICE: just hand the payload to the other phone
      if (ws.room) relay(ws, s);
    }
  }
}
function onClose(ws) {
  const r = ws.room && rooms.get(ws.room);
  if (!r) return;
  if (r.host === ws) { r.host = null; send(r.guest, { c: 'hostleft' }); }
  if (r.guest === ws) { r.guest = null; send(r.host, { c: 'guestleft' }); }
  if (!r.host && !r.guest) rooms.delete(ws.room);
}
function relay(ws, s) {
  const r = rooms.get(ws.room); if (!r) return;
  send(ws.role === 'host' ? r.guest : r.host, s);
}
setInterval(() => { wss.clients.forEach((ws) => { if (!ws.isAlive) return ws.terminate(); ws.isAlive = false; try { ws.ping(); } catch (e) {} }); }, 15000);

server.listen(PORT, '0.0.0.0', () => console.log('Always server on http://0.0.0.0:' + PORT));
