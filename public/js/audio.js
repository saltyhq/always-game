// Recorded-audio engine: real licensed music + SFX (no oscillators, no 8-bit beeps).
const BASE = new URL('../audio/', import.meta.url).href;

// Cue key -> music file slug under public/audio/music/
export const TRACKS = {
  title: 'violin-nostalgic-rap', always: 'two-together',
  ch1: 'almost-new',
  ch2: 'easy-lemon',
  ch3: 'late-night-radio',
  ch4: 'folk-round',
  ch5: 'virtutes-instrumenti',
  ch6: 'enchanted-valley',
  ch7: 'with-the-sea',
  ch8: 'virtutes-instrumenti',
  ch9: 'long-stroll',
  nola: 'darxieland', nola_club: 'backbay-lounge', nola_stadium: 'night-on-the-docks',
  nola_violin: 'violin-nostalgic-rap', nola_circus: 'circus-of-freaks', raven: 'raven-song', // Jim t149u: Chrome plays the menu song; it plays ONLY on the menus and at the Dome
  vermont: 'folk-round', woods: 'thatched-villagers',
  sunset: 'wholesome',
  deli: 'late-night-radio', muzak: 'local-forecast',
  falls: 'majestic-hills',
  kitchen: 'hot-swing',
  spart: 'bushwick-tarantella', // Spartaints' own bed (Jim t156u): fast Brooklyn-Italian tarantella, used nowhere else
  river: 'whiskey-mississippi',
  nightwatch: 'covert-affair',
  fall: 'with-the-sea', lonely: 'virtutes-instrumenti',
  road: 'long-stroll', overgrown: 'enchanted-valley',
  split: 'dreamer', // ch8 split screen (Jim t161u): its own quiet piano bed, used nowhere else
  ending: 'our-story-begins',
  mini: 'lobby-time',
  boss: 'hitman',
  boss_weight: 'the-descent', boss_collapse: 'clash-defiant',
  boss_crime: 'rynos-theme', boss_pigeon: 'le-grand-chase',
  boss_paranoia: 'darkest-child', boss_david: 'local-forecast',
  boss_storm: 'hitman',
  // chapter identity pass: the last four unused beds each give one chapter its own voice
  spy: 'spy-glass', grief: 'stages-of-grief', strings: 'string-impromptu', prosecco: 'poppers-prosecco',
};

// Jim + Sarah's real songs (their own purchased files, dropped into public/audio/songs/, served only behind the
// password gate and never committed to git). Played through this engine like any music; if the file is missing the
// scene falls back to the game's own soft theme. Tried as .mp3 first (Jim's files), then .m4a.
export const REAL_SONGS = {
  // keep: rides on over the next scenes (the ending into the credits). Otherwise the next scene's music fades it out.
  simple: { file: 'simple-life', title: 'Give Me the Simple Life', artist: 'June Christy', fallback: 'ending', keep: true, loopFrom: 64, loopTo: 118, loopGain: 0.5 },
  overmy: { file: 'over-my-head', title: 'Over My Head (Cable Car)', artist: 'The Fray', fallback: 'fall' },
  // Jim's new Hypotheticals file (t175u, Dec 5): 4:05, music from 0.9 s (the old file sat silent for its first 17 s), 109 BPM,
  // audible to 229.5 s then 15.6 s of digital silence: endAt hands the channel over at the real end, not after the silence.
  // Jim's instrumental of D12's Purple Pills (5:07): ch2 level bed for 2-1 and 2-2, looped between its silences; picks up where it left off
  purple: { file: 'purple-pills', title: 'Purple Pills (Instrumental)', artist: 'D12', fallback: 'ch2', loop: true, loopFrom: 1.75, loopTo: 303.3, resume: true },
  hypo: { file: 'hypotheticals', title: 'Hypotheticals', artist: 'Lake Street Dive', fallback: 'road', keep: false, ring: true, endAt: 230.2 }, // LET-RING (Jim t174u): once it starts it plays to its natural end, through skips and step changes
};

// Loudness trims (linear gain) from an EBU R128 pass over every bed and song (tools: ffmpeg loudnorm), target -16 LUFS / -1 dBTP;
// beds within ~3% of target are left at 1.0. So the menu theme, chapter beds, boss tracks and Jim's real songs all sit at one level. Filled by tools/loudness.py.
export const TRACK_GAIN = {'dreamer': 1.35, 'bushwick-tarantella': 0.695, 'almost-new': 1.109, 'backbay-lounge': 0.968, 'circus-of-freaks': 0.947, 'clash-defiant': 1.036, 'darkest-child': 0.947, 'easy-lemon': 0.957, 'enchanted-valley': 0.918, 'folk-round': 0.856, 'hitman': 0.953, 'hot-swing': 0.887, 'lobby-time': 1.034, 'long-stroll': 0.93, 'majestic-hills': 1.174, 'our-story-begins': 0.846, 'poppers-prosecco': 1.038, 'raven-song': 0.901, 'rynos-theme': 0.897, 'spy-glass': 1.033, 'string-impromptu': 0.97, 'thatched-villagers': 0.853, 'the-descent': 0.901, 'two-together': 0.883, 'violin-nostalgic-rap': 0.959, 'whiskey-mississippi': 0.926, 'hypotheticals': 0.484, 'over-my-head': 0.385, 'purple-pills': 0.45, 'simple-life': 2.402};
// cues that duck the music for a beat so they land
const KEY_SFX = new Set(['pv', 'artifact', 'secret', 'bosshit', 'bossdie', 'clear']);
// rhythmic cues that are meant to repeat fast (full-auto, typing blips, notes): no repeat attenuation
const REPEAT_OK = /^(ak|paint|type|talk|voice_|note|step|chop)/;

// Keep SONGS export so asset-count and any cue maps still work.
export const SONGS = Object.fromEntries(Object.keys(TRACKS).map((k) => [k, { file: TRACKS[k] }]));

// Game sfx name -> one or more recorded files under public/audio/sfx/*.wav
const SFX_MAP = {
  jump: ['jump_soft'], jump2: ['jump2_soft'], land: ['land_soft'],
  gem: ['pickup_magic', 'chime1'], heart: ['pickup_heart', 'chime2'],
  artifact: ['pickup_artifact', 'chime3'], secret: ['chime2', 'pickup_magic'],
  sparkle: ['chime2'], twinkle: ['chime1'], pv: ['chime3', 'coins'],
  checkpoint: ['bell2', 'chime2'], clear: ['complete', 'chime3'],
  exit: ['ui_confirm', 'bell1'], join: ['ui_confirm'], leave: ['ui_back'],
  select: ['ui_click2', 'ui_switch'], confirm: ['ui_confirm'], back: ['ui_back'],
  pause: ['ui_back'], error: ['ui_error'], type: ['page', 'pageturn'], talk: ['page'],
  swap: ['cloth', 'flip'], button: ['metalclick', 'ui_switch'], plate: ['pot', 'dishes'],
  door: ['door_open', 'door_close'], door_close: ['door_close'], keys: ['keys'], crate: ['woodhit'], crumble: ['stones'],
  stomp: ['slam', 'woodhit2'], punch: ['hit_body', 'hit1'], whiff: ['air2'],
  hurt: ['hit2', 'slap'], bosshit: ['hit_metal', 'hit1'], bossdie: ['gong', 'slam'],
  roar: ['thunder_s'], thunder: ['thunder_s'], zap: ['hit_metal'], shoot: ['air1'],
  whistle: ['whistle'], headbounce: ['hatflop'], headbounce2: ['pong2'], throw: ['clothbelt'], throw2: ['chime1'], pat: ['slap'], squeak: ['rubber2', 'rubber'], bump: ['cloth2', 'cloth'], capbonk: ['hatflop', 'cloth'], capwink: ['flip', 'cloth2'],
  capback: ['leather', 'cloth'],
  chop: ['chop', 'knife'], sizzle: ['sizzle', 'sizzle2'], fire: ['fire_crackle', 'match'],
  bell: ['bell1', 'chime1'], tie: ['tiesnap', 'rubber'], knot: ['clothbelt', 'rubber2'],
  creak: ['creak'], swoosh: ['air2', 'air1'], paddle: ['splash2', 'pong1'],
  bigsplash: ['splash1', 'splash3'], reel: ['metalclick'], bite2: ['fruit', 'chomp'],
  chomp: ['chomp', 'crunch'], egg: ['plop'], splat: ['fruit', 'plop'], slam: ['slam'],
  car: ['car'], honk: ['honk'], cue: ['pool'], clack: ['pool', 'pong2'],
  pocket: ['pool'], cushion: ['pool', 'woodhit'], tablebounce: ['pong1', 'pong2', 'pong3'],
  point: ['pong2', 'ui_confirm'], lose: ['ui_error'],
  splash: ['splash1', 'splash_s1'], fall: ['air2'], wind: ['air1'],
  stamp: ['slam', 'paper'], zipwhiz: ['air2', 'air1'], ladder: ['step_wood', 'creak'],
  toss: ['air1', 'cloth'], spring: ['spring'], bubble: ['bubble'],
  revive: ['pickup_artifact', 'chime3'], toast: ['ui_confirm'],
  meow: ['meow1', 'meow2'], purr: ['purr'], popcorn: ['popcorn', 'crunch'],
  cheer: ['cheer', 'cheer2'], hatflop: ['hatflop'], tiesnap: ['tiesnap'],
  shimmer: ['pickup_magic', 'chime1'],
  // Spartaints kitchen kit
  sp_ding: ['bell3', 'bell2'], sp_coin: ['coins'], sp_tear: ['paper'], sp_gong: ['gong'], sp_tick: ['metalclick'], sp_tickhi: ['ui_click'], sp_star: ['chime3', 'chime2'],
  // A (real guns): recorded CC0 firearm foley, see docs/AUDIO_CREDITS.md
  ak: ['gun_ak1', 'gun_ak2'], aktail: ['gun_ak_tail'], pistol: ['gun_pistol1', 'gun_pistol2'],
  paint: ['gun_paint'], casing: ['gun_casing', 'gun_casing2'], dryfire: ['metalclick'],
  reload_ak: ['gun_reload_ak'], reload_pistol: ['gun_reload_pistol'], reload_paint: ['gun_reload_paint'],
};

const STEP_MAP = {
  meadow: 'step_grass', city: 'step_hard', haze: 'step_leaves', night: 'step_boots',
  cave: 'step_stone', highland: 'step_gravel', ruin: 'step_stone', valley: 'step_mud',
  wood: 'step_wood', water: 'step_water', wet: 'step_wet',
};

const AMB_MAP = {
  birds: 'amb_birds', night: 'amb_night', clearing: 'amb_clearing', river: 'amb_river',
  falls: 'amb_falls', rain: 'amb_rain', wind: 'amb_wind', evening: 'amb_evening',
  storm: 'amb_storm', fire: 'amb_fire', city: 'amb_city', crickets: 'amb_crickets',
  crowd: 'amb_crowd', water: 'amb_water_short',
};

const NOTE = { C: 0, Cs: 1, D: 2, Ds: 3, E: 4, F: 5, Fs: 6, G: 7, Gs: 8, A: 9, As: 10, B: 11 };
function noteRate(tag) {
  const m = /^([A-G]s?)(\d)$/.exec(tag);
  if (!m) return 1;
  const midi = 12 * (parseInt(m[2], 10) + 1) + (NOTE[m[1]] ?? 0);
  return Math.pow(2, (midi - 67) / 12); // sample is an upright G4
}

function resolveSfx(name) {
  if (SFX_MAP[name]) return SFX_MAP[name];
  if (name.startsWith('step_')) return [STEP_MAP[name.slice(5)] || 'step_hard'];
  if (name.startsWith('note')) return ['piano'];
  if (name.startsWith('voice_') || name === 'type' || name === 'talk') return ['page'];
  if (name.startsWith('cry_')) return name.includes('pigeon') ? ['meow2'] : ['meow1', 'fruit', 'slap'];
  if (name.startsWith('hit_')) return ['hit_body', 'hit1', 'slap'];
  if (name.startsWith('die_')) return ['hit2', 'plop'];
  if (name.startsWith('ui')) return ['ui_click2'];
  if (name.startsWith('amb_')) return null;
  return ['ui_click2'];
}

export const SFX_COUNT = Object.keys(SFX_MAP).length + Object.keys(STEP_MAP).length + 3 /* note/voice/hit families */;

const PREFETCH_SFX = ['ui_click2', 'ui_confirm', 'ui_back', 'ui_error', 'jump_soft', 'jump2_soft', 'land_soft', 'pickup_magic', 'chime1', 'page'];
// Jim t157u: the most-repeated cues are tamed. Jump / double-jump / land used breathy whooshes (air1/air2: 82% of their energy
// above 3 kHz = hiss when spammed). They are now short real recorded 'boop'/thump one-shots (plop and boot-step, low-passed
// at ~1.3-2 kHz / 700 Hz, 100-130 ms, smooth 5 ms in / 60-80 ms out, ~9 dB quieter A-weighted; see tools/soft-sfx.sh), played
// with a 120 ms retrigger limit, progressive attenuation on quick repeats (-3 dB each, back to full after 0.5 s), +/-4% pitch
// and voice stealing so they never stack. Other frequent cues get a level trim and gentler repeat attenuation.
const SOFT = { jump: 1, jump2: 1, land: 1 };
const TAME = { gem: 0.55, select: 0.5, heart: 0.65, confirm: 0.7, back: 0.7, swap: 0.7, chop: 0.75, sizzle: 0.75, bell: 0.8, step_hard: 0.6, step_grass: 0.6, crate: 0.75 };

export const Audio = {
  ctx: null, master: null, mus: null, sfxG: null, ambG: null,
  musVol: 0.7, sfxVol: 0.75, ambVol: 0.45,
  musicOn: true, sfxOn: true,
  cur: null, pending: null, buffers: new Map(), loading: new Map(), songResume: {},
  musSrc: null, musGain: null, musTimer: null, musToken: 0,
  ambSrc: null, ambGain: null, ambTimer: null, ambToken: 0, ambCur: null,
  musFilter: null, duckG: null, comp: null, shelf: null, limiter: null,
  lastMusVol: 0.7, lastSfxVol: 0.75, lastAmbVol: 0.45, unlocked: false,
  // single-owner music channel: every music request (bed, one-shot, real song) takes a new ticket; late loads with an old ticket are dropped
  musReq: 0, pauseMul: 1, muted: false, voiceVol: 0.85, lastVoiceVol: 0.85, sfxLast: {},

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ctx = new AC();
      const c = this.ctx;
      this.master = c.createGain(); this.master.gain.value = 0.9;
      this.shelf = c.createBiquadFilter(); this.shelf.type = 'highshelf'; this.shelf.frequency.value = 9000; this.shelf.gain.value = -5;
      this.comp = c.createDynamicsCompressor();
      this.comp.threshold.value = -18; this.comp.knee.value = 18; this.comp.ratio.value = 3;
      this.comp.attack.value = 0.008; this.comp.release.value = 0.18;
      this.limiter = c.createDynamicsCompressor();
      this.limiter.threshold.value = -3; this.limiter.knee.value = 0; this.limiter.ratio.value = 20;
      this.limiter.attack.value = 0.002; this.limiter.release.value = 0.08;
      this.shelf.connect(this.comp); this.comp.connect(this.limiter); this.limiter.connect(this.master); this.master.connect(c.destination);

      this.mus = c.createGain(); this.mus.gain.value = this.musicOn ? this.musVol : 0;
      this.musFilter = c.createBiquadFilter(); this.musFilter.type = 'lowpass'; this.musFilter.frequency.value = 18000; this.musFilter.Q.value = 0.4;
      this.duckG = c.createGain(); this.duckG.gain.value = 1;
      this.mus.connect(this.musFilter); this.musFilter.connect(this.duckG); this.duckG.connect(this.shelf);

      this.sfxG = c.createGain(); this.sfxG.gain.value = this.sfxOn ? this.sfxVol : 0;
      this.sfxG.connect(this.shelf);
      // voice blips get their own group (dialogue chatter), riding under the SFX volume
      this.voiceG = c.createGain(); this.voiceG.gain.value = this.voiceVol; this.voiceG.connect(this.sfxG);
      // key-SFX duck: a short dip on everything musical (beds + real songs) when a big hit lands
      this.kduck = c.createGain(); this.kduck.gain.value = 1; this.kduck.connect(this.shelf);
      this.duckG.disconnect(); this.duckG.connect(this.kduck);
      this.songBus = c.createGain(); this.songBus.gain.value = this.musicOn ? this.musVol : 0;
      // a let-ring song outliving its own scene ducks under the NEXT scene's dialogue (its own cutscene never ducks it)
      this.songDuckG = c.createGain(); this.songDuckG.gain.value = 1; this.songBus.connect(this.songDuckG); this.songDuckG.connect(this.kduck);
      // iOS Safari: the context can be suspended or 'interrupted' (calls, lock, background). Any later tap resumes it;
      // a hidden page suspends it so nothing keeps playing behind the lock screen.
      const wake = () => { if (this.ctx && this.ctx.state !== 'running' && !document.hidden) { const pr = this.ctx.resume(); if (pr && pr.catch) pr.catch(() => {}); } };
      for (const ev of ['pointerdown', 'touchend', 'keydown']) document.addEventListener(ev, wake, { passive: true });
      document.addEventListener('visibilitychange', () => { if (!this.ctx) return; if (document.hidden) { const pr = this.ctx.suspend(); if (pr && pr.catch) pr.catch(() => {}); } else wake(); });
      this.ambG = c.createGain(); this.ambG.gain.value = this.ambVol;
      this.ambG.connect(this.shelf);

      try {
        const b = c.createBuffer(1, 1, 22050);
        const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0);
      } catch (e) {}
    }
    if (this.ctx.state !== 'running') { const pr = this.ctx.resume(); if (pr && pr.catch) pr.catch(() => {}); }
    this.unlocked = true;
    this._prefetchStart();
    if (this.pending) { const p = this.pending; this.pending = null; this.play(p); }
  },

  _url(rel) { return BASE + rel; },

  load(rel) {
    if (this.buffers.has(rel)) return Promise.resolve(this.buffers.get(rel));
    if (this.loading.has(rel)) return this.loading.get(rel);
    const p = (async () => {
      const res = await fetch(this._url(rel));
      if (!res.ok) throw new Error('audio ' + rel + ' ' + res.status);
      const arr = await res.arrayBuffer();
      const ctx = this.ctx;
      const buf = await (ctx.decodeAudioData.length === 1
        ? ctx.decodeAudioData(arr.slice(0))
        : new Promise((ok, err) => ctx.decodeAudioData(arr.slice(0), ok, err)));
      try { buf._slug = rel.replace(/^.*\//, '').replace(/\.\w+$/, ''); } catch (e) {}
      this.buffers.set(rel, buf);
      this.loading.delete(rel);
      this._evict();
      return buf;
    })().catch((e) => { this.loading.delete(rel); console.warn('[audio]', rel, e); return null; });
    this.loading.set(rel, p);
    return p;
  },

  // Decoded music is ~30 MB per track. Keep only the newest few so a long session doesn't pile up hundreds of MB
  // (that is what makes older iPhones stutter and eventually reload the page). Playing beds hold their own reference.
  _evict() {
    const keep = (pre, n) => { const ks = [...this.buffers.keys()].filter((k) => k.startsWith(pre) && k !== 'music/' + TRACKS.title + '.m4a'); while (ks.length > n) this.buffers.delete(ks.shift()); };
    keep('music/', 3); keep('amb/', 2);
  },

  _prefetchStart() {
    this.load('music/' + TRACKS.title + '.m4a');
    for (const s of PREFETCH_SFX) this.load('sfx/' + s + '.wav');
  },

  _applyVol() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, mv = (this.musicOn ? this.musVol : 0) * this.pauseMul;
    if (this.mus) this.mus.gain.setTargetAtTime(mv, t, 0.08);
    if (this.sfxG) this.sfxG.gain.setTargetAtTime(this.sfxOn ? this.sfxVol : 0, t, 0.03);
    if (this.voiceG) this.voiceG.gain.setTargetAtTime(this.voiceVol, t, 0.03);
    if (this.ambG) this.ambG.gain.setTargetAtTime(this.ambVol * (this.pauseMul < 1 ? 0.5 : 1), t, 0.08);
    if (this.songBus) this.songBus.gain.setTargetAtTime(mv, t, 0.08);
    if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.9, t, 0.04);
  },

  setMusic(on) {
    if (typeof on === 'number') {
      this.musVol = Math.max(0, Math.min(1, on));
      this.musicOn = this.musVol > 0.01;
      if (this.musicOn) this.lastMusVol = this.musVol;
    } else {
      this.musicOn = !!on;
      if (this.musicOn && this.musVol <= 0.01) this.musVol = this.lastMusVol || 0.7;
      if (!this.musicOn) this.lastMusVol = this.musVol || this.lastMusVol;
    }
    this._applyVol();
  },
  setSfx(on) {
    if (typeof on === 'number') {
      this.sfxVol = Math.max(0, Math.min(1, on));
      this.sfxOn = this.sfxVol > 0.01;
      if (this.sfxOn) this.lastSfxVol = this.sfxVol;
    } else {
      this.sfxOn = !!on;
      if (this.sfxOn && this.sfxVol <= 0.01) this.sfxVol = this.lastSfxVol || 0.75;
    }
    this._applyVol();
  },
  setAmb(on) {
    if (typeof on === 'number') this.ambVol = Math.max(0, Math.min(1, on));
    else this.ambVol = on ? (this.lastAmbVol || 0.45) : 0;
    if (this.ambVol > 0.01) this.lastAmbVol = this.ambVol;
    this._applyVol();
  },
  cycleVol(which) {
    const steps = [0, 0.25, 0.5, 0.75, 1];
    const cur = which === 'mus' ? (this.musicOn ? this.musVol : 0) : which === 'sfx' ? (this.sfxOn ? this.sfxVol : 0) : which === 'voice' ? this.voiceVol : this.ambVol;
    let i = steps.reduce((a, v, idx) => Math.abs(v - cur) < Math.abs(steps[a] - cur) ? idx : a, 0);
    const n = steps[(i + 1) % steps.length];
    if (which === 'mus') this.setMusic(n);
    else if (which === 'sfx') this.setSfx(n);
    else if (which === 'voice') this.setVoice(n);
    else this.setAmb(n);
    return n;
  },
  // per-track loudness trim (measured, see TRACK_GAIN): every bed and real song sits at the same perceived level
  tgain(slug) { return (slug && TRACK_GAIN[slug]) || 1; },
  // pause: music fades right down (ambience halves) and comes back where it was
  setPauseDim(on) { const m = on ? 0.12 : 1; if (m === this.pauseMul) return; this.pauseMul = m; this._applyVol(); },
  toggleMute() { this.muted = !this.muted; this._applyVol(); return this.muted; },
  setVoice(v) { this.voiceVol = Math.max(0, Math.min(1, v)); if (this.voiceVol > 0.01) this.lastVoiceVol = this.voiceVol; this._applyVol(); },
  // a short dip under a key SFX (boss hit, artifact, level clear) so the moment cuts through; dialogue duck rides on duckG separately
  duckKey(depth = 0.55, hold = 0.25) { const c = this.ctx, k = this.kduck; if (!c || !k) return; const now = c.currentTime;
    k.gain.cancelScheduledValues(now); k.gain.setValueAtTime(Math.max(0.05, k.gain.value), now); k.gain.linearRampToValueAtTime(depth, now + 0.03); k.gain.setValueAtTime(depth, now + 0.03 + hold); k.gain.linearRampToValueAtTime(1, now + 0.45 + hold); },
  volLabel(v, on = true) { if (!on || v <= 0.01) return 'OFF'; return Math.round(v * 100) + '%'; },

  // LET-RING: a ring song (Hypotheticals) is never cut by a skip or a step change. While it rings out, every later music
  // request is queued (only the LATEST is kept) and nothing else starts, so there are never two songs at once. At its
  // natural end the latest request fades in. Exceptions: the title / menus (play('title')) stop it; a gameplay-synced
  // one-shot (playOnce) or a clock-locked song (playSong with at) takes the channel with a short fade, because its
  // gameplay can't wait. Pause/resume just carries on (the context keeps running; the pause dim applies).
  ringing() { const k = this.songKey; return !!(k && this.songSrc && REAL_SONGS[k] && REAL_SONGS[k].ring && !this.songLooping); },
  ringQueue(req) { this.ringQ = req; this.ringQAt = this.ctx ? this.ctx.currentTime : 0; },
  ringDuck(on) { const g = this.songDuckG, c = this.ctx; const v = on && this.ringing() && this.ringQ ? 0.5 : 1; this.ringDucked = v < 1; if (g && c) g.gain.setTargetAtTime(v, c.currentTime, 0.15); },
  ringEnd(force, fade = 1.5) { // stop a ringing song now (title / takeover); the queue is dropped (the caller is the new owner)
    if (!this.ringing()) return false; this.ringQ = null; this.afterSong = null; this._ringForce = true; this.stopSong(true, fade); this._ringForce = false; this.ringDuck(false); return true; },
  _ringHandoff() { // natural end of a ring song: start the latest queued request (fade in from silence)
    const q = this.ringQ; this.ringQ = null; this.ringDuck(false); this.ringHandoffAt = this.ctx ? this.ctx.currentTime : 0; this.ringHandoffs = (this.ringHandoffs || 0) + 1;
    if (!q) return false;
    if (q.kind === 'bed') { this.play(q.name, 2.0); return true; }
    if (q.kind === 'song') { this.playSong(q.key, q.onEnd, q.at).then(q.resolve); return true; }
    if (q.kind === 'silence') return true;
    return false; },

  play(name, fadeIn) {
    if (this.ringing()) { // let-ring: the song finishes first
      if (name === 'title') this.ringEnd(true, 1.5); // back to the menus: the title takes the channel
      else { this.ringQueue({ kind: 'bed', name }); this.afterSong = null; return; }
    }
    // while one of the real songs is playing, scene changes don't cut it off: the cue waits until it ends
    if (this.songKey && this.songSrc) { // (even the song's own fallback cue: a bed never starts under a live song)
      if (REAL_SONGS[this.songKey] && !REAL_SONGS[this.songKey].keep) { this.afterSong = null; this.stopSong(true, 2.5); }
      else { this.afterSong = name; return; }
    }
    const key = TRACKS[name] ? name : (TRACKS[name] === undefined && SONGS[name] ? name : null);
    if (!key) { console.warn('[audio] unknown music cue', name); return; } // never fall back to the menu song (it belongs to the menus and Chrome only)
    const slug = TRACKS[key];
    if (this.cur === key && this.musSrc) return;
    // a real song still decoding loses to a newer cue: it must never start on top of this bed later
    if (this.songKey && !this.songSrc) { this.songKey = null; this.songState = 'cancelled'; this.songFallback = null; }
    this.cur = key; this.onceKey = null;
    this.duck(false);
    if (!this.ctx) { this.pending = key; return; }
    const req = ++this.musReq;
    this.load('music/' + slug + '.m4a').then((buf) => {
      if (!buf || this.cur !== key || req !== this.musReq) return;
      // title: slightly longer fade-in and loop overlap so the 96s trap-violin bed eases in and crosses back on itself cleanly
      const fade = fadeIn || (key === 'title' ? 1.8 : 1.2), overlap = key === 'title' ? 1.8 : 1.4;
      this._startBed('mus', buf, fade, overlap);
    });
  },

  // One-shot song (no looping) whose position the game can read, for the sing-along. Returns a promise that resolves once it is playing.
  playOnce(name) {
    const key = TRACKS[name] ? name : null; if (!key) { console.warn('[audio] unknown music cue', name); return Promise.resolve(false); } const slug = TRACKS[key];
    this.ringEnd(true, 0.8); // a gameplay-synced one-shot can't wait for a ring-out
    if (this.songKey) this.stopSong(true, 0.8);
    this.cur = key; this.onceKey = key; this.onceT0 = null; this.duck(false);
    if (!this.ctx) return Promise.resolve(false);
    const req = ++this.musReq;
    return this.load('music/' + slug + '.m4a').then((buf) => {
      if (!buf || this.cur !== key || !this.ctx || req !== this.musReq) return false;
      this._stopBed('mus'); this.cur = key;
      const c = this.ctx, g = c.createGain(), now = c.currentTime;
      g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(this.tgain(slug), now + 0.03); g.connect(this.mus);
      const src = c.createBufferSource(); src.buffer = buf; src.connect(g); src.start(now);
      this.musGain = g; this.musSrc = src; this.onceT0 = now; this.onceDur = buf.duration; return true;
    });
  },
  // Real song: game music fades out, the song plays once on its own bus (follows the music volume slider),
  // then the scene's own music comes back. Resolves to true when the real file plays, false when it fell back.
  async loadSong(key) {
    const S = REAL_SONGS[key]; if (!S || !this.ctx) return null;
    for (const ext of ['mp3', 'm4a']) { const rel = 'songs/' + S.file + '.' + ext; const buf = await this.load(rel); if (buf) { this.songRel = rel; return buf; } }
    return null;
  },
  preloadSong(key) { if (this.ctx && REAL_SONGS[key]) this.loadSong(key); },
  // at(): optional playhead source (seconds); the song starts there once decoded (the ch7 escape ties it to the level clock)
  playSong(key, onEnd, at) {
    const S = REAL_SONGS[key]; if (!S) return Promise.resolve(false);
    if (this.songKey === key && this.songSrc) return Promise.resolve(true);
    if (this.ringing()) { if (at) this.ringEnd(true, 0.8); else return new Promise((resolve) => { this.ringQueue({ kind: 'song', key, onEnd, at, resolve }); this.afterSong = null; }); }
    this.stopSong(true);
    const resume = this.cur; this.songKey = key; this.songFallback = S.fallback; this.songState = 'loading'; this.afterSong = resume;
    if (!this.ctx) { this.songKey = null; this.songState = 'fallback'; this.play(S.fallback); return Promise.resolve(false); }
    // drop decoded beds first: a full song is the biggest buffer the game ever holds
    for (const k of [...this.buffers.keys()]) if (k.startsWith('music/') && !k.endsWith(TRACKS.title + '.m4a')) this.buffers.delete(k);
    this._stopBed('mus'); this.cur = null; this.onceKey = null;
    const req = ++this.musReq;
    return this.loadSong(key).then((buf) => {
      if (this.songKey !== key || req !== this.musReq) return false;
      if (!buf) { this.songState = 'fallback'; this.songKey = null; const f = S.fallback; this.songFallback = null; this.play(f); return false; }
      const c = this.ctx, g = c.createGain(), now = c.currentTime + 0.05;
      // own bus: follows the music slider but skips the dialogue duck (cutscenes duck the score, not their song)
      this._applyVol();
      g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(this.tgain(S.file), now + 0.8); g.connect(this.songBus);
      const lpEnd = S.loop ? Math.min(S.loopTo || buf.duration, buf.duration) : 0; const off = at ? Math.max(0, Math.min(buf.duration - 0.5, at() || 0)) : S.loop ? ((S.resume && this.songResume[key]) || S.loopFrom || 0) : 0; const src = c.createBufferSource(); src.buffer = buf; src.connect(g);
      if (S.loop) { src.loop = true; src.loopStart = S.loopFrom || 0; src.loopEnd = lpEnd; } this._killStray(null, 0.6); this._track(src); src.start(now, off); this.songEndAt = S.endAt || 0; if (S.endAt && S.endAt > off) src.stop(now + (S.endAt - off)); // ends where the music ends (trailing silence skipped)
      this.songBuf = buf; this.songSrc = src; this.songGain = g; this.songT0 = now - off; this.songLoopSpan = S.loop ? [S.loopFrom || 0, lpEnd] : null; this.songDur = buf.duration; this.songState = 'playing'; this.cur = 'song:' + key;
      src.onended = (ev) => { if (this.songSrc !== ev.target) return;
        // held (ending cut -> credits): the song never runs out under the credits; it loops a soft middle stretch instead
        if (this.songHold && S.loopFrom != null) { const t = c.currentTime, lg = c.createGain(); lg.gain.setValueAtTime(0.0001, t); lg.gain.linearRampToValueAtTime((S.loopGain || 0.5) * this.tgain(S.file), t + 2.5); lg.connect(this.songBus);
          const ls = c.createBufferSource(); ls.buffer = buf; ls.loop = true; ls.loopStart = S.loopFrom; ls.loopEnd = Math.min(S.loopTo || buf.duration, buf.duration); ls.connect(lg); ls.start(t, S.loopFrom);
          ls.onended = () => { if (this.songSrc === ls) { this.songSrc = null; this.songGain = null; this.songKey = null; this.songState = 'ended'; } };
          this.songSrc = ls; this.songGain = lg; this.songLooping = true; this.songState = 'looping'; return; }
        this.songSrc = null; this.songGain = null; this.songKey = null; this.songState = 'ended'; this.buffers.delete(this.songRel); const next = this.afterSong; this.afterSong = null; this.cur = null; if (onEnd) try { onEnd(); } catch (e) {}
        if (S.ring && this._ringHandoff()) return; if (next) this.play(next); };
      return true;
    });
  },
  // a short rise in the score for a story beat (real songs on their own bus are left alone)
  swell(gain = 1.3, hold = 2.5) { const c = this.ctx, m = this.mus; if (!c || !m || !this.musicOn) return; const base = this.musVol, top = Math.min(1, base * gain), now = c.currentTime;
    m.gain.cancelScheduledValues(now); m.gain.setValueAtTime(m.gain.value, now); m.gain.linearRampToValueAtTime(top, now + 0.6); m.gain.setValueAtTime(top, now + 0.6 + hold); m.gain.linearRampToValueAtTime(base, now + 2.8 + hold); },
  // keep the song alive across the ending cut and the credits; releasing it fades a soft loop out
  holdSong(on) { this.songHold = !!on; if (!on && this.songLooping) { this.songLooping = false; this.stopSong(false, 3); } },
  // jump the playing song to t seconds (quick crossfade); used when the level clock and the song drift apart
  seekSong(t) { const c = this.ctx, buf = this.songBuf, old = this.songSrc, og = this.songGain; if (!c || !buf || !old || this.songLooping) return; t = Math.max(0, Math.min(buf.duration - 0.3, t));
    const now = c.currentTime, g = c.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(1, now + 0.25); g.connect(this.songBus);
    g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(this.tgain(buf._slug), now + 0.25); const src = c.createBufferSource(); src.buffer = buf; src.connect(g); this._track(src); src.onended = old.onended; old.onended = null; src.start(now, t); if (this.songEndAt && this.songEndAt > t) src.stop(now + (this.songEndAt - t));
    og.gain.cancelScheduledValues(now); og.gain.setValueAtTime(Math.max(0.0001, og.gain.value), now); og.gain.linearRampToValueAtTime(0.0001, now + 0.25); setTimeout(() => { try { old.stop(); } catch (e) {} }, 400);
    this.songSrc = src; this.songGain = g; this.songT0 = now - t; },
  // belt and braces for "never two songs": every song source is tracked; a new song or a stop fades out any stray one
  _track(src) { (this._srcs = this._srcs || new Set()).add(src); src.addEventListener('ended', () => this._srcs.delete(src)); },
  _killStray(except, fade = 0.6) { const c = this.ctx; if (!c || !this._srcs) return; for (const x of [...this._srcs]) { if (x === except) continue; this._srcs.delete(x); try { x.stop(c.currentTime + fade); } catch (e) { try { x.stop(); } catch (e2) {} } } },
  songElapsed() { return this.songSrc && this.ctx ? this.ctx.currentTime - this.songT0 : null; },
  stopSong(quiet, fade = 1.2) {
    if (this.ringing() && !this._ringForce) return; // let-ring: skips and scene changes never cut it (ringEnd() is the only way)
    { const k = this.songKey, S = REAL_SONGS[k], sp = this.songLoopSpan; if (S && S.resume && sp && this.songSrc && this.ctx) { const t = this.ctx.currentTime - this.songT0, len = sp[1] - sp[0]; this.songResume[k] = t < sp[1] ? t : sp[0] + ((t - sp[0]) % len); } }
    const s = this.songSrc, g = this.songGain, c = this.ctx, had = !!s; this.songLooping = false; this.songSrc = null; this.songGain = null; this.songKey = null; this.songFallback = null;
    if (had) { this.songState = 'ended'; if (this.songRel) this.buffers.delete(this.songRel); }
    if (c && this._srcs) setTimeout(() => this._killStray(this.songSrc, 0.05), fade * 1000 + 150); // strays (a superseded load or seek) never outlive a stop
    if (c && g) { const now = c.currentTime; g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now); g.gain.linearRampToValueAtTime(0.0001, now + fade); setTimeout(() => { try { s && s.stop(); } catch (e) {} }, fade * 1000 + 100); }
    if (!quiet && this.afterSong) { const n = this.afterSong; this.afterSong = null; this.cur = null; this.play(n); }
  },
  songPos() { if (!this.ctx || this.onceT0 == null || this.cur !== this.onceKey) return null; return this.ctx.currentTime - this.onceT0; },
  fadeOut(sec = 2) {
    const c = this.ctx, g = this.musGain; this.onceT0 = null;
    if (!c || !g) return; const now = c.currentTime; g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now); g.gain.linearRampToValueAtTime(0.0001, now + sec);
  },

  stop() {
    if (this.ringing()) { this.ringQueue({ kind: 'silence' }); this.afterSong = null; return; } // let-ring: the latest request is 'quiet'
    if (this.songKey && this.songSrc) { this.afterSong = null; return; } // a real song keeps playing over a quiet scene
    this.cur = null;
    this._stopBed('mus');
  },

  _startBed(kind, buf, fade, overlap) {
    const c = this.ctx;
    const dest = kind === 'mus' ? this.mus : this.ambG;
    const tokenName = kind + 'Token';
    this[tokenName]++;
    const token = this[tokenName];
    const start = () => {
      if (this[tokenName] !== token || !this.ctx) return;
      const g = c.createGain();
      const now = c.currentTime;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(kind === 'mus' ? this.tgain(buf._slug) : 1, now + fade);
      g.connect(dest);
      const s = c.createBufferSource();
      s.buffer = buf;
      s.connect(g);
      s.start(now);
      const prevG = this[kind + 'Gain'], prevS = this[kind + 'Src'];
      if (prevG) {
        prevG.gain.cancelScheduledValues(now);
        prevG.gain.setValueAtTime(Math.max(0.0001, prevG.gain.value), now);
        prevG.gain.linearRampToValueAtTime(0.0001, now + fade);
        setTimeout(() => { try { prevS && prevS.stop(); } catch (e) {} }, (fade + 0.05) * 1000);
      }
      this[kind + 'Gain'] = g; this[kind + 'Src'] = s;
      const wait = Math.max(0.5, buf.duration - overlap) * 1000;
      this[kind + 'Timer'] = setTimeout(start, wait);
    };
    if (this[kind + 'Timer']) { clearTimeout(this[kind + 'Timer']); this[kind + 'Timer'] = null; }
    start();
  },

  _stopBed(kind) {
    this[kind + 'Token']++;
    if (this[kind + 'Timer']) { clearTimeout(this[kind + 'Timer']); this[kind + 'Timer'] = null; }
    const c = this.ctx, g = this[kind + 'Gain'], s = this[kind + 'Src'];
    if (c && g) {
      const now = c.currentTime;
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
      g.gain.linearRampToValueAtTime(0.0001, now + 0.6);
      setTimeout(() => { try { s && s.stop(); } catch (e) {} }, 700);
    }
    this[kind + 'Gain'] = null; this[kind + 'Src'] = null;
    if (kind === 'amb') this.ambCur = null;
  },

  setPhase(p) {
    if (!this.musFilter || !this.ctx) return;
    const k = Math.max(0, Math.min(1, +p || 0));
    const f = 1100 + k * 17000;
    this.musFilter.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.25);
  },

  duck(on) {
    if (!this.duckG || !this.ctx) return;
    this.duckG.gain.setTargetAtTime(on ? 0.28 : 1, this.ctx.currentTime, 0.08);
  },

  ambience(name) {
    const slug = AMB_MAP[name] || (name && String(name).startsWith('amb_') ? name : null);
    if (!slug) { this._stopBed('amb'); return; }
    if (this.ambCur === slug && this.ambSrc) return;
    this.ambCur = slug;
    if (!this.ctx) return;
    this.load('amb/' + slug + '.m4a').then((buf) => {
      if (!buf || this.ambCur !== slug) return;
      this._startBed('amb', buf, 0.9, 1.2);
    });
  },

  setEnv(cfg = {}, id = '') {
    const s = ((cfg.bg || '') + ' ' + (cfg.ts || '') + ' ' + id + ' ' + (cfg.music || '')).toLowerCase();
    let bed = null;
    if (/spart/.test(s)) bed = null; // Spartaints carries its own kitchen SFX + crowd cues (and 'spartaints' would match /saints/)
    else if (cfg.falls || cfg.wet || /falls|niagara|zip/.test(s)) bed = 'falls';
    else if (/saints|stadium|crowd/.test(s)) bed = 'crowd';
    else if (cfg.steam || /hottub|cabin|fire|camp/.test(s)) bed = 'fire';
    else if (/kitchen|sizzle/.test(s)) bed = null;
    else if (/rain|\balley\b|\bdocks\b/.test(s)) bed = 'rain'; // ch6 Night Watch is the rain chapter
    else if (/deli|stairwell/.test(s)) bed = 'city';
    else if (/snow|collapse|rubble/.test(s)) bed = 'wind';
    else if (/river|kayak|stream|dock|coast/.test(s)) bed = 'river';
    else if (/storm/.test(s)) bed = 'storm';
    else if (/night|stars|parknight|alley/.test(s)) bed = 'crickets';
    else if (/meadow|woods|forest|highland|park|summit|hammock|vermont/.test(s)) bed = 'birds';
    else if (/nola|market|city|office|deli|rooftop/.test(s)) bed = 'city';
    else if (/cave|tunnel/.test(s)) bed = 'water';
    else if (/wind|haze|cloud|desert/.test(s)) bed = 'wind'; // ch9 open road: desert wind
    else if (/flood|ruin/.test(s)) bed = 'water'; // ch10: dripping ruins, flood channels
    else if (/valley|wild/.test(s)) bed = 'birds';
    if (bed) this.ambience(bed); else if (this.ambCur) this._stopBed('amb');
  },

  softState: {},
  sfx(name, pitch = 1, vol = 0.9, pan) {
    if (!this.ctx || !this.sfxOn) return;
    let soft = null;
    if (SOFT[name] || TAME[name]) {
      const st = this.softState[name] || (this.softState[name] = { last: -1e9, att: 0, v: null }), t = performance.now();
      if (SOFT[name] && t - st.last < 120) return; // rate limit: spamming jump can't machine-gun
      st.att = t - st.last < 500 ? Math.min(SOFT[name] ? 4 : 3, st.att + 1) : 0; st.last = t;
      vol = (+vol || 0.9) * (TAME[name] || 1) * Math.pow(10, -(SOFT[name] ? 3 : 2.5) * st.att / 20);
      if (SOFT[name]) soft = st;
    }
    const files = resolveSfx(name);
    if (!files) return;
    // anti-machine-gun: the same cue twice inside 35 ms is one sound; inside 120 ms the repeat is quieter
    const nowMs = performance.now(), last = this.sfxLast[name] || -1e9; if (nowMs - last < 35 && !/^(note|voice_)/.test(name)) return; const rep = !soft && nowMs - last < 120 && !REPEAT_OK.test(name); this.sfxLast[name] = nowMs;
    const file = files[Math.floor(Math.random() * files.length)];
    let rate = (typeof pitch === 'number' && pitch > 0) ? pitch : 1;
    const isVoice = name.startsWith('voice_'), isNote = name.startsWith('note');
    if (isNote) rate *= noteRate(name.slice(4));
    if (isVoice) {
      const who = name.slice(6);
      const table = { james: 0.85, sarah: 1.15, nana: 1.2, lupe: 1.05, dex: 0.8, sal: 0.7, narr: 1, kit: 1.1 };
      rate *= table[who] || (0.9 + (who.length % 5) * 0.05);
    }
    // small random pitch + stereo spread so repeated cues never sound copy-pasted (musical notes stay in tune)
    if (!isNote) rate *= 1 + (Math.random() - 0.5) * (isVoice ? 0.04 : soft ? 0.08 : 0.07);
    if (KEY_SFX.has(name)) this.duckKey();
    const rel = 'sfx/' + file + '.wav';
    const playBuf = (buf) => {
      if (!buf || !this.ctx) return;
      const c = this.ctx, now = c.currentTime;
      const s = c.createBufferSource();
      s.buffer = buf;
      s.playbackRate.value = Math.max(0.35, Math.min(2.4, rate));
      const g = c.createGain(), v = Math.max(0, Math.min(1, +vol || 0.9)) * (rep ? 0.6 : 1);
      g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(v, now + 0.004); // 4 ms attack: no click
      let out = g;
      if (c.createStereoPanner && !isVoice) { const pn = c.createStereoPanner(); pn.pan.value = Math.max(-0.6, Math.min(0.6, typeof pan === 'number' ? pan : (Math.random() - 0.5) * 0.24)); g.connect(pn); out = pn; }
      s.connect(g); out.connect(isVoice && this.voiceG ? this.voiceG : this.sfxG);
      if (soft) { // voice stealing: the previous jump fades out in ~15 ms, so jumps never stack
        const o = soft.v; if (o) { try { o.g.gain.cancelScheduledValues(now); o.g.gain.setValueAtTime(o.g.gain.value, now); o.g.gain.linearRampToValueAtTime(0.0001, now + 0.015); o.s.stop(now + 0.02); } catch (e) {} }
        const v = { s, g }; soft.v = v; this.softLive = (this.softLive || 0) + 1; s.onended = () => { this.softLive--; if (soft.v === v) soft.v = null; };
      }
      try { s.start(now); } catch (e) {}
    };
    const cached = this.buffers.get(rel);
    if (cached) playBuf(cached);
    else this.load(rel).then(playBuf);
  },
};
