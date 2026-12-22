// The parts of a map that generated maps and custom maps work out the same way: borders from towns, neighbours, the
// resource the terrain suggests, and the sea data. Moved out of mapgen.js unchanged, so built-in maps stay as they were.
import { T, MOVE_COST, BOATS } from '../config.js';

// Town names, a beginning and an end. Custom maps store a town's name as a number into these two lists, so add new
// ones only at the end.
export const PREFIX = ['Oak', 'Ash', 'Elm', 'Briar', 'Stone', 'Iron', 'Gold', 'Mill', 'Fox', 'Wolf', 'Raven', 'Thorn', 'Bramble', 'Copper', 'Salt', 'Mist', 'Hollow', 'Amber', 'Frost', 'Red', 'Green', 'Black', 'White', 'Glen', 'Marsh', 'Cedar', 'Pine', 'Wheat', 'Barley', 'Clover', 'Hazel', 'Rook', 'Lark', 'Wren', 'Kestrel', 'Badger', 'Heron', 'Bell', 'Cinder', 'Dun', 'Fern', 'Gorse', 'Holly', 'Kettle', 'Lyn', 'Moss', 'Nettle', 'Otter', 'Pebble', 'Quill', 'Rush', 'Sedge', 'Tansy', 'Umber', 'Willow', 'Yarrow'];
export const SUFFIX = ['vale', 'ford', 'field', 'wood', 'ridge', 'moor', 'ton', 'stead', 'brook', 'hollow', 'mere', 'fell', 'gate', 'haven', 'march', 'by', 'wick', 'combe', 'dale', 'hurst', 'shire', 'crag', 'reach', 'bury', 'low', 'den', 'ley'];

// The tiles tile i is copied to: one for a half turn (rot180); left-right, top-bottom and both for mirror4.
export function mirrorsOf(i, w, h, symmetry) {
  const x = i % w, y = (i / w) | 0;
  if (symmetry === 'rot180') return [(h - 1 - y) * w + (w - 1 - x)];
  if (symmetry === 'mirror4') return [y * w + (w - 1 - x), (h - 1 - y) * w + x, (h - 1 - y) * w + (w - 1 - x)];
  return [];
}

// Regions grow outwards from the tiles in `from`, a tile at a time and side to side, over every free tile `open` lets
// through. The tiles in `from` already carry their region's number.
export function growRegions(region, from, open, w, h) {
  const n = w * h, queue = new Int32Array(n + from.length); let qh = 0, qt = 0;
  for (const i of from) queue[qt++] = i;
  while (qh < qt) {
    const i = queue[qh++], x = i % w;
    for (const j of [i - w, i + 1, i + w, i - 1]) {
      if (j < 0 || j >= n || (j === i + 1 && x === w - 1) || (j === i - 1 && x === 0)) continue;
      if (region[j] !== -1 || !open(j)) continue;
      region[j] = region[i]; queue[qt++] = j;
    }
  }
}

// With seeds listed in mirror groups, label g*gs+k is the k-th mirror of group g: every tile takes the mirrored label
// of its orbit's canonical tile, which makes the regions exactly symmetric.
export function mirrorLabels(region, symmetry, w, h) {
  if (!symmetry) return;
  const n = w * h, gs = symmetry === 'rot180' ? 2 : 4, out = new Int16Array(region);
  for (let t = 0; t < n; t++) {
    if (region[t] < 0) continue;
    const ms = mirrorsOf(t, w, h, symmetry); let c = t, op = 0;
    ms.forEach((m, k) => { if (m < c) { c = m; op = k + 1; } });
    const rc = region[c]; if (rc < 0) continue;
    out[t] = rc - (rc % gs) + ((rc % gs) ^ op);
  }
  region.set(out);
}

// For each region, the regions it touches over open ground.
export function landNeighbours(region, count, passable, w, h) {
  const n = w * h, sets = Array.from({ length: count }, () => new Set());
  for (let i = 0; i < n; i++) {
    if (!passable(i)) continue; const x = i % w;
    for (const j of [i + 1, i + w]) {
      if (j >= n || (j === i + 1 && x === w - 1) || !passable(j)) continue;
      if (region[i] !== region[j]) { sets[region[i]].add(region[j]); sets[region[j]].add(region[i]); }
    }
  }
  return sets.map(s => [...s].sort((a, b) => a - b));
}

// The resource a region's ground suggests.
export function terrainType(R) {
  const wood = R.forest / R.passable, gold = (R.hills + R.mountain * 0.6) / R.passable;
  return wood >= 0.42 ? 'wood' : gold >= 0.3 ? 'gold' : 'food';
}

export function regionHops(regions, starts, sea = false) {
  const hop = new Array(regions.length).fill(99), q = [...starts];
  for (const s of starts) hop[s] = 0;
  while (q.length) {
    const r = q.shift();
    for (const a of regions[r].adj) if (hop[a] > hop[r] + 1) { hop[a] = hop[r] + 1; q.push(a); }
    if (sea) for (const a of regions[r].seaAdj) if (hop[a] > hop[r] + 2) { hop[a] = hop[r] + 2; q.push(a); }   // a sea crossing counts double
  }
  return hop;
}

// ------------------------------------------------------------ sea data (every map type)
// Water bodies big enough for boats; for each coastal region a pier (the shore tile nearest its town) and a dock (the
// water beside it); the island each region stands on; and regions facing each other across a narrow strait.
export function seaData(tiles, region, regions, w, h, symmetry) {
  const n = w * h, passable = i => MOVE_COST[tiles[i]] > 0;
  const canon = i => symmetry ? Math.min(i, ...mirrorsOf(i, w, h, symmetry)) : i;
  const nb4 = (i, f) => { const x = i % w; if (x > 0) f(i - 1); if (x < w - 1) f(i + 1); if (i >= w) f(i - w); if (i < n - w) f(i + w); };
  // water bodies
  const body = new Int32Array(n).fill(-1), bodySize = [];
  for (let i = 0; i < n; i++) {
    if (tiles[i] > T.WATER || body[i] >= 0) continue;
    const id = bodySize.length, st = [i]; let size = 0; body[i] = id;
    while (st.length) { const k = st.pop(); size++; nb4(k, j => { if (tiles[j] <= T.WATER && body[j] < 0) { body[j] = id; st.push(j); } }); }
    bodySize.push(size);
  }
  const sea = i => i >= 0 && tiles[i] <= T.WATER && bodySize[body[i]] >= BOATS.minSea;
  // islands: passable land joined by passable land
  const island = new Int32Array(n).fill(-1); let islands = 0;
  for (let i = 0; i < n; i++) {
    if (!passable(i) || island[i] >= 0) continue;
    const id = islands++, st = [i]; island[i] = id;
    while (st.length) { const k = st.pop(); nb4(k, j => { if (passable(j) && island[j] < 0) { island[j] = id; st.push(j); } }); }
  }
  // piers and docks
  for (const R of regions) { R.pier = -1; R.dock = -1; R.seaAdj = []; R.island = -1; R._pd = Infinity; R._pc = Infinity; }
  for (let i = 0; i < n; i++) {
    const r = region[i]; if (r < 0 || !passable(i)) continue;
    const R = regions[r];
    if (R.island < 0) R.island = island[R.town];
    let wet = false; nb4(i, j => { if (sea(j)) wet = true; });
    if (!wet) continue;
    const x = i % w, y = (i / w) | 0, ex = x + 0.5 - R.cx, ey = y + 0.5 - R.cy, d = ex * ex + ey * ey, c = canon(i);
    if (d < R._pd || (d === R._pd && c < R._pc)) { R._pd = d; R._pc = c; R.pier = i; }
  }
  const openness = j => { let c = 0; const x = j % w; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, k = j + dy * w + dx; if (xx >= 0 && xx < w && k >= 0 && k < n && tiles[k] <= T.WATER) c++; } return c; };
  for (const R of regions) {
    delete R._pd; delete R._pc;
    if (R.pier < 0) continue;
    let best = -1, bo = -1, bc = Infinity;
    nb4(R.pier, j => { if (!sea(j)) return; const o = openness(j), c = canon(j); if (o > bo || (o === bo && c < bc)) { bo = o; bc = c; best = j; } });
    R.dock = best;
  }
  // neighbours across the sea: a short sail (BOATS.strait water tiles) from one region's shore to another's
  const dist = new Int16Array(n).fill(-1);
  for (const R of regions) {
    if (R.pier < 0) continue;
    const q = [], touched = [];
    for (let i = 0; i < n; i++) {
      if (region[i] !== R.id || !passable(i)) continue;
      nb4(i, j => { if (sea(j) && dist[j] < 0) { dist[j] = 1; q.push(j); touched.push(j); } });
    }
    const found = new Set();
    for (let k = 0; k < q.length; k++) {
      const i = q[k];
      nb4(i, j => {
        if (passable(j)) { const o = region[j]; if (o >= 0 && o !== R.id && !R.adj.includes(o)) found.add(o); return; }
        if (dist[i] < BOATS.strait && sea(j) && dist[j] < 0) { dist[j] = dist[i] + 1; q.push(j); touched.push(j); }
      });
    }
    for (const j of touched) dist[j] = -1;
    R.seaAdj = [...found].sort((a, b) => a - b);
  }
  // keep the relation symmetric (a strait is as wide from either side)
  for (const R of regions) for (const o of R.seaAdj) if (!regions[o].seaAdj.includes(R.id)) { regions[o].seaAdj.push(R.id); regions[o].seaAdj.sort((a, b) => a - b); }
  const mask = new Uint8Array(n); for (let i = 0; i < n; i++) if (sea(i)) mask[i] = 1;
  return mask;   // 1 = water a boat can sail on
}
