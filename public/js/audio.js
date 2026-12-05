// Chiptune engine: generated songs (pulse lead, pulse arp, triangle bass, noise drums) + procedural SFX.
import { rng, hashStr } from './util.js';
const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], mixo: [0, 2, 4, 5, 7, 9, 10], penta: [0, 2, 4, 7, 9, 12, 14] };
export const SONGS = {
  title:  { bpm: 96, root: 60, scale: 'major', prog: [0, 5, 3, 4], seed: 11, drums: 'soft', lead: 0.25, swing: 0.1 },
  ch1:    { bpm: 118, root: 62, scale: 'major', prog: [0, 3, 4, 0, 5, 3, 1, 4], seed: 21, drums: 'pop', lead: 0.25 },
  ch2:    { bpm: 84, root: 57, scale: 'dorian', prog: [0, 3, 0, 4], seed: 33, drums: 'lazy', lead: 0.5, swing: 0.18 },
  ch3:    { bpm: 132, root: 57, scale: 'minor', prog: [0, 5, 6, 4], seed: 45, drums: 'drive', lead: 0.125 },
  ch4:    { bpm: 92, root: 55, scale: 'minor', prog: [0, 3, 5, 4], seed: 57, drums: 'soft', lead: 0.5 },
  ch5:    { bpm: 104, root: 59, scale: 'mixo', prog: [0, 6, 3, 0, 4, 3, 6, 4], seed: 69, drums: 'pop', lead: 0.25, swing: 0.08 },
  ch6:    { bpm: 112, root: 60, scale: 'major', prog: [3, 4, 0, 5, 3, 4, 1, 0], seed: 77, drums: 'pop', lead: 0.25 },
  boss:   { bpm: 150, root: 52, scale: 'minor', prog: [0, 0, 5, 6], seed: 91, drums: 'drive', lead: 0.125 },
  mini:   { bpm: 124, root: 65, scale: 'major', prog: [0, 4, 5, 3], seed: 103, drums: 'pop', lead: 0.5, swing: 0.15 },
  ending: { bpm: 80, root: 60, scale: 'major', prog: [0, 4, 5, 3, 0, 4, 3, 4], seed: 127, drums: 'soft', lead: 0.25 },
  sunset: { bpm: 70, root: 57, scale: 'major', prog: [0, 5, 3, 4, 0, 5, 1, 4], seed: 141, drums: 'soft', lead: 0.25 },
  kitchen: { bpm: 148, root: 60, scale: 'mixo', prog: [0, 3, 4, 0, 5, 3, 4, 4], seed: 167, drums: 'drive', lead: 0.5 },
  river:  { bpm: 112, root: 62, scale: 'mixo', prog: [0, 4, 6, 3, 0, 4, 3, 4], seed: 153, drums: 'lazy', lead: 0.5 },
  falls:  { bpm: 88, root: 55, scale: 'mixo', prog: [0, 4, 3, 5, 0, 4, 6, 4], seed: 181, drums: 'soft', lead: 0.25, swing: 0.12 },
};
function buildSong(def) {
  const r = rng(def.seed * 7919);
  const sc = SCALES[def.scale];
  const deg = (d) => { const o = Math.floor(d / 7); const i = ((d % 7) + 7) % 7; return sc[i] + 12 * o; };
  const bars = def.prog.length * 2; const steps = bars * 16;
  const lead = new Array(steps).fill(null), bass = new Array(steps).fill(null), arp = new Array(steps).fill(null), drum = new Array(steps).fill(null);
  const rhythms = [[0, 4, 8, 12], [0, 3, 6, 8, 12], [0, 2, 4, 8, 10, 12], [0, 6, 8, 14], [0, 4, 6, 8, 12, 14], [0, 8, 10, 12], [0, 2, 4, 6, 8, 12]];
  // motif: 2 bars of (step, degree offset, len)
  const motif = [];
  for (let b = 0; b < 2; b++) { const rh = r.pick(rhythms); let d = r.pick([0, 2, 4]); rh.forEach((s, i) => { const len = (rh[i + 1] || 16) - s; motif.push([b * 16 + s, d, len]); d += r.pick([-2, -1, 1, 1, 2, -1, 3]); d = Math.max(-2, Math.min(7, d)); }); }
  const motifB = motif.map(([s, d, l]) => [s, d + r.pick([0, 1, 2, -1]), l]);
  for (let bar = 0; bar < bars; bar++) {
    const ch = def.prog[Math.floor(bar / 2) % def.prog.length]; const half = bar % 2;
    const useB = Math.floor(bar / def.prog.length) % 2 === 1;
    const mot = (useB ? motifB : motif).filter(m => Math.floor(m[0] / 16) === half);
    for (const [s, d, l] of mot) { const st = bar * 16 + (s % 16); if (bar === bars - 1 && s % 16 > 8) continue; lead[st] = [def.root + 12 + deg(ch + d), Math.min(l, 6)]; }
    // bass
    const bp = def.drums === 'drive' ? [0, 2, 4, 6, 8, 10, 12, 14] : def.drums === 'lazy' ? [0, 10] : [0, 6, 8, 12];
    bp.forEach((s, i) => { bass[bar * 16 + s] = [def.root - 12 + deg(ch) + ((def.drums === 'drive' && i % 2) ? 12 : 0), 2]; });
    // arp
    for (let s = 0; s < 16; s += 2) { const tone = [0, 2, 4, 7][(s / 2) % 4]; arp[bar * 16 + s] = [def.root + deg(ch + (tone === 7 ? 7 : tone)), 1]; }
    // drums
    for (let s = 0; s < 16; s++) {
      const st = bar * 16 + s; let v = null;
      if (def.drums === 'soft') { if (s === 0) v = 'k'; else if (s === 8) v = 's'; else if (s % 4 === 2) v = 'h'; }
      else if (def.drums === 'lazy') { if (s === 0 || s === 7) v = 'k'; else if (s === 8) v = 's'; else if (s % 4 === 0) v = 'h'; }
      else if (def.drums === 'drive') { if (s % 4 === 0) v = 'k'; if (s === 4 || s === 12) v = 's'; else if (s % 2 === 1) v = 'h'; }
      else { if (s === 0 || s === 10) v = 'k'; else if (s === 4 || s === 12) v = 's'; else if (s % 2 === 0) v = 'h'; }
      drum[st] = v;
    }
  }
  return { def, steps, lead, bass, arp, drum };
}

export const Audio = {
  ctx: null, master: null, mus: null, sfxG: null, musicOn: true, sfxOn: true, cur: null, song: null, step: 0, nextT: 0, timer: null, waves: {}, noise: null,
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.5; this.master.connect(this.ctx.destination);
      this.mus = this.ctx.createGain(); this.mus.gain.value = this.musicOn ? 0.55 : 0; this.mus.connect(this.master);
      this.sfxG = this.ctx.createGain(); this.sfxG.gain.value = this.sfxOn ? 0.8 : 0; this.sfxG.connect(this.master);
      for (const duty of [0.125, 0.25, 0.5]) {
        const n = 32, re = new Float32Array(n), im = new Float32Array(n);
        for (let i = 1; i < n; i++) im[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * duty);
        this.waves[duty] = this.ctx.createPeriodicWave(re, im);
      }
      const len = this.ctx.sampleRate; const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate); const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; this.noise = buf;
      const b = this.ctx.createBuffer(1, 1, 22050); const s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.ctx.destination); s.start(0);
    }
    if (this.ctx.state !== 'running') this.ctx.resume();
    if (this.pending) { const p = this.pending; this.pending = null; this.play(p); }
  },
  setMusic(on) { this.musicOn = on; if (this.mus) this.mus.gain.value = on ? 0.55 : 0; },
  setSfx(on) { this.sfxOn = on; if (this.sfxG) this.sfxG.gain.value = on ? 0.8 : 0; },
  play(name) {
    if (this.cur === name) return; this.cur = name;
    if (!this.ctx) { this.pending = name; return; }
    this.song = buildSong(SONGS[name] || SONGS.title); this.step = 0; this.nextT = this.ctx.currentTime + 0.08;
    if (!this.timer) this.timer = setInterval(() => this.tick(), 30);
  },
  stop() { this.cur = null; this.song = null; },
  tone(dest, type, freq, t, dur, vol, slide = 0, duty) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    if (type === 'pulse') o.setPeriodicWave(this.waves[duty] || this.waves[0.5]); else o.type = type;
    o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.setValueAtTime(vol, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
  },
  noiseHit(dest, t, dur, vol, hp = 1000, lp = 12000) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = 1;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = (hp + lp) / 2; f.Q.value = 0.6;
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  },
  tick() {
    if (!this.song || !this.ctx) return; const S = this.song; const spb = 60 / S.def.bpm / 4;
    while (this.nextT < this.ctx.currentTime + 0.15) {
      const i = this.step % S.steps; const sw = (i % 2 === 1) ? (S.def.swing || 0) * spb : 0; const t = this.nextT + sw;
      const f = (m) => 440 * Math.pow(2, (m - 69) / 12);
      if (S.lead[i]) this.tone(this.mus, 'pulse', f(S.lead[i][0]), t, S.lead[i][1] * spb * 0.95, 0.09, 0, S.def.lead);
      if (S.bass[i]) this.tone(this.mus, 'triangle', f(S.bass[i][0]), t, S.bass[i][1] * spb * 0.9, 0.22);
      if (S.arp[i]) this.tone(this.mus, 'pulse', f(S.arp[i][0] + 12), t, spb * 0.8, 0.025, 0, 0.125);
      const d = S.drum[i];
      if (d === 'k') this.tone(this.mus, 'sine', 140, t, 0.12, 0.35, 0.3);
      else if (d === 's') this.noiseHit(this.mus, t, 0.12, 0.18, 1500, 5000);
      else if (d === 'h') this.noiseHit(this.mus, t, 0.03, 0.06, 8000, 14000);
      this.nextT += spb; this.step++;
    }
  },
  sfx(name, pitch = 1) {
    if (!this.ctx || !this.sfxOn) return; const def = SFX[name]; if (!def) return;
    const t = this.ctx.currentTime + 0.005;
    for (const p of def) {
      if (p.n) this.noiseHit(this.sfxG, t + (p.at || 0), p.d, p.v || 0.2, p.hp || 800, p.lp || 8000);
      else this.tone(this.sfxG, p.w || 'pulse', p.f * pitch, t + (p.at || 0), p.d, p.v || 0.12, p.s || 0, p.duty || 0.5);
    }
  },
};
// SFX library: hand-tuned presets plus generated families (notes, per-enemy cries, per-world steps, UI clicks).
const SFX = {
  jump: [{ f: 300, d: 0.12, s: 2.2, duty: 0.25, v: 0.1 }],
  jump2: [{ f: 360, d: 0.12, s: 2.4, duty: 0.125, v: 0.1 }],
  land: [{ n: 1, d: 0.06, v: 0.12, hp: 200, lp: 1200 }],
  gem: [{ f: 1320, d: 0.06, duty: 0.25, v: 0.09 }, { f: 1760, d: 0.12, at: 0.06, duty: 0.25, v: 0.09 }],
  heart: [{ f: 660, d: 0.08, v: 0.1 }, { f: 880, d: 0.08, at: 0.08, v: 0.1 }, { f: 1100, d: 0.15, at: 0.16, v: 0.1 }],
  stomp: [{ f: 220, d: 0.12, s: 0.4, v: 0.18, duty: 0.5 }, { n: 1, d: 0.08, v: 0.15, hp: 300, lp: 2000 }],
  punch: [{ n: 1, d: 0.07, v: 0.2, hp: 500, lp: 3000 }, { f: 160, d: 0.06, s: 0.6, w: 'square', v: 0.08 }],
  whiff: [{ n: 1, d: 0.06, v: 0.06, hp: 2000, lp: 8000 }],
  hurt: [{ f: 440, d: 0.25, s: 0.3, w: 'square', v: 0.12 }],
  bubble: [{ f: 500, d: 0.3, s: 1.8, w: 'sine', v: 0.15 }, { f: 700, d: 0.2, s: 1.5, at: 0.1, w: 'sine', v: 0.1 }],
  revive: [{ f: 523, d: 0.1, v: 0.1 }, { f: 659, d: 0.1, at: 0.1, v: 0.1 }, { f: 784, d: 0.1, at: 0.2, v: 0.1 }, { f: 1046, d: 0.25, at: 0.3, v: 0.1 }],
  toss: [{ f: 200, d: 0.25, s: 4, duty: 0.25, v: 0.12 }],
  spring: [{ f: 180, d: 0.3, s: 5, w: 'triangle', v: 0.2 }],
  plate: [{ f: 300, d: 0.05, w: 'square', v: 0.08 }],
  door: [{ f: 120, d: 0.2, s: 0.7, w: 'square', v: 0.07 }, { n: 1, d: 0.15, v: 0.05, hp: 200, lp: 800 }],
  button: [{ f: 880, d: 0.05, v: 0.1 }, { f: 1320, d: 0.1, at: 0.05, v: 0.1 }],
  crate: [{ n: 1, d: 0.1, v: 0.05, hp: 100, lp: 500 }],
  crumble: [{ n: 1, d: 0.3, v: 0.12, hp: 100, lp: 900 }],
  checkpoint: [{ f: 523, d: 0.1, duty: 0.25 }, { f: 784, d: 0.2, at: 0.1, duty: 0.25 }],
  pv: [{ f: 587, d: 0.1 }, { f: 740, d: 0.1, at: 0.1 }, { f: 880, d: 0.1, at: 0.2 }, { f: 1175, d: 0.3, at: 0.3 }],
  artifact: [{ f: 523, d: 0.12, duty: 0.25 }, { f: 659, d: 0.12, at: 0.12, duty: 0.25 }, { f: 784, d: 0.12, at: 0.24, duty: 0.25 }, { f: 1046, d: 0.4, at: 0.36, duty: 0.25 }, { f: 1318, d: 0.4, at: 0.36, duty: 0.125, v: 0.06 }],
  exit: [{ f: 392, d: 0.1 }, { f: 523, d: 0.1, at: 0.1 }, { f: 659, d: 0.3, at: 0.2 }],
  clear: [{ f: 523, d: 0.12 }, { f: 659, d: 0.12, at: 0.12 }, { f: 784, d: 0.12, at: 0.24 }, { f: 1046, d: 0.2, at: 0.36 }, { f: 784, d: 0.12, at: 0.56 }, { f: 1046, d: 0.5, at: 0.68 }],
  select: [{ f: 660, d: 0.05, duty: 0.25, v: 0.08 }],
  confirm: [{ f: 660, d: 0.05, duty: 0.25, v: 0.08 }, { f: 990, d: 0.08, at: 0.05, duty: 0.25, v: 0.08 }],
  back: [{ f: 440, d: 0.06, duty: 0.25, v: 0.08 }, { f: 330, d: 0.08, at: 0.05, duty: 0.25, v: 0.08 }],
  type: [{ f: 900, d: 0.02, duty: 0.125, v: 0.035 }],
  bosshit: [{ f: 150, d: 0.3, s: 0.4, w: 'square', v: 0.2 }, { n: 1, d: 0.2, v: 0.2, hp: 200, lp: 2000 }],
  bossdie: [{ f: 400, d: 1.2, s: 0.1, w: 'square', v: 0.15 }, { n: 1, d: 1.2, v: 0.2, hp: 100, lp: 1500 }],
  roar: [{ f: 90, d: 0.6, s: 0.6, w: 'sawtooth', v: 0.15 }, { n: 1, d: 0.5, v: 0.1, hp: 100, lp: 600 }],
  thunder: [{ n: 1, d: 0.9, v: 0.3, hp: 40, lp: 600 }],
  zap: [{ f: 1200, d: 0.15, s: 0.2, w: 'sawtooth', v: 0.1 }],
  shoot: [{ f: 900, d: 0.08, s: 0.5, duty: 0.125, v: 0.08 }],
  whistle: [{ f: 2350, d: 0.09, duty: 0.25, v: 0.1 }, { f: 2100, d: 0.05, duty: 0.25, v: 0.08, at: 0.09 }, { f: 2350, d: 0.22, duty: 0.25, v: 0.1, at: 0.14 }],
  capbonk: [{ f: 523, d: 0.05, duty: 0.5, v: 0.12 }, { f: 392, d: 0.08, duty: 0.5, v: 0.1, at: 0.05 }, { f: 1568, d: 0.05, w: 'triangle', v: 0.08, at: 0.13 }],
  capwink: [{ f: 1760, d: 0.04, w: 'triangle', v: 0.08 }, { f: 2637, d: 0.08, w: 'triangle', v: 0.07, at: 0.04 }],
  capback: [{ f: 784, d: 0.05, duty: 0.25, v: 0.1 }, { f: 1175, d: 0.05, duty: 0.25, v: 0.1, at: 0.05 }, { f: 1568, d: 0.09, duty: 0.25, v: 0.1, at: 0.10 }],
  chop: [{ f: 1200, d: 0.03, duty: 0.125, v: 0.08 }, { d: 0.04, n: 1, hp: 2000, v: 0.08, at: 0.02 }],
  sizzle: [{ d: 0.35, n: 1, hp: 3000, lp: 9000, v: 0.06 }],
  fire: [{ d: 0.3, n: 1, hp: 300, lp: 2000, v: 0.14 }, { f: 110, d: 0.3, duty: 0.5, v: 0.08, s: -40 }, { d: 0.4, n: 1, hp: 500, lp: 3000, v: 0.1, at: 0.25 }],
  bell: [{ f: 1568, d: 0.12, w: 'triangle', v: 0.1 }, { f: 1568, d: 0.25, w: 'triangle', v: 0.07, at: 0.14 }],
  twinkle: [{ f: 2093, d: 0.06, w: 'triangle', v: 0.06 }, { f: 2637, d: 0.06, w: 'triangle', v: 0.05, at: 0.08 }, { f: 3136, d: 0.12, w: 'triangle', v: 0.04, at: 0.16 }],
  tie: [{ f: 1319, d: 0.04, w: 'triangle', v: 0.09 }, { f: 1976, d: 0.06, w: 'triangle', v: 0.09, at: 0.04 }, { f: 2637, d: 0.1, w: 'triangle', v: 0.07, at: 0.10 }],
  knot: [{ f: 220, d: 0.05, duty: 0.5, v: 0.1 }, { f: 330, d: 0.05, duty: 0.5, v: 0.1, at: 0.05 }],
  creak: [{ f: 140, d: 0.12, duty: 0.125, v: 0.06 }, { f: 120, d: 0.1, duty: 0.125, v: 0.05, at: 0.12 }],
  swoosh: [{ d: 0.06, n: 1, hp: 300, v: 0.06 }, { d: 0.08, n: 1, hp: 200, v: 0.04, at: 0.06 }],
  paddle: [{ d: 0.05, n: 1, hp: 150, v: 0.08 }, { d: 0.07, n: 1, hp: 90, v: 0.06, at: 0.05 }],
  bigsplash: [{ d: 0.08, n: 1, hp: 450, v: 0.14 }, { d: 0.12, n: 1, hp: 250, v: 0.12, at: 0.08 }, { d: 0.2, n: 1, hp: 125, v: 0.08, at: 0.20 }],
  reel: [{ f: 880, d: 0.03, duty: 0.125, v: 0.06 }, { f: 988, d: 0.03, duty: 0.125, v: 0.06, at: 0.03 }],
  bite2: [{ f: 660, d: 0.04, duty: 0.5, v: 0.1 }, { f: 880, d: 0.06, duty: 0.5, v: 0.1, at: 0.04 }],
  chomp: [{ f: 1046, d: 0.04, duty: 0.25, v: 0.12 }, { f: 1397, d: 0.05, duty: 0.25, v: 0.12, at: 0.04 }, { f: 1760, d: 0.07, w: 'triangle', v: 0.1, at: 0.09 }],
  egg: [{ f: 600, d: 0.15, s: 0.5, w: 'triangle', v: 0.1 }],
  splat: [{ n: 1, d: 0.12, v: 0.15, hp: 300, lp: 1500 }],
  slam: [{ f: 70, d: 0.4, s: 0.5, w: 'square', v: 0.2 }, { n: 1, d: 0.35, v: 0.25, hp: 60, lp: 700 }],
  car: [{ f: 80, d: 0.5, s: 1.5, w: 'sawtooth', v: 0.1 }],
  honk: [{ f: 350, d: 0.2, w: 'square', v: 0.1 }, { f: 440, d: 0.2, w: 'square', v: 0.08 }],
  cue: [{ n: 1, d: 0.04, v: 0.2, hp: 1500, lp: 6000 }, { f: 1000, d: 0.03, w: 'sine', v: 0.1 }],
  clack: [{ f: 1800, d: 0.03, w: 'sine', v: 0.15 }, { n: 1, d: 0.02, v: 0.1, hp: 3000, lp: 9000 }],
  pocket: [{ f: 200, d: 0.15, s: 0.6, w: 'sine', v: 0.2 }, { n: 1, d: 0.1, v: 0.06, hp: 200, lp: 800 }],
  cushion: [{ f: 120, d: 0.06, w: 'sine', v: 0.12 }],
  paddle: [{ f: 800, d: 0.04, w: 'square', v: 0.1 }],
  tablebounce: [{ f: 500, d: 0.03, w: 'square', v: 0.08 }],
  point: [{ f: 784, d: 0.1, duty: 0.25 }, { f: 988, d: 0.2, at: 0.1, duty: 0.25 }],
  lose: [{ f: 392, d: 0.15 }, { f: 330, d: 0.15, at: 0.15 }, { f: 262, d: 0.3, at: 0.3 }],
  talk: [{ f: 520, d: 0.025, duty: 0.25, v: 0.03 }],
  swap: [{ f: 440, d: 0.06, s: 2, duty: 0.25 }, { f: 880, d: 0.06, at: 0.06, s: 0.5, duty: 0.25 }],
  join: [{ f: 523, d: 0.1 }, { f: 659, d: 0.1, at: 0.1 }, { f: 784, d: 0.1, at: 0.2 }],
  leave: [{ f: 523, d: 0.1 }, { f: 392, d: 0.2, at: 0.1 }],
  secret: [{ f: 392, d: 0.1, duty: 0.125 }, { f: 494, d: 0.1, at: 0.1, duty: 0.125 }, { f: 587, d: 0.1, at: 0.2, duty: 0.125 }, { f: 784, d: 0.3, at: 0.3, duty: 0.125 }],
  smoke: [{ n: 1, d: 0.6, v: 0.05, hp: 300, lp: 2000 }],
  splash: [{ n: 1, d: 0.3, v: 0.2, hp: 400, lp: 3000 }],
  fall: [{ f: 600, d: 0.5, s: 0.25, w: 'triangle', v: 0.12 }],
  wind: [{ n: 1, d: 1.0, v: 0.05, hp: 200, lp: 900 }],
  stamp: [{ f: 90, d: 0.08, w: 'square', v: 0.18 }, { n: 1, d: 0.12, v: 0.12, hp: 80, lp: 500 }, { f: 140, d: 0.06, at: 0.08, w: 'sine', v: 0.08 }],
  zipwhiz: [{ n: 1, d: 0.8, v: 0.08, hp: 400, lp: 4000 }, { f: 620, d: 0.5, s: 1.8, w: 'sawtooth', v: 0.06 }],
  ladder: [{ f: 300, d: 0.03, w: 'square', v: 0.03 }],
  pause: [{ f: 880, d: 0.05 }, { f: 660, d: 0.05, at: 0.06 }],
  error: [{ f: 200, d: 0.15, w: 'square', v: 0.1 }, { f: 150, d: 0.2, at: 0.15, w: 'square', v: 0.1 }],
  laugh: [{ f: 700, d: 0.05 }, { f: 800, d: 0.05, at: 0.08 }, { f: 700, d: 0.05, at: 0.16 }, { f: 850, d: 0.06, at: 0.24 }],
};
// generated families
const NOTE_NAMES = ['C', 'Cs', 'D', 'Ds', 'E', 'F', 'Fs', 'G', 'Gs', 'A', 'As', 'B'];
for (let o = 4; o <= 6; o++) NOTE_NAMES.forEach((n, i) => { SFX['note' + n + o] = [{ f: 261.63 * Math.pow(2, (o - 4) + i / 12), d: 0.15, duty: 0.25, v: 0.08 }]; });
['critter', 'bee', 'frog', 'pigeon', 'puff', 'snail', 'thug', 'drone', 'bat', 'beetle', 'crow', 'snapper', 'rover', 'wisp', 'onion'].forEach((e) => {
  const r = rng(hashStr(e)); const f = 200 + r() * 900;
  SFX['cry_' + e] = [{ f, d: 0.12, s: 0.5 + r(), w: r() < 0.5 ? 'square' : 'triangle', v: 0.1 }];
  SFX['die_' + e] = [{ f: f * 1.2, d: 0.2, s: 0.3, w: 'square', v: 0.12 }, { n: 1, d: 0.12, v: 0.1, hp: 400, lp: 3000 }];
  SFX['hit_' + e] = [{ f: f * 0.8, d: 0.08, s: 0.6, w: 'square', v: 0.12 }];
});
['meadow', 'city', 'haze', 'night', 'cave', 'highland', 'ruin', 'valley'].forEach((w, i) => { SFX['step_' + w] = [{ n: 1, d: 0.03, v: 0.04, hp: 300 + i * 200, lp: 1500 + i * 500 }]; SFX['amb_' + w] = [{ f: 300 + i * 60, d: 0.4, w: 'sine', v: 0.03, s: 1.2 }]; });
for (let i = 0; i < 12; i++) SFX['ui' + i] = [{ f: 500 + i * 60, d: 0.04, duty: 0.25, v: 0.06 }];
['james', 'sarah', 'ruiz', 'lupe', 'dex', 'sal', 'nana', 'kit', 'conductor', 'ranger', 'maya', 'otto', 'narr'].forEach((n, i) => { SFX['voice_' + n] = [{ f: [300, 420, 220, 380, 180, 160, 460, 340, 240, 200, 400, 320, 260][i], d: 0.03, duty: 0.25, v: 0.035 }]; });
export const SFX_COUNT = Object.keys(SFX).length;
