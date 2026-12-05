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
res.ch1full = await p.evaluate(async () => (await import('./js/campaign.js')).CHAPTERS[0].steps.map(s => s[1]).join(' > '));
res.ch1ok = res.ch1full.startsWith('intro > HUB-1 > 1-1 > 1-2 > 1-3 > pigeon > trail_walk > car_kiss > shooters > billiards > afterpool > lot_back > stars > stars > his_bag > frontstep > sleepover > ch1end') ? 'ok' : 'FAIL';
res.ch2tail = await p.evaluate(async () => (await import('./js/campaign.js')).CHAPTERS[1].steps.slice(-3).map(s => s[1]).join(' > '));
for (const [id, shots, keep] of [['trail_walk', [[3, 'walk']], null], ['car_kiss', [[1, 'red'], [6, 'kiss'], [8, 'green'], [10, 'honk']], 'm416'], ['afterpool', [], null], ['lot_back', [[2, 'lot']], null], ['luna_meet', [[3, 'aloof']], null], ['deli_home', [[13, 'sunny'], [15, 'lap']], null], ['stars', [[3, 'trunk'], [8, 'lie'], [13, 'wish']], null], ['his_bag', [[2, 'bag']], null], ['frontstep', [[1, 'wait'], [3, 'arrive'], [10, 'smoke']], null], ['sleepover', [[4, 'fade']], null], ['ch1end', [[4, 'morning']], null], ['luna_goodbye', [[4, 'vigil'], [7, 'angel']], 'm417']]) {
  const st = await find('cut', id); if (!st) { res[id] = 'MISSING STEP'; continue; }
  await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(2200);
  let at = 0;
  for (const [n, name] of shots) { await p.evaluate((k) => { const sc = app.scene; for (let i = 0; i < k; i++) { if (sc.pendingChoice) sc.choose(0); sc.chars = 999; sc.advance(); } }, n - at); at = n; await p.waitForTimeout(1400); await p.screenshot({ path: `screenshots/luna-${id}-${name}.png` }); }
  await p.evaluate(() => app.cutSkip()); await p.waitForTimeout(900);
  res[id] = keep ? await p.evaluate(k => app.progress.artifacts.includes(k), keep) : 'ok';
}
console.log(JSON.stringify(res, null, 1)); console.log('ERRORS:', errs.length ? errs.join('\n') : 'none'); await b.close();
