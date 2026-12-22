// Path finding over the tile grid. Deterministic: integer costs, fixed tie-breaking, no history in results.
//
//   Flow fields (whole map): one per goal tile, shared by every squad heading there. Built with Dijkstra.
//   Local fields: the same, but only in a small window around a goal. Cheap enough for soldiers to use
//     whenever terrain blocks their straight line, so they walk around obstacles instead of pressing into them.
//   Clear lines: whether a straight walk between two points crosses only passable tiles. Squads and soldiers
//     follow the furthest point of their path that they can walk to in a straight line ("string pulling").
//   Sea fields (whole map): land and sailable water together. Boats may land on any beach, but nobody may put to sea
//     inside a field: squads board only at a harbour, which the route planner chooses (see units.js).
//   Water fields: flow fields and local fields over sailable water alone, for warships (see ships.js).
// Paths keep a margin from mountains and water when a short detour allows, so formations do not scrape walls.
import { PATHING, BOATS } from '../config.js';

const DIRS = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [-1, 1, 14], [1, -1, 14], [-1, -1, 14]];
const FAR = 0x3fffffff;

export class Pathing {
  constructor(map) {
    this.map = map;
    this.cache = new Map();   // goal tile -> whole-map field
    this.locals = new Map();  // goal tile -> local field
    this.seas = new Map();    // goal tile -> whole-map sea field
    this.waters = new Map();  // goal tile -> whole-map water field
    this.pools = new Map();   // goal tile -> local water field
    this.clock = 0;
    this.tick = -1; this.keys = new Set();   // local fields asked for this tick (the per-tick budget)
    this.pen = clearance(map, map.cost);
    this.part = parts(map, map.cost);
    // the same for ships: what a water tile costs (0 = no ship can be there), the margin to the shore, separate waters
    this.wcost = Uint8Array.from(map.sea, v => v ? BOATS.seaCost : 0);
    this.wpen = clearance(map, this.wcost);
    this.wpart = parts(map, this.wcost);
    const n = map.w * map.h;
    this.hd = new Int32Array(n * 8 + 16); this.hi = new Int32Array(n * 8 + 16);   // heap buffers, reused
  }

  passable(i) { return this.map.cost[i] > 0; }
  tileAt(x, y) {
    const { w, h } = this.map;
    if (x < 0 || y < 0 || x >= w || y >= h) return -1;
    return Math.floor(y) * w + Math.floor(x);
  }
  open(x, y) { const i = this.tileAt(x, y); return i >= 0 && this.map.cost[i] > 0; }
  wet(x, y) { const i = this.tileAt(x, y); return i >= 0 && this.map.sea[i] > 0; }
  // Whether open tiles i and j are on the same ground: one can be walked to from the other.
  same(i, j) { return i >= 0 && j >= 0 && this.part[i] >= 0 && this.part[i] === this.part[j]; }

  // The sailable tile nearest a point, in the stretch of water `part` (see wpart), or -1.
  nearestWater(x, y, part) {
    const { w, h } = this.map, cx = Math.floor(x), cy = Math.floor(y);
    let best = -1, bd = Infinity;
    for (let r = 0; r < Math.max(w, h); r++) {
      if (best >= 0 && (r - 1) * (r - 1) > bd) break;   // every further ring is further away
      for (let yy = cy - r; yy <= cy + r; yy++) for (let xx = cx - r; xx <= cx + r; xx += yy === cy - r || yy === cy + r ? 1 : 2 * r || 1) {
        if (xx < 0 || yy < 0 || xx >= w || yy >= h || this.wpart[yy * w + xx] !== part) continue;
        const d = (xx + 0.5 - x) * (xx + 0.5 - x) + (yy + 0.5 - y) * (yy + 0.5 - y);
        if (d < bd) { bd = d; best = yy * w + xx; }
      }
    }
    return best;
  }

  // Nearest passable tile to a point (used when an order targets water or a mountain).
  nearestPassable(x, y) {
    const { w, h } = this.map;
    const cx = Math.min(w - 1, Math.max(0, Math.floor(x))), cy = Math.min(h - 1, Math.max(0, Math.floor(y)));
    for (let r = 0; r < Math.max(w, h); r++) {
      let best = -1, bd = 1e9;
      for (let yy = cy - r; yy <= cy + r; yy++) for (let xx = cx - r; xx <= cx + r; xx++) {
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        if (Math.max(Math.abs(xx - cx), Math.abs(yy - cy)) !== r) continue;
        const i = yy * w + xx; if (!this.passable(i)) continue;
        const d = (xx + 0.5 - x) * (xx + 0.5 - x) + (yy + 0.5 - y) * (yy + 0.5 - y);
        if (d < bd) { bd = d; best = i; }
      }
      if (best >= 0) return best;
    }
    return -1;
  }

  // ------------------------------------------------------------ clear lines
  // True when a point walking straight from (x0, y0) to (x1, y1) only crosses passable tiles.
  // A line through the exact corner of four tiles needs both side tiles open (no squeezing between rocks).
  clearLine(x0, y0, x1, y1, grid) {
    const { w, h } = this.map, cost = grid || this.map.cost;
    if (x0 < 0 || y0 < 0 || x1 < 0 || y1 < 0 || x0 >= w || y0 >= h || x1 >= w || y1 >= h) return false;
    let x = Math.floor(x0), y = Math.floor(y0);
    const ex = Math.floor(x1), ey = Math.floor(y1);
    if (cost[y * w + x] === 0) return false;
    const dx = x1 - x0, dy = y1 - y0, sx = dx > 0 ? 1 : dx < 0 ? -1 : 0, sy = dy > 0 ? 1 : dy < 0 ? -1 : 0;
    const adx = dx < 0 ? -dx : dx, ady = dy < 0 ? -dy : dy;
    let tx = sx === 0 ? Infinity : (sx > 0 ? x + 1 - x0 : x0 - x) / adx;
    let ty = sy === 0 ? Infinity : (sy > 0 ? y + 1 - y0 : y0 - y) / ady;
    const stepX = sx === 0 ? Infinity : 1 / adx, stepY = sy === 0 ? Infinity : 1 / ady;
    let n = (ex > x ? ex - x : x - ex) + (ey > y ? ey - y : y - ey);
    while (n > 0) {
      if (tx < ty) { x += sx; tx += stepX; n--; }
      else if (ty < tx) { y += sy; ty += stepY; n--; }
      else {
        if (cost[y * w + x + sx] === 0 || cost[(y + sy) * w + x] === 0) return false;
        x += sx; y += sy; tx += stepX; ty += stepY; n -= 2;
      }
      if (x < 0 || y < 0 || x >= w || y >= h || cost[y * w + x] === 0) return false;
    }
    return true;
  }

  // A clear line for something with width: the centre line and both edges must be clear.
  clearWide(x0, y0, x1, y1, half, grid) {
    if (!this.clearLine(x0, y0, x1, y1, grid)) return false;
    if (!half) return true;
    const dx = x1 - x0, dy = y1 - y0, d = Math.sqrt(dx * dx + dy * dy);
    if (d < 1e-6) return true;
    const ox = -dy / d * half, oy = dx / d * half;
    return this.clearLine(x0 + ox, y0 + oy, x1 + ox, y1 + oy, grid) && this.clearLine(x0 - ox, y0 - oy, x1 - ox, y1 - oy, grid);
  }

  // ------------------------------------------------------------ whole-map fields
  field(goal) {
    let f = this.cache.get(goal);
    if (f) { f.used = ++this.clock; return f; }
    f = this.build(goal, 0, 0, this.map.w - 1, this.map.h - 1);
    f.used = ++this.clock;
    this.cache.set(goal, f);
    if (this.cache.size > PATHING.fieldCache) evict(this.cache);
    return f;
  }

  // ------------------------------------------------------------ sea fields
  seaField(goal) {
    let f = this.seas.get(goal);
    if (f) { f.used = ++this.clock; return f; }
    f = this.buildSea(goal);
    f.used = ++this.clock;
    this.seas.set(goal, f);
    if (this.seas.size > PATHING.seaCache) evict(this.seas);
    return f;
  }

  // Dijkstra from a land goal over land and sailable water. Walking costs what it costs in build(); a sea step costs
  // BOATS.seaCost; stepping from water onto land (landing) costs half of BOATS.boardCost on top. Water is never entered
  // from land here, so every land tile's distance is its walking distance and a squad at sea finds its best beach.
  buildSea(goal) {
    const { w, h, cost, sea } = this.map, pen = this.pen, n = w * h;
    const dist = new Int32Array(n).fill(FAR), next = new Int32Array(n).fill(-1);
    const f = { goal, x0: 0, y0: 0, x1: w - 1, y1: h - 1, lw: w, dist, next, used: 0, sea: true };
    if (goal < 0 || cost[goal] === 0) return f;
    const hd = this.hd, hi = this.hi; let size = 0;
    const push = (d, i) => {
      let k = size++;
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (hd[p] < d || (hd[p] === d && hi[p] <= i)) break;
        hd[k] = hd[p]; hi[k] = hi[p]; k = p;
      }
      hd[k] = d; hi[k] = i;
    };
    const land = (BOATS.boardCost / 2) | 0, sc = BOATS.seaCost;
    dist[goal] = 0; push(0, goal);
    while (size > 0) {
      const d = hd[0], i = hi[0];
      const ld = hd[--size], li = hi[size];
      if (size > 0) {
        let k = 0;
        for (;;) {
          const l = 2 * k + 1, r = l + 1; let m = -1, md = ld, mi = li;
          if (l < size && (hd[l] < md || (hd[l] === md && hi[l] < mi))) { m = l; md = hd[l]; mi = hi[l]; }
          if (r < size && (hd[r] < md || (hd[r] === md && hi[r] < mi))) { m = r; md = hd[r]; mi = hi[r]; }
          if (m < 0) break;
          hd[k] = md; hi[k] = mi; k = m;
        }
        hd[k] = ld; hi[k] = li;
      }
      if (d !== dist[i]) continue;
      const x = i % w, y = (i - x) / w, onLand = cost[i] > 0, enter = onLand ? cost[i] + pen[i] : 0;
      for (let k = 0; k < 8; k++) {
        const D = DIRS[k], nx = x + D[0], ny = y + D[1];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        let step;
        if (onLand) {
          if (cost[j] > 0) {          // walk j -> i
            if (k >= 4 && (cost[y * w + nx] === 0 || cost[ny * w + x] === 0)) continue;
            step = (D[2] * enter) / 10 | 0;
          } else if (sea[j] && k < 4) step = enter + land;   // land from j onto i
          else continue;
        } else {
          if (!sea[j]) continue;      // sail j -> i (never put to sea from land)
          if (k >= 4 && (!sea[y * w + nx] || !sea[ny * w + x])) continue;
          step = (D[2] * sc) / 10 | 0;
        }
        const nd = d + step;
        if (nd < dist[j]) { dist[j] = nd; next[j] = i; push(nd, j); }
      }
    }
    return f;
  }

  // Where a boat at (x, y) on a sea field should steer: the furthest water point along the field, within `look` tiles,
  // reachable in a straight line over water. `land` is the beach tile when the field's next step from here goes ashore.
  seaStep(f, x, y, look) {
    const w = this.map.w, sea = this.map.sea, i = this.tileAt(x, y);
    if (i < 0 || f.dist[i] >= FAR) return null;
    const n0 = f.next[i];
    if (n0 >= 0 && !sea[n0]) return { x: (n0 % w) + 0.5, y: (n0 - (n0 % w)) / w + 0.5, land: n0 };
    let j = i, best = null, first = null;
    for (let k = 0; k < look; k++) {
      const nj = f.next[j]; if (nj < 0 || !sea[nj]) break;
      j = nj;
      const px = (j % w) + 0.5, py = (j - (j % w)) / w + 0.5;
      if (!first) first = { x: px, y: py, land: -1 };
      if (this.clearLine(x, y, px, py, sea)) best = { x: px, y: py, land: -1 };
      else if (best) break;
    }
    return best || first;
  }

  // ------------------------------------------------------------ water fields
  // The way to a water tile for a ship at (x, y): a local field when the goal is near, otherwise the whole map's.
  waterField(goal, x, y) {
    const w = this.map.w, h = this.map.h, gx = goal % w, gy = (goal - gx) / w, R = PATHING.localRadius;
    const dx = gx - Math.floor(x), dy = gy - Math.floor(y);
    if (dx < R && dx > -R && dy < R && dy > -R) {
      const f = cached(this.pools, goal, PATHING.localCache, ++this.clock, () => this.build(goal, Math.max(0, gx - R), Math.max(0, gy - R), Math.min(w - 1, gx + R), Math.min(h - 1, gy + R), true));
      if (this.distAt(f, x, y) >= 0) return f;
    }
    return cached(this.waters, goal, PATHING.waterCache, ++this.clock, () => this.build(goal, 0, 0, w - 1, h - 1, true));
  }

  // ------------------------------------------------------------ local fields
  // A field over the window of PATHING.localRadius tiles around a goal. Each tick only PATHING.localBudget
  // different goals may be asked for, counted whether or not they are cached, so the answer never depends on
  // what this machine happened to cache (a player who rejoins from a snapshot must decide exactly the same).
  local(goal, tick) {
    if (goal < 0) return null;
    if (tick !== this.tick) { this.tick = tick; this.keys.clear(); }
    if (!this.keys.has(goal)) { if (this.keys.size >= PATHING.localBudget) return null; this.keys.add(goal); }
    return this.localFree(goal);
  }
  // The same without the budget, for squads (there are few of them, and each asks for its own goal once).
  localFree(goal) {
    let f = this.locals.get(goal);
    if (f) { f.used = ++this.clock; return f; }
    const { w, h } = this.map, R = PATHING.localRadius, gx = goal % w, gy = (goal - gx) / w;
    f = this.build(goal, Math.max(0, gx - R), Math.max(0, gy - R), Math.min(w - 1, gx + R), Math.min(h - 1, gy + R));
    f.used = ++this.clock;
    this.locals.set(goal, f);
    if (this.locals.size > PATHING.localCache) evict(this.locals);
    return f;
  }

  // Dijkstra from the goal over the window [x0..x1] x [y0..y1]. Moving onto a tile costs its terrain plus a
  // margin penalty near obstacles; diagonal steps may not cut a blocked corner. `water`: for ships.
  build(goal, x0, y0, x1, y1, water = false) {
    const w = this.map.w, cost = water ? this.wcost : this.map.cost, pen = water ? this.wpen : this.pen, lw = x1 - x0 + 1, n = lw * (y1 - y0 + 1);
    const dist = new Int32Array(n).fill(FAR), next = new Int32Array(n).fill(-1);
    const f = { goal, x0, y0, x1, y1, lw, dist, next, used: 0, grid: water ? cost : undefined };
    if (goal < 0 || cost[goal] === 0) return f;
    const hd = this.hd, hi = this.hi; let size = 0;
    const push = (d, i) => {
      let k = size++;
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (hd[p] < d || (hd[p] === d && hi[p] <= i)) break;
        hd[k] = hd[p]; hi[k] = hi[p]; k = p;
      }
      hd[k] = d; hi[k] = i;
    };
    const L = i => ((i - (i % w)) / w - y0) * lw + (i % w) - x0;
    dist[L(goal)] = 0; push(0, goal);
    while (size > 0) {
      const d = hd[0], i = hi[0];
      // pop
      const ld = hd[--size], li = hi[size];
      if (size > 0) {
        let k = 0;
        for (;;) {
          const l = 2 * k + 1, r = l + 1; let m = -1, md = ld, mi = li;
          if (l < size && (hd[l] < md || (hd[l] === md && hi[l] < mi))) { m = l; md = hd[l]; mi = hi[l]; }
          if (r < size && (hd[r] < md || (hd[r] === md && hi[r] < mi))) { m = r; md = hd[r]; mi = hi[r]; }
          if (m < 0) break;
          hd[k] = md; hi[k] = mi; k = m;
        }
        hd[k] = ld; hi[k] = li;
      }
      if (d !== dist[L(i)]) continue;
      const x = i % w, y = (i - x) / w, enter = cost[i] + pen[i];
      for (let k = 0; k < 8; k++) {
        const D = DIRS[k], nx = x + D[0], ny = y + D[1];
        if (nx < x0 || ny < y0 || nx > x1 || ny > y1) continue;
        const j = ny * w + nx;
        if (cost[j] === 0) continue;
        if (k >= 4 && (cost[y * w + nx] === 0 || cost[ny * w + x] === 0)) continue;
        const nd = d + ((D[2] * enter) / 10 | 0), lj = (ny - y0) * lw + nx - x0;   // j -> i costs the tile entered
        if (nd < dist[lj]) { dist[lj] = nd; next[lj] = i; push(nd, j); }
      }
    }
    return f;
  }

  // Index into a field for map tile i, or -1 outside its window.
  slot(f, i) {
    const w = this.map.w, x = i % w, y = (i - x) / w;
    if (i < 0 || x < f.x0 || x > f.x1 || y < f.y0 || y > f.y1) return -1;
    return (y - f.y0) * f.lw + x - f.x0;
  }
  // Walking cost from (x, y) to the field's goal (10 = one plains tile), or -1 when there is no way.
  distAt(f, x, y) {
    const k = this.slot(f, this.tileAt(x, y));
    return k < 0 || f.dist[k] >= FAR ? -1 : f.dist[k];
  }
  nextTile(f, i) { const k = this.slot(f, i); return k < 0 ? -1 : f.next[k]; }
  // Cost from map tile i to the field's goal, or -1 when there is no way.
  distTile(f, i) { const k = this.slot(f, i); return k < 0 || f.dist[k] >= FAR ? -1 : f.dist[k]; }

  // The furthest point along the field from (x, y), within `look` tiles, that can be walked to in a straight line
  // (with `half` tiles of clearance on each side). Null when (x, y) has no way to the goal.
  waypoint(f, x, y, look, half) {
    const w = this.map.w, i = this.tileAt(x, y);
    if (i === f.goal) return { x: (i % w) + 0.5, y: (i - (i % w)) / w + 0.5, end: true };
    const k0 = this.slot(f, i);
    if (k0 < 0 || f.dist[k0] >= FAR) return null;
    let j = i, best = null, first = null;
    for (let k = 0; k < look; k++) {
      const nj = this.nextTile(f, j); if (nj < 0) break;
      j = nj;
      const px = (j % w) + 0.5, py = (j - (j % w)) / w + 0.5;
      if (!first) first = { x: px, y: py, end: j === f.goal };
      if (this.clearWide(x, y, px, py, half, f.grid)) best = { x: px, y: py, end: j === f.goal };
      else if (best) break;
    }
    return best || first;
  }
}

// Extra cost for stepping next to obstacles, in the same units as terrain costs (plains = 10).
function clearance(map, cost) {
  const { w, h } = map, n = w * h, d = new Uint8Array(n).fill(9), pen = new Uint8Array(n);
  const q = [];
  for (let i = 0; i < n; i++) if (cost[i] === 0) { d[i] = 0; q.push(i); }
  for (let k = 0; k < q.length; k++) {
    const i = q[k], x = i % w, y = (i - x) / w;
    if (d[i] >= 2) continue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx; if (d[j] > d[i] + 1) { d[j] = d[i] + 1; q.push(j); }
    }
  }
  for (let i = 0; i < n; i++) if (cost[i] > 0) pen[i] = d[i] === 1 ? PATHING.edgeCost : d[i] === 2 ? PATHING.nearEdgeCost : 0;
  return pen;
}

// Which stretch of ground (or, for ships, of water) each tile is on: open tiles joined by open tiles side to side (a
// diagonal step needs both side tiles open, so this is exactly what can be walked). -1 where nobody can go.
function parts(map, cost) {
  const { w } = map, n = w * map.h, part = new Int32Array(n).fill(-1), st = [];
  let id = 0;
  for (let i = 0; i < n; i++) {
    if (cost[i] === 0 || part[i] >= 0) continue;
    part[i] = id; st.push(i);
    while (st.length) {
      const k = st.pop(), x = k % w;
      if (x > 0 && cost[k - 1] > 0 && part[k - 1] < 0) { part[k - 1] = id; st.push(k - 1); }
      if (x < w - 1 && cost[k + 1] > 0 && part[k + 1] < 0) { part[k + 1] = id; st.push(k + 1); }
      if (k >= w && cost[k - w] > 0 && part[k - w] < 0) { part[k - w] = id; st.push(k - w); }
      if (k < n - w && cost[k + w] > 0 && part[k + w] < 0) { part[k + w] = id; st.push(k + w); }
    }
    id++;
  }
  return part;
}

function cached(cache, key, size, clock, make) {
  let f = cache.get(key);
  if (!f) { f = make(); cache.set(key, f); if (cache.size > size) { f.used = clock; evict(cache); } }
  f.used = clock;
  return f;
}
function evict(cache) {
  let oldK = -1, oldU = Infinity;
  for (const [k, v] of cache) if (v.used < oldU) { oldU = v.used; oldK = k; }
  cache.delete(oldK);
}
