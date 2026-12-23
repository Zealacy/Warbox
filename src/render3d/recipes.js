// Every model on the board by name, with how to make it at each level of detail (0 is the finest). The background worker
// and the game both build from this list.
import { finished, meshing } from './sculpt.js';
import { Kit } from './kit.js';
import { building } from './buildings.js';
import { bead, bush, button, cotton, cube, foamTree, mapPin, peak, pebbles, pencil, pine, reel, shard, tape } from './scenery.js';
import { SURFACES } from './textures.js';
import { debris, figure } from './figures.js';
import { vehicle } from './vehicles.js';
import { bit } from './bits.js';
import { sailor, ship, wake } from './ships.js';

export const GRAIN = [0.5, 0.95, 1.7, 3, 4.6];   // figures: size of the sculpting grid in mm, near to far
const sculpt = (kind, model, ...grains) => ({ kind, levels: grains.length, make: l => meshing(model(), grains[l]) });
const plain = (kind, ...makes) => ({ kind, levels: makes.length, make: l => makes[l]() });
const FIXED = {
  pineA: plain('BRUSH', () => pine(1500, 1), () => pine(420, 1), () => pine(130, 1)), pineB: plain('BRUSH', () => pine(1300, 2, 50, 15), () => pine(360, 2, 50, 15), () => pine(110, 2, 50, 15)),
  treeA: sculpt('FOAM', () => foamTree(1), 1, 2, 3.4), treeB: sculpt('FOAM', () => foamTree(5), 1, 2, 3.4), bush: sculpt('FOAM', () => bush(3), 1, 2, 3.4), stones: sculpt('THING', () => pebbles(4), 0.8, 1.8, 3),
  peakA: plain('PAPER', () => peak(1), () => peak(1, 27, 50, 40), () => peak(1, 27, 50, 24)), peakB: plain('PAPER', () => peak(7, 24, 41), () => peak(7, 24, 41, 40), () => peak(7, 24, 41, 24)),
  pin: sculpt('PLASTIC', mapPin, 0.5, 1.4), cotton: plain('COTTON', () => cotton(2, 1.1, 1500), () => cotton(2, 2, 260), () => cotton(2, 3.2, 60)), shard: sculpt('THING', () => shard(3), 0.4, 0.9), bead: sculpt('THING', bead, 0.45, 1.1),
  pencil: sculpt('THING', pencil, 1), button: sculpt('THING', button, 0.7), cubeA: sculpt('WOOD', () => cube({ col: '#c4472f', rough: 0.4 }), 1.2), cubeB: sculpt('WOOD', () => cube({ col: '#e8dcc0', rough: 0.45 }), 1.2), reel: sculpt('WOOD', () => reel('#2f4f86'), 1), tape: plain('PAPER', () => tape(2)),
};
const made = new Map();
// { kind: which shader draws it, levels, make(level) }
export function recipe(key) {
  if (FIXED[key]) return FIXED[key];
  let r = made.get(key); if (r) return r;
  const [name, a, b, c] = key.split('.');
  if (name === 'man') r = { kind: 'PLASTIC', levels: GRAIN.length, make: l => meshing(figure(a, +b, +c), GRAIN[l]) };
  else if (name === 'drop') r = { kind: 'PLASTIC', levels: 3, make: l => meshing(debris(a, +b, +c), [0.55, 1, 1.8][l]) };
  else if (name === 'ship') r = { kind: 'KIT', levels: 3, make: l => ship(new Kit(l), a, +b).done() };
  else if (name === 'sailor') r = { kind: 'KIT', levels: 3, make: l => sailor(new Kit(l), +a).done() };
  else if (name === 'wake') r = { kind: 'KIT', levels: 3, make: l => wake(new Kit(l)).done() };
  else if (name === 'bit') r = { kind: 'KIT', levels: 3, make: l => bit(new Kit(l), a).done() };
  else if (name === 'piece') { const [, , role, age, n] = key.split('.'); r = { kind: 'KIT', levels: 3, make: l => vehicle(new Kit(l), role, +age).done().parts[+n].mesh }; }
  else if (name === 'car') r = { kind: 'KIT', levels: 3, make: l => vehicle(new Kit(l), a, +b).done() };
  else r = { kind: 'KIT', levels: 3, make: l => building(new Kit(l), name, +(a || 0), +(b || 0)).done() };
  made.set(key, r); return r;
}
// Makes a model, or a surface picture ('~felt'), a step at a time: a generator that returns the finished data.
export function* cook(key, level) {
  if (key[0] === '~') return SURFACES[key.slice(1)]();
  const m = recipe(key).make(level); return typeof m.next === 'function' ? yield* m : m;
}
export const cooked = (key, level) => finished(cook(key, level));
// the buffers inside a finished model, to hand over without copying
export function buffersOf(m) { const out = []; for (const k in m) if (m[k] && m[k].buffer instanceof ArrayBuffer) out.push(m[k].buffer); for (const p of m.parts || []) out.push(...buffersOf(p.mesh)); return out; }
