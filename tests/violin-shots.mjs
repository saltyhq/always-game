// Screenshots of Chrome (zoomed sprite), the plaza cutscene, and the metal-violin mini. Usage: node tests/violin-shots.mjs [url] [prefix]
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8787/', pre = process.argv[3] || 'violin-after';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error' && !/audio device/i.test(m.text())) errs.push(m.text()); });
await p.goto(url); await p.waitForTimeout(900);
await p.evaluate(() => { localStorage.removeItem('always_progress'); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
const find = (type, id) => p.evaluate(async ([type, id]) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && s[1] === id); if (si >= 0) return [ci, si]; } return null; }, [type, id]);
await p.evaluate(async () => {
  const { NPCS, buildNPC } = await import('./js/chars.js');
  const spr = buildNPC(NPCS.roxy);
  const frames = [...spr.idle.slice(0, 2), ...spr.talk.slice(0, 2), ...spr.cheer, ...(spr.play || spr.talk).slice(0, 2)];
  const z = 10; const c = document.createElement('canvas'); c.width = frames.length * 34 * z + 40; c.height = 36 * z;
  const g = c.getContext('2d'); g.fillStyle = '#1a1640'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false;
  frames.forEach((f, i) => g.drawImage(f, 20 + i * 34 * z, 16, f.width * z, f.height * z));
  c.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;width:' + (c.width / 2) + 'px;height:' + (c.height / 2) + 'px'; c.id = 'sheet'; document.body.appendChild(c);
});
await p.waitForTimeout(300); await p.screenshot({ path: `screenshots/${pre}-sprite.png` }); await p.evaluate(() => document.getElementById('sheet').remove());
let st = await find('cut', 'violin_spot'); await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(3600);
await p.screenshot({ path: `screenshots/${pre}-cutscene.png` });
await p.keyboard.press('Space'); await p.waitForTimeout(400); await p.keyboard.press('Space'); await p.waitForTimeout(1600);
await p.keyboard.press('Space'); await p.waitForTimeout(400); await p.keyboard.press('Space'); await p.waitForTimeout(1600);
await p.screenshot({ path: `screenshots/${pre}-cutscene-chrome.png` });
st = await find('mini', 'violin'); await p.evaluate(([ci, si]) => app.startStep(ci, si), st); await p.waitForTimeout(900);
await p.screenshot({ path: `screenshots/${pre}-mini-how.png` });
await p.keyboard.press('Space'); await p.waitForTimeout(800); await p.keyboard.press('Space');
await p.waitForFunction(() => app.scene && app.scene.phase === 'play', { timeout: 8000 });
await p.waitForTimeout(2500);
await p.screenshot({ path: `screenshots/${pre}-mini-play.png` });
// jump to the drop / swap
await p.evaluate(() => { const s = app.scene; s.pt = 31.1; s.sim(0.016, [{ ev: [] }, { ev: [] }]); });
await p.waitForTimeout(400);
await p.screenshot({ path: `screenshots/${pre}-mini-drop.png` });
// force a high-hype ecstatic finale
await p.evaluate(() => {
  const s = app.scene;
  s.hits = s.chart.map(n => n.k === 'drop' ? 'D' : 'p');
  s.bh = s.bangs.map(() => 'y'); s.hh = s.bh;
  s.ch = s.cash.map(() => 'y');
  s.swapped = true; s.finale = true; s.pt = 88; s.spark = 0.4; s.dropFx = 0; s.swapFx = 0;
});
await p.waitForTimeout(600);
await p.screenshot({ path: `screenshots/${pre}-mini-ecstatic.png` });
console.log('ERRORS:', errs.filter(e => !/audio device/i.test(e)).join('\n') || 'none');
await b.close();
