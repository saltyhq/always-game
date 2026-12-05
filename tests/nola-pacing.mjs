// Item 18: New Orleans pacing. Riverwalk merged into the Raven scene (tintype + skipping stone still awarded, even on SKIP);
// The Old Camera is a postcard extra in GAMES once the chapter is done, and returns to the GAMES tab.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0; const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const p = await (await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', e => errs.push(e.message));
await p.goto(url); await p.waitForTimeout(700);
await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
const steps = await p.evaluate(async () => (await import('./js/campaign.js')).CHAPTERS[2].steps.map(s => s[1]));
ok('no riverwalk/photo on the main path', !steps.includes('riverwalk') && !steps.includes('photo'), steps.join(' > '));
ok('violin > bite > circus (Raven) > busker flows', steps.join(',').includes('violin,bite,circus,busker'));
const si = steps.indexOf('circus');
await p.evaluate((si) => { app.cur = { ci: 2, si }; app.startStep(2, si); }, si); await p.waitForTimeout(2200);
await p.screenshot({ path: 'screenshots/nola-circus-river.png' });
await p.evaluate(() => app.cutSkip()); await p.waitForTimeout(800);
ok('skip still awards the tintype (k9) and skipping stone (m018)', await p.evaluate(() => app.progress.artifacts.includes('k9') && app.progress.artifacts.includes('m018')));
// unlock: mark chapter 3 done, open GAMES, find the postcard
await p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); CHAPTERS[2].steps.forEach((_, i) => app.markDone(2, i)); app.goto({ s: 'map', ci: 2, tab: 'extras' }); }); await p.waitForTimeout(900);
await p.screenshot({ path: 'screenshots/nola-extras-postcard.png' });
const has = await p.evaluate(() => { const sc = app.scene; return !!(sc.btn && sc.btn.list ? sc.btn.list.find(x => x.id === 'xm_photo' && !x.disabled) : (sc.btn && sc.btn.items || []).find(x => x.id === 'xm_photo')); });
await p.evaluate(() => app.goto({ s: 'xmini', id: 'photo', ci: 2 })); await p.waitForTimeout(900);
ok('postcard launches The Old Camera', await p.evaluate(() => app.scene.def && app.scene.def.id === 'photo'));
await p.evaluate(() => app.miniDone('photo', { title: 'x', key: 'k9' })); await p.waitForTimeout(700);
ok('returns to GAMES tab and marks it played', await p.evaluate(() => app.desc.s === 'map' && app.desc.tab === 'extras' && !!app.progress.extras.xm_photo));
console.log('postcard button found:', has);
ok('no page errors', !errs.length, errs.join(' | '));
console.log(fails ? 'SOME FAIL' : 'ALL PASS'); await b.close();
