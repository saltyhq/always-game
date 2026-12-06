// Companions: Luna (James's cat: alive and pouncing in chapters I-II, a tap-to-revive angel from chapter III on) and the dogs Fredrick + Levi (optional AI helpers).
// Host simulates; guest just draws what the host packs.
import { drawText } from './font.js';
import { Audio } from './audio.js';
import { Net } from './net.js';
import { Input } from './input.js';

export const DOGS = {
  fredrick: { name: 'Fredrick', body: '#b8743a', dark: '#7a4620', belly: '#f2dcb4', ear: '#6a3a1a', collar: '#d83a3a', big: 1, ability: 'Digs up gems and sniffs out treasure' },
  biscuit: { name: 'Biscuit', body: '#e8b84a', dark: '#b88a2a', belly: '#fff0c8', ear: '#a8721a', collar: '#e85aa8', big: 0, ability: 'Rosa\'s pup, mostly naps' },
  levi: { name: 'Levi', body: '#e8e4dc', dark: '#a8a49c', belly: '#ffffff', ear: '#2a2230', collar: '#3a8ae8', big: 0, ability: 'Barks to stun enemies, fetches hearts' },
  pickles: { name: 'Pickles', body: '#6a3a22', dark: '#3a1e10', belly: '#c8875a', ear: '#2a1408', collar: '#5ac85a', big: 0, long: 1, ability: 'The dachshund from 4B, a loaf of bread with opinions' },
};
export const DOG_PICKS = [[], ['fredrick'], ['levi'], ['fredrick', 'levi']];
export const DOG_PICK_NAMES = ['NO DOGS', 'FREDRICK', 'LEVI', 'BOTH DOGS'];

const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
// Luna's arc: ALIVE (chapters I-II, a small black cat who follows and pounces on pests) -> ANGEL (chapter III onward, tap her glowing halo to revive a friend).
export const LUNA_ANGEL_CH = 5; // chapter index (0-based) from which she is an angel (her goodbye closes the Brooklyn Deli chapter)
export function lunaForm(ci) { return (ci == null ? 0 : ci) >= LUNA_ANGEL_CH ? 'angel' : 'cat'; }
export function lunaVisits() { return true; }
export const LUNA_REVIVE_CD = 14;
const SMALL_PESTS = new Set(['critter', 'bee', 'frog', 'pigeon', 'puff', 'onion', 'bat', 'wisp']);

// alive Luna: a small black cat, no collar, the sweetest little loaf (a bit smaller than most cats). Feet at (x, y).
// acts: walk | loaf (paws tucked, the classic) | sit | lick | curl (asleep) | pounce | knead. blink: 0..1 slow-blink amount.
export function drawLunaCat(g, x, y, t, face = 1, act = 'walk', moving = true, blink = 0) {
  x = Math.round(x); y = Math.round(y); const f = face >= 0 ? 1 : -1;
  const k = '#16121c', k2 = '#2a2434', hi = '#3a3348', eye = '#ffe066', pink = '#e88aa8';
  // eyes: a natural blink every few seconds, plus the slow "I love you" blink when blink > 0
  const nat = (t * 0.55) % 4.2 > 4.05, shut = blink > 0.25 || nat;
  const eyes = (ex, ey) => { if (shut) { g.fillStyle = k2; g.fillRect(ex - (f > 0 ? 0 : 1), ey, 2, 1); } else { g.fillStyle = eye; g.fillRect(ex, ey, 1, 1); } };
  g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x - 5, y - 1, 10, 1);
  if (act === 'sit' || act === 'loaf' || act === 'lick' || act === 'knead') {
    // the loaf: a soft rounded bread-shape, paws tucked under, tail wrapped along the side
    const br = Math.round(Math.sin(t * 1.4) * 0.5 + 0.5); // breathing
    g.fillStyle = k; g.fillRect(x - 4, y - 5 - br, 8, 5 + br); g.fillRect(x - 5, y - 4 - br, 10, 3 + br); g.fillRect(x - 3, y - 6 - br, 6, 1);
    g.fillStyle = hi; g.fillRect(x - 2, y - 6 - br, 3, 1); // soft highlight on the back
    const hx = x + f * 3 - 2; // head sits low at the front of the loaf
    g.fillStyle = k; g.fillRect(hx, y - 8 - br, 5, 4); g.fillRect(hx, y - 9 - br, 1, 1); g.fillRect(hx + 4, y - 9 - br, 1, 1);
    g.fillStyle = pink; g.fillRect(f > 0 ? hx + 4 : hx, y - 9 - br, 1, 1);
    eyes(hx + (f > 0 ? 3 : 1), y - 7 - br);
    g.fillStyle = k2; g.fillRect(x - f * 5 - (f > 0 ? 0 : -1), y - 2, 4, 1); g.fillRect(x - f * 2, y - 1, 3, 1); // tail wrapped round
    if (act === 'lick') { g.fillStyle = pink; if (Math.floor(t * 5) % 2) g.fillRect(hx + (f > 0 ? 4 : 0), y - 5 - br, 1, 1); }
    if (act === 'knead') { const kk = Math.floor(t * 4) % 2; g.fillStyle = k; g.fillRect(x + f * 4 - (f > 0 ? 0 : 1), y - 1 - kk, 2, 1 + kk); }
    return;
  }
  if (act === 'curl') { // asleep in a ball, tail over the nose, a slow breath
    const br = Math.round(Math.sin(t * 1.6) * 0.6 + 0.4);
    g.fillStyle = k; g.fillRect(x - 5, y - 4 - br, 10, 4 + br); g.fillRect(x - 4, y - 6 - br, 8, 2); g.fillRect(x + f * 3 - 2, y - 7 - br, 4, 3); g.fillRect(x + f * 3 - 2, y - 8 - br, 1, 1); g.fillRect(x + f * 3 + 1, y - 8 - br, 1, 1);
    g.fillStyle = k2; g.fillRect(x - f * 4 - (f > 0 ? 0 : -1), y - 2, 5, 1); g.fillStyle = hi; g.fillRect(x - 2, y - 6 - br, 3, 1);
    if (Math.floor(t * 0.8) % 3 === 0) { g.fillStyle = '#c8c0e0'; g.fillRect(x + f * 6, y - 11 - Math.floor(t * 2) % 3, 2, 1); } // a tiny z
    return;
  }
  if (act === 'pounce') {
    g.fillStyle = k; g.fillRect(x - 5, y - 5, 10, 3); g.fillRect(x + f * 4 - (f > 0 ? 0 : 3), y - 7, 4, 4); g.fillRect(x + f * 4 - (f > 0 ? 0 : 3), y - 8, 1, 1); g.fillRect(x + f * 4 + (f > 0 ? 3 : 0), y - 8, 1, 1);
    g.fillStyle = k2; g.fillRect(x + f * 7 - (f > 0 ? 0 : 2), y - 3, 2, 1); g.fillRect(x - f * 5 - (f > 0 ? 0 : -1), y - 4, 2, 1);
    g.fillStyle = k; g.fillRect(x - f * 7 - (f > 0 ? 0 : -1), y - 8, 1, 4);
    g.fillStyle = eye; g.fillRect(x + f * 6 - (f > 0 ? 0 : 1), y - 6, 1, 1); return;
  }
  // walk / trot: small, low, tail up with a little curl at the tip
  const leg = moving ? Math.floor(t * 12) % 2 : 0;
  g.fillStyle = k2; g.fillRect(x - 4, y - 2, 1, 2 - leg); g.fillRect(x - 2, y - 2, 1, 1 + leg); g.fillRect(x + 1, y - 2, 1, 2 - leg); g.fillRect(x + 3, y - 2, 1, 1 + leg);
  g.fillStyle = k; g.fillRect(x - 4, y - 5, 8, 3); g.fillRect(x - 3, y - 6, 6, 1); // body
  g.fillStyle = hi; g.fillRect(x - 2, y - 6, 3, 1);
  const hx = f > 0 ? x + 2 : x - 6; g.fillStyle = k; g.fillRect(hx, y - 8, 4, 4); g.fillRect(hx, y - 9, 1, 1); g.fillRect(hx + 3, y - 9, 1, 1);
  g.fillStyle = pink; g.fillRect(hx + (f > 0 ? 3 : 0), y - 9, 1, 1);
  eyes(hx + (f > 0 ? 2 : 1), y - 7);
  const sw = Math.round(Math.sin(t * 5)); g.fillStyle = k; const tx = f > 0 ? x - 5 : x + 4; g.fillRect(tx, y - 9 + (sw > 0 ? 1 : 0), 1, 4); g.fillRect(tx + (f > 0 ? 1 : -1), y - 10 + sw, 1, 1);
}

export function drawLuna(g, x, y, t, face = 1, glow = 1) {
  x = Math.round(x); y = Math.round(y);
  if (glow) { g.globalAlpha = 0.18 + Math.sin(t * 3) * 0.05; g.fillStyle = '#fff4c0'; g.beginPath(); g.arc(x, y - 4, 13, 0, 7); g.fill(); g.globalAlpha = 0.25; g.beginPath(); g.arc(x, y - 4, 8, 0, 7); g.fill(); g.globalAlpha = 1; }
  const fl = Math.sin(t * 10) > 0 ? 1 : 0; // wings
  g.fillStyle = '#ffffff'; g.fillRect(x - face * 2 - 4, y - 8 - fl * 2, 4, 3 + fl); g.fillRect(x - face * 2 - 6, y - 7 - fl * 3, 3, 2 + fl); g.fillStyle = '#dfe8ff'; g.fillRect(x - face * 2 - 3, y - 6 - fl, 3, 2);
  const k = '#1a1622', k2 = '#2e2838';
  g.fillStyle = k; g.fillRect(x - 4, y - 5, 8, 4); // body
  g.fillRect(x + face * 2 - 1, y - 9, 5, 5); // head
  g.fillRect(x + face * 2 - 1, y - 11, 1, 2); g.fillRect(x + face * 2 + 3, y - 11, 1, 2); // ears
  g.fillStyle = '#e88aa8'; g.fillRect(x + face * 2 + 3, y - 10, 1, 1);
  g.fillStyle = k; g.fillRect(x - face * 4 - (face > 0 ? 1 : 0), y - 7 + Math.round(Math.sin(t * 4)), 1, 3); g.fillRect(x - face * 5 - (face > 0 ? 1 : 0), y - 8 + Math.round(Math.sin(t * 4)), 1, 2); // tail
  g.fillStyle = k2; g.fillRect(x - 3, y - 1, 1, 1); g.fillRect(x + 2, y - 1, 1, 1); // paws
  g.fillStyle = '#ffe066'; g.fillRect(x + face * 2 + (face > 0 ? 2 : 0), y - 7, 1, 1); // eye
  g.fillStyle = '#ffe680'; g.fillRect(x + face * 2 - 1, y - 14, 5, 1); g.fillStyle = '#fff6c0'; g.fillRect(x + face * 2, y - 14, 3, 1); // halo
}

// chunky 8-bit pup. Fredrick: big tan scruffy digger with a red bandana. Levi: small fluffy white, black ears, blue collar, curly tail.
export function drawDog(g, kind, x, y, t, face = 1, act = 'run', moving = true) {
  const d = DOGS[kind]; x = Math.round(x); y = Math.round(y);
  const big = d.big, w = big ? 14 : d.long ? 15 : 11, h = big ? 6 : d.long ? 4 : 5, leg = moving ? (Math.floor(t * 10) % 2) : 0;
  const bx = x - w / 2, by = y - 3 - h;
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(bx, y - 1, w, 1);
  if (act === 'dig') { g.fillStyle = '#7a5a3a'; for (let i = 0; i < 4; i++) g.fillRect(x - face * (8 + ((t * 30 + i * 5) % 8)), y - 3 - ((t * 40 + i * 7) % 6), 2, 2); }
  g.fillStyle = d.dark; g.fillRect(bx + 1, y - 3, 2, 3 - leg); g.fillRect(bx + w - 3, y - 3, 2, 2 + leg); g.fillStyle = d.body; g.fillRect(bx + 3, y - 3, 2, 2 + leg); g.fillRect(bx + w - 5, y - 3, 2, 3 - leg);
  g.fillStyle = d.body; g.fillRect(bx, by, w, h); g.fillStyle = d.belly; g.fillRect(bx + 2, by + h - 2, w - 4, 2);
  if (big) { g.fillStyle = d.dark; g.fillRect(bx + 3, by, 4, 3); } else { g.fillStyle = '#ffffff'; g.fillRect(bx + 1, by - 1, w - 2, 1); }
  const tx = face > 0 ? bx - 2 : bx + w, wag = Math.round(Math.sin(t * 18)); g.fillStyle = big ? d.body : '#ffffff';
  if (big) { g.fillRect(tx, by - 1 + wag, 2, 3); } else { g.fillRect(tx, by - 2 + wag, 2, 2); g.fillRect(tx + (face > 0 ? -1 : 1), by - 3 + wag, 2, 2); }
  const hx = face > 0 ? bx + w - 3 : bx - (big ? 6 : 5), hy = by - (big ? 5 : 4), hw = big ? 9 : 8;
  g.fillStyle = d.body; g.fillRect(hx, hy, hw, big ? 7 : 6);
  g.fillStyle = d.belly; g.fillRect(face > 0 ? hx + hw - 3 : hx, hy + (big ? 3 : 3), 3 + big, 3);
  g.fillStyle = '#1a1220'; g.fillRect(face > 0 ? hx + hw - 1 : hx, hy + 3, 2, 2); // nose
  g.fillRect(face > 0 ? hx + hw - 4 : hx + 3, hy + 2, 1, 1); // eye
  g.fillStyle = d.ear; if (big) { g.fillRect(face > 0 ? hx + 1 : hx + hw - 4, hy + 1, 3, 6); } else { g.fillRect(face > 0 ? hx + 1 : hx + hw - 3, hy - 2, 2, 4); g.fillRect(face > 0 ? hx + 3 : hx + hw - 5, hy - 2, 2, 3); }
  if (act === 'bark' || act === 'pant') { g.fillStyle = '#ff7a9a'; g.fillRect(face > 0 ? hx + hw - 3 : hx + 2, hy + 6, 2, act === 'bark' ? 1 : 2); }
  g.fillStyle = d.collar; g.fillRect(face > 0 ? hx : hx + hw - 3, hy + (big ? 6 : 5), 3, 2);
  if (big) { g.fillStyle = '#ffe066'; g.fillRect(face > 0 ? hx + 1 : hx + hw - 2, hy + 8, 1, 1); } else { g.fillStyle = '#ffe066'; g.fillRect(face > 0 ? hx + 1 : hx + hw - 2, hy + 7, 1, 1); }
}

export class Companions {
  constructor(sc) {
    this.sc = sc; const app = sc.app, pr = app.progress;
    this.form = lunaForm(sc.opts && sc.opts.ci != null ? sc.opts.ci : (app.cur ? app.cur.ci : 0));
    const cfg = sc.cfg || {}; // Luna is James's cat, not a travel buddy: alive she only shows up at home (cfg.lunaCat), after her goodbye she is the angel
    this.luna = cfg.noLuna || (this.form === 'cat' && !cfg.lunaCat) ? null : { x: 40, y: 40, mode: this.form === 'angel' ? 'float' : 'walk', t: 0, cool: 0, pounceCool: 4, hintCool: 4, tx: 0, ty: 0, face: 1, said: {}, still: 0, ready: false, bubFor: 0 };
    const pick = pr.dogs ? (pr.dogPick ?? 3) : 0;
    this.dogs = sc.host ? DOG_PICKS[pick].map((k, i) => ({ k, x: 0, y: 0, vx: 0, face: 1, act: 'run', cool: 3 + i * 2, tgt: null, slot: i, t: 0 })) : [];
    this.placed = false; this.say = []; this.remote = null;
  }
  get on() { return !!this.luna || this.dogs.length > 0 || !!this.remote; }
  toastOnce(key, text) { if (this.luna && this.luna.said[key]) return; if (this.luna) this.luna.said[key] = 1; this.sc.app.toast([{ who: 'narr', text }]); }
  onceEver(key, text) { const pr = this.sc.app.progress; pr.tips = pr.tips || {}; if (pr.tips[key]) return; pr.tips[key] = 1; this.sc.app.toast([{ who: 'narr', text }]); }
  bubble(x, y, text, col) { this.say.push({ x, y, text, col, t: 1.2 }); }
  ground(x, y) { // snap a dog to the floor under (x,y) using the level solid test
    const sc = this.sc, tx = Math.floor(x / 16); for (let ty = Math.max(0, Math.floor((y - 20) / 16)); ty < Math.floor((y + 96) / 16); ty++) { const v = sc.tileAt(tx, ty); if (v === 1 || v === 2) return ty * 16; } return y;
  }
  step(dt) {
    const sc = this.sc, ps = sc.players.filter(p => p.state !== 'exit'); if (!ps.length) return;
    const mx = ps.reduce((a, p) => a + p.x, 0) / ps.length, my = Math.min(...ps.map(p => p.y));
    if (!this.placed) { this.placed = true; if (this.luna) { this.luna.x = mx - 30 < 40 ? mx + 28 : mx - 30; this.luna.y = this.form === 'angel' ? my - 40 : this.ground(this.luna.x, ps[0].y); } for (const d of this.dogs) { d.x = mx - 16 - d.slot * 14; d.y = ps[0].y; } }
    this.say = this.say.filter(s => (s.t -= dt) > 0);
    if (this.luna) this.stepLuna(dt, ps, mx, my);
    for (const d of this.dogs) this.stepDog(d, dt, ps);
  }
  stepLuna(dt, ps, mx, my) { if (this.form === 'cat') this.stepCat(dt, ps, mx); else this.stepAngel(dt, ps, mx, my); }
  // ---- alive Luna: a real little cat on the ground. Gravity, her own floor under her own paws, hops up ledges,
  // leaps small gaps, waits at big ones, loafs when you stop, pounces on small pests, slow-blinks when you tap her.
  catFloor(x, y0, y1) { // first solid/one-way tile top crossed going from y0 down to y1 at column x (null if none)
    const sc = this.sc, tx = Math.floor(x / 16); for (let ty = Math.floor(y0 / 16); ty <= Math.floor(y1 / 16); ty++) { const v = sc.tileAt(tx, ty); if (v === 1 || v === 2 || sc.solidTile(tx, ty)) { const top = ty * 16; if (top >= y0 - 0.5) return top; } } return null;
  }
  catSolid(x, y) { return this.sc.solidTile(Math.floor(x / 16), Math.floor(y / 16)); }
  stepCat(dt, ps, mx) {
    const L = this.luna, sc = this.sc; L.t += dt; L.pounceCool -= dt; L.blink = Math.max(0, (L.blink || 0) - dt); L.vy = L.vy || 0; L.vx = L.vx || 0;
    const okP = ps.filter(p => p.state === 'ok'); const pool = okP.length ? okP : ps;
    const fav = sc.cfg && sc.cfg.lunaFollow ? pool.find(p => (p.char || '').startsWith(sc.cfg.lunaFollow)) : null; // by the Deli years she follows Sarah around
    const lead = fav || pool.reduce((a, p) => (Math.abs(p.x - L.x) < Math.abs(a.x - L.x) ? p : a), pool[0]);
    const moving = ps.some(p => Math.abs(p.vx || 0) > 8 || !p.onGround); L.still = moving ? 0 : L.still + dt;
    const G = 900; let want = 0, sp = 95;
    // catch-up: never float, never glide; if she is hopelessly behind (pits, movers, teleports) she pads in from off-screen
    L.airT = L.onG ? 0 : (L.airT || 0) + dt;
    const lost = L.y > sc.L.H * 16 + 32 || Math.abs(L.x - lead.x) > 240 || (L.stuckT || 0) > 3.5 || (L.airT > 1.1 && L.y > lead.y + 40);
    if (lost && lead.onGround) { L.x = lead.x - (lead.face || 1) * 18; L.y = lead.y; L.vy = 0; L.vx = 0; L.onG = true; L.stuckT = 0; L.airT = 0; sc.fx.burst('poof', L.x, L.y - 4); }
    if (L.mode === 'pounce') {
      L.timer -= dt; const e = L.target;
      if (!e || !e.alive || L.timer <= 0) { L.mode = 'walk'; L.target = null; }
      else { const dx = e.x - L.x; L.face = dx >= 0 ? 1 : -1; want = Math.sign(dx); sp = 210; L.moving = true;
        if (L.onG && Math.abs(dx) < 34 && Math.abs(dx) > 10) { L.vy = -200; L.vx = Math.sign(dx) * 170; L.onG = false; }
        if (Math.abs(dx) < 9 && Math.abs(e.y - L.y) < 20) { sc.applyHit(e.id, 'stomp'); sc.fx.burst('sparkle', e.x, e.y - 6); this.bubble(L.x, L.y - 16, 'MRRROW!', '#fff4c0'); Audio.sfx('meow'); Audio.sfx('stomp'); this.onceEver('lunapounce', 'Luna pounced first! Small cat, big heart.'); L.mode = 'walk'; L.target = null; L.pounceCool = 7; sc.stats.lunaPounces = (sc.stats.lunaPounces || 0) + 1; } }
    } else {
      if (L.pounceCool <= 0 && L.onG) { const e = sc.enemies.find(e => e.alive && SMALL_PESTS.has(e.type) && Math.abs(e.x - L.x) < 110 && Math.abs(e.y - L.y) < 24 && ps.some(p => p.state === 'ok' && Math.abs(p.x - e.x) < 150)); if (e) { L.mode = 'pounce'; L.target = e; L.timer = 1.6; } }
      if (L.mode !== 'pounce') {
        let tx = lead.x - (lead.face || 1) * (20 + Math.sin(L.t * 0.5) * 5); if (tx < 40) tx = lead.x + 24;
        const dx = tx - L.x, far = Math.abs(dx) > 70;
        if (L.still > 1.6 && Math.abs(dx) < 40 && L.onG) { L.mode = L.still > 9 ? 'curl' : L.still > 5.5 ? 'lick' : 'loaf'; L.moving = false; }
        else { L.mode = 'walk'; sp = far ? 150 : 90; if (Math.abs(dx) > 5) { want = Math.sign(dx); L.face = want; } }
        // hop up to a friend standing on a ledge right above her (cats jump; they don't levitate)
        if (L.onG && lead.onGround && lead.y < L.y - 14 && Math.abs(lead.x - L.x) < 40) { const h = L.y - lead.y + 8; L.vy = -Math.min(470, Math.sqrt(2 * G * h)); L.vx = Math.sign(lead.x - L.x || 1) * 60; L.onG = false; /* Luna jumps silently too (Jim t181u) */ }
      }
    }
    L.moving = false;
    if (L.onG && want) {
      const nx = L.x + want * Math.min(sp * dt, 999);
      if (this.catSolid(nx + want * 4, L.y - 5)) { // wall: hop it if there's a ledge within 3 tiles
        let top = null; for (let k = 1; k <= 3; k++) { const yy = L.y - k * 16; if (!this.catSolid(nx + want * 4, yy - 5)) { top = Math.floor((yy - 5) / 16) * 16 + 16; break; } }
        if (top != null) { L.vy = -Math.min(470, Math.sqrt(2 * G * (L.y - top + 10))); L.vx = want * 70; L.onG = false; } else L.stuckT = (L.stuckT || 0) + dt;
      } else if (this.catFloor(nx, L.y, L.y + 40) == null && !(lead.y > L.y + 6)) { // ledge edge: leap a small gap, else wait (sit) for them
        let land = null; for (let d = 16; d <= 52; d += 6) { const f = this.catFloor(L.x + want * d, L.y - 18, L.y + 18); if (f != null) { land = d; break; } }
        if (land != null && Math.abs(lead.x - L.x) > 24) { L.vy = -240; L.vx = want * Math.min(200, land * 3.6); L.onG = false; } else { L.mode = 'loaf'; L.stuckT = (L.stuckT || 0) + dt * 0.5; }
      } else { L.x = nx; L.moving = true; L.stuckT = 0; }
    }
    // gravity + landing on her OWN floor (not the lead's)
    if (!L.onG) {
      L.vy = Math.min(420, L.vy + G * dt); const nx = L.x + L.vx * dt; if (!this.catSolid(nx + Math.sign(L.vx) * 3, L.y - 5)) L.x = nx; else L.vx = 0;
      const ny = L.y + L.vy * dt;
      if (L.vy >= 0) { const f = this.catFloor(L.x, L.y, ny); if (f != null) { L.y = f; L.vy = 0; L.vx = 0; L.onG = true; } else L.y = ny; } else L.y = ny;
      L.moving = true;
    } else { const f = this.catFloor(L.x, L.y - 2, L.y + 3); if (f == null) L.onG = false; else L.y = f; }
    L.hop = 0;
  }
  // tap the living Luna: she slow-blinks back (cat for "I love you") and purrs
  catTap(x, y) { const L = this.luna; if (!L || this.form !== 'cat') return false; if (Math.hypot(x - L.x, y - (L.y - 5)) > 18) return false; L.blink = 1.1; this.sc.fx.burst('hearts', L.x, L.y - 12); Audio.sfx('purr'); if (L.mode === 'walk' && L.onG) L.still = Math.max(L.still, 2); this.onceEver('lunablink', 'Luna slow-blinked back. In cat, that means I love you.'); return true; }

  // ---- angel Luna: floats beside the team; when a friend goes down she glows and waits for a tap
  stepAngel(dt, ps, mx, my) {
    const L = this.luna, sc = this.sc; L.t += dt; L.cool = Math.max(0, L.cool - dt); L.hintCool -= dt;
    const down = sc.players.find(p => p.state === 'bubble' && this.activeSlot(p.slot));
    if (down) down.bubT = (down.bubT || 0) + dt; for (const p of sc.players) if (p.state !== 'bubble') p.bubT = 0;
    L.ready = !!down && L.cool <= 0; L.bubFor = down ? down.slot : -1;
    let tx = mx - 28 * (ps[0].face || 1) + Math.sin(L.t * 0.9) * 10, ty = my - 38 + Math.sin(L.t * 1.7) * 5;
    if (down) { tx = Math.max(44, down.x + (down.face || 1) * -4); ty = Math.max(52, down.y - 42 + Math.sin(L.t * 3) * 2); if (L.mode !== 'revive') L.mode = 'beckon'; if (!L.said.beckon) { L.said.beckon = 1; this.onceEver('lunatap', 'Luna is an angel now. When a friend goes down, TAP her glowing halo to bring them back.'); } }
    else if (L.mode === 'beckon') L.mode = 'float';
    if (L.mode === 'revive' && L.reviveWho) { L.tx = L.reviveWho.x; L.ty = L.reviveWho.y - 14; }
    if (L.mode === 'hint' || L.mode === 'revive') { tx = L.tx; ty = L.ty; L.timer -= dt; if (L.timer <= 0) { if (L.mode === 'revive' && !L.did && L.reviveWho) { L.did = true; this.finishRevive(L.reviveWho); } L.mode = 'float'; } }
    if (L.mode === 'float' && L.hintCool <= 0) { // hint: flies over to the chapter artifact when it is close but not taken
      L.hintCool = 18; const a = sc.L.artifacts[0];
      if (a && !sc.collected.has('a') && Math.abs(a.x - mx) < 320) { L.mode = 'hint'; L.tx = a.x; L.ty = a.y - 18; L.timer = 3.2; this.toastOnce('hint', 'Luna is circling something up ahead...'); }
    }
    if (L.mode === 'revive') { const p = L.reviveWho; if (p && Math.hypot(L.x - p.x, L.y - (p.y - 14)) < 10 && !L.did) { L.did = true; this.finishRevive(p); } }
    const k = Math.min(1, dt * (L.mode === 'revive' ? 12 : L.mode === 'beckon' ? 6 : L.mode === 'float' ? 2.2 : 4)); const nx = L.x + (tx - L.x) * k; if (Math.abs(nx - L.x) > 0.05) L.face = nx > L.x ? 1 : -1; L.x = nx; L.y += (ty - L.y) * k;
  }
  activeSlot(slot) { const sc = this.sc; return !(sc.app.mode === 'online' && !Net.peer && slot === 1); }
  // a TAP on angel Luna (from this phone on the host, or sent by the guest): revive the friend who is down
  lunaTap(slot) {
    const L = this.luna, sc = this.sc; if (this.form !== 'angel' || !L || L.cool > 0 || L.mode === 'revive') return false;
    const downs = sc.players.filter(p => p.state === 'bubble'); if (!downs.length) return false;
    const p = downs.find(q => q.slot === slot) || downs[0];
    L.mode = 'revive'; L.reviveWho = p; L.did = false; L.timer = 1.2; L.tx = p.x; L.ty = p.y - 14; L.cool = LUNA_REVIVE_CD; L.ready = false; Audio.sfx('sparkle'); return true;
  }
  finishRevive(p) {
    const sc = this.sc, L = this.luna; if (p.state !== 'bubble') return;
    sc.revive(p); sc.fx.burst('hearts', p.x, p.y - 12); sc.fx.burst('sparkle', p.x, p.y - 14); this.bubble(L.x, L.y - 16, 'mrrp!', '#fff4c0'); sc.stats.lunaRevives = (sc.stats.lunaRevives || 0) + 1;
    this.onceEver('lunafirst', 'A soft glow, a tiny halo... Luna nudged ' + (p.char && p.char.startsWith('sarah') ? 'Sarah' : 'James') + ' back up. She needs a moment to rest before she can do it again.');
    if (sc.app.lunaRevived) sc.app.lunaRevived(p);
  }
  // each phone: look at fresh touches/keys, and if angel Luna is waiting for a tap and it lands on her, ask the host to revive
  tapCheck() {
    const sc = this.sc, downs = Input.downs.splice(0), v = this.view();
    if (v.luna && v.form === 'cat' && downs.length) { for (const d of downs) { const wx = d.x + sc.cam.x, wy = d.y + sc.cam.y; if (Math.hypot(wx - v.luna[0], wy - (v.luna[1] - 5)) < 18) { if (sc.host) this.catTap(wx, wy); else { Net.send({ t: 'ev', e: 'catblink', x: Math.round(wx), y: Math.round(wy) }); Audio.sfx('purr'); } break; } } }
    if (!v.luna || v.form !== 'angel' || !v.ready) { Input.pressedKeys.delete('KeyV'); return; }
    let hit = Input.pressedKeys.has('KeyV'); const cx = sc.cam.x, cy = sc.cam.y;
    const lx = v.luna[0] - cx, ly = v.luna[1] - cy - 6;
    for (const d of downs) if (Math.hypot(d.x - lx, d.y - ly) < 30) hit = true;
    if (!hit) return;
    const mine = sc.app.mode === 'online' ? (Net.isHost ? 0 : 1) : (sc.ctrl || 0);
    if (sc.host) this.lunaTap(mine); else { Net.send({ t: 'ev', e: 'lunatap' }); if (this.remote && this.remote[0]) this.remote[0][5] = 0; }
  }
  stepDog(d, dt, ps) {
    const sc = this.sc; d.t += dt; d.cool -= dt;
    const owner = ps[d.slot % ps.length].state === 'ok' ? ps[d.slot % ps.length] : ps[0];
    let tx = owner.x - (owner.face || 1) * (16 + d.slot * 12), act = 'run';
    const D = DOGS[d.k];
    if (d.k === 'fredrick') { // digger: trots to a nearby uncollected gem, digs, the team gets it
      if (!d.tgt && d.cool <= 0) { d.cool = 6; const g = sc.L.gems.filter(g => !sc.collected.has(g.id) && Math.abs(g.x - d.x) < 140 && g.y > d.y - 60).sort((a, b) => Math.abs(a.x - d.x) - Math.abs(b.x - d.x))[0]; if (g) { d.tgt = g; d.dig = 0; this.bubble(d.x, d.y - 18, 'sniff sniff', '#f2dcb4'); } }
      if (d.tgt) { if (sc.collected.has(d.tgt.id)) d.tgt = null; else { tx = d.tgt.x; if (Math.abs(d.x - tx) < 6) { act = 'dig'; d.dig += dt; if (d.dig > 0.8) { sc.onEvent({ e: 'gem', id: d.tgt.id }, true); sc.fx.burst('sparkle', d.tgt.x, d.tgt.y); Audio.sfx('gem'); this.bubble(d.x, d.y - 18, 'dug it up!', '#ffe066'); this.toastOnce('fred', 'Fredrick dug up a gem! Good boy.'); d.tgt = null; } } } }
    } else { // Levi: barks to stun, fetches hearts for whoever is hurt
      const near = sc.enemies.filter(e => e.alive && Math.abs(e.x - d.x) < 72 && Math.abs(e.y - d.y) < 34);
      if (near.length && d.cool <= 0) { d.cool = 5; d.barkT = 0.5; for (const e of near) { e.stun = 2.2; } this.bubble(d.x, d.y - 18, 'WOOF!', '#7ab8ff'); Audio.sfx('stomp'); this.toastOnce('levi', 'Levi barked! Enemies are dizzy for a moment.'); }
      const hurt = ps.filter(p => p.state === 'ok' && p.hp < p.max).sort((a, b) => a.hp - b.hp)[0];
      if (hurt && !d.tgt) { const h = sc.L.hearts.find(h => !sc.collected.has('h' + h.id) && Math.abs(h.x - d.x) < 200 && h.y > d.y - 50); if (h) { d.tgt = h; d.carry = false; } }
      if (d.tgt) { if (!d.carry) { tx = d.tgt.x; if (sc.collected.has('h' + d.tgt.id)) d.tgt = null; else if (Math.abs(d.x - tx) < 6) { d.carry = true; sc.collected.add('h' + d.tgt.id); sc.gcVer++; this.bubble(d.x, d.y - 18, 'fetch!', '#ff8aa8'); } }
        else { const p = hurt || owner; tx = p.x; if (Math.abs(d.x - p.x) < 10) { d.tgt = null; d.carry = false; if (sc.owns(p.slot)) p.hp = Math.min(p.max, p.hp + 1); else Net.send({ t: 'ev', e: 'heal' }); sc.fx.burst('hearts', p.x, p.y - 10); Audio.sfx('heart'); this.toastOnce('levifetch', 'Levi fetched a heart! Who is a good boy?'); } } }
      if (d.barkT > 0) { d.barkT -= dt; act = 'bark'; }
    }
    const dx = tx - d.x, sp = Math.abs(dx) > 60 ? 170 : 110;
    if (Math.abs(dx) > 4) { d.x += Math.sign(dx) * Math.min(Math.abs(dx), sp * dt); d.face = Math.sign(dx); d.moving = true; } else d.moving = false;
    if (Math.abs(d.x - owner.x) > 220) { d.x = owner.x - 14; d.y = owner.y; } // teleport catch-up through pits
    const gy = this.ground(d.x, Math.min(d.y, owner.y)); d.y += (gy - d.y) * Math.min(1, dt * 12);
    if (act === 'run' && !d.moving) act = 'pant'; d.act = act;
  }
  pack() { const L = this.luna; return [L ? [Math.round(L.x), Math.round(L.y), L.face, (this.form !== 'angel' && L.mode === 'lick') ? 'k' : L.mode[0], this.form === 'angel' ? 1 : 0, L.ready ? 1 : 0, Math.round(L.cool * 10), L.moving ? 1 : 0, Math.round(L.hop || 0), Math.round((L.blink || 0) * 10)] : 0, this.dogs.map(d => [d.k[0], Math.round(d.x), Math.round(d.y), d.face, d.act[0], d.moving ? 1 : 0]), this.say.map(s => [Math.round(s.x), Math.round(s.y), s.text, s.col])]; }
  unpack(a) { if (!a) return; this.remote = a; this.say = (a[2] || []).map(s => ({ x: s[0], y: s[1], text: s[2], col: s[3], t: 1 })); }
  lights() { const out = []; const L = this.view(); if (L.luna && L.form === 'angel') out.push([L.luna[0], L.luna[1] - 4, L.ready ? 78 : 56]); return out; }
  view() {
    if (this.sc.host) { const L = this.luna; return { luna: L ? [L.x, L.y, L.face, L.mode[0]] : null, form: this.form, ready: !!(L && L.ready), cd: L ? L.cool : 0, moving: !!(L && L.moving), hop: L ? L.hop || 0 : 0, blink: L ? L.blink || 0 : 0, mode: L ? L.mode : '', dogs: this.dogs.map(d => [d.k, d.x, d.y, d.face, d.act, d.moving]) }; }
    const a = this.remote || [0, []]; const AK = { r: 'run', d: 'dig', b: 'bark', p: 'pant' }; const l = a[0];
    const MK = { w: 'walk', p: 'pounce', s: 'sit', l: 'loaf', k: 'lick', c: 'curl' };
    return { luna: l || null, form: l && l[4] ? 'angel' : 'cat', ready: !!(l && l[5]), cd: l ? (l[6] || 0) / 10 : 0, moving: !!(l && l[7]), hop: l ? l[8] || 0 : 0, blink: l ? (l[9] || 0) / 10 : 0, mode: l ? (l[4] ? l[3] : MK[l[3]] || 'walk') : '', dogs: (a[1] || []).map(d => [d[0] === 'f' ? 'fredrick' : 'levi', d[1], d[2], d[3], AK[d[4]] || 'run', !!d[5]]) };
  }
  draw(g, cx, cy, t) {
    const v = this.view();
    if (v.luna) {
      const [x, y, f] = v.luna;
      if (v.form === 'cat') { drawLunaCat(g, x - cx, y - cy, t, f, v.mode === 'beckon' ? 'loaf' : v.mode, v.moving, v.blink || 0); }
      else {
        if (v.ready) { // glowing, tappable: pulsing halo ring + prompt
          const pu = 0.5 + 0.5 * Math.sin(t * 8), sx = Math.round(x - cx), sy = Math.round(y - cy - 6);
          g.globalAlpha = 0.28 + pu * 0.25; g.fillStyle = '#fff4c0'; g.beginPath(); g.arc(sx, sy, 17 + pu * 3, 0, 7); g.fill(); g.globalAlpha = 0.9; g.strokeStyle = '#ffe680'; g.lineWidth = 1; g.beginPath(); g.arc(sx, sy, 15 + pu * 4, 0, 7); g.stroke(); g.globalAlpha = 1;
        }
        drawLuna(g, x - cx, y - cy, t, f, 1);
        if (Math.random() < 0.3) { g.fillStyle = '#fff4c0'; g.globalAlpha = 0.6; g.fillRect(Math.round(x - cx - f * 6 + Math.random() * 4), Math.round(y - cy + Math.random() * 6), 1, 1); g.globalAlpha = 1; }
        if (v.ready) drawText(g, 'TAP LUNA!', Math.round(x - cx), Math.round(y - cy) - 26, Math.floor(t * 4) % 2 ? '#ffffff' : '#ffe680', { align: 'center', outline: '#1a1220' });
        else if (v.cd > 0.05 && this.sc.players.some(p => p.state === 'bubble')) drawText(g, 'Luna rests ' + Math.ceil(v.cd) + 's', Math.round(x - cx), Math.round(y - cy) - 24, '#c8d0ff', { align: 'center', outline: '#1a1220' });
      }
    }
    for (const [k, x, y, f, act, mv] of v.dogs) { drawDog(g, k, x - cx, y - cy, t, f, act, mv); if (this.sc.t < 5) drawText(g, DOGS[k].name, Math.round(x - cx), Math.round(y - cy) - 24, DOGS[k].collar, { align: 'center', outline: '#1a1220' }); }
    for (const s of this.say) drawText(g, s.text, Math.round(s.x - cx), Math.round(s.y - cy - (1.2 - s.t) * 10), s.col, { align: 'center', outline: '#1a1220' });
  }
}
