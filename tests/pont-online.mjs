// St. Charles streetcar + Silver Whistle B.E.C., two phones online: seat shuffling, sitting together, the bell, collectibles, the stop flow and the ordered sandwich build.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const errs = [];
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('console', m => { if (m.type() === 'error' && !/audio device/i.test(m.text())) errs.push(n + ': ' + m.text()); }); p.on('pageerror', e => errs.push(n + ' pageerror: ' + e.message)); return p; };
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 896, height: 414 });
await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer);
const find = (p, type, id) => p.evaluate(async ([type, id]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && s[1] === id); if (si >= 0) return [ci, si]; } return null; }, [type, id]);
const ok = (c, m) => { if (!c) { errs.push('FAIL: ' + m); } console.log(c ? 'ok  ' : 'FAIL', m); };
const sc = (p, f) => p.evaluate(f);
// ---------------- STREETCAR
let st = await find(host, 'mini', 'streetcar'); await host.evaluate(([ci, si]) => app.startStep(ci, si), st);
await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'streetcar', null, { timeout: 8000 });
await host.waitForTimeout(800); await host.keyboard.press('Space'); await guest.keyboard.press('Space');
await host.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 }); await guest.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 });
await host.waitForTimeout(800);
// guest scoots left next to the host (host starts on seat 1, guest on seat 3)
await guest.keyboard.press('ArrowLeft'); await host.waitForTimeout(500);
ok(await sc(host, () => app.scene.p[1].seat === 2), 'host sees guest move to seat 2'); ok(await sc(guest, () => app.scene.p[1].seat === 2), 'guest mirrors own move (host authoritative)');
ok(await sc(host, () => app.scene.adj()), 'two players adjacent -> sit-together state'); await host.waitForTimeout(4200); ok(await sc(host, () => app.scene.together > 3), 'together time accumulates'); ok(await sc(guest, () => app.scene.together > 2), 'together time mirrors to guest');
await host.screenshot({ path: 'screenshots/pont-online-ride-host.png' }); await guest.screenshot({ path: 'screenshots/pont-online-ride-guest.png' });
// stand, wave, bell from the guest phone
await guest.keyboard.press('ArrowUp'); await guest.keyboard.press('KeyV'); await guest.keyboard.press('KeyB'); await host.waitForTimeout(500);
ok(await sc(host, () => app.scene.p[1].stand === 1 && app.scene.waves >= 1 && app.scene.bells >= 1), 'guest stand + wave + bell reach the host sim');
// point at a sight and grab a glint out the window (host)
await host.evaluate(() => { app.scene.D = 1480; app.scene.act(0, { a: 'P', id: 'mansion' }); }); await host.waitForTimeout(700);
ok(await sc(guest, () => app.scene.pointId === 'mansion'), 'pointed sight mirrors to guest');
await host.evaluate(() => { app.scene.act(0, { a: 'I', id: 'a53' }); }); await host.waitForTimeout(400); ok(await sc(guest, () => (app.scene.found & 1) === 1), 'found beads mirror to guest');
// first stop: hop off and on
await host.evaluate(() => { const s = app.scene; s.D = 2480; }); await host.waitForFunction(() => app.scene.mode === 1, null, { timeout: 25000 });
ok(true, 'car stopped at Washington Ave (mode dwell)'); await host.keyboard.press('KeyH'); await host.waitForTimeout(500); ok(await sc(guest, () => app.scene.p[0].out === 1), 'hop off mirrors to guest');
await host.keyboard.press('KeyH'); await guest.waitForTimeout(300); await host.waitForFunction(() => app.scene.mode === 0, null, { timeout: 15000 }); ok(true, 'car departs after everyone is aboard');
// jump to the end of the line
await host.evaluate(() => { const s = app.scene; s.si = 2; s.D = 9300; s.flip = 1; }); await host.waitForFunction(() => app.scene.mode === 2, null, { timeout: 30000 });
ok(true, 'ride ends at the Pontchartrain (bell wait)'); await host.screenshot({ path: 'screenshots/pont-online-arrive.png' });
await guest.keyboard.press('KeyB');
await host.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 20000 }); ok(await sc(host, () => app.scene.res && app.scene.res.keys && app.scene.res.key === 'a38'), 'results carry the pass + collectible keys');
await host.keyboard.press('Space'); await host.waitForFunction(() => app.scene && app.scene.constructor.name !== 'Streetcar', null, { timeout: 15000 });
const arts = await sc(host, () => app.progress.artifacts); ok(['a38', 'a53', 'a54', 'm117', 'm118', 'm444'].every(a => arts.includes(a)), 'streetcar artifacts awarded: ' + arts.filter(a => ['a38', 'a53', 'a54', 'm117', 'm118', 'm444'].includes(a)).join(','));
await guest.waitForFunction(() => app.scene && app.scene.constructor.name !== 'Streetcar', null, { timeout: 15000 }); ok(true, 'guest advanced with host');
// ---------------- B.E.C.
st = await find(host, 'mini', 'sandwich'); await host.evaluate(([ci, si]) => app.startStep(ci, si), st);
await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'sandwich', null, { timeout: 8000 });
await host.waitForTimeout(800); await host.keyboard.press('Space'); await guest.keyboard.press('Space'); await host.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 }); await guest.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 });
const step = (p) => p.evaluate(() => app.scene.step);
// 1 bacon: host holds until the gold zone
await host.keyboard.down('Space'); await host.waitForFunction(() => app.scene.heat > 0.7, null, { timeout: 8000 }); await host.keyboard.up('Space'); await host.waitForFunction(() => app.scene.step === 1, null, { timeout: 5000 }); ok(true, 'bacon crisped');
// 2 egg: guest taps too early -> yolk breaks, then flips in the zone and plates
await guest.waitForTimeout(300); await guest.keyboard.press('Space'); await host.waitForTimeout(600); ok(await sc(host, () => app.scene.broken === 1), 'early flip breaks the yolk (fresh egg)'); ok(await sc(guest, () => app.scene.broken === 1), 'broken yolk mirrors to guest');
await host.waitForFunction(() => app.scene.cook > 0.45, null, { timeout: 9000 }); await guest.keyboard.press('Space'); await host.waitForFunction(() => app.scene.flipped === 1, null, { timeout: 3000 }); ok(true, 'egg flipped');
await host.waitForFunction(() => app.scene.cook > 0.55, null, { timeout: 9000 }); await guest.keyboard.press('Space'); await host.waitForFunction(() => app.scene.step === 2, null, { timeout: 5000 }); ok(true, 'over-medium egg plated');
// 3 cheddar: both hold
await host.keyboard.down('Space'); await guest.keyboard.down('Space'); await host.waitForFunction(() => app.scene.step === 3, null, { timeout: 12000 }); await host.keyboard.up('Space'); await guest.keyboard.up('Space'); ok(true, 'cheddar melted together');
// 4 aioli: host swipes (6 passes)
for (let i = 0; i < 6; i++) { await host.keyboard.press('Space'); await host.waitForTimeout(120); } await host.waitForFunction(() => app.scene.step === 4, null, { timeout: 5000 }); ok(true, 'aioli drizzled');
// 5 brioche: guest holds
await guest.keyboard.down('Space'); await host.waitForFunction(() => app.scene.heat > 0.7, null, { timeout: 8000 }); await guest.keyboard.up('Space'); await host.waitForFunction(() => app.scene.assemble >= 0, null, { timeout: 5000 }); ok(true, 'brioche toasted, assembly starts');
await host.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 12000 }); await host.screenshot({ path: 'screenshots/pont-online-bec-done.png' });
await host.keyboard.press('Space'); await host.waitForFunction(() => app.scene && app.scene.constructor.name !== 'Sandwich', null, { timeout: 15000 }); ok((await sc(host, () => app.progress.artifacts)).includes('a49'), 'a49 sandwich artifact awarded'); await guest.waitForFunction(() => app.scene && app.scene.constructor.name !== 'Sandwich', null, { timeout: 15000 }); ok(true, 'guest advanced with host');
const bad = errs.filter(e => !/audio device/i.test(e)); console.log('ERRORS:', bad.join('\n') || 'none'); await b.close(); process.exit(bad.length ? 1 : 0);
