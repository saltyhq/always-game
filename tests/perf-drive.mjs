import { webkit } from 'playwright';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 896, height: 414 }, deviceScaleFactor: 2 })).newPage();
await p.goto('http://localhost:8787/'); await p.waitForTimeout(600);
console.log(await p.evaluate(async () => {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms)); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.startStep(7, 4); await sleep(300); app.Input.pressedKeys.add('Space'); await sleep(4000);
  const sc = app.scene; const c = document.createElement('canvas'); c.width = app.VW; c.height = app.VH; const g = c.getContext('2d');
  const time = (f) => { const t = performance.now(); for (let i = 0; i < 50; i++) f(); return ((performance.now() - t) / 50).toFixed(2); };
  return JSON.stringify({ phase: sc.phase, VW: app.VW, VH: app.VH, scene: time(() => sc.drawScene(g)), full: time(() => app.render()), fog: !!sc.fog });
}));
await b.close();
