// usage: node tests/_level-shot.mjs <url> <levelId|boss:id> <dx> <outPng>
import { webkit } from 'playwright';
const [url, id, dx, out] = process.argv.slice(2);
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
p.on('pageerror', e => console.log('ERR', e.message)); await p.goto(url); await p.waitForTimeout(900);
const info = await p.evaluate(async ([id, dx]) => { const { CHAPTERS } = await import('./js/campaign.js'); const [type, key] = id.includes(':') ? id.split(':') : ['level', id]; let at = null;
  for (let ci = 0; ci < CHAPTERS.length && !at; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === type && s[1] === key); if (si >= 0) at = [ci, si]; }
  app.mode = 'solo'; app.chars = ['james', 'sarah']; app.startStep(at[0], at[1]); const s = app.scene; for (const pl of s.players || []) pl.x += +dx; s.snapCam && s.snapCam(); return { at }; }, [id, dx]);
await p.waitForTimeout(2200); await p.screenshot({ path: out }); console.log(JSON.stringify(info)); await b.close();
