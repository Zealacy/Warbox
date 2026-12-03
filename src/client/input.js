// Mouse, touch and keyboard. Left-drag pans, click selects, right-click orders, wheel zooms,
// Shift+drag box-selects. On touch screens a tap on the ground orders the selected squads.
export class Input {
  constructor(canvas, game) {
    this.c = canvas; this.game = game;
    this.down = null; this.pointers = new Map(); this.keys = new Set(); this.pinch = null;
    const on = (t, type, fn, o) => { t.addEventListener(type, fn, o); this.off.push(() => t.removeEventListener(type, fn, o)); };
    this.off = [];
    on(canvas, 'pointerdown', e => this.onDown(e));
    on(window, 'pointermove', e => this.onMove(e));
    on(window, 'pointerup', e => this.onUp(e));
    on(window, 'pointercancel', e => this.onUp(e, true));
    on(canvas, 'wheel', e => { e.preventDefault(); this.game.renderer.zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
    on(canvas, 'contextmenu', e => e.preventDefault());
    on(canvas, 'dblclick', e => this.game.doubleClick(e.offsetX, e.offsetY));
    on(window, 'keydown', e => this.onKey(e, true));
    on(window, 'keyup', e => this.onKey(e, false));
    on(window, 'blur', () => this.keys.clear());
  }
  detach() { for (const f of this.off) f(); this.off = []; }

  pos(e) { const r = this.c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }

  onDown(e) {
    this.c.setPointerCapture?.(e.pointerId);
    const [x, y] = this.pos(e);
    this.pointers.set(e.pointerId, { x, y });
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
      this.down = null; return;
    }
    if (e.button === 2) { this.game.orderAt(x, y, e.ctrlKey || e.altKey ? 'move' : 'attack'); return; }
    if (e.button !== 0) { this.down = { x, y, mode: 'pan', lx: x, ly: y, touch: e.pointerType === 'touch' }; return; }
    this.down = { x, y, lx: x, ly: y, mode: null, shift: e.shiftKey, touch: e.pointerType === 'touch', t: performance.now() };
  }

  onMove(e) {
    if (!this.pointers.has(e.pointerId)) { const [x, y] = this.pos(e); this.game.hover(x, y); return; }
    const [x, y] = this.pos(e);
    this.pointers.set(e.pointerId, { x, y });
    if (this.pinch && this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      this.game.renderer.zoomAt(cx, cy, d / this.pinch.d);
      this.game.renderer.pan(cx - this.pinch.cx, cy - this.pinch.cy);
      this.pinch = { d, cx, cy }; return;
    }
    const d = this.down; if (!d) return;
    if (!d.mode && Math.hypot(x - d.x, y - d.y) > (d.touch ? 10 : 6)) d.mode = d.shift ? 'box' : 'pan';
    if (d.mode === 'pan') { this.game.renderer.pan(x - d.lx, y - d.ly); this.game.cameraMoved(); }
    if (d.mode === 'box') this.game.ui.box = { x0: d.x, y0: d.y, x1: x, y1: y };
    d.lx = x; d.ly = y;
  }

  onUp(e, cancel) {
    this.pointers.delete(e.pointerId);
    if (this.pointers.size < 2) this.pinch = null;
    const d = this.down; this.down = null;
    if (!d || cancel) { this.game.ui.box = null; return; }
    const [x, y] = this.pos(e);
    if (d.mode === 'box') { this.game.boxSelect(d.x, d.y, x, y, true); this.game.ui.box = null; return; }
    if (d.mode) return;
    this.game.click(x, y, d.shift, d.touch);
  }

  onKey(e, isDown) {
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
    const k = e.key.toLowerCase();
    if (isDown) {
      if (!e.ctrlKey && !e.metaKey) this.keys.add(k);
      if (this.game.onKey(e, k)) e.preventDefault();
    } else this.keys.delete(k);
  }

  // continuous keyboard panning, called every frame
  tick(dt) {
    const k = this.keys, sp = 700 * dt;
    let dx = 0, dy = 0;
    if (k.has('arrowleft') || k.has('a')) dx += sp;
    if (k.has('arrowright') || k.has('d')) dx -= sp;
    if (k.has('arrowup') || k.has('w')) dy += sp;
    if (k.has('arrowdown') || k.has('s')) dy -= sp;
    if (dx || dy) { this.game.renderer.pan(dx, dy); this.game.cameraMoved(); }
  }
}
