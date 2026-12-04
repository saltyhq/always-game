// Two phones: billiards turns. Host breaks, then whoever's turn it is shoots from their own phone.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const errs = [];
const mk = async (n, vp) => { const p = await (await b.newContext({ viewport: vp })).newPage(); p.on('pageerror', e => errs.push(n + ' ' + e.message)); return p; };
const host = await mk('host', { width: 956, height: 440 }), guest = await mk('guest', { width: 896, height: 414 });
await host.goto(url); await host.waitForTimeout(500); await host.evaluate(() => { localStorage.clear(); app.hostOnline(); });
await host.waitForFunction(() => app.Net.code); const code = await host.evaluate(() => app.Net.code);
await guest.goto(url + '?room=' + code); await host.waitForFunction(() => app.Net.peer);
await host.evaluate(() => app.startStep(0, 3)); await guest.waitForTimeout(1200);
for (let shot = 0; shot < 6; shot++) {
  await host.waitForFunction(() => app.scene.phase === 'aim', null, { timeout: 20000 }); await guest.waitForTimeout(400);
  const turn = await host.evaluate(() => app.scene.turn); const pg = turn === 0 ? host : guest;
  const ok = await pg.evaluate(() => { const s = app.scene; if (!s.myTurn) return 'not my turn'; const c = s.balls[0]; const t = s.balls.find(b => b.n > 0 && !b.in); const a = Math.atan2(t.y - c.y, t.x - c.x); s.shoot(Math.cos(a) * 380, Math.sin(a) * 380); return 'shot'; });
  await host.waitForTimeout(300); const ph = await host.evaluate(() => app.scene.phase);
  await host.waitForFunction(() => app.scene.phase !== 'roll', null, { timeout: 20000 });
  console.log('shot', shot, 'by', turn === 0 ? 'host' : 'guest', ok, '-> phase after 0.3s', ph, '| scores', await host.evaluate(() => app.scene.scores.join('-')), 'guest sees', await guest.evaluate(() => app.scene.scores.join('-')), '| msg', await guest.evaluate(() => app.scene.msg));
}
console.log('ERRORS:', errs.join('\n') || 'none'); await b.close();
