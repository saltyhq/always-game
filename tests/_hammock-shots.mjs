import { webkit } from 'playwright';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('http://127.0.0.1:8787/'); await p.waitForTimeout(600); await p.evaluate(() => { app.mode = 'solo'; app.chars = ['james', 'sarah']; app.miniDone = () => {}; app.desc = { s: 'test' }; app.scene = app.MiniGames.make('hammock', app); });
await p.waitForTimeout(800); await p.evaluate(() => { const s = app.scene; s.phase = 'play'; }); await p.waitForTimeout(600); await p.screenshot({ path: 'screenshots/hammock-0.png' }); await p.keyboard.press('Space'); await p.waitForTimeout(3600); await p.screenshot({ path: 'screenshots/hammock-1-unpack.png' });
await p.evaluate(() => { const s = app.scene; s.stage = 'tie'; s.knots = [4, 2]; }); await p.waitForTimeout(300); await p.screenshot({ path: 'screenshots/hammock-2-tie.png' });
for (const k of [0.05, 0.45, 0.8, 1]) { await p.evaluate((k) => { const s = app.scene; s.knots = [4, 4]; s.stage = k >= 1 ? 'linger' : 'swing'; s.stT = 20; s.sun = k; s.amp = 0.5; s.linger = 6; }, k); await p.waitForTimeout(500); await p.screenshot({ path: `screenshots/hammock-3-sun${Math.round(k * 100)}.png` }); }
console.log(errs.join(' | ') || 'no errors'); await b.close();
