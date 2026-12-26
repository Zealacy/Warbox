// The in-match client: owns the renderer, input, HUD and selection, and talks to a session
// (local single player or networked lockstep). It never changes the simulation directly; it sends commands.
import { makeRenderer, tooSlow } from '../render3d/look.js';
import { Input } from './input.js';
import { Hud } from '../ui/hud.js';
import { hostile } from '../sim/units.js';
import { ROLES } from '../config.js';

const NULL_HUD = { update() {}, events() {}, selectionChanged() {}, hover() {}, cameraMoved() {}, onKey() { return false; }, openMenu() {}, pauseChanged() {}, destroy() {}, closeModal() {} };

export class Game {
  constructor({ canvas, hudRoot, session, colorOf, audio, onExit, options = {} }) {
    this.canvas = canvas; this.session = session; this.audio = audio; this.onExit = onExit; this.options = options;
    this.colorOf = colorOf; this.attract = !!options.attract;
    this.setBoard(options.graphics);
    this.ui = { selected: new Set(), region: -1, hoverRegion: -1, box: null, marker: null, me: this.attract ? -1 : this.me };
    this.input = this.attract ? null : new Input(canvas, this);
    this.hud = this.attract ? NULL_HUD : new Hud(hudRoot, this);
    this.running = false; this.last = 0;
    this.onResize = () => { this.renderer.resize(); };
    window.addEventListener('resize', this.onResize);
    const N = this.state.nations[this.me];
    const home = N && (N.capital >= 0 ? this.state.map.regions[N.capital] : null);
    if (home && !options.overview) { this.renderer.cam.zoom = Math.max(this.renderer.cam.zoom, 1.05); this.renderer.centerOn(home.cx, home.cy + 2); }
    if (this.attract) { this.renderer.cam.zoom *= 1.9; this.drift = { x: this.state.map.w / 2, y: this.state.map.h / 2, t: 0 }; }
  }

  get state() { return this.session.state; }
  get me() { return this.session.me; }

  // how the board is drawn; it can change in the middle of a match
  setBoard(graphics) {
    const old = this.renderer, cam = old && { ...old.cam }, pad = old && old.pad; this.options.graphics = graphics;
    const r = this.renderer = makeRenderer(this.canvas, graphics); r.setMap(this.state.map, this.colorOf);
    r.shakeOn = this.options.shake !== false; r.bannerShape = (this.options.looks && this.options.looks.banner) || 'swallow'; r.bannerOwner = this.attract ? -1 : this.me;
    if (old) { if (pad) r.pad = pad; Object.assign(r.cam, cam); r.clampCam(); this.hud.miniDirty = true; this.hud.miniPlate = false; }
  }

  start() {
    this.running = true; this.last = performance.now();
    const loop = now => {
      if (!this.running) return;
      const dt = Math.max(0, Math.min(100, now - this.last)); this.last = now;
      this.frame(dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  stop() { this.running = false; if (this.film) this.film.close(); window.removeEventListener('resize', this.onResize); this.hud.destroy(); if (this.input) this.input.detach(); }

  frame(dt) {
    if (this.film) { this.film.frame(dt); return; }   // the opening film: the battle behind it stands still
    if (this.renderer.hopeless) { tooSlow(); this.setBoard(this.options.graphics); } else if (this.renderer.lost) this.setBoard(this.options.graphics);
    if (this.input) this.input.tick(dt / 1000);
    if (this.drift) this.driftCamera(dt);
    if (this.onFrame) this.onFrame();
    const events = this.session.update(dt);
    const st = this.state;
    if (events.length) {
      this.renderer.effects(st, events);
      if (this.audio) this.audio.events(events, this);
      this.hud.events(events);
    }
    if (this.ui.selected.size) for (const id of this.ui.selected) if (!st._sq || !st._sq.has(id)) this.ui.selected.delete(id);
    this.renderer.render(st, this.session.alpha(), this.ui, dt / 1000);
    if (this.audio && this.renderer.sounds) { this.audio.toys(this.renderer.sounds, this); this.renderer.sounds.length = 0; }
    this.hud.update(dt);
    if (this.audio) this.audio.tick(st, this);
  }

  send(cmd) { this.session.send(cmd); }

  // Title-screen camera: glide towards wherever the fighting is.
  driftCamera(dt) {
    const d = this.drift, st = this.state;
    if ((d.t -= dt) <= 0) {
      d.t = 6000;
      const f = st.squads.filter(q => q.st === 'fight');
      const pick = f.length ? f[Math.floor(Math.random() * f.length)] : st.squads[Math.floor(Math.random() * st.squads.length)];
      if (pick) { d.x = pick.x; d.y = pick.y; }
    }
    const c = this.renderer.cam, k = Math.min(1, dt / 2600);
    this.renderer.centerOn(c.x + (d.x - c.x) * k, c.y + (d.y - c.y) * k);
  }

  // ------------------------------------------------ picking
  // The plane drawn at a point on screen (in the air it is drawn above the place it is over), ours or not.
  planeAt(x, y, wanted = () => true) {
    const r = this.renderer; let best = null, bd = Math.max(15, 0.85 * r.ppt) ** 2;
    for (const q of this.state.squads) {
      if (!q.air || !q._m.length || !wanted(q)) continue;
      const [sx, sy] = r.planeSpot(this.state, q), d = ((sx - x) ** 2 + (sy - y) ** 2) * (q.st === 'park' ? 2 : 1);
      if (d < bd) { bd = d; best = q; }
    }
    return best;
  }
  squadAt(x, y) {
    const r = this.renderer, mine = this.planeAt(x, y, q => q.n === this.me);
    if (mine) return mine.id;
    for (const b of (r.banners || []).slice().reverse()) { const s = Math.max(0.6, b.s || 1); if (x >= b.x - 5 * s && x <= b.x + 29 * s && y >= b.y - 30 * s && y <= b.y + 10 * s) return b.id; }
    const [wx, wy] = r.toWorld(x, y);
    let best = null, bd = 0.75 * 0.75;
    for (const s of this.state.soldiers) {
      if (ROLES[s.role].air) continue;
      let d = (s.x - wx) ** 2 + (s.y - 0.4 - wy) ** 2;
      if (s.ab) d *= 0.6;   // a hull is a bigger thing to hit than a man
      if (d < bd || (best && d === bd && s.n === this.me)) { bd = d; best = s; }
    }
    return best ? best.sq : null;
  }
  regionAt(x, y) {
    const [wx, wy] = this.renderer.toWorld(x, y), m = this.state.map;
    const xi = Math.floor(wx), yi = Math.floor(wy);
    if (xi < 0 || yi < 0 || xi >= m.w || yi >= m.h) return -1;
    return m.region[yi * m.w + xi];
  }
  // What warships and planes can be sent at, at a point on screen: an enemy squad, ship or (for planes) plane in the air,
  // or for warships a boat of ours waiting to sail or at sea. Planes pointed at the middle of an enemy town get the town,
  // even when a squad's flag hangs in front of it.
  targetAt(x, y) {
    const ships = this.mine('ship').length, planes = this.mine('air').length; if (!ships && !planes) return null;
    const foe = n => hostile(this.state, this.me, n), up = planes && this.planeAt(x, y, o => o.st !== 'park' && foe(o.n));
    if (up) return { q: up, mode: 'attack' };
    if (this.only('air')) {
      const [wx, wy] = this.renderer.toWorld(x, y), T = this.state.regions[this.regionAt(x, y)], M = T && T.owner > 0 && foe(T.owner) && this.state.map.regions[T.id];
      if (M && (M.cx - wx) ** 2 + (M.cy - wy) ** 2 < 1) return { q: { x: M.cx, y: M.cy }, mode: 'attack' };
    }
    const id = this.squadAt(x, y), q = id === null ? null : this.state._sq.get(id);
    if (!q || q.air) return null;
    if (foe(q.n)) return { q, mode: 'attack' };
    return ships && !q.ship && (q.ab || q.order.sea) && q.n === this.me ? { q, mode: 'escort' } : null;
  }
  // the selected squads of ours that are ships ('ship') or planes ('air')
  mine(what) { return [...this.ui.selected].map(id => this.mySquad(id)).filter(q => q && q[what]); }
  only(what) { return this.ui.selected.size > 0 && this.mine(what).length === this.ui.selected.size; }
  mySquad(id) { const sq = this.state._sq && this.state._sq.get(id); return sq && sq.n === this.me && !sq.militia ? sq : null; }

  // ------------------------------------------------ input callbacks
  click(x, y, shift, touch) {
    const id = this.squadAt(x, y);
    if (id !== null) {
      const sq = this.mySquad(id);
      // on touch screens a tap on a troop boat sends the selected ships to escort it
      if (sq && touch && !sq.ship && !sq.air && this.only('ship') && this.targetAt(x, y)) { this.orderAt(x, y, 'attack'); return; }
      if (sq) {
        if (shift) { if (this.ui.selected.has(id)) this.ui.selected.delete(id); else this.ui.selected.add(id); }
        else { this.ui.selected.clear(); this.ui.selected.add(id); }
        this.ui.region = -1; this.hud.selectionChanged(); this.audio && this.audio.ui('select');
        return;
      }
    }
    if (touch && this.ui.selected.size) { this.orderAt(x, y, 'attack'); return; }
    const r = this.regionAt(x, y);
    if (!shift) this.ui.selected.clear();
    this.ui.region = r >= 0 && this.state.mode !== 'battle' ? r : -1;
    this.hud.selectionChanged();
    if (this.ui.region >= 0 && this.audio) this.audio.ui('tap');
  }
  doubleClick(x, y) {
    const id = this.squadAt(x, y), sq = id !== null && this.mySquad(id);
    if (!sq) return;
    if (sq.air) { for (const o of this.state.squads) if (o.air && this.mySquad(o.id) && this.inView(o)) this.ui.selected.add(o.id); }   // planes have no flags
    else for (const b of this.renderer.banners || []) { const o = this.mySquad(b.id); if (o && o.role === sq.role) this.ui.selected.add(o.id); }
    this.hud.selectionChanged();
  }
  inView(sq) { const r = this.renderer, [sx, sy] = r.toScreen(sq.x, sq.y); return sx > 0 && sy > 0 && sx < r.w && sy < r.h; }
  boxSelect(x0, y0, x1, y1, additive) {
    if (!additive) this.ui.selected.clear();
    const lx = Math.min(x0, x1), hx = Math.max(x0, x1), ly = Math.min(y0, y1), hy = Math.max(y0, y1);
    const caught = this.state.squads.filter(sq => {
      if (sq.n !== this.me || sq.militia) return false;
      const [sx, sy] = sq.air ? this.renderer.planeSpot(this.state, sq) : this.renderer.toScreen(sq.x, sq.y);
      return sx >= lx && sx <= hx && sy >= ly && sy <= hy;
    }), others = caught.some(sq => !sq.air);   // a box round an army leaves the planes parked beside it where they are
    for (const sq of caught) if (!sq.air || !others) this.ui.selected.add(sq.id);
    this.ui.region = -1; this.hud.selectionChanged();
  }
  orderAt(x, y, mode) {
    if (!this.ui.selected.size) {
      const r = this.regionAt(x, y);
      if (r >= 0 && this.state.mode !== 'battle') { this.ui.region = r; this.hud.selectionChanged(); }
      return;
    }
    const [wx, wy] = this.renderer.toWorld(x, y), on = mode === 'attack' ? this.targetAt(x, y) : null;
    this.send({ type: 'order', squads: [...this.ui.selected], x: +wx.toFixed(2), y: +wy.toFixed(2), mode: on ? on.mode : mode, ...(on && on.q.id !== undefined ? { target: on.q.id } : {}) });
    this.ui.marker = { x: on ? on.q.x : wx, y: on ? on.q.y : wy, t: this.renderer.time, col: on ? (on.mode === 'escort' ? '#8ee0a8' : '#ff7a62') : mode === 'move' ? '#9fd3ff' : '#ffd24a' };
    this.audio && this.audio.ui('order');
  }
  hover(x, y) { this.ui.hoverRegion = this.regionAt(x, y); this.hud.hover(x, y); }
  cameraMoved() { this.hud.cameraMoved(); }

  // the whole army, every ship ('ship') or every plane ('air'); or the planes of one Airfield
  selectAll(what = 'army', home = -1) {
    this.ui.selected.clear();
    for (const sq of this.state.squads) if (sq.n === this.me && !sq.militia && (sq.ship ? 'ship' : sq.air ? 'air' : 'army') === what && (home < 0 || sq.home === home)) this.ui.selected.add(sq.id);
    this.ui.region = -1; this.hud.selectionChanged();
  }
  hold() { if (this.ui.selected.size) this.send({ type: 'order', squads: [...this.ui.selected], x: 0, y: 0, mode: 'hold' }); }

  onKey(e, k) {
    if (this.hud.onKey(e, k)) return true;
    if (k === 'escape') {
      if (this.ui.selected.size || this.ui.region >= 0) { this.ui.selected.clear(); this.ui.region = -1; this.hud.selectionChanged(); return true; }
      this.hud.openMenu(); return true;
    }
    if (k === 'q') { this.selectAll(); return true; }
    if (k === 'v') { this.selectAll('ship'); return true; }
    if (k === 'x') { this.selectAll('air'); return true; }
    if (k === 'h') { this.hold(); return true; }
    if (k === 'tab') {
      const mine = this.state.squads.filter(sq => sq.n === this.me && !sq.militia && !sq.air);
      if (!mine.length) return true;
      const cur = [...this.ui.selected][0], i = mine.findIndex(s => s.id === cur);
      const sq = mine[(i + 1) % mine.length];
      this.ui.selected.clear(); this.ui.selected.add(sq.id); this.ui.region = -1;
      this.renderer.centerOn(sq.x, sq.y); this.hud.selectionChanged(); return true;
    }
    if (k === ' ' && this.session.canPause) { this.session.paused = !this.session.paused; this.hud.pauseChanged(); return true; }
    return false;
  }
}
