// Luna arc + first-night reorder: screenshots of the walk kiss, the field blanket, Luna's goodbye; step order checks; keepsake awards.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error' && !/audio device/i.test(m.text())) errs.push(m.text()); });
await p.goto(url); await p.waitForTimeout(900);
await p.evaluate(() => { localStorage.removeItem('always_progress'); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
const find = (type, id) => p.evaluate(async ([type, id]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && s[1] === id); if (si >= 0) return [ci, si]; } return null; }, [type, id]);
const res = {};
res.ch1 = await p.evaluate(async () => (await import('./js/campaign.js')).CHAPTERS[0].steps.slice(0, 10).map(s => s[1]).join(' > '));
res.ch2tail = await p.evaluate(async () => (await import('./js/campaign.js')).CHAPTERS[1].steps.slice(-3).map(s => s[1]).join(' > '));
for (const [id, shots, keep] of [['walk_kiss', [[3, 'walk'], [15, 'kiss']], 'm416'], ['afterpool', [], null], ['stars', [[3, 'trunk'], [8, 'lie'], [13, 'wish']], null], ['frontstep', [[6, 'step']], null], ['luna_goodbye', [[3, 'vigil'], [11, 'angel']], 'm417']]) {
  const st = await find('cut', id); if (!st) { res[id] = 'MISSING STEP'; continue; }
  await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(2200);
  let at = 0;
  for (const [n, name] of shots) { await p.evaluate((k) => { const sc = app.scene; for (let i = 0; i < k; i++) { sc.chars = 999; sc.advance(); } }, n - at); at = n; await p.waitForTimeout(1400); await p.screenshot({ path: `screenshots/luna-${id}-${name}.png` }); }
  await p.evaluate(() => app.cutSkip()); await p.waitForTimeout(900);
  res[id] = keep ? await p.evaluate(k => app.progress.artifacts.includes(k), keep) : 'ok';
}
console.log(JSON.stringify(res, null, 1)); console.log('ERRORS:', errs.length ? errs.join('\n') : 'none'); await b.close();
