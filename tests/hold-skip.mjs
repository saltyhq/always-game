// HOLD TO SKIP (Jim t150u), two phones over the server: one phone holding never skips; both holding ~1.5 s skips on both;
// letting go cancels; the skip lands a fair result (keepsake awarded, results card clears itself, next step loads);
// the corner never leaks taps into the mini; Raven's Song / Billiards use their own graceful wraps; solo needs one hold.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0;
const ok = (n, c, d = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => !/audio device/i.test(e.message) && errs.push(n + ': ' + e.message)); return p; };
const find = (p, id) => p.evaluate(async (id) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === 'mini' && s[1] === id); if (si >= 0) return [ci, si]; } }, id);
const SK = (p) => p.evaluate(async () => { const { SkipHold } = await import('./js/skiphold.js'); return { H: SkipHold.H.slice(), f: SkipHold.fill, done: SkipHold.done, zone: !!app.Input.skipZone, ph: app.scene.phase, id: app.scene.def && app.scene.def.id, res: app.scene.res }; });
// press-and-hold in the corner with the mouse (the real pointer path), in CSS pixels
const cornerXY = (p) => p.evaluate(async () => { const { SkipHold } = await import('./js/skiphold.js'); const r = SkipHold.rect(app), R = document.querySelector('canvas').getBoundingClientRect(); return [R.left + r.cx * R.width / app.VW, R.top + r.cy * R.height / app.VH]; });
const holdMouse = async (p) => { const [x, y] = await cornerXY(p); await p.mouse.move(x, y); await p.mouse.down(); };
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 852, height: 393 });
await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer, null, { timeout: 20000 });
const start = async (id) => { const st = await find(host, id); await host.evaluate(([ci, si]) => app.startStep(ci, si), st); await guest.waitForFunction((id) => app.scene && app.scene.def && app.scene.def.id === id, id, { timeout: 10000 });
  await host.waitForTimeout(700); await host.keyboard.press('Space'); await guest.keyboard.press('Space'); await host.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 12000 }); await guest.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 }); await host.waitForTimeout(400); return st; };
// ---- Dog sitting (k14 keepsake from its own finish)
const st = await start('dogs');
ok('corner control shows on both phones', (await SK(host)).zone && (await SK(guest)).zone);
const lane0 = await host.evaluate(() => JSON.stringify(app.scene.pack()));
await host.keyboard.down('KeyQ'); await host.waitForTimeout(2600);
let h = await SK(host), g = await SK(guest);
ok('one phone holding never skips', h.ph === 'play' && h.f === 0, JSON.stringify(h));
ok('the other phone sees its partner holding', g.H[0] === true && g.H[1] === false, JSON.stringify(g.H));
// both hold briefly, then the guest lets go: cancels
await holdMouse(guest); await host.waitForTimeout(800); h = await SK(host); const mid = h.f;
await guest.mouse.up(); await host.waitForTimeout(500); h = await SK(host);
ok('both holding fills the ring', mid > 0.2 && mid < 1, String(mid));
ok('letting go cancels (ring empties, still playing)', h.f === 0 && h.ph === 'play', JSON.stringify({ f: h.f, ph: h.ph }));
// both hold for real
await holdMouse(guest); await host.waitForTimeout(2300); h = await SK(host); g = await SK(guest);
ok('both holding ~1.5 s skips on the host', h.ph === 'done' && h.res && h.res.skipped, JSON.stringify({ ph: h.ph, res: h.res && h.res.title }));
ok('...and on the guest', g.ph === 'done', g.ph);
await host.keyboard.up('KeyQ'); await guest.mouse.up();
await host.waitForFunction((st) => app.cur && (app.cur.si !== st[1] || app.cur.ci !== st[0]), st, { timeout: 15000 }).catch(() => {});
const after = await host.evaluate(() => ({ cur: app.cur, sc: app.scene.constructor.name }));
ok('results card clears itself and the story moves on', after.cur && after.cur.si === st[1] + 1, JSON.stringify(after));
ok('skip still awards the keepsake (k14)', await host.evaluate(() => app.progress.artifacts.includes('k14')));

await guest.waitForTimeout(2500); ok('guest follows to the next step', await guest.evaluate((n) => app.cur && app.cur.si === n, st[1] + 1));
// ---- corner taps never reach the mini (Kayak: every tap is a paddle stroke)
await start('kayak'); await host.evaluate(() => { app.scene.myStroke = 0; app.scene._strokes = 0; const L = app.scene.local.bind(app.scene); app.scene.local = (inp) => { if (inp.n) app.scene._strokes++; return L(inp); }; });
for (let i = 0; i < 6; i++) { const [x, y] = await cornerXY(host); await host.mouse.click(x, y); await host.waitForTimeout(80); }
const strokes = await host.evaluate(() => app.scene._strokes);
ok('taps on the corner do not count as game taps', strokes === 0, String(strokes));
await host.mouse.click(400, 300); await host.waitForTimeout(150); ok('...while a tap elsewhere still paddles', await host.evaluate(() => app.scene._strokes) > 0);
// ---- Raven's Song: the old tap-vote is gone, the hold lands its graceful wrap on both phones
await start('busker'); await host.evaluate(() => { app.scene.pt = 18; }); await host.waitForTimeout(500);
ok('busker: old SKIP vote button no longer captures taps', await host.evaluate(() => app.scene.onSkip(app.scene.skipRect())) === false);
await host.keyboard.down('KeyQ'); await guest.keyboard.down('KeyQ'); await host.waitForTimeout(2400);
const bh = await host.evaluate(() => app.scene.skipT), bg = await guest.evaluate(() => app.scene.skipT);
ok('busker: both holding starts James\'s graceful wrap on both', bh >= 0 && bg >= 0, JSON.stringify([bh, bg]));
await host.keyboard.up('KeyQ'); await guest.keyboard.up('KeyQ');
await host.waitForFunction(() => app.scene.phase === 'done' || !app.scene.def || app.scene.def.id !== 'busker', null, { timeout: 12000 }).catch(() => {});
ok('busker: wrap finishes', await host.evaluate(() => app.scene.phase === 'done' || !app.scene.def || app.scene.def.id !== 'busker'));
// ---- Billiards (own class)
{ const s2 = await find(host, 'billiards'); await host.evaluate(([ci, si]) => app.startStep(ci, si), s2); await guest.waitForFunction(() => app.scene && app.scene.constructor.name === 'Billiards', null, { timeout: 10000 }); await host.waitForTimeout(1200);
  console.log('billiards state', JSON.stringify(await host.evaluate(async () => { const { SkipHold } = await import('./js/skiphold.js'); return { ph: app.scene.phase, zone: app.Input.skipZone, el: SkipHold.eligible(app), id: SkipHold.id(app.scene) }; })));
  await host.keyboard.down('KeyQ'); await guest.keyboard.down('KeyQ'); await host.waitForTimeout(2300);
  ok('billiards: both holding ends the game on the current score', await host.evaluate(() => app.scene.constructor.name !== 'Billiards' || app.scene.phase === 'done'));
  await host.keyboard.up('KeyQ'); await guest.keyboard.up('KeyQ'); }
await b.close().catch(() => {});
// ---- solo: one hold works
const b2 = await webkit.launch(); const sp = await (await b2.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true })).newPage(); sp.on('pageerror', e => errs.push('solo: ' + e.message));
await sp.goto(url); await sp.waitForTimeout(600); await sp.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
const ks = await find(sp, 'kayak'); await sp.evaluate(([ci, si]) => app.startStep(ci, si), ks); await sp.waitForTimeout(900); await sp.keyboard.press('Space'); await sp.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 12000 });
await holdMouse(sp); await sp.waitForTimeout(2200); ok('solo: one hold skips', await sp.evaluate(() => app.scene.phase === 'done' && app.scene.res && app.scene.res.skipped)); await sp.mouse.up();
// short mini: no control (The Deck at Night caps at 22 s)
const ht = await find(sp, 'hottub'); await sp.evaluate(([ci, si]) => app.startStep(ci, si), ht); await sp.waitForTimeout(900); await sp.keyboard.press('Space'); await sp.waitForTimeout(4500);
ok('a mini that ends under 30 s has no skip control', await sp.evaluate(() => !app.Input.skipZone));
await b2.close();
ok('no page errors', !errs.length, errs.slice(0, 4).join(' | '));
console.log(fails ? 'SOME FAIL (' + fails + ')' : 'ALL PASS');
