// A mini's results card leaves on the wall clock (~9 s) even when the frame clock crawls (throttled/overloaded phone).
// Regression guard written while chasing the overnight campaign "stuck in done" softlocks (not reproducible; this path already works).
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const p = await b.newPage(); await p.goto(url); await p.waitForTimeout(800);
await p.evaluate(async () => { localStorage.removeItem('always_progress'); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); const { CHAPTERS } = await import('./js/campaign.js'); for (let c = 0; c < CHAPTERS.length; c++) { const i = CHAPTERS[c].steps.findIndex(s => s[1] === 'tug'); if (i >= 0) { app.startStep(c, i); return; } } });
await p.waitForTimeout(800);
const r = await p.evaluate(async () => { const sc = app.scene, d0 = JSON.stringify(app.desc); sc.finish2({ title: 'x', text: 'y' }); app.tick = () => {}; // freeze the real loop
  const t0 = Date.now(); while (Date.now() - t0 < 12000 && app.scene === sc) { sc.update(0.001); await new Promise(r => setTimeout(r, 100)); }
  return { left: app.scene !== sc, sec: (Date.now() - t0) / 1000, doneT: sc.doneT, d0, d1: JSON.stringify(app.desc) }; });
console.log(JSON.stringify(r)); console.log(r.left && r.sec < 11 ? 'ALL PASS' : 'FAIL'); await b.close(); process.exit(r.left ? 0 : 1);
