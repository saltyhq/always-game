import { Perf } from './perf.js';
// Particle VFX library (named effects, pooled particles)
export const VFX_NAMES = ['dust', 'land', 'sparkle', 'gemburst', 'poof', 'hearts', 'stars', 'smoke', 'splash', 'confetti', 'leaves', 'fireflies', 'rain', 'snowpetal', 'embers', 'bubblepop', 'hitspark', 'shockwave', 'debris', 'feathers', 'zzz', 'notes', 'lightning', 'glow', 'trail', 'tossburst', 'crumble', 'springpuff', 'doorpuff', 'eggsplat', 'haze', 'bossflash', 'ripple', 'pollen', 'drip', 'coinshine', 'fog', 'pvsteam', 'checkflag', 'reviveburst'];
export class FX {
  constructor() { this.p = []; }
  add(x, y, vx, vy, life, col, size = 1, grav = 0, kind = 0) { if (this.p.length > Perf.maxFx()) this.p.shift(); this.p.push({ x, y, vx, vy, life, max: life, col, size, grav, kind }); }
  burst(name, x, y, opts = {}) {
    const R = Math.random;
    switch (name) {
      case 'dust': for (let i = 0; i < 3; i++) this.add(x + (R() - 0.5) * 6, y - 1, (R() - 0.5) * 20 + (opts.dir || 0) * -20, -R() * 15, 0.35, opts.col || '#e8dcc8', 1); break;
      case 'land': for (let i = 0; i < 6; i++) this.add(x + (R() - 0.5) * 10, y - 1, (i < 3 ? -1 : 1) * (20 + R() * 25), -R() * 20, 0.35, opts.col || '#e8dcc8', 1 + (R() < 0.3)); break;
      case 'sparkle': for (let i = 0; i < 2; i++) this.add(x + (R() - 0.5) * 10, y + (R() - 0.5) * 10, 0, -10, 0.5, '#ffffff', 1, 0, 1); break;
      case 'gemburst': for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; this.add(x, y, Math.cos(a) * 50, Math.sin(a) * 50, 0.4, i % 2 ? '#9ad0ff' : '#ffffff', 1, 0, 1); } break;
      case 'poof': for (let i = 0; i < 10; i++) { const a = R() * 6.28; this.add(x, y, Math.cos(a) * 40, Math.sin(a) * 40 - 10, 0.5, R() < 0.5 ? '#ffffff' : '#d8d0e0', 2); } break;
      case 'hearts': for (let i = 0; i < 6; i++) this.add(x + (R() - 0.5) * 16, y, (R() - 0.5) * 20, -30 - R() * 30, 1.0, '#ff6a8a', 2, -10, 2); break;
      case 'stars': for (let i = 0; i < 8; i++) { const a = R() * 6.28; this.add(x, y, Math.cos(a) * 60, Math.sin(a) * 60, 0.5, '#ffe08a', 1, 0, 1); } break;
      case 'smoke': for (let i = 0; i < 3; i++) this.add(x + (R() - 0.5) * 4, y, (R() - 0.3) * 8, -12 - R() * 8, 1.6, R() < 0.5 ? '#d8f0d0' : '#c8d8c8', 2 + (R() < 0.5), -2, 3); break;
      case 'splash': for (let i = 0; i < 12; i++) this.add(x + (R() - 0.5) * 12, y, (R() - 0.5) * 60, -60 - R() * 60, 0.6, R() < 0.5 ? '#9ad0ff' : '#ffffff', 1, 300); break;
      case 'confetti': for (let i = 0; i < 30; i++) this.add(x + (R() - 0.5) * 60, y, (R() - 0.5) * 80, -80 - R() * 80, 1.6, ['#ff5a7a', '#ffd75e', '#5ad0a0', '#5aa0ff', '#c07aff'][i % 5], 2, 120); break;
      case 'hitspark': for (let i = 0; i < 6; i++) { const a = R() * 6.28; this.add(x, y, Math.cos(a) * 70, Math.sin(a) * 70, 0.2, '#fff6c8', 1, 0, 1); } break;
      case 'shockwave': for (let i = 0; i < 16; i++) this.add(x, y - 2, (i < 8 ? -1 : 1) * (40 + (i % 8) * 18), -R() * 20, 0.5, opts.col || '#c8b8a8', 2, 60); break;
      case 'debris': for (let i = 0; i < 8; i++) this.add(x + (R() - 0.5) * 14, y, (R() - 0.5) * 60, -40 - R() * 60, 0.8, opts.col || '#8a6a4a', 2, 400); break;
      case 'feathers': for (let i = 0; i < 8; i++) this.add(x + (R() - 0.5) * 20, y, (R() - 0.5) * 40, -20 - R() * 20, 1.5, R() < 0.5 ? '#b8b8d0' : '#ffffff', 2, 20); break;
      case 'notes': this.add(x, y, 10, -20, 1.2, '#ffe08a', 2, -5, 4); break;
      case 'tossburst': for (let i = 0; i < 10; i++) this.add(x + (R() - 0.5) * 12, y, (R() - 0.5) * 30, 30 + R() * 30, 0.4, '#ffffff', 1); break;
      case 'springpuff': for (let i = 0; i < 6; i++) this.add(x + (R() - 0.5) * 12, y, (R() - 0.5) * 40, -R() * 20, 0.4, '#fff6e0', 1); break;
      case 'crumble': for (let i = 0; i < 6; i++) this.add(x + R() * 16, y + R() * 8, (R() - 0.5) * 20, R() * 20, 0.8, opts.col || '#8a6a4a', 2, 400); break;
      case 'bubblepop': for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; this.add(x, y, Math.cos(a) * 40, Math.sin(a) * 40, 0.4, '#c8f0ff', 1); } break;
      case 'reviveburst': for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; this.add(x, y, Math.cos(a) * 70, Math.sin(a) * 70, 0.6, i % 2 ? '#ffd75e' : '#ff8aa8', 2, 0, 2); } break;
      case 'eggsplat': for (let i = 0; i < 8; i++) this.add(x, y, (R() - 0.5) * 60, -R() * 50, 0.5, R() < 0.5 ? '#ffffff' : '#ffd75e', 1, 300); break;
      case 'lightning': for (let i = 0; i < 10; i++) this.add(x + (R() - 0.5) * 8, y - R() * 40, (R() - 0.5) * 30, -R() * 30, 0.3, '#ffffa0', 1); break;
      case 'bossflash': for (let i = 0; i < 20; i++) { const a = R() * 6.28, s = 40 + R() * 80; this.add(x, y, Math.cos(a) * s, Math.sin(a) * s, 0.7, ['#ffffff', '#ffd75e', '#ff8a5a'][i % 3], 2, 60); } break;
      case 'checkflag': for (let i = 0; i < 10; i++) this.add(x + (R() - 0.5) * 6, y - 20, (R() - 0.5) * 40, -40 - R() * 30, 0.8, ['#5ad0a0', '#ffd75e', '#ffffff'][i % 3], 1, 120); break;
      case 'pvsteam': this.add(x + (R() - 0.5) * 30, y, 0, -10, 1.5, '#ffffff', 2, -2, 3); break;
      case 'doorpuff': for (let i = 0; i < 4; i++) this.add(x + R() * 16, y + R() * 16, (R() - 0.5) * 20, -R() * 10, 0.4, '#e8e0f0', 1); break;
      case 'trail': this.add(x, y, 0, 0, 0.25, opts.col || '#ffffff', 1); break;
      case 'zzz': this.add(x, y, 8, -12, 1.4, '#ffffff', 1, 0, 5); break;
      case 'ripple': this.add(x, y, 0, 0, 0.6, '#c8f0ff', 1, 0, 6); break;
    }
  }
  update(dt) {
    const a = this.p; let w = 0; // in-place compaction: no splice() shuffling, no new arrays per frame
    for (let i = 0; i < a.length; i++) { const q = a[i]; q.life -= dt; if (q.life <= 0) continue; q.vy += q.grav * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.kind === 3) { q.vx *= 0.98; } a[w++] = q; }
    a.length = w;
  }
  draw(g, cx, cy) {
    for (const q of this.p) {
      const x = Math.round(q.x - cx), y = Math.round(q.y - cy); const a = q.life / q.max;
      g.globalAlpha = Math.min(1, a * 2); g.fillStyle = q.col;
      if (q.kind === 2) { g.fillRect(x - 1, y, 1, 1); g.fillRect(x + 1, y, 1, 1); g.fillRect(x - 1, y + 1, 3, 1); g.fillRect(x, y + 2, 1, 1); }
      else if (q.kind === 1 && a > 0.5) { g.fillRect(x, y - 1, 1, 3); g.fillRect(x - 1, y, 3, 1); }
      else if (q.kind === 4) { g.fillRect(x, y, 1, 4); g.fillRect(x - 2, y + 3, 3, 2); g.fillRect(x, y, 3, 1); }
      else if (q.kind === 5) { g.fillRect(x, y, 3, 1); g.fillRect(x + 1, y + 1, 1, 1); g.fillRect(x, y + 2, 3, 1); }
      else if (q.kind === 7) { g.fillRect(x, y, 1, 3); g.fillRect(x - 1, y + 3, 1, 3); } // rain streak, slanted with the wind
      else if (q.kind === 6) { const r = Math.round((1 - a) * 10); g.fillRect(x - r, y, r * 2, 1); }
      else g.fillRect(x, y, q.size, q.size);
    }
    g.globalAlpha = 1;
  }
}
