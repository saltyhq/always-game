// "ST. CHARLES STREETCAR": a calm, cozy ride. No fail, no timers, no platforming.
// Interior cutaway of the olive-green car (wooden bench, brass rail, bare bulbs, open windows, bell cord) while St. Charles Avenue scrolls past with parallax.
import { Audio } from './audio.js';
import { Input } from './input.js';
import { Net } from './net.js';
import { drawText, wrapText } from './font.js';
import { clamp, rng, mix } from './util.js';
import { drawOak, drawTower } from './pont.js';

const INK = '#1a1220', CREAM = '#fff6e0', GOLD = '#ffd75e';
const fr = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
function disc(g, cx, cy, r, c) { g.fillStyle = c; for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1); } }
function glow(g, x, y, r, col, a) { const gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; }
function panel(g, x, y, w, h, col = '#2a1e3a', edge = '#4a3a66') { g.fillStyle = INK; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = col; g.fillRect(x, y, w, h); g.fillStyle = edge; g.fillRect(x, y, w, 1); }
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- the route (world distance D, outbound to the park and back to the hotel)
export const ROUTE = { turn: 5300, end: 9700, stops: [2600, 5300, 9700], vmax: 88 }; // Jim t150u: no mini drags; ~2 min ride with stops
export const wdOf = (D) => (D <= ROUTE.turn ? D : 2 * ROUTE.turn - D);
const SIGHTS = [
  { id: 'hotel', cwd: 900, hw: 54, label: 'The Pontchartrain Hotel!', fact: 'Our hotel. Cream tower, red awning, green neon.' },
  { id: 'mansion', cwd: 1700, hw: 70, label: 'Garden District mansions', fact: 'Columns, iron lace balconies and magnolias.' },
  { id: 'mansion2', cwd: 3300, hw: 70, label: 'Another mansion', fact: 'Every porch has a rocking chair.' },
  { id: 'cemetery', cwd: 2420, hw: 80, label: 'Lafayette Cemetery No. 1', fact: 'White tombs like tiny houses.' },
  { id: 'palace', cwd: 2900, hw: 44, label: 'Commander\'s Palace', fact: 'A famous restaurant, a few blocks off the avenue.' },
  { id: 'kid', cwd: 2640, hw: 26, label: 'A jazz kid on the corner', fact: 'Trumpet case open. He is very good.' },
  { id: 'campus', cwd: 4150, hw: 80, label: 'Loyola and Tulane', fact: 'Stone towers and quads across from the park.' },
  { id: 'park', cwd: 5050, hw: 80, label: 'Audubon Park', fact: 'Huge old oaks, lagoons and joggers.' },
  // sightseeing pass: TINY details you can only make out (and tap) with the window zoomed in (pinch, >= 1.6x). h = height above the sidewalk
  { id: 'cat', tiny: 1, cwd: 1290, hw: 10, h: 26, label: 'A black cat on a porch rail', fact: 'Luna\'s New Orleans cousin. Judging you.' },
  { id: 'parrot', tiny: 1, cwd: 2010, hw: 10, h: 34, label: 'A parrot on a balcony', fact: 'A green parrot. He says WHO DAT. Twice.' },
  { id: 'praline', tiny: 1, cwd: 2760, hw: 12, h: 8, label: 'A praline cart', fact: 'Pralines, three dollars. You should have hopped off.' },
  { id: 'umbrella', tiny: 1, cwd: 3460, hw: 10, h: 22, label: 'A second-line umbrella', fact: 'A second line is going by a block over. Somebody always is.' },
  { id: 'pelican', tiny: 1, cwd: 4620, hw: 10, h: 40, label: 'A pelican on a lamp post', fact: 'A brown pelican. The state bird. Extremely serious about it.' },
  { id: 'carving', tiny: 1, cwd: 4990, hw: 10, h: 18, label: 'Initials in an oak', fact: 'Somebody carved J + S into this oak. ...Wait.' },
];
export const TINY = SIGHTS.filter(q => q.tiny).map(q => q.id), ZMIN = 1.6, ZMAX = 3;
const ITEMS = [ // collectibles seen out the windows (f = 1 near layer, 0.55 mid layer)
  { id: 'a53', cwd: 1500, f: 1, kind: 'beads', label: 'Oak Beads' },
  { id: 'a54', cwd: 1950, f: 0.55, kind: 'postcard', label: 'Garden District Postcard' },
  { id: 'm117', cwd: 3150, f: 0.55, kind: 'leaf', label: 'Iron Leaf' },
  { id: 'm118', cwd: 4850, f: 1, kind: 'acorn', label: 'Live Oak Acorn' },
];
const ITEM_IDS = ITEMS.map(i => i.id);
const PEDS = ['kit', 'lupe', 'nana', 'dex', 'ruiz', 'sal'];
const PAL = ['#f4efe0', '#ecd8c8', '#d6e8d0', '#ecd0dc', '#c8d8ec', '#f0e0b0', '#e8c8a8'];

// ---------------------------------------------------------------- layout
export function layout(VW, VH, s) {
  const y0 = 22, winBot = VH - 96, bench = VH - 56, floor = VH - 28;
  const slots = [0.14, 0.32, 0.5, 0.68, 0.86].map(f => Math.round(VW * f)), posts = [0.05, 0.23, 0.41, 0.59, 0.77, 0.95].map(f => Math.round(VW * f));
  const by = VH - s.b - 17, labels = ['<', '>', 'STAND', 'BELL', 'WAVE', 'HOP OFF'], ws = [26, 26, 46, 40, 40, 52];
  const tot = ws.reduce((a, b) => a + b, 0) + 5 * 5; let x = Math.round((VW - tot) / 2); const btns = [];
  labels.forEach((l, i) => { btns.push({ x, y: by, w: ws[i], h: 14, k: i, label: l }); x += ws[i] + 5; });
  return { y0, winBot, bench, floor, slots, posts, btns, gy: winBot - 14, btnZ: { x: VW - s.r - 44, y: y0 + 4, w: 38, h: 12 } };
}

// ---------------------------------------------------------------- scenery
function skyAt(tod) {
  const K = [[0, '#6faee0', '#ffe2a6'], [0.4, '#b98cbc', '#ffb87a'], [0.7, '#3a3072', '#e07a6a'], [1, '#0c1034', '#34305e']];
  let i = 0; while (i < K.length - 2 && tod > K[i + 1][0]) i++;
  const t = clamp((tod - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1);
  return [mix(K[i][1], K[i + 1][1], t), mix(K[i][2], K[i + 1][2], t)];
}
function mansion(g, x, b, w, h, pal, night, seed, t) {
  const body = mix(pal, '#1c1c3c', night * 0.72), shade = mix(pal, '#2a2a4a', 0.28 + night * 0.5), trim = mix('#fffdf4', '#3a3a5c', night * 0.7), dark = mix('#2a3a2a', '#0c1020', night * 0.6);
  fr(g, INK, x - 1, b - h - 1, w + 2, h + 1); fr(g, body, x, b - h, w, h);
  fr(g, shade, x, b - h, 4, h); fr(g, trim, x, b - h * 0.52, w, 2);
  const cols = Math.max(3, Math.floor(w / 14)); for (let c = 0; c < cols; c++) { const cx = x + 5 + c * ((w - 12) / (cols - 1)); fr(g, trim, cx, b - h * 0.52 + 2, 3, h * 0.52 - 2); fr(g, trim, cx - 1, b - 3, 5, 3); }
  for (let k = 0; k < w; k += 2) fr(g, '#2a2430', x + k, b - h * 0.52 - 5 + (k % 4 ? 1 : 0), 1, 5); fr(g, '#2a2430', x, b - h * 0.52 - 6, w, 1);
  const rr = rng(seed);
  for (let c = 0; c < cols - 1; c++) { const wx = x + 8 + c * ((w - 12) / (cols - 1)), lit = night > 0.4 && rr() < 0.7; fr(g, dark, wx - 1, b - h + 6, 7, 11); fr(g, lit ? '#ffd88a' : mix('#7a9ab8', '#202850', night), wx + 1, b - h + 7, 3, 9); if (lit) glow(g, Math.round(wx + 2), b - h + 11, 12, '#ffcc66', 0.22); }
  for (let c = 0; c < cols - 1; c++) { const wx = x + 8 + c * ((w - 12) / (cols - 1)); fr(g, dark, wx - 1, b - h * 0.34, 7, 11); fr(g, night > 0.45 && c % 2 ? '#ffd88a' : mix('#7a9ab8', '#202850', night), wx + 1, b - h * 0.34 + 1, 3, 9); }
  fr(g, mix('#6a4a4a', '#201830', night * 0.7), x - 3, b - h - 3, w + 6, 4); for (let k = 0; k < 9; k++) fr(g, mix('#7a5a5a', '#281c38', night * 0.7), x + w / 2 - 9 + k, b - h - 12 + Math.abs(k - 4) * 1, 1, 9 - Math.abs(k - 4));
  fr(g, trim, x + w / 2 - 3, b - h - 8, 6, 4); fr(g, mix('#8a5a4a', '#201830', night * 0.6), x + w - 9, b - h - 12, 4, 8);
}
function shotgun(g, x, b, w, h, pal, night, seed) {
  const body = mix(pal, '#1c1c3c', night * 0.72), trim = mix('#fffdf4', '#3a3a5c', night * 0.7);
  fr(g, INK, x - 1, b - h - 1, w + 2, h + 1); fr(g, body, x, b - h, w, h); fr(g, trim, x, b - 3, w, 3);
  for (let i = 0; i < 6; i++) fr(g, mix('#6a4a5a', '#201830', night * 0.6), x - 2 + i, b - h - 6 + Math.abs(i - 2), w + 4 - i * 2, 1);
  fr(g, mix('#6a4a5a', '#201830', night * 0.6), x - 2, b - h - 1, w + 4, 2);
  const lit = night > 0.4; fr(g, '#2a3a2a', x + 4, b - h + 8, 6, 10); fr(g, lit ? '#ffd88a' : '#9ab8d0', x + 5, b - h + 9, 4, 8); fr(g, '#4a2a1a', x + w - 12, b - 18, 8, 18); fr(g, '#d8b848', x + w - 6, b - 9, 1, 1);
}
function brick(g, x, b, w, h, night, seed) {
  const body = mix(['#a85a4a', '#b8704a', '#8a4a4a', '#c88a5a'][seed % 4], '#1a1c38', night * 0.7), r = rng(seed);
  fr(g, INK, x - 1, b - h - 1, w + 2, h + 1); fr(g, body, x, b - h, w, h); for (let y = b - h + 3; y < b; y += 4) fr(g, mix(body, '#000000', 0.12), x, y, w, 1);
  for (let wy = b - h + 5; wy < b - 14; wy += 12) for (let wx = x + 5; wx < x + w - 6; wx += 11) fr(g, night > 0.4 && r() < 0.5 ? '#ffd88a' : mix('#8ab0cc', '#202850', night), wx, wy, 6, 7);
  fr(g, mix('#4a3a3a', '#101020', night * 0.7), x - 1, b - h - 3, w + 2, 3); fr(g, ['#3a8a5a', '#b8383a', '#c8902a'][seed % 3], x + 3, b - 14, w - 6, 4); fr(g, mix('#3a2a1a', '#10101a', night * 0.7), x + w / 2 - 4, b - 12, 8, 12);
}
function gothic(g, x, b, w, h, night, tall) {
  const st = mix('#b8a890', '#1e2040', night * 0.72), dk = mix('#8a7a66', '#14162c', night * 0.7), roof = mix('#5a4a52', '#12121f', night * 0.7);
  fr(g, INK, x - 1, b - h - 1, w + 2, h + 1); fr(g, st, x, b - h, w, h); fr(g, dk, x, b - h, 3, h);
  for (let c = 0; c < Math.floor(w / 14); c++) { const wx = x + 8 + c * 14; fr(g, dk, wx, b - h + 8, 6, 14); fr(g, mix('#6a8aa8', '#ffd88a', night > 0.4 ? 0.85 : 0), wx + 1, b - h + 10, 4, 12); fr(g, dk, wx + 1, b - h + 7, 4, 1); fr(g, dk, wx + 2, b - h + 6, 2, 1); }
  for (let k = 0; k < w; k += 5) fr(g, st, x + k, b - h - 3, 3, 3); fr(g, dk, x, b - h - 1, w, 1);
  if (tall) { const tx = x + w - 22, th = h + 40; fr(g, INK, tx - 1, b - th - 1, 22, th + 1); fr(g, st, tx, b - th, 20, th); fr(g, dk, tx, b - th, 3, th); fr(g, dk, tx + 7, b - th + 12, 6, 16); fr(g, mix('#6a8aa8', '#ffd88a', night > 0.4 ? 0.85 : 0), tx + 8, b - th + 14, 4, 12); for (let i = 0; i < 14; i++) fr(g, roof, tx + 1 + Math.floor(i / 2), b - th - 14 + i, 18 - Math.floor(i / 2) * 2, 1); fr(g, roof, tx + 9, b - th - 22, 2, 8); }
  fr(g, mix('#3a2a1a', '#10101a', night * 0.7), x + w / 2 - 5, b - 14, 10, 14); fr(g, dk, x + w / 2 - 6, b - 16, 12, 2);
}
function cemetery(g, x, b, w, night, t) {
  const wall = mix('#ebe3d0', '#26284a', night * 0.7), dk = mix('#c8bea8', '#1a1c38', night * 0.7);
  fr(g, INK, x - 1, b - 41, w + 2, 42); fr(g, wall, x, b - 40, w, 40); for (let i = 0; i < 4; i++) fr(g, dk, x + 4, b - 36 + i * 9, w - 8, 1); for (let i = 0; i < w - 6; i += 12) { fr(g, dk, x + 4 + i, b - 36, 1, 28); }
  for (let i = 0; i < 5; i++) { const tx = x + 6 + i * (w / 5); fr(g, INK, tx - 1, b - 58, 22, 20); fr(g, wall, tx, b - 57, 20, 19); fr(g, dk, tx, b - 57, 20, 2); fr(g, dk, tx + 4, b - 50, 12, 9); fr(g, mix('#2a2a2a', '#0a0a14', night), tx + 6, b - 48, 8, 7); fr(g, wall, tx + 8, b - 63, 4, 6); fr(g, wall, tx + 6, b - 61, 8, 2); }
  fr(g, '#2a2a30', x + w / 2 - 12, b - 34, 24, 34); fr(g, '#4a4a56', x + w / 2 - 10, b - 32, 20, 32); for (let k = 0; k < 10; k++) fr(g, '#2a2a30', x + w / 2 - 9 + k * 2, b - 32, 1, 32);
  fr(g, mix('#4a8a44', '#12241c', night), x - 10, b - 4, w + 20, 4);
}
function palace(g, x, b, w, night, t) {
  const body = mix('#7acdd0', '#1e2a4a', night * 0.7), trim = mix('#fffdf4', '#3a3a5c', night * 0.7);
  fr(g, INK, x - 1, b - 56, w + 2, 57); fr(g, body, x, b - 55, w, 55); fr(g, trim, x, b - 28, w, 2); for (let k = 0; k < w; k += 2) fr(g, '#2a2430', x + k, b - 31 + (k % 4 ? 1 : 0), 1, 3);
  fr(g, mix('#5a8a98', '#1a2038', night * 0.7), x + w - 18, b - 76, 18, 22); for (let i = 0; i < 10; i++) fr(g, mix('#4a6a78', '#14182c', night * 0.6), x + w - 18 + Math.floor(i / 2), b - 90 + i, 18 - Math.floor(i / 2) * 2, 1); fr(g, '#ffd88a', x + w - 12, b - 70, 6, 8);
  for (let i = 0; i < 3; i++) { fr(g, '#2a3a4a', x + 5 + i * 13, b - 50, 7, 14); fr(g, night > 0.4 ? '#ffd88a' : '#b8d8e8', x + 6 + i * 13, b - 49, 5, 12); fr(g, '#2a3a4a', x + 5 + i * 13, b - 24, 7, 16); fr(g, night > 0.3 ? '#ffd88a' : '#b8d8e8', x + 6 + i * 13, b - 23, 5, 14); }
  for (let i = 0; i < 22; i++) fr(g, i % 2 ? '#e8f8f8' : '#2a8a98', x + 2 + i * 2, b - 20, 2, 4); fr(g, '#2a8a98', x, b - 21, w, 1);
}
function jazzKid(g, app, x, b, t, honk, night) {
  const f = app.npcSprites.kit && app.npcSprites.kit.idle[Math.floor(t * 3) % app.npcSprites.kit.idle.length]; if (f) { const ff = Array.isArray(f) ? f[0] : f; g.drawImage(ff, Math.round(x - ff.width / 2), Math.round(b - ff.height)); }
  fr(g, '#d8a032', x + 3, b - 14 - (honk ? 1 : 0), 9, 2); fr(g, '#ffe27a', x + 11, b - 16 - (honk ? 1 : 0), 4, 5); fr(g, '#3a2a1a', x - 20, b - 4, 16, 4); fr(g, '#d8b848', x - 18, b - 5, 4, 1); fr(g, '#d8b848', x - 12, b - 5, 3, 1);
  if (Math.sin(t * 5) > 0.2 || honk) fx(g, '\u266a', x + 14 + Math.sin(t * 3) * 3, b - 30 - ((t * 8) % 14), '#ffd75e');
}
function tinyDetail(g, id, x, b, h, night, T) {
  const y = b - h, dim = (c) => mix(c, '#14162c', night * 0.55);
  if (id === 'cat') { fr(g, dim('#e8e0d0'), x - 8, y + 4, 16, 1); fr(g, '#14101a', x - 3, y, 6, 4); fr(g, '#14101a', x - 3, y - 2, 1, 2); fr(g, '#14101a', x + 2, y - 2, 1, 2); fr(g, '#ffd84a', x - 2, y + 1, 1, 1); fr(g, '#ffd84a', x + 1, y + 1, 1, 1); fr(g, '#14101a', x + 3 + Math.round(Math.sin(T * 3)), y + 3, 2, 1); }
  else if (id === 'parrot') { fr(g, dim('#2a2430'), x - 7, y + 5, 14, 1); fr(g, '#3ac85a', x - 1, y, 3, 5); fr(g, '#e83a3a', x - 1, y - 1, 3, 1); fr(g, '#ffd84a', x + 2, y, 1, 1); if (Math.sin(T * 2) > 0.7) fr(g, '#3ac85a', x - 3, y + 1, 2, 2); }
  else if (id === 'praline') { fr(g, dim('#e8e0d0'), x - 6, y - 6, 12, 6); fr(g, dim('#d8383a'), x - 7, y - 9, 14, 3); fr(g, '#2a2a30', x - 5, y, 2, 2); fr(g, '#2a2a30', x + 3, y, 2, 2); fr(g, '#c8884a', x - 3, y - 5, 2, 1); fr(g, '#c8884a', x + 1, y - 5, 2, 1); }
  else if (id === 'umbrella') { const k = Math.round(Math.sin(T * 6) * 2); fr(g, '#2a2a30', x, y, 1, 8); for (let i = 0; i < 4; i++) fr(g, ['#e8508a', '#ffd75e', '#3aa85a', '#8a3ac8'][(i + Math.floor(T * 4)) & 3], x - 4 + i * 2 + k, y - 2 + (i === 0 || i === 3 ? 1 : 0), 2, 2); }
  else if (id === 'pelican') { fr(g, dim('#2a3a2a'), x, y + 4, 2, h - 4); fr(g, '#8a7a6a', x - 2, y, 5, 4); fr(g, '#e8e0d0', x + 2, y - 2, 2, 2); fr(g, '#d8a03a', x + 4, y - 1, 3, 1); }
  else if (id === 'carving') { fr(g, dim('#4a3626'), x - 4, y - 8, 8, 16); fr(g, '#e8c8a0', x - 2, y - 4, 1, 3); fr(g, '#e8c8a0', x + 1, y - 4, 1, 3); fr(g, '#e8c8a0', x - 1, y - 1, 2, 1); fr(g, '#ff7a9a', x - 1, y + 2, 2, 1); }
}
function fx(g, ch, x, y, col) { drawText(g, ch, Math.round(x), Math.round(y), col, { align: 'center', outline: INK }); }
function tombs(g, x, b) { fr(g, '#d8d0c0', x, b - 10, 12, 10); fr(g, '#c0b8a8', x + 2, b - 8, 8, 1); }
function lamp(g, x, b, night, t) {
  fr(g, '#2a3a2a', x, b - 34, 2, 34); fr(g, '#2a3a2a', x - 2, b - 3, 6, 3); fr(g, '#2a3a2a', x - 3, b - 38, 8, 2); fr(g, night > 0.35 ? '#ffe8a0' : '#cfe8e0', x - 2, b - 37, 6, 5);
  if (night > 0.35) glow(g, x + 1, b - 34, 24, '#ffd88a', 0.35 * Math.min(1, (night - 0.3) * 2.5));
}

export function drawStreetWorld(g, self, VW, y0, y1, D, mode, T) {
  const wd = wdOf(D), tod = clamp(D / ROUTE.end, 0, 1), [top, hor] = skyAt(tod), night = smooth(0.52, 0.95, tod), gy = y1 - 14, app = self.app;
  const sk = g.createLinearGradient(0, y0, 0, gy); sk.addColorStop(0, top); sk.addColorStop(1, hor); g.fillStyle = sk; g.fillRect(0, y0, VW, y1 - y0);
  if (night > 0.3) { g.globalAlpha = Math.min(1, (night - 0.3) * 2); g.fillStyle = '#fff6d8'; for (let i = 0; i < 40; i++) g.fillRect((i * 89 + 7) % VW, y0 + (i * 31) % Math.round((gy - y0) * 0.55), 1, 1); g.globalAlpha = 1; disc(g, Math.round(VW * 0.8), y0 + 22, 6, '#fff2d0'); }
  if (night < 0.8) { glow(g, Math.round(VW * 0.74 - tod * 30), gy - 6 - night * 20, 70, '#fff0b0', 0.5 * (1 - night)); }
  const X = (cwd, f) => Math.round(VW / 2 + (cwd - wd) * f);
  // far trees
  for (let i = Math.floor((wd - VW) / 40) ; i < Math.floor((wd + VW) / 40) + 2; i++) { const x = X(i * 40, 0.15), r = rng(i * 31 + 7); disc(g, x, gy - 20 - Math.round(r() * 8), 16 + Math.round(r() * 8), mix('#7a8a7a', '#161a30', Math.max(night, 0.2 + tod * 0.4))); }
  // sidewalk and avenue
  fr(g, mix('#5a7a50', '#12201c', night), 0, gy - 8, VW, 8); fr(g, mix('#b8b0a4', '#2a2c44', night), 0, gy - 2, VW, 2);
  // mid layer houses
  const f = 0.55, span = (VW / 2 + 140) / f, i0 = Math.floor((wd - span) / 84) - 1, i1 = Math.ceil((wd + span) / 84) + 1;
  for (let i = i0; i <= i1; i++) {
    const r = rng(i * 977 + 13), cwd = i * 84 + Math.round(r() * 10), w = 60 + Math.round(r() * 16), x = X(cwd, f) - Math.round(w / 2), b = gy - 4; if (x > VW + 4 || x + w < -4) continue;
    if (cwd < 700) { brick(g, x, b, w + 8, 46 + Math.round(r() * 36), night, i & 15); continue; }
    if (Math.abs(cwd - 900) < 85) continue;
    if (cwd < 1150) { shotgun(g, x, b, 40, 30, PAL[Math.abs(i * 3) % 7], night, i); continue; }
    if (cwd > 2330 && cwd < 2530) continue; // cemetery
    if (cwd > 2580 && cwd < 2700) continue; // jazz corner
    if (Math.abs(cwd - 2900) < 60) continue; // Commander's Palace
    if (cwd > 3550 && cwd < 4750) { if (cwd > 4000 && cwd < 4300 || i % 2) continue; gothic(g, x - 20, b, 100, 46 + Math.round(r() * 8), night, i % 4 === 0); continue; }
    if (cwd >= 4750) { if (r() < 0.5) continue; lamp(g, x + 20, b, night, T); continue; }
    if (r() < 0.2) shotgun(g, x, b, 38, 30, PAL[Math.floor(r() * 7)], night, i); else mansion(g, x, b, w, 40 + Math.round(r() * 14), PAL[Math.floor(r() * 7)], night, i, T);
    if (r() < 0.5) lamp(g, x + w + 4, b, night, T);
    if (r() < 0.4) { disc(g, x + w + 7, b - 6, 5, mix('#3a7a40', '#10241c', night)); disc(g, x - 4, b - 7, 6, mix('#3a7a40', '#10241c', night)); }
  }
  // special sights on the mid layer
  const near = (cwd, hw) => Math.abs(X(cwd, f) - VW / 2) < VW / 2 + hw + 30;
  if (near(900, 80)) { const x = X(900, f); const avail = gy - y0 - 6; const fl = clamp(Math.floor((avail - 22) / 7), 7, 14); drawTower(g, x, gy - 4, night, T, fl, 7); fr(g, '#b0383a', x - 26, gy - 4, 1, 1); }
  if (near(2420, 110)) cemetery(g, X(2420, f) - 78, gy - 4, 156, night, T);
  if (near(2900, 60)) palace(g, X(2900, f) - 42, gy - 4, 84, night, T);
  if (near(2640, 40)) jazzKid(g, app, X(2640, f), gy - 3, T, self.kidHonk > 0, night);
  if (near(4150, 110)) gothic(g, X(4150, f) - 70, gy - 4, 130, 54, night, true);
  if (near(5050, 120)) { const x = X(5050, f); fr(g, mix('#4a7aa8', '#14223a', night), x - 80, gy - 8, 160, 6); fr(g, mix('#a8d0e0', '#2a3a60', night), x - 70, gy - 7, 140, 3); for (let k = 0; k < 6; k++) fr(g, '#ffd88a', x - 60 + k * 24 + ((T * 6) % 8), gy - 6, 4, 1); fr(g, '#2a3a2a', x - 90, gy - 40, 4, 38); fr(g, '#2a3a2a', x + 86, gy - 40, 4, 38); fr(g, '#2a3a2a', x - 90, gy - 42, 180, 3); drawText(g, 'AUDUBON PARK', x, gy - 50, mix('#e8f0d8', '#8a9ab8', night), { align: 'center', outline: INK }); }
  // tiny details (sightseeing pass): drawn small; they sparkle once you have zoomed in enough to tap them
  for (const q of SIGHTS) { if (!q.tiny) continue; const x = X(q.cwd, f), b = gy - 4; if (x < -20 || x > VW + 20) continue; tinyDetail(g, q.id, x, b, q.h, night, T);
    if ((self.zoom || 1) >= ZMIN && !(self.seen && self.seen[q.id])) { const a = 0.45 + Math.sin(T * 4 + q.cwd) * 0.45; g.globalAlpha = a; fr(g, '#ffffff', x - 1, b - q.h - 9, 3, 1); fr(g, '#ffffff', x, b - q.h - 10, 1, 3); g.globalAlpha = 1; } }
  // walkers on the sidewalk, wave back when you wave
  for (let i = Math.floor((wd - span) / 230); i < Math.ceil((wd + span) / 230); i++) {
    const r = rng(i * 4441 + 5); if (r() < 0.35) continue; const cwd = i * 230 + Math.round(r() * 80) - T * 0; if (cwd < 300 || (cwd > 2580 && cwd < 2700)) continue; const x = X(cwd, f) + Math.round(((T * 6 * (r() < 0.5 ? 1 : -1)) % 40)), k = PEDS[Math.floor(r() * 6)], wv = self.waveBack > 0 && Math.abs(x - VW / 2) < VW / 2;
    const S = app.npcSprites[k]; if (!S) continue; const set = wv && S.wave ? S.wave : S.idle, fm = set[Math.floor(T * 3 + i) % set.length], fm2 = Array.isArray(fm) ? fm[0] : fm;
    g.globalAlpha = 1; g.drawImage(fm2, x - 9, gy - 2 - fm2.height + Math.round(Math.abs(Math.sin(T * 5 + i)) * (wv ? 0 : 1)));
    if (wv) fx(g, '\u2665', x, gy - 32 - ((T * 10) % 8), '#ff7a9a');
    if (r() < 0.25 && !wv) { fr(g, '#c89a5a', x + 10, gy - 6, 8, 4); fr(g, '#c89a5a', x + 17, gy - 8, 3, 3); fr(g, INK, x + 18, gy - 7, 1, 1); fr(g, '#c89a5a', x + 10 + Math.round(Math.sin(T * 12)), gy - 9, 1, 3); fr(g, '#8a6a3a', x + 11, gy - 2, 1, 2); fr(g, '#8a6a3a', x + 16, gy - 2, 1, 2); }
  }
  // near layer: oak trunks, moss, swinging beads
  const f2 = 1, span2 = VW / 2 + 140, j0 = Math.floor((wd - span2) / 150) - 1, j1 = Math.ceil((wd + span2) / 150) + 1;
  fr(g, mix('#4a7a40', '#0e1c18', night), 0, y1 - 8, VW, 8); fr(g, mix('#5a8a4a', '#16281e', night), 0, y1 - 8, VW, 1);
  for (let j = j0; j <= j1; j++) {
    const r = rng(j * 733 + 2), cwd = j * 150 + Math.round(r() * 50), x = X(cwd, f2); if (x < -90 || x > VW + 90 || Math.abs(cwd - 900) < 110) continue;
    const tw = 9 + Math.round(r() * 3); fr(g, mix('#4a3626', '#0e0c14', night * 0.7), x - tw / 2, y0, tw, y1 - y0 - 6); fr(g, mix('#6a4c34', '#1a1420', night * 0.7), x - tw / 2, y0, 2, y1 - y0 - 6); fr(g, mix('#3a2a1c', '#0a0810', night * 0.7), x - tw / 2 - 3, y1 - 12, tw + 6, 6);
    const cols = [mix('#2e5a34', '#0c1a18', night * 0.72), mix('#3e7240', '#10202a', night * 0.72), mix('#245028', '#0a1418', night * 0.72)];
    for (let k = 0; k < 7; k++) disc(g, x + (r() - 0.5) * 120, y0 + r() * 6, 10 + Math.round(r() * 8), cols[k % 3]);
    for (let k = 0; k < 7; k++) { const mx = Math.round(x + (r() - 0.5) * 120), my = y0 + 10 + Math.round(r() * 6), ml = 8 + Math.floor(r() * 16); for (let q = 0; q < ml; q++) fr(g, mix('#8a9a80', '#202838', night * 0.65), mx + Math.round(Math.sin(T * 1.1 + k + q * 0.25) * (q / 7)), my + q, 1, 1); }
    // beads hanging off a branch
    for (let k = 0; k < 3; k++) { const bx = Math.round(x + (k - 1) * 22 + (r() - 0.5) * 8), by = y0 + 14 + Math.round(r() * 6), len = 8 + Math.floor(r() * 9), c0 = ['#8a3ac8', '#ffd75e', '#3aa85a', '#e8508a'][(j + k) & 3]; for (let q = 0; q < len; q++) fr(g, q % 2 ? c0 : '#fff2c0', bx + Math.round(Math.sin(T * 1.8 + k + j) * (q / 4)), by + q, 1, 1); fr(g, c0, bx - 1 + Math.round(Math.sin(T * 1.8 + k + j) * (len / 4)), by + len, 3, 2); }
  }
  // collectible glints
  for (const it of ITEMS) {
    if (self.found & (1 << ITEM_IDS.indexOf(it.id))) continue; const x = X(it.cwd, it.f); if (x < -20 || x > VW + 20) continue; const iy = it.kind === 'beads' ? y0 + 38 : it.kind === 'acorn' ? gy + 2 : gy - 12;
    if (it.kind === 'beads') { fr(g, '#4a3626', x - 12, iy - 8, 24, 2); for (let q = 0; q < 12; q++) fr(g, q % 2 ? '#8a3ac8' : '#ffd75e', x - 4 + Math.round(Math.sin(T * 2) * q / 4), iy - 6 + q, 2, 1); }
    else if (it.kind === 'postcard') { fr(g, '#2a2a30', x - 7, iy - 3, 14, 12); fr(g, '#f2d8c0', x - 5, iy - 1, 10, 8); fr(g, '#3a8a5a', x - 4, iy + 1, 4, 3); fr(g, '#d8383a', x + 1, iy + 1, 3, 2); }
    else if (it.kind === 'leaf') { fr(g, '#2a2a34', x - 6, iy - 6, 12, 2); fr(g, '#2a2a34', x - 5, iy - 4, 2, 10); fr(g, '#2a2a34', x + 2, iy - 3, 3, 3); fr(g, '#7ab85a', x - 1, iy, 4, 3); }
    else if (it.kind === 'acorn') { fr(g, '#8a5a32', x - 2, iy - 2, 5, 4); fr(g, '#5a3a22', x - 3, iy - 3, 7, 2); }
    const ph = (T * 3 + it.cwd) % 6.28, a = 0.5 + Math.sin(ph) * 0.5; g.globalAlpha = a; fr(g, '#ffffff', x - 1, iy - 14, 3, 1); fr(g, '#ffffff', x, iy - 15, 1, 3); fr(g, '#fff6c0', x - 3, iy - 13, 7, 1); g.globalAlpha = 1;
  }
  // moving sun flicker through the oaks
  g.globalAlpha = (0.10 + Math.sin(T * 1.7) * 0.03) * (1 - night * 0.9); g.fillStyle = '#fff0b0'; for (let q = 0; q < 7; q++) { const bx = ((q * 91 - D * 0.9 + Math.sin(T * 2 + q) * 6) % (VW + 80) + (VW + 80)) % (VW + 80) - 40; g.fillRect(Math.round(bx), y0 + 8, 14 + (q % 3) * 6, y1 - y0 - 14); } g.globalAlpha = 1;
}

// ---------------------------------------------------------------- the mini game
export function makeStreetcar(Duo) {
  const MODES = ['ride', 'dwell', 'bellwait', 'end'];
  return class Streetcar extends Duo {
    init() {
      this.D = 0; this.v = 0; this.mode = 0; this.si = 0; this.dwell = 0; this.stopReq = false; this.door = false; this.bellT = 0; this.wakeT = 0; this.found = 0; this.flip = 0; this.stud = 0;
      this.p = [{ seat: 1, sx: 1, stand: 0, out: 0, wave: 0 }, { seat: 3, sx: 3, stand: 0, out: 0, wave: 0 }];
      this.pointId = ''; this.pointWho = 0; this.pointT = 0; this.seen = {}; this.together = 0; this.waves = 0; this.bells = 0; this.waveBack = 0; this.kidHonk = 0; this.fxs = []; this.adjT = 0; this.joint = 0; this.aiT = 0; this.endT = 0; this.sat = 0;
      this.zoom = 1; this.zfx = 0; this.zfy = 0; this.pinch = null; this.pinched = false; this.pendTap = null; this.zoomHint = 0; this.pinches = 0;
      this.hint = 'Sit together, wave at people, ring the bell, tap what you see.'; this.hintT = 0; this.lastFlip = 0; this.lastFound = 0; this.lastDoor = false; this.autoBellT = 0; this.sightN = 0; this.conduct = 0; this.banner = 0; this.bannerTxt = '';
    }
    L() { return layout(this.VW, this.VH, this.safe); }
    start() { Audio.ambience('city'); }
    // ---------------- input
    toWorld(x, y) { const z = this.zoom; return [this.zfx + (x - this.zfx) / z, this.zfy + (y - this.zfy) / z]; }
    hitSight(x, y) { const VW = this.VW, wd = wdOf(this.D), L = this.L(); let best = null, bd = 1e9; for (const s of SIGHTS) { const sx = VW / 2 + (s.cwd - wd) * 0.55, d = Math.abs(sx - x);
      if (s.tiny) { if (this.zoom < ZMIN) continue; const sy = L.gy - 4 - s.h, r = 12 / this.zoom + 4; if (d < r && Math.abs(y - sy) < r + 4) { best = s.id; bd = -1; } continue; } /* tiny details win when zoomed */
      if (d < s.hw * 0.55 + 18 && d < bd) { best = s.id; bd = d; } } return best; }
    hitItem(x, y) { const VW = this.VW, wd = wdOf(this.D); for (const it of ITEMS) { if (this.found & (1 << ITEM_IDS.indexOf(it.id))) continue; const sx = VW / 2 + (it.cwd - wd) * it.f; if (Math.abs(sx - x) < 26) return it.id; } return null; }
    local(inp) {
      const ev = [], L = this.L(), me = this.p[this.me];
      const B = (k) => ({ 0: { a: 'M', d: -1 }, 1: { a: 'M', d: 1 }, 2: { a: 'T' }, 3: { a: 'B' }, 4: { a: 'W' }, 5: { a: 'H' } }[k]);
      for (const pr of inp.presses) {
        const b = L.btns.find(q => pr.x >= q.x - 3 && pr.x <= q.x + q.w + 3 && pr.y >= q.y - 6 && pr.y <= q.y + q.h + 4);
        if (b) { ev.push(B(b.k)); this.btnFx = { k: b.k, t: 0.15 }; continue; }
        if (this.zoom > 1.05 && pr.x >= L.btnZ.x - 4 && pr.x <= L.btnZ.x + L.btnZ.w + 4 && pr.y >= L.btnZ.y - 4 && pr.y <= L.btnZ.y + L.btnZ.h + 4) { this.zoom = 1; Audio.sfx('swoosh', 1.2, 0.4); continue; } // the zoom badge resets to 1x
        if (pr.y >= L.y0 && pr.y <= L.winBot) { this.pendTap = { x: pr.x, y: pr.y, t: this.t }; continue; } // a window tap fires on release, so a pinch never waves or points
        if (pr.y > L.winBot && pr.y < L.btns[0].y - 4) { let bi = 0, bd = 1e9; L.slots.slice(0, 4).forEach((sx, i) => { if (Math.abs(sx - pr.x) < bd) { bd = Math.abs(sx - pr.x); bi = i; } }); ev.push({ a: 'G', i: bi }); }
      }
      // pinch to zoom the window view (this phone only): two fingers anywhere, zoom about their midpoint, 1x-3x
      const ptrs = [...Input.pointers.entries()].filter(([, q]) => q.role === 'ui').map(([, q]) => q);
      if (ptrs.length >= 2) { const [a, b] = ptrs, d = Math.max(8, Math.hypot(a.x - b.x, a.y - b.y)), mx = (a.x + b.x) / 2, my = clamp((a.y + b.y) / 2, L.y0, L.winBot);
        if (!this.pinch) { this.pinch = { d0: d, z0: this.zoom }; this.pinches++; }
        const z = clamp(this.pinch.z0 * d / this.pinch.d0, 1, ZMAX); if (z > 1.02) { this.zfx = clamp(mx, 0, this.VW); this.zfy = my; } this.zoom = z < 1.04 ? 1 : z; this.pinched = true; this.pendTap = null; }
      else if (this.pinch) this.pinch = null;
      if (!ptrs.length) { if (this.pendTap && !this.pinched) { const [wx, wy] = this.toWorld(this.pendTap.x, this.pendTap.y); const it = this.hitItem(wx, wy); if (it) ev.push({ a: 'I', id: it }); else { const sg = this.hitSight(wx, wy); ev.push(sg ? { a: 'P', id: sg } : { a: 'W' }); } } this.pendTap = null; this.pinched = false; }
      else if (this.pendTap && this.t - this.pendTap.t > 0.7) this.pendTap = null; // a long press is not a tap
      if (Input.keyPressed('Equal', 'NumpadAdd')) { if (this.zoom <= 1) { this.zfx = this.VW / 2; this.zfy = (L.y0 + L.winBot) / 2 + 20; } this.zoom = Math.min(ZMAX, this.zoom + 0.5); }
      if (Input.keyPressed('Minus', 'NumpadSubtract')) this.zoom = Math.max(1, this.zoom - 0.5);
      if (Input.keyPressed('ArrowLeft', 'KeyA')) ev.push({ a: 'M', d: -1 }); if (Input.keyPressed('ArrowRight', 'KeyD')) ev.push({ a: 'M', d: 1 });
      if (Input.keyPressed('ArrowUp', 'KeyW', 'ArrowDown', 'KeyS')) ev.push({ a: 'T' }); if (Input.keyPressed('KeyB', 'Space', 'Enter', 'KeyZ')) ev.push({ a: 'B' });
      if (Input.keyPressed('KeyV', 'KeyE')) ev.push({ a: 'W' }); if (Input.keyPressed('KeyH', 'KeyF')) ev.push({ a: 'H' });
      return { n: ev.length, ev, h: inp.h };
    }
    dist() { return ROUTE.stops[Math.min(this.si, ROUTE.stops.length - 1)] - this.D; }
    ai(dt) {
      const ev = [], me = this.p[1], hu = this.p[0]; this.aiT += dt; const T = this.aiT;
      if (this.mode === 1) { if (hu.out && !me.out && this.dwell > 1) ev.push({ a: 'H' }); else if (!hu.out && me.out) ev.push({ a: 'H' }); else if (me.out && this.dwell > 10) ev.push({ a: 'H' }); }
      else if (this.mode === 0 && !me.out) {
        const d = this.dist(); if (!this.stopReq && d < 380 && d > 60 && Math.random() < dt * 0.8) ev.push({ a: 'B' });
        if (T > 5 && Math.abs(hu.seat - me.seat) > 1 && !hu.out && Math.random() < dt * 1.5) ev.push({ a: 'M', d: hu.seat > me.seat ? 1 : -1 });
        if (Math.random() < dt * 0.09) ev.push({ a: 'W' });
        if (Math.random() < dt * 0.04) ev.push({ a: 'T' });
        const sg = SIGHTS.find(s => !s.tiny && Math.abs(s.cwd - wdOf(this.D)) < 40 && !this.seen[s.id]); if (sg && Math.random() < dt * 0.6) ev.push({ a: 'P', id: sg.id });
      }
      if (this.mode === 2 && this.endT > 1.5 && Math.random() < dt) ev.push({ a: 'B' });
      return { n: ev.length, ev };
    }
    // ---------------- host simulation
    act(i, e) {
      const me = this.p[i], ot = this.p[1 - i];
      if (e.a === 'M' || e.a === 'G') {
        if (me.out) return; let to = e.a === 'M' ? me.seat + e.d : e.i; to = clamp(to, 0, 3); if (to === me.seat) return;
        if (e.a === 'G' && Math.abs(to - me.seat) > 1) to = me.seat + Math.sign(to - me.seat);
        if (!ot.out && ot.seat === to) { ot.seat = me.seat; }
        me.seat = to; Audio.sfx('swap');
      } else if (e.a === 'T') { if (me.out) return; me.stand = me.stand ? 0 : 1; Audio.sfx(me.stand ? 'swoosh' : 'cloth'); }
      else if (e.a === 'B') { this.ring(); }
      else if (e.a === 'W') { me.wave = 1.6; this.waves++; this.waveBack = 2.2; Audio.sfx('cloth2'); if (this.adj()) this.heart(i); }
      else if (e.a === 'P') { if (!SIGHTS.find(s => s.id === e.id)) return; this.pointId = e.id; this.pointWho = i; this.pointT = 4.5; if (!this.seen[e.id]) { this.seen[e.id] = 1; this.sightN++; } me.wave = 2.2; Audio.sfx('twinkle'); if (e.id === 'kid') this.kidHonk = 2; }
      else if (e.a === 'I') { const k = ITEM_IDS.indexOf(e.id); if (k < 0 || (this.found & (1 << k))) return; this.found |= 1 << k; Audio.sfx('artifact'); }
      else if (e.a === 'H') { if (this.mode !== 1 || !this.door) return; me.out = me.out ? 0 : 1; if (me.out) me.stand = 0; Audio.sfx('step_hard'); }
    }
    ring() { if (this.bellT > 0.4) return; this.bellT = 1.4; this.wakeT = 4; this.bells++; Audio.sfx('bell'); setTimeout(() => Audio.sfx('bell', 1.12), 260); if (this.mode === 0) { const d = this.dist(); if (d < 520 && d > 0) { this.stopReq = true; this.say('Stop requested!'); } } if (this.mode === 2) this.endT = Math.max(this.endT, 2.4); }
    say(t) { this.hint = t; this.hintT = 3.2; }
    adj() { const a = this.p[0], b = this.p[1]; return !a.out && !b.out && !a.stand && !b.stand && Math.abs(a.seat - b.seat) === 1; }
    heart(i) { const L = this.L(), p = this.p[i]; for (let k = 0; k < 4; k++) this.fxs.push({ ch: '\u2665', x: L.slots[Math.round((this.p[0].sx + this.p[1].sx) / 2)] + (this.p[0].sx + this.p[1].sx) % 1 * 40 + (Math.random() - 0.5) * 30, y: L.bench - 44, vy: -14 - Math.random() * 10, life: 1.6, c: '#ff7a9a' }); }
    sim(dt, ins) {
      for (const i of [0, 1]) for (const e of ins[i].ev || []) this.act(i, e);
      const R = ROUTE; this.bellT = Math.max(0, this.bellT - dt); this.wakeT = Math.max(0, this.wakeT - dt); this.pointT = Math.max(0, this.pointT - dt); this.kidHonk = Math.max(0, this.kidHonk - dt); this.waveBack = Math.max(0, this.waveBack - dt);
      for (const p of this.p) p.wave = Math.max(0, p.wave - dt);
      if (this.adj()) this.together += dt;
      if (this.mode === 0) {
        const stop = R.stops[this.si], d = stop - this.D, final = this.si === R.stops.length - 1;
        if (!this.stopReq && d < (final ? 520 : 150)) { this.stopReq = true; this.ring(); if (!final) this.say('The conductor rings the bell for the stop.'); }
        let vt = R.vmax; if (this.stopReq) vt = Math.min(R.vmax, 5 + Math.max(0, d) * 0.55); if (this.D < 60) vt = Math.min(vt, 12 + this.D * 0.9);
        this.v += clamp(vt - this.v, -dt * 38, dt * 22); this.D = Math.min(stop, this.D + this.v * dt);
        if (this.stopReq && d < 0.6) { this.D = stop; this.v = 0; this.mode = 1; this.dwell = 0; this.door = true; this.stopReq = false; Audio.sfx('door'); if (final) { this.mode = 2; this.endT = 0; this.say('This is our stop! Pull the cord.'); } else if (this.si === 1) { this.flip = 1; this.say('End of the line: the seats flip for the ride back.'); } else this.say('Washington Ave. Hop off for a look, or stay put.'); this.banner = 5; this.bannerTxt = final ? 'JOSEPHINE ST - THE PONTCHARTRAIN HOTEL' : this.si === 0 ? 'WASHINGTON AVE' : 'AUDUBON PARK'; }
      } else if (this.mode === 1) {
        this.dwell += dt; this.v = 0; if (this.dwell > 2) this.stud = Math.max(this.stud, this.si === 0 ? 1 : this.stud);
        const aboard = !this.p[0].out && !this.p[1].out;
        if (this.dwell > 40) { this.p[0].out = this.p[1].out = 0; }
        if (this.dwell >= 7 && aboard) { this.door = false; Audio.sfx('door'); this.mode = 0; this.si++; this.say(this.si === 1 ? 'Next: Loyola, Tulane and the park.' : this.si === 2 ? 'Back the way we came, as the lights come on...' : ''); }
      } else if (this.mode === 2) {
        this.v = 0; this.endT += dt; this.p[0].out = this.p[1].out = 0;
        if (this.endT > 9 && this.bellT <= 0) this.ring();
        if (this.bellT > 0 && this.endT > 3.2) { this.mode = 3; this.endT = 0; Audio.sfx('door'); }
      } else if (this.mode === 3) {
        this.endT += dt; if (this.endT > 2.4) this.done();
      }
      if (this.pt > 215 && this.mode < 3) { this.D = ROUTE.end; this.mode = 3; this.endT = 0; }
    }
    done() {
      const n = ITEM_IDS.filter((id, k) => this.found & (1 << k)).length, mins = Math.round(this.together);
      const keys = ITEM_IDS.slice();
      const text = (n === 4 ? 'You spotted every treasure out the window. ' : n + ' of 4 treasures spotted out the window; the conductor found the rest under a seat. ') + (mins > 4 ? 'You sat side by side for ' + mins + ' seconds. ' : '') + this.sightN + ' of ' + SIGHTS.length + ' sights spotted' + (TINY.every(id => this.seen[id]) ? ' (even the tiny ones)' : '') + ', ' + this.bells + ' bell' + (this.bells === 1 ? '' : 's') + ', ' + this.waves + ' waves. Josephine Street. Home.';
      this.finish({ title: 'The Pontchartrain, at last', text, key: 'a38', keys, found: n });
    }
    // ---------------- every client: animation + sound
    after(dt) {
      const L = this.L(); for (const p of this.p) { p.sx += (p.seat - p.sx) * Math.min(1, dt * 9); if (Math.abs(p.seat - p.sx) < 0.01) p.sx = p.seat; }
      if (this.hintT > 0) this.hintT -= dt; if (this.banner > 0) this.banner -= dt; if (this.btnFx) this.btnFx.t -= dt;
      if (this.phase !== 'play') return;
      if (this.adj()) { this.adjT += dt; if (Math.random() < dt * 0.7) this.fxs.push({ ch: '\u2665', x: (L.slots[this.p[0].seat] + L.slots[this.p[1].seat]) / 2 + (Math.random() - 0.5) * 16, y: L.bench - 40, vy: -12, life: 1.8, c: '#ff7a9a' }); } else this.adjT = Math.max(0, this.adjT - dt * 2);
      if (this.conductorZ === undefined) this.conductorZ = 0; this.conductorZ += dt;
      if (this.mode === 0 && this.sat === 0 && Math.random() < dt * 0.6 && this.D > 200) this.fxs.push({ ch: '\u266a', x: Math.random() * this.VW, y: L.winBot - 20, vy: -8, life: 2, c: '#ffd75e' });
      for (const f of this.fxs) { f.y += f.vy * dt; f.life -= dt; } this.fxs = this.fxs.filter(f => f.life > 0);
      // rails: a double clack every few feet of track, only while moving
      if (this.v > 8) { this.joint += this.v * dt; if (this.joint > 58) { this.joint -= 58; Audio.sfx('metalclick', 0.55); setTimeout(() => Audio.sfx('metalclick', 0.48), 120); } }
      if (this.flip !== this.lastFlip) { this.lastFlip = this.flip; Audio.play('nola_club'); Audio.ambience('evening'); }
      if (this.D > 7600 && this.lastAmb !== 'night') { this.lastAmb = 'night'; Audio.ambience('crickets'); }
      if (this.found !== this.lastFound) { for (let k = 0; k < 4; k++) if ((this.found & (1 << k)) && !(this.lastFound & (1 << k))) { const it = ITEMS[k]; this.say('Found: ' + it.label + '!'); for (let q = 0; q < 6; q++) this.fxs.push({ ch: '*', x: this.VW / 2 + (Math.random() - 0.5) * 60, y: L.winBot - 30, vy: -20, life: 1.4, c: '#fff6c0' }); } this.lastFound = this.found; }
      if (this.door !== this.lastDoor) { this.lastDoor = this.door; }
    }
    pack() { const a = (p) => [p.seat, p.stand, p.out, +p.wave.toFixed(2)]; return [+this.D.toFixed(1), +this.v.toFixed(1), this.mode, this.si, +this.dwell.toFixed(1), this.stopReq ? 1 : 0, this.door ? 1 : 0, +this.bellT.toFixed(2), +this.wakeT.toFixed(1), this.found, this.flip, this.stud, this.pointId, this.pointWho, +this.pointT.toFixed(1), +this.together.toFixed(1), this.sightN, this.waves, this.bells, +this.waveBack.toFixed(1), +this.kidHonk.toFixed(1), +this.endT.toFixed(1), this.hint, +this.hintT.toFixed(1), ...a(this.p[0]), ...a(this.p[1]), Object.keys(this.seen)]; }
    unpack(d) {
      if (!d || d.length < 32) return; const old = this.mode; [this.D, this.v, this.mode, this.si, this.dwell] = d; this.stopReq = !!d[5]; this.door = !!d[6]; const bt = this.bellT; this.bellT = d[7]; this.wakeT = d[8]; this.found = d[9]; this.flip = d[10]; this.stud = d[11]; this.pointId = d[12]; this.pointWho = d[13]; this.pointT = d[14]; this.together = d[15]; this.sightN = d[16]; this.waves = d[17]; this.bells = d[18]; this.waveBack = d[19]; this.kidHonk = d[20]; this.endT = d[21];
      if (d[22] !== this.hint) { this.hint = d[22]; this.hintT = d[23]; } if (this.bellT > bt + 0.5) { Audio.sfx('bell'); setTimeout(() => Audio.sfx('bell', 1.12), 260); }
      if (old !== this.mode && this.mode === 1) Audio.sfx('door');
      [this.p[0].seat, this.p[0].stand, this.p[0].out, this.p[0].wave] = d.slice(24, 28); [this.p[1].seat, this.p[1].stand, this.p[1].out, this.p[1].wave] = d.slice(28, 32); if (Array.isArray(d[32])) { this.seen = {}; for (const id of d[32]) this.seen[id] = 1; }
    }
    // ---------------- drawing
    bigHero(g, i, pose, x, yb, flip, sc, tilt = 0, fps = 4) {
      const set = this.app.heroSprites[this.app.chars[i]], arr = set[pose] || set.idle, f = arr[Math.floor(this.t * fps + i) % arr.length][flip ? 1 : 0], w = f.width * sc, h = f.height * sc;
      g_draw(g, f, x, yb, w, h, tilt);
    }
    drawScene(g) {
      const VW = this.VW, VH = this.VH, s = this.safe, L = this.L(), t = this.t;
      g.imageSmoothingEnabled = false;
      if (this.zoom > 1) { g.save(); g.beginPath(); g.rect(0, L.y0, VW, L.winBot - L.y0); g.clip(); g.translate(this.zfx, this.zfy); g.scale(this.zoom, this.zoom); g.translate(-this.zfx, -this.zfy); }
      drawStreetWorld(g, this, VW, L.y0, L.winBot, this.D, this.mode, t);
      if (this.zoom > 1) g.restore();
      // people who hopped off, standing on the sidewalk outside the windows
      this.p.forEach((p, i) => { if (!p.out) return; const x = L.slots[i === 0 ? 1 : 3] + Math.sin(t * 2 + i) * 2; const set = this.app.heroSprites[this.app.chars[i]], arr = set[p.wave > 0 ? 'wave' : 'idle'], f = arr[Math.floor(t * 4) % arr.length][i === 0 ? 0 : 1]; g.drawImage(f, Math.round(x - f.width), L.gy - 2 - f.height * 2, f.width * 2, f.height * 2); drawText(g, this.name(i), x, L.gy - f.height * 2 - 8, this.col(i), { align: 'center', outline: INK }); });
      this.drawCar(g, L, VW, VH, s, t);
    }
    drawCar(g, L, VW, VH, s, t) {
      const seatSc = Math.max(2, Math.floor((L.bench + 10 - (L.winBot - 6)) / 22)), standSc = seatSc + 1; this.seatSc = seatSc; this.standSc = standSc;
      const night = smooth(0.52, 0.95, clamp(this.D / ROUTE.end, 0, 1)), wood = '#6a3a24', woodD = '#4a2616', woodL = '#8a5236', green = '#3a6a3c', greenD = '#2a4a2c', brass = '#d8b048';
      // ceiling with bare bulbs, brass rail, bell cord
      fr(g, green, 0, 0, VW, L.y0); fr(g, greenD, 0, 0, VW, 3); fr(g, '#4a8250', 0, L.y0 - 4, VW, 2); fr(g, INK, 0, L.y0 - 1, VW, 1);
      for (let i = 0; i < 5; i++) { const bx = L.slots[i]; fr(g, '#2a2a30', bx, 3, 1, 5); disc(g, bx, 11, 2, '#ffe9a8'); glow(g, bx, 11, 20, '#ffd88a', 0.25 + night * 0.2); }
      fr(g, brass, 0, L.y0 - 7, VW, 2); fr(g, '#fff0a8', 0, L.y0 - 7, VW, 1);
      for (let i = 0; i < 6; i++) { const hx = L.posts[i] + 10; fr(g, '#3a2a1a', hx, L.y0 - 6, 1, 6 + (i % 2) * 2); fr(g, '#3a2a1a', hx - 1, L.y0 + (i % 2) * 2, 3, 2); }
      const rg = Math.sin(t * 22) * (this.bellT > 0 ? 3 : 0); g.fillStyle = '#c8b898'; for (let x = 0; x < VW; x += 3) g.fillRect(x, L.y0 - 2 + Math.round(Math.sin(x * 0.04 + t * 0.7 + rg * 0.1) * (1 + (this.bellT > 0 ? 2 : 0))), 3, 1);
      const bx = Math.round(VW * 0.64); fr(g, brass, bx - 1, L.y0 - 1, 3, 9 + Math.round(rg)); fr(g, '#fff0a8', bx, L.y0 - 1, 1, 8); fr(g, '#c83a3a', bx - 2, L.y0 + 8 + Math.round(rg), 5, 4);
      // window frames: mahogany posts, sill with open sashes
      for (const px0 of L.posts) { fr(g, INK, px0 - 5, L.y0, 10, L.winBot - L.y0); fr(g, wood, px0 - 4, L.y0, 8, L.winBot - L.y0); fr(g, woodL, px0 - 4, L.y0, 2, L.winBot - L.y0); fr(g, woodD, px0 + 2, L.y0, 2, L.winBot - L.y0); }
      fr(g, INK, 0, L.winBot, VW, 3); fr(g, woodD, 0, L.winBot, VW, L.bench - L.winBot + 4); fr(g, wood, 0, L.winBot + 2, VW, L.bench - L.winBot);
      for (let i = 0; i < 5; i++) { const sx = L.slots[i] - 30; fr(g, INK, sx - 1, L.winBot - 14, 62, 15); fr(g, '#8a5236', sx, L.winBot - 13, 60, 12); fr(g, woodL, sx, L.winBot - 13, 60, 1); fr(g, '#d8d0b8', sx + 2, L.winBot - 10, 56, 4); g.globalAlpha = 0.45; fr(g, '#bfe0f0', sx + 2, L.winBot - 10, 56, 4); g.globalAlpha = 1; }
      for (let x = 0; x < VW; x += 12) { fr(g, woodD, x, L.winBot + 6, 1, L.bench - L.winBot - 6); } fr(g, brass, 0, L.winBot + 4, VW, 1); fr(g, woodL, 0, L.winBot + 3, VW, 1);
      // sleepy conductor on the fold-down seat at the left end, and a passenger with a dog at the right end
      this.drawConductor(g, L, t); this.drawPassenger(g, L, t);
      // seated or standing heroes (standing ones are in the aisle, so they are closer and bigger)
      const order = [0, 1].sort((a, b) => (this.p[a].stand - this.p[b].stand) || (this.p[a].sx - this.p[b].sx));
      for (const i of order) {
        const p = this.p[i]; if (p.out) continue; const ot = this.p[1 - i], x = slotX(L, p.sx);
        if (p.stand) { const lookDir = this.pointT > 0 && this.pointWho === i ? 1 : 0; this.bigHero(g, i, p.wave > 0 ? 'wave' : 'idle', x, L.floor - 1, p.sx > ot.sx, standSc, 0, 5); }
      }
      for (const i of order) {
        const p = this.p[i]; if (p.out || p.stand) continue; const ot = this.p[1 - i], x = slotX(L, p.sx), adjSeat = this.adj() && !ot.stand;
        const dir = ot.sx > p.sx ? 1 : -1; let lean = 0, tilt = 0, pose = p.wave > 0 ? 'wave' : 'sit';
        if (adjSeat) { const k = smooth(0.2, 1.2, this.adjT); lean = dir * 8 * k * (i === 0 ? 1 : 0.5); tilt = dir * 0.1 * k; if (p.wave <= 0) pose = 'sit'; }
        this.bigHero(g, i, pose, x + lean, L.bench + 10, dir < 0, seatSc, tilt, 3);
      }
      if (this.adj() && this.adjT > 3) this.drawBond(g, L, t);
      // bench front panel hides the seated legs
      fr(g, INK, 0, L.bench + 3, VW, 1); fr(g, '#5a2e1a', 0, L.bench + 4, VW, 26); fr(g, '#7a4026', 0, L.bench + 4, VW, 2); for (let x = 0; x < VW; x += 9) fr(g, '#4a2616', x, L.bench + 7, 1, 23); fr(g, brass, 0, L.bench + 3, VW, 1);
      fr(g, INK, 0, L.bench - 1, VW, 1);
      for (const px0 of [0.05, 0.23, 0.41, 0.59, 0.77, 0.95]) fr(g, '#5a2e1a', Math.round(px0 * VW) - 3, L.bench - 4, 6, 8);
      // floor strip
      fr(g, '#8a6a46', 0, L.floor + 2, VW, VH - L.floor - 2); for (let x = 0; x < VW; x += 14) fr(g, '#6a4c30', x, L.floor + 2, 1, VH - L.floor); fr(g, INK, 0, L.floor + 1, VW, 1);
      // standing heroes drawn over the bench front were handled above (drawn before the panel for depth); redraw their lower bodies over it
      for (const i of order) { const p = this.p[i]; if (p.out || !p.stand) continue; const ot = this.p[1 - i], x = slotX(L, p.sx); this.bigHero(g, i, p.wave > 0 ? 'wave' : 'idle', x, L.floor - 1, p.sx > ot.sx, standSc, 0, 5); drawText(g, this.name(i), x, L.floor - 22 * standSc - 9, this.col(i), { align: 'center', outline: INK }); }
      this.drawDoorAndPassengers(g, L, t);
      // hearts, notes
      for (const f of this.fxs) { g.globalAlpha = Math.min(1, f.life); drawText(g, f.ch, Math.round(f.x), Math.round(f.y), f.c, { align: 'center', outline: INK }); g.globalAlpha = 1; }
      // sun flicker and dusk tint over the whole car
      g.globalAlpha = 0.06 + night * 0.16; g.fillStyle = night > 0.3 ? '#1a1a50' : '#ffd890'; g.fillRect(0, L.y0, VW, VH - L.y0); g.globalAlpha = 1;
      // HUD: banner, label bubble, hint, buttons
      if (this.banner > 0 && this.bannerTxt) { const w = Math.min(VW - 20, 24 + this.bannerTxt.length * 6), x = Math.round((VW - w) / 2), y = s.t + 16 + Math.round(Math.max(0, 1 - Math.min(1, (5 - this.banner) * 3)) * -22); panel(g, x, y, w, 14, '#1f5a34', '#3a8a5a'); drawText(g, this.bannerTxt, VW / 2, y + 4, '#f4f4e8', { align: 'center' }); }
      { const z = L.btnZ, nT = TINY.filter(id => this.seen[id]).length; if (this.zoom > 1.05) { panel(g, z.x, z.y, z.w, z.h, '#1f3a5a', '#5a8ac8'); drawText(g, 'x' + this.zoom.toFixed(1) + ' 1x', z.x + z.w / 2, z.y + 3, CREAM, { align: 'center' }); }
        drawText(g, 'SIGHTS ' + this.sightN + '/' + SIGHTS.length, z.x + z.w - 2, z.y + 16, nT ? GOLD : '#e8e0c8', { align: 'right', outline: INK });
        if (this.phase === 'play' && this.pt > 6 && this.pt < 16 && this.pinches === 0) drawText(g, 'Pinch the window to zoom in: tiny things hide out there', VW / 2, L.y0 + 6, '#e8f0ff', { align: 'center', outline: INK }); }
      const sg = this.pointT > 0 && SIGHTS.find(q => q.id === this.pointId); if (sg) { const w = Math.min(VW - 24, 190), lines = wrapText(sg.fact, w - 12), h = 20 + lines.length * 9, x = Math.round((VW - w) / 2), y = L.winBot - h - 6; panel(g, x, y, w, h, '#2a1e3a'); drawText(g, sg.label, VW / 2, y + 4, this.col(this.pointWho), { align: 'center' }); lines.forEach((l, k) => drawText(g, l, VW / 2, y + 15 + k * 9, CREAM, { align: 'center' })); }
      if (this.phase === 'play' && this.hintT > 0 && this.hint) { g.globalAlpha = Math.min(1, this.hintT); drawText(g, this.hint, VW / 2, L.winBot + 8, '#fff6c0', { align: 'center', outline: INK }); g.globalAlpha = 1; }
      if (this.phase === 'play' || this.phase === 'done') this.drawButtons(g, L);
      if (this.mode === 1 && this.door && this.phase === 'play' && this.si < 2) { const out = this.p[this.me].out; drawText(g, out ? 'Waiting on the sidewalk. Tap HOP ON.' : 'The door is open. Optional: HOP OFF for a look.', VW / 2, L.btns[0].y - 12, '#9ad8ff', { align: 'center', outline: INK }); }
      if (this.mode === 2 && this.phase === 'play') drawText(g, 'Pull the BELL cord. Our stop!', VW / 2, L.btns[0].y - 12, GOLD, { align: 'center', outline: INK });
      if (this.mode === 3) { g.globalAlpha = Math.min(1, this.endT * 0.8); g.fillStyle = '#0a0818'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
    }
    drawButtons(g, L) {
      const me = this.p[this.me]; for (const b of L.btns) {
        let lab = b.label, on = true; if (b.k === 2) lab = me.stand ? 'SIT' : 'STAND'; if (b.k === 5) { on = this.mode === 1 && this.door && this.si < 2; lab = me.out ? 'HOP ON' : 'HOP OFF'; } if ((b.k === 0 || b.k === 1 || b.k === 2) && me.out) on = false;
        const down = this.btnFx && this.btnFx.k === b.k && this.btnFx.t > 0; g.globalAlpha = on ? 1 : 0.4; panel(g, b.x, b.y + (down ? 1 : 0), b.w, b.h, b.k === 3 ? '#5a4a1a' : '#3a2a22', b.k === 3 ? GOLD : '#8a6a4a'); drawText(g, lab, b.x + b.w / 2, b.y + 4 + (down ? 1 : 0), b.k === 3 ? GOLD : CREAM, { align: 'center' }); g.globalAlpha = 1;
      }
    }
    drawConductor(g, L, t) {
      const x = 22, y = L.bench + 10, set = this.app.npcSprites.sal; fr(g, '#4a2616', x - 20, L.bench - 2, 40, 6); if (!set) return;
      const awake = this.wakeT > 0, fm = set[awake ? 'wave' : 'idle'] || set.idle, f = fm[Math.floor(t * 2) % fm.length], f2 = Array.isArray(f) ? f[0] : f, sc = this.seatSc || 2, w = f2.width * sc, h = f2.height * sc, top = y - h + (awake ? 0 : 4);
      g.drawImage(f2, Math.round(x - w / 2), Math.round(top), w, h);
      fr(g, INK, x - 12, top + 1, 24, 7); fr(g, '#22305a', x - 11, top + 2, 22, 5); fr(g, '#22305a', x - 13, top + 6, 26, 3); fr(g, GOLD, x - 2, top + 3, 4, 3); fr(g, '#14203a', x - 13, top + 8, 26, 1);
      if (!awake) { const z = (t * 0.7) % 1; drawText(g, 'z', Math.round(x + 18 + z * 6), Math.round(top - 2 - z * 12), '#c8d8ff', { align: 'center', outline: INK }); drawText(g, 'Z', Math.round(x + 26 + z * 5), Math.round(top - 14 - z * 10), '#c8d8ff', { align: 'center', outline: INK }); }
      else drawText(g, 'Ding!', x + 4, top - 8, GOLD, { align: 'center', outline: INK });
    }
    drawPassenger(g, L, t) {
      const x = L.slots[4], y = L.bench + 10, set = this.app.npcSprites.nana, sc = this.seatSc || 2; if (set) { const fm = set.idle, f = fm[Math.floor(t * 2) % fm.length], f2 = Array.isArray(f) ? f[0] : f, w = f2.width * sc, h = f2.height * sc; g.drawImage(f2, Math.round(x - w / 2), Math.round(y - h), w, h); }
      // a dog on her lap
      const dx = x - 20, dy = L.bench - 1; fr(g, INK, dx - 1, dy - 15, 25, 17); fr(g, '#c89a5a', dx, dy - 14, 22, 15); fr(g, '#a87a3a', dx + 2, dy - 12, 8, 6); fr(g, '#c89a5a', dx - 6, dy - 21, 12, 10); fr(g, INK, dx - 7, dy - 22, 14, 12); fr(g, '#c89a5a', dx - 6, dy - 21, 12, 10); fr(g, '#8a5a2a', dx - 8, dy - 22, 4, 7); fr(g, '#8a5a2a', dx + 2, dy - 22, 4, 7); fr(g, INK, dx - 4, dy - 17, 2, 2); fr(g, INK, dx + 1, dy - 17, 2, 2); fr(g, INK, dx - 2, dy - 14, 3, 2); fr(g, '#ff7a9a', dx - 1, dy - 12, 2, 2);
      fr(g, '#c89a5a', dx + 22 + Math.round(Math.sin(t * 9) * 2), dy - 12, 4, 3); if (Math.sin(t * 0.8) > 0.8) fx(g, '\u2665', dx, dy - 28, '#ff7a9a');
    }
    drawBond(g, L, t) {
      const a = this.p[0], b = this.p[1], lo = a.sx < b.sx ? a : b, hi = lo === a ? b : a, x1 = slotX(L, lo.sx) + 11, x2 = slotX(L, hi.sx) - 5 - 0, my = L.bench - 22, phase = Math.floor(this.adjT / 4) % 2;
      if (phase === 0) { g.strokeStyle = '#f4f4f4'; g.lineWidth = 1; g.beginPath(); g.moveTo(Math.round(x1 + 12), my); g.quadraticCurveTo(Math.round((x1 + x2) / 2 + 6), my + 16, Math.round(x2 + 10), my); g.stroke(); fr(g, '#ffffff', x1 + 10, my - 1, 3, 3); fr(g, '#ffffff', x2 + 9, my - 1, 3, 3); if (Math.sin(t * 4) > 0) fx(g, '\u266a', (x1 + x2) / 2 + 8, my - 12 - ((t * 6) % 10), '#9ad8ff'); }
      else { const hx = (x1 + x2) / 2 + 6, hy = L.bench - 2; fr(g, '#e8b890', hx - 5, hy, 5, 3); fr(g, '#e8b890', hx, hy, 5, 3); fr(g, INK, hx - 1, hy, 1, 3); if (Math.sin(t * 3) > 0) fx(g, '\u2665', hx, hy - 10 - ((t * 5) % 8), '#ff7a9a'); }
    }
    drawDoorAndPassengers(g, L, t) {
      const VW = this.VW;
      if (this.stud) { const S = this.app.npcSprites.lupe; if (S) { const f = S.idle[Math.floor(t * 2) % S.idle.length], f2 = Array.isArray(f) ? f[0] : f; const sc = this.standSc || 3; g.drawImage(f2, Math.round(VW - 22 - f2.width * sc / 2), L.floor - 1 - f2.height * sc, f2.width * sc, f2.height * sc); fr(g, '#b8383a', VW - 44, L.floor - 36, 10, 8); fr(g, '#fff6e0', VW - 43, L.floor - 35, 8, 1); } }
      if (this.door) { const x = VW - 8; g.globalAlpha = 0.35; fr(g, '#10181c', x - 6, L.y0 + 6, 14, L.floor - L.y0 - 6); g.globalAlpha = 1; }
    }
  };
}
const VWof = (self) => self.VW;
const slotX = (L, sx) => { const i = Math.floor(sx), f = sx - i; return Math.round(L.slots[Math.min(4, i)] * (1 - f) + L.slots[Math.min(4, i + 1)] * f); };
function g_draw(g, f, x, yb, w, h, tilt) { if (tilt) { g.save(); g.translate(Math.round(x), Math.round(yb)); g.rotate(tilt); g.drawImage(f, -Math.round(w / 2), -Math.round(h), w, h); g.restore(); } else g.drawImage(f, Math.round(x - w / 2), Math.round(yb - h), w, h); }
