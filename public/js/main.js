// ALWAYS: app shell (scaling, loop, scenes, campaign flow, saves, networking glue).
import { Input } from './input.js';
import { Audio } from './audio.js';
import { Net } from './net.js';
import { mkCanvas, clamp } from './util.js';
import { drawText, wrapText, textWidth } from './font.js';
import { icon } from './icons.js';
import { HEROES, NPCS, buildHero, buildNPC, buildEnemies, portrait, flipCanvas } from './chars.js';
import { CHAPTERS, LEVELS, BOSSES, SECRETS, CHALLENGES, artifactInfo } from './campaign.js';
import { LevelScene } from './game.js';
import { CutScene } from './cutscene.js';
import { Billiards } from './billiards.js';
import { PingPong } from './pingpong.js';
import { MiniGames } from './minis.js';
import { TitleScene, LobbyScene, JoinScene, MapScene, JournalScene, ResultsScene, CreditsScene, PauseOverlay } from './ui.js';

const canvas = document.getElementById('screen'); const ctx = canvas.getContext('2d');
const DEFAULT_PROGRESS = () => ({ v: 2, done: {}, cur: { ci: 0, si: 0 }, gems: 0, lgems: {}, artifacts: [], secrets: {}, extras: {}, pvCount: 0, stats: {} });

const app = window.app = {
  VW: 400, VH: 184, s: 4, dpr: 1, safe: { l: 0, r: 0, t: 0, b: 0 }, mode: null, chars: ['james', 'sarah'], scene: null, paused: null,
  progress: DEFAULT_PROGRESS(), toasts: [], shakeT: 0, shakeX: 0, shakeY: 0, portraits: {}, isIOS: /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  standalone: window.navigator.standalone || matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches,
  init() {
    this.heroSprites = { james: buildHero(HEROES.james), sarah: buildHero(HEROES.sarah), james_old: buildHero(HEROES.james, 2), sarah_old: buildHero(HEROES.sarah, 2) };
    this.oldDefs = { james: { ...HEROES.james, age: 2 }, sarah: { ...HEROES.sarah, age: 2 } };
    this.npcSprites = {}; for (const k in NPCS) this.npcSprites[k] = buildNPC(NPCS[k]);
    this.enemySprites = buildEnemies();
    this.faces = {}; for (const k of ['james', 'sarah']) { const [c, g] = mkCanvas(12, 12); g.drawImage(this.heroSprites[k].idle[0][0], 3, 0, 14, 14, 0, 0, 12, 12); this.faces[k] = c; }
    this.flipCache = new Map();
    try { const st = JSON.parse(localStorage.getItem('always_settings') || '{}'); if (st.music === false) Audio.setMusic(false); if (st.sfx === false) Audio.setSfx(false); } catch (e) {}
    Input.init(canvas); Input.onFirstGesture = () => Audio.unlock();
    this.resize(); window.addEventListener('resize', () => this.resize()); window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
    if (window.visualViewport) window.visualViewport.addEventListener('resize', () => this.resize());
    this.wireNet();
    const params = new URLSearchParams(location.search); const room = params.get('room');
    if (room) { this.joinOnline(room.toUpperCase()); } else this.goto({ s: 'title' });
    this.last = performance.now(); this.acc = 0; requestAnimationFrame((t) => this.frame(t));
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.mode && this.mode !== 'online' && this.scene && this.scene.players) this.paused = new PauseOverlay(this); });
  },
  flipped(c) { let f = this.flipCache.get(c); if (!f) { f = flipCanvas(c); this.flipCache.set(c, f); } return f; },
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3); const w = window.innerWidth, h = window.innerHeight;
    const dw = Math.round(w * dpr), dh = Math.round(h * dpr);
    let s = Math.max(1, Math.round(dh / 184)); let VH = Math.floor(dh / s); if (VH < 150 && s > 1) { s--; VH = Math.floor(dh / s); }
    let VW = Math.floor(dw / s);
    this.portrait = h > w * 1.1;
    this.s = s; this.dpr = dpr; this.VW = VW; this.VH = VH;
    canvas.width = dw; canvas.height = dh; canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    [this.buf, this.bg] = mkCanvas(VW, VH);
    const sp = getComputedStyle(document.getElementById('safe')); const k = dpr / s;
    this.safe = { t: Math.ceil(parseFloat(sp.paddingTop) * k) || 0, r: Math.ceil(parseFloat(sp.paddingRight) * k) || 0, b: Math.ceil(parseFloat(sp.paddingBottom) * k) || 0, l: Math.ceil(parseFloat(sp.paddingLeft) * k) || 0 };
    Input.toGame = (cx, cy) => [cx * dpr / s, cy * dpr / s];
    Input.layout.W = VW;
    if (this.scene && this.scene.onResize) this.scene.onResize();
  },
  // ---------------- scenes ----------------
  goto(d, localOnly) {
    if (this.mode === 'online' && Net.isHost && !localOnly) Net.send({ t: 'scene', d, chars: this.chars, prog: this.progress });
    this.desc = d; this.build(d);
  },
  back() { this.goto(this.prevDesc && this.prevDesc.s !== 'journal' ? this.prevDesc : { s: 'map' }, true); },
  build(d) {
    if (d.s !== 'journal') this.prevDesc = d;
    Input.padMode = false; this.toasts = []; const mus = (n) => Audio.play(n);
    switch (d.s) {
      case 'title': this.scene = new TitleScene(this); if (Audio.ctx) mus('title'); break;
      case 'lobby': this.scene = new LobbyScene(this); mus('title'); break;
      case 'join': this.scene = new JoinScene(this); break;
      case 'map': this.scene = new MapScene(this, d); mus('title'); break;
      case 'journal': this.scene = new JournalScene(this); break;
      case 'results': this.scene = new ResultsScene(this, d); Audio.play('mini'); break;
      case 'credits': this.scene = new CreditsScene(this); break;
      case 'step': this.buildStep(d); break;
      case 'secret': { const cfg = SECRETS[d.id]; this.progress.secrets[d.id] = true; this.scene = new LevelScene(this, { kind: 'secret', id: 'secret-' + d.id, cfg: { ...cfg, artifact: cfg.artifact }, sub: 'Secret co-op room' }); Input.padMode = true; mus('mini'); break; }
      case 'challenge': { const cfg = CHALLENGES[d.id]; this.scene = new LevelScene(this, { kind: 'challenge', id: 'chal-' + d.id, cfg, sub: 'Challenge' }); Input.padMode = true; mus(cfg.music); break; }
    }
  },
  buildStep(d) {
    const C = CHAPTERS[d.ci]; const [type, id] = C.steps[d.si]; this.cur = { ci: d.ci, si: d.si };
    if (this.mode !== 'online' || Net.isHost) { this.progress.cur = { ci: d.ci, si: d.si }; this.save(); }
    if (type === 'cut') { this.scene = new CutScene(this, id, { age: d.ci >= 7 || id === 'reunion' ? 2 : 0 }); Audio.play(id === 'ending' ? 'ending' : C.music); }
    else if (type === 'level') { const cfg = LEVELS[id]; this.scene = new LevelScene(this, { kind: 'level', id, cfg, spawn: d.spawn, collected: d.collected, sub: C.title }); Input.padMode = true; Audio.play(cfg.music || C.music); if (d.ci >= 5) this.useOld(true); else this.useOld(false); }
    else if (type === 'boss') { const cfg = BOSSES[id]; this.scene = new LevelScene(this, { kind: 'boss', id, cfg, sub: cfg.sub }); Input.padMode = true; Audio.play('boss'); this.useOld(d.ci >= 5); }
    else if (type === 'mini') { this.scene = id === 'billiards' ? new Billiards(this) : id === 'pingpong' ? new PingPong(this) : MiniGames.make(id, this); Audio.play('mini'); }
  },
  useOld(on) { /* heroes age in the last chapter */ const a = this.heroSprites; if (!this._young) this._young = { james: a.james, sarah: a.sarah }; a.james = on ? a.james_old : this._young.james; a.sarah = on ? a.sarah_old : this._young.sarah; },
  startStep(ci, si) { this.goto({ s: 'step', ci, si }); },
  restartStep() { if (this.desc) this.goto({ ...this.desc, spawn: undefined }); },
  nextStep() {
    const { ci, si } = this.cur; this.progress.done[ci + '-' + si] = true; this.save();
    if (si + 1 < CHAPTERS[ci].steps.length) this.startStep(ci, si + 1);
    else if (ci + 1 < CHAPTERS.length) { this.progress.cur = { ci: ci + 1, si: 0 }; this.save(); this.startStep(ci + 1, 0); }
    else this.goto({ s: 'credits' });
  },
  stepFinished() { if (this.mode === 'online' && !Net.isHost) { Net.send({ t: 'ev2', e: 'cutdone' }); return; } this.nextStep(); },
  levelComplete(sum) {
    if (this.mode === 'online' && !Net.isHost) return;
    const d = this.desc; this.progress.stats.revives = (this.progress.stats.revives || 0) + (sum.revives || 0);
    if (sum.key) this.gotArtifact(sum.key, true);
    if (d.s === 'secret' || d.s === 'challenge') { this.progress.extras[d.id] = true; this.save(); const ret = d.ret; this.goto({ s: 'results', sum, title: d.s === 'secret' ? SECRETS[d.id].name : CHALLENGES[d.id].name, ret, kind: d.s }); return; }
    this.progress.done[this.cur.ci + '-' + this.cur.si] = true; this.save();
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
    if (res && res.key) this.gotArtifact(res.key, true);
    if (this.desc && this.desc.s === 'step') this.nextStep(); else this.goto({ s: 'map' });
  },
  gemCollected(levelId, gemId) { const L = this.progress.lgems[levelId] = this.progress.lgems[levelId] || []; if (!L.includes(gemId)) { L.push(gemId); this.progress.gems++; } },
  gotArtifact(id, silent) {
    if (!this.progress.artifacts.includes(id)) { this.progress.artifacts.push(id); this.save(); }
    const info = artifactInfo(id); if (!silent && info) this.toast([{ who: 'narr', text: 'Artifact found: ' + info.name + '! Read its story in the BOOK.' }], true);
  },
  chapterUnlocked(i) { return i === 0 || this.chapterDone(i - 1) || Object.keys(this.progress.done).some(k => k.startsWith(i + '-')); },
  chapterDone(i) { return CHAPTERS[i].steps.every((_, si) => this.progress.done[i + '-' + si]); },
  stepUnlocked(ci, si) { return this.chapterUnlocked(ci) && (si === 0 || this.progress.done[ci + '-' + (si - 1)] || this.progress.done[ci + '-' + si]); },
  // ---------------- saves ----------------
  loadProgress() { try { const p = JSON.parse(localStorage.getItem('always_progress') || 'null'); if (p && p.v === 2) this.progress = { ...DEFAULT_PROGRESS(), ...p }; } catch (e) {} },
  save() {
    if (this.mode === 'online' && !Net.isHost) return;
    try { localStorage.setItem('always_progress', JSON.stringify(this.progress)); } catch (e) {}
    if (this.mode === 'online') Net.sendCtl({ c: 'save', data: this.progress });
  },
  saveSettings() { try { localStorage.setItem('always_settings', JSON.stringify({ music: Audio.musicOn, sfx: Audio.sfxOn })); } catch (e) {} },
  // ---------------- online ----------------
  hostOnline() {
    this.mode = 'online'; this.loadProgress(); this.chars = ['james', 'sarah'];
    let code = null; try { code = localStorage.getItem('sbs_room'); } catch (e) {}
    Net.connect('host', code); this.goto({ s: 'lobby' }, true);
  },
  joinOnline(code) { this.mode = 'online'; Net.connect('guest', code); this.goto({ s: 'lobby' }, true); },
  inviteLink() { return location.origin + location.pathname + '?room=' + Net.code; },
  async invite() {
    const url = this.inviteLink(); const text = 'Play ALWAYS with me! Two friends, one long road. Tap to join my room ' + Net.code + ':';
    this.sharedNative = false;
    if (navigator.share) { try { await navigator.share({ title: 'Always', text, url }); this.sharedNative = true; return; } catch (e) { if (e && e.name === 'AbortError') { this.sharedNative = true; return; } } }
    try { await navigator.clipboard.writeText(text + ' ' + url); } catch (e) { const i = document.getElementById('codeInput'); i.value = url; i.select(); try { document.execCommand('copy'); } catch (e2) {} }
  },
  swapChars() { if (this.mode === 'online' && !Net.isHost) { Net.send({ t: 'ev2', e: 'swapchars' }); return; } this.chars = [this.chars[1], this.chars[0]]; if (this.mode === 'online') Net.send({ t: 'chars', chars: this.chars }); },
  wireNet() {
    Net.on('guest', () => { Audio.sfx('join'); this.toast([{ who: 'narr', text: 'Your friend joined! Together again.' }]); if (this.desc && this.desc.s !== 'lobby') Net.send({ t: 'scene', d: this.desc, chars: this.chars, prog: this.progress, sync: true }); else Net.send({ t: 'chars', chars: this.chars, prog: this.progress }); });
    Net.on('hosted', (m) => { if (m.save && m.save.v === 2) { const local = this.progress; const srv = m.save; if (Object.keys(srv.done || {}).length > Object.keys(local.done || {}).length) this.progress = { ...DEFAULT_PROGRESS(), ...srv }; } if (m.guest) Net.emit('guest', {}); });
    Net.on('guestleft', () => { Audio.sfx('leave'); this.toast([{ who: 'narr', text: 'Your friend dropped out. They can rejoin with the same link; the game keeps going.' }]); });
    Net.on('hostleft', () => { this.toast([{ who: 'narr', text: 'The host disconnected. Waiting for them to come back...' }]); });
    Net.on('joined', () => { Audio.sfx('join'); });
    Net.on('error', (m) => { Audio.sfx('error'); if (this.desc && this.desc.s !== 'join') this.goto({ s: 'join' }, true); });
    Net.on('scene', (m) => { if (Net.isHost) return; this.chars = m.chars; if (m.prog) this.progress = m.prog; if (m.d.s === 'step') this.cur = { ci: m.d.ci, si: m.d.si }; this.desc = m.d; this.build(m.d); });
    Net.on('chars', (m) => { if (!Net.isHost) { this.chars = m.chars; if (m.prog) this.progress = m.prog; } });
    Net.on('toast', (m) => { if (!Net.isHost) this.toast(m.lines, false); });
    Net.on('mapsel', (m) => { if (this.scene instanceof MapScene) this.scene.sel = m.ci; });
    Net.on('cut', (m) => { if (!Net.isHost && this.scene instanceof CutScene) { let n = 0; while (this.scene.i < m.i && !this.scene.finished && n++ < 200) { if (this.scene.pendingChoice) this.scene.choose(0); this.scene.chars = 1e9; this.scene.advance(); } } });
    Net.on('cutchoice', (m) => { if (!Net.isHost && this.scene instanceof CutScene && this.scene.i === m.i) this.scene.choose(m.k); });
    Net.on('ev2', (m) => { if (!Net.isHost) return; if (m.e === 'swapchars') this.swapChars(); if (m.e === 'adv' && this.scene instanceof CutScene) this.cutAdvance(); if (m.e === 'skip' && this.scene instanceof CutScene) this.cutSkip(); if (m.e === 'choice' && this.scene instanceof CutScene && this.scene.i === m.i) { this.scene.choose(m.k); Net.send({ t: 'cutchoice', i: m.i, k: m.k }); } });
    for (const t of ['s', 'g', 'ev']) Net.on(t, (m) => { if (this.scene && this.scene.onNet) this.scene.onNet(m); });
    Net.on('mg', (m) => { if (this.scene && this.scene.onNet) this.scene.onNet(m); });
  },
  cutAdvance() { const sc = this.scene; sc.advance(); if (this.mode === 'online') Net.send({ t: 'cut', i: sc.i }); if (sc.finished) this.nextStep(); },
  cutChoose(k) { const sc = this.scene; if (!sc.pendingChoice || !sc.canPick()) return; if (this.mode === 'online' && !Net.isHost) { Net.send({ t: 'ev2', e: 'choice', i: sc.i, k }); return; } sc.choose(k); if (this.mode === 'online') Net.send({ t: 'cutchoice', i: sc.i, k }); },
  cutSkip() { if (this.mode === 'online' && !Net.isHost) { Net.send({ t: 'ev2', e: 'skip' }); return; } this.nextStep(); },
  // ---------------- toasts ----------------
  toast(lines, broadcast) { if (!lines || !lines.length) return; lines = lines.map(l => Array.isArray(l) ? { who: l[0], text: String(l[1] || ''), mood: l[2] } : { ...l, text: String(l.text || '') }); if (broadcast && this.mode === 'online' && Net.isHost) Net.send({ t: 'toast', lines }); this.toasts.push(...lines.map(l => ({ ...l, t: 0, dur: 1.6 + l.text.length * 0.045 }))); },
  shake(n) { this.shakeT = Math.max(this.shakeT, n * 0.04); this.shakeMag = n; },
  // ---------------- loop ----------------
  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    let dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; this.acc += dt;
    const step = 1 / 60; let n = 0;
    while (this.acc >= step && n < 5) { this.tick(step); this.acc -= step; n++; }
    if (n === 5) this.acc = 0;
    this.render();
  },
  tick(dt) {
    const sc = this.scene; if (!sc) return;
    // pause button / key
    const inGame = !!sc.players;
    if (inGame && !this.paused && (Input.keyPressed('Escape', 'KeyP') || Input.btnPressed.PAUSE)) { this.paused = new PauseOverlay(this); Audio.sfx('pause'); Input.btnPressed = {}; }
    if (this.paused) { this.paused.update(dt); if (this.mode === 'online') sc.update(dt); Input.endFrame(); this.updateToasts(dt); return; }
    // cutscene advance
    if (sc instanceof CutScene) {
      const taps = Input.consumeTaps(); const skipHit = taps.some(t => t.x > this.VW - this.safe.r - 56 && t.y > this.VH - this.safe.b - 30);
      if (skipHit) this.cutSkip();
      else if (sc.pendingChoice) { for (const t of taps) { const k = sc.hitChoice(t.x, t.y); if (k >= 0) { this.cutChoose(k); break; } } ['Digit1', 'Digit2', 'Digit3'].forEach((d, k) => { if (Input.keyPressed(d)) this.cutChoose(k); }); }
      else if (taps.length || Input.keyPressed('Space', 'Enter', 'KeyZ', 'KeyX')) { if (this.mode === 'online' && !Net.isHost) Net.send({ t: 'ev2', e: 'adv' }); else this.cutAdvance(); }
    }
    if (this.toasts.length && sc.players) { const taps = Input.taps; for (let i = taps.length - 1; i >= 0; i--) if (taps[i].y > this.VH - 50 && taps[i].x > this.VW * 0.3 && taps[i].x < this.VW * 0.7) { this.toasts.shift(); taps.splice(i, 1); break; } }
    sc.update(dt);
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
      if (b.id === 'PAUSE') { g.globalAlpha = 0.8; g.fillStyle = '#1a1220'; g.fillRect(b.x - 8, b.y - 8, 16, 16); g.drawImage(icon('pause', '#fff6e0'), b.x - 6, b.y - 6); g.globalAlpha = 1; const pc = Net.ping < 90 ? '#5ae07a' : Net.ping < 180 ? '#ffd75e' : '#ff5a5a'; if (this.mode === 'online') { g.fillStyle = Net.peer ? pc : '#8a8090'; g.fillRect(b.x - 18, b.y - 2, 4, 4); } continue; }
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
    const w = Math.min(300, VW - s.l - s.r - 120), x = Math.round(VW / 2 - w / 2), h = 34, y = this.scene && this.scene.players ? s.t + 32 : VH - h - 6;
    const k = Math.min(1, t.t * 6, (t.dur - t.t) * 6); g.globalAlpha = k;
    g.fillStyle = '#1a1220'; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = t.who === 'narr' ? '#2a1e3a' : '#fff6e0'; g.fillRect(x, y, w, h);
    let tx = x + 5; if (t.who !== 'narr') { const def = HEROES[t.who] || NPCS[t.who]; const key = t.who + (t.mood || 'smile'); if (def) { const p = this.portraits[key] || (this.portraits[key] = portrait(def, t.mood || 'smile')); g.drawImage(p, x + 3, y + 3, 28, 28); tx = x + 35; drawText(g, def.name, tx, y + 3, '#8a4a2a'); } }
    const lines = wrapText(t.text, w - (tx - x) - 4); lines.slice(0, 3).forEach((ln, i) => drawText(g, ln, tx, y + (t.who === 'narr' ? 5 : 12) + i * 8, t.who === 'narr' ? '#fff1c8' : '#3a2a40'));
    g.globalAlpha = 1;
  },
  render() {
    const g = this.bg, sc = this.scene; if (!g || !sc) return;
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    sc.draw(g);
    if (sc.drawHUD) sc.drawHUD(g, this.VW, this.VH, this.safe);
    if (sc.players) this.drawControls(g);
    this.drawToast(g);
    if (this.paused) this.paused.draw(g);
    if (this.portrait && (Input.anyTouch || navigator.maxTouchPoints > 0 || 'ontouchstart' in window)) this.drawRotate(g);
    ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(this.buf, 0, 0, this.VW * this.s, this.VH * this.s);
  },
  drawRotate(g) {
    const VW = this.VW, VH = this.VH; g.fillStyle = '#1b1430'; g.fillRect(0, 0, VW, VH);
    const t = performance.now() / 1000; const fi = Math.floor(t * 4) % 4;
    g.drawImage(this.heroSprites.james.idle[fi][0], VW / 2 - 20, VH / 2 - 40); g.drawImage(this.heroSprites.sarah.idle[fi][1], VW / 2 + 2, VH / 2 - 40);
    const ang = Math.sin(t * 2) > 0; g.save(); g.translate(VW / 2, VH / 2 + 10); if (ang) g.rotate(Math.PI / 2); g.drawImage(icon('phone', '#fff6e0'), -6, -6); g.restore();
    ['Turn your', 'phone', 'sideways'].forEach((s, i) => drawText(g, s, VW / 2, VH / 2 + 28 + i * 10, '#ffd75e', { align: 'center' }));
  },
};
app.LevelScene = LevelScene; app.MiniGames = MiniGames; app.Input = Input; app.Net = Net;
app.init();
