import { OLD_LADY } from './names.js';
// Two-phone co-op side games. Every game is built for two separate devices online:
// each phone reads only its own touches, the host runs the shared state and the guest mirrors it.
// In practice mode (one player, no friend online) a gentle AI partner fills the empty seat.
import { Audio } from './audio.js';
import { Input } from './input.js';
import { Net } from './net.js';
import { drawText, wrapText, textWidth, fitText } from './font.js';
import { clamp, rng, hashStr } from './util.js';
import { buildBackground, drawBackground } from './art.js';
import { icon } from './icons.js';
import { drawClub, drawFan, drawTable } from './brewhaha.js';
import { drawDog } from './companions.js';
import { HEROES, NPCS, buildHero, buildNPC } from './chars.js';
import { JEWEL_CHARMS } from './caps.js';
import { makeStreetcar } from './streetcar.js';
import { makeSandwich } from './sandwich.js';
import { makeViolin } from './violin.js';
import { rollBark } from './barks.js';
import { Cinema } from './cinema.js';
import { spartPlus } from './spart_plus.js';
import { makeSplitPaths } from './splitpaths.js';
import { makeOnlyUp } from './climb.js';
import { makeKayak } from './kayak.js';
import { makePassport } from './passport.js';
import { makeRing } from './ring.js';
import { LEVEL_KEEPS } from './keepsakes.js';
import { SP_ING, SP_DISHES, SP_SECTIONS, SP_SHIFT_DEFS, SP_STORY_DEF, PAN_TOPS, dishNeeds } from './spart_menu.js';

const INK = '#1a1220', CREAM = '#fff6e0', GOLD = '#ffd75e';
function box(g, x, y, w, h, col = '#2a1e3a', edge = '#4a3a66') { g.fillStyle = INK; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = col; g.fillRect(x, y, w, h); g.fillStyle = edge; g.fillRect(x, y, w, 1); }
function disc(g, cx, cy, r, col) { g.fillStyle = col; for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1); } }
function ring(g, cx, cy, r, col) { g.fillStyle = col; for (let a = 0; a < 64; a++) { const t = a / 64 * Math.PI * 2; g.fillRect(Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r), 2, 2); } }

class Duo {
  constructor(app, def) {
    this.app = app; this.def = def; this.t = 0; this.pt = 0; this.phase = 'intro'; this.rdy = [false, false]; this.cd = 0; this.netAcc = 0;
    this.prevPtr = new Set(); Input.downs.length = 0; this.inbox = { n: 0, ev: [], h: false, x: null, y: null }; this.pend = { n: 0, ev: [] }; this.res = null; this.doneT = 0; this.parts = []; this.shakeT = 0;
    this.bg = def.bg ? buildBackground(def.bg, app.VH) : null;
    Input.padMode = false; Input.btnDown = {}; Input.stick = null;
    if (app.setGray) app.setGray(app.cur && app.grayAt ? app.grayAt(app.cur.ci, app.cur.si) : 0); // gray hair of this moment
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
    const dn = Input.downs.splice(0); const seen = new Set(dn.map(d => d.id)); for (const d of dn) presses.push({ x: d.x, y: d.y }); for (const [id, p] of ents) if (!this.prevPtr.has(id) && !seen.has(id)) presses.push({ x: p.x, y: p.y });
    this.prevPtr = new Set(ents.map(e => e[0]));
    let n = presses.length; if (Input.keyPressed('Space', 'KeyZ', 'Enter')) n++;
    const last = ents.length ? ents[ents.length - 1][1] : null;
    return { n, presses, ptrs: ents.map(e => e[1]), h: ents.length > 0 || Input.keys.has('Space') || Input.keys.has('KeyZ'), x: last ? last.x : null, y: last ? last.y : null };
  }
  update(dt) {
    if (!this.born) this.born = Date.now();
    this.t += dt; const inp = this.readInput(); Input.consumeTaps();
    if (this.shakeT > 0) this.shakeT -= dt;
    if (this.phase === 'intro') {
      if (inp.n && !this.rdy[this.me] && this.t > 0.4 && !(this.introTap && this.introTap(inp))) { this.rdy[this.me] = true; Audio.sfx('confirm'); if (!this.host) Net.send({ t: 'mg', e: 'rdy' }, true); }
      if (this.host && !this.aiOn && this.t > Math.max(75, this.introWall ? this.introWall() - 10 : 0) && this.rdy[0]) this.rdy[1] = true; // a silent friend never holds the game hostage
      if (this.host && this.aiOn && this.t > 0.9) this.rdy[1] = true;
      if (this.host && this.rdy[0] && this.rdy[1]) { this.phase = 'count'; this.cd = 3; this.lastCd = 4; }
    } else if (this.phase === 'count') {
      this.cd -= dt; const c = Math.ceil(this.cd); if (c !== this.lastCd && c > 0) { this.lastCd = c; Audio.sfx('select'); }
      if (this.host && this.cd <= 0) { this.phase = 'play'; this.pt = 0; this.wall0 = Date.now(); this._started = true; Audio.sfx('confirm'); this.start(); }
    } else if (this.phase === 'play') {
      this.pt += dt;
      if (this.wallCheck()) return;
      const mine = this.local(inp, dt) || { n: 0, ev: [] }; mine.ev = mine.ev || [];
      if (this.host) { const other = this.aiOn ? (this.ai(dt) || { n: 0, ev: [] }) : this.takeInbox(); other.ev = other.ev || []; const ins = []; ins[this.me] = mine; ins[this.them] = other; if (this.phase === 'play') this.sim(dt, ins); if (this.phase === 'play' && this.def.maxT !== 0 && this.pt > (this.def.maxT || 180)) this.finish({ title: 'Close enough.', text: 'Some things you just keep doing together until they are done. That counts.', key: this.def.key }); }
      else { this.pend.n += mine.n || 0; this.pend.ev.push(...mine.ev); this.pend.h = mine.h; this.pend.x = mine.x; this.pend.y = mine.y; }
    } else if (this.phase === 'together') {
      this.togStep(dt, inp);
    } else if (this.phase === 'done') {
      this.doneT += dt;
      if (this.host && !this.fin && ((this.doneT > 3 && inp.n) || this.doneT > 8)) { this.fin = true; this.app.miniDone(this.def.id, this.res || {}); }
    }
    this.netAcc += dt;
    if (this.online && this.netAcc >= 0.05) {
      this.netAcc = 0;
      if (this.host) Net.send({ t: 'mg', e: 'st', ts: Math.round(Net.now()), ph: this.phase, cd: +this.cd.toFixed(2), rdy: this.rdy, pt: +this.pt.toFixed(3), res: this.res, d: this.pack(), tg: this.tog ? [+this.tog.t.toFixed(2), +this.tog.tap[0].toFixed(2), +this.tog.tap[1].toFixed(2)] : null });
      else if (this.phase === 'play' && (this.pend.n || this.pend.ev.length || this.pend.h !== this.sentH || this.pend.x !== this.sentX || this.pend.y !== this.sentY || this.netKeep++ > 4)) {
        Net.send({ t: 'mg', e: 'in', n: this.pend.n, h: this.pend.h, x: this.pend.x, y: this.pend.y, ev: this.pend.ev }); this.sentH = this.pend.h; this.sentX = this.pend.x; this.sentY = this.pend.y; this.netKeep = 0; this.pend = { n: 0, ev: [] };
      }
    }
    for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; p.life -= dt; } this.parts = this.parts.filter(p => p.life > 0);
    this.after(dt);
  }
  onNet(m) {
    if (m.t !== 'mg') return;
    this.hearAt = performance.now();
    if (this.host) {
      if (m.e === 'rdy') this.rdy[1] = true;
      if (m.e === 'tt' && this.tog && this.tog.tap[1] < 0) this.tog.tap[1] = this.tog.t;
      if (m.e === 'in') { this.inbox.n += m.n || 0; if (m.ev) this.inbox.ev.push(...m.ev); this.inbox.h = m.h; this.inbox.x = m.x; this.inbox.y = m.y; }
    } else if (m.e === 'st') {
      // shared clock: the host's pt as of *now* (its send time + one-way delay measured on the server clock), so both phones'
      // song/timing positions line up; each phone judges its own taps against its own pt/audio, so the guest is never late.
      const lag = m.ts && Net.synced ? Math.max(0, Math.min(1, (Net.now() - m.ts) / 1000)) : 0, hpt = m.pt + lag;
      const prev = this.phase; this.phase = m.ph; this.cd = Math.max(0, m.cd - lag); this.rdy = m.rdy; this.res = m.res;
      if (prev !== 'play' && m.ph === 'play') { this.pt = hpt; this.start(); }
      if (prev === 'play' && m.ph === 'done') Audio.sfx('clear');
      if (m.ph === 'play') { this.ptErr = this.pt - hpt; if (Math.abs(this.ptErr) > 0.3) this.pt = hpt; }
      this.unpack(m.d || []);
      if (m.tg) { const mine = this.tog && this.tog.tap[this.me] >= 0 ? this.tog.tap[this.me] : -1; this.tog = this.tog || { res: null, tap: [-1, -1] }; this.tog.t = m.tg[0]; this.tog.tap = [m.tg[1], m.tg[2]]; if (mine >= 0 && this.tog.tap[this.me] < 0) this.tog.tap[this.me] = mine; }
    }
  }
  takeInbox() { const i = this.inbox; this.inbox = { n: 0, ev: [], h: i.h, x: i.x, y: i.y }; return i; }
  wallLimit() { const t = this.def.maxT === 0 ? (this.dur || 180) : (this.def.maxT || 180); return t + 25; }
  wallCheck() {
    if (!this.host) return false;
    const now = Date.now();
    if (!this.born) this.born = now;
    const age = (now - this.born) / 1000;
    // intro/count must not wait on a crawling rAF clock or a silent friend: after 20s wall, both are ready and play starts
    if (this.phase === 'intro' || this.phase === 'count') {
      const iw = this.introWall ? this.introWall() : 20; // a mini with a long tutorial (Spartaints) gets longer before the wall clock starts it
      if (age > iw) { this.rdy[0] = this.rdy[1] = true; if (this.phase === 'intro') { this.phase = 'count'; this.cd = 0; } }
      if (age > iw + 4 && this.phase !== 'play') { this.phase = 'play'; this.pt = this.pt || 0; this.wall0 = this.wall0 || now; if (!this._started) { this._started = true; Audio.sfx('confirm'); this.start(); } }
      return false;
    }
    if (this.phase === 'play') {
      if (!this.wall0) this.wall0 = this.born;
      // cap from play start AND from scene birth, so a long intro cannot eat the whole budget
      if ((now - this.wall0) / 1000 <= this.wallLimit() && age <= this.wallLimit() + 25) return false;
      this.finish2({ title: 'Close enough.', text: 'Some things you just keep doing together until they are done. That counts.', key: this.def.key }); // forced end skips the high-five beat
    } else if (this.phase === 'together' && this.tog && now - (this.tog.wall || now) > 8000) { this.finish2(this.tog.res || {}); // the beat never waits on a frozen rAF
    } else if (this.phase === 'done' && !this.fin && this.host && (this.doneT > 8 || now - (this.doneWall || (this.doneWall = now)) > 9000)) { this.fin = true; this.app.miniDone(this.def.id, this.res || {}); return true; } // wall clock too: a frozen rAF can't strand the results card
    else return false;
    if (this.online) Net.send({ t: 'mg', e: 'st', ts: Math.round(Net.now()), ph: this.phase, cd: 0, rdy: this.rdy, pt: +this.pt.toFixed(3), res: this.res, d: this.pack() });
    return true;
  }
  // 6: every mini ends on a short "together" beat: both phones tap at the same moment (a high-five). Never a fail: 5 s and it moves on.
  finish(res) {
    if (this.phase === 'done' || this.phase === 'together') return;
    if (!this.def.noTogether && !this.tog && this.phase === 'play' && this.host !== false) { this.tog = { res, t: 0, tap: [-1, -1], ok: false, wall: Date.now() }; this.phase = 'together'; Audio.sfx('select'); return; }
    this.finish2(res);
  }
  togStep(dt, inp) {
    const g = this.tog; if (!g) return; g.t += dt;
    if (inp.n && g.tap[this.me] < 0) { g.tap[this.me] = g.t; Audio.sfx('point'); if (!this.host) Net.send({ t: 'mg', e: 'tt' }, true); }
    if (!this.host) return;
    if (this.aiOn && g.tap[this.me] >= 0 && g.tap[this.them] < 0 && g.t - g.tap[this.me] > 0.12) g.tap[this.them] = g.t;
    const both = g.tap[0] >= 0 && g.tap[1] >= 0;
    if (both && !g.ok) { g.ok = true; g.okT = g.t; Audio.sfx('pv'); this.confetti(this.VW / 2, this.VH / 2 - 10, 30); }
    if (both && g.t - g.okT > 0.9) { const r = { ...g.res }; r.text = (r.text || '') + ' High five.'; this.finish2(r); }
    else if (g.t > 5) this.finish2(g.res);
  }
  finish2(res) { if (res && this.host !== false && !res.bark && (res.lose || (res.winner && res.winner !== 'james' && res.winner !== 'tie')) && this.app.chars.includes('james')) { const line = rollBark(this.app); if (line) res.bark = line; } this.res = res; this.phase = 'done'; this.doneT = 0; Audio.sfx('clear'); this.confetti(this.VW / 2, this.VH / 2, 40); }
  confetti(x, y, n) { const cols = ['#ff7a9a', GOLD, '#7affd0', '#9ad0ff', CREAM]; for (let i = 0; i < n; i++) this.parts.push({ x, y, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 140 - 20, g: 200, life: 1 + Math.random(), c: cols[i % cols.length] }); }
  start() {} local() { return { n: 0, ev: [] }; } ai() { return { n: 0, ev: [] }; } sim() {} after() {} pack() { return []; } unpack() {} drawScene() {}
  draw(g) {
    const VW = this.VW, VH = this.VH, s = this.safe;
    g.save(); if (this.shakeT > 0) g.translate(Math.round((Math.random() - 0.5) * 4), Math.round((Math.random() - 0.5) * 3));
    this.drawScene(g); g.restore();
    for (const p of this.parts) { g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); }
    if ((this.phase === 'play' || this.phase === 'count') && !this.def.noTitle) drawText(g, this.def.title, VW / 2, s.t + 4, '#7affd0', { align: 'center', outline: INK });
    if (this.phase === 'intro') this.drawIntro(g);
    if (this.phase === 'count') { const c = Math.max(1, Math.ceil(this.cd)); drawText(g, '' + c, VW / 2, VH / 2 - 14, GOLD, { align: 'center', scale: 4, outline: INK }); }
    if (this.online && this.phase === 'play') {
      const quiet = (performance.now() - (this.hearAt || this.wall0 || this.t * 1000)) / 1000;
      if (!Net.peer || quiet > 2.5) {
        const msg = !Net.peer ? 'Friend dropped out. A practice partner is filling in.' : 'Waiting for your friend...';
        drawText(g, msg, VW / 2, VH - s.b - 8, '#ffd76a', { align: 'center', outline: INK });
      }
    }
    if (this.phase === 'together' && this.tog) this.drawTogether(g);
    if (this.phase === 'done' && this.res) {
      const w = Math.min(VW - 40, 300); const lines = wrapText(this.res.text || '', w - 16); const h = 36 + lines.length * 10; const x = (VW - w) / 2, y = Math.round(VH / 2 - h / 2);
      box(g, x, y, w, h, '#2a1e3a'); drawText(g, this.res.title || 'Done!', VW / 2, y + 6, GOLD, { align: 'center', scale: 2, outline: INK });
      lines.forEach((l, i) => drawText(g, l, VW / 2, y + 26 + i * 10, CREAM, { align: 'center' }));
      if (this.res.bark) { const bw = textWidth(this.res.bark) + 12, bx = Math.round(VW / 2 - bw / 2), by = y + h + 6; box(g, bx, by, bw, 14, '#fff6e0'); g.fillStyle = '#fff6e0'; g.fillRect(bx + 10, by - 3, 4, 3); drawText(g, this.res.bark, VW / 2, by + 3, INK, { align: 'center' }); drawText(g, 'JAMES', bx - 4, by + 3, '#5cc9b8', { align: 'right', outline: INK }); }
      if (this.doneT > 3) drawText(g, this.host ? 'Tap to continue' : 'Waiting for your friend...', VW / 2, y + h + 6, '#c8b8d0', { align: 'center', outline: INK });
    }
  }
  drawTogether(g) {
    const VW = this.VW, VH = this.VH, gt = this.tog, t = this.t, both = gt.tap[0] >= 0 && gt.tap[1] >= 0;
    g.globalAlpha = 0.6; g.fillStyle = '#140c1c'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1;
    const cy = Math.round(VH / 2 + 6);
    { const pw = Math.min(VW - 40, 330), px = Math.round(VW / 2 - pw / 2), py = cy - 70; box(g, px, py, pw, 104, '#221830'); } // own card: the beat never sits on top of scene text
    // two hands sliding in from each side; they meet in the middle when both have tapped
    for (const i of [0, 1]) { const side = i === 0 ? -1 : 1, tapped = gt.tap[i] >= 0, x = Math.round(VW / 2 + side * (tapped ? (both ? 9 : 22) : 60)), col = this.col(i);
      g.fillStyle = INK; g.fillRect(x - 8, cy - 12, 16, 22); g.fillStyle = col; g.fillRect(x - 7, cy - 11, 14, 20); g.fillStyle = '#ffe0c8'; g.fillRect(x - 6, cy - 18, 12, 9); for (let f = 0; f < 4; f++) g.fillRect(x - 6 + f * 3, cy - 24, 2, 7);
      if (!both) drawText(g, tapped ? 'READY' : (i === this.me ? 'TAP!' : (this.online ? '...' : '')), x, cy + 14, tapped ? '#7affb0' : GOLD, { align: 'center', outline: INK }); }
    if (both) { g.fillStyle = '#ffffff'; for (let r = 0; r < 6; r++) { const a = r * 1.047 + t * 2; g.fillRect(Math.round(VW / 2 + Math.cos(a) * 16), Math.round(cy - 14 + Math.sin(a) * 12), 2, 2); } }
    drawText(g, both ? 'TOGETHER!' : 'BOTH TAP TOGETHER!', VW / 2, cy - 52, both ? '#7affb0' : GOLD, { align: 'center', scale: 2, outline: INK });
  }
  drawIntro(g) {
    const VW = this.VW, VH = this.VH; g.globalAlpha = 0.55; g.fillStyle = '#140c1c'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1;
    const S = this.safe, aw = VW - S.l - S.r, w = Math.min(aw - 16, 320); const lines = []; for (const l of this.def.how) lines.push(...wrapText(l, w - 20));
    const lh = Math.max(8, Math.min(10, Math.floor((VH - S.t - S.b - 8 - 14 - 64) / Math.max(1, lines.length)))); const h = 64 + lines.length * lh; const x = Math.round(S.l + (aw - w) / 2), y = Math.max(S.t + 4, Math.round(S.t + (VH - S.t - S.b - h - 14) / 2)); const fit = (t) => fitText(t, aw - 8);
    box(g, x, y, w, h, '#2a1e3a'); drawText(g, fitText(this.def.title, w - 12, 2), x + w / 2, y + 6, GOLD, { align: 'center', scale: 2, outline: INK });
    if (this.def.sub) drawText(g, fitText(this.def.sub, w - 12), x + w / 2, y + 24, '#c8b8d0', { align: 'center' });
    lines.forEach((l, i) => drawText(g, l, x + 10, y + 36 + i * lh, CREAM));
    const fy = y + h - 18;
    [0, 1].forEach(i => { const fx = Math.round(x + w / 2) + (i === 0 ? -100 : 14); this.face(g, i, fx, fy - 2); const ok = this.rdy[i]; const meTxt = i === this.me ? (ok ? 'READY!' : 'TAP TO READY') : (ok ? 'READY!' : (this.online && !Net.peer ? 'offline' : 'waiting...')); drawText(g, meTxt, fx + 15, fy, ok ? '#7affb0' : (i === this.me && Math.floor(this.t * 3) % 2 ? GOLD : '#c8b8d0')); });
    if (this.online && !Net.peer) drawText(g, fit('Friend offline: a practice partner fills in.'), x + w / 2, y + h + 5, '#c8b8d0', { align: 'center', outline: INK });
    else if (!this.online) drawText(g, fit('Practice mode: an AI friend plays the other phone.'), x + w / 2, y + h + 5, '#c8b8d0', { align: 'center', outline: INK });
  }
}

// ---------------------------------------------------------------- 1. Tug of war over the last chip (Puerta Vallarta)
class Tug extends Duo {
  // 12: tap to pull. Once each: hold your thumb down and let go = a FAKE PULL (the other side flinches, their taps miss for 0.8 s).
  // Dead even at the buzzer (within a hair) = they split it: one shared bite.
  init() { this.r = 0; this.pulse = [0, 0]; this.cnt = [0, 0]; this.dur = 16; this.fakes = [1, 1]; this.flinch = [0, 0]; this.fakeT = [0, 0]; this.hold0 = -1; }
  local(inp) {
    const ev = [];
    if (inp.h && this.hold0 < 0) this.hold0 = this.pt;
    if (!inp.h && this.hold0 >= 0) { if (this.pt - this.hold0 > 0.45 && this.fakes[this.me] > 0) ev.push('fake'); this.hold0 = -1; }
    if (inp.n) { this.pulse[this.me] = 0.15; Audio.sfx('point', 1 + Math.random() * 0.2); }
    return { n: inp.n, ev };
  }
  ai(dt) { const rate = this.r > 0.4 ? 4.5 : this.r < -0.4 ? 8.5 : 6.8; const ev = []; const i = this.them; if (this.fakes[i] > 0 && this.pt > 6 && (i === 1 ? this.r < -0.35 : this.r > 0.35)) ev.push('fake'); return { n: this.flinch[i] <= 0 && Math.random() < rate * dt ? 1 : 0, ev }; }
  sim(dt, ins) {
    for (const i of [0, 1]) {
      if (ins[i].ev.includes('fake') && this.fakes[i] > 0) { this.fakes[i]--; this.flinch[1 - i] = 0.8; this.fakeT[i] = 1; this.shakeT = 0.25; Audio.sfx('pv'); this.r = clamp(this.r + (i === 1 ? 0.08 : -0.08), -1, 1); }
      if (this.flinch[i] > 0) ins[i].n = 0;
      if (ins[i].n) { this.cnt[i] += ins[i].n; this.pulse[i] = 0.15; }
    }
    this.r = clamp(this.r + ((ins[1].n || 0) - (ins[0].n || 0)) * 0.03, -1, 1);
    if (Math.abs(this.r) >= 1 || this.pt >= this.dur) {
      const even = Math.abs(this.r) < 0.1, w = even ? -1 : this.r < 0 ? 0 : 1; Audio.sfx('pv');
      this.finish(even ? { title: 'Shared bite.', text: 'Nobody lets go, so they split it: one chip, two bites, foreheads almost touching. Lupe sighs and drops a fresh basket on the table. "On the house. Again."', winner: 'tie' }
        : { title: this.name(w) + ' gets the last chip!', text: 'Then Lupe drops a fresh basket on the table. "On the house. Again." Everybody wins at Puerta Vallarta.', winner: this.app.chars[w] });
    }
  }
  after(dt) { this.pulse = this.pulse.map(p => Math.max(0, p - dt)); this.flinch = this.flinch.map(p => Math.max(0, p - dt)); this.fakeT = this.fakeT.map(p => Math.max(0, p - dt)); }
  pack() { return [+this.r.toFixed(3), this.cnt[0], this.cnt[1], this.fakes[0], this.fakes[1]]; }
  unpack(d) { if (d[1] > this.cnt[0]) this.pulse[0] = 0.15; if (d[2] > this.cnt[1]) this.pulse[1] = 0.15; this.r = d[0]; this.cnt = [d[1], d[2]]; for (const i of [0, 1]) if (d[3 + i] != null && d[3 + i] < this.fakes[i]) { this.fakes[i] = d[3 + i]; this.fakeT[i] = 1; this.flinch[1 - i] = 0.8; this.shakeT = 0.25; } }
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
    [0, 1].forEach(i => { const x = i === 0 ? this.safe.l + 8 : VW - this.safe.r - 8; drawText(g, this.name(i) + ' ' + this.cnt[i], x, this.safe.t + 16, this.col(i), { align: i ? 'right' : 'left', outline: INK });
      if (this.fakeT[i] > 0) drawText(g, 'FAKE!', bx + (i ? 34 : -34), ty - 40 - (1 - this.fakeT[i]) * 8, GOLD, { align: 'center', scale: 2, outline: INK });
      if (this.flinch[i] > 0) drawText(g, '!?', bx + (i ? 34 : -34), ty - 34, CREAM, { align: 'center', outline: INK }); });
    if (this.phase === 'play' && this.fakes[this.me] > 0) drawText(g, 'hold + let go = fake pull (once)', VW / 2, VH - this.safe.b - 10, '#7a2a1a', { align: 'center' });
  }
}

// ---------------------------------------------------------------- 2. Hold On (RETIRED: replaced by Only Up, climb.js; kept for reference)
class Hold extends Duo {
  init() { this.prog = 0; this.grip = [0.6, 0.6]; this.inside = [false, false]; this.aiSlip = 0; }
  tgt(i) { const VW = this.VW, VH = this.VH; const k = clamp(this.pt / 14, 0.15, 1); const sp = 0.55 + i * 0.17 + this.pt * 0.008;
    return { x: VW / 2 + Math.sin(this.pt * sp + i * 2.1) * VW * 0.3 * k, y: VH * 0.56 + Math.cos(this.pt * (sp + 0.21) + i) * VH * 0.2 * k, r: Math.round(clamp(24 - this.pt * 0.25, 15, 24)) }; }
  local(inp) { const T = this.tgt(this.me); let ins = Input.keys.has('Space') || Input.keys.has('KeyZ'); for (const p of inp.ptrs) if (Math.hypot(p.x - T.x, p.y - T.y) < T.r * 1.3) ins = true; this.inside[this.me] = ins; return { h: ins }; }
  ai(dt) { this.aiSlip -= dt; if (this.aiSlip < -2 && Math.random() < dt * 0.25) this.aiSlip = 0.6; return { h: this.aiSlip <= 0 }; }
  sim(dt, ins) {
    for (const i of [0, 1]) { const h = !!ins[i].h; this.inside[i] = h; this.grip[i] = clamp(this.grip[i] + (h ? 0.7 : -0.8) * dt, 0, 1); }
    const prev = this.prog;
    const assist = Math.max(0, this.pt - 45) / 30; if (this.grip[0] > 0.3 && this.grip[1] > 0.3) this.prog += dt * 0.05 * (1 + assist); else if (this.grip[0] === 0 || this.grip[1] === 0) this.prog = Math.max(0, this.prog - dt * 0.05 / (1 + assist * 3)); else if (assist > 0) this.prog += dt * 0.012 * assist;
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
  get I() { return this.def.ings || INGS; }
  get D() { return this.def.dishes || DISHES; }
  init() { const r = rng(hashStr(this.def.seed || 'pv-kitchen')); this.orders = []; for (let k = 0; k < 30; k++) { const len = 3 + Math.min(2, Math.floor(k / 3)); const seq = []; let last = -1; for (let j = 0; j < len; j++) { let side = j === 0 ? r.int(0, 1) : (r.int(0, 3) === 0 ? last : 1 - last); const ing = side * 4 + r.int(0, 3); if (seq.includes(ing)) { j--; continue; } seq.push(ing); last = side; } this.orders.push({ dish: this.D[k % this.D.length], seq }); } this.k = 0; this.j = 0; this.plates = 0; this.miss = 0; this.dur = 70; this.splat = 0; this.aiWait = 0; this.pressFx = -1; this.pressT = 0; }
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
    if (this.pt >= this.dur || this.plates >= 12) { const p = this.plates; this.finish(this.def.endTitle ? { title: p >= 6 ? this.def.endTitle : 'Breakfast is served (eventually)', text: p + ' sandwiches, ' + this.miss + ' on the floor. ' + this.def.endText, plates: p, key: this.def.key } : { title: p >= 8 ? 'Kitchen legends!' : p >= 4 ? 'Shift complete' : 'Rough first shift', text: p + ' plates out, ' + this.miss + ' on the floor. Lupe hands you both an apron: "Come back tomorrow. That\'s how getting back up works. One plate at a time."', plates: p }); }
  }
  after(dt) { this.pressT = Math.max(0, this.pressT - dt); }
  pack() { return [this.k, this.j, this.plates, this.miss, +this.splat.toFixed(2)]; }
  unpack(d) { if (d[2] > this.plates) this.confetti(this.VW / 2, this.VH * 0.45, 14); if (d[3] > this.miss) this.shakeT = 0.25; [this.k, this.j, this.plates, this.miss, this.splat] = d; }
  chip(g, ing, x, y, w, h, hi) { const I = this.I[ing]; box(g, x, y, w, h, hi ? '#5a3a2a' : '#3a2a22', hi ? GOLD : '#6a4a3a'); disc(g, x + 12, y + h / 2, Math.min(8, h / 2 - 3), I.d); disc(g, x + 12, y + h / 2 - 1, Math.min(7, h / 2 - 4), I.c); drawText(g, I.n, x + 23, y + h / 2 - 3, CREAM); }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, s = this.safe, t = this.t;
    for (let y = 0; y < VH; y += 8) for (let x = 0; x < VW; x += 8) { g.fillStyle = ((x + y) / 8) % 2 ? '#e8d8b8' : '#d8e8e0'; g.fillRect(x, y, 8, 8); }
    g.fillStyle = '#b8582a'; g.fillRect(0, VH * 0.52, VW, 6); g.fillStyle = '#8a8a96'; g.fillRect(0, VH * 0.52 + 6, VW, VH);
    const o = this.orders[this.k] || this.orders[0]; const tw = Math.min(VW - 120, 60 + o.seq.length * 44), tx = Math.round(VW / 2 - tw / 2), ty = s.t + 16;
    g.fillStyle = CREAM; g.fillRect(tx, ty, tw, 34); g.fillStyle = '#d8ccb0'; g.fillRect(tx, ty + 33, tw, 2); drawText(g, 'ORDER #' + (this.k + 1) + ': ' + o.dish.toUpperCase(), tx + 4, ty + 3, '#7a2a1a');
    o.seq.forEach((ing, j) => { const x = tx + 6 + j * 44, y = ty + 13; const owner = ing < 4 ? 0 : 1; const done = j < this.j, cur = j === this.j; g.globalAlpha = done ? 0.4 : 1; disc(g, x + 6, y + 8, 6, this.I[ing].d); disc(g, x + 6, y + 7, 5, this.I[ing].c); this.face(g, owner, x + 14, y + 2); g.globalAlpha = 1; if (done) g.drawImage(icon('check', '#4ac04a', '#ffffff'), x, y + 2); if (cur && Math.floor(t * 4) % 2) { g.fillStyle = '#ff5a3a'; g.fillRect(x - 2, y + 17, 32, 2); } });
    const px = VW / 2, py = Math.round(VH * 0.47); disc(g, px, py, 22, '#f4efe6'); disc(g, px, py - 1, 18, '#ffffff');
    if (this.splat > 0) { for (let i = 0; i < 8; i++) disc(g, px + Math.cos(i) * 14, py + Math.sin(i * 1.7) * 8, 4, '#a85a3a'); drawText(g, 'SPLAT! Start over', px, py + 26, '#e83a3a', { align: 'center', outline: INK }); }
    else for (let j = 0; j < this.j; j++) { const ing = o.seq[j]; disc(g, px - 6 + (j % 3) * 6, py - j * 3, 8 - j, this.I[ing].c); }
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
    if (jump && R.y >= 0 && R.stun <= 0) { R.vy = -330; /* silent jump (Jim t181u) */ }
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
    else if (this.pt >= this.dur) this.finish({ lose: true, title: 'He slipped away...', text: '...straight into Officer Ruiz, who was waiting at the bottom of the fire escape. "Teamwork includes me, you know."', caught: false });
  }
  pack() { const r = this.run; return [r[0].x, r[0].y, r[0].stun > 0 ? 1 : 0, r[1].x, r[1].y, r[1].stun > 0 ? 1 : 0].map(v => Math.round(v * 10) / 10); }
  unpack(d) { const o = this.them; this.run[o].x = d[o * 3]; this.run[o].y = d[o * 3 + 1]; this.run[o].stun = d[o * 3 + 2] ? 0.1 : 0; }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, s = this.safe, t = this.t; const meX = this.run[this.me].x; drawBackground(g, this.bg, meX * 0.5, 0, VW, VH, t);
    const top = s.t + 28, laneH = Math.floor((VH - top - s.b) / 2), HX = Math.max(84, s.l + 60); /* polish: clear of the HOLD button */
    [0, 1].forEach(i => {
      const R = this.run[i]; const y0 = top + i * laneH, gy = y0 + laneH - 16; const cam = R.x - HX; g.save(); g.beginPath(); g.rect(0, y0, VW, laneH); g.clip();
      g.fillStyle = i === this.me ? 'rgba(255,215,94,0.06)' : 'rgba(0,0,0,0)'; g.fillRect(0, y0, VW, laneH);
      const gaps = this.obs[i].filter(o => o.type === 'gap');
      for (const o of gaps) { const x = Math.round(o.x - cam); if (x > VW || x + o.w < 0) continue; g.fillStyle = '#120e1e'; g.fillRect(x, gy, o.w, VH); g.fillStyle = '#2a2440'; for (let k = 0; k < 3; k++) g.fillRect(x + 3, gy + 8 + k * 9, o.w - 6, 1); g.fillStyle = '#3a3458'; g.fillRect(x + 4, gy + 6, 1, 30); g.fillRect(x + o.w - 5, gy + 6, 1, 30); } /* the alley below each gap, fire escape and all */
      g.fillStyle = 'rgba(255,255,255,0.12)'; for (let k = 0; k < 5; k++) { const ly = y0 + 10 + ((k * 23) % Math.max(10, laneH - 30)); g.fillRect(Math.round(VW - ((R.x * 1.6 + k * 97) % (VW + 40))), ly, 14, 1); } /* speed lines */
      for (let x = 0; x < VW; x += 2) { const wx = x + cam; if (gaps.some(o => wx > o.x && wx < o.x + o.w)) continue; g.fillStyle = '#3a3458'; g.fillRect(x, gy, 2, VH); g.fillStyle = '#8a80b0'; g.fillRect(x, gy, 2, 2); g.fillStyle = '#5a5280'; g.fillRect(x, gy + 2, 2, 2); if (Math.floor(wx / 14) % 3 === 0 && (Math.floor(wx) % 14) < 2) { g.fillStyle = '#ffd75e'; g.fillRect(x, gy + 6, 2, 3); } }
      for (const o of this.obs[i]) if (o.type === 'box') { const x = Math.round(o.x - cam); if (x < -20 || x > VW) continue; g.fillStyle = INK; g.fillRect(x - 1, gy - 15, o.w + 2, 15); g.fillStyle = '#8a8aa0'; g.fillRect(x, gy - 14, o.w, 14); g.fillStyle = '#5a5a70'; for (let k = 0; k < 3; k++) g.fillRect(x + 2, gy - 11 + k * 4, o.w - 4, 1); }
      const gx = Math.round(Math.min(this.goal - cam + 30, VW - 26 + Math.sin(t * 2 + i) * 4)); { const th = this.app.enemySprites.thug; const f = th[Math.floor(t * 8) % 2][1]; const far = this.goal - cam + 30 > VW; if (far) g.globalAlpha = 0.75; g.drawImage(f, gx - f.width / 2, gy - f.height - (far ? Math.abs(Math.round(Math.sin(t * 9) * 2)) : 0)); g.drawImage(icon('packet', '#c8a060', '#ffffff'), gx + 6, gy - 22); g.globalAlpha = 1; if (far) drawText(g, Math.max(0, Math.round((this.goal - R.x) / 20)) + 'm', gx, gy - f.height - 10, '#ff9a9a', { align: 'center', outline: INK }); } /* polish: the thief is always in view, running ahead */
      g.restore();
      const pose = R.stun > 0 ? 'hurt' : R.y < -1 ? (R.vy < 0 ? 'jump' : 'fall') : 'run';
      g.globalAlpha = R.stun > 0 && Math.floor(t * 20) % 2 ? 0.5 : 1; this.hero(g, i, pose, HX, gy + Math.round(R.y), false, 12); g.globalAlpha = 1;
      if (R.stun > 0) drawText(g, '!', HX + 10, gy + Math.round(R.y) - 26, '#ff7a7a', { outline: INK });
      drawText(g, i === this.me ? 'YOU' : this.name(i), HX - 16, Math.max(y0 + 3, gy + Math.round(R.y) - 14), this.col(i), { align: 'right', outline: INK }); g.fillStyle = INK; g.fillRect(0, y0 + laneH - 1, VW, 1);
    });
    const bx = s.l + 40, bw = VW - s.l - s.r - 80, by = s.t + 18; box(g, bx, by, bw, 4, INK); [0, 1].forEach(i => this.face(g, i, bx + bw * (this.run[i].x / this.goal) - 6, by - 4 + i * 2)); g.drawImage(icon('flag', '#ff7a7a', '#ffffff'), bx + bw + 4, by - 5);
    if (this.phase === 'play' && this.pt < 5) drawText(g, 'TAP to jump. He is caught only when you BOTH reach him.', VW / 2, VH / 2 - 3, CREAM, { align: 'center', outline: INK });
  }
}

// ---------------------------------------------------------------- 6. Night drive: one steers in the fog, the other reads the map
class Drive extends Duo {
  init() { const r = rng(hashStr(this.def.seed || 'drive-valley')); this.forks = []; for (let i = 0; i < 8; i++) this.forks.push({ d: 420 + i * 440, side: r.int(0, 1) ? 'R' : 'L' }); this.logs = []; for (let i = 0; i < 8; i++) for (let k = 0; k < 2; k++) this.logs.push({ d: 420 + i * 440 + 170 + k * 120, lane: r.int(-1, 1) }); this.end = this.forks[7].d + 380; this.d = 0; this.v = 95; this.carX = 0; this.call = null; this.callAge = 9; this.lost = 0; this.wrong = 0; this.bumps = 0; this.slow = 0; this.passed = new Set(); this.hitLogs = new Set(); }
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
    for (const f of this.forks) if (!this.passed.has(f.d) && this.d >= f.d + 120) { this.passed.add(f.d); const side = this.carX < 0 ? 'L' : 'R'; this.ff = this.ff || {}; if (side !== f.side && (this.ff[f.d] || 0) >= 2) { Audio.sfx('checkpoint'); this.toastT = 2; } else if (side !== f.side) { this.ff[f.d] = (this.ff[f.d] || 0) + 1; this.wrong++; this.lost = 2.2; this.d = f.d - 70; this.passed.delete(f.d); this.carX = 0; Audio.sfx('error'); } else Audio.sfx('checkpoint'); }
    for (const l of this.logs) if (!this.hitLogs.has(l.d) && Math.abs(this.d - l.d) < 6 && Math.abs(this.carX - l.lane * 26) < 14) { this.hitLogs.add(l.d); this.bumps++; this.slow = 1; this.shakeT = 0.3; Audio.sfx('crate'); }
    if (this.d >= this.end) this.finish(this.def.endTitle ? { title: this.def.endTitle, text: this.def.endText + ' ' + (this.wrong ? this.wrong + ' wrong turn' + (this.wrong > 1 ? 's' : '') + ' (the best stories).' : 'Not one wrong turn.'), key: this.def.key } : { title: 'The valley.', text: 'Dawn over green fields, an old road swallowed by flowers. ' + (this.wrong ? this.wrong + ' wrong turn' + (this.wrong > 1 ? 's' : '') + ', ' : 'Not one wrong turn, ') + 'and somehow the best drive of your lives.' });
  }
  after(dt) { this.callAge += dt; if (!this.host && this.phase === 'play' && this.lost <= 0) this.d += (this.slow > 0 ? 45 : this.v) * dt * 0.98; }
  pack() { return [Math.round(this.d), Math.round(this.carX), this.call || '', +this.callAge.toFixed(2), +this.lost.toFixed(2), this.wrong, +this.slow.toFixed(2)]; }
  unpack(d) { const wasDrv = this.driver() === this.me; if (Math.abs(this.d - d[0]) > 12 || d[4] > 0) this.d = d[0]; if (!wasDrv || d[4] > 0) this.carX = d[1]; if (d[2] && d[3] < this.callAge) { if (this.callAge > 0.5) Audio.sfx('honk'); this.call = d[2]; this.callAge = d[3]; } this.lost = d[4]; if (d[5] > this.wrong) Audio.sfx('error'); this.wrong = d[5]; if (d[6] > 0.9 && this.slow <= 0) this.shakeT = 0.3; this.slow = d[6]; }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, s = this.safe, t = this.t; const cx = VW / 2; const carY = VH - s.b - 34; const drvMe = this.driver() === this.me;
    g.fillStyle = this.def.ground || '#3a6a3a'; g.fillRect(0, 0, VW, VH);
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

// ---------------------------------------------------------------- 33. Road Trip: map reading + photo stops (not a Night Drive copy)
// Dusk in the desert to dawn on the Pacific. The NAVIGATOR has the paper map: it shows which road to take at each junction,
// and tapping CALL IT reads the name out on the driver's phone. The DRIVER sees only the green highway signs (names, no hints)
// and taps the top or bottom of the screen to pick the upper or lower road. Swap seats halfway.
// PHOTO STOPS: when a landmark rolls into frame, BOTH tap the camera together. Centered = a better photo for the shoebox.
const RT_J = [['ROUTE 66', 'I-40 EAST'], ['US-95 SOUTH', 'I-40 WEST'], ['CA-62 WEST', 'I-10 EAST'], ['I-10 WEST', 'CA-111'], ['CA-74', 'I-215 NORTH'], ['PCH 1 NORTH', 'I-5 SOUTH']];
const RT_LM = [['CADILLAC RANCH', 'cars'], ['THE ROUTE 66 SHIELD', 'shield'], ['A JOSHUA TREE AND THE MOON', 'joshua'], ['THE CABAZON DINOSAURS', 'dino'], ['THE PACIFIC AT DAWN', 'sea']];
const RT_SPD = 88, RT_GAP = 520;
class RoadTrip extends Duo {
  init() {
    const r = rng(hashStr('road-trip-2')); this.js = RT_J.map((n, i) => { const top = r() < 0.5 ? 0 : 1; return { d: 420 + i * RT_GAP, names: top ? [n[1], n[0]] : [n[0], n[1]], ok: top ? 1 : 0 }; });
    this.lms = RT_LM.map((l, i) => ({ d: 420 + i * RT_GAP + RT_GAP * 0.55 + (i === 4 ? 140 : 0), name: l[0], k: l[1] }));
    this.end = this.js[5].d + 520; this.d = 0; this.lane = 0; this.called = this.js.map(() => 0); this.jr = this.js.map(() => '.'); this.lost = 0; this.wrong = 0;
    this.snap = [-9, -9]; this.photos = this.lms.map(() => -1); this.flash = 0; this.callT = 0;
  }
  ji() { return this.js.findIndex((j, i) => this.jr[i] === '.' || this.d < j.d + 40); }
  driver() { const i = this.ji(); return (i < 0 ? 5 : i) < 3 ? 0 : 1; }
  vanX() { return Math.round(this.VW * 0.3); }
  lmX(l) { return this.vanX() + (l.d - this.d) * 1.0; }
  inFrame() { return this.lms.findIndex((l, i) => this.photos[i] < 0 && Math.abs(this.lmX(l) - this.VW * 0.5) < 70); }
  camBtn() { const s = this.safe; return { x: this.VW - s.r - 30, y: s.t + 44, r: 18 }; }
  callBtn() { const s = this.safe; return { x: this.VW - s.r - 66, y: this.VH - s.b - 24, w: 100, h: 18 }; }
  local(inp) {
    const ev = [], me = this.me, drv = this.driver() === me, cb = this.camBtn(), kb = this.callBtn();
    for (const pr of inp.presses) {
      if (Math.hypot(pr.x - cb.x, pr.y - cb.y) < cb.r + 8) { ev.push('p'); continue; }
      if (!drv) { if (pr.x > kb.x - kb.w / 2 - 6 && pr.y > kb.y - kb.h) ev.push('c'); continue; }
      ev.push(pr.y < this.VH * 0.55 ? 'U' : 'D');
    }
    if (Input.keyPressed('ArrowUp', 'KeyW') && drv) ev.push('U'); if (Input.keyPressed('ArrowDown', 'KeyS') && drv) ev.push('D');
    if (inp.n > inp.presses.length) { if (this.inFrame() >= 0) ev.push('p'); else if (!drv) ev.push('c'); else { const j = this.js[this.ji()]; if (j && this.called[this.ji()]) ev.push(j.ok ? 'D' : 'U'); } } // keyboard Space: snap, call, or follow the call
    if (ev.includes('p')) { this.snap[me] = this.pt; Audio.sfx('select'); }
    return { n: inp.n, ev };
  }
  ai() {
    const i = this.them, ev = [], drv = this.driver() === i, ji = this.ji(), j = this.js[ji];
    if (this.inFrame() >= 0 && this.snap[this.me] > 0 && this.pt - this.snap[this.me] < 0.45 && this.snap[i] < this.snap[this.me] && Math.random() < 0.14) ev.push('p');
    if (j && !drv && !this.called[ji] && j.d - this.d < 300) ev.push('c');
    if (j && drv && j.d - this.d < 160) { const want = this.called[ji] ? j.ok : (ji % 2); if (this.lane !== want && Math.random() < 0.2) ev.push(want ? 'D' : 'U'); }
    return { ev };
  }
  sim(dt, ins) {
    const drv = this.driver();
    for (const s of [0, 1]) for (const e of ins[s].ev || []) {
      if ((e === 'U' || e === 'D') && s === drv && this.lost <= 0) this.lane = e === 'U' ? 0 : 1;
      else if (e === 'c' && s !== drv) { const ji = this.ji(); if (ji >= 0 && !this.called[ji]) { this.called[ji] = 1; this.callT = 2.2; Audio.sfx('honk'); } }
      else if (e === 'p') { this.snap[s] = this.pt; const li = this.inFrame(); if (li >= 0 && this.snap[0] > 0 && this.snap[1] > 0 && Math.abs(this.snap[0] - this.snap[1]) < 0.6) { const off = Math.abs(this.lmX(this.lms[li]) - this.VW * 0.5); this.photos[li] = off < 16 ? 3 : off < 40 ? 2 : 1; this.snap = [-9, -9]; this.flash = 0.35; Audio.sfx('secret'); } }
    }
    if (this.lost > 0) { this.lost -= dt; if (this.lost <= 0) this.lane = 0; return; }
    this.d += RT_SPD * dt;
    this.js.forEach((j, i) => { if (this.jr[i] === '.' && this.d >= j.d + 40) { if (this.lane === j.ok) { this.jr[i] = '1'; Audio.sfx('checkpoint'); } else { this.wrong++; this.lost = 1.8; this.d = j.d - 150; Audio.sfx('error'); if (this.wrong > 2 && this.wrong % 2) this.jr[i] = '0'; } } });
    if (this.d >= this.end || this.pt > 110) {
      const shots = this.photos.filter(q => q > 0), best = this.photos.filter(q => q === 3).length;
      this.finish({ title: shots.length >= 4 ? 'Another state line!' : 'The long way, on purpose', text: 'Dusk in the desert to dawn on the Pacific. ' + (this.wrong ? this.wrong + ' wrong turn' + (this.wrong > 1 ? 's' : '') + ' (the best stories). ' : 'Not one wrong turn. ') + shots.length + ' of 5 photo stops in the shoebox' + (best ? ', ' + best + ' perfectly framed' : '') + '.', score: Math.min(100, 40 + shots.length * 10 + best * 4 - this.wrong * 3), key: this.def.key, photos: this.photos.slice() });
    }
  }
  after(dt) { if (this.flash > 0) this.flash -= dt; if (this.callT > 0) this.callT -= dt; if (!this.host && this.phase === 'play' && this.lost <= 0) this.d += RT_SPD * dt * 0.98; }
  pack() { return [Math.round(this.d), this.lane, this.called.join(''), this.jr.join(''), +this.lost.toFixed(2), this.wrong, this.photos.join(','), +this.callT.toFixed(2)]; }
  unpack(d) { if (!d.length) return; if (Math.abs(this.d - d[0]) > 12 || d[4] > 0) this.d = d[0]; this.lane = d[1]; this.called = d[2].split('').map(Number); this.jr = d[3].split(''); if (d[5] > this.wrong) Audio.sfx('error'); this.lost = d[4]; this.wrong = d[5]; const ph = d[6].split(',').map(Number); if (ph.some((q, i) => q > 0 && this.photos[i] <= 0)) { this.flash = 0.35; Audio.sfx('secret'); } this.photos = ph; if (d[7] > this.callT + 0.5) Audio.sfx('honk'); this.callT = d[7]; }
  drawLandmark(g, k, x, y) {
    if (k === 'cars') { const cols = ['#e85a5a', '#5ac8e8', '#e8d05a', '#a85ae8']; for (let i = 0; i < 4; i++) { const cx = x - 24 + i * 16; g.fillStyle = INK; g.fillRect(cx - 4, y - 19, 9, 20); g.fillStyle = cols[i]; g.fillRect(cx - 3, y - 18, 7, 18); g.fillStyle = '#c8e8ff'; g.fillRect(cx - 2, y - 13, 5, 3); g.fillStyle = cols[(i + 2) % 4]; g.fillRect(cx - 3, y - 6, 3, 2); } }
    else if (k === 'shield') { g.fillStyle = '#5a4a3a'; g.fillRect(x - 1, y - 30, 3, 30); g.fillStyle = INK; g.fillRect(x - 13, y - 52, 27, 25); g.fillStyle = '#f4efe6'; g.fillRect(x - 12, y - 51, 25, 23); g.fillStyle = INK; g.fillRect(x - 10, y - 49, 21, 3); drawText(g, '66', x + 1, y - 43, INK, { align: 'center' }); g.fillStyle = INK; g.fillRect(x - 9, y - 33, 19, 1); }
    else if (k === 'joshua') { g.fillStyle = '#3a4a2a'; g.fillRect(x - 1, y - 26, 3, 26); g.fillRect(x - 9, y - 22, 9, 2); g.fillRect(x - 9, y - 30, 2, 9); g.fillRect(x + 2, y - 18, 8, 2); g.fillRect(x + 8, y - 26, 2, 9); g.fillStyle = '#5a6a3a'; g.fillRect(x - 11, y - 33, 6, 4); g.fillRect(x + 6, y - 29, 6, 4); g.fillRect(x - 2, y - 30, 5, 4); disc(g, x + 20, y - 52, 7, '#fff6d8'); disc(g, x + 22, y - 54, 6, '#e8e0c0'); }
    else if (k === 'dino') { g.fillStyle = INK; g.fillRect(x - 31, y - 25, 44, 18); g.fillStyle = '#8a9a8a'; g.fillRect(x - 30, y - 24, 42, 16); g.fillRect(x + 10, y - 40, 8, 20); g.fillRect(x + 12, y - 46, 14, 8); g.fillRect(x - 40, y - 18, 12, 4); g.fillStyle = '#6a7a6a'; for (let i = 0; i < 4; i++) g.fillRect(x - 26 + i * 10, y - 8, 4, 8); g.fillStyle = INK; g.fillRect(x + 21, y - 44, 2, 2); g.fillStyle = '#c8a070'; g.fillRect(x + 32, y - 22, 12, 22); g.fillRect(x + 30, y - 36, 16, 14); g.fillStyle = '#a88050'; g.fillRect(x + 36, y - 42, 6, 6); }
    else { g.fillStyle = '#ffd7a0'; disc(g, x, y - 6, 12, '#ffb070'); g.fillStyle = '#ffe8c0'; g.fillRect(x - 40, y - 2, 80, 1); }
  }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, s = this.safe, t = this.t, d = this.d, k = clamp(d / this.end, 0, 1), gy = Math.round(VH * 0.56);
    // sky: dusk -> night -> dawn over the Pacific
    const lerpC = (a, b, f) => '#' + [0, 1, 2].map(i => Math.round(parseInt(a.slice(1 + i * 2, 3 + i * 2), 16) * (1 - f) + parseInt(b.slice(1 + i * 2, 3 + i * 2), 16) * f).toString(16).padStart(2, '0')).join('');
    const ph = k < 0.3 ? [['#e88a5a', '#3a2a5a'], ['#3a2a5a', '#0a0a24'], k / 0.3] : k < 0.66 ? [['#3a2a5a', '#0a0a24'], ['#0a0a24', '#0a0a24'], (k - 0.3) / 0.36] : [['#0a0a24', '#0a0a24'], ['#ffb88a', '#5a7ab8'], clamp((k - 0.66) / 0.16, 0, 1)];
    const top = lerpC(ph[0][1], ph[1][1], ph[2]), low = lerpC(ph[0][0], ph[1][0], ph[2]);
    const sg = g.createLinearGradient(0, 0, 0, gy); sg.addColorStop(0, top); sg.addColorStop(1, low); g.fillStyle = sg; g.fillRect(0, 0, VW, gy);
    const night = k < 0.3 ? k / 0.3 : k > 0.66 ? Math.max(0, 1 - (k - 0.66) / 0.14) : 1; if (night > 0.05) { g.globalAlpha = night; g.fillStyle = '#ffffff'; for (let i = 0; i < 60; i++) g.fillRect((i * 97) % VW, (i * 53) % (gy - 20), 1, 1); g.globalAlpha = 1; }
    const coast = k > 0.74, hill = coast ? '#3a5a4a' : '#6a3a3a'; g.fillStyle = lerpC(hill, '#140c1c', night * 0.6); for (let x = 0; x < VW; x += 4) { const h = 10 + Math.abs(Math.sin((x + d * 0.15) * 0.02)) * 18 + Math.sin((x + d * 0.15) * 0.07) * 4; g.fillRect(x, gy - h, 4, h); }
    g.fillStyle = coast ? lerpC('#4a7aa8', '#2a3a5a', night * 0.5) : lerpC('#c89a5a', '#3a2a2a', night * 0.7); g.fillRect(0, gy, VW, VH - gy);
    // landmarks sit beyond the road
    this.lms.forEach((l, i) => { const x = this.lmX(l); if (x > -60 && x < VW + 60) { this.drawLandmark(g, l.k, x, gy + 4); if (this.photos[i] > 0) drawText(g, 'SNAPPED', x, gy - 62, '#7affb0', { align: 'center', outline: INK }); } });
    // the road: one lane that splits into an upper and lower road at each junction
    const ry = gy + 22, roadC = lerpC('#4a4a52', '#22222a', night * 0.6);
    g.fillStyle = roadC; g.fillRect(0, ry - 7, VW, 14);
    for (const j of this.js) { const x0 = this.vanX() + (j.d - 120 - d), x1 = this.vanX() + (j.d + 60 - d); if (x1 < -10 || x0 > VW + 10) continue; for (let x = Math.max(0, Math.round(x0)); x < Math.min(VW, x1); x += 2) { const f = clamp((x - x0) / 60, 0, 1) * clamp((x1 - x) / 20, 0, 1); g.fillStyle = roadC; g.fillRect(x, Math.round(ry - 7 - f * 14), 2, 14); g.fillRect(x, Math.round(ry - 7 + f * 14), 2, 14); }
      // overhead sign posts before the split: two names, no arrows to the right answer
      const sx = this.vanX() + (j.d - 210 - d); if (sx > -60 && sx < VW + 60) { g.fillStyle = '#6a6a72'; g.fillRect(Math.round(sx) - 30, ry - 58, 2, 52); g.fillRect(Math.round(sx) + 30, ry - 58, 2, 52); j.names.forEach((n, q) => { const by = ry - 76 + q * 15, w = Math.max(60, textWidth(n) + 14); box(g, Math.round(sx - w / 2), by, w, 12, '#1a6a3a', '#ffffff'); drawText(g, n, sx, by + 3, '#ffffff', { align: 'center' }); }); } }
    for (let x = -(d % 24); x < VW; x += 24) { g.fillStyle = '#e8d070'; g.fillRect(Math.round(x), ry, 10, 1); }
    // the van (teal, rust spot shaped like Florida); it slides to the road it's on near a split
    const ji = this.ji(), j = this.js[ji]; let vy = ry; if (j) { const x0 = j.d - 120, f = clamp((d - x0) / 60, 0, 1) * clamp((j.d + 60 - d) / 20, 0, 1); vy = ry + (this.lane ? 1 : -1) * f * 14; }
    const vx = this.vanX(), bob = Math.round(Math.sin(t * 12) * 0.6); g.fillStyle = INK; g.fillRect(vx - 15, vy - 17 + bob, 31, 15); g.fillStyle = '#4ab8a8'; g.fillRect(vx - 14, vy - 16 + bob, 29, 13); g.fillStyle = '#f4efe6'; g.fillRect(vx - 14, vy - 16 + bob, 29, 4); g.fillStyle = '#9ad0ff'; g.fillRect(vx + 6, vy - 15 + bob, 8, 4); g.fillStyle = '#a8603a'; g.fillRect(vx - 8, vy - 8 + bob, 3, 2); g.fillRect(vx - 6, vy - 6 + bob, 1, 2);
    g.fillStyle = INK; disc(g, vx - 8, vy - 2, 3, INK); disc(g, vx + 8, vy - 2, 3, INK); if (night > 0.4) { g.globalAlpha = 0.25; g.fillStyle = '#fff6c0'; g.beginPath(); g.moveTo(vx + 15, vy - 10); g.lineTo(vx + 90, vy - 22); g.lineTo(vx + 90, vy + 4); g.fill(); g.globalAlpha = 1; }
    if (this.flash > 0) { g.globalAlpha = this.flash * 2; g.fillStyle = '#ffffff'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
    if (this.lost > 0) drawText(g, 'Wrong road! U-turn...', VW / 2, VH / 2 - 30, GOLD, { align: 'center', scale: 2, outline: INK });
    if (this.phase !== 'play') return;
    const drvMe = this.driver() === this.me, nav = 1 - this.driver();
    // photo stop framing + camera button (both phones)
    const li = this.inFrame(), cb = this.camBtn();
    if (li >= 0) { const fx = VW / 2, fy = gy - 20; g.fillStyle = '#ffffff'; for (const [ax, ay] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.fillRect(fx + ax * 44 - (ax > 0 ? 8 : 0), fy + ay * 30, 8, 1); g.fillRect(fx + ax * 44 - (ax > 0 ? 1 : 0), fy + ay * 30 - (ay > 0 ? 7 : 0), 1, 8); } drawText(g, 'PHOTO STOP: ' + this.lms[li].name + ' - BOTH TAP THE CAMERA!', VW / 2, s.t + 28, Math.floor(t * 4) % 2 ? GOLD : CREAM, { align: 'center', outline: INK }); }
    disc(g, cb.x, cb.y, cb.r, INK); disc(g, cb.x, cb.y - 1, cb.r - 2, li >= 0 ? (this.snap[this.me] > 0 && this.pt - this.snap[this.me] < 0.6 ? '#7affb0' : GOLD) : '#5a4a66'); g.fillStyle = INK; g.fillRect(cb.x - 8, cb.y - 5, 16, 10); g.fillRect(cb.x - 3, cb.y - 7, 6, 2); disc(g, cb.x, cb.y, 3, '#c8e8ff');
    // film strip: the five stops
    for (let i = 0; i < 5; i++) { const x = s.l + 10 + i * 13, y = s.t + 14; g.fillStyle = INK; g.fillRect(x, y, 11, 9); g.fillStyle = this.photos[i] > 0 ? ['#c8a070', '#e8c890', '#fff0c8'][this.photos[i] - 1] : '#3a2e44'; g.fillRect(x + 1, y + 1, 9, 7); }
    if (drvMe) {
      drawText(g, 'YOU DRIVE: TAP TOP = UPPER ROAD, BOTTOM = LOWER ROAD', VW / 2, VH - s.b - 12, CREAM, { align: 'center', outline: INK });
      if (j && this.called[ji] && this.callT > 0) { const n = j.names[j.ok], bx = vx + 22, by = vy - 44, w = textWidth('TAKE ' + n + '!') + 26; box(g, bx, by, w, 16, CREAM, CREAM); this.face(g, nav, bx + 2, by + 2); drawText(g, 'TAKE ' + n + '!', bx + 18, by + 5, INK); }
      else if (j && !this.called[ji] && j.d - d < 260) drawText(g, 'Waiting on ' + this.name(nav) + '\'s map...', VW / 2, s.t + 40, '#c8b8d0', { align: 'center', outline: INK });
    } else {
      // the paper map: a folded card with the route drawn in, junctions as dots, the next one circled
      const mw = 132, mh = 74, mx = VW - s.r - mw - 6, my = VH - s.b - mh - 42;
      box(g, mx, my, mw, mh, '#efe0b8', '#c8b088'); g.fillStyle = '#d8c8a0'; g.fillRect(mx + Math.round(mw / 3), my, 1, mh); g.fillRect(mx + Math.round(mw * 2 / 3), my, 1, mh);
      const P = this.js.map((q, i) => [mx + 10 + i * 22, my + 22 + ((i * 37) % 3) * 10]); g.strokeStyle = '#c84a3a'; g.beginPath(); g.moveTo(mx + 4, my + 30); P.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(mx + mw - 4, my + 30); g.stroke();
      P.forEach(([x, y], i) => { g.fillStyle = this.jr[i] === '1' ? '#3a8a4a' : '#3a2a40'; g.fillRect(x - 1, y - 1, 3, 3); if (i === ji) ring(g, x, y, 5, '#c84a3a'); });
      if (j) { drawText(g, 'NEXT: TAKE', mx + mw / 2, my + 48, '#5a3a20', { align: 'center' }); drawText(g, j.names[j.ok], mx + mw / 2, my + 58, '#c84a3a', { align: 'center' }); }
      const kb = this.callBtn(); box(g, kb.x - kb.w / 2, kb.y - kb.h + 4, kb.w, kb.h - 4, j && !this.called[ji] ? '#c84a3a' : '#5a4a66', '#ffffff'); drawText(g, j && this.called[ji] ? 'CALLED!' : 'CALL IT', kb.x, kb.y - kb.h + 8, CREAM, { align: 'center' });
      drawText(g, 'YOU HAVE THE MAP: CALL THE ROAD BEFORE THE SIGNS', s.l + 8, VH - s.b - 12, CREAM, { outline: INK });
    }
    if (ji === 3 && j && j.d - d > 260 && this.jr[2] === '1') drawText(g, 'Switch seats! ' + this.name(1) + ' drives now.', VW / 2, VH / 2 - 10, GOLD, { align: 'center', outline: INK });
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
    this.lineT += dt; if (this.line < 4 && this.line >= 0 && this.lineT > 0.7 && (ins[0].n || ins[1].n)) this.lineT = 99; /* polish: a tap hurries the banter along */
    if (this.pt > 3.0 && this.line < LOAD_LINES.length - 1 && this.lineT > 2.1) { this.line++; this.lineT = 0; const [w, txt] = LOAD_LINES[this.line]; this.speak(w, txt); }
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
    const stuck = this.bar >= 0.99 && this.kicks < 3, pct = stuck ? ['99%', '99%', '99.4%', '99.7%', '99.9%', '98%', '99%', '99.01%'][Math.floor(this.pt * 1.3) % 8] : Math.floor(this.bar * 100) + '%';
    drawText(g, pct, VW / 2, by + 16, CREAM, { align: 'center' });
    for (let k = 0; k < this.kicks && this.kicks < 3; k++) { g.fillStyle = '#e8e0f0'; const cx = bx + Math.round(bw * (0.3 + k * 0.25)); for (let j = 0; j < 6; j++) g.fillRect(cx + ((j * 5) % 7) - 3, by + 1 + j * 2 + jig, 1, 2); } /* each kick cracks the bar */
    if (stuck && !(this.line >= 4)) { const tips = ['TIP: The loading bar can hear you.', 'TIP: Blowing on the screen does not help. We checked.', 'TIP: Every chapter loads faster with two people.', 'TIP: This is not a bug. (It is a bug.)']; drawText(g, tips[Math.floor(this.pt / 3) % tips.length], VW / 2, VH - this.safe.b - 14, '#8a80b0', { align: 'center' }); }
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
  ['Our first kiss was at a red light.', 'It turned green. We did not notice. Somebody honked.'],
  ['What do you call a fake noodle?', 'An impasta.'],
  ['I told my phone a joke.', 'It said "battery low." Tough crowd.'],
  ['My friend says I\'m indecisive.', '...Well. Yes and no.'],
  ['The mic stand is set for a giant.', 'Or for whoever is holding the phone. Hello, giant!'],
];
const HECKLES = ['BOO!', 'WHO ARE YOU?', 'LOUDER!', 'IS THIS A GAME?', 'PUT THE PHONE DOWN!', 'I CAN SEE YOUR THUMB!', 'MORE PUNS!', 'WHERE\'S THE DRINK MENU?', 'DO A BIT ABOUT PIGEONS!', 'SKIP THE CUTSCENE!'];
const ZINGS = ['Sir, this is a basement.', 'Thanks, Mom!', 'Heckle me after the tutorial.', 'Wow. Bold.', 'Nobody asked, Greg.', 'Tip your bartender!', 'That\'s my line!', 'Save it for the boss fight.'];
// 9: a real duo act. Jokes alternate: one phone delivers the SETUP (tap), which arms the other phone's PUNCHLINE button.
// Then the drummer goes "ba... dum..." and the punchline lands on the "TSS" (the comedic pause). Step on it = early, wait too long = dead air.
// Hecklers pop up in the crowd; whoever isn't mid-line taps them (bottom of the screen) to zing them.
const CN = 12, CBEAT = 1.35, CTICK = [0.45, 0.9], CAUTO = 4, CNEXT = 1.6;
class Comedy extends Duo {
  init() {
    const r = rng(2727); const order = JOKES.map((_, i) => i).sort(() => r() - 0.5);
    this.jokes = order.slice(0, CN).map((j, i) => ({ i, j, s: i % 2 })); // s = slot delivering the setup; the other slot has the punchline
    this.heck = []; for (let k = 0; k < 8; k++) this.heck.push({ i: k, t0: 3.5 + k * 5.4 + r() * 1.6, seat: Math.floor(r() * 6), line: HECKLES[Math.floor(r() * HECKLES.length)], zing: ZINGS[Math.floor(r() * ZINGS.length)] });
    this.jr = this.jokes.map(() => '.'); this.hr = this.heck.map(() => '.'); this.prevJ = this.jr.join(''); this.prevH = this.hr.join('');
    this.k = 0; this.kT = 1; this.armAt = this.jokes.map(() => -1); this.doneAt = -1; this.ticked = -1;
    this.laughT = 0; this.cricket = 0; this.pop = []; this.judge = null;
  }
  comic() { const j = this.jokes[this.k]; return j ? j.s : 0; }
  cur() { return this.jokes[this.k] && this.pt >= this.kT ? this.jokes[this.k] : null; }
  meter() { let m = 30; for (const c of this.jr) m += c === 'p' ? 10 : c === 'g' ? 6 : (c === 'm' || c === 'x') ? -5 : 0; for (const c of this.hr) m += c === 'z' ? 4 : c === 'i' ? -6 : 0; return clamp(m, 0, 100); }
  seats() { const s = this.safe, n = 6, x0 = s.l + 34, x1 = this.VW - s.r - 34; return Array.from({ length: n }, (_, i) => x0 + (x1 - x0) * i / (n - 1)); }
  activeHeck() { return this.heck.filter(h => this.hr[h.i] === '.' && this.pt >= h.t0 && this.pt < h.t0 + 2.6); }
  role(slot) { const j = this.cur(); if (!j || this.jr[j.i] !== '.') return null; if (this.armAt[j.i] < 0) return j.s === slot ? 'setup' : null; return j.s !== slot ? 'punch' : null; }
  grade(j, at) { const d = at - (this.armAt[j.i] + CBEAT); return d < -0.42 ? 'x' : Math.abs(d) <= 0.18 ? 'p' : d <= 0.5 ? 'g' : d <= 0.9 ? 'g' : 'm'; }
  act(slot, ev) {
    const j = this.cur(), r = this.role(slot); if (!r) return false;
    if (r === 'setup') { this.armAt[j.i] = this.pt; ev.push('a' + j.i); Audio.sfx('select'); return true; }
    const q = this.grade(j, this.pt); this.jr[j.i] = q; ev.push('j' + j.i + q);
    if (slot === this.me) this.judge = { s: q === 'p' ? 'PERFECT TIMING!' : q === 'g' ? 'NICE!' : 'STEPPED ON IT...', t: 0.9 };
    return true;
  }
  zingAt(pr, ev) { const seats = this.seats(); let best = -1, bd = 1e9; seats.forEach((x, i) => { const d = Math.abs(pr.x - x); if (d < bd) { bd = d; best = i; } }); const h = this.activeHeck().find(q => q.seat === best); if (h && bd < 40) { this.hr[h.i] = 'z'; ev.push('h' + h.i); Audio.sfx('point'); return true; } return false; }
  local(inp) {
    const ev = [], me = this.me;
    for (const pr of inp.presses) { if (pr.y >= this.VH * 0.62) { if (!this.zingAt(pr, ev)) Audio.sfx('whiff'); } else this.act(me, ev); }
    if (inp.n > inp.presses.length) { if (!this.act(me, ev)) { const h = this.activeHeck()[0]; if (h) { this.hr[h.i] = 'z'; ev.push('h' + h.i); } } } // keyboard: your line first, else zing the oldest heckler
    return { n: inp.n, ev };
  }
  ai() {
    const ev = [], ai = this.them, j = this.cur(), r = this.role(ai);
    if (r === 'setup' && this.pt > this.kT + 0.7) this.act(ai, ev);
    if (r === 'punch') { const want = this.armAt[j.i] + CBEAT + ((j.i * 7) % 5 - 2) * 0.07; if (this.pt >= want) this.act(ai, ev); }
    if (!r) for (const h of this.activeHeck()) if (this.pt > h.t0 + 0.8 + (h.i % 3) * 0.3 && (h.i % 5) !== 3) { this.hr[h.i] = 'z'; ev.push('h' + h.i); }
    return { ev };
  }
  sim(dt, ins) {
    for (const s of [0, 1]) for (const e of ins[s].ev || []) {
      if (e[0] === 'a') { const i = parseInt(e.slice(1), 10); if (i === this.k && this.armAt[i] < 0) this.armAt[i] = this.pt; }
      else if (e[0] === 'j') { const i = parseInt(e.slice(1), 10), q = e.slice(-1); if (i === this.k && (this.jr[i] === '.' || s === this.me)) this.jr[i] = q; }
      else if (e[0] === 'h') { const i = parseInt(e.slice(1), 10); if (this.hr[i] === '.' || this.hr[i] === 'z') this.hr[i] = 'z'; }
    }
    const j = this.jokes[this.k];
    if (j && this.pt >= this.kT) {
      if (this.armAt[j.i] < 0 && this.pt > this.kT + CAUTO) this.armAt[j.i] = this.pt; // the comic ad-libs it after a while
      if (this.jr[j.i] === '.' && this.armAt[j.i] >= 0 && this.pt > this.armAt[j.i] + CBEAT + 0.9) this.jr[j.i] = 'm';
      if (this.jr[j.i] !== '.') { if (this.doneAt < 0) this.doneAt = this.pt; if (this.pt > this.doneAt + CNEXT) { this.k++; this.kT = this.pt + 0.3; this.doneAt = -1; } }
    }
    for (const h of this.heck) if (this.hr[h.i] === '.' && this.pt > h.t0 + 2.6) this.hr[h.i] = 'i';
    if (this.k >= CN && this.pt > this.kT + 0.6) {
      const m = this.meter(), lands = this.jr.filter(c => c === 'p' || c === 'g').length, z = this.hr.filter(c => c === 'z').length;
      this.finish({ title: m >= 80 ? 'Standing ovation!' : m >= 50 ? 'Big laughs!' : 'Tough crowd', text: 'Laugh meter ' + m + '%. Punchlines landed ' + lands + '/' + CN + '. Hecklers zinged ' + z + '/' + this.heck.length + '. Kit: "Same time next week? You two are a natural duo."', score: m });
    }
  }
  after(dt) {
    this.laughT = Math.max(0, this.laughT - dt); this.cricket = Math.max(0, this.cricket - dt); if (this.judge) { this.judge.t -= dt; if (this.judge.t <= 0) this.judge = null; }
    // the drummer: "ba... dum..." after every setup, so the punchline phone can feel the pause
    const j = this.cur(); if (j && this.armAt[j.i] >= 0 && this.jr[j.i] === '.') { const e = this.pt - this.armAt[j.i]; const n = CTICK.filter(x => e >= x).length; const key = j.i * 4 + n; if (n && key !== this.ticked) { this.ticked = key; Audio.sfx('select', n === 1 ? 0.8 : 0.9); } }
    const js = this.jr.join(''), hs = this.hr.join('');
    if (js !== this.prevJ) { for (let i = 0; i < js.length; i++) if (js[i] !== this.prevJ[i]) { if (js[i] === 'p' || js[i] === 'g') { this.laughT = js[i] === 'p' ? 1.4 : 0.9; Audio.sfx('clear'); for (let k = 0; k < (js[i] === 'p' ? 6 : 3); k++) this.pop.push({ x: this.seats()[Math.floor(Math.random() * 6)], y: this.VH - 44, t: 1, s: Math.random() < 0.5 ? 'HA!' : 'HAHA' }); } else { this.cricket = 1.6; Audio.sfx('whiff'); } } this.prevJ = js; }
    if (hs !== this.prevH) { for (let i = 0; i < hs.length; i++) if (hs[i] !== this.prevH[i] && hs[i] === 'z') { const h = this.heck[i]; this.pop.push({ x: this.seats()[h.seat], y: this.VH - 52, t: 1.4, s: h.zing, z: true }); this.laughT = Math.max(this.laughT, 0.6); } this.prevH = hs; }
    for (const p of this.pop) { p.t -= dt; p.y -= 14 * dt; } this.pop = this.pop.filter(p => p.t > 0);
  }
  pack() { return [this.jr.join(''), this.hr.join(''), this.k, +this.kT.toFixed(2), this.jokes[this.k] ? +this.armAt[this.k].toFixed(3) : -1]; }
  unpack(d) {
    const [a = '', b = '', k = 0, kT = 1, arm = -1] = d; for (let i = 0; i < a.length; i++) if (a[i] !== '.') this.jr[i] = a[i]; for (let i = 0; i < b.length; i++) if (b[i] !== '.') this.hr[i] = b[i];
    this.k = k; this.kT = kT; if (this.jokes[k] && arm >= 0 && (this.armAt[k] < 0 || Math.abs(this.armAt[k] - arm) > 0.25)) this.armAt[k] = arm;
  }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, s = this.safe, t = this.t; const floorY = Math.round(VH * 0.62), stageX = Math.round(VW * 0.5);
    drawClub(g, VW, VH, t, { floorY, stageX, stageW: 130, neonX: VW - s.r - 60, boardX: s.l + 8, mics: [stageX - 17, stageX + 17] });
    const play = this.phase === 'play', j = play ? this.cur() : null, res = j ? this.jr[j.i] : '.', armed = j && this.armAt[j.i] >= 0, landed = res === 'p' || res === 'g';
    const ok = this.laughT > 0, mx = [stageX - 28, stageX + 28];
    // the duo: two mic stands, side by side
    for (const i of [0, 1]) {
      const speaking = j && ((j.s === i && armed && !landed && res === '.') || (j.s !== i && landed));
      this.hero(g, i, ok ? 'cheer' : speaking ? 'talk' : 'idle', mx[i], floorY - 9, i === 1, 6);
      drawText(g, this.name(i) + (i === this.me ? ' (YOU)' : ''), mx[i], floorY + 2, this.col(i), { align: 'center', outline: INK }); }
    // audience + hecklers
    const seats = this.seats(), act = play ? this.activeHeck() : [];
    seats.forEach((x, i) => { const h = act.find(q => q.seat === i); drawFan(g, x, VH - 14, i, t, h ? 'heckle' : this.laughT > 0 ? 'laugh' : this.cricket > 0 && i % 2 ? 'sleep' : 'idle'); if (i < 5) drawTable(g, (x + seats[i + 1]) / 2, VH - 16); });
    const myLine = play && !!this.role(this.me);
    for (const h of act) { const x = seats[h.seat]; const w = textWidth(h.line) + 8, bx = clamp(x - w / 2, s.l + 2, VW - s.r - w - 2), by = VH - 50 - (h.i % 2) * 12;
      box(g, bx, by, w, 11, '#e84a4a', '#ff8a7a'); drawText(g, h.line, bx + 4, by + 2, CREAM);
      const pr = 1 - (this.pt - h.t0) / 2.6; g.fillStyle = myLine ? '#c8b8d0' : GOLD; g.fillRect(bx, by + 12, Math.round(w * pr), 1);
      if (!myLine && Math.floor(t * 4) % 2) ring(g, x, VH - 20, 13, GOLD); }
    for (const p of this.pop) { g.globalAlpha = Math.min(1, p.t * 2); drawText(g, p.s, p.x, p.y, p.z ? '#7affd0' : GOLD, { align: 'center', outline: INK }); g.globalAlpha = 1; }
    if (this.cricket > 0) drawText(g, '*cricket... cricket*', stageX, floorY - 70, '#c8b8d0', { align: 'center', outline: INK });
    // laugh meter
    const m = this.meter(), mw = 150, mxm = Math.round(VW / 2 - mw / 2), my = s.t + 15;
    box(g, mxm, my, mw, 7, INK); g.fillStyle = m >= 80 ? '#7affb0' : m >= 50 ? GOLD : '#ff8a7a'; g.fillRect(mxm + 1, my + 1, Math.round((mw - 2) * m / 100), 5);
    drawText(g, 'LAUGHS ' + m + '%', mxm + mw + 6, my, CREAM, { outline: INK });
    drawText(g, 'JOKE ' + Math.min(CN, this.k + 1) + '/' + CN, mxm - 6, my, '#c8b8d0', { align: 'right', outline: INK });
    if (j) {
      const [setup, punch] = JOKES[j.j], pl = j.s, ps = 1 - j.s;
      // setup bubble over the setup comic, punchline bubble over the partner (tails point at the speaker)
      const bubble = (txt, i, y, col) => { const lines = wrapText(txt, 150); const bw = 162, bx = clamp(Math.round(i === 0 ? stageX - bw - 2 : stageX + 2), s.l + 2, VW - s.r - bw - 2), bh = 6 + lines.length * 10; box(g, bx, y, bw, bh, col, '#ffffff'); g.fillStyle = col; g.fillRect(i === 0 ? bx + bw - 14 : bx + 10, y + bh, 4, 3); lines.forEach((l, k) => drawText(g, l, bx + 6, y + 4 + k * 10, '#3a2a40')); };
      if (armed) bubble(setup, pl, s.t + 28, CREAM);
      if (res !== '.') bubble(landed ? punch : res === 'x' ? '(too soon) ' + punch : '(...forgets the punchline)', ps, s.t + 54, landed ? '#e8ffe8' : '#e8d8d8');
      // the punchline button: ba... dum... TSS
      const cy = Math.round(floorY - 60), mine = this.role(this.me), py = floorY + 14;
      if (res === '.') {
        if (!armed) drawText(g, mine === 'setup' ? 'YOUR SETUP: TAP TO DELIVER IT' : this.name(pl).toUpperCase() + ' IS SETTING IT UP...', stageX, py, mine === 'setup' ? (Math.floor(t * 4) % 2 ? GOLD : CREAM) : '#c8b8d0', { align: 'center', outline: INK });
        else { const e = this.pt - this.armAt[j.i], beats = [CTICK[0], CTICK[1], CBEAT], lab = ['BA', 'DUM', 'TSS!'];
          beats.forEach((bt, k) => { const x = stageX - 30 + k * 30, lit = e >= bt - 0.04, near = k === 2 && Math.abs(e - bt) < 0.18; disc(g, x, cy + 4, k === 2 ? 8 : 6, lit ? (k === 2 ? GOLD : '#c88a5a') : '#3a2e44'); if (near) ring(g, x, cy + 4, 11, '#ffffff'); drawText(g, lab[k], x, cy + 15, lit ? CREAM : '#8a7a90', { align: 'center', outline: INK }); });
          drawText(g, mine === 'punch' ? 'PUNCHLINE ON THE TSS!' : this.name(ps).toUpperCase() + ' HAS THE PUNCHLINE', stageX, py, mine === 'punch' ? GOLD : '#c8b8d0', { align: 'center', outline: INK }); }
      }
    }
    if (this.judge) drawText(g, this.judge.s, stageX, floorY - 50, this.judge.s.startsWith('STEP') ? '#ff8a7a' : '#7affb0', { align: 'center', outline: INK });
    if (play && !myLine && act.length) drawText(g, 'TAP THE HECKLERS TO ZING THEM', VW / 2, VH - 64, '#7affd0', { align: 'center', outline: INK });
  }
}

// Violin (Chrome at the Dome) lives in violin.js

const PHOTO_POSES = [['CHEER', 'cheer'], ['LEAN IN', 'idle'], ['SERIOUS', 'sad']];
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
    [0, 1].forEach(i => { const k = this.pose[i]; const pose = k >= 0 ? PHOTO_POSES[k][1] : 'idle'; this.hero(g, i, pose, VW * 0.42 + i * 26 + shake, gy + 1, i === 1, 2); });
    // camera on tripod in the foreground
    const cx = s.l + 46; g.fillStyle = '#3a2a1a'; g.fillRect(cx - 8, gy - 14, 1, 40); g.fillRect(cx + 7, gy - 14, 1, 40); g.fillRect(cx, gy - 14, 1, 40); g.fillStyle = '#5a3a22'; g.fillRect(cx - 12, gy - 32, 24, 18); g.fillStyle = '#2a1a12'; g.fillRect(cx + 12, gy - 29, 8, 12); g.fillStyle = '#1a1a1a'; g.fillRect(cx + 19, gy - 27, 4, 8);
    const an = this.app.npcSprites.ansel; if (an) { const f = an.idle[0]; g.drawImage(f, cx - 28 - f.width / 2, gy - f.height + 1); }
    if (sepia) { g.save(); g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(0, 0, VW, VH); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#f0c890'; g.fillRect(0, 0, VW, VH); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#140a02'; g.fillRect(0, 0, VW, VH); g.restore(); g.strokeStyle = '#3a2418'; g.lineWidth = 6; g.strokeRect(VW * 0.3, 24, VW * 0.4, gy - 14); g.lineWidth = 1; }
    if (this.flashT > 0) { g.globalAlpha = Math.min(1, this.flashT * 2); g.fillStyle = '#fffbe8'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
    if (this.phase !== 'play') return;
    if (this.pt < 6) {
      drawText(g, 'PICK A POSE TOGETHER  (' + Math.ceil(6 - this.pt) + ')', VW / 2, s.t + 18, CREAM, { align: 'center', outline: INK });
      for (let k = 0; k < 3; k++) { const bx = VW / 2 - 110 + k * 76, by = VH - 46; const mine = this.pose[this.me] === k, theirs = this.pose[this.them] === k; box(g, bx, by, 68, 18, mine ? '#6a4a2a' : '#2a1e3a', mine ? GOLD : '#4a3a66'); drawText(g, PHOTO_POSES[k][0], bx + 34, by + 6, mine ? GOLD : CREAM, { align: 'center' }); if (theirs) this.face(g, this.them, bx + 56, by - 14); if (mine) this.face(g, this.me, bx, by - 14); }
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

// ---------------------------------------------------------------- 12. Brooklyn Deli: moving day (carry the couch up three flights together)
class Couch extends Duo {
  init() { this.y = [0, 0]; this.p = 0; this.bumps = 0; this.bumpT = 0; this.dur = 48; this.held = [false, false]; this.stink = []; }
  seg() { const k = Math.floor(this.p * 2); return { flight: Math.floor(this.p), pivot: k % 2 === 1, high: Math.floor(this.p) % 2 }; }
  local(inp) { const h = inp.ptrs.length > 0 || Input.keys.has('Space'); this.held[this.me] = h; return { n: inp.n, ev: [], h }; }
  ai() { const sg = this.seg(), me = this.them, y = this.y[me]; if (sg.pivot) return { ev: [], h: sg.high === me }; return { ev: [], h: y < 0.8 || Math.sin(this.pt * 2) > 0.2 }; }
  sim(dt, ins) {
    this.held = [!!ins[0].h, !!ins[1].h];
    for (const i of [0, 1]) this.y[i] = clamp(this.y[i] + (this.held[i] ? 1.1 : -0.9) * dt, 0, 1);
    const sg = this.seg(), d = this.y[0] - this.y[1]; this.bumpT = Math.max(0, this.bumpT - dt);
    if (sg.pivot) { const hi = this.y[sg.high], lo = this.y[1 - sg.high]; if (hi > 0.7 && lo < 0.3) this.p += dt * 0.22; }
    else { if (this.y[0] > 0.55 && this.y[1] > 0.55 && Math.abs(d) < 0.25) this.p += dt * 0.14; else if (Math.abs(d) > 0.5 && this.bumpT <= 0) { this.bumps++; this.bumpT = 1.2; this.p = Math.max(Math.floor(this.p * 2) / 2, this.p - 0.04); this.shakeT = 0.25; Audio.sfx('crate'); } }
    if (this.p >= 3 || this.pt > this.dur) { const q = Math.round(Math.min(1, this.p / 3) * 100); this.finish({ title: q >= 100 ? (this.bumps < 3 ? 'Moved in!' : 'Moved in! (the wall has opinions)') : 'Close enough. The couch lives on the landing now.', text: 'Three flights, ' + this.bumps + ' scuff' + (this.bumps === 1 ? '' : 's') + ' on the wall. The couch smells a little like onions now. So does everything. Welcome home.', score: q, key: 'k11' }); }
  }
  pack() { return [+this.y[0].toFixed(2), +this.y[1].toFixed(2), +this.p.toFixed(3), this.bumps, this.held]; }
  unpack(d) { if (d.length) { this.y = [d[0], d[1]]; if (d[3] > this.bumps) this.shakeT = 0.25; this.p = d[2]; this.bumps = d[3]; this.held = d[4]; } }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, s = this.safe, t = this.t;
    g.fillStyle = '#6a3a34'; g.fillRect(0, 0, VW, VH);
    for (let y = 0; y < VH; y += 6) for (let x = (y / 6) % 2 ? 0 : 8; x < VW; x += 16) { g.fillStyle = '#5a2e2a'; g.fillRect(x, y, 15, 5); }
    // stairs going up to the right, scrolling with progress
    const off = (this.p * 120) % 24, by = VH - 26;
    g.fillStyle = '#3a2a24';
    for (let k = -2; k < 30; k++) { const x = k * 24 - off * 1, y = by - k * 12 + off * 0.5; g.fillRect(x, y, 24, VH); g.fillStyle = '#8a6a4a'; g.fillRect(x, y, 24, 3); g.fillStyle = '#3a2a24'; }
    // rail
    g.strokeStyle = '#2a1a14'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, by - 30 + off * 0.5); g.lineTo(VW, by - 30 - VW / 2 + off * 0.5); g.stroke(); g.lineWidth = 1;
    // floor sign + bulb
    const fl = Math.min(3, Math.floor(this.p) + 1); box(g, s.l + 8, s.t + 30, 52, 16, '#2a1e3a', '#4a3a66'); drawText(g, 'FLOOR ' + fl + '/3', s.l + 34, s.t + 35, CREAM, { align: 'center' });
    const flick = Math.sin(t * 17) > -0.8; g.fillStyle = flick ? '#fff1a8' : '#6a5a3a'; g.fillRect(VW / 2 - 2, 4, 4, 5); if (flick) { g.globalAlpha = 0.12; g.fillStyle = '#fff1a8'; g.beginPath(); g.arc(VW / 2, 8, 60, 0, 7); g.fill(); g.globalAlpha = 1; }
    // couch + carriers
    const cx = VW / 2, cy = VH / 2 + 22, d = (this.y[0] - this.y[1]); const ang = -0.46 + d * 0.5, L = 64;
    const shake = this.shakeT > 0 ? Math.round(Math.sin(t * 70) * 2) : 0;
    const e0 = [cx - Math.cos(ang) * L / 2 + shake, cy - Math.sin(ang) * L / 2 - this.y[0] * 10], e1 = [cx + Math.cos(ang) * L / 2 + shake, cy + Math.sin(ang) * L / 2 - this.y[1] * 10];
    this.hero(g, 0, this.held[0] ? 'lift' : 'push', e0[0] - 6, e0[1] + 22 + (1 - this.y[0]) * 6, false, 6);
    this.hero(g, 1, this.held[1] ? 'lift' : 'push', e1[0] + 6, e1[1] + 22 + (1 - this.y[1]) * 6, true, 6);
    g.save(); g.translate((e0[0] + e1[0]) / 2, (e0[1] + e1[1]) / 2 - 6); g.rotate(Math.atan2(e1[1] - e0[1], e1[0] - e0[0]));
    g.fillStyle = '#1a1220'; g.fillRect(-L / 2 - 1, -9, L + 2, 18); g.fillStyle = '#7a8a4a'; g.fillRect(-L / 2, -8, L, 16); g.fillStyle = '#5a6a34'; g.fillRect(-L / 2, -8, 6, 16); g.fillRect(L / 2 - 6, -8, 6, 16); g.fillStyle = '#9aa860'; g.fillRect(-L / 2 + 8, -6, L - 16, 4); g.fillStyle = '#c8b060'; g.fillRect(-4, -2, 6, 5);
    g.restore();
    // onion stink drifting up the stairwell
    if (Math.random() < 0.08) this.stink.push({ x: Math.random() * VW, y: VH, a: 1 }); this.stink = this.stink.filter(w => (w.y -= 0.5, w.a -= 0.004) > 0);
    g.fillStyle = '#9ae86a'; for (const w of this.stink) { g.globalAlpha = w.a * 0.5; for (let i = 0; i < 12; i++) g.fillRect(Math.round(w.x + Math.sin(w.y / 8 + i / 2) * 4), Math.round(w.y - i * 2), 1, 2); } g.globalAlpha = 1;
    if (this.phase !== 'play') return;
    const sg = this.seg(), mw = 140, mx = Math.round(VW / 2 - mw / 2), my = s.t + 15; box(g, mx, my, mw, 7, INK); g.fillStyle = '#9ae86a'; g.fillRect(mx + 1, my + 1, Math.round((mw - 2) * Math.min(1, this.p / 3)), 5); drawText(g, 'UP ' + Math.round(Math.min(1, this.p / 3) * 100) + '%', mx + mw + 6, my, CREAM, { outline: INK });
    if (sg.pivot) { const who = this.name(sg.high); drawText(g, 'PIVOT! ' + who.toUpperCase() + ' LIFTS HIGH, ' + this.name(1 - sg.high).toUpperCase() + ' DROPS LOW', VW / 2, my + 12, GOLD, { align: 'center', outline: INK }); if (Math.floor(t * 3) % 2) drawText(g, 'PIVOT!', VW / 2, VH / 2 - 44, GOLD, { align: 'center', scale: 2, outline: INK }); }
    else drawText(g, 'BOTH HOLD TO LIFT. KEEP IT LEVEL!', VW / 2, my + 12, CREAM, { align: 'center', outline: INK });
    [0, 1].forEach(i => drawText(g, this.name(i) + (this.held[i] ? ': lifting' : ': resting'), VW / 2 + (i ? 70 : -70), VH - 14, this.held[i] ? '#7affb0' : '#ffb0a0', { align: 'center', outline: INK }));
    if (this.bumpT > 0.6) drawText(g, 'SCUFF!', VW / 2, VH / 2 - 30, '#ff8a7a', { align: 'center', scale: 2, outline: INK });
  }
}

// 26: dog sitting in the park. Each phone walks two dogs on leashes down a three-lane path (James: Fredrick + Levi, Sarah:
// Biscuit + Pickles). Tap the top / bottom half to change lanes and dodge puddles, benches and squirrels. Cross over your
// partner and the leashes TANGLE: you crawl until you BOTH tap together to spin them loose.
const LEASH = [['fredrick', 'levi'], ['biscuit', 'pickles']], DSPD = 72, DEND = 2900, OBS_TXT = ['SPLASH! MUDDY PUPS', 'BENCH! DOGS GO AROUND, YOU DON\'T', 'SQUIRREL!!!'];
class Dogs extends Duo {
  init() {
    const R = rng(hashStr('dogsit2')); this.rows = []; this.treats = [];
    for (let d = 320; d < DEND - 120; d += 120 + R() * 80) { const two = R() < 0.3, a = Math.floor(R() * 3), b = (a + 1 + Math.floor(R() * 2)) % 3; this.rows.push({ d, lanes: two ? [a, b] : [a], k: Math.floor(R() * 3) }); if (R() < 0.55) this.treats.push({ d: d + 60, lane: Math.floor(R() * 3) }); }
    this.L = [0, 2]; this.side = -1; this.tang = 0; this.tangles = 0; this.untang = 0; this.unT = [-9, -9]; this.d = 0; this.hap = 60;
    this.hit = this.rows.map(() => '..'); this.got = this.treats.map(() => '.'); this.judge = null; this.bump = [0, 0]; this.spin = 0;
  }
  lane(i) { return this.L[i]; }
  order() { return Math.sign(this.L[0] - this.L[1]); }
  safeLane(i) { const ahead = this.rows.filter(r => r.d > this.d + 20 && r.d < this.d + 150); const block = l => ahead.some(r => r.lanes.includes(l)); const cur = this.L[i]; if (!block(cur)) return cur; const opts = [cur - 1, cur + 1].filter(l => l >= 0 && l <= 2 && l !== this.L[1 - i] && !block(l)); return opts[0] ?? cur; }
  local(inp) {
    const ev = [];
    for (const pr of inp.presses) { if (this.tang) { ev.push('u'); continue; } ev.push(pr.y < this.VH * 0.55 ? 'U' : 'D'); }
    if (Input.keyPressed('ArrowUp', 'KeyW')) ev.push(this.tang ? 'u' : 'U'); if (Input.keyPressed('ArrowDown', 'KeyS')) ev.push(this.tang ? 'u' : 'D');
    if (inp.n > inp.presses.length) { if (this.tang) ev.push('u'); else { const l = this.safeLane(this.me); if (l !== this.L[this.me]) ev.push(l < this.L[this.me] ? 'U' : 'D'); } } // keyboard Space: untangle, or dodge to the nearest clear lane
    if (ev.includes('u')) this.unT[this.me] = this.pt;
    return { n: inp.n, ev };
  }
  ai() {
    const i = this.them, ev = [];
    if (this.tang) { if ((this.unT[this.me] > 0 && this.pt - this.unT[this.me] > 0.2 && this.pt - this.unT[this.me] < 0.7 && this.unT[i] < this.unT[this.me]) || Math.random() < 0.01) ev.push('u'); return { ev }; }
    if (Math.random() < 0.25) { const l = this.safeLane(i); if (l !== this.L[i]) ev.push(l < this.L[i] ? 'U' : 'D'); }
    return { ev };
  }
  sim(dt, ins) {
    for (const s of [0, 1]) for (const e of ins[s].ev || []) {
      if ((e === 'U' || e === 'D') && !this.tang) { const dir = e === 'U' ? -1 : 1; let to = this.L[s] + dir; if (to === this.L[1 - s]) to += dir; if (to >= 0 && to <= 2) this.L[s] = to; else this.bump[s] = 0.3; }
      else if (e === 'u' && this.tang) { this.unT[s] = this.pt; if (this.unT[0] > 0 && this.unT[1] > 0 && Math.abs(this.unT[0] - this.unT[1]) < 0.8) { this.tang = 0; this.untang++; this.side = this.order() || this.side; this.spin = 0.8; this.unT = [-9, -9]; this.hap = Math.min(100, this.hap + 4); this.judge = { s: 'UNTANGLED! TEAMWORK', t: 0.9, c: '#7affb0' }; Audio.sfx('heart'); } }
    }
    const o = this.order(); if (!this.tang && o && o !== this.side) { this.tang = 1; this.tangles++; this.shakeT = 0.3; this.judge = { s: 'TANGLED! BOTH TAP TOGETHER', t: 1.2, c: '#ffb0a0' }; Audio.sfx('crate'); }
    this.d += DSPD * (this.tang ? 0.35 : 1) * dt; if (this.tang) this.hap = Math.max(0, this.hap - 3 * dt);
    const wx = 0; // the dogs reach a row first: check the row at the lead dog
    this.rows.forEach((r, ri) => { if (r.d > this.d + 34 || r.d < this.d + 20) return; for (const i of [0, 1]) if (this.hit[ri][i] === '.') { const bad = r.lanes.includes(this.L[i]); this.hit[ri] = this.hit[ri].slice(0, i) + (bad ? '0' : '1') + this.hit[ri].slice(i + 1); if (!bad) this.hap = Math.min(100, this.hap + 1); if (bad) { this.hap = Math.max(0, this.hap - 6); this.bump[i] = 0.5; this.judge = { s: OBS_TXT[r.k], t: 0.8, c: '#ffb0a0' }; Audio.sfx('crate'); } } });
    this.treats.forEach((t, ti) => { if (this.got[ti] === '.' && t.d < this.d + 34 && t.d > this.d + 18) for (const i of [0, 1]) if (this.L[i] === t.lane && this.got[ti] === '.') { this.got = this.got.slice(0, ti) + (i ? 'b' : 'a') + this.got.slice(ti + 1); this.hap = Math.min(100, this.hap + 3); Audio.sfx('gem'); } });
    void wx;
    if (this.d >= DEND || this.pt > 75) { const h = Math.round(this.hap), dodged = this.hit.join('').split('1').length - 1, treats = this.got.split('').filter(c => c !== '.').length;
      this.finish({ title: h >= 80 ? 'Best. Dog sitters. Ever.' : h >= 50 ? 'Happy pups, tired humans' : 'Four muddy dogs and zero regrets', text: 'Happiness ' + h + '%. ' + dodged + ' dodges, ' + treats + ' treats, ' + (this.tangles ? this.tangles + ' tangle' + (this.tangles > 1 ? 's' : '') + ' (untangled together ' + this.untang + 'x)' : 'not one tangle') + '. Fredrick and Levi have decided you belong to them now. Pickles is still deciding.', score: h, key: 'k14' }); }
  }
  after(dt) { this.bump = this.bump.map(v => Math.max(0, v - dt)); this.spin = Math.max(0, this.spin - dt); if (this.judge) { this.judge.t -= dt; if (this.judge.t <= 0) this.judge = null; } }
  pack() { return [Math.round(this.hap), this.L[0], this.L[1], this.side, this.tang, +this.d.toFixed(1), this.hit.join(','), this.got, this.tangles, this.untang]; }
  unpack(d) { if (!d.length) return; const was = this.tang, hits = this.hit.join(','); this.hap = d[0]; this.L = [d[1], d[2]]; this.side = d[3]; this.tang = d[4]; this.d = d[5]; this.hit = d[6].split(','); this.got = d[7]; this.tangles = d[8]; if (d[9] > this.untang) { this.spin = 0.8; this.judge = { s: 'UNTANGLED! TEAMWORK', t: 0.9, c: '#7affb0' }; Audio.sfx('heart'); } this.untang = d[9];
    if (!was && this.tang) { this.shakeT = 0.3; this.judge = { s: 'TANGLED! BOTH TAP TOGETHER', t: 1.2, c: '#ffb0a0' }; }
    const nh = this.hit.join(','); for (let k = 0; k < nh.length; k++) if (nh[k] === '0' && hits[k] !== '0') { const i = (k % 3) === 1 ? 1 : 0; this.bump[i] = 0.5; } }
  drawObs(g, k, x, y) {
    if (k === 0) { g.fillStyle = '#4a7ac8'; g.fillRect(x - 11, y - 2, 22, 4); g.fillRect(x - 8, y - 3, 16, 6); g.fillStyle = '#9ac8ff'; g.fillRect(x - 6, y - 2, 6, 1); }
    else if (k === 1) { g.fillStyle = '#7a4a2a'; g.fillRect(x - 11, y - 8, 22, 3); g.fillRect(x - 9, y - 5, 2, 5); g.fillRect(x + 7, y - 5, 2, 5); g.fillStyle = '#8a5a34'; g.fillRect(x - 11, y - 14, 22, 3); g.fillStyle = '#5a3420'; g.fillRect(x - 9, y - 11, 2, 3); g.fillRect(x + 7, y - 11, 2, 3); }
    else { const b = Math.round(Math.abs(Math.sin(this.t * 6)) * 2); g.fillStyle = '#9a6a3a'; g.fillRect(x - 3, y - 6 - b, 6, 5); g.fillRect(x + 2, y - 11 - b, 4, 7); g.fillRect(x - 5, y - 9 - b, 3, 3); g.fillStyle = '#1a1220'; g.fillRect(x - 4, y - 8 - b, 1, 1); g.fillStyle = '#7a4a2a'; g.fillRect(x - 9, y - 2, 3, 2); g.fillRect(x + 7, y - 2, 3, 2); }
  }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, s = this.safe, t = this.t, d = this.d, gy = Math.round(VH * 0.6);
    g.fillStyle = '#9ad8f0'; g.fillRect(0, 0, VW, gy); g.fillStyle = '#c8ecff'; for (let i = 0; i < 4; i++) { const cx = ((i * 140 - d * 0.1) % (VW + 80) + VW + 80) % (VW + 80) - 40; g.fillRect(cx, 30 + i * 9, 34, 6); g.fillRect(cx + 6, 26 + i * 9, 20, 4); }
    for (let i = 0; i < 12; i++) { const tx = ((i * 70 - d * 0.4) % (VW + 70) + VW + 70) % (VW + 70) - 35; g.fillStyle = '#6a4a2a'; g.fillRect(tx, gy - 22, 4, 22); g.fillStyle = i % 2 ? '#4aa04a' : '#5ab85a'; g.fillRect(tx - 10, gy - 40, 24, 20); g.fillRect(tx - 6, gy - 46, 16, 8); }
    const ly = [gy + 12, gy + 26, gy + 40];
    g.fillStyle = '#6ac85a'; g.fillRect(0, gy, VW, VH - gy); g.fillStyle = '#d8c090'; g.fillRect(0, gy + 4, VW, 42); g.fillStyle = '#c0a878'; for (const y of [gy + 18, gy + 32]) for (let x = -(d % 20); x < VW; x += 20) g.fillRect(Math.round(x), y, 8, 1);
    g.fillStyle = '#5ab84a'; for (let x = -(d % 9); x < VW; x += 9) { g.fillRect(Math.round(x), gy + 3, 1, 2); g.fillRect(Math.round(x) + 4, gy + 46, 1, 2); }
    const wx = s.l + 70, X = dd => wx + (dd - d);
    // draw lane by lane, far to near, so overlaps read right
    for (let l = 0; l < 3; l++) {
      for (const r of this.rows) if (r.lanes.includes(l)) { const x = X(r.d); if (x > -20 && x < VW + 20) this.drawObs(g, r.k, x, ly[l]); }
      this.treats.forEach((tr, ti) => { if (tr.lane !== l || this.got[ti] !== '.') return; const x = X(tr.d); if (x < -10 || x > VW + 10) return; g.fillStyle = '#e8d0a0'; g.fillRect(x - 4, ly[l] - 6, 8, 2); g.fillRect(x - 5, ly[l] - 7, 2, 4); g.fillRect(x + 3, ly[l] - 7, 2, 4); });
      for (const i of [0, 1]) { if (this.L[i] !== l) continue; const y = ly[l], hx = wx, bump = this.bump[i] > 0 ? Math.round(Math.sin(this.bump[i] * 30) * 2) : 0;
        LEASH[i].forEach((dog, k) => { let dx = hx + 26 + k * 15 + bump, dy = y + (k ? 2 : -2); if (this.tang) { const a = t * 5 + k * 3 + i; dx = hx + 32 + Math.cos(a) * 6; dy = (ly[this.L[0]] + ly[this.L[1]]) / 2 + Math.sin(a) * 4; } else if (this.spin > 0) dx += Math.round(Math.sin(this.spin * 20 + k) * 4);
          g.strokeStyle = DOG_LEASH[dog]; g.beginPath(); g.moveTo(hx + 5, y - 12); if (this.tang) g.lineTo(hx + 22, (ly[this.L[0]] + ly[this.L[1]]) / 2 - 6); g.lineTo(dx - 3, dy - 7); g.stroke();
          drawDog(g, dog, dx, dy, t + k + i, 1, this.bump[i] > 0 ? 'pant' : 'run', true); });
        this.hero(g, i, this.tang ? 'idle' : 'run', hx, y, false, 10); }
    }
    if (this.tang) { const ky = (ly[this.L[0]] + ly[this.L[1]]) / 2 - 6, kx = wx + 22; g.strokeStyle = '#3a2a40'; g.beginPath(); for (let a = 0; a < 7; a += 0.5) g.lineTo(kx + Math.cos(a * 2) * (3 + a * 0.4), ky + Math.sin(a * 3) * 3); g.stroke(); }
    if (this.judge) drawText(g, this.judge.s, VW / 2, gy - 58, this.judge.c, { align: 'center', scale: 2, outline: INK });
    if (this.phase !== 'play') return;
    const mw = 150, mx = Math.round(VW / 2 - mw / 2), my = s.t + 15; box(g, mx, my, mw, 7, INK); g.fillStyle = '#ff8aa8'; g.fillRect(mx + 1, my + 1, Math.round((mw - 2) * this.hap / 100), 5); drawText(g, 'HAPPY ' + Math.round(this.hap) + '%', mx + mw + 8, my, CREAM, { align: 'left', outline: INK });
    g.fillStyle = INK; g.fillRect(mx, my + 9, mw, 2); g.fillStyle = '#7affb0'; g.fillRect(mx, my + 9, Math.round(mw * Math.min(1, d / DEND)), 2);
    if (this.tang) drawText(g, 'TANGLED! BOTH TAP TOGETHER TO SPIN FREE', VW / 2, my + 16, Math.floor(t * 4) % 2 ? GOLD : CREAM, { align: 'center', outline: INK });
    else { drawText(g, 'TAP TOP / BOTTOM TO CHANGE LANES. DON\'T CROSS ' + this.name(this.them).toUpperCase() + '!', VW / 2, my + 16, CREAM, { align: 'center', outline: INK });
      const tri = (x, y, up) => { for (let r = 0; r < 5; r++) { g.fillStyle = INK; g.fillRect(x - r - 1, up ? y + r - 1 : y - r - 1, r * 2 + 3, 3); } for (let r = 0; r < 5; r++) { g.fillStyle = CREAM; g.fillRect(x - r, up ? y + r : y - r, r * 2 + 1, 1); } };
      tri(s.l + 12, Math.round(VH * 0.3), true); tri(s.l + 12, VH - s.b - 10, false); }
    drawText(g, this.name(this.me) + ': ' + LEASH[this.me].map(n => n[0].toUpperCase() + n.slice(1)).join(' + '), VW - s.r - 8, VH - s.b - 12, this.col(this.me), { align: 'right', outline: INK });
  }
}
const DOG_LEASH = { fredrick: '#d83a3a', levi: '#3a8ae8', biscuit: '#e85aa8', pickles: '#5ac85a' };

// ---------------------------------------------------------------- Stargazing: the trunk blanket, two constellations, one shooting star caught together
const CONST = { stars: [[[0.12, 0.30], [0.20, 0.22], [0.30, 0.20], [0.38, 0.26], [0.33, 0.34], [0.20, 0.36]], [[0.62, 0.36], [0.66, 0.24], [0.74, 0.18], [0.82, 0.22], [0.86, 0.32], [0.78, 0.40]]],
  vtstars: [[[0.10, 0.36], [0.16, 0.24], [0.24, 0.18], [0.30, 0.26], [0.38, 0.22], [0.36, 0.36]], [[0.64, 0.20], [0.70, 0.30], [0.78, 0.24], [0.86, 0.30], [0.80, 0.40], [0.70, 0.40]]] };
const CNAMES = { stars: ['THE FLAT CAP', 'THE DOG NAMED BISCUIT'], vtstars: ['THE MOOSE', 'THE STOLEN PINECONE'] };
// 21: in Vermont the two skies become one: three bridge stars join the Moose to the Pinecone (left phone, BOTH, right phone)
const BRIDGE = [[0.45, 0.27], [0.51, 0.16], [0.57, 0.24]], JOINED = 'THE MOOSE WHO STOLE THE PINECONE';
class Stars extends Duo {
  init() { this.v = this.def.variant || 'stars'; this.prog = [0, 0]; this.shoot = null; this.tries = 0; this.caught = 0; this.tap = [-9, -9]; this.dur = this.v === 'vtstars' ? 55 : 40; this.sky = []; const r = rng(hashStr(this.v)); for (let i = 0; i < 90; i++) this.sky.push([r(), r() * 0.7, r()]); this.wish = 0; this.jp = 0; this.mid = [-9, -9]; }
  joinOn() { return this.v === 'vtstars' && this.prog[0] >= 6 && this.prog[1] >= 6 && this.jp < 3; }
  bpts() { return BRIDGE.map(([x, y]) => [Math.round(x * this.VW), Math.round(this.safe.t + 18 + y * (this.VH - 60))]); }
  myBridge(slot) { return this.joinOn() && (this.jp === 1 || this.jp === (slot === 0 ? 0 : 2)); }
  pts(i) { return CONST[this.v][i].map(([x, y]) => [Math.round(x * this.VW), Math.round(this.safe.t + 18 + y * (this.VH - 60))]); }
  local(inp) { const ev = [], me = this.me;
    for (const pr of inp.presses) { if (this.shoot) { ev.push('w'); continue; } if (this.joinOn()) { const B = this.bpts()[this.jp]; if (this.myBridge(me) && Math.hypot(pr.x - B[0], pr.y - B[1]) < 26) { ev.push('b'); Audio.sfx('gem'); } continue; } const P = this.pts(me), k = this.prog[me]; if (k < 6 && Math.hypot(pr.x - P[k][0], pr.y - P[k][1]) < 22) { ev.push('s'); Audio.sfx('gem'); } }
    if (inp.n && !inp.presses.length) ev.push(this.shoot ? 'w' : this.joinOn() ? 'b' : 's'); return { n: inp.n, ev }; }
  ai() { const ev = []; if (this.joinOn()) { const i = this.them; if (this.jp === 1) { if ((this.mid[this.me] > 0 && this.pt - this.mid[this.me] > 0.25) || Math.random() < 0.004) ev.push('b'); } else if (this.myBridge(i) && Math.random() < 0.03) ev.push('b'); return { ev }; } if (this.shoot) { if (this.pt - this.shoot.t0 > 0.5 && Math.random() < 0.08) ev.push('w'); } else if (this.prog[this.them] < 6 && Math.random() < 0.03) ev.push('s'); return { ev }; }
  sim(dt, ins) {
    for (const s of [0, 1]) for (const e of ins[s].ev || []) { if (e === 's' && this.prog[s] < 6) { this.prog[s]++; if (this.prog[s] === 6) this.confetti(s ? this.VW * 0.75 : this.VW * 0.25, this.VH * 0.3, 10); } else if (e === 'w' && this.shoot) this.tap[s] = this.pt;
      else if (e === 'b' && this.joinOn() && this.myBridge(s)) { if (this.jp === 1) { this.mid[s] = this.pt; if (this.mid[0] > 0 && this.mid[1] > 0 && Math.abs(this.mid[0] - this.mid[1]) < 1.0) { this.jp = 2; Audio.sfx('secret'); } } else { this.jp++; if (this.jp === 3) { this.confetti(this.VW / 2, this.VH * 0.25, 24); Audio.sfx('clear'); this.joinedT = this.pt; } } } }
    if (!this.shoot && this.prog[0] >= 6 && this.prog[1] >= 6 && this.pt > 4 && (this.v !== 'vtstars' || (this.jp >= 3 && this.pt > this.joinedT + 1.6))) { this.shoot = { t0: this.pt }; this.tap = [-9, -9]; Audio.sfx('secret'); }
    if (this.shoot) { const age = this.pt - this.shoot.t0;
      if (this.tap[0] > 0 && this.tap[1] > 0) { if (Math.abs(this.tap[0] - this.tap[1]) < 0.7) { this.caught = 1; this.end(); return; } this.tap = [-9, -9]; }
      if (age > 2.6) { this.shoot = null; this.tries++; if (this.tries >= 3) { this.end(); return; } } }
    if (this.pt > this.dur) this.end();
  }
  end() { const vt = this.v === 'vtstars'; this.finish(vt ? { title: this.caught ? 'Wished together, teeth chattering' : 'Too cold to wish, too beautiful to care', text: 'Twenty-two degrees. One blanket. Every star in Vermont. Two constellations, joined into one: the Moose Who Stole the Pinecone.', score: this.caught ? 100 : 60, key: this.def.key }
    : { title: this.caught ? 'You wished at the exact same time' : 'The stars will come back', text: 'Two constellations, drawn on the sky by two people lying on one blanket in a field by the path. Neither of you says what you wished for.', score: this.caught ? 100 : 60, key: this.def.key, keys: ['m005'] }); } // The Star They Both Picked (its old 'kiss' cutscene folded into car_kiss)
  pack() { return [this.prog[0], this.prog[1], this.shoot ? +this.shoot.t0.toFixed(2) : 0, this.tries, this.caught, this.jp, this.mid[0] > 0 ? 1 : 0, this.mid[1] > 0 ? 1 : 0]; }
  unpack(d) { if (d.length) { this.prog = [d[0], d[1]]; this.shoot = d[2] ? { t0: d[2] } : null; this.tries = d[3]; this.caught = d[4]; if (d[5] === 3 && this.jp < 3) this.confetti(this.VW / 2, this.VH * 0.25, 24); this.jp = d[5] || 0; this.midSeen = [d[6], d[7]]; } }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, t = this.t, vt = this.v === 'vtstars', gy = VH - 26;
    const gr = g.createLinearGradient(0, 0, 0, VH); gr.addColorStop(0, vt ? '#060a20' : '#0a0820'); gr.addColorStop(1, vt ? '#1a2a4a' : '#2a1a4a'); g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
    for (const [x, y, p] of this.sky) { g.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * (1 + p * 2) + p * 9)); g.fillStyle = p > 0.85 ? '#ffe8b0' : '#ffffff'; g.fillRect(Math.round(x * VW), Math.round(y * VH), 1, 1); } g.globalAlpha = 1;
    for (const i of [0, 1]) { const P = this.pts(i), k = this.prog[i];
      g.strokeStyle = i ? '#9ae8a8' : '#8ac8ff'; g.lineWidth = 1; g.beginPath(); for (let j = 0; j < Math.min(k, 6); j++) { const [x, y] = P[j]; if (j === 0) g.moveTo(x, y); else g.lineTo(x, y); } if (k >= 6) g.closePath(); g.stroke();
      P.forEach(([x, y], j) => { const done = j < k, next = j === k && this.phase === 'play' && !this.shoot; const r = next ? 3 + Math.round(Math.sin(t * 8)) : 2; g.fillStyle = done ? (i ? '#9ae8a8' : '#8ac8ff') : '#fff6e0'; g.fillRect(x - r, y, r * 2 + 1, 1); g.fillRect(x, y - r, 1, r * 2 + 1); if (next && i === this.me) { g.globalAlpha = 0.3; g.fillStyle = GOLD; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.globalAlpha = 1; } });
      if (k >= 6) drawText(g, CNAMES[this.v][i], i ? VW * 0.75 : VW * 0.25, P[5][1] + 12, i ? '#9ae8a8' : '#8ac8ff', { align: 'center', outline: INK });
    }
    if (this.v === 'vtstars' && this.prog[0] >= 6 && this.prog[1] >= 6) {
      const B = this.bpts(), A = this.pts(0)[4], Z = this.pts(1)[0], chain = [A, ...B, Z], done = this.jp >= 3;
      g.strokeStyle = done ? '#ffe8a0' : '#c8b8d0'; g.lineWidth = 1; g.beginPath(); g.moveTo(A[0], A[1]); for (let j = 0; j < this.jp; j++) g.lineTo(B[j][0], B[j][1]); if (done) g.lineTo(Z[0], Z[1]); g.stroke();
      if (!done) { g.globalAlpha = 0.25; g.setLineDash && g.setLineDash([2, 3]); g.beginPath(); g.moveTo(chain[this.jp][0], chain[this.jp][1]); for (let j = this.jp + 1; j < chain.length; j++) g.lineTo(chain[j][0], chain[j][1]); g.stroke(); g.setLineDash && g.setLineDash([]); g.globalAlpha = 1; }
      B.forEach(([x, y], j) => { const lit = j < this.jp, next = j === this.jp && this.phase === 'play', r = next ? 3 + Math.round(Math.sin(t * 8)) : 2; g.fillStyle = lit ? '#ffe8a0' : '#fff6e0'; g.fillRect(x - r, y, r * 2 + 1, 1); g.fillRect(x, y - r, 1, r * 2 + 1);
        if (next) { const mine = this.myBridge(this.me); if (mine) { g.globalAlpha = 0.3; g.fillStyle = GOLD; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.globalAlpha = 1; } drawText(g, j === 1 ? 'BOTH TAP' : (mine ? 'YOU' : this.name(j === 0 ? 0 : 1).toUpperCase()), x, y + 9, j === 1 ? GOLD : CREAM, { align: 'center', outline: INK }); } });
      if (done && !this.shoot) drawText(g, JOINED, VW / 2, Math.max(B[1][1] - 16, this.safe.t + 26), '#ffe8a0', { align: 'center', outline: INK });
    }
    if (this.shoot) { const a = Math.min(1, (this.pt - this.shoot.t0) / 2.4), x = VW * (0.1 + a * 0.8), y = VH * (0.12 + a * 0.18); for (let i = 0; i < 18; i++) { g.globalAlpha = 1 - i / 18; g.fillStyle = '#fff6c0'; g.fillRect(Math.round(x - i * 4), Math.round(y - i * 1.2), 2, 1); } g.globalAlpha = 1; g.fillStyle = '#ffffff'; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
      drawText(g, 'SHOOTING STAR! BOTH TAP TOGETHER!', VW / 2, VH / 2 - 10, GOLD, { align: 'center', scale: 2, outline: INK }); }
    // ground: the field beside the canal trail + blanket, or the snowy cabin clearing
    g.fillStyle = vt ? '#dfe8f4' : '#1e3524'; g.fillRect(0, gy, VW, VH - gy); if (!vt) { g.fillStyle = '#2c4a32'; for (let x = 4; x < VW; x += 9) g.fillRect(x, gy - 3 - (x * 7) % 6, 1, 3 + (x * 7) % 6); g.fillStyle = '#8a7a5a'; g.fillRect(VW - 90, gy + 4, 90, 3); g.fillStyle = '#ffd75e'; for (let x = 20; x < VW; x += 70) g.fillRect(x + (x * 3) % 20, gy - 8 - (x % 9), 2, 2); g.fillStyle = '#3a3a4a'; g.fillRect(VW - 60, gy - 40, 2, 40); g.fillStyle = '#ffe8a0'; g.fillRect(VW - 63, gy - 42, 8, 3); g.globalAlpha = 0.12; g.beginPath(); g.moveTo(VW - 63, gy - 40); g.lineTo(VW - 55, gy - 40); g.lineTo(VW - 40, gy); g.lineTo(VW - 78, gy); g.fill(); g.globalAlpha = 1; }
    else { for (let i = 0; i < 11; i++) { const x = (i * 53 + 17) % VW, h = 26 + (i % 3) * 7, base = gy + 1; g.fillStyle = '#2a1e18'; g.fillRect(x - 1, base - 5, 3, 5); for (let r = 0; r < h - 4; r++) { const w = Math.round(1 + (r % 8) * 0.9 + r * 0.22); g.fillStyle = '#12261e'; g.fillRect(x - w, base - h + r, w * 2 + 1, 1); if (r % 8 === 0 && r) { g.fillStyle = '#dfe8f4'; g.fillRect(x - w, base - h + r, w * 2 + 1, 1); } } g.fillStyle = '#dfe8f4'; g.fillRect(x, base - h - 1, 1, 2); } g.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) g.fillRect((i * 37 + t * 9 * (1 + i % 3)) % VW, (i * 23 + t * 16) % gy, 1, 1); }
    const cx = VW / 2; 
    g.fillStyle = '#c84a5a'; g.fillRect(cx - 24, gy - 4, 48, 4); g.fillStyle = '#ffd75e'; for (let x = cx - 22; x < cx + 24; x += 6) g.fillRect(x, gy - 3, 2, 2);
    this.hero(g, 0, 'sit', cx - 10, gy - 2, false, 2); this.hero(g, 1, 'sit', cx + 10, gy - 2, true, 2);
    if (vt && Math.floor(t * 2) % 3 === 0) { g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(cx - 4, gy - 26, 3, 2); g.fillRect(cx + 4, gy - 27, 3, 2); }
    if (this.phase !== 'play' || this.shoot) return;
    const mine = this.prog[this.me]; drawText(g, this.joinOn() ? 'JOIN THE TWO SKIES: TAP THE BRIDGE STARS (THE MIDDLE ONE TOGETHER)' : mine < 6 ? 'TAP YOUR STARS IN ORDER (THE GLOWING ONE)' : this.jp >= 3 ? '' : 'WAITING FOR ' + this.name(this.them).toUpperCase() + '\'S STARS...', VW / 2, this.safe.t + 15, CREAM, { align: 'center', outline: INK });
  }
}

// ---------------------------------------------------------------- Second Line: Earl plays a phrase, you two answer it, note by note
const ARW = ['LEFT', 'UP', 'RIGHT'];
class SecondLine extends Duo {
  init() { const r = rng(hashStr('earl-second-line')); this.rounds = []; for (let k = 0; k < 7; k++) { const len = 3 + Math.min(4, Math.floor(k * 0.8)); this.rounds.push(Array.from({ length: len }, () => r.int(0, 2))); } this.r = 0; this.j = 0; this.st = 0; this.miss = 0; this.dur = 70; this.judge = null; this.flash = -1; }
  showLen() { const sq = this.rounds[this.r]; return sq ? sq.length * 0.55 + 0.8 : 1; }
  owner(j) { return j % 2; }
  btns() { const VW = this.VW, VH = this.VH, w = 64, h = 38, y = VH - this.safe.b - h - 6; return [0, 1, 2].map(i => ({ x: Math.round(VW / 2 - 104 + i * 72), y, w, h, k: i })); }
  local(inp) { const ev = []; for (const p of inp.presses) for (const b of this.btns()) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y - 8) { ev.push('n' + b.k); this.flash = b.k; Audio.sfx('select'); }
    ['ArrowLeft', 'ArrowUp', 'ArrowRight'].forEach((k, i) => { if (Input.keyPressed(k)) { ev.push('n' + i); this.flash = i; } });
    if (inp.n && !inp.presses.length && !ev.length) { const sq = this.rounds[this.r]; if (sq && this.st > this.showLen() && this.owner(this.j) === this.me) ev.push('n' + sq[this.j]); } return { n: inp.n, ev }; }
  ai(dt) { const sq = this.rounds[this.r]; if (!sq || this.st < this.showLen() || this.owner(this.j) !== this.them) { this.aiW = 0; return { ev: [] }; } this.aiW = (this.aiW || 0) + dt; if (this.aiW > 0.55) { this.aiW = 0; return { ev: ['n' + (Math.random() < 0.92 ? sq[this.j] : (sq[this.j] + 1) % 3)] }; } return { ev: [] }; }
  sim(dt, ins) { this.st += dt; const sq = this.rounds[this.r]; if (!sq) return;
    const showing = this.st < this.showLen(); if (showing) { const ni = Math.floor((this.st - 0.4) / 0.55); if (ni >= 0 && ni < sq.length && ni !== this.lastNote) { this.lastNote = ni; Audio.sfx(['noteG4', 'noteC5', 'noteE5'][sq[ni]], 0.7); } }
    for (const s of [0, 1]) for (const e of ins[s].ev || []) { if (showing || this.owner(this.j) !== s) continue; const k = +e[1];
      if (k === sq[this.j]) { Audio.sfx(['noteG4', 'noteC5', 'noteE5'][k]); this.j++; if (this.j >= sq.length) { this.r++; this.j = 0; this.st = 0; this.lastNote = -1; this.judge = { s: this.r >= 7 ? 'THE WHOLE STREET IS DANCING!' : 'EARL: "YEAH, BABY!"', t: 1 }; this.confetti(this.VW / 2, this.VH * 0.4, 12); } }
      else { this.miss++; this.j = 0; this.st = 0; this.lastNote = -1; this.shakeT = 0.2; this.judge = { s: 'EARL: "ONE MORE TIME, FROM THE TOP!"', t: 1 }; Audio.sfx('whiff'); } }
    if (this.r >= 7 || this.pt > this.dur) this.finish({ title: this.r >= 6 ? 'You two joined the second line!' : 'Earl says you\'ve got soul (somewhere)', text: this.r + ' phrases answered, ' + this.miss + ' do-overs. Earl tips his hat: "Y\'all play like you\'ve been friends forever."', score: this.r, key: this.def.key });
  }
  after(dt) { if (this.judge) { this.judge.t -= dt; if (this.judge.t <= 0) this.judge = null; } }
  pack() { return [this.r, this.j, +this.st.toFixed(2), this.miss]; }
  unpack(d) { if (d.length) { if (d[3] > this.miss) this.shakeT = 0.2; [this.r, this.j, this.st, this.miss] = d; } }
  arrow(g, k, x, y, c) { g.fillStyle = c; if (k === 1) { g.fillRect(x - 1, y - 5, 3, 10); g.fillRect(x - 4, y - 2, 9, 2); g.fillRect(x - 3, y - 4, 7, 2); } else { const d = k === 0 ? -1 : 1; g.fillRect(x - 5, y - 1, 10, 3); g.fillRect(x + d * 2 - 1, y - 4, 3, 9); g.fillRect(x + d * 4 - 1, y - 2, 2, 5); } }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, t = this.t, s = this.safe, gy = VH - 56;
    g.fillStyle = '#e8b8a0'; g.fillRect(0, 0, VW, gy); for (let i = 0; i < 6; i++) { const x = i * 80 - 10; g.fillStyle = ['#e8c87a', '#a8d0c0', '#e89a8a', '#c8b0e0'][i % 4]; g.fillRect(x, 10, 74, gy - 10); g.fillStyle = '#1a1a22'; g.fillRect(x, 40, 74, 2); for (let k = 0; k < 9; k++) g.fillRect(x + k * 9, 40, 1, 12); g.fillStyle = '#2a5a3a'; g.fillRect(x + 10, 18, 12, 18); g.fillRect(x + 48, 18, 12, 18); }
    g.fillStyle = '#7a7a86'; g.fillRect(0, gy, VW, VH - gy); g.fillStyle = '#9a9aa6'; for (let x = 0; x < VW; x += 20) g.fillRect(x, gy + 2, 18, 1);
    const ea = this.app.npcSprites.earl; if (ea) { const f = (this.st < this.showLen() ? ea.talk : ea.idle)[Math.floor(t * 6) % 2]; g.drawImage(f, Math.round(VW / 2 - f.width / 2), gy - f.height + 1); }
    for (const i of [0, 1]) { const x = VW / 2 + (i ? 46 : -46), y = gy + Math.round(Math.abs(Math.sin(t * 6 + i)) * -3); this.hero(g, i, 'cheer', x, y, !!i, 6); g.fillStyle = i ? '#ffd75e' : '#ff5ab8'; g.fillRect(x - 8, y - 36, 16, 3); g.fillRect(x - 5, y - 38, 10, 2); g.fillStyle = '#5a4a3a'; g.fillRect(x, y - 33, 1, 10); }
    const sq = this.rounds[this.r]; if (!sq) return;
    const showing = this.st < this.showLen(), tw = sq.length * 26, tx = Math.round(VW / 2 - tw / 2), ty = s.t + 16;
    box(g, tx - 6, ty - 2, tw + 12, 30, CREAM, GOLD); drawText(g, 'PHRASE ' + (this.r + 1) + '/7', tx, ty, '#7a2a1a');
    sq.forEach((k, j) => { const x = tx + 13 + j * 26, y = ty + 18; const lit = showing ? Math.floor((this.st - 0.4) / 0.55) === j : j < this.j; const vis = showing ? (this.st - 0.4) / 0.55 >= j : true;
      if (!vis) return; this.arrow(g, k, x, y, lit ? '#e84a3a' : showing ? '#5a3a2a' : (j < this.j ? '#3a9a4a' : '#5a3a2a')); if (!showing) this.face(g, this.owner(j), x - 6, y - 16 + 16); if (!showing && j === this.j && Math.floor(t * 4) % 2) { g.fillStyle = GOLD; g.fillRect(x - 8, y + 6, 16, 2); } });
    if (this.judge) drawText(g, this.judge.s, VW / 2, VH / 2 - 30, GOLD, { align: 'center', outline: INK });
    if (this.phase !== 'play') return;
    const myTurn = !showing && this.owner(this.j) === this.me; drawText(g, showing ? 'LISTEN TO EARL...' : myTurn ? 'YOUR NOTE!' : this.name(this.them).toUpperCase() + '\'S NOTE...', VW / 2, ty + 34, myTurn ? GOLD : CREAM, { align: 'center', outline: INK });
    for (const b of this.btns()) { const hi = this.flash === b.k; box(g, b.x, b.y, b.w, b.h, hi ? '#5a3a2a' : '#3a2a22', myTurn ? GOLD : '#6a4a3a'); this.arrow(g, b.k, b.x + b.w / 2, b.y + 14, myTurn ? CREAM : '#8a7a6a'); drawText(g, ARW[b.k], b.x + b.w / 2, b.y + b.h - 10, myTurn ? CREAM : '#8a7a6a', { align: 'center' }); } if (this.flash >= 0 && Math.random() < 0.2) this.flash = -1;
  }
}

// ---------------------------------------------------------------- The Raven's Song: a sing-along on the river steps (karaoke lyrics, alternate lines, chorus together, no fail state)
// Song: "House of the Rising Sun" (traditional) performed by eric, julie, matt, richard, CC BY 2.0, trimmed from the archive.org upload. Line times are seconds into the trimmed clip.
const RAVEN_LYRICS = [ // [start, end, text, who]  who: 0 = host phone, 1 = guest phone, 2 = together
  [6.7, 15.3, 'There is a house in New Orleans', 0], [15.5, 24.0, 'They call the Rising Sun', 1], [26.5, 33.0, 'It\'s been the ruin of many', 0], [33.2, 38.0, 'poor girls, and me', 1], [38.3, 44.0, 'Oh God, I\'m one', 2],
  [46.1, 53.0, 'My mama was a tailor', 1], [54.0, 64.0, 'She sewed my new blue jeans', 0], [66.9, 76.0, 'My daddy was a gambling man', 1], [76.3, 84.0, 'Down, down in New Orleans', 2],
  [85.7, 94.5, 'Now the only thing a gambling man needs', 0], [95.3, 103.5, 'Is a suitcase and a trunk', 1], [105.0, 113.5, 'And the only time he\'s satisfied', 0], [114.0, 123.0, 'Is when he\'s on a drunk', 2],
  [124.7, 134.0, 'He fills the glass up to the brim', 1], [134.6, 142.0, 'Then he deals the cards around', 0], [144.1, 153.5, 'And the only satisfaction that he gets out of life', 1], [153.9, 161.5, 'Is rambling from town to town', 2],
];
const RAVEN_END = 162.5, RAVEN_DUR = 167.5;
// trimmed default (Jim: "it's too long"): two verses, ending on the together line "Down, down in New Orleans" (~90 s instead of ~170 s)
const RAVEN_N = 9, RAVEN_CUT_END = 85.0, RAVEN_CUT_DUR = 89.5;
const RAVEN_SKIP_LINE = 'Hey man, that\'s awesome. Great song! We gotta get goin\'.';
class Busker extends Duo {
  init() {
    this.coins = 0; this.sum = 0; this.cov = [0, 0]; this.amt = [0, 0]; this.li = -1; this.harm = 0; this.kc = [0, 0]; this.tapFx = [0, 0]; this.fly = []; this.held = [false, false]; this.pulse = 0; this.lastLi = -1;
    this.mic = { on: false, level: 0, active: false, err: '', thr: 0.03, floor: 0 }; this.pickT = -1; this.votes = [false, false]; this.skipT = -1;
    if (Audio.ctx) Audio.load('music/raven-song.m4a');
  }
  start() { this.began = true; Audio.playOnce('raven'); }
  lineAt(pt) { if (this.skipT >= 0) return -1; for (let i = 0; i < RAVEN_N; i++) { const L = RAVEN_LYRICS[i]; if (pt >= L[0] - 0.3 && pt <= L[1] + 0.5) return i; } return -1; }
  sings(i, who) { return who === 2 || who === i; }
  micRect() { return { x: 4 + this.safe.l, y: this.safe.t + 15, w: 56, h: 13 }; }
  skipRect() { const m = this.micRect(); return { x: m.x, y: m.y + 17, w: 78, h: 13 }; }
  // the old tap-to-vote SKIP button is replaced by the shared HOLD TO SKIP corner (skiphold.js); a both-phones hold lands here
  skipNow() { if (this.phase !== 'play') { this.finish2({ title: 'Gotta get goin\'', text: 'James: "' + RAVEN_SKIP_LINE + '"', key: this.def.key, skipped: true }); return; } this.votes = [true, true]; }
  onSkip(p) { return false; const r = this.skipRect(); return this.phase === 'play' && this.skipT < 0 && p && p.x >= r.x - 3 && p.x <= r.x + r.w + 3 && p.y >= r.y - 3 && p.y <= r.y + r.h + 3; }
  votesNeed() { return this.aiOn ? 1 : 2; }
  onMic(p) { const r = this.micRect(); return p && p.x >= r.x - 3 && p.x <= r.x + r.w + 3 && p.y >= r.y - 3 && p.y <= r.y + r.h + 3; }
  toggleMic() {
    const m = this.mic; Audio.sfx('select');
    if (m.on) { this.stopMic(); return; }
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { m.err = 'no mic here'; return; }
    m.err = 'asking...'; navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(stream => {
      if (this.mic.on || this.phase === 'done') { stream.getTracks().forEach(t => t.stop()); return; }
      const AC = window.AudioContext || window.webkitAudioContext, ctx = new AC(), src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser(); an.fftSize = 1024; src.connect(an);
      Object.assign(this.mic, { on: true, stream, ctx, an, buf: new Float32Array(an.fftSize), err: '', floor: 0, cal: 0 });
    }).catch(() => { this.mic.err = 'mic blocked: tap to sing'; });
  }
  stopMic() { const m = this.mic; try { m.stream && m.stream.getTracks().forEach(t => t.stop()); m.ctx && m.ctx.close(); } catch (e) {} Object.assign(m, { on: false, stream: null, ctx: null, an: null, level: 0, active: false }); }
  micPoll(dt) { const m = this.mic; if (!m.on || !m.an) return; m.an.getFloatTimeDomainData(m.buf); let s = 0; for (const v of m.buf) s += v * v; const r = Math.sqrt(s / m.buf.length); m.level += (r - m.level) * 0.5;
    if (m.cal < 0.8) { m.cal += dt; m.floor = Math.max(m.floor, r); m.thr = Math.max(0.02, m.floor * 2.2); } m.active = m.cal >= 0.8 && m.level > m.thr; }
  local(inp, dt) {
    const ev = []; let n = 0; for (const p of inp.presses) { if (this.onMic(p)) this.toggleMic(); else if (this.onSkip(p)) { if (!this.votes[this.me]) { ev.push('v'); this.votes[this.me] = true; Audio.sfx('select'); } } else { ev.push('k'); n++; } }
    if (Input.keyPressed('Space', 'KeyZ', 'Enter')) { ev.push('k'); n++; }
    let h = inp.ptrs.some(p => !this.onMic(p) && !this.onSkip(p)) || Input.keys.has('Space') || Input.keys.has('KeyZ'); this.micPoll(dt || 0.016); if (this.mic.on && this.mic.active) h = true;
    if (n) { this.tapFx[this.me] = 0.25; Audio.sfx('twinkle', 0.9 + Math.random() * 0.4); } this.held[this.me] = h; return { n, ev, h };
  }
  ai() { const i = this.lineAt(this.pt), L = RAVEN_LYRICS[i]; const on = L && this.sings(this.them, L[3]); const ev = []; if (on && Math.random() < 0.025) ev.push('k'); return { n: ev.length, ev, h: !!on && Math.random() > 0.1 }; }
  closeLine(i) { const L = RAVEN_LYRICS[i]; if (!L) return; const sg = [0, 1].filter(p => this.sings(p, L[3])); const avg = sg.reduce((a, p) => a + this.cov[p], 0) / sg.length; this.sum += avg; const c = Math.round(avg * 3 + (avg > 0.5 ? 0.5 : 0)); this.coins += c; if (L[3] === 2 && this.cov[0] > 0.55 && this.cov[1] > 0.55) this.harm++; this.spawnCoins(c, L[3] === 1 ? 1 : 0); this.cov = [0, 0]; this.amt = [0, 0]; }
  spawnCoins(n, who) { for (let i = 0; i < n; i++) this.fly.push({ side: who, t: -i * 0.12, dur: 0.9 }); }
  sim(dt, ins) {
    this.held = [!!ins[0].h, !!ins[1].h]; for (const p of [0, 1]) { const k = (ins[p].ev || []).filter(e => e === 'k').length; if (k) { this.kc[p] += k; this.tapFx[p] = 0.25; } if ((ins[p].ev || []).includes('v')) this.votes[p] = true; }
    if (this.skipT < 0 && this.votes.filter(Boolean).length >= this.votesNeed()) { this.skipT = 0; if (this.li >= 0) { this.closeLine(this.li); this.li = -1; } Audio.fadeOut(1.4); }
    if (this.skipT >= 0) { this.skipT += dt; if (this.skipT > 1.2 && this.pickT < 0) { this.pickT = 0; Audio.sfx('artifact'); }
      if (this.skipT > 5.2) { const lite = Math.min(1, this.sum / Math.max(1, RAVEN_N) * 1.1), lights = this.lights(); this.finish({ title: 'Gotta get goin\'', text: 'James: "' + RAVEN_SKIP_LINE + '" Corvin laughs, tips his hat, and presses his guitar pick into your hand: "Keep it. Keep each other." ' + this.coins + ' coins in the case.', score: Math.round(lite * 100), key: this.def.key }); }
      return; }
    const i = this.lineAt(this.pt);
    if (i !== this.li) { if (this.li >= 0) this.closeLine(this.li); this.li = i; }
    if (i >= 0) { const L = RAVEN_LYRICS[i], len = L[1] - L[0]; for (const p of [0, 1]) if (this.sings(p, L[3])) { if (this.held[p]) this.amt[p] += dt; this.amt[p] += (ins[p].ev || []).filter(e => e === 'k').length * 0.4; this.cov[p] = Math.min(1, this.amt[p] / (len * 0.7)); } }
    if (this.pt > RAVEN_CUT_END && this.pickT < 0) { this.pickT = 0; Audio.sfx('artifact'); Audio.fadeOut(3.5); }
    if (this.pt > RAVEN_CUT_DUR) { const lite = this.sum / RAVEN_N, lights = this.lights(); Audio.fadeOut(1.5);
      const title = lite >= 0.8 ? 'The whole river heard you' : lite >= 0.5 ? 'A soulful duet' : 'Two voices, one river';
      this.finish({ title, text: this.coins + ' coins in the case, ' + lights + ' lights up on the steps' + (this.harm ? ', ' + this.harm + ' sweet harmonies' : '') + '. Corvin puts his guitar pick in your hand: "Keep it. Keep each other."', score: Math.round(lite * 100), key: this.def.key }); }
  }
  finish(res) { this.stopMic(); super.finish(res); }
  vis() { return Math.min(1, (this.sum / RAVEN_N) / 0.8 * (0.35 + 0.65 * Math.min(1, this.pt / 80))); }
  lights() { return Math.round(this.vis() * 16); }
  after(dt) {
    this.pulse += dt; for (const k of [0, 1]) if (this.tapFx[k] > 0) this.tapFx[k] -= dt;
    for (const f of this.fly) f.t += dt; this.fly = this.fly.filter(f => f.t < f.dur);
    if (this.phase === 'play' && this.mic.on && !this.host) this.micPoll(dt);
    if (this.app.scene !== this && this.mic.on) this.stopMic();
  }
  pack() { return [this.coins, Math.round(this.sum * 100), Math.round(this.cov[0] * 100), Math.round(this.cov[1] * 100), this.li, this.harm, this.kc[0], this.kc[1], this.held[0] ? 1 : 0, this.held[1] ? 1 : 0, this.pickT >= 0 ? 1 : 0, (this.votes[0] ? 1 : 0) + (this.votes[1] ? 2 : 0), this.skipT >= 0 ? 1 : 0]; }
  unpack(d) { if (!d.length) return; if (d[0] > this.coins) this.spawnCoins(d[0] - this.coins, this.li >= 0 && RAVEN_LYRICS[this.li] && RAVEN_LYRICS[this.li][3] === 1 ? 1 : 0); this.coins = d[0]; this.sum = d[1] / 100; this.cov = [d[2] / 100, d[3] / 100]; this.li = d[4]; this.harm = d[5]; for (const p of [0, 1]) if (d[6 + p] > this.kc[p]) { this.kc[p] = d[6 + p]; this.tapFx[p] = 0.25; } this.held = [!!d[8], !!d[9]]; if (d[10] && this.pickT < 0) this.pickT = 0; if (d[11] != null) { const mine = this.votes[this.me]; this.votes = [!!(d[11] & 1), !!(d[11] & 2)]; if (mine) this.votes[this.me] = true; } if (d[12] && this.skipT < 0) { this.skipT = 0; Audio.fadeOut(1.4); } }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, t = this.t, s = this.safe, play = this.phase === 'play' || this.phase === 'done', pt = play ? this.pt : 0, k = Math.min(1, Math.max(0, pt / 80)), vis = this.vis();
    if (this.pickT >= 0 && this.phase === 'play') this.pickT += 1 / 60;
    drawBackground(g, this.bg, 0, 0, VW, VH, t);
    // golden hour slides into night as the song goes on
    const dusk = Math.pow(k, 1.2); g.fillStyle = '#d88a5a'; g.globalAlpha = 0.14 * (1 - k); g.fillRect(0, 0, VW, VH); g.fillStyle = '#10143a'; g.globalAlpha = 0.66 * dusk; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1;
    if (dusk > 0.35) { g.fillStyle = '#fff6d8'; g.globalAlpha = Math.min(1, (dusk - 0.35) * 2); for (let i = 0; i < 26; i++) g.fillRect((i * 97 + 13) % VW, 6 + (i * 53) % Math.round(VH * 0.38), 1, 1); g.globalAlpha = 1; }
    const hz = Math.round(108 * (VH / 200)), gy = VH - 66, cx = Math.round(VW / 2);
    // river sparkle + lantern reflections
    g.fillStyle = '#fff2d0'; g.globalAlpha = 0.5 * (1 - dusk); for (let i = 0; i < 26; i++) { const x = (i * 71 + Math.floor(t * 8)) % VW, y = hz + 4 + (i * 37) % Math.max(10, gy - hz - 10); if (Math.sin(t * 3 + i) > 0.5) g.fillRect(x, y, 3, 1); } g.globalAlpha = 1;
    const nL = 6 + Math.round(vis * 10);
    for (let i = 0; i < nL; i++) { const lx = ((i * 83 + 20) % (VW - 20)) + 10, ly = hz + 12 + ((i * 29) % Math.max(12, gy - hz - 24)), lit = i < 4 + vis * 12, bob = Math.round(Math.sin(t * 1.3 + i) * 1), gl = (lit ? 0.55 + 0.3 * vis : 0.2) * (0.35 + 0.65 * dusk);
      g.globalAlpha = gl * 0.35; g.fillStyle = '#ffb45a'; g.beginPath(); g.arc(lx + 2, ly + bob, 7, 0, 7); g.fill(); g.globalAlpha = gl; g.fillStyle = '#c8402a'; g.fillRect(lx, ly - 2 + bob, 5, 4); g.fillStyle = lit ? '#ffe28a' : '#8a5a3a'; g.fillRect(lx + 1, ly - 1 + bob, 3, 2); g.fillStyle = '#ffb45a'; g.globalAlpha = gl * 0.45; for (let r = 0; r < 5; r++) g.fillRect(lx + 1 + (r % 2), ly + 3 + r * 2 + bob, 3 - (r % 2), 1); g.globalAlpha = 1; }
    // stone landing and steps
    g.fillStyle = '#6a5a64'; g.fillRect(0, gy, VW, VH - gy); for (let r = 0; r < 4; r++) { g.fillStyle = r % 2 ? '#7a6a72' : '#8a7a80'; g.fillRect(0, gy + 3 + r * 13, VW, 10); g.fillStyle = '#4a3c48'; g.fillRect(0, gy + 13 + r * 13, VW, 2); }
    g.fillStyle = '#12082a'; g.globalAlpha = 0.45 * dusk; g.fillRect(0, gy - 1, VW, VH - gy + 1); g.globalAlpha = 1;
    // crowd on the steps: dark silhouettes, phone lights and lighters rise as you sing together
    const nLit = this.lights(), spots = []; for (let i = 0; i < 16; i++) spots.push([(i < 8 ? 14 + i * 22 : VW - 14 - (i - 8) * 22) + ((i * 7) % 5), gy + 4 + (i % 3) * 3]);
    spots.forEach((p, i) => { g.fillStyle = '#1e1428'; g.fillRect(p[0] - 3, p[1] - 5, 6, 8); g.beginPath(); g.fillStyle = '#2a1c34'; g.arc(p[0], p[1] - 8, 3, 0, 7); g.fill(); g.fillStyle = '#2a1c34'; g.fillRect(p[0] - 3, p[1] - 5, 6, 1);
      if (i < nLit) { const fl = 0.7 + 0.3 * Math.sin(t * 9 + i * 1.7); const ph = i % 3 === 1; g.globalAlpha = 0.2 * fl; g.fillStyle = ph ? '#bfe4ff' : '#ffb45a'; g.beginPath(); g.arc(p[0] + 4, p[1] - 10, 7, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = ph ? '#e8f6ff' : '#ff9a2a'; g.fillRect(p[0] + 4, p[1] - 12 - (ph ? 0 : Math.round(fl)), ph ? 3 : 2, ph ? 4 : 3); if (!ph) { g.fillStyle = '#ffe066'; g.fillRect(p[0] + 4, p[1] - 11, 2, 1); } g.fillStyle = '#2a1c34'; g.fillRect(p[0] + 3, p[1] - 8, 3, 4); } });
    // Corvin: back to us, looking out over the Mississippi like in the real photo; turns around for the finale
    const co = this.app.npcSprites.corvin, fin = this.pickT >= 0;
    if (co) { const strum = Math.floor(t * 3.2) % 2; let f = fin ? co.happy[0] : co.back[strum]; g.drawImage(f, Math.round(cx - f.width / 2), gy - f.height + 3 - (strum && !fin ? 0 : 0)); if (!fin && this.began && Math.sin(t * 3.2) > 0.9) { g.fillStyle = '#ffe8a0'; g.fillRect(cx + 5, gy - 8, 3, 1); } }
    // feathers swirling around him, more the better you sing
    const nf = Math.round(vis * 7) + (this.harm ? 1 : 0); for (let i = 0; i < nf; i++) { const a = t * 0.8 + i * 2.4, fx = cx + Math.cos(a) * (24 + i * 3), fy = gy - 40 + Math.sin(a * 1.3) * 10 - i * 3; g.fillStyle = '#fffaf0'; g.fillRect(Math.round(fx), Math.round(fy), 3, 1); g.fillStyle = '#c0a8e8'; g.fillRect(Math.round(fx) + 1, Math.round(fy) + 1, 2, 1); }
    // the guitar case with the coins
    const cax = cx + 26, cay = gy + 2; g.fillStyle = '#1a1220'; g.fillRect(cax - 15, cay - 3, 30, 8); g.fillStyle = '#7a2a3a'; g.fillRect(cax - 14, cay - 2, 28, 5); g.fillStyle = GOLD; for (let i = 0; i < Math.min(40, this.coins); i++) g.fillRect(cax - 12 + (i * 5) % 25, cay - 1 + (i % 3), 2, 1);
    // the two of them on the steps
    const sx = [cx - 78, cx + 78]; const pos = { 0: sx[0], 1: sx[1] }; const ph0 = this.me; const side = (pl) => pl === this.me ? 0 : 1; const L = this.li >= 0 ? RAVEN_LYRICS[this.li] : null;
    for (const pl of [0, 1]) { const x = pos[side(pl)], on = this.phase === 'play' && L && this.sings(pl, L[3]) && this.held[pl]; this.hero(g, pl, fin ? 'cheer' : on ? (L[3] === 2 ? 'cheer' : 'talk') : 'idle', x, gy + 6, side(pl) === 1, on ? 7 : 4);
      if (this.tapFx[pl] > 0) { const x2 = x + (side(pl) ? -12 : 12); g.fillStyle = '#ffe8a0'; g.fillRect(x2, gy - 20, 1, 3); g.fillRect(x2 - 1, gy - 22, 3, 1); }
      if (on) for (let n = 0; n < 2; n++) { const px = x + (side(pl) ? -8 : 8) + Math.sin(t * 5 + n * 2) * 3, py = gy - 28 - ((t * 14 + n * 9) % 14); drawText(g, '~', Math.round(px), Math.round(py), '#ffe8a0', { outline: INK }); } }
    // finale: Corvin's guitar pick floats to the two of them
    if (fin) { const k2 = Math.min(1, this.pickT / 1.6), px = cx + (1 - k2) * 6, py = gy - 40 + k2 * 4 - Math.sin(k2 * Math.PI) * 14; g.globalAlpha = 0.35; g.fillStyle = '#ffd75e'; g.beginPath(); g.arc(px, py, 10 + Math.sin(t * 6) * 1.5, 0, 7); g.fill(); g.globalAlpha = 1; g.drawImage(icon('pick', '#2e2670', '#d8a032'), Math.round(px - 7), Math.round(py - 7), 14, 14); drawText(g, '"Keep it. Keep each other."', cx, gy - 78, CREAM, { align: 'center', outline: INK }); }
    // flying coins
    for (const f of this.fly) { if (f.t < 0) continue; const k3 = f.t / f.dur, x0 = sx[f.side], x = x0 + (cax - x0) * k3, y = gy - 24 - Math.sin(k3 * Math.PI) * 26 + k3 * 20; g.fillStyle = GOLD; g.fillRect(Math.round(x), Math.round(y), 3, 3); g.fillStyle = '#fff6c0'; g.fillRect(Math.round(x), Math.round(y), 1, 1); }
    if (this.skipT >= 0 && this.skipT < 5.2) { const ji = this.app.chars[0] === 'james' ? 0 : 1, jx = sx[side(ji)], lines = wrapText(RAVEN_SKIP_LINE, 130), w = Math.max(...lines.map(l => textWidth(l))) + 10, h = lines.length * 9 + 6, bx2 = Math.round(Math.max(s.l + 2, Math.min(VW - s.r - w - 2, jx - w / 2))), by2 = gy - 44 - h, a = Math.min(1, this.skipT * 4);
      g.globalAlpha = a; box(g, bx2, by2, w, h, CREAM, INK); g.fillStyle = CREAM; g.fillRect(Math.round(jx) - 2, by2 + h, 5, 3); lines.forEach((l, q) => drawText(g, l, bx2 + 5, by2 + 4 + q * 9, INK)); g.globalAlpha = 1; }
    if (this.phase !== 'play') return;
    // HUD: song progress, mic button, sing bars, karaoke panel
    const bw = Math.min(200, VW - 140), bx = Math.round(cx - bw / 2), by = s.t + 17; g.fillStyle = INK; g.fillRect(bx - 1, by - 1, bw + 2, 5); g.fillStyle = '#4a3a66'; g.fillRect(bx, by, bw, 3); g.fillStyle = '#ffb85a'; g.fillRect(bx, by, Math.round(bw * Math.min(1, pt / RAVEN_CUT_END)), 3); drawText(g, '' + this.coins, bx + bw + 8, by - 3, GOLD, { outline: INK }); g.drawImage(icon('coin', GOLD, '#fff6c0'), bx + bw + 8 + textWidth('' + this.coins) + 3, by - 4, 8, 8);
    const mr = this.micRect(), mo = this.mic.on; box(g, mr.x, mr.y - 2, mr.w, mr.h, mo ? '#3a2a4a' : '#2a1e3a', mo ? '#7affb0' : '#4a3a66'); drawText(g, mo ? (this.mic.cal < 0.8 ? 'MIC...' : 'MIC ON') : 'MIC', mr.x + mr.w / 2, mr.y + 1, mo ? '#7affb0' : '#c8b8d0', { align: 'center' }); if (mo) { g.fillStyle = '#7affb0'; g.fillRect(mr.x + 2, mr.y + mr.h - 3, Math.round(Math.min(1, this.mic.level * 8) * (mr.w - 4)), 1); } else if (this.mic.err) drawText(g, this.mic.err, mr.x + mr.w + 6, mr.y + 1, '#c8b8d0', { outline: INK });
    if (this.skipT < 0 && this.legacySkip) { const sr = this.skipRect(), mv = this.votes[this.me], nv = this.votes.filter(Boolean).length, need = this.votesNeed(); box(g, sr.x, sr.y - 2, sr.w, sr.h, mv ? '#3a2a4a' : '#2a1e3a', mv ? GOLD : '#4a3a66'); drawText(g, need > 1 ? 'SKIP ' + nv + '/2' : 'SKIP SONG', sr.x + sr.w / 2, sr.y + 1, mv ? GOLD : '#c8b8d0', { align: 'center' }); if (mv && nv < need) drawText(g, 'waiting for ' + this.name(this.them), sr.x, sr.y + 13, '#8a7a9a', { outline: INK }); }
    const ph = Math.round(VH - 50), pw = Math.min(VW - 16, 420), px0 = Math.round(cx - pw / 2);
    if (fin && this.li < 0) return; g.globalAlpha = 0.82; g.fillStyle = '#140c24'; g.fillRect(px0, ph, pw, 44); g.globalAlpha = 1; g.fillStyle = '#4a3a66'; g.fillRect(px0, ph, pw, 1);
    // who sings this line
    const nxt = (() => { if (this.skipT >= 0) return -1; let j = this.li >= 0 ? this.li + 1 : RAVEN_LYRICS.findIndex(q => q[0] > pt); return j >= 0 && j < RAVEN_N ? j : -1; })(), curI = this.li >= 0 ? this.li : nxt, CL = curI >= 0 ? RAVEN_LYRICS[curI] : null;
    if (!CL) { drawText(g, '...', cx, ph + 18, '#c8b8d0', { align: 'center', scale: 2 }); return; }
    const mine = this.sings(this.me, CL[3]), who = CL[3] === 2 ? 'TOGETHER!' : CL[3] === this.me ? 'YOUR LINE' : this.name(CL[3]).toUpperCase() + '\'S LINE', active = this.li >= 0 || (CL[0] - pt) < 1.5;
    drawText(g, who, px0 + 6, ph + 4, CL[3] === 2 ? '#7affd0' : mine ? GOLD : '#c8b8d0', { outline: INK }); drawText(g, mine ? (this.mic.on ? 'SING OUT LOUD!' : 'HOLD to sing  TAP to strum') : 'listen & hum along', px0 + pw - 6, ph + 4, mine ? CREAM : '#8a7a9a', { align: 'right' });
    // sing bars (me left, friend right)
    const sb = (pl, x, w) => { const on = this.sings(pl, CL[3]); g.fillStyle = INK; g.fillRect(x - 1, ph - 7, w + 2, 6); g.fillStyle = '#3a2a4a'; g.fillRect(x, ph - 6, w, 4); g.fillStyle = on ? this.col(pl) : '#5a4a6a'; g.fillRect(x, ph - 6, Math.round(w * (on ? this.cov[pl] : 0)), 4); if (on && this.cov[pl] >= 1) { g.fillStyle = '#fff6c0'; g.fillRect(x + w - 2, ph - 6, 2, 4); } };
    const hw = Math.min(100, Math.round((pw - 40) / 2)); this.face(g, this.me, px0 + 2, ph - 15); sb(this.me, px0 + 18, hw); this.face(g, this.them, px0 + pw - hw - 32, ph - 15); sb(this.them, px0 + pw - hw - 16, hw);
    // karaoke text with a bouncing ball
    const txt = CL[2], sc = textWidth(txt, 2) <= pw - 16 ? 2 : 1, tw = textWidth(txt, sc), tx = Math.round(cx - tw / 2), ty = ph + 17; const prog = this.li === curI ? Math.min(1, Math.max(0, (pt - CL[0]) / Math.max(1, CL[1] - CL[0] - 0.6))) : 0;
    drawText(g, txt, tx, ty, active ? CREAM : '#9a8aa8', { scale: sc, outline: INK });
    if (prog > 0) { g.save(); g.beginPath(); g.rect(tx - 2, ty - 3, Math.round(tw * prog) + 2, 22); g.clip(); drawText(g, txt, tx, ty, GOLD, { scale: sc, outline: INK }); g.restore(); }
    if (active) { const bxp = tx + tw * prog, bph = (pt * 2.2) % 1, byp = ty - 6 - Math.abs(Math.sin(bph * Math.PI)) * 7; g.fillStyle = INK; g.fillRect(Math.round(bxp) - 3, Math.round(byp) - 1, 6, 6); g.fillStyle = '#ff8ab0'; g.fillRect(Math.round(bxp) - 2, Math.round(byp), 4, 4); g.fillStyle = '#fff6e0'; g.fillRect(Math.round(bxp) - 1, Math.round(byp), 1, 1); }
    const nx = curI + 1 < RAVEN_N ? RAVEN_LYRICS[curI + 1] : null; if (nx) drawText(g, nx[2], cx, ph + 35, '#8a7a9a', { align: 'center' });
  }
}

// ---------------------------------------------------------------- Tomatoes & Mashed Potatoes: dinner at the cottage, the very last side game
class Harvest extends Duo {
  init() { const r = rng(hashStr('cottage-dinner')); this.toms = []; for (let i = 0; i < 26; i++) this.toms.push({ x: 0.08 + (i % 13) * 0.034 + (Math.floor(i / 13)) * 0.017, y: 0.42 + (Math.floor(i / 13)) * 0.16 + r() * 0.06, ripe: 2 + i * 1.3 + r() * 2, life: 6 }); this.picked = this.toms.map(() => 0); this.mash = 0; this.lastM = -9; this.splat = 0; this.tomN = 0; this.dur = 40; this.judge = null; this.table = 0; }
  picker() { return this.pt < this.dur / 2 ? 0 : 1; }
  tstate(i) { const T = this.toms[i], a = this.pt - T.ripe; return this.picked[i] ? 'gone' : a < -2 ? 'green' : a < 0 ? 'orange' : a < T.life ? 'red' : 'gone'; }
  tpos(i) { const T = this.toms[i]; return [Math.round(T.x * this.VW), Math.round(T.y * this.VH)]; }
  local(inp) { const ev = [], me = this.me;
    if (this.picker() === me) { for (const p of inp.presses) { let best = -1, bd = 14; this.toms.forEach((T, i) => { const st = this.tstate(i); if (st === 'gone') return; const [x, y] = this.tpos(i), d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = i; } }); if (best >= 0) ev.push('t' + best); }
      if (inp.n && !inp.presses.length) { const i = this.toms.findIndex((T, i) => this.tstate(i) === 'red'); if (i >= 0) ev.push('t' + i); } }
    else if (inp.n) ev.push('m');
    return { n: inp.n, ev }; }
  ai() { const ev = []; if (this.picker() === this.them) { const i = this.toms.findIndex((T, i) => this.tstate(i) === 'red'); if (i >= 0 && Math.random() < 0.05) ev.push('t' + i); } else if (this.pt - this.lastM > 0.3 && Math.random() < 0.2) ev.push('m'); return { ev }; }
  sim(dt, ins) { this.splat = Math.max(0, this.splat - dt);
    for (const s of [0, 1]) for (const e of ins[s].ev || []) {
      if (e[0] === 't') { const i = +e.slice(1), st = this.tstate(i); if (st === 'red') { this.picked[i] = 1; this.tomN++; Audio.sfx('gem'); this.judge = { s: 'RIPE!', t: 0.4, c: '#ff7a5a' }; } else if (st === 'green' || st === 'orange') this.judge = { s: 'NOT YET, LITTLE GUY', t: 0.5, c: '#9ae86a' }; }
      else if (e === 'm') { if (this.pt - this.lastM < 0.17) { this.splat = 0.5; this.mash = Math.max(0, this.mash - 2); this.judge = { s: 'SPLAT! EASY THERE', t: 0.5, c: '#fff6e0' }; } else { this.mash = Math.min(100, this.mash + 3.2); Audio.sfx('stomp', 1.4); } this.lastM = this.pt; } }
    if (this.pt > this.dur) { const sc = Math.min(100, Math.round(this.tomN * 4 + this.mash * 0.5)); this.finish({ title: 'Dinner is served', text: this.tomN + ' tomatoes from the garden. Mashed potatoes ' + Math.round(this.mash) + '% smooth (James likes a few lumps). Extra butter. Nobody argues.', score: sc, key: this.def.key }); } }
  after(dt) { if (this.judge) { this.judge.t -= dt; if (this.judge.t <= 0) this.judge = null; } }
  pack() { return [this.picked.join(''), Math.round(this.mash), this.tomN, +this.splat.toFixed(2)]; }
  unpack(d) { if (d.length) { this.picked = [...d[0]].map(Number); this.mash = d[1]; this.tomN = d[2]; this.splat = d[3]; } }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, t = this.t, s = this.safe, gy = VH - 34;
    const gr = g.createLinearGradient(0, 0, 0, gy); gr.addColorStop(0, '#ffcf9a'); gr.addColorStop(1, '#ffe8c8'); g.fillStyle = gr; g.fillRect(0, 0, VW, gy); g.fillStyle = '#fff1c8'; g.beginPath(); g.arc(VW * 0.5, gy - 10, 26, 0, 7); g.fill();
    g.fillStyle = '#8ac87a'; g.fillRect(0, gy - 20, VW, 20); g.fillStyle = '#6aa85a'; g.fillRect(0, gy, VW, VH - gy); g.fillStyle = '#8a5a3a'; g.fillRect(0, gy + 6, VW * 0.55, 4);
    // tomato rows
    for (let r = 0; r < 2; r++) for (let k = 0; k < 13; k++) { const x = Math.round((0.08 + k * 0.034 + r * 0.017) * VW), y = Math.round((0.44 + r * 0.16) * VH); g.fillStyle = '#8a8a96'; g.fillRect(x, y - 6, 1, 28); g.fillStyle = '#3a8a3a'; g.fillRect(x - 4, y - 4, 9, 22); g.fillStyle = '#5aa84a'; g.fillRect(x - 3, y - 2, 3, 3); }
    this.toms.forEach((T, i) => { const st = this.tstate(i); if (st === 'gone') return; const [x, y] = this.tpos(i); const c = st === 'red' ? '#e8402a' : st === 'orange' ? '#f0902a' : '#7ac84a'; g.fillStyle = INK; g.fillRect(x - 3, y - 2, 7, 6); g.fillStyle = c; g.fillRect(x - 2, y - 2, 5, 5); g.fillStyle = '#ffffff'; if (st === 'red') g.fillRect(x - 1, y - 1, 1, 1); g.fillStyle = '#2a6a2a'; g.fillRect(x, y - 3, 1, 1); });
    // the cottage table: a bowl of mash and a plate of tomatoes
    const tx = Math.round(VW * 0.74); g.fillStyle = '#8a5a3a'; g.fillRect(tx - 40, gy - 22, 80, 4); g.fillRect(tx - 36, gy - 18, 3, 18); g.fillRect(tx + 33, gy - 18, 3, 18); g.fillStyle = '#fff6e0'; g.fillRect(tx - 38, gy - 23, 76, 1);
    g.fillStyle = '#e8e0d0'; g.fillRect(tx - 14, gy - 32, 22, 9); g.fillStyle = '#fff6d8'; const mh = Math.round(this.mash / 100 * 6); g.fillRect(tx - 12, gy - 30 - mh, 18, 6 + mh); g.fillStyle = '#ffd75e'; if (this.mash > 30) g.fillRect(tx - 5, gy - 31 - mh, 4, 2);
    if (this.splat > 0) { g.fillStyle = '#fff6d8'; for (let i = 0; i < 6; i++) g.fillRect(tx - 20 + i * 7, gy - 40 + (i % 2) * 6, 3, 2); }
    g.fillStyle = '#ffffff'; g.fillRect(tx + 14, gy - 26, 18, 3); for (let i = 0; i < Math.min(9, this.tomN); i++) { g.fillStyle = '#e8402a'; g.fillRect(tx + 15 + (i % 5) * 3, gy - 29 - Math.floor(i / 5) * 3, 3, 3); }
    const ps = this.phase === 'play' ? this.picker() : 0; this.hero(g, ps, 'idle', Math.round(VW * 0.47), gy, false, 4); this.hero(g, 1 - ps, this.pt - this.lastM < 0.2 ? 'punch' : 'idle', tx - 22, gy, false, 4);
    const lu = this.app.npcSprites.lupe; if (lu) g.drawImage(lu.idle[0], tx + 42, gy - lu.idle[0].height + 1);
    if (this.judge) drawText(g, this.judge.s, VW / 2, VH / 2 - 40, this.judge.c, { align: 'center', outline: INK });
    if (this.phase !== 'play') return;
    const iP = this.picker() === this.me; drawText(g, iP ? 'YOU: PICK THE RED TOMATOES (GREEN ONES AREN\'T READY)' : 'YOU: TAP TO MASH. STEADY! TOO FAST = SPLAT', VW / 2, s.t + 15, CREAM, { align: 'center', outline: INK });
    drawText(g, 'TOMATOES ' + this.tomN + '   MASH ' + Math.round(this.mash) + '%', VW / 2, s.t + 27, GOLD, { align: 'center', outline: INK });
    if (Math.abs(this.pt - this.dur / 2) < 1.5) drawText(g, 'SWAP!', VW / 2, VH / 2 - 56, GOLD, { align: 'center', scale: 2, outline: INK });
  }
}

// ---------------------------------------------------------------- Salty Popcorn: Bubba in Row 40 tosses popcorn over the row; each phone moves its own hero to catch
class Popcorn extends Duo {
  init() { const r = rng(hashStr('saints-popcorn')); this.dur = 32; this.P = []; let t = 0.6;
    while (t < this.dur - 1.5) { const u = r(); this.P.push({ t, x0: 0.62 + r() * 0.3, vx: -(40 + r() * 150), kind: u < 0.16 ? 'salt' : u < 0.22 ? 'gold' : 'pop' }); t += 0.28 + r() * 0.42 - Math.min(0.15, t / this.dur * 0.15); }
    this.caught = this.P.map(() => 0); this.cx = [this.VW * 0.35, this.VW * 0.6]; this.score = [0, 0]; this.salt = [0, 0]; this.pucker = [0, 0]; this.judge = null; }
  get VW() { return this.app.VW; } get VH() { return this.app.VH; } get gy() { return this.VH - 30; }
  ppos(i) { const P = this.P[i], a = this.pt - P.t; if (a < 0) return null; return [P.x0 * this.VW + P.vx * a, 26 + 30 * a + 0.5 * 150 * a * a]; }
  local(inp, dt) { const me = this.me; if (inp.h && inp.x != null) { const d = inp.x - this.cx[me]; this.cx[me] += Math.sign(d) * Math.min(Math.abs(d), 260 * dt); }
    const L = Input.keys.has('ArrowLeft') || Input.keys.has('KeyA'), R2 = Input.keys.has('ArrowRight') || Input.keys.has('KeyD'); if (L) this.cx[me] -= 200 * dt; if (R2) this.cx[me] += 200 * dt;
    this.cx[me] = clamp(this.cx[me], 14, this.VW - 14); return { n: inp.n, ev: [], h: true, x: Math.round(this.cx[me]) }; }
  ai(dt) { const s = this.them; let best = null, bd = 1e9; this.P.forEach((P, i) => { if (this.caught[i] || P.kind === 'salt') return; const q = this.ppos(i); if (!q || q[1] > this.gy - 10) return; const d = (this.gy - q[1]) + Math.abs(q[0] - this.cx[s]) * 0.6; if (d < bd) { bd = d; best = q; } });
    if (best && Math.random() < 0.9) { const d = best[0] - this.cx[s]; this.cx[s] += Math.sign(d) * Math.min(Math.abs(d), 150 * dt); } return { ev: [], h: true, x: this.cx[s] }; }
  sim(dt, ins) { const th = this.them; if (!this.aiOn && ins[th] && ins[th].x != null) this.cx[th] = ins[th].x;
    for (const k of [0, 1]) this.pucker[k] = Math.max(0, this.pucker[k] - dt);
    this.P.forEach((P, i) => { if (this.caught[i]) return; const q = this.ppos(i); if (!q) return; if (q[1] > this.gy + 8) { this.caught[i] = 9; return; }
      if (q[1] > this.gy - 34 && q[1] < this.gy - 12) for (const k of [0, 1]) if (Math.abs(q[0] - this.cx[k]) < 13) { this.caught[i] = k + 1;
        if (P.kind === 'salt') { this.salt[k]++; this.pucker[k] = 0.9; this.score[k] = Math.max(0, this.score[k] - 1); this.judge = { s: k === 0 ? 'JAMES: SO SALTY!' : 'SARAH: SO SALTY!', t: 0.7, c: '#c8e8ff' }; Audio.sfx('hurt', 1.6); }
        else if (P.kind === 'gold') { this.score[k] += 3; this.judge = { s: 'BUTTERY ONE! +3', t: 0.6, c: GOLD }; Audio.sfx('gem'); }
        else { this.score[k]++; Audio.sfx('heart', 1 + Math.random() * 0.3); }
        break; } });
    if (this.pt > this.dur) { const tot = this.score[0] + this.score[1], sl = this.salt[0] + this.salt[1]; this.finish({ title: 'Popcorn: gone', text: tot + ' handfuls between you. ' + sl + ' salt bombs (' + (sl > 6 ? 'your lips are shriveled' : 'manageable') + '). Bubba approves. Nobody watched a single down.', score: Math.min(100, Math.round(tot * 2.4)), key: this.def.key }); } }
  after(dt) { if (this.judge) { this.judge.t -= dt; if (this.judge.t <= 0) this.judge = null; } }
  pack() { return [this.caught.join(''), Math.round(this.cx[0]), Math.round(this.cx[1]), this.score[0], this.score[1], this.salt[0], this.salt[1], +this.pucker[0].toFixed(2), +this.pucker[1].toFixed(2), this.judge ? [this.judge.s, this.judge.c] : 0]; }
  unpack(d) { if (!d.length) return; this.caught = [...d[0]].map(Number); const me = this.me; if (me !== 0) this.cx[0] = d[1]; if (me !== 1) this.cx[1] = d[2]; this.score = [d[3], d[4]]; this.salt = [d[5], d[6]]; this.pucker = [d[7], d[8]]; if (d[9] && (!this.judge || this.judge.s !== d[9][0])) this.judge = { s: d[9][0], c: d[9][1], t: 0.6 }; }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, t = this.t, s = this.safe, gy = this.gy;
    const gr = g.createLinearGradient(0, 0, 0, gy); gr.addColorStop(0, '#141a3a'); gr.addColorStop(1, '#2a2a5a'); g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
    for (const lx of [VW * 0.08, VW * 0.3, VW * 0.7, VW * 0.92]) { g.globalAlpha = 0.12; g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(lx, 16, 18, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = '#2a2a3a'; g.fillRect(lx - 1, 22, 2, 22); g.fillRect(lx - 8, 10, 16, 9); g.fillStyle = '#fff6c8'; for (let i = 0; i < 3; i++) g.fillRect(lx - 7 + i * 5, 12, 4, 2), g.fillRect(lx - 7 + i * 5, 15, 4, 2); }
    g.fillStyle = '#3a8a3a'; g.fillRect(VW * 0.18, 44, VW * 0.64, 22); g.fillStyle = '#4a9a4a'; for (let i = 0; i < 9; i++) g.fillRect(VW * 0.18 + i * VW * 0.08, 44, 1, 22); g.fillStyle = '#e8e0d0'; g.fillRect(VW * 0.18, 44, VW * 0.64, 1);
    const nRows = Math.max(3, Math.floor((gy - 40 - 70) / 14)); for (let r = 0; r < nRows; r++) { const yy = 70 + r * 14; g.fillStyle = r % 2 ? '#5a5a6a' : '#6a6a7a'; g.fillRect(0, yy, VW, 14); for (let i = 0; i < VW / 9; i++) { const bob = Math.round(Math.sin(t * 5 + i * 1.3 + r) * 1); g.fillStyle = (i + r) % 3 ? '#1e1a22' : '#d8b04a'; g.fillRect(i * 9 + (r % 2) * 4, yy - 3 + bob, 6, 7); g.fillStyle = ['#e8b090', '#a87050', '#7a4a30', '#f0c8a8'][(i + r) % 4]; g.fillRect(i * 9 + 1 + (r % 2) * 4, yy - 7 + bob, 4, 4); } }
    const bu = this.app.npcSprites && this.app.npcSprites.bubba; const bx = Math.round(VW * 0.86); if (bu) { const f = bu.idle[Math.floor(t * 2) % bu.idle.length]; const fr = Array.isArray(f) ? f[1] || f[0] : f; g.drawImage(fr, bx - fr.width / 2, gy - 44 - fr.height + 1); } drawText(g, 'ROW 40', bx, gy - 40, GOLD, { align: 'center', outline: INK });
    g.fillStyle = '#3a3a52'; g.fillRect(0, gy - 40, VW, 40); for (let i = 0; i < VW; i += 14) { g.fillStyle = INK; g.fillRect(i + 1, gy - 22, 12, 14); g.fillStyle = '#4a5a8a'; g.fillRect(i + 2, gy - 21, 10, 12); g.fillStyle = '#6a7aaa'; g.fillRect(i + 2, gy - 21, 10, 2); }
    g.fillStyle = '#7a7a88'; g.fillRect(0, gy, VW, VH - gy); g.fillStyle = '#5a5a68'; g.fillRect(0, gy, VW, 2); drawText(g, 'SECTION 112  ROW 39', 8 + s.l, gy + 8, '#c8c8d8');
    this.P.forEach((P, i) => { if (this.caught[i]) return; const q = this.ppos(i); if (!q || q[1] > gy + 8) return; const x = Math.round(q[0]), y = Math.round(q[1]);
      if (P.kind === 'salt') { g.fillStyle = INK; g.fillRect(x - 3, y - 3, 7, 7); g.fillStyle = '#ffffff'; g.fillRect(x - 2, y - 2, 5, 5); g.fillStyle = '#a8d8ff'; g.fillRect(x - 2, y + 2, 5, 1); if (Math.floor(t * 8 + i) % 2) { g.fillStyle = '#ffffff'; g.fillRect(x + 3, y - 4, 1, 1); } }
      else { const c = P.kind === 'gold' ? '#ffd23a' : '#fff0c0'; g.fillStyle = INK; g.fillRect(x - 3, y - 2, 7, 5); g.fillRect(x - 2, y - 3, 5, 7); g.fillStyle = c; g.fillRect(x - 2, y - 1, 5, 3); g.fillRect(x - 1, y - 2, 3, 5); g.fillStyle = '#ffffff'; g.fillRect(x - 1, y - 1, 1, 1); if (P.kind === 'gold') { g.globalAlpha = 0.3; g.fillStyle = '#ffd23a'; g.fillRect(x - 5, y - 5, 11, 11); g.globalAlpha = 1; } } });
    for (const k of [0, 1]) { const x = Math.round(this.cx[k]); this.hero(g, k, this.pucker[k] > 0 ? 'hurt' : 'idle', x, gy + 1, k === 1, 4);
      g.fillStyle = INK; g.fillRect(x - 7, gy - 34, 15, 9); g.fillStyle = '#fff6e0'; g.fillRect(x - 6, gy - 33, 13, 7); g.fillStyle = '#e84a3a'; for (let i = 0; i < 13; i += 3) g.fillRect(x - 6 + i, gy - 33, 1, 7); g.fillStyle = '#fff0c0'; g.fillRect(x - 5, gy - 36, 11, 3);
      if (this.pucker[k] > 0) drawText(g, '><', x, gy - 46, '#c8e8ff', { align: 'center', outline: INK }); if (k === this.me && this.online) drawText(g, 'YOU', x, gy - 56, GOLD, { align: 'center', outline: INK }); }
    if (this.judge) drawText(g, this.judge.s, VW / 2, VH / 2 - 30, this.judge.c, { align: 'center', outline: INK });
    if (this.phase !== 'play') return;
    drawText(g, 'HOLD + DRAG TO MOVE. CATCH THE FLUFFY ONES. DODGE THE SALT CLUMPS!', VW / 2, s.t + 15, CREAM, { align: 'center', outline: INK });
    drawText(g, 'JAMES ' + this.score[0] + '   SARAH ' + this.score[1] + '   TIME ' + Math.max(0, Math.ceil(this.dur - this.pt)), VW / 2, s.t + 27, GOLD, { align: 'center', outline: INK });
  }
}
// ---------------------------------------------------------------- Kiss Cam: the jumbotron hunts the crowd. HUNT: each phone holds + drags to lean ITS OWN hero out of frame
// (getting caught mid-chew is embarrassing). LOCK: it finds Row 39 - sit back and BOTH tap to kiss (closer together = better). CHEER: popcorn rains, tap kernels.
const KC_R = 13, KC_N = 3, KC_HUNT = 7, KC_LOCK = 11;
class KissCam extends Duo {
  init() { this.dur = KC_R * KC_N; this.lean = [0, 0]; this.score = [0, 0]; this.kiss = [[-1, -1], [-1, -1], [-1, -1]]; this.caught = [0, 0]; this.caughtN = [0, 0]; this.inF = [false, false]; this.capR = [[0, 0], [0, 0], [0, 0]]; this.grace = [0, 0]; this.judge = null; this.dodgeAcc = 0;
    const r = rng(hashStr('kiss-cam')); this.K = []; for (let k = 0; k < KC_N; k++) for (let i = 0; i < 14; i++) this.K.push({ rd: k, t: k * KC_R + KC_LOCK + r() * 1.7, x: 0.12 + r() * 0.76, v: 55 + r() * 40 });
    this.grab = this.K.map(() => 0); this.ph = (r() * 6.28); }
  get gy() { return this.VH - 30; }
  seat(k) { return this.VW * (k === 0 ? 0.47 : 0.53); }
  hx(k) { return this.seat(k) + this.lean[k] * 26; }
  round() { return Math.min(KC_N - 1, Math.floor(this.pt / KC_R)); }
  stage() { const u = this.pt - this.round() * KC_R; return u < KC_HUNT ? 'hunt' : u < KC_LOCK ? 'lock' : 'cheer'; }
  cam() { const rd = this.round(), u = this.pt - rd * KC_R, VW = this.VW, mid = (this.seat(0) + this.seat(1)) / 2;
    if (u >= KC_HUNT) return mid; // locked on Row 39
    const wild = VW * 0.5 + Math.sin(u * (0.9 + rd * 0.25) + this.ph) * VW * 0.32 + Math.sin(u * 2.3 + rd) * VW * 0.08;
    const swoop = Math.max(0, Math.sin(u * 1.4 + rd * 2)) ** 3; return wild + (mid - wild) * swoop * (0.5 + rd * 0.2); }
  kpos(i) { const K = this.K[i], a = this.pt - K.t; if (a < 0) return null; return [K.x * this.VW + Math.sin(a * 3 + i) * 6, -6 + K.v * a]; }
  local(inp, dt) { const me = this.me, st = this.stage(), ev = [];
    if (st === 'hunt' && inp.h && inp.x != null) this.lean[me] = clamp((inp.x - this.seat(me)) / 40, -1, 1);
    else this.lean[me] += (0 - this.lean[me]) * Math.min(1, dt * 8);
    if (Input.keys.has('ArrowLeft') || Input.keys.has('KeyA')) this.lean[me] = -1; if (Input.keys.has('ArrowRight') || Input.keys.has('KeyD')) this.lean[me] = 1;
    if (inp.n) { if (st === 'lock') ev.push('k'); else if (st === 'cheer') for (const pr of (inp.presses || [])) { let best = -1, bd = 20; this.K.forEach((K, i) => { if (this.grab[i]) return; const q = this.kpos(i); if (!q) return; const d = Math.hypot(q[0] - pr.x, q[1] - pr.y); if (d < bd) { bd = d; best = i; } }); if (best >= 0) ev.push('p' + best); } }
    return { n: inp.n, ev, h: inp.h, x: Math.round(this.lean[me] * 100) }; }
  ai(dt) { const s = this.them, st = this.stage(), ev = [], c = this.cam();
    if (st === 'hunt') { const near = Math.abs(c - this.seat(s)) < 40; this.lean[s] += ((near ? (c > this.seat(s) ? -1 : 1) : 0) - this.lean[s]) * Math.min(1, dt * 5); } else this.lean[s] *= 0.85;
    const rd = this.round(), u = this.pt - rd * KC_R; if (st === 'lock' && this.kiss[rd][s] < 0) { const mine = this.kiss[rd][this.me]; if ((mine >= 0 && this.pt - mine > 0.25) || u > KC_LOCK - 0.6) ev.push('k'); }
    if (st === 'cheer' && Math.random() < dt * 2.2) { const i = this.K.findIndex((K, i) => !this.grab[i] && K.rd === rd && this.kpos(i) && this.kpos(i)[1] > 40); if (i >= 0) ev.push('p' + i); }
    return { ev, x: Math.round(this.lean[s] * 100) }; }
  sim(dt, ins) { const th = this.them; if (!this.aiOn && ins[th] && ins[th].x != null) this.lean[th] = ins[th].x / 100;
    const rd = this.round(), st = this.stage(), c = this.cam();
    for (const k of [0, 1]) { this.caught[k] = Math.max(0, this.caught[k] - dt);
      for (const e of (ins[k] && ins[k].ev) || []) {
        if (e === 'k' && st === 'lock' && this.kiss[rd][k] < 0) { this.kiss[rd][k] = this.pt; Audio.sfx('sparkle'); const o = this.kiss[rd][1 - k];
          if (o >= 0) { const gap = Math.abs(this.pt - o), perfect = gap < 0.5, pts = perfect ? 10 : 6; this.score[0] += pts / 2; this.score[1] += pts / 2; this.judge = { s: perfect ? 'PERFECT KISS! +' + pts : 'SMOOCH! +' + pts, t: 1.6, c: '#ff8ab8' }; Audio.sfx('cheer'); } }
        else if (e[0] === 'p' && st === 'cheer') { const i = +e.slice(1); if (this.K[i] && !this.grab[i] && this.kpos(i)) { this.grab[i] = k + 1; this.score[k] += 1; Audio.sfx('popcorn', 1 + Math.random() * 0.3); } } }
      this.grace[k] = Math.max(0, this.grace[k] - dt); const inF = st === 'hunt' && Math.abs(c - this.hx(k)) < 15, enter = inF && !this.inF[k] && this.grace[k] <= 0 && this.capR[rd][k] < 2; this.inF[k] = inF;
      if (inF) { if (enter) { this.caughtN[k]++; this.capR[rd][k]++; this.grace[k] = 1.6; this.score[k] = Math.max(0, this.score[k] - 0.5); Audio.sfx('hurt', 1.5); this.judge = { s: (k === 0 ? this.name(0) : this.name(1)).toUpperCase() + ': CAUGHT MID-CHEW!', t: 0.9, c: '#c8e8ff' }; } this.caught[k] = 0.9; } }
    if (st === 'hunt') { this.dodgeAcc += dt; if (this.dodgeAcc >= 1) { this.dodgeAcc -= 1; for (const k of [0, 1]) if (this.caught[k] <= 0) this.score[k] += 0.5; } }
    const u = this.pt - rd * KC_R; if (st === 'cheer' && u - dt < KC_LOCK && this.kiss[rd].some(v => v < 0)) { this.judge = { s: 'NO KISS?! BOOOO... (they share popcorn instead)', t: 1.6, c: '#c8c8d8' }; }
    if (this.pt > this.dur) { const kisses = this.kiss.filter(k => k[0] >= 0 && k[1] >= 0).length, tot = Math.round(this.score[0] + this.score[1]);
      this.finish({ title: kisses === 3 ? 'Stadium-wide cheer' : kisses ? 'Kiss Cam stars' : 'Camera shy', text: kisses + ' of 3 kisses on the big screen, ' + (this.caughtN[0] + this.caughtN[1]) + ' popcorn-chewing close-up' + (this.caughtN[0] + this.caughtN[1] === 1 ? '' : 's') + ', ' + this.grab.filter(Boolean).length + ' kernel' + (this.grab.filter(Boolean).length === 1 ? '' : 's') + ' caught. Seventy thousand people know your faces now.', score: Math.min(100, tot * 2 + kisses * 10), key: this.def.key }); } }
  after(dt) { if (this.judge) { this.judge.t -= dt; if (this.judge.t <= 0) this.judge = null; } }
  pack() { return [Math.round(this.lean[0] * 100), Math.round(this.lean[1] * 100), +this.score[0].toFixed(1), +this.score[1].toFixed(1), this.kiss.map(k => k.map(v => v < 0 ? -1 : +v.toFixed(2))), this.grab.join(''), +this.caught[0].toFixed(2), +this.caught[1].toFixed(2), this.caughtN, this.judge ? [this.judge.s, this.judge.c] : 0]; }
  unpack(d) { if (!d.length) return; const me = this.me; if (me !== 0) this.lean[0] = d[0] / 100; if (me !== 1) this.lean[1] = d[1] / 100; this.score = [d[2], d[3]];
    const pk = this.kiss.map(k => k.slice()); this.kiss = d[4]; for (let r = 0; r < KC_N; r++) if (pk[r].some(v => v < 0) && this.kiss[r].every(v => v >= 0)) Audio.sfx('cheer');
    this.grab = [...d[5]].map(Number); this.caught = [d[6], d[7]]; this.caughtN = d[8]; if (d[9] && (!this.judge || this.judge.s !== d[9][0])) this.judge = { s: d[9][0], c: d[9][1], t: 1.2 }; }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, t = this.t, s = this.safe, gy = this.gy, st = this.phase === 'play' ? this.stage() : 'hunt', rd = this.round(), c = this.phase === 'play' ? this.cam() : VW / 2;
    const both = this.phase === 'play' && this.kiss[rd].every(v => v >= 0), u = this.pt - rd * KC_R;
    const gr = g.createLinearGradient(0, 0, 0, gy); gr.addColorStop(0, '#10142e'); gr.addColorStop(1, '#262650'); g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
    for (const lx of [VW * 0.06, VW * 0.94]) { g.globalAlpha = 0.14; g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(lx, 14, 18, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = '#2a2a3a'; g.fillRect(lx - 8, 8, 16, 9); g.fillStyle = '#fff6c8'; for (let i = 0; i < 3; i++) g.fillRect(lx - 7 + i * 5, 10, 4, 2), g.fillRect(lx - 7 + i * 5, 13, 4, 2); }
    // the jumbotron: what the camera sees
    const JW = Math.min(170, VW * 0.42), JH = 64, JL = Math.round(VW / 2 - JW / 2), JT = s.t + 38;
    g.fillStyle = INK; g.fillRect(JL - 3, JT - 3, JW + 6, JH + 6); g.fillStyle = '#2a2a34'; g.fillRect(JL - 2, JT - 2, JW + 4, JH + 4); g.fillStyle = st === 'hunt' ? '#1a2440' : '#3a1a3a'; g.fillRect(JL, JT, JW, JH);
    g.fillStyle = '#4a4a5a'; g.fillRect(VW / 2 - 3, JT + JH + 3, 6, 70 - JT - JH > 0 ? 70 - JT - JH : 0);
    g.save(); g.beginPath(); g.rect(JL, JT, JW, JH); g.clip();
    for (let i = -4; i < 5; i++) { const cx2 = VW / 2 + i * 22 - ((c * 2) % 22), bob = Math.round(Math.sin(t * 5 + i) * 1); g.fillStyle = (Math.floor((c * 2) / 22) + i) % 3 ? '#1e1a22' : '#d8b04a'; g.fillRect(cx2 - 7, JT + 40 + bob, 14, 30); g.fillStyle = ['#e8b090', '#a87050', '#7a4a30', '#f0c8a8'][((i % 4) + 4) % 4]; g.fillRect(cx2 - 5, JT + 26 + bob, 10, 12); }
    for (const k of [0, 1]) { const dx = (this.hx(k) - c) * 2; if (Math.abs(dx) < JW / 2 + 20) { const set = this.app.heroSprites[this.app.chars[k]], f = (set.idle)[Math.floor(t * 3) % set.idle.length][k === 1 ? 1 : 0]; const kissing = both && st !== 'hunt'; const ox2 = kissing ? (k === 0 ? 7 : -7) : 0;
      g.fillStyle = 'rgba(0,0,0,0)'; g.drawImage(f, Math.round(VW / 2 + dx + ox2 - f.width), JT + 8, f.width * 2, f.height * 2); if (this.caught[k] > 0 && st === 'hunt') drawText(g, 'chew chew', VW / 2 + dx, JT + 12, '#fff6e0', { align: 'center', outline: INK }); } }
    g.restore();
    const lit = Math.floor(t * 8) % 2; for (let i = 0; i < JW; i += 8) { g.fillStyle = st !== 'hunt' && (i / 8 + lit) % 2 ? '#ff6a9a' : '#5a4a2a'; g.fillRect(JL + i + 2, JT - 2, 3, 1); g.fillRect(JL + i + 2, JT + JH + 1, 3, 1); }
    g.fillStyle = st === 'hunt' ? '#3a5a9a' : '#ff6a9a'; g.fillRect(JL, JT, JW, 11); drawText(g, st === 'hunt' ? 'KISS CAM... searching' : both ? 'KISS CAM  <3  WHO DAT!' : 'KISS CAM!  ROW 39!', VW / 2, JT + 2, CREAM, { align: 'center', outline: INK });
    // stands
    const nRows = Math.max(3, Math.floor((gy - 40 - (JT + JH + 8)) / 13)); for (let r = 0; r < nRows; r++) { const yy = JT + JH + 10 + r * 13; g.fillStyle = r % 2 ? '#5a5a6a' : '#6a6a7a'; g.fillRect(0, yy, VW, 13);
      for (let i = 0; i < VW / 9; i++) { const up = (st === 'cheer' || both) && (i + r) % 2 ? 3 : 0, bob = Math.round(Math.sin(t * 5 + i * 1.3 + r) * 1) - up; g.fillStyle = (i + r) % 3 ? '#1e1a22' : '#d8b04a'; g.fillRect(i * 9 + (r % 2) * 4, yy - 3 + bob, 6, 7); g.fillStyle = ['#e8b090', '#a87050', '#7a4a30', '#f0c8a8'][(i + r) % 4]; g.fillRect(i * 9 + 1 + (r % 2) * 4, yy - 7 + bob, 4, 4); if (up) { g.fillRect(i * 9 + (r % 2) * 4 - 1, yy - 11 + bob, 1, 4); g.fillRect(i * 9 + 6 + (r % 2) * 4, yy - 11 + bob, 1, 4); } } }
    g.fillStyle = '#3a3a52'; g.fillRect(0, gy - 40, VW, 40); for (let i = 0; i < VW; i += 14) { g.fillStyle = INK; g.fillRect(i + 1, gy - 22, 12, 14); g.fillStyle = '#4a5a8a'; g.fillRect(i + 2, gy - 21, 10, 12); }
    g.fillStyle = '#7a7a88'; g.fillRect(0, gy, VW, VH - gy); g.fillStyle = '#5a5a68'; g.fillRect(0, gy, VW, 2); drawText(g, 'SECTION 112  ROW 39', 8 + s.l, gy + 8, '#c8c8d8');
    // the camera's frame sweeping Row 39
    const fw = 34, fx = Math.round(c - fw / 2), fy = gy - 40, fc = st === 'hunt' ? '#9ad0ff' : '#ff6a9a';
    g.globalAlpha = st === 'hunt' ? 0.18 : 0.28; g.fillStyle = fc; g.fillRect(fx, fy, fw, 40); g.globalAlpha = 1; g.fillStyle = fc;
    for (const [ax, ay, w, h] of [[fx, fy, 7, 1], [fx, fy, 1, 7], [fx + fw - 7, fy, 7, 1], [fx + fw - 1, fy, 1, 7], [fx, fy + 39, 7, 1], [fx, fy + 33, 1, 7], [fx + fw - 7, fy + 39, 7, 1], [fx + fw - 1, fy + 33, 1, 7]]) g.fillRect(ax, ay, w, h);
    if (st === 'hunt' && Math.floor(t * 3) % 2) { g.fillStyle = '#e84a4a'; g.fillRect(fx + 3, fy + 3, 2, 2); }
    // the two of them (the pink link while kissing)
    for (const k of [0, 1]) { const x = Math.round(this.hx(k) + (both && st !== 'hunt' ? (k === 0 ? 3 : -3) : 0)); this.hero(g, k, this.caught[k] > 0 ? 'hurt' : both && st !== 'hunt' ? 'cheer' : 'idle', x, gy + 1, k === 1, 4);
      if (this.online && k === this.me) drawText(g, 'YOU', x, gy - 46, GOLD, { align: 'center', outline: INK }); if (st === 'lock' && this.kiss[rd][k] >= 0 && !both) drawText(g, 'mwah?', x, gy - 36, '#ff8ab8', { align: 'center', outline: INK }); }
    if (both && st !== 'hunt' && Math.random() < 0.3) this.parts.push({ x: (this.hx(0) + this.hx(1)) / 2 + (Math.random() - 0.5) * 10, y: gy - 30, vx: (Math.random() - 0.5) * 30, vy: -40, life: 0.9, c: '#ff8ab8' });
    // popcorn rain
    this.K.forEach((K, i) => { if (this.grab[i] || K.rd !== rd || st !== 'cheer') return; const q = this.kpos(i); if (!q || q[1] > gy) return; const x = Math.round(q[0]), y = Math.round(q[1]); g.fillStyle = INK; g.fillRect(x - 4, y - 3, 9, 7); g.fillRect(x - 3, y - 4, 7, 9); g.fillStyle = '#fff0c0'; g.fillRect(x - 3, y - 2, 7, 5); g.fillRect(x - 2, y - 3, 5, 7); g.fillStyle = '#ffffff'; g.fillRect(x - 1, y - 2, 2, 1); });
    if (this.judge) drawText(g, this.judge.s, VW / 2, JT + JH + 14, this.judge.c, { align: 'center', outline: INK });
    if (this.phase !== 'play') return;
    const tip = st === 'hunt' ? 'HOLD + DRAG TO LEAN OUT OF THE CAMERA. DON\'T GET CAUGHT CHEWING!' : st === 'lock' ? (both ? 'THE WHOLE STADIUM IS CHEERING!' : 'IT FOUND YOU! BOTH TAP TO KISS! (' + Math.max(0, Math.ceil(KC_LOCK - u)) + ')') : 'POPCORN RAIN! TAP THE KERNELS!';
    drawText(g, tip, VW / 2, s.t + 15, st === 'lock' && !both ? '#ff8ab8' : CREAM, { align: 'center', outline: INK });
    drawText(g, 'ROUND ' + (rd + 1) + '/3   ' + this.name(0).toUpperCase() + ' ' + Math.round(this.score[0]) + '   ' + this.name(1).toUpperCase() + ' ' + Math.round(this.score[1]), VW / 2, s.t + 27, GOLD, { align: 'center', outline: INK });
  }
}
// ---------------------------------------------------------------- shared: little sprite helpers for the new outdoor minis
function npcFrame(app, k, flip, t, pose = 'idle') { const S = app.npcSprites && app.npcSprites[k]; if (!S) return null; const A = S[pose] || S.idle; const f = A[Math.floor(t * 3) % A.length]; return Array.isArray(f) ? (flip ? f[1] || f[0] : f[0]) : f; }
const UW = new Map(); // underwear sprite sets (cartoon boxers / undies; PG)
function undies(app, who) { const gl = app.gray > 0 ? app.gray : 0, uk = who + ':' + gl; if (UW.has(uk)) return UW.get(uk); let S;
  if (who === 'james') S = buildHero({ ...HEROES.james, shirt: '#f2c29b', shirtD: '#d99a74', shirtL: '#f2c29b', pants: '#e86a9a', pantsD: '#c84a7a' }, gl);
  else if (who === 'sarah') S = buildHero({ ...HEROES.sarah, shirt: '#9ad0ff', shirtD: '#6ab0e8', shirtL: '#c8e8ff', pants: '#ff9ac8', pantsD: '#e87aa8' }, gl);
  else { const N = NPCS[who]; S = buildNPC({ ...N, shirt: N.skin, shirtD: N.skinD, pants: who === 'austin' ? '#ffd75e' : '#9a7ad8', pantsD: who === 'austin' ? '#d8b03a' : '#7a5ab8', hat: null }); }
  UW.set(uk, S); return S; }
function drawSet(g, S, pose, x, y, flip, t, fps = 6) { if (!S) return; const A = S[pose] || S.idle; const f0 = A[Math.floor(t * fps) % A.length]; const f = Array.isArray(f0) ? (flip ? f0[1] || f0[0] : f0[0]) : f0; g.drawImage(f, Math.round(x - f.width / 2), Math.round(y - f.height)); }
function birdV(g, x, y, t, c = '#2a1e3a') { const w = Math.round(Math.sin(t * 8) * 1.5); g.fillStyle = c; g.fillRect(x - 3, y - w, 1, 1); g.fillRect(x - 2, y - w + 1, 1, 1); g.fillRect(x - 1, y + 1, 2, 1); g.fillRect(x + 1, y - w + 1, 1, 1); g.fillRect(x + 2, y - w, 1, 1); }

// ---------------------------------------------------------------- The Orange Hammock (item 19, no fail states): UNPACK (skippable: each phone
// tugs its end out of the bag), TIE (one tap each, the knot wraps itself), SETTLE (both hold to sink in together), then the SUNSET: the camera
// slowly pulls back over six ridges while the sky goes orange -> pink -> purple; tapping in turns swings the hammock (optional, never required).
// ~60-90 s; when the first star is out they can linger as long as they like and tap when ready to head down.
const HAMMOCK = '#ff8a3a', HAMMOCKD = '#d8642a', HAMMOCKL = '#ffb070'; // orange by request: their real hammock
const SUNSET_SEC = 52;
class Hammock extends Duo {
  init() { this.stage = 'unpack'; this.unp = [0, 0]; this.knots = [0, 0]; this.tieT = [0, 0]; this.slip = [0, 0]; this.taut = 0; this.amp = 0; this.ang = 0; this.last = -1; this.syncs = 0; this.sun = 0; this.climbT = 0; this.flash = null; this.firstStar = false; this.stT = 0; this.linger = 0; this.done = false; }
  local(inp) { const ev = []; const me = this.me;
    if (this.stage === 'unpack' && inp.n && this.unp[me] < 1) { ev.push('u'); Audio.sfx('swoosh'); }
    if (this.stage === 'tie' && inp.n && this.knots[me] < 4 && this.tieT[me] <= 0) { ev.push('k1'); Audio.sfx('knot'); this.flashK = { i: me, t: 0.4 }; }
    if (this.stage === 'swing' && inp.n) { ev.push('p'); Audio.sfx('swoosh'); }
    if (this.stage === 'linger' && inp.n) ev.push('go');
    return { n: inp.n, ev, h: inp.h }; }
  ai(dt) { const th = this.them, ev = []; this.aiT = (this.aiT || 0) + dt;
    if (this.stage === 'unpack' && this.unp[th] < 1 && this.aiT > 0.9) { this.aiT = 0; ev.push('u'); }
    if (this.stage === 'tie' && this.knots[th] < 4 && this.tieT[th] <= 0 && this.aiT > 0.8) { this.aiT = 0; ev.push('k1'); }
    if (this.stage === 'swing' && this.last === this.me && this.aiT > 0.45) { this.aiT = 0; ev.push('p'); }
    if (this.stage === 'swing' && this.last !== this.me && this.last !== th && this.aiT > 1.6) { this.aiT = 0; ev.push('p'); }
    return { ev, h: this.stage === 'settle' ? (this.inHold ? true : Math.random() < 0.97) : false }; }
  sim(dt, ins) {
    this.stT += dt;
    if (this.stage === 'unpack') { for (const i of [0, 1]) for (const e of ins[i].ev || []) if (e === 'u') this.unp[i] = 1;
      // skippable: it unpacks itself after a few seconds either way
      if ((this.unp[0] && this.unp[1]) || this.stT > 5) { this.stage = 'tie'; this.stT = 0; this.flash = { s: 'TIE YOUR END: ONE TAP', t: 2 }; } }
    else if (this.stage === 'tie') { for (const i of [0, 1]) { for (const e of ins[i].ev || []) if (e === 'k1' && this.knots[i] < 4 && this.tieT[i] <= 0) { this.tieT[i] = 1; if (i !== this.me) Audio.sfx('knot'); }
        if (this.tieT[i] > 0) { this.tieT[i] -= dt; this.knots[i] = Math.min(4, Math.floor((1 - Math.max(0, this.tieT[i])) * 4.99)); if (this.tieT[i] <= 0) this.knots[i] = 4; } }
      if (this.knots[0] >= 4 && this.knots[1] >= 4) { this.stage = 'settle'; this.stT = 0; Audio.sfx('confirm'); this.flash = { s: 'BOTH ENDS TIED. NOW BOTH HOLD TO SETTLE IN', t: 2.2 }; } }
    else if (this.stage === 'settle') { const both = !!ins[0].h && !!ins[1].h; this.inHold = !!ins[this.me].h; this.taut = clamp(this.taut + (both ? 0.5 : -0.25) * dt, 0, 1); if (both && Math.random() < dt * 3) Audio.sfx('creak');
      if (this.taut >= 1) { this.stage = 'climb'; this.climbT = 0; Audio.sfx('clear'); } }
    else if (this.stage === 'climb') { this.climbT += dt; if (this.climbT > 2) { this.stage = 'swing'; this.stT = 0; this.flash = { s: 'TAP IN TURNS TO SWING. OR JUST WATCH.', t: 2.6 }; } }
    else if (this.stage === 'swing') {
      for (const i of [0, 1]) for (const e of ins[i].ev || []) if (e === 'p') { if (this.last !== i) { this.amp = Math.min(1, this.amp + 0.09); this.syncs++; } else this.amp = Math.max(0, this.amp - 0.04); this.last = i; }
      this.amp = Math.max(0, this.amp - dt * 0.03); this.sun = Math.min(1, this.sun + dt / SUNSET_SEC * (1 + this.amp * 0.25));
      if (this.sun >= 1) { this.stage = 'linger'; this.stT = 0; } }
    else if (this.stage === 'linger') { this.linger += dt;
      if (!this.done && ((ins[0].ev || []).includes('go') || (ins[1].ev || []).includes('go') || this.linger > 40)) { this.done = true;
        this.finish({ title: 'Always.', text: 'The sun went down behind six ridges, one at a time. Neither of them said a word for a long time.' + (this.syncs ? ' ' + this.syncs + ' swings in sync.' : '') + ' The orange hammock goes everywhere with them now.', key: this.def.key }); } }
    this.ang = Math.sin(this.t * 1.6) * this.amp * 0.5;
  }
  after(dt) { if (this.flash) { this.flash.t -= dt; if (this.flash.t <= 0) this.flash = null; } if (this.flashK) { this.flashK.t -= dt; if (this.flashK.t <= 0) this.flashK = null; } if (!this.host) { this.ang = Math.sin(this.t * 1.6) * this.amp * 0.5; for (const i of [0, 1]) if (this.tieT[i] > 0) this.tieT[i] -= dt; } if (this.sun > 0.8 && !this.firstStar) { this.firstStar = true; Audio.sfx('twinkle'); }
    // the music swells as the last of the sun goes
    if (this.sun > 0.6 && !this.swelled) { this.swelled = true; Audio.swell && Audio.swell(1.3, 6); } }
  pack() { return [this.stage, this.knots[0], this.knots[1], +this.taut.toFixed(2), +this.amp.toFixed(2), +this.sun.toFixed(3), this.last, this.syncs, this.unp[0], this.unp[1], +this.climbT.toFixed(2), this.flash ? this.flash.s : 0, +this.tieT[0].toFixed(2), +this.tieT[1].toFixed(2)]; }
  unpack(d) { if (!d.length) return; const prevK = this.knots.slice(); [this.stage, this.knots[0], this.knots[1], this.taut, this.amp, this.sun, this.last, this.syncs, this.unp[0], this.unp[1], this.climbT] = d; this.tieT[0] = d[12] || 0; this.tieT[1] = d[13] || 0; if (this.knots[this.them] > prevK[this.them] && prevK[this.them] === 0) Audio.sfx('knot'); if (d[11] && (!this.flash || this.flash.s !== d[11])) this.flash = { s: d[11], t: 2 }; }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, t = this.t, s = this.safe, k = this.sun;
    const ease = u => u * u * (3 - 2 * u), zoom = this.stage === 'swing' || this.stage === 'linger' ? 1 + 0.22 * (1 - ease(k)) : 1.22, zx = VW / 2, zy = VH - 50;
    // draw the world 1:1 into an offscreen buffer, then blow it up nearest-neighbour: a fractional ctx.scale leaves seams between pixel columns
    if (!this._buf || this._buf.width !== VW || this._buf.height !== VH) { this._buf = document.createElement('canvas'); this._buf.width = VW; this._buf.height = VH; this._bg = this._buf.getContext('2d'); this._bg.imageSmoothingEnabled = false; }
    const G = g; g = this._bg; g.clearRect(0, 0, VW, VH);
    // layered sky: day gold -> rose -> violet -> night, dithered bands
    const lerp = (a, b, u) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const c = [16, 8, 0].map(sh => Math.round(((pa >> sh) & 255) * (1 - u) + ((pb >> sh) & 255) * u)); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); };
    const top = k < 0.5 ? lerp('#6a7ac8', '#4a3a8a', k * 2) : lerp('#4a3a8a', '#141432', (k - 0.5) * 2), mid = k < 0.5 ? lerp('#ffb88a', '#e8687a', k * 2) : lerp('#e8687a', '#3a2a5a', (k - 0.5) * 2), bot = k < 0.5 ? lerp('#ffe0a0', '#ffa060', k * 2) : lerp('#ffa060', '#6a3a5a', (k - 0.5) * 2);
    const bands = 14; for (let b = 0; b < bands; b++) { const u = b / (bands - 1); g.fillStyle = u < 0.5 ? lerp(top, mid, u * 2) : lerp(mid, bot, (u - 0.5) * 2); const y0 = Math.floor(b * VH * 0.72 / bands); g.fillRect(0, y0, VW, Math.ceil(VH * 0.72 / bands) + 1); if (b < bands - 1) { g.fillStyle = u < 0.5 ? lerp(top, mid, (u + 1 / bands) * 2) : lerp(mid, bot, Math.min(1, (u + 1 / bands - 0.5) * 2)); for (let x = (b % 2) * 2; x < VW; x += 4) g.fillRect(x, y0 + Math.ceil(VH * 0.72 / bands) - 1, 2, 1); } }
    // stars fade in
    if (k > 0.55) { const r = rng(7); g.globalAlpha = clamp((k - 0.55) * 2.5, 0, 1); for (let i = 0; i < 46; i++) { const x = r() * VW, y = r() * VH * 0.45; g.fillStyle = (Math.floor(t * 2 + i) % 7) ? '#fff6e0' : '#c8e0ff'; g.fillRect(Math.round(x), Math.round(y), 1, 1); } g.globalAlpha = 1; if (k > 0.85) { const sx = Math.round(VW * 0.22), sy = Math.round(VH * 0.14); g.fillStyle = '#ffffff'; g.fillRect(sx - 2, sy, 5, 1); g.fillRect(sx, sy - 2, 1, 5); } }
    // the sun, sinking behind the far ridge
    const sunY = VH * 0.3 + k * VH * 0.42, sunX = VW * 0.62; g.globalAlpha = 0.25; disc(g, sunX, sunY, 30, '#fff0b0'); g.globalAlpha = 1; disc(g, sunX, sunY, 17, k < 0.6 ? '#fff4c8' : '#ffc890'); g.fillStyle = mid; for (let i = 0; i < 4; i++) g.fillRect(sunX - 18, Math.round(sunY + 4 + i * 4), 36, 1);
    // birds heading home
    for (let i = 0; i < 5; i++) { const bx = ((t * (10 + i * 3) + i * 90) % (VW + 60)) - 30, by = VH * 0.2 + i * 7 + Math.sin(t + i) * 3; if (k < 0.9) birdV(g, Math.round(bx), Math.round(by), t + i, k > 0.5 ? '#2a1e3a' : '#5a3a5a'); }
    // ridges (far -> near), tinted by dusk
    const ridge = (base, amp, f, col, seed) => { g.fillStyle = col; for (let x = 0; x < VW; x += 2) { const h = base + Math.sin(x * f + seed) * amp + Math.sin(x * f * 2.7 + seed * 2) * amp * 0.4; g.fillRect(x, Math.round(h), 2, VH - Math.round(h)); } };
    // six ridges, far -> near; the sun drops behind them one at a time
    const RC = [['#c8a8c8', '#4a3468'], ['#b098c0', '#3e2e60'], ['#9a88b0', '#342858'], ['#8478a0', '#2c224e'], ['#6e6890', '#241c44'], ['#5a5a7a', '#1e1a34']];
    RC.forEach(([c0, c1], i) => ridge(VH * (0.5 + i * 0.056), 10 - i, 0.01 + i * 0.004, lerp(c0, c1, k), 1 + i * 2));
    // summit rock + two trees
    const gy = VH - 22; g.fillStyle = lerp('#6a5a5a', '#2a2230', k); g.fillRect(0, gy, VW, VH - gy); g.fillStyle = lerp('#8a7a6a', '#3a3040', k); for (let x = 0; x < VW; x += 6) g.fillRect(x, gy, 4, 2);
    const tx = [Math.round(VW * 0.24), Math.round(VW * 0.76)]; for (const x of tx) { g.fillStyle = lerp('#5a3a28', '#22161a', k); g.fillRect(x - 3, gy - 70, 6, 70); g.fillStyle = lerp('#3e6a4a', '#1a2a2a', k); disc(g, x, gy - 78, 18, g.fillStyle); disc(g, x - 12, gy - 66, 11, g.fillStyle); disc(g, x + 12, gy - 68, 11, g.fillStyle); g.fillStyle = lerp('#5a8a5a', '#22343a', k); disc(g, x - 4, gy - 84, 8, g.fillStyle); }
    // the hammock
    const ay = gy - 46, tied = [this.knots[0] >= 4, this.knots[1] >= 4];
    const sag = this.stage === 'tie' || this.stage === 'unpack' ? 34 : this.stage === 'settle' ? 30 - this.taut * 8 : 24;
    const ax = tx[0] + 4, bx2 = tx[1] - 4, sw = this.ang * 12;
    for (const i of [0, 1]) { const x = i ? bx2 : ax; g.fillStyle = '#e8dcc4'; for (let w = 0; w < (this.stage === 'tie' || this.stage === 'unpack' ? this.knots[i] : 4); w++) g.fillRect(x - 3, ay - 2 + w * 2, 6, 1); if (this.flashK && this.flashK.i === i) { g.fillStyle = '#ffffff'; g.fillRect(x - 4, ay - 4, 8, 1); } }
    const loose = this.stage === 'tie' || this.stage === 'unpack';
    if (tied[0] || tied[1] || !loose) { const L = tied[0] || !loose, R = tied[1] || !loose;
      for (let x = ax; x <= bx2; x++) { const u = (x - ax) / (bx2 - ax); let y = ay + Math.sin(u * Math.PI) * sag; if (!L) y = Math.max(y, ay + (1 - u) * 60); if (!R) y = Math.max(y, ay + u * 60); y = Math.min(y, gy - 3); const off = Math.sin(u * Math.PI) * sw; g.fillStyle = HAMMOCKD; g.fillRect(Math.round(x + off), Math.round(y + 2), 1, 2); g.fillStyle = HAMMOCK; g.fillRect(Math.round(x + off), Math.round(y - 2), 1, 4); if (x % 5 === 0) { g.fillStyle = HAMMOCKL; g.fillRect(Math.round(x + off), Math.round(y - 2), 1, 1); } } }
    else { for (let i = 0; i < 2; i++) { const x = i ? bx2 - 20 : ax + 4; g.fillStyle = HAMMOCK; g.fillRect(x, gy - 4, 18, 4); g.fillStyle = HAMMOCKD; g.fillRect(x, gy - 1, 18, 1); } }
    // the two of them
    const midX = (ax + bx2) / 2 + sw, midY = ay + sag;
    if (this.stage === 'swing' || this.stage === 'linger' || (this.stage === 'climb' && this.climbT > 1)) { this.hero(g, 0, 'sit', midX - 7, midY + 2, false, 2); this.hero(g, 1, 'sit', midX + 7, midY + 2, true, 2); if (this.amp > 0.6 && Math.floor(t * 2) % 3 === 0) { g.fillStyle = '#ff9ac8'; g.fillRect(Math.round(midX) - 1, Math.round(midY - 22 - (t * 6) % 8), 3, 2); } }
    else if (this.stage === 'climb') { this.hero(g, 0, 'jump', midX - 14 + this.climbT * 7, gy - this.climbT * 20, false); this.hero(g, 1, 'jump', midX + 14 - this.climbT * 7, gy - this.climbT * 20, true); }
    else { this.hero(g, 0, this.stage === 'settle' ? 'punch' : 'idle', ax + 12, gy, true, 3); this.hero(g, 1, this.stage === 'settle' ? 'punch' : 'idle', bx2 - 12, gy, false, 3); }
    g = G; g.save(); g.imageSmoothingEnabled = false; const sw2 = VW / zoom, sh2 = VH / zoom; g.drawImage(this._buf, zx - zx / zoom, zy - zy / zoom, sw2, sh2, 0, 0, VW, VH); g.restore();
    if (this.phase !== 'play') return;
    // UI per stage
    if (this.stage === 'unpack') drawText(g, 'TAP TO TUG YOUR END OUT OF THE BAG', VW / 2, s.t + 15, CREAM, { align: 'center', outline: INK });
    if (this.stage === 'tie') { drawText(g, this.knots[this.me] >= 4 && this.online ? 'TIED. WAITING ON ' + this.name(this.them).toUpperCase() + '...' : 'TAP ONCE TO TIE YOUR END', VW / 2, s.t + 15, CREAM, { align: 'center', outline: INK }); }
    if (this.stage === 'settle') { const w = 120, x = Math.round(VW / 2 - w / 2), y = VH - s.b - 16; box(g, x, y, w, 8); g.fillStyle = HAMMOCK; g.fillRect(x, y, Math.round(w * this.taut), 8); drawText(g, 'BOTH HOLD THE SCREEN TO SETTLE IN', VW / 2, s.t + 15, CREAM, { align: 'center', outline: INK }); }
    if (this.stage === 'swing' && this.stT < 14) { const turn = this.last === 0 ? 1 : this.last === 1 ? 0 : -1; g.globalAlpha = clamp((14 - this.stT) / 3, 0, 1); drawText(g, turn < 0 ? 'TAP IN TURNS TO SWING (OR JUST WATCH)' : (turn === this.me || !this.online ? (this.online ? 'YOUR PUSH' : this.name(turn).toUpperCase() + '\'S PUSH') : this.name(turn).toUpperCase() + '\'S PUSH'), VW / 2, VH - s.b - 12, CREAM, { align: 'center', outline: INK }); g.globalAlpha = 1; }
    if (this.stage === 'linger' && this.linger > 3) { g.globalAlpha = clamp((this.linger - 3) / 2, 0, 0.85); drawText(g, 'stay as long as you like.  tap when you\'re ready to head down', VW / 2, VH - s.b - 12, '#d8c8e8', { align: 'center' }); g.globalAlpha = 1; }
    if (this.flash) drawText(g, this.flash.s, VW / 2, VH * 0.42, GOLD, { align: 'center', outline: INK });
  }
}

// ---------------------------------------------------------------- Kayak the Preserve: one tandem kayak, two paddles. Each phone paddles its own side; strokes together go straight and fast.
class Kayak extends Duo {
  init() { const r = rng(hashStr('preserve-kayak')); this.end = 1600; this.d = 0; this.x = 0; this.vx = 0; this.v = 40; this.syncs = 0; this.bumps = 0; this.turtles = 0; this.lastS = [-9, -9]; this.hit = new Set(); this.say = null; this.sayI = 0;
    this.obs = []; for (let d = 260; d < this.end - 120; d += 70 + r() * 70) { const u = r(); this.obs.push({ d, o: (r() - 0.5) * 70, k: u < 0.22 ? 'turtle' : u < 0.5 ? 'log' : 'rock' }); }
    this.lilies = []; for (let i = 0; i < 40; i++) this.lilies.push({ d: r() * this.end, o: (r() < 0.5 ? -1 : 1) * (40 + r() * 16) }); }
  cx(d) { return Math.sin(d * 0.0042) * 62 + Math.sin(d * 0.011 + 1) * 18; }
  wd(d) { return 66 + Math.sin(d * 0.006) * 10; }
  local(inp) { const ev = []; if (inp.n) { ev.push('s'); Audio.sfx('paddle', this.me ? 1.1 : 0.95); this.myStroke = 0.3; } return { n: inp.n, ev }; }
  ai(dt) { const th = this.them; this.aiT = (this.aiT || 0) + dt; const ahead = this.obs.find(o => o.d > this.d + 10 && o.d < this.d + 110 && !this.hit.has(o.d)); const want = ahead ? (ahead.o - this.x > 0 ? -1 : 1) * 30 + this.x : this.cx(this.d + 60) - (this.cx(this.d) - this.x) * 0;
    const target = ahead ? (Math.abs(ahead.o - this.x) < 22 ? (ahead.o > this.x ? ahead.o - 30 : ahead.o + 30) : this.x) : this.cx(this.d + 80) * 0; const offset = this.x - (this.cx(this.d) * 0); const needDir = target - this.x; // +: go right
    const mySide = th === 0 ? 1 : -1; // player 0 paddles LEFT (pushes right)
    const recentHuman = this.pt - this.lastS[this.me] < 0.15; if ((recentHuman && this.aiT > 0.2) || (this.aiT > 0.65 && (Math.sign(needDir) === mySide || Math.abs(needDir) < 8))) { this.aiT = 0; return { ev: ['s'] }; } return { ev: [] }; }
  sim(dt, ins) {
    for (const i of [0, 1]) for (const e of ins[i].ev || []) if (e === 's') { const side = i === 0 ? 1 : -1; this.lastS[i] = this.pt; if (this.pt - this.lastS[1 - i] < 0.3) { this.v = Math.min(120, this.v + 26); this.vx *= 0.4; this.syncs++; this.say = this.say && this.say.k === 'sync' ? this.say : { s: 'IN SYNC!', t: 0.6, k: 'sync' }; if (i !== this.me) Audio.sfx('paddle'); } else { this.v = Math.min(100, this.v + 9); this.vx += side * 30; if (i !== this.me) Audio.sfx('paddle', 1.05); } }
    this.v += (40 - this.v) * dt * 0.6; this.vx *= Math.pow(0.35, dt); this.d += this.v * dt; this.x += this.vx * dt;
    const c = this.cx(this.d), w = this.wd(this.d); if (Math.abs(this.x - c) > w - 10) { this.x = c + Math.sign(this.x - c) * (w - 10); this.vx = -this.vx * 0.4; this.v *= 0.7; if (!this.bankT || this.pt - this.bankT > 1) { this.bankT = this.pt; Audio.sfx('crate'); this.say = { s: 'REEDS! PADDLE THE OTHER SIDE', t: 1, k: 'bank' }; } }
    for (const o of this.obs) if (!this.hit.has(o.d) && Math.abs(o.d - this.d) < 8 && Math.abs(c + o.o - this.x) < (o.k === 'log' ? 20 : 11)) { this.hit.add(o.d); this.v *= 0.45; this.shakeT = 0.25; if (o.k === 'turtle') { this.turtles++; Audio.sfx('bite2'); this.say = { s: 'SORRY, TURTLE!', t: 1.1, k: 't' }; } else { this.bumps++; Audio.sfx('crate'); this.say = { s: o.k === 'log' ? 'BONK! (LOG)' : 'BONK! (ROCK)', t: 0.9, k: 'b' }; } }
    const lines = [[300, 'austin', 'Race you to the bridge, lovebirds!'], [800, 'alex', 'Turtle on the left! That\'s Gary. Respect Gary.'], [1150, 'austin', 'James, your paddling is... a choice.'], [1550, 'alex', 'Sarah\'s carrying this boat. Literally.'], [1900, 'austin', 'BRIDGE! You know what that means...']];
    while (this.sayI < lines.length && this.d > lines[this.sayI][0]) { this.npcSay = { who: lines[this.sayI][1], s: lines[this.sayI][2], t: 3.2 }; this.sayI++; }
    if (this.d >= this.end) this.finish({ title: 'The bridge!', text: this.syncs + ' strokes in sync, ' + this.bumps + ' bonks' + (this.turtles ? ', and ' + this.turtles + ' very offended turtle' + (this.turtles > 1 ? 's' : '') : '') + '. Austin says it was a tie. Alex says Sarah won.', key: this.def.key });
  }
  after(dt) { if (this.say) { this.say.t -= dt; if (this.say.t <= 0) this.say = null; } if (this.npcSay) { this.npcSay.t -= dt; if (this.npcSay.t <= 0) this.npcSay = null; } if (this.myStroke) this.myStroke = Math.max(0, this.myStroke - dt); if (!this.host && this.phase === 'play') this.d += this.v * dt * 0.98; }
  pack() { return [Math.round(this.d), Math.round(this.x * 10) / 10, Math.round(this.v), this.syncs, this.bumps, this.turtles, [...this.hit].map(Math.round).join(','), this.say ? this.say.s : 0, this.npcSay ? [this.npcSay.who, this.npcSay.s] : 0, +(this.pt - this.lastS[0]).toFixed(2), +(this.pt - this.lastS[1]).toFixed(2)]; }
  unpack(d) { if (!d.length) return; if (Math.abs(this.d - d[0]) > 10) this.d = d[0]; this.x = d[1]; this.v = d[2]; this.syncs = d[3]; if (d[4] > this.bumps || d[5] > this.turtles) this.shakeT = 0.25; this.bumps = d[4]; this.turtles = d[5]; this.hit = new Set(String(d[6]).split(',').filter(Boolean).map(Number).map(v => this.obs.find(o => Math.round(o.d) === v)).filter(Boolean).map(o => o.d)); if (d[7] && (!this.say || this.say.s !== d[7])) this.say = { s: d[7], t: 1 }; if (d[8] && (!this.npcSay || this.npcSay.s !== d[8][1])) this.npcSay = { who: d[8][0], s: d[8][1], t: 3 }; this.lastS = [this.pt - d[9], this.pt - d[10]]; }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, t = this.t, s = this.safe; const boatY = Math.round(VH * 0.68); const toY = d => boatY - (d - this.d) * 0.9; const toX = (d, o) => Math.round(VW / 2 + (this.cx(d) + o) - this.cx(this.d) * 0.6 - this.x * 0.4);
    // banks: lush, layered (meadow, ferns, canopy)
    g.fillStyle = '#4a8a4a'; g.fillRect(0, 0, VW, VH); g.fillStyle = '#5a9a52'; for (let y = 0; y < VH; y += 4) for (let x = ((y / 4) % 2) * 3; x < VW; x += 7) g.fillRect(x, y + Math.floor((this.d * 0.9) % 4), 1, 1);
    // river body, row by row
    for (let y = 0; y < VH; y += 2) { const d = this.d + (boatY - y) / 0.9; const c = toX(d, 0), w = this.wd(d); g.fillStyle = '#c8b888'; g.fillRect(c - w - 5, y, w * 2 + 10, 2); g.fillStyle = '#3a7ab0'; g.fillRect(c - w, y, w * 2, 2); g.fillStyle = '#4a8ac0'; g.fillRect(c - w + 6, y, w * 2 - 12, 2); if ((Math.floor(d / 6) + Math.floor(t * 3)) % 9 === 0) { g.fillStyle = '#9ad0f0'; g.fillRect(c - w + 10 + Math.floor((d * 7) % (w * 2 - 20)), y, 4, 1); } }
    // lily pads + reeds
    for (const L of this.lilies) { const y = Math.round(toY(L.d)); if (y < -6 || y > VH + 6) continue; const x = toX(L.d, Math.sign(L.o) * Math.min(Math.abs(L.o), this.wd(L.d) - 9)); g.fillStyle = '#3e8a4a'; g.fillRect(x - 3, y - 1, 6, 3); g.fillRect(x - 2, y - 2, 4, 5); g.fillStyle = '#ff9ac8'; if (L.o > 0 && Math.floor(L.d) % 3 === 0) g.fillRect(x, y - 1, 2, 2); }
    // canopy trees on both banks (parallax: drawn bigger near the bottom)
    for (let k = -2; k < 14; k++) { const d0 = Math.floor(this.d / 60) * 60 + k * 60; for (const side of [-1, 1]) { const y = Math.round(toY(d0 + (side > 0 ? 30 : 0))); if (y < -30 || y > VH + 30) continue; const x = toX(d0, side * (this.wd(d0) + 26 + (Math.floor(d0 / 60) % 3) * 8)); g.fillStyle = '#2e5e3a'; disc(g, x, y + 3, 16, '#2e5e3a'); disc(g, x, y, 15, '#3e7a48'); disc(g, x - 5, y - 4, 8, '#5a9a5a'); g.fillStyle = '#5a3a28'; g.fillRect(x - 2, y + 12, 4, 6); } }
    // dragonflies
    for (let i = 0; i < 3; i++) { const x = Math.round(VW / 2 + Math.sin(t * 0.7 + i * 2) * VW * 0.3), y = Math.round(VH * 0.3 + Math.cos(t * 1.3 + i) * 30); g.fillStyle = '#5ab0e8'; g.fillRect(x, y, 4, 1); g.fillStyle = '#e8f6ff'; if (Math.floor(t * 20 + i) % 2) { g.fillRect(x + 1, y - 1, 1, 1); g.fillRect(x + 2, y + 1, 1, 1); } }
    // obstacles
    for (const o of this.obs) { const y = Math.round(toY(o.d)); if (y < -10 || y > VH + 10) continue; const x = toX(o.d, o.o); const h = this.hit.has(o.d);
      if (o.k === 'rock') { disc(g, x, y, 7, '#6a6a78'); disc(g, x - 2, y - 2, 4, '#8a8a98'); g.fillStyle = '#e8f6ff'; g.fillRect(x - 8, y + 5, 16, 1); }
      else if (o.k === 'log') { g.fillStyle = '#5a3a28'; g.fillRect(x - 18, y - 3, 36, 6); g.fillStyle = '#7a5038'; g.fillRect(x - 18, y - 3, 36, 2); g.fillStyle = '#c8a070'; g.fillRect(x + 16, y - 3, 3, 6); g.fillStyle = '#e8f6ff'; g.fillRect(x - 19, y + 3, 38, 1); }
      else { disc(g, x, y, 6, '#5a8a4a'); for (const [a, b] of [[-5, -4], [4, -4], [-5, 3], [4, 3]]) { g.fillStyle = '#7ab05a'; g.fillRect(x + a, y + b, 2, 2); } g.fillStyle = '#7ab05a'; g.fillRect(x - 1, y - 9, 3, 3); g.fillStyle = INK; g.fillRect(x, y - 8, 1, 1); g.fillStyle = '#3a6a3a'; g.fillRect(x - 3, y - 3, 6, 6); if (h) drawText(g, '!', x + 6, y - 12, CREAM, { outline: INK }); } }
    // Austin & Alex's kayak, alongside
    { const od = this.d + 30 + Math.sin(this.pt * 0.3) * 40, y = Math.round(toY(od)), x = toX(od, (this.x > this.cx(this.d) ? -1 : 1) * 30); this.drawKayak(g, x, y, '#ffd75e', ['austin', 'alex'], t + 1); if (this.npcSay) { const w = Math.min(VW * 0.5, textWidth(this.npcSay.s) + 10); const bx = clamp(x - w / 2, s.l + 4, VW - s.r - w - 4), by = clamp(y - 40, s.t + 26, VH - 40); box(g, bx, by, w, 12, CREAM, '#e8d8b0'); drawText(g, this.npcSay.s, bx + w / 2, by + 3, INK, { align: 'center' }); drawText(g, this.npcSay.who === 'austin' ? 'AUSTIN' : 'ALEX', bx + 2, by - 8, GOLD, { outline: INK }); } }
    // our kayak (red tandem)
    const kx = toX(this.d, this.x - this.cx(this.d) * 0) - toX(this.d, 0) + toX(this.d, 0); this.drawKayak(g, Math.round(VW / 2 + (this.x - this.cx(this.d)) * 0.6 + (this.cx(this.d) - this.cx(this.d) * 0.6) - this.x * 0.4 + this.x * 0.4), boatY, '#d84a4a', null, t, true);
    if (this.say) drawText(g, this.say.s, VW / 2, VH * 0.4, this.say.k === 'sync' ? GOLD : CREAM, { align: 'center', outline: INK });
    // progress: river map along the top
    const pw = Math.round(VW * 0.36), px0 = Math.round(VW / 2 - pw / 2), py = s.t + 31; box(g, px0, py, pw, 3, '#2a4a6a', '#3a6a9a'); g.fillStyle = CREAM; g.fillRect(px0 + Math.round(pw * clamp(this.d / this.end, 0, 1)) - 1, py - 2, 3, 7); drawText(g, 'BRIDGE', px0 + pw + 4, py - 2, CREAM, { outline: INK });
    if (this.phase !== 'play') return;
    drawText(g, this.online ? 'TAP TO PADDLE YOUR SIDE (' + (this.me === 0 ? 'LEFT' : 'RIGHT') + '). TAP TOGETHER = STRAIGHT + FAST' : 'TAP TO PADDLE. YOU: LEFT, PARTNER: RIGHT. TOGETHER = FAST', VW / 2, s.t + 15, CREAM, { align: 'center', outline: INK });
    drawText(g, 'SYNC ' + this.syncs, s.l + 6, VH - s.b - 10, GOLD, { outline: INK });
  }
  drawKayak(g, x, y, col, npcs, t, ours) {
    g.fillStyle = '#e8f6ff'; g.fillRect(x - 6, y + 18, 12, 1); g.fillRect(x - 4, y + 21, 8, 1);
    g.fillStyle = INK; g.fillRect(x - 6, y - 20, 12, 40); g.fillStyle = col; g.fillRect(x - 5, y - 19, 10, 38); g.fillRect(x - 3, y - 22, 6, 3); g.fillRect(x - 3, y + 19, 6, 3); g.fillStyle = '#ffffff'; g.globalAlpha = 0.35; g.fillRect(x - 4, y - 18, 2, 34); g.globalAlpha = 1;
    g.fillStyle = '#2a1e3a'; g.fillRect(x - 3, y - 12, 6, 7); g.fillRect(x - 3, y + 3, 6, 7);
    // riders: tiny top-down heads
    const heads = ours ? [this.app.chars[0], this.app.chars[1]] : npcs; heads.forEach((h, i) => { const hy = y - 10 + i * 15; const hair = h === 'james' ? '#5e3a22' : h === 'sarah' ? '#8a5432' : h === 'austin' ? '#e8e0d0' : '#2a1e1a'; disc(g, x, hy, 3, hair); if (h === 'james') { g.fillStyle = '#6e5e50'; g.fillRect(x - 3, hy - 2, 6, 3); } if (h === 'sarah') { g.fillStyle = '#8a5432'; g.fillRect(x - 1, hy + 2, 2, 4); }
      if (ours && this.app.gray >= 2) { g.fillStyle = h === 'james' ? '#aea79f' : '#cec7bf'; if (h === 'james') g.fillRect(x + 2, hy + 1, 1, 1); else if (h === 'sarah') g.fillRect(x, hy + 3, 1, 2); } // a little gray, even from above
      // paddle: alternates sides with strokes
      const st = ours ? (i === 0 ? clamp(0.3 - (this.pt - this.lastS[0]), 0, 0.3) : clamp(0.3 - (this.pt - this.lastS[1]), 0, 0.3)) : (Math.sin(t * 4 + i) > 0 ? 0.2 : 0); const side = ours ? (i === 0 ? -1 : 1) : (Math.sin(t * 2 + i * 1.6) > 0 ? 1 : -1); const sweep = Math.round(st * 20);
      g.fillStyle = '#c8a070'; for (let k = -9; k <= 9; k++) g.fillRect(x + k, hy + 1 + Math.round(k * side * 0.3) - (k * side > 0 ? sweep * 0.2 : 0), 1, 1); g.fillStyle = col === '#d84a4a' ? '#ffd75e' : '#d84a4a'; g.fillRect(x + side * 9 - 1, hy - 1 + (st > 0 ? sweep / 4 : 0), 3, 4); g.fillRect(x - side * 9 - 1, hy - 1, 3, 4);
      if (st > 0.1) { g.fillStyle = '#e8f6ff'; g.fillRect(x + side * 12, hy + 2, 2, 1); g.fillRect(x + side * 13, hy + 4, 1, 1); } });
  }
}

// ---------------------------------------------------------------- Bridge Jump: all four off the footbridge in their undies (PG, cartoon). Tap at the top of the bounce, tap again to TUCK right before the water.
class BridgeJump extends Duo {
  init() { this.order = ['austin', 'alex', 0, 1, 0, 1]; /* trimmed (Jim t150u): the friends once, you two twice */ this.j = 0; this.st = 'ready'; this.stT = 0; this.score = { austin: 0, alex: 0, 0: 0, 1: 0 }; this.lastS = null; this.npcScores = { austin: [6.5, 7.5], alex: [5, 9] }; this.cap = null; }
  get who() { return this.order[this.j]; }
  bounce() { return (Math.sin(this.stT * 5.2) + 1) / 2; }
  local(inp) { const ev = []; if (inp.n && this.who === this.me) ev.push(this.st === 'ready' ? 'jump' : this.st === 'air' ? 'tuck' : ''); return { n: inp.n, ev: ev.filter(Boolean) }; }
  ai(dt) { if (this.who !== this.them) return { ev: [] }; if (this.st === 'ready' && this.bounce() > 0.9 && this.stT > 1) return { ev: ['jump'] }; if (this.st === 'air' && this.airY() > 0.78 && Math.random() < 0.5) return { ev: ['tuck'] }; return { ev: [] }; }
  airY() { return clamp(this.stT / 1.1, 0, 1); }
  sim(dt, ins) { this.stT += dt; const w = this.who;
    if (typeof w === 'string') { // Austin / Alex jump on their own
      if (this.st === 'ready' && this.stT > 1.2) { this.st = 'air'; this.stT = 0; this.pow = 0.8; /* silent jump (Jim t181u) */ }
      else if (this.st === 'air' && this.stT > 1.1) { this.splash(this.npcScores[w][this.j < 4 ? 0 : 1], w); } }
    else { const evs = ins[w].ev || [];
      if (this.st === 'ready' && !evs.includes('jump') && this.stT > 5) evs.push('jump'); // nobody tapped: you jump anyway (no dead air)
      if (this.st === 'ready' && evs.includes('jump')) { this.pow = this.bounce(); this.st = 'air'; this.stT = 0; /* silent jump (Jim t181u) */ if (this.app.chars[w] === 'james' && this.j < 4) this.cap = { x: 0, y: 0, t: 0 }; }
      else if (this.st === 'air' && evs.includes('tuck') && !this.tucked) { this.tucked = this.airY(); Audio.sfx('swoosh'); }
      else if (this.st === 'air' && this.stT > 1.1) { const tk = this.tucked ? clamp(1 - Math.abs(this.tucked - 0.86) * 4, 0, 1) : 0; const sc = Math.round((2 + this.pow * 4 + tk * 4) * 2) / 2; this.splash(sc, w); } }
    if (this.st === 'splash' && this.stT > 1.8) { this.j++; this.st = 'ready'; this.stT = 0; this.tucked = 0; if (this.j >= this.order.length) { const team = this.score[0] + this.score[1] + this.score.austin + this.score.alex; this.finish({ title: 'SPLASH!', text: 'Team splash: ' + team.toFixed(1) + '. Alex took one photo, mid-air, all four of them in their undies, screaming. It\'s the best photo any of them own.', key: this.def.key }); } }
  }
  splash(sc, w) { this.st = 'splash'; this.stT = 0; this.score[w] += sc; this.lastS = { w, sc }; this.shakeT = 0.3; Audio.sfx('bigsplash'); }
  pack() { return [this.j, this.st, +this.stT.toFixed(2), this.score[0], this.score[1], this.score.austin, this.score.alex, this.lastS ? [this.lastS.w, this.lastS.sc] : 0, this.tucked || 0, +(this.pow || 0).toFixed(2)]; }
  unpack(d) { if (!d.length) return; const prevSt = this.st; [this.j, this.st, this.stT, this.score[0], this.score[1], this.score.austin, this.score.alex] = d; this.lastS = d[7] ? { w: d[7][0], sc: d[7][1] } : null; this.tucked = d[8]; this.pow = d[9]; if (prevSt !== 'splash' && this.st === 'splash') { Audio.sfx('bigsplash'); this.shakeT = 0.3; } /* silent jump (Jim t181u) */ }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, t = this.t, s = this.safe; if (this.bg) drawBackground(g, this.bg, 0, 0, VW, VH, t); else { g.fillStyle = '#8ac8f0'; g.fillRect(0, 0, VW, VH); }
    const wy = Math.round(VH * 0.74), by = Math.round(VH * 0.34);
    // river
    g.fillStyle = '#3a7ab0'; g.fillRect(0, wy, VW, VH - wy); g.fillStyle = '#5a9ac8'; for (let x = 0; x < VW; x += 12) g.fillRect((x + Math.floor(t * 8)) % VW, wy + 3 + (x % 3) * 4, 6, 1); g.fillStyle = '#9ad0f0'; g.fillRect(0, wy, VW, 1);
    // banks + trees
    for (const side of [0, 1]) { const x0 = side ? VW - 70 : 0; g.fillStyle = '#4a8a4a'; g.fillRect(x0, wy - 6, 70, VH - wy + 6); g.fillStyle = '#c8b888'; g.fillRect(side ? x0 : 62, wy - 2, 8, VH - wy + 2); for (let i = 0; i < 3; i++) { const tx = x0 + 12 + i * 20; disc(g, tx, wy - 30 - (i % 2) * 6, 14, '#3e7a48'); disc(g, tx - 4, wy - 36 - (i % 2) * 6, 7, '#5a9a5a'); g.fillStyle = '#5a3a28'; g.fillRect(tx - 2, wy - 18, 4, 14); } }
    // the walking bridge
    g.fillStyle = '#6a4a38'; g.fillRect(40, by, VW - 80, 6); g.fillStyle = '#8a6a50'; g.fillRect(40, by, VW - 80, 2); for (let x = 46; x < VW - 46; x += 10) { g.fillStyle = '#5a3a28'; g.fillRect(x, by - 14, 2, 14); } g.fillStyle = '#8a6a50'; g.fillRect(40, by - 15, VW - 80, 2); g.fillStyle = '#5a3a28'; g.fillRect(52, by + 6, 6, wy - by - 6); g.fillRect(VW - 58, by + 6, 6, wy - by - 6);
    // the four: waiting on the bridge in their undies (each who's done jumping is swimming below)
    const spots = { austin: VW * 0.3, alex: VW * 0.4, 0: VW * 0.52, 1: VW * 0.62 }; const jumpX = VW * 0.5;
    const setOf = w => typeof w === 'string' ? undies(this.app, w) : undies(this.app, this.app.chars[w]);
    for (const w of ['austin', 'alex', 0, 1]) { const cur = this.who === w; const x = Math.round(cur && this.st !== 'ready' ? jumpX : spots[w]);
      if (cur && this.st === 'air') { const u = this.airY(); const y = by - 2 - Math.sin(u * Math.PI) * (20 + (this.pow || 0.5) * 18) + u * (wy - by + 4); const tuck = this.tucked && u >= this.tucked; drawSet(g, setOf(w), tuck ? 'sit' : 'jump', x, y, false, t, 10); if (tuck) drawText(g, 'CANNONBALL!', x, y - 26, GOLD, { align: 'center', outline: INK }); }
      else if (cur && this.st === 'splash') { const u = this.stT; const hgt = Math.round((this.lastS ? this.lastS.sc : 5) * 5 * Math.max(0, 1 - u * 0.8)); g.fillStyle = '#e8f6ff'; for (let i = -3; i <= 3; i++) g.fillRect(x + i * 3 - 1, wy - hgt * (1 - Math.abs(i) * 0.2), 3, hgt * (1 - Math.abs(i) * 0.2)); g.fillStyle = '#ffffff'; for (let i = 0; i < 8; i++) g.fillRect(x + Math.round(Math.cos(i) * (10 + u * 20)), wy - Math.round(Math.abs(Math.sin(i * 3)) * hgt * 0.6), 2, 2); if (u > 0.6) { const S = setOf(w); drawSet(g, S, 'cheer', x, wy + 6, false, t); } if (this.lastS) drawText(g, this.lastS.sc.toFixed(1), x, wy - hgt - 12, GOLD, { align: 'center', outline: INK }); }
      else { const done = this.order.slice(0, this.j).includes(w) && !(this.order.slice(this.j).includes(w) && this.j >= 4 ? false : false); const swimming = this.j >= 4 ? false : this.order.slice(0, this.j).includes(w);
        if (swimming) { const sx = Math.round(spots[w] + Math.sin(t + spots[w]) * 6); drawSet(g, setOf(w), 'idle', sx, wy + 8, false, t, 2); g.fillStyle = '#3a7ab0'; g.fillRect(sx - 8, wy + 1, 16, 8); g.fillStyle = '#9ad0f0'; g.fillRect(sx - 8, wy + 1, 16, 1); }
        else drawSet(g, setOf(w), cur ? 'idle' : 'idle', x, by, w === 1 || w === 'alex', t, 3); }
    }
    // James's cap flies off on his first jump (of course it does)
    if (this.cap && this.st === 'air') { const u = this.airY(); const cx = jumpX + u * 40, cy = by - 30 - u * 10 + u * u * 60; g.fillStyle = '#6e5e50'; g.fillRect(Math.round(cx) - 4, Math.round(cy), 8, 3); g.fillStyle = '#4a3e36'; g.fillRect(Math.round(cx) + 2, Math.round(cy) + 2, 4, 1); }
    // scoreboard: a soggy cardboard sign
    box(g, s.l + 6, s.t + 24, 92, 40, '#e8d8b0', '#f8ecd0'); [['austin', 'AUSTIN'], ['alex', 'ALEX'], [0, this.name(0).toUpperCase()], [1, this.name(1).toUpperCase()]].forEach(([k, n], i) => drawText(g, n + ' ' + this.score[k].toFixed(1), s.l + 10, s.t + 27 + i * 9, this.who === k ? '#b8482e' : INK));
    if (this.phase !== 'play') return;
    const myTurn = this.who === this.me || (!this.online && this.who === 0);
    if (typeof this.who !== 'string' && this.st === 'ready') { const w = 80, x = Math.round(VW / 2 - w / 2), y = VH - s.b - 14; box(g, x, y, w, 7); g.fillStyle = GOLD; g.fillRect(x + w - 16, y, 16, 7); g.fillStyle = CREAM; g.fillRect(x + Math.round(this.bounce() * (w - 3)), y - 2, 3, 11); }
    drawText(g, typeof this.who === 'string' ? (this.who === 'austin' ? 'AUSTIN' : 'ALEX') + ' IS GOING...' : myTurn ? (this.st === 'ready' ? 'YOUR JUMP: TAP AT THE TOP OF THE BOUNCE' : 'TAP TO TUCK RIGHT BEFORE THE WATER!') : this.name(this.who).toUpperCase() + ' IS ON THE RAIL...', VW / 2, s.t + 15, CREAM, { align: 'center', outline: INK });
  }
}

// ---------------------------------------------------------------- Gone Fishing: calm. Tap to cast, wait for the bobber to dip, tap to hook, hold to reel (ease off when the line strains).
const FISH = [['Bluegill', '#6a9ad8', 1], ['Sunfish', '#e8c040', 1], ['Smallmouth Bass', '#7a8a5a', 2], ['Rainbow Trout', '#d88aa8', 2], ['A Very Old Boot', '#6a4a38', 1], ['Alex\'s Lost Sunglasses', '#2a2a3a', 1], ['Catfish (He Has Whiskers)', '#8a7a6a', 3]];
class Fishing extends Duo {
  init() { this.rnd = rng(hashStr('preserve-fishing')); this.R = [this.rod(), this.rod()]; this.caught = [[], []]; this.dur = 55; this.log = null; }
  rod() { return { st: 'idle', t: 0, wait: 0, prog: 0, ten: 0, fish: 0 }; }
  local(inp) { return { n: inp.n, ev: inp.n ? ['t'] : [], h: inp.h }; }
  ai(dt) { const R = this.R[this.them]; this.aiT = (this.aiT || 0) + dt; let ev = [], h = false; if (R.st === 'idle' && this.aiT > 1.4) { ev = ['t']; this.aiT = 0; } if (R.st === 'bite' && R.t > 0.25) ev = ['t']; if (R.st === 'reel') h = R.ten < 0.7; return { ev, h }; }
  sim(dt, ins) {
    for (const i of [0, 1]) { const R = this.R[i], tap = (ins[i].ev || []).includes('t'), hold = !!ins[i].h; R.t += dt;
      if (R.st === 'idle' && tap) { R.st = 'cast'; R.t = 0; Audio.sfx('swoosh'); }
      else if (R.st === 'cast' && R.t > 0.6) { R.st = 'wait'; R.t = 0; R.wait = 1.6 + this.rnd() * 3.4; Audio.sfx('splash'); }
      else if (R.st === 'wait' && R.t > R.wait) { R.st = 'bite'; R.t = 0; R.fish = Math.floor(this.rnd() * FISH.length); Audio.sfx('bite2'); }
      else if (R.st === 'bite') { if (tap) { R.st = 'reel'; R.t = 0; R.prog = 0; R.ten = 0.3; Audio.sfx('confirm'); } else if (R.t > 1.1) { R.st = 'idle'; R.t = 0; this.log = { s: this.name(i) + ': it got away. (Peacefully.)', t: 2 }; } }
      else if (R.st === 'reel') { const pull = 0.5 + Math.sin(R.t * 3 + i) * 0.5; const w = FISH[R.fish][2];
        if (hold) { R.prog += dt * (0.32 / w) * (R.ten < 0.85 ? 1 : 0.2); R.ten += dt * (0.25 + pull * 0.35 * w); if (Math.random() < dt * 8) Audio.sfx('reel'); } else R.ten -= dt * 0.55;
        R.ten = clamp(R.ten, 0, 1); if (R.ten >= 1) { R.st = 'idle'; R.t = 0; this.log = { s: this.name(i) + '\'s line went slack. Ease off when it strains!', t: 2.2 }; }
        if (R.prog >= 1) { this.caught[i].push(R.fish); R.st = 'show'; R.t = 0; Audio.sfx('clear'); this.log = { s: this.name(i).toUpperCase() + ' CAUGHT: ' + FISH[R.fish][0].toUpperCase() + '!', t: 2.2 }; } }
      else if (R.st === 'show' && R.t > 1.6) { R.st = 'idle'; R.t = 0; } }
    const tot = this.caught[0].length + this.caught[1].length;
    if (this.pt > this.dur || tot >= 6) { const names = [...this.caught[0], ...this.caught[1]].map(f => FISH[f][0]); this.finish({ title: 'Gone fishing.', text: (tot ? tot + ' catches: ' + [...new Set(names)].slice(0, 4).join(', ') + '. All released (except the boot, which Austin wore home).' : 'Nothing biting. Nobody minded. The sun was warm and the river was quiet.'), key: this.def.key }); }
  }
  after(dt) { if (this.log) { this.log.t -= dt; if (this.log.t <= 0) this.log = null; } }
  pack() { return [this.R.map(R => [R.st, +R.t.toFixed(2), +R.prog.toFixed(2), +R.ten.toFixed(2), R.fish]), this.caught[0].join(','), this.caught[1].join(','), this.log ? this.log.s : 0]; }
  unpack(d) { if (!d.length) return; d[0].forEach((a, i) => { const R = this.R[i]; if (R.st !== 'bite' && a[0] === 'bite') Audio.sfx('bite2'); [R.st, R.t, R.prog, R.ten, R.fish] = a; }); this.caught = [String(d[1]).split(',').filter(x => x !== '').map(Number), String(d[2]).split(',').filter(x => x !== '').map(Number)]; if (d[3] && (!this.log || this.log.s !== d[3])) this.log = { s: d[3], t: 2 }; }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, t = this.t, s = this.safe; if (this.bg) drawBackground(g, this.bg, t * 2, 0, VW, VH, t);
    const wy = Math.round(VH * 0.56); g.fillStyle = '#3a7ab0'; g.fillRect(0, wy, VW, VH - wy); g.fillStyle = '#4a8ac0'; for (let y = wy + 4; y < VH; y += 6) for (let x = ((y / 6) % 2) * 8 + Math.floor(t * 4) % 16; x < VW; x += 16) g.fillRect(x, y, 6, 1); g.fillStyle = '#9ad0f0'; g.fillRect(0, wy, VW, 1);
    for (const side of [0, 1]) { const bw = Math.round(VW * 0.17), x0 = side ? VW - bw : 0; g.fillStyle = '#c8b888'; g.fillRect(side ? x0 - 4 : x0, wy - 3, bw + 4, 8); g.fillStyle = '#4a8a4a'; g.fillRect(x0, wy - 4, bw, 6); g.fillStyle = '#5a9a52'; for (let x = x0; x < x0 + bw; x += 5) g.fillRect(x, wy - 6, 2, 2); g.fillStyle = '#3e7a48'; g.fillRect(x0, wy + 2, bw, VH - wy); }
    // dock
    const dy = wy + 4; g.fillStyle = '#6a4a38'; g.fillRect(Math.round(VW * 0.25), dy, Math.round(VW * 0.5), 6); g.fillStyle = '#8a6a50'; g.fillRect(Math.round(VW * 0.25), dy, Math.round(VW * 0.5), 2); for (let x = Math.round(VW * 0.27); x < VW * 0.75; x += 24) { g.fillStyle = '#4a3428'; g.fillRect(x, dy + 6, 3, VH - dy); }
    // Austin & Alex on the bank, chilling
    const fa = npcFrame(this.app, 'austin', false, t), fl = npcFrame(this.app, 'alex', true, t + 1); if (fa) g.drawImage(fa, Math.round(VW * 0.1 - fa.width / 2), wy - fa.height + 2); if (fl) g.drawImage(fl, Math.round(VW * 0.88 - fl.width / 2), wy - fl.height + 2);
    if (Math.floor(t / 6) % 2 === 0) drawText(g, 'zzz', VW * 0.88 + 6, wy - 30 - (t * 3) % 6, CREAM, { outline: INK }); else drawText(g, 'NICE ONE', VW * 0.1, wy - 30, CREAM, { align: 'center', outline: INK });
    for (const i of [0, 1]) { const R = this.R[i]; const hx = Math.round(VW * (i ? 0.6 : 0.4)); this.hero(g, i, 'sit', hx, dy + 1, i === 1, 2);
      const tipX = hx + (i ? 18 : -18), tipY = dy - 24; g.fillStyle = '#8a6a50'; for (let k = 0; k < 18; k++) g.fillRect(hx + (i ? k : -k), dy - 8 - Math.round(k * 0.9), 1, 1);
      if (R.st !== 'idle') { const far = R.st === 'cast' ? clamp(R.t / 0.6, 0, 1) : 1; const bx = tipX + (i ? 1 : -1) * Math.round(far * 46), byy = R.st === 'cast' ? Math.round(tipY - Math.sin(far * Math.PI) * 20 + far * (wy - tipY)) : wy + (R.st === 'bite' ? 3 + Math.round(Math.sin(t * 30) * 2) : R.st === 'reel' ? 2 : Math.round(Math.sin(t * 2 + i))); g.fillStyle = '#e8e0d0'; g.globalAlpha = 0.7; for (let k = 0; k <= 20; k++) { const u = k / 20; g.fillRect(Math.round(tipX + (bx - tipX) * u), Math.round(tipY + (byy - tipY) * u + Math.sin(u * Math.PI) * (R.st === 'reel' ? 2 - R.ten * 2 : 6)), 1, 1); } g.globalAlpha = 1; g.fillStyle = '#d84a4a'; g.fillRect(bx - 1, byy - 2, 3, 2); g.fillStyle = '#ffffff'; g.fillRect(bx - 1, byy, 3, 1); if (R.st === 'bite') drawText(g, '!', bx, byy - 14, GOLD, { align: 'center', outline: INK }); if (R.st === 'wait' && Math.floor(t * 1.5 + i) % 4 === 0) { g.fillStyle = '#9ad0f0'; g.fillRect(bx - 4, byy + 2, 9, 1); } }
      if (R.st === 'reel') { const w = 46, x = hx - w / 2, y = dy + 12; box(g, x, y, w, 4, '#2a1e3a'); g.fillStyle = GOLD; g.fillRect(x, y, Math.round(w * R.prog), 4); box(g, x, y + 7, w, 3, '#2a1e3a'); g.fillStyle = R.ten > 0.85 ? '#ff6a6a' : '#9ad0ff'; g.fillRect(x, y + 7, Math.round(w * R.ten), 3); }
      if (R.st === 'show') { const F = FISH[R.fish]; const fx = hx, fy = dy - 30 - Math.round(Math.sin(R.t * 4) * 2); g.fillStyle = INK; g.fillRect(fx - 8, fy - 3, 17, 7); g.fillStyle = F[1]; g.fillRect(fx - 7, fy - 2, 13, 5); g.fillRect(fx + 6, fy - 3, 3, 7); g.fillStyle = '#ffffff'; g.fillRect(fx - 5, fy - 1, 1, 1); }
      drawText(g, this.name(i).toUpperCase() + ' ' + this.caught[i].length, hx, dy + 26, i === this.me ? GOLD : CREAM, { align: 'center', outline: INK }); }
    if (this.log) drawText(g, this.log.s, VW / 2, VH * 0.36, CREAM, { align: 'center', outline: INK });
    if (this.phase !== 'play') return; const R = this.R[this.me];
    drawText(g, R.st === 'idle' ? 'TAP TO CAST' : R.st === 'wait' ? 'WAIT FOR THE BOBBER TO DIP...' : R.st === 'bite' ? 'TAP NOW TO HOOK IT!' : R.st === 'reel' ? 'HOLD TO REEL - EASE OFF WHEN THE LINE GOES RED' : 'NICE!', VW / 2, s.t + 15, CREAM, { align: 'center', outline: INK });
    drawText(g, Math.max(0, Math.ceil(this.dur - this.pt)) + 's', VW - s.r - 8, s.t + 4, CREAM, { align: 'right', outline: INK });
  }
}

// ---------------------------------------------------------------- SPARTAINTS: the Greek-Italian pizza bar on the corner (a loving parody of a Waterbury, CT institution).
// Two phones, two halves of one kitchen. PREP (left): pantry crates + boards (chop, roll dough, build pizzas). LINE (right): oven, stoves, fryer, beer tap, plates, the window.
// Everything crosses the pass counter in the middle. Tap a station to walk there and use it; tap again to keep chopping/pouring.
// Jim t158u: only the real Spartan Restaurant & Bar menu (public/js/spart_menu.js, source in docs/spartaints-menu.md)
export const SP_ITEMS = Object.fromEntries(Object.entries(SP_ING).map(([k, v]) => [k, [v[0], v[1], v[2]]]));
const CHOP = new Set(Object.keys(SP_ING).filter(k => /chop/.test(SP_ING[k][3]))), STOVE = new Set(Object.keys(SP_ING).filter(k => /stove/.test(SP_ING[k][3]))), FRY = new Set(Object.keys(SP_ING).filter(k => SP_ING[k][3] === 'fry'));
export const SP_MENU = Object.fromEntries(Object.entries(SP_DISHES).map(([k, D]) => [k, { ...D, short: D.name }]));
// stars are earned (Jim t156u); tuned with AI runs in tests/tmp/sptune.mjs: a sharp pair reaches 3, a steady pair 2, a casual pair 1
// star goals from tests/tmp/sptune.mjs (Dec 5): 3 stars sits between a flawless bot pair and a sharp human pair (~0.6 s per
// action); 2 stars is a steady pair (~1 s per action); 1 star means the doors stayed open. Retune with the same script.
const SP_STARS = { lunch: [90, 190, 290], happy: [150, 340, 480], salad: [110, 220, 310], wraps: [150, 290, 430], deli: [140, 320, 470], grinder: [160, 360, 500], pizza: [120, 250, 340], grill: [180, 330, 480], greekital: [170, 240, 410], fish: [150, 330, 490], game: [180, 330, 490], double: [190, 410, 560], daily: [140, 280, 400], endless: [120, 450, 800], story: [120, 260, 390] };
const waveMenu = (S) => S.w ? [...new Set(S.w.flat())] : [];
export const SP_SHIFTS = SP_SHIFT_DEFS.map(S => ({ ...S, menu: waveMenu(S), stars: SP_STARS[S.id] }));
export const SP_STORY = { ...SP_STORY_DEF, menu: waveMenu(SP_STORY_DEF), stars: SP_STARS.story };
const SP_MODS = [['OVEN RUNS HOT', 'Everything bakes (and burns) faster.'], ['HALF-PRICE WINGS', 'Half of Waterbury wants wings.'], ['BACHELORETTE PARTY', 'Tickets arrive in pairs. Tips are huge.'], ['HEALTH INSPECTOR', 'Walkouts cost double. Do not set anything on fire.'], ['SLOW TUESDAY', 'Fewer tickets, longer patience.']];
const SP_FOLKS = ['TWO COPS ON BREAK', 'SGT. RUIZ (OFF DUTY)', 'AUSTIN ("AUSTIN STYLE")', 'ALEX (ALLERGIC TO NOTHING)', 'GUY WHO KNOWS THE OWNER', 'TABLE 6 (STILL WAITING)', 'LUPE (HERE TO JUDGE)', 'A MAN NAMED GRINDER', 'BACHELORETTE PARTY', 'DAVID FROM BROOKE TEAM', 'BIG SAL', 'YOUR MOM (KIDDING)', 'WATERBURY\'S #1 FAN', 'GUY IN A SAINTS JERSEY', 'THE "REGULAR"', OLD_LADY.full.toUpperCase(), 'TABLE OF 12, 1 CHECK'];
const SP_SERVE = ['"BADA-BING, BADA-BOOM."', '"Now THAT\'S a grinder."', '"Tell Gus I said hi."', '"Five stars. Six if you had napkins."', '"I\'ve been coming here 40 years. Still good."', '"This is the best day of my life."', '"Excellence! Teamwork!" (It\'s David.)', '"Same time tomorrow."'];
const SP_WALK = ['"I\'ll go to the other Spartaints." (There is no other.)', '"I\'m writing a Yelp review. In CAPS."', '"I\'ll just eat my napkin."', '"Tell Gus his kitchen is haunted."'];
function spDay() { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
export function spShift(id) { if (id === 'story') return SP_STORY; const S = SP_SHIFTS.find(s => s.id === id) || SP_SHIFTS[0]; if (!S.daily && !S.rotate) return S;
  // Daily Special: two real menu sections, picked by the date; The Saturday Double: three sections, a new mix every run
  const r = rng(spDay() + (S.daily ? 0 : 7919)); /* both phones derive the same mix */ const secs = SP_SECTIONS.filter(x => x.ids.length >= 3).slice(); const pick = []; while (pick.length < (S.daily ? 2 : 3)) { const q = secs.splice(Math.floor(r() * secs.length), 1)[0]; pick.push(q); }
  const w = [[], [], []]; pick.forEach((q, n) => { const ids = q.ids.slice(); ids.forEach((k, m) => w[Math.min(2, Math.floor(m / Math.ceil(ids.length / 3)))].push(k)); });
  const out = { ...S, w, menu: [...new Set(w.flat())], secs: pick.map(q => q.sub), ovens: w.flat().some(k => SP_MENU[k].kind === 'pizza') ? 1 : 0 };
  if (S.daily) { const mod = Math.floor(r() * SP_MODS.length); Object.assign(out, { mod, modName: SP_MODS[mod][0], modText: SP_MODS[mod][1] }); } return out; }
export function spStations(SH) { const ds = (SH.menu || []).map(k => SP_MENU[k]).filter(Boolean); const parts = ds.flatMap(D => D.kind === 'pizza' ? D.top : D.parts); const out = []; if (ds.some(D => D.kind === 'pizza')) out.push(SH.ovens > 1 ? 'TWO OVENS' : 'OVEN'); if (parts.some(x => STOVE.has(x))) out.push('STOVES'); if (parts.some(x => FRY.has(x))) out.push(ds.filter(D => D.kind === 'plate' && D.parts.some(x => FRY.has(x))).length > 6 ? 'TWO FRYERS' : 'FRYER'); if (parts.some(x => CHOP.has(x))) out.push('CHOPPING'); return out; }
export function spUnlocked(prog, id) { const st = (prog.spart && prog.spart.stars) || {}; const i = SP_SHIFTS.findIndex(s => s.id === id); if (i <= 0) return true; if (id === 'daily' || id === 'endless') return (st.happy || 0) >= 1; return (st[SP_SHIFTS[i - 1].id] || 0) >= 1; }
const keyOf = it => { if (!it) return ''; if (it.startsWith('PZ:')) return 'PZ:' + it.slice(3).split('+').filter(Boolean).sort().join('+'); if (it.startsWith('plate:')) return 'PL:' + it.slice(6).split('+').filter(Boolean).sort().join('+'); return it; };
const recKey = r => r.kind === 'pizza' ? 'PZ:' + r.top.slice().sort().join('+') : r.kind === 'plate' ? 'PL:' + r.parts.slice().sort().join('+') : 'beer';
class Spartaints extends Duo {
  init() { const d = this.app.desc; this.SH = spShift(d && d.s === 'spart' ? d.shift : 'story'); if (this.SH.endless) { const m = Object.keys(SP_MENU).filter(k => SP_SHIFTS.some(x => x.w && !x.rotate && spUnlocked(this.app.progress, x.id) && x.menu.includes(k))); this.SH = { ...this.SH, menu: m.length ? m : SP_SHIFTS[0].menu }; } const SH = this.SH; this.rnd = rng(hashStr('spartaints-' + SH.id + (SH.daily ? spDay() : ''))); this.dur = SH.dur; this.score = 0; this.served = 0; this.expired = 0; this.wrong = 0; this.streak = 0; this.best = 0; this.tix = []; this.nextTix = 2; this.tixId = 0; this.yell = null; this.botBoth = false; this.fires = 0;
    this.hot = SH.mod === 0 ? 0.75 : 1; const need = new Set(); for (const k of SH.menu) { const D = SP_MENU[k]; if (!D) continue; dishNeeds(D).forEach(x => need.add(x)); if (D.pan) need.add('pepperoni'); }
    const plates = SH.menu.filter(k => SP_MENU[k] && SP_MENU[k].kind === 'plate'), fried = plates.filter(k => SP_MENU[k].parts.some(x => FRY.has(x))).length;
    this.has = { oven: SH.menu.some(k => SP_MENU[k] && SP_MENU[k].kind === 'pizza'), stove: [...need].some(x => STOVE.has(x) && plates.some(k => SP_MENU[k].parts.includes(x))), fry: [...need].some(x => FRY.has(x)), fry2: fried > 6, tap: false, plates: plates.length > 0 };
    // Jim t158u: the menu walks through whole sections, so the pantry can't hold everything at once. Twelve crate slots get
    // restocked as tickets come in (a crate only changes when no open ticket needs it). They start with the doors-open dishes.
    const nSlots = Math.min(12, need.size), w0 = (SH.w && SH.w[0]) || SH.menu, start = []; for (const k of w0) for (const x of dishNeeds(SP_MENU[k])) if (!start.includes(x)) start.push(x); for (const x of need) if (!start.includes(x)) start.push(x);
    const VW = this.VW, VH = this.VH, cx = Math.round(VW / 2), y0 = 52, H = VH - y0 - 12; const st = (k, type, x, y, side, extra = {}) => ({ k, type, x: Math.round(x), y: Math.round(y), side, item: null, ...extra });
    const crates = start.slice(0, nSlots), rows = Math.ceil(crates.length / 3); this.S = crates.map((k, i) => st(k, 'crate', Math.max((this.safe ? this.safe.l : 0) + 16, cx - 182) + (i % 3) * 33, y0 + 6 + Math.floor(i / 3) * Math.min(26, (H - 14) / Math.max(1, rows - 1)), 0, { newT: 0 }));
    this.S.push(st('board1', 'board', cx - 52, y0 + H * 0.22, 0, { prog: 0 }), st('board2', 'board', cx - 52, y0 + H * 0.78, 0, { prog: 0 }), st('trash0', 'trash', cx - 98, y0 + H - 2, 0));
    this.S.push(st('c1', 'counter', cx, y0 + H * 0.06, 2), st('c2', 'counter', cx, y0 + H * 0.36, 2), st('c3', 'counter', cx, y0 + H * 0.66, 2), st('c4', 'counter', cx, y0 + H * 0.96, 2));
    const cook = (k, type, x, y) => st(k, type, x, y, 1, { pan: [], t: 0, fire: false });
    if (this.has.oven) this.S.push(cook('oven', 'oven', cx + 48, y0 + 8)); if (this.has.oven && SH.ovens > 1) this.S.push(cook('oven2', 'oven', cx + 94, y0 + H - 14)); if (this.has.stove) { this.S.push(cook('stove1', 'stove', cx + 92, y0 + 8), cook('stove2', 'stove', cx + 124, y0 + 8)); } if (this.has.fry) this.S.push(cook('fryer', 'fryer', cx + 92, y0 + H * 0.55)); if (this.has.fry2) this.S.push(cook('fryer2', 'fryer', cx + 124, y0 + H * 0.55));
    if (this.has.tap) this.S.push(st('tap', 'tap', cx + 124, y0 + H * 0.55, 1, { pour: 0, by: -1 })); if (this.has.plates) this.S.push(st('plates', 'plates', cx + 48, y0 + H - 2, 1), st('shelf', 'shelf', cx + 48, y0 + H * 0.52, 1));
    const rx = Math.min(cx + 172, VW - (this.safe ? this.safe.r : 0) - 14); this.S.push(st('window', 'window', rx, y0 + H * 0.45, 1), st('ext', 'ext', Math.min(cx + 140, rx - 30), y0 + H - 2, 1, { here: true }), st('trash1', 'trash', rx, y0 + 4, 1));
    this.C = [{ x: cx - 80, y: y0 + H * 0.5, held: null, go: -1 }, { x: cx + 70, y: y0 + H * 0.5, held: null, go: -1 }]; }
  rec(t) { const D = SP_MENU[t.r]; return t.top ? { ...D, top: t.top } : D; }
  get me() { return this.online ? (Net.isHost ? 0 : 1) : (this.app.spartRole || 0); }
  reach(i, s) { return s.side === 2 || s.side === i; }
  stAt(i, x, y) { let best = -1, bd = 26; this.S.forEach((s, j) => { if (!this.reach(i, s)) return; const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = j; } }); return best; }
  local(inp) { const ev = []; for (const p of inp.presses) { const j = this.stAt(this.me, p.x, p.y); if (j >= 0) { ev.push('g' + j); Audio.sfx('select', 1.2); this.tapFx = { x: this.S[j].x, y: this.S[j].y, t: 0.25 }; } } return { n: inp.n, ev }; }
  ai(dt) { return this.aiFor(this.them, dt); }
  aiFor(i, dt) { const k = 'aiT' + i; this[k] = (this[k] || 0) + dt; if (this[k] < 0.3) return { ev: [] }; const C = this.C[i]; if (C.go >= 0 && !C.arr) return { ev: [] }; this[k] = 0; const j = this.plan(i); return { ev: j >= 0 ? ['g' + j] : [] }; }
  idx(n) { return this.S.findIndex(s => s.k === n); } all(type) { return this.S.map((s, j) => j).filter(j => this.S[j].type === type); }
  // ---- practice partner brain (also drives both chefs in tests)
  pipeline() { const have = [], pz = []; const add = it => { if (!it) return; if (it.startsWith('pz:') || it.startsWith('PZ:')) pz.push(it.slice(3).split('+').filter(Boolean)); else if (it.startsWith('plate:')) have.push(...it.slice(6).split('+').filter(Boolean)); else if (!['ext', 'burnt', 'foam'].includes(it)) have.push(it.replace('*', '')); }; this.C.forEach(c => add(c.held)); this.S.forEach(s => { add(s.item); if (s.pan) s.pan.forEach(add); }); return { have, pz }; }
  wants() { const { have, pz } = this.pipeline(); const out = { parts: [], pizzas: [] }; const H = have.slice(), P = pz.slice().sort((a, b) => b.length - a.length); /* most-built pies claim their ticket first */ for (const t of this.tix) { const R = this.rec(t); if (R.kind === 'pizza') { const q = P.findIndex(p => p.every(x => R.top.includes(x))); if (q >= 0) P.splice(q, 1); else out.pizzas.push(R.top); } else if (R.kind === 'plate') for (const x of R.parts) { const q = H.indexOf(x); if (q >= 0) H.splice(q, 1); else out.parts.push(x); } } return out; }
  plan(i) { const C = this.C[i], h = C.held, S = this.S; const slots = this.all('counter'), free = slots.find(j => !S[j].item);
    if (i === 0) { const boards = this.all('board'); const W = this.wants();
      const pzBoard = boards.find(j => S[j].item && S[j].item.startsWith('pz:')); const pzTop = pzBoard !== undefined ? S[pzBoard].item.slice(3).split('+').filter(Boolean) : null; let target = null; if (pzTop) { const { pz } = this.pipeline(); const oth = pz.slice(), me = oth.findIndex(p => p.join('+') === pzTop.join('+')); if (me >= 0) oth.splice(me, 1); oth.sort((a, b) => b.length - a.length); const open = this.tix.map(t => this.rec(t)).filter(R => R.kind === 'pizza'); for (const p of oth) { const q = open.findIndex(R => p.every(x => R.top.includes(x))); if (q >= 0) open.splice(q, 1); } target = open.find(R => pzTop.every(x => R.top.includes(x))) || null; } const missing = target ? target.top.filter(x => !pzTop.includes(x)) : [];
      if (h) { const base = h.replace('*', ''); if (h.startsWith('pz:')) { const tp = h.slice(3).split('+').filter(Boolean); return this.tix.some(t => this.rec(t).kind === 'pizza' && tp.every(x => this.rec(t).top.includes(x))) ? (free ?? -1) : this.idx('trash0'); } if ((CHOP.has(h) || h === 'dough')) { const b = boards.find(j => !S[j].item); return b ?? this.idx('trash0'); } if (pzBoard !== undefined && missing.includes(base) && (!CHOP.has(base) || h.endsWith('*'))) return pzBoard; const wanted = this.tix.some(t => { const R = this.rec(t); return (R.kind === 'pizza' ? R.top : R.parts || []).includes(base); }); return wanted ? (free ?? -1) : this.idx('trash0'); }
      const raw = boards.find(j => S[j].item && (CHOP.has(S[j].item) || S[j].item === 'dough')); if (raw !== undefined) return raw;
      if (pzBoard !== undefined && !target && pzTop.length) return pzBoard;
      if (pzBoard !== undefined && target && !missing.length && free !== undefined) return pzBoard;
      const chopped = boards.find(j => S[j].item && S[j].item.endsWith('*')); if (chopped !== undefined && (free !== undefined || (pzBoard !== undefined && missing.includes(S[chopped].item.slice(0, -1))))) return chopped;
      if (pzBoard !== undefined && missing.length) { const cs = slots.find(j => { const it = S[j].item; return it && !it.startsWith('pz') && !it.startsWith('plate') && missing.includes(it.replace('*', '')) && (!CHOP.has(it.replace('*', '')) || it.endsWith('*')); }); if (cs !== undefined) return cs; const m = missing[0]; return this.idx(m); }
      if (W.pizzas.length && boards.some(j => !S[j].item) && pzBoard === undefined) return this.idx('dough');
      const nFree = slots.filter(j => !S[j].item).length; if (W.parts.length && nFree >= (W.pizzas.length ? 2 : 1)) { const m = W.parts.find(x => this.idx(x) >= 0); if (m) return this.idx(m); }
      if (nFree <= 2) { const junk = slots.find(j => { const it = S[j].item; if (!it || it.startsWith('pz') || it.startsWith('plate') || it === 'ext') return false; const b = it.replace('*', ''); return !this.tix.some(t => { const R = this.rec(t); return (R.kind === 'pizza' ? R.top : R.parts || []).includes(b); }); }); if (junk !== undefined) return junk; } return -1; }
    const ovens = this.all('oven'), stoves = this.all('stove'), fry = this.all('fryer'), cooks = [...ovens, ...stoves, ...fry];
    const fire = cooks.find(j => S[j].fire); if (fire !== undefined) return h === 'ext' ? fire : h ? this.idx('trash1') : this.idx('ext');
    if (h === 'ext') return this.idx('ext'); if (h === 'burnt' || h === 'foam') return this.idx('trash1');
    const matches = it => this.tix.some(t => recKey(this.rec(t)) === keyOf(it));
    if (h && (h.startsWith('PZ:') || h === 'beer')) return matches(h) ? this.idx('window') : this.idx('trash1');
    const done = j => S[j].pan.length && S[j].t >= this.cookT(S[j]) && S[j].t < this.burnT(S[j]);
    const sh = this.idx('shelf'), shelf = sh >= 0 ? S[sh].item : null; const plateTgt = it => { const items = it.slice(6).split('+').filter(Boolean); return this.tix.map(t => this.rec(t)).find(R => R.kind === 'plate' && items.every(x => R.parts.includes(x))); };
    const usable = it => { if (!it) return null; const b = it.replace('*', ''); if (STOVE.has(b) || FRY.has(b) || it.startsWith('pz') || (CHOP.has(b) && !it.endsWith('*'))) return null; return b; };
    if (h && h.startsWith('plate:')) { if (h.length > 6 && matches(h)) return this.idx('window'); const tgt = plateTgt(h); if (!tgt) return this.idx('trash1'); const items = h.slice(6).split('+').filter(Boolean), miss = tgt.parts.filter(x => !items.includes(x));
      const cs = [...stoves, ...fry].find(j => done(j) && miss.includes(S[j].pan[0].replace('*', ''))); if (cs !== undefined) return cs; const sl = slots.find(j => miss.includes(usable(S[j].item))); if (sl !== undefined) return sl; return sh >= 0 && !shelf ? sh : -1; }
    if (h && shelf && usable(h) && plateTgt(shelf) && plateTgt(shelf).parts.includes(usable(h)) && !shelf.slice(6).split('+').includes(usable(h))) return sh;
    if (h && h.startsWith('pz:')) { const o = ovens.find(j => !S[j].pan.length && !S[j].fire); return o ?? -1; }
    if (h) { const b = h.replace('*', ''); if (STOVE.has(b)) { const s = stoves.find(j => !S[j].pan.length && !S[j].fire); return s ?? -1; } if (FRY.has(b)) { const f = fry.find(j => !S[j].pan.length && !S[j].fire); return f ?? -1; } return free ?? -1; }
    const burnt = cooks.find(j => S[j].pan.length && S[j].t >= this.burnT(S[j]) && !S[j].fire); if (burnt !== undefined) return burnt;
    const op = ovens.find(j => done(j)); if (op !== undefined) return op;
    const tp = this.idx('tap'); if (tp >= 0) { const T = S[tp]; if (T.by === i && T.pour > 0) return T.pour >= 0.78 ? tp : (C.go === tp ? -1 : tp); if (this.tix.some(t => t.r === 'beer') && !this.C.some(c => c.held === 'beer') && T.by < 0) return tp; }
    if (shelf && shelf.length > 6 && matches(shelf)) return sh;
    if (shelf) { const tgt = plateTgt(shelf); if (!tgt) return sh; const miss = tgt.parts.filter(x => !shelf.slice(6).split('+').includes(x)); if ([...stoves, ...fry].some(j => done(j) && miss.includes(S[j].pan[0].replace('*', '')))) return sh; const sl = slots.find(j => miss.includes(usable(S[j].item))); if (sl !== undefined) return sl; }
    else if (this.idx('plates') >= 0 && ([...stoves, ...fry].some(j => done(j)) || this.tix.some(t => { const R = this.rec(t); return R.kind === 'plate' && R.parts.some(x => slots.some(j => usable(S[j].item) === x)); }))) return this.idx('plates');
    const pzs = slots.find(j => S[j].item && S[j].item.startsWith('pz:')); if (pzs !== undefined && ovens.some(j => !S[j].pan.length && !S[j].fire)) return pzs;
    const raw = slots.find(j => { const it = S[j].item; if (!it) return false; const b = it.replace('*', ''); if (STOVE.has(b) && (!CHOP.has(b) || it.endsWith('*'))) return stoves.some(q => !S[q].pan.length && !S[q].fire); if (FRY.has(b)) return fry.some(q => !S[q].pan.length && !S[q].fire); return false; }); if (raw !== undefined) return raw;
    return -1; }
  cookT(s) { return (s.type === 'oven' ? 7 : s.type === 'fryer' ? 5 : 6) * this.hot; } burnT(s) { return this.cookT(s) + 6 * this.hot; } fireT(s) { return this.burnT(s) + 4; }
  tgt(i, j) { const s = this.S[j]; return [s.x + (s.side === 2 ? (i ? 13 : -13) : s.type === 'crate' ? (i ? -6 : 14) : 0), s.y + (s.type === 'crate' || s.type === 'window' || s.side === 2 ? 0 : 12)]; }
  interact(i, j) { const C = this.C[i], s = this.S[j], h = C.held; const say = t => { if (i === this.me || this.botBoth) this.tip = { s: t, t: 1.3 }; }; const base = h ? h.replace('*', '') : null;
    if (s.type === 'crate') { if (!h) { C.held = s.k; Audio.sfx('select'); } else say('Hands full! Put it down first.'); return; }
    if (s.type === 'board') { if (s.item && s.item.startsWith('pz:') && h && SP_ITEMS[base] && base !== 'dough' && base !== 'bread' && (!CHOP.has(base) || h.endsWith('*'))) { const tops = s.item.slice(3).split('+').filter(Boolean); if (tops.length >= 7) { say('That pizza is FULL.'); return; } if (tops.includes(base)) { say('Already has ' + SP_ITEMS[base][0] + '.'); return; } s.item += (tops.length ? '+' : '') + base; C.held = null; Audio.sfx('heart', 1.2); return; }
      if (h && !s.item && (CHOP.has(h) || h === 'dough')) { s.item = h; s.prog = 0; C.held = null; Audio.sfx('crate'); return; }
      if (!h && s.item && (CHOP.has(s.item) || s.item === 'dough')) { s.prog += s.item === 'dough' ? 0.26 : 0.34; Audio.sfx('chop'); this.parts.push({ x: s.x, y: s.y - 4, vx: (Math.random() - 0.5) * 60, vy: -40, g: 160, life: 0.4, c: SP_ITEMS[s.item][1] }); if (s.prog >= 1) { s.item = s.item === 'dough' ? 'pz:' : s.item + '*'; Audio.sfx('confirm'); } return; }
      if (!h && s.item) { C.held = s.item; s.item = null; Audio.sfx('select'); return; }
      if (h && !s.item) { s.item = h; C.held = null; return; }
      say(CHOP.has(base) && !h.endsWith('*') ? 'Chop it on an empty board first.' : 'Board is busy.'); return; }
    if (s.type === 'counter') { if (h && !s.item) { s.item = h; C.held = null; Audio.sfx('crate'); } else if (!h && s.item) { C.held = s.item; s.item = null; Audio.sfx('select'); } else if (h && h.startsWith('plate:') && s.item && !s.item.startsWith('plate:') && !s.item.startsWith('pz') && !STOVE.has(s.item.replace('*', '')) && !FRY.has(s.item)) { C.held = h + (h.length > 6 ? '+' : '') + s.item.replace('*', ''); s.item = null; Audio.sfx('heart'); } else say('Counter spot taken.'); return; }
    if (['oven', 'stove', 'fryer'].includes(s.type)) { const ok = s.type === 'oven' ? h && h.startsWith('pz:') && h.length > 3 : s.type === 'stove' ? base && STOVE.has(base) && (!CHOP.has(base) || h.endsWith('*')) : base && FRY.has(base);
      if (s.fire) { if (h === 'ext') { s.fire = false; s.pan = []; s.t = 0; Audio.sfx('splash'); this.yell = { s: 'FIRE OUT. GUS IS CRYING.', t: 1.6 }; } else say('FIRE! Grab the extinguisher!'); return; }
      if (!s.pan.length && ok) { s.pan = [h]; s.t = 0; C.held = null; Audio.sfx(s.type === 'oven' ? 'crate' : 'sizzle'); return; }
      if (s.pan.length && s.t >= this.burnT(s) && (!h)) { C.held = 'burnt'; s.pan = []; s.t = 0; return; }
      if (s.pan.length && s.t >= this.cookT(s)) { if (s.type === 'oven' && !h) { C.held = 'PZ:' + s.pan[0].slice(3); s.pan = []; s.t = 0; Audio.sfx('confirm'); return; } if (s.type !== 'oven' && h && h.startsWith('plate:')) { C.held = h + (h.length > 6 ? '+' : '') + s.pan[0].replace('*', ''); s.pan = []; s.t = 0; Audio.sfx('heart'); return; } say(s.type === 'oven' ? 'Empty hands to pull the pizza.' : 'Grab a plate first!'); return; }
      if (s.pan.length) { say('Not done yet!'); return; } say(s.type === 'oven' ? 'Ovens take topped pizzas.' : s.type === 'fryer' ? 'Fryer: the breaded and fried stuff.' : 'Stove: meats, pasta, soup, eggs.'); return; }
    if (s.type === 'tap') { if (h) { say('Empty hands to pour.'); return; } if (s.by < 0) { s.by = i; s.pour = 0.01; Audio.sfx('sizzle', 0.6); return; } if (s.by === i) { if (s.pour >= 0.7 && s.pour <= 1) { C.held = 'beer'; s.by = -1; s.pour = 0; Audio.sfx('confirm'); this.yell = s.pour > 0.92 ? null : this.yell; } else say('Keep pouring... stop in the gold!'); } return; }
    if (s.type === 'shelf') { if (h && h.startsWith('plate:') && !s.item) { s.item = h; C.held = null; Audio.sfx('crate'); return; } if (!h && s.item) { C.held = s.item; s.item = null; Audio.sfx('select'); return; }
      if (h && s.item && SP_ITEMS[base] && !STOVE.has(base) && !FRY.has(base) && base !== 'dough' && (!CHOP.has(base) || h.endsWith('*'))) { const parts = s.item.slice(6).split('+').filter(Boolean); if (parts.includes(base)) { say('Already on the plate.'); return; } s.item += (parts.length ? '+' : '') + base; C.held = null; Audio.sfx('heart'); return; }
      say(s.item ? (STOVE.has(base) || FRY.has(base) ? 'Cook it first!' : 'Plate is full here.') : 'Park a plate here to build on.'); return; }
    if (s.type === 'plates') { if (!h) { C.held = 'plate:'; Audio.sfx('select'); } else say('Hands full.'); return; }
    if (s.type === 'trash') { if (h && h !== 'ext') { C.held = null; Audio.sfx('whiff'); } return; }
    if (s.type === 'ext') { if (!h && s.here) { C.held = 'ext'; s.here = false; } else if (h === 'ext') { C.held = null; s.here = true; } return; }
    if (s.type === 'window') { if (!h || h === 'plate:' || h === 'ext') { say('Bring a finished order here.'); return; } const k = keyOf(h); const ti = this.tix.findIndex(t => recKey(this.rec(t)) === k);
      if (ti >= 0) { const t = this.tix[ti], R = this.rec(t); this.streak++; this.best = Math.max(this.best, this.streak); const tip = Math.round(t.life / t.max * 8) + Math.min(10, (this.streak - 1) * 2) + (this.SH.mod === 2 ? 4 : 0); this.score += R.$ + tip; this.served++; this.tix.splice(ti, 1); Audio.sfx('clear'); this.yell = { s: R.short + ' UP! +$' + (R.$ + tip) + (this.streak > 2 ? '  STREAK x' + this.streak : ''), t: 1.4, q: SP_SERVE[Math.floor(this.rnd() * SP_SERVE.length)] }; this.confetti(s.x, s.y, 10); }
      else { this.wrong++; this.streak = 0; this.score = Math.max(0, this.score - 5); Audio.sfx('error'); this.yell = { s: 'NOBODY ORDERED THAT.', t: 1.4, q: '"Is this... a mozzarella stick on a grinder?"' }; } C.held = null; } }
  spawn() { const SH = this.SH; const pool = SH.menu; let r = pool[Math.floor(this.rnd() * pool.length)]; if (SH.mod === 1 && pool.includes('wings') && this.rnd() < 0.5) r = 'wings'; const life = SH.life * (SH.mod === 4 ? 1.25 : 1) * (SH.endless ? Math.max(0.6, 1 - this.pt / 600) : 1); this.tix.push({ id: this.tixId++, r, life, max: life, who: SP_FOLKS[Math.floor(this.rnd() * SP_FOLKS.length)] }); Audio.sfx('bell'); }
  sim(dt, ins) { const SH = this.SH;
    for (const i of [0, 1]) { const C = this.C[i]; const evs = (ins[i] && ins[i].ev || []).slice(); if (this.botBoth && i === this.me) evs.push(...this.aiFor(i, dt).ev);
      for (const e of evs) if (e[0] === 'g') { const j = +e.slice(1); if (!this.S[j] || !this.reach(i, this.S[j])) continue; const [tx, ty] = this.tgt(i, j); if (C.go === j && Math.hypot(C.x - tx, C.y - ty) < 4) { if (C.arr) this.interact(i, j); } else { C.go = j; C.arr = false; } }
      if (C.go >= 0) { const [tx, ty] = this.tgt(i, C.go); const dx = tx - C.x, dy = ty - C.y, d = Math.hypot(dx, dy); if (d > 1.5) { const sp = 140 * dt; C.x += dx / d * Math.min(sp, d); C.y += dy / d * Math.min(sp, d); C.walk = true; } else { C.walk = false; if (!C.arr) { C.arr = true; this.interact(i, C.go); } } } }
    for (const s of this.S) { if (s.pan && s.pan.length && !s.fire) { const was = s.t; s.t += dt; if (was < this.cookT(s) && s.t >= this.cookT(s)) Audio.sfx('twinkle'); if (s.t >= this.fireT(s)) { s.fire = true; this.fires++; this.shakeT = 0.4; Audio.sfx('fire'); this.yell = { s: 'THIS! IS! SPARTAINTS! (FIRE!!)', t: 2 }; if (SH.mod === 3) this.score = Math.max(0, this.score - 20); } }
      if (s.type === 'tap' && s.by >= 0) { s.pour += dt * 0.42; if (s.pour > 1.05) { this.C[s.by].held = this.C[s.by].held || 'foam'; s.by = -1; s.pour = 0; this.yell = { s: 'FOAM PARTY.', t: 1.2, q: '"Is that a beer or a cloud?"' }; Audio.sfx('splash'); } } }
    this.nextTix -= dt; const maxT = SH.endless ? 5 : 4;
    if (this.nextTix <= 0 && this.tix.length < maxT && this.pt < this.dur - 12) { this.spawn(); if (SH.mod === 2 && this.tix.length < maxT) this.spawn(); const g = SH.gap * (SH.mod === 4 ? 1.3 : 1) * (SH.endless ? Math.max(0.45, 1 - this.pt / 300) : Math.max(0.7, 1 - this.pt / this.dur * 0.3)); this.nextTix = g * (0.75 + this.rnd() * 0.5); if (this.tix.length === 1 && this.pt < 3) this.nextTix = 4; }
    for (const t of this.tix) t.life -= dt; const ex = this.tix.filter(t => t.life <= 0); if (ex.length) { this.expired += ex.length; this.streak = 0; this.score = Math.max(0, this.score - 10 * ex.length * (SH.mod === 3 ? 2 : 1)); this.yell = { s: ex[0].who + ' LEFT.', t: 1.8, q: SP_WALK[Math.floor(this.rnd() * SP_WALK.length)] }; Audio.sfx('error'); } this.tix = this.tix.filter(t => t.life > 0);
    if (this.pt >= this.dur || (SH.endless && this.expired >= 3)) { const stars = this.score >= SH.stars[2] ? 3 : this.score >= SH.stars[1] ? 2 : this.score >= SH.stars[0] ? 1 : 0; this.stars = stars; const SPp = this.app.progress.spart || { best: {}, stars: {} }, pb = (SPp.best || {})[SH.id] || 0, idx = SP_SHIFTS.findIndex(x => x.id === SH.id), nxt = idx >= 0 && idx < 5 ? SP_SHIFTS[idx + 1] : null, wasLocked = nxt && !spUnlocked(this.app.progress, nxt.id), opens = stars >= 1 && wasLocked ? '  NOW OPEN: ' + nxt.name.toUpperCase() + (SH.id === 'happy' ? ', DAILY SPECIAL & ENDLESS RUSH' : '') + '!' : ''; this.finish({ title: (stars ? stars + (stars > 1 ? ' STARS' : ' STAR') : 'NO STARS') + '  -  $' + this.score + (SH.id !== 'story' && this.score > pb && pb > 0 ? '  NEW BEST!' : ''), opens, text: SH.name + ': ' + this.served + ' orders up, ' + this.expired + ' walkouts, best streak ' + this.best + (this.fires ? ', ' + this.fires + ' fire' + (this.fires > 1 ? 's' : '') : '') + '. Gus: "' + ['You are both fired. You are also hired. Come back Tuesday."', 'Food was technically food. I\'ll allow it."', 'Good shift! Take a Bada-Bing home."', 'BEST NIGHT IN SPARTAINTS HISTORY. I am crying into the marinara."'][stars] + opens, stars, score: this.score, shift: SH.id }); }
  }
  after(dt) { for (const k of ['yell', 'tip', 'tapFx']) if (this[k]) { this[k].t -= dt; if (this[k].t <= 0) this[k] = null; } if (!this.host) for (const s of this.S) { if (s.pan && s.pan.length && !s.fire) s.t += dt; if (s.type === 'tap' && s.by >= 0) s.pour += dt * 0.42; } }
  pack() { const cx = this.VW / 2, Hh = this.VH - 64; return [this.C.map(c => [Math.round(c.x - cx), +((c.y - 52) / Hh).toFixed(3), c.held || 0, c.go, c.walk ? 1 : 0]), this.S.map(s => s.pan ? [s.pan.join('|'), +s.t.toFixed(1), s.fire ? 1 : 0] : s.type === 'board' ? [s.item || 0, +s.prog.toFixed(2)] : s.type === 'ext' ? [s.here ? 1 : 0] : s.type === 'tap' ? [s.by, +s.pour.toFixed(2)] : s.type === 'crate' ? [s.k] : [s.item || 0]), this.tix.map(t => [t.id, t.r, Math.round(t.life), Math.round(t.max), t.who, t.top ? t.top.join('+') : 0]), this.score, this.served, this.expired, this.wrong, this.streak, this.yell ? [this.yell.s, this.yell.q || ''] : 0]; }
  unpack(d) { if (!d.length) return; const cx = this.VW / 2, Hh = this.VH - 64; d[0].forEach((a, i) => { const C = this.C[i]; C.x = a[0] + cx; C.y = 52 + a[1] * Hh; C.held = a[2] || null; C.go = a[3]; C.walk = !!a[4]; if (C.go >= 0 && this.S[C.go]) { const [tx, ty] = this.tgt(i, C.go); C.arr = !C.walk && Math.hypot(C.x - tx, C.y - ty) < 6; } }); d[1].forEach((a, j) => { const s = this.S[j]; if (!s) return; if (s.pan) { const wasFire = s.fire; s.pan = a[0] ? a[0].split('|') : []; if (Math.abs(s.t - a[1]) > 0.5) s.t = a[1]; s.fire = !!a[2]; if (!wasFire && s.fire) { Audio.sfx('fire'); this.shakeT = 0.4; } } else if (s.type === 'board') { if (s.item && a[0] && a[1] > s.prog) Audio.sfx('chop'); s.item = a[0] || null; s.prog = a[1]; } else if (s.type === 'ext') s.here = !!a[0]; else if (s.type === 'tap') { s.by = a[0]; if (Math.abs(s.pour - a[1]) > 0.08) s.pour = a[1]; } else if (s.type === 'crate') { if (a[0] && s.k !== a[0]) { s.k = a[0]; s.newT = 1.2; } } else s.item = a[0] || null; });
    const prevN = this.tix.length; this.tix = d[2].map(([id, r, life, max, who, top]) => top ? ({ id, r, life, max, who, top: top.split('+') }) : ({ id, r, life, max, who })); if (this.tix.length > prevN) Audio.sfx('bell'); if (d[3] > this.score) Audio.sfx('clear'); this.score = d[3]; this.served = d[4]; this.expired = d[5]; this.wrong = d[6]; this.streak = d[7]; if (d[8] && (!this.yell || this.yell.s !== d[8][0])) this.yell = { s: d[8][0], q: d[8][1], t: 1.8 }; }
  drawItem(g, it, x, y) { if (!it) return; x = Math.round(x); y = Math.round(y); const R2 = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
    if (it === 'ext') { R2(INK, -3, -7, 7, 10); R2('#e84a4a', -2, -6, 5, 8); R2('#2a2a3a', -1, -9, 4, 2); return; }
    if (it === 'burnt' || it === 'foam') { disc(g, x, y, 4, it === 'foam' ? '#ffffff' : '#2a2228'); if (it === 'foam') { disc(g, x - 3, y - 2, 3, '#f0f0f8'); disc(g, x + 3, y - 1, 3, '#f8f8ff'); } else { g.globalAlpha = 0.5; R2('#8a8890', -1, -8 - Math.floor(this.t * 6) % 4, 2, 2); g.globalAlpha = 1; } return; }
    if (it === 'beer') { R2(INK, -4, -6, 8, 11); R2('#e8b040', -3, -3, 6, 7); R2('#ffffff', -3, -5, 6, 2); R2(INK, 4, -3, 2, 1); R2(INK, 5, -3, 1, 4); R2(INK, 4, 0, 2, 1); return; }
    if (it.startsWith('pz:') || it.startsWith('PZ:')) { const baked = it[0] === 'P'; disc(g, x, y, 7, INK); disc(g, x, y, 6, baked ? '#c8904a' : '#f0dcb0'); disc(g, x, y, 5, baked ? '#c8402a' : '#e85a3a'); const tops = it.slice(3).split('+').filter(Boolean); if (tops.includes('cheese') || baked) disc(g, x, y, 4, baked ? '#ffe090' : '#fff0a8'); tops.forEach((n, k) => { if (n === 'cheese') return; const c = SP_ITEMS[n] ? SP_ITEMS[n][1] : '#888'; for (const [a, b] of [[-3, -2], [2, -3], [0, 1], [-2, 3], [3, 2]].slice(k, k + 3)) R2(c, a, b, 2, 2); }); return; }
    if (it.startsWith('plate:')) { disc(g, x, y, 6, INK); disc(g, x, y, 5, '#fff6e0'); const parts = it.slice(6).split('+').filter(Boolean); if (parts.includes('bread')) { R2(INK, -5, -2, 11, 5); R2('#d8a060', -4, -1, 9, 3); } parts.filter(n => n !== 'bread').forEach((n, k) => { R2(SP_ITEMS[n] ? SP_ITEMS[n][1] : '#888', -3 + k * 3, -2 + (k % 2), 3, 3); }); return; }
    const chopped = it.endsWith('*'), n = it.replace('*', ''), I = SP_ITEMS[n]; if (!I) return; const c = I[1];
    if (chopped) { for (const [a, b] of [[-3, -1], [0, -2], [2, 0], [-1, 1]]) { R2(INK, a - 1, b - 1, 4, 4); R2(c, a, b, 2, 2); } return; }
    // one readable pixel icon per ingredient family (shape from spart_menu.js), in the ingredient's own colours
    const shp = SP_ING[n] ? SP_ING[n][4] : 'ball', c2 = (SP_ING[n] && SP_ING[n][5]) || '#ffffff', O = (a, b, w, h) => { R2(INK, a - 1, b - 1, w + 2, h + 2); R2(c, a, b, w, h); };
    switch (shp) {
      case 'dough': disc(g, x, y, 5, INK); disc(g, x, y, 4, c); R2('#ffffff', -2, -2, 1, 1); return;
      case 'cheese': O(-4, -2, 8, 5); R2(c2, -2, 0, 1, 1); R2(c2, 1, -1, 1, 1); R2(c2, 2, 1, 1, 1); return;
      case 'bread': O(-5, -2, 10, 4); R2('#f8e0b0', -4, -2, 8, 1); R2('#a87040', -5, 1, 10, 1); return;
      case 'roll': O(-6, -2, 12, 4); R2('#f0c890', -4, -2, 8, 1); R2('#a8703a', -3, -1, 1, 1); R2('#a8703a', 1, -1, 1, 1); return;
      case 'wrap': O(-5, -3, 10, 6); R2(c2 === '#ffffff' ? '#d8b878' : c2, -5, 1, 10, 1); R2('#ffffff', -3, -2, 3, 1); return;
      case 'slab': O(-4, -2, 8, 5); R2('#ffffff', -3, -2, 2, 1); R2(c2 === '#ffffff' ? INK : c2, 1, 1, 2, 1); return;
      case 'strip': for (const b of [-2, 1]) { O(-5, b, 10, 2); } R2(c2, -3, -2, 2, 1); R2(c2, 1, 1, 2, 1); return;
      case 'steak': O(-5, -3, 9, 6); R2('#ffffff', 2, -2, 2, 2); R2('#4a1a12', -4, 0, 5, 1); return;
      case 'patty': disc(g, x, y, 5, INK); disc(g, x, y, 4, c); R2('#3a1a0e', -2, -1, 1, 1); R2('#3a1a0e', 1, 1, 1, 1); return;
      case 'link': O(-5, -1, 10, 3); R2('#ffffff', -3, -1, 2, 1); return;
      case 'ball': disc(g, x, y, 4, INK); disc(g, x, y, 3, c); R2('#ffffff', -2, -2, 1, 1); return;
      case 'pepperoni': disc(g, x, y, 4, INK); disc(g, x, y, 3, c); R2('#701818', -1, -1, 1, 1); R2('#701818', 1, 1, 1, 1); return;
      case 'bits': for (const [a, b] of [[-3, -2], [1, -2], [-1, 1], [3, 1]]) O(a, b, 2, 2); return;
      case 'sticks': for (const [a, b] of [[-4, -2], [-1, -3], [2, -1]]) O(a, b, 2, 6); return;
      case 'fries': O(-4, 0, 8, 4); R2('#d83a2a', -4, 0, 8, 4); for (const [a, h] of [[-3, 5], [-1, 6], [1, 5], [3, 4]]) R2(c, a, -h + 1, 1, h); return;
      case 'rings': for (const [a, b] of [[-2, -1], [2, 1]]) { ring(g, x + a, y + b, 3, INK); ring(g, x + a, y + b, 2, c); } return;
      case 'wing': for (const [a, b] of [[-4, -1], [0, -3], [1, 1]]) O(a, b, 4, 2); return;
      case 'leaf': disc(g, x, y, 4, INK); disc(g, x, y, 3, c); R2(c2 === '#ffffff' ? '#1a5a1a' : c2, 0, -3, 1, 6); return;
      case 'shell': O(-4, -1, 8, 4); R2('#ffffff', -3, -1, 6, 1); R2(INK, -1, 0, 1, 3); return;
      case 'shrimp': R2(INK, -5, -3, 10, 7); R2(c, -4, -2, 6, 2); R2(c, 1, 0, 3, 3); R2('#ffffff', -3, -2, 1, 1); return;
      case 'fish': O(-5, -2, 8, 4); R2(INK, 3, -3, 3, 6); R2(c, 4, -2, 1, 4); R2(INK, -3, -1, 1, 1); return;
      case 'egg': disc(g, x, y, 5, INK); disc(g, x, y, 4, '#ffffff'); disc(g, x, y, 2, '#ffc020'); return;
      case 'noodle': O(-5, -2, 10, 5); R2('#e0c070', -4, -1, 8, 1); R2('#e0c070', -3, 1, 6, 1); return;
      case 'bowl': R2(INK, -6, -2, 12, 6); R2('#fff6e0', -5, -1, 10, 4); R2(c, -4, -1, 8, 2); return;
      case 'cup': R2(INK, -4, -3, 8, 7); R2('#fff6e0', -3, -2, 6, 5); R2(c, -3, -2, 6, 2); return;
      case 'scoop': disc(g, x, y + 1, 4, INK); disc(g, x, y + 1, 3, c); R2('#ffffff', -1, -1, 2, 1); return;
      case 'chips': for (const [a, b] of [[-4, 0], [0, -3], [1, 1]]) { R2(INK, a - 1, b - 1, 6, 5); R2(c, a, b, 4, 3); R2('#ffe080', a, b, 2, 1); } return;
      case 'wedge': R2(INK, -4, -2, 8, 5); R2(c, -3, -1, 6, 3); R2('#ffffff', -3, 1, 6, 1); return;
    }
    disc(g, x, y, 4, INK); disc(g, x, y, 3, c); R2('#ffffff', -2, -2, 1, 1); }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, t = this.t, s = this.safe, cx = Math.round(VW / 2), top = 42;
    g.fillStyle = '#2a1e2a'; g.fillRect(0, 0, VW, VH);
    for (let y = top; y < VH; y += 10) for (let x = 0; x < VW; x += 10) { g.fillStyle = ((x + y) / 10) % 2 ? '#e8dcc4' : '#c8b8a0'; g.fillRect(x, y, 10, 10); }
    g.fillStyle = '#5a2a2a'; g.fillRect(0, top - 4, VW, 4); for (let x = 0; x < VW; x += 6) { g.fillStyle = x % 12 ? '#c84a3a' : '#fff6e0'; g.fillRect(x, top - 4, 6, 2); }
    g.fillStyle = INK; g.fillRect(cx - 9, top, 18, VH - top); g.fillStyle = '#8a6a50'; g.fillRect(cx - 8, top, 16, VH - top); g.fillStyle = '#a8886a'; g.fillRect(cx - 8, top, 16, 2);
    drawText(g, 'PREP', s.l + 3, VH - 9, '#8a6a50'); drawText(g, 'LINE', VW - s.r - 3, VH - 9, '#8a6a50', { align: 'right' });
    for (const st of this.S) { const x = st.x, y = st.y;
      if (st.type === 'crate') { g.fillStyle = INK; g.fillRect(x - 10, y - 8, 20, 16); g.fillStyle = '#8a5a3a'; g.fillRect(x - 9, y - 7, 18, 14); g.fillStyle = '#6a4228'; g.fillRect(x - 9, y + 2, 18, 1); this.drawItem(g, st.k, x, y - 2); drawText(g, SP_ITEMS[st.k][2] || '', x, y + 9, '#5a3a28', { align: 'center' }); }
      else if (st.type === 'board') { g.fillStyle = INK; g.fillRect(x - 12, y - 7, 24, 15); g.fillStyle = '#d8b880'; g.fillRect(x - 11, y - 6, 22, 13); this.drawItem(g, st.item, x, y); if (st.item && (CHOP.has(st.item) || st.item === 'dough')) { box(g, x - 11, y - 13, 22, 3); g.fillStyle = GOLD; g.fillRect(x - 11, y - 13, Math.round(22 * st.prog), 3); drawText(g, st.item === 'dough' ? 'ROLL' : 'CHOP', x, y + 9, '#6a4a38', { align: 'center' }); } }
      else if (st.type === 'counter') { g.fillStyle = '#a8886a'; g.fillRect(x - 8, y - 7, 16, 14); g.fillStyle = '#c8a888'; g.fillRect(x - 8, y - 7, 16, 1); this.drawItem(g, st.item, x, y); }
      else if (st.pan) { const big = st.type === 'oven'; const w = big ? 30 : 24; g.fillStyle = INK; g.fillRect(x - w / 2 - 1, y - 10, w + 2, 21); g.fillStyle = big ? '#6a3a2a' : st.type === 'fryer' ? '#5a5a6a' : '#4a4a5a'; g.fillRect(x - w / 2, y - 9, w, 19);
        if (big) { g.fillStyle = '#2a1a1a'; g.fillRect(x - 11, y - 5, 22, 12); g.fillStyle = st.pan.length ? '#ff9a4a' : '#5a2a1a'; g.globalAlpha = st.pan.length ? 0.5 + Math.sin(t * 6) * 0.15 : 1; g.fillRect(x - 10, y + 4, 20, 2); g.globalAlpha = 1; } else if (st.type === 'fryer') { g.fillStyle = '#c8a040'; g.fillRect(x - 9, y - 6, 18, 12); if (st.pan.length) { g.fillStyle = '#fff6c0'; for (let k = 0; k < 4; k++) g.fillRect(x - 8 + ((k * 5 + Math.floor(t * 8)) % 16), y - 5 + (k % 3) * 4, 1, 1); } } else disc(g, x, y, 7, '#2a2a3a');
        if (!st.pan.length && !st.fire) drawText(g, big ? 'OVEN' : st.type === 'fryer' ? 'FRYER' : 'STOVE', x, y + 12, '#6a4a38', { align: 'center' });
        if (st.pan.length && !st.fire) { this.drawItem(g, st.t >= this.burnT(st) ? 'burnt' : st.type === 'oven' && st.t >= this.cookT(st) ? 'PZ:' + st.pan[0].slice(3) : st.pan[0], x, y); const ck = this.cookT(st), bt = this.burnT(st); box(g, x - 12, y - 16, 24, 3); g.fillStyle = st.t >= bt ? '#2a2228' : st.t >= ck + (bt - ck) * 0.5 ? '#ff6a6a' : st.t >= ck ? GOLD : '#9ad0ff'; g.fillRect(x - 12, y - 16, Math.round(24 * (st.t >= ck ? clamp((st.t - ck) / (bt - ck), 0, 1) : st.t / ck)), 3);
          if (st.t >= ck && st.t < bt) drawText(g, st.t > ck + (bt - ck) * 0.5 && Math.floor(t * 6) % 2 ? '!!' : 'DONE', x, y - 25, st.t > ck + (bt - ck) * 0.5 ? '#ff6a6a' : GOLD, { align: 'center', outline: INK }); }
        if (st.fire) for (let k = 0; k < 7; k++) { const fx = x - 10 + k * 3, h = 8 + Math.round(Math.abs(Math.sin(t * 9 + k * 1.7)) * 10); g.fillStyle = '#e84a3a'; g.fillRect(fx, y - h, 3, h); g.fillStyle = '#ffd75e'; g.fillRect(fx + 1, y - h + 3, 1, h - 4); } }
      else if (st.type === 'tap') { g.fillStyle = INK; g.fillRect(x - 9, y - 12, 18, 22); g.fillStyle = '#6a4a38'; g.fillRect(x - 8, y - 11, 16, 20); g.fillStyle = '#c8c8d8'; g.fillRect(x - 2, y - 11, 4, 6); g.fillStyle = '#e8b040'; g.fillRect(x - 1, y - 14, 2, 3);
        if (st.by >= 0) { const u = clamp(st.pour, 0, 1.05); g.fillStyle = INK; g.fillRect(x - 5, y - 4, 10, 12); g.fillStyle = '#3a3040'; g.fillRect(x - 4, y - 3, 8, 10); g.fillStyle = '#e8b040'; g.fillRect(x - 4, y + 7 - Math.round(10 * Math.min(1, u)), 8, Math.round(10 * Math.min(1, u))); g.fillStyle = '#ffffff'; g.fillRect(x - 4, y + 6 - Math.round(10 * Math.min(1, u)), 8, 2); g.fillStyle = GOLD; g.fillRect(x + 6, y + 7 - 10, 2, 3); drawText(g, 'TAP IN GOLD', x, y + 12, '#6a4a38', { align: 'center' }); } else drawText(g, 'TAP', x, y + 12, '#6a4a38', { align: 'center' }); }
      else if (st.type === 'shelf') { g.fillStyle = INK; g.fillRect(x - 12, y - 8, 24, 16); g.fillStyle = '#b8b8c8'; g.fillRect(x - 11, y - 7, 22, 14); g.fillStyle = '#d8d8e8'; g.fillRect(x - 11, y - 7, 22, 2); this.drawItem(g, st.item, x, y); if (!st.item) drawText(g, 'PLATE', x, y + 9, '#6a4a38', { align: 'center' }); }
      else if (st.type === 'plates') { for (let k = 0; k < 4; k++) { disc(g, x, y - k * 2, 6, INK); disc(g, x, y - k * 2, 5, '#fff6e0'); } }
      else if (st.type === 'window') { g.fillStyle = INK; g.fillRect(x - 11, y - 20, 22, 40); g.fillStyle = '#ffe8a8'; g.fillRect(x - 10, y - 19, 20, 38); g.fillStyle = '#d8a83a'; g.fillRect(x - 10, y + 14, 20, 5); drawText(g, 'UP', x, y - 6, '#6a3a28', { align: 'center' }); }
      else if (st.type === 'ext') { if (st.here) this.drawItem(g, 'ext', x, y); else { g.fillStyle = '#c8b8a0'; g.fillRect(x - 3, y - 7, 7, 10); } }
      else if (st.type === 'trash') { g.fillStyle = INK; g.fillRect(x - 6, y - 7, 12, 14); g.fillStyle = '#6a7a8a'; g.fillRect(x - 5, y - 6, 10, 12); g.fillStyle = '#8a9aaa'; g.fillRect(x - 6, y - 7, 12, 2); } }
    if (this.tapFx) { g.globalAlpha = this.tapFx.t * 3; ring(g, this.tapFx.x, this.tapFx.y, 14 - this.tapFx.t * 20, CREAM); g.globalAlpha = 1; }
    for (const i of [0, 1]) { const C = this.C[i]; this.hero(g, i, C.walk ? 'run' : 'idle', C.x, C.y + 8, C.go >= 0 && this.S[C.go] && this.S[C.go].x < C.x, C.walk ? 10 : 3); const hx = Math.round(C.x), hy = Math.round(C.y - 13); g.fillStyle = INK; g.fillRect(hx - 5, hy - 7, 11, 8); g.fillStyle = '#ffffff'; g.fillRect(hx - 4, hy - 6, 9, 6); g.fillRect(hx - 3, hy - 8, 7, 3); if (C.held) { g.fillStyle = INK; g.globalAlpha = 0.25; g.fillRect(Math.round(C.x) - 1, Math.round(C.y) - 26, 13, 12); g.globalAlpha = 1; this.drawItem(g, C.held, C.x + 6, C.y - 20); } if (i === this.me) drawText(g, 'YOU', C.x, C.y - 38, GOLD, { align: 'center', outline: INK }); }
    // ticket rail: dish, who ordered it, what goes in it, patience
    g.fillStyle = '#1a1220'; g.fillRect(0, 0, VW, top - 4); const tw = Math.min(78, Math.floor((VW - s.l - s.r - 60) / Math.max(4, this.tix.length)) - 3);
    this.tix.forEach((tk, k) => { const R = this.rec(tk); const x = s.l + 4 + k * (tw + 3), y = 2; const u = tk.life / tk.max; const urgent = u < 0.25 && Math.floor(t * 4) % 2; g.fillStyle = INK; g.fillRect(x - 1, y - 1, tw + 2, 35); g.fillStyle = urgent ? '#ffd8d0' : '#fff6e0'; g.fillRect(x, y, tw, 33); const fit = str => { let o = str || ''; while (o.length > 1 && textWidth(o) > tw - 4) o = o.slice(0, -1); return o; }; drawText(g, fit(R.short), x + 2, y + 1, INK); drawText(g, fit(tk.who), x + 2, y + 9, '#8a7a6a');
      const parts = R.kind === 'pizza' ? ['pz:' + R.top.join('+')] : R.kind === 'plate' ? R.parts.map(p => CHOP.has(p) ? p + '*' : p) : ['beer']; if (R.kind === 'pizza') { this.drawItem(g, 'pz:', x + 9, y + 23); R.top.forEach((p, q) => this.drawItem(g, CHOP.has(p) ? p + '*' : p, x + 24 + q * 13, y + 23)); } else parts.forEach((p, q) => this.drawItem(g, p, x + 9 + q * 13, y + 23));
      g.fillStyle = u > 0.5 ? '#9ad0ff' : u > 0.25 ? GOLD : '#ff6a6a'; g.fillRect(x, y + 31, Math.round(tw * u), 2); });
    const SH = this.SH; const stars = this.score >= SH.stars[2] ? 3 : this.score >= SH.stars[1] ? 2 : this.score >= SH.stars[0] ? 1 : 0; drawText(g, '$' + this.score, VW - s.r - 4, 3, GOLD, { align: 'right', outline: INK }); for (let k = 0; k < 3; k++) g.drawImage(icon('star', k < stars ? '#ffd23a' : '#5a4a60', k < stars ? '#fff6c0' : '#3a3040'), VW - s.r - 40 + k * 12, 12);
    drawText(g, SH.endless ? 'WALKOUTS ' + this.expired + '/3' : Math.max(0, Math.ceil(this.dur - this.pt)) + 's', VW - s.r - 4, 26, SH.endless && this.expired >= 2 ? '#ff6a6a' : CREAM, { align: 'right', outline: INK });
    if (this.streak > 1) drawText(g, 'STREAK x' + this.streak, VW - s.r - 4, top + 2, GOLD, { align: 'right', outline: INK });
    if (this.yell) { drawText(g, this.yell.s, cx, VH * 0.5 - 4, this.yell.s.includes('FIRE') || this.yell.s.includes('LEFT') ? '#ff6a6a' : GOLD, { align: 'center', outline: INK }); if (this.yell.q) drawText(g, this.yell.q, cx, VH * 0.5 + 6, CREAM, { align: 'center', outline: INK }); }
    if (this.tip) drawText(g, this.tip.s, cx, VH - s.b - 10, CREAM, { align: 'center', outline: INK });
    if (this.phase !== 'play') return;
    if (this.pt < 7) drawText(g, this.me === 0 ? 'YOU: PREP (LEFT). TAP STATIONS. PASS FOOD ON THE COUNTER' : 'YOU: THE LINE (RIGHT). COOK, PLATE, SERVE AT THE WINDOW', cx, VH - s.b - 20, CREAM, { align: 'center', outline: INK });
  }
}


spartPlus(Spartaints, { Duo, box, disc, ring, INK, CREAM, GOLD, CHOP, STOVE, FRY, SP_ITEMS, SP_MENU, SP_SHIFTS, SP_SERVE, SP_WALK, SP_FOLKS, keyOf, recKey, spUnlocked, PAN_TOPS, dishNeeds });

// RETIRED (minis push): replaced by RingBuild in ring.js
class Jewel extends Duo {
  init() {
    this.pick = [null, null]; this.ok = [false, false]; this.flash = null; this.charm = null;
    this.charms = JEWEL_CHARMS;
  }
  hit(inp) {
    const VW = this.VW, VH = this.VH, s = this.safe;
    const y = VH * 0.46, w = 54, h = 48, gap = 8; const total = this.charms.length * w + (this.charms.length - 1) * gap;
    const x0 = Math.round((VW - total) / 2);
    if (!inp.presses || !inp.presses.length) {
      if (inp.n) { // Space / keyboard: cycle then confirm
        if (this.pick[this.me] == null) return { ev: ['pick:0'] };
        if (!this.ok[this.me]) return { ev: ['ok'] };
      }
      return { n: 0, ev: [] };
    }
    const ev = [];
    for (const p of inp.presses) {
      for (let i = 0; i < this.charms.length; i++) {
        const x = x0 + i * (w + gap);
        if (p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h) ev.push('pick:' + i);
      }
      const cy = VH - s.b - 28;
      if (p.y >= cy - 4 && p.y <= cy + 18 && this.pick[this.me] != null) ev.push('ok');
    }
    if (!ev.length && inp.n) ev.push(this.pick[this.me] == null ? 'pick:0' : 'ok');
    return { n: ev.length, ev };
  }
  local(inp) { return this.hit(inp); }
  ai() {
    // Copy the player's pick as soon as they have one, then confirm.
    const them = this.pick[0];
    const ev = [];
    if (this.pick[1] == null && them != null) ev.push('pick:' + them);
    else if (this.pick[1] != null && !this.ok[1] && this.ok[0]) ev.push('ok');
    else if (this.pick[1] != null && !this.ok[1] && this.pt > 1.2) ev.push('ok');
    else if (this.pick[1] == null && this.pt > 2.5) ev.push('pick:1');
    return { n: ev.length, ev };
  }
  sim(dt, ins) {
    for (let i = 0; i < 2; i++) for (const e of (ins[i] && ins[i].ev) || []) {
      if (e.startsWith('pick:')) { const n = +e.slice(5); if (n >= 0 && n < this.charms.length) { this.pick[i] = n; this.ok[i] = false; Audio.sfx('select'); } }
      if (e === 'ok' && this.pick[i] != null && !this.ok[i]) { this.ok[i] = true; Audio.sfx('confirm'); }
    }
    if (this.ok[0] && this.ok[1]) {
      if (this.pick[0] === this.pick[1]) {
        const C = this.charms[this.pick[0]];
        this.charm = C.id;
        this.finish({ title: 'She has not taken it off since', text: 'Evie sets ' + C.ring + '. ' + C.wish, score: 100, key: this.def.key, charm: C.id });
      } else {
        this.ok = [false, false]; this.flash = { t: 1.6, s: 'Same charm, both phones!' }; Audio.sfx('error');
      }
    }
  }
  after(dt) { if (this.flash) { this.flash.t -= dt; if (this.flash.t <= 0) this.flash = null; } }
  pack() { return [this.pick[0], this.pick[1], +this.ok[0], +this.ok[1], this.flash ? this.flash.s : '']; }
  unpack(d) { if (!d.length) return; this.pick[0] = d[0]; this.pick[1] = d[1]; this.ok[0] = !!d[2]; this.ok[1] = !!d[3]; if (d[4] && (!this.flash || this.flash.s !== d[4])) this.flash = { s: d[4], t: 1.4 }; }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, s = this.safe;
    if (!this.bg) this.bg = buildBackground('nola', VH);
    drawBackground(g, this.bg, 40, 0, VW, VH, this.t);
    g.globalAlpha = 0.28; g.fillStyle = '#1a1220'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1;
    drawText(g, "EVIE'S TRAY", VW / 2, s.t + 18, CREAM, { align: 'center', outline: INK });
    drawText(g, 'Pick a charm together. It only counts if you both like it.', VW / 2, s.t + 30, '#c8b8d0', { align: 'center', outline: INK });
    const w = 54, h = 48, gap = 8, total = this.charms.length * w + (this.charms.length - 1) * gap, x0 = Math.round((VW - total) / 2), y = VH * 0.46;
    const glyphs = { cat: 'CAT', star: 'STAR', moon: 'MOON', nine: 'NINE' };
    this.charms.forEach((C, i) => {
      const x = x0 + i * (w + gap); const mine = this.pick[this.me] === i, theirs = this.pick[this.them] === i;
      box(g, x, y, w, h, mine && theirs ? '#3a4a28' : mine ? '#2a3a4a' : '#2a1e3a', mine ? GOLD : '#4a3a66');
      g.drawImage(icon('charmring', C.id === 'moon' ? '#c8c8d0' : '#e8c878', '#1a1622'), x + 21, y + 6);
      drawText(g, glyphs[C.id], x + w / 2, y + 24, CREAM, { align: 'center' });
      if (mine) drawText(g, 'YOU', x + w / 2, y + 36, GOLD, { align: 'center' });
      if (theirs) drawText(g, this.name(this.them).toUpperCase(), x + w / 2, y + (mine ? 36 : 36), '#7affd0', { align: 'center' });
    });
    const ready = this.pick[this.me] != null;
    const cy = VH - s.b - 28;
    box(g, VW / 2 - 50, cy - 4, 100, 18, ready && this.ok[this.me] ? '#2a4a32' : '#2a1e3a', ready ? GOLD : '#4a3a66');
    drawText(g, this.ok[this.me] ? 'LOCKED IN' : (ready ? 'TAP TO CONFIRM' : 'TAP A CHARM'), VW / 2, cy, ready ? GOLD : '#c8b8d0', { align: 'center' });
    if (this.ok[this.them]) drawText(g, this.name(this.them) + ' is ready', VW / 2, cy + 16, '#7affd0', { align: 'center', outline: INK });
    if (this.flash) drawText(g, this.flash.s, VW / 2, y - 16, '#ff8ab8', { align: 'center', outline: INK });
    this.hero(g, 0, 'idle', 36, VH - s.b - 8, false);
    this.hero(g, 1, 'idle', VW - 36, VH - s.b - 8, true);
  }
}

// RETIRED (minis push): replaced by Passport2 in passport.js
class Passport extends Duo {
  init() {
    this.stamped = [false, false]; this.mark = 0; this.win = 0; this.wave = 0; this.miss = 0; this.line = ''; this.lineT = 0; this.stampY = -20;
    this.lines = [
      'Hold still. Both of you. Same second, if you can.',
      'Purpose of visit: a very large amount of water. Honest!',
      'Try not to fall in.',
      'Welcome to the other side of the roar.',
    ];
  }
  local(inp) { return { n: inp.n || 0, ev: (inp.n ? ['tap'] : []) }; }
  ai() {
    const inWin = this.win > 0 && this.win < 0.55 && !this.stamped[1];
    return { n: inWin ? 1 : 0, ev: inWin ? ['tap'] : [] };
  }
  sim(dt, ins) {
    if (this.stamped[0] && this.stamped[1]) {
      this.finish({ title: 'Stamped, both of you', text: 'Officer Wren hits both passports on the same second. "Try not to fall in." They do not fall in. (The zip line is another story.)', score: 100, key: this.def.key });
      return;
    }
    this.mark += dt;
    // every ~2.4s a stamp descends; gold window is when stampY is over the box
    if (this.win <= 0 && this.mark > 1.1) {
      this.mark = 0; this.win = 0.9; this.stampY = -16; this.wave++;
      this.line = this.lines[this.wave % this.lines.length]; this.lineT = 2.2; Audio.sfx('select');
    }
    if (this.win > 0) {
      this.win -= dt;
      this.stampY = -16 + (0.9 - this.win) / 0.9 * 70;
      const good = this.stampY > 28 && this.stampY < 52;
      for (let i = 0; i < 2; i++) {
        if (this.stamped[i]) continue;
        if ((ins[i] && ins[i].ev || []).includes('tap')) {
          if (good) { this.stamped[i] = true; Audio.sfx('stamp'); this.line = i === 0 ? 'Clean. Next.' : 'And... got it.'; this.lineT = 1.4; }
          else { this.miss++; Audio.sfx('error'); this.line = 'Too soon. Wait for the gold.'; this.lineT = 1.2; }
        }
      }
    }
    if (this.pt > 18 || this.wave >= 5) {
      for (let i = 0; i < 2; i++) if (!this.stamped[i]) { this.stamped[i] = true; Audio.sfx('stamp'); }
      this.line = 'Close enough. Wren waves you through.'; this.lineT = 1.2;
    }
  }
  after(dt) { if (this.lineT > 0) this.lineT -= dt; }
  pack() { return [+this.stamped[0], +this.stamped[1], +this.stampY.toFixed(1), +this.win.toFixed(2), this.line, this.miss]; }
  unpack(d) { if (!d.length) return; const prev = this.stamped.slice(); this.stamped[0] = !!d[0]; this.stamped[1] = !!d[1]; this.stampY = d[2]; this.win = d[3]; this.line = d[4] || ''; this.miss = d[5] || 0; if ((this.stamped[0] && !prev[0]) || (this.stamped[1] && !prev[1])) Audio.sfx('stamp'); }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, s = this.safe;
    if (!this.bg) this.bg = buildBackground('station', VH);
    drawBackground(g, this.bg, 20, 0, VW, VH, this.t);
    g.globalAlpha = 0.35; g.fillStyle = '#102018'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1;
    // two passport books, yours is larger / centered, theirs is a small inset
    const drawBook = (x, y, stamped, mine) => {
      const w = mine ? 110 : 70, h = mine ? 80 : 50;
      box(g, x, y, w, h, '#2a4a3a', '#5a7a4a');
      drawText(g, mine ? 'YOUR PASSPORT' : this.name(this.them).toUpperCase(), x + w / 2, y + 4, CREAM, { align: 'center' });
      g.fillStyle = '#fff6e0'; g.fillRect(x + 8, y + 16, w - 16, h - 24);
      g.fillStyle = '#3a5a4a'; g.fillRect(x + 12, y + 20, 18, 14);
      if (stamped) { g.fillStyle = '#c84a4a'; g.fillRect(x + w - 36, y + h - 28, 22, 14); drawText(g, 'OK', x + w - 25, y + h - 24, '#fff6e0', { align: 'center' }); }
      else if (mine && this.win > 0) {
        const gold = this.stampY > 28 && this.stampY < 52;
        g.fillStyle = gold ? GOLD : '#c8b8d0'; g.fillRect(x + w / 2 - 16, y + 36, 32, 16);
        // descending stamp
        g.fillStyle = '#6a3a2a'; g.fillRect(x + w / 2 - 14, y + 8 + this.stampY * 0.5, 28, 12);
        g.fillStyle = gold ? '#c84a4a' : '#8a5a4a'; g.fillRect(x + w / 2 - 12, y + 10 + this.stampY * 0.5, 24, 8);
      }
    };
    drawBook(Math.round(VW * 0.18), Math.round(VH * 0.28), this.stamped[this.me], true);
    drawBook(Math.round(VW * 0.68), Math.round(VH * 0.34), this.stamped[this.them], false);
    if (this.line && this.lineT > 0) drawText(g, this.line, VW / 2, s.t + 20, GOLD, { align: 'center', outline: INK });
    else drawText(g, 'Tap when the stamp hits the gold.', VW / 2, s.t + 20, CREAM, { align: 'center', outline: INK });
    drawText(g, (this.stamped[0] ? 'JAMES  OK    ' : 'JAMES  --    ') + (this.stamped[1] ? 'SARAH  OK' : 'SARAH  --'), VW / 2, VH - s.b - 12, CREAM, { align: 'center', outline: INK });
  }
}

class HotTub extends Duo {
  init() { this.splash = 0; this.lean = [0, 0]; this.stars = 0; this.held = [0, 0]; this.said = false; }
  local(inp) { return { n: inp.n || 0, h: !!inp.h, ev: inp.n ? ['splash'] : [] }; }
  ai(dt) {
    const ev = [];
    if (Math.random() < 0.04) ev.push('splash');
    return { n: ev.length, ev, h: this.pt > 4 && this.pt < 14 };
  }
  sim(dt, ins) {
    for (let i = 0; i < 2; i++) {
      const ev = (ins[i] && ins[i].ev) || [];
      if (ev.includes('splash')) { this.splash++; Audio.sfx('splash'); this.parts.push({ x: this.VW * 0.5 + (i ? 20 : -20) + (Math.random() - 0.5) * 20, y: this.VH * 0.62, vx: (Math.random() - 0.5) * 40, vy: -50 - Math.random() * 30, g: 80, life: 0.7, c: '#c8e8ff' }); }
      this.held[i] = (ins[i] && ins[i].h) ? this.held[i] + dt : 0;
      if (ins[i] && ins[i].h) this.lean[i] = Math.min(1, this.lean[i] + dt * 0.6); else this.lean[i] = Math.max(0, this.lean[i] - dt * 0.8);
    }
    if (this.lean[0] > 0.5 && this.lean[1] > 0.5) this.stars = Math.min(1, this.stars + dt * 0.25);
    if (!this.said && this.pt > 16) {
      this.said = true;
      this.finish({ title: 'Steam, stars, the roar', text: 'They wrinkle a little. The falls keep going. Same stars as the field by the path, just louder. "Always," she says, and means the tub, and the trip, and him.', score: 80 + Math.min(20, this.splash * 2), key: this.def.key });
    }
  }
  pack() { return [this.splash, +this.lean[0].toFixed(2), +this.lean[1].toFixed(2), +this.stars.toFixed(2)]; }
  unpack(d) { if (!d.length) return; this.splash = d[0]; this.lean[0] = d[1]; this.lean[1] = d[2]; this.stars = d[3]; }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, s = this.safe, k = this.stars;
    if (!this.bg) this.bg = buildBackground('fallsnight', VH);
    drawBackground(g, this.bg, 30, 0, VW, VH, this.t);
    // extra stars as they lean back
    if (k > 0) { g.globalAlpha = k * 0.8; g.fillStyle = '#fff6e0'; for (let i = 0; i < 24; i++) g.fillRect((i * 37 + 20) % VW, 12 + (i * 13) % 50, i % 5 === 0 ? 2 : 1, 1); g.globalAlpha = 1; }
    // deck
    g.fillStyle = '#5a3a28'; g.fillRect(0, VH * 0.7, VW, VH * 0.3); g.fillStyle = '#8a6a48'; for (let i = 0; i < VW; i += 10) g.fillRect(i, VH * 0.7, 8, 4);
    // tub
    const cx = VW / 2, ty = VH * 0.62;
    g.fillStyle = '#6a5a48'; g.fillRect(cx - 70, ty - 8, 140, 36); g.fillStyle = '#3a6a8a'; g.fillRect(cx - 60, ty - 4, 120, 24); g.fillStyle = '#5aa0c8'; g.fillRect(cx - 56, ty - 2, 112, 16);
    for (let i = 0; i < 10; i++) { const hx = cx - 50 + i * 11 + Math.sin(this.t * 1.3 + i) * 2, hy = ty - 10 - (this.t * 12 + i * 8) % 28; g.globalAlpha = 0.3; g.fillStyle = '#e8f0f8'; g.fillRect(hx, hy, 4, 4); } g.globalAlpha = 1;
    const pose = (i) => this.lean[i] > 0.45 ? 'sit' : 'idle';
    this.hero(g, 0, pose(0), cx - 22, ty + 6 + Math.round(this.lean[0] * 4), false);
    this.hero(g, 1, pose(1), cx + 22, ty + 6 + Math.round(this.lean[1] * 4), true);
    drawText(g, 'Tap to splash. Hold to lean back and look at the stars.', VW / 2, s.t + 18, CREAM, { align: 'center', outline: INK });
    if (k > 0.3) drawText(g, 'Same stars as the field by the path.', VW / 2, s.t + 30, GOLD, { align: 'center', outline: INK });
  }
}

// 24: side by side on two cables. Keep your balance (hold a side / tap to nudge); when you're both steady, TAP TOGETHER to
// grab hands: linked, you fly faster and pull each other steady (big wobble lets go). The end: over the falls in slow motion.
const ZEND = 360, ZFALLS = 300;
class Zipline extends Duo {
  init() {
    this.x = 0; this.bal = [0, 0]; this.spark = 0; this.bits = []; this.yell = 0; this.whoa = 0; this.reach = [-9, -9]; this.link = 0; this.links = 0; this.falls = 0;
    for (let i = 0; i < 18; i++) this.bits.push({ x: 40 + i * 28 + (i % 3) * 8, y: 0.35 + (i % 4) * 0.08, got: false });
  }
  steady(i) { return Math.abs(this.bal[i]) < 0.45; }
  local(inp, dt) {
    let dir = 0; const ev = [];
    if (inp.h && inp.x != null) dir = inp.x < this.VW / 2 ? -1 : 1;
    else if (inp.n) dir = (this.bal[this.me] > 0 ? -1 : 1) * 0.5; // a tap nudges toward center
    if (inp.n) { ev.push('r'); this.reachT = 0.5; }
    if (dir) ev.push('d:' + dir);
    return { n: inp.n || 0, ev, h: !!inp.h, x: dir };
  }
  ai() {
    const i = this.them, b = this.bal[i], ev = [];
    const dir = Math.abs(b) > 0.12 ? (b > 0 ? -1 : 1) : 0; if (dir) ev.push('d:' + dir);
    if (!this.link && this.steady(i) && this.reach[this.me] > 0 && this.pt - this.reach[this.me] > 0.2 && this.pt - this.reach[this.me] < 0.6 && this.reach[i] < this.reach[this.me]) ev.push('r');
    return { n: dir ? 1 : 0, ev, h: !!dir, x: dir };
  }
  sim(dt, ins) {
    const speed = this.x > ZFALLS ? 26 : this.link > 0 ? 34 : 20; this.x += speed * dt;
    for (let i = 0; i < 2; i++) {
      let dir = 0; const evs = (ins[i] && ins[i].ev) || [];
      for (const e of evs) { if (e.startsWith('d:')) dir = +e.slice(2); if (e === 'r') this.reach[i] = this.pt; }
      if (ins[i] && ins[i].x) dir = ins[i].x;
      this.bal[i] += (Math.sin(this.pt * 1.7 + i) * (this.link > 0 ? 0.3 : 0.55) + dir * 1.6) * dt;
      this.bal[i] *= (1 - 0.8 * dt);
      this.bal[i] = clamp(this.bal[i], -1.2, 1.2);
    }
    // hands: both tap within 0.7 s while steady = linked; linked riders pull each other level; a big wobble lets go
    if (!this.link && this.x < ZFALLS && this.reach[0] > 0 && this.reach[1] > 0 && Math.abs(this.reach[0] - this.reach[1]) < 0.7 && this.steady(0) && this.steady(1)) { this.link = 4; this.links++; this.reach = [-9, -9]; Audio.sfx('heart'); }
    if (this.link > 0) { const m = (this.bal[0] + this.bal[1]) / 2; for (const i of [0, 1]) this.bal[i] += (m - this.bal[i]) * Math.min(1, dt * 3); this.link -= dt; if (Math.abs(this.bal[0]) > 0.85 || Math.abs(this.bal[1]) > 0.85) { this.link = 0; Audio.sfx('whiff'); } }
    // collect sparkles near either rider if reasonably balanced (wider reach while holding hands)
    const px = 30 + this.x;
    for (const b of this.bits) {
      if (b.got) continue;
      if (Math.abs(b.x - px) < (this.link > 0 ? 24 : 16) && Math.abs(this.bal[0]) < 0.7 && Math.abs(this.bal[1]) < 0.7) { b.got = true; this.spark++; Audio.sfx('gem'); }
    }
    if (this.x > 80 && this.x < 110 && !this.whoa) { this.whoa = 1; this.yell = 2.2; Audio.sfx('zipwhiz'); }
    if (this.x >= ZEND) {
      this.finish({ title: 'The zip line we never took', text: 'Sarah is ecstatic. Hair streaming, yelling the whole way, and laughing at the landing. "We did it anyway," she says, looking right at you. "The zip line we never took. This one is ours."', score: Math.min(100, 64 + Math.min(24, this.spark * 2) + Math.min(12, this.links * 4)), key: this.def.key });
    }
  }
  after(dt) {
    if (this.yell > 0) this.yell -= dt; if (this.reachT > 0) this.reachT -= dt;
    // the cinematic finish: over the falls, both phones (driven by the shared x)
    if (this.phase === 'play' && this.x > ZFALLS && !this.falls) { this.falls = 1; Cinema.beat({ slow: 0.45, slowSec: 2.2, swell: 1.4, hold: 3 }); this.yell = 3; }
    if (this.phase !== 'play' && this.falls === 1) { this.falls = 2; Cinema.letterbox(false); }
  }
  pack() { return [+this.x.toFixed(2), +this.bal[0].toFixed(2), +this.bal[1].toFixed(2), this.spark, this.bits.map(b => +b.got).join(''), +this.link.toFixed(2), this.links]; }
  unpack(d) { if (!d.length) return; this.x = d[0]; this.bal[0] = d[1]; this.bal[1] = d[2]; this.spark = d[3]; if (d[4]) for (let i = 0; i < this.bits.length; i++) this.bits[i].got = d[4][i] === '1'; if ((d[6] || 0) > this.links) Audio.sfx('heart'); this.link = d[5] || 0; this.links = d[6] || 0; }
  drawScene(g) {
    const VW = this.VW, VH = this.VH, s = this.safe;
    if (!this.bg) this.bg = buildBackground('falls', VH);
    drawBackground(g, this.bg, this.x * 1.2, 0, VW, VH, this.t);
    // extra water curtain parallax
    g.globalAlpha = 0.35 * (1 - 0.7 * clamp((this.x - ZFALLS + 40) / 100, 0, 1)); g.fillStyle = '#e8f4ff';
    for (let i = 0; i < 16; i++) { const xx = ((i * 28 - this.x * 0.9) % (VW + 40) + VW + 40) % (VW + 40) - 20; g.fillRect(xx, 40, 5, VH - 70); }
    g.globalAlpha = 0.15; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1;
    // the drop: past ZFALLS the river below runs to a rock lip and pours over into the spray
    const fk0 = clamp((this.x - ZFALLS + 40) / (ZEND - ZFALLS + 40), 0, 1);
    if (fk0 > 0) { const lip = Math.round(VW * (1.15 - fk0 * 0.7)), ty = Math.round(VH * 0.66), t = this.t;
      g.fillStyle = '#4a7aa8'; g.fillRect(0, ty, lip, VH - ty); g.fillStyle = '#7ab0d8'; for (let x = (-(this.x * 3) % 14 + 14) % 14 - 14; x < lip; x += 14) g.fillRect(Math.round(x), ty + 3 + (x % 3), 7, 1);
      g.fillStyle = '#3a3040'; g.fillRect(lip - 3, ty - 3, 8, 4); const gg = g.createLinearGradient(0, ty, 0, VH); gg.addColorStop(0, '#3a4a5a'); gg.addColorStop(1, '#1a2028'); g.fillStyle = gg; g.fillRect(lip, ty, VW - lip, VH - ty);
      for (let k = 0; k < 14; k++) { const wx = lip + 2 + k * 3; g.fillStyle = k % 2 ? '#e8f4ff' : '#b8d8f0'; for (let y = ty + ((t * 90 + k * 7) % 10) - 10; y < VH; y += 10) g.fillRect(wx, Math.round(y), 2, 7); }
      g.globalAlpha = 0.6; g.fillStyle = '#ffffff'; for (let k = 0; k < 30; k++) { const r = 3 + (k % 4) * 2; g.beginPath(); g.arc(lip + 20 + ((k * 17 + t * 14) % 70) - 20, VH - 4 - ((k * 11 + t * 24) % 26), r, 0, 7); g.fill(); } g.globalAlpha = 1; }
    // cable
    g.fillStyle = '#3a3a48'; g.fillRect(0, VH * 0.28, VW, 2); g.fillStyle = '#e8e8f0'; g.fillRect(0, VH * 0.28, VW, 1);
    const rx = VW * 0.38, ry = VH * 0.28;
    const fk = clamp((this.x - ZFALLS) / (ZEND - ZFALLS), 0, 1), lk = this.link > 0 ? 1 : 0;
    const drawRider = (i, ox) => {
      const wob = this.bal[i] * 18 - (lk ? (i ? 5 : -5) : 0), hx = Math.round(rx + ox + wob);
      g.fillStyle = '#3a3a44'; g.fillRect(rx + ox - 2, ry, 4, 10); g.fillRect(Math.round(rx + ox), ry + 8, 1, 2);
      g.strokeStyle = '#3a3a44'; g.beginPath(); g.moveTo(rx + ox, ry + 10); g.lineTo(hx, ry + 6 + 0); g.stroke();
      this.hero(g, i, fk > 0 ? 'cheer' : 'idle', hx, ry + 28, i === 1);
      return hx;
    };
    const h0 = drawRider(0, -16), h1 = drawRider(1, 16);
    if (lk) { g.fillStyle = '#ffe0c8'; g.fillRect(h0 + 4, ry + 17, h1 - h0 - 8, 2); g.fillStyle = '#ff8ab8'; g.fillRect(Math.round((h0 + h1) / 2) - 1, ry + 12, 3, 3); }
    else if (this.phase === 'play' && this.x < ZFALLS && this.steady(0) && this.steady(1)) drawText(g, this.reachT > 0 ? 'REACH...' : 'TAP TOGETHER: GRAB HANDS', rx, ry + 34, Math.floor(this.t * 3) % 2 ? '#ff8ab8' : CREAM, { align: 'center', outline: INK });
    // over the falls: the drop opens up under them, a rainbow in the spray
    if (fk > 0) { g.globalAlpha = 0.5 * fk; for (let k = 0; k < 5; k++) { g.strokeStyle = ['#ff6a6a', '#ffb05a', '#ffe85a', '#7affa0', '#7ab8ff'][k]; g.beginPath(); g.arc(VW * 0.62, VH * 1.05, VH * 0.55 - k * 3, Math.PI, Math.PI * 2); g.stroke(); } g.globalAlpha = 1; drawText(g, 'OVER THE FALLS', VW / 2, VH * 0.5, '#e8f4ff', { align: 'center', scale: 2, outline: INK }); }
    // sparkles
    for (const b of this.bits) {
      if (b.got) continue;
      const sx = b.x - this.x + 80, sy = VH * (0.4 + b.y);
      if (sx < -4 || sx > VW + 4) continue;
      g.fillStyle = '#fff6e0'; g.fillRect(Math.round(sx), Math.round(sy), 2, 2);
      g.fillStyle = '#c8e8ff'; g.fillRect(Math.round(sx) - 1, Math.round(sy) - 1, 1, 1);
    }
    if (this.x < ZFALLS) drawText(g, 'THE ZIP LINE WE NEVER TOOK', VW / 2, s.t + 16, GOLD, { align: 'center', outline: INK });
    if (this.x < ZFALLS) drawText(g, 'Hold left / right to balance. Both steady? Tap together to hold hands.', VW / 2, s.t + 28, CREAM, { align: 'center', outline: INK });
    if (this.x < ZFALLS) drawText(g, 'MIST  ' + this.spark, s.l + 8, s.t + 16, '#c8e8ff', { outline: INK });
    if (this.yell > 0) drawText(g, this.falls ? 'SARAH: WOOOOOOOO!' : this.me === 1 || this.aiOn ? 'JAMES: I AM BEING SUPPORTIVE' : 'SARAH: WE ARE FLYING', VW / 2, VH * 0.62, '#ffd76a', { align: 'center', outline: INK });
    // balance bars
    const bar = (i, x) => { g.fillStyle = '#1a1220'; g.fillRect(x, VH - s.b - 16, 50, 6); g.fillStyle = '#4a3a66'; g.fillRect(x + 1, VH - s.b - 15, 48, 4); const mid = x + 25 + this.bal[i] * 20; g.fillStyle = Math.abs(this.bal[i]) > 0.7 ? '#ff8ab8' : GOLD; g.fillRect(Math.round(mid) - 2, VH - s.b - 17, 4, 8); drawText(g, this.name(i), x + 25, VH - s.b - 26, CREAM, { align: 'center', outline: INK }); };
    if (this.x < ZFALLS) { bar(0, s.l + 10); bar(1, VW - s.r - 60); }
    Cinema.draw(g, VW, VH, s);
  }
}


const Streetcar = makeStreetcar(Duo), Sandwich = makeSandwich(Duo), Violin = makeViolin(Duo);
const SplitPaths = makeSplitPaths({ Duo, LEVEL_KEEPS });
const OnlyUp = makeOnlyUp(Duo, { box, INK, CREAM, GOLD });
const Kayak2D = makeKayak(Duo, { box, disc, INK, CREAM, GOLD });
const Passport2 = makePassport(Duo, { box, disc, INK, CREAM, GOLD });
const RingBuild = makeRing(Duo, { box, disc, INK, CREAM, GOLD });
const SPLIT_HOW = ['The screen splits in two. James\'s road on one half, Sarah\'s on the other. Each phone walks its OWN half.', 'TAP to hop (potholes, puddles, cones). HOLD to hurry. Grab the little things that remind you of each other.', 'When a ring appears, TAP as it closes: his packages, her plates, a selfie with her sister.', 'Some nights the roads cross. Nobody has to do anything but get there.'];
export const DEFS = {
  split1: { cls: SplitPaths, seg: 1, title: 'TWO ROADS', noTitle: true, noTogether: true, sub: 'Chapter 8 - his route, her shift, one split screen', bg: null, music: 'split', maxT: 0, how: SPLIT_HOW },
  split2: { cls: SplitPaths, seg: 2, title: 'LONG DISTANCE', noTitle: true, noTogether: true, sub: 'Rain on his windshield, sun on her steps', bg: null, music: 'split', maxT: 0, how: SPLIT_HOW },
  split3: { cls: SplitPaths, seg: 3, title: 'THE WAY BACK', noTitle: true, noTogether: true, sub: 'Two roads, bending the same way', bg: null, music: 'split', maxT: 0, how: SPLIT_HOW.slice(0, 3).concat(['Somewhere ahead, a storm is building over both roads.']) },
  split4: { cls: SplitPaths, seg: 4, title: 'ONE ROAD', noTitle: true, sub: 'After the storm - out of room between you', bg: null, music: 'split', maxT: 0, how: ['The storm is gone. Two halves of the screen, one last stretch.', 'Each phone walks its own half. HOLD to hurry.', 'When the halves meet: tap together.'] },
  jewel: { cls: RingBuild, title: 'THE FRENCH MARKET RING', sub: 'A stall at the edge of the market - build it together', bg: 'nola', music: 'ch2', maxT: 80, how: ['Miss Evie makes a custom ring while you wait: band, setting, charm, engraving.', 'Each phone taps an option. When you both pick the SAME one, it locks in.', 'It only counts if you both like it.'] },
  passport: { cls: Passport2, title: 'TWO PASSPORTS', sub: 'The Rainbow Bridge booth - Officer Wren, seven stamps, one rubber duck', bg: 'station', music: 'falls', maxT: 45, how: ['Each phone is one passport. A stamp drops on both at once.', 'Tap when it hits the GOLD box. Same split second = IN SYNC.', 'Watch Wren: she fakes you out. And do NOT stamp Gerald.'] },
  hottub: { cls: HotTub, title: 'THE DECK AT NIGHT', sub: 'Little Falls Lodge, unit 3 - late, steamy, PG', bg: 'fallsnight', music: 'falls', maxT: 22, how: ['The guest suite deck, late. Steam lifting off the water. Summer stars.', 'Tap to splash. Hold the screen to lean back and look up.', 'No score to chase. Just a few quiet minutes, together.'] },
  zipline: { cls: Zipline, title: 'THE ZIP LINE WE NEVER TOOK', noTitle: true, sub: 'A fourth-wall gift, over the falls', bg: 'falls', music: 'falls', maxT: 35, how: ['The ticket booth said BACK TOMORROW. They were leaving tonight. So the game opened it anyway.', 'Both of you ride side by side. Hold the left or right side of the screen to keep your balance.', 'When you are both steady, TAP TOGETHER to grab hands: you fly faster and keep each other level.', 'Collect mist sparkles. Sarah has been waiting for this one.'] },
  spartaints: { cls: Spartaints, title: 'SPARTAINTS', noTitle: true, sub: 'Pizza, grinders & bar food - Waterbury\'s finest (parody)', bg: null, music: 'spart', maxT: 0, how: ['Gus is short-staffed and the tickets are already printing. One kitchen, two halves, one pass counter.', 'PREP (left): tap a crate to grab it, tap a board to CHOP veg or ROLL dough. Top the rolled pizza on the board, then pass it across the counter.', 'LINE (right): bake pizzas, cook parm fillings, fry wings, pour drafts (stop in the gold), plate, and serve at UP. Pans burn, then catch fire: grab the extinguisher.'] },
  hammock: { noTogether: true, cls: Hammock, title: 'THE ORANGE HAMMOCK', sub: 'The summit - Vermont, golden hour', bg: null, music: 'sunset', maxT: 150, how: ['Two trees. One orange hammock. One end each.', 'Tap once to tie your end, then both hold to settle in.', 'Then just watch the sun go down. Tap in turns to swing if you like. Nothing to win, nothing to lose.'] },
  kayak: { maxT: 80, cls: Kayak2D, title: 'DOWN THE PRESERVE', sub: 'Summer - racing Austin & Alex to the walking bridge', bg: null, music: 'river', how: ['One red tandem kayak, side by side with Austin and Alex. First to the walking bridge wins.', 'Each phone paddles ITS OWN side: tap to stroke. Strokes TOGETHER are a surge.', 'A surge right before a log or rock hops the boat over it. Paddle only one side and you wobble.', 'Rapids rock the boat. And please hop Gary the turtle.'] },
  bridgejump: { maxT: 75, cls: BridgeJump, title: 'THE BRIDGE JUMP', sub: 'The walking bridge - undies only, dignity optional', bg: 'preserve', music: 'river', how: ['All four of you, up on the walking bridge, in your underwear. (It\'s tradition now.)', 'On your turn: tap at the TOP of the bounce to jump high.', 'Tap again right before you hit the water to TUCK for a cannonball. Biggest team splash wins.'] },
  fishing: { maxT: 65, cls: Fishing, title: 'GONE FISHING', sub: 'The old dock - late afternoon', bg: 'preserve', music: 'sunset', how: ['The slow part of a perfect day.', 'Tap to cast. When the bobber dips (!), tap to hook it.', 'Hold to reel. If the line turns red, ease off. Catch a few together before the sun gets low.'] },
  tug: { cls: Tug, title: 'THE LAST CHIP', sub: 'Puerta Vallarta - tap tug-of-war', bg: null, how: ['One chip left in the basket. Neither of you is letting go.', 'TAP your screen as fast as you can to pull it to your side. 16 seconds.', 'Once per round: HOLD your thumb down, then LET GO for a fake pull. They flinch and miss.', 'Dead even at the buzzer? You split it.'] },
  hold: { cls: OnlyUp, title: 'ONLY UP', sub: 'The Fall - the climb back, one wall each', bg: null, music: 'fall', maxT: 160, how: ['The street split open under you. The only way out is up: two walls side by side, one yours, one your friend\'s, climbing through everything you had.', 'HOLD to crouch and charge. LET GO to jump. Where your thumb is aims it: left third, middle, right third. (Keys: hold Space, arrows aim.)', 'Miss and you drop to whatever is below, but never under your last glowing checkpoint. Four flights of memories to the roof.', 'First one up makes the other\'s jumps 10% stronger. Get there together.'] },
  duet: { cls: Duet, title: 'LONG DISTANCE DUET', sub: 'A phone call, two houses apart', bg: 'parknight', how: ['You each sing your own part. Your notes slide into YOUR ring: tap the screen right as they arrive.', 'First you take turns. At the end, the pink notes need both of you at once.'] },
  kitchen: { maxT: 80, cls: Kitchen, title: 'KITCHEN RUSH', sub: 'Puerta Vallarta - getting back up', bg: null, how: ['Lupe gave you both a shift at Puerta Vallarta. Read the ticket and add the ingredients IN ORDER.', 'Your phone has 4 ingredients. Your friend\'s phone has the other 4. A wrong one splats the plate.'] },
  rooftops: { cls: Rooftops, title: 'THIEF ON THE ROOFS', sub: 'Fighting crime, one rooftop each', bg: 'rooftop', how: ['The purse thief is running across the rooftops. You each take a roof.', 'TAP to jump gaps and vents. The thief is caught only when you BOTH reach him. Fall behind and you sprint faster.'] },
  drive: { maxT: 80, cls: Drive, title: 'NIGHT DRIVE', sub: 'An old truck, an overgrown road', bg: null, how: ['One of you drives in the fog. The other has the map and sees which fork is safe.', 'Driver: hold the left or right side to steer. Navigator: tap LEFT or RIGHT to call the turn. Halfway, you switch seats.'] },
  comedy: { cls: Comedy, title: 'BREWHAHA OPEN MIC', sub: 'First official date - a stand-up duet', bg: null, how: ['Sarah put both your names on the open mic list. As a duo. Surprise!', 'You take turns: one phone taps to deliver the SETUP, which arms the other phone\'s PUNCHLINE.', 'The drummer goes BA... DUM... - land the punchline on the TSS. Too soon steps on it; too late is dead air.', 'Hecklers pop up in the crowd: whoever isn\'t mid-line taps them to zing them.'] },
  violin: { cls: Violin, title: 'CHROME', sub: 'Outside the Superdome - a metal violinist', bg: null, music: 'nola_violin', maxT: 120, how: ['Chrome is shredding on a chrome electric violin over a heavy trap beat from a little amp. Sarah is LOSING it.', 'One phone hits the violin riffs and the drops. The other works the crowd: tap Sarah\'s headbang on the beat, and toss cash into the case.', 'At the drop, you swap. Fill the hype meter. Make her ecstatic!'] },
  photo: { cls: Photo, title: 'THE OLD CAMERA', sub: 'New Orleans - a tintype by the Mississippi', bg: null, how: ['Mr. Ansel\'s camera is older than the river (almost).', 'First, each of you picks a pose. Then put a thumb on your screen and HOLD STILL. Both of you.', 'If either of you moves or lets go, the photo blurs.'] },
  fire: { cls: Fire, title: 'KEEP THE FIRE GOING', sub: 'Vermont - a primitive cabin, 22 degrees', bg: null, how: ['No heat. One stove. One blanket. The night keeps getting colder.', 'CHOPPER: tap when the swinging axe is over the log to split kindling.', 'TENDER: feed the stove (left) and tuck the blanket (right). Halfway, you swap jobs.'] },
  couch: { cls: Couch, title: 'MOVING DAY', sub: 'Brooklyn Deli - one couch, three flights', bg: null, how: ['Your first home together is on the third floor. The couch from the curb is coming with you.', 'HOLD your screen to lift your end. Let go to lower it. Both lift and keep it LEVEL to climb.', 'At each landing: PIVOT! One end goes high, the other goes low.'] },
  roadtrip: { cls: RoadTrip, title: 'ROAD TRIP', sub: 'The long dark stretch to the coast - one drives, one reads the map', bg: null, key: 'k12', maxT: 0, how: ['Dusk in the desert to dawn on the Pacific. One of you drives; the other has the paper map.', 'NAVIGATOR: the map shows which road to take. Tap CALL IT and it reads the name out on the driver\'s phone (or just say it!).', 'DRIVER: you only see the green signs. Tap the TOP or BOTTOM of the screen for the upper or lower road. Halfway, you switch seats.', 'PHOTO STOPS: when a landmark rolls into frame, BOTH tap the camera together.'] },
  dogs: { cls: Dogs, title: 'DOG SITTING', sub: 'Brooklyn Deli - Sarah\'s new gig', bg: null, how: ['Sarah quit David and started dog sitting. Today: Fredrick, Levi, Rosa\'s pup Biscuit, and Pickles from 4B.', 'Each of you walks two dogs. Tap the TOP or BOTTOM of the screen to change lanes and dodge puddles, benches and squirrels.', 'Cross over your partner and the leashes TANGLE. Then you BOTH tap together to spin free.'] },
  stars: { noTogether: true, cls: Stars, title: 'STARGAZING', sub: 'The field by the canal trail - a blanket from the trunk', bg: null, variant: 'stars', key: 'k15', how: ['Sarah pulled a blanket out of her trunk. You lie in the grass of the field beside the canal trail and look up.', 'Each of you draws your own constellation: tap YOUR stars in order (the glowing one is next).', 'Then a shooting star. BOTH tap while it crosses the sky to make a wish together.'] },
  vtstars: { noTogether: true, cls: Stars, title: 'TOO COLD TO SLEEP', sub: 'Vermont - a starry, freezing night', bg: null, variant: 'vtstars', key: 'a48', how: ['Twenty-two degrees. One blanket. More stars than either of you has ever seen.', 'Tap your constellation in order. Then join the two skies into one: three bridge stars (the middle one, both of you at once).', 'Then catch the shooting star together.'] },
  secondline: { maxT: 75, cls: SecondLine, title: 'SECOND LINE', sub: 'New Orleans - Earl\'s trombone', bg: null, key: 'a40', how: ['Earl plays a phrase on his trombone. Listen!', 'Then answer it note by note. The face under each note says whose phone plays it.', 'Use the three big buttons (LEFT / UP / RIGHT). Miss one and Earl plays it again from the top.'] },
  busker: { cls: Busker, title: 'THE RAVEN\'S SONG', sub: 'New Orleans - the river steps at golden hour', bg: 'mississippi', ts: 'river', quiet: true, maxT: 200, key: 'a39', how: ['Corvin plays an old river song, "House of the Rising Sun". Sing along as the words light up!', 'YOUR LINE: HOLD your thumb to sing (the bar fills) and tap to strum. Trade lines, and sing the last line of each verse together.', 'No wrong notes and no losing. Tap MIC to sing out loud (optional). Tap SKIP on both phones to wrap it up early.'] },
  sandwich: { cls: Sandwich, title: 'SILVER WHISTLE B.E.C.', sub: 'New Orleans - the Pontchartrain Hotel cafe', bg: null, key: 'a49', how: ['One breakfast sandwich, built in order: applewood smoked bacon, over-medium egg, cheddar cheese, Tabasco aioli, warm brioche bun.', 'BACON and TOAST: HOLD, then let go in the gold zone. EGG: TAP to flip when the white is set (not too soon!), TAP again to plate it.', 'CHEDDAR: both of you HOLD to melt it. AIOLI: SWIPE back and forth. The ticket shows whose job each step is.'] },
  kisscam: { noTogether: true, cls: KissCam, title: 'KISS CAM', sub: 'The Saints game - Section 112, Row 39', bg: null, music: 'nola_stadium', how: ['The jumbotron is hunting the crowd for couples. Three rounds.', 'HUNT: hold and drag on YOUR phone to lean YOUR hero out of the frame. Getting caught mid-chew costs a little.', 'When it LOCKS ON to Row 39: sit back and BOTH tap to kiss. Tap close together for a PERFECT KISS. Then tap the popcorn raining down.'] },
  popcorn: { cls: Popcorn, title: 'SALTY POPCORN', sub: 'The Saints game - Section 112, Row 39', bg: null, how: ['The loud fan in Row 40 forgave the penalty. Now he\'s tossing popcorn over the row.', 'Hold and drag on YOUR phone to move YOUR hero under the bucket.', 'Fluffy kernels: +1. Golden buttery ones: +3. Big white SALT clumps: pucker, -1.'] },
  harvest: { cls: Harvest, title: 'TOMATOES & MASHED POTATOES', sub: 'The cottage - dinner for two', bg: null, key: 'k16', how: ['A small cottage. Not one that\'s spacious and wide. A home full of joy and laughter.', 'PICKER: tap the RED tomatoes. Green ones aren\'t ready yet.', 'MASHER: tap to mash the potatoes. Steady! Too fast and it splats. Halfway, you swap.'] },
  streetcar: { cls: Streetcar, title: 'ST. CHARLES STREETCAR', sub: 'New Orleans - out to the park and back to the Pontchartrain', bg: null, music: 'nola', ts: 'nola', key: 'a38', maxT: 200, how: ['A calm ride on the green streetcar. No hurry, nothing to fail.', 'SIT TOGETHER: use < > or tap a seat. STAND to look out. WAVE at people. Pull the BELL for the stop. Tap sights and glints out the windows.', 'At the stops you can HOP OFF for a look. The ride ends at the Pontchartrain Hotel.'] },
  loading: { cls: Loading, title: 'PLEASE WAIT', sub: 'Something is loading', bg: null, maxT: 40, how: ['The next chapter is loading.', 'Probably nothing will go wrong.'] },
};
export const MINI_NAMES = { kisscam: 'Kiss Cam', streetcar: 'St. Charles Streetcar', jewel: 'The French Market Ring', passport: 'Two Passports', hottub: 'The Deck at Night', zipline: 'The Zip Line We Never Took', spartaints: 'Spartaints', hammock: 'The Orange Hammock', kayak: 'Down the Preserve', bridgejump: 'The Bridge Jump', fishing: 'Gone Fishing', billiards: 'Billiards', pingpong: 'Ping Pong', tug: 'The Last Chip', hold: 'Only Up', split1: 'Two Roads', split2: 'Long Distance', split3: 'The Way Back', split4: 'One Road', duet: 'Long Distance Duet', kitchen: 'Kitchen Rush', rooftops: 'Thief on the Roofs', drive: 'Night Drive', loading: 'Please Wait', comedy: 'Brewhaha Open Mic', violin: 'Chrome at the Dome', photo: 'The Old Camera', fire: 'Keep the Fire Going', couch: 'Moving Day', roadtrip: 'Road Trip', dogs: 'Dog Sitting', stars: 'Stargazing', vtstars: 'Too Cold to Sleep', secondline: 'Second Line', busker: 'The Raven\'s Song', sandwich: 'Silver Whistle B.E.C.', harvest: 'Tomatoes & Mashed Potatoes', popcorn: 'Salty Popcorn' };
export const MiniGames = {
  ids: Object.keys(DEFS),
  make(id, app) { const d = DEFS[id]; if (!d) throw new Error('unknown mini ' + id); return new d.cls(app, { id, ...d }); },
};
