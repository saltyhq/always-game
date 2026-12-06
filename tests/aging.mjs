// GRAY HAIR QA (Jim t151u/t152u): every story step shows the gray level grayAt() says (sprites, HUD faces, portraits),
// the level never goes down as the story moves on, the time-skip beats step it up, flashback / cottage photos and credits
// use the moment's level, and writes the side-by-side sheet + per-chapter screenshots to docs/qa/aging/.
import { webkit } from 'playwright'; import fs from 'fs';
const url = process.argv[2] || 'http://127.0.0.1:8787/', OUT = 'docs/qa/aging/'; fs.mkdirSync(OUT, { recursive: true });
const shots = !process.argv.includes('--no-shots');
const b = await webkit.launch(); let fails = 0; const errs = [];
const ok = (n, c, d = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const ctx = await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const p = await ctx.newPage(); p.on('pageerror', e => !/audio device/i.test(e.message) && errs.push(e.message));
await p.goto(url); await p.waitForTimeout(600); await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
// 1) the schedule
const sched = await p.evaluate(async () => { const { CHAPTERS, grayAt } = await import('./js/campaign.js'); return CHAPTERS.map((C, ci) => C.steps.map((s, si) => [s[0], s[1], grayAt(ci, si)])); });
let prev = 0, mono = true; for (const ch of sched) for (const [, , L] of ch) { if (L < prev) mono = false; prev = L; }
ok('gray never goes down as the story moves on', mono);
ok('chapter 1 has no gray', sched[0].every(s => s[2] === 0));
ok('the cottage and ending are the grayest (10)', sched[9].filter(s => ['cottage', 'harvest', 'ending'].includes(s[1])).every(s => s[2] === 10));
const at = (id) => { for (const ch of sched) { const s = ch.find(x => x[1] === id); if (s) return s[2]; } };
const jump = (a, b2) => at(b2) - at(a);
ok('time skips step up the most', jump('ch3end', 'thefall') >= 1 && jump('goodbye', 'years_later') >= 1 && jump('reunion', 'road_start') >= 2 && jump('road_postcard', 'overgrown') >= 1 && jump('niagara_postcard', 'deli_arrive') >= 1 && jump('split1', 'split2') === 1,
  JSON.stringify({ fall: jump('ch3end', 'thefall'), ch8: jump('goodbye', 'years_later'), ch9: jump('reunion', 'road_start'), split: jump('split1', 'split2'), overgrown: jump('road_postcard', 'overgrown'), deli: jump('niagara_postcard', 'deli_arrive') }));
ok('elsewhere it only creeps (never more than +1 between neighbouring chapters outside a skip)', at('rooftop') - at('brewhaha_after') <= 1 && at('nola_arrive') - at('ch2end') <= 1 && at('vt_arrive') - at('nola_postcard') <= 1 && at('loading') - at('deli_night') <= 1);
// 2) every step shows its level (cut / level / boss / mini)
let bad = [];
for (let ci = 0; ci < sched.length; ci++) for (let si = 0; si < sched[ci].length; si++) {
  const [type, id, L] = sched[ci][si];
  const r = await p.evaluate(async ([ci, si]) => { app.startStep(ci, si); await new Promise(r => setTimeout(r, 60)); const { heroGray } = await import('./js/chars.js'); const L = app.gray, sc = app.scene;
    const capSwap = app.capAt(ci, si) && !(sc && sc.constructor.name === 'CutScene');
    const okJ = app.heroSprites.james === (capSwap ? heroGray('james', L, 'nocap') : heroGray('james', L)), okS = app.heroSprites.sarah === (capSwap ? heroGray('sarah', L, 'cap') : heroGray('sarah', L));
    const cutL = sc && sc.constructor.name === 'CutScene' ? sc.gray : L;
    return { L, okJ, okS, cutL, face: app.faces.james === app.faceAt('james', L) }; }, [ci, si]);
  if (r.L !== L || !r.okJ || !r.okS || r.cutL !== L || !r.face) bad.push(`${ci + 1}:${type}:${id} want ${L} got ${JSON.stringify(r)}`);
}
ok('every story step draws James and Sarah (sprites, HUD faces, cutscene actors) at its gray level', !bad.length, bad.slice(0, 6).join(' | '));
// 3) portraits carry the level (dialogue boxes) and differ from young once gray
const por = await p.evaluate(async () => { const { portrait, HEROES } = await import('./js/chars.js'); const d = (L) => portrait({ ...HEROES.james, gray: L }).toDataURL(); const s = (L) => portrait({ ...HEROES.sarah, gray: L }).toDataURL(); return { j: d(0) !== d(4) && d(4) !== d(10), s: s(0) !== s(4) && s(4) !== s(10), j1: d(0) !== d(1), s1: s(0) !== s(1) }; });
ok('dialogue portraits gray with the level (James and Sarah)', por.j && por.s && por.j1 && por.s1, JSON.stringify(por));
// 4) photos and credits
const photo = await p.evaluate(async () => { const { SCENES } = await import('./js/story.js'); const m = SCENES.road_montage.lines.find(l => l.snap === 'THE PARKING LOT'), e = SCENES.ending.lines.find(l => l.snap === 'THE COTTAGE'); return !!m && !!e; });
ok('flashback photo of the parking lot (drawn young) and the cottage photo (drawn now) are in the story', photo);
// 5) screenshots
if (shots) {
  const pick = (ci, type) => sched[ci].findIndex(s => s[0] === type);
  const snap = async (name) => { await p.waitForTimeout(250); await p.screenshot({ path: OUT + name }); };
  for (let ci = 0; ci < sched.length; ci++) {
    const lv = pick(ci, 'level'); if (lv >= 0) { await p.evaluate(([c, s]) => app.startStep(c, s), [ci, lv]); await p.waitForTimeout(900); await p.evaluate(() => { for (const pl of app.scene.players || []) { pl.face = 1; } }); await snap(`ch${String(ci + 1).padStart(2, '0')}-level.png`); }
    const ct = ci === 0 ? sched[0].findIndex(s => s[1] === 'afterpool') : pick(ci, 'cut'); /* ch1 opens with them still in the car */ await p.evaluate(([c, s]) => app.startStep(c, s), [ci, ct]); await p.waitForFunction(() => app.scene && app.scene.actors && app.scene.lines, null, { timeout: 8000 });
    await p.evaluate(() => { const sc = app.scene; if (!sc.lines) return; const k = sc.lines.findIndex(l => l.who === 'james' || l.who === 'sarah'); if (k < 0) return; for (let i = 0; i <= k; i++) { sc.i = i; sc.applyPanel(); } for (const a of Object.values(sc.actors)) if (a.tx != null) { a.x = a.tx; a.tx = null; } sc.chars = 999; sc.titleT = 0; });
    await p.waitForTimeout(500); await snap(`ch${String(ci + 1).padStart(2, '0')}-cut.png`);
    const clips = await p.evaluate(() => { const sc = app.scene, R = document.querySelector('canvas').getBoundingClientRect(), k = R.width / app.VW, ox = Math.round((app.VW - 22 * 16) / 2), gy = app.VH - 34;
      return ['james', 'sarah'].map(w => { const a = sc.actors[w], x0 = a.x + ox - 13; const c = { x: R.left + x0 * k, y: R.top + (gy - 27 - (a.dy || 0)) * k, width: 26 * k, height: 29 * k }; c.x = Math.max(0, Math.min(innerWidth - c.width, c.x)); c.y = Math.max(0, Math.min(innerHeight - c.height, c.y)); return c; }); });
    for (const [n, clip] of [['james', clips[0]], ['sarah', clips[1]]]) await p.screenshot({ path: OUT + `crop-ch${String(ci + 1).padStart(2, '0')}-${n}.png`, clip });
  }
  // beats: reunion, cottage, flashback photo, credits
  const cutAt = async (id, line, name) => { const st = sched.flatMap((ch, ci) => ch.map((s, si) => [ci, si, s[1]])).find(x => x[2] === id); await p.evaluate(([c, s]) => app.startStep(c, s), st.slice(0, 2));
    if (line !== undefined) await p.evaluate((line) => { const sc = app.scene; const k = sc.lines.findIndex(l => l.text && l.text.includes(line)); for (let i = 0; i <= k; i++) { sc.i = i; sc.applyPanel(); } for (const a of Object.values(sc.actors)) if (a.tx != null) { a.x = a.tx; a.tx = null; } sc.chars = 999; sc.titleT = 0; }, line);
    await p.waitForTimeout(500); await snap(name); };
  await cutAt('reunion', 'Is that a grey hair', 'beat-reunion.png');
  await cutAt('road_montage', 'remember the parking lot', 'beat-flashback-photo.png');
  await cutAt('ending', 'holding still', 'beat-cottage-photo.png');
  await cutAt('cottage', undefined, 'beat-cottage.png');
  await p.evaluate(() => app.goto({ s: 'credits' })); await p.waitForTimeout(1500); await snap('beat-credits.png');
  // the side-by-side sheet: each chapter (and in-chapter time-skip beat) at its level, 6x
  const sheet = await p.evaluate(async () => {
    const C = await import('./js/chars.js'); const { CHAPTERS, grayAt } = await import('./js/campaign.js'); const { drawText } = await import('./js/font.js');
    const cols = [['CH1', 0, 0], ['CH2', 1, 0], ['CH3', 2, 0], ['CH4', 3, 0], ['CH5', 4, 0], ['DELI*', 4, 'deli_arrive', 'Age 31'], ['CH6', 5, 0], ['CH7*', 6, 0], ['CH8*', 7, 0], ['REUNION*', 7, 'reunion', 'Age 49'], ['CH9', 8, 0], ['CH10*', 9, 0], ['COTTAGE*', 9, 'cottage', 'Age 57']]
      .map(([n, ci, id, age]) => { const si = id ? CHAPTERS[ci].steps.findIndex(s => s[1] === id) : 0; return [n, grayAt(ci, si), age || CHAPTERS[ci].age]; });
    const S = 6, cw = 27 * S, rh = 24 * S; const cv = document.createElement('canvas'); cv.width = cols.length * cw + 20; cv.height = 4 * rh + 28 * 2.8 * 2 + 90; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    g.fillStyle = '#2a1e3a'; g.fillRect(0, 0, cv.width, cv.height);
    const sm = document.createElement('canvas'); const sg = sm.getContext('2d');
    const label = (t, x, y, col) => { sm.width = 400; sm.height = 10; sg.clearRect(0, 0, 400, 10); drawText(sg, t, 200, 1, col, { align: 'center' }); g.drawImage(sm, x - 400, y, 800, 20); };
    cols.forEach(([n, L, age], i) => { const x = 10 + i * cw; g.fillStyle = i % 2 ? '#33264a' : '#2a1e3a'; g.fillRect(x, 0, cw, cv.height);
      label(n, x + cw / 2, 8, n.endsWith('*') ? '#ff9a7a' : '#ffd75e'); label((age || '').replace('Age ', '') + ' / L' + L, x + cw / 2, 32, '#c8b8d0');
      const fr = [C.heroGray('james', L).idle[0][0], C.heroGray('james', L, 'nocap').idle[0][0], C.heroGray('sarah', L).idle[0][1], C.heroGray('sarah', L).run[0][1]];
      fr.forEach((f, r) => g.drawImage(f, x + 4 * S, 60 + r * rh, f.width * S, f.height * S));
      const pj = C.portrait({ ...C.HEROES.james, gray: L }), ps = C.portrait({ ...C.HEROES.sarah, gray: L }); g.drawImage(pj, x + 3, 64 + 4 * rh, 28 * 2.8, 28 * 2.8); g.drawImage(ps, x + 3 + 28 * 2.8, 64 + 4 * rh, 28 * 2.8, 28 * 2.8); }); label('* = years-later time skip (gray steps up most)', cv.width / 2, cv.height - 26, '#ff9a7a');
    return cv.toDataURL('image/png'); });
  fs.writeFileSync(OUT + 'aging-sheet.png', Buffer.from(sheet.split(',')[1], 'base64'));
}
ok('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
await b.close(); console.log(fails ? `SOME FAIL (${fails})` : 'ALL PASS'); process.exit(fails ? 1 : 0);
