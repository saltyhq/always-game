# Always. - Game Design Document

**Genre:** two-player online co-op story platformer with versus/co-op mini-games. **Platform:** phone browsers in landscape (iPhone first), each player on their own phone; installable to the home screen as "Always.". **Session:** chapters of 20-40 min; full game ~5 h main path, ~6 h with extras.

## Pillars
1. **Two people, one life.** Every chapter needs both players: boosts, tosses, pressure plates, holds, duets, shared choices.
2. **Every beat is played.** No story beat is just narrated: each is a level, explore space, mini-game, boss or interactive scene (see BEAT_LIST.md).
3. **Chunky, warm pixel art.** Brown rock, grassy ledges, pastel skies, blue gems; cute chibi heroes.
4. **Kind, funny, honest.** Hard times shown humanely; satire aimed at a fictional boss, not real people.

## Structure
| | Count | Notes |
|---|---|---|
| Acts / chapters | 3 / 10 | Together (1-6), Apart (7-8), Home (9-10) |
| Steps (playable beats) | 119 | every one listed in BEAT_LIST.md with minutes |
| Main levels | 18-24 | 30 (+10 explore hubs, 10 secret rooms, 6 challenges) |
| Explore hubs | 10 | one walkable space per chapter, no enemies, NPC + 3 keepsakes + landmark |
| Bosses | 7 | Pigeon King, Paranoia, Big Sal, David, The Weight, The Storm, The Collapse |
| Mini-games | 23 | 2 versus (billiards, ping pong), 21 co-op/versus/fourth-wall (below) |
| Interactive scenes | 50 | tap to advance on either phone, shared choices remembered |
| Secret rooms / challenges | 10 / 6 | secret doors in levels; challenges unlock per chapter |
| Artifacts | 30-40 | 251 collectibles (artifacts, keys, keepsakes, 11 caps, 11 hair ties), all reachable |

## Core platforming (both phones)
Run, jump, punch/act, swap (solo practice). **Co-op verbs:** stand on head, boost wall (lift the friend up a ledge), toss (throw the friend ~8 tiles), heavy plates/crates that need two, latched buttons, timed doors, crumbling bridges, springs, movers, ladders. **Down, not out:** a hero at 0 hearts floats in a bubble; the partner touches it to revive (Luna may assist). Hearts: 3 per hero (James orange, Sarah green, with full/half/empty states). Gems are shared.

## Exploration and keepsakes (low cognitive load)
- **Levels:** one artifact + two keepsakes in side pockets off the main path (**loft**: ladder or 3-step plank route up; **overlook**: tower with ladder; **hollow**: a little room inside a hill). Each keepsake has a soft glow + an orbiting twinkle; the HUD shows 3 slots (filled when found); a small banner slides in on pickup; nothing interrupts play.
- **Explore hubs:** plaza with the chapter NPC and landmark, a sign "Explore! 3 keepsakes hide around here", and the three pocket shapes. No enemies, no timer.
- **Scenes and minis:** one keepsake each, awarded on completion.
- **Chapter select:** every step row shows a dot per collectible (gold = found, hollow = missing); the chapter header shows found/total.
- **Scrapbook album:** one page per chapter, polaroids with tape; tap one for its memory caption and where it was found.

## Mini-games (28)
| Mini | Chapter | Type | Two-phone hook |
|---|---|---|---|
| Billiards | 1 | versus | alternate shots, synced physics |
| Stargazing | 1 | co-op | each draws own constellation; both tap the shooting star within 0.7 s |
| Brewhaha Open Mic | 1 | co-op | one delivers punchlines, one zings hecklers |
| Ping Pong | 2 | versus | each drags own paddle |
| The Last Chip | 2 | versus tug | tap race for the last chip |
| Salty Popcorn | 3 | co-op catch | each phone moves its own hero under Bubba's tosses; salt clumps make you pucker |
| Second Line | 3 | co-op rhythm | Earl's phrases, notes alternate between phones |
| Rock Star Busker | 3 | co-op hype | Sarah ecstatic: hype meter |
| The Old Camera | 3 | co-op | hold still together for the tintype exposure |
| The Raven's Song | 3 | co-op swap | tosser times coins into the case, lighter-holder holds through the chorus |
| Bacon, Egg & Cheese | 3 | co-op cooking | kitchen orders, split ingredients |
| Keep the Fire Going | 4 | co-op | wood and warmth |
| The Orange Hammock | 4 | co-op | each phone ties its own end (timed knots), rope-pull together, alternate taps to swing into the sunset |
| Too Cold to Sleep | 4 | co-op | constellation variant |
| Moving Day | 5 | co-op | carry the couch up three flights together |
| Down the Preserve | 5 | co-op paddle | synced strokes on each phone steer the tandem kayak around rocks, logs, turtles; Austin & Alex alongside |
| The Bridge Jump | 5 | score | timed cannonballs off the footbridge (undies, cartoon-cute), splash score vs Austin & Alex |
| Gone Fishing | 5 | calm co-op | each phone casts, hooks and reels its own line |
| Spartaints | 5 (+ replay mode) | co-op kitchen | prep phone vs line phone, everything crosses one pass counter; see below |
| Dog Sitting | 5 | co-op swap | walker hops obstacles, caretaker answers TREAT/FETCH/BATH; unlocks dogs |
| Please Wait | 6 | fourth wall | the loading screen that needs two people |
| Thief on the Roofs | 6 | co-op chase | |
| Hold On | 7 | co-op | grip together; let go and you slip |
| Kitchen Rush | 7 | co-op | Lupe's orders, one plate at a time |
| Long Distance Duet | 8 | co-op | two cities, one song, harmony meter |
| Road Trip | 9 | co-op | driver and navigator |
| Night Drive | 10 | co-op | |
| Tomatoes & Mashed Potatoes | 10 | co-op swap | pick ripe tomatoes / mash with steady taps |
Every mini: how-to card, ready check on both phones, 3-2-1, play, result card (auto-continues after 8 s), replayable from the hub's GAMES tab.

## Spartaints (story shift + replayable kitchen mode)
Gus's corner pizza bar, a loving parody of Spartan Restaurant & Bar in Waterbury, CT; the menu uses that restaurant's real dish names and categories. Story: Ch5, after the kayak day, Sarah is between jobs and Gus is short a cook. Two scenes (`spartaints_in`, `spartaints_out`), the shift itself, three keepsakes (Spartaints Apron, Order Ticket #86, Gus's Pizza Peel).

**Loop (one tap per action, readable on a phone).** Each phone owns half the kitchen. Tap a station: your chef walks there and uses it. Tap again to keep chopping, rolling or pouring.
- **PREP (left phone):** pantry crates (labelled), two boards (CHOP onions/peppers/eggplant, ROLL dough), build pizzas on the board (up to 3 toppings), pass across the 4-slot counter.
- **LINE (right phone):** oven(s) for pizzas, two stoves (meatballs, chicken cutlets, chopped eggplant), fryer (wings, mozz sticks), beer tap (tap to start, tap again in the gold band; overpour = FOAM PARTY), plate stack and a plate shelf to build grinders, the UP window, trash, extinguisher.
- **Heat:** cooking bar (blue to DONE, gold), then flashing red "!!", then burnt, then FIRE. Grab the extinguisher.
- **Tickets:** up to 4 on the rail (5 in Endless). Each shows the dish, a named customer, the parts it needs as icons and a patience bar that turns gold, then red, then flashes.
- **Score:** dish price (real menu prices) + tip for speed + streak bonus. Walkout -$10, wrong dish -$5. 1-3 stars per shift. Serves and walkouts get customer quips.

**Menu (real dish names).** Mozzarella Pan Pizza, Hawaiian, Bada-Bing (sausage + pepperoni), My Big Fat Greek (feta + onion), Spartan Special (as "SPARTAINT SPECIAL": pepperoni, onion, peppers), Cheese & Peppers Grinder, Meatball Parm Grinder, Chicken Parm Grinder, Eggplant Parm Grinder, Fried Mozzarella, Buffalo Wings, Draft Beer.

**Shifts (unlock in order; each needs 1 star on the previous one).**
| Shift | New on the menu | New station | Time | Star goals |
|---|---|---|---|---|
| Lunch Rush | Mozz pie, Cheese & Peppers | oven, boards | 120 s | $60 / $120 / $185 |
| Happy Hour | Draft, Fried Mozzarella | fryer, beer tap | 130 s | $80 / $160 / $240 |
| Grinder Night | Meatball Parm, Chicken Parm | stoves, plate shelf | 135 s | $90 / $170 / $260 |
| Pizza Friday | Hawaiian, Bada-Bing, Big Fat Greek | second oven | 140 s | $110 / $220 / $340 |
| Big Game Night | Buffalo Wings | (rowdy, faster tickets) | 150 s | $120 / $240 / $370 |
| The Saturday Double | Spartan Special, Eggplant Parm | everything | 170 s | $140 / $280 / $440 |
| Daily Special | 4 dishes + Draft, chosen by the date | modifier of the day: Oven Runs Hot, Half-Price Wings, Bachelorette Party (tickets in pairs, big tips), Health Inspector (walkouts and fires cost double), Slow Tuesday | 140 s | $100 / $210 / $330 |
| Endless Rush | every unlocked dish | two ovens | until 3 walkouts | $150 / $300 / $500 |
Daily and Endless open after 1 star on Happy Hour. Best score and stars are saved per shift (plus today's best for the Daily); the shift board shows them, the station list and NEW dishes.

**Access.** After the story shift: SPARTAINTS KITCHEN on the title menu (practice with a cook partner bot, or COOK TOGETHER ONLINE), and in the map's GAMES tab when playing online (the host picks the shift and the guest's phone follows).

**Comedy.** Customers include Two Cops on Break, Sgt. Ruiz (off duty), Austin ("Austin style"), Alex (allergic to nothing), Guy Who Knows the Owner, Table 6 (Still Waiting), Lupe (Here to Judge), A Man Named Grinder, a Bachelorette Party, David from Brookstone, Big Sal, a Guy in a Saints Jersey and Table of 12, 1 Check. Quips: "BADA-BING, BADA-BOOM." / "Five stars. Six if you had napkins." / walkout: "I'll go to the other Spartaints." (There is no other.) Fire: "THIS! IS! SPARTAINTS!"

**Practice partner.** The bot cook handles the other half (it also drives both halves in tests/spartaints.mjs). Star goals are set so 3 stars needs about 85% of the bot's perfect-coordination score.

## Bosses (7)
| Boss | Ch | Hook |
|---|---|---|
| The Pigeon King | 1 | lure low, stomp the crown |
| Paranoia | 2 | both stand on the two lamp plates to light it up, then hit the big eye |
| Big Sal, the Kingpin | 6 | bait his car charge into a wall, punch/stomp while he's dizzy |
| David (Brookstone Team Realty) | 5 | punch his motivational posters back, topple the trophy shelf, pop both sides of the ego balloon together |
| The Weight | 7 | rock golem; toss your friend up to the crystal on its head, or use the high ledges |
| The Storm | 8 | dodge telegraphed lightning columns and gusts; stomp its eye from the high ledges when it dips |
| The Collapse | 10 | overgrown machine: stomp each slamming hand; with both down the core opens |

## Companions
Luna (alive cat in Ch1-2: follows, pounces on small pests; angel from Ch3: tap her glowing halo to revive a friend, 14 s rest; artifact hints) and the dogs Fredrick (digs gems) and Levi (bark-stun, fetch hearts). Dogs unlock after the Ch5 dog-sitting mini; toggle with the DOGS button on the chapter map (none / Fredrick / Levi / both).

## Progression and saves
Progress is per phone (host's save drives online sessions). Steps unlock in order; chapters unlock when the previous one is done. Done steps are stored by step id, so saves survive new content being added. The album, games list, challenges and secrets are always replayable.

## Spec table (Jim's targets vs build)
| Spec | Target | Build |
|---|---|---|
| Main levels | 18-24 | 30 (+10 explore hubs, 10 secret rooms, 6 challenges) |
| Bosses | 4-5+ | 7 |
| Mini-games | varied | 28 (+ Spartaints replay mode: 6 shifts, Daily Special, Endless Rush) |
| Artifacts | 30-40 | 251 collectibles (artifacts, keys, keepsakes, 11 caps, 11 hair ties), all reachable |
| Props | 150-250 | 170 |
| Unique art assets | 400-700 | ~1,790 drawn frames/tiles/layers/icons (tests/count-assets.mjs) |
| Music tracks | 6-10 | 13 |
| Sound effects | 150-250 | 198 |
| UI screens | 10-15 | 15 |
| Icons | 80-120 | 167 shapes (+249 artifact icons) |
| Playtime | 2-6 h | ~5.6 h main path (133 beats, BEAT_LIST.md); extras add ~1 h for completionists |
| Level first clear | 4-7 min | ~4-5 min per level by estimate (12-20 sections + 2 explore pockets) |
