// Headless AI-vs-AI match: prints a timeline and the result.
import { createMatch, step } from '../src/sim/sim.js';
import { atWar } from '../src/sim/units.js';
import { AGES, TICK_RATE } from '../src/config.js';
const seed = process.argv[2] || 'm1', size = process.argv[3] || 'medium', mins = +(process.argv[4] || 20);
const pers = ['warlord', 'architect', 'merchant', 'opportunist'];
const players = pers.map((p, i) => ({ name: p, ai: { personality: p, difficulty: 'normal' } }));
const st = createMatch({ seed, mode: 'sp', size, players, victory: 'conquest' });
const t0 = performance.now(); let worst = 0;
for (let t = 0; t < mins * 60 * TICK_RATE && !st.over; t++) {
  const a = performance.now(); step(st, null); worst = Math.max(worst, performance.now() - a);
  if (t % (TICK_RATE * 120) === 0 || st.over) {
    const row = st.nations.filter(n => n.id > 0).map(n => `${n.name.slice(0, 5)}:${n.alive ? '' : 'X'}r${st.regions.filter(r => r.owner === n.id).length} s${st.soldiers.filter(s => s.n === n.id).length} a${n.age} g${Math.round(n.res.gold)}`).join(' | ');
    const wars = []; for (const a of st.nations) for (const b of st.nations) if (a.id > 0 && b.id > a.id && atWar(st, a.id, b.id)) wars.push(a.name.slice(0, 3) + '-' + b.name.slice(0, 3));
    console.log(`${String(Math.floor(t / TICK_RATE / 60)).padStart(2)}m ${row} wars:${wars.join(',') || '-'}`);
  }
}
const ms = performance.now() - t0;
console.log('over:', st.over, 'winner team:', st.winner, 'how:', st.endHow, 'at', (st.tick / TICK_RATE / 60).toFixed(1), 'min', '| sim', (ms / st.tick).toFixed(2), 'ms/tick, worst', worst.toFixed(1), 'ms, max soldiers seen n/a');
console.log('feed tail:\n  ' + st.feed.slice(-12).map(f => f.text).join('\n  '));
