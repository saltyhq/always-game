// Story order (Jim t153u-t156u): Spartaints moved from ch5 to the end of ch8 ("A COUPLE YEARS LATER" card, then TODAY);
// ch8 is the years back with their parents; Act III opens on a SOMEDAY card. Checks step order, the cards, the cap hand-back
// and no page errors; writes screenshots to docs/qa/story-order.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const ctx = await b.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/audio|404|Failed to load/.test(m.text())) errs.push(m.text()); });
await p.goto(url); await p.waitForFunction(() => window.app && app.scene); await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; });
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const order = await p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); return CHAPTERS.map(c => c.steps.map(s => s[1])); });
ok(!order[4].some(s => /spartaints/.test(s)), 'ch5 has no Spartaints steps');
const c8 = order[7]; ok(c8.join(',') === 'years_later,spartaints_in,spartaints,spartaints_out,split1,phonecall,split2,split3,storm,split4,reunion', 'ch8 (Jim t163u/t166u): years_later > Spartaints > split screen > reunion (' + c8.join(',') + ')'); ok(order[6].includes('goodbye'), 'goodbye closes ch7');
const shot = async (ci, id, name, waits) => { const si = order[ci].indexOf(id); await p.evaluate(([ci, si]) => app.startStep(ci, si), [ci, si]); await p.waitForFunction(() => app.scene && app.scene.constructor.name === 'CutScene', null, { timeout: 8000 });
  for (const [ms, suf] of waits) { await p.waitForTimeout(ms); await p.screenshot({ path: `docs/qa/story-order/${name}${suf}.png` }); }
  return p.evaluate(() => ({ title: app.scene.titleT, card: app.scene.S.card || null, gray: app.gray, jcap: app.heroSprites.james === app.heroSprites.james_base })); };
let r = await shot(7, 'years_later', 'ch8-years-later', [[1600, '-card'], [3200, '-scene']]); ok(r.card && r.card[0] === 'A COUPLE YEARS LATER', 'years_later shows the A COUPLE YEARS LATER card'); ok(r.gray === 4, 'years_later gray 4 (modest), got ' + r.gray); ok(r.jcap, 'James has his cap back after the reunion');
r = await shot(7, 'spartaints_in', 'ch8-spartaints-today', [[900, '-title'], [2600, '-scene']]); ok(await p.evaluate(() => app.scene.S.title !== 'TODAY' && /Sarah\\'s place|her apron/.test(JSON.stringify(app.scene.S.lines))), 'spartaints_in: no TODAY label, framed as Sarah\'s workplace');
ok(await p.evaluate(() => !/deli|Luna was waiting/i.test(JSON.stringify(app.scene.S.lines))), 'spartaints_in has no deli/Luna-waiting lines');
r = await shot(7, 'spartaints_out', 'ch8-spartaints-out', [[2000, '']]); ok(await p.evaluate(() => !/above the deli|Luna was waiting/i.test(JSON.stringify(app.scene.S.lines))), 'spartaints_out drops the deli/Luna-waiting line');
r = await shot(6, 'goodbye', 'ch7-goodbye', [[2600, '']]); ok(await p.evaluate(() => /his dad/.test(JSON.stringify(app.scene.S.lines)) && /her mom/.test(JSON.stringify(app.scene.S.lines)) && !/Six years/.test(JSON.stringify(app.scene.S.lines))), 'goodbye: home to his dad\'s / her mom\'s, no "Six years later"');
r = await shot(7, 'phonecall', 'ch8-phonecall', [[2600, '']]); ok(await p.evaluate(() => !/2,000|flight/i.test(JSON.stringify(app.scene.S.lines)) && /you up/.test(JSON.stringify(app.scene.S.lines))), 'phonecall: late-night texts between the split stretches');
r = await shot(7, 'reunion', 'ch8-reunion', [[2600, '']]); ok(r.gray === 5, 'reunion gray 5 (a small step across ch8), got ' + r.gray);
r = await shot(8, 'road_start', 'ch9-someday', [[1500, '-card'], [3600, '-scene']]); ok(r.card && r.card[1] === 'SOMEDAY...', 'Act III opens on a SOMEDAY card'); ok(r.gray === 7, 'ch9 gray 7 (future jump), got ' + r.gray);
// spartaints mini inside the story: gray of today, James wears his cap
await p.evaluate((si) => app.startStep(7, si), c8.indexOf('spartaints')); await p.waitForFunction(() => app.scene && app.scene.SH, null, { timeout: 8000 }); await p.waitForTimeout(600);
ok(await p.evaluate(() => app.gray === 4 && app.heroSprites.sarah === app.heroSprites.sarah_cap), 'Spartaints mini: gray 4, Sarah still has his cap (given at the station, returned at the reunion)');
ok(await p.evaluate(() => app.scene.SH.id === 'story'), 'story Spartaints shift runs');
ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
