// A construction kit for things with straight edges: blocks, roofs, wheels, hulls, screws. Every edge is cut with a small
// bevel, and every vertex knows how close to an edge it is, so paint wears off corners first. Lengths in millimetres.
// Models stand on y = 0, face +z and have their left side on +x, like the sculpted figures.
import { piecesOf } from './pieces.js';

const { sin, cos, sqrt, max, min, PI, hypot, floor } = Math;

// What a part is made of. A paint is { col, mat, rough, tint, coat }: `tint` multiplies the nation's colour into it, `coat`
// says the colour is painted on (it chips and shows the material under it).
export const MAT = { PLASTIC: 0, WOOD: 1, CARD: 2, METAL: 3, CLEAR: 4, CLOTH: 5, PRINT: 6, RUBBER: 7, CORK: 8, STRING: 9, SAND: 10, WAX: 11, BRICK: 12, SCORED: 13, WAVED: 14, LIT: 15 };
const P = (mat, col, o = {}) => ({ mat, col, rough: 0.5, ...o });
export const wood = (col = '#c89a62', o) => P(MAT.WOOD, col, { rough: 0.6, ...o });
export const painted = (col, o) => P(MAT.WOOD, col, { rough: 0.38, coat: 1, ...o });
export const card = (col = '#b58a5c', o) => P(MAT.CARD, col, { rough: 0.9, ...o });
export const metal = (col = '#b9bcc0', o) => P(MAT.METAL, col, { rough: 0.3, ...o });
export const cast = (col, o) => P(MAT.METAL, col, { rough: 0.3, coat: 1, ...o });   // painted die-cast metal
export const plastic = (col, o) => P(MAT.PLASTIC, col, { rough: 0.25, ...o });
export const clear = (col = '#9cc3cf', o) => P(MAT.CLEAR, col, { rough: 0.06, ...o });
export const cloth = (col, o) => P(MAT.CLOTH, col, { rough: 0.95, ...o });
export const print = (col, o) => P(MAT.PRINT, col, { rough: 0.55, ...o });
export const rubber = (col = '#2a2828') => P(MAT.RUBBER, col, { rough: 0.8 });
export const cork = (col = '#b98a5c') => P(MAT.CORK, col, { rough: 0.9 });
export const string = (col = '#cdb58a') => P(MAT.STRING, col, { rough: 0.95 });
export const sand = (col = '#c7a570') => P(MAT.SAND, col, { rough: 0.95 });
export const brick = (col = '#a5533a') => P(MAT.BRICK, col, { rough: 0.55 });
export const scored = (col, o) => P(MAT.SCORED, col, { rough: 0.42, coat: 1, ...o });      // painted wood with shingles cut into it
export const waved = (col, o) => P(MAT.WAVED, col, { rough: 0.7, ...o });
export const wax = (col) => P(MAT.WAX, col, { rough: 0.45 });
export const lit = col => P(MAT.LIT, col, { rough: 0.15 });                                // clear plastic with light in it
export const own = (paint, col = '#ffffff') => ({ ...paint, col, tint: 1 });        // the same finish in the nation's colour

const hexRgb = c => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const D = PI / 180;

export class Kit {
  // fine: 0 bevelled edges, 1 simpler bevels and rounds, 2 plain shapes for far away
  constructor(fine = 0) {
    this.fine = fine; this.pos = []; this.nor = []; this.col = []; this.srf = []; this.loc = []; this.idx = []; this.boxes = []; this.parts = []; this.n = 0;
    this.M = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
  }
  // build inside a moved and turned frame (degrees about x, y and z)
  at(p, rot, f) {
    const old = this.M; if (typeof rot === 'function') { f = rot; rot = [0, 0, 0]; }
    this.M = join(old, frame(p, rot)); f(this); this.M = old; return this;
  }
  // a separate moving part of the model: wheels, turrets, sails. Made in its own frame, hung at `p`
  part(kind, p, build, o = {}) { const q = apply(this.M, p); const k = new Kit(this.fine); build(k); this.parts.push({ kind, at: q, mesh: k.done(), ...o }); return this; }

  begin(paint, grain = null) { this.paint = paint; this.rgb = hexRgb(paint.col); this.first = this.n; this.off = [(this.boxes.length * 37.7) % 97, (this.boxes.length * 61.3) % 89, (this.boxes.length * 17.9) % 71]; this.grain = grain; }
  point(p, n, edge = 0) {
    const M = this.M, c = this.paint, g = this.grain, o = this.off, q = g ? [p[g[0]], p[g[1]], p[g[2]]] : p;
    this.pos.push(M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + M[9], M[3] * p[0] + M[4] * p[1] + M[5] * p[2] + M[10], M[6] * p[0] + M[7] * p[1] + M[8] * p[2] + M[11]);
    this.nor.push(M[0] * n[0] + M[1] * n[1] + M[2] * n[2], M[3] * n[0] + M[4] * n[1] + M[5] * n[2], M[6] * n[0] + M[7] * n[1] + M[8] * n[2]);
    this.col.push(this.rgb[0], this.rgb[1], this.rgb[2], 255);
    this.srf.push(floor(c.rough * 255), 0, 255, floor((0.5 + 0.5 * edge) * 255));
    this.loc.push(q[0] + o[0], q[1] + o[1], q[2] + o[2], c.mat + (c.tint ? 16 : 0) + (c.coat ? 32 : 0));
    return this.n++;
  }
  quad(a, b, c, d) { this.idx.push(a, b, c, a, c, d); }
  end() {   // remember the part's box, for the shade it throws into corners
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = this.first; i < this.n; i++) for (let a = 0; a < 3; a++) { const v = this.pos[i * 3 + a]; lo[a] = min(lo[a], v); hi[a] = max(hi[a], v); }
    this.boxes.push([...lo, ...hi, this.first, this.n]); return this;
  }

  // The outline `pts` ([x, y], anticlockwise seen from +z) pushed from z0 to z1, with bevelled edges. flat: no caps
  prism(pts, z0, z1, paint, { bevel = 0.5, grain = null } = {}) {
    let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; }); if (area < 0) pts = pts.slice().reverse();
    this.begin(paint, grain); const N = pts.length, F = bevel ? this.fine : 2, b = min(bevel, (z1 - z0) * 0.4), ring = [];
    for (let i = 0; i < N; i++) {
      const p = pts[(i + N - 1) % N], q = pts[i], r = pts[(i + 1) % N], a = [q[0] - p[0], q[1] - p[1]], c = [r[0] - q[0], r[1] - q[1]], la = hypot(...a) || 1, lc = hypot(...c) || 1;
      const na = [a[1] / la, -a[0] / la], nc = [c[1] / lc, -c[0] / lc], turn = na[0] * nc[0] + na[1] * nc[1], k = min(b, la * 0.3, lc * 0.3);
      if (turn > 0.93) { const m = [na[0] + nc[0], na[1] + nc[1]], l = hypot(...m); ring.push([q[0], q[1], m[0] / l, m[1] / l, 0]); continue; }   // part of a curve: smooth
      if (F === 2) { ring.push([q[0], q[1], na[0], na[1], 0], [q[0], q[1], nc[0], nc[1], 0]); continue; }
      const m = [na[0] + nc[0], na[1] + nc[1]], l = hypot(...m) || 1, A = [q[0] - a[0] / la * k, q[1] - a[1] / la * k], C = [q[0] + c[0] / lc * k, q[1] + c[1] / lc * k];
      ring.push([A[0], A[1], na[0], na[1], 0]); if (F === 0) ring.push([(A[0] + C[0]) / 2 + m[0] / l * k * 0.2, (A[1] + C[1]) / 2 + m[1] / l * k * 0.2, m[0] / l, m[1] / l, 1]); ring.push([C[0], C[1], nc[0], nc[1], 0]);
    }
    const n = ring.length, inset = (R, d) => [R[0] - R[2] * d, R[1] - R[3] * d], row = (z, d, nz, e) => { const s = sqrt(max(0, 1 - nz * nz)), o = this.n; for (const R of ring) { const q = inset(R, d); this.point([q[0], q[1], z], [R[2] * s, R[3] * s, nz], max(e, R[4])); } return o; };
    const strip = (a, c) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.quad(a + i, a + j, c + j, c + i); } };
    const cap = (z, d, up) => { const o = this.n; for (const R of ring) { const q = inset(R, d); this.point([q[0], q[1], z], [0, 0, up], 0); } const poly = ears(ring.map(R => inset(R, d))); for (let i = 0; i < poly.length; i += 3) if (up > 0) this.idx.push(o + poly[i], o + poly[i + 1], o + poly[i + 2]); else this.idx.push(o + poly[i], o + poly[i + 2], o + poly[i + 1]); return o; };
    if (F === 2) { strip(row(z0, 0, 0, 0), row(z1, 0, 0, 0)); cap(z0, 0, -1); cap(z1, 0, 1); }
    else {
      const a = row(z0 + b, 0, 0, 0), c = row(z1 - b, 0, 0, 0); strip(a, c);
      const top = cap(z1, b, 1), low = cap(z0, b, -1);
      if (F === 0) { const m = row(z1 - b * 0.3, b * 0.3, 0.707, 1), m2 = row(z0 + b * 0.3, b * 0.3, -0.707, 1); strip(c, m); strip(m, top); strip(m2, a); strip(low, m2); } else { strip(c, top); strip(low, a); }
    }
    return this.end();
  }
  // a block: the middle of its underside, and its size (width, height, depth)
  box(c, s, paint, o = {}) {
    const [w, h, d] = s, x = c[0], y = c[1], z = c[2], g = paint.mat !== MAT.WOOD ? null : w >= d && w >= h ? [0, 1, 2] : h >= d ? [1, 0, 2] : [2, 1, 0];
    return this.at([x, y, z], [o.rx || 0, o.ry || 0, o.rz || 0], k => k.prism([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], -d / 2, d / 2, paint, { bevel: o.bevel ?? 0.5, grain: g }));
  }
  // a roof block with its ridge along x (or z): width, height, depth
  roof(c, s, paint, o = {}) {
    const [w, h, d] = s, along = o.along || 'x', L = along === 'x' ? w : d, S = along === 'x' ? d : w, t = o.flat || 0;
    return this.at(c, [0, along === 'x' ? 90 : 0, 0], k => k.prism(t ? [[-S / 2, 0], [S / 2, 0], [t / 2, h], [-t / 2, h]] : [[-S / 2, 0], [S / 2, 0], [0, h]], -L / 2, L / 2, paint, { bevel: o.bevel ?? 0.5, grain: [2, 1, 0] }));
  }
  // a turned shape: `prof` lists [radius, height] from the bottom up; corners are bevelled. `oval` squeezes z
  lathe(c, prof, paint, { n = 0, bevel = 0.4, oval = 1, from = 0, to = 360 } = {}) {
    this.begin(paint, [1, 0, 2]); const F = this.fine, big = max(...prof.map(p => p[0])), N = n || (F === 2 ? 8 : F === 1 ? (big > 5 ? 16 : 10) : big > 9 ? 32 : big > 2.5 ? 22 : 12), R = [], open = to - from < 359.9;
    for (let i = 0; i < prof.length; i++) {   // rows: [radius, height, normal out, normal up, edge]
      const q = prof[i], p = prof[i - 1], r = prof[i + 1], dir = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = hypot(x, y) || 1; return [y / l, -x / l, l, x / l, y / l]; };
      const A = p && dir(p, q), B = r && dir(q, r); if (!A || !B) { const V = A || B; R.push([q[0], q[1], V[0], V[1], 0]); continue; }
      const m = [A[0] + B[0], A[1] + B[1]], l = hypot(...m) || 1; if (A[0] * B[0] + A[1] * B[1] > 0.8) { R.push([q[0], q[1], m[0] / l, m[1] / l, 0]); continue; }
      if (F === 2) { R.push([q[0], q[1], A[0], A[1], 0], [q[0], q[1], B[0], B[1], 0]); continue; }
      const k = min(bevel, A[2] * 0.35, B[2] * 0.35), a = [q[0] - A[3] * k, q[1] - A[4] * k], b = [q[0] + B[3] * k, q[1] + B[4] * k];
      R.push([a[0], a[1], A[0], A[1], 0]); if (F === 0) R.push([(a[0] + b[0]) / 2 + m[0] / l * k * 0.2, (a[1] + b[1]) / 2 + m[1] / l * k * 0.2, m[0] / l, m[1] / l, 1]); R.push([b[0], b[1], B[0], B[1], 0]);
    }
    const base = this.n; for (const [r, y, nr, ny, e] of R) for (let i = 0; i <= N; i++) { const t = (from + (to - from) * i / N) * D, C = cos(t), S = sin(t), nn = unit([C * nr, ny, S * nr / oval]); this.point([c[0] + C * r, c[1] + y, c[2] + S * r * oval], nn, e); }
    const W = N + 1; for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < N; i++) { const a = base + j * W + i; this.quad(a, a + W, a + W + 1, a + 1); }
    return this.end();
  }
  cyl(c, r, h, paint, o = {}) { const t = o.top ?? r; return this.lathe(c, [[0, 0], [r, 0], [t, h], [0, h]], paint, o); }
  cone(c, r, h, paint, o = {}) { return this.lathe(c, [[0, 0], [r, 0], [0.01, h]], paint, o); }
  ball(c, r, paint, o = {}) { const n = this.fine === 2 ? 5 : this.fine === 1 ? 8 : 12, a0 = (o.from ?? -90) * D, a1 = PI / 2, k = o.tall ?? 1, p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([max(0.01, cos(a) * r), sin(a) * r * k]); } if (o.from !== undefined && o.from > -89) p.unshift([0.01, p[0][1]]); return this.lathe(c, p, paint, o); }
  // a rod from a to b
  rod(a, b, r, paint, o = {}) {
    const d = sub(b, a), L = hypot(...d), u = unit(d), yaw = Math.atan2(u[0], u[2]) / D, tip = Math.acos(max(-1, min(1, u[1]))) / D;
    return this.at(a, [0, yaw, 0], k => k.at([0, 0, 0], [tip, 0, 0], k => k.lathe([0, 0, 0], [[0, 0], [r, 0], [o.r1 ?? r, L], [0, L]], paint, { bevel: o.bevel ?? min(0.4, r * 0.4), n: o.n || (this.fine === 2 ? 5 : r > 2 ? 0 : this.fine ? 6 : 10) })));
  }
  line(pts, r, paint, o) { for (let i = 0; i + 1 < pts.length; i++) this.rod(pts[i], pts[i + 1], r, paint, o); return this; }
  // a thing seen from both sides with no thickness worth drawing: flags, sails, paper. rows of points
  sheet(rows, paint) {
    this.begin(paint, [0, 1, 2]); const H = rows.length, W = rows[0].length;
    for (const side of [1, -1]) {
      const o = this.n; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = sub(rows[j][min(W - 1, i + 1)], rows[j][max(0, i - 1)]), v = sub(rows[min(H - 1, j + 1)][i], rows[max(0, j - 1)][i]), nn = unit(cross(u, v)); this.point(add(rows[j][i], nn, 0.08 * side), [nn[0] * side, nn[1] * side, nn[2] * side], i === 0 || j === 0 || i === W - 1 || j === H - 1 ? 0.5 : 0); }
      for (let j = 0; j + 1 < H; j++) for (let i = 0; i + 1 < W; i++) { const a = o + j * W + i; if (side > 0) this.quad(a, a + 1, a + W + 1, a + W); else this.quad(a, a + W, a + W + 1, a + 1); }
    }
    return this.end();
  }
  // a skin over a row of outlines (each a list of points with the same count): hulls. closed: outlines are loops
  loft(rows, paint, { smooth = true, closed = false, edge = () => 0, grain = [2, 1, 0] } = {}) {
    this.begin(paint, grain); const H = rows.length, W = rows[0].length, at = (j, i) => rows[max(0, min(H - 1, j))][closed ? (i + W) % W : max(0, min(W - 1, i))];
    if (smooth) {
      const o = this.n; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const nn = unit(cross(sub(at(j, i + 1), at(j, i - 1)), sub(at(j + 1, i), at(j - 1, i)))); this.point(at(j, i), nn, edge(j / (H - 1), i / (W - 1))); }
      for (let j = 0; j + 1 < H; j++) for (let i = 0; i < W - (closed ? 0 : 1); i++) { const a = o + j * W + i, b = o + j * W + (i + 1) % W; this.quad(a, b, b + W, a + W); }
    } else for (let j = 0; j + 1 < H; j++) for (let i = 0; i < W - (closed ? 0 : 1); i++) { const A = at(j, i), B = at(j, i + 1), C = at(j + 1, i + 1), E = at(j + 1, i), nn = unit(cross(sub(B, A), sub(E, A))), e = [edge(j / (H - 1), i / (W - 1)), edge(j / (H - 1), (i + 1) / (W - 1)), edge((j + 1) / (H - 1), (i + 1) / (W - 1)), edge((j + 1) / (H - 1), i / (W - 1))]; this.quad(this.point(A, nn, e[0]), this.point(B, nn, e[1]), this.point(C, nn, e[2]), this.point(E, nn, e[3])); }
    return this.end();
  }

  // ---------------------------------------------------------------- small hardware
  screw(c, dir, r = 1, paint = metal('#a9a79f')) {   // a domed screw head with its slot
    if (this.fine === 2) return this; const u = unit(dir), yaw = Math.atan2(u[0], u[2]) / D, tip = Math.acos(max(-1, min(1, u[1]))) / D, a = (c[0] * 53 + c[1] * 31 + c[2] * 17) % 180;
    return this.at(c, [0, yaw, 0], k => k.at([0, 0, 0], [tip, 0, 0], k => { k.lathe([0, 0, 0], [[r, -0.2], [r, r * 0.22], [r * 0.6, r * 0.45], [0.01, r * 0.5]], paint, { n: this.fine ? 6 : 14 }); if (!this.fine) k.box([0, r * 0.33, 0], [r * 1.75, r * 0.2, r * 0.3], rubber('#1c1a18'), { bevel: 0.02, ry: a }); }));
  }
  // a wheel in its own frame, turning about x: tyre, hub and spokes or a dished disc
  wheel(r, w, { tyre = rubber(), hub = metal(), spokes = 0, rim = 0.72 } = {}) {
    return this.at([0, 0, 0], [0, 0, 90], k => {
      if (spokes) {
        k.lathe([0, -w / 2, 0], [[r * rim, 0], [r, 0], [r, w], [r * rim, w], [r * rim, 0]], tyre, { bevel: 0.25 });
        for (let i = 0; i < spokes; i++) { const a = i / spokes * PI * 2; k.rod([cos(a) * r * 0.16, 0, sin(a) * r * 0.16], [cos(a) * r * (rim + 0.03), 0, sin(a) * r * (rim + 0.03)], w * 0.26, hub, { n: 6 }); }
        k.cyl([0, -w * 0.75, 0], r * 0.22, w * 1.5, hub);
      } else {
        k.lathe([0, -w / 2, 0], [[r * 0.62, 0], [r * 0.92, 0], [r, w * 0.22], [r, w * 0.78], [r * 0.92, w], [r * 0.62, w], [r * 0.62, 0]], tyre, { bevel: 0.3 });
        for (const s of [0, 1]) k.at([0, s ? 0 : 0, 0], [s ? 180 : 0, 0, 0], k => k.lathe([0, 0, 0], [[r * 0.64, w * 0.30], [r * 0.52, w * 0.34], [r * 0.40, w * 0.22], [r * 0.20, w * 0.24], [r * 0.17, w * 0.46], [0.01, w * 0.5]], hub, { bevel: 0.15 }));
      }
    });
  }

  done() {
    // light reaching each point: less near the table and under or beside other parts
    const n = this.n, p = this.pos, q = this.nor;
    for (let i = 0; i < n; i++) {
      let hid = 0; const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], a = q[i * 3], b = q[i * 3 + 1], c = q[i * 3 + 2];
      if (this.fine < 2) for (const [h, w] of [[1.6, 0.26], [4.5, 0.22], [9, 0.14]]) { const X = x + a * h, Y = y + b * h, Z = z + c * h; if (Y < 0) { hid += w * 1.1; continue; } for (const B of this.boxes) if (!(i >= B[6] && i < B[7]) && X > B[0] && X < B[3] && Y > B[1] && Y < B[4] && Z > B[2] && Z < B[5]) { hid += w; break; } }
      const low = b < 0.5 ? max(0, 1 - y / 9) * 0.30 : 0; this.srf[i * 4 + 2] = floor(max(0.2, 1 - hid - low) * 255);
    }
    const { of, count: pieces } = piecesOf(this.boxes), span = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];   // which piece each point belongs to, and the room the model takes
    this.boxes.forEach((B, b) => { for (let i = B[6]; i < B[7]; i++) this.srf[i * 4 + 1] = of[b]; for (let k = 0; k < 3; k++) { span[k] = min(span[k], B[k]); span[k + 3] = max(span[k + 3], B[k + 3]); } });
    const idx = n < 65536 ? new Uint16Array(this.idx) : new Uint32Array(this.idx);
    return { pos: new Float32Array(p), nor: new Float32Array(q), col: new Uint8Array(this.col), srf: new Uint8Array(this.srf), loc: new Float32Array(this.loc), idx, count: idx.length, verts: n, parts: this.parts, pieces, span };
  }
}

// frames: rows of a 3 x 3 turn followed by a shift
function frame(p, [rx = 0, ry = 0, rz = 0]) {
  const a = cos(rx * D), b = sin(rx * D), c = cos(ry * D), d = sin(ry * D), e = cos(rz * D), f = sin(rz * D);   // about y, then x, then z
  return [c * e + d * b * f, -c * f + d * b * e, d * a, a * f, a * e, -b, -d * e + c * b * f, d * f + c * b * e, c * a, p[0], p[1], p[2]];
}
function join(A, B) {
  const R = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) R.push(A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]);
  return [...R, ...apply(A, [B[9], B[10], B[11]])];
}
const apply = (M, p) => [M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + M[9], M[3] * p[0] + M[4] * p[1] + M[5] * p[2] + M[10], M[6] * p[0] + M[7] * p[1] + M[8] * p[2] + M[11]];

// Cuts any simple outline into triangles.
function ears(pts) {
  const n = pts.length, V = pts.map((_, i) => i), out = [], area = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let guard = 0;
  while (V.length > 3 && guard++ < n * n) {
    let cut = false;
    for (let i = 0; i < V.length; i++) {
      const a = V[(i + V.length - 1) % V.length], b = V[i], c = V[(i + 1) % V.length], A = pts[a], B = pts[b], C = pts[c], s = area(A, B, C);
      if (s < -1e-7) continue; if (s > 1e-7 && V.some(j => j !== a && j !== b && j !== c && area(A, B, pts[j]) > 1e-7 && area(B, C, pts[j]) > 1e-7 && area(C, A, pts[j]) > 1e-7)) continue;
      out.push(a, b, c); V.splice(i, 1); cut = true; break;
    }
    if (!cut) break;
  }
  if (V.length >= 3) for (let i = 1; i + 1 < V.length; i++) out.push(V[0], V[i], V[i + 1]);
  return out;
}

// outlines for prism()
export const disc = (r, n = 24, sx = 1, sy = 1) => Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2; return [cos(a) * r * sx, sin(a) * r * sy]; });
export const arch = (w, h, n = 8) => { const p = [[-w / 2, 0], [w / 2, 0]], r = w / 2; for (let i = 0; i <= n; i++) { const a = i / n * PI; p.push([cos(a) * r, h - r + sin(a) * r]); } return p; };
