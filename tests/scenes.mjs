import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const steps = JSON.parse(process.argv[3] || '[[0,1]]');
const b = await webkit.launch();
const ctx = await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const p = await ctx.newPage(); const errs = [];
p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack||'').split('\n').slice(0,3).join(' | ')));
await p.goto(url); await p.waitForTimeout(800);
for (const [ci, si, wait, name] of steps) {
  await p.evaluate(([ci, si]) => { app.mode = 'solo'; app.chars = ['james', 'sarah']; if (ci === 'map') app.goto({ s: 'map' }); else if (typeof ci === 'string') app.goto({ s: ci, id: si }); else app.startStep(ci, si); }, [ci, si]);
  await p.waitForTimeout(wait || 1500);
  await p.screenshot({ path: `screenshots/${name || ('s' + ci + '-' + si)}.png` });
}
console.log('errors:', errs.slice(0, 10).join('\n'));
await b.close();
