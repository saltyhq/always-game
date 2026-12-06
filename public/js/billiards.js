// Billiards mini-game: 9-ball, turn-based. Drag back from anywhere and release to shoot.
import { Audio } from './audio.js';
import { Input } from './input.js';
import { Net } from './net.js';
import { drawText } from './font.js';
import { clamp } from './util.js';
import { rollBark } from './barks.js';
const R = 4;
const COLORS = ['#fff6e0', '#ffd23a', '#2a5ad0', '#e83a3a', '#7a3ab8', '#ff8a2a', '#2a9a5a', '#8a2a2a', '#1a1a1a', '#ffd23a'];
export class Billiards {
  constructor(app) {
    this.app = app; this.t = 0; const VW = app.VW, VH = app.VH;
    this.tw = Math.min(VW - 70, (VH - 66) * 2); this.th = this.tw / 2; this.tx = Math.round((VW - this.tw) / 2); this.ty = Math.round((VH - this.th) / 2) + 2;
    this.balls = []; const cx = this.tw * 0.25, cy = this.th / 2;
    this.balls.push({ n: 0, x: cx, y: cy, vx: 0, vy: 0, in: false });
    const order = [1, 2, 3, 9, 4, 5, 6, 7, 8]; const rows = [1, 2, 3, 2, 1]; let k = 0; const sx = this.tw * 0.68;
    rows.forEach((n, ri) => { for (let j = 0; j < n; j++) { this.balls.push({ n: order[k++], x: sx + ri * R * 1.75, y: cy + (j - (n - 1) / 2) * R * 2.05, vx: 0, vy: 0, in: false }); } });
    this.turn = 0; this.scores = [0, 0]; this.phase = 'aim'; this.angle = 0; this.power = 0; this.msg = 'Break!'; this.msgT = 2; this.netAcc = 0; this.potted = []; this.scratch = false;
  }
  get myTurn() { if (this.app.mode !== 'online') return true; return (Net.isHost ? 0 : 1) === this.turn; }
  shoot(vx, vy) {
    if (this.phase !== 'aim') return;
    if (this.app.mode === 'online' && !Net.isHost) { Net.send({ t: 'mg', e: 'shot', vx, vy }); this.phase = 'wait'; return; }
    const c = this.balls[0]; c.vx = vx; c.vy = vy; this.phase = 'roll'; this.potted = []; this.scratch = false; this.first = null; Audio.sfx('cue');
  }
  onNet(m) {
    if (m.t !== 'mg') return;
    if (m.e === 'shot' && Net.isHost && this.turn === 1) { this.phase = 'aim'; this.shoot(m.vx, m.vy); }
    if (m.e === 'st' && !Net.isHost) { m.b.forEach((b, i) => { const q = this.balls[i]; q.x = b[0]; q.y = b[1]; q.in = !!b[2]; }); this.turn = m.turn; this.scores = m.sc; this.shots = m.n; if (m.ph !== this.phase && m.ph === 'aim') { this.angle = 0; } this.phase = m.ph; if (m.msg && m.msg !== this.msg) { this.msg = m.msg; this.msgT = 2; } if (m.snd) Audio.sfx(m.snd); }
  }
  update(dt) {
    this.t += dt; this.msgT -= dt;
    const host = this.app.mode !== 'online' || Net.isHost;
    if (this.phase === 'aim' && this.myTurn) this.aimInput(dt);
    if (host && this.phase === 'roll') { for (let s = 0; s < 6; s++) this.physics(dt / 6); if (this.balls.every(b => b.in || (Math.abs(b.vx) < 0.5 && Math.abs(b.vy) < 0.5))) this.resolve(); }
    if (host && this.app.mode === 'online') { this.netAcc += dt; if (this.netAcc > 0.05) { this.netAcc = 0; Net.send({ t: 'mg', e: 'st', b: this.balls.map(b => [+b.x.toFixed(1), +b.y.toFixed(1), b.in ? 1 : 0]), turn: this.turn, sc: this.scores, ph: this.phase === 'wait' ? 'aim' : this.phase, msg: this.msg, snd: this.snd, n: this.shots || 0 }); this.snd = null; } }
    if (this.phase === 'done') { this.doneT = (this.doneT || 0) + dt; if (this.doneT > 3 && host && !this.finished) { this.finished = true; this.app.miniDone('billiards', { winner: this.winner }); } }
  }
  aimInput(dt) {
    const c = this.balls[0];
    // touch/mouse slingshot
    let drag = null; for (const p of Input.pointers.values()) if (p.role === 'ui') drag = p;
    if (drag) { const dx = drag.sx - drag.x, dy = drag.sy - drag.y, d = Math.hypot(dx, dy); if (d > 4) { this.angle = Math.atan2(dy, dx); this.power = clamp((d - 4) / 60, 0, 1); this.dragging = true; } }
    else if (this.dragging) { this.dragging = false; if (this.power > 0.05) this.shoot(Math.cos(this.angle) * this.power * 420, Math.sin(this.angle) * this.power * 420); this.power = 0; }
    const K = Input.keys;
    if (K.has('ArrowLeft') || K.has('KeyA')) this.angle -= dt * 1.6; if (K.has('ArrowRight') || K.has('KeyD')) this.angle += dt * 1.6;
    if (K.has('Space') || K.has('KeyZ')) { this.power = Math.min(1, this.power + dt * 0.8); this.kbCharge = true; }
    else if (this.kbCharge) { this.kbCharge = false; this.shoot(Math.cos(this.angle) * this.power * 420, Math.sin(this.angle) * this.power * 420); this.power = 0; }
  }
  physics(dt) {
    const B = this.balls.filter(b => !b.in);
    for (const b of B) {
      b.x += b.vx * dt; b.y += b.vy * dt; const sp = Math.hypot(b.vx, b.vy);
      if (sp > 0) { const ns = Math.max(0, sp - 70 * dt); b.vx *= ns / sp; b.vy *= ns / sp; }
      // pockets
      for (const [px, py] of this.pockets()) if (Math.hypot(b.x - px, b.y - py) < 7.5) { b.in = true; b.vx = b.vy = 0; this.potted.push(b.n); this.snd = 'pocket'; Audio.sfx('pocket'); if (b.n === 0) this.scratch = true; break; }
      if (b.in) continue;
      if (b.x < R) { b.x = R; b.vx = -b.vx * 0.82; Audio.sfx('cushion'); } if (b.x > this.tw - R) { b.x = this.tw - R; b.vx = -b.vx * 0.82; Audio.sfx('cushion'); }
      if (b.y < R) { b.y = R; b.vy = -b.vy * 0.82; Audio.sfx('cushion'); } if (b.y > this.th - R) { b.y = this.th - R; b.vy = -b.vy * 0.82; Audio.sfx('cushion'); }
    }
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j]; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d < R * 2 && d > 0) {
        const nx = dx / d, ny = dy / d, ov = R * 2 - d; a.x -= nx * ov / 2; a.y -= ny * ov / 2; b.x += nx * ov / 2; b.y += ny * ov / 2;
        const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rel > 0) { a.vx -= rel * nx * 0.96; a.vy -= rel * ny * 0.96; b.vx += rel * nx * 0.96; b.vy += rel * ny * 0.96; if (rel > 15) { Audio.sfx('clack'); this.snd = this.snd || 'clack'; } }
      }
    }
  }
  pockets() { const w = this.tw, h = this.th; return [[0, 0], [w / 2, -2], [w, 0], [0, h], [w / 2, h + 2], [w, h]]; }
  skipNow() { if (this.phase === 'done') return; this.potted = []; this.scratch = false; this.shots = 15; for (const b of this.balls) { b.vx = 0; b.vy = 0; } this.resolve(); this.msg = 'Skipped together. Rack \'em up another night.'; } // HOLD TO SKIP: ends on the current score
  resolve() {
    const who = this.turn; const pts = this.potted.filter(n => n > 0).reduce((s, n) => s + (n === 9 ? 2 : 1), 0);
    this.scores[who] += pts;
    const names = this.app.chars.map(c => c === 'james' ? 'James' : 'Sarah');
    if (this.scratch) { const c = this.balls[0]; c.in = false; c.x = this.tw * 0.25; c.y = this.th / 2; this.turn = 1 - who; this.msg = 'Scratch! ' + names[this.turn] + '\'s turn'; }
    else if (pts > 0) this.msg = names[who] + ' sinks it! +' + pts;
    else { this.turn = 1 - who; this.msg = names[this.turn] + '\'s turn'; }
    this.msgT = 2;
    this.shots = (this.shots || 0) + 1;
    if (this.balls.slice(1).every(b => b.in) || this.shots >= 16) { this.phase = 'done'; const s = this.scores; this.winner = s[0] === s[1] ? 'tie' : this.app.chars[s[0] > s[1] ? 0 : 1]; this.bark = this.winner && this.winner !== 'james' && this.winner !== 'tie' && this.app.chars.includes('james') ? rollBark(this.app, s[0] * 31 + s[1] * 7 + (this.shots || 0)) : null; this.msg = this.winner === 'tie' ? 'A tie! Next round is on both of you.' : (this.winner === 'james' ? 'James' : 'Sarah') + ' wins!' + (this.bark ? '  James: "' + this.bark + '"' : ''); this.msgT = 99; Audio.sfx('clear'); }
    else this.phase = 'aim';
  }
  draw(g) {
    const VW = this.app.VW, VH = this.app.VH; const tx = this.tx, ty = this.ty, tw = this.tw, th = this.th;
    g.fillStyle = '#2a1a2a'; g.fillRect(0, 0, VW, VH); for (let y = 0; y < VH; y += 4) { g.fillStyle = y % 8 ? '#2e1e30' : '#261826'; g.fillRect(0, y, VW, 2); }
    const bz = Math.min(2, Math.max(0, ((this.shots || 0) - 4) / 4)), tt = performance.now() / 1000; // round two kicks in: the table sways a little
    g.save(); if (bz) g.translate(Math.round(Math.sin(tt * 1.4) * bz), Math.round(Math.sin(tt * 1.9) * bz * 0.5));
    // hanging lamp glow
    g.globalAlpha = 0.12; g.fillStyle = '#ffe8a0'; g.fillRect(tx - 10, ty - 14, tw + 20, th + 28); g.globalAlpha = 1;
    g.fillStyle = '#5a3018'; g.fillRect(tx - 12, ty - 12, tw + 24, th + 24); g.fillStyle = '#7a4424'; g.fillRect(tx - 12, ty - 12, tw + 24, 3);
    for (let i = 1; i < 8; i++) { g.fillStyle = '#e8d8a8'; g.fillRect(tx + tw * i / 8, ty - 8, 1, 1); g.fillRect(tx + tw * i / 8, ty + th + 7, 1, 1); }
    g.fillStyle = '#1e7a4a'; g.fillRect(tx - 4, ty - 4, tw + 8, th + 8); g.fillStyle = '#24905a'; g.fillRect(tx, ty, tw, th);
    for (let i = 0; i < 40; i++) { g.fillStyle = '#2a9a62'; g.fillRect(tx + (i * 37) % tw, ty + (i * 53) % th, 1, 1); }
    g.fillStyle = '#2a9a62'; g.fillRect(tx + tw * 0.25, ty, 1, th);
    for (const [px, py] of this.pockets()) { g.fillStyle = '#0e0a10'; g.fillRect(tx + px - 5, ty + py - 5, 10, 10); g.fillRect(tx + px - 6, ty + py - 4, 12, 8); }
    // aim line
    const c = this.balls[0];
    if (this.phase === 'aim' && this.myTurn && !c.in) {
      const ca = Math.cos(this.angle), sa = Math.sin(this.angle);
      let hit = null; for (let s = 6; s < 260; s += 2) { const x = c.x + ca * s, y = c.y + sa * s; if (x < 0 || y < 0 || x > tw || y > th) break; for (const b of this.balls) if (b !== c && !b.in && Math.hypot(b.x - x, b.y - y) < R * 2) { hit = [x, y]; break; } if (hit) break; if (s % 6 === 0) { g.fillStyle = '#ffffff'; g.globalAlpha = 0.6; g.fillRect(tx + x, ty + y, 1, 1); g.globalAlpha = 1; } }
      if (hit) { g.strokeStyle = '#ffffff'; g.globalAlpha = 0.5; g.strokeRect(tx + hit[0] - R + 0.5, ty + hit[1] - R + 0.5, R * 2, R * 2); g.globalAlpha = 1; }
      // cue stick
      const back = 8 + this.power * 24; for (let s = 0; s < 70; s++) { const x = c.x - ca * (back + s), y = c.y - sa * (back + s); g.fillStyle = s < 3 ? '#3a7ad0' : s < 6 ? '#f4efe6' : s > 50 ? '#3a2018' : '#c8945e'; g.fillRect(Math.round(tx + x), Math.round(ty + y), 2, 2); }
      // power bar
      g.fillStyle = '#1a1220'; g.fillRect(tx + tw + 16, ty, 8, th); g.fillStyle = this.power > 0.7 ? '#ff5a3a' : '#ffd75e'; g.fillRect(tx + tw + 17, ty + th - Math.round(th * this.power), 6, Math.round(th * this.power));
    }
    for (const b of this.balls) {
      if (b.in) continue; const x = Math.round(tx + b.x), y = Math.round(ty + b.y);
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x - 3, y - 2, 8, 7);
      g.fillStyle = COLORS[b.n]; g.fillRect(x - 3, y - 4, 6, 8); g.fillRect(x - 4, y - 3, 8, 6);
      if (b.n === 9) { g.fillStyle = '#fff6e0'; g.fillRect(x - 4, y - 3, 8, 2); g.fillRect(x - 4, y + 1, 8, 2); }
      if (b.n > 0) { g.fillStyle = '#fff6e0'; g.fillRect(x - 1, y - 1, 2, 2); }
      g.fillStyle = '#ffffff'; g.fillRect(x - 2, y - 3, 1, 1);
    }
    g.restore();
    if (bz) { g.globalAlpha = 0.05 * bz; g.fillStyle = '#ff9a7a'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
    // HUD
    const safe = this.app.safe; const names = this.app.chars.map(ch => ch === 'james' ? 'JAMES' : 'SARAH');
    [0, 1].forEach(i => { const x = i === 0 ? safe.l + 6 : VW - safe.r - 6; const al = i === 0 ? 'left' : 'right'; const act = this.turn === i && this.phase !== 'done'; g.drawImage(this.app.faces[this.app.chars[i]], i === 0 ? x : x - 12, safe.t + 4); drawText(g, names[i] + ' ' + this.scores[i], i === 0 ? x + 15 : x - 15, safe.t + 7, act ? '#ffd75e' : '#c8b8d0', { align: al, outline: '#1a1220' }); if (act) drawText(g, 'YOUR SHOT', i === 0 ? x + 15 : x - 15, safe.t + 17, '#fff6e0', { align: al }); });
    drawText(g, 'SHOOTERS - 9 BALL', VW / 2, safe.t + 4, '#7affd0', { align: 'center', outline: '#1a1220' }); if (this.phase !== 'done') drawText(g, 'shots left ' + (16 - (this.shots || 0)), VW / 2, safe.t + 14, '#c8b8d0', { align: 'center', outline: '#1a1220' });
    if (this.msgT > 0) drawText(g, this.msg, VW / 2, ty + th + 13, '#fff6e0', { align: 'center', outline: '#1a1220' });
    else if (this.phase === 'aim') drawText(g, this.myTurn ? 'Drag back and release to shoot' : 'Friend is aiming...', VW / 2, ty + th + 13, '#c8b8d0', { align: 'center', outline: '#1a1220' });
  }
}
