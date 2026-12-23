// The board as geometry: the land cut out of card along a smooth coast, its edge, and a picture of where each kind of
// ground lies. Works from any map's tiles.
import { T } from '../config.js';

export const DROP = 0.34;      // the sea lies this far below the land (tiles)
const R = 8, PAD = 3;          // field pixels per tile, and tiles of room round the map

export function buildGround(map) {
  const { w, h, tiles } = map, W = (w + 2 * PAD) * R, H = (h + 2 * PAD) * R;
  const kind = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? T.DEEP : tiles[y * w + x]);
  const is = [t => t >= T.SAND, t => t >= T.PLAINS, t => t === T.FOREST, t => t >= T.HILLS].map(f => {
    let a = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) a[y * W + x] = f(kind(Math.floor(x / R) - PAD, Math.floor(y / R) - PAD)) ? 1 : 0;
    for (let k = 0; k < 3; k++) a = soften(a, W, H, 2);
    return a;
  });
  const field = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) for (let c = 0; c < 4; c++) field[i * 4 + c] = Math.round(is[c][i] * 255);

  // the land's top and its cut edge, from squares between field pixels
  const L = is[0], top = { pos: [], nor: [], idx: [] }, wall = { pos: [], nor: [], idx: [] };
  const px = x => (x + 0.5) / R - PAD, at = (x, y) => L[y * W + x];
  const poly = pts => { const b = top.pos.length / 3; for (const [x, y] of pts) { top.pos.push(x, y, 0); top.nor.push(0, 0, 1); } for (let k = 2; k < pts.length; k++) top.idx.push(b, b + k, b + k - 1); };
  const slope = (x, y) => { const i = Math.min(W - 2, Math.max(1, Math.round((x + PAD) * R - 0.5))), j = Math.min(H - 2, Math.max(1, Math.round((y + PAD) * R - 0.5))); const gx = at(i - 1, j) - at(i + 1, j), gy = at(i, j + 1) - at(i, j - 1), l = Math.hypot(gx, gy) || 1; return [gx / l, gy / l, 0]; };
  for (let y = 0; y < H - 1; y++) {
    let run = -1;
    const flush = x => { if (run >= 0) poly([[px(run), px(y)], [px(x), px(y)], [px(x), px(y + 1)], [px(run), px(y + 1)]]); run = -1; };
    for (let x = 0; x < W - 1; x++) {
      const v = [at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)], n = v.filter(a => a >= 0.5).length;
      if (n === 4) { if (run < 0) run = x; continue; }
      flush(x); if (!n) continue;
      const P = [[px(x), px(y)], [px(x + 1), px(y)], [px(x + 1), px(y + 1)], [px(x), px(y + 1)]], pts = [], cut = [];
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4; if (v[k] >= 0.5) pts.push(P[k]);
        if (v[k] >= 0.5 !== v[j] >= 0.5) { const t = (0.5 - v[k]) / (v[j] - v[k]), q = [P[k][0] + (P[j][0] - P[k][0]) * t, P[k][1] + (P[j][1] - P[k][1]) * t]; pts.push(q); cut.push(q); }
      }
      poly(pts);
      for (let k = 0; k + 1 < cut.length; k += 2) {
        const b = wall.pos.length / 3, [a, c] = [cut[k], cut[k + 1]];
        for (const [q, z] of [[a, 0], [c, 0], [c, -DROP - 0.05], [a, -DROP - 0.05]]) { wall.pos.push(q[0], q[1], z); wall.nor.push(...slope(q[0], q[1])); }
        wall.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
    }
    flush(W - 1);
  }
  const pack = m => ({ pos: new Float32Array(m.pos), nor: new Float32Array(m.nor), idx: new Uint32Array(m.idx) });
  const plate = (x0, y0, x1, y1, z) => ({ pos: new Float32Array([x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z]), nor: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), idx: new Uint32Array([0, 2, 1, 0, 3, 2]) });
  const E = PAD - 0.4;
  return { top: pack(top), wall: pack(wall), sea: plate(-E, -E, w + E, h + E, -DROP), table: plate(-60, -60, w + 60, h + 60, -DROP - 0.03), field, W, H, box: [PAD, PAD, 1 / (w + 2 * PAD), 1 / (h + 2 * PAD)] };
}

function soften(a, W, H, r) {   // box blur, both ways
  const b = new Float32Array(W * H), c = new Float32Array(W * H), n = 2 * r + 1, cl = (v, m) => Math.max(0, Math.min(m, v));
  for (let y = 0; y < H; y++) { let s = 0; for (let k = -r; k <= r; k++) s += a[y * W + cl(k, W - 1)]; for (let x = 0; x < W; x++) { b[y * W + x] = s / n; s += a[y * W + cl(x + r + 1, W - 1)] - a[y * W + cl(x - r, W - 1)]; } }
  for (let x = 0; x < W; x++) { let s = 0; for (let k = -r; k <= r; k++) s += b[cl(k, H - 1) * W + x]; for (let y = 0; y < H; y++) { c[y * W + x] = s / n; s += b[cl(y + r + 1, H - 1) * W + x] - b[cl(y - r, H - 1) * W + x]; } }
  return c;
}
