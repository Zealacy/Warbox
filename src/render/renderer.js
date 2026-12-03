// Draws the board, the territory, towns, every soldier, projectiles, effects and squad banners.
// Positions are interpolated between simulation ticks so movement is smooth at any frame rate.
import { NATION_COLORS, ROLES, TICK_RATE } from '../config.js';
import { INK, CREAM, TABLE, rgba, shade } from './palette.js';
import { TILE, MARGIN, renderPlate, renderTerritory, setColorTable } from './terrain.js';
import { UnitSprites, CELL, UNIT, FOOT_Y, roleGlyph } from './sprites.js';
import { Particles } from './particles.js';
import { drawTown, TownSprites } from './towns.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.sprites = new UnitSprites();
    this.towns = new TownSprites();
    this.fx = new Particles();
    this.cam = { x: 0, y: 0, zoom: 1 };
    this.time = 0;
    this.w = 0; this.h = 0; this.dpr = 1;
    this.sorted = [];
    this.territoryCanvas = null;
    this.terrVer = -1;
    this.shake = 0;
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
    this.territoryCanvas = null; this.terrVer = -1;
    this.fitCamera();
  }

  fitCamera() {
    const m = this.map; if (!m) return;
    this.cam.x = m.w / 2; this.cam.y = m.h / 2;
    this.cam.zoom = Math.min(this.w / ((m.w + 2 * MARGIN) * TILE), this.h / ((m.h + 2 * MARGIN) * TILE)) * 0.98;
    this.minZoom = this.cam.zoom * 0.9;
  }

  get ppt() { return TILE * this.cam.zoom; }
  toScreen(x, y) { const p = this.ppt; return [(x - this.cam.x) * p + this.w / 2, (y - this.cam.y) * p + this.h / 2]; }
  toWorld(sx, sy) { const p = this.ppt; return [(sx - this.w / 2) / p + this.cam.x, (sy - this.h / 2) / p + this.cam.y]; }

  zoomAt(sx, sy, factor) {
    const [wx, wy] = this.toWorld(sx, sy);
    this.cam.zoom = Math.max(this.minZoom || 0.3, Math.min(3.2, this.cam.zoom * factor));
    const [nx, ny] = this.toWorld(sx, sy);
    this.cam.x += wx - nx; this.cam.y += wy - ny;
    this.clampCam();
  }
  pan(dxScreen, dyScreen) { const p = this.ppt; this.cam.x -= dxScreen / p; this.cam.y -= dyScreen / p; this.clampCam(); }
  centerOn(x, y) { this.cam.x = x; this.cam.y = y; this.clampCam(); }
  clampCam() {
    const m = this.map; if (!m) return;
    this.cam.x = Math.max(-MARGIN, Math.min(m.w + MARGIN, this.cam.x));
    this.cam.y = Math.max(-MARGIN, Math.min(m.h + MARGIN, this.cam.y));
  }

  // Turn simulation events into effects.
  effects(state, events) {
    const fx = this.fx, col = n => this.colorOf[n] ?? 0;
    for (const e of events) {
      switch (e.type) {
        case 'die': fx.fallen(e.x, e.y, col(e.n), e.age, e.role, e.face, this.sprites); break;
        case 'melee': if (Math.random() < 0.5) fx.spark(e.x, e.y); break;
        case 'fire':
          if (e.kind !== 'arrow') { fx.flash(e.x + (e.tx > e.x ? 0.3 : -0.3), e.y); if (Math.random() < 0.5 || e.role === 'siege') fx.smoke(e.x, e.y, e.role === 'siege'); }
          break;
        case 'impact': if (e.big) { fx.boom(e.x, e.y, true); this.shake = Math.min(6, this.shake + 1.5); } else if (e.kind !== 'arrow') fx.spark(e.x, e.y); break;
        case 'charge': fx.dust(e.x, e.y); fx.dust(e.x, e.y); break;
        case 'captured': fx.confetti(e.x, e.y, [NATION_COLORS[col(e.n)].base, NATION_COLORS[col(e.n)].light, '#ffffff']); fx.wave(e.x, e.y, NATION_COLORS[col(e.n)].base); break;
        case 'claimed': fx.wave(e.x, e.y, NATION_COLORS[col(e.n)].light); break;
        case 'built': fx.ring(e.x, e.y, '#ffffff'); break;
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
    g.fillStyle = TABLE; g.fillRect(0, 0, this.w, this.h);
    if (!this.map) return;
    let ox = 0, oy = 0;
    if (this.shake > 0) { if (this.shakeOn !== false) { ox = (Math.random() - 0.5) * this.shake; oy = (Math.random() - 0.5) * this.shake; } this.shake = Math.max(0, this.shake - dt * 20); }
    g.translate(ox, oy);
    const ppt = this.ppt, z = this.cam.zoom;
    const [px0, py0] = this.toScreen(-MARGIN, -MARGIN);
    g.imageSmoothingEnabled = true;
    // drop shadow of the box on the table
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(px0 + 10, py0 + 14, this.plate.width * z, this.plate.height * z);
    g.drawImage(this.plate, px0, py0, this.plate.width * z, this.plate.height * z);
    if (state.regions) {
      if (this.terrVer !== state.terrVer) {
        this.territoryCanvas = renderTerritory(this.map, state.regions.map(r => r.owner), this.territoryCanvas);
        this.terrVer = state.terrVer;
      }
      g.drawImage(this.territoryCanvas, px0, py0, this.plate.width * z, this.plate.height * z);
    }
    const view = { ppt, w: this.w, h: this.h, toScreen: (x, y) => this.toScreen(x, y) };
    this.fx.draw(g, view, this.fx.ground, this.sprites);

    // selection markers under squads
    if (ui.selected && ui.selected.size) {
      for (const sq of state.squads) {
        if (!ui.selected.has(sq.id)) continue;
        const col = NATION_COLORS[this.colorOf[sq.n] ?? 0];
        g.strokeStyle = rgba('#ffffff', 0.9); g.lineWidth = 2;
        for (const s of sq._m) {
          const [sx, sy] = this.toScreen(s.px + (s.x - s.px) * alpha, s.py + (s.y - s.py) * alpha);
          const r = ROLES[s.role].radius * ppt * 1.05;
          g.beginPath(); g.ellipse(sx, sy, r * 1.2, r * 0.55, 0, 0, 6.283); g.stroke();
        }
        if (sq.order.kind === 'move' || sq.st === 'move') {
          const [ax, ay] = this.toScreen(sq.x, sq.y), [gx, gy] = this.toScreen(sq.order.gx, sq.order.gy);
          g.setLineDash([6, 6]); g.strokeStyle = rgba(col.light, 0.8); g.lineWidth = 2;
          g.beginPath(); g.moveTo(ax, ay); g.lineTo(gx, gy); g.stroke(); g.setLineDash([]);
        }
      }
    }

    // y-sorted world objects: towns and soldiers
    const list = this.sorted; list.length = 0;
    const margin = 2;
    const [wx0, wy0] = this.toWorld(-60, -60), [wx1, wy1] = this.toWorld(this.w + 60, this.h + 90);
    if (state.regions) for (const R of state.regions) {
      const M = this.map.regions[R.id];
      if (M.cx < wx0 - margin || M.cx > wx1 + margin || M.cy < wy0 - margin || M.cy > wy1 + margin) continue;
      list.push({ y: M.cy + 0.2, town: R, M });
    }
    for (const s of state.soldiers) {
      const x = s.px + (s.x - s.px) * alpha, y = s.py + (s.y - s.py) * alpha;
      if (x < wx0 || x > wx1 || y < wy0 || y > wy1) continue;
      list.push({ y, x, s });
    }
    list.sort((a, b) => a.y - b.y);
    const k = ppt / UNIT, cw = CELL * k, ch = CELL * k, fy = FOOT_Y * k;
    const sheet = this.sprites.canvas, t = this.time;
    for (const it of list) {
      if (it.town) { drawTown(g, this, state, it.town, it.M, ppt, t); continue; }
      const s = it.s;
      const N = state.nations[s.n];
      const color = this.colorOf[s.n] ?? 0, age = N ? N.age : 0;
      const walking = s.mv === 1;
      const frame = walking ? ((t * 7 + s.id * 0.37) | 0) & 1 : 0;
      const [sx, sy] = this.toScreen(it.x, it.y);
      let bob = walking ? -Math.abs(Math.sin(t * 13 + s.id)) * 1.4 * k * 2 : 0;
      if (s.atk > 3) bob -= 1.5 * k;
      const [srcx, srcy] = this.sprites.src(color, age, s.role, frame, s.face);
      g.drawImage(sheet, srcx, srcy, CELL, CELL, sx - cw / 2, sy - fy + bob, cw, ch);
      if (s.hit > 2) { g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(sx, sy - fy * 0.55, cw * 0.18, 0, 6.283); g.fill(); }
    }

    // projectiles
    for (const p of state.projectiles) {
      const u = Math.min(1, (p.t + alpha) / p.dur);
      const tgt = p.tgt >= 0 && state._byId ? state._byId.get(p.tgt) : null;
      const tx = tgt ? tgt.x : p.tx, ty = tgt ? tgt.y - 0.35 : p.ty - 0.2;
      const x = p.x0 + (tx - p.x0) * u, yy = p.y0 + (ty - p.y0) * u;
      const arc = p.kind === 'shell' ? Math.sin(u * Math.PI) * Math.min(4, p.dur / TICK_RATE * 3.5) : p.kind === 'arrow' ? Math.sin(u * Math.PI) * 0.8 : p.kind === 'rocket' ? Math.sin(u * Math.PI) * 2 : 0;
      const [sx, sy] = this.toScreen(x, yy - arc);
      if (p.kind === 'shell' || p.kind === 'rocket') {
        const [hx, hy] = this.toScreen(x, yy);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(hx, hy, 0.18 * ppt, 0.08 * ppt, 0, 0, 6.283); g.fill();
        if (p.kind === 'rocket' && Math.random() < 0.5) this.fx.smoke(x, yy - arc + 0.4, false);
        g.fillStyle = p.kind === 'rocket' ? '#ffcf5a' : '#2b2630'; g.strokeStyle = INK; g.lineWidth = 1.5;
        g.beginPath(); g.arc(sx, sy, Math.max(2.5, 0.13 * ppt), 0, 6.283); g.fill(); g.stroke();
      } else {
        const du = Math.min(1, u + 0.08);
        const [ex, ey] = this.toScreen(p.x0 + (tx - p.x0) * du, p.y0 + (ty - p.y0) * du - (p.kind === 'arrow' ? Math.sin(du * Math.PI) * 0.8 : 0));
        const dx = ex - sx, dy = ey - sy, d = Math.hypot(dx, dy) || 1, len = p.kind === 'arrow' ? 0.45 * ppt : 0.6 * ppt;
        g.strokeStyle = p.kind === 'arrow' ? '#3b2a1c' : '#ffe27a'; g.lineWidth = p.kind === 'arrow' ? 1.8 : 2.2;
        g.beginPath(); g.moveTo(sx - dx / d * len, sy - dy / d * len); g.lineTo(sx, sy); g.stroke();
      }
    }
    this.fx.draw(g, view, this.fx.air, this.sprites);

    // squad banners (screen space)
    this.banners = [];
    for (const sq of state.squads) {
      if (!sq._m.length) continue;
      const ax = sq.px + (sq.x - sq.px) * alpha, ay = sq.py + (sq.y - sq.py) * alpha;
      const [sx, sy0] = this.toScreen(ax, ay);
      if (sx < -40 || sx > this.w + 40 || sy0 < -60 || sy0 > this.h + 60) continue;
      const rows = Math.ceil(sq.size / Math.min(ROLES[sq.role].cols, sq.size)), depth = rows * ROLES[sq.role].spacing;
      const sy = sy0 - Math.max(30, (depth / 2 + 1.1) * ppt);
      const sel = ui.selected && ui.selected.has(sq.id);
      this.drawBanner(g, sq, sx, sy, sel, state);
      this.banners.push({ id: sq.id, x: sx, y: sy, n: sq.n });
    }

    this.drawLabels(g, state, ui);
    // overlays from the UI: hovered region, order marker, box select
    if (ui.marker && this.time - ui.marker.t < 0.6) {
      const [mx, my] = this.toScreen(ui.marker.x, ui.marker.y), u = (this.time - ui.marker.t) / 0.6;
      g.strokeStyle = rgba(ui.marker.col || '#ffffff', 1 - u); g.lineWidth = 3;
      g.beginPath(); g.ellipse(mx, my, 10 + u * 22, 5 + u * 11, 0, 0, 6.283); g.stroke();
    }
    if (ui.box) {
      const { x0, y0, x1, y1 } = ui.box;
      g.fillStyle = rgba('#ffffff', 0.12); g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.setLineDash([6, 4]);
      g.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
      g.strokeRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); g.setLineDash([]);
    }
  }

  // Region labels: yield icon, name, rich star; the hovered or selected region gets a bright outline.
  drawLabels(g, state, ui) {
    if (!state.regions || state.mode === 'battle') return;
    const ppt = this.ppt;
    for (const rid of [ui.hoverRegion, ui.region]) if (rid >= 0) this.outlineRegion(g, rid, rid === ui.region ? '#ffffff' : 'rgba(255,255,255,0.55)', rid === ui.region ? 3.5 : 2.5);
    if (ppt < 16) return;
    g.font = `600 ${Math.round(Math.min(14, 9 + ppt * 0.12))}px Fredoka, "Trebuchet MS", system-ui, sans-serif`;
    g.textAlign = 'left'; g.textBaseline = 'middle';
    for (const R of state.regions) {
      const M = this.map.regions[R.id];
      const [sx, sy0] = this.toScreen(M.cx, M.cy + 1.25);
      if (sx < -80 || sx > this.w + 80 || sy0 < -40 || sy0 > this.h + 40) continue;
      const sy = Math.round(sy0), name = M.name, tw = g.measureText(name).width, w = tw + 26 + (M.rich ? 14 : 0), h = 19;
      const own = R.owner > 0 ? NATION_COLORS[this.colorOf[R.owner] ?? 0] : null;
      g.fillStyle = own ? own.base : 'rgba(255,245,225,0.92)'; g.strokeStyle = INK; g.lineWidth = 2;
      g.beginPath(); g.roundRect(sx - w / 2, sy - h / 2, w, h, 9); g.fill(); g.stroke();
      yieldIcon(g, M.type, sx - w / 2 + 11, sy);
      g.fillStyle = own ? '#ffffff' : INK; g.fillText(name, sx - w / 2 + 20, sy + 1);
      if (M.rich) { g.fillStyle = '#ffd24a'; star(g, sx + w / 2 - 10, sy, 5.5); }
    }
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

  drawBanner(g, sq, x, y, sel, state) {
    const col = NATION_COLORS[this.colorOf[sq.n] ?? 0];
    const w = 24, h = 17, alive = sq._m.length, frac = alive / sq.size;
    const routing = sq.st === 'rout';
    g.save();
    g.translate(Math.round(x), Math.round(y));
    if (sel) g.translate(0, -3);
    // pole
    g.fillStyle = INK; g.fillRect(-1.5, -h, 3, h + 12);
    // flag
    g.fillStyle = routing ? '#f4f1ea' : col.base; g.strokeStyle = sel ? '#ffffff' : INK; g.lineWidth = sel ? 3 : 2;
    g.beginPath(); g.roundRect(1, -h - 2, w, h, 3); g.fill(); g.stroke();
    if (sel) { g.strokeStyle = INK; g.lineWidth = 1; g.stroke(); }
    roleGlyph(g, sq.role, 1 + w / 2, -h - 2 + h / 2, 13, routing ? col.dark : '#ffffff');
    // strength bar
    g.fillStyle = INK; g.fillRect(1, -3, w, 5);
    g.fillStyle = frac > 0.5 ? '#7fe07a' : frac > 0.25 ? '#ffd24a' : '#ff6a5a';
    g.fillRect(2, -2, (w - 2) * frac, 3);
    if (sq.militia) { g.fillStyle = CREAM; g.font = '700 9px Fredoka, system-ui, sans-serif'; g.fillText('M', w - 6, -h + 4); }
    g.restore();
  }
}

function star(g, x, y, r) {
  g.beginPath();
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.4; g.stroke();
}
function yieldIcon(g, type, x, y) {
  g.strokeStyle = INK; g.lineWidth = 1.5;
  if (type === 'food') {
    g.fillStyle = '#f0b429';
    for (const [dx, dy] of [[0, -4], [-2.5, -1], [2.5, -1], [-2.5, 2.5], [2.5, 2.5]]) { g.beginPath(); g.ellipse(x + dx, y + dy, 2, 2.8, 0, 0, 6.283); g.fill(); g.stroke(); }
  } else if (type === 'wood') {
    g.fillStyle = '#b07a4b'; g.beginPath(); g.roundRect(x - 6, y - 3.5, 11, 7, 3.5); g.fill(); g.stroke();
    g.fillStyle = '#f2d792'; g.beginPath(); g.ellipse(x + 5, y, 2.3, 3.5, 0, 0, 6.283); g.fill(); g.stroke();
  } else {
    g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(x, y, 5.5, 0, 6.283); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x, y - 3); g.lineTo(x, y + 3); g.stroke();
  }
}
