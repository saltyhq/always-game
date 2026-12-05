// Two phones online, the reworked minis: together beat (6), Last Chip fake (12), Open Mic setup/punch (9), Vermont bridge (21),
// zip line hands (24), dog leashes + tangle (26), road trip map call + photo (33). Guest actions must reach the host and mirror back.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); return p; };
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 852, height: 393 });
await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer);
const find = (type, id) => host.evaluate(async ([type, id]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && s[1] === id); if (si >= 0) return [ci, si]; } return null; }, [type, id]);
const start = async (id) => { await host.evaluate(([ci, si]) => app.startStep(ci, si), await find('mini', id)); await guest.waitForFunction((id) => app.scene && app.scene.def && app.scene.def.id === id, id, { timeout: 10000 });
  await host.waitForTimeout(800); await host.keyboard.press('Space'); await guest.keyboard.press('Space'); await host.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 30000 }); await guest.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 }); };
const H = f => host.evaluate(f), G = f => guest.evaluate(f);
// 12 + 6: guest fake pull, then both tap the together beat
await start('tug');
await guest.keyboard.down('Space'); await guest.waitForTimeout(650); await guest.keyboard.up('Space'); await host.waitForTimeout(300);
ok(await H(() => app.scene.fakes[1] === 0 && app.scene.flinch[0] >= 0), 'guest fake pull reached the host');
await H(() => { app.scene.pt = 99; }); await host.waitForFunction(() => app.scene.phase === 'together', null, { timeout: 4000 }); await guest.waitForFunction(() => app.scene.phase === 'together', null, { timeout: 3000 });
await guest.keyboard.press('Space'); await host.keyboard.press('Space'); await host.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 4000 });
ok(/High five/.test(await H(() => app.scene.res.text)), 'together beat: both phones tapped -> high five');
await guest.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 3000 }); await guest.screenshot({ path: 'screenshots/online2-tug-done-guest.png' });
// 9: whichever phone has the setup arms the other phone's punchline
await start('comedy');
await host.waitForFunction(() => app.scene.role(0) === 'setup' || app.scene.role(1) === 'setup', null, { timeout: 8000 });
const k0 = await H(() => app.scene.k); const guestSets = await H(() => app.scene.jokes[app.scene.k].s === 1);
const setter = guestSets ? guest : host, puncher = guestSets ? host : guest;
await setter.keyboard.press('Space'); await host.waitForFunction((k) => app.scene.armAt[k] >= 0, k0, { timeout: 3000 });
await puncher.waitForFunction((k) => app.scene.armAt[k] >= 0, k0, { timeout: 3000 }); await puncher.waitForFunction((k) => app.scene.pt - app.scene.armAt[k] > 1.3, k0, { timeout: 4000 }); await puncher.keyboard.press('Space');
await host.waitForFunction((k) => app.scene.jr[k] !== '.', k0, { timeout: 3000 });
const q = await host.evaluate((k) => app.scene.jr[k], k0); ok(q === 'p' || q === 'g', 'setup on one phone armed the punchline on the other: ' + q + (guestSets ? ' (guest set up)' : ' (guest punched)'));
await guest.screenshot({ path: 'screenshots/online2-openmic-guest.png' });
// 21: Vermont bridge, middle star needs both phones
await start('vtstars');
await H(() => { app.scene.prog = [6, 6]; app.scene.pt = Math.max(app.scene.pt, 5); }); await guest.waitForFunction(() => app.scene.prog[1] === 6, null, { timeout: 3000 });
await host.keyboard.press('Space'); await guest.waitForFunction(() => app.scene.jp === 1, null, { timeout: 3000 });
await guest.keyboard.press('Space'); await host.waitForTimeout(150); ok(await H(() => app.scene.jp) === 1, 'middle star: one phone is not enough');
await host.keyboard.press('Space'); await host.waitForFunction(() => app.scene.jp === 2, null, { timeout: 3000 }); ok(true, 'middle star lit by both phones');
await guest.keyboard.press('Space'); await host.waitForFunction(() => app.scene.jp === 3, null, { timeout: 3000 }); await guest.waitForFunction(() => app.scene.jp === 3, null, { timeout: 3000 });
ok(true, 'guest lit the last bridge star: one sky on both phones'); await guest.waitForTimeout(400); await guest.screenshot({ path: 'screenshots/online2-vtstars-guest.png' });
// 24: zip line hands
await start('zipline');
let linked = false; for (let i = 0; i < 20 && !linked; i++) { await H(() => { app.scene.bal = [0, 0]; }); await host.keyboard.press('Space'); await guest.keyboard.press('Space'); await host.waitForTimeout(200); linked = await H(() => app.scene.link > 0); }
ok(linked, 'zip line: both phones tapped -> holding hands'); await guest.waitForTimeout(200); ok(await G(() => app.scene.link > 0), 'guest sees the linked hands');
// 26: dogs, guest moves lanes; guest hops over the host = tangle, both tap to free
await start('dogs');
await guest.keyboard.press('ArrowUp'); await host.waitForTimeout(250); ok(await H(() => app.scene.L[1]) === 1, 'guest lane change reached the host');
await host.keyboard.press('ArrowDown'); await host.waitForTimeout(250); ok(await H(() => app.scene.tang) === 1 && await G(() => app.scene.tang) === 1, 'host hopped over the guest: both phones tangled');
await guest.keyboard.press('Space'); await host.keyboard.press('Space'); await host.waitForFunction(() => app.scene.tang === 0, null, { timeout: 3000 }); ok(true, 'both tapped: untangled');
// 33: road trip, guest navigates first half and calls the road
await start('roadtrip');
ok(await H(() => app.scene.driver()) === 0, 'host drives first');
await guest.keyboard.press('Space'); await host.waitForFunction(() => app.scene.called[0] === 1, null, { timeout: 3000 }); await host.waitForTimeout(200);
ok(await H(() => app.scene.callT > 0), 'guest call shows on the driver phone'); await host.screenshot({ path: 'screenshots/online2-roadtrip-host.png' });
await H(() => { const s = app.scene; s.d = s.lms[0].d - s.VW * 0.2; }); await host.waitForTimeout(150);
await host.keyboard.press('Space'); await guest.keyboard.press('Space'); await host.waitForTimeout(400);
ok(await H(() => app.scene.photos[0] > 0) && await G(() => app.scene.photos[0] > 0), 'photo stop: both phones snapped');
ok(!errs.length, 'no page errors ' + errs.join(' | '));
console.log(fail ? 'FAILED ' + fail : 'ALL PASS'); await b.close(); process.exit(fail ? 1 : 0);
