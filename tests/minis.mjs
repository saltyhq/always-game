// (hold = Only Up now: covered by tests/climb.mjs)
// Practice-mode run of every two-phone side game: ready up, play with scripted taps, screenshot, check for errors.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const ids = (process.argv[3] || 'tug,duet,kitchen,rooftops,drive,loading,comedy,violin,photo,fire,couch,roadtrip,dogs').split(',');
const b = await webkit.launch(); const ctx = await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const p = await ctx.newPage(); const errs = [];
p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | ')));
await p.goto(url); await p.waitForTimeout(800);
for (const id of ids) {
  await p.evaluate((id) => { app.mode = 'solo'; app.chars = ['james', 'sarah']; app.miniDoneCalls = []; app.miniDone = (n, r) => app.miniDoneCalls.push([n, r]); app.desc = { s: 'test' }; app.scene = app.MiniGames.make(id, app); }, id);
  await p.waitForTimeout(500); await p.screenshot({ path: `screenshots/mini-${id}-intro.png` });
  await p.keyboard.press('Space'); await p.waitForTimeout(3600);
  // scripted play for a while: mash space, hold space for hold game
  const t0 = Date.now(); let shot = false;
  while (Date.now() - t0 < 75000) {
    const st = await p.evaluate(() => app.scene.phase);
    if (st === 'done') break;
    if (id === 'hold' || (id === 'photo' && await p.evaluate(() => app.scene.pt > 6.2))) { await p.keyboard.down('Space'); await p.waitForTimeout(500); }
    else if (id === 'kitchen') { await p.evaluate(() => { const s = app.scene; const o = s.orders[s.k]; const need = o.seq[s.j]; if (need < 4) app.Input.pressedKeys.add('Digit' + (need + 1)); }); await p.waitForTimeout(300); }
    else if (id === 'drive') { await p.evaluate(() => { const s = app.scene; if (s.driver() === 0) { const fk = s.forks.find(f => s.d < f.d + 120); const want = fk && fk.d - s.d < 150 ? (fk.side === 'L' ? -50 : 50) : 0; app.Input.keys.delete('ArrowLeft'); app.Input.keys.delete('ArrowRight'); if (s.carX < want - 4) app.Input.keys.add('ArrowRight'); else if (s.carX > want + 4) app.Input.keys.add('ArrowLeft'); } else { const fk = s.forks.find(f => s.d < f.d); if (fk && fk.d - s.d < 140 && s.called !== fk.d) { s.called = fk.d; app.Input.pressedKeys.add(fk.side === 'L' ? 'ArrowLeft' : 'ArrowRight'); } } }); await p.waitForTimeout(60); }
    else if (id === 'rooftops') { await p.evaluate(() => { const s = app.scene; const R = s.run[0]; const n = s.obs[0].find(o => o.x + o.w > R.x - 2); if (n && n.x - R.x < 24 && n.x - R.x > 4) app.Input.pressedKeys.add('Space'); }); await p.waitForTimeout(30); }
    else if (id === 'duet') { await p.evaluate(() => { const s = app.scene; for (const n of s.myNotes(0)) if (!s.hits[0][n.i] && Math.abs(n.t * 60 / 104 - s.pt) < 0.03) { app.Input.pressedKeys.add('Space'); break; } }); await p.waitForTimeout(16); }
    else if (id === 'hammock') { const st = await p.evaluate(() => { const s = app.scene; if ((s.stage === 'unpack' && !s.unp[0]) || (s.stage === 'tie' && s.knots[0] < 4 && s.tieT[0] <= 0) || s.stage === 'linger' || (s.stage === 'swing' && s.last !== 0)) app.Input.pressedKeys.add('Space'); if (s.stage === 'swing') s.sun = Math.min(0.999, s.sun + 0.02); /* fast-forward the 52 s sunset */ return s.stage; }); if (st === 'settle') { await p.keyboard.down('Space'); await p.waitForTimeout(400); } else { await p.keyboard.up('Space'); await p.waitForTimeout(120); } }
    else if (id === 'bridgejump') { await p.evaluate(() => { const s = app.scene; if (s.who !== 0) return; if (s.st === 'ready' && s.bounce() > 0.9) app.Input.pressedKeys.add('Space'); if (s.st === 'air' && s.airY() > 0.82 && !s.tucked) app.Input.pressedKeys.add('Space'); }); await p.waitForTimeout(30); }
    else if (id === 'fishing') { const h = await p.evaluate(() => { const s = app.scene, R = s.R[0]; if (R.st === 'idle' || (R.st === 'bite' && R.t > 0.15)) app.Input.pressedKeys.add('Space'); return R.st === 'reel' && R.ten < 0.7; }); if (h) await p.keyboard.down('Space'); else await p.keyboard.up('Space'); await p.waitForTimeout(60); }
    else if (id === 'comedy') { await p.evaluate(() => { const s = app.scene, r = s.role(0), j = s.cur(); if (r === 'setup' || (r === 'punch' && s.pt - s.armAt[j.i] > 1.3)) app.Input.pressedKeys.add('Space'); else if (!r && s.activeHeck().length) app.Input.pressedKeys.add('Space'); }); await p.waitForTimeout(20); }
    else if (id === 'roadtrip') { await p.evaluate(() => { const s = app.scene; const ji = s.ji(), j = s.js[ji]; if (s.inFrame() >= 0 && Math.abs(s.lmX(s.lms[s.inFrame()]) - s.VW / 2) < 12) app.Input.pressedKeys.add('Space'); else if (s.driver() !== 0 && j && !s.called[ji]) app.Input.pressedKeys.add('Space'); else if (s.driver() === 0 && j && s.called[ji] && s.lane !== j.ok) app.Input.pressedKeys.add('Space'); }); await p.waitForTimeout(40); }
    else if (id === 'kayak') { await p.keyboard.press('Space'); await p.waitForTimeout(420); }
    else { await p.keyboard.press('Space'); await p.waitForTimeout(id === 'tug' ? 90 : 250); }
    if (!shot && Date.now() - t0 > (id === 'loading' ? 15000 : 6000)) { shot = true; await p.screenshot({ path: `screenshots/mini-${id}-play.png` }); }
  }
  if (id === 'hold' || id === 'photo') await p.keyboard.up('Space');
  await p.waitForTimeout(800); await p.screenshot({ path: `screenshots/mini-${id}-done.png` });
  await p.waitForTimeout(3000); await p.keyboard.press('Space'); await p.waitForTimeout(300);
  const r = await p.evaluate(() => ({ ph: app.scene.phase, res: app.scene.res, calls: app.miniDoneCalls }));
  console.log(id, JSON.stringify(r).slice(0, 300));
}
console.log('ERRORS:', errs.join('\n') || 'none'); await b.close();
