// Always: static file server + WebSocket room relay.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const PORT = +process.env.PORT || 8787;
// Set only on the legacy Oregon service so always-game.onrender.com room links still work.
// The Virginia service must NOT have this set, or it would bounce players back to itself.
const REDIRECT_TO = (process.env.REDIRECT_TO || '').replace(/\/$/, '');
const PUB = path.join(__dirname, '..', 'public');
const SAVE_FILE = path.join(__dirname, 'saves.json');
// Optional: where the two private song files live outside git (e.g. a Render disk). Defaults to public/audio/songs.
// PREVIEW_UNLOCK_ALL=1 (preview builds only): the client unlocks every chapter/step and shows a small PREVIEW tag. Unset in production.
const PREVIEW = process.env.PREVIEW_UNLOCK_ALL === '1';
const SONGS_DIR = process.env.SONGS_DIR ? path.resolve(process.env.SONGS_DIR) : null;
const MIME = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css',
  '.png':'image/png', '.json':'application/json', '.webmanifest':'application/manifest+json', '.svg':'image/svg+xml',
  '.wav':'audio/wav', '.m4a':'audio/mp4', '.mp3':'audio/mpeg', '.txt':'text/plain; charset=utf-8' };

// ---- Private-site gate (Jim + Sarah only). Off when GAME_PASSWORD is unset (local runs, tests). ----
// One password screen, then an httpOnly signed cookie for ~a year so each phone only types it once.
// Everything (pages, assets, songs, the WebSocket) needs the cookie, except /health(z), /robots.txt and the share-card image.
const GAME_PASSWORD = process.env.GAME_PASSWORD || '';
const GATE_ON = !!GAME_PASSWORD;
const GATE_KEY = crypto.createHash('sha256').update('always-gate|' + (process.env.GATE_SECRET || '') + '|' + GAME_PASSWORD).digest(); // changing the password signs everyone out
const COOKIE = 'always_pass', YEAR = 365 * 24 * 3600;
const OPEN = new Set(['/health', '/healthz', '/robots.txt', '/icons/og.png', '/gate', '/favicon.ico']);
function sign(v) { return crypto.createHmac('sha256', GATE_KEY).update(v).digest('base64url'); }
function makeToken() { const exp = String(Math.floor(Date.now() / 1000) + YEAR); return exp + '.' + sign(exp); }
function cookieOf(req) { const h = req.headers.cookie || ''; for (const part of h.split(';')) { const i = part.indexOf('='); if (i > 0 && part.slice(0, i).trim() === COOKIE) return decodeURIComponent(part.slice(i + 1).trim()); } return ''; }
function authed(req) {
  if (!GATE_ON) return true;
  const t = cookieOf(req), i = t.indexOf('.'); if (i < 1) return false;
  const exp = t.slice(0, i), sig = t.slice(i + 1), want = sign(exp);
  if (sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return false;
  return +exp > Date.now() / 1000;
}
function pwOk(pw) { const a = crypto.createHash('sha256').update(String(pw || '')).digest(), b = crypto.createHash('sha256').update(GAME_PASSWORD).digest(); return crypto.timingSafeEqual(a, b); }
const tries = new Map(); // ip -> [count, windowStart]
function limited(req) { const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim(); const now = Date.now(); let t = tries.get(ip); if (!t || now - t[1] > 10 * 60 * 1000) { t = [0, now]; tries.set(ip, t); } t[0]++; return t[0] > 12; }
function safeNext(n) { n = String(n || '/'); return n.startsWith('/') && !n.startsWith('//') ? n : '/'; }
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function gatePage(next, bad) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow,noarchive"><meta name="theme-color" content="#1a1220"><title>Always.</title>
<meta property="og:title" content="Always"><meta property="og:image" content="/icons/og.png">
<style>
*{box-sizing:border-box}html,body{margin:0;height:100%;background:#1a1220;color:#fff6e0;font-family:ui-monospace,Menlo,monospace}
body{display:flex;align-items:center;justify-content:center;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
background:radial-gradient(ellipse at 50% 120%,#5a2a4a 0,#2a1a3a 45%,#1a1220 75%)}
.stars{position:fixed;inset:0;pointer-events:none;background-image:radial-gradient(#fff6c8 1px,transparent 1px),radial-gradient(#ffd75e 1px,transparent 1px);background-size:53px 47px,97px 89px;background-position:0 0,23px 31px;opacity:.35}
form{position:relative;width:min(340px,88vw);padding:26px 22px 22px;background:#2a1e36;border:4px solid #fff6e0;box-shadow:0 0 0 4px #1a1220,8px 8px 0 4px #0e0a14;image-rendering:pixelated;text-align:center}
h1{margin:0 0 4px;font-size:44px;letter-spacing:2px;text-shadow:3px 3px 0 #1a1220,-1px -1px 0 #1a1220}
.hearts{display:flex;gap:10px;justify-content:center;margin:8px 0 14px}
.h{width:4px;height:4px;color:#ff8a1e;box-shadow:4px 0,8px 0,16px 0,20px 0,24px 0,0 4px,4px 4px,8px 4px,12px 4px,16px 4px,20px 4px,24px 4px,28px 4px,4px 8px,8px 8px,12px 8px,16px 8px,20px 8px,24px 8px,8px 12px,12px 12px,16px 12px,20px 12px,12px 16px,16px 16px;margin-right:28px;margin-bottom:16px}
.h.g{color:#5ad04a}
p{margin:0 0 14px;font-size:13px;color:#d8c8e0}
input{width:100%;font:inherit;font-size:18px;padding:12px;background:#fff6e0;color:#1a1220;border:3px solid #1a1220;border-radius:0;outline:none;text-align:center}
input:focus{box-shadow:0 0 0 3px #ffd75e}
button{margin-top:12px;width:100%;font:inherit;font-weight:bold;font-size:18px;padding:12px;background:#ff8a1e;color:#1a1220;border:3px solid #1a1220;box-shadow:0 4px 0 #a04a08;border-radius:0;cursor:pointer}
button:active{transform:translateY(3px);box-shadow:0 1px 0 #a04a08}
.bad{color:#ff8a7a;font-size:13px;margin:10px 0 0;min-height:16px}
</style></head><body><div class="stars"></div>
<form method="post" action="/gate" autocomplete="on">
<h1>Always.</h1><div class="hearts"><div class="h"></div><div class="h g"></div></div>
<p>Just for James &amp; Sarah.</p>
<input type="hidden" name="next" value="${esc(next)}">
<input type="text" name="username" value="always" autocomplete="username" hidden>
<input type="password" name="pw" inputmode="numeric" pattern="[0-9]*" placeholder="password" autocomplete="current-password" autofocus required>
<button type="submit">Let us in</button>
<div class="bad">${bad ? esc(bad) : ''}</div>
</form></body></html>`;
}
function readBody(req, cb) { let b = ''; req.on('data', (d) => { b += d; if (b.length > 4096) req.destroy(); }); req.on('end', () => cb(b)); }
const NOINDEX = { 'x-robots-tag': 'noindex, nofollow, noarchive' };

let saves = {};
try { saves = JSON.parse(fs.readFileSync(SAVE_FILE, 'utf8')); } catch (e) {}
let saveTimer = null;
function persist() { clearTimeout(saveTimer); saveTimer = setTimeout(() => fs.writeFile(SAVE_FILE, JSON.stringify(saves), () => {}), 500); }

const server = http.createServer((req, res) => {
  let u = decodeURIComponent((req.url || '/').split('?')[0]);
  if (u === '/health' || u === '/healthz') { res.writeHead(200, {'content-type':'text/plain'}); return res.end('ok'); }
  if (u === '/config') { if (GATE_ON && !authed(req)) { res.writeHead(401, { 'content-type': 'text/plain' }); return res.end('locked'); } res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); return res.end(JSON.stringify({ previewUnlockAll: PREVIEW })); }
  if (u === '/robots.txt') { res.writeHead(200, { 'content-type': 'text/plain', ...NOINDEX }); return res.end('User-agent: *\nDisallow: /\n'); }
  // Keep health checks here; send every other HTTP request (pages, room links, assets) to the east host.
  // WebSocket upgrades are not 302'd — once the page is on the new host, the game opens /ws there.
  if (REDIRECT_TO && req.headers.upgrade !== 'websocket') {
    const dest = REDIRECT_TO + (req.url || '/');
    res.writeHead(302, { Location: dest, 'cache-control': 'no-cache' });
    return res.end();
  }
  if (GATE_ON && u === '/gate' && req.method === 'POST') {
    return readBody(req, (body) => {
      const f = new URLSearchParams(body), next = safeNext(f.get('next'));
      if (limited(req)) { res.writeHead(429, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...NOINDEX }); return res.end(gatePage(next, 'Too many tries. Wait a few minutes.')); }
      if (!pwOk(f.get('pw'))) { res.writeHead(401, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...NOINDEX }); return res.end(gatePage(next, 'Not quite. Try again.')); }
      const secure = (req.headers['x-forwarded-proto'] || '').split(',')[0] === 'https' ? '; Secure' : '';
      res.writeHead(303, { Location: next, 'set-cookie': COOKIE + '=' + encodeURIComponent(makeToken()) + '; Max-Age=' + YEAR + '; Path=/; HttpOnly; SameSite=Lax' + secure, 'cache-control': 'no-store', ...NOINDEX });
      return res.end();
    });
  }
  if (GATE_ON && !OPEN.has(u) && !authed(req)) {
    // pages get the password screen (keeping ?room= links); assets/songs just get a 401
    const page = u === '/' || u === '' || u === '/index.html' || u === '/gate';
    if (!page) { res.writeHead(401, { 'content-type': 'text/plain', 'cache-control': 'no-store', ...NOINDEX }); return res.end('locked'); }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...NOINDEX });
    return res.end(gatePage(u === '/gate' ? '/' : (req.url || '/'), ''));
  }
  if (u === '/gate') { res.writeHead(303, { Location: '/' }); return res.end(); }
  if (u === '/' || u === '') u = '/index.html';
  const songs = SONGS_DIR && u.startsWith('/audio/songs/');
  const root = songs ? SONGS_DIR : PUB;
  const fp = path.normalize(songs ? path.join(SONGS_DIR, u.slice('/audio/songs/'.length)) : path.join(PUB, u));
  if (!fp.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(fp, (err, data) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': MIME[path.extname(fp)] || 'application/octet-stream', 'cache-control': 'no-cache', ...NOINDEX });
    if (u === '/index.html') {
      // absolute share-card URL so the Messages link preview shows the art
      const proto = (req.headers['x-forwarded-proto'] || 'http').split(',')[0]; const host = req.headers['x-forwarded-host'] || req.headers.host || '';
      const room = (req.url.match(/[?&]room=([A-Za-z]{4})/) || [])[1];
      let html = data.toString('utf8').replace('content="icons/og.png"', 'content="' + proto + '://' + host + '/icons/og.png"');
      if (room) html = html.replace('content="Always: a two-player journey"', 'content="Join my room ' + room.toUpperCase() + ' in Always"');
      if (PREVIEW) html = html.replace('</head>', '<script>window.ALWAYS_PREVIEW=true</script></head>');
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

// the WebSocket needs the same cookie as the pages (browsers send it on the same-origin upgrade)
const wss = new WebSocketServer({ server, perMessageDeflate: false, verifyClient: (info, cb) => authed(info.req) ? cb(true) : cb(false, 401, 'locked') });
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

server.listen(PORT, '0.0.0.0', () => console.log('Always server on http://0.0.0.0:' + PORT + (GATE_ON ? ' (password gate ON)' : '')));
