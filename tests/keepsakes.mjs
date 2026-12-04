// Keepsakes: hub + level explore pockets render, pickup works (HUD pip + banner + album), cut/mini keepsakes award, map pips.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(0, 2).join(' | '))); p.on('console', m => { if (m.type() === 'error' && !/audio device/i.test(m.text())) errs.push(m.text()); });
await p.goto(url); await p.waitForTimeout(900);
const shot = n => p.screenshot({ path: `screenshots/keep-${n}.png` });
const find = (type, id) => p.evaluate(async ([type, id]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && s[1] === id); if (si >= 0) return [ci, si]; } }, [type, id]);
await p.evaluate(() => { localStorage.removeItem('always_progress'); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
const res = {};
for (const hub of ['HUB-1', 'HUB-3', 'HUB-5', 'HUB-10']) {
  const st = await find('level', hub); await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(1500); await shot(hub + '-start');
  const info = await p.evaluate(() => { const L = app.scene.L; return { W: L.W, keeps: L.keeps.map(k => [k.id, k.x, k.y]), enemies: L.enemies.length, npcs: L.npcs.map(n => n.who), signs: L.signs.map(s => s.text) }; }); res[hub] = info;
  // walk to the first keepsake (warp next to it), let the real pickup run
  for (const [i, k] of info.keeps.entries()) { await p.evaluate(([x, y]) => { const pl = app.scene.players[0]; pl.x = x - 20; pl.y = y + 7; pl.vx = 0; pl.vy = 0; app.scene.players[1].x = x - 36; app.scene.players[1].y = y + 7; }, [k[1], k[2]]); await p.waitForTimeout(250); if (i === 0) await shot(hub + '-keepsake-sparkle'); await p.evaluate(([x, y]) => { const pl = app.scene.players[0]; pl.x = x; pl.y = y + 7; }, [k[1], k[2]]); await p.waitForTimeout(350); if (i === 0) await shot(hub + '-pickup-banner'); }
  res[hub].got = await p.evaluate(ids => ids.filter(id => app.progress.artifacts.includes(id)).length, info.keeps.map(k => k[0]));
}
// a normal level: explore pocket keepsake
const lv = await find('level', '1-2'); await p.evaluate(([ci, si]) => app.startStep(ci, si), lv); await p.waitForTimeout(1500);
const k1 = await p.evaluate(() => app.scene.L.keeps.map(k => [k.id, k.x, k.y]));
await p.evaluate(([x, y]) => { const s = app.scene; s.players[0].x = x - 40; s.players[0].y = y + 7; s.players[1].x = x - 60; s.players[1].y = y + 7; }, [k1[0][1], k1[0][2]]); await p.waitForTimeout(600); await shot('level-1-2-explore-pocket');
await p.evaluate(([x, y]) => { const s = app.scene; s.players[0].x = x; s.players[0].y = y + 7; }, [k1[0][1], k1[0][2]]); await p.waitForTimeout(900); await shot('level-1-2-hud-pip');
res.level12 = { keeps: k1.map(k => k[0]), got: await p.evaluate(ids => ids.filter(id => app.progress.artifacts.includes(id)), k1.map(k => k[0])) };
// cut + mini keepsakes award on completion
const cut = await find('cut', 'shooters'); await p.evaluate(([ci, si]) => { app.startStep(ci, si); }, cut); await p.waitForTimeout(500); await p.evaluate(() => app.cutSkip()); await p.waitForTimeout(400); await shot('cut-keepsake-banner');
const tug = await find('mini', 'tug'); await p.evaluate(([ci, si]) => { app.cur = { ci, si }; app.desc = { s: 'step', ci, si }; app.miniDone('tug', {}); }, tug); await p.waitForTimeout(300);
res.cutMini = await p.evaluate(() => ['m002', 'm051'].map(id => [id, app.progress.artifacts.includes(id)]));
// results with keepsakes, map pips, album
await p.evaluate(() => app.goto({ s: 'results', sum: { gotGems: 40, gemsTotal: 62, time: 301, revives: 1, artifact: 'a02', keeps: ['m103'], keepsTotal: 2 }, title: '1-2 Hazy Downtown', ci: 0, si: 9 })); await p.waitForTimeout(2000); await shot('results-keepsakes');
await p.evaluate(() => app.goto({ s: 'map', ci: 0 })); await p.waitForTimeout(800); await shot('map-pips');
await p.evaluate(() => app.goto({ s: 'journal' })); await p.waitForTimeout(600); await p.evaluate(() => { app.scene.page = 0; app.scene.sel = 'm002'; }); await p.waitForTimeout(500); await shot('album-ch1-keepsake');
await p.evaluate(() => { app.scene.page = 2; app.scene.sel = null; }); await p.waitForTimeout(500); await shot('album-ch3-grid');
// health hearts: James orange, Sarah green; full / half / empty
await p.evaluate(([ci, si]) => app.startStep(ci, si), lv); await p.waitForTimeout(1500);
await p.evaluate(() => { const s = app.scene; s.players[0].hp = 1.5; s.players[1].hp = 2; s.titleT = 0; }); await p.waitForTimeout(300);
await p.screenshot({ path: 'screenshots/keep-hearts-hud.png', clip: { x: 0, y: 0, width: 260, height: 110 } });
console.log(JSON.stringify(res, null, 0));
console.log('ERRORS:', errs.length ? errs.slice(0, 6).join(' | ') : 'none'); await b.close();
