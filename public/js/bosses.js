// Seven bosses. Host simulates; guests render from packed state. Each boss has a co-op hook.
import { Audio } from './audio.js';
import { Net } from './net.js';
import { Input } from './input.js';
import { drawText } from './font.js';
import { BOSSES } from './campaign.js';
import { BOSS_LINES } from './story.js';
import { clamp } from './util.js';
import { Cinema } from './cinema.js';
// campaign order = difficulty order (BUILD_PROGRESS boss curve). Tier drives intro weight, pace and phase count.
export const BOSS_TIER = { pigeon: 1, paranoia: 2, david: 3, kingpin: 4, weight: 5, storm: 6, collapse: 7 };
const INTRO = 2.8;
const T = 16;
function px(g, c, x, y, w = 1, h = 1) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); }

class Boss {
  constructor(id, sc, hp) { this.id = id; this.sc = sc; this.def = BOSSES[id]; this.name = this.def.name; hp = this.def.hp || hp; this.hp = hp; this.max = hp; this.tier = BOSS_TIER[id] || 1; this.phases = 3; this.lastPh = 0; this.phT = 0; this.cineDone = false; this.st = 'intro'; this.t = 0; this.inv = 0; this.x = sc.L.W * T * 0.7; this.y = 120; this.dead = false; this.face = -1; this.flash = 0; this.endT = 0; }
  get W() { return this.sc.L.W * T; } get floor() { return (this.sc.L.H - 2) * T; }
  target() { return this.sc.nearestPlayer(this.x, this.y) || this.sc.players[0]; }
  hit(kind, part) {
    if (this.inv > 0 || this.dead || !this.vulnerable(part)) return;
    this.hp--; this.inv = 0.6; this.flash = 0.3; Audio.setPhase(1 - this.hp / this.max); Audio.sfx('bosshit'); this.sc.app.shake(6); this.sc.fx.burst('bossflash', this.x, this.y - 20); this.sc.hitstop = 0.08;
    this.onHit && this.onHit(part);
    if (this.hp <= 0) this.die();
  }
  die() {
    this.dead = true; this.st = 'death'; this.t = 0; Audio.sfx('bossdie'); this.sc.fx.burst('confetti', this.x, this.y - 30);
    const bl = BOSS_LINES[this.id]; if (bl) this.sc.app.toast(bl.outro, true);
  }
  update(dt, host) {
    this.t += dt; this.inv = Math.max(0, this.inv - dt); this.flash = Math.max(0, this.flash - dt);
    this.cine(dt);
    if (!host) return;
    if (this.st === 'intro') { if (this.t > INTRO) { this.st = this.firstState || 'idle'; this.t = 0; Audio.sfx('roar'); } return; }
    if (this.dead) { this.endT += dt; if (this.endT > 3.2 && !this.sc.done) { this.sc.done = true; this.sc.app.levelComplete({ ...this.sc.summary(), boss: this.id, key: this.def.key }); } return; }
    this.think(dt);
  }
  phase() { const n = this.phases, k = this.hp / this.max; for (let i = 0; i < n - 1; i++) if (k > 1 - (i + 1) / n + 1e-6) return i; return n - 1; }
  // the cinematic layer: title slam on the intro, a banner + swell on each new phase, a slow-mo beat on the kill
  cine(dt) {
    const sc = this.sc;
    if (this.st === 'intro') {
      if (!this.introOn) { this.introOn = true; Cinema.letterbox(true); }
      if (this.t > 0.42 && !this.slammed) { this.slammed = true; sc.app.shake(3 + this.tier); Audio.sfx('slam'); if (this.tier >= 4) { Audio.sfx('roar'); Cinema.swell(1.25 + this.tier * 0.03, 2); } }
      return;
    }
    if (this.introOn && !this.dead) { this.introOn = false; Cinema.letterbox(false); }
    this.phT = Math.max(0, this.phT - dt);
    const ph = this.phase(); if (!this.dead && ph > this.lastPh) { this.lastPh = ph; this.phT = 2; sc.app.shake(4 + ph); Audio.sfx('roar'); Cinema.swell(1.3, 1.6); }
    if (this.dead && !this.cineDone) {
      this.cineDone = true; const fin = this.id === 'collapse', VW = sc.app.VW, fx = clamp((this.x - (sc.camX || 0)) / VW, 0.25, 0.75);
      Cinema.beat({ push: fin ? 0.12 : 0.06, fx, fy: 0.55, slow: fin ? 0.3 : 0.45, slowSec: fin ? 2 : 1, swell: fin ? 1.45 : 1.3, hold: fin ? 4 : 2.5 });
    }
  }
  // per-boss phase names (shown on the banner); falls back to a plain count
  phaseName(i) { const n = (this.def.phaseNames || [])[i]; return n || ('PHASE ' + (i + 1)); }
  // local player vs boss
  playerContact(p, inp) {
    if (p.state !== 'ok' || this.st === 'intro' || this.dead) return;
    for (const hb of this.hurtboxes()) if (p.x + 5 > hb[0] && p.x - 5 < hb[0] + hb[2] && p.y > hb[1] && p.y - 14 < hb[1] + hb[3]) { this.sc.hurt(p, 1, p.x < hb[0] + hb[2] / 2 ? -1 : 1); return; }
    for (const wp of this.weakpoints()) {
      const [x, y, w, h, part, how] = wp; const over = p.x + 5 > x && p.x - 5 < x + w && p.y > y && p.y - 14 < y + h;
      if (!over) continue;
      if ((how === 'stomp' || how === 'any') && p.vy > 20 && p.prevY <= y + 8) { p.vy = -380; p.onGround = false; this.report('stomp', part); Audio.sfx('stomp'); return; }
      if ((how === 'punch' || how === 'any') && p.punch > 0.05) { this.report('punch', part); Audio.sfx('punch'); p.punch = 0; return; }
    }
    if (p.punch > 0.06) for (const wp of this.weakpoints()) { const [x, y, w, h, part, how] = wp; if (how === 'stomp') continue; const hx = p.x + p.face * 10; if (hx > x - 4 && hx < x + w + 4 && p.y - 7 > y - 4 && p.y - 7 < y + h + 4) { this.report('punch', part); Audio.sfx('punch'); p.punch = 0; return; } }
  }
  report(kind, part) { if (this.sc.host) this.hit(kind, part); else Net.send({ t: 'ev', e: 'bhit', k: kind, part }); }
  hurtboxes() { return []; } weakpoints() { return []; } vulnerable() { return true; }
  pack() { return { hp: this.hp, st: this.st, x: Math.round(this.x), y: Math.round(this.y), t: +this.t.toFixed(2), f: this.face, inv: this.inv > 0 ? 1 : 0, d: this.dead ? 1 : 0, ...this.extra() }; }
  extra() { return {}; }
  unpack(b) { if (b.hp < this.hp) { this.flash = 0.3; this.sc.fx.burst('bossflash', this.x, this.y - 20); } this.hp = b.hp; if (b.st !== this.st) this.t = 0; this.st = b.st; this.tx = b.x; this.ty = b.y; this.face = b.f; this.inv = b.inv ? 0.1 : 0; this.dead = !!b.d; this.unextra && this.unextra(b); if (Math.abs(this.x - b.x) > 60) { this.x = b.x; this.y = b.y; } }
  smooth(dt) { if (this.tx !== undefined && !this.sc.host) { this.x += (this.tx - this.x) * Math.min(1, dt * 12); this.y += (this.ty - this.y) * Math.min(1, dt * 12); } }
  drawHUD(g, VW, VH, safe) {
    const w = Math.min(160, VW - 120), x = Math.round(VW / 2 - w / 2), y = VH - safe.b - 14;
    drawText(g, this.name, VW / 2, y - 10, '#fff6e0', { align: 'center', outline: '#1a1220' });
    px(g, '#1a1220', x - 1, y - 1, w + 2, 7); px(g, '#4a2a3a', x, y, w, 5); const fk = this.st === 'intro' ? clamp((this.t - 1.0) / 1.4, 0, 1) : 1; /* the bar fills up during the title slam */ px(g, '#ff5a6a', x, y, Math.round(w * this.hp / this.max * fk), 5); px(g, '#ffa0a8', x, y, Math.round(w * this.hp / this.max * fk), 1);
    for (let i = 1; i < this.phases; i++) px(g, '#1a1220', x + Math.round(w * i / this.phases), y, 1, 5);
    if (this.hint && this.st !== 'intro') drawText(g, this.hint, VW / 2, y - 20, '#ffd75e', { align: 'center', outline: '#1a1220' });
    if (this.st === 'intro') this.drawTitle(g, VW, VH);
    else if (this.phT > 0) { const a = Math.min(1, this.phT * 2, (2 - this.phT) * 6); g.globalAlpha = a; const by = Math.round(VH * 0.47); px(g, '#1a1220', 0, by - 3, VW, 15); px(g, '#ff5a6a', 0, by - 3, VW, 1); px(g, '#ff5a6a', 0, by + 11, VW, 1); drawText(g, this.phaseName(this.lastPh), VW / 2, by + 1, '#fff6e0', { align: 'center' }); g.globalAlpha = 1; }
  }
  // the title slam: name crashes in (overshoot), the subtitle types under it, both slide away at the end
  drawTitle(g, VW, VH) {
    const t = this.t, k = Math.min(1, t / 0.42), out = Math.max(0, (t - (INTRO - 0.45)) / 0.45), a = 1 - out;
    const by = Math.round(VH * 0.36); g.globalAlpha = a * Math.min(1, t * 4);
    px(g, '#140c1c', 0, by - 10, VW, 38); px(g, this.tier >= 4 ? '#ff5a3a' : '#ffd75e', 0, by - 8, Math.round(VW * Math.min(1, t * 2.5)), 1); px(g, this.tier >= 4 ? '#ff5a3a' : '#ffd75e', VW - Math.round(VW * Math.min(1, t * 2.5)), by + 25, Math.round(VW * Math.min(1, t * 2.5)), 1);
    const big = k < 1 ? (k < 0.5 ? 4 : 3) : 2; // slams down 4x -> 3x -> 2x (whole steps keep the pixel font crisp)
    g.save(); g.translate(Math.round(VW / 2), by + 4); g.scale(big, big); drawText(g, this.name.toUpperCase(), 0, -6, '#fff6e0', { align: 'center', outline: '#1a1220' }); g.restore();
    if (t > 0.6) { const sub = this.def.sub || ''; const n = Math.min(sub.length, Math.floor((t - 0.6) * 40)); drawText(g, sub.slice(0, n), VW / 2, by + 17, '#c8b0d8', { align: 'center' }); }
    if (this.tier >= 4 && t > 0.42 && t < 0.6) { g.globalAlpha = (0.6 - t) * 3; px(g, '#fff8e8', 0, 0, VW, VH); }
    g.globalAlpha = 1;
  }
}

// 1) The Pigeon King: flies and drops eggs, swoops, then lands to peck. Stomp his head while he is grounded.
class PigeonKing extends Boss {
  constructor(sc) { super('pigeon', sc, 8); this.phases = 2; this.x = this.W / 2; this.y = 84; this.firstState = 'fly'; this.dir = 1; }
  think(dt) {
    const ph = this.phase();
    if (this.st === 'fly') {
      this.x += this.dir * (60 + ph * 20) * dt; this.y = 84 + Math.sin(this.t * 2) * 8; this.face = this.dir;
      if (this.x < 50 || this.x > this.W - 50) this.dir *= -1;
      if ((this.t * 10 | 0) % (14 - ph * 3) === 0 && this.t % 0.1 < dt) { this.sc.proj.push({ x: this.x, y: this.y + 10, vx: this.dir * 10, vy: 30, g: 400, life: 4, kind: 'egg' }); Audio.sfx('egg'); }
      if (this.t > 4.5 - ph) { this.st = 'swoop'; this.t = 0; const tg = this.target(); this.sx = this.x; this.sy = this.y; this.ex = clamp(tg.rx, 40, this.W - 40); Audio.sfx('cry_pigeon'); }
    } else if (this.st === 'swoop') {
      const k = Math.min(1, this.t / 0.8); this.x = this.sx + (this.ex - this.sx) * k; this.y = this.sy + (this.floor - this.sy) * k * k; this.face = Math.sign(this.ex - this.sx) || this.face;
      if (k >= 1) { this.st = 'land'; this.t = 0; this.sc.fx.burst('shockwave', this.x, this.floor); Audio.sfx('slam'); this.sc.app.shake(3); }
    } else if (this.st === 'land') {
      this.y = this.floor; if (this.t > 2.6 - ph * 0.4) { this.st = 'rise'; this.t = 0; }
    } else if (this.st === 'rise' || this.st === 'hurt') {
      this.y -= 120 * dt; if (this.y < 86) { this.st = 'fly'; this.t = 0; }
    }
  }
  onHit() { this.sc.fx.burst('feathers', this.x, this.y - 20); if (this.st === 'land' && (this.max - this.hp) % 3 === 0) { this.st = 'hurt'; this.t = 0; } }
  vulnerable() { return this.st === 'land'; }
  hurtboxes() { return this.st === 'land' ? [[this.x - 18, this.y - 22, 36, 22]] : (this.st === 'intro' ? [] : [[this.x - 16, this.y - 30, 32, 28]]); }
  weakpoints() { return this.st === 'land' ? [[this.x - 20, this.y - 40, 40, 16, 'head', 'any']] : []; }
  draw(g, cx, cy) {
    this.smooth(1 / 60); this.hint = this.st === 'land' ? 'He landed! Stomp him or shoot his head!' : '';
    const x = this.x - cx, y = this.y - cy, f = this.face, wing = Math.sin(this.t * (this.st === 'fly' ? 14 : 4)) * 6, peck = this.st === 'land' ? Math.abs(Math.sin(this.t * 6)) * 6 : 0;
    if (this.dead) { g.globalAlpha = Math.max(0, 1 - this.t / 2); }
    const fl = this.flash > 0 && Math.floor(this.t * 30) % 2;
    const body = fl ? '#ffffff' : '#8a8aa8', dk = fl ? '#ffffff' : '#5a5a78', lt = '#c8c8e0';
    px(g, dk, x - 18, y - 26, 36, 22); px(g, body, x - 16, y - 28, 32, 22); px(g, lt, x - 12, y - 24, 14, 8);
    px(g, dk, x - 6 - f * 14, y - 22 + wing, 16, 6); px(g, dk, x - f * 22 - 6, y - 18, 12, 6);
    const hx = x + f * 14, hy = y - 38 + peck;
    px(g, body, hx - 8, hy, 16, 14); px(g, '#7ac0a0', hx - 7, hy + 10, 14, 5); px(g, '#ff9a3a', hx + f * 8 - (f < 0 ? 5 : 0), hy + 5, 6, 3);
    px(g, '#ffffff', hx + f * 3 - 1, hy + 3, 4, 4); px(g, '#1a1220', hx + f * 4, hy + 4, 2, 2);
    px(g, '#ffd75e', hx - 7, hy - 6, 14, 5); px(g, '#ffd75e', hx - 7, hy - 9, 2, 3); px(g, '#ffd75e', hx - 1, hy - 10, 2, 4); px(g, '#ffd75e', hx + 5, hy - 9, 2, 3); px(g, '#e84a4a', hx - 1, hy - 5, 2, 2);
    px(g, '#ff9a3a', x - 6, y - 4, 2, 4); px(g, '#ff9a3a', x + 4, y - 4, 2, 4);
    g.globalAlpha = 1;
    if (this.st === 'land') { px(g, '#ffd75e', x - 1, y - 58, 3, 8); px(g, '#ffd75e', x - 1, y - 48, 3, 3); }
  }
}
// 2) Paranoia (11: flashlight tag): a fog of eyes at 3 AM. One of you holds the flashlight (drag / hold a finger to aim
// the beam); the other can only hit eyes that are caught in the beam (punch, stomp or boss guns). The flashlight changes
// hands at each phase. Solo: your partner holds the light and tracks the nearest open eye; you do the hitting.
const PEYES = 6, BEAM_LEN = 320;
class Paranoia extends Boss {
  constructor(sc) { super('paranoia', sc, 6); this.x = this.W / 2; this.y = 92; this.firstState = 'float'; this.shut = new Array(PEYES).fill(0); this.ba = 0; this.beamSend = 0; this.lastHolder = -1; }
  holder() { const sc = this.sc; if (sc.app.mode === 'solo') return 1 - sc.ctrl; const s = sc.players.findIndex(p => p.char && p.char.startsWith('sarah')); const si = s < 0 ? 0 : s; return this.phase() === 1 ? 1 - si : si; }
  noGun(slot) { return slot === this.holder(); }
  eyeXY(i) { const a = i / PEYES * 6.28 - this.t * 0.4; return [this.x + Math.cos(a) * 30, this.y + Math.sin(a) * 16]; }
  beamFrom() { const p = this.sc.players[this.holder()]; return p ? [p.rx, p.ry - 10] : [0, 0]; }
  inBeam(x, y, slack) { const [bx, by] = this.beamFrom(), dx = x - bx, dy = y - by, d = Math.hypot(dx, dy); if (d > BEAM_LEN || d < 4) return d < 4; let da = Math.atan2(dy, dx) - this.ba; da = Math.atan2(Math.sin(da), Math.cos(da)); return Math.abs(da) < (slack || 0.3); }
  openEyes() { const r = []; for (let i = 0; i < PEYES; i++) { if (this.shut[i] > 0) continue; const [x, y] = this.eyeXY(i); if (this.inBeam(x, y)) r.push(i); } return r; }
  playerContact(p, inp) { this._who = p.slot; super.playerContact(p, inp); }
  report(kind, part) { super.report(kind, String(part) + '|' + (this._who === undefined ? -1 : this._who)); }
  hit(kind, part0) {
    const [part, w] = String(part0).split('|'); const who = typeof this._whoSlot === 'number' ? this._whoSlot : +w;
    if (this.dead || this.inv > 0 || part[0] !== 'e') return; const i = +part.slice(1);
    if (who === this.holder() && this.sc.app.mode !== 'solo') { if (!this.nagT || this.nagT <= 0) { this.sc.app.toast([{ who: 'narr', text: 'The one holding the flashlight can\'t hit. Light it up for your partner!' }], true); this.nagT = 4; } return; }
    if (this.shut[i] > 0) return; { const [ex, ey] = this.eyeXY(i); if (!this.inBeam(ex, ey, 0.5)) return; } /* only eyes caught in the light (a little slack for network lag) */ this.shut[i] = 5; const ph0 = this.phase();
    this.hp--; this.inv = 0.5; this.flash = 0.3; Audio.setPhase(1 - this.hp / this.max); Audio.sfx('bosshit'); this.sc.app.shake(5); const [ex, ey] = this.eyeXY(i); this.sc.fx.burst('bossflash', ex, ey); this.sc.hitstop = 0.06;
    if (this.hp <= 0) { this.die(); return; }
    if (this.phase() !== ph0) { this.shut.fill(1.5); Audio.sfx('swap'); }
  }
  update(dt, host) {
    super.update(dt, host); this.nagT = (this.nagT || 0) - dt;
    const sc = this.sc, h = this.holder();
    if (h !== this.lastHolder) { if (this.lastHolder >= 0 && !this.dead) { const n = sc.players[h] && sc.players[h].char; this.swapT = 2.5; this.swapWho = n && n.startsWith('sarah') ? 'Sarah' : 'James'; } this.lastHolder = h; }
    this.swapT = Math.max(0, (this.swapT || 0) - dt);
    if (this.st === 'intro' || this.dead) return;
    // aim the beam on the holder's own phone
    if (sc.owns(h)) {
      const [bx, by] = this.beamFrom(); let tx = null, ty = null;
      if (sc.app.mode === 'solo') { let best = null, bd = 1e9; for (let i = 0; i < PEYES; i++) { if (this.shut[i] > 0) continue; const [x, y] = this.eyeXY(i); const d = Math.hypot(x - bx, y - by); if (d < bd) { bd = d; best = [x, y]; } } if (best) { tx = best[0]; ty = best[1]; } }
      else { for (const [, p] of Input.pointers) if (p.role === 'ui') { tx = p.x + sc.cam.x; ty = p.y + sc.cam.y; break; } if (tx === null && !this.aimed) { tx = this.x; ty = this.y; } }
      if (tx !== null) { this.aimed = sc.app.mode !== 'solo'; const want = Math.atan2(ty - by, tx - bx); let da = want - this.ba; da = Math.atan2(Math.sin(da), Math.cos(da)); this.ba += da * Math.min(1, dt * (sc.app.mode === 'solo' ? 3 : 14)); }
      Input.aims.length = 0;
      if (sc.app.mode === 'online') { this.beamSend -= dt; if (this.beamSend <= 0) { this.beamSend = 0.08; Net.send({ t: 'ev', e: 'beam', a: +this.ba.toFixed(3) }); } }
    }
  }
  think(dt) {
    const ph = this.phase(); for (let i = 0; i < PEYES; i++) this.shut[i] = Math.max(0, this.shut[i] - dt);
    this.x = this.W / 2 + Math.sin(this.t * 0.45) * (this.W * 0.26); this.y = 96 + Math.sin(this.t * 1.3) * 12;
    const hitter = this.sc.players[1 - this.holder()];
    if (this.t % (1.9 - ph * 0.3) < dt && hitter) { const dx = hitter.rx - this.x, dy = hitter.ry - 8 - this.y, d = Math.hypot(dx, dy) || 1; this.sc.proj.push({ x: this.x, y: this.y, vx: dx / d * (55 + ph * 12), vy: dy / d * (55 + ph * 12), life: 4, kind: 'pellet' }); Audio.sfx('shoot'); }
  }
  vulnerable() { return true; }
  hurtboxes() { return this.st === 'intro' || this.dead ? [] : [[this.x - 18, this.y - 10, 36, 20]]; }
  weakpoints() { return this.st === 'intro' || this.dead ? [] : this.openEyes().map(i => { const [x, y] = this.eyeXY(i); return [x - 7, y - 7, 14, 14, 'e' + i, 'any']; }); }
  extra() { return { sh: this.shut.map(v => v > 0 ? 1 : 0).join(''), ba: +this.ba.toFixed(3) }; }
  unextra(b) { const s = String(b.sh || ''); for (let i = 0; i < PEYES; i++) this.shut[i] = s[i] === '1' ? Math.max(this.shut[i], 0.2) : 0; if (!this.sc.owns(this.holder()) && typeof b.ba === 'number') this.ba = b.ba; }
  remoteBeam(a) { if (!this.sc.owns(this.holder()) && typeof a === 'number') this.ba = a; }
  draw(g, cx, cy) {
    this.smooth(1 / 60); const sc = this.sc, h = this.holder(), mine = sc.owns(h), solo = sc.app.mode === 'solo';
    this.hint = this.swapT > 0 ? 'Switch! ' + this.swapWho + ' has the flashlight' : solo ? 'Your partner lights the eyes. HIT the lit ones!' : mine ? 'You have the flashlight: drag to light up its eyes!' : 'Hit the eyes in the beam!';
    const x = this.x - cx, y = this.y - cy; if (this.dead) g.globalAlpha = Math.max(0, 1 - this.t / 2);
    // fog body
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + this.t * 0.6; const r = 22 + Math.sin(this.t * 2 + i) * 4; px(g, i % 2 ? '#3a2a5a' : '#4e3a78', x + Math.cos(a) * r * 1.2 - 9, y + Math.sin(a) * r * 0.6 - 9, 18, 16); }
    px(g, '#3a2a5a', x - 24, y - 12, 48, 24);
    // 3 AM: the room goes dark around the light
    if (!this.dead && this.st !== 'intro') { g.globalAlpha = 0.42; g.fillStyle = '#140a28'; g.fillRect(0, 0, sc.app.VW, sc.app.VH); g.globalAlpha = 1; }
    // the beam
    if (!this.dead && this.st !== 'intro') { const [bx0, by0] = this.beamFrom(), bx = bx0 - cx, by = by0 - cy; g.globalAlpha = 0.3; g.fillStyle = '#fff0a0'; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(this.ba - 0.3) * BEAM_LEN, by + Math.sin(this.ba - 0.3) * BEAM_LEN); g.lineTo(bx + Math.cos(this.ba + 0.3) * BEAM_LEN, by + Math.sin(this.ba + 0.3) * BEAM_LEN); g.closePath(); g.fill(); g.globalAlpha = 1; px(g, '#1a1220', bx - 3, by - 2, 7, 5); px(g, '#c8c8d8', bx - 2, by - 1, 5, 3); px(g, '#fff0a0', bx + Math.round(Math.cos(this.ba) * 3), by + Math.round(Math.sin(this.ba) * 3), 2, 2); }
    // eyes: caught in the beam = solid + hittable; in the fog = faint
    const fl = this.flash > 0 && Math.floor(this.t * 30) % 2;
    for (let i = 0; i < PEYES; i++) { const [ex0, ey0] = this.eyeXY(i), ex = ex0 - cx, ey = ey0 - cy, shut = this.shut[i] > 0, lit = !shut && this.inBeam(ex0, ey0);
      g.globalAlpha = lit ? 1 : 0.28; if (shut) { px(g, '#1a1220', ex - 4, ey, 9, 2); } else { px(g, '#1a1220', ex - 5, ey - 4, 11, 9); px(g, fl && lit ? '#ffffff' : '#fff6e0', ex - 4, ey - 3, 9, 7); px(g, '#e84a6a', ex - 1, ey - 2, 3, 4); if (lit && Math.floor(this.t * 4 + i) % 2) { px(g, '#ffd75e', ex - 7, ey - 6, 2, 2); px(g, '#ffd75e', ex + 6, ey - 6, 2, 2); } } }
    g.globalAlpha = this.dead ? Math.max(0, 1 - this.t / 2) : 1;
    px(g, '#4e3a78', x - 8, y - 6, 16, 12); px(g, '#2a1a40', x - 4, y - 3, 8, 6);
    g.globalAlpha = 1;
  }
}
// 3) Big Sal (tier 4): THE CAR - he charges; make him crash into a wall, then punch/stomp/shoot him while he is dizzy.
//  THE CRANE - a dock crane drops crates (shadow telegraph 1 s). Lure his car into a crate: he wrecks and stays dizzy longer.
//  THE CREW - rain rolls in and two of his guys walk at you (one hit drops them; they get back up after a while).
class Kingpin extends Boss {
  constructor(sc) { super('kingpin', sc, 9); this.x = this.W - 80; this.y = (sc.L.H - 2) * T; this.firstState = 'aim'; this.vx = 0; this.crates = []; this.hook = { x: this.W / 2, t: 0, drop: null }; this.crew = [0, 1].map(i => ({ x: i ? this.W - 30 : 30, up: 0, down: 4 + i * 2, f: i ? -1 : 1 })); this.cid = 0; }
  think(dt) {
    const ph = this.phase(); this.y = this.floor;
    if (this.st === 'aim') { const tg = this.target(); this.face = tg.rx > this.x ? 1 : -1; if (this.t > 1.25 - ph * 0.25) { this.st = 'charge'; this.t = 0; this.vx = this.face * (150 + ph * 35); Audio.sfx('car'); Audio.sfx('honk'); } if (ph > 0 && this.t % (1.2 - ph * 0.2) < dt) { this.sc.proj.push({ x: this.x, y: this.y - 30, vx: this.face * 70, vy: -200, g: 500, life: 3, kind: 'bag' }); } }
    else if (this.st === 'charge') {
      this.x += this.vx * dt;
      const cr = this.crates.find(c => c.land && Math.abs(c.x - (this.x + Math.sign(this.vx) * 30)) < 10);
      if (cr) { cr.dead = true; this.st = 'dizzy'; this.t = -0.8; Audio.sfx('slam'); Audio.sfx('crate'); this.sc.app.shake(7); this.sc.fx.burst('debris', cr.x, this.y - 10, { col: '#b07a3a' }); this.sc.app.toast([['sarah', 'CRASH! Right into the crate! Get him!']], true); }
      else if (this.x < 16 + 34 || this.x > this.W - 16 - 34) { this.x = clamp(this.x, 50, this.W - 50); this.st = 'dizzy'; this.t = 0; Audio.sfx('slam'); this.sc.app.shake(6); this.sc.fx.burst('debris', this.x + this.face * 30, this.y - 10, { col: '#8a8a9a' }); }
    }
    else if (this.st === 'dizzy') { if (this.t > 2.6 - ph * 0.35) { this.st = 'aim'; this.t = 0; } }
    // the crane (phase 2+): trolley tracks a player, drops a crate on a 1 s shadow
    const hk = this.hook; hk.t += dt;
    if (ph >= 1) {
      const tg = this.target(); if (!hk.drop) { hk.x += clamp(tg.rx - hk.x, -70 * dt, 70 * dt); if (hk.t > 3.4 - ph * 0.5 && this.crates.filter(c => !c.dead).length < 3) { hk.drop = { t: 0, x: Math.round(clamp(hk.x, 60, this.W - 60)) }; Audio.sfx('creak'); } }
      else { hk.drop.t += dt; if (hk.drop.t > 1) { this.crates.push({ id: this.cid++, x: hk.drop.x, y: (this.sc.L.H * T - this.sc.app.VH) + 96, vy: 0, land: false, life: 9 }); hk.drop = null; hk.t = 0; } }
    }
    for (const c of this.crates) { if (!c.land) { c.vy += 900 * dt; c.y += c.vy * dt; if (c.y >= this.floor) { c.y = this.floor; c.land = true; Audio.sfx('crate'); this.sc.app.shake(2); this.sc.fx.burst('dust', c.x, this.floor); } } else { c.life -= dt; if (c.life <= 0) c.dead = true; } }
    this.crates = this.crates.filter(c => !c.dead);
    // the crew (phase 3)
    if (ph >= 2) for (const m of this.crew) {
      if (!m.up) { m.down -= dt; if (m.down <= 0) { m.up = 1; m.x = m.f > 0 ? 30 : this.W - 30; Audio.sfx('door'); } continue; }
      const tg = this.sc.nearestPlayer(m.x, this.floor) || this.target(); m.f = tg.rx > m.x ? 1 : -1; if (Math.abs(tg.rx - m.x) > 10) m.x += m.f * 34 * dt;
    }
  }
  hit(kind, part) {
    if (part === 'g0' || part === 'g1') { const m = this.crew[+part[1]]; if (m.up) { m.up = 0; m.down = 9; Audio.sfx('hurt'); this.sc.fx.burst('stars', m.x, this.floor - 24); } return; }
    super.hit(kind, part);
  }
  onHit() { if ((this.max - this.hp) % 2 === 0) { this.st = 'aim'; this.t = -0.5; } }
  vulnerable(part) { return part === 'sal' && this.st === 'dizzy'; }
  hurtboxes() {
    const hb = this.st === 'charge' ? [[this.x - 32, this.y - 22, 64, 22]] : [];
    for (const c of this.crates) if (!c.land) hb.push([c.x - 8, c.y - 16, 16, 16]);
    if (this.phase() >= 2) for (const m of this.crew) if (m.up) hb.push([m.x - 4, this.floor - 16, 8, 16]);
    return hb;
  }
  weakpoints() {
    const w = this.st === 'dizzy' ? [[this.x - 12, this.y - 44, 24, 24, 'sal', 'any']] : [];
    if (this.phase() >= 2) this.crew.forEach((m, i) => { if (m.up) w.push([m.x - 7, this.floor - 28, 14, 12, 'g' + i, 'any']); });
    return w;
  }
  extra() { return { c: this.crates.map(c => [c.id, Math.round(c.x), Math.round(c.y), c.land ? 1 : 0]), k: [Math.round(this.hook.x), this.hook.drop ? +this.hook.drop.t.toFixed(2) : -1, this.hook.drop ? this.hook.drop.x : 0], g: this.crew.map(m => [Math.round(m.x), m.up, m.f]) }; }
  unextra(b) { this.crates = b.c.map(([id, x, y, l]) => ({ id, x, y, land: !!l })); this.hook.x = b.k[0]; this.hook.drop = b.k[1] >= 0 ? { t: b.k[1], x: b.k[2] } : null; b.g.forEach(([x, up, f], i) => { const m = this.crew[i]; m.x += (x - m.x) * 0.5; m.up = up; m.f = f; }); }
  draw(g, cx, cy) {
    this.drawDock(g, cx, cy);
    this.smooth(1 / 60); this.hint = this.st === 'dizzy' ? 'He\'s dizzy! Get him!' : this.phase() >= 2 && this.crew.some(m => m.up) ? 'Drop his crew! Then the car!' : this.phase() >= 1 && this.crates.some(c => c.land) ? 'Lure the car into a crate!' : this.st === 'aim' ? 'Dodge the car! Jump up!' : '';
    const x = this.x - cx, y = this.y - cy, f = this.face;
    if (this.dead) g.globalAlpha = Math.max(0, 1 - this.t / 2);
    const fl = this.flash > 0 && Math.floor(this.t * 30) % 2; const body = fl ? '#ffffff' : '#2a2a34';
    px(g, body, x - 32, y - 18, 64, 12); px(g, body, x - 18, y - 28, 36, 11); px(g, '#4a4a5a', x - 32, y - 18, 64, 2);
    px(g, '#a8d0e8', x - 14, y - 26, 12, 7); px(g, '#a8d0e8', x + 2, y - 26, 12, 7);
    px(g, '#ffd75e', x + f * 30 - 2, y - 15, 4, 3); px(g, '#c8c8d0', x - 32, y - 8, 64, 2);
    const wr = this.st === 'charge' ? Math.floor(this.t * 20) % 2 : 0; px(g, '#1a1a1a', x - 24, y - 8, 12, 8); px(g, '#1a1a1a', x + 12, y - 8, 12, 8); px(g, '#888', x - 20 + wr, y - 5, 3, 2); px(g, '#888', x + 16 + wr, y - 5, 3, 2);
    // Sal
    const sy = this.st === 'dizzy' ? y - 40 : y - 30; const sx = x;
    px(g, '#e0b090', sx - 7, sy, 14, 12); px(g, '#1e1e26', sx - 9, sy - 2, 18, 3); px(g, '#1e1e26', sx - 6, sy - 7, 12, 5); px(g, '#2a1b2e', sx - 5, sy + 4, 4, 2); px(g, '#2a1b2e', sx + 1, sy + 4, 4, 2); px(g, '#7a3a2a', sx - 2, sy + 9, 5, 1);
    if (this.st === 'dizzy') { px(g, '#3a3a44', sx - 8, sy + 12, 16, 10); for (let i = 0; i < 3; i++) { const a = this.t * 5 + i * 2.1; px(g, '#ffd75e', sx + Math.cos(a) * 12 - 1, sy - 10 + Math.sin(a) * 3, 3, 3); } }
    g.globalAlpha = 1;
  }
  drawDock(g, cx, cy) {
    const ph = this.phase(), VW = this.sc.app.VW, VH = this.sc.app.VH, fl = this.floor - cy;
    if (ph >= 2 && !this.dead) { g.globalAlpha = 0.5; g.fillStyle = '#9ab0d0'; for (let i = 0; i < 46; i++) { const rx = ((i * 53 + this.t * 260) % (VW + 40)) - 20, ry = ((i * 97 + this.t * 520) % (VH + 20)) - 10; g.fillRect(Math.round(rx), Math.round(ry), 1, 4); } g.globalAlpha = 1; }
    if (ph >= 1 || this.crates.length) {
      // crane rail + trolley + cable
      const R = 58, hx = Math.round(this.hook.x - cx); px(g, '#2a2430', 0, R, VW, 3); px(g, '#e8a030', 0, R, VW, 1);
      for (let i = -((Math.round(cx)) % 24); i < VW; i += 24) px(g, '#1a1620', i, R + 3, 2, 3);
      px(g, '#3a3444', hx - 8, R - 4, 16, 8); px(g, '#e8a030', hx - 8, R - 4, 16, 2);
      const d = this.hook.drop, cl = d ? 14 : 8 + Math.sin(this.t * 2) * 2; px(g, '#1a1620', hx, R + 4, 1, cl);
      px(g, '#8a8a9a', hx - 3, R + 4 + cl, 7, 3);
      if (d) { const x = Math.round(d.x - cx); px(g, '#b07a3a', x - 8, R + 4 + cl + 2, 16, 14); px(g, '#7a5020', x - 8, R + 4 + cl + 8, 16, 1); g.globalAlpha = 0.25 + 0.5 * Math.min(1, d.t); px(g, '#1a1220', x - 9, fl - 2, 18, 3); g.globalAlpha = 1; if (Math.floor(d.t * 8) % 2) drawText(g, '!', x, fl - 12, '#ffd75e', { align: 'center', outline: '#1a1220' }); }
    }
    for (const c of this.crates) { const x = Math.round(c.x - cx), y = Math.round(c.y - cy); px(g, '#1a1220', x - 9, y - 17, 18, 17); px(g, '#b07a3a', x - 8, y - 16, 16, 16); px(g, '#d09a50', x - 8, y - 16, 16, 2); px(g, '#7a5020', x - 8, y - 9, 16, 1); px(g, '#7a5020', x - 1, y - 16, 1, 16); if (c.life !== undefined && c.life < 2 && Math.floor(this.t * 8) % 2) px(g, '#1a1220', x - 8, y - 16, 16, 16); }
    if (ph >= 2) for (const m of this.crew) { if (!m.up) continue; const x = Math.round(m.x - cx), y = fl, w = Math.floor(this.t * 8) % 2;
      px(g, '#1a1220', x - 4, y - 4, 3, 4); px(g, '#1a1220', x + 1 + w, y - 4, 3, 4); px(g, '#2a2a34', x - 5, y - 17, 10, 13); px(g, '#e0b090', x - 4, y - 25, 8, 8); px(g, '#1e1e26', x - 5, y - 27, 10, 3); px(g, '#1a1220', x + m.f * 2 - 1, y - 22, 2, 1); px(g, '#c8c8d0', x + m.f * 5, y - 14, 3, 2); }
  }
}
// 4) The Weight: a rock golem. Its crystal is on top of its head: toss your friend up or use the high ledges.
class Weight extends Boss {
  constructor(sc) { super('weight', sc, 6); this.cracks = []; this.x = this.W - 100; this.y = (sc.L.H - 2) * T; this.firstState = 'walk'; this.dir = -1; }
  think(dt) {
    const ph = this.phase(); this.y = this.floor;
    if (this.st === 'walk') { this.x += this.dir * (18 + ph * 8) * dt; this.face = this.dir; if (this.x < 70 || this.x > this.W - 70) this.dir *= -1; if (this.t > 3.2 - ph * 0.5) { this.st = 'stomp'; this.t = 0; } }
    else if (this.st === 'stomp') {
      const slam = () => { Audio.sfx('slam'); this.sc.app.shake(7); this.sc.fx.burst('shockwave', this.x, this.y); this.wave = { x: this.x, t: 0 };
        for (let i = 0; i < 3 + ph * 2; i++) this.sc.proj.push({ x: 30 + Math.random() * (this.W - 60), y: -10 - i * 30, vx: 0, vy: 40, g: 300, life: 4, kind: 'rock' });
        // THE CRACKS (phase 2+): the floor splits under you (0.8 s glow, then it erupts)
        if (ph >= 1) for (const p of this.sc.players) if (p.state === 'ok') this.cracks.push({ x: Math.round(clamp(p.rx + (Math.random() - 0.5) * 24, 24, this.W - 24)), t: 0 });
        if (ph >= 2) this.cracks.push({ x: Math.round(30 + Math.random() * (this.W - 60)), t: 0 }); };
      if (this.t > 0.6 && !this.didSlam) { this.didSlam = true; slam(); }
      // THE DEBT (phase 3): it slams twice
      if (ph >= 2 && this.t > 1.25 && !this.didSlam2) { this.didSlam2 = true; slam(); }
      if (this.t > (ph >= 2 ? 1.9 : 1.4)) { this.st = 'walk'; this.t = 0; this.didSlam = false; this.didSlam2 = false; } }
    for (const c of this.cracks) { c.t += dt; if (c.t > 0.8 && !c.boom) { c.boom = true; Audio.sfx('crumble'); this.sc.fx.burst('debris', c.x, this.floor, { col: '#8a8098' }); } }
    this.cracks = this.cracks.filter(c => c.t < 1.4);
    if (this.wave) { this.wave.t += dt; if (this.wave.t > 0.9) this.wave = null; }
  }
  vulnerable() { return true; }
  hurtboxes() { const hb = [[this.x - 24, this.y - 56, 48, 56]]; if (this.wave) { const r = this.wave.t * 180; hb.push([this.wave.x - r - 6, this.y - 6, 12, 6], [this.wave.x + r - 6, this.y - 6, 12, 6]); } for (const c of this.cracks) if (c.t > 0.8 && c.t < 1.25) hb.push([c.x - 7, this.floor - 22, 14, 22]); return hb; }
  weakpoints() { return [[this.x - 14, this.y - 74, 28, 18, 'crystal', 'stomp']]; }
  extra() { return { w: this.wave ? +this.wave.t.toFixed(2) : -1, wx: this.wave ? Math.round(this.wave.x) : 0, k: this.cracks.map(c => [c.x, +c.t.toFixed(2)]) }; }
  unextra(b) { this.wave = b.w >= 0 ? { t: b.w, x: b.wx } : null; this.cracks = (b.k || []).map(([x, t]) => ({ x, t, boom: t > 0.8 })); }
  draw(g, cx, cy) {
    this.smooth(1 / 60); this.hint = this.cracks.some(c => c.t < 0.8) ? 'The floor is cracking! Move!' : 'Toss your friend onto its crystal!';
    if (!this.sc.host) for (const c of this.cracks) c.t += 1 / 60;
    for (const c of this.cracks) { const x = Math.round(c.x - cx), fy = this.floor - cy; if (c.t < 0.8) { const a = Math.floor(c.t * 10) % 2; px(g, a ? '#ff8a3a' : '#5a2a1a', x - 8, fy - 1, 16, 2); px(g, '#ff8a3a', x - 2 - Math.round(c.t * 4), fy - 2, 1, 2); px(g, '#ff8a3a', x + 2 + Math.round(c.t * 4), fy - 2, 1, 2); } else if (c.t < 1.25) { const h = Math.min(22, (c.t - 0.8) * 140); px(g, '#4a4258', x - 6, fy - h, 12, h); px(g, '#8a8098', x - 4, fy - h, 3, h); px(g, '#ffb050', x - 1, fy - h - 2, 2, 3); } }
    const x = this.x - cx, y = this.y - cy, st = this.st === 'stomp' ? Math.min(1, this.t / 0.6) : 0;
    if (this.dead) g.globalAlpha = Math.max(0, 1 - this.t / 2);
    const fl = this.flash > 0 && Math.floor(this.t * 30) % 2; const r1 = fl ? '#ffffff' : '#6a6070', r2 = '#4a4258', r3 = '#8a8098';
    const bob = this.st === 'walk' ? Math.abs(Math.sin(this.t * 3)) * 2 : 0;
    px(g, r2, x - 22, y - 16, 14, 16); px(g, r2, x + 8, y - 16, 14, 16);
    px(g, r1, x - 26, y - 56 + bob, 52, 42); px(g, r3, x - 24, y - 56 + bob, 48, 3); px(g, r2, x - 26, y - 20 + bob, 52, 4);
    px(g, '#5aa070', x - 20, y - 57 + bob, 12, 3); px(g, '#5aa070', x + 6, y - 57 + bob, 8, 2);
    const ay = this.st === 'stomp' ? -14 * st : 0; px(g, r1, x - 38, y - 48 + ay + bob, 12, 26); px(g, r1, x + 26, y - 48 + ay + bob, 12, 26);
    px(g, '#ffb050', x - 12, y - 44 + bob, 6, 4); px(g, '#ffb050', x + 6, y - 44 + bob, 6, 4); px(g, '#1a1220', x - 8, y - 34 + bob, 16, 3);
    // crystal
    const cg = this.inv > 0 ? '#ffffff' : '#7ae0ff'; px(g, cg, x - 6, y - 70 + bob, 12, 14); px(g, '#d0f8ff', x - 4, y - 68 + bob, 3, 6); px(g, '#3a90c0', x + 3, y - 62 + bob, 3, 6); px(g, cg, x - 2, y - 74 + bob, 4, 4);
    if (this.wave) { const r = this.wave.t * 180; const wx = this.wave.x - cx; px(g, '#c8b8a8', wx - r - 6, y - 6, 12, 6); px(g, '#c8b8a8', wx + r - 6, y - 6, 12, 6); }
    g.globalAlpha = 1;
  }
}
// 5) The Storm, THE DISTANCE BETWEEN US (ch8, Jim's call: it closes the split screen). It opens as a true split screen:
//    a wall of storm down the middle, James on his half, Sarah on hers, each under their own half of the cloud. You fight
//    alone: lightning marks follow YOU, your half of the cloud dips on its own clock (phase 1) or when you lure a strike
//    onto YOUR rod (phase 2). Downed? Nobody can reach you, so you get yourself back up. When the last phase hits, the
//    wall collapses (slow-mo, white flash, the two clouds slam into one) and the screen becomes one: ONE SKY. Together
//    now: marks on both of you, both rods must be charged to drag the eye down. Slow-mo kill as every boss.
class Storm extends Boss {
  constructor(sc) {
    super('storm', sc, 11); this.x = this.W / 2; this.y = 90; this.firstState = 'drift'; this.strikes = []; this.rods = [0.2, 0.8].map(k => ({ x: Math.round(this.W * k), ch: 0 })); this.arc = 0;
    this.split = true; this.mergeT = -1; this.wallX = this.W / 2;
    this.c = [0, 1].map(i => ({ x: this.W * (0.25 + i * 0.5), y: 88, st: 'drift', t: i * 1.3, tx: 0, ty: 0 }));
    for (const p of sc.players) if (this.sideOf(p) === 1) { p.x = p.rx = this.W - 4 * 16 - (p.slot ? 0 : 14); p.safe = { x: p.x, y: p.y }; p.face = -1; }
  }
  sideOf(p) { return p && p.char === 'sarah' ? 1 : 0; }
  // the camera split: k 0 = two halves, 1 = one screen; crack builds as the wall weakens
  splitView() { if (this.mergeT < 0) return this.split ? { k: 0, crack: this.phase() >= 1 ? 0.5 : 0 } : null; const k = clamp((this.mergeT - 0.7) / 0.9, 0, 1); return k >= 1 ? null : { k, crack: 1 + this.mergeT * 2 }; }
  clampPlayer(p) { if (!this.split) return; const side = this.sideOf(p), m = 7; if (side === 0 && p.x > this.wallX - m) { p.x = this.wallX - m; if (p.vx > 0) p.vx = 0; } if (side === 1 && p.x < this.wallX + m) { p.x = this.wallX + m; if (p.vx < 0) p.vx = 0; } }
  onRespawn() { for (const p of this.sc.players) if (this.split && this.sideOf(p) === 1) { p.x = p.rx = this.W - 64 - (p.slot ? 0 : 14); p.safe = { x: p.x, y: p.y }; } }
  aiGoal(p) { if (!this.split) return null; const side = this.sideOf(p), lo = side ? this.W / 2 + 14 : 14, hi = side ? this.W - 14 : this.W / 2 - 14;
    const mark = this.strikes.find(s => s.side === side && s.t < 0.95 && Math.abs(s.x - p.x) < 22); if (mark) return clamp(p.x + (p.x < mark.x ? -46 : 46), lo, hi); // dodge
    const c = this.c[side]; return clamp(c.st === 'dip' ? c.x : lo + (hi - lo) / 2 + Math.sin(this.t * 0.5 + side) * (hi - lo) * 0.3, lo, hi); }
  playerOn(side) { return this.sc.players.find(p => this.sideOf(p) === side && p.state === 'ok') || null; }
  think(dt) {
    const ph = this.phase();
    for (const s of this.strikes) s.t += dt; this.strikes = this.strikes.filter(s => s.t < 1.3);
    // THE WALL FALLS: the last phase begins
    if (this.split && ph >= 2 && this.mergeT < 0) { this.mergeT = 0; this.rods.forEach(r => r.ch = 0); this.st = 'merge'; this.t = 0; this.strikes = []; this.sc.wind = 0; Audio.sfx('thunder'); Audio.sfx('roar'); this.sc.app.shake(8); this.sc.flash = 0.35;
      Cinema.beat({ push: 0.07, fx: 0.5, fy: 0.45, slow: 0.4, slowSec: 1.2, swell: 1.4, hold: 2.2 });
      this.sc.app.toast([{ who: 'narr', text: 'The wall between them came down. Same storm. One sky.' }], true); }
    if (this.mergeT >= 0 && this.st === 'merge') {
      this.mergeT += dt; const k = clamp(this.mergeT / 1.6, 0, 1);
      for (const c of this.c) { c.x += (this.W / 2 - c.x) * Math.min(1, dt * 3); c.y += (84 - c.y) * Math.min(1, dt * 3); }
      if (this.mergeT > 0.9 && this.split) { this.split = false; Audio.sfx('thunder'); this.sc.flash = 0.3; this.sc.fx.burst('lightning', this.W / 2, this.floor); }
      this.x = this.W / 2; this.y = 84;
      if (k >= 1 && this.mergeT > 2.4) { this.st = 'drift'; this.t = 0; this.sc.app.toast([['sarah', 'Hi.'], ['james', 'Hi. Rods. Both of them. Together this time.']], true); }
      return;
    }
    if (this.split) return this.thinkSplit(dt, ph);
    // ONE SKY (together): the classic storm, marks on both of you, both rods to drag it down
    if (this.st === 'drift') {
      this.x = this.W / 2 + Math.sin(this.t * 0.7) * this.W * 0.35; this.y = 90 + Math.sin(this.t * 1.7) * 6;
      if (this.t % 0.9 < dt) { const tg = this.target(); this.strikes.push({ x: Math.round(tg.rx + (Math.random() - 0.5) * 40), t: 0 }); const o = this.sc.players.find(p => p !== tg && p.state === 'ok'); if (o) this.strikes.push({ x: Math.round(o.rx + (Math.random() - 0.5) * 60), t: -0.25 }); }
      this.sc.wind = Math.sin(this.t * 0.8) * 45;
      if (this.t > 11) { this.st = 'dip'; this.t = 0; this.sc.wind = 0; }
    } else if (this.st === 'dip') { this.y = Math.min(122, this.y + 80 * dt); if (this.t > 4.5) { this.st = 'drift'; this.t = 0; } }
    for (const s of this.strikes) if (s.t > 0 && s.t < 0.5 && !s.rod) { const r = this.rods.find(r => Math.abs(r.x - s.x) < 30); if (r) { s.x = r.x; s.rod = 1; } }
    this.boom();
    if (this.rods.every(r => r.ch) && this.st === 'drift') { this.rods.forEach(r => r.ch = 0); this.arc = 0.8; this.st = 'dip'; this.t = -0.6; this.sc.wind = 0; Audio.sfx('thunder'); this.sc.app.shake(6); this.sc.app.toast([['james', 'Both rods! It\'s coming down! NOW!']], true); }
    this.c.forEach(c => { c.x = this.x; c.y = this.y; c.st = this.st; });
  }
  // THE DISTANCE / THE RODS (alone): each half of the cloud hunts its own player on its own half
  thinkSplit(dt, ph) {
    this.c.forEach((c, i) => {
      c.t += dt; const lo = i ? this.W / 2 : 0, cx0 = lo + this.W / 4, me = this.playerOn(i);
      if (c.st === 'drift') {
        c.x = cx0 + Math.sin(c.t * 0.8 + i * 1.7) * this.W * 0.14; c.y = 88 + Math.sin(c.t * 1.7 + i) * 5;
        if (me && c.t % (1.35 - ph * 0.2) < dt) this.strikes.push({ x: Math.round(clamp(me.rx + (Math.random() - 0.5) * 40, lo + 10, lo + this.W / 2 - 10)), t: 0, side: i });
        if (ph === 0 && c.t > 6.5 + i * 0.8) { c.st = 'dip'; c.t = 0; Audio.sfx('wind'); }
        // THE RODS: the rod on your half charges when a mark lands on it, and your half of the cloud comes down
        if (ph >= 1 && this.rods[i].ch) { this.rods[i].ch = 0; c.st = 'dip'; c.t = -0.4; c.arc = 0.8; Audio.sfx('thunder'); this.sc.app.shake(4); }
        if (ph >= 1 && c.t > 14) { c.st = 'dip'; c.t = 0; } // never stuck: it dips on its own eventually
      } else if (c.st === 'dip') { c.y = Math.min(122, c.y + 80 * dt); if (c.t > 4.2) { c.st = 'drift'; c.t = 0; } }
      if (c.arc > 0) c.arc -= dt;
    });
    if (ph >= 1) for (const s of this.strikes) if (s.t > 0 && s.t < 0.5 && !s.rod) { const r = this.rods[s.side]; if (r && Math.abs(r.x - s.x) < 30) { s.x = r.x; s.rod = 1; } }
    this.sc.wind = Math.sin(this.t * 0.8) * (25 + ph * 10);
    this.boom();
    this.x = (this.c[0].x + this.c[1].x) / 2; this.y = Math.min(this.c[0].y, this.c[1].y); this.st = this.c.some(c => c.st === 'dip') ? 'splitdip' : 'drift';
  }
  boom() { for (const s of this.strikes) if (s.t > 0.9 && !s.boom) { s.boom = true; Audio.sfx('thunder'); this.sc.flash = 0.1; this.sc.fx.burst('lightning', s.x, this.floor); const r = s.rod && this.rods.find(r => r.x === s.x); if (r && !r.ch) { r.ch = 1; Audio.sfx('zap'); } } if (this.arc > 0) this.arc -= 1 / 60; }
  update(dt, host) { super.update(dt, host); if (!host) { if (this.mergeT >= 0) this.mergeT += dt; for (const s of this.strikes) s.t += dt; this.smooth(dt); for (const c of this.c) if (c.tx) { c.x += (c.tx - c.x) * Math.min(1, dt * 12); c.y += (c.ty - c.y) * Math.min(1, dt * 12); } } }
  onHit(part) {
    if (this.split) { const i = part === 'eye1' ? 1 : 0, c = this.c[i]; c.hits = (c.hits || 0) + 1; if (c.hits % 2 === 0) { c.st = 'drift'; c.t = 0; } return; }
    if ((this.max - this.hp) % 3 === 0) { this.st = 'drift'; this.t = 0; }
  }
  vulnerable(part) { if (this.st === 'merge') return false; if (this.split) { const c = this.c[part === 'eye1' ? 1 : 0]; return c.st === 'dip'; } return this.st === 'dip'; }
  hurtboxes() { const hb = this.strikes.filter(s => s.t > 0.9 && s.t < 1.2).map(s => [s.x - 6, 0, 12, this.floor + 4]);
    if (this.split) { for (const c of this.c) if (c.st !== 'dip') hb.push([c.x - 20, c.y - 12, 40, 20]); } else if (this.st !== 'dip' && this.st !== 'merge') hb.push([this.x - 28, this.y - 14, 56, 24]); return hb; }
  weakpoints() { if (this.split) return this.c.map((c, i) => c.st === 'dip' ? [c.x - 24, c.y - 18, 48, 20, 'eye' + i, 'any'] : null).filter(Boolean); return this.st === 'dip' ? [[this.x - 30, this.y - 20, 60, 22, 'eye', 'any']] : []; }
  // solo partner / gun aim: only at the cloud on that player's half while the wall stands
  aimFor(slot) { if (!this.split) return null; const p = this.sc.players[slot]; const side = this.sideOf(p); return this.weakpoints().filter(w => w[4] === 'eye' + side); }
  extra() { return { s: this.strikes.map(s => [s.x, +s.t.toFixed(2)]), w: Math.round(this.sc.wind), r: this.rods.map(r => r.ch), a: +this.arc.toFixed(2), sp: this.split ? 1 : 0, mt: +this.mergeT.toFixed(2), c: this.c.map(c => [Math.round(c.x), Math.round(c.y), c.st === 'dip' ? 1 : 0, +(c.arc || 0).toFixed(2)]) }; }
  unextra(b) { this.strikes = b.s.map(([x, t]) => ({ x, t, boom: t > 0.9 })); this.sc.wind = b.w; (b.r || []).forEach((c, i) => this.rods[i].ch = c); this.arc = b.a || 0;
    const was = this.split; this.split = !!b.sp; if (b.mt >= 0 && this.mergeT < 0) { Cinema.beat({ push: 0.07, fx: 0.5, fy: 0.45, slow: 0.4, slowSec: 1.2, swell: 1.4, hold: 2.2 }); Audio.sfx('thunder'); this.sc.flash = 0.35; } this.mergeT = b.mt == null ? -1 : b.mt; if (was && !this.split) this.sc.flash = 0.3;
    (b.c || []).forEach((q, i) => { const c = this.c[i]; c.tx = q[0]; c.ty = q[1]; c.st = q[2] ? 'dip' : 'drift'; c.arc = q[3]; if (Math.abs(c.x - q[0]) > 60) { c.x = q[0]; c.y = q[1]; } }); }
  drawCloud(g, x, y, sc, fl, t, dip) {
    const c = fl ? '#ffffff' : '#4a4e68', c2 = '#6a6e88', n = sc < 1 ? 5 : 7, s = Math.round(18 * sc);
    for (let i = 0; i < n; i++) { const ox = (i - (n - 1) / 2) * Math.round(10 * sc), oy = Math.sin(t * 2 + i) * 3; px(g, i % 2 ? c : c2, x + ox - s / 2, y - 14 + oy, s, s); }
    const w = Math.round(68 * sc); px(g, c, x - w / 2, y - 6, w, 14); px(g, '#2a2e40', x - w / 2 + 4, y + 6, w - 8, 3);
    px(g, '#fff6e0', x - 8, y - 6, 16, 8); px(g, dip ? '#ff5a6a' : '#4a7ad0', x - 3, y - 5, 6, 6); px(g, '#1a1220', x - 1, y - 3, 2, 2);
    if (dip) { const a = 0.4 + Math.sin(t * 10) * 0.25; g.globalAlpha *= a; px(g, '#ffd75e', x - 12, y - 9, 24, 1); px(g, '#ffd75e', x - 12, y + 3, 24, 1); g.globalAlpha /= a; }
  }
  draw(g, cx, cy) {
    const ph = this.phase();
    this.hint = this.st === 'merge' ? '' : this.split ? (this.c.some((c, i) => c.st === 'dip') ? 'Your half dipped low! Hit the eye!' : ph >= 1 ? 'Lure the lightning onto YOUR rod!' : 'Alone on your half. Dodge the marks!') : this.st === 'dip' ? 'It dipped low! Hit the eye - together!' : 'Lure the lightning onto BOTH rods!';
    { const fy = this.floor - cy; for (const r of this.rods) { const x = Math.round(r.x - cx), live = ph >= 1; px(g, '#1a1220', x - 5, fy - 4, 10, 4); px(g, '#5a5e70', x - 1, fy - 42, 3, 40); px(g, '#8a8ea8', x - 1, fy - 42, 1, 40); px(g, live ? '#c8a050' : '#5a5e70', x - 3, fy - 46, 7, 4); if (r.ch) { const f = Math.floor(this.t * 14) % 2; px(g, f ? '#ffffe0' : '#7ae0ff', x - 4, fy - 48, 9, 7); g.globalAlpha = 0.3; px(g, '#7ae0ff', x - 9, fy - 52, 19, 16); g.globalAlpha = 1; } }
      const arcs = this.split ? this.c.map((c, i) => c.arc > 0 ? [this.rods[i], c] : null).filter(Boolean) : this.arc > 0 ? this.rods.map(r => [r, this]) : [];
      if (arcs.length) { g.lineCap = 'square'; for (const [lw, col] of [[3, 'rgba(122,224,255,0.45)'], [1, '#ffffe0']]) { g.strokeStyle = col; g.lineWidth = lw; for (const [r, tg] of arcs) { const x0 = r.x - cx + 0.5, y0 = fy - 46, tx = tg.x - cx, ty = tg.y - cy; g.beginPath(); g.moveTo(x0, y0); for (let i = 1; i <= 9; i++) { const q = i / 9, j = i < 9 ? (Math.sin(this.t * 60 + i * 7 + r.x) * 6) : 0; g.lineTo(Math.round(x0 + (tx - x0) * q + j) + 0.5, Math.round(y0 + (ty - y0) * q + j * 0.4) + 0.5); } g.stroke(); } } g.lineWidth = 1; } }
    // the wall of storm down the middle (world space: the seam each half's camera stops at)
    if (this.split || (this.mergeT >= 0 && this.mergeT < 1.6)) { const wx = Math.round(this.wallX - cx), a = this.split ? 0.55 : Math.max(0, 1 - this.mergeT); g.globalAlpha = a * 0.5; px(g, '#2a3050', wx - 6, 0, 12, this.floor - cy); g.globalAlpha = a; for (let y = 0; y < this.floor - cy; y += 5) { const j = Math.round(Math.sin(y * 0.4 + this.t * 11) * 2); px(g, (Math.floor(this.t * 10 + y) % 4) ? '#9ab8e8' : '#ffffe0', wx - 1 + j, y, 2, 5); } g.globalAlpha = 1; }
    for (const s of this.strikes) { const sx = s.x - cx; const top = (this.split && s.side != null ? this.c[s.side].y : this.y) - cy; if (s.t < 0.9) { if (Math.floor(s.t * 12) % 2) { px(g, '#ffff80', sx - 6, this.floor - cy - 2, 12, 2); px(g, '#ffff80', sx - 1, this.floor - cy - 8, 2, 4); } } else if (s.t < 1.2) { let yy = top; let xx = sx; g.fillStyle = '#ffffe0'; while (yy < this.floor - cy) { const nx = xx + (Math.sin(yy * 1.3 + s.x) * 4); g.fillRect(Math.round(Math.min(xx, nx)), Math.round(yy), Math.max(2, Math.abs(nx - xx)), 6); xx = nx; yy += 6; } } }
    if (this.dead) g.globalAlpha = Math.max(0, 1 - this.t / 2);
    const fl = this.flash > 0 && Math.floor(this.t * 30) % 2;
    if (this.split || (this.st === 'merge' && this.mergeT < 1.6)) this.c.forEach((c, i) => this.drawCloud(g, Math.round(c.x - cx), Math.round(c.y - cy), 0.72, fl, this.t + i, c.st === 'dip'));
    else this.drawCloud(g, Math.round(this.x - cx), Math.round(this.y - cy), 1, fl, this.t, this.st === 'dip');
    if (!this.sc._dup && this.st !== 'dip' && this.st !== 'splitdip' && Math.random() < 0.2) this.sc.fx.add(this.x + (Math.random() - 0.5) * 60, this.y + 8, 0, 120, 0.4, '#a8b8d8', 1);
    g.globalAlpha = 1;
  }
}
// 6) The Collapse: a giant overgrown machine. Two hands slam; stomp each hand while it is stuck. When BOTH hands are down, the core opens.
class Collapse extends Boss {
  constructor(sc) {
    super('collapse', sc, 9); this.x = this.W - 70; this.y = (sc.L.H - 2) * T; this.firstState = 'fight';
    this.hands = [0, 1].map(i => ({ x: this.W * (0.3 + i * 0.25), y: 102, st: 'hover', t: i * 1.5, off: 0 }));
    this.core = 0; this.phases = 4; this.roots = [0, 1].map(i => ({ x: i ? this.W - 120 : 26, cut: 0 }));
  }
  think(dt) {
    const ph = this.phase();
    this.hands.forEach((h, i) => {
      h.t += dt;
      if (h.st === 'hover') { const tg = this.sc.players[i] && this.sc.players[i].state === 'ok' ? this.sc.players[i] : this.target(); h.x += (clamp(tg.rx, 30, this.W - 110) - h.x) * Math.min(1, dt * 1.5); h.y = 102 + Math.sin(h.t * 2) * 6; if (h.t > 3 - ph * 0.4) { h.st = 'warn'; h.t = 0; } }
      else if (h.st === 'warn') { if (h.t > 0.7) { h.st = 'slam'; h.t = 0; } }
      else if (h.st === 'slam') { h.y = Math.min(this.floor - 14, h.y + 420 * dt); if (h.y >= this.floor - 14) { h.st = 'stuck'; h.t = 0; Audio.sfx('slam'); this.sc.app.shake(5); this.sc.fx.burst('shockwave', h.x, this.floor); } }
      else if (h.st === 'stuck') { if (h.t > 2.4) { h.st = 'rise'; h.t = 0; } }
      else if (h.st === 'off') { if (h.t > 6 && this.core <= 0) { h.st = 'rise'; h.t = 0; } }
      else if (h.st === 'rise') { h.y -= 100 * dt; if (h.y <= 102) { h.st = 'hover'; h.t = 0; } }
    });
    if (this.core > 0) { this.core -= dt; if (this.core <= 0) this.hands.forEach(h => { if (h.st === 'off') { h.st = 'rise'; h.t = 0; } }); }
    else if (ph < 3 && this.hands.every(h => h.st === 'off')) { this.core = 5; Audio.sfx('roar'); }
    // THE ROOTS (final phase): the core is sealed by two vine anchors at the edges; cut both within 3 s of each other
    for (const r of this.roots) if (r.cut > 0) { r.cut -= dt; if (r.cut <= 0 && this.core <= 0) { r.cut = 0; Audio.sfx('swap'); } }
    if (ph >= 3 && this.core <= 0 && this.roots.every(r => r.cut > 0)) { this.core = 6; this.roots.forEach(r => r.cut = 6.5); Audio.sfx('roar'); this.sc.app.shake(8); this.sc.app.toast([['sarah', 'Roots are cut! Its heart is open!']], true); }
    // THE DUST (phase 3+): the ruin comes down around you
    if (ph >= 2 && this.t % (2.2 - (ph - 2) * 0.5) < dt) for (let i = 0; i < 2; i++) this.sc.proj.push({ x: 30 + Math.random() * (this.W - 80), y: -10 - i * 40, vx: 0, vy: 30, g: 260, life: 4, kind: 'rock' });
    if (ph > 0 && this.t % (2.4 - ph * 0.5) < dt) { const tg = this.target(); const dx = tg.rx - (this.x - 20), dy = tg.ry - 8 - (this.y - 70), d = Math.hypot(dx, dy) || 1; this.sc.proj.push({ x: this.x - 20, y: this.y - 70, vx: dx / d * 80, vy: dy / d * 80, life: 4, kind: 'bolt' }); Audio.sfx('zap'); }
  }
  hit(kind, part) {
    if (part === 'v0' || part === 'v1') { const r = this.roots[+part[1]]; if (this.phase() >= 3 && r.cut <= 0 && this.core <= 0) { r.cut = 3; Audio.sfx('chomp'); this.sc.fx.burst('debris', r.x, this.floor - 20, { col: '#3a7e36' }); } return; }
    if (part === 'h0' || part === 'h1') { const h = this.hands[+part[1]]; if (h.st === 'stuck') { h.st = 'off'; h.t = 0; Audio.sfx('bosshit'); this.sc.fx.burst('debris', h.x, h.y, { col: '#8a8a7a' }); } return; }
    super.hit(kind, part);
  }
  onHit() { if ((this.max - this.hp) % 3 === 0) { this.core = 0.01; } }
  vulnerable(part) { return part === 'core' && this.core > 0; }
  hurtboxes() { const hb = []; for (const h of this.hands) if (h.st === 'slam' || h.st === 'hover' || h.st === 'warn' || h.st === 'rise') hb.push([h.x - 14, h.y - 10, 28, 20]); return hb; }
  weakpoints() { const w = []; this.hands.forEach((h, i) => { if (h.st === 'stuck') w.push([h.x - 14, h.y - 14, 28, 12, 'h' + i, 'stomp']); }); if (this.core > 0) w.push([this.x - 30, this.y - 40, 26, 30, 'core', 'any']); if (this.phase() >= 3 && this.core <= 0) this.roots.forEach((r, i) => { if (r.cut <= 0) w.push([r.x - 8, this.floor - 34, 16, 34, 'v' + i, 'any']); }); return w; }
  extra() { return { h: this.hands.map(h => [Math.round(h.x), Math.round(h.y), h.st]), c: +this.core.toFixed(2), r: this.roots.map(r => +r.cut.toFixed(1)) }; }
  unextra(b) { b.h.forEach((a, i) => { const h = this.hands[i]; h.x += (a[0] - h.x) * 0.5; h.y += (a[1] - h.y) * 0.5; if (h.st !== a[2]) h.t = 0; h.st = a[2]; }); this.core = b.c; (b.r || []).forEach((c, i) => this.roots[i].cut = c); }
  draw(g, cx, cy) {
    this.smooth(1 / 60); const ph = this.phase(); this.hint = this.core > 0 ? (ph >= 3 ? 'Its heart is open! Finish it!' : 'The core is open! Hit it!') : ph >= 3 ? (this.roots.some(r => r.cut > 0) ? 'The other root! Quick!' : 'Cut BOTH roots at the edges - together!') : 'Stomp the stuck hands - both at once!';
    { const fy = this.floor - cy, VW = this.sc.app.VW, VH = this.sc.app.VH;
      if (ph >= 2 && !this.dead) { const h = 18 + Math.sin(this.t * 0.8) * 6 + (ph - 2) * 10; for (let i = 0; i < 4; i++) { g.globalAlpha = 0.07 + i * 0.03; g.fillStyle = '#c8b898'; g.fillRect(0, Math.round(fy - h + i * h / 4), VW, VH); } g.globalAlpha = 1; for (let i = 0; i < 14; i++) { const dx = ((i * 71 + this.t * (14 + i % 3 * 6)) % (VW + 20)) - 10, dy = fy - 8 - ((i * 37 + this.t * 9) % 70); px(g, '#d8c8a8', dx, dy, 1, 1); } }
      if (ph >= 3) for (const r of this.roots) { const x = Math.round(r.x - cx), cut = r.cut > 0, sway = Math.round(Math.sin(this.t * 2 + r.x) * 2);
        if (!cut) { px(g, '#2a5a26', x - 6, fy - 34, 12, 34); px(g, '#3a7e36', x - 4 + sway, fy - 34, 4, 34); px(g, '#5fb04a', x + 1 - sway, fy - 30, 2, 26); for (let k = 0; k < 4; k++) px(g, '#5fb04a', x - 8 + (k % 2) * 13, fy - 30 + k * 7, 4, 3); px(g, '#ff9a3a', x - 1, fy - 20, 3, 3); }
        else { px(g, '#2a5a26', x - 6, fy - 8, 12, 8); px(g, '#5fb04a', x - 4, fy - 9, 8, 2); }
        // the vine runs from the anchor to the machine's core
        g.globalAlpha = cut ? 0.25 : 0.8; g.fillStyle = '#3a7e36'; const tx = this.x - 20 - cx, ty = this.y - 30 - cy; for (let k = 0; k <= 16; k++) { const q = k / 16; g.fillRect(Math.round(x + (tx - x) * q), Math.round(fy - 30 + (ty - fy + 30) * q - Math.sin(q * Math.PI) * 18), 2, 2); } g.globalAlpha = 1; } }
    const x = this.x - cx, y = this.y - cy; if (this.dead) g.globalAlpha = Math.max(0, 1 - this.t / 2);
    const fl = this.flash > 0 && Math.floor(this.t * 30) % 2; const m = fl ? '#ffffff' : '#7a786e', m2 = '#5a584e', moss = '#5fb04a';
    px(g, m2, x - 40, y - 150, 90, 150); px(g, m, x - 36, y - 146, 82, 140);
    for (let i = 0; i < 8; i++) { px(g, moss, x - 36 + i * 11, y - 150, 7, 4 + (i % 3) * 3); px(g, '#3a7e36', x - 34 + i * 11, y - 140, 1, 10 + (i * 7) % 30); }
    px(g, '#2a2830', x - 26, y - 120, 16, 10); px(g, '#2a2830', x + 6, y - 120, 16, 10); const eyeC = this.core > 0 ? '#ff5a3a' : '#ff9a3a'; px(g, eyeC, x - 21, y - 117, 6, 4); px(g, eyeC, x + 11, y - 117, 6, 4);
    px(g, '#2a2830', x - 34, y - 46, 30, 40); if (this.core > 0) { const pulse = Math.sin(this.t * 10) > 0; px(g, pulse ? '#ff8a5a' : '#ffd75e', x - 28, y - 38, 18, 24); px(g, '#fff6e0', x - 22, y - 32, 6, 8); } else { px(g, '#5a584e', x - 30, y - 42, 22, 32); px(g, '#3a3830', x - 20, y - 42, 2, 32); }
    for (const h of this.hands) {
      const hx = h.x - cx, hy = h.y - cy; const off = h.st === 'off'; const hc = off ? '#4a4a44' : (fl ? '#ffffff' : '#8a887e');
      if (h.st === 'warn' || h.st === 'hover') { g.globalAlpha = h.st === 'warn' ? 0.6 : 0.25; px(g, '#1a1220', hx - 14, this.floor - cy - 2, 28, 2); g.globalAlpha = this.dead ? Math.max(0, 1 - this.t / 2) : 1; }
      px(g, hc, hx - 14, hy - 10, 28, 18); for (let k = 0; k < 4; k++) px(g, hc, hx - 13 + k * 7, hy + 8, 5, 6); px(g, moss, hx - 12, hy - 12, 10, 3); px(g, off ? '#2a2a2a' : '#ffb050', hx - 3, hy - 4, 6, 4);
      if (h.st === 'stuck' && Math.floor(this.t * 6) % 2) drawText(g, 'STOMP!', hx, hy - 26, '#ffd75e', { align: 'center', outline: '#1a1220' });
    }
    g.globalAlpha = 1;
  }
}

// 7) David, "Team" Leader at Brooke Team (a parody): preaches teamwork, practices none of it. 26a: this is SARAH's fight.
// Sarah does the heavy lifting; James supports (in solo you play Sarah and James is the helper).
//  P1 "TEAMWORK!": posters fly at Sarah. Only SARAH punches them back (each one that lands = 1 hit). James blocks:
//     stay close to her and his clipboard eats the reply-all paper storm; his punch swats posters away; every so often
//     he brings her a coffee (+1 heart).
//  P2 "EXCELLENCE!": he climbs his trophy podium. James gives her a BOOST (Sarah stands on his head, boost = A) and
//     Sarah kicks the three Employee-of-the-Month trophies off (1 hit each). James punches the interns he sends.
//  P3 "Per my last email": his ego balloon inflates. Sarah types her resignation on the giant keyboard (stand on the
//     glowing key + A): I-Q-U-I-T, then SEND. James swats his paper planes. SEND pops the balloon.
const WORDS = ['SYNERGY!', 'EXCELLENCE!', 'TEAMWORK!', 'HUSTLE!', 'CIRCLE BACK!', 'PER MY EMAIL', 'BE A LEADER!'];
export { WORDS as DAVID_WORDS };
const KEYS = ['I', 'Q', 'U', 'I', 'T'];
class David extends Boss {
  constructor(sc) {
    super('david', sc, 7); this.x = this.W * 0.74; this.y = this.floor; this.firstState = 'p1'; this.say = ''; this.sayT = 0; this.wi = 0;
    this.cf = 0; this.coffeeT = 6; this.cg = 0; this.lastCg = 0; this.tr = [1, 1, 1]; this.typed = 0; this.ego = 0; this.nagT = 0; this.boardT = 0;
    this.sSlot = Math.max(0, sc.players.findIndex(p => p.char && p.char.startsWith('sarah'))); this.jSlot = 1 - this.sSlot;
    if (sc.app.mode === 'solo') sc.ctrl = this.sSlot; // solo: you play Sarah
  }
  get podX() { return Math.round(this.W * 0.64); } get podH() { return 64; } trX(i) { return this.podX - 28 + i * 20; } // trophies on the left; David stands at the back right
  get sarah() { return this.sc.players[this.sSlot]; } get james() { return this.sc.players[this.jSlot]; }
  target() { const s = this.sarah; return s && s.state === 'ok' ? s : super.target(); }
  keyX(i) { return Math.round(this.W * 0.42 + (i - 2) * 34); } get sendX() { return this.keyX(2); }
  speak(t) { this.say = t; this.sayT = 2.4; }
  // who did it travels with the part ("tr1|s"), from punches, stomps and gun shots alike
  playerContact(p, inp) { this._who = p.char; super.playerContact(p, inp); }
  report(kind, part) { super.report(kind, String(part) + '|' + ((this._who || 'x')[0])); }
  hit(kind, part0) {
    if (this.dead) return;
    const [part, who] = String(part0).split('|'), isS = who === 's';
    if (kind === 'reflect') { // "x,y,c": c = s (Sarah sends it back) / j (James swats it away)
      const [x, y, c] = part.split(','); const best = this.nearest(+x, +y, 'poster', 30); if (!best) return; best.life = 0;
      if (c === 's') { const w = +best.kind.slice(6) || 0, dx = this.x - +x, dy = this.y - 30 - +y, d = Math.hypot(dx, dy) || 1; this.sc.proj.push({ x: +x, y: +y, vx: dx / d * 210, vy: dy / d * 210, life: 3, kind: 'rposter' + w }); Audio.sfx('punch'); }
      else { this.sc.fx.burst('hitspark', +x, +y); Audio.sfx('clack'); if (Math.random() < 0.4) this.speak('Blocking is NOT a team behavior!'); }
      return;
    }
    if (kind === 'intern') { const [x, y] = part.split(','); const q = this.nearest(+x, +y, null, 30, ['suit', 'clip']); if (q) { q.life = 0; this.sc.fx.burst('poof', q.x, q.y); Audio.sfx('punch'); if (q.kind === 'suit' && Math.random() < 0.5) this.speak(['HR will hear about this!', 'That intern was UNPAID!', 'Interns! Regroup!'][Math.floor(Math.random() * 3)]); } return; }
    const sarahOnly = part[0] === 't' || part[0] === 'k' || part === 'send';
    if (sarahOnly && !isS) { if (this.nagT <= 0) { this.speak(who === 'j' ? 'Nice try, James. This one has to be SARAH.' : 'Only Sarah can do that!'); this.nagT = 2; } return; }
    if (part[0] === 't' && part[1] === 'r' && this.st === 'p2') { const i = +part[2]; if (!this.tr[i]) return; this.tr[i] = 0; this.sc.fx.burst('debris', this.trX(i), this.floor - this.podH - 8, { col: '#ffd75e' }); Audio.sfx('crate'); this.dmg(); this.speak(['Not my Employee of the Month!', 'That was ME in March!', 'Those are load-bearing trophies!'][2 - this.tr.reduce((a, b) => a + b, 0)] || ''); if (!this.tr.some(Boolean)) this.toP3(); return; }
    if (part[0] === 'k' && this.st === 'p3') { if (+part.slice(1) !== this.typed || this.typed >= KEYS.length) return; this.typed++; Audio.sfx('stamp'); this.sc.fx.burst('sparkle', this.keyX(this.typed - 1), this.floor - 8); if (this.typed === KEYS.length) this.speak('Wait. What are you TYPING?'); return; }
    if (part === 'send' && this.st === 'p3' && this.typed >= KEYS.length) { this.typed++; this.hp = 0; this.flash = 0.5; this.sc.app.shake(8); Audio.sfx('bosshit'); this.sc.fx.burst('confetti', this.x, this.y - 110); this.speak('My EGO! It was... load-bearing!'); this.die(); return; }
  }
  nearest(x, y, prefix, r, kinds) { let best = null, bd = r; for (const q of this.sc.proj) { /* may already be dead locally: the puncher's phone removes it first */ if (prefix && !(q.kind || '').startsWith(prefix)) continue; if (kinds && !kinds.includes(q.kind)) continue; const d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = q; } } return best; }
  dmg() { this.hp = Math.max(1, this.hp - 1); this.flash = 0.3; this.inv = 0.4; Audio.setPhase(1 - this.hp / this.max); Audio.sfx('bosshit'); this.sc.app.shake(5); this.sc.fx.burst('bossflash', this.x, this.y - 20); this.sc.hitstop = 0.08; }
  phase() { return this.st === 'p3' ? 2 : this.st === 'p2' ? 1 : this.st === 'p1' ? 0 : (this.lastPh || 0); }
  toP2() { this.st = 'p2'; this.t = 0; this.tr = [1, 1, 1]; this.speak('EXCELLENCE! Behold my trophies!'); Audio.sfx('roar'); }
  toP3() { this.st = 'p3'; this.t = 0; this.typed = 0; this.ego = 0; this.speak('Do you know who I AM?'); Audio.sfx('zap'); }
  update(dt, host) {
    super.update(dt, host); this.nagT -= dt; this.sayT = Math.max(0, this.sayT - (host ? 0 : dt));
    // coffee lands on Sarah's own phone (cf goes 1 -> 0 on the host when James reaches her)
    if (this.cg !== this.lastCg) { if (this.sc.owns(this.sSlot)) { const s = this.sarah; if (s && s.state === 'ok' && s.hp < s.max) { s.hp = Math.min(s.max, s.hp + 1); this.sc.fx.burst('hearts', s.x, s.y - 18); Audio.sfx('heart'); } } this.lastCg = this.cg; }
  }
  think(dt) {
    this.sayT = Math.max(0, this.sayT - dt); const s = this.sarah, j = this.james, P = this.sc.proj;
    const near = s && j && s.state === 'ok' && j.state === 'ok' && Math.abs(j.rx - s.rx) < 34 && Math.abs(j.ry - s.ry) < 40;
    // James's clipboard: close to Sarah, it eats paper falling over them both
    if (near) for (const q of P) if (q.kind === 'clip' && q.vy > 0 && Math.abs(q.x - j.rx) < 26 && q.y < j.ry - 12 && q.y > j.ry - 60) { q.life = 0; this.sc.fx.burst('hitspark', q.x, q.y); }
    // reflected posters
    for (const pr of P) if (pr.kind.startsWith('rposter') && Math.abs(pr.x - this.x) < 18 && pr.y > this.y - 56 && pr.y < this.y + 4) { pr.life = 0; if (this.st === 'p1') { this.dmg(); this.speak(['Did my own poster just...', 'That is NOT on brand!', 'Ow! Synergy!'][Math.floor(Math.random() * 3)]); if (this.hp <= 5) this.toP2(); } }
    // coffee run
    if (!this.cf) { this.coffeeT -= dt; if (this.coffeeT <= 0) this.cf = 1; } else if (near && Math.abs(j.rx - s.rx) < 20) { this.cf = 0; this.coffeeT = 13; this.cg++; }
    // solo: AI James swats interns and planes that get close to him
    if (this.sc.app.mode === 'solo' && j && j.state === 'ok' && this.sc.ctrl === this.sSlot) for (const q of P) if ((q.kind === 'suit' || (q.kind === 'clip' && this.st === 'p3')) && q.life > 0 && Math.abs(q.x - j.rx) < 22 && Math.abs(q.y - (j.ry - 8)) < 20) { q.life = 0; this.sc.fx.burst('poof', q.x, q.y); j.punch = 0.18; Audio.sfx('punch'); }
    const tg = this.target();
    if (this.st === 'p1') {
      const lo = this.W * 0.6, hi = this.W * 0.86; this.x = clamp(this.x + Math.sin(this.t * 0.8) * 30 * dt, lo, hi); this.y = this.floor; this.face = tg.rx < this.x ? -1 : 1;
      if (this.t % 2.0 < dt && this.t > 0.6) { const dx = tg.rx - this.x, dy = tg.ry - 10 - (this.y - 34), d = Math.hypot(dx, dy) || 1; this.wi = (this.wi + 1) % WORDS.length; P.push({ x: this.x + this.face * 10, y: this.y - 34, vx: dx / d * 70, vy: dy / d * 70, life: 6, kind: 'poster' + this.wi }); Audio.sfx('shoot'); if (Math.random() < 0.5) this.speak(WORDS[this.wi]); }
      if (this.t % 3.4 < dt && this.t > 1.5) { this.speak('REPLY ALL!'); for (let k = -1; k <= 1; k++) P.push({ x: tg.rx + k * 22 + (Math.random() - 0.5) * 10, y: this.floor - 190 - Math.abs(k) * 20, vx: 0, vy: 70, g: 120, life: 5, kind: 'clip' }); Audio.sfx('whiff'); }
    } else if (this.st === 'p2') {
      this.x += (this.podX + 28 - this.x) * Math.min(1, dt * 3); this.y += (this.floor - this.podH - this.y) * Math.min(1, dt * 3); this.face = tg.rx < this.x ? -1 : 1;
      if (this.t % 2.3 < dt && this.t > 1) { P.push({ x: this.podX - 30, y: this.floor - 7, vx: -55 - Math.random() * 20, vy: 0, life: 9, kind: 'suit' }); Audio.sfx('hit_critter'); }
    } else if (this.st === 'p3') {
      this.x += (this.W * 0.8 - this.x) * Math.min(1, dt * 3); this.y += (this.floor - this.y) * Math.min(1, dt * 4); this.face = -1; this.ego = Math.min(1, this.ego + dt * 0.08);
      if (this.t % 1.7 < dt && this.t > 1) { const dx = tg.rx - this.x, dy = tg.ry - 12 - (this.y - 40), d = Math.hypot(dx, dy) || 1; P.push({ x: this.x - 10, y: this.y - 40, vx: dx / d * 80, vy: dy / d * 80, life: 6, kind: 'clip' }); Audio.sfx('whiff'); if (Math.random() < 0.3) this.speak('PER MY LAST EMAIL!'); }
    }
  }
  vulnerable() { return false; } // all damage is routed through hit() above
  balXY() { return [this.x - 8, this.y - 86 - this.ego * 8 + Math.sin(this.t * 1.5) * 4]; }
  hurtboxes() { return this.st === 'intro' || this.dead ? [] : [[this.x - 10, this.y - 44, 20, 44]]; }
  weakpoints() {
    const w = [];
    if (this.st === 'p2') this.tr.forEach((on, i) => { if (on) w.push([this.trX(i) - 7, this.floor - this.podH - 28, 14, 18, 'tr' + i, 'punch']); }); /* trophies sit on stands: out of reach of a plain jump, so Sarah needs James's boost */
    if (this.st === 'p3') { if (this.typed < KEYS.length) w.push([this.keyX(this.typed) - 14, this.floor - 14, 28, 14, 'k' + this.typed, 'punch']); else if (this.typed === KEYS.length) w.push([this.sendX - 24, this.floor - 14, 48, 14, 'send', 'punch']); }
    return w;
  }
  extra() { return { s: this.sayT > 0 ? this.say : '', cf: this.cf, cg: this.cg, tr: this.tr.join(''), ty: this.typed, eg: +this.ego.toFixed(2) }; }
  unextra(b) { if (b.s && b.s !== this.say) { this.say = b.s; this.sayT = 2; } if (!b.s) this.sayT = 0; this.cf = b.cf; if (b.cg !== undefined) { if (this.lastCg === 0 && this.cg === 0 && b.cg > 0 && !this._cgInit) this.lastCg = b.cg; this.cg = b.cg; } this._cgInit = true; this.tr = String(b.tr || '111').split('').map(Number); this.typed = b.ty | 0; this.ego = b.eg || 0; }
  draw(g, cx, cy) {
    this.smooth(1 / 60);
    const sname = 'Sarah', hasS = this.sc.app.mode !== 'online' || this.sc.owns(this.sSlot);
    this.hint = this.st === 'p1' ? (hasS ? 'PUNCH his posters back at him!' : 'Stay close: your clipboard blocks the paper. Swat posters!') : this.st === 'p2' ? (hasS ? 'Stand on James, BOOST (A), kick the trophies!' : 'Let ' + sname + ' stand on you, press A to BOOST her!') : '';
    const wallY = 40 - cy; const posters = [['TEAMWORK', '#5a8ac8'], ['EXCELLENCE', '#c8a040'], ['SYNERGY', '#8a5ac8'], ['HUSTLE', '#c84a4a']];
    posters.forEach(([w, c], i) => { const x = Math.round(this.W * (0.2 + i * 0.2) - cx); px(g, '#1a1220', x - 23, wallY - 1, 46, 26); px(g, c, x - 22, wallY, 44, 24); px(g, '#fff6e0', x - 18, wallY + 3, 36, 10); drawText(g, w, x, wallY + 15, '#fff6e0', { align: 'center' }); px(g, '#ffd75e', x - 4, wallY + 5, 8, 6); });
    const fy = this.floor - cy;
    // trophy podium (phase 2 onward it is out on the floor)
    if (this.st !== 'p1' || this.t > 0) { const pxx = this.podX - cx, top = fy - this.podH, show = this.st === 'p2'; if (show) { px(g, '#1a1220', pxx - 38, top - 1, 76, this.podH + 1); px(g, '#3a3a4e', pxx - 37, top, 74, this.podH); px(g, '#ffd75e', pxx - 37, top, 74, 3); for (let r = 1; r < 4; r++) px(g, '#2a2a3a', pxx - 37, top + r * 22, 74, 2); drawText(g, '#1 BOSS', pxx, top + 40, '#ffd75e', { align: 'center' });
      this.tr.forEach((on, i) => { const tx = this.trX(i) - cx; px(g, '#1a1220', tx - 3, top - 9, 6, 9); px(g, '#5a5a6e', tx - 2, top - 8, 4, 8); if (on) { const ty = top - 8; px(g, '#1a1220', tx - 6, ty - 19, 12, 19); px(g, '#ffd75e', tx - 5, ty - 18, 10, 9); px(g, '#c8a040', tx - 2, ty - 9, 4, 5); px(g, '#c8a040', tx - 4, ty - 4, 8, 3); px(g, '#e8c0a0', tx - 3, ty - 16, 6, 5); px(g, '#6a4a2a', tx - 3, ty - 17, 6, 2); if (Math.floor(this.t * 3 + i) % 3 === 0) drawText(g, 'KICK!', tx, ty - 29, '#ffd75e', { align: 'center', outline: '#1a1220' }); } }); } }
    // giant keyboard (phase 3)
    if (this.st === 'p3' && this.t < 1.2) { const pxx = this.podX - cx; for (let k = 0; k < 6; k++) px(g, '#3a3a4e', pxx - 30 + k * 11, fy - 6 - (k % 2) * 3, 9, 6 + (k % 2) * 3); }
    if (this.st === 'p3' || (this.dead && this.typed)) { if (this.typed < KEYS.length) for (let i = 0; i < KEYS.length; i++) { const kx = this.keyX(i) - cx, lit = i === this.typed && this.st === 'p3', done = i < this.typed; px(g, '#1a1220', kx - 14, fy - 9, 28, 9); px(g, done ? '#7affb0' : lit ? (Math.floor(this.t * 6) % 2 ? '#ffd75e' : '#fff6e0') : '#c8c0d8', kx - 13, fy - 8, 26, 7); drawText(g, KEYS[i], kx, fy - 7, '#3a2a40', { align: 'center' }); }
      if (this.typed >= KEYS.length) { const sx = this.sendX - cx, on = this.typed === KEYS.length; px(g, '#1a1220', sx - 25, fy - 11, 50, 11); px(g, on ? (Math.floor(this.t * 5) % 2 ? '#5aa8ff' : '#9ad0ff') : '#7affb0', sx - 24, fy - 10, 48, 9); drawText(g, 'SEND', sx, fy - 9, '#fff6e0', { align: 'center', outline: '#1a3a6a' }); }
      if (this.st === 'p3') { const typedTxt = ['', 'I', 'I Q', 'I QU', 'I QUI', 'I QUIT'][Math.min(5, this.typed)]; drawText(g, 'Dear David, ' + typedTxt + (Math.floor(this.t * 2) % 2 ? '_' : ''), this.keyX(2) - cx, fy - 46, '#fff6e0', { align: 'center', outline: '#1a1220' }); drawText(g, this.typed >= KEYS.length ? (hasS ? 'Now hit SEND!' : 'She is about to hit SEND!') : (hasS ? 'Stand on the glowing key + A' : 'Swat his paper planes away from her!'), this.keyX(2) - cx, fy - 34, '#ffd75e', { align: 'center', outline: '#1a1220' }); } }
    // James's clipboard + coffee
    const j = this.james, s = this.sarah;
    if (j && s && j.state === 'ok' && !this.dead && this.st !== 'intro') { const jx = Math.round(j.rx - cx), jy = Math.round(j.ry - cy); const close = Math.abs(j.rx - s.rx) < 34 && Math.abs(j.ry - s.ry) < 40;
      if (close) { px(g, '#1a1220', jx - 9, jy - 34, 18, 4); px(g, '#c8a070', jx - 8, jy - 33, 16, 2); px(g, '#fff6e0', jx - 6, jy - 36, 12, 2); }
      if (this.cf) { const bob = Math.round(Math.sin(this.t * 4) * 1.5); px(g, '#1a1220', jx + 7, jy - 26 + bob, 7, 8); px(g, '#fff6e0', jx + 8, jy - 25 + bob, 5, 6); px(g, '#8a5a2a', jx + 8, jy - 25 + bob, 5, 2); px(g, '#fff6e0', jx + 13, jy - 23 + bob, 1, 3); if (Math.floor(this.t * 2) % 2) drawText(g, 'COFFEE', jx + 10, jy - 36 + bob, '#ffd75e', { align: 'center', outline: '#1a1220' }); } }
    // David
    const x = this.x - cx, y = this.y - cy, f = this.face; if (this.dead) g.globalAlpha = Math.max(0, 1 - this.t / 2.5);
    const fl = this.flash > 0 && Math.floor(this.t * 30) % 2, melt = this.dead;
    const suit = fl ? '#ffffff' : '#2a3a6a', bob = melt ? Math.round(Math.sin(this.t * 20)) : 0;
    px(g, '#1a1220', x - 9, y - 4, 7, 4); px(g, '#1a1220', x + 2, y - 4, 7, 4); px(g, suit, x - 8, y - 18, 16, 14); px(g, suit, x - 10, y - 34 + bob, 20, 18); px(g, '#fff6e0', x - 3, y - 34 + bob, 6, 12); px(g, '#e8b030', x - 1, y - 33 + bob, 2, 11);
    px(g, suit, x + f * 9 - 2, y - 32 + bob, 4, 6); px(g, '#e8c0a0', x + f * 12 - 2, y - 38, 4, 4); px(g, suit, x + f * 10 - 2, y - 36, 4, 6);
    px(g, '#e8c0a0', x - 8, y - 50 + bob, 16, 16); px(g, '#6a4a2a', x - 9, y - 54 + bob, 18, 6); px(g, '#6a4a2a', x - 9, y - 50 + bob, 3, 5); px(g, '#ffffff', x + 2, y - 54 + bob, 5, 1);
    px(g, '#1a1220', x - 4, y - 44 + bob, 2, 2); px(g, '#1a1220', x + 2, y - 44 + bob, 2, 2);
    if (melt) { px(g, '#7ad0ff', x - 4, y - 42 + bob, 1, 3 + Math.floor(this.t * 6) % 3); px(g, '#1a1220', x - 3, y - 38 + bob, 6, 2); } else { px(g, '#ffffff', x - 4, y - 39, 8, 2); px(g, '#1a1220', x - 4, y - 37, 8, 1); }
    // ego balloon
    if (this.st === 'p3') { const [bx0, by0] = this.balXY(), bx = bx0 - cx, by = by0 - cy, R = 20 + this.ego * 18; g.strokeStyle = '#1a1220'; g.beginPath(); g.moveTo(x, y - 54); g.lineTo(bx, by + R); g.stroke(); g.fillStyle = '#1a1220'; g.beginPath(); g.ellipse(bx, by, R + 1, R * 0.85 + 1, 0, 0, 7); g.fill(); g.fillStyle = '#ff8ab0'; g.beginPath(); g.ellipse(bx, by, R, R * 0.85, 0, 0, 7); g.fill(); px(g, '#ffd0e0', bx - R * 0.6, by - R * 0.55, 8, 5); drawText(g, 'EGO', bx, by - 4, '#fff6e0', { align: 'center', scale: R > 30 ? 2 : 1, outline: '#a83a6a' }); }
    if (this.st === 'p1' && !this.dead) { g.globalAlpha = 0.2; g.strokeStyle = '#ffd75e'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y - 28, 20, 32, 0, 0, 7); g.stroke(); g.lineWidth = 1; }
    g.globalAlpha = 1;
    if (this.sayT > 0 && this.say) { const w = this.say.length * 6 + 8; const bxx = Math.round(clamp(x - w / 2, 4, this.sc.app.VW - w - 4)), byy = Math.round(clamp(y - 84, 30, 999)); px(g, '#1a1220', bxx - 1, byy - 1, w + 2, 13); px(g, '#fff6e0', bxx, byy, w, 11); drawText(g, this.say, bxx + 4, byy + 2, '#3a2a40'); }
  }
}
export function makeBoss(id, sc) {
  const C = { pigeon: PigeonKing, paranoia: Paranoia, kingpin: Kingpin, weight: Weight, storm: Storm, collapse: Collapse, david: David }[id];
  return new C(sc);
}
