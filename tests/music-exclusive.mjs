// Jim's hard rule (t146u): never two songs / music tracks at once. Instruments every AudioBufferSourceNode in WebKit,
// treats any source with a buffer longer than 20 s as music, and walks title -> every campaign step (cutscenes, levels,
// hubs, minis, bosses) -> credits -> title, plus rapid back-and-forth switching and pause/hide. After each settle it
// asserts at most one music source is live. Also checks the menu theme is gone once the game starts.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const only = process.argv[3]; // optional chapter index
const b = await webkit.launch(); const errs = []; let fails = 0; const bad = [];
const ok = (n, c, d) => { if (!c) { fails++; console.log('FAIL ' + n + (d ? ' - ' + d : '')); bad.push(n); } else if (process.env.VERBOSE) console.log('PASS ' + n + (d ? ' - ' + d : '')); };
const ctx = await b.newContext({ viewport: { width: 956, height: 440 }, hasTouch: true, isMobile: true });
await ctx.addInitScript(() => {
  window.__mus = new Set();
  const P = AudioBufferSourceNode.prototype, st = P.start, sp = P.stop;
  P.start = function (...a) { if (this.buffer && this.buffer.duration > 20) { window.__mus.add(this); this.addEventListener('ended', () => window.__mus.delete(this)); } return st.apply(this, a); };
  P.stop = function (...a) { const r = sp.apply(this, a); const w = (a[0] || 0); if (!w || !this.context || w <= this.context.currentTime + 0.01) window.__mus.delete(this); else setTimeout(() => window.__mus.delete(this), (w - this.context.currentTime) * 1000 + 50); return r; };
});
const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/audio device|status of 404/i.test(m.text())) errs.push(m.text()); });
await p.goto(url); await p.waitForTimeout(800);
await p.evaluate(async () => { window.AU = (await import('./js/audio.js')).Audio; localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); AU.unlock(); app.titleStarted = true; app.goto({ s: 'title' }); });
const live = () => p.evaluate(() => [...window.__mus].map(s => (s.buffer && s.buffer._slug) || Math.round(s.buffer.duration) + 's').filter(n => !/^amb_/.test(n))); // ambience beds are not music
// sample 3x across ~0.9 s; a crossfade or loop seam may show 2 for a moment, a real overlap shows 2+ every time
const settleCheck = async (label, wait = 2600) => { await p.waitForTimeout(wait); const s = []; for (let i = 0; i < 3; i++) { s.push(await live()); await p.waitForTimeout(300); }
  const minN = Math.min(...s.map(x => x.length)); ok(label + ': <= 1 music source', minN <= 1, JSON.stringify(s)); return s[s.length - 1]; };
const t0 = await settleCheck('title');
ok('title theme plays on the menu', t0.length === 1, JSON.stringify(t0));
const steps = await p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); return CHAPTERS.map((C, ci) => C.steps.map((s, si) => [ci, si, s[0], s[1]])).flat(); });
let n = 0, first = true;
for (const [ci, si, type, id] of steps) {
  if (only != null && String(ci) !== only) continue;
  await p.evaluate(([ci, si]) => { app.paused = null; app.startStep(ci, si); }, [ci, si]);
  const last = await settleCheck(`ch${ci + 1} ${type} ${id}`, type === 'level' || type === 'boss' ? 2600 : 2200);
  // Jim t149u: the menu song plays on the menus and at Chrome's spot (violin_spot cutscene + CHROME mini), nowhere else
  if (id === 'violin_spot' || id === 'violin') { if (id === 'violin') { await p.evaluate(() => { const s = app.scene; s.rdy = [true, true]; s.phase = 'count'; s.cd = 0; }); await p.waitForTimeout(2500); last.splice(0, last.length, ...(await live())); }
    ok(`ch${ci + 1} ${type} ${id}: Chrome plays the menu song`, last.length === 1 && last[0] === 'violin-nostalgic-rap', JSON.stringify(last)); }
  else ok(`ch${ci + 1} ${type} ${id}: not the menu song`, !last.includes('violin-nostalgic-rap'), JSON.stringify(last));
  if (first) { ok('menu theme stops when the game starts', !last.includes('violin-nostalgic-rap'), JSON.stringify(last)); first = false; }
  n++;
}
// credits and back to the title
await p.evaluate(() => app.goto({ s: 'credits' })); { const c = await settleCheck('credits'); ok('credits: not the menu song', !c.includes('violin-nostalgic-rap'), JSON.stringify(c)); }
await p.evaluate(() => { AU.holdSong(false); app.goto({ s: 'title' }); }); { const t = await settleCheck('back to title'); ok('menu song back on the title', t.length === 1 && t[0] === 'violin-nostalgic-rap', JSON.stringify(t)); }
// rapid back-and-forth: five scene changes 120 ms apart, ten times, across songs and beds
const pick = steps.filter(s => ['level', 'cut', 'boss', 'mini'].includes(s[2]));
const songSteps = steps.filter(s => ['2-1', '2-2', '4-1', 'road_montage', 'ending'].includes(s[3]));
for (let r = 0; r < 10; r++) {
  const seq = [...Array(5)].map((_, i) => (i % 2 && songSteps.length) ? songSteps[(r + i) % songSteps.length] : pick[(r * 7 + i * 13) % pick.length]);
  for (const [ci, si] of seq) { await p.evaluate(([ci, si]) => app.startStep(ci, si), [ci, si]); await p.waitForTimeout(120); }
  await settleCheck('rapid switch round ' + (r + 1), 3500);
}
// Jim t174u: Hypotheticals rings out through skips and step changes (only music the whole time), then the current step's track
{ const rm = steps.find(s => s[3] === 'road_montage'); await p.evaluate(([ci, si]) => { app.cur = { ci, si }; app.startStep(ci, si); }, rm);
  await p.evaluate(async () => { for (let i = 0; i < 40 && AU.songKey !== 'hypo'; i++) { app.scene.advance(); app.scene.advance(); await new Promise(r => setTimeout(r, 60)); } });
  await p.waitForFunction(() => AU.songKey === 'hypo' && AU.songState === 'playing', null, { timeout: 15000 });
  for (let k = 1; k <= 3; k++) { await p.evaluate(() => app.nextStep()); const s = await settleCheck('hypotheticals ring-out, step change ' + k, 1500); ok('hypotheticals ring-out ' + k + ': still the only music', s.length === 1 && s[0] === 'hypotheticals', JSON.stringify(s)); }
  await p.evaluate(() => AU.seekSong((AU.songEndAt || AU.songDur) - 2)); const s = await settleCheck('after hypotheticals ends', 4200);
  const cur = await p.evaluate(() => AU.cur); ok('after hypotheticals: the current step\'s track took over', s.length === 1 && s[0] !== 'hypotheticals' && !!cur && !/^song:/.test(cur), JSON.stringify({ s, cur })); }
// pause dims and resumes; hidden page suspends the context
const lv = steps.find(s => s[3] === '1-1'); await p.evaluate(([ci, si]) => app.startStep(ci, si), lv); await p.waitForTimeout(2500);
await p.evaluate(async () => { const { PauseOverlay } = await import('./js/ui.js'); app.paused = new PauseOverlay(app); }); await p.waitForTimeout(800);
const pd = await p.evaluate(() => +AU.mus.gain.value.toFixed(3)); ok('pause dips the music', pd < 0.2, String(pd));
await p.evaluate(() => { app.paused = null; }); await p.waitForTimeout(900);
const pu = await p.evaluate(() => +AU.mus.gain.value.toFixed(3)); ok('resume brings it back', pu > 0.5, String(pu));
await settleCheck('after pause', 300);
ok('no page errors', !errs.length, errs.slice(0, 5).join(' | '));
console.log(`walked ${n} steps; ${fails ? 'SOME FAIL: ' + bad.slice(0, 20).join('; ') : 'ALL PASS'}`); await b.close();
