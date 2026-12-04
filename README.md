# ALWAYS

A two-player online co-op campaign platformer for two phones. Sarah and James meet at 27 in a parking lot by a walking path next to a police station: 9-ball at Shooters, a buzzed walk back, stars, a hazy front step, then a first real date at the Brewhaha comedy club, New Orleans, a freezing Vermont cabin, and a whole life as friends. 8 chapters, 24 levels, 6 bosses, 13 two-phone side games.

## Run it
```bash
npm install
npm start                      # or: node server/server.js
# Listens on process.env.PORT, or 8787. http://localhost:8787
```
- **Same Wi-Fi:** open `http://<computer-LAN-IP>:8787` on both phones. One taps PLAY ONLINE → INVITE; the other opens the link.
- **Over the internet (no account):** in a second terminal run `cloudflared tunnel --url http://localhost:8787`. It prints a `https://….trycloudflare.com` link; share that link. This needs outbound port 7844, which the build box blocks.
- **Permanent hosting:** any Node host with WebSockets (Render, Fly.io, Railway, a VPS). Start command `node server/server.js`; the port comes from `PORT`.

## How to play
1. Phone A: **PLAY ONLINE** → **INVITE** (share sheet → Messages).
2. Phone B: tap the link → it auto-joins.
3. Phone A: **START!** Then pick a chapter on the map.
Practice Alone gives you an AI partner.

## Tests (Playwright WebKit)
```bash
npx playwright install webkit   # once
node tests/online.mjs           # two phones: rooms, sync, level complete, billiards, reconnect
node tests/online-minis.mjs     # two phones: side games over the network
node tests/online-story.mjs     # two phones: story choices, Brewhaha, violin, old camera, fire
node tests/story-shots.mjs      # story screenshots (act1,brew,nola,vt) into screenshots/story-*.png
node tests/minis.mjs            # every side game start to finish (practice mode)
node tests/mechanics.mjs        # jump/boost/toss heights, plates, crates, buttons, stomp, exit, pits
node tests/allstages.mjs        # builds every step, secret, challenge and screen
node tests/reach.mjs 7          # static reachability of every exit
node tests/touch.mjs            # touch stick + A button, no page scroll, portrait prompt
node tests/screenshots.mjs      # named screenshots into screenshots/
```

## Layout
`server/` Node server · `public/` the game (plain ES modules, no build step) · `docs/` design docs · `tests/` Playwright tests and tools · `screenshots/`.
