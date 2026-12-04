import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const errs = [];
const mkPage = async (name, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage();
  p.on('console', m => { if (m.type() === 'error') errs.push(name + ': ' + m.text()); }); p.on('pageerror', e => errs.push(name + ' PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 2).join(' | '))); return p; };
const host = await mkPage('host', { width: 956, height: 440 });   // iPhone 16 Pro Max landscape
const guest = await mkPage('guest', { width: 896, height: 414 }); // iPhone XR landscape
await host.goto(url); await host.waitForTimeout(600);
await host.evaluate(() => { localStorage.removeItem('sbs_room'); localStorage.removeItem('always_progress'); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code, null, { timeout: 8000 });
const code = await host.evaluate(() => app.Net.code); console.log('room code', code);
await host.waitForTimeout(400); await host.screenshot({ path: 'screenshots/lobby-host.png' });
await guest.goto(url + '?room=' + code);
await host.waitForFunction(() => app.Net.peer, null, { timeout: 8000 }); console.log('guest connected');
await guest.waitForTimeout(600); await guest.screenshot({ path: 'screenshots/lobby-guest.png' });
// host starts the first level directly (1-1)
await host.evaluate(() => app.startStep(0, 5));
await guest.waitForFunction(() => app.scene && app.scene.L && app.scene.players, null, { timeout: 8000 });
await host.waitForTimeout(1500);
const sameLevel = await Promise.all([host, guest].map(p => p.evaluate(() => app.scene.L.W + 'x' + app.scene.L.H + ':' + app.scene.L.gems.length)));
console.log('level dims host/guest', sameLevel);
// guest walks right; host should see guest hero move
const gx0 = await host.evaluate(() => app.scene.players[1].x);
await guest.evaluate(() => app.Input.keys.add('ArrowRight')); await guest.waitForTimeout(1500); await guest.evaluate(() => app.Input.keys.delete('ArrowRight'));
await host.waitForTimeout(400);
const gx1 = await host.evaluate(() => app.scene.players[1].x); const gLocal = await guest.evaluate(() => app.scene.players[1].x);
console.log('guest hero on host moved', Math.round(gx0), '->', Math.round(gx1), 'guest local', Math.round(gLocal));
// host walks right; guest sees it
const hx0 = await guest.evaluate(() => app.scene.players[0].x);
await host.evaluate(() => app.Input.keys.add('ArrowRight')); await host.waitForTimeout(1200); await host.evaluate(() => app.Input.keys.delete('ArrowRight')); await guest.waitForTimeout(400);
const hx1 = await guest.evaluate(() => app.scene.players[0].x); console.log('host hero on guest moved', Math.round(hx0), '->', Math.round(hx1));
await host.screenshot({ path: 'screenshots/online-host-level.png' }); await guest.screenshot({ path: 'screenshots/online-guest-level.png' });
// enemy sync: positions comparable
const eh = await host.evaluate(() => app.scene.enemies.filter(e => e.alive).slice(0, 3).map(e => Math.round(e.x)));
const eg = await guest.evaluate(() => app.scene.enemies.filter(e => e.alive).slice(0, 3).map(e => Math.round(e.x)));
console.log('enemies host', eh, 'guest', eg);
// complete level: both to exit
await host.evaluate(() => { const s = app.scene, ex = s.L.exits[0]; s.players[0].x = ex.x; s.players[0].y = ex.y; });
await guest.evaluate(() => { const s = app.scene, ex = s.L.exits[0]; s.players[1].x = ex.x + 4; s.players[1].y = ex.y; });
await host.waitForTimeout(3500);
console.log('after exit host scene', await host.evaluate(() => app.desc && app.desc.s), 'guest', await guest.evaluate(() => app.desc && app.desc.s));
await host.screenshot({ path: 'screenshots/online-results.png' });
// billiards online
await host.evaluate(() => app.startStep(0, 3)); await guest.waitForTimeout(1500);
console.log('billiards guest scene', await guest.evaluate(() => app.desc && app.desc.s + ':' + app.desc.id));
await host.evaluate(() => { const g = app.scene; g.shoot ? g.shoot(0, 1) : null; });
await host.waitForTimeout(2500);
const bh = await host.evaluate(() => app.scene.balls && app.scene.balls.map(b => Math.round(b.x)).join(','));
const bg = await guest.evaluate(() => app.scene.balls && app.scene.balls.map(b => Math.round(b.x)).join(','));
console.log('balls host', bh, '\nballs guest', bg);
await guest.screenshot({ path: 'screenshots/online-billiards-guest.png' });
// guest disconnect + reconnect
await guest.evaluate(() => app.Net.ws && app.Net.ws.close()); await host.waitForTimeout(3500);
console.log('peer after guest reconnect', await host.evaluate(() => app.Net.peer));
console.log('ERRORS:', errs.join('\n') || 'none');
await b.close();
