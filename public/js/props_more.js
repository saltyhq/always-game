// ~125 themed props, drawn bottom-up from the ground line (x = left, y = ground). Merged into PROPS in art.js.
const P = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const INK = '#1a1220';
const post = (g, x, y, h, c = '#6a5a4a') => P(g, c, x, y - h, 2, h);
const board = (g, x, y, w, h, c, e = INK) => { P(g, e, x - 1, y - 1, w + 2, h + 2); P(g, c, x, y, w, h); };
const lines = (g, x, y, w, n, c) => { for (let i = 0; i < n; i++) P(g, c, x, y + i * 2, w - (i % 2) * 3, 1); };
const pot = (g, x, y, c = '#c8603a') => { P(g, c, x, y - 5, 8, 5); P(g, '#e8804a', x - 1, y - 6, 10, 2); P(g, '#8a3a24', x + 1, y - 1, 6, 1); };
const M = {};
// ---------- city / deli street
M.newsbox = (g, x, y, r) => { const c = r.pick(['#2a6ad8', '#d83a3a', '#e8b030']); P(g, c, x, y - 12, 8, 10); P(g, '#e8f0ff', x + 1, y - 10, 6, 3); P(g, '#3a3a44', x + 1, y - 2, 1, 2); P(g, '#3a3a44', x + 6, y - 2, 1, 2); };
M.payphone = (g, x, y) => { post(g, x + 3, y, 6, '#5a5a66'); P(g, '#3a7ac8', x, y - 20, 8, 14); P(g, '#c8d8e8', x + 1, y - 18, 6, 4); P(g, INK, x + 2, y - 12, 4, 4); P(g, '#ffd75e', x + 1, y - 21, 6, 1); };
M.meter = (g, x, y) => { post(g, x + 2, y, 10, '#6a6a76'); P(g, '#8a8a96', x, y - 16, 6, 7); P(g, '#c8f0c8', x + 1, y - 15, 4, 2); P(g, '#e84a3a', x + 2, y - 12, 2, 1); };
M.bikerack = (g, x, y) => { for (let i = 0; i < 3; i++) { P(g, '#7a7a86', x + i * 5, y - 7, 1, 7); P(g, '#7a7a86', x + i * 5 + 3, y - 7, 1, 7); P(g, '#7a7a86', x + i * 5, y - 8, 4, 1); } };
M.bike = (g, x, y, r) => { const c = r.pick(['#e85a7a', '#3aa8c8', '#e8b030']); for (const wx of [x, x + 10]) { P(g, INK, wx, y - 6, 6, 6); P(g, '#c8c8d0', wx + 1, y - 5, 4, 4); P(g, INK, wx + 2, y - 4, 2, 2); } P(g, c, x + 3, y - 7, 10, 1); P(g, c, x + 6, y - 9, 1, 3); P(g, c, x + 12, y - 9, 1, 3); P(g, INK, x + 5, y - 10, 3, 1); P(g, INK, x + 11, y - 10, 3, 1); };
M.dumpster = (g, x, y) => { P(g, '#2a6a4a', x, y - 12, 22, 10); P(g, '#3a8a5a', x, y - 12, 22, 2); P(g, '#1a4a34', x - 1, y - 14, 24, 2); P(g, INK, x + 2, y - 2, 3, 2); P(g, INK, x + 17, y - 2, 3, 2); P(g, '#e8e0c8', x + 8, y - 9, 6, 3); };
M.trashbags = (g, x, y) => { P(g, '#2a2a34', x, y - 6, 8, 6); P(g, '#3a3a48', x + 6, y - 8, 7, 8); P(g, '#4a4a5a', x + 7, y - 7, 2, 1); P(g, '#ffd75e', x + 3, y - 7, 2, 1); P(g, '#ffd75e', x + 9, y - 9, 2, 1); };
M.cart = (g, x, y) => { P(g, '#9aa0b0', x, y - 11, 14, 1); for (let i = 0; i < 4; i++) P(g, '#9aa0b0', x + 1 + i * 4, y - 11, 1, 7); P(g, '#9aa0b0', x + 1, y - 5, 13, 1); P(g, '#9aa0b0', x - 2, y - 13, 3, 1); P(g, INK, x + 2, y - 2, 2, 2); P(g, INK, x + 11, y - 2, 2, 2); };
M.milkcrates = (g, x, y, r) => { const n = 1 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const c = ['#e85a3a', '#3a7ad8', '#e8c030'][i % 3]; P(g, c, x, y - 7 * (i + 1), 10, 7); P(g, INK, x + 2, y - 7 * (i + 1) + 2, 2, 3); P(g, INK, x + 6, y - 7 * (i + 1) + 2, 2, 3); } };
M.onionsack = (g, x, y) => { P(g, '#c8a070', x, y - 9, 10, 9); P(g, '#a8804a', x + 2, y - 11, 6, 2); P(g, '#e8d0e8', x + 2, y - 6, 2, 2); P(g, '#e8d0e8', x + 6, y - 4, 2, 2); P(g, '#9ae86a', x + 4, y - 13, 1, 2); };
M.icechest = (g, x, y) => { P(g, '#e8f4ff', x, y - 12, 14, 12); P(g, '#7ab8e8', x, y - 12, 14, 3); P(g, '#2a5aa8', x + 2, y - 8, 10, 3); P(g, '#ffffff', x + 3, y - 7, 2, 1); P(g, '#ffffff', x + 7, y - 7, 2, 1); };
M.lottosign = (g, x, y) => { post(g, x + 5, y, 4); board(g, x, y - 16, 12, 12, '#ffd75e'); P(g, '#e84a3a', x + 2, y - 14, 8, 2); P(g, '#2a6ad8', x + 3, y - 10, 2, 2); P(g, '#2a6ad8', x + 7, y - 10, 2, 2); };
M.atm = (g, x, y) => { P(g, '#5a6a7a', x, y - 18, 12, 18); P(g, '#2a3a2a', x + 2, y - 15, 8, 5); P(g, '#7aff9a', x + 3, y - 14, 4, 1); P(g, '#c8c8d0', x + 3, y - 8, 6, 3); P(g, INK, x + 4, y - 4, 4, 1); };
M.busstop = (g, x, y) => { post(g, x + 1, y, 22, '#7a7a86'); P(g, '#2a6ad8', x - 2, y - 26, 8, 6); P(g, '#ffffff', x, y - 24, 4, 2); };
M.trafficlight = (g, x, y, r) => { post(g, x + 3, y, 18, '#3a3a44'); P(g, '#2a2a30', x + 1, y - 30, 6, 13); const on = Math.floor(r() * 3); ['#e84a3a', '#ffd75e', '#5ae86a'].forEach((c, i) => P(g, i === on ? c : '#4a4a4a', x + 2, y - 29 + i * 4, 4, 3)); };
M.manhole = (g, x, y) => { P(g, '#3a3a44', x, y - 1, 10, 1); P(g, '#5a5a66', x + 2, y - 1, 6, 1); };
M.steam = (g, x, y, r) => { P(g, '#3a3a44', x, y - 1, 8, 1); for (let i = 0; i < 4; i++) P(g, 'rgba(230,230,240,0.5)', x + 2 + Math.round(Math.sin(i * 1.7) * 2), y - 4 - i * 4, 4, 3); };
M.graffiti = (g, x, y, r) => { board(g, x, y - 16, 20, 14, '#8a5a4a', '#6a3a2a'); const c = r.pick(['#ff5ab8', '#5ae8ff', '#ffe05a']); P(g, c, x + 2, y - 12, 4, 6); P(g, c, x + 7, y - 13, 3, 8); P(g, c, x + 12, y - 11, 5, 4); P(g, '#ffffff', x + 3, y - 6, 12, 1); };
M.awning = (g, x, y, r) => { const c = r.pick(['#d83a3a', '#2a8a5a', '#3a6ad8']); post(g, x, y, 18, '#5a4a3a'); post(g, x + 22, y, 18, '#5a4a3a'); for (let i = 0; i < 6; i++) P(g, i % 2 ? '#fff6e0' : c, x + i * 4, y - 22, 4, 5); P(g, c, x, y - 17, 24, 1); };
M.fruitstand = (g, x, y) => { P(g, '#8a5a3a', x, y - 8, 20, 8); P(g, '#e84a3a', x + 1, y - 10, 4, 2); P(g, '#ffd75e', x + 6, y - 10, 4, 2); P(g, '#5ac84a', x + 11, y - 10, 4, 2); P(g, '#e88a2a', x + 15, y - 10, 4, 2); P(g, '#fff6e0', x + 4, y - 5, 12, 2); };
M.stoop = (g, x, y) => { for (let i = 0; i < 3; i++) P(g, '#a8907a', x + i * 3, y - 3 * (i + 1), 18 - i * 6, 3); P(g, '#5a4a3a', x + 16, y - 14, 1, 14); };
M.cardboardbed = (g, x, y) => { P(g, '#c8a070', x, y - 3, 20, 3); P(g, '#5a7a9a', x + 3, y - 6, 14, 3); P(g, '#7a9aba', x + 4, y - 6, 4, 1); P(g, '#e8d0a0', x + 15, y - 8, 4, 3); };
M.pigeonbox = (g, x, y) => { P(g, '#8a6a4a', x, y - 10, 12, 10); P(g, INK, x + 4, y - 7, 4, 4); P(g, '#8a8aa8', x + 1, y - 13, 5, 3); P(g, '#ffd75e', x + 5, y - 12, 1, 1); };
// ---------- office (Brookstone Team Realty)
M.watercooler = (g, x, y) => { P(g, '#e8e8f0', x, y - 12, 8, 12); P(g, '#8ac8ff', x + 1, y - 20, 6, 8); P(g, '#c8e8ff', x + 2, y - 19, 1, 6); P(g, '#3a7ad8', x + 2, y - 8, 2, 1); };
M.filecab = (g, x, y) => { P(g, '#8a90a0', x, y - 20, 10, 20); for (let i = 0; i < 3; i++) { P(g, '#6a7080', x + 1, y - 19 + i * 6, 8, 5); P(g, '#c8c8d0', x + 4, y - 17 + i * 6, 2, 1); } };
M.copier = (g, x, y) => { P(g, '#c8c8d0', x, y - 14, 18, 14); P(g, '#5a5a66', x + 2, y - 16, 14, 2); P(g, '#7aff9a', x + 13, y - 11, 2, 1); P(g, '#ffffff', x + 3, y - 6, 9, 2); P(g, '#e84a3a', x + 14, y - 8, 2, 2); };
M.officechair = (g, x, y) => { P(g, '#2a2a34', x + 1, y - 16, 8, 8); P(g, '#2a2a34', x, y - 8, 10, 2); post(g, x + 4, y - 2, 4, '#5a5a66'); P(g, '#5a5a66', x, y - 2, 10, 1); };
M.officeplant = (g, x, y, r) => { pot(g, x, y, '#e8e8f0'); const dead = r() < 0.5; P(g, dead ? '#a89a6a' : '#3a8a4a', x + 1, y - 14, 3, 8); P(g, dead ? '#8a7a4a' : '#5aa85a', x + 4, y - 16, 3, 10); P(g, dead ? '#a89a6a' : '#3a8a4a', x + 6, y - 12, 2, 6); };
M.poster = (g, x, y, r) => { const w = r.pick(['TEAM', 'EXCEL', 'SYNERGY']); board(g, x, y - 22, 16, 14, '#1a2a4a', '#ffd75e'); P(g, '#e8b030', x + 3, y - 19, 10, 5); P(g, '#ffffff', x + 2, y - 12, 12, 1); P(g, '#ffffff', x + 4, y - 10, 8, 1); if (w === 'SYNERGY') P(g, '#e84a3a', x + 6, y - 18, 4, 3); };
M.whiteboard = (g, x, y) => { post(g, x + 2, y, 8, '#8a8a96'); post(g, x + 18, y, 8, '#8a8a96'); board(g, x, y - 22, 22, 14, '#ffffff', '#8a8a96'); P(g, '#3a7ad8', x + 2, y - 19, 8, 1); P(g, '#e84a3a', x + 4, y - 15, 14, 1); P(g, '#e84a3a', x + 15, y - 18, 2, 4); };
M.coffeemaker = (g, x, y) => { P(g, '#8a6a4a', x, y - 4, 14, 4); P(g, INK, x + 3, y - 14, 8, 10); P(g, '#5a3a2a', x + 4, y - 8, 6, 3); P(g, '#e84a3a', x + 9, y - 13, 1, 1); };
M.trophy = (g, x, y) => { P(g, '#8a5a3a', x, y - 4, 10, 4); P(g, '#ffd75e', x + 2, y - 12, 6, 6); P(g, '#ffd75e', x + 4, y - 6, 2, 2); P(g, '#fff6c0', x + 3, y - 11, 1, 3); P(g, '#ffd75e', x, y - 11, 2, 3); P(g, '#ffd75e', x + 8, y - 11, 2, 3); };
M.cubicle = (g, x, y) => { P(g, '#7a8a9a', x, y - 16, 28, 16); P(g, '#5a6a7a', x, y - 16, 28, 2); P(g, '#fff6a0', x + 4, y - 12, 4, 4); P(g, '#ffb0c8', x + 10, y - 11, 4, 4); };
M.soldsign = (g, x, y) => { post(g, x + 1, y, 16, '#ffffff'); P(g, '#ffffff', x + 1, y - 16, 14, 1); board(g, x + 3, y - 14, 12, 8, '#c2453b'); P(g, '#ffffff', x + 4, y - 12, 10, 1); P(g, '#ffffff', x + 4, y - 9, 6, 1); board(g, x + 3, y - 5, 12, 3, '#ffd75e'); };
// ---------- New Orleans
M.gaslamp = (g, x, y) => { post(g, x + 3, y, 22, '#2a2a30'); P(g, '#2a2a30', x, y - 30, 8, 2); P(g, '#ffb85a', x + 1, y - 28, 6, 6); P(g, '#fff0a0', x + 2, y - 27, 4, 3); P(g, '#2a2a30', x + 2, y - 32, 4, 2); };
M.ironrail = (g, x, y) => { P(g, '#1a1a22', x, y - 10, 24, 1); P(g, '#1a1a22', x, y - 1, 24, 1); for (let i = 0; i < 6; i++) { P(g, '#1a1a22', x + i * 4, y - 10, 1, 10); P(g, '#1a1a22', x + i * 4 + 1, y - 6, 2, 2); } };
M.beads = (g, x, y) => { P(g, '#1a1a22', x, y - 10, 24, 1); ['#a83ad8', '#3ac85a', '#ffd75e'].forEach((c, i) => { for (let k = 0; k < 8; k++) P(g, c, x + 2 + k * 2 + i * 3, y - 9 + Math.round(Math.sin(k / 1.3) * 2) + i, 1, 1); }); };
M.fleurpost = (g, x, y) => { post(g, x + 3, y, 12, '#2a2a30'); P(g, '#ffd75e', x + 3, y - 20, 2, 6); P(g, '#ffd75e', x, y - 17, 3, 2); P(g, '#ffd75e', x + 5, y - 17, 3, 2); P(g, '#ffd75e', x + 1, y - 14, 6, 1); };
M.pralinecart = (g, x, y) => { P(g, '#e8d0a0', x, y - 12, 18, 8); P(g, '#c84a5a', x - 1, y - 16, 20, 3); for (let i = 0; i < 4; i++) P(g, '#a8703a', x + 2 + i * 4, y - 11, 3, 2); P(g, INK, x + 2, y - 4, 4, 4); P(g, INK, x + 12, y - 4, 4, 4); };
M.tuba = (g, x, y) => { P(g, '#5a3a2a', x + 2, y - 8, 10, 8); P(g, '#ffd75e', x + 3, y - 18, 8, 9); P(g, '#ffe8a0', x + 1, y - 22, 12, 4); P(g, '#c8a03a', x + 5, y - 15, 3, 3); };
M.magnolia = (g, x, y) => { P(g, '#2a5a3a', x, y - 12, 16, 12); P(g, '#3a7a4a', x + 2, y - 14, 12, 4); for (let i = 0; i < 4; i++) P(g, '#fff6e0', x + 2 + i * 3, y - 11 + (i % 2) * 4, 2, 2); };
M.beignetbox = (g, x, y) => { P(g, '#ffffff', x, y - 6, 10, 6); P(g, '#2a6a4a', x, y - 6, 10, 1); P(g, '#e8c890', x + 2, y - 8, 6, 2); P(g, '#ffffff', x + 3, y - 9, 4, 1); };
M.streetcarstop = (g, x, y) => { post(g, x + 2, y, 20, '#2a5a3a'); board(g, x - 1, y - 26, 8, 8, '#3aa85a'); P(g, '#fff6e0', x + 1, y - 24, 4, 1); P(g, '#fff6e0', x + 1, y - 22, 4, 1); };
M.voodooshop = (g, x, y) => { board(g, x, y - 18, 16, 16, '#4a2a5a'); P(g, '#ffd75e', x + 3, y - 15, 10, 2); P(g, '#a83ad8', x + 5, y - 11, 6, 6); P(g, '#fff6e0', x + 7, y - 10, 2, 2); };
M.jazzsign = (g, x, y) => { post(g, x + 7, y, 6); board(g, x, y - 18, 16, 10, '#1a1a2a', '#ff5ab8'); P(g, '#5ae8ff', x + 2, y - 16, 2, 6); P(g, '#5ae8ff', x + 5, y - 13, 3, 3); P(g, '#5ae8ff', x + 10, y - 16, 4, 2); };
M.riverboatbell = (g, x, y) => { post(g, x + 4, y, 14, '#5a4a3a'); P(g, '#5a4a3a', x, y - 16, 10, 2); P(g, '#ffd75e', x + 2, y - 14, 6, 5); P(g, '#c8a03a', x + 4, y - 9, 2, 1); };
M.footballfoam = (g, x, y) => { post(g, x + 3, y, 6); P(g, '#ffd75e', x, y - 16, 8, 10); P(g, '#ffd75e', x + 2, y - 20, 3, 4); P(g, INK, x + 2, y - 12, 4, 1); };
M.tailgate = (g, x, y) => { P(g, '#c8b080', x, y - 8, 18, 2); post(g, x + 1, y, 6, '#8a6a4a'); post(g, x + 15, y, 6, '#8a6a4a'); P(g, '#e84a3a', x + 3, y - 11, 3, 3); P(g, '#ffd75e', x + 8, y - 10, 4, 2); P(g, '#2a2a30', x + 13, y - 12, 3, 4); };
// ---------- Vermont
M.mapletap = (g, x, y) => { P(g, '#6a4a2a', x + 2, y - 26, 8, 26); P(g, '#8a6a4a', x + 3, y - 26, 2, 26); P(g, '#c8c8d0', x + 10, y - 14, 5, 6); P(g, '#5a5a66', x + 9, y - 15, 2, 1); };
M.woodpile = (g, x, y) => { for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { P(g, '#8a5a36', x + i * 6 + r * 3, y - 5 - r * 5, 6, 5); P(g, '#d8b088', x + i * 6 + r * 3 + 2, y - 4 - r * 5, 2, 2); } };
M.stumpaxe = (g, x, y) => { P(g, '#7a5a3a', x, y - 7, 12, 7); P(g, '#c8a070', x + 1, y - 7, 10, 2); P(g, '#5a3a2a', x + 7, y - 15, 1, 9); P(g, '#c8c8d0', x + 5, y - 15, 5, 3); };
M.snowman = (g, x, y) => { P(g, '#ffffff', x, y - 8, 10, 8); P(g, '#ffffff', x + 2, y - 14, 6, 6); P(g, INK, x + 3, y - 12, 1, 1); P(g, INK, x + 6, y - 12, 1, 1); P(g, '#ff8a2a', x + 4, y - 11, 3, 1); P(g, '#c84a5a', x + 1, y - 9, 8, 1); P(g, '#6a5e50', x + 2, y - 16, 6, 2); };
M.sled = (g, x, y) => { P(g, '#c84a3a', x, y - 4, 16, 2); P(g, '#8a8a96', x, y - 2, 18, 1); P(g, '#8a8a96', x + 17, y - 4, 1, 3); };
M.birch = (g, x, y) => { P(g, '#f4f0e8', x + 2, y - 30, 4, 30); for (let i = 0; i < 6; i++) P(g, INK, x + 2 + (i % 2) * 2, y - 28 + i * 5, 2, 1); P(g, '#e8b030', x - 2, y - 36, 12, 8); P(g, '#d88a2a', x, y - 38, 8, 4); };
M.pumpkin = (g, x, y) => { P(g, '#e8802a', x, y - 7, 10, 7); P(g, '#c8601a', x + 3, y - 7, 1, 7); P(g, '#c8601a', x + 6, y - 7, 1, 7); P(g, '#5a7a3a', x + 4, y - 9, 2, 2); };
M.haybale = (g, x, y) => { P(g, '#e8c870', x, y - 10, 16, 10); P(g, '#c8a850', x, y - 6, 16, 1); P(g, '#c8a850', x + 5, y - 10, 1, 10); P(g, '#fff0a0', x + 2, y - 9, 2, 1); };
M.lanternpost = (g, x, y) => { post(g, x + 3, y, 14, '#5a4a3a'); P(g, '#5a4a3a', x + 3, y - 15, 6, 1); P(g, '#ffb85a', x + 7, y - 14, 4, 5); P(g, '#fff0a0', x + 8, y - 13, 2, 2); };
M.mooseSign = (g, x, y) => { post(g, x + 7, y, 8); board(g, x + 1, y - 22, 14, 13, '#ffd75e'); P(g, INK, x + 4, y - 16, 7, 3); P(g, INK, x + 9, y - 19, 2, 3); P(g, INK, x + 5, y - 13, 1, 3); P(g, INK, x + 9, y - 13, 1, 3); };
M.icicles = (g, x, y) => { P(g, '#7a5a3a', x, y - 22, 20, 2); for (let i = 0; i < 6; i++) P(g, '#c8e8ff', x + 1 + i * 3, y - 20, 1, 2 + (i * 7) % 5); };
M.syrupjar = (g, x, y) => { P(g, '#c8781a', x + 1, y - 8, 6, 8); P(g, '#e8a040', x + 2, y - 7, 2, 4); P(g, '#e8e0c8', x + 2, y - 10, 4, 2); };
// ---------- desert road
M.saguaro = (g, x, y) => { P(g, '#3a8a4a', x + 4, y - 30, 6, 30); P(g, '#3a8a4a', x, y - 20, 4, 3); P(g, '#3a8a4a', x, y - 26, 3, 6); P(g, '#3a8a4a', x + 10, y - 16, 4, 3); P(g, '#3a8a4a', x + 11, y - 22, 3, 6); P(g, '#5aa85a', x + 5, y - 29, 1, 26); P(g, '#ff8ab8', x + 6, y - 32, 2, 2); };
M.barrelcactus = (g, x, y) => { P(g, '#4a9a4a', x, y - 8, 10, 8); P(g, '#2a6a3a', x + 3, y - 8, 1, 8); P(g, '#2a6a3a', x + 6, y - 8, 1, 8); P(g, '#ffd75e', x + 3, y - 10, 4, 2); };
M.pricklypear = (g, x, y) => { P(g, '#5aa85a', x + 2, y - 8, 6, 8); P(g, '#5aa85a', x, y - 14, 5, 6); P(g, '#5aa85a', x + 6, y - 15, 5, 7); P(g, '#e84a8a', x + 1, y - 15, 2, 1); P(g, '#e84a8a', x + 8, y - 16, 2, 1); };
M.tumbleweed = (g, x, y) => { P(g, '#a8804a', x + 1, y - 9, 8, 8); P(g, '#c8a070', x, y - 7, 10, 4); P(g, '#7a5a2a', x + 3, y - 7, 1, 4); P(g, '#7a5a2a', x + 6, y - 6, 2, 1); };
M.cowskull = (g, x, y) => { P(g, '#f4efe6', x + 3, y - 5, 6, 5); P(g, '#f4efe6', x, y - 7, 3, 2); P(g, '#f4efe6', x + 9, y - 7, 3, 2); P(g, INK, x + 4, y - 4, 1, 1); P(g, INK, x + 7, y - 4, 1, 1); };
M.motelsign = (g, x, y) => { post(g, x + 8, y, 14, '#5a5a66'); board(g, x, y - 30, 18, 14, '#2a8ac8', '#ff5ab8'); P(g, '#fff6e0', x + 2, y - 27, 14, 2); P(g, '#ff5ab8', x + 2, y - 22, 9, 2); P(g, '#ffd75e', x + 13, y - 23, 3, 3); };
M.gaspump = (g, x, y) => { P(g, '#e84a3a', x, y - 18, 10, 18); P(g, '#fff6e0', x + 2, y - 15, 6, 4); P(g, INK, x + 3, y - 14, 4, 1); P(g, INK, x + 10, y - 12, 2, 8); P(g, '#5a5a66', x - 1, y - 19, 12, 2); };
M.milemarker = (g, x, y, r) => { P(g, '#2a8a4a', x, y - 14, 6, 10); post(g, x + 2, y, 4, '#8a8a96'); P(g, '#ffffff', x + 1, y - 12, 4, 1); P(g, '#ffffff', x + 1, y - 9, 4, 3); };
M.billboard = (g, x, y, r) => { post(g, x + 4, y, 10, '#5a4a3a'); post(g, x + 24, y, 10, '#5a4a3a'); board(g, x, y - 26, 30, 16, r.pick(['#ffd75e', '#5ae8ff', '#ff8ab8'])); P(g, INK, x + 3, y - 23, 12, 2); P(g, INK, x + 3, y - 19, 18, 1); P(g, '#e84a3a', x + 20, y - 24, 7, 7); };
M.oildrum = (g, x, y) => { P(g, '#3a6ad8', x, y - 12, 9, 12); P(g, '#2a4aa8', x, y - 9, 9, 1); P(g, '#2a4aa8', x, y - 4, 9, 1); P(g, '#5a8ae8', x + 2, y - 11, 1, 9); };
M.windpump = (g, x, y) => { P(g, '#8a8a96', x + 5, y - 34, 2, 34); P(g, '#8a8a96', x + 2, y - 10, 1, 10); P(g, '#8a8a96', x + 10, y - 10, 1, 10); for (let i = 0; i < 6; i++) P(g, '#c8c8d0', x + 6 + Math.round(Math.cos(i) * 5), y - 36 + Math.round(Math.sin(i) * 5), 2, 2); P(g, '#c84a3a', x + 7, y - 36, 6, 2); };
M.picnictable = (g, x, y) => { P(g, '#a8703a', x, y - 9, 20, 2); P(g, '#8a5a2a', x + 2, y - 7, 2, 7); P(g, '#8a5a2a', x + 16, y - 7, 2, 7); P(g, '#a8703a', x - 2, y - 4, 24, 1); P(g, '#e84a3a', x + 6, y - 11, 6, 2); P(g, '#fff6e0', x + 7, y - 11, 1, 2); };
M.roadcone2 = (g, x, y) => { P(g, '#ff8a2a', x + 2, y - 9, 3, 8); P(g, '#ffffff', x + 2, y - 6, 3, 1); P(g, '#ff8a2a', x, y - 1, 7, 1); };
M.armadillo = (g, x, y) => { P(g, '#a8988a', x + 2, y - 5, 10, 4); P(g, '#8a7a6a', x + 4, y - 5, 1, 4); P(g, '#8a7a6a', x + 7, y - 5, 1, 4); P(g, '#a8988a', x + 11, y - 4, 3, 2); P(g, '#a8988a', x, y - 3, 2, 1); };
// ---------- coast
M.lifeguard = (g, x, y) => { P(g, '#f4efe6', x + 2, y - 10, 2, 10); P(g, '#f4efe6', x + 14, y - 10, 2, 10); P(g, '#e84a3a', x, y - 20, 18, 10); P(g, '#ffffff', x + 3, y - 18, 12, 3); P(g, '#ffd75e', x - 1, y - 22, 20, 2); };
M.umbrella = (g, x, y, r) => { const c = r.pick(['#ff5a7a', '#5ac8e8', '#ffd75e']); post(g, x + 8, y, 16, '#f4efe6'); for (let i = 0; i < 4; i++) P(g, i % 2 ? '#ffffff' : c, x + i * 4, y - 20 + Math.abs(i - 1.5) | 0, 4, 4); P(g, c, x + 2, y - 22, 12, 2); };
M.surfboard = (g, x, y, r) => { const c = r.pick(['#ffd75e', '#ff8ab8', '#5ae8ff']); P(g, c, x + 1, y - 24, 6, 24); P(g, c, x + 2, y - 26, 4, 2); P(g, '#ffffff', x + 3, y - 22, 2, 18); };
M.buoy = (g, x, y) => { P(g, '#e84a3a', x, y - 10, 10, 10); P(g, '#ffffff', x, y - 6, 10, 2); P(g, '#5a5a66', x + 4, y - 14, 2, 4); };
M.anchor = (g, x, y) => { P(g, '#5a5a66', x + 5, y - 18, 2, 16); P(g, '#5a5a66', x + 2, y - 15, 8, 1); P(g, '#5a5a66', x, y - 4, 12, 2); P(g, '#5a5a66', x, y - 7, 2, 3); P(g, '#5a5a66', x + 10, y - 7, 2, 3); P(g, '#5a5a66', x + 4, y - 20, 4, 2); };
M.lobstertrap = (g, x, y) => { P(g, '#8a6a4a', x, y - 9, 16, 9); for (let i = 0; i < 4; i++) P(g, '#5a4a3a', x + 1 + i * 4, y - 9, 1, 9); P(g, '#e84a3a', x + 6, y - 5, 4, 2); };
M.driftwood = (g, x, y) => { P(g, '#b8a890', x, y - 3, 22, 3); P(g, '#d8c8b0', x + 3, y - 3, 12, 1); P(g, '#b8a890', x + 16, y - 6, 2, 3); };
M.shells = (g, x, y) => { P(g, '#ffd0d8', x, y - 3, 4, 3); P(g, '#f4efe6', x + 6, y - 2, 3, 2); P(g, '#ffb88a', x + 11, y - 3, 3, 3); };
M.ropecoil = (g, x, y) => { P(g, '#c8a070', x, y - 4, 12, 4); P(g, '#a8804a', x + 2, y - 3, 8, 1); P(g, '#c8a070', x + 3, y - 6, 6, 2); };
M.tidepool = (g, x, y) => { P(g, '#7a7a86', x, y - 4, 18, 4); P(g, '#5ab8e8', x + 2, y - 3, 14, 2); P(g, '#ff5a7a', x + 5, y - 4, 2, 1); P(g, '#ffd75e', x + 11, y - 4, 2, 1); };
M.pierpost = (g, x, y) => { P(g, '#6a5a4a', x, y - 14, 4, 14); P(g, '#8a7a6a', x + 1, y - 14, 1, 14); P(g, '#ffffff', x, y - 15, 4, 1); };
M.seagullpost = (g, x, y) => { P(g, '#6a5a4a', x + 2, y - 12, 4, 12); P(g, '#ffffff', x + 1, y - 16, 6, 4); P(g, '#8a8aa8', x, y - 15, 2, 2); P(g, '#ffd75e', x + 7, y - 15, 2, 1); };
// ---------- dog park / Sarah's dog sitting
M.dogbowl = (g, x, y) => { P(g, '#3a8ae8', x, y - 3, 8, 3); P(g, '#8ac8ff', x + 1, y - 3, 6, 1); };
M.tennisball = (g, x, y) => { P(g, '#d8f040', x, y - 3, 3, 3); P(g, '#ffffff', x + 1, y - 2, 1, 1); };
M.frisbee = (g, x, y) => { P(g, '#ff5a7a', x, y - 2, 8, 2); P(g, '#ff8aa8', x + 2, y - 2, 4, 1); };
M.doghouse = (g, x, y) => { P(g, '#c84a3a', x, y - 12, 18, 12); for (let i = 0; i < 6; i++) P(g, '#8a3a2a', x - 1 + i, y - 13 - i, 20 - i * 2, 1); P(g, INK, x + 6, y - 8, 6, 8); P(g, '#ffd75e', x + 7, y - 11, 4, 1); };
M.agilityhoop = (g, x, y) => { post(g, x, y, 14, '#c8c8d0'); post(g, x + 14, y, 14, '#c8c8d0'); for (let i = 0; i < 10; i++) P(g, i % 2 ? '#ffd75e' : '#3a8ae8', x + 2 + Math.round(5 + Math.cos(i / 1.6) * 5), y - 10 + Math.round(Math.sin(i / 1.6) * 5), 2, 2); };
M.weavepoles = (g, x, y) => { for (let i = 0; i < 5; i++) { P(g, i % 2 ? '#e84a3a' : '#ffffff', x + i * 4, y - 12, 1, 12); } P(g, '#5a5a66', x, y - 1, 18, 1); };
M.pupstation = (g, x, y) => { post(g, x + 3, y, 14, '#2a8a4a'); board(g, x, y - 22, 8, 8, '#5ac85a'); P(g, '#ffffff', x + 2, y - 20, 4, 4); P(g, INK, x + 3, y - 19, 2, 2); };
M.bone = (g, x, y) => { P(g, '#f4efe6', x + 2, y - 2, 6, 2); P(g, '#f4efe6', x, y - 3, 2, 2); P(g, '#f4efe6', x, y - 1, 2, 1); P(g, '#f4efe6', x + 8, y - 3, 2, 2); P(g, '#f4efe6', x + 8, y - 1, 2, 1); };
M.leashhook = (g, x, y) => { post(g, x + 2, y, 14, '#5a4a3a'); P(g, '#d83a3a', x + 4, y - 12, 1, 6); P(g, '#3a8ae8', x + 5, y - 11, 1, 7); };
// ---------- stairwell / apartment
M.radiator = (g, x, y) => { P(g, '#c8c0b0', x, y - 10, 16, 10); for (let i = 0; i < 5; i++) P(g, '#a8a090', x + 1 + i * 3, y - 10, 1, 10); P(g, '#8a8070', x + 15, y - 12, 2, 2); };
M.mailslots = (g, x, y) => { P(g, '#a8803a', x, y - 22, 16, 12); for (let i = 0; i < 6; i++) P(g, INK, x + 1 + (i % 3) * 5, y - 21 + Math.floor(i / 3) * 6, 4, 2); };
M.welcomemat = (g, x, y) => { P(g, '#c8a070', x, y - 1, 16, 1); P(g, '#9ae86a', x + 3, y - 1, 10, 1); };
M.umbrellastand = (g, x, y) => { P(g, '#5a5a66', x, y - 8, 6, 8); P(g, '#e84a3a', x + 1, y - 14, 1, 6); P(g, '#3a8ae8', x + 4, y - 15, 1, 7); };
M.fireext = (g, x, y) => { P(g, '#e84a3a', x, y - 10, 5, 10); P(g, INK, x + 1, y - 12, 3, 2); P(g, INK, x + 4, y - 11, 2, 1); };
M.lightbulb = (g, x, y) => { P(g, '#3a3a44', x + 3, y - 34, 1, 8); P(g, '#fff1a8', x + 2, y - 26, 3, 3); };
M.potplant2 = (g, x, y) => { pot(g, x, y); P(g, '#5aa85a', x + 1, y - 12, 2, 6); P(g, '#3a8a4a', x + 4, y - 14, 2, 8); P(g, '#5aa85a', x + 6, y - 11, 2, 5); };
M.cactuspot = (g, x, y) => { pot(g, x, y, '#5a8ac8'); P(g, '#4a9a4a', x + 3, y - 14, 3, 8); P(g, '#4a9a4a', x + 1, y - 11, 2, 2); P(g, '#ff8ab8', x + 4, y - 15, 1, 1); };
// ---------- station / separate ways
M.luggage = (g, x, y, r) => { const c = r.pick(['#c84a3a', '#3a6ad8', '#8a5a3a']); P(g, c, x, y - 12, 10, 12); P(g, INK, x + 3, y - 14, 4, 2); P(g, '#ffd75e', x + 1, y - 7, 8, 1); };
M.departures = (g, x, y) => { post(g, x + 9, y, 10, '#5a5a66'); board(g, x, y - 26, 20, 14, '#1a1a2a'); for (let i = 0; i < 4; i++) P(g, '#ffb85a', x + 2, y - 24 + i * 3, 12 - (i % 2) * 4, 1); };
M.clockpost = (g, x, y) => { post(g, x + 4, y, 20, '#2a2a30'); P(g, '#fff6e0', x, y - 28, 10, 10); P(g, INK, x + 4, y - 26, 1, 4); P(g, INK, x + 5, y - 23, 3, 1); };
M.phonebooth = (g, x, y) => { P(g, '#c84a3a', x, y - 28, 12, 28); P(g, '#c8e0ff', x + 2, y - 24, 8, 16); P(g, '#fff6e0', x + 2, y - 27, 8, 2); };
// ---------- ruins / overgrown
M.rustsign = (g, x, y) => { post(g, x + 5, y, 10, '#7a4a2a'); board(g, x, y - 20, 12, 10, '#a8603a', '#5a3a2a'); P(g, '#4a8a3a', x, y - 12, 4, 3); P(g, '#4a8a3a', x + 9, y - 19, 3, 2); };
M.statue = (g, x, y) => { P(g, '#8a8a8a', x, y - 4, 14, 4); P(g, '#a8a8a8', x + 3, y - 18, 8, 14); P(g, '#a8a8a8', x + 5, y - 22, 4, 4); P(g, '#4a8a3a', x + 2, y - 10, 3, 6); P(g, '#5aa84a', x + 9, y - 16, 3, 5); };
M.vinebooth = (g, x, y) => { M.phonebooth(g, x, y); for (let i = 0; i < 8; i++) P(g, '#3a8a3a', x + (i * 5) % 12, y - 4 - i * 3, 3, 3); };
M.overcart = (g, x, y) => { M.cart(g, x, y); P(g, '#4a9a3a', x + 2, y - 15, 10, 5); P(g, '#ffd75e', x + 5, y - 16, 2, 2); };
M.tv = (g, x, y) => { P(g, '#5a4a3a', x, y - 12, 14, 12); P(g, '#3a4a4a', x + 2, y - 10, 9, 8); P(g, '#c8e8e8', x + 4, y - 9, 2, 6); P(g, '#4a8a3a', x + 10, y - 14, 3, 4); };
M.tireswing = (g, x, y) => { P(g, '#5a4a3a', x + 5, y - 34, 1, 22); P(g, INK, x + 1, y - 12, 9, 8); P(g, '#3a3a44', x + 3, y - 10, 5, 4); };
M.birdhouse = (g, x, y) => { post(g, x + 4, y, 14); P(g, '#e8b030', x + 1, y - 22, 8, 8); P(g, '#c84a3a', x, y - 24, 10, 2); P(g, INK, x + 4, y - 19, 2, 2); };
M.mossrock = (g, x, y) => { P(g, '#7a7a86', x, y - 6, 12, 6); P(g, '#5aa84a', x + 1, y - 7, 8, 2); P(g, '#8ac86a', x + 3, y - 7, 3, 1); };
M.fern = (g, x, y) => { for (let i = 0; i < 5; i++) P(g, i % 2 ? '#3a8a4a' : '#5aa85a', x + i * 2, y - 6 - (i % 3) * 2, 2, 6 + (i % 3) * 2); };
M.deerfawn = (g, x, y) => { P(g, '#c8884a', x + 2, y - 8, 8, 4); P(g, '#c8884a', x + 9, y - 12, 3, 5); P(g, '#c8884a', x + 2, y - 4, 1, 4); P(g, '#c8884a', x + 8, y - 4, 1, 4); P(g, '#fff6e0', x + 4, y - 7, 1, 1); P(g, '#fff6e0', x + 6, y - 7, 1, 1); };
// ---------- valley / the cottage garden
M.tomatocage = (g, x, y) => { P(g, '#8a8a96', x + 1, y - 16, 1, 16); P(g, '#8a8a96', x + 9, y - 16, 1, 16); P(g, '#8a8a96', x + 1, y - 10, 9, 1); P(g, '#4a8a3a', x + 2, y - 15, 7, 13); P(g, '#e8402a', x + 3, y - 10, 3, 3); P(g, '#e8402a', x + 6, y - 6, 3, 3); P(g, '#ff7a5a', x + 3, y - 10, 1, 1); };
M.scarecrow = (g, x, y) => { post(g, x + 7, y, 26); P(g, '#5a4a3a', x, y - 20, 16, 2); P(g, '#c84a3a', x + 4, y - 22, 8, 10); P(g, '#e8d0a0', x + 5, y - 28, 6, 6); P(g, '#6e5e50', x + 4, y - 30, 8, 2); P(g, '#e8c870', x, y - 19, 2, 3); P(g, '#e8c870', x + 14, y - 19, 2, 3); };
M.wheelbarrow = (g, x, y) => { P(g, '#3a8a5a', x + 2, y - 8, 12, 5); P(g, INK, x, y - 4, 4, 4); P(g, '#5a4a3a', x + 13, y - 6, 6, 1); P(g, '#c8a070', x + 3, y - 10, 10, 2); };
M.wateringcan = (g, x, y) => { P(g, '#5ab8e8', x + 2, y - 7, 8, 7); P(g, '#5ab8e8', x + 10, y - 8, 4, 1); P(g, '#3a8ac8', x + 4, y - 9, 4, 2); };
M.beehive = (g, x, y) => { post(g, x + 2, y, 4, '#8a6a4a'); post(g, x + 10, y, 4, '#8a6a4a'); P(g, '#f4efe6', x, y - 16, 14, 12); P(g, '#e8b030', x, y - 12, 14, 1); P(g, '#c84a3a', x - 1, y - 18, 16, 2); P(g, '#ffcf3a', x + 15, y - 14, 2, 2); };
M.clothesline = (g, x, y) => { post(g, x, y, 22); post(g, x + 30, y, 22); P(g, '#c8c8d0', x, y - 22, 32, 1); P(g, '#ff8ab8', x + 4, y - 21, 6, 8); P(g, '#5ae8ff', x + 13, y - 21, 6, 6); P(g, '#ffd75e', x + 22, y - 21, 5, 9); };
M.coop = (g, x, y) => { P(g, '#c8884a', x, y - 14, 18, 14); P(g, '#8a3a2a', x - 1, y - 16, 20, 2); P(g, INK, x + 7, y - 7, 4, 7); P(g, '#ffffff', x + 18, y - 4, 4, 4); P(g, '#e84a3a', x + 20, y - 6, 2, 2); };
M.gnome = (g, x, y) => { P(g, '#3a6ad8', x + 1, y - 6, 6, 6); P(g, '#f6cfae', x + 2, y - 9, 4, 3); P(g, '#ffffff', x + 2, y - 7, 4, 2); P(g, '#e84a3a', x + 2, y - 13, 4, 4); P(g, '#e84a3a', x + 3, y - 15, 2, 2); };
M.potatobasket = (g, x, y) => { P(g, '#a8703a', x, y - 7, 14, 7); P(g, '#8a5a2a', x, y - 4, 14, 1); for (let i = 0; i < 4; i++) P(g, '#c8a070', x + 1 + i * 3, y - 9 + (i % 2), 3, 3); };
M.garden_bench = (g, x, y) => { P(g, '#8a5a3a', x, y - 7, 20, 2); P(g, '#8a5a3a', x, y - 12, 20, 2); P(g, '#6a3a2a', x + 2, y - 5, 2, 5); P(g, '#6a3a2a', x + 16, y - 5, 2, 5); P(g, '#c84a5a', x + 6, y - 9, 8, 2); };
M.mailboxwood = (g, x, y) => { post(g, x + 4, y, 12, '#8a6a4a'); P(g, '#c84a3a', x, y - 18, 12, 6); P(g, '#e84a3a', x + 11, y - 20, 1, 4); };
M.flowerbox = (g, x, y) => { P(g, '#8a5a3a', x, y - 5, 18, 5); for (let i = 0; i < 6; i++) P(g, ['#ff5a7a', '#ffd75e', '#ffffff'][i % 3], x + 1 + i * 3, y - 8, 2, 2); P(g, '#4a8a3a', x + 1, y - 6, 16, 1); };
M.lanternstring = (g, x, y) => { post(g, x, y, 26); post(g, x + 34, y, 26); for (let i = 0; i < 8; i++) { const yy = y - 26 + Math.round(Math.sin(i / 7 * Math.PI) * 5); P(g, '#5a4a3a', x + 2 + i * 4, yy, 4, 1); P(g, ['#ffd75e', '#ff8ab8', '#8ae8ff'][i % 3], x + 3 + i * 4, yy + 1, 2, 2); } };
// ---------- park / cloud nine / misc
M.pingpongtable = (g, x, y) => { P(g, '#2a6a4a', x, y - 10, 24, 2); P(g, '#ffffff', x + 11, y - 13, 2, 3); P(g, '#ffffff', x, y - 10, 24, 1); P(g, '#5a5a66', x + 2, y - 8, 1, 8); P(g, '#5a5a66', x + 21, y - 8, 1, 8); };
M.lawnchair = (g, x, y) => { P(g, '#5ae8ff', x + 2, y - 10, 8, 6); P(g, '#ffffff', x + 2, y - 8, 8, 1); P(g, '#c8c8d0', x, y - 4, 12, 1); P(g, '#c8c8d0', x + 1, y - 3, 1, 3); P(g, '#c8c8d0', x + 10, y - 3, 1, 3); };
M.cooler = (g, x, y) => { P(g, '#e84a3a', x, y - 8, 14, 8); P(g, '#ffffff', x, y - 9, 14, 2); P(g, '#ffffff', x + 4, y - 11, 6, 1); };
M.jukebox = (g, x, y) => { P(g, '#c84a8a', x, y - 22, 14, 22); P(g, '#ffd75e', x + 2, y - 20, 10, 6); P(g, '#5ae8ff', x + 2, y - 12, 10, 1); P(g, '#5ae8ff', x + 2, y - 9, 10, 1); P(g, '#ff8a2a', x + 3, y - 5, 8, 2); };
M.cuerack = (g, x, y) => { P(g, '#6a3a2a', x, y - 26, 14, 2); P(g, '#6a3a2a', x, y - 4, 14, 2); for (let i = 0; i < 4; i++) { P(g, '#d8b088', x + 2 + i * 3, y - 24, 1, 20); P(g, '#3a7ad8', x + 2 + i * 3, y - 25, 1, 1); } };
M.chalkcube = (g, x, y) => { P(g, '#3a7ad8', x, y - 3, 3, 3); P(g, '#8ab8ff', x, y - 3, 1, 1); };
M.pinata = (g, x, y) => { P(g, '#5a4a3a', x + 6, y - 34, 1, 8); P(g, '#ff5ab8', x + 2, y - 26, 10, 6); P(g, '#ffd75e', x + 2, y - 24, 10, 1); P(g, '#5ae8ff', x + 10, y - 28, 3, 3); P(g, '#ff5ab8', x + 3, y - 20, 1, 3); P(g, '#ff5ab8', x + 9, y - 20, 1, 3); };
M.papelpicado = (g, x, y) => { post(g, x, y, 24); post(g, x + 30, y, 24); for (let i = 0; i < 7; i++) P(g, ['#ff5ab8', '#ffd75e', '#5ae8ff', '#5ae86a'][i % 4], x + 2 + i * 4, y - 23, 3, 4); };
export const MORE_PROPS = M;
// extra scatter per background (added on top of the tileset pool)
export const DECOR_BG = {
  park: ['dogbowl', 'tennisball', 'frisbee', 'pupstation', 'lawnchair', 'birdhouse'],
  dusk: ['busstop', 'payphone', 'newsbox', 'bikerack', 'meter', 'jukebox'],
  parknight: ['bike', 'lanternpost', 'tennisball', 'birdhouse', 'cooler'],
  rooftop: ['lawnchair', 'cooler', 'pigeonbox', 'steam', 'lanternstring', 'potplant2'],
  cloud9: ['lawnchair', 'pinata', 'cooler'],
  munchies: ['papelpicado', 'pinata', 'fruitstand', 'awning', 'cactuspot'],
  alley: ['dumpster', 'trashbags', 'graffiti', 'steam', 'manhole', 'cart', 'milkcrates', 'fireext'],
  docks: ['anchor', 'ropecoil', 'lobstertrap', 'pierpost', 'oildrum', 'buoy'],
  quarry: ['oildrum', 'roadcone2', 'mossrock', 'woodpile'],
  cave: ['mossrock', 'fern'],
  station: ['luggage', 'departures', 'clockpost', 'phonebooth', 'newsbox', 'bikerack'],
  storm: ['milemarker', 'rustsign', 'tumbleweed'],
  dawnroad: ['milemarker', 'billboard', 'gaspump', 'roadcone2', 'mailboxwood'],
  ruins: ['rustsign', 'statue', 'vinebooth', 'overcart', 'tv', 'tireswing', 'mossrock', 'fern', 'deerfawn'],
  flood: ['rustsign', 'tv', 'overcart', 'mossrock'],
  wild: ['fern', 'mossrock', 'deerfawn', 'birdhouse', 'lanternpost'],
  valley: ['tomatocage', 'scarecrow', 'wheelbarrow', 'wateringcan', 'beehive', 'clothesline', 'coop', 'gnome', 'potatobasket', 'garden_bench', 'flowerbox', 'lanternstring'],
  nola: ['gaslamp', 'ironrail', 'beads', 'fleurpost', 'pralinecart', 'tuba', 'beignetbox', 'voodooshop', 'jazzsign', 'magnolia'],
  stadium: ['footballfoam', 'tailgate', 'cooler', 'beads', 'trashbags', 'busstop'],
  river: ['riverboatbell', 'gaslamp', 'ropecoil', 'pierpost', 'anchor', 'magnolia'],
  garden: ['magnolia', 'streetcarstop', 'gaslamp', 'ironrail', 'beignetbox', 'flowerbox'],
  vtwoods: ['mapletap', 'woodpile', 'stumpaxe', 'birch', 'pumpkin', 'haybale', 'mooseSign', 'syrupjar', 'fern'],
  vtsnow: ['snowman', 'sled', 'birch', 'woodpile', 'icicles', 'lanternpost', 'mooseSign'],
  vtnight: ['lanternpost', 'woodpile', 'snowman', 'stumpaxe'],
  stairwell: ['radiator', 'mailslots', 'welcomemat', 'umbrellastand', 'fireext', 'lightbulb', 'potplant2', 'cactuspot', 'onionsack'],
  delinight: ['newsbox', 'payphone', 'lottosign', 'atm', 'onionsack', 'milkcrates', 'icechest', 'trashbags', 'cardboardbed', 'steam', 'stoop', 'awning', 'cart'],
  office: ['watercooler', 'filecab', 'copier', 'officechair', 'officeplant', 'poster', 'whiteboard', 'coffeemaker', 'trophy', 'cubicle', 'soldsign'],
  desert: ['saguaro', 'barrelcactus', 'pricklypear', 'tumbleweed', 'cowskull', 'motelsign', 'gaspump', 'milemarker', 'billboard', 'oildrum', 'windpump', 'picnictable', 'armadillo'],
  coast: ['lifeguard', 'umbrella', 'surfboard', 'buoy', 'anchor', 'lobstertrap', 'driftwood', 'shells', 'ropecoil', 'tidepool', 'pierpost', 'seagullpost'],
  climb: ['mossrock', 'fern', 'ropecoil'],
};
