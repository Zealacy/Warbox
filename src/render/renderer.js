// Draws the board, the territory, towns, every soldier, projectiles, effects and squad banners.
// Positions are interpolated between simulation ticks so movement is smooth at any frame rate.
import { NATION_COLORS, ROLES, TICK_RATE, BOATS, BLOCKADE } from '../config.js';
import { INK, CREAM, RUG, rgba, shade } from './palette.js';
import { TILE, MARGIN, renderPlate, renderTerritory, paintBoard, paintTerritory, setColorTable, mapChanges } from './terrain.js';
import { UnitSprites, PX, roleGlyph } from './sprites.js';
import { Particles } from './particles.js';
import { drawTown, TownSprites } from './towns.js';
import { BoatSprites, drawBoat, drawJetty } from './boats.js';
import { ShipSprites } from './warships.js';
import { TOKEN_SVG } from '../ui/icons.js';
import { perk } from '../sim/ages.js';
import { CRUISE, LIFT, aimedHigh, heightOf, inTheAir } from './flight.js';
import { drawPlaneItem, isAir, planesOnBoard } from './planes.js';
import { planeMarks, reach, threads } from './skymarks.js';
import { askew, stars, stops } from './bombmarks.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.sprites = new UnitSprites();
    this.towns = new TownSprites();
    this.boats = new BoatSprites();
    this.ships = new ShipSprites();
    this.ghosts = [];          // empty boats pulling away after a landing, and boats going down
    this.afloat = null;
    this.fx = new Particles();
    this.cam = { x: 0, y: 0, zoom: 1 };
    this.time = 0;
    this.w = 0; this.h = 0; this.dpr = 1;
    this.sorted = [];
    this.territoryCanvas = null;
    this.terrVer = -1;
    this.shake = 0;
    this.pad = { l: 0, r: 0, t: 0, b: 0 };   // pixels of the view covered by trays the board should keep clear of (the map maker)
    this.resize();
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    this.dpr = dpr; this.w = w; this.h = h;
    this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
  }

  setMap(map, colorOfNation) {
    this.map = map;
    setColorTable(colorOfNation);
    this.colorOf = colorOfNation;
    this.plate = renderPlate(map);
    this.territoryCanvas = null; this.terrVer = -1; this._groundKey = ""; this.owners = null; this.terrDirty = null; this.terrPainted = -1; this.regionBoxes = null;
    this.ghosts = []; this.afloat = null;
    this.chunks = new Map(); this.oldChunks = null; this.chunkLvl = 0; this.chunkWant = 0; this.chunkSince = 0; this.chunkQueue = []; this.chunkVer = 0;
    this.fitCamera();
  }

  // Swaps in a changed version of the map, of the same size, and paints again only what differs (the map maker).
  changeMap(map, state, colorOf) {
    const owners = state.regions.map(r => r.owner), was = this.owners || [], wasColour = this.colorOf;
    const { board, borders } = mapChanges(this.map, map, r => wasColour[was[r]] || 0, r => colorOf[owners[r]] || 0);
    this.map = map; this.colorOf = colorOf; setColorTable(colorOf);
    this.owners = owners; this.terrVer = this.terrPainted = state.terrVer; this.terrDirty = this.territoryCanvas ? [] : null; this.regionBoxes = null;
    // one window of a canvas that shows the board at k pixels to a plate pixel, from (ox, oy)
    const window = (c, k, ox, oy, [x0, y0, x1, y1], clear, paint) => {
      const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
      const a = Math.floor(x0 * TILE * k - ox), b = Math.floor(y0 * TILE * k - oy), w = Math.ceil((x1 + 1) * TILE * k - ox) - a, h = Math.ceil((y1 + 1) * TILE * k - oy) - b;
      if (a < c.width && b < c.height && a + w > 0 && b + h > 0) {
        g.beginPath(); g.rect(a, b, w, h); g.clip(); if (clear) g.clearRect(a, b, w, h);
        g.setTransform(k, 0, 0, k, -ox, -oy); paint(g);
      }
      g.restore();
    };
    const ground = r => g => paintBoard(g, map, r[0] * TILE - 1, r[1] * TILE - 1, (r[2] + 1) * TILE + 1, (r[3] + 1) * TILE + 1);
    const lines = (r, k) => g => paintTerritory(g, map, owners, r[0] - MARGIN - 1, r[1] - MARGIN - 1, r[2] - MARGIN + 1, r[3] - MARGIN + 1, k);
    for (const r of board) window(this.plate, 1, 0, 0, r, false, ground(r));
    if (this.territoryCanvas) for (const r of borders) window(this.territoryCanvas, 1, 0, 0, r, true, lines(r, 1));
    // the sharp chunks hold both: the ones on screen are mended, the rest are painted afresh when next seen
    const lvl = this.chunkLvl, CS = 512, k = Math.min(1, 1.6 / (lvl / this.dpr));
    this.oldChunks = null;
    const [vx, vy] = this.toScreen(-MARGIN, -MARGIN), f = lvl ? this.cam.zoom * this.dpr / lvl : 0;
    if (lvl) for (const [key, c] of this.chunks) {
      const [i, j] = key.split(',').map(Number), x = vx * this.dpr + i * CS * f, y = vy * this.dpr + j * CS * f;
      if (x > this.canvas.width || y > this.canvas.height || x + CS * f < 0 || y + CS * f < 0) { this.chunks.delete(key); continue; }
      for (const r of borders.length ? [...board, ...borders] : board) window(c, lvl, i * CS, j * CS, r, false, g => { ground(r)(g); lines(r, k)(g); });
    }
    this._groundKey = '';
  }

  fitCamera() {
    const m = this.map; if (!m) return;
    const { l, r, t, b } = this.pad;
    this.cam.zoom = Math.min((this.w - l - r) / ((m.w + 2 * MARGIN) * TILE), (this.h - t - b) / ((m.h + 2 * MARGIN) * TILE)) * 0.98;
    this.cam.x = m.w / 2 - (l - r) / 2 / this.ppt; this.cam.y = m.h / 2 - (t - b) / 2 / this.ppt;
    this.minZoom = this.cam.zoom * 0.9;
  }

  get ppt() { return TILE * this.cam.zoom; }
  toScreen(x, y) { const p = this.ppt; return [(x - this.cam.x) * p + this.w / 2, (y - this.cam.y) * p + this.h / 2]; }
  toWorld(sx, sy) { const p = this.ppt; return [(sx - this.w / 2) / p + this.cam.x, (sy - this.h / 2) / p + this.cam.y]; }
  wet(x, y) { const m = this.map, tx = Math.floor(x), ty = Math.floor(y); return tx >= 0 && ty >= 0 && tx < m.w && ty < m.h && m.tiles[ty * m.w + tx] <= 1; }

  zoomAt(sx, sy, factor) {
    const [wx, wy] = this.toWorld(sx, sy);
    this.cam.zoom = Math.max(this.minZoom || 0.3, Math.min(3.2, this.cam.zoom * factor));
    const [nx, ny] = this.toWorld(sx, sy);
    this.cam.x += wx - nx; this.cam.y += wy - ny;
    this.clampCam();
  }
  // Where a plane is drawn: above the place it is over by as much as it is high.
  planeSpot(state, sq, alpha = 1) { return this.toScreen(sq.px + (sq.x - sq.px) * alpha, sq.py + (sq.y - sq.py) * alpha - heightOf(state, sq, alpha) * LIFT); }
  pan(dxScreen, dyScreen) { const p = this.ppt; this.cam.x -= dxScreen / p; this.cam.y -= dyScreen / p; this.clampCam(); }
  centerOn(x, y) { this.cam.x = x; this.cam.y = y; this.clampCam(); }
  // The box never slides off screen: when it is narrower than the view it sits in the middle, otherwise its
  // edges stop at the screen's edges (with a little slack so the frame can be seen).
  clampCam() {
    const m = this.map; if (!m) return;
    const p = this.ppt, fit = (c, size, view, before, after) => {
      const half = view / 2 / p, lo = -MARGIN * 0.6 + half - before / p, hi = size + MARGIN * 0.6 - half + after / p;
      return lo >= hi ? size / 2 - (before - after) / 2 / p : Math.max(lo, Math.min(hi, c));
    };
    this.cam.x = fit(this.cam.x, m.w, this.w, this.pad.l, this.pad.r); this.cam.y = fit(this.cam.y, m.h, this.h, this.pad.t, this.pad.b);
  }

  // Turn simulation events into effects.
  effects(state, events) {
    const fx = this.fx, col = n => this.colorOf[n] ?? 0;
    for (const e of events) {
      switch (e.type) {
        case 'die': if (isAir(e.role)) { (this.downed || (this.downed = [])).push(e); if (e.ground) fx.boom(e.x, e.y, true); } else if (ROLES[e.role] && ROLES[e.role].ship) { fx.boom(e.x, e.y, true, true); fx.splash(e.x - 0.4, e.y, true); fx.splash(e.x + 0.4, e.y + 0.1, true); } else if (this.wet(e.x, e.y)) fx.splash(e.x, e.y, false); else fx.fallen(e.x, e.y, col(e.n), e.age, e.role, e.face, this.sprites); break;
        case 'board': fx.splash(e.x, e.y, true); break;
        case 'landed':
          fx.splash(e.bx, e.by, true); for (let i = 0; i < 3; i++) fx.dust(e.x, e.y);
          this.ghosts.push({ kind: 'leave', x: e.bx, y: e.by, fx: -e.fx, fy: -e.fy, color: col(e.n), age: e.age, t0: this.time, life: 2.6, seed: e.sq });
          break;
        case 'melee': if (Math.random() < 0.5) fx.spark(e.x, e.y); break;
        case 'fire':
          if (e.kind === 'bomb') break;
          if (isAir(e.role)) { fx.flash(e.x, e.y - (CRUISE[e.role] + 8) * LIFT); break; }
          if (e.kind !== 'arrow') {
            const big = e.role === 'siege' || e.role === 'gunship', off = ROLES[e.role] && ROLES[e.role].ship ? 0.55 : 0.3;   // (a ship's guns are further out)
            fx.flash(e.x + (e.tx > e.x ? off : -off), e.y); if (Math.random() < 0.5 || big) fx.smoke(e.x + (off > 0.3 ? (e.tx > e.x ? 0.5 : -0.5) : 0), e.y, big);
          }
          break;
        case 'impact': if (e.air) fx.spark(e.x, e.y - (CRUISE.bomber + 8) * LIFT); else if (e.big) { const wet = this.wet(e.x, e.y); fx.boom(e.x, e.y, true, wet); if (wet) fx.splash(e.x, e.y, true); this.shake = Math.min(6, this.shake + 1.5); } else if (e.kind !== 'arrow') fx.spark(e.x, e.y); break;
        case 'charge': fx.dust(e.x, e.y); fx.dust(e.x, e.y); break;
        case 'captured': fx.confetti(e.x, e.y, [NATION_COLORS[col(e.n)].base, NATION_COLORS[col(e.n)].light, '#ffffff']); fx.wave(e.x, e.y, NATION_COLORS[col(e.n)].base); break;
        case 'claimed': fx.wave(e.x, e.y, NATION_COLORS[col(e.n)].light); break;
        case 'built': fx.ring(e.x, e.y, '#ffffff'); break;
        case 'repair': fx.ring(e.x, e.y, '#8ee0a8'); break;
        case 'age': for (const R of state.regions) if (R.owner === e.n) fx.wave(this.map.regions[R.id].cx, this.map.regions[R.id].cy, NATION_COLORS[col(e.n)].light); break;
        case 'income': fx.text(e.x, e.y, e.text, e.col); break;
        case 'fortFall': fx.boom(e.x, e.y, true); fx.boom(e.x + 0.6, e.y + 0.3, true); this.shake = 8; break;
      }
    }
  }

  render(state, alpha, ui, dt) {
    const g = this.g, dpr = this.dpr;
    this.time += dt;
    this.fx.update(dt);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = RUG.color; g.fillRect(0, 0, this.w, this.h);
    if (!this.map) return;
    let ox = 0, oy = 0;
    if (this.shake > 0) { if (this.shakeOn !== false) { ox = (Math.random() - 0.5) * this.shake; oy = (Math.random() - 0.5) * this.shake; } this.shake = Math.max(0, this.shake - dt * 20); }
    const ppt = this.ppt;
    if (state.regions && this.terrVer !== state.terrVer) {
      const owners = state.regions.map(r => r.owner);
      this.terrDirty = this.terrDirty || [];
      const changed = [];
      for (let i = 0; i < owners.length; i++) if (!this.owners || this.owners[i] !== owners[i]) changed.push(i);
      this.terrDirty.push(...changed);
      if (!this.owners) this.terrDirty = null;   // first time: the whole map
      this.owners = owners; this.terrVer = state.terrVer; this._groundKey = '';
      this.staleChunks(changed);
    }
    this.workChunks(5);
    this.drawGround(g, ox, oy, !!state.regions);
    g.translate(ox, oy);
    g.imageSmoothingEnabled = true;
    const view = { ppt, w: this.w, h: this.h, toScreen: (x, y) => this.toScreen(x, y) };
    this.fx.draw(g, view, this.fx.ground, this.sprites);

    // selection markers under squads
    if (ui.selected && ui.selected.size) {
      for (const sq of state.squads) {
        if (!ui.selected.has(sq.id) || sq.air) continue;
        const col = NATION_COLORS[this.colorOf[sq.n] ?? 0];
        g.strokeStyle = rgba('#ffffff', 0.9); g.lineWidth = 2;
        if (sq.ab || sq.ship) {   // one ring around the hull
          const [sx, sy] = this.toScreen(sq.px + (sq.x - sq.px) * alpha, sq.py + (sq.y - sq.py) * alpha);
          const L = sq.ship ? this.shipOf(state, sq).len : 1;
          g.beginPath(); g.ellipse(sx, sy, 0.82 * L * ppt, 0.3 * ppt, 0, 0, 6.283); g.stroke();
        } else for (const s of sq._m) {
          const [sx, sy] = this.toScreen(s.px + (s.x - s.px) * alpha, s.py + (s.y - s.py) * alpha);
          const r = ROLES[s.role].radius * ppt * 1.05;
          g.beginPath(); g.ellipse(sx, sy, r * 1.2, r * 0.55, 0, 0, 6.283); g.stroke();
        }
        const o = sq.order, sea = o.sea;
        if (o.kind === 'move' || sq.st === 'move' || sea) {   // the way it is going: by a harbour when it goes by sea
          const mark = sq.ship && o.tgt >= 0 && state._sq.get(o.tgt);   // a ship's own target or the boat it escorts
          const [ax, ay] = this.toScreen(sq.x, sq.y), [gx, gy] = mark ? this.toScreen(mark.x, mark.y) : this.toScreen(o.gx, o.gy);
          g.setLineDash([6, 6]); g.strokeStyle = rgba(col.light, 0.8); g.lineWidth = 2;
          g.beginPath(); g.moveTo(ax, ay); g.lineTo(gx, gy);
          if (sea && sea.leg === 0) { const [fx, fy] = this.toScreen(sea.gx, sea.gy); g.lineTo(fx, fy); }
          g.stroke(); g.setLineDash([]);
        }
      }
    }

    reach(g, this, state, ui); this.sorties(g, state, ui, alpha);
    // y-sorted world objects: towns, boats and soldiers
    const list = this.sorted; list.length = 0;
    const margin = 2;
    const [wx0, wy0] = this.toWorld(-60, -60), [wx1, wy1] = this.toWorld(this.w + 60, this.h + 90);
    if (state.regions) for (const R of state.regions) {
      const M = this.map.regions[R.id];
      if (R.buildings.includes('harbour') && M.dock >= 0) {   // jetties lie on the water, under everything
        const dx = M.dock % this.map.w, dy = Math.floor(M.dock / this.map.w), N = R.owner > 0 ? state.nations[R.owner] : null;
        if (dx > wx0 - margin && dx < wx1 + margin && dy > wy0 - margin && dy < wy1 + margin) drawJetty(g, this, M, N ? N.age : 0, this.colorOf[R.owner] ?? 0, this.time);
      }
      if (M.cx < wx0 - margin || M.cx > wx1 + margin || M.cy < wy0 - margin || M.cy > wy1 + margin) continue;
      list.push({ y: M.cy + 0.2, town: R, M });
    }
    this.boatsOnBoard(state, list, alpha, wx0, wy0, wx1, wy1);
    for (const s of state.soldiers) {
      if (s.ab || ROLES[s.role].air) continue;   // seated in a boat, or a plane
      const x = s.px + (s.x - s.px) * alpha, y = s.py + (s.y - s.py) * alpha;
      if (x < wx0 || x > wx1 || y < wy0 || y > wy1) continue;
      list.push({ y, x, s });
    }
    const above = planesOnBoard(this, state, list, alpha, dt);
    list.sort((a, b) => a.y - b.y);
    // soldiers come from sheets drawn at exactly this zoom; while one is being drawn, the base sheet is scaled instead
    const k = ppt / PX, t = this.time, d = this.dpr, SP = this.sprites;
    SP.zoom(ppt * d / PX, t);
    if (SP.queue.length) SP.work(6);
    let lastKey = -1, P = null, B = null;
    for (const it of list) {
      if (it.town) { drawTown(g, this, state, it.town, it.M, ppt, t); continue; }
      if (it.plane) { drawPlaneItem(g, this, it, it.sq && ui.selected && ui.selected.has(it.sq.id)); continue; }
      if (it.boat || it.ghost || it.fetch) { this.drawBoatItem(g, state, it, t); continue; }
      const s = it.s, N = state.nations[s.n];
      const color = this.colorOf[s.n] ?? 0, age = N ? N.age : 0, key = color * 4 + age;
      if (key !== lastKey) { P = SP.page(color, age); B = P ? null : SP.sheet(color, age, true); lastKey = key; }
      const frame = s.atk > 2 ? 5 : s.mv === 1 ? 1 + (((t * (s.role === 'shock' ? 9 : 7.5) + s.id * 0.37) | 0) & 3) : 0;
      const [sx, sy] = this.toScreen(it.x, it.y), Q = P || B, [cx, cy] = UnitSprites.cell(Q, s.role, frame, s.face);
      if (P) g.drawImage(P.canvas, cx, cy, P.cw, P.ch, Math.round(sx * d - P.ax) / d, Math.round(sy * d - P.ay) / d, P.cw / d, P.ch / d);
      else { const f = k / B.s; g.drawImage(B.canvas, cx, cy, B.cw, B.ch, sx - B.ax * f, sy - B.ay * f, B.cw * f, B.ch * f); }
      if (s.hit > 2) { g.fillStyle = 'rgba(255,240,225,0.38)'; g.beginPath(); g.arc(sx, sy - 12 * k, 5.5 * k, 0, 6.283); g.fill(); }
    }

    // projectiles
    for (const p of state.projectiles) {
      const u = Math.min(1, (p.t + alpha) / p.dur);
      const tgt = p.tgt >= 0 && state._byId ? state._byId.get(p.tgt) : null;
      const up = aimedHigh(state, p), from = isAir(p.role) ? (CRUISE[p.role] + 6) * LIFT : 0;
      const tx = tgt ? tgt.x : p.tx, ty = up !== null ? (tgt ? tgt.y : p.ty) - (up + 8) * LIFT : tgt ? tgt.y - 0.35 : p.ty - 0.2;
      const x = p.x0 + (tx - p.x0) * u, yy = p.kind === 'bomb' ? p.y0 + (ty - p.y0) * u - from * (1 - u * u) : p.y0 - from + (ty - p.y0 + from) * u;
      const arc = p.kind === 'shell' ? Math.sin(u * Math.PI) * Math.min(4, p.dur / TICK_RATE * 3.5) : p.kind === 'arrow' ? Math.sin(u * Math.PI) * 0.8 : p.kind === 'rocket' ? Math.sin(u * Math.PI) * 2 : 0;
      const [sx, sy] = this.toScreen(x, yy - arc);
      if (p.kind === 'shell' || p.kind === 'rocket' || p.kind === 'bomb') {
        const [hx, hy] = this.toScreen(x, p.kind === 'bomb' ? p.y0 + (ty - p.y0) * u : yy);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(hx, hy, 0.18 * ppt, 0.08 * ppt, 0, 0, 6.283); g.fill();
        if (p.kind === 'rocket' && Math.random() < 0.5) this.fx.smoke(x, yy - arc + 0.4, false);
        g.fillStyle = p.kind === 'rocket' ? '#ffcf5a' : '#2b2630'; g.strokeStyle = INK; g.lineWidth = 1.5;
        g.beginPath(); g.arc(sx, sy, Math.max(2.5, 0.13 * ppt), 0, 6.283); g.fill(); g.stroke();
      } else {
        const du = Math.min(1, u + 0.08);
        const [ex, ey] = this.toScreen(p.x0 + (tx - p.x0) * du, p.y0 - from + (ty - p.y0 + from) * du - (p.kind === 'arrow' ? Math.sin(du * Math.PI) * 0.8 : 0));
        const dx = ex - sx, dy = ey - sy, d = Math.hypot(dx, dy) || 1, len = p.kind === 'arrow' ? 0.45 * ppt : 0.6 * ppt;
        g.strokeStyle = p.kind === 'arrow' ? '#3b2a1c' : '#ffe27a'; g.lineWidth = p.kind === 'arrow' ? 1.8 : 2.2;
        g.beginPath(); g.moveTo(sx - dx / d * len, sy - dy / d * len); g.lineTo(sx, sy); g.stroke();
      }
    }
    for (const it of above) drawPlaneItem(g, this, it, it.sq && ui.selected && ui.selected.has(it.sq.id));
    threads(g, this); this.fx.draw(g, view, this.fx.air, this.sprites);
    // soft light: the middle of the view a touch warmer, the edges falling gently into shade, like a lit table
    if (!this.vig || this.vig.w !== this.w || this.vig.h !== this.h) {
      const R = Math.hypot(this.w, this.h) / 2, vg = g.createRadialGradient(this.w / 2, this.h * 0.45, R * 0.35, this.w / 2, this.h / 2, R * 1.05);
      vg.addColorStop(0, 'rgba(255,236,190,0.06)'); vg.addColorStop(0.6, 'rgba(30,20,40,0)'); vg.addColorStop(1, 'rgba(24,16,34,0.34)');
      this.vig = { w: this.w, h: this.h, g: vg };
    }
    g.fillStyle = this.vig.g; g.fillRect(0, 0, this.w, this.h);

    // squad banners: full size at the normal zoom, shrinking with the map as you zoom out so armies keep their
    // size against the land (a floor keeps them readable and clickable)
    this.banners = [];
    const bs = Math.max(0.42, Math.min(1, ppt / 30));
    for (const sq of state.squads) {
      if (!sq._m.length || sq.air) continue;
      const ax = sq.px + (sq.x - sq.px) * alpha, ay = sq.py + (sq.y - sq.py) * alpha;
      const [sx, sy0] = this.toScreen(ax, ay);
      if (sx < -40 || sx > this.w + 40 || sy0 < -60 || sy0 > this.h + 60) continue;
      const rows = Math.ceil(sq.size / Math.min(ROLES[sq.role].cols, sq.size)), depth = rows * ROLES[sq.role].spacing;
      const sy = sy0 - Math.max(30 * bs, (sq.ship ? this.shipOf(state, sq).tall : sq.ab ? 1.3 : depth / 2 + 1.1) * ppt);
      const sel = ui.selected && ui.selected.has(sq.id);
      this.drawBanner(g, sq, sx, sy, sel, state, bs);
      this.banners.push({ id: sq.id, x: sx, y: sy, n: sq.n, s: bs });
    }

    planeMarks(g, this, state, alpha, ui);
    this.drawBlockades(g, state); stops(g, this, state, false);
    this.drawLabels(g, state, ui);
    // overlays from the UI: hovered region, order marker, box select
    if (ui.marker && this.time - ui.marker.t < 0.6) {
      const [mx, my] = this.toScreen(ui.marker.x, ui.marker.y), u = (this.time - ui.marker.t) / 0.6;
      g.strokeStyle = rgba(ui.marker.col || '#ffffff', 1 - u); g.lineWidth = 3;
      g.beginPath(); g.ellipse(mx, my, 10 + u * 22, 5 + u * 11, 0, 0, 6.283); g.stroke();
    }
    // tutorial marker: a pulsing gold ring with a bouncing arrow, and a glowing region outline
    if (ui.beaconRegion >= 0) { g.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(this.time * 3)); this.outlineRegion(g, ui.beaconRegion, '#e9c77a', 3.5); g.globalAlpha = 1; }
    const bp = ui.beacon || (ui.beaconRegion >= 0 && this.map.regions[ui.beaconRegion] ? { x: this.map.regions[ui.beaconRegion].cx, y: this.map.regions[ui.beaconRegion].cy } : null);
    if (bp) {
      const [bx, by] = this.toScreen(bp.x, bp.y), p = (this.time * 1.4) % 1;
      if (bx < 30 || by < 90 || bx > this.w - 30 || by > this.h - 30) {
        // off screen: an arrow on the edge of the view pointing at it
        const cx = this.w / 2, cy = this.h / 2, dx = bx - cx, dy = by - cy;
        const k = Math.min((this.w / 2 - 46) / Math.abs(dx || 1e-6), (this.h / 2 - 70) / Math.abs(dy || 1e-6));
        const ex = cx + dx * k, ey = cy + dy * k, ang = Math.atan2(dy, dx), bob = Math.sin(this.time * 5) * 5;
        g.save(); g.translate(ex + Math.cos(ang) * bob, ey + Math.sin(ang) * bob); g.rotate(ang);
        g.fillStyle = '#e9c77a'; g.strokeStyle = 'rgba(31,28,36,0.85)'; g.lineWidth = 2; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(22, 0); g.lineTo(0, -16); g.lineTo(0, -7); g.lineTo(-18, -7); g.lineTo(-18, 7); g.lineTo(0, 7); g.lineTo(0, 16); g.closePath(); g.fill(); g.stroke();
        g.restore();
      }
      g.strokeStyle = rgba('#e9c77a', 1 - p); g.lineWidth = 3;
      g.beginPath(); g.ellipse(bx, by, 14 + p * 30, 7 + p * 15, 0, 0, 6.283); g.stroke();
      const ay = by - 40 - Math.abs(Math.sin(this.time * 4)) * 12;
      g.fillStyle = '#e9c77a'; g.strokeStyle = 'rgba(31,28,36,0.85)'; g.lineWidth = 2; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(bx, ay + 18); g.lineTo(bx - 13, ay); g.lineTo(bx - 5, ay); g.lineTo(bx - 5, ay - 14); g.lineTo(bx + 5, ay - 14); g.lineTo(bx + 5, ay); g.lineTo(bx + 13, ay); g.closePath();
      g.fill(); g.stroke();
    }
    if (ui.box) {
      const { x0, y0, x1, y1 } = ui.box;
      g.fillStyle = rgba('#ffffff', 0.12); g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.setLineDash([6, 4]);
      g.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
      g.strokeRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); g.setLineDash([]);
    }
  }

  // The box, its terrain and the territory colours, composed at device resolution whenever the camera moves.
  // A still camera then costs one unscaled copy per frame. Far away the pre-rendered plate and territory layer are
  // scaled down; closer than the plate's own resolution, the board and its borders are painted afresh in
  // 512-pixel chunks at exactly the zoom (a few per frame, nearest the centre first), so trees and coasts stay as
  // sharp as the buildings. Chunks of the last zoom, scaled, fill in until the new ones are ready.
  drawGround(g, ox, oy, territory) {
    const d = this.dpr, W = Math.round(this.w * d), H = Math.round(this.h * d), z = this.cam.zoom, sc = z * d, CS = 512;
    const [px0, py0] = this.toScreen(-MARGIN, -MARGIN), pw = this.plate.width * z, ph = this.plate.height * z;
    const ox0 = Math.round(px0 * d), oy0 = Math.round(py0 * d);
    this.chunkZoom(sc > 1.15 ? sc : 0, territory);
    const key = `${ox0},${oy0},${sc},${W},${H},${territory},${this.chunkLvl},${this.chunkLvl ? 0 : this.terrVer}`;
    const c = this._ground || (this._ground = document.createElement('canvas'));
    // new chunks are shown at most ten times a second while many are being painted
    const fresh = this.chunkFresh && (!this.chunkQueue.length || this.time - this.composedAt > 0.1);
    if (this._groundKey !== key || fresh) {
      this.chunkFresh = false; this.composedAt = this.time;
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
      const gg = c.getContext('2d');
      // the chunks in view, and which still need painting
      const exact = this.chunkLvl && this.chunkLvl === sc, have = [], want = [];
      if (exact) {
        const i0 = Math.max(0, Math.floor(-ox0 / CS)), j0 = Math.max(0, Math.floor(-oy0 / CS));
        const i1 = Math.min(Math.floor((this.plate.width * sc - 1) / CS), Math.floor((W - ox0 - 1) / CS)), j1 = Math.min(Math.floor((this.plate.height * sc - 1) / CS), Math.floor((H - oy0 - 1) / CS));
        const cx = (W / 2 - ox0) / CS - 0.5, cy = (H / 2 - oy0) / CS - 0.5;
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const ch = this.chunks.get(i + ',' + j), dist = (i - cx) ** 2 + (j - cy) ** 2;
          if (ch) { have.push([ch, i, j]); ch._used = this.time; if (ch._stale) want.push([i, j, dist + 1000]); }
          else want.push([i, j, dist]);
        }
        this.chunkQueue = want.sort((a, b) => a[2] - b[2]);
      }
      const missing = want.filter(w => w[2] < 1000).length, complete = exact && have.length > 0 && missing === 0;
      gg.setTransform(d, 0, 0, d, 0, 0); gg.imageSmoothingEnabled = true;
      if (!complete) {
        gg.fillStyle = RUG.color; gg.fillRect(0, 0, this.w, this.h);
        gg.drawImage(this.plate, px0, py0, pw, ph);
        if (territory && this.owners) { this.updateTerritory(); gg.drawImage(this.territoryCanvas, px0, py0, pw, ph); }
        gg.setTransform(1, 0, 0, 1, 0, 0);
        const scaled = (map, lvl) => {
          const f = sc / lvl;
          for (const [k, ch] of map) { const [i, j] = k.split(',').map(Number), x = px0 * d + i * CS * f, y = py0 * d + j * CS * f; if (x < W && y < H && x + CS * f > 0 && y + CS * f > 0) gg.drawImage(ch, x, y, CS * f, CS * f); }
        };
        if (this.oldChunks) scaled(this.oldChunks.map, this.oldChunks.lvl);
        if (this.chunkLvl && !exact) scaled(this.chunks, this.chunkLvl);
      } else {
        // the dark shows round the map's edges
        gg.fillStyle = RUG.color; gg.fillRect(0, 0, this.w, this.h);
        gg.setTransform(1, 0, 0, 1, 0, 0);
        this.oldChunks = null;
      }
      for (const [ch, i, j] of have) gg.drawImage(ch, ox0 + i * CS, oy0 + j * CS);
      this._groundKey = key;
    }
    g.save(); g.setTransform(1, 0, 0, 1, Math.round(ox * d), Math.round(oy * d)); g.drawImage(c, 0, 0); g.restore();
  }

  // The territory layer for far views, repainted only around regions that changed hands.
  updateTerritory() {
    if (this.terrPainted === this.terrVer && this.territoryCanvas) return;
    if (!this.territoryCanvas || !this.terrDirty) this.territoryCanvas = renderTerritory(this.map, this.owners, this.territoryCanvas);
    else if (this.terrDirty.length) {
      const m = this.map, box = this.regionBoxes || (this.regionBoxes = regionBoxes(m));
      let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (const r of this.terrDirty) { const b = box[r]; if (!b) continue; x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); }
      if (x1 >= 0) {
        const g = this.territoryCanvas.getContext('2d'), px = (x0 - 1 + MARGIN) * TILE, py = (y0 - 1 + MARGIN) * TILE, w = (x1 - x0 + 3) * TILE, h = (y1 - y0 + 3) * TILE;
        g.save(); g.beginPath(); g.rect(px, py, w, h); g.clip(); g.clearRect(px, py, w, h);
        paintTerritory(g, m, this.owners, x0 - 2, y0 - 2, x1 + 2, y1 + 2); g.restore();
      }
    }
    this.terrDirty = []; this.terrPainted = this.terrVer;
  }

  // Chunks showing regions that changed hands are repainted (the rest keep their borders).
  staleChunks(regions) {
    if (!this.chunkLvl || !this.chunks.size) return;
    const box = this.regionBoxes || (this.regionBoxes = regionBoxes(this.map));
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (const r of regions) { const b = box[r]; if (!b) continue; x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); }
    if (x1 < 0) return;
    const t = 512 / this.chunkLvl / TILE;   // tiles per chunk
    for (const [k, ch] of this.chunks) {
      const [i, j] = k.split(',').map(Number), cx0 = i * t - MARGIN, cy0 = j * t - MARGIN;
      if (cx0 <= x1 + 2 && cx0 + t >= x0 - 2 && cy0 <= y1 + 2 && cy0 + t >= y0 - 2) ch._stale = true;
    }
    this._groundKey = '';
  }

  // The chunk zoom follows the camera once it has held still for a moment.
  chunkZoom(sc, territory) {
    this.chunkTerr = territory ? this.terrVer : -1;
    if (sc !== this.chunkWant) { this.chunkWant = sc; this.chunkSince = this.time; return; }
    if (sc === this.chunkLvl || this.time - this.chunkSince < 0.15) return;
    if (this.chunkLvl && this.chunks.size) this.oldChunks = { lvl: this.chunkLvl, map: this.chunks };
    this.chunks = new Map(); this.chunkQueue = []; this.chunkLvl = sc; this._groundKey = '';
    if (!sc) this.oldChunks = null;
  }
  workChunks(ms) {
    if (!this.chunkQueue.length || !this.chunkLvl || this.chunkLvl !== this.chunkWant) return;
    const t0 = performance.now(), CS = 512, lvl = this.chunkLvl, k = Math.min(1, 1.6 / (lvl / this.dpr));
    while (this.chunkQueue.length && performance.now() - t0 < ms) {
      const [i, j] = this.chunkQueue.shift(), key = i + ',' + j;
      const c = this.chunks.get(key) || document.createElement('canvas'); c.width = c.height = CS;
      const g = c.getContext('2d'); g.setTransform(lvl, 0, 0, lvl, -i * CS, -j * CS);
      const wx0 = i * CS / lvl, wy0 = j * CS / lvl, wx1 = (i + 1) * CS / lvl, wy1 = (j + 1) * CS / lvl;
      paintBoard(g, this.map, wx0, wy0, wx1, wy1);
      if (this.chunkTerr >= 0 && this.owners) paintTerritory(g, this.map, this.owners, Math.floor(wx0 / TILE) - MARGIN - 1, Math.floor(wy0 / TILE) - MARGIN - 1, Math.ceil(wx1 / TILE) - MARGIN + 1, Math.ceil(wy1 / TILE) - MARGIN + 1, k);
      c._used = this.time; c._stale = false; this.chunks.set(key, c); this.chunkFresh = true;
    }
    // keep memory bounded: forget the chunks seen longest ago
    if (this.chunks.size > 72) {
      const old = [...this.chunks].sort((a, b) => a[1]._used - b[1]._used).slice(0, this.chunks.size - 72);
      for (const [key] of old) this.chunks.delete(key);
    }
  }

  // Where the selected planes are bound.
  sorties(g, state, ui, alpha) {
    if (!ui.selected) return; g.setLineDash([6, 6]); g.lineWidth = 2;
    for (const id of ui.selected) {
      const sq = state._sq && state._sq.get(id); if (!sq || !sq.air || sq.order.kind !== 'sortie' || !sq._m.length) continue;
      const t = sq.order.tgt >= 0 ? state._sq.get(sq.order.tgt) : null, [ax, ay] = this.planeSpot(state, sq, alpha), [bx, by] = t ? this.toScreen(t.x, t.y) : this.toScreen(sq.order.gx, sq.order.gy);
      g.strokeStyle = rgba(NATION_COLORS[this.colorOf[sq.n] ?? 0].light, 0.8); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
    }
    g.setLineDash([]);
  }

  // Region labels: yield icon, name, rich star; the hovered or selected region gets a bright outline.
  drawLabels(g, state, ui) {
    if (!state.regions || state.mode === 'battle') return;
    const ppt = this.ppt;
    for (const rid of [ui.hoverRegion, ui.region]) if (rid >= 0) this.outlineRegion(g, rid, rid === ui.region ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.45)', rid === ui.region ? 2.5 : 1.8);
    if (ppt < 16) return;
    const fs = Math.round(Math.min(14, 10 + ppt * 0.1));
    g.font = `800 ${fs}px "Barlow Semi Condensed", "Arial Narrow", system-ui, sans-serif`;
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const up = inTheAir(this, state);
    for (const R of state.regions) {
      const M = this.map.regions[R.id];
      const [sx, sy0] = this.toScreen(M.cx, M.cy + 1.25);
      if (sx < -80 || sx > this.w + 80 || sy0 < -40 || sy0 > this.h + 40) continue;
      const sy = Math.round(sy0), name = M.name, tw = g.measureText(name).width, h = fs + 10, w = Math.round(tw + h + 13 + (M.rich ? 13 : 0));
      const own = R.owner > 0 ? NATION_COLORS[this.colorOf[R.owner] ?? 0] : null, x0 = Math.round(sx - w / 2), y0 = sy - h / 2, rr = h / 2;
      g.globalAlpha = up.some(([x, y]) => Math.abs(x - sx) < w / 2 + ppt * 0.5 && Math.abs(y - sy) < h / 2 + ppt * 0.45) ? 0.35 : 1;
      // a little plastic tag: ink rim with a hard lip below, the owner's colour (cream for land nobody holds), a glossy
      // top edge, the yield token in a white button and the name in outlined lettering
      g.fillStyle = INK; g.beginPath(); g.roundRect(x0 - 2, y0 - 2, w + 4, h + 6, rr + 2); g.fill();
      g.fillStyle = own ? own.base : CREAM; g.beginPath(); g.roundRect(x0, y0, w, h, rr); g.fill();
      g.fillStyle = own ? 'rgba(0,0,0,0.16)' : 'rgba(150,110,60,0.18)'; g.beginPath(); g.roundRect(x0, y0 + h - 4, w, 4, [0, 0, rr, rr]); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.roundRect(x0 + rr * 0.8, y0 + 2, w - rr * 1.6, 2.5, 1.25); g.fill();
      g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(x0 + rr + 1, sy, rr - 2.5, 0, 6.283); g.fill();
      yieldIcon(g, M.type, x0 + rr + 1, sy, h - 7);
      const tx = x0 + h + 5, ty = sy + 1.5;
      if (own) { g.strokeStyle = shade(own.base, -0.55); g.lineWidth = 3.2; g.strokeText(name, tx, ty); g.fillStyle = '#ffffff'; }
      else g.fillStyle = INK;
      g.fillText(name, tx, ty);
      if (M.rich) { g.fillStyle = '#ffd24a'; g.strokeStyle = INK; g.lineWidth = 1.5; star(g, x0 + w - 12, sy, 5); }
    }
    g.globalAlpha = 1;
  }
  outlineRegion(g, rid, col, lw) {
    const m = this.map, { w, h, region } = m, p = this.ppt;
    g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (region[i] !== rid) continue;
      const [sx, sy] = this.toScreen(x, y);
      if (x === 0 || region[i - 1] !== rid) { g.moveTo(sx, sy); g.lineTo(sx, sy + p); }
      if (x === w - 1 || region[i + 1] !== rid) { g.moveTo(sx + p, sy); g.lineTo(sx + p, sy + p); }
      if (y === 0 || region[i - w] !== rid) { g.moveTo(sx, sy); g.lineTo(sx + p, sy); }
      if (y === h - 1 || region[i + w] !== rid) { g.moveTo(sx, sy + p); g.lineTo(sx + p, sy + p); }
    }
    g.stroke();
  }

  // Boats afloat, and ghosts: empty boats pulling away from a beach, and boats going down with all hands.
  boatsOnBoard(state, list, alpha, wx0, wy0, wx1, wy1) {
    const afloat = new Map();
    for (const sq of state.squads) {
      const S = sq.order.sea;
      if (sq.st === 'board' && S && S.h < 0 && sq._m.length) {   // an empty boat rowing in to fetch troops off a beach
        const w = this.map.w, bx = (S.dock % w) + 0.5, by = Math.floor(S.dock / w) + 0.5, ax = bx - sq.order.gx, ay = by - sq.order.gy;
        const u = Math.max(0, Math.min(1, 1 - (sq.stT - alpha) / (BOATS.beach * perk(state, sq.n, 'boatLoad') * TICK_RATE))), e = (1 - u) * (1 - u) * 4;
        const x = bx + ax * e, y = by + ay * e;
        if (x > wx0 - 1 && x < wx1 + 1 && y > wy0 && y < wy1 + 1) list.push({ y, x, fetch: sq, u, ax, ay });
      }
      if (!(sq.ab || sq.ship) || !sq._m.length) continue;
      afloat.set(sq.id, sq);
      const x = sq.px + (sq.x - sq.px) * alpha, y = sq.py + (sq.y - sq.py) * alpha;
      if (x < wx0 - 1 || x > wx1 + 1 || y < wy0 || y > wy1 + 1) continue;
      list.push({ y, x, boat: sq });
    }
    if (this.afloat && this.afloatOf === state) for (const [id, sq] of this.afloat) {
      if (afloat.has(id) || !(sq.ab || sq.ship)) continue;   // still afloat, or landed (the landing makes its own ghost)
      const N = state.nations[sq.n];
      this.ghosts.push({ kind: 'sink', x: sq.x, y: sq.y, fx: sq.fx, fy: sq.fy, color: this.colorOf[sq.n] ?? 0, age: N ? N.age : 0, ship: sq.ship ? sq.role : '', t0: this.time, life: sq.ship ? 2.8 : 1.8, seed: id });
    }
    this.afloat = afloat; this.afloatOf = state;
    let w = 0;
    for (const gh of this.ghosts) {
      const u = (this.time - gh.t0) / gh.life;
      if (u >= 1 || u < 0) continue;
      this.ghosts[w++] = gh;
      const x = gh.kind === 'leave' ? gh.x + gh.fx * u * 1.1 : gh.x, y = gh.kind === 'leave' ? gh.y + gh.fy * u * 1.1 : gh.y;
      if (x < wx0 - 1 || x > wx1 + 1 || y < wy0 || y > wy1 + 1) continue;
      list.push({ y, x, ghost: gh, u });
    }
    this.ghosts.length = w;
  }
  // the drawing of a warship squad
  shipOf(state, sq) { const N = state.nations[sq.n]; return this.ships.get(sq.role, this.colorOf[sq.n] ?? 0, N ? N.age : 0, sq.fx < 0 ? -1 : 1); }
  drawBoatItem(g, state, it, t) {
    const [sx, sy] = this.toScreen(it.x, it.y);
    if (it.fetch) {
      const sq = it.fetch, N = state.nations[sq.n], m = this.boats.get(this.colorOf[sq.n] ?? 0, N ? N.age : 0, it.ax > 0 ? -1 : 1, 0);
      drawBoat(g, this, m, sx, sy, -it.ax, -it.ay, t, sq.id, { moving: it.u < 0.9, alpha: Math.min(1, it.u * 4) });
      return;
    }
    if (it.ghost) {
      const gh = it.ghost, dir = gh.fx < 0 ? -1 : 1, m = gh.ship ? this.ships.get(gh.ship, gh.color, gh.age, dir) : this.boats.get(gh.color, gh.age, dir, 0);
      if (gh.kind === 'leave') drawBoat(g, this, m, sx, sy, gh.fx, gh.fy, t, gh.seed, { moving: true, alpha: Math.min(1, (1 - it.u) * 2.5) });
      else {
        drawBoat(g, this, m, sx, sy, gh.fx, gh.fy, t, gh.seed, { sink: it.u, alpha: Math.min(1, (1 - it.u) * 3) });
        if (Math.random() < 0.3) this.fx.splash(gh.x + (Math.random() - 0.5) * 0.8, gh.y, false);
      }
      return;
    }
    if (it.boat.ship) { this.drawShip(g, state, it.boat, sx, sy, t); return; }
    const sq = it.boat, N = state.nations[sq.n], m = this.boats.get(this.colorOf[sq.n] ?? 0, N ? N.age : 0, sq.fx < 0 ? -1 : 1, sq._m.length);
    drawBoat(g, this, m, sx, sy, sq.fx, sq.fy, t, sq.id, { moving: sq.st === 'sail' && (sq.x !== sq.px || sq.y !== sq.py) });
    for (const s of sq._m) if (s.hit > 2) {   // under fire: a flash over the crew
      g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(sx, sy - 0.35 * this.ppt, 0.5 * this.ppt, 0.22 * this.ppt, 0, 0, 6.283); g.fill(); break;
    }
  }

  // A warship: smoke pours from it below half its health and flames show below a quarter.
  drawShip(g, state, sq, sx, sy, t) {
    const m = this.shipOf(state, sq), s = sq._m[0], hp = s.hp / s.mhp, p = this.ppt;
    drawBoat(g, this, m, sx, sy, sq.fx, sq.fy, t, sq.id, { moving: sq.under });
    if (s.hit > 2) { g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(sx, sy - 0.25 * p, 0.6 * m.len * p, 0.2 * p, 0, 0, 6.283); g.fill(); }
    if (hp >= 0.5) return;
    const x = sx - (sq.fx < 0 ? -1 : 1) * 0.12 * p, y = sy - 0.24 * p, n = hp < 0.25 ? 6 : 4;
    for (let k = 0; k < n; k++) {
      const u = (t * 0.45 + k / n + sq.id * 0.19) % 1, side = Math.sin(t * 1.1 + k * 2.1);
      g.fillStyle = `rgba(52,46,58,${(0.62 * (1 - u)).toFixed(3)})`; g.beginPath(); g.arc(x + (side * 0.07 - (sq.fx < 0 ? -1 : 1) * u * 0.3) * p, y - u * 1.1 * p, (0.07 + u * 0.17) * p, 0, 6.283); g.fill();
    }
    if (hp < 0.25) for (const [d, h, c] of [[-0.08, 0.26, '#ff8a2a'], [0.09, 0.2, '#ff8a2a'], [0, 0.17, '#ffd34d']]) {
      const w = 0.07 * p, top = h * p * (0.85 + 0.2 * Math.sin(t * 11 + d * 40 + sq.id));
      g.fillStyle = c; g.beginPath(); g.moveTo(x + d * p - w, y); g.quadraticCurveTo(x + d * p - w, y - top * 0.5, x + d * p, y - top); g.quadraticCurveTo(x + d * p + w, y - top * 0.5, x + d * p + w, y); g.closePath(); g.fill();
    }
  }

  // A blockaded harbour: a no-entry badge with an anchor over its pier, ringed in the blockader's colour. While the
  // blockade is still setting in the badge is faint, and the ring fills.
  drawBlockades(g, state) {
    for (const R of state.regions || []) {
      if (!R.blk) continue;
      const M = this.map.regions[R.id], w = this.map.w, [sx, sy0] = this.toScreen((M.pier % w) + 0.5, Math.floor(M.pier / w) + 0.2);
      if (sx < -30 || sy0 < -30 || sx > this.w + 30 || sy0 > this.h + 60) continue;
      const r = Math.max(9, Math.min(17, this.ppt * 0.42)), sy = sy0 - r - Math.max(8, 0.35 * this.ppt) - (R.blk.on ? Math.abs(Math.sin(this.time * 2.6)) * r * 0.22 : 0);
      g.save(); g.translate(sx, sy); g.globalAlpha = R.blk.on ? 1 : 0.6;
      g.fillStyle = INK; g.beginPath(); g.arc(0, 0, r + 3.6, 0, 6.283); g.fill();
      g.strokeStyle = NATION_COLORS[this.colorOf[R.blk.by] ?? 0].base; g.lineWidth = 2.4;
      g.beginPath(); g.arc(0, 0, r + 1.5, -Math.PI / 2, -Math.PI / 2 + 6.283 * (R.blk.on ? 1 : Math.min(1, (state.tick - R.blk.from) / (BLOCKADE.set * TICK_RATE)))); g.stroke();
      g.fillStyle = '#fff8ea'; g.beginPath(); g.arc(0, 0, r - 0.5, 0, 6.283); g.fill();
      const k = r / 13; g.scale(k, k); g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(0, -5.6, 1.7, 0, 6.283); g.moveTo(0, -3.8); g.lineTo(0, 6.6); g.moveTo(-3.4, -1.6); g.lineTo(3.4, -1.6); g.moveTo(-6, 1.8); g.quadraticCurveTo(-5, 6.6, 0, 6.8); g.quadraticCurveTo(5, 6.6, 6, 1.8); g.stroke();
      g.strokeStyle = '#e0443e'; g.lineWidth = 2.6; g.beginPath(); g.arc(0, 0, 10.6, 0, 6.283); g.moveTo(-7.4, -7.4); g.lineTo(7.4, 7.4); g.stroke();
      g.restore();
    }
  }

  // A standard on a pole: a cloth that ripples in the wind, shaded and edged, with the role's emblem, a gilt
  // finial and a strength bar. Selected standards lift and get a white edge and a soft glow.
  drawBanner(g, sq, x, y, sel, state, s = 1) {
    const col = NATION_COLORS[this.colorOf[sq.n] ?? 0];
    // the player's own banners take the shape they picked (everyone's, on the title screen behind the settings)
    const shape = this.bannerShape && (this.bannerOwner < 0 || sq.n === this.bannerOwner) ? this.bannerShape : 'swallow';
    const w = 25, h = 18, frac = sq.ship ? sq._m[0].hp / sq._m[0].mhp : sq._m.length / sq.size, routing = sq.st === 'rout';
    const t = this.time * 3.2 + sq.id * 0.7, wave = k => Math.sin(t + k * 2.4) * 1.3 * k;
    g.save();
    g.translate(Math.round(x), Math.round(y)); g.scale(s, s);
    if (sel) g.translate(0, -4);
    const top = -h - 4, over = askew(this, state, sq);
    if (over) { stars(g, this, state, sq, Math.sin(over) * 30, top - 10); g.rotate(over); }
    // shadow on the ground under the pole
    g.fillStyle = 'rgba(20,14,30,0.22)'; g.beginPath(); g.ellipse(0, 13, 6, 2.2, 0, 0, 6.283); g.fill();
    // pole and finial
    g.fillStyle = INK; g.beginPath(); g.roundRect(-2, top - 2, 4, h + 18, 2); g.fill();
    g.fillStyle = '#8a6440'; g.fillRect(-0.9, top - 1, 1.8, h + 15);
    // gradients are made in the banner's own coordinates, so one per colour serves every banner of it
    const G = this.bannerGrads || (this.bannerGrads = new Map()), grad = (key, make) => { let v = G.get(key); if (!v) { v = make(); G.set(key, v); } return v; };
    const detail = s * this.dpr > 0.75;
    g.fillStyle = grad('fin', () => { const f = g.createLinearGradient(-3, top - 9, 3, top - 3); f.addColorStop(0, '#fff3b0'); f.addColorStop(1, '#d39a1c'); return f; }); g.strokeStyle = INK; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(0, top - 10); g.lineTo(3.2, top - 4.5); g.lineTo(0, top - 1.5); g.lineTo(-3.2, top - 4.5); g.closePath(); g.fill(); g.stroke();
    // cloth: a swallow-tailed flag, a pennant that tapers to a point, or a square standard; the free edge ripples
    const cloth = () => {
      g.beginPath(); g.moveTo(1.5, top);
      if (shape === 'pennant') {
        g.bezierCurveTo(9, top + 2 + wave(0.4), 17, top + h / 2 - 4 - wave(0.7), w + 4, top + h / 2 + wave(1));
        g.bezierCurveTo(17, top + h / 2 + 4 - wave(0.7), 9, top + h - 2 + wave(0.4), 1.5, top + h);
      } else {
        g.bezierCurveTo(9, top + wave(0.4), 17, top - wave(0.7), w + 1, top + wave(1));
        if (shape === 'square') g.bezierCurveTo(w + 1 + wave(1) * 0.5, top + h / 3, w + 1 - wave(1) * 0.5, top + h * 2 / 3, w + 1, top + h + wave(1));
        else { g.lineTo(w - 4 + wave(1) * 0.3, top + h / 2 + wave(1) * 0.5); g.lineTo(w + 1, top + h + wave(1)); }
        g.bezierCurveTo(17, top + h - wave(0.7), 9, top + h + wave(0.4), 1.5, top + h);
      }
      g.closePath();
    };
    if (sel) { g.save(); g.shadowColor = 'rgba(255,255,255,0.9)'; g.shadowBlur = 10; cloth(); g.fillStyle = '#ffffff'; g.fill(); g.restore(); }
    const base = routing ? '#f1ece2' : col.base;
    cloth(); g.fillStyle = grad(base, () => { const c = g.createLinearGradient(0, top, 0, top + h); c.addColorStop(0, shade(base, 0.22)); c.addColorStop(0.55, base); c.addColorStop(1, shade(base, -0.22)); return c; }); g.fill();
    if (detail) {   // folds: soft light and dark bands following the ripple, and a darker hem (too small to see far away)
      g.save(); cloth(); g.clip();
      for (let k = 0; k < 3; k++) { const fx = 6 + k * 7 + wave(0.3 + k * 0.3) * 0.5; g.fillStyle = k % 2 ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.14)'; g.fillRect(fx, top - 4, 3.2, h + 8); }
      g.fillStyle = grad('hem' + base, () => shade(base, -0.3)); g.fillRect(1.5, top + h - 2.2, w + 2, 2.4);
      g.restore();
    }
    cloth(); g.strokeStyle = sel ? '#ffffff' : INK; g.lineWidth = sel ? 2.6 : 1.8; g.lineJoin = 'round'; g.stroke();
    if (sel) { g.strokeStyle = INK; g.lineWidth = 0.9; g.stroke(); }
    const pen = shape === 'pennant';   // a pennant narrows, so its emblem sits nearer the pole
    roleGlyph(g, sq.role, pen ? 9.5 : 1 + w / 2 - 1.5, top + h / 2 + wave(pen ? 0.4 : 0.55) * 0.6, pen ? 11 : 12.5, routing ? col.dark : '#ffffff');
    // strength bar
    const by = 3;
    g.fillStyle = INK; g.beginPath(); g.roundRect(-1, by, w + 3, 6, 3); g.fill();
    g.fillStyle = '#3a3346'; g.beginPath(); g.roundRect(0.5, by + 1.5, w, 3, 1.5); g.fill();
    const hp = frac > 0.5 ? ['#a6f59a', '#4fc25a'] : frac > 0.25 ? ['#ffe48a', '#e8b021'] : ['#ffa595', '#e0443e'];
    g.fillStyle = grad(hp[1], () => { const c = g.createLinearGradient(0, by + 1.5, 0, by + 4.5); c.addColorStop(0, hp[0]); c.addColorStop(1, hp[1]); return c; }); g.beginPath(); g.roundRect(0.5, by + 1.5, Math.max(1.5, w * frac), 3, 1.5); g.fill();
    if (sq.militia) { g.fillStyle = CREAM; g.strokeStyle = INK; g.lineWidth = 2.5; g.font = '800 10px "Barlow Semi Condensed", system-ui, sans-serif'; g.strokeText('M', w - 7, top + 6); g.fillText('M', w - 7, top + 6); }
    g.restore();
  }
}

function star(g, x, y, r) {
  g.beginPath();
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath(); g.fill(); if (g.lineWidth > 0 && g.strokeStyle === INK.toLowerCase()) g.stroke();
}
// the resource tokens from the interface, as images (vector shapes as a fallback until they have loaded)
const TOKEN_IMG = {};
function yieldIcon(g, type, x, y, size = 15) {
  let im = TOKEN_IMG[type];
  if (!im && typeof Image !== 'undefined') { im = TOKEN_IMG[type] = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(TOKEN_SVG(type)); }
  if (im && im.complete && im.naturalWidth) { g.drawImage(im, x - size / 2, y - size / 2, size, size); return; }
  g.strokeStyle = INK; g.lineWidth = 1.5;
  g.fillStyle = type === 'food' ? '#f0b429' : type === 'wood' ? '#b07a4b' : '#ffd24a';
  g.beginPath(); g.arc(x, y, 5, 0, 6.283); g.fill(); g.stroke();
}

// tile bounds of every region: [x0, y0, x1, y1]
function regionBoxes(m) {
  const box = [];
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const r = m.region[y * m.w + x]; if (r < 0) continue;
    const b = box[r] || (box[r] = [x, y, x, y]);
    if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y;
  }
  return box;
}
