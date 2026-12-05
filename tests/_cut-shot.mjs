// usage: node tests/_cut-shot.mjs <url> <cutId> <textSubstring> <outPng>
import { webkit } from 'playwright';
const [url, id, sub, out] = process.argv.slice(2);
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
p.on('pageerror', e => console.log('ERR', e.message)); await p.goto(url); await p.waitForTimeout(900);
const info = await p.evaluate(async ([id, sub]) => { const { CHAPTERS } = await import('./js/campaign.js'); let at = null; for (let ci = 0; ci < CHAPTERS.length && !at; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === 'cut' && s[1] === id); if (si >= 0) at = [ci, si]; }
  app.mode = 'solo'; app.chars = ['james', 'sarah']; app.startStep(at[0], at[1]); const sc = app.scene; sc.titleT = 0; let guard = 0;
  while (!sc.finished && guard++ < 200 && !((sc.panel && sc.panel.text || '').includes(sub))) { if (sc.pendingChoice) sc.choose(0); sc.chars = 1e9; sc.advance(); }
  return { at, i: sc.i, text: sc.panel && sc.panel.text }; }, [id, sub]);
await p.waitForTimeout(2600); await p.screenshot({ path: out }); console.log(JSON.stringify(info)); await b.close();
