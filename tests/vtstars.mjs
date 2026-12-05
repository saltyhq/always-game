// Item 21: Vermont stars join both constellations into one (left bridge star, both on the middle, right), then the shooting star.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const ctx = await b.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const p = await ctx.newPage(); const errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
p.on('pageerror', e => errs.push(e.message));
await p.goto(url); await p.waitForTimeout(800);
await p.evaluate(() => { app.mode = 'solo'; app.chars = ['james', 'sarah']; app.miniDone = () => {}; app.scene = app.MiniGames.make('vtstars', app); });
await p.waitForTimeout(400); await p.keyboard.press('Space'); await p.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 });
for (let i = 0; i < 6; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(120); }
await p.waitForFunction(() => app.scene.prog[1] >= 6, null, { timeout: 40000 });
ok(await p.evaluate(() => app.scene.joinOn() && !app.scene.shoot), 'both skies drawn -> join stage, no shooting star yet');
await p.waitForTimeout(300); await p.screenshot({ path: 'docs/qa/mini-vtstars-join.png' });
await p.keyboard.press('Space'); await p.waitForTimeout(200);
ok(await p.evaluate(() => app.scene.jp) === 1, 'left phone lights the first bridge star');
await p.keyboard.press('Space'); await p.waitForFunction(() => app.scene.jp >= 2, null, { timeout: 4000 });
ok(true, 'middle star needs both: AI answered the tap');
await p.waitForFunction(() => app.scene.jp >= 3, null, { timeout: 20000 });
await p.waitForTimeout(500); await p.screenshot({ path: 'docs/qa/mini-vtstars-joined.png' });
await p.waitForFunction(() => !!app.scene.shoot, null, { timeout: 8000 }); ok(true, 'shooting star after the join');
await p.keyboard.press('Space');
await p.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 20000 });
const r = await p.evaluate(() => app.scene.res); ok(/joined into one/.test(r.text), 'result: ' + r.title);
ok(!errs.length, 'no page errors ' + errs.join(' | '));
console.log(fail ? 'FAILED ' + fail : 'ALL PASS'); await b.close(); process.exit(fail ? 1 : 0);
