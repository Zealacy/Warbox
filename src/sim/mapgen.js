// Deterministic world generation: terrain, regions, adjacency, town sites, starts and bandit camps.
// Pure function of (seed, options), so saves and multiplayer only need to store those.
import { T, MOVE_COST, MAP_SIZES, MAP_TYPES, BANDITS, ISLANDS, BOATS, SLOTS } from '../config.js';
import { hashString, makeRng, warm, next, shuffle, lattice } from '../core/rng.js';
import { smooth } from '../core/util.js';

const PREFIX = ['Oak', 'Ash', 'Elm', 'Briar', 'Stone', 'Iron', 'Gold', 'Mill', 'Fox', 'Wolf', 'Raven', 'Thorn', 'Bramble', 'Copper', 'Salt', 'Mist', 'Hollow', 'Amber', 'Frost', 'Red', 'Green', 'Black', 'White', 'Glen', 'Marsh', 'Cedar', 'Pine', 'Wheat', 'Barley', 'Clover', 'Hazel', 'Rook', 'Lark', 'Wren', 'Kestrel', 'Badger', 'Heron', 'Bell', 'Cinder', 'Dun', 'Fern', 'Gorse', 'Holly', 'Kettle', 'Lyn', 'Moss', 'Nettle', 'Otter', 'Pebble', 'Quill', 'Rush', 'Sedge', 'Tansy', 'Umber', 'Willow', 'Yarrow'];
const SUFFIX = ['vale', 'ford', 'field', 'wood', 'ridge', 'moor', 'ton', 'stead', 'brook', 'hollow', 'mere', 'fell', 'gate', 'haven', 'march', 'by', 'wick', 'combe', 'dale', 'hurst', 'shire', 'crag', 'reach', 'bury', 'low', 'den', 'ley'];

function valueNoise(s, x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const sx = smooth(x - xi), sy = smooth(y - yi);
  const a = lattice(s, xi, yi), b = lattice(s, xi + 1, yi), c = lattice(s, xi, yi + 1), d = lattice(s, xi + 1, yi + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
function fbm(s, x, y, oct) {
  let v = 0, amp = 0.5, f = 1, norm = 0;
  for (let o = 0; o < oct; o++) { v += amp * valueNoise(s + o * 1013, x * f, y * f); norm += amp; amp *= 0.5; f *= 2; }
  return v / norm;
}
function quantile(values, q) {
  const a = Array.from(values).sort((x, y) => x - y);
  return a[Math.min(a.length - 1, Math.max(0, Math.floor(q * a.length)))];
}

export function mirrorsOf(i, w, h, symmetry) {
  const x = i % w, y = (i / w) | 0;
  if (symmetry === 'rot180') return [(h - 1 - y) * w + (w - 1 - x)];
  if (symmetry === 'mirror4') return [y * w + (w - 1 - x), (h - 1 - y) * w + x, (h - 1 - y) * w + (w - 1 - x)];
  return [];
}

export function generateMap(opts) {
  for (let attempt = 0; attempt < 30; attempt++) {
    const m = tryGenerate(opts, attempt);
    if (m) return m;
  }
  throw new Error('Map generation failed for seed ' + opts.seed);
}

function tryGenerate({ seed, size = 'medium', type = 'continent', symmetry = null, players = 2 }, attempt) {
  const dims = MAP_SIZES[size] || MAP_SIZES.medium, mt = MAP_TYPES[type] || MAP_TYPES.continent;
  const w = dims.w, h = dims.h, n = w * h;
  const s = hashString(String(seed) + '|' + size + '|' + type + '|' + (symmetry || '') + '|' + attempt);
  const rng = warm(makeRng(s));

  // --- elevation and moisture
  const elev = new Float64Array(n), moist = new Float64Array(n);
  const ridgeScale = type === 'highlands' ? 6.5 : 9;
  if (mt.islands) islandElevation(elev, moist, w, h, s, size, symmetry);
  else for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, nx = (x + 0.5) / w * 2 - 1, ny = (y + 0.5) / h * 2 - 1;
    const d = Math.sqrt(nx * nx * 0.92 + ny * ny * 1.08);
    const fall = 1 - Math.min(1, d) * Math.min(1, d) * (type === 'highlands' ? 0.85 : 1.05);
    let e = fbm(s, x / 10.5, y / 10.5, 4) * 0.62 + fall * 0.5;
    if (type === 'highlands') e += (fbm(s + 77, x / ridgeScale, y / ridgeScale, 2) - 0.5) * 0.35;
    elev[i] = e;
    moist[i] = fbm(s + 991, x / 7.5, y / 7.5, 3);
  }
  const symAvg = arr => {
    if (!symmetry) return;
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) { const ms = mirrorsOf(i, w, h, symmetry); let v = arr[i]; for (const j of ms) v += arr[j]; out[i] = v / (ms.length + 1); }
    arr.set(out);
  };
  symAvg(elev); symAvg(moist);

  // --- classify
  const tiles = new Uint8Array(n);
  const eWater = quantile(elev, 1 - mt.land);
  const landVals = []; for (let i = 0; i < n; i++) if (elev[i] >= eWater) landVals.push(elev[i]);
  const eHills = quantile(landVals, mt.hills), eMount = quantile(landVals, mt.mountains + (1 - mt.mountains) * 0.55);
  const moistLand = []; for (let i = 0; i < n; i++) if (elev[i] >= eWater && elev[i] < eHills) moistLand.push(moist[i]);
  const mForest = quantile(moistLand, mt.forest);
  for (let i = 0; i < n; i++) {
    const x = i % w, y = (i / w) | 0;
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1 || elev[i] < eWater) { tiles[i] = elev[i] < eWater - 0.06 ? T.DEEP : T.WATER; continue; }
    if (elev[i] >= eMount) tiles[i] = T.MOUNTAIN;
    else if (elev[i] >= eHills) tiles[i] = T.HILLS;
    else if (moist[i] >= mForest) tiles[i] = T.FOREST;
    else tiles[i] = T.PLAINS;
  }
  if (mt.rivers) carveRivers(tiles, w, h, s, symmetry);
  const symTiles = () => { if (symmetry) for (let i = 0; i < n; i++) tiles[i] = tiles[Math.min(i, ...mirrorsOf(i, w, h, symmetry))]; };
  symTiles();

  // --- keep the main land (every big island on an archipelago), beaches, enclosed pockets
  if (mt.islands) keepIslands(tiles, w, h); else keepMainLand(tiles, w, h, symmetry);
  const canon = i => symmetry ? Math.min(i, ...mirrorsOf(i, w, h, symmetry)) : i;
  const sand = [];
  for (let i = 0; i < n; i++) {
    if (tiles[i] !== T.PLAINS && tiles[i] !== T.FOREST) continue;
    const c = canon(i);
    if (tiles[i - 1] <= T.WATER || tiles[i + 1] <= T.WATER || tiles[i - w] <= T.WATER || tiles[i + w] <= T.WATER) {
      if (lattice(s + 5, c % w, (c / w) | 0) < 0.72) sand.push(i);
    }
  }
  for (const i of sand) tiles[i] = T.SAND;
  if (mt.islands) sealIslandPockets(tiles, w, h); else sealPockets(tiles, w, h);
  symTiles();

  // --- regions
  const passable = i => MOVE_COST[tiles[i]] > 0;
  let passCount = 0; for (let i = 0; i < n; i++) if (passable(i)) passCount++;
  const target = dims.regions, minD = Math.sqrt(passCount / target) * 0.9;
  const cand = []; for (let i = 0; i < n; i++) if (passable(i) && tiles[i] !== T.SAND) cand.push(i);
  shuffle(rng, cand);
  const seeds = [];
  const far = (i, set) => { const x = i % w, y = (i / w) | 0; for (const j of set) { const dx = x - j % w, dy = y - ((j / w) | 0); if (dx * dx + dy * dy < minD * minD) return false; } return true; };
  for (const i of cand) {
    if (symmetry) {
      const ms = mirrorsOf(i, w, h, symmetry);
      if (ms.some(j => j < i)) continue;                 // only seed from the canonical copy
      const group = [i, ...ms];
      if (!far(i, ms) || !group.every(g => far(g, seeds)) || !group.every(passable)) continue;
      seeds.push(...group);
    } else if (far(i, seeds)) seeds.push(i);
  }
  const region = new Int16Array(n).fill(-1);
  const queue = new Int32Array(n); let qh = 0, qt = 0;
  seeds.forEach((sd, k) => { region[sd] = k; queue[qt++] = sd; });
  while (qh < qt) {
    const i = queue[qh++], x = i % w;
    for (const j of [i - w, i + 1, i + w, i - 1]) {
      if (j < 0 || j >= n || (j === i + 1 && x === w - 1) || (j === i - 1 && x === 0)) continue;
      if (region[j] !== -1 || tiles[j] <= T.WATER) continue;
      region[j] = region[i]; queue[qt++] = j;
    }
  }
  // seeds were pushed in mirror groups, so label g*gs+k is the k-th mirror of group g: every tile takes the
  // mirrored label of its orbit's canonical tile, which makes the regions exactly symmetric
  const symLabels = () => {
    if (!symmetry) return;
    const gs = symmetry === 'rot180' ? 2 : 4, out = new Int16Array(region);
    for (let t = 0; t < n; t++) {
      if (region[t] < 0) continue;
      const ms = mirrorsOf(t, w, h, symmetry); let c = t, op = 0;
      ms.forEach((m, k) => { if (m < c) { c = m; op = k + 1; } });
      const rc = region[c]; if (rc < 0) continue;
      out[t] = rc - (rc % gs) + ((rc % gs) ^ op);
    }
    region.set(out);
  };
  symLabels();
  // merge regions with too little usable land into their longest neighbour
  for (let pass = 0; pass < 3; pass++) {
    const pc = new Int32Array(seeds.length);
    for (let i = 0; i < n; i++) if (region[i] >= 0 && passable(i)) pc[region[i]]++;
    const avg = passCount / seeds.length;
    let merged = false;
    for (let r = 0; r < seeds.length; r++) {
      if (pc[r] === 0 || pc[r] >= avg * 0.38) continue;
      const border = new Map();
      for (let i = 0; i < n; i++) if (region[i] === r) {
        for (const j of [i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < n && region[j] >= 0 && region[j] !== r && passable(j)) border.set(region[j], (border.get(region[j]) || 0) + 1);
      }
      let best = -1, bv = -1; for (const [k, v] of border) if (v > bv || (v === bv && k < best)) { best = k; bv = v; }
      if (best >= 0) { for (let i = 0; i < n; i++) if (region[i] === r) region[i] = best; pc[best] += pc[r]; pc[r] = 0; merged = true; }
    }
    symLabels();
    if (!merged) break;
  }
  // re-index and build region records
  const remap = new Map(); const regions = [];
  for (let i = 0; i < n; i++) {
    const r = region[i]; if (r < 0) continue;
    if (!remap.has(r)) { remap.set(r, regions.length); regions.push({ id: regions.length, tiles: 0, passable: 0, sx: 0, sy: 0, forest: 0, hills: 0, mountain: 0, open: 0, adjSet: new Set() }); }
    const R = regions[remap.get(r)]; region[i] = R.id; R.tiles++;
    const t = tiles[i];
    if (t === T.MOUNTAIN) R.mountain++; else { R.passable++; R.sx += i % w; R.sy += (i / w) | 0; if (t === T.FOREST) R.forest++; else if (t === T.HILLS) R.hills++; else R.open++; }
  }
  if (regions.length < Math.max(6, players * 3)) return null;
  for (let i = 0; i < n; i++) {
    if (!passable(i)) continue; const x = i % w;
    for (const j of [i + 1, i + w]) {
      if (j >= n || (j === i + 1 && x === w - 1) || !passable(j)) continue;
      if (region[i] !== region[j]) { regions[region[i]].adjSet.add(region[j]); regions[region[j]].adjSet.add(region[i]); }
    }
  }
  // town site: the open passable tile nearest the centroid
  for (const R of regions) {
    if (!R.passable) return null;
    const mx = R.sx / R.passable, my = R.sy / R.passable;
    let best = -1, bd = 1e9;
    for (let i = 0; i < n; i++) {
      if (region[i] !== R.id || !passable(i)) continue;
      const x = i % w, y = (i / w) | 0;
      let dd = (x - mx) * (x - mx) + (y - my) * (y - my);
      if (tiles[i] === T.FOREST || tiles[i] === T.HILLS) dd += 2.2;
      if (tiles[i] === T.SAND) dd += 1.2;
      if (dd < bd) { bd = dd; best = i; }
    }
    R.town = best; R.cx = best % w + 0.5; R.cy = ((best / w) | 0) + 0.5;
    const wood = R.forest / R.passable, gold = (R.hills + R.mountain * 0.6) / R.passable;
    R.type = wood >= 0.42 ? 'wood' : gold >= 0.3 ? 'gold' : 'food';
    R.adj = [...R.adjSet].sort((a, b) => a - b); delete R.adjSet; delete R.sx; delete R.sy;
  }
  if (symmetry) {
    const done = new Set();
    for (const R of regions) {
      if (done.has(R.id)) continue; done.add(R.id);
      for (const j of mirrorsOf(R.town, w, h, symmetry)) {
        const K = regions[region[j]]; if (!K || done.has(K.id)) continue;
        done.add(K.id); K.town = j; K.cx = j % w + 0.5; K.cy = ((j / w) | 0) + 0.5;
      }
    }
  }
  balanceTypes(regions, symmetry, region, w, h);
  const sea = seaData(tiles, region, regions, w, h, symmetry);
  // the region graph must be connected through passable land (on an archipelago, through land or narrow seas)
  const links = R => mt.islands ? [...R.adj, ...R.seaAdj] : R.adj;
  const seen = new Uint8Array(regions.length), st = [0]; seen[0] = 1;
  while (st.length) { const r = st.pop(); for (const a of links(regions[r])) if (!seen[a]) { seen[a] = 1; st.push(a); } }
  if (seen.some(v => !v)) return null;

  // mirrored partner of each region (for fair decisions)
  for (const R of regions) R.mirror = symmetry ? mirrorsOf(R.town, w, h, symmetry).map(j => region[j]) : [];
  if (regions.some(R => R.mirror.some(j => j < 0 || j === R.id))) return null;
  const starts = pickStarts(regions, players, symmetry, w, h, region, rng, mt.islands);
  if (!starts) return null;
  // names, rich regions and bandit camps (decided per mirror group so fair maps stay fair)
  const used = new Set();
  for (const R of regions) {
    let name; do { name = PREFIX[Math.floor(next(rng) * PREFIX.length)] + SUFFIX[Math.floor(next(rng) * SUFFIX.length)]; } while (used.has(name));
    used.add(name); R.name = name;
  }
  const hop = regionHops(regions, starts, mt.islands);
  const farFromStarts = R => starts.every(s => { const dx = regions[s].cx - R.cx, dy = regions[s].cy - R.cy; return dx * dx + dy * dy >= BANDITS.minStartDist * BANDITS.minStartDist; });
  const decided = new Set();
  for (const R of regions) {
    if (decided.has(R.id)) continue;
    const group = [R.id, ...R.mirror]; group.forEach(g => decided.add(g));
    const rich = hop[R.id] >= 2 && next(rng) < 0.22;
    const camp = hop[R.id] >= 2 && next(rng) < (rich ? BANDITS.richCampChance : BANDITS.campChance) && group.every(g => farFromStarts(regions[g]));
    const archers = next(rng) < 0.5;
    for (const g of group) { regions[g].rich = rich; regions[g].camp = camp; regions[g].campArchers = archers; }
  }
  for (const sid of starts) { regions[sid].rich = false; regions[sid].camp = false; }
  assignSlots(regions, starts, symmetry, size, w, h, mt.islands);
  const cost = new Uint8Array(n); for (let i = 0; i < n; i++) cost[i] = MOVE_COST[tiles[i]];
  return { w, h, seed: String(seed), size, type, symmetry, players, tiles, region, cost, sea, regions, starts };
}

function carveRivers(tiles, w, h, s, symmetry) {
  const rivers = [];
  const make = side => {
    const pts = [];
    for (let y = 0; y < h; y++) {
      const yy = symmetry === 'mirror4' ? Math.abs(y - (h - 1) / 2) : y;
      const base = side < 0 ? w * 0.33 : w * 0.67;
      pts.push(base + (fbm(s + 313 + (side < 0 ? 0 : 1), 0.5, yy / 9, 2) - 0.5) * w * 0.16);
    }
    return pts;
  };
  rivers.push(make(-1));
  if (symmetry) rivers.push(rivers[0].map((cx, y) => w - 1 - (symmetry === 'rot180' ? rivers[0][h - 1 - y] : cx)));
  else rivers.push(make(1));
  for (const pts of rivers) {
    for (let y = 1; y < h - 1; y++) {
      const fordBand = symmetry === 'mirror4' ? Math.abs(y - (h - 1) / 2) : y;
      const ford = Math.floor((fordBand + 3) / 9) % 2 === 1 && (fordBand + 3) % 9 < 2;
      if (ford) continue;
      for (let x = Math.floor(pts[y] - 0.6); x <= Math.floor(pts[y] + 0.6); x++) if (x > 0 && x < w - 1 && tiles[y * w + x] >= T.SAND) tiles[y * w + x] = T.WATER;
    }
  }
}

function keepMainLand(tiles, w, h, symmetry) {
  const n = w * h, comp = new Int32Array(n).fill(-1), sizes = [];
  for (let i = 0; i < n; i++) {
    if (tiles[i] <= T.WATER || comp[i] >= 0) continue;
    const id = sizes.length; let size = 0; const st = [i]; comp[i] = id;
    while (st.length) {
      const k = st.pop(); size++; const x = k % w;
      for (const j of [k - 1, k + 1, k - w, k + w]) {
        if (j < 0 || j >= n || (j === k + 1 && x === w - 1) || (j === k - 1 && x === 0)) continue;
        if (tiles[j] > T.WATER && comp[j] < 0) { comp[j] = id; st.push(j); }
      }
    }
    sizes.push(size);
  }
  const max = Math.max(...sizes);
  const keepFrac = symmetry ? 0.6 : 0.999;   // symmetric maps may have mirrored twin landmasses
  for (let i = 0; i < n; i++) if (comp[i] >= 0 && sizes[comp[i]] < max * keepFrac) tiles[i] = T.WATER;
}

// Passable pockets cut off from the main passable land by mountains become mountain.
function sealPockets(tiles, w, h) {
  const n = w * h, comp = new Int32Array(n).fill(-1), sizes = [];
  for (let i = 0; i < n; i++) {
    if (MOVE_COST[tiles[i]] === 0 || comp[i] >= 0) continue;
    const id = sizes.length; let size = 0; const st = [i]; comp[i] = id;
    while (st.length) {
      const k = st.pop(); size++; const x = k % w;
      for (const j of [k - 1, k + 1, k - w, k + w]) {
        if (j < 0 || j >= n || (j === k + 1 && x === w - 1) || (j === k - 1 && x === 0)) continue;
        if (MOVE_COST[tiles[j]] > 0 && comp[j] < 0) { comp[j] = id; st.push(j); }
      }
    }
    sizes.push(size);
  }
  const max = Math.max(...sizes);
  for (let i = 0; i < n; i++) if (comp[i] >= 0 && sizes[comp[i]] < max) tiles[i] = T.MOUNTAIN;
}

function balanceTypes(regions, symmetry, region, w, h) {
  // Make sure no resource is missing from the map: convert the best-suited regions if a type is rare.
  const want = Math.max(2, Math.floor(regions.length * 0.22));
  for (const type of ['food', 'wood', 'gold']) {
    let have = regions.filter(r => r.type === type).length;
    const score = r => type === 'wood' ? r.forest / r.passable : type === 'gold' ? (r.hills + r.mountain * 0.6) / r.passable : r.open / r.passable;
    const pool = regions.filter(r => r.type !== type && regions.filter(q => q.type === r.type).length > want).sort((a, b) => score(b) - score(a) || a.id - b.id);
    for (const r of pool) {
      if (have >= want) break;
      const group = [r.id, ...(symmetry ? [...new Set(mirrorsOf(r.town, w, h, symmetry).map(j => region[j]))].filter(id => id !== r.id) : [])];
      for (const g of group) regions[g].type = type;
      have += group.length;
    }
  }
}

// Building slots. Every region holds one building, except: the bandit stronghold (the most central bandit camp; two on
// a Large map, three on a Huge one) holds three, and the most contested regions (about as far from two nations, far from every capital)
// hold two. Decided per mirror group, so multiplayer maps stay fair; draws no random numbers, so terrain is unchanged.
function assignSlots(regions, starts, symmetry, size, w, h, sea) {
  for (const R of regions) R.slots = 1;
  if (starts.length < 2) return;
  const per = starts.map(s => regionHops(regions, [s], sea));
  const score = new Map();
  for (const R of regions) {
    const hs = per.map(p => p[R.id]).sort((a, b) => a - b), h1 = hs[0], h2 = hs[1];
    if (h1 < 2 || h1 >= 99) continue;   // capitals, their neighbours and unreachable land stay plain
    const dx = R.cx - w / 2, dy = R.cy - h / 2;
    // between nations first (two capitals about equally far), then far from everyone, then near the middle of the map
    score.set(R.id, (h2 - h1) * 1000 - h1 * 100 + Math.sqrt(dx * dx + dy * dy));
  }
  const ranked = [...score.keys()].sort((a, b) => score.get(a) - score.get(b) || a - b);
  const groupOf = (R, pair) => symmetry === 'mirror4' && pair ? [R.id, R.mirror[0]] : [R.id, ...R.mirror];   // a pair across the team line
  const pick = (want, slots, ok, pair, camp) => {
    let got = 0;
    for (const id of ranked) {
      if (got >= want) break;
      const R = regions[id], g = groupOf(R, pair);
      if (!ok(R) || g.some(j => regions[j].slots !== 1 || !score.has(j))) continue;
      for (const j of g) { regions[j].slots = slots; if (camp) regions[j].camp = true; }
      got++;   // in multiplayer one pick is a whole mirrored set (two or four regions)
    }
    return got;
  };
  const key = SLOTS.contested[size] ? size : 'medium';
  const strongholds = symmetry ? 1 : SLOTS.strongholds[key];
  const found = pick(strongholds, 3, R => R.camp, true);
  if (found < strongholds) pick(strongholds - found, 3, () => true, true, true);   // no camp to use: bandits move in
  pick(symmetry === 'rot180' ? 2 : symmetry ? 1 : SLOTS.contested[key], 2, () => true);
}

function regionHops(regions, starts, sea = false) {
  const hop = new Array(regions.length).fill(99), q = [...starts];
  for (const s of starts) hop[s] = 0;
  while (q.length) {
    const r = q.shift();
    for (const a of regions[r].adj) if (hop[a] > hop[r] + 1) { hop[a] = hop[r] + 1; q.push(a); }
    if (sea) for (const a of regions[r].seaAdj) if (hop[a] > hop[r] + 2) { hop[a] = hop[r] + 2; q.push(a); }   // a sea crossing counts double
  }
  return hop;
}

function pickStarts(regions, players, symmetry, w, h, region, rng, sea = false) {
  // on an archipelago a start needs an island of at least two regions; a lone region is too cramped
  const islandSize = new Map(); for (const r of regions) islandSize.set(r.island, (islandSize.get(r.island) || 0) + 1);
  const ok = sea ? r => r.passable >= 10 && islandSize.get(r.island) >= 2 && r.adj.length >= 1 : r => r.adj.length >= 2 && r.passable >= 10;
  const near = (fx, fy) => {
    let best = null, bd = 1e9;
    for (const r of regions) { if (!ok(r)) continue; const d = (r.cx - fx * w) ** 2 + (r.cy - fy * h) ** 2; if (d < bd) { bd = d; best = r; } }
    return best;
  };
  if (symmetry === 'rot180') {
    const a = near(0.17, 0.5); if (!a) return null;
    const b = a.mirror[0]; if (b === undefined || b === a.id) return null;
    return [a.id, b];
  }
  if (symmetry === 'mirror4') {
    const a = near(0.17, 0.24); if (!a) return null;
    const [ne, sw, se] = a.mirror; // mirrorsOf order: x-mirror, y-mirror, both
    if (new Set([a.id, ne, sw, se]).size !== 4) return null;
    return [a.id, ne, sw, se];      // players 1..4: team A = 1 and 3 (west), team B = 2 and 4 (east)
  }
  // free-for-all: farthest-point sampling on the region graph, starting near a random edge spot
  const hops = from => regionHops(regions, [from], sea);
  const cands = regions.filter(ok);
  if (cands.length < players) return null;
  const first = cands[Math.floor(next(rng) * cands.length)];
  const starts = [first.id];
  const minHop = hops(first.id).map(v => v);
  while (starts.length < players) {
    let best = null, bv = -1;
    // on an archipelago, an island nobody starts on beats any island already taken
    const taken = sea ? new Set(starts.map(id => regions[id].island)) : null;
    for (const r of cands) { if (starts.includes(r.id)) continue; const v = minHop[r.id] + (sea && !taken.has(r.island) ? 100 : 0); if (v > bv) { bv = v; best = r; } }
    if (!best || bv % 100 < 2) return null;
    starts.push(best.id);
    const hh = hops(best.id); for (let i = 0; i < minHop.length; i++) minHop[i] = Math.min(minHop[i], hh[i]);
  }
  return starts;
}

// ------------------------------------------------------------ archipelago
// Island centres on a jittered grid (mirrored for multiplayer); land rises around each centre and sinks into a strait
// along the line halfway between neighbouring centres, so islands are separated by narrow seas of varying width.
function islandElevation(elev, moist, w, h, s, size, symmetry) {
  const rng = warm(makeRng(s + 5));
  const [cols, rows] = ISLANDS.grid[size] || ISLANDS.grid.medium;
  const cw = (w - 4) / cols, ch = (h - 4) / rows;
  let C = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) C.push([2 + (c + 0.5 + (next(rng) - 0.5) * 0.55) * cw, 2 + (r + 0.5 + (next(rng) - 0.5) * 0.55) * ch]);
  if (symmetry === 'rot180') { C = C.filter(([x]) => x < w / 2); C = [...C, ...C.map(([x, y]) => [w - x, h - y])]; }
  if (symmetry === 'mirror4') {
    C = C.filter(([x, y]) => x < w / 2 && y < h / 2);
    C = [...C, ...C.map(([x, y]) => [w - x, y]), ...C.map(([x, y]) => [x, h - y]), ...C.map(([x, y]) => [w - x, h - y])];
  }
  const reach = Math.min(cw, ch) * 0.62;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const px = x + 0.5, py = y + 0.5;
    let d1 = 1e9, d2 = 1e9, i1 = 0, i2 = 0;
    for (let k = 0; k < C.length; k++) {
      const dx = px - C[k][0], dy = py - C[k][1], d = dx * dx + dy * dy;
      if (d < d1) { d2 = d1; i2 = i1; d1 = d; i1 = k; } else if (d < d2) { d2 = d; i2 = k; }
    }
    const ax = C[i1][0] - C[i2][0], ay = C[i1][1] - C[i2][1], ab = Math.sqrt(ax * ax + ay * ay) || 1;
    const gap = (d2 - d1) / (2 * ab);                                            // distance to the halfway line
    const strait = ISLANDS.strait * (0.45 + fbm(s + 55, x / 9, y / 9, 2) * 1.1);   // wider in some places, narrower in others
    let e = 1 - Math.sqrt(d1) / reach + (fbm(s, x / 6, y / 6, 4) - 0.5) * 0.9;
    if (gap < strait) e -= (strait - gap) * 0.5;
    const i = y * w + x;
    elev[i] = e;
    moist[i] = fbm(s + 991, x / 7.5, y / 7.5, 3);
  }
}

// Land masses too small to hold a region sink back into the sea.
function keepIslands(tiles, w, h) {
  const n = w * h, comp = new Int32Array(n).fill(-1), sizes = [];
  for (let i = 0; i < n; i++) {
    if (tiles[i] <= T.WATER || comp[i] >= 0) continue;
    const id = sizes.length; let size = 0; const st = [i]; comp[i] = id;
    while (st.length) {
      const k = st.pop(); size++; const x = k % w;
      for (const j of [k - 1, k + 1, k - w, k + w]) {
        if (j < 0 || j >= n || (j === k + 1 && x === w - 1) || (j === k - 1 && x === 0)) continue;
        if (tiles[j] > T.WATER && comp[j] < 0) { comp[j] = id; st.push(j); }
      }
    }
    sizes.push(size);
  }
  for (let i = 0; i < n; i++) if (comp[i] >= 0 && sizes[comp[i]] < ISLANDS.minIsland) tiles[i] = T.WATER;
}

// On islands, passable ground walled off by mountains from every shore, or too small for a town, becomes mountain.
function sealIslandPockets(tiles, w, h) {
  const n = w * h, comp = new Int32Array(n).fill(-1), sizes = [], wet = [];
  for (let i = 0; i < n; i++) {
    if (MOVE_COST[tiles[i]] === 0 || comp[i] >= 0) continue;
    const id = sizes.length; let size = 0, shore = false; const st = [i]; comp[i] = id;
    while (st.length) {
      const k = st.pop(); size++; const x = k % w;
      for (const j of [k - 1, k + 1, k - w, k + w]) {
        if (j < 0 || j >= n || (j === k + 1 && x === w - 1) || (j === k - 1 && x === 0)) continue;
        if (tiles[j] <= T.WATER) shore = true;
        if (MOVE_COST[tiles[j]] > 0 && comp[j] < 0) { comp[j] = id; st.push(j); }
      }
    }
    sizes.push(size); wet.push(shore);
  }
  for (let i = 0; i < n; i++) if (comp[i] >= 0 && (!wet[comp[i]] || sizes[comp[i]] < ISLANDS.minIsland * 0.6)) tiles[i] = T.MOUNTAIN;
}

// ------------------------------------------------------------ sea data (every map type)
// Water bodies big enough for boats; for each coastal region a pier (the shore tile nearest its town) and a dock (the
// water beside it); the island each region stands on; and regions facing each other across a narrow strait.
function seaData(tiles, region, regions, w, h, symmetry) {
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
