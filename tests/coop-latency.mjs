// Online co-op latency check with two WebKit phones. Usage: node tests/coop-latency.mjs [url] [tag]
// Measures RTT/clock sync, partner smoothness, head boosts both ways, optimistic pickups, artifact pickup through a WiFi drop
// (guest and host reconnect mid-level without a reset), mini-game clock alignment, ping pong fairness and bandwidth.
import { webkit } from 'playwright'; import { writeFileSync, mkdirSync } from 'fs';
import { startStun } from './stun-lite.mjs';
const url = process.argv[2] || 'http://127.0.0.1:8787/', tag = process.argv[3] || 'local';
const wantDirect = /direct/i.test(tag) || process.argv.includes('direct');
const stun = wantDirect ? await startStun() : null;
const b = await webkit.launch(); const errs = []; const R = { url, tag, wantDirect, stun: stun && stun.url, checks: {} }; const ok = (k, pass, info) => { R.checks[k] = { pass: !!pass, ...(info || {}) }; console.log((pass ? 'ok   ' : 'FAIL ') + k + (info ? ' ' + JSON.stringify(info) : '')); };
const mk = async (n, vp) => { const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); await ctx.addInitScript((d) => { window.__NET_ALLOW_DIRECT = d; }, wantDirect); if (stun) await ctx.addInitScript((ice) => { window.__NET_ICE = ice; }, { iceServers: [{ urls: stun.url }] }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(n + ' PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/audio device|WebSocket/i.test(m.text())) errs.push(n + ': ' + m.text()); }); return p; };
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 896, height: 414 });
const sleep = ms => host.waitForTimeout(ms);
await host.goto(url, { timeout: 90000 }); await sleep(800); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); }); await host.waitForFunction(() => app.Net.code, null, { timeout: 60000 });
const code = await host.evaluate(() => app.Net.code); await guest.goto(url + '?room=' + code, { timeout: 90000 }); await host.waitForFunction(() => app.Net.peer, null, { timeout: 30000 });
if (wantDirect) {
  await host.waitForFunction(() => app.Net.direct, null, { timeout: 20000 });
  await guest.waitForFunction(() => app.Net.direct, null, { timeout: 20000 });
}
await sleep(wantDirect ? 2500 : 7000);
const path = await host.evaluate(() => ({ direct: app.Net.direct, path: (app.Net.stats()||{}).path, ping: app.Net.ping }));
R.path = path; ok(wantDirect ? 'using direct DataChannel' : 'using server relay (direct off)', wantDirect ? path.direct && path.path === 'direct' : !path.direct, path);
const S = async p => p.evaluate(() => app.Net.stats());
R.rttHost = await S(host); R.rttGuest = await S(guest); console.log('RTT host', JSON.stringify(R.rttHost)); console.log('RTT guest', JSON.stringify(R.rttGuest));
R.clockDiffMs = Math.abs(R.rttHost.offset - R.rttGuest.offset); ok('clock sync (host vs guest offset)', R.clockDiffMs < Math.max(15, (R.rttHost.min + R.rttGuest.min) / 4), { diffMs: R.clockDiffMs });
const find = (type, id) => host.evaluate(async ([type, id]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && (!id || s[1] === id)); if (si >= 0) return [ci, si]; } return null; }, [type, id]);
// ---- level ----
const lv = await find('level', '1-1'); await host.evaluate(([ci, si]) => app.startStep(ci, si), lv);
await guest.waitForFunction(() => app.scene && app.scene.players, null, { timeout: 15000 }); await sleep(2500);
for (const p of [host, guest]) await p.evaluate(() => { app.toasts.length = 0; for (const pl of app.scene.players) { pl.inv = 99; pl.hp = pl.max; } });
// partner smoothness: each phone walks right; the other samples the partner's on-screen x every frame
// wait until the partner visibly starts moving, then sample [time, x] every frame for 1.5 s (per-frame steps normalised to 60 fps)
const sample = (p, slot) => p.evaluate((slot) => new Promise(r => { const pl = () => app.scene.players[slot]; const x0 = pl().rx; const xs = []; let t0 = 0; const f = () => { const t = performance.now(); if (!t0) { if (Math.abs(pl().rx - x0) > 3) t0 = t; requestAnimationFrame(f); return; } xs.push([t, pl().rx]); if (t - t0 < 1500) requestAnimationFrame(f); else r(xs); }; requestAnimationFrame(f); }), slot);
const smooth = xs => { const d = xs.slice(1).map((x, i) => (x[1] - xs[i][1]) / Math.max(1, x[0] - xs[i][0]) * 16.67).slice(5); const mean = d.reduce((a, b) => a + b, 0) / d.length; const sd = Math.sqrt(d.reduce((a, b) => a + (b - mean) ** 2, 0) / d.length); return { frames: d.length, meanStep: +mean.toFixed(2), sd: +sd.toFixed(2), maxStep: +Math.max(...d.map(Math.abs)).toFixed(2), stalls: d.filter(v => Math.abs(v) < 0.05).length }; };
const gxP = sample(host, 1); await guest.keyboard.down('ArrowRight'); const gx = await gxP; await guest.keyboard.up('ArrowRight'); await sleep(1500);
const hxP = sample(guest, 0); await host.keyboard.down('ArrowRight'); const hx = await hxP; await host.keyboard.up('ArrowRight');
R.smoothHostSeesGuest = smooth(gx); R.smoothGuestSeesHost = smooth(hx); await sleep(2000);
ok('partner motion smooth on host', R.smoothHostSeesGuest.maxStep < 6 && R.smoothHostSeesGuest.sd < 1 && R.smoothHostSeesGuest.stalls < 10, R.smoothHostSeesGuest);
ok('partner motion smooth on guest', R.smoothGuestSeesHost.maxStep < 6 && R.smoothGuestSeesHost.sd < 1 && R.smoothGuestSeesHost.stalls < 10, R.smoothGuestSeesHost);
// head boosts: rider stands on the booster's head, booster presses act; rider's own phone must launch
const boost = async (rider, rslot, booster, bslot) => {
  const pos = await booster.evaluate((b) => { const s = app.scene, q = s.players[b]; q.vx = 0; return { x: q.x, y: q.y }; }, bslot);
  await rider.evaluate(([r, pos]) => { const p = app.scene.players[r]; p.x = pos.x; p.y = pos.y - 14 - 1; p.vx = 0; p.vy = 0; }, [rslot, pos]);
  await sleep(1200); // let the rider land and the booster see it
  const before = await rider.evaluate((r) => { const p = app.scene.players[r]; return { on: !!(p.standOn && p.standOn.partner), y: p.y }; }, rslot);
  await rider.evaluate((r) => { const p = app.scene.players[r]; window.__minVy = 0; const f = () => { window.__minVy = Math.min(window.__minVy, p.vy); if (window.__minVy > -500) requestAnimationFrame(f); }; requestAnimationFrame(f); }, rslot);
  await booster.keyboard.press('KeyX'); await sleep(900);
  return { riderOnHead: before.on, minVy: Math.round(await rider.evaluate(() => window.__minVy)) };
};
R.boostGuestOnHost = await boost(guest, 1, host, 0); ok('host boosts guest (boost resolved on guest phone)', R.boostGuestOnHost.minVy < -500, R.boostGuestOnHost);
await sleep(800); R.boostHostOnGuest = await boost(host, 0, guest, 1); ok('guest boosts host (was broken: host ignored guest toss)', R.boostHostOnGuest.minVy < -500, R.boostHostOnGuest);
await sleep(800);
// optimistic pickup: guest takes a gem -> shown instantly on guest, confirmed by host, counted once
const gem = await host.evaluate(() => { const s = app.scene; const g = s.L.gems.find(g => !s.collected.has(g.id)); return g && { id: g.id, x: g.x, y: g.y }; });
const gems0 = await host.evaluate(() => app.scene.stats.gems);
const tGem = await guest.evaluate(async (g) => { const s = app.scene, p = s.players[1]; p.x = g.x; p.y = g.y + 7; p.vx = p.vy = 0; const t0 = performance.now(); await new Promise(r => { const f = () => { if (s.collected.has(g.id) || performance.now() - t0 > 2000) r(); else requestAnimationFrame(f); }; f(); }); return Math.round(performance.now() - t0); }, gem);
const conf = await host.evaluate(async (id) => { const t0 = performance.now(); while (!(app.scene.gotGem && app.scene.gotGem.has(id)) && performance.now() - t0 < 4000) await new Promise(r => setTimeout(r, 10)); return Math.round(performance.now() - t0); }, gem.id);
await sleep(1500); const gems1 = await host.evaluate(() => app.scene.stats.gems); const gStill = await guest.evaluate((id) => app.scene.collected.has(id), gem.id);
R.pickup = { guestSeesMs: tGem, hostConfirmMs: conf, counted: gems1 - gems0, guestKeepsIt: gStill }; ok('optimistic gem pickup (instant, confirmed, counted once)', tGem < 100 && conf < 3000 && gems1 - gems0 === 1 && gStill, R.pickup);
// artifact through a WiFi drop: guest socket dies, guest grabs the artifact offline, reconnects; host must get it; no level reset
const art = await host.evaluate(() => { const a = app.scene.L.artifacts[0]; return a && { id: a.id, x: a.x, y: a.y }; });
await guest.evaluate(() => { app.scene.__tag = 'same-scene'; });
await guest.evaluate((a) => { app.Net.ws.close(); const p = app.scene.players[1]; p.x = a.x; p.y = a.y + 7; p.vx = p.vy = 0; }, art);
await sleep(300); const gpos = await guest.evaluate(() => ({ x: Math.round(app.scene.players[1].x), y: Math.round(app.scene.players[1].y) }));
await guest.waitForFunction(() => app.Net.peer, null, { timeout: 20000 }); await sleep(2500);
const ah = await host.evaluate((id) => ({ got: app.scene.collected.has('a'), prog: app.progress.artifacts.includes(id) }), art.id);
const gs = await guest.evaluate(() => ({ tag: app.scene.__tag, x: Math.round(app.scene.players[1].x), y: Math.round(app.scene.players[1].y), reconnects: app.Net.reconnects }));
R.drop = { artifact: art.id, host: ah, guestAfter: gs, guestBefore: gpos }; ok('guest WiFi drop: artifact kept + no level reset', ah.got && ah.prog && gs.tag === 'same-scene' && Math.abs(gs.x - gpos.x) < 40, R.drop);
// host WiFi drop: same room code, guest keeps its scene
await host.evaluate(() => { app.scene.__tag = 'host-scene'; app.Net.ws.close(); }); await sleep(500);
await host.waitForFunction(() => app.Net.peer, null, { timeout: 20000 }); await sleep(2000);
const hd = { code: await host.evaluate(() => app.Net.code), hostTag: await host.evaluate(() => app.scene.__tag), guestTag: await guest.evaluate(() => app.scene.__tag), guestPeer: await guest.evaluate(() => app.Net.peer) };
R.hostDrop = hd; ok('host WiFi drop: same room, both keep playing', hd.code === code && hd.hostTag === 'host-scene' && hd.guestTag === 'same-scene' && hd.guestPeer, hd);
// bandwidth during play
const bw = async p => { const a = await p.evaluate(() => ({ b: app.Net.sentBytes, m: app.Net.sentMsgs })); await sleep(3000); const c = await p.evaluate(() => ({ b: app.Net.sentBytes, m: app.Net.sentMsgs })); return { bytesPerSec: Math.round((c.b - a.b) / 3), msgsPerSec: Math.round((c.m - a.m) / 3), avgMsgBytes: Math.round((c.b - a.b) / Math.max(1, c.m - a.m)) }; };
const [bh, bg] = await Promise.all([bw(host), bw(guest)]); R.bandwidth = { host: bh, guest: bg }; ok('bandwidth (host + guest)', bh.bytesPerSec < 12000 && bg.bytesPerSec < 6000, R.bandwidth);
// ---- mini clock: violin rhythm mini, guest pt vs host pt on the shared clock ----
const vi = await find('mini', 'violin'); await host.evaluate(([ci, si]) => app.startStep(ci, si), vi); await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'violin', null, { timeout: 15000 });
await sleep(900); await host.keyboard.press('Space'); await guest.keyboard.press('Space');
await host.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 15000 }); await guest.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 15000 }); await sleep(3000);
const errsPt = []; for (let k = 0; k < 10; k++) { errsPt.push(await guest.evaluate(() => Math.round((app.scene.ptErr || 0) * 1000))); await sleep(200); }
R.miniClock = { ptErrMs: errsPt, maxAbs: Math.max(...errsPt.map(Math.abs)) }; ok('mini clock alignment (guest pt vs host pt now)', R.miniClock.maxAbs < 120, R.miniClock);
// ---- ping pong fairness: both phones track the ball they see, perfectly; the guest should not lose points to lag ----
const pp = await find('mini', 'pingpong'); await host.evaluate(([ci, si]) => app.startStep(ci, si), pp); await guest.waitForFunction(() => app.scene && app.scene.constructor.name === 'PingPong', null, { timeout: 15000 }); await sleep(800);
const track = (p, side) => p.evaluate((side) => { window.__trk = setInterval(() => { const s = app.scene; if (!s || !s.pad) return; s.pad[side] += (s.by - s.pad[side]) * 0.5; }, 16); }, side);
await track(host, 0); await track(guest, 1); await sleep(20000);
const ppr = await host.evaluate(() => ({ score: app.scene.score, best: app.scene.best, rally: app.scene.rally, state: app.scene.state }));
for (const p of [host, guest]) await p.evaluate(() => clearInterval(window.__trk));
R.pingpong = ppr; ok('ping pong: perfect guest tracking never loses to lag', ppr.score[0] === 0 && ppr.score[1] === 0 && ppr.best >= 6, ppr);
R.rttHostEnd = await S(host); R.rttGuestEnd = await S(guest); R.errors = errs;
mkdirSync('docs/qa', { recursive: true }); writeFileSync(`docs/qa/coop-latency-${tag}.json`, JSON.stringify(R, null, 1));
const fails = Object.entries(R.checks).filter(([, v]) => !v.pass).map(([k]) => k);
console.log('RTT end host', JSON.stringify(R.rttHostEnd), 'guest', JSON.stringify(R.rttGuestEnd)); console.log('FAILS:', fails.length ? fails.join(' | ') : 'none'); console.log('ERRORS:', errs.length ? errs.slice(0, 8).join(' | ') : 'none');
await b.close(); try { stun && stun.close(); } catch (e) {}

