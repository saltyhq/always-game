// Addition A v2 (Jim: "real guns that shoot somewhat realistically"): AK-47 / pistol / paintball, boss fights only.
// Covers tap + hold fire, full auto cadence, mags, recoil climb, pistol accuracy, paintball drop + lasting splats, brass,
// double-tap reload vs single-tap swap, auto-reload + one-time hint, per-gun reload timing, the weak-spot rules,
// solo partner bursts, David gun-free, the credited SFX files, and online sync (guest rounds hurt the host's boss,
// both phones see each other's rounds and reloads).
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0; const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); return p; };
const startBoss = (pg, id) => pg.evaluate(async (id) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === 'boss' && s[1] === id); if (si >= 0) { app.cur = { ci, si }; app.startStep(ci, si); return [ci, si]; } } return null; }, id);
const p = await mk('solo', { width: 956, height: 440 }); await p.goto(url); await p.waitForTimeout(600);
await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); app.toasts = []; });
await startBoss(p, 'pigeon'); await p.waitForTimeout(3000); await p.evaluate(() => { app.toasts = []; app.scene.titleT = 0; });
ok('boss level has guns; James AK-47, Sarah pistol by default', await p.evaluate(() => { const G = app.scene.guns; return !!G && G.gun[0] === 'ak' && G.gun[1] === 'pistol' && G.ammo[0] === 30 && G.ammo[1] === 12; }));
const box = await p.evaluate(() => { const c = document.querySelector('canvas').getBoundingClientRect(); return { x: c.x, y: c.y, w: c.width, h: c.height }; });
const before = await p.evaluate(() => app.scene.guns.shots.length);
await p.touchscreen.tap(box.x + box.w * 0.62, box.y + box.h * 0.35); await p.waitForTimeout(120);
ok('a real tap fires a round and spends ammo', await p.evaluate(() => app.scene.guns.shots.filter(s => s.mine).length) > before && await p.evaluate(() => app.scene.guns.ammo[0]) === 29);
await p.waitForTimeout(300); await p.screenshot({ path: 'screenshots/guns-pigeon-tip.png' });
// hold = full auto ~10 rds/s on the AK
const hold = await p.evaluate(() => { const G = app.scene.guns, I = app.Input; G.aiT = 99; G.ammo[0] = 30; G.cool[0] = 0; G.shots = []; let n0 = G.ammo[0]; I.pointers.set(991, { x: 700, y: 120, sx: 700, sy: 120, t0: performance.now() - 500, role: 'ui' }); for (let k = 0; k < 60; k++) G.step(1 / 60); I.pointers.delete(991); return n0 - G.ammo[0]; });
ok('holding the AK fires full auto at ~10 rds/s', hold >= 9 && hold <= 11, String(hold));
// recoil: rounds climb while the trigger is held, then settle
const rc = await p.evaluate(() => { const G = app.scene.guns, sc = app.scene, q = sc.players[0]; G.gun[0] = 'ak'; G.ammo[0] = 30; G.kick[0] = 0; G.bloom[0] = 0; G.rel[0] = 0; const ang = []; for (let i = 0; i < 12; i++) { G.shots = []; G.fire(0, q.rx + 300, q.ry - 11, true); const s = G.shots[0]; ang.push(Math.atan2(s.vy, s.vx)); } const k1 = G.kick[0]; G.cool[0] = 0; for (let k = 0; k < 90; k++) G.step(1 / 60); return { first: ang.slice(0, 3).reduce((a, b) => a + b) / 3, last: ang.slice(-3).reduce((a, b) => a + b) / 3, k1, k2: G.kick[0] }; });
ok('AK recoil climbs the muzzle and recovers', rc.last < rc.first - 0.08 && rc.k2 < rc.k1, JSON.stringify(rc));
// mag + auto reload + one-time hint
const mag = await p.evaluate(() => { const G = app.scene.guns, q = app.scene.players[0]; G.gun[0] = 'ak'; G.ammo[0] = 30; G.rel[0] = 0; app.progress.stats.reloadTip = 0; let n = 0; for (let i = 0; i < 40; i++) if (G.fire(0, q.rx + 300, q.ry - 30, true)) n++; const r = { fired: n, rel: G.rel[0] > 0, tip: G.reloadTip > 0, saved: app.progress.stats.reloadTip }; for (let k = 0; k < 100; k++) G.step(1 / 60); r.full = G.ammo[0]; G.reloadTip = 0; for (let i = 0; i < 30; i++) G.fire(0, q.rx + 300, q.ry - 30, true); r.tip2 = G.reloadTip > 0; for (let k = 0; k < 100; k++) G.step(1 / 60); return r; });
ok('30-round mag, empty auto-reloads, hint shows once', mag.fired === 30 && mag.rel && mag.tip && mag.saved === 1 && mag.full === 30 && !mag.tip2, JSON.stringify(mag));
ok('reload timing: pistol fastest, AK slowest', await p.evaluate(async () => { const { GUNS } = await import('./js/weapons.js'); return GUNS.pistol.reload < GUNS.paint.reload && GUNS.paint.reload < GUNS.ak.reload && GUNS.pistol.mag === 12 && GUNS.paint.mag === 20 && GUNS.ak.mag === 30; }));
// pistol: accurate, semi-auto cadence when held
const ps = await p.evaluate(() => { const G = app.scene.guns, I = app.Input, q = app.scene.players[0]; G.setGun(0, 'pistol'); G.cool[0] = 0; let dev = 0; for (let i = 0; i < 10; i++) { G.shots = []; G.kick[0] = 0; G.fire(0, q.rx + 200, q.ry - 11, true); const s = G.shots[0]; const t = (q.rx + 200 - s.x) / s.vx; dev = Math.max(dev, Math.abs(s.y + s.vy * t - (q.ry - 11))); } G.rel[0] = 0; G.ammo[0] = 12; const n0 = G.ammo[0]; I.pointers.set(992, { x: 700, y: 120, sx: 700, sy: 120, t0: performance.now() - 500, role: 'ui' }); for (let k = 0; k < 60; k++) G.step(1 / 60); I.pointers.delete(992); return { dev, held: n0 - G.ammo[0] }; });
ok('pistol is accurate (< 4px at 200px) and semi-auto when held', ps.dev < 4 && ps.held >= 3 && ps.held <= 4, JSON.stringify(ps));
// brass: AK and pistol eject casings, the paintball marker doesn't
const br = await p.evaluate(() => { const G = app.scene.guns, q = app.scene.players[0], out = {}; for (const id of ['ak', 'pistol', 'paint']) { G.setGun(0, id); G.brass = []; G.fire(0, q.rx + 200, q.ry - 30, true); out[id] = G.brass.length; } return out; });
ok('AK + pistol eject brass, paintball does not', br.ak === 1 && br.pistol === 1 && br.paint === 0, JSON.stringify(br));
// paintball: visible ball with drop, splat on the wall/floor that lasts
const pb = await p.evaluate(() => { const G = app.scene.guns, q = app.scene.players[0]; G.setGun(0, 'paint'); G.shots = []; G.splats = []; G.fire(0, q.rx + 120, q.ry + 40, true); const s = G.shots[0]; const vy0 = s.vy; G.step(1 / 60); const drop = s.vy > vy0; for (let k = 0; k < 120 && G.shots.length; k++) G.step(1 / 60); const n = G.splats.length; for (let k = 0; k < 300; k++) G.step(1 / 60); return { drop, n, after5s: G.splats.length }; });
ok('paintballs drop and leave splats that stay a while', pb.drop && pb.n >= 1 && pb.after5s >= 1, JSON.stringify(pb));
// chip: single tap swaps (after the double-tap window), double tap reloads without swapping
const chip = await p.evaluate(() => { const G = app.scene.guns, cb = G.chipBox, I = app.Input; G.setGun(0, 'ak'); G.ammo[0] = 10; const tap = () => I.aims.push({ x: cb[0] + 5, y: cb[1] + 5 }); tap(); G.step(1 / 60); tap(); G.step(1 / 60); const r = { dbl: G.rel[0] > 0, still: G.gun[0], shots: G.shots.filter(s => s.mine && s.life > 0.69).length }; for (let k = 0; k < 120; k++) G.step(1 / 60); r.ammo = G.ammo[0]; tap(); G.step(1 / 60); r.notYet = G.gun[0]; for (let k = 0; k < 25; k++) G.step(1 / 60); r.swapped = G.gun[0]; r.saved = app.progress.guns && app.progress.guns.james; return r; });
ok('double-tap the chip reloads (no swap, no shot)', chip.dbl && chip.still === 'ak' && chip.ammo === 30, JSON.stringify(chip));
ok('single tap swaps after the window and is remembered', chip.notYet === 'ak' && chip.swapped === 'pistol' && chip.saved === 'pistol', JSON.stringify(chip));
// weak-spot rules: flying Pigeon King shrugs off rounds; landed = rounds chip him (pistol: 4 rounds ~ 1 hit)
const r0 = await p.evaluate(() => { const sc = app.scene, B = sc.boss, G = sc.guns; B.st = 'fly'; const hp = B.hp; G.setGun(0, 'ak'); for (let i = 0; i < 25; i++) { G.ammo[0] = 30; G.rel[0] = 0; const t = G.aimPoint(); G.fire(0, t[0], t[1], true); for (let k = 0; k < 6; k++) G.step(1 / 60); } return { hp0: hp, hp1: B.hp }; });
ok('flying Pigeon King shrugs off rounds (stomp rules kept)', r0.hp0 === r0.hp1, JSON.stringify(r0));
const r1 = await p.evaluate(() => { const sc = app.scene, B = sc.boss, G = sc.guns; B.st = 'land'; B.t = 0; B.y = B.floor; B.inv = 0; G.aiT = 99; G.chip[0] = 0; G.setGun(0, 'pistol'); const hp = B.hp; let hits = 0;
  for (let i = 0; i < 4; i++) { G.ammo[0] = 12; G.rel[0] = 0; G.kick[0] = 0; const t = G.aimPoint(); G.fire(0, t[0], t[1], true); for (let k = 0; k < 50; k++) { G.step(1 / 60); B.t = 0; } } return { hp0: hp, hp1: B.hp }; });
ok('4 pistol rounds on the open weak spot = 1 boss hit', r1.hp1 === r1.hp0 - 1, JSON.stringify(r1));
// visual: AK burst mid-air with tracers, brass and flash
await p.evaluate(() => { const sc = app.scene, B = sc.boss, G = sc.guns; B.st = 'land'; B.y = B.floor; G.setGun(0, 'ak'); G.setGun(1, 'paint'); for (let i = 0; i < 6; i++) { const t = G.aimPoint(); G.fire(0, t[0], t[1] - 4, true); if (i % 2) G.fire(1, t[0], t[1], true); for (let k = 0; k < 6; k++) G.step(1 / 60); } });
await p.waitForTimeout(20); await p.screenshot({ path: 'screenshots/guns-volley.png' });
// Weight boss: crystal is stomp-only -> rounds deflect with a hint
const startW = await startBoss(p, 'weight'); await p.waitForTimeout(3000);
const rw = await p.evaluate(() => { const sc = app.scene, B = sc.boss, G = sc.guns; if (!B) return null; B.st = B.firstState || 'idle'; const hp = B.hp; for (let i = 0; i < 12; i++) { G.ammo[0] = 30; G.rel[0] = 0; const w = B.weakpoints()[0]; G.fire(0, w[0] + w[2] / 2, w[1] + w[3] / 2, true); for (let k = 0; k < 30; k++) G.step(1 / 60); } return { hp0: hp, hp1: B.hp, tip: G.deflTip }; });
ok('stomp-only weak spot deflects rounds + hints', !startW || (rw && rw.hp0 === rw.hp1 && rw.tip === 'stomp'), JSON.stringify(rw));
// solo partner backs you up in short bursts when a spot is open
await startBoss(p, 'pigeon'); await p.waitForTimeout(3000);
const ai = await p.evaluate(() => { const sc = app.scene, B = sc.boss, G = sc.guns; B.st = 'land'; B.y = B.floor; let n = 0; for (let k = 0; k < 200; k++) { G.step(1 / 60); B.t = 0; n = Math.max(n, G.shots.filter(s => s.slot === 1).length); } return n; });
ok('solo: partner fires backup rounds', ai > 0, String(ai));
// David stays gun-free
await startBoss(p, 'david'); await p.waitForTimeout(1500);
ok('David fight has no guns', await p.evaluate(() => app.scene.boss && app.scene.boss.id === 'david' && !app.scene.guns));
// the credited SFX are real files
const sf = await p.evaluate(async () => { const out = []; for (const f of ['gun_ak1', 'gun_ak2', 'gun_ak_tail', 'gun_pistol1', 'gun_pistol2', 'gun_paint', 'gun_casing', 'gun_casing2', 'gun_reload_ak', 'gun_reload_pistol', 'gun_reload_paint']) { const r = await fetch('audio/sfx/' + f + '.wav'); if (!r.ok) out.push(f); } return out; });
ok('gun SFX files all load', !sf.length, sf.join(','));
// online
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 852, height: 393 });
await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer);
await startBoss(host, 'pigeon'); await guest.waitForFunction(() => app.scene && app.scene.guns, null, { timeout: 10000 }); await host.waitForTimeout(3200);
await host.evaluate(() => { const B = app.scene.boss; B.land = true; B.st = 'land'; B.t = -30; B.y = B.floor; B.inv = 0; }); await guest.waitForTimeout(600);
const hp0 = await host.evaluate(() => app.scene.boss.hp);
await guest.evaluate(async () => { const G = app.scene.guns; G.setGun(1, 'paint'); for (let i = 0; i < 6; i++) { const t = G.aimPoint(); if (t) G.fire(1, t[0], t[1], true); await new Promise(r => setTimeout(r, 250)); } });
await host.waitForTimeout(700);
const hp1 = await host.evaluate(() => app.scene.boss.hp);
const seen = await host.evaluate(() => app.scene.guns.gun[1]);
ok('guest paintballs hurt the host boss (synced)', hp1 < hp0, hp0 + ' -> ' + hp1);
ok('host mirrors the guest gun choice', seen === 'paint', seen);
await guest.evaluate(() => { const G = app.scene.guns; G.ammo[1] = 3; G.reload(1, true); }); await host.waitForTimeout(250);
ok('host sees the guest reload', await host.evaluate(() => app.scene.guns.rel[1] > 0));
await host.evaluate(() => { const G = app.scene.guns; G.fire(0, 600, 60, true); }); await guest.waitForTimeout(150);
ok('guest sees the host rounds', await guest.evaluate(() => app.scene.guns.shots.some(s => s.slot === 0 && !s.mine) || app.scene.guns.brass.length > 0));
ok('no page errors', !errs.length, errs.join(' | '));
console.log(fails ? 'SOME FAIL' : 'ALL PASS'); await b.close();
