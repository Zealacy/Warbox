// Sculpting in code. A model is a list of parts, each a signed distance in millimetres, melted together with small
// fillets the way an injection mould does. mesh() turns the model into triangles at any grain, so one sculpt serves
// close-ups and far views. Every vertex carries the paint on it, how much light reaches it and how exposed it is.
//
// Figures stand at the origin on y = 0, face +z, and have their left hand on +x.

const { sqrt, abs, max, min } = Math;
const hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c);   // (Math.hypot is many times slower)
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ------------------------------------------------------------------ shapes: functions (x, y, z) -> distance
export const ball = (c, r) => (x, y, z) => hypot(x - c[0], y - c[1], z - c[2]) - r;
export const egg = (c, r) => {   // ellipsoid
  const m = min(r[0], r[1], r[2]);
  return (x, y, z) => {
    const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k0 = sqrt(a * a + b * b + d * d);
    if (k0 < 1e-4) return -m;
    const e = a / r[0], f = b / r[1], g = d / r[2];
    return k0 * (k0 - 1) / sqrt(e * e + f * f + g * g);
  };
};
// a limb: two balls of different size and everything between them; `sq` flattens it along z about its own line
export const limb = (a, b, ra, rb = ra, sq = 1) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], L = bx * bx + by * by + bz * bz;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * bx + py * by + pz * bz) / L, 0, 1);
    return hypot(px - bx * t, py - by * t, (pz - bz * t) * sq) / max(1, sq) - (ra + (rb - ra) * t);
  };
};
// an upright cone with an oval section: half-widths (x, z) at the bottom and the top
export const skirt = (c, h, r0, r1, round = 0.4) => (x, y, z) => {
  const t = clamp((y - c[1]) / h, 0, 1), rx = r0[0] + (r1[0] - r0[0]) * t, rz = r0[1] + (r1[1] - r0[1]) * t;
  const px = x - c[0], pz = z - c[2], k = sqrt((px / rx) ** 2 + (pz / rz) ** 2), g = sqrt((px / (rx * rx)) ** 2 + (pz / (rz * rz)) ** 2);
  const side = (k < 1e-4 ? -min(rx, rz) : k * (k - 1) / max(g, 1e-6)) + round, end = abs(y - c[1] - h / 2) - h / 2 + round;
  return min(max(side, end), 0) + hypot(max(side, 0), max(end, 0)) - round;
};
export const brick = (c, h, r = 0.3) => (x, y, z) => {   // rounded box, h: half sizes
  const a = abs(x - c[0]) - h[0] + r, b = abs(y - c[1]) - h[1] + r, d = abs(z - c[2]) - h[2] + r;
  return hypot(max(a, 0), max(b, 0), max(d, 0)) + min(max(a, b, d), 0) - r;
};
// a ring round an upright axis, oval, with a flat or round band
export const band = (c, rx, rz, h, t) => (x, y, z) => {
  const px = x - c[0], pz = z - c[2], k = sqrt((px / rx) ** 2 + (pz / rz) ** 2), g = sqrt((px / (rx * rx)) ** 2 + (pz / (rz * rz)) ** 2);
  const d = abs(k * (k - 1) / max(g, 1e-6)) - t, e = abs(y - c[1]) - h;
  return min(max(d, e), 0) + hypot(max(d, 0), max(e, 0)) - 0.12;
};
// the same shape turned: rotation in degrees about x, y, z through a point
export const turn = (f, at, rx = 0, ry = 0, rz = 0) => {
  const R = matrix(rx, ry, rz);
  return (x, y, z) => { const a = x - at[0], b = y - at[1], c = z - at[2]; return f(R[0] * a + R[3] * b + R[6] * c + at[0], R[1] * a + R[4] * b + R[7] * c + at[1], R[2] * a + R[5] * b + R[8] * c + at[2]); };
};
export function matrix(rx, ry, rz) {
  const D = Math.PI / 180, a = Math.cos(rx * D), b = Math.sin(rx * D), c = Math.cos(ry * D), d = Math.sin(ry * D), e = Math.cos(rz * D), f = Math.sin(rz * D);
  return [c * e, a * f + b * d * e, b * f - a * d * e, -c * f, a * e - b * d * f, b * e + a * d * f, d, -b * c, a * c];
}
export const less = (f, g, k = 0) => (x, y, z) => { const a = f(x, y, z), b = -g(x, y, z); if (!k) return max(a, b); const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * 0.25; };
export const only = (f, g) => (x, y, z) => max(f(x, y, z), g(x, y, z));
export const plus = (f, disp) => (x, y, z) => f(x, y, z) + disp(x, y, z);

// ------------------------------------------------------------------ models
// Paints: colour (sRGB hex; null is the bare plastic, which takes the nation's colour), roughness, metal.
export class Model {
  constructor(span = [-45, 45], deep = 45) { this.parts = []; this.span = span; this.deep = deep; }   // how far along x, and forward and back, the parts may lie
  // k: how far this part melts into what is there already
  add(f, paint = null, k = 0.5) { this.parts.push({ f, k, paint }); return this; }
  bound(pad = 0) {   // boxes round the parts, so far ones are skipped
    for (const p of this.parts) if (!p.c) sphere(p, this.span, this.deep);
    this.pad = pad; return this;
  }
  // The parts that can matter at any point within `r` of c where the surface is at most `d` away. The others are too far
  // off to be the nearest there or to melt into what is, so leaving them out changes nothing but the time it takes.
  close(c, r, d, from = this.parts) {
    let L = from; for (let pass = 0; pass < 2; pass++) { let k = 0; for (const p of L) k = max(k, p.k); L = L.filter(p => { const most = d + k + p.k + 0.6; return hypot(c[0] - p.c[0], c[1] - p.c[1], c[2] - p.c[2]) - p.r - r <= most && (p.r > 900 || p.f(c[0], c[1], c[2]) - r * 1.4 <= most); }); }
    return L;
  }
  dist(x, y, z, parts = this.parts) {
    let d = 1e3;
    for (const p of parts) {
      const far = hypot(x - p.c[0], y - p.c[1], z - p.c[2]) - p.r; if (far > d + p.k + 0.5) continue;
      const e = p.f(x, y, z) - this.pad * (p.thin || 0), k = p.k;
      if (k <= 0) { d = min(d, e); continue; }
      const h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * 0.25;
    }
    return d;
  }
  // The paint at a point: the nearest dab, how far the next one has mixed in, and how much of the plastic it covers.
  // On coarse copies, seen from far off, `less` holds small dabs back so a crowd still reads as its nation's colour.
  paintAt(x, y, z, soft, less = 0) {
    let bare = 1e3, e1 = 1e3, e2 = 1e3, p1 = null, p2 = null;
    for (const p of this.parts) {
      const far = hypot(x - p.c[0], y - p.c[1], z - p.c[2]) - p.r - 1; if (far > (p.paint ? e2 : bare)) continue;
      const e = p.f(x, y, z); if (!p.paint) { if (e < bare) bare = e; continue; }
      if (p.paint === p1) { if (e < e1) e1 = e; } else if (e < e1) { e2 = e1; p2 = p1; e1 = e; p1 = p.paint; } else if (e < e2) { e2 = e; p2 = p.paint; }
    }
    return { p1, p2, mix: p2 ? clamp(0.5 - (e2 - e1) / soft, 0, 0.5) : 0, cover: p1 ? clamp(0.5 + (bare - e1 - less) / soft, 0, 1) : 0 };
  }
  // the front of the figure at (x, y): lay a strap on it
  front(x, y, from = 14) { this.bound(); let z = from; for (let k = 0; k < 60; k++) { const d = this.dist(x, y, z); if (d < 0.02) break; z -= max(0.05, d * 0.8); } return z; }
}
// a ball that holds a part, found by looking at it on a coarse grid
function sphere(p, span, deep) {
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; const S = 3;
  for (let x = span[0]; x <= span[1]; x += S) for (let y = -9; y <= 90; y += S) for (let z = -deep; z <= deep; z += S) if (p.f(x, y, z) < S * 1.2) {
    lo = [min(lo[0], x), min(lo[1], y), min(lo[2], z)]; hi = [max(hi[0], x), max(hi[1], y), max(hi[2], z)];
  }
  if (hi[0] < lo[0]) { p.c = [0, 0, 0]; p.r = 1e3; return; }
  p.c = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2]; p.r = hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2;
  p.lo = lo; p.hi = hi;
}

const hexRgb = c => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

// ------------------------------------------------------------------ to triangles (surface nets)
// grain: size of the grid in mm. Thin parts are thickened on coarse grids so rifles do not vanish in the distance.
export function mesh(model, grain) { return finished(meshing(model, grain)); }
export const finished = job => { let r; do r = job.next(); while (!r.done); return r.value; };
// the same in small steps, so a long job can be spread over many frames
export function* meshing(model, grain) {
  model.bound(clamp(grain * 0.55 - 0.35, 0, 0.9));
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const p of model.parts) if (p.lo) for (let a = 0; a < 3; a++) { lo[a] = min(lo[a], p.lo[a]); hi[a] = max(hi[a], p.hi[a]); }
  const pad = grain * 2 + 1, B = 4;   // blocks of 4 cells
  const n = [0, 1, 2].map(a => Math.ceil((hi[a] - lo[a] + 2 * pad) / grain / B) * B + 1), o = lo.map(v => v - pad);
  const [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz).fill(9), at = (i, j, k) => i + nx * (j + ny * k);
  const half = B * grain * 0.5, reach = half * 1.7321 * 1.35 + grain * 2, bx = (nx - 1) / B, by = (ny - 1) / B, blocks = [];   // blocks: for each one the surface runs through, the parts near it
  for (let k = 0; k < nz - 1; k += B) for (let j = 0; j < ny - 1; j += B) { yield; for (let i = 0; i < nx - 1; i += B) {
    const mid = [o[0] + i * grain + half, o[1] + j * grain + half, o[2] + k * grain + half], d = model.dist(...mid);
    const skip = abs(d) > reach, L = skip ? null : model.close(mid, half * 1.7321, max(0, d) + half * 1.7321 * 1.35); if (L) blocks[(i + bx * (j + by * k)) / B] = { mid, L };
    for (let c = k; c <= k + B; c++) for (let b = j; b <= j + B; b++) for (let a = i; a <= i + B; a++) {
      const q = at(a, b, c); if (D[q] !== 9 && D[q] !== -8) continue;
      D[q] = skip ? (d < 0 ? -8 : 9) : model.dist(o[0] + a * grain, o[1] + b * grain, o[2] + c * grain, L);
    }
  } }
  // every cell the surface may run through, in rows
  const cells = visit => { for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) { const row = bx * (Math.floor(j / B) + by * Math.floor(k / B)); for (let i = 0; i < nx - 1; i += B) { const b = blocks[row + i / B]; if (b) for (let a = i; a < i + B; a++) visit(a, j, k, b); } } };
  const pos = [], own = [], cell = new Int32Array(nx * ny * nz).fill(-1), idx = [], v = new Float32Array(8);
  cells((i, j, k, b) => {
    const q = at(i, j, k); let mask = 0;
    for (let c = 0; c < 8; c++) { v[c] = D[q + (c & 1) + nx * ((c >> 1 & 1) + ny * (c >> 2))]; if (v[c] < 0) mask |= 1 << c; }
    if (mask === 0 || mask === 255) return;
    let sx = 0, sy = 0, sz = 0, m = 0;
    for (let c = 0; c < 8; c++) for (let ax = 0; ax < 3; ax++) {
      const e = c | (1 << ax); if (e === c || (v[c] < 0) === (v[e] < 0)) continue;
      const t = v[c] / (v[c] - v[e]);
      sx += (c & 1) + (ax === 0 ? t : 0); sy += (c >> 1 & 1) + (ax === 1 ? t : 0); sz += (c >> 2) + (ax === 2 ? t : 0); m++;
    }
    cell[q] = own.length; own.push(b); pos.push(o[0] + (i + sx / m) * grain, o[1] + (j + sy / m) * grain, o[2] + (k + sz / m) * grain);
  });
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); }, X = 1, Y = nx, Z = nx * ny;
  cells((i, j, k) => {
    if (!i || !j || !k) return; const q = at(i, j, k), s = D[q] < 0;
    if (s !== D[q + X] < 0) quad(cell[q - Y - Z], cell[q - Z], cell[q], cell[q - Y], !s);
    if (s !== D[q + Y] < 0) quad(cell[q - X - Z], cell[q - X], cell[q], cell[q - Z], !s);
    if (s !== D[q + Z] < 0) quad(cell[q - X - Y], cell[q - Y], cell[q], cell[q - X], !s);
  });
  for (const b of blocks) if (b) { const r = half * 1.7321 + grain * 0.7; b.skin = model.close(b.mid, r + 1.2, 1.9); b.wide = model.close(b.mid, r + 5.1, 7); }
  return yield* finish(model, pos, idx, grain, own);
}

// Pull vertices onto the surface and give each its normal, paint, light and wear.
function* finish(model, pos, idx, grain, own) {
  const n = pos.length / 3, P = new Float32Array(pos), N = new Float32Array(n * 3), C = new Uint8Array(n * 4), S = new Uint8Array(n * 4);
  let L = null; const f = (x, y, z) => model.dist(x, y, z, L), e = max(0.12, min(0.3, grain * 0.3));
  for (let i = 0; i < n; i++) {
    if (i % 64 === 0) yield; L = own[i].skin;
    let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], gx = 0, gy = 0, gz = 0;
    for (let r = 0; r < 2; r++) {
      gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e);
      const L = hypot(gx, gy, gz) || 1; gx /= L; gy /= L; gz /= L;
      if (r === 0) { const d = clamp(f(x, y, z), -grain * 0.6, grain * 0.6); x -= gx * d; y -= gy * d; z -= gz * d; }
    }
    P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; N[i * 3] = gx; N[i * 3 + 1] = gy; N[i * 3 + 2] = gz;
    // light that reaches this point past the rest of the figure and the ground it stands on
    let block = 0, w = 1;
    for (const h of [0.5, 1.2, 2.6, 5]) { if (h > 2) L = own[i].wide; block += w * max(0, h - min(f(x + gx * h, y + gy * h, z + gz * h), max(0, y + gy * h) + 0.4)) / h; w *= 0.72; }
    const ao = clamp(1 - block * 0.42, 0, 1);
    // how far the surface sticks out here: edges and corners lose their paint first
    L = own[i].skin; const q = 0.55, d0 = f(x, y, z), bend = (f(x + q, y, z) + f(x - q, y, z) + f(x, y + q, z) + f(x, y - q, z) + f(x, y, z + q) + f(x, y, z - q) - 6 * d0) / (q * q);
    const { p1, p2, mix, cover } = model.paintAt(x, y, z, min(3, grain * 1.7), max(0, grain - 1) * 0.75), at = (k, d) => (p1 ? (p1[k] ?? d) * (1 - mix) + (p2 ? (p2[k] ?? d) * mix : 0) : d), a = p1 ? hexRgb(p1.col) : [255, 255, 255], b = p2 ? hexRgb(p2.col) : a;
    for (let c = 0; c < 3; c++) C[i * 4 + c] = Math.round(a[c] * (1 - mix) + b[c] * mix);
    C[i * 4 + 3] = Math.round(cover * 255); S[i * 4] = Math.round(at('rough', 0.5) * 255); S[i * 4 + 1] = Math.round(at('metal', 0) * 255);
    S[i * 4 + 2] = Math.round(ao * 255); S[i * 4 + 3] = Math.round(clamp(0.5 + bend * 0.22 * (model.wear ?? 1), 0, 1) * 255);
  }
  return { pos: P, nor: N, col: C, srf: S, idx: n < 65536 ? new Uint16Array(idx) : new Uint32Array(idx), count: idx.length, verts: n };
}
