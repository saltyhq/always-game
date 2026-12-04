import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch();
const ctx = await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 1 });
const p = await ctx.newPage(); const errs = [];
p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack||'').split('\n').slice(0,3).join(' | ')));
await p.goto(url); await p.waitForTimeout(800);
const res = await p.evaluate(async () => {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const out = {};
  const mk = (chunks, mode = 'solo') => { app.mode = mode; app.chars = ['james', 'sarah']; app.desc = { s: 'test' }; app.scene = new app.LevelScene(app, { kind: 'level', id: 'test-' + chunks.join(), cfg: { name: 'T', ts: 'meadow', bg: 'park', chunks, en: ['critter', 'bee', 'frog', 'critter'] } }); app.Input.padMode = true; return app.scene; };
  const K = app.Input.keys; const press = (c) => { if (!K.has(c)) app.Input.pressedKeys.add(c); K.add(c); }; const rel = (c) => K.delete(c);
  // 1) jump height
  let sc = mk(['meadow']); await sleep(300); let p0 = sc.players[0]; const y0 = p0.y; let minY = y0;
  press('Space'); for (let i = 0; i < 40; i++) { await sleep(16); minY = Math.min(minY, p0.y); } rel('Space'); await sleep(600);
  out.jumpHeight = +(y0 - minY).toFixed(1);
  // 2) boost: stand on partner head then jump
  sc = mk(['meadow']); await sleep(300); p0 = sc.players[0]; const p1 = sc.players[1]; sc.partnerMode = 'wait';
  p0.x = p1.x; p0.y = p1.y - 30; p0.vy = 0; await sleep(400); out.standsOnHead = !!(p0.standOn && p0.standOn.partner);
  const yb = p1.y; minY = p0.y; press('Space'); for (let i = 0; i < 45; i++) { await sleep(16); minY = Math.min(minY, p0.y); } rel('Space'); await sleep(500);
  out.boostReach = +(yb - minY).toFixed(1);
  // 3) solo self-toss from partner head
  p0.x = p1.x; p0.y = p1.y - 30; p0.vy = 0; await sleep(400); minY = p0.y; press('KeyX'); for (let i = 0; i < 50; i++) { await sleep(16); minY = Math.min(minY, p0.y); } rel('KeyX'); await sleep(600);
  out.tossReach = +(yb - minY).toFixed(1);
  // 4) plate opens door (plategate)
  sc = mk(['plategate']); await sleep(300); const pl = sc.L.plates[0]; p0 = sc.players[0]; p0.x = pl.x + 8; p0.y = pl.y + 4; await sleep(400);
  out.plateOn = sc.plateOn[0] > 0; out.doorOpen = sc.doorAmt[0];
  // 5) heavy crate: one pusher in "local" mode (needs 2) vs two
  sc = mk(['heavycrate'], 'local'); await sleep(300); const c = sc.crates[0]; const cx0 = c.x; const [a, bb] = sc.players;
  a.x = c.x - 6; a.y = c.y + 16; bb.x = c.x - 40; bb.y = c.y + 16; press('KeyD'); await sleep(700); rel('KeyD'); out.heavyOne = +(c.x - cx0).toFixed(1);
  a.x = c.x - 6; bb.x = c.x - 6; press('KeyD'); press('ArrowRight'); await sleep(900); rel('KeyD'); rel('ArrowRight'); out.heavyTwo = +(c.x - cx0).toFixed(1);
  // 6) button latches door (tosstower) and bridge appear
  sc = mk(['bridgebutton']); await sleep(300); const bt = sc.L.buttons[0]; p0 = sc.players[0]; p0.x = bt.x + 8; p0.y = bt.y + 6; await sleep(300); out.buttonLatched = sc.latched.has(bt.g); sc.computeSolidExtra(); out.bridgeSolid = sc.L.appear.every(w => sc.solidTile(w.x, w.y));
  // 7) enemy stomp
  sc = mk(['enemyrun']); await sleep(200); const e = sc.enemies[0]; p0 = sc.players[0]; sc.partnerMode = 'wait'; e.hx = e.x; p0.x = e.x; p0.y = e.y - 40; p0.vy = 100; await sleep(400); out.stompKilled = !e.alive; out.hpAfterStomp = p0.hp;
  // 8) exit completes level in solo
  sc = mk(['meadow']); await sleep(200); p0 = sc.players[sc.ctrl]; const ex = sc.L.exits[0]; let completed = null; app.levelComplete = (s) => { completed = s; };
  p0.x = ex.x; p0.y = ex.y; await sleep(1800); out.exitCompletes = !!completed;
  // 9) fall into pit -> lose heart, respawn
  sc = mk(['pit']); await sleep(200); p0 = sc.players[0]; sc.partnerMode = 'wait'; const hp0 = p0.hp; p0.x = 16 * 19; p0.y = 16 * 13; p0.safe = { x: 40, y: 13 * 16 }; await sleep(1500); out.fallHp = [hp0, p0.hp, Math.round(p0.x)];
  return out;
});
console.log(JSON.stringify(res, null, 1));
console.log('errors:', errs.join('\n'));
await b.close();
