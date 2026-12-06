// Two phones online: host + guest play side games; checks guest input reaches the host and state mirrors back.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const errs = [];
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('console', m => { if (m.type() === 'error') errs.push(n + ': ' + m.text()); }); p.on('pageerror', e => errs.push(n + ' PAGEERR ' + e.message)); return p; };
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 896, height: 414 });
await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer);
const readyBoth = async () => { await host.waitForTimeout(800); await host.keyboard.press('Space'); await guest.keyboard.press('Space'); await host.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 }); await guest.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 }); };
// tug (ch2 step 7)
await host.evaluate(() => app.startStep(1, 9)); await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'tug');
await readyBoth();
for (let i = 0; i < 25; i++) { await guest.keyboard.press('Space'); await guest.waitForTimeout(60); }
await host.waitForTimeout(400);
console.log('tug guest taps seen by host:', await host.evaluate(() => app.scene.cnt[1]), ' guest view r:', await guest.evaluate(() => app.scene.r));
await guest.screenshot({ path: 'screenshots/online-tug-guest.png' });
await host.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 20000 });
await guest.waitForFunction(() => app.scene.phase === 'done'); await host.waitForTimeout(3300); await host.keyboard.press('Space');
await guest.waitForFunction(() => app.scene && app.scene.constructor.name === 'LevelScene', null, { timeout: 8000 }).catch(() => {});
console.log('after tug, guest scene:', await guest.evaluate(() => app.scene.constructor.name), 'host:', await host.evaluate(() => app.scene.constructor.name));
// kitchen (ch4 step 5)
await host.evaluate(() => app.startStep(6, 6)); await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'kitchen');
await readyBoth();
for (let i = 0; i < 40; i++) {
  const st = await host.evaluate(() => { const s = app.scene; return { need: s.orders[s.k].seq[s.j], plates: s.plates, ph: s.phase }; }); if (st.plates >= 3 || st.ph !== 'play') break;
  const pg = st.need < 4 ? host : guest; await pg.keyboard.press('Digit' + ((st.need % 4) + 1)); await host.waitForTimeout(250);
}
console.log('kitchen plates host:', await host.evaluate(() => app.scene.plates), 'guest:', await guest.evaluate(() => app.scene.plates), 'misses', await host.evaluate(() => app.scene.miss));
await guest.screenshot({ path: 'screenshots/online-kitchen-guest.png' }); await host.screenshot({ path: 'screenshots/online-kitchen-host.png' });
// hold = ONLY UP now (The Fall step 2): each phone charge-jumps its own climber (hold Space, let go)
await host.evaluate(() => app.startStep(6, 1)); await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'hold');
await readyBoth(); await host.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 15000 });
await host.keyboard.down('Space'); await guest.keyboard.down('Space'); await host.waitForTimeout(400); await host.keyboard.up('Space'); await guest.keyboard.up('Space'); await host.waitForTimeout(1500);
console.log('only up best host', await host.evaluate(() => app.scene.c.map(c => c.best).join(',')), 'guest', await guest.evaluate(() => app.scene.c.map(c => c.best).join(',')));
// drive (ch6 step 4): guest navigates first half
await host.evaluate(() => app.startStep(9, 4)); await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'drive');
await readyBoth(); await guest.waitForTimeout(1500); await guest.keyboard.press('ArrowLeft'); await host.waitForTimeout(400);
console.log('drive: host sees call', await host.evaluate(() => app.scene.call), 'driver slot', await host.evaluate(() => app.scene.driver()), 'd host/guest', await host.evaluate(() => Math.round(app.scene.d)), await guest.evaluate(() => Math.round(app.scene.d)));
await host.screenshot({ path: 'screenshots/online-drive-host-driver.png' }); await guest.screenshot({ path: 'screenshots/online-drive-guest-nav.png' });
// hammock (ch4 step 10): each phone ties its own end, both hold to settle, the guest's swing taps reach the host, sunset mirrors
await host.evaluate(() => app.startStep(3, 10)); await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'hammock');
await readyBoth(); await host.keyboard.press('Space'); await guest.keyboard.press('Space'); await host.waitForFunction(() => app.scene.stage === 'tie', null, { timeout: 8000 });
await host.keyboard.press('Space'); await host.waitForTimeout(1500); console.log('hammock: host tied, guest not ->', await host.evaluate(() => app.scene.knots.join(',')), 'guest sees', await guest.evaluate(() => app.scene.stage));
await guest.keyboard.press('Space'); await host.waitForFunction(() => app.scene.stage === 'settle', null, { timeout: 6000 });
await host.keyboard.down('Space'); await guest.keyboard.down('Space'); await host.waitForFunction(() => app.scene.stage === 'swing', null, { timeout: 10000 }); await host.keyboard.up('Space'); await guest.keyboard.up('Space');
await host.evaluate(() => { app.scene.sun = 0.7; }); await host.waitForTimeout(400); const before = await host.evaluate(() => app.scene.syncs);
for (let i = 0; i < 6; i++) { await (i % 2 ? host : guest).keyboard.press('Space'); await host.waitForTimeout(450); }
console.log('hammock: syncs', before, '->', await host.evaluate(() => app.scene.syncs), 'guest sun', await guest.evaluate(() => app.scene.sun.toFixed(2)), 'guest stage', await guest.evaluate(() => app.scene.stage));
await guest.screenshot({ path: 'screenshots/online-hammock-guest.png' });
await host.evaluate(() => { app.scene.sun = 1; }); await guest.waitForFunction(() => app.scene.stage === 'linger', null, { timeout: 6000 }); await guest.keyboard.press('Space');
await host.waitForFunction(() => app.scene.phase === 'done' || app.scene.def?.id !== 'hammock', null, { timeout: 8000 }).then(() => console.log('hammock: guest tap finished it')).catch(() => console.log('hammock: FAIL did not finish'));
console.log('ERRORS:', errs.join('\n') || 'none'); await b.close();
