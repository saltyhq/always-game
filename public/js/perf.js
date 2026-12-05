// Performance tools: frame timing ring buffer, optional draw-call counter, HUD data and the adaptive quality governor.
// Quality levels: 0 = full art; 1 = fewer particles + no ambient overlays; 2 = also lighter backgrounds; 3 = render every other frame (30 fps, steady).
const N = 150;
const flags = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(''); } })();
export const Perf = {
  show: false,                         // "Show FPS" setting (persisted by main.js)
  legacy: flags.get('legacy') === '1', // A/B switch used by the perf tests: the old render path, no governor
  qualityPref: 'auto',                 // 'auto' | 'high' | 'low' (Settings)
  level: 0,                            // current quality level from the governor
  ft: new Float32Array(N), ut: new Float32Array(N), rt: new Float32Array(N), n: 0, i: 0, draws: 0, drawsLast: 0,
  frames: 0, rafs: 0, counting: false, lastPresent: 0, lastRaf: 0, rafGap: new Float32Array(N), ri: 0, rn: 0,
  hitches: 0, hold: 0, lastLevelChange: 0, goodSince: 0, lock: {}, raw: [],
  maxFx() { return this.level >= 2 ? 90 : this.level >= 1 ? 180 : 400; },
  // called once per rendered frame
  push(presentGap, upd, rend) {
    this.ft[this.i] = presentGap; this.ut[this.i] = upd; this.rt[this.i] = rend; this.i = (this.i + 1) % N; if (this.n < N) this.n++;
    this.frames++; this.drawsLast = this.draws; this.draws = 0;
    if (presentGap > 50) this.hitches++;
    if (this.record) this.raw.push([+presentGap.toFixed(2), +upd.toFixed(2), +rend.toFixed(2)]);
  },
  // called on every rAF callback (rendered or not): the real refresh cadence
  tickRaf(t) { if (this.lastRaf) { this.rafGap[this.ri] = t - this.lastRaf; this.ri = (this.ri + 1) % N; if (this.rn < N) this.rn++; } this.lastRaf = t; this.rafs++; },
  pct(arr, n, p) { if (!n) return 0; const a = Array.from(arr.slice(0, n)).sort((x, y) => x - y); return a[Math.min(n - 1, Math.floor(n * p))]; },
  stats() {
    const n = this.n; if (!n) return null; let s = 0; for (let k = 0; k < n; k++) s += this.ft[k]; const avg = s / n;
    const u = this.pct(this.ut, n, 0.5), r = this.pct(this.rt, n, 0.5);
    return { fps: avg ? Math.round(1000 / avg) : 0, p50: +this.pct(this.ft, n, 0.5).toFixed(1), p95: +this.pct(this.ft, n, 0.95).toFixed(1), upd: +u.toFixed(1), rend: +r.toFixed(1), draws: this.drawsLast, level: this.level, hitches: this.hitches, rafP50: +this.pct(this.rafGap, this.rn, 0.5).toFixed(1) };
  },
  reset() { this.n = 0; this.i = 0; this.rn = 0; this.ri = 0; this.hitches = 0; this.frames = 0; this.rafs = 0; this.raw = []; },
  // optional draw-call counting on the game buffer (only while the HUD is on or tests ask for it)
  enableCounting(getTarget) {
    if (this.counting) return; this.counting = true; const P = CanvasRenderingContext2D.prototype, self = this;
    for (const k of ['drawImage', 'fillRect', 'strokeRect', 'fillText', 'fill', 'stroke', 'putImageData']) { const o = P[k]; P[k] = function (...a) { if (this === getTarget()) self.draws++; return o.apply(this, a); }; }
  },
  // Adaptive quality: look at 1-second windows. Overload (not an OS refresh cap) for 2 windows in a row => step down. Calm for 12 s => try stepping back up.
  govern(now, busyMs) {
    if (this.legacy || this.qualityPref !== 'auto') { this.level = this.qualityPref === 'low' ? 2 : 0; return; }
    if (now < this.hold) { this.wStart = 0; this.bad = 0; return; } // just changed scene: building a level is allowed to hitch
    if (!this.wStart) { this.wStart = now; this.wFrames = 0; this.wBusy = 0; this.bad = 0; return; }
    this.wFrames++; this.wBusy += busyMs;
    const el = now - this.wStart; if (el < 1000) return;
    const fps = this.wFrames * 1000 / el, busy = this.wBusy / this.wFrames; this.wStart = now; this.wFrames = 0; this.wBusy = 0;
    const rafMed = this.pct(this.rafGap, this.rn, 0.5);
    // A steady ~30 Hz callback with cheap frames is Low Power Mode capping the screen, not the game being slow: do not degrade.
    const osCap = rafMed > 28 && rafMed < 38 && busy < 9 && this.pct(this.rafGap, this.rn, 0.95) < 42;
    const slow = this.level < 3 ? fps < 45 : fps < 26;
    if (slow && !osCap) { this.bad++; this.goodSince = 0; } else { this.bad = 0; if (!this.goodSince) this.goodSince = now; }
    if (this.bad >= 3 && this.level < 3) { this.setLevel(this.level + 1, now); this.bad = 0; }
    else if (this.level > 0 && this.goodSince && now - this.goodSince > 10000 && now - this.lastLevelChange > 10000 && !(this.lock[this.level - 1] > now)) { this.setLevel(this.level - 1, now); this.goodSince = 0; }
  },
  setLevel(l, now) { if (l > this.level) this.lock[this.level] = now + 45000; this.level = l; this.lastLevelChange = now; this.reset2(); },
  reset2() { this.n = 0; this.i = 0; },
};
// HUD
export function drawPerfHud(g, a, textFn) {
  const s = Perf.stats(); if (!s) return;
  const lines = [s.fps + ' FPS  Q' + s.level, s.p50 + ' / ' + s.p95 + ' ms', 'upd ' + s.upd + '  draw ' + s.rend, 'calls ' + s.draws + '  fx ' + (a.scene && a.scene.fx ? a.scene.fx.p.length : 0)];
  const col = s.fps >= 55 ? '#5ad07a' : s.fps >= 30 ? '#ffd75e' : '#ff5a5a';
  const w = 86, h = 4 + lines.length * 9, x = a.VW - a.safe.r - 4 - w, y = a.safe.t + 24;
  g.globalAlpha = 0.78; g.fillStyle = '#1a1220'; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = '#2a1e3a'; g.fillRect(x, y, w, h); g.globalAlpha = 1;
  g.fillStyle = col; g.fillRect(x, y, 2, h);
  lines.forEach((ln, i) => textFn(g, ln, x + 5, y + 3 + i * 9, i === 0 ? col : '#e4d6f4'));
}
