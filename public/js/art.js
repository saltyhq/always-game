// Tilesets, parallax backgrounds and props, all drawn procedurally with hand-tuned palettes.
import { mkCanvas, rng, mix, shade, hashStr } from './util.js';
import { drawText, textWidth } from './font.js';
import { MORE_PROPS, DECOR_BG } from './props_more.js';
export { DECOR_BG };
export const T = 16;

export const TILESETS = {
  meadow: { base: '#a8693e', dark: '#7c4a2c', deep: '#5a3224', light: '#c98a54', stone: '#bf8f60', stoneD: '#8a5a38', grass: '#69bf48', grassL: '#a6e36e', grassD: '#3d8a3c', flower: ['#ff7a9a', '#fff1a8', '#9ad0ff', '#ffffff'] },
  city: { base: '#b0604c', dark: '#84402f', deep: '#5e2c24', light: '#d08068', stone: '#c98a74', stoneD: '#7a3a2c', grass: '#7cb850', grassL: '#b0e07a', grassD: '#4a8a3c', curb: '#c8beb4', brick: true, flower: ['#ffd75e', '#ff8a8a', '#ffffff'] },
  haze: { base: '#f2e6ff', dark: '#d2c0ec', deep: '#b8a4dc', light: '#ffffff', stone: '#e6d8fa', stoneD: '#c4b0e4', grass: '#ffc8e8', grassL: '#fff0fa', grassD: '#e8a0d0', cloud: true, flower: ['#a0f0d0', '#ffe08a', '#c0a0ff'] },
  night: { base: '#6a4a68', dark: '#4a3250', deep: '#2e2038', light: '#8a6a88', stone: '#7e5e7e', stoneD: '#3e2a48', grass: '#4a9a6a', grassL: '#7ac08a', grassD: '#2e6a4a', curb: '#8a8494', brick: true, flower: ['#ffd75e', '#7ad0ff'] },
  cave: { base: '#5a5068', dark: '#403850', deep: '#2a2438', light: '#7a7090', stone: '#6e6484', stoneD: '#342c44', grass: '#5aa070', grassL: '#8ad09a', grassD: '#3a7050', crystal: true, flower: ['#7ae0ff', '#c08aff'] },
  highland: { base: '#8a7a8a', dark: '#64586a', deep: '#443c4c', light: '#aa9aa8', stone: '#9a8a9a', stoneD: '#544a5a', grass: '#7aae6e', grassL: '#aed69a', grassD: '#4e7e52', flower: ['#ffffff', '#d0e0ff'] },
  ruin: { base: '#8c8a7e', dark: '#686660', deep: '#48463e', light: '#aeaa9a', stone: '#9c9a8c', stoneD: '#5a584e', grass: '#5fb04a', grassL: '#9ade68', grassD: '#3a7e36', vines: true, flower: ['#ff9ac0', '#fff1a8', '#ffffff', '#ffb050'] },
  snow: { base: '#8a6a58', dark: '#6a4e42', deep: '#4a3630', light: '#a88a74', stone: '#9a8478', stoneD: '#5e4a42', grass: '#eef4ff', grassL: '#ffffff', grassD: '#b8c8e0', flower: ['#ffffff', '#c8e0ff', '#e85a4a'] },
  desert: { base: '#c8844a', dark: '#a8683a', deep: '#7a4a2a', light: '#e0a060', stone: '#d89a5a', stoneD: '#9a5a32', grass: '#e8c078', grassL: '#f8dca0', grassD: '#b88a4a', flower: ['#e85a7a', '#ffd75e', '#ffffff'] },
  autumn: { base: '#9a6440', dark: '#74482e', deep: '#523224', light: '#b88052', stone: '#ae8460', stoneD: '#7a5236', grass: '#d8843a', grassL: '#f0b050', grassD: '#a0542a', flower: ['#e8503a', '#ffc040', '#c8642a', '#ffffff'] },
  rubble: { base: '#7a6660', dark: '#5a4a48', deep: '#3a2e30', light: '#9c8a80', stone: '#8c7a72', stoneD: '#4a3c3c', grass: '#a89488', grassL: '#cdbcae', grassD: '#6a5852', curb: '#b4a69a', brick: true, flower: ['#ff9a50', '#ffd08a'] },
  valley: { base: '#b07a48', dark: '#86583a', deep: '#5e3c2a', light: '#d09a64', stone: '#c49a6a', stoneD: '#8a603e', grass: '#72c64e', grassL: '#b2ea78', grassD: '#428e40', flower: ['#ff7a9a', '#fff1a8', '#9ad0ff', '#ffffff', '#ffb050'] },
};

function px(g, c, x, y, w = 1, h = 1) { g.fillStyle = c; g.fillRect(x, y, w, h); }

// ---- terrain: render one solid tile with autotile exposure ----
export function drawSolidTile(g, ts, x, y, tx, ty, ex, depth) {
  // ex: {u,d,l,r} exposed sides; depth = tiles below surface
  const r = rng(hashStr(tx + ',' + ty) + 7);
  const dk = Math.min(depth, 4) / 4;
  const base = mix(ts.base, ts.deep, dk * 0.55);
  if (ts.cloud) {
    px(g, base, x, y, T, T);
    for (let i = 0; i < 4; i++) { const cx = x + r.int(1, 12), cy = y + r.int(2, 12); px(g, ts.light, cx, cy, 3, 2); px(g, ts.dark, cx, cy + 2, 3, 1); }
  } else if (ts.brick) {
    px(g, base, x, y, T, T);
    const mort = mix(ts.dark, ts.deep, dk * 0.5);
    for (let row = 0; row < 4; row++) {
      px(g, mort, x, y + row * 4 + 3, T, 1);
      const off = ((ty * 4 + row) % 2) * 4;
      for (let k = 0; k < 3; k++) px(g, mort, x + ((off + k * 8) % 16), y + row * 4, 1, 3);
      if (r() < 0.35) px(g, mix(base, ts.light, 0.4), x + r.int(1, 12), y + row * 4, 3, 1);
    }
  } else {
    px(g, base, x, y, T, T);
    // dithered speckles + embedded stones like the reference
    for (let i = 0; i < 6; i++) px(g, mix(base, ts.dark, 0.6), x + r.int(0, 15), y + r.int(0, 15), 1, 1);
    for (let i = 0; i < 3; i++) px(g, mix(base, ts.light, 0.5), x + r.int(0, 15), y + r.int(0, 15), 1, 1);
    const ns = r() < 0.7 ? r.int(1, 2) : 0;
    for (let i = 0; i < ns; i++) {
      const sx = x + r.int(1, 10), sy = y + r.int(2, 11), sw = r.int(3, 5), sh = r.int(2, 3);
      const sc = mix(ts.stone, ts.deep, dk * 0.4);
      px(g, sc, sx, sy, sw, sh); px(g, mix(sc, '#ffffff', 0.25), sx, sy, sw - 1, 1); px(g, ts.stoneD, sx, sy + sh, sw, 1); px(g, ts.stoneD, sx + sw, sy + 1, 1, sh - 1);
    }
    if (ts.crystal && r() < 0.12) { const sx = x + r.int(3, 10), sy = y + r.int(4, 10); px(g, '#7ae0ff', sx, sy, 2, 3); px(g, '#d0f8ff', sx, sy, 1, 1); px(g, '#3a90c0', sx + 1, sy + 2, 1, 1); }
  }
  if (ex.l) { px(g, mix(ts.dark, '#1a1220', 0.3), x, y, 1, T); px(g, mix(base, ts.light, 0.3), x + 1, y, 1, T); }
  if (ex.r) { px(g, mix(ts.dark, '#1a1220', 0.3), x + T - 1, y, 1, T); px(g, mix(base, ts.dark, 0.4), x + T - 2, y, 1, T); }
  if (ex.d) { px(g, mix(ts.deep, '#1a1220', 0.4), x, y + T - 1, T, 1); px(g, mix(base, ts.dark, 0.5), x, y + T - 2, T, 1); }
  if (ex.u) {
    if (ts.curb && !ts.vines) {
      px(g, ts.curb, x, y, T, 3); px(g, shade(ts.curb, 0.3), x, y, T, 1); px(g, shade(ts.curb, -0.35), x, y + 3, T, 1);
      if (r() < 0.5) { px(g, ts.grass, x + r.int(0, 12), y - 1, 3, 2); }
    } else {
      // thick grass cap with hanging blades
      px(g, ts.grass, x, y, T, 4); px(g, ts.grassL, x, y, T, 1);
      for (let i = 0; i < T; i++) {
        const hang = (r() < 0.45 ? 1 : 0) + (r() < 0.2 ? 1 : 0);
        if (hang) px(g, ts.grassD, x + i, y + 4, 1, hang + 0); 
        px(g, ts.grassD, x + i, y + 4 + hang, 1, 1);
        if (r() < 0.3) px(g, ts.grassL, x + i, y + 1, 1, 1);
      }
      for (let i = 0; i < 3; i++) px(g, ts.grass, x + r.int(0, 15), y - 1, 1, 1);
      if (ts.vines && r() < 0.5) { const vx = x + r.int(2, 13), vl = r.int(4, 13); px(g, ts.grassD, vx, y + 4, 1, vl); px(g, ts.grass, vx - 1, y + 4 + (vl >> 1), 1, 2); px(g, ts.grassL, vx + 1, y + 5 + (vl >> 2), 1, 1); }
      if (ex.l) { px(g, ts.grass, x - 1, y + 1, 1, 4); px(g, ts.grassD, x - 1, y + 5, 1, 1); }
      if (ex.r) { px(g, ts.grass, x + T, y + 1, 1, 4); px(g, ts.grassD, x + T, y + 5, 1, 1); }
    }
  }
}

// ---- decorative props (drawn into static layer, sitting on ground at (x, groundY)) ----
const PROPS = {};
PROPS.flower = (g, x, y, r, ts) => { const c = r.pick(ts.flower); px(g, ts.grassD, x + 1, y - 3, 1, 3); px(g, c, x, y - 5, 3, 1); px(g, c, x + 1, y - 6, 1, 3); px(g, '#ffe08a', x + 1, y - 5, 1, 1); };
PROPS.tuft = (g, x, y, r, ts) => { px(g, ts.grass, x, y - 2, 1, 2); px(g, ts.grassL, x + 1, y - 4, 1, 4); px(g, ts.grass, x + 2, y - 3, 1, 3); px(g, ts.grassD, x + 3, y - 2, 1, 2); };
PROPS.pine = (g, x, y, r, ts) => {
  const h = r.int(22, 34), dark = mix(ts.grassD, '#1a3a2a', 0.4), mid = mix(ts.grassD, ts.grass, 0.3);
  px(g, '#6a4030', x + 6, y - 5, 3, 5);
  for (let i = 0; i < 4; i++) { const w = 4 + i * 3, ty = y - h + i * (h / 5) | 0; px(g, dark, x + 7 - (w >> 1), ty + 2, w, 5); px(g, mid, x + 7 - (w >> 1) + 1, ty + 2, w - 3, 2); px(g, shade(mid, 0.25), x + 7 - (w >> 2), ty + 2, 2, 1); }
  px(g, dark, x + 6, y - h, 3, 3);
};
PROPS.bush = (g, x, y, r, ts) => { const w = r.int(10, 16); px(g, ts.grassD, x, y - 6, w, 6); px(g, ts.grass, x + 1, y - 8, w - 2, 5); px(g, ts.grassL, x + 2, y - 8, w - 6, 2); if (r() < 0.5) { px(g, r.pick(ts.flower), x + 3, y - 6, 1, 1); px(g, r.pick(ts.flower), x + w - 4, y - 5, 1, 1); } };
PROPS.rock = (g, x, y, r, ts) => { px(g, ts.stoneD, x, y - 5, 9, 5); px(g, ts.stone, x + 1, y - 6, 7, 4); px(g, shade(ts.stone, 0.3), x + 2, y - 6, 3, 1); };
PROPS.mushroom = (g, x, y, r) => { const c = r.pick(['#e85a4a', '#e8a04a', '#c87ae8']); px(g, '#f4e8d8', x + 2, y - 4, 2, 4); px(g, c, x, y - 7, 6, 3); px(g, '#fff', x + 1, y - 6, 1, 1); px(g, '#fff', x + 4, y - 7, 1, 1); };
PROPS.fence = (g, x, y) => { for (let i = 0; i < 3; i++) { px(g, '#c89a6a', x + i * 6, y - 9, 2, 9); px(g, '#f0c890', x + i * 6, y - 9, 1, 8); } px(g, '#a87a4a', x, y - 7, 16, 1); px(g, '#a87a4a', x, y - 4, 16, 1); };
PROPS.lamp = (g, x, y, r, ts, t) => { px(g, '#2a2a3a', x + 2, y - 30, 2, 30); px(g, '#3a3a4a', x, y - 2, 6, 2); px(g, '#2a2a3a', x - 1, y - 33, 8, 3); px(g, '#ffe8a0', x, y - 30, 6, 2); };
PROPS.bench = (g, x, y) => { px(g, '#8a5a3a', x, y - 7, 18, 2); px(g, '#8a5a3a', x, y - 11, 18, 2); px(g, '#c08a5a', x, y - 11, 18, 1); px(g, '#3a3a4a', x + 2, y - 5, 2, 5); px(g, '#3a3a4a', x + 14, y - 5, 2, 5); };
PROPS.trash = (g, x, y) => { px(g, '#5a7a6a', x, y - 11, 9, 11); px(g, '#7a9a8a', x + 1, y - 11, 2, 11); px(g, '#3a5a4a', x - 1, y - 13, 11, 2); };
PROPS.hydrant = (g, x, y) => { px(g, '#d84a3a', x + 1, y - 9, 6, 9); px(g, '#f07a5a', x + 2, y - 9, 1, 8); px(g, '#d84a3a', x, y - 6, 8, 2); px(g, '#a83a2a', x + 2, y - 11, 4, 2); };
PROPS.crate = (g, x, y) => { px(g, '#a8743e', x, y - 12, 12, 12); px(g, '#7a5028', x, y - 12, 12, 1); px(g, '#7a5028', x, y - 1, 12, 1); px(g, '#7a5028', x + 1, y - 11, 1, 10); px(g, '#7a5028', x + 10, y - 11, 1, 10); px(g, '#c8945e', x + 2, y - 10, 8, 1); for (let i = 0; i < 8; i++) px(g, '#7a5028', x + 2 + i, y - 3 - i, 1, 1); };
PROPS.barrel = (g, x, y) => { px(g, '#7a4a2a', x + 1, y - 13, 8, 13); px(g, '#a86a3a', x + 2, y - 13, 2, 13); px(g, '#3a3a4a', x, y - 11, 10, 1); px(g, '#3a3a4a', x, y - 4, 10, 1); };
PROPS.crystal = (g, x, y) => { px(g, '#3a90c0', x + 2, y - 10, 4, 10); px(g, '#7ae0ff', x + 3, y - 12, 2, 11); px(g, '#d0f8ff', x + 3, y - 11, 1, 3); px(g, '#7ae0ff', x, y - 6, 2, 6); px(g, '#7ae0ff', x + 6, y - 5, 2, 5); };
PROPS.stalag = (g, x, y, r, ts) => { px(g, ts.dark, x + 1, y - 9, 4, 9); px(g, ts.base, x + 2, y - 12, 2, 12); };
PROPS.pillar = (g, x, y, r, ts) => { const h = r.int(14, 26); px(g, '#a8a498', x, y - h, 8, h); px(g, '#c8c4b8', x + 1, y - h, 2, h); px(g, '#7a786e', x, y - h, 8, 2); px(g, ts.grass, x - 1, y - h - 1, 5, 2); px(g, ts.grassD, x + 5, y - h + 2, 1, r.int(4, h - 2)); };
PROPS.car = (g, x, y, r) => { const c = r.pick(['#a85a4a', '#5a7aa8', '#8a8a5a']); px(g, c, x, y - 9, 28, 6); px(g, c, x + 6, y - 14, 15, 5); px(g, '#a8d0e8', x + 8, y - 13, 5, 3); px(g, '#a8d0e8', x + 14, y - 13, 5, 3); px(g, '#2a2a2a', x + 4, y - 4, 6, 4); px(g, '#2a2a2a', x + 19, y - 4, 6, 4); px(g, '#6aaa4a', x + 2, y - 10, 8, 2); px(g, '#4a8a3a', x + 20, y - 15, 4, 3); };
PROPS.cone = (g, x, y) => { px(g, '#f07a2a', x + 2, y - 8, 3, 8); px(g, '#fff', x + 2, y - 5, 3, 1); px(g, '#f07a2a', x, y - 1, 7, 1); };
PROPS.mailbox = (g, x, y) => { px(g, '#3a5aa8', x, y - 12, 8, 7); px(g, '#5a7ac8', x + 1, y - 12, 6, 1); px(g, '#2a2a3a', x + 3, y - 5, 2, 5); };
PROPS.sign = (g, x, y) => { px(g, '#8a5a3a', x + 5, y - 8, 2, 8); px(g, '#c08a5a', x, y - 16, 12, 8); px(g, '#8a5a3a', x, y - 9, 12, 1); px(g, '#6a3a2a', x + 2, y - 14, 8, 1); px(g, '#6a3a2a', x + 2, y - 12, 6, 1); };
PROPS.tire = (g, x, y) => { px(g, '#2a2a2a', x, y - 8, 10, 8); px(g, '#4a4a4a', x + 3, y - 5, 4, 2); };
PROPS.reeds = (g, x, y, r, ts) => { for (let i = 0; i < 4; i++) { const h = r.int(6, 12); px(g, ts.grassD, x + i * 2, y - h, 1, h); px(g, '#8a5a3a', x + i * 2, y - h - 2, 1, 2); } };
PROPS.deer = (g, x, y) => { px(g, '#b07a4a', x + 2, y - 10, 10, 5); px(g, '#b07a4a', x + 10, y - 15, 3, 6); px(g, '#8a5a3a', x + 12, y - 18, 1, 3); px(g, '#8a5a3a', x + 10, y - 18, 1, 2); px(g, '#8a5a3a', x + 3, y - 5, 1, 5); px(g, '#8a5a3a', x + 10, y - 5, 1, 5); px(g, '#f0e0c0', x + 3, y - 9, 2, 1); };
PROPS.antenna = (g, x, y) => { px(g, '#5a5a6a', x + 4, y - 22, 1, 22); px(g, '#5a5a6a', x, y - 18, 9, 1); px(g, '#5a5a6a', x + 1, y - 14, 7, 1); px(g, '#ff4a4a', x + 4, y - 23, 1, 1); };
PROPS.vent = (g, x, y) => { px(g, '#8a8a9a', x, y - 8, 12, 8); px(g, '#5a5a6a', x + 2, y - 6, 8, 1); px(g, '#5a5a6a', x + 2, y - 3, 8, 1); };
PROPS.bollard = (g, x, y) => { px(g, '#3a3a44', x, y - 6, 6, 6); px(g, '#5a5a64', x - 1, y - 7, 8, 2); };
PROPS.rope = (g, x, y) => { px(g, '#c8a070', x, y - 3, 10, 3); px(g, '#a88050', x + 2, y - 2, 6, 1); };
PROPS.lantern = (g, x, y) => { px(g, '#5a3a2a', x + 3, y - 14, 1, 14); px(g, '#3a2a2a', x + 1, y - 15, 5, 1); px(g, '#ffcf6a', x + 1, y - 13, 5, 4); px(g, '#fff0b0', x + 2, y - 12, 2, 2); };
PROPS.bones = (g, x, y) => { px(g, '#e8e0d0', x, y - 2, 6, 1); px(g, '#e8e0d0', x + 2, y - 4, 1, 4); };
PROPS.sunflower = (g, x, y) => { px(g, '#4a8a3a', x + 2, y - 14, 1, 14); px(g, '#6aaa4a', x, y - 8, 2, 2); px(g, '#ffcf3a', x, y - 18, 5, 5); px(g, '#8a5a2a', x + 1, y - 17, 3, 3); };
PROPS.cactus = (g, x, y) => { px(g, '#3a7a3a', x + 3, y - 16, 4, 16); px(g, '#3a7a3a', x, y - 11, 3, 2); px(g, '#3a7a3a', x, y - 14, 2, 4); px(g, '#3a7a3a', x + 7, y - 9, 3, 2); px(g, '#3a7a3a', x + 8, y - 12, 2, 4); px(g, '#5aa04a', x + 4, y - 15, 1, 13); px(g, '#ff7a9a', x + 4, y - 17, 2, 1); };
PROPS.ivysign = (g, x, y, r, ts) => { px(g, '#5a5a6a', x + 5, y - 20, 1, 20); px(g, '#3a7a5a', x, y - 26, 12, 7); px(g, '#fff', x + 2, y - 24, 8, 1); px(g, ts.grass, x + 4, y - 20, 3, 8); };
export const DECOR = {
  rubble: ['cone', 'trash', 'rock', 'lamp', 'hydrant', 'rock', 'cone'],
  desert: ['cactus', 'rock', 'tuft', 'cactus', 'fence', 'rock', 'bones'],
  snow: ['pine', 'pine', 'rock', 'fence', 'tuft', 'pine', 'bush'],
  autumn: ['pine', 'bush', 'rock', 'mushroom', 'fence', 'tuft', 'flower', 'pine'],
  meadow: ['flower', 'flower', 'tuft', 'tuft', 'bush', 'rock', 'mushroom', 'fence', 'pine', 'sunflower'],
  city: ['tuft', 'lamp', 'bench', 'trash', 'hydrant', 'flower', 'mailbox', 'bush', 'cone'],
  haze: ['flower', 'tuft', 'mushroom', 'mushroom', 'bush'],
  night: ['lamp', 'trash', 'crate', 'barrel', 'vent', 'antenna', 'tuft', 'cone', 'bollard', 'rope'],
  cave: ['crystal', 'stalag', 'mushroom', 'rock', 'lantern', 'bones', 'tuft'],
  highland: ['pine', 'pine', 'rock', 'tuft', 'flower', 'reeds', 'fence', 'sign'],
  ruin: ['pillar', 'car', 'tuft', 'flower', 'bush', 'tire', 'deer', 'ivysign', 'sunflower', 'cone'],
  valley: ['flower', 'flower', 'sunflower', 'bush', 'pine', 'fence', 'deer', 'tuft'],
};
export function drawProp(g, name, x, y, seed, ts) { const f = PROPS[name]; if (f) f(g, x, y, rng(seed), ts); }
Object.assign(PROPS, MORE_PROPS);
export const PROP_NAMES = Object.keys(PROPS);

// ---- big set pieces (buildings), drawn into a canvas ----
export function building(kind) {
  if (kind === 'lodge') {
    const [c, g] = mkCanvas(128, 80);
    px(g, '#c8a878', 8, 28, 112, 52); px(g, '#e8c898', 8, 28, 112, 3);
    px(g, '#6a3a28', 0, 20, 128, 10); for (let x = 0; x < 128; x += 8) { px(g, '#8a5232', x, 20, 6, 9); px(g, '#4a2818', x + 6, 20, 2, 10); }
    px(g, '#3a5a4a', 18, 4, 92, 16); px(g, '#4a7a5a', 19, 5, 90, 2); drawText(g, 'LITTLE FALLS', 64, 6, '#fff6e0', { align: 'center' });
    for (const wx of [16, 86]) { px(g, '#7a4a28', wx, 36, 22, 18); px(g, '#ffd890', wx + 2, 38, 18, 14); px(g, '#7a4a28', wx + 10, 38, 2, 14); }
    px(g, '#5a3220', 52, 44, 24, 36); px(g, '#8a5a38', 54, 46, 9, 34); px(g, '#8a5a38', 65, 46, 9, 34); px(g, '#ffd75e', 62, 64, 2, 2);
    px(g, '#8a6a48', 4, 76, 120, 4); px(g, '#c8a070', 6, 74, 116, 2);
    return c;
  }
  if (kind === 'police') {
    const [c, g] = mkCanvas(112, 76);
    px(g, '#7a4a3e', 0, 14, 112, 62); for (let y = 16; y < 76; y += 4) { px(g, '#5e3830', 0, y, 112, 1); for (let x = (y / 4 % 2) * 4; x < 112; x += 8) px(g, '#5e3830', x, y - 3, 1, 3); }
    px(g, '#3e3a4e', -2, 8, 116, 7); px(g, '#5a5670', -2, 8, 116, 2);
    px(g, '#2a3a6a', 30, 0, 52, 12); px(g, '#3a4e8a', 30, 0, 52, 2); drawText(g, 'POLICE', 56, 3, '#fff6e0', { align: 'center' });
    for (const wx of [8, 26, 72, 90]) { px(g, '#ffe8a0', wx, 24, 14, 16); px(g, '#c8b070', wx, 31, 14, 1); px(g, '#c8b070', wx + 7, 24, 1, 16); px(g, '#3a2a2a', wx - 1, 40, 16, 2); }
    px(g, '#2a2030', 46, 44, 20, 32); px(g, '#4a3a50', 47, 45, 8, 30); px(g, '#4a3a50', 57, 45, 8, 30); px(g, '#ffd75e', 54, 60, 1, 2); px(g, '#ffd75e', 57, 60, 1, 2);
    px(g, '#3a7aff', 52, 18, 8, 6); px(g, '#a0c8ff', 54, 19, 3, 2); px(g, '#2a2a3a', 55, 24, 2, 4);
    px(g, '#8a8494', 40, 72, 32, 4); px(g, '#a8a2b0', 42, 70, 28, 2);
    return c;
  }
  if (kind === 'pv') { // Puerta Vallarta: warm stucco cantina
    const [c, g] = mkCanvas(120, 84);
    px(g, '#e8a46a', 4, 22, 112, 62); px(g, '#f4c08a', 4, 22, 112, 3);
    for (let i = 0; i < 9; i++) px(g, '#d08a54', 8 + i * 12, 30 + (i % 3) * 14, 3, 2);
    px(g, '#b8503a', 0, 14, 120, 9); for (let x = 0; x < 120; x += 6) { px(g, '#d8684a', x, 14, 4, 8); px(g, '#8a3a2a', x + 4, 14, 2, 9); }
    // sign board
    px(g, '#2a6a5a', 14, 0, 92, 13); px(g, '#3a8a74', 15, 1, 90, 2); px(g, '#ffd75e', 14, 12, 92, 1);
    drawText(g, 'PUERTA VALLARTA', 60, 3, '#fff1c8', { align: 'center' });
    // arched windows with warm light
    for (const wx of [12, 88]) { px(g, '#ffd27a', wx, 36, 20, 24); px(g, '#ffd27a', wx + 3, 32, 14, 4); px(g, '#ffefb0', wx + 3, 38, 5, 8); px(g, '#7a3a2a', wx + 9, 32, 2, 28); px(g, '#7a3a2a', wx, 47, 20, 2); px(g, '#c05a3a', wx - 2, 60, 24, 3); px(g, '#4a9a3a', wx, 57, 4, 3); px(g, '#e84a6a', wx + 15, 56, 3, 3); }
    // arched door
    px(g, '#5a2a1e', 46, 44, 28, 40); px(g, '#5a2a1e', 50, 40, 20, 4); px(g, '#8a4a2a', 48, 46, 11, 38); px(g, '#8a4a2a', 61, 46, 11, 38); px(g, '#ffd75e', 58, 64, 1, 3); px(g, '#ffd75e', 61, 64, 1, 3);
    px(g, '#ffd27a', 52, 42, 16, 3);
    // papel picado string
    const cols = ['#ff5a7a', '#ffd75e', '#5ad0a0', '#5aa0ff', '#ff8a3a', '#c07aff'];
    for (let i = 0; i < 14; i++) { const x = 4 + i * 8, y = 26 + Math.round(Math.sin(i / 13 * Math.PI) * 4); px(g, '#3a2a2a', x, y - 1, 8, 1); px(g, cols[i % 6], x + 1, y, 6, 5); px(g, '#ffffff', x + 3, y + 2, 2, 1); }
    // cactus pots
    for (const cx of [2, 112]) { px(g, '#c0603a', cx, 76, 7, 8); px(g, '#4a9a4a', cx + 2, 64, 3, 12); px(g, '#4a9a4a', cx, 68, 2, 4); px(g, '#4a9a4a', cx + 5, 66, 2, 4); px(g, '#7aca6a', cx + 3, 64, 1, 10); }
    return c;
  }
  if (kind === 'poolhall') {
    const [c, g] = mkCanvas(104, 72);
    px(g, '#3a3050', 0, 12, 104, 60); for (let y = 14; y < 72; y += 6) px(g, '#2e2640', 0, y, 104, 1);
    px(g, '#1e1a2a', 10, 0, 84, 12); drawText(g, 'SHOOTERS', 52, 3, '#ff7ac0', { align: 'center' });
    px(g, '#ffd75e', 12, 10, 80, 1);
    for (const wx of [8, 72]) { px(g, '#5a3a20', wx, 24, 24, 18); px(g, '#ffb85a', wx + 1, 25, 22, 16); px(g, '#2a6a3a', wx + 4, 33, 16, 6); px(g, '#fff', wx + 8, 34, 2, 2); px(g, '#e84a4a', wx + 13, 35, 2, 2); }
    px(g, '#1a1420', 42, 38, 20, 34); px(g, '#ffb85a', 44, 40, 16, 6);
    return c;
  }
  if (kind === 'station') {
    const [c, g] = mkCanvas(128, 80);
    px(g, '#8a7a6a', 0, 20, 128, 60); px(g, '#6a5a4a', 0, 20, 128, 3);
    px(g, '#4a4a5a', -2, 10, 132, 10); px(g, '#6a6a7a', -2, 10, 132, 2);
    px(g, '#e8e0c8', 34, 26, 60, 10); drawText(g, 'CENTRAL STN', 64, 28, '#3a2a2a', { align: 'center' });
    px(g, '#f4f0e0', 60, 40, 8, 8); px(g, '#2a2a2a', 63, 41, 1, 4); px(g, '#2a2a2a', 64, 44, 3, 1);
    for (const wx of [10, 100]) { px(g, '#a8d0e8', wx, 40, 18, 26); px(g, '#6a5a4a', wx + 8, 40, 2, 26); }
    px(g, '#2a2a3a', 52, 52, 24, 28);
    return c;
  }
  if (kind === 'cabin') {
    const [c, g] = mkCanvas(96, 72);
    for (let i = 0; i < 24; i++) px(g, '#8a3a2a', 48 - i * 2, 4 + i, i * 4, 1);
    px(g, '#a86a3a', 8, 28, 80, 44); for (let y = 30; y < 72; y += 5) px(g, '#7a4a2a', 8, y, 80, 1);
    px(g, '#ffd27a', 18, 40, 16, 14); px(g, '#7a4a2a', 25, 40, 2, 14); px(g, '#ffd27a', 62, 40, 16, 14); px(g, '#7a4a2a', 69, 40, 2, 14);
    px(g, '#5a2a1e', 42, 46, 14, 26); px(g, '#7a5a3a', 66, 0, 8, 14);
    return c;
  }
  if (kind === 'market') { // French Market arcade: green columns, iron balcony
    const [c, g] = mkCanvas(132, 80);
    px(g, '#e8c8a0', 0, 18, 132, 62); px(g, '#c8a07a', 0, 18, 132, 2);
    px(g, '#2a5a3a', 6, 0, 120, 14); px(g, '#3a7a4e', 7, 1, 118, 2); drawText(g, 'FRENCH MARKET', 66, 4, '#fff1c8', { align: 'center' });
    px(g, '#2a2a30', 0, 14, 132, 4); for (let x = 2; x < 132; x += 6) px(g, '#2a2a30', x, 18, 1, 8); px(g, '#2a2a30', 0, 25, 132, 1);
    for (let i = 0; i < 6; i++) { const x = 6 + i * 22; px(g, '#3a7a4e', x, 30, 4, 50); px(g, '#2a5a3a', x + 3, 30, 1, 50); px(g, '#ffd27a', x + 6, 40, 12, 24); }
    for (let i = 0; i < 5; i++) { const x = 10 + i * 22; const cols = ['#e85a4a', '#ffd75e', '#5ad0a0', '#c07aff', '#ff8a3a']; for (let k = 0; k < 14; k += 4) px(g, cols[(i + k) % 5], x + k, 64, 3, 3); }
    return c;
  }
  if (kind === 'stadium') { // big dome with lights and a fleur-de-lis
    const [c, g] = mkCanvas(150, 86);
    for (let y = 0; y < 50; y++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - Math.pow((50 - y) / 50, 2))) * 74); px(g, y % 6 < 1 ? '#a8a8b8' : '#d8d8e0', 75 - w, y + 10, w * 2, 1); }
    px(g, '#7a7a8a', 2, 58, 146, 28); for (let x = 6; x < 146; x += 10) px(g, '#ffe8a0', x, 64, 5, 6); px(g, '#c8a040', 2, 58, 146, 2);
    px(g, '#c8a040', 71, 30, 8, 12); px(g, '#c8a040', 66, 34, 18, 3); px(g, '#c8a040', 73, 26, 4, 4);
    for (const lx of [8, 140]) { px(g, '#4a4a5a', lx, 0, 2, 60); px(g, '#fff6c8', lx - 4, 0, 10, 4); }
    return c;
  }
  if (kind === 'streetcar') { // green Garden District streetcar
    const [c, g] = mkCanvas(96, 46);
    px(g, '#1e3a24', 0, 4, 96, 36); px(g, '#2f6a3a', 1, 5, 94, 34); px(g, '#c8a040', 1, 30, 94, 2); px(g, '#8a2a2a', 1, 34, 94, 4);
    for (let i = 0; i < 8; i++) { px(g, '#fff1c8', 6 + i * 11, 10, 8, 12); px(g, '#c8b080', 6 + i * 11, 16, 8, 1); }
    px(g, '#3a3a40', 10, 0, 76, 4); px(g, '#2a2a30', 46, -2, 2, 4); drawText(g, 'ST CHARLES', 48, 24, '#fff1c8', { align: 'center' });
    for (const wx of [14, 74]) { px(g, '#1a1a20', wx, 40, 10, 6); px(g, '#6a6a7a', wx + 3, 42, 4, 2); }
    return c;
  }
  if (kind === 'deli') { // 3-story walk-up above the "Brooklyn Deli" (neither in Brooklyn nor a deli)
    const [c, g] = mkCanvas(112, 132);
    px(g, '#8a4a3a', 4, 6, 104, 126); for (let y = 8; y < 132; y += 4) for (let x = 4 + ((y / 4) % 2) * 4; x < 108; x += 8) px(g, '#7a3e32', x, y, 7, 1);
    px(g, '#5a2e26', 2, 2, 108, 5);
    for (let fl = 0; fl < 2; fl++) { const y = 14 + fl * 34; for (const wx of [14, 46, 78]) { const lit = fl === 0 && wx === 78; px(g, '#3a2420', wx - 1, y - 1, 22, 22); px(g, lit ? '#ffd27a' : '#2a2a40', wx, y, 20, 20); px(g, '#3a2420', wx + 9, y, 2, 20); if (lit) { px(g, '#ffefb0', wx + 2, y + 2, 5, 6); px(g, '#4a9a3a', wx + 13, y + 15, 5, 5); px(g, '#e85a4a', wx + 14, y + 13, 2, 2); } } }
    for (let fl = 0; fl < 2; fl++) { const y = 36 + fl * 34; px(g, '#1e1a20', 40, y, 66, 2); for (let x = 40; x < 106; x += 4) px(g, '#1e1a20', x, y - 8, 1, 8); px(g, '#1e1a20', 40, y - 8, 66, 1); px(g, '#1e1a20', 98 - fl * 50, y, 2, 34); }
    px(g, '#2a6a3a', 0, 84, 112, 14); px(g, '#e8e0c8', 0, 96, 112, 3); for (let x = 0; x < 112; x += 8) px(g, '#e8e0c8', x, 84, 4, 14);
    px(g, '#14301c', 14, 86, 84, 10); drawText(g, 'BROOKLYN DELI', 56, 88, '#9ae86a', { align: 'center' });
    px(g, '#3a3a40', 8, 100, 54, 32); px(g, '#ffe8a0', 10, 102, 50, 22); for (let i = 0; i < 5; i++) px(g, ['#e85a4a', '#5aa0ff', '#ffd75e', '#9ae86a', '#c07aff'][i], 13 + i * 9, 112, 6, 10);
    drawText(g, 'LOTTO', 35, 103, '#c2453b', { align: 'center' }); px(g, '#2a1e1e', 72, 102, 18, 30); px(g, '#ffd27a', 75, 106, 12, 10); px(g, '#ffd75e', 87, 118, 1, 2);
    px(g, '#3a3a44', 96, 110, 12, 22); drawText(g, '3', 102, 112, '#ffd75e', { align: 'center' });
    return c;
  }
  if (kind === 'diner') {
    const [c, g] = mkCanvas(120, 70);
    px(g, '#c8d0d8', 0, 22, 120, 48); px(g, '#e8eef4', 0, 22, 120, 3); for (let y = 52; y < 70; y += 3) px(g, '#a8b0b8', 0, y, 120, 1);
    px(g, '#e85a6a', 0, 46, 120, 4); for (let i = 0; i < 6; i++) { px(g, '#3a3a50', 6 + i * 18, 28, 14, 16); px(g, '#ffe8a0', 7 + i * 18, 29, 12, 14); }
    px(g, '#2a2a3a', 34, 0, 52, 18); px(g, '#ff5a7a', 36, 2, 48, 14); drawText(g, 'EATS', 60, 5, '#fff6e0', { align: 'center' }); px(g, '#3a3a44', 58, 18, 4, 4);
    px(g, '#3a3a50', 54, 50, 14, 20); px(g, '#ffe8a0', 56, 52, 10, 8);
    return c;
  }
  if (kind === 'lighthouse') {
    const [c, g] = mkCanvas(40, 120);
    for (let y = 30; y < 120; y++) { const w = Math.round(8 + (y - 30) * 0.1); px(g, Math.floor((y - 30) / 16) % 2 ? '#c2453b' : '#fff6e0', 20 - w, y, w * 2, 1); }
    px(g, '#2a2a3a', 10, 16, 20, 14); px(g, '#ffe88a', 12, 18, 16, 10); px(g, '#3a3a4a', 8, 28, 24, 3); px(g, '#2a2a3a', 14, 8, 12, 8); px(g, '#2a2a3a', 19, 2, 2, 6);
    px(g, '#3a2a2a', 16, 100, 8, 20);
    return c;
  }
  if (kind === 'van') { // the camper van they lived in
    const [c, g] = mkCanvas(72, 40);
    px(g, '#1a1220', 0, 6, 72, 28); px(g, '#e8d8b0', 1, 7, 70, 14); px(g, '#5ab0a0', 1, 21, 70, 12); px(g, '#fff6e0', 1, 20, 70, 1);
    px(g, '#a8d8f0', 4, 9, 14, 9); px(g, '#a8d8f0', 22, 9, 12, 9); px(g, '#a8d8f0', 38, 9, 12, 9); px(g, '#a8d8f0', 56, 9, 12, 9); px(g, '#ffd75e', 66, 24, 4, 3);
    px(g, '#c8a070', 12, 0, 40, 6); px(g, '#8a6a4a', 14, 1, 36, 1);
    for (const wx of [10, 52]) { px(g, '#1a1220', wx, 30, 12, 10); px(g, '#8a8a9a', wx + 4, 33, 4, 4); }
    return c;
  }
  if (kind === 'cottage') { // small, not spacious and wide; a home full of joy and laughter
    const [c, g] = mkCanvas(100, 84);
    for (let i = 0; i < 26; i++) px(g, i % 3 ? '#c89048' : '#b07a38', 50 - i * 2 - 4, 6 + i, i * 4 + 8, 1);
    px(g, '#7a5a3a', 66, 0, 8, 16); px(g, '#5a4030', 66, 0, 8, 2);
    px(g, '#f4e8d0', 12, 32, 76, 46); px(g, '#d8c8a8', 12, 32, 76, 2);
    for (const wx of [18, 64]) { px(g, '#6a4a2a', wx - 1, 41, 18, 16); px(g, '#ffd27a', wx, 42, 16, 14); px(g, '#ffefb0', wx + 2, 44, 4, 5); px(g, '#6a4a2a', wx + 7, 42, 2, 14); px(g, '#6a4a2a', wx, 48, 16, 2); px(g, '#8a5a3a', wx - 2, 56, 20, 3);
      px(g, '#e8803a', wx, 42, 3, 14); px(g, '#e8803a', wx + 13, 42, 3, 14); px(g, '#c8602a', wx + 2, 42, 1, 14); px(g, '#c8602a', wx + 13, 42, 1, 14); px(g, '#e8803a', wx, 42, 16, 2); } // the orange curtains (same orange as the hammock)
    px(g, '#e85a7a', 21, 53, 3, 3); px(g, '#ffd75e', 26, 53, 3, 3); // window-box flowers on the left sill
    px(g, '#c8e0e8', 70, 51, 6, 5); px(g, '#a8c8d0', 70, 50, 6, 1); px(g, '#e85a7a', 71, 53, 1, 1); px(g, '#5ac8e8', 73, 52, 1, 1); px(g, '#ffd75e', 72, 54, 1, 1); px(g, '#a85ae8', 74, 54, 1, 1); // the hair-tie jar on the right sill
    px(g, '#5a7a4a', 42, 50, 16, 28); px(g, '#4a6a3a', 42, 50, 16, 2); px(g, '#ffd75e', 55, 64, 2, 2); px(g, '#e85a7a', 48, 54, 4, 4);
    px(g, '#8a6a4a', 2, 70, 3, 14); px(g, '#8a6a4a', 95, 70, 3, 14);
    for (let i = 0; i < 4; i++) { const x = 0 + i * 3; px(g, '#4a8a3a', x, 72 + (i % 2), 2, 12); px(g, '#e8402a', x, 74 + (i % 2) * 3, 3, 3); }
    for (let i = 0; i < 4; i++) { const x = 89 + i * 3; px(g, '#4a8a3a', x, 72 + (i % 2), 2, 12); px(g, '#e8402a', x, 75 - (i % 2) * 2, 3, 3); }
    return c;
  }
  if (kind === 'roadsign') { // 7-1 finale: a green highway sign at the cliff-edge ledge, pointing at the road ahead
    const [c, g] = mkCanvas(44, 46);
    px(g, '#5a5a62', 8, 16, 3, 30); px(g, '#5a5a62', 33, 16, 3, 30); px(g, '#7a7a84', 8, 16, 1, 30); px(g, '#7a7a84', 33, 16, 1, 30);
    px(g, '#e8e8e0', 0, 0, 44, 19); px(g, '#2e7a4a', 1, 1, 42, 17); px(g, '#3a8a58', 1, 1, 42, 2);
    drawText(g, 'NEW ROAD', 22, 3, '#ffffff', { align: 'center' }); px(g, '#ffffff', 16, 12, 10, 2); px(g, '#ffffff', 24, 10, 2, 6); px(g, '#ffffff', 26, 11, 1, 4); px(g, '#ffffff', 27, 12, 1, 2);
    return c;
  }
  if (kind === 'exit') { // wooden exit door with sign
    const [c, g] = mkCanvas(28, 40);
    px(g, '#6a4a3a', 2, 10, 24, 30); px(g, '#8a5a3a', 4, 12, 20, 28); px(g, '#2a1a1e', 6, 14, 16, 26); px(g, '#ffd27a', 7, 15, 14, 12);
    px(g, '#c08a5a', 0, 0, 28, 9); px(g, '#8a5a3a', 0, 8, 28, 1); drawText(g, 'EXIT', 14, 1, '#3a2018', { align: 'center' });
    return c;
  }
  return mkCanvas(8, 8)[0];
}

// ---- parallax backgrounds ----
// each set: sky [top, mid, bottom], deco options, layers
export const BGS = {
  park:     { sky: ['#ffd9b8', '#ffc7c2', '#c9b8f0'], sun: '#fff1c8', clouds: '#fff6ee', layers: [['mountains', '#b8a8d8', 70, 0.08], ['hills', '#94c0a0', 100, 0.18], ['pines', '#5e9a72', 120, 0.32], ['trees', '#4a8a5e', 140, 0.5]] },
  dusk:     { sky: ['#5a4a8a', '#e88a8a', '#ffd08a'], sun: '#ffe8a8', clouds: '#ffc0b0', layers: [['skyline', '#7a5a8a', 70, 0.1], ['skylineLit', '#4e3a68', 100, 0.22], ['trees', '#3e5a5e', 140, 0.45]] },
  canal:    { sky: ['#7a8ac8', '#f0b08a', '#ffe0a0'], sun: '#fff0b8', clouds: '#ffd8c0', layers: [['hills', '#8a7a9a', 85, 0.1], ['pines', '#5a7a5a', 112, 0.28], ['trees', '#3e6a4e', 140, 0.5]] },
  sunset:   { sky: ['#6a5a9a', '#e8889a', '#ffc88a'], sun: '#ffe0a0', clouds: '#ffb8b0', layers: [['hills', '#8a6a8a', 88, 0.1], ['pines', '#5a5a72', 114, 0.28], ['trees', '#3e5052', 140, 0.5]] },
  twilight: { sky: ['#2a2458', '#6a4a8a', '#e08898'], stars: true, clouds: '#a8708a', layers: [['hills', '#4a3a6a', 90, 0.12], ['pines', '#2e3456', 115, 0.3], ['trees', '#22304a', 140, 0.5]], fireflies: true },
  parknight:{ sky: ['#1e1a40', '#3a3070', '#6a5aa0'], moon: true, stars: true, clouds: '#5a5090', layers: [['hills', '#2e2a58', 90, 0.12], ['pines', '#22284a', 115, 0.3], ['trees', '#1a2038', 140, 0.5]], fireflies: true },
  rooftop:  { sky: ['#14123a', '#2e2a6a', '#7a5aa0'], moon: true, stars: true, clouds: '#6a5a9a', layers: [['skylineLit', '#3a3068', 80, 0.1], ['skylineLit', '#262048', 110, 0.25], ['rooftops', '#1c1834', 140, 0.45]] },
  cloud9:   { sky: ['#a8d8ff', '#f0c8ff', '#ffe0f0'], sun: '#fffbe0', clouds: '#ffffff', layers: [['cloudbank', '#ffffff', 90, 0.1], ['cloudbank', '#f8e8ff', 120, 0.25], ['cloudbank', '#f0d8f8', 150, 0.45]], haze: true },
  munchies: { sky: ['#ff9a6a', '#ffc88a', '#fff0b0'], sun: '#fffbe0', clouds: '#fff6ee', layers: [['mountains', '#e0a08a', 80, 0.08], ['skyline', '#c0806a', 105, 0.2], ['palms', '#6a8a4a', 140, 0.45]] },
  alley:    { sky: ['#0e0e24', '#22223e', '#3a2e50'], stars: true, clouds: '#2e2a48', layers: [['skylineLit', '#2a2640', 70, 0.1], ['skylineLit', '#1e1c30', 100, 0.25], ['fireescape', '#16141f', 130, 0.45]], rain: true, siren: true },
  rooftoprain: { sky: ['#0a1420', '#16283a', '#2a4050'], clouds: '#22344a', layers: [['skylineLit', '#1e2a3a', 80, 0.1], ['skylineLit', '#16202e', 110, 0.25], ['rooftops', '#10161f', 140, 0.45]], rain: true, siren: true }, // ch6 Night Watch: noir rain, siren wash
  docks:    { sky: ['#1a2040', '#2e3a6a', '#5a6aa0'], moon: true, stars: true, clouds: '#3e4a7a', layers: [['skyline', '#2a3050', 70, 0.08], ['cranes', '#1e2440', 100, 0.2], ['sea', '#2a4a7a', 150, 0.35]], siren: true },
  quarry:   { sky: ['#8a6a7a', '#c08a7a', '#e8b08a'], sun: '#ffd8a8', clouds: '#e8c0b0', layers: [['cliffs', '#9a6a5a', 70, 0.1], ['cliffs', '#7a5048', 110, 0.25], ['rocks', '#5a3a38', 145, 0.45]] },
  cave:     { sky: ['#0e0c16', '#1a1626', '#241e34'], cave: true, layers: [['stalactites', '#2a2438', 0, 0.15], ['caverocks', '#1e1a2a', 120, 0.3], ['stalactites', '#16121e', 0, 0.45]], dark: true },
  climb:    { sky: ['#6a8ab8', '#a8b8d8', '#e0d8e8'], sun: '#fff8e0', clouds: '#f8f8ff', layers: [['cliffs', '#8a8aa8', 60, 0.1], ['cliffs', '#6a6a88', 100, 0.25], ['pines', '#4a5a6a', 135, 0.45]] },
  station:  { sky: ['#8aa0c0', '#b8c0d0', '#e0d8d0'], sun: '#fff8e0', clouds: '#f0f0f8', layers: [['skyline', '#8890a8', 80, 0.1], ['rails', '#5a5a6a', 140, 0.3]] },
  storm:    { sky: ['#2a2e40', '#4a4e68', '#7a7a90'], clouds: '#5a5e78', layers: [['mountains', '#3e4258', 80, 0.08], ['hills', '#323648', 110, 0.2], ['pines', '#262a38', 135, 0.4]], rain: true, lightning: true },
  dawnroad: { sky: ['#6a8ac8', '#f0b0a0', '#ffe0a8'], sun: '#fff1c8', clouds: '#fff0e8', layers: [['mountains', '#a898c0', 80, 0.08], ['hills', '#8ab098', 110, 0.2], ['trees', '#5a8a6a', 140, 0.45]] },
  collapse: { sky: ['#1e1420', '#4a2430', '#a8442e'], sun: '#ff7a3a', clouds: '#3a2830', layers: [['skyline', '#3a222a', 104, 0.08], ['skyline', '#2a1820', 128, 0.2], ['rooftops', '#1c1218', 152, 0.42]] },
  ruins:    { sky: ['#a8d0e0', '#d8e8d0', '#f0f0d0'], sun: '#fffbe0', clouds: '#ffffff', layers: [['ruinsky', '#a8b0a8', 70, 0.1], ['ruinsky', '#86947e', 105, 0.22], ['trees', '#5a8a4a', 140, 0.45]], birds: true },
  flood:    { sky: ['#90b8d8', '#c8dce0', '#e8f0e0'], sun: '#fffbe0', clouds: '#ffffff', layers: [['ruinsky', '#9aaab0', 80, 0.1], ['overpass', '#7a8a84', 110, 0.22], ['sea', '#5a9ab0', 150, 0.35]], birds: true },
  wild:     { sky: ['#5a7ab8', '#b8a8d0', '#f8c8a8'], sun: '#fff1c8', clouds: '#fff6ee', layers: [['mountains', '#8a8ab8', 60, 0.06], ['mountains', '#6a7a9a', 90, 0.14], ['pines', '#3e6a5a', 125, 0.32], ['pines', '#2e5048', 145, 0.5]] },
  nola:     { sky: ['#6ab0e8', '#ffd0a0', '#fff0c8'], sun: '#fffbe0', clouds: '#ffffff', layers: [['skyline', '#d0a088', 75, 0.08], ['rooftops', '#b07a64', 110, 0.2], ['trees', '#5a8a4a', 142, 0.45]], birds: true },
  stadium:  { sky: ['#0e1030', '#2a2a5a', '#5a4a7a'], stars: true, clouds: '#3a3a6a', layers: [['skylineLit', '#2e2a50', 75, 0.08], ['skylineLit', '#221e3c', 105, 0.2], ['trees', '#16182a', 142, 0.45]] },
  mississippi: { sky: ['#aab0dc', '#f2d0d0', '#ffe8cc'], clouds: '#e4d2e6', layers: [['truss', '#7e86a0', 84, 0.03], ['farbank', '#8a948c', 106, 0.05], ['sea', '#6f93b3', 108, 0.08]], tug: 106, birds: true },
  river:    { sky: ['#5a6ab0', '#f0a090', '#ffd8a0'], sun: '#ffe8b0', clouds: '#ffd0c0', layers: [['skyline', '#8a6a8a', 70, 0.06], ['sea', '#7a8ab0', 125, 0.14], ['trees', '#4a5a5a', 145, 0.4]], birds: true },
  summit:   { sky: ['#4a4a98', '#e8889a', '#ffc87a'], sun: '#fff0b0', clouds: '#ffb8a8', layers: [['mountains', '#9a7ab0', 55, 0.05], ['mountains', '#7a6a9a', 85, 0.12], ['pines', '#4a4a6a', 120, 0.28], ['pines', '#2e3048', 145, 0.48]], birds: true },
  preserve: { sky: ['#7ac0f0', '#c8ecf0', '#fff8d8'], sun: '#fffbe0', clouds: '#ffffff', layers: [['hills', '#9ac8a8', 85, 0.08], ['trees', '#6aa878', 110, 0.2], ['pines', '#4a8a5a', 132, 0.34], ['trees', '#3a7048', 148, 0.5]], birds: true },
  garden:   { sky: ['#8ac8f0', '#d8f0e0', '#fff8d8'], sun: '#fffbe0', clouds: '#ffffff', layers: [['hills', '#a8d0a0', 90, 0.1], ['trees', '#6aa060', 118, 0.24], ['trees', '#3e7a48', 145, 0.45]], birds: true },
  vtwoods:  { sky: ['#8ab0d8', '#e8d8c8', '#ffe8c8'], sun: '#fff4d8', clouds: '#ffffff', layers: [['mountains', '#a8a0b8', 70, 0.06], ['pines', '#c87a3a', 105, 0.18], ['pines', '#a8502a', 125, 0.32], ['pines', '#3e5a48', 145, 0.5]], birds: true },
  vtsnow:   { sky: ['#9ab8d8', '#d8e4f0', '#f4f8ff'], sun: '#ffffff', clouds: '#ffffff', layers: [['mountains', '#c8d0e0', 70, 0.06], ['pines', '#8aa0b8', 110, 0.2], ['pines', '#4a6070', 140, 0.45]] },
  vtnight:  { sky: ['#080a20', '#1a2050', '#3a4a7a'], moon: true, stars: true, clouds: '#2a3060', layers: [['mountains', '#1e2448', 80, 0.06], ['pines', '#141a36', 115, 0.22], ['pines', '#0c1026', 145, 0.45]] },
  office:   { sky: ['#9ac0e8', '#c8dcf0', '#e8f0f8'], sun: '#fffbe0', clouds: '#ffffff', layers: [['skyline', '#a0b0c8', 80, 0.06], ['skylineLit', '#8090a8', 110, 0.14], ['skyline', '#c8ccd8', 150, 0.3]] },
  stairwell:{ sky: ['#2a1c1c', '#3a2622', '#4a302a'], clouds: '#3a2622', layers: [['fireescape', '#3a2420', 90, 0.1], ['skylineLit', '#2e1e1c', 110, 0.22], ['fireescape', '#221614', 135, 0.42]] },
  delinight:{ sky: ['#0c0e1e', '#1e2036', '#2e3a3a'], stars: true, clouds: '#22283a', layers: [['skylineLit', '#262438', 70, 0.1], ['skylineLit', '#1c1a2c', 100, 0.24], ['fireescape', '#14121c', 132, 0.45]] },
  desert:   { sky: ['#f08a5a', '#ffc88a', '#fff0c0'], sun: '#fff6d0', clouds: '#ffe8c8', layers: [['cliffs', '#d88a5a', 75, 0.06], ['cliffs', '#b8683e', 108, 0.18], ['rocks', '#8a4a2e', 145, 0.4]], birds: true },
  coast:    { sky: ['#5aa8e8', '#a8dcf4', '#f0f8f0'], sun: '#fffbe0', clouds: '#ffffff', layers: [['mountains', '#8ab4b8', 70, 0.06], ['sea', '#3a88c8', 120, 0.14], ['hills', '#7ab070', 138, 0.3]], birds: true },
  falls:    { sky: ['#6ab4e8', '#c8e8f8', '#fff4d0'], sun: '#fffbe0', clouds: '#ffffff', layers: [['mountains', '#8aa8c8', 55, 0.05], ['falls', '#c8e0f0', 70, 0.1], ['sea', '#4a90c0', 128, 0.18], ['hills', '#7ab070', 140, 0.3], ['trees', '#4a8a58', 150, 0.45]], birds: true, mist: true },
  fallsdusk:{ sky: ['#4a4a98', '#e8888a', '#ffd08a'], sun: '#fff0b0', clouds: '#ffc0b0', layers: [['mountains', '#7a6a9a', 55, 0.05], ['falls', '#b8c8e0', 70, 0.1], ['sea', '#3a6a98', 128, 0.18], ['hills', '#4a6a58', 140, 0.3], ['trees', '#2e5a40', 150, 0.45]], mist: true },
  fallsnight:{ sky: ['#0c1028', '#1a2458', '#3a4a7a'], moon: true, stars: true, clouds: '#2a3060', layers: [['mountains', '#1e2448', 60, 0.05], ['falls', '#3a5068', 75, 0.1], ['sea', '#1a3a58', 132, 0.2], ['trees', '#101828', 150, 0.45]], mist: true },
  fallstunnel:{ sky: ['#0e1420', '#1a2838', '#2a4050'], cave: true, dark: true, layers: [['stalactites', '#2a3848', 0, 0.12], ['falls', '#8ab0c8', 40, 0.2], ['caverocks', '#1a242e', 120, 0.35], ['stalactites', '#12181e', 0, 0.5]], mist: true },
  redwoods: { sky: ['#3e6a5a', '#8ab890', '#e8e0b0'], sun: '#fff4c8', clouds: '#d8e8c8', layers: [['redwoods', '#5a6a5a', 150, 0.08], ['redwoods', '#6a4a3a', 160, 0.22], ['redwoods', '#4a2e24', 170, 0.45]], haze: true, birds: true },
  valley:   { sky: ['#7ac0f0', '#bfe4f8', '#fff4d8'], sun: '#fffbe0', clouds: '#ffffff', layers: [['mountains', '#a8c0e0', 70, 0.06], ['sea', '#6ab0d8', 120, 0.12], ['hills', '#88c878', 120, 0.22], ['trees', '#5aa060', 145, 0.45]], birds: true },
};
const BW = 512;
function wrapRect(g, x, y, w, h) { g.fillRect(x, y, w, h); if (x + w > BW) g.fillRect(x - BW, y, w, h); if (x < 0) g.fillRect(x + BW, y, w, h); }
function layerCanvas(type, col, baseY, H, seed) {
  const [c, g] = mkCanvas(BW, H); const r = rng(seed); g.fillStyle = col;
  const hi = shade(col, 0.12), lo = shade(col, -0.12);
  if (type === 'mountains') {
    let x = 0; while (x < BW) { const w = r.int(90, 170), h = r.int(40, 80), cx = x + w / 2;
      for (let i = 0; i < w; i++) { const t = 1 - Math.abs(i - w / 2) / (w / 2); const hh = Math.round(h * Math.pow(t, 0.9)); g.fillStyle = col; wrapRect(g, (x + i) % BW, baseY - hh, 1, H); if (i < w / 2 && hh > 6) { g.fillStyle = hi; wrapRect(g, (x + i) % BW, baseY - hh, 1, 3); } }
      if (h > 60) { g.fillStyle = shade(col, 0.45); for (let i = -6; i < 6; i++) wrapRect(g, (cx + i) % BW | 0, baseY - h + Math.abs(i), 1, 4 - Math.abs(i) / 2); }
      x += w * 0.7; }
  } else if (type === 'hills' || type === 'cloudbank') {
    let x = 0; while (x < BW + 40) { const w = r.int(60, 120), h = r.int(16, 34);
      for (let i = 0; i < w; i++) { const t = i / w; const hh = Math.round(Math.sin(t * Math.PI) * h); g.fillStyle = col; wrapRect(g, (x + i) % BW, baseY - hh, 1, H); g.fillStyle = type === 'cloudbank' ? '#ffffff' : hi; if (t < 0.5) wrapRect(g, (x + i) % BW, baseY - hh, 1, 2); }
      x += w * 0.6; }
  } else if (type === 'falls') {
    g.fillStyle = shade(col, -0.15); g.fillRect(0, baseY + 8, BW, H);
    for (let i = 0; i < 28; i++) {
      const x = (r.int(0, BW) + i * 19) % BW, w = r.int(6, 16), h = r.int(50, 90);
      g.fillStyle = i % 3 ? col : hi;
      for (let y = 0; y < h; y++) wrapRect(g, x + (y % 3 === 0 ? 1 : 0), baseY - 8 + y, w - (y % 5 === 0 ? 1 : 0), 1);
    }
    g.fillStyle = shade(col, 0.35); for (let x = 0; x < BW; x += 3) wrapRect(g, x, baseY - 10 - (x * 3) % 5, 2, 3);
  } else if (type === 'redwoods') { // ch9 Redwood Giants: trunks that run off the top of the screen, bark grooves, fern floor
    g.fillRect(0, baseY, BW, H);
    let x = r.int(0, 20); while (x < BW) { const w = r.int(10, 20);
      g.fillStyle = col; wrapRect(g, x, 0, w, baseY + 2); g.fillStyle = hi; wrapRect(g, x + 1, 0, 2, baseY);
      g.fillStyle = lo; for (let k = 4; k < w - 2; k += r.int(3, 5)) wrapRect(g, x + k, 0, 1, baseY);
      wrapRect(g, x - 2, baseY - 3, w + 4, 3); // root flare
      x += w + r.int(14, 40); }
    g.fillStyle = shade(col, 0.2); for (let i = 0; i < BW; i += 3) { const hh = 2 + ((i * 7) % 5); wrapRect(g, i, baseY - hh, 2, hh); } // ferns
  } else if (type === 'pines' || type === 'trees' || type === 'palms') {
    g.fillRect(0, baseY, BW, H);
    let x = 0; while (x < BW) {
      const h = r.int(18, 38);
      if (type === 'pines') { for (let j = 0; j < h; j++) { const w = Math.round((j / h) * 10) + 1; g.fillStyle = col; wrapRect(g, x - w, baseY - h + j, w * 2 + 1, 1); if (j % 6 === 5) { g.fillStyle = lo; wrapRect(g, x - w, baseY - h + j, w * 2 + 1, 1); } } }
      else if (type === 'trees') { const rr = r.int(8, 14); for (let j = -rr; j <= rr; j++) { const w = Math.round(Math.sqrt(rr * rr - j * j)); g.fillStyle = col; wrapRect(g, x - w, baseY - h + j, w * 2, 1); if (j < -rr / 2) { g.fillStyle = hi; wrapRect(g, x - w + 2, baseY - h + j, Math.max(1, w - 2), 1); } } g.fillStyle = col; wrapRect(g, x - 1, baseY - h, 3, h); }
      else { g.fillStyle = col; wrapRect(g, x, baseY - h, 2, h); for (let k = -1; k <= 1; k += 2) for (let i = 0; i < 10; i++) wrapRect(g, x + k * i, baseY - h + Math.round(i * i / 14), 2, 1); }
      x += r.int(10, 26);
    }
  } else if (type === 'skyline' || type === 'skylineLit' || type === 'rooftops' || type === 'fireescape') {
    const warmCol = parseInt(col.slice(1, 3), 16) > parseInt(col.slice(5, 7), 16); // warm, burning skylines get warm lit windows (no TV-blue)
    g.fillRect(0, baseY, BW, H);
    let x = 0; while (x < BW) { const w = r.int(18, 40), h = type === 'rooftops' ? r.int(8, 24) : r.int(20, 70);
      g.fillStyle = col; wrapRect(g, x, baseY - h, w, H);
      if (r() < 0.3) wrapRect(g, x + w / 2 | 0, baseY - h - 8, 1, 8);
      if (type === 'skylineLit' || type === 'rooftops') for (let wy = baseY - h + 4; wy < baseY - 2; wy += 6) for (let wx = x + 3; wx < x + w - 3; wx += 5) if (r() < 0.35) { g.fillStyle = r() < 0.8 ? '#ffd88a' : warmCol ? '#ff9a5a' : '#8ad0ff'; wrapRect(g, wx, wy, 2, 3); }
      if (type === 'fireescape') { g.fillStyle = lo; for (let wy = baseY - h + 8; wy < baseY; wy += 12) wrapRect(g, x + 2, wy, w - 4, 1); }
      g.fillStyle = col; x += w + r.int(0, 4); }
  } else if (type === 'cranes') {
    g.fillRect(0, baseY + 30, BW, H);
    for (let k = 0; k < 3; k++) { const x = 40 + k * 170 + r.int(0, 40); wrapRect(g, x, baseY - 60, 4, 90); wrapRect(g, x - 30, baseY - 60, 90, 3); wrapRect(g, x + 50, baseY - 57, 1, 30); wrapRect(g, x + 46, baseY - 27, 9, 6); }
    for (let k = 0; k < 8; k++) { const x = r.int(0, BW), w = r.int(20, 40), h = r.int(8, 20); g.fillStyle = r.pick(['#8a4a4a', '#4a6a8a', '#6a8a4a']); wrapRect(g, x, baseY + 30 - h, w, h); }
  } else if (type === 'truss') { // long steel cantilever truss bridge (Crescent City Connection style): two towers, a high top chord, X bracing
    const deck = baseY, peaks = [128, 384], top = (x) => { let h = 7; for (const pk of peaks) h = Math.max(h, 7 + 26 * Math.pow(Math.max(0, 1 - Math.abs(x - pk) / 112), 1.15)); return Math.round(h); };
    g.fillStyle = col; wrapRect(g, 0, deck, BW, 3); g.fillStyle = hi; wrapRect(g, 0, deck, BW, 1); g.fillStyle = lo; wrapRect(g, 0, deck + 3, BW, 1);
    for (let x = 0; x < BW; x++) { g.fillStyle = col; wrapRect(g, x, deck - top(x), 1, 2); }
    for (let x = 0; x < BW; x += 7) { const h0 = top(x), h1 = top(x + 7); g.fillStyle = col; wrapRect(g, x, deck - h0, 1, h0); const steps = 7; for (let i = 0; i < steps; i++) { const yy = Math.round(deck - ((x % 14 === 0) ? h0 + (h1 - h0) * i / steps : (h0 * (steps - i) / steps) + 0)); g.fillStyle = hi; wrapRect(g, x + i, Math.min(deck, Math.max(deck - Math.max(h0, h1), yy)), 1, 1); } }
    for (const pk of peaks) for (const dx of [-5, 3]) { g.fillStyle = col; wrapRect(g, pk + dx, deck - top(pk), 4, top(pk) + 24); g.fillStyle = hi; wrapRect(g, pk + dx, deck - top(pk), 1, top(pk) + 24); g.fillStyle = lo; wrapRect(g, pk + dx + 3, deck - top(pk), 1, top(pk) + 24); }
  } else if (type === 'farbank') { // the low far bank: warehouses, a water tower, tree line
    g.fillStyle = col; g.fillRect(0, baseY, BW, H);
    let x = 0; while (x < BW) { const w = r.int(16, 54), h = r.int(3, 8), wh = r() < 0.55; g.fillStyle = wh ? '#dcd8d4' : col; wrapRect(g, x, baseY - h, w, h + 1); if (wh) { g.fillStyle = '#b8b4b8'; wrapRect(g, x, baseY - h, w, 1); wrapRect(g, x + 3, baseY - 2, w - 6, 1); }
      if (r() < 0.5) { g.fillStyle = '#6a7a64'; for (let k = 0; k < r.int(2, 5); k++) { const rr = r.int(2, 4); wrapRect(g, x + w + k * 4, baseY - rr - 1, rr * 2, rr + 2); } } x += w + r.int(2, 12); }
    g.fillStyle = '#c8c4c8'; wrapRect(g, 440, baseY - 14, 1, 14); wrapRect(g, 436, baseY - 18, 9, 5);
  } else if (type === 'sea') {
    g.fillStyle = col; g.fillRect(0, baseY, BW, H);
    for (let i = 0; i < 70; i++) { g.fillStyle = r() < 0.5 ? shade(col, 0.3) : shade(col, -0.15); wrapRect(g, r.int(0, BW), baseY + r.int(2, 40), r.int(4, 14), 1); }
  } else if (type === 'cliffs') {
    // natural crag/mesa profile: a wandering ridge with sudden ledges and rock strata (blocky rects read as a grey city)
    g.fillRect(0, baseY, BW, H);
    const h0 = r.int(30, 56); let h = h0, prevH = h0;
    for (let x = 0; x < BW; x += 2) {
      if (r() < 0.07) h += r.int(-16, 16); else h += r.int(-2, 2);
      h = Math.max(16, Math.min(76, h));
      if (x > BW - 48) h = Math.round(h + (h0 - h) * ((x - (BW - 48)) / 48)); // wrap seamlessly
      g.fillStyle = col; wrapRect(g, x, baseY - h, 2, h + 2);
      g.fillStyle = hi; wrapRect(g, x, baseY - h, 2, 1);
      if (h > prevH + 3) wrapRect(g, x, baseY - h, 1, h - prevH); // lit ledge face
      else if (h < prevH - 3) { g.fillStyle = lo; wrapRect(g, x, baseY - prevH + 1, 2, prevH - h); }
      g.fillStyle = lo; for (let sy = baseY - h + 7 + (x * 7 >> 4) % 3; sy < baseY; sy += 9) if (((x >> 3) + sy) % 5 !== 0) wrapRect(g, x, sy, 2, 1); // strata
      prevH = h;
    }
  } else if (type === 'rocks' || type === 'caverocks') {
    g.fillRect(0, baseY, BW, H);
    let x = 0; while (x < BW) { const w = r.int(20, 50), h = r.int(type === 'rocks' ? 8 : 20, type === 'rocks' ? 24 : 70);
      g.fillStyle = col; wrapRect(g, x, baseY - h, w, h + 2); g.fillStyle = hi; wrapRect(g, x, baseY - h, 2, h); wrapRect(g, x, baseY - h, w, 1); g.fillStyle = lo; wrapRect(g, x + w - 3, baseY - h + 2, 3, h);
      x += w - r.int(2, 8); }
  } else if (type === 'stalactites') {
    for (let x = 0; x < BW; x += r.int(8, 22)) { const h = r.int(14, 60), w = r.int(4, 12); for (let j = 0; j < h; j++) { const ww = Math.max(1, Math.round(w * (1 - j / h))); wrapRect(g, x - (ww >> 1), j, ww, 1); } }
    for (let x = 0; x < BW; x += r.int(10, 30)) { const h = r.int(10, 40), w = r.int(6, 14); for (let j = 0; j < h; j++) { const ww = Math.max(1, Math.round(w * (1 - j / h))); wrapRect(g, x - (ww >> 1), H - j, ww, 1); } }
  } else if (type === 'ruinsky') {
    g.fillRect(0, baseY, BW, H);
    let x = 0; while (x < BW) { const w = r.int(20, 44), h = r.int(24, 80); g.fillStyle = col; wrapRect(g, x, baseY - h, w, H);
      for (let i = 0; i < w; i += 3) { g.fillStyle = col; wrapRect(g, x + i, baseY - h - r.int(0, 6), 3, 6); } // broken tops
      g.fillStyle = shade(col, -0.2); for (let wy = baseY - h + 6; wy < baseY; wy += 8) for (let wx = x + 3; wx < x + w - 3; wx += 6) if (r() < 0.6) wrapRect(g, wx, wy, 3, 4);
      g.fillStyle = mix(col, '#4a8a3a', 0.6); for (let k = 0; k < 4; k++) { const vx = x + r.int(0, w); wrapRect(g, vx, baseY - h, 2, r.int(8, h)); }
      wrapRect(g, x - 2, baseY - h - 2, r.int(8, w), 3);
      x += w + r.int(4, 20); }
  } else if (type === 'overpass') {
    g.fillRect(0, baseY + 20, BW, H); wrapRect(g, 0, baseY - 20, BW, 8);
    for (let x = 30; x < BW; x += 110) { wrapRect(g, x, baseY - 12, 10, 40); g.fillStyle = mix(col, '#4a8a3a', 0.6); wrapRect(g, x + 2, baseY - 12, 2, 30); g.fillStyle = col; }
    g.fillStyle = mix(col, '#4a8a3a', 0.6); for (let x = 0; x < BW; x += 7) wrapRect(g, x, baseY - 12, 1, r.int(2, 14));
  } else if (type === 'rails') {
    g.fillRect(0, baseY, BW, H); g.fillStyle = hi; wrapRect(g, 0, baseY + 4, BW, 1); wrapRect(g, 0, baseY + 10, BW, 1);
    g.fillStyle = col; for (let x = 0; x < BW; x += 140) { wrapRect(g, x, baseY - 40, 3, 40); wrapRect(g, x - 10, baseY - 40, 23, 2); }
  }
  return c;
}
export function buildBackground(name, H) {
  const B = BGS[name] || BGS.park; const seed = hashStr(name);
  const [sky, sg] = mkCanvas(4, H);
  // banded, dithered sky (8-bit style)
  const bands = 10;
  for (let y = 0; y < H; y++) {
    const t = y / H; const k = Math.floor(t * bands) / bands; const top = k < 0.5 ? mix(B.sky[0], B.sky[1], k * 2) : mix(B.sky[1], B.sky[2], (k - 0.5) * 2);
    const next = (k + 1 / bands) < 0.5 ? mix(B.sky[0], B.sky[1], (k + 1 / bands) * 2) : mix(B.sky[1], B.sky[2], Math.min(1, (k + 1 / bands - 0.5) * 2));
    const frac = (t * bands) % 1;
    for (let x = 0; x < 4; x++) { sg.fillStyle = (frac > 0.75 && ((x + y) & 1)) ? next : top; sg.fillRect(x, y, 1, 1); }
  }
  const scale = H / 200;
  const layers = B.layers.map((L, i) => ({ c: layerCanvas(L[0], L[1], Math.round(L[2] * scale), H, seed + i * 99), speed: L[3], sea: L[0] === 'sea' }));
  // clouds layer
  let clouds = null;
  if (B.clouds) {
    const [cc, cg] = mkCanvas(BW, H); const r = rng(seed + 5);
    for (let i = 0; i < 9; i++) { const x = r.int(0, BW), y = r.int(8, H * 0.45), w = r.int(24, 60);
      cg.fillStyle = B.clouds; for (let k = 0; k < 5; k++) { const bx = x + k * w / 5, bw = w / 3, bh = r.int(6, 12); wrapRect(cg, bx | 0, y - bh / 2 | 0, bw | 0, bh); }
      wrapRect(cg, x, y, w, 6); cg.fillStyle = shade(B.clouds, -0.08); wrapRect(cg, x + 2, y + 5, w - 4, 2); }
    clouds = cc;
  }
  let stars = null;
  if (B.stars) { const [sc, s2] = mkCanvas(BW, H); const r = rng(seed + 9); for (let i = 0; i < 90; i++) { s2.fillStyle = r() < 0.2 ? '#ffe8a0' : '#ffffff'; s2.fillRect(r.int(0, BW), r.int(0, H * 0.6), 1, 1); } stars = sc; }
  return { def: B, sky, layers, clouds, stars };
}
export function drawBackground(g, bg, camX, camY, W, H, t) {
  g.drawImage(bg.sky, 0, 0, 4, bg.sky.height, 0, 0, W, H);
  const B = bg.def;
  if (bg.stars) { const o = Math.floor(camX * 0.02) % BW; g.globalAlpha = 0.7 + Math.sin(t * 2) * 0.2; g.drawImage(bg.stars, -o, 0); g.drawImage(bg.stars, BW - o, 0); g.globalAlpha = 1; }
  if (B.sun) { g.fillStyle = B.sun; const sx = W * 0.72, sy = H * 0.2; g.globalAlpha = 0.35; g.fillRect(sx - 14, sy - 10, 28, 20); g.fillRect(sx - 10, sy - 14, 20, 28); g.globalAlpha = 1; g.fillRect(sx - 9, sy - 6, 18, 12); g.fillRect(sx - 6, sy - 9, 12, 18); }
  if (B.moon) { const sx = W * 0.78, sy = H * 0.18; g.fillStyle = '#fff6d8'; g.fillRect(sx - 6, sy - 4, 12, 8); g.fillRect(sx - 4, sy - 6, 8, 12); g.fillStyle = '#e8dcb8'; g.fillRect(sx - 2, sy - 1, 2, 2); g.fillRect(sx + 2, sy + 2, 2, 1); }
  if (bg.clouds) { const o = Math.floor(camX * 0.04 + t * 3) % BW; g.drawImage(bg.clouds, -o, 0); g.drawImage(bg.clouds, BW - o, 0); }
  const vy = Math.round(camY * 0.15);
  let tugDone = false; const tug = () => { if (tugDone || !B.tug) return; tugDone = true; const sc = H / 200, ty = Math.round(B.tug * sc) - 1, tx = Math.round(((t * 2.2 + 30) % (W + 80)) - 40), bob = Math.round(Math.sin(t * 1.4)); g.fillStyle = '#f4f0e8'; g.fillRect(tx, ty - 3 + bob, 12, 4); g.fillStyle = '#c8604a'; g.fillRect(tx, ty + bob, 12, 1); g.fillStyle = '#ffffff'; g.fillRect(tx + 3, ty - 6 + bob, 6, 3); g.fillStyle = '#5a7a9a'; g.fillRect(tx + 4, ty - 5 + bob, 4, 1); g.fillStyle = '#4a4a5a'; g.fillRect(tx + 9, ty - 8 + bob, 2, 3); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(tx - 6, ty + 1 + bob, 7, 1); };
  for (const L of bg.layers) {
    if (L.sea) tug();
    const o = ((Math.floor(camX * L.speed) % BW) + BW) % BW; const yy = -Math.round(vy * L.speed * 2) + (H - L.c.height);
    for (let x = -o; x < W; x += BW) g.drawImage(L.c, x, yy);
  }
}
