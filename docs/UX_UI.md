# Always. - UX / UI (phone-first, two phones)

## Targets
- iPhone 16 Pro Max (440×956 pt, landscape 956×440) and iPhone XR (414×896 pt, A12), opened from a Messages link in Safari.
- Landscape only. In portrait a full-screen "Turn your phone sideways" card shows the two heroes.

## Rendering and layout
- Low-res buffer about 184 px tall, scaled by an integer factor with smoothing off; width follows the aspect ratio, so wide phones see more world rather than letterboxing.
- Safe areas come from `env(safe-area-inset-*)` measured on a hidden `#safe` div and converted to game pixels. HUD, buttons and dialog stay inside the notch / Dynamic Island / home-indicator margins.
- No zoom, scroll or bounce: `user-scalable=no`, `touch-action:none`, `overscroll-behavior:none`, a fixed body, and `preventDefault` on touch. Verified in Playwright: page scroll stays at 0,0.
- Add to Home Screen: manifest (fullscreen, landscape, name/short_name "Always."), apple-touch-icon 180 px + 192/512 (maskable) + favicon, `apple-mobile-web-app-title` "Always.". The icon is the pixel wordmark "Always." over a sunset ledge (tools/make-icons.py). The title screen shows an iOS tip.
- Text is pre-rendered per string into a cache (outlined pixel text was the biggest frame cost). Desktop WebKit measures about 0.4 ms per frame for tick and render, leaving lots of headroom for the A12.

## Controls (in levels)
- **Left 45% of the screen:** floating thumbstick that appears where your thumb lands.
- **Right:** big **A** (jump) and **B** (act: punch / toss / talk), sized to about 34 pt. You can slide your thumb between A and B.
- **Pause:** top-right. Online, the game keeps running while paused (it's shared). Taps on the pause panel never leak into the thumbstick.
- **SW** (swap hero) appears only in practice mode.
- Keyboard fallback for desktop testing: arrows/WASD, Space, X, C, Esc.

## Side game controls
Every side game uses whole-screen taps or big zones, never the thumbstick: tap anywhere (tug, duet, roof jump), hold a drifting circle (Hold On), four big ingredient buttons along the bottom (Kitchen), left/right halves to steer or two big LEFT/RIGHT buttons to navigate (Night Drive). Each side game opens with a card explaining the rules. Both players tap to READY, then a 3-2-1 countdown starts.

## Screens and flow
Title (TAP TO START, then PLAY TOGETHER / JOIN WITH CODE / PLAY ALONE / SETTINGS / SAME WIFI? PLAY DIRECT) -> Lobby (room code on a paper ticket, INVITE, SWAP HEROES, START) -> **Chapter map** -> step (scene / level / hub / boss / mini) -> Results -> next step. Plus: Join keypad, Settings, Album, Pause (with Settings), Credits, rotate prompt, keepsake banner, boss HUD. 15 screens.

**Chapter map:** chapter nodes along a path (locked chapters greyed with a lock). The right panel is a scrapbook page: act, age, chapter title in its signature color, a progress bar, "x/y steps ~N min" and a star with keepsakes found/total. Below is a scrollable step list: the next step is highlighted, done steps have a check, locked ones a lock, and each row ends in **collectible pips** (gold = key artifact, cream = found, brown = missing). The GAMES tab lists replayable minis, challenges and secret rooms. Bottom row: ALBUM / GAMES-or-STORY / TITLE.

**Album:** one scrapbook spread per chapter plus a Keepsakes page. Polaroids with washi tape (gold tape = key artifact), missing items show as a dark polaroid with a "?". Tap one to flip it onto the right page: picture, name, KEY / KEEPSAKE / ARTIFACT, "Found: <step>" and its memory caption.

## Spartaints screens
- Shift board: neon sign, a chalkboard menu for the selected shift (blurb, stations with NEW ones in gold, dishes with real prices and NEW tags, best score, star goals), a shift list with star icons and locks, START SHIFT (host only), COOK TOGETHER ONLINE (practice), BACK.
- Kitchen: ticket rail on top (dish, customer, part icons, patience bar blue, then gold, then flashing red), score, stars and timer top right (walkouts in Endless), labelled crates and stations, cook bars with DONE / !! warnings, a big quip line in the middle, a tip line at the bottom for wrong taps ("Chop it on an empty board first.").
- Luna revive (Ch3+): a downed hero floats in an ice bubble; angel Luna flies over, her halo glows with a pulsing ring and a blinking "TAP LUNA!" label (the bubble says "Tap Luna to revive!"). Any tap on her works on either phone (hit radius 30 px, so a thumb is fine), V on desktop. After a revive she dims and shows "Luna rests Ns" for 14 s. First time per save, a one-line tip appears. In Ch1-2 she is an alive cat with no prompts: she just follows and pounces.
- One tap = walk + use; tap again to keep chopping/pouring. Tap targets are 20-30 game px (about 45-70 pt on an iPhone).

## Motion and feedback
- **Transitions:** page-turn slide (0.38 s, eased, with a shadow edge) between screens; 0.22 s crossfade when motion is reduced.
- **Buttons:** staggered pop-in (35 ms per button, outBack ease), squash + 2 px press, white flash on fire, light haptic tick. Tap targets get 5-6 px of forgiving padding (nearest button wins). Disabled buttons give a soft error sound + shake. A gold focus ring appears only for keyboard use.
- **Back always works:** every screen has a visible BACK/CLOSE/TITLE, and Escape/Backspace does the same on a keyboard. Verified in tests/menus.mjs on both phone sizes.
- **Pickups:** a keepsake gives a small sparkle, a chime, the HUD slot pops, and a banner slides in at the top right for 2.6 s ("Keepsake: Shooters Nine Ball"). It never pauses play. Artifacts use a short narrator line.

## Settings (saved per phone)
Music, Sound, Vibration, Motion (Full / Reduced, defaults to the OS reduce-motion preference: no page slide, smaller screen shake, no tipsy sway), Text speed (Normal / Fast / Instant).

## Readable goals (every level)
- **Title card (5 s):** level name, chapter, then a goal line: "Goal: reach the flag together" + "1 artifact + 2 keepsakes hidden". Hubs: "Explore! Find 3 keepsakes, then walk right". Bosses: "Goal: hit the glowing weak spots - together". Secret rooms and challenges have their own lines.
- Opening narration (tipsy walk, haze, boss intros) waits until the title card fades so the two never overlap.
- **Idle hint:** stand still for 6 s with the flag off screen, and a soft pulsing "FLAG" arrow appears at the screen edge.
- Online, an off-screen partner shows as a face icon at the screen edge.
- Mechanic signs sit right before each co-op mechanic's first use ("Too tall? Stand on your friend", "Friend on your head? Press ACT to toss!", "Hold the plate so your friend can pass.", "Heavy! Push it together.", "Split up! Your buttons open your friend's door").

## Per-chapter UX & art-direction review
Reviewed from screenshots of each chapter's first level (start + mid), hub and boss at 956x440 (screenshots/review-ch*.png, tests/chapter-review.mjs).

| Ch | Onboarding / new idea | Goal readability | Palette & landmarks | Review notes and fixes |
|---|---|---|---|---|
| 1 First Night | movement, jump, head-stand, tipsy walk; the billiards and stars minis teach tap play | title + goal; signs before each co-op verb | coral dusk; police station passed on the walk, Shooters | Narration covered the new goal line: now deferred. Goal split into two lines so it clears the HUD |
| 2 Cloud Nine | haze physics (floaty jumps) explained by narration | same | lilac haze; Puerta Vallarta | Looked identical to Ch6's navy night: added a lilac soft-light grade + haze wash on backgrounds |
| 3 The Big Easy | toss + rhythm minis (second line, busker, Raven) | how-to card per mini | apricot daylight; French Market, stadium, green streetcar | Hub Jackson Square has an NPC + landmark in view. New beats: the penalty banner sits mid-screen (the dialogue box covers the top), the bite's heart gag floats above James instead of in a corner, and the bar/violin scenes use a night grade to match "past midnight" |
| 4 Cold Cabin | snow tiles, cold minis (fire, too cold to sleep) | same | rust autumn to snow; the cabin | Warm-cold contrast kept; mild grade only |
| 5 Brooklyn Deli | heavy crates, moving day carry, dog sitting (unlocks dogs) | same | deli night, stairwell; Brooklyn Deli storefront | David fight: boss goal line names the weak spots |
| 6 Night Watch | split-button doors, chase mini, the loading-screen gag | same | deep police blue; precinct | Blue grade separates it from Ch2 |
| 7 The Fall | crumbling ground, revive under pressure | same | dusty brown, desaturated | Grade lowers saturation to match the story |
| 8 Separate Ways | two lanes / storm; long-distance duet | same | slate blue to dawn; the station | Widest levels (684 tiles): the idle flag arrow helps most here |
| 9 Life on the Road | road trip driver/navigator | same | sun gold desert to coast; diner, van, lighthouse | Hub The Diner Lot |
| 10 Overgrown | ruins + flood, cottage harvest | same | leaf green, re-greening; the cottage | Ending with Luna in the window |

Shared across chapters: hubs have no enemies, a centered NPC, the chapter landmark and three explore pockets. Every level has 2 explore pockets (loft / overlook / hollow) with keepsakes visible from the main path.

## Online flow
1. Phone A taps **PLAY TOGETHER** and gets a sticky 4-letter room code.
2. **INVITE** opens the iOS share sheet (Messages); the fallback copies `.../?room=CODE`. The link preview says "Join my room CODE in Always".
3. Phone B taps the link and auto-joins; the lobby shows FRIEND; the host taps **START!**
4. If a phone drops it auto-reconnects; the host keeps running, and the guest gets a full scene resync on return.
5. A ping dot shows connection quality.

## Accessibility and comfort
High-contrast outlined text; tap to advance scenes, SKIP at the bottom right; adjustable text speed; reduced motion; no fail states that block the story (a missed mini still continues); haptics can be turned off; hearts use shape plus fill (full / half / empty), not only color.
