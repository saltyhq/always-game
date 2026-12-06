// 7-1 "Over My Head", THE CHASE (Jim t172u): a hard, fast, beat-synced chase that takes a PERFECT run to beat.
// The world comes down behind James and Sarah: a wall of debris (the collapse itself) rolls in from the left and never
// stops. It runs at nearly full sprint, so slowing down, a bad jump or a bump lets it close in.
//   - ONE run, no checkpoints: a hit (slab, rubble), a fall or getting caught by EITHER hero restarts the run instantly
//     (under a second, no menu): both heroes back at the start, the song snaps back to the run's first bar in sync.
//   - every obstacle sits on a beat of "Over My Head (Cable Car)" (116 BPM, measured grid): flat out, you reach each one
//     ON its beat, so jumping on the beat is the clean line. Pace and density follow the song: the breakdown breathes,
//     the build tightens, the final chorus is two obstacles a bar with slabs crashing at your heels.
//   - fair: every hazard is in view at least ~4 beats ahead (camera leads the runner), rubble and slabs are telegraphed,
//     no blind jumps, no 3-tile gaps, hurdles one tile high. Timing windows: gap ~230 ms, hurdle ~200 ms, rubble ~390 ms.
//   - solo: the practice partner is a ghost runner (it can't fail you). Two phones: either hero failing restarts both.
//   - HOLD TO SKIP stays (Jim's 30 s rule): a skip completes the level and its story artifact but awards NO bonus keepsake.
//     A perfect clear awards the bonus keepsake m446 "Over My Head, One Take".
import { Audio } from './audio.js';
import { Cinema } from './cinema.js';
import { drawText, textWidth } from './font.js';
import { Net } from './net.js';
import { CHUNKS, CHASE } from './chunks.js';
const T = 16;
export const ESC = { SONG: 'overmy', INTRO: 2 * CHASE.BAR, LEAD: 112, BONUS: 'm446' }; // first entry: two bars of song (end of the bridge) with the heroes set, then GO
const fr = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
// the wave's speed as a share of a full sprint, bar by bar (breakdown -> build -> final chorus):
// a flat-out runner keeps a ~110-140 px lead (the wave is always on screen); any hesitation eats it, the final chorus creeps in
const PACE = (bar) => bar < 4 ? 0.97 : bar < 15 ? 1.0 : 1.004;
export class Escape {
  constructor(sc) {
    this.sc = sc; const L = sc.L; this.L = L; this.W = L.W * T; this.hard = true;
    this.surf = new Int16Array(L.W).fill(-1);
    for (let x = 0; x < L.W; x++) for (let y = 1; y < L.H; y++) if (L.tiles[y * L.W + x] === 1 && L.tiles[(y - 1) * L.W + x] !== 1) { this.surf[x] = y * T; break; }
    let ox = 1; this.ledgeX = this.W - 22 * T; for (const k of L.seq) { if (k === 'esc_ledge') { this.ledgeX = (ox + 2) * T; break; } ox += CHUNKS[k].rows[0].length; }
    this.spawn = [L.spawn[0] || { x: 40, y: 208 }, L.spawn[1] || { x: 56, y: 208 }].map(s => ({ x: s.x, y: s.y }));
    this.startX = CHASE.SPAWN - ESC.LEAD;
    // the wave: integrated pace per 0.05 s of run time
    const dt = 0.05, n = Math.ceil((CHASE.RUN_T + 6) / dt); this.cum = new Float32Array(n + 1); let acc = 0;
    for (let i = 0; i < n; i++) { const t = i * dt, bar = Math.floor(t / CHASE.BAR); acc += CHASE.RUN * PACE(Math.min(bar, CHASE.BARS - 1)) * dt; this.cum[i + 1] = acc; }
    this.dt = dt; this.endWall = this.ledgeX - 26;
    this.rolls = CHASE.rolls.map(r => ({ ...r })); this.slabs = CHASE.slabs.map((s, i) => ({ ...s, seed: 9100 + i * 77, hit: false }));
    const r = rng(7331); this.towers = []; for (let i = 0; i < 22; i++) { const tt = 6 + i * 3.4 + r() * 2; this.towers.push({ t: tt, x: (CHASE.SPAWN + CHASE.RUN * (tt - 8) * 0.92 + 260 + r() * 200) * 0.35, w: 18 + Math.floor(r() * 16), h: 70 + Math.floor(r() * 60), lean: r() < 0.5 ? -1 : 1, win: Math.floor(r() * 1e6) }); }
    this.state = 'ready'; this.t0 = ESC.INTRO; this.attempt = 1; this.failT = 0; this.failMsg = ''; this.best = 0; this.rumble = 0; this.safeT = 0;
    this.songCheck = 0; this.songStarted = false; this.songOk = null; this.bot = false; this.restartReq = 0;
  }
  get rt() { return this.sc.lt - this.t0; }        // run clock: 0 = the downbeat of bar 78, the first step of the run
  songPos() { return CHASE.SONG0 + this.rt; }      // the song follows the run clock (snaps back on a restart)
  wallAt(t) { if (t <= 0) return this.startX + Math.max(-60, t * 20); const f = Math.min(this.cum.length - 1, t / this.dt), i = Math.floor(f), k = f - i; const a = this.cum[i], b = this.cum[Math.min(this.cum.length - 1, i + 1)]; return Math.min(this.endWall, this.startX + a + (b - a) * k); }
  get wallX() { return this.wallAt(this.rt); }
  speedNow() { return this.wallAt(this.rt + 0.5) - this.wallAt(this.rt - 0.5); }
  groundAt(x) { const tx = Math.floor(x / T); for (let k = 0; k < 6; k++) { const a = this.surf[tx + k]; if (a > 0) return { x: (tx + k) * T + 8, y: a }; } return null; }
  partner(p) { return this.sc.players.find(q => q !== p); }
  pos(p) { const own = this.sc.owns(p.slot); return [own ? p.x : (p.rx ?? p.x), own ? p.y : (p.ry ?? p.y)]; }
  ghost(p) { return this.sc.app.mode === 'solo' && p.slot !== this.sc.ctrl && !this.bot; } // solo practice partner: can't fail the run
  mul(p) { return this.state === 'ready' ? 0 : 1; } // no speed tricks: a sprint is a sprint
  rollX(r) { return r.x + (r.t - this.rt) * 70; }   // rubble rolls left at 70 px/s and meets a flat-out runner on its beat
  step(dt) {
    const sc = this.sc;
    if (!this.songStarted) { this.songStarted = true; Audio.playSong(ESC.SONG, null, () => this.songPos()).then(ok => { this.songOk = ok; }); }
    this.songCheck -= dt; if (this.songCheck <= 0) { this.songCheck = 0.5; const el = Audio.songKey === ESC.SONG ? Audio.songElapsed() : null; if (el !== null && Math.abs(el - this.songPos()) > 0.25 && this.songPos() < 236) Audio.seekSong(this.songPos()); }
    if (this.failT > 0) this.failT -= dt;
    if (this.state === 'ready') { for (const p of sc.players) if (sc.owns(p.slot)) { p.vx = 0; } if (this.rt >= 0) { this.state = 'run'; Audio.sfx('confirm'); } return; }
    if (this.state !== 'run') { this.safeT += dt; return; }
    const wx = this.wallX, rt = this.rt; this.best = Math.max(this.best, rt);
    for (const p of sc.players) {
      if (!sc.owns(p.slot) || p.state !== 'ok') continue;
      if (this.ghost(p)) { const q = this.partner(p); if (p.x < wx + 20 || p.y > this.L.H * T - 8) { const [qx, qy] = this.pos(q); p.x = p.rx = Math.max(wx + 40, qx - 16); p.y = p.ry = qy; p.vx = p.vy = 0; } continue; }
      if (p.x < wx + 6) { this.fail(p, 'CAUGHT BY THE COLLAPSE'); return; }
      for (const r of this.rolls) { const x = this.rollX(r), gd = this.groundAt(x); if (!gd || Math.abs(x - p.x) > 9) continue; if (p.y > gd.y - 9 && p.y - 14 < gd.y) { this.fail(p, 'RUBBLE'); return; } }
    }
    for (const s of this.slabs) { if (s.hit || rt < s.t) continue; s.hit = true; const gd = this.groundAt(s.x); if (!gd) continue;
      sc.fx.burst('land', s.x, gd.y); for (let i = 0; i < 10; i++) sc.fx.add(s.x + (Math.random() - 0.5) * s.w, gd.y - 4, (Math.random() - 0.5) * 120, -60 - Math.random() * 90, 0.7, ['#8a7a72', '#5a4a48', '#c8b0a0'][i % 3], 2, 400);
      const me = sc.players.find(q => sc.owns(q.slot)) || sc.players[0]; const dist = Math.abs(me.x - s.x); if (dist < 220) { sc.app.shake(dist < 80 ? 5 : 2); Audio.sfx('land', 0.9); }
      for (const p of sc.players) if (sc.owns(p.slot) && p.state === 'ok' && !this.ghost(p) && Math.abs(p.x - s.x) < s.w / 2 + 4 && p.y > gd.y - 40) { this.fail(p, 'CRUSHED. KEEP RUNNING'); return; } }
    const me = sc.players.find(p => sc.owns(p.slot)) || sc.players[0];
    const gap = me.x - wx; this.rumble = Math.max(0, 1 - gap / 150); if (this.rumble > 0.55 && Math.random() < dt * 4) sc.app.shake(1 + this.rumble * 2);
    if (Math.random() < 0.6) sc.fx.add(sc.cam.x + Math.random() * (sc.app.VW + 40), sc.cam.y - 4, -14 - Math.random() * 10, 22 + Math.random() * 14, 3.5, Math.random() < 0.2 ? '#ff9a50' : '#b8a8a0', 1, 0);
    const act = sc.players.filter(p => (sc.app.mode !== 'online' || Net.peer || sc.owns(p.slot)) && !this.ghost(p));
    if (act.length && act.every(p => p.state === 'ok' && this.pos(p)[0] > this.ledgeX + 8)) { this.state = 'safe'; this.safeT = 0; this.onSafe(); }
  }
  // the hooks game.js calls: a hit or a fall in the chase is a restart, never a heart
  onHurt(p) { if (this.state !== 'run') return true; if (this.ghost(p)) return true; this.fail(p, 'HIT'); return true; }
  caught(p) { if (this.ghost(p)) { const q = this.partner(p), [qx, qy] = this.pos(q); p.x = p.rx = qx - 16; p.y = p.ry = qy; p.vx = p.vy = 0; return; } if (this.state === 'run') this.fail(p, 'FELL'); else { p.x = p.rx = this.ledgeX + 40; p.y = p.ry = this.surf[Math.floor((this.ledgeX + 40) / T)] || 200; } }
  fail(p, why) {
    if (this.state !== 'run') return; const sc = this.sc;
    sc.fx.burst('poof', p.x, p.y - 8); Audio.sfx('hurt'); sc.app.shake(5); sc.stats.falls++;
    this.failMsg = (p.char === 'james' ? 'JAMES' : 'SARAH') + ': ' + why;
    if (sc.host) this.restart(); else { this.restartReq = performance.now(); Net.send({ t: 'ev', e: 'escfail', why: this.failMsg }, true); this.localReset(); }
  }
  // instant restart: the host picks the new start on the shared clock, both phones reset their own hero at once
  restart() { this.t0 = this.sc.lt + 0.02; this.attempt++; this.localReset(); if (this.sc.app.mode === 'online') Net.send({ t: 'ev', e: 'escrestart', t0: this.t0, n: this.attempt, why: this.failMsg }, true); }
  remoteRestart(m) { this.t0 = m.t0; this.attempt = m.n; if (m.why) this.failMsg = m.why; this.localReset(); }
  localReset() {
    const sc = this.sc; this.state = 'run'; this.failT = 0.9; this.songCheck = 0;
    for (const s of this.slabs) s.hit = false; for (const c of sc.crumbles) { c.s = 0; c.t = 0; }
    for (const p of sc.players) if (sc.owns(p.slot)) { const s = this.spawn[p.slot]; p.x = p.rx = s.x; p.y = p.ry = s.y; p.vx = p.vy = 0; p.hp = p.max; p.inv = 0; p.state = 'ok'; p.climb = false; p.safe = { x: s.x, y: s.y }; p.onGround = false; }
    if (Audio.songKey === ESC.SONG) Audio.seekSong(this.songPos());
  }
  onSafe() {
    const sc = this.sc; Audio.sfx('checkpoint'); sc.fx.burst('checkflag', this.ledgeX + 40, (this.surf[Math.floor((this.ledgeX + 40) / T)] || 200));
    Cinema.beat({ push: 0.08, fx: 0.55, fy: 0.6, slow: 0.45, slowSec: 1.4, swell: false }); sc.app.shake(6);
    const a = sc.app; if (a.mode !== 'online' || sc.host) { if (!a.progress.artifacts.includes(ESC.BONUS)) { a.gotArtifact(ESC.BONUS, true); a.keepToast && a.keepToast(ESC.BONUS); if (a.mode === 'online') Net.send({ t: 'keep', id: ESC.BONUS }); }
      a.toast([{ who: 'sarah', text: 'Is it... done?' }, { who: 'james', text: 'One take. Not one slip. Hey. Look at me. We\'re okay.' }, { who: 'narr', text: 'Behind them, the last of the old city slid into the canyon. In front of them: a road nobody had built yet.' + (this.attempt > 1 ? ' (Attempt ' + this.attempt + '.)' : '') }], false); }
    setTimeout(() => { if (this.sc === sc && sc.app.scene === sc) Cinema.release(); }, 6000);
  }
  // HOLD TO SKIP: the level and its story artifact, no bonus keepsake
  skipNow() { const sc = this.sc, a = sc.app; if (sc.done) return; this.state = 'safe'; const art = sc.L.artifacts[0]; if (art && !sc.collected.has('a')) { sc.collected.add('a'); a.gotArtifact(art.id); } sc.done = true; a.levelComplete({ ...sc.summary(), skipped: true }); }
  respawnPos() { return this.spawn[0]; }
  skipRect(app) { const s = app.safe; return { x: s.l + 3, y: s.t + 46, w: 30, h: 30, cx: s.l + 18, cy: s.t + 61 }; } // left, under the hearts: over the wave, never over what's coming
  // camera: leads the runner (hazards in view ~4 beats ahead), never lets the wave fall off the left when it's close
  camX(focusX, VW) { const wx = this.wallX; if (this.state === 'safe') return focusX - VW / 2; return Math.max(Math.min(wx - 40, focusX - VW * 0.3), focusX - VW * 0.36); }
  // test / perfect-input pilot: run flat out, jump each obstacle at the centre of its window (optional jitter in seconds)
  botInput(p, jitter = 0) {
    const inp = { l: false, r: this.state === 'run', u: false, d: false, j: false, jp: false, a: false, ap: false }; if (this.state !== 'run') return inp;
    const L = this.L, tx = (x) => Math.floor(x / T), gy = Math.floor(p.y / T), solid = (x, y) => L.tiles[y * L.W + x] === 1, look = p.x + (jitter || 0) * CHASE.RUN;
    let want = false;
    for (let d = 0; d <= 40; d += 2) { const x = look + d, c = tx(x); if (!solid(c, gy) && !this.sc.crumbles.some(q => q.x === c && q.y === gy) && d <= 14 && d >= 6) { if (!solid(c - 1, gy) || true) want = true; } if (solid(c, gy - 1) && d >= 14 && d <= 22) want = true; }
    for (const r of this.rolls) { const dx = this.rollX(r) - look; if (dx > 0 && dx < 34) want = true; }
    if (p.onGround && want && !(p.botHold > 0)) { inp.jp = true; inp.j = true; p.botHold = 0.45; }
    if (p.botHold > 0) { p.botHold -= 1 / 60; inp.j = true; }
    return inp;
  }
  drawBack(g, cx, cy, VW, VH) { // between the sky and the level: fire on the horizon, smoke, and towers coming down
    const lt = this.rt + 8, t = this.sc.t, bx = cx * 0.35, hz = Math.round(VH * 0.66 - cy * 0.12);
    // the horizon burns: soft orange bands that breathe
    g.save(); g.globalCompositeOperation = 'screen';
    for (let i = 0; i < 6; i++) { g.globalAlpha = (0.16 - i * 0.022) * (0.85 + 0.15 * Math.sin(t * 1.7 + i)); g.fillStyle = i < 2 ? '#ff8a3a' : '#c8442a'; g.fillRect(0, hz - 6 - i * 9, VW, 12 + i * 4); }
    // a distant blast every few seconds (deterministic from the clock)
    const ph = lt % 9.5; if (ph < 0.9 && lt > 0) { const fx = ((Math.floor(lt / 9.5) * 173) % (VW - 60)) + 30; g.globalAlpha = (1 - ph / 0.9) * 0.5; g.fillStyle = '#ffb060'; g.beginPath(); g.ellipse(fx, hz - 14, 60, 26, 0, 0, Math.PI * 2); g.fill(); }
    g.restore(); g.globalAlpha = 1;
    // smoke columns rising from the city
    for (let i = 0; i < 6; i++) { const x0 = (((i * 157 + 40) - bx * 0.7) % (VW + 160) + VW + 160) % (VW + 160) - 80;
      for (let k = 0; k < 9; k++) { const rise = ((t * 9 + k * 14 + i * 7) % 126), y = hz - rise, w = 10 + rise * 0.28, sway = Math.sin(t * 0.6 + k + i) * (3 + rise * 0.08); g.globalAlpha = 0.3 * (1 - rise / 126); fr(g, '#1a1014', x0 + sway - w / 2 + rise * 0.25, y - 6, w, 8); } }
    g.globalAlpha = 1;
    // towers that topple (parallax 0.35): rim-lit by the fire, windows going dark, a plume of dust as they fall
    for (const tw of this.towers) {
      const sx = Math.round(tw.x - bx); if (sx < -90 || sx > VW + 90) continue; const base = Math.round(VH * 0.94 - cy * 0.2);
      const k = Math.max(0, Math.min(1, (lt - tw.t) / 2.8)); if (k >= 1) continue; const ease = k * k, ang = tw.lean * ease * 1.1, sink = ease * tw.h * 0.75;
      g.save(); g.translate(sx, base + sink); g.rotate(ang);
      fr(g, '#2e1c24', -tw.w / 2, -tw.h, tw.w, tw.h); fr(g, '#5a3030', tw.lean > 0 ? -tw.w / 2 : tw.w / 2 - 2, -tw.h, 2, tw.h); fr(g, '#3a242c', -tw.w / 2 - 1, -tw.h - 2, tw.w + 2, 3);
      fr(g, '#c8603a', tw.lean > 0 ? tw.w / 2 - 1 : -tw.w / 2, -tw.h, 1, tw.h);
      const R = rng(tw.win); for (let y = -tw.h + 6; y < -8; y += 7) for (let x = -tw.w / 2 + 3; x < tw.w / 2 - 3; x += 5) { const v = R(); if (v < 0.3 && (k === 0 || v < 0.3 * (1 - k))) fr(g, v < 0.08 ? '#ffd08a' : '#e87a3a', x, y, 2, 3); }
      g.restore();
      if (k > 0.05) { for (let i = 0; i < 6; i++) { g.globalAlpha = 0.32 * (1 - k); const w = 26 + i * 6 + k * 30; fr(g, i % 2 ? '#6a5048' : '#8a6a5a', sx - w / 2 + Math.sin(t * 2 + i) * 6, base - 14 - k * 40 - i * 7, w, 12); } g.globalAlpha = 1; }
    }
  }
  drawWorld(g, cx, cy, VW, VH, t) {
    const lt = this.rt, wx = this.wallX, sx = Math.round(wx - cx);
    // rolling rubble: a tumbling chunk of concrete coming at you along the ground (a '!' two beats out)
    for (const r of this.rolls) { const x = this.rollX(r), sx2 = Math.round(x - cx); if (sx2 < -20 || sx2 > VW + 20) continue; const gd = this.groundAt(x); if (!gd) continue; const gy = Math.round(gd.y - cy), sp = (this.rt * 70 / 5) % 4;
      fr(g, '#1a1220', sx2 - 6, gy - 11, 12, 11); fr(g, '#8a7a72', sx2 - 5, gy - 10, 10, 9); fr(g, '#c8b0a0', sx2 - 5 + (sp | 0), gy - 10, 2, 2); fr(g, '#5a4a48', sx2 + 1 - (sp | 0), gy - 5, 3, 3); fr(g, '#6a5a56', sx2 + 6, gy - 2, 3, 2);
      const lead = (r.t - this.rt) / CHASE.BEAT; if (lead > 0 && lead < 2.5 && Math.floor(this.sc.t * 8) % 2 === 0) drawText(g, '!', sx2, gy - 22, '#ffd75e', { align: 'center', outline: '#1a1220' }); }
    // slab warnings (red shadow growing) and falling slabs
    for (const s of this.slabs) { const dt = s.t - lt; if (dt > 1.5 || dt < -0.05) continue; const gd = this.groundAt(s.x); if (!gd) continue; const px = Math.round(s.x - cx), gy = Math.round(gd.y - cy);
      const k = 1 - Math.max(0, dt) / 1.5; g.globalAlpha = 0.25 + 0.45 * k; fr(g, '#e84a3a', px - (s.w / 2) * k, gy - 1, Math.max(2, s.w * k), 2); g.globalAlpha = 1;
      if (Math.floor(t * 8) % 2 === 0) fr(g, '#ffd0c0', px - 1, gy - 3, 2, 1);
      if (dt < 0.6) { const fy = gy - 12 - (dt / 0.6) * (gy + 30); const R = rng(s.seed); fr(g, '#5a4a48', px - s.w / 2, fy - 14, s.w, 14); fr(g, '#8a7a72', px - s.w / 2, fy - 14, s.w, 3); for (let i = 0; i < 4; i++) fr(g, '#3a2e30', px - s.w / 2 + R() * (s.w - 4), fy - 10 + R() * 8, 3, 2); fr(g, '#c8b0a0', px - s.w / 2 + 2, fy - 6, 2, 6); } }
    // rubble left by slabs that already fell
    for (const s of this.slabs) { if (!s.hit) continue; const gd = this.groundAt(s.x); if (!gd) continue; const px = Math.round(s.x - cx), gy = Math.round(gd.y - cy); if (px < -40 || px > VW + 40) continue; const R = rng(s.seed + 1);
      for (let i = 0; i < 5; i++) { const w = 4 + Math.floor(R() * 7), h = 2 + Math.floor(R() * 4); fr(g, i % 2 ? '#6a5a56' : '#8a7a72', px - s.w / 2 + R() * s.w, gy - h, w, h); } }
    // finale: the ground behind the ledge gives way into a canyon of dust, and the wave settles into it
    const fin = this.state === 'safe' ? Math.min(1, this.safeT / 3.5) : 0;
    if (fin > 0) { const ex = Math.round(this.endWall + 18 - cx), gy = Math.round((this.surf[Math.floor((this.ledgeX + 8) / T)] || 200) - cy);
      if (ex > 0) { g.globalAlpha = fin; fr(g, '#120a10', 0, gy - 2, ex, VH); for (let i = 0; i < 8; i++) { const y = gy + ((t * 30 + i * 23) % (VH - gy + 20)); fr(g, '#5a4a48', ex - 6 - ((i * 37) % Math.max(8, ex)), y, 3, 2); } g.globalAlpha = 1;
        fr(g, '#4a3a3c', ex - 2, gy - 2, 3, VH); } }
    // the wave of debris: a churning wall of dust, concrete and rebar, lit orange from inside
    if (sx > -60 && fin < 1) { const A = 1 - fin, top = -20;
      // 1) the dust front: big soft billows rolling ahead of the wall
      for (let i = 0; i < 9; i++) { const y = top + i * (VH + 40) / 9, r = 22 + Math.sin(t * 1.3 + i * 1.7) * 6, bx = sx + 6 + Math.sin(t * 2.1 + i) * 8;
        g.globalAlpha = 0.28 * A; g.fillStyle = '#6a5650'; g.beginPath(); g.ellipse(bx, y, r, r * 0.8, 0, 0, Math.PI * 2); g.fill();
        g.globalAlpha = 0.18 * A; g.fillStyle = '#a08070'; g.beginPath(); g.ellipse(bx - 4, y - 4, r * 0.6, r * 0.45, 0, 0, Math.PI * 2); g.fill(); }
      // 2) the wall itself: dark churn with a ragged leading edge
      g.globalAlpha = A;
      for (let y = top; y < VH + 20; y += 4) { const n = Math.sin(y * 0.09 + t * 5) * 5 + Math.sin(y * 0.031 - t * 2.3) * 8 + Math.sin(y * 0.21 + t * 9) * 2; const ex = Math.round(sx + n);
        fr(g, '#22181c', 0, y, Math.max(0, ex - 4), 4); fr(g, '#3a2c2e', ex - 8, y, 6, 4); fr(g, '#5a4642', ex - 3, y, 4, 4); if ((y >> 2) % 3 === 0) fr(g, '#7a625a', ex, y + 1, 2, 2); }
      // 3) fire inside the churn
      g.save(); g.globalCompositeOperation = 'screen'; for (let i = 0; i < 7; i++) { const y = ((i * 53 + t * 18) % (VH + 30)) - 15, fx = sx - 26 + Math.sin(t * 3 + i * 2) * 10; g.globalAlpha = 0.35 * A * (0.6 + 0.4 * Math.sin(t * 7 + i)); g.fillStyle = i % 2 ? '#ff7a3a' : '#ffb060'; g.beginPath(); g.ellipse(fx, y, 12, 7, 0, 0, Math.PI * 2); g.fill(); } g.restore();
      // 4) concrete and rebar tumbling at the edge, chunks thrown ahead
      g.globalAlpha = A; const R = rng(Math.floor(t * 10));
      for (let i = 0; i < 12; i++) { const ph = (t * 1.4 + i * 0.37) % 1, x = sx - 4 + ph * 34 + R() * 4, y = VH - 30 - Math.sin(ph * Math.PI) * (30 + i * 9) - (i % 3) * 40; const w = 2 + (i % 4), h = 2 + (i % 3); fr(g, i % 3 ? '#5a4a48' : '#8a7a72', x, y, w, h); }
      for (let i = 0; i < 5; i++) { const yy = ((t * 60 + i * 71) % (VH + 40)) - 20, xx = sx - 4 + Math.sin(t * 4 + i) * 6; fr(g, '#8a8090', xx, yy, 1, 10); fr(g, '#5a5060', xx + 1, yy + 2, 1, 6); }
      // 5) cracks racing ahead along the ground
      const gx0 = Math.floor((wx) / T); for (let k = 0; k < 3; k++) { const tx = gx0 + k, gs = this.surf[tx]; if (gs < 0) continue; const px = tx * T - cx, py = gs - cy; const R2 = rng(tx * 31); g.globalAlpha = A * (1 - k / 3);
        let x = px, y = py + 1; for (let j = 0; j < 6; j++) { fr(g, '#1a1014', x, y, 2, 1); x += 2 + Math.floor(R2() * 2); y += R2() < 0.5 ? 1 : 0; } }
      g.globalAlpha = 0.2 * A; fr(g, '#22181c', sx + 10, 0, 16, VH); g.globalAlpha = 0.08 * A; fr(g, '#22181c', sx + 26, 0, 22, VH);
    }
    g.globalAlpha = 1;
  }
  drawHud(g, VW, VH, safe) {
    if (this.sc.titleT > 0.2 && this.state === 'ready') { this.drawReady(g, VW, VH); return; } // the level's title card owns the top for its first seconds
    const w = Math.min(180, VW - safe.l - safe.r - 120), x = Math.round(VW / 2 - w / 2), y = safe.t + 6;
    const k = (v) => Math.max(0, Math.min(1, (v - this.startX) / (this.ledgeX + 40 - this.startX)));
    g.globalAlpha = 0.8; fr(g, '#1a1220', x - 2, y - 2, w + 4, 7); g.globalAlpha = 1; fr(g, '#3a2a30', x, y, w, 3);
    fr(g, '#e84a3a', x, y, Math.round(w * k(this.wallX)), 3); fr(g, '#5ad0a0', x + w - 3, y - 2, 3, 7);
    for (const p of this.sc.players) { const px = x + Math.round(w * k(this.pos(p)[0])); fr(g, p.char === 'james' ? '#6ac0ff' : '#ff8ab8', px - 1, y - 1, 3, 5); }
    const tag = 'ATTEMPT ' + this.attempt + '  PERFECT RUN ONLY'; drawText(g, tag, VW / 2, y + 8, '#c8b8d0', { align: 'center', outline: '#1a1220' });
    // the beat: a small pulse on every beat, a bigger one on the downbeat (the song is the cue)
    if (this.state === 'run') { const bt = this.rt / CHASE.BEAT, ph = bt - Math.floor(bt), down = Math.floor(bt) % 4 === 0, a = Math.max(0, 1 - ph * 3); if (a > 0) { g.globalAlpha = a * (down ? 0.9 : 0.5); fr(g, down ? '#ffd75e' : '#fff6e0', VW / 2 - (down ? 9 : 5), y + 18, down ? 18 : 10, 2); g.globalAlpha = 1; } }
    this.drawReady(g, VW, VH);
    if (this.failT > 0) { const a = Math.min(1, this.failT * 3); g.globalAlpha = a * 0.25; fr(g, '#e84a3a', 0, 0, VW, VH); g.globalAlpha = a; drawText(g, 'AGAIN', VW / 2, Math.round(VH * 0.36), '#fff6e0', { align: 'center', outline: '#1a1220', scale: 3 }); drawText(g, this.failMsg, VW / 2, Math.round(VH * 0.36) + 24, '#ffd0c0', { align: 'center', outline: '#1a1220' }); g.globalAlpha = 1; }
    else if (this.state === 'run' && this.rumble > 0.6 && Math.floor(this.sc.t * 4) % 2) drawText(g, 'RUN!', VW / 2, y + 22, '#ff9a50', { align: 'center', outline: '#1a1220' });
  }
  drawReady(g, VW, VH) { if (this.state !== 'ready' && !(this.state === 'run' && this.rt < 0.6 && this.failT <= 0 && this.attempt === 1)) return; const c = Math.ceil(-this.rt / CHASE.BEAT); const s = c > 4 ? 'THE GROUND IS GOING. RUN ON THE BEAT.' : c > 0 ? '' + Math.min(4, c) : 'GO!'; drawText(g, s, VW / 2, Math.round(VH * 0.4), '#ffd75e', { align: 'center', outline: '#1a1220', scale: c > 4 ? 1 : 3 }); }
}
