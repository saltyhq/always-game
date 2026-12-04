# ALWAYS — Game Design Document

*A two-player online co-op campaign platformer about two friends and a whole life.*
Two phones, two people, one long road. Warm 8-bit pixel art, phone-first, landscape.

## 1. Pitch
Sarah and James are 27 when they meet in a parking lot by a walking path next to a police station. Their first night: 9-ball and a couple of drinks at Shooters, a buzzed walk back past the cops, a blanket and stars (one magical first kiss), and a hazy front step. Their first real date is the Brewhaha basement comedy club. From there the campaign follows the phases of a lifelong friendship: a great trip to New Orleans, a freezing Vermont cabin, easy summer nights, ping pong in the garage, "cloud nine" evenings and the munchies, a burst of neighborhood crime-fighting, falling down hard, getting back up, going separate ways, and finding each other again in a world that is quietly being reclaimed by nature. They trek to a better life, become who they wanted to be, and stay friends. Always.

## 2. Pillars
1. **Two phones, one adventure.** Every mode is designed for two separate devices online. Nothing assumes a shared screen. Each phone runs its own hero with zero input lag; the host phone runs the world.
2. **Teamwork you can feel.** Stand on your friend's head, toss them, hold plates for each other, split up into solo lanes where your buttons open their doors, carry heavy crates together, revive each other with a bubble.
3. **A story told through play.** Every chapter's mechanics mirror the life phase (gravity goes floaty on Cloud Nine, levels crumble in The Fall, you play apart in Separate Ways, the world is overgrown in the finale).
4. **Cozy, not punishing.** Generous checkpoints, Puerta Vallarta stops refill hearts, a bubble revive instead of game over.
5. **Side games that break the mold.** Ten-to-ninety-second co-op side games with completely different mechanics, plus fourth-wall moments built for two phones.

## 3. Structure (as built)
| Act | Chapter | Content |
|---|---|---|
| I: Together | 1 First Night | Parking-lot meet, Shooters (dialogue choices, drinks as buzz), **Billiards**, 1-1 The Walk Back (buzzed, police station, tutorial), stars + first kiss, front step haze, 1-2 Hazy Downtown, 1-3 Park After Dark, **Boss: The Pigeon King**, Brewhaha cutscene, **Brewhaha Open Mic**, act-name choice |
| I | 2 Cloud Nine | 2-1 Rooftop Haze, 2-2 Cloud Nine (low gravity), **Ping Pong**, 2-3 Munchies Run (ends at Puerta Vallarta), **The Last Chip** tug-of-war, **Boss: Paranoia** |
| I | 3 The Big Easy | French Market arrival, NO-1 The French Market (beignets), Earl's trombone (song choice), the Saints game, NO-2 Stadium Escape, Roxy Strings, **Rock Star Busker**, river walk, **The Old Camera** (tintype), the Raven on the river steps, NO-3 Garden District Trolley, bacon-egg-and-cheese, postcard |
| I | 4 Cold Cabin | Vermont arrival, VT-1 Into the Woods (autumn), the cabin (shivering, blanket burrito), **Keep the Fire Going**, starry night, VT-2 Frosty Morning Trail (snow), postcard |
| I | 5 Night Watch | **Please Wait** (fourth-wall loading screen), robbery cutscene, **Thief on the Roofs** chase, 3-1 Back Alleys, 3-2 Rooftop Chase, 3-3 The Docks, **Boss: Big Sal the Kingpin** |
| II: Apart | 6 The Fall | **Hold On** (both thumbs on the glass), 4-1 Crumbling Ground, 4-2 Rock Bottom (dark cave), **Kitchen Rush** at Puerta Vallarta (getting back up), 4-3 The Climb, **Boss: The Weight** |
| II | 7 Separate Ways | 5-1 Two Roads, **Long Distance Duet** (rhythm over the phone), 5-2 Long Distance (wind), **Boss: The Storm**, 5-3 The Way Back, reunion |
| III: Home | 8 Overgrown | 6-1 Reclaimed City, 6-2 Flooded Highway, campfire, **Night Drive**, 6-3 Wild Pass, 6-4 The Last Mile, **Boss: The Collapse**, ending + credits |

Totals: 24 main levels (1-1 doubles as the tutorial), 6 bosses, 13 side games, 35 story cutscenes (with synced choices), 10 secret co-op rooms, 6 challenge stages, 1 hub map with 8 chapters, a Journal of 53 artifacts.

## 4. Core mechanics
- **Run / jump** with coyote time, jump buffer and variable jump height. A solo jump clears 3 tiles; a 4-tile wall needs a friend.
- **Stand on head (boost):** clears 4 tiles. **Toss (ACT while friend is on your head):** clears 6+ tiles.
- **Plates (P→D):** doors stay open while someone stands on the plate. **Buttons (Q/R→d/r):** latch permanently; in solo lanes your button opens your friend's door.
- **Appear-bridges, heavy crates (need two pushers), light crates, springs, crumble blocks, horizontal/vertical movers, ladders, one-way planks.**
- **Hearts:** 3 each. At 0 you float in a bubble; your friend touches it to revive you. Both down: back to the checkpoint ("Falling down is part of it").
- **Gems** (score, unlock secrets), **artifacts** (lore, Journal), **NPCs** (talk with B), **Puerta Vallarta** stops (heal + checkpoint + a short scene with Lupe).

## 5. Bosses
| Boss | Life beat | Teamwork rule |
|---|---|---|
| The Pigeon King | Carefree summer | Stomp him while he lands; dodge eggs |
| Paranoia | The 3 AM feeling after a big night | Stand on BOTH lamp plates at once to make it vulnerable |
| Big Sal, the Kingpin | Fighting crime | Bait his charge into a wall, then punch |
| The Weight | Falling down | Toss your friend up to the crystal on its back |
| The Storm | Distance | Ride the platforms, stomp the eye when it dips |
| The Collapse | The old world ending | Stomp both stuck hands, then the core |

## 6. Side games (all two-phone)
| Side game | Where | Mechanic | Why it is two-phone |
|---|---|---|---|
| Billiards | Ch1, Shooters | Turn-based 9-ball, slingshot aim; the table sways a little after a few shots | You each shoot on your own phone; turns sync |
| Brewhaha Open Mic | Ch1, first date | Comic taps punchline timing; crowd-worker zings hecklers; swap mic at halftime; shared laugh meter. Replayable from the hub | Two roles on two screens, one audience |
| Ping Pong | Ch2 | Real-time paddles, rally counter | Each phone controls one paddle |
| The Last Chip | Ch2, Puerta Vallarta | Tap tug-of-war, 16 s | Pure tap race between two screens |
| Rock Star Busker | Ch3, New Orleans | James plays the violin note lane; Sarah taps hearts as she gets ecstatic | Each phone has a different job feeding one hype meter |
| The Old Camera | Ch3, Mississippi | Pick a pose, then both hold still for the exposure; sepia tintype key artifact | Only works if BOTH hold |
| Keep the Fire Going | Ch4, Vermont | Chop wood / feed stove / tuck blanket, swap halfway; Two-Person Blanket key artifact | Fire and blanket split across phones |
| Please Wait | Ch5 opener | Fourth wall: the loading bar sticks at 99%. The heroes notice the A button, get poked "through the glass", and ask you to tap at the EXACT same time three times | Needs two people pressing in sync on two devices |
| Thief on the Roofs | Ch5 | Auto-runner, one rooftop each, catch-up sprint | The thief is caught only when you BOTH reach him |
| Hold On | Ch6 | Keep your thumb inside a drifting circle; progress climbs only while both hold | "Put your thumb on the glass. Somewhere, so is your friend." |
| Kitchen Rush | Ch6, Puerta Vallarta | Order tickets; each phone has 4 of the 8 ingredients | You literally cannot finish a plate alone |
| Long Distance Duet | Ch7 | Call-and-response rhythm, then unison notes | Each phone judges its own taps; harmony is shared |
| Night Drive | Ch8 | Asymmetric: driver sees fog, navigator sees the safe fork; swap seats halfway | Information split across two screens |

Practice mode (one player) fills the empty seat with a gentle AI partner so everything stays testable and playable alone.

## 7. Playtime budget (estimate)
- Main levels: 24 × 3–5 min ≈ 75–110 min (about 9,200 tiles of level; ~23 min of pure running, plus puzzles, deaths, exploration).
- Bosses: 6 × 2–4 min ≈ 15–20 min.
- Side games: 13 × 1–2 min ≈ 15–25 min.
- Cutscenes: 35 × 0.5–1.5 min ≈ 25–40 min.
- Main path total ≈ **2 h 15 m – 3 h**; secrets, challenges and artifact hunting add 30–60 min.

## 8. Save / resume
Host progress saves to localStorage and to the server (keyed by the host's sticky room code). Hosting again with the same phone reopens the same room code and restores progress, so a guest can rejoin with the same link. The hub map lets you replay any unlocked step.
