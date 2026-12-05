# Always. — Review checklist (for Jim to approve)

Nothing on this list is built yet. Tick what you want, cross out what you don't, and answer the questions at the bottom.
Targets: Sarah's iPhone 15 (60 Hz) and Jim's 16 Pro Max (120 Hz). Every item has to hold a steady 60 fps and work over Virginia or Direct play.
Tags: **[S]** small (hours), **[M]** medium (a day), **[L]** large (several days). Perf risk: **p0** none, **p1** watch it, **p2** needs a perf pass.

## What the review found (short)
- **Paths repeat.** All 41 levels draw their signature sections from the same 17 chunk types. `tosstower` shows up in 12 levels, `boostwall`/`heavycrate`/`split`/`cratestep` in 7 each, and the in-between filler (`meadow`, `pit`, `steps`) is shared by everything. The settings change, but the play doesn't.
- **Minis repeat verbs.** *Night Drive* and *Road Trip* are the same game with different art. *Stargazing* and *Too Cold to Sleep* are also the same game. "Tap in the gold zone" runs Passport, Open Mic, Hammock knots, Bridge Jump and Sandwich. "Hold still" runs Photo, Hold On and Couch.
- **Bosses repeat a verb.** Pigeon King, Storm and Collapse are all "stomp the weak spot when it's low." Big Sal is "make it crash, then stomp."
- **Luna floats because** her height eases toward whatever ledge the *leading player* is standing on, so when you jump onto a platform she glides up through the air. She also teleports to the player's height when she falls behind. And she wears a **brass bell collar** in every pose, which isn't true to her.

## Uniqueness matrix (proposed; each row's core idea is used nowhere else)
| Ch | Setting | Path type (core idea) | Mini verbs | Boss mechanic / co-op split |
|---|---|---|---|---|
| 1 First Night | Walk, park, downtown | **Lamplight walk**: tutorial boost/toss, then a park at night where one player carries the lantern | aim+shoot (billiards), trace (stars), alternate-timing (open mic) | Pigeon King: **bread lure + net**. One baits, the other drops the net |
| 2 Cloud Nine | Rooftops, haze | **Low-gravity drift**: puffs of smoke act as bounce clouds you ride | rally/return (ping pong), mash (last chip) | Paranoia: **flashlight tag**. One shines the light, the other only hits what's lit |
| 3 Big Easy | French Market, Dome, streetcar | **Crowd flow**: a second line and stadium crowd you weave through, plus a stealthy kiss on the steps | match-pick (ring), call/response (2nd line), catch (popcorn), rhythm swap (Chrome), sing/hold (Raven), ride (streetcar), build-order (BEC) | none (keep it joyful) |
| 4 Cold Cabin | Woods, snow, summit | **Ice + rope**: slide on frozen ponds, then climb a rope belay where one anchors and one climbs | chop/tend (fire), trace together (cold stars → merged into one shared sky), tie+swing (hammock, no fail) | none |
| 5 Niagara + Deli | Falls, stairwell, office, river | **Water**: mist and currents behind the falls; a vertical stairwell where you pass the couch | stamp (passport), steer pair (kayak), cast/reel (fishing), lift-level (couch), cook-chaos (Spartaints), herd (dogs), lean (zip line) | David: **Sarah's fight**. Sarah turns his buzzwords into weapons; James supports (shield, hand-offs, cheers, heals) |
| 6 Night Watch | Alleys, roofs, docks | **Chase**: auto-scrolling rooftop pursuit with a spotlight sweep and timed doors | lane-run (thief), wait (loading gag) | Big Sal: **crane drop**. One steers the dock crane, the other lures his car under it |
| 7 The Fall | Quarry, cave, climb | **Crumbling + carry**: the ground breaks under weight, so one carries the other piggyback through the worst parts | hold-together (hold on), order-pass (kitchen) | The Weight: **counterweight**. Both stand on opposite scales to tip it; whoever is high hits the crystal |
| 8 Separate Ways | Station, storm | **Split screen lanes**: two different routes at once, helping across the gap by tossing items through windows | duet (sing in turn) | Storm: **lightning rods**. Each carries a rod to a tower; the bolt arcs between your two towers |
| 9 Road | Desert, redwoods, coast | **Vehicle stretches**: the van as a moving platform, hop on and off at viewpoints | navigate (road trip: map-reading + photo stops, no longer a Drive copy) | none |
| 10 Overgrown | Ruins, flood, valley | **Growth**: plant seeds that grow vines into bridges; flood levels rise and fall | fog-drive (night drive), pick/mash (harvest) | The Collapse: **vine anchors**. One holds a vine taut while the other runs it around a limb to tie it down |

Duplicates this removes: Drive/Road Trip, both star games, four stomp bosses, `tosstower`/`split` as the default chunk everywhere.

## Pacing note (2–6 hours)
- **New thing every chapter.** Each one teaches one new path idea, in the matrix order: lantern, low-grav, crowd, ice/rope, water, chase, carry, lanes, vehicle, growth. Boost and toss stay throughout as the shared language, and earlier ideas return as remixes (the lantern comes back in ch7's cave, rope in ch10).
- **Energy dips:** ch3 has 27 steps (longest by far) and drags after the streetcar. Ch5 stacks Niagara, Deli, office, kayak, Spartaints and dogs into one chapter. Ch6–8 are heavy back to back. Fixes: items 18 (trim ch3) and 23 (split ch5), and a breather scene between ch6, ch7 and ch8 (a quiet walk home, no new mechanic).
- **Callbacks that pay off:** the **cap** (Sarah keeps knocking it off; in ch10 James tips it to her), **hair ties** (she loses them all game; the final keepsake is the jar James saved), **Luna** (alive, then angel, then the cottage window seat), **orange** (the hammock fabric shows up again as the cottage curtains). "Same stars" (ch1 blanket, ch4 summit, ending).
- **Keep the late game strong:** the final three chapters each get one big set piece (storm towers, van hop, vine-anchor boss) and get the best music. No new filler minis after ch8.

---

## The checklist

Jim's picks (Dec 5): **[x] = approved and being built**. Not approved: 5, 7, 8, 10, 25, 30. On hold: 23 until the story-order answers.
New approved additions: A) boss weapons, B) very drunk hand-in-hand stadium exit, C) Raven's Song vote-to-skip + shorter, D) roadside hammocks between perfectly spaced trees. Progress: docs/BUILD_PROGRESS.md

### Global
1. [x] **Luna, alive:** walks only, never floats. She uses her own ground under her own paws, hops up ledges with a little jump, and waits at gaps until you carry her over or she finds a way around. **[M] p0**
2. [x] **Luna, true to life:** remove the bell and collar from every sprite, make her ~20% smaller, and give her a rounder "loaf" body. **[S] p0**
3. [x] **Luna behaviors:** loafs (paws tucked) when you stop, slow-blinks at whoever is closest (tap her to blink back for a tiny heart), pounces on small pests, kneads the blanket, and curls up between them in every cutscene she's in. **[M] p0**
4. [x] **Path diversity:** add one new chunk family per chapter (see matrix) and cap any shared chunk at 3 levels. **[L] p1**
5. [ ] **Light teamwork kit,** reused only where it fits: lever pairs, one-holds-one-crosses, toss an item across a gap, call-and-response switches, a piggyback carry. **[M] p0**
6. [x] **Mini rule:** every mini gets a short "together" finish where both phones have to act at once (a slightly harder last beat, never a fail). **[S] p0**

### Ch1 First Night
7. [ ] **1-3 Park After Dark → lantern path:** one player carries the lantern (a light radius) and the other can only see near it; swap by tossing it. **[M] p1**
8. [ ] **Pigeon King → bread lure + net:** the bait player tosses crumbs to set his landing spot, and the net player drops the net from a lamppost. No stomping. **[M] p0**
9. [x] **Open Mic:** replace the gold-zone timing with a back-and-forth "setup / punchline" where one phone's line arms the other's button. **[S] p0**

### Ch2 Cloud Nine
10. [ ] **2-2 → ride the smoke:** puffs drift and you bounce between them; two players on one puff sink it, so you spread out. **[M] p1**
11. [x] **Paranoia → flashlight tag:** one shines the flashlight (drag), the other can only hit eyes inside the beam. Replaces the plate-stand. **[M] p1**
12. [x] **Last Chip:** add a "fake pull" so it's playful, not just mashing; tie ends with a shared bite. **[S] p0**
13. [x] **Luna goodbye: shorten** to 5 beats: slow autumn → sunbeam on the floor → "Stay?" "Always." → she stretches toward the light → a soft golden glow lifts off (no bell). About 25 seconds, with a skip. **[S] p0**

### Ch3 The Big Easy (stadium mulled over)
14. [x] **Stadium, staged as a sequence:** (a) walking in through a sea of black-and-gold, high-fives on taps; (b) seats, the giant salty popcorn ("that's a salt lick with corn on it"); (c) the **ear moment** where Sarah sneaks closer each line and James giggles; (d) the **Kiss Cam** finds them on the jumbotron and the stadium cheers; (e) the heckler stands up, verbatim: **"flag on the play, too much tongue, 5 yard penalty"**, with a ref whistle and a yellow flag landing on James's cap; (f) James: "We accept the penalty!"; (g) leaving early, with "best game I never watched." **[M] p1**
15. [x] **Stadium mini: "Kiss Cam"** replaces plain catching. The jumbotron hunts for you; dodge it (each phone steers its seat lean), then both tap to kiss when it locks on; popcorn rains as a bonus. **[M] p1**
16. [x] **NO-2 Stadium Escape → crowd flow:** weave through a moving crowd and hold hands to not get separated (if you drift apart, you slow down). **[M] p2**
17. [x] **Chrome:** he's drawn bald with a chrome violin, synth-metal beat; the crowd gets bigger as hype climbs; Sarah headbangs. **[S] p0**
18. [x] **Trim ch3 pacing:** move *The Old Camera* to a postcard extra and merge riverwalk with the Raven's Song so the chapter flows. **[S] p0**

### Ch4 Cold Cabin (hammock made peaceful)
19. [x] **Hammock rework, no fail states:** one tap each to tie the knots (no timing), then both hold to settle in together. The camera slowly pulls back over six ridges while the sky goes orange → pink → purple, first star, wind in the pines, the orange fabric glowing. A long, quiet beat with soft guitar. Tap to swing gently; tap the sky to find stars. **[M] p1**
20. [x] **VT-2 → ice + rope:** slide across frozen ponds (no grip), then a rope belay where one anchors and the other climbs. **[M] p1**
21. [x] **Merge the two star games:** ch4 keeps a shared sky where you join both constellations into one, so it's not a repeat of ch1. **[S] p0**

### Ch5 Niagara + Brooklyn Deli
22. [x] **NF-1 Behind the Falls → water path:** mist blasts push you; a current carries you along rails; the poncho flaps; you can peek out from behind the falls. **[M] p1**
23. [ ] **Split ch5 into two chapters** (Niagara / Brooklyn Deli) so neither is buried. **[S] p0**
24. [x] **Zip line:** the two ride side by side, can grab hands (a speed boost), and get a cinematic finish over the falls. **[S] p0**
25. [ ] **Kayak:** make Austin & Alex rivals you can splash. **[S] p0**
26. [x] **Dog sitting:** each phone holds a leash for two dogs; tangles happen when you cross. **[M] p0**

26a. [x] **David boss → Sarah is the hero** (in solo you play Sarah). Current fight: either player punches posters back and topples the trophy shelf, then both pop his ego balloon. Proposed phases:
   - **Phase 1 "TEAMWORK!":** David hurls buzzword posters (SYNERGY, CIRCLE BACK, EXCELLENCE). Only **Sarah** can punch them back; each hit cracks his smug shield. **James** holds up a clipboard to block the "reply-all" paper storm aimed at her, and hands her coffee (+1 green heart).
   - **Phase 2 "EXCELLENCE!":** he climbs onto a podium of trophies. **James** gives her a boost (head-jump; the cap gets in the way, as usual), and **Sarah** kicks the trophies off one by one, each "Employee of the Month" with *his* face on it. James blocks the interns he sends to distract her.
   - **Phase 3 "Per my last email":** his ego balloon inflates. Sarah types her **resignation letter** on a giant keyboard (tap the glowing keys as they light up) while James cheers and keeps his paper planes off her.
   - **Finish:** Sarah hits SEND, the balloon pops, and David deflates into his chair. She drops her badge on his desk: "Here's some teamwork: I quit." James starts a slow clap; the whole office joins in. **[M] p0**
26b. [x] **Name check:** RESOLVED (Jim, Dec 5): the company is **Brooke Team**; Sarah worked there and David was her boss. Renamed everywhere.

### Ch6 Night Watch
27. [x] **3-2 Rooftop Chase → auto-scroll pursuit** with a sweeping spotlight and timed doors. **[M] p1**
28. [x] **Big Sal → crane drop:** one steers the dock crane, the other lures his car under it. **[M] p0**

### Ch7 The Fall
29. [x] **4-1 → carry section:** the ground can't hold both, so one carries the other piggyback (slow, careful jumps). Fits the story. **[M] p0**
30. [ ] **The Weight → counterweight scales:** both stand on opposite sides of a scale to tip it; the higher player hits the crystal. **[M] p0**

### Ch8 Separate Ways
31. [x] **5-1 → true parallel lanes:** a two-lane split view, toss items through windows to help each other. **[L] p2**
32. [x] **Storm → lightning rods:** each carries a rod to a tower; the bolt arcs between your two towers to hit it. **[M] p1**

### Ch9 Life on the Road
33. [x] **Road Trip:** rebuild as map-reading plus photo stops; it's no longer a copy of Night Drive. **[M] p0**
34. [x] **RD-1 → van hops:** the van is a moving platform you hop on and off at viewpoints. **[M] p1**

### Ch10 Overgrown
35. [x] **6-2 → growth:** plant seeds that grow into vine bridges; water levels rise and fall. **[M] p1**
36. [x] **The Collapse → vine anchors:** one holds a vine taut while the other runs it around a limb to tie it. **[M] p1**
37. [x] **Payoffs:** the hair-tie jar keepsake, the orange curtains, James tips his cap to her, Luna at the window seat. **[S] p0**

### Sarah, subtly (PG, affectionate)
38. [x] A few small, playful beats: James's eyes drift during the stair-carry in BD-1 and he blushes when she catches him ("Eyes on the couch, mister."); a **butt-bump** co-op move (she bumps a crate or James off a ledge); a slightly rounder silhouette in her idle sprite; her hip-check on the Raven's steps. **[S] p0**

### Romance & innuendo (implied only, PG-13 at most, no nudity or sex shown)
39. [x] Pick any of these:
   - **cute**: walk_kiss: the camera pans up to the stars at the kiss, then a line: "the camera respectfully looks away."
   - **cute**: Pontchartrain room: a DO NOT DISTURB sign flips on the door, the fade to black ends, and angel Luna floats by in the hallway and covers her eyes with her wings.
   - **cheeky**: Niagara hot tub: the screen fogs over and a hand-drawn heart is wiped through the steam, with a wink.
   - **cheeky**: Brooklyn apartment: a clothes trail across the floor to the bedroom door; cut to angel Luna hovering over the couch, staring, ears flat.
   - **cheeky**: the bed squeak becomes a recurring SFX gag, and the neighbor bangs on the wall at the Deli.
   - **cheeky**: a pixel censor bar with a heart on it pops up over a "moment", and Sarah winks at the camera.
   - **cute**: Vermont cabin: one blanket, 22 degrees. "We should conserve body heat." "Is that what we're calling it?"
   - **cheeky**: Spartaints: Gus says "nice buns"; James: "the BREAD, Gus." A rooftop "high" five that lingers.

### A fleeting mythic touch (tiny: one or two moments in the whole game)
40. [x] Pick one or both (**★ = recommended**):
   - ★ **One cryptic James line, late (cottage ending):** "Somebody told me the world broke into little pieces of light, and it gets put back one small kind thing at a time." Sarah: "Then we've been busy." It's never mentioned again.
   - **One optional secret keepsake, "The Gathered Light":** flavor text: "An old story says the world's light was scattered, and is gathered back by small acts of love. Without end." **[S] p0**
41. [x] **APPROVED by Jim (build with the approved batch): James's goofy loss bark.** When James loses (fails a mini game or gets downed), a small speech bubble sometimes pops up: "It's the Jews." or "Every. Single. Time." About 1 in 8 losses, with a cooldown so it never fires twice in a row. Bubble only, never in story or cutscene text. Jim confirmed the game is private, just for him and Sarah. **[S] p0**

## Story-order questions for Jim
1. Is **New Orleans (age 29)** before **Vermont (age 30)**, and both before **Niagara**?
2. Does **Niagara** happen before or after moving into the **Brooklyn Deli apartment**?
3. When was the **kayak trip** with Austin & Alex: before or after Sarah quit David?
4. Did the **rooftop bar** (the joints) come before or after the streetcar to the Pontchartrain?
5. Is **Spartaints** in Waterbury while you lived in Brooklyn? Should it move to its own "back home" stop?
6. Is **Brewhaha** really the first official date, right after the first night?
7. Act II/III (**The Fall, Separate Ways, the road at 50, the cottage at 58**) are imagined futures. Keep them as-is, or reframe them?
8. Was the **hammock summit** actually in Vermont, or somewhere else?
9. Austin & Alex: how do they look (hair, height, style)?
10. The one mythic line: want it in James's own words? Send me a phrase he actually uses and I'll fit it in.
