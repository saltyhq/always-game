import { webkit } from 'playwright';
const b = await webkit.launch(); const c = await b.newContext({ viewport: { width: 852, height: 393 } }); const p = await c.newPage(); p.on('pageerror', e => console.log('ERR', e.message, e.stack));
await p.goto('http://127.0.0.1:8787/'); await p.waitForTimeout(600);
await p.evaluate(() => { localStorage.clear(); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.loadProgress(); });
for (const id of ['kingpin','collapse']) {
await p.evaluate(async (id) => { const { CHAPTERS } = await import('./js/campaign.js'); for (let ci = 0; ci < CHAPTERS.length; ci++) { const si = CHAPTERS[ci].steps.findIndex(s => s[0] === 'boss' && s[1] === id); if (si >= 0) { app.cur = { ci, si }; app.startStep(ci, si); return; } } }, id);
await p.waitForTimeout(3200);
await p.evaluate(() => { const B = app.scene.boss; B.hp = 1; B.inv = 0; B.st = B.id==='kingpin'?'dizzy':B.st; B.core = 3; B.hit('punch', B.id==='kingpin'?'sal':'core'); });
for (let i=0;i<10;i++){ await p.waitForTimeout(1000); console.log(id, i, await p.evaluate(() => app.scene && app.scene.constructor.name)); }
}
await b.close();
