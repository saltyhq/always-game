// Crowd flow (NO-2 Stadium Escape, item 16): a river of black-and-gold fans walks the ground floor, mostly against you.
// Hand in hand (close together) you brace each other: full speed, barely jostled. Drift apart and the crowd carries you
// and you slow down. Positions come from the synced level clock, so both phones see the same crowd; each phone applies it
// to its own hero only.
import { drawText, textWidth } from './font.js';
const T = 16;
const fr = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
export class CrowdFlow {
  constructor(sc) {
    this.sc = sc; const L = sc.L; this.W = L.W * T; this.surf = new Int16Array(L.W).fill(-1);
    for (let x = 0; x < L.W; x++) { let y = L.H - 1; if (L.tiles[y * L.W + x] !== 1) continue; while (y > 0 && L.tiles[(y - 1) * L.W + x] === 1) y--; this.surf[x] = y * T; }
    let s = 9173; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    this.fans = []; const n = Math.max(8, Math.floor(L.W / 3.2));
    for (let i = 0; i < n; i++) { const against = r() < 0.72; this.fans.push({ x0: r() * this.W, v: (against ? -1 : 1) * (22 + r() * 22), seed: Math.floor(r() * 1000), gold: r() < 0.35, skin: Math.floor(r() * 4) }); }
    this.state = 'hand'; this.apartT = 0;
  }
  fx(f) { const w = this.W; return (((f.x0 + f.v * this.sc.lt) % w) + w) % w; }
  ground(x) { const tx = Math.floor(x / T); return tx >= 0 && tx < this.surf.length ? this.surf[tx] : -1; }
  partner(p) { return this.sc.players.find(q => q !== p); }
  together(p) { const q = this.partner(p); if (!q || q.state !== 'ok') return true; const qx = q.rx !== undefined && !this.sc.owns(q.slot) ? q.rx : q.x, qy = q.ry !== undefined && !this.sc.owns(q.slot) ? q.ry : q.y; const d = Math.abs(qx - p.x), dy = Math.abs(qy - p.y); return d < 26 && dy < 14 ? 'hand' : d < 80 && dy < 40 ? 'near' : 'apart'; }
  // speed multiplier for this hero's run
  inCrowd(p) { const gy = this.ground(p.x); return gy >= 0 && Math.abs(p.y - gy) < 4; }
  mul(p) { if (!this.inCrowd(p)) return 1; const s = this.together(p); return s === 'apart' ? 0.72 : s === 'near' ? 0.9 : 1; }
  // how far the crowd carries this hero this frame (px)
  carry(p, dt) { if (!p.onGround || !this.inCrowd(p)) return 0; const s = this.together(p), k = s === 'hand' ? 0.15 : s === 'near' ? 0.55 : 1; let c = 0;
    for (const f of this.fans) { const x = this.fx(f); if (Math.abs(x - p.x) < 9) c += f.v * k; } return Math.max(-45, Math.min(45, c)) * dt; }
  step(dt) { const me = this.sc.players.find(p => this.sc.owns(p.slot)) || this.sc.players[0]; const s = this.inCrowd(me) ? this.together(me) : 'off'; this.state = s; this.apartT = s === 'apart' ? this.apartT + dt : 0; }
  draw(g, cx, cy, t) { const VW = this.sc.app.VW;
    for (const f of this.fans) { const x = this.fx(f); if (x < cx - 20 || x > cx + VW + 20) continue; const gy = this.ground(x); if (gy < 0) continue;
      const px = Math.round(x - cx), py = Math.round(gy - cy), bob = Math.round(Math.abs(Math.sin(t * 7 + f.seed)) * 1.5), dir = f.v < 0 ? -1 : 1, skin = ['#e8b090', '#a87050', '#c88a5f', '#7a4a30'][f.skin];
      g.globalAlpha = 0.25; fr(g, '#1a1220', px - 4, py, 9, 1); g.globalAlpha = 1;
      fr(g, '#1a1220', px - 4, py - 17 - bob, 9, 17 + bob); fr(g, f.gold ? '#d8b04a' : '#2a2430', px - 3, py - 11 - bob, 7, 7); fr(g, '#2a2a38', px - 3, py - 4 - bob + bob, 3, 4); fr(g, '#2a2a38', px + 1, py - 4, 3, 4);
      fr(g, skin, px - 3, py - 16 - bob, 7, 5); fr(g, '#1a1220', px + dir * 2, py - 14 - bob, 1, 1); if (f.seed % 3 === 0) fr(g, f.gold ? '#1e1a22' : '#d8b04a', px - 3, py - 17 - bob, 7, 2);
      if (f.seed % 5 === 0) { fr(g, '#d8b04a', px + dir * 4, py - 24 - bob, 3, 8); fr(g, '#d8b04a', px + dir * 4 + 1, py - 27 - bob, 1, 3); } }
    // hand in hand: a little link between the two heroes when they're close
    const P = this.sc.players; if (P.length === 2) { const a = P[0], b = P[1], ax = this.sc.owns(a.slot) ? a.x : a.rx, ay = this.sc.owns(a.slot) ? a.y : a.ry, bx = this.sc.owns(b.slot) ? b.x : b.rx, by = this.sc.owns(b.slot) ? b.y : b.ry;
      if (a.state === 'ok' && b.state === 'ok' && Math.abs(ax - bx) < 26 && Math.abs(ay - by) < 6) { const L = Math.round(Math.min(ax, bx) - cx + 4), W = Math.max(2, Math.round(Math.abs(ax - bx) - 8)), y = Math.round((ay + by) / 2 - cy - 7); fr(g, '#1a1220', L, y - 1, W, 4); fr(g, '#f0c8a8', L, y, W, 2); } }
  }
  drawHud(g, safe) { if (this.state === 'off' || this.sc.t < 4) return; const VW = this.sc.app.VW, s = this.state, txt = s === 'hand' ? 'HAND IN HAND <3' : s === 'near' ? 'STAY CLOSE...' : 'DON\'T LOSE EACH OTHER!', col = s === 'hand' ? '#ff8ab8' : s === 'near' ? '#fff6e0' : '#ff6a5a';
    if (s === 'apart' && Math.floor(this.sc.t * 4) % 2) return; const w = textWidth(txt) + 10, x = Math.round(VW / 2 - w / 2), y = (safe ? safe.t : 0) + 56;
    g.globalAlpha = 0.85; fr(g, '#1a1220', x, y, w, 12); g.globalAlpha = 1; drawText(g, txt, VW / 2, y + 3, col, { align: 'center' }); }
}
