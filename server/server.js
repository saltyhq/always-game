// Always: static file server + WebSocket room relay.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = +process.env.PORT || 8787;
const PUB = path.join(__dirname, '..', 'public');
const SAVE_FILE = path.join(__dirname, 'saves.json');
const MIME = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css',
  '.png':'image/png', '.json':'application/json', '.webmanifest':'application/manifest+json', '.svg':'image/svg+xml' };

let saves = {};
try { saves = JSON.parse(fs.readFileSync(SAVE_FILE, 'utf8')); } catch (e) {}
let saveTimer = null;
function persist() { clearTimeout(saveTimer); saveTimer = setTimeout(() => fs.writeFile(SAVE_FILE, JSON.stringify(saves), () => {}), 500); }

const server = http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/health' || u === '/healthz') { res.writeHead(200, {'content-type':'text/plain'}); return res.end('ok'); }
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
function send(ws, o) { if (ws && ws.readyState === 1) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); }

const wss = new WebSocketServer({ server, perMessageDeflate: false });
wss.on('connection', (ws) => {
  ws.room = null; ws.role = null; ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', (buf) => {
    const s = buf.toString();
    if (ws.room && s.charCodeAt(0) !== 123 /* not control '{' with c: */) { relay(ws, s); return; }
    let m; try { m = JSON.parse(s); } catch (e) { return; }
    if (!m.c) { relay(ws, s); return; }
    if (m.c === 'host') {
      let code = (m.code || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
      const ex = code.length === 4 && rooms.get(code);
      if (code.length !== 4 || (ex && ex.host && ex.host.readyState === 1 && ex.host !== ws)) code = newCode();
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
      send(ws, { c: 'pong', t: m.t });
    }
  });
  ws.on('close', () => {
    const r = ws.room && rooms.get(ws.room);
    if (!r) return;
    if (r.host === ws) { r.host = null; send(r.guest, { c: 'hostleft' }); }
    if (r.guest === ws) { r.guest = null; send(r.host, { c: 'guestleft' }); }
    if (!r.host && !r.guest) rooms.delete(ws.room);
  });
});
function relay(ws, s) {
  const r = rooms.get(ws.room); if (!r) return;
  send(ws.role === 'host' ? r.guest : r.host, s);
}
setInterval(() => { wss.clients.forEach((ws) => { if (!ws.isAlive) return ws.terminate(); ws.isAlive = false; try { ws.ping(); } catch (e) {} }); }, 15000);

server.listen(PORT, '0.0.0.0', () => console.log('Always server on http://0.0.0.0:' + PORT));
