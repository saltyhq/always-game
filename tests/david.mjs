// 26a Boss David = Sarah's fight. Solo plays Sarah. P1 Sarah-only poster reflects (James swats/blocks, clipboard, coffee),
// P2 boost + trophy kicks (Sarah only), P3 resignation keys I-Q-U-I-T + SEND (Sarah only), James swats planes. Online: Sarah's phone counts, James's doesn't.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0; const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 2).join(' | '))); return p; };
const p = await mk('solo', { width: 956, height: 440 }); await p.goto(url); await p.waitForTimeout(700);
const find = (pg) => pg.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === 'boss' && s[1] === 'david'); if (si >= 0) return [ci, si]; } });
const step = await find(p);
await p.evaluate(([ci, si]) => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); app.startStep(ci, si); }, step); await p.waitForTimeout(3200);
const st = () => p.evaluate(() => { const B = app.scene.boss; return { st: B.st, hp: B.hp, tr: B.tr.join(''), typed: B.typed, say: B.say }; });
ok('solo plays Sarah', await p.evaluate(() => { const s = app.scene; return s.players[s.ctrl].char.startsWith('sarah'); }));
await p.screenshot({ path: 'screenshots/david-p1.png' });
// real reflect by Sarah's punch
await p.evaluate(() => { const s = app.scene, B = s.boss, pl = s.players[s.ctrl]; app.toasts = []; B.st = 'p1'; pl.face = 1; s.proj.push({ x: pl.x + 12, y: pl.y - 8, vx: -5, vy: 0, life: 5, kind: 'poster1' }); });
await p.keyboard.press('KeyX'); await p.waitForTimeout(100);
const rp = await p.evaluate(() => app.scene.proj.filter(q => q.kind.startsWith('rposter')).length);
ok('Sarah punches a poster back', rp === 1, String(rp));
await p.evaluate(() => { const s = app.scene, B = s.boss; const r = s.proj.find(q => q.kind.startsWith('rposter')); if (r) { r.x = B.x; r.y = B.y - 30; } }); await p.waitForTimeout(200);
ok('a returned poster = 1 hit', (await st()).hp === 6, JSON.stringify(await st()));
// James can only swat
const sw = await p.evaluate(() => { const s = app.scene, B = s.boss; s.proj.push({ x: 300, y: 150, vx: 0, vy: 0, life: 5, kind: 'poster2' }); B.hit('reflect', '300,150,j|j'); return { left: s.proj.filter(q => q.kind === 'poster2' && q.life > 0).length, back: s.proj.filter(q => q.kind.startsWith('rposter')).length }; });
ok('James swats posters away (no return)', sw.left === 0 && sw.back === 0, JSON.stringify(sw));
// clipboard + coffee
const cb = await p.evaluate(async () => { const s = app.scene, B = s.boss, S = B.sarah, J = B.james; J.x = J.rx = S.x + 12; J.y = J.ry = S.y; s.proj.push({ x: J.rx, y: J.ry - 30, vx: 0, vy: 60, life: 5, kind: 'clip' }); B.think(1 / 60); const eaten = !s.proj.some(q => q.kind === 'clip' && q.life > 0 && Math.abs(q.x - J.rx) < 2);
  S.hp = 1; B.cf = 1; J.x = J.rx = S.x + 5; await new Promise(r => setTimeout(r, 300)); return { eaten, hp: S.hp, cf: B.cf }; });
ok('James close = clipboard eats the reply-all paper', cb.eaten, JSON.stringify(cb));
ok('James brings coffee: +1 heart for Sarah', cb.hp === 2 && cb.cf === 0, JSON.stringify(cb));
await p.evaluate(() => { const s = app.scene, B = s.boss; s.proj.push({ x: B.x, y: B.y - 30, vx: 0, vy: 0, life: 3, kind: 'rposter0' }); }); await p.waitForTimeout(300);
ok('two returns -> phase 2 (podium)', (await st()).st === 'p2', JSON.stringify(await st()));
await p.waitForTimeout(1200); await p.screenshot({ path: 'screenshots/david-p2.png' });
// real boost: Sarah stands on James and presses A
const boost = await p.evaluate(async () => { const s = app.scene, S = s.players[s.ctrl], J = s.players[1 - s.ctrl]; J.x = 200; J.vx = 0; S.x = 200; S.y = J.y - 30; S.vy = 0; s.partnerMode = 'wait'; await new Promise(r => setTimeout(r, 500)); const on = !!(S.standOn && S.standOn.partner); return { on }; });
await p.keyboard.press('KeyX'); await p.waitForTimeout(60);
const vy = await p.evaluate(() => { const s = app.scene; return Math.round(s.players[s.ctrl].vy); });
ok('Sarah on James + A = BOOST', boost.on && vy < -450, JSON.stringify({ ...boost, vy }));
await p.evaluate(() => { app.scene.partnerMode = 'follow'; });
// real kick: boost from under trophy 0, punch when she's level with it (a plain jump can't reach)
const plain = await p.evaluate(async () => { const s = app.scene, B = s.boss, S = s.players[s.ctrl]; S.x = B.trX(0); S.y = B.floor; S.vy = -400; S.onGround = false; let best = 1e9; for (let i = 0; i < 50; i++) { await new Promise(r => requestAnimationFrame(r)); best = Math.min(best, S.y); } return Math.round(B.floor - best); });
const kick = await p.evaluate(async () => { const s = app.scene, B = s.boss, S = s.players[s.ctrl], J = s.players[1 - s.ctrl]; s.partnerMode = 'wait'; J.x = B.trX(0) - 2; J.vx = 0; S.x = B.trX(0); S.y = J.y - 30; S.vy = 0; await new Promise(r => setTimeout(r, 500)); S.vy = -610; S.onGround = false; S.standOn = null;
  for (let i = 0; i < 90; i++) { await new Promise(r => requestAnimationFrame(r)); S.x = B.trX(0); S.face = 1; const h = B.floor - S.y; if (h > 66 && h < 86 && S.vy > 0) { S.punch = 0.18; } if (B.tr[0] === 0) break; } s.partnerMode = 'follow'; return B.tr.join(''); });
ok('a plain jump cannot reach the trophies', plain < 63, String(plain));
ok('boosted Sarah kicks a trophy for real', kick === '011', kick);
await p.evaluate(() => app.scene.boss.hit('punch', 'tr1|j'));
ok('James cannot kick trophies', (await st()).tr === '011', JSON.stringify(await st()));
await p.evaluate(() => { const B = app.scene.boss; B.hit('punch', 'tr1|s'); B.hit('punch', 'tr2|s'); });
ok('Sarah kicks 3 trophies -> phase 3 at 2 HP', JSON.stringify(await st()).includes('"st":"p3","hp":2'), JSON.stringify(await st()));
await p.waitForTimeout(1500); await p.evaluate(() => { const B = app.scene.boss; B.hit('punch', 'k0|s'); B.hit('punch', 'k1|s'); }); await p.waitForTimeout(400); await p.screenshot({ path: 'screenshots/david-p3.png' });
await p.evaluate(() => { const B = app.scene.boss; B.hit('punch', 'k3|s'); B.hit('punch', 'k2|j'); });
ok('keys need the right order and Sarah', (await st()).typed === 2, JSON.stringify(await st()));
await p.evaluate(() => { const B = app.scene.boss; B.hit('punch', 'send|s'); B.hit('punch', 'k2|s'); B.hit('punch', 'k3|s'); B.hit('punch', 'k4|s'); });
ok('typed I-Q-U-I-T (SEND not early)', (await st()).typed === 5 && (await st()).st === 'p3', JSON.stringify(await st()));
await p.waitForTimeout(300); await p.screenshot({ path: 'screenshots/david-send.png' });
await p.evaluate(() => app.scene.boss.hit('punch', 'send|s'));
ok('SEND pops the balloon: David down', (await st()).st === 'death', JSON.stringify(await st()));
await p.waitForTimeout(4400);
ok('win -> results + Resignation Letter (k13)', await p.evaluate(() => app.scene.constructor.name === 'ResultsScene' && app.progress.artifacts.includes('k13')));
// online: guest is Sarah
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 852, height: 393 });
await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer);
await host.evaluate(([ci, si]) => app.startStep(ci, si), step); await guest.waitForFunction(() => app.scene && app.scene.boss && app.scene.boss.id === 'david', null, { timeout: 10000 }); await host.waitForTimeout(3000);
const who = await Promise.all([host, guest].map(pg => pg.evaluate(() => { const s = app.scene; return s.players[s.boss.sSlot].char + '@' + (s.owns(s.boss.sSlot) ? 'mine' : 'theirs'); })));
console.log('sarah owner host/guest:', who.join(' / '));
const sPg = who[0].endsWith('mine') ? host : guest, jPg = sPg === host ? guest : host;
await host.evaluate(() => { const B = app.scene.boss; B.toP2(); }); await host.waitForTimeout(500);
await jPg.evaluate(() => { const B = app.scene.boss; B._who = 'james'; B.report('punch', 'tr0'); }); await host.waitForTimeout(500);
const a1 = await host.evaluate(() => app.scene.boss.tr.join(''));
await sPg.evaluate(() => { const B = app.scene.boss; B._who = 'sarah'; B.report('punch', 'tr1'); }); await host.waitForTimeout(600);
const a2 = await host.evaluate(() => app.scene.boss.tr.join('')); const g2 = await guest.evaluate(() => app.scene.boss.tr.join(''));
ok('online: James\'s phone cannot kick, Sarah\'s can (host + guest agree)', a1 === '111' && a2 === '101' && g2 === '101', [a1, a2, g2].join(' '));
await guest.screenshot({ path: 'screenshots/david-online-guest.png' });
ok('no page errors', !errs.length, errs.join(' | '));
console.log(fails ? 'SOME FAIL' : 'ALL PASS'); await b.close();
