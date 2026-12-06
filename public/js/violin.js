// CHROME: a hype rhythm mini outside the Superdome. One phone hits the electric-violin
// riffs and drops; the other works the crowd (Sarah's headbang, cash in the case).
// Roles swap at the first drop. No fail state, no harsh SFX. Synced to Violin Nostalgic Rap (the title theme; Jim t149u).
import { Audio } from './audio.js';
import { Input } from './input.js';
import { drawText } from './font.js';
import { clamp, rng } from './util.js';

const INK = '#1a1220', CREAM = '#fff6e0', GOLD = '#ffd75e';
// Chart for "Violin Nostalgic Rap" (96 s loop excerpt, 140 BPM). Measured from the file's kick onsets
// (pattern repeats every 16 beats from 0.221 s): first drop on beat 64 (27.6 s) after a half-second bass cut,
// breakdown (no 808s) beats 99-130, build 131-162, the big drop on beat 163 (70.1 s).
export const BPM = 140, BEAT = 60 / BPM, OFF = 0.221, SONG = 96;
export const bt = (b) => OFF + b * BEAT;
export const DROP = bt(64), DROP2 = bt(163);
export function violinChart() {
  const notes = [];
  const add = (b, k) => notes.push({ i: notes.length, t: bt(b), k });
  for (let b = 4; b < 64; b++) { // verse: riffs on the even beats, a pickup every other bar
    if (b % 2 === 0) add(b, 'riff');
    if (b % 8 === 5) add(b + 0.5, 'riff');
    if (b % 16 === 14) add(b + 0.5, 'riff');
  }
  add(64, 'drop'); // first drop: the phones swap
  for (let b = 66; b < 99; b++) { // full band
    if (b % 2 === 0) add(b, b === 96 ? 'drop' : 'riff');
    if (b % 4 === 1) add(b, 'riff');
    if (b % 8 === 3) add(b + 0.5, 'riff');
  }
  for (let b = 99; b < 131; b++) if (b % 4 === 3) add(b, 'riff'); // breakdown: the 808s drop out, room to breathe
  for (let b = 131; b < 163; b++) { // build: every other beat, then every beat into the drop
    if (b < 147 ? b % 2 === 1 : true) add(b, 'riff');
  }
  add(163, 'drop'); // THE big drop
  const last = Math.floor((SONG - 3 - OFF) / BEAT);
  for (let b = 165; b < last; b++) {
    if (b % 2 === 1) add(b, (b - 163) % 16 === 0 ? 'drop' : 'riff');
    if (b % 4 === 2) add(b, 'riff');
    if (b % 8 === 0) add(b + 0.5, 'riff');
  }
  return notes;
}
export function crowdChart() {
  const bangs = [], cash = [];
  const last = Math.floor((SONG - 2 - OFF) / BEAT);
  for (let b = 4; b < last; b += 2) if (b < 99 || b >= 131 || b % 4 === 0) bangs.push({ i: bangs.length, t: bt(b) }); // headbang on the beat, slower in the breakdown
  let ci = 0;
  for (let b = 8; b < last - 4; b += 8) cash.push({ i: ci++, t: bt(b) });
  return { bangs, cash };
}

const fr = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, w | 0), Math.max(1, h | 0)); };
function disc(g, cx, cy, r, c) { g.fillStyle = c; for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1); } }
function glow(g, x, y, r, col, a) { const gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; }
function ring(g, cx, cy, r, col) { g.fillStyle = col; for (let a = 0; a < 48; a++) { const t = a / 48 * Math.PI * 2; g.fillRect(Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r), 2, 2); } }

function drawDome(g, cx, baseY, pulse, flash) {
  const H = 52, R = 70;
  for (let y = 0; y < H; y++) {
    const k = 1 - Math.pow((H - y) / H, 2), w = Math.round(Math.sqrt(Math.max(0, k)) * R);
    const lit = (y % 7 === 0);
    fr(g, lit ? '#c8c8d8' : '#9aa0b0', cx - w, baseY - H + y, w * 2, 1);
  }
  fr(g, '#6a6a7a', cx - R - 4, baseY, R * 2 + 8, 10);
  fr(g, '#e8c040', cx - R - 4, baseY, R * 2 + 8, 2);
  // fleur
  fr(g, '#e8c040', cx - 3, baseY - 28, 6, 10); fr(g, '#e8c040', cx - 8, baseY - 24, 16, 3); fr(g, '#fff0a0', cx - 1, baseY - 32, 2, 4);
  const glowA = 0.28 + pulse * 0.35 + flash * 0.4;
  glow(g, cx, baseY - 20, 90, '#fff4a0', glowA * 0.45);
  for (const lx of [-R + 4, R - 6]) {
    fr(g, '#3a3a4a', cx + lx, baseY - H - 14, 2, H + 8);
    fr(g, '#fff6c8', cx + lx - 5, baseY - H - 16, 12, 4);
    glow(g, cx + lx, baseY - H - 16, 22 + pulse * 16, '#fff4a0', 0.35 + pulse * 0.4 + flash * 0.3);
  }
}

function drawAmpRig(g, x, gy, t, pulse) {
  // combo amp + little pedalboard + open case
  fr(g, '#2a2a32', x - 14, gy - 16, 18, 14); fr(g, '#1a1a22', x - 13, gy - 15, 16, 8); fr(g, '#3a3a44', x - 12, gy - 6, 14, 3);
  fr(g, '#c8c8d0', x - 10, gy - 13, 10, 5); for (let i = 0; i < 3; i++) fr(g, '#1a1a22', x - 9 + i * 3, gy - 12, 2, 3);
  if (pulse > 0.6) glow(g, x - 5, gy - 10, 10, '#7affd0', 0.35);
  // pedals
  fr(g, '#1a1a20', x + 6, gy - 5, 16, 4); fr(g, '#3a2a8a', x + 7, gy - 4, 4, 2); fr(g, '#8a2a2a', x + 12, gy - 4, 4, 2); fr(g, '#2a6a3a', x + 17, gy - 4, 4, 2);
  const led = Math.floor(t * 8) % 2; fr(g, led ? '#7aff7a' : '#2a4a2a', x + 8, gy - 5, 1, 1); fr(g, led ? '#ff6a4a' : '#4a2a2a', x + 13, gy - 5, 1, 1);
  // open violin case (black, red lining, bills)
  fr(g, '#1a1220', x - 22, gy - 3, 14, 4); fr(g, '#6a2a32', x - 21, gy - 2, 12, 2); fr(g, '#3a8a4a', x - 19, gy - 2, 3, 2); fr(g, '#3a8a4a', x - 15, gy - 1, 3, 1);
}

function drawCrowd(g, VW, VH, gy, n, t, pulse, flash) {
  const count = Math.max(3, Math.min(22, Math.round(n)));
  for (let i = 0; i < count; i++) {
    const x = 8 + (i + 0.5) * (VW - 16) / count + Math.sin(t * 2 + i) * 1;
    const bob = pulse > 0.15 ? Math.round(Math.abs(Math.sin(t * (6 + (i % 3))) * (3 + pulse * 3))) : 0;
    const h = 10 + (i % 3) * 2;
    fr(g, i % 2 ? '#16101c' : '#1c1424', x - 4, VH - 6 - h - bob, 8, h + 4);
    fr(g, '#1a1220', x - 3, VH - 6 - h - 5 - bob, 6, 5);
    // phone flashlights
    if (i % 2 === 0 || pulse > 0.5) {
      const px = x + (i % 2 ? 3 : -3), py = VH - 6 - h - 2 - bob;
      fr(g, '#fff6c8', px, py, 2, 3);
      glow(g, px + 1, py, 8 + flash * 8, '#fff4a0', 0.25 + pulse * 0.35 + flash * 0.25);
    }
  }
}

export function makeViolin(Duo) {
  return class Violin extends Duo {
    init() {
      this.chart = violinChart();
      this.hits = this.chart.map(() => '.');
      const c = crowdChart(); this.bangs = c.bangs; this.bh = this.bangs.map(() => '.');
      this.cash = c.cash; this.ch = this.cash.map(() => '.');
      this.swapped = false; this.swapFx = 0; this.dropFx = 0; this.flash = 0; this.light = 0;
      this.judgeTxt = null; this.prevE = 0; this.bills = []; this.spark = 0;
      this.endT = SONG + 0.6; this.finale = false; this.hh = this.bh; // alias for older tests
      if (Audio.ctx) Audio.load('music/violin-nostalgic-rap.m4a'); // usually already warm: it is the menu song
    }
    start() { this.began = true; Audio.stop(); Audio.playOnce('nola_violin'); }
    jamesSlot() { return this.app.chars[0] === 'james' ? 0 : 1; }
    // Before the drop James plays the riffs; after the drop the phones swap.
    fiddler() { const j = this.jamesSlot(); return this.swapped ? 1 - j : j; }
    crowd() { return 1 - this.fiddler(); }
    energy() {
      let e = 8;
      for (const c of this.hits) e += c === 'p' ? 2.4 : c === 'g' ? 1.4 : c === 'D' ? 5 : 0;
      for (const c of this.bh) e += c === 'y' ? 1.8 : 0;
      for (const c of this.ch) e += c === 'y' ? 2.6 : 0;
      return clamp(Math.round(e), 0, 100);
    }
    local(inp) {
      const ev = [], me = this.me, now = this.pt, fid = this.fiddler();
      const tap = inp.n > 0 || inp.presses.length > 0 || Input.keyPressed('Space', 'KeyZ', 'Enter', 'KeyB');
      if (!tap) return { n: 0, ev };
      if (me === fid) {
        let best = null, bd = 1e9;
        for (const n of this.chart) {
          if (this.hits[n.i] !== '.') continue;
          const d = Math.abs(n.t - now);
          if (d < bd) { bd = d; best = n; }
        }
        if (best && bd < 0.2) {
          const drop = best.k === 'drop';
          const q = drop ? 'D' : (bd < 0.08 ? 'p' : 'g');
          this.hits[best.i] = q; ev.push('n' + best.i + q); this.flash = 0.18;
          this.judgeTxt = { s: drop ? 'DROP!' : q === 'p' ? 'RIFF!' : 'NICE', t: 0.4 };
          if (drop) Audio.sfx('cheer', 1.05); else Audio.sfx('twinkle', 0.85 + Math.random() * 0.2);
        }
      } else {
        // headbang first (beat timing), else cash if a bill is live and they tapped the case / anywhere
        let hit = false;
        let best = null, bd = 1e9;
        for (const b of this.bangs) {
          if (this.bh[b.i] !== '.') continue;
          const d = Math.abs(b.t - now);
          if (d < bd) { bd = d; best = b; }
        }
        if (best && bd < 0.16) {
          this.bh[best.i] = 'y'; ev.push('b' + best.i); this.spark = 0.25;
          this.judgeTxt = { s: bd < 0.07 ? 'BANG!' : 'YEAH', t: 0.35 };
          Audio.sfx('point', 1.1); hit = true;
        }
        if (!hit) {
          const caseX = this.VW * 0.36, caseY = this.VH - 32;
          const nearCase = inp.presses.some(p => Math.hypot(p.x - caseX, p.y - caseY) < 28);
          let bestC = null, cd = 1e9;
          for (const c of this.cash) {
            if (this.ch[c.i] !== '.') continue;
            const d = now - c.t;
            if (d >= -0.15 && d < 1.4 && Math.abs(d) < cd) { cd = Math.abs(d); bestC = c; }
          }
          if (bestC && (nearCase || inp.n || Input.keyPressed('Space', 'KeyZ', 'KeyC'))) {
            this.ch[bestC.i] = 'y'; ev.push('c' + bestC.i);
            this.judgeTxt = { s: 'IN THE CASE!', t: 0.4 };
            Audio.sfx('pv', 1.15); hit = true;
          }
        }
      }
      return { n: 1, ev };
    }
    ai() {
      const ev = [], them = this.them, now = this.pt, fid = this.fiddler();
      if (them === fid) {
        for (const n of this.chart) if (this.hits[n.i] === '.' && now >= n.t + (n.i % 5 - 2) * 0.02) {
          if (n.k === 'drop' || n.i % 7 !== 3) {
            const q = n.k === 'drop' ? 'D' : (n.i % 3 ? 'p' : 'g');
            this.hits[n.i] = q; ev.push('n' + n.i + q);
          }
        }
      } else {
        for (const b of this.bangs) if (this.bh[b.i] === '.' && now >= b.t + 0.04 && b.i % 5 !== 4) { this.bh[b.i] = 'y'; ev.push('b' + b.i); }
        for (const c of this.cash) if (this.ch[c.i] === '.' && now >= c.t + 0.2 && c.i % 4 !== 2) { this.ch[c.i] = 'y'; ev.push('c' + c.i); }
      }
      return { ev };
    }
    sim(dt, ins) {
      if (!this.swapped && this.pt >= DROP) {
        this.swapped = true; this.swapFx = 2.2; this.dropFx = 1.4; this.flash = 0.5; this.light = 1;
        Audio.sfx('cheer'); this.confetti(this.VW / 2, this.VH * 0.4, 28);
      }
      if (!this.bigDrop && this.pt >= DROP2) { // the song's big drop: no swap, just the moment
        this.bigDrop = true; this.dropFx = 1.6; this.flash = 0.6; this.light = 1; this.app.shake && this.app.shake(4);
        Audio.sfx('cheer'); this.confetti(this.VW / 2, this.VH * 0.35, 36);
      }
      for (const s of [0, 1]) for (const e of ins[s].ev || []) {
        const kind = e[0], i = parseInt(e.slice(1), 10);
        if (kind === 'n') this.hits[i] = e.slice(-1);
        else if (kind === 'b') this.bh[i] = 'y';
        else if (kind === 'c') this.ch[i] = 'y';
      }
      for (const n of this.chart) if (this.hits[n.i] === '.' && this.pt - n.t > 0.22) this.hits[n.i] = 'm';
      for (const b of this.bangs) if (this.bh[b.i] === '.' && this.pt - b.t > 0.18) this.bh[b.i] = 'n';
      for (const c of this.cash) if (this.ch[c.i] === '.' && this.pt - c.t > 1.4) this.ch[c.i] = 'n';
      const e = this.energy();
      if (e >= 78 && !this.finale && this.pt > DROP2 + 2) { this.finale = true; this.confetti(this.VW * 0.7, this.VH * 0.55, 24); Audio.sfx('cheer', 0.95); }
      if (this.pt > this.endT) {
        const title = e >= 75 ? 'SARAH IS ECSTATIC!' : e >= 45 ? 'Encore! Encore!' : 'A late-night jam';
        const text = e >= 75
          ? 'Hype ' + e + '%. Chrome kills the last loop, unplugs the metal violin and hands Sarah his setlist. "Loudest plaza I\'ve had all year." She has not stopped headbanging.'
          : 'Hype ' + e + '%. Chrome nods, packs the chrome violin and the little amp. "You two made that drop hit." Sarah is still grinning.';
        this.finish({ title, text, score: e });
      }
    }
    after(dt) {
      if (this.host && this.phase === 'play') { const sp = Audio.songPos(); if (sp != null && sp >= 0) this.pt = sp; }
      this.flash = Math.max(0, this.flash - dt); this.swapFx = Math.max(0, this.swapFx - dt); this.dropFx = Math.max(0, this.dropFx - dt);
      this.spark = Math.max(0, this.spark - dt); this.light = Math.max(0, this.light - dt * 0.7);
      if (this.judgeTxt) { this.judgeTxt.t -= dt; if (this.judgeTxt.t <= 0) this.judgeTxt = null; }
      const e = this.energy();
      if (this.phase === 'play' && Math.floor(e / 25) > Math.floor(this.prevE / 25)) this.confetti(this.VW * 0.68, this.VH * 0.5, 16);
      this.prevE = e;
      this.hh = this.bh;
    }
    pack() { return [this.hits.join(''), this.bh.join(''), this.ch.join(''), this.swapped ? 1 : 0, +this.swapFx.toFixed(2), +this.dropFx.toFixed(2)]; }
    unpack(d) {
      if (!d || !d.length) return;
      if (d[0]) this.hits = [...d[0]];
      if (d[1]) this.bh = this.hh = [...d[1]];
      if (d[2]) this.ch = [...d[2]];
      const was = this.swapped; this.swapped = !!d[3];
      if (d[4] != null) this.swapFx = d[4]; if (d[5] != null) this.dropFx = d[5];
      if (this.swapped && !was) { this.swapFx = Math.max(this.swapFx, 1.6); this.dropFx = Math.max(this.dropFx, 1); }
    }
    drawScene(g) {
      const VW = this.VW, VH = this.VH, s = this.safe, t = this.t, now = this.pt;
      const beatK = ((((now - OFF) % BEAT) + BEAT) % BEAT) / BEAT, pulse = beatK < 0.22 ? 1 - beatK / 0.22 : 0;
      const e = this.energy(), fid = this.fiddler(), hyp = this.crowd(), flash = Math.max(this.flash, this.dropFx, this.light);
      const gy = VH - 28;
      // night plaza
      const sky = g.createLinearGradient(0, 0, 0, gy);
      sky.addColorStop(0, '#0a0c22'); sky.addColorStop(0.55, '#1a1640'); sky.addColorStop(1, '#3a2a4a');
      g.fillStyle = sky; g.fillRect(0, 0, VW, gy);
      for (let i = 0; i < 28; i++) { const sx = (i * 53 + 11) % VW, sy = 6 + (i * 17) % 40; fr(g, '#fff6e0', sx, sy, 1, 1); }
      drawDome(g, Math.round(VW * 0.5), gy - 18, pulse, flash);
      // plaza pavement
      fr(g, '#4a4248', 0, gy, VW, VH - gy); fr(g, '#5a5258', 0, gy, VW, 2);
      for (let x = 0; x < VW; x += 16) fr(g, '#3a3438', x, gy + 8, 8, 1);
      if (flash > 0.05) { g.globalAlpha = Math.min(0.28, flash * 0.35); g.fillStyle = '#fff4c0'; g.fillRect(0, 0, VW, gy); g.globalAlpha = 1; }
      // amp, pedals, case under Chrome
      const cx = VW * 0.34; drawAmpRig(g, cx + 8, gy, t, pulse);
      // Chrome
      const spr = this.app.npcSprites.roxy;
      if (spr) {
        const frames = (this.phase === 'play' ? (spr.play || spr.talk) : spr.idle);
        const f = frames[Math.floor(t * 8) % frames.length];
        const bob = pulse > 0.2 ? 1 : 0;
        g.drawImage(f, Math.round(cx - f.width / 2), gy - f.height + 1 - bob);
      }
      glow(g, cx, gy - 16, 28 + pulse * 10, '#c8e8ff', 0.22 + pulse * 0.15);
      drawText(g, 'CHROME', cx, gy - 36 - (pulse > 0.2 ? 1 : 0), '#c8e8ff', { align: 'center', outline: INK });
      // James (air-violin or horns after swap) and Sarah (ecstatic)
      const sarahSlot = this.app.chars[0] === 'sarah' ? 0 : 1, jamesSlot = 1 - sarahSlot;
      const sx = VW * 0.68;
      const ecstatic = e >= 75, pumped = e >= 45;
      const jump = pumped ? Math.abs(Math.sin(t * (ecstatic ? 11 : 7))) * (ecstatic ? 8 : 4) : 0;
      const bang = this.spark > 0 || (pumped && beatK < 0.25);
      // Sarah headbang: slight tilt via translate when banging
      if (bang) { g.save(); g.translate(sx, gy + 1 - jump); g.rotate(-0.18 - Math.sin(t * 14) * 0.08); this.hero(g, sarahSlot, 'cheer', 0, 0, true, 10); g.restore(); }
      else this.hero(g, sarahSlot, pumped ? 'cheer' : 'idle', sx, gy + 1 - jump, true, 8);
      // devil horns when she's really going
      if (pumped) {
        const hx = sx - 10, hy = gy - 28 - jump;
        fr(g, '#f0c8a8', hx, hy, 2, 3); fr(g, '#f0c8a8', hx + 16, hy, 2, 3);
        fr(g, '#f0c8a8', hx, hy - 3, 1, 3); fr(g, '#f0c8a8', hx + 3, hy - 3, 1, 3);
        fr(g, '#f0c8a8', hx + 16, hy - 3, 1, 3); fr(g, '#f0c8a8', hx + 19, hy - 3, 1, 3);
      }
      const label = ecstatic ? 'ECSTATIC!!' : pumped ? 'HEADBANGING' : 'getting into it';
      drawText(g, label, sx, gy - 36 - jump, ecstatic ? GOLD : '#ffb0d0', { align: 'center', outline: INK });
      if (ecstatic && Math.random() < 0.4) this.parts.push({ x: sx + (Math.random() - 0.5) * 18, y: gy - 26 - jump, vx: (Math.random() - 0.5) * 24, vy: -50, g: 0, life: 0.8, c: Math.random() < 0.5 ? '#ff6a8a' : GOLD });
      this.hero(g, jamesSlot, this.flash > 0 || this.swapped ? 'cheer' : 'talk', VW * 0.18, gy + 1, false, 6);
      // crowd + phones
      drawCrowd(g, VW, VH, gy, 4 + e / 6, t, pulse, flash);
      // note lane
      const lane = s.t + 40, hitX = s.l + 46, speed = 92, mineF = fid === this.me;
      fr(g, mineF ? '#2a2048' : '#1c1830', 0, lane - 8, VW, 16);
      fr(g, this.col(fid), 0, lane - 9, VW, 1); fr(g, this.col(fid), 0, lane + 8, VW, 1);
      ring(g, hitX, lane, 8, this.flash > 0 ? GOLD : CREAM);
      for (const n of this.chart) {
        if (this.hits[n.i] === 'p' || this.hits[n.i] === 'g' || this.hits[n.i] === 'D') continue;
        const x = hitX + (n.t - now) * speed; if (x < -12 || x > VW + 12) continue;
        const miss = this.hits[n.i] === 'm', drop = n.k === 'drop';
        const col = miss ? '#6a5a70' : drop ? GOLD : (mineF ? '#7ad0ff' : '#6a88aa');
        if (drop) { disc(g, x, lane, 7, col); ring(g, x, lane, 9, '#fff6c8'); drawText(g, 'DROP', x, lane - 14, GOLD, { align: 'center', outline: INK }); }
        else { disc(g, x, lane, 5, col); fr(g, INK, Math.round(x) + 2, lane - 7, 1, 6); }
      }
      // cash bills flying toward the case
      const mineH = hyp === this.me;
      for (const c of this.cash) {
        if (this.ch[c.i] !== '.' || now < c.t - 0.2 || now > c.t + 1.4) continue;
        const k = clamp((now - c.t) / 1.4, 0, 1);
        const x = VW * 0.78 - k * (VW * 0.78 - (cx - 14));
        const y = gy - 40 + Math.sin(k * 3) * 8 + k * 28;
        g.globalAlpha = 0.45 + (1 - k) * 0.55;
        fr(g, '#3a8a4a', x - 5, y - 3, 10, 7); fr(g, '#7ac86a', x - 4, y - 2, 8, 5); fr(g, '#fff6e0', x - 1, y, 2, 2);
        g.globalAlpha = 1;
        if (mineH) ring(g, x, y, 9 + Math.round((1 - k) * 4), GOLD);
      }
      // headbang cue ring on Sarah
      if (this.phase === 'play') {
        for (const b of this.bangs) {
          if (this.bh[b.i] !== '.' || now > b.t + 0.05 || now < b.t - 0.55) continue;
          const k = clamp((b.t - now) / 0.55, 0, 1);
          if (mineH) ring(g, sx, gy - 18, 6 + k * 16, k < 0.25 ? GOLD : '#ffb0d0');
        }
      }
      // prompts
      const hintY = s.t + 16;
      if (this.phase === 'play') {
        if (mineF) drawText(g, this.swapped ? 'YOU TOOK THE RIFFS  -  TAP THE DROPS' : 'YOU HIT THE RIFFS  -  TAP AS NOTES HIT THE RING', VW / 2, hintY, CREAM, { align: 'center', outline: INK });
        else drawText(g, this.swapped ? 'YOU WORK THE CROWD  -  HEADBANG + CASH IN THE CASE' : 'HYPE SARAH: TAP THE BEAT, TOSS CASH IN THE CASE', VW / 2, hintY, '#ffb0d0', { align: 'center', outline: INK });
      }
      if (this.judgeTxt) drawText(g, this.judgeTxt.s, hitX, lane - 22, GOLD, { align: 'center', outline: INK });
      // hype meter
      const mw = 130, mx = Math.round(VW / 2 - mw / 2), my = s.t + 26;
      fr(g, INK, mx - 1, my - 1, mw + 2, 8); fr(g, '#2a1e3a', mx, my, mw, 6);
      fr(g, e >= 75 ? GOLD : e >= 45 ? '#ff8ab8' : '#7ad0ff', mx, my, Math.round(mw * e / 100), 6);
      drawText(g, 'HYPE ' + e + '%', mx + mw + 6, my - 1, CREAM, { outline: INK });
      if (this.dropFx > 0) {
        g.globalAlpha = Math.min(1, this.dropFx); drawText(g, 'THE DROP', VW / 2, VH / 2 - 28, GOLD, { align: 'center', scale: 2, outline: INK }); g.globalAlpha = 1;
      }
      if (this.swapFx > 0 && this.swapFx < 2.05) {
        g.globalAlpha = Math.min(1, this.swapFx);
        drawText(g, 'SWAP!  ' + this.name(this.fiddler()).toUpperCase() + ' TAKES THE RIFFS', VW / 2, VH / 2 - 10, CREAM, { align: 'center', outline: INK });
        g.globalAlpha = 1;
      }
    }
  };
}
