// New Orleans beats: Saints (ear smooches, flag on the play, salty popcorn mini, leaving early) and the love bite outside The Blacksmith's Rest.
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
// Saints
let st = await find('cut', 'saints'); await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(2600);
await p.evaluate(() => { const sc = app.scene; for (let i = 0; i < 5; i++) { sc.chars = 999; sc.advance(); } }); await p.waitForTimeout(1500); await p.screenshot({ path: 'screenshots/nola-saints-ear.png' });
await toPanel('flag'); await p.waitForTimeout(600); await p.screenshot({ path: 'screenshots/nola-saints-flag-fly.png' }); await p.waitForTimeout(900); await p.screenshot({ path: 'screenshots/nola-saints-flag-banner.png' });
res.flag = await p.evaluate(() => ({ flagT: app.scene.flagT, text: app.scene.panel.text }));
// popcorn mini, played by the AI partner + the local hero following kernels
st = await find('mini', 'popcorn'); await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(800); await p.screenshot({ path: 'screenshots/nola-popcorn-how.png' });
for (let i = 0; i < 3; i++) { await p.mouse.click(478, 300); await p.waitForTimeout(500); }
await p.waitForTimeout(3800);
const t0 = Date.now(); let shot = false;
while (Date.now() - t0 < 45000) { const ph = await p.evaluate(() => { const sc = app.scene; if (sc.phase === 'play') { let best = null, bd = 1e9; sc.P.forEach((P, i) => { if (sc.caught[i] || P.kind === 'salt') return; const q = sc.ppos(i); if (!q || q[1] > sc.gy - 10) return; const d = sc.gy - q[1]; if (d < bd) { bd = d; best = q; } }); if (best) sc.cx[0] += Math.sign(best[0] - sc.cx[0]) * Math.min(Math.abs(best[0] - sc.cx[0]), 6); } return sc.phase; });
  if (ph === 'play' && !shot && Date.now() - t0 > 6000) { await p.screenshot({ path: 'screenshots/nola-popcorn-play.png' }); shot = true; }
  if (ph === 'done') break; await p.waitForTimeout(50); }
await p.waitForTimeout(800); await p.screenshot({ path: 'screenshots/nola-popcorn-result.png' });
res.popcorn = await p.evaluate(() => ({ phase: app.scene.phase, score: app.scene.score, salt: app.scene.salt, res: app.scene.res && app.scene.res.text }));
await p.waitForTimeout(8500); res.afterPopcorn = await p.evaluate(() => [app.desc && app.desc.s, app.scene.constructor.name, app.progress.artifacts.includes('m059')]);
// leaving early
st = await find('cut', 'saints_leave'); await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(1200); await p.screenshot({ path: 'screenshots/nola-saints-leave.png' });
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
