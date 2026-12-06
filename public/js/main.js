// ALWAYS: app shell (scaling, loop, scenes, campaign flow, saves, networking glue).
import { Spicy } from './spicy.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { Cinema } from './cinema.js';
import { Net } from './net.js';
import { Perf, drawPerfHud } from './perf.js';
import { mkCanvas, clamp } from './util.js';
import { drawText, wrapText, textWidth, fitText } from './font.js';
import { icon } from './icons.js';
import { HEROES, NPCS, buildHero, buildNPC, buildEnemies, portrait, flipCanvas, heroGray } from './chars.js';
import { CHAPTERS, LEVELS, BOSSES, SECRETS, CHALLENGES, artifactInfo, grayAt } from './campaign.js';
import { LevelScene } from './game.js';
import { SCENES } from './story.js';
import { CutScene } from './cutscene.js';
import { Billiards } from './billiards.js';
import { PingPong } from './pingpong.js';
import { MiniGames } from './minis.js';
import { SkipHold } from './skiphold.js';
import { CUT_KEEPS, MINI_KEEPS } from './campaign.js';
import { TitleScene, LobbyScene, JoinScene, MapScene, JournalScene, ResultsScene, CreditsScene, SpartScene, PauseOverlay, SettingsScene, Settings, ease, badgeText, pingColor } from './ui.js';

const canvas = document.getElementById('screen'); const ctx = canvas.getContext('2d', { alpha: false });
const STEP_KEY = (ci, si) => { const st = CHAPTERS[ci] && CHAPTERS[ci].steps[si]; return st ? ci + ':' + st[0] + ':' + st[1] : null; };
const LAYOUT = CHAPTERS.map(c => c.steps.map(s => s[1]).join(',')).join('|');
const DEFAULT_PROGRESS = () => ({ v: 2, layout: LAYOUT, doneIds: {}, done: {}, cur: { ci: 0, si: 0 }, gems: 0, lgems: {}, artifacts: [], secrets: {}, extras: {}, pvCount: 0, stats: {} });

const app = window.app = {
  VW: 400, VH: 184, s: 4, dpr: 1, safe: { l: 0, r: 0, t: 0, b: 0 }, mode: null, chars: ['james', 'sarah'], scene: null, paused: null,
  progress: DEFAULT_PROGRESS(), toasts: [], shakeT: 0, shakeX: 0, shakeY: 0, portraits: {}, isIOS: /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  standalone: window.navigator.standalone || matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches,
  init() {
    this.heroSprites = {}; this.gray = -1; this.setGray(0);
    this.npcSprites = {}; for (const k in NPCS) this.npcSprites[k] = buildNPC(NPCS[k]);
    this.enemySprites = buildEnemies();
    this.flipCache = new Map();
    try { const st = JSON.parse(localStorage.getItem('always_settings') || '{}'); if (typeof st.musVol === 'number') Audio.setMusic(st.musVol); else if (st.music === false) Audio.setMusic(false); if (typeof st.sfxVol === 'number') Audio.setSfx(st.sfxVol); else if (st.sfx === false) Audio.setSfx(false); if (typeof st.ambVol === 'number') Audio.setAmb(st.ambVol); if (typeof st.voiceVol === 'number') Audio.setVoice(st.voiceVol); if (st.muted) Audio.muted = true; if (st.haptics === false) Settings.haptics = false; if (st.motion === false) Settings.motion = false; if (st.textSpeed) Settings.textSpeed = st.textSpeed; if (st.spicy === false) Settings.spicy = false; if (st.showFps) Perf.show = true; if (st.quality === 'high' || st.quality === 'low') Perf.qualityPref = st.quality; if (st.motion === undefined && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) Settings.motion = false; } catch (e) {}
    if (new URLSearchParams(location.search).has('fps')) Perf.show = true; // the FPS readout lives behind ?fps now (its settings slot became SPICY DIALOGUE)
    if (Perf.show || new URLSearchParams(location.search).get('perf') === '1') Perf.enableCounting(() => this.bg);
    Input.init(canvas); Input.onFirstGesture = () => Audio.unlock();
    this.resize(); window.addEventListener('resize', () => this.resize()); window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
    if (window.visualViewport) window.visualViewport.addEventListener('resize', () => this.resize());
    this.wireNet();
    if (window.ALWAYS_PREVIEW) { const t = document.createElement('div'); t.textContent = 'PREVIEW'; t.style.cssText = 'position:fixed;left:max(4px,env(safe-area-inset-left));bottom:max(2px,env(safe-area-inset-bottom));z-index:5;font:700 9px ui-monospace,Menlo,monospace;letter-spacing:1px;color:#ffd75e;background:rgba(26,18,32,.55);padding:1px 4px;border-radius:2px;opacity:.7;pointer-events:none'; document.body.appendChild(t); }
    const params = new URLSearchParams(location.search); const room = params.get('room');
    if (room) { this.joinOnline(room.toUpperCase()); } else this.goto({ s: 'title' });
    this.last = performance.now(); this.acc = 0; this.lastFrameAt = this.last;
    this._queue();
    // rAF stops or drops to a crawl when a phone is locked, the tab is backgrounded, or a browser throttles a hidden WebView.
    // A short interval keeps online games (and mini wall-clock ends) moving whenever the OS still lets timers run; when
    // the phone wakes, visibilitychange pumps a frame immediately so an overdue mini finishes instead of resuming mid-stall.
    if (!this.pumpId) this.pumpId = setInterval(() => { const sc = this.scene; if (sc && sc.wallCheck) sc.wallCheck(); if (performance.now() - this.lastFrameAt > 200) { this._fromPump = true; try { this.frame(performance.now()); } finally { this._fromPump = false; } } }, 200);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.mode && this.mode !== 'online' && this.scene && this.scene.players) this.paused = new PauseOverlay(this);
      if (!document.hidden) this.frame(performance.now());
    });
  },
  flipped(c) { let f = this.flipCache.get(c); if (!f) { f = flipCanvas(c); this.flipCache.set(c, f); } return f; },
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3); const w = window.innerWidth, h = window.innerHeight;
    const dw = Math.round(w * dpr), dh = Math.round(h * dpr);
    let s = Math.max(1, Math.round(dh / 184)); let VH = Math.floor(dh / s); if (VH < 150 && s > 1) { s--; VH = Math.floor(dh / s); }
    let VW = Math.floor(dw / s);
    this.portrait = h > w * 1.1;
    this.s = s; this.dpr = dpr; this.VW = VW; this.VH = VH;
    if (Perf.legacy) { canvas.width = dw; canvas.height = dh; canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; [this.buf, this.bg] = mkCanvas(VW, VH); }
    else {
      // The game draws straight into a VW x VH canvas (~400x190) and the browser scales it up with nearest-neighbour: each game pixel is exactly
      // `s` device pixels, so it looks identical to the old big-canvas blit, but we no longer fill + copy ~3.8 million pixels on every frame.
      canvas.width = VW; canvas.height = VH; canvas.style.width = (VW * s / dpr) + 'px'; canvas.style.height = (VH * s / dpr) + 'px';
      this.buf = canvas; this.bg = ctx; ctx.imageSmoothingEnabled = false;
    }
    const sp = getComputedStyle(document.getElementById('safe')); const k = dpr / s;
    this.safe = { t: Math.ceil(parseFloat(sp.paddingTop) * k) || 0, r: Math.ceil(parseFloat(sp.paddingRight) * k) || 0, b: Math.ceil(parseFloat(sp.paddingBottom) * k) || 0, l: Math.ceil(parseFloat(sp.paddingLeft) * k) || 0 };
    Input.toGame = (cx, cy) => [cx * dpr / s, cy * dpr / s];
    Input.layout.W = VW;
    if (this.scene && this.scene.onResize) this.scene.onResize();
  },
  // ---------------- scenes ----------------
  goto(d, localOnly) {
    if (this.mode === 'online' && Net.isHost && !localOnly) Net.send({ t: 'scene', d, chars: this.chars, prog: this.progress }, true); // reliable: queued if the guest is away, flushed on rejoin
    this.desc = d; this.build(d);
  },
  startTransition(d) {
    // scrapbook page turn: snapshot the old screen and peel it away over the new one
    if (!this.buf || !this.scene || this.portrait) return; const w = this.buf.width, h = this.buf.height;
    if (!this.transCv || this.transCv.width !== w || this.transCv.height !== h) { this.transCv = document.createElement('canvas'); this.transCv.width = w; this.transCv.height = h; }
    const tg = this.transCv.getContext('2d'); tg.clearRect(0, 0, w, h); tg.drawImage(this.buf, 0, 0); this.transT = 0; this.transDur = Settings.motion ? 0.38 : 0.22;
    this.transDir = (d.s === 'title' || d.s === 'map' && this.desc && this.desc.s === 'journal') ? -1 : 1;
  },
  drawTransition(g) {
    if (this.transT === undefined || this.transT >= this.transDur || !this.transCv) return; const k = this.transT / this.transDur, VW = this.VW, VH = this.VH;
    if (!Settings.motion) { g.globalAlpha = 1 - ease.out(k); g.drawImage(this.transCv, 0, 0, VW, VH); g.globalAlpha = 1; return; }
    const e = ease.inOut(k), dx = Math.round(e * VW * this.transDir);
    g.drawImage(this.transCv, 0, 0, VW, VH, -dx, 0, VW, VH);
    const edge = this.transDir > 0 ? VW - dx : -dx; g.fillStyle = 'rgba(20,12,28,0.45)'; for (let i = 0; i < 6; i++) { g.globalAlpha = (1 - i / 6) * (1 - e); g.fillRect(this.transDir > 0 ? edge + i * 2 : edge - i * 2 - 2, 0, 2, VH); }
    g.globalAlpha = 1; g.fillStyle = '#f2e4c4'; g.fillRect(this.transDir > 0 ? edge - 1 : edge, 0, 1, VH);
  },
  back() { this.goto(this.prevDesc && this.prevDesc.s !== 'journal' ? this.prevDesc : { s: 'map' }, true); },
  build(d) {
    Cinema.reset();
    if (Audio.songHold && d && d.s !== 'credits') Audio.holdSong(false); // the June Christy hold ends once the credits are left
    this.startTransition(d);
    Perf.hold = performance.now() + 2500;
    if (d.s !== 'journal' && d.s !== 'settings') this.prevDesc = d;
    Input.padMode = false; this.toasts = []; const mus = (n) => Audio.play(n);
    switch (d.s) {
      case 'title': this.scene = new TitleScene(this); if (Audio.ctx) mus('title'); break;
      case 'lobby': this.scene = new LobbyScene(this); mus('title'); break;
      case 'join': this.scene = new JoinScene(this); break;
      case 'map': this.scene = new MapScene(this, d); mus('title'); break;
      case 'journal': this.scene = new JournalScene(this); break;
      case 'settings': this.scene = new SettingsScene(this); break;
      case 'results': this.scene = new ResultsScene(this, d); Audio.play('mini'); break;
      case 'credits': this.scene = new CreditsScene(this); break;
      case 'spartshift': this.scene = new SpartScene(this); break;
      case 'xmini': this.scene = MiniGames.make(d.id, this); Audio.play((this.scene.def && this.scene.def.music) || 'mini'); Audio.setEnv(this.scene.def || { music: d.id }, d.id); break; // postcard extras (side games no longer on the main path)
      case 'spart': this.scene = MiniGames.make('spartaints', this); Audio.play('spart'); Audio.setEnv({ music: 'spart' }, 'spartaints'); break;
      case 'step': this.buildStep(d); break;
      case 'secret': { const cfg = SECRETS[d.id]; this.progress.secrets[d.id] = true; this.scene = new LevelScene(this, { kind: 'secret', id: 'secret-' + d.id, cfg: { ...cfg, artifact: cfg.artifact }, sub: 'Secret co-op room' }); Input.padMode = true; mus('mini'); break; }
      case 'challenge': { const cfg = CHALLENGES[d.id]; this.scene = new LevelScene(this, { kind: 'challenge', id: 'chal-' + d.id, cfg, sub: 'Challenge' }); Input.padMode = true; mus(cfg.music); Audio.setEnv(cfg, d.id); break; }
    }
  },
  buildStep(d) {
    const C = CHAPTERS[d.ci]; const [type, id] = C.steps[d.si]; this.cur = { ci: d.ci, si: d.si };
    if (this.mode !== 'online' || Net.isHost) { this.progress.cur = { ci: d.ci, si: d.si }; this.save(); }
    const gl = grayAt(d.ci, d.si);
    if (type === 'cut') { this.setGray(gl, true); this.scene = new CutScene(this, id, { gray: gl }); Audio.play(id === 'ending' ? 'ending' : (SCENES[id] && SCENES[id].music) || C.music); Audio.setEnv(SCENES[id] || {}, id); }
    else if (type === 'level') { const cfg = LEVELS[id]; this.scene = new LevelScene(this, { kind: 'level', id, ci: d.ci, cfg, spawn: d.spawn, collected: d.collected, sub: C.title }); Input.padMode = true; if (cfg.song) Audio.playSong(cfg.song); else Audio.play(cfg.music || C.music); Audio.setEnv(cfg, id); this.setGray(gl); }
    else if (type === 'boss') { const cfg = BOSSES[id]; this.scene = new LevelScene(this, { kind: 'boss', id, ci: d.ci, cfg, sub: cfg.sub }); Input.padMode = true; Audio.play(cfg.music || 'boss'); Audio.setPhase(0); Audio.setEnv(cfg, id); this.setGray(gl); }
    else if (type === 'mini') { this.setGray(gl); this.scene = id === 'billiards' ? new Billiards(this) : id === 'pingpong' ? new PingPong(this) : MiniGames.make(id, this); if (this.scene.def && this.scene.def.quiet) Audio.stop(); else Audio.play((this.scene.def && this.scene.def.music) || 'mini'); Audio.setEnv((this.scene.def) || { music: id }, id); }
    Spicy.enter(this, d, type, id); // spicy barks: is this step one of the chapter's 2-3 rolled bark spots?
    Audio.ringDuck(type === 'cut'); // a ringing Hypotheticals ducks under the next cutscene's dialogue, not under gameplay
  },
  grayAt(ci, si) { return grayAt(ci, si); },
  // ch8: Sarah wears his cap from the goodbye until the reunion hands it back (years_later and Spartaints: his again)
  capAt(ci, si) { const C = CHAPTERS[ci]; if (C && !C.capSwap && si != null) { const g = C.steps.findIndex(s => s[1] === 'goodbye'); if (g >= 0 && si > g) return true; } if (!C || !C.capSwap) return false; const back = C.steps.findIndex(s => s[1] === 'reunion'); return si == null || back < 0 || si < back; },
  // GRAY HAIR: point heroSprites.james / .sarah (and the cap-swap variants) at the sets for gray level L. Everything that draws
  // the heroes (levels, minis, cutscenes, HUD faces, toasts) reads these, so the whole game shows the moment's gray.
  // In Separate Ways Sarah wears James's cap (noCap: cutscenes handle the swap themselves).
  setGray(L, noCap) {
    const a = this.heroSprites, cap = !noCap && this.cur && this.capAt(this.cur.ci, this.cur.si);
    a.james_nocap = heroGray('james', L, 'nocap'); a.sarah_cap = heroGray('sarah', L, 'cap'); a.james_base = heroGray('james', L); a.sarah_base = heroGray('sarah', L);
    a.james = cap ? a.james_nocap : a.james_base; a.sarah = cap ? a.sarah_cap : a.sarah_base;
    if (L === this.gray && this.faces) return; this.gray = L;
    this.faces = { james: this.faceAt('james', L), sarah: this.faceAt('sarah', L) };
  },
  faceAt(k, L) { const ck = k + L; this._faces = this._faces || {}; if (!this._faces[ck]) { const [c, g] = mkCanvas(12, 12); g.drawImage(heroGray(k, L).idle[0][0], 3, 0, 14, 14, 0, 0, 12, 12); this._faces[ck] = c; } return this._faces[ck]; },
  startStep(ci, si) { this.goto({ s: 'step', ci, si }); },
  restartStep() { if (this.desc) this.goto({ ...this.desc, spawn: undefined }); },
  nextStep() {
    const { ci, si } = this.cur; this.awardStepKeep(ci, si); this.markDone(ci, si); this.save();
    if (this.desc && this.desc.replay) { this.goto({ s: 'map', ci, tab: 'extras' }); return; }
    if (si + 1 < CHAPTERS[ci].steps.length) this.startStep(ci, si + 1);
    else if (ci + 1 < CHAPTERS.length) { this.progress.cur = { ci: ci + 1, si: 0 }; this.save(); this.startStep(ci + 1, 0); }
    else this.goto({ s: 'credits' });
  },
  stepFinished() { if (this.mode === 'online' && !Net.isHost) { Net.send({ t: 'ev2', e: 'cutdone' }, true); return; } this.nextStep(); },
  levelComplete(sum) {
    if (this.mode === 'online' && !Net.isHost) return;
    const d = this.desc; this.progress.stats.revives = (this.progress.stats.revives || 0) + (sum.revives || 0);
    if (sum.key) this.gotArtifact(sum.key, true);
    if (d.s === 'secret' || d.s === 'challenge') { this.progress.extras[d.id] = true; this.save(); const ret = d.ret; this.goto({ s: 'results', sum, title: d.s === 'secret' ? SECRETS[d.id].name : CHALLENGES[d.id].name, ret, kind: d.s }); return; }
    this.markDone(this.cur.ci, this.cur.si); this.save();
    const C = CHAPTERS[this.cur.ci]; const [type, id] = C.steps[this.cur.si];
    this.goto({ s: 'results', sum, title: type === 'boss' ? BOSSES[id].name : id + ' ' + LEVELS[id].name, ci: this.cur.ci, si: this.cur.si });
  },
  afterResults(d) {
    if (d.ret) { this.goto({ s: 'step', ci: d.ret.ci, si: d.ret.si, spawn: { x: d.ret.x, y: d.ret.y }, collected: d.ret.collected }); return; }
    if (d.kind) { this.goto({ s: 'map' }); return; }
    this.cur = { ci: d.ci, si: d.si }; this.nextStep();
  },
  enterSecret(room, ret) { this.goto({ s: 'secret', id: room, ret: { ...ret, ci: this.cur.ci, si: this.cur.si } }); Audio.sfx('secret'); },
  miniDone(name, res) {
    if (name === 'billiards') { this.progress.stats.billiardsWinner = this.progress.stats.billiardsWinner || res.winner; this.gotArtifact('k1', true); }
    if (name === 'pingpong') { this.progress.stats.bestRally = Math.max(this.progress.stats.bestRally || 0, res.best || 0); this.gotArtifact('k2', true); }
    if (name === 'comedy') this.progress.stats.bestLaugh = Math.max(this.progress.stats.bestLaugh || 0, res.score || 0);
    if (name === 'dogs') { this.progress.dogs = true; const ans = (this.progress.stats.answers || {}).dog_pick; if (this.progress.dogPick == null) this.progress.dogPick = [3, 1, 2][ans] ?? 3; this.save(); }
    if (name === 'jewel' && res && res.charm) { this.progress.jewelCharm = res.charm; if (res.ring) this.progress.ring = res.ring; this.save(); }
    if (name === 'spartaints') { this.progress.spartUnlocked = true; const SP = this.progress.spart = this.progress.spart || { best: {}, stars: {}, daily: {}, shifts: 0 }; SP.shifts = (SP.shifts || 0) + 1; if (res && res.practiced) SP.practiced = true; if (res && Array.isArray(res.dishes)) { SP.menu = SP.menu || {}; for (const k of res.dishes) SP.menu[k] = 1; } if (res && res.shift) { SP.best[res.shift] = Math.max(SP.best[res.shift] || 0, res.score || 0); SP.stars[res.shift] = Math.max(SP.stars[res.shift] || 0, res.stars || 0); if (res.shift === 'daily') { SP.daily = SP.daily || {}; const dk = 'daily:' + new Date().toDateString(); SP.daily[dk] = Math.max(SP.daily[dk] || 0, res.score || 0); } } this.save(); if (this.desc && this.desc.s === 'spart') { this.goto({ s: 'spartshift' }); return; } }
    if (res && res.key) this.gotArtifact(res.key, true);
    if (res && Array.isArray(res.keys)) for (const k of res.keys) this.gotArtifact(k, true);
    if (this.desc && this.desc.s === 'step') this.nextStep(); else if (this.desc && this.desc.s === 'xmini') { this.progress.extras['xm_' + name] = true; this.save(); this.goto({ s: 'map', ci: this.desc.ci || 0, tab: 'extras' }); } else this.goto({ s: 'map' });
  },
  gemCollected(levelId, gemId) { const L = this.progress.lgems[levelId] = this.progress.lgems[levelId] || []; if (!L.includes(gemId)) { L.push(gemId); this.progress.gems++; } },
  gotArtifact(id, silent) {
    if (!this.progress.artifacts.includes(id)) { this.progress.artifacts.push(id); this.save(); }
    const info = artifactInfo(id); if (!silent && info) this.toast([{ who: 'narr', text: 'Artifact found: ' + info.name + '! Its story is in the ALBUM.' }], true);
  },
  chapterUnlocked(i) { return !!window.ALWAYS_PREVIEW || i === 0 || this.chapterDone(i - 1) || Object.keys(this.progress.done).some(k => k.startsWith(i + '-')); },
  chapterDone(i) { return CHAPTERS[i].steps.every((_, si) => this.progress.done[i + '-' + si]); },
  stepUnlocked(ci, si) { return !!window.ALWAYS_PREVIEW || this.chapterUnlocked(ci) && (si === 0 || this.progress.done[ci + '-' + (si - 1)] || this.progress.done[ci + '-' + si]); },
  // ---------------- saves ----------------
  loadProgress() { try { const p = JSON.parse(localStorage.getItem('always_progress') || 'null'); if (p && p.v === 2) { this.progress = { ...DEFAULT_PROGRESS(), ...p }; this.migrateProgress(); } } catch (e) {} },
  // step lists change between versions (new scenes, minis, explore hubs). Done steps are also stored by id, so saves survive.
  migrateProgress() {
    const P = this.progress; if (P.layout === LAYOUT) return; P.doneIds = P.doneIds || {}; const had = Object.keys(P.doneIds).length; const old = P.done || {}; P.done = {};
    CHAPTERS.forEach((ch, ci) => { if (had) ch.steps.forEach((st, si) => { if (P.doneIds[STEP_KEY(ci, si)]) P.done[ci + '-' + si] = true; });
      else { let mx = -1; for (const k in old) { const [c, s2] = k.split('-').map(Number); if (c === ci) mx = Math.max(mx, s2); } for (let si = 0; si <= Math.min(mx, ch.steps.length - 1); si++) { P.done[ci + '-' + si] = true; P.doneIds[STEP_KEY(ci, si)] = true; } } });
    P.layout = LAYOUT; if (P.cur) P.cur.si = Math.min(P.cur.si, CHAPTERS[P.cur.ci] ? CHAPTERS[P.cur.ci].steps.length - 1 : 0); this.save();
  },
  markDone(ci, si) { this.progress.done[ci + '-' + si] = true; (this.progress.doneIds = this.progress.doneIds || {})[STEP_KEY(ci, si)] = true; },
  // unobtrusive keepsake banner (top-right, slides in, 2.4 s); full memory caption lives in the album
  lunaRevived() { const id = 'm418'; if (!this.progress.artifacts.includes(id)) { this.gotArtifact(id, true); this.keepToast(id); if (this.mode === 'online') Net.send({ t: 'keep', id }); } },
  keepToast(id) { const info = artifactInfo(id); if (!info) return; (this.keepQ = this.keepQ || []).push({ id, t: 0 }); },
  drawKeepBanner(g) {
    const q = this.keepQ; if (!q || !q.length) return; const b = q[0]; const now = performance.now(); b.w0 = b.w0 || now; b.t = (now - b.w0) / 1000; if (b.t > 2.6) { q.shift(); return; } // wall clock: never stuck mid-slide
    // stays fully inside the safe area at every size: width capped to the safe width, label fitted, a short slide (not off-screen)
    const info = artifactInfo(b.id); const VW = this.VW, s = this.safe; const maxW = Math.min(VW * 0.6, VW - s.l - s.r - 8); const label = fitText('Keepsake: ' + info.name, maxW - 26); const w = Math.min(textWidth(label) + 26, maxW);
    const k = Settings.motion ? Math.min(1, b.t / 0.25, (2.6 - b.t) / 0.3) : (b.t < 2.3 ? 1 : 0); const x = Math.round(VW - s.r - 4 - w + (Settings.motion ? (1 - k) * 10 : 0)), y = s.t + (this.scene && this.scene.players && ((this.toasts && this.toasts[0]) || this.scene.titleT > 0) ? 70 : 26); // under a dialogue toast, never on top of it
    g.save(); g.beginPath(); g.rect(s.l, 0, VW - s.l - s.r, this.VH); g.clip();
    g.globalAlpha = Math.max(0, k); g.fillStyle = '#1a1220'; g.fillRect(x - 1, y - 1, w + 2, 16); g.fillStyle = '#f2e4c4'; g.fillRect(x, y, w, 14); g.fillStyle = '#ffd75e'; g.fillRect(x, y, 2, 14);
    g.drawImage(icon(info.shape, info.c1, info.c2), x + 4, y + 1); drawText(g, label, x + 19, y + 4, '#3a2018'); g.globalAlpha = 1; g.restore();
  },
  awardStepKeep(ci, si) { const st = CHAPTERS[ci] && CHAPTERS[ci].steps[si]; if (!st) return; const k = st[0] === 'cut' ? CUT_KEEPS[st[1]] : st[0] === 'mini' ? MINI_KEEPS[st[1]] : null; if (k && !this.progress.artifacts.includes(k.id)) { this.gotArtifact(k.id, true); this.keepToast(k.id); if (this.mode === 'online') Net.send({ t: 'keep', id: k.id }); } },
  save() {
    if (this.mode === 'online' && !Net.isHost) return;
    try { localStorage.setItem('always_progress', JSON.stringify(this.progress)); } catch (e) {}
    if (this.mode === 'online') Net.sendCtl({ c: 'save', data: this.progress });
  },
  saveSettings() { try { localStorage.setItem('always_settings', JSON.stringify({ music: Audio.musicOn, sfx: Audio.sfxOn, musVol: Audio.musVol, sfxVol: Audio.sfxVol, ambVol: Audio.ambVol, voiceVol: Audio.voiceVol, muted: Audio.muted, haptics: Settings.haptics, motion: Settings.motion, textSpeed: Settings.textSpeed, spicy: Settings.spicy, showFps: Perf.show, quality: Perf.qualityPref })); } catch (e) {} },
  // ---------------- online ----------------
  hostOnline() { this.openRoom(false); },
  hostDirect() { this.openRoom(true); },
  openRoom(wantDirect) {
    this.mode = 'online'; this.wantDirect = !!wantDirect; this.loadProgress(); this.chars = ['james', 'sarah'];
    let code = null; try { code = localStorage.getItem('sbs_room'); } catch (e) {}
    Net.connect('host', code); this.goto({ s: 'lobby' }, true);
  },
  joinOnline(code) { this.mode = 'online'; this.wantDirect = false; Net.connect('guest', code); this.goto({ s: 'lobby' }, true); },
  inviteLink() { return location.origin + location.pathname + '?room=' + Net.code; },
  async invite() {
    const url = this.inviteLink(); const text = 'Play ALWAYS with me! Two friends, one long road. Tap to join my room ' + Net.code + ':';
    this.sharedNative = false;
    if (navigator.share) { try { await navigator.share({ title: 'Always', text, url }); this.sharedNative = true; return; } catch (e) { if (e && e.name === 'AbortError') { this.sharedNative = true; return; } } }
    try { await navigator.clipboard.writeText(text + ' ' + url); } catch (e) { const i = document.getElementById('codeInput'); i.value = url; i.select(); try { document.execCommand('copy'); } catch (e2) {} }
  },
  swapChars() { if (this.mode === 'online' && !Net.isHost) { Net.send({ t: 'ev2', e: 'swapchars' }, true); return; } this.chars = [this.chars[1], this.chars[0]]; if (this.mode === 'online') Net.send({ t: 'chars', chars: this.chars }); },
  wireNet() {
    Net.on('direct', () => { this.toast([{ who: 'narr', text: 'Direct connection! Playing phone to phone.' }]); });
    Net.on('directfail', () => { this.toast([{ who: 'narr', text: "Couldn't connect Direct. You'll play online instead. Make sure both phones are on the same WiFi, not a guest network." }]); });
    Net.on('directoff', (m) => { if (m && (m.reason === 'test' || m.reason === 'leave' || m.reason === 'peer-left')) return; this.toast([{ who: 'narr', text: "Direct dropped. Playing online now. Make sure both phones are on the same WiFi, not a guest network." }]); });
    Net.on('guest', () => { Audio.sfx('join'); this.toast([{ who: 'narr', text: 'Your friend joined! Together again.' }]); if (this.desc && this.desc.s !== 'lobby') { const sc = this.scene; const gp = sc && sc.players && sc.players[1] ? { x: Math.round(sc.players[1].x), y: Math.round(sc.players[1].y), hp: sc.players[1].hp } : null; Net.send({ t: 'scene', d: this.desc, chars: this.chars, prog: this.progress, sync: true, gp }); } else Net.send({ t: 'chars', chars: this.chars, prog: this.progress }); });
    Net.on('hosted', (m) => { if (m.save && m.save.v === 2) { const local = this.progress; const srv = m.save; if (Object.keys(srv.done || {}).length > Object.keys(local.done || {}).length) this.progress = { ...DEFAULT_PROGRESS(), ...srv }; } if (m.guest) Net.emit('guest', {}); });
    Net.on('guestleft', () => { Audio.sfx('leave'); this.toast([{ who: 'narr', text: 'Your friend dropped out. They can rejoin with the same link; the game keeps going.' }]); });
    Net.on('hostleft', () => { this.toast([{ who: 'narr', text: 'The host disconnected. Waiting for them to come back...' }]); });
    Net.on('hostback', () => { Net.send({ t: 'ev2', e: 'resync' }, true); });
    Net.on('joined', () => { Audio.sfx('join'); if (this.desc && this.desc.s !== 'join' && this.desc.s !== 'lobby') Net.send({ t: 'ev2', e: 'resync' }, true); });
    Net.on('error', (m) => { Audio.sfx('error'); if (Net.code) this.toast([{ who: 'narr', text: (m && m.msg) || 'Connection issue. Rejoining...' }]); else if (this.desc && this.desc.s !== 'join') this.goto({ s: 'join' }, true); });
    Net.on('scene', (m) => { if (Net.isHost) return; this.chars = m.chars; if (m.prog) this.progress = m.prog;
      // reconnect resume: already in that exact scene => keep playing (no reset); otherwise build it and put me back where I was
      const same = m.sync && !m.force && this.desc && this.scene && JSON.stringify(this.desc) === JSON.stringify(m.d); this.hostKey = this.descKey(m.d); this.syncBad = 0; this.resumed = !!same; if (same) return;
      if (m.d.s === 'step') this.cur = { ci: m.d.ci, si: m.d.si }; this.desc = m.d; this.build(m.d);
      const sc = this.scene; if (m.sync && m.gp && sc && sc.players && sc.players[1]) { const p = sc.players[1]; p.x = p.rx = m.gp.x; p.y = p.ry = m.gp.y; p.hp = Math.max(1, m.gp.hp || p.hp); p.safe = { x: p.x, y: p.y }; if (sc.snapCam) sc.snapCam(); } });
    Net.on('keep', (m) => { if (!Net.isHost) { if (!this.progress.artifacts.includes(m.id)) this.progress.artifacts.push(m.id); this.keepToast(m.id); } });
    Net.on('chars', (m) => { if (!Net.isHost) { this.chars = m.chars; if (m.prog) this.progress = m.prog; } });
    Net.on('toast', (m) => { if (!Net.isHost) this.toast(m.lines, false); });
    Net.on('mapsel', (m) => { if (this.scene instanceof MapScene) this.scene.sel = m.ci; });
    Net.on('sing', (m) => { if (this.scene instanceof CutScene && this.scene.sing && (m.who === 'james' || m.who === 'sarah')) this.scene.sing(m.who); });
    Net.on('cut', (m) => { if (!Net.isHost && this.scene instanceof CutScene) { let n = 0; while (this.scene.i < m.i && !this.scene.finished && n++ < 200) { if (this.scene.pendingChoice) this.scene.choose(0); this.scene.chars = 1e9; this.scene.advance(); } } });
    Net.on('cutchoice', (m) => { if (!Net.isHost && this.scene instanceof CutScene && this.scene.i === m.i) this.scene.choose(m.k); });
    Net.on('sync', (m) => { if (Net.isHost) return; this.hostKey = m.k; const sc = this.scene; if (m.i !== undefined && sc instanceof CutScene && this.hostKey === this.descKey(this.desc) && sc.i < m.i) { let n = 0; while (sc.i < m.i && !sc.finished && n++ < 200) { if (sc.pendingChoice) sc.choose(0); sc.chars = 1e9; sc.advance(); } } });
    Net.on('ev2', (m) => { if (!Net.isHost) return; if (m.e === 'resync' && this.desc) { const sc = this.scene; const gp = sc && sc.players && sc.players[1] ? { x: Math.round(sc.players[1].x), y: Math.round(sc.players[1].y), hp: sc.players[1].hp } : null; Net.send({ t: 'scene', d: this.desc, chars: this.chars, prog: this.progress, sync: true, gp }); return; } if (m.e === 'swapchars') this.swapChars(); if (m.e === 'adv' && this.scene instanceof CutScene) this.cutAdvance(); if (m.e === 'skip' && this.scene instanceof CutScene) this.cutSkip(); if (m.e === 'choice' && this.scene instanceof CutScene && this.scene.i === m.i) { this.scene.choose(m.k); Net.send({ t: 'cutchoice', i: m.i, k: m.k }); } });
    for (const t of ['s', 'g', 'ev']) Net.on(t, (m) => { if (this.scene && this.scene.onNet) this.scene.onNet(m); });
    Net.on('mg', (m) => { if (SkipHold.onNet(m)) return; if (Spicy.onNet(this, m)) return; if (this.scene && this.scene.onNet) this.scene.onNet(m); });
  },
  cutAdvance() { const sc = this.scene; sc.advance(); if (this.mode === 'online') Net.send({ t: 'cut', i: sc.i }); if (sc.finished) this.nextStep(); },
  cutChoose(k) { const sc = this.scene; if (!sc.pendingChoice || !sc.canPick()) return; if (this.mode === 'online' && !Net.isHost) { Net.send({ t: 'ev2', e: 'choice', i: sc.i, k }, true); return; } sc.choose(k); if (this.mode === 'online') Net.send({ t: 'cutchoice', i: sc.i, k }); },
  cutSkip() { if (this.mode === 'online' && !Net.isHost) { Net.send({ t: 'ev2', e: 'skip' }, true); return; } const sc = this.scene; if (sc && sc.lines && sc.S) for (const l of sc.lines) if (l.artifact) this.gotArtifact(l.artifact, true); /* skipping never loses a story artifact */ this.nextStep(); },
  // ---------------- toasts ----------------
  toast(lines, broadcast) { if (!lines || !lines.length) return; lines = lines.map(l => Array.isArray(l) ? { who: l[0], text: String(l[1] || ''), mood: l[2] } : { ...l, text: String(l.text || '') }); if (broadcast && this.mode === 'online' && Net.isHost) Net.send({ t: 'toast', lines }); this.toasts.push(...lines.map(l => ({ ...l, t: 0, dur: 1.6 + l.text.length * 0.045 }))); },
  shake(n) { if (!Settings.motion) n = Math.min(n, 1); this.shakeT = Math.max(this.shakeT, n * 0.04); this.shakeMag = n; },
  // ---------------- loop ----------------
  frame(now) {
    const t = now || performance.now();
    // IMPORTANT: every exit path must keep the rAF chain alive. (Returning here without re-queuing used to kill the loop until the 200 ms
    // pump revived it, and a revived frame could be rejected again by this same check: that ping-pong is the "3 fps while moving" bug.)
    if (this._inFrame) { this._queue(); return; }
    if (this.lastFrameAt && t - this.lastFrameAt < 4) { this._queue(); return; }
    this._inFrame = true; this.lastFrameAt = t;
    Audio.setPauseDim(!!this.paused); // pause menu: music dips right down and returns where it was
    if (Input.keyPressed && Input.keyPressed('KeyM')) { Audio.toggleMute(); this.saveSettings(); }
    try {
      if (!this._fromPump) Perf.tickRaf(t);
      const T0 = performance.now();
      let dt = Math.max(0, Math.min(0.1, (t - this.last) / 1000)); this.last = t; this.acc += dt;
      // fixed 60 Hz simulation: game speed never depends on the screen's refresh rate (120 Hz renders every 2nd callback, 30 Hz Low Power Mode runs 2 steps)
      const step = 1 / 60, eps = Perf.legacy ? 0 : 0.0008; let n = 0;
      while (this.acc >= step - eps && n < 5) { this.tick(step); this.acc -= step; n++; }
      if (this.acc < 0) this.acc = 0;
      if (n === 5) this.acc = 0;
      if (this.transT !== undefined) this.transT += dt;
      const sc = this.scene; if (sc && sc.wallCheck) sc.wallCheck();
      const T1 = performance.now();
      let draw = Perf.legacy || n > 0;
      if (draw && !Perf.legacy && Perf.level >= 3) { this._half = !this._half; if (this._half) draw = false; } // last resort: steady 30 fps drawing, still 60 Hz simulation
      if (draw) {
        this.render();
        const T2 = performance.now();
        Perf.push(Perf.lastPresent ? t - Perf.lastPresent : 16.7, T1 - T0, T2 - T1); Perf.lastPresent = t;
        Perf.govern(t, (T2 - T0) / Math.max(1, n || 1));
      }
    } finally { this._inFrame = false; }
    this._queue();
  },
  _queue() { if (!this._rafQueued) { this._rafQueued = true; requestAnimationFrame((nt) => { this._rafQueued = false; this.frame(nt); }); } },
  // Scene sync heartbeat: the host says which scene it is in (tiny hash) ~1.3x/s; a guest that has been somewhere else for >1.4 s asks for a resend.
  // This is what makes the guest follow EVERY host transition (skips, forced finishes, resyncs, lost packets, rejoin) without a stuck screen.
  descKey(d) { const s = JSON.stringify(d || null); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; },
  syncTick(dt) {
    if (this.mode !== 'online' || !Net.peer || !this.desc) return; const LOCAL = ['journal', 'settings', 'lobby', 'join', 'title'];
    this.syncT = (this.syncT || 0) + dt;
    if (Net.isHost) { if (this.syncT < 0.75) return; this.syncT = 0; if (LOCAL.includes(this.desc.s)) return; const sc = this.scene; Net.send({ t: 'sync', k: this.descKey(this.desc), i: sc && sc.i !== undefined && sc.lines ? sc.i : undefined }); }
    else { if (this.hostKey === undefined) { this.syncBad = 0; return; } if (LOCAL.includes(this.desc.s) && !Net.code) { this.syncBad = 0; return; } if (this.hostKey !== this.descKey(this.desc)) { this.syncBad = (this.syncBad || 0) + dt; if (this.syncBad > 1.4) { this.syncBad = -1.5; this.resyncs = (this.resyncs || 0) + 1; Net.send({ t: 'ev2', e: 'resync' }, true); } } else this.syncBad = 0; }
  },
  tick(dt) {
    const sc = this.scene; if (!sc) return;
    this.syncTick(dt);
    // pause button / key
    const inGame = !!sc.players;
    Input.overlay = !!this.paused;
    if (inGame && !this.paused && (Input.keyPressed('Escape', 'KeyP') || Input.btnPressed.PAUSE)) { this.paused = new PauseOverlay(this); Audio.sfx('pause'); Input.btnPressed = {}; }
    if (this.paused) { this.paused.update(dt); Input.overlay = !!this.paused; if (this.mode === 'online') sc.update(dt); Input.endFrame(); this.updateToasts(dt); return; }
    // cutscene advance
    if (sc instanceof CutScene) {
      const taps = Input.consumeTaps(); const skipHit = taps.some(t => t.x > this.VW - this.safe.r - 56 && t.y > this.VH - this.safe.b - 30);
      if (sc.panel && sc.panel.karaoke && !sc.pendingChoice) { // sing-along line: taps sing, the NEXT >> corner moves on
        if (skipHit || Input.keyPressed('Space', 'Enter')) { if (this.mode === 'online' && !Net.isHost) Net.send({ t: 'ev2', e: 'adv' }); else this.cutAdvance(); }
        else if (taps.length || Input.keyPressed('KeyZ', 'KeyX')) { const who = this.mode === 'online' ? this.chars[Net.isHost ? 0 : 1] : ((sc.sang || 0) % 2 ? 'sarah' : 'james'); sc.sing(who); if (this.mode === 'online') Net.send({ t: 'sing', who }); }
      }
      else if (skipHit) this.cutSkip();
      else if (sc.pendingChoice) { for (const t of taps) { const k = sc.hitChoice(t.x, t.y); if (k >= 0) { this.cutChoose(k); break; } } ['Digit1', 'Digit2', 'Digit3'].forEach((d, k) => { if (Input.keyPressed(d)) this.cutChoose(k); }); }
      else if (taps.length || Input.keyPressed('Space', 'Enter', 'KeyZ', 'KeyX')) { if (this.mode === 'online' && !Net.isHost) Net.send({ t: 'ev2', e: 'adv' }); else this.cutAdvance(); }
    }
    if (this.toasts.length && sc.players) { const taps = Input.taps; for (let i = taps.length - 1; i >= 0; i--) if (taps[i].y > this.VH - 50 && taps[i].x > this.VW * 0.3 && taps[i].x < this.VW * 0.7) { this.toasts.shift(); taps.splice(i, 1); break; } }
    SkipHold.update(this, dt); // HOLD TO SKIP corner for minis (captures its own pointers before the mini reads input)
    Cinema.update(dt); sc.update(Cinema.scale(dt)); Spicy.update(this, dt);
    if (sc.players) Input.consumeTaps();
    this.updateToasts(dt);
    if (this.shakeT > 0) { this.shakeT -= dt; this.shakeX = (Math.random() - 0.5) * this.shakeMag; this.shakeY = (Math.random() - 0.5) * this.shakeMag; } else this.shakeX = this.shakeY = 0;
    Input.endFrame();
  },
  updateToasts(dt) { const t = this.toasts[0]; if (t) { t.t += dt; if (t.t > t.dur) this.toasts.shift(); } },
  layoutControls() {
    const VW = this.VW, VH = this.VH, s = this.safe; const ptPerPx = this.s / this.dpr; const r = Math.round(clamp(34 / ptPerPx, 11, 22));
    const ax = VW - s.r - r - 8, ay = VH - Math.max(s.b, 4) - r - 6;
    const bx = ax - r * 2 - 4, by = ay - Math.round(r * 0.7);
    const btns = [{ id: 'A', x: ax, y: ay, r, label: 'A' }, { id: 'B', x: bx, y: by, r: Math.round(r * 0.85), label: 'B' }, { id: 'PAUSE', x: VW - s.r - 12, y: s.t + 12, r: 8, label: '' }];
    if (this.mode === 'solo') btns.push({ id: 'SW', x: ax, y: ay - r * 2 - 6, r: Math.round(r * 0.6), label: 'SW' });
    Input.layout.buttons = btns; Input.layout.stickR = r; Input.layout.stickZone = 0.45;
    return btns;
  },
  drawControls(g) {
    const btns = this.layoutControls(); const t = performance.now() / 1000;
    for (const b of btns) {
      if (b.id === 'PAUSE') { g.globalAlpha = 0.8; g.fillStyle = '#1a1220'; g.fillRect(b.x - 8, b.y - 8, 16, 16); g.drawImage(icon('pause', '#fff6e0'), b.x - 6, b.y - 6); g.globalAlpha = 1; if (this.mode === 'online') { const lab = badgeText(); const col = pingColor(); g.fillStyle = Net.peer ? col : '#8a8090'; g.fillRect(b.x - 18, b.y - 2, 4, 4); drawText(g, lab, b.x - 22, b.y - 3, Net.peer ? col : '#8a8090', { align: 'right' }); } continue; }
      if (!Input.anyTouch) continue;
      const down = Input.btnDown[b.id] > 0; g.globalAlpha = down ? 0.85 : 0.5;
      const r = b.r; const col = b.id === 'A' ? '#ff8a6a' : b.id === 'B' ? '#6ac0ff' : '#c8a0ff';
      for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); g.fillStyle = '#1a1220'; g.fillRect(b.x - w - 1, b.y + y, w * 2 + 2, 1); }
      for (let y = -r + 1; y <= r - 1; y++) { const w = Math.round(Math.sqrt((r - 1) * (r - 1) - y * y)); g.fillStyle = y < -r / 3 && !down ? '#fff6e0' : col; g.fillRect(b.x - w, b.y + y + (down ? 1 : 0), w * 2, 1); }
      g.globalAlpha = 1; drawText(g, b.label, b.x, b.y - 3 + (down ? 1 : 0), '#1a1220', { align: 'center', scale: b.id === 'A' && r > 14 ? 2 : 1 });
      g.globalAlpha = 1;
    }
    if (Input.anyTouch) {
      const st = Input.stick; const R = Input.layout.stickR;
      if (st) { g.globalAlpha = 0.45; g.fillStyle = '#fff6e0'; for (let y = -R; y <= R; y += 2) { const w = Math.round(Math.sqrt(R * R - y * y)); g.fillRect(st.ox - w, st.oy + y, 1, 1); g.fillRect(st.ox + w, st.oy + y, 1, 1); } const dx = clamp(st.x - st.ox, -R, R), dy = clamp(st.y - st.oy, -R, R); g.globalAlpha = 0.8; g.fillStyle = '#fff6e0'; g.fillRect(st.ox + dx - 6, st.oy + dy - 6, 12, 12); g.fillStyle = '#1a1220'; g.fillRect(st.ox + dx - 4, st.oy + dy - 4, 8, 8); g.globalAlpha = 1; }
      else { g.globalAlpha = 0.28; const x = this.safe.l + 34, y = this.VH - this.safe.b - 30; g.drawImage(icon('arrowL', '#fff6e0'), x - 20, y - 6); g.drawImage(icon('arrowR', '#fff6e0'), x + 8, y - 6); g.drawImage(icon('arrowU', '#fff6e0'), x - 6, y - 20); g.drawImage(icon('arrowD', '#fff6e0'), x - 6, y + 8); g.globalAlpha = 1; }
    }
  },
  drawToast(g) {
    const t = this.toasts[0]; if (!t) return; const VW = this.VW, VH = this.VH, s = this.safe;
    const w = Math.min(300, VW - s.l - s.r - 120), x = Math.round(VW / 2 - w / 2), h = 34, y = this.scene && this.scene.players ? s.t + 32 : this.desc && this.desc.s === 'map' ? s.t + 4 : VH - h - 6; // on the map the bottom row is buttons
    const k = Math.min(1, t.t * 6, (t.dur - t.t) * 6); g.globalAlpha = k;
    g.fillStyle = '#1a1220'; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = t.who === 'narr' ? '#2a1e3a' : '#fff6e0'; g.fillRect(x, y, w, h);
    let tx = x + 5; if (t.who !== 'narr') { const def = HEROES[t.who] || NPCS[t.who]; const hero = !!HEROES[t.who], key = t.who + (t.mood || 'smile') + (hero ? 'g' + this.gray : ''); if (def) { const p = this.portraits[key] || (this.portraits[key] = portrait(hero ? { ...def, gray: this.gray } : def, t.mood || 'smile')); g.drawImage(p, x + 3, y + 3, 28, 28); tx = x + 35; drawText(g, def.name, tx, y + 3, '#8a4a2a'); } }
    const lines = wrapText(t.text, w - (tx - x) - 4); lines.slice(0, 3).forEach((ln, i) => drawText(g, ln, tx, y + (t.who === 'narr' ? 5 : 12) + i * 8, t.who === 'narr' ? '#fff1c8' : '#3a2a40'));
    g.globalAlpha = 1;
  },
  render() {
    const g = this.bg, sc = this.scene; if (!g || !sc) return;
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    const zoomed = sc.players ? Cinema.begin(g, this.VW, this.VH) : false; sc.draw(g); if (zoomed) g.setTransform(1, 0, 0, 1, 0, 0); // cutscenes push their own camera (dialogue stays put)
    if (sc.players) Cinema.draw(g, this.VW, this.VH, this.safe);
    else SkipHold.draw(g, this); // levels: bars over the world, under the HUD (cutscenes draw their own, under the dialogue)
    if (sc.drawHUD) sc.drawHUD(g, this.VW, this.VH, this.safe);
    Spicy.drawOverlay(g, this); // ch8 texts on the phone overlay (split minis)
    if (sc.players && sc.esc && sc.esc.hard) SkipHold.draw(g, this); // the Over My Head chase: HOLD TO SKIP over the level HUD
    if (sc.players) this.drawControls(g);
    this.drawToast(g);
    this.drawKeepBanner(g);
    this.drawTransition(g);
    if (this.paused) this.paused.draw(g);
    if (this.portrait && (Input.anyTouch || navigator.maxTouchPoints > 0 || 'ontouchstart' in window)) this.drawRotate(g);
    if (Perf.show) drawPerfHud(g, this, drawText);
    if (Perf.legacy) { ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(this.buf, 0, 0, this.VW * this.s, this.VH * this.s); }
  },
  drawRotate(g) {
    const VW = this.VW, VH = this.VH; g.fillStyle = '#1b1430'; g.fillRect(0, 0, VW, VH);
    const t = performance.now() / 1000; const fi = Math.floor(t * 4) % 4;
    g.drawImage(this.heroSprites.james.idle[fi][0], VW / 2 - 20, VH / 2 - 40); g.drawImage(this.heroSprites.sarah.idle[fi][1], VW / 2 + 2, VH / 2 - 40);
    const ang = Math.sin(t * 2) > 0; g.save(); g.translate(VW / 2, VH / 2 + 10); if (ang) g.rotate(Math.PI / 2); g.drawImage(icon('phone', '#fff6e0'), -6, -6); g.restore();
    ['Turn your', 'phone', 'sideways'].forEach((s, i) => drawText(g, s, VW / 2, VH / 2 + 28 + i * 10, '#ffd75e', { align: 'center' }));
  },
};
app.Perf = Perf; app.LevelScene = LevelScene; app.MiniGames = MiniGames; app.Input = Input; app.Net = Net;
app.init();
