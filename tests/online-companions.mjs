// Two phones: dog sitting over the network (guest is the caretaker first), then a level where the guest sees Luna + both dogs from the host.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const errs = [];
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('console', m => { if (m.type() === 'error' && !/audio device/i.test(m.text())) errs.push(n + ': ' + m.text()); }); p.on('pageerror', e => errs.push(n + ' PAGE: ' + e.message)); return p; };
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 896, height: 414 });
await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer);
const find = (type, id) => host.evaluate(async ([type, id]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && s[1] === id); if (si >= 0) return [ci, si]; } return null; }, [type, id]);
const dogsAt = await find('mini', 'dogs');
await host.evaluate(([ci, si]) => app.startStep(ci, si), dogsAt); await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'dogs');
await host.waitForTimeout(800); await host.keyboard.press('Space'); await guest.keyboard.press('Space');
await host.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 });
let served = 0; // Dogs rewrite: the guest walks its own pair (lane switches over the network); host stays authoritative
for (let i = 0; i < 30; i++) { await guest.keyboard.press(i % 2 ? 'ArrowUp' : 'ArrowDown'); served++; await host.waitForTimeout(250); }
await host.waitForTimeout(400);
const h = await host.evaluate(() => ({ hap: Math.round(app.scene.hap), L: app.scene.L.join(','), d: Math.round(app.scene.d) })), g = await guest.evaluate(() => ({ hap: Math.round(app.scene.hap), L: app.scene.L.join(','), d: Math.round(app.scene.d), me: app.scene.me }));
console.log('guest lane taps:', served, 'host', JSON.stringify(h), 'guest', JSON.stringify(g), 'in sync:', Math.abs(h.hap - g.hap) <= 3 && Math.abs(h.d - g.d) < 40);
await guest.screenshot({ path: 'screenshots/online-dogsit-guest.png' });
// level with companions
await host.evaluate(() => { app.progress.dogs = true; app.progress.dogPick = 3; app.startStep(6, 3); });
await guest.waitForFunction(() => app.scene && app.scene.constructor.name === 'LevelScene', null, { timeout: 10000 }); await host.waitForTimeout(3000);
const gv = await guest.evaluate(() => { const v = app.scene.comp && app.scene.comp.view(); return v ? { luna: !!v.luna, dogs: v.dogs.map(d => d[0]) } : null; });
console.log('guest sees companions:', JSON.stringify(gv));
await guest.screenshot({ path: 'screenshots/online-companions-guest.png' });
console.log('ERRORS:', errs.join('\n') || 'none'); await b.close();
