// Deterministic level builder: stitches authored chunks into a level (identical on both phones).
import { CHUNKS } from './chunks.js';
import { rng, hashStr } from './util.js';
import { DECOR, DECOR_BG } from './art.js';
export const LH = 15; // level height in tiles
export const TILE = { EMPTY: 0, SOLID: 1, PLANK: 2, LADDER: 3, SPIKE: 4, WATER: 5 };

function pickWeighted(r, mix) { let tot = 0; for (const k in mix) tot += mix[k]; let v = r() * tot; for (const k in mix) { v -= mix[k]; if (v <= 0) return k; } return Object.keys(mix)[0]; }
const BY_TAG = {};
for (const [k, c] of Object.entries(CHUNKS)) (BY_TAG[c.tag] = BY_TAG[c.tag] || []).push(k);

export function planLevel(id, cfg) {
  const r = rng(hashStr(id) + 1);
  if (cfg.chunks) return ['start', ...cfg.chunks, 'artifactledge', 'exit'];
  const seq = ['start'];
  const sig = [...(cfg.sig || [])];
  const n = cfg.len || 10;
  const mid = [];
  for (let i = 0; i < n; i++) {
    let tag = pickWeighted(r, cfg.mix || { flow: 1 });
    let pool = BY_TAG[tag] || BY_TAG.flow; let k;
    let tries = 0; do { k = r.pick(pool); tries++; } while ((mid[mid.length - 1] === k || (tag !== 'flow' && mid.includes(k) && tries < 6)) && tries < 12);
    mid.push(k);
  }
  // place signature chunks at even intervals
  sig.forEach((s, i) => { const pos = Math.min(mid.length - 1, Math.floor((i + 0.6) * mid.length / sig.length)); mid.splice(pos, 0, s); });
  if (cfg.tutorial) mid.splice(0, 0, 'meadow', 'steps');
  if (cfg.npc) mid.splice(2, 0, 'npc');
  if (cfg.artifact) mid.splice(Math.floor(mid.length * 0.55), 0, cfg.secret ? 'secretalcove' : 'artifactledge');
  if (cfg.secret && cfg.artifact) mid.splice(Math.floor(mid.length * 0.8), 0, 'artifactledge');
  // explore pockets for the level's two keepsakes: one early, one late (alternating shapes so levels feel different)
  if (cfg.keeps && cfg.keeps.length) { const h = hashStr(id); mid.splice(Math.floor(mid.length * 0.3), 0, h % 2 ? 'loft' : 'overlook'); if (cfg.keeps.length > 1) mid.splice(Math.floor(mid.length * 0.78), 0, h % 3 ? 'hollow' : (h % 2 ? 'overlook' : 'loft')); }
  // checkpoints every ~4 chunks; one becomes a Puerta Vallarta stop
  const out = []; let since = 0; let cpCount = 0;
  const totalCps = Math.floor(mid.length / 4);
  for (const k of mid) { out.push(k); since++; if (since >= 4) { cpCount++; out.push(cfg.pv && cpCount === Math.ceil(totalCps / 2) ? 'pvstop' : 'checkpoint'); since = 0; } }
  if (cfg.pvEnd) out.push('pvstop');
  return [...seq, ...out, 'exit'];
}

export function buildLevel(id, cfg, seqOverride) {
  const seq = seqOverride || planLevel(id, cfg);
  const r = rng(hashStr(id) + 77);
  let W = 0; for (const k of seq) W += CHUNKS[k].rows[0].length;
  W += 2;
  const H = LH;
  const tiles = new Uint8Array(W * H);
  const L = { id, W, H, tiles, seq, doors: [], plates: [], buttons: [], crates: [], springs: [], crumbles: [], movers: [], enemies: [], gems: [], hearts: [], artifacts: [], keeps: [], checkpoints: [], pvs: [], npcs: [], secrets: [], signs: [], exits: [], spawn: [], decor: [], appear: [], ice: [], ropes: [], vents: [], cur: [], spots: [], tdoors: [], frag: [], parcels: [], locks: [], calls: [], soil: [], vines: [], seeds: [], pools: [], windows: [] };
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) tiles[y * W + x] = v; };
  // left wall
  for (let y = 0; y < H; y++) set(0, y, 1);
  let ox = 1; let gemId = 0, entId = 0, seedId = 0; const usedKeeps = new Set(); let artPlaced = false; let keepI = 0;
  seq.forEach((key, ci) => {
    const ch = CHUNKS[key]; const rows = ch.rows; const cw = rows[0].length; const oy = H - rows.length;
    for (let x = 0; x < cw; x++) if (rows[0][x] === '#') for (let y = 0; y < oy; y++) set(ox + x, y, 1);
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < cw; i++) {
      const c = rows[j][i], X = ox + i, Y = oy + j, px = X * 16, py = Y * 16;
      const gq = 'q' + ci, gr = 'r' + ci, gp = 'p' + ci;
      switch (c) {
        case '#': set(X, Y, 1); break;
        case '=': set(X, Y, 2); break;
        case 'H': set(X, Y, 3); break;
        case '^': set(X, Y, 4); break;
        case '~': set(X, Y, 5); break;
        case 'g': L.gems.push({ id: gemId++, x: px + 8, y: py + 8 }); break;
        case 'h': L.hearts.push({ id: gemId++, x: px + 8, y: py + 8 }); break;
        case 'a': if (!artPlaced && cfg.artifact) { L.artifacts.push({ id: cfg.artifact, x: px + 8, y: py + 8 }); artPlaced = true; } else L.gems.push({ id: gemId++, x: px + 8, y: py + 8 }); break;
        case 'o': { // keepsake slot: a chunk can ask for a kind (cap perch / tie nook / jewel nook); plain slots take the next regular keepsake
          const KIND = { cap: /^m3\d\d$/, tie: /^t3/, jewel: /^j3/ }, special = (id) => Object.values(KIND).some(re => re.test(id));
          const pool = (cfg.keeps || []).filter(id => !usedKeeps.has(id)); const want = ch.keepKind ? pool.find(id => KIND[ch.keepKind].test(id)) : (pool.find(id => !special(id)) || pool[0]);
          if (want) { usedKeeps.add(want); L.keeps.push({ id: want, x: px + 8, y: py + 8 }); } else L.gems.push({ id: gemId++, x: px + 8, y: py + 8 }); break; }
        case 'e': case 'f': case 'j': case 'k': if (cfg.hub || (cfg.en && !cfg.en.length)) break; { const slot = 'efjk'.indexOf(c); L.enemies.push({ id: entId++, type: (cfg.en || ['critter', 'bee', 'frog', 'critter'])[slot], x: px + 8, y: py + 16 }); break; }
        case 'P': L.plates.push({ x: px, y: py + 12, g: gp }); break;
        case 'D': L.doors.push({ x: X, y: Y, g: gp }); break;
        case 'Q': L.buttons.push({ x: px, y: py + 10, g: gq, ci }); break;
        case 'R': L.buttons.push({ x: px, y: py + 10, g: gr, ci }); break;
        case 'd': L.doors.push({ x: X, y: Y, g: gq, latch: true }); break;
        case 'r': L.doors.push({ x: X, y: Y, g: gr, latch: true }); break;
        case 'w': L.appear.push({ x: X, y: Y, g: gq }); break;
        case 'B': L.crates.push({ id: entId++, x: px, y: py, heavy: true }); break;
        case 'c': L.crates.push({ id: entId++, x: px, y: py, heavy: false }); break;
        case 'Z': L.springs.push({ x: px, y: py + 8 }); break;
        case 'x': L.crumbles.push({ x: X, y: Y }); break;
        case 'm': L.movers.push({ x: px, y: py, w: 48, dx: 7 * 16, dy: 0, ph: (X * 0.37) % 1 }); break;
        case 'M': L.movers.push({ x: px, y: py, w: 48, dx: 0, dy: -5 * 16, ph: 0 }); break;
        case 'K': L.checkpoints.push({ id: L.checkpoints.length + 1, x: px + 8, y: py + 16 }); break;
        case 'V': L.pvs.push({ id: L.pvs.length, x: px + 8, y: py + 16 }); L.checkpoints.push({ id: L.checkpoints.length + 1, x: px + 8, y: py + 16, pv: true }); break;
        case 'N': if (cfg.npc) L.npcs.push({ who: cfg.npc, x: px + 8, y: py + 16 }); break;
        case 'X': if (cfg.secret) L.secrets.push({ room: cfg.secret, x: px + 8, y: py + 16 }); break;
        case 'S': L.signs.push({ x: px + 8, y: py + 16, text: cfg.hub && ch.tag === 'hub' && key === 'plaza' ? 'Explore! ' + (cfg.keeps || []).length + ' keepsakes hide around here.' : cfg.tutorial ? (cfg.buzz ? 'Canal trail. Walk it off. Together.' : 'Farmington Canal Trail. Stick together!') : (ch.sign || (cfg.hub ? 'Keepsakes first. Walk right when you are both ready.' : cfg.name ? cfg.name + '. Reach the flag together.' : 'Stick together.')) }); break;
        case 'E': L.exits.push({ x: px + 8, y: py + 16 }); break;
        case '1': L.spawn[0] = { x: px + 8, y: py + 16 }; break;
        case '2': L.spawn[1] = { x: px + 8, y: py + 16 }; break;
        // path types / teamwork kit (paths.js)
        case 'I': set(X, Y, 1); L.ice.push({ x: X, y: Y }); break;
        case 'i': set(X, Y, 1); L.windows.push({ x: X, y: Y }); break;
        case 'y': L.ropes.push({ x: X, y: Y, g: gp, top: j > 0 && rows[j - 1][i] !== 'y' }); break;
        case 'v': L.vents.push({ x: px + 8, y: py + 16, ph: (i * 0.29) % 1, dir: ch.ventDir || -1 }); break;
        case 'u': L.cur.push({ x: X, y: Y }); break;
        case 'L': L.spots.push({ x: px + 8, y: py + 4, ph: (X * 0.137) % 1 }); break;
        case 'T': L.tdoors.push({ x: X, y: Y, ph: (i * 0.11) % 1 }); break;
        case 'F': L.frag.push({ x: X, y: Y }); break;
        case 'n': L.parcels.push({ x: px + 8, y: py + 16 }); break;
        case 'O': L.locks.push({ x: X, y: Y, g: 'k' + ci }); break;
        case 'C': L.calls.push({ kind: 'C', x: px, y: py + 10, g: gq }); break;
        case 'J': L.calls.push({ kind: 'J', x: px, y: py + 10, g: gq }); break;
        case 'U': L.movers.push({ x: px, y: py, w: 64, dx: (ch.van || 8) * 16, dy: 0, ph: 0, hold: 1.6, van: true }); break;
        case 'Y': L.movers.push({ x: px, y: py, w: 32, dx: 0, dy: 0, ph: 0, pad: true, pool: L.pools.length }); break;
        case 'l': L.soil.push({ x: px + 8, y: py + 16, g: 'v' + ci }); break;
        case 's': L.seeds.push({ id: seedId++, x: px + 8, y: py + 8 }); break;
        case 'z': L.vines.push({ x: X, y: Y, g: 'v' + ci, sx: ox + rows[j].indexOf('z') }); break;
      }
    }
    // extra seeded enemies on open floors of flow / hard chunks (both phones build the same list)
    if (!cfg.hub && !(cfg.en && !cfg.en.length) && (ch.tag === 'flow' || ch.tag === 'hard') && !rows.some(rw => /[efjk]/.test(rw)) && r.int(0, 3) > 0) {
      const tries = [3, 5, 7, 9, 4, 8].map(v => Math.min(cw - 2, v)); const pick = r.int(0, tries.length - 1);
      for (let n = 0; n < tries.length; n++) { const i = tries[(pick + n) % tries.length]; let placed = false;
        for (let j = 1; j < rows.length; j++) { if (rows[j][i] === '#' && rows[j - 1][i] === '.' && (j < 2 || rows[j - 2][i] === '.') && rows[j - 1][i - 1] !== '#' && rows[j - 1][i + 1] !== '#') { const ens = cfg.en || ['critter', 'bee', 'frog', 'critter']; L.enemies.push({ id: entId++, type: ens[r.int(0, ens.length - 1)], x: (ox + i) * 16 + 8, y: (oy + j) * 16 }); placed = true; break; } }
        if (placed) break; }
    }
    if (ch.pool) { const P = ch.pool; L.pools.push({ x0: (ox + P[0]) * 16, x1: (ox + P[1]) * 16, top: (oy + P[2]) * 16, bot: (oy + P[3]) * 16, ph: (ci * 0.23) % 1 }); }
    if (ch.sign && !rows.some(rw => rw.includes('S'))) L.signs.push({ x: (ox + 1) * 16 + 8, y: (H - 2) * 16, text: ch.sign });
    ox += cw;
  });
  for (let y = 0; y < H; y++) set(W - 1, y, 1);
  if (!L.spawn[0]) L.spawn[0] = { x: 40, y: (H - 2) * 16 }; if (!L.spawn[1]) L.spawn[1] = { x: 56, y: (H - 2) * 16 };
  // decor on surfaces (seeded)
  const pool = [...(DECOR[cfg.ts] || DECOR.meadow), ...(DECOR_BG[cfg.bg] || [])];
  const busy = new Set();
  const mark = (x) => { for (let k = -1; k <= 1; k++) busy.add(Math.floor(x / 16) + k); };
  [...L.signs, ...L.npcs, ...L.exits, ...L.checkpoints, ...L.pvs, ...L.secrets].forEach(o => mark(o.x));
  L.pvs.forEach(o => { for (let k = -4; k <= 4; k++) busy.add(Math.floor(o.x / 16) + k); });
  L.plates.forEach(o => mark(o.x)); L.buttons.forEach(o => mark(o.x)); L.springs.forEach(o => mark(o.x));
  for (let x = 2; x < W - 2; x++) {
    if (busy.has(x)) continue;
    for (let y = 1; y < H; y++) {
      if (tiles[y * W + x] === 1 && tiles[(y - 1) * W + x] === 0 && tiles[y * W + x - 1] === 1 && tiles[y * W + x + 1] === 1) {
        if (r() < 0.32) L.decor.push({ name: r.pick(pool), x: x * 16 + r.int(0, 6), y: y * 16, seed: r.int(1, 1e6) });
        break;
      }
    }
  }
  return L;
}

// Boss arenas: one wide room with some ledges
export function buildArena(id, cfg) {
  const rows = {
    pigeon: ['..............................', '..............................', '..............................', '..............................', '....======............======..', '..............................', '..............................', '..........========............', '..............................', '..............................', '..............................', '..............................', '..............................', '##############################', '##############################'],
    paranoia: ['..............................', '..............................', '..............................', '..............................', '..............................', '..............................', '......====..........====......', '..............................', '..............................', '..............................', '..............................', '..............................', '..............................', '##############################', '##############################'],
    kingpin: ['#............................#', '#............................#', '#............................#', '#............................#', '#............................#', '#....====............====....#', '#............................#', '#............................#', '#............................#', '#............................#', '#............................#', '#............................#', '#............................#', '##############################', '##############################'],
    weight: ['..............................', '..............................', '..............................', '..............................', '..............................', '...====..............====.....', '..............................', '..............................', '.........====....====.........', '..............................', '..............................', '..............................', '..............................', '##############################', '##############################'],
    storm: ['..............................', '..............................', '..............................', '.....====..........====.......', '..............................', '..............................', '...........======.............', '..............................', '..............................', '..====..................====..', '..............................', '..............................', '..............................', '##############################', '##############################'],
    david: ['#............................#', '#............................#', '#............................#', '#............................#', '#............................#', '#............................#', '#............................#', '#.........======.............#', '#............................#', '#............................#', '#.=====......................#', '#............................#', '#............................#', '##############################', '##############################'],
    collapse: ['..............................', '..............................', '..............................', '..............................', '..............................', '..............................', '..====...............====.....', '..............................', '..............................', '..............................', '..............................', '..............................', '..............................', '##############################', '##############################'],
  }[id];
  const fake = { tag: 'arena', rows };
  CHUNKS['arena_' + id] = fake;
  const L = buildLevel('boss-' + id, { ...cfg, en: [] }, ['arena_' + id]);
  L.spawn = [{ x: 4 * 16, y: 13 * 16 }, { x: 6 * 16, y: 13 * 16 }];
  L.decor = L.decor.filter((d, i) => i % 2 === 0);
  return L;
}
