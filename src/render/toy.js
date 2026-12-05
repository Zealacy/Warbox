// The toy drawing kit shared by buildings, soldiers and terrain: little models in a three-quarter view,
// lit from the upper left, with ink outlines. x runs right, y up and z away from the viewer; depth is
// drawn up and to the right, so the front, top and right-hand faces of a block are the ones in view.
import { INK, rgba, shade } from './palette.js';

export const PX = 30;              // model units per world tile
export const ZX = 0.5, ZY = 0.36;  // depth is drawn up and to the right

export const MAT = {
  plaster: '#f5ead0', whitewash: '#fbf6ea', timber: '#6e4a2c', wood: '#b07a43', woodDark: '#7d5431', log: '#9a6a3c',
  stone: '#cfc8b8', stoneDark: '#a8a090', brick: '#c0603f', brickDark: '#9a4630', slate: '#5f6778',
  concrete: '#dfe3e8', concreteDark: '#b9c0c9', glass: '#9fd6ff', glassDark: '#5f9fd6', lit: '#ffe39a',
  door: '#5a3d2b', metal: '#8d95a1', metalDark: '#5c6470', olive: '#7f8c5a', sand: '#d9c08a', dirt: '#b99a6b',
  fire: '#ff8a2a', flame: '#ffd34d', straw: '#e2bd5c', canvas: '#efe3c4',
};

// ------------------------------------------------------------------ drawing kit
export function hull(pts) {   // convex hull of screen points (monotone chain)
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

// A model drawn in toy units: x to the right, y up, z away from the viewer; (0, 0, 0) is the anchor on the ground.
export class Toy {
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
  ring(cx, cz, r, y, n = 28, rz = r) { const out = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; out.push(this.P(cx + Math.cos(a) * r, y, cz + Math.sin(a) * rz)); } return out; }
  shaded(pts, col, lw = 1.4) {
    const g = this.g, xs = pts.map(p => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
    const gr = g.createLinearGradient(x0, 0, x1, 0);
    gr.addColorStop(0, shade(col, 0.18)); gr.addColorStop(0.45, col); gr.addColorStop(1, shade(col, -0.28));
    this.shape2d(pts, gr, lw);
  }
  cyl(cx, cz, r, y, h, col, top = true, lw = 1.4, rz = r) {
    this.shaded(hull(this.ring(cx, cz, r, y, 28, rz).concat(this.ring(cx, cz, r, y + h, 28, rz))), col, lw);
    if (top) this.shape2d(this.ring(cx, cz, r, y + h, 28, rz), shade(col, 0.16), Math.min(lw, 1.2));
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

// ------------------------------------------------------------------ figures
// A Toy that can face left or right. Points are mirrored, but blocks still show their front, top and
// right-hand faces and every shading gradient is worked out on screen, so the light always comes from the
// upper left whichever way a soldier faces.
const light = (g, x0, y0, x1, y1, col, a = 0.34, b = -0.3) => {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  gr.addColorStop(0, shade(col, a)); gr.addColorStop(0.42, col); gr.addColorStop(1, shade(col, b));
  return gr;
};

export class Fig extends Toy {
  constructor(g, ax, ay, dir = 1) { super(g, ax, ay); this.dir = dir; }
  P(x, y, z) { return [this.ax + this.dir * x + z * ZX, this.ay - y - z * ZY]; }
  box(x, z, w, d, y, h, col, o = {}) { const s = this.dir; this.dir = 1; super.box(s > 0 ? x : -x - w, z, w, d, y, h, col, { lw: 0.9, ...o }); this.dir = s; }

  // soft shadow on the ground, cast down and to the right like the buildings'
  foot(rx, ry = rx * 0.42, dx = 0) {
    const g = this.g, [x, y] = this.P(dx, 0, 0);
    for (const [k, a] of [[1.25, 0.1], [1, 0.16]]) { g.fillStyle = rgba('#1b1426', a); g.beginPath(); g.ellipse(x + rx * 0.22, y + ry * 0.35, rx * k, ry * k, 0, 0, 6.283); g.fill(); }
  }
  // a rounded limb, pole or barrel from a to b, shaded across its width
  limb(a, b, r, col, lw = 0.9) {
    const g = this.g, [x0, y0] = this.P(a[0], a[1], a[2] || 0), [x1, y1] = this.P(b[0], b[1], b[2] || 0);
    let nx = y0 - y1, ny = x1 - x0; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
    if (nx + ny > 0) { nx = -nx; ny = -ny; }
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 + (L < 0.01 ? 0.01 : 0), y1);
    if (lw) { g.lineWidth = 2 * r + 2 * lw; g.strokeStyle = INK; g.stroke(); }
    g.lineWidth = 2 * r; g.strokeStyle = light(g, mx + nx * r, my + ny * r, mx - nx * r, my - ny * r, col); g.stroke();
  }
  // a sphere, or a squashed one (rx, ry on screen, tilted by rot)
  ball(p, r, col, lw = 0.9, ry = r, rot = 0) {
    const g = this.g, [x, y] = this.P(p[0], p[1], p[2] || 0);
    const gr = g.createRadialGradient(x - r * 0.38, y - ry * 0.45, Math.min(r, ry) * 0.08, x, y, Math.max(r, ry) * 1.12);
    gr.addColorStop(0, shade(col, 0.46)); gr.addColorStop(0.42, col); gr.addColorStop(1, shade(col, -0.34));
    g.beginPath(); g.ellipse(x, y, r, ry, rot * this.dir, 0, 6.283); g.fillStyle = gr; g.fill();
    if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); }
  }
  // the upper half of a sphere: helmets and caps
  cap(p, r, col, lw = 0.9, ry = r) {
    const g = this.g, [x, y] = this.P(p[0], p[1], p[2] || 0);
    const gr = g.createRadialGradient(x - r * 0.4, y - ry * 0.7, r * 0.08, x, y - ry * 0.2, r * 1.15);
    gr.addColorStop(0, shade(col, 0.5)); gr.addColorStop(0.45, col); gr.addColorStop(1, shade(col, -0.32));
    g.beginPath(); g.ellipse(x, y, r, ry, 0, Math.PI, 0); g.closePath(); g.fillStyle = gr; g.fill();
    if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); }
  }
  // a flat ellipse lying on the ground plane at height y (a hat brim, a wheel seen from above)
  disc(x, y, z, rx, ry, col, lw = 0.9) {
    const g = this.g, [px, py] = this.P(x, y, z);
    g.beginPath(); g.ellipse(px, py, rx, ry, 0, 0, 6.283); g.fillStyle = light(g, px - rx, py - ry, px + rx, py + ry, col, 0.25, -0.25); g.fill();
    if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); }
  }
  // a flat shape facing the viewer (local [x, y] points at depth z), shaded from the upper left
  panel(pts, z, col, lw = 0.9, a = 0.3, b = -0.28) {
    const g = this.g, s = pts.map(([x, y]) => this.P(x, y, z));
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y] of s) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    g.beginPath(); s.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    g.fillStyle = light(g, x0, y0, x1, y1, col, a, b); g.fill();
    if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); }
  }
  // an upright rounded block facing the viewer: torsos, packs, cabs
  pill(x0, y0, x1, y1, z, rad, col, lw = 0.9) {
    const g = this.g, [ax, ay] = this.P(x0, y0, z), [bx, by] = this.P(x1, y1, z);
    const l = Math.min(ax, bx), t = Math.min(ay, by), w = Math.abs(bx - ax), h = Math.abs(by - ay);
    g.beginPath(); g.roundRect(l, t, w, h, Math.min(rad, w / 2, h / 2));
    g.fillStyle = light(g, l, t, l + w, t + h, col, 0.32, -0.3); g.fill();
    if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); }
  }
  // a wheel on the near flank (in the x-y plane at depth z); spokes turn with the frame
  wheel(x, y, z, r, col, hub, turn = 0, spokes = 4) {
    const g = this.g, [px, py] = this.P(x, y, z);
    this.ball([x, y, z], r, col, 0.9);
    g.beginPath(); g.arc(px, py, r * 0.62, 0, 6.283); g.fillStyle = shade(hub, -0.12); g.fill(); g.lineWidth = 0.7; g.strokeStyle = INK; g.stroke();
    for (let k = 0; k < spokes; k++) {
      const a = turn + k * Math.PI / spokes, cx = Math.cos(a) * r * 0.6, cy = Math.sin(a) * r * 0.6;
      this.line([[x - cx, y - cy, z], [x + cx, y + cy, z]], shade(hub, -0.45), 0.7);
    }
    this.ball([x, y, z], r * 0.24, hub, 0.6);
  }
}
