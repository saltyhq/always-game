// Brewhaha: the basement comedy club (procedural pixel art shared by the cutscene and the Open Mic mini-game).
import { drawText } from './font.js';
const fr = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
// opts: { floorY, stageX, stageW, neonX }
export function drawClub(g, VW, VH, t, o = {}) {
  const ny = o.neonY ?? 40, floorY = o.floorY ?? VH - 34, stageX = o.stageX ?? VW / 2, stageW = o.stageW ?? 120, neonX = o.neonX ?? VW - 70;
  // brick wall
  fr(g, '#5e2a26', 0, 0, VW, floorY);
  for (let y = 22, r = 0; y < floorY; y += 6, r++) { fr(g, '#47201d', 0, y, VW, 1); for (let x = (r % 2) * 7; x < VW; x += 14) fr(g, '#47201d', x, y + 1, 1, 5); }
  for (let i = 0; i < 40; i++) { const x = (i * 97) % VW, y = 26 + ((i * 53) % Math.max(10, floorY - 30)); fr(g, '#6e342e', x, y, 6, 2); }
  // low ceiling, pipes, bulbs
  fr(g, '#1e141c', 0, 0, VW, 20); fr(g, '#2e2028', 0, 18, VW, 3);
  fr(g, '#6a6a78', 0, 8, VW, 4); fr(g, '#8a8a98', 0, 8, VW, 1); for (let x = 30; x < VW; x += 64) fr(g, '#4a4a58', x, 6, 5, 8);
  for (const bx of [VW * 0.15, VW * 0.85]) { fr(g, '#2a2a2a', bx, 20, 1, 10); fr(g, '#ffe8a0', bx - 2, 30, 5, 5); g.globalAlpha = 0.12; g.fillStyle = '#ffe8a0'; g.beginPath(); g.arc(bx, 33, 22, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }
  // neon sign with a little mug
  const fl = Math.sin(t * 13) > 0.97 ? 0.35 : 1;
  g.globalAlpha = 0.2 * fl; g.fillStyle = '#ff8a3a'; g.beginPath(); g.ellipse(neonX, ny, 50, 16, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
  fr(g, '#1a0e10', neonX - 42, ny - 10, 84, 20);
  drawText(g, 'BREWHAHA', neonX + 6, ny - 4, fl > 0.5 ? '#ffb05a' : '#7a4a2a', { align: 'center', outline: '#6a2a0a' });
  const mx = neonX - 36; fr(g, fl > 0.5 ? '#ffd75e' : '#6a5a2a', mx, ny - 5, 6, 9); fr(g, '#ffffff', mx, ny - 7, 6, 3); fr(g, fl > 0.5 ? '#ffd75e' : '#6a5a2a', mx + 6, ny - 3, 2, 4);
  fr(g, '#ff7ac0', neonX - 40, ny + 8, 80, 1);
  // chalkboard
  const cbx = o.boardX ?? 18; fr(g, '#5a3a22', cbx - 2, floorY - 64, 40, 30); fr(g, '#2a3a2e', cbx, floorY - 62, 36, 26);
  drawText(g, 'OPEN', cbx + 18, floorY - 59, '#f4efe6', { align: 'center' }); drawText(g, 'MIC!', cbx + 18, floorY - 49, '#ffd75e', { align: 'center' });
  // curtain behind stage
  const sx0 = stageX - stageW / 2; fr(g, '#8a1e2e', sx0 + 6, 22, stageW - 12, floorY - 32); for (let x = sx0 + 10; x < sx0 + stageW - 8; x += 8) fr(g, '#6a1424', x, 22, 2, floorY - 32);
  fr(g, '#b8303e', sx0 + 4, 22, stageW - 8, 4);
  // spotlight cones
  g.globalAlpha = 0.13; g.fillStyle = '#fff1c8';
  for (const k of [-1, 1]) { g.beginPath(); g.moveTo(stageX + k * 30 - 3, 20); g.lineTo(stageX + k * 30 + 3, 20); g.lineTo(stageX + k * 6 + 26, floorY - 10); g.lineTo(stageX + k * 6 - 26, floorY - 10); g.fill(); }
  g.globalAlpha = 1; for (const k of [-1, 1]) fr(g, '#3a3a44', stageX + k * 30 - 4, 18, 8, 5);
  // stage platform
  fr(g, '#6a4228', sx0, floorY - 10, stageW, 10); fr(g, '#8a5a36', sx0, floorY - 10, stageW, 2); for (let x = sx0; x < sx0 + stageW; x += 16) fr(g, '#4a2e1c', x, floorY - 8, 1, 8);
  // mic stand
  for (const mx of (o.mics || [stageX])) { fr(g, '#2a2a30', mx - 5, floorY - 11, 10, 2); fr(g, '#4a4a54', mx, floorY - 34, 1, 23); fr(g, '#2a2a30', mx - 2, floorY - 38, 4, 5); fr(g, '#8a8a98', mx - 1, floorY - 38, 2, 1); }
  // floor
  fr(g, '#2a1e22', 0, floorY, VW, VH - floorY); for (let x = 0; x < VW; x += 20) fr(g, '#241a1e', x, floorY, 1, VH - floorY); fr(g, '#3e2a2e', 0, floorY, VW, 1);
  return { floorY, stageX, stageTop: floorY - 10 };
}
const AUD = [['#f2c29b', '#3a2a2a', '#5a7aa8'], ['#c08a5a', '#1a1a1a', '#c84a5a'], ['#f6cfae', '#e8c040', '#4a9a5a'], ['#8a5a3a', '#2a1a1a', '#e8b33a'], ['#f0c8a0', '#a8a8b8', '#7a5aa8'], ['#d09a74', '#6b3f24', '#2f9c95']];
// a tiny audience member (cute round head + shoulders); state: 'laugh' | 'heckle' | 'idle' | 'sleep'
export function drawFan(g, x, y, i, t, state) {
  const [sk, hair, shirt] = AUD[i % AUD.length]; const bob = state === 'laugh' ? Math.round(Math.abs(Math.sin(t * 14 + i)) * 2) : 0; y -= bob;
  fr(g, '#1a1220', x - 9, y - 1, 18, 10); fr(g, shirt, x - 8, y, 16, 9);
  fr(g, '#1a1220', x - 6, y - 13, 12, 13); fr(g, sk, x - 5, y - 12, 10, 11); fr(g, hair, x - 5, y - 13, 10, 4);
  if (state === 'laugh') { fr(g, '#1a1220', x - 3, y - 7, 2, 1); fr(g, '#1a1220', x + 1, y - 7, 2, 1); fr(g, '#8a2a3a', x - 2, y - 5, 4, 2); }
  else if (state === 'heckle') { fr(g, '#1a1220', x - 3, y - 8, 2, 1); fr(g, '#1a1220', x + 1, y - 8, 2, 1); fr(g, '#1a1220', x - 3, y - 9, 2, 1); fr(g, '#1a1220', x + 2, y - 9, 1, 1); fr(g, '#1a1220', x - 1, y - 5, 3, 2); }
  else if (state === 'sleep') { fr(g, '#1a1220', x - 3, y - 7, 2, 1); fr(g, '#1a1220', x + 1, y - 7, 2, 1); }
  else { fr(g, '#1a1220', x - 3, y - 8, 1, 2); fr(g, '#1a1220', x + 2, y - 8, 1, 2); fr(g, '#1a1220', x - 1, y - 5, 2, 1); }
}
export function drawTable(g, x, y) { fr(g, '#1a1220', x - 8, y - 1, 16, 4); fr(g, '#4a2e1c', x - 7, y, 14, 2); fr(g, '#3a2418', x - 1, y + 2, 2, 8); fr(g, '#ffb03a', x - 3, y - 5, 3, 4); fr(g, '#fff6e0', x - 3, y - 6, 3, 1); }
