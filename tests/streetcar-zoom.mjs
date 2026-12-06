// St. Charles Streetcar: pinch-to-zoom the window (WebKit, real canvas touch handlers with two fingers) + the sightseeing pass
// (tiny details only tappable zoomed in). Checks: pinch zooms 1x-3x about the fingers, a pinch never waves/points, a plain tap still
// does (on release), tiny sights need >= 1.6x, the badge resets to 1x, zoom is per phone, a tiny sight spotted on one phone shows on both.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0; const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); return p; };
const SHOT = 'docs/qa/streetcar/';
const start = (pg) => pg.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); for (const [ci, C] of CHAPTERS.entries()) { const si = C.steps.findIndex(s => s[1] === 'streetcar'); if (si >= 0) { app.paused = null; app.startStep(ci, si); return [ci, si]; } } });
const toPlay = async (pg) => { await pg.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'streetcar' && app.scene.t > 0.2); await pg.evaluate(() => { const sc = app.scene; sc.rdy = [true, true]; }); await pg.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 15000 }); await pg.waitForFunction(() => app.transT === undefined || app.transT >= app.transDur); };
// park the car at world distance D (the host sim keeps putting it back)
const park = (pg, D) => pg.evaluate((D) => { const sc = app.scene; if (!sc.__S) { sc.__S = sc.sim.bind(sc); sc.sim = (dt, ins) => { sc.__S(dt, ins); if (sc.__D != null) { sc.D = sc.__D; sc.v = 0; sc.mode = 0; } }; } sc.__D = D; sc.D = D; }, D);
// two-finger touch through the canvas's real touch listeners (synthetic TouchEvent-shaped events; WebKit has no multi-touch driver)
const touch = (pg, type, pts) => pg.evaluate(([type, pts]) => { const cv = document.querySelector('canvas'); const list = pts.map(([id, x, y]) => ({ identifier: id, clientX: x, clientY: y, target: cv })); const e = new Event(type, { bubbles: true, cancelable: true }); Object.defineProperty(e, 'changedTouches', { value: list }); Object.defineProperty(e, 'touches', { value: type === 'touchend' ? [] : list }); cv.dispatchEvent(e); }, [type, pts]);
const css = (pg, vx, vy) => pg.evaluate(([vx, vy]) => { const cv = document.querySelector('canvas'), r = cv.getBoundingClientRect(); return [r.left + vx * r.width / app.VW, r.top + vy * r.height / app.VH]; }, [vx, vy]);
const pinch = async (pg, cx, cy, d0, d1, steps = 8) => { const [x, y] = await css(pg, cx, cy); const k = await pg.evaluate(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return r.width / app.VW; });
  await touch(pg, 'touchstart', [[11, x - d0 * k / 2, y]]); await pg.waitForTimeout(40); await touch(pg, 'touchstart', [[12, x + d0 * k / 2, y]]); await pg.waitForTimeout(40);
  for (let i = 1; i <= steps; i++) { const d = d0 + (d1 - d0) * i / steps; await touch(pg, 'touchmove', [[11, x - d * k / 2, y], [12, x + d * k / 2, y]]); await pg.waitForTimeout(30); }
  await touch(pg, 'touchend', [[11, x - d1 * k / 2, y], [12, x + d1 * k / 2, y]]); await pg.waitForTimeout(120); };
const tinyAt = (pg, id) => pg.evaluate((id) => { const sc = app.scene, L = sc.L(); const { wdOf } = sc.constructor; return null; }, id);
for (const vp of [{ width: 956, height: 440 }, { width: 852, height: 393 }]) {
  const W = vp.width, p = await mk('solo' + W, vp); await p.goto(url); await p.waitForTimeout(700);
  await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
  await start(p); await p.waitForTimeout(400); await toPlay(p); await p.evaluate(() => { app.scene.ai = () => ({ ev: [] }); });
  await park(p, 1290); await p.waitForTimeout(200);
  const L = await p.evaluate(() => { const L = app.scene.L(); return { y0: L.y0, winBot: L.winBot, gy: L.gy, VW: app.VW }; });
  const native = await p.evaluate(() => typeof Touch === 'function');
  const w0 = await p.evaluate(() => app.scene.waves);
  await pinch(p, L.VW / 2, (L.y0 + L.winBot) / 2, 40, 140);
  const z1 = await p.evaluate(() => ({ z: app.scene.zoom, waves: app.scene.waves, point: app.scene.pointT, pinches: app.scene.pinches }));
  ok(W + ': a two-finger pinch on the window zooms in (1x-3x), WebKit' + (native ? ' (native Touch present)' : ''), z1.z > 2.4 && z1.z <= 3, JSON.stringify(z1));
  ok(W + ': the pinch never waves or points', z1.waves === w0 && z1.point === 0);
  await pinch(p, L.VW / 2, (L.y0 + L.winBot) / 2, 140, 60);
  const z2 = await p.evaluate(() => app.scene.zoom);
  ok(W + ': pinching back in zooms out', z2 < z1.z && z2 >= 1, 'zoom ' + z2.toFixed(2));
  // tiny sight: the cat on the porch rail at D=1290 (center of the window)
  const catPos = (z) => p.evaluate((z) => { const sc = app.scene, L = sc.L(), q = { cwd: 1290, h: 26 }; const wd = sc.D <= 5300 ? sc.D : 10600 - sc.D; const wx = app.VW / 2 + (q.cwd - wd) * 0.55, wy = L.gy - 4 - q.h; return [sc.zfx + (wx - sc.zfx) * sc.zoom, sc.zfy + (wy - sc.zfy) * sc.zoom]; });
  await p.evaluate(() => { const sc = app.scene; sc.zoom = 1; }); let cp = await catPos(); const [cx1, cy1] = await css(p, cp[0], cp[1]);
  await p.touchscreen.tap(cx1, cy1); await p.waitForTimeout(200);
  const at1 = await p.evaluate(() => ({ cat: !!app.scene.seen.cat, pt: app.scene.pointId }));
  ok(W + ': at 1x the tiny cat cannot be picked out', !at1.cat, JSON.stringify(at1));
  await pinch(p, cp[0], cp[1], 40, 90); cp = await catPos(); const zc = await p.evaluate(() => app.scene.zoom); const [cx2, cy2] = await css(p, cp[0], cp[1]);
  await p.waitForTimeout(250); await p.screenshot({ path: SHOT + W + '-zoom-cat-before.png' });
  await p.touchscreen.tap(cx2, cy2); await p.waitForTimeout(250);
  const at2 = await p.evaluate(() => ({ cat: !!app.scene.seen.cat, pt: app.scene.pointId, n: app.scene.sightN }));
  ok(W + ': zoomed in (' + zc.toFixed(1) + 'x) a tap on the cat spots it (fact bubble, counted)', at2.cat && at2.pt === 'cat' && at2.n >= 1, JSON.stringify(at2));
  await p.screenshot({ path: SHOT + W + '-zoom-cat.png' });
  // more tiny sights for the gallery: parrot, praline cart, pelican, the carving
  for (const [id, D, h] of [['parrot', 2010, 34], ['praline', 2760, 8], ['pelican', 4620, 40], ['carving', 4990, 18]]) {
    await park(p, D); await p.evaluate(([h]) => { const sc = app.scene, L = sc.L(); sc.zoom = 2.6; sc.zfx = app.VW / 2; sc.zfy = L.gy - 4 - h; }, [h]); await p.waitForTimeout(150);
    const pos = await p.evaluate(([D, h]) => { const sc = app.scene, L = sc.L(); return [app.VW / 2, L.gy - 4 - h]; }, [D, h]); const [tx, ty] = await css(p, pos[0], pos[1]); await p.touchscreen.tap(tx, ty); await p.waitForTimeout(250);
    if (W === 956 || id === 'carving') await p.screenshot({ path: SHOT + W + '-zoom-' + id + '.png' });
  }
  const seen = await p.evaluate(() => Object.keys(app.scene.seen).filter(k => ['cat', 'parrot', 'praline', 'pelican', 'carving', 'umbrella'].includes(k)));
  ok(W + ': the sightseeing pass: tiny details spotted while zoomed', seen.length >= 5, seen.join(','));
  // the badge resets to 1x; a plain window tap (no pinch) still waves, on release
  const bz = await p.evaluate(() => { const z = app.scene.L().btnZ; return [z.x + z.w / 2, z.y + z.h / 2]; }); const [bx, by] = await css(p, bz[0], bz[1]); await p.touchscreen.tap(bx, by); await p.waitForTimeout(150);
  const w1 = await p.evaluate(() => app.scene.waves); const [sx, sy] = await css(p, L.VW * 0.3, (L.y0 + L.winBot) / 2 - 10); await p.touchscreen.tap(sx, sy); await p.waitForTimeout(200);
  const after = await p.evaluate(() => ({ z: app.scene.zoom, waves: app.scene.waves }));
  ok(W + ': the zoom badge resets to 1x and a plain tap on the window still waves', after.z === 1 && after.waves === w1 + 1, JSON.stringify(after));
  await park(p, 2420); await p.waitForTimeout(150); await p.screenshot({ path: SHOT + W + '-1x-cemetery.png' });
  await p.context().close();
}
// online: zoom is per phone; a tiny sight spotted on the guest shows up on the host
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 852, height: 393 });
await host.goto(url); await host.waitForTimeout(600); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await guest.waitForTimeout(600); await host.waitForFunction(() => app.Net.peer);
await start(host); await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'streetcar', null, { timeout: 10000 });
await host.evaluate(() => { app.scene.rdy = [true, true]; }); await guest.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 15000 }); await host.waitForTimeout(400);
await park(host, 4620); await host.waitForTimeout(600);
const gL = await guest.evaluate(() => { const L = app.scene.L(); return { y0: L.y0, winBot: L.winBot, VW: app.VW, gy: L.gy }; });
await pinch(guest, gL.VW / 2, gL.gy - 44, 40, 100);
const zz = await Promise.all([host, guest].map(pg => pg.evaluate(() => app.scene.zoom)));
const pos = await guest.evaluate(() => { const sc = app.scene, L = sc.L(); const wd = sc.D <= 5300 ? sc.D : 10600 - sc.D; const wx = app.VW / 2 + (4620 - wd) * 0.55, wy = L.gy - 4 - 40; return [sc.zfx + (wx - sc.zfx) * sc.zoom, sc.zfy + (wy - sc.zfy) * sc.zoom]; });
const [gx, gy] = await css(guest, pos[0], pos[1]); await guest.touchscreen.tap(gx, gy); await host.waitForTimeout(900);
const sp = await Promise.all([host, guest].map(pg => pg.evaluate(() => ({ pel: !!app.scene.seen.pelican, pt: app.scene.pointId }))));
ok('online: zoom is per phone (guest zoomed, host not)', zz[1] > 1.5 && zz[0] === 1, JSON.stringify(zz));
ok('online: the guest spots the pelican zoomed in; both phones get it', sp[0].pel && sp[1].pel && sp[0].pt === 'pelican', JSON.stringify(sp));
await guest.screenshot({ path: SHOT + 'online-guest-zoomed.png' });
ok('no page errors', errs.length === 0, errs.slice(0, 4).join(' | '));
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
