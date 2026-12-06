// Two phones online in Spartaints: host opens the shift board (guest follows), starts Lunch Rush; guest taps a line station on its own screen; host sees it and state mirrors back.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const errs = [];
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('console', m => { if (m.type() === 'error' && !m.text().includes('audio device')) errs.push(n + ': ' + m.text()); }); p.on('pageerror', e => { if (!e.message.includes('audio device')) errs.push(n + ' PAGEERR ' + e.message); }); return p; };
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 896, height: 414 });
await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer); await host.waitForTimeout(800);
await host.evaluate(() => { app.progress.spartUnlocked = true; app.goto({ s: 'spartshift' }); });
await guest.waitForFunction(() => app.scene && app.scene.constructor.name === 'SpartScene', null, { timeout: 8000 });
console.log('guest followed to shift board:', await guest.evaluate(() => app.scene.constructor.name));
await guest.screenshot({ path: 'screenshots/online-spart-board-guest.png' });
await host.evaluate(() => app.goto({ s: 'spart', shift: 'lunch' }));
await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.cls && app.scene.SH && app.scene.SH.id === 'lunch', null, { timeout: 8000 });
await host.waitForTimeout(800); for (let k = 0; k < 8; k++) { await host.keyboard.press('Space'); await guest.keyboard.press('Space'); await host.waitForTimeout(200); }
await host.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 10000 }); await guest.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 10000 });
// guest = line chef (index 1): tap the plate stack on the guest's own screen
const tap = async (pg, key) => { const pt = await pg.evaluate((key) => { const s = app.scene, st = s.S.find(x => x.k === key); const r = document.querySelector('canvas').getBoundingClientRect(); const k = r.width / app.VW; return [r.left + st.x * k, r.top + st.y * k]; }, key); await pg.mouse.move(pt[0], pt[1]); await pg.mouse.down(); await pg.waitForTimeout(120); await pg.mouse.up(); };
await tap(guest, 'plates'); await host.waitForTimeout(1500); await tap(guest, 'plates'); await host.waitForTimeout(800);
console.log('host sees guest chef holding:', await host.evaluate(() => app.scene.C[1].held), ' guest view:', await guest.evaluate(() => app.scene.C[1].held));
await tap(host, await host.evaluate(() => app.scene.S.find(x => x.type === 'crate').k)); await host.waitForTimeout(1500);
console.log('host chef holding:', await host.evaluate(() => app.scene.C[0].held), ' guest view of host:', await guest.evaluate(() => app.scene.C[0].held));
await host.waitForTimeout(6000);
console.log('tickets host/guest:', await host.evaluate(() => app.scene.tix.map(t => t.r).join(',')), '/', await guest.evaluate(() => app.scene.tix.map(t => t.r).join(',')));
await guest.screenshot({ path: 'screenshots/online-spart-guest.png' }); await host.screenshot({ path: 'screenshots/online-spart-host.png' });
console.log('ERRORS:', errs.join('\n') || 'none'); await b.close();
