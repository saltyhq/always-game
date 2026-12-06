// Jump SFX in co-op (Jim t181u): plain jumps are SILENT on both phones; jumping off the partner's head and getting thrown each play
// their own cue exactly once per phone.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const errs = [];
const mk = async (name, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message)); return p; };
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 852, height: 393 });
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
await host.goto(url); await host.waitForFunction(() => window.app && app.scene);
await host.evaluate(() => { localStorage.removeItem('sbs_room'); localStorage.removeItem('always_progress'); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code, null, { timeout: 8000 }); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer, null, { timeout: 10000 });
const spy = () => import('./js/audio.js').then(({ Audio }) => { window.__calls = []; const o = Audio.sfx.bind(Audio); Audio.sfx = (n, pi, v, pan) => { if (/^(jump|jump2|land|toss|headbounce2?|throw2?)$/.test(n)) __calls.push(n); return o(n, pi, v, pan); }; });
await host.evaluate(spy); await guest.evaluate(spy);
await host.evaluate(() => app.startStep(0, 2)); await guest.waitForFunction(() => app.scene && app.scene.L && app.scene.players, null, { timeout: 10000 }); await host.waitForTimeout(2500);
const press = async (pg, k = 'Space') => { await pg.evaluate((k) => { app.Input.keys.add(k); app.Input.pressedKeys.add(k); }, k); await pg.waitForTimeout(90); await pg.evaluate((k) => app.Input.keys.delete(k), k); };
const clear = () => Promise.all([host.evaluate(() => __calls.length = 0), guest.evaluate(() => __calls.length = 0)]);
const heard = async () => [await host.evaluate(() => __calls.slice()), await guest.evaluate(() => __calls.slice())];
const cnt = (a, n) => a.filter(x => x === n).length;
// apart: plain jumps on both phones
await host.evaluate(() => { const [a, q] = app.scene.players; a.x += 50; }); await host.waitForTimeout(600);
await clear(); for (let i = 0; i < 3; i++) { await guest.bringToFront(); await press(guest); await guest.waitForTimeout(700); await host.bringToFront(); await press(host); await host.waitForTimeout(700); }
const [h1, g1] = await heard(); console.log('  plain jumps -> host heard', JSON.stringify(h1), '| guest heard', JSON.stringify(g1));
ok(![...h1, ...g1].some(n => /^(jump|jump2|headbounce|throw)/.test(n)), 'plain jumps (own and partner\'s) are silent on both phones');
// guest stands on the host's head
const stack = async () => { const hx = await host.evaluate(() => { const a = app.scene.players[0]; return [a.x, a.y]; }); await guest.evaluate(([x, y]) => { const me = app.scene.players[1]; me.x = x; me.y = y - 16; me.vx = 0; me.vy = 0; me.pcool = 0; }, hx); await guest.waitForTimeout(800); return guest.evaluate(() => { const me = app.scene.players[1]; return !!(me.standOn && me.standOn.partner); }); };
const on1 = await stack(); await clear(); await guest.bringToFront(); await press(guest); await guest.waitForTimeout(900);
const [h2, g2] = await heard(); console.log('  guest jumps off host\'s head -> host heard', JSON.stringify(h2), '| guest heard', JSON.stringify(g2));
ok(on1 && cnt(g2, 'headbounce') === 1 && cnt(h2, 'headbounce') === 1 && !g2.includes('throw') && !h2.includes('throw'), 'head bounce: its cue plays once on each phone');
await guest.waitForTimeout(800); const on2 = await stack(); await clear(); await host.bringToFront(); await host.evaluate(() => { app.scene.players[0].pcool = 0; }); await press(host, 'KeyX'); await host.waitForTimeout(900);
const [h3, g3] = await heard(); console.log('  host throws guest (stacked ' + on2 + ') -> host heard', JSON.stringify(h3), '| guest heard', JSON.stringify(g3));
const cap = await host.evaluate(() => app.scene.players[0].cap);
ok(on2 && cnt(h3, 'throw') === 1 && cnt(g3, 'throw') === 1 && !h3.includes('headbounce') && !g3.includes('headbounce'), 'throw: its cue plays once on each phone, distinct from the head bounce (James cap state ' + cap + ')');
ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
