// HOLD TO SKIP (Jim t150u): every mini that can run longer than 30 s has a corner control that skips it only when BOTH
// phones hold it at the same time for ~1.5 s (solo: one hold). The host owns the fill and the decision; each phone shows
// its own ring, the partner's hold state and the shared fill. Skipping always lands a fair, complete result: the mini's
// keepsakes are awarded, the results card shows and clears itself, and the mini's music hands off through the single
// music channel (fade, then the next scene's cue).
import { Input } from './input.js';
import { Audio, REAL_SONGS } from './audio.js';
import { Net } from './net.js';
import { drawText } from './font.js';

const HOLD_SEC = 1.5, INK = '#1a1220', GOLD = '#ffd75e', CREAM = '#fff6e0';
// keepsakes a few minis hand out from their own finish (not their def.key): a skip still gives them
const SKIP_KEYS = { photo: ['k9'], fire: ['k10'], couch: ['k11'], dogs: ['k14'], stars: ['m005'] };

export const SkipHold = {
  H: [false, false], fill: 0, sent: null, sendT: 0, done: false, scene: null, lastSeen: 0,
  id(sc) { return sc && (sc.esc && sc.esc.hard ? 'escape' : sc.def ? sc.def.id : sc.constructor && sc.constructor.name === 'Billiards' ? 'billiards' : sc.constructor && sc.constructor.name === 'PingPong' ? 'pingpong' : null); },
  // the longest this mini can run: anything over 30 s gets the control
  maxLen(sc) { if (sc.esc && sc.esc.hard) return 70; const d = sc.def; if (!d) return sc.maxT || 120; if (d.maxT === 0) return sc.dur || 180; return d.maxT || sc.dur || 180; },
  phaseOk(sc) { if (sc.esc && sc.esc.hard) return (sc.esc.state === 'ready' || sc.esc.state === 'run') && !sc.done && !(this.app && this.app.paused); if (sc.def) return sc.phase === 'intro' || sc.phase === 'count' || sc.phase === 'play'; if (sc.constructor.name === 'Billiards') return sc.phase !== 'done'; return sc.state !== 'done'; },
  eligible(app) { const sc = app.scene; const id = this.id(sc); return !!id && !this.done && this.maxLen(sc) > 30 && this.phaseOk(sc); },
  rect(app) { const sc = app.scene; if (sc && sc.esc && sc.esc.hard) return sc.esc.skipRect(app); const s = app.safe; return { x: s.l + 3, y: s.t + 3, w: 30, h: 30, cx: s.l + 16, cy: s.t + 16 }; },
  reset(sc) { this.scene = sc; this.H = [false, false]; this.fill = 0; this.sent = null; this.done = false; this.sendT = 0; this.remote = false; },
  get online() { return this.app && this.app.mode === 'online'; },
  get me() { return this.online ? (Net.isHost ? 0 : 1) : 0; },
  get host() { return !this.online || Net.isHost; },
  partnerLive() { return this.online && !!Net.peer; },
  update(app, dt) {
    this.app = app; const sc = app.scene;
    if (sc !== this.scene) this.reset(sc);
    const on = this.eligible(app);
    Input.skipZone = on ? this.rect(app) : null;
    if (!on) { if (this.fill) this.fill = 0; return; }
    const mine = Input.skipHeld();
    if (!this.host) { // guest: tell the host whenever my hold changes (reliable), then mirror what the host says
      if (mine !== this.sent) { this.sent = mine; Net.send({ t: 'mg', e: 'skh', h: mine ? 1 : 0 }, true); }
      this.H[this.me] = mine; return;
    }
    this.H[this.me] = mine;
    if (!this.partnerLive()) this.H[1 - this.me] = mine; // solo / friend offline: one hold works
    else this.H[1 - this.me] = !!this.remote;
    const both = this.H[0] && this.H[1];
    const was = this.fill;
    this.fill = both ? Math.min(1, this.fill + dt / HOLD_SEC) : 0; // release cancels: back to empty
    if (both && was === 0) Audio.sfx('select');
    if (this.online) { this.sendT -= dt; const key = (this.H[0] ? 1 : 0) + (this.H[1] ? 2 : 0); if (key !== this.lastKey || (key && this.sendT <= 0)) { this.sendT = 0.1; this.lastKey = key; Net.send({ t: 'mg', e: 'skf', h: [this.H[0] ? 1 : 0, this.H[1] ? 1 : 0], f: +this.fill.toFixed(2) }); } }
    if (this.fill >= 1) this.skip(app);
  },
  onNet(m) { // returns true when it was a skip message
    if (m.e === 'skh') { if (this.host) this.remote = !!m.h; return true; }
    if (m.e === 'skf') { if (!this.host) { const mi = this.me; this.H = [!!m.h[0], !!m.h[1]]; this.H[mi] = Input.skipHeld(); this.fill = m.f || 0; if (m.go && !this.done) { this.done = true; Input.skipZone = null; this.cleanAudio(); } } return true; }
    return false;
  },
  cleanAudio() { // the mini's own music fades out on BOTH phones; the next scene's cue takes the single channel from silence
    const k = Audio.songKey; if (k && REAL_SONGS[k] && !REAL_SONGS[k].keep) Audio.stopSong(true, 1.0);
    if (Audio.onceKey) Audio.fadeOut(0.9);
    Audio.stop();
  },
  skip(app) {
    const sc = app.scene, id = this.id(sc); this.done = true; this.fill = 1; Input.skipZone = null; Audio.sfx('confirm');
    if (this.online) Net.send({ t: 'mg', e: 'skf', h: [1, 1], f: 1, go: 1 }, true);
    this.cleanAudio();
    if (sc.esc && sc.esc.hard) { sc.esc.skipNow(); return; } // the Over My Head chase: level + artifact, never the One Take keepsake
    if (sc.skipNow) { sc.skipNow(); return; } // a mini with its own graceful wrap (Raven's Song, Billiards, Ping Pong)
    const keys = SKIP_KEYS[id] || [];
    const res = { title: 'Skipped, together.', text: 'You both held SKIP, so you skipped it together. It still counts: keepsakes saved, story goes on.', key: sc.def && sc.def.key, keys, skipped: true, score: 50 };
    if (id === 'jewel' && sc.charms) res.charm = (sc.charms[0] && sc.charms[0].id) || undefined;
    if (sc.finish2) sc.finish2(res); else app.miniDone(id, res);
  },
  draw(g, app) {
    if (!Input.skipZone || app.scene !== this.scene) return;
    const r = this.rect(app), me = this.me, them = 1 - me, held = this.H[me], other = this.H[them], f = this.fill, t = performance.now() / 1000;
    // ring button
    g.globalAlpha = held ? 0.95 : 0.7; g.fillStyle = INK; disc(g, r.cx, r.cy, 12); g.fillStyle = held ? '#3a2a4a' : '#2a1e3a'; disc(g, r.cx, r.cy, 11); g.globalAlpha = 1;
    ringArc(g, r.cx, r.cy, 11, 1, '#4a3a66'); if (f > 0) ringArc(g, r.cx, r.cy, 11, f, GOLD);
    g.fillStyle = held ? GOLD : CREAM; for (const dx of [-4, 1]) for (let k = 0; k < 4; k++) g.fillRect(r.cx + dx + k, r.cy - 3 + k, 1, 7 - k * 2); // >>
    drawText(g, 'HOLD', r.cx, r.cy + 14, held ? GOLD : '#c8b8d0', { align: 'center', outline: INK });
    // partner dot (online): lit while they hold
    if (this.online) { g.fillStyle = INK; g.fillRect(r.cx + 9, r.cy - 13, 6, 6); g.fillStyle = other ? '#7affb0' : (Net.peer ? '#5a4a6a' : '#3a2a3a'); g.fillRect(r.cx + 10, r.cy - 12, 4, 4); }
    // banner while anyone is holding: who is still needed
    if (held || other) {
      const nm = (i) => (app.chars[i] === 'james' ? 'James' : 'Sarah');
      const msg = held && other ? 'SKIPPING TOGETHER...' : held ? 'Holding SKIP. ' + (this.online && Net.peer ? 'Waiting for ' + nm(them) + ' to hold too' : 'Keep holding') : nm(them) + ' wants to skip: hold the corner too';
      drawText(g, msg, r.x + r.w + 6, r.cy - 3, held && other ? GOLD : (Math.floor(t * 3) % 2 ? CREAM : '#c8b8d0'), { outline: INK });
    }
  },
};
function disc(g, cx, cy, rr) { for (let y = -rr; y <= rr; y++) { const w = Math.round(Math.sqrt(rr * rr - y * y)); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1); } }
function ringArc(g, cx, cy, rr, frac, col) { g.fillStyle = col; const n = 56, m = Math.round(n * frac); for (let a = 0; a < m; a++) { const th = -Math.PI / 2 + a / n * Math.PI * 2; g.fillRect(Math.round(cx + Math.cos(th) * rr) - 1, Math.round(cy + Math.sin(th) * rr) - 1, 2, 2); } }
