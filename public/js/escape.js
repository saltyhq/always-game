// 7-1 "Over My Head": the auto-scrolling escape. The world comes down behind James and Sarah: a wave of debris rolls in
// from the left, buildings topple in the distance, slabs drop from above and the street cracks open under them.
// Everything is driven by ONE clock, the synced level clock (sc.lt): the debris front, the falling slabs and the song's
// playhead are all functions of it, so both phones see the same world and the song lands with the run.
//   - the front: wallX(lt), paced by the song's own loudness (quiet verse = steady walk, chorus = a sprint)
//   - caught by the wave: you are thrown forward beside your partner (one heart), never sent back
//   - both down: a rolling checkpoint just ahead of the wave, no rewind
//   - hand in hand (close together): +12% run speed; lagging near the wave: a second wind (+15%)
//   - pinned against a wall with the wave close: an adrenaline vault (no soft-locks, solo or co-op)
//   - the run ends on a wide safe ledge as the last chorus rings out; the wave stops at the cliff edge
import { Audio } from './audio.js';
import { Cinema } from './cinema.js';
import { drawText, textWidth } from './font.js';
import { Net } from './net.js';
import { CHUNKS } from './chunks.js';
const T = 16;
// Over My Head (Cable Car), loudness in 5 s bins (measured from Jim's file): drives the pace of the wave
const ENV = [2176, 4262, 4506, 5736, 7553, 8247, 8355, 9790, 10293, 10181, 10243, 9911, 8633, 8091, 7974, 9269, 8692, 8709, 9391, 10402, 10137, 10228, 10445, 10138, 9946, 10156, 8192, 8367, 9065, 8403, 8135, 9148, 7626, 5459, 7340, 7944, 7060, 7891, 8898, 10450, 10131, 10154, 10926, 10249, 9516, 8991, 2690, 47];
export const ESC = { T0: 6, ARRIVE: 210, SONG: 'overmy' }; // the wave wakes at 6 s and reaches the cliff edge at 3:30 (the last chorus)
const fr = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
export class Escape {
  constructor(sc) {
    this.sc = sc; const L = sc.L; this.L = L; this.W = L.W * T;
    // ground surface per column (top-most solid from the floor up), for respawns and slab shadows
    this.surf = new Int16Array(L.W).fill(-1);
    for (let x = 0; x < L.W; x++) for (let y = 1; y < L.H; y++) if (L.tiles[y * L.W + x] === 1 && L.tiles[(y - 1) * L.W + x] !== 1) { this.surf[x] = y * T; break; }
    // landmarks from the chunk sequence: where the cliff-edge ledge starts
    let ox = 1; this.ledgeX = this.W - 22 * T; for (const k of L.seq) { if (k === 'esc_ledge') { this.ledgeX = (ox + 2) * T; break; } ox += CHUNKS[k].rows[0].length; }
    this.startX = (L.spawn[0] ? L.spawn[0].x : 40) - 90;
    // cumulative pace curve: loudness -> speed weight, integrated per 0.5 s, normalised so the wave hits the ledge at ARRIVE
    const dt = 0.5, n = Math.ceil((ESC.ARRIVE - ESC.T0) / dt); this.cum = new Float32Array(n + 1); let acc = 0;
    for (let i = 0; i < n; i++) { const t = ESC.T0 + i * dt, e = ENV[Math.min(ENV.length - 1, Math.floor(t / 5))] / 10900; acc += 0.62 + 0.58 * e; this.cum[i + 1] = acc; }
    this.cumTot = acc; this.dt = dt;
    this.endWall = this.ledgeX - 26;
    // falling slabs: seeded from the level id so both phones get the same list; denser in the loud sections
    const r = rng(7331); this.slabs = []; let t = 18;
    while (t < ESC.ARRIVE - 6) { const e = ENV[Math.floor(t / 5)] / 10900; const x = this.wallAt(t + 1.4) + 170 + r() * 150; const tx = Math.floor(x / T);
      if (this.surf[tx] > 0) this.slabs.push({ t, x: tx * T + 8, w: 22 + Math.floor(r() * 12), seed: Math.floor(r() * 1e6), hit: false });
      t += e > 0.85 ? 4.2 + r() * 2.5 : 6.5 + r() * 3.5; }
    // distant towers that topple in the background (pure scenery, parallax 0.35)
    this.towers = []; for (let i = 0; i < 26; i++) { const tt = 10 + i * 7.7 + r() * 3; this.towers.push({ t: tt, x: (this.wallAt(tt) + 260 + r() * 200) * 0.35, w: 18 + Math.floor(r() * 16), h: 70 + Math.floor(r() * 60), lean: r() < 0.5 ? -1 : 1, win: Math.floor(r() * 1e6) }); }
    this.state = 'run'; this.lead = 300; this.handT = 0; this.vaultTip = false; this.caughtN = 0; this.rumble = 0; this.together = false;
    this.songCheck = 0; this.safeT = 0; this.ledgeBeat = false;
    // the song: starts with the level; its playhead follows the shared clock
    // (started on the first frame: the level's own music call comes right after construction)
    this.songOk = null; this.songStarted = false;
  }
  progressAt(t) { if (t <= ESC.T0) return 0; if (t >= ESC.ARRIVE) return 1; const f = (t - ESC.T0) / this.dt, i = Math.floor(f), k = f - i; const a = this.cum[i], b = this.cum[Math.min(this.cum.length - 1, i + 1)]; return (a + (b - a) * k) / this.cumTot; }
  wallAt(t) { const p = this.progressAt(t); const pre = t < ESC.T0 ? -60 + (t / ESC.T0) * 60 : 0; return this.startX + pre + (this.endWall - this.startX) * p; }
  get wallX() { return this.wallAt(this.sc.lt); }
  speedNow() { return (this.wallAt(this.sc.lt + 0.5) - this.wallAt(this.sc.lt - 0.5)); }
  front() { return this.wallX + 240; } // the screen's leading edge on the smaller phone
  groundAt(x) { const tx = Math.floor(x / T); for (let k = 0; k < 6; k++) { const a = this.surf[tx + k]; if (a > 0) return { x: (tx + k) * T + 8, y: a }; } return null; }
  safePoint(dx = 120) { const g = this.groundAt(Math.min(this.wallX + dx, this.W - 40)) || this.groundAt(this.ledgeX + 40); return g || { x: this.wallX + dx, y: (this.L.H - 2) * T }; }
  partner(p) { return this.sc.players.find(q => q !== p); }
  pos(p) { const own = this.sc.owns(p.slot); return [own ? p.x : (p.rx ?? p.x), own ? p.y : (p.ry ?? p.y)]; }
  close(p) { const q = this.partner(p); if (!q || q.state !== 'ok' || p.state !== 'ok') return false; const [ax, ay] = this.pos(p), [bx, by] = this.pos(q); return Math.abs(ax - bx) < 28 && Math.abs(ay - by) < 10; }
  // run-speed multiplier for this hero
  // a pit or crumbling floor within the next few tiles (never slow a hero who needs a run-up)
  gapAhead(x) { const t0 = Math.floor(x / T); for (let k = 0; k <= 2; k++) { const tx = t0 + k; if (tx >= this.surf.length || this.surf[tx] < 0 || this.sc.crumbles.some(c => c.x === tx)) return true; } return false; }
  mul(p) { if (this.state !== 'run') return 1; let m = 1;
    if (this.close(p)) m *= 1.12;                       // hand in hand
    if (p.x < this.wallX + 80) m *= 1.15;               // second wind near the wave
    // the leading edge: out in front you move with the scroll, except with a gap or crumbling floor coming up
    // (a run-up and a jump in progress are never held back)
    if (p.x > this.front() && !this.gapAhead(p.x)) { const over = p.x - this.front(); m = Math.min(m, Math.max(0.18, (this.speedNow() - Math.min(30, over * 0.25)) / 105)); }
    return m; }
  step(dt) {
    const sc = this.sc, wx = this.wallX, me = sc.players.find(p => sc.owns(p.slot)) || sc.players[0];
    if (!this.songStarted) { this.songStarted = true; Audio.playSong(ESC.SONG, null, () => this.sc.lt).then(ok => { this.songOk = ok; }); }
    this.together = this.close(me); this.handT = this.together ? this.handT + dt : 0;
    // song playhead follows the shared clock (pause, lag, rejoin): re-seek when it drifts
    this.songCheck -= dt; if (this.songCheck <= 0) { this.songCheck = 1; const el = Audio.songKey === ESC.SONG ? Audio.songElapsed() : null; if (el !== null && Math.abs(el - sc.lt) > 0.6 && sc.lt < 230) Audio.seekSong(sc.lt); }
    for (const p of sc.players) {
      if (!sc.owns(p.slot)) continue;
      if (p.state === 'bubble') { if (p.x < wx + 30) { p.x = wx + 30; p.rx = p.x; } continue; }
      if (p.state !== 'ok') continue;
      // the screen's leading edge: nobody outruns the camera of the smaller phone
      // adrenaline vault: pinned against a wall with the wave right there
      if (p.onGround && p.wallHit > 0 && p.inDir > 0 && p.x < wx + 95 && this.state === 'run') { p.vy = -610 * 0.92; p.onGround = false; sc.fx.burst('tossburst', p.x, p.y); Audio.sfx('toss'); if (!this.vaultTip) { this.vaultTip = true; sc.app.toast([{ who: 'narr', text: 'Adrenaline. When the wave is right behind you, you find a way up.' }], false); } }
      // caught by the wave
      if (p.x < wx + 6 && this.state === 'run') this.caught(p);
    }
    // slabs: warning shadow, impact, rubble
    const lt = sc.lt;
    for (const s of this.slabs) {
      if (s.hit || lt < s.t) continue; s.hit = true; const g = this.groundAt(s.x); if (!g) continue;
      sc.fx.burst('land', s.x, g.y); for (let i = 0; i < 10; i++) sc.fx.add(s.x + (Math.random() - 0.5) * s.w, g.y - 4, (Math.random() - 0.5) * 120, -60 - Math.random() * 90, 0.7, ['#8a7a72', '#5a4a48', '#c8b0a0'][i % 3], 2, 400);
      const dist = Math.abs(me.x - s.x); if (dist < 220) { sc.app.shake(dist < 80 ? 5 : 2); Audio.sfx('land', 0.9); }
      for (const p of sc.players) if (sc.owns(p.slot) && p.state === 'ok' && Math.abs(p.x - s.x) < s.w / 2 + 4 && p.y > g.y - 40) sc.hurt(p, 1, p.x < s.x ? -1 : 1);
    }
    // rumble: louder the closer the wave
    const gap = me.x - wx; this.rumble = Math.max(0, 1 - gap / 180); if (this.state === 'run' && this.rumble > 0.55 && Math.random() < dt * 4) sc.app.shake(1 + this.rumble * 2);
    // ash and embers drifting in the air
    if (Math.random() < 0.6) sc.fx.add(sc.cam.x + Math.random() * (sc.app.VW + 40), sc.cam.y - 4, -14 - Math.random() * 10, 22 + Math.random() * 14, 3.5, Math.random() < 0.2 ? '#ff9a50' : '#b8a8a0', 1, 0);
    // the end: both heroes on the ledge
    if (this.state === 'run') {
      const act = sc.players.filter(p => sc.app.mode !== 'online' || Net.peer || sc.owns(p.slot));
      const onLedge = act.length && act.every(p => p.state === 'ok' && this.pos(p)[0] > this.ledgeX + 8);
      if (onLedge || lt > ESC.ARRIVE + 4) { this.state = 'safe'; this.safeT = 0; this.onSafe(); }
    } else this.safeT += dt;
  }
  caught(p) {
    const sc = this.sc, q = this.partner(p); this.caughtN++; sc.stats.falls++;
    sc.fx.burst('poof', p.x, p.y - 8); Audio.sfx('hurt'); sc.app.shake(4);
    this.lastCaught = { by: p.x < this.wallX + 8 ? 'wave' : 'fall', t: this.sc.lt }; if (this.lastCaught.by === 'wave') this.waveN = (this.waveN || 0) + 1;
    // solo: your AI partner never costs you hearts; it just scrambles back up beside you
    const aiPal = sc.app.mode === 'solo' && p.slot !== sc.ctrl;
    if (!aiPal) p.hp -= 1; p.inv = 1.6; p.vx = 0; p.vy = -120; p.climb = false;
    const [qx, qy] = q ? this.pos(q) : [0, 0];
    if (q && q.state === 'ok' && qx > this.wallX + 70) { p.x = qx - 14; p.y = qy; } else { const s = this.safePoint(); p.x = s.x; p.y = s.y; }
    p.safe = { x: p.x, y: p.y }; p.rx = p.x; p.ry = p.y;
    if (p.hp <= 0) { p.hp = 1; if (q && q.state === 'ok') sc.toBubble(p); }
  }
  onSafe() {
    const sc = this.sc; Audio.sfx('checkpoint'); sc.fx.burst('checkflag', this.ledgeX + 40, (this.surf[Math.floor((this.ledgeX + 40) / T)] || 200));
    Cinema.beat({ push: 0.08, fx: 0.55, fy: 0.6, slow: 0.45, slowSec: 1.4, swell: false });
    sc.app.shake(6);
    if (sc.app.mode !== 'online' || sc.host) sc.app.toast([{ who: 'sarah', text: 'Is it... done?' }, { who: 'james', text: 'Behind us, it is. Hey. Look at me. We\'re okay.' }, { who: 'narr', text: 'Behind them, the last of the old city slid into the canyon. In front of them: a road nobody had built yet.' }], false);
    setTimeout(() => { if (this.sc === sc && sc.app.scene === sc) { Cinema.release(); } }, 6000);
  }
  // spawn helper for respawnAll: a rolling checkpoint just ahead of the wave
  respawnPos() { return this.state === 'run' ? this.safePoint(110) : { x: this.ledgeX + 40, y: this.surf[Math.floor((this.ledgeX + 40) / T)] || (this.L.H - 2) * T }; }
  // camera: rides with the wave, follows a hero who runs ahead
  camX(focusX, VW) { const wx = this.wallX; if (this.state !== 'run') return focusX - VW / 2; return Math.max(wx - 58, focusX - VW * 0.7); } // auto-scroll: the wave stays on screen; a hero mid-jump past the edge stays in view
  // ---------- drawing ----------
  drawBack(g, cx, cy, VW, VH) { // between the sky and the level: fire on the horizon, smoke, and towers coming down
    const lt = this.sc.lt, t = this.sc.t, bx = cx * 0.35, hz = Math.round(VH * 0.66 - cy * 0.12);
    // the horizon burns: soft orange bands that breathe
    g.save(); g.globalCompositeOperation = 'screen';
    for (let i = 0; i < 6; i++) { g.globalAlpha = (0.16 - i * 0.022) * (0.85 + 0.15 * Math.sin(t * 1.7 + i)); g.fillStyle = i < 2 ? '#ff8a3a' : '#c8442a'; g.fillRect(0, hz - 6 - i * 9, VW, 12 + i * 4); }
    // a distant blast every few seconds (deterministic from the clock)
    const ph = lt % 9.5; if (ph < 0.9 && lt > ESC.T0) { const fx = ((Math.floor(lt / 9.5) * 173) % (VW - 60)) + 30; g.globalAlpha = (1 - ph / 0.9) * 0.5; g.fillStyle = '#ffb060'; g.beginPath(); g.ellipse(fx, hz - 14, 60, 26, 0, 0, Math.PI * 2); g.fill(); }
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
    const lt = this.sc.lt, wx = this.wallX, sx = Math.round(wx - cx);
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
    if (this.sc.titleT > 3.5) return;
    // progress strip: the cliff-edge ledge on the right, the wave and both heroes
    const w = Math.min(180, VW - safe.l - safe.r - 120), x = Math.round(VW / 2 - w / 2), y = safe.t + 6;
    const k = (v) => Math.max(0, Math.min(1, (v - this.startX) / (this.ledgeX + 40 - this.startX)));
    g.globalAlpha = 0.8; fr(g, '#1a1220', x - 2, y - 2, w + 4, 7); g.globalAlpha = 1; fr(g, '#3a2a30', x, y, w, 3);
    fr(g, '#e84a3a', x, y, Math.round(w * k(this.wallX)), 3); fr(g, '#5ad0a0', x + w - 3, y - 2, 3, 7);
    for (const p of this.sc.players) { const px = x + Math.round(w * k(this.pos(p)[0])); fr(g, p.char === 'james' ? '#6ac0ff' : '#ff8ab8', px - 1, y - 1, 3, 5); }
    if (this.state === 'run' && this.together && this.sc.t > 5) { const s = 'HAND IN HAND  +SPEED', tw = textWidth(s) + 8; g.globalAlpha = 0.85; fr(g, '#1a1220', VW / 2 - tw / 2, y + 8, tw, 11); g.globalAlpha = 1; drawText(g, s, VW / 2, y + 10, '#ff8ab8', { align: 'center' }); }
    else if (this.state === 'run' && this.rumble > 0.6 && Math.floor(this.sc.t * 4) % 2) { const s = 'RUN!', tw = textWidth(s) + 8; g.globalAlpha = 0.85; fr(g, '#1a1220', VW / 2 - tw / 2, y + 8, tw, 11); g.globalAlpha = 1; drawText(g, s, VW / 2, y + 10, '#ff9a50', { align: 'center' }); }
  }
}
