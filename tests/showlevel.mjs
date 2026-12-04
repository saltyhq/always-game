import { buildLevel } from '../public/js/levelgen.js';
import { LEVELS } from '../public/js/campaign.js';
const [id, x0, x1] = [process.argv[2], +process.argv[3], +process.argv[4]];
const L = buildLevel(id, LEVELS[id]); const ch = ['.', '#', '=', 'H', '^', '~'];
let acc = 0; const starts = L.seq.map(k => { const s = acc; acc += 0; return k; });
console.log('seq', L.seq.join(' '));
for (let y = 0; y < L.H; y++) { let r = ''; for (let x = x0; x < x1; x++) { let c = ch[L.tiles[y * L.W + x]]; if (L.doors.some(d => d.x === x && d.y === y)) c = 'D'; if (L.appear.some(d => d.x === x && d.y === y)) c = 'w'; if (L.crates.some(d => Math.floor(d.x / 16) === x && Math.floor(d.y / 16) === y)) c = 'B'; if (L.movers.some(m => Math.floor(m.x / 16) <= x && x < Math.floor(m.x / 16) + 3 && Math.floor(m.y / 16) === y)) c = 'm'; r += c; } console.log(String(y).padStart(2), r); }
