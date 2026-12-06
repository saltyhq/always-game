// Spicy dialogue (Jim t176u-t180u): the Settings toggle swaps every spicy line for its tame twin (cutscenes, barks, texts, smack),
// barks never show in bosses, the 4-1 chase, rhythm minis or cutscenes, 2-3 per chapter rolled per playthrough with no repeats,
// every line fits at 852x393 and 956x440, and the butt smack (ambient + tap) works, syncs online, and is a hip bump when OFF.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0; const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); return p; };
const SHOT = 'docs/qa/spicy/';
const expose = (pg) => pg.evaluate(async () => { window.SP = await import('./js/spicy.js'); window.UI = await import('./js/ui.js'); window.ST = await import('./js/story.js'); window.CU = await import('./js/cutscene.js'); window.CA = await import('./js/campaign.js'); window.IN = (await import('./js/input.js')).Input; window.AU = (await import('./js/audio.js')).Audio; });
const step = (pg, ci, id) => pg.evaluate(([ci, id]) => { const si = CA.CHAPTERS[ci].steps.findIndex(s => s[1] === id); app.paused = null; app.startStep(ci, si); return si; }, [ci, id]);
const run = (pg, secs) => pg.evaluate((secs) => { let shown = null; for (let i = 0; i < secs * 60; i++) { app.scene.update(1 / 60); SP.Spicy.update(app, 1 / 60); if (SP.Spicy.show && !shown) shown = { ...SP.Spicy.show }; } return shown; }, secs);

for (const vp of [{ width: 956, height: 440 }, { width: 852, height: 393 }]) {
  const W = vp.width, p = await mk('solo' + W, vp); await p.goto(url); await p.waitForTimeout(700); await expose(p);
  await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); AU.unlock(); });
  if (W === 956) {
    // 1) the toggle: defaults ON, persists, and swaps every SP() cutscene line 1:1
    const tog = await p.evaluate(() => { const d = UI.Settings.spicy; UI.Settings.spicy = false; app.saveSettings(); const saved = JSON.parse(localStorage.getItem('always_settings')).spicy; UI.Settings.spicy = true; app.saveSettings(); return { d, saved, back: JSON.parse(localStorage.getItem('always_settings')).spicy }; });
    ok('Spicy dialogue defaults ON and the setting persists', tog.d === true && tog.saved === false && tog.back === true, JSON.stringify(tog));
    const sw = await p.evaluate(() => { const out = []; for (const [id, S] of Object.entries(ST.SCENES)) { if (!S.lines.some(l => l.sp)) continue;
      UI.Settings.spicy = true; const a = new CU.CutScene(app, id); UI.Settings.spicy = false; const t = new CU.CutScene(app, id); UI.Settings.spicy = true;
      const n = S.lines.filter(l => l.sp).length; const diff = a.lines.filter((l, i) => l.text !== t.lines[i].text).length;
      const okAll = S.lines.every((l, i) => !l.sp || (a.lines[i].text === l.sp.text && t.lines[i].text === l.tm.text));
      out.push({ id, len: [a.lines.length, t.lines.length], n, diff, okAll, door: a.lines.some(l => l.door) + '/' + t.lines.some(l => l.door), censor: a.lines.filter(l => l.censor).map(l => l.censor).join() + '/' + t.lines.filter(l => l.censor).map(l => l.censor).join() }); } return out; });
    ok('exactly frontstep, ch2end and deli_home carry spicy lines (3 and 4 cut)', sw.map(s => s.id).sort().join() === 'ch2end,deli_home,frontstep', JSON.stringify(sw.map(s => s.id)));
    ok('toggle swaps every spicy line for its tame twin, same line count (online sync stays 1:1)', sw.every(s => s.okAll && s.len[0] === s.len[1] && s.diff >= s.n - 1), JSON.stringify(sw));
    const fs = sw.find(s => s.id === 'frontstep'), dh = sw.find(s => s.id === 'deli_home');
    ok('frontstep: spicy version keeps the door-close fade; deli_home: censored mattress vs tame sleep', fs.door === 'true/false' && /mattress/.test(dh.censor.split('/')[0]) && /sleep/.test(dh.censor.split('/')[1]) && !/mattress/.test(dh.censor.split('/')[1]), fs.door + ' ' + dh.censor);
    const verb = await p.evaluate(() => { const L = SP.BARK_PAIRS; const f = (j, s) => L.some(x => x.j === j && x.s === s); return { a: f('Good lord, I need to be inside of you.', 'Mmm, yes please.'), b: f('Throbbing at just the thought of ya.', 'Getting swollen for you too, oomf.'), n: L.length, t: SP.TEXT_PAIRS.length, ids: new Set(SP.ALL_PAIRS.map(x => x.id)).size === SP.ALL_PAIRS.length, tame: SP.ALL_PAIRS.every(x => x.tj && x.ts) }; });
    ok('Jim\'s two pairs are in verbatim; 20+ bark pairs; ch8 texts; every pair has a tame twin', verb.a && verb.b && verb.n >= 20 && verb.t >= 3 && verb.ids && verb.tame, JSON.stringify(verb));
    const tw = await p.evaluate(() => { const p0 = SP.BARK_PAIRS[0]; UI.Settings.spicy = true; SP.Spicy.start(app, p0.id); const a = SP.Spicy.show.a; UI.Settings.spicy = false; SP.Spicy.start(app, p0.id); const t = SP.Spicy.show.a; UI.Settings.spicy = true; SP.Spicy.show = null; return { a, t }; });
    ok('barks swap too: same pair id, tame text when OFF', tw.a === 'Good lord, I need to be inside of you.' && tw.t === 'Good lord, you look good today.', JSON.stringify(tw));
    // 2) where barks can go: per chapter 2-3, only levels/hubs (and ch8 split minis), never boss/chase/rhythm
    const el = await p.evaluate(() => CA.CHAPTERS.map((C, ci) => { SP.Spicy.plans = {}; const pl = SP.Spicy.planFor(ci); const steps = SP.Spicy.eligibleSteps(ci).map(si => C.steps[si]); const n = Object.values(pl.steps).reduce((a, b) => a + b, 0); return { ci, q: pl.quota, n, bad: steps.filter(s => s[0] === 'boss' || s[1] === '4-1' || (s[0] === 'mini' && !SP.TEXT_MINIS.includes(s[1]))).length, kinds: [...new Set(steps.map(s => s[0]))].join() }; }));
    ok('every chapter plans 2-3 barks on eligible steps only (no boss, no 4-1 chase, no rhythm/other minis)', el.every(c => c.q >= 2 && c.q <= 3 && c.n === c.q && c.bad === 0), JSON.stringify(el));
    ok('ch8 (Separate Ways) barks are phone texts in the split minis', el[7].kinds === 'mini', el[7].kinds);
    const rnd = await p.evaluate(() => { const sig = () => { SP.Spicy.plans = {}; return CA.CHAPTERS.map((C, ci) => JSON.stringify(SP.Spicy.planFor(ci).steps)).join('|'); }; const s = new Set(); for (let i = 0; i < 8; i++) s.add(sig()); SP.Spicy.plans = {}; return s.size; });
    ok('placement is randomized per playthrough', rnd >= 6, rnd + ' distinct of 8');
    const rep = await p.evaluate(() => { app.progress.spicyUsed = []; const got = []; for (let ci = 0; ci < 10; ci++) for (let k = 0; k < 3; k++) { const x = SP.Spicy.pick(app, ci, ci === 7); if (x) got.push(x.id); } const u = new Set(got).size; app.progress.spicyUsed = []; return { n: got.length, u }; });
    ok('a full playthrough (30 barks, max quota everywhere) never repeats a pair', rep.n === 30 && rep.u === 30, JSON.stringify(rep));
    // runtime: force a bark due now and check it shows only where allowed
    const force = () => p.evaluate(() => { if (!SP.Spicy.cur) SP.Spicy.cur = { ci: app.cur.ci, si: app.cur.si, id: 'x', text: false }; Object.assign(SP.Spicy.cur, { left: 1, t: 0, next: 0 }); });
    const tryAt = async (ci, id, label, expect, setup) => { await step(p, ci, id); await p.waitForTimeout(700); if (setup) await p.evaluate(setup); await p.evaluate(() => { SP.Spicy.show = null; }); await force();
      await p.evaluate(() => { const sc = app.scene; if (sc.titleT !== undefined) sc.titleT = 0; if (sc.players) for (const q of sc.players) { q.state = q.state === 'exit' ? 'ok' : q.state; q.inv = 0; } });
      const sh = await run(p, 1.5); ok(label, expect ? !!sh : !sh, JSON.stringify(sh && { a: sh.a, b: sh.b })); return sh; };
    await tryAt(0, '1-1', 'a level shows a due bark', true);
    await tryAt(0, 'pigeon', 'a boss never shows a bark', false, () => { SP.Spicy.cur = { ci: 0, si: 5, id: 'pigeon', text: false }; });
    await tryAt(6, '4-1', 'the 4-1 Over My Head chase never shows a bark', false, () => { SP.Spicy.cur = { ci: 6, si: app.cur.si, id: '4-1', text: false }; });
    await tryAt(2, 'secondline', 'a rhythm mini (Second Line) never shows a bark', false, () => { SP.Spicy.cur = { ci: 2, si: app.cur.si, id: 'secondline', text: false }; });
    await tryAt(0, 'frontstep', 'a cutscene never shows a bark', false, () => { SP.Spicy.cur = { ci: 0, si: app.cur.si, id: 'frontstep', text: false }; });
    const ent = await p.evaluate(() => { const r = {}; for (const [ci, id] of [[0, 'pigeon'], [6, '4-1'], [2, 'secondline'], [0, 'frontstep']]) { const si = CA.CHAPTERS[ci].steps.findIndex(s => s[1] === id); SP.Spicy.cur = null; SP.Spicy.enter(app, { ci, si }, CA.CHAPTERS[ci].steps[si][0], id); r[id] = SP.Spicy.cur; } return r; });
    ok('bosses, the chase, rhythm minis and cutscenes are never scheduled at all', Object.values(ent).every(v => v === null), JSON.stringify(ent));
    // barks never block input: James keeps moving while one is up
    await step(p, 0, '1-1'); await p.waitForTimeout(700);
    const mv = await p.evaluate(() => { const sc = app.scene; sc.titleT = 0; SP.Spicy.start(app, 'b02'); const q = sc.players[sc.ctrl]; const x0 = q.x; const orig = IN.pad; IN.pad = () => ({ r: true, l: false, u: false, d: false, j: false, jp: false, a: false, ap: false }); for (let i = 0; i < 40; i++) sc.update(1 / 60); IN.pad = orig; return { dx: q.x - x0, show: !!SP.Spicy.show }; });
    ok('a bark never blocks input (the hero keeps running under it)', mv.dx > 20 && mv.show, JSON.stringify(mv));
  }
  // 3) every line fits: level bubbles (<= 3 lines, onscreen at the screen edges) and the ch8 phone (<= 3 lines per text)
  const fit = await p.evaluate(async () => { const F = await import('./js/font.js'); const bad = []; const VW = app.VW;
    for (const pr of SP.ALL_PAIRS) for (const t of [pr.j, pr.s, pr.tj, pr.ts]) { const L = F.wrapText(t, 150); const PL = F.wrapText(t, SP.PHONE_LW); if (L.length > 3 || L.some(l => F.textWidth(l) > 150)) bad.push('bubble:' + t); if (pr.ci === 7 && (PL.length > 3 || PL.some(l => F.textWidth(l) > SP.PHONE_LW))) bad.push('phone:' + t); }
    for (const t of [...SP.SPANK_REACT, ...SP.BUMP_REACT]) if (F.wrapText(t, 150).length > 1) bad.push(t);
    const g = app.bg; const edge = [0, VW].map(x => SP.speech(g, app, x, 40, 'Keep bending over like that and we are not finishing this level.', '#5cc9b8', 1, 3)); const inside = edge.every(r => r.x >= 0 && r.x + r.w <= VW && r.y >= 0);
    // cutscene SP lines wrap inside the dialogue box at this size
    return { bad, inside, VW, VH: app.VH }; });
  ok(W + ': every bark/text line fits (bubble <= 3 lines, phone <= 3 lines, reactions 1 line, clamped onscreen)', !fit.bad.length && fit.inside, JSON.stringify(fit).slice(0, 400));
  // screenshots: a level bark, Sarah's reply, the tame version, the ch8 phone, the censored mattress
  await step(p, 0, '1-1'); await p.waitForTimeout(1200);
  await p.evaluate(() => { const sc = app.scene; sc.titleT = 0; app.toasts = []; const [a, q] = sc.players; q.x = a.x + 14; q.rx = q.x; q.y = a.y; q.ry = a.y; sc.aiInput = () => ({}); SP.Spicy.start(app, 'b01'); SP.Spicy.show.t = 0.8; });
  await p.evaluate(() => { app.scene.update(1 / 60); }); await p.screenshot({ path: SHOT + W + '-bark-james.png' });
  await p.evaluate(() => { SP.Spicy.start(app, 'b02'); SP.Spicy.show.t = SP.Spicy.show.da + 0.2; }); await p.waitForTimeout(80); await p.screenshot({ path: SHOT + W + '-bark-sarah.png' });
  await p.evaluate(() => { UI.Settings.spicy = false; SP.Spicy.start(app, 'b01'); SP.Spicy.show.t = 0.8; }); await p.waitForTimeout(80); await p.screenshot({ path: SHOT + W + '-bark-tame.png' }); await p.evaluate(() => { UI.Settings.spicy = true; SP.Spicy.show = null; });
  await step(p, 7, 'split1'); await p.waitForTimeout(800); await p.evaluate(() => { const sc = app.scene; sc.rdy = [true, true]; }); await p.waitForFunction(() => app.scene && app.scene.phase === 'play', null, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(1500);
  await p.evaluate(() => { SP.Spicy.start(app, 't3', true); SP.Spicy.show.t = SP.Spicy.show.da + 0.6; }); await p.waitForTimeout(120); await p.screenshot({ path: SHOT + W + '-ch8-phone.png' });
  const ph = await p.evaluate(() => ({ phase: app.scene.phase, text: SP.Spicy.show && SP.Spicy.show.text })); if (W === 956) ok('ch8 texts show on the phone overlay mid split mini', ph.text === true && ph.phase === 'play', JSON.stringify(ph));
  await p.evaluate(() => { SP.Spicy.show = null; });
  await step(p, 4, 'deli_home'); await p.waitForTimeout(600);
  await p.evaluate(() => { const sc = app.scene; const k = sc.lines.findIndex(l => l.censor === 'mattress'); sc.i = k; sc.applyPanel(); sc.chars = 1e9; for (let i = 0; i < 90; i++) sc.update(1 / 60); }); await p.waitForTimeout(100); await p.screenshot({ path: SHOT + W + '-deli-censored.png' });
  await p.evaluate(() => { const sc = app.scene; sc.i++; sc.applyPanel(); sc.chars = 1e9; for (let i = 0; i < 150; i++) sc.update(1 / 60); }); await p.waitForTimeout(100); await p.screenshot({ path: SHOT + W + '-deli-deflate.png' });
  const dl = await p.evaluate(() => ({ c: app.scene.censor, d: app.scene.deflateT > 0 })); if (W === 956) ok('deli_home: censored mattress shows, then deflates', dl.c === 'mattress' && dl.d, JSON.stringify(dl));
  await p.evaluate(() => { UI.Settings.spicy = false; }); await step(p, 4, 'deli_home'); await p.waitForTimeout(600);
  await p.evaluate(() => { const sc = app.scene; const k = sc.lines.findIndex(l => l.censor === 'sleep'); sc.i = k; sc.applyPanel(); sc.chars = 1e9; for (let i = 0; i < 90; i++) sc.update(1 / 60); }); await p.waitForTimeout(100); await p.screenshot({ path: SHOT + W + '-deli-tame.png' });
  await p.evaluate(() => { UI.Settings.spicy = true; });
  await step(p, 0, 'frontstep'); await p.waitForTimeout(600);
  await p.evaluate(() => { const sc = app.scene; const k = sc.lines.findIndex(l => /basement room/.test(l.text)); sc.i = k; sc.applyPanel(); sc.chars = 1e9; sc.update(1 / 60); }); await p.waitForTimeout(100); await p.screenshot({ path: SHOT + W + '-frontstep.png' });
  await step(p, 1, 'ch2end'); await p.waitForTimeout(600);
  await p.evaluate(() => { const sc = app.scene; const k = sc.lines.findIndex(l => /railing/.test(l.text)); sc.i = k; sc.applyPanel(); sc.chars = 1e9; sc.update(1 / 60); }); await p.waitForTimeout(100); await p.screenshot({ path: SHOT + W + '-ch2end.png' });
  // 4) the butt smack: ambient (rare, cooldown), manual tap on the partner, never in a boss; hip bump when OFF
  await step(p, 0, '1-1'); await p.waitForTimeout(1200);
  const setup = () => p.evaluate(() => { const sc = app.scene; sc.titleT = 0; app.toasts = []; sc.aiInput = () => ({}); for (const e of sc.enemies) e.alive = false; const [a, q] = sc.players; for (const z of [a, q]) { z.vx = 0; z.vy = 0; z.inv = 0; z.state = 'ok'; } q.x = a.x + 12; q.rx = q.x; q.y = a.y; q.ry = a.y; for (let i = 0; i < 30; i++) { q.x = a.x + 12; q.rx = q.x; sc.update(1 / 60); } return { ok: sc.spankOk(), dx: q.x - a.x, g: [a.onGround, q.onGround] }; });
  const su = await setup(); if (W === 956) ok('standing together counts as "close" (within ~1 tile, on the ground)', su.ok, JSON.stringify(su));
  const amb = await p.evaluate(() => { const sc = app.scene, [a, q] = sc.players; app.spankAt = 0; sc.spk.near = 2; let fx = null, at = 0; for (let i = 0; i < 60 * 40 && !fx; i++) { q.x = a.x + 12; q.rx = q.x; sc.update(1 / 60); if (sc.spk.fx) { fx = { ...sc.spk.fx }; at = i / 60; } } const cool = app.spankAt - performance.now() / 1000; return { fx, at, cool }; });
  if (W === 956) ok('ambient smack happens on its own when close, then waits 60-90 s', !!amb.fx && amb.cool > 55 && amb.cool < 91, JSON.stringify(amb));
  await p.waitForTimeout(100); await p.evaluate(() => { const sc = app.scene; sc.spankFx(0, false, 1); for (let i = 0; i < 8; i++) sc.update(1 / 60); }); await p.screenshot({ path: SHOT + W + '-smack.png' });
  await p.evaluate(() => { const sc = app.scene; window._sa = app.spankAt; app.spankAt = 1e12; sc.spankFx(0, false, 1); sc.spk.fx.t = 0.9; app.render(); }); await p.screenshot({ path: SHOT + W + '-smack-react.png' }); await p.evaluate(() => { app.spankAt = window._sa; app.scene.spk.fx = null; });
  if (W === 956) {
    const again = await p.evaluate(() => { const sc = app.scene, [a, q] = sc.players; sc.spk.fx = null; let n = 0; for (let i = 0; i < 60 * 30; i++) { q.x = a.x + 12; q.rx = q.x; sc.update(1 / 60); if (sc.spk.fx && sc.spk.fx.t === 0) n++; } return n; });
    ok('no second ambient smack inside the cooldown', again === 0, 'extra=' + again);
    await setup(); await p.waitForTimeout(1300);
    const man = await p.evaluate(() => { const sc = app.scene, [a, q] = sc.players, part = sc.players[1 - sc.ctrl]; sc.spk.fx = null; sc.spk.man = 0; IN.downs.push({ id: 99, x: part.x - sc.cam.x, y: part.y - 10 - sc.cam.y }); sc.update(1 / 60); const f1 = sc.spk.fx && { ...sc.spk.fx }; sc.spk.fx = null; IN.downs.push({ id: 98, x: part.x - sc.cam.x, y: part.y - 10 - sc.cam.y }); sc.update(1 / 60); return { f1, spam: !!sc.spk.fx, ctrl: sc.ctrl }; });
    ok('tapping your partner while adjacent smacks them from YOUR hero; a second tap right away is ignored', man.f1 && man.f1.g === man.ctrl && !man.spam, JSON.stringify(man));
    const off = await p.evaluate(() => { UI.Settings.spicy = false; const sc = app.scene; sc.spankFx(0, false, 2); const r = { spicy: sc.spk.fx.spicy }; UI.Settings.spicy = true; return r; });
    ok('Spicy OFF: it becomes a hip bump', off.spicy === false);
    await step(p, 0, 'pigeon'); await p.waitForTimeout(1200);
    const boss = await p.evaluate(() => { const sc = app.scene; const [a, q] = sc.players; q.x = a.x + 10; q.rx = q.x; q.y = a.y; return { ok: sc.spankOk() }; });
    ok('never during a boss', boss.ok === false);
  }
  await p.context().close();
}
// 5) online: a tap on the guest's phone shows on both phones; barks rolled by the host show on both
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 852, height: 393 });
await host.goto(url); await host.waitForTimeout(600); await expose(host); await host.evaluate(() => { localStorage.clear(); AU.unlock(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await guest.waitForTimeout(600); await expose(guest); await host.waitForFunction(() => app.Net.peer);
await step(host, 0, '1-1'); await guest.waitForFunction(() => app.scene && app.scene.players && app.scene.id === '1-1', null, { timeout: 10000 }); await host.waitForTimeout(2500);
await host.evaluate(() => { const sc = app.scene; sc.titleT = 0; for (const e of sc.enemies) e.alive = false; });
await guest.evaluate(() => { const sc = app.scene; sc.titleT = 0; for (const e of sc.enemies) e.alive = false; const [a, q] = sc.players; q.x = a.x + 12; q.rx = q.x; q.y = a.y; q.vx = 0; });
await guest.waitForTimeout(1500);
const gtap = await guest.evaluate(() => { const sc = app.scene, part = sc.players[0]; sc.spk.man = 0; const ok = sc.spankOk(); IN.downs.push({ id: 77, x: part.x - sc.cam.x, y: part.y - 10 - sc.cam.y }); return { ok, d: Math.round(sc.players[1].x - part.x) }; });
await host.waitForTimeout(400);
const both = await Promise.all([host, guest].map(pg => pg.evaluate(() => { const f = app.scene.spk && app.scene.spk.fx; return f ? { g: f.g } : null; })));
ok('online: the guest taps the host\'s hero -> the smack shows on both phones (from Sarah\'s side)', gtap.ok && both[0] && both[1] && both[0].g === 1 && both[1].g === 1, JSON.stringify({ gtap, both }));
await host.evaluate(() => { SP.Spicy.cur = { ci: 0, si: app.cur.si, id: '1-1', text: false, left: 1, t: 0, next: 0 }; SP.Spicy.show = null; const sc = app.scene; for (const q of sc.players) q.state = 'ok'; });
await host.waitForTimeout(900);
const bk = await Promise.all([host, guest].map(pg => pg.evaluate(() => SP.Spicy.show && SP.Spicy.show.id)));
ok('online: the host rolls a bark and both phones show the same pair', bk[0] && bk[0] === bk[1], JSON.stringify(bk));
await guest.screenshot({ path: SHOT + 'online-guest-bark.png' });
ok('no page errors', errs.length === 0, errs.slice(0, 4).join(' | '));
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
