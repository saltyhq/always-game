import { webkit } from 'playwright';
const b = await webkit.launch();
const mk = async (vp) => (await b.newContext({ viewport: vp, hasTouch: true, isMobile: true })).newPage();
const host = await mk({ width: 956, height: 440 }), guest = await mk({ width: 896, height: 414 });
await host.goto('http://localhost:8787/'); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto('http://localhost:8787/?room=' + code); await host.waitForFunction(() => app.Net.peer); await host.waitForTimeout(800);
const st = await host.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[1] === 'spartaints'); if (si >= 0) return [ci, si]; } });
await host.evaluate(([ci, si]) => app.startStep(ci, si), st); const t0 = Date.now();
for (let k = 0; k < 120; k++) {
  await host.evaluate(() => { const s = app.scene; if (!s.SH) return; if (s.phase === 'play') s.botBoth = true; else app.Input.pressedKeys.add('Space'); });
  const pt = await guest.evaluate(() => { const s = app.scene; if (!s.SH) return null; if (s.phase !== 'play') { app.Input.pressedKeys.add('Space'); return null; } const C = s.C[1]; if (C.go >= 0 && !C.arr) return null; const j = s.plan(1); if (j < 0 || !s.S[j]) return null; const r = document.querySelector('canvas').getBoundingClientRect(), k = r.width / app.VW; return [r.left + s.S[j].x * k, r.top + s.S[j].y * k]; });
  if (pt) { await guest.mouse.move(pt[0], pt[1]); await guest.mouse.down(); await guest.waitForTimeout(110); await guest.mouse.up(); } await host.waitForTimeout(150);
  const h = await host.evaluate(() => { const s = app.scene; return { sc: s.constructor.name, ph: s.phase, pt: s.pt && Math.round(s.pt), served: s.served, exp: s.expired, C: s.C && s.C.map(c => c.held + '@' + (s.S[c.go] || {}).k + (c.arr ? '!' : '')), S: s.S && s.S.filter(x => x.item || (x.pan && x.pan.length)).map(x => x.k + '=' + (x.item || x.pan.join('|'))).join(' '), tix: s.tix && s.tix.map(t => t.r).join(',') }; });
  if (k % 15 === 0) console.log(Math.round((Date.now() - t0) / 1000) + 's', JSON.stringify(h));
  if (!h.ph || h.ph === 'done') { console.log('END', Math.round((Date.now() - t0) / 1000) + 's', JSON.stringify(h)); break; }
}
await b.close();
