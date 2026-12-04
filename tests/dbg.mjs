import { webkit, devices } from 'playwright';
const b = await webkit.launch(); const p = await (await b.newContext({ ...devices['iPhone 15 Pro Max'] })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:8787/'); await p.waitForTimeout(800);
await p.screenshot({ path: 'screenshots/phone-portrait-rotate.png' }); console.log(await p.evaluate(() => JSON.stringify({ portrait: app.portrait, mtp: navigator.maxTouchPoints, ots: 'ontouchstart' in window, w: innerWidth, h: innerHeight, VW: app.VW, VH: app.VH })), errs);
await b.close();
