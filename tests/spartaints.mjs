// Spartaints replayable kitchen: title entry, shift select, and a bot-cooked run of every shift (simulated fast), checking stars/best saves.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const only = process.argv[3] ? process.argv[3].split(',') : null;
const b = await webkit.launch(); const ctx = await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const p = await ctx.newPage(); const errs = [];
p.on('console', m => { if (m.type() === 'error' && !m.text().includes('audio device')) errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | ')));
await p.addInitScript(() => { try { const k = 'always_progress'; const cur = JSON.parse(localStorage.getItem(k) || 'null'); if (!cur) localStorage.setItem(k, JSON.stringify({ v: 2, spartUnlocked: true })); } catch (e) {} });
await p.goto(url); await p.waitForTimeout(900);
await p.mouse.click(478, 220); await p.waitForTimeout(700); await p.screenshot({ path: 'screenshots/spart-title.png' });
const hasBtn = await p.evaluate(() => !!app.scene.btn.list?.find?.(x => x.id === 'spart') || JSON.stringify(app.scene.btn).includes('spart'));
console.log('title button:', hasBtn);
await p.evaluate(() => { app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); app.progress.spartUnlocked = true; app.spartFrom = 'title'; app.goto({ s: 'spartshift' }); });
await p.waitForTimeout(800); await p.screenshot({ path: 'screenshots/spart-shifts-locked.png' });
const shifts = await p.evaluate(() => app.scene.constructor.name);
console.log('scene', shifts);
const ids = only || ['story', 'lunch', 'happy', 'salad', 'wraps', 'deli', 'grinder', 'pizza', 'grill', 'greekital', 'fish', 'game', 'double', 'daily', 'endless']; const fails = []; const ok = (c, m) => { if (!c) fails.push(m); };
for (const id of ids) {
  await p.evaluate((id) => { app.miniDoneCalls = []; if (!app._md) app._md = app.miniDone.bind(app); app.miniDone = (n, r) => { app.miniDoneCalls.push([n, r]); }; if (id === 'story') { app.desc = { s: 'test' }; app.scene = app.MiniGames.make('spartaints', app); } else { app.desc = { s: 'spart', shift: id }; app.scene = app.MiniGames.make('spartaints', app); } }, id);
  await p.waitForTimeout(400); if (id === 'lunch' || id === 'double') await p.screenshot({ path: `screenshots/spart-${id}-intro.png` });
  // page through all how-to cards like a player would (Space = next on both), keep the practice ticket on story/lunch
  const nCards = await p.evaluate(() => app.scene.cards.length); ok(nCards >= 5, id + ' has ' + nCards + ' how-to cards');
  await p.evaluate((keep) => { const s = app.scene; s.card = s.cards.length - 1; s.rdy[0] = s.rdy[1] = true; s.botBoth = true; if (!keep) s.prac = false; if (s.SH.endless) s.SH = { ...s.SH, dur: 150 }; }, id === 'story' || id === 'lunch');
  for (let k = 0; k < 400 && (await p.evaluate(() => app.scene.phase)) !== 'play'; k++) await p.evaluate(() => { for (let i = 0; i < 30; i++) app.scene.update(1 / 30); });
  ok((await p.evaluate(() => app.scene.phase)) === 'play', id + ' never reached play');
  let shot = false, r;
  for (let k = 0; k < 1200; k++) {
    r = await p.evaluate(() => { const s = app.scene; for (let i = 0; i < 12; i++) { if (s.phase !== 'play') break; s.update(1 / 30); } return { ph: s.phase, pt: Math.round(s.pt), score: s.score, served: s.served, exp: s.expired, wrong: s.wrong, fires: s.fires, held: s.C.map(c => c.held) }; });
    if (!shot && r.pt > 9 && (r.pt > 30 || (await p.evaluate(() => app.scene.tix.length)) >= 2)) { shot = true; await p.screenshot({ path: `screenshots/spart-${id}-play.png` }); }
    if (r.ph !== 'play') break;
  }
  const res = await p.evaluate(() => ({ res: app.scene.res || (app.scene.tog && app.scene.tog.res), calls: app.miniDoneCalls }));
  console.log(id, JSON.stringify(r), JSON.stringify(res.res).slice(0, 200));
  const RS = res.res || {}; ok(r.ph !== 'play', id + ' did not finish'); ok(RS.stars >= 0 && RS.stars <= 3, id + ' bad stars'); ok(Array.isArray(RS.dishes) && RS.dishes.length > 0, id + ' served no real dishes'); ok(r.served >= 4, id + ' served only ' + r.served);
  // save via the real miniDone in spart mode
  if (id !== 'story') await p.evaluate((id) => { app.miniDone = app._md; app.desc = { s: 'spart', shift: id }; app.miniDone('spartaints', app.scene.res || (app.scene.tog && app.scene.tog.res) || { shift: id, score: 0, stars: 0 }); }, id);
  await p.waitForTimeout(300);
}
await p.evaluate(() => { app.goto({ s: 'spartshift' }); }); await p.waitForTimeout(800); await p.screenshot({ path: 'screenshots/spart-shifts.png' });
console.log('saved', JSON.stringify(await p.evaluate(() => app.progress.spart)));
ok(Object.keys((await p.evaluate(() => app.progress.spart.menu)) || {}).length > 10, 'menu collection not saved');
ok(!errs.length, 'errors: ' + errs.join(' | '));
console.log('ERRORS:', errs.join('\n') || 'none'); console.log(fails.length ? 'FAIL\n' + fails.join('\n') : 'ALL PASS'); await b.close(); process.exit(fails.length ? 1 : 0);
