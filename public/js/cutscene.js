import { Cinema } from './cinema.js';
import { Settings } from './ui.js';
// Cutscene player: staged characters on a themed backdrop, portraits, typewriter dialogue, emotes,
// props (cars, blankets, porches), special skies (stars), buzz/haze moods, lying poses and in-scene choices.
import { drawPontExterior, drawPontLobby, drawPontRoom, drawPontCafe, drawPontRoof } from './pont.js';
import { SCENES } from './story.js';
import { TILESETS, drawSolidTile, building, buildBackground, drawBackground } from './art.js';
import { HEROES, NPCS, portrait, heroGray } from './chars.js';
import { mkCanvas } from './util.js';
import { drawText, wrapText, textWidth } from './font.js';
import { Audio, REAL_SONGS } from './audio.js';
import { FX } from './fx.js';
import { icon, healthHeart } from './icons.js';
import { Net } from './net.js';
import { drawClub, drawFan, drawTable } from './brewhaha.js';
import { drawLuna, drawLunaCat, drawDog } from './companions.js';

const S_SNOW = (S) => !!S.snow;
const R = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const fr = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };

export class CutScene {
  constructor(app, id, opts = {}) { Audio.duck(true);
    this.app = app; this.id = id; this.S = SCENES[id]; this.i = 0; this.chars = 0; this.t = 0; this.fx = new FX(); this.opts = opts;
    const S = this.S; this.bg = S.sky === 'stars' || S.interior ? null : buildBackground(S.bg, app.VH); this.ts = TILESETS[S.ts] || TILESETS.meadow;
    this.lines = S.lines.map(l => l.sp ? { ...(Settings.spicy !== false ? l.sp : l.tm) } : { ...l }); // SP() lines: spicy or tame, same count either way
    { const sl = this.lines.find(l => l.song); if (sl) Audio.preloadSong(sl.song); } // decode the real song ahead of its line
    this.songCard = 0;
    this.gray = opts.gray !== undefined ? opts.gray : (this.app.gray > 0 ? this.app.gray : 0); // gray-hair level of the moment shown
    this.actors = {};
    for (const k of ['james', 'sarah']) this.actors[k] = { x: (S.pos[k] ?? 8) * 16, face: k === 'james' ? 1 : -1, anim: 'idle', emote: null, et: 0, tx: null, dy: (S.dy && S.dy[k]) || 0 };
    for (const [k, v] of Object.entries(S.npc || {})) this.actors[k] = { x: v * 16, face: -1, anim: 'idle', npc: true, dy: (S.dy && S.dy[k]) || 0 };
    this.titleT = S.card ? (this.cardT = 1.6 + S.card.length * 1.1) : S.title ? 2.2 : 0; // card: a full-screen time card ("A COUPLE YEARS LATER" / "TODAY")
    this.buzz = S.buzz || 0; this.haze = S.haze || 0; this.siren = S.siren || 0; this.stink = S.stink || 0; this.snap = null; this.playing = S.play || null; this.flashT = 0; this.shoot = -1; this.choiceRects = [];
    this.drunk = S.drunk || 0; this.hands = !!S.hands; this.hics = []; this.hi5 = null; this.camT = -1; this.cam = false;
    this.ground = null; this.applyPanel();
  }
  // ch5 night one: an air mattress on the floor. 'mattress' (spicy): a trail of clothes from the door, a mosaic over a bouncing mattress,
  // then it slowly deflates with a squeak. 'sleep' (tame): the two of them asleep under one blanket while it goes flat
  drawCensor(g, ox, gy) {
    const t = this.censorT || 0, d = this.deflateT ? Math.min(1, this.deflateT / 4) : 0, spicy = this.censor === 'mattress';
    const cx = Math.round(ox + 14 * 16), w = 54, h = Math.max(2, Math.round(9 - d * 7)), x = cx - w / 2, y = gy - h;
    if (spicy) { // clothes trail from the left: boots, his cap, jeans, her top, one sock
      const C = [[ox + 2.6 * 16, '#5a3a22', 7, 4], [ox + 4.4 * 16, '#2f6fb0', 8, 3], [ox + 5.6 * 16, '#3a5a8a', 10, 3], [ox + 6.8 * 16, '#e86a8a', 9, 3], [ox + 7.9 * 16, '#fff6e0', 4, 2], [x - 6, '#5cc9b8', 8, 3]];
      for (const [px, c, ww, hh] of C) { fr(g, '#1a1220', px - 1, gy - hh - 1, ww + 2, hh + 1); fr(g, c, px, gy - hh, ww, hh); }
      fr(g, '#2a1e1a', ox + 4.4 * 16 + 2, gy - 5, 4, 2); // cap brim
    }
    const bob = spicy && !d ? Math.round(Math.abs(Math.sin(t * 7)) * 2) : 0;
    // the mattress: blue flocked vinyl with ribs; it sags as it deflates
    fr(g, '#1a1220', x - 1, y - 1 - bob, w + 2, h + 2 + bob); fr(g, '#4a7ad0', x, y - bob, w, h + bob); fr(g, '#7aa6f0', x, y - bob, w, 1);
    for (let i = 6; i < w; i += 8) fr(g, '#3a62b0', x + i, y - bob + 1, 1, Math.max(1, h + bob - 2));
    if (d > 0) { const sag = Math.round(d * 3); fr(g, '#3a62b0', x + w / 2 - 8, y - bob, 16, sag); fr(g, '#7aa6f0', x + 2, y - bob - 1 + sag, 3, 1); }
    if (spicy) { // the mosaic: chunky shifting pixels over everything on the mattress
      const mh = Math.round(16 - d * 6), my = y - bob - mh + 2, st = Math.floor(t * 8), P = ['#f2c29b', '#d99a74', '#e8b0c8', '#ffd0a0', '#c88a6a', '#fff6e0', '#4a7ad0'];
      for (let yy = 0; yy < mh; yy += 4) for (let xx = 4; xx < w - 4; xx += 4) { const r = ((xx * 7 + yy * 13 + st * 5) * 2654435761 >>> 0) % 97; fr(g, P[r % P.length], x + xx, my + yy, 4, 4); }
      g.globalAlpha = 0.9; fr(g, '#1a1220', cx - 23, my - 9, 46, 8); g.globalAlpha = 1; drawText(g, 'CENSORED', cx, my - 8, '#ff8ab0', { align: 'center' });
      if (!d && Math.floor(t * 3) % 2 === 0) { drawText(g, '*squeak*', x + w + 4, y - 14 - bob, '#fff6e0', { outline: '#1a1220' }); }
    } else { // asleep under one blanket, two heads poking out
      const by = y - 5; fr(g, '#1a1220', x + 5, by - 1, w - 10, 7); fr(g, '#e86a8a', x + 6, by, w - 12, 5); fr(g, '#ffb0c8', x + 6, by, w - 12, 1);
      fr(g, '#5a3a22', x + 3, by - 2, 6, 5); fr(g, '#f2c29b', x + 4, by - 1, 4, 3); fr(g, '#c8783a', x + w - 9, by - 2, 6, 5); fr(g, '#f2c29b', x + w - 8, by - 1, 4, 3);
      if (Math.floor(t * 1.5) % 2 === 0) drawText(g, 'z', x + w / 2, by - 10 - Math.round((t * 4) % 6), '#c8d8ff', { outline: '#1a1220' });
    }
    if (d > 0 && d < 1 && Math.floor(t * 6) % 2 === 0) drawText(g, 'pfffft', x + w + 4, y - 8, '#c8d8ff', { outline: '#1a1220' });
  }
  get panel() { return this.lines[this.i]; }
  get pendingChoice() { const p = this.panel; return !!(p && p.choice && p.chosen === undefined); }
  canPick() { const p = this.panel; if (!p || !p.choice) return false; if (this.app.mode !== 'online') return true; return this.app.chars.indexOf(p.choice.by) === (Net.isHost ? 0 : 1); }
  applyPanel() {
    const p = this.panel; if (!p) return; this.chars = 0;
    if (p.move) for (const [k, x] of Object.entries(p.move)) { const a = this.actors[k]; if (a) a.tx = x * 16; }
    for (const a of Object.values(this.actors)) if (!a.npc && !a.keep) a.anim = 'idle';
    if (p.anim) for (const [k, an] of Object.entries(p.anim)) if (this.actors[k]) { this.actors[k].anim = an; this.actors[k].keep = an === 'lie' || an === 'sit'; if (an === 'idle') this.actors[k].keep = false; }
    if (p.dy) for (const [k, v] of Object.entries(p.dy)) if (this.actors[k]) this.actors[k].dy = v;
    if (p.emote) for (const [k, e] of Object.entries(p.emote)) if (this.actors[k]) { this.actors[k].emote = e; this.actors[k].et = e === 'smoke' ? 4 : 2.5; }
    if (p.buzz !== undefined) this.buzz = p.buzz;
    if (p.haze !== undefined) this.haze = p.haze;
    if (p.siren !== undefined) { this.siren = p.siren; if (p.siren) Audio.sfx('error'); }
    if (p.stink !== undefined) this.stink = p.stink;
    if (p.snap !== undefined) { this.snap = p.snap; if (p.snap) Audio.sfx('select'); }
    if (p.shoot) this.shoot = 0;
    if (p.kiss) { Audio.sfx('sparkle'); }
    if (p.light) this.light = p.light;
    if (p.honk) { Audio.sfx('honk'); this.honkT = 1.6; }
    if (p.engine) Audio.sfx('car');
    if (p.flag) { this.flagT = 0; Audio.sfx('whistle'); }
    if (p.chomp) { this.chompT = 0; this.chompHit = false; this.chomper = p.chomp; }
    if (p.rub) { this.rubWho = p.rub; this.rubT = 0; } else this.rubWho = null;
    if (p.artifact && this.app.gotArtifact) this.app.gotArtifact(p.artifact, true);
    if (p.flash) this.flashT = 0.5;
    if (p.drunk !== undefined) this.drunk = p.drunk;
    if (p.hands !== undefined) this.hands = !!p.hands;
    if (p.hi5) { this.hi5 = { who: [].concat(p.hi5), t: 0, hit: false }; for (const k of this.hi5.who) if (this.actors[k]) this.actors[k].anim = 'cheer'; }
    if (p.cam !== undefined) { if (p.cam && !this.cam) { this.camT = 0; Audio.sfx('cheer'); } this.cam = !!p.cam; }
    if (p.cheer) Audio.sfx('cheer');
    if (p.song) { if (p.hold) Audio.holdSong(true); Audio.playSong(p.song); this.songSkin = p.skin || (p.song === 'hypo' ? 'radio' : 'sleeve'); } // each phone plays its own copy when the shared line lands
    if (p.play !== undefined) this.playing = p.play;
    // cinematic beats: cine: { push, fx, fy, slow, slowSec, swell, bars } or 'off'; fade: 0..1 (to black); door: a door shuts
    if (p.cine === 'off') { Cinema.reset(); } else if (p.cine) Cinema.beat(p.cine === true ? {} : p.cine);
    if (p.fade !== undefined) this.fadeT = p.fade;
    if (p.door) Audio.sfx('door_close', 1, 0.7);
    if (p.censor) { const md = p.censor === 'keep' ? this.censor : p.censor; if (md && md !== this.censor) { this.censor = md; this.censorT = 0; } } else this.censor = null;
    if (p.deflate && !this.deflateT) { this.deflateT = 0.001; Audio.sfx('squeak', 0.9, 0.35); }
    if (p.candle !== undefined) this.candle = p.candle;
    if (p.quake) { this.app.shake(p.quake); Audio.sfx('slam'); Audio.sfx('crumble'); }
    // face each other while talking (lying actors keep their pose)
    const m = this.actors.james, j = this.actors.sarah;
    if (m && j) { if (m.anim !== 'lie') m.face = j.x >= m.x ? 1 : -1; if (j.anim !== 'lie') j.face = m.x > j.x ? 1 : -1; }
    if (p.face) for (const [k, f] of Object.entries(p.face)) if (this.actors[k]) this.actors[k].face = f;
    if (p.who !== 'narr' && this.actors[p.who] && this.actors[p.who].npc) { const a = this.actors[p.who]; a.face = (m.x + j.x) / 2 > a.x ? 1 : -1; }
    if (p.winner) { const w = this.app.progress.stats.billiardsWinner; if (w === 'james') p.text = 'Okay, okay. You won. Every shot you called, you missed... except the ones that mattered.'; }
  }
  choose(k) {
    const p = this.panel; if (!p || !p.choice || p.chosen !== undefined) return;
    const o = p.choice.opts[k] || p.choice.opts[0]; p.chosen = k; p.text = o[1]; if (o[2]) p.mood = o[2]; this.chars = 0;
    const st = this.app.progress.stats; (st.answers || (st.answers = {}))[p.choice.id] = k;
    if (o[3]) this.lines.splice(this.i + 1, 0, { ...o[3] });
    Audio.sfx('select');
    if (p.who && this.actors[p.who]) { this.actors[p.who].emote = o[4] || null; this.actors[p.who].et = o[4] ? 2.5 : 0; }
  }
  hitChoice(x, y) { for (const r of this.choiceRects) if (x >= r.x && x <= r.x + r.w && y >= r.y - 2 && y <= r.y + r.h + 2) return r.k; return -1; }
  advance() {
    const p = this.panel; if (!p) return;
    if (this.pendingChoice) return;
    if (this.S && this.S.card && this.titleT > 0.5) { this.titleT = 0.5; return; } // a tap fades the time card instead of skipping a line under it
    if (this.chars < p.text.length) { this.chars = p.text.length; return; }
    this.i++; Audio.sfx('select');
    if (this.i >= this.lines.length) { this.finished = true; return; }
    this.applyPanel();
  }
  update(dt) {
    this.t += dt; this.titleT -= dt; this.fx.update(dt); if (this.honkT > 0) this.honkT -= dt;
    // never hang on a choice only the other phone can make: if that friend is gone (or silent for 90 s) the host picks the first option for both
    if (this.pendingChoice && this.app.mode === 'online' && Net.isHost && !this.canPick()) { this.pickWait = (this.pickWait || 0) + dt; if (this.pickWait > (Net.peer ? 90 : 12)) { this.pickWait = 0; this.choose(0); Net.send({ t: 'cutchoice', i: this.i, k: 0 }, true); } } else this.pickWait = 0;
    const p = this.panel; if (!p) return;
    const txt = this.pendingChoice ? '' : p.text;
    if (this.titleT <= 0) { const before = Math.floor(this.chars); this.chars = Math.min(txt.length || p.text.length, this.chars + dt * [48, 110, 9999][Settings.textSpeed]); if (Math.floor(this.chars) !== before && Math.floor(this.chars) % 3 === 0) Audio.sfx('voice_' + (p.who || 'narr')); }
    const gy = this.groundY || (this.app.VH - 34), ox = Math.round((this.app.VW - 22 * 16) / 2);
    for (const [k, a] of Object.entries(this.actors)) {
      if (a.tx !== null && a.tx !== undefined) { const d = a.tx - a.x; if (Math.abs(d) < 1) { a.x = a.tx; a.tx = null; a.walking = false; } else { a.x += Math.sign(d) * Math.min(Math.abs(d), 60 * dt); a.face = Math.sign(d); a.walking = true; } }
      a.et -= dt; if (a.et <= 0) a.emote = null;
      const hx = ox + a.x, hy = gy - 14 - (a.dy || 0);
      if (a.emote === 'smoke' && Math.random() < 0.08) this.fx.burst('smoke', hx + a.face * 6, hy);
      if (a.emote === 'heart' && Math.random() < 0.04) this.fx.burst('hearts', hx, hy - 10);
      if (a.emote === 'note' && Math.random() < 0.03) this.fx.burst('notes', hx + 4, hy - 12);
    }
    this.updateKaraoke(dt, ox, gy);
    if (this.chompT >= 0) { this.chompT += dt; const m = this.actors.james, j = this.actors[this.chomper] || this.actors.sarah;
      if (!this.chompHit && this.chompT > 0.42) { this.chompHit = true; this.bitten = true; Audio.sfx('chomp'); setTimeout(() => Audio.sfx('hurt'), 90); const ax = ox + m.x + (j.x > m.x ? 5 : -5), ay = gy - 12; this.fx.burst('hearts', ax, ay - 6); this.fx.burst('sparkle', ax, ay); this.fx.burst('stars', ax, ay - 4); m.emote = '!'; m.et = 1.6; m.anim = 'hurt'; if (this.app.shake) this.app.shake(2); if (navigator.vibrate) try { navigator.vibrate(18); } catch (e) {} this.heartGag = { t: 0 }; }
      if (this.chompT > 1.6) this.chompT = -1; }
    if (this.heartGag) this.heartGag.t += dt;
    if (this.flagT >= 0) { this.flagT += dt; if (this.flagT > 0.9 && !this.flagLanded) { this.flagLanded = true; Audio.sfx('land'); } if (this.flagT > 5.5) this.flagT = -1; }
    if (this.rubWho) this.rubT += dt;
    if (this.drunk > 0) for (const k of ['james', 'sarah']) { const a = this.actors[k]; if (a && Math.random() < 0.0035 * this.drunk) this.hics.push({ x: ox + a.x + a.face * 6, y: gy - 30 - (a.dy || 0), t: 0 }); }
    for (const h of this.hics) h.t += dt; this.hics = this.hics.filter(h => h.t < 1.2);
    if (this.hi5) { const h = this.hi5; h.t += dt; if (!h.hit && h.t > 0.38) { h.hit = true; Audio.sfx('punch', 1.7); for (const k of h.who) { const a = this.actors[k]; if (a) this.fx.burst('stars', ox + a.x + a.face * 9, gy - 30 - (a.dy || 0)); } } if (h.t > 1.4) this.hi5 = null; }
    if (this.camT >= 0) this.camT += dt;
    if (p.kiss) { const m = this.actors.james, j = this.actors.sarah; const cx = ox + (m.x + j.x) / 2; if (Math.random() < 0.12) this.fx.burst('hearts', cx, gy - 14); if (Math.random() < 0.3) this.fx.add(cx + (Math.random() - 0.5) * 70, gy - 10 - Math.random() * 60, 0, -6, 1.6, Math.random() < 0.5 ? '#fff1a8' : '#ffb0d0', 1, 0, 1); }
    if (this.haze && Math.random() < 0.05 * this.haze) this.fx.burst('haze', Math.random() * this.app.VW, gy - 20 - Math.random() * 40);
    const bgk = this.S.bg;
    if (bgk === 'parknight' || bgk === 'wild' || this.S.sky === 'stars') if (Math.random() < 0.08) this.fx.add(Math.random() * this.app.VW, gy - Math.random() * 70, (Math.random() - 0.5) * 6, -4, 2.5, '#e8ff8a', 1, 0, 1);
    if (bgk === 'storm' && Math.random() < 0.6) this.fx.add(Math.random() * (this.app.VW + 60), -4, -60, 260, 0.9, '#a8b8d8', 1);
    if (bgk === 'valley' && Math.random() < 0.05) this.fx.add(this.app.VW + 4, Math.random() * gy * 0.7, -25, 6, 12, Math.random() < 0.5 ? '#ffb0c8' : '#ffffff', 1);
    if (S_SNOW(this.S) && Math.random() < 0.5) this.fx.add(Math.random() * (this.app.VW + 40), -4, -8 + Math.random() * 6, 18 + Math.random() * 14, 8, '#ffffff', Math.random() < 0.3 ? 2 : 1);
    if (this.S.cold) for (const k of ['james', 'sarah']) { const a = this.actors[k]; if (a && Math.random() < 0.025) this.fx.add(ox + a.x + a.face * 7, gy - 18 - (a.dy || 0), a.face * 10, -6, 0.9, '#e8f0ff', 2); }
    if (this.playing && this.actors[this.playing] && Math.random() < 0.06) { const a = this.actors[this.playing]; this.fx.burst('notes', ox + a.x + 6, gy - 26); }
    this.flashT = Math.max(0, (this.flashT || 0) - dt);
    if (this.censor) { this.censorT = (this.censorT || 0) + dt; if (this.deflateT) { this.deflateT += dt; if (this.censor === 'mattress' && this.deflateT < 3.2 && (this.sqT = (this.sqT || 0) - dt) <= 0) { this.sqT = 0.9 + Math.random() * 0.5; Audio.sfx('squeak', 0.75 + Math.random() * 0.3, 0.22); } } else if (this.censor === 'mattress' && (this.sqT = (this.sqT || 0) - dt) <= 0) { this.sqT = 0.55 + Math.random() * 0.5; Audio.sfx('squeak', 1.1 + Math.random() * 0.3, 0.16); } }
    { const ft = this.fadeT || 0; this.fadeA = (this.fadeA || 0) + (ft - (this.fadeA || 0)) * Math.min(1, dt * 2.2); }
    if (this.shoot >= 0) { this.shoot += dt; if (this.shoot > 1.6) this.shoot = this.S.sky === 'stars' ? -4 : -1; }
    else if (this.S.sky === 'stars' && this.shoot < -1) { this.shoot += dt * 0.25; if (this.shoot > -1) this.shoot = 0; }
  }
  // ---------- special backdrops ----------
  drawStars(g, VW, gy) {
    const gr = g.createLinearGradient(0, 0, 0, gy); gr.addColorStop(0, '#07061a'); gr.addColorStop(0.6, '#161246'); gr.addColorStop(1, '#3a2a6a'); g.fillStyle = gr; g.fillRect(0, 0, VW, gy + 2);
    const r = R(7);
    // milky way band
    for (let i = 0; i < 420; i++) { const u = r(), x = u * VW, y = gy * 0.15 + u * gy * 0.45 + (r() - 0.5) * 34; g.globalAlpha = 0.18 + r() * 0.25; fr(g, r() < 0.3 ? '#c8b0ff' : '#ffffff', x, y, 1, 1); }
    g.globalAlpha = 0.07; for (let i = 0; i < 12; i++) { const x = i / 11 * VW; g.fillStyle = '#b8a0ff'; g.beginPath(); g.ellipse(x, gy * 0.18 + i / 11 * gy * 0.45, 40, 12, -0.35, 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = 1;
    for (let i = 0; i < 140; i++) { const x = r() * VW, y = r() * (gy - 8), ph = r() * 6.28, big = r() < 0.12; const tw = 0.45 + 0.55 * Math.abs(Math.sin(this.t * (1 + r() * 2) + ph)); g.globalAlpha = tw; fr(g, big ? '#fff6c8' : '#ffffff', x, y, 1, 1); if (big && tw > 0.7) { fr(g, '#fff6c8', x - 1, y, 3, 1); fr(g, '#fff6c8', x, y - 1, 1, 3); } }
    g.globalAlpha = 1;
    // moon
    fr(g, '#fff1c8', VW - 62, 60, 10, 12); fr(g, '#fff1c8', VW - 63, 62, 12, 8); fr(g, '#e8d8a8', VW - 59, 63, 3, 2); fr(g, '#e8d8a8', VW - 56, 67, 2, 2); g.globalAlpha = 0.12; g.fillStyle = '#fff1c8'; g.beginPath(); g.arc(VW - 57, 66, 14, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
    if (this.shoot >= 0 && this.shoot < 1.6) { const k = this.shoot / 1.2, x = VW * 0.2 + k * VW * 0.45, y = 14 + k * 40; for (let s = 0; s < 14; s++) { g.globalAlpha = Math.max(0, (1 - s / 14) * (1 - Math.max(0, k - 0.85) * 6)); fr(g, '#fffbe0', x - s * 3, y - s * 1.3, 2, 1); } g.globalAlpha = 1; }
    // distant tree line
    for (let x = 0; x < VW; x += 6) { const h = 8 + Math.round(Math.abs(Math.sin(x * 0.13)) * 9 + Math.abs(Math.sin(x * 0.051)) * 6); fr(g, '#0e0c24', x, gy - h, 6, h); }
  }
  // FIRST KISS staging: the car at a red light, seen through the windshield. Sarah drives (right of frame), James rides shotgun.
  // panel.light = 'red' | 'green' recolours the signal and the glow on the glass; panel.honk = the car behind them.
  drawCarScene(g, VW, VH, gy) {
    const L = this.light || 'red', cx = Math.round(VW / 2);
    const sky = g.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, '#0e0c22'); sky.addColorStop(1, '#2a2048'); g.fillStyle = sky; g.fillRect(0, 0, VW, VH);
    for (let i = 0; i < 26; i++) fr(g, '#fff6e0', (i * 61 + 13) % VW, (i * 23) % Math.round(gy * 0.4), 1, 1);
    // town silhouettes + warm windows
    for (let i = 0, x = -6; x < VW; i++) { const w = 22 + (i * 37) % 26, h = 30 + (i * 53) % 46; fr(g, i % 2 ? '#1a1630' : '#221c3a', x, gy - 22 - h, w, h + 22); for (let wy = gy - 18 - h; wy < gy - 26; wy += 9) for (let wx = x + 3; wx < x + w - 4; wx += 7) if (((wx * 7 + wy * 3 + i) % 5) === 0) fr(g, '#ffd98a', wx, wy, 3, 4); x += w + 2; }
    fr(g, '#2a2834', 0, gy - 22, VW, VH); fr(g, '#3a3846', 0, gy - 22, VW, 1);
    for (let x = (Math.floor(this.t * 0) % 40) - 20; x < VW; x += 40) fr(g, '#d8d0a0', x, gy - 8, 18, 2); // lane dashes (stopped)
    // the signal, hanging over the intersection
    const sx = Math.min(VW - 26, cx + 112), sy = Math.max(46, gy - 100); fr(g, '#1a1a22', 0, sy + 2, VW, 1); fr(g, '#14141a', sx - 6, sy, 13, 34); fr(g, '#2a2a34', sx - 5, sy + 1, 11, 32);
    const lamp = (yy, col, on) => { fr(g, on ? col : '#3a3440', sx - 3, yy, 7, 7); if (on) { g.globalAlpha = 0.28; g.fillStyle = col; g.beginPath(); g.arc(sx + 0.5, yy + 3.5, 11, 0, 7); g.fill(); g.globalAlpha = 1; } };
    lamp(sy + 3, '#ff4a4a', L === 'red'); lamp(sy + 13, '#ffc84a', L === 'yellow'); lamp(sy + 23, '#4aff8a', L === 'green');
    // cabin interior behind them: seats + rear window (the honking car's headlights show up here)
    fr(g, '#120e18', cx - 66, gy - 40, 132, 28); fr(g, '#1e1a2a', cx - 48, gy - 38, 96, 9);
    if (this.honkT > 0) { const fl = Math.floor(this.honkT * 10) % 2; g.globalAlpha = fl ? 0.95 : 0.6; fr(g, '#fff6c8', cx - 30, gy - 36, 7, 4); fr(g, '#fff6c8', cx + 23, gy - 36, 7, 4); g.globalAlpha = 0.18; g.fillStyle = '#fff6c8'; g.fillRect(cx - 48, gy - 38, 96, 9); g.globalAlpha = 1; }
    fr(g, '#3a2a3a', cx - 34, gy - 30, 24, 16); fr(g, '#3a2a3a', cx + 10, gy - 30, 24, 16); fr(g, '#4a3648', cx - 33, gy - 30, 22, 2); fr(g, '#4a3648', cx + 11, gy - 30, 22, 2); // headrests / seat backs
  }
  drawCarFront(g, VW, VH, gy) {
    const L = this.light || 'red', cx = Math.round(VW / 2), body = '#c8604a', dark = '#8a3a2c', hi = '#e88a6a';
    // windshield glass tint + the signal's glow washing over them
    g.globalAlpha = 0.12; g.fillStyle = '#9ac8ff'; g.fillRect(cx - 66, gy - 40, 132, 28); g.globalAlpha = 0.14; g.fillStyle = L === 'red' ? '#ff3a4a' : L === 'green' ? '#3aff8a' : '#ffc84a'; g.fillRect(cx - 66, gy - 40, 132, 28); g.globalAlpha = 1;
    fr(g, '#ffffff', cx - 56, gy - 38, 1, 8); fr(g, '#ffffff', cx - 54, gy - 38, 1, 4); // glare
    // frame: roof, pillars, mirror, then hood/dash covering their laps
    fr(g, body, cx - 74, gy - 48, 148, 8); fr(g, hi, cx - 70, gy - 48, 140, 1); fr(g, body, cx - 74, gy - 48, 8, 36); fr(g, body, cx + 66, gy - 48, 8, 36);
    fr(g, '#1a1620', cx - 6, gy - 40, 12, 3); fr(g, '#5a6a8a', cx - 5, gy - 39, 10, 1); fr(g, '#ffd75e', cx - 1, gy - 37, 2, 3); // mirror + a little air freshener tree
    fr(g, '#2a1a24', cx - 66, gy - 16, 132, 4); // dash
    const wx = cx + 22; g.strokeStyle = '#1a1620'; g.lineWidth = 2; g.beginPath(); g.ellipse(wx, gy - 14, 7, 3, 0, Math.PI, 0); g.stroke(); // steering wheel top
    fr(g, body, cx - 80, gy - 12, 160, VH); fr(g, hi, cx - 80, gy - 12, 160, 1); fr(g, dark, cx - 80, gy + 6, 160, 2);
    for (const hx of [cx - 70, cx + 52]) { fr(g, '#fff4c8', hx, gy - 4, 18, 6); g.globalAlpha = 0.2; g.fillStyle = '#fff4c8'; g.beginPath(); g.ellipse(hx + 9, gy + 6, 30, 8, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
    fr(g, '#1a1620', cx - 22, gy + 2, 44, 6); for (let i = 0; i < 6; i++) fr(g, '#3a3440', cx - 20 + i * 7, gy + 3, 5, 4); // grille
    fr(g, '#f2e8c8', cx - 9, gy + 10, 18, 5); drawText(g, 'CT', cx, gy + 10, '#2a4a8a', { align: 'center' }); // plate
    if (this.honkT > 0) { const k = Math.min(1, (1.6 - this.honkT) * 5); drawText(g, 'HONNNK!', Math.round(cx - 96 - (1 - k) * 20), gy - 56 + Math.round(Math.sin(this.t * 40)), '#ffe680', { align: 'center', outline: '#1a1220' }); }
    if (L === 'green' && this.honkT <= 0 && Math.floor(this.t * 2) % 2) drawText(g, 'GREEN', Math.min(VW - 26, cx + 112), Math.max(46, gy - 100) + 38, '#4aff8a', { align: 'center', outline: '#1a1220' });
  }
  drawInterior(g, VW, VH, gy) {
    // Shooters: wood-panel pool hall with neon sign, bar and hanging lamp
    fr(g, '#2a1a1e', 0, 0, VW, gy); for (let x = 0; x < VW; x += 12) { fr(g, '#33201f', x, 0, 1, gy); }
    fr(g, '#4a2c22', 0, gy - 34, VW, 34); fr(g, '#6a3e2a', 0, gy - 35, VW, 2); for (let x = 4; x < VW; x += 24) fr(g, '#3a2219', x, gy - 30, 18, 26);
    const ox = Math.round((VW - 22 * 16) / 2);
    // neon sign
    const fl = Math.sin(this.t * 17) > 0.96 ? 0.4 : 1, nx = ox + 6 * 16, ny = 56;
    g.globalAlpha = 0.18 * fl; g.fillStyle = '#ff4aa0'; g.beginPath(); g.ellipse(nx, ny + 6, 52, 18, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
    fr(g, '#1a0e14', nx - 40, ny - 3, 80, 18); drawText(g, 'SHOOTERS', nx, ny + 2, fl > 0.5 ? '#ff7ac0' : '#7a3a5a', { align: 'center', outline: '#5a1a3a' });
    fr(g, '#7affd0', nx - 38, ny + 13, 76, 1);
    // bar counter + shelves
    const bx = ox + 15 * 16; fr(g, '#3a2018', bx - 6, gy - 66, 120, 2);
    const bot = ['#5ad0a0', '#ffb05a', '#e85a4a', '#9ad0ff', '#ffd75e'];
    for (let i = 0; i < 14; i++) { const x = bx - 2 + i * 8; fr(g, bot[i % 5], x, gy - 76, 3, 10); fr(g, bot[i % 5], x + 1, gy - 79, 1, 3); }
    fr(g, '#5a3020', bx - 10, gy - 22, 130, 22); fr(g, '#8a5232', bx - 12, gy - 24, 134, 3); fr(g, '#2a1610', bx - 10, gy - 2, 130, 2);
    for (const sx of [bx + 4, bx + 40, bx + 76]) { fr(g, '#c84a3a', sx - 5, gy - 14, 12, 3); fr(g, '#3a3a44', sx, gy - 11, 2, 11); }
    // drinks on the bar
    for (const dx of [bx + 22, bx + 30]) { fr(g, '#ffb03a', dx, gy - 31, 5, 7); fr(g, '#fff6e0', dx, gy - 33, 5, 2); fr(g, '#d08a2a', dx + 5, gy - 29, 1, 3); }
    // pool table with hanging lamp
    const tx = ox + 2 * 16; fr(g, '#2a2a34', tx + 30, 0, 1, 40); fr(g, '#3a7a5a', tx + 14, 40, 34, 6); fr(g, '#ffe8a0', tx + 18, 46, 26, 1);
    g.globalAlpha = 0.1; g.fillStyle = '#ffe8a0'; g.beginPath(); g.moveTo(tx + 18, 46); g.lineTo(tx + 44, 46); g.lineTo(tx + 70, gy - 10); g.lineTo(tx - 8, gy - 10); g.fill(); g.globalAlpha = 1;
    fr(g, '#5a3020', tx - 4, gy - 22, 70, 6); fr(g, '#2a8a4a', tx - 2, gy - 23, 66, 3); fr(g, '#3a2018', tx, gy - 16, 4, 16); fr(g, '#3a2018', tx + 58, gy - 16, 4, 16);
    for (const [bxx, c] of [[8, '#ffd75e'], [14, '#e84a4a'], [22, '#3a5ad0'], [40, '#fff6e0'], [48, '#1a1a1a']]) fr(g, c, tx + bxx, gy - 25, 3, 2);
    // floor
    fr(g, '#5a3a28', 0, gy, VW, VH - gy); for (let x = 0; x < VW; x += 16) fr(g, '#4a2e20', x, gy, 1, VH - gy); fr(g, '#7a5236', 0, gy, VW, 1);
  }
  // hand in hand: a little linked-hands bridge between them when close; a fan's high-five hand on taps
  drawHands(g, ox, gy) {
    const m = this.actors.james, j = this.actors.sarah; if (!m || !j) return;
    if (this.hands && m.anim !== 'lie' && j.anim !== 'lie' && Math.abs(m.x - j.x) < 30 && Math.abs((m.dy || 0) - (j.dy || 0)) < 3) {
      const dir = j.x >= m.x ? 1 : -1, ph = this.drunk ? Math.sin(this.t * 2.3) * 1.5 * this.drunk : 0;
      const x0 = Math.round(ox + m.x + dir * 5), x1 = Math.round(ox + j.x - dir * 5), y = gy - 9 - (m.dy || 0) + Math.round(ph * 0.5);
      const L = Math.min(x0, x1), W = Math.max(2, Math.abs(x1 - x0));
      fr(g, '#1a1220', L, y - 1, W, 4); fr(g, '#f0c8a8', L, y, W, 2); fr(g, '#d8a888', L + Math.floor(W / 2) - 1, y - 1, 3, 4); fr(g, '#f0c8a8', L + Math.floor(W / 2) - 1, y, 3, 2);
      if (Math.random() < 0.01) this.fx.burst('hearts', L + W / 2, y - 6);
    }
    if (this.hi5) { const h = this.hi5, k2 = Math.min(1, h.t / 0.38), out = h.t > 1.0 ? Math.min(1, (h.t - 1.0) * 3) : 0;
      for (const k of h.who) { const a = this.actors[k]; if (!a) continue; const hx = Math.round(ox + a.x + a.face * 12), hy = Math.round(gy - 10 - (a.dy || 0) - (k2 - out) * 22);
        const al = Math.max(0, gy - 14 - (a.dy || 0) - hy); fr(g, '#1a1220', hx - 2, hy, 5, al); fr(g, k === 'james' ? '#a87050' : '#e8b090', hx - 1, hy + 1, 3, Math.max(0, al - 1)); fr(g, '#1a1220', hx - 3, hy - 4, 7, 5); fr(g, k === 'james' ? '#a87050' : '#e8b090', hx - 2, hy - 3, 5, 3);
        if (h.hit && h.t < 0.9) drawText(g, 'SLAP!', hx, hy - 12, '#ffd75e', { align: 'center', outline: '#1a1220' }); } }
  }
  drawProp(g, pr, x, gy) {
    if (pr.from !== undefined && this.i < pr.from) return;
    if (pr.until !== undefined && this.i >= pr.until) return;
    const k = pr.k;
    if (k === 'car') { // hatchback, rear (trunk) on the left
      const c = pr.c || '#c8604a', cd = '#8a3a2c', w = 60;
      fr(g, c, x, gy - 16, w, 11); fr(g, c, x + 12, gy - 26, 30, 10); fr(g, cd, x, gy - 6, w, 2); fr(g, '#ffe8a0', x + w - 3, gy - 14, 3, 3); fr(g, '#e84a4a', x, gy - 14, 2, 3);
      fr(g, pr.night ? '#3a4a7a' : '#a8d0e8', x + 15, gy - 24, 11, 7); fr(g, pr.night ? '#3a4a7a' : '#a8d0e8', x + 28, gy - 24, 11, 7);
      for (const wx of [x + 8, x + 42]) { fr(g, '#1a1a22', wx, gy - 8, 11, 8); fr(g, '#8a8a9a', wx + 4, gy - 5, 3, 3); }
      if (pr.driver && (pr.driverUntil === undefined || this.i < pr.driverUntil)) { // someone waiting in the car: face in the driver window, glancing at the mirror
        const f = this.app.faces[pr.driver]; const wx = x + 28, wy = gy - 24; g.save(); g.beginPath(); g.rect(wx, wy, 11, 7); g.clip();
        const mirror = Math.floor(this.t / 1.6) % 3 === 2, bob = Math.round(Math.sin(this.t * 2)) * 0.5;
        g.drawImage(mirror ? this.app.flipped(f) : f, wx + (mirror ? 0 : -1), wy - 2 + bob); g.restore();
        fr(g, '#2a2a30', wx + 3, wy, 5, 2); if (mirror) fr(g, '#d8e8f0', wx + 4, wy, 3, 1);
        if (pr.open === undefined && Math.floor(this.t * 2) % 7 === 0) fr(g, '#ffffff', wx + 9, wy + 1, 1, 1);
      }
      if (pr.open && (pr.openFrom === undefined || this.i >= pr.openFrom)) { fr(g, cd, x - 2, gy - 36, 4, 20); fr(g, c, x - 1, gy - 36, 14, 4); fr(g, '#2a1a22', x + 1, gy - 16, 10, 6); if (!pr.blanketOut || this.i < pr.blanketOut) { fr(g, '#c84a5a', x + 2, gy - 15, 8, 4); fr(g, '#ffd75e', x + 4, gy - 15, 1, 4); } }
      return;
    }
    if (k === 'lamp') { fr(g, '#3a3a4a', x, gy - 54, 2, 54); fr(g, '#3a3a4a', x - 3, gy - 56, 8, 3); fr(g, pr.on ? '#ffe8a0' : '#6a6a7a', x - 2, gy - 53, 6, 2); if (pr.on) { g.globalAlpha = 0.12 + Math.sin(this.t * 2) * 0.02; g.fillStyle = '#ffe8a0'; g.beginPath(); g.moveTo(x - 2, gy - 52); g.lineTo(x + 4, gy - 52); g.lineTo(x + 22, gy); g.lineTo(x - 20, gy); g.fill(); g.globalAlpha = 1; } return; }
    if (k === 'pathsign') { fr(g, '#6a4a32', x, gy - 26, 3, 26); fr(g, '#3a7a4a', x - 33, gy - 44, 70, 22); fr(g, '#fff6e0', x - 32, gy - 43, 68, 1); drawText(g, 'FARMINGTON', x + 2, gy - 41, '#fff6e0', { align: 'center' }); drawText(g, 'CANAL TRAIL', x + 2, gy - 32, '#ffe8a0', { align: 'center' }); return; }
    if (k === 'blanket') { const w = pr.w || 64; fr(g, '#c84a5a', x - w / 2, gy - 2, w, 3); for (let i = 0; i < w; i += 8) fr(g, '#ffd75e', x - w / 2 + i, gy - 2, 2, 3); fr(g, '#8a2a3a', x - w / 2, gy + 1, w, 1); return; }
    if (k === 'stripes') { for (let i = 0; i < (pr.n || 6); i++) fr(g, '#e8e0c8', x + i * 40, gy + 3, 2, 10); return; }
    if (k === 'stall') { const cols = pr.c || ['#e85a4a', '#fff6e0']; fr(g, '#6a4228', x - 28, gy - 30, 3, 30); fr(g, '#6a4228', x + 25, gy - 30, 3, 30); for (let i = 0; i < 8; i++) fr(g, cols[i % 2], x - 30 + i * 8, gy - 38, 8, 9); fr(g, '#8a5a36', x - 30, gy - 14, 60, 4); fr(g, '#5a3a22', x - 28, gy - 10, 56, 10);
      const goods = pr.goods || ['#fff6e0', '#fff6e0', '#e8d0a0', '#ffd75e']; goods.forEach((c, i) => { fr(g, c, x - 24 + i * 12, gy - 18, 8, 4); fr(g, '#ffffff', x - 23 + i * 12, gy - 19, 6, 1); }); if (pr.sign) drawText(g, pr.sign, x, gy - 48, '#fff6e0', { align: 'center', outline: '#3a2018' }); return; }
    if (k === 'camera') { fr(g, '#3a2a1a', x - 6, gy - 22, 1, 22); fr(g, '#3a2a1a', x + 5, gy - 22, 1, 22); fr(g, '#3a2a1a', x, gy - 22, 1, 22); fr(g, '#5a3a22', x - 8, gy - 34, 16, 12); fr(g, '#2a1a12', x + 8, gy - 32, 6, 8); fr(g, '#1a1a1a', x + 13, gy - 31, 3, 6); fr(g, '#c8a040', x - 6, gy - 33, 3, 2); if (this.flashT > 0) { g.globalAlpha = Math.min(1, this.flashT * 3); fr(g, '#ffffff', x - 4, gy - 42, 8, 6); g.globalAlpha = 1; } return; }
    if (k === 'steps') { for (let i = 0; i < 4; i++) fr(g, i % 2 ? '#a89a8a' : '#b8aa9a', x - 50 + i * 6, gy - 16 + i * 4, 100 - i * 12 + 24, 4); fr(g, '#6a8ab0', x - 120, gy - 2, 70, 3); return; }
    if (k === 'stove') { fr(g, '#2a2a30', x - 10, gy - 24, 20, 24); fr(g, '#3a3a44', x - 9, gy - 23, 18, 2); fr(g, '#2a2a30', x - 2, gy - 70, 4, 46); const lit = this.S.fire ?? 1; if (lit) { fr(g, '#ff8a3a', x - 6, gy - 16, 12, 8); fr(g, '#ffd75e', x - 3, gy - 14, 6, 5); if (Math.random() < 0.3) this.fx.add(x + (Math.random() - 0.5) * 8, gy - 16, 0, -12, 0.6, '#ffb05a', 1); g.globalAlpha = 0.12; g.fillStyle = '#ffb05a'; g.beginPath(); g.arc(x, gy - 12, 40, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; } else fr(g, '#4a3a3a', x - 6, gy - 16, 12, 8); return; }
    if (k === 'woodpile') { for (let r2 = 0; r2 < 3; r2++) for (let i = 0; i < 4 - r2; i++) { fr(g, '#8a5a36', x - 14 + i * 8 + r2 * 4, gy - 7 - r2 * 6, 7, 6); fr(g, '#d8b088', x - 12 + i * 8 + r2 * 4, gy - 5 - r2 * 6, 3, 2); } return; }
    if (k === 'bed') { fr(g, '#5a3a22', x - 30, gy - 12, 60, 12); fr(g, '#5a3a22', x - 30, gy - 22, 4, 22); fr(g, '#e8e0d0', x - 26, gy - 16, 12, 4); fr(g, pr.c || '#c84a5a', x - 14, gy - 16, 42, 5); for (let i = 0; i < 42; i += 6) fr(g, '#ffd75e', x - 14 + i, gy - 16, 2, 5); return; }
    if (k === 'hammock') { // orange two-person hammock between two trees (their real one), gently swaying
      const w = pr.w || 70, sw = Math.sin(this.t * 1.4) * (pr.swing ?? 2); for (const tx of [x - w / 2, x + w / 2]) { fr(g, '#5a3a28', tx - 3, gy - 64, 6, 64); fr(g, '#3e6a4a', tx - 16, gy - 86, 32, 22); fr(g, '#3e6a4a', tx - 11, gy - 94, 22, 10); fr(g, '#5a8a5a', tx - 8, gy - 90, 10, 8); fr(g, '#e8dcc4', tx - 3, gy - 42, 6, 2); }
      for (let i = 0; i <= w - 8; i++) { const u = i / (w - 8), y = gy - 40 + Math.sin(u * Math.PI) * 16, xx = x - w / 2 + 4 + i + Math.sin(u * Math.PI) * sw; fr(g, '#ff8a3a', xx, y - 2, 1, 4); fr(g, '#d8642a', xx, y + 2, 1, 1); if (i % 5 === 0) fr(g, '#ffb070', xx, y - 2, 1, 1); } return; }
    if (k === 'kayaks') { // two kayaks pulled up on the bank, paddles crossed
      fr(g, '#1a1220', x - 34, gy - 7, 40, 7); fr(g, '#d84a4a', x - 33, gy - 6, 38, 5); fr(g, '#2a1e3a', x - 22, gy - 6, 8, 2); fr(g, '#1a1220', x - 4, gy - 13, 40, 7); fr(g, '#ffd75e', x - 3, gy - 12, 38, 5); fr(g, '#2a1e3a', x + 8, gy - 12, 8, 2);
      for (let i = 0; i < 26; i++) { fr(g, '#c8a070', x - 10 + i, gy - 22 + Math.round(i * 0.6), 1, 1); fr(g, '#c8a070', x - 10 + i, gy - 6 - Math.round(i * 0.6), 1, 1); } fr(g, '#d84a4a', x - 13, gy - 24, 4, 4); fr(g, '#ffd75e', x + 15, gy - 24, 4, 4); return; }
    if (k === 'footbridge') { // the walking bridge over the river (they jump off it)
      const w = pr.w || 160; fr(g, '#3a7ab0', x - w / 2 - 40, gy - 2, w + 80, 4); fr(g, '#6a4a38', x - w / 2, gy - 50, w, 5); fr(g, '#8a6a50', x - w / 2, gy - 50, w, 2); for (let i = 0; i <= w; i += 10) fr(g, '#5a3a28', x - w / 2 + i, gy - 62, 2, 12); fr(g, '#8a6a50', x - w / 2, gy - 63, w, 2); fr(g, '#5a3a28', x - w / 2 + 8, gy - 45, 5, 45); fr(g, '#5a3a28', x + w / 2 - 13, gy - 45, 5, 45); return; }
    if (k === 'record') { // the old record player on a little cabinet by the window; spins while June Christy plays
      const on = Audio.songKey === 'simple' && Audio.songState === 'playing';
      fr(g, '#5a3a24', x - 12, gy - 18, 24, 18); fr(g, '#7a5232', x - 12, gy - 18, 24, 2); fr(g, '#3a2418', x - 1, gy - 14, 2, 10); fr(g, '#c8a070', x - 8, gy - 12, 3, 1); fr(g, '#c8a070', x + 5, gy - 12, 3, 1);
      fr(g, '#2a1a12', x - 13, gy - 24, 26, 6); fr(g, '#4a2e1c', x - 13, gy - 24, 26, 1); fr(g, '#1a1220', x - 9, gy - 23, 14, 4); fr(g, '#2a2630', x - 8, gy - 23, 12, 3); fr(g, '#d84a3a', x - 3, gy - 22, 2, 1);
      const a = on ? this.t * 6 : 0; fr(g, '#8a8698', x - 2 + Math.round(Math.cos(a) * 4), gy - 22, 1, 1);
      fr(g, '#c8c8d0', x + 7, gy - 26, 1, 3); fr(g, '#c8c8d0', x + 3, gy - 26, 5, 1); fr(g, '#e8e0d0', x + 2, gy - 25, 2, 1);
      if (on) for (let i = 0; i < 2; i++) { const ph = (this.t * 0.6 + i * 0.5) % 1, nx = x - 4 + i * 8 + Math.round(Math.sin(ph * 6 + i) * 3), ny = gy - 30 - Math.round(ph * 22); g.globalAlpha = 1 - ph; fr(g, '#3a2a40', nx, ny, 1, 5); fr(g, '#3a2a40', nx - 2, ny + 4, 3, 2); fr(g, '#3a2a40', nx + 1, ny, 2, 1); g.globalAlpha = 1; }
      return;
    }
    if (k === 'hathooks') { // cottage door: a row of hooks, every cap he ever wore; hair ties looped on the last hook
      fr(g, '#5a3a24', x - 1, gy - 50, 3, 50); fr(g, '#5a3a24', x - 6, gy - 2, 13, 2); x += 0; gy += 14; fr(g, '#6a4228', x - 30, gy - 58, 60, 4); const caps = [['#6e5e50', '#4a3e36'], ['#4a4a52', '#2e2e36'], ['#1e1a22', '#d8b04a'], ['#e8dcc4', '#b8a888'], ['#22365c', '#141f38']];
      caps.forEach(([c, d], i) => { const hx = x - 26 + i * 12; fr(g, '#c8a070', hx + 2, gy - 55, 2, 3); fr(g, c, hx - 1, gy - 52, 9, 4); fr(g, d, hx + 4, gy - 49, 5, 1); }); const ties = ['#e86a9a', '#ffd75e', '#8a4ab0', '#b49ae0']; ties.forEach((c, i) => { fr(g, c, x + 30 + (i % 2) * 3, gy - 52 + i * 3, 4, 2); }); return; }
    if (k === 'dock') { fr(g, '#3a7ab0', x - 70, gy - 2, 140, 4); fr(g, '#6a4a38', x - 36, gy - 10, 72, 5); fr(g, '#8a6a50', x - 36, gy - 10, 72, 2); for (let i = 0; i < 4; i++) fr(g, '#4a3428', x - 34 + i * 22, gy - 5, 3, 5); return; }
    if (k === 'amp') { // Chrome's little combo amp, pedalboard and open case on the plaza
      fr(g, '#2a2a32', x - 8, gy - 16, 16, 14); fr(g, '#1a1a22', x - 7, gy - 15, 14, 8); fr(g, '#c8c8d0', x - 5, gy - 13, 10, 5);
      fr(g, '#1a1a20', x + 9, gy - 5, 14, 4); fr(g, '#3a2a8a', x + 10, gy - 4, 3, 2); fr(g, '#8a2a2a', x + 14, gy - 4, 3, 2); fr(g, '#2a6a3a', x + 18, gy - 4, 3, 2);
      fr(g, '#1a1220', x - 20, gy - 3, 12, 4); fr(g, '#6a2a32', x - 19, gy - 2, 10, 2); fr(g, '#3a8a4a', x - 17, gy - 2, 3, 2);
      return;
    }
    if (k === 'fans') { // a sea of black-and-gold fans streaming in: three bobbing rows, flags, foam fingers, arms up on cheers
      const VW = this.app.VW, cheer = this.hi5 || (this.panel && (this.panel.cheer || this.panel.anim)) ? 1 : 0;
      for (let row = 2; row >= 0; row--) { const sp = 9 + row * 2, base = gy - 2 - row * 9, off = (this.t * (pr.walk ? 6 + row * 3 : 0)) % sp;
        for (let i = -1; i < VW / sp + 1; i++) { const cx = Math.round(i * sp - off + row * 4), seed = (i * 7 + row * 13) & 15, bob = Math.round(Math.sin(this.t * 5 + i * 1.3 + row) * 1);
          const shirt = seed % 3 === 0 ? '#d8b04a' : '#1e1a22', skin = ['#e8b090', '#a87050', '#c88a5f', '#7a4a30'][seed & 3], hy = base - 16 + bob;
          fr(g, shirt, cx - 3, hy + 6, 7, 10); fr(g, skin, cx - 2, hy, 5, 6); if (seed % 4 === 1) fr(g, '#1e1a22', cx - 3, hy - 1, 7, 2); if (seed % 5 === 2) fr(g, '#d8b04a', cx - 2, hy - 1, 5, 1);
          if ((cheer && seed % 2) || seed % 6 === 0) { const up = Math.round(Math.sin(this.t * 9 + i) * 1); fr(g, skin, cx - 5, hy - 4 + up, 2, 8); fr(g, skin, cx + 4, hy - 4 - up, 2, 8); }
          if (seed === 9) { fr(g, '#d8b04a', cx + 3, hy - 10, 4, 7); fr(g, '#d8b04a', cx + 4, hy - 13, 2, 3); } // foam finger
          if (seed === 4 && row === 2) { fr(g, '#5a4a3a', cx + 4, hy - 16, 1, 16); fr(g, '#1e1a22', cx + 5, hy - 16, 10, 7); fr(g, '#d8b04a', cx + 9, hy - 14, 2, 3); } } }
      g.globalAlpha = 0.2; fr(g, '#1a1220', 0, gy - 3, VW, 3); g.globalAlpha = 1; return; }
    if (k === 'jumbotron') { // KISS CAM on the big screen: heart frame, their faces, flashing bulbs
      const W = 112, H = 62, L0 = Math.round(x - W / 2), T0 = pr.y || 46, on = this.cam, k2 = on ? Math.min(1, this.camT * 3) : 0;
      fr(g, '#3a3a44', x - 3, T0 + H, 6, gy - T0 - H); fr(g, '#1a1220', L0 - 3, T0 - 3, W + 6, H + 6); fr(g, '#2a2a34', L0 - 2, T0 - 2, W + 4, H + 4); fr(g, '#0a0a14', L0, T0, W, H);
      for (let i = 0; i < 16; i++) { const lit = on ? (Math.floor(this.t * 8) + i) % 2 : 0; fr(g, lit ? '#ffd75e' : '#5a4a2a', L0 + 3 + i * 7, T0 - 2, 2, 1); fr(g, lit ? '#ff6a9a' : '#4a2a3a', L0 + 3 + i * 7, T0 + H + 1, 2, 1); }
      if (this.flagT > 0.9) { fr(g, '#e8c020', L0, T0, W, H); fr(g, '#1a1220', L0, T0 + 11, W, 1); drawText(g, 'FLAG ON THE PLAY!', x, T0 + 3, '#1a1220', { align: 'center' }); drawText(g, 'TOO MUCH TONGUE', x, T0 + 22, '#1a1220', { align: 'center' }); drawText(g, '5 YARD PENALTY', x, T0 + 36, '#c83a2a', { align: 'center' }); if (Math.floor(this.t * 4) % 2) { fr(g, '#1a1220', x - 4, T0 + 50, 8, 6); fr(g, '#e8c020', x - 3, T0 + 51, 6, 4); } return; }
      if (!on) { drawText(g, 'WHO DAT', x, T0 + 24, '#d8b04a', { align: 'center' }); for (let i = 0; i < 6; i++) fr(g, '#d8b04a', L0 + 10 + i * 17, T0 + 44 + (Math.floor(this.t * 3 + i) % 2) * 2, 6, 4); return; }
      g.save(); g.beginPath(); g.rect(L0, T0, W, H); g.clip();
      fr(g, '#3a1a3a', L0, T0, W, H); g.fillStyle = '#ff6a9a'; g.globalAlpha = 0.12; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x, T0 + H / 2 + 6, 10 + i * 12 + (this.t * 20) % 12, 0, Math.PI * 2); g.fill(); } g.globalAlpha = 1;
      const hs = this.app.heroSprites || {}; const fj = hs.james && hs.james.idle[0][0], fs = hs.sarah && hs.sarah.idle[0][1];
      const kiss = this.panel && this.panel.kiss, gap = kiss ? 7 : 12 - Math.round(k2 * 3);
      if (fj) g.drawImage(fj, Math.round(x - gap - fj.width * 2 / 2 - 4), T0 + 14, fj.width * 2, fj.height * 2);
      if (fs) g.drawImage(fs, Math.round(x + gap - fs.width * 2 / 2 + 4), T0 + 14, fs.width * 2, fs.height * 2);
      g.restore();
      // heart frame + header
      g.globalAlpha = k2; fr(g, '#ff6a9a', L0, T0, W, 11); drawText(g, 'KISS CAM', x, T0 + 2, '#fff6e0', { align: 'center', outline: '#8a1a4a' });
      const hb = Math.round(Math.sin(this.t * 6) * 1); for (const [hx, hy] of [[L0 + 8, T0 + 18], [L0 + W - 14, T0 + 18], [L0 + 8, T0 + H - 12], [L0 + W - 14, T0 + H - 12]]) { fr(g, '#ff6a9a', hx, hy + hb, 3, 3); fr(g, '#ff6a9a', hx + 3, hy + hb, 3, 3); fr(g, '#ff6a9a', hx + 1, hy + 3 + hb, 4, 2); fr(g, '#ff6a9a', hx + 2, hy + 5 + hb, 2, 1); }
      g.globalAlpha = 1; return; }
    if (k === 'bleachers') { // stadium stands behind the heroes: stepped concrete rows + a bobbing crowd in black and gold
      for (let r = 0; r < 4; r++) { const yy = gy - 4 - r * 8, w = 220; fr(g, r % 2 ? '#6a6a78' : '#7a7a88', x - w / 2, yy, w, 8); fr(g, '#4a4a58', x - w / 2, yy + 7, w, 1); }
      for (let i = 0; i < 26; i++) { const r = 2 + (i % 2), cx = x - 104 + i * 8 + (r % 2) * 4, bob = Math.round(Math.sin(this.t * 4 + i * 1.7) * 1); if (Math.abs(cx - x - 24) < 7) continue; fr(g, i % 3 ? '#1e1a22' : '#d8b04a', cx - 2, gy - 4 - r * 8 - 6 + bob, 5, 6); fr(g, ['#e8b090', '#a87050', '#7a4a30', '#f0c8a8'][i % 4], cx - 1, gy - 4 - r * 8 - 10 + bob, 3, 4); }
      return; }
    if (k === 'spartfront') { // Spartaints: cream stucco corner bar, red-white awning, neon sign with a little Spartan helmet, pizza in the window
      const W = 150, H = 92, L0 = x - W / 2, T0 = gy - H, fl = Math.sin(this.t * 7) > -0.85 ? 1 : 0.35; fr(g, '#1a1220', L0 - 1, T0 - 1, W + 2, H + 1); fr(g, '#e8d8b8', L0, T0, W, H); for (let r = 4; r < H; r += 9) fr(g, '#d8c8a8', L0, T0 + r, W, 1);
      fr(g, '#1a1220', x - 58, T0 + 4, 116, 20); fr(g, '#2a1a2a', x - 57, T0 + 5, 114, 18); g.globalAlpha = fl; drawText(g, 'SPARTAINTS', x + 8, T0 + 10, '#ff6a5a', { align: 'center', outline: '#5a1a1a' }); g.globalAlpha = 1;
      fr(g, '#d8a83a', x - 50, T0 + 8, 12, 9); fr(g, '#c84a3a', x - 46, T0 + 5, 4, 4); fr(g, '#1a1220', x - 48, T0 + 12, 8, 2); fr(g, '#d8a83a', x - 49, T0 + 16, 2, 3); // helmet
      for (let i = 0; i < W + 8; i += 10) { fr(g, '#c84a3a', L0 - 4 + i, T0 + 26, 5, 9); fr(g, '#fff6e0', L0 + 1 + i, T0 + 26, 5, 9); } fr(g, '#1a1220', L0 - 4, T0 + 35, W + 8, 1);
      for (const wx of [L0 + 10, L0 + 100]) { fr(g, '#5a3a28', wx - 2, T0 + 44, 44, 34); fr(g, '#ffd890', wx, T0 + 46, 40, 30); fr(g, '#c8904a', wx + 8, T0 + 62, 24, 6); fr(g, '#c8402a', wx + 10, T0 + 62, 20, 4); fr(g, '#ffe090', wx + 12, T0 + 62, 3, 2); fr(g, '#ffe090', wx + 22, T0 + 63, 3, 2); }
      g.globalAlpha = fl; drawText(g, 'OPEN', L0 + 120, T0 + 49, '#ff6a5a', { align: 'center' }); g.globalAlpha = 1; drawText(g, 'PIZZA', L0 + 30, T0 + 49, '#8a3a2a', { align: 'center' });
      fr(g, '#3a2418', x - 13, T0 + 44, 26, 48); fr(g, '#8a2a2a', x - 11, T0 + 46, 22, 46); fr(g, '#ffd890', x - 7, T0 + 50, 14, 14); fr(g, '#ffd75e', x + 7, T0 + 70, 2, 2);
      drawText(g, 'PIZZA * GRINDERS * BAR', x, T0 + 39, '#5a3a28', { align: 'center' }); return; }
    if (k === 'barfront') { // fictional French Quarter bar: weathered brick, candlelit arched windows, iron balcony, hanging anvil sign
      const W = 132, H = 96, L0 = x - W / 2, T0 = gy - H; fr(g, '#1a1220', L0 - 1, T0 - 1, W + 2, H + 1); fr(g, '#7a4636', L0, T0, W, H);
      for (let r = 0; r < H; r += 5) for (let c = (r / 5) % 2 ? 4 : 0; c < W; c += 9) fr(g, ((r * 7 + c * 3) % 11) < 3 ? '#8a5444' : '#6a3a2c', L0 + c, T0 + r, 8, 4);
      fr(g, '#c8a888', L0 + 8, T0 + 30, 22, 14); fr(g, '#b89878', L0 + 90, T0 + 60, 26, 12); fr(g, '#c8a888', L0 + 100, T0 + 10, 14, 8); // plaster patches
      fr(g, '#2a1a22', L0 - 4, T0 + 34, W + 8, 2); for (let i = 0; i <= W + 8; i += 5) fr(g, '#2a1a22', L0 - 4 + i, T0 + 22, 1, 12); fr(g, '#2a1a22', L0 - 4, T0 + 22, W + 8, 1); // iron balcony
      const flick = 0.75 + 0.25 * Math.sin(this.t * 9) * Math.sin(this.t * 3.3);
      for (const wx of [L0 + 12, L0 + 92]) { fr(g, '#3a2418', wx - 2, T0 + 46, 32, 34); g.globalAlpha = flick; fr(g, '#ffc86a', wx, T0 + 50, 28, 28); fr(g, '#ffe8b0', wx + 10, T0 + 62, 8, 10); g.globalAlpha = 1; fr(g, '#3a2418', wx + 13, T0 + 50, 2, 28); fr(g, '#3a2418', wx, T0 + 63, 28, 2); fr(g, '#5a3420', wx - 6, T0 + 46, 5, 34); fr(g, '#5a3420', wx + 29, T0 + 46, 5, 34); }
      fr(g, '#3a2418', x - 14, T0 + 44, 28, 52); fr(g, '#6a4228', x - 12, T0 + 46, 24, 50); for (let i = 0; i < 4; i++) fr(g, '#5a3620', x - 12 + i * 6, T0 + 46, 1, 50); fr(g, '#ffd75e', x + 7, T0 + 72, 2, 2);
      fr(g, '#1a1220', x - 50, T0 + 2, 100, 14); fr(g, '#2a3a2a', x - 49, T0 + 3, 98, 12); drawText(g, "THE BLACKSMITH'S REST", x, T0 + 6, '#ffd75e', { align: 'center' });
      fr(g, '#1a1220', L0 + W, T0 + 40, 14, 1); fr(g, '#1a1220', L0 + W + 12, T0 + 40, 1, 4); fr(g, '#2a2a30', L0 + W + 6, T0 + 44, 12, 4); fr(g, '#2a2a30', L0 + W + 9, T0 + 48, 6, 3); fr(g, '#2a2a30', L0 + W + 7, T0 + 51, 10, 2); // anvil sign
      g.globalAlpha = 0.18 * flick; fr(g, '#ffc86a', L0 + 4, gy - 3, W - 8, 3); g.globalAlpha = 1; return; }
    if (k === 'booth') { // border crossing booth
      fr(g, '#3a4a3a', x - 22, gy - 48, 44, 48); fr(g, '#5a6a4a', x - 20, gy - 46, 40, 14); drawText(g, 'BORDER', x, gy - 42, '#fff6e0', { align: 'center' });
      fr(g, '#1a2018', x - 16, gy - 30, 32, 16); fr(g, '#c8e0ff', x - 14, gy - 28, 28, 12); fr(g, '#6a5a3a', x - 22, gy - 12, 44, 3);
      fr(g, '#8a6a3a', x + 18, gy - 36, 8, 4); // stamp pad
      return;
    }
    if (k === 'hottub') {
      fr(g, '#5a4a38', x - 40, gy - 8, 80, 10); fr(g, '#8a6a48', x - 38, gy - 14, 76, 8);
      fr(g, '#6a5a40', x - 42, gy - 4, 84, 6);
      fr(g, '#2a5a78', x - 34, gy - 12, 68, 10); fr(g, '#4a90b8', x - 30, gy - 11, 60, 6); fr(g, '#c8e8f0', x - 18, gy - 10, 16, 2);
      if (pr.steam !== false) for (let i = 0; i < 9; i++) { const hx = x - 24 + i * 6 + Math.sin(this.t * 1.4 + i) * 3, hy = gy - 18 - (this.t * 10 + i * 7) % 26; g.globalAlpha = 0.3 + 0.15 * Math.sin(this.t * 2 + i); fr(g, '#e8f0f8', hx, hy, 4 + (i % 2), 4); } g.globalAlpha = 1;
      return;
    }
    if (k === 'falls') { // water curtain, layered mist
      for (let i = 0; i < 18; i++) { const xx = x - 10 + (i * 5 + Math.floor(this.t * 40 + i * 9) % 7) % 54; const h = 50 + (i * 13) % 30; fr(g, i % 3 ? '#c8e0f0' : '#e8f4ff', xx, gy - h, 3, h); }
      g.globalAlpha = 0.2; fr(g, '#ffffff', x - 8, gy - 58, 48, 16); g.globalAlpha = 1;
      if (Math.random() < 0.4) this.fx.add(x + (Math.random() - 0.3) * 40, gy - 8, (Math.random() - 0.5) * 10, -8, 0.8, '#e8f4ff', 2);
      return;
    }
    if (k === 'poncho') { // spare yellow poncho on a hook (they also wear them — drawn on the actors)
      fr(g, '#5a3a22', x, gy - 28, 2, 8); fr(g, '#e8c040', x - 8, gy - 22, 16, 18); fr(g, '#fff6a0', x - 2, gy - 20, 4, 3); fr(g, '#d8a020', x - 8, gy - 6, 16, 2);
      return;
    }
    if (k === 'zipbooth') {
      fr(g, '#4a3a2a', x - 18, gy - 40, 36, 40); fr(g, '#6a8ab0', x - 14, gy - 36, 28, 14); fr(g, '#c8e8ff', x - 12, gy - 34, 24, 10);
      const open = pr.openFrom !== undefined && this.i >= pr.openFrom;
      fr(g, open ? '#3a8a4a' : '#8a3a3a', x - 16, gy - 18, 32, 10); drawText(g, open ? 'OPEN' : 'BACK TOMORROW', x, gy - 15, '#fff6e0', { align: 'center' });
      return;
    }
    if (k === 'van') { const bb = building('van'); g.drawImage(bb, Math.round(x - bb.width / 2), gy - bb.height + 2); return; }
    if (k === 'boxes') { for (let i = 0; i < (pr.n || 3); i++) { const bx = x - 12 + (i % 2) * 12, by = gy - 10 - Math.floor(i / 2) * 10; fr(g, '#8a6a42', bx, by, 12, 10); fr(g, '#c8a060', bx + 1, by + 1, 10, 8); fr(g, '#8a6a42', bx + 5, by + 1, 2, 8); } if (pr.label) drawText(g, pr.label, x, gy - 34, '#fff6e0', { align: 'center', outline: '#3a2018' }); return; }
    if (k === 'luna') { if (pr.cat) drawLunaCat(g, x, gy + (pr.dy || 0), this.t, pr.f || 1, pr.act || 'sit', false); else drawLuna(g, x, gy + (pr.dy || 0) + (pr.rise ? -Math.min(40, (this.t - (this.riseT0 || (this.riseT0 = this.t))) * 12) : 0), this.t, pr.f || 1); return; }
    if (k === 'trail') { const w = (pr.n || 8) * 16; fr(g, '#8a7458', x, gy, w, 7); fr(g, '#b8a27c', x, gy, w, 3); fr(g, '#6a5640', x, gy + 7, w, 1); for (let i = 0; i < w; i += 7) fr(g, (i * 13) % 5 < 2 ? '#d8c8a0' : '#7a6448', x + i, gy + 1 + (i * 3) % 5, 2, 1); return; }
    if (k === 'lotpatch') { const w = (pr.n || 6) * 16; fr(g, '#3e3a48', x, gy, w, 48); fr(g, '#5a5666', x, gy, w, 2); for (let i = 0; i < w; i += 5) fr(g, i % 11 < 5 ? '#4a4654' : '#34303e', x + i, gy + 3 + (i * 7) % 40, 2, 1); fr(g, '#2a2630', x + w - 2, gy, 2, 48); return; }
    if (k === 'tallgrass') { const w = (pr.n || 6) * 16; for (let i = 0; i < w; i += 3) { const h = 7 + (i * 7) % 9, sw = Math.round(Math.sin(this.t * 1.4 + i * 0.3) * 1); fr(g, (i * 5) % 7 < 3 ? '#3a7a3a' : '#4a9a4a', x + i + sw, gy - h, 1, h); } for (let i = 4; i < w; i += 17) { const c = ['#ffd75e', '#fff6e0', '#ff9ac8', '#c8a0ff'][(i / 17 | 0) % 4]; fr(g, c, x + i, gy - 11 - (i * 3) % 5, 2, 2); }
      if (pr.fire) for (let i = 0; i < 7; i++) { const fx = x + ((i * 53 + this.t * (6 + i)) % w), fy = gy - 18 - ((i * 29) % 30) - Math.sin(this.t * 1.3 + i) * 4; g.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin(this.t * 2 + i)); fr(g, '#e8ff8a', fx, fy, 1, 1); g.globalAlpha = 1; } return; }
    if (k === 'dog') { drawDog(g, pr.d, x, gy, this.t + x, pr.f || 1, pr.act || 'pant', !!pr.mv); return; }
    if (k === 'couch') { fr(g, '#1a1220', x - 31, gy - 17, 62, 17); fr(g, '#7a8a4a', x - 30, gy - 16, 60, 15); fr(g, '#5a6a34', x - 30, gy - 16, 6, 15); fr(g, '#5a6a34', x + 24, gy - 16, 6, 15); fr(g, '#9aa860', x - 22, gy - 10, 44, 3); fr(g, '#c8b060', x - 4, gy - 14, 6, 4); return; }
    if (k === 'table') { // dinner outside the cottage: tomatoes and mashed potatoes
      fr(g, '#6a4a2a', x - 30, gy - 16, 60, 4); fr(g, '#5a3a22', x - 26, gy - 12, 3, 12); fr(g, '#5a3a22', x + 23, gy - 12, 3, 12); fr(g, '#fff6e0', x - 30, gy - 17, 60, 2); for (let i = 0; i < 60; i += 6) fr(g, '#e85a6a', x - 30 + i, gy - 17, 3, 2);
      if (pr.food === undefined || this.i >= pr.food) {
        fr(g, '#e8e0d0', x - 22, gy - 21, 16, 4); for (let i = 0; i < 4; i++) { fr(g, '#d8302a', x - 21 + i * 4, gy - 24 - (i % 2), 4, 4); fr(g, '#4a9a3a', x - 20 + i * 4, gy - 25 - (i % 2), 2, 1); }
        fr(g, '#e8e0d0', x + 4, gy - 21, 18, 4); fr(g, '#fff6d8', x + 6, gy - 26, 14, 5); fr(g, '#fff6d8', x + 9, gy - 28, 8, 2); fr(g, '#ffd75e', x + 11, gy - 27, 4, 2);
        if (Math.random() < 0.06) this.fx.add(x + 13 + (Math.random() - 0.5) * 6, gy - 30, 0, -8, 1.2, '#ffffff', 1);
      }
      return;
    }
    if (k === 'garden') { for (let i = 0; i < (pr.n || 5); i++) { const tx = x + i * 9; fr(g, '#5a3a22', tx, gy - 20, 1, 20); fr(g, '#4a8a3a', tx - 3, gy - 16, 7, 9); fr(g, '#5aa04a', tx - 2, gy - 18, 5, 3); fr(g, '#e8402a', tx - 3, gy - 12 + (i % 2) * 3, 3, 3); fr(g, '#e8402a', tx + 2, gy - 9, 3, 3); } return; }
    if (k === 'condos') { // Sarah's sister's place: a row of SEVEN connected white condos, a chimney (fireplace) on each; hers is the END unit on the far right, with the stoop
      const night = pr.day ? 0 : 1, W1 = 46, WE = 66, R = x + 60, endL = R - WE, L0 = endL - 6 * W1, wallT = gy - 66, roofT = wallT - 16;
      const white = night ? '#d6d4e2' : '#f4f2ea', line = night ? '#c4c2d4' : '#e2dfd6', trim = night ? '#fbfaff' : '#ffffff', roof = night ? '#3e3a52' : '#5e5a6e', roofHi = night ? '#544e6a' : '#78748a', brick = night ? '#6a4a4a' : '#9a5a4a';
      // one continuous side-gabled roof over the row
      for (let i = 0; i < 16; i++) fr(g, i === 0 ? roofHi : roof, L0 - 4 + Math.round(i * 0.5), roofT + i, (R + 4) - (L0 - 4) - i, 1);
      fr(g, white, L0, wallT, R - L0, 66); for (let y = wallT + 4; y < gy; y += 6) fr(g, line, L0, y, R - L0, 1);
      for (let u = 0; u < 7; u++) {
        const ul = u < 6 ? L0 + u * W1 : endL, uw = u < 6 ? W1 : WE, mine = u === 6, dx = mine ? x + 27 : ul + Math.round(uw / 2);
        if (u > 0) { fr(g, night ? '#b4b2c6' : '#d0ccc4', ul - 1, roofT + 2, 2, 66 + 14); } // party wall poking through the roof
        // chimney: each unit has its own fireplace (warm glow + a curl of smoke at night)
        const cx0 = ul + (mine ? uw - 16 : uw - 12); fr(g, brick, cx0, roofT - 12, 7, 16); fr(g, night ? '#3a2a2a' : '#5a3a32', cx0 - 1, roofT - 13, 9, 2);
        if (night) { const fl = 0.5 + 0.5 * Math.sin(this.t * 3 + u * 1.7); g.globalAlpha = 0.25 + 0.2 * fl; fr(g, '#ffb45a', cx0 + 2, roofT - 14, 3, 1); g.globalAlpha = 1; }
        for (let q = 0; q < 3; q++) { const sp = ((this.t * 6 + u * 9 + q * 7) % 21), sxp = cx0 + 3 + Math.round(Math.sin((this.t + q) * 1.3 + u) * 2 + sp * 0.25); g.globalAlpha = Math.max(0, 0.45 - sp * 0.02) * (night ? 1 : 0.7); fr(g, night ? '#9a96b0' : '#d8d8e0', sxp, roofT - 16 - Math.round(sp), 2 + (q % 2), 2); g.globalAlpha = 1; }
        // upstairs windows
        for (const wx of mine ? [ul + 10, ul + 40] : [ul + 7, ul + 26]) { const lit = night && ((u * 5 + wx) % 3 === 0 || mine); fr(g, '#8a8698', wx - 1, wallT + 7, 15, 17); fr(g, lit ? '#ffd98a' : night ? '#3a4466' : '#9ac0d8', wx, wallT + 8, 13, 15); fr(g, '#8a8698', wx + 6, wallT + 8, 1, 15); fr(g, trim, wx - 2, wallT + 23, 17, 2); }
        // ground floor: a window that flickers with fireplace light, and the front door
        const gw = mine ? ul + 4 : (dx > ul + uw / 2 ? ul + 5 : ul + uw - 19); const fire = night && (u % 2 === 0 || mine); const fl2 = fire ? (Math.floor(this.t * 7 + u) % 3) : 0;
        if (!mine) { fr(g, '#8a8698', gw - 1, gy - 39, 15, 17); fr(g, fire ? ['#ffb45a', '#ffc26a', '#ffa848'][fl2] : night ? '#3a4466' : '#9ac0d8', gw, gy - 38, 13, 15); fr(g, trim, gw - 2, gy - 23, 17, 2); }
        const dw = mine ? 16 : 12, dh = mine ? 30 : 26, dX = (mine ? dx : ul + uw - 9 - (u % 2 ? uw - 18 : 0)) - Math.floor(dw / 2), dY = gy - (mine ? 12 : 4) - dh;
        fr(g, trim, dX - 2, dY - 3, dw + 4, dh + 3); fr(g, ['#3a4a6a', '#5a3a3a', '#2e4a3a', '#4a3a5a', '#3a4a6a', '#5a4a2e', '#7a2a3a'][u], dX, dY, dw, dh); fr(g, '#e8c878', dX + dw - 4, dY + Math.round(dh / 2), 2, 2);
        if (!mine) { fr(g, '#c8c4bc', dX - 3, gy - 4, dw + 6, 4); fr(g, '#2a2830', dX + dw + 3, dY + 6, 2, 3); }
        if (mine) { fr(g, night ? '#ffe6a8' : '#bcd8e8', dX + 3, dY + 3, dw - 6, 8); fr(g, '#2a2830', dX + dw + 4, dY + 4, 4, 6); fr(g, '#ffe8a0', dX + dw + 5, dY + 7, 2, 2); if (night) { g.globalAlpha = 0.18; g.fillStyle = '#ffe8a0'; g.beginPath(); g.arc(dX + dw + 6, dY + 8, 16, 0, 7); g.fill(); g.globalAlpha = 1; } }
      }
      fr(g, trim, L0 - 2, wallT - 2, R - L0 + 4, 2);
      // HER stoop: three concrete steps + iron rails at the end unit (same footprint as before, so sitting heights match)
      fr(g, '#b0aca4', x + 4, gy - 12, 46, 4); fr(g, '#bcb8b0', x, gy - 8, 54, 4); fr(g, '#c8c4bc', x - 4, gy - 4, 62, 4); fr(g, '#8a8680', x - 4, gy - 1, 62, 1);
      for (const rx of [x - 6, x + 58]) { fr(g, '#2a2830', rx, gy - 20, 1, 20); fr(g, '#2a2830', rx + (rx < x ? 0 : -8), gy - 20, 9, 1); fr(g, '#2a2830', rx + (rx < x ? 4 : -4), gy - 14, 1, 14); }
      fr(g, '#3a5a3a', R - 4, gy - 10, 14, 10); fr(g, '#4a7a4a', R - 2, gy - 12, 10, 3); // shrub at the end of the row
      return;
    }
    if (k === 'porch') { // house front with a lit porch and steps
      fr(g, '#5a4a6a', x - 70, gy - 88, 140, 88); for (let y = gy - 86; y < gy; y += 5) fr(g, '#4a3c5a', x - 70, y, 140, 1);
      for (let i = 0; i < 18; i++) fr(g, '#3a2a3a', x - 76 + i * 2, gy - 88 - i, 152 - i * 4, 1);
      fr(g, '#ffd27a', x - 56, gy - 66, 22, 18); fr(g, '#5a3a3a', x - 46, gy - 66, 2, 18); fr(g, '#5a3a3a', x - 56, gy - 58, 22, 1);
      fr(g, '#2a1e2a', x + 18, gy - 52, 18, 40); fr(g, '#4a2e2a', x + 20, gy - 50, 14, 38); fr(g, '#ffd75e', x + 31, gy - 32, 1, 2);
      fr(g, '#ffe8a0', x + 40, gy - 50, 4, 4); g.globalAlpha = 0.16; g.fillStyle = '#ffe8a0'; g.beginPath(); g.arc(x + 42, gy - 48, 16, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
      fr(g, '#8a7a7a', x + 4, gy - 12, 46, 4); fr(g, '#9a8a8a', x, gy - 8, 54, 4); fr(g, '#aa9a9a', x - 4, gy - 4, 62, 4); fr(g, '#6a5a5a', x - 4, gy - 1, 62, 1);
      fr(g, '#3a5a3a', x - 64, gy - 10, 14, 10); fr(g, '#4a7a4a', x - 62, gy - 12, 10, 3); return;
    }
  }
  draw(g) {
    const VW = this.app.VW, VH = this.app.VH; const camX = this.t * 4, S = this.S;
    const gy = this.groundY = VH - 34;
    const b = Settings.motion ? this.buzz : 0, wx = b ? Math.round(Math.sin(this.t * 1.6) * 2 * b) : 0, wy = b ? Math.round(Math.sin(this.t * 2.3) * b) : 0;
    const zoomed = Cinema.begin(g, VW, VH); // camera push on big beats (the dialogue box stays put)
    g.save(); if (b) g.translate(wx, wy);
    if (S.sky === 'stars') this.drawStars(g, VW, gy);
    else if (S.interior === 'brewhaha') { const ox0 = Math.round((VW - 22 * 16) / 2); drawClub(g, VW, VH, this.t, { floorY: gy, stageX: ox0 + 6 * 16, stageW: 120, neonX: ox0 + 15 * 16, neonY: 68, boardX: ox0 + 19 * 16 }); }
    else if (S.interior === 'cabin') this.drawCabin(g, VW, VH, gy);
    else if (S.interior && S.interior.startsWith('pont_')) { const ox1 = Math.round((VW - 22 * 16) / 2); const f = { pont_ext: drawPontExterior, pont_lobby: drawPontLobby, pont_room: drawPontRoom, pont_cafe: drawPontCafe, pont_roof: drawPontRoof }[S.interior]; f(g, VW, VH, gy, this.t, ox1, S.nightv || 0); }
    else if (S.interior === 'car') this.drawCarScene(g, VW, VH, gy);
    else if (S.interior === 'apartment') this.drawApartment(g, VW, VH, gy);
    else if (S.interior) this.drawInterior(g, VW, VH, gy);
    else drawBackground(g, this.bg, camX, 0, VW, VH, this.t);
    if (S.night) { g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#3a3a78'; g.fillRect(0, 0, VW, VH); g.restore(); g.globalAlpha = 0.5; g.fillStyle = '#fff6e0'; for (let i = 0; i < 22; i++) g.fillRect((i * 53 + 17) % VW, (i * 29) % Math.round(VH * 0.35), 1, 1); g.globalAlpha = 1; }
    if (!S.interior && (!this.ground || this.ground.width !== VW)) {
      const [c, gg] = mkCanvas(VW, 48); const tsx = Math.ceil(VW / 16);
      if (S.lot) { fr(gg, '#4a4654', 0, 0, VW, 48); fr(gg, '#6a6474', 0, 0, VW, 2); for (let i = 0; i < 160; i++) fr(gg, Math.random() < 0.5 ? '#3e3a48' : '#56525e', Math.random() * VW, 2 + Math.random() * 46, 1, 1); }
      else for (let x = 0; x < tsx; x++) for (let y = 0; y < 3; y++) drawSolidTile(gg, this.ts, x * 16, y * 16, x, y, { u: y === 0, d: false, l: false, r: false }, y);
      this.ground = c;
    }
    // stage offset so the scene fits the screen width
    const ox = Math.round((VW - 22 * 16) / 2);
    if (S.set) { const bb = building(S.set[0]); g.drawImage(bb, ox + S.set[1] * 16 - bb.width / 2, gy - bb.height); }
    if (!S.interior) g.drawImage(this.ground, 0, gy);
    for (const pr of S.props || []) this.drawProp(g, pr, ox + pr.x * 16, gy);
    if (S.sky === 'stars') { g.globalAlpha = 0.25; g.fillStyle = '#0a0820'; g.fillRect(0, gy, VW, VH - gy); g.globalAlpha = 1; }
    const p0 = this.panel;
    if (p0 && p0.kiss) { const m = this.actors.james, j = this.actors.sarah; const cx = ox + (m.x + j.x) / 2, cy = gy - 8; const rr = 46 + Math.sin(this.t * 2) * 4; const grd = g.createRadialGradient(cx, cy, 2, cx, cy, rr); grd.addColorStop(0, 'rgba(255,190,220,0.55)'); grd.addColorStop(1, 'rgba(255,190,220,0)'); g.fillStyle = grd; g.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); }
    if (this.censor) this.drawCensor(g, ox, gy);
    for (const [k, a] of Object.entries(this.actors)) {
      if (this.censor && !a.npc) continue; // the censored bit: the two of them are under the mosaic
      if (S.hideUntil && S.hideUntil[k] !== undefined && this.i < S.hideUntil[k]) continue; // e.g. still sitting in her car
      let frm;
      if (a.npc) { const spr = this.app.npcSprites[k]; if (!spr) continue; const talking = this.panel && this.panel.who === k && this.chars < this.panel.text.length; const strum = !talking && spr.play && this.playing === k; const set = talking ? spr.talk : strum ? spr.play : spr.idle; frm = set[Math.floor(this.t * (talking ? 8 : strum ? 4 : 2)) % set.length]; if (a.face > 0) frm = this.app.flipped(frm); }
      else {
        const swap = (S.capFrom !== undefined && this.i >= S.capFrom) || (S.capUntil !== undefined && this.i < S.capUntil);
        const set = heroGray(k, this.gray, swap ? (k === 'james' ? 'nocap' : 'cap') : '');
        let an = a.walking ? 'run' : a.anim; const talking = this.panel && this.panel.who === k && this.chars < this.panel.text.length;
        if (an === 'lie') { const f2 = (set.idle || set.sit)[0][a.face > 0 ? 1 : 0]; g.save(); g.translate(Math.round(ox + a.x), gy - Math.round(f2.width / 2) + 1 - (a.dy || 0)); g.rotate(a.face > 0 ? Math.PI / 2 : -Math.PI / 2); g.drawImage(f2, -Math.round(f2.width / 2), -Math.round(f2.height / 2)); g.restore(); this.drawEmote(g, a, ox + a.x + a.face * 8, gy - 22); continue; }
        if (an === 'idle' && talking) an = 'talk';
        const frames = set[an] || set.idle; frm = frames[Math.floor(this.t * (an === 'run' ? 10 : 3)) % frames.length][a.face < 0 ? 1 : 0];
      }
      const shv = a.anim === 'shiver' ? (Math.floor(this.t * 20) % 2 ? 1 : -1) : 0;
      const x = Math.round(ox + a.x - frm.width / 2) + shv, y = gy - frm.height + 1 - (a.dy || 0);
      g.globalAlpha = 0.25; g.fillStyle = '#1a1220'; g.fillRect(ox + a.x - 6, gy - (a.dy || 0), 12, 1); g.globalAlpha = 1;
      if (k === this.chomper && this.chompT >= 0 && this.chompT < 1.0) { const t2 = this.chompT, m = this.actors.james, dir = m.x > a.x ? 1 : -1;
        const lean = t2 < 0.3 ? -2 * (t2 / 0.3) : t2 < 0.42 ? -2 + 8 * ((t2 - 0.3) / 0.12) : 6 * Math.max(0, 1 - (t2 - 0.42) / 0.5);
        const sy = t2 < 0.3 ? 1 - 0.12 * (t2 / 0.3) : t2 < 0.5 ? 1.12 : 1 + 0.12 * Math.max(0, 1 - (t2 - 0.5) / 0.3), sx = 2 - sy;
        g.save(); g.translate(Math.round(x + frm.width / 2 + dir * lean), y + frm.height); g.scale(sx, sy); g.drawImage(frm, -frm.width / 2, -frm.height); g.restore();
        if (t2 > 0.42 && t2 < 1.0) { const k2 = Math.min(1, (t2 - 0.42) * 8), cxp = ox + (m.x + a.x) / 2, cyp = y - 26 - Math.round((t2 - 0.42) * 10); g.globalAlpha = Math.min(1, (1.0 - t2) * 4); drawText(g, 'CHOMP!', cxp, cyp, '#ff8ab8', { align: 'center', outline: '#1a1220', scale: k2 > 0.6 ? 1 : 1 }); g.globalAlpha = 1; }
      } else if (this.drunk > 0 && (k === 'james' || k === 'sarah') && a.anim !== 'lie' && a.anim !== 'sit') { const ph = k === 'james' ? 0 : 2.1, sw = Math.sin(this.t * 2.3 + ph) * 0.09 * this.drunk, dx2 = Math.round(Math.sin(this.t * 1.7 + ph) * 1.5 * this.drunk);
        g.save(); g.translate(x + frm.width / 2 + dx2, y + frm.height); g.rotate(sw); g.drawImage(frm, -Math.round(frm.width / 2), -frm.height); g.restore();
      } else g.drawImage(frm, x, y);
      // yellow ponchos in the tunnel (and anywhere a worn poncho is flagged)
      if ((k === 'james' || k === 'sarah') && (S.props || []).some(pr => pr.k === 'poncho' && (pr.who === k || pr.wear))) {
        fr(g, '#e8c040', x + 2, y + 10, frm.width - 4, 10); fr(g, '#fff08a', x + Math.floor(frm.width / 2) - 1, y + 10, 3, 3);
      }
      // Sarah's French Market ring + earring glint once she owns them
      if (k === 'sarah' && this.app.progress) {
        const A = this.app.progress.artifacts || [];
        if (A.includes('m419') && Math.floor(this.t * 4) % 4 !== 2) { const hx = x + (a.face > 0 ? frm.width - 3 : 1), hy = y + 16; fr(g, '#e8c878', hx, hy, 2, 1); if (Math.floor(this.t * 6) % 6 === 0) fr(g, '#fff6e0', hx, hy - 1, 1, 1); }
        if (A.some(id => id.startsWith('j3') && id !== 'm419') && Math.floor(this.t * 5 + 1) % 5 === 0) { const ex = x + (a.face > 0 ? frm.width - 2 : 0), ey = y + 7; fr(g, '#fff6e0', ex, ey, 1, 1); }
      }
      if (k === 'james' && this.bitten || k === 'james' && this.rubWho === 'james') { const ax = Math.round(ox + a.x + (this.actors.sarah && this.actors.sarah.x > a.x ? 4 : -5)), ay = y + 15; fr(g, '#e8508a', ax, ay, 1, 1); fr(g, '#e8508a', ax + 2, ay, 1, 1); fr(g, '#e8508a', ax, ay + 2, 1, 1); fr(g, '#e8508a', ax + 2, ay + 2, 1, 1);
        if (this.rubWho === 'james') { const wob = Math.round(Math.sin(this.rubT * 14) * 1.5); fr(g, '#1a1220', ax - 1 + wob, ay - 1, 4, 3); fr(g, '#f0c8a8', ax + wob, ay, 2, 1); if (Math.floor(this.rubT * 3) % 2 === 0) { fr(g, '#c8e8ff', ax - 3, ay - 5, 1, 2); fr(g, '#c8e8ff', ax + 4, ay - 6, 1, 2); } } }
      if (k === 'james' && this.heartGag && this.heartGag.t < 4.5) { const t = this.heartGag.t, hx0 = Math.round(ox + a.x - 18), hy0 = y - 30; g.globalAlpha = Math.min(1, (4.5 - t) * 2);
        for (let i = 0; i < 3; i++) { const half = i === 2 && t > 0.55, shk = i === 2 && t > 0.2 && t < 0.55 ? (Math.floor(t * 30) % 2 ? 1 : -1) : 0; g.drawImage(healthHeart('james', half ? 'half' : 'full'), hx0 + i * 12 + shk, hy0); }
        if (t > 0.55 && t < 2.6) drawText(g, '-1/2', hx0 + 40, hy0 - 2 - Math.round((t - 0.55) * 5), '#fff6e0', { outline: '#1a1220' }); g.globalAlpha = 1; }
      if (a.emote === 'smoke') { fr(g, '#6a4a8a', ox + a.x + a.face * 7 - 1, y + 16, 4, 2); fr(g, '#ff8a3a', ox + a.x + a.face * 7, y + 15, 2, 1); }
      if (a.npc && NPCS[k] && NPCS[k].inst && !NPCS[k].raven && !NPCS[k].chrome) this.drawInst(g, NPCS[k].inst, Math.round(ox + a.x), y, a.face, this.playing === k);
      if (a.anim === 'shiver' && Math.random() < 0.02) this.fx.add(ox + a.x + 6, y + 4, 4, -4, 0.6, '#c8e0ff', 1);
      this.drawEmote(g, a, ox + a.x, y - 10);
    }
    this.drawHands(g, ox, gy);
    if (S.interior === 'car') this.drawCarFront(g, VW, VH, gy);
    if (S.interior === 'brewhaha') { for (let i = 0; i < 7; i++) { const x = ox + 1 * 16 + i * 46; drawFan(g, x, VH - 4, i, this.t, this.panel && this.panel.laugh ? 'laugh' : 'idle'); if (i < 6) drawTable(g, x + 23, VH - 8); } }
    this.fx.draw(g, 0, 0);
    for (const h of this.hics) { g.globalAlpha = Math.min(1, (1.2 - h.t) * 3); drawText(g, 'hic!', h.x, h.y - Math.round(h.t * 10), '#fff6c8', { align: 'center', outline: '#1a1220' }); } g.globalAlpha = 1;
    if (this.flagT >= 0) { const m = this.actors.james, j = this.actors.sarah, f = this.actors.bubba || m; const t2 = Math.min(1, this.flagT / 0.9);
      const sx = ox + f.x, sy = gy - 50, ex = ox + m.x + 1, ey = gy - 25 - (m.dy || 0); const fx2 = sx + (ex - sx) * t2, fy = sy + (ey - sy) * t2 - Math.sin(t2 * Math.PI) * 26;
      g.save(); g.translate(Math.round(fx2), Math.round(fy)); g.rotate(t2 < 1 ? Math.sin(this.flagT * 18) * 0.6 : 0.25); const fl = t2 < 1 ? Math.round(Math.sin(this.flagT * 25) * 1.5) : 0;
      fr(g, '#1a1220', -5, -5 + fl, 11, 8); fr(g, '#ffd23a', -4, -4 + fl, 9, 6); fr(g, '#fff0a0', -3, -3 + fl, 3, 1); fr(g, '#e8e0d0', -1, 2, 3, 3); g.restore(); }
    if (this.haze) { g.globalAlpha = 0.12 * this.haze; g.fillStyle = '#b08aff'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 0.08 * this.haze; for (let i = 0; i < 5; i++) { const hx = ((i * 97 + this.t * (6 + i * 2)) % (VW + 120)) - 60; g.fillStyle = '#e8d8ff'; g.beginPath(); g.ellipse(hx, gy - 30 - i * 12, 60, 14, 0, 0, Math.PI * 2); g.fill(); } g.globalAlpha = 1; }
    if (this.stink) { if (!this.waves) this.waves = []; if (Math.random() < 0.06 * this.stink) this.waves.push({ x: Math.random() * VW, y: gy + 4, a: 1 }); this.waves = this.waves.filter(w => (w.y -= 0.35, w.a -= 0.004) > 0); g.fillStyle = '#9ae86a'; for (const w of this.waves) { g.globalAlpha = w.a * 0.55; for (let i = 0; i < 14; i++) g.fillRect(Math.round(w.x + Math.sin(w.y / 9 + i / 2) * 4), Math.round(w.y - i * 2), 1, 2); } g.globalAlpha = 1; }
    if (this.siren) { const ph = Math.floor(this.t * 3) % 2; const grd = g.createLinearGradient(ph ? 0 : VW, 0, ph ? VW * 0.5 : VW * 0.5, 0); grd.addColorStop(0, ph ? 'rgba(255,60,80,0.32)' : 'rgba(70,120,255,0.32)'); grd.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = grd; g.fillRect(0, 0, VW, VH); }
    if (S.cold) { g.globalAlpha = 0.08; g.fillStyle = '#c8e0ff'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
    if (this.flashT > 0) { g.globalAlpha = Math.min(1, this.flashT * 2); g.fillStyle = '#fff8e8'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
    if (S.postcard) this.drawPostcard(g, VW, VH, S.postcard);
    if (this.snap) this.drawSnap(g, VW, VH, this.snap);
    if (b) { g.globalAlpha = 0.06 * b; g.fillStyle = '#ff9a7a'; g.fillRect(-4, -4, VW + 8, VH + 8); g.globalAlpha = 1; }
    g.restore();
    if (this.flagT > 0.9 && !(this.S.props || []).some(pr => pr.k === 'jumbotron')) { const sf = this.app.safe, k = Math.min(1, (this.flagT - 0.9) * 5), out = this.flagT > 4.8 ? Math.min(1, (this.flagT - 4.8) * 2) : 0, bw = 230, bx = Math.round(VW / 2 - bw / 2), by = Math.round(VH * 0.36 - (1 - k + out) * (VH * 0.36 + 40));
      fr(g, '#1a1220', bx - 2, by - 2, bw + 4, 34); for (let i = 0; i < bw; i += 8) fr(g, (i / 8) % 2 ? '#fff6e0' : '#1a1220', bx + i, by, 8, 4); for (let i = 0; i < bw; i += 8) fr(g, (i / 8) % 2 ? '#1a1220' : '#fff6e0', bx + i, by + 26, 8, 4); fr(g, '#2a2a34', bx, by + 4, bw, 22);
      drawText(g, 'FLAG ON THE PLAY!', VW / 2, by + 7, '#ffd23a', { align: 'center', outline: '#1a1220' }); drawText(g, 'TOO MUCH TONGUE - 5 YARD PENALTY', VW / 2, by + 17, '#fff6e0', { align: 'center' }); }
    if (zoomed) g.setTransform(1, 0, 0, 1, 0, 0);
    // fade to black (doors closing, time passing): over the world, under the dialogue
    if (this.fadeA > 0.01) { g.globalAlpha = this.fadeA; g.fillStyle = '#0a0710'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
    if (this.candle && this.actors.james && this.actors.sarah) { // candlelight: a warm flickering pool around the two of them
      const ox = Math.round((VW - 22 * 16) / 2), cx = ox + (this.actors.james.x + this.actors.sarah.x) / 2, cy = gy - 16, fl = 1 + Math.sin(this.t * 9) * 0.04 + Math.sin(this.t * 23) * 0.03, r = 70 * fl;
      const gr = g.createRadialGradient(cx, cy, 2, cx, cy, r); gr.addColorStop(0, 'rgba(255,200,120,0.42)'); gr.addColorStop(0.5, 'rgba(255,160,80,0.16)'); gr.addColorStop(1, 'rgba(255,140,60,0)'); g.fillStyle = gr; g.fillRect(cx - r, cy - r, r * 2, r * 2);
      for (const dx of [-5, 5]) { const x = Math.round(cx + dx), y = gy - 25; g.fillStyle = '#fff0d0'; g.fillRect(x - 1, y, 3, 6); g.fillStyle = Math.sin(this.t * 14 + dx) > 0 ? '#ffd75e' : '#ffb040'; g.fillRect(x, y - 3, 1, 3); } }
    Cinema.draw(g, VW, VH, this.app.safe);
    this.drawSongCard(g, VW, VH);
    // dialogue box
    const p = this.panel; const safe = this.app.safe;
    if (this.titleT > 0 && S.card) { // time card: black screen, the lines fade in one after another, then the scene fades up
      const el = this.cardT - this.titleT; g.globalAlpha = Math.min(1, this.titleT / 0.6); g.fillStyle = '#0c0812'; g.fillRect(0, 0, VW, VH);
      S.card.forEach((ln, k) => { const a = Math.max(0, Math.min(1, (el - 0.3 - k * 1.0) / 0.5)) * Math.min(1, this.titleT / 0.6); if (a <= 0) return; g.globalAlpha = a; drawText(g, ln, VW / 2, Math.round(VH / 2 - 10 - (S.card.length - 1) * 11 + k * 22), k ? '#ffd75e' : '#fff6e0', { align: 'center', scale: 2, shadow: '#3a2a3a' }); });
      g.globalAlpha = 1; return; }
    if (this.titleT > 0) { g.globalAlpha = Math.min(1, this.titleT); g.fillStyle = '#140c1c'; g.fillRect(0, VH / 2 - 18, VW, 34); drawText(g, S.title, VW / 2, VH / 2 - 8, '#ffd75e', { align: 'center', scale: 2, shadow: '#5a3a2a' }); g.globalAlpha = 1; return; }
    if (!p) return;
    const bx = safe.l + 6, bw = VW - safe.l - safe.r - 12, bh = 46, by = Math.max(4, safe.t + 4);
    const pending = this.pendingChoice, text = pending ? (p.choice.q || '...') : p.text;
    if (p.who === 'narr') {
      g.globalAlpha = 0.9; g.fillStyle = '#140c1c'; g.fillRect(bx, by, bw, bh); g.globalAlpha = 1; g.fillStyle = '#ffd75e'; g.fillRect(bx, by, bw, 1); g.fillRect(bx, by + bh - 1, bw, 1);
      const lines = wrapText(text, bw - 20); let y = by + Math.round((bh - lines.length * 10) / 2); let left = pending ? 1e9 : Math.floor(this.chars);
      for (const ln of lines) { const s = ln.slice(0, Math.max(0, left)); left -= ln.length + 1; drawText(g, s, VW / 2 - textWidth(ln) / 2, y, '#fff1c8'); y += 10; }
    } else {
      const who = p.who; const def = HEROES[who] || NPCS[who]; const name = def ? def.name : who;
      g.fillStyle = '#1a1220'; g.fillRect(bx - 1, by - 1, bw + 2, bh + 2); g.fillStyle = '#fff6e0'; g.fillRect(bx, by, bw, bh); g.fillStyle = '#e8d8c0'; g.fillRect(bx, by + bh - 3, bw, 3);
      const pk = who + (p.mood || 'smile') + (HEROES[who] ? 'g' + this.gray : ''); let por = this.app.portraits[pk];
      if (!por && def) { const d = HEROES[who] ? { ...def, gray: this.gray } : def; por = this.app.portraits[pk] = portrait(d, (this.chars < p.text.length) ? 'talk' : (p.mood || 'smile')); }
      if (por) { g.drawImage(por, bx + 4, by + 4, 38, 38); }
      const col = who === 'james' ? '#22716d' : who === 'sarah' ? '#7a4a2a' : '#5a3a8a';
      g.fillStyle = col; g.fillRect(bx + 46, by + 3, textWidth(name) + 6, 9); drawText(g, name, bx + 49, by + 4, '#fff6e0');
      const lines = wrapText(text, bw - 56); let y = by + 15; let left = pending ? 1e9 : Math.floor(this.chars);
      for (const ln of lines.slice(0, 3)) { const s = ln.slice(0, Math.max(0, left)); left -= ln.length + 1; drawText(g, s, bx + 48, y, '#3a2a40'); y += 9; }
    }
    this.choiceRects = [];
    if (pending) {
      const opts = p.choice.opts, mine = this.canPick(); const bdef = HEROES[p.choice.by]; const bname = bdef ? bdef.name : p.choice.by;
      const w = Math.max(150, ...opts.map(o => textWidth(o[0]) + 22)); const x0 = Math.round(VW / 2 - w / 2); let y = by + bh + 8;
      drawText(g, mine ? (this.app.mode === 'online' ? 'YOUR CALL, ' + bname.toUpperCase() + ':' : bname.toUpperCase() + ' SAYS:') : bname.toUpperCase() + ' IS DECIDING...', VW / 2, y, '#ffd75e', { align: 'center', outline: '#1a1220' }); y += 12;
      opts.forEach((o, k) => {
        const pulse = mine && Math.floor(this.t * 2) % 2 === 0 && k === 0;
        fr(g, '#1a1220', x0 - 1, y - 1, w + 2, 16); fr(g, mine ? '#fff6e0' : '#c8bcb0', x0, y, w, 14); fr(g, mine ? (pulse ? '#ffd75e' : '#e8b33a') : '#8a7a70', x0, y, 12, 14);
        drawText(g, String(k + 1), x0 + 6, y + 4, '#1a1220', { align: 'center' }); drawText(g, o[0], x0 + 17, y + 4, '#3a2a40');
        this.choiceRects.push({ x: x0, y, w, h: 14, k }); y += 18;
      });
      return;
    }
    if (this.chars >= p.text.length && Math.floor(this.t * 3) % 2) { g.fillStyle = p.who === 'narr' ? '#ffd75e' : '#3a2a40'; g.fillRect(bx + bw - 10, by + bh - 9, 5, 2); g.fillRect(bx + bw - 9, by + bh - 7, 3, 2); }
    drawText(g, (this.i + 1) + '/' + this.lines.length, VW - safe.r - 8, VH - safe.b - 22, '#fff6e0', { align: 'right', outline: '#1a1220' });
    drawText(g, p.karaoke ? 'NEXT >>' : 'SKIP >>', VW - safe.r - 8, VH - safe.b - 11, '#ffd75e', { align: 'right', outline: '#1a1220' });
  }
  // Karaoke beat (Ch9 van radio, Jim's instrumental "Hypotheticals"): heads bob on the beat, Sarah drums the dash,
  // notes + hearts drift up, and either phone taps to sing (note bursts, mirrored online). NEXT >> moves on.
  // Leaving the line lets the song run to ~75 s and fade; staying on it plays the whole song.
  updateKaraoke(dt, ox, gy) {
    const kp = this.panel && this.panel.karaoke;
    if (kp) {
      this.kT = (this.kT || 0) + dt; const b = this.kT * 1.83, half = Math.floor(b * 2);
      for (const k of ['james', 'sarah']) { const a = this.actors[k]; if (!a) continue; if (a.kdy0 === undefined) a.kdy0 = a.dy || 0; a.dy = a.kdy0 + ((half + (k === 'sarah' ? 1 : 0)) % 2); a.emote = a.emote || 'note'; a.et = Math.max(a.et || 0, 0.5); }
      const sa = this.actors.sarah; if (sa) { sa.anim = half % 2 ? 'cheer' : 'idle'; if (half !== this.kHalf && half % 2) this.drumT = 0.14; }
      this.kHalf = half; if (this.drumT > 0) this.drumT -= dt;
      for (const k of ['james', 'sarah']) { const a = this.actors[k]; if (a && Math.random() < dt * 1.4) this.fx.burst(Math.random() < 0.7 ? 'notes' : 'hearts', ox + a.x + (Math.random() - 0.5) * 10, gy - 30); }
    } else if (this.kT) {
      this.kT = 0; for (const a of Object.values(this.actors)) if (a.kdy0 !== undefined) { a.dy = a.kdy0; delete a.kdy0; if (!a.keep) a.anim = 'idle'; }
      this.kLeft = true;
    }
    // (Hypotheticals used to fade at its 75 s mark once the sing-along ended; Jim t174u: it now always plays out to its natural end)
  }
  sing(who) {
    const a = this.actors[who] || this.actors.james; if (!a) return; const gy = this.groundY || (this.app.VH - 34), ox = Math.round((this.app.VW - 22 * 16) / 2);
    this.fx.burst('notes', ox + a.x + 2, gy - 32); this.fx.burst('notes', ox + a.x - 4, gy - 28); if (Math.random() < 0.5) this.fx.burst('hearts', ox + a.x, gy - 36);
    a.emote = 'note'; a.et = 1.2; this.sang = (this.sang || 0) + 1;
  }
  // small pixel 'now playing' card for the two real songs: a record sleeve at the cottage, the van's dash radio on the road.
  // Bottom-left (the dialogue box is on top, the counter + SKIP bottom-right); slides in while the song plays, out when it ends.
  drawSongCard(g, VW, VH) {
    const st = Audio.songState, key = Audio.songKey || this.songShown, S = key && REAL_SONGS[key];
    const on = st === 'playing' && Audio.songKey; if (on) this.songShown = Audio.songKey;
    this.songCard = Math.max(0, Math.min(1, this.songCard + (on ? 1 : -1) / 30)); if (!S || this.songCard <= 0) return;
    const sf = this.app.safe, w = 158, h = 26, e = 1 - Math.pow(1 - this.songCard, 3), x = Math.round(sf.l + 6 - (1 - e) * (w + 20)), y = Math.round(VH - sf.b - h - 6), t = this.t;
    if ((this.songSkin || 'sleeve') === 'radio') {
      fr(g, '#1a1220', x - 2, y - 2, w + 4, h + 4); fr(g, '#3a3640', x, y, w, h); fr(g, '#56525e', x, y, w, 1);
      for (const kx of [x + 8, x + w - 8]) { fr(g, '#1a1220', kx - 4, y + 9, 8, 8); fr(g, '#8a8698', kx - 3, y + 10, 6, 6); fr(g, '#d8d0e0', kx - 1 + Math.round(Math.sin(t * 2 + kx)), y + 11, 2, 2); }
      const lx = x + 16, lw = w - 32; fr(g, '#0e2a12', lx, y + 4, lw, h - 8); fr(g, '#1a4a1e', lx, y + 4, lw, 1);
      g.save(); g.beginPath(); g.rect(lx + 2, y + 4, lw - 4, h - 8); g.clip();
      const msg = S.artist.toUpperCase() + ' - ' + S.title.toUpperCase() + '     ', mw = textWidth(msg), off = Math.floor(t * 24) % mw;
      drawText(g, msg + msg, lx + 3 - off, y + 6, '#7aff8a'); g.restore();
      for (let i = 0; i < 10; i++) { const bh = 1 + Math.floor((Math.sin(t * 9 + i * 1.7) + 1) * 2); fr(g, '#4ad05a', lx + 3 + i * 3, y + h - 6 - bh, 2, bh); }
      drawText(g, 'FM 98.7', lx + lw - 3, y + h - 12, '#4ad05a', { align: 'right' });
    } else {
      fr(g, '#1a1220', x - 2, y - 2, w + 4, h + 4); fr(g, '#e8dcc4', x, y, w, h); fr(g, '#c8b898', x, y + h - 2, w, 2);
      const cx = x + 13, cy = y + 13, a = t * 3.5; fr(g, '#d84a3a', x + 2, y + 2, 22, 22); fr(g, '#1a1220', cx - 9, cy - 9, 18, 18); fr(g, '#2a2630', cx - 8, cy - 8, 16, 16);
      fr(g, '#3c3846', cx - 6, cy - 6, 12, 1); fr(g, '#3c3846', cx - 6, cy + 5, 12, 1); fr(g, '#ffd75e', cx - 2, cy - 2, 4, 4); fr(g, '#8a8698', cx + Math.round(Math.cos(a) * 6), cy + Math.round(Math.sin(a) * 6), 1, 1);
      drawText(g, S.artist.toUpperCase(), x + 28, y + 4, '#3a2a40'); drawText(g, S.title, x + 28, y + 14, '#7a4a2a');
      const nx = x + w - 8, ny = y + 4 + Math.round(Math.sin(t * 3) * 2); fr(g, '#3a2a40', nx, ny, 1, 6); fr(g, '#3a2a40', nx - 2, ny + 5, 3, 2); fr(g, '#3a2a40', nx + 1, ny, 2, 1);
    }
  }
  drawInst(g, inst, x, y, face, playing) {
    const wob = playing ? Math.round(Math.sin(this.t * 10) * 2) : 0, f = face;
    if (inst === 'trombone') { fr(g, '#ffd75e', x + f * 4, y + 9, f * 14 + (f > 0 ? 0 : 0), 1); fr(g, '#ffd75e', x + f * (12 + wob), y + 11, f * 8, 1); fr(g, '#e8b33a', x + f * 18 - (f < 0 ? 4 : 0), y + 7, 4, 6); }
    else if (inst === 'violin') { fr(g, '#d8dce4', x + f * 2 - 3, y + 11, 7, 4); fr(g, '#f4f6fa', x + f * 2 - 2, y + 12, 3, 2); fr(g, '#1a1220', x + f * 5, y + 11, f * 6, 1); fr(g, '#c8c8d0', x + f * 9, y + 7, 3, 3); fr(g, '#e8e0d0', x - f * 2 - 6 + wob, y + 8, 16, 1); fr(g, '#ff4a4a', x + f * 4, y + 13, 1, 1); }
    else if (inst === 'guitar') { fr(g, '#6a3a1a', x - 5, y + 14, 10, 7); fr(g, '#1a0e0a', x - 1, y + 16, 3, 3); fr(g, '#4a2a12', x + f * 4, y + 12, f * 10, 2); }
  }
  drawCabin(g, VW, VH, gy) {
    fr(g, '#5a3a24', 0, 0, VW, gy); for (let y = 0; y < gy; y += 9) { fr(g, '#4a2e1c', 0, y, VW, 2); fr(g, '#6e4a2e', 0, y + 2, VW, 1); }
    const ox = Math.round((VW - 22 * 16) / 2), wx = ox + 15 * 16;
    fr(g, '#2a1a10', wx - 22, 34, 44, 34); fr(g, '#0e1030', wx - 20, 36, 40, 30); for (let i = 0; i < 14; i++) fr(g, '#ffffff', wx - 18 + (i * 17) % 36, 38 + (i * 11) % 26, 1, 1); fr(g, '#2a1a10', wx - 1, 36, 2, 30); fr(g, '#2a1a10', wx - 20, 50, 40, 2);
    fr(g, '#c8e0ff', wx - 20, 36, 40, 2); fr(g, '#e8f0ff', wx - 20, 62, 40, 4);
    fr(g, '#4a2e1c', 0, gy, VW, VH - gy); for (let x = 0; x < VW; x += 18) fr(g, '#3a2414', x, gy, 1, VH - gy); fr(g, '#6e4a2e', 0, gy, VW, 1);
    drawText(g, 'NO HEAT. NO FRILLS.', ox + 4 * 16, 40, '#e8d0a0', { align: 'center', outline: '#2a1a10' }); drawText(g, 'ENJOY!  - HANK', ox + 4 * 16, 50, '#e8d0a0', { align: 'center', outline: '#2a1a10' });
  }
  drawApartment(g, VW, VH, gy) { // third floor above the Brooklyn Deli: cramped, loud, onion-scented, theirs
    fr(g, '#8a4a3a', 0, 0, VW, gy); for (let y = 0; y < gy; y += 5) for (let x = (y / 5) % 2 ? 0 : 6; x < VW; x += 12) fr(g, '#7a3e32', x, y, 11, 1);
    const ox = Math.round((VW - 22 * 16) / 2), wx = ox + 15 * 16;
    // window: night street, the green glow of the deli sign from below
    fr(g, '#2a1a14', wx - 26, 26, 52, 44); fr(g, '#14182a', wx - 24, 28, 48, 40); for (let i = 0; i < 6; i++) fr(g, '#ffd27a', wx - 20 + i * 8, 40 + (i % 3) * 6, 3, 3);
    g.globalAlpha = 0.35 + Math.sin(this.t * 3) * 0.05; fr(g, '#9ae86a', wx - 24, 56, 48, 12); g.globalAlpha = 1; fr(g, '#2a1a14', wx - 1, 28, 2, 40); fr(g, '#2a1a14', wx - 24, 46, 48, 2); fr(g, '#5a3a2a', wx - 28, 70, 56, 3);
    for (let i = 0; i < 14; i++) { const lx = ox + 2 * 16 + i * 18, ly = 16 + Math.round(Math.sin(i / 13 * Math.PI) * 6); fr(g, '#3a2a2a', lx, ly - 1, 18, 1); fr(g, ['#ffd75e', '#ff8ab0', '#9ae86a', '#7ac8ff'][i % 4], lx + 8, ly, 2, 3); }
    // the tintype and a postcard, hung crooked
    fr(g, '#3a2418', ox + 5 * 16 - 9, 34, 18, 22); fr(g, '#c8a878', ox + 5 * 16 - 7, 36, 14, 18); fr(g, '#5a3a22', ox + 5 * 16 - 4, 44, 3, 8); fr(g, '#5a3a22', ox + 5 * 16 + 1, 44, 3, 8);
    fr(g, '#fff6e0', ox + 7 * 16, 38, 16, 11); fr(g, '#7a3a8a', ox + 7 * 16 + 11, 39, 4, 4); fr(g, '#3a7a4a', ox + 7 * 16 + 2, 44, 8, 1);
    // radiator
    const rx = ox + 1 * 16; for (let i = 0; i < 6; i++) fr(g, '#b8b0a8', rx + i * 4, gy - 20, 3, 20); fr(g, '#8a847c', rx, gy - 4, 24, 2);
    if (Math.floor(this.t * 0.7) % 4 === 0 && this.t % 1.43 < 0.4) drawText(g, 'CLANK', rx + 12, gy - 30, '#fff6e0', { align: 'center', outline: '#3a2018' });
    fr(g, '#6a4a32', 0, gy, VW, VH - gy); for (let x = 0; x < VW; x += 20) fr(g, '#5a3e2a', x, gy, 1, VH - gy); fr(g, '#8a6a4a', 0, gy, VW, 1);
  }
  drawSnap(g, VW, VH, snap) { // road-trip montage: a tilted snapshot of where the van is parked today
    const w = 128, h = 92, x = Math.round(VW / 2 - w / 2), y = 58; g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(Math.sin(snap.length) * 0.05); g.translate(-w / 2, -h / 2);
    fr(g, '#1a1220', -1, -1, w + 2, h + 2); fr(g, '#fff6e0', 0, 0, w, h); const ix = 6, iy = 6, iw = w - 12, ih = h - 24;
    const sk = { CANYON: ['#f08a5a', '#ffd090'], TWINE: ['#7ac0f0', '#d8f0ff'], SPRINGS: ['#5a6ab0', '#c8a8e0'], REDWOODS: ['#8ac8a0', '#d8f0d8'], BADLANDS: ['#2a2a5a', '#e88a6a'], 'BIG SKY': ['#4a8ae0', '#c8e8ff'] }[snap] || ['#7ac0f0', '#fff4d8'];
    for (let r = 0; r < ih; r++) { fr(g, r < ih / 2 ? sk[0] : sk[1], ix, iy + r, iw, 1); }
    if (snap === 'CANYON') { for (let i = 0; i < 6; i++) fr(g, i % 2 ? '#b8582e' : '#d8703e', ix + i * 20, iy + 24 + (i % 3) * 6, 20, ih - 24 - (i % 3) * 6); fr(g, '#5a8ac8', ix, iy + ih - 4, iw, 4); }
    else if (snap === 'TWINE') { fr(g, '#4a9a4a', ix, iy + ih - 12, iw, 12); g.fillStyle = '#c8a060'; g.beginPath(); g.arc(ix + iw / 2, iy + ih - 26, 18, 0, 7); g.fill(); g.strokeStyle = '#8a6a3a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(ix + iw / 2, iy + ih - 26, 4 + i * 3, 0.3 * i, 0.3 * i + 3); g.stroke(); } drawText(g, "WORLD'S BIGGEST", ix + iw / 2, iy + 4, '#3a2018', { align: 'center' }); }
    else if (snap === 'SPRINGS') { fr(g, '#6a7a8a', ix, iy + ih - 18, iw, 18); fr(g, '#7ad0e8', ix + 20, iy + ih - 14, iw - 40, 10); for (let i = 0; i < 6; i++) fr(g, '#ffffff', ix + 26 + i * 12, iy + ih - 22 - ((this.t * 8 + i * 5) % 18), 2, 2); for (let i = 0; i < 20; i++) fr(g, '#ffffff', ix + (i * 23) % iw, iy + (i * 7) % 30, 1, 1); }
    else if (snap === 'REDWOODS') { for (let i = 0; i < 7; i++) { fr(g, '#8a3a22', ix + 6 + i * 17, iy, 7, ih); fr(g, '#3e6a3a', ix + i * 17, iy + (i % 2) * 6, 19, 14); } fr(g, '#5a7a3a', ix, iy + ih - 6, iw, 6); }
    else if (snap === 'BADLANDS') { for (let i = 0; i < 26; i++) fr(g, '#ffffff', ix + (i * 37) % iw, iy + (i * 13) % 30, 1, 1); for (let i = 0; i < 5; i++) { fr(g, '#c8704a', ix + i * 26, iy + ih - 18 - (i % 2) * 8, 26, 18 + (i % 2) * 8); } }
    else if (snap === 'THE PARKING LOT') { // flashback: the first night, so they are drawn young (gray 0)
      fr(g, '#0e0c26', ix, iy, iw, ih); fr(g, '#1c1840', ix, iy + ih - 34, iw, 14); for (let i = 0; i < 34; i++) fr(g, i % 5 ? '#c8c8f0' : '#ffffff', ix + (i * 41) % iw, iy + (i * 17) % (ih - 30), 1, 1);
      fr(g, '#3a3a48', ix, iy + ih - 20, iw, 20); for (let i = 0; i < 4; i++) fr(g, '#e8e0a0', ix + 8 + i * 30, iy + ih - 10, 12, 1);
      fr(g, '#5a2a3a', ix + 12, iy + ih - 27, 34, 8); fr(g, '#7a3a4a', ix + 18, iy + ih - 33, 20, 6); fr(g, '#9ac8e8', ix + 21, iy + ih - 32, 6, 4); fr(g, '#9ac8e8', ix + 29, iy + ih - 32, 6, 4); fr(g, '#1a1220', ix + 16, iy + ih - 20, 6, 3); fr(g, '#1a1220', ix + 36, iy + ih - 20, 6, 3);
      g.drawImage(heroGray('james', 0).idle[0][0], ix + 62, iy + ih - 25); g.drawImage(heroGray('sarah', 0).idle[0][1], ix + 76, iy + ih - 25);
      g.globalAlpha = 0.18; fr(g, '#f0c890', ix, iy, iw, ih); g.globalAlpha = 1; // faded print
    }
    else if (snap === 'THE COTTAGE') { // the self-timer photo at the fence post: them now (gentle salt-and-pepper)
      for (let r = 0; r < ih; r++) fr(g, r < ih * 0.55 ? '#ffb87a' : '#ffd8a0', ix, iy + r, iw, 1);
      fr(g, '#6aa048', ix, iy + ih - 16, iw, 16); fr(g, '#4a7a38', ix, iy + ih - 16, iw, 1);
      fr(g, '#f4ead8', ix + 10, iy + ih - 40, 36, 24); fr(g, '#a84a32', ix + 6, iy + ih - 48, 44, 9); fr(g, '#8a3a26', ix + 10, iy + ih - 52, 36, 4); fr(g, '#6a4a32', ix + 24, iy + ih - 30, 8, 14); fr(g, '#ffe8a0', ix + 14, iy + ih - 34, 7, 6); fr(g, '#8a7a6a', ix + 38, iy + ih - 58, 4, 8);
      for (let i = 0; i < 5; i++) { fr(g, '#8a6a4a', ix + 52 + i * 12, iy + ih - 24, 2, 9); } fr(g, '#8a6a4a', ix + 52, iy + ih - 21, 50, 1);
      g.drawImage(heroGray('james', 10).idle[0][0], ix + 64, iy + ih - 27); g.drawImage(heroGray('sarah', 10).idle[0][1], ix + 80, iy + ih - 27);
    }
    else { fr(g, '#d8c070', ix, iy + ih - 16, iw, 16); for (let i = 0; i < 3; i++) fr(g, '#ffffff', ix + 10 + i * 36, iy + 10 + (i % 2) * 6, 22, 5); }
    if (snap !== 'THE PARKING LOT' && snap !== 'THE COTTAGE') { const vb = building('van'); g.drawImage(vb, ix + iw - 50, iy + ih - 22, 36, 20); }
    drawText(g, snap, w / 2, h - 13, '#3a2018', { align: 'center' }); g.restore();
  }
  drawPostcard(g, VW, VH, title) {
    g.fillStyle = '#fff6e0'; g.fillRect(0, 0, VW, 6); g.fillRect(0, VH - 6, VW, 6); g.fillRect(0, 0, 6, VH); g.fillRect(VW - 6, 0, 6, VH);
    g.fillStyle = '#e8d8b8'; g.fillRect(6, 6, VW - 12, 1); g.fillRect(6, VH - 7, VW - 12, 1);
    const sx = VW - 40, sy = 54; fr(g, '#fff6e0', sx - 2, sy - 2, 28, 32); const st = { 'NEW ORLEANS': ['LA', '#7a3a8a'], VERMONT: ['VT', '#3a7a4a'], 'THE ROAD': ['USA', '#c2453b'] }[title] || ['XO', '#c2453b']; fr(g, st[1], sx, sy, 24, 28); drawText(g, st[0], sx + 12, sy + 6, '#fff6e0', { align: 'center' }); drawText(g, '29c', sx + 12, sy + 17, '#ffd75e', { align: 'center' });
    drawText(g, 'GREETINGS FROM', VW / 2, 58, '#fff6e0', { align: 'center', outline: '#3a2018' });
    drawText(g, title, VW / 2, 68, '#ffd75e', { align: 'center', outline: '#3a2018', scale: 2 });
  }
  drawEmote(g, a, ex, ey) {
    if (!a.emote || a.emote === 'smoke') return;
    ey = Math.round(ey + Math.sin(this.t * 6)); ex = Math.round(ex);
    const ic = { heart: ['heart', '#ff5a7a'], note: ['music', '#5a3a8a'] }[a.emote];
    const isText = !ic && a.emote !== 'drink' && a.emote !== 'star'; const w = isText ? Math.max(13, textWidth(a.emote) + 6) : 13;
    g.fillStyle = '#fff6e0'; g.fillRect(ex - Math.floor(w / 2), ey - 6, w, 11); g.fillStyle = '#1a1220'; g.fillRect(ex - 1, ey + 5, 2, 2);
    if (ic) g.drawImage(icon(ic[0], ic[1], '#fff', false), ex - 6, ey - 6, 12, 10);
    else if (a.emote === 'drink') { fr(g, '#ffb03a', ex - 3, ey - 3, 5, 6); fr(g, '#ffffff', ex - 3, ey - 5, 5, 2); fr(g, '#c8862a', ex + 2, ey - 2, 2, 3); }
    else if (a.emote === 'star') { fr(g, '#ffd75e', ex - 1, ey - 5, 2, 9); fr(g, '#ffd75e', ex - 4, ey - 2, 8, 2); }
    else drawText(g, a.emote, ex, ey - 4, '#e84a4a', { align: 'center' });
  }
}
