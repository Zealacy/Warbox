// Flow fields over the tile grid (integer Dijkstra, deterministic tie-breaking).
// A squad heading to a goal tile asks the field for the next tile to walk towards.

const DIRS = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [-1, 1, 14], [1, -1, 14], [-1, -1, 14]];

export class Pathing {
  constructor(map) {
    this.map = map;
    this.cache = new Map();   // goal tile -> { dist, next, used }
    this.clock = 0;
  }

  passable(i) { return this.map.cost[i] > 0; }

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
        const d = (xx + 0.5 - x) ** 2 + (yy + 0.5 - y) ** 2;
        if (d < bd) { bd = d; best = i; }
      }
      if (best >= 0) return best;
    }
    return -1;
  }

  field(goal) {
    let f = this.cache.get(goal);
    if (f) { f.used = ++this.clock; return f; }
    f = this.build(goal);
    f.used = ++this.clock;
    this.cache.set(goal, f);
    if (this.cache.size > 64) {
      let oldK = -1, oldU = Infinity;
      for (const [k, v] of this.cache) if (v.used < oldU) { oldU = v.used; oldK = k; }
      this.cache.delete(oldK);
    }
    return f;
  }

  build(goal) {
    const { w, h, cost } = this.map, n = w * h;
    const dist = new Int32Array(n).fill(0x3fffffff);
    const next = new Int32Array(n).fill(-1);
    // binary heap of (dist, index)
    const hd = [], hi = [];
    const push = (d, i) => {
      let k = hd.length; hd.push(d); hi.push(i);
      while (k > 0) { const p = (k - 1) >> 1; if (hd[p] < hd[k] || (hd[p] === hd[k] && hi[p] <= hi[k])) break; [hd[p], hd[k]] = [hd[k], hd[p]]; [hi[p], hi[k]] = [hi[k], hi[p]]; k = p; }
    };
    const pop = () => {
      const d = hd[0], i = hi[0], ld = hd.pop(), li = hi.pop();
      if (hd.length) {
        hd[0] = ld; hi[0] = li; let k = 0;
        for (;;) {
          const l = 2 * k + 1, r = l + 1; let m = k;
          if (l < hd.length && (hd[l] < hd[m] || (hd[l] === hd[m] && hi[l] < hi[m]))) m = l;
          if (r < hd.length && (hd[r] < hd[m] || (hd[r] === hd[m] && hi[r] < hi[m]))) m = r;
          if (m === k) break;
          [hd[m], hd[k]] = [hd[k], hd[m]]; [hi[m], hi[k]] = [hi[k], hi[m]]; k = m;
        }
      }
      return [d, i];
    };
    if (goal < 0 || goal >= n || cost[goal] === 0) return { dist, next, goal };
    dist[goal] = 0; push(0, goal);
    while (hd.length) {
      const [d, i] = pop();
      if (d !== dist[i]) continue;
      const x = i % w, y = (i / w) | 0;
      for (const [dx, dy, step] of DIRS) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (cost[j] === 0) continue;
        if (dx && dy && (cost[y * w + nx] === 0 || cost[ny * w + x] === 0)) continue; // no corner cutting
        // moving j -> i costs the terrain of the tile being entered (i)
        const nd = d + ((step * cost[i]) / 10 | 0);
        if (nd < dist[j]) { dist[j] = nd; next[j] = i; push(nd, j); }
      }
    }
    return { dist, next, goal };
  }

  // Point a little ahead along the field from (x, y); null when the goal is unreachable.
  steer(field, x, y) {
    const { w } = this.map;
    const i = Math.floor(y) * w + Math.floor(x);
    if (i === field.goal) return { x: (field.goal % w) + 0.5, y: Math.floor(field.goal / w) + 0.5 };
    let j = field.next[i];
    if (j < 0) return null;
    const k = field.next[j];
    if (k >= 0 && k !== field.goal) j = k;       // look two tiles ahead for smoother paths
    return { x: (j % w) + 0.5, y: Math.floor(j / w) + 0.5 };
  }
}
