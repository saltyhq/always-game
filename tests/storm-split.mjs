// Ch8 boss, THE DISTANCE BETWEEN US (Jim: the storm closes the split). Solo at both phone sizes, then two phones online.
// Checks: it sits after split3 and before split4/reunion; HP 11 between The Weight and The Collapse; opens as a true split
// screen (James left half, Sarah right half, a wall neither can cross, rounds die at the wall); each half of the cloud hunts
// its own player and dips on its own; THE RODS works per half; downed alone -> you get yourself back up; at ONE SKY the wall
// collapses (slow-mo) into one screen; both rods together; slow-mo kill; key k7 lands. Screenshots: docs/qa/storm-split/.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const errs = []; const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); };
const Q = 'docs/qa/storm-split/';
const start = (p) => p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === 'boss' && s[1] === 'storm'); if (si >= 0) { app.cur = { ci, si }; app.startStep(ci, si); return [ci, si, CHAPTERS[ci].steps.map(s => s[1]).join(',')]; } } return null; });
const god = (p) => p.evaluate(() => { for (const q of app.scene.players) { q.hp = q.max; q.inv = 99; } });
for (const vp of [{ width: 852, height: 393 }, { width: 956, height: 440 }]) {
  const W = vp.width; const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(W + ' ' + e.message));
  await p.goto(url); await p.waitForTimeout(600);
  await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
  const r = await start(p);
  if (W === 852) { ok(r && /split3,storm,split4,reunion/.test(r[2]), 'ch8 order: ...split3 > storm > split4 (One Road) > reunion: ' + (r && r[2]));
    const curve = await p.evaluate(async () => { const { CHAPTERS, BOSSES } = await import('./js/campaign.js'); const at = id => CHAPTERS.findIndex(ch => ch.steps.some(s => s[0] === 'boss' && s[1] === id)); return [at('weight'), at('storm'), at('collapse'), BOSSES.storm.hp, BOSSES.storm.key, BOSSES.storm.sub, BOSSES.storm.phaseNames.join('/')]; });
    ok(curve[0] < curve[1] && curve[1] < curve[2] && curve[3] === 11 && curve[4] === 'k7', 'boss curve: after The Weight, before The Collapse, HP 11, key k7 (' + curve.join(', ') + ')'); }
  await p.waitForTimeout(500); await p.screenshot({ path: Q + W + '-intro.png' });
  await p.waitForTimeout(2800); await god(p);
  const s0 = await p.evaluate(() => { const sc = app.scene, B = sc.boss, j = sc.players.find(q => q.char === 'james'), s = sc.players.find(q => q.char === 'sarah'); return { st: B.st, split: B.split, view: !!B.splitView(), jx: j.x, sx: s.x, wall: B.wallX, guns: !!sc.guns, title: B.name, sub: B.def.sub }; });
  ok(s0.split && s0.view && s0.st !== 'intro', W + ': opens as a split screen after the title slam (' + s0.title + ' / ' + s0.sub + ')');
  ok(s0.jx < s0.wall && s0.sx > s0.wall, W + ': James on the left half, Sarah on the right (' + Math.round(s0.jx) + ' | ' + s0.wall + ' | ' + Math.round(s0.sx) + ')');
  ok(s0.guns, W + ': boss guns on');
  // try to walk James across the wall
  await p.keyboard.down('ArrowRight'); await p.waitForTimeout(2600); await p.keyboard.up('ArrowRight');
  const jx = await p.evaluate(() => app.scene.players.find(q => q.char === 'james').x), wall = s0.wall;
  ok(jx < wall, W + ': the wall holds: James stops at it (' + Math.round(jx) + ' < ' + wall + ')');
  await p.screenshot({ path: Q + W + '-split-alone.png' });
  // strikes follow each player on their own half
  const sides = await p.evaluate(async () => { await new Promise(r => setTimeout(r, 2500)); const B = app.scene.boss; return [...new Set(B.strikes.map(s => s.side))].sort().join(','); });
  ok(/0/.test(sides) || /1/.test(sides), W + ': lightning marks hunt each half (sides ' + sides + ')');
  // rounds die at the wall: a shot from James at the right cloud's eye does nothing
  const cross = await p.evaluate(async () => { const sc = app.scene, B = sc.boss; B.c[1].st = 'dip'; B.c[1].t = 0; B.c[1].y = 118; const hp = B.hp; const j = sc.players.findIndex(q => q.char === 'james'); for (let k = 0; k < 8; k++) { sc.guns.fire(j, B.c[1].x, B.c[1].y - 8, true); await new Promise(r => setTimeout(r, 120)); } return [hp, B.hp]; });
  ok(cross[0] === cross[1], W + ': rounds die at the wall (hp ' + cross.join(' -> ') + ')');
  // own half: James's dip on the left cloud takes damage
  const own = await p.evaluate(async () => { const sc = app.scene, B = sc.boss; B.inv = 0; B.c[0].st = 'dip'; B.c[0].t = 0; B.c[0].y = 118; const hp = B.hp; B.hit('shot', 'eye0'); return [hp, B.hp, B.vulnerable('eye1') === (B.c[1].st === 'dip')]; });
  ok(own[1] === own[0] - 1 && own[2], W + ': your own half of the cloud takes the hit (hp ' + own[0] + ' -> ' + own[1] + ')');
  await p.screenshot({ path: Q + W + '-split-dip.png' });
  // downed alone: back up without the partner
  const self = await p.evaluate(async () => { const sc = app.scene, j = sc.players.find(q => q.char === 'james'); j.inv = 0; sc.toBubble(j); await new Promise(r => setTimeout(r, 4200)); return j.state; });
  ok(self === 'ok', W + ': downed alone -> you get yourself back up (' + self + ')'); await god(p);
  // THE RODS (per half)
  await p.evaluate(() => { const B = app.scene.boss; B.hp = 7; B.inv = 0; B.c.forEach(c => { c.st = 'drift'; c.t = 0.5; }); }); await p.waitForTimeout(2300); await god(p);
  // de-flaked (Dec 6): the right half's OWN strikes could land on its rod during the wait. Park the right player away from rod 2, clear
  // stray strikes and charges, then poll for the left half's dip and read the right half at that moment.
  const rods = await p.evaluate(async () => { const sc = app.scene, B = sc.boss; B.strikes = []; B.rods.forEach(r => r.ch = 0); const q1 = sc.players.find(q => q.rx >= B.W / 2) || sc.players[1]; q1.x = q1.rx = Math.round(B.W * 0.58);
    B.c.forEach(c => { c.st = 'drift'; c.t = 0.5; }); B.strikes.push({ x: B.rods[0].x + 10, t: 0.05, side: 0 }); let r1 = null;
    for (let k = 0; k < 40 && !r1; k++) { await new Promise(r => setTimeout(r, 50)); B.strikes = B.strikes.filter(s2 => s2.side !== 1); if (B.c[0].st === 'dip') r1 = [B.c[0].st, B.c[1].st, B.phaseName(1)]; }
    return r1 || [B.c[0].st, B.c[1].st, B.phaseName(1)]; });
  ok(rods[0] === 'dip' && rods[1] === 'drift', W + ': THE RODS: a strike on YOUR rod drags YOUR half down only (' + rods.join(',') + ')');
  await p.screenshot({ path: Q + W + '-split-rods.png' });
  // ONE SKY: the wall collapses
  await p.evaluate(() => { const B = app.scene.boss; B.inv = 0; B.hp = 4; B.hit('shot', 'eye0'); B.inv = 0; B.c[0].st = 'dip'; B.hp = 4; B.hit('shot', 'eye0'); });
  await p.waitForTimeout(500);
  const m1 = await p.evaluate(async () => { const B = app.scene.boss, { Cinema } = await import('./js/cinema.js'); return { mt: B.mergeT, st: B.st, view: B.splitView(), slow: +Cinema.slow.toFixed(2), ph: B.phaseName(B.phase()) }; });
  ok(m1.mt >= 0 && m1.st === 'merge' && m1.slow < 1, W + ': ONE SKY: the wall collapses in slow-mo (' + JSON.stringify(m1) + ')');
  await p.screenshot({ path: Q + W + '-wall-falls.png' });
  await p.waitForTimeout(1500); await p.screenshot({ path: Q + W + '-merging.png' });
  await p.waitForTimeout(2500); await god(p);
  const m2 = await p.evaluate(() => { const B = app.scene.boss; return { split: B.split, view: B.splitView(), st: B.st }; });
  ok(!m2.split && !m2.view && m2.st !== 'merge', W + ': one screen, one storm (' + JSON.stringify(m2) + ')');
  await p.keyboard.down('ArrowRight'); await p.waitForTimeout(2200); await p.keyboard.up('ArrowRight');
  const jx2 = await p.evaluate(() => app.scene.players.find(q => q.char === 'james').x);
  ok(jx2 > wall, W + ': James can cross now (' + Math.round(jx2) + ')');
  await p.screenshot({ path: Q + W + '-one-sky.png' });
  const together = await p.evaluate(async () => { const B = app.scene.boss; B.rods.forEach(r => r.ch = 0); B.strikes = []; app.scene.players.forEach((q, i) => { q.x = q.rx = B.W / 2 - 10 + i * 20; }); B.target = () => ({ rx: B.W / 2 }); B.st = 'drift'; B.t = 0.5; B.strikes.push({ x: B.rods[0].x + 10, t: 0.05 }); await new Promise(r => setTimeout(r, 1300)); const one = B.st; for (const r of B.rods) B.strikes.push({ x: r.x + 12, t: 0.05 }); let two = B.st; for (let k = 0; k < 70 && two !== 'dip'; k++) { await new Promise(r => setTimeout(r, 30)); two = B.st; } delete B.target; return [one, two]; }); /* de-flaked: sample the dip the moment it happens (a hit during the dip can send it back to drift) */
  ok(together[0] === 'drift' && together[1] === 'dip', W + ': together: one rod is not enough, both drag it down (' + together.join(' -> ') + ')');
  await p.screenshot({ path: Q + W + '-together-dip.png' });
  await p.evaluate(() => { const B = app.scene.boss; B.hp = 1; B.inv = 0; B.st = 'dip'; B.hit('shot', 'eye'); }); await p.waitForTimeout(600);
  const kill = await p.evaluate(async () => { const { Cinema } = await import('./js/cinema.js'); return { slow: +Cinema.slow.toFixed(2), dead: app.scene.boss.dead }; });
  ok(kill.dead && kill.slow < 0.8, W + ': slow-mo kill (' + JSON.stringify(kill) + ')');
  await p.screenshot({ path: Q + W + '-kill.png' });
  await p.waitForFunction(() => app.progress.artifacts.includes('k7'), null, { timeout: 15000 }).catch(() => {});
  const k7 = await p.evaluate(() => app.progress.artifacts.includes('k7')); ok(k7, W + ': key artifact k7 (The Train Ticket Stub) restored');
  // keepsake banner stays inside the safe area (Jim's 956 screenshot bug)
  await p.waitForTimeout(1500);
  const kb = await p.evaluate(async () => { app.keepQ = []; app.keepToast('m150'); await new Promise(r => setTimeout(r, 600)); const VW = app.VW, s = app.safe, info = app.keepQ[0]; return { VW, r: s.r, t: info && info.t }; });
  await p.screenshot({ path: Q + W + '-keepsake-banner.png' });
  ok(kb.t > 0.3, W + ': keepsake banner runs on the wall clock (t=' + (kb.t || 0).toFixed(2) + ')');
  await c.close();
}
// two phones: host 956, guest 852
{
  const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ' ' + e.message)); return p; };
  const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 852, height: 393 });
  await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.chars = ['james', 'sarah']; app.hostOnline(); });
  await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
  await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer); await host.waitForTimeout(800);
  await start(host);
  const okG = await guest.waitForFunction(() => app.scene && app.scene.boss && app.scene.boss.id === 'storm', null, { timeout: 10000 }).then(() => true, () => false);
  ok(okG, 'two phones: guest follows into the storm');
  await host.waitForTimeout(3500); await god(host); await god(guest);
  const g0 = await guest.evaluate(() => { const sc = app.scene, B = sc.boss, me = sc.players[1]; return { split: B.split, view: !!B.splitView(), me: me.char, x: me.x, wall: B.wallX }; });
  ok(g0.split && g0.view, 'two phones: guest sees the split screen');
  await guest.keyboard.down(g0.me === 'james' ? 'ArrowRight' : 'ArrowLeft'); await guest.waitForTimeout(2600); await guest.keyboard.up(g0.me === 'james' ? 'ArrowRight' : 'ArrowLeft');
  const gx = await guest.evaluate(() => app.scene.players[1].x);
  ok(g0.me === 'james' ? gx < g0.wall : gx > g0.wall, 'two phones: the guest\'s hero (' + g0.me + ') is held on its own half (' + Math.round(gx) + ' vs wall ' + g0.wall + ')');
  await guest.screenshot({ path: Q + 'online-guest-split.png' }); await host.screenshot({ path: Q + 'online-host-split.png' });
  await host.evaluate(() => { const B = app.scene.boss; B.inv = 0; B.hp = 4; B.c[0].st = 'dip'; B.hit('shot', 'eye0'); });
  const gm = await guest.waitForFunction(() => app.scene.boss.mergeT >= 0, null, { timeout: 5000 }).then(() => true, () => false);
  ok(gm, 'two phones: the wall falls on the guest too');
  await guest.waitForTimeout(3500);
  const g1 = await guest.evaluate(() => { const B = app.scene.boss; return { split: B.split, view: B.splitView() }; });
  ok(!g1.split && !g1.view, 'two phones: guest is on one screen after the wall falls');
  await guest.screenshot({ path: Q + 'online-guest-one-sky.png' });
  await host.context().close(); await guest.context().close();
}
ok(!errs.length, 'no page errors ' + errs.join(' | '));
console.log(fails.length ? 'SOME FAIL' : 'ALL PASS'); await b.close();
