// Keyboard + multi-touch input. Touch: floating stick on the left, big A/B buttons on the right.
export const Input = {
  keys: new Set(), pressedKeys: new Set(), pointers: new Map(), skipZone: null, skipPtrs: new Set(), taps: [], downs: [], aims: [], padMode: false,
  layout: { buttons: [], stickZone: 0.45 }, stick: null, toGame: (x, y) => [x, y], btnDown: {}, btnPressed: {},
  anyTouch: false, lastTouchTime: 0, onFirstGesture: null, gestured: false,
  init(canvas) {
    const kd = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
      if (!this.keys.has(e.code)) this.pressedKeys.add(e.code);
      this.keys.add(e.code); this.gesture();
    };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); this.pointers.clear(); this.skipPtrs.clear(); this.btnDown = {}; this.stick = null; });
    const opts = { passive: false };
    const start = (e) => {
      e.preventDefault(); this.anyTouch = true; this.lastTouchTime = performance.now(); this.gesture();
      for (const t of e.changedTouches) this.pdown(t.identifier, t.clientX, t.clientY);
    };
    const move = (e) => { e.preventDefault(); for (const t of e.changedTouches) this.pmove(t.identifier, t.clientX, t.clientY); };
    const end = (e) => { e.preventDefault(); for (const t of e.changedTouches) this.pup(t.identifier, t.clientX, t.clientY); this.gesture(); };
    canvas.addEventListener('touchstart', start, opts); canvas.addEventListener('touchmove', move, opts);
    canvas.addEventListener('touchend', end, opts); canvas.addEventListener('touchcancel', end, opts);
    canvas.addEventListener('mousedown', (e) => { if (performance.now() - this.lastTouchTime < 800) return; this.pdown('m', e.clientX, e.clientY); this.gesture(); });
    window.addEventListener('mousemove', (e) => { if (this.pointers.has('m') || this.skipPtrs.has('m')) this.pmove('m', e.clientX, e.clientY); });
    window.addEventListener('mouseup', (e) => { if (this.pointers.has('m') || this.skipPtrs.has('m')) this.pup('m', e.clientX, e.clientY); });
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    document.addEventListener('dblclick', (e) => e.preventDefault());
    document.addEventListener('touchmove', (e) => e.preventDefault(), opts);
  },
  gesture() { if (!this.gestured) { this.gestured = true; } if (this.onFirstGesture) this.onFirstGesture(); },
  hitButton(x, y) {
    for (const b of this.layout.buttons) { const dx = x - b.x, dy = y - b.y; if (dx * dx + dy * dy <= (b.r * 1.35) * (b.r * 1.35)) return b.id; }
    return null;
  },
  pdown(id, cx, cy) {
    const [x, y] = this.toGame(cx, cy);
    { const z = this.skipZone; if (z && x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) { this.skipPtrs.add(id); return; } } // HOLD TO SKIP corner: never reaches the mini
    const p = { x, y, sx: x, sy: y, t0: performance.now(), role: 'ui', cx, cy };
    if (this.padMode && !this.overlay) {
      const b = this.hitButton(x, y);
      if (b) { p.role = b; this.btnDown[b] = (this.btnDown[b] || 0) + 1; this.btnPressed[b] = true; }
      else if (x < this.layout.W * this.layout.stickZone) { p.role = 'stick'; this.stick = { id, ox: x, oy: y, x, y }; }
    }
    this.pointers.set(id, p); this.downs.push({ id, x, y }); if (this.downs.length > 8) this.downs.shift();
    if (this.padMode && !this.overlay && p.role === 'ui') { this.aims.push({ id, x, y }); if (this.aims.length > 6) this.aims.shift(); } // free taps in levels: boss guns aim here
  },
  pmove(id, cx, cy) {
    if (this.skipPtrs.has(id)) { const [x, y] = this.toGame(cx, cy), z = this.skipZone; if (!z || x < z.x - 10 || x > z.x + z.w + 10 || y < z.y - 10 || y > z.y + z.h + 10) this.skipPtrs.delete(id); return; } // sliding off lets go
    const p = this.pointers.get(id); if (!p) return; const [x, y] = this.toGame(cx, cy); p.x = x; p.y = y; p.cx = cx; p.cy = cy;
    if (p.role === 'stick' && this.stick) { this.stick.x = x; this.stick.y = y; const R = this.layout.stickR || 20; const dx = x - this.stick.ox, dy = y - this.stick.oy, d = Math.hypot(dx, dy); if (d > R * 1.6) { this.stick.ox = x - dx / d * R * 1.6; this.stick.oy = y - dy / d * R * 1.6; } }
    else if (this.padMode && (p.role === 'A' || p.role === 'B')) { // allow sliding between A and B
      const b = this.hitButton(x, y); if (b && b !== p.role && (b === 'A' || b === 'B')) { this.btnDown[p.role]--; p.role = b; this.btnDown[b] = (this.btnDown[b] || 0) + 1; this.btnPressed[b] = true; }
    }
  },
  pup(id, cx, cy) {
    if (this.skipPtrs.delete(id)) return;
    const p = this.pointers.get(id); if (!p) return; this.pointers.delete(id);
    if (p.role === 'stick') this.stick = null;
    else if (p.role !== 'ui') this.btnDown[p.role] = Math.max(0, (this.btnDown[p.role] || 1) - 1);
    if (p.role === 'ui' || p.role === 'pause') { const moved = Math.hypot(p.x - p.sx, p.y - p.sy); if (moved < 14 && performance.now() - p.t0 < 900) this.taps.push({ x: p.x, y: p.y, role: p.role }); }
    if (p.role === 'ui') this.lastRelease = { x: p.x, y: p.y, sx: p.sx, sy: p.sy };
  },
  skipHeld() { return this.skipPtrs.size > 0 || this.keys.has('KeyQ'); }, // Q: desktop + tests
  consumeTaps() { const t = this.taps; this.taps = []; return t; },
  keyPressed(...codes) { for (const c of codes) if (this.pressedKeys.has(c)) { return true; } return false; },
  endFrame() { this.pressedKeys.clear(); this.btnPressed = {}; },
  // platformer input for a keyboard scheme: 'any' | 'p1' | 'p2'
  pad(scheme, useTouch) {
    const k = this.keys, kp = this.pressedKeys;
    let l = false, r = false, u = false, d = false, j = false, jp = false, a = false, ap = false, sw = false;
    const K = (c) => k.has(c), KP = (c) => kp.has(c);
    if (scheme === 'any' || scheme === 'p1') {
      const wasd = scheme === 'p1';
      l = l || K('KeyA') || (!wasd && K('ArrowLeft')); r = r || K('KeyD') || (!wasd && K('ArrowRight'));
      u = u || K('KeyW') || (!wasd && K('ArrowUp')); d = d || K('KeyS') || (!wasd && K('ArrowDown'));
      const jk = wasd ? ['KeyF', 'Space'] : ['Space', 'KeyZ', 'KeyK'];
      const ak = wasd ? ['KeyG', 'KeyE'] : ['KeyX', 'KeyJ', 'ShiftLeft', 'ShiftRight'];
      j = j || jk.some(K); jp = jp || jk.some(KP); a = a || ak.some(K); ap = ap || ak.some(KP);
      if (!wasd) { if (K('KeyW')) { u = true; } if (KP('KeyW') && scheme === 'any') { } }
      sw = sw || KP('KeyC') || KP('Tab');
    }
    if (scheme === 'p2') {
      l = K('ArrowLeft'); r = K('ArrowRight'); u = K('ArrowUp'); d = K('ArrowDown');
      j = K('KeyL') || K('Period') || K('Numpad0'); jp = KP('KeyL') || KP('Period') || KP('Numpad0');
      a = K('KeyK') || K('Comma') || K('NumpadDecimal'); ap = KP('KeyK') || KP('Comma') || KP('NumpadDecimal');
    }
    if (useTouch) {
      if (this.stick) { const dx = this.stick.x - this.stick.ox, dy = this.stick.y - this.stick.oy, dz = (this.layout.stickR || 20) * 0.3; if (dx < -dz) l = true; if (dx > dz) r = true; if (dy < -dz * 1.6) u = true; if (dy > dz * 1.6) d = true; }
      if (this.btnDown.A > 0) j = true; if (this.btnPressed.A) jp = true;
      if (this.btnDown.B > 0) a = true; if (this.btnPressed.B) ap = true;
      if (this.btnPressed.SW) sw = true;
    }
    return { l, r, u, d, j, jp, a, ap, sw };
  },
};
