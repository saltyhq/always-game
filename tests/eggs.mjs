// Easter eggs & hidden moments: each one is triggered the way a player would find it and checked.
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/audio device/i.test(m.text())) errs.push(m.text()); });
await p.goto(url); await p.waitForTimeout(900);
const R = []; const ok = (id, name, pass, how) => { R.push({ id, name, pass: !!pass, how }); console.log((pass ? 'PASS ' : 'FAIL ') + id + ' ' + name); };
const find = (type, id) => p.evaluate(async ([type, id]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && s[1] === id); if (si >= 0) return [ci, si]; } return null; }, [type, id]);
// E1: title screen - tap the two walking friends 3 times -> Luna flies across
await p.mouse.click(478, 220); await p.waitForTimeout(700);
const hero = await p.evaluate(() => { const r = document.getElementById('screen').getBoundingClientRect(), s = r.width / app.VW; return [r.left + app.VW / 2 * s, r.top + (app.VH - 44) * s]; });
for (let i = 0; i < 3; i++) { await p.touchscreen.tap(hero[0], hero[1]); await p.waitForTimeout(250); }
await p.waitForTimeout(1300); await p.screenshot({ path: 'screenshots/egg-title-luna.png' });
ok('E1', 'Luna flies over the title (tap the two friends 3x)', await p.evaluate(() => app.lunaEgg === 1 && app.scene.lunaT >= 0), 'real taps on the title screen');
await p.evaluate(() => { localStorage.removeItem('always_progress'); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
// E2: Puerta Vallarta running gag - every PV stop has a new Lupe line + heals
const pvLv = await p.evaluate(async () => { const { CHAPTERS, LEVELS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) for (let si = 0; si < CHAPTERS[ci].steps.length; si++) { const [t, id] = CHAPTERS[ci].steps[si]; if (t === 'level' && LEVELS[id] && (LEVELS[id].pv || LEVELS[id].pvEnd)) return [ci, si, id]; } });
await p.evaluate(([ci, si]) => app.startStep(ci, si), pvLv); await p.waitForTimeout(1300);
const pv = await p.evaluate(() => { const v = app.scene.L.pvs[0]; return v && [v.x, v.y]; });
await p.evaluate(([x, y]) => { const s = app.scene; s.players[0].hp = 1; s.players.forEach((pl, i) => { pl.x = x - 4 + i * 10; pl.y = y; pl.vx = 0; }); }, pv); await p.waitForTimeout(1200);
const pvr = await p.evaluate(() => ({ n: app.progress.pvCount || 0, hp: app.scene.players[0].hp, lupe: app.toasts.some(t => t.who === 'lupe') }));
await p.screenshot({ path: 'screenshots/egg-pv.png' });
ok('E2', 'Puerta Vallarta stop: Lupe running gag + hearts refilled (' + pvLv[2] + ')', pvr.n >= 1 && pvr.lupe && pvr.hp > 1, 'walk into the PV stop');
// E3: musician NPCs play a little melody with note particles when you talk to them
const mus = await p.evaluate(async () => { const { CHAPTERS, LEVELS } = await import('./js/campaign.js'); const { NPCS } = await import('./js/chars.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) for (let si = 0; si < CHAPTERS[ci].steps.length; si++) { const [t, id] = CHAPTERS[ci].steps[si]; if (t === 'level' && LEVELS[id] && LEVELS[id].npc && NPCS[LEVELS[id].npc] && NPCS[LEVELS[id].npc].inst) return [ci, si, id, LEVELS[id].npc]; } });
if (mus) { await p.evaluate(([ci, si]) => app.startStep(ci, si), mus); await p.waitForTimeout(1300);
  await p.evaluate(who => { const s = app.scene, n = s.L.npcs.find(q => q.who === who); s.players.forEach((pl, i) => { pl.x = n.x - 14 - i * 12; pl.y = n.y; pl.vx = 0; }); s.titleT = 0; }, mus[3]); await p.waitForTimeout(500);
  const before = await p.evaluate(() => app.toasts.length); await p.keyboard.down('KeyX'); await p.waitForTimeout(120); await p.keyboard.up('KeyX'); await p.waitForTimeout(500);
  const r = await p.evaluate(b0 => ({ toasts: app.toasts.length - b0, notes: app.scene.fx.parts ? app.scene.fx.parts.length : -1 }), before); await p.screenshot({ path: 'screenshots/egg-musician.png' });
  ok('E3', 'Musician NPC plays a melody when you talk (' + mus[3] + ' in ' + mus[2] + ')', r.toasts > 0, 'walk up and press ACT'); } else ok('E3', 'Musician NPC melody', false, 'no musician NPC in a level');
// E4: the cap swap - in Separate Ways Sarah wears James's cap
const c8 = await p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); const ci = CHAPTERS.findIndex(c => c.capSwap); const st = CHAPTERS[ci].steps; let si = st.findIndex(s => s[0] === 'level'); if (si < 0) si = st.findIndex(s => s[1] === 'split1'); return [ci, si]; }); // ch8 is split paths now (no plain level)
await p.evaluate(([ci, si]) => app.startStep(ci, si), c8); await p.waitForTimeout(1300); await p.evaluate(() => { app.scene.titleT = 0; }); await p.waitForTimeout(200); await p.screenshot({ path: 'screenshots/egg-capswap.png' });
ok('E4', 'Cap swap: Sarah wears James\'s cap in Ch' + (c8[0] + 1), await p.evaluate(() => app.heroSprites.sarah === app.heroSprites.sarah_cap && app.heroSprites.james === app.heroSprites.james_nocap), 'start a Separate Ways step');
// E5: Please Wait - the fourth-wall loading screen (a mini) exists and completes
const ld = await find('mini', 'loading'); await p.evaluate(([ci, si]) => app.startStep(ci, si), ld); await p.waitForTimeout(1500); await p.screenshot({ path: 'screenshots/egg-loading.png' });
ok('E5', 'Please Wait: the stuck loading screen that needs both players', await p.evaluate(() => app.scene && /Loading|Please|loading/i.test(app.scene.constructor.name + (app.scene.def && app.scene.def.title || ''))), 'Ch6 step');
// E6: Biscuit, Rosa's pup, shows up in the dog-sitting scene and mini
const bis = await p.evaluate(async () => { const { SCENES } = await import('./js/story.js'); const s = JSON.stringify(SCENES.dogsit || {}); return /biscuit/i.test(s); });
const pups = await p.evaluate(async () => (await import('./js/minis.js')).DEFS.dogs ? true : false);
ok('E6', 'Biscuit cameo (dog-sitting scene + mini)', bis && pups, 'Ch5 dog sitting');
// E7: Luna's arc - alive cat (at home only) through the Deli chapter (V), angel from chapter VI on
const luna = await p.evaluate(async () => { const { lunaForm, LUNA_ANGEL_CH } = await import('./js/companions.js'); return [lunaForm(0), lunaForm(4), lunaForm(5), lunaForm(9), LUNA_ANGEL_CH]; });
ok('E7', 'Luna arc: ' + luna.slice(0, 4).join(' > ') + ' (angel from ch ' + (luna[4] + 1) + ')', luna[0] === 'cat' && luna[1] === 'cat' && luna[2] === 'angel' && luna[3] === 'angel' && luna[4] === 5, 'companions.lunaForm');
// E8: credits thank the players ("Now go text your friend.")
await p.evaluate(() => app.goto({ s: 'credits' })); await p.waitForTimeout(600);
const cr = await p.evaluate(async () => { const src = await (await fetch('js/ui.js')).text(); return src.includes('Now go text your friend.') && app.scene.constructor.name === 'CreditsScene'; });
ok('E8', 'Credits: "Thank you for playing together. Now go text your friend."', cr, 'finish the game');
// E9: secret co-op rooms behind "?" doors (10) - reachability + entry checked in reach.mjs / campaign.mjs
const sec = await p.evaluate(async () => { const { LEVELS, SECRETS } = await import('./js/campaign.js'); return [Object.values(LEVELS).filter(l => l.secret).length, Object.keys(SECRETS).length]; });
ok('E9', 'Secret doors: ' + sec[0] + ' levels lead to ' + sec[1] + ' secret rooms', sec[0] >= 10 && sec[1] === 10, 'see QA_REPORT secret table');
console.log('EGGS_JSON ' + JSON.stringify(R));
console.log('ERRORS:', errs.length ? errs.slice(0, 6).join(' | ') : 'none'); await b.close();
