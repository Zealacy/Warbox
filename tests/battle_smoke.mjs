import { createBattle, step } from '../src/sim/sim.js';
import { checksum } from '../src/sim/state.js';
function run(seed, ticks) {
  const s = createBattle({ seed });
  const t0 = performance.now();
  let i = 0;
  for (; i < ticks && !s.over; i++) step(s, null);
  return { s, ms: performance.now() - t0, ticks: i };
}
const a = run('alpha', 3000), b = run('alpha', 3000);
const m = a.s.map;
console.log('map', m.w + 'x' + m.h, 'regions', m.regions.length, 'starts', m.starts, 'types', JSON.stringify(m.regions.reduce((o, r) => (o[r.type] = (o[r.type] || 0) + 1, o), {})));
console.log('battle over:', a.s.over, 'winner team', a.s.winner, 'after', a.ticks, 'ticks (' + (a.ticks / 20).toFixed(1) + ' s)', 'sim ms', a.ms.toFixed(0));
console.log('soldiers left', a.s.soldiers.length, 'squads', a.s.squads.map(q => q.n + ':' + q.role + ':' + q._m.length + ':' + q.st).join(' '));
console.log('deterministic:', checksum(a.s) === checksum(b.s), checksum(a.s), checksum(b.s));
