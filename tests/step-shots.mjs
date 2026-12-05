// Screenshot any campaign steps: node tests/step-shots.mjs <url> "level:1-2,level:1-3,boss:pigeon" [prefix] [wait ms]
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const list = (process.argv[3] || '').split(',').filter(Boolean).map(s => s.split(':'));
const pre = process.argv[4] || 'step', wait = +(process.argv[5] || 2600);
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
await p.goto(url); await p.waitForTimeout(900);
await p.evaluate(() => { localStorage.removeItem('always_progress'); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
for (const [type, id] of list) {
  const st = await p.evaluate(async ([type, id]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && s[1] === id); if (si >= 0) return [ci, si]; } return null; }, [type, id]);
  if (!st) { console.log('MISSING', type, id); continue; }
  await p.evaluate(([ci, si]) => { app.cur = { ci, si }; app.startStep(ci, si); }, st); await p.waitForTimeout(wait);
  await p.screenshot({ path: `screenshots/${pre}-${type}-${id}.png` }); console.log('shot', type, id, await p.evaluate(() => app.scene && app.scene.constructor.name));
}
console.log('ERRORS:', errs.length ? errs.join('\n') : 'none'); await b.close();
