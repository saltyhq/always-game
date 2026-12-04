// Cutscene player: staged characters on a themed backdrop, portraits, typewriter dialogue, emotes,
// props (cars, blankets, porches), special skies (stars), buzz/haze moods, lying poses and in-scene choices.
import { SCENES } from './story.js';
import { TILESETS, drawSolidTile, building, buildBackground, drawBackground } from './art.js';
import { HEROES, NPCS, portrait } from './chars.js';
import { mkCanvas } from './util.js';
import { drawText, wrapText, textWidth } from './font.js';
import { Audio } from './audio.js';
import { FX } from './fx.js';
import { icon } from './icons.js';
import { Net } from './net.js';
import { drawClub, drawFan, drawTable } from './brewhaha.js';

const S_SNOW = (S) => !!S.snow;
const R = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const fr = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };

export class CutScene {
  constructor(app, id, opts = {}) {
    this.app = app; this.id = id; this.S = SCENES[id]; this.i = 0; this.chars = 0; this.t = 0; this.fx = new FX(); this.opts = opts;
    const S = this.S; this.bg = S.sky === 'stars' || S.interior ? null : buildBackground(S.bg, app.VH); this.ts = TILESETS[S.ts] || TILESETS.meadow;
    this.lines = S.lines.map(l => ({ ...l }));
    this.age = opts.age || 0;
    this.actors = {};
    for (const k of ['james', 'sarah']) this.actors[k] = { x: (S.pos[k] ?? 8) * 16, face: k === 'james' ? 1 : -1, anim: 'idle', emote: null, et: 0, tx: null, dy: (S.dy && S.dy[k]) || 0 };
    for (const [k, v] of Object.entries(S.npc || {})) this.actors[k] = { x: v * 16, face: -1, anim: 'idle', npc: true, dy: (S.dy && S.dy[k]) || 0 };
    this.titleT = S.title ? 2.2 : 0;
    this.buzz = S.buzz || 0; this.haze = S.haze || 0; this.playing = S.play || null; this.flashT = 0; this.shoot = -1; this.choiceRects = [];
    this.ground = null; this.applyPanel();
  }
  get panel() { return this.lines[this.i]; }
  get pendingChoice() { const p = this.panel; return !!(p && p.choice && p.chosen === undefined); }
  canPick() { const p = this.panel; if (!p || !p.choice) return false; if (this.app.mode !== 'online') return true; return this.app.chars.indexOf(p.choice.by) === (Net.isHost ? 0 : 1); }
  applyPanel() {
    const p = this.panel; if (!p) return; this.chars = 0;
    if (p.move) for (const [k, x] of Object.entries(p.move)) { const a = this.actors[k]; if (a) a.tx = x * 16; }
    for (const a of Object.values(this.actors)) if (!a.npc && !a.keep) a.anim = 'idle';
    if (p.anim) for (const [k, an] of Object.entries(p.anim)) if (this.actors[k]) { this.actors[k].anim = an; this.actors[k].keep = an === 'lie' || an === 'sit'; if (an === 'idle') this.actors[k].keep = false; }
    if (p.dy) for (const [k, v] of Object.entries(p.dy)) if (this.actors[k]) this.actors[k].dy = v;
    if (p.emote) for (const [k, e] of Object.entries(p.emote)) if (this.actors[k]) { this.actors[k].emote = e; this.actors[k].et = e === 'smoke' ? 4 : 2.5; }
    if (p.buzz !== undefined) this.buzz = p.buzz;
    if (p.haze !== undefined) this.haze = p.haze;
    if (p.shoot) this.shoot = 0;
    if (p.kiss) { Audio.sfx('sparkle'); }
    if (p.artifact && this.app.gotArtifact) this.app.gotArtifact(p.artifact, true);
    if (p.flash) this.flashT = 0.5;
    if (p.play !== undefined) this.playing = p.play;
    // face each other while talking (lying actors keep their pose)
    const m = this.actors.james, j = this.actors.sarah;
    if (m && j) { if (m.anim !== 'lie') m.face = j.x >= m.x ? 1 : -1; if (j.anim !== 'lie') j.face = m.x > j.x ? 1 : -1; }
    if (p.face) for (const [k, f] of Object.entries(p.face)) if (this.actors[k]) this.actors[k].face = f;
    if (p.who !== 'narr' && this.actors[p.who] && this.actors[p.who].npc) { const a = this.actors[p.who]; a.face = (m.x + j.x) / 2 > a.x ? 1 : -1; }
    if (p.winner) { const w = this.app.progress.stats.billiardsWinner; if (w === 'james') p.text = 'Okay, okay. You won. Every shot you called, you missed... except the ones that mattered.'; }
  }
  choose(k) {
    const p = this.panel; if (!p || !p.choice || p.chosen !== undefined) return;
    const o = p.choice.opts[k] || p.choice.opts[0]; p.chosen = k; p.text = o[1]; if (o[2]) p.mood = o[2]; this.chars = 0;
    const st = this.app.progress.stats; (st.answers || (st.answers = {}))[p.choice.id] = k;
    if (o[3]) this.lines.splice(this.i + 1, 0, { ...o[3] });
    Audio.sfx('select');
    if (p.who && this.actors[p.who]) { this.actors[p.who].emote = o[4] || null; this.actors[p.who].et = o[4] ? 2.5 : 0; }
  }
  hitChoice(x, y) { for (const r of this.choiceRects) if (x >= r.x && x <= r.x + r.w && y >= r.y - 2 && y <= r.y + r.h + 2) return r.k; return -1; }
  advance() {
    const p = this.panel; if (!p) return;
    if (this.pendingChoice) return;
    if (this.chars < p.text.length) { this.chars = p.text.length; return; }
    this.i++; Audio.sfx('select');
    if (this.i >= this.lines.length) { this.finished = true; return; }
    this.applyPanel();
  }
  update(dt) {
    this.t += dt; this.titleT -= dt; this.fx.update(dt);
    const p = this.panel; if (!p) return;
    const txt = this.pendingChoice ? '' : p.text;
    if (this.titleT <= 0) { const before = Math.floor(this.chars); this.chars = Math.min(txt.length || p.text.length, this.chars + dt * 48); if (Math.floor(this.chars) !== before && Math.floor(this.chars) % 3 === 0) Audio.sfx('voice_' + (p.who || 'narr')); }
    const gy = this.groundY || (this.app.VH - 34), ox = Math.round((this.app.VW - 22 * 16) / 2);
    for (const [k, a] of Object.entries(this.actors)) {
      if (a.tx !== null && a.tx !== undefined) { const d = a.tx - a.x; if (Math.abs(d) < 1) { a.x = a.tx; a.tx = null; a.walking = false; } else { a.x += Math.sign(d) * Math.min(Math.abs(d), 60 * dt); a.face = Math.sign(d); a.walking = true; } }
      a.et -= dt; if (a.et <= 0) a.emote = null;
      const hx = ox + a.x, hy = gy - 14 - (a.dy || 0);
      if (a.emote === 'smoke' && Math.random() < 0.08) this.fx.burst('smoke', hx + a.face * 6, hy);
      if (a.emote === 'heart' && Math.random() < 0.04) this.fx.burst('hearts', hx, hy - 10);
      if (a.emote === 'note' && Math.random() < 0.03) this.fx.burst('notes', hx + 4, hy - 12);
    }
    if (p.kiss) { const m = this.actors.james, j = this.actors.sarah; const cx = ox + (m.x + j.x) / 2; if (Math.random() < 0.12) this.fx.burst('hearts', cx, gy - 14); if (Math.random() < 0.3) this.fx.add(cx + (Math.random() - 0.5) * 70, gy - 10 - Math.random() * 60, 0, -6, 1.6, Math.random() < 0.5 ? '#fff1a8' : '#ffb0d0', 1, 0, 1); }
    if (this.haze && Math.random() < 0.05 * this.haze) this.fx.burst('haze', Math.random() * this.app.VW, gy - 20 - Math.random() * 40);
    const bgk = this.S.bg;
    if (bgk === 'parknight' || bgk === 'wild' || this.S.sky === 'stars') if (Math.random() < 0.08) this.fx.add(Math.random() * this.app.VW, gy - Math.random() * 70, (Math.random() - 0.5) * 6, -4, 2.5, '#e8ff8a', 1, 0, 1);
    if (bgk === 'storm' && Math.random() < 0.6) this.fx.add(Math.random() * (this.app.VW + 60), -4, -60, 260, 0.9, '#a8b8d8', 1);
    if (bgk === 'valley' && Math.random() < 0.05) this.fx.add(this.app.VW + 4, Math.random() * gy * 0.7, -25, 6, 12, Math.random() < 0.5 ? '#ffb0c8' : '#ffffff', 1);
    if (S_SNOW(this.S) && Math.random() < 0.5) this.fx.add(Math.random() * (this.app.VW + 40), -4, -8 + Math.random() * 6, 18 + Math.random() * 14, 8, '#ffffff', Math.random() < 0.3 ? 2 : 1);
    if (this.S.cold) for (const k of ['james', 'sarah']) { const a = this.actors[k]; if (a && Math.random() < 0.025) this.fx.add(ox + a.x + a.face * 7, gy - 18 - (a.dy || 0), a.face * 10, -6, 0.9, '#e8f0ff', 2); }
    if (this.playing && this.actors[this.playing] && Math.random() < 0.06) { const a = this.actors[this.playing]; this.fx.burst('notes', ox + a.x + 6, gy - 26); }
    this.flashT = Math.max(0, (this.flashT || 0) - dt);
    if (this.shoot >= 0) { this.shoot += dt; if (this.shoot > 1.6) this.shoot = this.S.sky === 'stars' ? -4 : -1; }
    else if (this.S.sky === 'stars' && this.shoot < -1) { this.shoot += dt * 0.25; if (this.shoot > -1) this.shoot = 0; }
  }
  // ---------- special backdrops ----------
  drawStars(g, VW, gy) {
    const gr = g.createLinearGradient(0, 0, 0, gy); gr.addColorStop(0, '#07061a'); gr.addColorStop(0.6, '#161246'); gr.addColorStop(1, '#3a2a6a'); g.fillStyle = gr; g.fillRect(0, 0, VW, gy + 2);
    const r = R(7);
    // milky way band
    for (let i = 0; i < 420; i++) { const u = r(), x = u * VW, y = gy * 0.15 + u * gy * 0.45 + (r() - 0.5) * 34; g.globalAlpha = 0.18 + r() * 0.25; fr(g, r() < 0.3 ? '#c8b0ff' : '#ffffff', x, y, 1, 1); }
    g.globalAlpha = 0.07; for (let i = 0; i < 12; i++) { const x = i / 11 * VW; g.fillStyle = '#b8a0ff'; g.beginPath(); g.ellipse(x, gy * 0.18 + i / 11 * gy * 0.45, 40, 12, -0.35, 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = 1;
    for (let i = 0; i < 140; i++) { const x = r() * VW, y = r() * (gy - 8), ph = r() * 6.28, big = r() < 0.12; const tw = 0.45 + 0.55 * Math.abs(Math.sin(this.t * (1 + r() * 2) + ph)); g.globalAlpha = tw; fr(g, big ? '#fff6c8' : '#ffffff', x, y, 1, 1); if (big && tw > 0.7) { fr(g, '#fff6c8', x - 1, y, 3, 1); fr(g, '#fff6c8', x, y - 1, 1, 3); } }
    g.globalAlpha = 1;
    // moon
    fr(g, '#fff1c8', VW - 62, 60, 10, 12); fr(g, '#fff1c8', VW - 63, 62, 12, 8); fr(g, '#e8d8a8', VW - 59, 63, 3, 2); fr(g, '#e8d8a8', VW - 56, 67, 2, 2); g.globalAlpha = 0.12; g.fillStyle = '#fff1c8'; g.beginPath(); g.arc(VW - 57, 66, 14, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
    if (this.shoot >= 0 && this.shoot < 1.6) { const k = this.shoot / 1.2, x = VW * 0.2 + k * VW * 0.45, y = 14 + k * 40; for (let s = 0; s < 14; s++) { g.globalAlpha = Math.max(0, (1 - s / 14) * (1 - Math.max(0, k - 0.85) * 6)); fr(g, '#fffbe0', x - s * 3, y - s * 1.3, 2, 1); } g.globalAlpha = 1; }
    // distant tree line
    for (let x = 0; x < VW; x += 6) { const h = 8 + Math.round(Math.abs(Math.sin(x * 0.13)) * 9 + Math.abs(Math.sin(x * 0.051)) * 6); fr(g, '#0e0c24', x, gy - h, 6, h); }
  }
  drawInterior(g, VW, VH, gy) {
    // Shooters: wood-panel pool hall with neon sign, bar and hanging lamp
    fr(g, '#2a1a1e', 0, 0, VW, gy); for (let x = 0; x < VW; x += 12) { fr(g, '#33201f', x, 0, 1, gy); }
    fr(g, '#4a2c22', 0, gy - 34, VW, 34); fr(g, '#6a3e2a', 0, gy - 35, VW, 2); for (let x = 4; x < VW; x += 24) fr(g, '#3a2219', x, gy - 30, 18, 26);
    const ox = Math.round((VW - 22 * 16) / 2);
    // neon sign
    const fl = Math.sin(this.t * 17) > 0.96 ? 0.4 : 1, nx = ox + 6 * 16, ny = 56;
    g.globalAlpha = 0.18 * fl; g.fillStyle = '#ff4aa0'; g.beginPath(); g.ellipse(nx, ny + 6, 52, 18, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
    fr(g, '#1a0e14', nx - 40, ny - 3, 80, 18); drawText(g, 'SHOOTERS', nx, ny + 2, fl > 0.5 ? '#ff7ac0' : '#7a3a5a', { align: 'center', outline: '#5a1a3a' });
    fr(g, '#7affd0', nx - 38, ny + 13, 76, 1);
    // bar counter + shelves
    const bx = ox + 15 * 16; fr(g, '#3a2018', bx - 6, gy - 66, 120, 2);
    const bot = ['#5ad0a0', '#ffb05a', '#e85a4a', '#9ad0ff', '#ffd75e'];
    for (let i = 0; i < 14; i++) { const x = bx - 2 + i * 8; fr(g, bot[i % 5], x, gy - 76, 3, 10); fr(g, bot[i % 5], x + 1, gy - 79, 1, 3); }
    fr(g, '#5a3020', bx - 10, gy - 22, 130, 22); fr(g, '#8a5232', bx - 12, gy - 24, 134, 3); fr(g, '#2a1610', bx - 10, gy - 2, 130, 2);
    for (const sx of [bx + 4, bx + 40, bx + 76]) { fr(g, '#c84a3a', sx - 5, gy - 14, 12, 3); fr(g, '#3a3a44', sx, gy - 11, 2, 11); }
    // drinks on the bar
    for (const dx of [bx + 22, bx + 30]) { fr(g, '#ffb03a', dx, gy - 31, 5, 7); fr(g, '#fff6e0', dx, gy - 33, 5, 2); fr(g, '#d08a2a', dx + 5, gy - 29, 1, 3); }
    // pool table with hanging lamp
    const tx = ox + 2 * 16; fr(g, '#2a2a34', tx + 30, 0, 1, 40); fr(g, '#3a7a5a', tx + 14, 40, 34, 6); fr(g, '#ffe8a0', tx + 18, 46, 26, 1);
    g.globalAlpha = 0.1; g.fillStyle = '#ffe8a0'; g.beginPath(); g.moveTo(tx + 18, 46); g.lineTo(tx + 44, 46); g.lineTo(tx + 70, gy - 10); g.lineTo(tx - 8, gy - 10); g.fill(); g.globalAlpha = 1;
    fr(g, '#5a3020', tx - 4, gy - 22, 70, 6); fr(g, '#2a8a4a', tx - 2, gy - 23, 66, 3); fr(g, '#3a2018', tx, gy - 16, 4, 16); fr(g, '#3a2018', tx + 58, gy - 16, 4, 16);
    for (const [bxx, c] of [[8, '#ffd75e'], [14, '#e84a4a'], [22, '#3a5ad0'], [40, '#fff6e0'], [48, '#1a1a1a']]) fr(g, c, tx + bxx, gy - 25, 3, 2);
    // floor
    fr(g, '#5a3a28', 0, gy, VW, VH - gy); for (let x = 0; x < VW; x += 16) fr(g, '#4a2e20', x, gy, 1, VH - gy); fr(g, '#7a5236', 0, gy, VW, 1);
  }
  drawProp(g, pr, x, gy) {
    if (pr.from !== undefined && this.i < pr.from) return;
    if (pr.until !== undefined && this.i >= pr.until) return;
    const k = pr.k;
    if (k === 'car') { // hatchback, rear (trunk) on the left
      const c = pr.c || '#c8604a', cd = '#8a3a2c', w = 60;
      fr(g, c, x, gy - 16, w, 11); fr(g, c, x + 12, gy - 26, 30, 10); fr(g, cd, x, gy - 6, w, 2); fr(g, '#ffe8a0', x + w - 3, gy - 14, 3, 3); fr(g, '#e84a4a', x, gy - 14, 2, 3);
      fr(g, pr.night ? '#3a4a7a' : '#a8d0e8', x + 15, gy - 24, 11, 7); fr(g, pr.night ? '#3a4a7a' : '#a8d0e8', x + 28, gy - 24, 11, 7);
      for (const wx of [x + 8, x + 42]) { fr(g, '#1a1a22', wx, gy - 8, 11, 8); fr(g, '#8a8a9a', wx + 4, gy - 5, 3, 3); }
      if (pr.open && (pr.openFrom === undefined || this.i >= pr.openFrom)) { fr(g, cd, x - 2, gy - 36, 4, 20); fr(g, c, x - 1, gy - 36, 14, 4); fr(g, '#2a1a22', x + 1, gy - 16, 10, 6); if (!pr.blanketOut || this.i < pr.blanketOut) { fr(g, '#c84a5a', x + 2, gy - 15, 8, 4); fr(g, '#ffd75e', x + 4, gy - 15, 1, 4); } }
      return;
    }
    if (k === 'lamp') { fr(g, '#3a3a4a', x, gy - 54, 2, 54); fr(g, '#3a3a4a', x - 3, gy - 56, 8, 3); fr(g, pr.on ? '#ffe8a0' : '#6a6a7a', x - 2, gy - 53, 6, 2); if (pr.on) { g.globalAlpha = 0.12 + Math.sin(this.t * 2) * 0.02; g.fillStyle = '#ffe8a0'; g.beginPath(); g.moveTo(x - 2, gy - 52); g.lineTo(x + 4, gy - 52); g.lineTo(x + 22, gy); g.lineTo(x - 20, gy); g.fill(); g.globalAlpha = 1; } return; }
    if (k === 'pathsign') { fr(g, '#6a4a32', x, gy - 26, 3, 26); fr(g, '#3a7a4a', x - 33, gy - 35, 70, 13); fr(g, '#fff6e0', x - 32, gy - 34, 68, 1); drawText(g, 'WALKING PATH', x + 2, gy - 31, '#fff6e0', { align: 'center' }); return; }
    if (k === 'blanket') { const w = pr.w || 64; fr(g, '#c84a5a', x - w / 2, gy - 2, w, 3); for (let i = 0; i < w; i += 8) fr(g, '#ffd75e', x - w / 2 + i, gy - 2, 2, 3); fr(g, '#8a2a3a', x - w / 2, gy + 1, w, 1); return; }
    if (k === 'stripes') { for (let i = 0; i < (pr.n || 6); i++) fr(g, '#e8e0c8', x + i * 40, gy + 3, 2, 10); return; }
    if (k === 'stall') { const cols = pr.c || ['#e85a4a', '#fff6e0']; fr(g, '#6a4228', x - 28, gy - 30, 3, 30); fr(g, '#6a4228', x + 25, gy - 30, 3, 30); for (let i = 0; i < 8; i++) fr(g, cols[i % 2], x - 30 + i * 8, gy - 38, 8, 9); fr(g, '#8a5a36', x - 30, gy - 14, 60, 4); fr(g, '#5a3a22', x - 28, gy - 10, 56, 10);
      const goods = pr.goods || ['#fff6e0', '#fff6e0', '#e8d0a0', '#ffd75e']; goods.forEach((c, i) => { fr(g, c, x - 24 + i * 12, gy - 18, 8, 4); fr(g, '#ffffff', x - 23 + i * 12, gy - 19, 6, 1); }); if (pr.sign) drawText(g, pr.sign, x, gy - 48, '#fff6e0', { align: 'center', outline: '#3a2018' }); return; }
    if (k === 'camera') { fr(g, '#3a2a1a', x - 6, gy - 22, 1, 22); fr(g, '#3a2a1a', x + 5, gy - 22, 1, 22); fr(g, '#3a2a1a', x, gy - 22, 1, 22); fr(g, '#5a3a22', x - 8, gy - 34, 16, 12); fr(g, '#2a1a12', x + 8, gy - 32, 6, 8); fr(g, '#1a1a1a', x + 13, gy - 31, 3, 6); fr(g, '#c8a040', x - 6, gy - 33, 3, 2); if (this.flashT > 0) { g.globalAlpha = Math.min(1, this.flashT * 3); fr(g, '#ffffff', x - 4, gy - 42, 8, 6); g.globalAlpha = 1; } return; }
    if (k === 'steps') { for (let i = 0; i < 4; i++) fr(g, i % 2 ? '#a89a8a' : '#b8aa9a', x - 50 + i * 6, gy - 16 + i * 4, 100 - i * 12 + 24, 4); fr(g, '#6a8ab0', x - 120, gy - 2, 70, 3); return; }
    if (k === 'stove') { fr(g, '#2a2a30', x - 10, gy - 24, 20, 24); fr(g, '#3a3a44', x - 9, gy - 23, 18, 2); fr(g, '#2a2a30', x - 2, gy - 70, 4, 46); const lit = this.S.fire ?? 1; if (lit) { fr(g, '#ff8a3a', x - 6, gy - 16, 12, 8); fr(g, '#ffd75e', x - 3, gy - 14, 6, 5); if (Math.random() < 0.3) this.fx.add(x + (Math.random() - 0.5) * 8, gy - 16, 0, -12, 0.6, '#ffb05a', 1); g.globalAlpha = 0.12; g.fillStyle = '#ffb05a'; g.beginPath(); g.arc(x, gy - 12, 40, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; } else fr(g, '#4a3a3a', x - 6, gy - 16, 12, 8); return; }
    if (k === 'woodpile') { for (let r2 = 0; r2 < 3; r2++) for (let i = 0; i < 4 - r2; i++) { fr(g, '#8a5a36', x - 14 + i * 8 + r2 * 4, gy - 7 - r2 * 6, 7, 6); fr(g, '#d8b088', x - 12 + i * 8 + r2 * 4, gy - 5 - r2 * 6, 3, 2); } return; }
    if (k === 'bed') { fr(g, '#5a3a22', x - 30, gy - 12, 60, 12); fr(g, '#5a3a22', x - 30, gy - 22, 4, 22); fr(g, '#e8e0d0', x - 26, gy - 16, 12, 4); fr(g, pr.c || '#c84a5a', x - 14, gy - 16, 42, 5); for (let i = 0; i < 42; i += 6) fr(g, '#ffd75e', x - 14 + i, gy - 16, 2, 5); return; }
    if (k === 'porch') { // house front with a lit porch and steps
      fr(g, '#5a4a6a', x - 70, gy - 88, 140, 88); for (let y = gy - 86; y < gy; y += 5) fr(g, '#4a3c5a', x - 70, y, 140, 1);
      for (let i = 0; i < 18; i++) fr(g, '#3a2a3a', x - 76 + i * 2, gy - 88 - i, 152 - i * 4, 1);
      fr(g, '#ffd27a', x - 56, gy - 66, 22, 18); fr(g, '#5a3a3a', x - 46, gy - 66, 2, 18); fr(g, '#5a3a3a', x - 56, gy - 58, 22, 1);
      fr(g, '#2a1e2a', x + 18, gy - 52, 18, 40); fr(g, '#4a2e2a', x + 20, gy - 50, 14, 38); fr(g, '#ffd75e', x + 31, gy - 32, 1, 2);
      fr(g, '#ffe8a0', x + 40, gy - 50, 4, 4); g.globalAlpha = 0.16; g.fillStyle = '#ffe8a0'; g.beginPath(); g.arc(x + 42, gy - 48, 16, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
      fr(g, '#8a7a7a', x + 4, gy - 12, 46, 4); fr(g, '#9a8a8a', x, gy - 8, 54, 4); fr(g, '#aa9a9a', x - 4, gy - 4, 62, 4); fr(g, '#6a5a5a', x - 4, gy - 1, 62, 1);
      fr(g, '#3a5a3a', x - 64, gy - 10, 14, 10); fr(g, '#4a7a4a', x - 62, gy - 12, 10, 3); return;
    }
  }
  draw(g) {
    const VW = this.app.VW, VH = this.app.VH; const camX = this.t * 4, S = this.S;
    const gy = this.groundY = VH - 34;
    const b = this.buzz, wx = b ? Math.round(Math.sin(this.t * 1.6) * 2 * b) : 0, wy = b ? Math.round(Math.sin(this.t * 2.3) * b) : 0;
    g.save(); if (b) g.translate(wx, wy);
    if (S.sky === 'stars') this.drawStars(g, VW, gy);
    else if (S.interior === 'brewhaha') { const ox0 = Math.round((VW - 22 * 16) / 2); drawClub(g, VW, VH, this.t, { floorY: gy, stageX: ox0 + 6 * 16, stageW: 120, neonX: ox0 + 15 * 16, neonY: 68, boardX: ox0 + 19 * 16 }); }
    else if (S.interior === 'cabin') this.drawCabin(g, VW, VH, gy);
    else if (S.interior) this.drawInterior(g, VW, VH, gy);
    else drawBackground(g, this.bg, camX, 0, VW, VH, this.t);
    if (!S.interior && (!this.ground || this.ground.width !== VW)) {
      const [c, gg] = mkCanvas(VW, 48); const tsx = Math.ceil(VW / 16);
      if (S.lot) { fr(gg, '#4a4654', 0, 0, VW, 48); fr(gg, '#6a6474', 0, 0, VW, 2); for (let i = 0; i < 160; i++) fr(gg, Math.random() < 0.5 ? '#3e3a48' : '#56525e', Math.random() * VW, 2 + Math.random() * 46, 1, 1); }
      else for (let x = 0; x < tsx; x++) for (let y = 0; y < 3; y++) drawSolidTile(gg, this.ts, x * 16, y * 16, x, y, { u: y === 0, d: false, l: false, r: false }, y);
      this.ground = c;
    }
    // stage offset so the scene fits the screen width
    const ox = Math.round((VW - 22 * 16) / 2);
    if (S.set) { const bb = building(S.set[0]); g.drawImage(bb, ox + S.set[1] * 16 - bb.width / 2, gy - bb.height); }
    if (!S.interior) g.drawImage(this.ground, 0, gy);
    for (const pr of S.props || []) this.drawProp(g, pr, ox + pr.x * 16, gy);
    if (S.sky === 'stars') { g.globalAlpha = 0.25; g.fillStyle = '#0a0820'; g.fillRect(0, gy, VW, VH - gy); g.globalAlpha = 1; }
    const p0 = this.panel;
    if (p0 && p0.kiss) { const m = this.actors.james, j = this.actors.sarah; const cx = ox + (m.x + j.x) / 2, cy = gy - 8; const rr = 46 + Math.sin(this.t * 2) * 4; const grd = g.createRadialGradient(cx, cy, 2, cx, cy, rr); grd.addColorStop(0, 'rgba(255,190,220,0.55)'); grd.addColorStop(1, 'rgba(255,190,220,0)'); g.fillStyle = grd; g.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); }
    const age = this.age;
    for (const [k, a] of Object.entries(this.actors)) {
      let frm;
      if (a.npc) { const spr = this.app.npcSprites[k]; if (!spr) continue; const talking = this.panel && this.panel.who === k && this.chars < this.panel.text.length; const set = talking ? spr.talk : spr.idle; frm = set[Math.floor(this.t * (talking ? 8 : 2)) % set.length]; if (a.face > 0) frm = this.app.flipped(frm); }
      else {
        const set = this.app.heroSprites[k + (age ? '_old' : '')] || this.app.heroSprites[k];
        let an = a.walking ? 'run' : a.anim; const talking = this.panel && this.panel.who === k && this.chars < this.panel.text.length;
        if (an === 'lie') { const f2 = (set.idle || set.sit)[0][a.face > 0 ? 1 : 0]; g.save(); g.translate(Math.round(ox + a.x), gy - Math.round(f2.width / 2) + 1); g.rotate(a.face > 0 ? Math.PI / 2 : -Math.PI / 2); g.drawImage(f2, -Math.round(f2.width / 2), -Math.round(f2.height / 2)); g.restore(); this.drawEmote(g, a, ox + a.x + a.face * 8, gy - 22); continue; }
        if (an === 'idle' && talking) an = 'talk';
        const frames = set[an] || set.idle; frm = frames[Math.floor(this.t * (an === 'run' ? 10 : 3)) % frames.length][a.face < 0 ? 1 : 0];
      }
      const shv = a.anim === 'shiver' ? (Math.floor(this.t * 20) % 2 ? 1 : -1) : 0;
      const x = Math.round(ox + a.x - frm.width / 2) + shv, y = gy - frm.height + 1 - (a.dy || 0);
      g.globalAlpha = 0.25; g.fillStyle = '#1a1220'; g.fillRect(ox + a.x - 6, gy - (a.dy || 0), 12, 1); g.globalAlpha = 1;
      g.drawImage(frm, x, y);
      if (a.emote === 'smoke') { fr(g, '#6a4a8a', ox + a.x + a.face * 7 - 1, y + 16, 4, 2); fr(g, '#ff8a3a', ox + a.x + a.face * 7, y + 15, 2, 1); }
      if (a.npc && NPCS[k] && NPCS[k].inst) this.drawInst(g, NPCS[k].inst, Math.round(ox + a.x), y, a.face, this.playing === k);
      if (a.anim === 'shiver' && Math.random() < 0.02) this.fx.add(ox + a.x + 6, y + 4, 4, -4, 0.6, '#c8e0ff', 1);
      this.drawEmote(g, a, ox + a.x, y - 10);
    }
    if (S.interior === 'brewhaha') { for (let i = 0; i < 7; i++) { const x = ox + 1 * 16 + i * 46; drawFan(g, x, VH - 4, i, this.t, this.panel && this.panel.laugh ? 'laugh' : 'idle'); if (i < 6) drawTable(g, x + 23, VH - 8); } }
    this.fx.draw(g, 0, 0);
    if (this.haze) { g.globalAlpha = 0.12 * this.haze; g.fillStyle = '#b08aff'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 0.08 * this.haze; for (let i = 0; i < 5; i++) { const hx = ((i * 97 + this.t * (6 + i * 2)) % (VW + 120)) - 60; g.fillStyle = '#e8d8ff'; g.beginPath(); g.ellipse(hx, gy - 30 - i * 12, 60, 14, 0, 0, Math.PI * 2); g.fill(); } g.globalAlpha = 1; }
    if (S.cold) { g.globalAlpha = 0.08; g.fillStyle = '#c8e0ff'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
    if (this.flashT > 0) { g.globalAlpha = Math.min(1, this.flashT * 2); g.fillStyle = '#fff8e8'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
    if (S.postcard) this.drawPostcard(g, VW, VH, S.postcard);
    if (b) { g.globalAlpha = 0.06 * b; g.fillStyle = '#ff9a7a'; g.fillRect(-4, -4, VW + 8, VH + 8); g.globalAlpha = 1; }
    g.restore();
    // dialogue box
    const p = this.panel; const safe = this.app.safe;
    if (this.titleT > 0) { g.globalAlpha = Math.min(1, this.titleT); g.fillStyle = '#140c1c'; g.fillRect(0, VH / 2 - 18, VW, 34); drawText(g, S.title, VW / 2, VH / 2 - 8, '#ffd75e', { align: 'center', scale: 2, shadow: '#5a3a2a' }); g.globalAlpha = 1; return; }
    if (!p) return;
    const bx = safe.l + 6, bw = VW - safe.l - safe.r - 12, bh = 46, by = Math.max(4, safe.t + 4);
    const pending = this.pendingChoice, text = pending ? (p.choice.q || '...') : p.text;
    if (p.who === 'narr') {
      g.globalAlpha = 0.9; g.fillStyle = '#140c1c'; g.fillRect(bx, by, bw, bh); g.globalAlpha = 1; g.fillStyle = '#ffd75e'; g.fillRect(bx, by, bw, 1); g.fillRect(bx, by + bh - 1, bw, 1);
      const lines = wrapText(text, bw - 20); let y = by + Math.round((bh - lines.length * 10) / 2); let left = pending ? 1e9 : Math.floor(this.chars);
      for (const ln of lines) { const s = ln.slice(0, Math.max(0, left)); left -= ln.length + 1; drawText(g, s, VW / 2 - textWidth(ln) / 2, y, '#fff1c8'); y += 10; }
    } else {
      const who = p.who; const def = HEROES[who] || NPCS[who]; const name = def ? def.name : who;
      g.fillStyle = '#1a1220'; g.fillRect(bx - 1, by - 1, bw + 2, bh + 2); g.fillStyle = '#fff6e0'; g.fillRect(bx, by, bw, bh); g.fillStyle = '#e8d8c0'; g.fillRect(bx, by + bh - 3, bw, 3);
      const pk = who + (p.mood || 'smile') + (HEROES[who] && this.age ? 'old' : ''); let por = this.app.portraits[pk];
      if (!por && def) { const d = HEROES[who] && this.age ? this.app.oldDefs[who] : def; por = this.app.portraits[pk] = portrait(d, (this.chars < p.text.length) ? 'talk' : (p.mood || 'smile')); }
      if (por) { g.drawImage(por, bx + 4, by + 4, 38, 38); }
      const col = who === 'james' ? '#22716d' : who === 'sarah' ? '#7a4a2a' : '#5a3a8a';
      g.fillStyle = col; g.fillRect(bx + 46, by + 3, textWidth(name) + 6, 9); drawText(g, name, bx + 49, by + 4, '#fff6e0');
      const lines = wrapText(text, bw - 56); let y = by + 15; let left = pending ? 1e9 : Math.floor(this.chars);
      for (const ln of lines.slice(0, 3)) { const s = ln.slice(0, Math.max(0, left)); left -= ln.length + 1; drawText(g, s, bx + 48, y, '#3a2a40'); y += 9; }
    }
    this.choiceRects = [];
    if (pending) {
      const opts = p.choice.opts, mine = this.canPick(); const bdef = HEROES[p.choice.by]; const bname = bdef ? bdef.name : p.choice.by;
      const w = Math.max(150, ...opts.map(o => textWidth(o[0]) + 22)); const x0 = Math.round(VW / 2 - w / 2); let y = by + bh + 8;
      drawText(g, mine ? (this.app.mode === 'online' ? 'YOUR CALL, ' + bname.toUpperCase() + ':' : bname.toUpperCase() + ' SAYS:') : bname.toUpperCase() + ' IS DECIDING...', VW / 2, y, '#ffd75e', { align: 'center', outline: '#1a1220' }); y += 12;
      opts.forEach((o, k) => {
        const pulse = mine && Math.floor(this.t * 2) % 2 === 0 && k === 0;
        fr(g, '#1a1220', x0 - 1, y - 1, w + 2, 16); fr(g, mine ? '#fff6e0' : '#c8bcb0', x0, y, w, 14); fr(g, mine ? (pulse ? '#ffd75e' : '#e8b33a') : '#8a7a70', x0, y, 12, 14);
        drawText(g, String(k + 1), x0 + 6, y + 4, '#1a1220', { align: 'center' }); drawText(g, o[0], x0 + 17, y + 4, '#3a2a40');
        this.choiceRects.push({ x: x0, y, w, h: 14, k }); y += 18;
      });
      return;
    }
    if (this.chars >= p.text.length && Math.floor(this.t * 3) % 2) { g.fillStyle = p.who === 'narr' ? '#ffd75e' : '#3a2a40'; g.fillRect(bx + bw - 10, by + bh - 9, 5, 2); g.fillRect(bx + bw - 9, by + bh - 7, 3, 2); }
    drawText(g, (this.i + 1) + '/' + this.lines.length, VW - safe.r - 8, VH - safe.b - 22, '#fff6e0', { align: 'right', outline: '#1a1220' });
    drawText(g, 'SKIP >>', VW - safe.r - 8, VH - safe.b - 11, '#ffd75e', { align: 'right', outline: '#1a1220' });
  }
  drawInst(g, inst, x, y, face, playing) {
    const wob = playing ? Math.round(Math.sin(this.t * 10) * 2) : 0, f = face;
    if (inst === 'trombone') { fr(g, '#ffd75e', x + f * 4, y + 9, f * 14 + (f > 0 ? 0 : 0), 1); fr(g, '#ffd75e', x + f * (12 + wob), y + 11, f * 8, 1); fr(g, '#e8b33a', x + f * 18 - (f < 0 ? 4 : 0), y + 7, 4, 6); }
    else if (inst === 'violin') { fr(g, '#a85a2a', x + f * 2 - 3, y + 11, 7, 4); fr(g, '#5a2a12', x + f * 5, y + 10, f * 6, 1); fr(g, '#e8e0d0', x - f * 2 - 6 + wob, y + 8, 14, 1); }
    else if (inst === 'guitar') { fr(g, '#6a3a1a', x - 5, y + 14, 10, 7); fr(g, '#1a0e0a', x - 1, y + 16, 3, 3); fr(g, '#4a2a12', x + f * 4, y + 12, f * 10, 2); }
  }
  drawCabin(g, VW, VH, gy) {
    fr(g, '#5a3a24', 0, 0, VW, gy); for (let y = 0; y < gy; y += 9) { fr(g, '#4a2e1c', 0, y, VW, 2); fr(g, '#6e4a2e', 0, y + 2, VW, 1); }
    const ox = Math.round((VW - 22 * 16) / 2), wx = ox + 15 * 16;
    fr(g, '#2a1a10', wx - 22, 34, 44, 34); fr(g, '#0e1030', wx - 20, 36, 40, 30); for (let i = 0; i < 14; i++) fr(g, '#ffffff', wx - 18 + (i * 17) % 36, 38 + (i * 11) % 26, 1, 1); fr(g, '#2a1a10', wx - 1, 36, 2, 30); fr(g, '#2a1a10', wx - 20, 50, 40, 2);
    fr(g, '#c8e0ff', wx - 20, 36, 40, 2); fr(g, '#e8f0ff', wx - 20, 62, 40, 4);
    fr(g, '#4a2e1c', 0, gy, VW, VH - gy); for (let x = 0; x < VW; x += 18) fr(g, '#3a2414', x, gy, 1, VH - gy); fr(g, '#6e4a2e', 0, gy, VW, 1);
    drawText(g, 'NO HEAT. NO FRILLS.', ox + 4 * 16, 40, '#e8d0a0', { align: 'center', outline: '#2a1a10' }); drawText(g, 'ENJOY!  - HANK', ox + 4 * 16, 50, '#e8d0a0', { align: 'center', outline: '#2a1a10' });
  }
  drawPostcard(g, VW, VH, title) {
    g.fillStyle = '#fff6e0'; g.fillRect(0, 0, VW, 6); g.fillRect(0, VH - 6, VW, 6); g.fillRect(0, 0, 6, VH); g.fillRect(VW - 6, 0, 6, VH);
    g.fillStyle = '#e8d8b8'; g.fillRect(6, 6, VW - 12, 1); g.fillRect(6, VH - 7, VW - 12, 1);
    const sx = VW - 40, sy = 54; fr(g, '#fff6e0', sx - 2, sy - 2, 28, 32); fr(g, title.startsWith('V') ? '#3a7a4a' : '#7a3a8a', sx, sy, 24, 28); drawText(g, title.startsWith('V') ? 'VT' : 'LA', sx + 12, sy + 6, '#fff6e0', { align: 'center' }); drawText(g, '29c', sx + 12, sy + 17, '#ffd75e', { align: 'center' });
    drawText(g, 'GREETINGS FROM', VW / 2, 58, '#fff6e0', { align: 'center', outline: '#3a2018' });
    drawText(g, title, VW / 2, 68, '#ffd75e', { align: 'center', outline: '#3a2018', scale: 2 });
  }
  drawEmote(g, a, ex, ey) {
    if (!a.emote || a.emote === 'smoke') return;
    ey = Math.round(ey + Math.sin(this.t * 6)); ex = Math.round(ex);
    const ic = { heart: ['heart', '#ff5a7a'], note: ['music', '#5a3a8a'] }[a.emote];
    const isText = !ic && a.emote !== 'drink' && a.emote !== 'star'; const w = isText ? Math.max(13, textWidth(a.emote) + 6) : 13;
    g.fillStyle = '#fff6e0'; g.fillRect(ex - Math.floor(w / 2), ey - 6, w, 11); g.fillStyle = '#1a1220'; g.fillRect(ex - 1, ey + 5, 2, 2);
    if (ic) g.drawImage(icon(ic[0], ic[1], '#fff', false), ex - 6, ey - 6, 12, 10);
    else if (a.emote === 'drink') { fr(g, '#ffb03a', ex - 3, ey - 3, 5, 6); fr(g, '#ffffff', ex - 3, ey - 5, 5, 2); fr(g, '#c8862a', ex + 2, ey - 2, 2, 3); }
    else if (a.emote === 'star') { fr(g, '#ffd75e', ex - 1, ey - 5, 2, 9); fr(g, '#ffd75e', ex - 4, ey - 2, 8, 2); }
    else drawText(g, a.emote, ex, ey - 4, '#e84a4a', { align: 'center' });
  }
}
