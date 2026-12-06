// Boss weapons (addition A, v2 per Jim: "real guns that shoot somewhat realistically"). Boss fights only.
// Three pixel-art guns, picked per hero: AK-47 (full auto, ~10 rds/s, 30-rd mag, climbing recoil, bloom, tracers,
// ejected brass, muzzle flash, light shake), pistol (semi-auto, accurate, 12 rds) and a paintball marker (visible balls
// with a little drop, orange/green splats that stick around, 20-ball hopper).
// Tap or hold anywhere that is not a control: your hero fires toward your finger. Single-tap the gun chip to swap,
// DOUBLE-TAP it to reload (pistol fastest, AK slowest); an empty gun clicks and auto-reloads (first time shows a hint).
// Each phone simulates its own hero's rounds and reports damage to the host through boss.report (same channel as
// stomps); the partner's rounds are mirrored as cosmetic events. Rounds only count on weak spots marked 'any', so the
// stomp/punch puzzles keep their rules; hits fill a per-hero charge and every full charge is one boss hit.
import { Input } from './input.js';
import { Net } from './net.js';
import { Audio } from './audio.js';
import { drawText, textWidth } from './font.js';

// rate = seconds between rounds; hold = cadence while a finger is held (semi-autos simulate trigger pulls)
export const GUNS = {
  ak: { name: 'AK-47', auto: true, rate: 0.1, hold: 0.1, mag: 30, reload: 1.55, speed: 820, life: 0.7, g: 0, dmg: 0.11,
    spread: 0.03, bloom: 0.007, bloomMax: 0.085, kick: 0.024, kickMax: 0.17, shake: 1.2, sfx: 'ak', vol: 0.36, rsfx: 'reload_ak', brass: true, tracer: '#ffe9a0' },
  pistol: { name: 'PISTOL', auto: false, rate: 0.13, hold: 0.3, mag: 12, reload: 0.85, speed: 760, life: 0.7, g: 0, dmg: 0.3,
    spread: 0.006, bloom: 0, bloomMax: 0, kick: 0.05, kickMax: 0.05, shake: 0.7, sfx: 'pistol', vol: 0.42, rsfx: 'reload_pistol', brass: true, tracer: '#fff3c8' },
  paint: { name: 'PAINTBALL', auto: false, rate: 0.16, hold: 0.2, mag: 20, reload: 1.15, speed: 400, life: 1.3, g: 230, dmg: 0.22,
    spread: 0.02, bloom: 0, bloomMax: 0, kick: 0, kickMax: 0, shake: 0, sfx: 'paint', vol: 0.5, rsfx: 'reload_paint', brass: false },
};
export const GUN_IDS = Object.keys(GUNS);
const PAINT = [['#ff8a1e', '#ffd09a', '#c85a08'], ['#5ad04a', '#c8f5b0', '#2a8a2a']];
const MAXP = 60, MAXBRASS = 36, MAXSPLAT = 34, DTAP = 0.3;

// tiny pixel sprites, drawn column-sheared toward the aim so they tilt without blurry rotation
const SPR = {
  ak: { px: 3, py: 2, mx: 17, my: 1, rows: [
    '..............m..',
    'wwwkkkkkkkkkkkkkk',
    'wwwwkkkkmmmmmm...',
    'ww...kk..........',
    'w.....kk.........',
    '.......k.........'] },
  pistol: { px: 2, py: 1, mx: 9, my: 0, rows: [
    'kkkkkkkkm',
    'mkkkkkkk.',
    'kk.k.....',
    'kk.......'] },
  paint: { px: 3, py: 3, mx: 14, my: 3, rows: [
    '...hhhh.......',
    '...hHHh.......',
    '....mm........',
    'kkkkkkkkkkkkkk',
    'bbkkkk........',
    'b...kk........'] },
};
const SCOL = { k: '#3c3846', m: '#8a8698', w: '#a0582a', h: '#ff8a1e', H: '#ffd09a', b: '#3a7ad8' };
const SCOL_HUD = { k: '#d8d0e0', m: '#ffffff', w: '#e0904a', h: '#ff9a3a', H: '#ffe0b0', b: '#6aa8ff' };

export class BossGuns {
  constructor(sc) {
    this.sc = sc; this.shots = []; this.brass = []; this.splats = []; this.t = 0; this.aiT = 0.6; this.aiBurst = 0; this.tipT = 0;
    this.cool = [0, 0]; this.chip = [0, 0]; this.kick = [0, 0]; this.bloom = [0, 0]; this.flash = [0, 0]; this.aimA = [0, 0]; this.aimT = [0, 0];
    this.rel = [0, 0]; this.burst = [0, 0]; this.tapT = -1; this.casT = 0; this.deflS = 0; this.reloadTip = 0; this.wasHeld = false;
    const pref = (sc.app.progress && sc.app.progress.guns) || {};
    this.gun = sc.players.map(p => GUNS[pref[p.char]] ? pref[p.char] : (p.char && p.char.startsWith('sarah') ? 'pistol' : 'ak'));
    this.ammo = this.gun.map(id => GUNS[id].mag);
    Input.aims = []; this.chipBox = null;
  }
  me() { const sc = this.sc, m = sc.app.mode; return m === 'online' ? (Net.isHost ? 0 : 1) : sc.ctrl || 0; }
  ready() { const b = this.sc.boss; return b && !b.dead && b.st !== 'intro' && !this.sc.done; }
  quiet() { const sc = this.sc; return sc.titleT > 0 || (sc.app.toasts && sc.app.toasts.length) || (sc.startToasts && sc.startToasts.length); }
  cycle(slot) {
    const i = (GUN_IDS.indexOf(this.gun[slot]) + 1) % GUN_IDS.length; this.setGun(slot, GUN_IDS[i]); Audio.sfx('select');
    const P = this.sc.app.progress; if (P) { P.guns = P.guns || {}; P.guns[this.sc.players[slot].char] = this.gun[slot]; }
  }
  setGun(slot, id) { if (this.gun[slot] === id) return; this.gun[slot] = id; this.ammo[slot] = GUNS[id].mag; this.rel[slot] = 0; this.kick[slot] = 0; this.bloom[slot] = 0; }
  // start a reload (double-tap, R, auto on empty); local = this phone's hero (tell the partner)
  reload(slot, local) {
    const G = GUNS[this.gun[slot]]; if (this.rel[slot] > 0 || this.ammo[slot] >= G.mag) return false;
    this.rel[slot] = G.reload; this.kick[slot] = 0; this.bloom[slot] = 0;
    Audio.sfx(G.rsfx, 1, local ? 0.5 : 0.3);
    if (local && this.sc.app.mode === 'online') Net.send({ t: 'ev', e: 'gun', s: slot, g: this.gun[slot], r: 1 });
    return true;
  }
  muzzle(slot) {
    const p = this.sc.players[slot], S = SPR[this.gun[slot]], f = p.face || 1, a = this.tilt(slot);
    const gx = p.rx + f * 3 - (f > 0 ? S.px : S.rows[0].length - S.px), gy = p.ry - 12;
    const mx = f > 0 ? gx + S.mx : gx + S.rows[0].length - S.mx, my = gy + S.my + Math.round((S.mx - S.px) * Math.tan(a));
    return [mx, my];
  }
  tilt(slot) { const a = this.aimA[slot], f = this.sc.players[slot].face || 1; let t = f > 0 ? a : Math.PI - a; t = Math.atan2(Math.sin(t), Math.cos(t)); return Math.max(-0.75, Math.min(0.75, t)); }
  // fire one round from hero `slot` toward world point (wx, wy)
  fire(slot, wx, wy, local) {
    const sc = this.sc, p = sc.players[slot]; if (!p || p.state !== 'ok') return false;
    const id = this.gun[slot], G = GUNS[id];
    if (local) {
      if (this.rel[slot] > 0) return false;
      if (this.ammo[slot] <= 0) { Audio.sfx('dryfire', 1.1, 0.5); this.autoReload(slot); return false; }
      this.ammo[slot]--;
    }
    p.face = wx > p.rx ? 1 : -1; if (G.auto) this.burst[slot]++;
    const base = Math.atan2(wy - (p.ry - 11), wx - p.rx); this.aimA[slot] = base; this.aimT[slot] = 0.9;
    const [ox, oy] = this.muzzle(slot);
    let a = Math.atan2(wy - oy, wx - ox);
    if (G.g > 0) { const dx = Math.abs(wx - ox) || 1, dy = oy - wy, v = G.speed, gg = G.g, disc = v ** 4 - gg * (gg * dx * dx + 2 * dy * v * v); if (disc >= 0) { const th = Math.atan2(v * v - Math.sqrt(disc), gg * dx); a = wx >= ox ? -th : Math.PI + th; } }
    // recoil climbs the muzzle upward (toward -y) and the cone blooms while the trigger is held
    const up = Math.cos(a) >= 0 ? -1 : 1; a += up * this.kick[slot] + (Math.random() - 0.5) * 2 * (G.spread + this.bloom[slot]);
    this.kick[slot] = Math.min(G.kickMax, this.kick[slot] + G.kick); this.bloom[slot] = Math.min(G.bloomMax, this.bloom[slot] + G.bloom);
    if (this.shots.length > MAXP) this.shots.shift();
    const ci = (this.t * 7 | 0) % 2;
    this.shots.push({ x: ox, y: oy, px: ox, py: oy, vx: Math.cos(a) * G.speed, vy: Math.sin(a) * G.speed, life: G.life, g: G.g, gun: id, slot, mine: !!local, c: ci });
    this.flash[slot] = id === 'paint' ? 0 : 0.06;
    if (G.brass) { if (this.brass.length > MAXBRASS) this.brass.shift(); const f = p.face || 1; this.brass.push({ x: p.rx + f * 4, y: p.ry - 12, vx: -f * (40 + Math.random() * 50), vy: -110 - Math.random() * 60, life: 1.4, b: 0, mine: !!local, sp: Math.random() * 4 }); }
    const near = local || sc.app.mode === 'online';
    if (near) Audio.sfx(G.sfx, 1 + (Math.random() - 0.5) * 0.08, local ? G.vol : G.vol * 0.6);
    if (local && G.shake && slot === this.me()) sc.app.shake(G.shake);
    if (local && sc.app.mode === 'online') Net.send({ t: 'ev', e: 'gun', s: slot, g: id, x: Math.round(wx), y: Math.round(wy) });
    if (local && this.ammo[slot] === 0) this.autoReload(slot);
    return true;
  }
  autoReload(slot) {
    if (!this.reload(slot, true)) return;
    if (slot === this.me()) { const P = this.sc.app.progress; if (P) { P.stats = P.stats || {}; if (!P.stats.reloadTip) { P.stats.reloadTip = 1; this.reloadTip = 3.2; } } }
  }
  remote(m) {
    if (m.s !== 0 && m.s !== 1) return; if (GUNS[m.g]) this.setGun(m.s, m.g);
    if (m.r) { this.rel[m.s] = 0; this.ammo[m.s] = 0; this.reload(m.s, false); return; }
    this.fire(m.s, +m.x || 0, +m.y || 0, false);
  }
  onChip(a) { const cb = this.chipBox; return cb && a.x >= cb[0] - 4 && a.x <= cb[0] + cb[2] + 4 && a.y >= cb[1] - 4 && a.y <= cb[1] + cb[3] + 4; }
  step(dt) {
    const sc = this.sc; this.t += dt; this.casT -= dt; this.deflS -= dt; if (this.reloadTip > 0) this.reloadTip -= dt;
    const aims = Input.aims.splice(0), slot = this.me(), on = this.ready();
    if (on && !this.quiet()) this.tipT += dt; // tip waits for the title card and dialogue to clear
    for (const s of [0, 1]) {
      this.cool[s] -= dt; this.flash[s] -= dt; this.aimT[s] -= dt;
      if (this.rel[s] > 0) { this.rel[s] -= dt; if (this.rel[s] <= 0) { this.rel[s] = 0; this.ammo[s] = GUNS[this.gun[s]].mag; } }
      if (this.cool[s] < -0.08) { this.kick[s] = Math.max(0, this.kick[s] - dt * 0.9); this.bloom[s] = Math.max(0, this.bloom[s] - dt * 0.4); }
      if (this.cool[s] < -0.06 && this.burst[s]) { if (this.burst[s] >= 3 && (s === slot || sc.app.mode === 'online')) Audio.sfx('aktail', 1, s === slot ? 0.24 : 0.14); this.burst[s] = 0; } // the AK's echo rolls off when the trigger lets go
      if (this.aimT[s] <= 0) this.aimA[s] = (sc.players[s].face || 1) > 0 ? 0 : Math.PI;
    }
    // chip: one tap swaps (after a short wait), a second tap inside the window reloads instead
    let fireAt = null, tapped = false;
    for (const a of aims) { if (this.onChip(a)) { a.chip = true; if (this.tapT >= 0) { this.tapT = -1; this.reload(slot, true); } else this.tapT = 0; } else { fireAt = a; tapped = true; } }
    if (this.tapT >= 0) { this.tapT += dt; if (this.tapT > DTAP) { this.tapT = -1; this.cycle(slot); } }
    if (Input.keyPressed('KeyG')) this.cycle(slot);
    if (Input.keyPressed('KeyR')) this.reload(slot, true);
    let holdAt = null;
    for (const [, p] of Input.pointers) if (p.role === 'ui' && performance.now() - p.t0 > 140 && !this.onChip({ x: p.sx, y: p.sy })) { holdAt = p; break; }
    const b0 = sc.boss, barred = b0 && b0.noGun && b0.noGun(slot); // e.g. Paranoia: the flashlight holder can't shoot
    const G = GUNS[this.gun[slot]];
    if (on && !barred) {
      if (tapped && this.cool[slot] <= 0) { if (this.fire(slot, fireAt.x + (sc.aimCam ? sc.aimCam() : sc.cam).x, fireAt.y + sc.cam.y, true)) this.cool[slot] = G.rate; else this.cool[slot] = 0.25; }
      else if (holdAt && this.cool[slot] <= 0) { if (this.fire(slot, holdAt.x + (sc.aimCam ? sc.aimCam() : sc.cam).x, holdAt.y + sc.cam.y, true)) this.cool[slot] = G.hold; else this.cool[slot] = 0.35; }
      if (Input.keys.has('KeyF') && this.cool[slot] <= 0) { const t = this.aimPoint(false, slot); if (t) { this.fire(slot, t[0], t[1], true); this.cool[slot] = G.hold; } }
    }
    // solo: the partner backs you up with short bursts when a weak spot is open
    if (on && sc.app.mode === 'solo') {
      const o = 1 - slot, Go = GUNS[this.gun[o]]; this.aiT -= dt;
      if (this.aiT <= 0 && !(b0 && b0.noGun && b0.noGun(o))) {
        const t = this.aimPoint(true, o);
        if (!t) this.aiT = 0.4;
        else if (this.cool[o] <= 0) { this.fire(o, t[0], t[1] + 4, true); this.cool[o] = Go.hold; this.aiBurst++; if (this.aiBurst >= (Go.auto ? 4 : 2)) { this.aiBurst = 0; this.aiT = 1.2 + Math.random() * 0.6; } }
      }
    }
    // move + collide (substepped so fast rounds can't tunnel through small weak spots)
    const b = sc.boss, wps = b && !b.dead ? b.weakpoints() : [], hbs = b && !b.dead ? b.hurtboxes() : [];
    for (const s of this.shots) {
      s.px = s.x; s.py = s.y; s.life -= dt; if (s.life <= 0) continue;
      const n = Math.max(1, Math.ceil(Math.hypot(s.vx, s.vy) * dt / 6)), h = dt / n;
      for (let k = 0; k < n && s.life > 0; k++) {
        const ox = s.x; s.vy += s.g * h; s.x += s.vx * h; s.y += s.vy * h;
        if (b && b.split && b.wallX && (ox - b.wallX) * (s.x - b.wallX) < 0) { s.life = 0; this.impact(s, null); break; } // ch8 storm: the wall between them eats rounds
        if (sc.solidTile && sc.solidTile(Math.floor(s.x / 16), Math.floor(s.y / 16))) { s.life = 0; this.impact(s, null); break; }
        if (!b || b.dead) continue;
        let hit = false;
        for (const w of wps) { const [x, y, ww, hh, part, how] = w; if (s.x > x - 2 && s.x < x + ww + 2 && s.y > y - 2 && s.y < y + hh + 2) { hit = true; if (how === 'any') { if (s.mine) this.damage(s.slot, part); this.impact(s, b, true); } else this.deflect(s, how); break; } }
        if (!hit) for (const q of hbs) { const [x, y, ww, hh] = q; if (s.x > x && s.x < x + ww && s.y > y && s.y < y + hh) { hit = true; if (s.gun === 'paint') this.impact(s, b); else this.deflect(s); break; } }
        if (hit) s.life = 0;
      }
    }
    this.shots = this.shots.filter(s => s.life > 0);
    // brass: tumble, bounce once on the floor, then lie there a moment
    for (const c of this.brass) {
      c.life -= dt; c.sp += dt * 20; if (c.b > 1) continue;
      c.vy += 900 * dt; c.x += c.vx * dt; const ny = c.y + c.vy * dt;
      if (c.vy > 0 && sc.solidTile && sc.solidTile(Math.floor(c.x / 16), Math.floor((ny + 1) / 16))) {
        c.y = Math.floor((ny + 1) / 16) * 16 - 1; c.vy = -c.vy * 0.35; c.vx *= 0.5; c.b++;
        if (c.b === 1 && c.mine && this.casT <= 0) { this.casT = 0.09; Audio.sfx('casing', 0.95 + Math.random() * 0.15, 0.16); }
        if (Math.abs(c.vy) < 30) c.b = 2;
      } else c.y = ny;
    }
    this.brass = this.brass.filter(c => c.life > 0);
    for (const sp of this.splats) sp.life -= dt;
    this.splats = this.splats.filter(sp => sp.life > 0);
  }
  aimPoint(openOnly, slot) { const b = this.sc.boss; if (!b) return null; const own = slot != null && b.aimFor ? b.aimFor(slot) : null; const w = (own || b.weakpoints()).find(q => q[5] === 'any'); if (w) return [w[0] + w[2] / 2, w[1] + w[3] / 2]; if (openOnly) return null; const h = b.hurtboxes()[0]; return h ? [h[0] + h[2] / 2, h[1] + h[3] / 2] : [b.x, b.y - 20]; }
  damage(slot, part) {
    const G = GUNS[this.gun[slot]]; this.chip[slot] += G.dmg;
    if (this.chip[slot] >= 1) { const b = this.sc.boss; if (b.inv > 0) { this.chip[slot] = 0.99; return; } this.chip[slot] -= 1; b._who = b.id === 'paranoia' ? slot : this.sc.players[slot].char; b.report('shot', part); }
  }
  impact(s, b, good) {
    const sc = this.sc;
    if (s.gun === 'paint') {
      if (this.splats.length > MAXSPLAT) this.splats.shift();
      const sp = { x: s.x, y: s.y, c: s.c, life: b ? 3.5 : 9, r: 2 + Math.random() * 2, seed: Math.random() * 100 | 0 };
      if (b) { sp.b = b; sp.ox = s.x - b.x; sp.oy = s.y - b.y; }
      this.splats.push(sp); if (s.mine) Audio.sfx('splat', 1.2 + Math.random() * 0.2, 0.32);
    } else { sc.fx.burst('hitspark', s.x, s.y); if (!b) sc.fx.burst('dust', s.x, s.y); }
    if (good && s.mine && s.gun !== 'paint') Audio.sfx('bosshit', 1.5, 0.25);
  }
  deflect(s, how) {
    const sc = this.sc; if (s.gun === 'paint') { this.impact(s, sc.boss); } else sc.fx.burst('hitspark', s.x, s.y);
    if (s.mine) { if (this.deflS <= 0 && s.gun !== 'paint') { this.deflS = 0.18; Audio.sfx('zap', 1.7 + Math.random() * 0.3, 0.22); } if (how && !this.deflTip) { this.deflTip = how; this.deflT = 2.2; } }
  }
  drawGun(g, id, x, y, f, tilt, pal) {
    pal = pal || SCOL;
    const S = SPR[id], w = S.rows[0].length, tn = Math.tan(tilt);
    for (let r = 0; r < S.rows.length; r++) { const row = S.rows[r]; for (let i = 0; i < w; i++) { const ch = row[i]; if (ch === '.') continue; const col = f > 0 ? i : w - 1 - i; g.fillStyle = pal[ch]; g.fillRect(x + col, y + r + Math.round((i - S.px) * tn), 1, 1); } }
  }
  draw(g, cx, cy) {
    const sc = this.sc;
    // splats under everything else: a blot plus a few drips
    for (const sp of this.splats) {
      const x = Math.round((sp.b ? sp.b.x + sp.ox : sp.x) - cx), y = Math.round((sp.b ? sp.b.y + sp.oy : sp.y) - cy), P = PAINT[sp.c], r = Math.round(sp.r);
      g.globalAlpha = Math.min(1, sp.life / 1.2);
      g.fillStyle = P[2]; g.fillRect(x - r - 1, y - r + 1, r * 2 + 3, r * 2 - 1);
      g.fillStyle = P[0]; g.fillRect(x - r, y - r, r * 2 + 1, r * 2 + 1);
      for (let k = 0; k < 4; k++) { const a = (sp.seed + k * 97) % 628 / 100, d = r + 2; g.fillRect(x + Math.round(Math.cos(a) * d), y + Math.round(Math.sin(a) * d), 1 + (k & 1), 1); }
      g.fillStyle = P[1]; g.fillRect(x - r + 1, y - r + 1, 1, 1);
      g.globalAlpha = 1;
    }
    for (const c of this.brass) { const x = Math.round(c.x - cx), y = Math.round(c.y - cy); g.globalAlpha = Math.min(1, c.life * 2); g.fillStyle = '#d8a83a'; if ((c.sp | 0) % 2) g.fillRect(x, y, 2, 1); else g.fillRect(x, y - 1, 1, 2); g.fillStyle = '#fff0a0'; g.fillRect(x, y, 1, 1); g.globalAlpha = 1; }
    for (const s of this.shots) {
      const x = Math.round(s.x - cx), y = Math.round(s.y - cy);
      if (s.gun === 'paint') { const P = PAINT[s.c]; g.fillStyle = '#1a1220'; g.fillRect(x - 2, y - 1, 5, 3); g.fillRect(x - 1, y - 2, 3, 5); g.fillStyle = P[0]; g.fillRect(x - 1, y - 1, 3, 3); g.fillStyle = P[1]; g.fillRect(x - 1, y - 1, 1, 1); continue; }
      // tracer: a short bright streak behind the round
      const G = GUNS[s.gun], sp = Math.hypot(s.vx, s.vy) || 1, ux = s.vx / sp, uy = s.vy / sp, len = s.gun === 'ak' ? 12 : 8;
      g.fillStyle = G.tracer; g.globalAlpha = 0.45; for (let k = len; k > 3; k -= 2) g.fillRect(Math.round(x - ux * k), Math.round(y - uy * k), 1, 1);
      g.globalAlpha = 1; g.fillStyle = '#ffffff'; g.fillRect(Math.round(x - ux * 2), Math.round(y - uy * 2), 1, 1); g.fillRect(x, y, 1, 1); g.fillStyle = G.tracer; g.fillRect(Math.round(x - ux), Math.round(y - uy), 1, 1);
    }
  }
  // cached outlined sprite per gun / facing / tilt step (keeps the hero guns readable and cheap at 60fps)
  gunImg(id, f, tilt) {
    const q = Math.round(tilt * 10), key = id + f + q; this.imgs = this.imgs || new Map(); let c = this.imgs.get(key);
    if (!c) {
      const S = SPR[id], w = S.rows[0].length; c = document.createElement('canvas'); c.width = w + 2; c.height = S.rows.length + 14; const x = c.getContext('2d');
      const t = q / 10; this.drawGun(x, id, 1, 6, f, t, null);
      const d = x.getImageData(0, 0, c.width, c.height), a = d.data, o = new Uint8ClampedArray(a);
      for (let yy = 0; yy < c.height; yy++) for (let xx = 0; xx < c.width; xx++) { const i = (yy * c.width + xx) * 4; if (a[i + 3]) continue; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = xx + dx, Y = yy + dy; if (X < 0 || Y < 0 || X >= c.width || Y >= c.height) continue; if (a[(Y * c.width + X) * 4 + 3]) { o[i] = 26; o[i + 1] = 18; o[i + 2] = 32; o[i + 3] = 255; break; } } }
      d.data.set(o); x.putImageData(d, 0, 0); this.imgs.set(key, c);
    }
    return c;
  }
  // drawn after the players so the gun sits in their hands, with the muzzle flash
  drawArms(g, cx, cy) {
    const sc = this.sc;
    // the heroes' guns, tilted toward where they last aimed
    for (const s of [0, 1]) {
      const p = sc.players[s]; if (!p || p.state !== 'ok') continue;
      const b = sc.boss; if (b && b.noGun && b.noGun(s)) continue;
      const S = SPR[this.gun[s]], f = p.face || 1, w = S.rows[0].length, tilt = this.rel[s] > 0 ? 0.6 : this.tilt(s);
      const gx = Math.round(p.rx - cx + f * 3 - (f > 0 ? S.px : w - S.px)), gy = Math.round(p.ry - cy - 12 + (this.rel[s] > 0 ? 2 : 0));
      g.drawImage(this.gunImg(this.gun[s], f, tilt), gx - 1, gy - 6);
      if (this.flash[s] > 0) { const [mx, my] = this.muzzle(s), x = Math.round(mx - cx), y = Math.round(my - cy); g.fillStyle = '#fff6c8'; g.fillRect(x - 1 + f, y - 1, 3, 3); g.fillStyle = '#ffb030'; g.fillRect(x + f * 3, y, 3, 1); g.fillRect(x + f, y - 3, 1, 2); g.fillRect(x + f, y + 2, 1, 2); g.fillRect(x + f * 5, y, 2, 1); }
    }
  }
  drawHud(g, VW, VH, safe) {
    const slot = this.me(), id = this.gun[slot], G = GUNS[id], w = this.chipW || (this.chipW = 25 + Math.max(...GUN_IDS.map(k => textWidth(GUNS[k].name)))), h = 20, x = Math.round(VW - safe.r - w - 4), y = Math.round(safe.t + 23); // under the pause / connection badge row
    this.chipBox = [x, y, w, h];
    g.fillStyle = '#1a1220'; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = '#3a2a4a'; g.fillRect(x, y, w, h);
    const ch = Math.min(1, this.chip[slot]); g.fillStyle = '#ffd75e'; g.globalAlpha = 0.35; g.fillRect(x, y + h - 2, Math.round(w * ch), 2); g.globalAlpha = 1;
    this.drawGun(g, id, x + 3, y + 7, 1, 0, SCOL_HUD);
    drawText(g, G.name, x + w - 3, y + 2, '#fff6e0', { align: 'right', outline: '#1a1220' });
    const rl = this.rel[slot];
    if (rl > 0) { const k = 1 - rl / G.reload; g.fillStyle = '#1a1220'; g.fillRect(x + w - 33, y + 13, 30, 3); g.fillStyle = '#9ae0ff'; g.fillRect(x + w - 33, y + 13, Math.round(30 * k), 3); }
    else { const a = this.ammo[slot]; drawText(g, a + '/' + G.mag, x + w - 3, y + 11, a === 0 ? '#ff6a5a' : a <= G.mag / 4 ? '#ffd75e' : '#c8f5b0', { align: 'right', outline: '#1a1220' }); }
    const tipOn = this.ready() && !this.quiet();
    if (tipOn && this.reloadTip > 0) { g.globalAlpha = Math.min(1, this.reloadTip * 2); drawText(g, 'DOUBLE-TAP THE GUN TO RELOAD', x + w, y + h + 6, '#9ae0ff', { align: 'right', outline: '#1a1220' }); g.globalAlpha = 1; }
    else if (tipOn && this.tipT > 0 && this.tipT < 7) { g.globalAlpha = Math.min(1, 7 - this.tipT, this.tipT * 3); drawText(g, 'TAP OR HOLD TO SHOOT', x + w, y + h + 6, '#ffd75e', { align: 'right', outline: '#1a1220' }); drawText(g, 'TAP GUN: SWAP  2X TAP: RELOAD', x + w, y + h + 16, '#fff6e0', { align: 'right', outline: '#1a1220' }); g.globalAlpha = 1; }
    else if (this.deflT > 0) { this.deflT -= 1 / 60; drawText(g, this.deflTip === 'stomp' ? 'Too tough - STOMP that spot!' : 'Too tough - PUNCH that spot!', x + w, y + h + 6, '#ffd75e', { align: 'right', outline: '#1a1220' }); if (this.deflT <= 0) this.deflTip = null; }
  }
}
