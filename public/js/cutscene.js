// Cutscene player: staged characters on a themed backdrop, portraits, typewriter dialogue, emotes.
import { SCENES } from './story.js';
import { TILESETS, drawSolidTile, building, buildBackground, drawBackground } from './art.js';
import { HEROES, NPCS, portrait } from './chars.js';
import { mkCanvas } from './util.js';
import { drawText, wrapText, textWidth } from './font.js';
import { Audio } from './audio.js';
import { FX } from './fx.js';
import { icon } from './icons.js';

export class CutScene {
  constructor(app, id, opts = {}) {
    this.app = app; this.id = id; this.S = SCENES[id]; this.i = 0; this.chars = 0; this.t = 0; this.fx = new FX(); this.opts = opts;
    const S = this.S; this.bg = buildBackground(S.bg, app.VH); this.ts = TILESETS[S.ts] || TILESETS.meadow;
    this.age = opts.age || 0;
    this.actors = {};
    for (const k of ['milo', 'juno']) this.actors[k] = { x: (S.pos[k] ?? 8) * 16, face: k === 'milo' ? 1 : -1, anim: 'idle', emote: null, et: 0, tx: null };
    for (const [k, v] of Object.entries(S.npc || {})) this.actors[k] = { x: v * 16, face: -1, anim: 'idle', npc: true };
    this.titleT = S.title ? 2.2 : 0;
    this.ground = null; this.applyPanel();
  }
  get panel() { return this.S.lines[this.i]; }
  applyPanel() {
    const p = this.panel; if (!p) return; this.chars = 0;
    if (p.move) for (const [k, x] of Object.entries(p.move)) { const a = this.actors[k]; if (a) a.tx = x * 16; }
    for (const a of Object.values(this.actors)) if (!a.npc) a.anim = 'idle';
    if (p.anim) for (const [k, an] of Object.entries(p.anim)) if (this.actors[k]) this.actors[k].anim = an;
    if (p.emote) for (const [k, e] of Object.entries(p.emote)) if (this.actors[k]) { this.actors[k].emote = e; this.actors[k].et = 2.5; }
    // face each other while talking
    const m = this.actors.milo, j = this.actors.juno; if (m && j) { m.face = j.x >= m.x ? 1 : -1; j.face = m.x > j.x ? 1 : -1; }
    if (p.who !== 'narr' && this.actors[p.who] && this.actors[p.who].npc) { const a = this.actors[p.who]; a.face = (m.x + j.x) / 2 > a.x ? 1 : -1; }
    if (p.winner) { const w = this.app.progress.stats.billiardsWinner; if (w === 'milo') p.text = 'Okay, okay. You won. Beginner\'s luck. Every shot you called, you missed... except the ones that mattered.'; }
  }
  advance() {
    const p = this.panel; if (!p) return;
    if (this.chars < p.text.length) { this.chars = p.text.length; return; }
    this.i++; Audio.sfx('select');
    if (this.i >= this.S.lines.length) { this.finished = true; return; }
    this.applyPanel();
  }
  update(dt) {
    this.t += dt; this.titleT -= dt; this.fx.update(dt);
    const p = this.panel; if (!p) return;
    if (this.titleT <= 0) { const before = Math.floor(this.chars); this.chars = Math.min(p.text.length, this.chars + dt * 48); if (Math.floor(this.chars) !== before && Math.floor(this.chars) % 3 === 0) Audio.sfx('voice_' + (p.who || 'narr')); }
    for (const [k, a] of Object.entries(this.actors)) {
      if (a.tx !== null && a.tx !== undefined) { const d = a.tx - a.x; if (Math.abs(d) < 1) { a.x = a.tx; a.tx = null; a.walking = false; } else { a.x += Math.sign(d) * Math.min(Math.abs(d), 60 * dt); a.face = Math.sign(d); a.walking = true; } }
      a.et -= dt; if (a.et <= 0) a.emote = null;
      if (a.emote === 'smoke' && Math.random() < 0.08) this.fx.burst('smoke', a.x + a.face * 6, this.groundY - 14);
      if (a.emote === 'heart' && Math.random() < 0.04) this.fx.burst('hearts', a.x, this.groundY - 24);
      if (a.emote === 'note' && Math.random() < 0.03) this.fx.burst('notes', a.x + 4, this.groundY - 26);
    }
    if (this.S.bg === 'parknight' || this.S.bg === 'wild') if (Math.random() < 0.1) this.fx.add(Math.random() * this.app.VW, Math.random() * this.groundY, (Math.random() - 0.5) * 6, -4, 2.5, '#e8ff8a', 1, 0, 1);
    if (this.S.bg === 'storm' && Math.random() < 0.6) this.fx.add(Math.random() * (this.app.VW + 60), -4, -60, 260, 0.9, '#a8b8d8', 1);
    if (this.S.bg === 'valley' && Math.random() < 0.05) this.fx.add(this.app.VW + 4, Math.random() * this.groundY * 0.7, -25, 6, 12, Math.random() < 0.5 ? '#ffb0c8' : '#ffffff', 1);
  }
  draw(g) {
    const VW = this.app.VW, VH = this.app.VH; const camX = this.t * 4;
    drawBackground(g, this.bg, camX, 0, VW, VH, this.t);
    const gy = this.groundY = VH - 34;
    if (!this.ground || this.ground.width !== VW) {
      const [c, gg] = mkCanvas(VW, 48); const tsx = Math.ceil(VW / 16);
      for (let x = 0; x < tsx; x++) for (let y = 0; y < 3; y++) drawSolidTile(gg, this.ts, x * 16, y * 16, x, y, { u: y === 0, d: false, l: false, r: false }, y);
      this.ground = c;
    }
    // stage offset so the scene fits the screen width
    const ox = Math.round((VW - 22 * 16) / 2);
    if (this.S.set) { const b = building(this.S.set[0]); g.drawImage(b, ox + this.S.set[1] * 16 - b.width / 2, gy - b.height); }
    g.drawImage(this.ground, 0, gy);
    const age = this.age;
    for (const [k, a] of Object.entries(this.actors)) {
      let fr;
      if (a.npc) { const spr = this.app.npcSprites[k]; if (!spr) continue; const talking = this.panel && this.panel.who === k && this.chars < this.panel.text.length; const set = talking ? spr.talk : spr.idle; fr = set[Math.floor(this.t * (talking ? 8 : 2)) % set.length]; if (a.face > 0) fr = this.app.flipped(fr); }
      else {
        const set = this.app.heroSprites[k + (age ? '_old' : '')] || this.app.heroSprites[k];
        let an = a.walking ? 'run' : a.anim; const talking = this.panel && this.panel.who === k && this.chars < this.panel.text.length;
        if (an === 'idle' && talking) an = 'talk';
        const frames = set[an] || set.idle; fr = frames[Math.floor(this.t * (an === 'run' ? 10 : 3)) % frames.length][a.face < 0 ? 1 : 0];
      }
      const x = Math.round(ox + a.x - fr.width / 2), y = gy - fr.height + 1;
      g.globalAlpha = 0.25; g.fillStyle = '#1a1220'; g.fillRect(ox + a.x - 6, gy, 12, 1); g.globalAlpha = 1;
      g.drawImage(fr, x, y);
      if (a.emote && a.emote !== 'smoke') { const ex = ox + a.x, ey = y - 10 + Math.round(Math.sin(this.t * 6)); g.fillStyle = '#fff6e0'; g.fillRect(ex - 6, ey - 6, 13, 11); g.fillStyle = '#1a1220'; g.fillRect(ex - 1, ey + 5, 2, 2); const ic = { heart: ['heart', '#ff5a7a'], '!': null, '?': null, note: ['music', '#5a3a8a'] }[a.emote]; if (ic) g.drawImage(icon(ic[0], ic[1], '#fff', false), ex - 6, ey - 6, 12, 10); else drawText(g, a.emote, ex, ey - 4, '#e84a4a', { align: 'center' }); }
    }
    this.fx.draw(g, -ox * 0, 0);
    // dialogue box
    const p = this.panel; const safe = this.app.safe;
    if (this.titleT > 0) { g.globalAlpha = Math.min(1, this.titleT); g.fillStyle = '#140c1c'; g.fillRect(0, VH / 2 - 18, VW, 34); drawText(g, this.S.title, VW / 2, VH / 2 - 8, '#ffd75e', { align: 'center', scale: 2, shadow: '#5a3a2a' }); g.globalAlpha = 1; return; }
    if (!p) return;
    const bx = safe.l + 6, bw = VW - safe.l - safe.r - 12, bh = 46, by = Math.max(4, safe.t + 4);
    const shown = p.text.slice(0, Math.floor(this.chars));
    if (p.who === 'narr') {
      g.globalAlpha = 0.9; g.fillStyle = '#140c1c'; g.fillRect(bx, by, bw, bh); g.globalAlpha = 1; g.fillStyle = '#ffd75e'; g.fillRect(bx, by, bw, 1); g.fillRect(bx, by + bh - 1, bw, 1);
      const lines = wrapText(p.text, bw - 20); let y = by + Math.round((bh - lines.length * 10) / 2); let left = Math.floor(this.chars);
      for (const ln of lines) { const s = ln.slice(0, Math.max(0, left)); left -= ln.length + 1; drawText(g, s, VW / 2 - textWidth(ln) / 2, y, '#fff1c8'); y += 10; }
    } else {
      const who = p.who; const def = HEROES[who] || NPCS[who]; const name = def ? def.name : who;
      g.fillStyle = '#1a1220'; g.fillRect(bx - 1, by - 1, bw + 2, bh + 2); g.fillStyle = '#fff6e0'; g.fillRect(bx, by, bw, bh); g.fillStyle = '#e8d8c0'; g.fillRect(bx, by + bh - 3, bw, 3);
      const pk = who + (p.mood || 'smile') + (HEROES[who] && this.age ? 'old' : ''); let por = this.app.portraits[pk];
      if (!por && def) { const d = HEROES[who] && this.age ? this.app.oldDefs[who] : def; por = this.app.portraits[pk] = portrait(d, (this.chars < p.text.length) ? 'talk' : (p.mood || 'smile')); }
      if (por) { g.drawImage(por, bx + 4, by + 4, 38, 38); }
      const col = who === 'milo' ? '#22716d' : who === 'juno' ? '#b8482e' : '#5a3a8a';
      g.fillStyle = col; g.fillRect(bx + 46, by + 3, textWidth(name) + 6, 9); drawText(g, name, bx + 49, by + 4, '#fff6e0');
      const lines = wrapText(p.text, bw - 56); let y = by + 15; let left = Math.floor(this.chars);
      for (const ln of lines.slice(0, 3)) { const s = ln.slice(0, Math.max(0, left)); left -= ln.length + 1; drawText(g, s, bx + 48, y, '#3a2a40'); y += 9; }
    }
    if (this.chars >= p.text.length && Math.floor(this.t * 3) % 2) { g.fillStyle = p.who === 'narr' ? '#ffd75e' : '#3a2a40'; g.fillRect(bx + bw - 10, by + bh - 9, 5, 2); g.fillRect(bx + bw - 9, by + bh - 7, 3, 2); }
    drawText(g, (this.i + 1) + '/' + this.S.lines.length, VW - safe.r - 8, VH - safe.b - 22, '#fff6e0', { align: 'right', outline: '#1a1220' });
    drawText(g, 'SKIP >>', VW - safe.r - 8, VH - safe.b - 11, '#ffd75e', { align: 'right', outline: '#1a1220' });
  }
}
