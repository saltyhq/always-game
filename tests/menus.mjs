// Menu polish check on both iPhone landscape viewports: title, settings, lobby, join, hub (story + games tabs),
// scrapbook album, pause + pause settings, results, credits; transitions, back always works, no errors.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const VPS = [['pm', 956, 440], ['xr', 896, 414]];
const b = await webkit.launch(); const allErr = []; const fails = [];
for (const [tag, w, h] of VPS) {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
  p.on('pageerror', e => allErr.push(tag + ' ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(0, 3).join(' | '))); p.on('console', m => { if (m.type() === 'error' && !/audio device/i.test(m.text())) allErr.push(tag + ' ' + m.text()); });
  await p.goto(url); await p.waitForTimeout(900);
  const shot = n => p.screenshot({ path: `screenshots/menu-${tag}-${n}.png` });
  const scene = () => p.evaluate(() => app.scene.constructor.name);
  // tap a button by id using its real on-screen rect (canvas logical -> CSS px)
  const tapBtn = async (id, sc = 'scene') => { const r = await p.evaluate(([id, sc]) => { const o = sc === 'pause' ? app.paused : app.scene; const bt = o.btn.list.find(b => b.id === id); if (!bt) return null; const c = document.querySelector('canvas').getBoundingClientRect(); const k = c.width / app.VW; return { x: c.left + (bt.x + bt.w / 2) * k, y: c.top + (bt.y + bt.h / 2) * k, dis: !!bt.disabled }; }, [id, sc]);
    if (!r) { fails.push(tag + ' missing button ' + id); return false; } await p.touchscreen.tap(r.x, r.y); await p.waitForTimeout(500); return true; };
  let ex = 0; const expect = async (name) => { ex++; const s = await scene(); if (s !== name) fails.push(`${tag} expected ${name} got ${s} (check #${ex})`); };
  await p.evaluate(() => { localStorage.removeItem('always_progress'); }); await p.reload(); await p.waitForTimeout(900);
  await shot('01-title-tap'); await p.touchscreen.tap(w / 2, h / 2); await p.waitForTimeout(160); await shot('02-title-transition-in'); await p.waitForTimeout(600); await shot('03-title-menu');
  // safe area + thumb targets: every title button >= 18 logical px tall and >= 36pt CSS tall
  const sz = await p.evaluate(() => { const k = document.querySelector('canvas').getBoundingClientRect().width / app.VW; return app.scene.btn.list.map(b => [b.id, Math.round(b.h * k), Math.round(b.w * k)]); }); console.log(tag, 'title buttons css px [id,h,w]', JSON.stringify(sz));
  if (sz.some(([, hh]) => hh < 36)) fails.push(tag + ' small title target');
  await tapBtn('settings'); await p.waitForTimeout(120); await shot('04-page-turn-mid'); await p.waitForTimeout(500); await expect('SettingsScene'); await shot('05-settings');
  await tapBtn('set_txt'); await tapBtn('set_mot'); await shot('06-settings-toggled'); const st = await p.evaluate(() => JSON.parse(localStorage.getItem('always_settings'))); console.log(tag, 'saved settings', JSON.stringify(st)); if (st.motion !== false || st.textSpeed !== 1) fails.push(tag + ' settings not saved');
  await tapBtn('set_mot'); await tapBtn('back'); await expect('TitleScene');
  await tapBtn('join'); await expect('JoinScene'); for (const L of ['L_A', 'L_B']) await tapBtn(L); await shot('07-join'); await tapBtn('back'); await expect('TitleScene');
  await tapBtn('solo'); await expect('MapScene'); await p.waitForTimeout(400); await shot('08-hub-story');
  // give some progress so hub, games tab and album have content
  await p.evaluate(() => { const P = app.progress; for (let si = 0; si < 12; si++) P.done['0-' + si] = true; P.done['1-0'] = P.done['1-1'] = true; P.artifacts.push('k1', 'a01', 'a02', 'k15', 'a03'); P.dogs = true; P.dogPick = 3; P.cur = { ci: 1, si: 2 }; app.save(); app.goto({ s: 'map' }); }); await p.waitForTimeout(700); await shot('09-hub-progress');
  await tapBtn('extras'); await shot('10-hub-games'); const rp = await p.evaluate(() => app.scene.btn.list.filter(b => b.id.startsWith('rp_')).map(b => b.id)); console.log(tag, 'replayable', rp.join(','));
  if (rp.length) { await tapBtn(rp[0]); await p.waitForTimeout(800); const d = await p.evaluate(() => app.desc); console.log(tag, 'replay desc', JSON.stringify(d)); if (!d.replay) fails.push(tag + ' replay flag');
    await p.evaluate(() => app.miniDone(app.scene.def ? app.scene.def.id : 'billiards', {})); await p.waitForTimeout(700); await expect('MapScene'); const tab = await p.evaluate(() => app.scene.tab); if (tab !== 'extras') fails.push(tag + ' replay did not return to games tab'); }
  await tapBtn('back'); const tab2 = await p.evaluate(() => app.scene.tab); if (tab2 !== 'steps') fails.push(tag + ' back from games tab');
  await tapBtn('journal'); await expect('JournalScene'); await p.waitForTimeout(400); await shot('11-album');
  await p.evaluate(() => { app.scene.page = 0; }); await p.waitForTimeout(100); await tapBtn('a_k1'); await shot('12-album-lore'); await tapBtn('next'); await p.waitForTimeout(120); await shot('13-album-page-flip'); await p.waitForTimeout(400);
  await tapBtn('back'); if (await scene() !== 'MapScene') await tapBtn('back'); await expect('MapScene'); // lore card open = one extra back
  // pause + pause settings inside a level
  await p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); const si = CHAPTERS[0].steps.findIndex(s => s[0] === 'level'); app.startStep(0, si); }); await p.waitForTimeout(1500); console.log(tag, 'level scene', await scene());
  await p.keyboard.press('Escape'); await p.waitForTimeout(400); const paused = await p.evaluate(() => !!app.paused); if (!paused) fails.push(tag + ' pause did not open'); await shot('14-pause');
  if (paused) { await tapBtn('settings', 'pause'); await shot('15-pause-settings'); await tapBtn('back', 'pause'); await tapBtn('resume', 'pause'); const still = await p.evaluate(() => !!app.paused); if (still) fails.push(tag + ' resume failed'); }
  // results + credits
  await p.evaluate(() => app.goto({ s: 'results', sum: { gotGems: 14, gemsTotal: 20, time: 287, revives: 2, artifact: 'a01' }, title: '1-1 The Walk Back', ci: 0, si: 2 })); await p.waitForTimeout(1800); await shot('16-results');
  await tapBtn('map'); await expect('MapScene');
  await p.evaluate(() => app.goto({ s: 'credits' })); await p.waitForTimeout(2500); await shot('17-credits'); await tapBtn('map'); await expect('MapScene');
  await tapBtn('back'); await expect('TitleScene'); await p.waitForTimeout(400); await shot('18-back-to-title');
  // frame pacing on the hub (60fps target)
  await p.evaluate(() => app.goto({ s: 'map' }));
  const fps = await p.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(Math.round(n / ((performance.now() - t0) / 1000))); }; requestAnimationFrame(f); })); console.log(tag, 'hub fps', fps);
  await p.close();
}
await b.close();
console.log('FAILS:', fails.length ? fails.join(' | ') : 'none'); console.log('ERRORS:', allErr.length ? allErr.slice(0, 8).join(' | ') : 'none');
