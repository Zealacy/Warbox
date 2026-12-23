// The WARBOX logo: a row of wooden alphabet blocks, each letter raised and painted in a nation's colour inside a raised
// frame, set down a little crooked, the way a child lines blocks up. Each one is worked out pixel by pixel, with the
// same warm window light as the board: grain, brush marks, gloss, and paint rubbed off along the edges.
import { NATION_COLORS } from '../config.js';
import { chance } from './chance.js';

const TILT = [-5, 3, -2, 4, -3, 6], LIFT = [3, -3, 1, -1, 4, -2], ORDER = [1, 2, 4, 3, 5, 7];   // the nations' colours, in a cheerful order
const UNIT = 118, FACE = 90, DEEP = 17, L = [-0.50, -0.56, 0.66];   // light: from the upper left, in front
const rgb = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// smooth noise on a wrapped grid
function noise(R) { const N = 64, g = Float32Array.from({ length: N * N }, R); return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p, r) => g[((r % N + N) % N) * N + (p % N + N) % N]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; }

function carve(ch, colour, S, seed) {
  const n = Math.round(FACE * S), c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }), get = () => { const d = g.getImageData(0, 0, n, n).data, f = new Float32Array(n * n); for (let i = 0; i < f.length; i++) f[i] = d[i * 4 + 3] / 255; return f; };
  const soft = (f, r) => { const o = new Float32Array(f.length), t = new Float32Array(f.length); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let k = -r; k <= r; k++) s += f[y * n + clamp(x + k, 0, n - 1)]; t[y * n + x] = s / (2 * r + 1); } for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let k = -r; k <= r; k++) s += t[clamp(y + k, 0, n - 1) * n + x]; o[y * n + x] = s / (2 * r + 1); } return o; };
  g.scale(S, S); g.lineWidth = 6; g.beginPath(); g.roundRect(9, 9, FACE - 18, FACE - 18, 6); g.stroke(); const frame = get(); g.clearRect(0, 0, FACE, FACE);
  g.font = '66px "Alfa Slab One", "Rockwell Extra Bold", Rockwell, serif'; g.textAlign = 'center'; const m = g.measureText(ch); g.fillText(ch, FACE / 2, FACE / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); const letter = get();
  const mask = frame.map((v, i) => Math.max(v, letter[i])), r = Math.max(1, Math.round(S * 0.9)), high = soft(mask, r), shade = soft(soft(mask, Math.round(S * 2.4)), Math.round(S * 2.4)); return { n, mask, high, shade, paint: rgb(colour), R: chance(seed) };
}
export function block(ch, colour, S, seed) {
  const f = carve(ch, colour, S, seed), W = Math.round(UNIT * S), c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d'), out = g.createImageData(W, W), d = out.data, N = noise(f.R), wood = rgb('#dcb07a'), dark = rgb('#a8733f'), X = 5, Y = 5 + DEEP;
  const grain = (u, v, o) => { const bend = N(u * 0.03 + o, v * 0.05) * 5, ring = 0.5 + 0.5 * Math.sin((v * 0.34 + bend) * 2.1 + N(u * 0.08, v * 0.9 + o) * 1.6), fibre = N(u * 0.16 + o, v * 2.3); return clamp(ring * 0.5 + fibre * 0.5); };
  const spot = (x, y) => {   // colour of one point of the picture, or null outside the block
    let u, v, face; if (x >= X && x < X + FACE && y >= Y && y < Y + FACE) { u = x - X; v = y - Y; face = 0; } else if (y < Y && y >= Y - DEEP && x - X - (Y - y) >= 0 && x - X - (Y - y) < FACE) { u = x - X - (Y - y); v = (Y - y) / DEEP * 24; face = 1; } else if (x >= X + FACE && x < X + FACE + DEEP && y + (x - X - FACE) >= Y && y + (x - X - FACE) < Y + FACE) { u = (x - X - FACE) / DEEP * 24; v = y + (x - X - FACE) - Y; face = 2; } else return null;
    const edge = face === 0 ? Math.min(u, v, FACE - u, FACE - v) : face === 1 ? Math.min(u, FACE - u, v, 24 - v) : Math.min(v, FACE - v, u, 24 - u), w = N(u * 0.11 + seed * 7, v * 0.11 + face * 9), w2 = N(u * 0.42 + 3, v * 0.42 + seed), q = face === 2 ? grain(v, u, seed + 5) : grain(u, v, seed + face * 3);
    let base = wood.map((a, i) => a + (dark[i] - a) * q * 0.62), nx = 0, ny = 0, light = face === 0 ? 0.86 : face === 1 ? 1.16 : 0.42, gloss = 0.05, shadow = 1;
    if (face === 0) {
      const i = Math.min(f.n - 1, Math.floor(u * S)), j = Math.min(f.n - 1, Math.floor(v * S)), k = j * f.n + i, a = Math.max(0, i - 1), b = Math.min(f.n - 1, i + 1), e = Math.max(0, j - 1), h = Math.min(f.n - 1, j + 1), lift = 2.5 * S; nx = (f.high[j * f.n + a] - f.high[j * f.n + b]) * lift; ny = (f.high[e * f.n + i] - f.high[h * f.n + i]) * lift;
      const chip = step(0.76, 0.84, Math.min(1, Math.hypot(nx, ny) * 0.34) + w * 0.42 + w2 * 0.34), on = f.mask[k] * (1 - chip); base = base.map((a, t) => a + (f.paint[t] * (0.88 + w2 * 0.24) - a) * on); gloss += on * 0.30;
      const si = clamp(i - Math.round(2.2 * S), 0, f.n - 1), sj = clamp(j - Math.round(2.6 * S), 0, f.n - 1); shadow = 1 - 0.55 * clamp(f.shade[sj * f.n + si] * 1.5 - 0.1) * (1 - f.mask[k]);
    } else { const band = face === 1 ? step(3, 3.8, edge) * (1 - step(5.6, 6.4, edge)) : step(3, 3.8, edge) * (1 - step(5.6, 6.4, edge)); base = base.map((a, t) => a + (f.paint[t] * 0.92 - a) * band * (w > 0.68 ? 0.25 : 0.92)); }
    const worn = 1 - step(0.4, 2.6, edge); base = base.map(a => a + (0.62 - a) * worn * 0.30); if (face === 0 && edge < 1.5) { if (u < v && u < FACE - v) nx -= 0.7; if (v < u && v < FACE - u) ny -= 0.7; if (FACE - u < 1.5) nx += 0.5; if (FACE - v < 1.5) ny += 0.6; }
    const l = Math.hypot(nx, ny, 1), lam = Math.max(0, (nx * L[0] + ny * L[1] + L[2]) / l), half = Math.max(0, (nx * L[0] * 0.55 + ny * L[1] * 0.55 + 0.91) / l), key = face === 0 ? lam / 0.66 : 1; light *= 0.30 + 0.82 * key; const spec = Math.pow(half, 46) * gloss * (0.6 + w * 0.6), dust = face === 1 ? w * 0.05 : 0;
    return base.map((a, t) => (a * light * shadow * [1.06, 1, 0.91][t] + spec * [1, 0.95, 0.85][t] + dust));
  };
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { let r = 0, gg = 0, b = 0, k = 0; for (const [a, e] of [[0.25, 0.25], [0.75, 0.75]]) { const p = spot((x + a) / S, (y + e) / S); if (p) { r += p[0]; gg += p[1]; b += p[2]; k++; } } if (k) { const o = (y * W + x) * 4; d[o] = clamp(r / k) ** 0.4545 * 255; d[o + 1] = clamp(gg / k) ** 0.4545 * 255; d[o + 2] = clamp(b / k) ** 0.4545 * 255; d[o + 3] = k * 127.5; } }
  g.putImageData(out, 0, 0); return c;
}

const made = new Map();
export function blockLogo(word = 'WARBOX') { return [...word].map((ch, i) => `<span class="blk" data-ch="${ch}" data-i="${i}" style="--tilt:${TILT[i % 6]}deg;--lift:${LIFT[i % 6]}px"></span>`).join(''); }
// Puts the carved blocks into the logo. They are carved once, after the lettering has loaded.
export async function carveLogo(root) {
  if (document.fonts && document.fonts.load) await Promise.race([document.fonts.load('66px "Alfa Slab One"', 'WARBOX').catch(() => 0), new Promise(r => setTimeout(r, 1500))]);
  const S = Math.min(2.4, (window.devicePixelRatio || 1) * 0.8); for (const el of root.querySelectorAll('.blk')) { const i = +el.dataset.i, k = el.dataset.ch + i; if (!made.has(k)) { made.set(k, block(el.dataset.ch, NATION_COLORS[ORDER[i % ORDER.length]].base, S, i + 1)); await new Promise(r => setTimeout(r, 0)); } el.replaceChildren(made.get(k)); }
}
