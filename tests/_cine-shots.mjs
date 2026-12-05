// Screenshots of the cinematic beats (letterbox, push, slow-mo) for review.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const c = await b.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(url); await p.waitForTimeout(600); await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
const beats = (process.argv[3] || 'car_kiss:5,saints:9,luna_goodbye:5,quit:1,vt_sunset:0,ending:28,ending:38').split(',');
for (const bt of beats) { const [id, li] = bt.split(':');
  await p.evaluate(async ([id, li]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === 'cut' && s[1] === id); if (si >= 0) { app.cur = { ci, si }; app.startStep(ci, si); break; } }
    await new Promise(r => setTimeout(r, 700)); const sc = app.scene; while (sc.i < +li) { sc.chars = 1e9; app.cutAdvance(); } }, [id, li]);
  await p.waitForTimeout(2200); await p.screenshot({ path: `screenshots/cine-${id}-${li}.png` }); }
console.log('errors:', errs.join(' | ') || 'none'); await b.close();
