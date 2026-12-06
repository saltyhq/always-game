// DOWN THE PRESERVE as a 2D side-scrolling race: strokes = speed, strokes together = surge, a surge before a log/rock/turtle hops it,
// one-sided paddling wobbles, rapids rock you, Austin & Alex race alongside, always reaches the bridge (then the bridge jump + fishing).
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0; const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); return p; };
const SHOT = 'docs/qa/minis/kayak-';
const start = (pg) => pg.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); for (const [ci, C] of CHAPTERS.entries()) { const si = C.steps.findIndex(s => s[1] === 'kayak'); if (si >= 0) { app.paused = null; app.startStep(ci, si); return [ci, si, C.steps[si + 1] && C.steps.slice(si + 1).map(s => s[1]).join()]; } } });
const toPlay = async (pg) => { await pg.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'kayak' && app.scene.t > 0.2); return pg.evaluate(() => { const sc = app.scene; sc.rdy = [true, true]; for (let i = 0; i < 400 && sc.phase !== 'play'; i++) sc.update(1 / 60); return sc.phase; }); };
// a scripted human: a stroke every `every` s, and an extra one when something's close (the partner joins for the surge)
const play = (pg, o) => pg.evaluate((o) => { const sc = app.scene; let next = 0, T = 0; const L = sc.local.bind(sc); let pend = 0; sc.local = (inp) => L({ ...inp, n: pend ? (pend = 0, 1) : 0 });
  let maxTilt = 0, rapT = 0, wob = 0; for (let i = 0; i < o.secs * 60 && sc.phase === 'play'; i++) { T += 1 / 60; const nx = sc.next(); const close = nx && nx.d - sc.d < 55 && nx.d - sc.d > 10 && o.surge && sc.pt - sc.lastS[sc.me] > 0.35;
    if (T >= next || close) { pend = 1; next = T + o.every; } sc.update(1 / 60); maxTilt = Math.max(maxTilt, Math.abs(sc.tilt)); if (sc.inRapids()) rapT += 1 / 60; if (sc.wob > 0.95) wob++; }
  return { phase: sc.phase, pt: +sc.pt.toFixed(1), d: Math.round(sc.d), a: Math.round(sc.a), syncs: sc.syncs, hops: sc.hops, bumps: sc.bumps, turtles: sc.turtles, wob, rapT: +rapT.toFixed(1), n: sc.obs.length, res: (sc.tog && sc.tog.res) || sc.res }; }, o);
for (const vp of [{ width: 956, height: 440 }, { width: 852, height: 393 }]) {
  const W = vp.width, p = await mk('solo' + W, vp); await p.goto(url); await p.waitForTimeout(700);
  await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
  const where = await start(p); await p.waitForTimeout(500);
  if (W === 956) ok('kayak is the 2D race; the bridge jump and fishing still follow it', app_cls(await p.evaluate(() => app.scene.constructor.name)) && /bridgejump/.test(where[2]) && /fishing/.test(where[2]), JSON.stringify(where));
  await p.screenshot({ path: SHOT + W + '-intro.png' }); await toPlay(p);
  const good = await play(p, { secs: 90, every: 0.45, surge: true });
  ok(W + ': paddling well with surges reaches the bridge in ~40-75 s, hops obstacles, races Austin & Alex', good.phase !== 'play' && good.pt > 35 && good.pt < 78 && good.hops >= 5 && good.syncs >= 10 && good.rapT > 3, JSON.stringify(good));
  if (W === 956) {
    await start(p); await p.waitForTimeout(300); await toPlay(p);
    const lazy = await play(p, { secs: 140, every: 1.2, surge: false });
    ok('lazy paddling loses the race to Austin & Alex, but still reaches the bridge (never a fail)', lazy.phase !== 'play' && lazy.res && lazy.res.winner === 'them', JSON.stringify(lazy));
    await start(p); await p.waitForTimeout(300); await toPlay(p);
    const bonk = await p.evaluate(() => { const sc = app.scene; sc.local = () => ({ n: 0, ev: [] }); sc.ai = () => ({ ev: [] }); for (let i = 0; i < 60 * 30 && sc.phase === 'play'; i++) sc.update(1 / 60); return { bumps: sc.bumps, turtles: sc.turtles, hops: sc.hops, d: Math.round(sc.d) }; });
    ok('drifting without a surge bonks into logs/rocks/Gary (slows you, never stops you)', bonk.bumps >= 2 && bonk.hops === 0 && bonk.d > 500, JSON.stringify(bonk));
    // one-sided paddling wobbles
    await start(p); await p.waitForTimeout(300); await toPlay(p);
    const wob = await p.evaluate(() => { const sc = app.scene; sc.ai = () => ({ ev: [] }); let w = 0; for (let i = 0; i < 8; i++) { sc.sim(1 / 60, [{ ev: ['s'] }, { ev: [] }]); for (let k = 0; k < 10; k++) sc.sim(1 / 60, [{ ev: [] }, { ev: [] }]); if (sc.wob > 0) w++; } return { w, bumps: sc.bumps }; });
    ok('paddling only one side tips the boat into a wobble', wob.w > 0, JSON.stringify(wob));
  }
  // screenshots: a surge hop over a log, the rapids
  await start(p); await p.waitForTimeout(300); await toPlay(p);
  await p.evaluate(() => { const sc = app.scene; sc.local = () => ({ n: 0, ev: [] }); sc.ai = () => ({ ev: [] }); const o = sc.obs.find(o => o.k === 'log'); sc.d = o.d - 40; sc.a = sc.d + 20; sc.v = 90; sc.sim(1 / 60, [{ ev: ['s'] }, { ev: ['s'] }]); for (let i = 0; i < 18; i++) sc.update(1 / 60); });
  await p.waitForFunction(() => app.transT === undefined || app.transT >= app.transDur); await p.evaluate(() => { const sc = app.scene; sc.update(0); }); await p.screenshot({ path: SHOT + W + '-hop.png' });
  await p.evaluate(() => { const sc = app.scene; sc.d = sc.rapids[0][0] + 60; sc.a = sc.d - 30; sc.npcSay = { who: 'austin', s: 'Rapids! Paddle both sides or you\'ll wobble!', t: 3 }; for (let i = 0; i < 10; i++) sc.update(1 / 60); });
  await p.screenshot({ path: SHOT + W + '-rapids.png' });
  await p.context().close();
}
function app_cls(n) { return n === 'Kayak2D'; }
// online: strokes from both phones; a together stroke from the two phones counts as a sync
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 852, height: 393 });
await host.goto(url); await host.waitForTimeout(600); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await guest.waitForTimeout(600); await host.waitForFunction(() => app.Net.peer);
await start(host); await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'kayak', null, { timeout: 10000 });
await host.evaluate(() => { app.scene.rdy = [true, true]; }); await guest.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 15000 }); await host.waitForTimeout(400);
for (let i = 0; i < 6; i++) { await Promise.all([host.keyboard.press('Space'), guest.keyboard.press('Space')]); await host.waitForTimeout(450); }
await host.waitForTimeout(500);
const st = await Promise.all([host, guest].map(pg => pg.evaluate(() => ({ d: Math.round(app.scene.d), syncs: app.scene.syncs }))));
ok('online: both phones paddle, together strokes sync, both phones agree on the position', st[0].syncs >= 2 && st[0].d > 100 && Math.abs(st[0].d - st[1].d) < 40, JSON.stringify(st));
await guest.screenshot({ path: SHOT + 'online-guest.png' });
ok('no page errors', errs.length === 0, errs.slice(0, 4).join(' | '));
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
