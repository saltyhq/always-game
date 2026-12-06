// ONLY UP (replaces Hold On in The Fall): charge-jump climb, one wall per phone. Bot pilots clear it at both sizes, a noisy
// (human-ish) pilot falls sometimes but never below a checkpoint, the finisher boosts the partner, the time cap pulls you up,
// and two phones online: the guest's jumps reach the host and both phones see the same climbers.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0; const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); return p; };
const SHOT = 'docs/qa/minis/onlyup-';
const app_VH = (W) => W === 956 ? 176 : 196;
const start = (pg) => pg.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); const si = CHAPTERS[6].steps.findIndex(s => s[1] === 'hold'); app.paused = null; app.startStep(6, si); return si; });
const toPlay = (pg) => pg.evaluate(() => { const sc = app.scene; sc.rdy = [true, true]; for (let i = 0; i < 300 && sc.phase !== 'play'; i++) sc.update(1 / 60); return sc.phase; });
for (const vp of [{ width: 956, height: 440 }, { width: 852, height: 393 }]) {
  const W = vp.width, p = await mk('solo' + W, vp); await p.goto(url); await p.waitForTimeout(700);
  await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
  await start(p); await p.waitForTimeout(600);
  const meta = await p.evaluate(() => ({ title: app.scene.def.title, cls: app.scene.constructor.name, maxT: app.scene.def.maxT, n: app.scene.L.length, key: app.scene.def.id }));
  if (W === 956) ok('The Fall step 2 is ONLY UP now (id hold, keepsake kept), 36 ledges, hold-to-skip length', meta.title === 'ONLY UP' && meta.cls === 'OnlyUp' && meta.n === 36 && meta.maxT > 30, JSON.stringify(meta));
  await p.screenshot({ path: SHOT + W + '-intro.png' });
  ok(W + ': gets to play', (await toPlay(p)) === 'play');
  // reachability: from every ledge (and the floor) some charge+aim lands on the next one
  if (W === 956) { const r = await p.evaluate(() => { const sc = app.scene, c = sc.c[0], bad = []; for (let g = 0; g <= 36; g++) { const l = g ? sc.L[g - 1] : null; c.g = g; c.y = l ? l.y : 0; c.x = l ? sc.ledgeX(l, 0) : 0; c.vy = 0; const pl = sc.plan(0); if (sc.landing(0, pl.k, pl.d) <= g) bad.push(g); } c.g = 0; c.y = 0; c.x = 0; return bad; }); ok('every ledge has a jump to the next (or higher)', r.length === 0, JSON.stringify(r)); }
  // bot pilot for both walls: perfect inputs
  const run = (noise, secs, shots) => p.evaluate(({ noise, secs }) => { const sc = app.scene; sc.bot = noise === 0; sc.noise = noise; sc.local = () => sc.aiFor(sc.me, 1 / 60); const st = { minAboveCp: 1e9, belowCp: 0, zones: new Set() };
    for (let i = 0; i < secs * 60 && sc.phase === 'play'; i++) { sc.update(1 / 60); for (const c of sc.c) { if (c.cp && c.vy === 0 && c.g < c.cp && !c.top) st.belowCp++; } st.zones.add(Math.min(3, Math.floor(Math.max(0, sc.c[0].best - 1) / 9))); }
    return { phase: sc.phase, pt: +sc.pt.toFixed(1), tops: sc.c.map(c => c.top), falls: sc.c.map(c => c.falls), best: sc.c.map(c => c.best), boost: sc.boost, belowCp: st.belowCp, zones: [...st.zones].join(), res: sc.res && sc.res.title, tog: !!sc.tog }; }, { noise, secs });
  if (W === 956) {
    const r0 = await run(0, 170); ok('bot pilots (perfect) both reach the roof, then the high-five', r0.tops.every(x => x) && (r0.phase === 'together' || r0.phase === 'done') && r0.pt < 120, JSON.stringify(r0));
    ok('the climb passes all four zones', r0.zones === '0,1,2,3', r0.zones);
    ok('first one up boosts the other +10%', r0.boost.some(x => x === 1.1), JSON.stringify(r0.boost));
  }
  await start(p); await p.waitForTimeout(400); await toPlay(p);
  const r1 = await run(0.3, 175); ok(W + ': noisy (human-ish) pilots never end up below a checkpoint, and still finish', r1.belowCp === 0 && (r1.phase === 'together' || r1.phase === 'done'), JSON.stringify(r1));
  if (W === 956) { await start(p); await p.waitForTimeout(400); await toPlay(p);
    const fl = await p.evaluate(() => { const sc = app.scene; sc.local = () => ({ n: 0, ev: [] }); sc.ai = () => ({ n: 0, ev: [] }); const c = sc.c[0], l = sc.L[16]; Object.assign(c, { g: 0, y: l.y - 4, x: -70, vx: -40, vy: 60, cp: 12, best: 17 }); for (let i = 0; i < 400 && !(c.vy === 0 && c.g); i++) sc.update(1 / 60); return { g: c.g, cp: c.cp, falls: c.falls }; });
    ok('a real fall lands on whatever is below, never under the last checkpoint, and counts as a fall', fl.g >= 12 && fl.g < 17 && fl.falls === 1, JSON.stringify(fl)); }
  // screenshots per zone (my camera on my climber)
  await start(p); await p.waitForTimeout(400); await toPlay(p);
  for (const [z, g] of [[0, 4], [1, 13], [2, 22], [3, 31], [4, 36]]) { await p.evaluate((g) => { const sc = app.scene; sc.local = () => ({ n: 0, ev: [] }); sc.ai = () => ({ n: 0, ev: [] }); for (const [i, off] of [[0, 0], [1, -2]]) { const c = sc.c[i], l = sc.L[Math.max(0, g - 1 + off)]; c.g = l.i; c.y = l.y; c.x = sc.ledgeX(l, i); c.vy = 0; c.best = l.i; } sc.chg = 0.35; sc.aim = 1; sc.c[0].chg = 0.35; for (let i = 0; i < 40; i++) sc.update(1 / 60); sc.chg = 0.35; sc.c[0].chg = 0.35; }, g); await p.waitForTimeout(100); await p.screenshot({ path: SHOT + W + '-zone' + z + '.png' }); const cm = await p.evaluate(() => { const sc = app.scene, c = sc.c[sc.me], y = c.y - sc.camY[sc.me]; return { y: Math.round(y), roof: Math.round(sc.top - sc.camY[sc.me]) }; }); if (z === 4) ok(W + ': camera follows my climber; the roof sign is in view at the top', cm.y > 40 && cm.y < app_VH(W) && cm.roof > 30, JSON.stringify(cm)); else if (z === 2) ok(W + ': camera follows my climber mid-climb', cm.y > 40 && cm.y < app_VH(W), JSON.stringify(cm)); }
  // a real touch: hold on the right third, let go -> jumps right
  await start(p); await p.waitForTimeout(400); await toPlay(p);
  await p.evaluate(() => { const sc = app.scene; sc.ai = () => ({ n: 0, ev: [] }); });
  const R = await p.evaluate(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return { x: r.left + r.width * 0.85, y: r.top + r.height * 0.6 }; });
  await p.mouse.move(R.x, R.y); await p.mouse.down(); await p.waitForTimeout(450); const mid = await p.evaluate(() => ({ chg: +app.scene.chg.toFixed(2), aim: app.scene.aim })); await p.mouse.up(); await p.waitForTimeout(250);
  const j = await p.evaluate(() => { const c = app.scene.c[app.scene.me]; return { vx: Math.round(c.vx), vy: Math.round(c.vy), y: Math.round(c.y), g: c.g }; });
  ok(W + ': hold on the right third charges + aims right; letting go jumps right', mid.chg > 0.2 && mid.aim === 1 && (j.vx > 0 || j.y < 0 || j.g > 0), JSON.stringify({ mid, j }));
  if (W === 956) { // the time cap pulls everyone up
    const cap = await p.evaluate(() => { const sc = app.scene; sc.pt = 151; sc.update(1 / 60); return { tops: sc.c.map(c => c.top), ph: sc.phase, res: (sc.tog && sc.tog.res && sc.tog.res.title) || (sc.res && sc.res.title) }; });
    ok('after the time cap, nobody is stranded: pulled up together', cap.tops.every(x => x) && /Pulled up/.test(cap.res || ''), JSON.stringify(cap));
  }
  await p.context().close();
}
// online: host 956, guest 852; the guest's own jump goes to the host and both phones agree on positions
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 852, height: 393 });
await host.goto(url); await host.waitForTimeout(600); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await guest.waitForTimeout(600); await host.waitForFunction(() => app.Net.peer);
await start(host); await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'hold', null, { timeout: 10000 });
await host.evaluate(() => { app.scene.rdy = [true, true]; }); await guest.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 15000 });
await guest.waitForTimeout(500);
await guest.keyboard.down('ArrowRight'); await guest.keyboard.down('Space'); await guest.waitForTimeout(400); await guest.keyboard.up('Space'); await guest.keyboard.up('ArrowRight'); await guest.waitForTimeout(1500);
const st = await Promise.all([host, guest].map(pg => pg.evaluate(() => app.scene.c.map(c => ({ x: Math.round(c.x), y: Math.round(c.y), g: c.g, best: c.best })))));
ok('online: the guest\'s charge-jump moves Sarah on the host; both phones agree', st[0][1].best > 0 && Math.abs(st[0][1].y - st[1][1].y) < 4 && Math.abs(st[0][1].x - st[1][1].x) < 4, JSON.stringify(st));
const cams = await Promise.all([host, guest].map(pg => pg.evaluate(() => ({ me: app.scene.me }))));
ok('online: each phone is its own climber (camera follows me)', cams[0].me === 0 && cams[1].me === 1, JSON.stringify(cams));
await guest.screenshot({ path: SHOT + 'online-guest.png' });
ok('no page errors', errs.length === 0, errs.slice(0, 4).join(' | '));
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
