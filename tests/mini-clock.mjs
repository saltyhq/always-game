// Mini wall-clock backstop must fire even when requestAnimationFrame is frozen (backgrounded phone / throttled tab).
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch();
const mk = async (vp) => (await (await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage());
const host = await mk({ width: 956, height: 440 }), guest = await mk({ width: 896, height: 414 });
const sleep = (ms) => host.waitForTimeout(ms);
await host.goto(url); await sleep(500);
await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code);
const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer);
const res = [];
const check = (name, ok, extra) => { res.push({ name, ok, ...extra }); console.log(ok ? 'PASS' : 'FAIL', name, extra || ''); };

// Start the popcorn mini (dur 32s, default maxT 180 + 25 wall). Then freeze rAF on both phones and rewind wall0 so the backstop is already due.
await host.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); const ci = CHAPTERS.findIndex(c => c.steps.some(s => s[1] === 'secondline')); app.startStep(ci, CHAPTERS[ci].steps.findIndex(s => s[1] === 'secondline')); }); // popcorn folded into kisscam; any clocked campaign mini works
await sleep(800);
// skip intro on both
for (const p of [host, guest]) await p.evaluate(() => { const s = app.scene; if (s && s.rdy) { s.rdy[0] = s.rdy[1] = true; } });
await sleep(3500); // count 3s -> play
const started = await host.evaluate(() => {
  const s = app.scene; if (!s || s.phase !== 'play') return { ok: false, ph: s && s.phase };
  // freeze rAF (the interval watchdog should still pump / wallCheck)
  window.__raf = window.requestAnimationFrame;
  window.requestAnimationFrame = (cb) => { window.__frozenRaf = window.__frozenRaf || []; window.__frozenRaf.push(cb); return 0; };
  // Safari/WebKit may freeze performance.now() in a background tab; the backstop must use Date.now()
  const frozen = performance.now(); performance.now = () => frozen;
  s.born = Date.now() - (s.wallLimit() + 30) * 1000; s.wall0 = s.born + 2000;
  return { ok: true, ph: s.phase, pt: s.pt, hasPump: !!app.pumpId };
});
await guest.evaluate(() => { window.requestAnimationFrame = (cb) => 0; });
check('entered play and froze rAF', !!started.ok, started);

let ended = false, last = {};
for (let i = 0; i < 40; i++) {
  last = await host.evaluate(() => { const s = app.scene; return { ph: s && s.phase, res: s && s.res && s.res.title, pt: s && s.pt }; });
  if (last.ph === 'done' || (last.res && last.res.length)) { ended = true; break; }
  await sleep(200);
}
check('host mini ends via wall-clock while rAF is frozen', ended, last);
const g = await guest.evaluate(() => { const s = app.scene; return { ph: s && s.phase, res: s && s.res && s.res.title }; });
check('guest sees the same end', ended && g.ph === 'done', g);

console.log(JSON.stringify({ allPass: res.every(r => r.ok), res }));
await b.close();
process.exit(res.every(r => r.ok) ? 0 : 1);
