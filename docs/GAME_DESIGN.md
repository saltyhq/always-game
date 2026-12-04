# SIDE BY SIDE: game design

A two-player online co-op pixel platformer about two friends, Milo and Juno, across about twenty years of their lives.
The core rule: **the game is played by two people as equals**. Every chapter mixes sections you can only do together with sections where each player solos their own lane.

## Pillars
1. **Together, but each player on their own phone.** Online co-op is the main mode. Each phone runs its own player locally, so control has no lag. The host phone runs the world.
2. **Warm, chunky pixel art.** Textured brown rock, grassy ledges with hanging blades, soft pastel skies and clouds, blue gems, wooden bridges, ladders, signs, flowers, pines and water. Everything is drawn in code with hand-tuned palettes for each chapter.
3. **Cute and expressive.** Chibi characters with big eyes, small bodies, bouncy idle, run, jump and fall animations, emotes, and dust and sparkle particles.
4. **No game over.** Each player has their own hearts. At 0 hearts a player turns into a bubble that their friend pops to revive them. If both players go down, both respawn at the last checkpoint.

## Characters
- **Milo** (27, he/him): messy brown hair, teal hoodie, rolled jeans, red sneakers. Fidgety idle animation. Calls his shots in pool and misses half of them.
- **Juno** (27, she/her): auburn ponytail, mustard jacket over a striped tee, green skirt over leggings, white high-tops. Confident idle animation, ponytail bounce. Actually good at pool.
Each phone picks a character in the lobby. By default the host plays Milo and the guest plays Juno, and they can swap.

## Controls and verbs
- Move, plus **Jump** (variable height, coyote time, jump buffering).
- **Action**: punch (stuns or defeats enemies). If your friend is standing on your head, Action **tosses** them high.
- **Stand on your friend's head** to reach ledges that are out of reach for one player alone. A single jump clears 3 tiles, standing on a friend's head clears 4, and a toss clears 6.
- **Pressure plates** hold doors open only while someone stands on them. **Buttons** open their doors for good.
- **Heavy crates** move only when both players push.
- Ladders, one-way wooden bridges, springs, crumbling blocks, moving platforms.
- Down plus Jump drops through wooden bridges.
- **Solo (one phone) mode:** a SWAP button switches which friend you control. The friend you leave behind waits where you left them, so they can hold a plate, and catches up when you get far ahead. In solo mode, jumping from your friend's head and pressing Action gives you a self-toss, and heavy crates move for one player.

## Structure (about 2 hours for two players)
Six chapters, one phase of life each. Each chapter has 3 or 4 levels and a boss, and two chapters also have a mini-game. Cutscenes run between steps. There is a Puerta Vallarta Mexican restaurant stop in several chapters. It works as a checkpoint that refills all hearts, and it carries a running story joke: "the usual table".

| Ch | Life phase | Levels | Special | Boss |
|----|-----------|--------|---------|------|
| I. Corner Pocket | 27, they meet | 1-1 The Walking Path (starts by the police station), 1-2 Downtown Dusk, 1-3 Park After Dark | **Billiards** first meeting (9-ball, turn-based) | The Pigeon King |
| II. Cloud Nine | late 20s, the chill years | 2-1 Rooftop Haze (the rooftop smoke sesh, dreamy low gravity), 2-2 Cloud Nine, 2-3 Munchies Run (ends at Puerta Vallarta) | **Ping pong** (first to 7, rally counter) | Paranoia (only lamps lit by both plates hurt it) |
| III. Night Watch | early 30s, fighting crime | 3-1 Back Alleys, 3-2 Rooftop Chase, 3-3 The Docks | thugs that take two hits | The Kingpin (charges in his car, gets dizzy against walls) |
| IV. The Fall | mid 30s, falling down and getting back up | 4-1 Crumbling Ground, 4-2 Rock Bottom (dark, lantern light), 4-3 The Climb | crumble blocks, springs | The Weight (rock golem; toss a friend up to hit its crystal) |
| V. Separate Ways | 40s, going separate ways | 5-1 Two Roads (split lanes, each player solos and opens the other's doors), 5-2 Long Distance, 5-3 The Way Back (ends with a reunion at Puerta Vallarta) | heavy solo lanes | The Storm |
| VI. Overgrown | later years: the world falls apart and nature takes it back | 6-1 Reclaimed City, 6-2 Flooded Highway, 6-3 Wild Pass, 6-4 The Last Mile | | The Collapse (two hands; stun both at once to expose the core) |

That is 19 levels, 6 bosses, 2 mini-games and 15 cutscenes. Estimated time for two players: levels take about 4 to 5 minutes each (about 85 minutes), bosses about 3 to 4 minutes each (about 22), mini-games about 12 minutes, and cutscenes and the ending about 10, for about 2 hours. Collecting every gem and replaying chapters adds more.

## Story beats (cutscenes)
- **Intro, "The Walking Path":** evening, the walking path beside the old police station. Milo is lost looking for a pool hall and Juno knows the way. "You play?" "Better than you."
- **Corner Pocket:** their first billiards game. The winner calls it beginner's luck. They agree to a rematch "every Thursday". The chapter ends at Puerta Vallarta, where the waiter already remembers them by the second visit.
- **Cloud Nine:** a rooftop at night and a shared smoke. Stars wobble and the world gets soft and floaty (the low-gravity levels). Munchies lead to Puerta Vallarta again: "the usual table". Ping pong in Juno's garage. Paranoia, the boss, is the 3 AM fear that they're wasting their lives.
- **Night Watch:** they witness a robbery by the police station they met beside and decide to do something about it. Rooftop chases and the docks. They take down the Kingpin, and the sergeant from the intro shakes their hands.
- **The Fall:** life knocks them down (a layoff and an injury, kept vague). They literally fall through crumbling ground into Rock Bottom, lit only by a lantern. They climb out by boosting each other, then lift the Weight together.
- **Separate Ways:** a train-station goodbye with new jobs in different cities. The levels split into two lanes and each player plays alone while helping the other from afar (opening doors in the other lane). Long distance: phone calls between levels. The Storm, then the Way Back, ending with a reunion at Puerta Vallarta: "Table for two? ...The usual."
- **Overgrown (finale):** years later the cities are crumbling and nature is taking them back: vines over highways, deer on the streets. Older now, they trek the wild world together toward a rumored valley for a better life. The Collapse is a dying machine city's last guardian.
- **Ending:** a green valley by the sea. Milo finally built the workshop he always talked about and Juno runs the little school she dreamed of. Each became who they wanted to be. Every Thursday they still play pool on a battered table under a tree. "Friends?" "Always." They lived happily ever after, as friends. Credits show both players' stats: gems, revives, billiards winner and longest ping-pong rally.

## Co-op design rules
- Each level alternates **together** chunks (boost walls, toss towers, plate doors, heavy crates) with **solo** chunks (split upper and lower lanes with cross-linked buttons) and **flow** chunks (running, enemies, gems).
- Doors use contrasting colour so they read clearly against terrain. Plates glow while pressed.
- Checkpoint flags: the first player to touch one saves it for both. Respawning puts both players together.
- The exit is a door marked with a sign. A player who reaches it first waits there with a "waiting for friend" emote.
- In online play each phone's camera follows its own player, with an edge arrow pointing to the friend. In local or solo play the camera frames both players.

## Netcode
- Node server with rooms and 4-letter codes. Each host keeps a sticky code, so the invite link stays the same.
- The host is authoritative for the world: enemies, plates, doors, crates, bosses, scene flow and saves. **Each client simulates its own player** and reports its position at 30 Hz. Moving platforms are a function of the shared level clock, so they line up on both phones.
- The guest reports its own stomps, punches and pickups, and the host confirms them. The host sends tosses and respawns to the guest as events.
- Save: the host's localStorage, plus a server-side save keyed by room code.
