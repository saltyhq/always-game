// Jump SFX re-engineering (Jim t157u): no hiss, much quieter, spam-proof. WebKit (iPhone-sized). Checks the jump/double-jump/land
// cues play the soft recorded one-shots (not the air whooshes), the 120 ms retrigger limit, progressive attenuation on quick repeats
// with recovery after ~0.5 s, voice stealing (never more than the fading + the new voice), the partner's jump softer than your own,
// the tamed menu/gem levels, and real in-game jump spam through the keyboard with no page errors.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const b = await webkit.launch(); const ctx = await b.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/audio|404|Failed to load/.test(m.text())) errs.push(m.text()); });
await p.goto(url); await p.waitForFunction(() => window.app && app.scene); await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; });
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
await p.touchscreen.tap(426, 196); await p.waitForTimeout(400);
await p.evaluate(async () => {
  const { Audio } = await import('./js/audio.js'); window.__A = Audio; if (Audio.ctx && Audio.ctx.state !== 'running') await Audio.ctx.resume();
  Audio.sfxOn = true; window.__starts = []; window.__ramp = 0; window.__maxLive = 0;
  const st = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { const n = Object.entries({ jump: 'sfx/jump_soft.wav', jump2: 'sfx/jump2_soft.wav', land: 'sfx/land_soft.wav', air1: 'sfx/air1.wav', air2: 'sfx/air2.wav' }).find(([k, f]) => Audio.buffers.get(f) === this.buffer); window.__starts.push({ n: n ? n[0] : '?', t: performance.now(), d: this.buffer && this.buffer.duration }); setTimeout(() => { window.__maxLive = Math.max(window.__maxLive, Audio.softLive || 0); }, 5); return st.apply(this, a); };
  const lr = AudioParam.prototype.linearRampToValueAtTime; AudioParam.prototype.linearRampToValueAtTime = function (v, t) { if (v > 0.001) window.__ramp = v; return lr.call(this, v, t); };
  await Promise.all(['sfx/jump_soft.wav', 'sfx/jump2_soft.wav', 'sfx/land_soft.wav', 'sfx/ui_click2.wav', 'sfx/ui_switch.wav', 'sfx/pickup_magic.wav', 'sfx/chime1.wav'].map(f => Audio.load(f)));
});
ok(await p.evaluate(() => __A.ctx && __A.ctx.state === 'running'), 'WebKit AudioContext running after the first tap');
// A. spam jump: 40 presses, 30 ms apart
const spam = await p.evaluate(async () => { __starts.length = 0; const gains = []; for (let i = 0; i < 40; i++) { __ramp = 0; __A.sfx('jump'); if (__ramp) gains.push(+__ramp.toFixed(3)); await new Promise(r => setTimeout(r, 30)); } await new Promise(r => setTimeout(r, 200)); return { gains, starts: __starts.filter(s => s.n === 'jump'), any: __starts.map(s => s.n), live: __maxLive }; });
console.log('  spam gains:', spam.gains.join(' '), '| plays', spam.starts.length, 'of 40 presses, max live voices', spam.live);
ok(spam.any.every(n => n === 'jump'), 'jump plays the soft one-shot, never the air whoosh');
ok(spam.starts.length >= 7 && spam.starts.length <= 11, '120 ms retrigger limit: 40 presses in 1.2 s -> ' + spam.starts.length + ' plays');
ok(spam.starts.every((s, i, a) => !i || s.t - a[i - 1].t >= 115), 'no two jump plays closer than ~120 ms');
ok(spam.gains[0] >= 0.85 && spam.gains.slice(1, 5).every((g, i) => g < spam.gains[i]) && Math.min(...spam.gains) <= 0.25, 'progressive attenuation: each quick repeat ~3 dB softer, floor ~-12 dB (' + spam.gains.slice(0, 6).join(' > ') + ')');
ok(spam.live <= 2, 'voice stealing: at most 2 jump voices alive (old one fading in 15 ms), got ' + spam.live);
ok(spam.starts.every(s => s.d < 0.16), 'jump one-shot is short (' + (spam.starts[0] && spam.starts[0].d.toFixed(3)) + ' s)');
// B. recovery + partner
const rec = await p.evaluate(async () => { await new Promise(r => setTimeout(r, 650)); __ramp = 0; __A.sfx('jump'); const mine = __ramp; await new Promise(r => setTimeout(r, 650)); __ramp = 0; __A.sfx('jump', 1, 0.45); const partner = __ramp; await new Promise(r => setTimeout(r, 650)); __ramp = 0; __A.sfx('jump2'); const j2 = __ramp; await new Promise(r => setTimeout(r, 650)); __ramp = 0; __A.sfx('land'); const land = __ramp; return { mine, partner, j2, land }; });
ok(rec.mine >= 0.85, 'full level again after a 0.5 s rest (' + rec.mine.toFixed(2) + ')');
ok(rec.partner > 0 && 20 * Math.log10(rec.partner / rec.mine) <= -5, "partner's jump plays softer than your own (" + (20 * Math.log10(rec.partner / rec.mine)).toFixed(1) + ' dB)');
ok(rec.j2 >= 0.85 && rec.land >= 0.85, 'double-jump and land use the same soft path');
// C. tamed frequent cues
const tame = await p.evaluate(async () => { const g = {}; for (const n of ['select', 'gem']) { await new Promise(r => setTimeout(r, 600)); __ramp = 0; __A.sfx(n); g[n] = __ramp; } return g; });
ok(tame.select <= 0.46 && tame.select > 0.3, 'menu tap trimmed ~-6 dB (' + tame.select.toFixed(2) + ')');
ok(tame.gem <= 0.5 && tame.gem > 0.35, 'gem pickup trimmed ~-5 dB (' + tame.gem.toFixed(2) + ')');
// D. in game: hold-spam the jump key on a real level
const lvl = await p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === 'level'); if (si >= 0) return [ci, si]; } return null; });
await p.evaluate(([ci, si]) => app.startStep(ci, si), lvl); await p.waitForFunction(() => app.scene && app.scene.players && app.scene.players.length, null, { timeout: 10000 }); await p.waitForTimeout(2500);
await p.evaluate(() => { __starts.length = 0; __maxLive = 0; });
for (let i = 0; i < 30; i++) { await p.keyboard.down('Space'); await p.waitForTimeout(25); await p.keyboard.up('Space'); await p.waitForTimeout(25); }
await p.waitForTimeout(400);
const ing = await p.evaluate(() => ({ n: __starts.map(s => s.n), live: __maxLive }));
const jumps = ing.n.filter(n => n === 'jump' || n === 'jump2').length;
console.log('  in-game cues:', ing.n.join(','));
ok(jumps >= 1 && jumps <= 13, 'in-game jump spam (30 taps in 1.5 s): ' + jumps + ' soft jump plays');
ok(!ing.n.includes('air1') && !ing.n.includes('air2'), 'no air-whoosh hiss during in-game jumping');
ok(ing.live <= 3, 'no voice pile-up in game (max live soft voices ' + ing.live + ')');
ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
