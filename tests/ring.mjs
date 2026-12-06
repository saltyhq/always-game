// THE FRENCH MARKET RING as a 4-step build (band, setting, charm, engraving) across both phones: a part locks only when both phones
// pick the same option; split picks get an Evie nudge; the finish carries the charm (m419 + jewelCharm) and the whole ring.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0; const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); return p; };
const SHOT = 'docs/qa/minis/ring-';
const start = (pg) => pg.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); for (const [ci, C] of CHAPTERS.entries()) { const si = C.steps.findIndex(s => s[1] === 'jewel'); if (si >= 0) { app.paused = null; app.startStep(ci, si); return [ci, si]; } } });
const toPlay = async (pg) => { await pg.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'jewel' && app.scene.t > 0.2); return pg.evaluate(() => { const sc = app.scene; sc.rdy = [true, true]; for (let i = 0; i < 400 && sc.phase !== 'play'; i++) sc.update(1 / 60); return sc.phase; }); };
for (const vp of [{ width: 956, height: 440 }, { width: 852, height: 393 }]) {
  const W = vp.width, p = await mk('solo' + W, vp); await p.goto(url); await p.waitForTimeout(700);
  await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
  await start(p); await p.waitForTimeout(400); await toPlay(p); await p.waitForFunction(() => app.transT === undefined || app.transT >= app.transDur);
  if (W === 956) ok('jewel is the RingBuild', (await p.evaluate(() => app.scene.constructor.name)) === 'RingBuild');
  // tap real cards on screen, one stage at a time (the AI partner agrees), screenshot each stage with both picks shown
  const want = [2, 1, 1, 0], names = ['band', 'setting', 'charm', 'engraving'];
  for (let st = 0; st < 4; st++) {
    await p.waitForFunction((st) => app.scene.st === st && app.scene.lockT <= 0, st, { timeout: 8000 });
    const c = await p.evaluate((i) => { const sc = app.scene, r = sc.cards()[i], k = window.innerWidth / app.VW; return [(r.x + r.w / 2) * k, (r.y + r.h / 2) * k]; }, want[st]);
    await p.touchscreen.tap(c[0], c[1]); await p.waitForTimeout(250);
    await p.screenshot({ path: SHOT + W + '-' + (st + 1) + '-' + names[st] + '.png' });
  }
  await p.waitForFunction(() => app.scene.res || (app.scene.tog && app.scene.tog.res) || app.scene.phase !== 'play', null, { timeout: 8000 });
  const r = await p.evaluate(() => { const sc = app.scene, res = sc.res || (sc.tog && sc.tog.res); return { res, chosen: sc.chosen, pt: +sc.pt.toFixed(1) }; });
  ok(W + ': four taps build the whole ring with the AI agreeing; finish names it and carries the charm', r.res && r.res.charm === 'star' && r.res.ring && r.res.ring.band === 'rose' && r.res.ring.set === 'heart' && r.res.ring.eng === 'always' && /rose gold/.test(r.res.text) && /Always\./.test(r.res.text) && r.pt < 14, JSON.stringify(r));
  await p.waitForTimeout(500); await p.screenshot({ path: SHOT + W + '-done.png' });
  if (W === 956) {
    // split picks never lock; Evie nudges; then agreeing locks it
    await start(p); await p.waitForTimeout(300); await toPlay(p);
    const sp = await p.evaluate(() => { const sc = app.scene; sc.ai = () => ({ ev: [] }); sc.sim(1 / 60, [{ ev: ['p:0:0'] }, { ev: ['p:0:1'] }]); for (let i = 0; i < 180; i++) sc.sim(1 / 60, [{ ev: [] }, { ev: [] }]); const split = { st: sc.st, say: sc.say, lock: sc.lockT };
      sc.sim(1 / 60, [{ ev: ['p:0:1'] }, { ev: ['p:3:2'] }]); const locked = { chosen: sc.chosen.slice(), lock: sc.lockT > 0 }; for (let i = 0; i < 70; i++) sc.sim(1 / 60, [{ ev: ['p:0:2'] }, { ev: [] }]); return { split, locked, st: sc.st, chosen: sc.chosen }; });
    ok('different picks never lock (Evie nudges), the same pick locks, stale-stage taps are ignored', sp.split.st === 0 && sp.split.lock <= 0 && /opinion|patient|rule/.test(sp.split.say) && sp.locked.lock && sp.locked.chosen[0] === 'silver' && sp.st === 1 && sp.chosen[0] === 'silver', JSON.stringify(sp));
    // keyboard: Space agrees with the partner's pick (the old mash-to-finish flow still completes)
    await start(p); await p.waitForTimeout(300); await toPlay(p);
    for (let i = 0; i < 24; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(200); }
    const kb = await p.waitForFunction(() => app.scene.res || (app.scene.tog && app.scene.tog.res), null, { timeout: 20000 }).then(() => true).catch(() => false);
    ok('Space-mashing still builds a ring (agrees with the partner)', kb);
  }
  await p.context().close();
}
// online: each phone taps its own cards; a part locks only when both phones agree; both phones see the same ring
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 852, height: 393 });
await host.goto(url); await host.waitForTimeout(600); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await guest.waitForTimeout(600); await host.waitForFunction(() => app.Net.peer);
await start(host); await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'jewel', null, { timeout: 10000 });
await host.evaluate(() => { app.scene.rdy = [true, true]; }); await guest.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 15000 }); await host.waitForTimeout(500);
const tapCard = async (pg, i) => { const c = await pg.evaluate((i) => { const r = app.scene.cards()[i], k = window.innerWidth / app.VW; return [(r.x + r.w / 2) * k, (r.y + r.h / 2) * k]; }, i); await pg.touchscreen.tap(c[0], c[1]); };
await tapCard(host, 0); await tapCard(guest, 1); await host.waitForTimeout(1200);
const split = await host.evaluate(() => ({ st: app.scene.st, pick: app.scene.pick }));
await guest.screenshot({ path: SHOT + 'online-guest-split.png' });
await tapCard(guest, 0); await host.waitForTimeout(1500);
for (const i of [2, 3, 0]) { await tapCard(host, i); await tapCard(guest, i); await host.waitForTimeout(1500); }
await host.waitForTimeout(800);
const st = await Promise.all([host, guest].map(pg => pg.evaluate(() => ({ chosen: app.scene.chosen, charm: app.scene.charm || (app.scene.res && app.scene.res.charm) }))));
ok('online: a split pick waits; agreeing locks; both phones end with the same ring', split.st === 0 && split.pick[0] === 0 && split.pick[1] === 1 && JSON.stringify(st[0].chosen) === '["gold","twist","nine","always"]' && JSON.stringify(st[1].chosen) === JSON.stringify(st[0].chosen), JSON.stringify({ split, st }));
ok('no page errors', errs.length === 0, errs.slice(0, 4).join(' | '));
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
