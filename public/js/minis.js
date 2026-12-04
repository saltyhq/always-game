// Two-phone co-op side games. Every game is built for two separate devices online:
// each phone reads only its own touches, the host runs the shared state and the guest mirrors it.
// In practice mode (one player, no friend online) a gentle AI partner fills the empty seat.
import { Audio } from './audio.js';
import { Input } from './input.js';
import { Net } from './net.js';
import { drawText, wrapText, textWidth } from './font.js';
import { clamp, rng, hashStr } from './util.js';
import { buildBackground, drawBackground } from './art.js';
import { icon } from './icons.js';
import { drawClub, drawFan, drawTable } from './brewhaha.js';

const INK = '#1a1220', CREAM = '#fff6e0', GOLD = '#ffd75e';
function box(g, x, y, w, h, col = '#2a1e3a', edge = '#4a3a66') { g.fillStyle = INK; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = col; g.fillRect(x, y, w, h); g.fillStyle = edge; g.fillRect(x, y, w, 1); }
function disc(g, cx, cy, r, col) { g.fillStyle = col; for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1); } }
function ring(g, cx, cy, r, col) { g.fillStyle = col; for (let a = 0; a < 64; a++) { const t = a / 64 * Math.PI * 2; g.fillRect(Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r), 2, 2); } }

class Duo {
  constructor(app, def) {
    this.app = app; this.def = def; this.t = 0; this.pt = 0; this.phase = 'intro'; this.rdy = [false, false]; this.cd = 0; this.netAcc = 0;
    this.prevPtr = new Set(); this.inbox = { n: 0, ev: [], h: false, x: null, y: null }; this.pend = { n: 0, ev: [] }; this.res = null; this.doneT = 0; this.parts = []; this.shakeT = 0;
    this.bg = def.bg ? buildBackground(def.bg, app.VH) : null;
    Input.padMode = false; Input.btnDown = {}; Input.stick = null;
    if (app.useOld) app.useOld(!!(app.cur && app.cur.ci >= 7));
    this.init();
  }
  init() {}
  get online() { return this.app.mode === 'online'; }
  get host() { return !this.online || Net.isHost; }
  get me() { return this.online ? (Net.isHost ? 0 : 1) : 0; }
  get them() { return 1 - this.me; }
  get aiOn() { return !this.online || !Net.peer; }
  get VW() { return this.app.VW; } get VH() { return this.app.VH; } get safe() { return this.app.safe; }
  name(i) { return this.app.chars[i] === 'james' ? 'James' : 'Sarah'; }
  col(i) { return this.app.chars[i] === 'james' ? '#5cc9b8' : '#ffd76a'; }
  hero(g, i, pose, x, y, flip = false, fps = 8) { const set = this.app.heroSprites[this.app.chars[i]]; const fr = set[pose] || set.idle; const f = fr[Math.floor(this.t * fps) % fr.length][flip ? 1 : 0]; g.drawImage(f, Math.round(x - f.width / 2), Math.round(y - f.height)); }
  face(g, i, x, y) { g.drawImage(this.app.faces[this.app.chars[i]], Math.round(x), Math.round(y)); }
  readInput() {
    const ents = [...Input.pointers.entries()]; const presses = [];
    for (const [id, p] of ents) if (!this.prevPtr.has(id)) presses.push({ x: p.x, y: p.y });
    this.prevPtr = new Set(ents.map(e => e[0]));
    let n = presses.length; if (Input.keyPressed('Space', 'KeyZ', 'Enter')) n++;
    const last = ents.length ? ents[ents.length - 1][1] : null;
    return { n, presses, ptrs: ents.map(e => e[1]), h: ents.length > 0 || Input.keys.has('Space') || Input.keys.has('KeyZ'), x: last ? last.x : null, y: last ? last.y : null };
  }
  update(dt) {
    this.t += dt; const inp = this.readInput(); Input.consumeTaps();
    if (this.shakeT > 0) this.shakeT -= dt;
    if (this.phase === 'intro') {
      if (inp.n && !this.rdy[this.me] && this.t > 0.4) { this.rdy[this.me] = true; Audio.sfx('confirm'); if (!this.host) Net.send({ t: 'mg', e: 'rdy' }); }
      if (this.host && this.aiOn && this.t > 0.9) this.rdy[1] = true;
      if (this.host && this.rdy[0] && this.rdy[1]) { this.phase = 'count'; this.cd = 3; this.lastCd = 4; }
    } else if (this.phase === 'count') {
      this.cd -= dt; const c = Math.ceil(this.cd); if (c !== this.lastCd && c > 0) { this.lastCd = c; Audio.sfx('select'); }
      if (this.host && this.cd <= 0) { this.phase = 'play'; this.pt = 0; Audio.sfx('confirm'); this.start(); }
    } else if (this.phase === 'play') {
      this.pt += dt;
      const mine = this.local(inp, dt) || { n: 0, ev: [] }; mine.ev = mine.ev || [];
      if (this.host) { const other = this.aiOn ? (this.ai(dt) || { n: 0, ev: [] }) : this.takeInbox(); other.ev = other.ev || []; const ins = []; ins[this.me] = mine; ins[this.them] = other; if (this.phase === 'play') this.sim(dt, ins); }
      else { this.pend.n += mine.n || 0; this.pend.ev.push(...mine.ev); this.pend.h = mine.h; this.pend.x = mine.x; this.pend.y = mine.y; }
    } else if (this.phase === 'done') {
      this.doneT += dt;
      if (this.host && !this.fin && ((this.doneT > 3 && inp.n) || this.doneT > 8)) { this.fin = true; this.app.miniDone(this.def.id, this.res || {}); }
    }
    this.netAcc += dt;
    if (this.online && this.netAcc >= 0.05) {
      this.netAcc = 0;
      if (this.host) Net.send({ t: 'mg', e: 'st', ph: this.phase, cd: this.cd, rdy: this.rdy, pt: this.pt, res: this.res, d: this.pack() });
      else if (this.phase === 'play' && (this.pend.n || this.pend.ev.length || this.pend.h !== this.sentH || this.pend.x !== this.sentX || this.pend.y !== this.sentY || this.netKeep++ > 4)) {
        Net.send({ t: 'mg', e: 'in', n: this.pend.n, h: this.pend.h, x: this.pend.x, y: this.pend.y, ev: this.pend.ev }); this.sentH = this.pend.h; this.sentX = this.pend.x; this.sentY = this.pend.y; this.netKeep = 0; this.pend = { n: 0, ev: [] };
      }
    }
    for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; p.life -= dt; } this.parts = this.parts.filter(p => p.life > 0);
    this.after(dt);
  }
  onNet(m) {
    if (m.t !== 'mg') return;
    if (this.host) {
      if (m.e === 'rdy') this.rdy[1] = true;
      if (m.e === 'in') { this.inbox.n += m.n || 0; if (m.ev) this.inbox.ev.push(...m.ev); this.inbox.h = m.h; this.inbox.x = m.x; this.inbox.y = m.y; }
    } else if (m.e === 'st') {
      const prev = this.phase; this.phase = m.ph; this.cd = m.cd; this.rdy = m.rdy; this.res = m.res;
      if (prev !== 'play' && m.ph === 'play') { this.pt = m.pt; this.start(); }
      if (prev === 'play' && m.ph === 'done') Audio.sfx('clear');
      if (m.ph === 'play' && Math.abs(this.pt - m.pt) > 0.25) this.pt = m.pt;
      this.unpack(m.d || []);
    }
  }
  takeInbox() { const i = this.inbox; this.inbox = { n: 0, ev: [], h: i.h, x: i.x, y: i.y }; return i; }
  finish(res) { if (this.phase === 'done') return; this.res = res; this.phase = 'done'; this.doneT = 0; Audio.sfx('clear'); this.confetti(this.VW / 2, this.VH / 2, 40); }
  confetti(x, y, n) { const cols = ['#ff7a9a', GOLD, '#7affd0', '#9ad0ff', CREAM]; for (let i = 0; i < n; i++) this.parts.push({ x, y, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 140 - 20, g: 200, life: 1 + Math.random(), c: cols[i % cols.length] }); }
  start() {} local() { return { n: 0, ev: [] }; } ai() { return { n: 0, ev: [] }; } sim() {} after() {} pack() { return []; } unpack() {} drawScene() {}
  draw(g) {
    const VW = this.VW, VH = this.VH, s = this.safe;
    g.save(); if (this.shakeT > 0) g.translate(Math.round((Math.random() - 0.5) * 4), Math.round((Math.random() - 0.5) * 3));
    this.drawScene(g); g.restore();
    for (const p of this.parts) { g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); }
    if (this.phase === 'play' || this.phase === 'count') drawText(g, this.def.title, VW / 2, s.t + 4, '#7affd0', { align: 'center', outline: INK });
    if (this.phase === 'intro') this.drawIntro(g);
    if (this.phase === 'count') { const c = Math.max(1, Math.ceil(this.cd)); drawText(g, '' + c, VW / 2, VH / 2 - 14, GOLD, { align: 'center', scale: 4, outline: INK }); }
    if (this.phase === 'done' && this.res) {
      const w = Math.min(VW - 40, 300); const lines = wrapText(this.res.text || '', w - 16); const h = 36 + lines.length * 10; const x = (VW - w) / 2, y = Math.round(VH / 2 - h / 2);
      box(g, x, y, w, h, '#2a1e3a'); drawText(g, this.res.title || 'Done!', VW / 2, y + 6, GOLD, { align: 'center', scale: 2, outline: INK });
      lines.forEach((l, i) => drawText(g, l, VW / 2, y + 26 + i * 10, CREAM, { align: 'center' }));
      if (this.doneT > 3) drawText(g, this.host ? 'Tap to continue' : 'Waiting for your friend...', VW / 2, y + h + 6, '#c8b8d0', { align: 'center', outline: INK });
    }
  }
  drawIntro(g) {
    const VW = this.VW, VH = this.VH; g.globalAlpha = 0.55; g.fillStyle = '#140c1c'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1;
    const w = Math.min(VW - 30, 320); const lines = []; for (const l of this.def.how) lines.push(...wrapText(l, w - 20));
    const h = 64 + lines.length * 10; const x = Math.round((VW - w) / 2), y = Math.max(this.safe.t + 4, Math.round((VH - h) / 2));
    box(g, x, y, w, h, '#2a1e3a'); drawText(g, this.def.title, VW / 2, y + 6, GOLD, { align: 'center', scale: 2, outline: INK });
    if (this.def.sub) drawText(g, this.def.sub, VW / 2, y + 24, '#c8b8d0', { align: 'center' });
    lines.forEach((l, i) => drawText(g, l, x + 10, y + 36 + i * 10, CREAM));
    const fy = y + h - 18;
    [0, 1].forEach(i => { const fx = VW / 2 + (i === 0 ? -100 : 14); this.face(g, i, fx, fy - 2); const ok = this.rdy[i]; const meTxt = i === this.me ? (ok ? 'READY!' : 'TAP TO READY') : (ok ? 'READY!' : (this.online && !Net.peer ? 'offline' : 'waiting...')); drawText(g, meTxt, fx + 15, fy, ok ? '#7affb0' : (i === this.me && Math.floor(this.t * 3) % 2 ? GOLD : '#c8b8d0')); });
    if (this.online && !Net.peer) drawText(g, 'Friend offline: a practice partner fills in.', VW / 2, y + h + 5, '#c8b8d0', { align: 'center', outline: INK });
    else if (!this.online) drawText(g, 'Practice mode: an AI friend plays the other phone.', VW / 2, y + h + 5, '#c8b8d0', { align: 'center', outline: INK });
  }
}

// ---------------------------------------------------------------- 1. Tug of war over the last chip (Puerta Vallarta)
class Tug extends Duo {
  init() { this.r = 0; this.pulse = [0, 0]; this.cnt = [0, 0]; this.dur = 16; }
  local(inp) { if (inp.n) { this.pulse[this.me] = 0.15; Audio.sfx('point', 1 + Math.random() * 0.2); } return { n: inp.n }; }
  ai(dt) { const rate = this.r > 0.4 ? 4.5 : this.r < -0.4 ? 8.5 : 6.8; return { n: Math.random() < rate * dt ? 1 : 0 }; }
  sim(dt, ins) {
    for (const i of [0, 1]) if (ins[i].n) { this.cnt[i] += ins[i].n; this.pulse[i] = 0.15; }
    this.r = clamp(this.r + ((ins[1].n || 0) - (ins[0].n || 0)) * 0.03, -1, 1);
    if (Math.abs(this.r) >= 1 || this.pt >= this.dur) {
      const w = this.r === 0 ? -1 : this.r < 0 ? 0 : 1; Audio.sfx('pv');
      this.finish({ title: w < 0 ? 'Dead even!' : this.name(w) + ' gets the last chip!', text: (w < 0 ? 'Nobody lets go. ' : '') + 'Then Lupe drops a fresh basket on the table. "On the house. Again." Everybody wins at Puerta Vallarta.', winner: w < 0 ? 'tie' : this.app.chars[w] });
    }
  }
  after(dt) { this.pulse = this.pulse.map(p => Math.max(0, p - dt)); }
  pack() { return [+this.r.toFixed(3), this.cnt[0], this.cnt[1]]; }
  unpack(d) { if (d[1] > this.cnt[0]) this.pulse[0] = 0.15; if (d[2] > this.cnt[1]) this.pulse[1] = 0.15; this.r = d[0]; this.cnt = [d[1], d[2]]; }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, t = this.t;
    g.fillStyle = '#e8a060'; g.fillRect(0, 0, VW, VH); for (let x = 0; x < VW; x += 16) { g.fillStyle = (x / 16) % 2 ? '#e09658' : '#eca866'; g.fillRect(x, 0, 8, VH * 0.62); }
    const cols = ['#ff5a7a', '#ffd23a', '#5ad0a0', '#5a9aff', '#ff8a3a']; for (let row = 0; row < 2; row++) { const yy = 22 + row * 18; g.fillStyle = INK; g.fillRect(0, yy, VW, 1); for (let x = 4, k = row; x < VW; x += 14, k++) { g.fillStyle = cols[k % 5]; for (let j = 0; j < 6; j++) g.fillRect(x + j, yy + 1, 10 - j * 2 > 0 ? 10 - j * 2 : 1, 1); g.fillRect(x + 2, yy + 1, 6, 5); } }
    drawText(g, 'PUERTA VALLARTA', VW / 2, 48, '#7a2a1a', { align: 'center', scale: 2 });
    const ty = Math.round(VH * 0.66); g.fillStyle = '#7a4424'; g.fillRect(20, ty, VW - 40, 8); g.fillStyle = '#5a3018'; g.fillRect(20, ty + 8, VW - 40, 3); g.fillStyle = '#c8402a'; g.fillRect(30, ty - 2, VW - 60, 3);
    g.fillStyle = '#5a3018'; g.fillRect(40, ty + 11, 4, VH - ty); g.fillRect(VW - 44, ty + 11, 4, VH - ty);
    g.fillStyle = '#c8402a'; g.fillRect(0, VH - 14, VW, 14);
    const cx = VW / 2, span = Math.min(110, VW * 0.26); const bx = cx + this.r * span;
    for (const side of [-1, 1]) { const sx = cx + side * (span + 18); disc(g, sx, ty - 5, 9, '#e8e0d0'); disc(g, sx, ty - 7, 7, '#d82a1a'); drawText(g, 'SALSA', sx, ty + 14, '#5a3018', { align: 'center' }); }
    this.hero(g, 0, this.pulse[0] > 0 ? 'push' : 'lift', bx - 34, ty - 2, false, 10); this.hero(g, 1, this.pulse[1] > 0 ? 'push' : 'lift', bx + 34, ty - 2, true, 10);
    g.fillStyle = '#8a5a2a'; g.fillRect(bx - 26, ty - 10, 52, 2);
    disc(g, bx, ty - 6, 10, '#a86a2a'); g.fillStyle = '#c88a3a'; g.fillRect(bx - 9, ty - 10, 18, 3);
    g.fillStyle = '#ffd23a'; for (let i = 0; i < 6; i++) { const ox = -7 + i * 3, oy = -16 + (i % 2) * 2; g.fillRect(bx + ox, ty + oy, 3, 4); g.fillRect(bx + ox + 1, ty + oy - 1, 1, 1); }
    const left = Math.max(0, this.dur - this.pt); drawText(g, left.toFixed(1) + 's', VW / 2, this.safe.t + 16, CREAM, { align: 'center', outline: INK });
    if (this.phase === 'play') { const mx = this.me === 0 ? 50 : VW - 50; drawText(g, 'TAP!', mx, VH / 2 - 40, Math.floor(t * 6) % 2 ? GOLD : CREAM, { align: 'center', scale: 3, outline: INK }); drawText(g, 'pull ' + (this.me === 0 ? 'left' : 'right'), mx, VH / 2 - 16, CREAM, { align: 'center', outline: INK }); }
    [0, 1].forEach(i => { const x = i === 0 ? this.safe.l + 8 : VW - this.safe.r - 8; drawText(g, this.name(i) + ' ' + this.cnt[i], x, this.safe.t + 16, this.col(i), { align: i ? 'right' : 'left', outline: INK }); });
  }
}

// ---------------------------------------------------------------- 2. Hold On: both thumbs on the glass (The Fall)
class Hold extends Duo {
  init() { this.prog = 0; this.grip = [0.6, 0.6]; this.inside = [false, false]; this.aiSlip = 0; }
  tgt(i) { const VW = this.VW, VH = this.VH; const k = clamp(this.pt / 14, 0.15, 1); const sp = 0.55 + i * 0.17 + this.pt * 0.008;
    return { x: VW / 2 + Math.sin(this.pt * sp + i * 2.1) * VW * 0.3 * k, y: VH * 0.56 + Math.cos(this.pt * (sp + 0.21) + i) * VH * 0.2 * k, r: Math.round(clamp(24 - this.pt * 0.25, 15, 24)) }; }
  local(inp) { const T = this.tgt(this.me); let ins = Input.keys.has('Space') || Input.keys.has('KeyZ'); for (const p of inp.ptrs) if (Math.hypot(p.x - T.x, p.y - T.y) < T.r * 1.3) ins = true; this.inside[this.me] = ins; return { h: ins }; }
  ai(dt) { this.aiSlip -= dt; if (this.aiSlip < -2 && Math.random() < dt * 0.25) this.aiSlip = 0.6; return { h: this.aiSlip <= 0 }; }
  sim(dt, ins) {
    for (const i of [0, 1]) { const h = !!ins[i].h; this.inside[i] = h; this.grip[i] = clamp(this.grip[i] + (h ? 0.7 : -0.8) * dt, 0, 1); }
    const prev = this.prog;
    if (this.grip[0] > 0.3 && this.grip[1] > 0.3) this.prog += dt * 0.05; else if (this.grip[0] === 0 || this.grip[1] === 0) this.prog = Math.max(0, this.prog - dt * 0.05);
    if ((prev < 0.33 && this.prog >= 0.33) || (prev < 0.66 && this.prog >= 0.66)) { this.shakeT = 0.4; Audio.sfx('wind'); }
    if (this.prog >= 1) this.finish({ title: 'Got you.', text: '"I\'m not letting go." "I know. You never do." Falling down is part of it. So is the hand that pulls you up.' });
  }
  pack() { return [+this.prog.toFixed(3), +this.grip[0].toFixed(2), +this.grip[1].toFixed(2), this.inside[0] ? 1 : 0, this.inside[1] ? 1 : 0]; }
  unpack(d) { const my = this.inside[this.me]; this.prog = d[0]; this.grip = [d[1], d[2]]; this.inside = [!!d[3], !!d[4]]; if (this.phase === 'play') this.inside[this.me] = my; }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, t = this.t; drawBackground(g, this.bg, t * 4, 0, VW, VH, t);
    g.globalAlpha = 0.35; g.fillStyle = '#140c1c'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1;
    const ex = Math.round(VW * 0.62), ey = Math.round(VH * 0.38);
    g.fillStyle = '#5a4a5a'; g.fillRect(0, ey, ex, VH - ey); g.fillStyle = '#7a6a7a'; g.fillRect(0, ey, ex, 3); g.fillStyle = '#4a9a6a'; g.fillRect(0, ey - 2, ex, 2);
    for (let y = ey + 8; y < VH; y += 12) for (let x = (y / 12) % 2 ? 4 : 10; x < ex - 4; x += 16) { g.fillStyle = '#4a3a4a'; g.fillRect(x, y, 6, 3); }
    g.fillStyle = '#3a2a3a'; g.fillRect(ex - 2, ey, 3, VH - ey);
    this.hero(g, 0, 'lift', ex - 10, ey, false, 4);
    const hang = Math.round((1 - this.prog) * (VH - ey - 40)) + 20; const hy = ey + hang;
    g.fillStyle = '#e8c8a0'; g.fillRect(ex - 2, ey - 4, 3, hang - 10);
    this.hero(g, 1, 'climb', ex + 2, hy, true, this.inside[1] ? 6 : 1);
    const bw = 8, bh = VH * 0.5, bx = this.safe.l + 8, by = VH * 0.25; box(g, bx, by, bw, bh, INK); g.fillStyle = '#ff7a9a'; const ph = Math.round(bh * this.prog); g.fillRect(bx, by + bh - ph, bw, ph); g.drawImage(icon('heart', '#ff7a9a', '#ffd0dc'), bx - 3, by - 16);
    if (this.phase === 'play' || this.phase === 'intro' || this.phase === 'count') {
      const T = this.tgt(this.me); const ins = this.inside[this.me]; const pr = T.r + Math.sin(t * 6) * 2;
      g.globalAlpha = ins ? 0.35 : 0.18; disc(g, T.x, T.y, T.r, ins ? '#ff7a9a' : CREAM); g.globalAlpha = 1; ring(g, T.x, T.y, pr, ins ? '#ff7a9a' : GOLD);
      g.drawImage(icon(ins ? 'heart' : 'heartEmpty', '#ff7a9a', '#ffd0dc'), Math.round(T.x - 6), Math.round(T.y - 6));
      drawText(g, ins ? 'HOLDING' : 'THUMB HERE', T.x, T.y + T.r + 6, ins ? '#ff9ab0' : GOLD, { align: 'center', outline: INK });
    }
    [0, 1].forEach(i => { const x = VW - this.safe.r - 92, y = this.safe.t + 18 + i * 22; this.face(g, i, x, y - 2); box(g, x + 15, y, 60, 7, INK); g.fillStyle = this.grip[i] > 0.3 ? '#7affb0' : '#ff5a5a'; g.fillRect(x + 15, y, Math.round(60 * this.grip[i]), 7); drawText(g, i === this.me ? 'you' : (this.inside[i] ? 'holding on' : 'slipping!'), x + 15, y + 9, '#c8b8d0'); });
    if (this.phase === 'play' && this.pt < 6) drawText(g, 'Put your thumb on the glass. Somewhere, so is your friend.', VW / 2, VH - this.safe.b - 12, CREAM, { align: 'center', outline: INK });
  }
}

// ---------------------------------------------------------------- 3. Long-distance duet: call and response rhythm
const BPM = 104, BEAT = 60 / BPM;
function duetChart() {
  const r = rng(hashStr('always-duet')); const scale = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6']; const N = [];
  const phrase = (start, slot, dens) => { const ps = []; for (let b = 0; b < 4; b++) { ps.push(b); if (dens > 1 && r.int(0, 2) === 0 && b < 3) ps.push(b + 0.5); } ps.forEach(b => N.push({ t: start + b, s: slot, p: scale[r.int(0, scale.length - 1)] })); };
  for (let bar = 0; bar < 4; bar++) phrase(4 + bar * 4, bar % 2, 1);
  for (let bar = 0; bar < 4; bar++) phrase(20 + bar * 4, bar % 2, 2);
  for (let b = 36; b < 52; b += (b % 4 === 3 ? 1 : 1)) { if (b % 2 === 0) N.push({ t: b, s: 2, p: scale[(b / 2) % scale.length] }); else N.push({ t: b, s: (b % 4 === 1) ? 0 : 1, p: scale[r.int(0, 5)] }); }
  N.push({ t: 52, s: 2, p: 'C6' });
  return N.sort((a, b) => a.t - b.t).map((n, i) => ({ ...n, i }));
}
const ROOTS = ['C4', 'A4', 'F4', 'G4'];
class Duet extends Duo {
  init() { this.chart = duetChart(); this.hits = [[], []]; this.flash = [0, 0]; this.lastBeat = -1; this.endT = 54 * BEAT; this.judgeTxt = null; }
  start() { Audio.stop(); }
  myNotes(slot) { return this.chart.filter(n => n.s === slot || n.s === 2); }
  local(inp, dt) {
    const ev = []; const me = this.me; const now = this.pt;
    for (let k = 0; k < inp.n; k++) {
      let best = null, bd = 1e9; for (const n of this.myNotes(me)) { if (this.hits[me][n.i]) continue; const d = Math.abs(n.t * BEAT - now); if (d < bd) { bd = d; best = n; } }
      if (best && bd < 0.17) { const q = bd < 0.075 ? 'p' : 'g'; this.hits[me][best.i] = q; ev.push(best.i + q); Audio.sfx('note' + best.p.replace('#', 's')); this.flash[me] = 0.2; this.judgeTxt = { s: q === 'p' ? 'PERFECT' : 'GOOD', t: 0.5 }; }
      else { Audio.sfx('whiff'); this.judgeTxt = { s: 'early!', t: 0.4 }; }
    }
    for (const n of this.myNotes(me)) if (!this.hits[me][n.i] && now - n.t * BEAT > 0.2) { this.hits[me][n.i] = 'm'; ev.push(n.i + 'm'); }
    return { n: inp.n, ev };
  }
  ai() { const ev = []; for (const n of this.myNotes(1)) if (!this.hits[1][n.i] && this.pt >= n.t * BEAT + (n.i % 3) * 0.02) { const q = Math.random() < 0.08 ? 'm' : Math.random() < 0.7 ? 'p' : 'g'; ev.push(n.i + q); } return { ev }; }
  sim(dt, ins) {
    const other = this.them; for (const e of ins[other].ev) { const i = parseInt(e, 10), q = e.slice(-1); if (!this.hits[other][i]) { this.hits[other][i] = q; if (q !== 'm') { this.flash[other] = 0.2; if (this.aiOn || true) Audio.sfx('note' + this.chart[i].p, 0.5 + 0.5); } } }
    if (this.pt > this.endT) {
      let tot = 0, got = 0, both = 0, bothTot = 0;
      for (const n of this.chart) { const slots = n.s === 2 ? [0, 1] : [n.s]; for (const s of slots) { tot++; const q = this.hits[s][n.i]; if (q === 'p') got += 1; else if (q === 'g') got += 0.6; } if (n.s === 2) { bothTot++; if (this.hits[0][n.i] && this.hits[0][n.i] !== 'm' && this.hits[1][n.i] && this.hits[1][n.i] !== 'm') both++; } }
      const pct = Math.round(got / Math.max(1, tot) * 100);
      this.finish({ title: pct >= 80 ? 'Perfect harmony!' : pct >= 50 ? 'Duet complete' : 'Off-key, on-heart', text: 'Two cities, one phone call, one song. Harmony ' + pct + '%. Together notes: ' + both + '/' + bothTot + '. "Sing it again tomorrow?" "Same time."', score: pct });
    }
  }
  after(dt) {
    this.flash = this.flash.map(f => Math.max(0, f - dt)); if (this.judgeTxt) { this.judgeTxt.t -= dt; if (this.judgeTxt.t <= 0) this.judgeTxt = null; }
    if (this.phase === 'play') { const b = Math.floor(this.pt / BEAT); if (b !== this.lastBeat && b >= 0 && b < 54) { this.lastBeat = b; if (b % 2 === 0) Audio.sfx('note' + ROOTS[Math.floor(b / 4) % 4]); else Audio.sfx('tablebounce'); } }
  }
  pack() { const enc = (s) => this.chart.map(n => this.hits[s][n.i] || '.').join(''); return [enc(0), enc(1)]; }
  unpack(d) { const other = this.them; const s = d[other] || ''; for (let i = 0; i < s.length; i++) { if (s[i] !== '.' && !this.hits[other][i]) { this.hits[other][i] = s[i]; if (s[i] !== 'm') { this.flash[other] = 0.2; Audio.sfx('note' + this.chart[i].p); } } } }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, s = this.safe, t = this.t; drawBackground(g, this.bg, t * 3, 0, VW, VH, t);
    g.globalAlpha = 0.4; g.fillStyle = '#140c1c'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1;
    const hitX = s.l + 70, speed = 70; const lanes = [Math.round(VH * 0.38), Math.round(VH * 0.7)];
    [0, 1].forEach(i => { const y = lanes[i]; g.fillStyle = i === this.me ? '#3a2a5a' : '#2a2040'; g.fillRect(0, y - 11, VW, 22); g.fillStyle = this.col(i); g.fillRect(0, y - 12, VW, 1); g.fillRect(0, y + 11, VW, 1);
      this.hero(g, i, this.flash[i] > 0 ? 'cheer' : 'talk', s.l + 22, y + 10, false, 6); drawText(g, i === this.me ? 'YOU' : this.name(i), s.l + 22, y - 22, this.col(i), { align: 'center', outline: INK });
      ring(g, hitX, y, 9 + (this.flash[i] > 0 ? 2 : 0), i === this.me ? GOLD : '#c8b8d0'); });
    for (const n of this.chart) {
      const x = hitX + (n.t * BEAT - this.pt) * speed; if (x < -10 || x > VW + 10) continue;
      const slots = n.s === 2 ? [0, 1] : [n.s];
      if (n.s === 2) { g.fillStyle = '#ff9ab0'; g.fillRect(Math.round(x), lanes[0], 1, lanes[1] - lanes[0]); }
      for (const sl of slots) { const q = this.hits[sl][n.i]; if (q && q !== 'm') continue; const y = lanes[sl]; disc(g, x, y, 6, q === 'm' ? '#5a4a6a' : n.s === 2 ? '#ff9ab0' : this.col(sl)); g.fillStyle = INK; g.fillRect(Math.round(x) + 1, y - 4, 1, 6); g.fillRect(Math.round(x) - 1, y + 1, 3, 2); }
    }
    if (this.judgeTxt) drawText(g, this.judgeTxt.s, hitX, lanes[this.me] - 24, this.judgeTxt.s === 'PERFECT' ? GOLD : CREAM, { align: 'center', outline: INK });
    if (this.phase === 'play') { const b = Math.floor(this.pt / BEAT); const sect = b < 4 ? 'Count in...' : b < 36 ? 'Call and response: tap when YOUR notes hit the ring' : 'Pink notes: tap together!'; drawText(g, sect, VW / 2, VH - s.b - 12, CREAM, { align: 'center', outline: INK }); }
    drawText(g, 'on the phone, miles apart', VW / 2, s.t + 16, '#c8b8d0', { align: 'center', outline: INK });
  }
}

// ---------------------------------------------------------------- 4. Kitchen Rush: each phone has half the ingredients
const INGS = [
  { n: 'Tortilla', c: '#f2d8a0', d: '#c8a060' }, { n: 'Rice', c: '#fff6e0', d: '#d8ccb0' }, { n: 'Beans', c: '#8a4a32', d: '#5a2a1a' }, { n: 'Cheese', c: '#ffd23a', d: '#d89a1a' },
  { n: 'Carne', c: '#9a5a32', d: '#6a3a1a' }, { n: 'Salsa', c: '#e83a3a', d: '#a81a1a' }, { n: 'Lettuce', c: '#6ac04a', d: '#3a8a2a' }, { n: 'Guac', c: '#9ad05a', d: '#5a9a2a' }];
const DISHES = ['Burrito', 'Tacos', 'Nachos', 'Quesadilla', 'Bowl', 'Enchilada', 'Tostada', 'Chimichanga'];
class Kitchen extends Duo {
  init() { const r = rng(hashStr('pv-kitchen')); this.orders = []; for (let k = 0; k < 30; k++) { const len = 3 + Math.min(2, Math.floor(k / 3)); const seq = []; let last = -1; for (let j = 0; j < len; j++) { let side = j === 0 ? r.int(0, 1) : (r.int(0, 3) === 0 ? last : 1 - last); const ing = side * 4 + r.int(0, 3); if (seq.includes(ing)) { j--; continue; } seq.push(ing); last = side; } this.orders.push({ dish: DISHES[k % DISHES.length], seq }); } this.k = 0; this.j = 0; this.plates = 0; this.miss = 0; this.dur = 70; this.splat = 0; this.aiWait = 0; this.pressFx = -1; this.pressT = 0; }
  btnRects() { const VW = this.VW, VH = this.VH, s = this.safe; const m = s.l + 6, w = (VW - s.l - s.r - 12 - 18) / 4, h = 40, y = VH - s.b - h - 4; return [0, 1, 2, 3].map(i => ({ x: Math.round(m + i * (w + 6)), y: Math.round(y), w: Math.round(w), h, ing: this.me * 4 + i })); }
  local(inp) { const ev = []; const rs = this.btnRects(); for (const p of inp.presses) for (const b of rs) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y - 6 && p.y <= b.y + b.h) ev.push(b.ing); ['Digit1', 'Digit2', 'Digit3', 'Digit4'].forEach((k, i) => { if (Input.keyPressed(k)) ev.push(this.me * 4 + i); }); if (ev.length) { this.pressFx = ev[ev.length - 1]; this.pressT = 0.15; } return { ev }; }
  ai(dt) { const o = this.orders[this.k]; const need = o && o.seq[this.j]; if (need === undefined || need < 4) { this.aiWait = 0; return { ev: [] }; } this.aiWait += dt; if (this.aiWait > 0.75 + (this.j % 2) * 0.3) { this.aiWait = 0; return { ev: [need] }; } return { ev: [] }; }
  sim(dt, ins) {
    this.splat = Math.max(0, this.splat - dt);
    for (const s of [0, 1]) for (const ing of ins[s].ev) {
      if (ing < s * 4 || ing >= s * 4 + 4) continue; const o = this.orders[this.k];
      if (ing === o.seq[this.j]) { this.j++; Audio.sfx('gem'); if (this.j >= o.seq.length) { this.plates++; this.k++; this.j = 0; Audio.sfx('pv'); this.confetti(this.VW / 2, this.VH * 0.45, 14); } }
      else { this.miss++; this.j = 0; this.splat = 0.7; this.shakeT = 0.25; Audio.sfx('splat'); }
    }
    if (this.pt >= this.dur || this.plates >= 12) { const p = this.plates; this.finish({ title: p >= 8 ? 'Kitchen legends!' : p >= 4 ? 'Shift complete' : 'Rough first shift', text: p + ' plates out, ' + this.miss + ' on the floor. Lupe hands you both an apron: "Come back tomorrow. That\'s how getting back up works. One plate at a time."', plates: p }); }
  }
  after(dt) { this.pressT = Math.max(0, this.pressT - dt); }
  pack() { return [this.k, this.j, this.plates, this.miss, +this.splat.toFixed(2)]; }
  unpack(d) { if (d[2] > this.plates) this.confetti(this.VW / 2, this.VH * 0.45, 14); if (d[3] > this.miss) this.shakeT = 0.25; [this.k, this.j, this.plates, this.miss, this.splat] = d; }
  chip(g, ing, x, y, w, h, hi) { const I = INGS[ing]; box(g, x, y, w, h, hi ? '#5a3a2a' : '#3a2a22', hi ? GOLD : '#6a4a3a'); disc(g, x + 12, y + h / 2, Math.min(8, h / 2 - 3), I.d); disc(g, x + 12, y + h / 2 - 1, Math.min(7, h / 2 - 4), I.c); drawText(g, I.n, x + 23, y + h / 2 - 3, CREAM); }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, s = this.safe, t = this.t;
    for (let y = 0; y < VH; y += 8) for (let x = 0; x < VW; x += 8) { g.fillStyle = ((x + y) / 8) % 2 ? '#e8d8b8' : '#d8e8e0'; g.fillRect(x, y, 8, 8); }
    g.fillStyle = '#b8582a'; g.fillRect(0, VH * 0.52, VW, 6); g.fillStyle = '#8a8a96'; g.fillRect(0, VH * 0.52 + 6, VW, VH);
    const o = this.orders[this.k] || this.orders[0]; const tw = Math.min(VW - 120, 60 + o.seq.length * 44), tx = Math.round(VW / 2 - tw / 2), ty = s.t + 16;
    g.fillStyle = CREAM; g.fillRect(tx, ty, tw, 34); g.fillStyle = '#d8ccb0'; g.fillRect(tx, ty + 33, tw, 2); drawText(g, 'ORDER #' + (this.k + 1) + ': ' + o.dish.toUpperCase(), tx + 4, ty + 3, '#7a2a1a');
    o.seq.forEach((ing, j) => { const x = tx + 6 + j * 44, y = ty + 13; const owner = ing < 4 ? 0 : 1; const done = j < this.j, cur = j === this.j; g.globalAlpha = done ? 0.4 : 1; disc(g, x + 6, y + 8, 6, INGS[ing].d); disc(g, x + 6, y + 7, 5, INGS[ing].c); this.face(g, owner, x + 14, y + 2); g.globalAlpha = 1; if (done) g.drawImage(icon('check', '#4ac04a', '#ffffff'), x, y + 2); if (cur && Math.floor(t * 4) % 2) { g.fillStyle = '#ff5a3a'; g.fillRect(x - 2, y + 17, 32, 2); } });
    const px = VW / 2, py = Math.round(VH * 0.47); disc(g, px, py, 22, '#f4efe6'); disc(g, px, py - 1, 18, '#ffffff');
    if (this.splat > 0) { for (let i = 0; i < 8; i++) disc(g, px + Math.cos(i) * 14, py + Math.sin(i * 1.7) * 8, 4, '#a85a3a'); drawText(g, 'SPLAT! Start over', px, py + 26, '#e83a3a', { align: 'center', outline: INK }); }
    else for (let j = 0; j < this.j; j++) { const ing = o.seq[j]; disc(g, px - 6 + (j % 3) * 6, py - j * 3, 8 - j, INGS[ing].c); }
    this.hero(g, 0, 'push', s.l + 26, VH * 0.52, false, 4); this.hero(g, 1, 'push', VW - s.r - 26, VH * 0.52, true, 4);
    const need = o.seq[this.j]; const mine = need !== undefined && Math.floor(need / 4) === this.me;
    if (this.phase === 'play') drawText(g, mine ? 'YOUR INGREDIENT!' : 'Waiting on ' + this.name(this.them) + '...', VW / 2, VH * 0.52 + 12, mine ? GOLD : '#2a2a3a', { align: 'center', outline: mine ? INK : null });
    for (const b of this.btnRects()) this.chip(g, b.ing, b.x, b.y + (this.pressFx === b.ing && this.pressT > 0 ? 1 : 0), b.w, b.h, mine && need === b.ing && false);
    drawText(g, 'PLATES ' + this.plates, s.l + 8, s.t + 4, '#7a2a1a'); drawText(g, Math.max(0, Math.ceil(this.dur - this.pt)) + 's', VW - s.r - 8, s.t + 4, '#7a2a1a', { align: 'right' });
    if (this.phase === 'play' && this.pt < 7) drawText(g, 'Lupe: "Your friend has the other ingredients. On THEIR phone."', VW / 2, VH * 0.52 + 24, CREAM, { align: 'center', outline: INK });
  }
}

// ---------------------------------------------------------------- 5. Rooftop chase: two rooftops, one thief
class Rooftops extends Duo {
  init() { this.goal = 3400; this.run = [{ x: 0, y: 0, vy: 0, stun: 0 }, { x: 0, y: 0, vy: 0, stun: 0 }]; this.obs = [0, 1].map(lane => { const r = rng(hashStr('roof' + lane)); const L = []; let x = 220; while (x < this.goal - 120) { const type = r.int(0, 2) === 0 ? 'box' : 'gap'; L.push({ x, w: type === 'gap' ? r.int(32, 52) : 12, type }); x += r.int(130, 230); } return L; }); this.dur = 48; }
  stepRunner(R, lane, dt, jump, isAI) {
    const other = this.run[1 - lane]; let spd = 150; if (other.x - R.x > 180) spd = 185;
    if (R.stun > 0) { R.stun -= dt; spd = 0; }
    if (jump && R.y >= 0 && R.stun <= 0) { R.vy = -330; Audio.sfx(isAI ? 'jump2' : 'jump'); }
    R.vy += 1100 * dt; R.y += R.vy * dt; let ground = true;
    for (const o of this.obs[lane]) if (o.type === 'gap' && R.x + 4 > o.x && R.x - 4 < o.x + o.w) ground = false;
    if (ground && R.y >= 0) { R.y = 0; R.vy = 0; }
    if (!ground && R.y > 30) { R.stun = 1.0; R.y = 0; R.vy = 0; const o = this.obs[lane].find(o => o.type === 'gap' && R.x + 4 > o.x - 30 && R.x - 4 < o.x + o.w); R.x = (o ? o.x : R.x) - 24; if (!isAI) Audio.sfx('fall'); }
    R.x += spd * dt;
    for (const o of this.obs[lane]) if (o.type === 'box' && R.stun <= 0 && R.x + 4 > o.x && R.x - 4 < o.x + o.w && R.y > -14) { R.stun = 0.7; R.x = o.x - 12; if (!isAI) Audio.sfx('hurt'); }
    R.x = Math.min(R.x, this.goal);
  }
  local(inp, dt) { const R = this.run[this.me]; this.stepRunner(R, this.me, dt, inp.n > 0, false); return { x: Math.round(R.x * 10) / 10, y: Math.round(R.y), h: R.stun > 0 }; }
  ai(dt) { const R = this.run[1]; const next = this.obs[1].find(o => o.x + o.w > R.x - 2); const jump = next && next.x - R.x < (next.type === 'gap' ? 22 : 26) && next.x - R.x > 6 && Math.random() < 0.9; this.stepRunner(R, 1, dt, jump, true); return { x: R.x, y: R.y, h: R.stun > 0, ai: true }; }
  sim(dt, ins) {
    const o = this.them; if (!this.aiOn && ins[o].x != null) { const R = this.run[o]; R.x = ins[o].x; R.y = ins[o].y; R.stun = ins[o].h ? 0.1 : 0; }
    if (this.run[0].x >= this.goal && this.run[1].x >= this.goal) this.finish({ title: 'Caught him!', text: 'Two rooftops, one thief, zero chance. Officer Ruiz cuffs him and shakes his head: "You two should be on the payroll."', caught: true });
    else if (this.pt >= this.dur) this.finish({ title: 'He slipped away...', text: '...straight into Officer Ruiz, who was waiting at the bottom of the fire escape. "Teamwork includes me, you know."', caught: false });
  }
  pack() { const r = this.run; return [r[0].x, r[0].y, r[0].stun > 0 ? 1 : 0, r[1].x, r[1].y, r[1].stun > 0 ? 1 : 0].map(v => Math.round(v * 10) / 10); }
  unpack(d) { const o = this.them; this.run[o].x = d[o * 3]; this.run[o].y = d[o * 3 + 1]; this.run[o].stun = d[o * 3 + 2] ? 0.1 : 0; }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, s = this.safe, t = this.t; const meX = this.run[this.me].x; drawBackground(g, this.bg, meX * 0.5, 0, VW, VH, t);
    const top = s.t + 24, laneH = Math.floor((VH - top - s.b) / 2);
    [0, 1].forEach(i => {
      const R = this.run[i]; const y0 = top + i * laneH, gy = y0 + laneH - 16; const cam = R.x - 70; g.save(); g.beginPath(); g.rect(0, y0, VW, laneH); g.clip();
      g.fillStyle = i === this.me ? 'rgba(255,215,94,0.06)' : 'rgba(0,0,0,0)'; g.fillRect(0, y0, VW, laneH);
      const gaps = this.obs[i].filter(o => o.type === 'gap');
      for (let x = 0; x < VW; x += 2) { const wx = x + cam; if (gaps.some(o => wx > o.x && wx < o.x + o.w)) continue; g.fillStyle = '#3a3458'; g.fillRect(x, gy, 2, VH); g.fillStyle = '#8a80b0'; g.fillRect(x, gy, 2, 2); g.fillStyle = '#5a5280'; g.fillRect(x, gy + 2, 2, 2); if (Math.floor(wx / 14) % 3 === 0 && (Math.floor(wx) % 14) < 2) { g.fillStyle = '#ffd75e'; g.fillRect(x, gy + 6, 2, 3); } }
      for (const o of this.obs[i]) if (o.type === 'box') { const x = Math.round(o.x - cam); if (x < -20 || x > VW) continue; g.fillStyle = INK; g.fillRect(x - 1, gy - 15, o.w + 2, 15); g.fillStyle = '#8a8aa0'; g.fillRect(x, gy - 14, o.w, 14); g.fillStyle = '#5a5a70'; for (let k = 0; k < 3; k++) g.fillRect(x + 2, gy - 11 + k * 4, o.w - 4, 1); }
      const gx = Math.round(this.goal - cam + 30); if (gx < VW + 20) { const th = this.app.enemySprites.thug; const f = th[Math.floor(t * 8) % 2][1]; g.drawImage(f, gx - f.width / 2, gy - f.height); g.drawImage(icon('packet', '#c8a060', '#ffffff'), gx + 6, gy - 22); }
      g.restore();
      const pose = R.stun > 0 ? 'hurt' : R.y < -1 ? (R.vy < 0 ? 'jump' : 'fall') : 'run';
      g.globalAlpha = R.stun > 0 && Math.floor(t * 20) % 2 ? 0.5 : 1; this.hero(g, i, pose, 70, gy + Math.round(R.y), false, 12); g.globalAlpha = 1;
      drawText(g, i === this.me ? 'YOU' : this.name(i), 70, gy + Math.round(R.y) - 32, this.col(i), { align: 'center', outline: INK }); g.fillStyle = INK; g.fillRect(0, y0 + laneH - 1, VW, 1);
    });
    const bx = s.l + 40, bw = VW - s.l - s.r - 80, by = s.t + 18; box(g, bx, by, bw, 4, INK); [0, 1].forEach(i => this.face(g, i, bx + bw * (this.run[i].x / this.goal) - 6, by - 4 + i * 2)); g.drawImage(icon('flag', '#ff7a7a', '#ffffff'), bx + bw + 4, by - 5);
    if (this.phase === 'play' && this.pt < 5) drawText(g, 'TAP to jump. He is caught only when you BOTH reach him.', VW / 2, VH / 2 - 3, CREAM, { align: 'center', outline: INK });
  }
}

// ---------------------------------------------------------------- 6. Night drive: one steers in the fog, the other reads the map
class Drive extends Duo {
  init() { const r = rng(hashStr('drive-valley')); this.forks = []; for (let i = 0; i < 8; i++) this.forks.push({ d: 420 + i * 440, side: r.int(0, 1) ? 'R' : 'L' }); this.logs = []; for (let i = 0; i < 8; i++) for (let k = 0; k < 2; k++) this.logs.push({ d: 420 + i * 440 + 170 + k * 120, lane: r.int(-1, 1) }); this.end = this.forks[7].d + 380; this.d = 0; this.v = 95; this.carX = 0; this.call = null; this.callAge = 9; this.lost = 0; this.wrong = 0; this.bumps = 0; this.slow = 0; this.passed = new Set(); this.hitLogs = new Set(); }
  buildFog(VW, VH, carY) { const c = document.createElement('canvas'); c.width = VW * 2; c.height = VH; const g = c.getContext('2d'); const R = 60, cx0 = VW; for (let y = 0; y < VH; y += 2) for (let x = 0; x < VW * 2; x += 2) { const dx = x - cx0, dy = (y - carY + 30) * 0.8; const d = Math.hypot(dx, dy); if (d > R && !(y < carY && Math.abs(dx) < (carY - y) * 0.45 + 10 && carY - y < 75)) { g.fillStyle = d < R + 8 ? 'rgba(10,8,24,0.6)' : 'rgba(10,8,24,0.88)'; g.fillRect(x, y, 2, 2); } } this.fog = c; this.fogW = VW; }
  fi() { return this.forks.findIndex(f => this.d < f.d + 120); }
  driver() { const i = this.fi(); return (i < 0 ? 7 : i) < 4 ? 0 : 1; }
  forkAt(d) { for (const f of this.forks) if (d >= f.d && d < f.d + 120) return { f, k: (d - f.d) / 120 }; return null; }
  local(inp, dt) {
    const ev = []; const drv = this.driver() === this.me; const VW = this.VW;
    if (drv) { let st = 0; if (Input.keys.has('ArrowLeft') || Input.keys.has('KeyA')) st -= 1; if (Input.keys.has('ArrowRight') || Input.keys.has('KeyD')) st += 1; for (const p of inp.ptrs) st += p.x < VW / 2 ? -1 : 1; st = clamp(st, -1, 1); const fk = this.forkAt(this.d); const lim = fk ? 30 + fk.k * 60 : 40; this.carX = clamp(this.carX + st * 75 * dt, -lim, lim); if (this.lost > 0) this.carX = 0; }
    else { for (const p of inp.presses) { if (p.x < VW * 0.35) ev.push('L'); else if (p.x > VW * 0.65) ev.push('R'); } if (Input.keyPressed('ArrowLeft', 'KeyA')) ev.push('L'); if (Input.keyPressed('ArrowRight', 'KeyD')) ev.push('R'); if (ev.length) { this.call = ev[ev.length - 1]; this.callAge = 0; Audio.sfx('honk'); } }
    return { x: drv ? Math.round(this.carX) : null, ev };
  }
  ai(dt) { const drvAI = this.driver() === 1; const ev = []; if (drvAI) { const fk = this.forks.find(f => this.d < f.d + 120); let tgt = 0; if (fk && fk.d - this.d < 160) tgt = (fk.side === 'L' ? -1 : 1) * (20 + clamp((this.d - fk.d) / 120, 0, 1) * 60); const lg = this.logs.find(l => l.d > this.d && l.d - this.d < 60); if (lg && Math.abs(lg.lane * 26 - tgt) < 18) tgt = lg.lane <= 0 ? 26 : -26; this.carX += clamp(tgt - this.carX, -70 * dt, 70 * dt); return { x: this.carX }; } const fk = this.forks.find(f => this.d < f.d); if (fk && fk.d - this.d < 140 && this.aiCalled !== fk.d) { this.aiCalled = fk.d; ev.push(fk.side); } return { ev }; }
  sim(dt, ins) {
    const drv = this.driver(); if (drv !== this.me && ins[drv].x != null) this.carX = ins[drv].x;
    const nav = 1 - drv; for (const e of ins[nav].ev) { this.call = e; this.callAge = 0; }
    if (this.lost > 0) { this.lost -= dt; return; }
    this.slow = Math.max(0, this.slow - dt); this.d += (this.slow > 0 ? 45 : this.v) * dt;
    for (const f of this.forks) if (!this.passed.has(f.d) && this.d >= f.d + 120) { this.passed.add(f.d); const side = this.carX < 0 ? 'L' : 'R'; if (side !== f.side) { this.wrong++; this.lost = 2.2; this.d = f.d - 70; this.passed.delete(f.d); this.carX = 0; Audio.sfx('error'); } else Audio.sfx('checkpoint'); }
    for (const l of this.logs) if (!this.hitLogs.has(l.d) && Math.abs(this.d - l.d) < 6 && Math.abs(this.carX - l.lane * 26) < 14) { this.hitLogs.add(l.d); this.bumps++; this.slow = 1; this.shakeT = 0.3; Audio.sfx('crate'); }
    if (this.d >= this.end) this.finish({ title: 'The valley.', text: 'Dawn over green fields, an old road swallowed by flowers. ' + (this.wrong ? this.wrong + ' wrong turn' + (this.wrong > 1 ? 's' : '') + ', ' : 'Not one wrong turn, ') + 'and somehow the best drive of your lives.' });
  }
  after(dt) { this.callAge += dt; if (!this.host && this.phase === 'play' && this.lost <= 0) this.d += (this.slow > 0 ? 45 : this.v) * dt * 0.98; }
  pack() { return [Math.round(this.d), Math.round(this.carX), this.call || '', +this.callAge.toFixed(2), +this.lost.toFixed(2), this.wrong, +this.slow.toFixed(2)]; }
  unpack(d) { const wasDrv = this.driver() === this.me; if (Math.abs(this.d - d[0]) > 12 || d[4] > 0) this.d = d[0]; if (!wasDrv || d[4] > 0) this.carX = d[1]; if (d[2] && d[3] < this.callAge) { if (this.callAge > 0.5) Audio.sfx('honk'); this.call = d[2]; this.callAge = d[3]; } this.lost = d[4]; if (d[5] > this.wrong) Audio.sfx('error'); this.wrong = d[5]; if (d[6] > 0.9 && this.slow <= 0) this.shakeT = 0.3; this.slow = d[6]; }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, s = this.safe, t = this.t; const cx = VW / 2; const carY = VH - s.b - 34; const drvMe = this.driver() === this.me;
    g.fillStyle = '#3a6a3a'; g.fillRect(0, 0, VW, VH);
    for (let y = 0; y < VH; y += 6) { const wd = this.d + (carY - y); const h = (Math.floor(wd / 6) * 7919) % 97; if (h < 20) { g.fillStyle = h < 6 ? '#ff9ac0' : h < 12 ? '#fff1a8' : '#2e5a2e'; g.fillRect((h * 37) % VW, y, 2, 2); } }
    for (let k = Math.floor((this.d - 40) / 34); k < (this.d + VH + 40) / 34; k++) { const h = (k * 2654435761) >>> 0; for (const sd of [-1, 1]) { const off = 70 + (h >> (sd > 0 ? 3 : 9)) % Math.max(20, VW / 2 - 90); const x = Math.round(cx + sd * off), y = Math.round(carY - (k * 34 - this.d)); if ((h >> 5) % 5 === 0) { g.fillStyle = '#7a7a80'; g.fillRect(x - 8, y - 14, 16, 14); g.fillStyle = '#5a5a62'; g.fillRect(x - 6, y - 10, 4, 4); g.fillRect(x + 2, y - 10, 4, 4); g.fillStyle = '#4ab04a'; g.fillRect(x - 9, y - 15, 10, 3); g.fillRect(x + 4, y - 8, 4, 8); } else { disc(g, x, y + 2, 8, '#1e4a28'); disc(g, x, y, 8, '#2e7a3a'); disc(g, x - 2, y - 2, 4, '#4aa04a'); } } }
    const rows = []; for (let y = -4; y < VH + 4; y += 2) { const wd = this.d + (carY - y); const fk = this.forkAt(wd); rows.push({ y, wd, fk }); }
    for (const r of rows) {
      if (r.fk) { const off = r.fk.k * 60; for (const sd of [-1, 1]) { g.fillStyle = '#5a5a62'; g.fillRect(Math.round(cx + sd * off - 22), r.y, 44, 2); } }
      else { g.fillStyle = '#5a5a62'; g.fillRect(cx - 44, r.y, 88, 2); g.fillStyle = '#7a7a80'; g.fillRect(cx - 46, r.y, 2, 2); g.fillRect(cx + 44, r.y, 2, 2); if (Math.floor(r.wd / 12) % 2 === 0) { g.fillStyle = '#e8d070'; g.fillRect(cx - 1, r.y, 2, 2); } }
    }
    for (const f of this.forks) { const y = carY - (f.d + 110 - this.d); if (y < -20 || y > VH) continue; for (const sd of ['L', 'R']) { const x = cx + (sd === 'L' ? -60 : 60); const good = sd === f.side; if (drvMe) { box(g, x - 7, y - 10, 14, 12, '#6a4a2a'); drawText(g, '?', x, y - 8, CREAM, { align: 'center' }); } else { box(g, x - 9, y - 12, 18, 14, good ? '#2a8a4a' : '#8a2a2a'); g.drawImage(icon(good ? 'check' : 'cross', good ? '#7affb0' : '#ff7a7a', '#ffffff'), x - 6, y - 11); } } }
    for (const l of this.logs) { const y = carY - (l.d - this.d); if (y < -10 || y > VH) continue; const x = cx + l.lane * 26; g.fillStyle = INK; g.fillRect(x - 11, y - 4, 22, 8); g.fillStyle = '#8a5a2a'; g.fillRect(x - 10, y - 3, 20, 6); g.fillStyle = '#c8945e'; g.fillRect(x + 7, y - 3, 3, 6); }
    const carx = Math.round(cx + this.carX); g.fillStyle = INK; g.fillRect(carx - 9, carY - 13, 18, 26); g.fillStyle = '#d0603a'; g.fillRect(carx - 8, carY - 12, 16, 24); g.fillStyle = '#9ad0ff'; g.fillRect(carx - 6, carY - 8, 12, 5); g.fillStyle = '#fff6a0'; g.fillRect(carx - 7, carY - 13, 3, 2); g.fillRect(carx + 4, carY - 13, 3, 2);
    this.face(g, this.driver(), carx - 6, carY - 2);
    if (drvMe && this.phase === 'play') { if (!this.fog || this.fogW !== VW) this.buildFog(VW, VH, carY); g.drawImage(this.fog, Math.round(carx - VW), 0); }
    if (this.call && this.callAge < 2) { const nav = 1 - this.driver(); const bx = carx + 24, by = carY - 40; box(g, bx, by, 46, 18, CREAM, CREAM); this.face(g, nav, bx + 2, by + 3); drawText(g, this.call === 'L' ? 'LEFT!' : 'RIGHT!', bx + 16, by + 6, INK); }
    if (this.lost > 0) drawText(g, 'Dead end! Recalculating...', cx, VH / 2 - 10, GOLD, { align: 'center', scale: 2, outline: INK });
    if (this.phase === 'play') {
      if (drvMe) drawText(g, 'YOU DRIVE: hold left / right side. Fog! Listen to ' + this.name(1 - this.driver()) + '.', cx, s.t + 16, CREAM, { align: 'center', outline: INK });
      else { drawText(g, 'YOU NAVIGATE: you can see the right road. Call it!', cx, s.t + 16, CREAM, { align: 'center', outline: INK }); for (const [sd, x] of [['L', s.l + 34], ['R', VW - s.r - 34]]) { const cy = VH - Math.max(s.b, 4) - 28; disc(g, x, cy, 22, INK); disc(g, x, cy - 1, 20, this.call === sd && this.callAge < 0.3 ? GOLD : '#6ac0ff'); g.drawImage(icon(sd === 'L' ? 'arrowL' : 'arrowR', INK, INK), x - 6, cy - 7); drawText(g, sd === 'L' ? 'LEFT' : 'RIGHT', x, cy - 36, CREAM, { align: 'center', outline: INK }); } }
      const fi = this.fi(); if (fi === 4 && this.d < this.forks[4].d - 300) drawText(g, 'Switch seats! ' + this.name(1) + ' drives now.', cx, VH / 2 + 10, GOLD, { align: 'center', outline: INK });
    }
    const pb = Math.min(1, this.d / this.end); box(g, s.l + 8, s.t + 30, 6, 80, INK); g.fillStyle = '#7affb0'; g.fillRect(s.l + 8, s.t + 110 - Math.round(80 * pb), 6, Math.round(80 * pb));
  }
}

// ---------------------------------------------------------------- 7. Fourth wall: the loading screen that gets stuck
const LOAD_LINES = [[0, 'Uh. It\'s stuck at 99.'], [1, 'Classic.'], [0, 'Wait. Is that a giant A button? Has that always been there?'], [1, 'Hey. You two. Yes, you, holding the phones.'], [0, 'Tap at the EXACT same time. Three times. We\'ll kick it.']];
class Loading extends Duo {
  init() { this.bar = 0; this.kicks = 0; this.line = -1; this.lineT = 0; this.press = [-9, -9]; this.solo = 0; this.poked = 0; this.say = null; this.sayT = 0; this.kickFx = 0; }
  local(inp) { const ev = []; for (const p of inp.presses) { const hx = [this.VW / 2 - 40, this.VW / 2 + 40]; if (Math.abs(p.x - hx[this.me]) < 14 && Math.abs(p.y - (this.VH * 0.62 - 10)) < 16) ev.push('poke'); } return { n: inp.n, ev }; }
  ai() { if (this.press[0] > 0 && this.pt - this.press[0] > 0.12 && this.press[0] > this.press[1] + 0.6 && this.line >= 4) return { n: 1 }; return { n: 0 }; }
  speak(who, text) { this.say = { who, text }; this.sayT = 0; Audio.sfx('talk'); }
  sim(dt, ins) {
    if (this.pt < 2.5) this.bar = Math.min(0.99, this.pt / 2.2 * 0.99);
    this.lineT += dt; if (this.pt > 3.5 && this.line < LOAD_LINES.length - 1 && this.lineT > 2.6) { this.line++; this.lineT = 0; const [w, txt] = LOAD_LINES[this.line]; this.speak(w, txt); }
    for (const s of [0, 1]) { if (ins[s].ev.includes('poke')) { this.poked++; this.speak(s, this.poked > 2 ? 'Okay, who keeps poking me through the glass?' : 'Hey! That tickles.'); } }
    if (this.line >= 4 && this.kicks < 3) {
      for (const s of [0, 1]) if (ins[s].n) this.press[s] = this.pt;
      if (Math.abs(this.press[0] - this.press[1]) < 0.5 && this.press[0] > 0 && this.press[1] > 0) { this.kicks++; this.press = [-9, -9]; this.kickFx = 0.4; this.shakeT = 0.4; Audio.sfx('slam'); this.speak(this.kicks % 2, ['One!', 'Two!', 'THREE!'][this.kicks - 1]); if (this.kicks === 3) { this.bar = 1; this.doneAt = this.pt; this.confetti(this.VW / 2, this.VH * 0.4, 50); Audio.sfx('clear'); } }
      else for (const s of [0, 1]) if (this.press[s] > 0 && this.pt - this.press[s] > 0.6 && this.press[1 - s] < this.press[s]) { this.press[s] = -9; if (this.pt - this.solo > 2) { this.solo = this.pt; this.speak(1 - s, 'Together! Not one at a time.'); } }
    }
    if (this.doneAt && this.pt - this.doneAt > 1.2 && !this.thanked) { this.thanked = true; this.speak(1, 'Thanks. We\'ll take it from here.'); }
    if (this.doneAt && this.pt - this.doneAt > 3.4) this.finish({ title: 'LOADED. 100%', text: 'The game is not broken. It just needed two people. Most things do.' });
  }
  after(dt) { this.sayT += dt; this.kickFx = Math.max(0, this.kickFx - dt); }
  pack() { return [+this.bar.toFixed(3), this.kicks, this.say ? this.say.who : -1, this.say ? this.say.text : '', this.poked]; }
  unpack(d) { if (d[1] > this.kicks) { this.kickFx = 0.4; this.shakeT = 0.4; if (d[1] === 3) this.confetti(this.VW / 2, this.VH * 0.4, 50); } this.bar = d[0]; this.kicks = d[1]; if (d[3] && (!this.say || this.say.text !== d[3])) { this.say = { who: d[2], text: d[3] }; this.sayT = 0; } }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, t = this.t; g.fillStyle = '#0e0a14'; g.fillRect(0, 0, VW, VH);
    for (let i = 0; i < 40; i++) { g.fillStyle = '#2a2040'; g.fillRect((i * 97) % VW, (i * 53) % VH, 1, 1); }
    const bw = Math.min(260, VW - 80), bx = Math.round(VW / 2 - bw / 2), by = Math.round(VH * 0.62);
    drawText(g, this.kicks >= 3 ? 'CHAPTER LOADED' : 'LOADING NEXT CHAPTER...', VW / 2, by - 82, CREAM, { align: 'center', scale: 2 });
    const jig = this.kickFx > 0 ? Math.round(Math.sin(t * 60) * 2) : 0;
    box(g, bx, by + jig, bw, 12, INK, '#3a3050'); g.fillStyle = this.kicks >= 3 ? '#7affb0' : '#5aa8ff'; g.fillRect(bx + 1, by + 1 + jig, Math.round((bw - 2) * this.bar), 10);
    for (let x = bx + 1; x < bx + (bw - 2) * this.bar; x += 6) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x + Math.floor(t * 20) % 6, by + 2 + jig, 2, 8); }
    drawText(g, Math.floor(this.bar * 100) + '%', VW / 2, by + 16, CREAM, { align: 'center' });
    if (this.pt > 2.6 || this.phase !== 'play') { const walk = clamp((this.pt - 2.6) / 1.4, 0, 1); const hx = [bx - 30 + walk * (VW / 2 - 40 - bx + 30), bx + bw + 30 - walk * (bx + bw + 30 - VW / 2 - 40)];
      [0, 1].forEach(i => { const pose = this.kickFx > 0 ? 'punch' : walk < 1 ? 'run' : this.kicks >= 3 ? 'cheer' : (this.say && this.say.who === i && this.sayT < 2 ? 'talk' : 'idle'); this.hero(g, i, pose, hx[i], by - 1 + jig, i === 1, 8); }); }
    if (this.say && this.sayT < 2.8) { const hx = this.say.who === 0 ? VW / 2 - 40 : VW / 2 + 40; const lines = wrapText(this.say.text, 150); const w = Math.max(...lines.map(l => textWidth(l))) + 10; const x = clamp(Math.round(hx - w / 2), 6, VW - w - 6), y = by - 32 - lines.length * 9 - 10; box(g, x, y, w, lines.length * 9 + 6, CREAM, CREAM); lines.forEach((l, i) => drawText(g, l, x + 5, y + 3 + i * 9, INK)); }
    if (this.phase === 'play' && this.line >= 4 && this.kicks < 3) { drawText(g, 'BOTH TAP AT ONCE', VW / 2, VH - this.safe.b - 16, Math.floor(t * 4) % 2 ? GOLD : CREAM, { align: 'center', outline: INK }); [0, 1].forEach(i => { const pr = this.press[i] > 0 && this.pt - this.press[i] < 0.5; this.face(g, i, VW / 2 + (i ? 20 : -32), VH - this.safe.b - 32); if (pr) g.drawImage(icon('check', '#7affb0', '#fff'), VW / 2 + (i ? 34 : -46), VH - this.safe.b - 32); }); drawText(g, 'Kicks ' + this.kicks + '/3', VW / 2, VH - this.safe.b - 44, '#c8b8d0', { align: 'center' }); }
  }
}

// ---------------------------------------------------------------- 8. Brewhaha open mic: stand-up duet (first official date)
const JOKES = [
  ['I asked the bartender for a pool joke.', 'He said "Shooters is down the street."'],
  ['We met in a parking lot next to a police station.', 'Romantic AND legally supervised.'],
  ['On our first date I said "normal human hands" out loud.', 'She stayed anyway. Brave woman.'],
  ['This club is in a basement under a laundromat.', 'So if we bomb, at least we come out clean.'],
  ['Why don\'t pigeons pay for tacos?', 'They put it on their bill!'],
  ['I\'m reading a book about anti-gravity.', 'I literally cannot put it down.'],
  ['We are characters in a video game right now.', 'Two people are tapping on us. Hi! Stop it!'],
  ['Our first kiss was under the stars.', 'And a security light. Hi, Officer Ruiz!'],
  ['What do you call a fake noodle?', 'An impasta.'],
  ['I told my phone a joke.', 'It said "battery low." Tough crowd.'],
  ['My friend says I\'m indecisive.', '...Well. Yes and no.'],
  ['The mic stand is set for a giant.', 'Or for whoever is holding the phone. Hello, giant!'],
];
const HECKLES = ['BOO!', 'WHO ARE YOU?', 'LOUDER!', 'IS THIS A GAME?', 'PUT THE PHONE DOWN!', 'I CAN SEE YOUR THUMB!', 'MORE PUNS!', 'WHERE\'S THE DRINK MENU?', 'DO A BIT ABOUT PIGEONS!', 'SKIP THE CUTSCENE!'];
const ZINGS = ['Sir, this is a basement.', 'Thanks, Mom!', 'Heckle me after the tutorial.', 'Wow. Bold.', 'Nobody asked, Greg.', 'Tip your bartender!', 'That\'s my line!', 'Save it for the boss fight.'];
const CHALF = 22, CJ = 3.4, CTGT = 2.3;
class Comedy extends Duo {
  init() {
    const r = rng(2727); this.jokes = []; this.heck = [];
    const order = JOKES.map((_, i) => i).sort(() => r() - 0.5);
    for (let h = 0; h < 2; h++) {
      for (let k = 0; k < 6; k++) this.jokes.push({ i: this.jokes.length, j: order[h * 6 + k], t0: h * CHALF + 1.2 + k * CJ, s: h });
      for (let k = 0; k < 6; k++) this.heck.push({ i: this.heck.length, t0: h * CHALF + 2 + k * 3.1 + r() * 1.2, seat: Math.floor(r() * 6), line: HECKLES[Math.floor(r() * HECKLES.length)], zing: ZINGS[Math.floor(r() * ZINGS.length)], s: h });
    }
    this.jr = this.jokes.map(() => '.'); this.hr = this.heck.map(() => '.'); this.prevJ = this.jr.join(''); this.prevH = this.hr.join('');
    this.laughT = 0; this.cricket = 0; this.pop = []; this.judge = null; this.endT = CHALF * 2 + 0.6;
  }
  half() { return this.pt < CHALF ? 0 : 1; }
  comic() { return this.half(); } // slot 0 has the mic first, then they swap
  meter() { let m = 35; for (const c of this.jr) m += c === 'p' ? 12 : c === 'g' ? 7 : (c === 'm' || c === 'x') ? -6 : 0; for (const c of this.hr) m += c === 'z' ? 5 : c === 'i' ? -8 : 0; return clamp(m, 0, 100); }
  curJoke() { return this.jokes.find(j => this.pt >= j.t0 - 0.1 && this.pt < j.t0 + CJ - 0.1); }
  seats() { const s = this.safe, n = 6, x0 = s.l + 34, x1 = this.VW - s.r - 34; return Array.from({ length: n }, (_, i) => x0 + (x1 - x0) * i / (n - 1)); }
  activeHeck() { return this.heck.filter(h => this.hr[h.i] === '.' && this.pt >= h.t0 && this.pt < h.t0 + 2); }
  judgeTap(slot) { const j = this.curJoke(); if (!j || this.jr[j.i] !== '.' || j.s !== slot) return null; const d = Math.abs(this.pt - (j.t0 + CTGT)); if (this.pt < j.t0 + 0.6) return null; return { j, q: d < 0.1 ? 'p' : d < 0.22 ? 'g' : 'x' }; }
  local(inp) {
    const ev = []; const me = this.me;
    if (this.comic() === me) { if (inp.n) { const r = this.judgeTap(me); if (r) { this.jr[r.j.i] = r.q; ev.push('j' + r.j.i + r.q); this.judge = { s: r.q === 'p' ? 'PERFECT TIMING!' : r.q === 'g' ? 'NICE!' : 'TOO EARLY...', t: 0.8 }; } } }
    else for (const pr of inp.presses) { if (pr.y < this.VH * 0.55) continue; const seats = this.seats(); let best = -1, bd = 1e9; seats.forEach((x, i) => { const d = Math.abs(pr.x - x); if (d < bd) { bd = d; best = i; } }); const h = this.activeHeck().find(q => q.seat === best); if (h && bd < 40) { this.hr[h.i] = 'z'; ev.push('h' + h.i); Audio.sfx('point'); } else Audio.sfx('whiff'); }
    if (inp.n && this.comic() !== me && !inp.presses.length) { const h = this.activeHeck()[0]; if (h) { this.hr[h.i] = 'z'; ev.push('h' + h.i); } } // keyboard: zing the oldest heckler
    return { n: inp.n, ev };
  }
  ai() {
    const ev = [], ai = this.them;
    if (this.comic() === ai) { const j = this.curJoke(); if (j && this.jr[j.i] === '.' && j.s === ai) { const want = j.t0 + CTGT + ((j.i * 7) % 5 - 2) * 0.05; if (this.pt >= want) { const r = this.judgeTap(ai); if (r) { this.jr[r.j.i] = r.q; ev.push('j' + r.j.i + r.q); } } } }
    else for (const h of this.activeHeck()) if (this.pt > h.t0 + 0.7 + (h.i % 3) * 0.25 && (h.i % 7) !== 3) { this.hr[h.i] = 'z'; ev.push('h' + h.i); }
    return { ev };
  }
  sim(dt, ins) {
    for (const s of [0, 1]) for (const e of ins[s].ev || []) {
      if (e[0] === 'j') { const i = parseInt(e.slice(1), 10), q = e.slice(-1); if (this.jr[i] === '.' || s === this.me) this.jr[i] = q; }
      else if (e[0] === 'h') { const i = parseInt(e.slice(1), 10); if (this.hr[i] === '.' || this.hr[i] === 'z') this.hr[i] = 'z'; }
    }
    for (const j of this.jokes) if (this.jr[j.i] === '.' && this.pt > j.t0 + CTGT + 0.3) this.jr[j.i] = 'm';
    for (const h of this.heck) if (this.hr[h.i] === '.' && this.pt > h.t0 + 2) this.hr[h.i] = 'i';
    if (this.pt > this.endT) {
      const m = this.meter(), lands = this.jr.filter(c => c === 'p' || c === 'g').length, z = this.hr.filter(c => c === 'z').length;
      this.finish({ title: m >= 80 ? 'Standing ovation!' : m >= 50 ? 'Big laughs!' : 'Tough crowd', text: 'Laugh meter ' + m + '%. Punchlines landed ' + lands + '/12. Hecklers zinged ' + z + '/12. Kit: "Same time next week? You two are a natural duo."', score: m });
    }
  }
  after(dt) {
    this.laughT = Math.max(0, this.laughT - dt); this.cricket = Math.max(0, this.cricket - dt); if (this.judge) { this.judge.t -= dt; if (this.judge.t <= 0) this.judge = null; }
    const js = this.jr.join(''), hs = this.hr.join('');
    if (js !== this.prevJ) { for (let i = 0; i < js.length; i++) if (js[i] !== this.prevJ[i]) { if (js[i] === 'p' || js[i] === 'g') { this.laughT = js[i] === 'p' ? 1.4 : 0.9; Audio.sfx('clear'); for (let k = 0; k < (js[i] === 'p' ? 6 : 3); k++) this.pop.push({ x: this.seats()[Math.floor(Math.random() * 6)], y: this.VH - 44, t: 1, s: Math.random() < 0.5 ? 'HA!' : 'HAHA' }); } else { this.cricket = 1.6; Audio.sfx('whiff'); } } this.prevJ = js; }
    if (hs !== this.prevH) { for (let i = 0; i < hs.length; i++) if (hs[i] !== this.prevH[i] && hs[i] === 'z') { const h = this.heck[i]; this.pop.push({ x: this.seats()[h.seat], y: this.VH - 52, t: 1.4, s: h.zing, z: true }); this.laughT = Math.max(this.laughT, 0.6); } this.prevH = hs; }
    for (const p of this.pop) { p.t -= dt; p.y -= 14 * dt; } this.pop = this.pop.filter(p => p.t > 0);
  }
  pack() { return [this.jr.join(''), this.hr.join('')]; }
  unpack(d) { const [a = '', b = ''] = d; for (let i = 0; i < a.length; i++) if (a[i] !== '.') this.jr[i] = a[i]; for (let i = 0; i < b.length; i++) if (b[i] !== '.') this.hr[i] = b[i]; }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, s = this.safe, t = this.t; const floorY = Math.round(VH * 0.62), stageX = Math.round(VW * 0.5);
    drawClub(g, VW, VH, t, { floorY, stageX, stageW: 130, neonX: VW - s.r - 60, boardX: s.l + 8 });
    const play = this.phase === 'play', comic = play ? this.comic() : 0, crowd = 1 - comic;
    // comic at the mic, partner working the room at stage left
    const talking = play && this.curJoke(); const ok = this.laughT > 0;
    this.hero(g, comic, ok ? 'cheer' : talking ? 'talk' : 'idle', stageX - 8, floorY - 9, false, 6);
    this.hero(g, crowd, ok ? 'cheer' : 'wave', stageX - 92, floorY + 1, false, 5);
    drawText(g, this.name(crowd) + (crowd === this.me ? ' (YOU)' : ''), stageX - 92, floorY - 34, this.col(crowd), { align: 'center', outline: INK });
    // audience
    const seats = this.seats(), act = play ? this.activeHeck() : [];
    seats.forEach((x, i) => { const h = act.find(q => q.seat === i); drawFan(g, x, VH - 14, i, t, h ? 'heckle' : this.laughT > 0 ? 'laugh' : this.cricket > 0 && i % 2 ? 'sleep' : 'idle'); if (i < 5) drawTable(g, (x + seats[i + 1]) / 2, VH - 16); });
    for (const h of act) { const x = seats[h.seat], mine = crowd === this.me; const w = textWidth(h.line) + 8, bx = clamp(x - w / 2, s.l + 2, VW - s.r - w - 2), by = VH - 50 - (h.i % 2) * 12;
      box(g, bx, by, w, 11, '#e84a4a', '#ff8a7a'); drawText(g, h.line, bx + 4, by + 2, CREAM);
      const pr = 1 - (this.pt - h.t0) / 2; g.fillStyle = mine ? GOLD : '#c8b8d0'; g.fillRect(bx, by + 12, Math.round(w * pr), 1);
      if (mine && Math.floor(t * 4) % 2) ring(g, x, VH - 20, 13, GOLD); }
    for (const p of this.pop) { g.globalAlpha = Math.min(1, p.t * 2); drawText(g, p.s, p.x, p.y, p.z ? '#7affd0' : GOLD, { align: 'center', outline: INK }); g.globalAlpha = 1; }
    if (this.cricket > 0) drawText(g, '*cricket... cricket*', stageX + 60, floorY - 64, '#c8b8d0', { align: 'center', outline: INK });
    // laugh meter
    const m = this.meter(), mw = 150, mx = Math.round(VW / 2 - mw / 2), my = s.t + 15;
    box(g, mx, my, mw, 7, INK); g.fillStyle = m >= 80 ? '#7affb0' : m >= 50 ? GOLD : '#ff8a7a'; g.fillRect(mx + 1, my + 1, Math.round((mw - 2) * m / 100), 5);
    drawText(g, 'LAUGHS ' + m + '%', mx + mw + 6, my, CREAM, { outline: INK });
    // joke bubble + timing bar
    const j = play ? this.curJoke() : null;
    if (j) {
      const [setup, punch] = JOKES[j.j]; const res = this.jr[j.i]; const landed = res === 'p' || res === 'g';
      const txt = res === '.' ? setup : landed ? punch : res === 'x' ? '...wait, I rushed it. ' + punch : '(forgets the punchline)';
      const lines = wrapText(txt, 220); const bw = 232, bx = Math.round(stageX - 116), by = s.t + 26;
      box(g, bx, by, bw, 6 + lines.length * 10, CREAM, '#ffffff'); lines.forEach((l, i) => drawText(g, l, bx + 6, by + 4 + i * 10, '#3a2a40'));
      const mine = comic === this.me; const tw = 150, tx = Math.round(stageX - tw / 2), ty = s.t + 56;
      const k = clamp((this.pt - j.t0) / (CTGT * 1.25), 0, 1); const zone0 = 0.8 - 0.22 / (CTGT * 1.25), zone1 = 0.8 + 0.22 / (CTGT * 1.25);
      box(g, tx, ty, tw, 9, mine ? '#2a1e3a' : '#2a2430'); g.fillStyle = mine ? '#e8b33a' : '#7a6a50'; g.fillRect(tx + Math.round(tw * zone0), ty, Math.round(tw * (zone1 - zone0)), 9); g.fillStyle = mine ? GOLD : '#a89a70'; g.fillRect(tx + Math.round(tw * 0.8) - 1, ty, 3, 9);
      if (res === '.') { g.fillStyle = CREAM; g.fillRect(tx + Math.round(tw * k) - 1, ty - 2, 3, 13); }
      drawText(g, mine ? 'TAP ON THE GOLD: PUNCHLINE!' : this.name(comic).toUpperCase() + ' HAS THE MIC', tx + tw / 2, ty + 12, mine ? CREAM : '#c8b8d0', { align: 'center', outline: INK });
    }
    if (this.judge) drawText(g, this.judge.s, stageX, floorY - 58, this.judge.s.startsWith('TOO') ? '#ff8a7a' : '#7affb0', { align: 'center', outline: INK, scale: 1 });
    if (play) {
      const roleTxt = comic === this.me ? 'YOU (' + this.name(comic).toUpperCase() + ') HAVE THE MIC' : 'YOU WORK THE CROWD: TAP HECKLERS TO ZING THEM';
      drawText(g, roleTxt, VW / 2, floorY + 4, comic === this.me ? GOLD : '#7affd0', { align: 'center', outline: INK });
      if (this.pt > CHALF - 1.2 && this.pt < CHALF + 1.6) drawText(g, 'SWAP! ' + this.name(1).toUpperCase() + ' TAKES THE MIC', VW / 2, VH / 2 - 20, GOLD, { align: 'center', scale: 2, outline: INK });
    }
  }
}

// ---------------------------------------------------------------- 9. New Orleans: rock star violin busker (play along + hype Sarah)
const VBEAT = 0.42, VLEN = 64;
function violinChart() { const r = rng(1504), out = []; for (let b = 4; b < VLEN; b++) { if (b % 2 === 0 || r() < 0.3) out.push({ i: out.length, t: b * VBEAT }); } return out; }
class Violin extends Duo {
  init() {
    this.chart = violinChart(); this.hits = this.chart.map(() => '.'); const r = rng(77); this.hearts = [];
    for (let k = 0; k < 26; k++) this.hearts.push({ i: k, t0: 1.5 + k * 0.95 + r() * 0.4, x: 0.15 + r() * 0.7, y: 0.3 + r() * 0.35 });
    this.hh = this.hearts.map(() => '.'); this.flash = 0; this.judgeTxt = null; this.endT = VLEN * VBEAT + 0.8; this.lastBeat = -1; this.prevE = 0;
  }
  start() { Audio.stop(); }
  fiddler() { return this.app.chars[0] === 'james' ? 0 : 1; }
  energy() { let e = 15; for (const c of this.hits) e += c === 'p' ? 3.2 : c === 'g' ? 2 : c === 'm' ? -1.5 : 0; for (const c of this.hh) e += c === 'y' ? 3.5 : c === 'n' ? -1.5 : 0; return clamp(Math.round(e), 0, 100); }
  heartXY(h) { return [this.safe.l + h.x * (this.VW - this.safe.l - this.safe.r), h.y * this.VH]; }
  local(inp) {
    const ev = [], me = this.me, now = this.pt;
    if (me === this.fiddler()) { for (let k = 0; k < inp.n; k++) { let best = null, bd = 1e9; for (const n of this.chart) { if (this.hits[n.i] !== '.') continue; const d = Math.abs(n.t - now); if (d < bd) { bd = d; best = n; } } if (best && bd < 0.17) { const q = bd < 0.075 ? 'p' : 'g'; this.hits[best.i] = q; ev.push('n' + best.i + q); this.flash = 0.2; Audio.sfx('note' + ['E5', 'G5', 'A5', 'B5', 'D6'][best.i % 5]); this.judgeTxt = { s: q === 'p' ? 'SHRED!' : 'NICE', t: 0.4 }; } else { Audio.sfx('whiff'); } } }
    else for (const pr of inp.presses) { const h = this.hearts.find(q => this.hh[q.i] === '.' && now >= q.t0 && now < q.t0 + 1.5 && Math.hypot(pr.x - this.heartXY(q)[0], pr.y - this.heartXY(q)[1]) < 22); if (h) { this.hh[h.i] = 'y'; ev.push('h' + h.i); Audio.sfx('point', 1.2); } }
    if (me !== this.fiddler() && inp.n && !inp.presses.length) { const h = this.hearts.find(q => this.hh[q.i] === '.' && now >= q.t0 && now < q.t0 + 1.5); if (h) { this.hh[h.i] = 'y'; ev.push('h' + h.i); } }
    return { n: inp.n, ev };
  }
  ai() { const ev = []; if (this.them === this.fiddler()) { for (const n of this.chart) if (this.hits[n.i] === '.' && this.pt >= n.t + (n.i % 3 - 1) * 0.03) { const q = (n.i % 11) === 5 ? 'm' : (n.i % 3) ? 'p' : 'g'; this.hits[n.i] = q; ev.push('n' + n.i + q); } } else for (const h of this.hearts) if (this.hh[h.i] === '.' && this.pt > h.t0 + 0.5 + (h.i % 3) * 0.2 && h.i % 6 !== 4) { this.hh[h.i] = 'y'; ev.push('h' + h.i); } return { ev }; }
  sim(dt, ins) {
    for (const s of [0, 1]) for (const e of ins[s].ev || []) { const i = parseInt(e.slice(1), 10); if (e[0] === 'n') this.hits[i] = e.slice(-1); else if (e[0] === 'h') this.hh[i] = 'y'; }
    for (const n of this.chart) if (this.hits[n.i] === '.' && this.pt - n.t > 0.22) this.hits[n.i] = 'm';
    for (const h of this.hearts) if (this.hh[h.i] === '.' && this.pt > h.t0 + 1.5) this.hh[h.i] = 'n';
    if (this.pt > this.endT) { const e = this.energy(); this.finish({ title: e >= 75 ? 'SARAH IS ECSTATIC!' : e >= 45 ? 'Encore! Encore!' : 'A sweet little jam', text: 'Hype ' + e + '%. Roxy Strings bows, hands Sarah her setlist, and says "You two are the best crowd I\'ve had all year." Sarah has not stopped smiling since.', score: e }); }
  }
  after(dt) {
    this.flash = Math.max(0, this.flash - dt); if (this.judgeTxt) { this.judgeTxt.t -= dt; if (this.judgeTxt.t <= 0) this.judgeTxt = null; }
    if (this.phase === 'play') { const b = Math.floor(this.pt / VBEAT); if (b !== this.lastBeat && b >= 0 && b < VLEN) { this.lastBeat = b; Audio.sfx(b % 4 === 0 ? 'note' + ['A4', 'F4', 'C5', 'G4'][Math.floor(b / 8) % 4] : 'tablebounce'); } const e = this.energy(); if (e >= 70 && Math.random() < 0.15) this.confetti(this.VW * 0.62, this.VH * 0.55, 2); if (Math.floor(e / 25) > Math.floor(this.prevE / 25)) this.confetti(this.VW * 0.62, this.VH * 0.5, 20); this.prevE = e; }
  }
  pack() { return [this.hits.join(''), this.hh.join('')]; }
  unpack(d) { const [a = '', b = ''] = d; for (let i = 0; i < a.length; i++) if (a[i] !== '.' && i !== undefined) { if (this.hits[i] === '.' && a[i] !== 'm' && this.me !== this.fiddler()) Audio.sfx('note' + ['E5', 'G5', 'A5', 'B5', 'D6'][i % 5], 1); this.hits[i] = a[i]; } for (let i = 0; i < b.length; i++) if (b[i] !== '.') this.hh[i] = b[i]; }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, s = this.safe, t = this.t; if (!this.bgN) this.bgN = buildBackground('stadium', VH); drawBackground(g, this.bgN, t * 2, 0, VW, VH, t);
    const gy = VH - 30; g.fillStyle = '#4a3a3a'; g.fillRect(0, gy, VW, VH - gy); g.fillStyle = '#6a5a5a'; g.fillRect(0, gy, VW, 1);
    const e = this.energy(), fid = this.fiddler(), hyp = 1 - fid, beatK = (this.pt % VBEAT) / VBEAT;
    // Roxy with her violin + a lamp glow
    g.globalAlpha = 0.15; g.fillStyle = '#ffe8a0'; g.beginPath(); g.arc(VW * 0.38, gy - 20, 50, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
    const rs = this.app.npcSprites.roxy; if (rs) { const f = (this.phase === 'play' ? rs.talk : rs.idle)[Math.floor(t * 6) % 2]; g.drawImage(f, Math.round(VW * 0.38 - f.width / 2), gy - f.height + 1 - (beatK < 0.2 ? 1 : 0)); g.fillStyle = '#a85a2a'; g.fillRect(Math.round(VW * 0.38) - 6, gy - 13, 7, 4); g.fillStyle = '#e8e0d0'; g.fillRect(Math.round(VW * 0.38) - 10 + Math.round(Math.sin(t * 12) * 3), gy - 16, 14, 1); }
    drawText(g, 'ROXY STRINGS', VW * 0.38, gy - 34, '#ff7ac0', { align: 'center', outline: INK });
    // Sarah (ecstatic) and James (air violin)
    const sx = VW * 0.62, jump = e >= 45 ? Math.abs(Math.sin(t * (e >= 75 ? 10 : 6))) * (e >= 75 ? 8 : 4) : 0;
    const sarahSlot = this.app.chars[0] === 'sarah' ? 0 : 1, jamesSlot = 1 - sarahSlot;
    this.hero(g, sarahSlot, e >= 30 ? 'cheer' : 'idle', sx, gy + 1 - jump, true, 8); this.hero(g, jamesSlot, this.flash > 0 ? 'cheer' : 'talk', VW * 0.22, gy + 1, false, 6);
    drawText(g, e >= 75 ? 'ECSTATIC!!' : e >= 45 ? 'SO EXCITED' : 'excited', sx, gy - 34 - jump, '#ffb0d0', { align: 'center', outline: INK });
    if (e >= 45 && Math.random() < (e >= 75 ? 0.3 : 0.1)) this.parts.push({ x: sx + (Math.random() - 0.5) * 16, y: gy - 24, vx: (Math.random() - 0.5) * 20, vy: -40, g: 0, life: 1, c: '#ff6a8a' });
    // crowd silhouettes
    for (let i = 0; i < 14; i++) { const x = s.l + 8 + i * (VW - s.l - s.r - 16) / 13, b = e >= 45 ? Math.round(Math.abs(Math.sin(t * 8 + i)) * 3) : 0; g.fillStyle = '#1a1424'; g.fillRect(Math.round(x) - 5, VH - 12 - b, 10, 14); g.fillRect(Math.round(x) - 3, VH - 18 - b, 7, 7); }
    // note lane for the fiddler
    const lane = s.t + 42, hitX = s.l + 50, speed = 80, mineF = fid === this.me;
    g.fillStyle = mineF ? '#3a2a5a' : '#2a2040'; g.fillRect(0, lane - 9, VW, 18); g.fillStyle = this.col(fid); g.fillRect(0, lane - 10, VW, 1); g.fillRect(0, lane + 9, VW, 1);
    ring(g, hitX, lane, 8, this.flash > 0 ? GOLD : CREAM);
    for (const n of this.chart) { const x = hitX + (n.t - this.pt) * speed; if (x < -10 || x > VW + 10 || this.hits[n.i] === 'p' || this.hits[n.i] === 'g') continue; disc(g, x, lane, 5, this.hits[n.i] === 'm' ? '#6a5a70' : mineF ? '#ff7ac0' : '#a87aa0'); g.fillStyle = INK; g.fillRect(Math.round(x) + 2, lane - 8, 1, 7); }
    drawText(g, mineF ? 'YOU PLAY ALONG: TAP AS NOTES HIT THE RING' : this.name(fid) + ' PLAYS ALONG', VW / 2, lane + 12, mineF ? CREAM : '#c8b8d0', { align: 'center', outline: INK });
    if (this.judgeTxt) drawText(g, this.judgeTxt.s, hitX, lane - 22, GOLD, { align: 'center', outline: INK });
    // hype hearts
    const mineH = hyp === this.me;
    if (this.phase === 'play') for (const h of this.hearts) { if (this.hh[h.i] !== '.' || this.pt < h.t0 || this.pt > h.t0 + 1.5) continue; const [x, y] = this.heartXY(h); const k = 1 - (this.pt - h.t0) / 1.5; g.globalAlpha = 0.4 + k * 0.6; g.drawImage(icon('heart', mineH ? '#ff5a7a' : '#a86a7a', '#fff', false), Math.round(x - 8), Math.round(y - 7), 16, 14); g.globalAlpha = 1; if (mineH) ring(g, x, y, 11 + Math.round(k * 4), GOLD); }
    drawText(g, mineH ? 'YOU HYPE SARAH: TAP THE HEARTS!' : this.name(hyp) + ' HYPES THE CROWD', VW / 2, VH - 40, mineH ? '#ffb0d0' : '#c8b8d0', { align: 'center', outline: INK });
    // energy meter
    const mw = 150, mx = Math.round(VW / 2 - mw / 2), my = s.t + 15; box(g, mx, my, mw, 7, INK); g.fillStyle = e >= 75 ? '#ff7ac0' : e >= 45 ? GOLD : '#9ad0ff'; g.fillRect(mx + 1, my + 1, Math.round((mw - 2) * e / 100), 5); drawText(g, 'HYPE ' + e + '%', mx + mw + 6, my, CREAM, { outline: INK });
  }
}

// ---------------------------------------------------------------- 10. New Orleans: very old camera (pose together, hold still on both phones)
const POSES = [['CHEER', 'cheer'], ['LEAN IN', 'idle'], ['SERIOUS', 'sad']];
class Photo extends Duo {
  init() { this.pose = [-1, -1]; this.expo = 0; this.blurT = 0; this.held = [false, false]; this.last = null; this.flashT = 0; this.dur = 16; this.shot = false; this.anchor = null; }
  local(inp) {
    const ev = [];
    if (this.pt < 6) { for (const pr of inp.presses) { const k = this.poseHit(pr.x, pr.y); if (k >= 0 && this.pose[this.me] !== k) { this.pose[this.me] = k; ev.push('p' + k); Audio.sfx('select'); } } return { n: inp.n, ev, h: false }; }
    // hold still: thumb down, not moving more than a few pixels from where it landed
    const p = inp.ptrs[0]; let h = false;
    if (p) { if (!this.anchor) this.anchor = { x: p.x, y: p.y }; h = Math.hypot(p.x - this.anchor.x, p.y - this.anchor.y) < 7; if (!h) this.anchor = { x: p.x, y: p.y }; } else { this.anchor = null; h = Input.keys.has('Space'); }
    this.held[this.me] = h; return { n: inp.n, ev, h };
  }
  poseHit(x, y) { const VW = this.VW, VH = this.VH; for (let k = 0; k < 3; k++) { const bx = VW / 2 - 110 + k * 76, by = VH - 46; if (x >= bx && x <= bx + 68 && y >= by - 4 && y <= by + 22) return k; } return -1; }
  ai() { if (this.pt < 6) return this.pt > 2 && this.pose[this.them] < 0 ? { ev: ['p' + (this.pose[this.me] >= 0 ? this.pose[this.me] : 0)] } : { ev: [] }; return { ev: [], h: this.pt > 6.8 && !(this.pt > 7.4 && this.pt < 7.7) }; }
  sim(dt, ins) {
    for (const s of [0, 1]) for (const e of ins[s].ev || []) if (e[0] === 'p') this.pose[s] = +e[1];
    if (this.pt >= 6 && !this.shot) {
      this.held = [!!ins[0].h, !!ins[1].h];
      if (this.held[0] && this.held[1]) this.expo = Math.min(1, this.expo + dt / 4); else if (this.expo > 0 && this.last && this.last[0] && this.last[1]) { this.blurT = 0.8; this.expo = Math.max(0, this.expo - 0.12); } this.last = this.held;
      if (this.expo >= 1 || this.pt > this.dur) { this.shot = true; this.flashT = 0.6; Audio.sfx('clear'); }
    }
    this.blurT = Math.max(0, this.blurT - dt);
    if (this.shot && this.flashT <= 0.05 && !this.res) { const q = Math.round(this.expo * 100); const same = this.pose[0] === this.pose[1] && this.pose[0] >= 0; this.finish({ title: q >= 95 ? 'A perfect tintype!' : q >= 60 ? 'A lovely old photo' : 'Charmingly blurry', text: 'Exposure ' + q + '%. ' + (same ? 'Matching poses! Mr. Ansel calls it "timeless."' : this.pose[0] < 0 || this.pose[1] < 0 ? 'Somebody forgot to pose. Mr. Ansel calls it "candid."' : 'Two different poses. Mr. Ansel calls it "very modern."') + ' The tintype is yours: it goes in the book.', score: q, key: 'k9', poses: this.pose.slice() }); }
  }
  after(dt) { this.flashT = Math.max(0, this.flashT - dt); }
  pack() { return [this.pose, +this.expo.toFixed(3), this.held, this.shot ? 1 : 0, +this.blurT.toFixed(2)]; }
  unpack(d) { if (!d.length) return; this.pose = d[0]; this.expo = d[1]; this.held = d[2]; if (d[3] && !this.shot) { this.shot = true; this.flashT = 0.6; } this.blurT = d[4]; }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, s = this.safe, t = this.t; if (!this.bgR) this.bgR = buildBackground('river', VH); drawBackground(g, this.bgR, 0, 0, VW, VH, t);
    const sepia = this.shot || (this.phase === 'done');
    const gy = VH - 54; g.fillStyle = '#8a7a6a'; g.fillRect(0, gy, VW, VH - gy); g.fillStyle = '#a89a8a'; g.fillRect(0, gy, VW, 2);
    const shake = this.blurT > 0 ? Math.round(Math.sin(t * 60) * 2) : 0;
    [0, 1].forEach(i => { const k = this.pose[i]; const pose = k >= 0 ? POSES[k][1] : 'idle'; this.hero(g, i, pose, VW * 0.42 + i * 26 + shake, gy + 1, i === 1, 2); });
    // camera on tripod in the foreground
    const cx = s.l + 46; g.fillStyle = '#3a2a1a'; g.fillRect(cx - 8, gy - 14, 1, 40); g.fillRect(cx + 7, gy - 14, 1, 40); g.fillRect(cx, gy - 14, 1, 40); g.fillStyle = '#5a3a22'; g.fillRect(cx - 12, gy - 32, 24, 18); g.fillStyle = '#2a1a12'; g.fillRect(cx + 12, gy - 29, 8, 12); g.fillStyle = '#1a1a1a'; g.fillRect(cx + 19, gy - 27, 4, 8);
    const an = this.app.npcSprites.ansel; if (an) { const f = an.idle[0]; g.drawImage(f, cx - 28 - f.width / 2, gy - f.height + 1); }
    if (sepia) { const d = g.getImageData(0, 0, g.canvas.width, g.canvas.height); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const a = d.data; for (let i = 0; i < a.length; i += 4) { const l = a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11; a[i] = Math.min(255, l * 1.07 + 20); a[i + 1] = Math.min(255, l * 0.9 + 8); a[i + 2] = l * 0.7; } g.putImageData(d, 0, 0); g.restore(); g.strokeStyle = '#3a2418'; g.lineWidth = 6; g.strokeRect(VW * 0.3, 24, VW * 0.4, gy - 14); g.lineWidth = 1; }
    if (this.flashT > 0) { g.globalAlpha = Math.min(1, this.flashT * 2); g.fillStyle = '#fffbe8'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
    if (this.phase !== 'play') return;
    if (this.pt < 6) {
      drawText(g, 'PICK A POSE TOGETHER  (' + Math.ceil(6 - this.pt) + ')', VW / 2, s.t + 18, CREAM, { align: 'center', outline: INK });
      for (let k = 0; k < 3; k++) { const bx = VW / 2 - 110 + k * 76, by = VH - 46; const mine = this.pose[this.me] === k, theirs = this.pose[this.them] === k; box(g, bx, by, 68, 18, mine ? '#6a4a2a' : '#2a1e3a', mine ? GOLD : '#4a3a66'); drawText(g, POSES[k][0], bx + 34, by + 6, mine ? GOLD : CREAM, { align: 'center' }); if (theirs) this.face(g, this.them, bx + 56, by - 14); if (mine) this.face(g, this.me, bx, by - 14); }
    } else if (!this.shot) {
      drawText(g, 'HOLD STILL! THUMB DOWN, DON\'T MOVE', VW / 2, s.t + 18, CREAM, { align: 'center', outline: INK });
      const w = 160, x = Math.round(VW / 2 - w / 2), y = s.t + 30; box(g, x, y, w, 8, INK); g.fillStyle = '#e8c88a'; g.fillRect(x + 1, y + 1, Math.round((w - 2) * this.expo), 6); drawText(g, 'EXPOSURE', x + w + 6, y, CREAM, { outline: INK });
      [0, 1].forEach(i => drawText(g, this.name(i) + (this.held[i] ? ': still' : ': hold!'), VW / 2 + (i ? 60 : -60), y + 14, this.held[i] ? '#7affb0' : '#ff8a7a', { align: 'center', outline: INK }));
      if (this.blurT > 0) drawText(g, 'BLUR!', VW / 2, VH / 2 - 30, '#ff8a7a', { align: 'center', scale: 2, outline: INK });
    }
  }
}

// ---------------------------------------------------------------- 11. Vermont: keep the fire going (chop kindling + tend stove & blanket)
class Fire extends Duo {
  init() { this.kind = 2; this.fire = 60; this.blanket = 50; this.warmSum = 0; this.n = 0; this.chopT = 0; this.flameT = 0; this.dur = 40; this.judge = null; this.temp = 40; }
  chopper() { return this.pt < this.dur / 2 ? 0 : 1; }
  axeK() { return (Math.sin(this.pt * 3.2) + 1) / 2; } // 0..1 swing; chop near the middle (log)
  local(inp) {
    const ev = [], me = this.me;
    if (this.chopper() === me) { if (inp.n) { const k = this.axeK(), d = Math.abs(k - 0.5); const q = d < 0.08 ? 'p' : d < 0.18 ? 'g' : 'x'; ev.push('c' + q); this.chopT = 0.25; this.judge = { s: q === 'p' ? 'CLEAN CHOP!' : q === 'g' ? 'CHOP' : 'MISSED THE LOG', t: 0.5 }; Audio.sfx(q === 'x' ? 'whiff' : 'hit_critter'); } }
    else for (const pr of inp.presses) { if (pr.x < this.VW / 2) { ev.push('f'); this.flameT = 0.3; } else ev.push('b'); }
    if (this.chopper() !== me && inp.n && !inp.presses.length) ev.push(this.fire < this.blanket ? 'f' : 'b');
    return { n: inp.n, ev };
  }
  ai() { const ev = []; if (this.chopper() === this.them) { if (Math.abs(this.axeK() - 0.5) < 0.06 && Math.random() < 0.25) ev.push('c' + (Math.random() < 0.7 ? 'p' : 'g')); } else if (Math.random() < 0.05) ev.push(this.fire < 50 && this.kind > 0 ? 'f' : this.blanket < 60 ? 'b' : ''); return { ev: ev.filter(Boolean) }; }
  sim(dt, ins) {
    for (const s of [0, 1]) for (const e of ins[s].ev || []) {
      if (e[0] === 'c') this.kind = Math.min(9, this.kind + (e[1] === 'p' ? 2 : e[1] === 'g' ? 1 : 0));
      else if (e === 'f') { if (this.kind > 0) { this.kind--; this.fire = Math.min(100, this.fire + 16); this.flameT = 0.3; } }
      else if (e === 'b') this.blanket = Math.min(100, this.blanket + 6);
    }
    this.temp = 40 - this.pt * 0.7; const cold = 1 + this.pt / 20;
    this.fire = Math.max(0, this.fire - dt * 4.2 * cold); this.blanket = Math.max(0, this.blanket - dt * 6 * cold);
    const w = this.warmth(); this.warmSum += w * dt; this.n += dt;
    if (this.pt > this.dur) { const avg = Math.round(this.warmSum / Math.max(1, this.n)); this.finish({ title: avg >= 60 ? 'Toasty friend burrito!' : avg >= 40 ? 'Survived the night!' : 'Popsicle friends', text: 'Average warmth ' + avg + '%. Outside it hit ' + Math.round(this.temp) + ' degrees. Inside: two friends, one blanket, one stubborn little stove. Science.', score: avg, key: 'k10' }); }
  }
  warmth() { return Math.round(this.fire * 0.6 + this.blanket * 0.4); }
  after(dt) { this.chopT = Math.max(0, this.chopT - dt); this.flameT = Math.max(0, this.flameT - dt); if (this.judge) { this.judge.t -= dt; if (this.judge.t <= 0) this.judge = null; } }
  pack() { return [this.kind, Math.round(this.fire), Math.round(this.blanket), Math.round(this.temp)]; }
  unpack(d) { if (d.length) { this.kind = d[0]; this.fire = d[1]; this.blanket = d[2]; this.temp = d[3]; } }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, s = this.safe, t = this.t, gy = VH - 30;
    g.fillStyle = '#5a3a24'; g.fillRect(0, 0, VW, gy); for (let y = 0; y < gy; y += 9) { g.fillStyle = '#4a2e1c'; g.fillRect(0, y, VW, 2); }
    g.fillStyle = '#4a2e1c'; g.fillRect(0, gy, VW, VH - gy);
    // window with falling snow + thermometer
    const wx = VW / 2 - 24; g.fillStyle = '#2a1a10'; g.fillRect(wx - 2, 26, 52, 36); g.fillStyle = '#0e1030'; g.fillRect(wx, 28, 48, 32); g.fillStyle = '#fff'; for (let i = 0; i < 12; i++) g.fillRect(wx + (i * 13) % 46, 28 + ((i * 7 + t * 14) % 30), 1, 1);
    drawText(g, Math.round(this.temp) + ' F', wx + 24, 64, '#c8e0ff', { align: 'center', outline: INK });
    // stove (left) with fire scaled by level
    const sx = s.l + 60, f = this.fire / 100; g.fillStyle = '#2a2a30'; g.fillRect(sx - 16, gy - 34, 32, 34); g.fillRect(sx - 3, 18, 6, gy - 52); g.fillStyle = '#140c10'; g.fillRect(sx - 11, gy - 26, 22, 16);
    if (f > 0.02) { g.fillStyle = '#ff6a2a'; g.fillRect(sx - 10, gy - 10 - Math.round(14 * f), 20, Math.round(14 * f)); g.fillStyle = '#ffd75e'; g.fillRect(sx - 5, gy - 10 - Math.round(9 * f), 10, Math.round(9 * f)); g.globalAlpha = 0.18 * f + (this.flameT > 0 ? 0.1 : 0); g.fillStyle = '#ffb05a'; g.beginPath(); g.arc(sx, gy - 18, 70, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; if (Math.random() < f * 0.4) this.parts.push({ x: sx + (Math.random() - 0.5) * 12, y: gy - 20, vx: 0, vy: -20, life: 0.5, c: '#ffb05a' }); }
    // woodpile count
    for (let i = 0; i < this.kind; i++) { g.fillStyle = '#8a5a36'; g.fillRect(sx + 22 + (i % 3) * 7, gy - 5 - Math.floor(i / 3) * 5, 6, 4); g.fillStyle = '#d8b088'; g.fillRect(sx + 23 + (i % 3) * 7, gy - 4 - Math.floor(i / 3) * 5, 2, 2); }
    // chopping block (right) with swinging axe
    const bx = VW - s.r - 70, chopSlot = this.phase === 'play' ? this.chopper() : 0, tendSlot = 1 - chopSlot;
    g.fillStyle = '#6a4228'; g.fillRect(bx - 10, gy - 12, 20, 12); g.fillStyle = '#c8a070'; g.fillRect(bx - 4, gy - 22, 8, 10);
    const ak = this.axeK(), ax = bx - 30 + ak * 60; g.fillStyle = '#6a4a2a'; g.fillRect(Math.round(ax), gy - 46, 2, 22); g.fillStyle = '#b8b8c8'; g.fillRect(Math.round(ax) - 3, gy - 48, 8, 5);
    g.fillStyle = '#ffd75e'; g.fillRect(bx - 1, gy - 52, 2, 3);
    this.hero(g, chopSlot, this.chopT > 0 ? 'punch' : 'idle', bx + 28, gy + 1, true, 6);
    const cold = this.warmth() < 35; this.hero(g, tendSlot, cold ? 'hurt' : 'idle', sx + 44, gy + 1, true, cold ? 20 : 3);
    // blanket meter and warmth
    const mw = 140, mx = Math.round(VW / 2 - mw / 2), my = s.t + 15, w = this.warmth(); box(g, mx, my, mw, 7, INK); g.fillStyle = w >= 60 ? '#ffb05a' : w >= 35 ? GOLD : '#9ad0ff'; g.fillRect(mx + 1, my + 1, Math.round((mw - 2) * w / 100), 5); drawText(g, 'WARMTH ' + w + '%', mx + mw + 6, my, CREAM, { outline: INK });
    drawText(g, 'FIRE ' + Math.round(this.fire) + '   BLANKET ' + Math.round(this.blanket) + '   KINDLING ' + this.kind, VW / 2, my + 10, '#e8d0a0', { align: 'center', outline: INK });
    if (this.judge) drawText(g, this.judge.s, bx, gy - 64, this.judge.s.startsWith('MISS') ? '#ff8a7a' : '#7affb0', { align: 'center', outline: INK });
    if (this.phase === 'play') {
      if (chopSlot === this.me) drawText(g, 'YOU CHOP: TAP WHEN THE AXE IS OVER THE LOG', VW / 2, gy + 6, GOLD, { align: 'center', outline: INK });
      else { drawText(g, 'YOU TEND: LEFT = FEED STOVE   RIGHT = TUCK BLANKET', VW / 2, gy + 6, '#ffb0a0', { align: 'center', outline: INK }); box(g, s.l + 6, VH - 18, 70, 14, '#6a3a1a'); drawText(g, 'FEED', s.l + 41, VH - 14, CREAM, { align: 'center' }); box(g, VW - s.r - 76, VH - 18, 70, 14, '#8a2a3a'); drawText(g, 'BLANKET', VW - s.r - 41, VH - 14, CREAM, { align: 'center' }); }
      if (this.pt > this.dur / 2 - 1 && this.pt < this.dur / 2 + 1.5) drawText(g, 'SWAP! ' + this.name(1).toUpperCase() + ' CHOPS NOW', VW / 2, VH / 2 - 10, GOLD, { align: 'center', scale: 2, outline: INK });
    }
  }
}

const DEFS = {
  tug: { cls: Tug, title: 'THE LAST CHIP', sub: 'Puerta Vallarta - tap tug-of-war', bg: null, how: ['One chip left in the basket. Neither of you is letting go.', 'TAP your screen as fast as you can to pull it to your side. 16 seconds.'] },
  hold: { cls: Hold, title: 'HOLD ON', sub: 'The Fall - both thumbs, two phones', bg: 'storm', how: ['Sarah slipped over the edge. James has her hand.', 'Keep your thumb inside YOUR glowing circle. It drifts. If either of you lets go, you slide back.', 'Only when you BOTH hold on does the climb go up.'] },
  duet: { cls: Duet, title: 'LONG DISTANCE DUET', sub: 'A phone call, two cities apart', bg: 'parknight', how: ['You each sing your own part. Your notes slide into YOUR ring: tap the screen right as they arrive.', 'First you take turns. At the end, the pink notes need both of you at once.'] },
  kitchen: { cls: Kitchen, title: 'KITCHEN RUSH', sub: 'Puerta Vallarta - getting back up', bg: null, how: ['Lupe gave you both a shift at Puerta Vallarta. Read the ticket and add the ingredients IN ORDER.', 'Your phone has 4 ingredients. Your friend\'s phone has the other 4. A wrong one splats the plate.'] },
  rooftops: { cls: Rooftops, title: 'THIEF ON THE ROOFS', sub: 'Fighting crime, one rooftop each', bg: 'rooftop', how: ['The purse thief is running across the rooftops. You each take a roof.', 'TAP to jump gaps and vents. The thief is caught only when you BOTH reach him. Fall behind and you sprint faster.'] },
  drive: { cls: Drive, title: 'NIGHT DRIVE', sub: 'An old truck, an overgrown road', bg: null, how: ['One of you drives in the fog. The other has the map and sees which fork is safe.', 'Driver: hold the left or right side to steer. Navigator: tap LEFT or RIGHT to call the turn. Halfway, you switch seats.'] },
  comedy: { cls: Comedy, title: 'BREWHAHA OPEN MIC', sub: 'First official date - a stand-up duet', bg: null, how: ['Sarah put both your names on the open mic list. As a duo. Surprise!', 'ON THE MIC: tap when the marker hits the GOLD zone to land the punchline.', 'WORKING THE CROWD: tap hecklers (red bubbles) before their timer runs out to zing them.', 'Halfway through you swap. Fill the laugh meter together!'] },
  violin: { cls: Violin, title: 'ROCK STAR BUSKER', sub: 'New Orleans - a violinist on the walk home', bg: null, how: ['Roxy Strings is shredding a rock song on a violin, and Sarah is LOSING it.', 'James\'s phone plays along: tap as the notes hit the ring.', 'Sarah\'s phone hypes the crowd: tap the hearts before they fade. Make her ecstatic!'] },
  photo: { cls: Photo, title: 'THE OLD CAMERA', sub: 'New Orleans - a tintype by the Mississippi', bg: null, how: ['Mr. Ansel\'s camera is older than the river (almost).', 'First, each of you picks a pose. Then put a thumb on your screen and HOLD STILL. Both of you.', 'If either of you moves or lets go, the photo blurs.'] },
  fire: { cls: Fire, title: 'KEEP THE FIRE GOING', sub: 'Vermont - a primitive cabin, 22 degrees', bg: null, how: ['No heat. One stove. One blanket. The night keeps getting colder.', 'CHOPPER: tap when the swinging axe is over the log to split kindling.', 'TENDER: feed the stove (left) and tuck the blanket (right). Halfway, you swap jobs.'] },
  loading: { cls: Loading, title: 'PLEASE WAIT', sub: 'Something is loading', bg: null, how: ['The next chapter is loading.', 'Probably nothing will go wrong.'] },
};
export const MINI_NAMES = { billiards: 'Billiards', pingpong: 'Ping Pong', tug: 'The Last Chip', hold: 'Hold On', duet: 'Long Distance Duet', kitchen: 'Kitchen Rush', rooftops: 'Thief on the Roofs', drive: 'Night Drive', loading: 'Please Wait', comedy: 'Brewhaha Open Mic', violin: 'Rock Star Busker', photo: 'The Old Camera', fire: 'Keep the Fire Going' };
export const MiniGames = {
  ids: Object.keys(DEFS),
  make(id, app) { const d = DEFS[id]; if (!d) throw new Error('unknown mini ' + id); return new d.cls(app, { id, ...d }); },
};
