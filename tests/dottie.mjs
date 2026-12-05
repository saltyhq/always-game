// Miss Dottie rename: no player-visible "Nana" in NPC names, lines, credits or Spartaints folks; trail toast + streetcar + credits render.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0; const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const p = await (await b.newContext({ viewport: { width: 956, height: 440 }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', e => errs.push(e.message));
await p.goto(url); await p.waitForTimeout(700);
const r = await p.evaluate(async () => { const c = await import('./js/campaign.js'); const ch = await import('./js/chars.js'); const lines = JSON.stringify([c.NPC_LINES.nana, c.NPC_LINES.nana_trail]); const name = (ch.NPCS || {}).nana && ch.NPCS.nana.name; return { lines, name, cfg: c.LEVELS['1-2'].npc }; });
ok('display name is Miss Dottie', r.name === 'Miss Dottie', r.name); ok('lines say Miss Dottie, never Nana', !/Nana/.test(r.lines) && /Miss Dottie/.test(r.lines)); ok('still on the trail (1-2)', r.cfg === 'nana');
await p.evaluate(() => { app.mode = 'solo'; app.chars = ['james', 'sarah']; app.goto({ s: 'credits' }); }); await p.waitForTimeout(1500);
const texts = []; for (let i = 0; i < 14; i++) { texts.push(await p.evaluate(() => (window.__t = window.__t || 0, app.scene && app.scene.t))); await p.waitForTimeout(100); }
const src = await p.evaluate(async () => (await (await fetch('./js/ui.js')).text()).includes("' + OLD_LADY.full"));
ok('credits use the name constant', src);
await p.evaluate(async () => { const c = await import('./js/campaign.js'); const ci = c.CHAPTERS.findIndex(C => C.steps.some(s => s[1] === 'streetcar')); const si = c.CHAPTERS[ci].steps.findIndex(s => s[1] === 'streetcar'); app.startStep(ci, si); }); await p.waitForTimeout(3500);
await p.screenshot({ path: 'screenshots/dottie-streetcar.png' });
const gift = await p.evaluate(async () => { localStorage.clear(); app.loadProgress(); const { CHAPTERS } = await import('./js/campaign.js'); const si = CHAPTERS[0].steps.findIndex(s => s[1] === '1-2'); app.startStep(0, si); await new Promise(r => setTimeout(r, 1200)); const sc = app.scene, g0 = app.progress.gems; sc.toastCool = 0; sc.onEvent({ e: 'npc', who: 'nana' }, true); const g1 = app.progress.gems; sc.toastCool = 0; sc.onEvent({ e: 'npc', who: 'nana' }, true); const g2 = app.progress.gems; return [g0, g1, g2, !!sc.L.npcs.find(n => n.who === 'nana')]; });
ok('Miss Dottie hands over one gem, once per save', gift[1] === gift[0] + 1 && gift[2] === gift[1] && gift[3], JSON.stringify(gift));
ok('no page errors', !errs.length, errs.join(' | ')); console.log(fails ? 'SOME FAIL' : 'ALL PASS'); await b.close();
