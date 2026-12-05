// Kiss Cam (item 15): two phones lean their own seats (synced both ways), both tap to kiss on lock, popcorn rain, identical results; plus a solo run with the AI partner.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0; const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); return p; };
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 852, height: 393 });
await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer);
const st = await host.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); return [2, CHAPTERS[2].steps.findIndex(s => s[1] === 'kisscam')]; });
ok('kisscam is in the NOLA chapter, after saints', st[1] > 0 && await host.evaluate(async (si) => { const { CHAPTERS } = await import('./js/campaign.js'); const s = CHAPTERS[2].steps; return s[si - 1][1] === 'saints' && s[si + 1][1] === 'saints_leave' && s[si - 2][1] === 'saints_in' && !s.some(x => x[1] === 'popcorn'); }, st[1]));
await host.evaluate(s => app.startStep(s[0], s[1]), st); await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'kisscam');
await host.waitForTimeout(800); await host.screenshot({ path: 'screenshots/kisscam-how.png' }); await host.keyboard.press('Space'); await guest.keyboard.press('Space');
await host.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 9000 }); await guest.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 9000 });
await host.waitForTimeout(800);
await guest.mouse.move(40, 300); await guest.mouse.down(); await host.mouse.move(930, 300); await host.mouse.down(); await host.waitForTimeout(1500);
const r1 = { hostSeesGuest: await host.evaluate(() => app.scene.lean[1]), guestOwn: await guest.evaluate(() => app.scene.lean[1]), guestSeesHost: await guest.evaluate(() => app.scene.lean[0]), hostOwn: await host.evaluate(() => app.scene.lean[0]) };
await host.screenshot({ path: 'screenshots/kisscam-hunt-host.png' }); await guest.screenshot({ path: 'screenshots/kisscam-hunt-guest.png' });
await guest.mouse.up(); await host.mouse.up();
ok('leans sync both ways', r1.hostSeesGuest < -0.8 && r1.guestSeesHost > 0.8, JSON.stringify(r1));
await host.waitForFunction(() => app.scene.stage() === 'lock', null, { timeout: 9000 }); await host.waitForTimeout(500);
await host.screenshot({ path: 'screenshots/kisscam-lock.png' });
await host.keyboard.press('Space'); await host.waitForTimeout(150); await guest.keyboard.press('Space'); await host.waitForTimeout(900);
const k1 = { host: await host.evaluate(() => app.scene.kiss[0]), guest: await guest.evaluate(() => app.scene.kiss[0]), judge: await host.evaluate(() => app.scene.judge && app.scene.judge.s) };
ok('both tap = kiss on both phones', k1.host.every(v => v >= 0) && k1.guest.every(v => v >= 0), JSON.stringify(k1));
await host.screenshot({ path: 'screenshots/kisscam-kiss.png' }); await guest.screenshot({ path: 'screenshots/kisscam-kiss-guest.png' });
await host.waitForFunction(() => app.scene.stage() === 'cheer', null, { timeout: 6000 }); await host.waitForTimeout(700);
// host taps a falling kernel
const kp = await host.evaluate(() => { const s = app.scene; for (let i = 0; i < s.K.length; i++) { if (s.grab[i]) continue; const q = s.kpos(i); if (q && q[1] > 30 && q[1] < s.gy - 20 && s.K[i].rd === 0) { const c = document.querySelector('canvas').getBoundingClientRect(); return [c.left + q[0] * c.width / app.VW, c.top + q[1] * c.height / app.VH]; } } return null; });
if (kp) { await host.mouse.click(kp[0], kp[1]); await host.waitForTimeout(400); }
await host.screenshot({ path: 'screenshots/kisscam-rain.png' });
const g1 = await host.evaluate(() => app.scene.grab.filter(v => v === 1).length);
ok('tap a kernel to catch it', !kp || g1 >= 1, 'host grabs ' + g1);
await host.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 45000 }); await guest.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 5000 });
const r2 = { host: await host.evaluate(() => [app.scene.score, app.scene.res]), guest: await guest.evaluate(() => [app.scene.score, app.scene.res]) };
ok('identical results on both phones', JSON.stringify(r2.host) === JSON.stringify(r2.guest), JSON.stringify(r2.host).slice(0, 260));
await host.screenshot({ path: 'screenshots/kisscam-results.png' });
// solo: the AI partner kisses back
const solo = await mk('solo', { width: 956, height: 440 }); await solo.goto(url); await solo.waitForTimeout(500);
await solo.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
await solo.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); app.startStep(2, CHAPTERS[2].steps.findIndex(s => s[1] === 'kisscam')); }); await solo.waitForTimeout(900); await solo.keyboard.press('Space');
await solo.waitForFunction(() => app.scene.phase === 'play' && app.scene.stage && app.scene.stage() === 'lock', null, { timeout: 15000 }); await solo.keyboard.press('Space'); await solo.waitForTimeout(1200);
ok('solo: AI kisses back after your tap', await solo.evaluate(() => app.scene.kiss[0].every(v => v >= 0)));
await solo.evaluate(() => { app.scene.pt = 38.5; }); await solo.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 5000 });
ok('solo: finishes with a result', await solo.evaluate(() => !!(app.scene.res && app.scene.res.title)), await solo.evaluate(() => JSON.stringify(app.scene.res)));
ok('no page errors', !errs.length, errs.join(' | '));
console.log(fails ? 'SOME FAIL' : 'ALL PASS'); await b.close();
