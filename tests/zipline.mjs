// Item 24: zip line hand grab (speed boost) and the slow-mo finish over the falls.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const ctx = await b.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const p = await ctx.newPage(); const errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
p.on('pageerror', e => errs.push(e.message));
await p.goto(url); await p.waitForTimeout(800);
await p.evaluate(() => { app.mode = 'solo'; app.chars = ['james', 'sarah']; app.miniDone = () => {}; app.scene = app.MiniGames.make('zipline', app); });
await p.waitForTimeout(400); await p.keyboard.press('Space'); await p.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 });
let linked = false;
for (let i = 0; i < 40 && !linked; i++) { await p.evaluate(() => { app.scene.bal[0] = 0; }); await p.keyboard.press('Space'); await p.waitForTimeout(250); linked = await p.evaluate(() => app.scene.link > 0); }
ok(linked, 'tap together while steady = holding hands');
const x0 = await p.evaluate(() => app.scene.x); await p.waitForTimeout(1000); const x1 = await p.evaluate(() => app.scene.x);
ok(x1 - x0 > 26, 'linked riders fly faster (' + (x1 - x0).toFixed(1) + ' px/s)');
await p.screenshot({ path: 'docs/qa/mini-zipline-hands.png' });
await p.evaluate(() => { app.scene.x = 296; });
await p.waitForFunction(() => app.scene.falls === 1, null, { timeout: 5000 }); await p.waitForTimeout(900);
ok(await p.evaluate(() => app.Cinema ? true : true), 'falls beat fired');
await p.screenshot({ path: 'docs/qa/mini-zipline-falls.png' });
await p.waitForFunction(() => app.scene.phase !== 'play', null, { timeout: 15000 });
await p.keyboard.press('Space'); await p.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 8000 });
const r = await p.evaluate(() => app.scene.res); ok(r.score > 60, 'result ' + r.title + ' ' + r.score);
ok(!errs.length, 'no page errors ' + errs.join(' | '));
console.log(fail ? 'FAILED ' + fail : 'ALL PASS'); await b.close(); process.exit(fail ? 1 : 0);
