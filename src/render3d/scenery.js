// What stands on the board: bottle-brush pines, foam trees on pegs, pebbles, felt mounds and crumpled-paper peaks (mm),
// and wool borders pinned along a nation's edge (tiles).
import { Model, mesh, ball, egg, limb, plus, brick, less, skirt } from './sculpt.js';

const { sin, cos, sqrt, max, min } = Math;
const TAU = Math.PI * 2;
export function random(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Lists of points turned into the same shape of mesh that the sculptor makes.
function raw() {
  const pos = [], nor = [], col = [], srf = [], idx = [];
  return {
    pos, idx, point(p, n, c, s) { pos.push(...p); nor.push(...n); col.push(...c); srf.push(...s); return pos.length / 3 - 1; },
    done() { const b = a => new Uint8Array(a.map(v => max(0, min(255, Math.round(v * 255))))); return { pos: new Float32Array(pos), nor: new Float32Array(nor), col: b(col), srf: b(srf), idx: new Uint32Array(idx), count: idx.length, verts: pos.length / 3 }; },
  };
}

// A bottle-brush pine: wire twisted round thousands of bristles, clipped to a cone, on a turned wooden foot.
export function pine(hairs = 1500, seed = 1, H = 62, W = 17) {
  const m = raw(), R = random(seed), foot = 9;
  const ring = (y, r, n, c, s, ny) => { const a = []; for (let k = 0; k < n; k++) { const t = k / n * TAU, l = sqrt(1 + ny * ny); a.push(m.point([cos(t) * r, y, sin(t) * r], [cos(t) / l, ny / l, sin(t) / l], c, s)); } return a; };
  const join = (a, b) => { const n = a.length; for (let k = 0; k < n; k++) { const j = (k + 1) % n; m.idx.push(a[k], b[k], b[j], a[k], b[j], a[j]); } };
  const N = hairs > 600 ? 14 : 8, wood = [0, 0, 0, 0], ws = [0.4, 0, 0.9, 0.5];
  const f = [ring(0, 5.4, N, wood, ws, -0.2), ring(1.6, 5.6, N, wood, ws, 0.3), ring(3, 4.4, N, wood, ws, 1), ring(3.4, 1.5, N, wood, ws, 2), ring(foot, 1.2, N, wood, ws, 0)];
  for (let k = 0; k + 1 < f.length; k++) join(f[k], f[k + 1]);
  const at = u => W * (0.10 + 0.90 * (1 - u) ** 0.85) * (0.96 + 0.05 * sin(u * 23 + seed));   // half-width at a height
  // a dark core so the wire never shows light through it
  const core = []; for (let k = 0; k <= 5; k++) { const u = k / 5; core.push(ring(foot - 1.5 + u * (H - foot - 1), at(u) * 0.62, N, [1, 0, 0, 0], [0.1, 0, 0.35, 0.4], 0.3)); } for (let k = 0; k < 5; k++) join(core[k], core[k + 1]);
  const thick = 0.42 * sqrt(1500 / hairs);
  for (let k = 0; k < hairs; k++) {
    const u = 1 - sqrt(1 - (k + R()) / hairs * 0.995), y = foot - 2 + u * (H - foot + 2), t = k * 2.39996 + R() * 0.7, r = at(u) * (0.86 + R() * 0.22), dr = 0.10 + R() * 0.32, c = cos(t), s = sin(t), v = R();
    const A = [c * r * 0.25, y, s * r * 0.25], B = [c * r, y + r * dr, s * r], w = thick * (0.8 + R() * 0.6), nx = [c * 0.75, 0.66, s * 0.75], open = 0.45 + 0.55 * u;
    const a = m.point([A[0] - s * w, A[1], A[2] + c * w], nx, [1, 0, 0, 1], [0, 0, 0.25, v]), b = m.point([A[0] + s * w, A[1], A[2] - c * w], nx, [1, 0, 0, 1], [0, 0, 0.25, v]);
    const d = m.point([B[0] - s * w * 0.55, B[1], B[2] + c * w * 0.55], nx, [1, 0, 0, 1], [1, 0, open, v]), e = m.point([B[0] + s * w * 0.55, B[1] + w * 0.3, B[2] - c * w * 0.55], nx, [1, 0, 0, 1], [1, 0, open, v]);
    m.idx.push(a, b, e, a, e, d);
  }
  return m.done();
}

// Rough clumps: noise with no direction to it.
const speck = (i, j, k) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const clumps = (x, y, z) => {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), S = t => t * t * (3 - 2 * t), u = S(x - i), v = S(y - j), w = S(z - k), m = (a, b, t) => a + (b - a) * t;
  return m(m(m(speck(i, j, k), speck(i + 1, j, k), u), m(speck(i, j + 1, k), speck(i + 1, j + 1, k), u), v), m(m(speck(i, j, k + 1), speck(i + 1, j, k + 1), u), m(speck(i, j + 1, k + 1), speck(i + 1, j + 1, k + 1), u), v), w) - 0.5;
};
const crumbs = (a, s) => (x, y, z) => a * (clumps(x * 0.42 + s * 9, y * 0.42, z * 0.42) + 0.6 * clumps(x * 0.93 + 7, y * 0.93 + s * 5, z * 0.93) + 0.35 * clumps(x * 0.17, y * 0.17 + 3, z * 0.17 + s));
const lumps = (a, f, s) => (x, y, z) => a * (sin(x * f + s) * sin(y * f * 1.1 + s * 2) * sin(z * f * 0.93 + s * 3) + 0.6 * sin(x * f * 2.3 + z * f + s) * sin(y * f * 2.1 - s) * sin(z * f * 2.6 + s) + 0.4 * sin(x * f * 4.7 - y * f + s) * sin(y * f * 4.3 + s) * sin(z * f * 5.1 + x * f));
const PEG = { col: '#a9794a', rough: 0.5 };

export function foamTree(seed = 1) {
  const m = new Model(), R = random(seed), H = 44;
  m.add(limb([0, 0, 0], [0.6, 24, 0.3], 1.9, 1.4), PEG, 0).add(egg([0, 0.8, 0], [6, 1.5, 6]), PEG, 1);
  const n = 7; for (let k = 0; k < n; k++) {
    const t = k * 2.39996 + R(), r = k ? 7.2 * sqrt((k + 0.5) / n) + 1.5 : 0, s = 8.8 - k * 0.35 + R() * 2.2;
    m.add(plus(ball([cos(t) * r, H - 16 + (k ? (R() - 0.3) * 9 : 7), sin(t) * r], s), crumbs(3.4, seed + k)), null, 2.2);
  }
  return m;
}
// A tuft of cotton wool pulled off the roll: soft lumps with loose hairs all round.
export function cotton(seed = 1, grain = 1.3, hairs = 700) {
  const M = new Model(), R = random(seed);
  for (let k = 0; k < 6; k++) { const t = k * 2.39996 + R(), r = k ? 6.6 : 0; M.add(plus(ball([cos(t) * r, 8 + (R() - 0.4) * 8, sin(t) * r * 0.8], 3.6 + R() * 3.4), crumbs(4.2, seed + k)), null, 2.4); }
  const S = mesh(M, grain), m = raw(), n = S.verts;
  for (let k = 0; k < hairs; k++) {
    const i = Math.floor(R() * n) * 3, p = [S.pos[i], S.pos[i + 1], S.pos[i + 2]], q = [S.nor[i], S.nor[i + 1], S.nor[i + 2]], l = 0.7 + R() * R() * 2.6, w = 0.07, a = [R() - 0.5, R() - 0.5, R() - 0.5];
    const e = [p[0] + (q[0] + a[0] * 1.6) * l, p[1] + (q[1] + a[1] * 1.6) * l, p[2] + (q[2] + a[2] * 1.6) * l], c = [255, 255, 255, 255].map(() => 1), s = [0.9, 0, 0.9, 0.5];
    m.idx.push(n + m.point([p[0] - w, p[1], p[2] + w], q, c, s), n + m.point([p[0] + w, p[1], p[2] - w], q, c, s), n + m.point(e, q, c, s));
  }
  const H = m.done(), join = (a, b, T) => { const o = new T(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
  return { pos: join(S.pos, H.pos, Float32Array), nor: join(S.nor, H.nor, Float32Array), col: join(S.col, H.col, Uint8Array), srf: join(S.srf, H.srf, Uint8Array), idx: join(S.idx, H.idx, Uint32Array), count: S.count + H.count, verts: n + H.verts };
}
// Broken bits of plastic, and the steel ball a toy gun shoots.
export function shard(seed = 1) { const m = new Model(), R = random(seed); m.add(plus(brick([0, 1.2, 0], [1.5 + R(), 0.55, 0.9 + R() * 0.8], 0.15), (x, y, z) => max(-0.3, x * 0.35 + z * 0.4 - 0.5)), null, 0); return m; }
export function bead() { return new Model().add(ball([0, 0, 0], 1.7), { col: '#c9ccd0', rough: 0.18, metal: 1 }, 0); }
export function bush(seed = 1) {
  const m = new Model(), R = random(seed);
  for (let k = 0; k < 4; k++) { const t = k * 2.1 + R(); m.add(plus(ball([cos(t) * 5 * (k ? 1 : 0), 4 + R() * 2, sin(t) * 4.4 * (k ? 1 : 0)], 5.6 + R() * 1.6), crumbs(3, seed + k)), null, 1.8); }
  return m;
}
// Packing paper crumpled, opened out and bunched into a peak: smooth faces that meet in folds. The small creases are drawn
// by the shader; `n` is how finely the shape itself is cut.
export function peak(seed = 1, W = 27, H = 50, n = 88) {
  const R = random(seed), P = Array.from({ length: 15 }, () => { const t = R() * TAU, y = 0.25 + R() * 0.75, k = 0.70 + R() * 0.42; return [cos(t), y, sin(t), k]; }), gully = Array.from({ length: 7 }, (_, k) => [(k + R() * 0.7) / 7 * TAU, 0.10 + R() * 0.16, (R() - 0.5) * 1.6]);
  const m = raw(), rows = Math.round(n * 0.62), f = (a, u) => {   // distance out from the axis at an angle and height
    const x = cos(a), z = sin(a); let d = 1e9, fold = 0;
    for (const [px, py, pz, k] of P) { const e = x * px + z * pz; if (e > 0.15) { const q = (k - py * u * 0.95) / e, h = max(0.05 - Math.abs(d - q), 0) / 0.05; d = min(d, q) - h * h * 0.0125; } }
    for (const [t, deep, lean] of gully) { let g = a - t - lean * u; g -= Math.round(g / TAU) * TAU; fold -= deep * max(0, 1 - Math.abs(g) * 4.2); }   // creases running down from the top
    fold += (Math.abs(sin(a * 5 + u * 7 + seed)) - 0.5) * 0.07;
    return max(0.012, min(d, (1 - u) * 1.32 + 0.04) + fold * (1 - u) * 1.1) * W * (1 + 0.20 * (1 - u) ** 8);
  };
  const at = (a, u) => { const r = f(a, u); return [cos(a) * r, u * H * (1 + 0.03 * sin(a * 3 + seed) * u), sin(a) * r]; }, base = m.pos.length / 3;
  for (let j = 0; j <= rows; j++) for (let i = 0; i < n; i++) {
    const u = (j / rows) ** 0.95, a = i / n * TAU, p = at(a, u), e = 0.7 / n, q = at(a + e * TAU, u), q0 = at(a - e * TAU, u), s = at(a, min(1, u + e)), s0 = at(a, max(0, u - e));
    const A = [q[0] - q0[0], q[1] - q0[1], q[2] - q0[2]], B = [s[0] - s0[0], s[1] - s0[1], s[2] - s0[2]]; let N = [B[1] * A[2] - B[2] * A[1], B[2] * A[0] - B[0] * A[2], B[0] * A[1] - B[1] * A[0]]; const l = sqrt(N[0] ** 2 + N[1] ** 2 + N[2] ** 2) || 1; N = N.map(v => v / l); if (N[0] * p[0] + N[2] * p[2] + N[1] < 0) N = N.map(v => -v);
    const near = (f(a - 0.16, u) + f(a + 0.16, u) + f(a - 0.32, u) + f(a + 0.32, u)) / 4, r = f(a, u);
    m.point(p, N, [1, 1, 1, 1], [0.9, 0, max(0.25, min(1, 0.80 + (r - near) * 0.10)) * (0.55 + 0.45 * min(1, p[1] / 9)), max(0, min(1, 0.5 + (r - near) * 0.22))]);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = base + j * n + i, b = base + j * n + (i + 1) % n, c = a + n, d = b + n; m.idx.push(a, c, b, b, c, d); }
  return m.done();
}
export function pebbles(seed = 1) {
  const m = new Model(), R = random(seed), G = [{ col: '#8f877b', rough: 0.55 }, { col: '#a79c8a', rough: 0.6 }, { col: '#756f68', rough: 0.5 }];
  for (let k = 0; k < 5; k++) { const t = k * 1.9 + R(), r = k ? 5 + R() * 4 : 0, s = k ? 2.4 + R() * 2 : 4.6; m.add(plus(egg([cos(t) * r, s * 0.45, sin(t) * r], [s * 1.2, s * 0.75, s]), lumps(0.35, 0.5, seed + k)), G[k % 3], 0.1); }
  return m;
}
export function mapPin() { const m = new Model(), P = { col: '#d8d8dc', rough: 0.25, metal: 1 }; m.add(limb([0, 0, 0], [0, 6, 0], 0.45), P, 0).add(egg([0, 6.6, 0], [4, 1, 4]), null, 0.3).add(limb([0, 7.4, 0], [0, 12.4, 0], 2.1, 2.7), null, 0.7).add(egg([0, 13.6, 0], [4.1, 1.5, 4.1]), null, 0.6); return m; }

// ------------------------------------------------------------------ things from round the house, for scale (mm)
export function pencil() {
  const m = new Model([-24, 180]), hex = (y, z) => max(Math.abs(y), Math.abs(y) * 0.5 + Math.abs(z) * 0.866) - 3.55, cone = x => (171 - x) * 0.165, span = (a, b) => (x, y, z) => { const Y = y - 3.6; return max(max(hex(Y, z), sqrt(Y * Y + z * z) - cone(x)) * 0.93, a - x, x - b); };
  m.add(span(0, 150.5), { col: '#20483a', rough: 0.24 }, 0).add(span(149.5, 166), { col: '#d7ab74', rough: 0.7 }, 0).add(span(165.5, 171), { col: '#2b2b2e', rough: 0.35 }, 0);
  const tube = (a, b, r, w = 0) => (x, y, z) => { const Y = y - 3.6; return max(sqrt(Y * Y + z * z) - r - w * sin(x * 2.4), a - x, x - b); };
  return m.add(tube(4, 9, 3.95), { col: '#c9a23f', rough: 0.3, metal: 1 }, 0).add(tube(-9, 1, 3.8, 0.12), { col: '#b9bcc0', rough: 0.28, metal: 1 }, 0).add(tube(-16, -8.5, 3.4), { col: '#b9665c', rough: 0.85 }, 0);
}
export function button() {
  const m = new Model(), disc = (r, h, y) => (x, Y, z) => { const a = sqrt(x * x + z * z) - r + 0.8, b = Math.abs(Y - y) - h + 0.8; return min(max(a, b), 0) + sqrt(max(a, 0) ** 2 + max(b, 0) ** 2) - 0.8; };
  let f = less(disc(11, 1.7, 1.7), disc(8.2, 1.6, 4), 0.6); for (const [x, z] of [[2.2, 2.2], [-2.2, 2.2], [2.2, -2.2], [-2.2, -2.2]]) f = less(f, limb([x, -2, z], [x, 6, z], 1.05), 0.3);
  return m.add(f, null, 0);
}
export const cube = (paint, s = 19) => { const m = new Model(); m.add(brick([0, s, 0], [s, s, s], 1.6), null, 0); if (paint) m.add(brick([0, s, 0], [s - 3.6, s + 0.18, s - 3.6], 0.5), paint, 0).add(brick([0, s, 0], [s - 3.6, s - 3.6, s + 0.18], 0.5), paint, 0).add(brick([0, s, 0], [s + 0.18, s - 3.6, s - 3.6], 0.5), paint, 0); return m; };
export function reel(thread) {
  const m = new Model(), cyl = (r0, r1, a, b) => skirt([0, a, 0], b - a, [r0, r0], [r1, r1], 0.7);
  m.add(less(cyl(14, 14, 0, 4), limb([0, -4, 0], [0, 60, 0], 3.4), 0.3), null, 0).add(cyl(9, 9, 3, 33), null, 0).add(less(cyl(14, 14, 32, 36), limb([0, -4, 0], [0, 60, 0], 3.4), 0.3), null, 0);
  return m.add((x, y, z) => max(sqrt(x * x + z * z) - 11.6 - 0.32 * Math.abs(sin(y * 2.6 + Math.atan2(z, x) * 0.5)), 5 - y, y - 31), { col: thread, rough: 0.8 }, 0);
}
// A strip of masking tape, torn at both ends.
export function tape(seed = 1, L = 64, W = 19) {
  const m = raw(), R = random(seed), n = 26, at = (i, j) => { const u = j / 4, end = i === 0 || i === n ? (R() - 0.5) * 4 : 0; return [(i / n - 0.5) * L + end, 0.35 + max(0, sin(i * 1.9 + j) * 0.12 + sin(i * 0.7) * 0.10), (u - 0.5) * W]; };
  const V = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= 4; j++) V.push(m.point(at(i, j), [sin(i * 2.3 + j) * 0.10, 0.99, sin(i * 1.1 - j * 2) * 0.05], [1, 1, 1, 0], [0.8, 0, 1, 0.4]));
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = V[i * 5 + j], b = V[i * 5 + j + 1], c = V[i * 5 + 5 + j], d = V[i * 5 + 6 + j]; m.idx.push(a, b, d, a, d, c); }
  return m.done();
}

// ------------------------------------------------------------------ wool borders
// The edges of everything one nation holds, as smooth lines drawn just inside its land. Returns lists of [tile x, tile y].
export function borderLines(map, owners, n) {
  const { w, h, region } = map, mine = (x, y) => x >= 0 && y >= 0 && x < w && y < h && region[y * w + x] >= 0 && owners[region[y * w + x]] === n;
  const next = new Map(), put = (a, b, x, y) => { const k = a + ',' + b; if (!next.has(k)) next.set(k, []); next.get(k).push([x, y]); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mine(x, y)) {   // walk with the land on the right
    if (!mine(x, y - 1)) put(x, y, x + 1, y); if (!mine(x + 1, y)) put(x + 1, y, x + 1, y + 1); if (!mine(x, y + 1)) put(x + 1, y + 1, x, y + 1); if (!mine(x - 1, y)) put(x, y + 1, x, y);
  }
  const loops = [];
  for (const [k, list] of next) while (list.length) {
    const start = k.split(',').map(Number), L = [start]; let p = list.pop();
    while (p[0] !== start[0] || p[1] !== start[1]) { L.push(p); const o = next.get(p[0] + ',' + p[1]); if (!o || !o.length) break; p = o.pop(); }
    if (L.length < 4) continue;
    let q = L; for (let r = 0; r < 4; r++) q = q.map((a, i) => { const b = q[(i + q.length - 1) % q.length], c = q[(i + 1) % q.length]; return [(a[0] * 2 + b[0] + c[0]) / 4, (a[1] * 2 + b[1] + c[1]) / 4]; });
    for (let r = 0; r < 2; r++) { const o = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } q = o; }
    loops.push(q.map((a, i) => { const b = q[(i + 1) % q.length], c = q[(i + q.length - 1) % q.length], dx = b[0] - c[0], dy = b[1] - c[1], l = Math.hypot(dx, dy) || 1; return [a[0] - dy / l * 0.19, a[1] + dx / l * 0.19]; }));   // inwards
  }
  return loops;
}
// Yarn laid along lines: closed ones, or loose lengths (open). y runs across the table, stretched to match the camera.
// at: for every point of every line, when it is laid or picked up (see wool.js); it goes along with the yarn's own measure.
export function yarn(loops, stretch, r = 0.055, sides = 8, at = null, open = false) {
  const m = raw(), R = random(3); m.along = [];
  loops.forEach((L, l) => {
    let along = 0; const n = L.length, last = open ? n - 1 : n, base = m.pos.length / 3, when = i => (at ? at[l][i % n] : 0);
    for (let i = 0; i <= last; i++) {
      const p = L[i % n], a = open ? L[max(0, i - 1)] : L[(i + n - 1) % n], b = open ? L[min(n - 1, i + 1)] : L[(i + 1) % n], dx = b[0] - a[0], dy = -(b[1] - a[1]) * stretch, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, z = r * 0.75 + 0.012 * sin(p[0] * 1.7 + p[1] * 2.3) ** 2;
      const wob = 0.018 * sin(p[0] * 1.1 + p[1] * 1.5) + 0.012 * sin(p[0] * 3.1 - p[1] * 3.9);   // it wanders a little, the same way every time it lies here
      for (let k = 0; k <= sides; k++) { const t = k / sides * TAU, c = cos(t), s = sin(t); m.along.push(along, t, when(i)); m.point([p[0] + nx * (c * r + wob), -p[1] * stretch + ny * (c * r + wob), z + s * r], [nx * c, ny * c, s], [1, 1, 1, 1], [0.9, k / sides, 0.55 + 0.45 * max(0, s), 0.5]); }
      const q = L[(i + 1) % n]; along += Math.hypot(q[0] - p[0], (q[1] - p[1]) * stretch);
    }
    const row = sides + 1; for (let i = 0; i < last; i++) for (let k = 0; k < sides; k++) { const a = base + i * row, b = a + row; m.idx.push(a + k, b + k, b + k + 1, a + k, b + k + 1, a + k + 1); }
    for (let i = 0; i < last; i++) for (let k = 0; k < 7; k++) {   // stray hairs
      const p = L[i], q = L[(i + 1) % n], u = R(), x = p[0] + (q[0] - p[0]) * u, y = -(p[1] + (q[1] - p[1]) * u) * stretch, a = R() * TAU, len = r * (1.2 + R() * 1.1), z = r * (0.7 + R() * 1.1), w = 0.0035, c = cos(a), s = sin(a), up = [c * 0.5, s * 0.5, 0.7];
      const A = [x + c * r * 0.6, y + s * r * 0.6, z], B = [x + c * len + s * 0.02, y + s * len - c * 0.02, z + (R() - 0.35) * 0.05]; for (let e = 0; e < 3; e++) m.along.push(0, 0, when(i));
      m.idx.push(m.point([A[0] - s * w, A[1] + c * w, A[2]], up, [1, 1, 1, 0], [0.9, 0, 1, 0.5]), m.point([A[0] + s * w, A[1] - c * w, A[2]], up, [1, 1, 1, 0], [0.9, 0, 1, 0.5]), m.point(B, up, [1, 1, 1, 0], [0.9, 0, 1, 0.5]));
    }
  });
  const M = m.done(); M.along = new Float32Array(m.along); return M;
}
