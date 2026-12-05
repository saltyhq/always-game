// Screenshots of the St. Charles streetcar, Pontchartrain Hotel scenes, Silver Whistle cafe and the B.E.C. mini. Usage: node tests/pont-shots.mjs [url] [prefix] [only]
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/', pre = process.argv[3] || 'pont', only = process.argv[4] || '';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error' && !/audio device/i.test(m.text())) errs.push(m.text()); });
await p.goto(url); await p.waitForTimeout(900);
await p.evaluate(() => { localStorage.removeItem('always_progress'); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
const find = (type, id) => p.evaluate(async ([type, id]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && s[1] === id); if (si >= 0) return [ci, si]; } return null; }, [type, id]);
const shot = (n) => p.screenshot({ path: `screenshots/${pre}-${n}.png` });
const cut = async (id, name, wait = 3600, clicks = 0) => { const st = await find('cut', id); await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(wait); for (let i = 0; i < clicks; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(500); await p.keyboard.press('Space'); await p.waitForTimeout(1400); } await shot(name); };
if (!only || only === 'cuts') {
  await cut('sc_board', '01-board'); await cut('pont_arrive', '02-hotel-exterior', 5200, 0); await cut('pont_lobby', '03-lobby'); await cut('pont_roof', '04-rooftop', 3600, 0);
  await cut('pont_roof', '05-rooftop-haze', 3000, 6); await cut('pont_room', '06-room', 3600, 0); await cut('pont_room', '07-room-sleep', 3000, 4); await cut('sandwich', '08-cafe'); await cut('sandwich_eat', '09-eat', 3000, 2);
}
if (!only || only === 'ride') {
  const st = await find('mini', 'streetcar'); await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(900); await shot('10-ride-how'); await p.keyboard.press('Space'); await p.waitForTimeout(4600);
  const go = async (D, n, wait = 700) => { await p.evaluate((D) => { const sc = app.scene; sc.D = D; sc.si = D < 2600 ? 0 : D < 5300 ? 1 : D < 9700 ? 2 : 2; sc.stopReq = false; sc.mode = 0; sc.p[0].out = sc.p[1].out = 0; sc.door = false; sc.flip = D > 5300 ? 1 : 0; }, D); await p.waitForTimeout(wait); await shot(n); };
  await go(300, '11-ride-start'); await go(930, '12-ride-hotel'); await go(1600, '13-ride-mansions');
  await p.evaluate(() => { const s = app.scene; s.act(1, { a: 'G', i: 1 }); s.act(0, { a: 'G', i: 0 }); }); await p.waitForTimeout(250); await p.evaluate(() => { app.scene.act(0, { a: 'M', d: 1 }); app.scene.act(0, { a: 'M', d: 1 }); }); await p.waitForTimeout(5200); await shot('14-ride-together');
  await p.evaluate(() => { app.scene.act(0, { a: 'T' }); app.scene.act(0, { a: 'W' }); }); await go(2430, '15-ride-cemetery-stand', 900); await p.evaluate(() => { app.scene.act(0, { a: 'P', id: 'cemetery' }); }); await p.waitForTimeout(500); await shot('16-ride-point');
  await go(2598, '17-ride-stop', 3500); await p.evaluate(() => { app.scene.act(0, { a: 'H' }); }); await p.waitForTimeout(900); await shot('18-ride-hop-off'); await go(4150, '19-ride-campus'); await go(5300, '20-ride-park', 2500);
  await go(8200, '21-ride-night'); await go(9500, '22-ride-arrive', 5200); await p.waitForTimeout(500); await shot('23-ride-arrive-bell');
}
if (!only || only === 'bec') {
  const st = await find('mini', 'sandwich'); await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(900); await shot('30-bec-how'); await p.keyboard.press('Space'); await p.waitForTimeout(4600);
  await p.evaluate(() => { app.scene.heat = 0.8; }); await p.waitForTimeout(300); await shot('31-bec-bacon');
  for (const [i, name] of [[1, '32-bec-egg'], [2, '33-bec-cheddar'], [3, '34-bec-aioli'], [4, '35-bec-toast']]) { await p.evaluate((i) => { const s = app.scene; s.step = i; s.heat = i === 4 ? 0.7 : 0; s.cook = i === 1 ? 0.5 : 0; s.melt = i === 2 ? 0.5 : 0; s.sw = i === 3 ? 3 : 0; s.pause = 0; }, i); await p.waitForTimeout(400); await shot(name); }
  await p.evaluate(() => { const s = app.scene; s.step = 5; s.assemble = 0; }); await p.waitForTimeout(2400); await shot('36-bec-assemble'); await p.waitForTimeout(2500); await shot('37-bec-delicious');
}
console.log('ERRORS:', errs.join('\n') || 'none'); await b.close();
