// Per-scene performance profile. Usage:
//   node tests/perf-scenes.mjs --engine chromium --throttle 4 --vp 896x414 --dpr 2 --tag after-xr4 [--legacy] [--dur 4] [--set rep|all] [--only text] [--url URL] [--mode solo|direct|server]
// Writes docs/qa/perf-<tag>.json (per-scene fps, frame ms p50/p95/max, update/render ms, draw calls, hitches, quality level).
import { webkit, chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'fs';
const A = process.argv.slice(2); const arg = (k, d) => { const i = A.indexOf('--' + k); return i >= 0 ? (A[i + 1] && !A[i + 1].startsWith('--') ? A[i + 1] : true) : d; };
const engine = arg('engine', 'webkit'), throttle = +arg('throttle', 1), [VWd, VHd] = String(arg('vp', '956x440')).split('x').map(Number), dpr = +arg('dpr', 3);
const withAudio = !!arg('audio', false), legacy = !!arg('legacy', false), dur = +arg('dur', 4), set = arg('set', 'rep'), only = arg('only', ''), tag = arg('tag', 'run'), mode = arg('mode', 'solo');
let url = arg('url', 'http://127.0.0.1:8787/'); if (!url.endsWith('/')) url += '/'; const q = []; if (legacy) q.push('legacy=1'); const full = url + (q.length ? '?' + q.join('&') : '');
const b = await (engine === 'chromium' ? chromium : webkit).launch(engine === 'chromium' ? { args: ['--autoplay-policy=no-user-gesture-required'] } : {});
const ctx = await b.newContext({ viewport: { width: VWd, height: VHd }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true });
if (!withAudio) await ctx.addInitScript(() => { window.AudioContext = undefined; window.webkitAudioContext = undefined; }); // headless Chromium stalls ~400ms/frame with a live AudioContext once CPU-throttled >=4x: a lab artifact, so audio is off unless --audio
await ctx.addInitScript(() => { window.__raf = []; const o = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => o((t) => { window.__raf.push(t); if (window.__raf.length > 4000) window.__raf.splice(0, 2000); f(t); }); });
const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => { if (!/audio device/i.test(e.message)) errs.push(e.message); });
let cdp = null; if (engine === 'chromium' && throttle > 1) cdp = await ctx.newCDPSession(page);
async function setup(first) {
  if (!first) { await page.goto('about:blank'); }
  await page.goto(full, { timeout: 90000 }); await page.waitForTimeout(1500);
  await page.evaluate(() => { localStorage.clear(); app.Perf.record = true; app.Perf.enableCounting(() => app.bg); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); app.titleStarted = true; });
  if (cdp) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
}
await setup(true);
// scene list
const steps = await page.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); const out = []; CHAPTERS.forEach((c, ci) => c.steps.forEach((s, si) => out.push({ ci, si, type: s[0], id: s[1] }))); return out; });
let list = [{ name: 'title', go: 'title' }, { name: 'settings', go: 'settings' }, { name: 'map', go: 'map' }];
const seenMini = new Set(); let cutN = 0;
for (const s of steps) {
  const keep = set === 'all' || s.type === 'level' || s.type === 'boss' || (s.type === 'mini' && !seenMini.has(s.id) && seenMini.add(s.id)) || (s.type === 'cut' && (cutN++ % 4 === 0));
  if (keep) list.push({ name: s.type + ':' + s.id + '@' + s.ci + '-' + s.si, step: [s.ci, s.si], type: s.type });
}
if (only) list = list.filter(x => x.name.includes(only));
const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
const R = { tag, engine, throttle, vp: VWd + 'x' + VHd, dpr, legacy, url: full, dur, scenes: {} };
let stalls = 0;
for (const sc of list) {
  for (let attempt = 0; attempt < 4; attempt++) {
  try {
    await page.keyboard.up('ArrowRight');
    const buildMs = await page.evaluate((sc) => { const t0 = performance.now(); if (sc.step) app.startStep(sc.step[0], sc.step[1]); else app.goto({ s: sc.go }); return performance.now() - t0; }, sc);
    await page.waitForTimeout(1300);
    if (sc.type === 'mini') { await page.keyboard.press('Space'); await page.waitForTimeout(400); await page.keyboard.press('Space'); await page.waitForTimeout(600); }
    if (sc.type === 'level' || sc.type === 'boss') await page.keyboard.down('ArrowRight');
    await page.evaluate(() => { app.Perf.reset(); app.Perf.record = true; window.__raf.length = 0; });
    const t0 = Date.now(); let k = 0;
    while (Date.now() - t0 < dur * 1000) { await page.waitForTimeout(500); k++; if (sc.type === 'level' || sc.type === 'boss') { if (k % 2) await page.keyboard.press('Space'); else await page.keyboard.press('KeyX'); } if (sc.type === 'mini' && k % 3 === 0) await page.keyboard.press('Space'); }
    const d = await page.evaluate(() => ({ raw: app.Perf.raw, raf: window.__raf.slice(), level: app.Perf.level, fx: app.scene && app.scene.fx ? app.scene.fx.p.length : 0, draws: app.Perf.drawsLast, sceneName: app.scene && app.scene.constructor.name, hitches: app.Perf.hitches, state: app.paused ? 'paused' : 'ok' }));
    const ft = d.raw.map(r => r[0]).slice(2), up = d.raw.map(r => r[1]), rd = d.raw.map(r => r[2]); const rg = []; for (let i = 1; i < d.raf.length; i++) rg.push(d.raf[i] - d.raf[i - 1]);
    const secs = (d.raf.length ? (d.raf[d.raf.length - 1] - d.raf[0]) : dur * 1000) / 1000;
    R.scenes[sc.name] = { scene: d.sceneName, fps: +(d.raw.length / secs).toFixed(1), p50: +pct(ft, 0.5).toFixed(1), p95: +pct(ft, 0.95).toFixed(1), max: +Math.max(0, ...ft).toFixed(1), rafP95: +pct(rg, 0.95).toFixed(1), upd: +pct(up, 0.5).toFixed(2), rend: +pct(rd, 0.5).toFixed(2), updP95: +pct(up, 0.95).toFixed(2), rendP95: +pct(rd, 0.95).toFixed(2), draws: d.draws, fx: d.fx, q: d.level, hitches: d.hitches, buildMs: +buildMs.toFixed(0) };
    const r = R.scenes[sc.name]; r.attempts = attempt + 1;
    if (d.raf.length && r.rafP95 > 150 && attempt < 3 && engine === 'chromium') { stalls++; process.stdout.write('  (headless compositor stall ' + r.rafP95 + 'ms, retrying in a fresh page)\n'); await setup(false); continue; }
    console.log((r.p95 > 33.4 ? 'SLOW ' : 'ok   ') + sc.name.padEnd(28) + ' fps ' + String(r.fps).padStart(5) + '  p50 ' + String(r.p50).padStart(5) + '  p95 ' + String(r.p95).padStart(5) + '  max ' + String(r.max).padStart(6) + '  upd ' + r.upd + ' rend ' + r.rend + '  draws ' + r.draws + ' fx ' + r.fx + ' q' + r.q + ' build ' + r.buildMs + 'ms');
  break; } catch (e) { console.log('ERR ' + sc.name + ' ' + e.message.split('\n')[0]); R.scenes[sc.name] = { error: e.message.split('\n')[0] }; try { await setup(false); } catch (_) {} break; }
  }
}
await page.keyboard.up('ArrowRight');
const vals = Object.values(R.scenes).filter(s => !s.error); R.summary = { stallRetries: stalls, scenes: vals.length, medianFps: pct(vals.map(s => s.fps), 0.5), worstP95: Math.max(...vals.map(s => s.p95)), slowScenes: vals.filter(s => s.p95 > 33.4).length, errors: errs.slice(0, 5) };
console.log('SUMMARY', JSON.stringify(R.summary));
mkdirSync('docs/qa', { recursive: true }); writeFileSync('docs/qa/perf-' + tag + '.json', JSON.stringify(R, null, 1));
await b.close();
