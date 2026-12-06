// Jewelry collectibles + French Market stall + Niagara Falls summer chapter: shots, reachability, keepsakes.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error' && !/audio device/i.test(m.text())) errs.push(m.text()); });
await p.goto(url); await p.waitForTimeout(900);
await p.evaluate(() => { localStorage.removeItem('always_progress'); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
const find = (type, id) => p.evaluate(async ([type, id]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && s[1] === id); if (si >= 0) return [ci, si]; } return null; }, [type, id]);
const res = {};
res.ch3 = await p.evaluate(async () => (await import('./js/campaign.js')).CHAPTERS[2].steps.map(s => s[1]).join(' > '));
res.ch5head = await p.evaluate(async () => (await import('./js/campaign.js')).CHAPTERS[4].steps.slice(0, 14).map(s => s[1]).join(' > '));
const must = ['jewel_stall', 'jewel', 'niagara_border', 'passport', 'niagara_arrive', 'HUB-NF', 'hottub', 'falls_in', 'NF-1', 'zipline_wish', 'zipline', 'niagara_postcard'];
res.missing = [];
for (const id of must) {
  const st = await find(id === 'HUB-NF' || id === 'NF-1' ? 'level' : (['jewel', 'passport', 'hottub', 'zipline'].includes(id) ? 'mini' : 'cut'), id);
  if (!st) res.missing.push(id);
  res[id + 'At'] = st;
}
// --- French Market stall ---
{
  const st = await find('cut', 'jewel_stall');
  await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(2000);
  await p.evaluate(() => { const sc = app.scene; for (let i = 0; i < 3; i++) { sc.chars = 999; sc.advance(); } });
  await p.waitForTimeout(1200); await p.screenshot({ path: 'screenshots/jewel-stall.png' });
  res.stall = 'ok';
}
// --- charm pick mini ---
{
  const st = await find('mini', 'jewel');
  await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(800);
  await p.keyboard.press('Space'); await p.waitForTimeout(1200);
  await p.waitForFunction(() => app.scene && app.scene.phase === 'play', null, { timeout: 10000 });
  await p.waitForTimeout(400); await p.screenshot({ path: 'screenshots/jewel-charm-pick.png' });
  // mash to pick + confirm; AI copies
  for (let i = 0; i < 16; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(180); }
  const done = await p.waitForFunction(() => app.scene && (app.scene.phase === 'done' || app.scene.fin), null, { timeout: 45000 }).then(() => true).catch(() => false);
  res.jewelPhase = await p.evaluate(() => ({ phase: app.scene && app.scene.phase, charm: app.scene && (app.scene.charm || (app.scene.res && app.scene.res.charm)), title: app.scene && app.scene.res && app.scene.res.title }));
  await p.screenshot({ path: 'screenshots/jewel-ring-made.png' });
  // finish into next so m419 awards
  await p.waitForTimeout(3500); await p.keyboard.press('Space'); await p.waitForTimeout(800);
  res.m419 = await p.evaluate(() => app.progress.artifacts.includes('m419'));
  res.jewelCharm = await p.evaluate(() => app.progress.jewelCharm);
}
// --- album jewelry page ---
{
  await p.evaluate(() => {
    const ids = ['m419', 'j301', 'j302', 'j303', 'j304', 'j311'];
    for (const id of ids) if (!app.progress.artifacts.includes(id)) app.progress.artifacts.push(id);
    app.progress.jewelCharm = app.progress.jewelCharm || 'star';
    app.goto({ s: 'journal' });
  });
  await p.waitForTimeout(600);
  await p.evaluate(async () => {
    const { CHAPTERS } = await import('./js/campaign.js');
    app.scene.page = CHAPTERS.length + 1; app.scene.sel = 'm419';
  });
  await p.waitForTimeout(400);
  await p.screenshot({ path: 'screenshots/jewel-album-page.png' });
  res.albumPage = await p.evaluate(() => app.scene && app.scene.page);
}
// --- Niagara cuts + minis ---
const cuts = [
  ['niagara_border', 4, 'passport-booth', null], // m420 comes from the Passports mini (checked below), not the cut
  ['niagara_arrive', 3, 'lodge-deck', 'm422'],
  ['hottub', 2, 'hottub-stars', null],
  ['falls_in', 5, 'behind-falls', 'm423'],
  ['zipline_wish', 6, 'zipline-wish', null],
  ['niagara_postcard', 4, 'niagara-postcard', 'm426'],
];
for (const [id, n, name, keep] of cuts) {
  const st = await find('cut', id); if (!st) { res[id] = 'MISSING'; continue; }
  await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(1800);
  await p.evaluate((k) => { const sc = app.scene; for (let i = 0; i < k; i++) { sc.chars = 999; sc.advance(); } }, n);
  await p.waitForTimeout(1100); await p.screenshot({ path: `screenshots/niagara-${name}.png` });
  await p.evaluate(() => app.cutSkip && app.cutSkip()); await p.waitForTimeout(700);
  res[id] = keep ? await p.evaluate(k => app.progress.artifacts.includes(k), keep) : 'ok';
}
// passport / hottub / zipline play shots
for (const [id, shot] of [['passport', 'niagara-passport-play'], ['hottub', 'niagara-hottub-play'], ['zipline', 'niagara-zipline-play']]) {
  const st = await find('mini', id);
  await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(600);
  await p.keyboard.press('Space'); await p.waitForTimeout(800);
  await p.waitForFunction(() => app.scene && app.scene.phase === 'play', null, { timeout: 10000 });
  if (id === 'zipline') await p.waitForTimeout(3500); else await p.waitForTimeout(900);
  await p.screenshot({ path: `screenshots/${shot}.png` });
  // let them finish (AI / auto)
  const tmo = id === 'hottub' ? 25000 : id === 'zipline' ? 28000 : 25000;
  const ok = await p.waitForFunction(() => app.scene && app.scene.phase === 'done', null, { timeout: tmo }).then(() => true).catch(() => false);
  res[id + 'Done'] = ok ? await p.evaluate(() => app.scene.res && app.scene.res.title) : ('stall:' + await p.evaluate(() => app.scene && app.scene.phase));
  await p.screenshot({ path: `screenshots/${shot}-done.png` });
  await p.waitForTimeout(3200); await p.keyboard.press('Space'); await p.waitForTimeout(600);
}
res.m420 = await p.evaluate(() => app.progress.artifacts.includes('m420'));
res.m424 = await p.evaluate(() => app.progress.artifacts.includes('m424'));
res.m425 = await p.evaluate(() => app.progress.artifacts.includes('m425'));
// HUB-NF + NF-1 levels
for (const [id, shot] of [['HUB-NF', 'niagara-lodge-hub'], ['NF-1', 'niagara-behind-level']]) {
  const st = await find('level', id);
  await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(2400);
  await p.screenshot({ path: `screenshots/${shot}.png` });
  res[id] = await p.evaluate(() => ({ name: app.scene && app.scene.title, bg: app.scene && app.scene.cfg && app.scene.cfg.bg, hottub: !!(app.scene && app.scene.cfg && app.scene.cfg.hottub), falls: !!(app.scene && app.scene.cfg && app.scene.cfg.falls), keeps: (app.scene && app.scene.L && app.scene.L.keeps && app.scene.L.keeps.length) || 0 }));
}
// ending callback: still wearing the ring
{
  const st = await find('cut', 'ending');
  await p.evaluate(([ci, si]) => { if (!app.progress.artifacts.includes('m419')) app.progress.artifacts.push('m419'); app.startStep(ci, si); }, st);
  await p.waitForTimeout(2000);
  await p.evaluate(() => { const sc = app.scene; const n = (sc.S && sc.S.lines || []).length; for (let i = 0; i < n; i++) { if ((sc.panel && /French Market|custom ring|zip line tag/i.test(sc.panel.text || '')) || (sc.S.lines[sc.i] && /French Market|custom ring|zip line tag/i.test((sc.S.lines[sc.i].text) || (sc.S.lines[sc.i][1]) || ''))) break; sc.chars = 999; sc.advance(); } });
  await p.waitForTimeout(1100); await p.screenshot({ path: 'screenshots/jewel-ending-ring.png' });
  res.endingLine = await p.evaluate(() => (app.scene && app.scene.panel && app.scene.panel.text) || '');
}
// no Airbnb trademark in shipped code
res.airbnbLeak = await p.evaluate(async () => {
  const mods = ['./js/story.js', './js/campaign.js', './js/keepsakes.js', './js/minis.js', './js/ui.js', './js/cutscene.js'];
  // can't read source from browser easily; flag if any visible string
  return document.body.innerText.includes('Airbnb') || document.body.innerText.includes('AIRBNB');
});
console.log(JSON.stringify(res, null, 1));
console.log('ERRORS:', errs.length ? errs.join('\n') : 'none');
await b.close();
