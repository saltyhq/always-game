// Ping pong mini-game: garage table, first to 7, with a shared rally counter.
import { Audio } from './audio.js';
import { Input } from './input.js';
import { Net } from './net.js';
import { drawText } from './font.js';
import { clamp } from './util.js';
import { rollBark } from './barks.js';
export class PingPong {
  constructor(app) {
    this.app = app; this.t = 0; const VW = app.VW, VH = app.VH;
    this.w = Math.min(VW - 60, 320); this.h = Math.min(VH - 50, 130); this.ox = Math.round((VW - this.w) / 2); this.oy = Math.round((VH - this.h) / 2) + 8;
    this.pad = [this.h / 2, this.h / 2]; this.ph = 26; this.score = [0, 0]; this.rally = 0; this.best = 0; this.serve(0); this.netAcc = 0; this.state = 'play'; this.wall0 = Date.now(); this.maxT = 120;
  }
  skipNow() { if (this.state === 'done') return; this.state = 'play'; this.wall0 = 1; this.wallCheck(); } // HOLD TO SKIP: ends on the current score
  wallCheck() {
    const host = this.app.mode !== 'online' || Net.isHost;
    if (!host || this.state !== 'play') return false;
    if (!this.wall0) this.wall0 = Date.now();
    if ((Date.now() - this.wall0) / 1000 <= (this.maxT || 120)) return false;
    const [a, b] = this.score; this.state = 'done'; this.winner = this.app.chars[b > a ? 1 : 0]; Audio.sfx('clear'); this.bark = this.winner && this.winner !== 'james' && this.winner !== 'tie' && this.app.chars.includes('james') ? rollBark(this.app, a * 31 + b * 7 + (this.best || 0)) : null;
    return true;
  }
  serve(dir) { this.bx = this.w / 2; this.by = this.h / 2; const s = dir === 0 ? (Math.random() < 0.5 ? -1 : 1) : dir; this.vx = s * 110; this.vy = (Math.random() - 0.5) * 80; this.wait = 1.0; this.z = 0; this.rally = 0; }
  bounce(i, off) { this.bx = i === 0 ? 10 : this.w - 10; this.vx = clamp(-this.vx * 1.05, -260, 260); this.vy = off * 120 + this.vy * 0.3; this.rally++; this.best = Math.max(this.best, this.rally); this.snd = 'paddle'; Audio.sfx('paddle'); this.missT = 0; }
  mySide() { return this.app.mode === 'online' ? (Net.isHost ? 0 : 1) : -1; }
  onNet(m) {
    if (m.t !== 'mg') return;
    if (m.e === 'pad' && Net.isHost) { this.pad[1] = m.y; this.gPing = m.gp || 0; }
    // the guest saw its own paddle hit the ball (judged on its phone): honour it if the ball really is at that end and heading there
    if (m.e === 'phit' && Net.isHost && this.state === 'play' && this.vx > 0 && this.bx > this.w - 40) this.bounce(1, clamp(m.off, -1, 1));
    if (m.e === 'pp' && !Net.isHost) { this.snap = { bx: m.b[0], by: m.b[1], vx: m.v ? m.v[0] : 0, vy: m.v ? m.v[1] : 0, ts: m.ts || Net.now(), wait: m.w || 0 }; if (this.snap.vx <= 0) this.sentHit = false; this.pad[0] = m.p0; this.score = m.s; this.rally = m.r; this.best = m.best; this.state = m.st; if (m.snd && !(m.snd === 'paddle' && this.localPaddleAt && performance.now() - this.localPaddleAt < 400)) Audio.sfx(m.snd); }
  }
  update(dt) {
    this.t += dt; const host = this.app.mode !== 'online' || Net.isHost; const mode = this.app.mode;
    // paddle control
    const side = this.mySide(); const sp = 170 * dt;
    const moveKb = (i, up, dn) => { if (up) this.pad[i] -= sp; if (dn) this.pad[i] += sp; };
    for (const p of Input.pointers.values()) {
      const left = p.x < this.app.VW / 2; const ty = p.y - this.oy; const i = mode === 'local' ? (left ? 0 : 1) : (side >= 0 ? side : 0);
      if (mode === 'online' || mode === 'solo' || mode === 'local') this.pad[i] += (ty - this.pad[i]) * Math.min(1, dt * 20);
    }
    const K = Input.keys;
    if (mode === 'local') { moveKb(0, K.has('KeyW'), K.has('KeyS')); moveKb(1, K.has('ArrowUp'), K.has('ArrowDown')); }
    else { const i = side >= 0 ? side : 0; moveKb(i, K.has('ArrowUp') || K.has('KeyW'), K.has('ArrowDown') || K.has('KeyS')); }
    if (mode === 'solo') { const tgt = this.vx > 0 ? this.by + Math.sin(this.t * 2) * 8 : this.h / 2; this.pad[1] += clamp(tgt - this.pad[1], -120 * dt, 120 * dt); }
    this.pad = this.pad.map(p => clamp(p, this.ph / 2, this.h - this.ph / 2));
    if (!host) {
      this.netAcc += dt; if (this.netAcc > 0.033) { this.netAcc = 0; Net.send({ t: 'mg', e: 'pad', y: Math.round(this.pad[1]), gp: Net.ping }); }
      // guest: the ball moves smoothly between host packets (extrapolated on the shared clock, with wall bounces)
      const S = this.snap; if (S && this.state === 'play') { let el = Math.max(0, Math.min(0.25, (Net.now() - S.ts) / 1000 - S.wait)); let x = S.bx + S.vx * el, y = S.by + S.vy * el; if (y < 2) y = 4 - y; if (y > this.h - 2) y = 2 * (this.h - 2) - y; this.bx = x; this.by = clamp(y, 2, this.h - 2);
        // my paddle, my judgement: if I see the ball on my paddle, it's a hit (sent to the host, shown right away)
        if (S.vx > 0 && !this.sentHit && Math.abs(this.bx - (this.w - 10)) < 5 && Math.abs(this.by - this.pad[1]) < this.ph / 2 + 3) { const off = (this.by - this.pad[1]) / (this.ph / 2); this.sentHit = true; Net.send({ t: 'mg', e: 'phit', off: +off.toFixed(2) }); Audio.sfx('paddle'); this.localPaddleAt = performance.now();
          this.snap = { bx: this.w - 10, by: this.by, vx: -clamp(S.vx * 1.05, -260, 260), vy: off * 120 + S.vy * 0.3, ts: Net.now(), wait: 0 }; } }
      return;
    }
    if (this.state === 'play') {
      if (this.wait > 0) this.wait -= dt;
      else {
        this.bx += this.vx * dt; this.by += this.vy * dt; this.z = Math.abs(Math.sin(this.bx / this.w * Math.PI * 2));
        if (this.by < 2 || this.by > this.h - 2) { this.vy = -this.vy; this.by = clamp(this.by, 2, this.h - 2); }
        const px = [10, this.w - 10];
        for (let i = 0; i < 2; i++) {
          const dir = i === 0 ? -1 : 1;
          if (Math.sign(this.vx) === dir && Math.abs(this.bx - px[i]) < 4 && Math.abs(this.by - this.pad[i]) < this.ph / 2 + 3) this.bounce(i, (this.by - this.pad[i]) / (this.ph / 2));
        }
        // online: before the guest loses a point, wait out the network delay in case its phone saw a hit (phit)
        const grace = this.app.mode === 'online' && Net.peer ? clamp(((Net.ping || 0) + (this.gPing || 0)) / 2000 + 0.08, 0.08, 0.35) : 0;
        if (this.bx > this.w + 6 && grace) { this.missT = (this.missT || 0) + dt; if (this.missT < grace) { this.bx = this.w + 6; } } else this.missT = 0;
        if (this.bx < -6 || (this.bx > this.w + 6 && (!grace || this.missT >= grace))) { this.missT = 0; const scorer = this.bx < 0 ? 1 : 0; this.score[scorer]++; this.snd = 'point'; Audio.sfx('point'); if (this.score[scorer] >= 7) { this.state = 'done'; this.winner = this.app.chars[scorer]; Audio.sfx('clear'); } else this.serve(scorer === 0 ? 1 : -1); }
        if (Math.floor(this.bx / (this.w / 2)) !== Math.floor((this.bx - this.vx * dt) / (this.w / 2))) { Audio.sfx('tablebounce'); }
      }
      if (this.wallCheck()) return;
    } else { this.doneT = (this.doneT || 0) + dt; if (this.doneT > 3 && !this.finished) { this.finished = true; this.app.miniDone('pingpong', { winner: this.winner, best: this.best }); } }
    if (this.app.mode === 'online') { this.netAcc += dt; if (this.netAcc > 0.04) { this.netAcc = 0; Net.send({ t: 'mg', e: 'pp', ts: Math.round(Net.now()), b: [Math.round(this.bx), Math.round(this.by)], v: [Math.round(this.vx), Math.round(this.vy)], w: this.wait > 0 ? +this.wait.toFixed(2) : 0, p0: Math.round(this.pad[0]), s: this.score, r: this.rally, best: this.best, st: this.state, snd: this.snd }); this.snd = null; } }
  }
  draw(g) {
    const VW = this.app.VW, VH = this.app.VH, ox = this.ox, oy = this.oy, w = this.w, h = this.h;
    g.fillStyle = '#3a3448'; g.fillRect(0, 0, VW, VH); for (let x = 0; x < VW; x += 24) { g.fillStyle = '#423c52'; g.fillRect(x, 0, 12, VH * 0.4); }
    g.fillStyle = '#5a4a3a'; g.fillRect(0, VH * 0.4, VW, VH * 0.6); for (let y = VH * 0.4; y < VH; y += 6) { g.fillStyle = '#504234'; g.fillRect(0, y, VW, 1); }
    g.fillStyle = '#7a7a8a'; g.fillRect(ox + 10, oy + h + 4, 4, 20); g.fillRect(ox + w - 14, oy + h + 4, 4, 20);
    g.fillStyle = '#1a3a6a'; g.fillRect(ox - 4, oy - 4, w + 8, h + 8); g.fillStyle = '#2a5aa0'; g.fillRect(ox, oy, w, h); g.fillStyle = '#ffffff'; g.fillRect(ox, oy, w, 1); g.fillRect(ox, oy + h - 1, w, 1); g.fillRect(ox, oy + h / 2, w, 1);
    g.fillStyle = '#e8e8f0'; g.fillRect(ox + w / 2 - 1, oy - 6, 2, h + 12); for (let y = 0; y < h; y += 3) { g.fillStyle = '#b8b8c8'; g.fillRect(ox + w / 2 - 2, oy + y, 4, 1); }
    const cols = this.app.chars.map(c => c === 'james' ? '#5cc9b8' : '#ffd76a');
    [0, 1].forEach(i => { const x = i === 0 ? ox + 6 : ox + w - 10; const y = Math.round(oy + this.pad[i] - this.ph / 2); g.fillStyle = '#1a1220'; g.fillRect(x - 1, y - 1, 6, this.ph + 2); g.fillStyle = '#e84a4a'; g.fillRect(x, y, 4, this.ph); g.fillStyle = cols[i]; g.fillRect(x, y, 4, 3); });
    const bx = Math.round(ox + this.bx), by = Math.round(oy + this.by), lift = Math.round((this.z || 0) * 8);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(bx - 2, by - 1, 4, 3); g.fillStyle = '#fff6e0'; g.fillRect(bx - 2, by - 2 - lift, 4, 4); g.fillStyle = '#ff8a3a'; g.fillRect(bx, by - 2 - lift, 1, 1);
    const safe = this.app.safe; const names = this.app.chars.map(c => c === 'james' ? 'JAMES' : 'SARAH');
    drawText(g, names[0] + ' ' + this.score[0], safe.l + 22, safe.t + 6, cols[0], { outline: '#1a1220' }); g.drawImage(this.app.faces[this.app.chars[0]], safe.l + 6, safe.t + 4);
    drawText(g, this.score[1] + ' ' + names[1], VW - safe.r - 22, safe.t + 6, cols[1], { align: 'right', outline: '#1a1220' }); g.drawImage(this.app.faces[this.app.chars[1]], VW - safe.r - 18, safe.t + 4);
    drawText(g, 'RALLY ' + this.rally + '   BEST ' + this.best, VW / 2, safe.t + 6, '#fff6e0', { align: 'center', outline: '#1a1220' });
    if (this.state === 'done') drawText(g, (this.winner === 'james' ? 'James' : 'Sarah') + ' wins! Best rally: ' + this.best, VW / 2, oy + h + 12, '#ffd75e', { align: 'center', outline: '#1a1220' });
    if (this.state === 'done' && this.bark) drawText(g, 'James: "' + this.bark + '"', VW / 2, oy + h + 24, '#5cc9b8', { align: 'center', outline: '#1a1220' });
    else drawText(g, 'Slide your finger to move your paddle. First to 7!', VW / 2, oy + h + 12, '#c8b8d0', { align: 'center', outline: '#1a1220' });
  }
}
