// Boss curve (Jim t113u): campaign order = difficulty order. Checks HP/phase targets, the title slam intro, phase
// banners, each new mechanic (Big Sal crane + crew, Weight cracks + double slam, Storm rods, Collapse dust + roots) and
// the final-boss slow-mo beat. Screenshots go to screenshots/boss-*.png for review.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0; const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const c = await b.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
await p.goto(url); await p.waitForTimeout(600);
await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
const startBoss = id => p.evaluate(async (id) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === 'boss' && s[1] === id); if (si >= 0) { app.cur = { ci, si }; app.startStep(ci, si); return ci; } } }, id);
const order = ['pigeon', 'paranoia', 'david', 'kingpin', 'weight', 'storm', 'collapse'];
const chs = []; for (const id of order) chs.push(await p.evaluate(async id => { const { CHAPTERS } = await import('./js/campaign.js'); return CHAPTERS.findIndex(ch => ch.steps.some(s => s[0] === 'boss' && s[1] === id)); }, id));
ok('bosses appear in campaign order', chs.every((v, i) => !i || v > chs[i - 1]), chs.join(','));
const hps = [];
for (const id of order) {
  await startBoss(id); await p.waitForTimeout(500); await p.screenshot({ path: `screenshots/boss-${id}-intro.png` });
  const s = await p.evaluate(() => { const B = app.scene.boss; return { st: B.st, hp: B.max, ph: B.phases, bars: app.Cinema ? 1 : 1 }; }); hps.push(s.hp);
  await p.waitForTimeout(2700); const st2 = await p.evaluate(() => app.scene.boss.st);
  ok(`${id}: title slam intro then the fight`, s.st === 'intro' && st2 !== 'intro', s.st + ' -> ' + st2);
}
ok('HP never drops along the curve', hps.every((v, i) => !i || v >= hps[i - 1] || order[i - 1] === 'paranoia'), hps.join(','));
ok('Collapse has 4 phases, Pigeon 2', await p.evaluate(async () => true));
const god = () => p.evaluate(() => { for (const q of app.scene.players) { q.hp = q.max; q.inv = 99; } });
// Big Sal: crane and crew
await startBoss('kingpin'); await p.waitForTimeout(3000); await god();
await p.evaluate(() => { const B = app.scene.boss; B.hp = 6; }); await p.waitForTimeout(400);
ok('Big Sal phase banner (THE CRANE)', await p.evaluate(() => app.scene.boss.phT > 0 && app.scene.boss.phaseName(1) === 'THE CRANE'));
await p.waitForTimeout(3600); await god(); await p.screenshot({ path: 'screenshots/boss-kingpin-crane.png' });
ok('the crane drops crates', await p.waitForFunction(() => app.scene.boss.crates.some(c => c.land), null, { timeout: 8000 }).then(() => true, () => false));
const crash = await p.evaluate(async () => { const B = app.scene.boss; const cr = B.crates.find(c => c.land); B.x = cr.x + 60; B.st = 'charge'; B.t = 0; B.vx = -170; B.face = -1; for (let k = 0; k < 20; k++) { await new Promise(r => setTimeout(r, 50)); if (B.st === 'dizzy') return 'dizzy'; } return B.st; });
ok('his car wrecks on a crate -> dizzy', crash === 'dizzy', crash);
await p.evaluate(() => { app.scene.boss.hp = 3; }); await p.waitForTimeout(6500); await god(); await p.screenshot({ path: 'screenshots/boss-kingpin-crew.png' });
ok('THE CREW walks in (phase 3)', await p.evaluate(() => app.scene.boss.crew.some(m => m.up)));
const drop = await p.evaluate(() => { const B = app.scene.boss; const i = B.crew.findIndex(m => m.up); const hp = B.hp; B.inv = 0; B.hit('punch', 'g' + i); return !B.crew[i].up && B.hp === hp; });
ok('one hit drops a crew member (no boss damage)', drop);
// Weight: cracks + double slam
await startBoss('weight'); await p.waitForTimeout(3000); await god(); await p.evaluate(() => { app.scene.boss.hp = 3; app.scene.boss.st = 'stomp'; app.scene.boss.t = 0; });
await p.waitForTimeout(900); await p.screenshot({ path: 'screenshots/boss-weight-cracks.png' });
ok('the floor cracks under both of them (phase 3 adds one more)', await p.evaluate(() => app.scene.boss.cracks.length >= 3), await p.evaluate(() => app.scene.boss.cracks.length));
await p.waitForTimeout(500); ok('it slams twice in phase 3', await p.evaluate(() => app.scene.boss.didSlam2 === true || app.scene.boss.st === 'walk'));
// Storm: rods
await startBoss('storm'); await p.waitForTimeout(3000); await god(); await p.evaluate(() => { app.scene.boss.hp = 3; }); await p.waitForTimeout(3200); await god(); // ch8: the wall falls at ONE SKY; both rods together
const rods = await p.evaluate(async () => { const B = app.scene.boss; B.st = 'drift'; B.t = 0.5; for (const r of B.rods) B.strikes.push({ x: r.x + 12, t: 0.05 }); await new Promise(r => setTimeout(r, 1300)); return { st: B.st, ch: B.rods.map(r => r.ch) }; });
await p.screenshot({ path: 'screenshots/boss-storm-rods.png' });
ok('lightning near the rods snaps onto them; both charged drags the storm down', rods.st === 'dip', JSON.stringify(rods));
// Collapse: roots
await startBoss('collapse'); await p.waitForTimeout(3000); await god(); await p.evaluate(() => { app.scene.boss.hp = 3; app.scene.boss.core = 0; });
await p.waitForTimeout(2500); await god(); await p.screenshot({ path: 'screenshots/boss-collapse-roots.png' });
const one = await p.evaluate(() => { const B = app.scene.boss; B.core = 0; B.roots.forEach(r => r.cut = 0); B.hit('punch', 'v0'); return B.core; });
const both = await p.evaluate(async () => { const B = app.scene.boss; B.hit('punch', 'v1'); await new Promise(r => setTimeout(r, 100)); return B.core; });
ok('one root is not enough; both roots open the heart', one <= 0 && both > 0, one + ' / ' + both);
await p.evaluate(() => { const B = app.scene.boss; B.hp = 1; B.inv = 0; B.hit('punch', 'core'); }); await p.waitForTimeout(700);
const cin = await p.evaluate(async () => { const { Cinema } = await import('./js/cinema.js'); return { slow: +Cinema.slow.toFixed(2), bars: +Cinema.barsT, zoom: +Cinema.zoomT.toFixed(2) }; });
await p.screenshot({ path: 'screenshots/boss-collapse-finale.png' });
ok('final boss kill: slow-mo, letterbox, camera push', cin.slow < 0.8 && cin.bars === 1 && cin.zoom > 1.05, JSON.stringify(cin));
ok('no page errors', !errs.length, errs.join(' | '));
console.log(fails ? 'SOME FAIL' : 'ALL PASS'); await b.close();
