// Last Chip fake pull + shared bite, and the generic "together" finish beat (item 6, 12).
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const ctx = await b.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const p = await ctx.newPage(); const errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
p.on('pageerror', e => errs.push(e.message));
await p.goto(url); await p.waitForTimeout(800);
const make = (id) => p.evaluate((id) => { app.mode = 'solo'; app.chars = ['james', 'sarah']; app.miniDoneCalls = []; app.miniDone = (n, r) => app.miniDoneCalls.push([n, r]); app.scene = app.MiniGames.make(id, app); }, id);
await make('tug'); await p.waitForTimeout(400); await p.keyboard.press('Space'); await p.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 });
await p.keyboard.down('Space'); await p.waitForTimeout(650); await p.keyboard.up('Space'); await p.waitForTimeout(120);
let st = await p.evaluate(() => ({ f: app.scene.fakes, fl: app.scene.flinch }));
ok(st.f[0] === 0 && st.fl[1] > 0, 'hold+release = fake pull, partner flinches ' + JSON.stringify(st));
await p.waitForTimeout(80); await p.screenshot({ path: 'docs/qa/mini-tug-fake.png' });
// force a dead-even buzzer
await p.evaluate(() => { const s = app.scene; s.r = 0.04; s.pt = s.dur; s.ai = () => ({ n: 0, ev: [] }); });
await p.waitForFunction(() => app.scene.phase === 'together', null, { timeout: 3000 });
await p.waitForTimeout(300); await p.screenshot({ path: 'docs/qa/mini-together-prompt.png' });
await p.keyboard.press('Space'); await p.waitForTimeout(500); await p.screenshot({ path: 'docs/qa/mini-together-hit.png' });
await p.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 4000 });
st = await p.evaluate(() => app.scene.res);
ok(st.title === 'Shared bite.' && /High five/.test(st.text), 'even buzzer = shared bite, together beat landed: ' + st.title);
await p.waitForTimeout(500); await p.screenshot({ path: 'docs/qa/mini-tug-sharedbite.png' });
// never a fail: no taps -> moves on after 5 s
await make('dogs'); await p.waitForTimeout(400); await p.keyboard.press('Space'); await p.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 });
await p.evaluate(() => app.scene.finish({ title: 'x', text: 'y' }));
ok(await p.evaluate(() => app.scene.phase) === 'together', 'finish -> together beat');
await p.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 7000 });
ok(await p.evaluate(() => app.scene.res.text === 'y'), 'no taps: moves on after 5 s, no penalty');
await make('hammock'); await p.waitForTimeout(400); await p.keyboard.press('Space'); await p.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 });
await p.evaluate(() => app.scene.finish({ title: 'x', text: 'y' }));
ok(await p.evaluate(() => app.scene.phase) === 'done', 'quiet minis (hammock) skip the beat');
ok(!errs.length, 'no page errors ' + errs.join(' | '));
console.log(fail ? 'FAILED ' + fail : 'ALL PASS'); await b.close(); process.exit(fail ? 1 : 0);
