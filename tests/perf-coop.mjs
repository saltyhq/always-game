// Solo vs co-op FPS in WebKit at DPR 3. Usage: node tests/perf-coop.mjs [url] [tag] [server|direct] [--legacy]
// Two phones (956x440 and 896x414, both dpr 3) walk/jump in a level for 8 s each; frame times come from the in-game Perf recorder.
import { webkit } from 'playwright'; import { writeFileSync } from 'fs';
import { startStun } from './stun-lite.mjs';
const url = process.argv[2] || 'http://127.0.0.1:8787/', tag = process.argv[3] || 'coop', mode = process.argv[4] || 'server', legacy = process.argv.includes('--legacy');
const stun = mode === 'direct' ? await startStun() : null; const q = legacy ? '?legacy=1' : ''; const qual = process.argv.includes('--max') ? 'high' : 'auto';
const b = await webkit.launch(); const R = { url, tag, mode, legacy, dpr: 3, scenes: {} };
const mk = async (vp) => { const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 3, hasTouch: true, isMobile: true }); await ctx.addInitScript((d) => { window.__NET_ALLOW_DIRECT = d; }, !!stun); if (stun) await ctx.addInitScript((ice) => { window.__NET_ICE = ice; }, { iceServers: [{ urls: stun.url }] }); const p = await ctx.newPage(); p.on('pageerror', e => console.log('pageerror', e.message)); return p; };
const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
const sum = (raw, raf) => { const ft = raw.map(r => r[0]).slice(2); const secs = Math.max(1, (raf[raf.length - 1] - raf[0]) / 1000); return { fps: +(raw.length / secs).toFixed(1), p50: +pct(ft, .5).toFixed(1), p95: +pct(ft, .95).toFixed(1), max: +Math.max(0, ...ft).toFixed(1), upd: +pct(raw.map(r => r[1]), .5).toFixed(2), rend: +pct(raw.map(r => r[2]), .5).toFixed(2) }; };
const rec = (p) => p.evaluate(() => { window.__raf = []; const o = window.requestAnimationFrame.bind(window); app.Perf.reset(); app.Perf.record = true; });
const grab = (p) => p.evaluate(() => ({ raw: app.Perf.raw, raf: app.Perf.rafLog || [] }));
const init = (p) => p.addInitScript(() => { window.__r = []; });
async function measure(pages, label, ms) {
  for (const p of pages) await p.evaluate(() => { app.Perf.reset(); app.Perf.record = true; app.Perf.rafLog = []; if (!app.Perf._wrapped) { app.Perf._wrapped = true; const t = app.Perf.tickRaf.bind(app.Perf); app.Perf.tickRaf = (x) => { app.Perf.rafLog.push(x); t(x); }; } });
  for (const p of pages) await p.keyboard.down('ArrowRight');
  const t0 = Date.now(); let k = 0; while (Date.now() - t0 < ms) { await pages[0].waitForTimeout(600); k++; for (const p of pages) await p.keyboard.press(k % 2 ? 'Space' : 'KeyX'); }
  for (const p of pages) await p.keyboard.up('ArrowRight');
  const out = {}; for (let i = 0; i < pages.length; i++) { const d = await grab(pages[i]); out[i === 0 ? 'host' : 'guest'] = sum(d.raw, d.raf); out[i === 0 ? 'host' : 'guest'].q = await pages[i].evaluate(() => app.Perf.level); out[i === 0 ? 'host' : 'guest'].rafFps = +(d.raf.length * 1000 / Math.max(1, d.raf[d.raf.length - 1] - d.raf[0])).toFixed(1); }
  R.scenes[label] = out; console.log(label.padEnd(28), JSON.stringify(out));
}
// ---- solo ----
const solo = await mk({ width: 956, height: 440 }); await solo.goto(url + q); await solo.waitForTimeout(1500);
await solo.evaluate(() => { localStorage.clear(); app.Perf.enableCounting(() => app.bg); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); app.titleStarted = true; });
await solo.evaluate((qq) => { app.Perf.qualityPref = qq; }, qual);
for (const [name, st] of [['solo level 1-1', [0, 6]], ['solo level NO-2', [2, 10]], ['solo level 6-3', [9, 5]], ['solo boss david', [4, 17]]]) { await solo.evaluate(([a, c]) => app.startStep(a, c), st); await solo.waitForTimeout(2000); await measure([solo], name, 8000); }
await solo.context().close();
// ---- co-op ----
const host = await mk({ width: 956, height: 440 }), guest = await mk({ width: 896, height: 414 });
await host.goto(url + q, { timeout: 90000 }); await host.waitForTimeout(800); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); }); await host.waitForFunction(() => app.Net.code, null, { timeout: 8000 });
const code = await host.evaluate(() => app.Net.code); await guest.goto(url + '?room=' + code + (legacy ? '&legacy=1' : ''), { timeout: 90000 }); await host.waitForFunction(() => app.Net.peer, null, { timeout: 30000 });
if (mode === 'direct') { await host.waitForFunction(() => app.Net.direct, null, { timeout: 25000 }); await guest.waitForFunction(() => app.Net.direct, null, { timeout: 25000 }); } else await host.waitForTimeout(6000);
R.path = await host.evaluate(() => ({ direct: app.Net.direct, ping: app.Net.ping }));
for (const p of [host, guest]) await p.evaluate((qq) => { app.Perf.enableCounting(() => app.bg); app.Perf.qualityPref = qq; }, qual);
for (const [name, st] of [['coop level 1-1', [0, 6]], ['coop level NO-2', [2, 10]], ['coop level 6-3', [9, 5]], ['coop boss david', [4, 17]]]) {
  await host.evaluate(([a, c]) => app.startStep(a, c), st); await guest.waitForFunction(() => app.scene && app.scene.players, null, { timeout: 20000 }).catch(() => {}); await host.waitForTimeout(2500);
  for (const p of [host, guest]) await p.evaluate(() => { if (app.scene && app.scene.players) for (const pl of app.scene.players) { pl.inv = 99; pl.hp = pl.max; } });
  await measure([host, guest], name + ' (' + mode + ')', 8000);
}
writeFileSync('docs/qa/perf-' + tag + '.json', JSON.stringify(R, null, 1)); await b.close(); if (stun && stun.close) stun.close(); process.exit(0);
