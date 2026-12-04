# ALWAYS — Art Bible

Everything is procedural: sprites, tiles, backgrounds, icons, music and SFX are generated in code at startup. There are no image or audio files besides the generated app icons. No copyrighted assets are used.

## Look
- **Cute, chunky, warm 8-bit.** Chibi heroes about 18×22 px with big heads, 1 px dark outline (`#1a1220`), rosy cheeks and two-tone shading.
- **Low-res buffer** about 184 px tall, integer-scaled with nearest-neighbour filtering. Every edge stays crisp on Retina.
- **Palette mood per act:**
  - Act I: peach and lavender skies, saturated grass, golden windows.
  - Act II: dusk purples, cave blues, stormy greys.
  - Act III: mint, moss, sunrise gold, with vines over concrete.
- **Ink:** `#1a1220` for outlines and text shadows. Cream `#fff6e0` for UI text. Gold `#ffd75e` for highlights.

## Characters
| Who | Read | Colours |
|---|---|---|
| James | Brown hair, **blue eyes**, newsboy **flat cap** worn for life, teal hoodie | `#2fa89a` hoodie, `#5e3a22` hair, `#3a8aff` iris |
| Sarah | **Long flowing brown hair** (swings in run/jump), **green eyes**, mustard jacket | `#e8b030` jacket, `#8a5432` hair, `#2fb85a` iris |
| Officer Ruiz | Police cap, kind face | navy |
| Lupe | Puerta Vallarta's heart, red apron | warm reds |
| Earl (trombone), Mae (market vendor), Roxy Strings (violin), Mr. Ansel (old camera), Corvin "The Raven" (dark-circus guitar busker), Hank (Vermont cabin) | Chapter III–IV cast | instrument props drawn in hand |
| Dex, Sal, Nana, Kit, the Conductor, the Ranger, Maya, Otto | Supporting cast | Each has a distinct hair/coat silhouette |

- **Hero poses (15):** idle, run, jump, fall, punch, lift, hurt, climb, cheer, push, sit, sad, chill, talk, wave.
- **Eye variants:** open, blink, happy, hurt, sleepy, determined.
- **Aged variants:** grey streaks in the same brown hair (James keeps the cap, greying at the temples; Sarah gets a grey streak in her long hair), used in Chapter VIII and the ending.
- **Looks apply everywhere:** sprites, portraits, cutscenes, title screen and the older versions.
- **NPC poses (8):** idle, talk, wave, happy, sad, hurt, point, cheer.
- **Portraits:** 28×28 per mood for dialog.

## Enemies (14)
- critter, bee, frog, pigeon, puff, spiky snail, thug, drone, bat, armored beetle, crow, snapper, rover, wisp.
- Each enemy has 2–3 frames and a readable silhouette at 16 px.
- Friendly shapes (round, big eyes) early; mechanical and overgrown shapes late.

## Bosses (6)
- Pigeon King: crowned and fat.
- Paranoia: a fog blob with many eyes.
- Big Sal: wide coat and fists.
- The Weight: a stone golem with a crystal on its back.
- The Storm: a cloud with one eye.
- The Collapse: a ruined building with stone hands and a core.

## Worlds
- **Tilesets (10):** meadow, city brick, haze/cloud, night city, cave crystal, highland, ruin with vines, valley, **autumn** and **snow** (Vermont: frosted caps, icicles).
- **Autotiles:** grass caps with hanging blades, stones, bricks, cloud puffs, vines.
- **Parallax background sets (25):** park, dusk, parknight, rooftop, cloud9, munchies, alley, docks, quarry, cave, climb, station, storm, dawnroad, ruins, flood, wild, valley, **nola** (French Quarter balconies), **stadium**, **river** (Mississippi), **garden** (Garden District oaks), **vtwoods**, **vtsnow**, **vtnight**.
  - Layers: banded, dithered skies; mountains, skylines, trees and palms; ruins with ivy; stars, sun, moon and clouds.
- **Buildings:**
  - The police station (opening).
  - Puerta Vallarta: adobe walls, papel picado, cacti, wooden doors, and a green sign. It is referenced warmly and not as a trademark.
  - **Shooters** pool hall (neon sign), French Market stalls, the Saints dome, the green streetcar, Hank's cabin, train station and exit gate.
- **Cutscene sets:** walking-path parking lot (car, lamp, path sign, police station), Shooters interior, star sky with shooting star, front step with porch light, **Brewhaha** basement club (brick, pipes, neon mug, OPEN MIC chalkboard, curtain, spotlights), market stalls, riverside steps, old camera on a tripod, cabin interior (wood stove, woodpile, bed), sepia postcards.
- **Mood effects:** buzz (gentle camera sway, warm tint, "hic!" bubbles), haze (soft drifting smoke overlay), cold (breath puffs, frost vignette, snow, falling leaves), kiss glow.
- **Props:** about 40 prop types plus seeded variants (benches, lamps, hydrants, signs, mushrooms, flowers, cars with moss, cones, crates, crystals, fences, pines and more), scattered per biome.

## Effects and UI
- **Effects:** about 40 particle presets (dust, sparkle, gem burst, hearts, confetti, leaves, fireflies, rain, embers, bubbles, shockwave, feathers, zzz, notes, lightning and more).
- **UI icons:** about 90 generated icons (artifacts, UI glyphs, arrows, food and music).
- **Buttons:** wooden-plank buttons and dark-plum panels with a lavender top edge.
- **Font:** a custom 5×7 pixel font. Text uses an outline for legibility on any background.
- **App icon / share card:** a pixel heart over the two tiny friends on a sunset hill (generated by `tests/make-icons.mjs`).

## Audio
- **WebAudio chiptune, 10 generated songs:** title, one per chapter, boss, mini and ending. They use square/triangle/noise channels.
- **About 180 SFX presets:** hand-tuned plus generated families (notes, enemy cries, per-world steps, UI ticks).
- The Duet side game drops the music and builds its groove from note SFX.
