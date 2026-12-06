// CO-OP CAMPAIGN UNDER REAL/INJECTED LATENCY (derived from tests/campaign.mjs). Usage: node tests/coop-campaign.mjs [url] [tag]
// Adds: per-chapter pass/fail, guest-follows-host timing for every step, mini result agreement, artifact parity, RTT samples.
// FULL CAMPAIGN, TWO PHONES ONLINE: host (iPhone 16 Pro Max) + guest (iPhone XR) play every step in order through the real
// step flow (cutscenes, minis, levels, secret rooms, bosses, results) to the credits, then every challenge.
// Inputs: cutscenes = real key presses on both phones (guest advances over the network); minis = real taps/keys on both phones
// (billiards/ping pong aim/track like a player); levels = each phone warps ITS OWN hero onto every artifact, keepsake, secret door
// and the exit, so the game's own pickup/trigger/sync code runs (geometric reachability is proven separately by tests/reach.mjs);
// bosses = host lands hits on whatever weak point is currently open. Anything stuck past its time limit is logged as a softlock and forced on.
import { webkit } from 'playwright'; import { writeFileSync, mkdirSync } from 'fs';
const url = process.argv[2] || 'http://localhost:8787/', tag = process.argv[3] || 'local';
// chunked runs: argv[4] = start step 'ci-si' (default 0-0), argv[5] = last chapter index to play (default: all + credits + challenges)
const [startCi, startSi] = (process.argv[4] || '0-0').split('-').map(Number), stopCi = process.argv[5] !== undefined ? +process.argv[5] : null, partialRun = stopCi !== null || startCi > 0 || startSi > 0;
const b = await webkit.launch(); const errs = [];
const mk = async (n, vp) => { const p = await (await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
  p.on('pageerror', e => errs.push(n + ' PAGEERR ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(0, 2).join(' | '))); p.on('console', m => { if (m.type() === 'error' && !/audio device/i.test(m.text())) errs.push(n + ': ' + m.text()); }); return p; };
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 896, height: 414 });
await host.goto(url, { timeout: 120000 }); await host.waitForTimeout(700);
await host.evaluate(() => { localStorage.clear(); app.hostOnline(); }); await host.waitForFunction(() => app.Net.code, null, { timeout: 10000 });
const code = await host.evaluate(() => app.Net.code); await guest.goto(url + '?room=' + code, { timeout: 120000 }); await host.waitForFunction(() => app.Net.peer, null, { timeout: 10000 });
console.log('room', code, 'guest joined');
const sleep = (ms) => host.waitForTimeout(ms);
const st = (p) => p.evaluate(() => { const s = app.scene; const d = app.desc || {}; return { s: d.s, ci: d.ci, si: d.si, id: d.id, sc: s && s.constructor.name, ph: s && s.phase, doneT: s && s.doneT, fin: s && (s.finished || s.fin), cut: s && s.id, pend: !!(s && s.pendingChoice), i: s && s.i }; });
const tapBtn = async (p, id) => { const r = await p.evaluate((id) => { const bt = app.scene && app.scene.btn && app.scene.btn.list.find(b => b.id === id); if (!bt) return null; const c = document.querySelector('canvas').getBoundingClientRect(); const k = c.width / app.VW; return { x: c.left + (bt.x + bt.w / 2) * k, y: c.top + (bt.y + bt.h / 2) * k }; }, id); if (r) await p.touchscreen.tap(r.x, r.y); return !!r; };
const warp = (p, x, y) => p.evaluate(([x, y]) => { const s = app.scene; if (!s || !s.players) return; const me = app.mode === 'online' ? (app.Net.isHost ? 0 : 1) : 0; const pl = s.players[me]; if (!pl) return; if (pl.state === 'bubble') pl.state = 'ok'; pl.x = x; pl.y = y; pl.vx = 0; pl.vy = 0; pl.hp = pl.max; pl.inv = 3; }, [x, y]);
const keepAlive = (p) => p.evaluate(() => { const s = app.scene; if (s && s.players) for (const pl of s.players) { pl.inv = Math.max(pl.inv || 0, 2); if (pl.hp < pl.max) pl.hp = pl.max; } });
const pump = (p) => p.evaluate(() => { const s = app && app.scene; if (s && s.wallCheck) s.wallCheck(); if (app && app.frame) app.frame(performance.now()); }) /* was Date.now(): an epoch timestamp poisoned app.lastFrameAt, so every real rAF frame was rejected as "too soon" and the game froze (the overnight coop softlocks) */.catch(() => {});
const steps = await host.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); return CHAPTERS.map(c => c.steps); });
const records = []; const softlocks = []; const desyncs = []; const follows = []; const rttS = []; const lunaSeen = new Set(); const dogsSeen = new Set(); const secretsEntered = new Set(); let cur = null; let t0 = Date.now(); let forced = false; let lunaRevive = null;
const LIMIT = { cut: 150, mini: 420, level: 80, boss: 150, results: 25 };
const writePartial = (extra) => { try { mkdirSync('docs/qa', { recursive: true }); writeFileSync('docs/qa/coop-campaign-' + tag + '-partial.json', JSON.stringify({ tag, url, at: new Date().toISOString(), records, softlocks, desyncs, follows, rttS, ...extra }, null, 1)); } catch (e) { console.log('partial save failed', e.message); } };
await host.evaluate(([c, s]) => { if (c > 0 || s > 0) app.progress.cur = { ci: c, si: s }; app.startStep(c, s); }, [startCi, startSi]);
let lastKey = '', since = Date.now(), lvState = {}, iter = 0, done = false;
while (!done) {
  iter++; let H;
  try { H = await st(host); } catch (e) { softlocks.push({ key: lastKey, what: 'st() ' + e.message }); await sleep(400); continue; }
  try { await pump(host); await pump(guest); const key = H.s === 'step' ? `${H.ci}-${H.si}` : H.s + ':' + (H.id || '') + ':' + (H.ci ?? '');
  if (iter % 40 === 0) { rttS.push({ h: await host.evaluate(() => app.Net.ping), g: await guest.evaluate(() => app.Net.ping) }); }
  if (key !== lastKey) { if (cur) { cur.sec = Math.round((Date.now() - t0) / 100) / 10; if (cur.type === 'mini') { cur.miniHost = await host.evaluate(() => app.scene && app.scene.res && app.scene.res.title).catch(() => null); } records.push(cur); } const prevCh = records.length > 1 && records[records.length-2].key; if (prevCh && String(prevCh).split('-')[0] !== String(key).split('-')[0]) { console.log('checkpoint chapter', prevCh); writePartial({ lastKey: key, checkpoint: 'chapter-change' }); }
    if (H.s === 'step' || H.s === 'secret' || H.s === 'results') { const want = await host.evaluate(() => JSON.stringify(app.desc)); const tf = Date.now(); let follow = -1; for (let k = 0; k < 150; k++) { const gd = await guest.evaluate(() => JSON.stringify(app.desc)).catch(() => ''); if (gd === want) { follow = Date.now() - tf; break; } await host.waitForTimeout(100); } follows.push({ key: H.s === 'step' ? `${H.ci}-${H.si}` : H.s, ms: follow }); if (follow < 0) desyncs.push({ key, what: 'guest did not follow host to ' + want }); Object.assign(H, await st(host)); }
    const stp = H.s === 'step' ? steps[H.ci][H.si] : null; cur = { key, type: stp ? stp[0] : H.s, id: stp ? stp[1] : H.id, forced: false }; t0 = Date.now(); lastKey = key; since = Date.now(); lvState = {};
    if (stp) process.stdout.write(`[${records.length}] ${H.ci + 1}.${H.si} ${stp[0]} ${stp[1]}\n`); }
  const age = (Date.now() - since) / 1000; const type = cur.type;
  if (H.sc === 'CreditsScene') { done = true; break; }
  if (stopCi !== null && H.s === 'step' && H.ci > stopCi) { done = true; break; }
  if (H.sc === 'MapScene' || H.sc === 'TitleScene') { softlocks.push({ key, what: 'dead end on ' + H.sc }); const nx = await host.evaluate(() => { const P = app.progress; for (let ci = 0; ci < 10; ci++) { const n = (window.__steps || [])[ci]; } return P.cur; }); await host.evaluate(() => app.nextStep ? app.startStep(app.cur.ci, app.cur.si + 1) : 0); await sleep(500); continue; }
  const lim = LIMIT[type] || 90;
  if (age > lim && H.sc !== 'ResultsScene') { const dg = { pt: await host.evaluate(() => app.scene && app.scene.pt).catch(() => null), stt: await host.evaluate(() => app.scene && app.scene.state).catch(() => null), score: await host.evaluate(() => app.scene && app.scene.score).catch(() => null), gpt: await guest.evaluate(() => app.scene && app.scene.pt).catch(() => null), gph: await guest.evaluate(() => app.scene && (app.scene.phase || app.scene.state)).catch(() => null), gdesc: await guest.evaluate(() => JSON.stringify(app.desc)).catch(() => null), gsc: await guest.evaluate(() => app.scene && app.scene.constructor.name).catch(() => null) };
    softlocks.push({ key, type, id: cur.id, what: `stuck ${Math.round(age)}s in ${H.sc} phase=${H.ph}`, diag: dg }); console.log('SOFTLOCK', key, JSON.stringify(dg)); cur.forced = true;
    await host.evaluate(() => { const s = app.scene; if (!s) { app.nextStep(); return; } if (s.def && s.phase === 'play' && s.finish) s.finish({ title: 'bot', text: '' }); else if (s.def) app.miniDone(s.def.id, s.res || {}); else if (s.state !== undefined) { s.state = 'done'; s.phase = 'done'; s.winner = s.winner || app.chars[0]; s.finished = true; app.miniDone(s.balls ? 'billiards' : 'pingpong', { winner: s.winner, best: s.best }); } else if (s.boss) { s.boss.hp = 1; s.boss.inv = 0; s.boss.die && s.boss.die(); } else if (s.players) { s.done = true; app.levelComplete(s.summary()); } else app.nextStep(); }); since = Date.now(); await sleep(600); continue; }
  if (H.sc === 'CutScene') {
    const who = iter % 3 === 0 ? guest : host;
    if (H.pend) await who.keyboard.press(iter % 2 ? 'Digit1' : 'Digit2'); else await who.keyboard.press('Space');
    const L = await host.evaluate(() => { const s = app.scene; return (s.props || []).some(p => p.type === 'luna' && (p.from === undefined || s.i >= p.from) && (p.until === undefined || s.i <= p.until)); }).catch(() => false);
    if (L) lunaSeen.add('cut:' + H.cut);
    await sleep(110);
  } else if (H.sc === 'ResultsScene') { await sleep(700); await tapBtn(host, 'next'); await sleep(700); }
  else if (H.sc === 'LevelScene') {
    await keepAlive(host); await keepAlive(guest);
    const info = await host.evaluate(() => { const s = app.scene, L = s && s.L; if (!L) return null; return { kind: s.kind, id: s.id, items: [...(L.artifacts || []).map(a => ['a', a.x, a.y, a.id]), ...(L.keeps || []).map(k => ['K' + k.id, k.x, k.y, k.id])], secrets: (L.secrets || []).map(d => [d.room, d.x, d.y]), exit: L.exits && L.exits[0] && [L.exits[0].x, L.exits[0].y], col: [...(s.collected || [])].filter(x => typeof x === 'string'), boss: !!s.boss, done: s.done, luna: !!(s.comp && s.comp.luna), dogs: s.comp ? s.comp.dogs.map(d => d.k) : [] }; }).catch(() => null);
    if (!info) { await sleep(250); continue; }
    if (info.id === '3-1' && !lvState.lunaRev) { lvState.lunaRev = 1; await host.evaluate(() => { app.scene.players[1].reviveCool = 1e6; }); await guest.evaluate(() => { const s = app.scene; s.toBubble(s.players[1]); s.players[1].hp = 0; s.players[1].reviveCool = 1e6; }); await sleep(1800); await guest.keyboard.press('KeyV'); await sleep(2600); lunaRevive = await host.evaluate(() => ({ state: app.scene.players[1].state, feather: app.progress.artifacts.includes('m418'), form: app.scene.comp.form })); await sleep(300); continue; }
    if (info.luna) lunaSeen.add('level:' + info.id); if (info.dogs.length) dogsSeen.add(info.id + ':' + info.dogs.join('+'));
    if (info.boss) { await host.evaluate(() => { const B = app.scene.boss; if (!B || B.dead || B.st === 'intro') return; const sc = app.scene; if (sc.plateOn) sc.plateOn = sc.plateOn.map(() => 1); if (B.toppled !== undefined && B.toppled && B.st === 'preach') B.cracks = 2; if (B.id === 'david' && B.st === 'p1') sc.proj.push({ x: B.x, y: B.y - 30, vx: 0, vy: 0, life: 1, kind: 'rposter0' }); /* Sarah sends a poster back */ for (const wp of B.weakpoints()) for (const k of ['punch', 'stomp', 'reflect']) { B.inv = 0; B.hit(k, B.id === 'david' ? wp[4] + '|s' : wp[4]); } }); await sleep(250); continue; }
    if (!lvState.items) lvState.items = 0;
    const todo = info.items.filter(it => !info.col.includes(it[0]));
    if (todo.length && lvState.items < 40) { const it = todo[0]; const idx = info.items.indexOf(it); const p = idx % 2 ? guest : host; await warp(p, it[1], it[2] + 7); lvState.items++; await sleep(300); continue; }
    const sec = H.s === 'step' && info.secrets.find(d => !secretsEntered.has(d[0]));
    if (sec) { await warp(host, sec[1], sec[2]); await host.evaluate(() => app.Input.keys.add('ArrowUp')); await sleep(400); await host.evaluate(() => app.Input.keys.delete('ArrowUp')); const n = await st(host); if (n.s === 'secret') { secretsEntered.add(sec[0]); } else if (!lvState.secTry) lvState.secTry = 1; else if (++lvState.secTry > 6) { softlocks.push({ key, what: 'secret door ' + sec[0] + ' did not open' }); secretsEntered.add(sec[0]); } continue; }
    if (info.exit) { await warp(host, info.exit[0], info.exit[1]); await warp(guest, info.exit[0] - 4, info.exit[1]); }
    await sleep(350);
  } else { // minis (Duo, billiards, ping pong)
    if (H.ph === 'done' && !lvState.resChk) { lvState.resChk = 1; await sleep(600); const hr = await host.evaluate(() => app.scene.res && app.scene.res.title).catch(() => null), gr = await guest.evaluate(() => app.scene && app.scene.res && app.scene.res.title).catch(() => null); if (hr !== gr) desyncs.push({ key, what: `mini result host="${hr}" guest="${gr}"` }); }
    if (H.sc === 'Billiards') { for (const p of [host, guest]) await p.evaluate(() => { const s = app.scene; if (s.phase === 'aim' && s.myTurn) { const c = s.balls[0]; const t = s.balls.find(b => b.n > 0 && !b.in); if (c && t) { const a = Math.atan2(t.y - c.y, t.x - c.x) + (Math.random() - 0.5) * 0.1; s.shoot(Math.cos(a) * 380, Math.sin(a) * 380); } } }); await sleep(400); }
    else if (H.sc === 'PingPong') { for (const p of [host, guest]) await p.evaluate(() => { const s = app.scene; const side = s.mySide(); if (side < 0 || s.state !== 'play') return; const nw = performance.now(); if (!(nw < s._mt)) { s._miss = Math.random() < 0.55; s._mt = nw + 1800; } const tgt = s._miss ? (s._missDir || (s._missDir = Math.random() < 0.5 ? 8 : s.h - 8)) : s.by; s.pad[side] += (tgt - s.pad[side]) * 0.85; if (!s._miss) s._missDir = 0; }); await sleep(60); }
    else if (await host.evaluate(() => !!(app.scene.def && app.scene.stage !== undefined && app.scene.knots))) { // Hammock: each phone ties on the mark, both pull, then alternate swings
      for (const p of [host, guest]) { const stg = await p.evaluate(() => { const s = app.scene, me = s.me; if (s.phase !== 'play') { app.Input.pressedKeys.add('Space'); return 'x'; } if (s.stage === 'tie' && Math.abs(s.mark(me) - 0.5) < 0.08) app.Input.pressedKeys.add('Space'); if (s.stage === 'swing' && s.last !== me) app.Input.pressedKeys.add('Space'); if (s.stage === 'climb') app.Input.pressedKeys.add('Space'); return s.stage; }); if (stg === 'pull') await p.keyboard.down('Space'); else await p.keyboard.up('Space'); } await sleep(40); }
    else if (await host.evaluate(() => !!(app.scene.def && app.scene.grip))) { // Hold On: both phones hold
      for (const p of [host, guest]) { const ph = await p.evaluate(() => app.scene.phase); if (ph === 'play') await p.keyboard.down('Space'); else { await p.keyboard.up('Space'); await p.keyboard.press('Space'); } } await sleep(300); }
    else if (await host.evaluate(() => !!(app.scene.def && app.scene.SH))) { // Spartaints: host bot cooks prep; the guest taps the line station its own plan picks (real taps over the network)
      await host.evaluate(() => { const s = app.scene; if (s.phase === 'play') s.botBoth = true; else app.Input.pressedKeys.add('Space'); });
      const pt = await guest.evaluate(() => { const s = app.scene; if (s.phase !== 'play') { app.Input.pressedKeys.add('Space'); return null; } const C = s.C[1]; if (C.go >= 0 && !C.arr) return null; const j = s.plan(1); if (j < 0 || !s.S[j]) return null; const r = document.querySelector('canvas').getBoundingClientRect(), k = r.width / app.VW; return [r.left + s.S[j].x * k, r.top + s.S[j].y * k]; });
      if (pt) { await guest.mouse.move(pt[0], pt[1]); await guest.mouse.down(); await sleep(110); await guest.mouse.up(); } await sleep(150); }
    else {
      for (const p of [host, guest]) { if (Math.random() < 0.6) await p.keyboard.press('Space'); else { const vp = p.viewportSize(); await p.touchscreen.tap(vp.width * (0.15 + Math.random() * 0.7), vp.height * (0.3 + Math.random() * 0.6)); } }
      await sleep(120 + Math.random() * 150);
    }
  }
  } catch (e) { softlocks.push({ key: lastKey, what: 'loop ' + (e.message || e).toString().slice(0, 180) }); await sleep(400); }
}
if (cur) { cur.sec = Math.round((Date.now() - t0) / 100) / 10; records.push(cur); }
console.log(partialRun ? 'CHUNK DONE after' : 'REACHED CREDITS after', records.length, 'screens');
const G = await guest.evaluate(() => app.scene.constructor.name); console.log('guest on', G);
// challenges (extras) on both phones
const chal = {};
for (const id of stopCi !== null ? [] : await host.evaluate(async () => Object.keys((await import('./js/campaign.js')).CHALLENGES))) {
  await host.evaluate((id) => app.goto({ s: 'challenge', id }), id); await sleep(1200); let ok = false;
  for (let k = 0; k < 60 && !ok; k++) { const n = await st(host); if (n.sc === 'ResultsScene') { ok = true; break; } await keepAlive(host); await keepAlive(guest);
    const info = await host.evaluate(() => { const s = app.scene, L = s && s.L; if (!L) return null; return { items: (L.artifacts || []).map(a => [a.x, a.y]), got: !!(s.collected && s.collected.has('a')), exit: L.exits && L.exits[0] && [L.exits[0].x, L.exits[0].y] }; }).catch(() => null);
    if (!info || !info.exit) { await sleep(250); continue; }
    if (!info.got && info.items[0]) await warp(guest, info.items[0][0], info.items[0][1] + 7); else { await warp(host, info.exit[0], info.exit[1]); await warp(guest, info.exit[0] - 4, info.exit[1]); } await sleep(350); }
  chal[id] = ok; if (ok) { await tapBtn(host, 'next'); await sleep(600); }
}
const P = await host.evaluate(() => app.progress); const GP = await guest.evaluate(() => app.progress);
const { ALL } = await host.evaluate(async () => ({ ALL: (await import('./js/campaign.js')).ALL_ARTIFACT_IDS }));
const missing = ALL.filter(a => !P.artifacts.includes(a));
const out = { partialRun, startCi, startSi, stopCi, records, softlocks, lunaRevive, credits: true, guestScene: G, secretsEntered: [...secretsEntered], secretsProgress: P.secrets, challenges: chal, extras: P.extras, lunaSeen: [...lunaSeen], dogsSeen: [...dogsSeen], dogsUnlocked: P.dogs, artifactsHost: P.artifacts.length, artifactsGuest: GP.artifacts.length, totalArtifacts: ALL.length, missing, stepsDone: Object.keys(P.done).length, errors: errs };
const perCh = {}; for (const r of records) { const m = /^(\d+)-/.exec(r.key); if (!m) continue; const ci = +m[1] + 1; const c = perCh[ci] || (perCh[ci] = { steps: 0, forced: 0, desync: 0, softlock: 0 }); c.steps++; if (r.forced) c.forced++; }
for (const d of desyncs) { const m = /^(\d+)-/.exec(d.key); if (m && perCh[+m[1] + 1]) perCh[+m[1] + 1].desync++; } for (const sl of softlocks) { const m = /^(\d+)-/.exec(sl.key || ''); if (m && perCh[+m[1] + 1]) perCh[+m[1] + 1].softlock++; }
for (const c of Object.values(perCh)) c.pass = !c.forced && !c.desync && !c.softlock;
const fl = follows.filter(f => f.ms >= 0).map(f => f.ms).sort((a, b) => a - b); const rh = rttS.map(r => r.h).filter(Boolean).sort((a, b) => a - b), rg = rttS.map(r => r.g).filter(Boolean).sort((a, b) => a - b); const pct = (a, q) => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * q))] : null;
out.tag = tag; if (stopCi !== null) { out.credits = false; } out.url = url; out.perChapter = perCh; out.desyncs = desyncs; out.guestFollowMs = { n: fl.length, p50: pct(fl, 0.5), p95: pct(fl, 0.95), max: fl[fl.length - 1] }; out.rtt = { host: { p50: pct(rh, 0.5), p95: pct(rh, 0.95), max: rh[rh.length - 1] }, guest: { p50: pct(rg, 0.5), p95: pct(rg, 0.95), max: rg[rg.length - 1] } };
out.netHost = await host.evaluate(() => ({ reconnects: app.Net.reconnects, sentKB: Math.round(app.Net.sentBytes / 1024), msgs: app.Net.sentMsgs })); out.netGuest = await guest.evaluate(() => ({ reconnects: app.Net.reconnects, sentKB: Math.round(app.Net.sentBytes / 1024), msgs: app.Net.sentMsgs }));
mkdirSync('docs/qa', { recursive: true }); writeFileSync('docs/qa/coop-campaign-' + tag + '.json', JSON.stringify(out, null, 1));
console.log('PER CHAPTER', JSON.stringify(perCh)); console.log('DESYNCS', desyncs.length, JSON.stringify(desyncs.slice(0, 10))); console.log('FOLLOW', JSON.stringify(out.guestFollowMs), 'RTT', JSON.stringify(out.rtt));
console.log('softlocks:', softlocks.length, JSON.stringify(softlocks)); console.log('luna revive', JSON.stringify(lunaRevive)); console.log('secrets entered', secretsEntered.size, 'challenges', JSON.stringify(chal));
console.log('artifacts host', P.artifacts.length, '/', ALL.length, 'guest', GP.artifacts.length, 'missing', missing.join(','));
console.log('luna', [...lunaSeen].join(' ')); console.log('dogs', [...dogsSeen].slice(0, 6).join(' '), '...', dogsSeen.size);
console.log('ERRORS:', errs.length ? errs.slice(0, 10).join('\n') : 'none'); await b.close();
