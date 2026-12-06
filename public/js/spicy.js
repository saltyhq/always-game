// SPICY DIALOGUE (Settings.spicy, ON by default; Jim approved, docs/spicy-lines.md).
// 1) Random barks: James says something dirty, Sarah answers eagerly or teases back. 2-3 per chapter, which levels get them is
//    rolled fresh each playthrough, and no pair repeats within a playthrough. Speech bubbles over the heroes in levels and hubs;
//    in Separate Ways (ch8, no levels) they arrive as texts on a phone overlay during the apart split minis.
//    Never in a cutscene, a boss, the 7-1 chase or a rhythm mini, and never touching input (drawn only).
// 2) The butt smack (ambient + tap your partner): see game.js spank*. Tame mode turns it into a hip bump.
// Toggle OFF: every pair has a tame flirty twin with the same id, so online both phones agree on WHICH pair; each phone shows its own setting.
import { Settings } from './ui.js';
import { Net } from './net.js';
import { Audio } from './audio.js';
import { drawText, textWidth, wrapText } from './font.js';
import { CHAPTERS } from './campaign.js';

const P = (id, ci, j, s, tj, ts) => ({ id, ci, j, s, tj, ts });
// ci: chapter index (0 = ch1 First Night ... 7 = ch8 Separate Ways), null = any chapter
export const BARK_PAIRS = [
  P('b01', null, 'Good lord, I need to be inside of you.', 'Mmm, yes please.', 'Good lord, you look good today.', 'Mmm, I know.'),
  P('b02', null, 'Throbbing at just the thought of ya.', 'Getting swollen for you too, oomf.', 'My heart\'s racing just thinking about ya.', 'Mine too, oomf.'),
  P('b03', null, 'Keep bending over like that and we are not finishing this level.', 'Who said I wanted to finish the level?', 'Keep smiling like that and I\'ll forget the whole level.', 'Good. Forget it with me.'),
  P('b04', null, 'You, me, no clothes, tonight. That\'s the plan.', 'Mmm. Best plan you\'ve ever had.', 'You, me, takeout, tonight. That\'s the plan.', 'Best plan you\'ve ever had.'),
  P('b05', null, 'I can\'t stop staring at that ass.', 'Then stop staring and grab it.', 'I can\'t stop staring at you.', 'Then come stare closer.'),
  P('b06', null, 'Tonight I\'m taking my time with you. All of you.', 'Promises, promises, pool boy.', 'Tonight I\'m cooking for you. Three courses.', 'Promises, promises, pool boy.'),
  P('b07', null, 'Every time you walk ahead of me I forget what we\'re doing.', 'I know. I walk like this on purpose.', 'Every time you laugh I forget what we\'re doing.', 'I know. I do it on purpose.'),
  P('b08', null, 'Skipping dinner tonight. Going straight to dessert.', 'Mmm, and I\'m dessert? Yes please.', 'Skipping dinner tonight. Straight to dessert.', 'Ice cream? Yes please.'),
  P('b09', null, 'How fast can we get home? Asking for a very hard reason.', 'Faster than you can say oomf.', 'How fast can we get home? I miss the couch.', 'Faster than you can say oomf.'),
  P('b10', null, 'Keep looking at me like that and I\'m taking you right here.', 'Mmm. Don\'t threaten me with a good time.', 'Keep looking at me like that and I\'m gonna blush.', 'Don\'t threaten me with a good time.'),
  P('b11', null, 'I want you so bad it\'s actually distracting.', 'Good. Stay distracted. I\'ll be waiting.', 'I like you so much it\'s actually distracting.', 'Good. Stay distracted.'),
  P('b12', null, 'Your lips. Later. Everywhere.', 'Everywhere? Mmm. Yes please.', 'Your laugh. Later. All night.', 'All night? Yes please.'),
  P('b13', null, 'I need you naked and bent over that couch tonight.', 'Say please and maybe.', 'I need you on that couch with me tonight. Movie night.', 'Say please and maybe.'),
  P('b14', null, 'Sweaty, dirty, out of breath... and we haven\'t even started yet.', 'Oh, we start the second we get home.', 'Sweaty, dirty, out of breath, and still into you.', 'Good. Stay that way.'),
  P('b15', null, 'That outfit is coming off the second we\'re alone.', 'Or you could rip it. I don\'t hate that.', 'That outfit is the best thing I\'ve seen all day.', 'I picked it for you.'),
  P('b16', null, 'Still thinking about last night. Can\'t walk straight.', 'Mmm, me neither. Round two?', 'Still thinking about last night. Best night ever.', 'Round two tonight?'),
  P('b17', null, 'Come here and let me taste you.', 'In public? ...Later. Definitely later.', 'Come here and let me kiss you.', 'In public? ...Okay. One.'),
  P('b18', null, 'You make me so hard it\'s embarrassing.', 'Good. I like you embarrassed.', 'You make me so nervous it\'s embarrassing.', 'Good. I like you nervous.'),
  P('b19', null, 'I\'m gonna make you forget your own name tonight.', 'Bold. I\'ll remember yours though. Loudly.', 'I\'m gonna make you laugh till you snort tonight.', 'Bold. You will though.'),
  P('b20', null, 'God, the things I want to do to you.', 'Mmm. Tell me later. In detail.', 'God, the things I want to do with you.', 'Tell me later. In detail.'),
  P('b21', null, 'If we weren\'t saving the world right now...', 'Then what? Finish that sentence tonight.', 'If we weren\'t saving the world right now...', 'Then what? Tell me tonight.'),
  P('b22', null, 'You on top tonight. That\'s not a question.', 'Mmm. Yes sir.', 'You pick the movie tonight. That\'s not a question.', 'Mmm. Yes sir.'),
  P('b23', null, 'Lock the door when we get in. Phones off.', 'Already planning it, oomf.', 'When we get in: blanket fort. Phones off.', 'Already planning it, oomf.'),
  P('b24', null, 'I\'m counting the minutes till I get my hands on you.', 'Count faster.', 'I\'m counting the minutes till we\'re on the couch.', 'Count faster.'),
  // chapter flavor
  P('c1a', 0, 'Rack \'em up. Then I\'m racking you up on that pool table.', 'Mmm. Loser\'s on top.', 'Rack \'em up. Loser buys the next round.', 'Mmm. Then you\'re buying.'),
  P('c1b', 0, 'First night and I already can\'t keep my hands to myself.', 'Who asked you to?', 'First night and I already can\'t stop grinning.', 'Who asked you to stop?'),
  P('c2a', 1, 'This city never sleeps. Neither are we tonight.', 'Mmm, yes please. Bring that energy home.', 'This city never sleeps. Let\'s not either.', 'Late night pizza? Yes please.'),
  P('c3a', 2, 'New Orleans heat. You. That little dress. I\'m done for.', 'Then let\'s skip the parade and go back to the room.', 'New Orleans heat, you, that little dress. I\'m done for.', 'Then buy me a beignet.'),
  P('c3b', 2, 'What happens in the Quarter stays in the hotel bed.', 'Mmm. Lots is gonna happen, then.', 'What happens in the Quarter stays in the Quarter.', 'Then let\'s make it good.'),
  P('c4a', 3, 'Cold cabin, one bed. Guess we\'ll have to make some heat.', 'Already ahead of you. Hot tub\'s step two.', 'Cold cabin, one blanket. Guess we\'ll share.', 'Already ahead of you. Cocoa\'s step two.'),
  P('c5a', 4, 'New apartment. Every room needs christening.', 'It\'s one room. We\'ll do it twice.', 'New apartment. Every room needs a dance party.', 'It\'s one room. We\'ll dance twice.'),
  P('c6a', 5, 'Saving the city all night makes me want you so bad.', 'Mmm. Hero sex. Yes please.', 'Saving the city all night makes me want a nap with you.', 'Mmm. Hero nap. Yes please.'),
  P('c7a', 6, 'Even on the bad days, I still want you. All of you.', 'Then come hold me tonight. Then more than hold me.', 'Even on the bad days, I still want you around.', 'Then come hold me tonight.'),
  P('c9a', 8, 'Pull over. Back seat. Now.', 'Mmm. Find a quiet road, pool boy.', 'Pull over. That sunset. Now.', 'Mmm. Find a quiet road, pool boy.'),
  P('c9b', 8, 'Motel tonight? I\'m breaking that bed.', 'Mmm, yes please. Ask for the room at the end.', 'Motel tonight? I\'m hogging the remote.', 'Fine. I\'m hogging the blankets.'),
  P('c10a', 9, 'Our own house, finally. Every room. Starting with the kitchen.', 'Mmm. Garden later. Kitchen now.', 'Our own house, finally. Every room gets a dance.', 'Garden later. Dance now.'),
];
// ch8 Separate Ways: the two of them apart, so the pairs arrive as texts on a phone overlay
export const TEXT_PAIRS = [
  P('t1', 7, 'Thought about you in the shower. Not clean thoughts.', 'Get home. Now.', 'Thinking about you this morning. Good thoughts.', 'Get home soon.'),
  P('t2', 7, 'Good lord, I need to be inside of you.', 'Mmm, yes please. Hurry.', 'Good lord, I miss you.', 'Mmm, me too. Hurry.'),
  P('t3', 7, 'Throbbing at just the thought of ya.', 'Getting swollen for you too, oomf.', 'Heart racing at just the thought of ya.', 'Same here, oomf.'),
  P('t4', 7, 'Counting the minutes till I get my hands on you again.', 'Already in bed. Waiting. No clothes.', 'Counting the minutes till I see you again.', 'Already on the couch. Saving your spot.'),
  P('t5', 7, 'Send me something to get me through this shift.', 'Check your other phone, pool boy.', 'Send me something to get me through this shift.', 'A picture of Luna. You\'re welcome.'),
];
// the butt smack / hip bump reaction barks (from whoever got smacked)
export const SPANK_REACT = ['Hey!', 'Mmm, again', ';)', 'Oh it\'s ON'];
export const BUMP_REACT = ['Hey!', 'Ha!', 'Bump back!', 'Oh it\'s ON'];
export const ALL_PAIRS = [...BARK_PAIRS, ...TEXT_PAIRS];
const BY_ID = Object.fromEntries(ALL_PAIRS.map(p => [p.id, p]));
// apart minis in Separate Ways get texts; rhythm minis never get anything
export const TEXT_MINIS = ['split1', 'split2', 'split3'];
export const PHONE_W = 150, PHONE_LW = PHONE_W - 30; // the ch8 phone overlay and the widest a text line can be
export const RHYTHM_MINIS = ['secondline', 'violin', 'spartaints', 'duet', 'karaoke', 'busker', 'kisscam'];

export function pairText(p, spicy = Settings.spicy !== false) { return spicy ? [p.j, p.s] : [p.tj, p.ts]; }

export const Spicy = {
  plans: {}, carry: {}, cur: null, show: null,
  // which steps of chapter ci can carry a bark: levels and hubs (not bosses, not the 4-1 Over My Head chase); ch8: the apart split minis
  eligibleSteps(ci) {
    const C = CHAPTERS[ci]; if (!C) return [];
    return C.steps.map(([type, id], si) => ({ type, id, si })).filter(s => (s.type === 'level' && s.id !== '4-1') || (s.type === 'mini' && TEXT_MINIS.includes(s.id))).map(s => s.si);
  },
  // the per-playthrough plan: 2 or 3 barks per chapter, spread over random eligible steps (rolled once per session)
  planFor(ci, rnd = Math.random) {
    if (this.plans[ci]) return this.plans[ci];
    const el = this.eligibleSteps(ci), q = 2 + (rnd() < 0.5 ? 1 : 0), plan = {};
    const sh = el.slice(); for (let i = sh.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [sh[i], sh[k]] = [sh[k], sh[i]]; }
    for (let n = 0; n < q && sh.length; n++) { const si = sh[n % sh.length]; plan[si] = (plan[si] || 0) + 1; }
    return (this.plans[ci] = { quota: q, steps: plan });
  },
  usedSet(app) { const pr = app.progress || (app.progress = {}); if (!Array.isArray(pr.spicyUsed)) pr.spicyUsed = []; return pr.spicyUsed; },
  // next unused pair for chapter ci: its own flavor lines first, then the general pool; never one already seen this playthrough
  pick(app, ci, text) {
    const used = this.usedSet(app); const pool = text ? TEXT_PAIRS : BARK_PAIRS;
    let cand = pool.filter(p => !used.includes(p.id) && (text || p.ci === ci));
    if (!cand.length && !text) cand = pool.filter(p => !used.includes(p.id) && p.ci === null);
    if (!cand.length) { // only after ~36 barks in one playthrough: let the oldest half come back rather than go silent
      const ids = pool.map(p => p.id); const old = used.filter(id => ids.includes(id)); old.slice(0, Math.ceil(old.length / 2)).forEach(id => used.splice(used.indexOf(id), 1));
      cand = pool.filter(p => !used.includes(p.id) && (text || p.ci === ci || p.ci === null));
    }
    if (!cand.length) return null;
    const p = cand[Math.floor(Math.random() * cand.length)]; used.push(p.id); return p;
  },
  // buildStep calls this for every step; only the host (or a solo/local phone) schedules
  enter(app, d, type, id) {
    if (this.cur && this.cur.left > 0) this.carry[this.cur.ci] = (this.carry[this.cur.ci] || 0) + this.cur.left; // didn't get to it: the next eligible step in the chapter takes it
    this.cur = null; this.show = null;
    const eligible = (type === 'level' && id !== '4-1') || (type === 'mini' && TEXT_MINIS.includes(id)); if (!eligible) return;
    const plan = this.planFor(d.ci); const n = (plan.steps[d.si] || 0) + (this.carry[d.ci] || 0); this.carry[d.ci] = 0; if (plan.steps[d.si]) plan.steps[d.si] = 0;
    this.cur = { ci: d.ci, si: d.si, id, text: type === 'mini', left: n, t: 0, next: 8 + Math.random() * 20 };
  },
  // can a bark show right now? (levels: both heroes up, no boss/chase/title card; minis: the apart split minis, mid-play)
  okNow(app) {
    const sc = app.scene; if (!sc || app.paused || (app.transT !== undefined && app.transT < app.transDur)) return false;
    if (this.cur && this.cur.text) return !!(sc.def && TEXT_MINIS.includes(sc.def.id || this.cur.id)) && sc.phase === 'play';
    if (!sc.players || sc.boss || sc.esc || sc.kind !== 'level' || sc.done || sc.titleT > 0) return false;
    if (sc.def && RHYTHM_MINIS.includes(sc.def.id)) return false;
    return sc.players.every(p => p.state === 'ok');
  },
  update(app, dt) {
    if (this.show) { this.show.t += dt; if (this.show.t > this.show.dur) this.show = null; }
    const c = this.cur; if (!c || c.left <= 0) return;
    if (app.mode === 'online' && !Net.isHost) return; // the host rolls; the guest gets 'spb'
    c.t += dt; if (c.t < c.next || this.show || !this.okNow(app)) return;
    const p = this.pick(app, c.ci, c.text); c.left--; c.next = c.t + 28 + Math.random() * 20; if (!p) return;
    this.start(app, p.id, c.text);
    if (app.mode === 'online') Net.send({ t: 'mg', e: 'spb', id: p.id, x: c.text ? 1 : 0 });
  },
  start(app, id, text) {
    const p = BY_ID[id]; if (!p) return; const [a, b] = pairText(p);
    const da = Math.min(4.4, Math.max(2.6, 1.4 + a.length * 0.05)), db = Math.min(4.2, Math.max(2.4, 1.3 + b.length * 0.05));
    this.show = { id, text: !!text, a, b, t: 0, da, db, dur: text ? da + db + 2.2 : da + db - 0.4 };
    if (text) Audio.sfx('select', 1.5, 0.4);
  },
  onNet(app, m) {
    if (!m || m.t !== 'mg') return false;
    if (m.e === 'spb') { if (!Net.isHost) { const u = this.usedSet(app); if (!u.includes(m.id)) u.push(m.id); this.start(app, m.id, !!m.x); } return true; }
    if (m.e === 'spk') { const sc = app.scene; if (sc && sc.spankFx) sc.spankFx(m.g | 0, false, m.r | 0); return true; }
    return false;
  },
  // levels: James's line over James, then Sarah's over Sarah (screen-space, clamped onscreen; never touches input)
  drawLevel(g, sc, cx, cy) {
    const s = this.show; if (!s || s.text || !sc.players) return;
    const J = sc.players.find(p => p.char === 'james'), S = sc.players.find(p => p.char === 'sarah'); const a = sc.app;
    if (J && s.t < s.da) speech(g, a, J.rx - cx, J.ry - cy - 30, s.a, '#5cc9b8', s.t, s.da);
    const t2 = s.t - (s.da - 0.4); if (S && t2 > 0 && t2 < s.db) speech(g, a, S.rx - cx, S.ry - cy - 30, s.b, '#ffd76a', t2, s.db);
  },
  // ch8 texts: a little phone drops in at the top-middle, his text, then her reply
  drawOverlay(g, app) {
    const s = this.show; if (!s || !s.text) return; const VW = app.VW, sf = app.safe;
    const w = PHONE_W, h = 92, k = Math.min(1, s.t * 4, (s.dur - s.t) * 4), x = Math.round(VW / 2 - w / 2), y = Math.round(sf.t + 4 - (1 - k) * (h + 10));
    g.fillStyle = '#1a1220'; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = '#2a2a34'; g.fillRect(x, y, w, h); g.fillStyle = '#f4f0ea'; g.fillRect(x + 3, y + 9, w - 6, h - 14);
    g.fillStyle = '#4a4a56'; g.fillRect(x + w / 2 - 8, y + 3, 16, 2);
    drawText(g, 'SARAH  <3', x + 6, y + 11, '#8a7a6a');
    const lw = PHONE_LW; let yy = y + 21;
    const bub = (txt, mine) => { const L = wrapText(txt, lw).slice(0, 3); const bw = Math.max(...L.map(l => textWidth(l))) + 8, bh = L.length * 8 + 4, bx = mine ? x + w - 7 - bw : x + 7;
      g.fillStyle = mine ? '#3a8ae8' : '#d8d4e0'; g.fillRect(bx, yy, bw, bh); L.forEach((l, i) => drawText(g, l, bx + 4, yy + 3 + i * 8, mine ? '#ffffff' : '#2a2030')); yy += bh + 4; };
    if (s.t > 0.35) bub(s.a, true); else drawText(g, '...', x + w - 20, yy + 2, '#8a8a9a');
    if (s.t > s.da) bub(s.b, false); else if (s.t > s.da - 1.1) drawText(g, '...', x + 10, yy + 2, '#8a8a9a');
  },
};

// a wrapped speech bubble that pops in, stays put over the speaker, and never leaves the screen
export function speech(g, app, x, y, text, edge, t, dur) {
  const VW = app.VW, sf = app.safe || { l: 0, r: 0, t: 0 }; const L = wrapText(text, 150).slice(0, 3);
  const w = Math.max(...L.map(l => textWidth(l))) + 10, h = L.length * 8 + 6; const pop = Math.min(1, t * 8), fade = Math.min(1, (dur - t) * 5);
  const bx = Math.round(Math.max(sf.l + 2, Math.min(VW - sf.r - w - 2, x - w / 2))), by = Math.round(Math.max(sf.t + 22, y - h - (1 - pop) * 4));
  g.globalAlpha = Math.max(0, fade); g.fillStyle = '#1a1220'; g.fillRect(bx - 1, by - 1, w + 2, h + 2); g.fillStyle = edge; g.fillRect(bx, by, w, h); g.fillStyle = '#fff6e0'; g.fillRect(bx + 1, by + 1, w - 2, h - 2);
  const tx = Math.round(Math.max(bx + 3, Math.min(bx + w - 4, x))); if (by + h < y + 4) { g.fillStyle = '#1a1220'; g.fillRect(tx - 1, by + h, 3, 3); g.fillStyle = edge; g.fillRect(tx, by + h, 1, 2); }
  L.forEach((l, i) => drawText(g, l, bx + 5, by + 3 + i * 8, '#3a2a40')); g.globalAlpha = 1;
  return { x: bx, y: by, w, h, lines: L.length };
}
