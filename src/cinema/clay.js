import { random } from '../render3d/scenery.js';
const { sin, cos, max, min, abs, hypot, PI, exp, floor } = Math, unit = a => { const l = hypot(...a) || 1; return a.map(v => v / l); };
// ------------------------------------------------------------------ the battlefield: a slab of modelling clay, thumbed into craters
export const HALF = [15.5, 8.4], TOP = 1.05;
const Rn = random(77), big = [[-3.6, 1.6, 1.55, 0.42], [0.9, -1.6, 1.35, 0.46], [3.9, 2.0, 1.8, 0.5], [-1.0, 4.6, 1.4, 0.38], [6.2, -2.9, 1.5, 0.44], [-4.4, -3.6, 1.25, 0.36], [2.3, -5.2, 1.3, 0.36], [8.2, 3.9, 1.3, 0.36], [-2.0, -6.6, 1.0, 0.3], [6.6, 6.2, 1.2, 0.3], [-5.2, 5.9, 1.1, 0.3]];
const thumbs = []; for (let i = 0; i < 230; i++) { const x = (Rn() * 2 - 1) * 14.6, y = (Rn() * 2 - 1) * 7.6; thumbs.push([x, y, 0.26 + Rn() * 0.12, Rn() * 6.28, 0.05 + Rn() * 0.075]); }
thumbs.push([0.98, -0.86, 0.36, 0.5, 0.09]);
const near = (() => { const g = new Map(), key = (i, j) => i * 1000 + j; for (const t of thumbs) for (let i = floor(t[0] - 1); i <= floor(t[0] + 1); i++) for (let j = floor(t[1] - 1); j <= floor(t[1] + 1); j++) { const k = key(i, j); if (!g.has(k)) g.set(k, []); g.get(k).push(t); } return (x, y) => g.get(key(floor(x), floor(y))) || []; })();
const st = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const grid = Float32Array.from({ length: 4096 }, random(5)), noise = (x, y) => { const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p, r) => grid[(r & 63) * 64 + (p & 63)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
export const trenchAt = y => -9.1 + 0.45 * sin(y * 0.55) + 0.2 * sin(y * 1.3 + 1);
const foeAt = y => 11.4 + 0.4 * sin(y * 0.5 + 2);
export function lay(x, y) {   // height, how wet, phase of the finger ridges, how hard it was pressed, how near the edge
  const out = max(0, (abs(x) / HALF[0]) ** 4 + (abs(y) / HALF[1]) ** 4), e = out ** 0.25 + (noise(x * 0.7 + 9, y * 0.7) - 0.5) * 0.05; let h = TOP + (noise(x * 0.35, y * 0.35) - 0.5) * 0.34 + (noise(x * 1.1 + 4, y * 1.1) - 0.5) * 0.16 + (noise(x * 2.7, y * 2.7 + 7) - 0.5) * 0.06, wet = 0, ph = 0, pr = 0;
  for (const [a, b, r, d] of big) { const q = hypot(x - a, (y - b) * 1.05) / r * (1 + (noise(x * 1.4, y * 1.4 + a) - 0.5) * 0.35); if (q < 1.7) h += q < 1 ? -d * (1 - q * q) ** 0.8 + 0.13 * q * q * q : 0.13 * (1 - st(1, 1.7, q)); }
  const T = x - trenchAt(y), F2 = x - foeAt(y); for (const [t, deep] of [[T, 0.86], [F2, 0.7]]) { h += 0.30 * exp(-(((t - Math.sign(deep === 0.86 ? 1 : -1) * 1.55) / 0.55) ** 2)) + 0.12 * exp(-(((t + Math.sign(deep === 0.86 ? 1 : -1) * 1.6) / 0.6) ** 2)); const w = st(1.05, 0.72, abs(t) + (noise(y * 1.6, 3) - 0.5) * 0.12); h = h * (1 - w) + (TOP - deep + (noise(x * 3, y * 3) - 0.5) * 0.05) * w; }
  for (const [a, b, r, rot, d] of near(x, y)) { const u = (x - a) * cos(rot) + (y - b) * sin(rot), v = -(x - a) * sin(rot) + (y - b) * cos(rot), q = hypot(u / r, v / (r * 1.32)); if (q < 1.45) { h += q < 1 ? -d * (1 - q * q) : d * 0.35 * (1 - st(1, 1.45, q)) * st(0.95, 1.1, q); if (q < 1) { const k = 1 - st(0.72, 1, q); if (k > pr) { pr = k; ph = hypot(u, (v + r * 0.35) * 0.78) * 6.2832 / 0.030 + (noise(u * 9, v * 9) - 0.5) * 5; } } } }
  const lvl = TOP - 0.29; if (h < lvl && abs(T) > 1.2 && abs(F2) > 1.2 && e < 0.9) { wet = st(0, 0.05, lvl - h) * 0.6 + 0.4; h = lvl - 0.004; pr = 0; }
  h *= 1 - st(0.955, 1.0, e) ** 1.5; return [h, wet, ph, pr, e];
}
export const height = (x, y) => lay(x, y)[0];
export function clay(step = 0.05) {
  const nx = Math.ceil(HALF[0] * 2.04 / step), ny = Math.ceil(HALF[1] * 2.04 / step), x0 = -nx * step / 2, y0 = -ny * step / 2, W = nx + 1, Hh = new Float32Array(W * (ny + 1)), mud = new Float32Array(W * (ny + 1) * 4), pos = new Float32Array(W * (ny + 1) * 3), nor = new Float32Array(W * (ny + 1) * 3), idx = [], gone = new Uint8Array(W * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const k = j * W + i, x = x0 + i * step, y = y0 + j * step, [h, wet, ph, pr, e] = lay(x, y); Hh[k] = h; gone[k] = e > 1.0 ? 1 : 0; pos.set([x, y, h], k * 3); mud.set([1, wet, ph, step > 0.06 ? 0 : pr], k * 4); }   // a coarse slab has no room for finger ridges
  const at = (i, j) => Hh[max(0, min(ny, j)) * W + max(0, min(nx, i))];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const k = j * W + i, n = unit([at(i - 1, j) - at(i + 1, j), at(i, j - 1) - at(i, j + 1), step * 2]); nor.set(n, k * 3); let hid = 0; for (const [r, w] of [[3, 0.5], [8, 0.5], [18, 0.45]]) for (let a = 0; a < 8; a++) { const c = cos(a * PI / 4), s = sin(a * PI / 4), up = (at(i + Math.round(c * r), j + Math.round(s * r)) - Hh[k]) / (r * step); hid += max(0, min(1, up)) * w / 8 * 1.5; } mud[k * 4] = max(0.12, 1 - hid);
    if (i < nx && j < ny && !(gone[k] && gone[k + 1] && gone[k + W] && gone[k + W + 1])) idx.push(k, k + 1, k + W + 1, k, k + W + 1, k + W); }
  return { pos, nor, loc: mud, idx: new Uint32Array(idx), count: idx.length, verts: pos.length / 3 };
}
