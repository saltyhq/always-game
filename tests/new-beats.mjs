// New beats: Vermont summit + hammock sunset, the kayak day with Austin & Alex (put-in, bridge, dock, after), ending callbacks (cap hooks, hair tie, hammock). Screenshots + keepsake awards.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error' && !/audio device/i.test(m.text())) errs.push(m.text()); });
await p.goto(url); await p.waitForTimeout(900);
await p.evaluate(() => { localStorage.removeItem('always_progress'); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
const find = (type, id) => p.evaluate(async ([type, id]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && s[1] === id); if (si >= 0) return [ci, si]; } return null; }, [type, id]);
const res = {};
for (const [id, keep, adv] of [['vt_summit', 'm401', 4], ['vt_sunset', 'm402', 4], ['kayak_putin', 'm403', 3], ['bridge', 'm404', 7], ['fishing_spot', 'm405', 3], ['kayak_after', 'm406', 2], ['spartaints_in', 'm413', 1], ['spartaints_out', 'm414', 2], ['ending', null, 18]]) {
  const st = await find('cut', id); if (!st) { res[id] = 'MISSING STEP'; continue; }
  await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(2400);
  await p.evaluate((n) => { const sc = app.scene; for (let i = 0; i < n; i++) { sc.chars = 999; sc.advance(); } }, adv); await p.waitForTimeout(1200);
  await p.screenshot({ path: `screenshots/beat-${id}.png` });
  if (id === 'ending') { await p.evaluate(() => { const sc = app.scene; for (let i = 0; i < 4; i++) { sc.chars = 999; sc.advance(); } }); await p.waitForTimeout(1000); await p.screenshot({ path: 'screenshots/beat-ending-hooks.png' }); }
  await p.evaluate(() => app.cutSkip()); await p.waitForTimeout(900);
  res[id] = keep ? await p.evaluate(k => app.progress.artifacts.includes(k), keep) : 'ok';
}
res.steps = await p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); return [CHAPTERS[3].steps.map(s => s[1]).join(' '), CHAPTERS[4].steps.map(s => s[1]).join(' ')]; });
// VT-3 level renders
const st = await find('level', 'VT-3'); await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(2500); await p.screenshot({ path: 'screenshots/beat-VT-3.png' });
res.vt3 = await p.evaluate(() => ({ keeps: app.scene.L.keeps.map(k => k.id), art: app.scene.L.artifacts.map(a => a.id), W: app.scene.L.W }));
// album page: caps & ties
await p.evaluate(async () => { app.progress.artifacts.push('m301', 't301', 'm303', 't308'); app.goto({ s: 'journal' }); }); await p.waitForTimeout(600);
await p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); app.scene.page = CHAPTERS.length; app.scene.sel = 't308'; }); await p.waitForTimeout(700); await p.screenshot({ path: 'screenshots/beat-album-caps-ties.png' });
console.log(JSON.stringify(res, null, 1));
console.log('ERRORS:', errs.length ? errs.slice(0, 6).join(' | ') : 'none'); await b.close();
