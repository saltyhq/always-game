// Boss intro title slams (for docs/qa/boss-intros): one frame mid-slam, one with the subtitle typed.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/'; const out = process.argv[3] || 'docs/qa/boss-intros';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(url); await p.waitForTimeout(600); await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
const order = ['pigeon', 'paranoia', 'david', 'kingpin', 'weight', 'storm', 'collapse'];
for (const [i, id] of order.entries()) {
  await p.evaluate(async (id) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === 'boss' && s[1] === id); if (si >= 0) { app.cur = { ci, si }; app.startStep(ci, si); return; } } }, id);
  await p.waitForFunction(() => app.scene && app.scene.boss && app.scene.boss.t > 0.25); await p.screenshot({ path: `${out}/${i + 1}-${id}-slam.png` });
  await p.waitForFunction(() => app.scene.boss.t > 1.8); await p.screenshot({ path: `${out}/${i + 1}-${id}-title.png` });
}
console.log('errors:', errs.join(' | ') || 'none'); await b.close();
