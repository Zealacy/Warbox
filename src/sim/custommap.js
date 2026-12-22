// Turns a custom map (see mapcode.js) into the same kind of map the generator makes, with the generator's own rules for
// borders, neighbours, mirrors and the sea. Borders grow outwards from the towns, so nobody draws them.
import { T, MOVE_COST, MAP_SIZES } from '../config.js';
import { decodeMap, encodeMap, townName, mirrorTown, DEFAULT_RULES, groupSize, isEdge, NAME_COUNT } from './mapcode.js';
import { PREFIX, SUFFIX, mirrorsOf, growRegions, mirrorLabels, landNeighbours, terrainType, seaData } from './regions.js';
import { hashNumbers } from '../core/util.js';
import { hashString } from '../core/rng.js';

// The finished map for a map code. Throws a MapError with the reason when the code is refused.
export function customMap(code) { return Object.assign(buildMap(decodeMap(code)), { code }); }

export function buildMap(m) {
  const { w, h } = MAP_SIZES[m.size], n = w * h, tiles = m.tiles, passable = i => MOVE_COST[tiles[i]] > 0;
  // one region per town, listed in mirror groups (see mirrorLabels)
  const at = new Map(m.towns.map(t => [t.i, t])), order = [];
  for (const t of [...m.towns].sort((a, b) => a.i - b.i)) {
    const ms = mirrorsOf(t.i, w, h, m.sym); if (ms.some(j => j < t.i)) continue;
    order.push(t, ...ms.map(j => at.get(j)));
  }
  const region = new Int16Array(n).fill(-1);
  order.forEach((t, k) => { region[t.i] = k; });
  growRegions(region, order.map(t => t.i), passable, w, h);   // first over ground its people can walk
  mirrorLabels(region, m.sym, w, h);
  const walked = i => region[i] >= 0 && passable(i), adj = landNeighbours(region, order.length, walked, w, h);
  const reach = Int16Array.from(region);
  // then into the mountains, and the valleys they wall off. An island without a town belongs to nobody.
  const known = []; for (let i = 0; i < n; i++) if (region[i] >= 0) known.push(i);
  growRegions(region, known, i => tiles[i] > T.WATER, w, h);
  mirrorLabels(region, m.sym, w, h);

  const regions = order.map((t, id) => ({ id, tiles: 0, passable: 0, forest: 0, hills: 0, mountain: 0, open: 0, town: t.i, cx: t.i % w + 0.5, cy: Math.floor(t.i / w) + 0.5,
    type: 'food', adj: adj[id], name: townName(t.nm), rich: t.rich, camp: t.camp, campArchers: t.archers, slots: t.slots, mirror: [] }));
  for (let i = 0; i < n; i++) {
    if (region[i] < 0) continue;
    const R = regions[region[i]], t = tiles[i]; R.tiles++;
    if (t === T.MOUNTAIN) R.mountain++; else { R.passable++; if (t === T.FOREST) R.forest++; else if (t === T.HILLS) R.hills++; else R.open++; }
  }
  order.forEach((t, id) => { const R = regions[id]; R.type = t.res || terrainType(R); R.mirror = mirrorsOf(t.i, w, h, m.sym).map(j => region[j]); });
  const sea = seaData(tiles, reach, regions, w, h, m.sym);
  const starts = m.nations.map((_, k) => order.findIndex(t => t.cap === k + 1));
  // the AI plays differently when it must sail to reach a rival
  const isles = new Set(starts.filter(s => s >= 0).map(s => regions[s].island));
  const cost = new Uint8Array(n); for (let i = 0; i < n; i++) cost[i] = MOVE_COST[tiles[i]];
  return { w, h, seed: 'custom', size: m.size, type: isles.size > 1 ? 'islands' : 'continent', symmetry: m.sym, players: m.nations.length, tiles, region, cost, sea, regions, starts,
    name: m.name, intro: m.intro, rules: m.rules, nations: m.nations, code: '' };
}

// A number for everything the simulation reads from a built map. Players in a room compare it before a match starts.
export function mapPrint(map) {
  const word = v => typeof v === 'string' ? hashString(v) % 1e6 : v;
  const a = [map.w, map.h, ...map.starts, word(map.type), ...Object.values(map.rules).flat().map(word)];
  for (const N of map.nations) a.push(N.color, word(N.who), word(N.hard), N.side);
  for (let i = 0; i < map.tiles.length; i++) a.push(map.tiles[i] * 1000 + map.region[i], map.sea[i]);
  for (const R of map.regions) a.push(R.town, word(R.type), R.rich ? 1 : 0, R.camp ? 1 : 0, R.campArchers ? 1 : 0, R.slots, R.pier, R.dock, R.island, ...R.adj, -1, ...R.seaAdj, -1);
  return hashNumbers(a);
}

// ------------------------------------------------------------ new maps
const WHO = ['warlord', 'opportunist', 'architect', 'merchant'];
export const newNation = (k, color = k + 1) => ({ color, who: WHO[k % 4], hard: 'normal', side: 0 });
const NAMELESS = 'Untitled map';

// An empty map of one kind of ground: T.WATER, or T.PLAINS with sea around the edge.
export function blankMap(size, sym, ground, nations = Math.max(2, groupSize(sym))) {
  const { w, h } = MAP_SIZES[size], tiles = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) tiles[i] = isEdge(i, w, h) ? T.WATER : ground;
  return { size, sym: sym || null, name: NAMELESS, intro: '', tiles, towns: [], nations: Array.from({ length: nations }, (_, k) => newNation(k)), rules: DEFAULT_RULES(size) };
}

// A generated map, ready to change.
export function fromGenerated(g, name = '') {
  const m = blankMap(g.size, g.symmetry, T.WATER, g.starts.length);
  m.name = name || NAMELESS;
  for (let i = 0; i < g.tiles.length; i++) m.tiles[i] = isEdge(i, g.w, g.h) ? T.WATER : Math.max(T.WATER, g.tiles[i]);
  const full = R => { const k = PREFIX.findIndex(p => R.name.startsWith(p) && SUFFIX.includes(R.name.slice(p.length))); return k * SUFFIX.length + SUFFIX.indexOf(R.name.slice(PREFIX[k].length)); };
  for (const R of g.regions) {
    const ms = mirrorsOf(R.town, g.w, g.h, m.sym); if (ms.some(j => j < R.town)) continue;
    const t = { i: R.town, res: R.type, rich: R.rich, slots: R.slots, camp: R.camp, archers: R.camp && R.campArchers, cap: g.starts.indexOf(R.id) + 1, nm: full(R) % NAME_COUNT };
    m.towns.push(t, ...ms.map((j, k) => mirrorTown(t, j, k + 1)));
  }
  m.towns.sort((a, b) => a.i - b.i);
  return m;
}
