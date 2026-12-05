// 7-1 "Over My Head": auto-scroll escape. Shared scroll clock, song tied to it, catch-up rules, rolling checkpoints,
// hand-in-hand speed, adrenaline vault, safe-ledge finale; online: both phones see the same wave and slabs.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0; const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); return p; };
const expose = (pg) => pg.evaluate(async () => { window.AU = (await import('./js/audio.js')).Audio; });
const start = (pg) => pg.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); const ci = 6, si = CHAPTERS[6].steps.findIndex(s => s[1] === '4-1'); app.cur = { ci, si }; app.startStep(ci, si); return si; });
const p = await mk('solo', { width: 956, height: 440 }); await p.goto(url); await p.waitForTimeout(600); await expose(p);
await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); AU.unlock(); });
const si = await start(p); ok('7-1 is the opening level of chapter 7 (right after the fall + hold)', si === 2);
await p.waitForFunction(() => app.scene && app.scene.esc, null, { timeout: 8000 });
await p.waitForFunction(() => AU.songKey === 'overmy' && AU.songState === 'playing', null, { timeout: 20000 }).catch(() => {});
await p.waitForTimeout(2500);
const s1 = await p.evaluate(() => ({ key: AU.songKey, cur: AU.cur, el: AU.songElapsed(), lt: app.scene.lt, dur: Math.round(AU.songDur), name: app.scene.cfg.name }));
ok('"Over My Head" plays over the run (game music out)', s1.key === 'overmy' && s1.cur === 'song:overmy' && s1.dur >= 230, JSON.stringify(s1));
ok('song playhead follows the scroll clock', Math.abs(s1.el - s1.lt) < 0.8, JSON.stringify(s1));
const sd = await p.evaluate(async () => { app.scene.lt += 20; for (let i = 0; i < 70; i++) app.scene.update(1 / 60); await new Promise(r => setTimeout(r, 300)); return { el: AU.songElapsed(), lt: app.scene.lt }; });
ok('a jump in the clock re-seeks the song', Math.abs(sd.el - sd.lt) < 0.8, JSON.stringify(sd));
// pace: wave reaches the ledge at ~3:30 and the run is 2:30-3:30 long
const pace = await p.evaluate(async () => { const { ESC } = await import('./js/escape.js'); const e = app.scene.esc; return { arrive: ESC.ARRIVE, atArrive: Math.round(e.wallAt(ESC.ARRIVE)), endWall: Math.round(e.endWall), w60: Math.round(e.wallAt(60)), slabs: e.slabs.length, vmax: Math.round(Math.max(...Array.from({ length: 200 }, (_, i) => e.wallAt(i + 6.5) - e.wallAt(i + 5.5)))) }; });
ok('wave lands on the ledge at 3:30 with the last chorus', pace.arrive >= 150 && pace.arrive <= 215 && pace.atArrive === pace.endWall, JSON.stringify(pace));
ok('fair pace (wave never faster than ~60% of a hero\'s run)', pace.vmax < 64 && pace.slabs > 15, JSON.stringify(pace));
// rules
const rules = await p.evaluate(() => { const sc = app.scene, e = sc.esc, [a, q] = sc.players; const wx = e.wallX; const g = e.safePoint(150);
  a.x = g.x; a.y = g.y; a.onGround = true; a.state = 'ok'; q.x = g.x + 14; q.y = g.y; q.state = 'ok'; const hand = e.mul(a); q.x = g.x + 140; const apart = e.mul(a);
  // caught by the wave: lands beside the partner, one heart, never sent back
  a.hp = 3; a.inv = 0; a.x = wx + 2; a.y = g.y; e.step(1 / 60); const caught = { x: Math.round(a.x - q.x), hp: a.hp, ahead: a.x > e.wallX + 60 };
  // both down: rolling checkpoint ahead of the wave
  a.state = 'bubble'; q.state = 'bubble'; sc.respawnAll(); const rs = { a: Math.round(a.x - e.wallX), q: Math.round(q.x - e.wallX), st: [a.state, q.state] };
  // front: out ahead on flat ground you move at the wave's pace
  const f = e.groundAt(e.front() + 60); a.x = f.x; a.y = f.y; const atFront = e.gapAhead(a.x) ? null : e.mul(a);
  return { hand, apart, caught, rs, atFront, spd: e.speedNow() }; });
ok('hand in hand = +12% speed', Math.abs(rules.hand - 1.12) < 0.01 && rules.apart === 1, JSON.stringify(rules));
ok('caught by the wave: thrown forward beside your partner, -1 heart', Math.abs(rules.caught.x) <= 16 && rules.caught.hp === 2 && rules.caught.ahead, JSON.stringify(rules.caught));
ok('both down: rolling checkpoint just ahead of the wave', rules.rs.a > 60 && rules.rs.a < 220 && rules.rs.st.join() === 'ok,ok', JSON.stringify(rules.rs));
ok('out in front you move with the scroll', rules.atFront === null || rules.atFront < 0.7, JSON.stringify(rules));
// adrenaline vault: pinned at a boost wall with the wave close
const vault = await p.evaluate(async () => { const sc = app.scene, e = sc.esc, a = sc.players[sc.ctrl]; const { CHUNKS } = await import('./js/chunks.js');
  let ox = 1, bx = -1; for (const k of sc.L.seq) { if (k === 'esc_boost') { bx = (ox + 8) * 16; break; } ox += CHUNKS[k].rows[0].length; }
  // put the wave 60 px behind a hero pressed against the wall
  let t = 6; while (e.wallAt(t) < bx - 70) t += 0.05; sc.lt = t; a.x = bx - 6; a.y = (sc.L.H - 2) * 16; a.vx = 0; a.vy = 0; a.state = 'ok'; a.inv = 2;
  const { Input } = await import('./js/input.js'); const orig = Input.pad; Input.pad = () => ({ r: true, l: false, u: false, d: false, j: false, jp: false, a: false, ap: false });
  let up = 0; for (let i = 0; i < 90; i++) { sc.update(1 / 60); up = Math.min(up, a.vy); } Input.pad = orig; return { up: Math.round(up), top: a.y < (sc.L.H - 6) * 16 || a.x > bx + 8 }; });
ok('adrenaline vault gets you over a boost wall when the wave is close (no soft-lock)', vault.up < -400 && vault.top, JSON.stringify(vault));
await p.screenshot({ path: 'screenshots/escape-run.png' });
// finale: both on the ledge -> safe, letterbox, the exit opens after the moment
const fin = await p.evaluate(async () => { const sc = app.scene, e = sc.esc; sc.lt = 206; e.state = 'run'; const L = e.ledgeX + 60; sc.players.forEach((q, i) => { q.state = 'ok'; q.x = L + i * 14; q.y = e.surf[Math.floor(L / 16)]; q.onGround = true; });
  for (let i = 0; i < 10; i++) sc.update(1 / 60); const st = e.state; await new Promise(r => setTimeout(r, 700)); const { Cinema } = await import('./js/cinema.js'); return { st, bars: Cinema.barsT, exitLocked: e.safeT < 6 }; });
ok('both on the ledge: safe moment (letterbox + slow-mo), exit waits for it', fin.st === 'safe' && fin.bars === 1 && fin.exitLocked, JSON.stringify(fin));
await p.waitForTimeout(1200); await p.screenshot({ path: 'screenshots/escape-ledge.png' });
// leaving the level fades the song
await p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); app.cur = { ci: 6, si: 3 }; app.startStep(6, 3); }); await p.waitForTimeout(3200);
ok('next level: the song fades out', await p.evaluate(() => AU.songKey !== 'overmy'));
// fallback: missing file -> chapter music
await p.evaluate(async () => { const { REAL_SONGS } = await import('./js/audio.js'); REAL_SONGS.overmy._f = REAL_SONGS.overmy.file; REAL_SONGS.overmy.file = 'nope-missing'; });
await start(p); await p.waitForTimeout(2500);
const fb = await p.evaluate(async () => { const { REAL_SONGS } = await import('./js/audio.js'); const r = { st: AU.songState, cur: AU.cur, esc: !!app.scene.esc, wall: app.scene.esc.wallX > -999 }; REAL_SONGS.overmy.file = REAL_SONGS.overmy._f; return r; });
ok('missing song file: the chapter theme plays and the run still works', fb.st === 'fallback' && fb.cur === 'fall' && fb.esc, JSON.stringify(fb));
// online: shared scroll clock
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 852, height: 393 });
await host.goto(url); await host.waitForTimeout(500); await expose(host); await host.evaluate(() => { localStorage.clear(); AU.unlock(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await guest.waitForTimeout(500); await expose(guest); await guest.evaluate(() => AU.unlock()); await host.waitForFunction(() => app.Net.peer);
await start(host); await guest.waitForFunction(() => app.scene && app.scene.esc, null, { timeout: 10000 });
await host.waitForTimeout(9000);
const sync = []; for (let i = 0; i < 4; i++) { const [h, g] = await Promise.all([host, guest].map(pg => pg.evaluate(() => ({ lt: app.scene.lt, w: app.scene.esc.wallX, now: performance.now() })))); sync.push([+(h.lt - g.lt).toFixed(3), Math.round(h.w - g.w)]); await host.waitForTimeout(700); }
ok('online: both phones share the scroll clock (wave within a few px)', sync.every(([dl, dw]) => Math.abs(dw) <= 12), JSON.stringify(sync));
const songs = await Promise.all([host, guest].map(pg => pg.evaluate(() => ({ k: AU.songKey, d: Math.abs(AU.songElapsed() - app.scene.lt) }))));
ok('online: the song plays on both phones, locked to the shared clock', songs.every(s => s.k === 'overmy' && s.d < 0.9), JSON.stringify(songs));
const slab = await Promise.all([host, guest].map(pg => pg.evaluate(() => app.scene.esc.slabs.slice(0, 5).map(s => [s.t.toFixed(2), s.x]).join('|'))));
ok('online: identical falling-slab schedule on both phones', slab[0] === slab[1]);
const fps = await guest.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(Math.round(n / 3)); }; requestAnimationFrame(f); }));
ok('runs smoothly (headless WebKit rAF)', fps >= 50, fps + ' fps');
await guest.screenshot({ path: 'screenshots/escape-online-guest.png' });
ok('no page errors', !errs.length, errs.join(' | '));
console.log(fails ? 'SOME FAIL' : 'ALL PASS'); await b.close();
