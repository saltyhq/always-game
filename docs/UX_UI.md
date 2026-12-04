# ALWAYS — UX / UI (phone-first, two phones)

## Targets
- iPhone 16 Pro Max (440×956 pt, landscape 956×440) and iPhone XR (414×896 pt, A12), opened from a Messages link in Safari.
- Landscape only. In portrait a full-screen "Turn your phone sideways" card shows the two heroes.

## Rendering and layout
- Low-res buffer about 184 px tall, scaled by an integer factor with smoothing off; width follows the aspect ratio, so wide phones see more world rather than letterboxing.
- Safe areas come from `env(safe-area-inset-*)` measured on a hidden `#safe` div and converted to game pixels. HUD, buttons and dialog stay inside the notch / Dynamic Island / home-indicator margins.
- No zoom, scroll or bounce: `user-scalable=no`, `touch-action:none`, `overscroll-behavior:none`, a fixed body, and `preventDefault` on touch. Verified in Playwright: page scroll stays at 0,0.
- Add to Home Screen: manifest (fullscreen, landscape), apple-touch-icon, status-bar style. The title screen shows an iOS tip.
- Text is pre-rendered per string into a cache (outlined pixel text was the biggest frame cost). Desktop WebKit measures about 0.4 ms per frame for tick and render, leaving lots of headroom for the A12.

## Controls (in levels)
- **Left 45% of the screen:** floating thumbstick that appears where your thumb lands.
- **Right:** big **A** (jump) and **B** (act: punch / toss / talk), sized to about 34 pt. You can slide your thumb between A and B.
- **Pause:** top-right. Online, the game keeps running while paused (it's shared).
- **SW** (swap hero) appears only in practice mode.
- Keyboard fallback for desktop testing: arrows/WASD, Space, X, C, Esc.

## Side game controls
Every side game uses whole-screen taps or big zones, never the thumbstick: tap anywhere (tug, duet, roof jump), hold a drifting circle (Hold On), four big ingredient buttons along the bottom (Kitchen), left/right halves to steer or two big LEFT/RIGHT buttons to navigate (Night Drive). Each side game opens with a card explaining the rules. Both players tap to READY, then a 3-2-1 countdown starts.

## Screens
Title → Play Online (host) / Join with Code / Practice Alone → Lobby (room code, INVITE, SWAP HEROES, START) → Hub map (8 chapter nodes, a scrollable step list, extras) → step (cutscene / level / boss / side game) → Results → next. Also: Join keypad, Journal (artifacts and lore), Pause, Credits, rotate prompt, toasts, and the boss HUD.

## Online flow
1. Phone A taps **PLAY ONLINE** and gets a sticky 4-letter room code.
2. Tapping **INVITE** opens the iOS share sheet (Messages). The fallback copies the link `…/?room=CODE`. The link preview card shows "Join my room CODE in Always".
3. Phone B taps the link and auto-joins. The lobby shows FRIEND, and the host taps **START!**
4. If either phone drops, it auto-reconnects. The host's world keeps running, and the guest gets a full scene resync on return.
5. A ping dot in the corner shows connection quality.

## Accessibility and comfort
High-contrast outlined text. Cutscenes advance on tap, and SKIP is at the bottom-right. Music and SFX toggles are in Pause. No timed fails in side games: a missed challenge still continues the story.
