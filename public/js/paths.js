// Path types + light teamwork kit (items 4, 5, 20, 22, 27, 29, 31, 34, 35).
// Everything time-based runs off the shared level clock (sc.lt), so both phones agree without extra traffic;
// player-felt forces (ice, mist, currents) act on the hero each phone owns; stateful things (parcels, locks,
// vines, call/response, fragile floors) are host-decided and ride the normal snapshot (latched / crumbles / kt).
import { Audio } from './audio.js';
import { Net } from './net.js';
import { drawText } from './font.js';

const T = 16, PW = 10, PH = 14;
const VINE = '#4a8a3a', VINEL = '#7ac85a', VINED = '#2a5a2a';

export class PathKit {
  constructor(sc) {
    this.sc = sc; const L = sc.L;
    this.ice = new Set((L.ice || []).map(o => o.x + ',' + o.y)); this.win = new Set((L.windows || []).map(o => o.x + ',' + o.y));
    this.chase = sc.cfg.chase ? { x: -1e9, t: 0 } : null; // 27: the pursuit: a line that creeps up behind you (rubber-banded, never unfair)
    this.lad = new Uint8Array(L.W * L.H); // rope tiles currently hanging (act as ladder)
    this.parcels = (L.parcels || []).map((o, i) => ({ i, hx: o.x, hy: o.y, x: o.x, y: o.y, vx: 0, vy: 0, holder: -1, gone: 0 }));
    this.calls = (L.calls || []).map(o => ({ ...o, t: 0, by: -1 }));
    this.live = this.parcels.length > 0 || this.calls.length > 0;
    this.vineSeen = {}; this.callT = {}; this.spotCool = [0, 0]; this.t = 0;
    // fragile floors join the crumble list (so they ride the existing snapshot), flagged so normal stepping never cracks them
    for (const f of L.frag || []) sc.crumbles.push({ x: f.x, y: f.y, s: 0, t: 0, frag: true });
    this.any = !!this.chase || ['ice', 'windows', 'ropes', 'vents', 'cur', 'spots', 'tdoors', 'frag', 'parcels', 'locks', 'calls', 'soil', 'vines', 'seeds', 'pools'].some(k => (L[k] || []).length) || L.movers.some(m => m.van || m.pad);
  }
  // ---------- queries used by the core physics ----------
  onIce(p) { return p.onGround && this.ice.size && (this.ice.has(Math.floor(p.x / T) + ',' + Math.floor((p.y + 1) / T))); }
  heavy(p) { return this.parcels.some(o => o.holder === p.slot && !o.gone); }
  mul(p) { // carrying your partner over a fragile stretch: slow, careful steps
    if (this.parcels.length && this.heavy(p)) return 0.8;
    const q = this.sc.partnerOf(p); if (q.state === 'ok' && q.onGround && q.standOn && q.standOn.partner === p && this.nearFrag(p)) return 0.72; return 1; }
  nearFrag(p) { const L = this.sc.L; return (L.frag || []).some(f => Math.abs(f.x * T + 8 - p.x) < 64 && Math.abs(f.y * T - p.y) < 40); }
  ventState(v, lt = this.sc.lt) { const per = 3.4, k = ((lt + v.ph * per) % per) / per; return k < 0.55 ? 0 : k < 0.72 ? 1 : 2; } // 0 calm, 1 rumble (telegraph), 2 blast
  doorOpen(d, lt = this.sc.lt) { const per = 3.8, k = ((lt + d.ph * per) % per) / per; return k < 0.55; } // open 55% of the cycle
  doorWarn(d, lt = this.sc.lt) { const per = 3.8, k = ((lt + d.ph * per) % per) / per; return k > 0.42 && k < 0.55; }
  spotAng(s, lt = this.sc.lt) { return Math.sin(lt * 0.9 + s.ph * 6.28) * 0.75; } // radians off straight down
  poolLevel(pl, lt = this.sc.lt) { const k = (Math.sin(lt * 0.55 + pl.ph * 6.28) + 1) / 2; return pl.top + (pl.bot - pl.top) * k; } // y of the water surface
  force(p, dt, ground) {
    const L = this.sc.L;
    for (const v of L.vents || []) { if (this.ventState(v) !== 2) continue; if (Math.abs(p.x - v.x) < 12 && p.y <= v.y + 1 && p.y > v.y - 64) { p.vy = Math.min(p.vy, -260); p.onGround = false; p.vx += (v.dir || -1) * 380 * dt; if (!p.mistT || p.mistT < this.sc.t - 0.4) { p.mistT = this.sc.t; Audio.sfx('splash'); this.sc.fx.burst('splash', p.x, p.y - 6); } } }
    if ((L.cur || []).length) { const tx = Math.floor(p.x / T), ty = Math.floor((p.y - 3) / T); if ((this.curSet || (this.curSet = new Set(L.cur.map(o => o.x + ',' + o.y)))).has(tx + ',' + ty)) { p.x += 62 * dt; if (Math.random() < 0.15) this.sc.fx.burst('dust', p.x - 6, p.y - 2, { col: '#c8e8ff' }); } }
  }
  hazards(p) {
    const sc = this.sc, L = sc.L;
    // spotlights: get caught in the beam (not behind cover) = a hit and a shove back
    for (const s of L.spots || []) {
      const a = this.spotAng(s), dx = p.x - s.x, dy = (p.y - 8) - s.y; if (dy < 8 || dy > 170) continue;
      const ang = Math.atan2(dx, dy); if (Math.abs(ang - a) > 0.16) continue;
      if (this.covered(s, p)) continue;
      if ((this.spotCool[p.slot] || 0) > sc.t) continue; this.spotCool[p.slot] = sc.t + 1.6;
      Audio.sfx('alarm'); sc.fx.burst('stars', p.x, p.y - 16); sc.hurt(p, 1, dx < 0 ? 1 : -1);
    }
    // rising water: under the surface = swept back to safety
    for (const pl of L.pools || []) if (p.x > pl.x0 && p.x < pl.x1 && p.y - 4 > this.poolLevel(pl)) { sc.fx.burst('splash', p.x, this.poolLevel(pl)); Audio.sfx('splash'); sc.fallOut(p); return; }
  }
  covered(s, p) { // any solid tile between the lamp and the hero's head blocks the beam
    const sx = s.x, sy = s.y, ex = p.x, ey = p.y - 10, n = Math.ceil(Math.hypot(ex - sx, ey - sy) / 6);
    for (let i = 1; i < n; i++) { const x = sx + (ex - sx) * i / n, y = sy + (ey - sy) * i / n; if (this.sc.solidTile(Math.floor(x / T), Math.floor(y / T))) return true; }
    return this.sc.crates.some(c => ex > c.rx - 2 && ex < c.rx + 18 && ey > c.ry - 20 && ey < c.ry + 16);
  }
  // extra solids: timed doors (closed), locks (until a parcel opens them), vine bridges (grown)
  solid(s) {
    const L = this.sc.L, lat = this.sc.latched;
    for (const d of L.tdoors || []) if (!this.doorOpen(d)) { const occ = this.sc.players.some(p => p.x + PW / 2 > d.x * T && p.x - PW / 2 < d.x * T + T && p.y > d.y * T && p.y - PH < d.y * T + T); if (!occ) s.add(d.x + ',' + d.y); }
    for (const k of L.locks || []) if (!lat.has(k.g)) s.add(k.x + ',' + k.y);
    for (const v of L.vines || []) if (lat.has(v.g) && this.vineGrown(v) > 0.5) s.add(v.x + ',' + v.y);
    // ropes hang while the anchor plate is held
    this.lad.fill(0); const open = this.openGroups();
    for (const r of L.ropes || []) if (open[r.g]) this.lad[r.y * L.W + r.x] = 1;
  }
  openGroups() { const sc = this.sc, o = {}; sc.L.plates.forEach((pl, i) => { if (sc.plateOn[i] > 0) o[pl.g] = true; }); for (const g of sc.latched) o[g] = true; return o; }
  vineGrown(v) { const k = v.g + ':' + v.x; if (!this.sc.latched.has(v.g)) return 0; if (this.vineSeen[k] == null) this.vineSeen[k] = this.sc.t + Math.abs(v.x - v.sx) * 0.12; return Math.max(0, Math.min(1, (this.sc.t - this.vineSeen[k]) / 0.35)); }
  seedsLeft() { const L = this.sc.L; const got = (L.seeds || []).filter(s => this.sc.collected.has('s' + s.id)).length; const used = new Set((L.soil || []).filter(o => this.sc.latched.has(o.g)).map(o => o.g)).size; return got - used; }
  // ---------- local per-hero bits ----------
  local(p, inp) {
    const sc = this.sc, L = sc.L;
    for (const s of L.seeds || []) { const k = 's' + s.id; if (!sc.collected.has(k) && Math.abs(s.x - p.x) < 10 && Math.abs(s.y - (p.y - 7)) < 12) { sc.collected.add(k); Audio.sfx('gem'); sc.fx.burst('sparkle', s.x, s.y); sc.request({ t: 'ev', e: 'kit', k: 'seed', id: s.id }); } }
  }
  // ACT: throw a held parcel, or plant a seed at a soil patch. true = consumed the press
  act(p) {
    const sc = this.sc, L = sc.L;
    const held = this.parcels.find(o => o.holder === p.slot && !o.gone);
    if (held) { sc.request({ t: 'ev', e: 'kit', k: 'throw', i: held.i, f: p.face, s: p.slot }); if (!sc.host) { held.holder = -2; } Audio.sfx('toss'); p.lift = 0.3; return true; }
    for (const o of L.soil || []) if (!sc.latched.has(o.g) && Math.abs(o.x - p.x) < 16 && Math.abs(o.y - p.y) < 10) {
      if (this.seedsLeft() > 0) { sc.request({ t: 'ev', e: 'kit', k: 'plant', g: o.g }); Audio.sfx('heart'); return true; }
      if (sc.toastCool <= 0 && sc.host) { sc.app.toast([['sarah', 'We need a seed packet for this one.']], true); sc.toastCool = 3; } return true;
    }
    return false;
  }
  // ---------- host ----------
  onReq(m) {
    const sc = this.sc;
    if (m.k === 'seed') { if (!sc.collected.has('s' + m.id)) { sc.collected.add('s' + m.id); sc.gcVer++; } }
    else if (m.k === 'plant') { if (!sc.latched.has(m.g) && this.seedsLeft() > 0) { sc.latched.add(m.g); Audio.sfx('secret'); const o = sc.L.soil.find(q => q.g === m.g); if (o) sc.fx.burst('sparkle', o.x, o.y - 8); } }
    else if (m.k === 'throw') { const o = this.parcels[m.i]; if (o && !o.gone && o.holder === m.s) { const p = sc.players[m.s]; o.holder = -1; o.x = p.x + m.f * 6; o.y = p.y - 18; o.vx = m.f * 210; o.vy = -230; o.grace = 0.35; o.from = m.s; } }
  }
  hostStep(dt) {
    const sc = this.sc, L = sc.L, [a, b] = sc.players;
    // fragile floor: both heroes on it separately = it gives way. Riding piggyback counts as one.
    const onFrag = (p) => p.state === 'ok' && p.onGround && sc.crumbles.some(c => c.frag && c.s === 0 && c.y === Math.floor((p.ry + 1) / T) && c.x === Math.floor(p.rx / T));
    const stacked = (a.standOn && a.standOn.partner) || (b.standOn && b.standOn.partner) || Math.abs(a.rx - b.rx) < PW && Math.abs(Math.abs(a.ry - b.ry) - PH) < 3;
    const two = sc.app.mode !== 'solo'; // solo: your AI pal can't ride piggyback, so the boards hold
    if (two && onFrag(a) && onFrag(b) && !stacked) { this.fragT = (this.fragT || 0) + dt; if (this.fragT > 0.35) { this.fragT = 0; for (const c of sc.crumbles) if (c.frag && c.s === 0 && sc.players.some(p => Math.abs(c.x * T + 8 - p.rx) < 40 && Math.abs(c.y * T - p.ry) < 8)) { c.s = 1; c.t = 0.25; } Audio.sfx('crumble'); if (sc.toastCool <= 0) { sc.app.toast([['james', 'Too much weight! Hop on, I\'ll carry you.']], true); sc.toastCool = 4; } } } else this.fragT = 0;
    // parcels: pick up, fly, land, unlock
    for (const o of this.parcels) {
      if (o.gone) continue;
      if (o.holder >= 0) { const p = sc.players[o.holder]; if (p.state !== 'ok') { o.holder = -1; o.vx = 0; o.vy = 0; } else { o.x = p.rx; o.y = p.ry - 18; } }
      else {
        o.grace = Math.max(0, (o.grace || 0) - dt);
        o.vy = Math.min(380, o.vy + 1500 * dt); const ps = (x, y) => sc.solidTile(x, y) && !this.win.has(x + ',' + y); const nx = o.x + o.vx * dt; if (ps(Math.floor((nx + Math.sign(o.vx) * 4) / T), Math.floor((o.y - 3) / T))) o.vx = -o.vx * 0.3; else o.x = nx;
        const ny = o.y + o.vy * dt; if (o.vy > 0 && (ps(Math.floor(o.x / T), Math.floor(ny / T)) || sc.tileAt(Math.floor(o.x / T), Math.floor(ny / T)) === 2)) { if (o.vy > 120) Audio.sfx('land'); o.y = Math.floor(ny / T) * T; o.vy = 0; o.vx *= 0.6; if (Math.abs(o.vx) < 4) o.vx = 0; } else if (o.vy < 0 && ps(Math.floor(o.x / T), Math.floor((ny - 8) / T))) { o.vy = 0; } else o.y = ny;
        if (o.y > L.H * T + 20) { o.x = o.hx; o.y = o.hy; o.vx = o.vy = 0; sc.fx.burst('poof', o.x, o.y - 6); }
        for (const p of sc.players) if (p.state === 'ok' && !(o.grace > 0 && p.slot === o.from) && !this.parcels.some(q => q.holder === p.slot) && Math.abs(p.rx - o.x) < 10 && p.ry > o.y - 6 && p.ry - PH < o.y + 2) { o.holder = p.slot; Audio.sfx('gem'); break; }
      }
      // a lock opens when whoever holds a parcel walks into it
      if (o.holder >= 0) { const p = sc.players[o.holder]; for (const k of L.locks || []) if (!sc.latched.has(k.g) && Math.abs(p.rx - (k.x * T + 8)) < 16 && Math.abs(p.ry - (k.y * T + 16)) < 20) { sc.latched.add(k.g); o.gone = 1; o.holder = -1; Audio.sfx('door'); sc.fx.burst('stars', k.x * T + 8, k.y * T); break; } }
    }
    // call and response: one stands on the CALL, the other has to answer before the ring runs out
    for (const c of this.calls) {
      if (sc.latched.has(c.g)) continue;
      const on = (pad) => sc.players.find(p => p.state === 'ok' && Math.abs(p.rx - (pad.x + 8)) < 10 && Math.abs(p.ry - (pad.y + 6)) < 8);
      if (c.kind === 'C') { const p = on(c); if (p && c.t <= 0) { c.t = 2.6; c.by = p.slot; Audio.sfx('noteC5'); } }
      else { const caller = this.calls.find(q => q.kind === 'C' && q.g === c.g); const p = on(c); if (caller && caller.t > 0 && p && (p.slot !== caller.by || sc.app.mode === 'solo' || (sc.app.mode === 'online' && !Net.peer))) { sc.latched.add(c.g); Audio.sfx('noteG5'); setTimeout(() => Audio.sfx('noteC5'), 140); sc.fx.burst('stars', c.x + 8, c.y); } }
      if (c.t > 0) { c.t -= dt; if (c.t <= 0) Audio.sfx('whiff'); }
      // solo: your partner answers for you (a beat later, with a little whistle back)
      if (sc.app.mode === 'solo' && c.kind === 'C' && c.t > 0 && c.t < 1.9) { sc.latched.add(c.g); Audio.sfx('noteG5'); const r = this.calls.find(q => q.kind === 'J' && q.g === c.g); if (r) sc.fx.burst('stars', r.x + 8, r.y); }
    }
  }
  tick(dt) { this.t += dt;
    const c = this.chase; if (!c) return; const sc = this.sc, ps = sc.players.filter(p => p.state !== 'exit'); if (!ps.length || sc.done) return;
    const lead = Math.max(...ps.map(p => p.x)), VW = sc.app.VW;
    if (c.x < -1e8) c.x = sc.L.spawn[0].x - VW * 0.6;
    c.t += dt; if (c.t > 5) c.x += 30 * dt; // a short head start, then it comes
    c.x = Math.min(c.x, lead - VW * 0.62); // never more than ~half a screen behind the leader
    for (const p of sc.players) if (sc.owns(p.slot) && p.x < c.x - 40) c.x = p.x - 40; // respawned behind it: back it off
  }
  chaseClamp(p) { const c = this.chase; if (!c || p.state !== 'ok') return; const edge = c.x + 8; if (p.x < edge) { p.x = edge; if (p.vx < 0) p.vx = 0; if (p.wallHit) { p.squish = (p.squish || 0) + 1 / 60; if (p.squish > 0.6) { p.squish = 0; this.sc.hurt(p, 1, 1); this.sc.fallOut(p); } } } else p.squish = 0; }
  camMin() { return this.chase ? this.chase.x : -1e9; }
  pack() { return [this.parcels.map(o => [Math.round(o.x), Math.round(o.y), o.holder, o.gone ? 1 : 0]), this.calls.map(c => +c.t.toFixed(2))]; }
  unpack(d) { if (!d) return; (d[0] || []).forEach((q, i) => { const o = this.parcels[i]; if (!o) return; o.x = q[0]; o.y = q[1]; o.holder = q[2]; o.gone = q[3]; }); (d[1] || []).forEach((t, i) => { if (this.calls[i]) this.calls[i].t = t; }); }
  // ---------- drawing ----------
  draw(g, cx, cy) {
    const sc = this.sc, L = sc.L, VW = sc.app.VW, t = sc.t, vis = (x) => x - cx > -40 && x - cx < VW + 40;
    // ice sheen on top of frozen tiles
    for (const k of this.ice) { const [x, y] = k.split(',').map(Number); if (!vis(x * T)) continue; const px = x * T - cx, py = y * T - cy; g.fillStyle = '#c8ecff'; g.fillRect(px, py, T, 3); g.fillStyle = '#ffffff'; g.fillRect(px + ((x * 5) % 9), py, 4, 1); g.globalAlpha = 0.35; g.fillStyle = '#9ad0f0'; g.fillRect(px, py + 3, T, 3); g.globalAlpha = 1; }
    // glass windows between the lanes (solid for you, not for a thrown parcel)
    for (const k of this.win) { const [x, y] = k.split(',').map(Number); if (!vis(x * T)) continue; const px = x * T - cx, py = y * T - cy; g.fillStyle = '#2a3a4a'; g.fillRect(px, py, T, T); g.fillStyle = '#7ab8d8'; g.fillRect(px + 1, py + 1, T - 2, T - 2); g.fillStyle = '#c8ecff'; g.fillRect(px + 3, py + 2, 2, 6); g.fillRect(px + 6, py + 2, 1, 3); g.fillStyle = '#2a3a4a'; g.fillRect(px + 7, py, 2, T); }
    // ropes: coiled at the anchor until it's held, then a long rope down the cliff
    const open = this.openGroups();
    for (const r of L.ropes || []) { if (!vis(r.x * T)) continue; const px = r.x * T - cx + 7, py = r.y * T - cy; if (open[r.g]) { g.fillStyle = '#c8a070'; g.fillRect(px, py, 2, T); g.fillStyle = '#8a6a40'; for (let k = 2; k < T; k += 5) g.fillRect(px, py + k, 2, 1); } }
    for (const r of L.ropes || []) if (r.top) { const px = r.x * T - cx + 8, py = r.y * T - cy; if (!vis(r.x * T)) continue; g.fillStyle = '#5a4030'; g.fillRect(px - 2, py - 14, 4, 14); g.fillStyle = '#c8a070'; if (!open[r.g]) { g.fillRect(px - 5, py - 6, 10, 4); g.fillStyle = '#8a6a40'; g.fillRect(px - 4, py - 5, 8, 1); } else g.fillRect(px - 1, py - 10, 2, 10); }
    // currents: a running channel of white water
    for (const c of L.cur || []) { if (!vis(c.x * T)) continue; const px = c.x * T - cx, py = c.y * T - cy; g.globalAlpha = 0.55; g.fillStyle = '#5a9ad0'; g.fillRect(px, py + 8, T, 8); g.globalAlpha = 1; g.fillStyle = '#e8f6ff'; const o = Math.floor(t * 40 + c.x * 7) % T; g.fillRect(px + o, py + 9, 4, 1); g.fillRect(px + (o + 8) % T, py + 12, 3, 1); }
    // mist vents: grate, rumble, then a white blast
    for (const v of L.vents || []) { if (!vis(v.x)) continue; const st = this.ventState(v), px = Math.round(v.x - cx), py = Math.round(v.y - cy); g.fillStyle = '#3a4a5a'; g.fillRect(px - 8, py - 3, 16, 3); g.fillStyle = '#8aa0b0'; for (let k = -6; k < 8; k += 4) g.fillRect(px + k, py - 3, 2, 1);
      if (st === 1) { g.fillStyle = '#e8f6ff'; for (let k = 0; k < 3; k++) g.fillRect(px - 6 + ((t * 30 + k * 5) % 12), py - 6 - k * 2, 2, 2); }
      if (st === 2) { g.globalAlpha = 0.55; g.fillStyle = '#eef8ff'; for (let k = 0; k < 7; k++) { const w = 10 + k * 2, yy = py - 10 - k * 9 + Math.sin(t * 20 + k) * 2; g.fillRect(px - w / 2 + Math.round((v.dir || -1) * k * 2), Math.round(yy), w, 8); } g.globalAlpha = 1; } }
    // timed doors: shutters on a clock, they blink before they slam
    for (const d of L.tdoors || []) { if (!vis(d.x * T)) continue; const px = d.x * T - cx, py = d.y * T - cy, op = this.doorOpen(d); if (!op) { g.fillStyle = '#2a1e3a'; g.fillRect(px, py, T, T); g.fillStyle = '#7a8a9a'; g.fillRect(px + 1, py, T - 2, T); g.fillStyle = '#5a6a7a'; for (let k = 2; k < T; k += 4) g.fillRect(px + 1, py + k, T - 2, 1); } else { g.fillStyle = this.doorWarn(d) && Math.floor(t * 10) % 2 ? '#ff5a5a' : '#5a6a7a'; g.fillRect(px, py, T, 2); } }
    // locks (wait for a parcel)
    for (const k of L.locks || []) { if (!vis(k.x * T) || sc.latched.has(k.g)) continue; const px = k.x * T - cx, py = k.y * T - cy; g.fillStyle = '#2a1e3a'; g.fillRect(px, py, T, T); g.fillStyle = '#c8803a'; g.fillRect(px + 1, py + 1, T - 2, T - 2); g.fillStyle = '#ffd75e'; g.fillRect(px + 5, py + 5, 6, 6); g.fillStyle = '#2a1e3a'; g.fillRect(px + 7, py + 7, 2, 3); }
    // soil + vines
    for (const o of L.soil || []) { if (!vis(o.x)) continue; const px = Math.round(o.x - cx), py = Math.round(o.y - cy), done = sc.latched.has(o.g); g.fillStyle = '#5a3a22'; g.fillRect(px - 8, py - 3, 16, 3); g.fillStyle = '#7a5232'; g.fillRect(px - 7, py - 3, 14, 1); if (done) { g.fillStyle = VINE; g.fillRect(px - 1, py - 10, 2, 7); g.fillStyle = VINEL; g.fillRect(px + 1, py - 9, 3, 2); } else if (Math.floor(t * 2) % 2) { g.fillStyle = '#c8f0a0'; g.fillRect(px - 1, py - 7, 2, 2); } }
    for (const v of L.vines || []) { const k = this.vineGrown(v); if (k <= 0 || !vis(v.x * T)) continue; const px = v.x * T - cx, py = v.y * T - cy, w = Math.round(T * k); g.fillStyle = VINED; g.fillRect(px, py + 3, w, 3); g.fillStyle = VINE; g.fillRect(px, py, w, 4); g.fillStyle = VINEL; for (let q = 2; q < w; q += 5) g.fillRect(px + q, py - 1, 3, 2); if (k > 0.9 && v.x % 2) { g.fillStyle = '#ff9ac8'; g.fillRect(px + 7, py - 2, 2, 2); } }
    for (const s of L.seeds || []) { if (sc.collected.has('s' + s.id) || !vis(s.x)) continue; const px = Math.round(s.x - cx), py = Math.round(s.y - cy + Math.sin(t * 3 + s.x) * 2); g.fillStyle = '#1a1220'; g.fillRect(px - 5, py - 6, 10, 12); g.fillStyle = '#e8d8a8'; g.fillRect(px - 4, py - 5, 8, 10); g.fillStyle = VINE; g.fillRect(px - 2, py - 3, 4, 4); g.fillStyle = '#ff9ac8'; g.fillRect(px - 1, py - 4, 2, 2); }
    // rising pools
    for (const pl of L.pools || []) { if (pl.x1 - cx < -20 || pl.x0 - cx > VW + 20) continue; const y = Math.round(this.poolLevel(pl) - cy); g.globalAlpha = 0.6; g.fillStyle = '#3a6a8a'; g.fillRect(Math.round(pl.x0 - cx), y, pl.x1 - pl.x0, Math.max(0, L.H * T - cy - y)); g.globalAlpha = 1; g.fillStyle = '#a8d8f0'; for (let x = pl.x0; x < pl.x1; x += 6) g.fillRect(Math.round(x - cx), y + (Math.floor(t * 3 + x / 6) % 2), 4, 1); }
    // fragile boards (cracks deepen when two stand on them)
    for (const c of sc.crumbles) { if (!c.frag || c.s === 2 || !vis(c.x * T)) continue; const px = c.x * T - cx + (c.s === 1 ? Math.round(Math.sin(t * 60)) : 0), py = c.y * T - cy; g.fillStyle = '#6a4a2a'; g.fillRect(px, py, T, 6); g.fillStyle = '#a8784a'; g.fillRect(px, py, T, 2); g.fillStyle = '#3a2a1a'; g.fillRect(px + 4 + (c.x % 3), py + 1, 1, 5); g.fillRect(px + 10, py + 2, 2, 1); g.fillRect(px + 11, py + 3, 1, 3); if (this.fragT > 0.1) { g.fillStyle = '#ffffff'; g.fillRect(px + 7, py + 2, 1, 1); } }
    // call & response pads (+ the ring timer)
    for (const c of this.calls) { if (!vis(c.x)) continue; const px = c.x - cx, py = c.y - cy, done = sc.latched.has(c.g), call = c.kind === 'C'; g.fillStyle = '#2a1e3a'; g.fillRect(px + 1, py + 4, 14, 3); g.fillStyle = done ? '#ffd75e' : call ? '#5ad0ff' : '#ff9ac8'; g.fillRect(px + 2, py + 2, 12, 3); drawText(g, call ? 'CALL' : 'ANSWER', px + 8, py - 24, done ? '#ffd75e' : call ? '#5ad0ff' : '#ff9ac8', { align: 'center' });
      const caller = call ? c : this.calls.find(q => q.kind === 'C' && q.g === c.g); if (!done && caller && caller.t > 0) { const k = caller.t / 2.6; g.fillStyle = '#ffffff'; g.fillRect(px + 8 - Math.round(12 * k), py - 28, Math.round(24 * k), 2); if (!call && Math.floor(t * 6) % 2) { g.fillStyle = '#ff9ac8'; g.fillRect(px + 6, py - 36, 4, 4); } } }
    // parcels
    for (const o of this.parcels) { if (o.gone || o.holder === -2 || !vis(o.x)) continue; const px = Math.round(o.x - cx), py = Math.round(o.y - cy); g.fillStyle = '#1a1220'; g.fillRect(px - 5, py - 9, 10, 9); g.fillStyle = '#c8945a'; g.fillRect(px - 4, py - 8, 8, 7); g.fillStyle = '#fff6e0'; g.fillRect(px - 4, py - 5, 8, 1); g.fillRect(px - 1, py - 8, 2, 7); if (o.holder < 0 && Math.floor(t * 3) % 2) { g.fillStyle = '#ffffff'; g.fillRect(px + 4, py - 11, 2, 2); } }
    const me = sc.players.find(p => sc.owns(p.slot) && p.state === 'ok' && this.parcels.some(o => o.holder === p.slot && !o.gone)); if (me) sc.bubbleHint(g, Math.round(me.x - cx), Math.round(me.y - cy) - 34, 'ACT: THROW');
    const near = sc.players.find(p => sc.owns(p.slot) && (L.soil || []).some(o => !sc.latched.has(o.g) && Math.abs(o.x - p.x) < 16 && Math.abs(o.y - p.y) < 10)); if (near) sc.bubbleHint(g, Math.round(near.x - cx), Math.round(near.y - cy) - 28, this.seedsLeft() > 0 ? 'ACT: PLANT' : 'NEED A SEED');
  }
  drawFront(g, cx, cy) {
    const sc = this.sc, L = sc.L, VW = sc.app.VW;
    if (this.chase && this.chase.t > 4) { const ex = Math.round(this.chase.x - cx), blink = Math.floor(sc.t * 4) % 2; if (ex > -60) { for (let k = 0; k < 14; k++) { g.globalAlpha = 0.24 * (1 - k / 14); g.fillStyle = blink ? '#ff3a4a' : '#3a6aff'; g.fillRect(ex + k * 3, 0, 3, sc.app.VH); } g.globalAlpha = 1; } else { g.globalAlpha = 0.16; g.fillStyle = blink ? '#ff3a4a' : '#3a6aff'; g.fillRect(0, 0, 6, sc.app.VH); g.globalAlpha = 1; } }
    for (const s of L.spots || []) { if (s.x - cx < -200 || s.x - cx > VW + 200) continue; const a = this.spotAng(s), px = s.x - cx, py = s.y - cy, len = 170;
      g.globalAlpha = 0.18; g.fillStyle = '#fff6c0'; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.sin(a - 0.16) * len, py + Math.cos(a - 0.16) * len); g.lineTo(px + Math.sin(a + 0.16) * len, py + Math.cos(a + 0.16) * len); g.closePath(); g.fill(); g.globalAlpha = 1;
      g.fillStyle = '#2a2a3a'; g.fillRect(Math.round(px) - 4, Math.round(py) - 4, 8, 6); g.fillStyle = '#fff6c0'; g.fillRect(Math.round(px + Math.sin(a) * 3) - 2, Math.round(py + 1), 4, 2); }
  }
  drawMover(g, m, px, py) {
    if (m.van) { // the orange van: you ride the roof rack from one viewpoint to the next
      const w = m.w; g.fillStyle = '#1a1220'; g.fillRect(px - 1, py + 1, w + 2, 20); g.fillStyle = '#e8803a'; g.fillRect(px, py + 2, w, 14); g.fillStyle = '#fff6e0'; g.fillRect(px, py + 10, w, 3); g.fillStyle = '#9ad0f0'; g.fillRect(px + 4, py + 4, 10, 5); g.fillRect(px + 18, py + 4, 10, 5); g.fillRect(px + w - 13, py + 4, 9, 5); g.fillStyle = '#ffe08a'; g.fillRect(px + w - 2, py + 12, 2, 2);
      g.fillStyle = '#2a1e2a'; g.fillRect(px + 7, py + 15, 9, 7); g.fillRect(px + w - 16, py + 15, 9, 7); g.fillStyle = '#8a8a9a'; g.fillRect(px + 10, py + 17, 3, 3); g.fillRect(px + w - 13, py + 17, 3, 3);
      g.fillStyle = '#c8a070'; g.fillRect(px + 3, py, w - 6, 2); g.fillStyle = '#8a6a40'; g.fillRect(px + 3, py - 2, 2, 2); g.fillRect(px + w - 5, py - 2, 2, 2); return; }
    if (m.pad) { g.fillStyle = '#2a5a2a'; g.fillRect(px, py, m.w, 4); g.fillStyle = '#5aa04a'; g.fillRect(px + 1, py, m.w - 2, 2); g.fillStyle = '#ff9ac8'; g.fillRect(px + m.w / 2 - 1, py - 2, 3, 2); return; }
  }
}
