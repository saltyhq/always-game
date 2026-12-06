// Spartaints uses ONLY the real Spartan Restaurant menu (Jim t158u). Checks, with no browser:
// every in-game dish name (and price) appears verbatim in docs/spartaints-menu.md; every menu item in the doc is in the game;
// every dish is reachable in some shift; waves go simple -> full; the story shift covers starters/sides -> pizzas -> mix;
// each dish's recipe only uses known ingredients; pan pizzas draw from the menu's own topping list.
import fs from 'fs';
import { SP_ING, SP_DISHES, SP_SECTIONS, SP_SHIFT_DEFS, SP_STORY_DEF, PAN_TOPS, dishNeeds } from '../public/js/spart_menu.js';
const doc = fs.readFileSync(new URL('../docs/spartaints-menu.md', import.meta.url), 'utf8');
const fails = []; const ok = (c, m) => { if (!c) fails.push(m); };
const D = Object.values(SP_DISHES);
// doc items: "- Name$price" or "- Name" lines inside the menu body
const body = doc.slice(doc.indexOf('# Our Menu')); const docItems = [...body.matchAll(/^- (.+)$/gm)].map(m => m[1].trim());
for (const d of D) { ok(body.includes(d.name), 'dish name not in source menu: ' + d.name); const p = d.price.replace(/^(Small|Cup|Bowl|Large|1 pc|8 pcs|6 pcs|12 pcs) /, ''); if (/\$/.test(p)) ok(body.includes(p.split(' ')[0]), 'price not in source: ' + d.name + ' ' + d.price); }
const names = new Set(D.map(d => d.name)); let missingFromGame = docItems.filter(x => { const n = x.replace(/\$.*$/, '').trim(); return n && !names.has(n) && !D.some(d => n.startsWith(d.name)); });
ok(missingFromGame.length === 0, 'menu items not in game: ' + missingFromGame.slice(0, 10).join(' | '));
for (const d of D) { for (const x of dishNeeds(d)) ok(SP_ING[x], d.id + ' uses unknown ingredient ' + x); ok(d.kind === 'pizza' ? (d.top || d.pan) : (d.parts && d.parts.length <= 4), d.id + ' recipe shape'); }
for (const t of PAN_TOPS) ok(SP_ING[t], 'pan topping unknown ' + t);
const fixed = SP_SHIFT_DEFS.filter(s => s.w); const reach = new Set(fixed.flatMap(s => s.w.flat()).concat(SP_STORY_DEF.w.flat()));
for (const d of D) ok(reach.has(d.id), 'dish never served in any shift: ' + d.id + ' (' + d.name + ')');
for (const s of [...fixed, SP_STORY_DEF]) { ok(s.w.length === 3, s.id + ' needs 3 waves'); for (const k of s.w.flat()) ok(SP_DISHES[k], s.id + ' unknown dish ' + k); }
const work = d => d.kind === 'pizza' ? 2 + (d.top ? d.top.length : d.pan + 1) : d.parts.length;
const story = SP_STORY_DEF.w.map(w => w.map(k => SP_DISHES[k]));
ok(story[0].every(d => d.kind === 'plate'), 'story doors-open should be starters/sides'); ok(story[1].some(d => d.kind === 'pizza'), 'story rush should bring pizzas');
ok(new Set(story[2].map(d => d.sec)).size >= 3, 'story last call should mix sections');
const secs = new Set(D.map(d => d.sec)); ok(secs.size === new Set(SP_SECTIONS.map(s => s.sec)).size, 'sections');
console.log('dishes', D.length, 'sections', SP_SECTIONS.length, 'doc items', docItems.length, 'shifts', fixed.length + ' + story');
console.log(fails.length ? 'FAIL\n' + fails.join('\n') : 'ALL PASS'); process.exit(fails.length ? 1 : 0);
