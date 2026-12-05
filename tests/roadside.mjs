// D: roadside hammocks on RD-1/RD-3/RD-2: a spot is found, both heroes under it -> they hop in, sit, full hearts, hop back out.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); const errs = []; let fail = 0;
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
const ok = (n, c, d = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fail++; };
await p.goto(url); await p.waitForTimeout(600);
for (const [id, step] of [['RD-1', 1], ['RD-3', 6], ['RD-2', 7]]) {
  await p.evaluate((st) => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.startStep(8, st); }, step);
  await p.waitForFunction((id) => app.scene && app.scene.id === id && app.scene.players, id, { timeout: 8000 });
  const sp = await p.evaluate(() => app.scene.road && app.scene.road.spot); ok(id + ': hammock spot found', !!sp, JSON.stringify(sp));
  if (!sp) continue;
  await p.evaluate(() => { const s = app.scene, r = s.road; s.players.forEach((q, i) => { q.x = r.mid - 10 + i * 20; q.y = r.spot.gy - 0.01; q.vx = q.vy = 0; q.hp = 1; q.safe = { x: q.x, y: q.y }; q.rx = q.x; q.ry = q.y; }); s.snapCam && s.snapCam(); });
  await p.waitForTimeout(1400);
  const st = await p.evaluate(() => { const s = app.scene; return { used: s.road.used, rest: s.road.rest, anim: s.players.map(q => q.anim), hp: s.players.map(q => q.hp) }; });
  ok(id + ': both under it -> hop in, sit, full hearts', st.used && st.rest > 0 && st.anim.every(a => a === 'sit') && st.hp.every(h => h === 3), JSON.stringify(st));
  await p.screenshot({ path: `screenshots/roadside-${id}.png` });
  await p.waitForTimeout(4500);
  const af = await p.evaluate(() => { const s = app.scene; return { rest: s.road.rest, st: s.players.map(q => q.state + ':' + q.anim) }; });
  ok(id + ': hop back out, back on the road', af.rest === 0 && af.st.every(x => x.startsWith('ok')), JSON.stringify(af));
}
// online: each phone walks its own hero under it; host seats both, guest sees itself seated
{ const mk = async (n) => { const c = await b.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const q = await c.newPage(); q.on('pageerror', e => errs.push(n + ': ' + e.message)); return q; };
  const host = await mk('host'), guest = await mk('guest');
  await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
  await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
  await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer); await host.waitForTimeout(800);
  await host.evaluate(() => app.startStep(8, 1)); await guest.waitForFunction(() => app.scene && app.scene.id === 'RD-1' && app.scene.road, null, { timeout: 10000 }); await host.waitForTimeout(1500);
  await host.evaluate(() => { const s = app.scene, r = s.road, q = s.players[0]; q.x = r.mid - 10; q.y = r.spot.gy - 0.01; q.vx = q.vy = 0; q.hp = 1; q.rx = q.x; q.ry = q.y; });
  await guest.evaluate(() => { const s = app.scene, r = s.road, q = s.players[1]; q.x = r.mid + 10; q.y = r.spot.gy - 0.01; q.vx = q.vy = 0; q.hp = 1; q.rx = q.x; q.ry = q.y; });
  await host.waitForTimeout(1500);
  const gs = await guest.evaluate(() => { const s = app.scene; return { used: s.road.used, rest: +s.road.rest.toFixed(2), me: s.players[1].anim, hp: s.players[1].hp }; });
  ok('online: guest hero seated in the hammock with full hearts', gs.used && gs.rest > 0 && gs.me === 'sit' && gs.hp === 3, JSON.stringify(gs));
  await guest.screenshot({ path: 'screenshots/roadside-online-guest.png' }); }
ok('no page errors', !errs.length, errs.join(' | '));
console.log(fail ? 'SOME FAIL' : 'ALL PASS'); await b.close();
