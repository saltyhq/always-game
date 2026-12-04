// Final named screenshots for the report (iPhone 16 Pro Max landscape size).
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(url); await p.waitForTimeout(1300); await p.screenshot({ path: 'screenshots/01-title.png' });
const go = (js) => p.evaluate(js);
await go(() => { app.mode = 'solo'; app.chars = ['james', 'sarah']; app.startStep(0, 6); }); await p.waitForTimeout(1500); await p.screenshot({ path: 'screenshots/02-opening-level-police-station.png' });
await go(() => app.startStep(0, 4)); await p.waitForTimeout(800); await p.screenshot({ path: 'screenshots/03-billiards.png' });
// a Puerta Vallarta stop inside a level
await go(() => { for (const id of ['2-3', '3-2', '1-2', '2-1', '4-1', '5-1']) { let found = false; const C = app.scene; } });
const pv = await go(async () => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) for (let si = 0; si < CHAPTERS[ci].steps.length; si++) { if (CHAPTERS[ci].steps[si][0] !== 'level') continue; app.startStep(ci, si); const s = app.scene; if (s.L.pvs.length) { const v = s.L.pvs[0]; for (const pl of s.players) { pl.x = v.x - 30 + pl.slot * 16; pl.y = v.y; } return CHAPTERS[ci].steps[si][1]; } } return null; });
await p.waitForTimeout(1500); await p.screenshot({ path: 'screenshots/04-puerta-vallarta-stop.png' }); console.log('pv level', pv);
await go(() => app.startStep(1, 7)); await p.waitForTimeout(600); await p.keyboard.press('Space'); await p.waitForTimeout(4500); for (let i = 0; i < 12; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(80); } await p.screenshot({ path: 'screenshots/05-puerta-vallarta-last-chip.png' });
await go(() => { app.startStep(9, 1); const s = app.scene; for (const pl of s.players) pl.x += 900; }); await p.waitForTimeout(1500); await p.screenshot({ path: 'screenshots/06-later-world-overgrown.png' });
await go(() => { app.startStep(9, 7); }); await p.waitForTimeout(3500); await p.screenshot({ path: 'screenshots/07-final-boss.png' });
await go(() => { app.startStep(5, 4); const s = app.scene; for (const pl of s.players) pl.x += 1200; }); await p.waitForTimeout(1500); await p.screenshot({ path: 'screenshots/08-city-night-level.png' });
await go(() => { app.startStep(9, 8); }); await p.waitForTimeout(500); for (let i = 0; i < 6; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(250); } await p.waitForTimeout(1500); await p.screenshot({ path: 'screenshots/09-ending-cutscene.png' });
await go(() => app.goto({ s: 'credits' })); await p.waitForTimeout(4000); await p.screenshot({ path: 'screenshots/10-credits.png' });
console.log('ERRORS:', errs.join('\n') || 'none'); await b.close();
