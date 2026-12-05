import { webkit } from 'playwright';
const b = await webkit.launch(); const ctx = await b.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const p = await ctx.newPage(); await p.goto('http://127.0.0.1:8787/'); await p.waitForTimeout(800);
await p.evaluate(() => { app.mode = 'solo'; app.chars = ['james', 'sarah']; app.miniDone = () => {}; app.scene = app.MiniGames.make('comedy', app); });
await p.waitForTimeout(400); await p.screenshot({ path: '/tmp/c0.png' }); await p.keyboard.press('Space'); await p.waitForFunction(() => app.scene.phase === 'play');
await p.waitForFunction(() => app.scene.role(0) === 'setup'); await p.screenshot({ path: '/tmp/c1.png' }); await p.keyboard.press('Space');
await p.waitForTimeout(950); await p.screenshot({ path: '/tmp/c2.png' });
await p.waitForFunction(() => app.scene.role(0) === 'punch', null, { timeout: 15000 }); await p.waitForTimeout(1000); await p.screenshot({ path: '/tmp/c3.png' }); await p.waitForTimeout(330); await p.keyboard.press('Space'); await p.waitForTimeout(250); await p.screenshot({ path: '/tmp/c4.png' });
await b.close();
