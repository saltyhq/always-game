import { OLD_LADY } from './names.js';
// Code-drawn chibi characters, NPCs and enemies. Every frame is built from parts, then outlined.
import { mkCanvas, outline, shade } from './util.js';

export const HEROES = {
  james: { name: 'James', skin: '#f2c29b', skinD: '#d99a74', hair: '#5e3a22', hairL: '#83552f', cap: '#6e5e50', capL: '#8e7e6c', capD: '#4a3e36', shirt: '#2f9c95', shirtD: '#22716d', shirtL: '#5cc9b8',
    pants: '#3d5a8c', pantsD: '#2b4068', shoe: '#d9463b', shoeL: '#ff8a6b', eye: '#2a1b2e', iris: '#3a8aff', blush: '#f08a8a', style: 'james' },
  sarah: { name: 'Sarah', skin: '#f6cfae', skinD: '#dda383', hair: '#8a5432', hairL: '#b0703f', shirt: '#e8b33a', shirtD: '#b8862a', shirtL: '#ffd76a',
    pants: '#3f7f4f', pantsD: '#2c5c3a', shoe: '#f4efe6', shoeL: '#ffffff', eye: '#2a1b2e', iris: '#2fb85a', blush: '#f58ea0', style: 'sarah' },
};
// pose: {legL,legR (y offsets/x), armL, armR, bob, eyes, mouth, lean}
function px(g, c, x, y, w = 1, h = 1) { g.fillStyle = c; g.fillRect(x, y, w, h); }

// ---------- Corvin "The Raven": the real river-steps busker (navy felt hat, white feather, dreadlocks, patchwork boho jacket, acoustic guitar) ----------
const RV = { hat: '#2e2670', hatL: '#4a3e96', hatD: '#1c1648', brim: '#3a3084', feather: '#fffaf0', featherD: '#cfc0ee', mus: '#d8a032', musD: '#a87a20', olive: '#7f8a3a', oliveD: '#5c6a2c', oliveL: '#a0aa52',
  blue: '#3a6ad0', blueL: '#7aa4f0', red: '#c8303a', redD: '#9a2030', lav: '#9a78c8', lavL: '#c0a4e8', cuff: '#f2c43a', cuffD: '#c8942a', pink: '#e878b8', pinkL: '#f8b0d8', silver: '#e4e8f4', silverD: '#9aa0bc', wood: '#d48a3e', woodL: '#f0aa60', woodD: '#8a5420', neck: '#a8702c', dread: '#6a4428', dreadL: '#8e5e36', dreadD: '#472c18', boot: '#4a3022', skin: '#e9bd98', skinD: '#c99a78', eye: '#1a1220', blush: '#e8827a' };
function ravenHat(g, hx, hy, cx) { // wide-brim navy felt hat with a beaded band and a white feather
  px(g, RV.hat, cx - 4, hy - 6, 9, 6); px(g, RV.hat, cx - 3, hy - 7, 7, 1); px(g, RV.hatL, cx - 3, hy - 6, 3, 1); px(g, RV.hatL, cx - 4, hy - 5, 1, 3);
  px(g, RV.hatD, cx - 4, hy - 2, 9, 1); const beads = ['#ffd75e', '#5ad0c8', '#ff8ab0']; for (let i = 0; i < 9; i += 2) px(g, beads[(i / 2) % 3], cx - 4 + i, hy - 2, 1, 1);
  px(g, RV.brim, cx - 9, hy - 1, 18, 2); px(g, RV.hatL, cx - 8, hy - 1, 10, 1); px(g, RV.hatD, cx - 9, hy + 1, 2, 1); px(g, RV.hatD, cx + 7, hy + 1, 2, 1); px(g, RV.hatD, cx - 7, hy + 1, 14, 1);
  px(g, RV.feather, cx + 4, hy - 4, 1, 2); px(g, RV.feather, cx + 5, hy - 6, 2, 4); px(g, RV.featherD, cx + 5, hy - 5, 1, 3); px(g, RV.feather, cx + 6, hy - 8, 1, 3); px(g, RV.featherD, cx + 7, hy - 5, 1, 2);
}
function ravenGuitar(g, cx, ty, play, strum) { // body in front, neck up-left (play) — used by the front sprite
  const bx = cx - 2; px(g, RV.woodD, bx, ty + 3, 10, 7); px(g, RV.woodD, bx + 1, ty + 2, 6, 1); px(g, RV.wood, bx + 1, ty + 3, 8, 6); px(g, RV.wood, bx + 2, ty + 2, 4, 1); px(g, RV.woodL, bx + 2, ty + 4, 2, 2); px(g, '#2a1408', bx + 4, ty + 5, 2, 2); px(g, RV.woodD, bx + 7, ty + 7, 2, 1);
  for (let i = 0; i < 8; i++) px(g, RV.neck, bx - i, ty + 3 - Math.round(i * 0.5), 1, 1 + (i % 2 ? 0 : 1)); px(g, RV.woodD, cx - 13, ty - 2, 3, 2); px(g, '#e8d8a0', cx - 13, ty - 3, 1, 1); px(g, '#e8d8a0', cx - 11, ty - 3, 1, 1);
}
export function drawRaven(def, pose) {
  const W = 26, H = 28; const [c, g] = mkCanvas(W, H); const cx = 13, bob = pose.bob || 0, hy = 8 + bob, ty = 17 + Math.round(bob * 0.5), play = !!pose.play, back = !!pose.back, st = pose.strum || 0;
  if (!back) {
    if (!play) { // guitar slung across his back: neck and headstock poke over the left shoulder, body peeks at the right hip
      for (let i = 0; i < 6; i++) px(g, RV.neck, cx - 8 - Math.floor(i / 2), ty + 1 - i, 1, 1); px(g, RV.woodD, cx - 12, ty - 7, 3, 2); px(g, '#e8d8a0', cx - 12, ty - 8, 1, 1); px(g, '#e8d8a0', cx - 10, ty - 8, 1, 1);
      px(g, RV.woodD, cx + 4, ty + 4, 6, 6); px(g, RV.wood, cx + 5, ty + 4, 4, 5); px(g, RV.woodL, cx + 5, ty + 5, 1, 2);
    }
    // legs: olive cargo pants + boots
    px(g, RV.olive, cx - 4, ty + 6, 4, 3); px(g, RV.oliveD, cx + 1, ty + 6, 4, 3); px(g, RV.oliveL, cx - 3, ty + 7, 2, 1); px(g, RV.boot, cx - 5, ty + 9, 5, 2); px(g, RV.boot, cx + 1, ty + 9, 5, 2);
    // jacket body: mustard knit with olive diamonds and a cargo-coat hem
    px(g, RV.mus, cx - 5, ty, 10, 6); for (let y = 0; y < 5; y++) for (let x = 0; x < 10; x++) if ((x + y) % 3 === 0) px(g, RV.musD, cx - 5 + x, ty + y, 1, 1); px(g, RV.olive, cx - 6, ty + 5, 12, 2); px(g, RV.oliveD, cx - 6, ty + 6, 12, 1); px(g, RV.oliveL, cx - 5, ty + 5, 2, 1); px(g, RV.oliveD, cx + 2, ty + 5, 3, 1);
    px(g, RV.pink, cx - 1, ty + 1, 4, 4); px(g, RV.pinkL, cx, ty + 1, 2, 1); px(g, RV.lav, cx, ty + 3, 3, 1); px(g, RV.silver, cx + 1, ty + 2, 1, 1);
    px(g, RV.silver, cx - 5, ty - 0, 2, 2); px(g, RV.silverD, cx - 5, ty + 1, 2, 1); px(g, RV.silver, cx + 3, ty, 2, 2); px(g, RV.silverD, cx + 3, ty + 1, 2, 1); px(g, RV.silver, cx - 2, ty + 5, 2, 1);
    // arms: left sleeve red + yellow cuff, right sleeve lavender, blue fringe shoulders
    const armL = pose.armL || 'down', armR = pose.armR || 'down';
    if (play) { px(g, RV.red, cx - 8, ty, 3, 3); px(g, RV.redD, cx - 9, ty + 1, 2, 2); px(g, RV.cuff, cx - 10, ty + 1, 2, 2); px(g, RV.skin, cx - 11, ty, 2, 2); }
    else if (armL === 'up') { px(g, RV.red, cx - 8, ty - 4, 3, 5); px(g, RV.cuff, cx - 8, ty - 5, 3, 1); px(g, RV.skin, cx - 8, ty - 7, 2, 2); }
    else { px(g, RV.red, cx - 8, ty + 1, 3, 4); px(g, RV.redD, cx - 8, ty + 4, 3, 1); px(g, RV.cuff, cx - 8, ty + 5, 3, 1); px(g, RV.skin, cx - 8, ty + 6, 2, 1); }
    if (play) { px(g, RV.lav, cx + 5, ty + 1, 3, 4); px(g, RV.cuff, cx + 5, ty + 5, 3, 1); px(g, RV.skin, cx + 3, ty + 5 + st, 3, 2); }
    else if (armR === 'up') { px(g, RV.lav, cx + 5, ty - 4, 3, 5); px(g, RV.cuff, cx + 5, ty - 5, 3, 1); px(g, RV.skin, cx + 6, ty - 7, 2, 2); }
    else if (armR === 'fwd' || armR === 'punch') { px(g, RV.lav, cx + 5, ty + 1, 4, 3); px(g, RV.cuff, cx + 9, ty + 1, 1, 3); px(g, RV.skin, cx + 10, ty + 1, 2, 2); }
    else { px(g, RV.lav, cx + 5, ty + 1, 3, 4); px(g, RV.lavL, cx + 5, ty + 1, 1, 3); px(g, RV.cuff, cx + 5, ty + 5, 3, 1); px(g, RV.skin, cx + 6, ty + 6, 2, 1); }
    px(g, RV.blue, cx - 8, ty - 1, 4, 2); px(g, RV.blueL, cx - 7, ty - 1, 1, 1); px(g, RV.blue, cx - 8, ty + 1, 1, 3); px(g, RV.blue, cx + 4, ty - 1, 4, 2); px(g, RV.blueL, cx + 5, ty - 1, 1, 1); px(g, RV.blue, cx + 7, ty + 1, 1, 3);
    // strap with a woven pattern from the right shoulder to the left hip
    for (let i = 0; i < 7; i++) px(g, i % 2 ? '#e8a040' : '#2a6a9a', cx + 3 - i, ty + i, 1, 1);
    if (play) ravenGuitar(g, cx, ty, true, st);
    // head
    const hx = cx - 6; px(g, RV.skin, hx + 1, hy, 10, 9); px(g, RV.skin, hx, hy + 1, 12, 7); px(g, RV.skinD, hx + 1, hy + 8, 10, 1);
    // dreadlocks framing the face and over the shoulders
    for (let i = 0; i < 12; i++) { const L = 9 + (i % 3) * 2; px(g, i % 2 ? RV.dreadL : RV.dread, hx - 2 + (i % 2), hy + 1 + i, 2, 1); px(g, i % 2 ? RV.dread : RV.dreadL, hx + 11 + (i % 2) * 0, hy + 1 + i, 2, 1); }
    px(g, RV.dreadD, hx - 2, hy + 12, 2, 1); px(g, RV.dreadD, hx + 11, hy + 12, 2, 1); px(g, RV.dread, hx - 1, hy + 13, 1, 2); px(g, RV.dreadD, hx + 12, hy + 13, 1, 2);
    px(g, RV.dread, hx + 1, hy, 10, 1); px(g, RV.dreadD, hx + 1, hy + 1, 3, 1); px(g, RV.dreadD, hx + 8, hy + 1, 3, 1);
    ravenHat(g, hx, hy, cx);
    const ex = hx + 3 + (pose.look || 0), ey = hy + 3, eyes = pose.eyes || 'open';
    if (eyes === 'open') { px(g, RV.eye, ex, ey, 2, 3); px(g, RV.eye, ex + 5, ey, 2, 3); px(g, '#ffffff', ex, ey, 1, 1); px(g, '#ffffff', ex + 5, ey, 1, 1); }
    else if (eyes === 'blink') { px(g, RV.eye, ex, ey + 2, 2, 1); px(g, RV.eye, ex + 5, ey + 2, 2, 1); }
    else if (eyes === 'happy') { px(g, RV.eye, ex, ey + 1, 1, 1); px(g, RV.eye, ex + 1, ey, 1, 1); px(g, RV.eye, ex + 5, ey + 1, 1, 1); px(g, RV.eye, ex + 6, ey, 1, 1); }
    else if (eyes === 'hurt') { px(g, RV.eye, ex, ey, 1, 1); px(g, RV.eye, ex + 1, ey + 1, 1, 1); px(g, RV.eye, ex, ey + 2, 1, 1); px(g, RV.eye, ex + 6, ey, 1, 1); px(g, RV.eye, ex + 5, ey + 1, 1, 1); px(g, RV.eye, ex + 6, ey + 2, 1, 1); }
    else { px(g, RV.eye, ex, ey + 1, 2, 2); px(g, RV.eye, ex + 5, ey + 1, 2, 2); }
    px(g, RV.blush, ex - 1, ey + 3, 2, 1); px(g, RV.blush, ex + 6, ey + 3, 2, 1);
    const m = pose.mouth || 'smile';
    if (m === 'smile') { px(g, RV.eye, ex + 2, ey + 4, 3, 1); px(g, RV.eye, ex + 1, ey + 3, 1, 1); px(g, RV.eye, ex + 5, ey + 3, 1, 1); } else if (m === 'open') px(g, '#8a2c3a', ex + 2, ey + 3, 3, 2); else if (m === 'o') px(g, '#8a2c3a', ex + 3, ey + 3, 1, 2); else if (m === 'flat') px(g, RV.eye, ex + 2, ey + 4, 3, 1); else if (m === 'grin') { px(g, '#ffffff', ex + 1, ey + 3, 5, 1); px(g, RV.eye, ex + 1, ey + 4, 5, 1); }
    return outline(c);
  }
  // ---- back view: how he stands at the river looking out over the water, strumming (matches the real photo)
  px(g, RV.olive, cx - 4, ty + 6, 4, 3); px(g, RV.oliveD, cx, ty + 6, 4, 3); px(g, RV.boot, cx - 5, ty + 9, 5, 2); px(g, RV.boot, cx, ty + 9, 5, 2);
  px(g, RV.mus, cx - 5, ty, 10, 6); for (let y = 0; y < 5; y++) for (let x = 0; x < 10; x++) if ((x + y) % 3 === 0) px(g, RV.musD, cx - 5 + x, ty + y, 1, 1);
  px(g, RV.olive, cx - 6, ty + 5, 12, 2); px(g, RV.oliveD, cx - 6, ty + 6, 12, 1); px(g, RV.oliveL, cx - 5, ty + 5, 3, 1);
  px(g, RV.pink, cx - 3, ty + 2, 6, 4); px(g, RV.pinkL, cx - 2, ty + 2, 3, 1); px(g, RV.lav, cx - 2, ty + 4, 4, 1); px(g, '#6a98e0', cx - 1, ty + 3, 2, 1); px(g, RV.silver, cx - 1, ty + 4, 2, 2); px(g, RV.silverD, cx, ty + 5, 1, 1);
  px(g, RV.silver, cx - 5, ty, 2, 2); px(g, RV.silver, cx + 3, ty, 2, 2); px(g, RV.silverD, cx - 5, ty + 1, 2, 1); px(g, RV.silverD, cx + 3, ty + 1, 2, 1); px(g, RV.silver, cx + 1, ty + 6, 2, 1);
  // arms: left arm reaches out to the neck, right arm strums
  px(g, RV.red, cx - 10, ty + 1, 5, 3); px(g, RV.redD, cx - 10, ty + 3, 5, 1); px(g, RV.cuff, cx - 11, ty + 1, 1, 3); px(g, RV.skin, cx - 13, ty + 1, 2, 2);
  px(g, RV.lav, cx + 5, ty + 1, 3, 4); px(g, RV.lavL, cx + 5, ty + 1, 1, 3); px(g, RV.cuff, cx + 5, ty + 5, 3, 1); px(g, RV.skin, cx + 5 - st, ty + 6 + (st ? 1 : 0), 2, 1);
  px(g, RV.blue, cx - 7, ty - 1, 3, 2); px(g, RV.blue, cx - 7, ty + 1, 1, 3); px(g, RV.blue, cx + 4, ty - 1, 4, 2); px(g, RV.blue, cx + 7, ty + 1, 1, 3); px(g, RV.blueL, cx + 5, ty - 1, 1, 1);
  for (let i = 0; i < 6; i++) px(g, i % 2 ? '#e8a040' : '#2a6a9a', cx - 4 + i, ty + 1 + i, 1, 1);
  // guitar: neck out to the left, body at the right hip
  for (let i = 0; i < 12; i++) px(g, RV.neck, cx - 14 + i, ty + 1 - (i > 8 ? 0 : 0), 1, 1); px(g, RV.woodD, cx - 15, ty - 1, 3, 2); px(g, '#e8d8a0', cx - 15, ty - 2, 1, 1); px(g, '#e8d8a0', cx - 13, ty - 2, 1, 1);
  px(g, RV.woodD, cx + 4, ty + 3, 7, 7); px(g, RV.wood, cx + 5, ty + 4, 5, 5); px(g, RV.woodL, cx + 5, ty + 4, 1, 3); px(g, RV.woodD, cx + 6, ty + 9, 3, 1);
  // head from behind: hair cascade of dreadlocks down the back
  const hx = cx - 6; px(g, RV.dread, hx + 1, hy, 10, 9); px(g, RV.dread, hx, hy + 1, 12, 7);
  for (let i = 0; i < 7; i++) { const len = 9 + ((i * 5) % 3) - (i === 0 || i === 6 ? 2 : 0); for (let j = 0; j < len; j++) px(g, (i + j) % 3 === 0 ? RV.dreadD : (i % 2 ? RV.dread : RV.dreadL), cx - 3 + i, hy + 2 + j, 1, 1); }
  ravenHat(g, hx, hy, cx);
  px(g, RV.skin, cx - 7, hy + 4, 1, 3); px(g, RV.skin, cx + 6, hy + 4, 1, 3); // ears peeking
  return outline(c);
}


// ---------- Chrome: bald metal violinist with a shiny chrome electric violin (generic, not a real person) ----------
const CR = { skin: '#e2b08a', skinD: '#c08c68', shine: '#fff6e0', goatee: '#3a2a22',
  shirt: '#1c1c24', shirtD: '#121218', shirtL: '#2a2a34', pants: '#2a2a38', pantsD: '#1c1c28',
  shoe: '#1a1220', shoeL: '#c8c8d0', eye: '#1a1220', blush: '#d08070',
  chrome: '#d8dce4', chromeL: '#f4f6fa', chromeD: '#8a909a', board: '#1a1220', led: '#ff4a4a' };
function chromeViolin(g, cx, ty, st) {
  // silver electric violin under the chin, neck up-right, a slim black bow
  px(g, CR.chromeD, cx + 3, ty + 1, 7, 5); px(g, CR.chrome, cx + 4, ty + 1, 5, 4); px(g, CR.chromeL, cx + 4, ty + 2, 2, 2);
  px(g, CR.board, cx + 5, ty + 2, 3, 1); px(g, CR.led, cx + 8, ty + 2, 1, 1);
  for (let i = 0; i < 7; i++) px(g, i < 2 ? CR.chromeD : CR.board, cx + 9 + Math.floor(i / 2), ty + 1 - i, 1, 2);
  px(g, CR.chrome, cx + 12, ty - 7, 3, 3); px(g, CR.chromeL, cx + 13, ty - 7, 1, 1);
  // bow
  px(g, '#e8e0d0', cx - 2 + st, ty - 1, 14, 1); px(g, '#3a2a22', cx - 3 + st, ty - 1, 2, 2);
}
export function drawChrome(def, pose) {
  const W = 24, H = 24; const [c, g] = mkCanvas(W, H);
  const cx = 11, bob = pose.bob || 0, hy = 3 + bob, ty = 13 + Math.round(bob * 0.5), play = !!pose.play, st = pose.strum || 0;
  // legs
  px(g, CR.pants, cx - 3, ty + 5, 2, 4); px(g, CR.pantsD, cx + 1, ty + 5, 2, 4);
  px(g, CR.shoe, cx - 4, ty + 8, 3, 2); px(g, CR.shoe, cx + 1, ty + 8, 3, 2); px(g, CR.shoeL, cx - 4, ty + 8, 1, 1); px(g, CR.shoeL, cx + 3, ty + 8, 1, 1);
  // black tee
  px(g, CR.shirt, cx - 4, ty, 8, 5); px(g, CR.shirtD, cx - 4, ty + 4, 8, 1); px(g, CR.shirtL, cx - 1, ty + 1, 2, 2);
  // a thin silver chain
  px(g, CR.chrome, cx - 1, ty + 1, 1, 1); px(g, CR.chrome, cx + 1, ty + 1, 1, 1); px(g, CR.chromeL, cx, ty + 2, 1, 1);
  // arms
  const armL = pose.armL || 'down', armR = pose.armR || 'down';
  if (play) { px(g, CR.shirtD, cx - 6, ty, 2, 3); px(g, CR.skin, cx - 7, ty + 2, 2, 2); px(g, CR.shirt, cx + 4, ty + 1, 2, 3); px(g, CR.skin, cx + 5, ty + 3 + st, 2, 2); }
  else if (armL === 'up' || armR === 'up') { px(g, CR.shirt, cx - 6, ty - 4, 2, 4); px(g, CR.skin, cx - 6, ty - 6, 2, 2); px(g, CR.shirt, cx + 4, ty - 4, 2, 4); px(g, CR.skin, cx + 4, ty - 6, 2, 2); }
  else { px(g, CR.shirtD, cx - 6, ty + 1, 2, 3); px(g, CR.skin, cx - 6, ty + 4, 2, 1); px(g, CR.shirtD, cx + 4, ty + 1, 2, 3); px(g, CR.skin, cx + 4, ty + 4, 2, 1); }
  if (play) chromeViolin(g, cx, ty, st);
  // bald head with a shine highlight
  const hx = cx - 6;
  px(g, CR.skin, hx + 1, hy, 10, 10); px(g, CR.skin, hx, hy + 1, 12, 8); px(g, CR.skinD, hx + 1, hy + 9, 10, 1);
  px(g, CR.shine, hx + 3, hy + 1, 3, 1); px(g, CR.shine, hx + 2, hy + 2, 1, 2); // scalp shine
  // short goatee (reads at this scale, still generic)
  px(g, CR.goatee, hx + 5, hy + 9, 3, 2); px(g, CR.goatee, hx + 6, hy + 10, 1, 1);
  // thin shades
  const ex = hx + 3 + (pose.look || 0), ey = hy + 4;
  px(g, '#1a1220', ex - 1, ey, 4, 3); px(g, '#1a1220', ex + 4, ey, 4, 3); px(g, '#1a1220', ex + 3, ey + 1, 1, 1);
  px(g, '#3a3a44', ex, ey + 1, 2, 1); px(g, '#3a3a44', ex + 5, ey + 1, 2, 1);
  px(g, CR.blush, ex - 1, ey + 3, 2, 1); px(g, CR.blush, ex + 6, ey + 3, 2, 1);
  const m = pose.mouth || 'smile';
  if (m === 'smile') px(g, CR.eye, ex + 2, ey + 4, 3, 1);
  else if (m === 'open') px(g, '#8a2c3a', ex + 2, ey + 3, 3, 2);
  else if (m === 'o') px(g, '#8a2c3a', ex + 3, ey + 3, 1, 2);
  else if (m === 'flat') px(g, CR.eye, ex + 2, ey + 4, 3, 1);
  else if (m === 'grin') { px(g, '#ffffff', ex + 1, ey + 3, 5, 1); px(g, CR.eye, ex + 1, ey + 4, 5, 1); }
  return outline(c);
}


// ---------- Gray hair (Jim t151u/t152u) ----------
// Gray level 0..10 rises across the story (see grayAt in campaign.js): ch1 none, a slow creep through the early chapters,
// big steps at the years-later skips, gentle salt-and-pepper at the cottage. Strands are hand-placed per level and only ever
// land on pixels that are already hair, so they follow the cap, the ponytail swing and every pose. James shows it at the
// sideburns, the hair below his cap and (from the Fall on) a little salt in his stubble; Sarah as a few silver strands
// that gather into a soft streak in the lock framing her face.
export const GRAY_MAX = 10;
const GRAY_TONES = { james: ['#87796e', '#aea79f', '#d5d0c9'], sarah: ['#a6988d', '#cec7bf', '#e9e4dd'] };
// [level, dx, dy, tone] relative to the head's top-left (hx, hy)
const J_SIDE = [[1, 12, 4, 0], [2, -1, 5, 0], [2, 11, 4, 0], [3, 12, 3, 1], [3, 0, 5, 0], [4, -1, 4, 1], [4, 11, 3, 0], [5, 12, 4, 1], [5, 0, 4, 0], [5, 2, 2, 0],
  [6, -1, 5, 1], [6, 12, 2, 0], [6, 0, 3, 0], [7, 11, 4, 1], [7, -1, 3, 1], [7, 1, 2, 0], [8, 12, 3, 2], [8, 0, 5, 1], [8, -1, 2, 0], [8, 11, 2, 0],
  [9, -1, 5, 2], [9, 12, 4, 2], [9, 3, 2, 1], [9, 0, 2, 0], [10, -1, 4, 2], [10, 11, 3, 1], [10, 0, 4, 1], [10, 12, 2, 1]];
const J_TOP = [[2, 11, 1, 0], [4, 0, 1, 0], [5, 10, 0, 0], [6, 11, 0, 1], [6, 1, 0, 0], [7, 9, -1, 0], [8, 10, 0, 1], [8, 0, 0, 0], [8, 6, -1, 0], [9, 11, 1, 1], [9, 7, -1, 0], [10, 10, -1, 0], [10, 5, -1, 1], [10, 1, 1, 1]];
const S_HEAD = [[1, 12, 6, 0], [2, 12, 7, 0], [3, 12, 5, 0], [3, 12, 6, 1], [4, 6, -1, 0], [5, 12, 8, 0], [5, 11, 9, 0], [6, 12, 5, 1], [6, 12, 7, 1], [6, 5, -1, 0],
  [7, 12, 4, 0], [7, -1, 4, 0], [8, 12, 6, 2], [8, 7, -1, 0], [8, 6, -1, 1], [9, -1, 3, 0], [9, -1, 5, 0], [9, 12, 8, 1], [9, 12, 3, 0],
  [10, 12, 5, 2], [10, 12, 7, 2], [10, 11, 9, 1], [10, 4, -1, 0], [10, 5, -1, 2], [10, 6, -1, 2], [10, -1, 4, 1]];
const S_TAIL = [[5, -2, 8, 0], [7, -2, 7, 0], [7, -2, 9, 0], [9, -2, 8, 1], [10, -3, 9, 0], [10, -1, 11, 0]]; // relative to (hx + sway, hy + lift)
// stubble: a faint shadow on the jaw from the Fall (L4) on, salted as the years go
const STUB_SALT = [[7, 3, 9], [9, 8, 9], [10, 6, 9]];
const rgbOf = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function strands(g, def, list, L, ox, oy) {
  if (!L) return; const tones = GRAY_TONES[def.style]; if (!tones) return;
  const ok = [def.hair, def.hairL, ...tones].map(rgbOf), W = g.canvas.width, H = g.canvas.height, img = g.getImageData(0, 0, W, H).data; // one read per pass
  for (const [lv, dx, dy, t] of list) { if (lv > L) continue; const X = ox + dx, Y = oy + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
    const o = (Y * W + X) * 4; if (!img[o + 3] || !ok.some(c => c[0] === img[o] && c[1] === img[o + 1] && c[2] === img[o + 2])) continue; px(g, tones[t], X, Y); }
}
function stubble(g, def, L, hx, hy, mouth) {
  if (L < 4) return; const st = shade(def.skinD, -0.1 - (L >= 8 ? 0.03 : 0));
  px(g, st, hx + 2, hy + 9, 8, 1); px(g, st, hx + 1, hy + 8, 1, 1); px(g, st, hx + 10, hy + 8, 1, 1);
  if (mouth !== 'grin' && mouth !== 'open') { px(g, st, hx + 4, hy + 9, 1, 1); }
  for (const [lv, dx, dy] of STUB_SALT) if (lv <= L) px(g, '#c4b0a2', hx + dx, hy + dy, 1, 1);
}
export function drawChibi(def, pose) {
  if (def.raven) return drawRaven(def, pose);
  if (def.chrome) return drawChrome(def, pose);
  const W = 18, H = 22; const [c, g] = mkCanvas(W, H);
  const cx = 9, bob = pose.bob || 0, gray = Math.max(0, Math.min(GRAY_MAX, pose.gray || 0));
  const hy = 2 + bob; // head top
  // ponytail / back hair
  if (def.style === 'sarah') { // long flowing brown hair down her back; it swings when she runs and lifts when she jumps
    const sw = pose.tail || 0, fx = sw > 0 ? -1 : sw < 0 ? -1 : 0, fy = sw < 0 ? sw : 0;
    px(g, def.hair, cx - 8 + fx, hy + 2 + fy, 5, 9); px(g, def.hair, cx - 9 + fx * 2, hy + 6 + fy, 3, 6); px(g, def.hair, cx - 7 + fx, hy + 11 + fy, 3, 2 + (sw > 0 ? 0 : 1));
    px(g, def.hairL, cx - 7 + fx, hy + 4 + fy, 1, 6); px(g, def.hair, cx + 4, hy + 3, 3, 8); px(g, def.hairL, cx + 5, hy + 4, 1, 5);
    strands(g, def, S_TAIL, gray, cx - 6 + fx, hy + fy);
  }
  if (def.style === 'npc' && def.longHair) px(g, def.hair, cx - 6, hy + 4, 12, 6);
  // legs
  const ly = 17;
  const lL = pose.legL || [0, 0], lR = pose.legR || [0, 0];
  px(g, def.pants, cx - 3 + lL[0], ly + lL[1], 2, 3 - Math.max(0, lL[1])); px(g, def.shoe, cx - 4 + lL[0], ly + 3 + Math.min(0, lL[1]) - 1 + 1, 3, 1);
  px(g, def.pantsD, cx + 1 + lR[0], ly + lR[1], 2, 3 - Math.max(0, lR[1])); px(g, def.shoe, cx + 1 + lR[0], ly + 3 + Math.min(0, lR[1]) - 1 + 1, 3, 1);
  px(g, def.shoeL, cx - 4 + lL[0], ly + 3 + Math.min(0, lL[1]), 1, 1);
  // torso
  const ty = 12 + Math.round(bob * 0.5);
  if (def.style === 'sarah') { // jacket + striped tee + skirt
    px(g, def.shirt, cx - 4, ty, 8, 5); px(g, '#f4efe6', cx - 1, ty, 2, 4); px(g, '#3a5fa0', cx - 1, ty + 1, 2, 1); px(g, '#3a5fa0', cx - 1, ty + 3, 2, 1);
    px(g, def.shirtD, cx - 4, ty + 4, 8, 1); px(g, def.pants, cx - 5, ty + 5, 10, 1); px(g, def.pantsD, cx - 5, ty + 5, 1, 1); px(g, def.pantsD, cx + 4, ty + 5, 1, 1); // the skirt flares a pixel at the hips: a slightly rounder silhouette
  } else if (def.style === 'james') { // hoodie with pocket and strings
    px(g, def.shirt, cx - 4, ty, 8, 5); px(g, def.shirtL, cx - 4, ty, 8, 1); px(g, def.shirtD, cx - 2, ty + 3, 4, 1); px(g, '#f4efe6', cx - 1, ty + 1, 1, 2); px(g, '#f4efe6', cx + 1, ty + 1, 1, 1);
  } else {
    px(g, def.shirt, cx - 4, ty, 8, 5); px(g, def.shirtD, cx - 4, ty + 4, 8, 1); if (def.badge) px(g, '#ffd75e', cx + 1, ty + 1, 2, 2);
    if (def.apron) { px(g, '#f4efe6', cx - 3, ty + 1, 6, 4); }
  }
  // arms
  const arm = (side, a) => {
    const ax = side < 0 ? cx - 6 : cx + 4;
    if (a === 'up') { px(g, def.shirt, ax, ty - 4, 2, 4); px(g, def.skin, ax, ty - 6, 2, 2); }
    else if (a === 'fwd') { px(g, def.shirt, side < 0 ? ax - 1 : ax, ty + 1, 3, 2); px(g, def.skin, side < 0 ? ax - 3 : ax + 3, ty + 1, 2, 2); }
    else if (a === 'punch') { px(g, def.shirt, ax, ty + 1, 4, 2); px(g, def.skin, ax + 4, ty, 3, 3); }
    else if (a === 'back') { px(g, def.shirtD, ax, ty, 2, 3); px(g, def.skin, ax - side, ty + 3, 2, 2); }
    else { px(g, def.shirtD, ax, ty + 1, 2, 3); px(g, def.skin, ax, ty + 4, 2, 1); }
  };
  arm(-1, pose.armL || 'down'); arm(1, pose.armR || 'down');
  // head
  const hx = cx - 6;
  px(g, def.skin, hx + 1, hy, 10, 10); px(g, def.skin, hx, hy + 1, 12, 8); px(g, def.skinD, hx + 1, hy + 9, 10, 1);
  // hair
  if (def.style === 'james') {
    // brown hair peeking out under a newsboy flat cap
    px(g, def.hair, hx - 1, hy + 1, 2, 5); px(g, def.hair, hx + 11, hy + 1, 2, 4); px(g, def.hair, hx + 1, hy + 2, 3, 1); px(g, def.hairL, hx - 1, hy + 2, 1, 2);
    if (def.nocap) { px(g, def.hair, hx, hy - 1, 12, 3); px(g, def.hair, hx - 1, hy, 14, 2); px(g, def.hairL, hx + 2, hy - 1, 6, 1); px(g, def.hair, hx + 3, hy - 2, 3, 1); px(g, def.hair, hx + 8, hy - 2, 2, 1); } strands(g, def, J_SIDE, gray, hx, hy); if (def.nocap) strands(g, def, J_TOP, gray, hx, hy); else {
    const cap = def.cap || '#6e5e50', capL = def.capL || '#8e7e6c', capD = def.capD || '#4a3e36';
    if (def.trucker) { // baseball / trucker cap: tall foam front, mesh back, long flat bill, top button
      const fr2 = def.capF || capL; px(g, cap, hx, hy - 3, 12, 5); px(g, cap, hx - 1, hy - 1, 13, 3); px(g, fr2, hx + 5, hy - 4, 7, 5); px(g, capD, hx - 1, hy + 1, 13, 1);
      for (let k = 0; k < 5; k += 2) px(g, capD, hx + k, hy - 2, 1, 1); px(g, capD, hx + 8, hy + 2, 8, 1); px(g, cap, hx + 9, hy + 1, 7, 1); px(g, capL, hx + 5, hy - 5, 2, 1);
    } else {
    px(g, cap, hx, hy - 2, 12, 4); px(g, cap, hx - 1, hy - 1, 14, 3); px(g, capL, hx + 1, hy - 2, 8, 1); px(g, capD, hx - 1, hy + 1, 14, 1);
    px(g, capD, hx + 8, hy + 2, 6, 1); px(g, cap, hx + 9, hy + 1, 5, 1); px(g, capD, hx + 5, hy - 2, 1, 3); px(g, capL, hx + 5, hy - 3, 2, 1); if (def.plaid) { for (let k = 1; k < 12; k += 3) px(g, def.plaid, hx + k, hy - 2, 1, 4); px(g, def.plaid, hx - 1, hy, 14, 1); } } }
  } else if (def.style === 'sarah') {
    px(g, def.hair, hx, hy - 1, 12, 3); px(g, def.hair, hx - 1, hy, 3, 7); px(g, def.hair, hx + 10, hy, 3, 5); px(g, def.hair, hx + 2, hy + 2, 4, 1);
    px(g, def.hairL, hx + 3, hy - 1, 5, 1); px(g, '#ffd75e', hx + 9, hy + 1, 2, 1); // clip
    strands(g, def, S_HEAD, gray, hx, hy);
    if (def.capOn) { const cap = '#6e5e50', capL = '#8e7e6c', capD = '#4a3e36'; px(g, cap, hx, hy - 3, 12, 4); px(g, cap, hx - 1, hy - 2, 14, 3); px(g, capL, hx + 1, hy - 3, 8, 1); px(g, capD, hx - 1, hy, 14, 1); px(g, capD, hx + 8, hy + 1, 6, 1); px(g, cap, hx + 9, hy, 5, 1); px(g, capD, hx + 5, hy - 3, 1, 3); }
  } else {
    if (def.hat) { px(g, def.hat, hx - 1, hy, 14, 2); px(g, def.hat, hx + 1, hy - 3, 10, 3); if (def.badge) px(g, '#ffd75e', hx + 5, hy - 2, 2, 2); }
    else if (def.bald) { px(g, def.hair, hx - 1, hy + 2, 2, 4); px(g, def.hair, hx + 11, hy + 2, 2, 4); }
    else { px(g, def.hair, hx, hy - 1, 12, 3); px(g, def.hair, hx - 1, hy, 2, def.longHair ? 9 : 5); px(g, def.hair, hx + 11, hy, 2, def.longHair ? 9 : 5); }
    if (def.beard) px(g, def.hair, hx + 2, hy + 8, 8, 2);
  }
  // face
  const ex = hx + 3 + (pose.look || 0), ey = hy + 4;
  const eyes = pose.eyes || 'open';
  if (eyes === 'open') { px(g, def.eye, ex, ey, 2, 3); px(g, def.eye, ex + 5, ey, 2, 3); if (def.iris) { px(g, def.iris, ex, ey + 1, 2, 2); px(g, def.iris, ex + 5, ey + 1, 2, 2); px(g, def.eye, ex + 1, ey + 2, 1, 1); px(g, def.eye, ex + 6, ey + 2, 1, 1); } px(g, '#ffffff', ex, ey, 1, 1); px(g, '#ffffff', ex + 5, ey, 1, 1); }
  else if (eyes === 'blink') { px(g, def.eye, ex, ey + 2, 2, 1); px(g, def.eye, ex + 5, ey + 2, 2, 1); }
  else if (eyes === 'happy') { px(g, def.eye, ex, ey + 1, 1, 1); px(g, def.eye, ex + 1, ey, 1, 1); px(g, def.eye, ex + 5, ey + 1, 1, 1); px(g, def.eye, ex + 6, ey, 1, 1); }
  else if (eyes === 'hurt') { px(g, def.eye, ex, ey, 1, 1); px(g, def.eye, ex + 1, ey + 1, 1, 1); px(g, def.eye, ex, ey + 2, 1, 1); px(g, def.eye, ex + 6, ey, 1, 1); px(g, def.eye, ex + 5, ey + 1, 1, 1); px(g, def.eye, ex + 6, ey + 2, 1, 1); }
  else if (eyes === 'sleepy') { px(g, def.eye, ex, ey + 1, 2, 1); px(g, def.eye, ex + 5, ey + 1, 2, 1); px(g, '#e85b5b', ex, ey + 2, 2, 1); px(g, '#e85b5b', ex + 5, ey + 2, 2, 1); }
  else if (eyes === 'determined') { px(g, def.eye, ex, ey + 1, 2, 2); px(g, def.eye, ex + 5, ey + 1, 2, 2); if (def.iris) { px(g, def.iris, ex, ey + 2, 2, 1); px(g, def.iris, ex + 5, ey + 2, 2, 1); } px(g, def.eye, ex - 1, ey - 1, 2, 1); px(g, def.eye, ex + 6, ey - 1, 2, 1); }
  if (def.glasses) { px(g, '#2a1b2e', ex - 1, ey - 1, 4, 1); px(g, '#2a1b2e', ex + 4, ey - 1, 4, 1); }
  px(g, def.blush, ex - 1, ey + 3, 2, 1); px(g, def.blush, ex + 6, ey + 3, 2, 1);
  const m = pose.mouth || 'smile';
  if (m === 'smile') { px(g, def.eye, ex + 2, ey + 4, 3, 1); }
  else if (m === 'open') { px(g, '#8a2c3a', ex + 2, ey + 3, 3, 2); }
  else if (m === 'o') { px(g, '#8a2c3a', ex + 3, ey + 3, 1, 2); }
  else if (m === 'flat') { px(g, def.eye, ex + 2, ey + 4, 3, 1); }
  else if (m === 'grin') { px(g, '#ffffff', ex + 1, ey + 3, 5, 1); px(g, def.eye, ex + 1, ey + 4, 5, 1); }
  if (def.style === 'james') stubble(g, def, gray, hx, hy, m);
  return outline(c);
}

// animation set for a hero -> {name: [canvas frames]}
const POSES = {
  idle: [{ bob: 0, tail: 0 }, { bob: 0, tail: 0 }, { bob: 1, tail: 1 }, { bob: 1, tail: 1, eyes: 'blink' }],
  run: [{ legL: [-1, 0], legR: [1, -1], armL: 'back', armR: 'fwd', bob: 1, tail: 0 }, { legL: [0, -1], legR: [0, 0], bob: 0, tail: 1 },
        { legL: [1, -1], legR: [-1, 0], armL: 'fwd', armR: 'back', bob: 1, tail: 0 }, { legL: [0, 0], legR: [0, -1], bob: 0, tail: 1 }],
  jump: [{ legL: [-1, -1], legR: [1, 0], armL: 'up', armR: 'up', mouth: 'open', tail: -1 }],
  fall: [{ legL: [0, -1], legR: [0, -1], armL: 'up', armR: 'fwd', mouth: 'o', tail: -2 }],
  punch: [{ armR: 'punch', armL: 'back', eyes: 'determined', mouth: 'grin', legL: [-1, 0], legR: [1, 0] }],
  lift: [{ armL: 'up', armR: 'up', eyes: 'determined', mouth: 'flat', bob: 1 }],
  hurt: [{ eyes: 'hurt', mouth: 'o', armL: 'up', armR: 'up', bob: -1 }],
  climb: [{ armL: 'up', armR: 'down', legL: [0, -1], legR: [0, 0], look: 0 }, { armL: 'down', armR: 'up', legL: [0, 0], legR: [0, -1] }],
  cheer: [{ armL: 'up', armR: 'up', eyes: 'happy', mouth: 'open', bob: -1 }, { armL: 'up', armR: 'up', eyes: 'happy', mouth: 'grin', bob: 0 }],
  push: [{ armR: 'fwd', armL: 'fwd', eyes: 'determined', legL: [-1, 0], legR: [1, -1], bob: 1 }, { armR: 'fwd', armL: 'fwd', eyes: 'determined', legL: [1, -1], legR: [-1, 0], bob: 1 }],
  sit: [{ legL: [1, -2], legR: [1, -2], bob: 2, eyes: 'happy' }],
  sad: [{ eyes: 'blink', mouth: 'flat', bob: 1 }],
  chill: [{ eyes: 'sleepy', mouth: 'smile', bob: 1, armR: 'fwd' }, { eyes: 'sleepy', mouth: 'smile', bob: 1, armR: 'fwd' }],
  talk: [{ mouth: 'open' }, { mouth: 'smile' }],
  wave: [{ armR: 'up', eyes: 'happy', mouth: 'open' }, { armR: 'fwd', eyes: 'happy', mouth: 'open' }],
};
export const ANIM_NAMES = Object.keys(POSES);
export function buildHero(def, gray = 0) {
  const set = {};
  for (const k in POSES) {
    set[k] = POSES[k].map(p => { const r = drawChibi(def, { ...p, gray }); return [r, flipCanvas(r)]; });
  }
  return set;
}
// James / Sarah sprite sets per gray level, built on first use. variant: '' | 'nocap' (James bare-headed) | 'cap' (Sarah in his cap)
const GRAY_SETS = new Map();
export function heroGray(who, L = 0, variant = '') {
  L = Math.max(0, Math.min(GRAY_MAX, L | 0)); const k = who + ':' + L + ':' + variant; let S = GRAY_SETS.get(k);
  if (!S) { const d = { ...HEROES[who] }; if (variant === 'nocap') d.nocap = true; if (variant === 'cap') d.capOn = true; S = buildHero(d, L); GRAY_SETS.set(k, S); }
  return S;
}
export function flipCanvas(src) { const [c, g] = mkCanvas(src.width, src.height); g.translate(src.width, 0); g.scale(-1, 1); g.drawImage(src, 0, 0); return c; }

// NPCs (named + crowd), all chibi-styled
export const NPCS = {
  ruiz: { name: 'Sgt. Ruiz', skin: '#c98b62', skinD: '#a86d48', hair: '#2b2028', shirt: '#2f4a7a', shirtD: '#22365c', pants: '#22365c', pantsD: '#1a2948', shoe: '#1a1220', shoeL: '#3a3040', eye: '#1a1220', blush: '#d97a6a', style: 'npc', hat: '#22365c', badge: true },
  lupe: { name: 'Lupe', skin: '#c88a5f', skinD: '#a56c45', hair: '#2a1a1a', shirt: '#c2453b', shirtD: '#93302a', pants: '#2a2230', pantsD: '#1a1420', shoe: '#1a1220', shoeL: '#3a3040', eye: '#1a1220', blush: '#e07a6a', style: 'npc', longHair: true, apron: true },
  dex: { name: 'Dex', skin: '#8a5a3c', skinD: '#6c4430', hair: '#1a1220', shirt: '#5a3a7a', shirtD: '#42285c', pants: '#2a2a3a', pantsD: '#1c1c28', shoe: '#1a1220', shoeL: '#3a3040', eye: '#1a1220', blush: '#a8604a', style: 'npc', bald: true, beard: true },
  sal: { name: 'Big Sal', skin: '#e0b090', skinD: '#c08a6a', hair: '#3a3a3a', shirt: '#3a3a44', shirtD: '#26262e', pants: '#26262e', pantsD: '#1a1a20', shoe: '#5a2a1a', shoeL: '#7a3a2a', eye: '#1a1220', blush: '#d08070', style: 'npc', hat: '#1e1e26', glasses: true },
  nana: { name: OLD_LADY.full, skin: '#e8c0a0', skinD: '#c89c7c', hair: '#e8e4e0', shirt: '#9a6ab0', shirtD: '#7a4a90', pants: '#4a3a5a', pantsD: '#3a2a4a', shoe: '#5a3a2a', shoeL: '#7a5a4a', eye: '#1a1220', blush: '#e89090', style: 'npc', glasses: true },
  kit: { name: 'Kit', skin: '#f0c8a0', skinD: '#d0a080', hair: '#e8c040', shirt: '#4a9a5a', shirtD: '#3a7a4a', pants: '#5a4a3a', pantsD: '#4a3a2a', shoe: '#3a2a1a', shoeL: '#5a4a3a', eye: '#1a1220', blush: '#f09090', style: 'npc' },
  conductor: { name: 'Conductor', skin: '#b07850', skinD: '#906040', hair: '#2a1a1a', shirt: '#7a2a2a', shirtD: '#5a1a1a', pants: '#2a2230', pantsD: '#1a1420', shoe: '#1a1220', shoeL: '#3a3040', eye: '#1a1220', blush: '#c07060', style: 'npc', hat: '#5a1a1a', badge: true },
  ranger: { name: 'Ranger Oak', skin: '#d8a880', skinD: '#b88860', hair: '#6a5a4a', shirt: '#6a7a3a', shirtD: '#4a5a2a', pants: '#5a4a2a', pantsD: '#4a3a1a', shoe: '#3a2a1a', shoeL: '#5a4a3a', eye: '#1a1220', blush: '#d09080', style: 'npc', beard: true, hat: '#7a6a3a' },
  maya: { name: 'Maya', skin: '#a8704c', skinD: '#88583c', hair: '#1a1220', shirt: '#e07aa0', shirtD: '#c05a80', pants: '#3a4a7a', pantsD: '#2a3a5a', shoe: '#f4efe6', shoeL: '#ffffff', eye: '#1a1220', blush: '#d07070', style: 'npc', longHair: true },
  earl: { name: 'Big Earl', skin: '#7a4a30', skinD: '#5e3824', hair: '#1a1220', shirt: '#e8b33a', shirtD: '#b8862a', pants: '#2a2a3a', pantsD: '#1c1c28', shoe: '#1a1220', shoeL: '#3a3040', eye: '#1a1220', blush: '#a8604a', style: 'npc', hat: '#3a2a5a', inst: 'trombone' },
  mae: { name: 'Miss Mae', skin: '#9a6440', skinD: '#7a4c30', hair: '#2a1a1a', shirt: '#5ad0a0', shirtD: '#3aa07a', pants: '#3a2a4a', pantsD: '#2a1a3a', shoe: '#1a1220', shoeL: '#3a3040', eye: '#1a1220', blush: '#c07060', style: 'npc', longHair: true, apron: true },
  roxy: { name: 'Chrome', skin: '#e2b08a', skinD: '#c08c68', hair: '#3a2a22', shirt: '#1c1c24', shirtD: '#121218', pants: '#2a2a38', pantsD: '#1c1c28', shoe: '#1a1220', shoeL: '#c8c8d0', eye: '#1a1220', blush: '#d08070', style: 'npc', bald: true, chrome: true, inst: 'violin' },
  ansel: { name: 'Mr. Ansel', skin: '#e8c8a8', skinD: '#c8a888', hair: '#e8e4e0', shirt: '#6a5a4a', shirtD: '#4a3e32', pants: '#3a3228', pantsD: '#2a241c', shoe: '#2a1a1a', shoeL: '#4a3a3a', eye: '#1a1220', blush: '#e0a090', style: 'npc', beard: true, glasses: true },
  corvin: { name: 'The Raven', skin: '#e9bd98', skinD: '#c99a78', hair: '#6a4428', shirt: '#d8a032', shirtD: '#a87a20', pants: '#7f8a3a', pantsD: '#5c6a2c', shoe: '#4a3022', shoeL: '#6a4a38', eye: '#1a1220', blush: '#e8827a', style: 'npc', hat: '#2e2670', inst: 'guitar', raven: true },
  bubba: { name: 'Loud Fan, Row 40', skin: '#e8b090', skinD: '#c89070', hair: '#5a3a2a', shirt: '#d8b04a', shirtD: '#a8842a', pants: '#1e1a22', pantsD: '#121016', shoe: '#1a1220', shoeL: '#3a3040', eye: '#1a1220', blush: '#e88a7a', style: 'npc', beard: true, hat: '#1e1a22' },
  hank: { name: 'Hank', skin: '#e0b090', skinD: '#c09070', hair: '#8a6a4a', shirt: '#c8403a', shirtD: '#982a26', pants: '#4a5a7a', pantsD: '#3a4a6a', shoe: '#4a3020', shoeL: '#6a4a30', eye: '#1a1220', blush: '#e09080', style: 'npc', beard: true, hat: '#3a3a3a' },
  david: { name: 'David', skin: '#e8c0a0', skinD: '#c8a080', hair: '#6a4a2a', shirt: '#2a3a6a', shirtD: '#1e2a50', pants: '#2a3a6a', pantsD: '#1e2a50', shoe: '#1a1220', shoeL: '#3a3040', eye: '#1a1220', blush: '#e09080', style: 'npc' },
  vic: { name: 'Vic', skin: '#d8a070', skinD: '#b88050', hair: '#3a2a2a', shirt: '#e8e4dc', shirtD: '#c0bab0', pants: '#3a3a4a', pantsD: '#2a2a3a', shoe: '#1a1220', shoeL: '#3a3040', eye: '#1a1220', blush: '#d08060', style: 'npc', apron: true, beard: true },
  sister: { name: 'Her sister', skin: '#f6cfae', skinD: '#dda383', hair: '#a8683a', shirt: '#e88aa8', shirtD: '#c06a88', pants: '#3a4a6a', pantsD: '#2a3850', shoe: '#1a1220', shoeL: '#3a3040', eye: '#1a1220', blush: '#e89a8a', style: 'npc', longHair: true },
  gus: { name: 'Gus', skin: '#d8a880', skinD: '#b88a62', hair: '#2a2228', shirt: '#fff6e0', shirtD: '#d8ccb8', pants: '#3a3a4a', pantsD: '#2a2a38', shoe: '#2a2a3a', shoeL: '#4a4a5a', eye: '#1a1220', blush: '#e89a8a', style: 'npc', beard: '#2a2228' },
  austin: { name: 'Austin', skin: '#f0c09a', skinD: '#d49a76', hair: '#c8a060', shirt: '#3a6ab0', shirtD: '#2a4e88', pants: '#c8b088', pantsD: '#a89068', shoe: '#2a2a3a', shoeL: '#4a4a5a', eye: '#1a1220', blush: '#e89a8a', style: 'npc', hat: '#e8e0d0' },
  alex: { name: 'Alex', skin: '#b8805a', skinD: '#966244', hair: '#2a1e1a', shirt: '#e8c040', shirtD: '#c09a2a', pants: '#4a5a7a', pantsD: '#36425a', shoe: '#2a1e1a', shoeL: '#4a3a30', eye: '#1a1220', blush: '#c87a6a', style: 'npc', beard: true },
  walt: { name: 'Walt', skin: '#8a5a3c', skinD: '#6c4430', hair: '#d8d4cc', shirt: '#6a7a5a', shirtD: '#4e5a42', pants: '#4a4038', pantsD: '#3a322a', shoe: '#2a1e1a', shoeL: '#4a3a30', eye: '#1a1220', blush: '#a86a4a', style: 'npc', beard: true, hat: '#c2453b' },
  rosa: { name: 'Rosa', skin: '#c8906a', skinD: '#a8704a', hair: '#8a8a8a', shirt: '#8a5ab0', shirtD: '#6a3a90', pants: '#3a3448', pantsD: '#2a2438', shoe: '#2a1e1a', shoeL: '#4a3a30', eye: '#1a1220', blush: '#d08a7a', style: 'npc', hat: '#e8b030' },
  evie: { name: 'Miss Evie', skin: '#c89068', skinD: '#a87050', hair: '#2a1a22', shirt: '#2a2230', shirtD: '#1a1620', pants: '#3a3448', pantsD: '#2a2438', shoe: '#1a1220', shoeL: '#3a3040', eye: '#1a1220', blush: '#c07070', style: 'npc', longHair: true, apron: true },
  wren: { name: 'Officer Wren', skin: '#e0b090', skinD: '#c09070', hair: '#4a3a2a', shirt: '#2a4a3a', shirtD: '#1a3228', pants: '#24382e', pantsD: '#16241e', shoe: '#1a1220', shoeL: '#3a3040', eye: '#1a1220', blush: '#c07060', style: 'npc', hat: '#2a4a3a' },
  nell: { name: 'Nell', skin: '#f0c8a8', skinD: '#d0a888', hair: '#e8c040', shirt: '#ff8ab0', shirtD: '#d86a90', pants: '#ff8ab0', pantsD: '#d86a90', shoe: '#fff6e0', shoeL: '#ffffff', eye: '#1a1220', blush: '#ff9a9a', style: 'npc', apron: true },
  otto: { name: 'Otto', skin: '#f0d0b0', skinD: '#d0b090', hair: '#a05a2a', shirt: '#e0e0d0', shirtD: '#b0b0a0', pants: '#4a4a5a', pantsD: '#3a3a4a', shoe: '#2a2a2a', shoeL: '#4a4a4a', eye: '#1a1220', blush: '#f0a0a0', style: 'npc', glasses: true },
};
export function buildNPC(def) {
  if (def.raven || def.chrome) {
    const d = (p) => drawChibi(def, p);
    const play = [d({ play: true, strum: 0, mouth: 'open' }), d({ play: true, strum: 1, mouth: 'smile', bob: 1 }), d({ play: true, strum: 0, mouth: 'open', eyes: 'happy' }), d({ play: true, strum: 1, mouth: 'smile', eyes: 'blink' })];
    const extra = def.raven ? { back: [d({ back: true, strum: 0 }), d({ back: true, strum: 1, bob: 1 })] } : {};
    return { idle: [d({}), d({ bob: 1 }), d({ bob: 1, eyes: 'blink' })], talk: [d({ mouth: 'open' }), d({ mouth: 'smile' })], wave: [d({ armR: 'up', eyes: 'happy', mouth: 'open' }), d({ armR: 'fwd', eyes: 'happy' })], happy: [d({ eyes: 'happy', mouth: 'grin' })], sad: [d({ eyes: 'blink', mouth: 'flat' })], hurt: [d({ eyes: 'hurt', mouth: 'o', armL: 'up', armR: 'up' })], point: [d({ armR: 'punch' })], cheer: [d({ armL: 'up', armR: 'up', eyes: 'happy', mouth: 'open' })],
      play, ...extra };
  }
  return {
    idle: [drawChibi(def, {}), drawChibi(def, { bob: 1 }), drawChibi(def, { bob: 1, eyes: 'blink' })],
    talk: [drawChibi(def, { mouth: 'open' }), drawChibi(def, { mouth: 'smile' })],
    wave: [drawChibi(def, { armR: 'up', eyes: 'happy', mouth: 'open' }), drawChibi(def, { armR: 'fwd', eyes: 'happy' })],
    happy: [drawChibi(def, { eyes: 'happy', mouth: 'grin' })],
    sad: [drawChibi(def, { eyes: 'blink', mouth: 'flat' })],
    hurt: [drawChibi(def, { eyes: 'hurt', mouth: 'o', armL: 'up', armR: 'up' })],
    point: [drawChibi(def, { armR: 'punch' })],
    cheer: [drawChibi(def, { armL: 'up', armR: 'up', eyes: 'happy', mouth: 'open' })],
  };
}
// Portrait: 2x upscale of a talking face crop with a soft frame
export function portrait(def, mood = 'smile') {
  const eyes = mood === 'sad' ? 'blink' : mood === 'happy' ? 'happy' : mood === 'hurt' ? 'hurt' : mood === 'chill' ? 'sleepy' : mood === 'mad' ? 'determined' : 'open';
  const mouth = mood === 'sad' ? 'flat' : mood === 'happy' ? 'grin' : mood === 'shock' ? 'o' : mood === 'talk' ? 'open' : 'smile';
  const ch = drawChibi(def, { eyes, mouth, gray: def.gray || 0 });
  const [c, g] = mkCanvas(28, 28);
  g.fillStyle = '#2a1e3a'; g.fillRect(0, 0, 28, 28); g.fillStyle = '#3b2c52'; g.fillRect(1, 1, 26, 26);
  g.fillStyle = '#4a3a66'; g.fillRect(1, 18, 26, 9);
  if (def.chrome) g.drawImage(ch, 4, 1, 16, 13, 0, 0, 40, 28);
  else g.drawImage(ch, 3, 1, 14, 14, 0, 0, 28, 28); // centred on the face, so both temples (and the gray there) are in frame
  return c;
}

// ---------- Enemies ----------
// Each type: frames built at load. size ~ 14x12.
function enemyCanvas(w, h, fn) { const [c, g] = mkCanvas(w, h); fn(g); return outline(c); }
const EN = {};
EN.critter = (pal, f) => enemyCanvas(14, 11, g => { // round squirrel-ish
  px(g, pal.a, 2, 2, 9, 7); px(g, pal.a, 1, 3, 11, 5); px(g, pal.l, 3, 2, 4, 2); px(g, pal.d, 2, 8, 9, 1);
  px(g, pal.a, 11, 0 + (f & 1), 3, 4); px(g, pal.l, 12, 0 + (f & 1), 1, 2); // tail
  px(g, '#1a1220', 3, 4, 2, 2); px(g, '#fff', 3, 4, 1, 1); px(g, pal.e || '#f08a8a', 2, 6, 1, 1);
  px(g, pal.d, 3 + (f % 2), 9, 2, 2); px(g, pal.d, 8 - (f % 2), 9, 2, 2); px(g, pal.a, 1, 0, 2, 2);
});
EN.bee = (pal, f) => enemyCanvas(14, 12, g => {
  px(g, '#e8f4ff', 3, f % 2 ? 0 : 1, 4, 3); px(g, '#e8f4ff', 7, f % 2 ? 1 : 0, 4, 3);
  px(g, pal.a, 2, 4, 10, 6); px(g, pal.d, 5, 4, 2, 6); px(g, pal.d, 9, 4, 1, 6); px(g, '#1a1220', 3, 6, 2, 2); px(g, '#fff', 3, 6, 1, 1); px(g, pal.d, 12, 7, 2, 1);
});
EN.frog = (pal, f) => enemyCanvas(14, 11, g => {
  const s = f === 1 ? -2 : 0;
  px(g, pal.a, 1, 4 + s, 12, 5); px(g, pal.a, 2, 2 + s, 4, 3); px(g, pal.a, 8, 2 + s, 4, 3); px(g, '#fff', 3, 2 + s, 2, 2); px(g, '#fff', 9, 2 + s, 2, 2);
  px(g, '#1a1220', 4, 3 + s, 1, 1); px(g, '#1a1220', 10, 3 + s, 1, 1); px(g, pal.l, 3, 7 + s, 8, 2); px(g, pal.d, 1, 9, 3, 2); px(g, pal.d, 10, 9, 3, 2);
});
EN.pigeon = (pal, f) => enemyCanvas(14, 12, g => {
  px(g, pal.a, 3, 4, 9, 6); px(g, pal.l, 4, 5, 5, 2); px(g, pal.a, 1, 1 + (f & 1), 5, 5); px(g, '#7ac0a0', 2, 5, 4, 2); px(g, '#ff9a3a', 0, 3 + (f & 1), 2, 1);
  px(g, '#1a1220', 2, 2 + (f & 1), 1, 1); px(g, pal.d, 11, 5, 3, 3); px(g, '#ff9a3a', 5 + (f & 1), 10, 1, 2); px(g, '#ff9a3a', 8 - (f & 1), 10, 1, 2);
});
EN.puff = (pal, f) => enemyCanvas(14, 13, g => {
  const o = f & 1; px(g, pal.a, 2, 3 + o, 10, 8); px(g, pal.a, 1, 5 + o, 12, 4); px(g, pal.l, 3, 3 + o, 5, 2); px(g, pal.a, 4, 1 + o, 6, 2);
  px(g, '#1a1220', 4, 6 + o, 2, 2); px(g, '#1a1220', 8, 6 + o, 2, 2); px(g, '#fff', 4, 6 + o, 1, 1); px(g, '#fff', 8, 6 + o, 1, 1); px(g, '#c06090', 6, 9 + o, 2, 1);
});
EN.snail = (pal, f) => enemyCanvas(16, 12, g => {
  px(g, pal.d, 2, 2, 9, 8); px(g, pal.a, 3, 3, 7, 6); px(g, pal.l, 5, 4, 3, 3);
  for (let i = 0; i < 4; i++) { px(g, '#e8e0d0', 2 + i * 3, 0, 2, 2); px(g, '#e8e0d0', 3 + i * 3, 0 - 1, 0, 0); }
  px(g, '#c8b070', 0, 9, 15, 3); px(g, '#c8b070', 11 + (f & 1), 5, 3, 5); px(g, '#1a1220', 13 + (f & 1), 5, 1, 2);
});
EN.thug = (pal, f) => {
  const d = { skin: '#d8a880', skinD: '#b88860', hair: '#1a1220', shirt: pal.a, shirtD: pal.d, pants: '#2a2a3a', pantsD: '#1c1c28', shoe: '#1a1220', shoeL: '#333', eye: '#1a1220', blush: '#c08070', style: 'npc', hat: pal.d };
  const p = f === 2 ? { armR: 'punch', eyes: 'determined', mouth: 'grin' } : f === 1 ? { legL: [-1, 0], legR: [1, -1], eyes: 'determined', mouth: 'flat' } : { eyes: 'determined', mouth: 'flat', legL: [1, -1], legR: [-1, 0] };
  const c = drawChibi(d, p); const g = c.getContext('2d'); g.fillStyle = '#1a1220'; g.fillRect(4, 8, 12, 3); g.fillStyle = '#fff'; g.fillRect(6, 9, 2, 1); g.fillRect(11, 9, 2, 1); return c;
};
EN.drone = (pal, f) => enemyCanvas(16, 10, g => {
  px(g, '#c8d0d8', f % 2 ? 0 : 2, 0, 5, 1); px(g, '#c8d0d8', f % 2 ? 11 : 9, 0, 5, 1); px(g, pal.d, 3, 1, 1, 2); px(g, pal.d, 12, 1, 1, 2);
  px(g, pal.a, 2, 3, 12, 5); px(g, pal.l, 3, 3, 10, 1); px(g, '#1a1220', 6, 4, 4, 3); px(g, '#ff4a4a', 7 + (f % 2), 5, 2, 1); px(g, pal.d, 2, 8, 12, 1);
});
EN.bat = (pal, f) => enemyCanvas(16, 10, g => {
  const up = f % 2; px(g, pal.a, 5, 2, 6, 6); px(g, pal.a, 5, 0, 1, 2); px(g, pal.a, 10, 0, 1, 2);
  if (up) { px(g, pal.d, 0, 0, 5, 3); px(g, pal.d, 11, 0, 5, 3); } else { px(g, pal.d, 0, 4, 5, 3); px(g, pal.d, 11, 4, 5, 3); }
  px(g, '#ffd75e', 6, 4, 1, 1); px(g, '#ffd75e', 9, 4, 1, 1); px(g, '#fff', 7, 7, 1, 1); px(g, '#fff', 8, 7, 1, 1);
});
EN.beetle = (pal, f) => enemyCanvas(16, 11, g => {
  px(g, pal.d, 2, 2, 12, 7); px(g, pal.a, 3, 2, 10, 6); px(g, pal.l, 4, 3, 3, 2); px(g, pal.d, 8, 2, 1, 6);
  px(g, '#3a2a2a', 0, 5, 3, 3); px(g, '#ffd75e', 0, 5, 1, 1);
  for (let i = 0; i < 3; i++) px(g, '#3a2a2a', 4 + i * 3 + (f & 1), 9, 1, 2);
});
EN.crow = (pal, f) => enemyCanvas(16, 12, g => {
  px(g, pal.a, 4, 4, 8, 5); px(g, pal.a, 1, 2, 5, 5); px(g, '#ffd75e', 0, 4, 2, 1); px(g, '#fff', 2, 3, 1, 1);
  if (f % 2) { px(g, pal.d, 6, 0, 6, 4); } else { px(g, pal.d, 6, 7, 6, 4); } px(g, pal.d, 12, 5, 4, 2);
});
EN.snapper = (pal, f) => enemyCanvas(14, 16, g => {
  px(g, '#4a8a3a', 6, 8, 2, 8); px(g, '#6aaa4a', 2, 12, 4, 2); px(g, '#6aaa4a', 8, 11, 4, 2);
  const o = f % 2 ? 2 : 0; px(g, pal.a, 2, 1, 10, 4 - o / 2); px(g, pal.a, 2, 5 + o, 10, 3); px(g, '#fff', 3, 4, 1, 1 + o); px(g, '#fff', 6, 4, 1, 1 + o); px(g, '#fff', 9, 4, 1, 1 + o); px(g, pal.l, 4, 1, 4, 1);
});
EN.rover = (pal, f) => enemyCanvas(16, 12, g => {
  px(g, pal.a, 2, 2, 12, 6); px(g, pal.l, 3, 2, 10, 1); px(g, '#6aaa4a', 2, 1, 4, 2); px(g, '#6aaa4a', 10, 0, 2, 3); // moss
  px(g, '#1a1220', 4, 4, 3, 2); px(g, '#ff7a3a', 5, 4, 1, 1);
  px(g, '#2a2a2a', 2, 8, 4, 4); px(g, '#2a2a2a', 10, 8, 4, 4); px(g, '#888', 3 + (f & 1), 9, 1, 1); px(g, '#888', 11 + (f & 1), 9, 1, 1);
});
EN.ghost = (pal, f) => enemyCanvas(14, 14, g => { // haze wisp (paranoia minions)
  px(g, pal.a, 3, 1, 8, 10); px(g, pal.a, 2, 3, 10, 6); for (let i = 0; i < 4; i++) px(g, pal.a, 2 + i * 3, 11 + ((i + f) & 1), 2, 2);
  px(g, '#fff', 4, 4, 2, 3); px(g, '#fff', 8, 4, 2, 3); px(g, '#1a1220', 5, 5, 1, 2); px(g, '#1a1220', 9, 5, 1, 2);
});

EN.onion = (pal, f) => enemyCanvas(14, 15, g => {
  const o = f & 1; px(g, pal.a, 3, 5 + o, 8, 9); px(g, pal.a, 2, 7 + o, 10, 5); px(g, pal.l, 4, 6 + o, 2, 6); px(g, pal.d, 9, 7 + o, 2, 6); px(g, pal.d, 6, 5 + o, 1, 9);
  px(g, '#5aa04a', 6, 1 + o, 2, 4); px(g, '#7ac85a', 4, 0 + o, 2, 3); px(g, '#7ac85a', 8, 0 + o, 2, 3); px(g, '#c8b090', 5, 14, 4, 1);
  px(g, '#1a1220', 4, 8 + o, 2, 2); px(g, '#1a1220', 8, 8 + o, 2, 2); px(g, '#9ae86a', 4, 11 + o, 6, 1); px(g, '#7ad0ff', 3, 10 + o, 1, 2);
});
export const ENEMY_TYPES = {
  critter: { art: 'critter', pal: { a: '#c8784a', l: '#e8a070', d: '#8a4a2a' }, hp: 1, beh: 'walk', speed: 30, name: 'Scamper' },
  bee: { art: 'bee', pal: { a: '#ffcf3a', d: '#3a2a1a' }, hp: 1, beh: 'fly', speed: 26, name: 'Buzzle' },
  frog: { art: 'frog', pal: { a: '#5ab04a', l: '#d8f0a0', d: '#3a7a2a' }, hp: 1, beh: 'hop', speed: 40, name: 'Hopkin' },
  pigeon: { art: 'pigeon', pal: { a: '#8a8aa8', l: '#b8b8d0', d: '#5a5a78' }, hp: 1, beh: 'walk', speed: 34, name: 'Coo Crew' },
  puff: { art: 'puff', pal: { a: '#b8e0a8', l: '#e8ffe0' }, hp: 1, beh: 'drift', speed: 14, name: 'Haze Puff' },
  snail: { art: 'snail', pal: { a: '#9a6ab0', l: '#c89ae0', d: '#6a3a80' }, hp: 2, beh: 'walk', speed: 14, spiky: true, name: 'Spikeshell' },
  thug: { art: 'thug', pal: { a: '#7a3a4a', d: '#4a1a2a' }, hp: 2, beh: 'thug', speed: 36, name: 'Goon' },
  drone: { art: 'drone', pal: { a: '#5a6a8a', l: '#8a9aba', d: '#3a4a6a' }, hp: 1, beh: 'shoot', speed: 20, name: 'Snoop Drone' },
  bat: { art: 'bat', pal: { a: '#5a3a6a', d: '#3a2a4a' }, hp: 1, beh: 'swoop', speed: 50, name: 'Flitter' },
  beetle: { art: 'beetle', pal: { a: '#7a5a3a', l: '#aa8a5a', d: '#4a3a2a' }, hp: 1, beh: 'walk', speed: 22, armored: true, name: 'Boulderbug' },
  crow: { art: 'crow', pal: { a: '#3a3a4a', d: '#2a2a3a' }, hp: 1, beh: 'swoop', speed: 60, name: 'Storm Crow' },
  snapper: { art: 'snapper', pal: { a: '#d84a5a', l: '#ff8a8a' }, hp: 1, beh: 'snap', speed: 0, name: 'Snapjaw' },
  rover: { art: 'rover', pal: { a: '#8a7a6a', l: '#b0a090' }, hp: 2, beh: 'charge', speed: 70, name: 'Rust Rover' },
  onion: { art: 'onion', pal: { a: '#e8d0e8', l: '#fff6ff', d: '#b890b8' }, hp: 1, beh: 'hop', speed: 28, name: 'Stinkbulb', stink: true },
  wisp: { art: 'ghost', pal: { a: '#6a5aa0' }, hp: 1, beh: 'drift', speed: 22, name: 'Doubt Wisp' },
};
export function buildEnemies() {
  const out = {};
  for (const k in ENEMY_TYPES) {
    const t = ENEMY_TYPES[k]; const n = t.art === 'thug' ? 3 : 2;
    const base = []; for (let i = 0; i < n; i++) base.push(EN[t.art](t.pal, i));
    // 4-frame cycle: step A, A with a 1px bob, step B, B squashed a touch; thugs keep their 3rd (windup) frame
    const bob = (c) => { const [d, g] = mkCanvas(c.width, c.height); g.drawImage(c, 0, -1); return d; };
    const squash = (c, k = 0.86) => { const [d, g] = mkCanvas(c.width, c.height); const h = Math.round(c.height * k), w = Math.round(c.width * (2 - k)); g.imageSmoothingEnabled = false; g.drawImage(c, Math.round((c.width - w) / 2), c.height - h, w, h); return d; };
    const flash = (c) => { const [d, g] = mkCanvas(c.width, c.height); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(0, 0, c.width, c.height); return d; };
    const cyc = n === 3 ? [base[0], base[1], base[2], bob(base[0])] : [base[0], bob(base[0]), base[1], squash(base[1], 0.93)];
    const fr = cyc.map(c => [c, flipCanvas(c)]);
    fr.hurt = [flash(base[0]), flipCanvas(flash(base[0]))]; fr.squash = [squash(base[0], 0.55), flipCanvas(squash(base[0], 0.55))];
    out[k] = fr;
  }
  return out;
}
