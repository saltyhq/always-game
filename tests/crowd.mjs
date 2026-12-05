// Item 16: NO-2 crowd flow. Fans walk the ground floor; hand in hand = full speed + barely jostled; apart = slowed + carried.
// Both phones see the same crowd (synced level clock).
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0; const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); return p; };
const p = await mk('solo', { width: 956, height: 440 }); await p.goto(url); await p.waitForTimeout(600);
await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
const start = async (pg) => pg.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); const ci = 2, si = CHAPTERS[2].steps.findIndex(s => s[1] === 'NO-2'); app.cur = { ci, si }; app.startStep(ci, si); });
await start(p); await p.waitForTimeout(1500);
const r = await p.evaluate(() => { const sc = app.scene, c = sc.crowd; if (!c) return null; const [a, bq] = sc.players;
  let gx = -1; for (let x = 6; x < c.surf.length - 6; x++) if (c.surf[x] >= 0 && c.surf[x + 1] >= 0 && c.surf[x - 1] >= 0) { gx = x; break; }
  const X = gx * 16 + 8, Y = c.surf[gx]; a.x = X; a.y = Y; a.onGround = true; bq.x = X + 12; bq.y = Y; const hand = [c.together(a), c.mul(a)]; bq.x = X + 200; const apart = [c.together(a), c.mul(a)];
  // force a fan onto the hero and compare carry
  const f = c.fans[0]; f.x0 = ((X - f.v * sc.lt) % c.W + c.W) % c.W; const carryApart = c.carry(a, 1); bq.x = X + 12; const carryHand = c.carry(a, 1);
  return { fans: c.fans.length, hand, apart, carryApart, carryHand, surfCols: Array.from(c.surf).filter(v => v >= 0).length }; });
ok('NO-2 has a crowd', r && r.fans >= 8, JSON.stringify(r));
ok('hand in hand = full speed', r && r.hand[0] === 'hand' && r.hand[1] === 1);
ok('apart = slowed', r && r.apart[0] === 'apart' && r.apart[1] < 0.8);
ok('crowd carries you more when apart', r && Math.abs(r.carryApart) > Math.abs(r.carryHand) * 3 && Math.abs(r.carryApart) > 10);
await p.waitForTimeout(3500); await p.screenshot({ path: 'screenshots/crowd-hand.png' });
await p.evaluate(() => { const sc = app.scene; sc.players[1].x += 220; }); await p.waitForTimeout(300); await p.screenshot({ path: 'screenshots/crowd-apart.png' });
// two phones see the same crowd
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 852, height: 393 });
await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer);
await start(host); await guest.waitForFunction(() => app.scene && app.scene.crowd, null, { timeout: 10000 }); await host.waitForTimeout(2500);
const pos = await Promise.all([host, guest].map(pg => pg.evaluate(() => { const c = app.scene.crowd; return c.fans.slice(0, 6).map(f => Math.round(c.fx(f))); })));
const diff = Math.max(...pos[0].map((v, i) => { const d = Math.abs(v - pos[1][i]); return Math.min(d, 10000 - d); }));
ok('both phones see the same crowd (within a few px)', diff < 12, JSON.stringify(pos));
ok('no page errors', !errs.length, errs.join(' | '));
console.log(fails ? 'SOME FAIL' : 'ALL PASS'); await b.close();
