// SPARTAINTS, the headline mini (Jim t155u/t156u: "give more instructions... spend more time on that one... make sure it's really
// the best mini game"). This module layers the full show on top of the core kitchen sim in minis.js:
//  - an illustrated, step-by-step tutorial: five cards, each with an animated demo of a phone's role (each phone pages its own)
//  - a practice round: one ticket, no clock, no walkouts, gold arrows + plain-English prompts for every step
//  - waves (DOORS OPEN > THE RUSH > LAST CALL) with Gus on the mic, escalating menus, spawn rates and tips
//  - a co-op hook: CLEAN PASS (grab what your partner just set on the pass within 2 s = bonus + streak-safe rhythm)
//  - juice: hit-stop + flash on every serve, coins flying into the till, paid/torn ticket ghosts, crowd in the window,
//    streak callouts, fire vignette, final-ten countdown, its own music bed and kitchen SFX
//  - a finale: last-call spotlight, then a YOU'RE HIRED results card (stars, tips, streak, clean passes, per-role MVP)
// The host stays authoritative: stage/wave/events ride in pack(); the guest replays events by id so both phones feel every beat.
import { Audio } from './audio.js';
import { Net } from './net.js';
import { drawText, wrapText, textWidth, fitText } from './font.js';
import { clamp, mkCanvas } from './util.js';
import { icon } from './icons.js';
import { NPCS, portrait } from './chars.js';

const RED = '#ff6a5a', MINT = '#7affb0', SKY = '#9ad0ff';
const STREAK_CALLS = { 3: 'HEATING UP!', 5: 'HOT STREAK!', 8: 'ON A ROLL!', 12: 'UNSTOPPABLE!', 16: 'KITCHEN LEGENDS!', 20: 'GUS IS WEEPING!' };
const WAVE_GUS = [
  ['DOORS OPEN', ['"Doors are open! Smile! Don\'t touch the fryer with your face!"', '"Here they come. Look busy. BE busy."']],
  ['THE RUSH', ['"Rush! Rush! Every table in Waterbury is hungry!"', '"Faster! The bachelorette party is chanting!"']],
  ['LAST CALL', ['"LAST CALL! Tips are DOUBLE! Go go go!"', '"Last call! Leave it all on the line!"']],
];
let GUS_FACE = null;
const gusFace = () => GUS_FACE || (GUS_FACE = portrait(NPCS.gus, 'happy'));

export function spartPlus(SP, H) {
  const { box, disc, ring, INK, CREAM, GOLD, CHOP, STOVE, FRY, SP_ITEMS, SP_MENU, SP_SHIFTS, SP_SERVE, SP_WALK, SP_FOLKS, keyOf, recKey, spUnlocked, PAN_TOPS, dishNeeds } = H;
  const P = SP.prototype;
  const base = { init: P.init, interact: P.interact, pack: P.pack, unpack: P.unpack, local: P.local, after: P.after };

  // ------------------------------------------------------------------ setup
  P.init = function () {
    base.init.call(this);
    const prog = this.app.progress || {}, story = this.SH.id === 'story';
    this.card = 0; this.cardT = 0; this.cards = ['kitchen', 'prep', 'line', 'fire', 'tickets'];
    this.prac = story || !(prog.spart && prog.spart.practiced); // story always practises; arcade until the first finished shift
    this.stage = 'pre'; this.stageT = 0; this.wave = -1; this.tipMul = 1; this.waves = mkWaves(this.SH);
    this.evq = []; this.evN = 0; this.evSeen = 0; this.coins = []; this.pops = []; this.ghosts = []; this.puffs = [];
    this.hitT = 0; this.flashT = 0; this.vigT = 0; this.banner = null; this.gus = null; this.cheerT = 0; this.bump = 0; this.coinSfx = 0;
    this.passes = 0; this.handT = {}; this.prepN = 0; this.lineN = 0; this.pracDone = false;
    this.hint = -1; this.hintT = 0; this.idleT = 0; this.animT = 0; this.lastTick = -1; this.tixX = {}; this.simT = 0;
    this.bgc = null; this.layout();
  };
  P.layout = function () { // pass-counter slots hug the pass column; nothing else moves
  };
  P.introWall = function () { return 95; }; // five self-paced cards: the 20 s auto-start would cut the tutorial short
  P.wallLimit = function () { return (this.prac ? 62 : 0) + (this.dur || 180) + 32; };
  P.start = function () {
    this.animT = 0;
    if (!this.host) return;
    if (this.prac) { this.stage = 'prac'; this.stageT = 0; const R = this.pracDish(); this.tix = [{ id: this.tixId++, r: R, life: 999, max: 999, who: 'GUS (PRACTICE)' }]; this.nextTix = 999; this.emit('prac', { r: R }); }
    else this.openDoors();
  };
  P.pracDish = function () { const w0 = (this.SH.w && this.SH.w[0]) || this.SH.menu, ok = w0.filter(k => !SP_MENU[k].pan && dishNeeds(SP_MENU[k]).every(x => this.idx(x) >= 0)); return (ok.length ? ok : w0).slice().sort((a, b) => this.work(SP_MENU[a]) - this.work(SP_MENU[b]))[0]; };
  P.work = function (D) { return D.kind === 'pizza' ? 2 + D.top.length : D.parts.length + D.parts.filter(x => STOVE.has(x) || FRY.has(x) || CHOP.has(x)).length; };
  P.openDoors = function () { this.stage = 'shift'; this.stageT = 0; this.pt = 0; this.simT = 0; this.tix = []; this.nextTix = 1.5; this.wave = -1; this.score = 0; this.streak = 0; this.served = 0; this.expired = 0; this.wrong = 0; this.best = 0; this.passes = 0; this.prepN = 0; this.lineN = 0; this.fires = 0; };

  // ------------------------------------------------------------------ tutorial cards (each phone pages its own; last tap = READY)
  P.introTap = function (inp) {
    const p = inp.presses && inp.presses[0], s = this.safe;
    if (p && this.card > 0 && p.x < s.l + 60 && p.y > this.VH - s.b - 26) { this.card--; this.cardT = 0; Audio.sfx('back'); return true; }
    if (this.card < this.cards.length - 1) { this.card++; this.cardT = 0; Audio.sfx('type'); return true; }
    return false;
  };
  P.role = function (i) { return i === 0 ? 'PREP' : 'THE LINE'; };
  P.cardText = function (id) {
    const me = this.me, pn = this.name(this.them), pz = this.has.oven, tap = this.has.tap;
    if (id === 'kitchen') return { t: 'ONE KITCHEN, TWO PHONES', s: [
      'You run ' + (me === 0 ? 'PREP (left side)' : 'THE LINE (right side)') + '. ' + pn + ' runs the other half.',
      'You can only reach your own side.',
      'The PASS COUNTER in the middle is shared: everything crosses it.',
      'Tap a station: your chef walks over and uses it.'].concat(this.online ? [] : ['Solo: a practice partner (AI) runs the other half.']) };
    if (id === 'prep') return pz ? { t: 'PREP: BUILD THE PIZZA', s: ['1  Tap a crate to grab DOUGH', '2  Tap a board: ROLL it (tap, tap, tap)', '3  Grab the topping on the ticket, tap the pizza', '4  Pick it up, tap the COUNTER: pass it!'] }
      : { t: 'PREP: FEED THE LINE', s: ['1  Tap a crate to grab what the ticket needs', '2  Veggies? CHOP them on a board (tap, tap)', '3  Tap the COUNTER to pass it across', '4  Rolls, cheese, meat: all start with you'] };
    if (id === 'line') return pz ? { t: 'THE LINE: BAKE & SERVE', s: ['1  Grab the pizza off the COUNTER', '2  Tap the OVEN to bake it', '3  Pull it in the GOLD. Red means burning!', '4  Serve it at UP. Cha-ching!'] }
      : { t: 'THE LINE: COOK & PLATE', s: ['1  Grab meat off the COUNTER, cook it on a STOVE', '2  Tap PLATES, then scoop the food on', '3  Add the roll and extras from the counter', '4  Serve it at UP. Cha-ching!'] };
    if (id === 'fire') return { t: 'BURNS, FIRES' + (tap ? ' & DRAFTS' : ''), s: ['Food goes DONE (gold), then BURNS (red), then catches FIRE.', 'FIRE? Grab the red EXTINGUISHER, tap the flames.'].concat(tap ? ['DRAFT: tap the TAP, then tap again when the beer is in the GOLD.'] : ['Burnt food goes in the trash. Clear the pan and go again.']) };
    return { t: 'TICKETS, TIPS & TEAMWORK', s: ['Tickets slide in up top: the dish and what goes in it.', 'The bar is their patience. Empty = they WALK OUT.', 'Fast = bigger tips. Serve in a row for a STREAK.', 'CLEAN PASS: grab what your partner just set down = bonus.', this.prac ? 'First: one practice ticket. No clock. Follow the gold arrow.' : 'Stuck? Follow the gold arrow.'] };
  };
  P.drawIntro = function (g) {
    const VW = this.VW, VH = this.VH, s = this.safe, t = this.t;
    g.globalAlpha = 0.78; g.fillStyle = '#140c1c'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1;
    const aw = VW - s.l - s.r, w = Math.min(aw - 8, 400), h = Math.min(VH - s.t - s.b - 6, 184), x = Math.round(s.l + (aw - w) / 2), y = Math.round(s.t + (VH - s.t - s.b - h) / 2);
    box(g, x, y, w, h, '#2a1e3a');
    const id = this.cards[this.card], C = this.cardText(id), N = this.cards.length;
    // header: neon logo + card title + page count
    const fl = Math.sin(t * 9) > -0.85 ? 1 : 0.45; g.globalAlpha = fl; drawText(g, 'SPARTAINTS', Math.max(x + 6, s.l + 38), y + 5, RED, { outline: '#5a1a1a' }); g.globalAlpha = 1;
    drawText(g, fitText(C.t, w - 170), x + w / 2 + 30, y + 5, GOLD, { align: 'center', outline: INK });
    drawText(g, (this.card + 1) + '/' + N, x + w - 6, y + 5, '#c8b8d0', { align: 'right' });
    // demo pane (left) and the steps (right); the step being demonstrated lights up
    const dx = x + 6, dy = y + 17, dw = Math.round(w * 0.5), dh = h - 17 - 22;
    g.fillStyle = INK; g.fillRect(dx - 1, dy - 1, dw + 2, dh + 2); g.save(); g.beginPath(); g.rect(dx, dy, dw, dh); g.clip();
    const ph = this.demo(g, id, dx, dy, dw, dh, this.cardT); g.restore();
    const tx = dx + dw + 8, tw = x + w - 6 - tx; let yy = dy + 1;
    C.s.forEach((ln, k) => { const lit = ph === k || ph < 0; const L = wrapText(ln, tw); for (const l of L) { if (yy > dy + dh - 6) break; drawText(g, l, tx, yy, lit ? (ph === k ? GOLD : CREAM) : '#8a7a9a'); yy += 9; } yy += 3; });
    // footer: dots, back, next / ready row
    const fy = y + h - 15;
    for (let k = 0; k < N; k++) { g.fillStyle = k === this.card ? GOLD : '#5a4a6a'; g.fillRect(x + 52 + k * 9, fy + 4, k === this.card ? 6 : 4, 3); }
    if (this.card > 0) drawText(g, '< BACK', x + 6, fy + 2, '#c8b8d0');
    if (this.card < N - 1) drawText(g, 'TAP: NEXT >', x + w - 6, fy + 2, Math.floor(t * 3) % 2 ? GOLD : CREAM, { align: 'right' });
    else [0, 1].forEach(i => { const fx = i === 0 ? x + w - 196 : x + w - 96; this.face(g, i, fx, fy - 2); const ok = this.rdy[i]; const tx2 = i === this.me ? (ok ? 'READY!' : 'TAP TO READY') : (ok ? 'READY!' : (this.online && !Net.peer ? 'offline' : 'reading...')); drawText(g, tx2, fx + 15, fy + 1, ok ? MINT : (i === this.me && Math.floor(t * 3) % 2 ? GOLD : '#c8b8d0')); });
  };

  // ------------------------------------------------------------------ animated demos (the real station art, a pointing finger)
  P.finger = function (g, x, y, press) {
    x = Math.round(x); y = Math.round(y) + (press ? 2 : 0);
    if (press) { g.globalAlpha = 0.8; ring(g, x, y - 1, 6, CREAM); g.globalAlpha = 1; }
    const R = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
    R(INK, -2, -1, 5, 9); R(INK, -4, 6, 10, 8); R(INK, 5, 7, 3, 4);
    R('#fff6e0', -1, 0, 3, 8); R('#fff6e0', -3, 7, 8, 6); R('#fff6e0', 5, 8, 2, 2); R('#d8ccb8', -3, 12, 8, 1); R('#d8ccb8', 1, 7, 1, 3);
  };
  // finger path: keys [t, x, y, press?]; returns [x, y, pressedNow]
  const fpath = (T, keys) => { let a = keys[0]; for (let k = 1; k < keys.length; k++) { const b = keys[k]; if (T < b[0]) { const u = clamp((T - a[0]) / Math.max(0.01, b[0] - a[0]), 0, 1), e = u * u * (3 - 2 * u); return [a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e, a[3] && T - a[0] < 0.18]; } a = b; } return [a[1], a[2], a[3] && T - a[0] < 0.18]; };
  const mix = (a, b, u) => a + (b - a) * clamp(u, 0, 1);
  P.demoFloor = function (g, x, y, w, h, wall = true) {
    for (let yy = 0; yy < h; yy += 8) for (let xx = 0; xx < w; xx += 8) { g.fillStyle = ((xx + yy) / 8) % 2 ? '#e8dcc4' : '#d4c4a8'; g.fillRect(x + xx, y + yy, 8, 8); }
    if (wall) { g.fillStyle = '#efe6d6'; g.fillRect(x, y, w, 8); g.fillStyle = '#d8ccb8'; for (let xx = 0; xx < w; xx += 6) g.fillRect(x + xx, y + (xx % 12 ? 0 : 4), 1, 4); g.fillRect(x, y + 4, w, 1); g.fillStyle = '#c84a3a'; g.fillRect(x, y + 8, w, 2); }
  };
  P.pop = function (g, txt, x, y, u, col = GOLD) { if (u <= 0 || u >= 1) return; g.globalAlpha = u > 0.75 ? (1 - u) * 4 : 1; drawText(g, txt, x, y - u * 10, col, { align: 'center', outline: INK }); g.globalAlpha = 1; };
  P.demo = function (g, id, x, y, w, h, T0) {
    this.demoFloor(g, x, y, w, h);
    const st = (type, k, sx, sy, extra = {}) => ({ type, k, x: Math.round(sx), y: Math.round(sy), item: null, ...extra });
    if (id === 'kitchen') {
      const T = T0 % 6, mx = x + w / 2, me = this.me, lw = Math.round(w / 2 - 8);
      const zone = (zx, i) => { const mine = i === me; g.globalAlpha = mine ? 0.18 + Math.sin(this.t * 5) * 0.06 : 0.08; g.fillStyle = mine ? GOLD : '#5a4a6a'; g.fillRect(zx, y + 11, lw, h - 13); g.globalAlpha = 1; if (mine) { g.fillStyle = GOLD; g.fillRect(zx, y + 11, lw, 1); g.fillRect(zx, y + h - 3, lw, 1); g.fillRect(zx, y + 11, 1, h - 13); g.fillRect(zx + lw - 1, y + 11, 1, h - 13); }
        this.face(g, i, zx + lw / 2 - 6, y + h - 30); drawText(g, mine ? 'YOU' : this.name(i), zx + lw / 2, y + h - 16, mine ? GOLD : CREAM, { align: 'center', outline: INK }); drawText(g, i ? 'LINE' : 'PREP', zx + lw / 2, y + 14, i ? '#6a3a28' : '#3a5a28', { align: 'center' }); };
      zone(x + 2, 0); zone(mx + 6, 1);
      g.fillStyle = INK; g.fillRect(mx - 5, y + 10, 10, h - 10); g.fillStyle = '#b8b8c8'; g.fillRect(mx - 4, y + 10, 8, h - 10); g.fillStyle = '#d8d8e8'; g.fillRect(mx - 4, y + 10, 2, h - 10);
      drawText(g, 'PASS', mx, y + h / 2 - 22, '#5a5a6a', { align: 'center' });
      this.drawSt(g, st('crate', 'dough', x + 18, y + 32)); this.drawSt(g, st('board', '', x + 44, y + 50, { item: T < 1.5 ? 'dough' : null, prog: 0.5 }));
      this.drawSt(g, st('oven', '', x + w - 40, y + 34, { pan: T > 3 && T < 4.6 ? ['pz:cheese'] : [], t: 2, fire: false })); this.drawSt(g, st('window', '', x + w - 12, y + h / 2 + 4));
      // a pizza crossing the kitchen: board -> pass -> oven -> UP
      const pts = [[x + 44, y + 48, 'pz:cheese'], [mx, y + 48, 'pz:cheese'], [x + w - 40, y + 32, 'pz:cheese'], [x + w - 12, y + h / 2 + 2, 'PZ:cheese']];
      const seg = Math.min(2, Math.floor(T / 1.5)), u = (T % 1.5) / 1.5; if (T < 4.5) { const A = pts[seg], B = pts[seg + 1]; this.drawItem(g, seg >= 2 ? 'PZ:cheese' : A[2], mix(A[0], B[0], u * 1.4), mix(A[1], B[1], u * 1.4) - Math.sin(clamp(u * 1.4, 0, 1) * Math.PI) * 8); }
      else this.pop(g, '+$14', x + w - 12, y + h / 2 - 16, (T - 4.5) / 1.4);
      return Math.min(3, Math.floor(T / 1.5));
    }
    if (id === 'prep') {
      const T = T0 % 6.6, pz = this.has.oven;
      if (pz) {
        const cr = st('crate', 'dough', x + 20, y + 30), cr2 = st('crate', 'cheese', x + 20, y + 62), bd = st('board', '', x + w * 0.5, y + h * 0.5, { prog: 0 }), ct = st('counter', '', x + w - 16, y + h * 0.5);
        const taps = [1.3, 1.75, 2.2, 2.65]; const nt = taps.filter(q => T >= q).length;
        if (T >= 1.1 && T < 2.65) { bd.item = 'dough'; bd.prog = nt * 0.26; } else if (T >= 2.65 && T < 4.0) bd.item = 'pz:'; else if (T >= 4.0 && T < 4.3) bd.item = 'pz:cheese';
        if (T >= 5.1) ct.item = 'pz:cheese';
        [cr, cr2, bd, ct].forEach(q => this.drawSt(g, q));
        if (T >= 0.5 && T < 1.1) { const u = (T - 0.5) / 0.6; this.drawItem(g, 'dough', mix(cr.x, bd.x, u), mix(cr.y, bd.y, u) - Math.sin(u * Math.PI) * 10); }
        if (T >= 3.4 && T < 4.0) { const u = (T - 3.4) / 0.6; this.drawItem(g, 'cheese', mix(cr2.x, bd.x, u), mix(cr2.y, bd.y, u) - Math.sin(u * Math.PI) * 10); }
        if (T >= 1.3 && T < 2.8) { const q = (T - 1.3) % 0.45; if (q < 0.12) for (let k = 0; k < 3; k++) { g.fillStyle = '#f0dcb0'; g.fillRect(Math.round(bd.x - 6 + k * 5), Math.round(bd.y - 6 - q * 40), 2, 2); } }
        const f = fpath(T, [[0, x + w * 0.5, y + h - 8], [0.5, cr.x, cr.y + 2, 1], [1.2, bd.x, bd.y + 2], [1.3, bd.x, bd.y + 2, 1], [1.75, bd.x, bd.y + 2, 1], [2.2, bd.x, bd.y + 2, 1], [2.65, bd.x, bd.y + 2, 1], [3.2, cr2.x, cr2.y + 2, 1], [4.0, bd.x, bd.y + 2], [4.3, bd.x, bd.y + 2, 1], [5.1, ct.x, ct.y + 2, 1], [6.6, ct.x, ct.y + 2]]);
        if (T >= 4.3 && T < 5.1) this.drawItem(g, 'pz:cheese', f[0] + 6, f[1] - 8);
        if (T >= 1.3 && T < 2.65) drawText(g, 'ROLL x' + nt, bd.x, bd.y - 22, GOLD, { align: 'center', outline: INK });
        this.pop(g, 'PASS!', ct.x, ct.y - 14, (T - 5.15) / 1.3, MINT);
        this.finger(g, f[0], f[1], f[2]);
        return T < 1.1 ? 0 : T < 2.9 ? 1 : T < 4.2 ? 2 : 3;
      }
      const cr = st('crate', 'onion', x + 20, y + 34), bd = st('board', '', x + w * 0.5, y + h * 0.5, { prog: 0 }), ct = st('counter', '', x + w - 16, y + h * 0.5);
      const taps = [1.4, 1.9, 2.4]; const nt = taps.filter(q => T >= q).length;
      if (T >= 1.1 && T < 2.4) { bd.item = 'onion'; bd.prog = nt * 0.34; } else if (T >= 2.4 && T < 3.4) bd.item = 'onion*'; if (T >= 4.4) ct.item = 'onion*';
      [cr, bd, ct].forEach(q => this.drawSt(g, q));
      if (T >= 0.5 && T < 1.1) { const u = (T - 0.5) / 0.6; this.drawItem(g, 'onion', mix(cr.x, bd.x, u), mix(cr.y, bd.y, u) - Math.sin(u * Math.PI) * 10); }
      const f = fpath(T, [[0, x + w * 0.5, y + h - 8], [0.5, cr.x, cr.y + 2, 1], [1.3, bd.x, bd.y + 2], [1.4, bd.x, bd.y + 2, 1], [1.9, bd.x, bd.y + 2, 1], [2.4, bd.x, bd.y + 2, 1], [3.4, bd.x, bd.y + 2, 1], [4.4, ct.x, ct.y + 2, 1], [6.6, ct.x, ct.y + 2]]);
      if (T >= 3.4 && T < 4.4) this.drawItem(g, 'onion*', f[0] + 6, f[1] - 8);
      if (T >= 1.4 && T < 2.4) drawText(g, 'CHOP x' + nt, bd.x, bd.y - 22, GOLD, { align: 'center', outline: INK });
      this.pop(g, 'PASS!', ct.x, ct.y - 14, (T - 4.45) / 1.3, MINT); this.finger(g, f[0], f[1], f[2]);
      return T < 1.1 ? 0 : T < 2.6 ? 1 : T < 4.4 ? 2 : 3;
    }
    if (id === 'line') {
      const T = T0 % 6.6;
      if (this.has.oven) {
        const ct = st('counter', '', x + 16, y + h * 0.5, { item: T < 0.5 ? 'pz:cheese' : null }), ov = st('oven', '', x + w * 0.5, y + h * 0.42, { pan: [], t: 0, fire: false }), win = st('window', '', x + w - 14, y + h * 0.5);
        const ck = this.cookT(ov), bt = this.burnT(ov); if (T >= 1.2 && T < 3.3) { ov.pan = ['pz:cheese']; ov.t = T < 2.8 ? (T - 1.2) / 1.6 * ck : ck + (T - 2.8) / 1.0 * (bt - ck) * 0.45; }
        [ct, ov, win].forEach(q => this.drawSt(g, q));
        const f = fpath(T, [[0, x + w * 0.5, y + h - 8], [0.5, ct.x, ct.y + 2, 1], [1.2, ov.x, ov.y + 2, 1], [3.3, ov.x, ov.y + 2, 1], [4.1, win.x, win.y + 2, 1], [6.6, win.x, win.y + 2]]);
        if (T >= 0.5 && T < 1.2) this.drawItem(g, 'pz:cheese', f[0] + 6, f[1] - 8); if (T >= 3.3 && T < 4.1) this.drawItem(g, 'PZ:cheese', f[0] + 6, f[1] - 8);
        if (T >= 2.8 && T < 3.3) drawText(g, 'NOW!', ov.x, ov.y - 34, MINT, { align: 'center', outline: INK });
        if (T >= 4.1) { this.pop(g, '+$14', win.x, win.y - 26, (T - 4.1) / 1.6); const u = (T - 4.1) / 0.7; if (u < 1) for (let k = 0; k < 5; k++) { g.drawImage(icon('coin', GOLD, '#fff6c0'), Math.round(win.x - 6 + Math.cos(k * 1.3) * u * 18), Math.round(win.y - 12 - u * 22 + k * 2 + u * u * 20)); } if (T < 4.25) { g.globalAlpha = 0.5; g.fillStyle = '#ffffff'; g.fillRect(x, y, w, h); g.globalAlpha = 1; } }
        this.finger(g, f[0], f[1], f[2]);
        return T < 1.2 ? 0 : T < 2.8 ? 1 : T < 4.0 ? 2 : 3;
      }
      const ct = st('counter', '', x + 16, y + h * 0.3, { item: T < 0.5 ? 'meatball' : T >= 3.0 ? null : 'bread' }), stv = st('stove', '', x + w * 0.45, y + h * 0.36, { pan: [], t: 0, fire: false }), pl = st('plates', '', x + 18, y + h * 0.78), win = st('window', '', x + w - 14, y + h * 0.5);
      const ck = this.cookT(stv); if (T >= 1.0 && T < 3.0) { stv.pan = ['meatball']; stv.t = Math.min(ck * 1.1, (T - 1.0) / 1.0 * ck); }
      [ct, stv, pl, win].forEach(q => this.drawSt(g, q));
      const f = fpath(T, [[0, x + w * 0.5, y + h - 8], [0.5, ct.x, ct.y + 2, 1], [1.0, stv.x, stv.y + 2, 1], [2.0, pl.x, pl.y + 2, 1], [3.0, stv.x, stv.y + 2, 1], [3.6, ct.x, ct.y + 2, 1], [4.4, win.x, win.y + 2, 1], [6.6, win.x, win.y + 2]]);
      const held = T >= 0.5 && T < 1.0 ? 'meatball' : T >= 2.0 && T < 3.0 ? 'plate:' : T >= 3.0 && T < 3.6 ? 'plate:meatball' : T >= 3.6 && T < 4.4 ? 'plate:bread+meatball' : null; if (held) this.drawItem(g, held, f[0] + 6, f[1] - 8);
      if (T >= 4.4) this.pop(g, '+$13', win.x, win.y - 26, (T - 4.4) / 1.6);
      this.finger(g, f[0], f[1], f[2]);
      return T < 1.0 ? 0 : T < 3.0 ? 1 : T < 4.4 ? 2 : 3;
    }
    if (id === 'fire') {
      const tap = this.has.tap, P2 = tap ? 8 : 5.4, T = T0 % P2;
      const stv = st('stove', '', x + w * 0.3, y + h * 0.42, { pan: ['meatball'], t: 0, fire: false }), ex = st('ext', '', x + w * 0.3 + 34, y + h * 0.8, { here: !(T >= 3.4 && T < 4.2) }), tp = tap ? st('tap', '', x + w * 0.76, y + h * 0.42, { pour: 0, by: -1 }) : null;
      const fT = this.fireT(stv); if (T < 3.0) stv.t = T / 3.0 * fT; else if (T < 4.2) { stv.fire = true; stv.t = fT; } else { stv.pan = []; }
      if (tp && T >= 5.2 && T < 6.9) { tp.by = 0; tp.pour = (T - 5.2) / 1.7 * 0.86; }
      [stv, ex, tp].forEach(q => q && this.drawSt(g, q));
      const keys = [[0, x + w * 0.5, y + h - 8], [3.4, ex.x, ex.y + 2, 1], [4.2, stv.x, stv.y + 2, 1]]; if (tap) keys.push([5.2, tp.x, tp.y + 2, 1], [6.9, tp.x, tp.y + 2, 1], [8, tp.x, tp.y + 2]); else keys.push([5.4, stv.x, stv.y + 2]);
      const f = fpath(T, keys);
      if (T >= 3.4 && T < 4.2) this.drawItem(g, 'ext', f[0] + 6, f[1] - 6);
      if (T >= 4.2 && T < 5.0) { const u = (T - 4.2) / 0.8; g.globalAlpha = 1 - u; for (let k = 0; k < 8; k++) disc(g, stv.x + Math.cos(k * 0.8) * u * 16, stv.y - 4 + Math.sin(k * 0.8) * u * 10, 3, '#ffffff'); g.globalAlpha = 1; this.pop(g, 'FIRE OUT!', stv.x, stv.y - 22, u, MINT); }
      if (T < 3.0) { const u = T / 3.0 * fT, ck = this.cookT(stv), bt = this.burnT(stv); drawText(g, u < ck ? 'COOKING' : u < bt ? 'DONE!' : 'BURNING!', stv.x, stv.y - 32, u < ck ? SKY : u < bt ? GOLD : RED, { align: 'center', outline: INK }); }
      if (tap && T >= 6.9) { this.drawItem(g, 'beer', f[0] + 6, f[1] - 8); this.pop(g, 'PERFECT POUR', tp.x, tp.y - 24, (T - 6.9) / 1.1, MINT); }
      this.finger(g, f[0], f[1], f[2]);
      return T < 3.0 ? 0 : T < 5.0 ? 1 : (tap ? 2 : 1);
    }
    // tickets
    const T = T0 % 7, tw = Math.min(66, Math.floor((w - 12) / 2) - 2);
    const tA = { id: 1, r: this.SH.menu[0], life: Math.max(2, 50 - T * 9), max: 50, who: 'BIG SAL' }, tB = { id: 2, r: this.SH.menu[Math.min(1, this.SH.menu.length - 1)], life: 40, max: 50, who: 'TWO COPS ON BREAK' };
    g.fillStyle = '#1a1220'; g.fillRect(x, y, w, 40);
    this.drawTicket(g, tA, x + 4, y + 3, tw, T);
    if (T < 2.5) this.drawTicket(g, tB, x + 8 + tw, y + 3, tw, T); else { const u = (T - 2.5) / 0.8; if (u < 1) { g.globalAlpha = 1 - u; this.drawTicket(g, tB, x + 8 + tw + u * 30, y + 3 - u * 10, tw, T); g.globalAlpha = 1; } }
    if (T >= 2.5 && T < 3.6) { drawText(g, 'PAID', x + 8 + tw + tw / 2, y + 14, RED, { align: 'center', scale: 2, outline: CREAM }); }
    if (T >= 1.5 && T < 2.5) { g.globalAlpha = 0.6 + Math.sin(this.t * 12) * 0.3; g.fillStyle = RED; g.fillRect(x + 4, y + 35, tw, 2); g.globalAlpha = 1; drawText(g, 'HURRY!', x + 4 + tw / 2, y + 42, RED, { align: 'center', outline: INK }); }
    const sk = T < 2.5 ? 1 : T < 4 ? 2 : 3; if (T >= 2.5) drawText(g, 'STREAK x' + sk, x + w - 6, y + 44, GOLD, { align: 'right', outline: INK });
    // clean pass: a counter slot glowing while it is fresh
    const ct = { type: 'counter', x: Math.round(x + w * 0.5), y: Math.round(y + h - 26), item: T >= 4 && T < 5.2 ? 'pz:cheese' : null }; this.drawSt(g, ct);
    if (T >= 4 && T < 5.2) { g.globalAlpha = 0.5 + Math.sin(this.t * 14) * 0.4; ring(g, ct.x, ct.y, 11, MINT); g.globalAlpha = 1; }
    if (T >= 5.2) this.pop(g, 'CLEAN PASS +$2', ct.x, ct.y - 14, (T - 5.2) / 1.6, MINT);
    // the gold arrow you can follow
    this.arrow(g, x + 18, y + h - 22, 'GRAB');
    return T < 1.5 ? 0 : T < 2.5 ? 1 : T < 4 ? 2 : T < 5.6 ? 3 : 4;
  };

  // ------------------------------------------------------------------ station art (shared by the kitchen and the tutorial demos)
  P.drawSt = function (g, st) {
    const x = st.x, y = st.y, t = this.animT || this.t, R = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
    if (st.type === 'crate') { const nw = st.newT > 0; if (nw) { g.globalAlpha = clamp(st.newT, 0, 1); R(GOLD, -12, -10, 24, 20); g.globalAlpha = 1; } R(INK, -10, -8, 20, 16); R('#9a6a42', -9, -7, 18, 14); R('#7a5030', -9, -3, 18, 1); R('#7a5030', -9, 2, 18, 1); R('#b8865a', -9, -7, 18, 1); R('#5a3a22', -9, 6, 18, 1); this.drawItem(g, st.k, x, y - 2 - (nw && st.newT > 0.9 ? Math.round((st.newT - 0.9) * 20) : 0)); if (SP_ITEMS[st.k]) drawText(g, SP_ITEMS[st.k][2] || '', x, y + 9, nw && Math.floor(t * 8) % 2 ? '#c84a1a' : '#5a3a28', { align: 'center' }); return; }
    if (st.type === 'board') { R(INK, -12, -7, 24, 15); R('#d8b880', -11, -6, 22, 13); R('#c8a468', -9, -3, 16, 1); R('#c8a468', -7, 2, 14, 1); R('#e8cc98', -11, -6, 22, 1); R('#a8885a', 8, -4, 2, 2);
      const raw = st.item && (CHOP.has(st.item) || st.item === 'dough'); if (raw) { R('#c8c8d8', 11, -6, 2, 8); R('#5a3a28', 11, 2, 2, 4); }
      this.drawItem(g, st.item, x, y);
      if (raw) { box(g, x - 11, y - 13, 22, 3); g.fillStyle = GOLD; g.fillRect(x - 11, y - 13, Math.round(22 * st.prog), 3); drawText(g, st.item === 'dough' ? 'ROLL' : 'CHOP', x, y + 9, '#6a4a38', { align: 'center' }); }
      return; }
    if (st.type === 'counter') { R(INK, -9, -8, 18, 16); R('#a8a8b8', -8, -7, 16, 14); R('#d0d0e0', -8, -7, 16, 2); R('#8a8a9a', -8, 5, 16, 2); this.drawItem(g, st.item, x, y); return; }
    if (st.pan) {
      if (st.type === 'oven') { // brick pizza oven: arch mouth, live fire inside
        R(INK, -16, -12, 32, 23); R('#8a3a2a', -15, -11, 30, 21); g.fillStyle = '#6a2a1e'; for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) g.fillRect(x - 15 + c * 6 + (r % 2) * 3, y - 11 + r * 4, 1, 3); for (let r = 1; r < 5; r++) R('#6a2a1e', -15, -11 + r * 4, 30, 1);
        R('#1a0e0e', -10, -5, 20, 12); R('#1a0e0e', -8, -7, 16, 2); const glow = st.fire ? 1 : 0.55 + Math.sin(t * 7) * 0.12 + Math.sin(t * 17) * 0.06; g.globalAlpha = glow; R('#ff7a2a', -9, 3, 18, 3); R('#ffc04a', -6, 4, 3, 2); R('#ffc04a', 2, 4, 4, 2); g.globalAlpha = 1; R('#b8b8c8', -12, 8, 24, 2);
      } else if (st.type === 'fryer') { R(INK, -13, -10, 26, 21); R('#6a6a7a', -12, -9, 24, 19); R('#8a8a9a', -12, -9, 24, 2); R('#c8a040', -9, -5, 18, 11); if (st.pan.length) { g.fillStyle = '#fff6c0'; for (let k = 0; k < 6; k++) g.fillRect(x - 8 + ((k * 5 + Math.floor(t * 9)) % 16), y - 4 + (k % 3) * 3, 1, 1); } R('#3a3a4a', -2, -12, 4, 3);
      } else { R(INK, -13, -10, 26, 21); R('#4a4a5a', -12, -9, 24, 19); R('#6a6a7a', -12, -9, 24, 2); disc(g, x, y, 8, '#2a2a34'); ring(g, x, y, 7, '#5a5a66');
        if (st.pan.length && !st.fire) { g.globalAlpha = 0.7 + Math.sin(t * 13) * 0.2; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.fillStyle = k % 2 ? '#5aa8ff' : '#ff9a3a'; g.fillRect(Math.round(x + Math.cos(a) * 8), Math.round(y + Math.sin(a) * 6), 2, 2); } g.globalAlpha = 1; disc(g, x, y, 6, '#2a2228'); R('#3a3a44', 6, -1, 7, 2); } }
      if (!st.pan.length && !st.fire) drawText(g, st.type === 'oven' ? 'OVEN' : st.type === 'fryer' ? 'FRYER' : 'STOVE', x, y + 12, '#6a4a38', { align: 'center' });
      if (st.pan.length && !st.fire) { const ck = this.cookT(st), bt = this.burnT(st); this.drawItem(g, st.t >= bt ? 'burnt' : st.type === 'oven' && st.t >= ck ? 'PZ:' + st.pan[0].slice(3) : st.pan[0], x, y + (st.type === 'oven' ? 1 : 0));
        box(g, x - 12, y - 17, 24, 4); const col = st.t >= bt ? '#2a2228' : st.t >= ck + (bt - ck) * 0.5 ? '#ff6a6a' : st.t >= ck ? GOLD : SKY; g.fillStyle = col; g.fillRect(x - 12, y - 17, Math.round(24 * (st.t >= ck ? clamp((st.t - ck) / (bt - ck), 0, 1) : st.t / ck)), 4);
        if (st.t >= ck && st.t < bt) { const hot = st.t > ck + (bt - ck) * 0.5; drawText(g, hot && Math.floor(t * 6) % 2 ? 'PULL!' : 'DONE', x, y - 27, hot ? RED : GOLD, { align: 'center', outline: INK }); }
        if (st.t >= bt) drawText(g, 'BURNT', x, y - 27, '#c8b8d0', { align: 'center', outline: INK }); }
      if (st.fire) { g.globalAlpha = 0.25 + Math.sin(t * 10) * 0.08; disc(g, x, y - 6, 16, '#ff7a2a'); g.globalAlpha = 1; for (let k = 0; k < 8; k++) { const fx = x - 12 + k * 3, h = 9 + Math.round(Math.abs(Math.sin(t * 9 + k * 1.7)) * 12); g.fillStyle = '#e84a3a'; g.fillRect(fx, y - h + 4, 3, h); g.fillStyle = '#ffd75e'; g.fillRect(fx + 1, y - h + 7, 1, h - 5); } if (Math.floor(t * 4) % 2) drawText(g, 'FIRE!', x, y - 30, RED, { align: 'center', outline: INK }); }
      return; }
    if (st.type === 'tap') { R(INK, -10, -14, 20, 24); R('#6a4a38', -9, -13, 18, 22); R('#8a6a50', -9, -13, 18, 2); R('#e8b040', -6, -16, 2, 5); R('#e8b040', 3, -16, 2, 5); R('#c8c8d8', -2, -12, 4, 6);
      if (st.by >= 0) { const u = clamp(st.pour, 0, 1.05); R(INK, -5, -4, 10, 12); R('#3a3040', -4, -3, 8, 10); const fh = Math.round(10 * Math.min(1, u)); R('#e8b040', -4, 7 - fh, 8, fh); R('#ffffff', -4, 6 - fh, 8, 2); g.fillStyle = '#e8b040'; g.fillRect(x - 1, y - 6, 2, 3);
        // the gold zone (0.7..1.0) as a bracket beside the glass: stop while the foam line is inside it
        const zy0 = y + 7 - 10, zy1 = y + 7 - 7; g.fillStyle = INK; g.fillRect(x + 6, zy0 - 1, 4, zy1 - zy0 + 3); g.fillStyle = GOLD; g.fillRect(x + 7, zy0, 2, zy1 - zy0 + 1); const inG = u >= 0.7 && u <= 1; drawText(g, inG ? 'NOW!' : u > 1 ? 'FOAM!' : 'POUR...', x, y + 12, inG ? '#2a8a3a' : u > 1 ? RED : '#6a4a38', { align: 'center' }); }
      else drawText(g, 'TAP', x, y + 12, '#6a4a38', { align: 'center' }); return; }
    if (st.type === 'shelf') { R(INK, -12, -8, 24, 16); R('#b8b8c8', -11, -7, 22, 14); R('#d8d8e8', -11, -7, 22, 2); R('#9a9aaa', -11, 5, 22, 2); this.drawItem(g, st.item, x, y); if (!st.item) drawText(g, 'PLATE', x, y + 9, '#6a4a38', { align: 'center' }); return; }
    if (st.type === 'plates') { R(INK, -8, 5, 16, 3); for (let k = 0; k < 4; k++) { disc(g, x, y - k * 2, 6, INK); disc(g, x, y - k * 2, 5, '#fff6e0'); } drawText(g, 'PLATES', x, y + 9, '#6a4a38', { align: 'center' }); return; }
    if (st.type === 'window') { // pickup window: the dining room behind it, the crowd, the bell on the sill
      R(INK, -12, -21, 24, 42); R('#7a4a2a', -11, -20, 22, 40); R('#2a1a2a', -9, -18, 18, 24); g.globalAlpha = 0.35; R('#ffb05a', -9, -18, 18, 6); g.globalAlpha = 1;
      const cheer = this.cheerT > 0, cols = ['#d8a880', '#8a5a3a', '#f0c8a0', '#b8865a'], hair = ['#2a2228', '#c8a040', '#6a3a2a', '#1a1220'];
      for (let k = 0; k < 3; k++) { const hx = x - 6 + k * 6, jump = cheer ? Math.round(Math.abs(Math.sin(t * 12 + k * 1.3)) * 3) : Math.round(Math.sin(t * 2 + k) * 0.6), hy = y - 6 - jump; g.fillStyle = INK; g.fillRect(hx - 3, hy - 3, 6, 9); g.fillStyle = cols[(k + (this.served || 0)) % 4]; g.fillRect(hx - 2, hy - 2, 4, 4); g.fillStyle = hair[(k * 3 + (this.served || 0)) % 4]; g.fillRect(hx - 2, hy - 3, 4, 2); g.fillStyle = ['#c84a3a', '#5aa8ff', '#7ab85a'][k]; g.fillRect(hx - 2, hy + 2, 4, 4); if (cheer) { g.fillStyle = cols[(k + (this.served || 0)) % 4]; g.fillRect(hx - 4, hy - 4 + (k % 2), 1, 3); g.fillRect(hx + 3, hy - 4 + ((k + 1) % 2), 1, 3); } }
      R('#ffe8a8', -11, 6, 22, 14); R('#d8a83a', -11, 17, 22, 3); R('#c8c8d8', 4, 7, 5, 3); R('#8a8a9a', 6, 6, 1, 1); drawText(g, 'UP', x - 3, y + 9, '#6a3a28', { align: 'center' });
      if (this.flashT > 0 && Math.abs((this.flashX || 0) - x) < 4) { g.globalAlpha = this.flashT * 3; R('#ffffff', -12, -21, 24, 42); g.globalAlpha = 1; } return; }
    if (st.type === 'ext') { R('#8a8a9a', -4, -10, 9, 2); if (st.here) this.drawItem(g, 'ext', x, y); else { g.globalAlpha = 0.5; R('#e84a4a', -2, -6, 5, 8); g.globalAlpha = 1; } return; }
    if (st.type === 'trash') { R(INK, -6, -7, 12, 14); R('#6a7a8a', -5, -6, 10, 12); R('#8a9aaa', -7, -8, 14, 3); R('#5a6a7a', -2, -2, 1, 7); R('#5a6a7a', 1, -2, 1, 7); }
  };
  P.drawTicket = function (g, tk, x, y, tw, t) {
    const R2 = this.rec(tk); if (!R2) return; const u = tk.life / tk.max, prac = tk.life > 900, urgent = !prac && u < 0.25 && Math.floor(t * 4) % 2;
    const held = this.C && this.C[this.me] && this.C[this.me].held, match = held && keyOf(held) === recKey(R2);
    const sx = urgent ? Math.round(Math.sin(t * 40)) : 0; x += sx;
    g.fillStyle = match ? MINT : INK; g.fillRect(x - 1, y - 1, tw + 2, 35); g.fillStyle = urgent ? '#ffd8d0' : '#fff6e0'; g.fillRect(x, y, tw, 33); g.fillStyle = '#8a8a9a'; g.fillRect(x + tw / 2 - 3, y - 2, 6, 3);
    const nm = R2.name.toUpperCase(), L = wrapText(nm, tw - 4), two = L.length <= 2 && L.every(l => textWidth(l) <= tw - 4);
    if (two) { drawText(g, L[0], x + 2, y + 1, INK); if (L[1]) drawText(g, L[1], x + 2, y + 9, INK); }
    else { const full = textWidth(nm), span = full - (tw - 4), ph = (t * 14 + tk.id * 7) % (span * 2 + 40), off = Math.round(clamp(ph - 20, 0, span) - clamp(ph - span - 40, 0, span)); g.save(); g.beginPath(); g.rect(x + 1, y, tw - 2, 9); g.clip(); drawText(g, nm, x + 2 - off, y + 1, INK); g.restore(); }
    if (!two || L.length < 2) drawText(g, fitText(R2.tag + ' ' + R2.price.replace(/^(Small|Cup|1 pc|8 pcs) /, ''), tw - 4), x + 2, y + 9, '#8a7a6a');
    if (R2.kind === 'pizza') { const n = R2.top.length, step = Math.min(13, Math.floor((tw - 26) / Math.max(1, n - 1 + 0.6))); this.drawItem(g, 'pz:', x + 9, y + 23); R2.top.forEach((p, q) => this.drawItem(g, CHOP.has(p) ? p + '*' : p, x + 23 + q * step, y + 23)); }
    else { const n = R2.parts.length, step = Math.min(13, Math.floor((tw - 14) / Math.max(1, n - 0.4))); R2.parts.map(p => CHOP.has(p) ? p + '*' : p).forEach((p, q) => this.drawItem(g, p, x + 8 + q * step, y + 23)); }
    if (prac) { g.fillStyle = '#5a8a5a'; g.fillRect(x, y + 31, tw, 2); }
    else { g.fillStyle = u > 0.5 ? SKY : u > 0.25 ? GOLD : '#ff6a6a'; g.fillRect(x, y + 31, Math.round(tw * u), 2); }
  };
  P.arrow = function (g, x, y, label) {
    const b = Math.round(Math.sin((this.animT || this.t) * 7) * 2.5); x = Math.round(x); const ay = Math.round(y) - 16 - b;
    g.fillStyle = INK; for (let k = 0; k < 6; k++) g.fillRect(x - 6 + k, ay + k - 1, 13 - k * 2, 2); g.fillRect(x - 3, ay - 7, 7, 7);
    g.fillStyle = GOLD; for (let k = 0; k < 5; k++) g.fillRect(x - 5 + k, ay + k, 11 - k * 2, 1); g.fillRect(x - 2, ay - 6, 5, 6);
    if (label) drawText(g, label, clamp(x, (this.safe ? this.safe.l : 0) + 4 + textWidth(label) / 2, this.VW - (this.safe ? this.safe.r : 0) - 4 - textWidth(label) / 2), ay - 16, GOLD, { align: 'center', outline: INK });
  };

  // ------------------------------------------------------------------ waves
  const secNames = (ids) => [...new Set(ids.map(k => SP_MENU[k] && SP_MENU[k].sub).filter(Boolean))];
  const nice = (a) => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' & ' + a[a.length - 1];
  const mkWaves = (SH) => { // Jim t158u: doors open on the simple dishes, the rush brings the mains, last call is the whole menu
    const m = SH.menu || [], w = SH.w && SH.w.length === 3 ? SH.w : [m.slice(0, Math.ceil(m.length / 3)), m.slice(Math.ceil(m.length / 3), Math.ceil(m.length * 2 / 3)), m.slice(Math.ceil(m.length * 2 / 3))];
    const rush = w[1].concat(w[1], w[0]), all = w[0].concat(w[1], w[2], w[2]); // the new dishes come up more often
    const short = (ids) => ids.slice(0, 3).map(k => SP_MENU[k].name).join(', ');
    if (SH.id === 'story') return [
      { at: 0, name: 'DOORS OPEN', sub: 'Starters & sides: ' + short(w[0]) + '.', menu: w[0], gap: 1.0, life: 1.15, g: 0 },
      { at: 40, name: 'THE DINNER RUSH', sub: 'Pizzas & grinders hit the rail. Faster!', menu: rush, gap: 0.8, g: 1 },
      { at: 92, name: 'LAST CALL', sub: 'The whole menu, in pairs. TIPS x2!', menu: all, gap: 0.74, pairs: 0.35, tip: 2, g: 2 }];
    if (SH.endless) return [
      { at: 0, name: 'DOORS OPEN', sub: 'Three walkouts and Gus closes early.', menu: m, g: 0 },
      { at: 50, name: 'THE RUSH', sub: 'It only gets busier from here.', menu: m, gap: 0.92, g: 1 },
      { at: 130, name: 'NO END IN SIGHT', sub: 'TIPS x1.5. Hold the line!', menu: m, gap: 0.86, tip: 1.5, g: 2 }];
    const d = SH.dur, s0 = nice(secNames(w[0])), s1 = nice(secNames(w[1]));
    return [
      { at: 0, name: 'DOORS OPEN', sub: (s0 ? s0 + ': ' : '') + short(w[0]) + '.', menu: w[0], gap: 1.0, life: 1.1, g: 0 },
      { at: Math.round(d * 0.3), name: 'THE RUSH', sub: 'More of the menu: ' + short(w[1]) + '...', menu: rush, gap: 0.8, g: 1 },
      { at: Math.round(d * 0.74), name: 'LAST CALL', sub: 'Everything on the menu. TIPS x2!', menu: all, gap: 0.72, pairs: 0.3, tip: 2, g: 2 }];
  };
  // ------------------------------------------------------------------ the pantry: 12 crate slots, restocked as tickets need them
  P.openNeeds = function () { const n = new Set(); for (const t of this.tix) dishNeeds(this.rec(t)).forEach(x => n.add(x)); return n; };
  P.restock = function (needs) { // returns true if every ingredient in `needs` is (now) on a crate
    const crates = this.all('crate'), keep = this.openNeeds(); needs.forEach(x => keep.add(x)); const miss = needs.filter(x => this.idx(x) < 0);
    const free = crates.filter(j => !keep.has(this.S[j].k) && !this.C.some(c => c.go === j && c.walk)); if (miss.length > free.length) return false;
    free.sort((a, b) => (this.S[a].used || 0) - (this.S[b].used || 0)); miss.forEach((x, q) => { const st = this.S[free[q]]; st.k = x; st.newT = 1.2; st.used = this.simT || 0; });
    if (miss.length && this.stage === 'shift') this.emit('restock', { n: miss.length }); return true; };
  P.panTops = function (n) { // the "N Toppings" pan pizzas: N toppings from the menu's own list, favouring what's already stocked
    const stocked = PAN_TOPS.filter(x => this.idx(x) >= 0), rest = PAN_TOPS.filter(x => this.idx(x) < 0), out = [];
    const take = (arr) => { while (arr.length && out.length < n) out.push(arr.splice(Math.floor(this.rnd() * arr.length), 1)[0]); };
    take(stocked.slice()); take(rest.slice()); return ['cheese', ...out]; };

  // ------------------------------------------------------------------ host sim: stages (practice > doors > shift), waves, events
  P.sim = function (dt, ins) {
    const SH = this.SH; this.stageT += dt; this.simT += dt;
    for (const i of [0, 1]) { const C = this.C[i]; const evs = (ins[i] && ins[i].ev || []).slice(); if (this.botBoth && i === this.me) evs.push(...this.aiFor(i, dt).ev);
      for (const e of evs) if (e[0] === 'g') { const j = +e.slice(1); if (!this.S[j] || !this.reach(i, this.S[j])) continue; const [tx, ty] = this.tgt(i, j); if (C.go === j && Math.hypot(C.x - tx, C.y - ty) < 4) { if (C.arr) this.interact(i, j); } else { C.go = j; C.arr = false; } }
      if (C.go >= 0) { const [tx, ty] = this.tgt(i, C.go); const dx = tx - C.x, dy = ty - C.y, d = Math.hypot(dx, dy); if (d > 1.5) { const sp = 140 * dt; C.x += dx / d * Math.min(sp, d); C.y += dy / d * Math.min(sp, d); C.walk = true; } else { C.walk = false; if (!C.arr) { C.arr = true; this.interact(i, C.go); } } } }
    this.S.forEach((s, j) => { if (s.pan && s.pan.length && !s.fire) { const was = s.t; s.t += dt; if (was < this.cookT(s) && s.t >= this.cookT(s)) this.emit('ding', { j }); if (s.t >= this.fireT(s)) { s.fire = true; this.fires++; this.shakeT = 0.4; this.yell = { s: 'THIS! IS! SPARTAINTS! (FIRE!!)', t: 2 }; this.emit('fire', { x: s.x, y: s.y }); if (SH.mod === 3) this.score = Math.max(0, this.score - 20); } }
      if (s.type === 'tap' && s.by >= 0) { s.pour += dt * 0.42; if (s.pour > 1.05) { this.C[s.by].held = this.C[s.by].held || 'foam'; s.by = -1; s.pour = 0; this.yell = { s: 'FOAM PARTY.', t: 1.2, q: '"Is that a beer or a cloud?"' }; Audio.sfx('splash'); } } });
    for (const j in this.handT) if (this.simT - this.handT[j].t > 2) delete this.handT[j];
    if (this.stage === 'prac') { if (this.pracDone || this.stageT > 55) { this.stage = 'doors'; this.stageT = 0; this.tix = []; this.emit('doors', { ok: this.pracDone ? 1 : 0 }); } return; }
    if (this.stage === 'doors') { if (this.stageT > 2.6) this.openDoors(); return; }
    if (this.stage !== 'shift') return;
    const W = this.waves; while (this.wave + 1 < W.length && this.pt >= W[this.wave + 1].at) { this.wave++; this.tipMul = W[this.wave].tip || 1; this.emit('wave', { n: this.wave }); }
    const wv = W[Math.max(0, this.wave)] || {};
    this.nextTix -= dt; const maxT = SH.endless ? 5 : 4;
    if (this.nextTix <= 0 && this.tix.length < maxT && this.pt < this.dur - 12) { const okS = this.spawnW(wv); if (okS && (SH.mod === 2 || (wv.pairs && this.rnd() < wv.pairs)) && this.tix.length < maxT) this.spawnW(wv); const gp = SH.gap * (wv.gap || 1) * (SH.mod === 4 ? 1.3 : 1) * (SH.endless ? Math.max(0.45, 1 - this.pt / 300) : 1); this.nextTix = okS ? gp * (0.75 + this.rnd() * 0.5) : 1.2; if (this.tix.length === 1 && this.pt < 3) this.nextTix = 4; }
    for (const t of this.tix) t.life -= dt;
    const ex = this.tix.filter(t => t.life <= 0); if (ex.length) { this.expired += ex.length; this.streak = 0; this.score = Math.max(0, this.score - 10 * ex.length * (SH.mod === 3 ? 2 : 1)); this.yell = { s: ex[0].who + ' LEFT.', t: 1.8, q: SP_WALK[Math.floor(this.rnd() * SP_WALK.length)] }; for (const t of ex) this.emit('walk', { id: t.id }); } this.tix = this.tix.filter(t => t.life > 0);
    if (this.pt >= this.dur || (SH.endless && this.expired >= 3)) this.endShift();
  };
  P.spawnW = function (wv) { const SH = this.SH; const pool = (wv.menu && wv.menu.length ? wv.menu : SH.menu).filter(k => SP_MENU[k]);
    const order = pool.slice(); for (let q = order.length - 1; q > 0; q--) { const z = Math.floor(this.rnd() * (q + 1)); [order[q], order[z]] = [order[z], order[q]]; }
    if (SH.mod === 1) { const wi = order.indexOf('wings'); if (wi > 0 && this.rnd() < 0.5) order.unshift(order.splice(wi, 1)[0]); }
    for (const r of order) { const D = SP_MENU[r], top = D.pan ? this.panTops(D.pan) : null, R2 = top ? { ...D, top } : D;
      if (!this.restock(dishNeeds(R2))) continue; // the pantry is full of what open tickets need: try another dish
      const life = SH.life * (wv.life || 1) * clamp(0.72 + this.work(R2) * 0.08, 0.8, 1.45) * (SH.mod === 4 ? 1.25 : 1) * (SH.endless ? Math.max(0.6, 1 - this.pt / 600) : 1);
      const t = { id: this.tixId++, r, life, max: life, who: SP_FOLKS[Math.floor(this.rnd() * SP_FOLKS.length)] }; if (top) t.top = top; this.tix.push(t); this.seen = this.seen || {}; this.seen[r] = 1; Audio.sfx('bell'); return true; }
    return false; };
  P.spawn = function () { this.spawnW(this.waves[Math.max(0, this.wave)] || {}); };
  P.starsFor = function (sc) { const S = this.SH.stars; return sc >= S[2] ? 3 : sc >= S[1] ? 2 : sc >= S[0] ? 1 : 0; };
  P.endShift = function () {
    const SH = this.SH, sc = this.score, stars = this.starsFor(sc); this.stars = stars;
    const SPp = this.app.progress.spart || { best: {}, stars: {} }, pb = (SPp.best || {})[SH.id] || 0, idx = SP_SHIFTS.findIndex(x => x.id === SH.id), nxt = idx >= 0 && idx < SP_SHIFTS.length - 1 && !SP_SHIFTS[idx + 1].daily && !SP_SHIFTS[idx + 1].endless ? SP_SHIFTS[idx + 1] : null, wasLocked = nxt && !spUnlocked(this.app.progress, nxt.id), opens = stars >= 1 && wasLocked ? 'NOW OPEN: ' + nxt.name.toUpperCase() + (SH.id === 'happy' ? ', DAILY SPECIAL & ENDLESS RUSH' : '') + '!' : '';
    const gus = ['You are both fired. You are also hired. Come back Tuesday.', 'Food was technically food. I\'ll allow it.', 'Good shift! Take a Bada-Bing home.', 'BEST NIGHT IN SPARTAINTS HISTORY. I am crying into the marinara.'][stars], nb = SH.id !== 'story' && sc > pb && pb > 0;
    this.finish({ title: (stars ? stars + (stars > 1 ? ' STARS' : ' STAR') : 'NO STARS') + '  -  $' + sc + (nb ? '  NEW BEST!' : ''), opens: opens ? '  ' + opens : '', text: SH.name + ': ' + this.served + ' orders up, ' + this.expired + ' walkouts, best streak ' + this.best + ', ' + this.passes + ' clean passes' + (this.fires ? ', ' + this.fires + ' fire' + (this.fires > 1 ? 's' : '') : '') + '. Gus: "' + gus + '"' + (opens ? '  ' + opens : ''),
      stars, score: sc, shift: SH.id, served: this.served, expired: this.expired, best: this.best, passes: this.passes, fires: this.fires, prepN: this.prepN, lineN: this.lineN, gus, nb: nb ? 1 : 0, practiced: 1, dishes: Object.keys(this.dishOK || {}) });
  };
  P.skipNow = function () { // HOLD TO SKIP: a fair, complete result from where the shift stands
    if (this.phase === 'done') return; const sc = this.stage === 'shift' ? this.score : 0;
    this.finish2({ title: 'Skipped, together.', text: 'You both held SKIP. Gus waves you out with a box of Bada-Bings: "Go home, you two. Same time next Saturday." It still counts.', skipped: true, stars: this.stage === 'shift' ? this.starsFor(sc) : 0, score: sc, shift: this.SH.id, practiced: 1, dishes: Object.keys(this.dishOK || {}) });
  };
  P.interact = function (i, j) {
    const C = this.C[i], s = this.S[j], h = C.held;
    if (s.type === 'window') { this.serve(i, j); return; }
    const before = s.item, wasFire = !!s.fire;
    base.interact.call(this, i, j);
    if (s.type === 'counter') {
      if (h && !before && s.item === h && !C.held) { this.handT[j] = { by: i, t: this.simT }; if (i === 0) this.prepN++; }
      else if (before && !s.item) { const ht = this.handT[j]; if (ht && ht.by !== i && this.simT - ht.t < 2 && this.stage !== 'pre') { this.passes++; if (this.stage === 'shift') this.score += 2; this.emit('pass', { x: s.x, y: s.y }); } delete this.handT[j]; }
    }
    if (wasFire && !s.fire) this.emit('out', { x: s.x, y: s.y });
  };
  P.serve = function (i, j) {
    const C = this.C[i], s = this.S[j], h = C.held;
    if (!h || h === 'plate:' || h === 'ext') { if (i === this.me || this.botBoth) this.tip = { s: 'Bring a finished order here.', t: 1.3 }; return; }
    const ti = this.tix.findIndex(t => recKey(this.rec(t)) === keyOf(h)); C.held = null;
    if (ti < 0) { this.wrong++; this.streak = 0; this.score = Math.max(0, this.score - 5); this.yell = { s: 'NOBODY ORDERED THAT.', t: 1.4, q: '"Is this... a mozzarella stick on a grinder?"' }; this.emit('wrong', { x: s.x, y: s.y }); return; }
    const t = this.tix[ti], R = this.rec(t); this.tix.splice(ti, 1); (this.dishOK = this.dishOK || {})[t.r] = 1;
    if (this.stage === 'prac') { this.pracDone = true; this.yell = { s: R.name.toUpperCase() + ' UP!', t: 1.8, q: '"THAT is how it\'s done. Okay. For real now."' }; this.emit('sv', { x: s.x, y: s.y, v: R.$, n: 0, id: t.id, p: 1 }); return; }
    this.streak++; this.best = Math.max(this.best, this.streak);
    const tip = Math.round((Math.round(t.life / t.max * 8) + Math.min(10, (this.streak - 1) * 2) + (this.SH.mod === 2 ? 4 : 0)) * this.tipMul), v = R.$ + tip;
    this.score += v; this.served++; this.lineN++;
    this.yell = { s: fitText(R.name.toUpperCase(), 190) + ' UP! +$' + v + (this.streak > 2 ? '  STREAK x' + this.streak : ''), t: 1.4, q: SP_SERVE[Math.floor(this.rnd() * SP_SERVE.length)] };
    this.emit('sv', { x: s.x, y: s.y, v, n: this.streak, id: t.id });
    if (STREAK_CALLS[this.streak]) this.emit('streak', { n: this.streak });
  };

  // ------------------------------------------------------------------ events: the host emits, both phones feel them
  P.emit = function (k, a = {}) { const e = { i: ++this.evN, k, ...a }; this.evq.push(e); if (this.evq.length > 12) this.evq.shift(); this.onEv(e); };
  P.onEv = function (e) {
    const s = this.safe, hostSide = this.host;
    if (e.k === 'sv') {
      this.hitT = e.p ? 0.12 : 0.075; this.flashT = 0.22; this.flashX = e.x; this.flashY = e.y; this.cheerT = 1.3;
      const hx = this.VW - s.r - 14, n = clamp(3 + Math.floor(e.v / 6), 4, 10); for (let k = 0; k < n; k++) this.coins.push({ x0: e.x, y0: e.y - 10, x1: hx, y1: 6, t: -k * 0.045, d: 0.5 + (k % 3) * 0.06, sx: ((k * 37) % 50) - 25 });
      this.pops.push({ s: '+$' + e.v, x: e.x - 14, y: e.y - 26, t: 0, d: 1.3, c: GOLD, sc: 2 });
      const gx = this.tixX[e.id]; if (gx !== undefined) this.ghosts.push({ x: gx, t: 0, kind: 'paid' });
      if (hostSide) Audio.sfx('clear'); Audio.sfx('sp_ding', 1, 0.75);
      if (e.p) this.banner = { s: 'NICE!', q: 'That is the whole job. Doors open next!', t: 2.3, c: MINT };
    } else if (e.k === 'walk') { const gx = this.tixX[e.id]; this.ghosts.push({ x: gx !== undefined ? gx : s.l + 40, t: 0, kind: 'torn' }); this.vigT = 0.7; Audio.sfx('sp_tear'); Audio.sfx('error', 0.9, 0.5); }
    else if (e.k === 'fire') { this.shakeT = 0.45; this.vigT = 0.8; if (hostSide) Audio.sfx('fire'); this.gus = { s: 'FIRE! Grab the red extinguisher and tap the flames!', t: 2.8 }; }
    else if (e.k === 'out') { for (let k = 0; k < 12; k++) this.puffs.push({ x: e.x, y: e.y - 4, vx: Math.cos(k * 0.52) * 42, vy: Math.sin(k * 0.52) * 26 - 12, t: 0 }); Audio.sfx('splash'); }
    else if (e.k === 'wave') { const W = this.waves[e.n] || {}, G = WAVE_GUS[Math.min(2, W.g || 0)]; this.banner = { s: W.name, q: W.sub, t: 2.6, c: W.tip > 1 ? RED : GOLD, slam: true }; this.gus = { s: G[1][e.i % G[1].length], t: 3.2 }; Audio.sfx(W.tip > 1 ? 'sp_gong' : 'slam'); if (e.n > 0) { this.cheerT = 1.8; Audio.sfx('cheer', 1, 0.5); } }
    else if (e.k === 'streak') { if (!(this.banner && this.banner.slam && this.banner.t > 1)) this.banner = { s: STREAK_CALLS[e.n] || 'STREAK!', q: 'STREAK x' + e.n + ': bigger tips every order', t: 1.7, c: GOLD }; this.cheerT = 1.6; Audio.sfx('cheer', 1.1, 0.45); }
    else if (e.k === 'pass') { this.pops.push({ s: 'CLEAN PASS +$2', x: e.x, y: e.y - 14, t: 0, d: 1.2, c: MINT }); Audio.sfx('swap', 1.2, 0.6); }
    else if (e.k === 'doors') { this.banner = { s: 'DOORS OPEN!', q: e.ok ? 'Practice done. Now for real: here they come!' : 'Close enough. Here they come!', t: 2.4, c: GOLD, slam: true }; this.cheerT = 1.6; Audio.sfx('whistle'); Audio.sfx('cheer', 1, 0.5); }
    else if (e.k === 'prac') { this.banner = { s: 'PRACTICE', q: 'One ' + ((SP_MENU[e.r] || {}).name || 'order') + '. No clock. Follow the gold arrow.', t: 3, c: SKY }; this.gus = { s: 'Easy one first. Show me what you got.', t: 3.4 }; Audio.sfx('sp_ding', 0.8, 0.6); }
    else if (e.k === 'ding') Audio.sfx('sp_ding', 1.3, 0.4);
    else if (e.k === 'restock') { Audio.sfx('crate', 0.9, 0.5); if (!this.restockSeen) { this.restockSeen = 1; this.tip = { s: 'New crates in the pantry: the menu just changed!', t: 2.2 }; } }
    else if (e.k === 'wrong') { this.vigT = 0.4; this.pops.push({ s: 'WRONG ORDER', x: e.x, y: e.y - 26, t: 0, d: 1.1, c: RED }); }
  };
  P.pack = function () { const d = base.pack.call(this); d.push([this.stage, +this.stageT.toFixed(1), this.wave, this.tipMul, this.prac ? 1 : 0, this.passes, this.best, this.prepN, this.lineN, this.fires, Object.keys(this.handT).map(Number)], this.evq); return d; };
  P.unpack = function (d) {
    base.unpack.call(this, d); const x = d[9], ev = d[10];
    if (x) { this.stage = x[0]; this.stageT = x[1]; this.wave = x[2]; this.tipMul = x[3]; this.prac = !!x[4]; this.passes = x[5]; this.best = x[6]; this.prepN = x[7]; this.lineN = x[8]; this.fires = x[9]; this.handList = x[10] || []; }
    if (ev) for (const e of ev) if (e.i > this.evSeen) { this.evSeen = e.i; this.onEv(e); }
  };
  P.local = function (inp, dt) { const r = base.local.call(this, inp); if (inp.presses.length) this.idleT = 0; if (this.botBoth && !this.host) r.ev.push(...this.aiFor(this.me, dt || 1 / 60).ev); return r; };

  // ------------------------------------------------------------------ per-frame (both phones): fx timers, hints, steam, countdown
  P.after = function (dt) {
    for (const st of this.S) if (st.newT > 0) st.newT -= dt;
    base.after.call(this, dt);
    if (this.phase === 'intro') this.cardT += dt;
    if (this.hitT > 0) this.hitT -= dt; else this.animT += dt;
    for (const k of ['flashT', 'vigT', 'cheerT', 'bump', 'coinSfx']) if (this[k] > 0) this[k] -= dt;
    for (const k of ['banner', 'gus']) if (this[k]) { this[k].t -= dt; if (this[k].t <= 0) this[k] = null; }
    for (const c of this.coins) { c.t += dt; if (c.t >= c.d && !c.done) { c.done = true; this.bump = 0.22; if (this.coinSfx <= 0) { Audio.sfx('sp_coin', 1 + (c.sx % 5) * 0.03, 0.45); this.coinSfx = 0.08; } } }
    this.coins = this.coins.filter(c => !c.done); this.pops = this.pops.filter(p => (p.t += dt) < p.d); this.ghosts = this.ghosts.filter(q => (q.t += dt) < 0.9);
    for (const q of this.puffs) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.92; q.vy *= 0.92; } this.puffs = this.puffs.filter(q => q.t < 0.7);
    this.idleT += dt;
    if (this.phase === 'play') {
      this.hintT -= dt; if (this.hintT <= 0) { this.hintT = 0.25; this.hint = this.stage === 'doors' ? -1 : this.plan(this.me); }
      for (const s of this.S) if (s.pan && s.pan.length && !s.fire && Math.random() < dt * 5) this.parts.push({ x: s.x - 6 + Math.random() * 12, y: s.y - 9, vx: (Math.random() - 0.5) * 6, vy: -12 - Math.random() * 10, g: 0, life: 0.8, c: s.t >= this.burnT(s) ? '#5a5060' : '#f4f0ec' });
      if (this.stage === 'shift' && !this.SH.endless) { const left = Math.ceil(this.dur - this.pt); if (left <= 10 && left >= 1 && left !== this.lastTick) { this.lastTick = left; Audio.sfx(left <= 3 ? 'sp_tickhi' : 'sp_tick', 1, 0.6); if (left === 10) this.gus = { s: 'TEN SECONDS! Get it out the window!', t: 2.4 }; } }
    }
    if (this.phase === 'done' && this.res && this.res.shift && !this.res.skipped) { const n = this.res.stars || 0, beats = [0.55, 1.0, 1.35, 1.7]; this.resBeat = this.resBeat || 0; while (this.resBeat < 4 && this.doneT >= beats[this.resBeat]) { const b = this.resBeat++; if (b === 0) Audio.sfx('stamp'); else if (b <= n) Audio.sfx('sp_star', 0.9 + b * 0.12, 0.8); if (b === n && n >= 2) Audio.sfx('cheer', 1, 0.55); } }
  };

  // ------------------------------------------------------------------ hints: what to tap next, in plain words
  P.hintInfo = function (i, j) {
    const s = this.S[j], C = this.C[i], h = C.held, base2 = h ? h.replace('*', '') : null, nm = k => (SP_ITEMS[k] ? SP_ITEMS[k][0] : k).toUpperCase();
    if (!s) return ['', ''];
    if (s.fire) return h === 'ext' ? ['SPRAY!', 'Tap the flames with the extinguisher'] : ['FIRE!', 'Fire! Go put it out'];
    switch (s.type) {
      case 'crate': return ['GRAB', 'Grab ' + nm(s.k) + ' from its crate'];
      case 'board': if (!h && s.item && (CHOP.has(s.item) || s.item === 'dough')) return [s.item === 'dough' ? 'ROLL!' : 'CHOP!', (s.item === 'dough' ? 'ROLL the dough' : 'CHOP it') + ': keep tapping the board'];
        if (h && (CHOP.has(h) || h === 'dough')) return ['PUT', 'Put it on the board'];
        if (h && s.item && s.item.startsWith('pz:')) return ['TOP', 'Add ' + nm(base2) + ' to the pizza'];
        if (!h && s.item && s.item.startsWith('pz:')) return ['PICK UP', 'Pizza is built: pick it up'];
        return ['PICK UP', 'Pick it up'];
      case 'counter': return h ? (h.startsWith('plate:') ? ['ADD', 'Scoop it onto your plate'] : ['PASS', 'Set it on the pass counter for ' + this.name(1 - i)]) : ['GRAB', 'Grab it off the pass counter'];
      case 'oven': return h ? ['BAKE', 'Slide the pizza into the oven'] : s.pan.length && s.t >= this.burnT(s) ? ['CLEAR', 'Burnt! Clear the oven'] : ['PULL!', 'Pull the pizza out (empty hands)'];
      case 'stove': case 'fryer': return h && !h.startsWith('plate:') ? ['COOK', 'Cook it on the ' + (s.type === 'fryer' ? 'fryer' : 'stove')] : h ? ['SCOOP', 'Scoop it onto your plate'] : ['CLEAR', 'Burnt! Clear the pan'];
      case 'tap': return s.by === i ? ['STOP!', 'Tap again when the beer is in the GOLD'] : ['POUR', 'Pour a draft: tap the tap'];
      case 'plates': return ['PLATE', 'Grab a plate'];
      case 'shelf': return h ? ['BUILD', 'Build the order on the shelf'] : ['PICK UP', 'Pick up the plate'];
      case 'window': return ['SERVE!', 'Serve it at UP!'];
      case 'trash': return ['TOSS', 'Toss it in the trash'];
      case 'ext': return h === 'ext' ? ['HANG UP', 'Hang the extinguisher back up'] : ['GRAB!', 'Grab the extinguisher!'];
    }
    return ['', ''];
  };

  // ------------------------------------------------------------------ the kitchen
  P.buildBg = function () {
    const VW = this.VW, VH = this.VH, s = this.safe, cx = Math.round(VW / 2), top = 42, [c, g] = mkCanvas(VW, VH);
    g.fillStyle = '#1a1220'; g.fillRect(0, 0, VW, top - 4); g.fillStyle = '#5a5a6a'; g.fillRect(0, top - 6, VW, 2); g.fillStyle = '#8a8a9a'; g.fillRect(0, top - 6, VW, 1);
    // back wall: subway tile, red trim
    g.fillStyle = '#efe6d6'; g.fillRect(0, top - 4, VW, 12); g.fillStyle = '#d8ccb8'; for (let r = 0; r < 3; r++) { g.fillRect(0, top - 4 + r * 4, VW, 1); for (let x = (r % 2) * 4; x < VW; x += 8) g.fillRect(x, top - 4 + r * 4, 1, 4); }
    g.fillStyle = '#c84a3a'; g.fillRect(0, top + 8, VW, 2); g.fillStyle = '#fff6e0'; for (let x = 0; x < VW; x += 8) g.fillRect(x, top + 8, 4, 1);
    // hanging utensils (prep wall) and a pepper-string (line wall)
    for (let k = 0; k < 4; k++) { const ux = s.l + 14 + k * 9; g.fillStyle = '#8a8a9a'; g.fillRect(ux, top - 3, 1, 6); g.fillStyle = k % 2 ? '#c8c8d8' : '#a8a8b8'; g.fillRect(ux - 1, top + 3, 3, 3); }
    // floor: warm checker with wear
    for (let y = top + 10; y < VH; y += 10) for (let x = 0; x < VW; x += 10) { const odd = ((x + y) / 10) % 2; g.fillStyle = odd ? '#e8dcc4' : '#cfbfa2'; g.fillRect(x, y, 10, 10); if ((x * 7 + y * 13) % 23 === 0) { g.fillStyle = odd ? '#dccfb4' : '#c2b294'; g.fillRect(x + 3, y + 4, 2, 1); } }
    g.globalAlpha = 0.12; g.fillStyle = '#5a3a28'; g.fillRect(0, top + 10, VW, 3); g.globalAlpha = 1;
    // the pass: a steel counter down the middle
    g.fillStyle = INK; g.fillRect(cx - 10, top + 10, 20, VH - top - 10); g.fillStyle = '#9a9aaa'; g.fillRect(cx - 9, top + 10, 18, VH - top - 10); g.fillStyle = '#c8c8d8'; g.fillRect(cx - 9, top + 10, 3, VH - top - 10); g.fillStyle = '#7a7a8a'; g.fillRect(cx + 7, top + 10, 2, VH - top - 10);
    // heat-lamp light pool on the pass
    const gr = g.createLinearGradient(cx - 30, 0, cx + 30, 0); gr.addColorStop(0, 'rgba(255,160,60,0)'); gr.addColorStop(0.5, 'rgba(255,160,60,0.16)'); gr.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = gr; g.fillRect(cx - 30, top + 10, 60, VH - top - 10);
    drawText(g, 'PREP', s.l + 3, VH - s.b - 9, '#a8907a'); drawText(g, 'LINE', VW - s.r - 3, VH - s.b - 9, '#a8907a', { align: 'right' });
    return c;
  };
  P.hero2 = function (g, i, pose, x, y, flip, fps) { const set = this.app.heroSprites[this.app.chars[i]]; const fr = set[pose] || set.idle; const f = fr[Math.floor(this.animT * fps) % fr.length][flip ? 1 : 0]; g.drawImage(f, Math.round(x - f.width / 2), Math.round(y - f.height)); };
  P.drawScene = function (g) {
    const VW = this.VW, VH = this.VH, s = this.safe, cx = Math.round(VW / 2), top = 42, t = this.animT;
    if (!this.bgc || this.bgc.width !== VW || this.bgc.height !== VH) this.bgc = this.buildBg();
    g.drawImage(this.bgc, 0, 0);
    // neon sign over the pass (flickers), heat lamps, the bar TV on the line wall
    const fl = Math.sin(t * 9) + Math.sin(t * 23) > -1.55 ? 1 : 0.35; g.fillStyle = '#2a1a2a'; g.fillRect(cx - 34, top - 4, 68, 11); g.globalAlpha = fl; drawText(g, 'SPARTAINTS', cx, top - 2, RED, { align: 'center', outline: '#5a1a1a' }); g.globalAlpha = 1;
    for (const ly of [0.2, 0.5, 0.8]) { const yy = Math.round(top + 10 + (VH - top - 10) * ly) - 16; g.fillStyle = INK; g.fillRect(cx - 4, yy - 1, 8, 4); g.fillStyle = '#c84a3a'; g.fillRect(cx - 3, yy, 6, 2); g.globalAlpha = 0.6 + Math.sin(t * 3 + ly * 9) * 0.1; g.fillStyle = '#ffb04a'; g.fillRect(cx - 2, yy + 2, 4, 1); g.globalAlpha = 1; }
    { const tvx = Math.min(cx + 150, VW - s.r - 44), tvy = top - 3; g.fillStyle = INK; g.fillRect(tvx - 1, tvy - 1, 20, 10); g.fillStyle = '#2a6a3a'; g.fillRect(tvx, tvy, 18, 8); g.fillStyle = '#fff6e0'; g.fillRect(tvx + 8, tvy, 1, 8); g.fillStyle = Math.floor(t * 2) % 2 ? '#ffd75e' : '#ff6a5a'; g.fillRect(tvx + 3 + Math.floor(t * 5) % 12, tvy + 3, 2, 2); }
    // fresh hand-offs glow on the pass (CLEAN PASS window)
    const fresh = this.host ? Object.keys(this.handT).map(Number) : (this.handList || []);
    for (const st of this.S) this.drawSt(g, st);
    for (const j of fresh) { const st = this.S[j]; if (!st || !st.item) continue; g.globalAlpha = 0.45 + Math.sin(t * 14) * 0.35; ring(g, st.x, st.y, 11, MINT); g.globalAlpha = 1; }
    if (this.tapFx) { g.globalAlpha = this.tapFx.t * 3; ring(g, this.tapFx.x, this.tapFx.y, 14 - this.tapFx.t * 20, CREAM); g.globalAlpha = 1; }
    // chefs, back to front
    [0, 1].sort((a, b) => this.C[a].y - this.C[b].y).forEach(i => { const C = this.C[i];
      g.globalAlpha = 0.2; g.fillStyle = INK; g.fillRect(Math.round(C.x) - 6, Math.round(C.y) + 6, 12, 3); g.globalAlpha = 1;
      this.hero2(g, i, C.walk ? 'run' : 'idle', C.x, C.y + 8, C.go >= 0 && this.S[C.go] && this.S[C.go].x < C.x, C.walk ? 10 : 3);
      const hx = Math.round(C.x), hy = Math.round(C.y - 13); g.fillStyle = INK; g.fillRect(hx - 5, hy - 7, 11, 8); g.fillStyle = '#ffffff'; g.fillRect(hx - 4, hy - 6, 9, 6); g.fillRect(hx - 3, hy - 8, 7, 3); g.fillStyle = '#e8e0d8'; g.fillRect(hx - 4, hy - 1, 9, 1);
      if (C.held) { g.fillStyle = INK; g.globalAlpha = 0.25; g.fillRect(hx - 1, Math.round(C.y) - 26, 13, 12); g.globalAlpha = 1; this.drawItem(g, C.held, C.x + 6, C.y - 20); }
      if (i === this.me) drawText(g, 'YOU', C.x, C.y - 38 < 44 ? C.y + 12 : C.y - 38, GOLD, { align: 'center', outline: INK }); });
    // smoke puffs (fire out)
    for (const q of this.puffs) { g.globalAlpha = 1 - q.t / 0.7; disc(g, q.x, q.y, 2 + Math.round(q.t * 6), '#ffffff'); } g.globalAlpha = 1;
    this.drawRail(g); this.drawKHUD(g); this.drawHint(g); this.drawFx(g);
  };
  P.drawRail = function (g) {
    const VW = this.VW, s = this.safe, t = this.animT, x0 = s.l + 38, n = Math.max(4, this.tix.length), tw = Math.min(78, Math.floor((VW - x0 - s.r - 66) / n) - 3);
    g.fillStyle = '#8a8a9a'; g.fillRect(x0 - 4, 1, VW - x0 - s.r - 62, 1);
    this.tix.forEach((tk, k) => { const tgt = x0 + k * (tw + 3); let px = this.tixX[tk.id]; if (px === undefined) px = VW + 10; px += (tgt - px) * Math.min(1, 0.2 * 60 / 60 * 1.6); this.tixX[tk.id] = px; this.drawTicket(g, tk, Math.round(px), 2, tw, t); });
    for (const id in this.tixX) if (!this.tix.some(q => q.id === +id)) delete this.tixX[id];
    // ghosts: PAID tickets fly off, walkouts tear in two
    for (const q of this.ghosts) { const u = q.t / 0.9; g.globalAlpha = 1 - u;
      if (q.kind === 'paid') { g.fillStyle = '#fff6e0'; g.fillRect(Math.round(q.x), Math.round(2 - u * 30), tw, 33); drawText(g, 'PAID', Math.round(q.x + tw / 2), Math.round(10 - u * 30), RED, { align: 'center', scale: 2, outline: CREAM }); }
      else { g.fillStyle = '#ffd8d0'; g.fillRect(Math.round(q.x - u * 10), Math.round(2 + u * 40), Math.round(tw / 2) - 1, 33); g.fillRect(Math.round(q.x + tw / 2 + u * 10), Math.round(2 + u * 46), Math.round(tw / 2), 33); drawText(g, 'WALKED', Math.round(q.x + tw / 2), Math.round(12 + u * 30), RED, { align: 'center', outline: INK }); } }
    g.globalAlpha = 1;
  };
  P.drawKHUD = function (g) { // NOT drawHUD: main.js draws scene.drawHUD() above every overlay (cards, results)
    const VW = this.VW, VH = this.VH, s = this.safe, t = this.animT, rx = VW - s.r - 4, top = 42, SH = this.SH, stars = this.starsFor(this.score);
    const big = this.bump > 0; drawText(g, '$' + this.score, rx, big ? 1 : 3, big ? '#fff6c0' : GOLD, { align: 'right', outline: INK, scale: big ? 2 : 1 });
    for (let k = 0; k < 3; k++) g.drawImage(icon('star', k < stars ? '#ffd23a' : '#5a4a60', k < stars ? '#fff6c0' : '#3a3040'), rx - 36 + k * 12, 13);
    const left = Math.max(0, Math.ceil(this.dur - this.pt));
    const lab = this.stage === 'prac' ? 'PRACTICE' : this.stage === 'doors' || this.stage === 'pre' ? 'GET READY' : SH.endless ? 'WALKOUTS ' + this.expired + '/3' : left + 's';
    drawText(g, lab, rx, 27, this.stage === 'prac' ? SKY : (SH.endless && this.expired >= 2) || (!SH.endless && this.stage === 'shift' && left <= 10) ? RED : CREAM, { align: 'right', outline: INK });
    // bottom-left stack, clear of every station: wave, streak, clean passes
    let by = VH - s.b - 18; const bl = (txt, c, o) => { drawText(g, txt, s.l + 3, by, c, o ? { outline: INK } : undefined); by -= 9; };
    if (this.passes > 0 && this.stage === 'shift') bl('CLEAN PASSES ' + this.passes, '#4a7a4a');
    if (this.streak > 1) bl('STREAK x' + this.streak, GOLD, 1);
    if (this.stage === 'shift') { const W = this.waves[Math.max(0, this.wave)]; if (W) bl(W.name + (this.tipMul > 1 ? '  TIPS x' + this.tipMul : ''), this.tipMul > 1 ? RED : '#8a6a50', this.tipMul > 1); }
  };
  P.drawHint = function (g) {
    if (this.phase !== 'play' || this.stage === 'doors' || this.stage === 'pre') return;
    const prac = this.stage === 'prac', show = prac || this.idleT > 2.6; if (!show) return;
    const VW = this.VW, VH = this.VH, s = this.safe, cx = Math.round(VW / 2);
    let msg = '';
    if (this.hint >= 0 && this.S[this.hint]) { const st = this.S[this.hint], [verb, sent] = this.hintInfo(this.me, this.hint); this.arrow(g, st.x, st.y - (st.type === 'window' ? 14 : 4), verb); g.globalAlpha = 0.5 + Math.sin(this.animT * 8) * 0.3; ring(g, st.x, st.y, 15, GOLD); g.globalAlpha = 1; msg = sent; }
    else if (prac) msg = this.me === 1 ? 'Waiting on ' + this.name(0) + ': watch the pass counter' : this.name(1) + ' has it from here: watch the line';
    if (prac && msg) { const w = textWidth(msg) + 14, x = Math.round(cx - w / 2), y = VH - s.b - 26; g.globalAlpha = 0.9; box(g, x, y, w, 12, '#1a1220', GOLD); g.globalAlpha = 1; drawText(g, msg, cx, y + 3, CREAM, { align: 'center' }); }
  };
  P.drawFx = function (g) {
    const VW = this.VW, VH = this.VH, s = this.safe, cx = Math.round(VW / 2), t = this.animT;
    for (const c of this.coins) { if (c.t < 0) continue; const u = clamp(c.t / c.d, 0, 1), e = u * u; const x = c.x0 + (c.x1 - c.x0) * e + c.sx * Math.sin(u * Math.PI), y = c.y0 + (c.y1 - c.y0) * e - Math.sin(u * Math.PI) * 26; g.drawImage(icon('coin', GOLD, '#fff6c0'), Math.round(x - 6), Math.round(y - 6)); }
    for (const p of this.pops) { const u = p.t / p.d; g.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1; drawText(g, p.s, p.x, p.y - u * 14, p.c, { align: 'center', outline: INK, scale: p.sc && u < 0.18 ? 3 : (p.sc || 1) }); } g.globalAlpha = 1;
    // fire = pulsing red edges; walkouts flash them
    const fire = this.S.some(q => q.fire), vig = Math.max(fire ? 0.35 + Math.sin(t * 8) * 0.15 : 0, this.vigT > 0 ? this.vigT * 0.8 : 0);
    if (vig > 0) { g.globalAlpha = clamp(vig, 0, 0.7); g.fillStyle = '#e83a2a'; g.fillRect(0, 0, VW, 4); g.fillRect(0, VH - 4, VW, 4); g.fillRect(0, 0, 5, VH); g.fillRect(VW - 5, 0, 5, VH); g.globalAlpha = clamp(vig, 0, 0.7) * 0.5; g.fillRect(0, 4, VW, 3); g.fillRect(0, VH - 7, VW, 3); g.fillRect(5, 0, 4, VH); g.fillRect(VW - 9, 0, 4, VH); g.globalAlpha = 1; }
    // final ten: a spotlight closes in and a big count
    if (this.stage === 'shift' && !this.SH.endless && this.phase === 'play') { const left = this.dur - this.pt; if (left <= 10 && left > 0) { const k = 1 - left / 10; g.globalAlpha = 0.12 + k * 0.18; g.fillStyle = '#0c0812'; g.fillRect(0, 0, VW, 4 + k * 8); g.fillRect(0, VH - 4 - k * 8, VW, 4 + k * 8); g.globalAlpha = 1; const n = Math.ceil(left), fr = left - Math.floor(left); drawText(g, '' + n, cx + 30, 46, n <= 3 ? RED : GOLD, { align: 'center', scale: fr > 0.8 ? 4 : 3, outline: INK }); } }
    if (this.hitT > 0) { g.globalAlpha = 0.18; g.fillStyle = '#ffffff'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
    // announcer banner (slams in) and Gus / the guests in a callout
    if (this.banner) { const B = this.banner, age = (B.slam ? 2.6 : B.t > 2.4 ? 3 : 2.3) - B.t, a = clamp(B.t / 0.35, 0, 1), y = Math.round(42 + (VH - 42) * 0.24); g.globalAlpha = a * 0.88; g.fillStyle = '#140c1c'; g.fillRect(0, y - 4, VW, B.q ? 31 : 22); g.fillStyle = B.c; g.fillRect(0, y - 4, VW, 1); g.fillRect(0, y + (B.q ? 26 : 17), VW, 1); g.globalAlpha = a;
      drawText(g, B.s, cx, y - (B.slam && age < 0.12 ? 3 : 0), B.c, { align: 'center', scale: B.slam && age < 0.12 ? 3 : 2, outline: INK }); if (B.q) drawText(g, B.q, cx, y + 17, CREAM, { align: 'center' }); g.globalAlpha = 1; }
    const call = this.gus ? { s: this.gus.s, who: 'gus', t: this.gus.t } : (this.yell && this.yell.q ? { s: this.yell.q, head: this.yell.s, t: this.yell.t } : (this.yell ? { head: this.yell.s, t: this.yell.t } : null));
    if (call && !(this.banner && this.banner.t > 0.3)) { const y = Math.round(42 + (VH - 42) * 0.56), a = clamp(call.t / 0.3, 0, 1), maxW = Math.min(VW - s.l - s.r - 40, 300); const lines = call.s ? wrapText(call.s, maxW - (call.who ? 36 : 12)).slice(0, 2) : [];
      const head = call.head ? fitText(call.head, maxW - 12) : '', w = Math.max(lines.reduce((m, l) => Math.max(m, textWidth(l)), 0), textWidth(head)) + (call.who ? 40 : 14), h = (head ? 10 : 0) + lines.length * 9 + 7, x = Math.round(cx - w / 2);
      g.globalAlpha = a * 0.92; box(g, x, y, w, Math.max(h, call.who ? 22 : h), '#1a1220', call.who ? '#c84a3a' : '#4a3a66'); g.globalAlpha = a;
      if (call.who) { g.drawImage(gusFace(), 0, 0, 28, 28, x + 3, y + 1, 20, 20); drawText(g, 'GUS', x + 13, y + Math.max(h, 22) - 1, '#ff9a8a', { align: 'center', outline: INK }); }
      let yy = y + 4; if (head) { drawText(g, head, x + w / 2 + (call.who ? 14 : 0), yy, head.includes('FIRE') || head.includes('LEFT') || head.includes('NOBODY') ? RED : GOLD, { align: 'center' }); yy += 10; }
      for (const l of lines) { drawText(g, l, call.who ? x + 28 : x + w / 2, yy, CREAM, { align: call.who ? 'left' : 'center' }); yy += 9; } g.globalAlpha = 1; }
    if (this.tip) drawText(g, this.tip.s, cx, VH - s.b - 10, CREAM, { align: 'center', outline: INK });
  };

  // ------------------------------------------------------------------ finale: the YOU'RE HIRED card
  P.draw = function (g) {
    const r = this.res;
    if (this.phase === 'done' && r && r.shift && !r.skipped) { this.drawScene(g); for (const p of this.parts) { g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); } this.drawResults(g); return; }
    H.Duo.prototype.draw.call(this, g);
  };
  P.drawResults = function (g) {
    const VW = this.VW, VH = this.VH, s = this.safe, r = this.res, T = this.doneT, cx = Math.round(VW / 2);
    g.globalAlpha = clamp(T * 3, 0, 0.7); g.fillStyle = '#0c0812'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1;
    const w = Math.min(VW - s.l - s.r - 12, 340), h = Math.min(VH - s.t - s.b - 16, 150), x = Math.round(cx - w / 2), y = Math.round(s.t + (VH - s.t - s.b - h) / 2);
    const slide = clamp(T / 0.3, 0, 1), yy0 = Math.round(y + (1 - slide) * 30); box(g, x, yy0, w, h, '#2a1e3a', '#c84a3a');
    let yy = yy0 + 5; drawText(g, (this.SH.name || 'SHIFT').toUpperCase() + '  -  SHIFT OVER', cx, yy, '#c8b8d0', { align: 'center' }); yy += 10;
    // the stamp
    if (T >= 0.55) { const u = clamp((T - 0.55) / 0.15, 0, 1), sc = u < 1 ? 3 : 2, txt = r.stars ? 'YOU\'RE HIRED!' : 'STILL HIRED. BARELY.', tw = textWidth(txt, sc) + 10; g.fillStyle = '#c84a3a'; g.fillRect(Math.round(cx - tw / 2), yy - 2, tw, 7 * sc + 4); g.fillStyle = '#fff6e0'; g.fillRect(Math.round(cx - tw / 2) + 1, yy - 1, tw - 2, 7 * sc + 2); drawText(g, txt, cx, yy, '#c84a3a', { align: 'center', scale: sc }); }
    yy += 20;
    // stars pop in one by one
    for (let k = 0; k < 3; k++) { const on = k < (r.stars || 0) && T >= [1.0, 1.35, 1.7][k], sx = cx - 30 + k * 24, pop = on && T < [1.0, 1.35, 1.7][k] + 0.12; const ic = icon('star', on ? '#ffd23a' : '#5a4a60', on ? '#fff6c0' : '#3a3040'); g.drawImage(ic, Math.round(sx - (pop ? 9 : 6) * 1.5), yy - (pop ? 3 : 0), pop ? 27 : 18, pop ? 27 : 18); }
    yy += 22;
    const col = (lab, val, cx2, c = CREAM) => { drawText(g, lab, cx2 - 4, yy, '#a898b8', { align: 'right' }); drawText(g, '' + val, cx2 + 4, yy, c); };
    if (T >= 0.9) { const L = cx - w / 4 + 10, Rr = cx + w / 4 + 10; col('TAKE-HOME', '$' + r.score + (r.nb ? ' NEW BEST!' : ''), L, GOLD); col('ORDERS UP', r.served, Rr); yy += 10; col('BEST STREAK', 'x' + r.best, L, GOLD); col('CLEAN PASSES', r.passes, Rr, MINT); yy += 10; col('WALKOUTS', r.expired, L, r.expired ? RED : CREAM); col('FIRES', r.fires || 0, Rr, r.fires ? RED : CREAM); yy += 13; } else yy += 33;
    if (T >= 1.4) { [0, 1].forEach(i => { const fx = i === 0 ? x + 12 : cx + 8; this.face(g, i, fx, yy - 2); drawText(g, (i === 0 ? 'PREP: ' + (r.prepN || 0) + ' passed' : 'LINE: ' + (r.lineN || 0) + ' served'), fx + 16, yy, this.col(i)); }); }
    yy += 14;
    if (T >= 1.9) { const L = wrapText('Gus: "' + (r.gus || '') + '"', w - 16).slice(0, 2); for (const l of L) { drawText(g, l, cx, yy, CREAM, { align: 'center' }); yy += 9; } if (r.opens) { drawText(g, fitText(r.opens.trim(), w - 12), cx, yy, MINT, { align: 'center' }); } }
    if (T > 3) drawText(g, this.host ? 'Tap to continue' : 'Waiting for your friend...', cx, yy0 + h + 3, '#c8b8d0', { align: 'center', outline: INK });
  };
}
