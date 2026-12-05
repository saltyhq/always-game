// Addition A: boss weapons. Tap-to-shoot from a real touch, three guns + swap chip, damage only on 'any' weak spots
// (respecting each boss's rules), deflect elsewhere, solo partner helps, and online: guest shots hurt the host's boss
// and both phones see each other's shots.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0; const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); return p; };
const startBoss = (pg, id) => pg.evaluate(async (id) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === 'boss' && s[1] === id); if (si >= 0) { app.cur = { ci, si }; app.startStep(ci, si); return [ci, si]; } } return null; }, id);
const p = await mk('solo', { width: 956, height: 440 }); await p.goto(url); await p.waitForTimeout(600);
await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); app.toasts = []; });
await startBoss(p, 'pigeon'); await p.waitForTimeout(3000); await p.evaluate(() => { app.toasts = []; });
ok('boss level has guns', await p.evaluate(() => !!app.scene.guns));
// a real touch on the right half (not a button) fires
const box = await p.evaluate(() => { const c = document.querySelector('canvas').getBoundingClientRect(); return { x: c.x, y: c.y, w: c.width, h: c.height }; });
const before = await p.evaluate(() => app.scene.guns.shots.length);
await p.touchscreen.tap(box.x + box.w * 0.62, box.y + box.h * 0.35); await p.waitForTimeout(120);
ok('a real tap fires a heart', await p.evaluate(() => app.scene.guns.shots.filter(s => s.mine).length) > before);
await p.waitForTimeout(400); await p.screenshot({ path: 'screenshots/guns-pigeon-tip.png' });
// pigeon flying = not vulnerable: shots deflect, no damage
const r0 = await p.evaluate(async () => { const sc = app.scene, B = sc.boss, G = sc.guns; B.st = 'fly'; const hp = B.hp; for (let i = 0; i < 25; i++) { G.cool[0] = 0; const t = G.aimPoint(); G.fire(0, t[0], t[1], true); for (let k = 0; k < 20; k++) G.step(1 / 60); } return { hp0: hp, hp1: B.hp }; });
ok('flying Pigeon King shrugs off shots (stomp rules kept)', r0.hp0 === r0.hp1, JSON.stringify(r0));
// landed = open weak spot: hearts chip it down (3 hearts ~ 1 hit)
const r1 = await p.evaluate(() => { const sc = app.scene, B = sc.boss, G = sc.guns; B.st = 'land'; B.t = 0; B.y = B.floor; B.inv = 0; G.aiT = 99; const hp = B.hp; let n = 0;
  for (let i = 0; i < 3; i++) { G.cool[0] = 0; const t = G.aimPoint(); G.fire(0, t[0], t[1], true); n++; for (let k = 0; k < 70; k++) { G.step(1 / 60); B.t = 0; } } return { hp0: hp, hp1: B.hp, n }; });
ok('3 hearts on the open weak spot = 1 boss hit', r1.hp1 === r1.hp0 - 1, JSON.stringify(r1));
// swap chip cycles HEARTS > BUBBLES > SEEDS and is remembered per hero
const sw = await p.evaluate(() => { const G = app.scene.guns, cb = G.chipBox; const seq = []; for (let i = 0; i < 3; i++) { app.Input.aims.push({ x: cb[0] + 5, y: cb[1] + 5 }); G.step(1 / 60); seq.push(G.gun[0]); } return { seq, saved: app.progress.guns && app.progress.guns.james }; });
ok('chip tap swaps guns and does not fire', sw.seq.join(',') === 'bubble,seed,heart' && sw.saved === 'heart', JSON.stringify(sw));
const types = await p.evaluate(() => { const G = app.scene.guns, out = {}; for (const id of ['heart', 'bubble', 'seed']) { G.gun[0] = id; G.shots = []; G.cool[0] = 0; G.fire(0, 600, 100, true); out[id] = G.shots.length; } G.gun[0] = 'seed'; G.shots = []; return out; });
ok('bubbles fire a 3-spread, hearts and seeds one', types.heart === 1 && types.bubble === 3 && types.seed === 1, JSON.stringify(types));
// Weight boss: crystal is stomp-only -> shots deflect with a hint
const startW = await startBoss(p, 'weight'); await p.waitForTimeout(3000);
const rw = await p.evaluate(() => { const sc = app.scene, B = sc.boss, G = sc.guns; if (!B) return null; B.st = B.firstState || 'idle'; const hp = B.hp; for (let i = 0; i < 12; i++) { G.cool[0] = 0; const w = B.weakpoints()[0]; G.fire(0, w[0] + w[2] / 2, w[1] + w[3] / 2, true); for (let k = 0; k < 30; k++) G.step(1 / 60); } return { hp0: hp, hp1: B.hp, tip: G.deflTip }; });
ok('stomp-only weak spot deflects shots + hints', !startW || (rw && rw.hp0 === rw.hp1 && rw.tip === 'stomp'), JSON.stringify(rw));
// solo partner helps when a spot is open
await startBoss(p, 'pigeon'); await p.waitForTimeout(3000);
const ai = await p.evaluate(() => { const sc = app.scene, B = sc.boss, G = sc.guns; B.st = 'land'; B.y = B.floor; let n = 0; for (let k = 0; k < 200; k++) { G.step(1 / 60); B.t = 0; n = Math.max(n, G.shots.filter(s => s.slot === 1).length); } return n; });
ok('solo: partner fires the odd friendly shot', ai > 0, String(ai));
// visual: a volley mid-air
await p.evaluate(() => { const sc = app.scene, B = sc.boss, G = sc.guns; B.st = 'land'; B.y = B.floor; G.gun[0] = 'heart'; G.gun[1] = 'bubble'; for (let i = 0; i < 4; i++) { G.cool[0] = G.cool[1] = 0; const t = G.aimPoint(); G.fire(0, t[0], t[1] - i * 6, true); G.fire(1, t[0], t[1], true); for (let k = 0; k < 4; k++) G.step(1 / 60); } });
await p.waitForTimeout(30); await p.screenshot({ path: 'screenshots/guns-volley.png' });
// online
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 852, height: 393 });
await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer);
await startBoss(host, 'pigeon'); await guest.waitForFunction(() => app.scene && app.scene.guns, null, { timeout: 10000 }); await host.waitForTimeout(3200);
await host.evaluate(() => { const B = app.scene.boss; B.land = true; B.st = 'land'; B.t = -30; B.y = B.floor; B.inv = 0; }); await guest.waitForTimeout(600);
const hp0 = await host.evaluate(() => app.scene.boss.hp);
await guest.evaluate(async () => { const G = app.scene.guns; G.gun[1] = 'seed'; for (let i = 0; i < 3; i++) { G.cool[1] = 0; const t = G.aimPoint(); if (t) G.fire(1, t[0], t[1], true); await new Promise(r => setTimeout(r, 450)); } });
await host.waitForTimeout(600);
const hp1 = await host.evaluate(() => app.scene.boss.hp);
const seen = await host.evaluate(() => app.scene.guns.gun[1]);
ok('guest seeds hurt the host boss (synced)', hp1 < hp0, hp0 + ' -> ' + hp1);
ok('host mirrors the guest gun choice', seen === 'seed', seen);
await host.evaluate(() => { const G = app.scene.guns; G.cool[0] = 0; G.fire(0, 600, 60, true); }); await guest.waitForTimeout(150);
ok('guest sees the host shots', await guest.evaluate(() => app.scene.guns.shots.some(s => s.slot === 0 && !s.mine)));
ok('no page errors', !errs.length, errs.join(' | '));
console.log(fails ? 'SOME FAIL' : 'ALL PASS'); await b.close();
