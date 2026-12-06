// TWO PASSPORTS rework: seven fast rounds (~15-20 s), gold-box timing judged on each phone's own clock, IN SYNC pops, Wren's coffee
// pause / "...psych." fake-out / Gerald the duck (taps there never stamp), never a fail, text fits at both phone sizes, online agreement.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0; const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); return p; };
const SHOT = 'docs/qa/minis/passport-';
const start = (pg) => pg.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); for (const [ci, C] of CHAPTERS.entries()) { const si = C.steps.findIndex(s => s[1] === 'passport'); if (si >= 0) { app.paused = null; app.startStep(ci, si); return [ci, si]; } } });
const toPlay = async (pg) => { await pg.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'passport' && app.scene.t > 0.2); return pg.evaluate(() => { const sc = app.scene; sc.rdy = [true, true]; for (let i = 0; i < 400 && sc.phase !== 'play'; i++) sc.update(1 / 60); return sc.phase; }); };
// a scripted player: taps at phase `aim` (+-jitter) in real rounds, optionally taps the decoy / Gerald
const play = (pg, o) => pg.evaluate((o) => { const sc = app.scene; let pend = 0, tapped = -1; const L = sc.local.bind(sc); sc.local = (inp) => L({ ...inp, n: pend ? (pend = 0, 1) : 0 });
  if (o.bot) sc.bot = true; const fit = []; let maxLine = 0;
  for (let i = 0; i < 60 * 60 && sc.phase === 'play'; i++) { const R = sc.R, p = sc.phaseAt(); const aim = o.aim + (o.jit ? ((sc.r * 7919) % 13 - 6) / 6 * o.jit : 0);
    if (tapped !== sc.r && p !== null && ((R.k === 'd' || R.k === 'q') ? (o.fool && p > 0.5) : p >= aim)) { pend = 1; tapped = sc.r; }
    sc.update(1 / 60); if (sc.lineT > 0) maxLine = Math.max(maxLine, sc.line.length); }
  return { phase: sc.phase, pt: +sc.pt.toFixed(1), hits: sc.hits, syncs: sc.syncs, flinch: sc.flinch, pages: sc.pages.map(p => p.map(s => s.s).join('|')), res: (sc.tog && sc.tog.res) || sc.res, maxLine }; }, o);
for (const vp of [{ width: 956, height: 440 }, { width: 852, height: 393 }]) {
  const W = vp.width, p = await mk('solo' + W, vp); await p.goto(url); await p.waitForTimeout(700);
  await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
  await start(p); await p.waitForTimeout(400);
  if (W === 956) ok('passport runs the reworked Passport2', (await p.evaluate(() => app.scene.constructor.name)) === 'Passport2');
  await p.screenshot({ path: SHOT + W + '-intro.png' }); await toPlay(p);
  const good = await play(p, { aim: 0.8, bot: true });
  ok(W + ': good timing stamps all 5 real rounds each, in sync with the partner, done in ~12-22 s (faster than the old 45 s cap)', good.phase !== 'play' && good.hits[0] === 5 && good.hits[1] === 5 && good.syncs >= 3 && good.pt > 10 && good.pt < 22 && good.res && good.res.score === 100, JSON.stringify(good));
  if (W === 956) {
    await start(p); await p.waitForTimeout(300); await toPlay(p);
    const early = await play(p, { aim: 0.3 });
    ok('tapping too early smudges (no stamp credit) but still finishes, never a fail', early.phase !== 'play' && early.hits[0] === 0 && early.res && early.res.score >= 40 && /\?/.test(early.pages[0]), JSON.stringify(early));
    await start(p); await p.waitForTimeout(300); await toPlay(p);
    const fool = await play(p, { aim: 0.8, fool: true, bot: true });
    ok('tapping the "...psych." fake-out and Gerald the duck never stamps: Wren gags instead', fool.flinch === 2 && fool.hits[0] === 5 && fool.pages[0].split('|').length === 5 && /Gerald/.test(fool.res.text), JSON.stringify(fool));
    // a tap is judged on the tapper's own clock (guest-style late arrival still counts if it was gold when tapped)
    await start(p); await p.waitForTimeout(300); await toPlay(p);
    const late = await p.evaluate(() => { const sc = app.scene; sc.ai = () => ({ ev: [] }); const R = sc.R; sc.rt = R.pre + R.dur * 0.95; sc.sim(1 / 60, [{ ev: [{ r: sc.r, p: 0.8 }] }, { ev: [] }]); return sc.hits[0]; });
    ok('a late-arriving tap that was gold on the tapper\'s phone still stamps', late === 1);
  }
  // screenshots: the drop in the gold, an IN SYNC pop, Wren's coffee, Gerald
  await start(p); await p.waitForTimeout(300); await toPlay(p); await p.waitForFunction(() => app.transT === undefined || app.transT >= app.transDur);
  const shot = async (name, fn) => { await p.evaluate(fn); await p.evaluate(() => { app.scene.update(0); app.render && app.render(); }); await p.waitForTimeout(30); await p.screenshot({ path: SHOT + W + '-' + name + '.png' }); };
  await shot('gold', () => { const sc = app.scene; sc.local = () => ({ n: 0, ev: [] }); sc.ai = () => ({ ev: [] }); sc.update = () => {}; sc.r = 1; sc.rt = sc.R.pre + sc.R.dur * 0.78; sc.sayR = 1; sc.pages = [[{ s: 'CANADA', ok: true, rot: 0.1 }], [{ s: 'CANADA', ok: true, rot: -0.1 }]]; sc.lineT = 0; });
  await shot('sync', () => { const sc = app.scene; sc.sim(1 / 60, [{ ev: [{ r: sc.r, p: 0.8 }] }, { ev: [{ r: sc.r, p: 0.81 }] }]); });
  await shot('coffee', () => { const sc = app.scene; sc.r = 2; sc.rt = 0.5; sc.sayR = -1; sc.tap = [null, null]; sc.pop = null; sc.sim(1 / 60, [{ ev: [] }, { ev: [] }]); });
  await shot('gerald', () => { const sc = app.scene; sc.r = 5; sc.rt = sc.R.pre + 0.7 * sc.R.dur; sc.sayR = -1; sc.tap = [null, null]; sc.sim(1 / 60, [{ ev: [{ r: 5, p: 0.7 }] }, { ev: [] }]); });
  await p.context().close();
}
// online: both phones tap in the gold; both agree on stamps
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 852, height: 393 });
await host.goto(url); await host.waitForTimeout(600); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await guest.waitForTimeout(600); await host.waitForFunction(() => app.Net.peer);
await start(host); await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'passport', null, { timeout: 10000 });
await host.evaluate(() => { app.scene.rdy = [true, true]; }); await guest.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 15000 });
// each phone taps by watching its OWN view of the stamp
const watcher = () => { const sc = app.scene; window.__tp = -1; const L = sc.local.bind(sc); sc.local = (inp) => { const R = sc.R, p = sc.phaseAt(); let n = 0; if (window.__tp !== sc.r && p !== null && R.k !== 'd' && R.k !== 'q' && p >= 0.79) { n = 1; window.__tp = sc.r; } return L({ ...inp, n }); }; };
await host.evaluate(watcher); await guest.evaluate(watcher);
await host.waitForFunction(() => app.scene.phase !== 'play', null, { timeout: 40000 }).catch(() => {});
const st = await Promise.all([host, guest].map(pg => pg.evaluate(() => ({ ph: app.scene.phase, hits: app.scene.hits, syncs: app.scene.syncs, pages: app.scene.pages.map(p => p.length) }))));
ok('online: both phones stamp in the gold on their own clocks (guest included), and agree', st[0].hits[0] >= 4 && st[0].hits[1] >= 4 && JSON.stringify(st[0].hits) === JSON.stringify(st[1].hits), JSON.stringify(st));
await guest.screenshot({ path: SHOT + 'online-guest.png' });
ok('no page errors', errs.length === 0, errs.slice(0, 4).join(' | '));
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
