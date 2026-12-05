// Towns and buildings: painted toy models in a three-quarter view whose architecture follows the owner's age
// (timber and thatch, then stone and tile, brick and smokestacks, glass and concrete), plus capitals, barracks,
// forts, markets, workshops, bandit camps and building sites. Every model is drawn once into a cached canvas.
import { NATION_COLORS } from '../config.js';
import { INK, rgba, shade } from './palette.js';

const PX = 30;              // model units per world tile
const RES = 3;              // canvas pixels per model unit, so buildings stay sharp up close
const ZX = 0.5, ZY = 0.36;  // depth is drawn up and to the right

const MAT = {
  plaster: '#f5ead0', whitewash: '#fbf6ea', timber: '#6e4a2c', wood: '#b07a43', woodDark: '#7d5431', log: '#9a6a3c',
  stone: '#cfc8b8', stoneDark: '#a8a090', brick: '#c0603f', brickDark: '#9a4630', slate: '#5f6778',
  concrete: '#dfe3e8', concreteDark: '#b9c0c9', glass: '#9fd6ff', glassDark: '#5f9fd6', lit: '#ffe39a',
  door: '#5a3d2b', metal: '#8d95a1', metalDark: '#5c6470', olive: '#7f8c5a', sand: '#d9c08a', dirt: '#b99a6b',
  fire: '#ff8a2a', flame: '#ffd34d', straw: '#e2bd5c', canvas: '#efe3c4',
};

// ------------------------------------------------------------------ drawing kit
function hull(pts) {   // convex hull of screen points (monotone chain)
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

// A model drawn in toy units: x to the right, y up, z away from the viewer; (0, 0, 0) is the anchor on the ground.
class Toy {
  constructor(g, ax, ay) { this.g = g; this.ax = ax; this.ay = ay; this.smoke = []; }
  P(x, y, z) { return [this.ax + x + z * ZX, this.ay - y - z * ZY]; }
  trace(pts) { const g = this.g; g.beginPath(); pts.forEach((p, i) => { const [sx, sy] = this.P(p[0], p[1], p[2]); if (i) g.lineTo(sx, sy); else g.moveTo(sx, sy); }); g.closePath(); }
  face(pts, fill, lw = 1.4) { const g = this.g; this.trace(pts); g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); } }
  line(pts, col = INK, lw = 1) {
    const g = this.g; g.beginPath();
    pts.forEach((p, i) => { const [sx, sy] = this.P(p[0], p[1], p[2]); if (i) g.lineTo(sx, sy); else g.moveTo(sx, sy); });
    g.lineWidth = lw; g.strokeStyle = col; g.stroke();
  }
  shape2d(pts, fill, lw = 1.4) { const g = this.g; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); } }

  // soft shadow on the ground, cast down and to the right
  shadow(x, z, w, d, k = 1) {
    const g = this.g;
    for (const [grow, a] of [[2.2, 0.1], [1, 0.14]]) {
      g.fillStyle = rgba('#1b1426', a * k);
      this.trace([[x - grow + 2, 0, z - grow - 1.5], [x + w + grow + 3, 0, z - grow - 1.5], [x + w + grow + 3, 0, z + d + grow], [x - grow + 2, 0, z + d + grow]]);
      g.fill();
    }
  }
  ground(x, z, w, d, col, lw = 1.2) { this.face([[x, 0, z], [x + w, 0, z], [x + w, 0, z + d], [x, 0, z + d]], col, lw); }

  // a block: front, right side and top faces
  box(x, z, w, d, y, h, col, o = {}) {
    const X = x + w, Z = z + d, Y = y + h, lw = o.lw ?? 1.4;
    if (o.top !== false) this.face([[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], o.topCol || shade(col, 0.16), lw);
    this.face([[X, y, z], [X, y, Z], [X, Y, Z], [X, Y, z]], o.sideCol || shade(col, -0.2), lw);
    this.face([[x, y, z], [X, y, z], [X, Y, z], [x, Y, z]], col, lw);
  }
  // pitched roof with its ridge running left to right; returns the front slope for texturing
  roofX(x, z, w, d, y, rh, col, gable, o = 1.6) {
    const X = x + w, Z = z + d, mz = z + d / 2, drop = o * rh / (d / 2);
    this.face([[x - o, y - drop, Z + o], [X + o, y - drop, Z + o], [X + o, y + rh, mz], [x - o, y + rh, mz]], shade(col, -0.3));
    this.face([[X, y, z], [X, y, Z], [X, y + rh, mz]], shade(gable, -0.2));
    const s = { a: [x - o, y - drop, z - o], b: [X + o, y - drop, z - o], c: [X + o, y + rh, mz], d: [x - o, y + rh, mz] };
    this.face([s.a, s.b, s.c, s.d], col);
    return s;
  }
  // pitched roof with its gable facing the viewer
  roofZ(x, z, w, d, y, rh, col, gable, o = 1.4) {
    const X = x + w, Z = z + d, mx = x + w / 2, drop = o * rh / (w / 2);
    this.face([[x - o, y - drop, z], [mx, y + rh, z], [mx, y + rh, Z + o], [x - o, y - drop, Z + o]], shade(col, 0.1));
    this.face([[X + o, y - drop, z], [mx, y + rh, z], [mx, y + rh, Z + o], [X + o, y - drop, Z + o]], shade(col, -0.14));
    this.face([[x, y, z], [X, y, z], [mx, y + rh, z]], gable);
    this.line([[x - o, y - drop, z], [mx, y + rh, z], [X + o, y - drop, z]], shade(col, -0.35), 2.2);
    this.line([[x - o, y - drop, z], [mx, y + rh, z], [X + o, y - drop, z]], INK, 1);
    return { x, X, mx, y, rh };
  }
  // four-sided pyramid roof
  pyramid(x, z, w, d, y, rh, col, o = 1) {
    const X = x + w + o, Z = z + d + o, x0 = x - o, z0 = z - o, top = [x + w / 2, y + rh, z + d / 2];
    this.face([[x0, y, Z], [X, y, Z], top], shade(col, -0.3));
    this.face([[x0, y, z0], [x0, y, Z], top], shade(col, 0.12));
    this.face([[X, y, z0], [X, y, Z], top], shade(col, -0.18));
    this.face([[x0, y, z0], [X, y, z0], top], col);
  }
  // roof tiles, shingles or thatch on a slope from roofX
  texture(s, rows, col, kind = 'tile') {
    const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    for (let r = 1; r < rows; r++) {
      const t = r / rows, L = lerp(s.a, s.d, t), R = lerp(s.b, s.c, t);
      this.line([L, R], col, kind === 'thatch' ? 0.9 : 0.8);
      if (kind === 'tile') {
        const L2 = lerp(s.a, s.d, (r - 1) / rows), n = Math.round((s.b[0] - s.a[0]) / 3.2);
        for (let k = 1; k < n; k++) { const f = (k + (r % 2) * 0.5) / n; if (f >= 1) continue; this.line([lerp(L, R, f), lerp(L2, lerp(s.b, s.c, (r - 1) / rows), f)], col, 0.6); }
      }
    }
    if (kind === 'thatch') {
      const n = Math.round((s.b[0] - s.a[0]) / 2.2);
      for (let k = 1; k < n; k++) { const f = k / n, A = lerp(s.a, s.b, f), B = lerp(s.d, s.c, f); this.line([A, lerp(A, B, 0.35)], col, 0.6); }
    }
  }

  // windows and doors on the front (at depth z) or on the right side (at x = X)
  win(x, y, w, h, z, col = MAT.glass, o = {}) {
    if (o.frame) this.face([[x - 0.7, y - 0.7, z], [x + w + 0.7, y - 0.7, z], [x + w + 0.7, y + h + 0.7, z], [x - 0.7, y + h + 0.7, z]], o.frame, 0);
    this.face([[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]], col, 1.1);
    if (o.cross) { this.line([[x + w / 2, y, z], [x + w / 2, y + h, z]], INK, 0.7); this.line([[x, y + h / 2, z], [x + w, y + h / 2, z]], INK, 0.7); }
    if (o.shutters) { this.face([[x - 2, y, z], [x - 0.3, y, z], [x - 0.3, y + h, z], [x - 2, y + h, z]], o.shutters, 0.9); this.face([[x + w + 0.3, y, z], [x + w + 2, y, z], [x + w + 2, y + h, z], [x + w + 0.3, y + h, z]], o.shutters, 0.9); }
    if (o.sill) this.line([[x - 0.8, y - 0.4, z], [x + w + 0.8, y - 0.4, z]], o.sill, 1.3);
  }
  winS(X, z, y, w, h, col = MAT.glass) { this.face([[X, y, z], [X, y, z + w], [X, y + h, z + w], [X, y + h, z]], shade(col, -0.15), 1); }
  arch(x, y, w, h, z, col) {   // arched opening on a front face
    const g = this.g, r = w / 2, [cx, cy] = this.P(x + r, y + h - r, z), [lx, ly] = this.P(x, y, z), [rx] = this.P(x + w, y, z);
    g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx, cy); g.arc(cx, cy, r, Math.PI, 0); g.lineTo(rx, ly); g.closePath();
    g.fillStyle = col; g.fill(); g.lineWidth = 1.1; g.strokeStyle = INK; g.stroke();
  }
  // battlements along the front and right edges of a block's top
  merlons(x, z, w, d, y, col, s = 2.4, gap = 2.2, all = true) {
    const step = s + gap;
    if (all) for (let k = 0; k * step + s <= w + 0.01; k++) this.box(x + k * step, z + d - s, s, s, y, s, col, { lw: 1 });
    for (let k = Math.floor((d - s) / step); k >= 0; k--) this.box(x + w - s, z + k * step, s, s, y, s, col, { lw: 1 });
    for (let k = 0; k * step + s <= w + 0.01; k++) this.box(x + k * step, z, s, s, y, s, col, { lw: 1 });
  }

  // round things: a ring of points in the ground plane at height y
  ring(cx, cz, r, y, n = 28) { const out = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; out.push(this.P(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r)); } return out; }
  shaded(pts, col, lw = 1.4) {
    const g = this.g, xs = pts.map(p => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
    const gr = g.createLinearGradient(x0, 0, x1, 0);
    gr.addColorStop(0, shade(col, 0.18)); gr.addColorStop(0.45, col); gr.addColorStop(1, shade(col, -0.28));
    this.shape2d(pts, gr, lw);
  }
  cyl(cx, cz, r, y, h, col, top = true, lw = 1.4) {
    this.shaded(hull(this.ring(cx, cz, r, y).concat(this.ring(cx, cz, r, y + h))), col, lw);
    if (top) this.shape2d(this.ring(cx, cz, r, y + h), shade(col, 0.16), Math.min(lw, 1.2));
  }
  // a pole, plank or stake: a coloured stroke with an ink edge
  stick(a, b, col, w = 1.6) { this.line([a, b], INK, w + 1); this.line([a, b], col, w); }
  cone(cx, cz, r, y, h, col) { this.shaded(hull(this.ring(cx, cz, r, y).concat([this.P(cx, y + h, cz)])), col); }
  dome(cx, cz, r, y, col) {
    const pts = [];
    for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI / 2; pts.push(...this.ring(cx, cz, r * Math.cos(a) + 0.001, y + r * Math.sin(a), 20)); }
    const h = hull(pts), g = this.g, [tx, ty] = this.P(cx - r * 0.3, y + r * 0.7, cz);
    const gr = g.createRadialGradient(tx, ty, 0.5, tx, ty, r * 1.6);
    gr.addColorStop(0, shade(col, 0.45)); gr.addColorStop(0.5, col); gr.addColorStop(1, shade(col, -0.3));
    this.shape2d(h, gr, 1.4);
  }
  // a flag on a pole; the cloth ripples a little
  flag(x, y, z, h, col, big = 1) {
    this.line([[x, y, z], [x, y + h, z]], INK, 1.6);
    const [px, py] = this.P(x, y + h, z), W = 9 * big, H = 5.5 * big;
    this.shape2d([[px, py], [px + W * 0.5, py - 1], [px + W, py + 0.6], [px + W * 0.95, py + H * 0.5], [px + W, py + H + 0.4], [px + W * 0.5, py + H - 0.6], [px, py + H]], col, 1.2);
    this.g.beginPath(); this.g.arc(px, py - 0.6, 1.2, 0, Math.PI * 2); this.g.fillStyle = '#ffd24a'; this.g.fill(); this.g.lineWidth = 0.8; this.g.strokeStyle = INK; this.g.stroke();
  }
  banner(x, y, z, w, h, col) {   // cloth hanging on a front wall
    this.face([[x, y + h, z], [x + w, y + h, z], [x + w, y + 1.5, z], [x + w / 2, y, z], [x, y + 1.5, z]], col, 1);
  }
  chimney(x, z, y, h, col = MAT.stone, smoke = true) {
    this.box(x, z, 2.6, 2.6, y, h, col, { lw: 1.1 });
    if (smoke) this.smoke.push(this.P(x + 1.3, y + h + 0.5, z + 1.3));
  }
  logEnd(x, y, z, r) {   // a sawn log seen end on
    const g = this.g, [px, py] = this.P(x, y, z);
    g.beginPath(); g.arc(px, py, r, 0, Math.PI * 2); g.fillStyle = '#e8c58c'; g.fill(); g.lineWidth = 0.9; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.arc(px, py, r * 0.45, 0, Math.PI * 2); g.lineWidth = 0.5; g.strokeStyle = rgba(INK, 0.45); g.stroke();
  }
  barrel(x, z, col = MAT.wood) { this.cyl(x, z, 1.5, 0, 3.4, col); this.line([[x - 1.5, 1.1, z], [x + 1.5, 1.1, z]], INK, 0.6); }
  crate(x, z, s = 3, col = MAT.wood) { this.box(x, z, s, s, 0, s, col, { lw: 1 }); this.line([[x, 0, z], [x + s, s, z]], shade(col, -0.35), 0.7); }
}

// ------------------------------------------------------------------ houses
function house(t, age, col, v) {
  const roof = col.base, trim = col.dark;
  if (age === 0) {
    if (v === 0) {        // timber-framed cottage under a tiled roof
      t.shadow(-10, -6, 20, 12);
      t.box(-10, -6, 20, 12, 0, 10, MAT.plaster);
      for (const x of [-10, -3.5, 3.5, 10]) t.line([[x, 0, -6], [x, 10, -6]], MAT.timber, 1.3);
      t.line([[-10, 5, -6], [10, 5, -6]], MAT.timber, 1.2); t.line([[-10, 0, -6], [-3.5, 5, -6]], MAT.timber, 1); t.line([[3.5, 5, -6], [10, 10, -6]], MAT.timber, 1);
      t.win(-1.8, 0, 3.6, 6.2, -6, MAT.door);
      t.win(5, 5.6, 3, 2.8, -6, MAT.lit, { cross: true, shutters: trim });
      t.win(-8, 5.6, 3, 2.8, -6, MAT.lit, { cross: true });
      const s = t.roofX(-10, -6, 20, 12, 10, 8, roof, MAT.plaster); t.texture(s, 4, shade(roof, -0.3));
      t.chimney(5, 1, 13, 6);
    } else if (v === 1) { // gable-fronted cottage with a woodpile
      t.shadow(-8, -7, 16, 14);
      t.box(-8, -7, 16, 14, 0, 9, MAT.plaster);
      t.line([[-8, 9, -7], [8, 9, -7]], MAT.timber, 1.4);
      t.win(-2, 0, 4, 6, -7, MAT.door);
      const r = t.roofZ(-8, -7, 16, 14, 9, 9, roof, MAT.plaster);
      t.win(-1.3, 11, 2.6, 2.6, -7, MAT.lit, { cross: true });
      t.winS(8, -3, 3.5, 3, 3, MAT.lit);
      t.box(8.6, -7, 1, 7, 0, 5.6, MAT.woodDark, { lw: 0.8 });
      for (let k = 0; k < 3; k++) for (let j = 0; j < 3 - k; j++) t.logEnd(11 + j * 2.3 + k * 1.15, 1.1 + k * 2, -7.4, 1.15);
      void r;
    } else {              // log longhouse with a barrel by the door
      t.shadow(-12, -5, 24, 10);
      t.box(-12, -5, 24, 10, 0, 8, MAT.log);
      for (let y = 1.6; y < 8; y += 1.6) t.line([[-12, y, -5], [12, y, -5]], shade(MAT.log, -0.3), 0.6);
      t.win(-1.8, 0, 3.6, 5.8, -5, MAT.door);
      t.win(-8.5, 3.4, 3, 2.4, -5, MAT.lit); t.win(5.5, 3.4, 3, 2.4, -5, MAT.lit);
      const s = t.roofX(-12, -5, 24, 10, 8, 7, roof, MAT.log); t.texture(s, 3, shade(roof, -0.3));
      t.barrel(-5, -7.5);
    }
  } else if (age === 1) {
    if (v === 0) {        // two-storey townhouse with shutters
      t.shadow(-9, -6, 18, 12);
      t.box(-9, -6, 18, 12, 0, 17, MAT.whitewash);
      t.line([[-9, 8.5, -6], [9, 8.5, -6]], MAT.stoneDark, 1);
      t.win(-1.8, 0, 3.6, 6.4, -6, trim); t.line([[-2.8, 6.8, -6], [2.8, 6.8, -6]], INK, 1);
      for (const x of [-6.5, 4]) { t.win(x, 2.2, 2.6, 3.6, -6, MAT.glass, { shutters: trim, cross: true }); t.win(x, 10.8, 2.6, 3.6, -6, MAT.glass, { shutters: trim, cross: true }); }
      t.win(-1.3, 10.8, 2.6, 3.6, -6, MAT.glass, { cross: true });
      t.winS(9, -3, 10.8, 2.6, 3.4); t.winS(9, 1.5, 10.8, 2.6, 3.4);
      const s = t.roofX(-9, -6, 18, 12, 17, 7, roof, MAT.whitewash); t.texture(s, 4, shade(roof, -0.3));
      t.chimney(-6, 1, 19, 5);
    } else if (v === 1) { // tall merchant's house with a stepped gable
      t.shadow(-7, -7, 14, 14);
      t.box(-7, -7, 14, 14, 0, 17, MAT.stone);
      t.roofZ(-7, -7, 14, 14, 17, 10, roof, MAT.stone, 0.8);
      for (const [x, y] of [[-7, 17], [-5, 20], [-3, 23]]) t.box(x, -7.6, 2.4, 1.2, y, 2.6, MAT.stone, { lw: 1 });
      for (const [x, y] of [[4.6, 17], [2.6, 20], [0.6, 23]]) t.box(x, -7.6, 2.4, 1.2, y, 2.6, MAT.stone, { lw: 1 });
      t.arch(-2, 0, 4, 7, -7, MAT.door);
      for (const x of [-5.5, 2.8]) { t.win(x, 9.5, 2.7, 4, -7, MAT.glass, { cross: true, sill: MAT.stoneDark }); }
      t.win(-1.2, 19, 2.4, 2.8, -7, MAT.lit);
      t.winS(7, -4, 9.5, 2.6, 4); t.winS(7, 1, 9.5, 2.6, 4);
    } else {              // farmhouse with a lower wing
      t.shadow(-11, -6, 22, 12);
      t.box(2, -5, 9, 10, 0, 8, MAT.plaster);
      const s2 = t.roofX(2, -5, 9, 10, 8, 5, shade(roof, -0.08), MAT.plaster); t.texture(s2, 3, shade(roof, -0.35));
      t.box(-11, -6, 13, 12, 0, 13, MAT.whitewash);
      t.win(-6.5, 0, 3.4, 6, -6, MAT.door);
      t.win(-9.5, 7.5, 2.4, 3.2, -6, MAT.glass, { cross: true, shutters: trim }); t.win(-1.8, 7.5, 2.4, 3.2, -6, MAT.glass, { cross: true, shutters: trim });
      t.win(5, 2.5, 3, 3, -5, MAT.glass, { cross: true });
      const s = t.roofX(-11, -6, 13, 12, 13, 7, roof, MAT.whitewash); t.texture(s, 4, shade(roof, -0.3));
      t.chimney(-4, 0, 15, 5);
    }
  } else if (age === 2) {
    const brickLines = (x, z, w, h) => { for (let y = 2; y < h; y += 2) t.line([[x, y, z], [x + w, y, z]], rgba(INK, 0.22), 0.5); };
    if (v === 0) {        // brick terrace, two front doors and smoking chimneys
      t.shadow(-12, -6, 24, 12);
      t.box(-12, -6, 24, 12, 0, 16, MAT.brick); brickLines(-12, -6, 24, 16);
      for (const x of [-9.5, 4.5]) { t.arch(x, 0, 3.4, 6.6, -6, trim); }
      for (const x of [-5, 9]) t.win(x - 1.2, 2.2, 2.4, 3.6, -6, MAT.lit, { cross: true, frame: MAT.stone });
      for (const x of [-9.6, -4.8, 4.4, 9.2]) t.win(x - 1.2, 10, 2.4, 3.6, -6, MAT.lit, { cross: true, frame: MAT.stone });
      t.line([[-12, 8, -6], [12, 8, -6]], MAT.stone, 1.4);
      const s = t.roofX(-12, -6, 24, 12, 16, 6, MAT.slate, MAT.brick); t.texture(s, 4, shade(MAT.slate, -0.3), 'tile');
      t.line([[s.d[0], s.d[1], s.d[2]], [s.c[0], s.c[1], s.c[2]]], roof, 2.2);
      t.chimney(-7, 0, 17, 6, MAT.brickDark); t.chimney(6, 0, 17, 6, MAT.brickDark);
    } else if (v === 1) { // tall narrow house with a mansard roof
      t.shadow(-7, -6, 14, 12);
      t.box(-7, -6, 14, 12, 0, 21, MAT.brick); brickLines(-7, -6, 14, 21);
      t.arch(-1.8, 0, 3.6, 7, -6, trim);
      for (const y of [8.5, 14.5]) for (const x of [-4.8, 2.4]) t.win(x, y, 2.4, 3.8, -6, MAT.lit, { cross: true, frame: MAT.stone });
      t.box(-7.6, -6.6, 15.2, 13.2, 21, 1.2, MAT.stone, { lw: 1 });
      t.face([[-7.2, 22.2, -6.2], [7.2, 22.2, -6.2], [5.6, 27.5, -4], [-5.6, 27.5, -4]], roof);
      t.face([[7.2, 22.2, -6.2], [7.2, 22.2, 6.2], [5.6, 27.5, 4], [5.6, 27.5, -4]], shade(roof, -0.2));
      t.face([[-5.6, 27.5, -4], [5.6, 27.5, -4], [5.6, 27.5, 4], [-5.6, 27.5, 4]], MAT.slate);
      t.win(-1.2, 23.2, 2.4, 2.8, -5.3, MAT.lit);
      t.chimney(2, 0, 27.5, 4, MAT.brickDark);
    } else {              // brick house with a painted porch
      t.shadow(-10, -7, 20, 13);
      t.box(-10, -5, 20, 11, 0, 13, MAT.brick); brickLines(-10, -5, 20, 13);
      t.win(-1.8, 0, 3.6, 6.4, -5, trim);
      for (const x of [-8, 5.4]) t.win(x, 2.4, 2.8, 3.6, -5, MAT.lit, { cross: true, frame: MAT.stone });
      for (const x of [-8, -1.4, 5.4]) t.win(x, 8.4, 2.8, 3, -5, MAT.lit, { cross: true, frame: MAT.stone });
      const s = t.roofX(-10, -5, 20, 11, 13, 6, MAT.slate, MAT.brick); t.texture(s, 3, shade(MAT.slate, -0.3));
      for (const x of [-9, -4, 4, 9]) t.box(x - 0.5, -8.5, 1, 1, 0, 7, '#ffffff', { lw: 0.9 });
      t.face([[-10, 7, -9.5], [10, 7, -9.5], [10, 8.6, -5], [-10, 8.6, -5]], roof);
      t.chimney(5, 0, 15, 5, MAT.brickDark);
    }
  } else {
    if (v === 0) {        // apartment block with coloured balconies
      t.shadow(-10, -8, 20, 16);
      t.box(-10, -8, 20, 16, 0, 28, MAT.concrete);
      t.win(-2, 0, 4, 5, -8, MAT.glassDark);
      for (let f = 0; f < 4; f++) {
        const y = 6 + f * 5.4;
        for (const x of [-8, -2.4, 3.2]) t.win(x, y, 4.6, 3.2, -8, f % 2 ? MAT.glass : MAT.lit);
        t.box(-9, -9.6, 18, 1.6, y - 1, 1.2, col.base, { lw: 0.9 });
        t.winS(10, -6, y, 3.4, 3.2); t.winS(10, 0, y, 3.4, 3.2);
      }
      t.box(-10.4, -8.4, 20.8, 16.8, 28, 1.2, MAT.concreteDark, { lw: 1 });
      t.box(2, -1, 5, 4, 29.2, 2.6, MAT.metal, { lw: 1 });
      t.line([[-6, 29.2, 2], [-6, 31.5, 2]], INK, 1);
      { const [dx, dy] = t.P(-6, 32.5, 2), g = t.g; g.beginPath(); g.ellipse(dx, dy, 2.6, 1.3, -0.5, 0, Math.PI * 2); g.fillStyle = '#f4f6f8'; g.fill(); g.lineWidth = 1; g.strokeStyle = INK; g.stroke(); }
    } else if (v === 1) { // glass-fronted house with solar panels
      t.shadow(-11, -7, 22, 14);
      t.box(1, -6, 10, 12, 0, 8, MAT.whitewash);
      t.win(2.5, 1.2, 7, 5.2, -6, MAT.glass);
      t.box(0.6, -6.4, 10.8, 12.8, 8, 1, col.base, { lw: 1 });
      t.box(-11, -7, 12, 14, 0, 14, MAT.concrete);
      t.win(-9.5, 0, 9, 6.2, -7, MAT.glass); t.line([[-5, 0, -7], [-5, 6.2, -7]], INK, 0.8);
      t.win(-9.5, 8, 9, 4.4, -7, MAT.lit);
      t.box(-11.4, -7.4, 12.8, 14.8, 14, 1, col.base, { lw: 1 });
      t.face([[-9.5, 15.2, -4], [-1, 15.2, -4], [-1, 18, 3], [-9.5, 18, 3]], '#2f4a78', 1);
      for (const x of [-6.7, -3.8]) t.line([[x, 15.2, -4], [x, 18, 3]], '#8fb3e8', 0.6);
    } else {              // slim tower block
      t.shadow(-7, -7, 14, 14);
      t.box(-7, -7, 14, 14, 0, 40, MAT.glassDark, { topCol: MAT.concreteDark, sideCol: shade(MAT.glassDark, -0.25) });
      for (let y = 4; y < 40; y += 4) t.line([[-7, y, -7], [7, y, -7]], rgba('#ffffff', 0.5), 0.7);
      for (const x of [-3.5, 0, 3.5]) t.line([[x, 0, -7], [x, 40, -7]], rgba(INK, 0.35), 0.6);
      for (let y = 4; y < 40; y += 4) t.line([[7, y, -7], [7, y, 7]], rgba('#ffffff', 0.3), 0.6);
      for (let k = 0; k < 7; k++) t.win(-3 + (k % 3) * 3.5, 6 + ((k * 5) % 8) * 4, 2.4, 2.4, -7, MAT.lit, {});
      t.box(-7.4, -7.4, 14.8, 14.8, 40, 2, col.base, { lw: 1 });
      t.win(-2, 0, 4, 4, -7, MAT.door);
      t.line([[3, 42, 3], [3, 47, 3]], INK, 1); t.g.fillStyle = '#ff4a3d'; const [lx, ly] = t.P(3, 47, 3); t.g.beginPath(); t.g.arc(lx, ly, 0.9, 0, Math.PI * 2); t.g.fill();
    }
  }
}

// ------------------------------------------------------------------ capitals
function keep(t, age, col) {
  if (age === 0) {        // stone castle: curtain wall, central keep, round towers with coloured roofs
    t.shadow(-18, -9, 36, 18);
    t.box(-16, -8, 32, 16, 0, 10, MAT.stone);
    for (let y = 2.5; y < 10; y += 2.5) t.line([[-16, y, -8], [16, y, -8]], rgba(INK, 0.18), 0.5);
    t.merlons(-16, -8, 32, 16, 10, MAT.stone, 2.4, 2.1);
    t.cyl(16, 8, 4.2, 0, 15, MAT.stone); t.cone(16, 8, 5, 15, 9, col.base);
    t.cyl(-16, 8, 4.2, 0, 15, MAT.stone); t.cone(-16, 8, 5, 15, 9, col.base);
    t.box(-7, -2, 14, 9, 10, 15, shade(MAT.stone, 0.05));
    t.merlons(-7, -2, 14, 9, 25, shade(MAT.stone, 0.05), 2.2, 1.8);
    t.win(-1.5, 15, 3, 4.5, -2, '#3b3140'); t.winS(7, 1, 15, 2.4, 4, '#3b3140');
    t.flag(0, 27.2, 2.5, 10, col.base, 1.2);
    t.arch(-4, 0, 8, 8.5, -8, '#3b3140');
    for (let x = -3; x <= 3; x += 1.5) t.line([[x, 0.2, -8], [x, 6.5, -8]], MAT.metal, 0.6);
    t.banner(-12.5, 3, -8, 4, 5.5, col.base); t.banner(8.5, 3, -8, 4, 5.5, col.base);
    t.cyl(16, -8, 4.6, 0, 16, MAT.stone); t.cone(16, -8, 5.4, 16, 10, col.base);
    t.cyl(-16, -8, 4.6, 0, 16, MAT.stone); t.cone(-16, -8, 5.4, 16, 10, col.base);
    t.win(-17, 8, 2, 3.4, -12.5, '#3b3140'); t.win(15, 8, 2, 3.4, -12.5, '#3b3140');
  } else if (age === 1) { // palace inside a bastioned wall, with a cupola
    t.shadow(-19, -10, 38, 20);
    t.box(-17, -9, 34, 18, 0, 6, MAT.stoneDark, { topCol: '#8fc46a' });
    for (const [x, z] of [[-19, -11], [13, -11]]) { t.box(x, z, 6, 6, 0, 7, MAT.stoneDark); t.box(x + 2, z + 2, 2, 1, 7, 1.4, MAT.metalDark, { lw: 0.8 }); }
    t.box(-12, -3, 24, 10, 6, 13, MAT.whitewash);
    for (const x of [-10, -6, 3, 7]) { t.win(x, 8.2, 2.6, 3.6, -3, MAT.glass, { cross: true, frame: MAT.stone }); t.win(x, 13.6, 2.6, 3.4, -3, MAT.glass, { cross: true, frame: MAT.stone }); }
    t.arch(-2, 6, 4, 6.5, -3, col.dark);
    t.winS(12, -1, 13.6, 2.6, 3.4); t.winS(12, 3, 13.6, 2.6, 3.4);
    const s = t.roofX(-12, -3, 24, 10, 19, 6, col.base, MAT.whitewash); t.texture(s, 3, shade(col.base, -0.3));
    t.box(-3, 0, 6, 5, 23, 4, MAT.whitewash, { lw: 1.1 });
    t.dome(0, 2.5, 3.4, 27, col.base);
    t.flag(0, 30.4, 2.5, 7, col.base);
    t.face([[-3, 0, -9], [3, 0, -9], [3, 6, -9], [-3, 6, -9]], shade(MAT.stoneDark, -0.15));
    t.arch(-2.2, 0, 4.4, 5, -9.01, '#3b3140');
  } else if (age === 2) { // brick town hall with a clock tower
    t.shadow(-17, -8, 34, 16);
    t.box(-16, -7, 32, 14, 0, 14, MAT.brick);
    for (let y = 2; y < 14; y += 2) t.line([[-16, y, -7], [16, y, -7]], rgba(INK, 0.2), 0.5);
    t.line([[-16, 7, -7], [16, 7, -7]], MAT.stone, 1.3);
    for (const x of [-14, -10, -6, 4, 8, 12]) { t.arch(x, 1.6, 2.4, 4.4, -7, MAT.lit); t.arch(x, 8.6, 2.4, 4, -7, MAT.lit); }
    const s = t.roofX(-16, -7, 32, 14, 14, 6, MAT.slate, MAT.brick); t.texture(s, 3, shade(MAT.slate, -0.3));
    t.box(-5, -9, 10, 3, 0, 10, MAT.stone);
    for (const x of [-4.4, -1.6, 1.2, 3.8]) t.box(x, -10.6, 0.8, 0.8, 0, 9.6, '#ffffff', { lw: 0.8 });
    t.face([[-5.6, 10, -9.6], [5.6, 10, -9.6], [0, 14, -9.6]], MAT.stone);
    t.box(-4, -2, 8, 7, 14, 16, MAT.stone);
    const [cx, cy] = t.P(0, 25, -2); const g = t.g;
    g.beginPath(); g.arc(cx, cy, 2.8, 0, Math.PI * 2); g.fillStyle = '#fffbe9'; g.fill(); g.lineWidth = 1.1; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy - 2); g.moveTo(cx, cy); g.lineTo(cx + 1.5, cy + 0.5); g.lineWidth = 0.8; g.stroke();
    t.win(-1.4, 17, 2.8, 3.4, -2, MAT.lit);
    t.pyramid(-4, -2, 8, 7, 30, 7, col.base, 0.8);
    t.flag(0, 37, 1.5, 7, col.base);
  } else {                // white capitol with a coloured dome and a colonnade
    t.shadow(-19, -9, 38, 18);
    t.box(-19, -6, 13, 12, 0, 11, MAT.concrete); t.box(6, -6, 13, 12, 0, 11, MAT.concrete);
    for (const x0 of [-18, 7]) for (let k = 0; k < 4; k++) { t.win(x0 + k * 3, 2, 1.8, 3.4, -6, MAT.glass); t.win(x0 + k * 3, 6.4, 1.8, 3, -6, MAT.glass); }
    t.box(-19.3, -6.3, 13.6, 12.6, 11, 1, MAT.concreteDark, { lw: 0.9 }); t.box(5.7, -6.3, 13.6, 12.6, 11, 1, MAT.concreteDark, { lw: 0.9 });
    t.box(-7, -7, 14, 13, 0, 14, MAT.whitewash);
    t.cyl(0, 0, 6, 14, 5, MAT.whitewash);
    t.dome(0, 0, 6, 19, col.base);
    t.cyl(0, 0, 1.4, 24.6, 2.4, MAT.whitewash);
    t.flag(0, 27, 0, 7, col.base);
    t.box(-8, -10, 16, 3, 0, 1.2, MAT.concreteDark, { lw: 0.9 });
    for (let k = 0; k < 6; k++) t.cyl(-6.5 + k * 2.6, -8.6, 0.7, 1.2, 9.6, '#ffffff', false);
    t.face([[-8, 10.8, -10], [8, 10.8, -10], [8, 12.8, -10], [-8, 12.8, -10]], MAT.whitewash, 1);
    t.face([[-8, 12.8, -10], [8, 12.8, -10], [0, 16, -10]], MAT.whitewash, 1);
    t.banner(-3, 2, -7.01, 6, 1.4, col.base);
  }
}

// ------------------------------------------------------------------ military
function barracks(t, age, col) {
  if (age === 0) {        // timber hall, palisade, practice dummy and a spear rack
    t.shadow(-14, -8, 28, 16);
    t.ground(-14, -10, 28, 4, MAT.dirt, 0);
    t.box(-13, -5, 22, 11, 0, 9, MAT.log);
    for (let y = 1.5; y < 9; y += 1.5) t.line([[-13, y, -5], [9, y, -5]], shade(MAT.log, -0.3), 0.6);
    t.win(-3, 0, 6, 6.4, -5, MAT.door); t.line([[0, 0, -5], [0, 6.4, -5]], INK, 0.7);
    const s = t.roofX(-13, -5, 22, 11, 9, 7, col.base, MAT.log); t.texture(s, 4, shade(col.base, -0.32), 'shingle');
    t.banner(-10, 3, -5.01, 3.4, 5, col.light); t.banner(5, 3, -5.01, 3.4, 5, col.light);
    for (let x = 1; x <= 13; x += 2.4) t.stick([x, 0, -9], [x, 4.2, -9], MAT.wood, 1.1);
    t.stick([0.5, 3, -9], [13.5, 3, -9], MAT.wood, 0.9); t.stick([0.5, 1.4, -9], [13.5, 1.4, -9], MAT.wood, 0.9);
    t.line([[-12, 0, -8], [-12, 7, -8]], MAT.woodDark, 1.4); t.line([[-14, 5, -8], [-10, 5, -8]], MAT.woodDark, 1.4);
    t.g.beginPath(); const [hx, hy] = t.P(-12, 8, -8); t.g.arc(hx, hy, 1.4, 0, Math.PI * 2); t.g.fillStyle = MAT.straw; t.g.fill(); t.g.lineWidth = 0.9; t.g.strokeStyle = INK; t.g.stroke();
    for (const x of [-6, -4.5, -3]) t.line([[x, 0, -8.5], [x + 0.6, 9, -8.5]], MAT.woodDark, 0.9);
    t.flag(10, 9, -4, 9, col.base);
  } else if (age === 1) { // stone barracks with a drill yard and stacked muskets
    t.shadow(-15, -9, 30, 17);
    t.ground(-15, -11, 30, 5, MAT.sand, 0);
    t.box(-14, -6, 26, 12, 0, 11, MAT.stone);
    for (let k = 0; k < 6; k++) t.win(-12.5 + k * 4.2, 3.4, 2.2, 3.8, -6, MAT.glass, { cross: true, frame: MAT.whitewash });
    t.arch(-1.6, 0, 3.2, 6, -6, col.dark);
    const s = t.roofX(-14, -6, 26, 12, 11, 6, col.base, MAT.stone); t.texture(s, 3, shade(col.base, -0.3));
    for (const x of [-9, 4]) { const [px, py] = t.P(x, 0, -9); const g = t.g; g.lineWidth = 0.9; g.strokeStyle = INK; g.beginPath(); g.moveTo(px - 2, py); g.lineTo(px, py - 6); g.lineTo(px + 2, py); g.moveTo(px, py); g.lineTo(px, py - 6.5); g.stroke(); }
    t.cyl(13.5, -8, 1.6, 0, 1.6, MAT.woodDark); t.face([[13.5, 2.6, -8], [18, 3.6, -8], [18, 4.6, -8], [13.5, 3.6, -8]], MAT.metalDark, 1);
    t.flag(12, 11, 6, 10, col.base);
  } else if (age === 2) { // brick barracks behind sandbags
    t.shadow(-15, -9, 30, 17);
    t.box(-14, -6, 26, 12, 0, 13, MAT.brick);
    for (let y = 2; y < 13; y += 2) t.line([[-14, y, -6], [12, y, -6]], rgba(INK, 0.2), 0.5);
    for (let k = 0; k < 5; k++) t.arch(-12.5 + k * 5.2, 3, 2.6, 5.4, -6, MAT.lit);
    const s = t.roofX(-14, -6, 26, 12, 13, 5, MAT.slate, MAT.brick); t.texture(s, 3, shade(MAT.slate, -0.3));
    t.line([[-14.5, 13.2, -6.6], [12.5, 13.2, -6.6]], col.base, 2);
    for (let k = 0; k < 6; k++) { t.cyl(-12 + k * 2.6, -9.5, 1.3, 0, 1.6, MAT.sand); t.cyl(-10.7 + k * 2.6, -9.5, 1.3, 1.6, 1.6, MAT.sand); }
    t.flag(12, 13, 5, 10, col.base);
  } else {                // army base: curved hut, radio mast, fence
    t.shadow(-15, -9, 30, 17);
    t.ground(-15, -10, 30, 19, '#9aa28a', 0);
    const g = t.g, front = [], back = [];
    for (let k = 0; k <= 12; k++) { const a = Math.PI * k / 12, x = -Math.cos(a) * 8, y = Math.sin(a) * 8; front.push(t.P(x - 4, y, -6)); back.push(t.P(x - 4, y, 8)); }
    t.shaded(hull(front.concat(back)), MAT.olive);
    for (let k = 1; k < 6; k++) { const z = -6 + k * 2.4; const arc = []; for (let j = 0; j <= 12; j++) { const a = Math.PI * j / 12; arc.push(t.P(-Math.cos(a) * 8 - 4, Math.sin(a) * 8, z)); } g.beginPath(); arc.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = 0.6; g.strokeStyle = rgba(INK, 0.4); g.stroke(); }
    t.shape2d(front, shade(MAT.olive, 0.1), 1.4);
    t.win(-6.2, 0, 4.4, 5.2, -6, MAT.metalDark); t.win(-11, 2.6, 2, 2, -6, MAT.lit); t.win(1, 2.6, 2, 2, -6, MAT.lit);
    t.banner(-5.4, 6, -6.01, 2.8, 1.4, col.base);
    t.box(7, -4, 7, 7, 0, 6, MAT.concrete); t.box(6.6, -4.4, 7.8, 7.8, 6, 0.8, col.base, { lw: 0.9 });
    t.line([[11, 6.8, 0], [11, 22, 0]], INK, 1); for (let y = 9; y < 22; y += 3) t.line([[10, y, 0], [12, y + 1.5, 0]], INK, 0.6);
    t.g.fillStyle = '#ff4a3d'; const [lx, ly] = t.P(11, 22, 0); g.beginPath(); g.arc(lx, ly, 0.9, 0, Math.PI * 2); g.fill();
    for (let x = -14; x <= 14; x += 3.5) t.line([[x, 0, -9.5], [x, 3.6, -9.5]], MAT.metalDark, 0.9);
    t.line([[-14, 3, -9.5], [14, 3, -9.5]], MAT.metal, 0.7); t.line([[-14, 1.5, -9.5], [14, 1.5, -9.5]], MAT.metal, 0.7);
    t.flag(-14, 0, 6, 15, col.base);
  }
}

function tower(t, age, col) {
  if (age === 0) {        // round watchtower with battlements
    t.shadow(-7, -7, 14, 14);
    t.cyl(0, 0, 6, 0, 22, MAT.stone);
    for (let y = 3; y < 22; y += 3) { const g = t.g, p = t.ring(0, 0, 6, y, 28).slice(0, 15); g.beginPath(); p.forEach(([x, yy], i) => (i ? g.lineTo(x, yy) : g.moveTo(x, yy))); g.lineWidth = 0.5; g.strokeStyle = rgba(INK, 0.25); g.stroke(); }
    const ring = []; for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2; ring.push([Math.cos(a) * 5, Math.sin(a) * 5]); }
    ring.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    for (const [x, z] of ring) t.box(x - 1.1, z - 1.1, 2.2, 2.2, 22, 2.6, MAT.stone, { lw: 0.9 });
    t.arch(-1.6, 0, 3.2, 5.6, -6, MAT.door);
    t.win(-0.8, 13, 1.6, 3.6, -6, '#3b3140');
    t.flag(0, 24.6, 0, 8, col.base);
  } else if (age === 1) { // low star bastion with cannon
    t.shadow(-11, -10, 22, 20);
    t.face([[-10, 0, 0], [0, 0, -10], [10, 0, 0], [0, 0, 10]], MAT.stoneDark, 1.2);
    const top = 7;
    t.face([[0, 0, -10], [10, 0, 0], [8, top, 0], [0, top, -8]], shade(MAT.stone, -0.18));
    t.face([[-10, 0, 0], [0, 0, -10], [0, top, -8], [-8, top, 0]], MAT.stone);
    t.face([[-8, top, 0], [0, top, -8], [8, top, 0], [0, top, 8]], '#8fc46a');
    t.cyl(0, 0, 3.6, top, 7, MAT.stone); t.cone(0, 0, 4.4, top + 7, 5, col.base);
    for (const [x, z, dx] of [[-4, -4, -1], [4, -4, 1]]) { t.cyl(x, z, 1, top, 1, MAT.woodDark, true); const [a, b] = t.P(x, top + 1.4, z); const g = t.g; g.beginPath(); g.moveTo(a, b); g.lineTo(a + dx * 5, b + 2.5); g.lineWidth = 2.2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 1.2; g.strokeStyle = MAT.metalDark; g.stroke(); }
    t.flag(0, top + 12, 0, 6, col.base);
  } else if (age === 2) { // concrete blockhouse behind sandbags
    t.shadow(-10, -8, 20, 16);
    t.box(-9, -7, 18, 14, 0, 10, MAT.concreteDark);
    t.win(-7, 5, 14, 1.6, -7, '#2c2433');
    t.box(-3.5, -3, 7, 6, 10, 5, MAT.concrete);
    t.win(-2.6, 12, 5.2, 1.2, -3, '#2c2433');
    for (let k = 0; k < 7; k++) t.cyl(-8.5 + k * 2.8, -9, 1.4, 0, 1.6, MAT.sand);
    for (let k = 0; k < 6; k++) t.cyl(-7.1 + k * 2.8, -9, 1.4, 1.6, 1.6, MAT.sand);
    t.flag(7, 10, 5, 8, col.base);
  } else {                // bunker with a gun turret and radar
    t.shadow(-11, -9, 22, 18);
    t.face([[-11, 0, -8], [11, 0, -8], [9, 6, -6], [-9, 6, -6]], MAT.concreteDark);
    t.face([[11, 0, -8], [11, 0, 8], [9, 6, 6], [9, 6, -6]], shade(MAT.concreteDark, -0.2));
    t.face([[-9, 6, -6], [9, 6, -6], [9, 6, 6], [-9, 6, 6]], MAT.concrete);
    t.win(-6, 2.4, 12, 1.3, -7.2, '#2c2433');
    t.cyl(0, 0, 4.4, 6, 3.6, MAT.olive);
    const [a, b] = t.P(0, 8, -2), g = t.g; g.beginPath(); g.moveTo(a, b); g.lineTo(a - 12, b + 3); g.lineWidth = 2.6; g.strokeStyle = INK; g.stroke(); g.lineWidth = 1.4; g.strokeStyle = MAT.metal; g.stroke();
    t.line([[7, 6, 4], [7, 13, 4]], INK, 1);
    const [rx, ry] = t.P(7, 14, 4); g.beginPath(); g.ellipse(rx, ry, 3.6, 1.6, -0.4, 0, Math.PI * 2); g.fillStyle = MAT.concrete; g.fill(); g.lineWidth = 1; g.strokeStyle = INK; g.stroke();
    t.box(-9.4, -6.4, 18.8, 1, 6, 0.6, col.base, { lw: 0.8 });
    t.flag(-8, 6, 5, 8, col.base);
  }
}

// ------------------------------------------------------------------ trade and industry
function market(t, age, col) {
  const stripes = (x, z, w, d, y, rh, n) => {   // a striped awning sloping toward the viewer
    for (let k = 0; k < n; k++) {
      const a = x + w * k / n, b = x + w * (k + 1) / n;
      t.face([[a, y, z], [b, y, z], [b, y + rh, z + d], [a, y + rh, z + d]], k % 2 ? '#ffffff' : col.base, 0.9);
    }
    t.line([[x, y, z], [x + w, y, z]], INK, 1.2);
  };
  if (age <= 1) {         // market square: stalls, crates, barrels and sacks
    t.shadow(-15, -9, 30, 17, 0.7);
    t.ground(-15, -9, 30, 17, age ? '#d8cdb4' : MAT.dirt, 0);
    if (age === 1) {
      t.box(-12, 1, 24, 7, 0, 12, MAT.stone);
      for (let k = 0; k < 4; k++) t.arch(-10.5 + k * 6, 0, 3.6, 7.5, 1, '#5b4b40');
      const s = t.roofX(-12, 1, 24, 7, 12, 5, col.base, MAT.stone); t.texture(s, 3, shade(col.base, -0.3));
    }
    if (age === 0) {
      t.cyl(0, 4, 2.8, 0, 3.4, MAT.stone);
      t.shape2d(t.ring(0, 4, 2, 3.41), '#3f6fae', 0.8);
      t.stick([-2.4, 3.4, 4], [-2.4, 9, 4], MAT.woodDark, 1); t.stick([2.4, 3.4, 4], [2.4, 9, 4], MAT.woodDark, 1);
      t.roofX(-3.4, 2, 6.8, 4, 9, 3, col.base, MAT.wood, 0.8);
    }
    for (const [x, z] of [[-12, -6], [2, -6]]) {
      t.box(x, z, 9, 4, 0, 3.4, MAT.wood, { lw: 1 });
      for (const px of [x, x + 9]) t.line([[px, 3.4, z], [px, 8, z]], MAT.woodDark, 1.1);
      stripes(x - 0.6, z - 1.6, 10.2, 5.6, 8, 2, 5);
      for (let k = 0; k < 3; k++) { const [px, py] = t.P(x + 2 + k * 2.6, 4.2, z + 1.5); t.g.beginPath(); t.g.arc(px, py, 1.1, 0, Math.PI * 2); t.g.fillStyle = ['#e0443e', '#f0a722', '#7cc04a'][k]; t.g.fill(); t.g.lineWidth = 0.7; t.g.strokeStyle = INK; t.g.stroke(); }
    }
    t.crate(12, -7); t.crate(12, -3.5, 2.6); t.barrel(-14, -7.5); t.barrel(-14.5, -3.5);
    const [sx, sy] = t.P(0, 0, -8.5); t.shape2d([[sx - 2, sy], [sx - 1.6, sy - 3], [sx, sy - 3.8], [sx + 1.6, sy - 3], [sx + 2, sy]], MAT.canvas, 0.9);
  } else if (age === 2) { // shop row with awnings and a sign
    t.shadow(-14, -7, 28, 14);
    t.box(-14, -6, 28, 12, 0, 15, MAT.brick);
    for (let y = 2; y < 15; y += 2) t.line([[-14, y, -6], [14, y, -6]], rgba(INK, 0.18), 0.5);
    for (const x of [-12.5, 1.5]) { t.win(x, 0.6, 11, 5.6, -6, MAT.lit, { frame: MAT.woodDark }); t.line([[x + 5.5, 0.6, -6], [x + 5.5, 6.2, -6]], INK, 0.7); }
    for (const x of [-12, -6, 2, 8]) t.win(x, 10, 3, 3.2, -6, MAT.glass, { cross: true, frame: MAT.stone });
    stripes(-13.5, -9.5, 12, 3.4, 6.6, 1.6, 6); stripes(1, -9.5, 12, 3.4, 6.6, 1.6, 6);
    t.box(-6, -6.4, 12, 0.4, 7.6, 2.2, col.dark, { lw: 0.9 });
    const s = t.roofX(-14, -6, 28, 12, 15, 4, MAT.slate, MAT.brick); t.texture(s, 2, shade(MAT.slate, -0.3));
    t.crate(-14, -10.5, 2.4); t.barrel(13.5, -9.5);
  } else {                // shopping centre with a glass front and a coloured sign band
    t.shadow(-16, -9, 32, 18);
    t.ground(-16, -12, 32, 4, '#8a8f98', 0);
    t.box(-15, -7, 30, 14, 0, 12, MAT.concrete);
    t.win(-13, 0, 26, 6.4, -7, MAT.glass); for (let x = -9; x < 13; x += 4) t.line([[x, 0, -7], [x, 6.4, -7]], rgba(INK, 0.5), 0.6);
    t.win(-3, 0, 6, 5, -7.05, MAT.glassDark);
    t.box(-15.4, -7.6, 30.8, 1, 7.4, 3, col.base, { lw: 1 });
    t.box(-8, -1, 6, 5, 12, 2, MAT.metal, { lw: 0.9 }); t.box(4, 0, 4, 4, 12, 1.6, MAT.metal, { lw: 0.9 });
    for (const x of [-12, -6, 6, 12]) { t.line([[x, 0, -11], [x, 6, -11]], MAT.metalDark, 0.9); const [px, py] = t.P(x, 6.4, -11); t.g.beginPath(); t.g.arc(px, py, 0.9, 0, Math.PI * 2); t.g.fillStyle = MAT.lit; t.g.fill(); }
  }
}

function workshop(t, age, col) {
  if (age === 0) {        // smithy: forge glowing through the open front, anvil outside
    t.shadow(-12, -7, 24, 14);
    t.ground(-12, -10, 20, 4, MAT.dirt, 0);
    t.box(-11, -5, 18, 10, 0, 9, MAT.stone);
    t.win(-7, 0, 8, 6.4, -5, '#3a2a24');
    const g = t.g, [fx, fy] = t.P(-3, 1.6, -5), gl = g.createRadialGradient(fx, fy, 0.5, fx, fy, 5);
    gl.addColorStop(0, MAT.flame); gl.addColorStop(0.5, MAT.fire); gl.addColorStop(1, rgba(MAT.fire, 0));
    g.fillStyle = gl; g.beginPath(); g.arc(fx, fy, 5, 0, Math.PI * 2); g.fill();
    t.win(3, 3.6, 2.6, 2.6, -5, MAT.lit, { cross: true });
    const s = t.roofX(-11, -5, 18, 10, 9, 6, col.dark, MAT.stone); t.texture(s, 3, shade(col.dark, -0.35));
    t.box(4, 1, 4, 4, 9, 10, MAT.stoneDark); t.smoke.push(t.P(6, 20, 3));
    t.box(9, -8, 3, 2, 0, 2.4, MAT.woodDark, { lw: 0.9 }); t.box(8.4, -8.2, 4.2, 2.4, 2.4, 1.2, MAT.metalDark, { lw: 0.9 });
    t.line([[12.6, 3, -7], [14.4, 3.2, -7]], MAT.metalDark, 1.2);
    t.banner(-10, 3.5, -5.01, 2.6, 4, col.base);
  } else if (age === 1) { // windmill with coloured sails beside a shed
    t.shadow(-12, -7, 24, 14);
    t.box(3, -4, 9, 8, 0, 6, MAT.plaster); const s = t.roofX(3, -4, 9, 8, 6, 4, col.dark, MAT.plaster); t.texture(s, 2, shade(col.dark, -0.35));
    const base = hull(t.ring(-4, 0, 6, 0).concat(t.ring(-4, 0, 3.8, 20))); t.shaded(base, MAT.whitewash);
    t.cone(-4, 0, 4.6, 20, 6, col.base);
    t.arch(-5.6, 0, 3.2, 5, -6, MAT.door); t.win(-4.8, 10, 1.8, 2.6, -5, MAT.lit);
    const g = t.g, [hx, hy] = t.P(-4, 20, -5);
    for (let k = 0; k < 4; k++) {
      const a = 0.35 + k * Math.PI / 2, ux = Math.cos(a), uy = Math.sin(a), L = 15, W = 3.2;
      g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + ux * L, hy + uy * L); g.lineWidth = 1.4; g.strokeStyle = MAT.woodDark; g.stroke();
      const px = -uy, py = ux;
      t.shape2d([[hx + ux * 4, hy + uy * 4], [hx + ux * L, hy + uy * L], [hx + ux * L + px * W, hy + uy * L + py * W], [hx + ux * 4 + px * W, hy + uy * 4 + py * W]], k % 2 ? '#ffffff' : col.light, 1);
    }
    g.beginPath(); g.arc(hx, hy, 1.4, 0, Math.PI * 2); g.fillStyle = MAT.woodDark; g.fill(); g.lineWidth = 0.9; g.strokeStyle = INK; g.stroke();
    t.crate(9, -7, 2.6); t.crate(12, -7, 2.6);
  } else if (age === 2) { // factory with a saw-tooth roof and smokestacks
    t.shadow(-15, -8, 30, 16);
    t.box(-14, -6, 26, 12, 0, 11, MAT.brick);
    for (let y = 2; y < 11; y += 2) t.line([[-14, y, -6], [12, y, -6]], rgba(INK, 0.2), 0.5);
    for (let k = 0; k < 5; k++) t.arch(-12.6 + k * 5, 2, 3, 5.6, -6, MAT.lit);
    for (let k = 0; k < 4; k++) {
      const x = -14 + k * 6.5;
      t.face([[x, 11, -6], [x + 6.5, 11, -6], [x + 6.5, 11, 6], [x, 11, 6]], MAT.slate, 1);
      t.face([[x, 11, -6], [x, 16, -6], [x, 16, 6], [x, 11, 6]], MAT.glassDark, 1);
      t.face([[x, 16, -6], [x + 6.5, 11, -6], [x + 6.5, 11, 6], [x, 16, 6]], shade(MAT.slate, 0.1), 1);
    }
    t.line([[-14.4, 11, -6.4], [12.4, 11, -6.4]], col.base, 2.2);
    t.cyl(8, 3, 1.8, 11, 16, MAT.brickDark); t.smoke.push(t.P(8, 28, 3));
    t.cyl(3, 4, 1.6, 11, 12, MAT.brickDark); t.smoke.push(t.P(3, 24, 4));
    t.cyl(14, -4, 2.6, 0, 7, MAT.metal);
  } else {                // modern plant: glass band, silos and pipes
    t.shadow(-16, -9, 32, 18);
    t.cyl(-12, 4, 3.4, 0, 14, MAT.concrete); t.dome(-12, 4, 3.4, 14, MAT.concreteDark);
    t.cyl(-5, 5, 3.4, 0, 14, MAT.concrete); t.dome(-5, 5, 3.4, 14, MAT.concreteDark);
    t.box(-4, -7, 18, 12, 0, 10, MAT.concrete);
    t.win(-2.5, 4, 15, 3.6, -7, MAT.glass); for (let x = 1; x < 12; x += 3.4) t.line([[x, 4, -7], [x, 7.6, -7]], rgba(INK, 0.5), 0.6);
    t.win(0, 0, 5, 3.4, -7, MAT.metalDark);
    t.box(-4.4, -7.4, 18.8, 1, 10, 1.2, col.base, { lw: 0.9 });
    t.line([[-9, 9, 4], [-4, 9, 1]], MAT.metalDark, 1.8);
    t.cyl(10, 2, 1.4, 10, 9, '#ffffff'); t.line([[8.6, 16, 2], [11.4, 16, 2]], '#e0443e', 1.4); t.smoke.push(t.P(10, 20, 2));
    t.box(-15, -9, 4, 3, 0, 3, MAT.metal, { lw: 0.9 });
  }
}

// ------------------------------------------------------------------ bandits and building sites
function tents(t) {
  t.shadow(-14, -9, 28, 17, 0.8);
  t.ground(-14, -9, 28, 17, '#a89a74', 0);
  for (let x = -12; x <= 12; x += 2.4) t.stick([x, 0, 8.5], [x, 6, 8.5], MAT.log, 1.3);
  t.stick([-12.5, 4.2, 8.5], [12.5, 4.2, 8.5], MAT.woodDark, 0.9);
  for (let z = 6; z >= -6; z -= 2.4) t.stick([13, 0, z], [13, 6, z], MAT.log, 1.3);
  const tent = (x, z, w, d, h, c) => {
    t.face([[x + w / 2, h, z], [x + w / 2, h, z + d], [x + w + 1, 0, z + d], [x + w + 1, 0, z]], shade(c, -0.2));
    t.face([[x - 1, 0, z], [x + w + 1, 0, z], [x + w / 2, h, z]], c);
    t.face([[x + w / 2 - 1.6, 0, z], [x + w / 2 + 1.6, 0, z], [x + w / 2, h * 0.6, z]], '#3a2a24', 0.9);
  };
  tent(-11, 0, 9, 7, 9, '#c29a6b'); tent(1, 1, 8, 6, 8, '#a8845a');
  t.crate(8, -8, 2.6, MAT.wood); t.barrel(11.5, -7);
  const g = t.g;
  for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; t.cyl(-1 + Math.cos(a) * 2.4, -6 + Math.sin(a) * 1.6, 0.7, 0, 0.8, MAT.stoneDark, true); }
  const [fx, fy] = t.P(-1, 0.6, -6);
  const gl = g.createRadialGradient(fx, fy, 0.3, fx, fy, 5); gl.addColorStop(0, rgba(MAT.flame, 0.8)); gl.addColorStop(1, rgba(MAT.fire, 0));
  g.fillStyle = gl; g.beginPath(); g.arc(fx, fy, 5, 0, Math.PI * 2); g.fill();
  t.shape2d([[fx - 1.8, fy], [fx - 0.8, fy - 3.4], [fx, fy - 1.8], [fx + 0.6, fy - 4.6], [fx + 1.8, fy]], MAT.fire, 0.9);
  t.shape2d([[fx - 0.8, fy], [fx, fy - 2.4], [fx + 0.8, fy]], MAT.flame, 0);
  t.smoke.push([fx, fy - 4]);
  t.line([[7, 0, -5], [7, 13, -5]], INK, 1.5);
  const [px, py] = t.P(7, 13, -5);
  t.shape2d([[px, py], [px + 8, py + 0.8], [px + 7, py + 3], [px + 8, py + 5.6], [px, py + 6]], '#3a2f2a', 1.1);
  g.beginPath(); g.arc(px + 3.6, py + 2.8, 1.6, 0, Math.PI * 2); g.fillStyle = '#f1ead8'; g.fill();
  g.fillStyle = '#3a2f2a'; g.fillRect(px + 2.7, py + 2.3, 0.7, 0.7); g.fillRect(px + 3.9, py + 2.3, 0.7, 0.7);
}

function scaffold(t) {
  t.shadow(-11, -7, 22, 14, 0.6);
  t.ground(-11, -7, 22, 14, MAT.dirt, 0);
  t.box(-8, -4, 16, 9, 0, 5, MAT.stone, { lw: 1.1 });
  for (let y = 1.6; y < 5; y += 1.6) t.line([[-8, y, -4], [8, y, -4]], rgba(INK, 0.25), 0.5);
  const poles = [[-10, -6], [0, -6], [10, -6], [-10, 6], [10, 6]];
  for (const [x, z] of poles.slice(3)) t.stick([x, 0, z], [x, 15, z], MAT.wood, 1.3);
  for (const y of [7, 13]) { t.stick([10, y, 6], [10, y, -6], MAT.straw, 1.4); t.stick([-10, y, -6], [10, y, -6], MAT.straw, 1.6); }
  for (const [x, z] of poles.slice(0, 3)) t.stick([x, 0, z], [x, 15, z], MAT.wood, 1.3);
  t.stick([-10, 0, -6], [0, 13, -6], MAT.wood, 0.8);
  t.line([[-4, 0, -6.6], [-4, 7, -6.6]], MAT.wood, 0.8); t.line([[-2.4, 0, -6.6], [-2.4, 7, -6.6]], MAT.wood, 0.8);
  for (let y = 1.4; y < 7; y += 1.4) t.line([[-4, y, -6.6], [-2.4, y, -6.6]], MAT.wood, 0.7);
  t.stick([13, 0, 0], [13, 20, 0], MAT.wood, 1.4); t.stick([13, 20, 0], [2, 18, 0], MAT.wood, 1.2);
  t.line([[4, 18.4, 0], [4, 11, 0]], INK, 0.6); t.box(3, -1, 2, 2, 9.5, 1.5, MAT.brick, { lw: 0.7 });
  for (let k = 0; k < 3; k++) t.box(5 + k * 1.6, -10, 1.4, 2.4, 0, 1.2 + (k === 1 ? 1.2 : 0), MAT.brick, { lw: 0.7 });
}

// ------------------------------------------------------------------ sprite cache
// canvas size in model units and where the model's anchor (its footprint centre on the ground) sits
const FRAME = { house: [60, 26, 50], keep: [76, 36, 56], barracks: [64, 30, 46], market: [64, 30, 44], workshop: [64, 30, 46],
  fort: [56, 26, 44], camp: [60, 29, 42], scaffold: [56, 26, 42] };
const DRAW = { house, keep, barracks, market, workshop, fort: tower, camp: tents, scaffold };
const BANDIT = { base: '#9c917f', light: '#c2b8a6', dark: '#6b6152' };

export class TownSprites {
  constructor() { this.cache = new Map(); }
  // a model for (kind, nation colour, age, variant): { canvas, small, u, ax, ay, smoke }
  get(kind, color, age, variant = 0) {
    const key = kind + '|' + color + '|' + age + '|' + variant;
    let m = this.cache.get(key);
    if (!m) {
      const [u, ax, ay] = FRAME[kind], c = document.createElement('canvas');
      c.width = c.height = u * RES;
      const g = c.getContext('2d'); g.scale(RES, RES); g.lineJoin = 'round'; g.lineCap = 'round';
      const t = new Toy(g, ax, ay), col = color > 0 ? NATION_COLORS[color] : BANDIT;
      DRAW[kind](t, age, col, variant);
      m = { canvas: c, small: null, u, ax, ay, smoke: t.smoke };
      this.cache.set(key, m);
    }
    return m;
  }
  // a third-size copy for drawing far away, where shrinking the full canvas every frame would cost more
  small(m) {
    if (!m.small) {
      const c = document.createElement('canvas'); c.width = c.height = m.u;
      const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(m.canvas, 0, 0, m.u, m.u); m.small = c;
    }
    return m.small;
  }
}

const PLAZA = ['rgba(168,128,80,0.2)', 'rgba(170,150,112,0.22)', 'rgba(128,112,100,0.22)', 'rgba(104,110,122,0.24)'];
const HOUSE_SPOTS = [[-1.0, -0.55], [0.95, -0.6], [-1.25, 0.45], [1.25, 0.5], [-0.15, -1.15], [0.2, 1.0], [-2.0, -0.1], [2.05, 0.0]];

export function drawTown(g, r, state, R, M, ppt, time) {
  const k = ppt / PX, owner = R.owner;
  const color = owner > 0 ? (r.colorOf[owner] ?? 0) : 0;
  const N = owner > 0 ? state.nations[owner] : null, age = N ? N.age : 0;
  const sprites = r.towns, near = ppt >= 20;
  const put = (m, dx, dy, scale = 1) => {
    const [sx, sy] = r.toScreen(M.cx + dx, M.cy + dy), f = k * scale, size = m.u * f;
    g.drawImage(size * r.dpr < m.u * 1.3 ? sprites.small(m) : m.canvas, sx - m.ax * f, sy - m.ay * f, size, size);
    if (near && m.smoke.length) puffs(g, m, sx - m.ax * f, sy - m.ay * f, f, time, M.id);
  };
  // the town's ground: trodden earth, then cobbles, then paving, growing with the town
  if (!R.camp || owner > 0) {
    const [cx, cy] = r.toScreen(M.cx, M.cy + 0.1), lv = owner > 0 ? R.level : 0.5, rx = (0.95 + 0.42 * lv) * ppt, ry = rx * 0.58;
    g.fillStyle = PLAZA[owner > 0 ? age : 0]; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 6.283); g.fill();
    g.beginPath(); g.ellipse(cx, cy, rx * 0.72, ry * 0.72, 0, 0, 6.283); g.fill();
  }
  // houses fill the yards back to front, so nearer ones overlap those behind
  const houses = owner > 0 ? [0, 2, 4, 6][R.level] || 2 : (M.camp && R.camp ? 0 : 2);
  const spots = [];
  for (let i = 0; i < houses; i++) spots.push({ i, s: HOUSE_SPOTS[(i + M.id) % HOUSE_SPOTS.length] });
  spots.sort((a, b) => a.s[1] - b.s[1]);
  const main = () => {
    if (R.camp) put(sprites.get('camp', 0, 0), 0, 0.2, 1.05);
    if (R.capital) put(sprites.get('keep', color, age), 0, 0.15, 1.12);
    else if (R.building && !R.build) put(sprites.get(R.building === 'fort' ? 'fort' : R.building, color, age), 0, 0.15, 1);
    if (R.build) put(sprites.get('scaffold', 0, 0), 0, 0.15, 0.95);
  };
  let drawn = false;
  for (const { i, s: [hx, hy] } of spots) {
    if (!drawn && hy * 0.9 + 0.1 > 0.15) { main(); drawn = true; }
    put(sprites.get('house', owner > 0 ? color : 0, age, (i + M.id) % 3), hx * 0.9, hy * 0.9 + 0.1, 0.78);
  }
  if (!drawn) main();
  if (R.build) bar(g, r, M.cx, M.cy - 1.6, 1 - R.build.left / R.build.total, '#ffd24a');
  if (R.claim) {
    put(sprites.get('scaffold', 0, 0), 0.9, 0.2, 0.6);
    bar(g, r, M.cx, M.cy - 1.4, 1 - R.claim.left / R.claim.total, NATION_COLORS[r.colorOf[R.claim.by] ?? 0].light);
  }
  if (R.capture && R.capture.prog > 0) bar(g, r, M.cx, M.cy - 1.9, R.capture.prog, NATION_COLORS[r.colorOf[R.capture.by] ?? 0].base, true);
  if ((R.building === 'fort' || R.capital) && R.hp < R.mhp) bar(g, r, M.cx, M.cy + 0.9, R.hp / R.mhp, '#ff6a5a');
}

// drifting smoke from chimneys, stacks and camp fires (drawn only up close)
function puffs(g, m, x0, y0, f, time, seed) {
  for (let j = 0; j < m.smoke.length; j++) {
    const [px, py] = m.smoke[j];
    for (let n = 0; n < 3; n++) {
      const t = (time * 0.35 + n / 3 + (seed * 0.13 + j * 0.37) % 1) % 1;
      const x = x0 + (px + t * 5 + Math.sin(time * 1.3 + n + j) * 0.8) * f, y = y0 + (py - t * 11) * f, rad = (1.2 + t * 2.6) * f;
      g.fillStyle = `rgba(236,232,240,${(0.55 * (1 - t)).toFixed(3)})`;
      g.beginPath(); g.arc(x, y, rad, 0, 6.283); g.fill();
    }
  }
}

function bar(g, r, x, y, frac, col, flag) {
  const [sx, sy] = r.toScreen(x, y);
  const w = 40, h = 7;
  g.fillStyle = INK; g.beginPath(); g.roundRect(sx - w / 2 - 2, sy - 2, w + 4, h + 4, 3); g.fill();
  g.fillStyle = '#4a4458'; g.fillRect(sx - w / 2, sy, w, h);
  g.fillStyle = col; g.fillRect(sx - w / 2, sy, w * Math.max(0, Math.min(1, frac)), h);
  if (flag) { g.fillStyle = col; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(sx - w / 2 - 6, sy - 9); g.lineTo(sx - w / 2 + 4, sy - 5); g.lineTo(sx - w / 2 - 6, sy - 1); g.closePath(); g.fill(); g.stroke(); }
}
