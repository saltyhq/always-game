// Story screenshots: Act I, Brewhaha, New Orleans, Vermont, Brooklyn Deli, Life on the Road, Ending (iPhone 16 Pro Max landscape).
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const only = process.argv[3] || '';
const b = await webkit.launch();
const p = await (await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(0, 2).join(' | '))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(url); await p.waitForTimeout(1000);
const want = (k) => !only || only.split(',').includes(k);
const shot = (name) => p.screenshot({ path: `screenshots/${name}.png` });
async function cut(ci, si, n, name, wait = 2200) {
  const info = await p.evaluate(([ci, si, n]) => { app.mode = 'solo'; app.chars = ['james', 'sarah']; app.startStep(ci, si); const sc = app.scene; sc.titleT = 0;
    while (sc.i < n && !sc.finished) { if (sc.pendingChoice) sc.choose(0); sc.chars = 1e9; sc.advance(); }
    return { id: sc.id, i: sc.i, total: sc.lines.length, text: sc.panel && sc.panel.text }; }, [ci, si, n]);
  await p.waitForTimeout(wait); await shot(name); console.log(name, JSON.stringify(info));
}
async function level(ci, si, name, dx = 0, wait = 1800) {
  const info = await p.evaluate(([ci, si, dx]) => { app.mode = 'solo'; app.chars = ['james', 'sarah']; app.startStep(ci, si); const s = app.scene; if (dx === 'npc') { const n = s.L.npcs[0]; if (n) for (const pl of s.players) { pl.x = n.x - 30 + pl.slot * 14; pl.y = n.y - 20; } } else for (const pl of s.players) pl.x += dx; s.snapCam && s.snapCam(); return { title: s.title, W: s.L && s.L.W }; }, [ci, si, dx]);
  await p.waitForTimeout(wait); await shot(name); console.log(name, JSON.stringify(info));
}
async function mini(ci, si, name, playMs, taps = 0) {
  await p.evaluate(([ci, si]) => { app.mode = 'solo'; app.chars = ['james', 'sarah']; app.startStep(ci, si); }, [ci, si]); await p.waitForTimeout(1200); await shot(name + '-howto');
  await p.keyboard.press('Space'); await p.waitForTimeout(3600);
  for (let i = 0; i < taps; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(220); }
  await p.waitForTimeout(playMs); await shot(name + '-play');
  const st = await p.evaluate(() => ({ id: app.scene.def && app.scene.def.id, ph: app.scene.phase })); console.log(name, JSON.stringify(st));
}
if (want('act1')) {
  await p.evaluate(() => app.goto({ s: 'title' })); await p.waitForTimeout(1200); await shot('story-00-title');
  await cut(0, 0, 2, 'story-01a-sarah-waits-in-car', 2600);
  await cut(0, 0, 4, 'story-01b-james-walks-up', 2600);
  await cut(0, 0, 9, 'story-01-parking-lot-meet', 6000);
  await cut(0, 1, 5, 'story-02-shooters-choice', 1200);
  await cut(0, 1, 12, 'story-03-shooters-drinks');
  await p.evaluate(() => app.startStep(0, 2)); await p.waitForTimeout(900); await shot('story-04-shooters-billiards');
  await level(0, 4, 'story-05-buzzed-walk-police-station', 'npc');
  await cut(0, 5, 1, 'story-06-stars-trunk', 2500);
  await cut(0, 5, 10, 'story-07-stars-shooting-star', 2600);
  await cut(0, 5, 13, 'story-08-first-kiss', 3500);
  await cut(0, 6, 6, 'story-09-front-step-bowl', 4000);
  await cut(0, 6, 8, 'story-10-front-step-haze', 3000);
  await level(0, 7, 'story-11-hazy-downtown', 300);
}
if (want('brew')) {
  await cut(0, 11, 4, 'story-12-brewhaha-arrival', 2500);
  await mini(0, 12, 'story-13-brewhaha-openmic', 2600, 0);
  await cut(0, 13, 1, 'story-14-brewhaha-act-name', 1500);
}
if (want('nola')) {
  await cut(2, 0, 3, 'story-20-nola-french-market', 2500);
  await level(2, 1, 'story-21-nola-market-level', 'npc');
  await cut(2, 2, 3, 'story-22-nola-trombone', 2500);
  await cut(2, 3, 2, 'story-23-nola-saints-game');
  await level(2, 4, 'story-24-nola-stadium-escape', 500);
  await cut(2, 5, 3, 'story-25-nola-violinist', 2500);
  await mini(2, 6, 'story-26-nola-violin', 5000, 0);
  await cut(2, 7, 2, 'story-27-nola-river-camera');
  await mini(2, 8, 'story-28-nola-photo', 1500, 0);
  await p.evaluate(() => { const s = app.scene; s.pose = [0, 0]; }); await p.waitForTimeout(4600); await p.keyboard.down('Space'); await p.waitForFunction(() => app.scene.shot, null, { timeout: 15000 }).catch(() => {}); await p.keyboard.up('Space'); await p.waitForTimeout(900); await shot('story-28-nola-photo-tintype');
  await cut(2, 9, 2, 'story-29-nola-dark-circus-busker', 3000);
  await level(2, 10, 'story-30-nola-trolley-level', 400);
  await cut(2, 11, 4, 'story-31-nola-sandwich');
  await cut(2, 12, 2, 'story-32-nola-postcard');
}
if (want('vt')) {
  await cut(3, 0, 3, 'story-40-vt-arrive', 2500);
  await level(3, 1, 'story-41-vt-woods-level', 'npc');
  await cut(3, 2, 4, 'story-42-vt-cabin-shiver', 2500);
  await mini(3, 3, 'story-43-vt-fire', 5000, 6);
  await cut(3, 4, 3, 'story-44-vt-starry-night', 3000);
  await level(3, 5, 'story-45-vt-frosty-trail', 300);
  await cut(3, 6, 1, 'story-46-vt-postcard', 2500);
}
if (want('deli')) {
  await cut(4, 0, 8, 'story-50-deli-arrival-onions', 2600);
  await cut(4, 0, 10, 'story-51-deli-walt', 2000);
  await level(4, 1, 'story-52-deli-stairwell-level', 'npc');
  await p.evaluate(() => { app.mode = 'solo'; app.chars = ['james', 'sarah']; app.startStep(4, 2); }); await p.waitForTimeout(1200); await shot('story-53-deli-moving-day-howto');
  await p.keyboard.press('Space'); await p.waitForTimeout(3700); await p.keyboard.down('Space'); await p.waitForTimeout(5000); await shot('story-53-deli-moving-day-play');
  await p.waitForFunction(() => app.scene.seg && app.scene.seg().pivot, null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(600); await shot('story-53-deli-moving-day-pivot'); await p.keyboard.up('Space');
  console.log('couch', JSON.stringify(await p.evaluate(() => ({ p: app.scene.p, bumps: app.scene.bumps, ph: app.scene.phase }))));
  await cut(4, 3, 2, 'story-54-deli-first-home-choice', 2200);
  await cut(4, 3, 9, 'story-55-deli-first-home', 2600);
  await cut(4, 3, 11, 'story-55b-deli-luna-window', 2600);
  await cut(4, 4, 4, 'story-55c-office-david', 2400);
  await cut(4, 6, 3, 'story-55d-i-quit-david', 2400);
  await cut(4, 7, 4, 'story-55e-dogsit-fredrick-levi', 2400);
  await level(4, 9, 'story-56-deli-fire-escape-level', 'npc', 2600);
  await cut(4, 10, 8, 'story-57-deli-night-sirens', 2400);
  await cut(4, 10, 14, 'story-58-deli-night-watch-begins', 2000);
  await cut(5, 1, 1, 'story-59-night-watch-robbery', 2000);
}
if (want('road')) {
  await cut(8, 0, 5, 'story-60-road-van', 2400);
  await level(8, 1, 'story-61-road-desert-highway', 'npc');
  await cut(8, 2, 1, 'story-62-road-diner', 2200);
  await mini(8, 3, 'story-63-road-trip', 4000, 0);
  await cut(8, 4, 1, 'story-64-road-montage-canyon', 2000);
  await cut(8, 4, 2, 'story-65-road-montage-twine', 2000);
  await cut(8, 4, 3, 'story-66-road-montage-springs', 2000);
  await level(8, 5, 'story-67-road-coastal-highway', 300);
  await cut(8, 6, 1, 'story-68-road-postcard', 2500);
}
if (want('end')) {
  await cut(9, 8, 4, 'story-70-ending-cottage', 3000);
  await cut(9, 8, 6, 'story-71-ending-full-of-joy', 2500);
  await cut(9, 8, 7, 'story-72-ending-tomatoes-mashed-potatoes', 2500);
  await cut(9, 8, 20, 'story-73-ending-friends-always', 2500);
  await p.evaluate(() => { app.goto({ s: 'credits' }); app.scene.t = 13.5; }); await p.waitForTimeout(400); await shot('story-74-credits-poem');
  await p.evaluate(() => { app.goto({ s: 'map' }); }); await p.waitForTimeout(800); await shot('story-75-hub-map-10-chapters');
}
console.log('ERRORS:', errs.join('\n') || 'none'); await b.close();
