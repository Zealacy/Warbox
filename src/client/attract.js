import { createMatch, step } from '../sim/sim.js';
import { setWar } from '../sim/world.js';
import { spawnSquad, rebuildIndex } from '../sim/units.js';
import { TICK_RATE } from '../config.js';
import { NAMES } from './names.js';

// A small four-nation war for the title screen: everyone already at war, armies on the march.
export function attractWorld(seed = Math.floor(Math.random() * 1e6)) {
  const pers = ['warlord', 'opportunist', 'architect', 'merchant'];
  const st = createMatch({ seed: 'title-' + seed, mode: 'sp', size: 'small', type: 'continent',
    players: pers.map((p, i) => ({ name: NAMES[i], color: i + 1, team: i + 1, ai: { personality: p, difficulty: 'hard' } })), victory: 'endless', totalWar: false });
  for (const A of st.nations) for (const B of st.nations) if (A.id > 0 && B.id > A.id) { setWar(st, A.id, B.id, true); A.rel[B.id] = B.rel[A.id] = 'war'; }
  for (const N of st.nations) {
    if (N.id === 0) continue;
    N.res.gold += 600; N.res.wood += 300; N.res.food += 300;
    const M = st.map.regions[N.capital];
    ['line', 'shock', 'ranged', 'line'].forEach((r, k) => spawnSquad(st, N.id, r, M.cx + (k - 1.5) * 2, M.cy + 2.5, { home: N.capital }));
  }
  rebuildIndex(st);
  for (let i = 0; i < 40 * TICK_RATE; i++) step(st, null);
  return st;
}
