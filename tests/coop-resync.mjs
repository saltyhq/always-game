// RESYNC TEST: the guest must always follow the host's scene, even after a lost transition, a forced skip, or a missed cutscene advance.
// Usage: node tests/coop-resync.mjs [url]
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/'; const b = await webkit.launch(); const res = [];
const mk = async (vp) => (await (await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage());
const host = await mk({ width: 956, height: 440 }), guest = await mk({ width: 896, height: 414 }); const sleep = (ms) => host.waitForTimeout(ms);
await host.goto(url); await sleep(600); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); }); await host.waitForFunction(() => app.Net.code);
const code = await host.evaluate(() => app.Net.code); await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer);
const key = (p) => p.evaluate(() => JSON.stringify(app.desc)); const waitFollow = async (ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await key(host) === await key(guest)) return Date.now() - t; await sleep(100); } return -1; };
const check = (name, v, lim) => { const ok = v >= 0 && v <= lim; res.push({ name, ms: v, ok }); console.log(ok ? 'PASS' : 'FAIL', name, v + 'ms'); };
await host.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); const ci = CHAPTERS.findIndex(c => c.steps.some(s => s[1] === 'busker')); app.startStep(ci, CHAPTERS[ci].steps.findIndex(s => s[1] === 'busker')); }); check('normal transition (busker)', await waitFollow(4000), 1500);
// (a) guest misses a transition entirely (simulated lost 'scene'): guest is parked on another scene, host does not move
await guest.evaluate(() => app.goto({ s: 'step', ci: 0, si: 1 }, true)); check('guest parked elsewhere -> pulled back', await waitFollow(8000), 5000);
// (b) host force-skips the mini: the guest must follow every subsequent step
await sleep(500); await host.evaluate(() => { const s = app.scene; s.finish({ title: 'bot' }); }); await sleep(600); await host.evaluate(() => app.miniDone('busker', app.scene.res || {})); check('host force-skip -> next step', await waitFollow(5000), 1500);
for (let i = 0; i < 3; i++) { await host.evaluate(() => { if (app.scene.def) { app.scene.finish({ title: 'bot' }); app.miniDone(app.scene.def.id, {}); } else app.nextStep(); }); check('chained skip ' + i, await waitFollow(5000), 1500); }
// (c) guest drops its own connection during a transition, host moves on, guest rejoins
await guest.evaluate(() => app.Net.ws.close()); await sleep(200); await host.evaluate(() => app.nextStep()); await sleep(600); check('guest offline during transition -> follows after rejoin', await waitFollow(15000), 12000);
// (d) cutscene index: host advances without the guest hearing (lost 'cut')
await host.evaluate(() => app.goto({ s: 'step', ci: 4, si: 29 })); await waitFollow(4000); await sleep(800);
await host.evaluate(() => { const s = app.scene; if (s.constructor.name === 'CutScene') { s.chars = 1e9; s.advance(); s.chars = 1e9; s.advance(); } });
let t = Date.now(), ok = false; while (Date.now() - t < 6000) { const [h, g] = [await host.evaluate(() => app.scene.i), await guest.evaluate(() => app.scene.i)]; if (h === g) { ok = true; break; } await sleep(100); } res.push({ name: 'cutscene index catch-up', ok }); console.log(ok ? 'PASS' : 'FAIL', 'cutscene index catch-up', Date.now() - t + 'ms');
// (e) a choice only the (absent) guest can make must not hang the host
const ch = await host.evaluate(() => { const s = app.scene; return s.constructor.name === 'CutScene' ? s.lines.findIndex(l => l.choice) : -2; }); res.push({ name: 'dogsit has choice line', ok: ch >= 0, idx: ch }); console.log(ch >= 0 ? 'PASS' : 'FAIL', 'dogsit choice at line', ch);
console.log(JSON.stringify({ allPass: res.every(r => r.ok), res })); await b.close(); process.exit(res.every(r => r.ok) ? 0 : 1);
