# SIDE BY SIDE: UX/UI (phone-first)

Target devices: **iPhone 16 Pro Max** (440x956 pt, Jim) and **iPhone XR** (414x896 pt, A12, Jim's dad, often opening the link from Messages). Desktop keyboard comes second.

## Orientation and screen
- Phones play in landscape. In portrait, the game shows a pixel-art "turn your phone" card with both characters, while the lobby keeps running underneath.
- Full bleed: `viewport-fit=cover` so the art reaches under the notch and Dynamic Island. HUD and controls sit inside `env(safe-area-inset-*)`, which a probe element measures at runtime.
- Crisp pixels: the game renders to a low-res buffer about 180 to 200 px tall. The integer scale is chosen from the device-pixel height, and the buffer width follows the screen's aspect ratio, so there are no letterbox bars and no blurry scaling.
- iOS hardening: `user-scalable=no`, `touch-action:none`, `overscroll-behavior:none`, a `position:fixed` body, and `preventDefault` on touchmove and gesture events. Together these block pinch zoom, double-tap zoom, rubber-band bounce and text selection. A `-webkit-touch-callout:none` rule removes long-press menus.
- Add to Home Screen: a manifest with `display: fullscreen` and landscape orientation, `apple-mobile-web-app-capable`, a black-translucent status bar, and generated pixel icons. In mobile Safari the title screen shows a one-line tip: "Tip: Share > Add to Home Screen for full-screen."

## Touch controls (in game)
- **Left thumb:** a floating joystick that appears wherever the thumb lands in the left 45% of the screen. Horizontal movement uses a dead zone. Up and down drive ladders and dropping through bridges.
- **Right thumb:** a big **A (JUMP)** button in the bottom-right corner and **B (ACT)** up and to its left, about 64 to 76 pt each, with generous hit areas beyond the drawn circles. In solo mode a small **SWAP** button sits above them.
- **Pause** button in the top-right, inside the safe area.
- Controls are drawn in the game's own pixel style: chunky outlines, and they glow when pressed. They sit at 60% opacity so they never hide the action.
- Multi-touch: each finger is tracked by its identifier, so you can run and jump at the same time and slide a finger between A and B.

## HUD
- Top-left: each player's pixel **hearts** with a small face icon, then the **gem counter** (a blue gem and a number), matching the reference.
- Top-centre: the level name, which fades in and out on level start.
- Friend indicator: an arrow with the friend's face at the screen edge when they are off-screen (online).
- Connection pip: a green, yellow or red dot showing ping, next to Pause.

## Menus and lobby (tap-first)
- Every menu item is a big pixel plank button (at least 44 pt tall) that responds on touch-up, with a press animation and sound.
- **Title:** animated parallax scene, logo, PLAY ONLINE, PLAY ON ONE PHONE (solo with swap), LOCAL 2P (keyboard), CONTINUE.
- **Online lobby:**
  - The host taps PLAY ONLINE, and a room code appears in big letters with an **INVITE** button. INVITE calls `navigator.share()` with a ready message and link ("Join my game in Always! <link>"), which opens the iOS share sheet so Messages is one tap away. Where share isn't available, it copies the link and shows "Link copied!"
  - The guest taps the link in Messages and lands directly in the room: no typing, no sign-in. A JOIN WITH CODE option is a fallback (with a large letter keypad drawn in-game).
  - Both players appear on a little stage. Each picks MILO or JUNO by tapping the character, and the host starts once both are READY.
  - The room code sticks per host, so the same link works again next time. If someone disconnects, the game keeps running with their character waiting, and rejoining from the same link drops them right back in.
- **Chapter map:** a scroll of chapters as pixel cards, with locked chapters dimmed. Tap a chapter to see its steps. Only the host can pick, and the guest sees the host's choice.
- **Cutscenes:** dialogue boxes with portraits and typewriter text. Tapping anywhere advances the text. Either player can tap, and the host decides.
- **Pause:** resume, music on/off, SFX on/off, chapter map, leave room.

## Mini-game UX
- **Billiards:** on your turn, drag anywhere on the table to pull back like a slingshot. A dotted aim line with a ghost ball and a power bar shows the shot, and releasing shoots. On desktop: left and right to aim, hold Space for power. The other player watches the shot play out. A turn banner shows whose shot it is.
- **Ping pong:** your paddle follows your finger vertically anywhere on your half (no joystick needed). On desktop: up and down.

## Feedback
- Screen shake on boss hits, hit-stop on stomps, dust on landing, sparkles on gems, haptics through `navigator.vibrate` where supported (not on iOS).
- Audio unlocks on the first tap ("Tap to start" on the title).

## Accessibility and comfort
- High-contrast outlines on characters and hazards.
- Lots of checkpoints and no game over.
- The game never needs fast reflexes from both players at the same instant except on bosses, and in solo mode plates stay latched for longer.
