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
let served = 0;
for (let i = 0; i < 60; i++) { const need = await guest.evaluate(() => app.scene.active().length); if (need) { await guest.keyboard.press('Space'); served++; } await host.waitForTimeout(200); }
const h = await host.evaluate(() => ({ nRes: app.scene.nRes, hap: app.scene.hap, walker: app.scene.walker() })), g = await guest.evaluate(() => ({ nRes: app.scene.nRes, hap: app.scene.hap, me: app.scene.me }));
console.log('guest caretaker taps:', served, 'host served count:', [...h.nRes].filter(c => c === '1').length, 'host hap', h.hap, 'guest hap', g.hap, 'guest slot', g.me, 'walker', h.walker);
await guest.screenshot({ path: 'screenshots/online-dogsit-guest.png' });
// level with companions
await host.evaluate(() => { app.progress.dogs = true; app.progress.dogPick = 3; app.startStep(6, 3); });
await guest.waitForFunction(() => app.scene && app.scene.constructor.name === 'LevelScene', null, { timeout: 10000 }); await host.waitForTimeout(3000);
const gv = await guest.evaluate(() => { const v = app.scene.comp && app.scene.comp.view(); return v ? { luna: !!v.luna, dogs: v.dogs.map(d => d[0]) } : null; });
console.log('guest sees companions:', JSON.stringify(gv));
await guest.screenshot({ path: 'screenshots/online-companions-guest.png' });
console.log('ERRORS:', errs.join('\n') || 'none'); await b.close();
