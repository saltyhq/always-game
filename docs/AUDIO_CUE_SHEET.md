# Always. — Audio cue sheet

All music and sound in the game are **real recordings** (no 8-bit or synthesized beeps). Most music is Kevin MacLeod, CC BY 4.0, from [incompetech.com](https://incompetech.com). The title theme is Watermelon_Beats via Pixabay; other exceptions (The Raven's Song, Chrome's violin) are listed below. Sound effects and ambience come from Kenney, OpenGameArt (CC0 / CC-BY), and Freesound (CC0), mixed quietly with softened highs.

Engine: `public/js/audio.js`. Files live under `public/audio/{music,sfx,amb}/` and are **lazy-loaded** per cue (title + a few UI sounds prefetch after the first tap). Format: music/ambience AAC `.m4a`, SFX 22.05 kHz mono `.wav`. Target loudness is about −16 LUFS for music and quieter for SFX, with a high-shelf cut and a limiter for phone speakers.

Loops: each track crossfades into itself about 1.4s from the end. Boss fights open with a low-passed version of their theme and open the filter as the fight progresses (`Audio.setPhase`). Dialogue ducks the music. Settings offer MUSIC / SOUND / AMBIENCE volume in 25% steps.

## Music cues

| Cue key | Track | Mood / where it plays | Length | License |
|---|---|---|---|---|
| `title` | Violin Nostalgic Rap — Watermelon_Beats | Title screen, lobby, chapter map. Melancholic violin over trap 808s. Loop excerpt 96s (from 0:39.69). | 96.0s | Pixabay Content License |
| `always` | Two Together — Kevin MacLeod | Reunion and cottage callbacks. Soft piano, calming bright. | 110.0s | CC BY 4.0 |
| `ch1` | Almost New — Kevin MacLeod | First Night. Warm, slightly playful early-relationship cue. | 110.0s | CC BY 4.0 |
| `ch2` | Easy Lemon — Kevin MacLeod | Cloud Nine / early dates. Laid-back electric-guitar lounge. | 110.0s | CC BY 4.0 |
| `nola` | DarxieLand — Kevin MacLeod | The Big Easy, French Market, second-line brass. Real Dixieland jazz. | 110.0s | CC BY 4.0 |
| `nola_club` | Backbay Lounge — Kevin MacLeod | The bite bar, smoky club night. | 110.0s | CC BY 4.0 |
| `nola_stadium` | Night on the Docks - Trumpet — Kevin MacLeod | Saints game. Trumpet-forward stadium jazz. | 110.0s | CC BY 4.0 |
| `nola_violin` | Hyper Violin Beats — John Bartmann | Chrome the metal violinist, outside the Superdome. Electric violin, synth and electronic beats; one-shot in the mini, looped as a bed in the cutscene. Excerpt 2:00 (from 0:06), faded and loudness-normalised. | 120.0s | CC0 1.0 |
| `raven` | House of the Rising Sun - eric, julie, matt & richard (CC BY 2.0) | The Raven's Song sing-along mini (one-shot, vocals, line-timed lyrics). | 168.0s | CC BY 2.0 |
| `nola_circus` | Circus of Freaks — Kevin MacLeod | River circus / dark carnival. | 56.5s | CC BY 4.0 |
| `vermont / ch4` | Folk Round — Kevin MacLeod | Vermont chapter, folk acoustic. | 110.0s | CC BY 4.0 |
| `woods` | Thatched Villagers — Kevin MacLeod | Cabin, woods, frosty morning. | 110.0s | CC BY 4.0 |
| `sunset` | Wholesome — Kevin MacLeod | Hammock sunset at the summit. | 110.0s | CC BY 4.0 |
| `deli / ch3` | Late Night Radio — Kevin MacLeod | Brooklyn Deli city lo-fi. | 110.0s | CC BY 4.0 |
| `muzak / boss_david` | Local Forecast - Elevator — Kevin MacLeod | David / Brooke Team elevator-muzak parody. | 110.0s | CC BY 4.0 |
| `falls` | Majestic Hills — Kevin MacLeod | Niagara Falls chapter, orchestral swell. | 110.0s | CC BY 4.0 |
| `kitchen` | Hot Swing — Kevin MacLeod | Spartaints kitchen, frantic swing. | 50.06s | CC BY 4.0 |
| `river` | Whiskey on the Mississippi — Kevin MacLeod | Kayak, preserve, bridge jump. | 110.0s | CC BY 4.0 |
| `nightwatch` | Covert Affair — Kevin MacLeod | Night Watch noir. | 110.0s | CC BY 4.0 |
| `fall / ch7` | With the Sea — Kevin MacLeod | The Fall. Somber, tidal. | 110.0s | CC BY 4.0 |
| `lonely / ch5 / ch8` | Virtutes Instrumenti — Kevin MacLeod | Separate Ways, sparse and tender. | 110.0s | CC BY 4.0 |
| `road / ch9` | Long Stroll — Kevin MacLeod | Life on the Road. | 110.0s | CC BY 4.0 |
| `overgrown / ch6 / ch10` | Enchanted Valley — Kevin MacLeod | Overgrown, the cottage garden. | 110.0s | CC BY 4.0 |
| `ending` | Our Story Begins — Kevin MacLeod | Friends? Always. Then Two Together can reprise on credits? Credits play ending. | 84.59s | CC BY 4.0 |
| `mini` | Lobby Time — Kevin MacLeod | Default mini-game bed. | 110.0s | CC BY 4.0 |
| `boss` | Hitman — Kevin MacLeod | Default / Big Sal intensity. | 110.0s | CC BY 4.0 |
| `boss_pigeon` | Le Grand Chase — Kevin MacLeod | The Pigeon King, lighter chase. | 100.73s | CC BY 4.0 |
| `boss_paranoia` | Darkest Child — Kevin MacLeod | Paranoia, uneasy. | 110.0s | CC BY 4.0 |
| `boss_crime` | Rynos Theme — Kevin MacLeod | Kingpin. | 110.0s | CC BY 4.0 |
| `boss_weight / boss_storm` | The Descent — Kevin MacLeod | The Weight and The Storm. | 110.0s | CC BY 4.0 |
| `boss_collapse` | Clash Defiant — Kevin MacLeod | The Collapse, late-game swell. | 110.0s | CC BY 4.0 |

### Generation / description prompt (for any future re-record)

These are descriptions, not a request to synthesize chiptune. Each cue should stay a real-instrument recording in the same mood:

- **Violin Nostalgic Rap** (`title`): Watermelon_Beats, Pixabay Content License. Title screen, lobby, chapter map. Melancholic violin over trap 808s. Loop excerpt 1:36 starting at the beat drop (source 0:39.69–2:15.69), faded and loudness-normalised. The unused violin-only intro stays on the source page.
- **Two Together** (`always`): Reunion, cottage callbacks. Soft piano, calming bright. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Almost New** (`ch1`): First Night. Warm, slightly playful early-relationship cue. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Easy Lemon** (`ch2`): Cloud Nine / early dates. Laid-back electric-guitar lounge. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **DarxieLand** (`nola`): The Big Easy, French Market, second-line brass. Real Dixieland jazz. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Backbay Lounge** (`nola_club`): The bite bar, smoky club night. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Night on the Docks - Trumpet** (`nola_stadium`): Saints game. Trumpet-forward stadium jazz. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Hyper Violin Beats** (`nola_violin`): John Bartmann, CC0 1.0 (Free Music Archive). Chrome the metal violinist. Real recorded violin, synthesizer and electronic beats. Trimmed to two minutes around the first drop, faded and loudness-normalised, highs softened. Full track is 4:55; the unused later section (including a second drop near 3:36) stays on the source page.
- **Circus of Freaks** (`nola_circus`): River circus / dark carnival. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Folk Round** (`vermont / ch4`): Vermont chapter, folk acoustic. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Thatched Villagers** (`woods`): Cabin, woods, frosty morning. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Wholesome** (`sunset`): Hammock sunset at the summit. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Late Night Radio** (`deli / ch3`): Brooklyn Deli city lo-fi. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Local Forecast - Elevator** (`muzak / boss_david`): David / Brooke Team elevator-muzak parody. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Majestic Hills** (`falls`): Niagara Falls chapter, orchestral swell. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Hot Swing** (`kitchen`): Spartaints kitchen, frantic swing. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Whiskey on the Mississippi** (`river`): Kayak, preserve, bridge jump. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Covert Affair** (`nightwatch`): Night Watch noir. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **With the Sea** (`fall / ch7`): The Fall. Somber, tidal. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Virtutes Instrumenti** (`lonely / ch5 / ch8`): Separate Ways, sparse and tender. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Long Stroll** (`road / ch9`): Life on the Road. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Enchanted Valley** (`overgrown / ch6 / ch10`): Overgrown, the cottage garden. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Our Story Begins** (`ending`): Friends? Always. Then Two Together can reprise on credits? Credits play ending. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Lobby Time** (`mini`): Default mini-game bed. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Hitman** (`boss`): Default / Big Sal intensity. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Le Grand Chase** (`boss_pigeon`): The Pigeon King, lighter chase. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Darkest Child** (`boss_paranoia`): Paranoia, uneasy. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Rynos Theme** (`boss_crime`): Kingpin. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **The Descent** (`boss_weight / boss_storm`): The Weight and The Storm. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.
- **Clash Defiant** (`boss_collapse`): The Collapse, late-game swell. Warm, no harsh highs, loopable, about 90–120 seconds, real instruments only.

## Ambience beds

Chosen automatically from the scene (`Audio.setEnv`): birds and woods, night crickets, city/highway, rain, wind, storm, river, waterfall, campfire, stadium crowd.

| File | Title | Author | License |
|---|---|---|---|
| `amb/amb_water_short.m4a` | loop_water_01 | rockseller | CC0 |
| `amb/amb_rain_short.m4a` | loop_rain | rockseller | CC0 |
| `amb/amb_crickets.m4a` | night-crickets-ambience | Owlish Media | CC0 |
| `amb/amb_crowd.m4a` | Crowd ambience | Gregor Quendel | CC BY 4.0 |
| `amb/amb_birds.m4a` | Forest Day | JC Sounds | CC BY 4.0 |
| `amb/amb_night.m4a` | Forest Night | JC Sounds | CC BY 4.0 |
| `amb/amb_clearing.m4a` | Forest Clearing | JC Sounds | CC BY 4.0 |
| `amb/amb_river.m4a` | Mountain Stream | JC Sounds | CC BY 4.0 |
| `amb/amb_falls.m4a` | Waterfall | JC Sounds | CC BY 4.0 |
| `amb/amb_rain.m4a` | Light Rain | JC Sounds | CC BY 4.0 |
| `amb/amb_wind.m4a` | Winter Wind | JC Sounds | CC BY 4.0 |
| `amb/amb_evening.m4a` | Summer Evening | JC Sounds | CC BY 4.0 |
| `amb/amb_storm.m4a` | Heavy Thunderstorm | JC Sounds | CC BY 4.0 |
| `amb/amb_fire.m4a` | Campfire Crackling | JC Sounds | CC BY 4.0 |
| `amb/amb_city.m4a` | loop_highway | geekygnome | CC0 |
| `amb/amb_fire2.m4a` | fireplace loop | StarNinjas | CC0 |
| `amb/amb_crickets2.m4a` | cricket ambience | via OpenGameArt | CC0 |

## Sound effects

Recorded one-shots, trimmed and softened. Jump / double-jump / land are soft low-passed boops and thumps (no breathy whoosh), rate-limited, attenuated on quick repeats, and played with voice stealing; the partner's jump plays 6 dB softer (Jim t157u). Magical pickups layer a real bell/chime with glass or a completion ding — never a synth beep. James’s hat uses a cloth/blanket flop; Sarah’s hair tie uses a rubber-band snap. Ring shimmer is a real small chime.

Coverage includes: UI taps, footsteps by surface, jump/land, hat flop, hair-tie snap, ring shimmer, Luna purr/meow, popcorn crunch, pool balls, ping pong, paddles and water splashes, kitchen sizzle/chop, crowd cheers, doors, cars, rain/wind/birds beds, boss hits.


## St. Charles streetcar and the Pontchartrain chapter (no new audio assets)

Everything here reuses existing recorded audio: the `nola` track (darxieland) for the outbound ride, the lounge track `nola_club` (backbay-lounge) after the turn-around and on the Hot Tin rooftop, `amb_city` then `amb_evening` then `amb_crickets` as the light fades, the real `metalclick` sample as double rail clacks timed to the car's speed (silent while stopped), the real `bell1` sample for the bell cord (ding, ding), `door_open/close` at stops, and `sizzle` / `flip` / `plop` / `splat` samples in the B.E.C. mini. See docs/AUDIO_CREDITS.md for the licences of the tracks.
