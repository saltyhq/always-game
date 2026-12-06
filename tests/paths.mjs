// Path types + teamwork kit: each mechanic, in its real level, does what it says (state checks + screenshots).
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); const errs = []; let fail = 0;
p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(0, 2).join(' | '))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
const ok = (n, c, d = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fail++; };
await p.goto(url); await p.waitForTimeout(600);
const STEP = { 'VT-2': [3, 7], 'NF-1': [4, 7], '3-2': [5, 5], '4-2': [6, 3], '5-1': [7, 2], 'NO-1': [2, 2], '2-3': [1, 7], 'RD-1': [8, 1], '6-2': [9, 2] };
const open = async (id, mode = 'local') => { await p.evaluate(async ([id, mode]) => { const { CHAPTERS } = await import('./js/campaign.js'); let ci = -1, si = -1; CHAPTERS.forEach((C, c) => { const k = ((C && C.steps) || []).findIndex(st => st[1] === id); if (k >= 0 && ci < 0) { ci = c; si = k; } }); localStorage.clear(); app.mode = mode; app.chars = ['james', 'sarah']; app.startStep(ci, si); }, [id, mode]); /* looked up by id: step indices move */ await p.waitForFunction((id) => app.scene && app.scene.id === id && app.scene.kit, id, { timeout: 8000 }); await p.waitForTimeout(300); };
// put a hero at world (x, y feet) and settle the camera
const put = (slot, x, y) => p.evaluate(([slot, x, y]) => { const s = app.scene, q = s.players[slot]; q.x = q.rx = x; q.y = q.ry = y; q.vx = q.vy = 0; q.safe = { x, y }; q.state = 'ok'; s.updateCamera(0, true); }, [slot, x, y]);
const shot = (n) => p.screenshot({ path: `screenshots/path-${n}.png` });
const S = (fn, arg) => p.evaluate(fn, arg);

// 20: ice + belay (VT-2)
await open('VT-2');
{ const ice = await S(() => { const k = app.scene.L.ice[0]; return [k.x * 16 + 24, k.y * 16]; }); await put(0, ice[0], ice[1]); await put(1, ice[0] - 300, ice[1]);
  await p.keyboard.down('KeyD'); await p.waitForTimeout(500); await p.keyboard.up('KeyD'); await p.waitForTimeout(120); const vx = await S(() => app.scene.players[0].vx);
  ok('VT-2 ice: you keep sliding after letting go', vx > 40, 'vx ' + vx.toFixed(0)); await shot('vt2-ice'); }
{ const r = await S(() => { const L = app.scene.L, top = L.ropes.find(q => q.top), pl = L.plates.find(q => q.g === top.g); return { rx: top.x, ry: top.y, px: pl.x + 8, py: pl.y + 4 }; });
  const before = await S((r) => app.scene.tileAt(r.rx, r.ry + 2), r); await put(0, r.px, r.py); await put(1, r.rx * 16 - 20, (r.ry + 6) * 16); await p.waitForTimeout(400);
  const after = await S((r) => app.scene.tileAt(r.rx, r.ry + 2), r); ok('VT-2 belay: anchor held -> the rope hangs (climbable)', before === 0 && after === 3, before + '->' + after); await shot('vt2-belay'); }
// 22: mist + current (NF-1)
await open('NF-1');
{ const v = await S(() => { const v = app.scene.L.vents[0]; return [v.x, v.y]; }); await put(1, v[0] - 200, v[1]);
  await S(() => { const s = app.scene, v = s.L.vents[0]; for (let k = 0; k < 400; k++) { if (s.kit.ventState(v, s.lt) === 2) break; s.lt += 0.02; } }); await put(0, v[0], v[1]); await p.waitForTimeout(60);
  const vy = await S(() => app.scene.players[0].vy); ok('NF-1 mist: a blast throws you up and back', vy < -100, 'vy ' + vy.toFixed(0)); await p.waitForTimeout(80); await shot('nf1-mist'); }
{ const c = await S(() => { const c = app.scene.L.cur[2]; return [c.x * 16 + 8, (c.y + 1) * 16]; }); await put(0, c[0], c[1]); await put(1, c[0] - 16, c[1]); await p.waitForTimeout(500); const x = await S(() => app.scene.players[0].x);
  ok('NF-1 current: carried along the rail with no input', x - c[0] > 15, 'moved ' + (x - c[0]).toFixed(0)); await shot('nf1-current'); }
// 27: spotlight + timed doors + chase (3-2)
await open('3-2');
{ const r = await S(() => { const s = app.scene, sp = s.L.spots[0]; s.lt = 0; let best = null; for (let lt = 0; lt < 8; lt += 0.05) { const a = s.kit.spotAng(sp, lt); if (Math.abs(a) < 0.05) { best = lt; break; } } s.lt = best; return { x: sp.x, y: sp.y, lt: best, gy: (s.L.H - 2) * 16 }; });
  const hp0 = 3; await put(0, r.x, r.gy); await S(() => { app.scene.players[0].hp = 3; app.scene.players[0].inv = 0; }); await put(1, r.x - 180, r.gy); await p.waitForTimeout(80);
  const hp = await S(() => app.scene.players[0].hp); ok('3-2 spotlight: caught in the beam = a hit', hp < hp0, 'hp ' + hp); await shot('32-spot'); }
{ const d = await S(() => { const s = app.scene, d = s.L.tdoors[0], res = []; for (let lt = 0; lt < 4; lt += 0.5) { s.lt = lt; s.computeSolidExtra(); res.push(s.solidTile(d.x, d.y) ? 1 : 0); } return res.join(''); });
  ok('3-2 timed doors open and shut on a clock', /1/.test(d) && /0/.test(d), d); }
{ const c = await S(() => { const s = app.scene; s.kit.chase.t = 20; s.kit.chase.x = s.players[0].x - 40; s.players[1].x = s.players[0].x - 200; return s.kit.chase.x; }); await p.waitForTimeout(200);
  const q = await S(() => { const s = app.scene; return { px: s.players[1].x, line: s.kit.chase.x, cam: s.cam.x }; }); ok('3-2 chase: the pursuit line pushes stragglers and holds the camera', q.px >= q.line + 7 && q.cam >= q.line - 2, JSON.stringify(q)); await shot('32-chase'); }
// 29: fragile boards (4-2): both on them = they give; piggyback = they hold
await open('4-2');
{ const f = await S(() => { const fr = app.scene.L.frag; return [fr[4].x * 16 + 8, fr[4].y * 16, fr[10].x * 16 + 8]; });
  await put(0, f[0], f[1]); await put(1, f[2], f[1]); await p.waitForTimeout(900); const s1 = await S(() => app.scene.crumbles.filter(c => c.frag && c.s > 0).length);
  ok('4-2 fragile: two of you on the boards = they give way', s1 > 0, s1 + ' cracked'); await shot('42-fragile');
  await p.waitForTimeout(3500); await open('4-2'); await put(0, f[0], f[1]); await put(1, f[0], f[1] - 14.01); await p.waitForTimeout(900); const s2 = await S(() => app.scene.crumbles.filter(c => c.frag && c.s > 0).length);
  ok('4-2 fragile: piggyback across = they hold', s2 === 0, s2 + ' cracked'); await shot('42-piggyback'); }
// 31: lanes + parcel through the glass (5-1)
// 5-1 left the campaign (ch8 is the split-screen Two Roads now: tests/ch8-split.mjs); its glass-lanes kit checks are skipped
if (false) { await open('5-1'); const r = await S(() => { const s = app.scene, o = s.kit.parcels[0], lk = s.L.locks[0]; return { x: o.x, y: o.y, lx: lk.x * 16 + 8, ly: (lk.y + 1) * 16 }; });
  await put(0, r.x - 6, r.y); await put(1, r.lx - 150, r.ly + 16); await p.waitForTimeout(300); const held = await S(() => app.scene.kit.parcels[0].holder);
  ok('5-1 lanes: walk into the parcel to pick it up', held === 0, 'holder ' + held);
  await S(() => { app.scene.players[0].face = 1; }); await p.keyboard.press('KeyG'); await p.waitForTimeout(1200); const o = await S(() => { const o = app.scene.kit.parcels[0]; return { x: o.x, y: o.y, h: o.holder }; });
  ok('5-1 lanes: the parcel falls through the glass to the lower lane', o.y > r.y + 40, JSON.stringify(o)); await shot('51-lanes-throw');
  await put(1, o.x, o.y); await p.waitForTimeout(300); await put(1, r.lx - 14, r.ly + 16); await p.waitForTimeout(500); const lat = await S(() => app.scene.latched.has(app.scene.L.locks[0].g));
  ok('5-1 lanes: the lower lane carries it into the lock -> open', lat); await shot('51-lanes-lock'); }
// 5: parcel across a gap (NO-1): too heavy to jump with
await open('NO-1');
{ const r = await S(() => { const o = app.scene.kit.parcels[0]; return { x: o.x, y: o.y }; }); await put(0, r.x, r.y); await put(1, r.x + 140, r.y); await p.waitForTimeout(300);
  const y0 = await S(() => app.scene.players[0].y); await p.keyboard.press('KeyF'); await p.waitForTimeout(150); const y1 = await S(() => app.scene.players[0].y);
  ok('NO-1 parcel: you can\'t jump while carrying it', Math.abs(y1 - y0) < 2, y0 + '->' + y1); await shot('no1-parcel'); }
// 5: call and response (2-3)
await open('2-3');
{ const r = await S(() => { const c = app.scene.kit.calls; const C = c.find(q => q.kind === 'C'), J = c.find(q => q.kind === 'J'); return { cx: C.x + 8, cy: C.y + 6, jx: J.x + 8, jy: J.y + 6, g: C.g }; });
  await put(1, r.cx + 40, r.cy); await put(0, r.cx, r.cy); await p.waitForTimeout(300); await shot('23-call'); await put(1, r.jx, r.jy); await p.waitForTimeout(300); const lat = await S((g) => app.scene.latched.has(g), r.g);
  ok('2-3 call & response: call, then answer in time -> open', lat); }
// 34: the van (RD-1)
await open('RD-1');
{ const v = await S(() => { const s = app.scene, m = s.L.movers.find(q => q.van); s.lt = 0.1; const a = s.moverPos(m, 0.1); return { x: a.x + 30, y: a.y }; }); await put(0, v.x, v.y); await put(1, v.x - 30, v.y); await p.waitForTimeout(3000);
  const r = await S(() => { const s = app.scene; return { x: s.players[0].x, y: s.players[0].y, st: s.players[0].state }; }); ok('RD-1 van: ride the roof rack across', r.x - v.x > 40 && r.st === 'ok', JSON.stringify(r)); await shot('rd1-van'); }
// 35: seeds -> vines, rising water (6-2)
await open('6-2');
{ const r = await S(() => { const s = app.scene, sd = s.L.seeds[0], so = s.L.soil[0]; return { sx: sd.x, sy: sd.y, ox: so.x, oy: so.y, g: so.g }; }); await put(1, r.ox - 40, r.oy);
  await put(0, r.sx, r.sy + 7); await p.waitForTimeout(200); await put(0, r.ox, r.oy); await p.waitForTimeout(200); await p.keyboard.press('KeyG'); await p.waitForTimeout(1600);
  const st = await S((g) => { const s = app.scene, v = s.L.vines.find(q => q.g === g); return { lat: s.latched.has(g), solid: s.solidTile(v.x + 3, v.y), vx: v.x * 16 + 70, vy: v.y * 16 }; }, r.g); await put(1, st.vx, st.vy); await put(0, st.vx - 30, st.vy); await p.waitForTimeout(300);
  ok('6-2 vines: pick up a seed, plant it -> a vine bridge you can stand on', st.lat && st.solid, JSON.stringify(st)); await shot('62-vines'); }
{ const pl = await S(() => { const s = app.scene, P = s.L.pools[0], m = s.L.movers.find(q => q.pad); return [s.moverPos(m, 0).y, s.moverPos(m, 2.8).y, s.moverPos(m, 5.7).y].map(Math.round); });
  ok('6-2 flood: the water (and the lily pads) rise and fall', Math.max(...pl) - Math.min(...pl) > 16, pl.join(',')); 
  const m = await S(() => { const s = app.scene, m = s.L.movers.find(q => q.pad), a = s.moverPos(m, s.lt); return { x: m.x + 16, y: a.y }; }); await put(0, m.x, m.y); await put(1, m.x - 40, m.y - 30); await p.waitForTimeout(2000); const st = await S(() => app.scene.players[0].state + ' ' + Math.round(app.scene.players[0].y));
  ok('6-2 flood: ride a lily pad without sinking', st.startsWith('ok'), st); await shot('62-flood'); }
ok('no page errors', !errs.length, errs.slice(0, 4).join(' | '));
console.log(fail ? 'SOME FAIL' : 'ALL PASS'); await b.close();
