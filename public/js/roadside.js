// D: roadside hammocks. On the road-trip levels there is one stretch where two trees stand PERFECTLY spaced.
// Both of you walk under it and you hop in for a few seconds: sway, full hearts, one line, then back on the road.
// Host decides (online it sends {e:'hammock'}); each phone seats the hero it owns, so positions sync like any other frame.
import { Audio } from './audio.js';
import { Net } from './net.js';

const T = 16, SPAN = 5, REST = 4.6, HAM = '#f0803a', HAMD = '#b8582a', HAML = '#ffb070';
const LINES = {
  'RD-1': [['james', 'Two trees. Perfectly spaced. In the middle of the desert.'], ['sarah', 'It would be rude not to.']],
  'RD-3': [['sarah', 'Okay, these redwoods are showing off.'], ['james', 'Five minutes.'], ['sarah', '...Ten.']],
  'RD-2': [['james', 'Ocean on one side, you on the other.'], ['sarah', 'Smooth. Scoot over.']],
};
const KIND = { desert: 'joshua', highland: 'redwood', meadow: 'cypress' };

export class Roadside {
  constructor(sc) {
    this.sc = sc; this.spot = null; this.used = false; this.rest = 0; this.under = 0; this.t = 0;
    const L = sc.L, solid = (x, y) => x >= 0 && x < L.W && y >= 0 && y < L.H && L.tiles[y * L.W + x] === 1;
    const busy = (px) => L.enemies.some(e => Math.abs(e.x - px) < 70) || L.exits.some(e => Math.abs(e.x - px) < 120) || L.spawn.some(s => Math.abs(s.x - px) < 160) || (L.crumbles || []).some(c => Math.abs(c.x * T - px) < 70) || L.secrets.some(s => Math.abs(s.x - px) < 60) || [L.gems, L.hearts, L.keeps, L.artifacts, L.signs, L.npcs, L.checkpoints, L.crates, L.pvs, L.plates, L.buttons, L.springs, L.doors, L.movers, L.appear].some(arr => (arr || []).some(o => o && typeof o.x === 'number' && Math.abs((o.x < L.W ? o.x * T : o.x) - px) < 64));
    const cands = [];
    for (let x = Math.floor(L.W * 0.3); x < Math.floor(L.W * 0.8) - SPAN; x++) {
      for (let y = 4; y < L.H; y++) {
        if (!solid(x, y) || solid(x, y - 1)) continue;
        let ok = true;
        for (let k = -1; k <= SPAN + 1 && ok; k++) { if (!solid(x + k, y)) ok = false; for (let h = 1; h <= 7 && ok; h++) if (solid(x + k, y - h) || L.tiles[(y - h) * L.W + x + k] === 4 || L.tiles[(y - h) * L.W + x + k] === 2) ok = false; }
        const px = (x + SPAN / 2) * T; if (ok && !busy(px)) cands.push({ x, y, d: Math.abs(x - L.W * 0.5) });
        break;
      }
    }
    if (cands.length) { cands.sort((a, b) => a.d - b.d); const c = cands[0]; this.spot = { ax: c.x * T + 8, bx: (c.x + SPAN) * T + 8, gy: c.y * T }; }
    this.kind = KIND[sc.cfg.ts] || 'cypress';
  }
  get mid() { return (this.spot.ax + this.spot.bx) / 2; }
  inside(p) { const s = this.spot; return p.state === 'ok' && p.onGround && p.x > s.ax + 6 && p.x < s.bx - 6 && Math.abs(p.y - s.gy) < 4; }
  // host: both under it for a beat -> hop in
  hostStep(dt) {
    if (!this.spot || this.used || this.sc.done) return;
    const [a, b] = this.sc.players;
    if (this.inside(a) && this.inside(b)) this.under += dt; else this.under = 0;
    if (this.under > 0.5) { this.start(); if (this.sc.app.mode === 'online') Net.send({ t: 'ev', e: 'hammock' }, true); this.sc.app.toast(LINES[this.sc.id] || LINES['RD-1'], true); }
  }
  start() {
    if (this.used) return; this.used = true; this.rest = REST; Audio.sfx('knot'); Audio.swell && Audio.swell(1.2, 3);
    this.sc.fx.burst('hearts', this.mid, this.spot.gy - 34);
  }
  tick(dt) { this.t += dt; if (this.rest > 0) { this.rest -= dt; if (this.rest <= 0) { this.rest = 0; this.sc.fx.burst('sparkle', this.mid, this.spot.gy - 30); } } }
  // stepPlayer hook: true = the hero is in the hammock this frame
  seat(p, dt) {
    if (this.rest <= 0 || !this.spot) return false;
    const sag = this.sag(), side = p.slot === 0 ? -7 : 7;
    p.x = this.mid + side + Math.sin(this.t * 1.6) * 2; p.y = this.spot.gy - 46 + sag + 5; p.vx = 0; p.vy = 0; p.anim = 'sit'; p.face = p.slot === 0 ? 1 : -1; p.at += dt; p.onGround = true;
    p.hp = p.max; p.inv = 0; p.rx = p.x; p.ry = p.y; p.safe = { x: this.mid, y: this.spot.gy };
    if (this.rest <= dt * 1.5) { p.y = this.spot.gy - 2; p.vy = -170; p.onGround = false; p.anim = 'jump'; p.ry = p.y; }
    return true;
  }
  sag() { return this.rest > 0 ? 24 : 16; }
  draw(g, cx, cy) {
    if (!this.spot) return; const s = this.spot, VW = this.sc.app.VW; if (s.bx - cx < -40 || s.ax - cx > VW + 40) return;
    const gy = Math.round(s.gy - cy), ax = Math.round(s.ax - cx), bx = Math.round(s.bx - cx), ay = gy - 46;
    for (const x of [ax, bx]) this.tree(g, x, gy);
    // the hammock, slung between them (sways when someone is in it)
    const sag = this.sag(), sw = this.rest > 0 ? Math.sin(this.t * 1.6) * 2 : 0;
    for (let x = ax + 3; x <= bx - 3; x++) { const u = (x - ax - 3) / (bx - ax - 6), y = ay + Math.sin(u * Math.PI) * sag, xo = Math.round(x + Math.sin(u * Math.PI) * sw);
      g.fillStyle = HAMD; g.fillRect(xo, Math.round(y + 2), 1, 1); g.fillStyle = HAM; g.fillRect(xo, Math.round(y - 1), 1, 3); if (x % 4 === 0) { g.fillStyle = HAML; g.fillRect(xo, Math.round(y - 1), 1, 1); } }
    g.fillStyle = '#e8dcc4'; for (const x of [ax, bx]) for (let w = 0; w < 3; w++) g.fillRect(x - 3, ay - 1 + w * 2, 6, 1);
    // gentle prompt when one of you is nearby and it hasn't been used
    if (!this.used) { const near = this.sc.players.some(p => Math.abs(p.x - (s.ax + s.bx) / 2) < 70 && Math.abs(p.y - s.gy) < 30); if (near) this.sc.bubbleHint(g, Math.round(this.mid - cx), ay - 10, 'BOTH STAND UNDER IT'); }
    if (this.rest > 0 && Math.floor(this.t * 3) % 2 === 0) { g.fillStyle = '#ff9ac8'; g.fillRect(Math.round(this.mid - cx) - 1, Math.round(ay + sag - 26 - (this.t * 8) % 10), 3, 2); }
  }
  tree(g, x, gy) {
    const k = this.kind;
    if (k === 'joshua') { // Joshua tree: shaggy trunk, two arms, spiky tufts
      g.fillStyle = '#6a5038'; g.fillRect(x - 2, gy - 52, 5, 52); g.fillRect(x - 12, gy - 44, 10, 3); g.fillRect(x - 13, gy - 56, 3, 13); g.fillRect(x + 3, gy - 38, 9, 3); g.fillRect(x + 10, gy - 50, 3, 13);
      g.fillStyle = '#8a6a48'; g.fillRect(x - 1, gy - 52, 1, 52);
      for (const [tx, ty] of [[x - 12, gy - 58], [x + 11, gy - 52], [x, gy - 56]]) { g.fillStyle = '#4a6a3a'; g.fillRect(tx - 5, ty - 3, 11, 5); g.fillRect(tx - 3, ty - 6, 7, 3); g.fillStyle = '#6a8a4a'; g.fillRect(tx - 4, ty - 5, 2, 2); g.fillRect(tx + 2, ty - 2, 3, 1); }
    } else if (k === 'redwood') { // tall rust trunk running off the top of the screen
      g.fillStyle = '#7a3a22'; g.fillRect(x - 4, gy - 140, 9, 140); g.fillStyle = '#a8583a'; g.fillRect(x - 2, gy - 140, 2, 140); g.fillStyle = '#5a2a1a'; g.fillRect(x + 3, gy - 140, 2, 140); g.fillRect(x - 6, gy - 4, 13, 4);
      g.fillStyle = '#2e4a32'; for (const ty of [gy - 120, gy - 96, gy - 74]) { g.fillRect(x - 14, ty, 29, 6); g.fillRect(x - 10, ty - 4, 21, 4); } g.fillStyle = '#44663e'; for (const ty of [gy - 122, gy - 98, gy - 76]) g.fillRect(x - 8, ty, 6, 2);
    } else { // coastal cypress: wind-bent canopy
      g.fillStyle = '#5a3e2a'; g.fillRect(x - 2, gy - 54, 5, 54); g.fillRect(x + 2, gy - 62, 4, 10);
      g.fillStyle = '#2e5a46'; g.fillRect(x - 14, gy - 70, 32, 9); g.fillRect(x - 8, gy - 76, 26, 6); g.fillRect(x - 12, gy - 62, 20, 5); g.fillStyle = '#4a7a5a'; g.fillRect(x - 6, gy - 75, 10, 2); g.fillRect(x + 6, gy - 69, 8, 2);
    }
  }
}
