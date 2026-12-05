// Phone checks: on-screen controls after a touch, multi-touch move+jump, and the portrait rotate prompt.
import { webkit, devices } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const errs = [];
const ctx = await b.newContext({ ...devices['iPhone XR landscape'] }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
await p.goto(url); await p.waitForTimeout(600);
await p.evaluate(async () => { const { CHAPTERS } = await import('./js/campaign.js'); app.mode = 'solo'; app.chars = ['james', 'sarah']; app.layoutControls(); app.startStep(0, CHAPTERS[0].steps.findIndex(s => s[1] === '1-1')); }); await p.waitForTimeout(800);
const vp = p.viewportSize();
// press on left half (stick) and drag right, using CDP-less touch via dispatching TouchEvents
const touch = async (type, pts) => p.evaluate(([type, pts]) => { const el = document.getElementById('screen'); const ev = new Event(type, { bubbles: true, cancelable: true }); const list = pts.map(pt => ({ identifier: pt.id, clientX: pt.x, clientY: pt.y })); Object.defineProperty(ev, 'changedTouches', { value: list }); Object.defineProperty(ev, 'touches', { value: type === 'touchend' ? [] : list }); el.dispatchEvent(ev); }, [type, pts]);
const x0 = await p.evaluate(() => app.scene.players[0].x);
await touch('touchstart', [{ id: 1, x: 120, y: vp.height - 90 }]); await touch('touchmove', [{ id: 1, x: 170, y: vp.height - 90 }]); await p.waitForTimeout(900);
const x1 = await p.evaluate(() => app.scene.players[0].x);
// jump with A button while holding stick
const A = await p.evaluate(() => { const b = app.layoutControls().find(b => b.id === 'A'); const c = document.getElementById('screen').getBoundingClientRect(); const k = c.width / app.VW; return { x: c.left + b.x * k, y: c.top + b.y * k }; });
const y0 = await p.evaluate(() => app.scene.players[0].y);
await touch('touchstart', [{ id: 2, x: A.x, y: A.y }]); await p.waitForTimeout(200);
const y1 = await p.evaluate(() => app.scene.players[0].y);
await p.screenshot({ path: 'screenshots/phone-controls-xr.png' });
await touch('touchend', [{ id: 1, x: 170, y: vp.height - 90 }, { id: 2, x: A.x, y: A.y }]);
console.log('stick moved hero', Math.round(x0), '->', Math.round(x1), '| A jump dy', Math.round(y0 - y1));
const scrolled = await p.evaluate(() => [window.scrollX, window.scrollY, document.documentElement.scrollHeight <= innerHeight + 1]); console.log('no page scroll:', JSON.stringify(scrolled));
const ctx2 = await b.newContext({ ...devices['iPhone 15 Pro Max'] }); const p2 = await ctx2.newPage(); await p2.goto(url); await p2.waitForTimeout(700); await p2.screenshot({ path: 'screenshots/phone-portrait-rotate.png' });
console.log('ERRORS:', errs.join('\n') || 'none'); await b.close();
