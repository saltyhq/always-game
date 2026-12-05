// Boss weapons (addition A): three cute tap-to-shoot guns, boss fights only.
// Tap (or hold) anywhere that is not a control and your hero fires toward your finger. Each phone simulates
// its own hero's shots and reports damage to the host through the same channel as stomps (boss.report);
// the partner's shots are mirrored as cosmetic events. Shots only count on weak spots marked 'any', so stomp/punch
// puzzles keep their rules; hits fill a small per-hero charge and every full charge is one boss hit.
import { Input } from './input.js';
import { Net } from './net.js';
import { Audio } from './audio.js';
import { drawText } from './font.js';

export const GUNS = {
  heart: { name: 'HEARTS', rate: 0.17, speed: 430, dmg: 0.34, n: 1, spread: 0, life: 0.9, g: 0, sfx: 'shoot', pitch: 1.5, col: '#ff7aa8', col2: '#ffd0e0' },
  bubble: { name: 'BUBBLES', rate: 0.42, speed: 280, dmg: 0.22, n: 3, spread: 0.2, life: 0.75, g: -40, sfx: 'bubble', pitch: 1.3, col: '#9ae0ff', col2: '#ffffff' },
  seed: { name: 'SEEDS', rate: 0.62, speed: 400, dmg: 0.8, n: 1, spread: 0, life: 1.4, g: 520, sfx: 'whiff', pitch: 0.9, col: '#ffd23a', col2: '#6a3a1a' },
};
export const GUN_IDS = Object.keys(GUNS);
const MAXP = 40;

export class BossGuns {
  constructor(sc) {
    this.sc = sc; this.shots = []; this.cool = [0, 0]; this.chip = [0, 0]; this.t = 0; this.aiT = 0.6; this.tipT = 0;
    const pref = (sc.app.progress && sc.app.progress.guns) || {};
    this.gun = sc.players.map(p => GUNS[pref[p.char]] ? pref[p.char] : (p.char && p.char.startsWith('sarah') ? 'bubble' : 'heart'));
    Input.aims = []; this.chipBox = null;
  }
  me() { const sc = this.sc, m = sc.app.mode; return m === 'online' ? (Net.isHost ? 0 : 1) : sc.ctrl || 0; }
  ready() { const b = this.sc.boss; return b && !b.dead && b.st !== 'intro' && !this.sc.done; }
  cycle(slot) {
    const i = (GUN_IDS.indexOf(this.gun[slot]) + 1) % GUN_IDS.length; this.gun[slot] = GUN_IDS[i]; Audio.sfx('select');
    const P = this.sc.app.progress; if (P) { P.guns = P.guns || {}; P.guns[this.sc.players[slot].char] = this.gun[slot]; }
  }
  // fire one volley from hero `slot` toward world point (wx, wy)
  fire(slot, wx, wy, local) {
    const p = this.sc.players[slot]; if (!p || p.state !== 'ok') return;
    const G = GUNS[this.gun[slot]], ox = (local ? p.x : p.rx) + (wx > p.x ? 6 : -6), oy = (local ? p.y : p.ry) - 11;
    let a = Math.atan2(wy - oy, wx - ox);
    if (G.g > 100) { /* seeds: low ballistic arc that lands on the finger (45 deg if out of reach) */ const dx = Math.abs(wx - ox) || 1, dy = oy - wy, v = G.speed, gg = G.g, disc = v ** 4 - gg * (gg * dx * dx + 2 * dy * v * v); const th = disc >= 0 ? Math.atan2(v * v - Math.sqrt(disc), gg * dx) : Math.PI / 4; a = wx >= ox ? -th : Math.PI + th; }
    for (let k = 0; k < G.n; k++) {
      const aa = a + (G.n > 1 ? (k - (G.n - 1) / 2) * G.spread : 0);
      if (this.shots.length > MAXP) this.shots.shift();
      this.shots.push({ x: ox, y: oy, vx: Math.cos(aa) * G.speed, vy: Math.sin(aa) * G.speed, life: G.life, g: G.g, gun: this.gun[slot], slot, mine: !!local, sp: Math.random() * 6 });
    }
    if (local || this.sc.app.mode === 'online') Audio.sfx(G.sfx, G.pitch + (Math.random() - 0.5) * 0.12);
    p.face = wx > p.x ? 1 : -1;
    if (local && this.sc.app.mode === 'online') Net.send({ t: 'ev', e: 'gun', s: slot, g: this.gun[slot], x: Math.round(wx), y: Math.round(wy) });
  }
  remote(m) { if (m.s !== 0 && m.s !== 1) return; if (GUNS[m.g]) this.gun[m.s] = m.g; this.fire(m.s, +m.x || 0, +m.y || 0, false); }
  step(dt) {
    const sc = this.sc; this.t += dt; this.cool[0] -= dt; this.cool[1] -= dt;
    const aims = Input.aims.splice(0), slot = this.me(), on = this.ready();
    if (on && !(sc.titleT > 0) && !(sc.app.toasts && sc.app.toasts.length) && !(sc.startToasts && sc.startToasts.length)) this.tipT += dt; // tip waits for the title card and dialogue to clear
    // taps on the gun chip switch guns; any other tap / held finger fires
    const cb = this.chipBox; let fireAt = null;
    for (const a of aims) { if (cb && a.x >= cb[0] - 4 && a.x <= cb[0] + cb[2] + 4 && a.y >= cb[1] - 4 && a.y <= cb[1] + cb[3] + 4) { this.cycle(slot); a.chip = true; } else fireAt = a; }
    if (Input.keyPressed('KeyG')) this.cycle(slot);
    if (!fireAt) for (const [, p] of Input.pointers) if (p.role === 'ui' && performance.now() - p.t0 > 160 && !(cb && p.sx >= cb[0] - 4 && p.sx <= cb[0] + cb[2] + 4 && p.sy >= cb[1] - 4 && p.sy <= cb[1] + cb[3] + 4)) { fireAt = p; break; }
    const b0 = sc.boss, held = b0 && b0.noGun && b0.noGun(slot); if (held) fireAt = null; // e.g. Paranoia: the flashlight holder can't shoot
    if (on && fireAt && this.cool[slot] <= 0) { this.fire(slot, fireAt.x + sc.cam.x, fireAt.y + sc.cam.y, true); this.cool[slot] = GUNS[this.gun[slot]].rate; }
    if (on && !held && Input.keys.has('KeyF') && this.cool[slot] <= 0) { const t = this.aimPoint(); if (t) { this.fire(slot, t[0], t[1], true); this.cool[slot] = GUNS[this.gun[slot]].rate; } }
    // solo: the partner helps out with a slow, friendly heart now and then when a weak spot is open
    if (on && sc.app.mode === 'solo') { this.aiT -= dt; const o = 1 - slot; if (this.aiT <= 0) { this.aiT = 1.1 + Math.random() * 0.5; const t = this.aimPoint(true); if (t && this.cool[o] <= 0) { this.fire(o, t[0], t[1], true); this.cool[o] = 0.9; } } }
    // move + collide
    const b = sc.boss;
    for (const s of this.shots) {
      s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; s.sp += dt * 9;
      if (s.life <= 0) continue;
      if (sc.solidTile && sc.solidTile(Math.floor(s.x / 16), Math.floor(s.y / 16))) { s.life = 0; this.pop(s); continue; }
      if (!b || b.dead) continue;
      let hit = false;
      for (const w of b.weakpoints()) { const [x, y, ww, hh, part, how] = w; if (s.x > x - 3 && s.x < x + ww + 3 && s.y > y - 3 && s.y < y + hh + 3) { hit = true; if (how === 'any') { if (s.mine) this.damage(s.slot, part); this.pop(s, true); } else this.deflect(s, how); break; } }
      if (!hit) for (const h of b.hurtboxes()) { const [x, y, ww, hh] = h; if (s.x > x && s.x < x + ww && s.y > y && s.y < y + hh) { hit = true; this.deflect(s); break; } }
      if (hit) s.life = 0;
    }
    this.shots = this.shots.filter(s => s.life > 0);
  }
  aimPoint(openOnly) { const b = this.sc.boss; if (!b) return null; const w = b.weakpoints().find(q => q[5] === 'any'); if (w) return [w[0] + w[2] / 2, w[1] + w[3] / 2]; if (openOnly) return null; const h = b.hurtboxes()[0]; return h ? [h[0] + h[2] / 2, h[1] + h[3] / 2] : [b.x, b.y - 20]; }
  damage(slot, part) {
    const G = GUNS[this.gun[slot]]; this.chip[slot] += G.dmg;
    if (this.chip[slot] >= 1) { const b = this.sc.boss; if (b.inv > 0) { this.chip[slot] = 0.99; return; } this.chip[slot] -= 1; b._who = b.id === 'paranoia' ? slot : this.sc.players[slot].char; b.report('shot', part); }
  }
  pop(s, good) { const sc = this.sc; if (s.gun === 'bubble') sc.fx.burst('bubblepop', s.x, s.y); else if (s.gun === 'seed') sc.fx.burst(good ? 'confetti' : 'sparkle', s.x, s.y); else sc.fx.burst(good ? 'hearts' : 'sparkle', s.x, s.y); if (good && s.mine) Audio.sfx('popcorn', 1.4); }
  deflect(s, how) { const sc = this.sc; sc.fx.burst('hitspark', s.x, s.y); if (s.mine) { Audio.sfx('clack', 1.6); if (how && !this.deflTip) { this.deflTip = how; this.deflT = 2.2; } } }
  draw(g, cx, cy) {
    for (const s of this.shots) {
      const x = Math.round(s.x - cx), y = Math.round(s.y - cy), G = GUNS[s.gun];
      if (s.gun === 'heart') { g.fillStyle = '#1a1220'; g.fillRect(x - 4, y - 3, 9, 7); g.fillStyle = G.col; g.fillRect(x - 3, y - 2, 3, 3); g.fillRect(x + 1, y - 2, 3, 3); g.fillRect(x - 2, y + 1, 5, 1); g.fillRect(x - 1, y + 2, 3, 1); g.fillStyle = G.col2; g.fillRect(x - 2, y - 2, 1, 1); }
      else if (s.gun === 'bubble') { const r = 3 + (Math.sin(s.sp) > 0 ? 1 : 0); g.fillStyle = G.col; g.fillRect(x - r, y - 1, 1, 3); g.fillRect(x + r, y - 1, 1, 3); g.fillRect(x - 1, y - r, 3, 1); g.fillRect(x - 1, y + r, 3, 1); g.fillRect(x - r + 1, y - r + 1, 1, 1); g.fillRect(x + r - 1, y - r + 1, 1, 1); g.fillRect(x - r + 1, y + r - 1, 1, 1); g.fillRect(x + r - 1, y + r - 1, 1, 1); g.fillStyle = G.col2; g.fillRect(x - 1, y - 2, 1, 1); }
      else { g.fillStyle = '#1a1220'; g.fillRect(x - 3, y - 3, 7, 7); g.fillStyle = G.col; g.fillRect(x - 2, y - 2, 5, 5); g.fillStyle = G.col2; g.fillRect(x - 1, y - 1, 3, 3); }
    }
  }
  drawHud(g, VW, VH, safe) {
    const slot = this.me(), G = GUNS[this.gun[slot]], w = 54, h = 14, x = Math.round(VW - safe.r - w - 4), y = Math.round(safe.t + 23); // under the pause / connection badge row
    this.chipBox = [x, y, w, h];
    g.fillStyle = '#1a1220'; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = '#3a2a4a'; g.fillRect(x, y, w, h);
    const ch = Math.min(1, this.chip[slot]); g.fillStyle = G.col; g.globalAlpha = 0.35; g.fillRect(x, y + h - 3, Math.round(w * ch), 3); g.globalAlpha = 1;
    this.draw.call({ shots: [{ x: x + 8, y: y + 7, gun: this.gun[slot], sp: this.t * 9 }] }, g, 0, 0);
    drawText(g, G.name, x + 16, y + 4, '#fff6e0', { outline: '#1a1220' });
    if (this.ready() && !(this.sc.titleT > 0) && !(this.sc.app.toasts && this.sc.app.toasts.length) && this.tipT > 0 && this.tipT < 7) { g.globalAlpha = Math.min(1, 7 - this.tipT, this.tipT * 3); drawText(g, 'TAP ANYWHERE TO SHOOT', x + w, y + h + 6, '#ffd75e', { align: 'right', outline: '#1a1220' }); drawText(g, 'TAP HERE TO SWAP GUNS', x + w, y + h + 16, '#fff6e0', { align: 'right', outline: '#1a1220' }); g.globalAlpha = 1; }
    else if (this.deflT > 0) { this.deflT -= 1 / 60; drawText(g, this.deflTip === 'stomp' ? 'Too tough - STOMP that spot!' : 'Too tough - PUNCH that spot!', x + w, y + h + 6, '#ffd75e', { align: 'right', outline: '#1a1220' }); if (this.deflT <= 0) this.deflTip = null; }
  }
}
