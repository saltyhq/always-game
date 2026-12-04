// Menu scenes: title, lobby, join keypad, world map (hub), journal, results, credits, pause.
import { drawText, textWidth, wrapText } from './font.js';
import { icon } from './icons.js';
import { Audio } from './audio.js';
import { Input } from './input.js';
import { Net } from './net.js';
import { buildBackground, drawBackground, TILESETS, drawSolidTile } from './art.js';
import { CHAPTERS, LEVELS, BOSSES, SECRETS, CHALLENGES, ACTS, artifactInfo, ALL_ARTIFACT_IDS } from './campaign.js';
import { mkCanvas, clamp } from './util.js';
import { MINI_NAMES } from './minis.js';

// ---- plank buttons ----
export class Buttons {
  constructor() { this.list = []; this.sel = 0; }
  begin() { this.prev = this.list; this.list = []; }
  add(id, x, y, w, h, label, opts = {}) { const b = { id, x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), label, ...opts }; this.list.push(b); return b; }
  handle(taps) {
    const en = this.list.filter(b => !b.disabled);
    if (Input.keyPressed('ArrowDown', 'ArrowRight', 'KeyS', 'KeyD')) { this.sel = (this.sel + 1) % Math.max(1, en.length); Audio.sfx('select'); }
    if (Input.keyPressed('ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA')) { this.sel = (this.sel - 1 + en.length) % Math.max(1, en.length); Audio.sfx('select'); }
    if (Input.keyPressed('Enter', 'Space', 'KeyZ') && en[this.sel]) { Audio.sfx('confirm'); return en[this.sel].id; }
    for (const t of taps) for (const b of en) if (t.x >= b.x - 3 && t.x <= b.x + b.w + 3 && t.y >= b.y - 3 && t.y <= b.y + b.h + 3) { Audio.sfx('confirm'); this.sel = en.indexOf(b); return b.id; }
    return null;
  }
  draw(g, t) {
    const en = this.list.filter(b => !b.disabled);
    for (const b of this.list) {
      const sel = en[this.sel] === b && !Input.anyTouch; const pressed = [...Input.pointers.values()].some(p => p.role === 'ui' && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
      const y = b.y + (pressed ? 1 : 0); const base = b.disabled ? '#5a5060' : (b.color || '#c08a52'), dark = b.disabled ? '#3a3040' : '#6a4024', light = b.disabled ? '#6a6070' : '#f0c890';
      g.fillStyle = '#1a1220'; g.fillRect(b.x - 1, y - 1, b.w + 2, b.h + 3);
      g.fillStyle = dark; g.fillRect(b.x, y + 1, b.w, b.h);
      g.fillStyle = base; g.fillRect(b.x, y, b.w, b.h - 2); g.fillStyle = light; g.fillRect(b.x + 1, y, b.w - 2, 1);
      if (!b.small) { g.fillStyle = dark; g.fillRect(b.x + 3, y + 3, 1, 1); g.fillRect(b.x + b.w - 4, y + 3, 1, 1); g.fillRect(b.x + 3, y + b.h - 5, 1, 1); g.fillRect(b.x + b.w - 4, y + b.h - 5, 1, 1); }
      if (sel) { g.fillStyle = '#ffd75e'; g.fillRect(b.x - 3, y + b.h / 2 - 2, 2, 4); g.fillRect(b.x + b.w + 1, y + b.h / 2 - 2, 2, 4); }
      let tx = b.x + b.w / 2; const ty = y + Math.round((b.h - 2) / 2) - 3;
      if (b.icon) { const iw = 12 + 3 + textWidth(b.label); const ix = Math.round(b.x + b.w / 2 - iw / 2); g.drawImage(icon(b.icon, b.iconColor || '#fff6e0', '#3a2a40'), ix - 1, ty - 3); drawText(g, b.label, ix + 15, ty, b.disabled ? '#8a8090' : '#3a2018'); }
      else drawText(g, b.label, tx, ty, b.disabled ? '#8a8090' : '#3a2018', { align: 'center' });
    }
  }
}
function panel(g, x, y, w, h, col = '#2a1e3a') { g.fillStyle = '#1a1220'; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = col; g.fillRect(x, y, w, h); g.fillStyle = '#4a3a66'; g.fillRect(x, y, w, 1); }
export function drawLogo(g, cx, y, t, scale = 4) {
  const s = 'ALWAYS'; const w = textWidth(s, scale);
  const x = Math.round(cx - w / 2);
  drawText(g, s, x + scale, y + scale, '#3a1e2e', { scale });
  drawText(g, s, x, y, '#ff8a7a', { scale, outline: '#1a1220' });
  g.save(); g.beginPath(); g.rect(x - 4, y, w + 8, Math.round(3 * scale)); g.clip(); drawText(g, s, x, y, '#ffd0a8', { scale }); g.restore();
  g.save(); g.beginPath(); g.rect(x - 4, y + 5 * scale, w + 8, 2 * scale); g.clip(); drawText(g, s, x, y, '#e85a6a', { scale }); g.restore();
  // little heart on top
  const hx = x + w + 2, hy = y - 6 + Math.round(Math.sin(t * 3) * 2); g.drawImage(icon('heart', '#ff5a7a'), hx, hy);
}

export class TitleScene {
  constructor(app) { this.app = app; this.t = 0; this.bg = buildBackground('park', app.VH); this.btn = new Buttons(); this.ts = TILESETS.meadow; this.started = false; }
  update(dt) {
    this.t += dt; const taps = Input.consumeTaps(); const a = this.app;
    if (!this.started) { if (taps.length || Input.keyPressed('Enter', 'Space', 'KeyZ')) { this.started = true; Audio.unlock(); Audio.play('title'); Audio.sfx('confirm'); } return; }
    const id = this.btn.handle(taps);
    if (id === 'online') a.hostOnline();
    if (id === 'join') a.goto({ s: 'join' });
    if (id === 'solo') { a.mode = 'solo'; a.chars = ['james', 'sarah']; a.loadProgress(); a.goto({ s: 'map' }); }
    if (id === 'local') { a.mode = 'local'; a.chars = ['james', 'sarah']; a.loadProgress(); a.goto({ s: 'map' }); }
  }
  draw(g) {
    const a = this.app, VW = a.VW, VH = a.VH;
    drawBackground(g, this.bg, this.t * 14, 0, VW, VH, this.t);
    const gy = VH - 30; if (!this.ground || this.ground.width !== VW) { const [c, gg] = mkCanvas(VW, 32); for (let x = 0; x < VW / 16 + 1; x++) for (let y = 0; y < 2; y++) drawSolidTile(gg, this.ts, x * 16, y * 16, x, y, { u: y === 0 }, y); this.ground = c; }
    const off = Math.floor(this.t * 14) % 16; g.drawImage(this.ground, -off, gy); g.drawImage(this.ground, VW - off - 1, gy, 16, 32, VW - off - 1, gy, 16, 32);
    // the two friends walking side by side
    const m = a.heroSprites.james.run, j = a.heroSprites.sarah.run; const fi = Math.floor(this.t * 10) % 4;
    const hx = Math.round(VW * 0.5);
    g.drawImage(m[fi][0], hx - 22, gy - m[fi][0].height + 1); g.drawImage(j[(fi + 2) % 4][0], hx + 2, gy - j[0][0].height + 1);
    if (Math.floor(this.t * 2) % 6 === 0) { g.drawImage(icon('heart', '#ff5a7a'), hx - 6, gy - 34 + Math.round(Math.sin(this.t * 4) * 2)); }
    drawLogo(g, VW / 2, 18, this.t, VH > 170 ? 5 : 4);
    drawText(g, 'a two-player journey through a whole life', VW / 2, 58, '#5a3a5a', { align: 'center' });
    if (!this.started) { if (Math.floor(this.t * 2) % 2) drawText(g, 'TAP TO START', VW / 2, VH * 0.55, '#fff6e0', { align: 'center', outline: '#1a1220' }); }
    else {
      this.btn.begin(); const bw = 112, bh = 18, cx = VW / 2; const y0 = 72;
      this.btn.add('online', cx - bw - 4, y0, bw, bh, 'PLAY ONLINE', { icon: 'people', color: '#ffb05a' });
      this.btn.add('join', cx + 4, y0, bw, bh, 'JOIN WITH CODE', { icon: 'link' });
      this.btn.add('solo', cx - bw / 2, y0 + 24, bw, bh, 'PRACTICE ALONE', { icon: 'phone' });
      this.btn.draw(g, this.t);
      if (a.isIOS && !a.standalone) drawText(g, 'Tip: Share > Add to Home Screen for full screen', VW / 2, VH - 12, '#fff6e0', { align: 'center', outline: '#1a1220' });
    }
    drawText(g, 'v1.0', VW - a.safe.r - 4, 4, '#5a3a5a', { align: 'right' });
  }
}

export class LobbyScene {
  constructor(app) { this.app = app; this.t = 0; this.btn = new Buttons(); this.bg = buildBackground('dusk', app.VH); this.copied = 0; }
  update(dt) {
    this.t += dt; this.copied -= dt; const a = this.app; const taps = Input.consumeTaps();
    // tap a character to swap
    for (const t of taps) if (this.charBoxes) for (const cb of this.charBoxes) if (t.x > cb.x && t.x < cb.x + cb.w && t.y > cb.y && t.y < cb.y + cb.h) { a.swapChars(); Audio.sfx('swap'); }
    const id = this.btn.handle(taps);
    if (id === 'invite') { a.invite(); this.copied = 2.5; }
    if (id === 'swap') { a.swapChars(); Audio.sfx('swap'); }
    if (id === 'start') { a.goto({ s: 'map' }); }
    if (id === 'back') { Net.leave(); a.mode = null; a.goto({ s: 'title' }); }
  }
  draw(g) {
    const a = this.app, VW = a.VW, VH = a.VH, s = a.safe;
    drawBackground(g, this.bg, this.t * 6, 0, VW, VH, this.t);
    g.globalAlpha = 0.5; g.fillStyle = '#140c1c'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1;
    const host = Net.isHost;
    drawText(g, host ? 'YOUR ROOM' : 'JOINED ROOM', VW / 2, s.t + 6, '#c8b8d0', { align: 'center' });
    const code = Net.code || '....'; drawText(g, code, VW / 2, s.t + 16, '#ffd75e', { align: 'center', scale: 3, outline: '#1a1220' });
    const st = Net.status === 'room' ? (Net.peer ? (host ? 'Your friend is here!' : 'Connected to host') : (host ? 'Waiting for your friend to join...' : 'Waiting for host...')) : Net.status === 'error' ? (Net.error || 'Error') : 'Connecting...';
    drawText(g, st, VW / 2, s.t + 42, Net.peer ? '#7affb0' : '#fff6e0', { align: 'center' });
    // two character pedestals
    this.charBoxes = [];
    const slots = [0, 1]; const cx = VW / 2;
    slots.forEach(i => {
      const x = cx + (i === 0 ? -70 : 30), y = s.t + 64; const ch = a.chars[i]; const set = a.heroSprites[ch]; const present = i === 0 ? true : Net.peer;
      panel(g, x, y, 40, 50, '#2a1e3a'); const fr = set[present ? 'idle' : 'sad'][Math.floor(this.t * 3) % set[present ? 'idle' : 'sad'].length][0];
      g.globalAlpha = present ? 1 : 0.35; g.drawImage(fr, x + 20 - fr.width / 2, y + 40 - fr.height); g.globalAlpha = 1;
      drawText(g, ch === 'james' ? 'JAMES' : 'SARAH', x + 20, y + 42, ch === 'james' ? '#5cc9b8' : '#ffd76a', { align: 'center' });
      const me = (host ? 0 : 1) === i; drawText(g, me ? 'YOU' : (present ? 'FRIEND' : 'EMPTY'), x + 20, y - 8, me ? '#ffd75e' : '#c8b8d0', { align: 'center' });
      if (me || host) this.charBoxes.push({ x, y, w: 40, h: 50 });
    });
    this.btn.begin(); const by = VH - s.b - 26;
    if (host) {
      this.btn.add('invite', VW / 2 - 140, by, 90, 20, this.copied > 0 && !a.sharedNative ? 'LINK COPIED!' : 'INVITE', { icon: 'share', color: '#7ad0a0' });
      this.btn.add('swap', VW / 2 - 45, by, 90, 20, 'SWAP HEROES', { icon: 'swap' });
      this.btn.add('start', VW / 2 + 50, by, 90, 20, Net.peer ? 'START!' : 'PLAY ALONE', { icon: 'play', color: Net.peer ? '#ffb05a' : '#c08a52' });
    } else drawText(g, 'The host picks where to go next.', VW / 2, by + 6, '#c8b8d0', { align: 'center' });
    this.btn.add('back', s.l + 6, s.t + 4, 40, 14, 'BACK', { small: true });
    this.btn.draw(g, this.t);
    if (host && !Net.peer) drawText(g, 'Tap INVITE and send the link in Messages', VW / 2, by - 12, '#fff6e0', { align: 'center' });
  }
}

export class JoinScene {
  constructor(app) { this.app = app; this.t = 0; this.code = ''; this.btn = new Buttons(); this.bg = buildBackground('dusk', app.VH); }
  update(dt) {
    this.t += dt; const taps = Input.consumeTaps(); const id = this.btn.handle(taps);
    for (const k of Input.pressedKeys) { if (/^Key[A-Z]$/.test(k) && this.code.length < 4) this.code += k[3]; if (k === 'Backspace') this.code = this.code.slice(0, -1); }
    if (id && id.startsWith('L_') && this.code.length < 4) this.code += id[2];
    if (id === 'del') this.code = this.code.slice(0, -1);
    if (id === 'back') this.app.goto({ s: 'title' });
    if ((id === 'go' || Input.keyPressed('Enter')) && this.code.length === 4) this.app.joinOnline(this.code);
  }
  draw(g) {
    const a = this.app, VW = a.VW, VH = a.VH, s = a.safe;
    drawBackground(g, this.bg, this.t * 6, 0, VW, VH, this.t); g.globalAlpha = 0.55; g.fillStyle = '#140c1c'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1;
    drawText(g, 'ENTER YOUR FRIEND\'S ROOM CODE', VW / 2, s.t + 6, '#fff6e0', { align: 'center' });
    for (let i = 0; i < 4; i++) { const x = VW / 2 - 46 + i * 24; panel(g, x, s.t + 18, 20, 24, '#3b2c52'); if (this.code[i]) drawText(g, this.code[i], x + 10, s.t + 23, '#ffd75e', { align: 'center', scale: 2 }); else if (i === this.code.length && Math.floor(this.t * 2) % 2) g.fillRect(x + 6, s.t + 36, 8, 2); }
    this.btn.begin(); const L = 'ABCDEFGHJKMNPQRSTUVWXYZ'; const cols = 12, bw = Math.min(26, Math.floor((VW - s.l - s.r - 20) / cols) - 3), bh = 20;
    const x0 = VW / 2 - (cols * (bw + 3)) / 2;
    [...L].forEach((ch, i) => this.btn.add('L_' + ch, x0 + (i % cols) * (bw + 3), s.t + 52 + Math.floor(i / cols) * (bh + 4), bw, bh, ch, { small: true }));
    this.btn.add('del', x0 + 11 * (bw + 3), s.t + 52 + (bh + 4), bw, bh, '<', { small: true, color: '#d07a6a' });
    this.btn.add('go', VW / 2 + 4, VH - s.b - 26, 90, 20, 'JOIN', { icon: 'play', color: '#ffb05a', disabled: this.code.length !== 4 });
    this.btn.add('back', VW / 2 - 94, VH - s.b - 26, 90, 20, 'BACK', { icon: 'back' });
    this.btn.draw(g, this.t);
    if (Net.status === 'error') drawText(g, Net.error || '', VW / 2, VH - s.b - 38, '#ff8a8a', { align: 'center' });
  }
}

// ---- World map / hub ----
const NODE_POS = [[0.08, 0.62], [0.2, 0.36], [0.33, 0.66], [0.46, 0.38], [0.59, 0.66], [0.71, 0.38], [0.83, 0.64], [0.94, 0.36]];
export class MapScene {
  constructor(app, opts = {}) { this.app = app; this.t = 0; this.btn = new Buttons(); this.sel = opts.ci ?? app.progress.cur.ci ?? 0; this.tab = 'steps'; this.bg = buildBackground('dawnroad', app.VH); this.scroll = 0; }
  update(dt) {
    this.t += dt; const a = this.app; const taps = Input.consumeTaps(); const host = a.mode !== 'online' || Net.isHost;
    for (const t of taps) { for (let i = 0; i < CHAPTERS.length; i++) { const [nx, ny] = this.nodeXY(i); if (Math.hypot(t.x - nx, t.y - ny) < 14 && a.chapterUnlocked(i)) { this.sel = i; this.tab = 'steps'; Audio.sfx('select'); if (a.mode === 'online' && host) Net.send({ t: 'mapsel', ci: i }); } } }
    const id = this.btn.handle(taps);
    if (!id) return;
    if (id === 'journal') a.goto({ s: 'journal' }, true);
    if (id === 'extras') this.tab = this.tab === 'extras' ? 'steps' : 'extras';
    if (id === 'title') { if (a.mode === 'online') Net.leave(); a.mode = null; a.goto({ s: 'title' }); }
    if (!host) return;
    if (id === 'sup') this.scroll -= 3; if (id === 'sdn') this.scroll += 3;
    if (id.startsWith('step_')) { const si = +id.slice(5); a.startStep(this.sel, si); }
    if (id.startsWith('ch_')) a.goto({ s: 'challenge', id: id.slice(3) });
    if (id.startsWith('se_')) a.goto({ s: 'secret', id: id.slice(3) });
  }
  nodeXY(i) { const a = this.app; const mw = a.VW * 0.55; return [Math.round(a.safe.l + 10 + NODE_POS[i][0] * mw), Math.round(28 + NODE_POS[i][1] * (a.VH - 50))]; }
  draw(g) {
    const a = this.app, VW = a.VW, VH = a.VH, s = a.safe; const host = a.mode !== 'online' || Net.isHost;
    drawBackground(g, this.bg, 0, 0, VW, VH, this.t);
    const mw = VW * 0.55 + 20; panel(g, s.l + 4, 20, mw - 4, VH - 28, '#e8d8a8');
    g.fillStyle = '#d8c490'; for (let i = 0; i < 40; i++) g.fillRect(s.l + 8 + (i * 47) % (mw - 12), 24 + (i * 31) % (VH - 36), 2, 1);
    // path
    for (let i = 0; i < CHAPTERS.length - 1; i++) { const [x1, y1] = this.nodeXY(i), [x2, y2] = this.nodeXY(i + 1); const n = 16; for (let k = 0; k <= n; k++) { const x = x1 + (x2 - x1) * k / n, y = y1 + (y2 - y1) * k / n + Math.sin(k / n * Math.PI) * 6; g.fillStyle = a.chapterUnlocked(i + 1) ? '#a8603a' : '#b8a888'; g.fillRect(Math.round(x), Math.round(y), 2, 2); } }
    // landmarks
    const marks = ['police', 'cloud', 'music', 'tree', 'badge', 'mountain', 'train', 'tree'];
    for (let i = 0; i < CHAPTERS.length; i++) {
      const [x, y] = this.nodeXY(i); const un = a.chapterUnlocked(i), done = a.chapterDone(i); const C = CHAPTERS[i];
      g.fillStyle = '#1a1220'; g.fillRect(x - 9, y - 9, 18, 18); g.fillStyle = un ? C.color : '#8a8090'; g.fillRect(x - 8, y - 8, 16, 16); g.fillStyle = '#ffffff'; g.globalAlpha = 0.3; g.fillRect(x - 8, y - 8, 16, 3); g.globalAlpha = 1;
      drawText(g, String(i + 1), x, y - 3, '#1a1220', { align: 'center' });
      if (!un) g.drawImage(icon('lock', '#5a5060'), x - 6, y + 9); if (done) g.drawImage(icon('star', '#ffd75e'), x + 4, y - 14);
      if (i === this.sel) { const b = Math.round(Math.sin(this.t * 5) * 2); g.drawImage(a.faces[a.chars[0]], x - 14, y - 26 + b); g.drawImage(a.faces[a.chars[1]], x + 2, y - 26 + b); }
    }
    drawText(g, 'THE ROAD', s.l + 10, 24, '#6a4024');
    g.drawImage(icon('gem', '#5aa8ff', '#c8ecff'), s.l + 58, 21); drawText(g, a.progress.gems + '', s.l + 73, 24, '#2a5aa0');
    // right panel
    const px = s.l + mw + 6, pw = VW - px - s.r - 4; panel(g, px, 20, pw, VH - 28);
    const C = CHAPTERS[this.sel]; this.btn.begin();
    if (this.tab === 'steps') {
      drawText(g, ACTS[C.act], px + 4, 24, '#8a7ab8'); drawText(g, 'CH ' + C.id + ': ' + C.title.toUpperCase(), px + 4, 33, C.color); drawText(g, C.age, px + pw - 4, 24, '#c8b8d0', { align: 'right' });
      const steps = C.steps; const rows = Math.min(steps.length, Math.floor((VH - 76) / 15));
      if (this.scrollSel !== this.sel) { this.scrollSel = this.sel; this.scroll = 0; }
      const base = a.progress.cur.ci === this.sel ? a.progress.cur.si - 2 : 0; const maxS = Math.max(0, steps.length - rows);
      this.scroll = clamp(this.scroll, -clamp(base, 0, maxS), maxS - clamp(base, 0, maxS)); const startIdx = clamp(base, 0, maxS) + this.scroll;
      if (maxS > 0) { this.btn.add('sup', px + pw - 50, 31, 22, 10, '^', { small: true, disabled: startIdx <= 0 }); this.btn.add('sdn', px + pw - 26, 31, 22, 10, 'v', { small: true, disabled: startIdx >= maxS }); }
      for (let k = 0; k < rows; k++) {
        const si = startIdx + k; const [type, id] = steps[si]; const un = a.stepUnlocked(this.sel, si), done = a.progress.done[this.sel + '-' + si];
        const label = type === 'cut' ? 'Story' : type === 'mini' ? (MINI_NAMES[id] || id) : type === 'boss' ? BOSSES[id].name : id + ' ' + LEVELS[id].name;
        const ic = type === 'cut' ? 'chat' : type === 'mini' ? (id === 'billiards' ? 'cue' : 'paddleui') : type === 'boss' ? 'skull' : 'flag';
        this.btn.add('step_' + si, px + 4, 44 + k * 15, pw - 8, 13, (done ? '* ' : '') + label, { small: true, icon: ic, disabled: !un || !host, color: done ? '#9ac07a' : undefined });
      }
    } else {
      drawText(g, 'EXTRAS', px + 4, 24, '#ffd75e'); let k = 0;
      for (const [id, c] of Object.entries(CHALLENGES)) { const un = a.chapterDone(c.chapter - 1); if (k < 12) this.btn.add('ch_' + id, px + 4, 34 + k * 13, pw - 8, 11, 'Challenge: ' + c.name, { small: true, icon: 'trophy', disabled: !un || !host, color: a.progress.extras[id] ? '#9ac07a' : undefined }); k++; }
      for (const [id, sr] of Object.entries(SECRETS)) { const found = a.progress.secrets[id]; if (found && k < 12) { this.btn.add('se_' + id, px + 4, 34 + k * 13, pw - 8, 11, 'Secret: ' + sr.name, { small: true, icon: 'key', disabled: !host, color: a.progress.extras[id] ? '#9ac07a' : '#c8a0e0' }); k++; } }
      const nf = Object.keys(SECRETS).length - Object.keys(a.progress.secrets).length; drawText(g, nf + ' secret rooms still hidden', px + 4, VH - 44, '#c8b8d0');
    }
    this.btn.add('journal', px + 4, VH - 26, (pw - 12) / 3, 16, 'BOOK', { small: true, icon: 'journal' });
    this.btn.add('extras', px + 6 + (pw - 12) / 3, VH - 26, (pw - 12) / 3, 16, this.tab === 'extras' ? 'ROAD' : 'EXTRA', { small: true, icon: this.tab === 'extras' ? 'flag' : 'trophy' });
    this.btn.add('title', px + 8 + 2 * (pw - 12) / 3, VH - 26, (pw - 12) / 3, 16, 'QUIT', { small: true, icon: 'home' });
    this.btn.draw(g, this.t);
    if (!host) drawText(g, 'Your friend is picking the next stop...', s.l + mw / 2, VH - 16, '#6a4024', { align: 'center' });
    if (a.mode === 'online') drawText(g, 'ROOM ' + (Net.code || ''), VW - s.r - 4, 8, '#fff6e0', { align: 'right', outline: '#1a1220' });
  }
}

export class JournalScene {
  constructor(app) { this.app = app; this.t = 0; this.btn = new Buttons(); this.sel = null; this.page = 0; }
  update(dt) {
    this.t += dt; const taps = Input.consumeTaps(); const id = this.btn.handle(taps);
    if (id === 'back') { if (this.sel) this.sel = null; else this.app.back(); }
    if (id === 'next') this.page = (this.page + 1) % 2; if (id === 'prev') this.page = (this.page + 1) % 2;
    if (id && id.startsWith('a_')) { const aid = id.slice(2); if (this.app.progress.artifacts.includes(aid)) this.sel = aid; else Audio.sfx('error'); }
  }
  draw(g) {
    const a = this.app, VW = a.VW, VH = a.VH, s = a.safe;
    g.fillStyle = '#3a2418'; g.fillRect(0, 0, VW, VH); panel(g, s.l + 6, 6, VW - s.l - s.r - 12, VH - 12, '#f0e2c0');
    g.fillStyle = '#d8c8a0'; g.fillRect(VW / 2, 8, 1, VH - 16);
    const got = a.progress.artifacts; drawText(g, 'ARTIFACTS & LORE  ' + got.length + '/' + ALL_ARTIFACT_IDS.length, s.l + 12, 10, '#6a4024');
    this.btn.begin();
    const ids = ALL_ARTIFACT_IDS; const per = Math.ceil(ids.length / 2); const cur = ids.slice(this.page * per, this.page * per + per);
    const cols = 8, cell = Math.min(20, Math.floor((VW / 2 - s.l - 20) / cols));
    cur.forEach((aid, i) => { const info = artifactInfo(aid); const x = s.l + 12 + (i % cols) * cell, y = 22 + Math.floor(i / cols) * (cell + 2); const have = got.includes(aid);
      this.btn.list.push({ id: 'a_' + aid, x, y, w: cell - 2, h: cell - 2, label: '', small: true, hidden: true });
      g.fillStyle = info.key ? '#e8c87a' : '#e0d0a8'; g.fillRect(x, y, cell - 2, cell - 2); if (have) g.drawImage(icon(info.shape, info.c1, info.c2), x + (cell - 16) / 2, y + (cell - 16) / 2); else drawText(g, '?', x + cell / 2 - 1, y + cell / 2 - 4, '#a89878', { align: 'center' }); if (this.sel === aid) { g.strokeStyle = '#e84a4a'; g.strokeRect(x + 0.5, y + 0.5, cell - 3, cell - 3); } });
    const rx = VW / 2 + 8, rw = VW / 2 - s.r - 22;
    if (this.sel) { const info = artifactInfo(this.sel); g.drawImage(icon(info.shape, info.c1, info.c2), rx, 14, 24, 24); drawText(g, info.name, rx + 28, 16, '#6a4024'); if (info.key) drawText(g, 'KEY STORY ARTIFACT', rx + 28, 26, '#b8482e'); wrapText(info.lore, rw).forEach((ln, i) => drawText(g, ln, rx, 44 + i * 9, '#3a2a20')); }
    else wrapText('Every artifact holds a memory. Find them in levels, secret rooms and challenges. Tap one you have found to read its story.', rw).forEach((ln, i) => drawText(g, ln, rx, 20 + i * 9, '#6a5a40'));
    const real = this.btn.list.filter(b => !b.hidden); this.btn.list = this.btn.list;
    this.btn.add('back', s.l + 12, VH - 26, 60, 16, 'BACK', { small: true, icon: 'back' });
    this.btn.add('next', s.l + 78, VH - 26, 60, 16, 'PAGE ' + (this.page + 1) + '/2', { small: true });
    for (const b of this.btn.list) if (b.hidden) b._h = true;
    const vis = this.btn.list.filter(b => !b._h); const tmp = this.btn.list; this.btn.list = vis; this.btn.draw(g, this.t); this.btn.list = tmp;
  }
}

export class ResultsScene {
  constructor(app, d) { this.app = app; this.d = d; this.t = 0; this.btn = new Buttons(); }
  update(dt) { this.t += dt; const taps = Input.consumeTaps(); const id = this.btn.handle(taps); const host = this.app.mode !== 'online' || Net.isHost; if (id === 'next' && host) this.app.afterResults(this.d); if (id === 'map' && host) this.app.goto({ s: 'map' }); }
  draw(g) {
    const a = this.app, VW = a.VW, VH = a.VH, s = a.safe, d = this.d.sum || {}; const host = a.mode !== 'online' || Net.isHost;
    g.fillStyle = '#1e1430'; g.fillRect(0, 0, VW, VH); for (let i = 0; i < 30; i++) { g.fillStyle = '#2e2048'; g.fillRect((i * 53 + this.t * 10) % VW, (i * 37) % VH, 2, 2); }
    drawText(g, d.boss ? 'BOSS DEFEATED!' : 'STAGE CLEAR!', VW / 2, s.t + 10, '#ffd75e', { align: 'center', scale: 2, outline: '#1a1220' });
    drawText(g, this.d.title || '', VW / 2, s.t + 30, '#fff6e0', { align: 'center' });
    const lines = [];
    if (d.gotGems !== undefined) lines.push(['gem', 'Gems ' + d.gotGems + ' / ' + d.gemsTotal]);
    if (d.time) lines.push(['clockui', 'Time ' + Math.floor(d.time / 60) + ':' + String(Math.floor(d.time % 60)).padStart(2, '0')]);
    if (d.revives !== undefined) lines.push(['heart', 'Revives ' + d.revives]);
    if (d.artifact) lines.push(['star', 'Artifact: ' + artifactInfo(d.artifact).name]);
    if (d.key) lines.push(['crown', 'Key artifact: ' + artifactInfo(d.key).name]);
    lines.forEach(([ic, tx], i) => { if (this.t > 0.3 + i * 0.25) { g.drawImage(icon(ic, ic === 'gem' ? '#5aa8ff' : '#ffd75e', '#ffffff'), VW / 2 - 70, s.t + 46 + i * 14); drawText(g, tx, VW / 2 - 54, s.t + 49 + i * 14, '#fff6e0'); } });
    const m = a.heroSprites[a.chars[0]].cheer, j = a.heroSprites[a.chars[1]].cheer; const fi = Math.floor(this.t * 4) % 2;
    g.drawImage(m[fi][0], s.l + 20, VH - 50); g.drawImage(j[1 - fi][1], VW - s.r - 40, VH - 50);
    this.btn.begin();
    if (host) { this.btn.add('next', VW / 2 + 4, VH - s.b - 26, 90, 20, 'CONTINUE', { icon: 'play', color: '#ffb05a' }); this.btn.add('map', VW / 2 - 94, VH - s.b - 26, 90, 20, 'MAP', { icon: 'map' }); }
    else drawText(g, 'Waiting for your friend to continue...', VW / 2, VH - s.b - 18, '#c8b8d0', { align: 'center' });
    this.btn.draw(g, this.t);
  }
}

export class CreditsScene {
  constructor(app) { this.app = app; this.t = 0; this.btn = new Buttons(); this.bg = buildBackground('valley', app.VH); Audio.play('ending'); }
  update(dt) { this.t += dt; const taps = Input.consumeTaps(); const id = this.btn.handle(taps); if (id === 'map' && (this.app.mode !== 'online' || Net.isHost)) this.app.goto({ s: 'map' }); }
  draw(g) {
    const a = this.app, VW = a.VW, VH = a.VH, s = a.safe, P = a.progress;
    drawBackground(g, this.bg, this.t * 5, 0, VW, VH, this.t); g.globalAlpha = 0.45; g.fillStyle = '#140c1c'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1;
    const lines = ['', 'ALWAYS', '', 'A story about two friends', 'and a whole life, side by side.', '', 'JAMES & SARAH', 'played by the two of you', '',
      'Gems found: ' + P.gems, 'Artifacts: ' + P.artifacts.length + ' / ' + ALL_ARTIFACT_IDS.length, 'Revives: ' + (P.stats.revives || 0), 'First billiards winner: ' + (P.stats.billiardsWinner ? (P.stats.billiardsWinner === 'tie' ? 'a tie' : P.stats.billiardsWinner === 'james' ? 'James' : 'Sarah') : '-'), 'Longest ping pong rally: ' + (P.stats.bestRally || 0), 'Puerta Vallarta visits: ' + (P.pvCount || 0), '',
      'WITH', 'Sgt. Ruiz  -  Lupe  -  Dex  -  Nana Bea', 'Kit  -  Otto  -  Maya  -  The Conductor', 'Ranger Oak  -  and Big Sal (sort of)', '',
      'Art, music & code: made by hand in code', 'All pixels and chiptunes generated live', '', 'Thank you for playing together.', 'Now go text your friend.', '', '"Friends?"', '"Always."', '', '', 'THE END'];
    const y0 = VH - this.t * 14;
    lines.forEach((ln, i) => { const y = y0 + i * 12; if (y < -10 || y > VH) return; if (ln === 'ALWAYS') drawLogo(g, VW / 2, y - 10, this.t, 3); else drawText(g, ln, VW / 2, y, ln === ln.toUpperCase() && ln.length > 2 ? '#ffd75e' : '#fff6e0', { align: 'center', outline: '#1a1220' }); });
    const m = a.heroSprites.james_old || a.heroSprites.james, j = a.heroSprites.sarah_old || a.heroSprites.sarah; const fi = Math.floor(this.t * 2) % 2;
    g.fillStyle = '#3d8a3c'; g.fillRect(s.l, VH - 10, 60, 10); g.fillStyle = '#69bf48'; g.fillRect(s.l, VH - 11, 60, 2); g.drawImage(m.sit[0][0], s.l + 8, VH - 33); g.drawImage(j.sit[0][1], s.l + 28, VH - 33);
    this.btn.begin(); if (this.t > 4) this.btn.add('map', VW - s.r - 70, VH - s.b - 22, 64, 16, 'MAP', { small: true, icon: 'map' }); this.btn.draw(g, this.t);
  }
}

export class PauseOverlay {
  constructor(app) { this.app = app; this.btn = new Buttons(); this.t = 0; }
  update(dt) {
    this.t += dt; const a = this.app; const taps = Input.consumeTaps(); const id = this.btn.handle(taps); const host = a.mode !== 'online' || Net.isHost;
    if (id === 'resume' || Input.keyPressed('Escape', 'KeyP')) a.paused = null;
    if (id === 'music') { Audio.setMusic(!Audio.musicOn); a.saveSettings(); }
    if (id === 'sfx') { Audio.setSfx(!Audio.sfxOn); a.saveSettings(); }
    if (id === 'map' && host) { a.paused = null; a.goto({ s: 'map' }); }
    if (id === 'restart' && host) { a.paused = null; a.restartStep(); }
    if (id === 'invite') a.invite();
    if (id === 'quit') { a.paused = null; if (a.mode === 'online') Net.leave(); a.mode = null; a.goto({ s: 'title' }); }
  }
  draw(g) {
    const a = this.app, VW = a.VW, VH = a.VH; const host = a.mode !== 'online' || Net.isHost;
    g.globalAlpha = 0.7; g.fillStyle = '#140c1c'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1;
    drawText(g, 'PAUSED', VW / 2, 14, '#ffd75e', { align: 'center', scale: 2, outline: '#1a1220' });
    if (a.mode === 'online') drawText(g, 'Online games keep running while you are paused', VW / 2, 34, '#c8b8d0', { align: 'center' });
    this.btn.begin(); const bw = 110, x1 = VW / 2 - bw - 3, x2 = VW / 2 + 3; let y = 46;
    this.btn.add('resume', x1, y, bw, 18, 'RESUME', { icon: 'play', color: '#ffb05a' }); this.btn.add('music', x2, y, bw, 18, 'MUSIC ' + (Audio.musicOn ? 'ON' : 'OFF'), { icon: 'music' }); y += 24;
    this.btn.add('restart', x1, y, bw, 18, 'RESTART STAGE', { icon: 'back', disabled: !host }); this.btn.add('sfx', x2, y, bw, 18, 'SOUND ' + (Audio.sfxOn ? 'ON' : 'OFF'), { icon: 'speaker' }); y += 24;
    this.btn.add('map', x1, y, bw, 18, 'WORLD MAP', { icon: 'map', disabled: !host }); this.btn.add(a.mode === 'online' && host ? 'invite' : 'none', x2, y, bw, 18, 'INVITE FRIEND', { icon: 'share', disabled: !(a.mode === 'online' && host) }); y += 24;
    this.btn.add('quit', VW / 2 - bw / 2, y, bw, 18, 'QUIT TO TITLE', { icon: 'home', color: '#d07a6a' });
    this.btn.draw(g, this.t);
    const keys = a.mode === 'local' ? 'P1: WASD + F jump, G act    P2: Arrows + L jump, K act' : 'Keys: Arrows/WASD move, Space jump, X act, C swap, Esc pause';
    drawText(g, keys, VW / 2, VH - 12, '#8a7ab8', { align: 'center' });
  }
}
