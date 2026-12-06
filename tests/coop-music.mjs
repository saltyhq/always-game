// Two phones online must agree on the music (Jim t146u): the host walks every campaign step; after each settle both
// phones must have at most one music source live and it must be the same track (fallback theme or real song alike).
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const only = process.argv[3];
const b = await webkit.launch(); const errs = []; let fails = 0; const bad = [];
const ok = (n, c, d) => { if (!c) { fails++; console.log('FAIL ' + n + (d ? ' - ' + d : '')); bad.push(n); } else if (process.env.VERBOSE) console.log('PASS ' + n + (d ? ' - ' + d : '')); };
const mk = async (vp) => {
  const c = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true });
  await c.addInitScript(() => {
    window.__mus = new Set();
    const P = AudioBufferSourceNode.prototype, st = P.start, sp = P.stop;
    P.start = function (...a) { if (this.buffer && this.buffer.duration > 20) { window.__mus.add(this); this.addEventListener('ended', () => window.__mus.delete(this)); } return st.apply(this, a); };
    P.stop = function (...a) { const r = sp.apply(this, a); const w = (a[0] || 0); if (!w || !this.context || w <= this.context.currentTime + 0.01) window.__mus.delete(this); else setTimeout(() => window.__mus.delete(this), (w - this.context.currentTime) * 1000 + 50); return r; };
  });
  const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/audio device|status of 404|ICE|webrtc/i.test(m.text())) errs.push(m.text()); }); return p;
};
const host = await mk({ width: 956, height: 440 }), guest = await mk({ width: 896, height: 414 });
await host.goto(url); await host.waitForTimeout(500);
await host.evaluate(async () => { localStorage.clear(); window.AU = (await import('./js/audio.js')).Audio; AU.unlock(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer, null, { timeout: 20000 });
await guest.evaluate(async () => { window.AU = (await import('./js/audio.js')).Audio; AU.unlock(); });
const live = (p) => p.evaluate(() => [...window.__mus].map(s => (s.buffer && s.buffer._slug) || Math.round(s.buffer.duration) + 's').filter(n => !/^amb_/.test(n)).sort());
const steps = await host.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); return CHAPTERS.map((C, ci) => C.steps.map((s, si) => [ci, si, s[0], s[1]])).flat(); });
let n = 0;
for (const [ci, si, type, id] of steps) {
  if (only != null && String(ci) !== only) continue;
  await host.evaluate(([ci, si]) => { app.paused = null; app.startStep(ci, si); }, [ci, si]);
  await host.waitForTimeout(3000);
  let H, G, agree = false;
  for (let k = 0; k < 4 && !agree; k++) { H = await live(host); G = await live(guest); agree = H.length <= 1 && G.length <= 1 && H.join() === G.join(); if (!agree) await host.waitForTimeout(700); }
  const gs = await guest.evaluate(() => app.cur ? app.cur.ci + '-' + app.cur.si : '?');
  ok(`ch${ci + 1} ${type} ${id}: both phones play the same single track`, agree, `host ${JSON.stringify(H)} guest ${JSON.stringify(G)} guestStep ${gs}`);
  n++;
}
ok('no page errors', !errs.length, errs.slice(0, 5).join(' | '));
console.log(`walked ${n} steps on two phones; ${fails ? 'SOME FAIL: ' + bad.slice(0, 20).join('; ') : 'ALL PASS'}`); await b.close();
