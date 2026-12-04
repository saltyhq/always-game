// James's cap: heavy head landing knocks it off (gag + grab back), soft landing = hat wink, down+ACT flips it (gems/buttons), skins, hub caps & hair ties.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error' && !/audio device/i.test(m.text())) errs.push(m.text()); });
await p.goto(url); await p.waitForTimeout(900);
await p.evaluate(() => { localStorage.removeItem('always_progress'); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
const find = (type, id) => p.evaluate(async ([type, id]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && s[1] === id); if (si >= 0) return [ci, si]; } return null; }, [type, id]);
const res = {};
let st = await find('level', 'HUB-3'); await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(2500);
res.hubKeeps = await p.evaluate(() => app.scene.L.keeps.map(k => k.id));
// knock
res.knock = await p.evaluate(() => { const sc = app.scene, j = sc.players.find(q => q.char === 'james'), s = sc.players.find(q => q.char === 'sarah'); s.x = j.x; s.y = j.y - 30; sc.headLanding(s, j, 360); return { cap: j.cap, gag: j.gag > 0, line: j.gagLine, sorry: s.sorryLine, knocks: sc.stats.capKnocks }; });
await p.waitForTimeout(250); await p.screenshot({ path: 'screenshots/cap-knock.png' });
await p.waitForTimeout(700); await p.screenshot({ path: 'screenshots/cap-gag.png' });
res.grab = await p.evaluate(async () => { const sc = app.scene, j = sc.players.find(q => q.char === 'james'); for (let i = 0; i < 120 && j.cap === 2; i++) { j.x = j.cx; j.y = j.cy + 6; await new Promise(r => setTimeout(r, 30)); } return { cap: j.cap }; });
// soft landing
res.wink = await p.evaluate(() => { const sc = app.scene, j = sc.players.find(q => q.char === 'james'), s = sc.players.find(q => q.char === 'sarah'); j.capCool = 0; sc.headLanding(s, j, 200); return { cap: j.cap, wink: j.wink > 0, saves: sc.stats.capSaves }; });
await p.waitForTimeout(150); await p.screenshot({ path: 'screenshots/cap-wink.png' });
// flip: place a gem in front, flip
res.flip = await p.evaluate(async () => { const sc = app.scene, j = sc.players.find(q => q.char === 'james'); sc.ctrl = j.slot; j.face = 1; j.x = sc.L.spawn[0].x; j.y = sc.L.spawn[0].y; j.vx = 0; const gm = sc.L.gems.find(g => !sc.collected.has(g.id)); gm.x = j.x + 40; gm.y = j.y - 14; sc.capFlip(j); const out = j.cap; await new Promise(r => setTimeout(r, 2000)); return { out, back: j.cap, gem: sc.collected.has(gm.id), flips: sc.stats.capFlips }; });
await p.evaluate(() => { const sc = app.scene, j = sc.players.find(q => q.char === 'james'); sc.capFlip(j); }); await p.waitForTimeout(160); await p.screenshot({ path: 'screenshots/cap-flip.png' });
// skins: own the hub cap + tie, wear them
res.skin = await p.evaluate(async () => { const { jamesCapSet, CAP_SKINS, HAIR_TIES } = await import('./js/caps.js'); const S = jamesCapSet(3, 0); app.progress.artifacts.push('m303', 't303'); app.progress.capSkin = 3; app.progress.tieSkin = 3; const sc = app.scene; sc.players.forEach(q => q.skin = q.char === 'james' ? 3 : 3); return { trucker: !!S.idle, caps: CAP_SKINS.length, ties: HAIR_TIES.length }; });
await p.waitForTimeout(400); await p.screenshot({ path: 'screenshots/cap-skin-trucker.png' });
// map buttons
await p.evaluate(() => app.goto({ s: 'map' })); await p.waitForTimeout(900); await p.screenshot({ path: 'screenshots/cap-map-buttons.png' });
res.mapBtns = await p.evaluate(() => app.scene.btn.list.filter(b => b.id === 'capsk' || b.id === 'tiesk').map(b => b.label));
console.log(JSON.stringify(res, null, 1));
console.log('ERRORS:', errs.length ? errs.slice(0, 6).join(' | ') : 'none'); await b.close();
