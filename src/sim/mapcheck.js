// What is wrong with a custom map, in plain words. A `bad` problem stops the map from being played; the rest are advice.
// Each problem has the tile to look at, or -1 when there is no single place; one without a capital names the nation.
import { MOVE_COST, T, NATION_COLORS } from '../config.js';
import { buildMap } from './custommap.js';

const ROOM = 10;        // walkable tiles a capital's region needs, as for a generated start
const SHOWN = 8;        // the list stays short; the worst come first

// Numbers each stretch of tiles that `ok` lets through and that joins side to side.
function stretches(w, h, ok) {
  const n = w * h, id = new Int32Array(n).fill(-1), size = [];
  for (let s = 0; s < n; s++) {
    if (id[s] >= 0 || !ok(s)) continue;
    const k = size.length, st = [s]; let c = 0; id[s] = k;
    while (st.length) {
      const i = st.pop(), x = i % w; c++;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && id[j] < 0 && ok(j)) { id[j] = k; st.push(j); }
    }
    size.push(c);
  }
  return { id, size };
}

// Who can get to whom. Troops walk anywhere on their own stretch of land. From a harbour, which stands at a region's
// pier, they sail to any beach on the same water, and can build the next harbour there.
export function routes(map) {
  const { w, h, tiles, sea, regions } = map, open = i => MOVE_COST[tiles[i]] > 0;
  const land = stretches(w, h, open), water = stretches(w, h, i => sea[i] > 0);
  const beaches = land.size.map(() => new Set()), ports = land.size.map(() => new Set()), wet = land.size.map(() => false);
  for (let i = w; i < w * h - w; i++) if (open(i)) for (const j of [i - 1, i + 1, i - w, i + w]) {
    if (tiles[j] > T.WATER) continue;
    wet[land.id[i]] = true; if (sea[j]) beaches[land.id[i]].add(water.id[j]);
  }
  for (const R of regions) if (R.dock >= 0) ports[land.id[R.town]].add(water.id[R.dock]);
  const from = start => {
    const seen = new Set([start]), st = [start];
    while (st.length) { const a = st.pop(); for (let b = 0; b < land.size.length; b++) if (!seen.has(b) && [...ports[a]].some(s => beaches[b].has(s))) { seen.add(b); st.push(b); } }
    return seen;
  };
  return { land, beaches, ports, wet, from };
}

export function mapProblems(m, map = buildMap(m)) {
  const bad = [], tips = [], { w, regions, starts } = map;
  const name = k => NATION_COLORS[m.nations[k].color].name, first = R => R.mirror.every(o => o > R.id);
  const say = (list, text, i = -1, nation = 0) => list.push({ bad: list === bad, text, i, nation });

  starts.forEach((s, k) => { if (s < 0) say(bad, `${name(k)} has no capital.`, -1, k + 1); });
  const placed = starts.map((s, k) => ({ k, R: regions[s] })).filter(c => c.R);
  for (const { k, R } of placed) if (R.passable < ROOM) say(bad, `${name(k)}'s capital has too little land.`, R.town);

  // every capital must be within reach of a rival, on foot or by sea
  const way = routes(map), part = R => way.land.id[R.town], reach = new Map(placed.map(c => [c.k, way.from(part(c.R))]));
  if (placed.length > 1) {
    const stuck = new Set();
    for (const { k, R } of placed) {
      if (placed.some(o => o.k !== k && reach.get(o.k).has(part(R)))) continue;
      stuck.add(k); const p = part(R);
      say(bad, `${name(k)}'s capital can't be reached: ${!way.wet[p] ? 'mountains close it in' : !way.beaches[p].size ? 'the water around it is too small for boats' : 'no rival has a place for a harbour on its sea'}.`, R.town);
    }
    for (const { k, R } of placed) {
      if (stuck.has(k)) continue;
      const cut = placed.filter(o => o.k !== k && !reach.get(k).has(part(o.R)));
      if (cut.length === placed.length - 1) say(bad, `${name(k)} can't get out: its land has no place for a harbour.`, R.town);
      else for (const o of cut) if (!stuck.has(o.k)) say(bad, `${name(k)} can't reach ${name(o.k)}.`, R.town);
    }
  }

  // advice
  const all = new Set(); for (const s of reach.values()) for (const p of s) all.add(p);
  if (placed.length) for (const R of regions) if (first(R) && !all.has(part(R))) say(tips, `Nobody can reach ${R.name}.`, R.town);
  for (const a of placed) for (const b of placed) if (a.k < b.k && a.R.adj.includes(b.R.id) && !(onlineMode(m) === '2v2' && (b.k - a.k) % 2 === 0)) say(tips, `${name(a.k)} and ${name(b.k)} start side by side.`, a.R.town);
  for (const { k, R } of placed) { const C = regions.find(o => o.camp && (o.cx - R.cx) ** 2 + (o.cy - R.cy) ** 2 < 64); if (C) say(tips, `Bandits camp very close to ${name(k)}'s capital.`, C.town); }
  for (const R of regions) if (first(R) && R.passable < 6 && !starts.includes(R.id)) say(tips, `${R.name} has almost no land.`, R.town);
  // ground no town can use: boats could land there, but nobody can own it
  const lone = way.land.size.map((c, p) => ({ p, c })).filter(l => l.c >= 12);
  const used = new Set(regions.map(part)), empty = lone.filter(l => !used.has(l.p)).sort((a, b) => b.c - a.c);
  if (empty.length) say(tips, empty.length === 1 ? 'Some land has no town.' : `${empty.length} stretches of land have no town.`, middle(way.land.id, empty[0].p, w));
  if (regions.length < m.nations.length * 3) say(tips, `Only ${regions.length} ${regions.length === 1 ? 'town' : 'towns'} for ${m.nations.length} nations.`);
  else for (const [type, word] of [['food', 'farmland'], ['wood', 'woodland'], ['gold', 'gold']]) if (!regions.some(R => R.type === type)) say(tips, `No region has ${word}.`);
  if (m.nations[0].side && m.nations.every(N => N.side === m.nations[0].side)) say(tips, 'Every nation starts as an ally.');
  return [...bad, ...tips].slice(0, Math.max(SHOWN, bad.length));
}
function middle(id, p, w) {
  const of = []; let x = 0, y = 0; id.forEach((v, i) => { if (v === p) { of.push(i); x += i % w; y += Math.floor(i / w); } });
  x /= of.length; y /= of.length;
  const d = i => (i % w - x) ** 2 + (Math.floor(i / w) - y) ** 2;
  return of.reduce((a, b) => d(b) < d(a) ? b : a);
}

export const playable = problems => !problems.some(p => p.bad);

// The online mode a mirrored map can host: two nations play 1v1, four play 2v2 (1 and 3 against 2 and 4).
export const onlineMode = m => !m.sym ? '' : m.nations.length === 2 ? '1v1' : m.nations.length === 4 ? '2v2' : '';
