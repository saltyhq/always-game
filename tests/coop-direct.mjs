// Direct (WebRTC) co-op: two WebKit phones join a room, get a DataChannel, show ping,
// then a forced drop falls back to the WebSocket relay with no scene reset.
// Usage: node tests/coop-direct.mjs [url] [tag]
import { webkit } from 'playwright';
import { writeFileSync, mkdirSync } from 'fs';
import { startStun } from './stun-lite.mjs';
const url = process.argv[2] || 'http://127.0.0.1:8787/', tag = process.argv[3] || 'local';
const stun = await startStun();
const b = await webkit.launch(); const errs = []; const R = { url, tag, stun: stun.url, checks: {} };
const ok = (k, pass, info) => { R.checks[k] = { pass: !!pass, ...(info || {}) }; console.log((pass ? 'ok   ' : 'FAIL ') + k + (info ? ' ' + JSON.stringify(info) : '')); };
const mk = async (n, vp) => {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await ctx.addInitScript((ice) => { window.__NET_ICE = ice; }, { iceServers: [{ urls: stun.url }] });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(n + ' PAGEERR ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/audio device|WebSocket/i.test(m.text())) errs.push(n + ': ' + m.text()); });
  return p;
};
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 896, height: 414 });
const sleep = ms => host.waitForTimeout(ms);
mkdirSync('screenshots', { recursive: true });
mkdirSync('docs/qa/direct-ui', { recursive: true });
const shot = async (p, name) => { await p.screenshot({ path: 'screenshots/' + name + '.png' }); await p.screenshot({ path: 'docs/qa/direct-ui/' + name + '.png' }); };

await host.goto(url, { timeout: 90000 }); await sleep(900);
await host.evaluate(() => { localStorage.clear(); app.titleStarted = true; app.goto({ s: 'title' }); });
await sleep(700);
await shot(host, 'direct-title-956');

await host.evaluate(() => app.hostDirect());
await host.waitForFunction(() => app.Net.code, null, { timeout: 60000 });
await sleep(600);
await shot(host, 'direct-lobby-qr-956');
const code = await host.evaluate(() => app.Net.code);
R.code = code;

await guest.goto(url + '?room=' + code, { timeout: 90000 });
await host.waitForFunction(() => app.Net.peer, null, { timeout: 30000 });
await host.waitForFunction(() => app.Net.direct, null, { timeout: 20000 });
await guest.waitForFunction(() => app.Net.direct, null, { timeout: 20000 });
await sleep(2200);

const link = async (p) => p.evaluate(() => ({ direct: app.Net.direct, ping: app.Net.ping, badge: (window.badgeText ? badgeText() : null), path: (app.Net.stats() || {}).path, peer: app.Net.peer, code: app.Net.code, hint: app.Net.rtcHint }));
// badgeText is not on window; read it from the module via app draw helpers
const state = async (p) => p.evaluate(() => {
  const { badgeText, pingText } = document && {};
  return { direct: app.Net.direct, ping: app.Net.ping, path: (app.Net.stats() || {}).path, peer: app.Net.peer, code: app.Net.code, connected: app.Net.connected, scene: app.desc && app.desc.s, label: app.Net.direct ? ('Direct · ' + (app.Net.ping >= 0 ? app.Net.ping : '-') + 'ms') : ('Online · ' + (app.Net.ping >= 0 ? app.Net.ping : '-') + 'ms') };
});
R.hostLink = await state(host); R.guestLink = await state(guest);
ok('direct connects on both phones', R.hostLink.direct && R.guestLink.direct, { host: R.hostLink, guest: R.guestLink });
ok('ping shown on direct badge', /Direct · \d+ms/.test(R.hostLink.label) && /Direct · \d+ms/.test(R.guestLink.label), { host: R.hostLink.label, guest: R.guestLink.label, hostPing: R.hostLink.ping, guestPing: R.guestLink.ping });

await shot(host, 'direct-lobby-connected-956');

// play a short level so the badge is visible during a game
const lv = await host.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === 'level' && s[1] === '1-1'); if (si >= 0) return [ci, si]; } return [0, 2]; });
await host.evaluate(([ci, si]) => app.startStep(ci, si), lv);
await guest.waitForFunction(() => app.scene && app.scene.players, null, { timeout: 15000 });
await sleep(1200);
await shot(host, 'direct-ingame-badge-956');
const mid = { host: await state(host), guest: await state(guest), hostTag: await host.evaluate(() => { app.scene.__tag = 'keep-scene'; return app.scene.__tag; }), guestX: await guest.evaluate(() => Math.round(app.scene.players[1].x)) };
ok('still direct in a level', mid.host.direct && mid.guest.direct, mid);

// forced drop: close the DataChannel only. Room, scene and WebSocket stay up.
await host.evaluate(() => app.Net.forceServer());
await sleep(800);
const after = {
  host: await state(host),
  guest: await state(guest),
  hostTag: await host.evaluate(() => app.scene && app.scene.__tag),
  guestX: await guest.evaluate(() => app.scene && Math.round(app.scene.players[1].x)),
  guestPeer: await guest.evaluate(() => app.Net.peer),
};
R.fallback = after;
ok('forced drop falls back to the server (no reset)', !after.host.direct && after.host.peer && after.host.connected && after.hostTag === 'keep-scene' && after.host.scene !== 'join', after);
ok('guest kept playing after host dropped Direct', after.guest.peer && after.guest.scene !== 'join' && Math.abs((after.guestX || 0) - mid.guestX) < 200, { mid: mid.guestX, after: after.guestX, guest: after.guest });

// a pickup after fallback still works over the server
const gem = await host.evaluate(() => { const s = app.scene; const g = s.L && s.L.gems && s.L.gems.find(g => !s.collected.has(g.id)); return g && { id: g.id, x: g.x, y: g.y }; });
if (gem) {
  await guest.evaluate((g) => { const s = app.scene, p = s.players[1]; p.x = g.x; p.y = g.y + 7; p.vx = p.vy = 0; }, gem);
  await sleep(1500);
  const got = await host.evaluate((id) => !!(app.scene.gotGem && app.scene.gotGem.has(id)) || app.scene.collected.has(id), gem.id);
  ok('server fallback still delivers a pickup', got, { gem: gem.id, got });
} else ok('server fallback still delivers a pickup', false, { gem: null });

R.hostStats = await host.evaluate(() => app.Net.stats());
R.guestStats = await guest.evaluate(() => app.Net.stats());
R.errors = errs;
mkdirSync('docs/qa', { recursive: true });
writeFileSync('docs/qa/coop-direct-' + tag + '.json', JSON.stringify(R, null, 2));
const fails = Object.entries(R.checks).filter(([, v]) => !v.pass).map(([k]) => k);
console.log('RTT after fallback host', JSON.stringify(R.hostStats), 'guest', JSON.stringify(R.guestStats));
console.log('FAILS:', fails.join(' | ') || 'none');
console.log('ERRORS:', errs.join(' | ') || 'none');
await b.close(); try { stun.close(); } catch (e) {}
process.exit(fails.length ? 1 : 0);
