// Every artifact/keepsake in the album must have a real source in the current campaign: a step (cut/mini/level/boss/hub keepsake),
// a split-paths stretch (its artifact, lane keepsakes, or a secret key that unlocks a secret room), a secret room reachable from a
// campaign level door, or a challenge. Catches orphans left behind when a chapter is restructured (ch8 caps/ties, the old duet).
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const p = await b.newPage(); await p.goto(url); await p.waitForTimeout(800);
const r = await p.evaluate(async () => {
  const C = await import('./js/campaign.js'), U = await import('./js/ui.js'), S = await import('./js/splitpaths.js'), K = await import('./js/keepsakes.js');
  const src = new Map(); const add = (id, w) => { if (id && !src.has(id)) src.set(id, w); };
  const secretsOpen = new Set();
  C.CHAPTERS.forEach((ch, ci) => ch.steps.forEach(st => {
    U.stepItems(st).forEach(a => add(a, (ci + 1) + ':' + st[1]));
    if (st[0] === 'level') { const L = C.LEVELS[st[1]]; if (L.secret) secretsOpen.add(L.secret); }
    if (st[0] === 'mini' && /^split\d$/.test(st[1])) { const seg = S.SPLIT_SEGS[+st[1].slice(5)]; if (seg) { add(seg.art, st[1] + ' end'); (K.LEVEL_KEEPS[seg.lvl] || []).slice(0, 2).forEach(k => add(k.id, st[1] + ' lane')); if (seg.secret) secretsOpen.add(seg.secret[0]); } }
  }));
  for (const s of secretsOpen) add(C.SECRETS[s] && C.SECRETS[s].artifact, 'secret ' + s);
  Object.values(C.CHALLENGES).forEach(c => add(c.artifact, 'challenge'));
  // special in-game sources (each checked by its own suite): streetcar window collectibles (streetcar.js ITEMS, tests/streetcar-zoom),
  // the stars mini's same-star wish (m005, minis.js result key), the Over My Head one-take bonus (escape.js), Luna's first revive (main.lunaRevived)
  const has = (id) => C.CHAPTERS.some(ch => ch.steps.some(st => st[1] === id));
  if (has('streetcar')) ['a53', 'a54', 'm117', 'm118'].forEach(a => add(a, 'streetcar window'));
  if (has('stars')) add('m005', 'stars wish'); if (has('4-1')) add('m446', 'one-take bonus'); add('m418', 'luna revive');
  const orphans = C.ALL_ARTIFACT_IDS.filter(a => !src.has(a));
  return { total: C.ALL_ARTIFACT_IDS.length, orphans };
});
console.log('artifacts', r.total, 'orphans', r.orphans.join(',') || 'none');
// live check: finishing Long Distance (split2) in solo awards its keepsake m057 (the song they both hummed) and the stretch artifact a14
await p.evaluate(async () => { localStorage.removeItem('always_progress'); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); const { CHAPTERS } = await import('./js/campaign.js'); for (let c = 0; c < CHAPTERS.length; c++) { const i = CHAPTERS[c].steps.findIndex(s => s[1] === 'split2'); if (i >= 0) { app.startStep(c, i); return; } } });
await p.waitForTimeout(1500); await p.evaluate(() => app.scene.skipNow()); await p.waitForFunction(() => app.desc && !/split2/.test(JSON.stringify(app.scene && app.scene.def && app.scene.def.id || '')) && app.scene.constructor.name !== 'SplitPaths', null, { timeout: 20000 }).catch(() => {});
const got = await p.evaluate(() => ['m057', 'a14'].map(k => app.progress.artifacts.includes(k)));
console.log('split2 awards m057, a14:', got.join(', '));
const fail = r.orphans.length || !got.every(Boolean);
console.log(fail ? 'FAIL' : 'ALL PASS'); await b.close(); process.exit(fail ? 1 : 0);
