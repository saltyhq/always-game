import { OLD_LADY } from './names.js';
import { CAP_SKINS, HAIR_TIES, JEWELS, ownedCaps, ownedTies, ownedJewels } from './caps.js';
import { heroGray, GRAY_MAX } from './chars.js';
import { DOG_PICKS, DOG_PICK_NAMES, drawDog, drawLuna } from './companions.js';
// Menu scenes: title, lobby, join keypad, world map (hub), journal, results, credits, pause.
import { drawText, textWidth, wrapText, fitText } from './font.js';
import { icon } from './icons.js';
import { Audio } from './audio.js';
import { Input } from './input.js';
import { Net } from './net.js';
import { buildBackground, drawBackground, TILESETS, drawSolidTile } from './art.js';
import { CHAPTERS, LEVELS, BOSSES, SECRETS, CHALLENGES, ACTS, artifactInfo, ALL_ARTIFACT_IDS, CUT_KEEPS, MINI_KEEPS, grayAt } from './campaign.js';
import { mkCanvas, clamp } from './util.js';
import { drawQR } from './qr.js';
import { Perf } from './perf.js';
import { MINI_NAMES, DEFS as MINI_DEFS, SP_SHIFTS, SP_MENU, spShift, spUnlocked, spStations } from './minis.js';
import { SCENES } from './story.js';

// ---- plank buttons ----
export const ease = { outBack: (k) => { const c = 1.70158; k = Math.min(1, Math.max(0, k)); return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }, inOut: (k) => { k = Math.min(1, Math.max(0, k)); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }, out: (k) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3) };
export const Settings = { haptics: true, motion: true, textSpeed: 0, spicy: true }; // spicy: Jim's grown-up lines + barks (OFF = tame flirty versions)
export function haptic(ms = 8) { if (Settings.haptics && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} }
const now = () => performance.now() / 1000;
export class Buttons {
  constructor() { this.list = []; this.sel = 0; this.seen = new Map(); this.pop = null; this.born = now(); }
  begin() { this.prev = this.list; this.list = []; }
  add(id, x, y, w, h, label, opts = {}) { const b = { id, x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), label, ...opts }; this.list.push(b); return b; }
  fire(b) { Audio.sfx('confirm'); haptic(10); this.pop = { id: b.id, t: now() }; return b.id; }
  handle(taps) {
    const en = this.list.filter(b => !b.disabled && !b.hidden);
    if (Input.keyPressed('ArrowDown', 'ArrowRight', 'KeyS', 'KeyD')) { this.sel = (this.sel + 1) % Math.max(1, en.length); Audio.sfx('select'); }
    if (Input.keyPressed('ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA')) { this.sel = (this.sel - 1 + en.length) % Math.max(1, en.length); Audio.sfx('select'); }
    if (Input.keyPressed('Enter', 'Space', 'KeyZ') && en[this.sel]) return this.fire(en[this.sel]);
    if (Input.keyPressed('Escape', 'Backspace')) { const bk = en.find(b => b.id === 'back' || b.id === 'resume'); if (bk) return this.fire(bk); }
    const all = this.list.filter(b => !b.disabled);
    for (const t of taps) { let best = null, bd = 1e9; for (const b of all) { const pad = b.small ? 5 : 6; if (t.x >= b.x - pad && t.x <= b.x + b.w + pad && t.y >= b.y - pad && t.y <= b.y + b.h + pad) { const d = Math.abs(t.x - (b.x + b.w / 2)) + Math.abs(t.y - (b.y + b.h / 2)); if (d < bd) { bd = d; best = b; } } } if (best) { this.sel = Math.max(0, en.indexOf(best)); return this.fire(best); } }
    for (const t of taps) for (const b of this.list) if (b.disabled && t.x >= b.x && t.x <= b.x + b.w && t.y >= b.y && t.y <= b.y + b.h) { Audio.sfx('error'); b._nope = now(); }
    return null;
  }
  draw(g, t) {
    const T = now(), en = this.list.filter(b => !b.disabled && !b.hidden); let idx = 0;
    for (const b of this.list) {
      if (b.hidden) continue;
      if (!this.seen.has(b.id)) this.seen.set(b.id, Math.max(T, this.born + idx * 0.035)); idx++;
      const age = T - this.seen.get(b.id), k = Settings.motion ? ease.outBack(age / 0.28) : 1, alpha = Math.min(1, Math.max(0, age / 0.15));
      if (alpha <= 0) continue;
      const sel = en[this.sel] === b && !Input.anyTouch; const pressed = !b.disabled && [...Input.pointers.values()].some(p => p.role === 'ui' && p.x >= b.x - 5 && p.x <= b.x + b.w + 5 && p.y >= b.y - 5 && p.y <= b.y + b.h + 5);
      const popK = this.pop && this.pop.id === b.id ? Math.max(0, 1 - (T - this.pop.t) / 0.18) : 0; const nope = b._nope && T - b._nope < 0.3 ? Math.round(Math.sin((T - b._nope) * 60) * 2) : 0;
      const sq = pressed ? 1 : 0, grow = Math.round(popK * 2);
      const x = b.x + sq - grow + nope, w = b.w - sq * 2 + grow * 2, y = b.y + Math.round((1 - k) * 10) + (pressed ? 2 : 0) - grow, h = b.h - (pressed ? 1 : 0);
      g.globalAlpha = alpha;
      const base = b.disabled ? '#5a5060' : (b.color || '#c08a52'), dark = b.disabled ? '#3a3040' : '#6a4024', light = b.disabled ? '#6a6070' : '#f0c890';
      if (!pressed) { g.fillStyle = 'rgba(26,18,32,0.35)'; g.fillRect(x + 1, y + h + 1, w, 2); }
      g.fillStyle = '#1a1220'; g.fillRect(x - 1, y - 1, w + 2, h + (pressed ? 2 : 3));
      g.fillStyle = dark; g.fillRect(x, y + 1, w, h);
      g.fillStyle = pressed ? dark : base; g.fillRect(x, y, w, h - 2); if (pressed) { g.fillStyle = base; g.fillRect(x, y + 1, w, h - 3); }
      g.fillStyle = light; if (!pressed) g.fillRect(x + 1, y, w - 2, 1);
      if (popK > 0) { g.globalAlpha = alpha * popK * 0.6; g.fillStyle = '#ffffff'; g.fillRect(x, y, w, h - 2); g.globalAlpha = alpha; }
      if (!b.small) { g.fillStyle = dark; g.fillRect(x + 3, y + 3, 1, 1); g.fillRect(x + w - 4, y + 3, 1, 1); g.fillRect(x + 3, y + h - 5, 1, 1); g.fillRect(x + w - 4, y + h - 5, 1, 1); }
      if (sel) { const pulse = Math.floor(T * 4) % 2; g.fillStyle = pulse ? '#ffd75e' : '#fff1a8'; g.fillRect(x - 3, y - 3, w + 6, 1); g.fillRect(x - 3, y + h + 2, w + 6, 1); g.fillRect(x - 3, y - 3, 1, h + 6); g.fillRect(x + w + 2, y - 3, 1, h + 6); }
      const ty = y + Math.round((h - 2) / 2) - 3, col = b.disabled ? '#8a8090' : '#3a2018';
      // label layout: [pad][icon 14][label, fitted][status 13][pad]; nothing is ever drawn over the label
      const status = b.status || (b.disabled && b.lock ? 'lock' : null), pad = b.small ? 3 : 5, iconW = b.icon ? 14 : 0, stW = (status ? 13 : 0) + (b.reserveR || 0);
      const avail = Math.max(0, w - pad * 2 - iconW - stW), lab = fitText(b.label, avail), lw = lab ? textWidth(lab) : -3;
      const gx = b.align === 'left' ? x + pad : Math.round(x + pad + (w - pad * 2 - stW) / 2 - (iconW + lw) / 2);
      if (b.icon) g.drawImage(icon(b.icon, b.iconColor || '#fff6e0', '#3a2a40'), gx - 1, ty - 3);
      if (lab) drawText(g, lab, gx + iconW, ty, col);
      if (status) g.drawImage(status === 'check' ? icon('check', '#5ac85a', '#ffffff') : icon('lock', '#8a8090'), x + w - pad - 13, ty - 3);
      g.globalAlpha = 1;
    }
  }
}
// scrapbook paper: kraft page, faint grain, a torn top edge and washi tape on the corners
export function paper(g, x, y, w, h, o = {}) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  g.fillStyle = 'rgba(26,18,32,0.35)'; g.fillRect(x + 2, y + 3, w, h);
  g.fillStyle = '#1a1220'; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = o.col || '#f2e4c4'; g.fillRect(x, y, w, h);
  g.fillStyle = o.grain || '#e4d2ac'; for (let i = 0; i < (w * h) / 140; i++) g.fillRect(x + 2 + (i * 53) % Math.max(1, w - 4), y + 2 + (i * 29) % Math.max(1, h - 4), (i % 3) ? 1 : 2, 1);
  if (o.lines) { g.fillStyle = '#e0cfa4'; for (let yy = y + 14; yy < y + h - 4; yy += 10) g.fillRect(x + 4, yy, w - 8, 1); }
  if (o.tape !== false) { const tp = (tx, ty, c) => { g.globalAlpha = 0.75; g.fillStyle = c; g.fillRect(tx, ty, 18, 6); g.globalAlpha = 0.35; g.fillStyle = '#ffffff'; g.fillRect(tx + 2, ty + 1, 4, 4); g.fillRect(tx + 10, ty + 1, 4, 4); g.globalAlpha = 1; }; tp(x - 5, y - 3, o.tape1 || '#ff8ab8'); tp(x + w - 13, y - 3, o.tape2 || '#8ae8c8'); }
}
// a polaroid with an optional caption
export function polaroid(g, x, y, w, h, draw, caption, tilt = 0) { g.save(); g.translate(Math.round(x + w / 2), Math.round(y + h / 2)); g.rotate(tilt); const X = -Math.round(w / 2), Y = -Math.round(h / 2);
  g.fillStyle = 'rgba(26,18,32,0.35)'; g.fillRect(X + 2, Y + 2, w, h); g.fillStyle = '#1a1220'; g.fillRect(X - 1, Y - 1, w + 2, h + 2); g.fillStyle = '#fffaf0'; g.fillRect(X, Y, w, h); g.fillStyle = '#2a2034'; g.fillRect(X + 3, Y + 3, w - 6, h - 14); draw(X + 3, Y + 3, w - 6, h - 14); if (caption) drawText(g, caption, 0, Y + h - 9, '#6a4024', { align: 'center' }); g.restore(); }

function panel(g, x, y, w, h, col = '#2a1e3a') { g.fillStyle = '#1a1220'; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = col; g.fillRect(x, y, w, h); g.fillStyle = '#4a3a66'; g.fillRect(x, y, w, 1); }
export function drawLogo(g, cx, y, t, scale = 4, heart = true) {
  const s = 'ALWAYS'; const w = textWidth(s, scale);
  const x = Math.round(cx - w / 2);
  drawText(g, s, x + scale, y + scale, '#3a1e2e', { scale });
  drawText(g, s, x, y, '#ff8a7a', { scale, outline: '#1a1220' });
  g.save(); g.beginPath(); g.rect(x - 4, y, w + 8, Math.round(3 * scale)); g.clip(); drawText(g, s, x, y, '#ffd0a8', { scale }); g.restore();
  g.save(); g.beginPath(); g.rect(x - 4, y + 5 * scale, w + 8, 2 * scale); g.clip(); drawText(g, s, x, y, '#e85a6a', { scale }); g.restore();
  // little heart on top (credits only; the title screen keeps the wordmark clean)
  if (!heart) return;
  const hx = x + w + scale + 3, hy = y - 6 + Math.round(Math.sin(t * 3) * 2); g.drawImage(icon('heart', '#ff5a7a'), hx, hy);
}

export class TitleScene {
  constructor(app) { this.app = app; this.t = 0; this.bg = buildBackground('park', app.VH); this.btn = new Buttons(); this.ts = TILESETS.meadow; this.started = !!app.titleStarted; }
  update(dt) {
    this.t += dt; this.ticks = (this.ticks || 0) + 1; const taps = Input.consumeTaps(); const a = this.app;
    if (!this.started) { if (taps.length || Input.keyPressed('Enter', 'Space', 'KeyZ')) { this.started = true; this.app.titleStarted = true; this.btn.born = performance.now() / 1000; Audio.unlock(); Audio.play('title'); Audio.sfx('confirm'); } return; }
    // Easter egg: tap the two walking friends three times and Luna flies across the sky
    { const hx = a.VW / 2, gy = a.VH - 30; for (const tp of taps) if (Math.abs(tp.x - hx) < 26 && tp.y > gy - 30 && tp.y < gy + 2) { this.lunaTaps = (this.lunaTaps || 0) + 1; Audio.sfx('select'); if (this.lunaTaps >= 3 && !(this.lunaT >= 0)) { this.lunaT = 0; this.lunaTaps = 0; Audio.sfx('egg'); a.lunaEgg = (a.lunaEgg || 0) + 1; } } if (this.lunaT >= 0) { this.lunaT += dt; if (this.lunaT > 4) this.lunaT = -1; } }
    const id = this.btn.handle(taps);
    if (id === 'online') a.hostOnline();
    if (id === 'direct') a.hostDirect();
    if (id === 'join') a.goto({ s: 'join' });
    if (id === 'settings') a.goto({ s: 'settings' });
    if (id === 'spart') { a.mode = 'solo'; a.chars = ['james', 'sarah']; a.loadProgress(); a.spartFrom = 'title'; a.goto({ s: 'spartshift' }); }
    if (id === 'solo') { a.mode = 'solo'; a.chars = ['james', 'sarah']; a.loadProgress(); a.goto({ s: 'map' }); }
    if (id === 'local') { a.mode = 'local'; a.chars = ['james', 'sarah']; a.loadProgress(); a.goto({ s: 'map' }); }
  }
  draw(g) {
    const a = this.app, VW = a.VW, VH = a.VH;
    // Scroll is counted in fixed 60 Hz sim ticks, not float seconds: 15 px/s = exactly 1 game pixel every 4 ticks, so the step cadence is
    // perfectly even at 60 Hz (iPhone 15) and 120 Hz (16 Pro Max renders every 2nd vsync). Whole pixels only, so no subpixel shimmer.
    const scroll = (this.ticks || 0) / 4, gpx = Math.floor(scroll);
    drawBackground(g, this.bg, scroll, 0, VW, VH, this.t);
    // Ground: a strip whose tile pattern repeats every S px (S >= VW, multiple of 16), drawn twice end to end. No seam, no jump at the wrap.
    const gy = VH - 30; if (!this.ground || this.groundVW !== VW) { const S = Math.ceil(VW / 16) * 16 + 16, n = S / 16; const [c, gg] = mkCanvas(S, 32); for (let x = 0; x < n; x++) for (let y = 0; y < 2; y++) drawSolidTile(gg, this.ts, x * 16, y * 16, x, y, { u: y === 0 }, y); this.ground = c; this.groundVW = VW; }
    { const S = this.ground.width, o = gpx % S; g.drawImage(this.ground, -o, gy); if (S - o < VW) g.drawImage(this.ground, S - o, gy); }
    // the two friends walking side by side
    const m = heroGray('james', 0).run, j = heroGray('sarah', 0).run; const fi = Math.floor(this.t * 10) % 4; // title: the first night
    const hx = Math.round(VW * 0.5);
    g.drawImage(m[fi][0], hx - 22, gy - m[fi][0].height + 1); g.drawImage(j[(fi + 2) % 4][0], hx + 2, gy - j[0][0].height + 1);
    if (Math.floor(this.t * 2) % 6 === 0) { g.drawImage(icon('heart', '#ff5a7a'), hx - 6, gy - 34 + Math.round(Math.sin(this.t * 4) * 2)); }
    // Clean wordmark: no subtitle, no bobbing heart. Sits a little lower on the tap screen, then settles up for the menu.
    const ls = VH > 170 ? 5 : 4, ly = this.started ? 12 : Math.round(VH * 0.16);
    drawLogo(g, VW / 2, ly, this.t, ls, false);
    if (!this.started) { const lw = textWidth('ALWAYS', ls), dy = ly + 8 * ls + 4, x0 = Math.round(VW / 2 - lw / 2); g.fillStyle = '#fff6e0'; g.globalAlpha = 0.55; g.fillRect(x0 + 6, dy, lw - 12, 1); g.globalAlpha = 0.3; g.fillRect(x0 + 2, dy, 3, 1); g.fillRect(x0 + lw - 5, dy, 3, 1); g.globalAlpha = 1; g.fillStyle = '#fff6e0'; g.fillRect(Math.round(VW / 2) - 1, dy - 1, 2, 3); }
    if (this.lunaT >= 0) { const k = this.lunaT / 4, lx = -30 + k * (VW + 60), ly = VH - 52 + Math.sin(k * Math.PI * 4) * 4; for (let q = 1; q < 4; q++) if (Math.floor(this.t * 8 + q) % 2) g.drawImage(icon('heart', '#ff8ab0'), Math.round(lx - 18 - q * 16), Math.round(ly - 10 + Math.sin(this.t * 6 + q) * 3)); g.save(); g.scale(2, 2); drawLuna(g, lx / 2, ly / 2 + 4, this.t, 1, 1); g.restore(); }
    if (!this.started) { const k = 0.6 + 0.4 * Math.sin(this.t * 4); g.globalAlpha = k; drawText(g, 'TAP TO START', VW / 2, VH * 0.55, '#fff6e0', { align: 'center', outline: '#1a1220', scale: VH > 170 ? 2 : 1 }); g.globalAlpha = 1; }
    else {
      this.btn.begin(); const bw = 112, bh = 18, cx = VW / 2; const y0 = ly + 8 * ls + 4; // just under the wordmark, so the two friends walking below stay in view
      this.btn.add('online', cx - bw - 4, y0, bw, bh, 'PLAY TOGETHER', { icon: 'people', color: '#ffb05a' });
      this.btn.add('join', cx + 4, y0, bw, bh, 'JOIN WITH CODE', { icon: 'link' });
      this.btn.add('solo', cx - bw - 4, y0 + 24, bw, bh, 'PLAY ALONE', { icon: 'phone' });
      this.btn.add('settings', cx + 4, y0 + 24, bw, bh, 'SETTINGS', { icon: 'gear' });
      this.btn.add('direct', cx - bw - 4, y0 + 46, bw * 2 + 8, bh, 'SAME WIFI? PLAY DIRECT', { icon: 'wifi', color: '#7ad0a0' });
      if (this.spartOpen == null) { try { this.spartOpen = !!(JSON.parse(localStorage.getItem('always_progress') || '{}') || {}).spartUnlocked; } catch (e) { this.spartOpen = false; } }
      if (this.spartOpen) this.btn.add('spart', cx - bw - 4, y0 + 68, bw * 2 + 8, bh - 3, 'SPARTAINTS KITCHEN  (OPEN LATE)', { icon: 'star', color: '#ff9a8a' });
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
    const code = Net.code || '....';
    this.btn.begin(); const by = VH - s.b - 26;
    this.btn.add('back', s.l + 6, s.t + 4, 40, 14, 'BACK', { small: true });
    // room code + scan picture, sized for the ~184px-tall virtual canvas
    const qrS = Math.max(36, Math.min(44, by - 12 - 70 - (s.t + 16)));
    const showQr = !!(Net.code && qrS >= 36);
    const codeW = 110, gap = 8, block = codeW + (showQr ? gap + qrS : 0);
    const left = Math.max(s.l + 48, Math.round(VW / 2 - block / 2));
    paper(g, left, s.t + 18, codeW, 30, { tape1: '#ffd75e', tape2: '#ffd75e' });
    drawText(g, code, left + Math.round(codeW / 2), s.t + 22, '#3a2018', { align: 'center', scale: 3 });
    if (showQr) {
      const qx = left + codeW + gap, qy = s.t + 12;
      g.fillStyle = '#1a1220'; g.fillRect(qx - 2, qy - 2, qrS + 4, qrS + 4);
      drawQR(g, qx, qy, qrS, a.inviteLink());
    }
    const st = Net.status === 'room' ? (Net.peer ? (host ? 'Friend is here!' : 'You are in!') : (host ? 'Waiting for them' : 'Almost there...')) : Net.status === 'error' ? (Net.error || 'Error') : 'Connecting...';
    // status sits under the code card so it never runs across the portraits
    drawText(g, fitText(st, codeW), left + Math.round(codeW / 2), s.t + 51, Net.peer ? '#7affb0' : '#fff6e0', { align: 'center' });
    // two character pedestals, always below the QR
    this.charBoxes = [];
    const slots = [0, 1]; const cx = VW / 2;
    const charY = Math.min(Math.max(s.t + 12 + (showQr ? qrS : 30) + 6, s.t + 62), by - 14 - 64);
    slots.forEach(i => {
      const x = cx + (i === 0 ? -70 : 30), y = charY; const ch = a.chars[i]; const set = heroGray(ch, 0); const present = i === 0 ? true : Net.peer;
      panel(g, x, y, 40, 50, '#2a1e3a'); const fr = set[present ? 'idle' : 'sad'][Math.floor(this.t * 3) % set[present ? 'idle' : 'sad'].length][0];
      g.globalAlpha = present ? 1 : 0.35; g.drawImage(fr, x + 20 - fr.width / 2, y + 40 - fr.height); g.globalAlpha = 1;
      const me = (host ? 0 : 1) === i;
      drawText(g, ch === 'james' ? 'JAMES' : 'SARAH', x + 20, y + 40, ch === 'james' ? '#5cc9b8' : '#ffd76a', { align: 'center' });
      drawText(g, me ? 'YOU' : (present ? 'FRIEND' : 'EMPTY'), x + 20, y + 52, me ? '#ffd75e' : '#c8b8d0', { align: 'center' });
      if (me || host) this.charBoxes.push({ x, y, w: 40, h: 50 });
    });
    if (host) {
      this.btn.add('invite', VW / 2 - 140, by, 90, 20, this.copied > 0 && !a.sharedNative ? 'LINK COPIED!' : 'INVITE', { icon: 'share', color: '#7ad0a0' });
      this.btn.add('swap', VW / 2 - 45, by, 90, 20, 'SWAP HEROES', { icon: 'swap' });
      this.btn.add('start', VW / 2 + 50, by, 90, 20, Net.peer ? 'START!' : 'PLAY ALONE', { icon: 'play', color: Net.peer ? '#ffb05a' : '#c08a52' });
    } else drawText(g, 'The host picks where to go next.', VW / 2, by + 6, '#c8b8d0', { align: 'center' });
    this.btn.draw(g, this.t);
    const maxW = VW - s.l - s.r - 16;
    let hint = '';
    if (Net.direct) hint = badgeText() + '  Playing phone to phone!';
    else if (Net.peer && Net.rtcHint === 'failed') hint = 'Playing online. Make sure both phones are on the same WiFi, not a guest network.';
    else if (Net.peer && (Net.rtcHint === 'trying' || Net.rtcHint === 'retry')) hint = 'Finding a direct path...';
    else if (Net.peer) hint = badgeText();
    else if (host) hint = showQr ? 'They can type this code, or point their camera at the picture' : 'Tap INVITE and send the link in Messages';
    if (hint) drawText(g, fitText(hint, maxW), VW / 2, by - 12, Net.direct ? '#7affb0' : '#fff6e0', { align: 'center' });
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
    if (Net.status === 'error') drawText(g, fitText(Net.error || '', VW - s.l - s.r - 16), VW / 2, VH - s.b - 38, '#ff8a8a', { align: 'center' });
    else drawText(g, fitText('Or point your camera at the picture on their phone.', VW - s.l - s.r - 16), VW / 2, VH - s.b - 38, '#c8b8d0', { align: 'center' });
  }
}


// side games moved off the main path for pacing (item 18); unlocked in GAMES once their chapter is done
export const POSTCARD_EXTRAS = { photo: { ci: 2, name: 'The Old Camera' } };
export const CH_BLURB = ['A parked car, a walk on the canal trail, a first kiss at a red light, a pool hall, a blanket in a field of stars, and a white stoop at her sister\'s. The night everything started.', 'Comedy in a basement, ping pong, Puerta Vallarta on Thursdays. Falling into a rhythm, and Luna\'s last sunbeam.', 'Trombones, a custom ring from a little stall, violins, a lost Saints game and a tintype by the Mississippi.', 'A primitive cabin, one blanket, and the coldest, best nights in the Vermont woods.', 'A summer at the falls: passports, a guest suite with a hot tub, the roar from behind the curtain, and the zip line they never took. Then three floors up over the onion smell. Not in Brooklyn, not a deli, totally home. Also: David.', 'Rooftop thieves and two unlikely heroes. Officer Ruiz is getting tired of saying thanks.', 'The building is sold. The jobs are gone. Falling down, and learning how to get back up.', 'Back home: James at his dad\'s (Orioles on every night), Sarah at her mom\'s. Apart, still close: phone calls, Thursdays, a flat cap keeping a promise. Then, a couple years later: Spartaints. Today.', 'Someday: a van, a map, and miles and miles. Redwoods, diners and stars all over again.', 'Someday, further on: the world has gone green and quiet. Luna leads the way home, to a small cottage.'];
export const CUT_NAMES = { years_later: 'A Couple Years Later', spartaints_in: 'Today: Spartaints', spartaints_out: 'Closing Time', saints_in: 'A Sea of Black and Gold', sc_board: 'All Aboard', pont_arrive: 'The Pontchartrain', pont_lobby: 'Keys with Red Tassels', pont_roof: 'Hot Tin Rooftop', pont_room: 'Room 1427', vt_summit: 'Up the Mountain', vt_sunset: 'Sunset at the Summit', kayak_putin: 'The Put-In', bridge: 'The Walking Bridge', fishing_spot: 'The Old Dock', kayak_after: 'Same Time Next Summer', intro: 'The Parking Lot', shooters: 'Shooters', afterpool: 'Last Call', stars: 'The Field Blanket', trail_walk: 'The Canal Trail', luna_meet: 'Meet Luna', car_kiss: 'The Longest Red Light', lot_back: 'Back at the Lot', his_bag: 'Small World', frontstep: 'The White Stoop', sleepover: 'Lights Out', ch1end: 'Off to Work', luna_goodbye: 'The Last Sunbeam', brewhaha: 'Brewhaha', brewhaha_after: 'After the Show', rooftop: 'The Rooftop', garage: 'The Garage', pv_usual: 'The Usual', ch2end: 'Thursdays', nola_arrive: 'Arriving in NOLA', trombone: 'Big Earl', saints: 'The Saints Game', saints_leave: 'Leaving Early', violin_spot: 'Outside the Dome', bite: 'The Love Bite', riverwalk: 'By the River', circus: 'The Raven', sandwich: 'Silver Whistle Cafe', sandwich_eat: 'Absolutely Delicious', nola_postcard: 'NOLA Postcard', vt_arrive: 'Into the Woods', vt_cabin: 'The Cabin', vt_night: 'Frozen Night', vt_postcard: 'Vermont Postcard', deli_arrive: 'The Brooklyn Deli', deli_home: 'Third Floor', office: 'Brooke Team', quit: 'Two Weeks Notice', dogsit: 'Rosa\'s Dogs', deli_night: 'Onions and Sirens', robbery: 'Trouble Downstairs', ch3end: 'Heroes', thefall: 'The Fall', rockbottom: 'Rock Bottom', ch4end: 'Getting Up', goodbye: 'The Goodbye', phonecall: 'The Phone Call', reunion: 'Reunion', road_start: 'Hit the Road', road_diner: 'Roadside Diner', road_montage: 'Miles and Miles', road_postcard: 'Road Postcard', overgrown: 'Where Nature Won', campfire: 'Campfire', cottage: 'The Cottage', ending: 'Always', jewel_stall: 'Evie\'s Stall', niagara_border: 'The Crossing', niagara_arrive: 'Little Falls Lodge', hottub: 'The Deck at Night', falls_in: 'Behind the Falls', zipline_wish: 'The Zip Line We Never Took', niagara_postcard: 'Horseshoe Postcard' };
export function stepLabel([type, id]) { return type === 'cut' ? (CUT_NAMES[id] || (SCENES[id] && SCENES[id].title) || 'Story') : type === 'mini' ? (MINI_NAMES[id] || id) : type === 'boss' ? BOSSES[id].name : LEVELS[id].name; }
export function stepIcon([type, id]) { return type === 'cut' ? 'chat' : type === 'mini' ? (id === 'billiards' ? 'cue' : 'paddleui') : type === 'boss' ? 'skull' : 'flag'; }
export function stepMinutes([type, id]) { if (type === 'cut') { const n = (SCENES[id] && SCENES[id].lines || []).length; return Math.max(1, Math.round(n * 7 / 60)); } if (type === 'mini') return 3; if (type === 'boss') return 6; const L = LEVELS[id]; if (!L) return 3; if (L.hub) return 3; return L.len ? Math.round(L.len * 0.32) : 4; }
const MINI_KEY = { billiards: 'k1', pingpong: 'k2', photo: 'k9', fire: 'k10', couch: 'k11', dogs: 'k14' };
// every artifact/keepsake a step can give, in display order
export function stepItems([t, id]) {
  const out = [];
  if (t === 'cut') { (SCENES[id] && SCENES[id].lines || []).forEach(l => l.artifact && out.push(l.artifact)); if (CUT_KEEPS[id]) out.push(CUT_KEEPS[id].id); }
  if (t === 'mini') { if (MINI_KEY[id]) out.push(MINI_KEY[id]); const d = MINI_DEFS[id]; if (d && d.key) out.push(d.key); if (MINI_KEEPS[id]) out.push(MINI_KEEPS[id].id); }
  if (t === 'level') { const L = LEVELS[id]; if (L.artifact) out.push(L.artifact); if (L.key) out.push(L.key); (L.keeps || []).forEach(k => out.push(k)); }
  if (t === 'boss') { const B = BOSSES[id]; if (B.artifact) out.push(B.artifact); if (B.key) out.push(B.key); }
  return [...new Set(out)];
}
let _artCh = null; export const WHERE = {};
export function artifactChapters() {
  if (_artCh) return _artCh; const map = {}; const put = (a, ci, where) => { if (a && map[a] === undefined) { map[a] = ci; WHERE[a] = where; } };
  CHAPTERS.forEach((ch, ci) => ch.steps.forEach(st => { stepItems(st).forEach(a => put(a, ci, stepLabel(st))); if (st[0] === 'level') { const L = LEVELS[st[1]]; if (L.secret && SECRETS[L.secret]) put(SECRETS[L.secret].artifact, ci, 'Secret room: ' + SECRETS[L.secret].name); } }));
  Object.values(CHALLENGES).forEach(c => put(c.artifact, c.chapter - 1, 'Challenge: ' + c.name));
  const CT = new Set([...CAP_SKINS, ...HAIR_TIES, ...JEWELS].map(c => c.id).filter(Boolean));
  CT.add('m419');
  _artCh = CHAPTERS.map((c, ci) => ALL_ARTIFACT_IDS.filter(a => map[a] === ci && !CT.has(a)).sort((x, y) => (artifactInfo(y).key ? 1 : 0) - (artifactInfo(x).key ? 1 : 0)));
  _artCh.push([...CAP_SKINS.map(c => c.id).filter(Boolean), ...HAIR_TIES.map(c => c.id).filter(Boolean)]);
  _artCh.push(['m419', ...JEWELS.map(c => c.id)]);
  const rest = ALL_ARTIFACT_IDS.filter(a => map[a] === undefined && !CT.has(a)); if (rest.length) _artCh.push(rest); return _artCh;
}
// ---- World map / hub ----
const NODE_POS = [[0.06, 0.62], [0.16, 0.36], [0.26, 0.66], [0.36, 0.38], [0.46, 0.66], [0.56, 0.38], [0.66, 0.66], [0.76, 0.38], [0.86, 0.64], [0.96, 0.36]];
export class MapScene {
  constructor(app, opts = {}) { this.app = app; this.t = 0; this.btn = new Buttons(); this.sel = opts.ci ?? app.progress.cur.ci ?? 0; this.tab = opts.tab || 'steps'; this.bg = buildBackground('dawnroad', app.VH); this.scroll = 0; }
  update(dt) { if (this.app.wantSpart && this.app.mode === 'online' && Net.isHost && this.t > 0.3) { this.app.wantSpart = false; this.app.goto({ s: 'spartshift' }); return; }
    this.t += dt; const a = this.app; const taps = Input.consumeTaps(); const host = a.mode !== 'online' || Net.isHost;
    for (const t of taps) { let bi = -1, bd = 13; for (let i = 0; i < CHAPTERS.length; i++) { const [nx, ny] = this.nodeXY(i); const d = Math.hypot(t.x - nx, t.y - ny); if (d < bd && a.chapterUnlocked(i)) { bd = d; bi = i; } } if (bi >= 0) { this.sel = bi; this.tab = 'steps'; Audio.sfx('select'); if (a.mode === 'online' && host) Net.send({ t: 'mapsel', ci: bi }); } }
    const id = this.btn.handle(taps);
    if (!id) return;
    if (id === 'journal') a.goto({ s: 'journal' }, true);
    if (id === 'capsk' || id === 'tiesk') { const own = id === 'capsk' ? ownedCaps(a.progress) : ownedTies(a.progress); const k = id === 'capsk' ? 'capSkin' : 'tieSkin'; const i = own.indexOf(a.progress[k] || 0); a.progress[k] = own[(i + 1) % own.length]; a.save(); Audio.sfx(id === 'capsk' ? 'capwink' : 'tie'); const L = id === 'capsk' ? CAP_SKINS : HAIR_TIES; a.toast([[id === 'capsk' ? 'james' : 'sarah', (id === 'capsk' ? 'Wearing the ' : 'Hair up with the ') + L[a.progress[k]].name + '.']]); }
    if (id === 'dogs') { a.progress.dogPick = ((a.progress.dogPick ?? 3) + 1) % 4; a.save(); Audio.sfx('select'); }
    if (id === 'extras') this.tab = this.tab === 'extras' ? 'steps' : 'extras';
    if (id === 'back') { if (this.tab === 'extras') { this.tab = 'steps'; return; } if (a.mode === 'online') Net.leave(); a.mode = null; a.goto({ s: 'title' }); }
    if (id === 'xup') this.xscroll -= 3; if (id === 'xdn') this.xscroll += 3;
    if (host && id === 'spart') { a.goto({ s: 'spartshift' }); return; }
    if (host && id.startsWith('xm_')) { const x = POSTCARD_EXTRAS[id.slice(3)]; if (x) a.goto({ s: 'xmini', id: id.slice(3), ci: x.ci }); }
    if (host && id.startsWith('rp_')) { const [, ci, si] = id.split('_').map(Number); a.goto({ s: 'step', ci, si, replay: true }); }
    if (!host) return;
    if (id === 'sup') this.scroll -= 3; if (id === 'sdn') this.scroll += 3;
    if (id === 'play') { const si = this.nextSi >= 0 ? this.nextSi : 0; a.startStep(this.sel, si); return; }
    if (id.startsWith('step_')) { const si = +id.slice(5); a.startStep(this.sel, si); }
    if (id.startsWith('ch_')) a.goto({ s: 'challenge', id: id.slice(3) });
    if (id.startsWith('se_')) a.goto({ s: 'secret', id: id.slice(3) });
  }
  // Two-zone layout inside the safe area: header line, map (left), selected-chapter card (right), 3-button bar (bottom).
  lay() {
    const a = this.app, VW = a.VW, VH = a.VH, s = a.safe;
    const L = s.l + 4, R = VW - s.r - 4, T = s.t + 3, B = VH - s.b - 3;
    const bh = 16, by = B - bh, top = T + 13, bot = by - 6;
    const cw = clamp(Math.round((R - L) * 0.45), 148, 200), cx = R - cw, mx = L, mw = cx - 6 - L;
    const dogsH = a.progress.dogs && (a.mode !== 'online' || Net.isHost) ? 18 : 0;
    return { L, R, T, B, bh, by, top, bot, cw, cx, mx, mw, mh: bot - top, dogsH };
  }
  nodeXY(i) { const l = this.lay(); const y0 = l.top + 32, y1 = l.bot - 24 - l.dogsH; const [nx, ny] = NODE_POS[i];
    return [Math.round(l.mx + 12 + (nx - 0.06) / 0.9 * (l.mw - 24)), Math.round(y0 + (ny - 0.36) / 0.30 * Math.max(0, y1 - y0))]; }
  draw(g) {
    const a = this.app, VW = a.VW, VH = a.VH, s = a.safe; const host = a.mode !== 'online' || Net.isHost; const l = this.lay();
    drawBackground(g, this.bg, 0, 0, VW, VH, this.t);
    this.btn.begin();
    // ---- header: one line ----
    drawText(g, 'THE ROAD', l.L + 2, l.T + 1, '#fff6e0', { outline: '#1a1220' });
    { const gx = l.L + 2 + textWidth('THE ROAD') + 8; g.drawImage(icon('gem', '#5aa8ff', '#c8ecff'), gx, l.T - 2); drawText(g, a.progress.gems + '', gx + 15, l.T + 1, '#c8ecff', { outline: '#1a1220' }); }
    if (a.mode === 'online') drawText(g, 'ROOM ' + (Net.code || ''), l.R - 2, l.T + 1, '#fff6e0', { align: 'right', outline: '#1a1220' });
    // ---- map ----
    panel(g, l.mx, l.top, l.mw, l.mh, '#e8d8a8');
    g.fillStyle = '#d8c490'; for (let i = 0; i < 40; i++) g.fillRect(l.mx + 4 + (i * 47) % (l.mw - 8), l.top + 4 + (i * 31) % (l.mh - 8), 2, 1);
    for (let i = 0; i < CHAPTERS.length - 1; i++) { const [x1, y1] = this.nodeXY(i), [x2, y2] = this.nodeXY(i + 1); const n = 12; g.fillStyle = a.chapterUnlocked(i + 1) ? '#a8603a' : '#b8a888'; for (let k = 1; k < n; k++) { const x = x1 + (x2 - x1) * k / n, y = y1 + (y2 - y1) * k / n; g.fillRect(Math.round(x), Math.round(y), 2, 2); } }
    for (let i = 0; i < CHAPTERS.length; i++) {
      const [x, y] = this.nodeXY(i); const un = a.chapterUnlocked(i), done = a.chapterDone(i), C = CHAPTERS[i], sel = i === this.sel;
      if (sel) { const p = Math.floor(this.t * 3) % 2; g.fillStyle = p ? '#ffd75e' : '#fff1a8'; g.fillRect(x - 11, y - 11, 22, 22); }
      g.fillStyle = '#1a1220'; g.fillRect(x - 9, y - 9, 18, 18); g.fillStyle = un ? C.color : '#8a8090'; g.fillRect(x - 8, y - 8, 16, 16); g.fillStyle = '#ffffff'; g.globalAlpha = 0.3; g.fillRect(x - 8, y - 8, 16, 3); g.globalAlpha = 1;
      if (un) drawText(g, String(i + 1), x, y - 3, '#1a1220', { align: 'center' }); else g.drawImage(icon('lock', '#5a5060'), x - 7, y - 7);
      if (done) g.drawImage(icon('star', '#ffd75e'), x + 5, y + 4);
      if (sel) { const b = Math.round(Math.sin(this.t * 5) * 1.5), gl = grayAt(i, 0); g.drawImage(a.faceAt(a.chars[0], gl), x - 13, y - 27 + b); g.drawImage(a.faceAt(a.chars[1], gl), x + 1, y - 27 + b); } // each chapter's own gray
    }
    if (l.dogsH) { const pk = a.progress.dogPick ?? 3; this.btn.add('dogs', l.mx + 4, l.bot - 17, Math.min(92, l.mw - 50), 14, 'DOGS: ' + DOG_PICK_NAMES[pk], { small: true, icon: 'heart', color: pk ? '#ffb0c8' : undefined }); }
    // ---- detail card for the selected chapter ----
    const cx = l.cx, cw = l.cw, cy = l.top, ch = l.mh, ix = cx + 6, iw = cw - 12, iR = cx + cw - 6;
    paper(g, cx, cy, cw, ch, { tape: false });
    const C = CHAPTERS[this.sel]; const rowH = 15;
    let y = cy + 5;
    const list = (items, listTop, listBot, scrollKey) => {
      const rows = Math.max(1, Math.floor((listBot - listTop + 2) / rowH)); const vis = Math.min(rows, items.length), maxS = Math.max(0, items.length - vis);
      const st = clamp(this[scrollKey] || 0, 0, maxS); this[scrollKey] = st; const lw = maxS > 0 ? iw - 17 : iw;
      if (maxS > 0) { this.btn.add(scrollKey === 'xscroll' ? 'xup' : 'sup', iR - 14, listTop, 14, 13, '', { small: true, icon: 'arrowU', disabled: st <= 0 }); this.btn.add(scrollKey === 'xscroll' ? 'xdn' : 'sdn', iR - 14, listTop + (vis - 1) * rowH, 14, 13, '', { small: true, icon: 'arrowD', disabled: st >= maxS });
        if (vis > 2) { const th = (vis - 2) * rowH - 4, ty0 = listTop + rowH + 1, kh = Math.max(4, Math.round(th * vis / items.length)), ty = ty0 + Math.round((th - kh) * st / maxS); g.fillStyle = '#d8c49a'; g.fillRect(iR - 8, ty0, 2, th); g.fillStyle = '#a07a50'; g.fillRect(iR - 9, ty, 4, kh); } }
      for (let k = 0; k < vis; k++) { const it = items[st + k]; this.btn.add(it.id, ix, listTop + k * rowH, lw, 13, it.label, { small: true, align: 'left', icon: it.icon, status: it.status, disabled: it.disabled, color: it.color }); }
    };
    if (this.tab === 'steps') {
      const steps = C.steps; const isDone = si => a.progress.done[this.sel + '-' + si];
      g.fillStyle = C.color; g.fillRect(ix, y, 3, 7); drawText(g, fitText('CH ' + C.id + '  ' + C.title, iw - 6), ix + 6, y, '#3a2018');
      y += 11;
      const nDone = steps.filter((st, si) => isDone(si)).length; const chItems = steps.flatMap(st => stepItems(st)), chGot = chItems.filter(x => a.progress.artifacts.includes(x)).length;
      const ct = chGot + '/' + chItems.length, ctw = textWidth(ct) + 15; const bw = Math.max(10, iw - ctw - 6);
      g.fillStyle = '#d8c49a'; g.fillRect(ix, y + 3, bw, 2); g.fillStyle = '#d8a83a'; g.fillRect(ix, y + 3, Math.round(bw * nDone / steps.length), 2);
      g.drawImage(icon('star', '#ffd23a', '#fff6c0'), iR - ctw - 1, y - 3); drawText(g, ct, iR, y, '#b8482e', { align: 'right' });
      y += 11;
      const oc = ownedCaps(a.progress), ot = ownedTies(a.progress);
      if (oc.length > 1 || ot.length > 1) { const chips = []; if (oc.length > 1) chips.push(['capsk', 'flatcap', (oc.indexOf(a.progress.capSkin || 0) + 1) + '/' + oc.length, '#c8b8a0']); if (ot.length > 1) { const T2 = HAIR_TIES[a.progress.tieSkin || 0]; chips.push(['tiesk', T2.shape || 'hairtie', (ot.indexOf(a.progress.tieSkin || 0) + 1) + '/' + ot.length, '#e8b0c8']); }
        const chw = Math.min(54, Math.floor((iw - 4 * (chips.length - 1)) / chips.length)); chips.forEach(([id, ic, lab, col], k) => this.btn.add(id, ix + k * (chw + 4), y, chw, 13, lab, { small: true, icon: ic, color: col })); y += 16; }
      if (this.scrollSel !== this.sel) { this.scrollSel = this.sel; const nx = steps.findIndex((st, si) => !isDone(si) && a.stepUnlocked(this.sel, si)); this.scroll = Math.max(0, nx - 1); }
      const nextSi = steps.findIndex((st, si) => !isDone(si) && a.stepUnlocked(this.sel, si)); this.nextSi = nextSi;
      const playY = cy + ch - 23;
      const items = steps.map((st, si) => { const un = a.stepUnlocked(this.sel, si), done = isDone(si); return { id: 'step_' + si, label: stepLabel(st), icon: stepIcon(st), status: done ? 'check' : !un ? 'lock' : null, disabled: !un || !host, color: si === nextSi ? '#ffd76a' : done ? '#e4d6f4' : undefined }; });
      list(items, y + 1, playY - 4, 'scroll');
      if (host) this.btn.add('play', ix, playY, iw, 18, nextSi >= 0 ? 'PLAY' : 'PLAY AGAIN', { icon: 'play', color: '#7ad08a' });
      else this.btn.add('play', ix, playY, iw, 18, 'FRIEND PICKS', { disabled: true });
    } else {
      drawText(g, fitText('SIDE GAMES & EXTRAS', iw), ix, y, '#3a2018'); y += 11;
      const items = [];
      CHAPTERS.forEach((chp, ci) => chp.steps.forEach((st, si) => { if (st[0] === 'mini' && a.progress.done[ci + '-' + si]) items.push({ id: 'rp_' + ci + '_' + si, label: MINI_NAMES[st[1]] || st[1], icon: st[1] === 'billiards' ? 'cue' : 'paddleui', color: '#ffd0a0', disabled: !host }); }));
      if (a.progress.spartUnlocked) items.unshift({ id: 'spart', label: 'Spartaints Kitchen', icon: 'star', color: '#ff9a8a', disabled: !host });
      const nMini = CHAPTERS.reduce((n, chp) => n + chp.steps.filter(st => st[0] === 'mini').length, 0);
      for (const [id, x] of Object.entries(POSTCARD_EXTRAS)) { const un = a.chapterDone(x.ci); items.push({ id: 'xm_' + id, label: 'Postcard: ' + x.name, icon: 'tintype', disabled: !un || !host, status: !un ? 'lock' : a.progress.extras['xm_' + id] ? 'check' : null, color: '#f0dcb8' }); }
      for (const [id, c] of Object.entries(CHALLENGES)) { const un = a.chapterDone(c.chapter - 1); items.push({ id: 'ch_' + id, label: 'Challenge: ' + c.name, icon: 'trophy', disabled: !un || !host, status: !un ? 'lock' : a.progress.extras[id] ? 'check' : null, color: a.progress.extras[id] ? '#e4d6f4' : undefined }); }
      for (const [id, sr] of Object.entries(SECRETS)) if (a.progress.secrets[id]) items.push({ id: 'se_' + id, label: 'Secret: ' + sr.name, icon: 'key', disabled: !host, status: a.progress.extras[id] ? 'check' : null, color: a.progress.extras[id] ? '#e4d6f4' : '#d8b0f0' });
      const nm = items.filter(it => it.id.startsWith('rp_')).length;
      drawText(g, fitText(nm + '/' + nMini + ' games replayable', iw), ix, y, '#8a7a6a'); y += 11;
      if (!items.length) wrapText('Finish a mini-game in the story to replay it here any time.', iw).forEach((ln, i) => drawText(g, ln, ix, y + 2 + i * 9, '#6a5a40'));
      else list(items, y + 1, cy + ch - 5, 'xscroll');
    }
    // ---- bottom bar: 3 equal buttons ----
    const gap = 6, bw3 = Math.floor((l.R - l.L - gap * 2) / 3);
    this.btn.add('journal', l.L, l.by, bw3, l.bh, 'ALBUM', { small: true, icon: 'journal', color: '#e8b0c8' });
    this.btn.add('extras', l.L + bw3 + gap, l.by, bw3, l.bh, this.tab === 'extras' ? 'STORY' : 'GAMES', { small: true, icon: this.tab === 'extras' ? 'flag' : 'trophy', color: '#a8d0f0' });
    this.btn.add('back', l.R - bw3, l.by, bw3, l.bh, 'TITLE', { small: true, icon: 'home' });
    this.btn.draw(g, this.t);
    if (l.dogsH) { const db = this.btn.list.find(b => b.id === 'dogs'); const dx0 = db ? db.x + db.w + 8 : l.mx + 100; DOG_PICKS[a.progress.dogPick ?? 3].forEach((k, i) => { const dx = dx0 + i * 18; if (dx < l.mx + l.mw - 14) drawDog(g, k, dx, l.bot - 3, this.t + i, 1, 'pant', false); }); }
  }
}

export class JournalScene {
  constructor(app) { this.app = app; this.t = 0; this.btn = new Buttons(); this.sel = null; const pages = artifactChapters(); const cur = app.progress.cur && app.progress.cur.ci || 0; this.page = clamp(cur, 0, pages.length - 1); this.flip = -9; this.dir = 1; }
  turn(d) { const n = artifactChapters().length; this.page = (this.page + d + n) % n; this.sel = null; this.flip = this.t; this.dir = d; Audio.sfx('select', 0.7); }
  update(dt) {
    this.t += dt; const taps = Input.consumeTaps(); const id = this.btn.handle(taps);
    if (id === 'back') { if (this.sel) this.sel = null; else this.app.back(); }
    if (id === 'next') this.turn(1); if (id === 'prev') this.turn(-1);
    if (id && id.startsWith('a_')) { const aid = id.slice(2); if (this.app.progress.artifacts.includes(aid)) { this.sel = aid; Audio.sfx('select'); } else Audio.sfx('error'); }
  }
  draw(g) {
    const a = this.app, VW = a.VW, VH = a.VH, s = a.safe; const pages = artifactChapters(); const got = a.progress.artifacts;
    g.fillStyle = '#3a2418'; g.fillRect(0, 0, VW, VH); g.fillStyle = '#4a2e1e'; for (let y = 0; y < VH; y += 6) g.fillRect(0, y, VW, 1);
    const L = s.l + 8, R = VW - s.r - 8, mid = Math.round((L + R) / 2), top = 8, bot = VH - 32;
    const fk = Settings.motion ? ease.out((this.t - this.flip) / 0.3) : 1, off = Math.round((1 - fk) * 24 * this.dir);
    paper(g, L, top, mid - L - 2, bot - top, { tape: false }); paper(g, mid + 2, top, R - mid - 2, bot - top, { tape: false, lines: true });
    g.fillStyle = '#c8b48a'; g.fillRect(mid - 2, top, 4, bot - top); g.fillStyle = '#a8946a'; g.fillRect(mid, top, 1, bot - top);
    const ci = this.page, isCh = ci < CHAPTERS.length, C = CHAPTERS[ci]; const ids = pages[ci] || [];
    g.save(); g.beginPath(); g.rect(L, top, mid - L - 2, bot - top); g.clip(); g.translate(off, 0); g.globalAlpha = fk;
    const isCT = ci === CHAPTERS.length, isJW = ci === CHAPTERS.length + 1;
    drawText(g, isCh ? 'CHAPTER ' + C.id : isCT ? 'HIS & HERS' : isJW ? 'HER JEWELRY' : 'KEEPSAKES', L + 8, top + 6, '#8a6a9a');
    drawText(g, isCh ? C.title.toUpperCase() : isCT ? 'CAPS & HAIR TIES' : isJW ? 'RINGS & EARRINGS' : 'LITTLE THINGS', L + 8, top + 16, '#3a2018', { scale: 1 });
    if (isCT) { const P = a.progress.stats || {}; drawText(g, 'Hat count: ' + (P.capKnocks || 0) + ' off, ' + (P.capSaves || 0) + ' saved', L + 8, bot - 20, '#6a5a40'); drawText(g, 'In every hub. Wear them from the map.', L + 8, bot - 11, '#8a7a6a'); }
    if (isJW) { drawText(g, 'The French Market ring, plus a little find in every chapter.', L + 8, bot - 20, '#6a5a40'); drawText(g, 'She wears them. They just glint. No extra menus.', L + 8, bot - 11, '#8a7a6a'); }
    const n = ids.filter(x => got.includes(x)).length; drawText(g, n + '/' + ids.length, mid - 10, top + 6, '#8a7a6a', { align: 'right' });
    const pw = mid - L - 18, availH = bot - top - 34; let cols = 3, cell = 30; for (cols = Math.max(3, Math.floor(pw / 32)); cols < 14; cols++) { cell = Math.floor(pw / cols); if (Math.ceil(ids.length / cols) * (cell + 3) <= availH) break; }
    this.btn.begin();
    ids.forEach((aid, i) => { const info = artifactInfo(aid), have = got.includes(aid); const x = L + 9 + (i % cols) * cell, y = top + 30 + Math.floor(i / cols) * (cell + 3); const w = cell - 4, h = cell - 1; const tilt = ((i * 37) % 5 - 2) * 0.03;
      this.btn.list.push({ id: 'a_' + aid, x: x + off, y, w, h, label: '', small: true, hidden: true });
      polaroid(g, x, y, w, h, (X, Y, W, H) => { if (H < 10) { H = h - 4; } g.fillStyle = have ? (info.key ? '#f0d890' : '#d8e8f0') : '#5a4a60'; g.fillRect(X, Y, W, H); if (have) g.drawImage(icon(info.shape, info.c1, info.c2), Math.round(X + W / 2 - 8), Math.round(Y + H / 2 - 8)); else drawText(g, '?', X + W / 2, Y + H / 2 - 3, '#8a7a90', { align: 'center' }); }, '', tilt);
      if (info.key && have) { g.globalAlpha = 0.8 * fk; g.fillStyle = '#ffd75e'; g.fillRect(x + w / 2 - 6, y - 3, 12, 5); g.globalAlpha = fk; }
      if (this.sel === aid) { g.fillStyle = '#e84a4a'; g.fillRect(x - 2, y + h + 1, w + 4, 2); } });
    g.restore();
    const rx = mid + 10, rw = R - mid - 18;
    if (this.sel) { const info = artifactInfo(this.sel); polaroid(g, rx, top + 8, 40, 46, (X, Y, W, H) => { g.fillStyle = info.key ? '#f0d890' : '#d8e8f0'; g.fillRect(X, Y, W, H); g.drawImage(icon(info.shape, info.c1, info.c2), X + 1, Y + 0, 32, 32); }, '', -0.04);
      drawText(g, fitText(info.name, rw - 48), rx + 48, top + 12, '#3a2018'); if (info.key) drawText(g, 'KEY STORY ARTIFACT', rx + 48, top + 22, '#b8482e'); else drawText(g, info.keep ? 'KEEPSAKE' : 'ARTIFACT', rx + 48, top + 22, '#8a7a6a'); if (WHERE[this.sel]) drawText(g, fitText('Found: ' + WHERE[this.sel], rw - 48), rx + 48, top + 32, '#6a8a5a');
      wrapText(info.lore.replace(/^Key story artifact\.\s*/, ''), rw).slice(0, Math.floor((bot - top - 66) / 10)).forEach((ln, i) => drawText(g, ln, rx, top + 62 + i * 10, '#3a2a20')); }
    else { const tx = isCh ? (C.blurb || CH_BLURB[ci] || C.age) : isCT ? 'His caps, her hair ties. Wear them from the map.' : isJW ? 'Rings and earrings Sarah picked up along the way. The custom one is from a stall at the edge of the French Market.' : 'Odds and ends from secret rooms and challenges.'; wrapText(tx, rw).slice(0, 4).forEach((ln, i) => drawText(g, ln, rx, top + 9 + i * 10, '#6a5a40'));
      wrapText('Every keepsake holds a memory. Tap one you have found to read its story. Find the rest in levels, mini-games, secret rooms and challenges.', rw).slice(0, Math.max(0, Math.floor((bot - 16 - (top + 59)) / 10))).forEach((ln, i) => drawText(g, ln, rx, top + 59 + i * 10, '#8a7a6a'));
      drawText(g, 'ALBUM  ' + got.length + '/' + ALL_ARTIFACT_IDS.length, rx, bot - 14, '#b8482e'); }
    this.btn.add('back', L, VH - 26, 64, 18, this.sel ? 'CLOSE' : 'BACK', { small: true, icon: 'back' });
    this.btn.add('prev', mid - 70, VH - 26, 30, 18, '<', { small: true }); this.btn.add('next', mid + 40, VH - 26, 30, 18, '>', { small: true });
    drawText(g, (this.page + 1) + ' / ' + pages.length, mid, VH - 21, '#f0d8b0', { align: 'center' });
    this.btn.draw(g, this.t);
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
    if (d.capKnocks || d.capSaves) lines.push(['star', 'Cap: ' + (d.capSaves || 0) + ' saved, ' + (d.capKnocks || 0) + ' knocked off']);
    if (d.artifact) lines.push(['star', 'Artifact: ' + artifactInfo(d.artifact).name]);
    if (d.keepsTotal) lines.push(['heart', 'Keepsakes ' + (d.keeps || []).length + ' / ' + d.keepsTotal + ((d.keeps || []).length < d.keepsTotal ? '  - explore!' : '  all found!')]);
    if (d.key) lines.push(['crown', 'Key artifact: ' + artifactInfo(d.key).name]);
    if (lines.length) paper(g, VW / 2 - 110, s.t + 40, 220, lines.length * 14 + 10, { tape1: '#ffd75e', tape2: '#ff8ab8' });
    lines.forEach(([ic, tx], i) => { if (this.t > 0.3 + i * 0.25) { g.drawImage(icon(ic, ic === 'gem' ? '#5aa8ff' : '#ffd75e', '#ffffff'), VW / 2 - 100, s.t + 46 + i * 14); drawText(g, tx, VW / 2 - 84, s.t + 49 + i * 14, '#3a2018'); if (this.t < 0.45 + i * 0.25) { g.globalAlpha = 0.5; g.fillStyle = '#fff'; g.fillRect(VW / 2 - 106, s.t + 45 + i * 14, 212, 13); g.globalAlpha = 1; } } });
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
  update(dt) { const fast = Input.pointers.size > 0 || Input.keyDown && Input.keyDown('Space'); this.t += dt * (fast ? 4 : 1); const taps = Input.consumeTaps(); const id = this.btn.handle(taps); if ((id === 'map' || id === 'back') && (this.app.mode !== 'online' || Net.isHost)) this.app.goto({ s: 'map' }); }
  draw(g) {
    const a = this.app, VW = a.VW, VH = a.VH, s = a.safe, P = a.progress;
    drawBackground(g, this.bg, this.t * 5, 0, VW, VH, this.t); g.globalAlpha = 0.45; g.fillStyle = '#140c1c'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1;
    const lines = ['', 'ALWAYS', '', 'A story about two friends', 'and a whole life, side by side.', '', 'A cottage, small.', 'Not one that\'s spacious and wide,', 'but a home that\'s full of joy and laughter.', '', 'SARAH & JAMES', 'played by the two of you', '',
      'Gems found: ' + P.gems, 'Artifacts: ' + P.artifacts.length + ' / ' + ALL_ARTIFACT_IDS.length, 'Revives: ' + (P.stats.revives || 0), 'Hat count: ' + (P.stats.capKnocks || 0) + ' knocked off, ' + (P.stats.capSaves || 0) + ' saved, ' + (P.stats.capFlips || 0) + ' flips', 'Caps found: ' + ownedCaps(P).length + ' / ' + CAP_SKINS.length + '   Hair ties: ' + ownedTies(P).length + ' / ' + HAIR_TIES.length + '   Jewelry: ' + ownedJewels(P).length + ' / ' + JEWELS.length, 'First billiards winner: ' + (P.stats.billiardsWinner ? (P.stats.billiardsWinner === 'tie' ? 'a tie' : P.stats.billiardsWinner === 'james' ? 'James' : 'Sarah') : '-'), 'Longest ping pong rally: ' + (P.stats.bestRally || 0), 'Puerta Vallarta visits: ' + (P.pvCount || 0), '',
      'WITH', 'Sgt. Ruiz  -  Lupe  -  Dex  -  ' + OLD_LADY.full, 'Kit  -  Otto  -  Maya  -  The Conductor', 'Ranger Oak  -  and Big Sal (sort of)', 'Big Earl  -  Miss Mae  -  Chrome', 'Mr. Ansel  -  The Raven  -  Hank', 'Vic  -  Walt  -  Nell', '',
      'Art and code: made by hand in code', 'Pixels drawn in-engine. Music and sound', 'are real recordings, used with thanks.', '',
      'AT THE COTTAGE', '"Give Me the Simple Life"  -  June Christy', '', 'ON THE ROAD', '"Hypotheticals" (instrumental)', 'Lake Street Dive', '(our own copies, just for the two of us)', '', 'TITLE THEME + CHROME AT THE DOME', '"Violin Nostalgic Rap"  -  Watermelon_Beats', 'Pixabay Content License', '', 'THE RAVEN\'S SONG', '"House of the Rising Sun" (traditional)', 'performed by eric, julie, matt & richard', 'CC BY 2.0  -  archive.org', '', 
      'MUSIC  (CC BY 4.0, Kevin MacLeod,', 'incompetech.com)',
      'Two Together  -  Almost New  -  Easy Lemon', 'DarxieLand  -  Backbay Lounge', 'Night on the Docks  -  String Impromptu', 'Circus of Freaks  -  Folk Round', 'Thatched Villagers  -  Wholesome', 'Late Night Radio  -  Local Forecast', 'Majestic Hills  -  Hot Swing  -  Bushwick Tarantella', 'Whiskey on the Mississippi', 'Covert Affair  -  Spy Glass', 'With the Sea  -  Stages of Grief', 'Virtutes Instrumenti  -  Long Stroll', 'Enchanted Valley  -  Our Story Begins', 'Lobby Time  -  Hitman  -  The Descent', 'Clash Defiant  -  Rynos Theme', 'Le Grand Chase  -  Darkest Child', 'Poppers and Prosecco', '',
      'SOUND  Kenney (CC0)  -  aijikl, geekygnome,', 'Owlish Media, rockseller, kdd / qubodup,', 'StarNinjas, HaelDB (CC0, OpenGameArt)', 'JC Sounds nature beds (CC BY 4.0)', 'Gregor Quendel crowd (CC BY 4.0)', 'avas_ter / swuing footsteps (CC BY 3.0)', 'Freesound CC0: sussyyousuckidiot, Qvantor,', 'jay_mar, AmberdeMeillon, michorvath,', 'connersaw8, BaggoNotes, Sadiquecat,', 'NinjaSharkStudios, FoolBoyMedia, and others', 'Guns: Free Firearm Sound Library (CC0),', 'fabianofa, Nox_Sound, SpringySpringo,', 'zer0_sol, nettimato (CC0)', 'Full list: in-game docs and AUDIO_CREDITS', '',
      'Thank you for playing together.', 'Now go text your friend.', '', '"Friends?"', '"Always."', '', '', 'THE END'];
    const y0 = VH - this.t * 14;
    // scroll band inside the safe area, above the MAP button; lines fade in/out at its edges (never cut by the notch)
    const bandT = s.t + 6, bandB = VH - s.b - 36, cwid = VW - s.l - s.r - 12, ccx = s.l + (VW - s.l - s.r) / 2;
    lines.forEach((ln, i) => { const y = y0 + i * 12, big = ln === 'ALWAYS', yt = big ? y - 13 : y, yb = big ? y + 12 : y + 7; const k = Math.min(1, (yt - bandT) / 12, (bandB - yb) / 12); if (k <= 0) return; g.globalAlpha = k;
      if (big) drawLogo(g, ccx, y - 10, this.t, 3); else drawText(g, fitText(ln, cwid), ccx, y, ln === ln.toUpperCase() && ln.length > 2 ? '#ffd75e' : '#fff6e0', { align: 'center', outline: '#1a1220' }); g.globalAlpha = 1; });
    const m = heroGray('james', GRAY_MAX), j = heroGray('sarah', GRAY_MAX); const fi = Math.floor(this.t * 2) % 2; // credits: the cottage years
    g.fillStyle = '#3d8a3c'; g.fillRect(s.l, VH - 10, 60, 10); g.fillStyle = '#69bf48'; g.fillRect(s.l, VH - 11, 60, 2); g.drawImage(m.sit[0][0], s.l + 8, VH - 33); g.drawImage(j.sit[0][1], s.l + 28, VH - 33);
    this.btn.begin(); if (this.t > 1.5) this.btn.add('map', VW - s.r - 70, VH - s.b - 22, 64, 16, 'MAP', { small: true, icon: 'map' }); if (this.t > 1.5 && this.t < 8) drawText(g, 'hold to speed up', VW - s.r - 6, VH - s.b - 32, '#c8b8d0', { align: 'right' }); this.btn.draw(g, this.t);
  }
}


const TEXT_SPEEDS = ['NORMAL', 'FAST', 'INSTANT'];
const QUALITY_NAMES = { auto: 'AUTO', high: 'MAX', low: 'LITE' };
// Settings grid: 2 columns x 3 rows so it fits short landscape screens. Returns the y below the grid.
function settingsButtons(btn, x, y, w, a) { const h = 18, gap = 20, cw = Math.floor((w - 6) / 2); const on = (v) => v ? 'ON' : 'OFF'; const P = (i) => [x + (i % 2) * (cw + 6), y + Math.floor(i / 2) * gap];
  const add = (i, id, label, o) => { const [bx, by] = P(i); btn.add(id, bx, by, cw, h, label, o); };
  add(0, 'set_music', 'MUSIC ' + Audio.volLabel(Audio.musVol, Audio.musicOn), { icon: 'music', color: Audio.musicOn ? '#ffd0a0' : '#b0a0a8' });
  add(1, 'set_sfx', 'SOUND ' + Audio.volLabel(Audio.sfxVol, Audio.sfxOn), { icon: 'speaker', color: Audio.sfxOn ? '#ffd0a0' : '#b0a0a8' });
  add(2, 'set_amb', 'AMBIENCE ' + Audio.volLabel(Audio.ambVol, true), { icon: 'leaf', color: Audio.ambVol > 0.01 ? '#ffd0a0' : '#b0a0a8' });
  add(3, 'set_hap', 'VIBRATE ' + on(Settings.haptics), { icon: 'phone', color: Settings.haptics ? '#ffd0a0' : '#b0a0a8' });
  add(4, 'set_mot', 'MOTION ' + (Settings.motion ? 'FULL' : 'LESS'), { icon: 'heart', color: Settings.motion ? '#ffd0a0' : '#a8d0f0' });
  add(5, 'set_txt', 'TEXT ' + TEXT_SPEEDS[Settings.textSpeed], { icon: 'chat', color: '#ffd0a0' });
  add(6, 'set_spicy', 'SPICY DIALOGUE ' + on(Settings.spicy), { icon: 'heart', color: Settings.spicy ? '#ff9ab8' : '#b0a0a8' }); // FPS counter moved to ?fps
  add(7, 'set_qual', 'QUALITY ' + QUALITY_NAMES[Perf.qualityPref], { icon: 'star', color: Perf.qualityPref === 'auto' ? '#ffd0a0' : '#a8d0f0' });
  add(8, 'set_voice', 'VOICES ' + Audio.volLabel(Audio.voiceVol, true), { icon: 'chat', color: Audio.voiceVol > 0.01 ? '#ffd0a0' : '#b0a0a8' });
  add(9, 'set_mute', Audio.muted ? 'ALL SOUND: MUTED' : 'ALL SOUND: ON', { icon: 'speaker', color: Audio.muted ? '#e8a0a0' : '#ffd0a0' }); return y + gap * 5 + 1; }
// shared settings page (title settings + pause settings): paper, title, grid, note, back
function settingsPage(g, btn, a, t, note) { const VW = a.VW, VH = a.VH, s = a.safe; const w = Math.min(300, VW - s.l - s.r - 16), h = 154, x = Math.round(s.l + (VW - s.l - s.r) / 2 - w / 2), y = Math.max(s.t + 6, Math.round(s.t + (VH - s.t - s.b) / 2 - h / 2)), cx = x + w / 2;
  paper(g, x, y, w, h); drawText(g, 'SETTINGS', cx, y + 6, '#3a2018', { align: 'center', scale: 2 });
  btn.begin(); const yb = settingsButtons(btn, x + 10, y + 26, w - 20, a);
  // the note sits beside Back (one row) so the page clears the home-indicator strip on 414/393-tall phones
  drawText(g, fitText(note || 'Auto-saved', w / 2 - 50), cx + 46, yb + 9, '#8a7a6a');
  btn.add('back', cx - 40, yb + 3, 80, 18, 'BACK', { icon: 'back', color: '#e8b0c8' }); btn.draw(g, t); }
function settingsHandle(id, a) { if (!id || !id.startsWith('set_')) return false;
  if (id === 'set_music') Audio.cycleVol('mus'); if (id === 'set_sfx') Audio.cycleVol('sfx'); if (id === 'set_amb') Audio.cycleVol('amb'); if (id === 'set_voice') Audio.cycleVol('voice'); if (id === 'set_mute') Audio.toggleMute();
  if (id === 'set_hap') { Settings.haptics = !Settings.haptics; haptic(20); }
  if (id === 'set_fps') { Perf.show = !Perf.show; if (Perf.show) Perf.enableCounting(() => a.bg); } if (id === 'set_qual') { Perf.qualityPref = Perf.qualityPref === 'auto' ? 'low' : Perf.qualityPref === 'low' ? 'high' : 'auto'; Perf.level = Perf.qualityPref === 'low' ? 2 : 0; }
  if (id === 'set_spicy') Settings.spicy = !Settings.spicy;
  if (id === 'set_mot') Settings.motion = !Settings.motion; if (id === 'set_txt') Settings.textSpeed = (Settings.textSpeed + 1) % 3; a.saveSettings(); return true; }
export class SettingsScene {
  constructor(app) { this.app = app; this.t = 0; this.btn = new Buttons(); this.bg = buildBackground('dusk', app.VH); }
  update(dt) { this.t += dt; const id = this.btn.handle(Input.consumeTaps()); if (settingsHandle(id, this.app)) return; if (id === 'back') this.app.goto(this.app.prevDesc && this.app.prevDesc.s !== 'settings' ? this.app.prevDesc : { s: 'title' }, true); }
  draw(g) { const a = this.app, VW = a.VW, VH = a.VH, s = a.safe; drawBackground(g, this.bg, this.t * 6, 0, VW, VH, this.t); g.globalAlpha = 0.45; g.fillStyle = '#140c1c'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1;
    settingsPage(g, this.btn, a, this.t, a.mode === 'online' ? 'Saved  -  ' + pingText() : null); }
}

// connection readout: Direct is always green; Online uses the Virginia RTT (green < 80 ms, amber < 160 ms, red above)
export function badgeText() { if (Net.direct) return 'Direct · ' + (Net.ping >= 0 ? Net.ping : '-') + 'ms'; return 'Online · ' + (Net.ping >= 0 ? Net.ping : '-') + 'ms'; }
export function pingText() {
  if (Net.direct) return 'Direct · ' + (Net.ping >= 0 ? Net.ping : '-') + 'ms';
  if (!Net.connected) return 'Reconnecting...';
  if (!Net.peer) return 'Online · ' + (Net.ping >= 0 ? Net.ping : '-') + 'ms  (friend away)';
  return 'Online · ' + (Net.ping >= 0 ? Net.ping : '-') + 'ms';
}
export function pingColor() {
  if (Net.direct) return '#5ad07a';
  const p = Net.ping || 0;
  return !Net.connected ? '#e85a5a' : p < 80 ? '#5ad07a' : p < 160 ? '#ffd75e' : '#e85a5a';
}
export class PauseOverlay {
  constructor(app) { this.app = app; this.btn = new Buttons(); this.t = 0; this.pingNote = () => this.app.mode === 'online' ? 'Online: ' + pingText() : null; }
  update(dt) {
    this.t += dt; const a = this.app; const taps = Input.consumeTaps(); const id = this.btn.handle(taps); const host = a.mode !== 'online' || Net.isHost;
    if (this.sub) { if (settingsHandle(id, a)) return; if (id === 'resume' || id === 'back' || Input.keyPressed('KeyP')) this.sub = null; return; }
    if (id === 'settings') { this.sub = 'settings'; this.btn.seen.clear(); this.btn.born = performance.now() / 1000; return; }
    if (id === 'resume' || Input.keyPressed('KeyP')) a.paused = null;
    if (id === 'music') { Audio.cycleVol('mus'); a.saveSettings(); }
    if (id === 'sfx') { Audio.cycleVol('sfx'); a.saveSettings(); }
    if (id === 'map' && host) { a.paused = null; a.goto({ s: 'map' }); }
    if (id === 'restart' && host) { a.paused = null; a.restartStep(); }
    if (id === 'invite') a.invite();
    if (id === 'quit') { a.paused = null; if (a.mode === 'online') Net.leave(); a.mode = null; a.goto({ s: 'title' }); }
  }
  draw(g) {
    const a = this.app, VW = a.VW, VH = a.VH; const host = a.mode !== 'online' || Net.isHost;
    const fk = Settings.motion ? ease.out(this.t / 0.2) : 1; g.globalAlpha = 0.7 * fk; g.fillStyle = '#140c1c'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1;
    if (this.sub) { settingsPage(g, this.btn, a, this.t, this.pingNote ? this.pingNote() : null); return; }
    drawText(g, 'PAUSED', VW / 2, 14, '#ffd75e', { align: 'center', scale: 2, outline: '#1a1220' });
    if (a.mode === 'online') { const pn = pingText(); g.fillStyle = pingColor(); g.fillRect(VW - a.safe.r - 10 - textWidth(pn) - 6, 8, 4, 4); drawText(g, pn, VW - a.safe.r - 10, 7, '#c8b8d0', { align: 'right' }); }
    if (a.mode === 'online') drawText(g, fitText('Online games keep running while you are paused', VW - a.safe.l - a.safe.r - 8), VW / 2, 34, '#c8b8d0', { align: 'center' });
    this.btn.begin(); const bw = 110, x1 = VW / 2 - bw - 3, x2 = VW / 2 + 3; let y = 46;
    this.btn.add('resume', x1, y, bw, 18, 'RESUME', { icon: 'play', color: '#ffb05a' }); this.btn.add('music', x2, y, bw, 18, 'MUSIC ' + Audio.volLabel(Audio.musVol, Audio.musicOn), { icon: 'music' }); y += 24;
    this.btn.add('restart', x1, y, bw, 18, 'RESTART STAGE', { icon: 'back', disabled: !host }); this.btn.add('sfx', x2, y, bw, 18, 'SOUND ' + Audio.volLabel(Audio.sfxVol, Audio.sfxOn), { icon: 'speaker' }); y += 24;
    this.btn.add('map', x1, y, bw, 18, 'WORLD MAP', { icon: 'map', disabled: !host }); if (a.mode === 'online' && host) this.btn.add('invite', x2, y, bw, 18, 'INVITE FRIEND', { icon: 'share' }); else this.btn.add('settings', x2, y, bw, 18, 'SETTINGS', { icon: 'gear' }); y += 24;
    if (a.mode === 'online' && host) { this.btn.add('settings', x1, y, bw, 18, 'SETTINGS', { icon: 'gear' }); this.btn.add('quit', x2, y, bw, 18, 'QUIT TO TITLE', { icon: 'home', color: '#d07a6a' }); }
    else this.btn.add('quit', VW / 2 - bw / 2, y, bw, 18, 'QUIT TO TITLE', { icon: 'home', color: '#d07a6a' });
    this.btn.draw(g, this.t);
    const keys = a.mode === 'local' ? 'P1: WASD + F jump, G act    P2: Arrows + L jump, K act' : 'Keys: Arrows/WASD move, Space jump, X act, C swap, Esc pause';
    const sf = a.safe; if (!Input.anyTouch) drawText(g, fitText(keys, VW - sf.l - sf.r - 8), VW / 2, VH - sf.b - 10, '#8a7ab8', { align: 'center' });
  }
}

// ---------------------------------------------------------------- SPARTAINTS: replayable kitchen mode (title menu once the story shift is done)
export class SpartScene {
  constructor(app) { this.app = app; this.t = 0; this.btn = new Buttons(); this.bg = buildBackground('dusk', app.VH); const P = app.progress; P.spart = P.spart || { best: {}, stars: {}, daily: {}, shifts: 0 }; const open = SP_SHIFTS.filter(s => spUnlocked(P, s.id)); this.sel = (P.spart.last && spUnlocked(P, P.spart.last)) ? P.spart.last : open[open.length - 1].id; Audio.play('spart'); }
  host() { return this.app.mode !== 'online' || Net.isHost; }
  update(dt) { this.t += dt; const a = this.app, taps = Input.consumeTaps(); const id = this.btn.handle(taps); if (!id) return;
    if (id === 'back') { if (a.mode === 'solo' && a.spartFrom === 'title') { a.spartFrom = null; a.goto({ s: 'title' }); } else if (this.host()) a.goto({ s: 'map' }); return; }
    if (id === 'role') { a.spartRole = a.spartRole ? 0 : 1; Audio.sfx('select'); a.toast([a.spartRole ? ['james', 'You run the line: oven, stoves, fryer, plates, the window. The bot preps.'] : ['sarah', 'You run prep: crates, boards, pizzas. The bot cooks the line.']]); return; }
    if (id === 'together') { a.wantSpart = true; a.spartFrom = null; a.hostOnline(); return; }
    if (!this.host()) { a.toast([['sarah', 'The host picks the shift. Get your apron on.']]); return; }
    if (id === 'lup' || id === 'ldn') { this.off = Math.max(0, (this.off || 0) + (id === 'lup' ? -1 : 1) * Math.max(1, (this.vis || 6) - 1)); Audio.sfx('select'); return; }
    if (id.startsWith('sh_')) { const k = id.slice(3); if (spUnlocked(a.progress, k)) { this.sel = k; Audio.sfx('select'); } else { Audio.sfx('error'); const i = SP_SHIFTS.findIndex(s => s.id === k); const prev = SP_SHIFTS[k === 'daily' || k === 'endless' ? 1 : i - 1]; a.toast([['james', 'Locked. Earn a star on ' + prev.name + ' first.']]); } }
    if (id === 'start') { a.progress.spart.last = this.sel; a.save(); a.goto({ s: 'spart', shift: this.sel }); } }
  draw(g) { const a = this.app, VW = a.VW, VH = a.VH, s = a.safe, P = a.progress, SP = P.spart; drawBackground(g, this.bg, this.t * 3, 0, VW, VH, this.t); g.globalAlpha = 0.55; g.fillStyle = '#140c1c'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1;
    const fl = Math.sin(this.t * 7) > -0.9 ? 1 : 0.4; g.globalAlpha = fl; drawText(g, 'SPARTAINTS', s.l + 92, 8, '#ff6a5a', { align: 'center', outline: '#5a1a1a', scale: 2 }); g.globalAlpha = 1; drawText(g, 'PIZZA * GRINDERS * GREEK', s.l + 92, 26, '#d8c8a8', { align: 'center' });
    // menu board for the selected shift
    const SH = spShift(this.sel), bx = s.l + 8, by = 38, bw = 168, bh = VH - by - s.b - 30; g.fillStyle = '#1a1220'; g.fillRect(bx - 2, by - 2, bw + 4, bh + 4); g.fillStyle = '#2a3a2e'; g.fillRect(bx, by, bw, bh); g.fillStyle = '#6a4a38'; g.fillRect(bx - 2, by - 2, bw + 4, 2);
    drawText(g, SH.name.toUpperCase(), bx + 6, by + 5, '#ffd75e'); let yy = by + 15; for (const ln of wrapText(SH.blurb, bw - 12).slice(0, 2)) { drawText(g, ln, bx + 6, yy, '#c8d8c8'); yy += 9; }
    if (SH.modName) { drawText(g, 'TODAY: ' + SH.modName, bx + 6, yy + 1, '#ff9a8a'); yy += 9; drawText(g, SH.modText, bx + 6, yy + 1, '#c8d8c8'); yy += 10; }
    { const stn = spStations(SH.endless ? { ...SH, menu: Object.keys(SP_MENU) } : SH), i1 = SP_SHIFTS.findIndex(x => x.id === this.sel), prev = i1 > 0 && !SH.daily && !SH.endless ? spStations(SP_SHIFTS[i1 - 1]) : stn; drawText(g, 'STATIONS:', bx + 6, yy + 1, '#8aa88a'); let sx = bx + 6 + textWidth('STATIONS: '); for (const n of stn) { const nw = !prev.includes(n); if (sx + textWidth(n) > bx + bw - 4) { sx = bx + 6; yy += 9; } drawText(g, nw ? n + '!' : n, sx, yy + 1, nw ? '#ffd75e' : '#c8d8c8'); sx += textWidth(n + '   '); } yy += 10; }
    yy += 3; const menu = SH.endless ? Object.keys(SP_MENU).filter(k => SP_SHIFTS.some(x => x.w && !x.rotate && spUnlocked(P, x.id) && x.menu.includes(k))) : SH.menu; const i0 = SP_SHIFTS.findIndex(x => x.id === this.sel); const seen = new Set(SP_SHIFTS.slice(0, Math.max(0, i0)).filter(x => x.menu).flatMap(x => x.menu));
    // the shift's real dishes in two chalk columns; the list pages by itself so every dish gets its moment
    if (SH.secs) { drawText(g, fitText('TODAY: ' + SH.secs.join(' + ').toUpperCase(), bw - 12), bx + 6, yy, '#ff9a8a'); yy += 9; }
    const rowsN = Math.max(1, Math.floor((by + bh - yy - 22) / 9)), per = rowsN * 2, pages = Math.max(1, Math.ceil(menu.length / per)), pg = pages > 1 ? Math.floor(this.t / 3) % pages : 0, cw = Math.floor((bw - 12) / 2);
    menu.slice(pg * per, pg * per + per).forEach((k, n) => { const R = SP_MENU[k], nw = !SH.daily && !SH.endless && i0 > 0 && !seen.has(k), pr = nw ? '!' : '$' + R.$; const cx0 = bx + 6 + (n >= rowsN ? cw + 2 : 0), cy = yy + (n % rowsN) * 9; drawText(g, fitText(R.name, cw - textWidth(pr) - 4), cx0, cy, nw ? '#ffd75e' : '#fff6e0'); drawText(g, pr, cx0 + cw - 3, cy, nw ? '#ffd75e' : '#c8d8c8', { align: 'right' }); });
    const best = SP.best[this.sel] || 0, st = SP.stars[this.sel] || 0; drawText(g, 'BEST $' + best + (SH.daily ? ' TODAY $' + ((SP.daily || {})[this.sel + ':' + new Date().toDateString()] || 0) : ''), bx + 6, by + bh - 19, '#d8c8a8');
    { const got = Object.keys(SP.menu || {}).filter(k => SP_MENU[k]).length, all = Object.keys(SP_MENU).length; drawText(g, 'SERVED ' + got + '/' + all + (pages > 1 ? '  P' + (pg + 1) + '/' + pages : ''), bx + bw - 6, by + bh - 19, got >= all ? '#ffd75e' : '#c8a8d8', { align: 'right' }); } drawText(g, 'STAR GOALS $' + SH.stars.join(' / $'), bx + 6, by + bh - 10, '#8aa88a');
    // shift list
    this.btn.begin(); const lx = Math.max(bx + bw + 10, VW - s.r - 190), lw = VW - s.r - 6 - lx, ly0 = s.t + 16, lh = VH - ly0 - s.b - 26, rh = Math.max(16, Math.min(19, Math.floor(lh / SP_SHIFTS.length)));
    // more shifts than fit (one per menu section): a window that scrolls with PREV / MORE, always showing the selected shift
    const fitAll = Math.floor(lh / rh) >= SP_SHIFTS.length, vis = fitAll ? SP_SHIFTS.length : Math.floor(lh / rh) - 1; this.vis = vis; const iSel = SP_SHIFTS.findIndex(x => x.id === this.sel);
    if (this.off === undefined) this.off = Math.max(0, iSel - vis + 1); this.off = clamp(this.off, 0, Math.max(0, SP_SHIFTS.length - vis)); const off = this.off, rows = SP_SHIFTS.slice(off, off + vis);
    if (!fitAll) { const hw = Math.floor((lw - 4) / 2), yb = ly0 + vis * rh; if (off > 0) this.btn.add('lup', lx, yb, hw, rh - 2, 'PREV', { small: true, icon: 'back' }); if (off + vis < SP_SHIFTS.length) this.btn.add('ldn', lx + hw + 4, yb, hw, rh - 2, 'MORE (' + (SP_SHIFTS.length - off - vis) + ')', { small: true, icon: 'play' }); }
    rows.forEach((x, i) => { const open = spUnlocked(P, x.id), n = SP.stars[x.id] || 0; const lab = x.name; this.btn.add('sh_' + x.id, lx, ly0 + i * rh, lw, rh - 2, lab, { small: true, align: 'left', reserveR: open ? 38 : 0, icon: open ? (x.id === this.sel ? 'star' : 'play') : 'lock', color: !open ? '#8a7a90' : x.id === this.sel ? '#ffd75e' : '#fff0d8' }); });
    this.btn.add('back', s.l + 6, VH - s.b - 22, 58, 16, 'BACK', { small: true, icon: 'back' });
    if (this.host()) this.btn.add('start', bx + bw - 96, VH - s.b - 24, 100, 18, 'START SHIFT', { icon: 'play', color: '#ffd75e' });
    if (a.mode === 'solo') { const hw = Math.floor((lw - 4) / 2); this.btn.add('role', lx, VH - s.b - 22, hw, 16, a.spartRole ? 'YOU: LINE' : 'YOU: PREP', { small: true, icon: 'swap' }); this.btn.add('together', lx + hw + 4, VH - s.b - 22, hw, 16, 'COOK ONLINE', { small: true, icon: 'people' }); }
    this.btn.draw(g, this.t); rows.forEach((x, i) => { if (!spUnlocked(P, x.id)) return; const n = SP.stars[x.id] || 0; for (let k = 0; k < 3; k++) g.drawImage(icon('star', k < n ? '#ffd23a' : '#8a7a90', k < n ? '#fff6c0' : '#5a4a60'), lx + lw - 3 - 37 + k * 12, ly0 + i * rh + Math.round((rh - 2 - 2) / 2) - 6); });
    if (!this.host()) drawText(g, 'Your partner is picking the shift...', bx + bw / 2, VH - s.b - 18, '#fff6e0', { align: 'center', outline: '#1a1220' });
    drawText(g, 'Shifts: ' + (SP.shifts || 0), VW - s.r - 4, 4, '#8a7a90', { align: 'right' }); }
}
