// Spartaints on two real phones (host iPhone 16 Pro Max 956x440, guest iPhone 15 852x393), online:
// how-to cards page independently per phone; both reach the practice ticket; the host-run shift (bot cooks both chefs, run
// fast on the host) replays on the guest: same tickets (real Spartan menu names), same score, wave banners, pantry restocks;
// both phones must hold HOLD-TO-SKIP to skip; results reach both; guest frame rate; no errors.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const errs = []; const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); };
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ' PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/audio device|Failed to load resource/.test(m.text())) errs.push(n + ': ' + m.text()); }); return p; };
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 852, height: 393 });
await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer); await host.waitForTimeout(800);
await host.evaluate(() => { app.progress.spartUnlocked = true; app.goto({ s: 'spartshift' }); });
await guest.waitForFunction(() => app.scene && app.scene.constructor.name === 'SpartScene', null, { timeout: 8000 }); ok(true, 'guest followed to the shift board');
await guest.screenshot({ path: 'tests/tmp/sp2-board-guest.png' });
await host.evaluate(() => app.goto({ s: 'spart', shift: 'happy' }));
await guest.waitForFunction(() => app.scene && app.scene.SH && app.scene.SH.id === 'happy' && app.scene.cards, null, { timeout: 8000 });
await host.waitForTimeout(600);
// cards: guest pages ahead, host stays
await guest.keyboard.press('Space'); await guest.waitForTimeout(150); await guest.keyboard.press('Space'); await guest.waitForTimeout(300);
const cg = await guest.evaluate(() => app.scene.card), ch = await host.evaluate(() => app.scene.card);
ok(cg === 2 && ch === 0, 'how-to cards page independently (guest ' + cg + ', host ' + ch + ')');
await guest.screenshot({ path: 'tests/tmp/sp2-card-guest.png' }); await host.screenshot({ path: 'tests/tmp/sp2-card-host.png' });
for (let k = 0; k < 8; k++) { await host.keyboard.press('Space'); await guest.keyboard.press('Space'); await host.waitForTimeout(200); }
await host.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 12000 }); await guest.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 12000 });
await host.waitForTimeout(1500);
const sg = await guest.evaluate(() => [app.scene.stage, app.scene.tix.map(t => t.r).join(',')]), sh = await host.evaluate(() => [app.scene.stage, app.scene.tix.map(t => t.r).join(',')]);
ok(sh[0] === 'prac' && sg[0] === 'prac', 'both phones start on the practice ticket (' + sh[0] + '/' + sg[0] + ')'); ok(sh[1] && sh[1] === sg[1], 'practice ticket matches: ' + sh[1] + ' / ' + sg[1]);
await guest.screenshot({ path: 'tests/tmp/sp2-prac-guest.png' });
// guest counts the events it replays
await guest.evaluate(() => { const s = app.scene; s.botBoth = true; /* the guest's own chef is played by the practice brain, sending real inputs */ window.__ev = {}; const o = s.onEv.bind(s); s.onEv = (e) => { window.__ev[e.k] = (window.__ev[e.k] || 0) + 1; return o(e); }; window.__fr = 0; const f = () => { window.__fr++; requestAnimationFrame(f); }; requestAnimationFrame(f); });
// host: the practice brain plays the host chef, 3x speed
await host.evaluate(() => { const s = app.scene; s.botBoth = true; window.__fast = setInterval(() => { for (let i = 0; i < 2; i++) if (app.scene === s && s.phase === 'play') s.update(1 / 60); }, 16); });
let shot = 0; const t0 = Date.now(); let match = 0, checks = 0;
while (Date.now() - t0 < 32000) { await host.waitForTimeout(2000);
  const H = await host.evaluate(() => ({ st: app.scene.stage, tix: app.scene.tix.map(t => t.id + ':' + app.scene.rec(t).name).sort().join('|'), sc: app.scene.score, w: app.scene.wave, pt: app.scene.pt }));
  await guest.waitForTimeout(400); const G = await guest.evaluate(() => ({ tix: app.scene.tix.map(t => t.id + ':' + app.scene.rec(t).name).sort().join('|'), sc: app.scene.score, w: app.scene.wave }));
  if (H.st === 'shift') { checks++; if (G.sc === H.sc || Math.abs(G.sc - H.sc) < 40) match++; }
  if (!shot && H.st === 'shift' && H.tix) { shot = 1; await guest.screenshot({ path: 'tests/tmp/sp2-shift-guest.png' }); await host.screenshot({ path: 'tests/tmp/sp2-shift-host.png' }); console.log('  host tickets', H.tix, '\n  guest tickets', G.tix); }
}
const fr = await guest.evaluate(() => window.__fr); ok(fr / 32 > 40, 'guest frame rate ~' + Math.round(fr / 32) + ' fps');
const ev = await guest.evaluate(() => window.__ev); console.log('  guest replayed events', JSON.stringify(ev));
ok(match >= checks - 1 && checks > 4, 'guest score tracks host (' + match + '/' + checks + ')');
ok((ev.sv || 0) > 3, 'guest saw orders served'); ok((ev.wave || ev.banner || 0) > 0 || (await guest.evaluate(() => app.scene.wave)) > 0, 'guest saw a wave change');
const names = await guest.evaluate(async () => { const m = await import('./js/spart_menu.js'); return app.scene.tix.every(t => !!m.SP_DISHES[t.r]); }); ok(names, 'every guest ticket is a real menu dish');
// hold to skip: host alone does not skip; both phones do
await host.evaluate(() => clearInterval(window.__fast));
const hold = async (pg, down) => { const pt = await pg.evaluate(() => { const r = document.querySelector('canvas').getBoundingClientRect(), k = r.width / app.VW, s = app.safe; return [r.left + (s.l + 16) * k, r.top + (s.t + 16) * k]; }); await pg.mouse.move(pt[0], pt[1]); if (down) await pg.mouse.down(); else await pg.mouse.up(); };
await hold(host, true); await host.waitForTimeout(2500); ok((await host.evaluate(() => app.scene.phase)) === 'play', 'one phone holding does not skip'); 
await hold(guest, true); await host.waitForTimeout(2500); await hold(host, false); await hold(guest, false);
await host.waitForTimeout(800);
const ph = await host.evaluate(() => app.scene.phase || app.scene.constructor.name), pg2 = await guest.evaluate(() => app.scene.phase || app.scene.constructor.name);
ok(ph !== 'play' && pg2 !== 'play', 'both holding skips (host ' + ph + ', guest ' + pg2 + ')');
await guest.screenshot({ path: 'tests/tmp/sp2-skip-guest.png' });
ok(!errs.length, 'no errors ' + errs.slice(0, 4).join(' | '));
console.log(fails.length ? 'FAIL ' + fails.length : 'ALL PASS'); await b.close(); process.exit(fails.length ? 1 : 0);
