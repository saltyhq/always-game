// Verifies recorded audio files exist for every cue, and the engine has no oscillator path.
import { readFileSync, existsSync, statSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(resolve(root, 'public/js/audio.js'), 'utf8');
const fails = [];
const ok = (c, m) => { if (!c) fails.push(m); };

ok(!/createOscillator|PeriodicWave|chiptune|buildSong/.test(src), 'audio.js still contains a synth/chiptune path');
ok(/TRACKS/.test(src) && /SFX_MAP/.test(src), 'missing TRACKS or SFX_MAP');

const trackSlugs = [...src.matchAll(/:\s*'([a-z0-9-]+)'/g)]
  .map((m) => m[1]);
// parse TRACKS block more carefully
const tm = src.match(/export const TRACKS = \{([\s\S]*?)\n\};/);
ok(!!tm, 'TRACKS block missing');
const tracks = {};
if (tm) for (const m of tm[1].matchAll(/([A-Za-z0-9_]+):\s*'([a-z0-9-]+)'/g)) tracks[m[1]] = m[2];
ok(Object.keys(tracks).length >= 30, 'too few TRACKS keys: ' + Object.keys(tracks).length);
const seen = new Set();
for (const [k, slug] of Object.entries(tracks)) {
  const f = resolve(root, 'public/audio/music', slug + '.m4a');
  if (seen.has(slug)) continue;
  seen.add(slug);
  ok(existsSync(f) && statSync(f).size > 40000, `missing/small music ${k} -> ${slug}.m4a`);
}

const sm = src.match(/const SFX_MAP = \{([\s\S]*?)\n\};/);
ok(!!sm, 'SFX_MAP missing');
const sfxFiles = new Set();
if (sm) for (const m of sm[1].matchAll(/'([a-z0-9_]+)'/g)) sfxFiles.add(m[1]);
for (const slug of sfxFiles) {
  const f = resolve(root, 'public/audio/sfx', slug + '.wav');
  ok(existsSync(f) && statSync(f).size > 200, `missing/small sfx ${slug}.wav`);
}

const am = src.match(/const AMB_MAP = \{([\s\S]*?)\n\};/);
ok(!!am, 'AMB_MAP missing');
if (am) for (const m of am[1].matchAll(/:\s*'([a-z0-9_]+)'/g)) {
  const f = resolve(root, 'public/audio/amb', m[1] + '.m4a');
  ok(existsSync(f) && statSync(f).size > 1000, `missing/small amb ${m[1]}.m4a`);
}

const ui = readFileSync(resolve(root, 'public/js/ui.js'), 'utf8');
ok(!/chiptunes generated live/.test(ui), 'credits still mention chiptunes');
ok(/Kevin MacLeod/.test(ui), 'credits missing MacLeod attribution');
ok(/cycleVol/.test(ui) && /AMBIENCE/.test(ui), 'settings missing volume sliders / ambience');

ok(existsSync(resolve(root, 'docs/AUDIO_CUE_SHEET.md')), 'missing cue sheet');
ok(existsSync(resolve(root, 'docs/AUDIO_CREDITS.md')), 'missing credits doc');

if (fails.length) {
  console.error('FAIL', fails.length);
  for (const f of fails) console.error(' -', f);
  process.exit(1);
}
const musBytes = [...seen].reduce((n, s) => n + statSync(resolve(root, 'public/audio/music', s + '.m4a')).size, 0);
console.log(JSON.stringify({
  ok: true,
  tracks: Object.keys(tracks).length,
  uniqueMusic: seen.size,
  sfx: sfxFiles.size,
  musicMB: +(musBytes / 1e6).toFixed(2),
}, null, 2));
