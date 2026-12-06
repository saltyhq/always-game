// ONLY UP (The Fall, replaces Hold On; Jim's minis push). After the fall, the climb back: two walls side by side, one per phone,
// charge-jump ledge to ledge (hold to crouch, let go to jump, where you let go aims it). Four zones climb through what they
// had: the Deli stairwell, the moving van, Luna's sunbeam, the NOLA balconies. Fall and you land on whatever's below (never
// under your last checkpoint). First one up boosts the other's jumps by 10%. Host runs both climbers; each phone's camera follows its own.
import { Audio } from './audio.js';
import { Input } from './input.js';
import { drawText, wrapText, textWidth } from './font.js';
import { clamp, rng } from './util.js';
import { drawLunaCat } from './companions.js';

export const CLIMB = { G: 620, GAP: 34, N: 36, COLW: 150, WALL: 75, WORLD: 360, CHG: 0.6 };
export const ZONES = [
  { name: 'THE DELI STAIRWELL', cap: 'Four flights up. The couch made it. So will you.', wall: '#7a3a2a', wall2: '#6a3020', ledge: 'stair' },
  { name: 'THE MOVING VAN', cap: 'Everything you owned, in one van. Some of it slides.', wall: '#c8c0b0', wall2: '#b0a898', ledge: 'box' },
  { name: 'LUNA\'S SUNBEAM', cap: 'The warm spot by the window. The cushions bounce. Luna does not.', wall: '#e8c890', wall2: '#d8b478', ledge: 'cushion' },
  { name: 'THE NOLA BALCONIES', cap: 'Iron lace and ferns, French Quarter. Mind the wind off the river.', wall: '#4a3a5a', wall2: '#3e3050', ledge: 'balcony' },
];
const FALLS = ['Again. Only up.', 'Ow. Okay. Again.', 'Down is just the long way up.', 'That one hurt. Get up.', 'Shake it off.'];

// one shared ledge layout (both walls mirror it, so it's a fair race); x is the offset from the wall's center
export function buildLedges(seed = 7) {
  const R = rng(seed), L = []; let x = 0;
  for (let i = 1; i <= CLIMB.N; i++) {
    const z = Math.min(3, Math.floor((i - 1) / 9)), cp = i % 6 === 0;
    let w = cp ? 52 : [38, 32, 30, 24][z] + Math.round(R() * 6);
    const step = (R() < 0.5 ? -1 : 1) * (18 + R() * [30, 36, 38, 40][z]);
    x = clamp(x + step, -CLIMB.WALL + w / 2 + 4, CLIMB.WALL - w / 2 - 4); if (cp) x = clamp(x, -40, 40);
    const kind = cp ? 'cp' : z === 1 && i % 3 === 0 ? 'slide' : z === 2 && i % 3 === 1 ? 'bounce' : 'plain';
    L.push({ i, z, x: Math.round(x), w, y: -i * CLIMB.GAP, kind, cp, ph: R() * 6.28 });
  }
  return L;
}

export function makeOnlyUp(Duo, H) {
  const { box, INK, CREAM, GOLD } = H;
  return class OnlyUp extends Duo {
    init() {
      this.L = buildLedges(7); this.top = -(CLIMB.N + 1) * CLIMB.GAP - 6; this.prog = 0; this.bot = false; this.noise = 0.07;
      this.c = [0, 1].map(i => ({ lastG: 0, miss: 0, x: 0, y: 0, vx: 0, vy: 0, g: 0, top: 0, cp: 0, falls: 0, best: 0, chg: 0, aiT: 0, aiK: 0, aiD: 0, peak: 0 }));
      this.held = false; this.chg = 0; this.aim = 0; this.zoneSeen = [-1, -1]; this.capT = 0; this.cap = ''; this.msgs = [[], []]; this.gust = 0; this.gustT = 3; this.boost = [1, 1]; this.camY = [0, 0];
    }
    colX(i) { return (this.VW - CLIMB.WORLD) / 2 + 90 + i * 180; }
    ledgeX(l, i, t = this.pt) { const m = i ? -1 : 1; return (l.x + (l.kind === 'slide' ? Math.sin(t * 1.2 + l.ph) * 18 : 0)) * m; } // mirrored for the right wall
    ledgeAt(c, i) { return c.g > 0 ? this.L[c.g - 1] : null; }
    // this phone: hold to charge (only on a ledge), let go to jump; aim from where the thumb is (thirds) or the arrow keys
    local(inp) {
      const me = this.c[this.me], held = inp.ptrs.length > 0 || Input.keys.has('Space') || Input.keys.has('KeyZ') || Input.keys.has('ArrowUp') || Input.keys.has('KeyW');
      const kl = Input.keys.has('ArrowLeft') || Input.keys.has('KeyA'), kr = Input.keys.has('ArrowRight') || Input.keys.has('KeyD');
      if (inp.ptrs.length) { const px = inp.ptrs[inp.ptrs.length - 1].x; this.aim = px < this.VW / 3 ? -1 : px > this.VW * 2 / 3 ? 1 : 0; } else if (kl || kr) this.aim = kl ? -1 : 1; else if (held) this.aim = 0;
      const grounded = me.vy === 0 && (me.g > 0 || me.y >= 0) && !me.top; const ev = [];
      if (held && grounded) this.chg = Math.min(CLIMB.CHG, this.chg + 1 / 60);
      if (!held && this.held && this.chg > 0) { ev.push({ a: 'J', k: +clamp(this.chg / CLIMB.CHG, 0.15, 1).toFixed(3), d: this.aim }); this.chg = 0; }
      if (!grounded) this.chg = 0;
      this.held = held; me.chg = this.chg; return { n: 0, ev, h: held };
    }
    // practice partner: pick the next ledge up by searching charge + aim, hold that long (with a little human noise), let go
    ai(dt) { return this.aiFor(this.them, dt); }
    aiFor(i, dt) {
      const c = this.c[i]; if (c.top) return { n: 0, ev: [] };
      const grounded = c.vy === 0 && (c.g > 0 || c.y >= 0);
      if (!grounded) { c.aiT = 0; c.chg = 0; return { n: 0, ev: [] }; }
      if (!c.aiK) { c.aiPause = (c.aiPause || 0) + dt; if (c.aiPause < (this.bot ? 0.05 : 0.35)) return { n: 0, ev: [] }; c.aiPause = 0; const p = this.plan(i); c.aiK = clamp(p.k + (this.bot ? 0 : (Math.random() - 0.5) * 2 * this.noise), 0.15, 1); c.aiD = p.d; c.aiT = 0; }
      c.aiT += dt; c.chg = Math.min(CLIMB.CHG, c.aiT);
      if (c.aiT >= c.aiK * CLIMB.CHG) { const ev = [{ a: 'J', k: +c.aiK.toFixed(3), d: c.aiD }]; c.aiK = 0; c.chg = 0; return { n: 0, ev }; }
      return { n: 0, ev: [] };
    }
    // where would a jump of (k, d) from here land? (quick forward sim; slides predicted)
    landing(i, k, d) {
      const c = this.c[i]; const s = { x: c.x, y: c.y, vx: d * (30 + 80 * k), vy: -(150 + 210 * k) * this.boost[i] }; let t = this.pt + k * CLIMB.CHG; const dt = 1 / 60; // sliding boxes move while you charge
      for (let n = 0; n < 200; n++) { const py = s.y; s.vy += CLIMB.G * dt; s.x += s.vx * dt; s.y += s.vy * dt; t += dt;
        if (Math.abs(s.x) > CLIMB.WALL - 4) { s.x = Math.sign(s.x) * (CLIMB.WALL - 4); s.vx *= -0.6; }
        if (s.vy > 0) { if (s.y <= this.top + 4 && py <= this.top + 4) return CLIMB.N + 1; for (const l of this.L) if (py <= l.y && s.y >= l.y && Math.abs(s.x - this.ledgeX(l, i, t)) <= l.w / 2 + 2) { if (l.kind === 'bounce' && !s.b) { s.b = 1; s.y = l.y; s.vy = -300 * this.boost[i]; s.vx *= 0.5; break; } return l.i; } if (s.y >= 0) return 0; } }
      return -1;
    }
    // the most forgiving jump to the next ledge: per aim, the longest run of charges that all land on it, and its middle
    plan(i) {
      const c = this.c[i]; const want = Math.min(CLIMB.N + 1, c.g + 1); let best = null, fb = null;
      for (const d of [-1, 0, 1]) { let run = [], top = null;
        for (let k = 0.15; k <= 1.001; k += 0.025) { const g = this.landing(i, k, d); if (g >= want) run.push(k); else { if (run.length && (!top || run.length > top.length)) top = run; run = []; } if (!fb || g > fb.g) fb = { k, d, g }; }
        if (run.length && (!top || run.length > top.length)) top = run;
        if (top && (!best || top.length > best.n)) best = { k: top[Math.floor(top.length / 2)], d, n: top.length }; }
      return best || fb;
    }
    tol(i) { return 2 + Math.min(10, (this.c[i].miss || 0) * 3); } // a few misses in a row quietly widens your landing a little
    sim(dt, ins) {
      if (!this.L) return; this.gustT -= dt; if (this.gustT <= 0) { if (this.gust) { this.gust = 0; this.gustT = 2.5 + Math.random() * 2; } else { this.gust = Math.random() < 0.5 ? -1 : 1; this.gustT = 1.3; } }
      for (const i of [0, 1]) {
        const c = this.c[i]; if (c.top) continue; const inp = ins[i] || {};
        for (const e of inp.ev || []) if (e.a === 'J' && c.vy === 0 && (c.g > 0 || c.y >= 0)) { const k = clamp(+e.k || 0.15, 0.15, 1), d = clamp(Math.round(+e.d || 0), -1, 1); c.vy = -(150 + 210 * k) * this.boost[i]; c.vx = d * (30 + 80 * k); c.g = 0; c.peak = c.y; c.bounced = 0; Audio.sfx(i ? 'jump2' : 'jump', 0.9 + k * 0.3, 0.6); }
        if (c.g > 0) { const l = this.L[c.g - 1]; c.x = this.ledgeX(l, i); c.y = l.y; continue; } // standing: ride a sliding box
        if (c.vy === 0 && c.y >= 0) { c.y = 0; continue; } // on the floor
        const py = c.y; c.vy += CLIMB.G * dt; if (this.gust && c.y < -27 * CLIMB.GAP) c.vx += this.gust * 70 * dt; // river wind up on the balconies
        c.x += c.vx * dt; c.y += c.vy * dt; c.peak = Math.min(c.peak, c.y);
        if (Math.abs(c.x) > CLIMB.WALL - 4) { c.x = Math.sign(c.x) * (CLIMB.WALL - 4); c.vx *= -0.6; Audio.sfx('land', 1.4, 0.3); }
        if (c.vy <= 0) continue;
        if (py <= this.top + 4 && c.y >= this.top + 4 && Math.abs(c.x) < CLIMB.WALL) { this.reachTop(i); continue; }
        let landed = null; const tl = this.tol(i); for (const l of this.L) if (py <= l.y && c.y >= l.y && Math.abs(c.x - this.ledgeX(l, i)) <= l.w / 2 + tl) { landed = l; break; }
        const cpL = c.cp ? this.L[c.cp - 1] : null;
        if (!landed && cpL && c.y > cpL.y + 2) landed = cpL; // never below your last checkpoint
        if (!landed && c.y >= 0) { c.y = 0; c.vy = 0; c.vx = 0; this.onLand(i, 0); continue; }
        if (landed) {
          if (landed.kind === 'bounce' && c.bounced !== landed.i) { c.y = landed.y; c.vy = -300 * this.boost[i]; c.vx *= 0.5; c.bounced = landed.i; Audio.sfx('spring', 1, 0.5); continue; } // a cushion throws you once; land on it again and it holds
          c.y = landed.y; c.vy = 0; c.vx = 0; c.g = landed.i; this.onLand(i, landed.i);
        }
      }
      this.prog = Math.min(1, Math.max(...this.c.map(c => c.best)) / (CLIMB.N + 1));
      if (this.c[0].top && this.c[1].top) this.finish({ title: 'Only up.', text: '"We hit the bottom." "Yeah. And then we climbed." Every landing on the way, one at a time. Side by side.', key: this.def.key });
      else if (this.pt > 150) { for (const i of [0, 1]) if (!this.c[i].top) this.reachTop(i, true); this.finish({ title: 'Pulled up.', text: 'The last few ledges, one of you reached down and pulled. That counts. That always counts.', key: this.def.key }); }
    }
    onLand(i, gi) {
      const c = this.c[i], drop = gi < c.best - 2; Audio.sfx('land', 1, 0.6); if (gi > c.lastG) c.miss = 0; else if (gi < c.lastG) c.miss = (c.miss || 0) + 1; c.lastG = gi;
      if (gi > c.best) c.best = gi;
      const l = gi ? this.L[gi - 1] : null; if (l && l.cp && gi > c.cp) { c.cp = gi; Audio.sfx('checkpoint', 1, 0.5); }
      if (drop) { c.falls++; this.msgs[i] = [FALLS[(c.falls - 1) % FALLS.length], 2.2]; Audio.sfx('whiff', 0.8, 0.5); }
    }
    reachTop(i, pulled) {
      const c = this.c[i]; if (c.top) return; c.top = this.c[1 - i].top ? 2 : 1; c.y = this.top; c.vy = 0; c.vx = 0; c.best = CLIMB.N + 1; c.x = i ? 20 : -20;
      if (!pulled) { Audio.sfx('clear', 1, 0.7); this.boost[1 - i] = 1.1; this.msgs[1 - i] = [(this.name(i)) + ' made it! Your jumps +10%', 3]; }
    }
    pack() { return this.c.map(c => [Math.round(c.x * 10) / 10, Math.round(c.y * 10) / 10, Math.round(c.vx), Math.round(c.vy), c.g, c.top, c.cp, c.falls, c.best]).concat([[this.gust, this.boost[0], this.boost[1], +this.prog.toFixed(3)]]); }
    unpack(d) {
      if (!d || d.length < 3) return; for (const i of [0, 1]) { const a = d[i], c = this.c[i]; if (!a) continue; const pf = c.falls; [c.x, c.y, c.vx, c.vy, c.g, c.top, c.cp, c.falls, c.best] = a; if (c.falls > pf) this.msgs[i] = [FALLS[(c.falls - 1) % FALLS.length], 2.2]; }
      const m = d[2]; this.gust = m[0]; this.boost = [m[1], m[2]]; this.prog = m[3];
    }
    after(dt) {
      for (const i of [0, 1]) { const c = this.c[i], tgt = c.y < this.top + 4 * CLIMB.GAP ? Math.min(Math.min(0, c.y + 62) - this.VH * 0.62, this.top - 64) : Math.min(0, c.y + 62) - this.VH * 0.62; /* near the top the roof sign comes into view */ this.camY[i] += (tgt - this.camY[i]) * Math.min(1, dt * 5); if (this.msgs[i][1] > 0) this.msgs[i][1] -= dt;
        const z = Math.min(3, Math.floor(Math.max(0, c.best - 1) / 9)); if (i === this.me && z !== this.zoneSeen[i] && this.phase === 'play') { this.zoneSeen[i] = z; this.cap = ZONES[z].name; this.capSub = ZONES[z].cap; this.capT = 3.2; } }
      if (this.capT > 0) this.capT -= dt;
    }
    drawScene(g) {
      const VW = this.VW, VH = this.VH, t = this.t, me = this.me, cam = Math.round(this.camY[me]);
      // sky: deep night at the bottom of the fall, warming toward dawn as you climb (your own height)
      const h = clamp(-cam / (CLIMB.N * CLIMB.GAP), 0, 1); const sky = [[20, 12, 28], [58, 40, 82], [255, 160, 120]]; const mix = (a, b, k) => a.map((v, j) => Math.round(v + (b[j] - v) * k));
      const top = h < 0.6 ? mix(sky[0], sky[1], h / 0.6) : mix(sky[1], sky[2], (h - 0.6) / 0.4); g.fillStyle = 'rgb(' + top.join(',') + ')'; g.fillRect(0, 0, VW, VH);
      g.fillStyle = '#fff6e0'; for (let s = 0; s < 30; s++) { const sx = (s * 97) % VW, sy = ((s * 53 - cam * 0.2) % VH + VH) % VH; if ((s + Math.floor(t * 2)) % 7) g.fillRect(sx, Math.round(sy), 1, 1); }
      for (const i of [0, 1]) this.drawWall(g, i, cam);
      // rooftop + the sign
      const ry = Math.round(this.top - cam); if (ry > -40 && ry < VH + 10) { const x0 = (VW - CLIMB.WORLD) / 2; g.fillStyle = INK; g.fillRect(x0 - 4, ry, CLIMB.WORLD + 8, 6); g.fillStyle = '#6a6474'; g.fillRect(x0 - 3, ry + 1, CLIMB.WORLD + 6, 4);
        const on = Math.floor(t * 2) % 6 !== 0; g.fillStyle = INK; g.fillRect(VW / 2 - 34, ry - 30, 68, 20); g.fillStyle = '#2a1e3a'; g.fillRect(VW / 2 - 33, ry - 29, 66, 18); drawText(g, 'Always.', VW / 2, ry - 25, on ? '#ff8ab0' : '#7a4a5a', { align: 'center', scale: 1, outline: on ? '#5a1a3a' : null });
        g.fillStyle = '#3a3044'; g.fillRect(VW / 2 - 24, ry - 10, 2, 10); g.fillRect(VW / 2 + 22, ry - 10, 2, 10); }
      // climbers (the partner too, when in view)
      for (const i of [0, 1]) { const c = this.c[i], x = this.colX(i) + c.x, y = Math.round(c.y - cam); if (y < -30 || y > VH + 30) continue;
        const pose = c.top ? 'cheer' : c.vy < 0 ? 'jump' : c.vy > 0 ? 'fall' : (i === me ? this.chg : c.chg) > 0 ? 'sit' : 'idle'; const face = c.vx < 0 || (c.vx === 0 && i === 1); this.hero(g, i, pose, x, y + 1, face, 6);
        const ch = i === me ? this.chg : c.chg; if (ch > 0 && !c.top) { const k = ch / CLIMB.CHG, w = 18; g.fillStyle = INK; g.fillRect(Math.round(x - w / 2) - 1, y - 33, w + 2, 5); g.fillStyle = k > 0.92 ? '#ff7a9a' : GOLD; g.fillRect(Math.round(x - w / 2), y - 32, Math.round(w * k), 3);
          if (i === me) { const ax = Math.round(x + this.aim * 12); g.fillStyle = CREAM; g.fillRect(ax - 1, y - 40, 3, 3); g.fillRect(ax + this.aim - 1 + (this.aim ? 0 : 1) - 1, y - 43, 1, 2); } }
        if (this.msgs[i][1] > 0) drawText(g, this.msgs[i][0], x, y - 46, i === me ? CREAM : '#c8b8d0', { align: 'center', outline: INK });
      }
      // partner off screen: an arrow at their wall with how far
      const o = this.them, oc = this.c[o], oy = oc.y - cam; if (oy < -10 || oy > VH + 10) { const x = this.colX(o), up = oy < 0, yy = up ? this.safe.t + 26 : VH - this.safe.b - 16; drawText(g, (up ? '^ ' : 'v ') + this.name(o) + ' ' + Math.abs(Math.round((oc.y - this.c[me].y) / CLIMB.GAP)), x, yy, this.col(o), { align: 'center', outline: INK }); }
      // HUD: a height bar each side
      for (const i of [0, 1]) { const bx = i === 0 ? this.safe.l + 6 : VW - this.safe.r - 12, by = this.safe.t + 48, bh = VH - by - this.safe.b - 16; box(g, bx, by, 6, bh, '#2a1e3a');
        for (const z of [9, 18, 27]) { g.fillStyle = '#4a3a66'; g.fillRect(bx, Math.round(by + bh - bh * z / (CLIMB.N + 1)), 6, 1); }
        const k = clamp(-this.c[i].y / (-this.top), 0, 1); g.fillStyle = this.col(i); g.fillRect(bx, Math.round(by + bh - bh * k) - 1, 6, 3); drawText(g, i === me ? 'you' : this.name(i), i === 0 ? bx : bx + 6, by + bh + 4, this.col(i), { align: i === 0 ? 'left' : 'right', outline: INK }); }
      if (this.gust && -this.c[me].y > 26 * CLIMB.GAP) { g.fillStyle = '#c8e8ff'; for (let s = 0; s < 8; s++) { const yy = (s * 23 + Math.floor(t * 40)) % VH, xx = ((t * 260 * this.gust + s * 61) % VW + VW) % VW; g.fillRect(Math.round(xx), yy, 6, 1); } drawText(g, this.gust < 0 ? '<< WIND' : 'WIND >>', VW / 2, VH - this.safe.b - 12, '#c8e8ff', { align: 'center', outline: INK }); }
      if (this.capT > 0 && this.phase === 'play') { const k = Math.min(1, this.capT * 2, (3.2 - this.capT) * 3); g.globalAlpha = k; drawText(g, this.cap, VW / 2, this.safe.t + 16, GOLD, { align: 'center', outline: INK }); const L = wrapText(this.capSub, 240); L.forEach((l, j) => drawText(g, l, VW / 2, this.safe.t + 26 + j * 9, CREAM, { align: 'center', outline: INK })); g.globalAlpha = 1; }
      if (this.phase === 'play' && this.pt < 7 && !this.capT) drawText(g, 'HOLD to crouch, LET GO to jump. Thumb left / middle / right aims.', VW / 2, VH - this.safe.b - 12, CREAM, { align: 'center', outline: INK });
    }
    drawWall(g, i, cam) {
      const VW = this.VW, VH = this.VH, cx = Math.round(this.colX(i)), W = CLIMB.WALL, t = this.t;
      // the shaft: each zone paints its own walls behind the ledges
      for (let zi = 0; zi < 4; zi++) { const Z = ZONES[zi], y0 = Math.round(-(zi * 9 + 0.5) * CLIMB.GAP - cam), y1 = Math.round(-((zi + 1) * 9 + 0.5) * CLIMB.GAP - cam) - (zi === 3 ? 60 : 0); const yb = Math.min(VH, zi === 0 ? VH : y0), yt = Math.max(0, y1); if (yb <= yt) continue;
        g.fillStyle = Z.wall; g.fillRect(cx - W, yt, W * 2, yb - yt); g.fillStyle = Z.wall2;
        if (zi === 0) for (let y = Math.floor((yt + cam) / 8) * 8; y < yb + cam; y += 8) for (let x = ((y / 8) % 2) * 8; x < W * 2; x += 16) g.fillRect(cx - W + x, Math.round(y - cam), 14, 1); // bricks
        if (zi === 1) { for (let y = Math.floor((yt + cam) / 24) * 24; y < yb + cam; y += 24) g.fillRect(cx - W, Math.round(y - cam), W * 2, 2); if (y0 > 0 && y1 < VH) { drawText(g, 'MOVING', cx, Math.round(y0 + y1) / 2, '#a09888', { align: 'center' }); } } // van ribs
        if (zi === 2) { g.globalAlpha = 0.25; g.fillStyle = '#fff0b0'; for (let s = 0; s < 3; s++) { const sx = cx - W + 20 + s * 44; g.fillRect(sx, yt, 12, yb - yt); } g.globalAlpha = 1; } // the sunbeam through the window
        if (zi === 3) { for (let y = Math.floor((yt + cam) / 30) * 30; y < yb + cam; y += 30) { g.fillStyle = '#5a4a6a'; g.fillRect(cx - W + 10, Math.round(y - cam), 14, 20); g.fillRect(cx + W - 24, Math.round(y - cam), 14, 20); g.fillStyle = '#ffd890'; g.fillRect(cx - W + 12, Math.round(y - cam) + 2, 10, 8); } } // lit shutters
      }
      g.fillStyle = INK; g.fillRect(cx - W - 3, 0, 3, VH); g.fillRect(cx + W, 0, 3, VH);
      const fy = Math.round(-cam); if (fy < VH) { g.fillStyle = '#3a2a30'; g.fillRect(cx - W, fy, W * 2, VH - fy); g.fillStyle = '#5a4048'; g.fillRect(cx - W, fy, W * 2, 2); }
      for (const l of this.L) { const y = Math.round(l.y - cam); if (y < -10 || y > VH + 10) continue; const x = Math.round(cx + this.ledgeX(l, i)), w = l.w, x0 = x - w / 2;
        const z = ZONES[l.z].ledge;
        if (z === 'stair') { g.fillStyle = INK; g.fillRect(x0 - 1, y - 1, w + 2, 6); g.fillStyle = '#9a9aa8'; g.fillRect(x0, y, w, 4); g.fillStyle = '#c8c8d4'; g.fillRect(x0, y, w, 1); g.fillStyle = '#2a2a34'; g.fillRect(x0, y - 8, 1, 8); g.fillRect(x0 + w - 1, y - 8, 1, 8); g.fillRect(x0, y - 8, w, 1); }
        else if (z === 'box') { g.fillStyle = INK; g.fillRect(x0 - 1, y - 1, w + 2, 9); g.fillStyle = '#c89858'; g.fillRect(x0, y, w, 7); g.fillStyle = '#e0b878'; g.fillRect(x0, y, w, 1); g.fillStyle = '#d8c8a0'; g.fillRect(x - 2, y, 4, 7); if (l.kind === 'slide') { g.fillStyle = '#7a5a30'; drawText(g, '<>', x, y + 1, '#7a5a30', { align: 'center' }); } }
        else if (z === 'cushion') { const sq = l.kind === 'bounce' ? Math.round(Math.abs(Math.sin(t * 3 + l.ph))) : 0; g.fillStyle = INK; g.fillRect(x0 - 1, y - 1 + sq, w + 2, 7 - sq); g.fillStyle = l.kind === 'bounce' ? '#ff8ab0' : '#7ac8b8'; g.fillRect(x0, y + sq, w, 5 - sq); g.fillStyle = '#fff6e0'; g.fillRect(x0 + 2, y + sq, w - 4, 1); }
        else { g.fillStyle = INK; g.fillRect(x0 - 1, y - 1, w + 2, 5); g.fillStyle = '#2a2430'; g.fillRect(x0, y, w, 3); for (let k = 0; k < w; k += 4) g.fillRect(x0 + k, y - 7, 1, 7); g.fillRect(x0, y - 7, w, 1); g.fillStyle = '#4a8a4a'; g.fillRect(x0 + 2, y - 4, 4, 3); }
        if (l.cp) { const on = Math.floor(t * 3) % 2; g.fillStyle = INK; g.fillRect(x0 + w - 6, y - 14, 2, 14); g.fillStyle = on ? '#ff8ab0' : '#ffb0c8'; g.fillRect(x0 + w - 4, y - 14, 6, 4); g.globalAlpha = 0.25; g.fillStyle = '#ffd75e'; g.fillRect(x0, y - 2, w, 2); g.globalAlpha = 1; }
        if (l.z === 2 && l.i === 22 && i === 0) drawLunaCat(g, x - 6, y, t, 1, 'loaf', false, 0); // Luna asleep on her cushion (left wall)
        if (l.z === 2 && l.i === 22 && i === 1) drawLunaCat(g, x + 6, y, t, -1, 'loaf', false, 0);
      }
    }
  };
}
