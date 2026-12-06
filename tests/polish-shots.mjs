// Rooftops + Please Wait polish: screenshots at both phone sizes mid-play (thief in view, labels clear of the HOLD button/progress
// bar, alley gaps, speed lines; the stuck 99% ticker, tips, cracked bar), plus a quick solo playthrough that still finishes.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0; const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
for (const vp of [{ width: 956, height: 440 }, { width: 852, height: 393 }]) {
  const W = vp.width, c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(url); await p.waitForTimeout(700);
  for (const id of ['rooftops', 'loading']) {
    await p.evaluate(() => { app.transT = undefined; }); await p.evaluate((id) => { app.mode = 'solo'; app.chars = ['james', 'sarah']; app.miniDone = () => {}; app.desc = { s: 'test' }; app.scene = app.MiniGames.make(id, app); const sc = app.scene; sc.rdy = [true, true]; for (let i = 0; i < 400 && sc.phase !== 'play'; i++) sc.update(1 / 60); }, id);
    if (id === 'rooftops') {
      const r = await p.evaluate(() => { const sc = app.scene; let jumpT = 0; const L = sc.local.bind(sc); sc.local = (inp, dt) => { const R = sc.run[0], n = sc.obs[0].find(o => o.x + o.w > R.x - 2); return L({ ...inp, n: n && n.x - R.x < 24 && n.x - R.x > 4 ? 1 : 0 }, dt); };
        for (let i = 0; i < 60 * 8; i++) sc.update(1 / 60); return { x: Math.round(sc.run[0].x) }; });
      await p.evaluate(() => { const sc = app.scene; sc.run[0].y = -30; sc.run[0].vy = -50; }); await p.waitForTimeout(60);
      await p.screenshot({ path: 'docs/qa/minis/rooftops-' + W + '-play.png' });
      const fin = await p.evaluate(() => { const sc = app.scene; for (let i = 0; i < 60 * 50 && sc.phase === 'play'; i++) sc.update(1 / 60); return { ph: sc.phase, res: sc.res || (sc.tog && sc.tog.res) }; });
      ok(W + ': rooftops still plays to the catch', fin.res && fin.res.caught, JSON.stringify(fin).slice(0, 160));
    } else {
      const r = await p.evaluate(() => { const sc = app.scene; for (let i = 0; i < 60 * 5; i++) sc.update(1 / 60); return sc.line; });
      await p.waitForTimeout(150); await p.screenshot({ path: 'docs/qa/minis/loading-' + W + '-stuck.png' });
      const drive = (secs, stopAtKick2) => p.evaluate(([secs, stop]) => { const sc = app.scene; let tap = 0; const L = sc.local.bind(sc); sc.local = (inp) => L({ ...inp, n: tap ? (tap = 0, 1) : 0 });
        for (let i = 0; i < 60 * secs && sc.phase === 'play'; i++) { if (i % 45 === 0) tap = 1; sc.update(1 / 60); if (stop && sc.kicks === 2) break; } sc.local = L; return { pt: +sc.pt.toFixed(1), kicks: sc.kicks, res: sc.res || (sc.tog && sc.tog.res) }; }, [secs, stopAtKick2]);
      const mid = await drive(30, true); await p.waitForTimeout(60); await p.screenshot({ path: 'docs/qa/minis/loading-' + W + '-kicks.png' });
      const fin = await drive(30, false);
      ok(W + ': Please Wait finishes faster with taps hurrying the banter (< 20 s), three together-kicks', fin.res && fin.kicks === 3 && fin.pt < 20 && /LOADED/.test(fin.res.title), JSON.stringify({ mid, fin }).slice(0, 200));
    }
  }
  await c.close();
}
ok('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
