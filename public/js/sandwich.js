// "SILVER WHISTLE B.E.C.": build the exact breakfast sandwich in order, two cooks, no fail.
// applewood smoked bacon -> over-medium egg -> cheddar cheese -> Tabasco aioli -> warm brioche bun.
import { Audio } from './audio.js';
import { Input } from './input.js';
import { drawText, wrapText } from './font.js';
import { clamp, rng } from './util.js';

const INK = '#1a1220', CREAM = '#fff6e0', GOLD = '#ffd75e';
const fr = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
function disc(g, cx, cy, r, c) { g.fillStyle = c; for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1); } }
function ell(g, cx, cy, rx, ry, c) { g.fillStyle = c; for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry))); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1); } }
function panel(g, x, y, w, h, col = '#2a1e3a', edge = '#4a3a66') { g.fillStyle = INK; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = col; g.fillRect(x, y, w, h); g.fillStyle = edge; g.fillRect(x, y, w, 1); }
const lerpC = (a, b, t) => { const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(t, 0, 1)).toString(16).padStart(2, '0')).join(''); };

export const BEC_STEPS = [
  { name: 'Applewood smoked bacon', short: 'APPLEWOOD BACON', verb: 'HOLD to crisp it. Let go in the gold zone.', who: 0, kind: 'hold', c: '#a8442a' },
  { name: 'Over-medium egg', short: 'OVER-MEDIUM EGG', verb: 'TAP to flip when the white is set. Not too soon: the yolk!', who: 1, kind: 'egg', c: '#ffd23a' },
  { name: 'Cheddar cheese', short: 'CHEDDAR CHEESE', verb: 'BOTH HOLD together to melt the cheddar.', who: 2, kind: 'melt', c: '#f4a024' },
  { name: 'Tabasco aioli', short: 'TABASCO AIOLI', verb: 'SWIPE back and forth to zig-zag the aioli.', who: 0, kind: 'swipe', c: '#e8703a' },
  { name: 'Warm brioche bun', short: 'WARM BRIOCHE BUN', verb: 'HOLD to toast it. Let go when golden.', who: 1, kind: 'hold', c: '#e8b060' },
];
const CHEERS = ['CRISP!', 'PERFECT FLIP!', 'MELTED!', 'DRIZZLED!', 'GOLDEN!'];

export function makeSandwich(Duo) {
  return class Sandwich extends Duo {
    init() {
      this.step = 0; this.heat = 0; this.cook = 0; this.flipped = 0; this.flipT = 0; this.broken = 0; this.melt = 0; this.sw = 0; this.dir = 0; this.lastX = null; this.swAcc = 0; this.pause = 0; this.msg = ''; this.msgT = 0; this.assemble = -1; this.pulse = [0, 0]; this.good = [0, 0, 0, 0, 0]; this.parts2 = []; this.aiT = 0; this.aiX = 0; this.holdT = [0, 0]; this.cx = 0; this.cn = 0;
    }
    local(inp) {
      const ev = []; return { n: inp.n, ev, h: inp.h, x: inp.x, y: inp.y };
    }
    ai(dt) {
      this.aiT += dt; const st = BEC_STEPS[this.step]; let h = false, n = 0, x = null;
      if (this.assemble >= 0 || this.pause > 0) return { n: 0, ev: [], h: false };
      if (st.kind === 'hold' && (st.who === 1 || st.who === 2)) { h = this.heat < 0.78 && this.aiT > 0.6; }
      else if (st.kind === 'egg' && st.who === 1) { const z = this.flipped ? this.cook : this.cook; if (!this.flipped && this.cook > 0.46 && this.cook < 0.7 && this.aiT > 0.8) n = 1; else if (this.flipped && this.cook > 0.62) n = 1; }
      else if (st.kind === 'melt') { h = this.aiT > 0.5; }
      else if (st.kind === 'swipe' && st.who === 1) { h = true; x = 200 + Math.sin(this.aiT * 7) * 90; }
      if (!h && !n) this.aiT = st.kind === 'melt' ? this.aiT : Math.max(this.aiT, 0);
      return { n, ev: [], h, x, y: 90 };
    }
    sim(dt, ins) {
      if (this.msgT > 0) this.msgT -= dt; this.flipT = Math.max(0, this.flipT - dt);
      for (const i of [0, 1]) { if (ins[i].n) this.pulse[i] = 0.3; this.pulse[i] = Math.max(0, this.pulse[i] - dt); }
      if (this.assemble >= 0) { this.assemble += dt; if (this.assemble > 6.2) this.done(); return; }
      if (this.pause > 0) { this.pause -= dt; if (this.pause <= 0) { this.step++; this.heat = this.cook = this.melt = 0; this.sw = 0; this.flipped = 0; this.lastX = null; this.aiT = 0; if (this.step >= BEC_STEPS.length) { this.assemble = 0; Audio.sfx('clear'); } } return; }
      const st = BEC_STEPS[this.step], hold = (i) => (ins[i].h || this.pulse[i] > 0) ? 1 : 0, tap = (i) => ins[i].n > 0;
      const who = st.who;
      const win = (txt) => { this.good[this.step] = 1; this.msg = CHEERS[this.step]; this.msgT = 1.2; this.pause = 1.3; Audio.sfx('gem'); this.confetti(this.VW / 2, this.VH * 0.4, 10); };
      if (st.kind === 'hold') {
        const h = hold(who); if (h) { this.heat = Math.min(1.25, this.heat + dt * 0.36); if (Math.random() < dt * 8) Audio.sfx('sizzle'); }
        const released = this.holdT[who] > 0.1 && !h; this.holdT[who] = h ? this.holdT[who] + dt : 0;
        if ((released && this.heat >= 0.62) || this.heat >= 1.2) win();
        else if (released && this.heat > 0.05) { this.msg = this.step === 0 ? 'Needs more crisp...' : 'Needs more toast...'; this.msgT = 1.2; }
      } else if (st.kind === 'egg') {
        this.cook = Math.min(1, this.cook + dt * (this.flipped ? 0.3 : 0.2));
        if (tap(who)) {
          if (!this.flipped) {
            if (this.cook < 0.34 && this.broken < 2) { this.broken++; this.cook = 0; this.msg = 'Too soon! The yolk broke. Fresh egg!'; this.msgT = 1.6; Audio.sfx('splat'); this.shakeT = 0.2; }
            else { this.flipped = 1; this.cook = 0; this.flipT = 0.7; Audio.sfx('flip'); this.msg = 'Flip!'; this.msgT = 0.8; }
          } else if (this.cook > 0.4) win(); else { this.msg = 'Over-medium: a little longer...'; this.msgT = 1.0; }
        }
        if (this.flipped && this.cook >= 1) win();
        if (!this.flipped && this.cook >= 1) { this.flipped = 1; this.cook = 0; this.flipT = 0.7; Audio.sfx('flip'); this.msg = 'The cook flips it for you.'; this.msgT = 1; }
      } else if (st.kind === 'melt') {
        const n = hold(0) + hold(1); this.melt = Math.min(1, this.melt + dt * (n === 2 ? 0.4 : n === 1 ? 0.12 : 0));
        if (n === 2 && Math.random() < dt * 5) Audio.sfx('sizzle2'); if (this.melt >= 1) win();
      } else if (st.kind === 'swipe') {
        const i = who, x = ins[i].x; let pass = false;
        if (tap(i)) { this.swAcc = 70; pass = true; }
        if (hold(i) && x != null) { if (this.lastX != null) { const dx = x - this.lastX; if (this.dir === 0) this.dir = Math.sign(dx) || 1; if (Math.sign(dx) === this.dir || dx === 0) this.swAcc += Math.abs(dx); else if (this.swAcc > 40) { pass = true; this.dir = -this.dir; } else { this.dir = Math.sign(dx); this.swAcc = 0; } } this.lastX = x; if (this.swAcc > 80) { pass = true; this.swAcc = 0; this.dir = -this.dir; } } else this.lastX = null;
        if (pass) { this.sw = Math.min(6, this.sw + 1); this.swAcc = 0; Audio.sfx('cloth2'); if (this.sw >= 6) win(); }
      }
    }
    done() {
      this.finish({ title: 'Absolutely delicious', text: 'Applewood smoked bacon, over-medium egg, cheddar cheese, Tabasco aioli, warm brioche bun. The Silver Whistle Cafe B.E.C., built in order, two cooks, one plate.', key: 'a49' });
    }
    pack() { return [this.step, +this.heat.toFixed(2), +this.cook.toFixed(2), this.flipped, +this.flipT.toFixed(2), this.broken, +this.melt.toFixed(2), this.sw, +this.pause.toFixed(2), this.msg, +this.msgT.toFixed(1), +this.assemble.toFixed(2), this.good.join('')]; }
    unpack(d) { if (!d || d.length < 13) return; const os = this.step, ob = this.broken, of = this.flipped; [this.step, this.heat, this.cook, this.flipped, this.flipT, this.broken, this.melt, this.sw, this.pause, this.msg, this.msgT, this.assemble] = d; this.good = String(d[12]).split('').map(Number); if (this.broken > ob) { Audio.sfx('splat'); this.shakeT = 0.2; } if (this.flipped && !of) Audio.sfx('flip'); if (this.step > os) { Audio.sfx('gem'); this.confetti(this.VW / 2, this.VH * 0.4, 10); } }
    // ---------------- drawing
    drawScene(g) {
      const VW = this.VW, VH = this.VH, s = this.safe, t = this.t, st = BEC_STEPS[Math.min(this.step, 4)];
      // Silver Whistle kitchen wall: blue tile, white curtains, steel counter
      fr(g, '#f0e4cc', 0, 0, VW, VH); fr(g, '#5a8ab8', 0, 56, VW, VH); for (let y = 56; y < VH; y += 8) fr(g, '#8ab0d8', 0, y, VW, 1); for (let x = 0; x < VW; x += 8) fr(g, '#8ab0d8', x, 56, 1, VH); fr(g, '#e8f0f8', 0, 55, VW, 2);
      for (let x = 0; x < VW; x += 12) { fr(g, '#c8902a', x, 0, 12, 10); fr(g, '#2a7a7a', x + 2, 2, 8, 6); fr(g, '#b0583a', x + 4, 4, 4, 2); } fr(g, '#5a3a24', 0, 10, VW, 2);
      const gy = Math.round(VH * 0.78); fr(g, '#8a929e', 0, gy, VW, VH - gy); fr(g, '#c8ccd8', 0, gy, VW, 3); fr(g, '#6a727e', 0, gy + 3, VW, 2);
      // order ticket (the exact build)
      const tx = s.l + 4, ty = s.t + 16, tw = 138; panel(g, tx, ty, tw, 14 + BEC_STEPS.length * 10, '#fff6e0', '#d8ccb0'); drawText(g, 'SILVER WHISTLE  #23', tx + 4, ty + 3, '#7a2a1a');
      BEC_STEPS.forEach((b, i) => { const done = i < this.step || (this.assemble >= 0), cur = i === this.step && this.assemble < 0; if (cur) fr(g, '#ffe9a0', tx + 1, ty + 12 + i * 10, tw - 2, 10); drawText(g, (done ? 'x ' : (i + 1) + ' ') + b.name, tx + 4, ty + 14 + i * 10, done ? '#6a9a6a' : '#3a2a22'); });
      // owner banner
      if (this.assemble < 0 && this.step < 5) { const w = st.who === 2 ? 'BOTH' : this.name(st.who).toUpperCase(); const mine = st.who === 2 || st.who === this.me; const ix = Math.round((tx + tw + VW - s.r) / 2), iw = VW - s.r - (tx + tw) - 12; drawText(g, st.short, ix, s.t + 16, GOLD, { align: 'center', outline: INK }); wrapText((mine ? 'YOU: ' : w + ': ') + st.verb, iw).forEach((l, k) => drawText(g, l, ix, s.t + 28 + k * 10, mine ? CREAM : '#c8b8d0', { align: 'center', outline: INK })); }
      const cx = Math.round(VW / 2 + 62), cy = Math.round(VH * 0.58);
      if (this.assemble >= 0) this.drawAssembly(g, cx, gy - 8, t);
      else if (this.step === 0) this.drawBacon(g, cx, cy, t);
      else if (this.step === 1) this.drawEgg(g, cx, cy, t);
      else if (this.step === 2) this.drawMelt(g, cx, cy, t);
      else if (this.step === 3) this.drawAioli(g, cx, cy, t);
      else if (this.step === 4) this.drawToast(g, cx, cy, t);
      if (this.assemble < 0) this.drawMeter(g, cx, cy + 38, st);
      // heroes at the flat-top, lit when it's their job
      [0, 1].forEach(i => { const x = i === 0 ? s.l + 22 : VW - s.r - 22, act = st.who === 2 || st.who === i; this.hero(g, i, this.assemble >= 0 ? 'cheer' : act ? 'push' : 'idle', x, gy + 22, i === 1, 4); drawText(g, this.name(i), x, gy + 26, this.col(i), { align: 'center', outline: INK }); });
      if (this.msgT > 0 && this.msg) { g.globalAlpha = Math.min(1, this.msgT * 1.5); drawText(g, this.msg, cx, cy - 46, GOLD, { align: 'center', scale: 2, outline: INK }); g.globalAlpha = 1; }
    }
    drawMeter(g, cx, y, st) {
      const w = 130, x = cx - w / 2; fr(g, INK, x - 1, y - 1, w + 2, 9); fr(g, '#3a2a22', x, y, w, 7);
      let v = 0, zone = null; if (st.kind === 'hold') { v = this.heat / 1.25; zone = [0.62 / 1.25, 1]; } else if (st.kind === 'egg') { v = this.cook; zone = this.flipped ? [0.4, 1] : [0.34, 1]; } else if (st.kind === 'melt') { v = this.melt; zone = [0, 1]; } else if (st.kind === 'swipe') { v = this.sw / 6; zone = [0, 1]; }
      if (zone) { fr(g, '#6a5a1a', x + zone[0] * w, y, (zone[1] - zone[0]) * w, 7); fr(g, GOLD, x + zone[0] * w, y, (zone[1] - zone[0]) * w, 1); }
      fr(g, lerpC('#ff7a6a', '#7affd0', v), x, y + 2, Math.round(w * clamp(v, 0, 1)), 3); fr(g, CREAM, x + Math.round(w * clamp(v, 0, 1)) - 1, y - 2, 3, 11);
      drawText(g, st.kind === 'egg' ? (this.flipped ? 'SIDE 2: over-medium' : 'SIDE 1') : st.kind === 'melt' ? 'MELT' : st.kind === 'swipe' ? 'AIOLI ' + this.sw + '/6' : st.kind === 'hold' ? (v < 0.5 ? 'RAW' : v < 0.99 ? 'GOLD ZONE' : 'EXTRA CRISPY') : '', cx, y + 10, CREAM, { align: 'center', outline: INK });
    }
    pan(g, cx, cy) { ell(g, cx, cy + 6, 62, 30, '#14121a'); ell(g, cx, cy + 4, 60, 28, '#2a2830'); ell(g, cx, cy + 2, 56, 24, '#3a3840'); fr(g, '#2a2830', cx + 56, cy + 2, 40, 6); fr(g, '#6a4630', cx + 70, cy + 1, 26, 8); }
    smoke(g, cx, cy, n, t) { for (let i = 0; i < n; i++) { const a = ((t * 0.9 + i * 0.37) % 1), x = cx - 30 + i * 12 + Math.sin(t * 3 + i) * 4; g.globalAlpha = (1 - a) * 0.55; fr(g, '#f4f4f4', x, cy - 8 - a * 38, 3, 3); } g.globalAlpha = 1; }
    drawBacon(g, cx, cy, t) {
      this.pan(g, cx, cy); const h = this.heat, col = h < 0.45 ? lerpC('#f0a6a0', '#c8604a', h / 0.45) : h < 0.9 ? lerpC('#c8604a', '#8a2e18', (h - 0.45) / 0.45) : lerpC('#8a2e18', '#2a1612', (h - 0.9) / 0.35);
      for (let i = 0; i < 4; i++) { const y = cy - 14 + i * 9, wob = h * 3 * Math.sin(t * 4 + i), x0 = cx - 38; for (let k = 0; k < 76; k++) { const yy = Math.round(y + Math.sin(k * 0.22 + i + (h > 0.4 ? h * 4 : 0)) * (1 + h * 2)); fr(g, col, x0 + k, yy, 1, 5); if (k % 5 < 2) fr(g, lerpC('#fff0e0', col, h * 0.8), x0 + k, yy + 1, 1, 2); } }
      if (this.holdish()) { for (let i = 0; i < 10; i++) { const a = (t * 2 + i * 0.3) % 1; g.globalAlpha = 1 - a; fr(g, '#fff6c0', cx - 40 + i * 9, cy - 4 - a * 14, 1, 1); } g.globalAlpha = 1; }
      if (h > 0.9) this.smoke(g, cx, cy, 5, t);
    }
    holdish() { return this.heat > 0.02; }
    drawEgg(g, cx, cy, t) {
      this.pan(g, cx, cy);
      if (this.flipT > 0) { const k = 1 - this.flipT / 0.7, y = cy - Math.sin(k * Math.PI) * 54, sq = Math.abs(Math.cos(k * Math.PI * 2)); ell(g, cx, Math.round(y), 22, Math.max(2, Math.round(16 * sq)), '#fffdf4'); disc(g, cx, Math.round(y), Math.max(2, Math.round(7 * sq)), '#ffb81c'); return; }
      const edge = this.cook * (this.flipped ? 1.0 : 0.8), br = lerpC('#fffdf4', '#d8a860', clamp(edge * 0.8, 0, 1));
      if (this.broken > 0 && this.msgT > 0 && this.cook < 0.05) { ell(g, cx, cy, 24, 17, '#fffdf4'); for (let i = 0; i < 12; i++) disc(g, cx - 12 + (i * 7) % 26, cy - 6 + (i * 5) % 14, 3, '#ffb81c'); return; }
      ell(g, cx, cy, 26, 18, br); ell(g, cx, cy, 24, 16, '#fffdf4');
      if (this.flipped) { ell(g, cx, cy, 24, 16, lerpC('#fffdf4', '#f2c860', 0.4 + this.cook * 0.2)); }
      const run = this.flipped ? Math.max(0, 1 - this.cook * 1.4) : 1; disc(g, cx + 2, cy, 8, this.flipped ? lerpC('#ffb81c', '#e89010', this.cook) : '#ffb81c'); disc(g, cx, cy - 2, 3, '#ffe27a'); fr(g, '#fff6c0', cx - 3, cy - 4, 2, 1);
      if (!this.flipped && this.cook > 0.34) { g.globalAlpha = 0.5 + Math.sin(t * 6) * 0.4; drawText(g, 'FLIP NOW!', cx, cy - 34, '#7affd0', { align: 'center', outline: INK }); g.globalAlpha = 1; }
      if (this.flipped && this.cook > 0.45) { g.globalAlpha = 0.5 + Math.sin(t * 6) * 0.4; drawText(g, 'PLATE IT!', cx, cy - 34, '#7affd0', { align: 'center', outline: INK }); g.globalAlpha = 1; }
      for (let i = 0; i < 6; i++) { const a = (t * 1.5 + i * 0.4) % 1; g.globalAlpha = 1 - a; fr(g, '#fff6e0', cx - 24 + i * 9, cy - 10 - a * 12, 1, 1); } g.globalAlpha = 1;
    }
    stack(g, cx, base, n, melt = 0) {
      ell(g, cx, base + 4, 52, 10, '#d8d8e0'); ell(g, cx, base + 3, 48, 8, '#f4f4f8');
      fr(g, '#e0a458', cx - 36, base - 6, 72, 8); fr(g, '#f0c070', cx - 36, base - 6, 72, 2); if (n >= 1) { for (let i = 0; i < 3; i++) for (let k = 0; k < 66; k++) fr(g, '#a8442a', cx - 33 + k, base - 11 + Math.round(Math.sin(k * 0.3 + i) * 1), 1, 3); }
      if (n >= 2) { ell(g, cx, base - 15, 30, 7, '#fffdf4'); disc(g, cx + 2, base - 16, 6, '#e89010'); disc(g, cx, base - 17, 2, '#ffe27a'); }
      if (n >= 3) { const m = melt; fr(g, '#f4a024', cx - 32, base - 22, 64, 4); fr(g, '#ffc04a', cx - 32, base - 22, 64, 1); for (const o of [-30, -14, 8, 26]) fr(g, '#f4a024', cx + o, base - 19, 6, Math.round(2 + m * 7)); }
    }
    drawMelt(g, cx, cy, t) {
      const base = cy + 28; this.stack(g, cx, base, 2); const m = this.melt, drop = (1 - m) * 22;
      fr(g, '#f4a024', cx - 32, base - 22 - drop, 64, 4); fr(g, '#ffc04a', cx - 32, base - 22 - drop, 64, 1); for (const o of [-30, -14, 8, 26]) fr(g, '#f4a024', cx + o, base - 19 - drop, 6, Math.round(2 + m * 8)); if (m > 0.2) for (const o of [-33, 30]) fr(g, '#ffc04a', cx + o, base - 18, 4, Math.round(m * 9));
      const on = (this.phase === 'play') && (this.pulse[0] > 0 || this.pulse[1] > 0 || Input.pointers.size > 0 || this.inbox.h); for (let i = 0; i < 9; i++) { const a = (t * 1.6 + i * 0.37) % 1; g.globalAlpha = (1 - a) * 0.8; fr(g, '#ff9a3a', cx - 40 + i * 10, base - 40 - a * 22, 2, 3); } g.globalAlpha = 1;
      drawText(g, 'HOLD TOGETHER!', cx, base - 62, '#7affd0', { align: 'center', outline: INK });
    }
    drawAioli(g, cx, cy, t) {
      ell(g, cx, cy + 6, 50, 14, '#14121a'); fr(g, '#c8ccd8', cx - 52, cy - 2, 104, 18); const bun = (x, y) => { ell(g, x, y, 42, 14, '#e0a458'); ell(g, x, y - 2, 40, 12, '#f0c070'); fr(g, '#fff0b0', x - 20, y - 8, 8, 2); }; bun(cx, cy);
      for (let k = 0; k < this.sw; k++) { const y = cy - 8 + k * 3; for (let x = -36 + (k % 2) * 4; x < 36 - (k % 2) * 4; x++) { fr(g, '#f08a48', cx + x, y + Math.round(Math.sin(x * 0.4 + k) * 1), 1, 2); } }
      // squeeze bottle with a red cap (no real branding)
      const bx = cx + 20 + Math.sin(t * 5 + this.sw) * 20 * (this.sw < 6 && this.phase === 'play' ? 1 : 0), by = cy - 36; fr(g, INK, bx - 7, by - 1, 14, 28); fr(g, '#f6e8cc', bx - 6, by, 12, 24); fr(g, '#c8302a', bx - 5, by + 8, 10, 8); drawText(g, 'HOT', bx, by + 10, '#fff6e0', { align: 'center' }); fr(g, '#c8302a', bx - 2, by + 24, 4, 6); fr(g, '#e8602a', bx - 1, by + 29, 2, 6);
      drawText(g, 'SWIPE!', cx, cy + 22, '#7affd0', { align: 'center', outline: INK });
    }
    drawToast(g, cx, cy, t) {
      this.pan(g, cx, cy); const h = this.heat, col = h < 0.55 ? lerpC('#f2d8a0', '#e8b060', h / 0.55) : h < 0.95 ? lerpC('#e8b060', '#c8803a', (h - 0.55) / 0.4) : lerpC('#c8803a', '#4a2a14', (h - 0.95) / 0.3);
      for (const o of [-26, 26]) { ell(g, cx + o, cy, 24, 14, col); ell(g, cx + o, cy - 2, 22, 11, lerpC(col, '#fff0b0', 0.25)); for (let i = 0; i < 5; i++) fr(g, lerpC(col, '#6a3a1a', 0.3), cx + o - 14 + i * 7, cy - 4 + (i % 2) * 4, 2, 1); }
      if (h > 0.02) for (let i = 0; i < 8; i++) { const a = (t * 1.4 + i * 0.4) % 1; g.globalAlpha = (1 - a) * 0.7; fr(g, '#fff6e0', cx - 34 + i * 9, cy - 12 - a * 18, 2, 2); } g.globalAlpha = 1;
      if (h > 0.95) this.smoke(g, cx, cy, 4, t);
    }
    drawAssembly(g, cx, base, t) {
      const k = this.assemble, layers = [0, 1, 2, 3, 4, 5], at = (i) => clamp((k - 0.2 - i * 0.55) / 0.5, 0, 1); ell(g, cx, base + 4, 52, 10, '#d8d8e0'); ell(g, cx, base + 3, 48, 8, '#f4f4f8');
      const y = (i, rest) => rest - (1 - at(i)) * 70, a = (i) => at(i) > 0;
      if (a(0)) { fr(g, '#e0a458', cx - 36, y(0, base - 6), 72, 8); fr(g, '#f0c070', cx - 36, y(0, base - 6), 72, 2); }
      if (a(1)) { for (let j = 0; j < 3; j++) for (let q = 0; q < 66; q++) fr(g, '#a8442a', cx - 33 + q, y(1, base - 11) + Math.round(Math.sin(q * 0.3 + j) * 1), 1, 3); }
      if (a(2)) { ell(g, cx, y(2, base - 15), 30, 7, '#fffdf4'); disc(g, cx + 2, y(2, base - 16), 6, '#e89010'); disc(g, cx, y(2, base - 17), 2, '#ffe27a'); }
      if (a(3)) { fr(g, '#f4a024', cx - 32, y(3, base - 22), 64, 4); for (const o of [-30, -14, 8, 26]) fr(g, '#f4a024', cx + o, y(3, base - 19), 6, 9); }
      if (a(4)) { for (let q = 0; q < 5; q++) fr(g, '#f08a48', cx - 28 + q * 12, y(4, base - 26), 8, 2); }
      if (a(5)) { ell(g, cx, y(5, base - 32), 38, 11, '#e0a458'); ell(g, cx, y(5, base - 34), 36, 9, '#f0c070'); for (let q = 0; q < 5; q++) fr(g, '#fff0b0', cx - 22 + q * 9, y(5, base - 38) + (q % 2), 3, 1); }
      if (k > 3.6) { g.globalAlpha = Math.min(1, (k - 3.6) * 1.5); drawText(g, 'ABSOLUTELY DELICIOUS', cx, base - 74, GOLD, { align: 'center', scale: 2, outline: INK }); g.globalAlpha = 1; for (let i = 0; i < 6; i++) { const q = (t * 1.3 + i * 0.3) % 1; g.globalAlpha = 1 - q; drawText(g, '\u2665', cx - 40 + i * 16, base - 44 - q * 28, '#ff7a9a', { align: 'center' }); g.globalAlpha = 1; } }
    }
  };
}
