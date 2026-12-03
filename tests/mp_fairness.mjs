// Multiplayer fairness: identical AIs on mirrored maps. Each slot should win about as often as the
// other, and matches should end inside the 10 to 15 minute target (18:00 hard limit).
// Usage: node tests/mp_fairness.mjs [matches=12] [mode=1v1|2v2] [personality=warlord]
import { createMatch, step } from '../src/sim/sim.js';
import { TICK_RATE } from '../src/config.js';
const games = +(process.argv[2] || 12), mode = process.argv[3] || '1v1', pers = process.argv[4] || 'warlord', swap = process.argv[5] === 'swap';
const n = mode === '2v2' ? 4 : 2, types = ['continent', 'highlands', 'rivers'];
const wins = {}, how = {}, mins = [];
for (let g = 0; g < games; g++) {
  // 'server' uses the personalities the multiplayer server gives AI fill-ins
  const persOf = i => pers === 'server' ? ['opportunist', 'opportunist', 'warlord', 'warlord'][i] : pers;
  const players = Array.from({ length: n }, (_, i) => ({ name: 'P' + (i + 1), color: i + 1, team: mode === '2v2' ? (i % 2) + 1 : i + 1, ai: { personality: persOf(i), difficulty: 'normal' } }));
  const st = createMatch({ seed: 'fair' + g, mode: 'mp', type: types[g % 3], players, startOrder: swap ? (n === 2 ? [1, 0] : [1, 0, 3, 2]) : null });
  while (!st.over && st.tick < 20 * 60 * TICK_RATE) step(st, null);
  const w = st.over ? (mode === '2v2' ? 'team' + st.winner : 'P' + st.winner) : 'none';
  wins[w] = (wins[w] || 0) + 1; how[st.endHow] = (how[st.endHow] || 0) + 1; mins.push(st.tick / TICK_RATE / 60);
  console.log(`match ${g + 1} ${types[g % 3].padEnd(9)} winner ${w.padEnd(6)} by ${String(st.endHow).padEnd(10)} at ${(st.tick / TICK_RATE / 60).toFixed(1)} min`);
}
mins.sort((a, b) => a - b);
console.log('wins', JSON.stringify(wins), 'endings', JSON.stringify(how), 'median', mins[mins.length >> 1].toFixed(1), 'min, range', mins[0].toFixed(1), '-', mins[mins.length - 1].toFixed(1));
