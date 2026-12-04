// Per-chapter UX/art review shots: for every chapter, the first level at start (title + goal line), mid-level, the hub, and the idle exit hint once.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/audio device/i.test(m.text())) errs.push(m.text()); });
await p.goto(url); await p.waitForTimeout(900);
await p.evaluate(() => { localStorage.removeItem('always_progress'); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
const steps = await p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); return CHAPTERS.map((C, ci) => ({ ci, lv: C.steps.findIndex(s => s[0] === 'level' && !s[1].startsWith('HUB')), hub: C.steps.findIndex(s => s[0] === 'level' && s[1].startsWith('HUB')), boss: C.steps.findIndex(s => s[0] === 'boss') })); });
const out = [];
for (const s of steps) {
  await p.evaluate(([ci, si]) => app.startStep(ci, si), [s.ci, s.lv]); await p.waitForTimeout(1200);
  await p.screenshot({ path: `screenshots/review-ch${s.ci + 1}-start.png` });
  const info = await p.evaluate(() => ({ title: app.scene.title, goal: app.scene.goal, W: app.scene.L.W }));
  await p.evaluate(() => { const sc = app.scene, x = sc.L.W * 16 * 0.45; sc.players.forEach((pl, i) => { pl.x = x + i * 14; pl.y = 40; }); sc.titleT = 0; sc.snapCam(); }); await p.waitForTimeout(1500);
  await p.screenshot({ path: `screenshots/review-ch${s.ci + 1}-mid.png` });
  if (s.ci === 0) { await p.evaluate(() => { app.scene.players[0].vx = 0; app.scene.idleT = 7; }); await p.waitForTimeout(400); await p.screenshot({ path: 'screenshots/review-idle-exit-hint.png' }); }
  if (s.hub >= 0) { await p.evaluate(([ci, si]) => app.startStep(ci, si), [s.ci, s.hub]); await p.waitForTimeout(1200); await p.screenshot({ path: `screenshots/review-ch${s.ci + 1}-hub.png` }); info.hubGoal = await p.evaluate(() => app.scene.goal); }
  if (s.boss >= 0) { await p.evaluate(([ci, si]) => app.startStep(ci, si), [s.ci, s.boss]); await p.waitForTimeout(1500); await p.screenshot({ path: `screenshots/review-ch${s.ci + 1}-boss.png` }); }
  out.push({ ch: s.ci + 1, ...info });
}
console.log(JSON.stringify(out, null, 1));
console.log('ERRORS:', errs.length ? errs.slice(0, 6).join(' | ') : 'none'); await b.close();
