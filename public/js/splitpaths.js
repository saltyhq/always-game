// CHAPTER 8, SEPARATE WAYS: THE SPLIT SCREEN (Jim t161u-t166u). Their real present day, told quietly.
// The screen splits in two. James's half (top at first): his delivery route, a plain white box van, long days, a lot of
// doorsteps, trying to figure life out. Sarah's half: her life working out, shifts at Spartaints, her sister from the
// white condos, warm and bright. Each phone plays its OWN half (tap = hop / jump, hold = hurry, tap on the beat for the
// small moments). No co-op mechanics. The divider weaves; the lanes cross over and under; when their progress lines up
// the halves mirror and a ghost of the other passes through your lane. Each side carries little echoes of the other
// (her yellow, his teal, a Spartaints box on a porch on his route, his van rolling past her window, the cap, the moon).
// The brief crossings are their nights together: implied only (a porch light, a door closing, fade to black, morning).
// Three stretches: 1 Two Roads, 2 Long Distance, 3 The Way Back, which ends with the halves merging and a van of their own.
// Host-authoritative on the Duo base: the guest sends taps/holds, the host runs both lanes and packs the state.
import { Audio } from './audio.js';
import { Net } from './net.js';
import { drawText, wrapText, textWidth, fitText } from './font.js';
import { clamp, rng, mkCanvas } from './util.js';
import { buildBackground, drawBackground, building } from './art.js';

const INK = '#1a1220', CREAM = '#fff6e0', GOLD = '#ffd75e', HER = '#ffd76a', HIS = '#5cc9b8';
const fr = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };

// ---- the three stretches. Lane 0 = James, lane 1 = Sarah (whoever plays them). x is distance along each road.
export const SPLIT_SEGS = {
  1: { name: 'Two Roads', sub: 'His route. Her shift. Two halves of one screen.', len: 1700, cross: 900, crossKind: 'porch', swap: [], art: 'a13', lvl: '5-1', secret: ['s08', 0, 1180],
    bg: ['dawnroad', 'dusk'], beats: [[{ x: 330, k: 'toss', n: 4 }, { x: 1300, k: 'toss', n: 3 }], [{ x: 360, k: 'spart', n: 4 }, { x: 1250, k: 'spart', n: 3 }]],
    say: [['Day 412 on the route. 140 stops. Same coffee.', 'Spartaints, 4 p.m. Gus is yelling about oregano again.'], ['He still had the radio on her station.', 'She still wore his cap on slow nights.']] },
  2: { name: 'Long Distance', sub: 'Rain on his windshield. Sun on her steps.', len: 1800, cross: 1050, crossKind: 'moon', swap: [520], art: 'a14', lvl: '5-2', rain: [true, false],
    bg: ['storm', 'dawnroad'], beats: [[{ x: 300, k: 'toss', n: 4 }, { x: 1400, k: 'toss', n: 4 }], [{ x: 330, k: 'sister', n: 3 }, { x: 1420, k: 'spart', n: 4 }]],
    say: [['Wet boxes. Wrong addresses. A dog named Biscuit who hates him.', 'Her sister\'s, the white condos. The end one. Most chimney.'], ['He laughed at something on the radio. It sounded like her.', 'Her sister asked what they were. Sarah said "don\'t."']] },
  3: { name: 'The Way Back', sub: 'Two roads, bending the same way.', len: 1500, cross: 0, swap: [420, 980], art: 'a15', lvl: '5-3', secret: ['s09', 1, 760], mirror: true, storm: true,
    bg: ['twilight', 'twilight'], beats: [[{ x: 640, k: 'toss', n: 3 }], [{ x: 640, k: 'spart', n: 3 }]],
    say: [['Last stop of the day. He kept driving anyway.', 'Last table of the night. She kept the light on.'], ['Same sunset, two windshields.', 'Same sunset, one front step.']] },
  4: { name: 'One Road', sub: 'After the storm. Two halves, out of room between them.', len: 340, cross: 0, swap: [], lvl: null, mirror: true, merge: true, coda: true,
    bg: ['dawnroad', 'dawnroad'], beats: [[], []],
    say: [['Blue sky. Wet road. He could see her from here.', 'Blue sky. Wet steps. She could see him from here.'], ['', '']] },
};
const BEAT_T = 1.15, BEAT_HIT = 0.85; // a ring closes over 1.15 s; the sweet spot is at 0.85 s
const SPD = 40, HURRY = 60, SLOW = 18, GRAV = 520, JV = 175;
const ECHO = [['petal', 'laugh', 'box'], ['feather', 'pkg', 'ticket']]; // what James finds of her / what Sarah finds of him

export function makeSplitPaths(H) {
  const { Duo, LEVEL_KEEPS } = H;
  return class SplitPaths extends Duo {
    init() {
      const S = this.SEG = SPLIT_SEGS[this.def.seg]; this.dur = 160; this.cd = 0; this.mode = 'lanes'; this.cT = 0; this.mT = 0; this.swT = -1; this.swaps = 0; this.capT = -1; this.cap = null;
      this.BH = Math.ceil(this.VH * 0.8); this.lc = [mkCanvas(this.VW, this.BH), mkCanvas(this.VW, this.BH)]; this.bgs = S.bg.map(b => buildBackground(b, this.BH));
      this.L = [0, 1].map(l => ({ x: 0, y: 0, vy: 0, stum: 0, m: 0, bi: -1, bt: 0, bn: 0, hits: 0, perf: 0, got: 0, hurry: false, sit: 0, judged: -1, fb: 0, fbk: 0 }));
      const keeps = (LEVEL_KEEPS[S.lvl] || []).map(k => k.id);
      // seeded road furniture so both phones build the same lanes
      this.obs = []; this.ech = []; for (const l of [0, 1]) { const r = rng(9001 + this.def.seg * 77 + (S.mirror ? 0 : l * 13)), beats = S.beats[l]; const busy = x => beats.some(b => x > b.x - 60 && x < b.x + 50) || (S.cross && Math.abs(x - S.cross) < 70) || x < 90 || x > S.len - 50;
        const o = [], e = []; for (let x = 120; x < S.len - 60; x += 70 + Math.floor(r() * 80)) if (!busy(x)) o.push({ x, h: 7 + Math.floor(r() * 4), k: Math.floor(r() * 3), hit: 0 });
        let n = 0; for (let x = 150; x < S.len - 60; x += 95 + Math.floor(r() * 60)) if (!busy(x) && !o.some(q => Math.abs(q.x - x) < 22)) e.push({ x, y: [2, 13, 22][Math.floor(r() * 3)], k: ECHO[l][n++ % 3], id: e.length });
        if (keeps[l] && e.length > 3) { const q = e[Math.floor(e.length * (0.45 + l * 0.2))]; q.keep = keeps[l]; q.y = 22; } // one glowing keepsake per lane
        if (S.secret && S.secret[1] === l) e.push({ x: S.secret[2], y: 34, k: 'key', id: e.length, secret: S.secret[0] }); // up high: a hop at the right spot
        this.obs[l] = o; this.ech[l] = e; }
      this.cars = []; this.parts2 = [];
    }
    laneOf(i) { return this.app.chars[i] === 'james' ? 0 : 1; }
    who(l) { return this.app.chars[0] === (l ? 'sarah' : 'james') ? 0 : 1; }
    introWall() { return 40; }
    start() { this.cap = { s: this.SEG.say[0][this.laneOf(this.me)], t: 3.4 }; }
    local(inp, dt) { if (this.botBoth) return this.aiLane(this.laneOf(this.me), dt || 1 / 60, 'aiM'); const ev = inp.n ? ['j'] : []; return { n: inp.n, ev, h: inp.h }; }
    ai(dt) { return this.aiLane(this.laneOf(this.them), dt, 'aiT'); }
    aiLane(l, dt, k) { // the practice partner walks the other road: hops what's coming, taps the beats a little late or early
      const L = this.L[l], ev = []; this[k] = (this[k] || 0) - dt; const aiT = this[k];
      if (L.m === 0 && L.y === 0 && aiT <= 0) { const o = this.obs[l].find(q => q.x > L.x && q.x - L.x < 16); const e = this.ech[l].find(q => !(L.got & (1 << q.id)) && q.x > L.x && q.x - L.x < 22 && q.y > 8 && !q.secret); if (o || (e && e.x - L.x > 8 && e.x - L.x < 20)) { ev.push('j'); this[k] = 0.35; } }
      if (L.m === 1 && L.judged !== L.bn && L.bt > BEAT_HIT - 0.06 + Math.sin(L.bn * 2.1) * 0.05) ev.push('j');
      return { n: ev.length, ev, h: false };
    }
    award(id) { if (!id) return; const a = this.app; if (!a.progress.artifacts.includes(id)) { a.gotArtifact(id, true); a.keepToast && a.keepToast(id); if (this.online) Net.send({ t: 'keep', id }); } }
    sim(dt, ins) {
      const S = this.SEG;
      if (this.mode === 'cross') { this.cT += dt; if (this.cT > 11.5) { this.mode = 'lanes'; for (const L of this.L) { L.m = 0; L.x = S.cross + 4; } this.cap = { s: S.say[1][this.laneOf(this.me)], t: 3.4 }; } return; }
      if (this.mode === 'merge') { this.mT += dt; if (this.mT > 9 && !this.res) this.end(); return; }
      if (this.swT >= 0) { this.swT += dt; if (this.swT > 2.6) { this.swT = -1; this.swaps++; } }
      for (const i of [0, 1]) { const l = this.laneOf(i), L = this.L[l], inp = ins[i] || {}; const tap = (inp.ev || []).includes('j'); L.hurry = !!inp.h; L.fb = Math.max(0, L.fb - dt);
        if (L.m === 0) { // on the road
          const sp = L.stum > 0 ? SLOW : L.hurry && L.y === 0 ? HURRY : SPD; L.stum = Math.max(0, L.stum - dt); L.x += sp * dt;
          if (tap && L.y === 0) { L.vy = JV; /* silent jump (Jim t181u) */ }
          if (L.y > 0 || L.vy > 0) { L.y += L.vy * dt; L.vy -= GRAV * dt; if (L.y <= 0) { L.y = 0; L.vy = 0; } }
          for (const o of this.obs[l]) if (!o.hit && Math.abs(o.x - L.x) < 7 && L.y < o.h) { o.hit = 1; L.stum = 0.7; Audio.sfx(l ? 'splash' : 'crate', 0.35); }
          for (const e of this.ech[l]) if (!(L.got & (1 << e.id)) && Math.abs(e.x - L.x) < 9 && Math.abs(e.y + 4 - L.y) < 11) { L.got |= 1 << e.id; Audio.sfx(e.keep || e.secret ? 'artifact' : 'gem', 0.5); this.emitP(l, e);
            if (e.keep) this.award(e.keep); if (e.secret && !this.app.progress.secrets[e.secret]) { this.app.progress.secrets[e.secret] = true; this.app.save(); this.secretT = 3; } }
          const b = S.beats[l].find((q, k) => k > L.bi && L.x >= q.x); if (b) { L.bi = S.beats[l].indexOf(b); L.m = 1; L.bn = 0; L.bt = 0; L.judged = -1; L.y = 0; L.vy = 0; }
          if (S.cross && L.x >= S.cross && this.mode === 'lanes' && !this.crossed) { L.x = S.cross; L.m = 2; }
          if (L.x >= S.len) { L.x = S.len; L.m = 3; }
        } else if (L.m === 1) { // a small moment: tap as the ring closes
          const b = S.beats[l][L.bi]; L.bt += dt;
          if (tap && L.judged !== L.bn) { L.judged = L.bn; const off = Math.abs(L.bt - BEAT_HIT); L.hits++; if (off < 0.12) { L.perf++; L.fbk = 2; Audio.sfx(b.k === 'toss' ? 'toss' : b.k === 'sister' ? 'cheer' : 'sp_ding', 0.5); } else { L.fbk = 1; Audio.sfx('toss', 0.3); } L.fb = 0.6; }
          if (L.bt >= BEAT_T) { if (L.judged !== L.bn) { L.hits++; L.fbk = 0; L.fb = 0.6; } L.bn++; L.bt = 0; if (L.bn >= b.n) { L.m = 0; L.x = b.x + 2; } }
        } else if (L.m === 2) { L.sit += dt; } else if (L.m === 3) L.sit += dt;
      }
      if (S.swap[this.swaps] !== undefined && this.swT < 0 && (this.L[0].x + this.L[1].x) / 2 > S.swap[this.swaps]) { this.swT = 0; Audio.sfx('swoosh', 0.4); }
      if (S.cross && !this.crossed && this.L[0].m === 2 && this.L[1].m === 2) { this.crossed = true; this.mode = 'cross'; this.cT = 0; }
      if (this.L[0].m === 3 && this.L[1].m === 3 && this.mode === 'lanes') { if (S.merge) { this.mode = 'merge'; this.mT = 0; } else this.end(); }
    }
    emitP(l, e) { this.parts2.push({ l, x: e.x, y: e.y, t: 0, c: e.keep ? GOLD : l ? HIS : HER }); }
    end() { const S = this.SEG, [J, Sa] = this.L; this.award(S.art);
      const nE = l => this.ech[l].filter(e => this.L[l].got & (1 << e.id)).length, tE = l => this.ech[l].length;
      const nb = l => S.beats[l].reduce((a, b) => a + b.n, 0), kinds = l => S.beats[l].map(b => b.k);
      const jt = 'James: ' + J.perf + '/' + nb(0) + ' clean tosses, ' + nE(0) + '/' + tE(0) + ' little things of hers.', st = 'Sarah: ' + Sa.perf + '/' + nb(1) + (kinds(1).includes('sister') ? ' moments' : ' plates') + ', ' + nE(1) + '/' + tE(1) + ' little things of his.';
      const tail = { 1: 'Some nights the roads crossed. Mornings, they went back to their own.', 2: 'Same moon, two windows. Neither of them called it anything.', 3: 'Then the sky went dark over both roads at once. Same storm. Two halves of it.', 4: 'Then the two halves of the screen finally ran out of room between them.' }[this.def.seg];
      this.finish({ title: S.name, text: jt + ' ' + st + ' ' + tail, key: this.def.key, split: this.def.seg });
    }
    skipNow() { // HOLD TO SKIP: the stretch's keepsakes, secret and artifact still land, and the story carries on
      if (this.phase === 'done') return; for (const l of [0, 1]) for (const e of this.ech[l]) { if (e.keep) this.award(e.keep); if (e.secret) { this.app.progress.secrets[e.secret] = true; this.app.save(); } }
      this.award(this.SEG.art); this.finish2({ title: this.SEG.name, text: 'Days went by like that. His route, her shifts, and every so often, a night that belonged to both of them.', skipped: true, key: this.def.key });
    }
    after(dt) { if (this.phase === 'count' && this.cd > 0.8) this.cd = 0.8; if (this.cap) { this.cap.t -= dt; if (this.cap.t <= 0) this.cap = null; } if (this.secretT > 0) this.secretT -= dt;
      for (const p of this.parts2) p.t += dt; this.parts2 = this.parts2.filter(p => p.t < 1); }
    pack() { const L = this.L.map(L => [Math.round(L.x * 10) / 10, Math.round(L.y), +L.stum.toFixed(2), L.m, L.bi, L.bn, +L.bt.toFixed(2), L.hits, L.perf, L.got, L.hurry ? 1 : 0, L.judged, +L.fb.toFixed(2), L.fbk]);
      return [this.mode, +this.cT.toFixed(2), +this.mT.toFixed(2), +this.swT.toFixed(2), this.swaps, this.crossed ? 1 : 0, L, this.obs.map(o => o.filter(q => q.hit).map(q => q.x))]; }
    unpack(d) { if (!d.length) return; const [mode, cT, mT, swT, sw, cr, L, hit] = d; if (mode === 'lanes' && this.mode === 'cross') this.cap = { s: this.SEG.say[1][this.laneOf(this.me)], t: 3.4 }; this.mode = mode; this.cT = cT; this.mT = mT; this.swT = swT; this.swaps = sw; this.crossed = !!cr;
      L.forEach((a, l) => { const o = this.L[l]; const got = a[9]; for (const e of this.ech[l]) if ((got & (1 << e.id)) && !(o.got & (1 << e.id))) { this.emitP(l, e); Audio.sfx(e.keep || e.secret ? 'artifact' : 'gem', 0.35); }
        if (a[12] > o.fb + 0.3) Audio.sfx('toss', 0.3); Object.assign(o, { x: a[0], y: a[1], stum: a[2], m: a[3], bi: a[4], bn: a[5], bt: a[6], hits: a[7], perf: a[8], got, hurry: !!a[10], judged: a[11], fb: a[12], fbk: a[13] }); });
      (hit || []).forEach((xs, l) => { for (const q of this.obs[l]) q.hit = xs.includes(q.x) ? 1 : 0; }); }

    // ---------------- drawing ----------------
    yDiv(sx) { // the weaving divider: calm at first, braiding toward a crossing, settling to one line at the merge
      const S = this.SEG, mid = this.VH / 2, t = this.t, px = (this.L[0].x + this.L[1].x) / 2; let A = 7 + 5 * Math.sin(t * 0.3);
      if (S.cross && !this.crossed) A += clamp(1 - Math.abs(px - S.cross) / 260, 0, 1) * 14; if (S.mirror) A *= clamp(1 - px / S.len, 0.15, 1);
      A = Math.min(A, 12.5); if (this.mode === 'merge') A *= Math.max(0, 1 - this.mT / 2);
      return mid + A * Math.sin(sx * 0.03 + t * 0.8) + A * 0.45 * Math.sin(sx * 0.011 - t * 0.37);
    }
    topLane() { const flip = (this.swaps + (this.swT >= 0 ? 0 : 0)) % 2; return flip; } // which lane holds the top half
    drawLane(l) { // one road, into its own canvas: ground at gy
      const [c, g] = this.lc[l], VW = this.VW, BH = this.BH, gy = BH - 38, L = this.L[l], S = this.SEG, cam = L.x - 74, t = this.t;
      drawBackground(g, this.bgs[l], cam * 1.2, 0, VW, BH, t);
      const sk = S.storm ? clamp((L.x / S.len - 0.62) / 0.3, 0, 1) : 0; // seg 3: the same storm rolls in over BOTH roads (it becomes the boss)
      if (sk > 0) { g.globalAlpha = sk * 0.42; fr(g, '#1a1e34', 0, 0, VW, BH); g.globalAlpha = sk * 0.9; for (let k = 0; k < 7; k++) { const cx2 = ((k * 71 - t * 9) % (VW + 80) + VW + 80) % (VW + 80) - 40; fr(g, '#3a3e58', cx2, 4 + (k % 3) * 5, 46, 9); fr(g, '#4a4e68', cx2 + 8, 1 + (k % 3) * 5, 28, 6); } g.globalAlpha = 1; if (sk > 0.6 && Math.floor(t * 7 + l * 3) % 41 === 0) { g.globalAlpha = 0.25; fr(g, '#fff8e8', 0, 0, VW, BH); g.globalAlpha = 1; } }
      if ((S.rain && S.rain[l]) || sk > 0.35) { g.globalAlpha = 0.45; g.fillStyle = '#c8d8f0'; for (let k = 0; k < 40; k++) { const rx = (k * 53 + t * 40 * (1 + (k % 3))) % VW, ry = (k * 37 + t * 160) % BH; g.fillRect(VW - rx, ry, 1, 4); } g.globalAlpha = 1; }
      // ground: his road / her sidewalk
      if (l === 0) { fr(g, '#3a3a48', 0, gy, VW, BH - gy); fr(g, '#5a5a6a', 0, gy, VW, 1); for (let x = -((cam * 1) % 24); x < VW; x += 24) fr(g, GOLD, x, gy + 7, 10, 1); }
      else { fr(g, '#b8a898', 0, gy, VW, BH - gy); fr(g, '#d8c8b8', 0, gy, VW, 1); for (let x = -((cam) % 16); x < VW; x += 16) fr(g, '#9a8a7a', x, gy + 1, 1, BH - gy); }
      const W = x => Math.round(x - cam);
      // the little echoes of the other, built into the scenery: her yellow flowers, a Spartaints box on a porch / his teal, his van rolling by
      for (let x = Math.floor(cam / 210) * 210; x < cam + VW + 40; x += 210) { const sx = W(x + 30); if (l === 0) { fr(g, '#4a7a3a', sx, gy - 3, 1, 3); fr(g, HER, sx - 1, gy - 5, 3, 2); fr(g, '#4a7a3a', sx + 5, gy - 2, 1, 2); fr(g, HER, sx + 4, gy - 4, 3, 2); }
        else { fr(g, '#5a5a6a', sx, gy - 26, 2, 26); fr(g, '#fff0c0', sx - 3, gy - 28, 8, 3); } }
      for (const b of S.beats[l]) { const sx = W(b.x); if (sx < -90 || sx > VW + 90) continue; if (b.k === 'toss') this.house(g, sx + 26, gy, b.x); else if (b.k === 'spart') this.spart(g, sx + 30, gy); else this.condos(g, sx + 30, gy); }
      if (l === 1) { const vx = ((t * 55) % (VW + 220)) - 110; if (Math.floor(t / 9) % 2 === 0 && Math.abs(VW - vx - 74) > 60) this.van(g, VW - vx, gy - 2, true, 0.7); } // his van, passing her street
      if (S.cross && !this.crossed) { const sx = W(S.cross); if (sx > -40 && sx < VW + 40) this.waitSpot(g, sx, gy, l); }
      for (const o of this.obs[l]) { const sx = W(o.x); if (sx < -10 || sx > VW + 10) continue; if (l === 0) { if (o.k === 0) { fr(g, INK, sx - 3, gy - o.h, 6, o.h); fr(g, '#ff8a3a', sx - 2, gy - o.h + 1, 4, o.h - 1); fr(g, CREAM, sx - 2, gy - o.h + 3, 4, 1); } else if (o.k === 1) { fr(g, INK, sx - 5, gy - 4, 10, 4); fr(g, '#c89a5a', sx - 4, gy - 3, 8, 3); } else { fr(g, '#2a2a38', sx - 6, gy - 1, 12, 2); fr(g, '#6a8ac8', sx - 4, gy, 8, 1); } }
        else { if (o.k === 0) { fr(g, INK, sx - 5, gy - 3, 10, 3); fr(g, '#8ac8f0', sx - 4, gy - 2, 8, 2); } else if (o.k === 1) { fr(g, INK, sx - 4, gy - o.h, 8, o.h); fr(g, '#e8c040', sx - 3, gy - o.h + 1, 6, o.h - 1); fr(g, INK, sx - 3, gy - o.h + 3, 6, 1); } else { fr(g, INK, sx - 4, gy - 8, 8, 8); fr(g, '#5a9ad0', sx - 3, gy - 7, 6, 6); } } }
      for (const e of this.ech[l]) { if (L.got & (1 << e.id)) continue; const sx = W(e.x), sy = gy - 6 - e.y + Math.round(Math.sin(t * 3 + e.id) * 1.5); if (sx < -8 || sx > VW + 8) continue; this.echo(g, e, sx, sy, t); }
      for (const p of this.parts2) if (p.l === l) { const sx = W(p.x), sy = gy - 6 - p.y - p.t * 16; g.globalAlpha = 1 - p.t; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + p.t * 3; fr(g, p.c, sx + Math.cos(a) * p.t * 12, sy + Math.sin(a) * p.t * 8, 2, 2); } g.globalAlpha = 1; }
      // the traveller: James in his van (hops it over potholes), Sarah on foot; at a beat, the small moment plays out
      const i = this.who(l), px = 74, pyy = gy - Math.round(L.y);
      if (L.m === 1) this.beatDraw(g, l, L, px, gy);
      else if (l === 0) { this.van(g, px, pyy, false, 1, true); }
      else { const pose = L.m >= 2 ? 'idle' : L.y > 0 ? 'jump' : 'run'; if (L.stum > 0 && Math.floor(t * 12) % 2) g.globalAlpha = 0.6; this.hero(g, i, pose, px, pyy, false, L.hurry ? 14 : 9); g.globalAlpha = 1; }
      if (L.m === 2 || L.m === 3) { const bob = Math.round(Math.sin(t * 2)); fr(g, '#2a3a5a', px + 8, gy - 30 + bob, 9, 13); fr(g, '#9ad0ff', px + 9, gy - 29 + bob, 7, 10); } // the phone, lit: waiting on a text
      // the other one's ghost passes through when the two roads line up (a mirror moment)
      const o = this.L[1 - l]; const gap = Math.abs(o.x - L.x); if (gap < 40 && this.mode === 'lanes' && L.m === 0 && o.m === 0) { g.globalAlpha = 0.22 * (1 - gap / 40); if (l === 1) this.van(g, px + (o.x - L.x), gy - Math.round(o.y), false, 1, true); else this.hero(g, this.who(1), 'run', px + (o.x - L.x), gy - Math.round(o.y), false, 9); g.globalAlpha = 1; }
      return c;
    }
    echo(g, e, x, y, t) { const k = e.k; if (e.keep || e.secret) { g.globalAlpha = 0.35 + Math.sin(t * 5) * 0.15; fr(g, GOLD, x - 7, y - 7, 14, 14); g.globalAlpha = 1; }
      if (k === 'petal') { fr(g, INK, x - 3, y - 3, 7, 7); fr(g, HER, x - 2, y - 2, 5, 5); fr(g, '#ff9a3a', x, y, 1, 1); }
      else if (k === 'laugh') { fr(g, INK, x - 1, y - 5, 5, 9); fr(g, '#ff8ab8', x, y - 4, 1, 6); fr(g, '#ff8ab8', x - 3, y + 1, 4, 3); fr(g, '#ff8ab8', x + 1, y - 4, 2, 1); }
      else if (k === 'box') { fr(g, INK, x - 5, y - 2, 10, 5); fr(g, '#f0e8d8', x - 4, y - 1, 8, 3); fr(g, '#c84a3a', x - 2, y, 4, 1); }
      else if (k === 'feather') { fr(g, INK, x - 1, y - 5, 4, 10); fr(g, HIS, x, y - 4, 2, 8); fr(g, '#2a7a70', x, y + 2, 2, 1); }
      else if (k === 'pkg') { fr(g, INK, x - 4, y - 4, 8, 8); fr(g, '#c89a5a', x - 3, y - 3, 6, 6); fr(g, '#8a6a3a', x - 3, y - 1, 6, 1); }
      else if (k === 'ticket') { fr(g, INK, x - 5, y - 3, 10, 6); fr(g, '#ff8a2a', x - 4, y - 2, 8, 4); fr(g, INK, x - 1, y - 2, 1, 4); }
      else if (k === 'key') { fr(g, INK, x - 4, y - 3, 9, 6); fr(g, GOLD, x - 3, y - 2, 3, 4); fr(g, GOLD, x, y, 4, 1); fr(g, GOLD, x + 3, y, 1, 2); }
      if (e.keep) { fr(g, '#fff6c0', x - 1, y - 9, 2, 2); }
    }
    van(g, x, gy, flip, sc = 1, driver) { // a plain white delivery box van, no branding
      x = Math.round(x); gy = Math.round(gy); const w = 34, h = 20; fr(g, INK, x - w / 2 - 1, gy - h - 1, w + 2, h - 3); fr(g, '#f2f2ee', x - w / 2, gy - h, w - 9, h - 5); fr(g, '#dcdcd6', x - w / 2, gy - 8, w, 3);
      const cx = flip ? x - w / 2 : x + w / 2 - 10; fr(g, INK, cx - 1, gy - h + 5, 11, h - 8); fr(g, '#e8e8e2', cx, gy - h + 6, 10, h - 10); fr(g, '#6a8aa8', flip ? cx + 1 : cx + 3, gy - h + 7, 6, 5);
      if (driver) { fr(g, '#f2c29b', cx + 4, gy - h + 9, 3, 3); fr(g, '#6e5e50', cx + 3, gy - h + 8, 5, 1); }
      fr(g, '#4a6a9a', x - w / 2, gy - 10, w - 9, 1); fr(g, INK, x - w / 2 + 5, gy - 4, 7, 4); fr(g, INK, x + w / 2 - 10, gy - 4, 7, 4); fr(g, '#8a8a90', x - w / 2 + 7, gy - 3, 3, 2); fr(g, '#8a8a90', x + w / 2 - 8, gy - 3, 3, 2);
      fr(g, HER, x - w / 2 + 2, gy - h + 3, 2, 3); // a yellow hair tie hanging on the mirror
    }
    house(g, x, gy, seed) { const r = rng(seed); const col = ['#c8b8a0', '#a8b8c8', '#c8a8a0', '#b8c8a8'][Math.floor(r() * 4)]; fr(g, INK, x - 25, gy - 40, 50, 40); fr(g, col, x - 24, gy - 39, 48, 39); fr(g, '#6a3a2a', x - 28, gy - 46, 56, 8); fr(g, '#8a5a3a', x - 8, gy - 22, 12, 22); fr(g, '#ffe0a0', x + 10, gy - 30, 9, 8); fr(g, '#d8c8b0', x - 14, gy - 3, 24, 3);
      if (r() < 0.5) { fr(g, INK, x + 6, gy - 9, 10, 6); fr(g, '#f0e8d8', x + 7, gy - 8, 8, 4); fr(g, '#c84a3a', x + 9, gy - 7, 4, 1); } } // sometimes, a Spartaints box on the porch
    spart(g, x, gy) { const fl = Math.sin(this.t * 7) > -0.85 ? 1 : 0.4; fr(g, INK, x - 40, gy - 50, 80, 50); fr(g, '#e8d8b8', x - 39, gy - 49, 78, 49); for (let k = 0; k < 8; k++) fr(g, k % 2 ? CREAM : '#c84a3a', x - 40 + k * 10, gy - 32, 10, 5);
      fr(g, '#2a1a2a', x - 30, gy - 46, 60, 10); g.globalAlpha = fl; drawText(g, 'SPARTAINTS', x, gy - 45, '#ff6a5a', { align: 'center' }); g.globalAlpha = 1; fr(g, '#ffe0a0', x - 32, gy - 25, 26, 14); fr(g, '#5a3a2a', x + 8, gy - 25, 14, 25); fr(g, '#d8a83a', x - 24, gy - 18, 10, 4); }
    condos(g, x, gy) { for (let k = 0; k < 4; k++) { const hx = x - 44 + k * 24; fr(g, INK, hx - 1, gy - 36, 24, 36); fr(g, '#f4f0e8', hx, gy - 35, 22, 35); fr(g, '#8a8a90', hx + 15, gy - 44, 4, 9); fr(g, '#6a8aa8', hx + 4, gy - 28, 6, 6); fr(g, '#7a5a3a', hx + 12, gy - 16, 6, 16); } }
    waitSpot(g, x, gy, l) { if (l === 0) { fr(g, '#5a5a6a', x + 8, gy - 30, 2, 30); fr(g, '#fff0c0', x + 5, gy - 32, 8, 3); } else { fr(g, '#6a4a3a', x - 4, gy - 8, 24, 3); fr(g, '#4a3a2a', x - 2, gy - 5, 2, 5); fr(g, '#4a3a2a', x + 16, gy - 5, 2, 5); } }
    beatDraw(g, l, L, px, gy) { // the small moment: his package toss / her plates / her sister's selfie
      const b = this.SEG.beats[l][L.bi], i = this.who(l), r = Math.max(0, 1 - L.bt / BEAT_T), done = L.judged === L.bn;
      const tx = px + 54, ty = gy - 14; if (l === 0) { this.van(g, px - 16, gy, false, 1, false); this.hero(g, i, done ? 'cheer' : 'idle', px + 6, gy, false, 8); }
      else { this.hero(g, i, done ? 'cheer' : 'idle', px, gy, false, 8); if (b.k === 'sister') { const S = this.app.npcSprites && this.app.npcSprites.sister; if (S) { const fm = S.idle[Math.floor(this.t * 3) % S.idle.length]; const f = Array.isArray(fm) ? fm[0] : fm; g.drawImage(f, Math.round(px + 14 - f.width / 2), gy - f.height); } } }
      if (!done) { const rr = Math.round(4 + r * 18); g.globalAlpha = 0.9; g.strokeStyle = l ? HER : HIS; g.lineWidth = 1; g.beginPath(); g.arc(tx, ty, rr, 0, 6.29); g.stroke(); g.globalAlpha = 1; g.strokeStyle = CREAM; g.beginPath(); g.arc(tx, ty, 5, 0, 6.29); g.stroke(); }
      if (b.k === 'toss') { fr(g, INK, tx - 4, ty - 3, 8, 7); fr(g, '#c89a5a', tx - 3, ty - 2, 6, 5); } else if (b.k === 'spart') { fr(g, INK, tx - 6, ty - 2, 12, 5); fr(g, '#f0e8d8', tx - 5, ty - 1, 10, 3); fr(g, '#c84a3a', tx - 2, ty, 4, 1); } else { fr(g, INK, tx - 3, ty - 4, 6, 9); fr(g, '#3a4a6a', tx - 2, ty - 3, 4, 7); fr(g, '#9ad0ff', tx - 1, ty - 2, 2, 3); }
      if (L.fb > 0) drawText(g, ['missed', 'okay', b.k === 'toss' ? 'DELIVERED' : b.k === 'sister' ? 'CUTE!' : 'ORDER UP'][L.fbk], tx, ty - 22 - Math.round((0.6 - L.fb) * 12), [CREAM, '#c8d8c8', GOLD][L.fbk], { align: 'center', outline: INK });
      drawText(g, (L.bn + 1) + '/' + b.n, tx, ty + 9, CREAM, { align: 'center', outline: INK });
    }
    drawScene(g) {
      const VW = this.VW, VH = this.VH, s = this.safe; fr(g, INK, 0, 0, VW, VH);
      if (this.phase === 'intro' || this.phase === 'count') { this.drawLane(0); this.drawLane(1); this.composite(g); return; }
      if (this.mode === 'cross') return this.drawCross(g);
      if (this.mode === 'merge') return this.drawMerge(g);
      this.drawLane(0); this.drawLane(1); this.composite(g);
      // HUD: whose half is whose, small and quiet
      const top = this.topLane(), me = this.laneOf(this.me); const lab = l => (l === me ? 'YOU: ' : '') + (l ? 'SARAH' : 'JAMES');
      drawText(g, lab(top), s.l + 40, s.t + 4, top ? HER : HIS, { outline: INK }); drawText(g, lab(1 - top), s.l + 4, VH - s.b - 10, top ? HIS : HER, { outline: INK });
      for (const l of [0, 1]) { const L = this.L[l], yy = (l === top ? s.t + 4 : VH - s.b - 10), x0 = VW - s.r - 64; fr(g, '#2a2440', x0, yy + 2, 60, 3); fr(g, l ? HER : HIS, x0, yy + 2, Math.round(60 * L.x / this.SEG.len), 3); }
      if (this.cap) { g.globalAlpha = clamp(this.cap.t, 0, 1); const lines = wrapText(this.cap.s, 220); lines.forEach((ln, k) => drawText(g, ln, VW / 2, VH / 2 - 4 - (lines.length - 1) * 5 + k * 10, CREAM, { align: 'center', outline: INK })); g.globalAlpha = 1; }
      if (this.secretT > 0) drawText(g, 'A SECRET PLACE: find it on the map', VW / 2, s.t + 16, GOLD, { align: 'center', outline: INK });
      const L = this.L[me]; if (L.m === 2) drawText(g, 'Waiting for a text...', VW / 2, me === top ? VH / 2 - 26 : VH - s.b - 26, '#9ad0ff', { align: 'center', outline: INK });
      if (L.m === 3 && this.L[1 - me].m !== 3) drawText(g, 'End of the day.', VW / 2, me === top ? VH / 2 - 26 : VH - s.b - 26, CREAM, { align: 'center', outline: INK });
      if (this.pt < 6 && L.m === 0) drawText(g, 'TAP to hop   HOLD to hurry', VW / 2, me === top ? s.t + 16 : VH - s.b - 22, '#c8d8c8', { align: 'center', outline: INK });
      if (L.m === 1 && L.bn === 0 && L.bt < 0.9) drawText(g, 'TAP as the ring closes', VW / 2, me === top ? s.t + 16 : VH - s.b - 22, GOLD, { align: 'center', outline: INK });
    }
    composite(g) { // the two halves, clipped along the weaving divider; during a swap the lanes cross over and under
      const VW = this.VW, VH = this.VH, gy = this.BH - 38, top = this.topLane(); const sw = this.swT >= 0 ? VW * (1 - clamp(this.swT / 2.6, 0, 1)) : -1;
      const yTop = Math.round(VH / 2 - 20 - gy), yBot = VH - 12 - gy; const step = 4;
      const region = (above, x0, x1) => { g.beginPath(); g.moveTo(x0, above ? 0 : VH); for (let x = x0; x <= x1 + step; x += step) g.lineTo(Math.min(x, x1), this.yDiv(Math.min(x, x1))); g.lineTo(x1, above ? 0 : VH); g.closePath(); };
      const put = (l, above, x0, x1) => { if (x1 <= x0) return; g.save(); region(above, x0, x1); g.clip(); g.drawImage(this.lc[l][0], 0, above ? yTop : yBot); g.restore(); };
      if (sw < 0) { put(top, true, 0, VW); put(1 - top, false, 0, VW); }
      else { put(top, true, sw, VW); put(1 - top, false, sw, VW); put(1 - top, true, 0, sw); put(top, false, 0, sw); // ahead of the sweep the lanes have already traded places
        g.fillStyle = GOLD; g.globalAlpha = 0.6; g.fillRect(Math.round(sw) - 1, 0, 2, VH); g.globalAlpha = 1; }
      // the divider: a thin line of light, gold when their roads line up
      const near = Math.abs(this.L[0].x - this.L[1].x) < 40; g.fillStyle = near ? GOLD : '#c8b8e0'; for (let x = 0; x < VW; x += 2) g.fillRect(x, Math.round(this.yDiv(x)), 2, 1);
      if (near) { g.globalAlpha = 0.25; for (let x = 0; x < VW; x += 2) g.fillRect(x, Math.round(this.yDiv(x)) - 1, 2, 3); g.globalAlpha = 1; }
    }
    drawCross(g) { // a night that belongs to both of them. Implied only: porch light, door, fade, morning.
      const VW = this.VW, VH = this.VH, t = this.cT, k = this.SEG.crossKind, gy = Math.round(VH * 0.78), jx = Math.round(clamp(20 + t * 34, 20, VW / 2 - 14)), sx = Math.round(clamp(VW - 20 - t * 34, VW / 2 + 14, VW));
      const sky = t < 7 ? (k === 'moon' ? '#1a2440' : '#221a38') : '#e8b8a0'; fr(g, sky, 0, 0, VW, VH); if (t < 7) { g.fillStyle = '#fff6d8'; g.fillRect(VW * 0.76, 20, 10, 10); fr(g, sky, VW * 0.76 + 4, 18, 9, 9); for (let q = 0; q < 30; q++) fr(g, '#ffffff', (q * 71) % VW, (q * 37) % (VH / 2), 1, 1); }
      fr(g, '#2a2a3a', 0, gy, VW, VH - gy); const dx = VW / 2;
      // a treeline and a streetlamp for depth, then the place their roads meet
      for (let x = 0; x < VW; x += 18) { const h = 22 + ((x * 37) % 17); fr(g, t < 7 ? '#141a2a' : '#7a8a6a', x, gy - h, 18, h); }
      const lampX = Math.round(VW * 0.2); fr(g, '#3a3a48', lampX, gy - 46, 2, 46); fr(g, '#fff0c0', lampX - 3, gy - 48, 8, 3); if (t < 7) { g.globalAlpha = 0.12; for (let r = 30; r > 6; r -= 8) { g.fillStyle = '#ffe8a0'; g.beginPath(); g.arc(lampX + 1, gy - 40, r, 0, 6.29); g.fill(); } g.globalAlpha = 1; }
      if (k === 'porch') { // her mom's house: porch light on, a window lit upstairs
        const wl = t < 6.2 ? '#ffd890' : t > 8 ? '#f0d0a0' : '#2a2030'; fr(g, INK, dx - 52, gy - 66, 104, 66); fr(g, '#5a5068', dx - 51, gy - 65, 102, 65); for (let y = gy - 60; y < gy; y += 5) fr(g, '#504860', dx - 51, y, 102, 1);
        for (let k2 = 0; k2 < 14; k2++) fr(g, '#3a2a2a', dx - 58 + k2 * 4, gy - 66 - k2 * 2, 116 - k2 * 8, 2); fr(g, '#4a3a3a', dx + 30, gy - 92, 8, 16);
        fr(g, INK, dx - 40, gy - 54, 18, 15); fr(g, wl, dx - 39, gy - 53, 16, 13); fr(g, INK, dx - 31, gy - 53, 1, 13); fr(g, INK, dx + 22, gy - 54, 18, 15); fr(g, wl, dx + 23, gy - 53, 16, 13); fr(g, INK, dx + 31, gy - 53, 1, 13);
        fr(g, INK, dx - 9, gy - 34, 18, 34); fr(g, t < 4.8 ? '#7a5a40' : '#5a4030', dx - 8, gy - 33, 16, 33); fr(g, GOLD, dx + 4, gy - 17, 2, 2); fr(g, '#8a7a6a', dx - 24, gy - 4, 48, 4); fr(g, '#9a8a7a', dx - 20, gy - 7, 40, 3);
        if (t < 6.2) { fr(g, '#ffe8a0', dx - 15, gy - 38, 3, 3); g.globalAlpha = 0.18; g.fillStyle = '#ffe8a0'; g.beginPath(); g.arc(dx - 13, gy - 36, 18, 0, 6.29); g.fill(); g.globalAlpha = 1; } }
      else { // the lake overlook: moon on the water, the van's windows fogging up
        fr(g, '#22304a', 0, gy - 14, VW, 14); for (let q = 0; q < 6; q++) { g.globalAlpha = 0.5 - q * 0.07; fr(g, '#fff6d8', VW * 0.76 - 6 + Math.sin(this.t * 2 + q) * 2, gy - 13 + q * 2, 14 - q, 1); } g.globalAlpha = 1;
        this.van(g, dx, gy, false, 1, false); if (t > 4.8 && t < 6.5) { g.globalAlpha = 0.55; fr(g, '#d8e0e8', dx - 17, gy - 19, 34, 7); g.globalAlpha = 1; } }
      const jI = this.who(0), sI = this.who(1);
      if (t < 4.6) { this.hero(g, jI, t < 3 ? 'run' : 'idle', jx, gy, false, 9); this.hero(g, sI, t < 3 ? 'run' : 'idle', sx, gy, true, 9); if (t > 3.1) { fr(g, '#ff8ab8', dx - 1, gy - 34, 3, 3); } }
      else if (t < 5.4 && k === 'porch') { this.hero(g, sI, 'idle', dx + 2, gy, true, 9); }
      if (t > 4.4 && t < 5.2) Audio.sfx && !this.doorSfx && (this.doorSfx = true, Audio.sfx('door', 0.5));
      const fade = t < 5 ? 0 : t < 6 ? t - 5 : t < 7.6 ? 1 : t < 8.8 ? 1 - (t - 7.6) / 1.2 : 0; if (fade > 0) { g.globalAlpha = fade; fr(g, '#000000', 0, 0, VW, VH); g.globalAlpha = 1; }
      const cap = t < 2.8 ? (k === 'porch' ? 'Some nights the roads crossed.' : 'Same moon, both windows.') : t > 6 && t < 7.6 ? '...' : t > 8.4 ? (k === 'porch' ? 'Morning. Two mugs on the sill. One of them still warm.' : 'Morning. A note on the dash: "Thursday?"') : '';
      if (cap) drawText(g, cap, VW / 2, VH * 0.2, fade > 0.5 ? '#c8b8d0' : CREAM, { align: 'center', outline: INK });
      if (t > 8.8) { this.hero(g, jI, 'run', Math.round(dx - 20 - (t - 8.8) * 40), gy, true, 9); this.hero(g, sI, 'wave', dx + 24, gy, true, 6); }
      if (t > 10.6) { g.globalAlpha = (t - 10.6) / 0.9; fr(g, INK, 0, 0, VW, VH); g.globalAlpha = 1; }
    }
    drawMerge(g) { // the halves run out of room between them; one screen; a van of their own pulls up
      const VW = this.VW, VH = this.VH, t = this.mT; if (t < 2.2) { this.drawLane(0); this.drawLane(1); this.composite(g); g.globalAlpha = clamp(t / 2.2, 0, 1) * 0.9; fr(g, '#ffe8c8', 0, 0, VW, VH); g.globalAlpha = 1; return; }
      const bg = this.mbg || (this.mbg = buildBackground('dawnroad', VH)); drawBackground(g, bg, t * 6, 0, VW, VH, this.t); const gy = Math.round(VH * 0.8); fr(g, '#4a4a58', 0, gy, VW, VH - gy); for (let x = -((t * 20) % 24); x < VW; x += 24) fr(g, GOLD, x, gy + 8, 10, 1);
      const sI = this.who(1), jI = this.who(0), vb = building('van'), vx = Math.round(clamp(VW + 60 - (t - 2.2) * 90, VW / 2 + 30, VW + 80));
      this.hero(g, sI, t > 6.4 ? 'cheer' : 'idle', VW / 2 - 30, gy, false, 6); g.drawImage(vb, vx - Math.round(vb.width / 2), gy - vb.height + 2);
      if (t > 4.6) this.hero(g, jI, t > 6.4 ? 'cheer' : 'wave', vx - 34, gy, true, 6);
      if (t < 3.2) { g.globalAlpha = 1 - (t - 2.2); fr(g, '#ffe8c8', 0, 0, VW, VH); g.globalAlpha = 1; }
      const cap = t < 4.6 ? 'One road.' : t < 7 ? 'Two years in somebody else\'s van. This one was theirs.' : '';
      if (cap) drawText(g, fitText(cap, VW - this.safe.l - this.safe.r - 16), VW / 2, Math.round(VH * 0.34), CREAM, { align: 'center', outline: INK }); if (t > 4 && t < 6) Audio.sfx && !this.honked && (this.honked = true, Audio.sfx('honk', 0.4));
    }
  };
}
