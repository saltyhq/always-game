// The Pontchartrain Hotel (St. Charles Ave at Josephine, New Orleans) and the St. Charles streetcar, drawn in code.
// Details follow docs/reference/PONTCHARTRAIN_NOTES.md (cream 1927 Moorish/Spanish-revival tower, red awning, emerald vertical neon, oaks with beads,
// chandelier lobby with checkered floor, black + mint rooms, Silver Whistle Cafe with blue tile / white curtains / painted ceiling / round ten-top, Hot Tin rooftop loft bar).
// Signage is approximated in the game pixel font; no real logos.
import { drawText } from './font.js';
import { rng } from './util.js';

const INK = '#1a1220';
const fr = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
function disc(g, cx, cy, r, c) { g.fillStyle = c; for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1); } }
function glow(g, x, y, r, col, a) { const gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; }
const mix = (a, b, t) => { const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

// ---- an old live oak with moss, optionally hung with Mardi Gras beads
export function drawOak(g, x, baseY, h, seed, t, night = 0, beads = true, w = 46) {
  const r = rng(seed); const trunkW = Math.round(w / 6);
  fr(g, '#4a3626', x - trunkW, baseY - h * 0.55, trunkW * 2, h * 0.55); fr(g, '#6a4c34', x - trunkW, baseY - h * 0.55, 2, h * 0.55); fr(g, '#3a2a1c', x - trunkW - 3, baseY - 4, trunkW * 2 + 6, 4);
  const cols = [mix('#2e5a34', '#10182a', night * 0.6), mix('#3e7240', '#10182a', night * 0.6), mix('#245028', '#0a1020', night * 0.6)];
  for (let i = 0; i < 9; i++) { const cx = x + (r() - 0.5) * w * 1.5, cy = baseY - h * 0.6 - r() * h * 0.4, rr = w * (0.28 + r() * 0.2); disc(g, cx, cy, Math.round(rr), cols[i % 3]); }
  for (let i = 0; i < 7; i++) { const cx = x + (r() - 0.5) * w * 1.6, cy = baseY - h * 0.7 - r() * h * 0.3; disc(g, cx - 3, cy - 3, Math.round(w * 0.12), cols[1]); }
  // Spanish moss streamers swaying
  for (let i = 0; i < 12; i++) { const mx = Math.round(x + (r() - 0.5) * w * 1.7), my = Math.round(baseY - h * 0.55 - r() * 4), ml = 6 + Math.floor(r() * 14); for (let k = 0; k < ml; k++) { g.fillStyle = mix('#8a9a80', '#202838', night * 0.65); g.fillRect(mx + Math.round(Math.sin(t * 1.2 + i + k * 0.3) * (k / 6)), my + k, 1, 1); } }
  if (beads) for (let i = 0; i < 7; i++) { const bx = Math.round(x + (r() - 0.5) * w * 1.3), by = Math.round(baseY - h * 0.55 - r() * 10), len = 5 + Math.floor(r() * 7), cs = ['#8a3ac8', '#ffd75e', '#3aa85a', '#e8508a'], c0 = cs[i % 4]; for (let k = 0; k < len; k++) { g.fillStyle = k % 2 ? c0 : '#fff2c0'; g.fillRect(bx + Math.round(Math.sin(t * 1.5 + i) * (k / 5)), by + k, 1, 1); } fr(g, c0, bx - 1, by + len, 3, 1); }
}

// ---- the green St. Charles streetcar, side view (about 78 x 30)
export function drawStreetcarSide(g, x, y, t, night = 0, face = 1, door = 0) {
  g.save(); if (face < 0) { g.translate(x * 2, 0); g.scale(-1, 1); }
  const L = 78, bob = Math.round(Math.sin(t * 9) * 0.6);
  fr(g, INK, x - 1, y - 27 + bob, L + 2, 29); fr(g, '#3a6a3c', x, y - 26 + bob, L, 24); fr(g, '#4a8250', x, y - 26 + bob, L, 2); fr(g, '#2a4a2c', x, y - 8 + bob, L, 6);
  fr(g, '#2a4a2c', x - 1, y - 30 + bob, L + 2, 5); fr(g, '#3a6a3c', x + 2, y - 31 + bob, L - 4, 2);
  for (let i = 0; i < 6; i++) { const wx = x + 6 + i * 11 + (i > 2 ? 4 : 0); fr(g, '#2a2018', wx, y - 22 + bob, 9, 10); fr(g, night > 0.2 ? '#ffd98a' : '#a8c8d8', wx + 1, y - 21 + bob, 7, 8); fr(g, '#3a6a3c', wx + 4, y - 22 + bob, 1, 10); if (i === 2 || i === 4) { fr(g, '#4a2a1a', wx + 2, y - 19 + bob, 2, 3); } }
  fr(g, '#d8c070', x + 3, y - 10 + bob, 36, 1); drawText(g, 'ST. CHARLES', x + 4, y - 9 + bob, '#d8c070', { shadow: false });
  fr(g, '#2a4a2c', x + L - 12, y - 24 + bob, 11, 18); fr(g, night > 0.2 ? '#ffd98a' : '#a8c8d8', x + L - 10, y - 22 + bob, 8, 8); fr(g, '#ffe8a0', x + L - 3, y - 12 + bob, 3, 3);
  fr(g, INK, x + 6, y - 2, 12, 4); fr(g, INK, x + L - 20, y - 2, 12, 4); fr(g, '#7a7a88', x + 8, y - 2, 8, 2); fr(g, '#7a7a88', x + L - 18, y - 2, 8, 2);
  fr(g, '#3a3a44', x + 34, y - 36 + bob, 1, 6); fr(g, '#3a3a44', x + 28, y - 37 + bob, 12, 1);
  if (door) fr(g, '#2a2018', x + 36, y - 22 + bob, 8, 20);
  g.restore();
}

// ---- the hotel tower. Cream, Moorish/Spanish-revival top, red awning, vertical emerald HOTEL neon, PONTCHARTRAIN across the upper floors.
export function drawTower(g, cx, baseY, night, t, floors = 14, fh = 8) {
  const W = 92, H = floors * fh + 22, x0 = Math.round(cx - W / 2), top = baseY - H, wall = mix('#e8dcc0', '#2a2a48', night * 0.62), side = mix('#d0c09a', '#20203c', night * 0.62), trim = mix('#f4ecd8', '#3a3a5c', night * 0.62);
  fr(g, INK, x0 - 1, top + 12, W + 2, H - 11); fr(g, wall, x0, top + 13, W, H - 13); fr(g, side, x0 + W - 12, top + 13, 12, H - 13); fr(g, trim, x0, top + 13, 2, H - 13);
  // setback top with arched arcade and terracotta roof
  fr(g, INK, x0 + 9, top - 1, W - 18, 16); fr(g, wall, x0 + 10, top, W - 20, 15); for (let i = 0; i < 6; i++) { const ax = x0 + 14 + i * 11; fr(g, mix('#3a4a6a', '#ffd88a', night * 0.6), ax, top + 4, 6, 8); fr(g, wall, ax, top + 4, 1, 1); fr(g, wall, ax + 5, top + 4, 1, 1); fr(g, trim, ax + 2, top + 3, 2, 1); }
  fr(g, '#b0583a', x0 + 7, top - 3, W - 14, 4); fr(g, '#8a3e28', x0 + 7, top, W - 14, 1); fr(g, '#d07a52', x0 + 9, top - 3, W - 18, 1);
  fr(g, '#b0583a', x0 + 36, top - 11, 20, 9); fr(g, '#d07a52', x0 + 37, top - 11, 18, 1); fr(g, '#8a3e28', x0 + 36, top - 3, 20, 1); fr(g, '#7a4a30', x0 + 44, top - 15, 3, 4);
  // window grid; a few lit at night
  const rr = rng(2031);
  for (let f = 0; f < floors; f++) for (let c = 0; c < 8; c++) { const wx = x0 + 6 + c * 10, wy = top + 16 + f * fh; if (c === 7 && f >= 1 && f < 9) continue; const lit = night > 0.3 && rr() < 0.38; fr(g, trim, wx - 1, wy - 1, 8, 7); fr(g, lit ? '#ffd88a' : mix('#4a5a7a', '#1a2038', night), wx, wy, 6, 5); if (!lit) fr(g, '#9ab0c8', wx, wy, 6, 1); fr(g, '#7a6a4a', wx + 3, wy, 1, 5); if (f === floors - 1 || f === 0) { fr(g, wall, wx, wy, 1, 1); fr(g, wall, wx + 5, wy, 1, 1); } }
  for (let f = 3; f < floors; f += 3) fr(g, trim, x0, top + 14 + f * fh, W, 1);
  // vertical neon HOTEL down the right side, PONTCHARTRAIN across the upper floors (emerald)
  const neon = mix('#3affa0', '#1aa86a', 0.2 * (1 - night)), fl = Math.sin(t * 13) > 0.97 ? 0.5 : 1;
  const sy = top + 12 + 3 * fh; glow(g, x0 + W - 5, sy + 4 * 9, 28, '#3affa0', 0.26 * (0.4 + night) * fl);
  fr(g, '#10281c', x0 + W - 10, sy - 2, 11, 5 * 10 + 4); 'HOTEL'.split('').forEach((ch, i) => drawText(g, ch, x0 + W - 4, sy + i * 10, fl > 0.7 ? neon : '#2a8a5a', { align: 'center' }));
  const bw = 80; fr(g, '#10281c', x0 + 3, top + 17 + fh * 2 - 3, bw, 9); glow(g, x0 + 3 + bw / 2, top + 17 + fh * 2 + 1, 46, '#3affa0', 0.18 * (0.4 + night) * fl); drawText(g, 'PONTCHARTRAIN', x0 + 3 + bw / 2, top + 17 + fh * 2 - 1, fl > 0.7 ? neon : '#2a8a5a', { align: 'center' });
  // ground floor: arched entrance, red awning, lamps, planters
  const gx = Math.round(cx), gy = baseY; fr(g, side, x0, gy - 22, W, 22); fr(g, trim, x0, gy - 22, W, 1);
  fr(g, '#2a1a10', gx - 12, gy - 18, 24, 18); fr(g, '#d8a848', gx - 11, gy - 17, 10, 17); fr(g, '#d8a848', gx + 1, gy - 17, 10, 17); fr(g, '#ffe28a', gx - 10, gy - 15, 8, 8); fr(g, '#ffe28a', gx + 2, gy - 15, 8, 8); fr(g, '#8a6a2a', gx - 1, gy - 17, 2, 17);
  for (let i = 0; i < 22; i++) { fr(g, i % 2 ? '#b0383a' : '#f0e4d0', gx - 22 + i * 2, gy - 26, 2, 4 + (i % 2)); } fr(g, '#8a2a30', gx - 23, gy - 28, 46, 3); fr(g, '#d05a58', gx - 22, gy - 28, 44, 1); fr(g, '#3a8a5a', gx - 23, gy - 29, 46, 1);
  [-30, 30].forEach((o) => { fr(g, '#2a3a2a', gx + o - 3, gy - 7, 7, 7); fr(g, '#3a8a4a', gx + o - 5, gy - 14, 4, 8); fr(g, '#4aa05a', gx + o, gy - 13, 4, 7); fr(g, '#4aa05a', gx + o - 2, gy - 16, 3, 9); });
  fr(g, '#d8d0c0', gx - 20, gy - 3, 40, 3); fr(g, '#b8b0a0', gx - 22, gy - 1, 44, 2);
  if (night > 0.2) { glow(g, gx - 22, gy - 20, 12, '#ffd88a', 0.3); glow(g, gx + 22, gy - 20, 12, '#ffd88a', 0.3); }
  return { top, x0, W, H };
}

// ---------------------------------------------------------------- scene backdrops for the cutscenes (stage is 22 tiles wide, ox = left edge)
export function drawPontExterior(g, VW, VH, gy, t, ox, night = 0) {
  const sky = g.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, mix('#a8aee0', '#0c1030', night)); sky.addColorStop(0.55, mix('#f6d2c8', '#2a2a5a', night)); sky.addColorStop(1, mix('#ffe8c4', '#5a4a6a', night)); g.fillStyle = sky; g.fillRect(0, 0, VW, gy);
  if (night > 0.3) { g.fillStyle = '#fff6d8'; g.globalAlpha = night; for (let i = 0; i < 30; i++) g.fillRect((i * 97 + 11) % VW, (i * 41) % Math.round(gy * 0.5), 1, 1); g.globalAlpha = 1; }
  // low roofs of the Garden District far down the avenue
  for (let i = 0; i < 12; i++) { const hx = i * 44 - 10; fr(g, mix('#b8a8b0', '#1e2038', night), hx, gy - 40 - (i % 3) * 4, 36, 30); fr(g, mix('#a09098', '#161830', night), hx - 2, gy - 42 - (i % 3) * 4, 40, 3); }
  const cx = ox + 11 * 16 + 8; drawTower(g, cx, gy - 14, night, t, 12, 7);
  for (let y = gy; y < VH; y += 6) for (let x = ((y / 6) % 2) * 9; x < VW; x += 18) { fr(g, '#8a8490', x, y, 17, 5); fr(g, '#a49eac', x, y, 17, 1); } fr(g, '#6a6470', 0, gy, VW, 1);
  // street and neutral ground
  fr(g, '#5a5660', 0, gy - 14, VW, 14); fr(g, '#7a7684', 0, gy - 14, VW, 1); fr(g, '#d8d0c0', 0, gy - 5, VW, 1);
  fr(g, '#4a8a44', 0, gy - 4, VW, 4); fr(g, '#6ab05c', 0, gy - 4, VW, 1);
  // rails
  fr(g, '#4a4650', 0, gy - 9, VW, 1); fr(g, '#4a4650', 0, gy - 7, VW, 1);
  // two big oaks out front, hung with beads
  drawOak(g, ox + 3 * 16, gy - 4, 94, 77, t, night, true, 52); drawOak(g, ox + 19.5 * 16, gy - 4, 98, 91, t, night, true, 52);
  // the streetcar rolling past
  const sx = ((t * 22) % (VW + 200)) - 120; drawStreetcarSide(g, Math.round(sx), gy - 6, t, night);
  fr(g, '#2a5a3a', ox + 8 * 16, gy - 28, 2, 24); fr(g, '#3aa85a', ox + 8 * 16 - 3, gy - 34, 9, 8); drawText(g, 'STOP', ox + 8 * 16 + 1, gy - 32, '#fff6e0', { align: 'center' });
}
export function drawPontLobby(g, VW, VH, gy, t, ox) {
  fr(g, '#1e4a4c', 0, 0, VW, gy); for (let x = 0; x < VW; x += 22) { fr(g, '#245a5a', x, 0, 1, gy); } fr(g, '#2a5a58', 0, gy - 40, VW, 1); fr(g, '#5a3a24', 0, gy - 39, VW, 40);
  for (let x = 4; x < VW; x += 26) { fr(g, '#4a2e1c', x, gy - 36, 20, 30); fr(g, '#6a4630', x + 2, gy - 34, 16, 26); }
  // checkered terrazzo floor
  for (let y = 0; y < VH - gy; y += 8) for (let x = 0; x < VW; x += 12) fr(g, ((x / 12 + y / 8) | 0) % 2 ? '#e8dcc0' : '#2a2a30', x, gy + y, 12, 8); fr(g, '#8a6a2a', 0, gy, VW, 1);
  // chandeliers (crystal) swaying a hair
  [4, 11, 18].forEach((tx, i) => { const x = ox + tx * 16 + 8, y = 74 + Math.round(Math.sin(t + i) * 1); fr(g, '#8a6a2a', x, 0, 1, y - 6); fr(g, '#d8a848', x - 8, y - 6, 17, 2); for (let k = -3; k <= 3; k++) { fr(g, '#d8a848', x + k * 3, y - 4, 1, 4); fr(g, Math.floor(t * 3 + k + i) % 5 === 0 ? '#fff6c0' : '#ffe28a', x + k * 3 - 1, y - 6, 3, 2); fr(g, '#e8f4ff', x + k * 3, y, 1, 3 + (k & 1)); } glow(g, x, y, 34, '#ffd88a', 0.22); });
  // floral curtains and a window onto the avenue
  fr(g, '#2a1a10', ox + 14 * 16, 72, 52, 62); fr(g, '#b8d8e8', ox + 14 * 16 + 3, 75, 46, 56); fr(g, '#4a8a44', ox + 14 * 16 + 3, 116, 46, 15); for (let i = 0; i < 14; i++) { fr(g, '#d878a0', ox + 14 * 16 - 4 + (i * 7) % 12, 74 + i * 4, 3, 3); fr(g, '#e8c0d0', ox + 14 * 16 + 44 + (i * 5) % 10, 74 + i * 4, 3, 3); } fr(g, '#b05a78', ox + 14 * 16 - 6, 72, 10, 64); fr(g, '#b05a78', ox + 14 * 16 + 48, 72, 10, 64);
  // front desk with the key rack (red tassels) and the brass letterbox
  fr(g, '#3a2418', ox + 2 * 16, gy - 24, 6 * 16, 26); fr(g, '#6a4630', ox + 2 * 16, gy - 25, 6 * 16, 3); fr(g, '#8a6a2a', ox + 2 * 16, gy - 23, 6 * 16, 1);
  fr(g, '#2a1a10', ox + 3 * 16, 82, 56, 40); for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { fr(g, '#d8a848', ox + 3 * 16 + 4 + c * 9, 86 + r * 12, 2, 5); fr(g, '#c83a3a', ox + 3 * 16 + 4 + c * 9, 91 + r * 12, 2, 4); }
  drawText(g, 'FRONT DESK', ox + 5 * 16, 72, '#e8d8a8', { align: 'center', outline: '#2a1a10' });
  fr(g, '#8a6a2a', ox + 9 * 16, 86, 11, 26); fr(g, '#d8a848', ox + 9 * 16 + 1, 87, 9, 24); fr(g, '#2a1a10', ox + 9 * 16 + 2, 94, 7, 2); fr(g, '#fff6c0', ox + 9 * 16 + 2, 89, 3, 3);
  // palms in brass planters
  [ox + 1 * 16, ox + 13 * 16, ox + 21 * 16].forEach((px0, i) => { fr(g, '#8a6a2a', px0 - 5, gy - 14, 12, 14); fr(g, '#d8a848', px0 - 5, gy - 14, 12, 2); for (let k = 0; k < 6; k++) { const a = -0.4 + k * 0.5, lx = Math.round(Math.cos(a) * 14), ly = Math.round(-Math.sin(a * 1.3) * 12); for (let s = 0; s < 12; s++) fr(g, k % 2 ? '#3a8a4a' : '#4aa05a', px0 + Math.round(lx * s / 12) * (k > 2 ? -1 : 1), gy - 18 - Math.round(s * (ly < 0 ? 1.1 : 0.8)) + Math.round(s * s / 22), 2, 1); } });
}
export function drawPontRoom(g, VW, VH, gy, t, ox) {
  fr(g, '#8cc8a8', 0, 0, VW, gy); for (let x = 0; x < VW; x += 14) fr(g, '#7ab898', x, 0, 1, gy); fr(g, '#1a1a22', 0, gy - 34, VW, 34); fr(g, '#2e2e3a', 0, gy - 35, VW, 2); fr(g, '#d8a848', 0, gy - 36, VW, 1);
  // window onto St. Charles at night: oaks and neon glow
  const wx = ox + 15 * 16, wy = 72; fr(g, '#2a1a22', 0, gy, VW, VH - gy); for (let x = 0; x < VW; x += 22) fr(g, '#1a1018', x, gy, 1, VH - gy); fr(g, '#1a1a22', wx - 2, wy - 2, 60, 62); fr(g, '#10142e', wx, wy, 56, 58); for (let i = 0; i < 10; i++) fr(g, '#fff6d8', wx + 3 + (i * 17) % 50, wy + 3 + (i * 11) % 20, 1, 1); disc(g, wx + 14, wy + 50, 14, '#1c3a30'); disc(g, wx + 40, wy + 52, 16, '#183228'); fr(g, '#3affa0', wx + 46, wy + 6, 3, 30); glow(g, wx + 47, wy + 20, 24, '#3affa0', 0.22); fr(g, '#1a1a22', wx + 27, wy, 2, 58);
  fr(g, '#b8383a', wx - 8, wy - 4, 12, 66); fr(g, '#d05a58', wx - 6, wy - 4, 2, 66); fr(g, '#b8383a', wx + 52, wy - 4, 12, 66); fr(g, '#d05a58', wx + 54, wy - 4, 2, 66);
  // bed with tufted green headboard, white linens, red pillows
  const bx = ox + 2 * 16; fr(g, '#2a6a4a', bx - 2, gy - 62, 128, 44); fr(g, '#3a8a64', bx, gy - 60, 124, 40); for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) { fr(g, '#1e5a3e', bx + 8 + c * 15, gy - 54 + r * 12, 2, 2); fr(g, '#4aa078', bx + 6 + c * 15, gy - 55 + r * 12, 4, 1); }
  fr(g, '#1a1a22', bx - 4, gy - 22, 132, 8); fr(g, '#f4efe6', bx, gy - 36, 124, 18); fr(g, '#dcd4c6', bx, gy - 24, 124, 4); fr(g, '#b8383a', bx + 8, gy - 44, 24, 12); fr(g, '#d05a58', bx + 8, gy - 44, 24, 3); fr(g, '#f4efe6', bx + 40, gy - 44, 24, 12); fr(g, '#b8383a', bx + 92, gy - 44, 22, 12); fr(g, '#3a8a64', bx + 60, gy - 34, 64, 6);
  // layered Moroccan rug
  fr(g, '#6a2a2a', ox + 3 * 16, gy + 4, 7 * 16, 22); fr(g, '#2a6a6a', ox + 3 * 16 + 4, gy + 7, 7 * 16 - 8, 16); for (let i = 0; i < 12; i++) { fr(g, '#f0e0b0', ox + 3 * 16 + 10 + i * 8, gy + 12 + (i % 2) * 4, 3, 3); } fr(g, '#d8a848', ox + 3 * 16 + 4, gy + 7, 7 * 16 - 8, 1);
  // bedside lamp (warm), black lacquer nightstand, "do not disturb" tag
  fr(g, '#1a1a22', ox + 12 * 16, gy - 20, 22, 20); fr(g, '#2e2e3a', ox + 12 * 16, gy - 21, 22, 2); fr(g, '#d8a848', ox + 12 * 16 + 9, gy - 32, 3, 11); fr(g, '#f4e8c0', ox + 12 * 16 + 3, gy - 42, 16, 12); glow(g, ox + 12 * 16 + 11, gy - 36, 38, '#ffd88a', 0.32);
  fr(g, '#b8383a', ox + 19 * 16, gy - 20, 18, 20); fr(g, '#d05a58', ox + 19 * 16, gy - 20, 18, 3); fr(g, '#8a2a30', ox + 19 * 16 + 2, gy - 6, 14, 6);
}
export function drawPontCafe(g, VW, VH, gy, t, ox) {
  fr(g, '#f0e4cc', 0, 0, VW, gy); // plaster
  // painted Moorish ceiling band (ochre, teal, terracotta) -- the cafe keeps the building's original painted ceiling
  fr(g, '#5a3a24', 0, 0, VW, 4); for (let x = 0; x < VW; x += 12) { fr(g, '#c8902a', x, 4, 12, 10); fr(g, '#2a7a7a', x + 2, 6, 8, 6); fr(g, '#b0583a', x + 4, 8, 4, 2); fr(g, '#f0e4cc', x + 5, 4, 2, 2); fr(g, '#2a7a7a', x, 4, 1, 10); } fr(g, '#5a3a24', 0, 14, VW, 2);
  // blue tile wainscot
  fr(g, '#5a8ab8', 0, gy - 40, VW, 40); for (let y = gy - 40; y < gy; y += 8) fr(g, '#8ab0d8', 0, y, VW, 1); for (let x = 0; x < VW; x += 8) fr(g, '#8ab0d8', x, gy - 40, 1, 40); fr(g, '#e8f0f8', 0, gy - 41, VW, 2);
  // window with fluffy white Venetian curtains and morning light
  const wx = ox + 13 * 16, wy = 74; fr(g, '#5a3a24', wx - 2, wy - 2, 66, 70); fr(g, '#d8ecf8', wx, wy, 62, 66); fr(g, '#8ac86a', wx, wy + 50, 62, 16); disc(g, wx + 40, wy + 48, 12, '#4a8a44'); fr(g, '#5a3a24', wx + 30, wy, 2, 66);
  for (let k = 0; k < 4; k++) { const sw = Math.round(Math.sin(t * 0.8 + k) * 1); fr(g, '#fffdf8', wx - 8 + k * 3, wy - 4 + sw, 4, 70); fr(g, '#e8e4dc', wx - 8 + k * 3 + 3, wy - 4, 1, 70); fr(g, '#fffdf8', wx + 56 + k * 3, wy - 4 - sw, 4, 70); fr(g, '#e8e4dc', wx + 56 + k * 3, wy - 4, 1, 70); }
  g.globalAlpha = 0.14; g.fillStyle = '#fff6c0'; g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx + 62, wy); g.lineTo(wx + 20, gy + 14); g.lineTo(wx - 70, gy + 14); g.fill(); g.globalAlpha = 1;
  // framed cartoon art
  [[3, 92], [6, 88], [9, 94]].forEach(([tx, ty], i) => { fr(g, '#5a3a24', ox + tx * 16 - 2, ty, 24, 24); fr(g, '#fffdf4', ox + tx * 16, ty + 2, 20, 20); fr(g, i === 1 ? '#c8402a' : '#2a7a7a', ox + tx * 16 + 4, ty + 6, 12, 8); fr(g, '#1a1220', ox + tx * 16 + 6, ty + 8, 2, 2); fr(g, '#1a1220', ox + tx * 16 + 11, ty + 8, 2, 2); fr(g, '#1a1220', ox + tx * 16 + 7, ty + 12, 6, 1); });
  // hanging cafe sign (pixel font) with a little silver whistle
  fr(g, '#3a2a1c', ox + 3 * 16 - 2, 70, 2, 6); fr(g, '#3a2a1c', ox + 10 * 16, 70, 2, 6); fr(g, '#1a3a5a', ox + 3 * 16 - 4, 75, 120, 11); fr(g, '#d8ecf8', ox + 3 * 16 - 3, 76, 118, 1); drawText(g, 'SILVER WHISTLE CAFE', ox + 3 * 16 + 52, 78, '#f4f4ff', { align: 'center' }); fr(g, '#c8ccd8', ox + 3 * 16 + 106, 79, 5, 2); fr(g, '#e8ecf4', ox + 3 * 16 + 104, 78, 3, 3);
  // counter with espresso machine and a case of blueberry muffins
  const cx0 = ox + 15 * 16 + 24; fr(g, '#5a3a24', cx0, gy - 30, 6 * 16 - 20, 32); fr(g, '#8a5a38', cx0, gy - 31, 6 * 16 - 20, 3); fr(g, '#3a2418', cx0 + 2, gy - 26, 6 * 16 - 24, 26);
  fr(g, '#c8ccd8', cx0 + 8, gy - 46, 22, 15); fr(g, '#e8ecf4', cx0 + 8, gy - 46, 22, 3); fr(g, '#1a1220', cx0 + 12, gy - 38, 3, 4); fr(g, '#1a1220', cx0 + 22, gy - 38, 3, 4); fr(g, '#b8383a', cx0 + 17, gy - 43, 3, 2); if (Math.floor(t * 2) % 2) { fr(g, '#e8f0ff', cx0 + 13, gy - 50 - Math.round(t * 4 % 4), 1, 2); }
  fr(g, INK, cx0 + 40, gy - 42, 32, 12); fr(g, '#d8ecf8', cx0 + 41, gy - 41, 30, 10); for (let i = 0; i < 5; i++) { fr(g, '#c8905a', cx0 + 44 + i * 6, gy - 37, 5, 4); fr(g, '#4a4a98', cx0 + 45 + i * 6, gy - 38, 3, 2); }
  // the historic round ten-top in the corner, with chairs, cups and a newspaper
  const tx0 = ox + 1 * 16 + 24, ty0 = gy - 10; fr(g, '#3a2a1c', tx0 - 2, ty0 - 4, 4, 14); fr(g, '#6a4630', tx0 - 40, ty0 - 8, 84, 6); fr(g, '#8a5a38', tx0 - 40, ty0 - 9, 84, 2); fr(g, '#f4f0e8', tx0 - 20, ty0 - 13, 14, 5); fr(g, '#4a4a58', tx0 - 18, ty0 - 12, 10, 1); fr(g, '#ffffff', tx0 + 12, ty0 - 13, 5, 5); fr(g, '#3a2418', tx0 + 13, ty0 - 12, 3, 2); [-34, -14, 12, 32].forEach((o) => { fr(g, '#4a2e1c', tx0 + o - 4, ty0 - 24, 8, 3); fr(g, '#4a2e1c', tx0 + o - 4, ty0 - 21, 1, 14); fr(g, '#4a2e1c', tx0 + o + 3, ty0 - 21, 1, 14); });
  // tile floor
  for (let y = 0; y < VH - gy; y += 8) for (let x = 0; x < VW; x += 12) fr(g, ((x / 12 + y / 8) | 0) % 2 ? '#f4efe6' : '#a8b8c8', x, gy + y, 12, 8); fr(g, '#5a3a24', 0, gy, VW, 1);
}
export function drawPontRoof(g, VW, VH, gy, t, ox) {
  // night skyline from Hot Tin: Superdome, downtown towers, the Crescent City Connection cantilever bridge over the Mississippi
  const sky = g.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, '#080a24'); sky.addColorStop(0.6, '#1a2050'); sky.addColorStop(1, '#4a3a6a'); g.fillStyle = sky; g.fillRect(0, 0, VW, gy);
  for (let i = 0; i < 46; i++) { const tw = Math.sin(t * 2 + i) > 0.6; g.fillStyle = tw ? '#ffffff' : '#c8d0f0'; g.fillRect((i * 83 + 9) % VW, (i * 37) % Math.round(gy * 0.45), 1, 1); }
  disc(g, VW * 0.82, 26, 7, '#fff2d0'); glow(g, VW * 0.82, 26, 30, '#fff2d0', 0.2);
  const hz = gy - 32; fr(g, '#10142e', 0, hz, VW, 40); for (let i = 0; i < 40; i++) fr(g, i % 3 ? '#3a4a78' : '#8aa0d0', (i * 53 + Math.floor(t * 6)) % VW, hz + 3 + (i * 13) % 26, 5, 1);
  const r = rng(404); let x = 0; while (x < VW) { const w = 14 + Math.floor(r() * 18), h = 20 + Math.floor(r() * 50); fr(g, '#161a3a', x, hz - h, w, h); for (let wy = hz - h + 3; wy < hz - 2; wy += 5) for (let wx = x + 2; wx < x + w - 2; wx += 4) if (r() < 0.45) fr(g, r() < 0.8 ? '#ffd88a' : '#9ad8ff', wx, wy, 2, 2); x += w + 2; }
  // Superdome: wide low dome, lit rim
  const dx = ox + 3 * 16; fr(g, '#1c2248', dx - 44, hz - 16, 88, 16); for (let k = 0; k < 44; k++) { const hh = Math.round(Math.sqrt(1 - (k / 44) * (k / 44)) * 22); fr(g, '#1c2248', dx - k, hz - 16 - hh, 1, hh); fr(g, '#1c2248', dx + k, hz - 16 - hh, 1, hh); } fr(g, '#ffd88a', dx - 44, hz - 17, 88, 1); fr(g, '#8aa0e0', dx - 30, hz - 36, 60, 1);
  // bridge: two cantilever towers, lit deck
  const by = hz - 8; fr(g, '#2a2e58', 0, by, VW, 2); for (let i = 0; i < VW; i += 6) fr(g, '#ffd88a', i, by - 1, 1, 1); [VW * 0.62, VW * 0.9].forEach((px0) => { for (let k = -50; k <= 50; k++) { const hh = Math.round(24 * Math.max(0, 1 - Math.abs(k) / 50)); fr(g, '#2a2e58', px0 + k, by - hh - 1, 1, 2); if (k % 6 === 0) fr(g, '#2a2e58', px0 + k, by - hh, 1, hh); } fr(g, '#3a4078', px0 - 3, by - 25, 6, 34); fr(g, '#ff6a6a', px0 - 1, by - 28, 2, 2); });
  // reflections on the river
  for (let i = 0; i < 18; i++) { fr(g, '#ffd88a', (i * 71 + 13) % VW, hz + 5 + (i * 7) % 22, 1, 3 + (i % 3)); }
  // pressed-tin ceiling over the left half, lamps, glass accordion doors
  fr(g, '#4a4a60', 0, 0, ox + 11 * 16, 24); for (let y = 2; y < 22; y += 4) for (let x = (y / 4) % 2 ? 0 : 5; x < ox + 11 * 16; x += 10) { fr(g, '#8a8aa8', x, y, 4, 1); fr(g, '#6a6a88', x + 1, y + 1, 2, 2); } fr(g, '#2a2a3c', 0, 24, ox + 11 * 16, 2);
  [2, 6, 9].forEach((tx, i) => { const lx = ox + tx * 16 + 8; fr(g, '#2a2a3c', lx, 26, 1, 8); fr(g, '#d8a848', lx - 4, 34, 9, 5); glow(g, lx, 40, 26, '#ffc860', 0.34); });
  for (let k = 0; k < 4; k++) { const ax = ox + 11 * 16 + k * 26; fr(g, '#2a2a3c', ax, 26, 3, gy - 26); fr(g, '#3a3a58', ax + 3, 26, 23, 3); g.globalAlpha = 0.12; g.fillStyle = '#9ad8ff'; g.fillRect(ax + 3, 29, 23, gy - 30); g.globalAlpha = 1; }
  // interior floor (warm boards) and furniture: L-shaped bar, rattan chairs, couch, bookshelf of curios, typewriter table
  fr(g, '#3a2418', 0, gy, VW, VH - gy); for (let x = 0; x < VW; x += 24) fr(g, '#2a1a10', x, gy, 1, VH - gy); fr(g, '#6a4630', 0, gy, VW, 1);
  fr(g, '#4a2a18', ox + 18 * 16, gy - 30, 86, 32); fr(g, '#b8683a', ox + 18 * 16, gy - 31, 86, 3); fr(g, '#2a1a10', ox + 18 * 16 + 4, gy - 26, 78, 24); [0, 1, 2].forEach((i) => { fr(g, '#c8783a', ox + 18 * 16 + 8 + i * 22, gy - 41, 8, 10); fr(g, '#e8a060', ox + 18 * 16 + 9 + i * 22, gy - 40, 2, 8); });
  fr(g, '#4a2a2a', ox + 4 * 16, gy - 20, 70, 22); fr(g, '#6a3a3a', ox + 4 * 16, gy - 30, 70, 12); fr(g, '#3a1a1a', ox + 4 * 16 + 2, gy - 8, 66, 6); fr(g, '#7a4a4a', ox + 4 * 16 + 4, gy - 28, 14, 8); fr(g, '#7a4a4a', ox + 4 * 16 + 52, gy - 28, 14, 8);
  [ox + 1 * 16, ox + 10 * 16].forEach((x0) => { fr(g, '#c8a468', x0, gy - 22, 18, 3); fr(g, '#a8844a', x0 + 2, gy - 34, 14, 14); for (let k = 0; k < 5; k++) { fr(g, '#d8b478', x0 + 3 + k * 3, gy - 33, 1, 12); } fr(g, '#a8844a', x0 + 1, gy - 19, 2, 19); fr(g, '#a8844a', x0 + 15, gy - 19, 2, 19); });
  fr(g, '#3a2418', ox + 20 * 16 + 10, 44, 64, 52); for (let sh = 0; sh < 3; sh++) { fr(g, '#6a4630', ox + 20 * 16 + 10, 56 + sh * 14, 64, 2); for (let b = 0; b < 8; b++) fr(g, ['#b8383a', '#2a6a6a', '#d8a848', '#4a4a98'][b % 4], ox + 20 * 16 + 14 + b * 7, 46 + sh * 14 + (b % 3), 5, 10 - (b % 3)); }
  fr(g, '#4a2e1c', ox + 7 * 16 + 4, gy - 16, 22, 3); fr(g, '#2a2a30', ox + 7 * 16 + 8, gy - 22, 14, 6); fr(g, '#8a8a98', ox + 7 * 16 + 9, gy - 21, 12, 2);
}
