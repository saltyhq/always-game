// DOWN THE PRESERVE, 2D side-scrolling race (Jim's minis push): one red tandem kayak, side view, racing Austin & Alex to the
// walking bridge. Each phone paddles its own side (James front-left, Sarah back-right): a stroke is speed, strokes TOGETHER are
// a surge, and a surge right before a log or rock hops the nose over it. Paddle one side too much and the boat wobbles.
// Rapids push and rock you; Gary the turtle (and friends) would like you to hop, not bonk. Never a fail: you always reach the bridge.
import { Audio } from './audio.js';
import { drawText, textWidth } from './font.js';
import { clamp, rng, hashStr } from './util.js';

export const KAYAK = { END: 3000, BASE: 22, STROKE: 6, SYNC: 15, MAXV: 92, WIN: 0.3, HOP: 70 };
export function kayakCourse() {
  const r = rng(hashStr('preserve-kayak-2d')), obs = [], rapids = [[900, 1200], [2050, 2350]];
  for (let d = 320; d < KAYAK.END - 180; d += 150 + r() * 110) { const u = r(); obs.push({ d: Math.round(d), k: u < 0.22 ? 'turtle' : u < 0.6 ? 'log' : 'rock' }); }
  return { obs, rapids };
}
export function makeKayak(Duo, H) {
  const { box, disc, INK, CREAM, GOLD } = H;
  const LINES = [[200, 'austin', 'Race you to the bridge, lovebirds!'], [700, 'alex', 'Surge TOGETHER over the logs. Don\'t bonk Gary.'], [880, 'austin', 'Rapids! Paddle both sides or you\'ll wobble!'], [1450, 'alex', 'That\'s Gary on the left. Respect Gary.'], [1900, 'austin', 'James, your paddling is... a choice.'], [2450, 'alex', 'Sarah\'s carrying this boat. Literally.'], [2800, 'austin', 'Bridge! Last one there jumps first!']];
  return class Kayak2D extends Duo {
    init() { const C = kayakCourse(); this.obs = C.obs; this.rapids = C.rapids; this.end = KAYAK.END; this.d = 0; this.v = 30; this.tilt = 0; this.syncs = 0; this.bumps = 0; this.turtles = 0; this.hops = 0;
      this.lastS = [-9, -9]; this.hit = new Set(); this.say = null; this.npcSay = null; this.sayI = 0; this.a = 20; this.av = 50; this.wob = 0; this.myStroke = 0; this.lastSync = -9; this.hopFor = -1; this.hopFrom = 0; }
    inRapids(d = this.d) { return this.rapids.some(([a, b]) => d >= a && d < b); }
    next() { return this.obs.find(o => o.d > this.d - 6 && !this.hit.has(o.d)); }
    local(inp) { const ev = []; if (inp.n) { ev.push('s'); Audio.sfx('paddle', this.me ? 1.1 : 0.95); this.myStroke = 0.3; } return { n: inp.n, ev }; }
    // practice partner: steady strokes on its side, joins your stroke for a surge when something's coming, eases off a wobble
    ai(dt) { const th = this.them; this.aiT = (this.aiT || 0) + dt; const o = this.next(), near = o && o.d - this.d < KAYAK.HOP + 10 && o.d - this.d > 0;
      const human = this.pt - this.lastS[this.me]; const side = th === 0 ? -1 : 1;
      if (near && human < 0.12 && this.pt - this.lastS[th] > KAYAK.WIN) { this.aiT = 0; return { ev: ['s'] }; } // join the surge
      if (this.tilt * side > 0.6) return { ev: [] }; // don't tip it further
      if (this.aiT > (this.bot ? 0.42 : 0.5 + Math.random() * 0.15)) { this.aiT = 0; return { ev: ['s'] }; } return { ev: [] }; }
    sim(dt, ins) {
      for (const i of [0, 1]) for (const e of ins[i].ev || []) if (e === 's') { const side = i === 0 ? -1 : 1; const sync = this.pt - this.lastS[1 - i] < KAYAK.WIN && this.lastS[1 - i] > this.lastSync; this.lastS[i] = this.pt;
        if (sync) { this.lastSync = this.pt; this.v = Math.min(KAYAK.MAXV, this.v + KAYAK.SYNC); this.tilt *= 0.3; this.syncs++; this.say = { s: 'IN SYNC!', t: 0.6, k: 'sync' }; const o = this.next(); if (o && o.d - this.d < KAYAK.HOP && o.d - this.d > -4) { this.hopFor = o.d; this.hopFrom = this.d; } }
        else { this.v = Math.min(KAYAK.MAXV - 20, this.v + KAYAK.STROKE); this.tilt += side * (this.inRapids() ? 0.32 : 0.25); }
        if (i !== this.me) Audio.sfx('paddle', 1.05); }
      const rap = this.inRapids(); if (rap) { this.tilt += Math.sin(this.pt * 5.3) * dt * 0.9; }
      this.tilt *= Math.pow(0.6, dt); if (Math.abs(this.tilt) > 1) { this.tilt = 0; this.v *= 0.5; this.wob = 1; this.shakeT = 0.3; Audio.sfx('splash1', 1, 0.6); this.say = { s: this.tilt > 0 ? 'Whoa! Other side!' : 'Whoa! WHOA!', t: 1.2 }; this.bumps++; }
      this.v += ((rap ? KAYAK.BASE + 18 : KAYAK.BASE) - this.v) * dt * 0.9; this.d += this.v * dt; if (this.wob > 0) this.wob -= dt;
      for (const o of this.obs) if (!this.hit.has(o.d) && this.d >= o.d - 4 && this.d < o.d + 10) { this.hit.add(o.d);
        if (this.hopFor === o.d) { this.hops++; Audio.sfx('splash1', 1.3, 0.35); if (o.k === 'turtle') this.say = { s: 'Sorry Gary!', t: 1.2 }; }
        else { this.v *= 0.4; this.shakeT = 0.25; this.bumps++; if (o.k === 'turtle') { this.turtles++; Audio.sfx('bite2'); this.say = { s: 'GARY! Sorry!', t: 1.4 }; } else { Audio.sfx('crate'); this.say = { s: o.k === 'log' ? 'BONK.' : 'Ow. Rock.', t: 1 }; } } }
      // Austin & Alex: a strong steady pace with a soft rubber band, so it's a race to the end
      const gap = this.a - this.d; const tgt = 54 + clamp(-gap, -120, 160) * 0.1; this.av += (tgt - this.av) * dt * 0.8; this.a += this.av * dt;
      while (this.sayI < LINES.length && this.d > LINES[this.sayI][0]) { this.npcSay = { who: LINES[this.sayI][1], s: LINES[this.sayI][2], t: 3.2 }; this.sayI++; }
      if (this.d >= this.end) { const won = this.d >= this.a; this.finish({ title: won ? 'Beat them to the bridge!' : 'Photo finish (they say).', text: this.syncs + ' strokes in sync, ' + this.hops + ' hops, ' + this.bumps + ' bonks' + (this.turtles ? ', and ' + this.turtles + ' very offended turtle' + (this.turtles > 1 ? 's' : '') : '') + '. ' + (won ? 'Austin demands a rematch.' : 'Austin says it was close. It was not.'), key: this.def.key, winner: won ? 'us' : 'them' }); }
    }
    after(dt) { if (this.say) { this.say.t -= dt; if (this.say.t <= 0) this.say = null; } if (this.npcSay) { this.npcSay.t -= dt; if (this.npcSay.t <= 0) this.npcSay = null; } if (this.myStroke) this.myStroke = Math.max(0, this.myStroke - dt);
      if (!this.host && this.phase === 'play') { this.d += this.v * dt; this.a += this.av * dt; } }
    pack() { return [Math.round(this.d * 10) / 10, Math.round(this.v), +this.tilt.toFixed(2), this.syncs, this.bumps, this.turtles, this.hops, [...this.hit].join(','), this.say ? [this.say.s, this.say.k || ''] : 0, this.npcSay ? [this.npcSay.who, this.npcSay.s] : 0, Math.round(this.a), Math.round(this.av), +(this.pt - this.lastS[0]).toFixed(2), +(this.pt - this.lastS[1]).toFixed(2), this.hopFor, Math.round(this.hopFrom)]; }
    unpack(d) { if (!d.length) return; if (Math.abs(this.d - d[0]) > 6) this.d = d[0]; else this.d += (d[0] - this.d) * 0.3; this.v = d[1]; this.tilt = d[2]; if (d[4] > this.bumps) this.shakeT = 0.25; this.syncs = d[3]; this.bumps = d[4]; this.turtles = d[5]; this.hops = d[6];
      this.hit = new Set(String(d[7] || '').split(',').filter(Boolean).map(Number)); if (d[8] && (!this.say || this.say.s !== d[8][0])) this.say = { s: d[8][0], k: d[8][1], t: 1 }; if (d[9] && (!this.npcSay || this.npcSay.s !== d[9][1])) this.npcSay = { who: d[9][0], s: d[9][1], t: 3.2 };
      this.a = d[10]; this.av = d[11]; this.lastS = [this.pt - d[12], this.pt - d[13]]; this.hopFor = d[14]; this.hopFrom = d[15]; }
    drawScene(g) {
      const VW = this.VW, VH = this.VH, t = this.t, s = this.safe, wy = Math.round(VH * 0.64), cam = this.d - VW * 0.36; const X = (d) => Math.round(d - cam);
      // sky + far hills + tree line (parallax)
      g.fillStyle = '#8ad0f0'; g.fillRect(0, 0, VW, wy); g.fillStyle = '#b8e4f8'; g.fillRect(0, Math.round(wy * 0.55), VW, Math.round(wy * 0.45));
      g.fillStyle = '#fff6e0'; for (let i = 0; i < 4; i++) { const cx = ((i * 140 - cam * 0.08) % (VW + 80) + VW + 80) % (VW + 80) - 40; g.fillRect(Math.round(cx), 18 + i * 9, 30, 5); g.fillRect(Math.round(cx) + 6, 15 + i * 9, 16, 3); }
      g.fillStyle = '#6aa868'; for (let x = 0; x < VW; x += 2) { const h = 22 + Math.sin((x + cam * 0.2) * 0.02) * 10 + Math.sin((x + cam * 0.2) * 0.05) * 4; g.fillRect(x, Math.round(wy - 18 - h), 2, Math.round(h)); }
      for (let k = -1; k < VW / 22 + 2; k++) { const base = Math.floor(cam * 0.5 / 22) + k, x = Math.round(base * 22 - cam * 0.5), h = 16 + (base * 7919 % 9); g.fillStyle = '#3a7a42'; g.fillRect(x, wy - 12 - h, 14, h); g.fillStyle = '#4a9a4e'; g.fillRect(x + 2, wy - 14 - h, 10, 4); g.fillStyle = '#5a3a28'; g.fillRect(x + 6, wy - 12, 2, 6); }
      g.fillStyle = '#c8b888'; g.fillRect(0, wy - 6, VW, 6); // far bank
      // water
      const rap = this.inRapids(); g.fillStyle = rap ? '#4a8ac8' : '#3a7ab0'; g.fillRect(0, wy, VW, VH - wy); g.fillStyle = '#5a9ad0'; for (let y = wy + 3; y < VH; y += 5) for (let x = ((y * 7 - Math.floor(cam * (1 + (y - wy) / 40))) % 23 + 23) % 23 - 23; x < VW; x += 23) g.fillRect(x, y, 8, 1);
      for (const [a, b] of this.rapids) { const x0 = X(a), x1 = X(b); if (x1 < 0 || x0 > VW) continue; g.fillStyle = '#e8f6ff'; for (let x = Math.max(0, x0); x < Math.min(VW, x1); x += 6) { const yy = wy + 8 + ((x * 13 + Math.floor(t * 20)) % 14); g.fillRect(x, yy, 3, 1); } if (x0 > 0 && x0 < VW) drawText(g, 'RAPIDS', x0, wy + 2, '#e8f6ff', { outline: INK }); }
      // Austin & Alex (far lane, on the water behind us)
      this.drawBoat(g, X(this.a), wy + 9, '#ffd75e', ['austin', 'alex'], 0.85, 0, t);
      if (this.npcSay) { const w = Math.min(VW - s.l - s.r - 8, textWidth((this.npcSay.who === 'austin' ? 'AUSTIN: ' : 'ALEX: ') + this.npcSay.s) + 10), tx = clamp(X(this.a), s.l + 4 + w / 2, VW - s.r - 4 - w / 2); const by = s.t + 38; box(g, Math.round(tx - w / 2), by, Math.round(w), 13, '#fff6e0', '#e8dcc4'); drawText(g, (this.npcSay.who === 'austin' ? 'AUSTIN: ' : 'ALEX: ') + this.npcSay.s, tx, by + 3, INK, { align: 'center' }); }
      // obstacles (our lane)
      const ly = wy + 22; for (const o of this.obs) { const x = X(o.d); if (x < -30 || x > VW + 30) continue; const h = this.hit.has(o.d), near = !h && o.d - this.d < KAYAK.HOP && o.d - this.d > 0;
        if (o.k === 'log') { g.fillStyle = INK; g.fillRect(x - 13, ly - 5, 26, 7); g.fillStyle = '#6a4630'; g.fillRect(x - 12, ly - 4, 24, 5); g.fillStyle = '#c8a070'; g.fillRect(x + 10, ly - 4, 2, 5); }
        else if (o.k === 'rock') { disc(g, x, ly - 2, 7, INK); disc(g, x, ly - 2, 6, '#6a6a78'); disc(g, x - 2, ly - 4, 3, '#8a8a98'); }
        else { disc(g, x, ly - 1, 6, INK); disc(g, x, ly - 1, 5, '#5a8a4a'); g.fillStyle = '#7ab05a'; g.fillRect(x + 4, ly - 6, 4, 3); g.fillStyle = INK; g.fillRect(x + 6, ly - 5, 1, 1); if (Math.floor(t * 2) % 3 === 0 && !h) drawText(g, 'Gary', x, ly - 16, '#c8f0c0', { align: 'center', outline: INK }); }
        g.fillStyle = '#e8f6ff'; g.fillRect(x - 12, ly + 2, 24, 1);
        if (near) { const k = 1 - (o.d - this.d) / KAYAK.HOP; drawText(g, 'TOGETHER!', x, ly + 8 + Math.round(Math.sin(t * 12) * 1), k > 0.5 ? GOLD : CREAM, { align: 'center', outline: INK }); } }
      // our boat
      const hk = this.hopFor >= 0 ? (this.d - this.hopFrom) / Math.max(1, this.hopFor + 14 - this.hopFrom) : 2, hy = hk >= 0 && hk <= 1 ? Math.round(Math.sin(hk * Math.PI) * 14) : 0, wob = this.wob > 0 ? Math.round(Math.sin(t * 30) * 2) : 0;
      this.drawBoat(g, X(this.d), ly - hy, '#d84a4a', null, 1, 0, t, this.tilt, wob);
      if (this.say) drawText(g, this.say.s, X(this.d), ly - 44 - hy, this.say.k === 'sync' ? GOLD : CREAM, { align: 'center', outline: INK });
      // near reeds (foreground parallax)
      for (let k = -1; k < VW / 37 + 2; k++) { const base = Math.floor(cam * 1.3 / 37) + k, x = Math.round(base * 37 - cam * 1.3); if (base % 3 === 0) continue; g.fillStyle = '#3a6a3a'; for (let j = 0; j < 4; j++) g.fillRect(x + j * 3, VH - 14 + (j % 2) * 3, 1, 14); g.fillStyle = '#7a5a30'; g.fillRect(x + 4, VH - 17, 2, 4); }
      // HUD: race map + balance
      const pw = Math.round(VW * 0.4), px0 = Math.round(VW / 2 - pw / 2), py = s.t + 28; box(g, px0, py, pw, 3, '#2a4a6a', '#3a6a9a');
      for (const [a, b] of this.rapids) { g.fillStyle = '#e8f6ff'; g.fillRect(px0 + Math.round(pw * a / this.end), py + 1, Math.round(pw * (b - a) / this.end), 1); }
      g.fillStyle = '#ffd75e'; g.fillRect(px0 + Math.round(pw * clamp(this.a / this.end, 0, 1)) - 1, py - 2, 2, 7); g.fillStyle = '#ff6a6a'; g.fillRect(px0 + Math.round(pw * clamp(this.d / this.end, 0, 1)) - 1, py - 3, 3, 9); drawText(g, 'BRIDGE', px0 + pw + 4, py - 2, CREAM, { outline: INK });
      if (this.phase !== 'play') return;
      const bx = VW / 2, by = VH - s.b - 12; box(g, bx - 30, by, 60, 4, '#2a1e3a'); g.fillStyle = Math.abs(this.tilt) > 0.7 ? '#ff6a6a' : '#7affb0'; g.fillRect(Math.round(bx + this.tilt * 28) - 2, by - 1, 4, 6); drawText(g, 'BALANCE', bx, by - 9, '#c8e8ff', { align: 'center', outline: INK });
      drawText(g, this.online ? 'TAP = PADDLE YOUR SIDE (' + (this.me === 0 ? 'FRONT' : 'BACK') + ')  TOGETHER = SURGE + HOP' : 'TAP TO PADDLE. TOGETHER = SURGE. SURGE AT A LOG = HOP', VW / 2, s.t + 15, CREAM, { align: 'center', outline: INK });
      drawText(g, 'SYNC ' + this.syncs, s.l + 6, VH - s.b - 10, GOLD, { outline: INK });
    }
    // side view tandem: hull, two riders sitting, paddles dipping on strokes
    drawBoat(g, x, y, col, npcs, sc, swing, t, tilt = 0, wob = 0) {
      const heads = npcs || [this.app.chars[0], this.app.chars[1]], L = Math.round(46 * sc);
      g.save(); g.translate(x, y + wob); g.rotate(tilt * 0.12);
      heads.forEach((h, i) => { const rx = Math.round((i === 0 ? 9 : -9) * sc);
        if (npcs) { const hair = h === 'austin' ? '#e8e0d0' : '#2a1e1a', shirt = h === 'austin' ? '#4a7ad0' : '#e86a4a'; g.fillStyle = INK; g.fillRect(rx - 4, -15, 8, 11); g.fillStyle = shirt; g.fillRect(rx - 3, -12, 6, 8); g.fillStyle = '#f2c29b'; g.fillRect(rx - 3, -17, 6, 5); g.fillStyle = hair; g.fillRect(rx - 3, -18, 6, 2); }
        else { const set = this.app.heroSprites[h]; const fr = (set.sit || set.idle)[0][0]; g.drawImage(fr, Math.round(rx - fr.width / 2), Math.round(-fr.height + 4)); }
        const st = npcs ? (Math.sin(t * 5 + i * 1.7) > 0.3 ? 0.2 : 0) : clamp(0.3 - (this.pt - this.lastS[i]), 0, 0.3); const dip = st > 0 ? 1 : 0, side = npcs ? 1 : (i === 0 ? 1 : -1);
        g.fillStyle = '#c8a070'; const a = dip ? 0.9 : 0.3; for (let k = -10; k <= 10; k++) g.fillRect(Math.round(rx + k * Math.cos(a) * side), Math.round(-8 + k * Math.sin(a)), 1, 1);
        g.fillStyle = col === '#d84a4a' ? '#ffd75e' : '#d84a4a'; g.fillRect(Math.round(rx + 10 * Math.cos(a) * side) - 1, Math.round(-8 + 10 * Math.sin(a)) - 1, 3, 4);
        if (dip) { g.fillStyle = '#e8f6ff'; g.fillRect(Math.round(rx + 11 * Math.cos(a) * side) - 4 * side, 4, 3, 1); } });
      g.fillStyle = INK; g.fillRect(-L / 2 - 1, -5, L + 2, 8); g.fillStyle = col; g.fillRect(-L / 2, -4, L, 6); g.fillRect(-L / 2 - 3, -4, 3, 3); g.fillRect(L / 2, -4, 4, 3); g.fillStyle = '#ffffff'; g.globalAlpha = 0.35; g.fillRect(-L / 2 + 2, -4, L - 4, 1); g.globalAlpha = 1;
      g.restore(); g.fillStyle = '#e8f6ff'; g.fillRect(x - L / 2 - 6, y + 4, 6, 1); g.fillRect(x - L / 2 - 12, y + 6, 5, 1);
    }
  };
}
