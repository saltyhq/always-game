// Two phones online: new story pieces. Cutscene choice sync + Brewhaha, Violin, Old Camera, Fire minis.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const errs = [];
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('console', m => { if (m.type() === 'error' && !/audio device/i.test(m.text())) errs.push(n + ': ' + m.text()); }); p.on('pageerror', e => { if (!/audio device/i.test(e.message)) errs.push(n + ' PAGEERR ' + e.message); }); return p; };
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 896, height: 414 });
await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer);
console.log('chars host/guest', await host.evaluate(() => app.chars.join(',')), await guest.evaluate(() => app.chars.join(',')));
const find = (type, id) => host.evaluate(async ([type, id]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && s[1] === id); if (si >= 0) return [ci, si]; } return null; }, [type, id]);
const readyBoth = async () => { await host.waitForTimeout(800); await host.keyboard.press('Space'); await guest.keyboard.press('Space'); await host.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 }); await guest.waitForFunction(() => app.scene.phase === 'play', null, { timeout: 8000 }); };
const res = {};
// 1) cutscene choice sync at Shooters: Sarah's question is picked on Sarah's phone
await host.evaluate(([ci, si]) => app.startStep(ci, si), await find('cut', 'shooters')); await guest.waitForFunction(() => app.scene && app.scene.id === 'shooters');
await host.waitForTimeout(2600);
for (let i = 0; i < 30; i++) { const pc = await host.evaluate(() => app.scene.pendingChoice); if (pc) break; await host.keyboard.press('Space'); await host.waitForTimeout(120); }
const sarahSlot = await host.evaluate(() => app.chars.indexOf('sarah')); const picker = sarahSlot === 0 ? host : guest, other = sarahSlot === 0 ? guest : host;
await guest.waitForFunction(() => app.scene.pendingChoice, null, { timeout: 5000 });
await other.keyboard.press('Digit3'); await host.waitForTimeout(400);
const stillPending = await host.evaluate(() => app.scene.pendingChoice);
await picker.keyboard.press('Digit2'); await host.waitForTimeout(700);
res.choice = { wrongPhoneBlocked: stillPending, host: await host.evaluate(() => app.scene.panel.text), guest: await guest.evaluate(() => app.scene.panel.text), hostI: await host.evaluate(() => app.scene.i), guestI: await guest.evaluate(() => app.scene.i) };
await guest.screenshot({ path: 'screenshots/online-story-choice-guest.png' });
// 2) Brewhaha open mic (ch1 step 12): guest works the crowd first
await host.evaluate(([ci, si]) => app.startStep(ci, si), await find('mini', 'comedy')); await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'comedy');
await readyBoth(); await host.waitForTimeout(2500);
for (let i = 0; i < 30; i++) { await guest.keyboard.press('Space'); await guest.waitForTimeout(150); }
res.comedy = { hostHecklers: await host.evaluate(() => app.scene.hr.join('')), guestHecklers: await guest.evaluate(() => app.scene.hr.join('')), hostJokes: await host.evaluate(() => app.scene.jr.join('')), meterHost: await host.evaluate(() => app.scene.meter()), meterGuest: await guest.evaluate(() => app.scene.meter()) };
await guest.screenshot({ path: 'screenshots/online-brewhaha-guest.png' }); await host.screenshot({ path: 'screenshots/online-brewhaha-host.png' });
// 3) Violin busker (ch3 step 6)
const violinAt = await find('mini', 'violin'); await host.evaluate(([ci, si]) => app.startStep(ci, si), violinAt); await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'violin');
await readyBoth(); await host.waitForTimeout(1500);
for (let i = 0; i < 24; i++) { await guest.keyboard.press('Space'); await host.keyboard.press('Space'); await guest.waitForTimeout(200); }
res.violin = { fiddler: await host.evaluate(() => app.scene.fiddler()), hostHearts: await host.evaluate(() => app.scene.hh.join('')), hostNotes: await host.evaluate(() => app.scene.hits.join('').slice(0, 30)), energyHost: await host.evaluate(() => app.scene.energy()), energyGuest: await guest.evaluate(() => app.scene.energy()) };
await guest.screenshot({ path: 'screenshots/online-violin-guest.png' });
// 4) Old camera (now a postcard extra launched from GAMES): both hold still
await host.evaluate(() => app.goto({ s: 'xmini', id: 'photo', ci: 2 })); await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'photo');
await readyBoth(); await host.waitForTimeout(6300); await host.keyboard.down('Space'); await guest.keyboard.down('Space'); await host.waitForTimeout(2000);
res.photo1 = { expoHost: await host.evaluate(() => app.scene.expo), expoGuest: await guest.evaluate(() => app.scene.expo), held: await host.evaluate(() => app.scene.held) };
await guest.keyboard.up('Space'); await host.waitForTimeout(800); res.photo2 = { heldAfterGuestLetGo: await host.evaluate(() => app.scene.held), expo: await host.evaluate(() => app.scene.expo) };
await guest.keyboard.down('Space'); await host.waitForTimeout(4500); await host.keyboard.up('Space'); await guest.keyboard.up('Space'); await host.waitForTimeout(800);
res.photo3 = { phase: await host.evaluate(() => app.scene.phase), res: await host.evaluate(() => app.scene.res && app.scene.res.title), guestPhase: await guest.evaluate(() => app.scene.phase) };
await guest.screenshot({ path: 'screenshots/online-photo-guest.png' });
// 5) Fire (ch4 step 3): guest tends the stove first half
await host.evaluate(([ci, si]) => app.startStep(ci, si), await find('mini', 'fire')); await guest.waitForFunction(() => app.scene && app.scene.def && app.scene.def.id === 'fire');
await readyBoth(); await host.waitForTimeout(1000);
const before = await host.evaluate(() => ({ fire: app.scene.fire, blanket: app.scene.blanket, kind: app.scene.kind }));
for (let i = 0; i < 8; i++) { await guest.keyboard.press('Space'); await guest.waitForTimeout(150); }
const after = await host.evaluate(() => ({ fire: Math.round(app.scene.fire), blanket: Math.round(app.scene.blanket), kind: app.scene.kind }));
res.fire = { before, after, guestView: await guest.evaluate(() => ({ fire: app.scene.fire, blanket: app.scene.blanket })) };
await guest.screenshot({ path: 'screenshots/online-fire-guest.png' });
console.log(JSON.stringify(res, null, 1));
console.log('ERRORS:', errs.join('\n') || 'none'); await b.close();
