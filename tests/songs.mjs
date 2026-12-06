// Real songs (Jim's own files, behind the gate): June Christy at the cottage record player (rides on into the credits),
// Lake Street Dive karaoke on the Ch9 van radio (sing-along taps, NEXT >>; Jim t174u: it always plays out to its end, see tests/hypo-ring.mjs).
// Also: missing file -> soft fallback theme; the song skips the dialogue duck; online both phones play + see each other sing.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0; const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); return p; };
const expose = (pg) => pg.evaluate(async () => { window.AU = (await import('./js/audio.js')).Audio; });
const startCut = (pg, id) => pg.evaluate(async (id) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === 'cut' && s[1] === id); if (si >= 0) { app.cur = { ci, si }; app.startStep(ci, si); return [ci, si]; } } return null; }, id);
const toLine = (pg, pred) => pg.evaluate((src) => { const f = new Function('l', 'return ' + src); const sc = app.scene; let n = 0; while (sc.panel && !f(sc.panel) && n++ < 120) { sc.chars = 1e9; app.cutAdvance(); } return sc.i; }, pred);
const p = await mk('solo', { width: 956, height: 440 }); await p.goto(url); await p.waitForTimeout(600); await expose(p);
await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); AU.unlock(); });
// files are served (locally, gate off)
const heads = await p.evaluate(async () => Promise.all(['simple-life.mp3', 'hypotheticals.mp3', 'over-my-head.mp3', 'purple-pills.mp3'].map(async f => (await fetch('audio/songs/' + f)).status)));
ok('all four soundtrack files are served', heads.length === 4 && heads.every(s => s === 200), heads.join(','));
const om = await p.evaluate(async () => { const { REAL_SONGS } = await import('./js/audio.js'); return REAL_SONGS.overmy; });
ok('Over My Head is registered (ch7 escape; tests/escape.mjs covers the run)', om && om.file === 'over-my-head' && om.fallback === 'fall', JSON.stringify(om));
// fallback when a file is missing
const fb = await p.evaluate(async () => { const { REAL_SONGS } = await import('./js/audio.js'); REAL_SONGS.missing = { file: 'nope-not-here', title: 'x', artist: 'y', fallback: 'ending' }; const r = await AU.playSong('missing'); delete REAL_SONGS.missing; return { r, cur: AU.cur, st: AU.songState }; });
ok('missing file falls back to the soft theme', fb.r === false && fb.cur === 'ending' && fb.st === 'fallback', JSON.stringify(fb));
// cottage: record player line plays June Christy in full, rides on through the ending + credits
await startCut(p, 'ending'); await p.waitForTimeout(400);
await toLine(p, "!!l.song");
await p.waitForFunction(() => AU.songState === 'playing', null, { timeout: 15000 }).catch(() => {});
const sj = await p.evaluate(() => ({ key: AU.songKey, st: AU.songState, dur: Math.round(AU.songDur), cur: AU.cur, duckOn: AU.duckG.gain.value < 0.5, bus: AU.songBus.gain.value }));
ok('record player: June Christy plays (full 2:16 file)', sj.key === 'simple' && sj.st === 'playing' && sj.dur >= 135, JSON.stringify(sj));
ok('song skips the dialogue duck (own bus at music volume)', sj.bus > 0.5, JSON.stringify(sj));
await p.waitForTimeout(900); await p.screenshot({ path: 'screenshots/song-record.png' });
const ride = await p.evaluate(async () => { const sc = app.scene; let n = 0; while (!sc.finished && n++ < 200) { sc.chars = 1e9; sc.advance(); } app.goto({ s: 'credits' }); await new Promise(r => setTimeout(r, 500)); return { key: AU.songKey, st: AU.songState, after: AU.afterSong }; });
ok('it keeps playing into the credits (credits music waits)', ride.key === 'simple' && ride.st === 'playing' && !!ride.after, JSON.stringify(ride));
ok('no Lupe at the cottage dinner (just the two of them)', await p.evaluate(async () => { const { SCENES } = await import('./js/story.js'); const e = SCENES.ending, c = SCENES.cottage; return !e.npc && !c.npc && !e.lines.some(l => l.who === 'lupe' || /lupe/i.test(l.text)) && !/lupe/i.test(c.lines.map(l => l.text).join(' ')); }));
const post = await p.evaluate(async () => { const { SCENES } = await import('./js/story.js'); const l = SCENES.ending.lines, i = l.findIndex(x => x.song); const sl = l.slice(i); return { n: sl.length, est: sl.reduce((a, x) => a + x.text.length / 48 + 1.6, 0) }; });
ok('post-needle dinner is short enough that the song reaches the credits', post.est < 70, JSON.stringify(post));
// song outlasting a slow table: held -> soft loop under the credits; leaving the credits fades it
const loop = await p.evaluate(async () => { AU.songSrc.stop(); await new Promise(r => setTimeout(r, 400)); const a = { st: AU.songState, key: AU.songKey, g: AU.songGain && AU.songGain.gain.value }; app.goto({ s: 'map' }); await new Promise(r => setTimeout(r, 300)); return { ...a, after: AU.songState, hold: AU.songHold }; });
ok('if the song runs out first it loops softly instead of stopping', loop.st === 'looping' && loop.key === 'simple', JSON.stringify(loop));
ok('leaving the credits fades the loop and releases the hold', loop.after === 'ended' && !loop.hold, JSON.stringify(loop));
await p.evaluate(() => AU.stopSong(true, 0.1));
// Ch9 van radio karaoke
await startCut(p, 'road_montage'); await p.waitForTimeout(400);
await toLine(p, "!!l.song");
await p.waitForFunction(() => AU.songState === 'playing' && AU.songKey === 'hypo', null, { timeout: 20000 }).catch(() => {});
ok('"Oh, it\'s our song": Hypotheticals karaoke plays', await p.evaluate(() => AU.songKey === 'hypo' && Math.round(AU.songDur) >= 245));
await toLine(p, "!!l.karaoke");
const box = await p.evaluate(() => { const c = document.querySelector('canvas').getBoundingClientRect(); return { x: c.x, y: c.y, w: c.width, h: c.height }; });
const i0 = await p.evaluate(() => app.scene.i);
for (let k = 0; k < 4; k++) { await p.touchscreen.tap(box.x + box.w * (0.3 + k * 0.1), box.y + box.h * 0.6); await p.waitForTimeout(120); }
const kk = await p.evaluate(() => ({ i: app.scene.i, sang: app.scene.sang || 0, bob: [app.scene.actors.james.dy, app.scene.actors.sarah.dy], notes: app.scene.fx.parts ? app.scene.fx.parts.length : -1 }));
ok('taps on the karaoke line sing (note bursts) instead of advancing', kk.i === i0 && kk.sang >= 4, JSON.stringify(kk));
await p.waitForTimeout(400); await p.screenshot({ path: 'screenshots/song-karaoke.png' });
const lyric = await p.evaluate(async () => { const { SCENES } = await import('./js/story.js'); return SCENES.road_montage.lines.map(l => l.text).join(' '); });
ok('no song lyrics on screen', !/hypothetical/i.test(lyric.replace(/Hypotheticals/g, '')), '');
// staying = full song; moving on = it still rings out (let-ring)
const stay = await p.evaluate(() => { const A = AU; A.songT0 -= 100; app.scene.update(1 / 60); const st1 = A.songKey; return st1; });
ok('staying on the sing-along line keeps the song going past 75 s', stay === 'hypo');
await p.evaluate(() => { AU.songT0 += 100; app.scene.chars = 1e9; });
await p.touchscreen.tap(box.x + box.w - 30, box.y + box.h - 25); await p.waitForTimeout(150);
const mv = await p.evaluate(() => { const sc = app.scene, A = AU; const i = sc.i; sc.update(1 / 60); const still = A.songKey; A.songT0 -= 80; sc.update(1 / 60); return { i, still, after: A.songKey }; });
ok('NEXT >> moves on; the song keeps ringing out (no fade at 75 s)', mv.i === i0 + 1 && mv.still === 'hypo' && mv.after === 'hypo', JSON.stringify(mv));
// leaving the road scene: Hypotheticals rings out (tests/hypo-ring.mjs); the test ends it here like a quit to the title
await toLine(p, "!!l.song"); await p.evaluate(() => { AU.ringEnd(true, 0.05); AU.stopSong(true, 0.05); }); // (Hypotheticals lets ring: only ringEnd, i.e. the title, stops it)
// online: both phones play the song when the shared line lands, and see each other sing
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 852, height: 393 });
await host.goto(url); await host.waitForTimeout(500); await expose(host); await host.evaluate(() => { localStorage.clear(); AU.unlock(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await guest.waitForTimeout(500); await expose(guest); await guest.evaluate(() => AU.unlock()); await host.waitForFunction(() => app.Net.peer);
await startCut(host, 'road_montage'); await guest.waitForFunction(() => app.scene && app.scene.S && app.scene.lines && app.scene.lines.some(l => l.karaoke), null, { timeout: 10000 });
await toLine(host, "!!l.karaoke");
await guest.waitForFunction(() => AU.songKey === 'hypo' && AU.songState === 'playing', null, { timeout: 20000 }).catch(() => {});
ok('online: guest plays the song too', await guest.evaluate(() => AU.songKey === 'hypo' && AU.songState === 'playing'));
ok('online: host plays the song', await host.evaluate(() => AU.songKey === 'hypo'));
await guest.waitForFunction(() => app.scene.panel && app.scene.panel.karaoke, null, { timeout: 8000 }).catch(() => {});
const gb = await guest.evaluate(() => { const c = document.querySelector('canvas').getBoundingClientRect(); return { x: c.x, y: c.y, w: c.width, h: c.height }; });
const hs0 = await host.evaluate(() => app.scene.sang || 0);
await guest.touchscreen.tap(gb.x + gb.w * 0.4, gb.y + gb.h * 0.6); await host.waitForTimeout(400);
ok('online: the guest sings and the host sees it', await host.evaluate(() => app.scene.sang || 0) > hs0 && await host.evaluate(() => app.scene.panel && !!app.scene.panel.karaoke));
// Ch2 Purple Pills: level music for 2-1 and 2-2, loops, resumes between the levels, Paranoia keeps boss music, fallback ch2
await p.evaluate(() => { AU.ringEnd(true, 0.05); AU.stopSong(true, 0.05); });
const startStep = (pg, id) => pg.evaluate(async (id) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[1] === id); if (si >= 0) { app.startStep(ci, si); return true; } } return false; }, id);
await startStep(p, '2-1'); await p.waitForFunction(() => AU.songState === 'playing' && AU.songKey === 'purple', null, { timeout: 20000 }).catch(() => {});
const pp = await p.evaluate(() => ({ key: AU.songKey, st: AU.songState, loop: !!(AU.songSrc && AU.songSrc.loop), ls: AU.songSrc && +AU.songSrc.loopStart.toFixed(2), le: AU.songSrc && +AU.songSrc.loopEnd.toFixed(1), dur: Math.round(AU.songDur) }));
ok('2-1 plays Purple Pills as looping level music (5:07 file)', pp.key === 'purple' && pp.st === 'playing' && pp.loop && pp.ls === 1.75 && pp.le === 303.3 && pp.dur >= 300, JSON.stringify(pp));
await p.evaluate(() => { const s = app.scene, sa = s.players[1]; sa.vx = 0; s.ctrl = 0; }); await p.waitForTimeout(3500);
const bob = await p.evaluate(() => ({ rapT: app.scene.players[1].rapT || 0, notes: app.scene.fx.p.filter(q => q.kind === 4).length }));
ok('Sarah bobs along when idle in ch2 (music notes, no lyrics)', bob.rapT > 1.2, JSON.stringify(bob));
await p.evaluate(() => { AU.songT0 -= 40; }); // pretend 40 s in
await p.evaluate(() => app.goto({ s: 'results', d: {} })).catch(() => {}); await p.evaluate(() => AU.play('mini')); await p.waitForTimeout(600);
const saved = await p.evaluate(() => AU.songResume.purple || 0);
ok('leaving 2-1 remembers the spot', saved > 30, String(saved));
await startStep(p, '2-2'); await p.waitForFunction(() => AU.songState === 'playing' && AU.songKey === 'purple', null, { timeout: 20000 }).catch(() => {});
const res2 = await p.evaluate(() => ({ key: AU.songKey, pos: AU.ctx.currentTime - AU.songT0 }));
ok('2-2 picks Purple Pills up where 2-1 left off', res2.key === 'purple' && res2.pos > 30, JSON.stringify(res2));
await startStep(p, 'paranoia'); await p.waitForTimeout(3200);
ok('Paranoia keeps its own boss music', await p.evaluate(() => AU.songKey !== 'purple' && AU.cur && !String(AU.cur).startsWith('song:')), await p.evaluate(() => String(AU.cur)));
const fb2 = await p.evaluate(async () => { const { REAL_SONGS } = await import('./js/audio.js'); const f = REAL_SONGS.purple.file; REAL_SONGS.purple.file = 'nope-missing'; AU.stopSong(true, 0.05); const r = await AU.playSong('purple'); REAL_SONGS.purple.file = f; return { r, cur: AU.cur }; });
ok('missing Purple Pills falls back to the ch2 theme', fb2.r === false && fb2.cur === 'ch2', JSON.stringify(fb2));
ok('rooftop: "You know ALL the words?" / "Every single one."', await p.evaluate(async () => { const { SCENES } = await import('./js/story.js'); const l = SCENES.rooftop.lines; const i = l.findIndex(x => x.text === 'You know ALL the words?'); return i >= 0 && l[i + 1].text === 'Every single one.'; }));
ok('no page errors', !errs.length, errs.join(' | '));
console.log(fails ? 'SOME FAIL' : 'ALL PASS'); await b.close();
