// npm test: the checks that must always hold. Takes about a minute and a half.
//   determinism · save/load · fair mirrored maps · custom maps · command validation · ages and doctrines · AI matches · network playout · online rooms · multiplayer server · one-file build
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { createMatch, step } from '../src/sim/sim.js';
import { serialize, deserialize, checksum, STATE_VERSION } from '../src/sim/state.js';
import { mirrorsOf } from '../src/sim/regions.js';
import { validate } from '../src/sim/commands.js';
import { atWar, spawnSquad, unitHp } from '../src/sim/units.js';
import { VERSION, T, TICK_RATE, ECON_YIELD, LEVEL_MULT, HARBOUR_YIELD, ALLIANCE, AGES, AGE_PERKS, DOCTRINES, DOCTRINE, DOCTRINE_NEXT, DOCTRINE_KINDS,
  ROLES, KEEP, FORT, BUILDINGS, CLAIM, RECRUIT, REINFORCE } from '../src/config.js';
import { incomeOf, hooks, econYield, harbourYield, slotsOf, freeSlots, claimDistance, completeAge, recruitCost, buildingCost, setWar } from '../src/sim/world.js';
import { perk, squadSize, towerOf, wallScale, tradeGet, recruitTicks, moveMult, militiaSize, militiaCooldown, freeRegions, doctrineOffer, doctrineRefusal,
  doctrineInfo, doctrineAge, doctrineParent, wallDamageMult, fieldRefillTime, homeDefence } from '../src/sim/ages.js';
import { NetSession, matchFromStart } from '../src/net/client.js';
import { CloudConnection, NET } from '../src/net/cloud.js';
import { FakeRealtime } from './fake_realtime.mjs';
import { doctrineFit } from '../src/sim/ai_match.js';
import { looksOf, rankOf } from '../src/client/profile.js';
import { mapChecks } from './maps.mjs';
import { shipChecks } from './ships.mjs';
import { planeChecks, airfields } from './planes.mjs';
import { cinemaChecks } from './cinema.mjs';
import { lessonChecks } from './lessons.mjs';
import { toyChecks } from './toys.mjs';
import { build, needs } from '../tools/build.mjs';
import { generateMap } from '../src/sim/mapgen.js';
import { Draft } from '../src/editor/draft.js';
import { encodeMap } from '../src/sim/mapcode.js';
import { cooked, everyModel, recipe } from '../src/render3d/recipes.js';
import { blankMap, customMap, fromGenerated, mapPrint } from '../src/sim/custommap.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
let count = 0;
async function check(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;   // ONLY=boats npm test: just the checks named so
  if (process.env.PART) { const [a, b] = process.env.PART.split('/').map(Number); if (count++ % b !== a - 1) return; }   // PART=1/4: every fourth check, to run four parts side by side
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

await mapChecks(check, assert);

await check('a few regions hold two or three buildings; farms, mills and markets grow with the town', () => {
  // slots: one bandit stronghold with three (two on Large and in multiplayer, three on Huge), three to six contested regions with two
  const seen = [];
  for (const [mode, size, n, holds, twos] of [['sp', 'small', 4, 1, 3], ['sp', 'medium', 5, 1, 3], ['sp', 'large', 8, 2, 4], ['sp', 'huge', 8, 3, 6], ['mp', 'medium', 2, 2, 4], ['mp', 'medium', 4, 2, 4]])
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

// ---------------------------------------------------------------- ages and doctrines (2.9)
// A nation driven by hand through the ages: grant what the next age costs, ask for it, wait, then pick a doctrine.
function advance(st, n, doctrine) {
  const N = st.nations[n], to = N.age + 1;
  for (const k of ['food', 'wood', 'gold']) N.res[k] += 3000;
  run(st, 1, s => s.tick === st.tick ? [{ p: n, type: 'age' }] : null);
  for (let t = 0; t < 40 * TICK_RATE && N.age < to; t++) step(st, null);
  assert(N.age === to, `the ${AGES[to].name} Age did not arrive`);
  const id = doctrine || doctrineOffer(N.doctrines, to)[0].id;
  run(st, 1, s => s.tick === st.tick ? [{ p: n, type: 'doctrine', id }] : null);
  assert(N.doctrines.includes(id) && !N.pending, `the doctrine ${id} was not taken`);
}
const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps * Math.max(1, Math.abs(b));
const handPlayed = seed => {
  const st = createMatch({ seed, mode: 'sp', size: 'small', players: [{ name: 'Me', human: true, team: 1, color: 1 }, ...ais(2).map((p, i) => ({ ...p, team: i + 2, color: i + 2 }))] });
  for (const N of st.nations.slice(2)) N.ai.noAge = true;   // rivals stay in the Medieval Age, so no age is cheaper for being known
  return run(st, 1);
};

await check('each age brings its bonuses when it arrives', () => {
  const st = handPlayed('perks'), N = st.nations[1], m = st.map, cap = st.regions[N.capital];
  const give = () => { for (const k of ['food', 'wood', 'gold']) N.res[k] += 3000; };
  const cmd = c => { const why = validate(st, { p: 1, ...c }); if (!why) run(st, 1, s => s.tick === st.tick ? [{ p: 1, ...c }] : null); return why; };
  // claim the nearest free village for a town of our own, and grow it to level 3
  give();
  const town = st.regions[m.regions[N.capital].adj.find(a => st.regions[a].owner === 0 && !st.regions[a].camp)];
  assert(!cmd({ type: 'claim', region: town.id }), 'could not claim a village');
  run(st, 8 * TICK_RATE);
  assert(town.owner === 1, 'the claim did not finish');
  cmd({ type: 'develop', region: town.id }); cmd({ type: 'develop', region: town.id });
  assert(town.level === 3 && /fully grown until the Industrial Age/.test(cmd({ type: 'develop', region: town.id }) || ''), 'a Medieval town should stop at level 3');
  const guard = st.squads.find(q => q.n === 1 && q.role === 'line'), guardHp = guard._m[0].mhp;
  assert(guard.size === ROLES.line.size, 'the starting guard is not a normal squad');
  // Gunpowder: cannon towers, bigger squads, better trades, more land before over-extension, quicker boats
  const keep0 = cap.mhp;
  advance(st, 1, 'fortified');
  assert(squadSize(st, 1, 'line') === ROLES.line.size + 2 && squadSize(st, 1, 'ranged') === ROLES.ranged.size + 2 && squadSize(st, 1, 'shock') === ROLES.shock.size, 'Line and Ranged squads should grow by 2');
  assert(guard.size === ROLES.line.size + 2, 'a squad from before the age did not grow');
  assert(near(guard._m[0].mhp, guardHp * AGES[1].stat), 'soldiers should be 25% stronger');
  const keep = towerOf(st, 1, true);
  assert(near(keep.range, KEEP.range * AGE_PERKS.towerRange[1]) && keep.range > ROLES.siege.range && near(keep.dmg, KEEP.dmg * AGES[1].stat * AGE_PERKS.towerDmg[1]), 'the keep did not get cannon towers');
  assert(near(cap.mhp, keep0 * AGES[1].stat * AGE_PERKS.walls[1]), `the keep's walls should be ${AGES[1].stat * AGE_PERKS.walls[1]}x: ${keep0} -> ${cap.mhp}`);
  N.res.wood = 500; const g0 = N.res.gold; cmd({ type: 'trade', give: 'wood', get: 'gold' });
  assert(Math.round(N.res.gold - g0) === AGE_PERKS.tradeGet[1], `a trade should bring back ${AGE_PERKS.tradeGet[1]}`);
  assert(perk(st, 1, 'freeRegions') === 9 && perk(st, 1, 'boatLoad') < 1, 'over-extension and boats did not change');
  // a squad standing in our town away from any barracks does not refill yet
  const M = m.regions[town.id], hurt = spawnSquad(st, 1, 'line', M.cx, M.cy + 1, { count: 6 });
  run(st, 12 * TICK_RATE);
  assert(hurt._m.filter(s => s.hp > 0).length === 6, 'a squad refilled away from a barracks before the Industrial Age');
  // Industrial: busier buildings, faster building, level 4 towns, refills in our own land
  const y0 = econYield(st, town, 'market');
  advance(st, 1, 'industry');   // after Fortified Towns the offer is Supply Lines, Star Forts or Heavy Industry
  assert(near(econYield(st, town, 'market'), y0 * AGE_PERKS.econ[2]), 'markets should produce 40% more');
  give(); cmd({ type: 'build', region: town.id, kind: 'market' });
  assert(town.build && town.build.total === Math.round(BUILDINGS.market.time * AGE_PERKS.buildTime[2] * TICK_RATE), 'building should take 40% less time');
  run(st, 10 * TICK_RATE);
  give(); assert(!cmd({ type: 'develop', region: town.id }) && town.level === 4, 'a town could not reach level 4 in the Industrial Age');
  assert(slotsOf(st, town) === (m.regions[town.id].slots || 1), 'a level 4 town has an extra slot before the Modern Age');
  run(st, 12 * TICK_RATE);
  assert(hurt._m.filter(s => s.hp > 0).length >= 8, `a squad in our own land should refill: ${hurt._m.filter(s => s.hp > 0).length} of ${hurt.size}`);
  // Modern: an extra slot in level 4 towns, claims two regions out, faster recruiting and longer queues, long-range siege, lighter upkeep
  // a village two regions out (past a free one); villages the rivals took are handed back for the check
  let far = null;
  for (const o of st.regions.filter(R => R.owner === 1)) for (const a of m.regions[o.id].adj) for (const b of m.regions[a].adj)
    if (!far && !st.regions[a].capital && st.regions[a].owner !== 1 && !st.regions[b].capital && !st.regions[b].camp && st.regions[b].owner !== 1 && !m.regions[b].adj.some(x => st.regions[x].owner === 1)) far = { a, b };
  assert(far, 'no village two regions out on this map');
  const free = () => { for (const r of [far.a, far.b]) Object.assign(st.regions[r], { owner: 0, buildings: [], build: null, queue: [], hp: 0, mhp: 0, claim: null, capture: null, level: 1 }); st.terrVer++; };
  free(); give();
  assert(/next to your land/.test(cmd({ type: 'claim', region: far.b }) || ''), 'a region two away could be claimed before the Modern Age');
  advance(st, 1, 'homeguard');
  const eat = st.soldiers.filter(s => s.n === 1).reduce((a, s) => a + RECRUIT[s.role].upkeep, 0) - st.squads.filter(q => q.n === 1 && q.militia).reduce((a, q) => a + RECRUIT.line.upkeep * q._m.length, 0);
  assert(near(incomeOf(st, 1).upkeep, eat * AGE_PERKS.upkeep[3]), 'soldiers should eat 25% less');
  assert(slotsOf(st, town) === (m.regions[town.id].slots || 1) + 1 && freeSlots(st, town) === slotsOf(st, town) - town.buildings.length, 'a level 4 town should gain a building slot');
  give(); assert(!cmd({ type: 'build', region: town.id, kind: 'barracks' }), 'the extra slot could not be built on');
  free(); give();
  assert(claimDistance(st, far.b, 1) === 2 && !cmd({ type: 'claim', region: far.b }), 'a region two away could not be claimed');
  assert(st.regions[far.b].claim.total === Math.round(CLAIM.time * AGE_PERKS.claimTime[3] * TICK_RATE), 'claims should be faster');
  give();
  for (let k = 0; k < AGE_PERKS.queue[3]; k++) assert(!cmd({ type: 'recruit', region: N.capital, role: 'line' }), `squad ${k + 1} did not fit in the queue`);
  assert(/queue is full \(8\)/.test(cmd({ type: 'recruit', region: N.capital, role: 'line' }) || ''), 'the queue should hold 8');
  assert(cap.queue[0].total === Math.round(RECRUIT.line.time * AGE_PERKS.recruitTime[3] * TICK_RATE), 'recruiting should be faster');
  assert(near(hooks.rangeMult(st, { role: 'siege', n: 1 }), AGE_PERKS.siegeRange[3]) && ROLES.siege.range * AGE_PERKS.siegeRange[3] > KEEP.range * AGE_PERKS.towerRange[3], 'siege should outrange every tower');
  return `squads ${guard.size}, keep range ${keep.range.toFixed(1)}, town level ${town.level} with an extra slot, claimed two regions out`;
});

await check('saves made in each age replay identically, and older saves load', () => {
  const st = createMatch({ seed: 'agesave', mode: 'sp', size: 'small', players: ais(3) }), N = st.nations[1];
  N.ai.personality = 'architect';   // races through the ages
  const ages = [];
  for (let age = 0; age <= 3; age++) {
    if (age > 0) {   // a rich nation's AI takes itself to the next age and picks its own doctrine
      for (let t = 0; t < 90 * TICK_RATE && (N.age < age || N.pending); t++) { if (t % TICK_RATE === 0 && N.res.gold < 3000) for (const k of ['food', 'wood', 'gold']) N.res[k] += 1500; step(st, null); }
      assert(N.age === age && !N.pending, `the AI did not reach the ${AGES[age].name} Age`);
    }
    const copy = deserialize(serialize(st));
    assert(checksum(copy) === checksum(st), `checksum changed on load in the ${AGES[age].name} Age`);
    run(st, 20 * TICK_RATE); run(copy, 20 * TICK_RATE);
    assert(checksum(copy) === checksum(st), `a save from the ${AGES[age].name} Age diverged after loading`);
    ages.push(AGES[age].name);
  }
  // a save from before 2.9 (state version 4): old stat steps and 12-strong lines are brought up to date
  const OLD = [1, 1.5, 2.2, 3.2], raw = JSON.parse(serialize(st)); raw.version = 4;
  const ageOfN = n => raw.nations[n] ? raw.nations[n].age : 0;
  for (const u of raw.soldiers) { const r = OLD[ageOfN(u.n)] / AGES[ageOfN(u.n)].stat * (u.role === 'shock' && raw.nations[u.n].doctrines.includes('blitz') ? 1.25 / 1.3 : 1); u.hp *= r; u.mhp *= r; }
  for (const R of raw.regions) if (R.mhp > 0) { const a = ageOfN(R.owner), r = OLD[a] / (AGES[a].stat * AGE_PERKS.walls[a]); R.hp *= r; R.mhp *= r; }
  for (const q of raw.squads) if (!q.militia && !q.bandit && (q.role === 'line' || q.role === 'ranged') && q.size === ROLES[q.role].size + AGE_PERKS.squadExtra[ageOfN(q.n)]) q.size = ROLES[q.role].size;
  raw.nations[1].doctrines.push('railways');   // a doctrine that no longer exists
  const back = deserialize(JSON.stringify(raw));
  assert(back.version === STATE_VERSION, 'an old save was not brought up to date');
  for (let i = 0; i < st.soldiers.length; i++) assert(near(back.soldiers[i].mhp, st.soldiers[i].mhp, 1e-9), 'an old save loaded with the wrong soldier health');
  assert(back.squads.every((q, i) => q.size === st.squads[i].size), 'an old save kept its old squad sizes');
  run(back, 10 * TICK_RATE);
  return `saved and replayed in ${ages.join(', ')}; a version 4 save loads`;
});

await check('the AI reaches the late ages and picks the new doctrines', () => {
  const st = createMatch({ seed: 'late', mode: 'sp', size: 'small', players: ais(4), victory: 'endless' });
  let top = 0;
  for (let t = 0; t < 11 * 60 * TICK_RATE; t++) { step(st, null); if (t % TICK_RATE === 0) for (const R of st.regions) top = Math.max(top, R.owner > 0 ? R.level : 0); }
  const ages = st.nations.slice(1).map(N => N.age), docs = st.nations.slice(1).flatMap(N => N.doctrines);
  const all = Object.values(DOCTRINES).flat(), kinds = new Set(docs.map(id => all.find(d => d.id === id).kind));
  assert(ages.includes(3), 'no AI reached the Modern Age: ' + ages.join(','));   // two did before 2.11, when the Opportunist always took Heavy Industry
  assert(top >= 4, 'no AI grew a town to level 4');
  assert(docs.every(id => all.some(d => d.id === id)) && kinds.size === 3, 'the AIs did not use attack, defence and economy doctrines: ' + docs.join(','));
  const follow = docs.filter(id => doctrineParent(id)).length;
  assert(follow >= 2, 'the AIs took almost no follow-ups: ' + docs.join(','));
  return `ages ${ages.join(', ')} · doctrines ${[...new Set(docs)].length} different, ${follow} follow-ups · top town level ${top}`;
});

await check('on every difficulty the AI claims two regions out, grows level 4 towns and fills their extra slot', () => {
  const notes = [];
  for (const difficulty of ['easy', 'normal', 'hard']) {
    const st = createMatch({ seed: 'modern-' + difficulty, mode: 'sp', size: 'small', players: [{ name: 'AI', team: 1, color: 1, ai: { personality: 'merchant', difficulty } }, { name: 'Far', team: 2, color: 2, human: true }] });
    const N = st.nations[1], m = st.map;
    for (let age = 1; age <= 3; age++) { completeAge(st, N); for (let t = 0; t < 10 * TICK_RATE && N.pending; t++) step(st, null); assert(!N.pending, `the ${difficulty} AI did not pick a doctrine`); }
    // every free village next to its land is a bandit ruin, so the only land it can claim is two regions out
    for (const R of st.regions) if (R.owner === 0 && !R.camp && m.regions[R.id].adj.some(a => st.regions[a].owner === 1)) R.camp = true;
    let far = 0, slot = false; const seen = new WeakSet();
    for (let t = 0; t < 150 * TICK_RATE; t++) {
      if (t % TICK_RATE === 0) for (const k of ['food', 'wood', 'gold']) N.res[k] = Math.max(N.res[k], 4000);
      step(st, null);
      for (const R of st.regions) {
        if (R.claim && R.claim.by === 1 && !seen.has(R.claim)) { seen.add(R.claim); if (claimDistance(st, R.id, 1) === 2) far++; }
        if (R.owner === 1 && !R.capital && R.level >= 4 && R.buildings.length > (m.regions[R.id].slots || 1)) slot = true;
      }
    }
    const lvl4 = st.regions.filter(R => R.owner === 1 && R.level >= 4).length;
    assert(far > 0, `the ${difficulty} AI never claimed land two regions out`);
    assert(lvl4 > 0, `the ${difficulty} AI grew no level 4 town`);
    assert(slot, `the ${difficulty} AI never built in a level 4 town's extra slot`);
    notes.push(`${difficulty}: ${far} far claims, ${lvl4} level 4 towns`);
  }
  return notes.join(' · ');
});

await check('every doctrine does what it says', () => {
  const fresh = () => handPlayed('docs');
  const take = (st, id) => { const age = +Object.keys(DOCTRINES).find(a => DOCTRINES[a].some(d => d.id === id)), N = st.nations[1]; N.pending = age; run(st, 1, s => s.tick === st.tick ? [{ p: 1, type: 'doctrine', id }] : null); assert(N.doctrines.includes(id), id + ' was not taken'); };
  const out = [];
  { // Conscription: cheaper and quicker Line and Ranged
    const st = fresh(), c0 = recruitCost(st, 1, 'line').gold, t0 = recruitTicks(st, 1, 'ranged', TICK_RATE), s0 = recruitCost(st, 1, 'shock').gold;
    take(st, 'conscription');
    assert(near(recruitCost(st, 1, 'line').gold, Math.round(c0 * DOCTRINE.conscription.cost), 0.02) && recruitCost(st, 1, 'shock').gold === s0 && recruitTicks(st, 1, 'ranged', TICK_RATE) === Math.round(t0 * DOCTRINE.conscription.time), 'Conscription');
    out.push('conscription');
  }
  { // Fortified Towns: cheap forts with strong walls and towers
    const st = fresh(), N = st.nations[1], f0 = buildingCost(st, 1, 'fort').wood, w0 = wallScale(st, 1, false), d0 = towerOf(st, 1, false).dmg;
    take(st, 'fortified');
    assert(buildingCost(st, 1, 'fort').wood === Math.round(f0 * DOCTRINE.fortified.cost) && near(wallScale(st, 1, false), w0 * DOCTRINE.fortified.walls) && near(towerOf(st, 1, false).dmg, d0 * DOCTRINE.fortified.towers) && near(wallScale(st, 1, true), AGES[N.age].stat * AGE_PERKS.walls[N.age]), 'Fortified Towns');
    out.push('fortified');
  }
  { // Mercantilism: richer markets and harbours, better trades
    const st = fresh(), cap = st.regions[st.nations[1].capital];
    const mk0 = econYield(st, cap, 'market'), fm0 = econYield(st, cap, 'farm'), h0 = harbourYield(st, cap).gold;
    take(st, 'mercantile');
    assert(near(econYield(st, cap, 'market'), mk0 * DOCTRINE.mercantile.yield) && near(econYield(st, cap, 'farm'), fm0) && near(harbourYield(st, cap).gold, h0 * DOCTRINE.mercantile.yield) && tradeGet(st, 1) === DOCTRINE.mercantile.trade, 'Mercantilism');
    out.push('mercantile');
  }
  { // Supply Lines: faster everywhere, refills outside our land
    const st = fresh(), m0 = moveMult(st, 1, false);
    const quiet = R => st.squads.every(q => q.n !== 0 || (q.x - st.map.regions[R.id].cx) ** 2 + (q.y - st.map.regions[R.id].cy) ** 2 > 100);
    const other = st.regions.find(R => R.owner === 0 && !R.camp && quiet(R)), M = st.map.regions[other.id];
    take(st, 'supply'); st.nations[1].age = 2;
    assert(near(moveMult(st, 1, false), m0 * AGES[2].speed * DOCTRINE.supply.speed), 'Supply Lines speed');
    const sq = spawnSquad(st, 1, 'line', M.cx, M.cy, { count: 5 }); st.nations[1].res.gold = st.nations[1].res.wood = 2000;
    run(st, 12 * TICK_RATE);
    assert(sq._m.filter(s => s.hp > 0).length >= 6, `Supply Lines: a squad outside our land should refill (${sq._m.filter(s => s.hp > 0).length})`);
    out.push('supply');
  }
  { // Trench Warfare: less damage taken in our own land
    const st = fresh(), M = st.map.regions[st.nations[1].capital], other = st.regions.find(R => R.owner === 0), O = st.map.regions[other.id];
    const at = (x, y) => hooks.defenceMult(st, { n: 1, x, y });
    const home0 = at(M.cx, M.cy);
    take(st, 'trenches');
    assert(near(at(M.cx, M.cy), home0 * DOCTRINE.trenches.defence) && at(O.cx, O.cy) === 1, 'Trench Warfare');
    out.push('trenches');
  }
  { // Heavy Industry: more of every income
    const st = fresh(), i0 = incomeOf(st, 1);
    take(st, 'industry');
    const i1 = incomeOf(st, 1);
    assert(near(i1.gold, i0.gold * DOCTRINE.industry.income, 0.01) && near(i1.wood, i0.wood * DOCTRINE.industry.income, 0.01), 'Heavy Industry');
    out.push('industry');
  }
  { // Blitzkrieg: tougher, harder-hitting Shock that takes towns twice as fast
    const st = fresh(), h0 = unitHp(st, 1, 'shock'), l0 = unitHp(st, 1, 'line');
    take(st, 'blitz');
    assert(near(unitHp(st, 1, 'shock'), h0 * DOCTRINE.blitz.hp) && near(unitHp(st, 1, 'line'), l0) && near(hooks.damageMult(st, { role: 'shock', n: 1 }), DOCTRINE.blitz.dmg), 'Blitzkrieg strength');
    const prog = blitz => {   // two nations' shock troops each stand alone in an undefended village of the other side
      const s2 = fresh(); if (blitz) take(s2, 'blitz');
      const R = s2.regions.find(X => X.owner === 0 && !X.camp), M = s2.map.regions[R.id];
      R.owner = 2; R.level = 1; s2.terrVer++; setWar(s2, 1, 2, true); s2.nations[1].rel[2] = s2.nations[2].rel[1] = 'war';
      spawnSquad(s2, 1, 'shock', M.cx, M.cy, {});
      run(s2, 3 * TICK_RATE);
      return R.capture ? R.capture.prog : R.owner === 1 ? 1 : 0;
    };
    const slow = prog(false), fast = prog(true);
    assert(fast > slow * 1.6, `Blitzkrieg capture: ${slow.toFixed(3)} without, ${fast.toFixed(3)} with`);
    out.push('blitz');
  }
  { // Home Guard: twice the militia, twice as often, at full strength
    const st = fresh(), s0 = militiaSize(st, 1, false), c0 = militiaCooldown(st, 1, true), h0 = unitHp(st, 1, 'line', true);
    take(st, 'homeguard');
    assert(militiaSize(st, 1, false) === s0 * 2 && near(militiaCooldown(st, 1, true), c0 / 2) && near(unitHp(st, 1, 'line', true), unitHp(st, 1, 'line', false)) && h0 < unitHp(st, 1, 'line', true), 'Home Guard');
    out.push('homeguard');
  }
  { // Planned Economy: half the upkeep, no over-extension cost
    const st = fresh(), u0 = incomeOf(st, 1).upkeep;
    take(st, 'planned');
    assert(near(incomeOf(st, 1).upkeep, u0 * DOCTRINE.planned.upkeep) && freeRegions(st, 1) === Infinity, 'Planned Economy');
    out.push('planned');
  }
  return out.length + ' doctrines';
});

// ---------------------------------------------------------------- doctrine paths (2.10)
// The doctrine picked in one age decides the next age's offer: its follow-up takes the place of the standard doctrine
// of its kind. `walk` plays a nation through the ages by hand, checking that each pick is on offer when it is made.
const offerIds = (doctrines, age) => doctrineOffer(doctrines, age).map(d => d.id).join(',');
function pickDoctrine(st, n, id) {
  const N = st.nations[n], why = validate(st, { p: n, type: 'doctrine', id });
  assert(!why, `${id} was refused: ${why}`);
  run(st, 1, s => s.tick === st.tick ? [{ p: n, type: 'doctrine', id }] : null);
  assert(N.doctrines.includes(id) && !N.pending, `the doctrine ${id} was not taken`);
}
const walk = (st, ...ids) => { for (const id of ids) { completeAge(st, st.nations[1]); pickDoctrine(st, 1, id); } return st; };
// a match with the human nation one pick short of `last`: the path before it is taken, and the age that offers it has arrived
const before = (seed, last, ...path) => { const st = walk(handPlayed(seed), ...path); completeAge(st, st.nations[1]); assert(offerIds(st.nations[1].doctrines, st.nations[1].pending).includes(last), `${last} is not on offer`); return st; };

await check('each doctrine leads to the expected offer next age', () => {
  const NEXT = {
    conscription: 'levy,trenches,industry', fortified: 'supply,starforts,industry', mercantile: 'supply,trenches,companies',
    supply: 'motorised,homeguard,planned', trenches: 'blitz,depth,planned', industry: 'blitz,homeguard,production',
    levy: 'mobilisation,homeguard,planned', starforts: 'blitz,bunkers,planned', companies: 'blitz,homeguard,worldtrade',
  };
  assert(offerIds([], 1) === 'conscription,fortified,mercantile' && offerIds([], 2) === 'supply,trenches,industry' && offerIds([], 3) === 'blitz,homeguard,planned', 'the standard offers changed');
  for (const [id, want] of Object.entries(NEXT)) {
    const age = doctrineAge(id) + 1, got = offerIds(Object.freeze([id]), age);
    assert(got === want, `after ${id} the offer should be ${want}, not ${got}`);
    // only the pick of the age before counts, wherever it is in the list
    const earlier = age === 3 ? ['mercantile'] : [];
    assert(offerIds([...earlier, id], age) === want && offerIds([id, ...earlier], age) === want, `the offer after ${id} depends on other picks`);
  }
  // every offer is one attack, one defence and one economy doctrine of that age; every doctrine is on some path
  const seen = new Set(), ends = new Set();
  for (const a of DOCTRINES[1]) for (const b of doctrineOffer([a.id], 2)) for (const c of doctrineOffer([a.id, b.id], 3)) {
    for (const [age, list] of [[1, []], [2, [a.id]], [3, [a.id, b.id]]]) {
      const offer = doctrineOffer(list, age);
      assert(offer.map(d => d.kind).join(',') === DOCTRINE_KINDS.join(',') && offer.every(d => doctrineAge(d.id) === age), `a bad offer after ${list.join(',')}`);
      offer.forEach(d => seen.add(d.id));
    }
    ends.add([a.id, b.id, c.id].join(','));
  }
  const all = Object.values(DOCTRINES).flat();
  assert(seen.size === all.length && all.length <= 18, `${seen.size} of ${all.length} doctrines can be reached`);
  assert(Object.entries(DOCTRINE_NEXT).every(([from, to]) => doctrineParent(to) === from && doctrineAge(to) === doctrineAge(from) + 1), 'a follow-up is not in the age after its doctrine');
  // doctrines from saves before 2.9 lead nowhere, and there is no offer outside the three ages
  assert(offerIds(['railways'], 3) === offerIds([], 3) && offerIds(['barrage'], 3) === offerIds([], 3) && doctrineOffer([], 0).length === 0 && doctrineOffer([], 4).length === 0, 'old doctrines or other ages gave an offer');
  return `${all.length} doctrines, ${ends.size} different paths`;
});

await check('a doctrine that is not on offer is refused, with the reason', () => {
  const st = handPlayed('refuse'), N = st.nations[1], ask = id => validate(st, { p: 1, type: 'doctrine', id });
  assert(/No doctrine/.test(ask('conscription') || ''), 'a doctrine could be chosen with none to choose');
  walk(st, 'conscription');
  completeAge(st, N);   // Industrial: Mass Levy, Trench Warfare, Heavy Industry
  const why = { supply: ask('supply'), starforts: ask('starforts'), blitz: ask('blitz'), old: ask('railways'), none: ask(undefined) };
  assert(why.supply === 'Mass Levy takes the place of Supply Lines, because you chose Conscription.', 'replaced doctrine: ' + why.supply);
  assert(why.starforts === 'Star Forts follows Fortified Towns, which you did not choose.', 'another path: ' + why.starforts);
  assert(why.blitz === 'Not a choice for this age.' && why.old === why.blitz && why.none === why.blitz, 'another age: ' + why.blitz);
  for (const id of ['levy', 'trenches', 'industry']) assert(ask(id) === null, id + ' is on offer but was refused');
  // sent anyway (as a cheating client might), the command changes nothing and the choice stays open
  run(st, 1, s => s.tick === st.tick ? [{ p: 1, type: 'doctrine', id: 'supply' }, { p: 1, type: 'doctrine', id: 'starforts' }] : null);
  assert(!N.doctrines.includes('supply') && !N.doctrines.includes('starforts') && N.pending === 2, 'a refused doctrine was taken');
  pickDoctrine(st, 1, 'levy');
  completeAge(st, N);
  assert(/takes the place of Blitzkrieg, because you chose Mass Levy/.test(ask('blitz') || '') && ask('mobilisation') === null, 'the Modern offer after Mass Levy');
  return why.supply;
});

await check('every follow-up does what it says', () => {
  const out = [], war = st => { setWar(st, 1, 2, true); st.nations[1].rel[2] = st.nations[2].rel[1] = 'war'; };
  const quietRegion = st => st.regions.find(R => R.owner === 0 && !R.camp && !R.capital && st.squads.every(q => q.n === 1 || (q.x - st.map.regions[R.id].cx) ** 2 + (q.y - st.map.regions[R.id].cy) ** 2 > 196));
  // soldiers a hurt squad of three gets back in `secs` seconds, standing in region R
  const refills = (st, R, secs) => {
    const N = st.nations[1], M = st.map.regions[R.id], sq = spawnSquad(st, 1, 'line', M.cx, M.cy, { count: 3 });
    for (let t = 0; t < secs * TICK_RATE; t++) { for (const k of ['food', 'wood', 'gold']) N.res[k] = Math.max(N.res[k], 2000); step(st, null); }
    return sq._m.filter(s => s.hp > 0).length - 3;
  };
  // ticks between the shots of a town's towers once an enemy squad stands at the walls
  const towerGap = (st, R) => {
    war(st); const M = st.map.regions[R.id]; spawnSquad(st, 2, 'line', M.cx + 1.5, M.cy + 1.5, {});
    for (let t = 0; t < 3 * TICK_RATE; t++) { step(st, null); if (R.towerCd > 0) return R.towerCd + 1; }
    return 0;
  };
  { // Mass Levy: 4 more soldiers in every Line and Ranged squad, at the same price
    const st = before('levy', 'levy', 'conscription'), guard = st.squads.find(q => q.n === 1 && q.role === 'line');
    const l0 = squadSize(st, 1, 'line'), r0 = squadSize(st, 1, 'ranged'), s0 = squadSize(st, 1, 'shock'), g0 = guard.size, c0 = recruitCost(st, 1, 'line');
    pickDoctrine(st, 1, 'levy');
    assert(squadSize(st, 1, 'line') === l0 + DOCTRINE.levy.extra && squadSize(st, 1, 'ranged') === r0 + DOCTRINE.levy.extra && squadSize(st, 1, 'shock') === s0, 'Mass Levy squad sizes');
    assert(guard.size === g0 + DOCTRINE.levy.extra, `Mass Levy: a squad from before did not grow (${g0} -> ${guard.size})`);
    assert(JSON.stringify(recruitCost(st, 1, 'line')) === JSON.stringify(c0), 'Mass Levy changed the price');
    out.push('levy');
  }
  { // Star Forts: one more tower on forts and the keep, and defenders inside the walls take 30% less damage instead of 15%
    const st = before('star', 'starforts', 'fortified'), N = st.nations[1], R = quietRegion(st), K = st.map.regions[N.capital], F = st.map.regions[R.id];
    Object.assign(R, { owner: 1, buildings: ['fort'], level: 1 }); R.mhp = R.hp = FORT.hp * wallScale(st, 1, false); st.terrVer++;
    const at = M => hooks.defenceMult(st, { n: 1, x: M.cx, y: M.cy }), t0 = towerOf(st, 1, false), k0 = towerOf(st, 1, true), f0 = at(F), c0 = at(K);
    pickDoctrine(st, 1, 'starforts');
    assert(t0.towers === FORT.towers && k0.towers === KEEP.towers && towerOf(st, 1, false).towers === FORT.towers + DOCTRINE.starforts.towers && towerOf(st, 1, true).towers === KEEP.towers + DOCTRINE.starforts.towers, 'Star Forts towers');
    assert(near(f0, FORT.defence) && near(c0, KEEP.defence) && near(at(F), DOCTRINE.starforts.cover) && near(at(K), DOCTRINE.starforts.cover), `Star Forts cover: ${f0} -> ${at(F)}`);
    R.hp = 0; assert(at(F) === 1, 'Star Forts: defenders kept their cover after the fort fell');
    const gap = pick => { const s = before('star', 'starforts', 'fortified'); pickDoctrine(s, 1, pick); return towerGap(s, s.regions[s.nations[1].capital]); };
    const slow = gap('industry'), fast = gap('starforts');
    assert(slow > 0 && Math.abs(fast - slow * KEEP.towers / (KEEP.towers + DOCTRINE.starforts.towers)) <= 1, `Star Forts: the keep shoots every ${fast} ticks, against ${slow}`);
    out.push(`keep shots every ${slow} -> ${fast} ticks with Star Forts`);
  }
  { // Trading Companies: Markets and Harbours earn 40% more on top of Mercantilism, and a trade brings back 90
    const st = before('companies', 'companies', 'mercantile'), N = st.nations[1], cap = st.regions[N.capital];
    const mk0 = econYield(st, cap, 'market'), h0 = harbourYield(st, cap).gold, fm0 = econYield(st, cap, 'farm');
    pickDoctrine(st, 1, 'companies');
    assert(near(econYield(st, cap, 'market'), mk0 * DOCTRINE.companies.yield) && near(harbourYield(st, cap).gold, h0 * DOCTRINE.companies.yield) && near(econYield(st, cap, 'farm'), fm0), 'Trading Companies yields');
    N.res.wood = 500; const g0 = N.res.gold;
    run(st, 1, s => s.tick === st.tick ? [{ p: 1, type: 'trade', give: 'wood', get: 'gold' }] : null);
    assert(Math.round(N.res.gold - g0) === DOCTRINE.companies.trade, `Trading Companies: a trade brought back ${N.res.gold - g0}`);
    out.push('companies');
  }
  { // Total Mobilisation: Line and Ranged cost 25% less again and train twice as fast
    const st = before('mobilise', 'mobilisation', 'conscription', 'levy');
    const c0 = recruitCost(st, 1, 'line').gold, r0 = recruitCost(st, 1, 'ranged').wood, t0 = recruitTicks(st, 1, 'ranged', TICK_RATE), s0 = recruitCost(st, 1, 'shock'), ts0 = recruitTicks(st, 1, 'shock', TICK_RATE);
    pickDoctrine(st, 1, 'mobilisation');
    assert(Math.abs(recruitCost(st, 1, 'line').gold - c0 * DOCTRINE.mobilisation.cost) <= 1 && Math.abs(recruitCost(st, 1, 'ranged').wood - r0 * DOCTRINE.mobilisation.cost) <= 1, 'Total Mobilisation price');
    assert(Math.abs(recruitTicks(st, 1, 'ranged', TICK_RATE) - t0 * DOCTRINE.mobilisation.time) <= 1, 'Total Mobilisation training time');
    assert(JSON.stringify(recruitCost(st, 1, 'shock')) === JSON.stringify(s0) && recruitTicks(st, 1, 'shock', TICK_RATE) === ts0, 'Total Mobilisation changed Shock');
    const N = st.nations[1]; for (const k of ['food', 'wood', 'gold']) N.res[k] += 3000;
    run(st, 1, s => s.tick === st.tick ? [{ p: 1, type: 'recruit', region: N.capital, role: 'line' }] : null);
    assert(st.regions[N.capital].queue[0].total === recruitTicks(st, 1, 'line', TICK_RATE), 'the queue does not use the new training time');
    out.push('mobilisation');
  }
  { // Motorised Columns: 30% faster everywhere in place of Supply Lines' 15%, and field refills twice as fast
    const st = before('motor', 'motorised', 'fortified', 'supply'), m0 = moveMult(st, 1, false), h0 = moveMult(st, 1, true);
    pickDoctrine(st, 1, 'motorised');
    assert(near(moveMult(st, 1, false), m0 / DOCTRINE.supply.speed * DOCTRINE.motorised.speed) && near(moveMult(st, 1, true), h0 / DOCTRINE.supply.speed * DOCTRINE.motorised.speed), 'Motorised Columns speed');
    assert(near(fieldRefillTime(st, 1, false), REINFORCE.field * DOCTRINE.motorised.refill) && near(fieldRefillTime(st, 1, true), REINFORCE.field * DOCTRINE.motorised.refill), 'Motorised Columns refill time');
    const away = pick => { const s = before('motor', 'motorised', 'fortified', 'supply'); pickDoctrine(s, 1, pick); return refills(s, quietRegion(s), 20); };
    const slow = away('planned'), fast = away('motorised');
    assert(slow > 0 && fast >= slow * 1.6, `Motorised Columns: ${fast} soldiers back outside our land, against ${slow} with Supply Lines`);
    out.push(`${slow} -> ${fast} soldiers refilled away from home with Motorised Columns`);
  }
  { // Bunker Line: walls of forts and the keep take 40% less damage, and their towers shoot twice as fast
    const st = before('bunker', 'bunkers', 'fortified', 'starforts'), N = st.nations[1], cap = st.regions[N.capital];
    war(st);
    const hit = () => { const hp = cap.hp; hooks.damageStructure(st, cap.id, 100, 2); const d = hp - cap.hp; cap.hp = hp; return d; };
    const d0 = hit(), k0 = towerOf(st, 1, true).cd, f0 = towerOf(st, 1, false).cd;
    pickDoctrine(st, 1, 'bunkers');
    assert(near(d0, 100) && near(hit(), 100 * DOCTRINE.bunkers.walls), 'Bunker Line wall damage');
    assert(near(towerOf(st, 1, true).cd, k0 * DOCTRINE.bunkers.towerCd) && near(towerOf(st, 1, false).cd, f0 * DOCTRINE.bunkers.towerCd), 'Bunker Line tower speed');
    const gap = pick => { const s = before('bunker', 'bunkers', 'fortified', 'starforts'); pickDoctrine(s, 1, pick); return towerGap(s, s.regions[s.nations[1].capital]); };
    const slow = gap('planned'), fast = gap('bunkers');
    assert(slow > 0 && Math.abs(fast - slow * DOCTRINE.bunkers.towerCd) <= 1, `Bunker Line: the keep shoots every ${fast} ticks, against ${slow}`);
    out.push(`${slow} -> ${fast} ticks with Bunker Line`);
  }
  { // Defence in Depth: 40% less damage at home in place of Trench Warfare's 25%, and refills at home twice as fast
    const st = before('depth', 'depth', 'mercantile', 'trenches'), M = st.map.regions[st.nations[1].capital], O = st.map.regions[quietRegion(st).id];
    const at = (x, y) => hooks.defenceMult(st, { n: 1, x, y }), home0 = at(M.cx, M.cy);
    pickDoctrine(st, 1, 'depth');
    assert(near(at(M.cx, M.cy), home0 / DOCTRINE.trenches.defence * DOCTRINE.depth.defence) && at(O.cx, O.cy) === 1, 'Defence in Depth damage');
    assert(near(fieldRefillTime(st, 1, true), REINFORCE.field * DOCTRINE.depth.refill) && near(fieldRefillTime(st, 1, false), REINFORCE.field), 'Defence in Depth refill time');
    const home = pick => { const s = before('depth', 'depth', 'mercantile', 'trenches'), R = quietRegion(s); R.owner = 1; s.terrVer++; pickDoctrine(s, 1, pick); return refills(s, R, 20); };
    const slow = home('blitz'), fast = home('depth');
    assert(slow > 0 && fast >= slow * 1.6, `Defence in Depth: ${fast} soldiers back in our own land, against ${slow} with Trench Warfare`);
    out.push(`${slow} -> ${fast} refilled at home with Defence in Depth`);
  }
  { // World Trade: Markets and Harbours also bring in Food and Wood, half their Gold, and a trade brings back 100
    const st = before('world', 'worldtrade', 'mercantile', 'companies'), N = st.nations[1], cap = st.regions[N.capital];
    if (!cap.buildings.includes('market')) cap.buildings.push('market');
    const i0 = incomeOf(st, 1);
    pickDoctrine(st, 1, 'worldtrade');
    const i1 = incomeOf(st, 1);
    const g = st.regions.filter(R => R.owner === 1).reduce((a, R) => a + (R.buildings.includes('market') ? econYield(st, R, 'market') : 0) + (R.buildings.includes('harbour') ? harbourYield(st, R).gold : 0), 0);
    assert(g > 0 && near(i1.food - i0.food, g * DOCTRINE.worldtrade.share) && near(i1.wood - i0.wood, g * DOCTRINE.worldtrade.share) && near(i1.gold, i0.gold), `World Trade income: +${(i1.food - i0.food).toFixed(2)} food for ${g.toFixed(2)} gold`);
    N.res.food = 500; const g0 = N.res.gold;
    run(st, 1, s => s.tick === st.tick ? [{ p: 1, type: 'trade', give: 'food', get: 'gold' }] : null);
    assert(Math.round(N.res.gold - g0) === DOCTRINE.worldtrade.trade, 'World Trade: a trade should bring back ' + DOCTRINE.worldtrade.trade);
    out.push('worldtrade');
  }
  { // Mass Production: every squad and building costs 25% less
    const st = before('production', 'production', 'conscription', 'industry');
    const prices = () => [...Object.keys(RECRUIT).map(r => recruitCost(st, 1, r)), ...Object.keys(BUILDINGS).map(b => buildingCost(st, 1, b))];
    const p0 = prices();
    pickDoctrine(st, 1, 'production');
    const p1 = prices();
    p0.forEach((c, i) => { for (const k in c) assert(Math.abs(p1[i][k] - c[k] * DOCTRINE.production.cost) <= 1, `Mass Production: a price went ${c[k]} -> ${p1[i][k]}`); });
    out.push('production');
  }
  return `${out.length} follow-ups · ` + out.filter(o => / /.test(o)).join(' · ');
});

await check('saves replay identically across a doctrine branch, and saves with the choice open still load', () => {
  const st = createMatch({ seed: 'branch', mode: 'sp', size: 'small', players: [{ name: 'Me', human: true, team: 1, color: 1 }, ...ais(2).map((p, i) => ({ ...p, team: i + 2, color: i + 2 }))] });
  const N = st.nations[1], pick = (s, id) => run(s, 1, x => x.tick === s.tick ? [{ p: 1, type: 'doctrine', id }] : null);
  const same = (a, b, what) => assert(checksum(a) === checksum(b), what);
  run(st, 40 * TICK_RATE);
  const cap = st.regions[N.capital]; if (!cap.buildings.includes('market')) cap.buildings.push('market');   // so the trade doctrines change the income
  completeAge(st, N); pick(st, 'mercantile'); run(st, 10 * TICK_RATE);
  completeAge(st, N);
  // saved with the choice open: the copy offers the same doctrines and plays on exactly like the original
  const open = deserialize(serialize(st));
  same(open, st, 'checksum changed on load with the choice open');
  assert(open.nations[1].pending === 2 && offerIds(open.nations[1].doctrines, 2) === 'supply,trenches,companies', 'a loaded save offers something else');
  // two branches from the same save: each replays identically with its own copy, and they end up apart
  const branch = deserialize(serialize(st)), branchCopy = deserialize(serialize(st));
  pick(st, 'companies'); pick(open, 'companies'); pick(branch, 'supply'); pick(branchCopy, 'supply');
  run(st, 20 * TICK_RATE); run(open, 20 * TICK_RATE); run(branch, 20 * TICK_RATE); run(branchCopy, 20 * TICK_RATE);
  same(open, st, 'a save from before the pick diverged after loading'); same(branch, branchCopy, 'the other branch diverged after loading');
  assert(checksum(st) !== checksum(branch), 'two different picks gave the same match');
  completeAge(st, N); completeAge(branch, branch.nations[1]);
  assert(offerIds(N.doctrines, 3) === 'blitz,homeguard,worldtrade' && offerIds(branch.nations[1].doctrines, 3) === 'motorised,homeguard,planned', 'the branches did not lead to different offers');
  const mid = deserialize(serialize(st)); pick(st, 'worldtrade'); pick(mid, 'worldtrade'); run(st, 20 * TICK_RATE); run(mid, 20 * TICK_RATE);
  same(mid, st, 'a Modern save diverged after loading');
  // a 2.9 save (same format) holding a pair of doctrines that is no longer offered, with the Modern choice open
  const raw = JSON.parse(serialize(branch)); raw.nations[1].doctrines = ['fortified', 'trenches']; raw.nations[1].pending = 3;
  const old = deserialize(JSON.stringify(raw));
  assert(old.nations[1].pending === 3 && offerIds(old.nations[1].doctrines, 3) === 'blitz,depth,planned' && validate(old, { p: 1, type: 'doctrine', id: 'depth' }) === null, 'an old save with the choice open offers the wrong doctrines');
  pick(old, 'depth'); run(old, 10 * TICK_RATE);
  assert(old.nations[1].doctrines.join(',') === 'fortified,trenches,depth', 'an old save could not take its follow-up');
  // a save from before 2.9 (state version 4) with the choice open and a doctrine that no longer exists
  const raw4 = JSON.parse(serialize(branch)); raw4.version = 4; raw4.nations[1].doctrines = ['railways']; raw4.nations[1].pending = 2;
  const older = deserialize(JSON.stringify(raw4));
  assert(older.version === STATE_VERSION && offerIds(older.nations[1].doctrines, 2) === 'supply,trenches,industry', 'a version 4 save with the choice open offers the wrong doctrines');
  pick(older, 'trenches'); run(older, 10 * TICK_RATE);
  assert(older.nations[1].doctrines.includes('trenches') && !older.nations[1].pending, 'a version 4 save could not pick a doctrine');
  return 'branches split and each replays; 2.9 and version 4 saves load with the choice open';
});

await check('rank rewards: toy-box looks unlock from rank 5, and a locked or unknown pick falls back', () => {
  const xpFor = level => { let xp = 0; while (rankOf(xp).level < level) xp += 10; return xp; };
  const want = { chest: 'red', rug: 'navy', banner: 'pennant' };
  const at4 = looksOf(want, { xp: xpFor(4) }), at8 = looksOf(want, { xp: xpFor(8) }), at10 = looksOf(want, { xp: xpFor(10) });
  assert(JSON.stringify(at4) === JSON.stringify({ chest: 'honey', rug: 'plum', banner: 'swallow' }), 'rank 4 already had looks: ' + JSON.stringify(at4));
  assert(at8.chest === 'red' && at8.banner === 'pennant' && at8.rug === 'plum', 'rank 8 looks are wrong: ' + JSON.stringify(at8));
  assert(JSON.stringify(at10) === JSON.stringify(want), 'rank 10 looks are wrong: ' + JSON.stringify(at10));
  const odd = looksOf({ chest: 'gold', rug: undefined, banner: 'square' }, { xp: xpFor(10) });
  assert(odd.chest === 'honey' && odd.rug === 'plum' && odd.banner === 'square', 'unknown looks did not fall back: ' + JSON.stringify(odd));
  return `rank 4 ${Object.values(at4).join('/')}, rank 8 ${Object.values(at8).join('/')}, rank 10 ${Object.values(at10).join('/')}`;
});

await check('the AI picks doctrines by personality and situation, and digs in when it is losing', () => {
  // with nothing pulling elsewhere, the Warlord, Architect and Merchant each take their favourite line all the way
  const LINE = { warlord: 'conscription,levy,mobilisation', architect: 'fortified,starforts,bunkers', merchant: 'mercantile,companies,worldtrade' };
  const notes = [], ai = (personality, difficulty = 'normal') => createMatch({ seed: `path-${personality}-${difficulty}`, mode: 'sp', size: 'small',
    players: [{ name: 'AI', team: 1, color: 1, ai: { personality, difficulty } }, { name: 'Foe', team: 2, color: 2, human: true }] });
  const war = st => { setWar(st, 1, 2, true); st.nations[1].rel[2] = st.nations[2].rel[1] = 'war'; };
  for (const difficulty of ['easy', 'normal', 'hard']) for (const personality of ['warlord', 'architect', 'merchant', 'opportunist']) for (const losing of [false, true]) {
    const st = ai(personality, difficulty), N = st.nations[1], M = st.map.regions[N.capital];
    if (losing) {   // it once held far more land, and an enemy army stands at its capital
      war(st);
      for (let k = 0; k < 3; k++) spawnSquad(st, 2, 'line', M.cx + 2, M.cy + 2 + k, {});
    }
    for (let age = 1; age <= 3; age++) {
      if (losing) N.stats.peak = 30;
      completeAge(st, N);
      for (let t = 0; t < 10 * TICK_RATE && N.pending; t++) step(st, null);
      assert(!N.pending, `the ${difficulty} ${personality} did not pick a doctrine in the ${AGES[age].name} Age`);
    }
    const got = N.doctrines.join(',');
    if (losing) assert(N.doctrines.every(id => doctrineInfo(id).kind === 'defence'), `the ${difficulty} ${personality} did not dig in when losing: ${got}`);
    else if (LINE[personality]) assert(got === LINE[personality], `the ${difficulty} ${personality} took ${got}, not ${LINE[personality]}`);
    if (difficulty === 'normal' && (!losing || personality === 'warlord')) notes.push(`${personality}${losing ? ' losing' : ''}: ${N.doctrines.map(id => doctrineInfo(id).name).join(' > ')}`);
  }
  // an army out in enemy land: an Opportunist on the trade line takes Supply Lines rather than Trading Companies
  {
    const st = ai('opportunist'), N = st.nations[1], F = st.map.regions[st.nations[2].capital];
    war(st);
    for (let k = 0; k < 8; k++) spawnSquad(st, 1, 'line', F.cx + 1 + (k % 2), F.cy - 2 + (k >> 1), {});
    const fit = doctrineFit(st, N);
    assert(fit.supply > 0.4, `an army in enemy land did not count towards Supply Lines (${fit.supply.toFixed(2)})`);
    N.doctrines = ['mercantile']; N.age = 1; completeAge(st, N);
    for (let t = 0; t < 10 * TICK_RATE && N.pending; t++) step(st, null);
    assert(N.doctrines[1] === 'supply', `the Opportunist with its army abroad took ${N.doctrines[1]}, not Supply Lines`);
    notes.push(`army abroad: ${doctrineInfo(N.doctrines[1]).name}`);
  }
  // an army too big to feed leans to the Planned Economy; an enemy army inside the borders to Trench Warfare and Home Guard
  {
    const st = ai('merchant'), N = st.nations[1], M = st.map.regions[N.capital];
    const calm = doctrineFit(st, N);
    for (let k = 0; k < 24; k++) spawnSquad(st, 1, 'line', M.cx - 3 + (k % 6), M.cy + 3 + (k / 6 | 0), {});
    step(st, null);   // the nation's income is worked out as the match runs
    const hungry = doctrineFit(st, N);
    assert(calm.planned === 0 && hungry.planned >= 0.45, `hunger did not count towards the Planned Economy (${calm.planned} then ${hungry.planned})`);
    const st2 = ai('merchant'), M2 = st2.map.regions[st2.nations[1].capital];
    war(st2);
    for (let k = 0; k < 6; k++) spawnSquad(st2, 2, 'line', M2.cx + 2, M2.cy - 2 + k, {});
    const invaded = doctrineFit(st2, st2.nations[1]);
    assert(invaded.trenches > 0.3 && invaded.homeguard > 0.2, `an invasion did not count towards Trench Warfare and Home Guard (${invaded.trenches.toFixed(2)}, ${invaded.homeguard.toFixed(2)})`);
    notes.push(`fit when hungry: Planned Economy ${hungry.planned.toFixed(2)}; invaded: Trench Warfare ${invaded.trenches.toFixed(2)}, Home Guard ${invaded.homeguard.toFixed(2)}`);
  }
  return notes.join(' · ');
});

await check('an alliance of every nation left breaks up, so the match can end', () => {
  // three AIs all allied to each other would otherwise sit at peace until Total War: the bloc holds only while someone
  // outside it is left to fight, so a strong member turns on a weak neighbour at once, and in Total War anyone does
  const firstWar = (st, N, secs) => { for (let t = 0; t < secs * TICK_RATE; t++) { step(st, null); if (N.some(A => N.some(B => A !== B && atWar(st, A.id, B.id)))) return t; } return -1; };
  const bloc = () => {
    const st = createMatch({ seed: 'bloc', mode: 'sp', size: 'small', players: ais(3) }), N = st.nations.slice(1);
    run(st, 270 * TICK_RATE);   // past the time before which AIs never declare war
    for (const A of N) for (const B of N) if (A !== B) { setWar(st, A.id, B.id, false); A.rel[B.id] = 'ally'; }
    return { st, N };
  };
  const a = bloc();
  for (const s of a.st.soldiers) if (s.n === a.N[2].id) s.hp = 1;   // one member's army is spent
  const before = firstWar(a.st, a.N, 60);
  assert(!a.st.totalWar && before >= 0, 'the alliance held for a minute before Total War although one member was defenceless');
  const b = bloc();
  b.st.settings.totalWarAt = b.st.tick + 1;
  const during = firstWar(b.st, b.N, 60);
  assert(b.st.totalWar, 'Total War did not start');
  assert(during >= 0, 'the alliance held through a minute of Total War');
  return `first war ${(before / TICK_RATE).toFixed(1)} s after the bloc formed, ${(during / TICK_RATE).toFixed(1)} s into Total War`;
});

await check('an AI crushing a neighbour turns down peace; an even war, or a far-off one, can end', () => {
  const st = createMatch({ seed: 'peace', mode: 'sp', size: 'small', players: [{ name: 'Me', human: true, team: 1 }, ...ais(2).map((p, i) => ({ ...p, team: i + 2 }))] });
  const m = st.map, me = st.nations[1], cap = m.regions[me.capital];
  const border = cap.adj.find(a => !st.regions[a].capital);
  const say = (action, target = 2) => run(st, 2, s => s.tick === st.tick ? [{ p: 1, type: 'diplo', target, action }] : null);
  const strength = hp => { for (const s of st.soldiers) if (s.n === 1) s.hp = hp; };
  const ask = () => { say('peace'); run(st, 8 * TICK_RATE); return !atWar(st, 1, 2); };
  // the warlord holds land next to our capital and a big army; ours is spent
  st.regions[border].owner = 2;
  for (let i = 0; i < 4; i++) spawnSquad(st, 2, 'line', cap.cx + 4, cap.cy + 4 + i, {});
  say('war'); strength(1);
  assert(!ask(), 'the AI made peace with a neighbour it was crushing');
  // an even war ends in peace
  for (let i = 0; i < 6; i++) spawnSquad(st, 1, 'line', cap.cx - 3, cap.cy - 3 + i * 0.5, {});
  assert(ask(), 'the AI would not make peace in an even war');
  // a war with no shared border ends in peace, however strong the AI is
  st.regions[border].owner = 0;
  say('war'); strength(1);
  assert(ask(), 'the AI would not make peace in a war with no shared border');
  return 'refused while crushing a neighbour, accepted when even and when far off';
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

await check('eight nations share a Large or Huge map', () => {
  // every map type makes room for 8 starts at least two regions apart, and 8 AIs then play without errors
  for (const size of ['large', 'huge']) for (const type of ['continent', 'highlands', 'rivers', 'islands']) {
    const st = createMatch({ seed: 'eight-' + type, mode: 'sp', size, type, players: ais(8) }), m = st.map;
    const caps = st.nations.slice(1).map(N => N.capital);
    assert(new Set(caps).size === 8, `${size} ${type}: capitals are not distinct`);
    for (const c of caps) assert(!m.regions[c].adj.some(a => caps.includes(a)), `${size} ${type}: two capitals are neighbours`);
    assert(new Set(st.nations.slice(1).map(N => N.color)).size === 8, `${size} ${type}: nation colours repeat`);
  }
  const notes = [];
  for (const [size, mins] of [['large', 4], ['huge', 3]]) {
    const st = run(createMatch({ seed: 'eight', mode: 'sp', size, players: ais(8) }), mins * 60 * TICK_RATE);
    const regions = st.nations.slice(1).map(N => st.regions.filter(R => R.owner === N.id).length);
    assert(regions.filter(r => r >= 2).length >= 6, `${size}: the AIs did not expand: ` + regions.join(','));
    const wars = st.nations.slice(1).filter(A => st.nations.slice(1).some(B => B.id !== A.id && atWar(st, A.id, B.id))).length;
    notes.push(`${size} after ${mins} min: regions ${regions.join(', ')}, ${st.soldiers.length} soldiers, ${wars} nations at war`);
  }
  return notes.join(' · ');
});

await check('an AI duel on a fair map ends by the time limit', () => {
  const st = run(createMatch({ seed: 'duel', mode: 'mp', type: 'continent', players: ais(2, true) }), 16 * 60 * TICK_RATE);
  assert(st.over, 'the match did not end');
  return `${st.endHow} at ${(st.tick / TICK_RATE / 60).toFixed(1)} min`;
});

await check('archipelago maps put every nation on its own island', () => {
  const sizes = [['small', 4], ['medium', 6], ['large', 8], ['huge', 8]];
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

await shipChecks(check, assert);
await planeChecks((n, f) => check('(air) ' + n, f), assert);
await cinemaChecks((n, f) => check('(film) ' + n, f), assert);
await lessonChecks((n, f) => check('(lesson) ' + n, f), assert);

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
    while (next < TURNS && arrive[next] <= t) { clock = arrive[next]; conn.h({ t: 'turns', n: next, c: [[]] }); next++; }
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

await check('online playout absorbs turns sent four at a time', () => {
  // Online, the room sends four turns every 200 ms, and they reach the player 40-140 ms later, in order.
  let clock = 0, seed = 11;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const conn = { h: null, on(h) { this.h = h; return () => {}; }, send() {} };
  const s = new NetSession(conn, { seed: 'net4', mode: '1v1', mapType: 'continent', code: 'TEST', you: 1,
    players: [{ slot: 1, name: 'A', ai: null }, { slot: 2, name: 'B', ai: null }] }, () => clock);
  const TURNS = 1200, FRAME = 1000 / 60, batches = [];
  for (let n = 0, last = 0; n < TURNS; n += 4) { last = Math.max(last, (n + 4) * 50 + 40 + 100 * rnd()); batches.push([last, n]); }
  let next = 0, frames = 0, stalls = 0, prev = 0; const delay = [];
  for (let t = 0; t < TURNS * 50 + 1500; t += FRAME) {
    while (next < batches.length && batches[next][0] <= t) { clock = batches[next][0]; conn.h({ t: 'turns', n: batches[next][1], c: [[], [], [], []] }); next++; }
    clock = t; const before = s.state.tick; s.update(FRAME);
    for (let k = before; k < s.state.tick; k++) delay.push(t - k * 50);
    const vis = s.state.tick - 1 + s.alpha();
    if (t > 3000 && next < batches.length) { frames++; if (vis <= prev) stalls++; }
    prev = vis;
  }
  assert(s.state.tick === TURNS, `ran ${s.state.tick} of ${TURNS} turns`);
  assert(stalls / frames < 0.02, `the picture froze on ${stalls} of ${frames} frames`);
  delay.sort((a, b) => a - b);
  const med = delay[delay.length >> 1];
  assert(med < 420, `turns ran ${Math.round(med)} ms after they fell due`);
  return `${(100 * stalls / frames).toFixed(1)}% frames held, turns shown ${Math.round(med)} ms after falling due`;
});

// ---- online rooms, against a stand-in for Supabase Realtime
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(pred, ms, what) { const end = Date.now() + ms; while (!pred()) { if (Date.now() > end) throw new Error('timed out waiting for ' + what); await sleep(10); } }
async function onlinePlayer(rt) {
  const conn = new CloudConnection({ cfg: { url: 'https://test.invalid', key: 'k' }, WebSocket: rt.WebSocket });
  await conn.open();
  const p = { conn, ws: rt.last, inbox: [], session: null };
  conn.on(m => {
    p.inbox.push(m);
    if (m.t === 'welcome') p.pid = m.pid;
    if (m.t === 'start') { if (p.session) p.session.dispose(); p.session = new NetSession(conn, m); }
  });
  return p;
}
const got = (p, pred) => p.inbox.find(pred);
async function playFor(players, ms) { const end = Date.now() + ms; while (Date.now() < end) { for (const p of players) if (p.session) p.session.update(1000 / 60); await sleep(16); } }
// every player's match matches the turns it was sent, and everyone was sent the same turns
function sameMatch(players) {
  const logs = players.map(p => p.conn.host ? [...p.conn.host.relay.rooms.values()][0].log : p.conn.log);
  const upto = Math.min(...players.map(p => p.session.state.tick));
  for (const p of players) {
    const st = matchFromStart(p.session.start);
    const log = logs[players.indexOf(p)];
    for (let n = 0; n < p.session.state.tick; n++) step(st, log[n] || []);
    assert(checksum(st) === checksum(p.session.state), 'a player\'s match does not follow its turns');
  }
  for (let n = 0; n < upto; n++) assert(JSON.stringify(logs[0][n] || []) === JSON.stringify(logs[1][n] || []), `players were sent different turn ${n}`);
  return upto;
}
async function onlineRoom(rt, mode, n, map = '') {
  const ps = [];
  for (let i = 0; i < n; i++) ps.push(await onlinePlayer(rt));
  ps[0].conn.send({ t: 'create', mode, mapType: 'continent', ...(map ? { map } : {}), name: 'P1' });
  await until(() => got(ps[0], m => m.t === 'welcome'), 3000, 'the room to open');
  const code = got(ps[0], m => m.t === 'welcome').code;
  for (let i = 1; i < n; i++) {
    ps[i].conn.send({ t: 'join', code, name: 'P' + (i + 1) });
    await until(() => got(ps[i], m => m.t === 'welcome'), 3000, 'player ' + (i + 1) + ' to join');
  }
  return { ps, code };
}
const timing = { ...NET };

await check('online rooms: create, join, play in lockstep', async () => {
  const rt = new FakeRealtime({ delay: () => 20 + Math.random() * 40 });
  const { ps: [a, b], code } = await onlineRoom(rt, '1v1', 2);
  try {
    await until(() => got(b, m => m.t === 'room' && m.room.slots.every(s => !s.empty)), 3000, 'a full room');
    a.conn.send({ t: 'start' });
    await until(() => got(a, m => m.t === 'error'), 2000, 'the not-ready refusal');
    a.conn.send({ t: 'ready', on: true }); b.conn.send({ t: 'ready', on: true });
    await sleep(150);
    a.conn.send({ t: 'start' });
    await until(() => a.session && b.session, 3000, 'the match to start');
    assert(a.session.start.seed === b.session.start.seed && a.session.me === 1 && b.session.me === 2, 'start messages disagree');
    await playFor([a, b], 1000);
    const t0 = Date.now(), e0 = rt.events.length;
    b.session.send({ type: 'trade', give: 'food', get: 'gold' });
    b.conn.send({ t: 'cmd', c: { type: 'grant', gold: 9999 } });
    a.session.send({ type: 'recruit', region: a.session.state.nations[1].capital, role: 'line' });
    await playFor([a, b], 5000);
    const rate = (rt.events.length - e0) / ((Date.now() - t0) / 1000);
    const cmds = b.conn.log.flat();
    assert(cmds.some(c => c.type === 'trade' && c.p === 2) && cmds.some(c => c.type === 'recruit' && c.p === 1) && !cmds.some(c => c.type === 'grant'),
      'the room must stamp each sender and drop unknown commands: ' + JSON.stringify(cmds));
    assert(!a.inbox.concat(b.inbox).some(m => m.t === 'desync'), 'the players fell out of sync');
    assert(a.inbox.concat(b.inbox).every(m => m.t !== 'paused'), 'the match paused');
    const upto = sameMatch([a, b]);
    assert(rate < 16, `${rate.toFixed(1)} messages a second for one 1v1 match`);
    assert(!rt.tooBig, 'a message was over the 256 KB limit');
    return `room ${code}, ${upto} turns in step, ${rate.toFixed(1)} messages a second`;
  } finally { for (const p of [a, b]) p.conn.close(); }
});

await check('online rooms take only players with the same version of Warbox', async () => {
  const rt = new FakeRealtime({ delay: () => 15 }), { ps: [a, b], code } = await onlineRoom(rt, '1v1', 1), all = [a];
  const guest = async (version, change) => { const p = await onlinePlayer(rt); all.push(p); if (version !== undefined) p.conn.version = version; if (change) change(p.conn); p.conn.send({ t: 'join', code, name: 'G' }); return p; };
  const refused = async (p, why) => { await until(() => got(p, m => m.t === 'error'), 3000, 'the refusal'); const e = got(p, m => m.t === 'error').msg; assert(why.test(e), 'the refusal says: ' + e); await sleep(120);
    assert(!got(p, m => m.t === 'welcome' || m.t === 'room'), 'a refused player still got into the room'); assert(a.conn.view.slots[1].empty, 'a refused player kept a slot'); };
  try {
    assert(b === undefined && a.conn.view.v === VERSION, 'the room does not say which version it plays');
    await refused(await guest('2.17'), /reload the page/i);                 // an older tab
    await refused(await guest('2.17', c => { const q = c.queue.bind(c); c.queue = (to, m) => { if (m.t === 'join') delete m.v; q(to, m); }; }), /reload the page/i);   // 2.17 itself, which sends no version
    await refused(await guest('99.1'), /host/i);                            // a newer one
    // a host from before versions were checked lets everyone in and says nothing: the newer player turns back
    const q = a.conn.queue.bind(a.conn); a.conn.queue = (to, m) => q(to, m.t === 'welcome' ? { ...m, v: undefined } : m);
    await refused(await guest(), /host/i);
    a.conn.queue = q;
    const c = await guest(); await until(() => got(c, m => m.t === 'welcome'), 3000, 'the same version to be let in');
    // someone who drops out of a match and comes back with a newer version cannot rejoin it
    a.conn.send({ t: 'ready', on: true }); c.conn.send({ t: 'ready', on: true }); await sleep(150); a.conn.send({ t: 'start' });
    await until(() => a.session && c.session, 3000, 'the match to start');
    const d = await onlinePlayer(rt); all.push(d); d.conn.version = '99.1'; d.conn.send({ t: 'join', code, token: c.pid, name: 'G' });
    await until(() => got(d, m => m.t === 'error'), 3000, 'the rejoin to be refused'); assert(/rejoin/i.test(got(d, m => m.t === 'error').msg) && !d.session, 'a newer version rejoined an older match');
    return code;
  } finally { for (const p of all) p.conn.close(); }
});

await check('the version is the same in the game, package.json and the changelog', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version, log = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8').match(/^## (?:Warbox )?(\d+(?:\.\d+)+)/m);
  assert(VERSION === pkg && log && log[1] === pkg, `the game says ${VERSION}, package.json ${pkg}, the changelog ${log && log[1]}`);
  return pkg;
});

// A message that has faded out is still there, over the board: a click has to go through it.
await check('a faded message does not catch clicks, one that shows does', () => {
  const css = fs.readFileSync(path.join(ROOT, 'styles/game.css'), 'utf8');
  const catches = on => {   // the pointer-events that wins for an element with these classes: the most classes, then the last rule
    let best = [-1, null];
    for (const [, sel, body] of css.matchAll(/^((?:\.[\w-]+)+(?::not\(\.[\w-]+\))?) \{([^}]*)\}/gm)) {
      const not = (sel.match(/:not\(\.([\w-]+)\)/) || [])[1], has = sel.replace(/:not.*/, '').split('.').slice(1), v = (body.match(/pointer-events: (\w+)/) || [])[1], n = has.length + (not ? 1 : 0);
      if (v && has.every(c => on.includes(c)) && !on.includes(not) && n >= best[0]) best = [n, v];
    }
    return best[1];
  };
  assert(catches(['fi', 'go']) === 'auto', 'a message cannot be clicked');
  assert(catches(['fi', 'go', 'old']) === 'none', 'a faded message still catches clicks');
});

// In one file every module runs once, in order, so two that import each other would leave a blank page.
await check('the one-file game builds, no module in it is used before it has run, and every name arrives', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'warbox-build-'));
  try {
    const put = (name, text) => fs.writeFileSync(path.join(dir, name), text);
    put('a.js', "import { b } from './b.js';\nexport const a = 1;\n"); put('b.js', "import { a } from './a.js';\nexport const b = 2;\n");
    let why = null; try { needs('a.js', dir); } catch (e) { why = e.message; }
    assert(why && /a\.js.*b\.js/.test(why), `two modules that import each other were built anyway (${why})`);
    const out = path.join(dir, 'Warbox.html'); build(out);
    const ran = new Set(), text = fs.readFileSync(out, 'utf8'); let uses = 0;
    for (const m of text.matchAll(/^const \{[^}]*\} = __m\["([^"]+)"\];|^__m\["([^"]+)"\] = |^const __m = \{\};/gm)) {
      if (m[1]) { uses++; assert(ran.has(m[1]), `${m[1]} is used before it has run`); } else if (m[2]) ran.add(m[2]); else ran.clear();
    }
    assert(uses > 100, `only ${uses} imports found in the built file`);
    // a name that one module asks for and the other never hands over would arrive as undefined
    const gives = {}, asks = []; let at = null;
    for (const m of text.matchAll(/^__m\["([^"]+)"\] = |^return \{ ([^}]*) \};$|^const \{ ([^}]*) \} = __m\["([^"]+)"\];/gm)) {
      if (m[1]) at = m[1]; else if (m[2] !== undefined) gives[at] = new Set(m[2].split(', ')); else if (m[4]) for (const n of m[3].split(', ')) asks.push([at, n.split(':')[0], m[4]]);
    }
    const lost = [...new Set(asks.filter(([, n, from]) => !gives[from].has(n)).map(([to, n, from]) => `${n} from ${from} in ${to}`))];
    assert(asks.length > 300 && !lost.length, `the built file loses ${lost.length} of ${asks.length} names: ${lost.join('; ')}`);
    return `${uses} imports in order`;
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

await check('online rooms: a dropped player rejoins from a snapshot sent in pieces', async () => {
  Object.assign(NET, { quiet: 300, lost: 1500, part: 4000 });
  const rt = new FakeRealtime({ delay: () => 25 });
  const { ps: [a, b], code } = await onlineRoom(rt, '1v1', 2);
  let b2;
  try {
    a.conn.send({ t: 'ready', on: true }); b.conn.send({ t: 'ready', on: true }); await sleep(150); a.conn.send({ t: 'start' });
    await until(() => a.session && b.session, 3000, 'the match to start');
    await playFor([a, b], 2000);
    b.ws.kill();
    await until(() => got(a, m => m.t === 'paused'), 4000, 'the room to notice the drop');
    b2 = await onlinePlayer(rt);
    const pieces = rt.pieces || 0;
    b2.conn.send({ t: 'join', code, token: b.pid, name: 'P2' });
    await until(() => b2.session && !b2.session.waiting, 5000, 'the snapshot');
    assert(b2.session.start.resume && b2.session.me === 2, 'the rejoin was not a resume of slot 2');
    await until(() => got(a, m => m.t === 'resumed'), 3000, 'the match to resume');
    await playFor([a, b2], 2000);
    const sent = (rt.pieces || 0) - pieces;
    assert(sent >= 2, 'the snapshot went in one piece');
    assert(!rt.tooBig, 'a message was over the 256 KB limit');
    assert(!a.inbox.concat(b2.inbox).some(m => m.t === 'desync'), 'the players fell out of sync');
    // after the snapshot, b2's match must equal the host's at the same tick
    const host = [...a.conn.host.relay.rooms.values()][0], st = matchFromStart(a.session.start);
    for (let n = 0; n < b2.session.state.tick; n++) step(st, host.log[n]);
    assert(checksum(st) === checksum(b2.session.state), 'the rejoined match differs from the room\'s');
    return `snapshot in ${sent} pieces, back in step at turn ${b2.session.state.tick}`;
  } finally { for (const p of [a, b, b2]) if (p) p.conn.close(); Object.assign(NET, timing); }
});

await check('(air) online rooms: planes fly the same on every screen, and a player can rejoin while they are in the air', async () => {
  Object.assign(NET, { quiet: 300, lost: 1500, part: 4000 });
  const rt = new FakeRealtime({ delay: () => 25 }), { ps: [a, b], code } = await onlineRoom(rt, '1v1', 2);
  // both games start the match with the same Airfields and planes in place
  const prep = p => p.conn.on(m => { if (m.t === 'start') airfields(p.session.state); }); prep(a); prep(b);
  let b2;
  try {
    a.conn.send({ t: 'ready', on: true }); b.conn.send({ t: 'ready', on: true }); await sleep(150); a.conn.send({ t: 'start' });
    await until(() => a.session && b.session, 3000, 'the match to start');
    const fly = () => { for (const [p, me] of [[a, 1], [b2 || b, 2]]) { const st = p.session.state, foe = st.map.regions[st.squads.find(q => q.air && q.n !== me).home], mine = st.squads.filter(q => q.air && q.n === me && q.st === 'park' && !q.arm);
      if (mine.length) p.session.send({ type: 'order', squads: mine.map(q => q.id), x: foe.cx, y: foe.cy, mode: 'attack' }); } };
    const up = p => p.session.state.squads.filter(q => q.air && q.st !== 'park').length; let most = 0;
    for (let k = 0; k < 8; k++) { fly(); await playFor([a, b], 500); most = Math.max(most, Math.min(up(a), up(b))); }
    assert(most >= 2, 'the planes never flew on both screens');
    // the drop comes just after a plane has taken off, so it is still flying when the room notices
    const off = () => a.session.state.squads.some(q => q.air && q.st === 'out' && q.up > 0 && q.up < 12);
    for (let k = 0; k < 150 && !off(); k++) { if (k % 5 === 0) fly(); await playFor([a, b], 60); }
    b.ws.kill();
    await until(() => { a.session.update(1000 / 60); return got(a, m => m.t === 'paused'); }, 4000, 'the room to notice the drop');
    b2 = await onlinePlayer(rt); b2.conn.send({ t: 'join', code, token: b.pid, name: 'P2' });
    await until(() => b2.session && !b2.session.waiting, 5000, 'the snapshot');
    const aloft = up(b2), t0 = b2.session.state.tick;
    for (let k = 0; k < 8; k++) { fly(); await playFor([a, b2], 500); }
    assert(b2.session.state.tick > t0 + 40 && b2.session.state.squads.filter(q => q.air).length, 'the match did not go on');
    assert(![a, b, b2].some(p => got(p, m => m.t === 'desync')), 'the players fell out of sync');
    assert(aloft > 0, 'no plane was in the air at the rejoin');
    return `${aloft} planes in the air at the rejoin, turn ${t0}`;
  } finally { Object.assign(NET, timing); for (const p of [a, b, b2]) if (p) p.conn.close(); }
});

await check('online rooms: the next player runs the room when the host goes silent', async () => {
  Object.assign(NET, { quiet: 300, hostLost: 900, lost: 1500, grace: 1500 });
  const rt = new FakeRealtime({ delay: () => 20 + Math.random() * 20 });
  const { ps: [a, b, c] } = await onlineRoom(rt, '2v2', 3);
  try {
    a.conn.send({ t: 'ai', slot: 4, on: true });
    for (const p of [a, b, c]) p.conn.send({ t: 'ready', on: true });
    await sleep(200); a.conn.send({ t: 'start' });
    await until(() => a.session && b.session && c.session, 3000, 'the match to start');
    await playFor([a, b, c], 2000);
    a.ws.freeze();
    await until(() => b.conn.host && c.conn.hostId === b.conn.id, 6000, 'player 2 to take over the room');
    assert(!c.conn.host, 'two players took over the room');
    await until(() => got(c, m => m.t === 'paused'), 2000, 'the match to wait for the old host');
    await playFor([b, c], 3500);
    const took = c.conn.log.flat().some(cmd => cmd.type === 'aiControl' && cmd.p === 1 && cmd.on);
    assert(took, 'the AI never took over the old host\'s nation');
    c.session.send({ type: 'trade', give: 'food', get: 'gold' });
    await playFor([b, c], 1500);
    assert(c.conn.log.flat().some(cmd => cmd.type === 'trade' && cmd.p === 3), 'the new room does not take orders');
    assert(!b.inbox.concat(c.inbox).some(m => m.t === 'desync'), 'the players fell out of sync');
    const upto = sameMatch([b, c]);
    return `player 2 took over, AI runs slot 1, ${upto} turns in step`;
  } finally { for (const p of [a, b, c]) p.conn.close(); Object.assign(NET, timing); }
});

// a mirrored map with rules of its own, and a player who does what the lobby does with a room's map
function mirroredMap(size, sym) {
  const d = new Draft(fromGenerated(generateMap({ seed: 'fair', size, type: 'rivers', symmetry: sym, players: sym === 'mirror4' ? 4 : 2 })));
  d.act(() => { d.paint('hills', 9, 9, 14, 9, 3); return ''; });
  Object.assign(d.m, { name: 'Fair <b>&</b> "square"', intro: 'x' }); Object.assign(d.m.rules, { gold: 900, age: 1, goal: 'endless', war: 5, army: [2, 1, 1, 0] });
  d.m.nations.forEach((N, k) => { N.color = 8 - k; N.who = 'merchant'; N.hard = 'hard'; });
  return encodeMap(d.m);
}
function readsMaps(p, spoil = v => v) {
  p.conn.on(m => {
    if (m.t === 'map') { p.map = m.code; p.maps = (p.maps || 0) + 1; }
    if (m.t !== 'room' && m.t !== 'map') return;
    const r = m.t === 'room' ? (p.room = m.room) : p.room, me = r && r.slots.find(s => s.pid === p.pid); if (!me || me.map !== 'wait') return;
    if (p.map) p.conn.send({ t: 'hasMap', print: spoil(mapPrint(customMap(p.map))) }); else if (!p.asked) { p.asked = true; p.conn.send({ t: 'map' }); }
  });
}

await check('online rooms: a custom map reaches everyone, is checked on every screen, and plays in step', async () => {
  const rt = new FakeRealtime({ delay: () => 20 + Math.random() * 40 }), code = mirroredMap('duel', 'rot180');
  const x = await onlinePlayer(rt);
  for (const bad of [encodeMap(blankMap('small', null, T.PLAINS, 3)), encodeMap(blankMap('duel', 'rot180', T.PLAINS)), code.slice(0, -4), '<script>', { a: 1 }]) {   // not mirrored, no capitals, damaged, nonsense
    x.inbox.length = 0; x.conn.send({ t: 'create', mode: '1v1', map: bad, name: 'X' });
    await until(() => got(x, m => m.t === 'error'), 2000, 'a refusal'); assert(!got(x, m => m.t === 'welcome'), 'a room opened on a map that cannot be played');
    await sleep(520);
  }
  x.conn.close();
  const e0 = rt.events.length, { ps: [a, b] } = await onlineRoom(rt, '2v2', 2, code);
  try {
    assert(a.conn.host.relay.rooms.values().next().value.mode === '1v1', 'the map decides the mode');
    a.conn.send({ t: 'ready', on: true }); b.conn.send({ t: 'ready', on: true }); await sleep(150);
    a.conn.send({ t: 'start' }); await until(() => got(a, m => m.t === 'error' && /still getting the map/.test(m.msg)), 2000, 'the wait for the map');
    readsMaps(a); let wrong = true; readsMaps(b, v => wrong ? v ^ 1 : v); a.conn.send({ t: 'ready', on: true });
    await until(() => a.room && a.room.slots.every(s => s.map !== 'wait'), 4000, 'both players to read the map');
    assert(b.map === code && b.maps === 1 && a.room.slots[1].map === 'bad', 'the map did not arrive whole, or a wrong print passed');
    a.conn.send({ t: 'start' }); await until(() => got(a, m => m.t === 'error' && /reads this map differently/.test(m.msg)), 2000, 'the refusal of a game that reads the map differently');
    assert(!a.session && !b.session, 'the match started with different maps');
    wrong = false; b.conn.send({ t: 'hasMap', print: mapPrint(customMap(b.map)) }); await until(() => a.room.slots.every(s => s.map === 'ok'), 2000, 'the right print');
    const before = rt.events.length - e0;
    a.conn.send({ t: 'start' }); await until(() => a.session && b.session, 3000, 'the match to start');
    const st = b.session.state; assert(st.map.name.includes('<b>') && st.nations[1].color === 8 && st.nations[2].res.gold === 900 && st.settings.victory === 'conquest' && st.nations[1].rel[2] === 'war', 'the map\'s rules were not used');
    await playFor([a, b], 3000);
    a.session.send({ type: 'trade', give: 'gold', get: 'food' }); b.session.send({ type: 'trade', give: 'gold', get: 'wood' });
    await playFor([a, b], 2500);
    assert(b.conn.log.flat().filter(c => c.type === 'trade').length === 2, 'orders were lost'); assert(!a.inbox.concat(b.inbox).some(m => m.t === 'desync'), 'the players fell out of sync');
    const upto = sameMatch([a, b]); assert(!rt.tooBig && before < 60, `${before} messages before the match`);
    return `${code.length} characters, ${before} messages before the start, ${upto} turns in step`;
  } finally { for (const p of [a, b]) p.conn.close(); }
});

await check('online rooms: on a custom map, a player rejoins and the next player can run the room', async () => {
  Object.assign(NET, { quiet: 300, hostLost: 900, lost: 1500, grace: 2500 });
  const rt = new FakeRealtime({ delay: () => 25 }), map = mirroredMap('teams', 'mirror4'), { ps: [a, b, c], code } = await onlineRoom(rt, '2v2', 3, map);
  let c2;
  try {
    for (const p of [a, b, c]) { readsMaps(p); p.conn.send({ t: 'ready', on: true }); }
    a.conn.send({ t: 'ai', slot: 4, on: true });
    await until(() => a.room && a.room.slots.every(s => s.ai || s.map === 'ok'), 4000, 'everyone to have the map'); a.conn.send({ t: 'start' });
    await until(() => a.session && b.session && c.session, 3000, 'the match to start');
    assert(a.session.state.nations[4].ai.personality === 'merchant' && a.session.state.nations[4].ai.difficulty === 'hard', 'the map\'s AI settings were not used');
    await playFor([a, b, c], 1200);
    c.ws.kill(); await until(() => got(a, m => m.t === 'paused'), 4000, 'the room to notice the drop');
    c2 = await onlinePlayer(rt); c2.conn.send({ t: 'join', code, token: c.pid, name: 'P3' });
    await until(() => c2.session && !c2.session.waiting, 5000, 'the snapshot'); await until(() => got(a, m => m.t === 'resumed'), 3000, 'the match to resume');
    assert(c2.session.state.map.code === map && mapPrint(c2.session.state.map) === mapPrint(a.session.state.map), 'the rejoined player has another map');
    await playFor([a, b, c2], 1200);
    a.ws.freeze(); await until(() => b.conn.host && c2.conn.hostId === b.conn.id, 6000, 'player 2 to take over the room');
    const room = b.conn.host.relay.rooms.values().next().value; assert(room.map && room.map.code === map, 'the new room lost the map');
    await playFor([b, c2], 3500); b.session.send({ type: 'trade', give: 'gold', get: 'food' }); await playFor([b, c2], 1200);
    assert(c2.conn.log.flat().some(cmd => cmd.type === 'trade' && cmd.p === 2) && !b.inbox.concat(c2.inbox).some(m => m.t === 'desync'), 'the match did not carry on in step');
    const n = Math.min(b.session.state.tick, c2.session.state.tick); for (const p of [b, c2]) while (p.session.state.tick < n) step(p.session.state, p.conn.log[p.session.state.tick] || []);
    return `rejoined and handed over, in step to turn ${n}`;
  } finally { for (const p of [a, b, c, c2]) if (p) p.conn.close(); Object.assign(NET, timing); }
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
    const turnsOf = ws => ws.inbox.filter(m => m.t === 'turns').flatMap(m => m.c.map((c, i) => ({ n: m.n + i, c })));
    await wait(a, m => m.t === 'turns' && m.c.some(cs => cs.some(c => c.type === 'trade')));
    const cmds = turnsOf(a).flatMap(t => t.c), turn = turnsOf(a).find(t => t.c.length);
    assert(cmds.length === 2 && cmds[0].type === 'recruit' && cmds[0].p === 2 && cmds[1].give === 'food' && cmds[1].get === 'gold',
      'the server must stamp the sender, keep known commands and drop unknown ones: ' + JSON.stringify(cmds));
    await wait(b, m => m.t === 'turns' && m.n + m.c.length > turn.n);
    const tb = turnsOf(b).find(t => t.n === turn.n);
    assert(tb && JSON.stringify(tb.c) === JSON.stringify(turn.c), 'clients received different turns');
    a.close(); b.close();
    return `room ${code}, turn ${turn.n}`;
  } finally { srv.kill(); }
});

await toyChecks(check, assert);

await check('every toy on the board can be built', () => {
  const bad = [], keys = everyModel(); let points = 0;
  for (const key of keys) try {
    const m = cooked(key, recipe(key).levels - 1), all = [m, ...(m.parts || []).map(p => p.mesh)]; points += m.verts;
    if (!all.some(q => q.count) || all.some(q => q.pos.some(v => !Number.isFinite(v)) || q.idx.some(i => i >= q.verts))) bad.push(key + ' is broken');
  } catch (e) { bad.push(`${key}: ${e.message}`); }
  assert(!bad.length, bad.join('\n       '));
  return `${keys.length} models, ${points} points at their simplest`;
});

console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
