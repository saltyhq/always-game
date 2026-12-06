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
  const st = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { const ALIAS = { jump_soft: 'jump', jump2_soft: 'jump2', land_soft: 'land' }; let n = null; for (const [f, buf] of Audio.buffers) if (buf === this.buffer) { const base = String(f).replace(/^.*\//, '').replace(/\.\w+$/, ''); n = ALIAS[base] || base; break; } window.__starts.push({ n: n || '?', t: performance.now(), d: this.buffer && this.buffer.duration }); setTimeout(() => { window.__maxLive = Math.max(window.__maxLive, Audio.softLive || 0); }, 5); return st.apply(this, a); };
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
// D. Jim t181u: a PLAIN jump is silent (own + partner), footsteps stay, and the landing thud never fires at takeoff
const lvl = await p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); const si = CHAPTERS[0].steps.findIndex(s => s[1] === '1-1'); return [0, si]; });
await p.evaluate(([ci, si]) => app.startStep(ci, si), lvl); await p.waitForFunction(() => app.scene && app.scene.players && app.scene.players.length, null, { timeout: 10000 }); await p.waitForTimeout(2500);
await Promise.all(['sfx/hatflop.wav', 'sfx/pong2.wav', 'sfx/clothbelt.wav', 'sfx/chime1.wav'].map(f => __A_load(p, f)));
await p.evaluate(() => { const sc = app.scene; sc.aiInput = () => ({}); app.toasts = []; sc.titleT = 0; const [a, q] = sc.players; q.x = a.x + 60; q.rx = q.x; window.__home = [q.x, q.y]; });
await p.waitForTimeout(300);
const plain = await p.evaluate(async () => { const sc = app.scene, me = sc.players[sc.ctrl]; __starts.length = 0; const t0 = performance.now(); let land = -1, air = false;
  const Input = app.Input; Input.keys.add('Space'); Input.pressedKeys.add('Space'); await new Promise(r => setTimeout(r, 60)); Input.keys.delete('Space');
  for (let i = 0; i < 100; i++) { await new Promise(r => setTimeout(r, 16)); if (!me.onGround) air = true; if (air && me.onGround && land < 0) land = performance.now() - t0; }
  return { air, land: Math.round(land), cues: __starts.map(s => ({ n: s.n, t: Math.round(s.t - t0) })) }; });
console.log('  plain jump cues:', JSON.stringify(plain.cues), 'landed at', plain.land, 'ms');
const loud = plain.cues.filter(c => !/^step/.test(c.n) && c.n !== 'land');
ok(plain.air && loud.length === 0, 'a plain jump plays NO jump sound (only footsteps / the landing thud allowed): ' + JSON.stringify(loud));
ok(plain.cues.filter(c => c.n === 'land').every(c => c.t >= plain.land - 60), 'the landing thud only plays on landing, never at takeoff');
// spam: 30 taps, still no jump sound and no hiss
await p.evaluate(() => { __starts.length = 0; __maxLive = 0; });
for (let i = 0; i < 30; i++) { await p.keyboard.down('Space'); await p.waitForTimeout(25); await p.keyboard.up('Space'); await p.waitForTimeout(25); }
await p.waitForTimeout(400);
const ing = await p.evaluate(() => ({ n: __starts.map(s => s.n), live: __maxLive }));
ok(!ing.n.some(n => n === 'jump' || n === 'jump2' || n === 'air1' || n === 'air2' || n === 'hatflop' || n === 'clothbelt'), 'jump spam on a level: no jump, whoosh, head-bounce or throw cue (' + ing.n.join(',') + ')');
// E. jumping off the partner's head: its own soft two-layer cue, exactly once
await p.waitForTimeout(600);
const head = await p.evaluate(async () => { const sc = app.scene, me = sc.players[sc.ctrl], q = sc.players[1 - sc.ctrl]; sc.aiInput = () => ({}); q.vx = 0; me.vx = 0; me.x = q.x; me.rx = me.x; me.y = q.y - 16; me.ry = me.y; me.vy = 0;
  for (let i = 0; i < 30; i++) sc.update(1 / 60); const on = !!(me.standOn && me.standOn.partner); __starts.length = 0; const t0 = performance.now();
  const Input = app.Input; Input.keys.add('Space'); Input.pressedKeys.add('Space'); await new Promise(r => setTimeout(r, 60)); Input.keys.delete('Space'); await new Promise(r => setTimeout(r, 700));
  return { on, cues: __starts.map(s => s.n) }; });
console.log('  head-bounce cues:', head.cues.join(','));
ok(head.on && head.cues.filter(n => n === 'hatflop').length === 1 && head.cues.filter(n => n === 'pong2').length === 1, 'jumping off the partner\'s head plays the head-bounce cue once (hatflop + soft pong)');
// F. thrown high by the partner: a different cue, exactly once
await p.waitForTimeout(600);
const thr = await p.evaluate(async () => { const sc = app.scene, me = sc.players[sc.ctrl], q = sc.players[1 - sc.ctrl]; sc.aiInput = () => ({}); q.x = q.rx = __home[0]; q.y = q.ry = __home[1]; q.vx = q.vy = 0; me.vx = 0; me.vy = 0; me.x = q.x; me.rx = me.x; me.y = q.y - 16; me.ry = me.y; me.pcool = 0;
  for (let i = 0; i < 30; i++) sc.update(1 / 60); const on = !!(me.standOn && me.standOn.partner); __starts.length = 0;
  const Input = app.Input; Input.keys.add('KeyX'); Input.pressedKeys.add('KeyX'); await new Promise(r => setTimeout(r, 60)); Input.keys.delete('KeyX'); await new Promise(r => setTimeout(r, 700));
  return { on, vyMin: Math.round(me.vy), cues: __starts.map(s => s.n) }; });
console.log('  throw cues:', thr.cues.join(','), 'on partner', thr.on, 'vy', thr.vyMin);
ok(thr.on && thr.cues.filter(n => n === 'clothbelt').length === 1 && thr.cues.filter(n => n === 'chime1').length === 1 && !thr.cues.includes('hatflop'), 'getting thrown high plays the throw cue once (cloth swoosh + soft chime), distinct from the head bounce');
ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
async function __A_load(pg, f) { return pg.evaluate((f) => __A.load(f), f); }
