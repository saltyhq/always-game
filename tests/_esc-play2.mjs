// Playtest harness for 7-1: a simple bot runs the level in fast-forward (scene.update at 60 Hz) and snaps screenshots.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/'; const vp = { width: +(process.argv[3] || 956), height: +(process.argv[4] || 440) };
const b = await webkit.launch(); const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(url); await p.waitForTimeout(600);
await p.evaluate(async () => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); const { CHAPTERS } = await import('./js/campaign.js'); const ci = 6, si = CHAPTERS[6].steps.findIndex(s => s[1] === '4-1'); app.cur = { ci, si }; app.startStep(ci, si);
  const { Input } = await import('./js/input.js'); const orig = Input.pad.bind(Input);
  window.BOT = { on: true, jumps: 0 }; const E = app.scene.esc, oc = E.caught.bind(E); window.CAUGHT = []; E.caught = (p) => { { const sc = app.scene, tx = Math.floor(p.x / 16); let col = ""; for (let dx = -4; dx <= 4; dx++) { let c = ""; for (let y = sc.L.H - 4; y < sc.L.H; y++) c += sc.tileAt(tx + dx, y); col += c + "|"; } window.CAUGHT.push([p.slot, Math.round(sc.lt), Math.round(p.x), Math.round(p.vx), p.state, col, Math.round(sc.players[sc.ctrl].x - p.x)]); } return oc(p); };
  Input.pad = (who, touch) => { if (!window.BOT.on) return orig(who, touch); const sc = app.scene, P = sc.players[sc.ctrl]; const inp = { l: false, r: true, u: false, d: false, j: false, jp: false, a: false, ap: false, sw: false };
    if (!P || P.state !== 'ok') return inp; const T = 16, ahead = P.x + 14; const tx = Math.floor(ahead / T), ty = Math.floor((P.y - 4) / T);
    let ground = false; for (let y = Math.floor(P.y / T); y < sc.L.H; y++) if (sc.solidTile(tx, y)) { ground = true; break; }
    const wall = sc.solidTile(Math.floor((P.x + 10) / T), ty) || sc.solidTile(Math.floor((P.x + 10) / T), ty - 1);
    if ((P.onGround && (!ground || wall)) || (!P.onGround && P.vy < 0)) { inp.j = true; inp.jp = P.onGround; if (P.onGround) window.BOT.jumps++; }
    return inp; };
});
await p.waitForTimeout(800);
const shots = (process.argv[5] || '8,40,75,110,150,185,205,214').split(',').map(Number);
const log = [];
for (const at of shots) {
  const r = await p.evaluate((at) => { const sc = app.scene, e = sc.esc; let n = 0; const out = { caught0: e.caughtN }; window.LEAD = window.LEAD || []; while (sc.lt < at && n++ < 30000 && app.scene === sc) { sc.update(1 / 60); app.updateToasts && app.updateToasts(1 / 60); if (n % 30 === 0 && e.state === 'run') window.LEAD.push(sc.players[sc.ctrl].x - e.wallX); }
    const [a, bq] = sc.players; return { lt: +sc.lt.toFixed(1), wall: Math.round(e.wallX), spd: Math.round(e.speedNow()), a: [Math.round(a.x), a.state, a.hp], b: [Math.round(bq.x), bq.state, bq.hp], gapA: Math.round(a.x - e.wallX), caught: e.caughtN, wave: e.waveN || 0, jumps: window.BOT.jumps, state: e.state, song: window.AU ? 0 : 0, ledge: e.ledgeX, cam: Math.round(sc.cam.x) }; }, at);
  log.push(r); console.log(JSON.stringify(r));
  await p.waitForTimeout(250); await p.screenshot({ path: `screenshots/esc-${String(at).padStart(3, '0')}.png` });
}
const L = await p.evaluate(() => { const a = window.LEAD.slice().sort((x, y) => x - y); return { n: a.length, p10: Math.round(a[Math.floor(a.length * 0.1)]), med: Math.round(a[Math.floor(a.length / 2)]), p90: Math.round(a[Math.floor(a.length * 0.9)]), max: Math.round(a[a.length - 1]), over400: a.filter(v => v > 400).length / a.length }; }); console.log("lead", JSON.stringify(L)); console.log("caught", JSON.stringify(await p.evaluate(() => window.CAUGHT)), "ctrl", await p.evaluate(() => app.scene.ctrl));
console.log('errors:', errs.join(' | ') || 'none'); await b.close();
