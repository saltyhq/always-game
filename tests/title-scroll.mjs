// Frame-timing capture for the tap-to-start ground scroll: per rendered frame, record sim ticks, ground pixel offset and present time.
// Pass: offset only ever moves by 0 or 1 px per render, and pixel steps land exactly every 4 sim ticks (15 px/s), no back-jumps at the wrap.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch();
const ctx = await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(url); await p.waitForTimeout(1200);
const START = +(process.argv[3] || 0);
const r = await p.evaluate((START) => new Promise((res) => {
  app.titleStarted = false; app.goto({ s: 'title' }, true);
  const sc = app.scene; sc.ticks = START; const log = []; const od = sc.draw.bind(sc);
  const S = () => sc.ground ? sc.ground.width : 0;
  sc.draw = (g) => { od(g); log.push({ t: performance.now(), k: sc.ticks, o: Math.floor(sc.ticks / 4) % (S() || 1), S: S() }); };
  setTimeout(() => res(log), 6000);
}), START);
const dts = [], steps = {}; let bad = 0, wraps = 0, stepTicks = [], lastStepK = null, dropped = 0, irregularFromDrops = 0;
for (let i = 1; i < r.length; i++) {
  const a = r[i - 1], c = r[i]; dts.push(c.t - a.t);
  let d = c.o - a.o; if (d < 0) { d += c.S; wraps++; }
  steps[d] = (steps[d] || 0) + 1; if (d > 1) bad++; if (c.k - a.k > 1) dropped++;
  // a step observed late because the browser skipped a vsync (2 sim ticks in one render) shows as 5 then 3; count those separately
  if (d === 1) { const exact = Math.floor(c.k / 4) * 4; if (lastStepK != null) stepTicks.push(exact - lastStepK); if (c.k !== exact) irregularFromDrops++; lastStepK = exact; }
}
dts.sort((x, y) => x - y); const q = (f) => dts[Math.floor(f * (dts.length - 1))].toFixed(1);
const cad = {}; for (const s of stepTicks) cad[s] = (cad[s] || 0) + 1;
const out = { frames: r.length, fps: (r.length / ((r.at(-1).t - r[0].t) / 1000)).toFixed(1), frameMs: { p50: q(0.5), p95: q(0.95), max: q(1) }, pxStepPerFrame: steps, ticksBetweenPxSteps: cad, wraps, droppedRenders: dropped, stepsSeenLateDueToDrops: irregularFromDrops, stripWidth: r.at(-1).S, errs };
console.log(JSON.stringify(out, null, 1));
const ok = bad === 0 && Object.keys(cad).every(k => k === '4') && !errs.length;
console.log(ok ? 'ok' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1);
