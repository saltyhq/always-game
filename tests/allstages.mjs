// Builds every campaign step (cutscenes, levels, bosses, minis), secrets and challenges; renders a few frames of each.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 896, height: 414 }, deviceScaleFactor: 2 })).newPage(); const errs = [];
p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 2).join(' | '))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(url); await p.waitForTimeout(600);
const out = await p.evaluate(async () => {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms)); const res = []; app.mode = 'solo'; app.chars = ['james', 'sarah'];
  const C = (await import('./js/campaign.js')); let totalW = 0, levels = 0;
  for (let ci = 0; ci < C.CHAPTERS.length; ci++) for (let si = 0; si < C.CHAPTERS[ci].steps.length; si++) {
    const [type, id] = C.CHAPTERS[ci].steps[si]; const t0 = performance.now();
    try { app.startStep(ci, si); await sleep(120); const sc = app.scene; let info = type + ':' + id; if (sc.L && sc.L.gems) { info += ' W=' + sc.L.W + ' gems=' + sc.L.gems.length + ' en=' + (sc.enemies || []).length; if (type === 'level') { totalW += sc.L.W; levels++; } } res.push(info + ' ' + Math.round(performance.now() - t0) + 'ms'); } catch (e) { res.push('FAIL ' + type + ':' + id + ' ' + e.message); }
  }
  for (const k of Object.keys(C.SECRETS)) { try { app.goto({ s: 'secret', id: k, ret: { x: 40, y: 100, ci: 0, si: 1 } }); await sleep(80); res.push('secret ' + k + ' W=' + app.scene.L.W); } catch (e) { res.push('FAIL secret ' + k + ' ' + e.message); } }
  for (const k of Object.keys(C.CHALLENGES)) { try { app.goto({ s: 'challenge', id: k }); await sleep(80); res.push('challenge ' + k + ' W=' + app.scene.L.W); } catch (e) { res.push('FAIL challenge ' + k + ' ' + e.message); } }
  for (const s of ['journal', 'credits', 'map', 'title', 'join']) { try { app.goto({ s }); await sleep(80); res.push('screen ' + s + ' ok'); } catch (e) { res.push('FAIL ' + s + ' ' + e.message); } }
  res.push('TOTAL level width tiles ' + totalW + ' in ' + levels + ' levels; run-only seconds ~' + Math.round(totalW * 16 / 105));
  return res;
});
console.log(out.join('\n')); console.log('ERRORS:', errs.slice(0, 10).join('\n') || 'none'); await b.close();
