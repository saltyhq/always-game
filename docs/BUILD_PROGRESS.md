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
- [x] C Raven vote-to-skip + trim (SKIP n/2 under MIC, both phones vote, solo 1 tap; James: "Hey man, that's awesome. Great song! We gotta get goin'."; song trimmed to 2 verses ~90 s; tests busker.mjs + busker-skip.mjs)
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
- [ ] 6 9 12 21 24 26 33 minis
- [ ] 37 38 39 40 callbacks, Sarah, romance, mythic line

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
| (to be filled after the pacing pass) | | |

## Soundtrack (Jim's own songs; files live in public/audio/songs/, gitignored, served only behind the password gate)
| Song | File | Where it plays |
|---|---|---|
| "Over My Head (Cable Car)" - The Fray (3:56) | over-my-head.mp3 | Ch7 opening level 7-1, the auto-scroll escape; song clock = scroll clock, lands on the safe ledge in the last chorus |
| "Hypotheticals" (instrumental) - Lake Street Dive | hypotheticals.mp3 | Ch9 road montage, van radio karaoke (tap to sing; fades ~75 s after you move on) |
| "Give Me the Simple Life" - June Christy (2:16) | simple-life.mp3 | Ch10 cottage dinner, needle drop; plays through dinner into the credits (soft loop if a slow table outlasts it) |

## Final polish pass (Jim t133u: this release is FINAL; before verification)
- [ ] full dialogue read-through: voice consistency (James dry/deadpan, Sarah quick/teasing), no placeholders, TODOs or dead ends
- [ ] art-consistency sweep: unified palette, lighting, UI and typography across all chapters
- [ ] every transition smooth (scene fades, music handoffs, no pops)
- [ ] every chapter's pacing timed and logged

## Final verification (must pass before merge/deploy)
- [ ] two-client co-op campaign to credits via server (tests/coop-campaign.mjs) and Direct (tests/coop-direct.mjs)
- [ ] solo campaign (tests/campaign.mjs)
- [ ] every mini (tests/minis.mjs, online-minis) and boss incl. weapons
- [ ] all secrets + artifacts reachable (tests/reach.mjs, keepsakes.mjs)
- [ ] ui-overlap at 852x393 + 956x440 with safe areas
- [ ] perf WebKit: 60 fps target, p95 >= 30 fps everywhere (perf-scenes/perf-coop)
- [ ] pacing timing per chapter logged above
- [ ] merge to main, deploy east, live two-client smoke
