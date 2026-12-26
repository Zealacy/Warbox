// Every model on the board by name, with how to make it at each level of detail (0 is the finest). The background worker
// and the game both build from this list.
import { AIR } from '../config.js';
import { finished, meshing } from './sculpt.js';
import { Kit } from './kit.js';
import { building } from './buildings.js';
import { bead, bush, button, cotton, cube, foamTree, mapPin, peak, pebbles, pencil, pine, reel, shard, tape } from './scenery.js';
import { SURFACES } from './textures.js';
import { debris, figure } from './figures.js';
import { isBuilt, vehicle } from './vehicles.js';
import { LOOSE, bit } from './bits.js';
import { sailor, ship, wake } from './ships.js';
import { aircraft } from './aircraft.js';
import { PROPS } from './props.js';
import { FILM } from '../cinema/cast.js';

export const GRAIN = [0.5, 0.95, 1.7, 3, 4.6];   // figures: size of the sculpting grid in mm, near to far
const sculpt = (kind, model, ...grains) => ({ kind, levels: grains.length, make: l => meshing(model(), grains[l]) });
const plain = (kind, ...makes) => ({ kind, levels: makes.length, make: l => makes[l]() });
const FIXED = {
  pineA: plain('BRUSH', () => pine(1500, 1), () => pine(420, 1), () => pine(130, 1), () => pine(34, 1)), pineB: plain('BRUSH', () => pine(1300, 2, 50, 15), () => pine(360, 2, 50, 15), () => pine(110, 2, 50, 15), () => pine(30, 2, 50, 15)),
  treeA: sculpt('FOAM', () => foamTree(1), 1, 2, 3.4, 6), treeB: sculpt('FOAM', () => foamTree(5), 1, 2, 3.4, 6), bush: sculpt('FOAM', () => bush(3), 1, 2, 3.4, 5), stones: sculpt('THING', () => pebbles(4), 0.8, 1.8, 3),
  peakA: plain('PAPER', () => peak(1), () => peak(1, 27, 50, 40), () => peak(1, 27, 50, 24), () => peak(1, 27, 50, 14)), peakB: plain('PAPER', () => peak(7, 24, 41), () => peak(7, 24, 41, 40), () => peak(7, 24, 41, 24), () => peak(7, 24, 41, 14)),
  pin: sculpt('PLASTIC', mapPin, 0.5, 1.4), cotton: plain('COTTON', () => cotton(2, 1.1, 1500), () => cotton(2, 2, 260), () => cotton(2, 3.2, 60)), shard: sculpt('THING', () => shard(3), 0.4, 0.9), bead: sculpt('THING', bead, 0.45, 1.1),
  pencil: sculpt('THING', pencil, 1), button: sculpt('THING', button, 0.7), cubeA: sculpt('WOOD', () => cube({ col: '#c4472f', rough: 0.4 }), 1.2), cubeB: sculpt('WOOD', () => cube({ col: '#e8dcc0', rough: 0.45 }), 1.2), reel: sculpt('WOOD', () => reel('#2f4f86'), 1), tape: plain('PAPER', () => tape(2)),
};
// The copy for views of the whole board, where a soldier is ten pixels tall: points of the simplest copy that lie within
// a few millimetres of each other, and face the same way, become one.
const SPECK = { FOAM: 9, BRUSH: 9, PAPER: 8 };
function melt(m, kind) {
  const n = m.verts, ids = new Map(), to = new Uint32Array(n), W = [], P = [], N = [], C = [], S = [], L = [];
  for (let i = 0; i < n; i++) {
    const a = i * 3, q = i * 4, nx = m.nor[a], ny = m.nor[a + 1], nz = m.nor[a + 2], size = SPECK[kind] || 4.2, X = Math.abs(nx), Y = Math.abs(ny), Z = Math.abs(nz), face = X > Y && X > Z ? (nx > 0 ? 0 : 1) : Y > Z ? (ny > 0 ? 2 : 3) : nz > 0 ? 4 : 5;
    const id = [0, 1, 2].map(k => Math.floor(m.pos[a + k] / size)).join() + face + (m.pieces ? '/' + m.srf[q + 1] : ''); let j = ids.get(id);
    if (j === undefined) { ids.set(id, j = W.length); W.push(0); P.push(0, 0, 0); N.push(0, 0, 0); C.push(0, 0, 0, 0); S.push(0, 0, 0, 0); if (m.loc) L.push(...m.loc.subarray(q, q + 4)); }
    to[i] = j; W[j]++; for (let k = 0; k < 3; k++) { P[j * 3 + k] += m.pos[a + k]; N[j * 3 + k] += m.nor[a + k]; } for (let k = 0; k < 4; k++) { C[j * 4 + k] += m.col[q + k]; S[j * 4 + k] += m.srf[q + k]; }
  }
  W.forEach((w, j) => { const l = Math.hypot(N[j * 3], N[j * 3 + 1], N[j * 3 + 2]) || 1; for (let k = 0; k < 3; k++) { P[j * 3 + k] /= w; N[j * 3 + k] /= l; } for (let k = 0; k < 4; k++) { C[j * 4 + k] /= w; S[j * 4 + k] /= w; } });
  const idx = [], seen = new Set(); for (let i = 0; i < m.idx.length; i += 3) { const a = to[m.idx[i]], b = to[m.idx[i + 1]], c = to[m.idx[i + 2]]; if (a === b || b === c || a === c) continue; const id = [a, b, c].sort((x, y) => x - y).join(); if (!seen.has(id)) { seen.add(id); idx.push(a, b, c); } }
  if (idx.length < 24) return m;
  const out = { ...m, pos: new Float32Array(P), nor: new Float32Array(N), col: new Uint8Array(C), srf: new Uint8Array(S), idx: new Uint16Array(idx), count: idx.length, verts: W.length, parts: (m.parts || []).map(p => ({ ...p, mesh: melt(p.mesh, kind) })) };
  if (m.loc) out.loc = new Float32Array(L); return out;
}
const made = new Map();
// { kind: which shader draws it, levels, make(level) }; the last level is the melted copy (mud has none)
export function recipe(key) {
  let r = made.get(key); if (r) return r;
  r = plan(key); if (r.kind !== 'CLAY') r = { ...r, levels: r.levels + 1, far: r.levels }; made.set(key, r); return r;
}
function plan(key) {
  if (FIXED[key]) return FIXED[key]; if (key.startsWith('film.')) return FILM[key.slice(5)]; let r;
  const [name, a, b, c] = key.split('.');
  if (name === 'man') r = { kind: 'PLASTIC', levels: GRAIN.length, make: l => meshing(figure(a, +b, +c), GRAIN[l]) };
  else if (name === 'drop') r = { kind: 'PLASTIC', levels: 3, make: l => meshing(debris(a, +b, +c), [0.55, 1, 1.8][l]) };
  else if (name === 'ship') r = { kind: 'KIT', levels: 3, make: l => ship(new Kit(l), a, +b).done() };
  else if (name === 'plane') r = { kind: 'KIT', levels: 3, make: l => aircraft(new Kit(l), a, +b).done() };
  else if (name === 'sailor') r = { kind: 'KIT', levels: 3, make: l => sailor(new Kit(l), +a).done() };
  else if (name === 'wake') r = { kind: 'KIT', levels: 3, make: l => wake(new Kit(l)).done() };
  else if (PROPS[name]) r = { kind: 'KIT', levels: 3, make: l => { const k = new Kit(l); PROPS[name](k); return k.done(); } };
  else if (name === 'bit') r = { kind: 'KIT', levels: 3, make: l => bit(new Kit(l), a).done() };
  else if (name === 'piece') { const [, , role, age, n] = key.split('.'); r = { kind: 'KIT', levels: 3, make: l => vehicle(new Kit(l), role, +age).done().parts[+n].mesh }; }
  else if (name === 'car') r = { kind: 'KIT', levels: 3, make: l => vehicle(new Kit(l), a, +b).done() };
  else r = { kind: 'KIT', levels: 3, make: l => building(new Kit(l), name, +(a || 0), +(b || 0)).done() };
  return r;
}
// Makes a model, or a surface picture ('~felt'), a step at a time: a generator that returns the finished data.
export function* cook(key, level) {
  if (key[0] === '~') return SURFACES[key.slice(1)]();
  const R = recipe(key), far = level === R.far, m = R.make(far ? level - 1 : level), whole = typeof m.next === 'function' ? yield* m : m; return far ? melt(whole, R.kind) : whole;
}
export const cooked = (key, level) => finished(cook(key, level));
// the name of every model, for the test that builds them all
export function everyModel() {
  const out = [...Object.keys(FIXED), ...Object.keys(LOOSE).map(k => 'bit.' + k), 'wake', 'camp', 'scaffold', 'logs', 'ore', ...Object.keys(PROPS)];
  for (let v = 0; v < 3; v++) out.push('hill.' + v);
  for (let c = 0; c < 4; c++) out.push(`field.${c}.0`, `field.${c}.1`);
  for (let age = 0; age < 4; age++) {
    for (const k of ['keep', 'barracks', 'fort', 'market', 'workshop', 'harbour', 'farm', 'lumber', 'airfield', 'jetty', 'post', 'lamp', 'sailor']) out.push(`${k}.${age}`);
    for (let v = 0; v < 3; v++) out.push(`house.${age}.${v}`);
    for (let l = 0; l < 5; l++) out.push(`plaza.${age}.${l}`);
    for (const k of ['transport', 'patrol', 'gunship']) out.push(`ship.${k}.${age}`);
    if (age >= AIR.age) out.push(`plane.fighter.${age}`, `plane.bomber.${age}`);
    for (const k of ['line', 'ranged', 'shock', 'siege']) if (isBuilt(k, age)) out.push(`car.${k}.${age}`); else for (let n = 0; n < 3; n++) { out.push(`man.${k}.${age}.${n}`); if (n < 2) out.push(`drop.${k}.${age}.${n}`); }
  }
  return out;
}
// the buffers inside a finished model, to hand over without copying
export function buffersOf(m) { const out = []; for (const k in m) if (m[k] && m[k].buffer instanceof ArrayBuffer) out.push(m[k].buffer); for (const p of m.parts || []) out.push(...buffersOf(p.mesh)); return out; }
