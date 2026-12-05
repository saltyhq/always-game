// Screenshots of Corvin's sprite (zoomed), the river-steps cutscene and the Raven's Song mini. Usage: node tests/raven-shots.mjs [url] [prefix]
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/', pre = process.argv[3] || 'raven-after';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error' && !/audio device/i.test(m.text())) errs.push(m.text()); });
await p.goto(url); await p.waitForTimeout(900);
await p.evaluate(() => { localStorage.removeItem('always_progress'); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
const find = (type, id) => p.evaluate(async ([type, id]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && s[1] === id); if (si >= 0) return [ci, si]; } return null; }, [type, id]);
// zoomed sprite sheet
await p.evaluate(async () => { const { NPCS, buildNPC } = await import('./js/chars.js'); const spr = buildNPC(NPCS.corvin); const frames = [...spr.idle.slice(0, 1), ...spr.talk.slice(0, 1), ...spr.happy, ...spr.cheer, ...(spr.play || []).slice(0, 2), ...(spr.back || [])]; const z = 10; const c = document.createElement('canvas'); c.width = frames.length * 30 * z + 40; c.height = 34 * z; const g = c.getContext('2d'); g.fillStyle = '#e6c8b0'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; frames.forEach((f, i) => g.drawImage(f, 20 + i * 30 * z, 10, f.width * z, f.height * z)); c.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;width:' + (c.width / 2) + 'px;height:' + (c.height / 2) + 'px'; c.id = 'sheet'; document.body.appendChild(c); });
await p.waitForTimeout(300); await p.screenshot({ path: `screenshots/${pre}-sprite.png` }); await p.evaluate(() => document.getElementById('sheet').remove());
let st = await find('cut', 'circus'); await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(4200); await p.screenshot({ path: `screenshots/${pre}-cutscene.png` });
st = await find('mini', 'busker'); await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(900); await p.screenshot({ path: `screenshots/${pre}-mini-how.png` });
await p.keyboard.press('Space'); await p.waitForTimeout(4600); await p.screenshot({ path: `screenshots/${pre}-mini-play.png` });
console.log('ERRORS:', errs.join('\n') || 'none'); await b.close();
