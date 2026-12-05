// Static reachability check: from spawn, using the co-op move set, can we reach the exit, every artifact, every secret door and the gems?
// Moves: walk, fall, jump (up to UP tiles high, 3 tiles across), ladders; doors/bridges/crumbles count as passable/solid as co-op allows.
import { buildLevel, buildArena } from '../public/js/levelgen.js';
import { LEVELS, SECRETS, CHALLENGES } from '../public/js/campaign.js';
const UP = +(process.argv[2] || 7);
export const results = {};
function check(id, cfg) {
  const L = buildLevel(id, cfg, cfg.chunks ? ['start', ...cfg.chunks, 'artifactledge', 'exit'] : null); const { W, H, tiles } = L;
  const solidSet = new Set(); L.appear.forEach(a => solidSet.add(a.x + ',' + a.y));
  L.crumbles.forEach(c => solidSet.add(c.x + ',' + c.y));
  (L.frag || []).forEach(c => solidSet.add(c.x + ',' + c.y)); (L.vines || []).forEach(c => solidSet.add(c.x + ',' + c.y)); // fragile boards hold one at a time; vine bridges once planted
  L.movers.forEach(m => { const steps = Math.round(Math.max(Math.abs(m.dx), Math.abs(m.dy)) / 16); for (let st = 0; st <= steps; st++) for (let k = 0; k < 3; k++) solidSet.add((Math.floor((m.x + m.dx * st / Math.max(1, steps)) / 16) + k) + ',' + Math.floor((m.y + m.dy * st / Math.max(1, steps)) / 16)); for (let k = 0; k < 3; k++) solidSet.add((Math.floor(m.x / 16) + k) + ',' + Math.floor(m.y / 16)); if (m.dx) for (let k = 0; k < 3; k++) solidSet.add((Math.floor((m.x + m.dx) / 16) + k) + ',' + Math.floor(m.y / 16)); if (m.dy) for (let k = 0; k < 3; k++) solidSet.add((Math.floor(m.x / 16) + k) + ',' + Math.floor((m.y + m.dy) / 16)); });
  L.crates.forEach(c => solidSet.add(Math.floor(c.x / 16) + ',' + Math.floor(c.y / 16)));
  L.springs.forEach(s => solidSet.add(Math.floor(s.x / 16) + ',' + (Math.floor(s.y / 16) + 1)));
  const t = (x, y) => (x < 0 || x >= W) ? 1 : y < 0 ? 0 : y >= H ? 0 : tiles[y * W + x];
  const blocks = (x, y) => t(x, y) === 1;                 // doors are openable, so not blocking
  const stand = (x, y) => !blocks(x, y) && t(x, y) !== 4 && y < H - 0 && (blocks(x, y + 1) || t(x, y + 1) === 2 || t(x, y) === 3 || t(x, y + 1) === 3 || solidSet.has(x + ',' + (y + 1)));
  const springAt = (x, y) => L.springs.some(s => Math.floor(s.x / 16) === x && Math.floor(s.y / 16) === y);
  const sp = L.spawn[0]; const sx = Math.floor(sp.x / 16), sy = Math.floor((sp.y - 1) / 16);
  const ex = L.exits[0]; if (!ex) return 'no exit'; const gx = Math.floor(ex.x / 16), gy = Math.floor((ex.y - 1) / 16);
  const seen = new Set([sx + ',' + sy]); const q = [[sx, sy]]; let far = sx;
  const colClear = (x, y0, y1) => { for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) if (blocks(x, y)) return false; return true; };
  while (q.length) {
    const [x, y] = q.shift(); far = Math.max(far, x);
    const push = (nx, ny) => { const k = nx + ',' + ny; if (!seen.has(k) && nx > 0 && nx < W - 1 && ny >= 0 && ny < H) { seen.add(k); q.push([nx, ny]); } };
    const up = springAt(x, y) ? Math.max(UP, 9) : UP;
    // jumps: rise h then move dx then fall to landing
    for (let h = 0; h <= up; h++) { if (blocks(x, y - h)) break; for (const dir of [-1, 1]) for (let dx = 1; dx <= 8; dx++) { let ok = true; for (let k = 1; k <= dx; k++) if (blocks(x + dir * k, y - h)) { ok = false; break; } if (!ok) break; const nx = x + dir * dx; for (let ny = y - h; ny < H; ny++) { if (blocks(nx, ny)) break; if (stand(nx, ny)) { if (dx <= 4 + Math.floor(Math.max(0, ny - y) / 2)) push(nx, ny); break; } } } if (stand(x, y - h) && h > 0) push(x, y - h); }
    // ladders
    if (t(x, y) === 3 || t(x, y - 1) === 3) push(x, y - 1); if (t(x, y + 1) === 3 || t(x, y + 1) === 2) { for (let ny = y + 1; ny < H; ny++) { if (blocks(x, ny)) break; if (stand(x, ny) && ny > y) { push(x, ny); break; } } }
  }
  // a pickup counts if a reachable standing cell is within 1 tile sideways and up to 2 tiles below it (a jump)
  const near = (px, py) => { const tx = Math.floor(px / 16), ty = Math.floor((py - 1) / 16); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 2; dy++) if (seen.has((tx + dx) + ',' + (ty + dy))) return true; return false; };
  const r = { exit: near(ex.x, ex.y), artifacts: L.artifacts.map(a => [a.id, near(a.x, a.y + 7)]), secrets: L.secrets.map(d => [d.room, near(d.x, d.y)]), keeps: L.keeps.map(k => [k.id, near(k.x, k.y + 7)]), keepsWanted: (cfg.keeps || []).length, gems: L.gems.filter(g => near(g.x, g.y + 7)).length + '/' + L.gems.length };
  results[id] = r;
  const badA = [...r.artifacts.filter(a => !a[1]).map(a => a[0]), ...r.keeps.filter(a => !a[1]).map(a => a[0]), ...(r.keeps.length < r.keepsWanted ? ['MISSING-KEEP-SLOT'] : [])], badS = r.secrets.filter(a => !a[1]).map(a => a[0]);
  if (!r.exit) return 'STUCK at tile x=' + far + ' of ' + W + ' (exit ' + gx + ')';
  if (badA.length || badS.length) return 'UNREACHABLE ' + [...badA, ...badS].join(',');
  return 'ok  artifacts ' + r.artifacts.map(a => a[0]).join(',') + (r.keeps.length ? '  keepsakes ' + r.keeps.map(a => a[0]).join(',') : '') + (r.secrets.length ? '  secret door ' + r.secrets.map(a => a[0]).join(',') : '') + '  gems ' + r.gems;
}
let bad = 0;
for (const id in LEVELS) { const r = check(id, LEVELS[id]); if (!r.startsWith('ok')) bad++; console.log(id, r); }
for (const id in SECRETS) { const r = check('secret-' + id, SECRETS[id]); if (!r.startsWith('ok')) bad++; console.log('secret', id, r); }
for (const id in CHALLENGES) { const r = check('chal-' + id, CHALLENGES[id]); if (!r.startsWith('ok')) bad++; console.log('chal', id, r); }
console.log(bad ? bad + ' unreachable' : 'all reachable with UP=' + UP);
import('fs').then(fs => fs.writeFileSync('tests/reach-results.json', JSON.stringify(results, null, 1)));
