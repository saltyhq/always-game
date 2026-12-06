// Jim t174u: once "Hypotheticals" starts it plays out to its natural end. Skips (cutscene skip, hold-to-skip, next step)
// never cut it; later music requests queue (latest wins) and nothing else starts, so it's always the ONLY music. At its
// end the current step's track fades in. Title stops it; a later cutscene's dialogue ducks it; pause carries on.
// Two phones hand off at the same moment, to the same track.
import { webkit } from 'playwright';
const url = 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const errs = []; let fails = 0; const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); if (!c) fails++; };
const INIT = () => { window.__mus = new Set(); const P = AudioBufferSourceNode.prototype, st = P.start, sp = P.stop;
  P.start = function (...a) { if (this.buffer && this.buffer.duration > 20) { window.__mus.add(this); this.addEventListener('ended', () => window.__mus.delete(this)); } return st.apply(this, a); };
  P.stop = function (...a) { const r = sp.apply(this, a); const w = (a[0] || 0); if (!w || !this.context || w <= this.context.currentTime + 0.01) window.__mus.delete(this); else setTimeout(() => window.__mus.delete(this), (w - this.context.currentTime) * 1000 + 30); return r; }; };
const mk = async (n, vp) => { const c = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true }); await c.addInitScript(INIT); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); return p; };
const live = (p) => p.evaluate(() => [...window.__mus].map(s => (s.buffer && s.buffer._slug) || Math.round(s.buffer.duration) + 's').filter(n => !/^amb_/.test(n)));
const settle = async (p, ms = 1800) => { await p.waitForTimeout(ms); const s = []; for (let i = 0; i < 3; i++) { s.push(await live(p)); await p.waitForTimeout(250); } return s; };
const onlyHypo = (s) => s.every(x => x.length === 1 && x[0] === 'hypotheticals');
const boot = (p) => p.evaluate(async () => { window.AU = (await import('./js/audio.js')).Audio; const { CHAPTERS, LEVELS } = await import('./js/campaign.js'); window.CHS = CHAPTERS; window.LVS = LEVELS; AU.unlock(); });
const where = (p) => p.evaluate(() => { const ci = CHS.findIndex(C => C.steps.some(s => s[1] === 'road_montage')); return { ci, si: CHS[ci].steps.findIndex(s => s[1] === 'road_montage') }; });
// advance the montage until the radio line starts Hypotheticals
const toSong = (p) => p.evaluate(async () => { for (let i = 0; i < 40 && AU.songKey !== 'hypo'; i++) { app.scene.advance(); app.scene.advance(); await new Promise(r => setTimeout(r, 60)); } await new Promise(r => { const t0 = performance.now(); const f = () => (AU.songState === 'playing' && AU.songKey === 'hypo') || performance.now() - t0 > 15000 ? r() : setTimeout(f, 100); f(); }); return { k: AU.songKey, st: AU.songState }; });
const stepCue = (p) => p.evaluate(() => { const [t, id] = CHS[app.cur.ci].steps[app.cur.si]; return { t, id, cue: t === 'level' ? (LVS[id].music || CHS[app.cur.ci].music) : null }; });

const p = await mk('solo', { width: 956, height: 440 }); await p.goto(url); await p.waitForTimeout(700); await boot(p);
await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
const W = await where(p); await p.evaluate(({ ci, si }) => { app.cur = { ci, si }; app.startStep(ci, si); }, W);
const s0 = await toSong(p); ok('the montage radio starts Hypotheticals', s0.k === 'hypo' && s0.st === 'playing', JSON.stringify(s0));
ok('it is the only music', onlyHypo(await settle(p, 800)), JSON.stringify(await live(p)));
const e0 = await p.evaluate(() => AU.songElapsed());
// skip #1: cutscene skip -> the next step (a level)
await p.evaluate(() => app.cutSkip()); const st1 = await stepCue(p); const a1 = await settle(p);
const q1 = await p.evaluate(() => ({ k: AU.songKey, el: AU.songElapsed(), q: AU.ringQ && (AU.ringQ.name || AU.ringQ.kind), bed: !!AU.musSrc, duck: +AU.songDuckG.gain.value.toFixed(2) }));
ok('skip 1 (cutscene skip): Hypotheticals keeps playing, still the only music', onlyHypo(a1) && q1.k === 'hypo' && q1.el > e0 && !q1.bed, JSON.stringify({ st1, a1, q1 }));
ok('skip 1: the new step\'s track is queued, not started; no duck under gameplay', !!q1.q && q1.duck > 0.95, JSON.stringify(q1));
// skip #2: hold-to-skip path (SkipHold's audio cleanup) + next step
await p.evaluate(async () => { const { SkipHold } = await import('./js/skiphold.js'); SkipHold.cleanAudio(); app.nextStep(); });
const st2 = await stepCue(p); const a2 = await settle(p);
const q2 = await p.evaluate(() => ({ k: AU.songKey, q: AU.ringQ && (AU.ringQ.name || AU.ringQ.kind), cur: AU.cur }));
ok('skip 2 (hold-to-skip cleanup + next step): still Hypotheticals, still alone', onlyHypo(a2) && q2.k === 'hypo', JSON.stringify({ st2, a2, q2 }));
ok('only the LATEST request is kept', q2.q === st2.cue, JSON.stringify({ q2, st2 }));
const lq = await p.evaluate(async (cue) => { AU.play('mini'); AU.play('boss'); const q = AU.ringQ && AU.ringQ.name; await new Promise(r => setTimeout(r, 700)); const r = { q, k: AU.songKey, bed: !!AU.musSrc }; AU.play(cue); return r; }, st2.cue);
ok('rapid requests while ringing: nothing starts, the latest one (boss) is the one queued', lq.q === 'boss' && lq.k === 'hypo' && !lq.bed && onlyHypo(await settle(p, 300)), JSON.stringify(lq));
// pause / resume: it carries on
const pe = await p.evaluate(async () => { const { PauseOverlay } = await import('./js/ui.js'); const e1 = AU.songElapsed(); app.paused = new PauseOverlay(app); await new Promise(r => setTimeout(r, 900)); const k = AU.songKey; app.paused = null; await new Promise(r => setTimeout(r, 300)); return { k, adv: +(AU.songElapsed() - e1).toFixed(2), k2: AU.songKey }; });
ok('pause / resume: the song carries on', pe.k === 'hypo' && pe.k2 === 'hypo' && pe.adv > 1, JSON.stringify(pe));
// natural end: jump near the end, the current step's track then fades in (and nothing overlaps)
const dur = await p.evaluate(() => { AU.seekSong((AU.songEndAt || AU.songDur) - 2.5); return AU.songDur; });
const mid = await settle(p, 600); ok('right before its end it is still the only music', onlyHypo(mid), JSON.stringify(mid));
await p.waitForTimeout(2600); const end = await settle(p, 1200); const cue = await stepCue(p);
const after = await p.evaluate(() => ({ k: AU.songKey, cur: AU.cur, bed: !!AU.musSrc, hand: AU.ringHandoffs, state: AU.songState }));
ok('at the song\'s end the current step\'s track starts (one music)', after.k === null && after.cur === cue.cue && after.bed && end.every(x => x.length === 1 && x[0] !== 'hypotheticals'), JSON.stringify({ after, end, cue, dur: Math.round(dur) }));
// Jim's new file: music ends at 229.5 s then 15.6 s of silence; the handoff comes at the real end, not after the silence
await p.evaluate(({ ci, si }) => { app.cur = { ci, si }; app.startStep(ci, si); }, W); await toSong(p); await p.evaluate(() => app.cutSkip());
const he = await p.evaluate(async () => { const h0 = AU.ringHandoffs || 0, end = AU.songEndAt, t0 = performance.now(); AU.seekSong(end - 2); while ((AU.ringHandoffs || 0) === h0 && performance.now() - t0 < 9000) await new Promise(r => setTimeout(r, 20)); return { end, dur: +AU.songDur.toFixed(1), secs: +((performance.now() - t0) / 1000).toFixed(2), cur: AU.cur }; });
ok('new file: the handoff lands at the music\'s real end (229.5 s), skipping the 15.6 s of trailing silence', he.end > 229 && he.end < 231 && he.secs > 1.6 && he.secs < 2.8 && he.cur === 'road', JSON.stringify(he));
// dialogue ducking: ringing over a later CUTSCENE ducks; title quits stop it
await p.evaluate(({ ci, si }) => { app.cur = { ci, si }; app.startStep(ci, si); }, W); await toSong(p);
const cutIdx = await p.evaluate(() => { const C = CHS[app.cur.ci]; for (let i = app.cur.si + 1; i < C.steps.length; i++) if (C.steps[i][0] === 'cut') return i; return -1; });
await p.evaluate((si) => app.startStep(app.cur.ci, si), cutIdx); await p.waitForTimeout(900);
const dk = await p.evaluate(() => ({ k: AU.songKey, duck: +AU.songDuckG.gain.value.toFixed(2) }));
ok('ringing under a later cutscene: its dialogue ducks the song', dk.k === 'hypo' && dk.duck < 0.7, JSON.stringify(dk));
await p.evaluate(() => app.goto({ s: 'title' })); const tt = await settle(p, 2200);
ok('quit to the title: the title stops it and takes the channel', tt.every(x => x.length === 1 && x[0] === 'violin-nostalgic-rap'), JSON.stringify(tt));
// a second Hypotheticals request while ringing is a no-op (never two copies)
await p.evaluate(({ ci, si }) => { app.cur = { ci, si }; app.startStep(ci, si); }, W); await toSong(p); await p.evaluate(() => AU.playSong('hypo'));
ok('a repeat request never doubles it', onlyHypo(await settle(p, 600)));
await p.evaluate(() => app.goto({ s: 'title' })); await p.waitForTimeout(1500);

// two phones: both play it, the host skips twice, both still hear only Hypotheticals; both hand off together, same track
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 852, height: 393 });
await host.goto(url); await host.waitForTimeout(600); await boot(host); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await guest.waitForTimeout(600); await boot(guest); await host.waitForFunction(() => app.Net.peer);
await host.evaluate(({ ci, si }) => { app.cur = { ci, si }; app.startStep(ci, si); }, W);
await guest.waitForFunction(() => app.scene && app.scene.constructor.name === 'CutScene', null, { timeout: 10000 });
await toSong(host); await guest.waitForFunction(() => AU.songKey === 'hypo' && AU.songState === 'playing', null, { timeout: 15000 });
const skew0 = await Promise.all([host, guest].map(pg => pg.evaluate(() => AU.songElapsed())));
ok('online: both phones play Hypotheticals (started together)', Math.abs(skew0[0] - skew0[1]) < 0.8, JSON.stringify(skew0));
await host.evaluate(() => app.cutSkip()); await host.waitForTimeout(1500); await host.evaluate(() => app.nextStep()); await host.waitForTimeout(2200);
const both = await Promise.all([host, guest].map(async pg => ({ live: await live(pg), cur: await stepCue(pg), q: await pg.evaluate(() => AU.ringQ && (AU.ringQ.name || AU.ringQ.kind)) })));
ok('online: after two skips both phones still hear only Hypotheticals, same step queued', both.every(x => x.live.length === 1 && x.live[0] === 'hypotheticals') && both[0].q === both[1].q && both[0].cur.id === both[1].cur.id, JSON.stringify(both));
// seek both to the same playhead near the end (keeps their natural skew), then compare handoff moments
await Promise.all([host, guest].map(pg => pg.evaluate(() => { window.__hand = null; const d = AU.songDur, el = AU.songElapsed(); AU.seekSong((AU.songEndAt || d) - 3); const iv = setInterval(() => { if (AU.ringHandoffs) { window.__hand = { at: Date.now(), cur: AU.cur }; clearInterval(iv); } }, 20); })));
await host.waitForTimeout(4500);
const hs = await Promise.all([host, guest].map(pg => pg.evaluate(() => window.__hand)));
ok('online: both phones hand off together (< 0.5 s apart) to the same track', hs[0] && hs[1] && Math.abs(hs[0].at - hs[1].at) < 500 && hs[0].cur === hs[1].cur && !!hs[0].cur, JSON.stringify(hs));
const fin = await Promise.all([host, guest].map(pg => settle(pg, 1200)));
ok('online: one music on each phone after the handoff', fin.every(s => s.every(x => x.length === 1 && x[0] !== 'hypotheticals')), JSON.stringify(fin));
ok('no page errors', !errs.length, errs.slice(0, 4).join(' | '));
console.log(fails ? 'SOME FAIL' : 'ALL PASS'); await b.close();
