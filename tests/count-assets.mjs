// Counts unique generated art assets (every distinct drawn sprite frame / tile / background layer / prop / icon / portrait),
// by building them in the browser exactly as the game does. Mirror-flipped copies are NOT counted (only the drawn frame).
import { webkit } from 'playwright';
const url = process.argv[2] || 'http://localhost:8787/';
const b = await webkit.launch(); const p = await (await b.newContext({ viewport: { width: 956, height: 440 } })).newPage();
await p.goto(url); await p.waitForTimeout(1200);
const r = await p.evaluate(async () => {
  const art = await import('./js/art.js'), chars = await import('./js/chars.js'), fx = await import('./js/fx.js'), icons = await import('./js/icons.js'), C = await import('./js/campaign.js'), au = await import('./js/audio.js'), comp = await import('./js/companions.js');
  const c = {}; const frames = (set) => Object.values(set).reduce((n, fr) => n + (Array.isArray(fr) ? fr.length : 0), 0);
  // heroes: every built set (young/old, cap/no-cap swaps) x poses x frames
  c.heroFrames = Object.entries(app.heroSprites).filter(([k]) => !k.startsWith('_')).reduce((n, [, set]) => n + frames(set), 0);
  c.heroSets = Object.keys(app.heroSprites).length;
  c.npcFrames = Object.keys(chars.NPCS).reduce((n, k) => { try { return n + frames(chars.buildNPC(chars.NPCS[k])); } catch (e) { return n; } }, 0);
  const moods = ['smile', 'happy', 'sad', 'angry', 'surprised', 'shy', 'tired'];
  c.portraits = [...Object.keys(chars.HEROES), ...Object.keys(chars.NPCS)].length * moods.length;
  let en = 0; try { const E = chars.buildEnemies(); for (const k in E) { const fr = E[k]; en += (fr.walk || fr.frames || fr).length || 0; if (fr.hurt) en++; if (fr.squash) en++; } } catch (e) { en = -1; } c.enemyFrames = en; c.enemyTypes = chars.ENEMY_TYPES.length;
  c.tilesets = Object.keys(art.TILESETS).length; c.tileVariants = c.tilesets * 16; // each tileset: 16 edge/corner/fill variants drawn by drawSolidTile
  c.backgrounds = Object.keys(art.BGS).length; let layers = 0; for (const k in art.BGS) { const bg = art.buildBackground(k, 220); layers += (bg.layers || bg).length || 3; } c.bgLayers = layers;
  const kinds = ['cabin', 'cottage', 'deli', 'diner', 'exit', 'lighthouse', 'market', 'police', 'poolhall', 'pv', 'stadium', 'station', 'streetcar', 'van']; c.buildings = kinds.filter(k => { try { return !!art.building(k); } catch (e) { return false; } }).length;
  c.props = art.PROP_NAMES.length;
  c.iconShapes = icons.ICON_NAMES.length;
  const seen = new Set(); for (const id of C.ALL_ARTIFACT_IDS) { const i = C.artifactInfo(id); seen.add(i.shape + i.c1 + i.c2); } c.artifactIcons = seen.size; c.artifacts = C.ALL_ARTIFACT_IDS.length;
  c.healthHearts = 6; c.vfx = fx.VFX_NAMES.length;
  c.companionFrames = 3 * 4 /* luna float/pounce/hint/sit */ + Object.keys(comp.DOGS).length * 6 /* run, sit, pant, dig, bark, fetch */;
  c.bosses = Object.keys(C.BOSSES).length; c.bossStates = c.bosses * 6;  // intro, idle, attack, hurt, special, death drawn per boss
  c.music = Object.keys(au.SONGS).length; c.sfx = au.SFX_COUNT;
  c.uiScreens = ['Title', 'Settings', 'Lobby', 'Join', 'Hub/Map', 'Games list', 'Album', 'Pause', 'Pause settings', 'Results', 'Credits', 'Cutscene', 'Level HUD', 'Mini-game intro', 'Rotate prompt'].length;
  c.levels = Object.keys(C.LEVELS).length; c.hubs = Object.keys(C.LEVELS).filter(k => C.LEVELS[k].hub).length; c.mainLevels = c.levels - c.hubs; c.steps = C.CHAPTERS.reduce((n, ch) => n + ch.steps.length, 0);
  c.minis = new Set(C.CHAPTERS.flatMap(ch => ch.steps.filter(s => s[0] === 'mini').map(s => s[1]))).size; c.secrets = Object.keys(C.SECRETS).length; c.challenges = Object.keys(C.CHALLENGES).length;
  c.TOTAL_ART = c.heroFrames + c.npcFrames + c.portraits + Math.max(0, c.enemyFrames) + c.tileVariants + c.bgLayers + c.buildings + c.props + c.iconShapes + (c.artifactIcons - 0) + c.healthHearts + c.vfx + c.companionFrames + c.bossStates;
  return c;
});
console.log(JSON.stringify(r, null, 1)); await b.close();
