// The board: a wooden box holding a raised land plate with rounded coasts and surf, smooth shading on water and
// grass, and toy trees, hills and mountains lit from the upper left like the buildings. Food regions have crop
// fields, wood regions log piles and gold regions ore. Everything is painted by one function for any window of
// the board at any scale: once into a plate for far views, and again into sharp chunks when zoomed in.
// The territory layer (coloured fills and borders) is painted the same way.
import { T, NATION_COLORS } from '../config.js';
import { INK, LAND, WATER, TREE, RUG, CHEST, rgba, shade } from './palette.js';
import { lattice } from '../core/rng.js';

export const TILE = 28;     // plate pixels per tile
export const MARGIN = 3;    // tiles of wooden frame around the map

const isLand = t => t >= T.SAND;
const RAD = 0.3 * TILE;     // rounding of convex coast corners
const FACE = 9;             // height of the cliff under south-facing coasts
const X = x => (x + MARGIN) * TILE, Y = y => (y + MARGIN) * TILE;
const TAU = Math.PI * 2;

const WATER_RAMP = ['#7fd0f2', '#6cc4ee', '#5db8ea', '#51ade6', '#47a2e0', '#3f98da', '#3a8fd4', '#3687cd', '#3380c6', '#317abf', '#2f75b9', '#2e71b4'];
const GROUND = {
  [T.SAND]: '#f0d58f', [T.PLAINS]: '#8fd067', [T.FOREST]: '#62ad4e', [T.HILLS]: '#b7c66a', [T.MOUNTAIN]: '#a7ae8a',
};
const CANOPY = ['#46a34a', '#3d9644', '#53ae4c', '#5db64d', '#3f9b52'];
const CROPS = [['#efcc5c', '#d9b043'], ['#a6d35e', '#86b94a'], ['#c49563', '#a97b4d'], ['#e4d77a', '#c8bb5c']];
const SNOW_SHADE = '#d2ddef';

// ------------------------------------------------------------------ preparation, once per map
// `old` is the preparation of an earlier version of the same map, from the map maker. Its pictures of the water and the
// ground are changed in place, only where the two versions differ, and belong to the new version from then on.
const prepared = new WeakMap();
export function prepare(map, old = null) {
  let P = prepared.get(map); if (P) return P;
  const { w, h, tiles } = map, seed = (map.seed.length * 7919 + w * 31 + h) >>> 0;
  const rnd = (x, y, k = 0) => lattice(seed + k * 101, x, y);
  const land = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) land[i] = isLand(tiles[i]) ? 1 : 0;
  const L = (x, y) => x >= 0 && y >= 0 && x < w && y < h && land[y * w + x] === 1;

  // water depth: steps from the nearest land
  const dist = new Uint8Array(w * h).fill(9), q = [];
  for (let i = 0; i < w * h; i++) if (land[i]) { dist[i] = 0; q.push(i); }
  for (let qi = 0; qi < q.length; qi++) {
    const i = q[qi], x = i % w, y = (i / w) | 0; if (dist[i] >= 6) continue;
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx; if (dist[j] > dist[i] + 1) { dist[j] = dist[i] + 1; q.push(j); }
    }
  }
  // one pixel per tile, scaled up smoothly: the water shades gently from shallows to deep sea, on out past the
  // edge of the map into the margin (depth counted on a grid padded by the margin)
  const pw = w + 2 * MARGIN, ph = h + 2 * MARGIN, pd = new Uint8Array(pw * ph).fill(12), pq = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (land[y * w + x]) { const j = (y + MARGIN) * pw + x + MARGIN; pd[j] = 0; pq.push(j); }
  for (let qi = 0; qi < pq.length; qi++) {
    const i = pq[qi], x = i % pw, y = (i / pw) | 0; if (pd[i] >= 10) continue;
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      if (nx < 0 || ny < 0 || nx >= pw || ny >= ph) continue;
      const j = ny * pw + nx; if (pd[j] > pd[i] + 1) { pd[j] = pd[i] + 1; pq.push(j); }
    }
  }
  const deeper = old ? patches(pw, ph, (i, mark) => { if (pd[i] !== old.pd[i]) mark(3, 3, 3, 3); }) : null;
  const tiny = document.createElement('canvas'); tiny.width = pw; tiny.height = ph;
  { const g = tiny.getContext('2d'), img = g.createImageData(pw, ph), last = WATER_RAMP.length - 1;
    for (let i = 0; i < pw * ph; i++) { const c = hex(WATER_RAMP[Math.min(last, Math.max(0, pd[i] - 1))]); img.data.set([c[0], c[1], c[2], 255], i * 4); }
    g.putImageData(img, 0, 0); }
  // scaled up once to eight pixels a tile and softened, so the depths blend without the streaks of a stretched grid
  const water = old ? old.water : document.createElement('canvas'); if (!old) { water.width = pw * 8; water.height = ph * 8; }
  for (const [x0, y0, x1, y1] of deeper || [[0, 0, pw - 1, ph - 1]]) {
    const g = water.getContext('2d'); g.save(); g.beginPath(); g.rect(x0 * 8, y0 * 8, (x1 - x0 + 1) * 8, (y1 - y0 + 1) * 8); g.clip();
    g.fillStyle = RUG.color; g.fillRect(0, 0, water.width, water.height);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.filter = 'blur(5px)';
    g.drawImage(tiny, -1, -1, water.width + 2, water.height + 2); g.restore();
  }
  // four pixels per tile of mottled ground colour, also scaled up smoothly so terrain types blend at their edges
  const S = 4, ground = old ? old.ground : document.createElement('canvas'); if (!old) { ground.width = w * S; ground.height = h * S; }
  const colour = Array.from({ length: 7 }, (_, t) => hex(isLand(t) ? GROUND[t] : GROUND[T.SAND]));
  for (const [x0, y0, x1, y1] of old ? patches(w, h, (i, mark) => { if (tiles[i] !== old.tiles[i]) mark(0, 0, 0, 0); }) : [[0, 0, w - 1, h - 1]]) {
    const g = ground.getContext('2d'), iw = (x1 - x0 + 1) * S, img = g.createImageData(iw, (y1 - y0 + 1) * S);
    for (let py = y0 * S; py < (y1 + 1) * S; py++) for (let px = x0 * S; px < (x1 + 1) * S; px++) {
      const x = (px / S) | 0, y = (py / S) | 0, c = colour[tiles[y * w + x]];
      const n = (rnd(px, py, 3) - 0.5) * 0.05 + (rnd(x >> 1, y >> 1, 4) - 0.5) * 0.07;
      const k = ((py - y0 * S) * iw + px - x0 * S) * 4;
      img.data[k] = clamp(c[0] * (1 + n)); img.data[k + 1] = clamp(c[1] * (1 + n)); img.data[k + 2] = clamp(c[2] * (1 + n)); img.data[k + 3] = 255;
    }
    g.putImageData(img, x0 * S, y0 * S);
  }

  // towns keep their yards clear of trees (looked up by squares of 4 tiles, wider than any yard)
  const yards = new Map(), yard = (x, y) => (y + 9) * 1000 + x + 9;
  for (const R of map.regions) { const k = yard(R.cx >> 2, R.cy >> 2); if (yards.has(k)) yards.get(k).push(R); else yards.set(k, [R]); }
  const nearTown = (x, y, ax = 2.3, ay = 1.6) => {
    const bx = Math.floor(x / 4), by = Math.floor(y / 4);
    for (let j = by - 1; j <= by + 1; j++) for (let i = bx - 1; i <= bx + 1; i++) for (const R of yards.get(yard(i, j)) || []) { const dx = (x - R.cx) / ax, dy = (y - R.cy) / ay; if (dx * dx + dy * dy < 1) return true; }
    return false;
  };

  // decorations, each with an anchor on the ground (plate pixels), sorted back to front
  const items = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = tiles[y * w + x], px = X(x), py = Y(y);
    if (t === T.FOREST) {
      const near = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].some(([a, b]) => a >= 0 && b >= 0 && a < w && b < h && tiles[b * w + a] >= T.HILLS);
      const k = 2 + (rnd(x, y, 9) < 0.5 ? 1 : 0);
      for (let j = 0; j < k; j++) {
        const ax = px + 4 + rnd(x, y, 10 + j) * (TILE - 8), ay = py + 7 + rnd(x, y, 20 + j) * (TILE - 9);
        if (nearTown(ax / TILE - MARGIN, ay / TILE - MARGIN, 2.2, 1.7)) continue;
        const pine = near ? rnd(x, y, 40 + j) < 0.7 : rnd(x, y, 40 + j) < 0.16;
        items.push({ k: pine ? 'pine' : 'tree', x: ax, y: ay, s: 0.85 + rnd(x, y, 30 + j) * 0.35, v: (rnd(x, y, 50 + j) * CANOPY.length) | 0 });
      }
    } else if (t === T.HILLS) {
      if (rnd(x, y, 13) < 0.36) items.push({ k: 'hill', x: px + TILE * (0.3 + rnd(x, y, 8) * 0.4), y: py + TILE * (0.62 + rnd(x, y, 7) * 0.3), s: 0.8 + rnd(x, y, 14) * 0.55, v: rnd(x, y, 15) });
      else if (rnd(x, y, 16) < 0.35 && !nearTown(x + 0.5, y + 0.5)) items.push({ k: 'pine', x: px + 6 + rnd(x, y, 17) * 16, y: py + 10 + rnd(x, y, 18) * 14, s: 0.75 + rnd(x, y, 19) * 0.25, v: 0 });
    } else if (t === T.MOUNTAIN) {
      const around = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < w && b < h && tiles[b * w + a] === T.MOUNTAIN).length;
      const r = rnd(x, y, 15), v = rnd(x, y, 11), u = rnd(x, y, 12);
      if (around >= 3 && r < 0.45) items.push({ k: 'peak', x: px + TILE / 2 + (v - 0.5) * 6, y: py + TILE + 2, s: 1.3 + r * 0.9, v, u });
      else if (r < 0.75) items.push({ k: 'peak', x: px + TILE / 2 + (v - 0.5) * 6, y: py + TILE + 2, s: 0.72 + rnd(x, y, 16) * 0.35, v, u });
      else items.push({ k: 'rocks', x: px + TILE / 2, y: py + TILE * 0.7, s: 1, v: rnd(x, y, 17) });
    } else if (t === T.PLAINS && rnd(x, y, 21) < 0.045 && !nearTown(x + 0.5, y + 0.5, 3, 2.2)) {
      items.push({ k: 'bush', x: px + 6 + rnd(x, y, 22) * 16, y: py + 10 + rnd(x, y, 23) * 14, s: 0.8 + rnd(x, y, 24) * 0.4, v: (rnd(x, y, 25) * CANOPY.length) | 0 });
    } else if (t === T.SAND && rnd(x, y, 26) < 0.05) {
      items.push({ k: 'rocks', x: px + 8 + rnd(x, y, 27) * 12, y: py + 14 + rnd(x, y, 28) * 8, s: 0.55, v: rnd(x, y, 29) });
    }
  }

  // what each region yields shows around its town: crop fields, log piles, ore
  const fields = [];
  map.regions.forEach((R, ri) => {
    const cand = [];
    for (let y = Math.max(0, Math.floor(R.cy - 5)); y < Math.min(h, R.cy + 5); y++) for (let x = Math.max(0, Math.floor(R.cx - 6)); x < Math.min(w, R.cx + 6); x++) {
      const i = y * w + x; if (map.region[i] !== ri) continue;
      const dx = x + 0.5 - R.cx, dy = y + 0.5 - R.cy, d = Math.sqrt(dx * dx + dy * dy);
      if (d < 1.9 || d > 4.6 || nearTown(x + 0.5, y + 0.5)) continue;
      cand.push({ x, y, t: tiles[i], d, r: rnd(x, y, 60) });
    }
    cand.sort((a, b) => a.d + a.r - (b.d + b.r));
    if (R.type === 'food') {
      let n = 0;
      for (const c of cand) if (c.t === T.PLAINS && n < 7) { fields.push({ x: c.x, y: c.y, crop: (rnd(c.x, c.y, 61) * CROPS.length) | 0, dir: rnd(c.x, c.y, 62) < 0.5 }); n++; }
    } else if (R.type === 'wood') {
      const c = cand.find(c => c.t === T.PLAINS || c.t === T.FOREST || c.t === T.SAND);
      if (c) items.push({ k: 'logs', x: X(c.x) + 14, y: Y(c.y) + 18, s: 1, v: c.r });
    } else if (R.type === 'gold') {
      let n = 0;
      for (const c of cand) if (n < 2 && c.t >= T.SAND && c.t !== T.FOREST) { items.push({ k: 'ore', x: X(c.x) + 14, y: Y(c.y) + 18, s: 0.9 + c.r * 0.3, v: c.r }); n++; }
    }
  });
  // trees standing on a field make way for it
  const fieldAt = new Set(fields.map(f => f.y * w + f.x));
  const kept = items.filter(it => !((it.k === 'tree' || it.k === 'pine' || it.k === 'bush') && fieldAt.has(Math.floor(it.y / TILE - MARGIN) * w + Math.floor(it.x / TILE - MARGIN))));
  kept.sort((a, b) => a.y - b.y);
  const fieldMap = new Map(fields.map(f => [f.y * w + f.x, f]));

  P = { w, h, tiles, land, L, dist, pd, water, ground, items: kept, ys: Float64Array.from(kept, it => it.y), fields: fieldMap, rnd };
  prepared.set(map, P);
  return P;
}

// ------------------------------------------------------------------ changes (the map maker)
// Rectangles [x0, y0, x1, y1] that together cover every marked tile of a w x h grid. `each(i, mark)` looks at tile i and
// may mark it with some tiles to its left, above, to its right and below.
function patches(w, h, each) {
  const on = new Uint8Array(w * h), B = 8, out = [];
  for (let i = 0; i < w * h; i++) each(i, (l, t, r, b) => {
    const x = i % w, y = (i / w) | 0;
    for (let yy = Math.max(0, y - t); yy <= Math.min(h - 1, y + b); yy++) on.fill(1, yy * w + Math.max(0, x - l), yy * w + Math.min(w - 1, x + r) + 1);
  });
  for (let by = 0; by < h; by += B) {
    let last = null;
    for (let bx = 0; bx < w; bx += B) {
      let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (let y = by; y < Math.min(h, by + B); y++) for (let x = bx; x < Math.min(w, bx + B); x++) if (on[y * w + x]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      if (x1 < 0) { last = null; continue; }
      if (last && last[2] === x0 - 1) { last[1] = Math.min(last[1], y0); last[2] = x1; last[3] = Math.max(last[3], y1); } else out.push(last = [x0, y0, x1, y1]);
    }
  }
  return out;
}

// What stands on each tile and what grows there, as one number to compare.
const KINDS = ['tree', 'pine', 'bush', 'hill', 'peak', 'rocks', 'logs', 'ore'];
function looksOfTiles(P) {
  if (P.looks) return P.looks;
  const { w, h } = P, a = P.looks = Int32Array.from(P.tiles), add = (i, v) => { a[i] = Math.imul(a[i], 31) + v; };
  for (const it of P.items) add((Math.floor((it.y - 3) / TILE) - MARGIN) * w + Math.floor(it.x / TILE) - MARGIN, KINDS.indexOf(it.k) * 9001 + Math.round(it.x * 4) + Math.round(it.y * 4) * 101 + Math.round(it.s * 40));
  for (const [i, f] of P.fields) add(i, 77 + f.crop * 2 + (f.dir ? 1 : 0));
  return a;
}

// The parts of the board to paint again when map `a` becomes map `b` of the same size, in tiles counted from the corner
// of the frame: `board` for the ground and what stands on it, `borders` for the territory layer. `paint(map, region)`
// gives the colour a region is shown in.
export function mapChanges(a, b, paintA, paintB) {
  const A = prepare(a), la = looksOfTiles(A), B = prepare(b, A), lb = looksOfTiles(B);
  const { w, h } = B, pw = w + 2 * MARGIN, ph = h + 2 * MARGIN;
  const inside = f => (i, mark) => { const x = i % pw - MARGIN, y = ((i / pw) | 0) - MARGIN; if (x >= 0 && y >= 0 && x < w && y < h) f(y * w + x, mark); };
  const looks = (i, mark) => { if (la[i] !== lb[i]) mark(2, 3, 2, 2); };
  const who = (m, paint, i) => m.region[i] < 0 ? -1 : m.regions[m.region[i]].town * 16 + paint(m.region[i]);
  return {
    board: patches(pw, ph, (i, mark) => { if (A.pd[i] !== B.pd[i]) mark(2, 2, 2, 2); inside(looks)(i, mark); }),
    borders: patches(pw, ph, inside((i, mark) => { looks(i, mark); if (who(a, paintA, i) !== who(b, paintB, i)) mark(1, 1, 1, 1); })),
  };
}

function hex(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function clamp(v) { return Math.max(0, Math.min(255, Math.round(v))); }

// ------------------------------------------------------------------ painting
export function renderPlate(map) {
  const P = prepare(map), c = document.createElement('canvas');
  c.width = (P.w + 2 * MARGIN) * TILE; c.height = (P.h + 2 * MARGIN) * TILE;
  paintBoard(c.getContext('2d'), map, 0, 0, c.width, c.height);
  return c;
}

// Paint the window [x0, x1) x [y0, y1) of the board, in plate pixels, through the context's current transform.
export function paintBoard(g, map, x0, y0, x1, y1) {
  const P = prepare(map), { w, h, L } = P, W = (w + 2 * MARGIN) * TILE, H = (h + 2 * MARGIN) * TILE;
  g.lineJoin = 'round'; g.lineCap = 'round'; g.imageSmoothingEnabled = true;
  // tile range touched by the window (one more all round for shadows, surf and cliffs)
  const tx0 = Math.max(0, Math.floor(x0 / TILE) - MARGIN - 1), tx1 = Math.min(w - 1, Math.floor(x1 / TILE) - MARGIN + 1);
  const ty0 = Math.max(0, Math.floor(y0 / TILE) - MARGIN - 1), ty1 = Math.min(h - 1, Math.floor(y1 / TILE) - MARGIN + 1);

  g.drawImage(P.water, 0, 0, W, H);
  waves(g, P, tx0, ty0, tx1, ty1);
  frame(g, P, W, H, x0, y0, x1, y1);
  if (tx0 > tx1 || ty0 > ty1) return;

  const { shape, cliff, outline, cliffLine, coast } = landPaths(P, tx0, ty0, tx1, ty1);
  // shadow of the land on the water, then surf along the shore
  g.fillStyle = 'rgba(16,48,120,0.24)'; g.fill(coast);
  g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 14; g.stroke(outline);
  g.strokeStyle = 'rgba(244,252,255,0.75)'; g.lineWidth = 5.5; g.stroke(outline);
  // cliffs: earth with a darker foot
  g.fillStyle = LAND.cliff; g.fill(cliff);
  g.save(); g.clip(cliff); g.strokeStyle = LAND.cliffDark; g.lineWidth = 7; g.stroke(cliffLine);
  g.strokeStyle = rgba('#e0b27c', 0.5); g.lineWidth = 1.4; g.translate(0, -FACE * 0.55); g.stroke(cliffLine); g.restore();
  g.strokeStyle = rgba(INK, 0.82); g.lineWidth = 2.1; g.stroke(cliffLine);
  // the ground, clipped to the land
  g.save(); g.clip(shape);
  g.drawImage(P.ground, X(0), Y(0), w * TILE, h * TILE);
  groundDetail(g, P, tx0, ty0, tx1, ty1);
  g.restore();
  g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke(outline);

  // trees, hills, mountains and the rest, back to front
  const { items, ys } = P, lo = lower(ys, y0 - 0.6 * TILE), hiY = y1 + 2.7 * TILE, ax0 = x0 - 1.9 * TILE, ax1 = x1 + 1.9 * TILE;
  for (let i = lo; i < items.length && ys[i] <= hiY; i++) {
    const it = items[i]; if (it.x < ax0 || it.x > ax1) continue;
    DRAW[it.k](g, it);
  }
}

// The land block's shape over a window of tiles: tiles with rounded outer corners and fillets in the inner corners,
// with (unless `only` the shape is wanted) the coast's shadow, cliffs, outline and cliff line.
function landPaths(P, tx0, ty0, tx1, ty1, only = false) {
  const { L } = P;
  const shape = new Path2D(), cliff = new Path2D(), outline = new Path2D(), cliffLine = new Path2D(), coast = new Path2D();
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
    const px = X(x), py = Y(y);
    if (L(x, y)) {
      const n = !L(x, y - 1), s = !L(x, y + 1), wv = !L(x - 1, y), e = !L(x + 1, y);
      const cr = [n && wv ? RAD : 0, n && e ? RAD : 0, s && e ? RAD : 0, s && wv ? RAD : 0];
      shape.roundRect(px, py, TILE, TILE, cr);
      if (only) continue;
      if (n || s || wv || e) coast.roundRect(px + 5, py + 7, TILE, TILE, cr);
      if (s) cliff.roundRect(px, py + FACE, TILE, TILE, cr);
      edges(outline, cliffLine, L, x, y, px, py, n, s, wv, e);
    } else {
      // inner corners: land on both sides and across the corner
      const f = [[L(x, y - 1) && L(x - 1, y) && L(x - 1, y - 1), px, py, 1, 1], [L(x, y - 1) && L(x + 1, y) && L(x + 1, y - 1), px + TILE, py, -1, 1],
        [L(x, y + 1) && L(x + 1, y) && L(x + 1, y + 1), px + TILE, py + TILE, -1, -1], [L(x, y + 1) && L(x - 1, y) && L(x - 1, y + 1), px, py + TILE, 1, -1]];
      for (const [on, cx, cy, sx, sy] of f) {
        if (!on) continue;
        fillet(shape, cx, cy, sx, sy, 0); if (only) continue; fillet(coast, cx + 5, cy + 7, sx, sy, 0);
        if (sy > 0) { fillet(cliff, cx, cy + FACE, sx, sy, 0); filletArc(cliffLine, cx, cy + FACE, sx, sy); }
        filletArc(outline, cx, cy, sx, sy);
      }
    }
  }
  return { shape, cliff, outline, cliffLine, coast };
}

function lower(a, v) { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < v) lo = m + 1; else hi = m; } return lo; }

// fillet in the corner (cx, cy) of a water tile; (sx, sy) point into the tile
function fillet(p, cx, cy, sx, sy) {
  p.moveTo(cx, cy); p.lineTo(cx + sx * RAD, cy);
  p.quadraticCurveTo(cx, cy, cx, cy + sy * RAD); p.closePath();
}
function filletArc(p, cx, cy, sx, sy) { p.moveTo(cx + sx * RAD, cy); p.quadraticCurveTo(cx, cy, cx, cy + sy * RAD); }

// coast outline of one land tile: each side facing water, shortened where a corner is rounded
function edges(out, cl, L, x, y, px, py, n, s, wv, e) {
  const r = RAD, T1 = TILE;
  // a corner is cut when the next tile along is water (an outer corner) or the tile across the corner is land (an inner one)
  const cut = (sideLand, diagLand) => !sideLand || diagLand ? r : 0;
  if (n) { const a = cut(L(x - 1, y), L(x - 1, y - 1)), b = cut(L(x + 1, y), L(x + 1, y - 1)); out.moveTo(px + a, py); out.lineTo(px + T1 - b, py); }
  if (s) {
    const a = cut(L(x - 1, y), L(x - 1, y + 1)), b = cut(L(x + 1, y), L(x + 1, y + 1));
    out.moveTo(px + a, py + T1); out.lineTo(px + T1 - b, py + T1);
    cl.moveTo(px + a, py + T1 + FACE); cl.lineTo(px + T1 - b, py + T1 + FACE);
  }
  if (wv) { const a = cut(L(x, y - 1), L(x - 1, y - 1)), b = cut(L(x, y + 1), L(x - 1, y + 1)); out.moveTo(px, py + a); out.lineTo(px, py + T1 - b); }
  if (e) { const a = cut(L(x, y - 1), L(x + 1, y - 1)), b = cut(L(x, y + 1), L(x + 1, y + 1)); out.moveTo(px + T1, py + a); out.lineTo(px + T1, py + T1 - b); }
  // rounded outer corners
  const arc = (p, cx, cy, a0, a1) => { p.moveTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r); p.arc(cx, cy, r, a0, a1); };
  if (n && wv) arc(out, px + r, py + r, Math.PI, Math.PI * 1.5);
  if (n && e) arc(out, px + T1 - r, py + r, Math.PI * 1.5, TAU);
  if (s && e) { arc(out, px + T1 - r, py + T1 - r, 0, Math.PI / 2); arc(cl, px + T1 - r, py + T1 - r + FACE, 0, Math.PI / 2); cl.moveTo(px + T1, py + T1 - r); cl.lineTo(px + T1, py + T1 - r + FACE); }
  if (s && wv) { arc(out, px + r, py + T1 - r, Math.PI / 2, Math.PI); arc(cl, px + r, py + T1 - r + FACE, Math.PI / 2, Math.PI); cl.moveTo(px, py + T1 - r); cl.lineTo(px, py + T1 - r + FACE); }
}

// The toy chest round the map: a band of rug, then the chest's wooden rim with mitred corners and brass caps, then its
// inner walls dropping down to the water (in shade along the top and left, lit along the bottom and right), and the
// walls' shadow on the water inside.
const FLOOR = 14, RIM = 44, SHADOW = 22;
function frame(g, P, W, H, x0, y0, x1, y1) {
  const m = MARGIN * TILE, o = FLOOR, r = FLOOR + RIM;
  if (x0 >= m + SHADOW && y0 >= m + SHADOW && x1 <= W - m && y1 <= H - m) return;   // the window is all map
  g.save();
  // the chest's shadow on the water along the far walls
  for (const [gx0, gy0, gx1, gy1, x, y, w, h] of [[0, m, 0, m + SHADOW, m, m, W - 2 * m, SHADOW], [m, 0, m + SHADOW, 0, m, m, SHADOW, H - 2 * m]]) {
    const gr = g.createLinearGradient(gx0, gy0, gx1, gy1);
    gr.addColorStop(0, 'rgba(20,30,80,0.34)'); gr.addColorStop(1, 'rgba(20,30,80,0)');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
  }
  // the rug, and the chest's shadow on it down and to the right
  const ring = (a, b) => { const p = new Path2D(); p.rect(a, a, W - 2 * a, H - 2 * a); p.rect(b, b, W - 2 * b, H - 2 * b); return p; };
  g.fillStyle = RUG.color; g.fill(ring(0, o), 'evenodd');
  g.fillStyle = 'rgba(20,14,34,0.35)'; g.fillRect(o + 10, H - o, W - 2 * o, 7); g.fillRect(W - o, o + 10, 7, H - 2 * o);
  // the inner walls, as four trapezoids meeting at the corners
  const wall = (pts, fill) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillStyle = fill; g.fill(); };
  wall([r, r, W - r, r, W - m, m, m, m], CHEST.wallShade);
  wall([r, r, m, m, m, H - m, r, H - r], shade(CHEST.wallShade, 0.12));
  wall([W - r, r, W - r, H - r, W - m, H - m, W - m, m], CHEST.wallLit);
  wall([r, H - r, W - r, H - r, W - m, H - m, m, H - m], shade(CHEST.wallLit, 0.14));
  g.strokeStyle = rgba(INK, 0.35); g.lineWidth = 1.5; g.beginPath();
  for (const [ax, ay, bx, by] of [[r, r, m, m], [W - r, r, W - m, m], [r, H - r, m, H - m], [W - r, H - r, W - m, H - m]]) { g.moveTo(ax, ay); g.lineTo(bx, by); }
  g.stroke();
  // plank lines along the inner walls
  g.strokeStyle = rgba(INK, 0.16); g.lineWidth = 1.4; g.beginPath();
  g.moveTo(r + 8, r + 11); g.lineTo(W - r - 8, r + 11); g.moveTo(r + 11, r + 8); g.lineTo(r + 11, H - r - 8);
  g.moveTo(r + 8, H - r - 11); g.lineTo(W - r - 8, H - r - 11); g.moveTo(W - r - 11, r + 8); g.lineTo(W - r - 11, H - r - 8);
  g.stroke();
  // the rim: four boards with long grain, mitred at the corners
  g.fillStyle = CHEST.rim; g.fill(ring(o, r), 'evenodd');
  g.save(); g.clip(ring(o, r), 'evenodd');
  g.strokeStyle = CHEST.grain; g.lineWidth = 2; g.beginPath();
  for (let k = 0; k < 120; k++) {
    const t = o + 7 + P.rnd(k, 3, 9) * (RIM - 14), len = 70 + P.rnd(k, 2, 4) * 200, side = k % 4;
    const along = P.rnd(k, 1, 4) * ((side < 2 ? W : H) - len);
    const wob = (P.rnd(k, 7, 4) - 0.5) * 4;
    if (side === 0) { g.moveTo(along, t); g.bezierCurveTo(along + len / 3, t + wob, along + 2 * len / 3, t - wob, along + len, t); }
    else if (side === 1) { g.moveTo(along, H - t); g.bezierCurveTo(along + len / 3, H - t + wob, along + 2 * len / 3, H - t - wob, along + len, H - t); }
    else if (side === 2) { g.moveTo(t, along); g.bezierCurveTo(t + wob, along + len / 3, t - wob, along + 2 * len / 3, t, along + len); }
    else { g.moveTo(W - t, along); g.bezierCurveTo(W - t + wob, along + len / 3, W - t - wob, along + 2 * len / 3, W - t, along + len); }
  }
  g.stroke();
  // knots here and there
  g.fillStyle = CHEST.rimDark;
  for (let k = 0; k < 14; k++) { const side = k % 4, a = 120 + P.rnd(k, 11, 4) * ((side < 2 ? W : H) - 240), t = o + 12 + P.rnd(k, 12, 4) * (RIM - 24);
    const [kx, ky] = side === 0 ? [a, t] : side === 1 ? [a, H - t] : side === 2 ? [t, a] : [W - t, a];
    g.beginPath(); g.ellipse(kx, ky, side < 2 ? 5 : 2.6, side < 2 ? 2.6 : 5, 0, 0, TAU); g.fill(); }
  // light along the outer top and left edges, shade along the inner ones
  g.fillStyle = rgba(CHEST.rimLight, 0.9); g.fillRect(o, o, W - 2 * o, 5); g.fillRect(o, o, 5, H - 2 * o);
  g.fillStyle = rgba(CHEST.rimDark, 0.8); g.fillRect(o, H - o - 6, W - 2 * o, 6); g.fillRect(W - o - 6, o, 6, H - 2 * o);
  g.restore();
  g.strokeStyle = INK; g.lineWidth = 2; g.beginPath();
  for (const [ax, ay, bx, by] of [[o, o, r, r], [W - o, o, W - r, r], [o, H - o, r, H - r], [W - o, H - o, W - r, H - r]]) { g.moveTo(ax, ay); g.lineTo(bx, by); }
  g.stroke();
  g.lineWidth = 4; g.strokeRect(o, o, W - 2 * o, H - 2 * o);
  g.lineWidth = 3; g.strokeRect(r, r, W - 2 * r, H - 2 * r);
  g.strokeRect(m, m, W - 2 * m, H - 2 * m);
  // brass caps on the four corners, with rivets
  for (const [cx, cy, sx, sy] of [[o, o, 1, 1], [W - o, o, -1, 1], [o, H - o, 1, -1], [W - o, H - o, -1, -1]]) {
    const a = 62, b = 26;
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + sx * a, cy); g.arcTo(cx + sx * a, cy + sy * b, cx + sx * (a - b), cy + sy * b, b / 2);
    g.lineTo(cx + sx * b, cy + sy * b); g.lineTo(cx + sx * b, cy + sy * (a - b));
    g.arcTo(cx + sx * b, cy + sy * a, cx, cy + sy * a, b / 2); g.lineTo(cx, cy + sy * a); g.closePath();
    g.fillStyle = CHEST.brass; g.fill();
    g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
    g.strokeStyle = rgba(CHEST.brassLight, 0.95); g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx + sx * 6, cy + sy * 5); g.lineTo(cx + sx * (a - 12), cy + sy * 5); g.moveTo(cx + sx * 5, cy + sy * 6); g.lineTo(cx + sx * 5, cy + sy * (a - 12)); g.stroke();
    for (const [rx, ry] of [[b / 2 + 2, b / 2 + 2], [a - 14, b / 2], [b / 2, a - 14]]) {
      g.beginPath(); g.arc(cx + sx * rx, cy + sy * ry, 3.6, 0, TAU); g.fillStyle = CHEST.brassDark; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke();
      g.beginPath(); g.arc(cx + sx * rx - 1, cy + sy * ry - 1, 1.3, 0, TAU); g.fillStyle = CHEST.brassLight; g.fill();
    }
  }
  g.restore();
}

function waves(g, P, tx0, ty0, tx1, ty1) {
  const { w, h, dist, rnd } = P;
  g.lineWidth = 2.2; g.strokeStyle = rgba(WATER.wave, 0.8);
  g.beginPath();
  for (let y = Math.max(0, ty0); y <= Math.min(h - 1, ty1); y++) for (let x = Math.max(0, tx0); x <= Math.min(w - 1, tx1); x++) {
    const i = y * w + x; if (dist[i] < 3 || rnd(x, y, 2) > 0.09) continue;
    const px = X(x) + rnd(x, y, 3) * TILE * 0.5, py = Y(y) + 6 + rnd(x, y, 4) * TILE * 0.7;
    g.moveTo(px, py); g.quadraticCurveTo(px + 5, py - 3.2, px + 10, py); g.quadraticCurveTo(px + 15, py + 3.2, px + 20, py);
  }
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.32)';
  for (let y = Math.max(0, ty0); y <= Math.min(h - 1, ty1); y++) for (let x = Math.max(0, tx0); x <= Math.min(w - 1, tx1); x++) {
    const i = y * w + x; if (dist[i] < 2 || rnd(x, y, 5) > 0.08) continue;
    const px = X(x) + 4 + rnd(x, y, 6) * 20, py = Y(y) + 4 + rnd(x, y, 7) * 20;
    g.beginPath(); g.ellipse(px, py, 2.6, 1, 0, 0, TAU); g.fill();
  }
}

function groundDetail(g, P, tx0, ty0, tx1, ty1) {
  const { w, tiles, rnd, fields } = P;
  // crop fields: rows of a crop inside a hedge
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
    const f = fields.get(y * w + x); if (!f) continue;
    const px = X(x) + 2, py = Y(y) + 2, s = TILE - 4, [c0, c1] = CROPS[f.crop];
    g.fillStyle = c0; g.fillRect(px, py, s, s);
    g.fillStyle = c1;
    for (let k = 1; k < 6; k += 2) { if (f.dir) g.fillRect(px, py + k * s / 6, s, s / 6); else g.fillRect(px + k * s / 6, py, s / 6, s); }
    g.strokeStyle = '#4f8f3c'; g.lineWidth = 2.2; g.strokeRect(px, py, s, s);
  }
  // grass tufts, flowers and pebbles
  g.lineWidth = 1.6;
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
    const t = tiles[y * w + x]; if (!isLand(t) || fields.has(y * w + x)) continue;
    const px = X(x), py = Y(y);
    if (t === T.PLAINS || t === T.HILLS) {
      for (let j = 0; j < 2; j++) {
        if (rnd(x, y, 70 + j) > 0.5) continue;
        const ax = px + 4 + rnd(x, y, 72 + j) * (TILE - 8), ay = py + 6 + rnd(x, y, 74 + j) * (TILE - 10);
        g.strokeStyle = t === T.PLAINS ? LAND.plainsTuft : LAND.hillShade;
        g.beginPath(); g.moveTo(ax - 3, ay - 3.6); g.lineTo(ax - 0.6, ay); g.lineTo(ax + 0.6, ay - 4.6); g.moveTo(ax + 0.6, ay); g.lineTo(ax + 3.2, ay - 3); g.stroke();
      }
      if (t === T.PLAINS && rnd(x, y, 76) < 0.16) {
        const ax = px + 5 + rnd(x, y, 77) * 18, ay = py + 5 + rnd(x, y, 78) * 18, col = ['#ffffff', '#ffe066', '#ff9ec7'][(rnd(x, y, 79) * 3) | 0];
        for (let k = 0; k < 3; k++) { g.fillStyle = col; g.beginPath(); g.arc(ax + (k - 1) * 3.4, ay + (k === 1 ? -2.4 : 0), 1.3, 0, TAU); g.fill(); }
      }
    } else if (t === T.SAND) {
      g.fillStyle = rgba(LAND.sandShade, 0.8);
      for (let j = 0; j < 3; j++) if (rnd(x, y, 80 + j) < 0.6) { g.beginPath(); g.arc(px + 4 + rnd(x, y, 83 + j) * 20, py + 4 + rnd(x, y, 86 + j) * 20, 1.1, 0, TAU); g.fill(); }
    } else if (t === T.FOREST) {
      g.fillStyle = rgba(TREE.dark, 0.35);
      for (let j = 0; j < 2; j++) { g.beginPath(); g.ellipse(px + 5 + rnd(x, y, 90 + j) * 18, py + 6 + rnd(x, y, 92 + j) * 16, 3, 1.4, 0, 0, TAU); g.fill(); }
    }
  }
}

// ------------------------------------------------------------------ decorations (anchored on the ground)
function shadowE(g, x, y, rx, ry, a = 0.2) { g.fillStyle = rgba('#1b1426', a); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
function radial(g, x, y, r, col, hi = 0.42, lo = -0.32) {
  const gr = g.createRadialGradient(x - r * 0.42, y - r * 0.48, r * 0.08, x, y, r * 1.15);
  gr.addColorStop(0, shade(col, hi)); gr.addColorStop(0.5, col); gr.addColorStop(1, shade(col, lo));
  return gr;
}
// circles drawn as one lumpy blob: the outline first, then the fill over it, so only the outer edge stays inked
function blob(g, circles, fill, lw = 2) {
  g.beginPath(); for (const [x, y, r] of circles) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
  g.lineWidth = lw * 2; g.strokeStyle = INK; g.stroke(); g.fillStyle = fill; g.fill();
}

function tree(g, it) {
  const { x, y, s } = it, r = 7 * s, col = CANOPY[it.v], cy = y - r - 4 * s;
  shadowE(g, x + r * 0.55, y + 1, r * 1.05, r * 0.42);
  g.fillStyle = TREE.trunk; g.strokeStyle = INK; g.lineWidth = 1.4;
  g.beginPath(); g.roundRect(x - 1.7 * s, y - 6 * s, 3.4 * s, 6.4 * s, 1); g.fill(); g.stroke();
  const c = [[x - r * 0.5, cy + r * 0.32, r * 0.62], [x + r * 0.5, cy + r * 0.36, r * 0.6], [x, cy, r]];
  blob(g, c, radial(g, x, cy, r * 1.15, col), 1.05);
  g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.ellipse(x - r * 0.38, cy - r * 0.42, r * 0.3, r * 0.2, -0.5, 0, TAU); g.fill();
}
function bush(g, it) {
  const { x, y, s } = it, r = 4 * s, col = CANOPY[it.v];
  shadowE(g, x + r * 0.6, y + 0.5, r * 1.4, r * 0.5, 0.16);
  blob(g, [[x - r * 0.7, y - r * 0.6, r * 0.75], [x + r * 0.7, y - r * 0.6, r * 0.7], [x, y - r, r]], radial(g, x, y - r, r * 1.4, col), 0.9);
}
function pine(g, it) {
  const { x, y, s } = it, hgt = 21 * s, wd = 8.5 * s;
  shadowE(g, x + wd * 0.7, y + 1, wd * 1.1, wd * 0.42);
  g.fillStyle = TREE.trunk; g.strokeStyle = INK; g.lineWidth = 1.3; g.beginPath(); g.roundRect(x - 1.5 * s, y - 4 * s, 3 * s, 4.6 * s, 1); g.fill(); g.stroke();
  const tiers = [[y - 3 * s, wd, hgt * 0.5], [y - hgt * 0.32, wd * 0.78, hgt * 0.45], [y - hgt * 0.6, wd * 0.55, hgt * 0.42]];
  const gr = g.createLinearGradient(x - wd, 0, x + wd, 0);
  gr.addColorStop(0, '#5aa85a'); gr.addColorStop(0.5, '#3a8a48'); gr.addColorStop(1, '#25653a');
  g.beginPath();
  for (const [by, hw, th] of tiers) { g.moveTo(x - hw, by); g.quadraticCurveTo(x, by + 2.2 * s, x + hw, by); g.lineTo(x, by - th); g.closePath(); }
  g.lineWidth = 2.1; g.strokeStyle = INK; g.stroke(); g.fillStyle = gr; g.fill();
}
function hill(g, it) {
  const { x, y, s } = it, rw = 15 * s, rh = 8 * s, col = LAND.hills[it.v < 0.5 ? 0 : 1];
  shadowE(g, x + rw * 0.35, y + 1.5, rw * 1.02, rh * 0.3, 0.16);
  const dome = new Path2D(); dome.ellipse(x, y, rw, rh, 0, Math.PI, 0); dome.quadraticCurveTo(x, y + rh * 0.22, x - rw, y); dome.closePath();
  // shaded body, then the lit side as a cap shifted up and left, like the lit faces of the buildings
  g.fillStyle = shade(col, -0.2); g.fill(dome);
  g.save(); g.clip(dome);
  g.fillStyle = col; g.beginPath(); g.ellipse(x - rw * 0.2, y + rh * 0.12, rw * 0.9, rh * 1.02, 0, 0, TAU); g.fill();
  g.fillStyle = shade(col, 0.22); g.beginPath(); g.ellipse(x - rw * 0.34, y - rh * 0.3, rw * 0.5, rh * 0.5, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.ellipse(x - rw * 0.4, y - rh * 0.68, rw * 0.22, rh * 0.13, -0.3, 0, TAU); g.fill();
  g.restore();
  g.lineWidth = 1.3; g.strokeStyle = rgba(INK, 0.42); g.stroke(dome);
  g.strokeStyle = rgba(LAND.hillShade, 0.7); g.lineWidth = 1.1;
  g.beginPath(); g.moveTo(x + rw * 0.3, y - rh * 0.42); g.lineTo(x + rw * 0.36, y - rh * 0.7); g.moveTo(x + rw * 0.42, y - rh * 0.38); g.lineTo(x + rw * 0.52, y - rh * 0.58); g.stroke();
}
function peak(g, it) {
  const { x, y, s, v, u } = it, hw = 15 * s * (1 + u * 0.15), ht = 27 * s * (0.9 + v * 0.3);
  const ax = x + (u - 0.5) * 5 * s, ay = y - ht, mx = ax + 2 * s, ml = x - hw * 0.25;
  // shadow cast to the right
  g.fillStyle = 'rgba(27,20,38,0.18)'; g.beginPath(); g.moveTo(ax, ay + ht * 0.1); g.lineTo(x + hw + ht * 0.32, y + 3); g.lineTo(x - hw * 0.4, y + 3); g.closePath(); g.fill();
  // three faces: lit left, middle, shaded right
  g.fillStyle = LAND.mountainLight; g.beginPath(); g.moveTo(x - hw, y); g.lineTo(ax, ay); g.lineTo(ml, y); g.closePath(); g.fill();
  g.fillStyle = LAND.mountain; g.beginPath(); g.moveTo(ml, y); g.lineTo(ax, ay); g.lineTo(mx, y); g.closePath(); g.fill();
  g.fillStyle = LAND.mountainDark; g.beginPath(); g.moveTo(mx, y); g.lineTo(ax, ay); g.lineTo(x + hw, y); g.closePath(); g.fill();
  // snow cap with a jagged hem, bright on the lit side
  const k = 0.36, lx = ax + (x - hw - ax) * k, ly = ay + ht * k, rx = ax + (x + hw - ax) * k * 0.9, ry = ay + ht * k * 0.9;
  const mlx = ax + (ml - ax) * k * 1.15, mly = ay + ht * k * 1.15, mxx = ax + (mx - ax) * k * 0.8, mxy = ay + ht * k * 0.8;
  g.fillStyle = LAND.snow; g.beginPath(); g.moveTo(ax, ay); g.lineTo(lx, ly); g.lineTo(lx + (mlx - lx) * 0.5, ly - ht * 0.06); g.lineTo(mlx, mly); g.lineTo(mxx, mxy - ht * 0.05); g.closePath(); g.fill();
  g.fillStyle = SNOW_SHADE; g.beginPath(); g.moveTo(ax, ay); g.lineTo(mxx, mxy - ht * 0.05); g.lineTo(mxx + (rx - mxx) * 0.5, ry + ht * 0.04); g.lineTo(rx, ry); g.closePath(); g.fill();
  // ridge lines and the outline
  g.strokeStyle = rgba(INK, 0.35); g.lineWidth = 1; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ml, y); g.moveTo(ax, ay); g.lineTo(mx, y); g.stroke();
  g.strokeStyle = rgba(INK, 0.72); g.lineWidth = 1.8; g.beginPath(); g.moveTo(x - hw, y); g.lineTo(ax, ay); g.lineTo(x + hw, y); g.stroke();
  // a few boulders at the foot
  if (s > 1) for (let j = 0; j < 2; j++) rock(g, x + (j ? hw * 0.62 : -hw * 0.7), y + 1, 3.2 + v * 2, '#9aa1ad');
}
function rock(g, x, y, r, col) {
  g.beginPath(); g.moveTo(x - r * 1.25, y); g.quadraticCurveTo(x - r * 1.2, y - r * 1.2, x - r * 0.1, y - r * 1.1); g.quadraticCurveTo(x + r * 1.3, y - r * 0.9, x + r * 1.2, y); g.closePath();
  g.fillStyle = radial(g, x - r * 0.2, y - r * 0.6, r * 1.3, col, 0.35, -0.3); g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke();
}
function rocks(g, it) {
  const { x, y, s, v } = it;
  shadowE(g, x + 4 * s, y + 1, 10 * s, 3 * s, 0.15);
  rock(g, x - 4.5 * s, y - 1, (4.2 + v * 1.5) * s, LAND.mountainLight);
  rock(g, x + 4 * s, y + 1.5, (3.4 + v) * s, LAND.mountain);
}
function logs(g, it) {
  const { x, y } = it;
  shadowE(g, x + 4, y + 1, 11, 3.2, 0.18);
  for (const [dx, dy] of [[-6, 0], [0, 0], [6, 0], [-3, -5], [3, -5], [0, -10]]) {
    g.fillStyle = TREE.trunk; g.strokeStyle = INK; g.lineWidth = 1.3;
    g.beginPath(); g.roundRect(x + dx - 3.2, y + dy - 6, 9, 6, 3); g.fill(); g.stroke();
    g.fillStyle = '#e8c58c'; g.beginPath(); g.arc(x + dx - 0.2, y + dy - 3, 2.9, 0, TAU); g.fill(); g.stroke();
    g.strokeStyle = rgba(INK, 0.4); g.lineWidth = 0.7; g.beginPath(); g.arc(x + dx - 0.2, y + dy - 3, 1.2, 0, TAU); g.stroke();
  }
  // an axe in a stump
  g.fillStyle = TREE.trunk; g.strokeStyle = INK; g.lineWidth = 1.3; g.beginPath(); g.ellipse(x + 15, y - 1.5, 4.5, 2.2, 0, 0, TAU); g.fill(); g.stroke();
  g.strokeStyle = '#6e4a2c'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x + 14, y - 3); g.lineTo(x + 18, y - 10); g.stroke();
  g.fillStyle = '#c9d0db'; g.beginPath(); g.moveTo(x + 13.6, y - 2.6); g.lineTo(x + 11.6, y - 5); g.lineTo(x + 15, y - 4.6); g.closePath(); g.fill(); g.lineWidth = 1; g.strokeStyle = INK; g.stroke();
}
function ore(g, it) {
  const { x, y, s, v } = it;
  shadowE(g, x + 5 * s, y + 1, 12 * s, 3.5 * s, 0.18);
  rock(g, x - 4 * s, y, 6 * s, '#9c8f86'); rock(g, x + 5 * s, y + 1.5, 4.6 * s, '#8a8079');
  for (let j = 0; j < 5; j++) {
    const px = x - 7 * s + lattice(j * 7, (v * 1000) | 0, 3) * 14 * s, py = y - 2 - lattice(j * 7, (v * 1000) | 0, 4) * 6 * s;
    g.fillStyle = '#ffd24a'; g.strokeStyle = '#8c5d10'; g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(px, py - 2); g.lineTo(px + 1.6, py); g.lineTo(px, py + 1.6); g.lineTo(px - 1.6, py); g.closePath(); g.fill(); g.stroke();
  }
}
const DRAW = { tree, bush, pine, hill, peak, rocks, logs, ore };

// ------------------------------------------------------------------ territory
// Coloured fills and bold borders for owned regions, dashed outlines for neutral ones, over the window of tiles
// [tx0, tx1] x [ty0, ty1] (map tiles). k thins the borders when zoomed far in.
export function paintTerritory(g, map, owners, tx0, ty0, tx1, ty1, k = 1) {
  const { w, h, region } = map;
  tx0 = Math.max(0, tx0); ty0 = Math.max(0, ty0); tx1 = Math.min(w - 1, tx1); ty1 = Math.min(h - 1, ty1);
  const own = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? -2 : region[y * w + x] >= 0 ? owners[region[y * w + x]] : -2;
  const reg = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? -1 : region[y * w + x];
  g.lineCap = 'butt';
  // everything owned is clipped to the land, so fills and borders follow the rounded coasts
  const land = landPaths(prepare(map), tx0 - 1, ty0 - 1, tx1 + 1, ty1 + 1, true).shape;   // (prepared once per map)
  g.save(); g.clip(land);
  // fills, merged into runs along each row
  for (let y = ty0; y <= ty1; y++) {
    let x = tx0;
    while (x <= tx1) {
      const o = own(x, y); let e = x + 1;
      while (e <= tx1 && own(e, y) === o) e++;
      if (o > 0) { g.fillStyle = rgba(NATION_COLORS[colorOf(o)].base, 0.18); g.fillRect(X(x), Y(y), (e - x) * TILE, TILE); }
      x = e;
    }
  }
  g.restore();
  // mountains keep their own grey: the peaks standing on owned land are drawn again over the tint (anchors a
  // little outside the window too, since a peak reaches up to two tiles above and one to the side of its own)
  const P = prepare(map), { items, ys } = P, lo = lower(ys, Y(ty0 - 1));
  for (let i = lo; i < items.length && ys[i] <= Y(ty1 + 4); i++) {
    const it = items[i]; if (it.k !== 'peak' && it.k !== 'rocks') continue;
    const cx = Math.floor(it.x / TILE) - MARGIN, cy = Math.floor((it.y - 3) / TILE) - MARGIN;
    if (cx < tx0 - 2 || cx > tx1 + 2 || cx < 0 || cy < 0 || cx >= w || cy >= h || map.tiles[cy * w + cx] !== T.MOUNTAIN || own(cx, cy) <= 0) continue;
    DRAW[it.k](g, it);
  }
  // neutral region boundaries: soft dashes
  g.setLineDash([4 * k, 6 * k]); g.lineWidth = 1.6 * k; g.strokeStyle = rgba('#ffffff', 0.42); g.beginPath();
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
    const r = reg(x, y); if (r < 0) continue;
    if (reg(x + 1, y) >= 0 && reg(x + 1, y) !== r && own(x, y) <= 0 && own(x + 1, y) <= 0) { g.moveTo(X(x + 1), Y(y)); g.lineTo(X(x + 1), Y(y + 1)); }
    if (reg(x, y + 1) >= 0 && reg(x, y + 1) !== r && own(x, y) <= 0 && own(x, y + 1) <= 0) { g.moveTo(X(x), Y(y + 1)); g.lineTo(X(x + 1), Y(y + 1)); }
  }
  g.stroke(); g.setLineDash([]);
  // owned borders: a band of the owner's colour inside the edge with a fine dark line on the edge itself, each
  // drawn on the edge and clipped to the owner's own land, so corners meet cleanly and two neighbours' bands sit
  // side by side
  const edgesOf = new Map(), areas = new Map(), path = (m, o) => { let p = m.get(o); if (!p) m.set(o, p = new Path2D()); return p; };
  for (let y = ty0 - 1; y <= ty1 + 1; y++) {
    let x = tx0 - 1;
    while (x <= tx1 + 1) {
      const o = own(x, y); let e = x + 1;
      while (e <= tx1 + 1 && own(e, y) === o) e++;
      if (o > 0) path(areas, o).rect(X(x), Y(y), (e - x) * TILE, TILE);
      x = e;
    }
  }
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
    const o = own(x, y); if (o <= 0) continue;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      if (own(x + dx, y + dy) === o) continue;
      const x0 = dx === 1 ? X(x + 1) : X(x), y0 = dy === 1 ? Y(y + 1) : Y(y), x1 = dx === 0 ? x0 + TILE : x0, y1 = dy === 0 ? y0 + TILE : y0;
      const p = path(edgesOf, o); p.moveTo(x0, y0); p.lineTo(x1, y1);
    }
  }
  g.lineCap = 'square';
  for (const [o, e] of edgesOf) {
    const base = NATION_COLORS[colorOf(o)].base;
    g.save(); g.clip(land); g.clip(areas.get(o));
    g.strokeStyle = base; g.lineWidth = 9 * k; g.stroke(e);
    g.strokeStyle = shade(base, -0.5); g.lineWidth = 2.2 * k; g.stroke(e);
    g.restore();
  }
  // internal boundaries between regions of the same owner
  g.setLineDash([3 * k, 5 * k]); g.lineWidth = 1.6 * k; g.lineCap = 'butt';
  const inner = new Map();
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
    const o = own(x, y); if (o <= 0) continue;
    let p = inner.get(o);
    if (own(x + 1, y) === o && reg(x + 1, y) !== reg(x, y)) { if (!p) inner.set(o, p = new Path2D()); p.moveTo(X(x + 1), Y(y)); p.lineTo(X(x + 1), Y(y + 1)); }
    if (own(x, y + 1) === o && reg(x, y + 1) !== reg(x, y)) { if (!p) inner.set(o, p = new Path2D()); p.moveTo(X(x), Y(y + 1)); p.lineTo(X(x + 1), Y(y + 1)); }
  }
  for (const [o, p] of inner) { g.strokeStyle = rgba(NATION_COLORS[colorOf(o)].dark, 0.6); g.stroke(p); }
  g.setLineDash([]); g.lineCap = 'round';
}

export function renderTerritory(map, owners, canvas) {
  const c = canvas || document.createElement('canvas');
  const W = (map.w + 2 * MARGIN) * TILE, H = (map.h + 2 * MARGIN) * TILE;
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  paintTerritory(g, map, owners, 0, 0, map.w - 1, map.h - 1);
  return c;
}

// owners[] holds nation ids; the colour index of a nation is set by the client before drawing.
let colorTable = [0, 1, 2, 3, 4, 1, 2, 3, 4];
export function setColorTable(t) { colorTable = t; }
function colorOf(n) { return colorTable[n] ?? 1; }
