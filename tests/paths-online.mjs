// Path kit online: the guest throws a parcel (host simulates), plants a seed; timed doors agree on both phones.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const errs = []; let fail = 0;
const ok = (n, c, d = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fail++; };
const mk = async (n) => { const c = await b.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const q = await c.newPage(); q.on('pageerror', e => errs.push(n + ': ' + e.message)); q.on('console', m => { if (m.type() === 'error') errs.push(n + ': ' + m.text()); }); return q; };
const host = await mk('host'), guest = await mk('guest');
await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer); await host.waitForTimeout(800);
const go = async (ci, si, id) => { await host.evaluate(([ci, si]) => app.startStep(ci, si), [ci, si]); await guest.waitForFunction((id) => app.scene && app.scene.id === id && app.scene.kit, id, { timeout: 10000 }); await host.waitForTimeout(1200); };
const put = (pg, slot, x, y) => pg.evaluate(([slot, x, y]) => { const s = app.scene, q = s.players[slot]; q.x = q.rx = x; q.y = q.ry = y; q.vx = q.vy = 0; q.safe = { x, y }; s.updateCamera(0, true); }, [slot, x, y]);
// NO-1 parcel: guest picks it up and throws it across the gap
await go(2, 2, 'NO-1');
{ const r = await host.evaluate(() => { const o = app.scene.kit.parcels[0]; return { x: o.x, y: o.y }; });
  await put(host, 0, r.x + 160, r.y); await put(guest, 1, r.x, r.y); await host.waitForTimeout(800);
  const h = await host.evaluate(() => app.scene.kit.parcels[0].holder); const gh = await guest.evaluate(() => app.scene.kit.parcels[0].holder);
  ok('online: guest picks up the parcel (host decides, guest sees it)', h === 1 && gh === 1, h + '/' + gh);
  await guest.evaluate(() => { app.scene.players[1].face = 1; }); await guest.keyboard.press('KeyX'); await host.waitForTimeout(1200);
  const o = await host.evaluate(() => { const o = app.scene.kit.parcels[0]; return { x: Math.round(o.x), h: o.holder }; }); const og = await guest.evaluate(() => { const o = app.scene.kit.parcels[0]; return { x: Math.round(o.x), h: o.holder }; });
  const gx = await host.evaluate(() => [Math.round(app.scene.players[1].x), Math.round(app.scene.players[0].x)]); ok('online: guest throw flies on the host and mirrors back', o.x - r.x > 50 && Math.abs(o.x - og.x) < 8 && o.h !== 1, JSON.stringify([o, og, gx, r])); await guest.screenshot({ path: 'screenshots/path-online-parcel-guest.png' }); }
// 3-2 timed doors: both phones agree
await go(5, 5, '3-2');
{ const a = await host.evaluate(() => { const s = app.scene, d = s.L.tdoors[0]; return [s.lt, s.kit.doorOpen(d)]; }); const g = await guest.evaluate(() => { const s = app.scene, d = s.L.tdoors[0]; return [s.lt, s.kit.doorOpen(d)]; });
  ok('online: level clocks agree, so timed doors agree', Math.abs(a[0] - g[0]) < 0.3, JSON.stringify([a, g])); }
// 6-2 seed + plant from the guest
await go(9, 2, '6-2');
{ const r = await host.evaluate(() => { const s = app.scene, sd = s.L.seeds[0], so = s.L.soil[0]; return { sx: sd.x, sy: sd.y, ox: so.x, oy: so.y, g: so.g }; });
  await put(host, 0, r.ox - 50, r.oy); await put(guest, 1, r.sx, r.sy + 7); await host.waitForTimeout(600); await put(guest, 1, r.ox, r.oy); await host.waitForTimeout(600);
  await guest.keyboard.press('KeyX'); await host.waitForTimeout(1500);
  const lat = await host.evaluate((g) => app.scene.latched.has(g), r.g); const glat = await guest.evaluate((g) => app.scene.latched.has(g), r.g);
  ok('online: guest grabs a seed and plants it -> vines on both phones', lat && glat, lat + '/' + glat); await guest.screenshot({ path: 'screenshots/path-online-vines-guest.png' }); }
ok('no page errors', !errs.length, errs.slice(0, 4).join(' | '));
console.log(fail ? 'SOME FAIL' : 'ALL PASS'); await b.close();
