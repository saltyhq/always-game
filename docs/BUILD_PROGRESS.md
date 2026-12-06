# Build progress — approved batch (v60)

**Branch: `big-build`. Push the branch often; do NOT push main or deploy until the final verification passes.**
Resume rule: `git checkout big-build`, then read this file, `git log --oneline -20`, then continue at the first unchecked item. Commit + push after each item.
Deploy (ONLY at the very end, after merge to main): `trigger_deploy` on Render `srv-dca0r2ou01pc73biusl0` (always-game-east), then curl the changed JS to verify.
Perf rule: 60 fps on iPhone 15 / 16 Pro Max; `app._queue()` must run on every exit path of `frame()`.
Tests after each chunk: `node tests/smoke.mjs`, `node tests/audio-cues.mjs`, relevant scene test; `node tests/ui-overlap.mjs <url> - title` for UI.

Approved: 1 2 3 4 6 9 11 12 13 14 15 16 17 18 19 20 21 22 24 26 26a 27 28 29 31 32 33 34 35 36 37 38 39 40 41 + A (boss weapons) B (drunk stadium walk) C (Raven vote-to-skip + trim) D (roadside hammocks)
Item 5 (light teamwork kit) APPROVED later (use only where it fits each chapter's path type). Not approved: 7 8 10 25 30. HOLD: 23 (no chapter reorder until Jim answers story questions).

## Story correction (Jim, Dec 5)
- [x] Opening = Farmington Canal Heritage Trail (renamed everywhere: signs, hub, 1-1, keepsakes, blurb, minis text).
- [x] Order: intro (lot) > HUB-1 trailhead > 1-1 The Canal Trail (quick walk) > trail_walk (decide on pool) > car_kiss (FIRST KISS at a red light, green, honk) > shooters > billiards > afterpool (waters) > lot_luna (short drive back, cruiser gone, Luna on the hood) > stars (blanket in the field by the trail: closing beat of the night) > stars mini > frontstep.
- [x] (superseded) Luna is NOT on the first night at all; see Luna arc below.
- [x] Night ending (Jim t99u/t102u): stars mini > his_bag (James's 5-min run to HIS sister's for bag/boots) > frontstep (Sarah smoking on the steps of her sister's end-unit condo (row of 7 connected white condos, chimney each, stoop on the far-right unit; night + day art, `condos` prop) complex; he walks up; "small world"; first smoke together) > 1-2 > 1-3 > pigeon > sleepover (lights out, camera looks away) > ch1end (6:40 AM, off to landscaping; date ask) > brewhaha. New cutscene prop 'whitecomplex' (night + day).
- [x] Jim (Dec 5, t110u): 1-2 (now Old Lock 12, sunset), 1-3 (now Fireflies on the Towpath, dusk) and the Pigeon King (trail bench, dusk, 7 HP) ARE the canal trail walk, right after 1-1 and before trail_walk (pool decision). Late lap removed; stoop ends "Come inside", sleepover 1:10 AM. Lengths trimmed (12/13) so the walk stays quick. New bg presets canal/sunset/twilight; 1-2 PV stop + haze removed; 1-2/1-3 keepsakes, a02/a03, s02 rethemed; nana_trail lines. luna-beats checks the full ch1 order.
- [x] Brooke Team: every Brookstone renamed (story, boss, keepsakes, docs).
- [x] Luna 1/2/3 core: grounded physics (gravity, own floor, ledge hops, small-gap leaps, waits at big gaps, poof catch-up only when lost), no collar/bell, smaller loaf sprite, loaf/lick/curl idle, natural + tap slow-blink (synced for guest). tests/luna-cat.mjs.

- [x] Luna arc (Jim t105u-t109u): James's cat, his best friend who got him through a lot. Home only, never a travel companion. Off the whole first night (`lot_luna` -> `lot_back`, no stars/his_bag/frontstep/sleepover lines). `luna_meet` (after 2-2, James's place): aloof with Sarah. Deli years = her main presence: HUB-5 + BD-1 live cat (`lunaCat`, `lunaFollow: 'sarah'`), `deli_home` radiator loaf -> walks past James into Sarah's lap, slow blink ("Traitor."). `luna_goodbye` moved after BD-2 inside the Deli apartment, 11 lines, one indirect vet line (illness never named), both with her; whisker sewn into the cap (m417 Luna's Whisker; k17 Luna's Little Whisker). Angel from Ch6 (index 5). Tests: luna.mjs (19 pass, no Luna on 1-1/1-2/NO-1/NF-1), luna-cat.mjs, luna-beats.mjs. Shots: docs/qa/luna-arc/.
- NOTE: tools/gen-docs.mjs regenerates BEAT_LIST/QA_REPORT/ARTIFACT_CATALOG and would drop the hand-written ch1 table + Luna notes; re-apply if it is ever rerun.

- [x] RESOLVED (Jim, Dec 5, t112u): keep the sweet old lady on the canal trail (1-2 Old Lock 12) and everywhere else, renamed from 'Nana Bea' to **Miss Dottie**. The display name lives in one place, `public/js/names.js` (`OLD_LADY`); internal id stays `nana` (cfg `npc: 'nana', npcKey: 'nana_trail'`, NPC_LINES keys, sprites, voice pitch). No player-visible 'Nana' text remains. Talking to her now really gives the purse gem, once per save (`progress.stats.dottieGem`, `npcGift` in game.js, mirrored to the guest).

## Status
- [x] 41 loss bark (barks.js; downed James bubble synced via capbark event; mini results, pingpong, billiards)
- [x] 1 2 3 Luna (walks, no collar, smaller loaf, behaviors)
- [x] C Raven vote-to-skip + trim (SKIP n/2 under MIC, both phones vote, solo 1 tap; James: "Hey man, that's awesome. Great song! We gotta get goin'."; song trimmed to 2 verses ~90 s; tests busker.mjs + busker-skip.mjs). SUPERSEDED by Jim t150u: the tap vote is replaced by the shared HOLD TO SKIP (see below); busker-skip.mjs retired, tests/hold-skip.mjs covers the Raven's graceful wrap
- [x] 13 short Luna goodbye (Deli apartment, 11 lines)
- [x] 14 17 B stadium sequence, Chrome, drunk walk (saints_in walk-in with tap high fives; saints ear beat; jumbotron prop + KISS CAM; flag shown on the jumbotron and landing on James's cap; hurricanes; violin_spot opens very tipsy and hand in hand: cutscene `drunk` sway + 'hic!', `hands` linked-hands bridge, `hi5`, `cam`, `cheer` panel fields, `fans`/`jumbotron` props; Chrome mini already bald/chrome/headbang/crowd grows with hype. Tests: nola-beats, scene-shots)
- [x] 15 Kiss Cam mini (replaces Salty Popcorn; tests/kisscam.mjs online + solo, ALL PASS). Tuned: at most 2 close-ups per player per round (<=4 total), 1.6 s grace after one, only -0.5 each.
- [x] 16 hand-in-hand crowd escape (NO-2): public/js/crowd.js. Fans walk the ground floor (72% against you) from the synced level clock; hand in hand (<26px) = full speed, 15% jostle, linked hands drawn; near = 0.9x; apart = 0.72x + full carry; HUD chip HAND IN HAND / STAY CLOSE / DON'T LOSE EACH OTHER (only on the crowd floor, so split puzzles up top are unaffected). tests/crowd.mjs ALL PASS
- [x] 18 NOLA pacing: riverwalk + tintype folded into the Raven scene (`circus`: river stone > one-panel tintype > Corvin), The Old Camera is now a postcard extra in GAMES after ch3 (`POSTCARD_EXTRAS` in ui.js, `xmini` scene in main.js, synced online). SKIP on any cutscene still awards its panel artifacts. Ch3 is 27 beats. Tests: tests/nola-pacing.mjs, online-story (photo via postcard), nola-beats, smoke, ui-overlap (audit fix: map-guest no longer inherits lobby-direct's fake Direct link). Also restored the Ch3 total / Ch4 header in BEAT_LIST that 71a420a had dropped.
- [x] A boss weapons: `public/js/weapons.js` (BossGuns), boss fights only. Tap or hold anywhere that isn't a control and your hero fires at your finger. HEARTS (fast single), BUBBLES (3-spread, floaty), SEEDS (ballistic lob that lands on your finger, hits hard). Tap the chip (top right, next to pause) to swap; choice is remembered per hero (James defaults to hearts, Sarah to bubbles). Damage only on 'any' weak spots: hits fill a charge and each full charge is one boss hit (~3 hearts / ~5 bubbles / ~2 seeds), so stomp-only/punch-only spots (Weight crystal, Collapse hands, David's shelf) keep their rules and shots deflect with a 'STOMP/PUNCH that spot' hint. Each phone simulates its own shots and reports hits like stomps; partner shots are mirrored. Solo: the AI partner fires the odd friendly shot at an open spot. One-time tip after the title/dialogue. Tests: tests/boss-guns.mjs (ALL PASS incl. online guest damage), ui-overlap `boss-guns` screen (0), perf pigeon 60fps, david + mechanics + smoke.
- [x] 26a David = Sarah's fight: bosses.js David rewritten (P1 Sarah-only poster returns + James clipboard/swat/coffee, P2 boost + trophy kicks, P3 resignation keyboard I-Q-U-I-T + SEND, James swats interns/planes; solo = you play Sarah, AI James swats). Who-did-it travels with each hit (`part|s`), so online only Sarah's phone counts. Boss intro/outro + `quit` cut updated: she sets her badge down, "Here's some teamwork: I quit.", James starts a slow clap and the office joins. Tests: tests/david.mjs rewritten (ALL PASS incl. real boost-kick physics and online), perf 60fps.
- [x] 11 Paranoia = flashlight tag: one holds the flashlight (drag/hold a finger to aim; synced beam), the other can only hit eyes caught in the beam (punch/stomp/guns; the holder can't hit or shoot). The light changes hands each phase (Sarah first, then James, then Sarah). Room darkens around the beam. Solo: partner holds + tracks the nearest open eye. Lamp plates removed from the arena. tests/paranoia.mjs ALL PASS (solo + online).
- [x] A v2 REAL GUNS (Jim t113u, replaces the cute hearts/bubbles/seeds): AK-47 (full auto ~10 rds/s, 30-rd mag, climbing recoil + bloom, tracers, ejected brass that bounces + tinks, muzzle flash, light shake, echo tail when the trigger lets go), PISTOL (semi-auto, accurate < 4 px at 200 px, 12 rds), PAINTBALL (visible orange/green balls with drop, splats on walls/floor ~9 s and stuck to the boss ~3.5 s, 20-ball hopper). Pixel-art guns in the heroes' hands, tilted to the aim (cached outlined sprites). Chip shows gun + ammo; single tap swaps (after a 0.3 s double-tap window), DOUBLE-TAP reloads (pistol 0.85 s < paint 1.15 s < AK 1.55 s, bar on the chip), empty = dry click + auto-reload with a one-time 'DOUBLE-TAP THE GUN TO RELOAD' hint (progress.stats.reloadTip). Keys: F fire, G swap, R reload. Defaults James AK / Sarah pistol, remembered per hero. Weak-spot rules, who-did-it, sync (shots + reloads mirrored) and solo partner bursts kept. David stays gun-free (no BossGuns in his fight). Real recorded CC0 SFX (Free Firearm Sound Library AK-47/1911, fabianofa paintball, Nox_Sound casings, SpringySpringo + zer0_sol reloads, nettimato hopper rattle, Kenney dry click) at 0.16-0.5 gain under the music; sfx.json + AUDIO_CREDITS + in-game credits. Tests: tests/boss-guns.mjs (22 checks ALL PASS incl. online), ui-overlap boss-guns + boss-guns-reload (0).
- [x] BOSS CURVE (Jim t113u): every boss harder + more badass in campaign order; documented in the table below; title-slam intro (shake + sting) for all
- [x] Ch6-10 REWORK (Jim t117u-t121u; outline in BEAT_LIST "Chapters 6-10 REWORK"): FWB spark + deep partnership, independent lives, world crashing down, bosses = the chaos, ends in the tiny cottage. Wink gag max twice (Ch7 Rock Bottom, Ch9 van), implied only. Implement chapter by chapter with the boss work below; rewrite each chapter's BEAT_LIST table as it lands.
  - DONE: Ch6 robbery (own days: his quarry crew, her new job; city cracking; "you being brave is a whole thing for me") + ch3end Heroes (adrenaline, "We should fight crime more often.", door click, fade). Ch7 thefall (Deli sold to Brooke Team, last quarry blast cracks the neighborhood, quake + slow-mo, "Hold on to me. Then RUN." straight into the 7-1 escape), rockbottom (WINK #1, deadpan, fade; Maya walks in after), ch4end GETTING UP (room over Lupe's kitchen, Sarah runs the kitchen, James on a bridge crew, power out, candlelight comfort plate). Ch8 goodbye (a season apart by choice: he rebuilds after storms out west, her coast reading program; "Go. Come back with stories."), phonecall (own wins, "Your hoodie. ...Only your hoodie.", static fade), reunion ("Missed me, or missed-" "Both. Get in here." camera looks away; Luna's whisker, no bell). Ch9 road montage (separate trails, van by dark; roadblocks + wildfire smoke; WINK #2: van rocks, DON'T KNOCK, fade, confused deer). Ch10 campfire continuity. Wink gag appears exactly twice (rg 'condom|DON.T KNOCK').
- [x] SONGS (Jim t125u-t128u): local files behind the password gate (YouTube plan dropped). See Soundtrack below.
- [x] 7-1 OVER MY HEAD escape (Jim t130u/t131u): 4-1 reworked into an auto-scrolling escape (debris wave from the left, falling buildings, cracks, boost/toss moments, hand-in-hand speed, rubber-band catch-up, rolling checkpoints, shared scroll clock online). Song position = scroll clock. Counts as a distinct path type. public/js/escape.js + cinema.js; tests/escape.mjs (solo rules, vault, finale, fallback, online scroll sync, 58 fps) ALL PASS. Playtest bot: wave lead median ~290 px, 7 catches per bot run, arrives 3:26-3:30.
- [x] CINEMATIC BEATS (Jim t133u): camera push, letterbox, slow-mo, music swell on: first kiss, stadium, Luna's goodbye, David's quit, summit hammock, ch7 escape, final boss, cottage
- [x] 28 Big Sal crane (THE CRANE: shadow-telegraphed crate drops; lure his car into a crate = long dizzy; THE CREW: rain + two one-hit thugs)
- [x] 32 Storm lightning rods (THE RODS: marks near a rod snap onto it; both charged = arc drags the storm down; THE EYE: paired strikes)
- [x] 36 Collapse vines (4 phases: HANDS, CORE, DUST (falling ruin + haze), ROOTS: cut both edge anchors within 3 s to open its heart)
- [x] D roadside hammocks: RD-1/RD-3/RD-2 each get one stretch with two PERFECTLY spaced trees (Joshua trees / redwoods / wind-bent cypress) and the orange hammock; spot auto-picked mid-level on flat open ground clear of pickups, plates, enemies, spawn and exit. Both stand under it for half a second -> hop in, sit, sway, full hearts, no damage, one line (per level), hop back out after ~4.6 s; once per level. Host decides, online via {e:'hammock'}; tests/roadside.mjs (solo x3 + online guest)
- [x] 19 hammock summit sunset (+ brief skippable 'unpack the hammock' beat; 60-90 s total unless they linger): unpack (auto 5 s) -> one tap each to tie (no timing) -> both hold to settle -> 52 s sunset gold->rose->violet->stars over six ridges, camera pulls back 1.22->1.0 (offscreen buffer, nearest-neighbour, no seams), optional in-turn swings, music swell; linger as long as they like, tap (or 40 s) to head down. Tested solo (minis.mjs) + online (online-minis.mjs: per-phone knots, guest swing taps, guest finish)
- [x] 5 light teamwork kit (lever pairs, hold-while-cross, toss items across, call/response switches) where it fits: lever pairs = doubleplate, hold-while-cross = plategate (existing); NEW: parcels you can't jump with, so you throw them across a gap to your partner (`parcelgap`), CALL/ANSWER switches with a 2.6 s ring (`callresp`; solo partner answers for you), piggyback carry over fragile boards (`fragile`). paths.js + chunks_paths.js
- [x] 4 20 22 27 29 31 34 35 path types (auto-scroll escape 7-1 done as one of them): 20 VT-2 frozen pond (no grip) + rope belay (toss one up, they hold the anchor, the rope drops); 22 NF-1 mist vents (rumble, then a blast up and back) + a current that carries you along the rail; 27 3-2 sweeping spotlights (cover behind chimneys/crates) + timed shutters + a rubber-banded pursuit line that holds the camera and nudges stragglers; 29 4-2 the boards can't hold you both (piggyback across; solo boards hold); 31 5-1 two lanes split by glass: throw the parcel down through the windows to unlock the lower lane, lower lane's button opens the upper door; 34 RD-1 the orange van shuttles between viewpoints (roof rack platform, pauses at each end); 35 6-2 seed packets -> plant at soil -> a flowering vine bridge grows, plus a basin whose water rises and falls with lily pads riding it. 4: every chapter gets at least one new family and no signature chunk is used by more than 3 levels (path chunks are tag 'path', only placed via sig). Tests: tests/paths.mjs (15 checks), tests/paths-online.mjs, tests/reach.mjs knows fragile boards + vines
- [x] 6 9 12 21 24 26 33 minis: 6 every mini ends on a 'together' beat (both tap = high five; 5 s timeout, never a fail; skipped for hammock/stars/vtstars/kisscam/hold which already end together); 12 Last Chip hold+release fake pull (partner flinches 0.8 s) + 'Shared bite.' on a dead-even buzzer; 9 Open Mic rebuilt: setup on one phone arms the other's punchline, land it on the ba-dum-TSS, hecklers for whoever is free; 21 Vermont: three bridge stars join the Moose and the Pinecone into one sky (middle one both phones), snowy pines; 24 zip line: tap together to hold hands (faster, steadier), slow-mo + letterbox finish over a real drop; 26 dogs rebuilt: two leashes per phone (adds Pickles from 4B), three-lane dodge, hopping over your partner tangles both until you tap together; 33 Road Trip rebuilt: navigator's paper map + CALL IT, driver reads green signs, five photo stops (both tap the camera), dusk desert to dawn Pacific. Tests: tug-together, vtstars, zipline, dogs, minis.mjs, online-minis2 (ALL PASS).
- [x] 37 38 39 40 callbacks, Sarah, romance, mythic line: 37 cap tip at the bottom of her sister's steps (first morning) paid off at the cottage before 'Friends? Always.'; orange curtains drawn on the cottage windows; mason jar of hair ties on the sill (art + lines); Luna curled in the window seat. 38 'Eyes on the couch, mister.' stair-carry beat in deli_home; Sarah's butt bump in levels (act next to him = a shove, synced via 'bump' event; tests/buttbump.mjs); hip-check on the Raven's steps; skirt flares a pixel (rounder silhouette). 39 existing picks kept (camera looks away, DO NOT DISTURB + angel Luna, steam heart). 40 the one cryptic James line at the cottage ('little pieces of light' / 'Then we've been busy'), never mentioned again.

## Boss difficulty curve (campaign order; tier = intensity step; TARGET values, ticked off as each boss is retuned)
| Tier | Boss (ch) | HP | Attack pace | Phases | Variety / arena | Intro |
|---|---|---|---|---|---|---|
| 1 | Pigeon King (1) | 7 | slow dives, long landings | 2 | swoops + feather drops; trail bench | title slam (light) |
| 2 | Paranoia (2) | 8 | eyes reopen faster each phase | 3 | flashlight swap per phase, darker room | title slam |
| 3 | David (5) | 7 | posters faster in P2/P3 | 3 | posters, interns, paper planes, keyboard | title slam |
| 4 | Big Sal (6) | 9 | crates + car charges | 3 | crane drop, thugs in P3, dock at night with rain | title slam + sting |
| 5 | The Weight (7) | 10 | slams + debt-stones | 3 | cracking floor, falling stones | title slam + sting |
| 6 | The Storm (8) | 11 | bolts every ~1.6 s, faster per phase | 3 | lightning rods, rain lanes, wind push | title slam + sting |
| 7 | The Collapse (10) | 12 | crumbling platforms + debris | 4 | vine anchors, rising dust, final core | title slam + sting |
All tiers DONE (tests/boss-curve.mjs): HP 7/8/7/9/10/11/12 from campaign BOSSES.hp; title slam (scale 4->3->2, tier 4+ adds flash + roar + swell, letterboxed); per-phase banner (named phases) + swell; slow-mo kill beat (final boss: push 0.12, slow 0.3 for 2 s).
Cinematic beats DONE: car_kiss (first kiss), saints (kiss cam), luna_goodbye, quit, vt_sunset, 7-1 escape (in-level), Collapse kill, cottage needle drop + Friends?/Always. Cutscene lines take cine:{push,fx,fy,slow,slowSec,swell,hold} / 'off', fade:0..1, door:true.
Fairness on phones: every telegraph >= 0.6 s, hurtboxes never bigger than the sprite, no off-screen hits, revive always possible; 60 fps checked per boss (perf-scenes).

## Pacing rules (first-class)
- Each chapter alternates tension and rest: path → mini → story beat → quiet moment.
- Cutscenes tight, dialogue lines short; every scene skippable/advanceable by both phones.
- One new mechanic at a time; no two similar minis back to back; rising stakes into each boss, breather after.

## Estimated minutes per chapter (update as items land)
| Ch | Est. min | Flag |
|---|---|---|
| 1 First Night | 26 | ok: story-heavy opener, three short minis between levels |
| 2 Cloud Nine | 21 | ok |
| 3 The Big Easy | 36 | ok: the street-mini chapter (7 minis), only 2 levels so it never feels like a grind |
| 4 Cold Cabin | 22 | ok |
| 5 Brooklyn Deli | 46 | longest, by design: two places (Niagara, then the deli). Every step saves, so it splits cleanly at the Niagara postcard |
| 6 Night Watch | 21 | ok |
| 7 The Fall | 22 | ok |
| 8 Separate Ways | 22 | ok: shortest story by design (they're apart) |
| 9 Life on the Road | 18 | ok: a breather before the finale |
| 10 Overgrown | 32 | ok: finale + ending |
| Total | about 4.4 h | estimated with tests/pacing-estimate.mjs (reading model for cuts, bot run times for minis, 13 s per level chunk, bosses 2.5-5 min) |

## Soundtrack (Jim's own songs; files live in public/audio/songs/, gitignored, served only behind the password gate)
| Song | File | Where it plays |
|---|---|---|
| "Purple Pills" (instrumental) - D12 (5:07) | purple-pills.mp3 | Ch2 Cloud Nine level music for 2-1 Rooftop Haze and 2-2 Cloud Nine; loops 0:01.75-5:03.3 between its silences and picks up where it left off between the two levels (Paranoia keeps its boss music). Sarah knows every word: rooftop line "You know ALL the words?" / "Every single one." and an idle head-bob with music notes in those levels. No lyrics shown. Falls back to the ch2 theme if the file is missing |
| "Over My Head (Cable Car)" - The Fray (3:56) | over-my-head.mp3 | Ch7 opening level 7-1, the auto-scroll escape; song clock = scroll clock, lands on the safe ledge in the last chorus |
| "Hypotheticals" (instrumental) - Lake Street Dive | hypotheticals.mp3 | Ch9 road montage, van radio karaoke (tap to sing; fades ~75 s after you move on) |
| "Give Me the Simple Life" - June Christy (2:16) | simple-life.mp3 | Ch10 cottage dinner, needle drop; plays through dinner into the credits (soft loop if a slow table outlasts it) |

## Fun audit (Jim t139u: no bugs, full scope, genuinely fun)
Method: layout pass on every level/hub (tests/fun-audit.mjs: dead stretches > 640 px without a gem/enemy/puzzle, checkpoint gaps, empty signs, pickup density, goal line), every mini's how-to + result read against a bot/AI playthrough (tests/minis.mjs, online-minis*), boss curve + intros (tests/boss-curve.mjs), and the full story read-through.
- Levels: all 41 levels/hubs clean: longest quiet stretch 392 px (VT-1), checkpoints every <= 2.3k px (7-1 escape is auto-scroll by design), >= 3 gems per screen, every level has a goal line.
- FIXED: 41 signposts showed no text when walked up to (confusing). Every sign now says something (level name + "Reach the flag together", hubs: "Keepsakes first...").
- FIXED: Dogs felt stingy: a clean run with 26 dodges and 10 treats scored "Happiness 30%". Dodges now give +1, hits cost 6 instead of 7, so good play reads as good.
- FIXED: the new high-five beat sat on top of scene text (the violin's CHROME sign, the hype labels). It now has its own card. A forced or wall-clock end skips it, so it can never stall a frozen phone.
- FIXED: several art reads (grey-city cliffs, blue windows in burning skylines, the coast); see the art sweep.
- Checked and kept: Couch (clear per-phone HOLD and PIVOT prompts), Busker (trimmed length; skip is now HOLD TO SKIP), Hammock (now 150 s cap, ends on a tap), Streetcar (shorter ride, ends at the hotel), bosses (HP 7/8/7/9/10/11/12, named phases, final slow-mo; David has 3 phases instead of guns, so he still reads as a step up).

## Chapter identity (Jim t145u: every chapter its own place, mechanic and sound)
Audit of ch1-10 for sameness (palette/backdrop, signature mechanic, music bed, ambience). Every level and hub bed is now unique to its chapter (tools check: no level/hub/boss track shared across chapters; two cutscene callbacks are on purpose: late-night-radio when ch7 opens back at the deli, whiskey-mississippi when NOLA comes up again in ch5).
| Ch | Look (backdrops + grade) | Signature mechanic / twist | Music bed(s) | Ambience |
|---|---|---|---|---|
| 1 First Night | canal, sunset, twilight; warm peach grade | first co-op kit: boost wall, plate gates, toss tower, heavy crate | almost-new; boss: le-grand-chase | birds |
| 2 Cloud Nine | rooftop, cloud9 haze, munchies; violet grade | low gravity + call-and-response plates; Sarah raps along | Purple Pills (D12) on 2-1/2-2, easy-lemon; boss: darkest-child | city, crickets, wind |
| 3 The Big Easy | Jackson Square, Superdome; amber grade | parcel carry across gaps; crowd flow in the stadium; 7 street minis | darxieland, night-on-the-docks | city, crowd |
| 4 Cold Cabin | autumn woods, snow, summit; rust grade | ice ponds + belay rope | folk-round, thatched-villagers | birds, snow wind, fire |
| 5 Brooklyn Deli | Niagara falls/tunnel, deli block, stairwell; cream grade | mist walk + current rails (falls), timed doors + lanes (deli); Luna the cat | late-night-radio, poppers-prosecco (suite deck), majestic-hills; boss: local-forecast | falls, city |
| 6 Night Watch | rain-soaked alley, rooftops, docks; cold blue grade | NEW: noir rain streaks + red/blue siren wash; spotlight roofs; angel Luna revives | covert-affair, NEW spy-glass rooftop chase; boss: rynos-theme | NEW rain |
| 7 The Fall | collapse escape, cave, climb; sepia grade | auto-scroll escape to "Over My Head"; fragile floors in the dark | with-the-sea, NEW stages-of-grief (Rock Bottom), NEW string-impromptu (The Climb); boss: the-descent | NEW collapse wind, water |
| 8 Separate Ways | station, storm, dawn road; steel-blue grade | split paths, wind, long-distance Luna | virtutes-instrumenti (now ch8 only); boss: NEW hitman (was the-descent, shared with ch7) | storm, birds |
| 9 Life on the Road | desert, NEW redwoods, coast; gold grade | van hops + hammock stops; karaoke montage | long-stroll (RD-3 was sharing ch10's bed) | NEW desert wind, NEW coast surf |
| 10 Overgrown | ruins, flood, wild pass, valley; green grade | vine gaps + flood pads; finale collapse | enchanted-valley, our-story-begins; boss: clash-defiant | NEW dripping ruins, crickets |
- [x] sameness fixed: ch6/7/8 levels were still on old beds (ch6 played the deli's radio, ch7 played Vermont's folk round, ch8's bed doubled as the deli hub); the 4 unused beds now give ch6/7/5 their own voice; Storm boss no longer reuses the Weight's track; NOLA, Deli and Night Watch hubs use their own chapter beds
- [x] ch6 noir identity: rain streaks, siren wash at the screen edges, rain ambience (docs/qa/identity-ch6-rain-siren.png)
- [x] ch9 Redwood Giants no longer shares ch10's 'wild' backdrop: new redwoods layer (trunks off the top of the screen, bark, ferns) (docs/qa/identity-ch9-redwoods.png)
- [x] ambience map covers every backdrop (desert, coast, ruins/flood, snow, collapse used to be silent or wrong)

## Minis and bosses re-review (Jim t145u): one-line hook each, and what changed
| Ch | Mini / boss | Hook | Changed |
|---|---|---|---|
| 1 | Billiards | real pool at Shooters, two phones take turns | kept |
| 1 | Stargazing | draw your own constellation, catch the shooting star together | now also awards the orphaned keepsake "The Star They Both Picked" (m005) |
| 1 | Brewhaha open mic | one phone's setup arms the other's punchline; land it on the rimshot | kept |
| 1 | BOSS Pigeon King (7 HP) | lord of the trail benches: HIS MAJESTY, then THE KING IS ANGRY | kept (tier 1) |
| 2 | Ping pong | rally on one table across two phones | kept |
| 2 | The Last Chip | tap tug-of-war with a once-a-round fake pull | kept |
| 2 | BOSS Paranoia (8 HP) | it comes at 3 AM: 3 AM / 3:30 AM / 4 AM, worse each phase | kept (tier 2) |
| 3 | French Market ring | both phones must pick the same charm | kept |
| 3 | Second line | answer Earl's trombone phrase note by note, split by face | kept |
| 3 | Kiss cam | lean out of the jumbotron, then both tap to kiss | kept |
| 3 | Chrome | one phone shreds riffs, the other works the crowd | together card moved off the CHROME sign |
| 3 | The Raven's Song | hold to sing your line, last line of each verse together | skip vote + trim (earlier) |
| 3 | Streetcar | calm ride, no fail state; bell, wave, hop off | kept |
| 3 | Silver Whistle B.E.C. | build the sandwich in order with hold/release timing | kept |
| 4 | Keep the fire going | chopper + tender, swap halfway, the night gets colder | kept |
| 4 | Too cold to sleep | join two constellations with a both-at-once bridge star | kept |
| 4 | The orange hammock | tie your end, both hold, swing in turns, watch the sunset | results card now also ends on the wall clock (a stalled phone can't strand it) |
| 5 | Two passports | stamp timing, both must get stamped | kept |
| 5 | The deck at night | no score: splash, lean back, look up | kept |
| 5 | Zip line | balance by holding sides, tap together when steady | kept |
| 5 | Moving day | hold to lift your end, keep it level, pivot at landings | kept |
| 5 | BOSS David (7 HP, 3 phases) | gun-free office boss: TEAMWORK! (Sarah sends his posters back), EXCELLENCE! (smash his trophies), PER MY LAST EMAIL (type it, hit send) | kept (tier 3 by mechanics, not HP) |
| 5 | Down the preserve | each phone paddles its own side; together goes straight | kept |
| 5 | Bridge jump | jump at the top of the bounce, tuck for the cannonball | kept |
| 5 | Gone fishing | cast, hook on the dip, ease off when the line goes red | kept |
| 5 | Spartaints | two-half kitchen with a pass counter | kept |
| 5 | Dog sitting | two dogs each, switch lanes to dodge | rebalanced: dodges +1, hits -6 |
| 6 | Please wait | a fourth-wall fake loading bar both phones have to nudge along; the robbery follows | kept |
| 6 | Thief on the roofs | one roof each; caught only when you both reach him | kept |
| 6 | BOSS Big Sal (9 HP, guns) | owns half the docks: THE CAR / THE CRANE / THE CREW | kept (tier 4) |
| 7 | Hold on | keep your thumb in your drifting circle; only both holding climbs | kept |
| 7 | Kitchen rush | ingredients in order, split across two phones | kept |
| 7 | BOSS The Weight (10 HP, guns) | everything that holds you down: THE WEIGHT / THE CRACKS / THE DEBT, in the dark | kept (tier 5) |
| 8 | Long distance duet | notes slide into your ring; pink notes need both | kept |
| 8 | BOSS The Storm (11 HP, guns) | the distance between us: THE DISTANCE / THE RODS / THE EYE | own boss track now (hitman) (tier 6) |
| 9 | Road trip | navigator reads the map, driver only sees the road | kept |
| 10 | Night drive | driver steers in fog, navigator calls forks, swap seats | kept |
| 10 | BOSS The Collapse (12 HP, guns) | last guardian of the old world: THE HANDS / THE CORE / THE DUST / THE ROOTS, final slow-mo | kept (tier 7) |
| 10 | Tomatoes & mashed potatoes | picker + masher, swap halfway, to June Christy | kept |
Escalation: boss HP 7/8/7/9/10/11/12 with tier intensity 1-7; David is the deliberate puzzle boss (3 phases instead of more HP). No two similar minis back to back (checked against the step order above).

## Audio engineering (Jim t145u/t146u: on point; never two songs at once)
- [x] mix bus: music -> filter -> dialogue duck -> key-SFX duck -> shelf -> compressor -> limiter -> master; separate SFX, voice-blip (inside SFX) and ambience groups, each with its own volume
- [x] loudness: every bed and song measured with an EBU R128 pass (tools/loudness.py), per-track trims to -16 LUFS / -1 dBTP (Jim's songs: Purple Pills x0.45, Over My Head x0.385, Hypotheticals x0.56, Simple Life x2.4)
- [x] ducking under dialogue (voice blips) and under key SFX (artifact, secret, boss hit, boss down, clear, pv)
- [x] smooth crossfades: beds 1.2-1.8 s, real songs fade in 0.8 s / out 1.2-2.5 s, pause dims music instead of cutting it
- [x] no clipping or pops: limiter on the master; every source starts on a ramp (4 ms SFX attack, 30 ms one-shots, song/bed gain ramps), never a hard step
- [x] iOS Safari: audio unlocks on the first tap; resumes on any later tap/key if iOS suspended it; suspends on visibilitychange and resumes on return
- [x] variation on repeated SFX: +/-3.5% pitch (voices +/-2%, music notes exact), small random stereo pan, 35 ms de-dupe, rapid repeats play softer
- [x] quick volume/mute: MUSIC / SOUND / AMBIENCE / VOICES sliders and ALL SOUND mute in Settings (title + pause), M key toggles mute, all saved per phone
- [x] single-owner music channel: every music start takes a ticket; a newer request cancels an older one still loading; a real song and its fallback theme share the channel; no bed can start under a live song; the menu theme fades when the game starts; co-op phones pick the track from the same step on both sides
- [x] automated WebKit walk (tests/music-exclusive.mjs; FULL run Dec 6: 157 steps, ALL PASS): menu -> every chapter step (levels, hubs, minis, bosses, cutscenes) -> credits -> title, plus 10 rapid switch rounds and pause/resume; asserts at most one music source at every step (ch2 run ALL PASS; full run pending)
- [x] fixed: Purple Pills kept playing under a ch2 bed (the fallback-cue exemption let a bed start under a live song)

## Chrome's song is the menu song (Jim t149u: "only two times that song plays")
- [x] violin-nostalgic-rap plays ONLY on the title/main menu and in Chrome at the Dome (violin_spot cutscene + violin mini); audio.js maps and every `music:` key audited; unknown cues no longer fall back to the title theme
- [x] violin.js re-charted to it: 140 BPM, beat 0 at 0.221 s, first drop beat 64 (27.6 s), breakdown 99-130, build 131-162, big drop beat 163 (70.1 s) = the finale; preload updated
- [x] hyper-violin-beats removed (file meta, credits, AUDIO_CREDITS); James now notices: "Hold on. I KNOW this song. Why do I know this song?"
- [x] tests/music-exclusive.mjs asserts the song stops everywhere else (e.g. credits) and that the single channel hands off cleanly

## Mini lengths and HOLD TO SKIP (Jim t150u)
Rule: no mini drags; any mini that can run past 30 s shows a corner HOLD control (top-left inside the safe area, out of the play area) that skips only when BOTH phones hold it together for 1.5 s (solo: one hold; partner offline: one hold). Each phone shows its ring, the shared fill and a partner dot; a banner says who still needs to hold; letting go empties the ring. The host owns the decision and tells the guest (works over the server and Direct since it rides the normal `mg` channel). A skip always lands a fair result: the mini's keepsakes (def key + the ones it gives from its own finish: photo k9, fire k10, couch k11, dogs k14, stars m005), the results card, then the story moves on; the mini's music fades through the single music channel. Raven's Song, Billiards and Ping Pong use their own graceful wraps. Desktop: hold Q. The old busker tap vote is gone (one mechanic everywhere).
| Ch | Mini | Hard cap (s) | Typical (bot run, s) | Trimmed | Hold to skip |
|---|---|---|---|---|---|
| 1 | Billiards | 120 | 49 | - | yes |
| 1 | Stargazing | 40 | 11 | - | yes |
| 1 | Brewhaha open mic | 180 | 36 | - | yes |
| 2 | Ping pong | 120 | 123 | - (rally game, ends on its wall clock) | yes (graceful wrap) |
| 2 | The Last Chip | 16 | 24 incl. intro | - | no (under 30 s) |
| 3 | French Market ring | 40 | 8 | - | yes |
| 3 | Second line | 75 | 56 | cap 75 | yes |
| 3 | Kiss cam | 39 | 45 incl. card | - | yes |
| 3 | Chrome at the Dome | 120 | 127 (pre-trim) | cap 120, ends after the big drop | yes |
| 3 | The Raven's Song | 200 | 97 | 2 verses | yes (graceful wrap) |
| 3 | Streetcar | 200 | 209 (pre-trim) | faster car, shorter route (~100 s) | yes |
| 3 | Silver Whistle B.E.C. | 180 | 32 | - | yes |
| 4 | Keep the fire going | 40 | 47 incl. card | - | yes |
| 4 | Too cold to sleep | 55 | 12 | - | yes |
| 4 | Orange hammock | 150 | 245 (pre-trim) | cap 240 -> 150 | yes |
| 5 | Two passports | 45 | 9 | - | yes |
| 5 | Deck at night | 22 | 24 incl. card | - | no |
| 5 | Zip line | 35 | 23 | - | yes |
| 5 | Moving day | 48 | 55 incl. card | - | yes |
| 5 | Down the preserve | 80 | 43 | course 2100 -> 1600, cap 80 | yes |
| 5 | Bridge jump | 75 | 36 | 6 jumps, auto-jump after 5 s idle, cap 75 | yes |
| 5 | Gone fishing | 65 | 78 (pre-trim) | 55 s clock | yes |
| 5 | Spartaints | 120 | 127 | - | yes |
| 5 | Dog sitting | 180 | 52 | - | yes |
| 6 | Please wait | 40 | 26 | - | yes |
| 6 | Thief on the roofs | 48 | 39 | - | yes |
| 7 | Hold on | 180 | 27 | - | yes |
| 7 | Kitchen rush | 80 | 77 | cap 80 | yes |
| 8 | Long distance duet | 180 | 39 | - | yes |
| 9 | Road trip | 180 | 47 | - | yes |
| 10 | Night drive | 80 | 76 | cap 80 | yes |
| 10 | Tomatoes & mashed potatoes | 40 | 46 incl. card | - | yes |
Typical = the full-campaign bot run (tests/campaign-results.json, includes the how-to card and results), several taken before the trims landed. Hard cap = the longest the mini can ever run (the skip shows when this is over 30 s).
- [x] tests/hold-skip.mjs (two WebKit phones over the server): corner shows on both; one phone holding never skips; partner sees the hold; both fill the ring; letting go cancels; both 1.5 s skips on host and guest; keepsake k14 still awarded; results card clears and the next step loads on both; corner taps never reach the mini; busker old vote button gone and the hold starts James's wrap; billiards ends on the current score; solo one hold skips; a sub-30 s mini has no control; no page errors. ALL PASS x3

## Gray hair across the years (Jim t151u/t152u)
James and Sarah gray a little at a time, most at the years-later jumps. Level 0-10 per story step (campaign.js `grayAt`, `GRAY_BEATS`), hand-placed strands per level in chars.js that only land on pixels that are already hair (so they follow the cap, the ponytail swing and every pose):
- James: sideburns/temples and the hair below his flat cap or trucker cap first, then the crown when bare-headed; from the Fall (L4) a faint jaw stubble that salts over the years. Sarah: a single silver strand in the lock framing her face that grows into a soft streak, then a strand at her part, then a few in the ponytail. Ends at gentle salt-and-pepper, never white.
- Time skips (where it steps up most): ch1->2 rooftop "A year later." (creep, L0); ch2->3 "A year of Thursdays later." (L1); ch5 deli_arrive "A couple of years later: moving day." (L1->L2); ch7 thefall "Three years later." (L2->L4); ch8 goodbye "Six years later." (L4->L6); ch8 reunion, the years apart end, "You got old!" / "Is that a grey hair?!" (L6->L8); ch10 overgrown "Years on the road." (L8->L9); ch10 cottage "thirty years" (L9->L10, harvest, ending and credits).
- Levels by chapter: 1:L0 2:L0 3:L1 4:L1 5:L1 then L2 6:L2 7:L4 8:L6 then L8 9:L8 10:L9 then L10.
- [x] everywhere the heroes appear: gameplay sprites (app.setGray on every step: cut, level, boss, mini incl. Billiards/Ping Pong), Separate Ways cap swap variants, James's cap skins (jamesCapSet), cutscene actors, dialogue portraits (now centred on the face so both temples show), toast portraits, HUD faces, map chapter faces (each chapter's own level), kayak top-down heads, hot-tub swimwear sprites, credits (L10). Title and lobby show them as on the first night (L0).
- [x] photos use the moment shown: new flashback polaroid in the road montage ("You remember the parking lot?") draws them young at the first night's lot; the cottage self-timer photo ("I got really good at holding still.") draws them now. The album holds object keepsakes (no people), so nothing to age there.
- [x] co-op: both phones compute the same level from the same step (no extra sync)
- [x] cost: ~18 ms (desktop WebKit) to build a new level's 4 sprite sets, once, at a chapter change; cached after
- [x] QA: docs/qa/aging/aging-sheet.png (every chapter and in-chapter skip side by side, 6x, with portraits), chapters-side-by-side.png (in-game crops ch1-10), chNN-cut/level.png per chapter, beat-reunion / beat-flashback-photo / beat-cottage-photo / beat-cottage / beat-credits.png
- [x] tests/aging.mjs: never goes down, ch1 none, cottage/ending grayest, skips step most, creep elsewhere, every story step's sprites + faces + cutscene actors at its level, portraits gray, photos present, no page errors. ALL PASS

## Jump sound: no hiss, quieter, spam-proof (Jim t157u)
- The old jump / double-jump were breathy air whooshes (air1/air2, 0.8-0.9 s, 82% of their energy above 3 kHz), so spamming jump sounded like hiss. Land layered a loud thud (peak -2.7 dBFS).
- They are now short recorded one-shots: a pitched-down plop that is low-passed (~1.3-2 kHz, 0% energy above 3 kHz, 0.10-0.13 s, 5 ms fade-in, 60-80 ms fade-out), and a low-passed boot-step thump for landing. They stay real recordings, so the "no synth beeps" audio rule holds. Rebuild with `tools/soft-sfx.sh`.
- Levels, measured as A-weighted 50 ms short-term loudness:

  | Cue | Before | After | Change |
  |---|---|---|---|
  | jump | -26.1 | -34.5 | -8.4 dB |
  | double-jump | -21.5 | -34.5 | -13 dB (the old one was the louder cue) |
  | land | -23.0 | -32.0 | -9 dB |

- Anti-spam, in the engine (audio.js `SOFT`):
  - 120 ms retrigger limit
  - each quick repeat is about 3 dB softer (down to -12 dB), and the cue is back to full after a 0.5 s rest
  - ±4% random pitch
  - voice stealing: the previous jump fades out in 15 ms, so jumps never stack
- Co-op: your partner's jump plays 6 dB softer than your own. Before this change, online partner jumps made no sound at all. In solo, the AI partner's jump and landing, and Luna's hop, are softer too.
- Other frequent cues get a level trim plus gentler repeat attenuation (-2.5 dB per quick repeat):
  - menu tap: -6 dB
  - gem: -5 dB
  - heart: -4 dB
  - confirm/back/swap: -3 dB
  - footsteps: -4.4 dB
- Verified on WebKit:
  - `tests/jump-sfx.mjs`, ALL PASS: 40 presses in 1.2 s play 10 sounds, at gains 0.90 > 0.64 > 0.45 > 0.32 > 0.23, with at most 2 voices alive. In-game spam of 30 taps gives 6 soft jumps, no air whoosh and no page errors.
  - `tests/jump-sfx-online.mjs`, ALL PASS, on two phones: the jumping phone plays its jump at 0.9 and the partner's phone at 0.45, in both directions.
  - `tests/audio-cues.mjs` passes (recorded audio only, no oscillator path).

## Final polish pass (Jim t133u: this release is FINAL; before verification)
- [x] full dialogue read-through: voice consistency (James dry/deadpan, Sarah quick/teasing), no placeholders, TODOs or dead ends (all 84 scenes read; fixed: ending cap-hook continuity, dog-pick question names Fredrick+Levi now that Pickles exists, NOLA postcard line; no TODO/placeholder strings in public/js)
- [x] art-consistency sweep: unified palette, lighting, UI and typography across all chapters (13-level sweep grid; fixed: blocky 'cliffs' read as a grey city in quarry/climb/desert/coast, now natural crags with ledges and strata; coast far layer is sea-haze mountains; burning skylines get warm lit windows only; shots in docs/qa/art-*.png)
- [x] every transition smooth (scene fades, music handoffs, no pops): page-turn wipe on every scene change (main.js startTransition), beds crossfade 1.2-1.8 s, real songs fade in 0.8 s / out 1.2-2.5 s and loop or resume cleanly, songs load .mp3 first so no 404 stall; audio-cues + songs tests pass
- [x] every chapter's pacing timed and logged (table above: 18-46 min per chapter, about 4.4 h total)

## Final verification (must pass before merge/deploy)
- [ ] two-client co-op campaign to credits via server (tests/coop-campaign.mjs) and Direct (tests/coop-direct.mjs)
- [ ] solo campaign (tests/campaign.mjs)
- [x] every mini (tests/minis.mjs, online-minis, online-minis2 + the per-mini suites) and boss incl. weapons (boss-guns, boss-curve, storm-split) pass, Dec 6. minis.mjs stops violin at 75 s (its clock is 120 s); violin-online plays it through.
- [x] all secrets + artifacts reachable (tests/reach.mjs: all 57 ok at UP=7; keepsakes.mjs clean). Fixed: ch8 cap/tie/earrings had no hub, now on the Station Platform.
- [x] ui-overlap at 852x393 + 956x440 with safe areas (Dec 6: Settings Back fixed; 0 real violations)
- [ ] perf WebKit: 60 fps target, p95 >= 30 fps everywhere (perf-scenes/perf-coop)
- [x] pacing timing per chapter (tests/pacing-estimate.mjs, Dec 6): ch1 27 min, ch2 21, ch3 35, ch4 20, ch5 39, ch6 21, ch7 27, ch8 13, ch9 18, ch10 32; about 4.2 h. Ch8 (split paths) is the shortest and ch5 the longest; flagged for Jim, nothing cut.
- [ ] merge to main, deploy east, live two-client smoke

## Spartaints: the real Spartan menu, earned stars, two-phone test (Dec 5, ~9:15 PM ET)
- Jim t158u/t159u: every ticket is now an exact item from https://spartanrestaurant.com ("Our Menu", fetched Dec 5 2026 ~8:25 PM ET,
  saved verbatim in docs/spartaints-menu.md). 171 dishes across all 17 published sections (starters, soups, salads, wraps,
  sandwiches, grinders, specialty + pan pizza, calzones, grill, Greek, Italian, seafood, kids, sides, sauces/extras), exact names,
  prices as shown (Small price where sizes exist). Recipes use <=4 ingredients from each item's own description; the N-topping
  pan pizzas draw from the menu's own topping list. Nothing invented; beer/tap removed (the site lists no drinks or desserts).
  Bot check: curl/headless get "One moment, please..."; the text came from a web fetch. Nothing on the site was unreadable.
- Progressive: 11 arcade shifts each walk whole sections (3 waves simple -> full); Daily Special = 2 sections by date, Saturday
  Double = 3 (both phones seed the same mix); story shift: starters & sides -> pizzas & grinders -> whole-menu last call.
  12 crate slots restock live from ~80 ingredients (only crates no open ticket needs; NEW flash + sound, replayed on the guest).
- Pixel icon per ingredient family (30 shapes) in the ingredient's colours; tickets show the exact name (wrap/marquee), section tag and price.
- Shift board keeps the neon/chalkboard look: subtitle PIZZA * GRINDERS * GREEK, 14 shifts with PREV/MORE paging, the menu
  in two chalk columns that page by itself, "SERVED x/171" menu collection (saved in progress.spart.menu).
- AI/practice brain fixes: no duplicate pizzas (most-built pie claims its ticket), reuses counter toppings, clears junk.
- Stars retuned per shift with tests/tmp/sptune.mjs: 3 stars sits between a flawless bot pair and a sharp human pair
  (~0.6 s/action); 2 stars ~1 s/action. The bot pair still reaches 3 stars, but only with zero walkouts.
- Tests: tests/spartaints-menu.mjs (menu fidelity + reachability), tests/spartaints.mjs (all 15 shifts, cards, practice,
  asserts), tests/online-spartaints.mjs, tests/spartaints-two-phone.mjs (956 host + 852 guest: independent cards,
  practice, replayed tickets/waves/restocks/score, both-phones hold-to-skip, ~65 fps): ALL PASS.

## Chapter 8 "Separate Ways": their real present day, the split screen (Dec 5, ~9:10 PM ET; Jim t161u-t166u)
- Order: ch7 now ends with `goodbye` (two trains home to their parents; HUB-8 station platform follows; Sarah wears his cap from
  there). Ch8: years_later ("CHAPTER VIII" / "A COUPLE YEARS LATER") -> spartaints_in (Sarah's workplace, she still works there;
  no "TODAY" label) -> Spartaints -> spartaints_out -> split1 "Two Roads" -> phonecall (late-night texts, "mom's at bingo
  thursday", implied) -> split2 "Long Distance" -> split3 "The Way Back" -> reunion (he pulls up in the teal 1979 camper,
  cap + Luna's whisker returned) -> ch9 road_start rewritten (she gives Gus notice, he turns in his scanner, they drive off together; still "SOMEDAY...", the future).
- public/js/splitpaths.js (Duo-based, host-authoritative, each phone plays its own half; solo: practice partner on the other road):
  weaving divider, lanes that cross over/under (sweep swap), mirror moments (ghost of the other when progress lines up, gold
  divider), echoes of each other in each lane (her yellow, laugh, Spartaints boxes / his teal, packages, Orioles ticket, his
  van passing her street, the cap), James drives a plain white box van (no branding) with a package-toss beat; Sarah's beats
  are Spartaints plates and a selfie with her sister (new `sister` NPC) at the white condos; two crossing nights (porch light,
  door, fade to black, morning after) and the merge into one screen with a van of their own.
- Removed from the story flow (still in code): levels 5-1/5-2/5-3, the Long Distance Duet mini and the storm boss (co-op
  mechanics; Jim: barely any interaction). Their artifacts (a13-a15), the six 5-x keepsakes (rewritten as ch8 echoes) and
  secrets s08/s09 (hidden high echoes) now come from the split stretches; hold-to-skip still awards them.
- Music: "Dreamer" (Kevin MacLeod, CC BY 4.0) is ch8's own bed (years_later, split, phonecall), used nowhere else; gain 1.35.
- Gray: +1 step at split2 (4 -> 5), ch9 stays 7.
- Test: tests/ch8-split.mjs (order, all 3 stretches at 852x393 + 956x440, crossings, swaps, merge, artifacts, no errors): ALL PASS.
  Screenshots: docs/qa/ch8-split/.

## The Storm returns: "The Distance Between Us" (Dec 5, ~9:16 PM ET steering; Jim's widget answer)
- [x] ch8 order: split1, split2, split3, **boss storm**, split4 'One Road' (the merge + camper coda, moved out of split3 so it's earned), reunion. Boss curve unchanged: The Weight -> The Storm (HP 11) -> The Collapse; key k7 restored (it was only claimed in text while the storm was cut). The duet stays cut.
- [x] Phases THE DISTANCE / THE RODS / ONE SKY. The fight opens as a true split screen on every phone (each hero clamped to their own half, rounds die at the wall, one cloud each, per-half rods); at ONE SKY the wall falls in slow-mo, the divider collapses into one screen and the classic two-rod storm finishes it. Guns, title slam, named phases, slow-mo kill all kept.
- [x] Keepsake banner: wall-clock timed (never stuck mid-slide), fitted to the safe width, short slide, clipped to the safe area; drops under a dialogue toast or the title card instead of overlapping it.
- Tests: tests/storm-split.mjs (both sizes + two phones), tests/ch8-split.mjs, story-order, boss-curve. Shots: docs/qa/storm-split/.

## 7-1 "Over My Head": the perfect-run chase (Jim t172u, Dec 5 ~9:38 PM ET)
- [x] One generated run (chunks.js `CHASE` -> `chase_run`), no checkpoints. The collapse rolls in from the left at sprint pace (97% in the breakdown, 100% in the build, 100.4% in the final chorus): a flat-out runner keeps a ~110-140 px lead, so the wave is always on screen and any hesitation eats the lead.
- [x] Synced to the song: 116 BPM, measured beat grid; the run is bars 78-109 (breakdown -> final chorus, 2:41-3:47, 66 s). Every obstacle sits on a beat for a flat-out runner. Density follows the song: breakdown 1.25/bar, build and final chorus 2/bar with slabs crashing at your heels in the chorus.
- [x] Obstacles: 2-tile gaps (~230 ms window), 1-high hurdles (~200 ms), rolling rubble with a '!' two beats out (~390 ms), step platforms that end in a leap, crumbling floor (keep moving), slabs behind you. No 3-tile gaps, no 2-high walls, no blind jumps (camera leads the runner ~4 beats).
- [x] Perfect run only: a hit, a fall, rubble or getting caught by EITHER hero restarts the run instantly (no menu, ~1 frame): both heroes back at the start, "AGAIN" flash with who/what, attempt counter, the song snaps back to bar 78 in sync. First entry gets a two-bar count-in. Online: the guest reports 'escfail', the host broadcasts 'escrestart' with the new start on the shared clock.
- [x] Solo partner is a ghost runner (can't fail you). HOLD TO SKIP (left, under the hearts, never over what's coming): level + artifact a10, NO bonus keepsake. A real clear awards the new keepsake m446 "Over My Head, One Take". Keepsakes m139/m140 sit above hurdles on the line.
- Verified (tests/escape.mjs, ALL PASS): perfect-input pilot clears it in one take at 852x393 and 956x440; with +-60 ms random timing error on every jump it still clears 10/10 (human margin); with +-160 ms it fails 6/6 (it is hard). Two phones: either hero failing restarts both on the same clock, song in sync. Shots: docs/qa/over-my-head/.

## Hypotheticals lets ring (Jim t174u, Dec 5 ~9:59 PM ET) + Jim's new file (t175u, ~10:04 PM ET)
- [x] LET-RING flag on the single-owner channel (`REAL_SONGS.hypo.ring`). Once Hypotheticals starts, cutscene skip, hold-to-skip and step changes never cut it. Later music requests are queued (only the latest is kept) and nothing else starts, so it's always the only music. At its natural end the latest request fades in (2 s).
- [x] Exceptions: the title, menus or map (`play('title')`) stop it. A gameplay-synced one-shot (violin, Raven) or a clock-locked song (the 7-1 chase) takes the channel with a short fade. A later cutscene's dialogue ducks it to 50% (its own scene never ducks it, and gameplay doesn't). Pause/resume carries on. The old "fade at 75 s after the sing-along" is gone.
- [x] Two phones: each plays its own copy from the shared radio line and hands off at its own natural end. Measured: started 0.17 s apart, handed off 25 ms apart, to the same track.
- [x] Jim's new file replaces the old one: locally, in saltyhq/always-songs (661ede6), and on the preview (redeployed).
  - Length 245.2 s (old 246.1 s). Same 109 BPM. The new file starts the music at 0.9 s, while the old one sat silent for its first 17 s, so it lines up 16.1 s earlier.
  - The music ends at 229.5 s, followed by 15.6 s of digital silence. `endAt: 230.2` hands the channel over at the real end instead of after the silence.
  - Loudness: -9.7 LUFS integrated, +1.6 dBTP. TRACK_GAIN 0.562 -> 0.484 (-16 LUFS target).
  - The sing-along bob runs on its own ~110 BPM clock and has no lyric timestamps, so nothing else needed re-syncing. The preview branch keeps its older radio fade, moved 75 s -> 59 s so it lands on the same musical point.
- Tests: tests/hypo-ring.mjs (ALL PASS: start, skip x2, only music, latest-wins, pause, end handoff at 229.5 s, cutscene duck, title stops, no doubling, two phones). The music-exclusive walk gained a Hypotheticals ring-out section.

## Music: never two songs, hardened (Dec 5 late)
- [x] Root cause of the last music-exclusive failure: a superseded song source could outlive its stop (rapid double start of 4-1). Every song source is now tracked; a new song start or any stop fades out every stray one. Full walk: 157 steps, ALL PASS.

## Spicy dialogue + the butt smack (Jim t176u-t180u, approved with edits)
- [x] Settings: SPICY DIALOGUE (ON by default, saved). FPS readout moved to `?fps`.
- [x] Cutscenes: ch1 frontstep (basement, door-close fade), ch2 ch2end (towel), ch5 deli_home (air mattress + one censored visual: clothes trail, mosaic, squeaks, deflates). 3 and 4 cut. Every line has a tame twin, same count (online sync 1:1).
- [x] Random barks (public/js/spicy.js): 36 pairs incl. Jim's two verbatim, 5 ch8 phone texts, 2-3 per chapter rolled per playthrough, never repeat, never in cutscenes/bosses/4-1 chase/minis. Host rolls, both phones show it.
- [x] Butt smack: ambient (close, rare, 60-90 s cooldown) + tap your partner (2.5 s cooldown), both phones; soft recorded pat; hip bump when OFF; levels only.
- Tests: tests/spicy.mjs ALL PASS. Final lines: docs/spicy-lines.md. Screenshots: docs/qa/spicy/.

## Minis push
- [x] Only Up (public/js/climb.js) replaces Hold On in The Fall: charge-jump climb, one wall per phone, 36 ledges in 4 zones (Deli stairwell, moving van with sliding boxes, Luna's sunbeam with bouncy cushions, NOLA balconies with wind), checkpoints every 6, quiet miss assist, finisher boosts partner +10%, 150 s pull-up cap, hold-to-skip. tests/climb.mjs ALL PASS; docs/qa/minis/onlyup-*.png.
- [x] Down the Preserve is a 2D side-scrolling race (public/js/kayak.js): each phone paddles its own side, strokes together = surge, a surge hops logs/rocks/Gary the turtle, one-sided paddling wobbles, rapids rock you, race Austin & Alex to the walking bridge. tests/kayak.mjs ALL PASS; docs/qa/minis/kayak-*.png.
- [x] Two Passports reworked (public/js/passport.js): 7 fast rounds (~16 s, was a 45 s cap), Officer Wren at 2x in her booth, coffee pause, "...psych." fake-out, Gerald the rubber duck (do NOT stamp Gerald), IN SYNC pops, stamps land in scattered spots; each phone judges its own tap on its own clock (no latency penalty). tests/passport.mjs ALL PASS; docs/qa/minis/passport-*.png.
- [x] The French Market Ring is a build (public/js/ring.js): band, setting, charm, engraving across both phones; a part locks only when both pick the same; Evie nudges on split picks; still awards m419 + jewelCharm, and saves progress.ring. tests/ring.mjs ALL PASS; docs/qa/minis/ring-*.png.
- [x] Rooftops polish: alleys under every gap, speed lines, the thief always in view with a distance readout, labels clear of HOLD and the progress bar. Please Wait polish: a tap hurries the banter, the stuck-99% ticker (99.4%... 98%), tips, the bar cracks per kick. tests/polish-shots.mjs ALL PASS; docs/qa/minis/rooftops-*.png, loading-*.png.
- [x] Every mini scored 1-5 with proposed fixes for the weak ones: docs/qa/mini-scores.md (nothing swapped; needs Jim's OK).

## Jump sounds (Jim t181u)
- [x] A plain jump is silent everywhere (own, partner, online, ladders, Luna, the minis). Footsteps unchanged. The landing thud only fires on landing.
- [x] Jumping off your partner's head: a soft two-layer recorded cue (hat flop + soft pong), both phones. Thrown high by your partner: a different soft cue (cloth swoosh + soft chime), both phones, once each.
- [x] Bug found on the way: with James's cap knocked off, Act did the cap gag instead of tossing a rider on his head. The toss wins now.
- Tests: tests/jump-sfx.mjs + tests/jump-sfx-online.mjs ALL PASS.

## Streetcar: pinch-to-zoom + the sightseeing pass
- [x] Pinch the window to zoom (this phone only, 1x-3x, about your fingers); window taps fire on release so a pinch never waves or points; a zoom badge resets to 1x; +/- keys on desktop.
- [x] Six tiny details only spottable at >= 1.6x (cat, parrot, praline cart, second-line umbrella, pelican, J + S carved in an oak); they sparkle once you are zoomed enough; SIGHTS n/14 counter; synced to both phones; the result counts them.
- Tests: tests/streetcar-zoom.mjs (WebKit, two-finger touches through the real canvas touch handlers) ALL PASS; docs/qa/streetcar/.

## Also
- [x] Aging grid labels redone (row names, chapter/moment, age, GRAY n/10 meter): docs/qa/aging/aging-sheet.png.
- [x] storm-split THE RODS + together checks de-flaked (3 runs clean).
- [x] Stale tests fixed: minis.mjs (hold is Only Up now), paths.mjs (steps by id; retired 5-1 skipped).
