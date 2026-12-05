// Rough render cost per frame on desktop WebKit (an A12 is maybe 3-5x slower). Reports average ms for tick+render.
import { webkit } from 'playwright';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 896, height: 414 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
await p.goto(process.argv[2] || 'http://localhost:8787/'); await p.waitForTimeout(600);
const r = await p.evaluate(async () => {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms)); const out = {};
  const measure = async (label) => { const R = app.render.bind(app), Tk = app.tick.bind(app); let n = 0, tot = 0, mx = 0; app.render = function () { const t = performance.now(); R(); const d = performance.now() - t; tot += d; n++; mx = Math.max(mx, d); }; app.tick = function (dt) { const t = performance.now(); Tk(dt); tot += performance.now() - t; }; await sleep(3000); app.render = R; app.tick = Tk; out[label] = { avg: +(tot / n).toFixed(2), max: +mx.toFixed(1), frames: n, canvas: document.getElementById('screen').width + 'x' + document.getElementById('screen').height }; };
  app.mode = 'solo'; app.chars = ['james', 'sarah'];
  app.startStep(0, 2); await sleep(300); app.Input.keys.add('ArrowRight'); await measure('level 1-1'); app.Input.keys.delete('ArrowRight');
  app.startStep(9, 1); await sleep(300); app.Input.keys.add('ArrowRight'); await measure('level 6-1'); app.Input.keys.delete('ArrowRight');
  app.startStep(6, 6); await sleep(300); await measure('boss weight / or level');
  app.startStep(9, 4); await sleep(300); app.Input.pressedKeys.add('Space'); await sleep(3800); await measure('drive');
  return out;
});
console.log(JSON.stringify(r, null, 1)); await b.close();
