// Generic cutscene screenshotter: node tests/scene-shots.mjs <url> "id:0,3,5;id2:1" [prefix]
// Starts each cut step from the campaign (or plays the scene directly), advances to each panel and screenshots.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const spec = (process.argv[3] || '').split(';').filter(Boolean).map(s => { const [id, ps] = s.split(':'); return [id, (ps || '0').split(',').map(Number)]; });
const pre = process.argv[4] || 'scene';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
await p.goto(url); await p.waitForTimeout(900);
await p.evaluate(() => { localStorage.removeItem('always_progress'); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
for (const [id, shots] of spec) {
  const st = await p.evaluate(async (id) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === 'cut' && s[1] === id); if (si >= 0) return [ci, si]; } return null; }, id);
  if (!st) { console.log('MISSING', id); continue; }
  await p.evaluate(([ci, si]) => { app.cur = { ci, si }; app.startStep(ci, si); }, st); await p.waitForTimeout(2600);
  let at = 0;
  for (const n of shots) { await p.evaluate((k) => { const sc = app.scene; for (let i = 0; i < k; i++) { if (sc.pendingChoice) sc.choose(0); sc.chars = 999; sc.advance(); } }, n - at); at = n; await p.waitForTimeout(1300); await p.screenshot({ path: `screenshots/${pre}-${id}-${n}.png` }); }
  console.log(id, 'panels', await p.evaluate(() => app.scene && app.scene.lines ? app.scene.lines.length : -1));
}
console.log('ERRORS:', errs.length ? errs.join('\n') : 'none'); await b.close();
