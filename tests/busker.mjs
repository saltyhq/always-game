// The Raven's Song: two phones online sing along. Host + guest hold/tap their own lines; checks the lyric clock, shared coins/score mirror, the finale and results.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const errs = [];
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('console', m => { if (m.type() === 'error' && !/audio device/i.test(m.text())) errs.push(n + ': ' + m.text()); }); p.on('pageerror', e => errs.push(n + ' pageerror: ' + e.message)); return p; };
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 896, height: 414 });
await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer);
const find = (p, type, id) => p.evaluate(async ([type, id]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && s[1] === id); if (si >= 0) return [ci, si]; } return null; }, [type, id]);
const st = await find(host, 'mini', 'busker'); await host.evaluate(([ci, si]) => app.startStep(ci, si), st); await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'busker', null, { timeout: 8000 });
await host.waitForTimeout(900); await host.screenshot({ path: 'screenshots/raven-mini-how.png' });
await host.keyboard.press('Space'); await guest.keyboard.press('Space'); await host.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 }); await guest.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 });
const sing = async (p, ms) => { await p.keyboard.down('Space'); await p.waitForTimeout(ms); await p.keyboard.up('Space'); };
// verse 1 line 1 is the host's: jump to just before it
await host.evaluate(() => { app.scene.pt = 6.5; }); await host.waitForTimeout(400);
await host.keyboard.down('Space'); for (let i = 0; i < 6; i++) { await host.keyboard.press('Space'); await host.waitForTimeout(700); } await host.waitForTimeout(500);
const m1 = { host: await host.evaluate(() => ({ cov: app.scene.cov, li: app.scene.li, pt: Math.round(app.scene.pt) })), guest: await guest.evaluate(() => ({ cov: app.scene.cov, li: app.scene.li, pt: Math.round(app.scene.pt) })) };
console.log('line1 (host sings) host/guest', JSON.stringify(m1));
await host.screenshot({ path: 'screenshots/raven-mini-sing.png' }); await guest.screenshot({ path: 'screenshots/raven-mini-sing-guest.png' }); await host.keyboard.up('Space');
// the together line at the end of verse 1 (38.3-44.0)
await host.evaluate(() => { app.scene.pt = 38.0; }); await host.waitForTimeout(300);
await host.keyboard.down('Space'); await guest.keyboard.down('Space'); for (let i = 0; i < 5; i++) { await host.keyboard.press('Space'); await guest.keyboard.press('Space'); await host.waitForTimeout(900); }
await host.screenshot({ path: 'screenshots/raven-mini-chorus.png' }); await guest.screenshot({ path: 'screenshots/raven-mini-chorus-guest.png' }); await host.keyboard.up('Space'); await guest.keyboard.up('Space'); await host.waitForTimeout(1500);
const m2 = { host: await host.evaluate(() => ({ coins: app.scene.coins, sum: +app.scene.sum.toFixed(2), harm: app.scene.harm })), guest: await guest.evaluate(() => ({ coins: app.scene.coins, sum: +app.scene.sum.toFixed(2), harm: app.scene.harm })) };
console.log('after together line host/guest', JSON.stringify(m2));
// mid-song at night with a happy crowd, then the finale
await host.evaluate(() => { app.scene.sum = 11; app.scene.coins = 31; app.scene.harm = 3; app.scene.pt = 110; }); await host.waitForTimeout(900);
await host.screenshot({ path: 'screenshots/raven-mini-night.png' }); await guest.screenshot({ path: 'screenshots/raven-mini-night-guest.png' });
await host.evaluate(() => { app.scene.pt = 163.2; }); await host.waitForTimeout(2200); await host.screenshot({ path: 'screenshots/raven-mini-finale.png' });
await host.evaluate(() => { app.scene.pt = 167.4; }); await host.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 6000 }); await guest.waitForFunction(() => app.scene.phase === 'done', null, { timeout: 6000 });
await host.waitForTimeout(3300); await host.screenshot({ path: 'screenshots/raven-mini-results.png' }); console.log('result:', JSON.stringify(await host.evaluate(() => app.scene.res)));
await host.keyboard.press('Space'); await guest.waitForFunction(() => app.scene && app.scene.constructor.name !== 'Busker' && !(app.scene.def && app.scene.def.id === 'busker'), null, { timeout: 8000 }).catch(() => {});
console.log('after: host', await host.evaluate(() => app.scene.constructor.name), 'guest', await guest.evaluate(() => app.scene.constructor.name));
console.log('ERRORS:', errs.join('\n') || 'none'); await b.close();
