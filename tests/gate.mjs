// Private-site gate: with GAME_PASSWORD set, everything but /health, /robots.txt and the share image needs the signed cookie
// (pages show the password screen, assets/songs 401, the WebSocket is refused); right password -> 1-year httpOnly cookie
// and a redirect back to the same ?room= link; wrong password stays out. Without GAME_PASSWORD the gate is off.
import { spawn } from 'child_process';
import { webkit } from 'playwright';
import WebSocket from 'ws';
let fails = 0; const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const start = (port, env) => new Promise((res) => { const p = spawn('node', ['server/server.js'], { env: { ...process.env, PORT: String(port), ...env }, stdio: ['ignore', 'pipe', 'inherit'] }); p.stdout.on('data', (d) => { if (/Always server/.test(d)) res(p); }); });
const wsTry = (url, cookie) => new Promise((res) => { const w = new WebSocket(url, cookie ? { headers: { cookie } } : {}); w.on('open', () => { w.close(); res('open'); }); w.on('unexpected-response', (q, r) => res(r.statusCode)); w.on('error', (e) => res('err')); });
const srv = await start(8841, { GAME_PASSWORD: '1357913579' }); const U = 'http://127.0.0.1:8841';
try {
  const h = await fetch(U + '/health'); ok('/health stays open', h.status === 200 && (await h.text()) === 'ok');
  const r = await fetch(U + '/robots.txt'); const rt = await r.text(); ok('robots.txt disallows all', r.status === 200 && /Disallow: \//.test(rt));
  const og = await fetch(U + '/icons/og.png'); ok('share-card image stays open', og.status === 200);
  const pg = await fetch(U + '/?room=ABCD'); const html = await pg.text(); ok('page shows the password screen', pg.status === 200 && /Always\./.test(html) && /name="pw"/.test(html) && !/js\/main\.js/.test(html), String(pg.status));
  ok('noindex header + meta', pg.headers.get('x-robots-tag') === 'noindex, nofollow, noarchive' && /noindex/.test(html));
  ok('password field opens the numeric keypad on iPhone', /name="pw"[^>]*inputmode="numeric"/.test(html) && /pattern="\[0-9\]\*"/.test(html));
  ok('room link survives the gate', /value="\/\?room=ABCD"/.test(html));
  const js = await fetch(U + '/js/main.js'); ok('assets locked (401)', js.status === 401);
  const song = await fetch(U + '/audio/songs/simple-life.m4a'); ok('songs locked (401)', song.status === 401);
  ok('WebSocket refused without the cookie', (await wsTry('ws://127.0.0.1:8841/ws')) === 401);
  const bad = await fetch(U + '/gate', { method: 'POST', body: 'pw=nope&next=%2F', headers: { 'content-type': 'application/x-www-form-urlencoded' }, redirect: 'manual' });
  ok('wrong password stays out', bad.status === 401 && !bad.headers.get('set-cookie'));
  const good = await fetch(U + '/gate', { method: 'POST', body: 'pw=1357913579&next=%2F%3Froom%3DABCD', headers: { 'content-type': 'application/x-www-form-urlencoded' }, redirect: 'manual' });
  const sc = good.headers.get('set-cookie') || ''; const cookie = sc.split(';')[0];
  ok('right password: 303 back to the room link', good.status === 303 && good.headers.get('location') === '/?room=ABCD', good.status + ' ' + good.headers.get('location'));
  ok('cookie is httpOnly, ~1 year, SameSite=Lax', /HttpOnly/.test(sc) && /Max-Age=31536000/.test(sc) && /SameSite=Lax/.test(sc), sc);
  const evil = await fetch(U + '/gate', { method: 'POST', body: 'pw=1357913579&next=%2F%2Fevil.com', headers: { 'content-type': 'application/x-www-form-urlencoded' }, redirect: 'manual' });
  ok('no open redirect', evil.headers.get('location') === '/');
  const in1 = await fetch(U + '/js/main.js', { headers: { cookie } }); ok('cookie unlocks assets', in1.status === 200);
  const in2 = await fetch(U + '/', { headers: { cookie } }); ok('cookie unlocks the game page', /js\/main\.js/.test(await in2.text()));
  ok('cookie unlocks the WebSocket', (await wsTry('ws://127.0.0.1:8841/ws', cookie)) === 'open');
  const forged = cookie.replace(/\.(.)/, (m, c) => '.' + (c === 'A' ? 'B' : 'A'));
  ok('forged cookie refused', (await fetch(U + '/js/main.js', { headers: { cookie: forged } })).status === 401);
  // real browser: type the password once, then the game boots and remembers it
  const b = await webkit.launch(); const ctx = await b.newContext({ viewport: { width: 956, height: 440 } }); const p = await ctx.newPage();
  await p.goto(U + '/?room=WXYZ'); await p.screenshot({ path: 'screenshots/gate.png' });
  await p.fill('input[name=pw]', '1357913579'); await Promise.all([p.waitForNavigation(), p.click('button')]);
  await p.waitForFunction(() => window.app && app.scene, null, { timeout: 15000 }).catch(() => {});
  ok('browser: password once, then the game boots on the room link', await p.evaluate(() => !!window.app) && p.url().endsWith('/?room=WXYZ'), p.url());
  const p2 = await ctx.newPage(); await p2.goto(U + '/'); await p2.waitForTimeout(800);
  ok('browser: remembered on the next visit', await p2.evaluate(() => !!window.app));
  await b.close();
} finally { srv.kill(); }
const off = await start(8842, { GAME_PASSWORD: '' });
try { const t = await fetch('http://127.0.0.1:8842/js/main.js'); ok('no GAME_PASSWORD = gate off', t.status === 200); ok('gate off: WebSocket open', (await wsTry('ws://127.0.0.1:8842/ws')) === 'open'); } finally { off.kill(); }
console.log(fails ? 'SOME FAIL' : 'ALL PASS'); process.exit(fails ? 1 : 0);
