// Unattended + Space-mashing solo runs of the streetcar and the B.E.C. mini (AI partner): they must finish on their own, within the campaign harness limit.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/', mash = process.argv[3] !== 'idle';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true })).newPage(); const errs = [];
p.on('pageerror', e => { if (!/audio device/i.test(e.message)) errs.push(e.message); }); p.on('console', m => { if (m.type() === 'error' && !/audio device/i.test(m.text())) errs.push(m.text()); });
await p.goto(url); await p.waitForTimeout(700); await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
const find = (type, id) => p.evaluate(async ([type, id]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && s[1] === id); if (si >= 0) return [ci, si]; } return null; }, [type, id]);
for (const id of ['streetcar', 'sandwich']) {
  const st = await find('mini', id); await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(900); const t0 = Date.now(); let n = 0;
  while (Date.now() - t0 < 270000) {
    const s = await p.evaluate((id) => ({ cls: app.scene && app.scene.constructor.name, id: app.scene && app.scene.def && app.scene.def.id, ph: app.scene && app.scene.phase }), id);
    if (s.id !== id) break; if (mash || s.ph === 'intro' || s.ph === 'done') { await p.keyboard.down('Space'); await p.waitForTimeout(90); await p.keyboard.up('Space'); } await p.waitForTimeout(mash ? 180 : 600); n++;
  }
  const el = Math.round((Date.now() - t0) / 1000); const arts = await p.evaluate(() => app.progress.artifacts);
  console.log(id, mash ? 'mashing' : 'idle', 'finished in', el, 's', el < 270 ? 'OK' : 'SOFTLOCK', 'a38/a49:', arts.filter(a => ['a38', 'a49', 'a53', 'a54'].includes(a)).join(','));
}
console.log('ERRORS:', errs.join('\n') || 'none'); await b.close();
