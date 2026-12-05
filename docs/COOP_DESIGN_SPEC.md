# Always. - Co-op Design Spec (two phones, online)

## Scope
- **In:** two players on two separate devices over the internet.
- **Out (by design):** same-device/shared-screen co-op, same-keyboard co-op, matchmaking with strangers.
- **Practice Alone:** one player with an AI partner. It exists for learning and testing.

## Session model
- **Server** (`server/server.js`, Node + `ws`):
  - Serves the static game and relays messages between the two phones in a room.
  - Stores host saves in `server/saves.json`.
- **Room codes:** 4 letters, with ambiguous letters removed. The code is sticky per host phone (localStorage `sbs_room`), so a returning host gets the same room and its save.
- **Invite:** `…/?room=CODE` through the iOS share sheet (Messages) or the clipboard. Opening the link auto-joins. The link preview card names the room.
- **Control messages:**
  - `host`/`hosted`, `join`/`joined`/`error`
  - `guest`, `guestleft`, `hostleft`, `hostback`
  - `save`, `ping`/`pong`
- **Relay:** every non-control message goes to the peer.

## Authority (host rules)
- **The host is authoritative for the world:** enemies, plates, doors, buttons, crates, crumbles, projectiles, bosses, scene flow, side-game state, progress and saves.
- **Each phone owns its own hero.** Your hero is simulated locally with zero input lag. The host owns slot 0 and the guest owns slot 1.
- **Snapshots:**
  - Host → guest at 20 Hz: world snapshot.
  - Guest → host at 30 Hz: hero state.
- **Events:**
  - Guest → host requests: hit, gem, heart, artifact, checkpoint, crumble, NPC, secret, boss-hit, PV.
  - Host → guest effects: toss, revive, respawn, heal, boss-hurt.
- **Moving platforms** run on a shared level clock that the guest syncs from the host, with ping compensation.
- **Scene flow:** only the host advances. Guest taps in cutscenes send `adv`/`skip`, which the host applies and broadcasts.
- **Side games** use one shared framework (`minis.js`):
  - Each phone reads only its own touches and sends compact inputs (press counts, hold flags, positions, events).
  - The host runs the shared state and broadcasts it at 20 Hz.
  - Time-critical actions are judged on the phone that made them: your roof runner, your rhythm taps, the driver's steering. The host aggregates results.
  - **Ready check:** both players tap READY, then the host counts down 3-2-1.

## Latency handling
- Local ownership of heroes plus guest-side smoothing of remote entities.
- Generous windows wherever two players must act "together": plates have a 0.6 s grace period, the sync-tap kick allows 0.5 s, and unison rhythm notes are judged per phone.
- A ping indicator dot is shown. Tested through a local server. Over a tunnel, RTT of 100–200 ms remains playable.

## Reconnect
- Clients auto-reconnect with backoff.
- If the guest drops, the host keeps playing; side games switch the empty seat to the AI partner. When the guest returns, the host sends a full scene resync (current step, characters, progress).
- If the host drops, the guest waits with a toast. When the host comes back (same sticky code), the room resumes.

## Two-player verbs (platforming)
- **Boost:** stand on your friend's head. **Toss:** ACT while your friend is on your head.
- **Plates:** one player holds, the other passes.
- **Latched buttons in solo lanes:** your button opens your friend's door.
- **Heavy crates** need both players pushing.
- **Bubble revive.** If both players go down, you return to the checkpoint together.
- **Off-screen partner arrow,** and each phone's camera follows its own hero.

## Fourth-wall and two-phone moments
- **Please Wait:** a stuck loading bar. The heroes notice "a giant A button", complain when poked through the glass, and ask both players to tap at the exact same time.
- **Hold On:** "Put your thumb on the glass. Somewhere, so is your friend."
- **Night Drive:** information is split across the two screens.
- **Synced story choices:** in a choice panel only the speaking character's phone can answer (the other phone sees "SARAH IS DECIDING..."); the host broadcasts the pick so both phones show the same follow-up.
- **Brewhaha Open Mic:** one phone is the comic (tap the gold punchline window), the other works the crowd (tap to zing hecklers before they kill the laugh). Mic swap at halftime; one shared laugh meter. The comic bits break the fourth wall ("We met in a parking lot next to a police station").
- **Chrome at the Dome:** one phone hits Chrome's electric-violin riffs and drops, synced to the track; the other works the crowd (Sarah's headbang timing, cash in the case). Roles swap at the drop. Both fill one hype meter. Sarah goes ecstatic.
- **The Old Camera:** both pick a pose, then BOTH must hold a finger on the glass for a 4-second exposure. If either lets go, the photo blurs. The result is a sepia tintype.
- **Keep the Fire Going:** one phone chops wood (tap when the axe is over the log); the other feeds the stove (left) or tucks the blanket (right). Swap halfway; warmth is shared.
- **Kitchen Rush:** "Your friend has the other ingredients. On THEIR phone."
- **Credits** thank the two people holding the phones.

## Keepsakes and artifacts (shared collection)
- Either phone can pick up a keepsake. The picker plays the sparkle and HUD pop immediately (no wait), then sends `ev: keep`. The host records it (`K<id>` in the level's collected set and in progress), shows the banner, and sends `keep` so the guest's banner matches. The guest also pops any new `K` entries it sees in the host's `gc` snapshot, so a dropped packet can't desync the HUD.
- Scene and mini keepsakes are awarded by the host when the step completes; the banner is mirrored on the guest.
- Collection is shared: both players see the same album, chapter pips and results.

## Companions online
- Luna, Fredrick and Levi are simulated by the host and appear in the snapshot (`cm`). The DOGS button (none / Fredrick / Levi / both) is on the host's chapter map once the Ch5 dog-sitting mini is done; the guest sees the chosen dogs in levels.
- Luna has two forms by chapter. **Chapters I-II (cat):** she follows on the ground and pounces on small pests (critter, bee, frog, pigeon, puff, onion, bat, wisp) about every 7 s. **Chapter III on (angel):** when a hero is in a bubble she hovers over them, glows with a pulsing ring and a "TAP LUNA!" label; a tap on her (from either phone; a guest tap is sent to the host as a `lunatap` event; the V key works on desktop) revives the downed hero, then she rests for 14 s (the label shows "Luna rests Ns"). Touching a bubble still revives too. She also hints at artifacts. The first revive awards the Angel Feather keepsake. Fredrick digs up gems; Levi barks to stun enemies and fetches a nearby heart to a hurt hero.

## Jewelry & Niagara (two phones)
- **The French Market Ring:** each phone taps a charm (cat, star, moon, lucky nine). Both must pick the same one and confirm. Evie makes the ring; the chosen charm is saved on the host (`progress.jewelCharm`) and she still wears it in the cottage ending.
- **Two Passports:** each phone is a passport. A stamp descends; tap in the gold. Officer Wren stamps both on the same second. Funny lines, short beat.
- **The Deck at Night:** a short PG hot-tub scene. Tap to splash, hold to lean back and look at the stars. No fail state.
- **The Zip Line We Never Took:** both ride side by side over the falls. Tilt or tap to keep balance, collect mist sparkles. Sarah is ecstatic at the end. Fourth-wall framing: the ticket booth was closed in real life, so the game opens it.

## More two-phone minis
- **Stargazing:** each phone draws its own constellation; both must tap the shooting star within 0.7 s of each other.
- **Salty Popcorn:** each phone moves its own hero (hold + drag) locally with zero lag and sends its x; the host runs the shared popcorn schedule and judges catches.
- **Second Line:** Big Earl's phrases, notes alternate between the phones.
- **The Raven's Song:** one phone tosses coins into the case, the other holds a lighter through the chorus; swap halfway.
- **Dog Sitting:** one phone walks (hop obstacles), the other answers TREAT / FETCH / BATH; swap halfway.
- **Tomatoes & Mashed Potatoes:** one picks ripe tomatoes, the other mashes with steady taps.
- **Billiards / Ping Pong:** versus; only the player whose turn it is (or whose paddle) acts on their phone.

## Spartaints kitchen (online)
- Host-authoritative like every mini: each phone sends only `g<station>` taps; the host walks the chefs, cooks, scores and spawns tickets, then mirrors chefs (packed relative to screen center and height, so phones of different widths agree), stations, tickets, score and the current quip.
- PREP is player 1 (left half), LINE is player 2 (right half); only the pass counter is shared. Each phone highlights YOU and its own instructions for the first seconds.
- Replay mode: the host picks the shift on the Spartaints board and the guest's phone follows (`goto {s:'spart', shift}`); best scores and stars save on the host and sync to the guest with the progress.
- tests/online-spartaints.mjs: the guest follows to the board; guest taps on its own screen reach the host; held items and tickets match on both phones.

## Full-campaign test (two clients)
`tests/campaign.mjs` opens two WebKit phones (host 956x440 and guest 896x414), joins by room link, and plays the whole story: every scene (taps alternate between phones; choices from the speaking phone), every mini (both phones input), every level (each phone moves its own hero to the items, enters the secret door, then the exit), every boss (weak spots hit), the ending and credits, then every challenge. Each step has a time limit; a step that does not finish in time is recorded as a softlock. Results: tests/campaign-results.json, summarized in QA_REPORT.md.

## Test coverage (Playwright WebKit, two browser contexts sized like an iPhone 16 Pro Max and an iPhone XR)
- `tests/online.mjs`: room create and join via link, identical level build, guest↔host movement sync, enemy sync, both reach the exit and the results screen syncs, billiards ball state mirrors, guest disconnect and auto-reconnect.
- `tests/online-minis.mjs`: tug (25/25 guest taps counted), kitchen (3 plates, 0 misses, mirrored), hold (progress mirrors; a grip drops when the guest lets go), night drive (the navigator's call reaches the host; distance synced).
- `tests/online-story.mjs`: a cutscene choice is blocked on the wrong phone and syncs from the right one; Brewhaha heckler zings from the guest mirror on the host; violin hearts from the guest reach the host; old camera exposure needs both holds (drops when the guest lets go) and finishes with the tintype; fire feeds from the guest change host warmth.
- `tests/campaign.mjs`: the full two-client campaign above.
- `tests/keepsakes.mjs`: hub and level keepsake pickups, scene/mini keepsake awards, album and map pips.
