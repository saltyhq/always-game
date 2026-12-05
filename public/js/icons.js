// Pixel icons: artifacts (shape + palette) and UI glyphs, drawn at 12x12 and cached.
import { mkCanvas, outline, shade } from './util.js';
import { MORE_SHAPES } from './icons_more.js';
const cache = new Map();
function px(g, c, x, y, w = 1, h = 1) { g.fillStyle = c; g.fillRect(x, y, w, h); }
const SHAPES = {
  wish: (g, a, b) => { px(g, a, 7, 1, 2, 2); px(g, a, 6, 3, 4, 1); px(g, a, 7, 4, 2, 2); for (let i = 0; i < 6; i++) px(g, b, 5 - i, 4 + i, 1, 1); px(g, '#ffffff', 7, 2, 1, 1); },
  recipe: (g, a, b) => { px(g, a, 1, 2, 10, 8); px(g, '#d8ccb0', 1, 9, 10, 1); px(g, b, 2, 3, 3, 3); px(g, '#c8a070', 6, 4, 4, 1); px(g, '#c8a070', 6, 6, 3, 1); px(g, '#fff6d8', 2, 7, 4, 2); },
  bell: (g, a, b) => { px(g, b, 2, 1, 8, 2); px(g, a, 3, 3, 6, 5); px(g, a, 2, 6, 8, 2); px(g, shade(a, -0.3), 5, 8, 2, 2); px(g, '#fff6c0', 4, 4, 1, 2); },
  frost: (g, a, b) => { px(g, '#5a4a3a', 0, 0, 12, 12); px(g, a, 1, 1, 10, 10); px(g, b, 3, 3, 1, 1); px(g, b, 5, 2, 1, 1); px(g, b, 7, 4, 1, 1); px(g, b, 6, 7, 1, 1); px(g, b, 3, 8, 1, 1); px(g, '#5a4a3a', 5, 1, 1, 10); },
  napkin: (g, a, b) => { px(g, a, 1, 1, 10, 10); px(g, '#e8e0d0', 6, 6, 5, 5); px(g, b, 2, 3, 6, 1); px(g, b, 2, 5, 4, 1); px(g, '#e83a3a', 3, 7, 2, 2); },
  bark: (g, a, b) => { px(g, '#fff6e0', 1, 1, 10, 10); for (let i = 0; i < 4; i++) px(g, i % 2 ? a : b, 2 + i * 2, 2, 2, 8); },
  beignet: (g, a, b) => { px(g, '#e8c890', 1, 4, 10, 6); px(g, '#c8904a', 1, 9, 10, 1); px(g, '#ffffff', 2, 3, 8, 2); px(g, '#ffffff', 3, 5, 2, 1); px(g, '#ffffff', 7, 6, 2, 1); },
  tintype: (g, a, b) => { px(g, '#5a3a22', 1, 0, 10, 12); px(g, '#c8a878', 2, 1, 8, 10); px(g, '#6a4a2a', 4, 3, 4, 4); px(g, '#6a4a2a', 3, 7, 6, 3); },
  quilt: (g, a, b) => { for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) px(g, (x + y) % 2 ? a : b, 1 + x * 3 + (y === 2 ? 0 : 0), 2 + y * 3, 3, 3); px(g, '#ffd75e', 1, 11, 10, 1); },
  pinecone: (g, a, b) => { px(g, '#7a4a2a', 4, 2, 4, 9); px(g, '#a8703a', 3, 4, 6, 5); px(g, '#5a3a1a', 4, 5, 1, 1); px(g, '#5a3a1a', 7, 6, 1, 1); px(g, '#5a3a1a', 5, 8, 1, 1); px(g, '#4a8a3a', 5, 0, 2, 2); },
  doormat: (g, a, b) => { px(g, a, 0, 4, 12, 6); px(g, b, 2, 6, 8, 2); px(g, '#9ae86a', 9, 1, 1, 3); px(g, '#9ae86a', 7, 2, 1, 2); },
  drumsticks: (g, a, b) => { for (let i = 0; i < 9; i++) { px(g, a, 1 + i, 10 - i, 1, 1); px(g, a, 3 + i, 10 - i, 1, 1); } px(g, b, 9, 1, 2, 2); px(g, b, 11, 1, 1, 2); },
  dice: (g, a, b) => { px(g, a, 0, 3, 6, 6); px(g, a, 6, 2, 6, 6); px(g, b, 2, 5, 1, 1); px(g, b, 4, 7, 1, 1); px(g, b, 8, 4, 1, 1); px(g, b, 10, 6, 1, 1); px(g, '#c8c8d0', 5, 0, 1, 3); },
  lighthouse: (g, a, b) => { px(g, '#f4efe6', 4, 3, 4, 9); px(g, a, 4, 5, 4, 2); px(g, a, 4, 9, 4, 2); px(g, '#ffd75e', 4, 1, 4, 2); px(g, b, 3, 0, 6, 1); },
  delikey: (g, a, b) => { px(g, a, 1, 4, 4, 4); px(g, '#1a1220', 2, 5, 2, 2); px(g, a, 5, 5, 6, 2); px(g, a, 9, 7, 1, 2); px(g, a, 7, 7, 1, 2); px(g, b, 0, 2, 4, 2); },
  shoebox: (g, a, b) => { px(g, a, 0, 4, 12, 7); px(g, shade(a, 0.2), 0, 3, 12, 2); px(g, b, 2, 6, 3, 3); px(g, '#fff6e0', 6, 6, 4, 3); },
  pick: (g, a, b) => { px(g, a, 3, 2, 6, 5); px(g, a, 4, 7, 4, 2); px(g, a, 5, 9, 2, 1); px(g, b, 5, 4, 2, 2); },
  hanky: (g, a, b) => { px(g, a, 1, 2, 10, 8); px(g, b, 1, 2, 10, 1); px(g, b, 1, 9, 10, 1); px(g, b, 5, 4, 2, 4); px(g, a, 0, 9, 3, 3); },
  leash: (g, a, b) => { for (let i = 0; i < 8; i++) { px(g, a, 1 + i, 2 + Math.round(Math.sin(i / 1.3) * 2), 1, 1); px(g, b, 2 + i, 6 + Math.round(Math.cos(i / 1.3) * 2), 1, 1); } px(g, a, 0, 1, 3, 3); px(g, b, 9, 7, 3, 3); px(g, '#ffd75e', 10, 2, 2, 2); px(g, '#ffd75e', 1, 9, 2, 2); },
  paper: (g, a, b) => { px(g, a, 2, 1, 8, 10); px(g, b, 3, 3, 6, 1); px(g, shade(a, -0.3), 3, 5, 6, 1); px(g, shade(a, -0.3), 3, 7, 4, 1); px(g, b, 7, 8, 2, 2); },
  ticket: (g, a, b) => { px(g, a, 0, 3, 12, 6); px(g, b, 3, 3, 1, 6); px(g, shade(a, -0.3), 5, 5, 5, 1); px(g, shade(a, -0.3), 5, 7, 3, 1); },
  jar: (g, a, b) => { px(g, '#c8d8e8', 2, 3, 8, 8); px(g, b, 2, 1, 8, 2); px(g, a, 4, 5, 1, 1); px(g, a, 7, 7, 1, 1); px(g, a, 5, 8, 1, 1); px(g, '#ffffff', 3, 4, 1, 4); },
  chair: (g, a, b) => { px(g, a, 2, 1, 8, 6); px(g, b, 2, 3, 8, 1); px(g, a, 1, 7, 10, 2); px(g, '#888', 2, 9, 1, 3); px(g, '#888', 9, 9, 1, 3); },
  bottle: (g, a, b) => { px(g, a, 3, 4, 6, 7); px(g, a, 5, 1, 2, 3); px(g, b, 4, 6, 4, 3); px(g, '#8a5a3a', 5, 0, 2, 1); px(g, '#ffffff', 4, 5, 1, 3); },
  packet: (g, a, b) => { px(g, a, 2, 2, 8, 8); px(g, b, 3, 4, 6, 2); px(g, shade(a, 0.3), 2, 2, 8, 1); px(g, '#fff', 5, 7, 2, 2); },
  mask: (g, a, b) => { px(g, a, 2, 1, 8, 10); px(g, b, 3, 4, 2, 2); px(g, b, 7, 4, 2, 2); px(g, b, 5, 8, 2, 1); },
  bolt: (g, a, b) => { px(g, a, 5, 0, 2, 10); px(g, a, 2, 2, 8, 1); px(g, b, 5, 0, 2, 1); px(g, a, 3, 10, 6, 2); },
  book: (g, a, b) => { px(g, a, 2, 1, 8, 10); px(g, shade(a, 0.2), 2, 1, 2, 10); px(g, b, 5, 4, 4, 1); px(g, '#f4efe6', 9, 2, 1, 8); },
  hat: (g, a, b) => { px(g, a, 2, 3, 8, 5); px(g, a, 0, 7, 12, 2); px(g, shade(a, 0.3), 3, 3, 3, 1); px(g, b, 6, 4, 1, 3); },
  candle: (g, a, b) => { px(g, a, 4, 4, 4, 8); px(g, b, 5, 1, 2, 3); px(g, '#fff0b0', 5, 2, 1, 1); },
  rope: (g, a, b) => { for (let i = 0; i < 4; i++) { px(g, a, 2 + i, 2 + i * 2, 6, 2); px(g, b, 3 + i, 3 + i * 2, 4, 1); } },
  clock: (g, a, b) => { px(g, a, 2, 2, 8, 8); px(g, a, 1, 3, 10, 6); px(g, b, 5, 3, 1, 3); px(g, b, 5, 5, 3, 1); },
  card: (g, a, b) => { px(g, a, 1, 2, 10, 8); px(g, b, 7, 3, 3, 3); px(g, shade(a, -0.3), 2, 7, 5, 1); px(g, shade(a, -0.3), 2, 5, 4, 1); },
  calendar: (g, a, b) => { px(g, a, 1, 2, 10, 9); px(g, b, 1, 2, 10, 2); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) px(g, '#aaa', 2 + i * 3, 5 + j * 3, 2, 2); px(g, b, 8, 8, 2, 2); },
  sign: (g, a, b) => { px(g, '#666', 5, 6, 2, 6); px(g, a, 0, 1, 12, 6); px(g, b, 1, 0, 3, 4); px(g, b, 9, 4, 2, 3); px(g, '#fff', 2, 3, 6, 1); },
  menu: (g, a, b) => { px(g, a, 2, 0, 8, 12); px(g, b, 3, 2, 6, 2); px(g, shade(a, -0.3), 3, 6, 6, 1); px(g, shade(a, -0.3), 3, 8, 6, 1); },
  flower: (g, a, b) => { px(g, b, 5, 6, 2, 6); px(g, a, 3, 1, 6, 6); px(g, a, 2, 2, 8, 4); px(g, '#ffe08a', 5, 3, 2, 2); px(g, b, 7, 8, 3, 2); },
  map: (g, a, b) => { px(g, a, 0, 2, 12, 9); px(g, b, 2, 4, 4, 3); px(g, '#5a9ad0', 7, 6, 4, 4); px(g, '#e84a4a', 8, 3, 2, 2); },
  ball: (g, a, b) => { px(g, a, 2, 2, 8, 8); px(g, a, 1, 3, 10, 6); px(g, a, 3, 1, 6, 10); px(g, b, 4, 4, 4, 3); px(g, '#fff', 3, 3, 1, 1); },
  cube: (g, a, b) => { px(g, a, 2, 3, 8, 7); px(g, b, 2, 3, 8, 2); px(g, shade(a, -0.3), 8, 5, 2, 5); },
  sprout: (g, a, b) => { px(g, b, 2, 8, 8, 4); px(g, a, 5, 3, 2, 5); px(g, a, 2, 2, 3, 2); px(g, a, 7, 1, 3, 3); },
  shard: (g, a, b) => { px(g, a, 4, 0, 4, 12); px(g, a, 2, 3, 8, 6); px(g, b, 5, 2, 2, 8); px(g, '#fff', 5, 3, 1, 2); },
  folder: (g, a, b) => { px(g, a, 0, 3, 12, 8); px(g, a, 0, 2, 5, 1); px(g, b, 2, 6, 6, 1); px(g, '#fff', 2, 8, 4, 1); },
  gem: (g, a, b) => { px(g, a, 3, 1, 6, 2); px(g, a, 1, 3, 10, 3); px(g, a, 3, 6, 6, 3); px(g, a, 5, 9, 2, 2); px(g, b, 3, 3, 3, 2); px(g, '#fff', 3, 3, 1, 1); },
  glove: (g, a, b) => { px(g, a, 2, 4, 8, 7); for (let i = 0; i < 4; i++) px(g, a, 2 + i * 2, 1, 1, 4); px(g, a, 0, 5, 2, 3); px(g, b, 2, 9, 8, 2); },
  wood: (g, a, b) => { px(g, a, 0, 2, 12, 8); px(g, shade(a, -0.2), 0, 5, 12, 1); px(g, b, 2, 3, 1, 4); px(g, b, 2, 3, 3, 1); px(g, b, 7, 3, 1, 4); px(g, b, 6, 6, 2, 1); },
  coin: (g, a, b) => { px(g, a, 2, 1, 8, 10); px(g, a, 1, 2, 10, 8); px(g, b, 4, 3, 4, 6); px(g, shade(a, 0.4), 3, 2, 2, 1); },
  tip: (g, a, b) => { px(g, '#c8a070', 1, 9, 10, 2); px(g, a, 4, 2, 4, 7); px(g, b, 4, 1, 4, 2); },
  shoe: (g, a, b) => { px(g, a, 1, 5, 7, 4); px(g, a, 1, 7, 11, 3); px(g, b, 1, 10, 11, 1); px(g, b, 4, 6, 1, 1); px(g, b, 6, 6, 1, 1); },
  goggles: (g, a, b) => { px(g, a, 0, 4, 12, 2); px(g, a, 1, 3, 4, 5); px(g, a, 7, 3, 4, 5); px(g, b, 2, 4, 2, 3); px(g, b, 8, 4, 2, 3); },
  pebble: (g, a, b) => { px(g, a, 2, 4, 8, 6); px(g, a, 3, 3, 6, 8); px(g, b, 4, 4, 2, 1); },
  radio: (g, a, b) => { px(g, a, 2, 3, 8, 9); px(g, a, 8, 0, 1, 3); px(g, b, 3, 4, 6, 3); px(g, '#888', 3, 8, 2, 2); px(g, '#888', 6, 8, 3, 1); },
  gear: (g, a, b) => { px(g, a, 2, 2, 8, 8); px(g, a, 5, 0, 2, 12); px(g, a, 0, 5, 12, 2); px(g, '#1a1220', 5, 5, 2, 2); px(g, b, 2, 2, 3, 2); },
  crown: (g, a, b) => { px(g, a, 1, 4, 10, 6); px(g, a, 1, 2, 2, 2); px(g, a, 5, 1, 2, 3); px(g, a, 9, 2, 2, 2); px(g, b, 3, 6, 2, 2); px(g, '#e84a4a', 7, 6, 2, 2); },
  lighter: (g, a, b) => { px(g, a, 3, 4, 6, 8); px(g, '#c8c8d0', 3, 2, 6, 2); px(g, b, 5, 0, 2, 2); },
  badge: (g, a, b) => { px(g, a, 2, 1, 8, 8); px(g, a, 4, 9, 4, 2); px(g, b, 4, 3, 4, 4); px(g, shade(a, 0.4), 3, 2, 2, 1); },
  lantern: (g, a, b) => { px(g, b, 3, 0, 6, 2); px(g, b, 2, 2, 8, 1); px(g, a, 3, 3, 6, 7); px(g, '#fff0b0', 5, 4, 2, 4); px(g, b, 2, 10, 8, 2); },
  seed: (g, a, b) => { px(g, b, 2, 1, 8, 11); px(g, a, 3, 3, 6, 5); px(g, '#ffd75e', 5, 4, 2, 2); px(g, '#f4efe6', 3, 9, 6, 1); },
  // UI glyphs
  heart: (g, a) => { px(g, a, 1, 2, 4, 3); px(g, a, 7, 2, 4, 3); px(g, a, 0, 3, 12, 3); px(g, a, 1, 6, 10, 2); px(g, a, 3, 8, 6, 2); px(g, a, 5, 10, 2, 1); px(g, '#fff', 2, 3, 2, 1); },
  heartEmpty: (g, a) => { px(g, '#3a2a40', 1, 2, 4, 3); px(g, '#3a2a40', 7, 2, 4, 3); px(g, '#3a2a40', 0, 3, 12, 3); px(g, '#3a2a40', 1, 6, 10, 2); px(g, '#3a2a40', 3, 8, 6, 2); px(g, '#3a2a40', 5, 10, 2, 1); },
  music: (g, a) => { px(g, a, 3, 8, 3, 3); px(g, a, 8, 7, 3, 3); px(g, a, 5, 1, 1, 8); px(g, a, 10, 0, 1, 8); px(g, a, 5, 1, 6, 2); },
  speaker: (g, a) => { px(g, a, 1, 4, 3, 4); px(g, a, 4, 2, 2, 8); px(g, a, 6, 1, 1, 10); px(g, a, 8, 4, 1, 4); px(g, a, 10, 2, 1, 8); },
  pause: (g, a) => { px(g, a, 2, 1, 3, 10); px(g, a, 7, 1, 3, 10); },
  play: (g, a) => { for (let i = 0; i < 6; i++) px(g, a, 3 + i, 1 + i, 1, 10 - i * 2); },
  back: (g, a) => { for (let i = 0; i < 5; i++) px(g, a, 1 + i, 5 - i, 1, 2 + i * 2); px(g, a, 5, 4, 6, 4); },
  share: (g, a) => { px(g, a, 2, 5, 2, 7); px(g, a, 8, 5, 2, 7); px(g, a, 2, 10, 8, 2); px(g, a, 5, 1, 2, 7); px(g, a, 3, 2, 6, 1); px(g, a, 4, 1, 4, 1); },
  lock: (g, a) => { px(g, a, 3, 1, 6, 1); px(g, a, 2, 2, 1, 4); px(g, a, 9, 2, 1, 4); px(g, a, 1, 5, 10, 7); px(g, '#1a1220', 5, 7, 2, 3); },
  star: (g, a) => { px(g, a, 5, 0, 2, 4); px(g, a, 0, 4, 12, 2); px(g, a, 2, 6, 8, 2); px(g, a, 1, 8, 3, 3); px(g, a, 8, 8, 3, 3); },
  check: (g, a) => { for (let i = 0; i < 4; i++) px(g, a, 1 + i, 5 + i, 2, 2); for (let i = 0; i < 6; i++) px(g, a, 5 + i, 7 - i, 2, 2); },
  cross: (g, a) => { for (let i = 0; i < 9; i++) { px(g, a, 1 + i, 1 + i, 2, 2); px(g, a, 9 - i, 1 + i, 2, 2); } },
  journal: (g, a) => { px(g, a, 1, 1, 10, 10); px(g, '#f4efe6', 3, 2, 7, 8); px(g, a, 4, 4, 5, 1); px(g, a, 4, 6, 5, 1); },
  gear2: (g, a) => SHAPES.gear(g, a, a),
  phone: (g, a) => { px(g, a, 3, 0, 6, 12); px(g, '#9ad0ff', 4, 1, 4, 8); px(g, '#1a1220', 5, 10, 2, 1); },
  people: (g, a) => { px(g, a, 1, 2, 4, 4); px(g, a, 7, 2, 4, 4); px(g, a, 0, 7, 6, 5); px(g, a, 6, 7, 6, 5); },
  wifi: (g, a) => { px(g, a, 0, 2, 12, 1); px(g, a, 2, 5, 8, 1); px(g, a, 4, 8, 4, 1); px(g, a, 5, 10, 2, 2); },
  swap: (g, a) => { px(g, a, 1, 3, 8, 2); px(g, a, 8, 1, 1, 6); px(g, a, 9, 2, 1, 4); px(g, a, 3, 7, 8, 2); px(g, a, 3, 5, 1, 6); px(g, a, 2, 6, 1, 4); },
  arrowR: (g, a) => { for (let i = 0; i < 5; i++) px(g, a, 3 + i, 1 + i, 2, 10 - i * 2); },
  arrowL: (g, a) => { for (let i = 0; i < 5; i++) px(g, a, 7 - i, 1 + i, 2, 10 - i * 2); },
  arrowU: (g, a) => { for (let i = 0; i < 5; i++) px(g, a, 1 + i, 7 - i, 10 - i * 2, 2); },
  arrowD: (g, a) => { for (let i = 0; i < 5; i++) px(g, a, 1 + i, 3 + i, 10 - i * 2, 2); },
  flag: (g, a) => { px(g, '#8a5a3a', 2, 0, 1, 12); px(g, a, 3, 1, 7, 5); },
  skull: (g, a) => { px(g, a, 2, 1, 8, 7); px(g, a, 3, 8, 6, 3); px(g, '#1a1220', 3, 4, 2, 2); px(g, '#1a1220', 7, 4, 2, 2); },
  trophy: (g, a) => { px(g, a, 2, 1, 8, 5); px(g, a, 0, 2, 2, 2); px(g, a, 10, 2, 2, 2); px(g, a, 5, 6, 2, 3); px(g, a, 3, 9, 6, 2); },
  clockui: (g, a) => SHAPES.clock(g, '#f4efe6', a),
  cue: (g, a) => { for (let i = 0; i < 10; i++) px(g, i < 3 ? '#f4efe6' : a, 1 + i, 10 - i, 2, 1); },
  paddleui: (g, a) => { px(g, a, 2, 1, 7, 7); px(g, a, 1, 2, 9, 5); px(g, '#c8a070', 5, 8, 2, 4); },
  taco: (g, a) => { px(g, '#e8c060', 1, 4, 10, 6); px(g, '#6aaa4a', 2, 3, 8, 2); px(g, '#e84a3a', 3, 3, 2, 1); px(g, '#e84a3a', 7, 3, 2, 1); },
  bubble: (g, a) => { px(g, a, 2, 1, 8, 10); px(g, a, 1, 2, 10, 8); px(g, '#ffffff', 3, 3, 2, 2); },
  key: (g, a) => { px(g, a, 1, 2, 5, 5); px(g, '#1a1220', 3, 4, 1, 1); px(g, a, 6, 4, 6, 1); px(g, a, 9, 5, 1, 2); px(g, a, 11, 5, 1, 2); },
  door: (g, a) => { px(g, a, 2, 0, 8, 12); px(g, '#1a1220', 3, 1, 6, 11); px(g, '#ffd75e', 7, 6, 1, 1); },
  eye: (g, a) => { px(g, a, 0, 4, 12, 4); px(g, a, 2, 3, 8, 6); px(g, '#1a1220', 5, 4, 2, 4); },
  plus: (g, a) => { px(g, a, 5, 1, 2, 10); px(g, a, 1, 5, 10, 2); },
  minus: (g, a) => { px(g, a, 1, 5, 10, 2); },
  home: (g, a) => { for (let i = 0; i < 6; i++) px(g, a, 5 - i, 1 + i, 2 + i * 2, 1); px(g, a, 2, 6, 8, 6); px(g, '#1a1220', 5, 8, 2, 4); },
  link: (g, a) => { px(g, a, 1, 4, 5, 4); px(g, a, 6, 4, 5, 4); px(g, '#1a1220', 2, 5, 3, 2); px(g, '#1a1220', 7, 5, 3, 2); px(g, a, 4, 5, 4, 2); },
  copy: (g, a) => { px(g, a, 1, 1, 7, 8); px(g, '#1a1220', 2, 2, 5, 6); px(g, a, 4, 4, 7, 8); },
  bolt2: (g, a) => { px(g, a, 6, 0, 3, 5); px(g, a, 3, 4, 6, 2); px(g, a, 3, 6, 3, 6); },
  moon: (g, a) => { px(g, a, 3, 1, 6, 10); px(g, a, 2, 2, 2, 8); px(g, '#1a1220', 6, 2, 4, 6); },
  sun: (g, a) => { px(g, a, 3, 3, 6, 6); px(g, a, 5, 0, 2, 2); px(g, a, 5, 10, 2, 2); px(g, a, 0, 5, 2, 2); px(g, a, 10, 5, 2, 2); },
  feather: (g, a, b) => { px(g, shade(a, -0.35), 2, 9, 1, 2); px(g, shade(a, -0.35), 3, 8, 1, 1); px(g, a, 3, 5, 2, 3); px(g, a, 4, 3, 2, 3); px(g, a, 6, 2, 2, 2); px(g, a, 8, 1, 2, 1); px(g, b, 4, 6, 1, 1); px(g, b, 6, 3, 1, 1); },
  leaf: (g, a) => { px(g, a, 3, 1, 6, 8); px(g, a, 1, 3, 10, 4); px(g, shade(a, -0.3), 5, 2, 1, 9); },
  drop: (g, a) => { px(g, a, 5, 0, 2, 3); px(g, a, 3, 3, 6, 6); px(g, a, 4, 9, 4, 2); px(g, '#fff', 4, 4, 1, 2); },
  fire: (g, a) => { px(g, '#ff8a3a', 3, 3, 6, 8); px(g, '#ffd75e', 5, 1, 2, 9); px(g, '#ff5a3a', 2, 6, 8, 5); },
  chat: (g, a) => { px(g, a, 0, 1, 12, 8); px(g, a, 2, 9, 3, 2); px(g, '#1a1220', 2, 4, 2, 2); px(g, '#1a1220', 5, 4, 2, 2); px(g, '#1a1220', 8, 4, 2, 2); },
};
for (const k in MORE_SHAPES) if (!SHAPES[k]) SHAPES[k] = MORE_SHAPES[k];
export const ICON_NAMES = Object.keys(SHAPES);
export function icon(shape, c1 = '#ffd75e', c2 = '#ffffff', ol = true) {
  const key = shape + c1 + c2 + ol; let c = cache.get(key); if (c) return c;
  const [cv, g] = mkCanvas(12, 12); (SHAPES[shape] || SHAPES.star)(g, c1, c2);
  c = ol ? outline(cv) : cv; c._icon = shape; cache.set(key, c); return c;
}

// Health hearts only: James = orange, Sarah = green (their favorite colors). Pixel-shaded, with full / half / empty states.
const HEART_PAL = { james: ['#ff8a2a', '#c85a12', '#ffd0a0', '#fff1dc'], sarah: ['#4ac05a', '#24863a', '#b8f0a8', '#eaffe0'] };
const HEART_MASK = ['.##..##.', '########', '########', '########', '.######.', '..####..', '...##...'];
export function healthHeart(who, state) {
  const key = 'hp' + who + state; let c = cache.get(key); if (c) return c;
  const [base, dark, light, shine] = HEART_PAL[who] || HEART_PAL.james; const [cv, g] = mkCanvas(12, 12); const ox = 2, oy = 2;
  for (let y = 0; y < 7; y++) for (let x = 0; x < 8; x++) { if (HEART_MASK[y][x] !== '#') continue; const filled = state === 'full' || (state === 'half' && x < 4);
    let col = '#3a2a40'; if (filled) { col = base; if (y >= 4 || (y === 3 && (x === 0 || x === 7))) col = dark; if ((y === 1 && (x === 1 || x === 2)) || (y === 2 && x === 1)) col = light; if (y === 1 && x === 1) col = shine; } else if (y === 1 && (x === 1 || x === 5)) col = '#5a4a60';
    px(g, col, ox + x, oy + y, 1, 1); }
  c = outline(cv); cache.set(key, c); return c;
}
