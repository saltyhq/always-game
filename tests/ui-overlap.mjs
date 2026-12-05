// UI overlap audit: instruments text + icon blits on the game buffer and flags text/text and text/icon overlaps,
// text/icons spilling out of their button, and anything outside the iPhone safe area. Usage:
// node tests/ui-overlap.mjs [url] [shotPrefix|-] [onlyScreen]
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/', pre = process.argv[3] || 'ui-after', only = process.argv[4];
// [tag, w, h, insetLR, insetBottom, portrait?]
const VPS = [['956', 956, 440, 59, 21], ['852', 852, 393, 59, 21], ['852@3x', 852, 393, 59, 21, 3], ['896', 896, 414, 48, 21], ['844', 844, 390, 47, 21], ['956@3x', 956, 440, 59, 21, 3], ['844@3x', 844, 390, 47, 21, 3]];
const b = await webkit.launch(); const report = []; const errs = [];
const PROBE = () => {
  const P = window.__probe = { cur: [], last: [], on: true }; const tight = new WeakMap();
  const bbox = (c) => { let r = tight.get(c); if (r) return r; try { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } r = x1 < 0 ? null : [x0 + 1, y0 + 1, x1 - x0 - 1, y1 - y0 - 1]; } catch (e) { r = [0, 0, c.width, c.height]; } tight.set(c, r); return r; };
  const di = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (img, ...a) {
    if (P.on && !P.world && window.app && this.canvas === app.buf && img && (img._text !== undefined || img._icon) && this.globalAlpha > 0.6) {
      const t = this.getTransform(); let x, y, w, h;
      if (img._text !== undefined) { x = a[0] + img._pad; y = a[1] + img._pad; w = img._tw; h = img._th; }
      else { const bb = bbox(img); if (bb) { const sx = a.length >= 4 ? a[2] / img.width : 1, sy = a.length >= 4 ? a[3] / img.height : 1; x = a[0] + bb[0] * sx; y = a[1] + bb[1] * sy; w = bb[2] * sx; h = bb[3] * sy; } }
      if (w !== undefined && !t.b && !t.c) P.cur.push({ k: img._text !== undefined ? 't' : 'i', s: img._text ?? img._icon, x: x * t.a + t.e, y: y * t.d + t.f, w: w * t.a, h: h * t.d });
    }
    return di.call(this, img, ...a);
  };
};
const HOOK = async () => {
  const ui = await import('./js/ui.js'); const P = window.__probe;
  if (!ui.Buttons.prototype._wrapped) { const od = ui.Buttons.prototype.draw; ui.Buttons.prototype.draw = function (g, ...r) { const out = od.call(this, g, ...r); if (P.on && g.canvas === app.buf) { const t = g.getTransform(); for (const b of this.list) if (!b.hidden) P.cur.push({ k: 'b', s: b.id, x: b.x * t.a + t.e, y: b.y * t.d + t.f, w: b.w, h: b.h }); } return out; }; ui.Buttons.prototype._wrapped = true; }
  if (!ui.PauseOverlay.prototype._wrapped) { const op = ui.PauseOverlay.prototype.draw; ui.PauseOverlay.prototype.draw = function (...r) { P.cur = []; return op.apply(this, r); }; ui.PauseOverlay.prototype._wrapped = true; }
  if (!app._wrappedRot) { const orr = app.drawRotate.bind(app); app.drawRotate = function (g) { P.cur = []; return orr(g); }; app._wrappedRot = true; }
  if (!app._wrappedRender) { const or = app.render.bind(app); app.render = function () { P.cur = []; const sc = app.scene; if (sc && sc.drawIntro && !sc._pi) { const oi = sc.drawIntro.bind(sc); sc.drawIntro = (g) => { P.cur = P.cur.filter(r => r.k === 'b'); return oi(g); }; sc._pi = true; } if (sc && sc.players && !sc._pw) { const od = sc.draw.bind(sc); sc.draw = (g) => { P.world = true; try { od(g); } finally { P.world = false; } }; sc._pw = true; } or(); P.last = P.cur; P.safe = { ...app.safe }; P.VW = app.VW; P.VH = app.VH; P.portrait = app.portrait; }; app._wrappedRender = true; }
};
const check = (P) => {
  const v = []; const L = P.last; const S = P.safe; const ix = (a, c) => Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) > 0.5 && Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) > 0.5;
  const seen = new Set(); const items = L.filter(r => r.k !== 'b' && r.w > 0 && r.x < P.VW && r.x + r.w > 0 && r.y < P.VH && r.y + r.h > 0).filter(r => { const k = r.k + r.s + Math.round(r.x) + ',' + Math.round(r.y); if (seen.has(k)) return false; seen.add(k); return true; });
  const T = items.filter(r => r.k === 't'), I = items.filter(r => r.k === 'i'), B = L.filter(r => r.k === 'b');
  for (let i = 0; i < T.length; i++) { for (let j = i + 1; j < T.length; j++) if (ix(T[i], T[j]) && !(T[i].s === T[j].s && Math.abs(T[i].x - T[j].x) <= T[i].h / 7 + 0.5 && Math.abs(T[i].y - T[j].y) <= T[i].h / 7 + 0.5)) v.push(`text "${T[i].s}" overlaps text "${T[j].s}"`); for (const c of I) if (ix(T[i], c)) v.push(`text "${T[i].s}" overlaps icon ${c.s}`); }
  for (const r of items) { const cx = r.x + r.w / 2, cy = r.y + r.h / 2; for (const bt of B) if (cx >= bt.x && cx <= bt.x + bt.w && cy >= bt.y && cy <= bt.y + bt.h) { if (r.x < bt.x - 0.5 || r.x + r.w > bt.x + bt.w + 0.5 || r.y < bt.y - 2 || r.y + r.h > bt.y + bt.h + 0.5) v.push(`${r.k === 't' ? 'text' : 'icon'} "${r.s}" exceeds button ${bt.s}`); }
    if (r.x < S.l - 0.5 || r.x + r.w > P.VW - S.r + 0.5 || r.y < S.t - 0.5 || r.y + r.h > P.VH - S.b + 0.5) v.push(`${r.k === 't' ? 'text' : 'icon'} "${r.s}" outside safe area @${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.w)}x${Math.round(r.h)}`); }
  return [...new Set(v)];
};
const SCREENS = [
  ['title-tap', async p => { await p.evaluate(() => { app.titleStarted = false; app.goto({ s: 'title' }); }); await p.waitForTimeout(400); }],
  ['title', async p => { await p.evaluate(() => app.goto({ s: 'title' })); await p.waitForTimeout(500); await p.evaluate(() => { const s = app.scene; if (s.phase !== undefined) s.phase = 'menu'; }); await p.keyboard.press('Enter'); }],
  ['settings', async p => p.evaluate(() => app.goto({ s: 'settings' }))],
  ['join', async p => p.evaluate(() => app.goto({ s: 'join' }, true))],
  ['lobby', async p => p.evaluate(() => { app.goto({ s: 'lobby' }, true); })],
  ['lobby-qr', async p => p.evaluate(() => { app.mode = 'online'; app.Net.role = 'host'; app.Net.code = 'WXYZ'; app.Net.status = 'room'; app.Net.connected = true; app.goto({ s: 'lobby' }, true); })],
  ['lobby-direct', async p => p.evaluate(() => { app.mode = 'online'; app.Net.role = 'host'; app.Net.code = 'WXYZ'; app.Net.status = 'room'; app.Net.connected = true; app.Net.peer = true; app.Net.direct = true; app.Net.ping = 5; app.goto({ s: 'lobby' }, true); })],
  ['map-fresh', async p => p.evaluate(() => { app.mode = 'solo'; app.progress = JSON.parse(JSON.stringify(app.progress)); localStorage.removeItem('always_progress'); app.loadProgress(); app.goto({ s: 'map', ci: 0 }); })],
  ['map-progress', async p => p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); const P = app.progress; for (let ci = 0; ci < 4; ci++) CHAPTERS[ci].steps.forEach((s, si) => P.done[ci + '-' + si] = true); P.done['4-0'] = true; P.artifacts.push('k1', 'a01', 'a02', 'k15', 'a03'); P.dogs = true; P.cur = { ci: 4, si: 1 }; app.goto({ s: 'map', ci: 4 }); })],
  ['map-late', async p => p.evaluate(async () => { const { CHAPTERS, ALL_ARTIFACT_IDS } = await import('./js/campaign.js'); const P = app.progress; for (let ci = 0; ci < CHAPTERS.length - 1; ci++) CHAPTERS[ci].steps.forEach((s, si) => P.done[ci + '-' + si] = true); P.artifacts = [...ALL_ARTIFACT_IDS]; P.spartUnlocked = true; app.goto({ s: 'map', ci: CHAPTERS.length - 1 }); })],
  ['map-games', async p => p.evaluate(() => app.goto({ s: 'map', tab: 'extras' }))],
  ['map-guest', async p => { await p.evaluate(() => { app.goto({ s: 'map', ci: 2 }); }); await p.waitForTimeout(600); await p.evaluate(() => { app.mode = 'online'; app.Net.isHost = false; app.Net.code = 'ABCD'; app.Net.direct = false; app.toasts = []; /* lobby-direct leaves a fake direct=true that drops on the next send */ }); }],
  ['album', async p => p.evaluate(() => { app.mode = 'solo'; app.Net.isHost = true; app.goto({ s: 'journal' }); })],
  ['spart-menu', async p => p.evaluate(() => app.goto({ s: 'spartshift' }))],
  ['results', async p => p.evaluate(() => app.goto({ s: 'results', sum: { gotGems: 14, gemsTotal: 20, time: 287, revives: 2, artifact: 'a01' }, title: '1-1 The Walk Back', ci: 0, si: 2 }))],
  ['credits', async p => { await p.evaluate(() => app.goto({ s: 'credits' })); await p.waitForTimeout(2600); }],
  ['credits-mid', async p => p.evaluate(() => { app.scene.t = 30; })],
  ['credits-late', async p => p.evaluate(() => { app.scene.t = 62; })],
  ['level-hud', async p => p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); const si = CHAPTERS[0].steps.findIndex(s => s[0] === 'level'); app.startStep(0, si); })],
  ['boss-guns', async p => { await p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); app.mode = 'solo'; const si = CHAPTERS[0].steps.findIndex(s => s[0] === 'boss'); app.startStep(0, si); }); await p.waitForTimeout(2600); await p.evaluate(() => { const sc = app.scene; sc.titleT = 0; app.toasts = []; if (sc.boss) { sc.boss.st = 'land'; sc.boss.y = sc.boss.floor; } if (sc.guns) sc.guns.tipT = 1; }); }],
  ['boss-guns-reload', async p => { await p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); app.mode = 'solo'; const si = CHAPTERS[0].steps.findIndex(s => s[0] === 'boss'); app.startStep(0, si); }); await p.waitForTimeout(2600); await p.evaluate(() => { const sc = app.scene; sc.titleT = 0; app.toasts = []; if (sc.boss) { sc.boss.st = 'land'; sc.boss.y = sc.boss.floor; } if (sc.guns) { const G = sc.guns; G.setGun(0, 'paint'); G.ammo[0] = 0; G.reload(0, true); G.rel[0] = 0.5; G.reloadTip = 2.5; } }); }],
  ['pause', async p => { await p.keyboard.press('Escape'); }],
  ['pause-settings', async p => p.evaluate(() => { if (app.paused) { app.paused.sub = 'settings'; } })],
  ['dialogue', async p => { await p.evaluate(async () => { app.paused = null; const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === 'cut' && s[1] === 'violin_spot'); if (si >= 0) return app.startStep(ci, si); } }); await p.waitForTimeout(3000); }],
  ['mini-how', async p => p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === 'mini' && s[1] === 'violin'); if (si >= 0) return app.startStep(ci, si); } })],
  ['mini-play', async p => { await p.keyboard.press('Space'); await p.waitForTimeout(600); await p.keyboard.press('Space'); await p.waitForFunction(() => app.scene && app.scene.phase === 'play', { timeout: 9000 }); await p.waitForTimeout(1500); }],
  ['mini-together', async p => { await p.evaluate(() => app.scene.finish({ title: 'Ecstatic.', text: 'Sarah has not stopped grinning since the drop. Chrome gives you a nod.' })); await p.waitForTimeout(500); }],
  ['mini-done', async p => { await p.evaluate(() => { const s = app.scene; if (s.phase === 'together' && s.finish2) s.finish2(s.tog && s.tog.res || { title: 'Ecstatic.', text: 'Sarah has not stopped grinning since the drop. Chrome gives you a nod.' }); }); await p.waitForTimeout(500); }],
];
for (const [tag, w, h, ins, insb, dsf] of VPS) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf || 2, hasTouch: true, isMobile: true }); await ctx.addInitScript(PROBE);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(tag + ' ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/audio device|WebSocket/i.test(m.text())) errs.push(tag + ' ' + m.text()); });
  await p.goto(url); await p.waitForTimeout(900);
  await p.addStyleTag({ content: `#safe{padding:0 ${ins}px ${insb}px ${ins}px !important}` }); await p.evaluate(() => { localStorage.removeItem('always_progress'); app.loadProgress(); app.mode = 'solo'; app.resize(); }); await p.evaluate(HOOK);
  for (const [name, go] of SCREENS) {
    if (only && !name.startsWith(only)) continue;
    try { await go(p); } catch (e) { report.push([tag, name, ['NAV ERROR ' + e.message]]); continue; }
    await p.waitForTimeout(1300); await p.evaluate(HOOK);
    const vs = []; const cnt = await p.evaluate(() => window.__probe.last.length); if (!cnt) vs.push('no UI recorded'); for (let k = 0; k < 2; k++) { await p.waitForTimeout(150); const P = await p.evaluate(() => window.__probe); vs.push(...check(P)); }
    report.push([tag, name, [...new Set(vs)]]);
    if (tag === '956' && pre !== '-') await p.screenshot({ path: `screenshots/${pre}-${name}.png` });
  }
  // portrait rotate card
  if (!only || only === 'rotate') { await p.setViewportSize({ width: h, height: w }); await p.addStyleTag({ content: `#safe{padding:${ins}px 0 34px 0 !important}` }); await p.evaluate(() => { app.resize(); window.Input = app.Input; app.Input.anyTouch = true; }); await p.waitForTimeout(800); const P = await p.evaluate(() => window.__probe); report.push([tag, 'rotate', P.portrait ? check(P) : ['not portrait']]); if (tag === '956' && pre !== '-') await p.screenshot({ path: `screenshots/${pre}-rotate.png` }); }
  await ctx.close();
}
await b.close();
let total = 0; for (const [tag, name, vs] of report) { total += vs.length; console.log(`${vs.length ? 'FAIL' : 'ok  '} ${tag} ${name} ${vs.length}`); vs.slice(0, 12).forEach(x => console.log('     - ' + x)); }
console.log('TOTAL VIOLATIONS:', total); console.log('ERRORS:', errs.join(' | ') || 'none');
