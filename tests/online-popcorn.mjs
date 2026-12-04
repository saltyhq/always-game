// Two phones: Salty Popcorn - each phone moves its own hero; the guest's position reaches the host; catches mirror to the guest.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const errs = [];
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); return p; };
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 896, height: 414 });
await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer);
const st = await host.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); return [2, CHAPTERS[2].steps.findIndex(s => s[1] === 'popcorn')]; });
await host.evaluate(s => app.startStep(s[0], s[1]), st); await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'popcorn');
await host.waitForTimeout(800); await host.keyboard.press('Space'); await guest.keyboard.press('Space');
await host.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 9000 }); await guest.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 9000 });
// guest holds its finger on the far left, host on the far right
await guest.mouse.move(60, 330); await guest.mouse.down(); await host.mouse.move(900, 330); await host.mouse.down(); await host.waitForTimeout(2500);
const r1 = { hostSeesGuest: await host.evaluate(() => Math.round(app.scene.cx[1])), guestOwn: await guest.evaluate(() => Math.round(app.scene.cx[1])), guestSeesHost: await guest.evaluate(() => Math.round(app.scene.cx[0])), hostOwn: await host.evaluate(() => Math.round(app.scene.cx[0])) };
await guest.mouse.up(); await host.mouse.up();
await guest.screenshot({ path: 'screenshots/online-popcorn-guest.png' }); await host.screenshot({ path: 'screenshots/online-popcorn-host.png' });
await host.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 40000 });
await guest.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 5000 });
const r2 = { host: await host.evaluate(() => app.scene.score), guest: await guest.evaluate(() => app.scene.score) };
console.log(JSON.stringify({ r1, r2 }));
const ok = r1.hostSeesGuest < 60 && r1.guestSeesHost > 300 && JSON.stringify(r2.host) === JSON.stringify(r2.guest);
console.log(ok ? 'PASS' : 'FAIL', 'ERRORS:', errs.length ? errs.join(' | ') : 'none'); await b.close();
