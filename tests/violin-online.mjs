// Chrome at the Dome, two phones online: riff hits, crowd headbang/cash, and the role swap at the drop all sync.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const errs = [];
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('console', m => { if (m.type() === 'error' && !/audio device/i.test(m.text())) errs.push(n + ': ' + m.text()); }); p.on('pageerror', e => errs.push(n + ' pageerror: ' + e.message)); return p; };
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 896, height: 414 });
await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer);
const find = (p, type, id) => p.evaluate(async ([type, id]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && s[1] === id); if (si >= 0) return [ci, si]; } return null; }, [type, id]);
const ok = (c, m) => { if (!c) errs.push('FAIL: ' + m); console.log(c ? 'ok  ' : 'FAIL', m); };
const sc = (p, f) => p.evaluate(f);

const st = await find(host, 'mini', 'violin');
await host.evaluate(([ci, si]) => app.startStep(ci, si), st);
await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'violin', null, { timeout: 8000 });
await host.waitForTimeout(800); await host.keyboard.press('Space'); await guest.keyboard.press('Space');
await host.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 });
await guest.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 });
ok(true, 'both phones reached play');
// host is James (slot 0) and starts as the fiddler; mash Space on both
await host.waitForFunction(() => app.scene.pt > 4.1, null, { timeout: 10000 });
for (let i = 0; i < 24; i++) { await host.keyboard.press('Space'); await guest.keyboard.press('Space'); await host.waitForTimeout(160); }
const mid = await sc(host, () => ({ e: app.scene.energy(), hits: app.scene.hits.filter(c => c !== '.' && c !== 'm').length, bangs: app.scene.bh.filter(c => c === 'y').length, cash: app.scene.ch.filter(c => c === 'y').length, fid: app.scene.fiddler(), swapped: app.scene.swapped }));
ok(mid.e >= 0, 'hype meter is live (' + mid.e + '%)');
ok(mid.hits + mid.bangs + mid.cash >= 1, 'at least one riff/headbang/cash registered: ' + JSON.stringify(mid));
const ge = await sc(guest, () => app.scene.energy());
ok(ge === mid.e, 'guest hype mirrors host (' + ge + ')');
await host.screenshot({ path: 'screenshots/violin-online-host.png' });
await guest.screenshot({ path: 'screenshots/violin-online-guest.png' });
// jump both to the drop so the swap fires on the host sim
await host.evaluate(() => { const s = app.scene; s.pt = 31.0; s.sim(0.016, [{ ev: [] }, { ev: [] }]); });
await host.waitForTimeout(500);
ok(await sc(host, () => app.scene.swapped === true), 'host swapped at the drop');
ok(await sc(guest, () => app.scene.swapped === true), 'guest mirrors the swap');
ok(await sc(host, () => app.scene.fiddler() === 1), 'after the drop, the guest/Sarah side takes the riffs');
await host.screenshot({ path: 'screenshots/violin-online-drop.png' });
// finish via the song end
await host.evaluate(() => { const s = app.scene; s.hits = s.chart.map(n => n.k === 'drop' ? 'D' : 'p'); s.bh = s.bangs.map(() => 'y'); s.ch = s.cash.map(() => 'y'); s.pt = 121; s.sim(0.016, [{ ev: [] }, { ev: [] }]); });
await host.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 8000 });
ok(await sc(host, () => /ECSTATIC/i.test(app.scene.res && app.scene.res.title || '')), 'finale title is Sarah ecstatic');
await guest.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 8000 }); ok(true, 'guest mirrors done');
await host.screenshot({ path: 'screenshots/violin-online-ecstatic.png' });
await guest.screenshot({ path: 'screenshots/violin-online-ecstatic-guest.png' });
const bad = errs.filter(e => !/audio device/i.test(e));
console.log('ERRORS:', bad.join('\n') || 'none');
await b.close();
process.exit(bad.length ? 1 : 0);
