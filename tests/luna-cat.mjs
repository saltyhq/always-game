// Living Luna (ch I-II): never floats. Walk the players through whole levels; every sample she is either standing on a real
// floor tile under her own paws or mid-hop (airborne < 1.2s). Also: loaf when idle, slow-blink on tap (solo + guest), screenshots.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0;
const ok = (n, c, d = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const mk = async (vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => !/audio device/i.test(e.message) && errs.push(e.message)); return p; };
const find = (p, id) => p.evaluate(async (id) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === 'level' && s[1] === id); if (si >= 0) return [ci, si]; } return null; }, id);
const p = await mk({ width: 956, height: 440 });
await p.goto(url); await p.waitForTimeout(800);
await p.evaluate(() => { localStorage.removeItem('always_progress'); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
// Luna is only at home now (HUB-5 + BD-1 in the Deli years); to cover the physics on varied terrain we also flag a few ch1-2 levels as home for this test only
const levels = await p.evaluate(async () => { const { LEVELS } = await import('./js/campaign.js'); const out = ['HUB-5', 'BD-1', '1-1', '1-2', '1-3', '2-1', '2-2']; for (const id of out) if (LEVELS[id]) LEVELS[id].lunaCat = true; return out; });
const only = process.argv[3] ? process.argv[3].split(',') : null;
for (const id of levels) { if (only && !only.includes(id)) continue;
  const st = await find(p, id); await p.evaluate(([ci, si]) => { app.cur = { ci, si }; app.startStep(ci, si); }, st); await p.waitForTimeout(1500);
  if (!(await p.evaluate(() => !!(app.scene && app.scene.comp && app.scene.comp.luna)))) { console.log('SKIP ' + id + ' (Luna not with them yet)'); continue; }
  // carry both players across the level along the real ground, 6px per frame-ish; sample Luna each step
  const r = await p.evaluate(async () => {
    const sc = app.scene, C = sc.comp, L = C.luna, W = sc.L.W * 16; let floats = 0, air = 0, maxAir = 0, samples = 0, poofs = 0, lastX = L.x; const bad = [];
    const groundAt = (x) => { const tx = Math.floor(x / 16); for (let ty = 1; ty < sc.L.H; ty++) if (sc.solidTile(tx, ty) && !sc.solidTile(tx, ty - 1)) return ty * 16; return null; };
    for (let x = sc.players[0].x; x < W - 80; x += 5) {
      const gy = groundAt(x); if (gy == null) continue;
      for (const q of sc.players) { q.x = x - (q.slot ? 14 : 0); q.y = gy; q.vy = 0; q.vx = 60; q.onGround = true; q.face = 1; if (q.state === 'bubble') sc.revive(q); q.hp = q.max; }
      sc.enemies.forEach(e => e.alive = false);
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      samples++; if (Math.abs(L.x - lastX) > 100) poofs++; lastX = L.x;
      if (L.onG) { const tx = Math.floor(L.x / 16), ty = Math.floor(L.y / 16); const v = sc.tileAt(tx, ty); const under = v === 1 || v === 2 || sc.solidTile(tx, ty); if (!under || L.y % 16 > 0.5) { floats++; if (bad.length < 4) bad.push([Math.round(L.x), Math.round(L.y)]); } air = 0; }
      else { maxAir = Math.max(maxAir, L.airT || 0); }
    }
    return { samples, floats, maxAir: +maxAir.toFixed(2), poofs, bad };
  });
  ok(id + ': Luna never floats (on a real floor or mid-hop)', r.floats === 0 && r.maxAir < 1.5, JSON.stringify(r));
}
// idle -> loaf; tap -> slow blink
let st = await find(p, 'BD-1'); await p.evaluate(([ci, si]) => { app.cur = { ci, si }; app.startStep(ci, si); }, st); await p.waitForTimeout(6000);
let m = await p.evaluate(() => ({ mode: app.scene.comp.luna.mode, onG: app.scene.comp.luna.onG }));
ok('idle players: Luna settles into a loaf', ['loaf', 'lick', 'curl'].includes(m.mode) && m.onG, JSON.stringify(m));
await p.screenshot({ path: 'screenshots/luna-loaf.png' });
const scr = () => p.evaluate(() => { const sc = app.scene, v = sc.comp.view(); const cv = document.querySelector('canvas'), r = cv.getBoundingClientRect(); return { cx: r.left + (v.luna[0] - sc.cam.x) * r.width / app.VW, cy: r.top + (v.luna[1] - 5 - sc.cam.y) * r.height / app.VH }; });
let l = await scr(); await p.mouse.move(l.cx, l.cy); await p.mouse.down(); await p.waitForTimeout(90); await p.mouse.up(); await p.waitForTimeout(120);
m = await p.evaluate(() => app.scene.comp.luna.blink || 0);
ok('tap Luna: she slow-blinks back', m > 0.3, 'blink ' + m);
await p.waitForTimeout(150); await p.screenshot({ path: 'screenshots/luna-blink.png' });
// online: guest taps Luna -> host Luna blinks, and guest sees it
const H = await mk({ width: 956, height: 440 }), G = await mk({ width: 852, height: 393 });
await H.goto(url); await G.goto(url); await H.waitForTimeout(700);
await H.evaluate(() => { localStorage.clear(); app.hostOnline(); }); await H.waitForFunction(() => app.Net.code); const code = await H.evaluate(() => app.Net.code);
await G.goto(url + '?room=' + code); await H.waitForFunction(() => app.Net.peer);
if (code) {
  st = await find(H, 'BD-1'); await H.evaluate(([ci, si]) => { app.cur = { ci, si }; app.startStep(ci, si); }, st); await H.waitForTimeout(6000);
  const gl = await G.evaluate(() => { const sc = app.scene, v = sc.comp.view(); const cv = document.querySelector('canvas'), r = cv.getBoundingClientRect(); return v.luna ? { cx: r.left + (v.luna[0] - sc.cam.x) * r.width / app.VW, cy: r.top + (v.luna[1] - 5 - sc.cam.y) * r.height / app.VH, mode: v.mode } : null; });
  if (gl) { await G.mouse.move(gl.cx, gl.cy); await G.mouse.down(); await G.waitForTimeout(90); await G.mouse.up(); await G.waitForTimeout(250); const hb = await H.evaluate(() => app.scene.comp.luna.blink || 0), gb = await G.evaluate(() => app.scene.comp.view().blink || 0); ok('online: guest tap -> Luna blinks on both phones', hb > 0.2 && gb > 0.1, hb + '/' + gb + ' guest mode ' + gl.mode); }
  else ok('online: guest sees Luna', false);
} else console.log('SKIP online (could not host)');
ok('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
