// Estimated real-play pacing per chapter (minutes).
// Cuts: reading model (1.4s per line + 1s per 18 chars, +4s per choice). Minis: bot run time (minis are clock-driven).
// Levels: 13s per chunk (len) for a first-time pair exploring; hubs 2 min; bosses 2.5-5 min rising with the curve. Minis: def maxT/dur when set, else max(bot time, 45s).
import fs from 'fs';
import { CHAPTERS } from '../public/js/campaign.js';
import { SCENES } from '../public/js/story.js';
import { LEVELS, BOSSES } from '../public/js/campaign.js';
import { DEFS } from '../public/js/minis.js';
const BOSS_MIN = { pigeon: 2.5, paranoia: 3, david: 3, kingpin: 3.5, weight: 3.5, storm: 4, collapse: 5 };
const rec = JSON.parse(fs.readFileSync(new URL('./campaign-results.json', import.meta.url))).records;
const botSec = {}; for (const r of rec) if (r.type && r.id) botSec[r.type + ':' + r.id] = r.sec;
const cutSec = (id) => { const s = SCENES[id]; if (!s) return 0; let t = 0; for (const l of s.lines || []) { const txt = l.text || l.t || (typeof l === 'string' ? l : ''); t += 1.4 + (txt.length / 18) + (l.choice ? 4 : 0); } return t; };
let total = 0; const rows = [];
CHAPTERS.forEach((c, i) => {
  let cut = 0, mini = 0, lvl = 0;
  for (const [type, id] of c.steps) {
    if (type === 'cut') cut += cutSec(id);
    else if (type === 'mini') { const d = DEFS[id] || {}; mini += d.maxT || d.dur || Math.max(botSec['mini:' + id] || 0, 45); }
    else if (type === 'boss') lvl += (BOSS_MIN[id] || 3) * 60;
    else { const L = LEVELS[id] || {}; lvl += /^HUB/.test(id) ? 120 : (L.len || 15) * 13; }
  }
  const m = (cut + mini + lvl) / 60; total += m;
  rows.push(`| ${i + 1} | ${c.title || c.id} | ${(cut / 60).toFixed(1)} | ${(mini / 60).toFixed(1)} | ${(lvl / 60).toFixed(1)} | ${m.toFixed(0)} |`);
});
console.log('| ch | chapter | story min | minis min | levels+bosses min | total min |\n|---|---|---|---|---|---|\n' + rows.join('\n') + `\n\nTotal: about ${(total / 60).toFixed(1)} hours.`);
