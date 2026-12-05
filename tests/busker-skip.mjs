// Raven's Song vote-to-skip: online needs BOTH phones (1/2 then 2/2), then James's line and a graceful wrap; solo needs one tap. Also the trimmed default length.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0;
const ok = (n, c, d = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => !/audio device/i.test(e.message) && errs.push(n + ': ' + e.message)); return p; };
const find = (p) => p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === 'mini' && s[1] === 'busker'); if (si >= 0) return [ci, si]; } });
const tapSkip = async (p) => { const r = await p.evaluate(() => { const sc = app.scene, k = sc.skipRect(), cv = document.querySelector('canvas'), R = cv.getBoundingClientRect(); return { x: R.left + (k.x + k.w / 2) * R.width / app.VW, y: R.top + (k.y + k.h / 2 - 2) * R.height / app.VH }; }); await p.mouse.move(r.x, r.y); await p.mouse.down(); await p.waitForTimeout(80); await p.mouse.up(); };
// ---- online
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 852, height: 393 });
await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer);
let st = await find(host); await host.evaluate(([ci, si]) => app.startStep(ci, si), st); await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'busker', null, { timeout: 8000 });
await host.waitForTimeout(700); await host.keyboard.press('Space'); await guest.keyboard.press('Space'); await host.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 }); await guest.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 });
await host.evaluate(() => { app.scene.pt = 18; }); await host.waitForTimeout(600);
await tapSkip(host); await host.waitForTimeout(700);
let r = { h: await host.evaluate(() => ({ v: app.scene.votes, s: app.scene.skipT })), g: await guest.evaluate(() => ({ v: app.scene.votes, s: app.scene.skipT })) };
ok('host voted: 1/2 on both phones, still playing', r.h.v[0] && !r.h.v[1] && r.h.s < 0 && r.g.v[0] && r.g.s < 0, JSON.stringify(r));
await host.screenshot({ path: 'screenshots/raven-skip-1of2-host.png' }); await guest.screenshot({ path: 'screenshots/raven-skip-1of2-guest.png' });
await tapSkip(guest); await host.waitForTimeout(1500);
r = { h: await host.evaluate(() => app.scene.skipT), g: await guest.evaluate(() => app.scene.skipT) };
ok('guest voted: 2/2, skip starts on both', r.h > 0 && r.g >= 0, JSON.stringify(r));
await host.screenshot({ path: 'screenshots/raven-skip-james.png' }); await guest.screenshot({ path: 'screenshots/raven-skip-james-guest.png' });
await host.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 9000 }); await guest.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 6000 });
r = await host.evaluate(() => app.scene.res); ok('graceful wrap: result says James\'s line', r && /gotta get goin/i.test(r.text) && r.key, JSON.stringify(r).slice(0, 160));
await host.waitForTimeout(2600); await host.screenshot({ path: 'screenshots/raven-skip-result.png' });
// ---- solo: one tap
const p = await mk('solo', { width: 956, height: 440 }); await p.goto(url); await p.waitForTimeout(600);
await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
st = await find(p); await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(700); await p.keyboard.press('Space'); await p.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 });
await p.evaluate(() => { app.scene.pt = 10; }); await p.waitForTimeout(400); await p.screenshot({ path: 'screenshots/raven-skip-solo-button.png' });
await tapSkip(p); await p.waitForTimeout(700); ok('solo: one tap skips', await p.evaluate(() => app.scene.skipT >= 0));
await p.waitForFunction(() => app.scene.phase === 'done' || app.scene.phase === 'together', null, { timeout: 12000 }); await p.keyboard.press('Space'); await p.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 9000 }); ok('solo: wraps to results (via the high-five beat)', true);
// ---- trimmed default length (no skip): ends after verse 2
await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(700); await p.keyboard.press('Space'); await p.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 });
await p.evaluate(() => { app.scene.pt = 88.9; }); await p.waitForFunction(() => app.scene.phase === 'done' || app.scene.phase === 'together', null, { timeout: 5000 }).then(() => ok('trimmed song ends by ~90s', true)).catch(() => ok('trimmed song ends by ~90s', false));
ok('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
