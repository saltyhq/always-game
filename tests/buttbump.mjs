// Item 38: Sarah's butt bump shoves James along the ground (solo, Sarah on slot 0).
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message)); let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
await p.goto(url); await p.waitForTimeout(900);
await p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); const si = CHAPTERS[0].steps.findIndex(s => s[0] === 'level' && s[1] === '1-1'); app.mode = 'solo'; app.chars = ['sarah', 'james']; app.startStep(0, si); });
await p.waitForTimeout(1500);
const before = await p.evaluate(() => { const s = app.scene, a = s.players[0], q = s.players[1]; s.aiInput = () => ({}); q.x = a.x + 8; q.y = a.y; q.rx = q.x; q.ry = q.y; q.vx = 0; return q.x; });
await p.waitForTimeout(100); await p.evaluate(() => { const s = app.scene, a = s.players[0], q = s.players[1]; q.x = a.x + 8; q.y = a.y; q.rx = q.x; q.ry = q.y; });
await p.keyboard.press('KeyX'); await p.waitForTimeout(400);
const after = await p.evaluate(() => ({ dx: app.scene.players[1].x - app.scene.players[0].x, bumps: app.progress.stats.bumps }));
ok(after.bumps >= 1 && after.dx > 30, 'butt bump shoved James ' + JSON.stringify(after));
ok(!errs.length, 'no page errors ' + errs.join(' | '));
console.log(fail ? 'FAILED ' + fail : 'ALL PASS'); await b.close(); process.exit(fail ? 1 : 0);
