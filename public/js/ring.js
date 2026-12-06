// THE FRENCH MARKET RING, now a build (Jim's minis push): Miss Evie makes it while you wait, in four steps across both phones:
// the BAND, the SETTING, the CHARM, the ENGRAVING. Each phone taps an option; when both phones pick the SAME one it locks in and
// the ring on the tray grows that part. "It only counts if you both like it." Still yields the m419 keepsake + the chosen charm.
import { Audio } from './audio.js';
import { drawText, textWidth } from './font.js';
import { clamp } from './util.js';
import { JEWEL_CHARMS } from './caps.js';

export const RING_STAGES = [
  { k: 'band', title: 'THE BAND', evie: 'Band first. Gold, silver, or rose?', opts: [{ id: 'gold', name: 'GOLD', col: '#e8c878', hi: '#fff0b0' }, { id: 'silver', name: 'SILVER', col: '#c8ccd8', hi: '#ffffff' }, { id: 'rose', name: 'ROSE', col: '#e8a890', hi: '#ffd8c8' }] },
  { k: 'set', title: 'THE SETTING', evie: 'Now, how does it hold the charm?', opts: [{ id: 'round', name: 'ROUND' }, { id: 'heart', name: 'HEART' }, { id: 'twist', name: 'TWIST' }] },
  { k: 'charm', title: 'THE CHARM', evie: 'The charm. This is the one she\'ll fidget with.', opts: JEWEL_CHARMS.map(c => ({ id: c.id, name: { cat: 'CAT', star: 'STAR', moon: 'MOON', nine: 'NINE' }[c.id] })) },
  { k: 'eng', title: 'THE ENGRAVING', evie: 'Last thing. What goes on the inside?', opts: [{ id: 'always', name: 'ALWAYS.' }, { id: 'js', name: 'J + S' }, { id: 'loser', name: 'LOSER BUYS' }, { id: 'oomf', name: 'OOMF' }] },
];
const BAND_LOCK = { gold: 'Gold. Classic. Like your taste in pool cues.', silver: 'Silver. It will catch every streetlight.', rose: 'Rose gold. Oh, she has taste.' };
const LOCK = ['', 'Good choice. It will not snag on anything. Probably.', 'Ooh. That one has a story.', 'Done. Nobody else gets to read that one.'];
const SPLIT = ['One ring. Two opinions. I love it.', 'I can wait. I make rings. I am patient.', 'Same one, both of you. That is the rule.'];
const BAND_WORD = { gold: 'gold', silver: 'silver', rose: 'rose gold' }, SET_WORD = { round: 'a round setting', heart: 'a little heart setting', twist: 'a twisted setting' }, ENG_WORD = { always: 'Always.', js: 'J + S', loser: 'LOSER BUYS', oomf: 'OOMF' };

export function makeRing(Duo, H) {
  const { box, disc, INK, CREAM, GOLD } = H;
  return class RingBuild extends Duo {
    init() { this.st = 0; this.pick = [null, null]; this.chosen = []; this.lockT = 0; this.splitT = 0; this.say = RING_STAGES[0].evie; this.sayT = 3; this.grow = 0; this.charms = JEWEL_CHARMS; this.charm = null; }
    get S() { return RING_STAGES[Math.min(this.st, RING_STAGES.length - 1)]; }
    cards() { const n = this.S.opts.length, VW = this.VW, VH = this.VH, x0 = Math.round(VW * 0.36), w = Math.min(64, Math.floor((VW * 0.6 - (n - 1) * 6) / n)), h = 46, y = Math.round(VH * 0.44);
      return this.S.opts.map((o, i) => ({ x: x0 + i * (w + 6), y, w, h })); }
    local(inp) {
      const ev = [], me = this.me; if (this.lockT > 0 || this.st >= RING_STAGES.length) return { n: 0, ev };
      for (const p of inp.presses || []) this.cards().forEach((c, i) => { if (p.x >= c.x - 3 && p.x <= c.x + c.w + 3 && p.y >= c.y - 6 && p.y <= c.y + c.h + 6) ev.push('p:' + this.st + ':' + i); });
      if (!ev.length && inp.n && !(inp.presses || []).length) { const th = this.pick[this.them]; ev.push('p:' + this.st + ':' + (th != null ? th : this.pick[me] == null ? 0 : (this.pick[me] + 1) % this.S.opts.length)); } // keyboard: agree with them, else pick/cycle
      return { n: ev.length, ev };
    }
    ai(dt) {
      const th = this.them, mine = this.pick[this.me]; this.aiT = (this.aiT || 0) + dt; if (this.lockT > 0) { this.aiT = 0; return { ev: [] }; }
      if (mine != null && this.pick[th] !== mine && this.aiT > 0.6) { this.aiT = 0; return { ev: ['p:' + this.st + ':' + mine] }; } // agree with you
      if (mine == null && this.pick[th] == null && this.aiT > 2.4) { this.aiT = 0; return { ev: ['p:' + this.st + ':' + ((this.st * 2 + 1) % this.S.opts.length)] }; } // or suggest one
      return { ev: [] };
    }
    sim(dt, ins) {
      if (this.st >= RING_STAGES.length) return;
      if (this.lockT > 0) { this.lockT -= dt; if (this.lockT <= 0) this.next(); return; }
      for (let i = 0; i < 2; i++) for (const e of (ins[i] && ins[i].ev) || []) {
        if (typeof e !== 'string') continue; let n = null;
        if (e.startsWith('p:')) { const [, s, k] = e.split(':'); if (+s !== this.st) continue; n = +k; } else if (e.startsWith('pick:') && this.S.k === 'charm') n = +e.slice(5); // legacy
        if (n == null || !(n >= 0 && n < this.S.opts.length) || this.pick[i] === n) continue;
        this.pick[i] = n; Audio.sfx('select');
      }
      if (this.pick[0] != null && this.pick[0] === this.pick[1]) { this.lockT = 0.9; this.chosen[this.st] = this.S.opts[this.pick[0]].id; this.say = this.st === 0 ? BAND_LOCK[this.chosen[0]] : LOCK[this.st]; this.sayT = 1.6; this.splitT = 0; Audio.sfx('chime1', 1 + this.st * 0.08, 0.5); Audio.sfx('confirm'); }
      else if (this.pick[0] != null && this.pick[1] != null) { this.splitT += dt; if (this.splitT > 2.2) { this.splitT = -3; this.say = SPLIT[this.st % SPLIT.length]; this.sayT = 2; } }
      if (this.pt > 75) for (; this.st < RING_STAGES.length;) { this.chosen[this.st] = this.chosen[this.st] || this.S.opts[this.pick[0] ?? this.pick[1] ?? 0].id; this.st++; } // safety net
      if (this.st >= RING_STAGES.length) this.end();
    }
    next() { this.st++; this.pick = [null, null]; this.grow = 0; if (this.st < RING_STAGES.length) { this.say = this.S.evie; this.sayT = 2.6; } else this.end(); }
    end() {
      if (this.res || this.ended) return; this.ended = true; const [band, set, charm, eng] = this.chosen; const C = JEWEL_CHARMS.find(c => c.id === charm) || JEWEL_CHARMS[0]; this.charm = C.id;
      this.finish({ title: 'She has not taken it off since', text: 'Evie sets ' + C.name + ' on a slim ' + BAND_WORD[band] + ' band with ' + SET_WORD[set] + ', engraved inside: "' + ENG_WORD[eng] + '"' + (/[.!]$/.test(ENG_WORD[eng]) ? ' ' : '. ') + C.wish, score: 100, key: this.def.key, charm: C.id, ring: { band, set, charm: C.id, eng } });
    }
    after(dt) { if (this.sayT > 0) this.sayT -= dt; this.grow = Math.min(1, this.grow + dt * 3); if (!this.host && this.lockT > 0) this.lockT -= dt; }
    pack() { return [this.st, this.pick[0], this.pick[1], this.chosen.slice(), +this.lockT.toFixed(2), this.say, +this.sayT.toFixed(2)]; }
    unpack(d) { if (!d.length) return; const prevSt = this.st, prevC = this.chosen.length; [this.st, this.pick[0], this.pick[1], this.chosen, this.lockT, this.say, this.sayT] = d; if (this.st !== prevSt) this.grow = 0; if (this.chosen.length > prevC) { Audio.sfx('chime1', 1 + prevC * 0.08, 0.5); Audio.sfx('confirm'); } }
    // the ring as built so far: band colour, setting, charm, engraving (parts appear as they lock)
    drawRing(g, cx, cy, k, parts, preview) {
      const B = RING_STAGES[0].opts.find(o => o.id === parts[0]) || { col: '#6a5a7a', hi: '#8a7a9a' }, r = (n) => Math.round(n * k);
      const rx = r(16), ry = r(7), th = Math.max(2, r(2.5));
      for (let a = 0; a < 96; a++) { const t = a / 96 * Math.PI * 2, x = Math.round(cx + Math.cos(t) * rx), y = Math.round(cy + Math.sin(t) * ry); g.fillStyle = Math.sin(t) < -0.2 ? B.hi : B.col; g.fillRect(x - 1, y - 1, th, th); }
      if (!parts[0]) { g.globalAlpha = 0.5; drawText(g, '?', cx, cy - 3, CREAM, { align: 'center' }); g.globalAlpha = 1; }
      const top = cy - ry - 1, set = parts[1];
      if (set) { g.fillStyle = B.col;
        if (set === 'round') disc(g, cx, top - r(3), r(4), B.col);
        else if (set === 'heart') { disc(g, cx - r(2), top - r(4), r(2.4), B.col); disc(g, cx + r(2), top - r(4), r(2.4), B.col); for (let y = 0; y < r(5); y++) g.fillRect(cx - r(4.4) + y, top - r(4) + y, Math.max(1, r(8.8) - 2 * y), 1); }
        else { disc(g, cx - r(2.5), top - r(3), r(3), B.col); disc(g, cx + r(2.5), top - r(3), r(3), B.hi); }
      }
      const ch = parts[2]; if (ch) { const x = cx, y = top - r(set ? 11 : 6); this.charmGlyph(g, ch, x, y, k); }
      if (parts[3]) drawText(g, '"' + ENG_WORD[parts[3]] + '"', cx, cy + ry + r(3), '#e8d8b0', { align: 'center' });
    }
    charmGlyph(g, id, x, y, k) { const r = (n) => Math.max(1, Math.round(n * k));
      if (id === 'cat') { g.fillStyle = '#1a1622'; g.fillRect(x - r(3), y - r(2), r(6), r(5)); g.fillRect(x - r(3), y - r(4), r(2), r(2)); g.fillRect(x + r(1), y - r(4), r(2), r(2)); g.fillStyle = '#ffd84a'; g.fillRect(x - r(2), y, r(1), r(1)); g.fillRect(x + r(1), y, r(1), r(1)); }
      else if (id === 'star') { g.fillStyle = '#ffe070'; g.fillRect(x - r(1), y - r(4), r(2), r(8)); g.fillRect(x - r(4), y - r(1), r(8), r(2)); g.fillRect(x - r(2), y - r(2), r(4), r(4)); }
      else if (id === 'moon') { disc(g, x, y, r(4), '#e8e8f0'); disc(g, x + r(2), y - r(1), r(3.4), '#2a1e3a'); }
      else { disc(g, x, y, r(4), '#f0d040'); disc(g, x, y, r(2), '#fff6e0'); drawText(g, '9', x, y - 3, INK, { align: 'center' }); }
    }
    drawScene(g) {
      const VW = this.VW, VH = this.VH, s = this.safe, S = this.S, t = this.t;
      g.fillStyle = '#1e1628'; g.fillRect(0, 0, VW, VH); g.fillStyle = '#2a1e3a'; for (let x = 0; x < VW; x += 24) g.fillRect(x, 0, 12, VH); // striped awning light
      g.fillStyle = '#5a3a2a'; g.fillRect(0, Math.round(VH * 0.74), VW, VH); // stall counter
      // velvet tray with the ring being built
      const tx = Math.round(VW * 0.17), ty = Math.round(VH * 0.5), tw = Math.min(118, Math.round(VW * 0.28)), th = 70;
      box(g, tx - tw / 2, ty - th / 2, tw, th, '#3a1a2a', '#8a5a6a');
      const parts = this.chosen.slice(); const i0 = this.pick[this.me]; const prev = parts.length === this.st && i0 != null && this.st < RING_STAGES.length ? [...parts, S.opts[i0].id] : parts;
      const pop = this.lockT > 0 ? 1 + Math.sin(Math.min(1, (0.9 - this.lockT) / 0.3) * Math.PI) * 0.15 : 1;
      if (prev !== parts) { g.globalAlpha = 0.45 + 0.2 * Math.sin(t * 6); this.drawRing(g, tx, ty + 8, 1.6, prev, true); g.globalAlpha = 1; } else this.drawRing(g, tx, ty + 8, 1.6 * pop, parts);
      if (prev !== parts) this.drawRing(g, tx, ty + 8, 1.6, parts);
      // Miss Evie behind the tray, with her line
      const ev = this.app.npcSprites && this.app.npcSprites.evie; let headY = ty - th / 2 - 4;
      if (ev) { const set = this.sayT > 0 ? ev.talk : ev.idle, f = set[Math.floor(t * 5) % set.length]; headY = ty - th / 2 - f.height + 6; g.drawImage(f, Math.round(tx + tw / 2 - 14 - f.width / 2), headY); }
      // stage pips + title
      drawText(g, S.title, Math.round(VW * 0.66), s.t + 18, GOLD, { align: 'center', outline: INK });
      for (let k = 0; k < RING_STAGES.length; k++) { g.fillStyle = k < this.st ? GOLD : k === this.st ? CREAM : 'rgba(255,255,255,0.25)'; g.fillRect(Math.round(VW * 0.66 - 22 + k * 12), s.t + 30, 8, 3); }
      // the option cards
      this.cards().forEach((c, i) => {
        const o = S.opts[i], mine = this.pick[this.me] === i, theirs = this.pick[this.them] === i, both = mine && theirs;
        box(g, c.x, c.y, c.w, c.h, both ? '#3a4a28' : mine ? '#2a3a4a' : '#2a1e3a', both ? '#9aff7a' : mine ? GOLD : theirs ? '#7affd0' : '#4a3a66');
        const gx = c.x + c.w / 2, gy = c.y + 16;
        if (S.k === 'band') { const B = o; for (let a = 0; a < 48; a++) { const tt = a / 48 * Math.PI * 2; g.fillStyle = Math.sin(tt) < 0 ? B.hi : B.col; g.fillRect(Math.round(gx + Math.cos(tt) * 9), Math.round(gy + Math.sin(tt) * 4), 2, 2); } }
        else if (S.k === 'set') this.drawRing(g, gx, gy + 4, 0.7, [this.chosen[0], o.id]);
        else if (S.k === 'charm') this.charmGlyph(g, o.id, gx, gy - 1, 1.3);
        else { g.fillStyle = '#3a2a4a'; g.fillRect(c.x + 4, gy - 10, c.w - 8, 20); }
        const nm = o.name, col = S.k === 'eng' ? '#e8d8b0' : CREAM, ny = S.k === 'eng' ? gy - 3 : c.y + 26;
        if (textWidth(nm) > c.w - 6 && nm.includes(' ')) { const [a, ...rest] = nm.split(' '); drawText(g, a, gx, ny - 5, col, { align: 'center' }); drawText(g, rest.join(' '), gx, ny + 4, col, { align: 'center' }); } else drawText(g, nm, gx, ny, col, { align: 'center' });
        if (mine) drawText(g, 'YOU', gx, c.y + c.h - 10, GOLD, { align: 'center' });
        if (theirs) drawText(g, this.name(this.them).toUpperCase(), gx, c.y + c.h + (mine ? 3 : -10), '#7affd0', { align: 'center' });
      });
      const hint = this.lockT > 0 ? 'LOCKED IN' : this.pick[this.me] == null ? 'TAP ONE' : this.pick[this.them] == null ? 'WAITING ON ' + this.name(this.them).toUpperCase() : this.pick[this.them] !== this.pick[this.me] ? 'PICK THE SAME ONE' : '';
      if (hint) drawText(g, hint, Math.round(VW * 0.66), Math.round(VH * 0.44) - 13, this.lockT > 0 ? '#9aff7a' : '#c8b8d0', { align: 'center', outline: INK });
      if (this.sayT > 0 && this.say) this.bubble(g, this.say, Math.round(tx + tw / 2 - 2), headY + 2);
      this.hero(g, 0, this.lockT > 0 ? 'cheer' : 'idle', Math.round(VW * 0.46), VH - s.b - 6, false);
      this.hero(g, 1, this.lockT > 0 ? 'cheer' : 'idle', Math.round(VW * 0.86), VH - s.b - 6, true);
    }
    // Evie's line: a bubble to the RIGHT of her head (clear of the title and the HOLD button), tail pointing back at her
    bubble(g, text, left, top) {
      const maxW = Math.min(this.VW * 0.42, 190), words = text.split(' '), lines = []; let cur = '';
      for (const w of words) { const n = cur ? cur + ' ' + w : w; if (textWidth(n) > maxW - 12 && cur) { lines.push(cur); cur = w; } else cur = n; } lines.push(cur);
      const w = Math.max(...lines.map(l => textWidth(l))) + 12, h = lines.length * 9 + 6, x = Math.round(Math.min(left + 6, this.VW - 6 - w)), y = Math.round(Math.max(this.safe.t + 30, top));
      g.fillStyle = INK; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = '#fff6e0'; g.fillRect(x, y, w, h); g.fillRect(x - 4, y + 4, 4, 3); g.fillStyle = INK; g.fillRect(x - 5, y + 3, 1, 5);
      lines.forEach((l, k) => drawText(g, l, x + w / 2, y + 4 + k * 9, INK, { align: 'center' }));
    }
  };
}
