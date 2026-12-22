// Custom maps as text. One short code holds a whole map: its terrain, towns, nations and rules. Files, links, saves,
// online rooms and the browser's storage all use this same code, so there is one reader, and it trusts nothing: every
// number is read within its limits, and a code is refused, with a reason, unless writing the map out again gives
// exactly the same code.
//
// A map in memory:
//   { size, sym, name, intro,
//     tiles: Uint8Array (config T; sea is always WATER, and the outermost ring of tiles is always sea),
//     towns: [{ i (tile), res: '' | 'food' | 'wood' | 'gold', rich, slots: 1-3, camp, archers, cap: 0 or nation 1-8, nm }],
//     nations: [{ color, who, hard, side }],
//     rules: { age, food, wood, gold, army: [line, ranged, shock, siege], goal, war } }
// `res: ''` means the terrain decides. `nm` picks a name from regions.js. `side`: nations on the same side (1-4) start
// as allies; 0 stands alone. `war` is Total War in minutes, 0 for never.
import { T, MAP_SIZES, NATION_COLORS, PERSONALITIES, DIFFICULTY, AGES, START_RES, TOTAL_WAR } from '../config.js';
import { hashString } from '../core/rng.js';
import { PREFIX, SUFFIX, mirrorsOf } from './regions.js';

export const MAP_LIMITS = { name: 32, intro: 200, towns: 140, nations: 8, sides: 4, res: 5000, resStep: 10, squads: 4, war: 60, code: 16000 };
export const GOALS = ['conquest', 'domination', 'endless'];
export const SYMS = [null, 'rot180', 'mirror4'];
export const NAME_COUNT = PREFIX.length * SUFFIX.length;
export const townName = nm => PREFIX[Math.floor(nm / SUFFIX.length)] + SUFFIX[nm % SUFFIX.length];
// the 1v1 and 2v2 sizes get Total War as early as built-in online matches do
export const DEFAULT_RULES = size => ({ age: 0, food: START_RES.food, wood: START_RES.wood, gold: START_RES.gold, army: [1, 1, 0, 0], goal: 'conquest', war: (size === 'duel' || size === 'teams' ? TOTAL_WAR.multiplayerAt : TOTAL_WAR.singleplayerAt) / 60 });

const SIZES = ['small', 'medium', 'large', 'huge', 'duel', 'teams'];   // the numbers in the code: add new ones at the end
const WHO = ['warlord', 'architect', 'merchant', 'opportunist'], HARD = ['easy', 'normal', 'hard'], RES = ['', 'food', 'wood', 'gold'];
const TILES = [T.WATER, T.SAND, T.PLAINS, T.FOREST, T.HILLS, T.MOUNTAIN];
const PREFIX_TEXT = 'WBM1-';

// A map that cannot be used. The message is shown to the player as it is.
export class MapError extends Error {}
const refuse = why => { throw new MapError(why); };
const DAMAGED = 'This map code is damaged. Copy the whole code and try again.';

export const groupSize = sym => sym === 'mirror4' ? 4 : sym === 'rot180' ? 2 : 1;
export const isEdge = (i, w, h) => { const x = i % w; return x === 0 || x === w - 1 || i < w || i >= w * (h - 1); };

// Text a player typed, made safe to keep: one line, no control, direction or invisible characters, cut to `max`.
export function cleanText(s, max) {
  const t = String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').replace(/[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Cn}\p{Zl}\p{Zp}]/gu, '').trim();
  return Array.from(t).slice(0, max).join('').trim();
}

// ------------------------------------------------------------ the bit packer
// An adaptive binary range coder (the kind LZMA uses): whole numbers only, so it packs the same on every machine.
class Packer {
  constructor() { this.low = 0; this.range = 0xffffffff; this.cache = 0; this.held = 1; this.out = []; }
  shift() {
    if (this.low < 0xff000000 || this.low > 0xffffffff) {
      const carry = this.low > 0xffffffff ? 1 : 0;
      let c = this.cache;
      do { this.out.push((c + carry) & 255); c = 255; } while (--this.held);
      this.cache = Math.floor(this.low / 0x1000000) & 255;
    }
    this.held++;
    this.low = (this.low % 0x1000000) * 256;
  }
  bit(p, k, b) {
    const bound = (this.range >>> 11) * p[k];
    if (b) { this.low += bound; this.range -= bound; p[k] -= p[k] >> 4; } else { this.range = bound; p[k] += (2048 - p[k]) >> 4; }
    while (this.range < 0x1000000) { this.range = this.range * 256; this.shift(); }
  }
  val(v, n) {   // a whole number from 0 to n - 1, every one as likely
    if (!(Number.isInteger(v) && v >= 0 && v < n)) refuse('One of the map\'s settings is out of range.');
    const r = Math.floor(this.range / n);
    this.low += r * v; this.range = r;
    while (this.range < 0x1000000) { this.range = this.range * 256; this.shift(); }
    return v;
  }
  tree(p, at, bits, v) { let m = 1; for (let k = bits - 1; k >= 0; k--) { const b = (v >> k) & 1; this.bit(p, at + m, b); m = m * 2 + b; } return v; }
  end() { for (let k = 0; k < 5; k++) this.shift(); const o = this.out.slice(1); while (o.length && o[o.length - 1] === 0) o.pop(); return o; }
}
class Unpacker {
  constructor(bytes) { this.b = bytes; this.k = 0; this.range = 0xffffffff; this.code = 0; for (let i = 0; i < 4; i++) this.code = this.code * 256 + this.next(); }
  next() { return this.k < this.b.length ? this.b[this.k++] : 0; }
  fill() { while (this.range < 0x1000000) { this.range = this.range * 256; this.code = this.code * 256 + this.next(); } }
  bit(p, k) {
    const bound = (this.range >>> 11) * p[k]; let b = 0;
    if (this.code < bound) { this.range = bound; p[k] += (2048 - p[k]) >> 4; } else { b = 1; this.code -= bound; this.range -= bound; p[k] -= p[k] >> 4; }
    this.fill(); return b;
  }
  val(v, n) {
    if (this.code >= this.range) refuse(DAMAGED);
    const r = Math.floor(this.range / n), got = Math.min(n - 1, Math.floor(this.code / r));
    this.code -= r * got; this.range = r; this.fill(); return got;
  }
  tree(p, at, bits) { let m = 1; for (let k = 0; k < bits; k++) m = m * 2 + this.bit(p, at + m); return m - (1 << bits); }
}
const odds = n => new Uint16Array(n).fill(1024);

// ------------------------------------------------------------ the layout
// One walk over the map both writes and reads it. When reading, the values passed in are ignored.
const bytesOf = s => Array.from(new TextEncoder().encode(s));
function text(io, s, max, what) {
  const from = s === undefined ? [] : bytesOf(s), len = io.val(from.length, max * 4 + 1), out = [];
  for (let k = 0; k < len; k++) out.push(io.val(from[k] || 0, 256));
  let t; try { t = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(new Uint8Array(out)); } catch (e) { refuse(`The map's ${what} is not readable text.`); }
  if (t !== cleanText(t, max)) refuse(`The map's ${what} is too long or has characters Warbox does not allow.`);
  return t;
}
const pick = (io, list, v) => list[io.val(v === undefined ? 0 : list.indexOf(v), list.length)];

function walk(io, src) {
  const reading = !src, m = {};
  m.size = pick(io, SIZES, src && src.size); m.sym = pick(io, SYMS, src && src.sym);
  m.name = text(io, src && src.name, MAP_LIMITS.name, 'name'); m.intro = text(io, src && src.intro, MAP_LIMITS.intro, 'intro');
  const count = io.val(reading ? 0 : src.nations.length - 2, MAP_LIMITS.nations - 1) + 2;
  m.nations = [];
  for (let k = 0; k < count; k++) {
    const N = reading ? {} : src.nations[k];
    m.nations.push({ color: io.val(N.color - 1, 8) + 1, who: pick(io, WHO, N.who), hard: pick(io, HARD, N.hard), side: io.val(N.side, MAP_LIMITS.sides + 1) });
  }
  const r = reading ? { army: [] } : src.rules, step = MAP_LIMITS.resStep, res = v => io.val(v / step, MAP_LIMITS.res / step + 1) * step;
  m.rules = { age: io.val(r.age, AGES.length), food: res(r.food), wood: res(r.wood), gold: res(r.gold), army: [0, 1, 2, 3].map(k => io.val(r.army[k], MAP_LIMITS.squads + 1)),
    goal: pick(io, GOALS, r.goal), war: io.val(r.war, MAP_LIMITS.war + 1) };

  // terrain: each tile is guessed from the tiles left of it, above it and above to the right
  const { w, h } = MAP_SIZES[m.size], n = w * h, tiles = m.tiles = new Uint8Array(n).fill(T.WATER), seen = new Uint8Array(n);
  const gs = groupSize(m.sym), first = i => mirrorsOf(i, w, h, m.sym).every(j => j > i);   // the tile that stands for its mirrors
  const p = odds(6 * 6 * 6 * 8);
  for (let i = w; i < n - w; i++) {
    if (isEdge(i, w, h) || !first(i)) continue;
    const t = io.tree(p, (seen[i - 1] * 36 + seen[i - w] * 6 + seen[i - w + 1]) * 8, 3, reading ? 0 : TILES.indexOf(src.tiles[i]));
    if (t >= TILES.length) refuse(DAMAGED);
    for (const j of [i, ...mirrorsOf(i, w, h, m.sym)]) { seen[j] = t; tiles[j] = TILES[t]; }
  }

  // towns, in tile order
  const own = reading ? [] : src.towns.filter(t => first(t.i)).sort((a, b) => a.i - b.i);
  const towns = io.val(own.length, MAP_LIMITS.towns + 1), pg = odds(16), pr = odds(4), ps = odds(4), pf = odds(4);
  m.towns = [];
  for (let k = 0, at = 0; k < towns; k++) {
    const t = reading ? {} : own[k];
    // the gap since the last town: how many bits it needs, then those bits
    const gap = reading ? 0 : t.i - at, bits = io.tree(pg, 0, 4, reading ? 0 : 32 - Math.clz32(gap));
    at += bits ? io.val(gap - (1 << (bits - 1)), 1 << (bits - 1)) + (1 << (bits - 1)) : 0;
    const res = RES[io.tree(pr, 0, 2, reading ? 0 : RES.indexOf(t.res))], slots = io.tree(ps, 0, 2, t.slots - 1) + 1;
    const rich = !!flag(io, pf, 1, t.rich), camp = !!flag(io, pf, 2, t.camp), archers = camp ? !!io.val(t.archers ? 1 : 0, 2) : false;
    const cap = flag(io, pf, 3, t.cap) ? io.val(t.cap - 1, MAP_LIMITS.nations) + 1 : 0, nm = io.val(t.nm, NAME_COUNT);
    if (reading && (at >= n || !bits || slots > 3)) refuse(DAMAGED);
    m.towns.push({ i: at, res, rich, slots, camp, archers, cap, nm });
  }
  if (reading) mirrorTowns(m, w, h);
  return m;
}
const flag = (io, p, k, v) => { const b = v ? 1 : 0, got = io.bit(p, k, b); return got === undefined ? b : got; };

// Towns are stored once per mirrored set; this adds the others.
function mirrorTowns(m, w, h) {
  if (!m.sym) return;
  const all = [];
  for (const t of m.towns) {
    if (mirrorsOf(t.i, w, h, m.sym).some(j => j <= t.i)) refuse(DAMAGED);
    all.push(t, ...mirrorsOf(t.i, w, h, m.sym).map((i, k) => mirrorTown(t, i, k + 1)));
  }
  m.towns = all.sort((a, b) => a.i - b.i);
}
// Town t's k-th mirror, on tile i. A mirrored capital belongs to another nation of the same set of two or four, so 1
// faces 2 across the middle, and on a four-way map 1 and 3 hold the west. Each mirror gets a name of its own.
export const mirrorTown = (t, i, k) => ({ ...t, i, cap: t.cap ? ((t.cap - 1) ^ k) + 1 : 0, nm: (t.nm + k * 379) % NAME_COUNT });

// ------------------------------------------------------------ rules between the parts of a map
// What the code itself cannot rule out. Returns the first thing wrong, or null.
export function mapFault(m) {
  const D = MAP_SIZES[m.size]; if (!D) return 'Unknown map size.';
  const { w, h } = D, n = w * h, gs = groupSize(m.sym);
  if (!(m.tiles instanceof Uint8Array) || m.tiles.length !== n) return 'The terrain does not fit the map size.';
  for (let i = 0; i < n; i++) if (!TILES.includes(m.tiles[i]) || (isEdge(i, w, h) && m.tiles[i] !== T.WATER)) return 'The terrain has a tile Warbox does not know.';
  if (m.nations.length < 2 || m.nations.length > MAP_LIMITS.nations) return `A map needs 2 to ${MAP_LIMITS.nations} nations.`;
  if (m.nations.length % gs) return `This mirrored map needs its nations in sets of ${gs}.`;
  if (new Set(m.nations.map(N => N.color)).size !== m.nations.length) return 'Two nations have the same colour.';
  if (m.nations.some(N => !NATION_COLORS[N.color] || N.color < 1 || !PERSONALITIES[N.who] || !DIFFICULTY[N.hard])) return 'A nation has settings Warbox does not know.';
  if (m.towns.length > MAP_LIMITS.towns) return `A map can have ${MAP_LIMITS.towns} towns at most.`;
  const at = new Map(), caps = new Set();
  for (const t of m.towns) {
    if (!(t.i >= 0 && t.i < n) || m.tiles[t.i] <= T.WATER || m.tiles[t.i] === T.MOUNTAIN) return 'A town stands in the sea or on a mountain.';
    if (at.has(t.i)) return 'Two towns stand on the same spot.';
    at.set(t.i, t);
    if (!t.cap) continue;
    if (t.cap > m.nations.length) return 'A capital belongs to a nation that is not on the map.';
    if (caps.has(t.cap)) return 'A nation has two capitals.';
    if (t.camp) return 'Bandits hold a capital.';
    caps.add(t.cap);
  }
  if (m.sym) {
    for (let i = 0; i < n; i++) for (const j of mirrorsOf(i, w, h, m.sym)) if (m.tiles[i] !== m.tiles[j]) return 'The two sides of this mirrored map differ.';
    for (const t of m.towns) {
      const ms = mirrorsOf(t.i, w, h, m.sym);
      if (ms.some(j => !at.has(j))) return 'The two sides of this mirrored map differ.';
      if (ms.some(j => j < t.i)) continue;
      for (let k = 0; k < ms.length; k++) {
        const o = at.get(ms[k]), want = mirrorTown(t, ms[k], k + 1);
        if (Object.keys(want).some(f => o[f] !== want[f])) return 'The two sides of this mirrored map differ.';
      }
    }
  }
  return null;
}

// ------------------------------------------------------------ text and back
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function toText(bytes) {
  let s = '';
  for (let k = 0; k < bytes.length; k += 3) {
    const a = bytes[k], b = bytes[k + 1], c = bytes[k + 2];
    s += B64[a >> 2] + B64[(a & 3) << 4 | (b || 0) >> 4] + (b === undefined ? '' : B64[(b & 15) << 2 | (c || 0) >> 6]) + (c === undefined ? '' : B64[c & 63]);
  }
  return s;
}
function toBytes(s) {
  const out = []; let v = 0, bits = 0;
  for (const ch of s) { v = (v << 6 | B64.indexOf(ch)) & 0xffff; bits += 6; if (bits >= 8) { bits -= 8; out.push(v >> bits & 255); } }
  return out;
}
const sum = body => { const h = hashString('warbox map ' + body); return toText([h >>> 24, h >>> 16 & 255, h >>> 8 & 255, h & 255]); };   // six characters that catch a slip in copying

export const seal = body => PREFIX_TEXT + body + sum(body);

export function encodeMap(m) {
  const fault = mapFault(m); if (fault) refuse(fault);
  const io = new Packer(); walk(io, m);
  const code = seal(toText(io.end()));
  if (code.length > MAP_LIMITS.code) refuse('This map has too much fine detail to save. Paint some larger areas.');
  return code;
}

export function decodeMap(code) {
  if (typeof code !== 'string') refuse('This is not a Warbox map.');
  if (code.length > MAP_LIMITS.code) refuse('This is too big to be a Warbox map.');
  const v = /^WBM(\d{1,4})-/.exec(code);
  if (!v) refuse('This is not a Warbox map.');
  if (v[1] !== '1') refuse('This map was made with a newer version of Warbox.');
  const rest = code.slice(PREFIX_TEXT.length), body = rest.slice(0, -6);
  if (!/^[A-Za-z0-9_-]+$/.test(rest) || body.length < 8 || sum(body) !== rest.slice(-6)) refuse(DAMAGED);
  const m = walk(new Unpacker(toBytes(body)), null);
  const fault = mapFault(m); if (fault) refuse(fault);
  if (encodeMap(m) !== code) refuse(DAMAGED);   // one map, one code: nothing extra can hide in it
  return m;
}

// The map code inside a link, a file or a pasted message, or '' when there is none.
export function findCode(textIn) {
  const s = String(textIn ?? '').slice(0, MAP_LIMITS.code * 4), at = s.search(/WBM\d{1,4}-/);
  if (at < 0) return '';
  const plain = /^WBM\d{1,4}-[A-Za-z0-9_-]*/.exec(s.slice(at))[0];
  const good = c => { try { decodeMap(c); return true; } catch (e) { return false; } };
  if (good(plain)) return plain;
  const joined = /^WBM\d{1,4}-[A-Za-z0-9_\-\s]*/.exec(s.slice(at))[0].replace(/\s+/g, '');   // a chat broke the code over several lines
  return joined.length <= MAP_LIMITS.code && good(joined) ? joined : plain;
}

// A short name for exactly this map, the same on every machine.
export const mapId = code => hashString(code).toString(36);
