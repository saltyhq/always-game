# ALWAYS — Level Design Kit

Levels are assembled at runtime from hand-authored **chunks** (`public/js/chunks.js`). The level generator (`levelgen.js`) seeds an RNG from the level id, so both phones build identical levels without sending map data.

## Grid and physics
- Tile size: 16 px. Level height: 15 tiles. Chunks are bottom-aligned, and the last two rows are the floor. A `#` in a chunk's top row extends solid up to the ceiling, which seals a wall.
- Gravity 1500 px/s², run speed 105 px/s, jump velocity 400.
- Measured reach:
  - Solo jump: about 3.4 tiles (55 px).
  - Standing on a friend's head: about 5 tiles (85 px).
  - Toss: about 8 tiles (133 px).
- Rules of thumb:
  - A wall of 3 or fewer tiles is solo.
  - A 4-tile wall needs a boost.
  - A wall of 5 or more tiles needs a toss, a crate or a spring.
  - A flat gap of 3 tiles can be jumped; for longer gaps add a mover or platform.

## Legend
```
#  solid            =  one-way plank     H ladder     ^ spikes    ~ water
g  gem              h  heart             a artifact slot (else a gem)
e f j k  enemy slots (the level picks the types)
P  plate -> D doors (open while held)
Q  button -> d doors, R button -> r doors (latched)     w bridge that appears when Q is pressed
B  heavy crate (needs both pushing)     c light crate     Z spring     x crumble block
m  horizontal mover (3 wide, 7 tiles)   M vertical mover (5 tiles)
K  checkpoint       V Puerta Vallarta stop (heal + checkpoint)       N NPC
X  secret door      S sign      E exit      1 2 spawns
```

## Chunk families (37 chunks)
- **start / end / cp / pv / npc:** framing and rest beats.
- **flow (16):** meadow, steps, pit, hill, ladder, spring, crumble, flyers, hopper, bridge, spikes, enemyrun, vmover, towerclimb and more.
- **hard (4):** gauntlet, crumblestairs, moverchain, enemypit.
- **coop (7):** boostwall (4-tall wall with a plate on top), tosstower (6-tall), heavycrate, plategate, bridgebutton, cratestep, doubleplate.
- **solo (2):** split and split2. These are two stacked lanes where each player's button opens the other's door.
- **secret / art / bonus:** secretalcove (needs a toss), artifactledge (needs a boost), gemvault.

## Level recipe (`campaign.js` → LEVELS)
`{ name, ts (tileset), bg, en: [4 enemy types], len, mix: {flow, coop, solo, hard}, sig: [signature chunks], pv | pvEnd, npc, artifact, secret, music, grav, wind, dark }`.
- The planner always emits start → signature chunks woven into a seeded mix → checkpoints every 4–5 chunks → the artifact ledge → (PV stop) → exit.
- Chapter themes:
  - The Walk Back (1-1): `buzz` sway and the police station; Hazy Downtown (1-2): `haze` overlay and slightly low gravity.
  - Cloud Nine: low `grav`.
  - New Orleans: `landmark` (market, stadium, streetcar), beignet `gemSkin`, stadium `crowd` confetti, green trolley movers.
  - Vermont: `autumn`/`snow` tilesets, `cold` breath and frost, `leaves`/`snow` weather.
  - Rock Bottom: `dark` lantern mask.
  - Long Distance: `wind`.
- Extra seeded enemies spawn on open floors in flow and hard chunks.

## Validation
- `node tests/reach.mjs 7` runs a static reachability check. A BFS over standing positions uses the co-op move set, with movers, crumbles, crates and bridges treated as usable. It reports whether each level, secret and challenge exit can be reached. Run it after any level change (the new NO-1…3 and VT-1…2 recipes reuse the validated chunk library).
- `tests/mechanics.mjs` measures jump, boost and toss heights in the real engine, and checks that plates open doors, a heavy crate needs two pushers, buttons latch, stomps kill, exits complete and pits cost a heart.

## Level list (main path, 24 levels)
| Ch | Levels |
|---|---|
| I First Night | 1-1 The Walk Back (buzzed, police station), 1-2 Hazy Downtown, 1-3 Park After Dark |
| II Cloud Nine | 2-1 Rooftop Haze, 2-2 Cloud Nine, 2-3 Munchies Run |
| III The Big Easy | NO-1 The French Market, NO-2 Stadium Escape, NO-3 Garden District Trolley |
| IV Cold Cabin | VT-1 Into the Woods, VT-2 Frosty Morning Trail |
| V Night Watch | 3-1 Back Alleys, 3-2 Rooftop Chase, 3-3 The Docks |
| VI The Fall | 4-1 Crumbling Ground, 4-2 Rock Bottom, 4-3 The Climb |
| VII Separate Ways | 5-1 Two Roads, 5-2 Long Distance, 5-3 The Way Back |
| VIII Overgrown | 6-1 Reclaimed City, 6-2 Flooded Highway, 6-3 Wild Pass, 6-4 The Last Mile |
