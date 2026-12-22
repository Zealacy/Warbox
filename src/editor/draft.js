// A map being made: everything the map maker can do to it, with undo. No drawing and no page here, so tests can drive it.
// The map (see sim/mapcode.js) is legal after every step, so it can be saved at any moment. On a mirrored map each change is made on
// every side at once.
import { T, MOVE_COST, MAP_SIZES, NATION_COLORS } from '../config.js';
import { lattice } from '../core/rng.js';
import { buildMap, newNation } from '../sim/custommap.js';
import { MAP_LIMITS, NAME_COUNT, groupSize, isEdge, mirrorTown, townName } from '../sim/mapcode.js';
import { mirrorsOf } from '../sim/regions.js';

export const BRUSHES = { land: T.PLAINS, sea: T.WATER, hills: T.HILLS, mountain: T.MOUNTAIN, forest: T.FOREST, river: T.WATER };
export const SIZES = [1, 3, 5, 9];        // brush widths in tiles
export const RIVERS = [1, 2, 3];          // river widths in tiles
const GAP = 4;                            // towns stand at least this many tiles apart
const SPREAD = 7.5;                       // and about this far apart when a whole land is filled with them
const STEPS = 200;                        // undo steps kept
const BEACH = 0.72;                       // how much of a coast is sand, as on generated maps

const copy = m => ({ ...m, tiles: m.tiles.slice(), towns: m.towns.map(t => ({ ...t })), nations: m.nations.map(N => ({ ...N })), rules: { ...m.rules, army: [...m.rules.army] } });
const plain = m => JSON.stringify([m.sym, m.name, m.intro, m.towns, m.nations, m.rules]);
const same = (a, b) => a.tiles.every((t, i) => t === b.tiles[i]) && plain(a) === plain(b);

export class Draft {
  constructor(m) {
    this.m = copy(m); this.w = MAP_SIZES[m.size].w; this.h = MAP_SIZES[m.size].h;
    this.past = []; this.future = []; this.before = null;
    this.version = 0;   // goes up with every change
  }
  snapshot() { return copy(this.m); }

  // ------------------------------------------------ undo: everything between begin() and end() is one step
  begin() { if (!this.before) this.before = copy(this.m); }
  end() {
    const was = this.before; this.before = null;
    if (!was || same(was, this.m)) return false;
    this.past.push(was); if (this.past.length > STEPS) this.past.shift();
    this.future = []; return true;
  }
  cancel() { if (this.before) { this.m = this.before; this.before = null; this.version++; } }
  undo() { return this.step(this.past, this.future); }
  redo() { return this.step(this.future, this.past); }
  step(from, to) { this.end(); if (!from.length) return false; to.push(copy(this.m)); this.m = from.pop(); this.version++; return true; }
  // One whole step at a time. `f` returns a reason when it cannot be done, and then nothing changes.
  act(f) { this.begin(); const why = f(); if (why) { this.cancel(); return why; } this.end(); return ''; }

  mirrors(i) { return mirrorsOf(i, this.w, this.h, this.m.sym); }
  orbit(i) { return [i, ...this.mirrors(i)]; }
  inside(x, y) { return x > 0 && y > 0 && x < this.w - 1 && y < this.h - 1; }

  // ------------------------------------------------ painting
  // Sets tiles to one kind of ground, on every side, and brings the beaches and the towns in line.
  lay(list, t) {
    const { m, w, h } = this, done = [];
    for (const i of list) {
      if (isEdge(i, w, h)) continue;
      for (const j of this.orbit(i)) { const was = m.tiles[j]; if (was === t || (t === T.PLAINS && was === T.SAND)) continue; m.tiles[j] = t; done.push(j); }
    }
    if (!done.length) return false;
    this.beaches(done);
    if (MOVE_COST[t] === 0) m.towns = m.towns.filter(o => MOVE_COST[m.tiles[o.i]] > 0);
    this.version++; return true;
  }
  // Open land beside water turns to sand here and there, and back to grass when the water goes.
  beaches(around) {
    const { m, w, h } = this, near = new Set();
    for (const i of around) for (const j of [i, i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < w * h && !isEdge(j, w, h)) near.add(j);
    for (const i of near) {
      if (m.tiles[i] !== T.PLAINS && m.tiles[i] !== T.SAND) continue;
      const wet = m.tiles[i - 1] <= T.WATER || m.tiles[i + 1] <= T.WATER || m.tiles[i - w] <= T.WATER || m.tiles[i + w] <= T.WATER;
      const c = Math.min(...this.orbit(i)), t = wet && lattice(77, c % w, Math.floor(c / w)) < BEACH ? T.SAND : T.PLAINS;
      for (const j of this.orbit(i)) m.tiles[j] = t;
    }
  }
  // The tiles a brush covers on its way from one tile to another. A river runs side to side, so boats can follow it, and
  // flows round towns.
  strokeTiles(kind, x0, y0, x1, y1, size) {
    const river = kind === 'river', r = size / 2, list = new Set();
    const town = river ? new Set(this.m.towns.map(o => o.i)) : null;
    const put = (x, y) => { if (this.inside(x, y) && !(town && town.has(y * this.w + x))) list.add(y * this.w + x); };
    const stamp = (x, y) => {
      if (river) { for (let b = 0; b < size; b++) for (let a = 0; a < size; a++) put(x + a - (size > 2 ? 1 : 0), y + b - (size > 2 ? 1 : 0)); return; }
      const k = Math.floor(r); for (let b = -k; b <= k; b++) for (let a = -k; a <= k; a++) if (a * a + b * b <= r * r) put(x + a, y + b);
    };
    let x = x0, y = y0; const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = Math.sign(x1 - x0), sy = Math.sign(y1 - y0);
    stamp(x, y);
    for (let a = 0, b = 0; a < dx || b < dy;) { if (b >= dy || (a < dx && (a + 0.5) * dy <= (b + 0.5) * dx)) { x += sx; a++; } else { y += sy; b++; } stamp(x, y); }
    return list;
  }
  paint(kind, x0, y0, x1, y1, size) { return this.lay(this.strokeTiles(kind, x0, y0, x1, y1, size), BRUSHES[kind]); }
  // Fills the whole stretch of the same ground around a tile.
  fill(kind, i) {
    const kindOf = j => this.m.tiles[j] === T.SAND ? T.PLAINS : this.m.tiles[j], from = kindOf(i);
    if (isEdge(i, this.w, this.h) || from === BRUSHES[kind]) return false;
    return this.lay(this.stretch(i, j => kindOf(j) === from), BRUSHES[kind]);
  }
  stretch(i, ok) {
    const { w, h } = this, seen = new Set([i]), st = [i];
    while (st.length) { const k = st.pop(); for (const j of [k - 1, k + 1, k - w, k + w]) if (!isEdge(j, w, h) && !seen.has(j) && ok(j)) { seen.add(j); st.push(j); } }
    return seen;
  }

  // ------------------------------------------------ towns
  townAt(i) { return this.m.towns.find(t => t.i === i) || null; }
  // The town nearest a point, within `far` tiles.
  townNear(x, y, far) {
    let best = null, bd = far * far;
    for (const t of this.m.towns) { const dx = t.i % this.w + 0.5 - x, dy = Math.floor(t.i / this.w) + 0.5 - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = t; } }
    return best;
  }
  apart(i, j) { return ((i % this.w) - (j % this.w)) ** 2 + (Math.floor(i / this.w) - Math.floor(j / this.w)) ** 2; }
  // Why no town can stand on tile i, or ''. The towns in `moving` don't count.
  blocked(i, moving = []) {
    const t = this.m.tiles[i], all = this.orbit(i);
    if (i < 0 || isEdge(i, this.w, this.h) || t <= T.WATER) return 'Towns need land.';
    if (t === T.MOUNTAIN) return 'Towns can\'t stand on a mountain.';
    if (all.some((a, k) => all.some((b, l) => l > k && this.apart(a, b) < GAP * GAP))) return 'Too close to its mirror.';
    const near = this.m.towns.find(o => !moving.includes(o.i) && this.apart(o.i, i) < GAP * GAP);
    return near ? `Too close to ${townName(near.nm)}.` : '';
  }
  // Writes a town and its mirrors. Names and capitals follow from the first tile of the set, as the map code expects.
  put(t) {
    const all = this.orbit(t.i), first = Math.min(...all), op = all.indexOf(first), at = this.orbit(first);
    const lead = { ...t, i: first, cap: t.cap ? ((t.cap - 1) ^ op) + 1 : 0 };
    this.m.towns = this.m.towns.filter(o => !all.includes(o.i));
    this.m.towns.push(lead, ...at.slice(1).map((i, k) => mirrorTown(lead, i, k + 1)));
    this.m.towns.sort((a, b) => a.i - b.i); this.version++;
  }
  freeName() {
    const used = new Set(this.m.towns.map(t => t.nm)); let nm = Math.floor(Math.random() * NAME_COUNT);
    while (used.has(nm)) nm = (nm + 1) % NAME_COUNT;
    return nm;
  }
  addTown(i, more = {}) {
    const why = this.blocked(i); if (why) return why;
    if (this.m.towns.length + groupSize(this.m.sym) > MAP_LIMITS.towns) return `A map can have ${MAP_LIMITS.towns} towns at most.`;
    this.put({ i, res: '', rich: false, slots: 1, camp: false, archers: false, cap: 0, nm: this.freeName(), ...more });
    return '';
  }
  moveTown(from, to) {
    if (from === to) return '';
    const t = this.townAt(from), was = this.orbit(from), why = this.blocked(to, was); if (!t || why) return why || 'gone';
    const lead = this.townAt(Math.min(...was));
    this.m.towns = this.m.towns.filter(o => !was.includes(o.i));
    this.put({ ...t, i: to, nm: lead.nm }); return '';
  }
  removeTown(i) { const all = this.orbit(i); this.m.towns = this.m.towns.filter(t => !all.includes(t.i)); this.version++; return ''; }
  changeTown(i, change) {
    const t = this.townAt(i); if (!t) return 'gone';
    if (change.cap) this.clearCapital(change.cap);
    const o = { ...t, nm: this.townAt(Math.min(...this.orbit(i))).nm, ...change };
    if (o.cap) { o.camp = false; } if (!o.camp) o.archers = false;
    this.put(o); return '';
  }
  renameTown(i) { return this.changeTown(i, { nm: this.freeName() }); }
  // Towns all over the land around a tile, evenly spread, keeping those already there.
  scatter(i) {
    if (isEdge(i, this.w, this.h) || !MOVE_COST[this.m.tiles[i]]) return 'Towns need land.';
    const land = [...this.stretch(i, j => MOVE_COST[this.m.tiles[j]] > 0)].sort((a, b) => a - b);
    const far = new Float64Array(this.w * this.h).fill(Infinity);   // squared distance to the nearest town, or to the tile's own mirrors
    const wall = j => [j - 1, j + 1, j - this.w, j + this.w].filter(k => !MOVE_COST[this.m.tiles[k]]).length;   // towns keep off the very edge of the land
    for (const j of land) for (const o of this.mirrors(j)) far[j] = Math.min(far[j], this.apart(j, o));
    const seen = o => { const x = o % this.w, y = Math.floor(o / this.w); for (const j of land) { const dx = j % this.w - x, dy = Math.floor(j / this.w) - y; far[j] = Math.min(far[j], dx * dx + dy * dy); } };
    for (const t of this.m.towns) seen(t.i);
    if (!this.m.towns.length) {   // the first one goes near the middle, where it fits
      const mid = f => land.reduce((sum, j) => sum + f(j), 0) / land.length, x = mid(j => j % this.w), y = mid(j => Math.floor(j / this.w)), off = j => (j % this.w - x) ** 2 + (Math.floor(j / this.w) - y) ** 2;
      const spot = land.sort((a, b) => off(a) - off(b) || a - b).find(j => !this.blocked(j)); if (spot === undefined) return 'There is no room for a town.';
      this.addTown(spot); for (const j of this.orbit(spot)) seen(j);
    }
    const edge = new Map(land.map(j => [j, wall(j) * 12]).filter(e => e[1])); for (const [j, c] of edge) far[j] -= c;
    for (let added = 0; ; added++) {   // each next one where there is most room
      let best = -1, bd = SPREAD * SPREAD;
      for (const j of land) if (far[j] > bd) { bd = far[j]; best = j; }
      const why = best < 0 ? 'There is no room for more towns.' : this.addTown(best);
      if (why) return added || this.m.towns.length === groupSize(this.m.sym) ? '' : why;
      for (const j of this.orbit(best)) seen(j);
    }
  }

  // ------------------------------------------------ nations and capitals
  capitalOf(k) { return this.m.towns.find(t => t.cap === k) || null; }
  // Takes the capital of nation k, and of the nations it mirrors, off the map; the towns stay.
  clearCapital(k) { const set = Math.floor((k - 1) / groupSize(this.m.sym)); for (const t of this.m.towns) if (t.cap && Math.floor((t.cap - 1) / groupSize(this.m.sym)) === set) t.cap = 0; }
  // Makes the town on tile i, new or already there, the capital of nation k.
  setCapital(i, k) {
    const t = this.townAt(i);
    if (!t) { const why = this.blocked(i); if (why) return why; this.clearCapital(k); return this.addTown(i, { cap: k }); }
    if (t.cap === k) return '';
    if (t.cap) this.clearCapital(t.cap);
    return this.changeTown(i, { cap: k });
  }
  setNations(count) {
    const m = this.m, gs = groupSize(m.sym);
    count = Math.max(Math.max(2, gs), Math.min(MAP_LIMITS.nations, Math.round(count / gs) * gs));
    while (m.nations.length > count) { m.nations.pop(); for (const t of m.towns) if (t.cap > m.nations.length) t.cap = 0; }
    const from = m.nations.length;
    while (m.nations.length < count) m.nations.push(this.nation(m.nations.length));
    for (let k = from; k < count; k += gs) this.findCapital(k + 1);
    this.version++; return '';
  }
  nation(k) { const used = this.m.nations.map(N => N.color); return newNation(k, [k + 1, ...NATION_COLORS.keys()].find(c => c > 0 && !used.includes(c))); }
  // Two nations never share a colour: taking another's colour gives it yours.
  changeNation(k, change) {
    const N = this.m.nations[k], other = change.color && this.m.nations.find(o => o !== N && o.color === change.color);
    if (other) other.color = N.color;
    Object.assign(N, change); this.version++; return '';
  }
  // A capital for nation k, as far from the others as possible: in a town with enough land, or a new town.
  findCapital(k) {
    const m = this.m, map = buildMap(this.snapshot()), caps = m.towns.filter(t => t.cap).map(t => t.i);
    const middle = Math.floor(this.h / 2) * this.w + Math.floor(this.w / 2);
    const room = i => Math.min(...(caps.length || m.sym ? caps : [middle]).map(c => this.apart(i, c)), ...this.mirrors(i).map(o => this.apart(i, o)));
    let best = -1, bd = -1;
    for (const R of map.regions) { const t = this.townAt(R.town); if (t.cap || t.camp || R.passable < 14) continue; const d = room(R.town); if (d > bd) { bd = d; best = R.town; } }
    if (best < 0) for (let i = 0; i < m.tiles.length; i++) {
      if (isEdge(i, this.w, this.h) || MOVE_COST[m.tiles[i]] === 0 || this.blocked(i)) continue;
      let open = 0; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (MOVE_COST[m.tiles[i + y * this.w + x]] > 0) open++;
      const d = room(i); if (open > 18 && d > bd) { bd = d; best = i; }
    }
    return best >= 0 ? this.setCapital(best, k) : 'There is no room for another capital.';
  }

  // ------------------------------------------------ mirror mode
  // Turning it on keeps the left half (or the top left quarter) and copies it to the rest. Every capital kept becomes a set of two
  // or four facing each other.
  setMirror(sym) {
    const { m, w, h } = this; sym = sym || null;
    if (sym === m.sym) return '';
    if (!sym) { m.sym = null; this.version++; return ''; }
    const gs = groupSize(sym), keep = i => i % w < w / 2 && (gs === 2 || Math.floor(i / w) < h / 2);
    const old = m.nations, kept = m.towns.filter(t => keep(t.i)), sets = Math.max(1, Math.floor(old.length / gs)), had = m.towns.some(t => t.cap);
    const caps = kept.filter(t => t.cap).sort((a, b) => a.cap - b.cap).slice(0, sets);
    m.sym = sym;
    for (let i = 0; i < w * h; i++) if (keep(i)) for (const j of mirrorsOf(i, w, h, sym)) m.tiles[j] = m.tiles[i];
    // the nations: each one kept, then the ones it will face, from those that lost their place
    const spare = old.filter((_, k) => !caps.some(t => t.cap === k + 1)), wanted = [];
    for (const t of caps) wanted.push(old[t.cap - 1], ...Array(gs - 1).fill(null));
    while (wanted.length < sets * gs) wanted.push(null);
    m.nations = [];
    for (const N of wanted) m.nations.push(N || spare.shift() || null);
    m.nations = m.nations.filter(Boolean); while (m.nations.length < wanted.length) m.nations.push(this.nation(m.nations.length));
    m.towns = [];
    const order = [...caps, ...kept.filter(t => !caps.includes(t))];
    for (const t of order) if (!this.blocked(t.i) && m.towns.length + gs <= MAP_LIMITS.towns) this.put({ ...t, cap: caps.includes(t) ? caps.indexOf(t) * gs + 1 : 0 });
    this.beaches([...m.tiles.keys()].filter(i => Math.abs(i % w + 0.5 - w / 2) < 1 || Math.abs(Math.floor(i / w) + 0.5 - h / 2) < 1));   // the seam
    if (had) for (let k = 1; k <= m.nations.length; k += gs) if (!this.capitalOf(k)) this.findCapital(k);
    this.version++; return '';
  }
}
