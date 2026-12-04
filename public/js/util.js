// Shared helpers: seeded RNG, math, color.
export function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  f.int = (a, b) => a + Math.floor(f() * (b - a + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  return f;
}
export function hashStr(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export function hex(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
export function rgb(r, g, b) { return '#' + ((1 << 24) | (Math.round(clamp(r,0,255)) << 16) | (Math.round(clamp(g,0,255)) << 8) | Math.round(clamp(b,0,255))).toString(16).slice(1); }
export function mix(c1, c2, t) { const a = hex(c1), b = hex(c2); return rgb(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)); }
export function shade(c, k) { return k < 0 ? mix(c, '#140c1c', -k) : mix(c, '#fff6e0', k); }
export function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; }
// Draw a sprite from string rows with a palette map {char: color}. '.' or ' ' = transparent.
export function drawRows(g, rows, pal, x, y, flip = false) {
  for (let j = 0; j < rows.length; j++) {
    const r = rows[j], w = r.length;
    for (let i = 0; i < w; i++) {
      const ch = r[i]; if (ch === '.' || ch === ' ') continue;
      const col = pal[ch]; if (!col) continue;
      g.fillStyle = col; g.fillRect(x + (flip ? w - 1 - i : i), y + j, 1, 1);
    }
  }
}
export function rowsToCanvas(rows, pal, flip = false) {
  const w = Math.max(...rows.map(r => r.length)), h = rows.length;
  const [c, g] = mkCanvas(w, h); drawRows(g, rows, pal, 0, 0, flip); return c;
}
// add 1px dark outline around opaque pixels of a canvas
export function outline(src, color = '#1a1220') {
  const w = src.width + 2, h = src.height + 2; const [c, g] = mkCanvas(w, h);
  const sg = src.getContext('2d'); const d = sg.getImageData(0, 0, src.width, src.height).data;
  g.fillStyle = color;
  for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) if (d[(y * src.width + x) * 4 + 3] > 0) g.fillRect(x, y, 3, 3);
  g.drawImage(src, 1, 1); return c;
}
