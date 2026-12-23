// Small pictures of a map, looking like the board from across the room: a card coast on blue cellophane, felt, clay
// peaks and sponge trees. Used for the cards in New game, lists of custom maps and the small map in the corner.
import { T, NATION_COLORS, MAP_SIZES } from '../config.js';
import { generateMap } from '../sim/mapgen.js';

const FELT = { [T.SAND]: [212, 180, 126], [T.PLAINS]: [138, 158, 88], [T.FOREST]: [88, 112, 58], [T.HILLS]: [190, 166, 98], [T.MOUNTAIN]: [178, 146, 102] };
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const soft = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };

// tiles: the map's grid, w by h. The picture is W by H pixels and shows the whole grid, with sea at the sides if it is wider.
export function paintMap(tiles, w, h, W, H, { props = true } = {}) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), out = g.createImageData(W, H), d = out.data;
  const k = Math.min(W / w, H / h), ox = (W - w * k) / 2, oy = (H - h * k) / 2, tile = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : tiles[y * w + x], F = new Float32Array(W * H), C = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {   // how much land there is round each pixel, and the felt's colour
    const u = (x + 0.5 - ox) / k - 0.5, v = (y + 0.5 - oy) / k - 0.5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = y * W + x; let land = 0, r = 0, gg = 0, bb = 0;
    for (const [p, q, s] of [[i, j, (1 - a) * (1 - b)], [i + 1, j, a * (1 - b)], [i, j + 1, (1 - a) * b], [i + 1, j + 1, a * b]]) { const t = tile(p, q); if (t <= T.WATER) continue; const f = FELT[t] || FELT[T.SAND]; land += s; r += f[0] * s; gg += f[1] * s; bb += f[2] * s; }
    F[o] = land; if (land) { C[o * 3] = r / land; C[o * 3 + 1] = gg / land; C[o * 3 + 2] = bb / land; }
  }
  const at = (x, y) => F[Math.max(0, Math.min(H - 1, Math.round(y))) * W + Math.max(0, Math.min(W - 1, Math.round(x)))], px = W / 300, deep = Math.max(1, 2.4 * px);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x, X = x / px, Y = y / px, grain = hash(x, y) - 0.5; let c3;
    if (F[o] >= 0.5) { const m = 0.90 + soft(X * 0.13, Y * 0.13) * 0.16 + grain * 0.10 + (at(x - 1.5 * px, y - 1.5 * px) < 0.5 ? 0.22 : 0); c3 = [C[o * 3] * m, C[o * 3 + 1] * m, C[o * 3 + 2] * m]; }
    else if (at(x, y - deep) >= 0.5) { const m = 0.55 + (y % 2) * 0.10 + grain * 0.12; c3 = [214 * m, 164 * m, 106 * m]; }   // the card's cut edge
    else { const near = Math.max(at(x + 5 * px, y), at(x - 5 * px, y), at(x, y - 6 * px), at(x, y + 5 * px)), n = soft(X * 0.05 + 7, Y * 0.09), fold = Math.pow(1 - Math.abs(Math.sin((X * 0.055 + Y * 0.12 + n * 5))), 14) * (0.3 + 0.7 * soft(X * 0.03, Y * 0.03 + 3)), dark = at(x - 2.4 * px, y - 4.6 * px) >= 0.5 ? 0.62 : 1, l = near * 0.5; c3 = [(34 + l * 40 + fold * 62) * dark, (98 + l * 66 + fold * 66) * dark, (140 + l * 48 + fold * 58) * dark]; }
    d[o * 4] = c3[0]; d[o * 4 + 1] = c3[1]; d[o * 4 + 2] = c3[2]; d[o * 4 + 3] = 255;
  }
  g.putImageData(out, 0, 0); if (!props) return c;
  const every = (kind, gap, draw) => { for (let y = 0; y * gap < h * k; y++) for (let x = 0; x * gap < w * k; x++) { const r = hash(x + 91, y + 17), q = hash(x + 5, y + 57), a = (x + 0.5 + (y % 2 ? 0.5 : 0) + (r - 0.5) * 0.5) * gap, b = (y + 0.5 + (q - 0.5) * 0.5) * gap; if (tile(Math.floor(a / k), Math.floor(b / k)) === kind) draw(a + ox, b + oy, r, q); } };
  const blob = (x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); };
  every(T.HILLS, 13 * px, (x, y, r, q) => { if (r > 0.6) return; for (let i = 0; i < 2; i++) { const s = (5.4 - i * 2.1) * px, z = y - i * 1.1 * px; g.fillStyle = 'rgba(60,38,14,.45)'; g.beginPath(); g.ellipse(x + 0.7 * px, z + 1.1 * px, s, s * 0.52, q, 0, 6.3); g.fill(); g.fillStyle = '#c9ab69'; g.beginPath(); g.ellipse(x, z, s, s * 0.52, q, 0, 6.3); g.fill(); } });
  every(T.MOUNTAIN, 8.6 * px, (x, y, r, q) => { const s = (4.6 + r * 2.6) * px, t = s * (1.5 + q * 0.7); g.fillStyle = 'rgba(40,24,8,.36)'; g.beginPath(); g.moveTo(x - s * 0.5, y); g.lineTo(x + s * 1.7, y + s * 0.62); g.lineTo(x + s * 0.8, y - s * 0.2); g.fill(); g.fillStyle = '#c79d6a'; g.beginPath(); g.moveTo(x - s, y); g.quadraticCurveTo(x - s * 0.3, y - t * 0.4, x, y - t); g.lineTo(x + s * 0.1, y + s * 0.26); g.quadraticCurveTo(x - s * 0.6, y + s * 0.28, x - s, y); g.fill(); g.fillStyle = '#7d5a37'; g.beginPath(); g.moveTo(x, y - t); g.quadraticCurveTo(x + s * 0.4, y - t * 0.4, x + s, y); g.quadraticCurveTo(x + s * 0.6, y + s * 0.28, x + s * 0.1, y + s * 0.26); g.fill(); });
  every(T.FOREST, 5.4 * px, (x, y, r, q) => { const s = (2.3 + r * 1.0) * px; blob(x + s * 0.5, y + s * 0.6, s, 'rgba(18,24,8,.42)'); blob(x, y, s, q < 0.5 ? '#3f6130' : '#4b6b34'); blob(x - s * 0.28, y - s * 0.32, s * 0.55, q < 0.5 ? '#658a48' : '#75954e'); });
  return c;
}

const seen = new Map();
export function mapThumb(m, code) {
  let url = seen.get(code); if (url) return url;
  const { w, h } = MAP_SIZES[m.size], k = 300 / w, c = paintMap(m.tiles, w, h, 300, Math.round(h * k)), g = c.getContext('2d');
  for (const t of [...m.towns].sort((a, b) => a.cap - b.cap)) {
    const x = (t.i % w + 0.5) * k, y = (Math.floor(t.i / w) + 0.5) * k, r = t.cap ? 6.5 : 2.6, hex = t.cap ? NATION_COLORS[m.nations[t.cap - 1].color].base : t.camp ? '#5b5148' : '#f3ead6';
    g.fillStyle = 'rgba(24,14,4,.5)'; g.beginPath(); g.arc(x + r * 0.35, y + r * 0.5, r, 0, 6.283); g.fill();   // a round-headed pin for each town, large ones for capitals
    const q = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r); q.addColorStop(0, '#fff'); q.addColorStop(0.35, hex); q.addColorStop(1, hex); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(30,16,4,.45)'; g.lineWidth = 0.8; g.stroke();
  }
  url = c.toDataURL('image/png'); if (seen.size > 60) seen.clear(); seen.set(code, url);
  return url;
}

// A sample of each kind of map the game makes, and of the empty boards the map maker starts from.
const samples = new Map();
export function mapSample(type) {
  let url = samples.get(type); if (url) return url;
  const { w, h } = MAP_SIZES.small, tiles = type === 'sea' ? new Uint8Array(w * h) : type === 'land' ? Uint8Array.from({ length: w * h }, (_, i) => { const x = i % w, y = Math.floor(i / w), e = Math.min(x, w - 1 - x, y, h - 1 - y) + soft(x * 0.25, y * 0.25) * 2 - 1; return e < 3 ? T.WATER : e < 4 ? T.SAND : T.PLAINS; }) : generateMap({ seed: 'cover', size: 'small', type, players: 4 }).tiles;
  url = paintMap(tiles, w, h, 300, 170).toDataURL('image/png'); samples.set(type, url); return url;
}
