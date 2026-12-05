# Always.

A two-player online co-op story platformer for two phones. Sarah and James meet at 27 in a parking lot by a walking path next to a police station: 9-ball at Shooters, a buzzed walk past the police, stars from a trunk blanket, a kiss, a front step, the Brewhaha, New Orleans, a freezing Vermont cabin, Brooklyn Deli, crime fighting, The Fall, separate ways, the road, an overgrown world, and a cottage with tomatoes and mashed potatoes. "Friends?" "Always."

**10 chapters, 119 playable beats, 29 levels + 10 explore hubs, 7 bosses, 23 mini-games, 50 interactive scenes, 215 artifacts and keepsakes, ~5 h main path (~6 h with extras).** Live: https://always-game-east.onrender.com (US East / Virginia). The old address https://always-game.onrender.com redirects there and keeps room-code query strings.

## Run it
```bash
npm install
npm start                      # or: node server/server.js  (PORT env, default 8787)
```
- **Same Wi-Fi:** open `http://<computer-LAN-IP>:8787` on both phones, or use the live site. One taps **SAME WIFI? PLAY DIRECT** and shows the room code or QR; the other types the code or points a camera at the picture. The phones try a direct link (often ~5ms, depends on the router). Guest or "isolated" Wi-Fi networks block this, and the game stays on the Virginia server automatically.
- **Hosting:** any Node host with WebSockets. Render: playable service `always-game-east` in Virginia, start command `node server/server.js`; the Oregon service `always-game` only redirects (env `REDIRECT_TO`). Pushes to `main` deploy automatically.

## How to play
1. Phone A: **PLAY ONLINE** (any distance) or **SAME WIFI? PLAY DIRECT** (both of you on the same home Wi-Fi).
2. Phone B: type the 4-letter code, point a camera at the picture, or tap an INVITE link. The game auto-joins.
3. Once both are in the room, the phones try a direct connection. A green **Direct · 5ms** badge means you skipped the server; **Online · 24ms** means you're playing through Virginia (that's expected if you're not on the same Wi-Fi, or if the router is a guest/isolated network).
4. Phone A: **START!** Then pick a chapter on the map. Practice Alone gives you an AI partner.
Add to Home Screen for a full-screen app called "Always.". Re-add it from https://always-game-east.onrender.com if your old bookmark still opens the Oregon address first.

## Docs
- `docs/GAME_DESIGN.md`: structure, systems, spec table
- `docs/NARRATIVE_OUTLINE.md`: the 3-act story, motifs, chapters
- `docs/BEAT_LIST.md`: every beat per chapter, how it is played, minutes (generated)
- `docs/ART_BIBLE.md` + `docs/ARTIFACT_CATALOG.md` (generated): look, palettes, characters, every item's art and caption
- `docs/UX_UI.md`: screens, motion, settings, goals, the per-chapter UX/art review
- `docs/COOP_DESIGN_SPEC.md`: networking, authority, two-phone minis
- `docs/LEVEL_DESIGN_KIT.md`: chunks, legend, level recipe, level list
- `docs/QA_REPORT.md`: full-campaign playthrough + reachability checklist for every item and secret (generated)

## Tests and tools (Playwright WebKit, iPhone 16 Pro Max 956x440 and iPhone XR 896x414)
```bash
npx playwright install webkit     # once
node tests/campaign.mjs           # two phones play the whole game start to finish + all challenges -> tests/campaign-results.json
node tests/reach.mjs 7            # static reachability: every exit, artifact, keepsake, secret, gem -> tests/reach-results.json
node tests/keepsakes.mjs          # hub/level keepsake pickups, scene/mini keepsakes, album, map pips, heart colors
node tests/menus.mjs              # every menu on both phones, back always works, settings, transitions
node tests/chapter-review.mjs     # per-chapter review screenshots (start, mid, hub, boss)
node tests/online.mjs             # rooms, sync, level complete, billiards, reconnect
node tests/coop-direct.mjs        # WebRTC direct connect, ping badge, fallback to the server
node tests/coop-latency.mjs [url] [tag] [direct|server]
node tests/online-minis.mjs       # side games over the network
node tests/online-story.mjs       # story choices and two-phone scenes
node tests/online-companions.mjs  # Luna and the dogs online
node tests/minis.mjs [ids]        # every side game start to finish (practice)
node tests/mechanics.mjs          # jump/boost/toss heights, plates, crates, buttons, stomp, exit, pits
node tests/allstages.mjs          # builds every step, secret, challenge and screen
node tests/touch.mjs              # touch stick + buttons, no page scroll, portrait prompt
node tests/count-assets.mjs       # counts the art/audio assets
node tools/gen-docs.mjs           # regenerates BEAT_LIST, ARTIFACT_CATALOG, QA_REPORT
python3 tools/make-icons.py       # regenerates the "Always." app icons
```

## Layout
`server/` Node server · `public/` the game (plain ES modules, no build step) · `docs/` design docs · `tests/` Playwright tests · `tools/` generators · `screenshots/`.
