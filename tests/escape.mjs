// 7-1 "Over My Head", THE CHASE (Jim t172u): a perfect run or nothing. Beat-synced obstacles, the collapse closing in,
// instant restarts (song snaps back in sync), no checkpoints; the test pilot clears it with perfect inputs and with
// +-60 ms human jitter; hold-to-skip finishes the level without the bonus keepsake; two phones restart together.
import { webkit } from 'playwright';
const url = 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0; const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); return p; };
const expose = (pg) => pg.evaluate(async () => { window.AU = (await import('./js/audio.js')).Audio; window.CH = (await import('./js/chunks.js')).CHASE; });
const start = (pg) => pg.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); const ci = 6, si = CHAPTERS[6].steps.findIndex(s => s[1] === '4-1'); app.cur = { ci, si }; app.startStep(ci, si); return si; });
const SHOT = 'docs/qa/over-my-head/';
// run the sim (fast) until a condition, return a summary; the pilot drives both heroes
const sim = (pg, secs, opts = {}) => pg.evaluate(({ secs, opts }) => { const sc = app.scene, e = sc.esc; e.bot = true;
  if (opts.jitter) { e.jit = (p) => { if (p.onGround && p._air) p._jv = (Math.random() - 0.5) * 2 * opts.jitter; p._air = !p.onGround; return p._jv || 0; }; } else e.jit = null;
  const a0 = e.attempt; let minGap = 1e9, fails = []; const n = Math.round(secs * 60);
  for (let i = 0; i < n; i++) { sc.update(1 / 60); if (e.attempt !== a0 + fails.length) fails.push({ msg: e.failMsg, rt: +(e.rt).toFixed(2), bar: Math.floor((sc.lt - (e.t0 - 0)) / CH.BAR) }); if (e.state === 'run') minGap = Math.min(minGap, Math.min(...sc.players.map(p => p.x)) - e.wallX); if (e.state === 'safe' || (opts.stopRt && e.rt >= opts.stopRt) || (opts.stopOnFail && fails.length)) break; }
  return { state: e.state, rt: +e.rt.toFixed(2), attempts: e.attempt - a0, fails: fails.slice(0, 6), minGap: Math.round(minGap), xs: sc.players.map(p => Math.round(p.x)), ledge: e.ledgeX }; }, { secs, opts });
for (const vp of [{ width: 956, height: 440 }, { width: 852, height: 393 }]) {
  const W = vp.width, p = await mk('solo' + W, vp); await p.goto(url); await p.waitForTimeout(600); await expose(p);
  await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); AU.unlock(); });
  const si = await start(p); if (W === 956) ok('7-1 is still chapter 7 step 3 (after the fall + hold)', si === 2);
  await p.waitForFunction(() => app.scene && app.scene.esc, null, { timeout: 8000 });
  await p.waitForFunction(() => AU.songKey === 'overmy' && AU.songState === 'playing', null, { timeout: 20000 }).catch(() => {});
  const lay = await p.evaluate(() => { const sc = app.scene, e = sc.esc; return { seq: sc.L.seq.join(), cps: sc.L.checkpoints.length, hard: e.hard, state: e.state, keeps: sc.L.keeps.map(k => k.id).join(), art: sc.L.artifacts.map(a => a.id).join(), bars: CH.BARS, bpm: CH.BPM, ev: CH.ev.length, song0: +CH.SONG0.toFixed(2), runT: +CH.RUN_T.toFixed(1) }; });
  if (W === 956) {
    ok('one generated chase run, no checkpoints', lay.seq === 'chase_run,esc_ledge' && lay.cps === 0 && lay.hard, JSON.stringify(lay));
    ok('chart: 32 bars at 116 BPM, final breakdown + chorus of the song (from 2:41)', lay.bars === 32 && lay.bpm === 116 && lay.ev > 55 && Math.abs(lay.song0 - 161.43) < 0.05, JSON.stringify(lay));
    ok('keepsakes + artifact still in the level', lay.keeps === 'm139,m140' && lay.art === 'a10', JSON.stringify(lay));
    // every obstacle lands on a beat of the song for a flat-out runner
    const beat = await p.evaluate(() => CH.ev.every(e => { const b = e.t / CH.BEAT; return Math.abs(b - Math.round(b)) < 1e-6 && Math.abs(e.x - (CH.SPAWN + CH.RUN * e.t)) < 0.01; }));
    ok('every obstacle is placed on a beat (flat-out runner meets it on the beat)', beat);
    const dens = await p.evaluate(() => { const c = (b0, b1) => CH.ev.filter(e => e.t >= b0 * CH.BAR && e.t < b1 * CH.BAR && e.k !== 'X').length / (b1 - b0); return { breakdown: +c(0, 4).toFixed(2), build: +c(4, 15).toFixed(2), chorus: +c(15, 31).toFixed(2) }; });
    ok('pace follows the song: breakdown < build <= final chorus', dens.breakdown < dens.build && dens.build <= dens.chorus && dens.chorus >= 2, JSON.stringify(dens));
  }
  // first entry: two bars of song with the heroes set, then GO; song locked to the run clock
  const rd = await p.evaluate(() => { const e = app.scene.esc; return { st: e.state, rt: +e.rt.toFixed(2), el: AU.songElapsed(), pos: e.songPos() }; });
  ok(W + ': ready count-in before the run, song already on the run clock', rd.st === 'ready' && rd.rt < 0 && Math.abs(rd.el - rd.pos) < 0.6, JSON.stringify(rd));
  await p.screenshot({ path: SHOT + W + '-countin.png' });
  // a real failure: stand still -> the collapse catches you; restart is instant and the song snaps back
  if (W === 956) {
    const caught = await p.evaluate(async () => { const sc = app.scene, e = sc.esc; e.bot = false; const { Input } = await import('./js/input.js'); const orig = Input.pad; Input.pad = () => ({ r: false, l: false, u: false, d: false, j: false, jp: false, a: false, ap: false });
      const a0 = e.attempt; let n = 0; while (e.attempt === a0 && n < 60 * 12) { sc.update(1 / 60); n++; } Input.pad = orig; const me = sc.players[sc.ctrl]; return { secs: +(n / 60).toFixed(2), attempt: e.attempt, msg: e.failMsg, rt: +e.rt.toFixed(2), x: Math.round(me.x), sx: e.spawn[me.slot].x, hp: me.hp, st: e.state }; });
    ok('standing still: the collapse catches you and the run restarts', caught.attempt === 2 && /CAUGHT/.test(caught.msg) && caught.x === caught.sx && caught.st === 'run', JSON.stringify(caught));
    await p.waitForTimeout(80); await p.screenshot({ path: SHOT + W + '-again.png' });
    await p.waitForTimeout(700);
    const snap = await p.evaluate(() => { const e = app.scene.esc; return { el: +AU.songElapsed().toFixed(2), pos: +e.songPos().toFixed(2), song0: +CH.SONG0.toFixed(2) }; });
    ok('restart: the song snaps back to the run\'s first bar, in sync (< 1 s, no menu)', Math.abs(snap.el - snap.pos) < 0.35 && snap.pos - snap.song0 < 1.5, JSON.stringify(snap));
    // a hit (rubble) restarts; no hearts lost
    const hit = await p.evaluate(() => { const sc = app.scene, e = sc.esc, me = sc.players[sc.ctrl]; const a0 = e.attempt; me.inv = 0; sc.hurt(me, 1, -1); return { restarted: e.attempt === a0 + 1, hp: me.hp, max: me.max, st: me.state, msg: e.failMsg }; });
    ok('any hit restarts the run (no hearts, no bubble)', hit.restarted && hit.hp === hit.max && hit.st === 'ok', JSON.stringify(hit));
    const fall = await p.evaluate(() => { const sc = app.scene, e = sc.esc, me = sc.players[sc.ctrl]; const a0 = e.attempt; sc.fallOut(me); return { restarted: e.attempt === a0 + 1, msg: e.failMsg, x: Math.round(me.x) }; });
    ok('a fall restarts the run', fall.restarted && /FELL/.test(fall.msg), JSON.stringify(fall));
    const roll = await p.evaluate(() => { const sc = app.scene, e = sc.esc, me = sc.players[sc.ctrl]; const r = e.rolls[0]; sc.lt = e.t0 + r.t; const x = e.rollX(r), gd = e.groundAt(x); me.x = x; me.y = gd.y; me.vy = 0; const a0 = e.attempt; e.step(1 / 60); return { restarted: e.attempt === a0 + 1, msg: e.failMsg }; });
    ok('rolling rubble restarts the run', roll.restarted && /RUBBLE/.test(roll.msg), JSON.stringify(roll));
  }
  // perfect inputs: the pilot clears it in one take
  await p.evaluate(() => { const e = app.scene.esc; e.restart(); });
  const mid = await sim(p, 30, { stopRt: 24 }); await p.waitForTimeout(60); await p.screenshot({ path: SHOT + W + '-run.png' });
  const mid2 = await sim(p, 30, { stopRt: 47 }); await p.waitForTimeout(60); await p.screenshot({ path: SHOT + W + '-chorus.png' });
  const fin = await sim(p, 40);
  ok(W + ': perfect inputs clear the whole run in one take', fin.state === 'safe' && !mid.attempts && !mid2.attempts && !fin.attempts, JSON.stringify({ mid, mid2, fin }));
  ok(W + ': the collapse stays close (pressure): a perfect runner\'s lead stays 40-170 px the whole way', [mid, mid2, fin].every(r => r.minGap > 40 && r.minGap < 170), JSON.stringify([mid.minGap, mid2.minGap, fin.minGap]));
  await p.waitForTimeout(1500); await p.screenshot({ path: SHOT + W + '-clear.png' });
  const bonus = await p.evaluate(() => app.progress.artifacts.includes('m446'));
  ok(W + ': a real clear awards the One Take keepsake', bonus);
  if (W === 956) {
    // human margin: +-60 ms of random timing error on every jump, 10 runs
    let clears = 0; const why = {};
    for (let k = 0; k < 10; k++) { await p.evaluate(() => { const e = app.scene.esc; e.state = 'run'; e.restart(); }); const r = await sim(p, 75, { jitter: 0.06, stopOnFail: true }); if (r.state === 'safe') clears++; else for (const f of r.fails) why[f.msg + '@' + Math.floor(f.rt)] = 1; }
    ok('human margin: +-60 ms timing error on every jump still clears (>= 9/10)', clears >= 9, clears + '/10 ' + JSON.stringify(why));
    let c2 = 0; for (let k = 0; k < 6; k++) { await p.evaluate(() => { const e = app.scene.esc; e.state = 'run'; e.restart(); }); const r = await sim(p, 75, { jitter: 0.16, stopOnFail: true }); if (r.state === 'safe') c2++; }
    ok('but it is hard: +-160 ms sloppiness fails most runs', c2 <= 2, c2 + '/6');
    // hold to skip: level done + artifact, no bonus keepsake
    await p.evaluate(() => { localStorage.clear(); app.loadProgress(); }); await start(p); await p.waitForFunction(() => app.scene && app.scene.esc);
    await p.waitForTimeout(400);
    const sk = await p.evaluate(async () => { const { SkipHold } = await import('./js/skiphold.js'); const r = SkipHold.rect(app); const el = SkipHold.eligible(app); return { el, r, vw: app.VW, vh: app.VH, b: app.safe.b, id: SkipHold.id(app.scene), len: SkipHold.maxLen(app.scene) }; });
    ok('hold-to-skip is offered on the chase (left, over the wave: never hides what is coming)', sk.el && sk.id === 'escape' && sk.len > 30 && sk.r.x < sk.vw * 0.15 && sk.r.y > 40 && sk.r.y + sk.r.h < sk.vh * 0.6, JSON.stringify(sk));
    await p.waitForTimeout(3600); await p.screenshot({ path: SHOT + W + '-skip.png' });
    const done = await p.evaluate(async () => { app.progress.artifacts = app.progress.artifacts.filter(a => a !== 'm446' && a !== 'a10'); const { SkipHold } = await import('./js/skiphold.js'); SkipHold.skip(app); await new Promise(r => setTimeout(r, 400)); const P = app.progress; return { a10: P.artifacts.includes('a10'), bonus: P.artifacts.includes('m446'), scene: app.desc && app.desc.s }; });
    ok('skip: level completes with its artifact, but NO One Take keepsake', done.a10 && !done.bonus, JSON.stringify(done));
  }
}
// two phones: the same chart, and a failure on EITHER phone restarts both
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 852, height: 393 });
await host.goto(url); await host.waitForTimeout(500); await expose(host); await host.evaluate(() => { localStorage.clear(); AU.unlock(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await guest.waitForTimeout(500); await expose(guest); await guest.evaluate(() => AU.unlock()); await host.waitForFunction(() => app.Net.peer);
await start(host); await guest.waitForFunction(() => app.scene && app.scene.esc, null, { timeout: 10000 });
await host.waitForFunction(() => app.scene.esc.state === 'run', null, { timeout: 12000 }); await host.waitForTimeout(1500);
const sync = await Promise.all([host, guest].map(pg => pg.evaluate(() => ({ rt: +app.scene.esc.rt.toFixed(2), w: Math.round(app.scene.esc.wallX), a: app.scene.esc.attempt }))));
ok('online: both phones on the same run clock and wave', Math.abs(sync[0].rt - sync[1].rt) < 0.4 && Math.abs(sync[0].w - sync[1].w) < 40, JSON.stringify(sync));
await guest.evaluate(() => { const sc = app.scene; sc.fallOut(sc.players[1]); });
await host.waitForTimeout(500);
const r1 = await Promise.all([host, guest].map(pg => pg.evaluate(() => ({ rt: +app.scene.esc.rt.toFixed(2), a: app.scene.esc.attempt, msg: app.scene.esc.failMsg, x: Math.round(app.scene.players[app.Net.isHost ? 0 : 1].x) }))));
ok('online: the guest falls -> BOTH phones restart at once, same attempt, same clock', r1[0].a === sync[0].a + 1 && r1[1].a === r1[0].a && r1[0].rt < 1.2 && Math.abs(r1[0].rt - r1[1].rt) < 0.4 && r1[0].x < 80 && /SARAH/.test(r1[0].msg), JSON.stringify(r1));
await guest.waitForTimeout(150); await guest.screenshot({ path: SHOT + 'online-guest-again.png' });
await host.evaluate(() => { const sc = app.scene; sc.players[0].inv = 0; sc.hurt(sc.players[0], 1, -1); }); await host.waitForTimeout(500);
const r2 = await Promise.all([host, guest].map(pg => pg.evaluate(() => ({ a: app.scene.esc.attempt, rt: +app.scene.esc.rt.toFixed(2), x: Math.round(app.scene.players[app.Net.isHost ? 0 : 1].x) }))));
ok('online: the host is hit -> both restart', r2[0].a === r1[0].a + 1 && r2[1].a === r2[0].a && r2[1].x < 80, JSON.stringify(r2));
const songs = await Promise.all([host, guest].map(pg => pg.evaluate(() => ({ k: AU.songKey, d: +Math.abs(AU.songElapsed() - app.scene.esc.songPos()).toFixed(2) }))));
ok('online: the song is in sync with the run on both phones after restarts', songs.every(s => s.k === 'overmy' && s.d < 0.5), JSON.stringify(songs));
await host.screenshot({ path: SHOT + 'online-host-run.png' });
ok('no page errors', !errs.length, errs.join(' | '));
console.log(fails ? 'SOME FAIL' : 'ALL PASS'); await b.close();
