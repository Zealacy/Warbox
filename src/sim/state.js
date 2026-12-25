// Game state creation, serialization and checksums.
// The map is regenerated from its options on load, so saves stay small. A custom map's options hold its whole code.
import { makeRng, warm } from '../core/rng.js';
import { hashNumbers } from '../core/util.js';
import { generateMap } from './mapgen.js';
import { Pathing } from './pathing.js';
import { rebuildIndex } from './units.js';
import { NATION_SLOTS, AGES, AGE_PERKS, DOCTRINE, ROLES } from '../config.js';

export const STATE_VERSION = 7;

// `built`: a map that is ready already (the map maker's preview); otherwise it is made from its options.
export function blankState({ seed, map: mapOpts, mode, settings, built = null }) {
  const map = built || generateMap(mapOpts);
  const state = {
    version: STATE_VERSION, mode, seed: String(seed), mapOpts,
    tick: 0, rng: warm(makeRng(String(seed) + '/sim')), nextId: 1,
    war: new Array(NATION_SLOTS * NATION_SLOTS).fill(0),
    nations: [{ id: 0, name: 'Bandits', color: 0, team: 0, alive: true, age: 0, doctrines: [], res: { food: 0, wood: 0, gold: 0 }, ai: null, stats: {} }],
    regions: map.regions.map(M => ({
      id: M.id, owner: 0, level: 1, grow: 0, buildings: [], build: null, claim: null,
      capture: null, hp: 0, mhp: 0, capital: false, camp: M.camp, towerCd: 0, militiaCd: 0, fight: -9999, queue: [],
    })),
    squads: [], soldiers: [], projectiles: [],
    settings: { ...settings }, terrVer: 0, winner: -1, over: false, feed: [], dom: null, totalWar: false,
  };
  attach(state, map);
  return state;
}

export function attach(state, map) {
  state.map = map;
  if (map.code) state.mapOpts = { custom: map.code, size: map.size, type: map.type, symmetry: map.symmetry, players: map.players };
  state.path = new Pathing(map);
  state.events = [];
  rebuildIndex(state);
  return state;
}

const SKIP = new Set(['map', 'path', 'events']);
export function serialize(state) {
  return JSON.stringify(state, (k, v) => (SKIP.has(k) || (k.length && k[0] === '_')) ? undefined : v);
}
export function deserialize(str) {
  const s = migrate(JSON.parse(str));
  if (s.version !== STATE_VERSION) throw new Error('This save is from a different version of Warbox.');
  return attach(s, generateMap(s.mapOpts));
}

// Bring a save from an earlier version up to date.
function migrate(s) {
  if (s.version === 2) {   // v3: soldiers track their progress and detours
    for (const u of s.soldiers) { u.ms = u.ms || 0; u.stk = u.stk || 0; u.prg = u.prg || 0; u.det = u.det || 0; }
    // ... and the war table has room for 8 nations (rows of 16 instead of 8)
    const war = new Array(NATION_SLOTS * NATION_SLOTS).fill(0);
    for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) war[a * NATION_SLOTS + b] = s.war[a * 8 + b] || 0;
    s.war = war;
    s.version = 3;
  }
  if (s.version === 3) {   // v4: a region may hold several buildings
    for (const R of s.regions) { R.buildings = R.building ? [R.building] : []; delete R.building; }
    s.version = 4;
  }
  if (s.version === 4) {   // v5 (2.9): smaller stat steps between ages, bigger squads and stronger walls from the Gunpowder Age
    const OLD_STAT = [1, 1.5, 2.2, 3.2], OLD_BLITZ = 1.25;
    const age = n => (s.nations[n] ? s.nations[n].age : 0), docs = n => (s.nations[n] && s.nations[n].doctrines) || [];
    for (const u of s.soldiers) {
      let r = AGES[age(u.n)].stat / OLD_STAT[age(u.n)];
      if (u.role === 'shock' && docs(u.n).includes('blitz')) r *= DOCTRINE.blitz.hp / OLD_BLITZ;
      u.hp *= r; u.mhp *= r;
    }
    for (const R of s.regions) if (R.mhp > 0) { const a = age(R.owner), r = AGES[a].stat * AGE_PERKS.walls[a] / OLD_STAT[a]; R.hp *= r; R.mhp *= r; }
    for (const q of s.squads) if (!q.militia && !q.bandit && (q.role === 'line' || q.role === 'ranged') && q.size === ROLES[q.role].size) q.size += AGE_PERKS.squadExtra[age(q.n)];
    s.version = 5;
  }
  if (s.version === 5) s.version = 6;   // v6 (2.16): warships and blockades; nothing in an older save to change
  if (s.version === 6) s.version = 7;   // v7 (2.18): aircraft; likewise
  for (const u of s.soldiers) { u.stc = u.stc || 0; u.gh = u.gh || 0; }   // 2.5.1: soldiers can slip through friendly troops
  for (const q of s.squads) { q.hitT = q.hitT ?? -999; q.fT = q.fT || 0; q.calm = q.calm || 0; q.foe = q.foe ?? -1; }   // 2.5.1: squads never stand in a fight for ever
  return s;
}

// A compact fingerprint of everything that matters; equal on every machine that ran the same commands.
export function checksum(state) {
  const a = [state.tick, ...state.rng, state.nextId];
  for (const N of state.nations) a.push(N.res.food, N.res.wood, N.res.gold, N.age, N.alive ? 1 : 0);
  for (const R of state.regions) a.push(R.owner, R.level, R.hp, R.capture ? R.capture.prog : 0, R.blk ? R.blk.by : 0);
  for (const sq of state.squads) a.push(sq.id, sq.x, sq.y);
  for (const s of state.soldiers) a.push(s.id, s.x, s.y, s.hp);
  for (const p of state.projectiles) a.push(p.id, p.t);
  return hashNumbers(a);
}
