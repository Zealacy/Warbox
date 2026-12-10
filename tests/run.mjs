// npm test: the checks that must always hold. Takes about ten seconds.
//   determinism · save/load · fair mirrored maps · command validation · AI matches · network playout · multiplayer server
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createMatch, step } from '../src/sim/sim.js';
import { serialize, deserialize, checksum } from '../src/sim/state.js';
import { mirrorsOf } from '../src/sim/mapgen.js';
import { validate } from '../src/sim/commands.js';
import { atWar, spawnSquad } from '../src/sim/units.js';
import { TICK_RATE, ECON_YIELD, LEVEL_MULT, HARBOUR_YIELD, ALLIANCE } from '../src/config.js';
import { incomeOf, hooks } from '../src/sim/world.js';
import { NetSession } from '../src/net/client.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
async function check(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;   // ONLY=boats npm test: just the checks named so
  const t0 = Date.now();
  try { const note = await fn(); console.log(`  ok   ${name}${note ? ' · ' + note : ''} (${((Date.now() - t0) / 1000).toFixed(1)} s)`); }
  catch (e) { failed++; console.log(`  FAIL ${name}\n       ${e && e.stack ? e.stack.split('\n').slice(0, 3).join('\n       ') : e}`); }
}
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
const ais = (n, mp) => Array.from({ length: n }, (_, i) => ({ name: 'N' + (i + 1), color: i + 1, team: mp && n === 4 ? (i % 2) + 1 : i + 1,
  ai: { personality: ['warlord', 'architect', 'merchant', 'opportunist'][i % 4], difficulty: ['easy', 'normal', 'hard'][i % 3] } }));
const run = (st, ticks, cmds) => { for (let i = 0; i < ticks && !st.over; i++) step(st, cmds ? cmds(st) : null); return st; };

console.log('Warbox tests');

await check('same seed and commands give the same match', () => {
  const play = () => run(createMatch({ seed: 'det', mode: 'sp', size: 'small', players: ais(4) }), 90 * TICK_RATE,
    st => st.tick % 37 === 0 ? [{ p: 1, type: 'recruit', region: st.nations[1].capital, role: 'line' }] : null);
  const a = play(), b = play();
  assert(checksum(a) === checksum(b), `checksums differ: ${checksum(a)} vs ${checksum(b)}`);
  return `tick ${a.tick}, ${a.soldiers.length} soldiers`;
});

await check('a saved match continues exactly like the original', () => {
  // saved again and again, including mid-battle, so movement and path state must survive a save exactly
  const st = run(createMatch({ seed: 'save', mode: 'sp', size: 'small', players: ais(3) }), 60 * TICK_RATE);
  let saves = 0, fighting = 0;
  for (let k = 0; k < 8; k++) {
    const copy = deserialize(serialize(st));
    assert(checksum(copy) === checksum(st), `checksum changed on load (save ${k + 1})`);
    fighting = Math.max(fighting, st.squads.filter(q => q.st === 'fight').length);
    run(st, 25 * TICK_RATE); run(copy, 25 * TICK_RATE); saves++;
    assert(checksum(copy) === checksum(st), `diverged after loading (save ${k + 1}, tick ${st.tick})`);
  }
  assert(fighting >= 2, 'no battle happened while saving');
  return `${saves} saves, up to ${fighting} squads fighting`;
});

await check('multiplayer maps are exact mirrors', () => {
  let maps = 0;
  for (const type of ['continent', 'highlands', 'rivers', 'islands']) for (const n of [2, 4]) for (const seed of ['a', 'b', 'c']) {
    const st = createMatch({ seed: 'sym-' + seed, mode: 'mp', type, players: ais(n, true) }), m = st.map;
    for (let i = 0; i < m.tiles.length; i++) for (const j of mirrorsOf(i, m.w, m.h, m.symmetry)) {
      assert(m.tiles[i] === m.tiles[j], `${type}/${n}/${seed}: tile ${i} differs from its mirror ${j}`);
      if (m.region[i] >= 0) assert(m.regions[m.region[j]].mirror.length === m.regions[m.region[i]].mirror.length, 'region mirror mismatch');
    }
    for (const M of m.regions) for (const j of M.mirror) {
      // a 2v2 stronghold is one pair mirrored across the line between the teams, so slots and camps match across that line
      const K = m.regions[j], team = n === 2 || j === M.mirror[0];
      const key = R => JSON.stringify([R.type, R.rich, R.campArchers, R.tiles, R.passable, R.adj.length, R.seaAdj.length, R.pier >= 0, ...(team ? [R.camp, R.slots] : [])]);
      assert(key(M) === key(K), `${type}/${n}/${seed}: region ${M.id} and its mirror ${j} differ`);
      assert(mirrorsOf(M.town, m.w, m.h, m.symmetry).includes(K.town), `${type}/${n}/${seed}: town ${M.id} is not mirrored`);
      if (M.pier >= 0) assert(mirrorsOf(M.pier, m.w, m.h, m.symmetry).includes(K.pier) && mirrorsOf(M.dock, m.w, m.h, m.symmetry).includes(K.dock), `${type}/${n}/${seed}: harbour site of ${M.id} is not mirrored`);
    }
    const caps = st.nations.slice(1).map(N => N.capital);
    assert(m.regions[caps[0]].mirror.every(r => caps.includes(r)), 'capitals are not mirrored');
    maps++;
  }
  return `${maps} maps`;
});

await check('a few regions hold two or three buildings; farms, mills and markets grow with the town', () => {
  // slots: one bandit stronghold with three (two on Large and in multiplayer), three or four contested regions with two
  const seen = [];
  for (const [mode, size, n, holds, twos] of [['sp', 'small', 4, 1, 3], ['sp', 'medium', 5, 1, 3], ['sp', 'large', 8, 2, 4], ['mp', 'medium', 2, 2, 4], ['mp', 'medium', 4, 2, 4]])
    for (const type of ['continent', 'islands']) {
      const st = createMatch({ seed: 'slots-' + size + n, mode, size, type, players: ais(n, mode === 'mp') }), m = st.map;
      const three = m.regions.filter(R => R.slots === 3), two = m.regions.filter(R => R.slots === 2);
      assert(three.length === holds && three.every(R => R.camp), `${mode} ${size} ${type}: ${three.length} strongholds (want ${holds}, all bandit camps)`);
      assert(two.length === twos, `${mode} ${size} ${type}: ${two.length} two-building regions (want ${twos})`);
      assert(![...three, ...two].some(R => m.starts.includes(R.id)), 'a capital got extra slots');
      assert(st.squads.filter(q => q.bandit && three.some(R => R.id === q.camp)).length === 3 * holds, 'a stronghold is not held by three bands');
      seen.push(`${three.length}/${two.length}`);
    }
  // building rules
  const st = createMatch({ seed: 'slots-b', mode: 'sp', size: 'medium', players: ais(2) }), m = st.map, N = st.nations[1];
  N.ai = null; N.human = true;
  N.res.wood = N.res.gold = N.res.food = 5000;
  const two = st.regions[m.regions.find(R => R.slots === 2).id], one = st.regions[m.regions.find(R => R.slots === 1 && !R.camp && !m.starts.includes(R.id)).id];
  two.owner = one.owner = 1;
  const build = (R, kind) => { const why = validate(st, { p: 1, type: 'build', region: R.id, kind }); if (!why) { run(st, 1, () => [{ p: 1, type: 'build', region: R.id, kind }]); run(st, 15 * TICK_RATE); } return why; };
  assert(!build(two, 'farm'), 'a farm was refused in a two-slot region');
  assert(/already has a Farm/.test(build(two, 'farm') || ''), 'a second farm in one region was allowed');
  assert(!build(two, 'barracks') && two.buildings.length === 2, 'a second building was refused in a two-slot region');
  assert(/slots/.test(build(two, 'market') || ''), 'a third building fit in a two-slot region');
  assert(!build(one, 'lumber') && /hold one building/.test(build(one, 'market') || ''), 'a one-slot region took two buildings');
  // income: base x town level, half as much again on matching land
  const M = m.regions[one.id]; one.level = 1; const before = incomeOf(st, 1).wood;
  one.level = 3; const lvl3 = incomeOf(st, 1).wood - before;
  const want = ECON_YIELD.base * (LEVEL_MULT[3] - LEVEL_MULT[1]) * (M.type === 'wood' ? ECON_YIELD.match : 1) + (M.type === 'wood' ? (LEVEL_MULT[3] - LEVEL_MULT[1]) * (M.rich ? 1.6 : 1) : 0);
  assert(Math.abs(lvl3 - want) < 1e-6, `developing the town should raise the mill as well: +${lvl3} wood, want +${want}`);
  // saves from before several buildings per region still load
  const old = JSON.parse(serialize(st)); old.version = 3; for (const R of old.regions) { R.building = R.buildings[0] || null; delete R.buildings; }
  const back = deserialize(JSON.stringify(old));
  assert(back.regions[one.id].buildings.join() === 'lumber' && back.regions.every(R => Array.isArray(R.buildings)), 'an older save lost its buildings');
  return `strongholds/two-slot regions per map: ${seen.join(' ')}`;
});

await check('harbours earn, allies trade, and a betrayer fights its old ally at 70%', () => {
  const st = createMatch({ seed: 'oath', mode: 'sp', size: 'small', players: [{ name: 'Me', human: true, team: 1 }, ...ais(2).map((p, i) => ({ ...p, team: i + 2 }))] });
  const N = st.nations[1], cap = st.regions[N.capital];
  // a harbour adds gold and food, scaled by the town's level
  const g0 = incomeOf(st, 1); cap.buildings.push('harbour'); const g1 = incomeOf(st, 1);
  assert(Math.abs(g1.gold - g0.gold - HARBOUR_YIELD.gold * LEVEL_MULT[cap.level]) < 1e-9 && Math.abs(g1.food - g0.food - HARBOUR_YIELD.food * LEVEL_MULT[cap.level]) < 1e-9, `a harbour should add ${HARBOUR_YIELD.gold} gold and ${HARBOUR_YIELD.food} food a second (x town level)`);
  cap.buildings.pop();
  // an alliance adds trade income to both sides
  const a0 = incomeOf(st, 1).gold, b0 = incomeOf(st, 2).gold;
  run(st, 2, s => s.tick === st.tick ? [{ p: 1, type: 'diplo', target: 2, action: 'ally' }] : null);
  run(st, 2, s => s.tick === st.tick ? [{ p: 2, type: 'diplo', target: 1, action: 'accept' }] : null);
  assert(N.rel[2] === 'ally', 'the alliance did not form');
  const a1 = incomeOf(st, 1), b1 = incomeOf(st, 2).gold;
  assert(a1.allies === 1 && Math.abs(a1.gold - a0 - ALLIANCE.trade.gold) < 0.5 && b1 - b0 > ALLIANCE.trade.gold * 0.7, `allies should trade: gold ${a0.toFixed(2)} -> ${a1.gold.toFixed(2)}, theirs ${b0.toFixed(2)} -> ${b1.toFixed(2)}`);
  // declaring war on that ally: 70% damage dealt, damage taken as if at 70% health
  run(st, 2, s => s.tick === st.tick ? [{ p: 1, type: 'diplo', target: 2, action: 'war' }] : null);
  assert(N.broke && N.broke[2] !== undefined && incomeOf(st, 1).allies === 0, 'the betrayal was not recorded, or trade went on in war');
  assert(Math.abs(hooks.oathMult(st, 1, 2) - 0.7) < 1e-9 && Math.abs(hooks.oathMult(st, 2, 1) - 1 / 0.7) < 1e-9 && hooks.oathMult(st, 1, 3) === 1 && hooks.oathMult(st, 3, 1) === 1, 'betrayal should only weaken the betrayer against its old ally');
  // a real fight: the same two squads trade blows, with and without the betrayal
  const duel = broken => {
    const s2 = deserialize(serialize(st)); if (!broken) s2.nations[1].broke = {};
    const M = s2.map.regions[s2.nations[1].capital], x = M.cx + 3, y = M.cy + 3;
    const mine = spawnSquad(s2, 1, 'line', x, y, {}), theirs = spawnSquad(s2, 2, 'line', x + 0.6, y, {});
    run(s2, 4 * TICK_RATE);
    const hp = n => s2.soldiers.filter(u => u.sq === (n === 1 ? mine.id : theirs.id)).reduce((a, u) => a + u.hp, 0);
    return hp(1) - hp(2);
  };
  const fair = duel(false), betrayed = duel(true);
  assert(betrayed < fair, `the betrayer should come off worse: health lead ${fair.toFixed(0)} fair vs ${betrayed.toFixed(0)} after betrayal`);
  // peace lifts it
  run(st, 2, s => s.tick === st.tick ? [{ p: 1, type: 'diplo', target: 2, action: 'peace' }] : null);
  run(st, 2, s => s.tick === st.tick ? [{ p: 2, type: 'diplo', target: 1, action: 'accept' }] : null);
  assert(!atWar(st, 1, 2) && hooks.oathMult(st, 1, 2) === 1, 'peace should end the betrayal penalty');
  return `trade +${ALLIANCE.trade.gold} gold/s per ally; duel health lead ${fair.toFixed(0)} fair, ${betrayed.toFixed(0)} betrayed`;
});

await check('commands are validated with a reason', () => {
  const st = createMatch({ seed: 'val', mode: 'sp', size: 'small', players: [{ name: 'Me', human: true, team: 1 }, ...ais(1).map(p => ({ ...p, team: 2 }))] });
  const N = st.nations[1], far = st.regions.find(R => R.owner === 0 && !st.map.regions[R.id].adj.some(a => st.regions[a].owner === 1));
  assert(typeof validate(st, { p: 1, type: 'claim', region: far.id }) === 'string', 'claiming a far region was allowed');
  assert(typeof validate(st, { p: 1, type: 'build', region: N.capital, kind: 'fort' }) === 'string', 'building on the capital was allowed');
  assert(typeof validate(st, { p: 1, type: 'grant', gold: 1000 }) === 'string', 'grant allowed outside the tutorial');
  N.res.gold = 0;
  const why = validate(st, { p: 1, type: 'recruit', region: N.capital, role: 'line' });
  assert(typeof why === 'string' && /gold/i.test(why), 'recruiting without gold should name the missing gold, got: ' + why);
  assert(/100 gold/.test(validate(st, { p: 1, type: 'trade', give: 'gold', get: 'wood' }) || ''), 'trading without 100 gold should say so');
  assert(typeof validate(st, { p: 1, type: 'trade', give: 'wood', get: 'wood' }) === 'string', 'trading wood for wood was allowed');
  N.res.wood = 250; const wood = N.res.wood, gold = N.res.gold;
  run(st, 1, s => s.tick === st.tick ? [{ p: 1, type: 'trade', give: 'wood', get: 'gold' }] : null);
  assert(N.res.wood < wood - 95 && N.res.gold > gold + 45, `a trade should turn 100 wood into 50 gold: ${wood}/${gold} -> ${N.res.wood}/${N.res.gold}`);
});

await check('four AIs play a single-player match without errors', () => {
  // every AI must expand; one that expands and is then beaten in a war still passes (it is counted at its peak)
  const st = createMatch({ seed: 'ai4', mode: 'sp', size: 'medium', players: ais(4) }), peak = [0, 0, 0, 0];
  for (let t = 0; t < 6 * 60 * TICK_RATE && !st.over; t++) {
    step(st, null);
    if (t % TICK_RATE === 0) st.nations.slice(1).forEach((N, i) => { peak[i] = Math.max(peak[i], st.regions.filter(R => R.owner === N.id).length); });
  }
  const regions = st.nations.slice(1).map(N => st.regions.filter(R => R.owner === N.id).length);
  assert(peak.every(r => r >= 3) || st.over, 'an AI failed to expand: ' + peak.join(','));
  return `regions after 6 min: ${regions.join(', ')} (peak ${peak.join(', ')})`;
});

await check('eight nations share a Large map', () => {
  // every map type makes room for 8 starts at least two regions apart, and 8 AIs then play without errors
  for (const type of ['continent', 'highlands', 'rivers', 'islands']) {
    const st = createMatch({ seed: 'eight-' + type, mode: 'sp', size: 'large', type, players: ais(8) }), m = st.map;
    const caps = st.nations.slice(1).map(N => N.capital);
    assert(new Set(caps).size === 8, `${type}: capitals are not distinct`);
    for (const c of caps) assert(!m.regions[c].adj.some(a => caps.includes(a)), `${type}: two capitals are neighbours`);
    assert(new Set(st.nations.slice(1).map(N => N.color)).size === 8, `${type}: nation colours repeat`);
  }
  const st = run(createMatch({ seed: 'eight', mode: 'sp', size: 'large', players: ais(8) }), 4 * 60 * TICK_RATE);
  const regions = st.nations.slice(1).map(N => st.regions.filter(R => R.owner === N.id).length);
  assert(regions.filter(r => r >= 2).length >= 6, 'the AIs did not expand: ' + regions.join(','));
  const wars = st.nations.slice(1).filter(A => st.nations.slice(1).some(B => B.id !== A.id && atWar(st, A.id, B.id))).length;
  return `regions after 4 min: ${regions.join(', ')} · ${st.soldiers.length} soldiers · ${wars} nations at war`;
});

await check('an AI duel on a fair map ends by the time limit', () => {
  const st = run(createMatch({ seed: 'duel', mode: 'mp', type: 'continent', players: ais(2, true) }), 16 * 60 * TICK_RATE);
  assert(st.over, 'the match did not end');
  return `${st.endHow} at ${(st.tick / TICK_RATE / 60).toFixed(1)} min`;
});

await check('archipelago maps put every nation on its own island', () => {
  const sizes = [['small', 4], ['medium', 6], ['large', 8]];
  let maps = 0;
  for (const [size, n] of sizes) for (const seed of ['a', 'b', 'c']) {
    const st = createMatch({ seed: 'isl-' + seed, mode: 'sp', size, type: 'islands', players: ais(n) }), m = st.map;
    const isles = st.nations.slice(1).map(N => m.regions[N.capital].island);
    assert(new Set(isles).size === n, `${size}/${seed}: two nations share an island (${isles})`);
    assert(new Set(m.regions.map(R => R.island)).size >= n + 1, `${size}/${seed}: no island left to settle`);
    for (const N of st.nations.slice(1)) assert(m.regions.some(R => R.island === m.regions[N.capital].island && R.id !== N.capital && R.pier >= 0), `${size}/${seed}: ${N.name} has nowhere to build a harbour`);
    maps++;
  }
  return `${maps} maps`;
});

await check('boats carry squads to another island and stay deterministic', () => {
  const setup = () => {
    const st = createMatch({ seed: 'boat', mode: 'sp', size: 'medium', type: 'islands', players: ais(3) }), m = st.map, cap = m.regions[st.nations[1].capital];
    st.nations[1].ai = null; st.nations[1].human = true;
    const H = m.regions.find(R => R.island === cap.island && R.id !== cap.id && R.pier >= 0);
    st.regions[H.id].owner = 1; st.regions[H.id].buildings = ['harbour'];
    const T = m.regions.filter(R => R.island !== cap.island && !m.starts.includes(R.id)).sort((a, b) => ((a.cx - cap.cx) ** 2 + (a.cy - cap.cy) ** 2) - ((b.cx - cap.cx) ** 2 + (b.cy - cap.cy) ** 2))[0];
    const squads = st.squads.filter(q => q.n === 1).map(q => q.id);
    step(st, [{ p: 1, type: 'order', squads, x: T.cx, y: T.cy, mode: 'move' }]);
    return { st, T, squads };
  };
  const a = setup(), b = setup();
  let afloat = 0, copy = null;
  for (let i = 0; i < 90 * TICK_RATE; i++) {
    step(a.st, null); step(b.st, null); if (copy) step(copy, null);
    const n = a.st.squads.filter(q => q.ab).length; afloat = Math.max(afloat, n);
    if (n && !copy) copy = deserialize(serialize(a.st));   // saved at sea
  }
  assert(afloat >= 1 && copy, 'no squad ever put to sea');
  const m = a.st.map, there = a.squads.map(id => a.st._sq.get(id)).filter(q => q && m.regions[m.region[Math.floor(q.y) * m.w + Math.floor(q.x)]].island === a.T.island);
  assert(there.length >= 1, 'no squad landed on the far island');
  assert(checksum(a.st) === checksum(b.st), 'two runs of the same crossing differ');
  assert(checksum(a.st) === checksum(copy), 'a match saved at sea continued differently');
  return `${there.length} squads landed on island ${a.T.island}`;
});

await check('a whole army ordered across the sea gets there, stragglers too', () => {
  // The player's whole army (Q, then right-click): squads at home, one still re-forming, one running from a lost fight,
  // and two on an island the nation holds no harbour on. All are sent to a far island and every one must get there.
  const setup = () => {
    const st = createMatch({ seed: 'army', mode: 'sp', size: 'medium', type: 'islands', players: ais(3) }), m = st.map, cap = m.regions[st.nations[1].capital];
    for (const N of st.nations) if (N.id > 0) N.ai = null;
    st.nations[1].human = true;
    for (const q of st.squads) if (q.bandit) for (const s of q._m) s.hp = 0;
    for (const R of st.regions) R.camp = null;
    st.nations[1].res.food = 1e7;   // nobody runs this nation's farms: keep the army fed
    const H = m.regions.find(R => R.island === cap.island && R.id !== cap.id && R.pier >= 0);
    st.regions[H.id].owner = 1; st.regions[H.id].buildings = ['harbour'];
    const d2 = R => (R.cx - cap.cx) * (R.cx - cap.cx) + (R.cy - cap.cy) * (R.cy - cap.cy);
    const away = m.regions.filter(R => R.island !== cap.island && !m.starts.includes(R.id)).sort((a, b) => d2(a) - d2(b));
    const T = away[0], S = away.find(R => R.island !== T.island);   // target island, and an island the army has no harbour on
    for (const role of ['line', 'ranged', 'shock', 'line']) spawnSquad(st, 1, role, cap.cx + 1, cap.cy + 2);
    const tired = spawnSquad(st, 1, 'line', cap.cx - 2, cap.cy + 1); tired.st = 'reform'; tired.stT = 3 * TICK_RATE;
    const ran = spawnSquad(st, 1, 'ranged', cap.cx + 3, cap.cy + 3);
    ran.st = 'rout'; ran.order = { kind: 'move', gx: cap.cx, gy: cap.cy + 1, goal: st.path.nearestPassable(cap.cx, cap.cy + 1), attack: false, fx: 1, fy: 0 };
    for (const role of ['line', 'shock']) spawnSquad(st, 1, role, S.cx, S.cy + 1);
    const army = st.squads.filter(q => q.n === 1 && !q.militia).map(q => q.id);
    step(st, [{ p: 1, type: 'order', squads: army, x: T.cx, y: T.cy, mode: 'move' }]);
    return { st, T, army, cut: st.events.filter(e => e.type === 'cut').length };
  };
  const a = setup(), b = setup(), copy = deserialize(serialize(a.st));   // saved while one squad still runs
  assert(a.st.squads.some(q => q.pend), 'the routing squad did not keep the order');
  assert(!a.cut, 'squads were told they cannot get there');
  for (let i = 0; i < 150 * TICK_RATE; i++) { step(a.st, null); step(b.st, null); step(copy, null); }
  const m = a.st.map, isle = q => m.regions[m.region[Math.floor(q.y) * m.w + Math.floor(q.x)]]?.island;
  const army = a.army.map(id => a.st._sq.get(id));
  assert(army.every(q => q), 'squads were lost on the way');
  const left = army.filter(q => q.ab || isle(q) !== a.T.island || q.st !== 'idle');
  assert(!left.length, `${left.length} of ${a.army.length} squads did not get there: ` + left.map(q => `${q.role} ${q.st} at ${q.x.toFixed(1)},${q.y.toFixed(1)}`).join('; '));
  assert(checksum(a.st) === checksum(b.st), 'two runs of the same order differ');
  assert(checksum(a.st) === checksum(copy), 'a match saved mid-order continued differently');
  return `${a.army.length} squads on island ${a.T.island}`;
});

await check('no soldier is left wedged behind its squad, against rock or in a crowd', () => {
  // Four AIs on Highlands for 7 minutes. Every second, soldiers of squads that are not fighting are checked: one more
  // than 2.5 tiles from its squad that has not moved, nor got 0.5 tiles closer, in 5 seconds is stuck. In 2.5 this
  // match had 29 such soldier-seconds: stragglers wedged in other squads standing against a mountain, and soldiers
  // shoved back by a crowd faster than they walked (which the stuck detection took for progress).
  const players = Array.from({ length: 4 }, (_, i) => ({ name: 'N' + (i + 1), color: i + 1, team: i + 1, ai: { personality: ['warlord', 'architect', 'merchant', 'opportunist'][i], difficulty: ['normal', 'hard'][i % 2] } }));
  const st = createMatch({ seed: 'highlands1', mode: 'sp', size: 'medium', type: 'highlands', players });
  const hist = new Map(); let stuck = 0, away = 0;
  for (let t = 0; t < 7 * 60 * TICK_RATE && !st.over; t++) {
    step(st, null);
    if (t % TICK_RATE) continue;
    const byId = new Map(st.squads.map(q => [q.id, q]));
    for (const s of st.soldiers) {
      const q = byId.get(s.sq); if (s.hp <= 0 || s.ab || !q || q.ab) continue;
      const d = Math.hypot(s.x - q.x, s.y - q.y), h = hist.get(s.id) || [];
      h.push([s.x, s.y, d, q.st]); if (h.length > 6) h.shift(); hist.set(s.id, h);
      if (!['move', 'idle'].includes(q.st) || h.length < 6 || !h.every(e => e[3] === q.st) || d <= 2.5) continue;
      away++;
      if (Math.hypot(s.x - h[0][0], s.y - h[0][1]) < 0.5 && h[0][2] - d < 0.5) stuck++;
    }
  }
  assert(stuck === 0, `${stuck} soldier-seconds stuck away from their squads`);
  return `0 of ${away} soldier-seconds away from their squads were stuck`;
});

await check('no whole squad stands frozen, in a fight it cannot reach or on the march', () => {
  // Four AIs on a Continent for 6 minutes. Every second, squads that are marching or fighting are checked: one that
  // kept the same state and order for 8 seconds, whose soldiers neither landed a blow nor moved half a tile between
  // them, is frozen. In 2.5 squads near a fight backed each other up from 11 tiles away while their soldiers only
  // looked 6-8 tiles for enemies, so whole armies stood in "fight" for minutes without anyone advancing.
  const players = Array.from({ length: 4 }, (_, i) => ({ name: 'N' + (i + 1), color: i + 1, team: i + 1, ai: { personality: ['warlord', 'architect', 'merchant', 'opportunist'][i], difficulty: ['normal', 'hard'][i % 2] } }));
  const st = createMatch({ seed: 'continent0', mode: 'sp', size: 'medium', type: 'continent', players });
  const hist = new Map(), blow = new Map(); let frozen = 0, total = 0;
  for (let t = 0; t < 6 * 60 * TICK_RATE && !st.over; t++) {
    step(st, null);
    for (const s of st.soldiers) if (s.atk === 6) blow.set(s.sq, t);
    if (t % TICK_RATE) continue;
    for (const q of st.squads) {
      if (!q._m.length || q.ab) continue;
      let cx = 0, cy = 0; for (const s of q._m) { cx += s.x; cy += s.y; }
      const key = q.st + q.order.kind + q.order.gx + ',' + q.order.gy, h = hist.get(q.id) || [];
      h.push([cx / q._m.length, cy / q._m.length, key]); if (h.length > 9) h.shift(); hist.set(q.id, h);
      if (!['move', 'fight'].includes(q.st) || h.length < 9 || !h.every(e => e[2] === key)) continue;
      total++;
      if (Math.hypot(h[8][0] - h[0][0], h[8][1] - h[0][1]) < 0.5 && t - (blow.get(q.id) ?? -1e9) > 8 * TICK_RATE) frozen++;
    }
  }
  assert(frozen <= 2, `${frozen} squad-seconds frozen`);
  return `${frozen} of ${total} squad-seconds marching or fighting were frozen`;
});

await check('AIs take to the sea on an archipelago', () => {
  // every surviving AI must have built a harbour at some point (one may since have lost it in a war)
  const st = createMatch({ seed: 'aisea', mode: 'sp', size: 'medium', type: 'islands', players: ais(4) }), built = new Set();
  for (let t = 0; t < 7 * 60 * TICK_RATE && !st.over; t++) {
    step(st, null);
    if (t % TICK_RATE === 0) for (const R of st.regions) if (R.owner > 0 && R.buildings.includes('harbour')) built.add(R.owner);
  }
  const m = st.map, alive = st.nations.filter(N => N.id > 0 && N.alive);
  const spread = alive.filter(N => new Set(st.regions.filter(R => R.owner === N.id).map(R => m.regions[R.id].island)).size >= 2).length;
  assert(alive.every(N => built.has(N.id)), 'a surviving AI never built a harbour: built by ' + [...built].join(','));
  assert(spread >= 2, `only ${spread} AIs hold land on a second island`);
  return `regions ${alive.map(N => st.regions.filter(R => R.owner === N.id).length).join(', ')} · ${spread} of ${alive.length} hold land on 2+ islands`;
});

await check('multiplayer playout absorbs network jitter', () => {
  // Turns leave the server every 50 ms and reach the player 80-120 ms later, in order as over TCP, with a 200 ms
  // hold-up on 2% of packets. Frames run at 60 fps, except for 4 s in the middle while the tab is hidden.
  let clock = 0, seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const conn = { h: null, on(h) { this.h = h; return () => {}; }, send() {} };
  const s = new NetSession(conn, { seed: 'net', mode: '1v1', mapType: 'continent', code: 'TEST', you: 1,
    players: [{ slot: 1, name: 'A', ai: null }, { slot: 2, name: 'B', ai: null }] }, () => clock);
  const TURNS = 1600, FRAME = 1000 / 60, HIDE = [40000, 44000], arrive = [];
  for (let n = 0, last = 0; n < TURNS; n++) { last = Math.max(last, n * 50 + 80 + 40 * rnd() + (rnd() < 0.02 ? 200 : 0)); arrive.push(last); }
  let next = 0, frames = 0, stalls = 0, prev = 0, backlog = 0; const delay = [];
  for (let t = 0; t < TURNS * 50 + 1000; t += FRAME) {
    while (next < TURNS && arrive[next] <= t) { clock = arrive[next]; conn.h({ t: 'turn', n: next, c: [] }); next++; }
    if (t >= HIDE[0] && t < HIDE[1]) continue;
    clock = t; const before = s.state.tick; s.update(FRAME);
    for (let k = before; k < s.state.tick; k++) if (t < HIDE[0]) delay.push(t - k * 50);
    const vis = s.state.tick - 1 + s.alpha();
    if (t > 3000 && (t < HIDE[0] || t > HIDE[1] + 2000) && next < TURNS) { frames++; if (vis <= prev) stalls++; }
    if (t > HIDE[1] + 2000 && t < HIDE[1] + 2100) backlog = s.queue.length;
    prev = vis;
  }
  assert(s.state.tick === TURNS, `ran ${s.state.tick} of ${TURNS} turns`);
  assert(stalls / frames < 0.02, `the picture froze on ${stalls} of ${frames} frames`);
  delay.sort((a, b) => a - b);
  const med = delay[delay.length >> 1];
  assert(med < 300, `turns ran ${Math.round(med)} ms after the server sent them`);
  assert(backlog < 10, `still ${backlog} turns behind 2 s after the tab came back`);
  return `${(100 * stalls / frames).toFixed(1)}% frames held, turns shown ${Math.round(med)} ms after sending (network 80-120 ms)`;
});

await check('multiplayer server: rooms, lockstep turns, commands', async () => {
  if (typeof WebSocket === 'undefined') return 'skipped: this Node has no WebSocket client';
  const port = 18000 + Math.floor(Math.random() * 2000);
  const srv = spawn(process.execPath, [path.join(ROOT, 'server/server.js')], { env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    await new Promise((res, rej) => { srv.stdout.on('data', d => /Warbox server/.test(d) && res()); srv.on('exit', c => rej(new Error('server exited ' + c))); setTimeout(() => rej(new Error('server did not start')), 5000); });
    const open = () => new Promise((res, rej) => { const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`); ws.inbox = []; ws.onmessage = e => ws.inbox.push(JSON.parse(e.data)); ws.onopen = () => res(ws); ws.onerror = rej; });
    const wait = async (ws, pred, ms = 4000) => { const end = Date.now() + ms; for (;;) { const m = ws.inbox.find(pred); if (m) return m; if (Date.now() > end) throw new Error('timed out waiting for a message'); await new Promise(r => setTimeout(r, 20)); } };
    const send = (ws, m) => ws.send(JSON.stringify(m));
    const a = await open(), b = await open();
    send(a, { t: 'create', mode: '1v1', mapType: 'continent', name: 'Ann' });
    const code = (await wait(a, m => m.t === 'welcome')).code;
    send(b, { t: 'join', code, name: 'Ben' }); await wait(b, m => m.t === 'welcome');
    send(a, { t: 'start' }); assert((await wait(a, m => m.t === 'error')).msg, 'started before everyone was ready');
    send(a, { t: 'ready', on: true }); send(b, { t: 'ready', on: true }); await new Promise(r => setTimeout(r, 100));
    send(a, { t: 'start' });
    const sa = await wait(a, m => m.t === 'start'), sb = await wait(b, m => m.t === 'start');
    assert(sa.seed === sb.seed && sa.you === 1 && sb.you === 2, 'start messages disagree');
    send(b, { t: 'cmd', c: { type: 'recruit', region: 3, role: 'line', p: 1 } });
    send(b, { t: 'cmd', c: { type: 'grant', gold: 9999 } });
    send(b, { t: 'cmd', c: { type: 'trade', give: 'food', get: 'gold' } });
    await wait(a, m => m.t === 'turn' && m.c.some(c => c.type === 'trade'));
    const cmds = a.inbox.filter(m => m.t === 'turn').flatMap(m => m.c), turn = a.inbox.find(m => m.t === 'turn' && m.c.length);
    assert(cmds.length === 2 && cmds[0].type === 'recruit' && cmds[0].p === 2 && cmds[1].give === 'food' && cmds[1].get === 'gold',
      'the server must stamp the sender, keep known commands and drop unknown ones: ' + JSON.stringify(cmds));
    const tb = await wait(b, m => m.t === 'turn' && m.n === turn.n);
    assert(JSON.stringify(tb.c) === JSON.stringify(turn.c), 'clients received different turns');
    a.close(); b.close();
    return `room ${code}, turn ${turn.n}`;
  } finally { srv.kill(); }
});

console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
