// Platformer scene: levels, boss arenas and secret rooms. Host simulates the world; each phone simulates its own hero.
import { rollBark } from './barks.js';
import { Spicy, SPANK_REACT, BUMP_REACT, speech } from './spicy.js';
import { Settings } from './ui.js';
import { jamesCapSet, CAP_LINES, CAP_SORRY, HAIR_TIES } from './caps.js';
import { buildLevel, buildArena, LH } from './levelgen.js';
// [soft-light color, alpha, optional screen haze color, haze alpha] per chapter index
const GRADE = [['#ff9a7a', 0.35], ['#d070ff', 0.55, '#b890ff', 0.16], ['#ffb05a', 0.35], ['#c8603a', 0.3], ['#ffc890', 0.3], ['#3a70ff', 0.5], ['#a08060', 0.45], ['#7090b8', 0.5], ['#ffc06a', 0.35], ['#8ad070', 0.3]];
import { TILESETS, drawSolidTile, drawProp, building, buildBackground, drawBackground } from './art.js';
import { ENEMY_TYPES, NPCS } from './chars.js';
import { mkCanvas, clamp, rng } from './util.js';
import { drawText, textWidth } from './font.js';
import { icon, healthHeart } from './icons.js';
import { FX } from './fx.js';
import { Perf } from './perf.js';
import { Audio } from './audio.js';
import { Input } from './input.js';
import { Net } from './net.js';
import { artifactInfo, NPC_LINES, PV_LINES } from './campaign.js';
import { makeBoss, DAVID_WORDS } from './bosses.js';
import { BOSS_LINES } from './story.js';
import { Companions } from './companions.js';
import { BossGuns } from './weapons.js';
import { CrowdFlow } from './crowd.js';
import { Escape } from './escape.js';
import { Roadside } from './roadside.js';
import { PathKit } from './paths.js';
const NOINPUT = Object.freeze({});

const T = 16, G = 1500, JUMP = 400, TOSS = 610, SPRING = 690, RUN = 105, MAXFALL = 380, PW = 10, PH = 14;
const GROUP_COLORS = { p: '#ff7a5a', q: '#5ad0a0', r: '#c07aff' };

export class LevelScene {
  constructor(app, opts) {
    this.app = app; this.opts = opts; this.kind = opts.kind; this.id = opts.id; this.cfg = opts.cfg;
    this.fx = new FX(); this.t = 0; this.lt = 0; this.time = 0;
    const cfg = this.cfg;
    this.L = this.kind === 'boss' ? buildArena(opts.id, cfg) : buildLevel(opts.id, cfg, cfg.seq ? cfg.seq : cfg.chunks ? ['start', ...cfg.chunks, 'artifactledge', 'exit'] : null);
    const L = this.L;
    this.ts = TILESETS[cfg.ts] || TILESETS.meadow;
    this.grav = cfg.grav || 1; this.wind = cfg.wind || 0; this.dark = !!cfg.dark;
    this.bg = buildBackground(cfg.bg, app.VH);
    this.renderStatic();
    this.crowd = cfg.crowdFlow && this.kind !== 'boss' ? new CrowdFlow(this) : null;
    this.esc = cfg.escape && this.kind !== 'boss' ? new Escape(this) : null; // 7-1 Over My Head: auto-scroll escape
    // world state
    this.collected = new Set(opts.collected || []);
    this.enemies = L.enemies.map(e => ({ ...e, vx: 0, vy: 0, face: -1, hp: ENEMY_TYPES[e.type].hp, alive: true, t: Math.random() * 3, hx: e.x, hy: e.y, inv: 0, state: 0, rx: e.x, ry: e.y }));
    this.crates = L.crates.map(c => ({ ...c, vy: 0, rx: c.x, ry: c.y }));
    this.crumbles = L.crumbles.map(c => ({ ...c, s: 0, t: 0 }));
    this.kit = new PathKit(this); // path types + teamwork kit (ice, ropes, mist, currents, spotlights, timed doors, fragile floors, parcels, call/response, vans, vines, pools)
    this.plateOn = L.plates.map(() => 0); this.latched = new Set(); this.doorOpen = {}; this.doorAmt = L.doors.map(() => 0);
    this.proj = []; this.cp = 0; this.pvVisited = new Set(); this.exitWait = [false, false];
    this.toastCool = 0; this.signNear = null; this.done = false; this.endTimer = 0;
    // players
    const sp = opts.spawn;
    this.players = [0, 1].map(i => this.makePlayer(i, sp ? { x: sp.x + i * 14, y: sp.y } : L.spawn[i]));
    this.ctrl = 0; // solo: which hero is controlled
    this.road = cfg.hammock && this.kind === 'level' ? new Roadside(this) : null; // D: roadside hammock between two perfectly spaced trees
    this.partnerMode = 'follow';
    this.cam = { x: 0, y: 0 }; this.snapCam();
    this.boss = this.kind === 'boss' ? makeBoss(opts.id, this) : null;
    this.guns = this.boss && this.boss.id !== 'david' ? new BossGuns(this) : null; // A: real boss guns (David stays gun-free: that fight is Sarah's punches)
    this.title = cfg.name || (this.boss && this.boss.name) || ''; this.titleT = 5;
    { const na = L.artifacts.length, nk = L.keeps.length, bits = []; if (na) bits.push(na + ' artifact'); if (nk) bits.push(nk + ' keepsake' + (nk > 1 ? 's' : ''));
      this.goal = cfg.escape ? 'Goal: ONE perfect run. Any slip, both restart' : this.boss ? 'Goal: hit the glowing weak spots - together' : cfg.hub ? 'Explore! Find ' + nk + ' keepsakes, then walk right' : this.kind === 'secret' ? 'Goal: grab the hidden artifact' : this.kind === 'challenge' ? 'Challenge: reach the flag, grab the artifact' : 'Goal: reach the flag together'; this.goal2 = !this.boss && !cfg.hub && this.kind === 'level' && bits.length ? bits.join(' + ') + ' hidden' : ''; }
    this.idleT = 0;
    this.netAcc = 0; this.snapVer = 0; this.gcVer = 0;
    this.stats = { gems: 0, revives: 0, falls: 0, capKnocks: 0, capSaves: 0, capFlips: 0 };
    this.capOK = this.kind !== 'boss' && !(opts.ci != null && this.app.capAt && this.app.capAt(opts.ci));
    this.startToasts = []; if (this.boss && (app.mode !== 'online' || Net.isHost)) { const bl = BOSS_LINES[opts.id]; if (bl) this.startToasts.push(bl.intro); }
    if (opts.id === 'HUB-5' && (app.mode !== 'online' || Net.isHost)) this.startToasts.push([{ who: 'narr', text: 'Luna is home. She pads along behind you, pounces on pests, and slow-blinks if you tap her.' }]);
    if (opts.id === 'NO-1' && (app.mode !== 'online' || Net.isHost)) this.startToasts.push([{ who: 'narr', text: 'Luna is an angel now. If a friend goes down, TAP her glowing halo to bring them back.' }]);
    if (opts.id === 'NF-1' && (app.mode !== 'online' || Net.isHost)) this.startToasts.push([{ who: 'narr', text: 'The boards are slick and the roar is a wall. Stay close. The light at the end of the tunnel is the falls, from the inside.' }]);
    if (opts.id === 'HUB-NF' && (app.mode !== 'online' || Net.isHost)) this.startToasts.push([{ who: 'narr', text: 'The guest suite deck. Walk around, find the little things. The hot tub is already warm.' }]);
    if (cfg && cfg.buzz && (app.mode !== 'online' || Net.isHost)) this.startToasts.push([{ who: 'narr', text: 'Two drinks in. The path is a little wobblier than you remember. Walk it off, together.' }]);
    if (cfg && cfg.haze && (app.mode !== 'online' || Net.isHost)) this.startToasts.push([{ who: 'narr', text: 'Everything is hazy, floaty and very, very funny. Jump longer, land softer.' }]);
  }
  makePlayer(slot, pos) {
    const ch = this.app.chars[slot];
    return { slot, char: ch, x: pos.x, y: pos.y, vx: 0, vy: 0, face: slot ? -1 : 1, onGround: false, coyote: 0, jbuf: 0, climb: false, drop: 0, hp: 3, max: 3, inv: 0, state: 'ok', punch: 0, pcool: 0, lift: 0, anim: 'idle', at: 0, safe: { x: pos.x, y: pos.y }, standOn: null, rx: pos.x, ry: pos.y, stuck: 0, prevX: pos.x, prevY: pos.y, jumpHeld: false, landed: 0, push: 0, inDir: 0, cap: 0, cx: 0, cy: 0, cvx: 0, cvy: 0, ct: 0, wink: 0, capCool: 0, gag: 0, gagLine: '', skin: ch === 'james' ? (this.app.progress.capSkin || 0) : (this.app.progress.tieSkin || 0) };
  }
  owns(slot) { return this.app.mode !== 'online' ? true : (Net.isHost ? slot === 0 : slot === 1); }
  get host() { return this.app.mode !== 'online' || Net.isHost; }
  partnerOf(p) { return this.players[1 - p.slot]; }

  // ---------- static layer ----------
  renderStatic() {
    const L = this.L, ts = this.ts, segW = 256; this.segs = [];
    const solid = (x, y) => x < 0 || x >= L.W || (y >= 0 && y < L.H && L.tiles[y * L.W + x] === 1);
    const depthMap = new Uint8Array(L.W * L.H);
    for (let x = 0; x < L.W; x++) { let d = 0; for (let y = 0; y < L.H; y++) { if (L.tiles[y * L.W + x] === 1) { depthMap[y * L.W + x] = d; d++; } else d = 0; } }
    const bld = [];
    if (this.cfg.police) { const n = L.npcs[0]; if (n) bld.push(['police', n.x + 12, n.y]); else bld.push(['police', 4 * T, (L.H - 2) * T]); }
    if (this.cfg.landmark) { const n = L.npcs[0], ex = L.exits[0]; if (this.cfg.police && ex) bld.push([this.cfg.landmark, ex.x - 150, ex.y]); else bld.push([this.cfg.landmark, n ? n.x + 16 : 3 * T, n ? n.y : (L.H - 2) * T]); }
    for (const pv of L.pvs) bld.push(['pv', pv.x - 60, pv.y]);
    for (const e of L.exits) bld.push(this.cfg.exitBld ? [this.cfg.exitBld, e.x - 22, e.y] : ['exit', e.x - 14, e.y]);
    const bcache = {};
    for (let sx = 0; sx < L.W * T; sx += segW) {
      const [c, g] = mkCanvas(segW, L.H * T); g.translate(-sx, 0);
      for (const [k, bx, by] of bld) { const b = bcache[k] || (bcache[k] = building(k)); if (bx + b.width >= sx && bx <= sx + segW) g.drawImage(b, bx, by - b.height); }
      for (const d of L.decor) if (d.x > sx - 40 && d.x < sx + segW + 40) drawProp(g, d.name, d.x, d.y, d.seed, ts);
      const x0 = Math.max(0, Math.floor(sx / T) - 1), x1 = Math.min(L.W, Math.ceil((sx + segW) / T) + 1);
      for (let y = 0; y < L.H; y++) for (let x = x0; x < x1; x++) {
        const v = L.tiles[y * L.W + x], px = x * T, py = y * T;
        if (v === 1) drawSolidTile(g, ts, px, py, x, y, { u: !solid(x, y - 1) && y > 0, d: !solid(x, y + 1) && y < L.H - 1, l: !solid(x - 1, y), r: !solid(x + 1, y) }, depthMap[y * L.W + x]);
        else if (v === 2) { // wooden bridge plank
          g.fillStyle = '#8a5a32'; g.fillRect(px, py, T, 5); g.fillStyle = '#c08a52'; g.fillRect(px, py, T, 2); g.fillStyle = '#5a3a22'; g.fillRect(px + 7, py, 1, 5); g.fillRect(px, py + 5, T, 1);
          g.fillStyle = '#c8a070'; if (L.tiles[y * L.W + x - 1] !== 2) g.fillRect(px, py - 6, 2, 11); if (L.tiles[y * L.W + x + 1] !== 2) g.fillRect(px + 14, py - 6, 2, 11);
          g.fillStyle = '#a88050'; g.fillRect(px, py - 5, T, 1);
        } else if (v === 3) { g.fillStyle = '#8a5a32'; g.fillRect(px + 2, py, 2, T); g.fillRect(px + 12, py, 2, T); g.fillStyle = '#c08a52'; for (let k = 2; k < T; k += 5) g.fillRect(px + 2, py + k, 12, 2); }
        else if (v === 4) { for (let k = 0; k < 4; k++) { g.fillStyle = '#c8c8d8'; g.fillRect(px + k * 4 + 1, py + 10, 2, 6); g.fillRect(px + k * 4 + 1.5 | 0, py + 8, 1, 2); g.fillStyle = '#7a7a8a'; g.fillRect(px + k * 4 + 2, py + 11, 1, 5); } }
      }
      for (const s of L.signs) if (s.x > sx - 20 && s.x < sx + segW + 20) drawProp(g, 'sign', s.x - 6, s.y, 1, ts);
      this.segs.push(c);
    }
  }
  tileAt(x, y) { const L = this.L; if (x < 0 || x >= L.W) return 1; if (y < 0) return 0; if (y >= L.H) return 0; const v = L.tiles[y * L.W + x]; return v === 0 && this.kit && this.kit.lad[y * L.W + x] ? 3 : v; }
  solidTile(tx, ty) {
    const v = this.tileAt(tx, ty); if (v === 1) return true;
    if (this.solidExtra.has(tx + ',' + ty)) return true;
    return false;
  }
  computeSolidExtra() {
    const s = new Set(), L = this.L;
    L.doors.forEach((d, i) => { if (this.doorAmt[i] < 0.5) s.add(d.x + ',' + d.y); });
    L.appear.forEach(a => { if (this.latched.has(a.g)) s.add(a.x + ',' + a.y); });
    this.crumbles.forEach(c => { if (c.s < 2) s.add(c.x + ',' + c.y); });
    if (this.kit) this.kit.solid(s);
    this.solidExtra = s;
  }
  moverPos(m, t) {
    if (m.pad) return { x: m.x, y: this.kit.poolLevel(this.L.pools[m.pool], t) - 3 }; // lily pads ride the rising water
    if (m.hold) { const len = Math.abs(m.dx) + Math.abs(m.dy), per = len / 50, tot = 2 * (per + m.hold); let u = (t + m.ph * tot) % tot; const sm = (k) => k * k * (3 - 2 * k); let k = u < m.hold ? 0 : u < m.hold + per ? sm((u - m.hold) / per) : u < 2 * m.hold + per ? 1 : 1 - sm((u - 2 * m.hold - per) / per); return { x: m.x + m.dx * k, y: m.y + m.dy * k }; }
    const len = Math.abs(m.dx) + Math.abs(m.dy); const per = len / 38; let k = ((t / per + m.ph * 2) % 2); k = k > 1 ? 2 - k : k; k = k * k * (3 - 2 * k); return { x: m.x + m.dx * k, y: m.y + m.dy * k }; }
  boxes(except) { // solid boxes: crates
    const b = []; for (const c of this.crates) if (c !== except) b.push({ x: c.rx, y: c.ry, w: 16, h: 16, crate: c }); return b;
  }
  // ---------- player physics ----------
  collideX(p) {
    const top = p.y - PH, bot = p.y - 0.01; const l = p.x - PW / 2, r = p.x + PW / 2;
    const ty0 = Math.floor(top / T), ty1 = Math.floor(bot / T);
    if (p.vx > 0 || p.pushDir > 0) { const tx = Math.floor(r / T); for (let ty = ty0; ty <= ty1; ty++) if (this.solidTile(tx, ty)) { p.x = tx * T - PW / 2 - 0.01; p.vx = Math.min(0, p.vx); p.wallHit = 1; } }
    if (p.vx < 0 || p.pushDir < 0) { const tx = Math.floor(l / T); for (let ty = ty0; ty <= ty1; ty++) if (this.solidTile(tx, ty)) { p.x = (tx + 1) * T + PW / 2 + 0.01; p.vx = Math.max(0, p.vx); p.wallHit = -1; } }
    for (const b of this.boxes()) {
      if (p.y - PH < b.y + b.h && p.y > b.y + 0.5 && p.x + PW / 2 > b.x && p.x - PW / 2 < b.x + b.w) {
        if (p.x < b.x + b.w / 2) { p.x = b.x - PW / 2; p.touchCrate = { c: b.crate, dir: 1 }; } else { p.x = b.x + b.w + PW / 2; p.touchCrate = { c: b.crate, dir: -1 }; }
        p.vx = 0;
      }
    }
    if (this.boss && this.boss.clampPlayer) this.boss.clampPlayer(p); // ch8 storm: each fights their own half until the wall falls
  }
  landOn(p, prevBot) {
    // returns surface y if landing this frame
    const L = this.L; const l = p.x - PW / 2 + 1, r = p.x + PW / 2 - 1; const bot = p.y;
    let best = null; const consider = (y, what) => { if (y >= prevBot - 0.5 && y <= bot + 0.01 && (best === null || y < best.y)) best = { y, what }; };
    for (let tx = Math.floor(l / T); tx <= Math.floor(r / T); tx++) {
      for (let ty = Math.floor((prevBot - 1) / T); ty <= Math.floor(bot / T); ty++) {
        const v = this.tileAt(tx, ty); const y = ty * T;
        if (this.solidTile(tx, ty)) consider(y, 'solid');
        else if (v === 2 && p.drop <= 0 && !p.climb) consider(y, 'plank');
        else if (v === 3 && !p.climb && this.tileAt(tx, ty - 1) !== 3 && p.drop <= 0) consider(y, 'plank');
      }
    }
    for (const m of L.movers) { const mp = this.moverPos(m, this.lt); if (r > mp.x && l < mp.x + m.w) consider(mp.y, { mover: m }); }
    for (const b of this.boxes()) if (r > b.x && l < b.x + b.w) consider(b.y, 'crate');
    const q = this.partnerOf(p);
    if (q.state === 'ok' && Math.abs(q.rx - p.x) < PW && p.state === 'ok') consider(q.ry - PH, { partner: q });
    return best;
  }
  stepPlayer(p, inp, dt) {
    if (p.state === 'exit') { p.vx = 0; return; }
    if (p.state === 'bubble') return this.stepBubble(p, inp, dt);
    if (this.road && this.road.seat(p, dt)) return;
    const ground = p.onGround; p.prevX = p.x; p.prevY = p.y;
    const dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0); p.inDir = dir;
    if (dir) p.face = dir;
    p.inv = Math.max(0, p.inv - dt); p.punch = Math.max(0, p.punch - dt); p.pcool = Math.max(0, p.pcool - dt); p.lift = Math.max(0, p.lift - dt); p.drop = Math.max(0, p.drop - dt);
    // ladder
    const ctx = Math.floor(p.x / T), cty = Math.floor((p.y - 6) / T), ctyF = Math.floor((p.y + 1) / T);
    const onLadder = this.tileAt(ctx, cty) === 3 || (inp.d && this.tileAt(ctx, ctyF) === 3);
    if (!p.climb && onLadder && (inp.u || (inp.d && this.tileAt(ctx, ctyF) === 3))) { p.climb = true; p.x += (ctx * T + 8 - p.x) * 0.5; }
    if (p.climb) {
      if (!onLadder && this.tileAt(ctx, ctyF) !== 3) p.climb = false;
      p.vx = dir * 45; p.vy = ((inp.d ? 1 : 0) - (inp.u ? 1 : 0)) * 75;
      if (inp.jp) { p.climb = false; p.vy = -JUMP * 0.75; inp.jp = false; } // silent jump off a ladder/vine
      if (p.vy && Math.floor(this.t * 6) !== Math.floor((this.t - dt) * 6)) Audio.sfx('ladder');
    } else {
      const icy = this.kit.onIce(p); const acc = ground ? (icy ? 240 : 1500) : 1000; const target = dir * RUN * (this.crowd ? this.crowd.mul(p) : 1) * (this.esc ? this.esc.mul(p) : 1) * this.kit.mul(p) * (icy ? 1.25 : 1);
      if (p.bumpT > 0) p.bumpT -= dt; // a butt bump carries for a moment
      else if (p.vx < target) p.vx = Math.min(target, p.vx + acc * dt); else if (p.vx > target) p.vx = Math.max(target, p.vx - acc * dt);
      if (this.wind) p.vx += this.wind * dt * (ground ? 2 : 4) * Math.sin(this.lt * 0.4 + 1) ;
      this.kit.force(p, dt, ground);
      p.vy = Math.min(MAXFALL * (this.grav < 1 ? 0.7 : 1), p.vy + G * this.grav * dt);
      // jump
      if (ground) p.coyote = 0.1; else p.coyote -= dt;
      if (inp.jp && !(this.kit.parcels.length && this.kit.heavy(p))) p.jbuf = 0.12; else p.jbuf -= dt; // can't jump holding a heavy parcel
      if (p.jbuf > 0 && inp.d && ground && p.groundWhat === 'plank') { p.drop = 0.25; p.jbuf = 0; p.onGround = false; }
      else if (p.jbuf > 0 && p.coyote > 0) {
        p.vy = -JUMP * (this.grav < 1 ? 0.92 : 1); p.jbuf = 0; p.coyote = 0; p.onGround = false; p.jumpHeld = true; this.fx.burst('dust', p.x, p.y); // a plain jump is SILENT (Jim t181u): footsteps only
        if ((p.standOn && p.standOn.partner) || this.lt - (p.leftPartnerLt ?? -9) < 0.15) { p.vy -= 20; this.cue('headbounce', this.app.mode === 'solo' && p.slot !== this.ctrl ? 0.7 : 1); } // ...except jumping off your partner's head
      }
      if (p.jumpHeld && !inp.j && p.vy < -120) { p.vy *= 0.5; p.jumpHeld = false; }
      if (p.vy >= 0) p.jumpHeld = false;
    }
    // carried by mover / partner
    if (p.onGround && p.standOn) {
      if (p.standOn.mover) { const m = p.standOn.mover; const a = this.moverPos(m, this.lt - dt), b = this.moverPos(m, this.lt); p.x += b.x - a.x; p.y += b.y - a.y; }
      else if (p.standOn.partner) { const q = p.standOn.partner; p.x += (q.rx - (q.lastRx ?? q.rx)); p.leftPartnerLt = this.lt; }
    }
    // move X
    p.touchCrate = null; p.wallHit = 0; p.pushDir = dir;
    p.x += p.vx * dt + (this.crowd ? this.crowd.carry(p, dt) : 0); this.collideX(p); if (this.kit.chase) this.kit.chaseClamp(p);
    // move Y
    const prevBot = p.y; p.y += p.vy * dt;
    p.onGround = false; p.standOn = null;
    if (p.vy >= 0) {
      const s = this.landOn(p, prevBot);
      if (s) {
        if (!ground && p.vy > 200) { this.fx.burst('land', p.x, s.y); Audio.sfx('land', 1, this.app.mode === 'online' || p.slot === 0 ? 0.9 : 0.5); p.landed = 0.12; }
        if (!ground && typeof s.what === 'object' && s.what.partner) this.headLanding(p, s.what.partner, p.vy);
        p.y = s.y; p.vy = 0; p.onGround = true; p.groundWhat = typeof s.what === 'string' ? s.what : 'obj'; p.standOn = typeof s.what === 'object' ? s.what : null;
        if (s.what === 'solid' && !p.climb) { const tx = Math.floor(p.x / T); const ty = Math.floor(s.y / T); if (!this.crumbleAt(tx, ty) && this.solidTile(tx - 1, ty) && this.solidTile(tx + 1, ty)) p.safe = { x: p.x, y: p.y }; }
        if (p.climb && !inp.d) p.climb = this.tileAt(Math.floor(p.x / T), Math.floor((p.y - 6) / T)) === 3 && inp.u;
      }
    } else {
      const top = p.y - PH; const ty = Math.floor(top / T);
      for (let tx = Math.floor((p.x - PW / 2 + 1) / T); tx <= Math.floor((p.x + PW / 2 - 1) / T); tx++) if (this.solidTile(tx, ty)) { p.y = (ty + 1) * T + PH; p.vy = 0; }
      for (const b of this.boxes()) if (p.x + PW / 2 > b.x && p.x - PW / 2 < b.x + b.w && top < b.y + b.h && top > b.y) { p.y = b.y + b.h + PH; p.vy = 0; }
    }
    // springs
    for (const s of this.L.springs) if (p.vy >= 0 && Math.abs(p.x - (s.x + 8)) < 9 && Math.abs(p.y - (s.y + 8)) < 6) { p.vy = -SPRING * (this.grav < 1 ? 0.85 : 1); p.onGround = false; s.anim = 0.3; Audio.sfx('spring'); this.fx.burst('springpuff', s.x + 8, s.y + 8); }
    // hazards
    const tx = Math.floor(p.x / T), tyF = Math.floor((p.y - 2) / T), tyM = Math.floor((p.y - 8) / T);
    if (this.tileAt(tx, tyF) === 4 && (p.y % T) > 9) this.hurt(p, 1, 0);
    if (this.tileAt(tx, tyF) === 5 || this.tileAt(tx, tyM) === 5) { this.fx.burst('splash', p.x, Math.floor(p.y / T) * T); Audio.sfx('splash'); this.fallOut(p); }
    if (p.y > this.L.H * T + 24) { Audio.sfx('fall'); this.fallOut(p); }
    if (this.kit.any) this.kit.hazards(p);
    // action: toss or punch
    if (inp.ap && p.pcool <= 0 && p.char === 'james' && this.capOK && p.cap === 2 && !this.riderOn(p)) { p.pcool = 0.3; this.capGag(p); } // a rider on his head wins: toss first, cap gag after
    else if (inp.ap && p.pcool <= 0 && p.char === 'james' && this.capOK && p.cap === 0 && inp.d && p.onGround) { this.capFlip(p); }
    else if (inp.ap && p.pcool <= 0) {
      const q = this.partnerOf(p);
      // partner on my head? Remote partners are seen ~100 ms late, so also accept "they said they were on me within 250 ms";
      // the rider's own phone makes the final call (recvToss) so the boost always matches what they see.
      const qOnMe = q.state === 'ok' && ((Math.abs(q.rx - p.x) < PW + 2 && Math.abs(q.ry - (p.y - PH)) < 3) || (!this.owns(q.slot) && Math.abs(q.rx - p.x) < PW + 8 && q.ry < p.y - PH + 6 && q.ry > p.y - PH - 24 && (q.onPartner || Net.now() - (q.onPartnerAt || -1e9) < 250)));
      const meOnQ = this.app.mode === 'solo' && p.standOn && p.standOn.partner;
      if (qOnMe) { this.doToss(q, p); p.lift = 0.35; p.pcool = 0.4; }
      else if (meOnQ) { p.vy = -TOSS; p.onGround = false; this.fx.burst('tossburst', p.x, p.y); this.cue('throw'); p.pcool = 0.4; }
      else if (this.kit.any && this.kit.act(p)) { p.pcool = 0.35; }
      else if (p.char === 'sarah' && !this.boss && q.state === 'ok' && Math.abs(q.rx - p.x) < PW + 5 && Math.abs(q.ry - p.y) < 5) { p.punch = 0.18; p.pcool = 0.5; this.doBump(q, p); }
      else { p.punch = 0.18; p.pcool = 0.3; Audio.sfx('whiff'); this.tryInteract(p); }
    }
    // animation state
    p.at += dt;
    const prev = p.anim;
    if (p.climb) p.anim = 'climb';
    else if (p.punch > 0) p.anim = 'punch';
    else if (p.lift > 0) p.anim = 'lift';
    else if (p.inv > 1.0) p.anim = 'hurt';
    else if (!p.onGround) p.anim = p.vy < 0 ? 'jump' : 'fall';
    else if (p.touchCrate && dir) p.anim = 'push';
    else if (Math.abs(p.vx) > 10) p.anim = 'run';
    else p.anim = 'idle';
    if (prev !== p.anim) p.at = 0;
    if (p.anim === 'run' && Math.random() < 0.08) this.fx.burst('dust', p.x, p.y, { dir: p.face });
    p.rx = p.x; p.ry = p.y;
  }
  crumbleAt(tx, ty) { return this.crumbles.find(c => c.x === tx && c.y === ty); }
  stepBubble(p, inp, dt) {
    const q = this.partnerOf(p); p.inv = 0; p.at += dt; p.anim = 'hurt';
    let tx = q.state === 'ok' ? q.rx : p.x, ty = q.state === 'ok' ? q.ry - 20 : p.y;
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1;
    const sp = d > 200 ? 140 : 45;
    p.vx = dx / d * sp + ((inp.r ? 1 : 0) - (inp.l ? 1 : 0)) * 40; p.vy = dy / d * sp + Math.sin(this.t * 3) * 10 + ((inp.d ? 1 : 0) - (inp.u ? 1 : 0)) * 40;
    p.x += p.vx * dt; p.y += p.vy * dt; p.y = Math.min(p.y, this.L.H * T - 20); if (this.boss && this.boss.clampPlayer) this.boss.clampPlayer(p);
    p.rx = p.x; p.ry = p.y;
  }
  // ---- James and his cap ----
  // a soft head landing (tap jump, or falling in gently) keeps the cap on with a wink; a heavy one knocks it off
  headLanding(p, q, vy) {
    if (!this.capOK || q.char !== 'james' || p.char === 'james' || q.state !== 'ok') return;
    if (q.cap !== 0) return;
    if (vy > 300 && (q.capCool || 0) <= 0) { const dir = p.x < q.rx ? 1 : -1; this.capEvent({ e: 'capknock', dir }); }
    else if (vy > 60) this.capEvent({ e: 'capwink' });
  }
  capEvent(m) { this.onCapEvent(m); if (this.app.mode === 'online' && Net.peer) Net.send({ t: 'ev', ...m }); }
  jamesP() { return this.players.find(p => p.char === 'james'); }
  onCapEvent(m) {
    const j = this.jamesP(); if (!j) return; const st = this.app.progress.stats || (this.app.progress.stats = {});
    if (m.e === 'capknock') {
      this.stats.capKnocks++; st.capKnocks = (st.capKnocks || 0) + 1; Audio.sfx('capbonk'); this.fx.burst('sparkle', j.rx, j.ry - 18);
      j.gag = 2.2; j.gagLine = CAP_LINES[(st.capKnocks - 1) % CAP_LINES.length];
      const sar = this.players.find(p => p.char !== 'james'); if (sar) { sar.sorry = 1.4; sar.sorryLine = CAP_SORRY[st.capKnocks % CAP_SORRY.length]; }
      j.capCool = 10; if (this.owns(j.slot) && j.cap === 0) { j.cap = 2; j.cx = j.x; j.cy = j.y - 16; j.cvx = (m.dir || 1) * 70; j.cvy = -230; j.ct = 0; j.capCool = 10; }
      if (!st.capTip) { st.capTip = 1; this.app.toast([['sarah', 'Oops! Tap jump for a softer landing and his cap stays on.'], ['james', 'My cap! Walk over it to grab it back.']]); }
    } else if (m.e === 'capwink') { j.wink = 0.7; this.stats.capSaves++; st.capSaves = (st.capSaves || 0) + 1; Audio.sfx('capwink'); }
    else if (m.e === 'capbark') { j.gag = 2.6; j.gagLine = String(m.line || '').slice(0, 24); }
    else if (m.e === 'capback') { this.fx.burst('sparkle', j.rx, j.ry - 16); Audio.sfx('capback'); j.gag = 0; }
  }
  capGag(p) { p.gag = 1.4; p.gagLine = CAP_LINES[Math.floor(Math.random() * CAP_LINES.length)]; Audio.sfx('whiff'); }
  capFlip(p) {
    p.cap = 1; p.cx = p.x + p.face * 6; p.cy = p.y - 14; p.cvx = p.face * 270; p.cvy = 0; p.ct = 0; p.pcool = 0.35; this.stats.capFlips++;
    const st = this.app.progress.stats || (this.app.progress.stats = {}); st.capFlips = (st.capFlips || 0) + 1; Audio.sfx('toss'); p.punch = 0.18;
  }
  stepCap(p, dt) {
    p.wink = Math.max(0, p.wink - dt); p.capCool = Math.max(0, (p.capCool || 0) - dt); p.gag = Math.max(0, p.gag - dt);
    if (p.cap === 1) { // flipped cap: out like a boomerang, back to his hand
      p.ct += dt; const back = p.ct > 0.38 || p.cret;
      if (!back) { p.cx += p.cvx * dt; if (this.solidTile(Math.floor(p.cx / T), Math.floor(p.cy / T))) p.cret = true; }
      else { const dx = p.x - p.cx, dy = (p.y - 14) - p.cy, d = Math.hypot(dx, dy) || 1; const sp = 300 * dt; p.cx += dx / d * Math.min(sp, d); p.cy += dy / d * Math.min(sp, d); if (d < 8 || p.ct > 3) { p.cap = 0; p.cret = false; Audio.sfx('capwink'); p.wink = 0.5; } }
      for (const g of this.L.gems) if (!this.collected.has(g.id) && Math.abs(g.x - p.cx) < 10 && Math.abs(g.y - p.cy) < 10) { this.collected.add(g.id); Audio.sfx('gem'); this.fx.burst('gemburst', g.x, g.y); this.request({ t: 'ev', e: 'gem', id: g.id }); }
      for (const e of this.enemies) if (e.alive && !(e.lhit > 0) && Math.abs((e.rx ?? e.x) - p.cx) < 10 && Math.abs((e.ry ?? e.y) - 6 - p.cy) < 10) { this.reportHit(e, 'punch'); p.cret = true; }
    } else if (p.cap === 2) { // knocked off: tumbles, lands, waits to be grabbed
      p.ct += dt; p.cvy = Math.min(300, p.cvy + 900 * dt); p.cx += p.cvx * dt; const ny = p.cy + p.cvy * dt;
      if (p.cvy > 0 && this.solidTile(Math.floor(p.cx / T), Math.floor((ny + 2) / T))) { p.cy = Math.floor((ny + 2) / T) * T - 2; p.cvy = 0; p.cvx *= 0.5; } else p.cy = ny;
      if (this.solidTile(Math.floor((p.cx + Math.sign(p.cvx) * 3) / T), Math.floor(p.cy / T))) p.cvx = 0;
      const lost = p.cy > this.L.H * T || p.ct > 12;
      if (lost || (p.ct > 0.4 && p.state === 'ok' && Math.abs(p.x - p.cx) < 12 && Math.abs(p.y - 6 - p.cy) < 16)) { p.cap = 0; p.capCool = 8; this.capEvent({ e: 'capback' }); if (lost) this.app.toast([['james', 'A gust blew my cap right back. Lucky.']]); }
    }
  }
  drawCap(g, p, cx, cy) {
    if (!(p.char === 'james' && this.capOK)) return;
    if (p.cap === 0) { if (p.wink > 0) { const x = Math.round(p.rx - cx) + p.face * 5, y = Math.round(p.ry - cy) - 21 - Math.round((0.7 - p.wink) * 6); g.fillStyle = '#ffffff'; g.fillRect(x, y - 2, 1, 5); g.fillRect(x - 2, y, 5, 1); g.globalAlpha = 0.6; g.fillRect(x - 1, y - 1, 3, 3); g.globalAlpha = 1; } return; }
    const S = jamesCapSet(p.skin || 0, this.app.gray > 0 ? this.app.gray : 0); const fr = S.idle[0][0];
    const x = Math.round(p.cx - cx), y = Math.round(p.cy - cy);
    g.save(); g.translate(x, y); if (p.cap === 1) g.rotate(this.t * 18 * Math.sign(p.cvx || 1)); else if (p.cvy) g.rotate(this.t * 9);
    g.drawImage(fr, 3, 0, 14, 6, -7, -3, 14, 6); g.restore();
    if (p.cap === 2 && !p.cvy && Math.floor(this.t * 3) % 2 === 0) { g.fillStyle = '#ffffff'; g.fillRect(x, y - 8, 1, 3); g.fillRect(x - 1, y - 7, 3, 1); }
  }
  // the only two jump-ish sounds left (Jim t181u), recorded samples, two soft layers each: off the partner's head / thrown high
  cue(k, vol = 1) { if (k === 'headbounce') { Audio.sfx('headbounce', 1, 0.5 * vol); Audio.sfx('headbounce2', 0.8, 0.22 * vol); } else if (k === 'throw') { Audio.sfx('throw', 1.05, 0.5 * vol); Audio.sfx('throw2', 1.25, 0.18 * vol); } }
  riderOn(p) { const q = this.partnerOf(p); return !!q && q.state === 'ok' && Math.abs(q.rx - p.x) < PW + 4 && q.ry < p.y - PH + 4 && q.ry > p.y - PH - 8 && (q.onGround || q.onPartner); }
  doToss(q, by) {
    this.fx.burst('tossburst', q.rx, q.ry); this.cue('throw'); this.tossLt = this.lt; // the thrower's phone (the rider's phone plays its own in recvToss)
    if (this.owns(q.slot)) { q.vy = -TOSS; q.onGround = false; q.vx += by.face * 30; }
    else Net.send({ t: 'ev', e: 'toss', vx: by.face * 30 });
  }
  // 38: Sarah's butt bump. Act while you're right next to him and he gets shoved off along the ground (handy for ledges)
  doBump(q, by) {
    const dir = Math.sign(q.rx - by.x) || -by.face; Audio.sfx('bump', 1, 0.5); this.fx.burst('tossburst', (q.rx + by.x) / 2, q.ry - 6);
    if (this.owns(q.slot)) this.recvBump({ vx: dir * 180 }, q); else Net.send({ t: 'ev', e: 'bump', vx: dir * 180 });
    const st = this.app.progress.stats || (this.app.progress.stats = {}); st.bumps = (st.bumps || 0) + 1;
    if (st.bumps === 1) this.app.toast([['sarah', 'Butt bump!'], ['james', 'Rude. Effective, but rude.']]);
  }
  recvBump(m, who) { const me = who || this.players[Net.isHost ? 0 : 1]; if (!me || me.state !== 'ok') return; me.vx = m.vx || 0; me.vy = -170; me.onGround = false; me.bumpT = 0.35; }
  // a boost from the partner's phone: resolved here, on the jumper's own phone, with a 250 ms grace window
  recvToss(m) {
    const me = this.players[Net.isHost ? 0 : 1]; if (!me || me.state !== 'ok') return;
    const onNow = me.onGround && me.standOn && me.standOn.partner, recent = this.lt - (me.leftPartnerLt ?? -9) < 0.25 && me.vy > -JUMP * 0.6;
    if (!onNow && !recent) return;
    me.vy = -TOSS; me.onGround = false; me.vx += m.vx || 0; this.cue('throw'); this.fx.burst('tossburst', me.x, me.y); this.stats.tosses = (this.stats.tosses || 0) + 1;
  }
  hurt(p, dmg, kx) {
    if (this.road && this.road.rest > 0) return; // nobody gets hurt in the hammock
    if (p.inv > 0 || p.state !== 'ok') return;
    if (this.esc && this.esc.hard && this.esc.state === 'run' && this.owns(p.slot)) { this.esc.onHurt(p); return; } // the chase: any hit restarts the run
    p.hp -= dmg; p.inv = 1.4; p.vy = -230; p.vx = (kx || -p.face) * 110; p.onGround = false; Audio.sfx('hurt'); this.fx.burst('hitspark', p.x, p.y - 8);
    this.app.shake(4);
    if (p.hp <= 0) this.toBubble(p);
  }
  toBubble(p) { p.state = 'bubble'; p.hp = 0; Audio.sfx('bubble'); if (p.char === 'james' && this.owns(p.slot)) { const line = rollBark(this.app); if (line) this.capEvent({ e: 'capbark', line }); } p.climb = false; if (this.app.mode === 'solo' && this.ctrl === p.slot) { const q = this.partnerOf(p); if (q.state === 'ok') { this.ctrl = q.slot; this.partnerMode = 'follow'; } } }
  fallOut(p) {
    if (this.esc && this.esc.state === 'run') { Audio.sfx('fall'); return this.esc.caught(p); } // the escape never sends you back: you land beside your partner
    this.stats.falls++;
    p.hp -= 1; p.inv = 1.4; p.vx = 0; p.vy = 0; p.x = p.safe.x; p.y = p.safe.y - 2; p.climb = false;
    if (p.hp <= 0) this.toBubble(p); else Audio.sfx('hurt');
  }
  tryInteract(p) {
    const L = this.L;
    for (const n of L.npcs) if (Math.abs(n.x - p.x) < 24 && Math.abs(n.y - p.y) < 20) { this.request({ t: 'ev', e: 'npc', who: n.who }); return; }
    for (const s of L.secrets) if (Math.abs(s.x - p.x) < 12 && Math.abs(s.y - p.y) < 12) { this.request({ t: 'ev', e: 'secret', room: s.room, x: s.x, y: s.y }); return; }
  }
  // client -> host request (or local apply)
  request(m) { if (this.host) { this.onEvent(m, true); return; }
    const pk = m.e === 'gem' ? m.id : m.e === 'heart' ? 'h' + m.id : m.e === 'keep' ? 'K' + m.id : m.e === 'art' ? 'a' : null;
    if (pk !== null) (this.pendReq || (this.pendReq = new Map())).set(pk, { m, at: performance.now() });
    Net.send(m, pk !== null || m.e === 'secret'); }
  reportHit(e, kind) {
    e.lhit = 0.25;
    if (this.host) this.applyHit(e.id, kind); else Net.send({ t: 'ev', e: 'hit', id: e.id, k: kind });
  }
  applyHit(id, kind) {
    const e = this.enemies.find(x => x.id === id); if (!e || !e.alive || e.inv > 0) return;
    const ty = ENEMY_TYPES[e.type];
    if (kind === 'punch' && ty.armored) { Audio.sfx('clack'); return; }
    e.hp -= 1; e.inv = 0.35; Audio.sfx('hit_' + e.type); this.fx.burst('hitspark', e.x, e.y - 6);
    if (e.hp <= 0) { e.alive = false; Audio.sfx('die_' + e.type); this.fx.burst('poof', e.x, e.y - 6); this.hitstop = 0.05; }
    else { e.vx = (kind === 'punch' ? 1 : 0) * 80 * -e.face; }
  }
  onEvent(m, local) {
    // host side handling of requests (from guest or local)
    if (!this.host) return;
    if (m.e && m.e.startsWith('cap')) { if (!local) this.onCapEvent(m); return; }
    switch (m.e) {
      case 'hit': this.applyHit(m.id, m.k); break;
      case 'lunatap': if (this.comp) this.comp.lunaTap(1); break;
      case 'catblink': if (this.comp) this.comp.catTap(+m.x || 0, +m.y || 0); break;
      case 'gem': if (!this.gotGem) this.gotGem = new Set(); if (!this.gotGem.has(m.id)) { this.gotGem.add(m.id); this.collected.add(m.id); this.gcVer++; this.app.gemCollected(this.id, m.id); this.stats.gems++; } break;
      case 'heart': this.collected.add('h' + m.id); this.gcVer++; break;
      case 'keep': if (!this.collected.has('K' + m.id) || !this.keepGot || !this.keepGot.has(m.id)) { (this.keepGot = this.keepGot || new Set()).add(m.id); this.collected.add('K' + m.id); this.gcVer++; this.app.gotArtifact(m.id, true); this.app.keepToast(m.id); if (this.app.mode === 'online') Net.send({ t: 'keep', id: m.id }); } break;
      case 'art': if (!this.artGot) { this.artGot = true; this.collected.add('a'); this.gcVer++; this.app.gotArtifact(m.id); } break;
      case 'cp': if (this.cp !== m.id) { this.cp = m.id; Audio.sfx('checkpoint'); const c = this.L.checkpoints.find(k => k.id === m.id); if (c) this.fx.burst('checkflag', c.x, c.y); } break;
      case 'crumble': { const c = this.crumbles[m.i]; if (c && c.s === 0) { c.s = 1; c.t = 0.45; } break; }
      case 'npc': if (this.toastCool <= 0) { const inst = NPCS[m.who] && NPCS[m.who].inst; if (inst) { const mel = ['noteC5', 'noteE5', 'noteG5', 'noteA5', 'noteG5', 'noteE5']; mel.forEach((n, k) => setTimeout(() => Audio.sfx(n), k * 140)); const nn = this.L.npcs.find(q => q.who === m.who); if (nn) this.fx.burst('notes', nn.x, nn.y - 20); } this.app.toast(NPC_LINES[(this.cfg.npcKey && m.who === this.cfg.npc) ? this.cfg.npcKey : m.who] || [], true); this.toastCool = 3; this.npcGift(m.who); } break;
      case 'secret': if (!this.done) { this.done = true; this.app.enterSecret(m.room, { level: this.id, x: m.x, y: m.y, collected: [...this.collected] }); } break;
      case 'bhit': if (this.boss) this.boss.hit(m.k, m.part); break;
      case 'gun': if (this.guns && !local) this.guns.remote(m); break;
      case 'beam': if (this.boss && this.boss.remoteBeam) this.boss.remoteBeam(+m.a); break;
      case 'pv': this.visitPV(m.id); break;
      case 'kit': this.kit.onReq(m); break;
    }
  }
  // Miss Dottie (id 'nana') really hands over the gem from her purse: once per save
  npcGift(who) {
    if (who !== 'nana') return; const P = this.app.progress, st = P.stats = P.stats || {}; if (st.dottieGem) return;
    st.dottieGem = 1; P.gems = (P.gems || 0) + 1; this.stats.gems++; this.app.save();
    const n = this.L.npcs.find(q => q.who === who); if (n) this.fx.burst('gemburst', n.x, n.y - 20); Audio.sfx('gem');
    if (this.app.mode === 'online') Net.send({ t: 'ev', e: 'gift', x: n ? Math.round(n.x) : 0, y: n ? Math.round(n.y) : 0 }, true);
  }
  visitPV(id) {
    if (this.pvVisited.has(id)) return; this.pvVisited.add(id);
    for (const p of this.players) { if (p.state === 'bubble') this.revive(p); p.hp = p.max; }
    if (!Net.isHost || this.app.mode !== 'online') { } 
    Net.send({ t: 'ev', e: 'heal' });
    const n = this.app.progress.pvCount = (this.app.progress.pvCount || 0) + 1;
    this.app.toast(PV_LINES[(n - 1) % PV_LINES.length], true); Audio.sfx('pv');
    const pv = this.L.pvs[id]; if (pv) { this.fx.burst('hearts', pv.x, pv.y - 20); const c = this.L.checkpoints.find(k => k.pv && Math.abs(k.x - pv.x) < 2); if (c) this.cp = c.id; }
  }
  revive(p) {
    p.state = 'ok'; p.hp = 2; p.inv = 1.5; p.vy = -200; p.reviveCool = 1.5; this.fx.burst('reviveburst', p.x, p.y - 8); Audio.sfx('revive'); this.stats.revives++;
    if (!this.owns(p.slot)) Net.send({ t: 'ev', e: 'revive' });
  }
  respawnAll() {
    const c = this.L.checkpoints.find(k => k.id === this.cp); const pos = this.esc ? this.esc.respawnPos() : c ? { x: c.x, y: c.y } : this.L.spawn[0];
    this.players.forEach((p, i) => { p.state = 'ok'; p.hp = p.max; p.inv = 1.5; p.x = pos.x + i * 14; p.y = pos.y; p.vx = p.vy = 0; p.safe = { x: p.x, y: p.y }; p.rx = p.x; p.ry = p.y; });
    Net.send({ t: 'ev', e: 'respawn', x: pos.x + 14, y: pos.y });
    this.app.toast([{ who: 'narr', text: this.esc ? 'Up. Both of you. Keep running.' : 'Back to the checkpoint. Falling down is part of it.' }], false);
    if (this.boss) this.boss.onRespawn && this.boss.onRespawn();
  }
  // ---------- per-frame ----------
  update(dt) {
    this.t += dt; this.time += dt; this.titleT -= dt; this.toastCool -= dt; if (this.startToasts && this.startToasts.length && this.titleT < 1.2) { for (const t of this.startToasts) this.app.toast(t, true); this.startToasts = []; }
    if (this.hitstop > 0) { this.hitstop -= dt; return; }
    this.lt += dt;
    if (this.crowd) this.crowd.step(dt);
    this.computeSolidExtra();
    const mode = this.app.mode;
    // inputs
    const touch = Input.anyTouch;
    let inputs = [null, null];
    if (mode === 'local') { inputs[0] = Input.pad('p1', false); inputs[1] = Input.pad('p2', false); }
    else if (mode === 'solo') {
      const inp = Input.pad('any', touch);
      if (inp.sw) this.swap();
      inputs[this.ctrl] = inp; inputs[1 - this.ctrl] = this.aiInput(this.players[1 - this.ctrl], this.players[this.ctrl]);
    } else { const mine = Net.isHost ? 0 : 1; inputs[mine] = Input.pad('any', touch); }
    if (this.esc && this.esc.bot) for (const p of this.players) if (this.owns(p.slot)) inputs[p.slot] = this.esc.botInput(p, this.esc.jit ? this.esc.jit(p) : 0); // test pilot (perfect inputs)
    for (const p of this.players) p.lastRx = p.rx;
    for (const p of this.players) if (this.owns(p.slot)) { const ip = inputs[p.slot] || NOINPUT; /* never crash on a missing pad (e.g. a level opened with no mode set) */ this.stepPlayer(p, ip, dt); this.localInteractions(p, ip); }
    // remote player smoothing
    for (const p of this.players) if (!this.owns(p.slot) && p.net) {
      const [px, py] = this.remoteTarget(p);
      const ex = px - p.rx, ey = py - p.ry;
      if (Math.abs(ex) > 96 || Math.abs(ey) > 96) { p.rx = px; p.ry = py; } // teleport (respawn / warp): snap
      else if (Math.abs(ex) > 12 || Math.abs(ey) > 12) { const k = Math.min(1, dt * 14); p.rx += ex * k; p.ry += ey * k; } // big correction: glide, never pop
      else { const k = Math.min(1, dt * 30); p.rx += ex * k; p.ry += ey * k; }
      p.x = p.rx; p.y = p.ry; p.at += dt; if (p.char === 'james') { p.wink = Math.max(0, p.wink - dt); p.gag = Math.max(0, p.gag - dt); p.capCool = Math.max(0, (p.capCool || 0) - dt); }
    }
    if (this.host) this.hostUpdate(dt, inputs); else this.guestUpdate(dt);
    if (this.road) { this.road.tick(dt); if (this.host) this.road.hostStep(dt); }
    this.kit.tick(dt);
    if (this.esc) this.esc.step(dt);
    if (this.boss) this.boss.update(dt, this.host);
    if (this.guns) this.guns.step(dt);
    this.fx.update(dt);
    this.spankStep(dt); // before Luna's tap check takes the touches
    if (!this.comp) this.comp = new Companions(this); this.comp.tapCheck();
    this.ambient(dt);
    this.updateCamera(dt);
    this.netTick(dt);
  }
  swap() {
    const a = this.players[this.ctrl], b = this.players[1 - this.ctrl];
    if (b.state !== 'ok') return;
    this.ctrl = b.slot; this.partnerMode = 'wait'; Audio.sfx('swap'); this.fx.burst('sparkle', b.x, b.y - 16);
  }
  aiInput(p, leader) {
    const inp = { l: false, r: false, u: false, d: false, j: false, jp: false, a: false, ap: false };
    if (p.state === 'bubble' || p.state === 'exit') return inp;
    const goal = this.boss && this.boss.aiGoal ? this.boss.aiGoal(p) : null; // ch8 storm: alone on its own half, the partner fights its own fight
    if (goal != null) { const gx = goal - p.x; if (Math.abs(gx) > 8) { inp.r = gx > 0; inp.l = gx < 0; } if (p.wallHit && p.onGround) { inp.jp = true; inp.j = true; } return inp; }
    const dx = leader.x - p.x, dy = leader.y - p.y, d = Math.hypot(dx, dy);
    if (this.partnerMode === 'wait') { if (d > 320 && leader.onGround) { this.partnerMode = 'follow'; this.teleportNear(p, leader); } return inp; }
    if (leader.state !== 'ok') return inp;
    if (d > 260 || (p.stuck > 2.2 && d > 40)) { if (leader.onGround) this.teleportNear(p, leader); return inp; }
    const near = leader.onGround && !this.esc ? 28 : 8; // keep closer while the leader is mid-jump (or the world is falling apart)
    if (Math.abs(dx) > near) { inp.r = dx > 0; inp.l = dx < 0; if (p.wallHit || (dy < -24 && p.onGround && Math.random() < 0.05)) { inp.jp = true; inp.j = true; } p.stuck = Math.abs(p.x - p.prevX) < 0.2 ? p.stuck + 1 / 60 : 0; }
    else p.stuck = 0;
    // don't walk off ledges into pits
    const ahead = Math.floor((p.x + (inp.r ? 10 : -10)) / T); let groundAhead = false; for (let y = Math.floor(p.y / T); y < this.L.H; y++) if (this.solidTile(ahead, y) || this.tileAt(ahead, y) === 2) { groundAhead = true; break; }
    if ((inp.l || inp.r) && !groundAhead && p.onGround) { inp.jp = true; inp.j = true; const dir = inp.r ? 1 : -1; if (Math.abs(p.vx) < 100) p.vx = dir * 105; /* an AI pal always commits to a gap jump at full run */ }
    // keep holding jump on the way up so gap jumps get full height (a tap-hop drops into 3-tile pits)
    if (!p.onGround && p.vy < 0 && (inp.l || inp.r || p.aiHold > 0)) inp.j = true;
    return inp;
  }
  teleportNear(p, leader) { p.x = leader.x - leader.face * 14; p.y = leader.y; p.vx = p.vy = 0; p.safe = { x: p.x, y: p.y }; p.stuck = 0; this.fx.burst('poof', p.x, p.y - 8); }
  localInteractions(p, inp) {
    if (p.char === 'james' && this.capOK) this.stepCap(p, 1 / 60); else if (p.gag > 0) p.gag = Math.max(0, p.gag - 1 / 60);
    if (p.state === 'bubble') return;
    const L = this.L;
    // enemies
    for (const e of this.enemies) {
      if (!e.alive || (e.lhit > 0)) continue; const ty = ENEMY_TYPES[e.type];
      const ex = this.host ? e.x : e.rx, ey = this.host ? e.y : e.ry; const ew = 12, eh = e.type === 'thug' ? 18 : 12;
      if (p.state !== 'ok') continue;
      if (p.punch > 0.06) { const hx = p.x + p.face * 10; if (Math.abs(hx - ex) < 12 && Math.abs((p.y - 7) - (ey - eh / 2)) < 12) { this.reportHit(e, 'punch'); Audio.sfx('punch'); this.fx.burst('hitspark', ex, ey - 6); continue; } }
      if (Math.abs(p.x - ex) < (PW + ew) / 2 && p.y > ey - eh && p.y - PH < ey) {
        const spiky = ty.spiky || (e.type === 'snapper' && e.state === 1);
        if (p.vy > 30 && p.prevY <= ey - eh + 6 && !spiky) { p.vy = inp.j ? -440 : -300; p.onGround = false; this.reportHit(e, 'stomp'); Audio.sfx('stomp'); this.fx.burst('stars', ex, ey - eh); }
        else this.hurt(p, 1, p.x < ex ? -1 : 1);
      }
    }
    // e.lhit cooldown decrement
    for (const e of this.enemies) if (e.lhit > 0) e.lhit -= 1 / 60;
    for (const pr of this.proj) {
      if (pr.life <= 0 || (pr.kind && pr.kind.startsWith('rposter'))) continue;
      // punch a buzzword poster right back at the boss who threw it
      if (pr.kind && pr.kind.startsWith('poster') && p.punch > 0.03 && this.boss && Math.abs(pr.x - (p.x + p.face * 9)) < 15 && Math.abs(pr.y - (p.y - 8)) < 15) { pr.life = 0; this.boss.report('reflect', Math.round(pr.x) + ',' + Math.round(pr.y) + ',' + (p.char || 'x')[0]); this.fx.burst('hitspark', pr.x, pr.y); if (this.app.progress && this.app.progress.stats) this.app.progress.stats.reflects = (this.app.progress.stats.reflects || 0) + 1; continue; }
      // David's interns and paper planes: a punch swats them (James's job, but anyone can)
      if ((pr.kind === 'suit' || pr.kind === 'clip') && this.boss && this.boss.id === 'david' && p.punch > 0.03 && Math.abs(pr.x - (p.x + p.face * 9)) < 16 && Math.abs(pr.y - (p.y - 8)) < 16) { pr.life = 0; this.boss.report('intern', Math.round(pr.x) + ',' + Math.round(pr.y)); this.fx.burst('hitspark', pr.x, pr.y); continue; }
      const px = pr.x, py = pr.y; if (Math.abs(p.x - px) < 7 && p.y - PH < py + 3 && p.y > py - 3) { this.hurt(p, 1, p.x < px ? -1 : 1); pr.life = 0; }
    }
    // pickups
    for (const g of L.gems) if (!this.collected.has(g.id) && Math.abs(g.x - p.x) < 10 && Math.abs(g.y - (p.y - 7)) < 12) { this.collected.add(g.id); Audio.sfx('gem'); this.fx.burst('gemburst', g.x, g.y); this.request({ t: 'ev', e: 'gem', id: g.id }); }
    for (const h of L.hearts) if (!this.collected.has('h' + h.id) && Math.abs(h.x - p.x) < 10 && Math.abs(h.y - (p.y - 7)) < 12) { this.collected.add('h' + h.id); p.hp = Math.min(p.max, p.hp + 1); Audio.sfx('heart'); this.fx.burst('hearts', h.x, h.y); this.request({ t: 'ev', e: 'heart', id: h.id }); }
    for (const k of L.keeps) { const kk = 'K' + k.id; if (!this.collected.has(kk) && Math.abs(k.x - p.x) < 12 && Math.abs(k.y - (p.y - 7)) < 14) { this.collected.add(kk); Audio.sfx('secret'); this.fx.burst('sparkle', k.x, k.y); this.keepPop = { id: k.id, t: 0 }; this.request({ t: 'ev', e: 'keep', id: k.id }); } }
    for (const a of L.artifacts) if (!this.collected.has('a') && Math.abs(a.x - p.x) < 12 && Math.abs(a.y - (p.y - 7)) < 14) { this.collected.add('a'); Audio.sfx('artifact'); this.fx.burst('confetti', a.x, a.y); this.request({ t: 'ev', e: 'art', id: a.id }); }
    for (const c of L.checkpoints) if (this.cp !== c.id && Math.abs(c.x - p.x) < 12 && Math.abs(c.y - p.y) < 20) { if (this.host) this.onEvent({ e: 'cp', id: c.id }); else { this.cp = c.id; Net.send({ t: 'ev', e: 'cp', id: c.id }); Audio.sfx('checkpoint'); } }
    L.pvs.forEach((pv) => { if (!this.pvVisited.has(pv.id) && Math.abs(pv.x - p.x) < 24 && Math.abs(pv.y - p.y) < 20) { if (this.host) this.visitPV(pv.id); else { this.pvVisited.add(pv.id); Net.send({ t: 'ev', e: 'pv', id: pv.id }); } } });
    // crumble trigger
    if (p.onGround) { const tx = Math.floor(p.x / T), ty = Math.floor((p.y + 1) / T); this.crumbles.forEach((c, i) => { if (!c.frag && c.y === ty && Math.abs(c.x - tx) <= 0 && c.s === 0) { if (this.host) { c.s = 1; c.t = 0.45; } else Net.send({ t: 'ev', e: 'crumble', i }); } }); }
    if (this.kit.any) this.kit.local(p, inp);
    // secret door: up
    if (inp.u && !p.climb) for (const s of L.secrets) if (Math.abs(s.x - p.x) < 12 && Math.abs(s.y - p.y) < 14) this.request({ t: 'ev', e: 'secret', room: s.room, x: s.x, y: s.y });
    // exit
    for (const e of L.exits) if (Math.abs(e.x - p.x) < 10 && Math.abs(e.y - p.y) < 8 && p.state === 'ok' && (inp.u || Math.abs(p.vx) < 200) && !(this.esc && (this.esc.state !== 'safe' || this.esc.safeT < 6))) { p.state = 'exit'; Audio.sfx('exit'); this.fx.burst('sparkle', e.x, e.y - 16); }
    // signs
    this.signNear = null; for (const s of L.signs) if (Math.abs(s.x - p.x) < 20 && Math.abs(s.y - p.y) < 20 && s.text) this.signNear = s;
    // boss
    if (this.boss) this.boss.playerContact(p, inp);
  }
  hostUpdate(dt, inputs) {
    const L = this.L;
    // revive: an ok player touching a bubble friend
    const [a, b] = this.players;
    for (const [p, q] of [[a, b], [b, a]]) { p.reviveCool = Math.max(0, (p.reviveCool || 0) - dt); if (p.state === 'bubble' && q.state === 'ok' && !(p.reviveCool > 0) && Math.hypot(p.rx - q.rx, (p.ry) - (q.ry - 8)) < 20) this.revive(p); }
    // split storm: nobody can reach you across the wall, so you get yourself back up (a short count, alone)
    if (this.boss && this.boss.split) for (const p of this.players) { if (p.state === 'bubble') { p.selfT = (p.selfT || 0) + dt; if (p.selfT > 3.2) { p.selfT = 0; this.revive(p); } } else p.selfT = 0; }
    const activeSlots = this.app.mode === 'online' && !Net.peer ? [0] : [0, 1];
    if (activeSlots.every(i => this.players[i].state === 'bubble') && !this.done) { this.bothDownT = (this.bothDownT || 0) + dt; if (this.bothDownT > 1.2) { this.bothDownT = 0; this.respawnAll(); } } else this.bothDownT = 0;
    // plates
    const standers = this.players.filter(p => p.state === 'ok' && (this.owns(p.slot) ? p.onGround : true));
    L.plates.forEach((pl, i) => {
      let on = standers.some(p => p.rx > pl.x - 3 && p.rx < pl.x + 19 && Math.abs(p.ry - (pl.y + 4)) < 5) || this.crates.some(c => c.x + 8 > pl.x && c.x + 8 < pl.x + 16 && Math.abs(c.y + 16 - (pl.y + 4)) < 3);
      if (on) { if (this.plateOn[i] <= 0) Audio.sfx('plate'); this.plateOn[i] = this.app.mode === 'solo' ? 1.2 : 0.6; } else this.plateOn[i] -= dt;
    });
    // buttons
    L.buttons.forEach(bt => { if (this.latched.has(bt.g)) return; if (standers.some(p => Math.abs(p.rx - (bt.x + 8)) < 10 && Math.abs(p.ry - (bt.y + 6)) < 8) || this.players.some(p => p.cap === 1 && Math.abs(p.cx - (bt.x + 8)) < 10 && Math.abs(p.cy - (bt.y + 4)) < 12)) { this.latched.add(bt.g); if (this.app.mode === 'solo' || !Net.peer) { this.latched.add('q' + bt.ci); this.latched.add('r' + bt.ci); } Audio.sfx('button'); this.fx.burst('stars', bt.x + 8, bt.y); } });
    // doors
    const open = {}; L.plates.forEach((pl, i) => { if (this.plateOn[i] > 0) open[pl.g] = true; }); for (const g of this.latched) open[g] = true;
    L.doors.forEach((d, i) => {
      const want = open[d.g] ? 1 : 0;
      if (!want) { const occupied = this.players.some(p => p.rx + PW / 2 > d.x * T && p.rx - PW / 2 < d.x * T + T && p.ry > d.y * T && p.ry - PH < d.y * T + T); if (occupied) return; }
      const prev = this.doorAmt[i]; this.doorAmt[i] = clamp(prev + (want ? 4 : -4) * dt, 0, 1);
      if ((prev < 0.5) !== (this.doorAmt[i] < 0.5) && i % 2 === 0) Audio.sfx('door');
    });
    // crumbles
    this.crumbles.forEach(c => { if (c.s === 1) { c.t -= dt; if (c.t <= 0) { c.s = 2; c.t = 2.6; Audio.sfx('crumble'); this.fx.burst('crumble', c.x * T, c.y * T, { col: this.ts.base }); } } else if (c.s === 2) { c.t -= dt; if (c.t <= 0 && !this.players.some(p => Math.abs(p.rx - (c.x * T + 8)) < 14 && Math.abs(p.ry - c.y * T) < 20)) c.s = 0; } });
    // crates
    for (const c of this.crates) {
      let pushL = 0, pushR = 0;
      for (const p of this.players) {
        if (p.state !== 'ok') continue; const dir = this.owns(p.slot) ? p.inDir : (p.net ? p.net.dir : 0);
        if (Math.abs(p.ry - (c.y + 16)) < 4 || (p.ry > c.y + 2 && p.ry - PH < c.y + 16)) {
          if (dir > 0 && Math.abs((p.rx + PW / 2) - c.x) < 3) pushR++;
          if (dir < 0 && Math.abs((p.rx - PW / 2) - (c.x + 16)) < 3) pushL++;
        }
      }
      const need = c.heavy && this.app.mode !== 'solo' && (this.app.mode !== 'online' || Net.peer) ? 2 : 1;
      let mv = 0; if (pushR >= need) mv = 1; else if (pushL >= need) mv = -1;
      c.pushers = Math.max(pushL, pushR); c.need = need;
      if (mv) {
        const nx = c.x + mv * 42 * dt; const tx = Math.floor((mv > 0 ? nx + 15.9 : nx) / T); const ty0 = Math.floor(c.y / T), ty1 = Math.floor((c.y + 15.9) / T);
        let blocked = false; for (let ty = ty0; ty <= ty1; ty++) if (this.solidTile(tx, ty)) blocked = true;
        for (const o of this.crates) if (o !== c && Math.abs(o.y - c.y) < 16 && Math.abs(o.x - nx) < 16) blocked = true;
        if (!blocked) { c.x = nx; if (Math.random() < 0.1) Audio.sfx('crate'); }
      }
      // gravity
      c.vy = Math.min(300, c.vy + G * dt); let ny = c.y + c.vy * dt; const ty = Math.floor((ny + 16) / T);
      let land = false; for (let tx = Math.floor((c.x + 1) / T); tx <= Math.floor((c.x + 15) / T); tx++) { const v = this.tileAt(tx, ty); if (this.solidTile(tx, ty) || v === 2) land = true; }
      if (land) { ny = ty * T - 16; c.vy = 0; } c.y = ny; c.rx = c.x; c.ry = c.y;
      if (c.y > L.H * T + 40) { const orig = L.crates.find(o => o.id === c.id); c.x = orig.x; c.y = orig.y; c.vy = 0; }
    }
    if (this.kit.any) this.kit.hostStep(dt);
    // enemies
    for (const e of this.enemies) if (e.alive) this.enemyAI(e, dt);
    if (!this.comp) this.comp = new Companions(this); this.comp.step(dt);
    // projectiles
    for (const pr of this.proj) { pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.vy += (pr.g || 0) * dt; pr.life -= dt; if (this.solidTile(Math.floor(pr.x / T), Math.floor(pr.y / T))) { pr.life = 0; if (pr.kind === 'egg') { this.fx.burst('eggsplat', pr.x, pr.y); Audio.sfx('splat'); } } }
    this.proj = this.proj.filter(p => p.life > 0);
    // exit
    const need = this.app.mode === 'solo' ? [this.ctrl] : activeSlots;
    if (!this.done && need.every(i => this.players[i].state === 'exit')) { this.done = true; this.endTimer = 1.0; Audio.sfx('clear'); this.fx.burst('confetti', this.players[need[0]].x, this.players[need[0]].y - 20); }
    if (this.done && this.endTimer > 0) { this.endTimer -= dt; if (this.endTimer <= 0) this.app.levelComplete(this.summary()); }
    // waiting partner shows "waiting" when one is at exit
  }
  summary() { return { id: this.id, kind: this.kind, time: this.time, gems: this.stats.gems, gemsTotal: this.L.gems.length, gotGems: this.L.gems.filter(g => this.collected.has(g.id)).length, artifact: this.L.artifacts[0] && this.collected.has('a') ? this.L.artifacts[0].id : null, keeps: this.L.keeps.filter(k => this.collected.has('K' + k.id)).map(k => k.id), keepsTotal: this.L.keeps.length, revives: this.stats.revives, capKnocks: this.stats.capKnocks, capSaves: this.stats.capSaves }; }
  enemyAI(e, dt) {
    if (e.stun > 0) { e.stun -= dt; e.vx = 0; return; } // Levi's bark
    const ty = ENEMY_TYPES[e.type]; e.t += dt; e.inv = Math.max(0, e.inv - dt);
    const tgt = this.nearestPlayer(e.x, e.y);
    const walkPhys = () => {
      e.vy = Math.min(400, e.vy + G * dt); e.x += e.vx * dt; e.y += e.vy * dt;
      const ty0 = Math.floor((e.y) / T);
      if (this.solidTile(Math.floor(e.x / T), ty0) || this.tileAt(Math.floor(e.x / T), ty0) === 2) { if (e.vy >= 0) { e.y = ty0 * T; e.vy = 0; e.og = true; } } else e.og = false;
      const ahead = Math.floor((e.x + Math.sign(e.vx) * 8) / T);
      if (this.solidTile(ahead, Math.floor((e.y - 6) / T))) { e.vx = -e.vx; e.face = Math.sign(e.vx) || e.face; }
      else if (e.og && !this.solidTile(ahead, Math.floor((e.y + 4) / T)) && this.tileAt(ahead, Math.floor((e.y + 4) / T)) !== 2 && e.beh !== 'charge') { e.vx = -e.vx; e.face = Math.sign(e.vx) || e.face; }
      if (e.y > this.L.H * T + 30) e.alive = false;
    };
    switch (ty.beh) {
      case 'walk': if (!e.vx) e.vx = -ty.speed; if (Math.abs(e.vx) < ty.speed) e.vx = Math.sign(e.vx || -1) * ty.speed; walkPhys(); e.face = Math.sign(e.vx); break;
      case 'thug': {
        const near = tgt && Math.abs(tgt.rx - e.x) < 90 && Math.abs(tgt.ry - e.y) < 30;
        const sp = near ? ty.speed * 1.5 : ty.speed; if (near) e.vx = Math.sign(tgt.rx - e.x) * sp; else if (Math.abs(e.vx) < 1) e.vx = -sp;
        e.state = near && Math.abs(tgt.rx - e.x) < 18 ? 2 : 1; walkPhys(); e.face = Math.sign(e.vx) || e.face; break;
      }
      case 'charge': {
        if (e.state === 0) { if (!e.vx) e.vx = -ty.speed * 0.4; e.vx = Math.sign(e.vx) * ty.speed * 0.4; if (tgt && Math.abs(tgt.ry - e.y) < 20 && Math.abs(tgt.rx - e.x) < 110) { e.state = 1; e.t = 0; e.vx = Math.sign(tgt.rx - e.x) * ty.speed * 1.6; Audio.sfx('cry_rover'); } }
        else if (e.t > 1.4) e.state = 0;
        walkPhys(); e.face = Math.sign(e.vx) || e.face; break;
      }
      case 'fly': e.x = e.hx + Math.sin(e.t * 0.9) * 40; e.y = e.hy - 6 + Math.sin(e.t * 2.3) * 8; e.face = Math.cos(e.t * 0.9) > 0 ? 1 : -1; break;
      case 'hop': walkPhys(); if (e.og) { e.vx *= 0.8; if (e.t > 1.6) { e.t = 0; e.vy = -360; e.vx = (tgt ? Math.sign(tgt.rx - e.x) : -1) * ty.speed; e.face = Math.sign(e.vx); } } e.state = e.og ? 0 : 1; break;
      case 'drift': if (tgt && Math.hypot(tgt.rx - e.x, tgt.ry - e.y) < 140) { const dx = tgt.rx - e.x, dy = tgt.ry - 8 - e.y, d = Math.hypot(dx, dy) || 1; e.x += dx / d * ty.speed * dt; e.y += dy / d * ty.speed * dt; e.face = dx > 0 ? 1 : -1; } else { e.y = e.y + Math.sin(e.t * 2) * 0.3; } break;
      case 'shoot': e.x = e.hx + Math.sin(e.t * 0.6) * 30; e.y = e.hy - 20 + Math.sin(e.t * 1.7) * 6; if (tgt) e.face = tgt.rx > e.x ? 1 : -1;
        if (tgt && e.t % 2.6 < dt && Math.hypot(tgt.rx - e.x, tgt.ry - e.y) < 160) { const dx = tgt.rx - e.x, dy = tgt.ry - 8 - e.y, d = Math.hypot(dx, dy); this.proj.push({ x: e.x, y: e.y, vx: dx / d * 90, vy: dy / d * 90, life: 3, kind: 'pellet' }); Audio.sfx('shoot'); } break;
      case 'swoop':
        if (e.state === 0) { e.x = e.hx + Math.sin(e.t) * 20; e.y = e.hy - 30 + Math.sin(e.t * 2) * 5; if (tgt && Math.abs(tgt.rx - e.x) < 70 && tgt.ry > e.y && e.t > 2) { e.state = 1; e.t = 0; const dx = tgt.rx - e.x, dy = tgt.ry - 6 - e.y, d = Math.hypot(dx, dy); e.vx = dx / d * ty.speed * 2; e.vy = dy / d * ty.speed * 2; e.face = Math.sign(dx); Audio.sfx('cry_' + e.type); } }
        else if (e.state === 1) { e.x += e.vx * dt; e.y += e.vy * dt; if (e.t > 0.9 || this.solidTile(Math.floor(e.x / T), Math.floor(e.y / T))) { e.state = 2; e.t = 0; } }
        else { const dx = e.hx - e.x, dy = e.hy - 30 - e.y, d = Math.hypot(dx, dy); if (d < 4) { e.state = 0; e.t = 0; } else { e.x += dx / d * 40 * dt; e.y += dy / d * 40 * dt; } }
        break;
      case 'snap': e.state = (e.t % 2.4) > 1.4 ? 1 : 0; break;
    }
    e.rx = e.x; e.ry = e.y;
  }
  nearestPlayer(x, y) { let best = null, bd = 1e9; for (const p of this.players) { if (p.state !== 'ok') continue; const d = Math.abs(p.rx - x) + Math.abs(p.ry - y); if (d < bd) { bd = d; best = p; } } return best; }
  guestUpdate(dt) {
    for (const e of this.enemies) { const k = Math.min(1, dt * 14); if (Math.abs(e.x - e.rx) > 48) { e.rx = e.x; e.ry = e.y; } else { e.rx += (e.x - e.rx) * k; e.ry += (e.y - e.ry) * k; } }
    for (const c of this.crates) { const k = Math.min(1, dt * 16); c.rx += (c.x - c.rx) * k; c.ry += (c.y - c.ry) * k; }
    for (const pr of this.proj) { pr.x += pr.vx * dt; pr.y += pr.vy * dt; }
    for (let i = 0; i < this.doorAmt.length; i++) { const tgt = this.doorTarget ? this.doorTarget[i] : 0; this.doorAmt[i] += clamp(tgt - this.doorAmt[i], -4 * dt, 4 * dt); }
  }
  // ---------- networking ----------
  netTick(dt) {
    if (this.app.mode !== 'online' || !Net.peer) return;
    this.netAcc += dt;
    if (Net.isHost) {
      if (this.netAcc < 0.04) return; this.netAcc = Math.min(0.04, this.netAcc - 0.04);
      const p = this.players[0];
      const s = { t: 's', ts: Math.round(Net.now()), lt: +this.lt.toFixed(3), p: this.packP(p) };
      if (this.enemies.length) s.en = this.enemies.filter(e => e.alive).map(e => [e.id, Math.round(e.x), Math.round(e.y), e.face, e.state]);
      if (this.proj.length || this.sentProj) { s.pr = this.proj.map(q => [Math.round(q.x), Math.round(q.y), Math.round(q.vx), Math.round(q.vy), q.kind]); this.sentProj = this.proj.length > 0; }
      // slow-changing world state: only when it changed, plus a full keyframe every second (repairs anything a reconnect missed)
      const key = (this.keyT = (this.keyT || 0) + 0.04) >= 1; if (key) this.keyT = 0; const prev = this.sentW || (this.sentW = {});
      const W = { g: this.players[1].state, ghp: this.players[1].hp, cr: this.crates.map(c => [Math.round(c.x), Math.round(c.y)]), da: this.doorAmt.map(a => a > 0.5 ? 1 : 0).join(''), lat: [...this.latched], cb: this.crumbles.map(c => c.s).join(''), pl: this.plateOn.map(v => v > 0 ? 1 : 0).join(''), cp: this.cp, pvv: [...this.pvVisited], done: this.done ? 1 : 0 };
      for (const k in W) { const j = JSON.stringify(W[k]); if (key || prev[k] !== j) { s[k] = W[k]; prev[k] = j; } }
      if (key) this.sentGc = -1;
      if (this.gcVer !== this.sentGc) { s.gc = [...this.collected]; this.sentGc = this.gcVer; }
      if (this.boss) s.b = this.boss.pack();
      if (this.kit.live) s.kt = this.kit.pack();
      if (this.comp && this.comp.on) s.cm = this.comp.pack();
      Net.send(s);
    } else {
      if (this.netAcc < 0.033) return; this.netAcc = Math.min(0.033, this.netAcc - 0.033);
      const p = this.players[1];
      Net.send({ t: 'g', ts: Math.round(Net.now()), p: this.packP(p) });
      if (this.pendReq && this.pendReq.size) { const nw = performance.now(); for (const [id, r] of this.pendReq) if (nw - r.at > 1200) { r.at = nw; Net.send(r.m, true); } } // unconfirmed pickups: resend (host ignores duplicates)
    }
  }
  packP(p) { return [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, Math.round(p.vx), Math.round(p.vy), p.face, p.anim, p.hp, p.state, p.onGround ? 1 : 0, p.inDir || 0, p.inv > 0 ? 1 : 0, p.cap || 0, Math.round(p.cx || 0), Math.round(p.cy || 0), p.skin || 0, p.cvy ? 1 : 0, p.onGround && p.standOn && p.standOn.partner ? 1 : 0]; }
  // Partner rendering: a ~100 ms interpolation buffer on the shared server clock, light extrapolation (<=120 ms) when packets are late.
  remoteTarget(p) {
    const B = p.nbuf; if (!B || !B.length) { const n = p.net; return [n.x, n.y]; }
    // render ~"one typical packet delay + 100 ms" behind the shared clock: the buffer adapts to this connection's own lateness
    const D = p.nlate || []; let base = 0; if (D.length > 4) { const sd = [...D].sort((a, b) => a - b); base = sd[Math.floor(sd.length * 0.9)]; }
    p.ndelay = p.ndelay === undefined ? base + 100 : p.ndelay + (Math.min(600, base + 100) - p.ndelay) * 0.02; const rt = Net.now() - p.ndelay;
    if (rt <= B[0].ts) return [B[0].x, B[0].y];
    for (let i = B.length - 1; i > 0; i--) { const a = B[i - 1], b = B[i]; if (rt >= a.ts && rt <= b.ts) { const k = (rt - a.ts) / Math.max(1, b.ts - a.ts); if (Math.abs(b.x - a.x) > 96 || Math.abs(b.y - a.y) > 96) return [b.x, b.y]; return [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k]; } }
    const L = B[B.length - 1], dt = Math.min(0.15, (rt - L.ts) / 1000); // late: extrapolate a little, then hold
    return [L.x + L.vx * dt, L.og ? L.y : L.y + Math.min(L.vy, 400) * dt];
  }
  unpackP(p, a, ts) { if (p.net && p.net.og && !a[8] && a[3] < -150 && p.onPartner && this.lt - (this.tossLt ?? -9) > 0.5) this.cue('headbounce', 0.75); // (not when that launch was our own toss) // co-op: the partner's plain jump is silent; their jump off your head isn't
    p.net = { x: a[0], y: a[1], vx: a[2], vy: a[3], og: a[8], dir: a[9] };
    { const B = p.nbuf || (p.nbuf = []); const t = ts || Net.now(); const late = Net.now() - t; const D = p.nlate || (p.nlate = []); D.push(Math.max(0, late)); if (D.length > 60) D.shift(); if (B.length && t < B[B.length - 1].ts) B.length = 0; B.push({ ts: t, x: a[0], y: a[1], vx: a[2], vy: a[3], og: a[8] }); while (B.length > 24 || (B.length > 2 && B[1].ts < Net.now() - 1000)) B.shift(); }
    if (a.length > 16) { p.onPartner = a[16]; if (a[16]) p.onPartnerAt = Net.now(); } p.face = a[4]; if (p.anim !== a[5]) p.at = 0; p.anim = a[5]; p.hp = a[6]; p.state = a[7]; p.onGround = !!a[8]; p.flash = a[10]; p.vx = a[2]; p.vy = a[3]; p.inDir = a[9]; if (a.length > 11) { p.cap = a[11]; p.cx = a[12]; p.cy = a[13]; p.skin = a[14]; p.cvy = p.cap === 2 && a[15] ? 1 : 0; p.cvx = p.cvx || 1; } }
  onNet(m) {
    if (m.t === 'g' && Net.isHost) { this.unpackP(this.players[1], m.p, m.ts); }
    else if (m.t === 's' && !Net.isHost) {
      if (m.cm) { if (!this.comp) this.comp = new Companions(this); this.comp.unpack(m.cm); }
      this.unpackP(this.players[0], m.p, m.ts);
      { const want = m.lt + (m.ts && Net.synced ? Math.max(0, Net.now() - m.ts) / 1000 : Net.ping / 2000); if (Math.abs(this.lt - want) > 0.25) this.lt = want; else this.lt += (want - this.lt) * 0.1; }
      if (m.en) { const alive = new Set(m.en.map(x => x[0]));
      for (const e of this.enemies) { if (!alive.has(e.id)) { if (e.alive) { e.alive = false; this.fx.burst('poof', e.rx, e.ry - 6); } } }
      for (const [id, x, y, f, st] of m.en) { const e = this.enemies.find(q => q.id === id); if (e) { e.x = x; e.y = y; e.face = f; e.state = st; e.alive = true; } } }
      if (m.cr) m.cr.forEach((c, i) => { if (this.crates[i]) { this.crates[i].x = c[0]; this.crates[i].y = c[1]; } });
      if (m.da !== undefined) this.doorTarget = [...m.da].map(Number);
      if (m.lat) this.latched = new Set(m.lat); if (m.cb !== undefined) [...m.cb].forEach((s, i) => { if (this.crumbles[i]) { if (this.crumbles[i].s < 2 && +s === 2) this.fx.burst('crumble', this.crumbles[i].x * T, this.crumbles[i].y * T, { col: this.ts.base }); this.crumbles[i].s = +s; } });
      if (m.pr) this.proj = m.pr.map(q => ({ x: q[0], y: q[1], vx: q[2], vy: q[3], kind: q[4], life: 1 }));
      if (m.pl !== undefined) this.plateOn = [...m.pl].map(Number); if (m.cp !== undefined && this.cp !== m.cp) this.cp = m.cp; if (m.pvv) this.pvVisited = new Set(m.pvv);
      if (m.gc) { for (const id of m.gc) if (typeof id === 'string' && id[0] === 'K' && !this.collected.has(id) && !(this.keepSeen = this.keepSeen || new Set()).has(id)) { this.keepSeen.add(id); this.keepPop = { id: id.slice(1), t: 0 }; }
        // optimistic pickups: host-confirmed set + my own still-unconfirmed ones (never flicker back, never lost)
        const gc = new Set(m.gc); if (this.pendReq) for (const [id] of this.pendReq) { if (gc.has(id)) this.pendReq.delete(id); else gc.add(id); } this.collected = gc; }
      if (m.b && this.boss) this.boss.unpack(m.b);
      if (m.kt) this.kit.unpack(m.kt);
      const me = this.players[1];
      if (m.g === 'ok' && me.state === 'bubble') { }
    } else if (m.t === 'ev') {
      if (m.e === 'toss') { this.recvToss(m); return; }
      if (m.e === 'bump') { this.recvBump(m); return; }
      if (m.e === 'escfail') { if (Net.isHost && this.esc) { this.esc.failMsg = String(m.why || '').slice(0, 40); this.esc.restart(); } return; }
      if (m.e === 'escrestart') { if (this.esc && !Net.isHost) this.esc.remoteRestart(m); return; }
      if (Net.isHost) this.onEvent(m);
      else this.onHostEvent(m);
    }
  }
  onHostEvent(m) {
    const me = this.players[1];
    if (m.e === 'gun') { if (this.guns) this.guns.remote(m); return; }
    if (m.e === 'hammock') { if (this.road) this.road.start(); return; }
    if (m.e === 'gift') { const P = this.app.progress, st = P.stats = P.stats || {}; if (!st.dottieGem) { st.dottieGem = 1; P.gems = (P.gems || 0) + 1; } this.fx.burst('gemburst', +m.x || 0, (+m.y || 0) - 20); Audio.sfx('gem'); return; }
    if (m.e && m.e.startsWith('cap')) { this.onCapEvent(m); return; }
    if (m.e === 'revive') { if (me.state === 'bubble') { me.state = 'ok'; me.hp = 2; me.inv = 1.5; me.vy = -200; this.fx.burst('reviveburst', me.x, me.y - 8); Audio.sfx('revive'); } }
    else if (m.e === 'respawn') { me.state = 'ok'; me.hp = me.max; me.x = m.x; me.y = m.y; me.vx = me.vy = 0; me.safe = { x: m.x, y: m.y }; me.inv = 1.5; }
    else if (m.e === 'heal') { if (me.state === 'bubble') { me.state = 'ok'; } me.hp = me.max; Audio.sfx('heart'); }
    else if (m.e === 'bhurt') { this.hurt(me, 1, m.kx || 0); }
  }
  // ---------- camera ----------
  snapCam() { this.updateCamera(1, true); }
  updateCamera(dt, snap) {
    const VW = this.app.VW, VH = this.app.VH, L = this.L; let tx, ty;
    const mode = this.app.mode;
    let focus;
    if (mode === 'online') focus = [this.players[Net.isHost ? 0 : 1]];
    else if (mode === 'solo') focus = [this.players[this.ctrl]];
    else focus = this.players.filter(p => p.state !== 'exit');
    if (!focus.length) focus = this.players;
    tx = focus.reduce((s, p) => s + p.rx, 0) / focus.length + (focus.length === 1 ? focus[0].face * 24 : 0);
    ty = focus.reduce((s, p) => s + p.ry, 0) / focus.length - 30;
    let cx = tx - VW / 2, cy = ty - VH / 2;
    if (this.esc) cx = this.esc.camX(tx, VW);
    if (this.kit.chase) cx = Math.max(cx, this.kit.camMin());
    cx = clamp(cx, 0, L.W * T - VW); cy = clamp(cy, Math.min(0, L.H * T - VH), L.H * T - VH); if (this.boss) cy = L.H * T - VH;
    if (snap) { this.cam.x = cx; this.cam.y = cy; return; }
    this.cam.x += (cx - this.cam.x) * Math.min(1, dt * 6); this.cam.y += (cy - this.cam.y) * Math.min(1, dt * 4);
    if (mode === 'local') for (const p of this.players) if (p.state === 'ok') { p.x = clamp(p.x, this.cam.x + 6, this.cam.x + VW - 6); }
  }
  ambient(dt) {
    if (Perf.level >= 2 || (Perf.level === 1 && ((this._amb = (this._amb | 0) + 1) & 1))) return; // quality governor: thin out / drop ambient weather particles
    const B = this.bg.def, cx = this.cam.x, cy = this.cam.y, VW = this.app.VW, VH = this.app.VH;
    if (B.fireflies && Math.random() < 0.15) this.fx.add(cx + Math.random() * VW, cy + Math.random() * VH, (Math.random() - 0.5) * 6, -4, 2.5, '#e8ff8a', 1, 0, 1);
    if (B.rain) for (let i = 0; i < 3; i++) this.fx.add(cx + Math.random() * (VW + 60), cy - 4 - Math.random() * 40, -60, 280, 1.0, '#9fb4d8', 1, 0, 7);
    if (B.haze && Math.random() < 0.05) this.fx.add(cx + Math.random() * VW, cy + VH, 0, -10, 6, '#ffffff', 2, 0, 3);
    if ((B.mist || (this.cfg && this.cfg.falls)) && Math.random() < 0.35) this.fx.add(cx + Math.random() * VW, cy + VH * 0.35 + Math.random() * VH * 0.5, (Math.random() - 0.5) * 20, -8 - Math.random() * 12, 1.6, '#e8f4ff', 2, 0, 2);
    if ((B.mist || (this.cfg && this.cfg.falls)) && Math.random() < 0.003) Audio.sfx('roar', 0.55);
    if ((this.cfg.ts === 'meadow' || this.cfg.ts === 'ruin' || this.cfg.ts === 'valley') && Math.random() < 0.04) this.fx.add(cx + VW + 4, cy + Math.random() * VH * 0.7, -25 - Math.random() * 15, 6, 8, Math.random() < 0.5 ? '#ffb0c8' : '#a8e070', 1);
    if (B.lightning && Math.random() < 0.002) { this.flash = 0.25; Audio.sfx('thunder'); }
    for (const pv of this.L.pvs) if (Math.random() < 0.03) this.fx.burst('pvsteam', pv.x - 30, pv.y - 80);
    for (const p of this.players) if (p.state === 'ok' && (this.cfg.bg === 'rooftop' && this.kind !== 'boss' && this.cfg.ts === 'night' && this.id === '2-1') && Math.random() < 0.01) this.fx.burst('smoke', p.rx, p.ry - 16);
  }
  // ---------- drawing ----------
  draw(g) {
    const sk = this.boss && this.boss.splitView ? this.boss.splitView() : null; // ch8 storm: a true split screen until the wall falls
    if (sk && !this._inSplit) return this.drawSplit(g, sk);
    return this.drawOne(g);
  }
  splitCamX(side) { const VW = this.app.VW, W = this.L.W * T, half = VW / 2, p = this.players.find(q => this.boss.sideOf(q) === side) || this.players[side]; const lo = side ? W / 2 : 0, hi = side ? W : W / 2; return clamp(p.rx, lo + half / 2, hi - half / 2) - (side * half + half / 2); }
  aimCam() { const sk = this.boss && this.boss.splitView ? this.boss.splitView() : null; if (!sk || sk.k > 0.5) return this.cam; const me = this.players[this.app.mode === 'online' ? (Net.isHost ? 0 : 1) : this.ctrl]; return { x: this.splitCamX(this.boss.sideOf(me)), y: this.cam.y }; }
  drawSplit(g, sk) {
    const VW = this.app.VW, VH = this.app.VH, W = this.L.W * T, half = VW / 2, save = { x: this.cam.x, y: this.cam.y }, fl = this.flash;
    const mix = sk.k; // 0 = fully split, 1 = one screen
    if (mix > 0) { this._inSplit = true; this.drawOne(g); this._inSplit = false; this.flash = fl; }
    if (mix < 1) {
      g.save(); g.globalAlpha = 1 - mix;
      for (const side of [0, 1]) {
        const p = this.players.find(q => this.boss.sideOf(q) === side) || this.players[side]; const lo = side ? W / 2 : 0, hi = side ? W : W / 2;
        this.cam.x = this.splitCamX(side);
        g.save(); g.beginPath(); g.rect(Math.round(side * half), 0, Math.ceil(half), VH); g.clip(); this._inSplit = true; this._dup = side === 1; this.drawOne(g); this._inSplit = false; this._dup = false; g.restore();
        this.flash = fl;
        // the other's half is a little darker: you only really see your own road
        const mine = this.app.mode === 'online' ? (Net.isHost ? 0 : 1) : this.ctrl; if (this.boss.sideOf(this.players[mine]) !== side) { g.fillStyle = '#140c1c'; g.globalAlpha = (1 - mix) * 0.18; g.fillRect(Math.round(side * half), 0, Math.ceil(half), VH); g.globalAlpha = 1 - mix; }
        drawText(g, (p.char === 'james' ? 'JAMES' : 'SARAH'), Math.round(half + (side ? 6 : -6)), Math.round(VH * 0.44), p.char === 'james' ? '#5cc9b8' : '#ffd76a', { align: side ? 'left' : 'right', outline: '#1a1220' }); // names hug the seam, clear of the hearts / gun HUD / dialogue
      }
      this.cam.x = save.x; this.cam.y = save.y;
      // the seam: a jagged bolt of storm between the halves, cracking as the wall weakens
      const t = this.t, x0 = Math.round(half); g.fillStyle = '#1a1220'; g.fillRect(x0 - 2, 0, 4, VH);
      for (let y = 0; y < VH; y += 6) { const j = Math.round(Math.sin(y * 0.31 + t * 9) * 1.5 + (sk.crack ? Math.sin(y * 1.7 + t * 40) * sk.crack * 3 : 0)); g.fillStyle = (Math.floor(t * 12 + y) % 5) ? '#7ae0ff' : '#ffffe0'; g.fillRect(x0 - 1 + j, y, 2, 6); }
      g.restore();
    }
    this.flash = Math.max(0, fl - 1 / 60);
  }
  drawOne(g) {
    const VW = this.app.VW, VH = this.app.VH; const bz = this.cfg && this.cfg.buzz ? this.cfg.buzz : 0;
    const cx = Math.round(this.cam.x + (this.app.shakeX || 0) + (bz ? Math.sin(this.t * 1.3) * 3 * bz : 0)), cy = Math.round(this.cam.y + (this.app.shakeY || 0) + (bz ? Math.sin(this.t * 0.9) * 2 * bz : 0));
    drawBackground(g, this.bg, cx, cy, VW, VH, this.t);
    if (this.esc) this.esc.drawBack(g, cx, cy, VW, VH);
    // per-chapter color grade on the background only (keeps each chapter's sky family distinct; sprites/tiles untouched)
    { const G = Perf.level >= 2 ? null : (this.cfg.grade || GRADE[this.opts.ci]); if (G) { g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = G[1]; g.fillStyle = G[0]; g.fillRect(0, 0, VW, VH); if (G[2]) { g.globalCompositeOperation = 'screen'; g.globalAlpha = G[3]; g.fillStyle = G[2]; g.fillRect(0, 0, VW, VH); } g.restore(); } }
    // ch6 Night Watch signature: a slow red/blue siren wash at the screen edges (somewhere a cruiser is always two blocks over)
    if (this.bg.def.siren && Perf.level < 2) { const ph = (this.t * 0.9) % 2, a = 0.13 * (0.6 + 0.4 * Math.sin(this.t * 6)); g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = a; g.fillStyle = ph < 1 ? '#ff3a4a' : '#3a6aff'; const w = Math.round(VW * 0.22); g.fillRect(ph < 1 ? 0 : VW - w, 0, w, VH); g.restore(); }
    // static segments
    const segW = 256; const s0 = Math.floor(cx / segW), s1 = Math.floor((cx + VW) / segW);
    for (let s = s0; s <= s1; s++) if (this.segs[s]) g.drawImage(this.segs[s], s * segW - cx, -cy);
    const L = this.L, t = this.t;
    // water (animated)
    for (let y = Math.max(0, Math.floor(cy / T)); y < Math.min(L.H, Math.ceil((cy + VH) / T) + 1); y++) for (let x = Math.max(0, Math.floor(cx / T)); x < Math.min(L.W, Math.ceil((cx + VW) / T) + 1); x++) {
      if (L.tiles[y * L.W + x] !== 5) continue; const px = x * T - cx, py = y * T - cy;
      g.fillStyle = '#4a8ad0'; g.fillRect(px, py + 3, T, T - 3); g.fillStyle = '#7ab8f0'; g.fillRect(px, py + 2 + Math.round(Math.sin(t * 3 + x) * 1), T, 2); g.fillStyle = '#c8f0ff'; g.fillRect(px + ((Math.floor(t * 6) + x * 5) % 14), py + 3, 3, 1);
    }
    // doors, plates, buttons, appear blocks
    L.doors.forEach((d, i) => {
      const a = this.doorAmt[i]; const col = GROUP_COLORS[d.g[0]]; const px = d.x * T - cx, py = d.y * T - cy;
      if (px < -16 || px > VW) return;
      if (a < 1) { const h = Math.round(T * (1 - a)); g.fillStyle = '#2a1e3a'; g.fillRect(px, py, T, h); g.fillStyle = col; g.fillRect(px + 2, py + 1, T - 4, Math.max(0, h - 2)); g.fillStyle = '#ffffff'; g.globalAlpha = 0.4; g.fillRect(px + 3, py + 2, 2, Math.max(0, h - 4)); g.globalAlpha = 1; g.fillStyle = '#2a1e3a'; g.fillRect(px + 6, py + 6, 4, Math.min(4, h)); }
      else { g.globalAlpha = 0.35; g.strokeStyle = col; g.strokeRect(px + 1.5, py + 0.5, T - 3, T - 1); g.globalAlpha = 1; }
    });
    L.appear.forEach(a => { const px = a.x * T - cx, py = a.y * T - cy; if (this.latched.has(a.g)) { g.fillStyle = '#8a5a32'; g.fillRect(px, py, T, 5); g.fillStyle = GROUP_COLORS.q; g.fillRect(px, py, T, 2); } else { g.globalAlpha = 0.3 + Math.sin(t * 4) * 0.1; g.fillStyle = GROUP_COLORS.q; g.fillRect(px + 1, py + 1, T - 2, 1); g.fillRect(px + 1, py + 4, T - 2, 1); g.globalAlpha = 1; } });
    L.plates.forEach((pl, i) => { const on = this.plateOn[i] > 0; const px = pl.x - cx, py = pl.y - cy; g.fillStyle = '#2a1e3a'; g.fillRect(px, py + 1, 16, 3); g.fillStyle = on ? '#ffd75e' : GROUP_COLORS.p; g.fillRect(px + 1, py + (on ? 2 : 0), 14, on ? 2 : 3); if (on) { g.globalAlpha = 0.3; g.fillRect(px - 2, py - 4, 20, 6); g.globalAlpha = 1; } });
    L.buttons.forEach(b => { const on = this.latched.has(b.g); const px = b.x - cx, py = b.y - cy; const col = GROUP_COLORS[b.g[0]]; g.fillStyle = '#5a5a6a'; g.fillRect(px + 3, py + 3, 10, 3); g.fillStyle = on ? '#ffffff' : col; g.fillRect(px + 5, py + (on ? 2 : 0), 6, on ? 1 : 3); });
    this.kit.draw(g, cx, cy);
    // movers
    for (const m of L.movers) { const p = this.moverPos(m, this.lt); const px = Math.round(p.x - cx), py = Math.round(p.y - cy); if (m.van || m.pad) { this.kit.drawMover(g, m, px, py); continue; } if (this.cfg.trolley) { g.fillStyle = '#1e3a24'; g.fillRect(px - 1, py - 15, m.w + 2, 15); g.fillStyle = '#2f6a3a'; g.fillRect(px, py - 14, m.w, 13); g.fillStyle = '#fff1c8'; for (let wx = px + 3; wx < px + m.w - 6; wx += 9) g.fillRect(wx, py - 12, 6, 6); g.fillStyle = '#8a2a2a'; g.fillRect(px, py - 3, m.w, 2); g.fillStyle = '#3a3a40'; g.fillRect(px + m.w / 2 - 1, py - 22, 2, 7); } g.fillStyle = '#5a3a22'; g.fillRect(px, py, m.w, 6); g.fillStyle = '#c08a52'; g.fillRect(px, py, m.w, 2); g.fillStyle = '#7a7a8a'; g.fillRect(px, py + 1, 3, 4); g.fillRect(px + m.w - 3, py + 1, 3, 4); g.fillStyle = '#ffd75e'; g.fillRect(px + m.w / 2 - 1, py + 6, 2, 2); }
    // crumbles
    for (const c of this.crumbles) { if (c.s === 2 || c.frag) continue; const px = c.x * T - cx + (c.s === 1 ? Math.round(Math.sin(t * 60)) : 0), py = c.y * T - cy; g.fillStyle = this.ts.dark; g.fillRect(px, py, T, 8); g.fillStyle = this.ts.light; g.fillRect(px, py, T, 2); g.fillStyle = this.ts.deep; g.fillRect(px + 5, py + 2, 1, 6); g.fillRect(px + 11, py + 3, 1, 5); }
    // springs
    for (const s of L.springs) { s.anim = Math.max(0, (s.anim || 0) - 1 / 60); const px = s.x - cx, py = s.y - cy; const h = s.anim > 0 ? 8 : 5; g.fillStyle = '#7a7a8a'; g.fillRect(px + 3, py + 8 - h + 3, 10, h - 2); g.fillStyle = '#e85a4a'; g.fillRect(px + 1, py + 8 - h, 14, 3); g.fillStyle = '#ff9a8a'; g.fillRect(px + 2, py + 8 - h, 12, 1); }
    // crates
    for (const c of this.crates) { const px = Math.round(c.rx - cx), py = Math.round(c.ry - cy); if (c.heavy) { g.fillStyle = '#4a4a5a'; g.fillRect(px, py, 16, 16); g.fillStyle = '#7a7a8a'; g.fillRect(px + 1, py + 1, 14, 14); g.fillStyle = '#a8763e'; g.fillRect(px + 3, py + 3, 10, 10); g.fillStyle = '#4a4a5a'; g.fillRect(px + 1, py + 7, 14, 2); g.fillStyle = '#ffd75e'; g.fillRect(px + 7, py + 4, 2, 2); if (c.pushers && c.pushers < c.need) drawText(g, c.pushers + '/' + c.need, px + 8, py - 9, '#fff6e0', { align: 'center', outline: '#1a1220' }); } else { g.fillStyle = '#7a5028'; g.fillRect(px, py, 16, 16); g.fillStyle = '#c8945e'; g.fillRect(px + 1, py + 1, 14, 14); g.fillStyle = '#7a5028'; g.fillRect(px + 2, py + 2, 12, 1); g.fillRect(px + 2, py + 13, 12, 1); for (let i = 0; i < 10; i++) g.fillRect(px + 3 + i, py + 12 - i, 1, 1); } }
    // checkpoints
    for (const c of L.checkpoints) { if (c.pv) continue; const px = c.x - cx, py = c.y - cy; const on = this.cp === c.id; g.fillStyle = '#6a4a3a'; g.fillRect(px - 1, py - 26, 2, 26); g.fillStyle = on ? '#5ad0a0' : '#8a8494'; const wv = on ? Math.round(Math.sin(t * 6)) : 0; g.fillRect(px + 1, py - 25 + wv, 10, 7); g.fillStyle = on ? '#b0ffe0' : '#b8b0c0'; g.fillRect(px + 1, py - 25 + wv, 10, 1); g.fillStyle = '#ffd75e'; g.fillRect(px - 2, py - 28, 4, 3); }
    if (this.road) this.road.draw(g, cx, cy);
    // secret door
    for (const s of L.secrets) { const px = s.x - cx, py = s.y - cy; g.fillStyle = '#2a1e3a'; g.fillRect(px - 6, py - 18, 12, 18); g.fillStyle = '#c07aff'; g.globalAlpha = 0.5 + Math.sin(t * 3) * 0.3; g.fillRect(px - 5, py - 17, 10, 1); g.fillRect(px - 5, py - 17, 1, 17); g.fillRect(px + 4, py - 17, 1, 17); g.globalAlpha = 1; drawText(g, '?', px, py - 13, '#e8d0ff', { align: 'center' }); }
    // gems, hearts, artifacts
    for (const gm of L.gems) { if (this.collected.has(gm.id)) continue; const px = gm.x - cx, py = gm.y - cy + Math.round(Math.sin(t * 3 + gm.x * 0.1) * 2); if (px < -8 || px > VW + 8) continue; if (this.cfg.gemSkin === 'beignet') { g.fillStyle = '#1a1220'; g.fillRect(px - 6, py - 4, 12, 9); g.fillStyle = '#e8b878'; g.fillRect(px - 5, py - 3, 10, 7); g.fillStyle = '#fff6e0'; g.fillRect(px - 5, py - 3, 10, 2); g.fillRect(px - 3, py - 1, 2, 1); g.fillRect(px + 2, py, 2, 1); } else if (this.cfg.gemSkin === 'postcard') { g.fillStyle = '#1a1220'; g.fillRect(px - 7, py - 5, 14, 10); g.fillStyle = '#fff6e0'; g.fillRect(px - 6, py - 4, 12, 8); g.fillStyle = ['#c2453b', '#5ab0a0', '#ffc06a'][gm.id % 3 || 0] || '#c2453b'; g.fillRect(px + 2, py - 3, 3, 3); g.fillStyle = '#8a7a6a'; g.fillRect(px - 5, py - 2, 5, 1); g.fillRect(px - 5, py, 6, 1); g.fillRect(px - 5, py + 2, 4, 1); } else if (this.cfg.gemSkin === 'drop') { g.fillStyle = '#1a1220'; g.fillRect(px - 4, py - 6, 8, 11); g.fillStyle = '#c8e8ff'; g.fillRect(px - 3, py - 5, 6, 9); g.fillStyle = '#ffffff'; g.fillRect(px - 2, py - 4, 2, 2); } else g.drawImage(icon('gem', '#5aa8ff', '#c8ecff'), px - 7, py - 7); if (Math.random() < 0.01) this.fx.burst('sparkle', gm.x, gm.y); }
    for (const h of L.hearts) { if (this.collected.has('h' + h.id)) continue; const px = h.x - cx, py = h.y - cy + Math.round(Math.sin(t * 4) * 2); g.drawImage(icon('heart', '#ff5a7a'), px - 7, py - 7); }
    for (const k of L.keeps) { if (this.collected.has('K' + k.id)) continue; const info = artifactInfo(k.id); if (!info) continue; const px = k.x - cx, py = k.y - cy + Math.round(Math.sin(t * 2 + k.x) * 2); if (px < -20 || px > this.app.VW + 20) continue;
      g.globalAlpha = 0.22 + Math.sin(t * 3 + k.x) * 0.08; g.fillStyle = '#fff6c0'; g.fillRect(px - 9, py - 9, 18, 18); g.fillRect(px - 11, py - 6, 22, 12); g.globalAlpha = 1;
      g.drawImage(icon(info.shape, info.c1, info.c2), px - 6, py - 6);
      const tw = (t * 1.7 + k.x * 0.01) % 1, ang = tw * Math.PI * 2, sx = Math.round(px + Math.cos(ang) * 10), sy = Math.round(py + Math.sin(ang) * 10), sz = Math.sin(tw * Math.PI * 4) > 0 ? 2 : 1;
      g.fillStyle = '#ffffff'; g.fillRect(sx - sz, sy, sz * 2 + 1, 1); g.fillRect(sx, sy - sz, 1, sz * 2 + 1); }
    for (const a of L.artifacts) { if (this.collected.has('a')) continue; const info = artifactInfo(a.id); const px = a.x - cx, py = a.y - cy + Math.round(Math.sin(t * 2) * 3); g.globalAlpha = 0.35 + Math.sin(t * 4) * 0.15; g.fillStyle = '#ffe8a0'; g.fillRect(px - 10, py - 10, 20, 20); g.globalAlpha = 1; g.drawImage(icon(info.shape, info.c1, info.c2), px - 7, py - 7); }
    // NPCs
    for (const n of L.npcs) { const spr = this.app.npcSprites[n.who]; if (!spr) continue; const fr = spr.idle[Math.floor(t * 2) % spr.idle.length]; const px = Math.round(n.x - cx - fr.width / 2), py = Math.round(n.y - cy - fr.height); g.drawImage(fr, px, py); const me = this.players.find(p => this.owns(p.slot) && p.state === 'ok'); if (me && Math.abs(me.x - n.x) < 24 && Math.abs(me.y - n.y) < 20) { this.bubbleHint(g, n.x - cx, py - 4, 'B: TALK'); } }
    // enemies
    for (const e of this.enemies) { if (!e.alive) continue; const fr = this.app.enemySprites[e.type]; const ex = this.host ? e.x : e.rx, ey = this.host ? e.y : e.ry; let fi = Math.floor((this.t * 6) + e.id) % fr.length; if (e.type === 'thug') fi = e.state === 2 ? 2 : Math.floor(this.t * 6) % 2; if (e.type === 'frog') fi = e.state * 2; if (e.type === 'snapper') fi = e.state * 2; const spr = (e.lhit > 0 && fr.hurt ? fr.hurt : fr[fi % fr.length])[e.face > 0 ? 1 : 0]; if (e.inv > 0 && Math.floor(t * 30) % 2) continue; g.drawImage(spr, Math.round(ex - cx - spr.width / 2), Math.round(ey - cy - spr.height + 1)); }
    // projectiles
    for (const p of this.proj) { const px = Math.round(p.x - cx), py = Math.round(p.y - cy); if (!p.kind) p.kind = 'pellet'; if (p.kind === 'egg') { g.fillStyle = '#fff6e0'; g.fillRect(px - 2, py - 3, 4, 6); g.fillRect(px - 3, py - 2, 6, 4); } else if (p.kind === 'bolt') { g.fillStyle = '#ffffa0'; g.fillRect(px - 1, py - 4, 3, 8); } else if (p.kind === 'rock') { g.fillStyle = this.ts.dark; g.fillRect(px - 4, py - 4, 8, 8); g.fillStyle = this.ts.light; g.fillRect(px - 3, py - 4, 4, 2); } else if (p.kind.startsWith('poster') || p.kind.startsWith('rposter')) { const r = p.kind[0] === 'r', w = DAVID_WORDS[+p.kind.replace(/\D/g, '') || 0] || 'SYNERGY!'; const tw = w.length * 6 + 4; g.fillStyle = '#1a1220'; g.fillRect(px - tw / 2 - 1, py - 6, tw + 2, 12); g.fillStyle = r ? '#7affb0' : '#fff6e0'; g.fillRect(px - tw / 2, py - 5, tw, 10); g.fillStyle = r ? '#2a7a4a' : '#c2453b'; g.fillRect(px - tw / 2, py - 5, 2, 10); drawText(g, w, px - tw / 2 + 3, py - 3, r ? '#1a4a2a' : '#3a2a40'); } else if (p.kind === 'clip') { g.fillStyle = '#1a1220'; g.fillRect(px - 5, py - 6, 10, 12); g.fillStyle = '#b8864a'; g.fillRect(px - 4, py - 5, 8, 10); g.fillStyle = '#fff6e0'; g.fillRect(px - 3, py - 3, 6, 7); g.fillStyle = '#8a8a9a'; g.fillRect(px - 2, py - 6, 4, 2); } else if (p.kind === 'suit') { const st = Math.floor(this.t * 8) % 2; g.fillStyle = '#1a1220'; g.fillRect(px - 4, py - 13, 8, 14); g.fillStyle = '#3a3a4a'; g.fillRect(px - 3, py - 6, 6, 6); g.fillStyle = '#e8c0a0'; g.fillRect(px - 3, py - 12, 6, 5); g.fillStyle = '#c2453b'; g.fillRect(px, py - 6, 1, 4); g.fillStyle = '#1a1220'; g.fillRect(px - 3 + st, py, 2, 2); g.fillRect(px + 1 - st, py, 2, 2); g.fillStyle = '#b8864a'; g.fillRect(px - 7, py - 7, 3, 5); if (Math.floor(this.t * 2 + px) % 6 === 0) this.bubbleHint(g, px, py - 18, 'HUDDLE!'); } else if (p.kind === 'bag') { g.fillStyle = '#6a8a4a'; g.fillRect(px - 4, py - 3, 8, 7); g.fillStyle = '#ffd75e'; g.fillRect(px - 1, py - 1, 2, 2); } else { g.fillStyle = '#ff5a5a'; g.fillRect(px - 2, py - 2, 4, 4); g.fillStyle = '#ffd0d0'; g.fillRect(px - 1, py - 1, 1, 1); } }
    if (this.boss) this.boss.draw(g, cx, cy);
    if (this.guns) this.guns.draw(g, cx, cy);
    // players
    if (this.crowd) this.crowd.draw(g, cx, cy, this.t);
    if (!this.comp) this.comp = new Companions(this); this.comp.draw(g, cx, cy, this.t);
    for (const e of this.enemies) if (e.alive && e.stun > 0) for (let i = 0; i < 3; i++) { const an = this.t * 6 + i * 2.1; g.fillStyle = '#ffe066'; g.fillRect(Math.round(e.x - cx + Math.cos(an) * 6), Math.round(e.y - cy - 16 + Math.sin(an) * 2), 2, 2); }
    for (const p of this.players) { this.drawPlayer(g, p, cx, cy); this.drawCap(g, p, cx, cy); }
    this.drawSpank(g, cx, cy); Spicy.drawLevel(g, this, cx, cy); // spicy barks + the smack, over the heroes
    if (this.kit.any) this.kit.drawFront(g, cx, cy);
    if (this.guns) this.guns.drawArms(g, cx, cy);
    this.fx.draw(g, cx, cy);
    if (this.esc) this.esc.drawWorld(g, cx, cy, VW, VH, this.t);
    if (this.crowd) this.crowd.drawHud(g, this.app.safe);
    if (bz) { // tipsy: warm glow + the occasional hiccup bubble
      g.globalAlpha = 0.07 * bz; g.fillStyle = '#ff9a7a'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1;
      const ph = this.t % 7; if (ph < 1.1) { const hp = this.players[Math.floor(this.t / 7) % 2]; if (hp && hp.state === 'ok') this.bubbleHint(g, hp.x - cx, hp.y - cy - 26 - ph * 4, 'hic!'); }
    }
    if (this.cfg && (this.cfg.cold || this.cfg.snow || this.cfg.leaves || this.cfg.crowd || this.cfg.stink || this.cfg.sirens)) this.drawWeather(g, cx, cy, VW, VH);
    if (this.cfg && this.cfg.haze) { g.globalAlpha = 0.1; g.fillStyle = '#b08aff'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 0.07; g.fillStyle = '#efe0ff'; for (let i = 0; i < 4; i++) { const hx = ((i * 131 + this.t * (5 + i * 3)) % (VW + 160)) - 80; g.beginPath(); g.ellipse(hx, 40 + i * 30, 80, 16, 0, 0, Math.PI * 2); g.fill(); } g.globalAlpha = 1; }
    if ((this.bg && this.bg.def && this.bg.def.mist) || (this.cfg && (this.cfg.falls || this.cfg.hottub))) { g.globalAlpha = this.cfg && this.cfg.falls ? 0.12 : 0.06; g.fillStyle = '#e8f4ff'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 0.08; for (let i = 0; i < 5; i++) { const hx = ((i * 97 + this.t * (8 + i * 2)) % (VW + 120)) - 60; g.beginPath(); g.ellipse(hx, 30 + i * 22, 70, 14, 0, 0, Math.PI * 2); g.fill(); } g.globalAlpha = 1; }
    if (this.cfg && this.cfg.hottub) {
      // guest-suite hot tub on the deck, near the first NPC or mid-start
      const n = this.L.npcs[0] || this.L.spawn[0]; const tx = (n ? n.x : 80) + 48, ty = n ? n.y : (this.L.H - 2) * 16;
      const x = Math.round(tx - cx), y = Math.round(ty - cy);
      g.fillStyle = '#6a5a48'; g.fillRect(x - 28, y - 10, 56, 10); g.fillStyle = '#8a7a60'; g.fillRect(x - 26, y - 12, 52, 4);
      g.fillStyle = '#3a6a8a'; g.fillRect(x - 22, y - 8, 44, 6); g.fillStyle = '#5aa0c8'; g.fillRect(x - 20, y - 7, 40, 3);
      for (let i = 0; i < 6; i++) { const hx = x - 14 + i * 5 + Math.sin(this.t * 1.4 + i) * 2, hy = y - 14 - (this.t * 10 + i * 7) % 20; g.globalAlpha = 0.28; g.fillStyle = '#e8f0f8'; g.fillRect(Math.round(hx), Math.round(hy), 3, 3); } g.globalAlpha = 1;
    }
    // darkness with lantern light around heroes
    if (this.dark) this.drawDark(g, cx, cy, VW, VH);
    if (this.flash > 0) { if (!this._inSplit) this.flash -= 1 / 60; g.globalAlpha = this.flash * 2; g.fillStyle = '#ffffff'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
    // sign text
    if (this.signNear) { const s = this.signNear; this.bubbleHint(g, s.x - cx, s.y - cy - 24, s.text); }
    // waiting at exit
    for (const p of this.players) if (p.state === 'exit' && !this.done) { const e = L.exits[0]; if (e) this.bubbleHint(g, e.x - cx, e.y - cy - 46, 'Waiting for friend...'); }
  }
  drawWeather(g, cx, cy, VW, VH) {
    const c = this.cfg, t = this.t; if (!this.wx) this.wx = Array.from({ length: 60 }, (_, i) => ({ x: (i * 97) % 600, y: (i * 61) % 300, s: 0.5 + ((i * 37) % 10) / 10 }));
    if (c.snow) { g.fillStyle = '#ffffff'; for (const f of this.wx) { const x = ((f.x - cx * 0.6 + Math.sin(t + f.x) * 8) % VW + VW) % VW, y = ((f.y + t * 20 * f.s) % VH + VH) % VH; g.fillRect(Math.round(x), Math.round(y), f.s > 1 ? 2 : 1, f.s > 1 ? 2 : 1); } }
    if (c.leaves) { const cols = ['#e8503a', '#ffc040', '#c8642a']; for (let i = 0; i < 18; i++) { const f = this.wx[i]; const x = ((f.x - cx * 0.7 + t * 12) % VW + VW) % VW, y = ((f.y + t * 14 * f.s) % VH + VH) % VH; g.fillStyle = cols[i % 3]; g.fillRect(Math.round(x + Math.sin(t * 2 + i) * 4), Math.round(y), 2, 1); } }
    if (c.cold) { g.globalAlpha = 0.08; g.fillStyle = '#c8e0ff'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; for (const p of this.players) if (p.state === 'ok' && Math.floor(t * 1.2 + p.slot * 0.5) % 2 === 0 && (t * 1.2 + p.slot * 0.5) % 1 < 0.04) this.fx.add(p.x + p.face * 6, p.y - 16, p.face * 10, -6, 0.9, '#eef4ff', 2); }
    if (c.stink) { // green onion stink-waves rising off the street and off every Stinkbulb
      if (!this.waves) this.waves = []; if (Math.random() < 0.05) this.waves.push({ x: cx + Math.random() * VW, y: cy + VH, a: 1 });
      for (const e of this.enemies || []) if (e.type === 'onion' && e.alive && Math.random() < 0.03) this.waves.push({ x: e.x, y: e.y - 10, a: 0.9 });
      this.waves = this.waves.filter(w => (w.y -= 0.4, w.a -= 0.006) > 0); g.fillStyle = '#9ae86a';
      for (const w of this.waves) { g.globalAlpha = w.a * 0.5; for (let i = 0; i < 12; i++) g.fillRect(Math.round(w.x - cx + Math.sin(w.y / 8 + i / 2) * 4), Math.round(w.y - cy - i * 2), 1, 2); } g.globalAlpha = 1;
      if (Math.floor(t / 9) % 3 === 1 && t % 9 < 1.4) this.bubbleHint(g, VW / 2, 50, ['Is that... onions?', 'It\'s ALWAYS onions.', 'Breathe through your mouth.'][Math.floor(t / 27) % 3]);
    }
    if (c.sirens) { const on = Math.floor(t / 7) % 2 === 0 && t % 7 < 2.5; if (on) { const ph = Math.floor(t * 4) % 2; g.globalAlpha = 0.14; g.fillStyle = ph ? '#ff3a50' : '#4a7aff'; g.fillRect(ph ? 0 : VW * 0.6, 0, VW * 0.4, VH); g.globalAlpha = 1; if (t % 7 < 1.2) this.bubbleHint(g, VW * 0.7, 40, 'WEE-OOO (somewhere close)'); } }
    if (c.crowd && Math.random() < 0.08) { const cols = ['#e8c040', '#1a1a1a', '#ffffff']; this.fx.add(cx + Math.random() * VW, cy - 4, (Math.random() - 0.5) * 20, 30, 3, cols[Math.floor(Math.random() * 3)], 2, 10); }
    if (c.crowd && !this.crowd && Math.floor(t / 6) % 2 === 0 && t % 6 < 1.2) this.bubbleHint(g, VW / 2, 50, 'WHO DAT! (distant roaring)');
  }
  // THE BUTT SMACK (Jim: "when we're close sometimes I give Sarah a spank on the butt and sometimes vice versa").
  // Ambient: standing together (within ~1 tile, both on the ground, nobody hurt, no enemy close), rarely, either direction,
  // at least 60-90 s apart. Manual: tap your partner while you're next to them (short anti-spam cooldown); shows on both phones.
  // Never in bosses, the 4-1 chase, minis or cutscenes (levels only), never touches input. Spicy OFF: a hip bump instead.
  spankOk() {
    if (this.boss || this.esc || this.kind !== 'level' || this.done || this.titleT > 0 || this.app.paused) return false;
    const [a, b] = this.players; if (!a || !b || a.state !== 'ok' || b.state !== 'ok' || !a.onGround || !b.onGround || a.inv > 0 || b.inv > 0) return false;
    if (Math.abs(a.x - b.x) > 18 || Math.abs(a.y - b.y) > 8) return false;
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; for (const e of this.enemies) if (e.alive && Math.abs((e.rx ?? e.x) - mx) < 90 && Math.abs((e.ry ?? e.y) - my) < 60) return false; // danger nearby
    return true;
  }
  spankStep(dt) {
    const a = this.app, now = performance.now() / 1000; if (a.spankAt === undefined) a.spankAt = now + 40 + Math.random() * 40;
    if (this.spk && this.spk.fx) { this.spk.fx.t += dt; if (this.spk.fx.t > 2.2) this.spk.fx = null; }
    this.spk = this.spk || { fx: null, near: 0, man: 0 }; this.spk.man = Math.max(0, this.spk.man - dt);
    const ok = this.spankOk(); this.spk.near = ok ? this.spk.near + dt : 0;
    // manual: a tap on your partner while you're adjacent (or H on a keyboard)
    const mine = a.mode === 'online' ? (Net.isHost ? 0 : 1) : a.mode === 'solo' ? this.ctrl : -1;
    let hit = -1; const downs = Input.downs;
    for (let i = 0; i < downs.length && hit < 0; i++) { const d = downs[i], wx = d.x + this.cam.x, wy = d.y + this.cam.y;
      for (const p of this.players) { if (p.slot === mine || p.state !== 'ok') continue; if (Math.abs(wx - p.x) < 11 && wy > p.y - 28 && wy < p.y + 3) { hit = p.slot; downs.splice(i, 1); break; } } }
    if (hit < 0 && Input.keyPressed && Input.keyPressed('KeyH') && mine >= 0) hit = 1 - mine;
    if (hit >= 0 && ok && this.spk.man <= 0 && !(this.spk.fx && this.spk.fx.t < 0.9)) { this.spk.man = 2.5; this.spankFx(1 - hit, true); a.spankAt = Math.max(a.spankAt, now + 30); return; }
    // ambient: host rolls (solo/local: this phone)
    if (!this.host || !ok || now < a.spankAt || this.spk.near < 1.0) return;
    if (Math.random() < dt * 0.3) { a.spankAt = now + 60 + Math.random() * 30; this.spankFx(Math.random() < 0.5 ? 0 : 1, true); }
  }
  spankFx(giver, send, r) {
    const rec = this.players[1 - giver]; if (!rec) return; const spicy = Settings.spicy !== false;
    if (r === undefined) r = Math.floor(Math.random() * 4);
    this.spk = this.spk || { fx: null, near: 0, man: 0 }; this.spk.fx = { g: giver, t: 0, r, spicy };
    if (this.owns(rec.slot) && rec.onGround && rec.state === 'ok') { rec.vy = -120; rec.onGround = false; } // the recipient hops (their own phone moves them; the net carries it)
    Audio.sfx(spicy ? 'pat' : 'bump', spicy ? 1.15 : 1, spicy ? 0.3 : 0.35); this.fx.burst('hearts', rec.x, rec.y - 22);
    if (send && this.app.mode === 'online') Net.send({ t: 'mg', e: 'spk', g: giver, r });
  }
  drawSpank(g, cx, cy) {
    const f = this.spk && this.spk.fx; if (!f) return; const gv = this.players[f.g], rc = this.players[1 - f.g]; if (!gv || !rc) return;
    const x = Math.round(rc.rx - cx), y = Math.round(rc.ry - cy), back = -(rc.face || 1), spicy = Settings.spicy !== false;
    if (spicy) {
      if (f.t < 0.22) { const hx = x + back * 7 - 2, hy = y - 11; g.fillStyle = '#1a1220'; g.fillRect(hx - 1, hy - 1, 6, 6); g.fillStyle = '#f2c29b'; g.fillRect(hx, hy, 4, 4); g.fillStyle = '#d99a74'; g.fillRect(hx, hy + 3, 4, 1); // the hand
        g.fillStyle = '#fff6e0'; for (const [dx, dy] of [[-4, -3], [4, -4], [0, -6], [5, 2]]) g.fillRect(hx + 2 + dx * (1 + f.t * 4), hy + 2 + dy * (1 + f.t * 4), 1, 1); }
      if (f.t < 0.7) drawText(g, 'smack!', x + back * 9, y - 22 - Math.round(f.t * 10), '#ff8ab0', { align: 'center', outline: '#1a1220' });
    } else {
      if (f.t < 0.3) { g.fillStyle = '#fff6e0'; for (let i = 0; i < 3; i++) g.fillRect(x + back * (7 + i * 2), y - 9 + i * 2, 2, 1); }
      if (f.t < 0.7) drawText(g, 'bump!', x + back * 9, y - 22 - Math.round(f.t * 10), '#ffd76a', { align: 'center', outline: '#1a1220' });
    }
    if (f.t < 1.4) { g.fillStyle = '#ff7a9a'; g.fillRect(x + (rc.face || 1) * 2 - 3, y - 17, 2, 1); g.fillRect(x + (rc.face || 1) * 2 + 2, y - 17, 2, 1); } // blush
    if (f.t > 0.35 && f.t < 2.0) { const R = spicy ? SPANK_REACT : BUMP_REACT; speech(g, this.app, x, y - 30, R[f.r % R.length], rc.char === 'james' ? '#5cc9b8' : '#ffd76a', f.t - 0.35, 1.65); }
  }
  bubbleHint(g, x, y, text) {
    const w = textWidth(text) + 8; const bx = Math.round(clamp(x - w / 2, 2, this.app.VW - w - 2)), by = Math.round(y - 12);
    g.fillStyle = '#1a1220'; g.fillRect(bx - 1, by - 1, w + 2, 13); g.fillStyle = '#fff6e0'; g.fillRect(bx, by, w, 11); g.fillStyle = '#1a1220'; g.fillRect(Math.round(x) - 1, by + 11, 3, 2);
    drawText(g, text, bx + 4, by + 2, '#3a2a40');
  }
  drawPlayer(g, p, cx, cy) {
    let set = this.app.heroSprites[p.char]; if (!set) return;
    const capMode = p.char === 'james' && this.capOK; const gl = this.app.gray > 0 ? this.app.gray : 0; // the moment's gray (app.setGray)
    if (capMode) set = p.cap ? this.app.heroSprites.james_nocap : p.skin ? jamesCapSet(p.skin, gl) : set;
    const x = Math.round(p.rx - cx), y = Math.round(p.ry - cy);
    if (p.state === 'exit') return;
    if (p.state === 'bubble') {
      const fr = set.hurt[0][0]; const r = 13; g.globalAlpha = 0.85; g.fillStyle = '#c8f0ff'; g.fillRect(x - r + 3, y - r - 10, r * 2 - 6, r * 2); g.fillRect(x - r, y - r - 7, r * 2, r * 2 - 6); g.globalAlpha = 1; g.drawImage(fr, x - fr.width / 2, y - fr.height + 2 - 6);
      g.fillStyle = '#ffffff'; g.fillRect(x - 8, y - 20, 3, 3); this.bubbleHint(g, x, y - 26, p.gag > 0 && p.gagLine ? p.gagLine : this.comp && this.comp.luna && this.comp.form === 'angel' ? 'Tap Luna to revive!' : 'Touch to revive!'); return;
    }
    if ((p.inv > 0 || p.flash) && Math.floor(this.t * 20) % 2 === 0 && p.anim !== 'hurt') return;
    const frames = set[p.anim] || set.idle; const speed = p.anim === 'run' ? 12 : p.anim === 'idle' ? 3 : p.anim === 'climb' ? (Math.abs(p.vy) > 1 ? 8 : 0) : 6;
    const fr = frames[Math.floor(p.at * speed) % frames.length][p.face < 0 ? 1 : 0];
    let sx = 1, sy = 1; if (p.landed > 0) { p.landed -= 1 / 60; sx = 1.15; sy = 0.85; }
    const w = fr.width * sx, h = fr.height * sy;
    // shadow
    g.globalAlpha = 0.25; g.fillStyle = '#1a1220'; g.fillRect(x - 5, y, 10, 1); g.globalAlpha = 1;
    // ch2 Purple Pills nod: Sarah knows every word. Standing still, she bobs on the beat and little notes drift up (no lyrics, ever)
    let rapY = 0;
    if (this.cfg.song === 'purple' && p.char === 'sarah' && p.anim === 'idle' && p.onGround && p.state === 'ok') {
      p.rapT = (p.rapT || 0) + 1 / 60;
      if (p.rapT > 1.2 && (this.t % 14) < 9) { const beat = this.t * 1.5; rapY = (beat % 1) < 0.35 ? 1 : 0; if ((p.rapNote = (p.rapNote || 0) - 1 / 60) <= 0) { p.rapNote = 1.1 + Math.random() * 0.6; this.fx.burst('notes', p.x + p.face * 4, p.y - 26); } }
    } else p.rapT = 0;
    g.drawImage(fr, Math.round(x - w / 2), Math.round(y - h + 1 + rapY), Math.round(w), Math.round(h));
    // marker for which hero is mine (solo: controlled)
    if (p.char !== 'james' && p.skin && p.anim !== 'hurt') { const T2 = HAIR_TIES[p.skin]; if (T2) { const tx = x - p.face * 5 - 1, ty = Math.round(y - h + 7); g.fillStyle = T2.c1; g.fillRect(tx, ty, 3, 2); g.fillStyle = T2.c2; g.fillRect(tx + 1, ty, 1, 1); } }
    if (p.char === 'sarah' && p.anim !== 'hurt' && this.app.progress) {
      const A = this.app.progress.artifacts || [];
      if (A.includes('m419') && Math.floor(this.t * 4) % 4 !== 2) { const hx = x + p.face * 5, hy = Math.round(y - 6); g.fillStyle = '#e8c878'; g.fillRect(hx, hy, 2, 1); if (Math.floor(this.t * 6) % 6 === 0) { g.fillStyle = '#fff6e0'; g.fillRect(hx, hy - 1, 1, 1); } }
      if (A.some(id => /^j3/.test(id)) && Math.floor(this.t * 5 + p.slot) % 5 === 0) { g.fillStyle = '#fff6e0'; g.fillRect(x + p.face * 3, Math.round(y - h + 6), 1, 1); }
    }
    if (this.cfg && this.cfg.poncho && p.anim !== 'hurt' && p.state === 'ok') { g.fillStyle = '#e8c040'; g.fillRect(x - 6, Math.round(y - h + 8), 12, 8); g.fillStyle = '#fff08a'; g.fillRect(x - 1, Math.round(y - h + 8), 3, 3); }
    // cap gag: hands over the head while the cap is off; a gentle line; Sarah's sorry
    if (capMode && p.cap === 2) { const hy = Math.round(y - h + 2 + Math.sin(this.t * 10)); g.fillStyle = '#f2c29b'; g.fillRect(x - 6, hy, 4, 3); g.fillRect(x + 2, hy, 4, 3); g.fillStyle = '#d99a74'; g.fillRect(x - 6, hy + 2, 4, 1); g.fillRect(x + 2, hy + 2, 4, 1); g.fillStyle = '#9ad8ff'; if (Math.floor(this.t * 2) % 2) g.fillRect(x + 7, hy + 4, 1, 2); }
    if (p.gag > 0 && p.gagLine) this.bubbleHint(g, x, y - h - 6, p.gagLine);
    if (p.sorry > 0) { p.sorry -= 1 / 60; this.bubbleHint(g, x, y - h - 6, p.sorryLine || 'Sorry!'); }
    const mine = this.app.mode === 'solo' ? p.slot === this.ctrl : this.app.mode === 'online' ? this.owns(p.slot) : false;
    if (mine) { g.fillStyle = p.char === 'james' ? '#5cc9b8' : '#ffd76a'; g.fillRect(x - 1, y - h - 4 + Math.round(Math.sin(this.t * 5)), 3, 2); g.fillRect(x, y - h - 2 + Math.round(Math.sin(this.t * 5)), 1, 1); }
    if (this.app.mode === 'solo' && p.slot !== this.ctrl && this.partnerMode === 'wait') this.bubbleHint(g, x, y - h - 2, 'waiting');
  }
  drawDark(g, cx, cy, VW, VH) {
    if (!this.darkC || this.darkC.width !== VW || this.darkC.height !== VH) { [this.darkC, this.darkG] = mkCanvas(VW, VH); }
    const d = this.darkG; d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, VW, VH); d.fillStyle = 'rgba(8,6,16,0.9)'; d.fillRect(0, 0, VW, VH);
    d.globalCompositeOperation = 'destination-out';
    const lights = this.players.filter(p => p.state !== 'exit').map(p => [p.rx, p.ry - 8, 64 + Math.sin(this.t * 7 + p.slot) * 2]);
    for (const c of this.L.checkpoints) lights.push([c.x, c.y - 20, 36]);
    if (this.comp) lights.push(...this.comp.lights());
    for (const gm of this.L.gems) if (!this.collected.has(gm.id)) lights.push([gm.x, gm.y, 10]);
    if (this.boss) lights.push([this.boss.x, this.boss.y - 30, 70]);
    for (const [lx, ly, r] of lights) { const x = Math.round(lx - cx), y = Math.round(ly - cy); if (x < -r || x > VW + r) continue; for (let k = 3; k >= 1; k--) { d.globalAlpha = 0.34; const rr = r * k / 3; d.beginPath(); d.arc(x, y, rr, 0, 6.283); d.fill(); } }
    d.globalAlpha = 1; d.globalCompositeOperation = 'source-over';
    g.drawImage(this.darkC, 0, 0);
    g.globalAlpha = 0.12; g.fillStyle = '#ffb050'; for (const p of this.players) if (p.state === 'ok') g.fillRect(Math.round(p.rx - cx) - 20, Math.round(p.ry - cy) - 30, 40, 36); g.globalAlpha = 1;
  }
  drawHUD(g, VW, VH, safe) {
    const x0 = safe.l + 4, y0 = safe.t + 4;
    this.players.forEach((p, i) => {
      const y = y0 + i * 13; const face = this.app.faces[p.char]; g.drawImage(face, x0, y);
      for (let k = 0; k < p.max; k++) g.drawImage(healthHeart(p.char && p.char.startsWith('sarah') ? 'sarah' : 'james', p.hp >= k + 1 ? 'full' : p.hp > k ? 'half' : 'empty'), x0 + 14 + k * 12, y);
      if (p.state === 'bubble') drawText(g, 'DOWN', x0 + 52, y + 3, '#c8f0ff', { outline: '#1a1220' });
    });
    const gx = x0, gy = y0 + 28; g.drawImage(icon('gem', '#5aa8ff', '#c8ecff'), gx, gy); drawText(g, 'x' + this.app.progress.gems, gx + 15, gy + 3, '#fff6e0', { outline: '#1a1220' });
    let hx = gx + 50; if (this.L.artifacts.length) { const got = this.collected.has('a'); const info = artifactInfo(this.L.artifacts[0].id); if (!got) { g.fillStyle = '#1a1220'; g.fillRect(hx, gy, 12, 12); } g.globalAlpha = got ? 1 : 0.45; g.drawImage(icon(info.shape, info.c1, info.c2), hx, gy); g.globalAlpha = 1; hx += 14; }
    if (this.L.keeps.length) { if (this.keepPop) this.keepPop.t += 1 / 60; this.L.keeps.forEach((k, i) => { const got = this.collected.has('K' + k.id); const info = artifactInfo(k.id); const pop = this.keepPop && this.keepPop.id === k.id && this.keepPop.t < 0.5 ? Math.round(Math.sin(this.keepPop.t / 0.5 * Math.PI) * 3) : 0;
      if (got) g.drawImage(icon(info.shape, info.c1, info.c2), hx + i * 13, gy - pop); else { const X = hx + i * 13; g.fillStyle = '#1a1220'; g.fillRect(X + 1, gy + 1, 10, 10); g.fillStyle = '#c8b8a0'; g.fillRect(X + 2, gy + 2, 8, 1); g.fillRect(X + 2, gy + 9, 8, 1); g.fillRect(X + 2, gy + 2, 1, 8); g.fillRect(X + 9, gy + 2, 1, 8); g.fillStyle = '#fff6c0'; g.fillRect(X + 5, gy + 5, 2, 2); } }); }
    if (this.titleT > 0 && !this.boss) { g.globalAlpha = clamp(this.titleT, 0, 1); drawText(g, this.title, VW / 2, safe.t + 10, '#fff6e0', { align: 'center', outline: '#1a1220', scale: 1 }); const sub = this.opts.sub || ''; if (sub) drawText(g, sub, VW / 2, safe.t + 20, '#ffd75e', { align: 'center', outline: '#1a1220' }); if (this.goal) drawText(g, this.goal, VW / 2, safe.t + (sub ? 30 : 20), '#c8f0ff', { align: 'center', outline: '#1a1220' }); if (this.goal2) drawText(g, this.goal2, VW / 2, safe.t + (sub ? 40 : 30), '#e8d8ff', { align: 'center', outline: '#1a1220' }); g.globalAlpha = 1; }
    // idle exit hint: standing still for 6 s with the flag off screen -> a soft pulsing arrow points the way
    { const me = this.players[this.app.mode === 'online' ? (Net.isHost ? 0 : 1) : this.ctrl], ex = this.L.exits[0];
      if (me && Math.abs(me.vx) < 10 && !this.done) this.idleT += 1 / 60; else this.idleT = 0;
      if (me && ex && !this.boss && this.idleT > 6) { const sx = ex.x - this.cam.x, sy = ex.y - 16 - this.cam.y; if (sx < 0 || sx > VW || sy < 0 || sy > VH) { const right = sx > VW / 2, ax = right ? VW - safe.r - 22 : safe.l + 14, ay = clamp(sy, 50, VH - 60); g.globalAlpha = 0.55 + 0.35 * Math.sin(this.t * 5); g.fillStyle = '#1a1220'; for (let k = 0; k < 6; k++) g.fillRect(ax + (right ? k : 6 - k) - 1, ay - 6 + k - 1, 3, 14 - 2 * k + 2); g.fillStyle = '#ffd75e'; for (let k = 0; k < 6; k++) g.fillRect(ax + (right ? k : 6 - k), ay - 6 + k, 1, 12 - 2 * k); drawText(g, 'FLAG', ax + (right ? -18 : 10), ay - 3, '#ffd75e', { outline: '#1a1220' }); g.globalAlpha = 1; } } }
    // off-screen partner arrow (online)
    if (this.app.mode === 'online') {
      const q = this.players[Net.isHost ? 1 : 0]; if (Net.peer && q && !(this.boss && this.boss.split)) { const sx = q.rx - this.cam.x, sy = q.ry - this.cam.y - 8; if (sx < 0 || sx > VW || sy < 0 || sy > VH) { const ax = clamp(sx, safe.l + 14, VW - safe.r - 14), ay = clamp(sy, 40, VH - 40); g.drawImage(this.app.faces[q.char], ax - 6, ay - 6); g.drawImage(icon(sx < 0 ? 'arrowL' : sx > VW ? 'arrowR' : sy < 0 ? 'arrowU' : 'arrowD', '#fff6e0'), ax + (sx < 0 ? -14 : sx > VW ? 6 : -6), ay + (sy < 0 ? -14 : sy > VH ? 6 : -6)); } }
      if (!Net.peer) drawText(g, Net.isHost ? 'Friend disconnected - they can rejoin from the same link' : 'Reconnecting...', VW / 2, VH - safe.b - 50, '#ffd75e', { align: 'center', outline: '#1a1220' });
    }
    if (this.guns) this.guns.drawHud(g, VW, VH, safe);
    if (this.esc) this.esc.drawHud(g, VW, VH, safe);
    if (this.boss) this.boss.drawHUD(g, VW, VH, safe);
  }
}
