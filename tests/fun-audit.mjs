// Fun audit (static layout pass): for every campaign level and hub, measure dead stretches (no gem/enemy/puzzle/feature
// for a long run), checkpoint spacing (unfair setbacks), empty signs (confusing), and pickup density. Prints flags.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 956, height: 440 } })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(url); await p.waitForTimeout(900);
const res = await p.evaluate(async () => {
  app.mode = 'solo'; app.chars = ['james', 'sarah'];
  const { CHAPTERS } = await import('./js/campaign.js'); const out = [];
  for (let ci = 0; ci < CHAPTERS.length; ci++) for (let si = 0; si < CHAPTERS[ci].steps.length; si++) {
    const [type, id] = CHAPTERS[ci].steps[si]; if (type !== 'level') continue;
    app.startStep(ci, si); await new Promise(r => setTimeout(r, 600));
    const sc = app.scene, L = sc.L, Wpx = L.W * 16;
    const pts = [];
    const add = (arr, scale = 1) => (arr || []).forEach(o => { if (Number.isFinite(o.x)) pts.push(o.x * scale); });
    ['gems', 'enemies', 'doors', 'plates', 'buttons', 'crates', 'springs', 'movers', 'hearts', 'artifacts', 'keeps', 'pvs', 'npcs', 'secrets', 'parcels', 'ice', 'ropes', 'vents', 'cur', 'spots', 'tdoors', 'calls', 'soil', 'vines', 'seeds', 'pools', 'windows'].forEach(k => {
      const a = L[k] || []; if (!a.length) return; const tileScale = a.some(o => o.x > L.W) ? 1 : 16; add(a, tileScale); });
    add(L.crumbles, (L.crumbles || []).some(o => o.x > L.W) ? 1 : 16);
    pts.sort((a, b) => a - b); let gap = 0, gapAt = 0, prev = 0; for (const x of pts) { if (x - prev > gap) { gap = x - prev; gapAt = prev; } prev = x; }
    if (Wpx - prev > gap) { gap = Wpx - prev; gapAt = prev; }
    const cps = [0, ...(L.checkpoints || []).map(c => c.x), Wpx].sort((a, b) => a - b); let cpGap = 0; for (let i = 1; i < cps.length; i++) cpGap = Math.max(cpGap, cps[i] - cps[i - 1]);
    const emptySigns = (L.signs || []).filter(s => !s.text).length;
    out.push({ ch: ci + 1, id, hub: !!sc.cfg.hub, Wpx, screens: +(Wpx / 480).toFixed(1), gems: (L.gems || []).length, enemies: (L.enemies || []).length, gap, gapAt, cpGap, emptySigns, goal: sc.goal, escape: !!sc.esc, crowd: !!sc.crowd });
  }
  return out;
});
const flags = [];
for (const r of res) {
  const f = [];
  if (r.gap > 640 && !r.escape) f.push(`dead stretch ${r.gap}px at x=${r.gapAt}`);
  if (!r.hub && r.cpGap > 2400 && !r.escape) f.push(`checkpoint gap ${r.cpGap}px`);
  if (r.gems / r.screens < 0.8 && !r.hub) f.push(`sparse pickups ${r.gems} over ${r.screens} screens`);
  if (!r.goal) f.push('no goal line');
  r.flags = f; if (f.length) flags.push(`${r.id}: ${f.join('; ')}`);
}
console.table(res.map(r => ({ ch: r.ch, id: r.id, screens: r.screens, gems: r.gems, en: r.enemies, gap: r.gap, cpGap: r.cpGap, emptySigns: r.emptySigns, flags: r.flags.length })));
console.log(flags.length ? 'FLAGS:\n' + flags.join('\n') : 'NO FLAGS');
console.log('errors:', errs.length ? errs : 'none');
await b.close();
