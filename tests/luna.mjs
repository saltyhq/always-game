// Luna arc in play: alive cat (ch I-II) follows and pounces on small pests; angel (ch III+) glows and revives on TAP, with a cooldown. Solo + two-phone online.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0;
const ok = (n, c, d = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => !/audio device/i.test(e.message) && errs.push(n + ' ' + e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error' && !/audio device/i.test(m.text())) errs.push(n + ': ' + m.text()); }); return p; };
const find = (p, type, id) => p.evaluate(async ([type, id]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && s[1] === id); if (si >= 0) return [ci, si]; } return null; }, [type, id]);
const lunaScreen = (p) => p.evaluate(() => { const sc = app.scene, v = sc.comp.view(); const cv = document.querySelector('canvas'), r = cv.getBoundingClientRect(); const gx = v.luna[0] - sc.cam.x, gy = v.luna[1] - sc.cam.y - 6; return { cx: r.left + gx * r.width / app.VW, cy: r.top + gy * r.height / app.VH, gx, gy, ready: v.ready, form: v.form, mode: v.mode, cd: v.cd }; });
const tapDown = async (p) => { const l = await lunaScreen(p); await p.mouse.move(l.cx, l.cy); await p.mouse.down(); await p.waitForTimeout(110); await p.mouse.up(); };

// ---------- solo
const p = await mk('solo', { width: 956, height: 440 });
await p.goto(url); await p.waitForTimeout(800);
await p.evaluate(() => { localStorage.removeItem('always_progress'); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
// alive Luna in chapter I
let st = await find(p, 'level', 'BD-1'); await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(2500);
let r = await p.evaluate(() => ({ form: app.scene.comp.form, mode: app.scene.comp.luna.mode }));
ok('Deli home level: Luna is alive (cat form)', r.form === 'cat', JSON.stringify(r));
// follows: move players far right, check she keeps up
await p.waitForTimeout(500);
r = await p.evaluate(() => { const sc = app.scene; return { d: Math.abs(sc.comp.luna.x - (sc.players[0].x)) }; });
ok('cat stays with the players', r.d < 90, 'distance ' + Math.round(r.d));
// pounce on a small pest
await p.evaluate(() => { const sc = app.scene, L = sc.comp.luna, q = sc.players[0]; sc.enemies.forEach(e => e.alive = false); sc.enemies.push({ id: 9901, type: 'critter', x: q.x + 90, y: L.y, vx: 0, vy: 0, face: -1, hp: 1, alive: true, t: 0, hx: q.x + 90, hy: L.y, inv: 0, state: 0, rx: q.x + 90, ry: L.y }); L.pounceCool = 0; L.x = q.x + 30; window.__pe = sc.enemies[sc.enemies.length - 1]; });
let shot = false; for (let i = 0; i < 40; i++) { await p.waitForTimeout(100); const m = await p.evaluate(() => app.scene.comp.luna.mode); if (m === 'pounce' && !shot) { shot = true; await p.screenshot({ path: 'screenshots/luna-cat-pounce.png' }); } }
ok('cat pounced on the pest first (screenshot taken)', shot);
r = await p.evaluate(() => ({ dead: !window.__pe.alive, pounces: app.scene.stats.lunaPounces || 0 }));
ok('pest was defeated by Luna', r.dead && r.pounces >= 1, JSON.stringify(r));
await p.screenshot({ path: 'screenshots/luna-cat-follow.png' });

for (const lv of ['1-1', '1-2', 'NO-1', 'NF-1']) { const s2 = await find(p, 'level', lv); await p.evaluate(([ci, si]) => { app.cur = { ci, si }; app.startStep(ci, si); }, s2); await p.waitForTimeout(1500); ok(lv + ': no Luna (she lives at home, not on adventures)', await p.evaluate(() => !app.scene.comp || !app.scene.comp.luna)); }
// angel Luna in chapter III
st = await find(p, 'level', '3-1'); await p.evaluate(([ci, si]) => { app.cur = { ci, si }; app.startStep(ci, si); }, st); await p.waitForTimeout(2800);
r = await p.evaluate(() => ({ form: app.scene.comp.form }));
ok('after her goodbye (ch6) Luna is an angel', r.form === 'angel', JSON.stringify(r));
r = await p.evaluate(() => { const sc = app.scene; return { ready: sc.comp.view().ready }; });
ok('angel not "ready" while everyone is up', !r.ready);
await p.evaluate(() => { const sc = app.scene; sc.toBubble(sc.players[1]); sc.players[1].hp = 0; sc.players[1].reviveCool = 1e6; });
await p.waitForTimeout(1500);
let l = await lunaScreen(p);
ok('a friend is down: Luna glows and waits for a tap', l.ready && l.mode === 'beckon', JSON.stringify(l));
await p.screenshot({ path: 'screenshots/luna-angel-revive-prompt.png' });
await tapDown(p); await p.waitForTimeout(250); await p.screenshot({ path: 'screenshots/luna-angel-revive-fly.png' }); await p.waitForTimeout(1300);
r = await p.evaluate(() => { const sc = app.scene; return { st: sc.players[1].state, hp: sc.players[1].hp, revives: sc.stats.lunaRevives || 0, keep: app.progress.artifacts.includes('m418') }; });
ok('tapping Luna revived the friend', r.st === 'ok' && r.revives === 1, JSON.stringify(r));
ok('Angel Feather keepsake awarded', r.keep);
await p.screenshot({ path: 'screenshots/luna-angel-revived.png' });
// cooldown
await p.evaluate(() => { const sc = app.scene; sc.toBubble(sc.players[0]); sc.players[0].hp = 0; sc.players[0].reviveCool = 1e6; });
await p.waitForTimeout(1200); l = await lunaScreen(p);
ok('cooldown: Luna is resting (not ready) right after a revive', !l.ready && l.cd > 5, JSON.stringify(l));
await p.screenshot({ path: 'screenshots/luna-angel-cooldown.png' });
await tapDown(p); await p.waitForTimeout(900);
r = await p.evaluate(() => app.scene.players[0].state); ok('tap during cooldown does nothing', r === 'bubble', r);
await p.evaluate(() => { app.scene.comp.luna.cool = 0; }); await p.waitForTimeout(500);
await p.keyboard.press('KeyV'); await p.waitForTimeout(1500);
r = await p.evaluate(() => app.scene.players[0].state); ok('V key also taps Luna (desktop)', r === 'ok', r);

// ---------- online: guest taps
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 896, height: 414 });
await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer);
st = await find(host, 'level', '3-1'); await host.evaluate(([ci, si]) => app.startStep(ci, si), st);
await guest.waitForFunction(() => app.scene && app.scene.comp !== undefined || (app.scene && app.scene.L), null, { timeout: 15000 }); await host.waitForTimeout(3000);
await guest.evaluate(() => { const sc = app.scene; sc.toBubble(sc.players[1]); sc.players[1].hp = 0; sc.players[1].reviveCool = 1e6; });
await host.evaluate(() => { app.scene.players[1].reviveCool = 1e6; });
await guest.waitForFunction(() => app.scene.players[1].state === 'bubble', null, { timeout: 8000 }); await host.waitForTimeout(1200);
l = await lunaScreen(guest); ok('online: guest sees Luna glowing/ready', l.ready && l.form === 'angel', JSON.stringify(l));
await guest.screenshot({ path: 'screenshots/luna-online-guest-prompt.png' });
await tapDown(guest); await host.waitForTimeout(1800);
const hs = await host.evaluate(() => app.scene.players[1].state), gs = await guest.evaluate(() => app.scene.players[1].state);
ok('online: guest tapped Luna, revived on both phones', hs === 'ok' && gs === 'ok', hs + '/' + gs);
await guest.screenshot({ path: 'screenshots/luna-online-guest-revived.png' });
console.log('ERRORS:', errs.length ? errs.join('\n') : 'none'); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); await b.close(); process.exit(fails || errs.length ? 1 : 0);
