// Generates the home-screen icons and share image as PNGs (pure Node, no deps): a pixel heart over two tiny friends.
import { deflateSync } from 'zlib'; import { writeFileSync } from 'fs';
const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function png(w, h, px) { const raw = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; px.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const chunk = (t, d) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]); }
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
// 32x32 design
const D = [], N = 32; for (let y = 0; y < N; y++) D.push(new Array(N).fill(null));
const sky = ['#ffd9b8', '#ffc7c2', '#e8b8e0', '#c9b8f0'];
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) D[y][x] = sky[Math.min(3, Math.floor((N - 1 - y) / 6))];
for (let x = 0; x < N; x++) { const hh = 22 + Math.round(Math.sin(x / 5) * 1.5); for (let y = hh; y < N; y++) D[y][x] = y < hh + 1 ? '#a6e36e' : y < hh + 2 ? '#69bf48' : y < 27 ? '#3d8a3c' : '#a8693e'; }
for (let y = 27; y < N; y++) for (let x = 0; x < N; x++) D[y][x] = (x * 7 + y * 3) % 11 === 0 ? '#c98a54' : '#a8693e';
for (let x = 0; x < N; x++) D[27][x] = '#69bf48';
const heart = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
heart.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') D[4 + y][12 + x] = y === 0 && x < 3 ? '#ffb0c0' : '#ff5a7a'; }));
const kid = (ox, hair, coat) => { const S = ['.hhhh.', 'hhhhhh', 'hssssh', 'sesses', '.ssss.', 'cccccc', 'cccccc', '.p..p.']; S.forEach((r, y) => [...r].forEach((c, x) => { const col = { h: hair, s: '#ffd8b0', e: '#1a1220', c: coat, p: '#3a2a4a' }[c]; if (col) D[19 + y][ox + x] = col; })); };
kid(8, '#7a4a2a', '#2fa89a'); kid(18, '#d8582a', '#e8b030');
function render(size, file, pad = 0) { const px = Buffer.alloc(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const sx = Math.floor((x - pad) / ((size - pad * 2) / N)), sy = Math.floor((y - pad) / ((size - pad * 2) / N)); const c = (sx >= 0 && sy >= 0 && sx < N && sy < N) ? D[sy][sx] : '#ffd9b8'; const [r, g, b] = hex(c); const i = (y * size + x) * 4; px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = 255; } writeFileSync(file, png(size, size, px)); }
render(180, 'public/icons/icon-180.png'); render(192, 'public/icons/icon-192.png'); render(512, 'public/icons/icon-512.png');
// 1200x630 share card: icon art tiled big on the left half, warm background
{ const W = 1200, H = 630, px = Buffer.alloc(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let c; const ix = x - 285, iy = y - 15; if (ix >= 0 && iy >= 0 && ix < 600 && iy < 600) { c = D[Math.floor(iy / (600 / N))][Math.floor(ix / (600 / N))]; } else c = sky[Math.min(3, Math.floor((H - 1 - y) / (H / 4)))]; const [r, g, b] = hex(c); const i = (y * W + x) * 4; px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = 255; } writeFileSync('public/icons/og.png', png(W, H, px)); }
console.log('icons written');
