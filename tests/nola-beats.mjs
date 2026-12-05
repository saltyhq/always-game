// New Orleans beats: Saints (walk-in high fives, ear smooches, Kiss Cam mini, flag on James's cap, leaving early) and the love bite outside The Blacksmith's Rest.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error' && !/audio device/i.test(m.text())) errs.push(m.text()); });
await p.goto(url); await p.waitForTimeout(900);
await p.evaluate(() => { localStorage.removeItem('always_progress'); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
const find = (type, id) => p.evaluate(async ([type, id]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && s[1] === id); if (si >= 0) return [ci, si]; } return null; }, [type, id]);
const order = await p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); return CHAPTERS[2].steps.map(s => s.join(':')).join(' '); }); console.log('CH3', order);
const toPanel = async (key) => { await p.evaluate(k => { const sc = app.scene; while (sc.panel && !sc.panel[k]) { sc.chars = 999; sc.advance(); } }, key); };
const res = {};
// Saints: walk-in high fives, the ear, then the Kiss Cam mini (tests/kisscam.mjs covers it in depth), then the flag on James's cap
let st = await find('cut', 'saints_in'); await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(2600);
await p.evaluate(() => { const sc = app.scene; sc.chars = 999; sc.advance(); }); await p.waitForTimeout(500); await p.screenshot({ path: 'screenshots/nola-saints-hi5.png' });
res.hi5 = await p.evaluate(() => !!app.scene.hi5 || app.scene.hics !== undefined);
st = await find('cut', 'saints'); await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(2600);
await p.evaluate(() => { const sc = app.scene; for (let i = 0; i < 6; i++) { sc.chars = 999; sc.advance(); } }); await p.waitForTimeout(1500); await p.screenshot({ path: 'screenshots/nola-saints-ear.png' });
st = await find('mini', 'kisscam'); await p.evaluate(([ci, si]) => { app.cur = { ci, si }; app.startStep(ci, si); }, st); await p.waitForTimeout(800); await p.screenshot({ path: 'screenshots/nola-kisscam-how.png' });
await p.keyboard.press('Space'); await p.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 }); await p.evaluate(() => { app.scene.pt = 38.8; });
await p.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 8000 }); res.kisscam = await p.evaluate(() => app.scene.res && app.scene.res.title);
await p.waitForTimeout(8500); res.afterKissCam = await p.evaluate(() => [app.desc && app.desc.s, app.scene.constructor.name, app.progress.artifacts.includes('m059')]);
st = await find('cut', 'saints_leave'); await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(1200); await p.screenshot({ path: 'screenshots/nola-saints-leave.png' });
await toPanel('flag'); await p.waitForTimeout(600); await p.screenshot({ path: 'screenshots/nola-saints-flag-fly.png' }); await p.waitForTimeout(900); await p.screenshot({ path: 'screenshots/nola-saints-flag-cap.png' });
res.flag = await p.evaluate(() => ({ flagT: app.scene.flagT, text: app.scene.panel.text }));
// bite
st = await find('cut', 'bite'); await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(2600); await p.screenshot({ path: 'screenshots/nola-bite-bar.png' });
await toPanel('chomp'); await p.waitForTimeout(300); await p.screenshot({ path: 'screenshots/nola-bite-chomp-windup.png' }); await p.waitForTimeout(250); await p.screenshot({ path: 'screenshots/nola-bite-chomp.png' }); await p.waitForTimeout(900); await p.screenshot({ path: 'screenshots/nola-bite-heart.png' });
await toPanel('rub'); await p.waitForTimeout(700); await p.screenshot({ path: 'screenshots/nola-bite-rub.png' });
res.bite = await p.evaluate(() => ({ bitten: app.scene.bitten, gag: !!app.scene.heartGag }));
await p.evaluate(() => app.cutSkip()); await p.waitForTimeout(1200);
res.biteKeep = await p.evaluate(() => app.progress.artifacts.includes('m048'));
// callbacks exist
res.callbacks = await p.evaluate(async () => { const { SCENES } = await import('./js/story.js'); const { NPC_LINES } = await import('./js/campaign.js'); return { reunion: SCENES.reunion.lines.some(l => l.rub), ending: SCENES.ending.lines.some(l => l.rub), hub4: JSON.stringify(NPC_LINES.hub4 || '').includes('still hurts') }; });
console.log(JSON.stringify(res, null, 1));
console.log('ERRORS:', errs.length ? errs.slice(0, 6).join(' | ') : 'none'); await b.close();
