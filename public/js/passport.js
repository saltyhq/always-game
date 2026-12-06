// TWO PASSPORTS, reworked (Jim's minis push): faster, funnier. Officer Wren at the Rainbow Bridge booth runs seven quick rounds.
// Each phone owns one passport. A stamp drops on both books at once: tap when it hits the GOLD box. Same split second = IN SYNC.
// Wren's gags: a coffee pause, a "...psych." fake-out, and Gerald the rubber duck (do NOT stamp Gerald). Never a fail.
// Each phone judges its own tap against what IT sees (the guest extrapolates the round clock), so latency never costs a stamp.
import { Audio } from './audio.js';
import { drawText, textWidth } from './font.js';
import { clamp } from './util.js';

export const PASS = { G0: 0.68, G1: 0.92, POST: 0.6 };
// k: n normal / c coffee pause first / d decoy (stamp yanks back up) / q Gerald the duck / f finale (Wren stands up)
export const ROUNDS = [
  { k: 'n', dur: 1.15, pre: 0.55 }, { k: 'n', dur: 1.05, pre: 0.45 }, { k: 'c', dur: 1.0, pre: 1.5 }, { k: 'd', dur: 1.0, pre: 0.45 },
  { k: 'n', dur: 0.9, pre: 0.4 }, { k: 'q', dur: 1.0, pre: 0.5 }, { k: 'f', dur: 0.85, pre: 0.9 },
];
const REAL = ROUNDS.filter(r => r.k === 'n' || r.k === 'c' || r.k === 'f').length; // 5 stampable rounds
export const STAMPS = ['CANADA', 'NIAGARA', 'WET', 'IN LOVE', 'APPROVED*'];
const W = {
  n: ['Passports. Both of you.', 'Next page. Look alive.', '', '', 'Faster now. I believe in you.', '', ''],
  c: 'Hold on. Coffee.', c2: '...okay.',
  d: '...psych.', dTap: ['Eager. I respect it.', 'Gotcha. Classic Wren.'],
  q: "Wrong stamp. That's Gerald.", qTap: ['Do NOT stamp Gerald.', 'Gerald has feelings.'],
  f: 'Last one. I have a lunch.',
  hit: ['Crisp.', 'Lovely.', 'Clean. Next.', 'Mm. Textbook.'],
  sync: ['Same second?! Are you two always like this?', "Okay, that was kind of romantic. Don't tell anyone.", 'Synchronized stamping. In MY booth.'],
  miss: ["That's a smudge. I'll allow it.", 'You stamped my thumb.', 'Bold. Wrong, but bold.'],
};
const ease = (p) => p * p;

export function makePassport(Duo, H) {
  const { box, disc, INK, CREAM, GOLD } = H;
  return class Passport2 extends Duo {
    init() {
      this.r = 0; this.rt = 0; this.hits = [0, 0]; this.syncs = 0; this.flinch = 0; this.done = false;
      this.tap = [null, null]; // this round: {p, ok} per player
      this.pages = [[], []]; // stamps landed per passport: {s, rot, ok}
      this.line = W.n[0]; this.lineT = 1.6; this.sayR = -1; this.pop = null; this.myTapR = -1;
    }
    get R() { return ROUNDS[Math.min(this.r, ROUNDS.length - 1)]; }
    // drop phase 0..1 (null before the drop), decoys reverse at 0.55
    phaseAt(rt = this.rt) { const R = this.R; if (rt < R.pre) return null; return clamp((rt - R.pre) / R.dur, 0, 1.2); }
    stampY(p) { if (p === null) return 0; if (this.R.k === 'd' && p > 0.55) return ease(0.55) * Math.max(0, 1 - (p - 0.55) * 3); return ease(Math.min(p, 1)); }
    gold(p) { return p !== null && p >= PASS.G0 && p <= PASS.G1 && this.R.k !== 'd' && this.R.k !== 'q'; }
    // each phone judges its own tap on its own clock
    local(inp) { const ev = []; if (inp.n && this.myTapR !== this.r) { const p = this.phaseAt(); if (p !== null || this.R.k === 'd' || this.R.k === 'q') { this.myTapR = this.r; ev.push({ r: this.r, p: p === null ? -1 : +p.toFixed(3) }); } } return { n: inp.n || 0, ev }; }
    ai(dt) {
      const R = this.R, p = this.phaseAt(), th = this.them; if (this.tap[th] || p === null) return { ev: [] };
      if (R.k === 'd' || R.k === 'q') { if (!this.bot && !this.aiFool && R.k === 'q' && p > 0.6 && Math.random() < 0.01) { this.aiFool = true; return { ev: [{ r: this.r, p: +p.toFixed(3) }] }; } return { ev: [] }; }
      if (this.aiAim === undefined || this.aiAimR !== this.r) { this.aiAimR = this.r; this.aiAim = this.bot ? 0.8 : 0.8 + (Math.random() - 0.5) * 0.22; }
      return p >= this.aiAim ? { ev: [{ r: this.r, p: +p.toFixed(3) }] } : { ev: [] };
    }
    say(s, t = 1.4) { if (s) { this.line = s; this.lineT = t; } }
    sim(dt, ins) {
      if (this.done) return;
      const R = this.R;
      this.rt += dt;
      if (this.sayR !== this.r) { this.sayR = this.r; this.say(R.k === 'c' ? W.c : R.k === 'q' ? W.q : R.k === 'f' ? W.f : W.n[this.r], R.k === 'c' ? R.pre : 1.3); if (R.k === 'c') Audio.sfx('bubble', 0.8, 0.4); if (R.k === 'q') Audio.sfx('squeak', 1.4, 0.35); }
      if (R.k === 'c' && this.rt >= R.pre && this.rt - dt < R.pre) this.say(W.c2, 0.6);
      if (R.k === 'd' && this.phaseAt() > 0.55 && this.phaseAt(this.rt - dt) <= 0.55) { this.say(W.d, 1.0); Audio.sfx('swoosh', 1.3, 0.35); }
      for (let i = 0; i < 2; i++) for (const e of (ins[i] && ins[i].ev) || []) {
        if (!e || typeof e !== 'object' || e.r !== this.r || this.tap[i]) continue;
        const ok = this.gold(e.p); this.tap[i] = { p: e.p, ok, at: this.pt };
        if (R.k === 'd') { this.flinch++; this.say(W.dTap[this.flinch % 2], 1.2); Audio.sfx('whiff', 1, 0.4); }
        else if (R.k === 'q') { this.flinch++; this.say(W.qTap[this.flinch % 2], 1.3); Audio.sfx('squeak', 1.1, 0.5); }
        else {
          this.pages[i].push({ s: ok ? STAMPS[this.pages[i].length % STAMPS.length] : '?', ok, rot: ((this.r * 37 + i * 11) % 15 - 7) / 40 });
          if (ok) { this.hits[i]++; Audio.sfx('stamp', i ? 1.08 : 0.95); } else { Audio.sfx('stamp', 0.7, 0.5); this.say(W.miss[(this.r + i) % W.miss.length], 1.2); }
          const o = this.tap[1 - i];
          if (ok && o && o.ok && Math.abs(o.p - e.p) * R.dur < 0.12) { this.syncs++; this.pop = { s: 'IN SYNC!', t: 1 }; this.say(W.sync[(this.syncs - 1) % W.sync.length], 1.6); Audio.sfx('chime1', 1.2, 0.4); }
          else if (ok && (!o || !o.ok)) this.say(W.hit[(this.r + i) % W.hit.length], 0.9);
        }
      }
      const p = this.phaseAt();
      // a stamp that reached the page with nobody tapping just thunks on the counter
      if (p !== null && p >= 1 && this.phaseAt(this.rt - dt) < 1 && R.k !== 'd') Audio.sfx(R.k === 'q' ? 'squeak' : 'slam', R.k === 'q' ? 1.6 : 1.4, 0.25);
      if (this.rt >= R.pre + R.dur + PASS.POST) {
        if (R.k !== 'd' && R.k !== 'q') for (let i = 0; i < 2; i++) if (!this.tap[i]) this.pages[i].push({ s: '-', ok: false, rot: 0 });
        this.r++; this.rt = 0; this.tap = [null, null]; this.aiFool = false;
        if (this.r >= ROUNDS.length) this.end();
      }
      if (this.pt > 40 && !this.done) this.end(); // safety net
    }
    end() {
      this.done = true; const tot = this.hits[0] + this.hits[1], score = Math.max(40, Math.round(100 * tot / (2 * REAL)));
      const t = tot >= 10 ? 'Ten clean stamps. Wren:' : tot >= 8 ? 'Nearly all of them, clean. Wren: "Welcome to Canada. Try not to fall in."' : tot >= 5 ? 'Wren squints at a smudge, shrugs, and waves them through. "Try not to fall in."' : 'Wren sighs, stamps both books herself, and hands them back. "Try not to fall in. Please."';
      this.finish({ title: this.syncs >= 3 ? 'Stamped, in sync' : 'Stamped, both of you', text: t + (this.syncs ? ' (' + this.syncs + ' in sync.)' : '') + (this.flinch ? ' Gerald is fine.' : ''), score, key: this.def.key });
    }
    after(dt) {
      if (this.lineT > 0) this.lineT -= dt; if (this.pop) { this.pop.t -= dt; if (this.pop.t <= 0) this.pop = null; }
      if (!this.host) this.rt += dt; // guest: run the round clock between snapshots
    }
    pack() { return [this.r, +this.rt.toFixed(3), this.hits[0], this.hits[1], this.syncs, this.flinch, this.tap.map(t => t ? [t.p, t.ok ? 1 : 0] : 0), this.pages.map(pg => pg.map(s => [s.s, s.ok ? 1 : 0, s.rot])), this.line, +this.lineT.toFixed(2), this.pop ? this.pop.s : '']; }
    unpack(d) {
      if (!d.length) return; const prevPages = this.pages.map(p => p.length), prevSync = this.syncs, prevR = this.r;
      this.r = d[0]; if (this.r !== prevR || Math.abs(this.rt - d[1]) > 0.12) this.rt = d[1];
      this.hits = [d[2], d[3]]; this.syncs = d[4]; this.flinch = d[5]; this.tap = d[6].map(t => t ? { p: t[0], ok: !!t[1] } : null);
      this.pages = d[7].map(pg => pg.map(([s, ok, rot]) => ({ s, ok: !!ok, rot }))); this.line = d[8]; this.lineT = d[9];
      if (d[10] && !this.pop) this.pop = { s: d[10], t: 1 };
      for (let i = 0; i < 2; i++) if (this.pages[i].length > prevPages[i]) { const s = this.pages[i][this.pages[i].length - 1]; if (s.s !== '-') Audio.sfx('stamp', s.ok ? (i ? 1.08 : 0.95) : 0.7, s.ok ? 1 : 0.5); }
      if (this.syncs > prevSync) Audio.sfx('chime1', 1.2, 0.4);
    }
    // where stamp k lands on a book (relative), scattered like a real passport; the gold box sits on the next spot
    spot(k) { return [[0.72, 0.24], [0.74, 0.58], [0.40, 0.40], [0.70, 0.86], [0.42, 0.70]][k % 5]; }
    drawScene(g) {
      const VW = this.VW, VH = this.VH, s = this.safe, R = this.R, t = this.t;
      g.fillStyle = '#3a2a22'; g.fillRect(0, 0, VW, VH); g.fillStyle = '#4a362a'; for (let x = 0; x < VW; x += 18) g.fillRect(x, 0, 2, VH); // wood panelling
      const cy = Math.round(VH * 0.58);
      // the window behind Wren: the Rainbow Bridge in the mist
      const ww = Math.min(170, Math.round(VW * 0.36)), wh = Math.round(cy - s.t - 30), wx = Math.round(VW / 2 - ww / 2), wy = s.t + 22;
      g.fillStyle = '#9ec8e0'; g.fillRect(wx, wy, ww, wh); g.fillStyle = '#d8eef8'; g.fillRect(wx, wy + Math.round(wh * 0.62), ww, Math.round(wh * 0.38));
      g.fillStyle = '#7a6a8a'; for (let x = 0; x < ww; x += 2) g.fillRect(wx + x, wy + Math.round(wh * 0.5) - Math.round(Math.sin(x / ww * Math.PI) * wh * 0.22), 2, 2);
      g.fillStyle = 'rgba(255,255,255,0.55)'; for (let i = 0; i < 7; i++) g.fillRect(wx + Math.round((i * 31 + t * 12) % ww), wy + Math.round(wh * 0.66) + (i % 3) * 4, 10, 2);
      g.strokeStyle = '#2a1a14'; g.lineWidth = 3; g.strokeRect(wx, wy, ww, wh);
      g.fillStyle = '#2a1a14'; g.fillRect(wx, wy, ww, 11); drawText(g, 'CANADA BORDER SERVICES', VW / 2, wy + 2, '#e8d8b0', { align: 'center' });
      // Officer Wren at 2x behind the counter (stands for the finale), her mug, Gerald
      const wr = this.app.npcSprites && this.app.npcSprites.wren; let headY = cy - 40;
      if (wr) { const set = (R.k === 'f' && this.rt < R.pre) ? wr.point : this.lineT > 0 ? wr.talk : wr.idle; const f = set[Math.floor(t * 5) % set.length]; const up = R.k === 'f' ? 8 : 0, fw = f.width * 2, fh = f.height * 2;
        headY = cy + 14 - fh - up; g.drawImage(f, Math.round(VW / 2 - fw / 2), headY, fw, fh); }
      g.fillStyle = '#6a4a32'; g.fillRect(0, cy, VW, VH - cy); g.fillStyle = '#8a6242'; g.fillRect(0, cy, VW, 4);
      const sip = R.k === 'c' && this.rt < R.pre, mx = Math.round(VW / 2 + 26), my = sip ? cy - 26 : cy - 9;
      g.fillStyle = '#e8e0d0'; g.fillRect(mx, my, 8, 9); g.fillRect(mx + 8, my + 2, 2, 5); if (sip) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(mx + 3, my - 4 - Math.round((t * 6) % 3), 1, 2); }
      if (R.k !== 'q') this.duck(g, Math.round(VW / 2 - 34), cy - 1, 1);
      // the two open passports
      const bw = Math.min(150, Math.round(VW * 0.3)), bh = Math.min(Math.round(bw * 0.62), VH - s.b - cy - 22), by = cy + 12, p = this.phaseAt();
      for (let i = 0; i < 2; i++) {
        const bx = i === 0 ? Math.round(VW * 0.05) : Math.round(VW * 0.95 - bw), mine = i === this.me;
        this.book(g, i, bx, by, bw, bh, mine);
        const [rx, ry] = this.spot(this.pages[i].length), tx = bx + Math.round(bw * rx), ty = by + Math.round(bh * ry);
        const tp = this.tap[i], real = R.k !== 'd' && R.k !== 'q', gl = this.gold(p) && !tp;
        if (real && !tp) { g.strokeStyle = gl ? GOLD : 'rgba(150,130,160,0.8)'; g.lineWidth = gl ? 2 : 1; g.strokeRect(tx - 22, ty - 7, 44, 14); }
        const hy = by - 34, sy = Math.round(hy + (ty - 4 - hy) * this.stampY(p)) - (p === null ? Math.round(Math.sin(t * 3) * 2 + (R.k === 'f' ? 6 : 0)) : 0);
        this.stamp(g, tx, tp && real ? hy : sy, R.k === 'q', R.k === 'f', gl);
      }
      if (this.pop) drawText(g, this.pop.s, VW / 2, by + Math.round(bh / 2) - 8 - Math.round((1 - this.pop.t) * 8), GOLD, { align: 'center', outline: INK, scale: 2 });
      // Wren's speech bubble, beside her head (or the how-to under the title)
      if (this.lineT > 0 && this.line) this.bubble(g, this.line, VW / 2, headY - 4);
      else this.bubble(g, 'Tap when the stamp hits the GOLD box.', VW / 2, headY - 4);
      for (let k = 0; k < ROUNDS.length; k++) { g.fillStyle = k < this.r ? GOLD : k === this.r ? CREAM : 'rgba(255,255,255,0.25)'; g.fillRect(Math.round(VW / 2 - ROUNDS.length * 5 + k * 10), VH - s.b - 8, 6, 4); }
    }
    bubble(g, text, cx, bottom) {
      const maxW = Math.min(this.VW - 24, 210), words = text.split(' '), lines = []; let cur = '';
      for (const w of words) { const n = cur ? cur + ' ' + w : w; if (textWidth(n) > maxW - 12 && cur) { lines.push(cur); cur = w; } else cur = n; } lines.push(cur);
      const w = Math.max(...lines.map(l => textWidth(l))) + 12, h = lines.length * 9 + 6, x = Math.round(clamp(cx - w / 2, 8, this.VW - 8 - w)), y = Math.round(Math.max(this.safe.t + 20, bottom - h - 4));
      g.fillStyle = INK; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = '#fff6e0'; g.fillRect(x, y, w, h); g.fillRect(Math.round(cx) - 2, y + h, 4, 3);
      lines.forEach((l, k) => drawText(g, l, x + w / 2, y + 4 + k * 9, INK, { align: 'center' }));
    }
    book(g, i, x, y, w, h, mine) {
      box(g, x - 3, y - 3, w + 6, h + 6, '#1f3a2c', mine ? '#9ac87a' : '#5a7a4a');
      g.fillStyle = '#fff6e0'; g.fillRect(x, y, w / 2 - 1, h); g.fillStyle = '#f4ead0'; g.fillRect(x + w / 2 + 1, y, w / 2 - 1, h);
      g.fillStyle = '#c8b898'; g.fillRect(x + w / 2 - 1, y, 2, h);
      this.face(g, i, x + 5, y + 5); drawText(g, this.name(i).toUpperCase(), x + 5, y + h - 10, '#3a5a4a');
      if (mine) drawText(g, 'YOU', x + w / 2, y - 13, GOLD, { align: 'center', outline: INK });
      const pg = this.pages[i]; let k = 0;
      for (const st of pg) { if (st.s === '-') continue; const [rx, ry] = this.spot(k++), sx = x + Math.round(w * rx), sy = y + Math.round(h * ry), tw = textWidth(st.s) + 8;
        g.save(); g.translate(sx, sy); g.rotate(st.rot); g.globalAlpha = 0.85; const c = st.ok ? '#c83a3a' : '#8a7a8a';
        g.strokeStyle = c; g.lineWidth = 1; g.strokeRect(-Math.round(tw / 2) + 0.5, -6.5, tw, 13); drawText(g, st.s, 0, -3, c, { align: 'center' }); g.restore(); g.globalAlpha = 1; }
    }
    stamp(g, x, y, duck, big, gold) {
      if (duck) { this.duck(g, x, y + 4, 3); return; }
      const k = big ? 1.5 : 1.2, r = (n) => Math.round(n * k);
      g.fillStyle = '#5a3a2a'; g.fillRect(x - r(4), y - r(16), r(8), r(12)); disc(g, x, y - r(18), r(6), '#7a4a32');
      g.fillStyle = gold ? '#e04a4a' : '#9a5a4a'; g.fillRect(x - r(18), y - r(5), r(36), r(7)); g.fillStyle = '#3a2a22'; g.fillRect(x - r(18), y + r(2), r(36), 2);
      if (gold) { g.fillStyle = GOLD; g.fillRect(x - r(20), y - r(6), 2, r(9)); g.fillRect(x + r(18), y - r(6), 2, r(9)); }
    }
    duck(g, x, y, s) { g.fillStyle = '#ffd84a'; g.fillRect(x - 4 * s, y - 3 * s, 8 * s, 5 * s); g.fillRect(x + 1 * s, y - 7 * s, 4 * s, 4 * s); g.fillStyle = '#ff8a2a'; g.fillRect(x + 5 * s, y - 5 * s, 2 * s, 1 * s); g.fillStyle = INK; g.fillRect(x + 3 * s, y - 6 * s, s, s); }
  };
}
