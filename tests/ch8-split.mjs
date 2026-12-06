// Chapter 8 split screen (Jim t161u-t166u): story order, each stretch runs start to finish solo (one human half + the
// practice partner on the other road, fast-simmed), the crossing / swap / merge beats fire, keepsakes + artifacts + secrets
// land, results come back, and screenshots at iPhone 15 (852x393) and 16 Pro Max (956x440) go to docs/qa/ch8-split/.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/'; const out = 'docs/qa/ch8-split';
const b = await webkit.launch(); const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); };
for (const [W, H] of [[852, 393], [956, 440]]) {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error' && !/audio device|Failed to load/.test(m.text())) errs.push(m.text()); });
  await p.goto(url); await p.waitForFunction(() => window.app && app.scene); await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; });
  if (W === 852) { const order = await p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); return CHAPTERS[7].steps.map(s => s[1]).join(','); });
    ok(order === 'years_later,spartaints_in,spartaints,spartaints_out,split1,phonecall,split2,split3,storm,split4,reunion', 'ch8 order: ' + order); }
  for (const seg of [1, 2, 3, 4]) {
    await p.evaluate(async (seg) => { const { CHAPTERS } = await import('./js/campaign.js'); app.startStep(7, CHAPTERS[7].steps.findIndex(s => s[1] === 'split' + seg)); }, seg);
    await p.waitForFunction(() => app.scene && app.scene.SEG && app.scene.phase === 'intro'); await p.waitForTimeout(500);
    if (seg === 1) await p.screenshot({ path: `${out}/${W}-intro.png` });
    const music = await p.evaluate(() => app.Audio ? (app.Audio.cur || app.Audio.track || '') : ''); 
    await p.evaluate(() => { const s = app.scene; s.rdy[0] = s.rdy[1] = true; });
    await p.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 });
    const shots = { 4: 'lanes', 20: 'beat' }; const seen = new Set(); let lastMode = '';
    for (let k = 0; k < 900; k++) { const r = await p.evaluate(() => { const s = app.scene; s.botBoth = true; app.running = false; for (let i = 0; i < 20; i++) { if (s.phase !== 'play') break; s.update(1 / 60); } return { ph: s.phase, mode: s.mode, pt: s.pt, sw: s.swT, m: s.L.map(L => L.m), x: s.L.map(L => Math.round(L.x)), cT: s.cT, mT: s.mT }; });
      seen.add(r.mode); if (r.sw >= 0) seen.add('swap'); if (r.m.includes(1)) seen.add('beat'); if (r.m.includes(2)) seen.add('wait');
      const tag = r.mode === 'cross' ? (r.cT > 2 && r.cT < 3 ? 'cross-meet' : r.cT > 8.8 && r.cT < 9.6 ? 'cross-morning' : '') : r.mode === 'merge' ? (r.mT > 6.5 && r.mT < 7.2 ? 'merge' : '') : r.sw > 1 && r.sw < 1.4 ? 'swap' : r.m.includes(1) && !seen.has('shot-beat') ? 'beat' : Math.floor(r.pt) === 6 && !seen.has('shot-lanes') ? 'lanes' : '';
      if (tag && !seen.has('shot-' + tag)) { seen.add('shot-' + tag); await p.evaluate(() => { app.running = true; }); await p.waitForTimeout(120); await p.screenshot({ path: `${out}/${W}-s${seg}-${tag}.png` }); }
      if (r.ph !== 'play') break; }
    const res = await p.evaluate(() => ({ ph: app.scene.phase, res: app.scene.res || (app.scene.tog && app.scene.tog.res), pt: app.scene.pt, L: app.scene.L.map(L => [L.perf, L.got.toString(2).split('1').length - 1]) }));
    ok(res.ph !== 'play' && res.res && res.res.split === seg, `seg ${seg} @${W}: finished in ${Math.round(res.pt)} s sim (${res.ph}) ${JSON.stringify(res.L)}`);
    if (seg < 3) ok(seen.has('cross'), `seg ${seg}: a crossing night played`); if (seg > 1 && seg < 4) ok(seen.has("swap"), `seg ${seg}: the lanes crossed over`); if (seg === 3) ok(!seen.has('merge'), 'seg 3: no merge yet (the storm comes first)'); if (seg === 4) ok(seen.has('merge'), 'seg 4 (One Road, after the storm): the halves merged');
    ok((seg === 4 || seen.has('beat')) && seen.has('lanes'), `seg ${seg}: beats + lanes`); ok(res.pt < 140, `seg ${seg}: under the play cap (${Math.round(res.pt)} s)`);
    if (W === 852 && seg < 4) { const art = await p.evaluate((seg) => app.progress.artifacts.includes(['a13', 'a14', 'a15'][seg - 1]), seg); ok(art, `seg ${seg}: its artifact landed`); }
    await p.evaluate(() => { app.running = true; }); await p.waitForTimeout(200); if (res.ph === 'done' || res.ph === 'together') await p.screenshot({ path: `${out}/${W}-s${seg}-results.png` });
  }
  if (W === 852) { const k = await p.evaluate(() => ['m145', 'm146', 'm147', 'm148', 'm149', 'm150'].filter(x => app.progress.artifacts.includes(x)).length + ' keepsakes, secrets ' + JSON.stringify(app.progress.secrets)); console.log('  ', k); }
  ok(!errs.length, `${W}: no errors ${errs.slice(0, 3).join(' | ')}`); await ctx.close();
}
console.log(fails.length ? 'FAIL ' + fails.length : 'ALL PASS'); await b.close(); process.exit(fails.length ? 1 : 0);
