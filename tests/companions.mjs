// Opening (Sarah waits in her car, James walks up), Luna the angel cat, dog sitting, and Fredrick + Levi as level helpers.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(0, 2).join(' | '))); p.on('console', m => { if (m.type() === 'error' && !/audio device/i.test(m.text())) errs.push(m.text()); });
await p.goto(url); await p.waitForTimeout(900);
const shot = n => p.screenshot({ path: `screenshots/${n}.png` });
const find = (type, id) => p.evaluate(async ([type, id]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && s[1] === id); if (si >= 0) return [ci, si]; } }, [type, id]);
async function cut([ci, si], n, name, wait = 2200) {
  const info = await p.evaluate(([ci, si, n]) => { app.mode = 'solo'; app.chars = ['james', 'sarah']; app.startStep(ci, si); const sc = app.scene; sc.titleT = 0;
    while (sc.i < n && !sc.finished) { if (sc.pendingChoice) sc.choose(0); sc.chars = 1e9; sc.advance(); } return { id: sc.id, i: sc.i, text: sc.panel && sc.panel.text }; }, [ci, si, n]);
  await p.waitForTimeout(wait); await shot(name); console.log(name, JSON.stringify(info));
}
// 1) opening
const intro = await find('cut', 'intro');
await cut(intro, 2, 'comp-01-intro-sarah-in-car-mirror', 2600);
await cut(intro, 4, 'comp-02-intro-james-walks-up', 2600);
await cut(intro, 8, 'comp-03-intro-sarah-gets-out', 6000);
// 2) Luna in the first apartment window, dog-sitting intro
await cut(await find('cut', 'deli_home'), 11, 'comp-04-luna-window-deli', 2600);
await cut(await find('cut', 'dogsit'), 4, 'comp-05-dogsit-meet-fredrick-levi', 2600);
// 3) dog sitting mini (solo, AI partner); we tap through as walker then caretaker
const dm = await find('mini', 'dogs');
await p.evaluate(([ci, si]) => { app.mode = 'solo'; app.chars = ['james', 'sarah']; app.progress.dogs = false; app.progress.dogPick = null; app.startStep(ci, si); }, dm); await p.waitForTimeout(1200); await shot('comp-06-dogsit-howto');
await p.keyboard.press('Space'); await p.waitForTimeout(3800);
for (let i = 0; i < 70; i++) { // tap when an obstacle is in the window (walker) or when a need is up (caretaker)
  const go = await p.evaluate(() => { const m = app.scene; if (m.phase !== 'play') return 0; if (m.walker() === m.me) return m.obs.some((o, i) => m.oRes[i] === '.' && Math.abs(o.t - m.pt) < 0.12) ? 1 : 0; return m.active().length ? 1 : 0; });
  if (go) await p.keyboard.press('Space'); await p.waitForTimeout(go ? 260 : 120);
  if (i === 25) await shot('comp-07-dogsit-walk-hop');
}
await p.waitForTimeout(4000); await shot('comp-08-dogsit-caretaker');
await p.waitForTimeout(30000);
const dres = await p.evaluate(() => ({ ph: app.scene.phase, res: app.scene.res, hap: app.scene.hap }));
console.log('dogsit result', JSON.stringify(dres)); await shot('comp-09-dogsit-result');
await p.waitForTimeout(9000);
console.log('after mini: dogs unlocked', await p.evaluate(() => [app.progress.dogs, app.progress.dogPick, app.progress.artifacts.includes('k14')]));
// 4) level with both dogs + Luna (dark level so she lights the way)
const lv = await p.evaluate(async () => { const { CHAPTERS, LEVELS } = await import('./js/campaign.js'); const { lunaForm } = await import('./js/companions.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) for (let si = 0; si < CHAPTERS[ci].steps.length; si++) { const [t, id] = CHAPTERS[ci].steps[si]; /* angel Luna (after her goodbye) is the one who lights dark levels */ if (t === 'level' && LEVELS[id].dark && !LEVELS[id].noLuna && lunaForm(ci) === 'angel') return [ci, si, id]; } });
console.log('dark level', lv);
await p.evaluate(([ci, si]) => { app.mode = 'solo'; app.chars = ['james', 'sarah']; app.progress.dogs = true; app.progress.dogPick = 3; app.startStep(ci, si); }, lv); await p.waitForTimeout(2500);
for (let i = 0; i < 10; i++) { await p.keyboard.down('ArrowRight'); await p.waitForTimeout(300); await p.keyboard.up('ArrowRight'); }
await p.waitForTimeout(600); await shot('comp-10-level-luna-light-dogs');
const st = await p.evaluate(() => { const c = app.scene.comp; return { luna: !!c.luna, dogs: c.dogs.map(d => [d.k, Math.round(d.x), Math.round(d.y)]), p0: [Math.round(app.scene.players[0].x), Math.round(app.scene.players[0].y)] }; });
console.log('companions', JSON.stringify(st));
// Fredrick digs: drop a gem next to him
const fred = await p.evaluate(async () => { const s = app.scene, d = s.comp.dogs.find(d => d.k === 'fredrick'); const g = s.L.gems.find(g => !s.collected.has(g.id)); g.x = d.x + 40; g.y = d.y - 8; d.cool = 0; d.tgt = null; const before = s.stats.gems; await new Promise(r => setTimeout(r, 2600)); return { before, after: s.stats.gems, got: s.collected.has(g.id) }; });
console.log('fredrick dig', JSON.stringify(fred));
// Levi barks: drop an enemy next to him
const levi = await p.evaluate(async () => { const s = app.scene, d = s.comp.dogs.find(d => d.k === 'levi'); const e = s.enemies.find(e => e.alive); if (!e) return 'no enemy'; e.x = d.x + 30; e.y = d.y; d.cool = 0; await new Promise(r => setTimeout(r, 200)); return { stun: +(e.stun || 0).toFixed(2) }; });
console.log('levi bark', JSON.stringify(levi)); await p.waitForTimeout(150); await shot('comp-11-levi-woof-stun');
// Luna revive assist: Sarah in a bubble for > 4s
const rev = await p.evaluate(async () => { const s = app.scene; s.comp.luna.cool = 0; s.comp.luna.mode = 'float'; const q = s.players[1]; q.x = s.players[0].x + 120; s.toBubble(q); await new Promise(r => setTimeout(r, 6500)); return { state: q.state }; });
console.log('luna revive', JSON.stringify(rev)); await shot('comp-12-luna-revive');
// 5) ending: Luna in the cottage window, the dogs' great-grandpups under the table
const end = await find('cut', 'ending');
await cut(end, 13, 'comp-13-ending-luna-cottage-window', 2600);
await cut(end, 16, 'comp-14-ending-dogs-under-table', 2600);
// 6) hub map DOGS toggle
await p.evaluate(() => { app.progress.cur = { ci: 4, si: 9 }; app.goto({ s: 'map' }); }); await p.waitForTimeout(1500); await shot('comp-15-hub-dogs-toggle');
console.log('ERRORS:', errs.join('\n') || 'none'); await b.close();
