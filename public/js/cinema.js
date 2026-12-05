// Cinema: the shared toolkit for big story beats. Letterbox bars, slow-mo, a gentle camera push (zoom toward a focus
// point) and a music swell. Scenes call these on key beats; everything eases in and out and resets on every scene change.
import { Audio } from './audio.js';
import { Settings } from './ui.js';
const ease = (a, b, k) => a + (b - a) * k;
export const Cinema = {
  bars: 0, barsT: 0, slow: 1, slowT: 1, slowLeft: 0, zoom: 1, zoomT: 1, fx: 0.5, fy: 0.5, vignette: 0, vigT: 0,
  reset() { this.barsT = 0; this.slowT = 1; this.slowLeft = 0; this.zoomT = 1; this.vigT = 0; },
  hardReset() { this.reset(); this.bars = 0; this.slow = 1; this.zoom = 1; this.vignette = 0; },
  letterbox(on) { this.barsT = on ? 1 : 0; this.vigT = on ? 1 : 0; },
  // time runs at `scale` for `sec` real seconds, then eases back to normal
  slowmo(scale = 0.35, sec = 1.2) { this.slowT = scale; this.slowLeft = sec; },
  // push the camera in by `amt` (0.06-0.18 reads well at pixel scale) toward a point given in 0..1 screen units
  push(amt = 0.1, fx = 0.5, fy = 0.55) { this.zoomT = 1 + (Settings.motion === false ? amt * 0.4 : amt); this.fx = fx; this.fy = fy; },
  release() { this.zoomT = 1; },
  // the score rises for a moment (real songs are left alone)
  swell(gain = 1.3, hold = 2.5) { Audio.swell && Audio.swell(gain, hold); },
  beat(o = {}) { if (o.bars !== false) this.letterbox(true); if (o.push) this.push(o.push, o.fx, o.fy); if (o.slow) this.slowmo(o.slow, o.slowSec || 1.2); if (o.swell !== false) this.swell(o.swell || 1.3, o.hold || 2.5); },
  update(dt) {
    if (this.slowLeft > 0) { this.slowLeft -= dt; this.slow = ease(this.slow, this.slowT, Math.min(1, dt * 10)); } else this.slow = ease(this.slow, 1, Math.min(1, dt * 3));
    if (Math.abs(this.slow - 1) < 0.01 && this.slowLeft <= 0) this.slow = 1;
    this.bars = ease(this.bars, this.barsT, Math.min(1, dt * 3.2)); if (Math.abs(this.bars - this.barsT) < 0.004) this.bars = this.barsT;
    this.vignette = ease(this.vignette, this.vigT, Math.min(1, dt * 2)); if (Math.abs(this.vignette - this.vigT) < 0.004) this.vignette = this.vigT;
    this.zoom = ease(this.zoom, this.zoomT, Math.min(1, dt * 1.6)); if (Math.abs(this.zoom - this.zoomT) < 0.0015) this.zoom = this.zoomT;
  },
  scale(dt) { return dt * this.slow; },
  // apply before the scene draws; returns true when a transform was set (caller resets it after)
  begin(g, VW, VH) { if (this.zoom <= 1.001) return false; const z = this.zoom, ox = VW * this.fx, oy = VH * this.fy; g.setTransform(z, 0, 0, z, Math.round(-(z - 1) * ox), Math.round(-(z - 1) * oy)); return true; },
  draw(g, VW, VH, safe) {
    if (this.vignette > 0.01) { // soft side vignette: smooth gradients, no banding
      const a = this.vignette * 0.42, w = Math.round(VW * 0.16);
      if (!this._vg || this._vgW !== VW) { this._vgW = VW; const l = g.createLinearGradient(0, 0, w, 0); l.addColorStop(0, 'rgba(10,7,16,1)'); l.addColorStop(0.45, 'rgba(10,7,16,0.35)'); l.addColorStop(1, 'rgba(10,7,16,0)'); const r = g.createLinearGradient(VW, 0, VW - w, 0); r.addColorStop(0, 'rgba(10,7,16,1)'); r.addColorStop(0.45, 'rgba(10,7,16,0.35)'); r.addColorStop(1, 'rgba(10,7,16,0)'); this._vg = [l, r]; }
      g.globalAlpha = a; g.fillStyle = this._vg[0]; g.fillRect(0, 0, w, VH); g.fillStyle = this._vg[1]; g.fillRect(VW - w, 0, w, VH); g.globalAlpha = 1; }
    if (this.bars <= 0.01) return; const h = Math.round(VH * 0.1 * this.bars);
    g.fillStyle = '#0a0710'; g.fillRect(0, 0, VW, h); g.fillRect(0, VH - h, VW, h);
    g.globalAlpha = 0.5 * this.bars; g.fillStyle = '#3a2a40'; g.fillRect(0, h, VW, 1); g.fillRect(0, VH - h - 1, VW, 1); g.globalAlpha = 1;
  },
};
