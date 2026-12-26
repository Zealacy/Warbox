// The checks for aircraft: airfields, sorties, anti-aircraft fire, dogfights, bombs, capture and saves. Called from tests/run.mjs.
import { createMatch, step } from '../src/sim/sim.js';
import { serialize, deserialize, checksum } from '../src/sim/state.js';
import { validate } from '../src/sim/commands.js';
import { spawnSquad, rebuildIndex } from '../src/sim/units.js';
import { setWar, startAge, buildingCost, recruitCost, freeSlots, shaken, hooks } from '../src/sim/world.js';
import { basePlane, isPlane, planesAt } from '../src/sim/planes.js';
import { Game } from '../src/client/game.js';
import { lookToSky, armyAgainstPlanes, airForce, fieldToBuild } from '../src/sim/ai_air.js';
import { sanitize } from '../src/net/relay.js';
import { ROLES, AIR, AIR_ORDER, FORT, TICK_RATE, UNIT_NAMES, ROLE_INFO, AGES, BUILDINGS, CAPTURE, DIFFICULTY } from '../src/config.js';

// Open country with nobody on it: no armies, no bandits, plenty of everything. Nations 1 and 2 are at war, in `age`.
function quiet(seed, { age = 2, type = 'continent', players = 3, size = 'medium' } = {}) {
  const st = createMatch({ seed, mode: 'sp', size, type, players: Array.from({ length: players }, (_, k) => ({ name: 'N' + (k + 1), color: k + 1, human: k === 0 })) });
  st.squads.length = 0; st.soldiers.length = 0;
  for (const R of st.regions) R.camp = false;
  for (const N of st.nations) if (N.id > 0) { N.res = { food: 1e6, wood: 1e6, gold: 1e6 }; if (age) { startAge(st, N, age); N.pending = null; } }
  setWar(st, 1, 2, true);
  rebuildIndex(st);
  return st;
}
const at = (st, R) => st.map.regions[R.id];
// The free region furthest from every capital's guns (skip: the next one on), given to nation n with these buildings.
function town(st, n, buildings = [], skip = 0) {
  const m = st.map, far = R => Math.min(...m.starts.map(s => (m.regions[s].cx - m.regions[R.id].cx) ** 2 + (m.regions[s].cy - m.regions[R.id].cy) ** 2));
  const R = st.regions.filter(R => R.owner === 0).sort((a, b) => far(b) - far(a) || a.id - b.id)[skip];
  R.owner = n; R.buildings = [...buildings];
  if (buildings.includes('fort')) R.hp = R.mhp = FORT.hp * AGES[st.nations[n].age].stat;
  return R;
}
// A free region near region A, within a plane's reach of it and clear of every capital.
function nextTo(st, A, n, buildings = [], min = 8, max = 17) {
  const m = st.map, a = at(st, A), d = R => Math.hypot(at(st, R).cx - a.cx, at(st, R).cy - a.cy);
  const R = st.regions.filter(R => R.owner === 0 && d(R) >= min && d(R) <= max && m.starts.every(s => Math.hypot(m.regions[s].cx - at(st, R).cx, m.regions[s].cy - at(st, R).cy) > 13)).sort((x, y) => d(x) - d(y) || x.id - y.id)[0];
  if (!R) throw new Error('the test map has no such neighbour');
  R.owner = n; R.buildings = [...buildings];
  return R;
}
const put = (st, n, role, x, y, opts) => { const q = spawnSquad(st, n, role, x, y, opts); rebuildIndex(st); return q; };
const plane = (st, R, role) => { const q = basePlane(st, R, role); rebuildIndex(st); return q; };
const order = (squads, p, x, y, mode = 'attack', target) => ({ p, type: 'order', squads: squads.map(q => q.id), x, y, mode, ...(target === undefined ? {} : { target }) });
const run = (st, secs, each) => { for (let t = 0; t < secs * TICK_RATE; t++) { step(st, null); if (each && each(t) === false) return t / TICK_RATE; } return secs; };
const life = (st, id) => st.soldiers.filter(s => s.sq === id).reduce((a, s) => a + s.hp, 0);
const alive = (st, q) => st.squads.includes(q);
// The middle of the water tile nearest (x, y) that ships can use.
function wetNear(st, x, y) {
  const P = st.path, w = st.map.w; let best = null, bd = Infinity;
  for (let i = 0; i < P.wpart.length; i++) { if (P.wpart[i] < 0) continue; const p = { x: i % w + 0.5, y: Math.floor(i / w) + 0.5 }, d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; best = p; } }
  return best;
}
// How long a plane on its way home lasts, held in the air 1.5 tiles beside something, in seconds.
function lasts(st, q, x, y) {
  const s = q._m[0]; let t = 0;
  for (; t < 60 * TICK_RATE && s.hp > 0; t++) { q.st = 'back'; q.up = 0; q.x = x + 1.5; q.y = y; step(st, null); }
  return s.hp > 0 ? Infinity : t / TICK_RATE;
}

// An Airfield with two bombers and a fighter for each side of a mirrored duel, near enough to reach each other.
export function airfields(st) {
  for (const N of st.nations) if (N.id > 0) { N.res = { food: 9000, wood: 9000, gold: 9000 }; startAge(st, N, 2); N.pending = null; }
  const m = st.map, far = (a, b) => Math.hypot(at(st, a).cx - at(st, b).cx, at(st, a).cy - at(st, b).cy);
  const side = R => Math.hypot(at(st, R).cx - at(st, st.regions[m.starts[0]]).cx, at(st, R).cy - at(st, st.regions[m.starts[0]]).cy) < Math.hypot(at(st, R).cx - at(st, st.regions[m.starts[1]]).cx, at(st, R).cy - at(st, st.regions[m.starts[1]]).cy);
  const free = st.regions.filter(R => R.owner === 0), pairs = free.filter(side).flatMap(A => free.filter(B => !side(B)).map(B => [A, B])).sort((x, y) => far(...x) - far(...y) || x[0].id - y[0].id || x[1].id - y[1].id);
  pairs[0].forEach((R, k) => { R.owner = k + 1; R.buildings = ['airfield']; for (const role of ['bomber', 'bomber', 'fighter']) basePlane(st, R, role); });
  rebuildIndex(st);
}

export async function planeChecks(check, assert) {
  await check('Airfields come with the Industrial Age, take a building slot and hold a few planes', () => {
    const st = quiet('field', { age: 1 }), R = town(st, 1), why = c => validate(st, { p: 1, region: R.id, ...c });
    assert(/Industrial/.test(why({ type: 'build', kind: 'airfield' })), 'an Airfield can be built before the Industrial Age');
    startAge(st, st.nations[1], 2); st.nations[1].pending = null;
    const free = freeSlots(st, R);
    assert(why({ type: 'build', kind: 'airfield' }) === null, 'an Airfield cannot be built in the Industrial Age');
    step(st, [{ p: 1, type: 'build', region: R.id, kind: 'airfield' }]);
    assert(freeSlots(st, R) === free - 1, 'an Airfield takes no building slot');
    for (const role of AIR_ORDER) {
      assert(ROLE_INFO[role] && UNIT_NAMES[role].length === AGES.length && isPlane(role), `${role} is missing a name or numbers`);
      assert(/Airfield/.test(why({ type: 'recruit', role })), `${role} can be built without an Airfield`);
    }
    run(st, BUILDINGS.airfield.time + 1);
    assert(R.buildings.includes('airfield'), 'the Airfield was never finished');
    const before = st.nations[1].res.gold, cost = recruitCost(st, 1, 'bomber').gold;
    step(st, [{ p: 1, type: 'recruit', region: R.id, role: 'bomber' }]);
    assert(Math.abs(before - st.nations[1].res.gold - cost) < 3, 'the plane was not paid for');
    for (let k = 1; k < AIR.perField; k++) step(st, [{ p: 1, type: 'recruit', region: R.id, role: 'fighter' }]);
    assert(/holds/.test(why({ type: 'recruit', role: 'fighter' })), 'an Airfield takes more planes than it can hold while some are still being built');
    run(st, 60);
    assert(planesAt(st, R.id) === AIR.perField && st.squads.every(q => q.air && q.home === R.id && q.st === 'park'), 'the planes are not standing at their Airfield');
    assert(/holds/.test(why({ type: 'recruit', role: 'fighter' })), 'a full Airfield takes another plane');
    // a nation that takes one in an earlier age cannot build planes there
    const old = quiet('field2', { age: 1 }), F = town(old, 1, ['airfield']);
    assert(/Industrial/.test(validate(old, { p: 1, type: 'recruit', region: F.id, role: 'fighter' })), 'planes can be built before the Industrial Age');
    return `${buildingCost(st, 1, 'airfield').gold} gold, ${AIR.perField} planes each`;
  });

  await check('a plane turns for home as soon as it has attacked', () => {
    let worst = 0;
    for (const age of [2, 3]) for (const role of ['bomber', 'fighter']) for (const [dx, dy] of [[9, 0], [0, 9], [-6, 6], [-5, -7]]) {
      const st = quiet('turn' + age, { age }), R = town(st, 1, ['airfield']), h = at(st, R), q = plane(st, R, role), m = st.map;
      // straight out from its stand, so that home is exactly behind it when it is done
      const x = Math.max(1, Math.min(m.w - 1, q.x + dx)), y = Math.max(1, Math.min(m.h - 1, q.y + dy)), far = Math.hypot(x - q.x, y - q.y), sx = q.x, sy = q.y;
      const foe = role === 'bomber' ? put(st, 2, 'siege', x, y) : null; let past = 0;
      step(st, [order([q], 1, x, y, 'attack', foe ? foe.id : undefined)]);
      const t = run(st, 60, () => { if (q.st === 'out' && role === 'fighter' && Math.hypot(q.x - x, q.y - y) < 1) { q.st = 'back'; q.shot = true; q.order = { kind: 'idle', gx: q.x, gy: q.y, attack: true, tgt: -1, fx: 0, fy: 1 }; } past = Math.max(past, Math.hypot(q.x - sx, q.y - sy) - far); return !(q.st === 'park' && q.arm > 0); });
      assert(t < 60, `the ${role} never came home`);
      worst = Math.max(worst, past / AIR.speed[role][age]);
      assert(past < AIR.speed[role][age] * 1.3, `age ${age}: the ${role} flew ${past.toFixed(1)} tiles past its target before turning`);
    }
    return `at most ${worst.toFixed(1)} s past the target`;
  });

  await check('planes never capture, hold or defend land, and stop nothing on the ground', () => {
    const st = quiet('hold'), A = town(st, 1, ['airfield']), B = nextTo(st, A, 2), b = at(st, B);
    const squad = [plane(st, A, 'bomber'), plane(st, A, 'fighter'), plane(st, A, 'fighter')];
    let over = 0;
    for (let k = 0; k < 6; k++) {   // six visits to an empty enemy town
      step(st, [order(squad, 1, b.cx, b.cy)]);
      run(st, 25, () => { if (squad.some(q => Math.hypot(q.x - b.cx, q.y - b.cy) < CAPTURE.radius)) over++; assert(!B.capture && !B.militiaCd, 'planes over a town started to capture it or raised its militia'); });
    }
    assert(over > 40, 'the planes never flew over the town');
    assert(B.owner === 2 && st.tick - B.fight > 5 * TICK_RATE, 'planes overhead put the town at war');
    // enemy troops take a town with nothing in it but parked planes, as fast as an empty one
    const empty = town(st, 1, [], 2), time = R => { const m = at(st, R); R.level = 1; R.grow = 0; const q = put(st, 2, 'line', m.cx, m.cy + 1); const t = run(st, 60, () => R.owner === 1); q._m.forEach(s => { s.hp = 0; }); run(st, 1); return t; };
    const none = time(empty), parked = time(A);
    assert(empty.owner === 2 && A.owner === 2, 'a town was not taken');
    assert(Math.abs(none - parked) < 1, `parked planes changed how long a town holds: ${parked} s, ${none} s without`);
    assert(!st.squads.some(q => q.air), 'planes parked at a captured Airfield are still there');
    return `taken in ${parked.toFixed(0)} s with planes parked, ${none.toFixed(0)} s without`;
  });

  await check('a plane flies out, attacks once, comes home and rearms before it flies again', () => {
    const notes = [];
    for (const age of [2, 3]) {
      const st = quiet('sortie' + age, { age }), A = town(st, 1, ['airfield']), B = nextTo(st, A, 2), b = at(st, B), a = at(st, A);
      const foe = (put(st, 2, 'line', b.cx, b.cy)), q = plane(st, A, 'bomber');
      let bombs = 0, land = -1, left = -1;
      step(st, [order([q], 1, foe.x, foe.y, 'attack', foe.id)]);
      const health = life(st, foe.id);
      const t = run(st, 60, () => {
        bombs += st.events.filter(e => e.type === 'fire' && e.role === 'bomber').length;
        if (left < 0 && q.st !== 'park') left = st.tick;
        if (bombs && q.st === 'park') { land = st.tick; return false; }
      });
      assert(bombs === 1, `the bomber dropped ${bombs} times`);
      assert(life(st, foe.id) < health, 'the bomb hurt nobody');
      assert(land > 0 && Math.hypot(q.x - a.cx, q.y - a.cy) < 3, 'the bomber did not come home');
      // told to go again at once, it waits until it is rearmed; told nothing more, it stays
      step(st, [order([q], 1, foe.x, foe.y, 'attack', foe.id)]);
      const wait = run(st, 60, () => q.st === 'park');
      assert(Math.abs(wait - AIR.rearm.bomber) < 1.5, `it took off again after ${wait} s, not ${AIR.rearm.bomber}`);
      run(st, 60, () => !(q.st === 'park'));
      const after = run(st, 40, () => q.st === 'park');
      assert(after === 40, 'a plane flew again without an order');
      notes.push(`${UNIT_NAMES.bomber[age]} back in ${t.toFixed(0)} s`);
    }
    return notes.join(', ');
  });

  await check('planes keep to their range, come home when told to, and move between Airfields', () => {
    const st = quiet('range', { size: 'large' }), A = town(st, 1, ['airfield']), a = at(st, A), q = plane(st, A, 'fighter');
    const far = st.regions.find(R => Math.hypot(at(st, R).cx - a.cx, at(st, R).cy - a.cy) > AIR.range[2] + 2), f = at(st, far);
    assert(/too far/i.test(validate(st, order([q], 1, f.cx, f.cy))), 'a plane can be sent out of its range without a word');
    step(st, [order([q], 1, f.cx, f.cy)]); run(st, 5);
    assert(q.st === 'park', 'a plane left for a place out of its range');
    // called home on the way out: back with its shot unspent, and ready again soon
    const B = nextTo(st, A, 2, [], 10, 18), b = at(st, B);
    step(st, [order([q], 1, b.cx, b.cy)]); run(st, 1);
    assert(q.st === 'out', 'the plane did not take off');
    step(st, [order([q], 1, 0, 0, 'hold')]);
    assert(q.st === 'back', 'the plane was not called home');
    run(st, 30, () => q.st !== 'park');
    assert(q.st === 'park' && q.arm <= AIR.turnround * TICK_RATE, 'a plane that never fired has to rearm in full');
    // to another Airfield of ours, however far; not to a full one
    const C = far; C.owner = 1; C.buildings = ['airfield']; run(st, 3);
    step(st, [order([q], 1, f.cx, f.cy)]);
    run(st, 40, () => q.st !== 'park');
    assert(q.home === C.id && Math.hypot(q.x - f.cx, q.y - f.cy) < 3, 'the plane did not move to the other Airfield');
    for (let k = 1; k < AIR.perField; k++) plane(st, C, 'bomber');
    const r = plane(st, A, 'fighter');
    assert(/room/.test(validate(st, order([r], 1, f.cx, f.cy))), 'a full Airfield takes a plane from elsewhere');
    // planes sent along with an army: the army goes, the planes do what they can
    const line = put(st, 1, 'line', a.cx, a.cy + 2);
    step(st, [order([line, r], 1, b.cx, b.cy)]);
    assert(line.order.kind === 'move' && (run(st, 2), r.st === 'out'), 'an army and its planes did not both set out');
    return `${AIR.range[2]} tiles, then ${AIR.range[3]}`;
  });

  await check('Ranged squads of every age, forts, keeps and patrol ships shoot planes down', () => {
    // seconds a bomber of `age` lasts beside a squad of nation 2, which is in `foeAge`
    const over = (role, age = 2, foeAge = 2) => {
      const st = quiet('flak' + role, { age, type: ROLES[role].ship ? 'islands' : 'continent' }), M = at(st, town(st, 2)), A = town(st, 1, ['airfield'], 6);
      st.nations[2].age = foeAge;
      const p = ROLES[role].ship ? wetNear(st, M.cx, M.cy) : { x: M.cx, y: M.cy };
      put(st, 2, role, p.x, p.y);
      return lasts(st, plane(st, A, 'bomber'), p.x, p.y);
    };
    const times = AGES.map((_, a) => over('ranged', 2, a));
    times.forEach((t, a) => assert(t < 20, `${UNIT_NAMES.ranged[a]} never shot a plane down (${t} s)`));
    // each archer hits a plane as hard as anyone later: only the size of the squad differs
    assert(times[0] < times[3] * 1.5, `Archers take ${times[0]} s, a Fire Team ${times[3]} s`);
    assert(over('ranged', 3, 0) < 20, 'Archers cannot shoot down a jet');
    const patrol = over('patrol');
    assert(patrol < 20, 'a patrol ship never shot a plane down');
    for (const role of ['line', 'shock', 'siege', 'gunship']) assert(over(role) === Infinity, `${UNIT_NAMES[role][2]} shot down a plane`);
    // the guns of a fort, and of a capital
    const guns = pick => { const st = quiet('walls'), A = town(st, 1, ['airfield'], 6), M = at(st, pick(st)); return lasts(st, plane(st, A, 'bomber'), M.cx, M.cy); };
    const fort = guns(st => town(st, 2, ['fort'])), keep = guns(st => st.regions[st.nations[2].capital]);
    assert(fort < 20 && keep < fort, `a fort takes ${fort} s to shoot a plane down, a capital ${keep} s`);
    return `one Ranged squad ${times[0].toFixed(1)} s, a fort ${fort.toFixed(1)} s, a capital ${keep.toFixed(1)} s, a patrol ship ${patrol.toFixed(1)} s in reach`;
  });

  await check('fighters rise by themselves against planes near their Airfield, and never touch the ground', () => {
    const st = quiet('scramble'), A = town(st, 1, ['airfield']), B = nextTo(st, A, 2, ['airfield']), a = at(st, A), b = at(st, B);
    const raid = plane(st, A, 'bomber'), guards = [plane(st, B, 'fighter'), plane(st, B, 'fighter')];
    run(st, 5);
    assert(guards.every(q => q.st === 'park'), 'fighters took off with nothing in the air');
    step(st, [order([raid], 1, b.cx, b.cy)]);
    let up = false, hits = 0;
    run(st, 40, () => { up = up || guards.some(q => q.st === 'out'); hits += st.events.filter(e => e.type === 'fire' && e.role === 'fighter').length; });
    assert(up && hits >= 1, 'no fighter rose to meet a bomber over its Airfield');
    assert(hits <= guards.length, 'a fighter fired twice in one sortie');
    assert(!alive(st, raid) || raid._m[0].hp < raid._m[0].mhp, 'the bomber was not hit');
    // sent at troops, a fighter circles over them, hurts nobody and comes home
    const foe = (put(st, 2, 'line', b.cx, b.cy)), f = plane(st, A, 'fighter'), whole = life(st, foe.id);
    st.squads.filter(q => q.air && q.n === 2).forEach(q => q._m.forEach(s => { s.hp = 0; }));
    step(st, [order([f], 1, foe.x, foe.y, 'attack', foe.id)]);
    let near = 0; run(st, 40, () => { if (Math.hypot(f.x - b.cx, f.y - b.cy) < 6) near++; });
    assert(near > 3 * TICK_RATE, `the fighter spent ${near / TICK_RATE} s over its place`);
    assert(life(st, foe.id) === whole, 'a fighter hurt troops on the ground');
    assert(f.st === 'park', 'the fighter never came home');
    return `${hits} bursts`;
  });

  await check('bombs suit siege units, ships and packed troops, and do little to a lone squad or to walls', () => {
    // the share of their price the things under one bomb lose
    const price = (st, role) => { const c = recruitCost(st, 1, role); return c.gold + (c.wood || 0); };
    const bomb = (setup, type = 'continent') => {
      const st = quiet('bombs' + type, { type }), A = town(st, 1, ['airfield']), B = nextTo(st, A, 2, [], 4, 19), M = at(st, B), foes = setup(st, B, M), q = plane(st, A, 'bomber');
      const worth = () => foes.reduce((a, f) => a + life(st, f.id) / (f._size * f._hp) * price(st, f.role), 0);
      for (const f of foes) { f._size = f.size; f._hp = f._m[0].mhp; }
      const w0 = worth(), h0 = B.hp;
      for (const s of st.soldiers) s.cd = 1e6;   // nobody shoots back
      step(st, [order([q], 1, foes[0] ? foes[0].x : M.cx, foes[0] ? foes[0].y : M.cy, 'attack', ...(foes[0] ? [foes[0].id] : []))]);
      let low = h0; run(st, 25, () => { low = Math.min(low, B.hp); });   // (walls mend themselves afterwards)
      return { lost: w0 - worth(), walls: h0 ? (h0 - low) / B.mhp : 0 };
    };
    const line = bomb((st, B, M) => [put(st, 2, 'line', M.cx, M.cy)]).lost;
    const pack = bomb((st, B, M) => [0, 1, 2, 3].map(() => put(st, 2, 'line', M.cx, M.cy))).lost;
    const siege = bomb((st, B, M) => [put(st, 2, 'siege', M.cx, M.cy)]).lost;
    const ship = bomb((st, B, M) => { const p = wetNear(st, M.cx, M.cy); return [put(st, 2, 'patrol', p.x, p.y)]; }, 'islands').lost;
    const walls = bomb((st, B) => { B.buildings = ['fort']; B.hp = B.mhp = FORT.hp * 1.5 * 1.2; return []; }).walls;
    assert(line > 0 && pack > line * 2.5, `four squads in a heap lose ${pack.toFixed(0)}, one squad ${line.toFixed(0)}`);
    assert(siege > line * 2.5, `a siege squad loses ${siege.toFixed(0)}, a Line squad ${line.toFixed(0)}`);
    assert(ship > line * 1.5, `a patrol ship loses ${ship.toFixed(0)}, a Line squad ${line.toFixed(0)}`);
    assert(walls > 0 && walls < 0.06, `one bomb takes ${(walls * 100).toFixed(1)}% off a fort`);
    return `worth lost: squad ${line.toFixed(0)}, four in a heap ${pack.toFixed(0)}, siege ${siege.toFixed(0)}, ship ${ship.toFixed(0)}; fort ${(walls * 100).toFixed(1)}%`;
  });

  // Nation 1 has bombers at A, nation 2 the town B in their reach. Steps until the next bomb has come down.
  const bombing = (seed, buildings = ['barracks'], n = 1) => {
    const st = quiet(seed), A = town(st, 1, ['airfield']), B = nextTo(st, A, 2, buildings), bombers = Array.from({ length: n }, () => plane(st, A, 'bomber'));
    return { st, A, B, M: at(st, B), bombers, down: () => { const t = run(st, 40, () => !st.events.some(e => e.type === 'impact' && e.kind === 'bomb')); assert(t < 40, 'no bomb came down'); } };
  };
  await check('a bomb on a town stops its building, recruiting and refilling for a while', () => {
    const { st, A, B, M, bombers, down } = bombing('stun'), C = nextTo(st, B, 2, ['barracks'], 5, 30), T = AIR.stun.town * TICK_RATE;
    st.nations[2].age = 1;   // (from the Industrial Age squads also refill away from a Barracks)
    const thin = put(st, 2, 'line', M.cx + 0.5, M.cy + 3.2), left = R => R.queue[0].left; thin.size += 3;   // a squad short of three soldiers, out of the blast
    for (const R of [A, B, C]) { R.queue = [{ role: 'line', left: 9000, total: 9000 }]; R.build = { kind: 'market', left: 9000, total: 9000 }; }
    const had = thin._m.length;
    step(st, [order(bombers, 1, M.cx, M.cy)]); thin.size = had; down(); thin.size += 3;
    const q = left(B), b = B.build.left, other = [left(A), left(C)];
    const twin = deserialize(serialize(st)); run(st, T / TICK_RATE - 0.5); run(twin, T / TICK_RATE - 0.5);
    assert(left(B) === q && B.build.left === b, `the town went on with its work: ${q - left(B)} ticks of recruiting, ${b - B.build.left} of building`);
    assert(thin._m.length === had, 'the Barracks went on filling up squads');
    assert(left(A) < other[0] && left(C) < other[1], 'a town that was not hit stopped too');
    assert(checksum(st) === checksum(twin) && twin.regions[B.id].queue[0].left === q, 'a save forgets that the town was bombed');
    run(st, 3); assert(left(B) < q && B.build.left < b, 'the town never went back to work');
    run(st, 6); assert(thin._m.length > had, 'the Barracks never went back to filling up squads');
    return `${AIR.stun.town} s`;
  });
  await check('no number of bombers can keep a town shut for good', () => {
    const { st, B, M, bombers } = bombing('shut', ['barracks'], 3); B.queue = [{ role: 'line', left: 9000, total: 9000 }]; let bombs = 0;
    const secs = 4 * AIR.stun.every; run(st, secs, t => { for (const q of bombers) q.arm = 0; if (t % 10 === 0) st.squads.forEach(q => { if (q.st === 'park') q.order = { kind: 'sortie', gx: M.cx, gy: M.cy, attack: true, tgt: -1, fx: 0, fy: 1 }; }); bombs += st.events.filter(e => e.type === 'fire').length; });
    const open = (9000 - B.queue[0].left) / (secs * TICK_RATE); assert(bombs > 12, `only ${bombs} bombs fell`);
    assert(open > 0.45, `the town worked ${(open * 100).toFixed(0)}% of the time under ${bombs} bombs`);
    return `open ${(open * 100).toFixed(0)}% of the time under ${bombs} bombs in ${secs} s`;
  });
  await check('a bomber sent at a town bombs the town, one sent at a squad bombs the squad', () => {
    const { st, B, M, bombers, down } = bombing('aim', ['barracks'], 2), [p, q] = bombers, near = put(st, 2, 'line', M.cx + 2.6, M.cy);
    for (const s of near._m) s.cd = 1e6;
    B.queue = [{ role: 'line', left: 9000, total: 9000 }]; const whole = life(st, near.id);
    step(st, [order([p], 1, M.cx + 0.4, M.cy - 0.3)]); down(); const l = B.queue[0].left; run(st, 1);
    assert(B.queue[0].left === l, 'the bomb missed the town it was meant for');
    const F = quiet('aim2'), FA = town(F, 1, ['airfield']), FM = at(F, FA), far = put(F, 2, 'line', FM.cx + 9, FM.cy), r = plane(F, FA, 'bomber'), all = life(F, far.id);
    step(F, [order([r], 1, far.x, far.y, 'attack', far.id)]); run(F, 20);
    assert(life(F, far.id) < all, 'the bomb missed the squad it was meant for');
    assert(whole > 0 && q.st === 'park', 'a bomber nobody sent took off');
  });
  await check('pointing planes at a town means the town, even with a squad\'s flag in front of it', () => {
    const { st, B, M, bombers } = bombing('point', ['barracks'], 1), near = put(st, 2, 'line', M.cx, M.cy + 3), own = put(st, 1, 'line', M.cx, M.cy + 8), { targetAt, regionAt, mine, only, mySquad } = Game.prototype, sent = []; step(st, null);
    // a screen of 20 pixels a tile, where the squad's flag stands over the town
    const renderer = { ppt: 20, toWorld: (x, y) => [x / 20, y / 20], toScreen: (x, y) => [x * 20, y * 20] }, game = { state: st, me: 1, renderer, targetAt, regionAt, mine, only, mySquad, planeAt: () => null, squadAt: () => near.id, send: c => sent.push(c), ui: { selected: new Set() } };
    const aim = (squads, x, y) => { game.ui.selected = new Set(squads.map(q => q.id)); Game.prototype.orderAt.call(game, x * 20, y * 20, 'attack'); return sent.pop(); };
    const c = aim(bombers, M.cx + 0.5, M.cy - 0.4); assert(c.target === undefined && Math.hypot(c.x - M.cx, c.y - M.cy) < 1, `the bomber was sent at ${c.target === near.id ? 'the squad' : 'something else'}`);
    assert(aim(bombers, M.cx, M.cy + 3).target === near.id, 'a squad away from the town could not be picked');
    B.owner = 1; assert(aim(bombers, M.cx, M.cy).target === near.id, 'a town of our own kept a squad from being picked'); B.owner = 2; assert(aim([own], M.cx, M.cy).target === undefined, 'soldiers were sent at a target');
  });
  await check('bombed squads hit weaker for a while, and still shoot at planes as well as ever', () => {
    // the damage in each shot of a Ranged squad facing an enemy it can reach, before and after a bomb
    const { st, M, bombers, down } = bombing('shaken', ['barracks'], 2), guns = put(st, 2, 'ranged', M.cx, M.cy - 5), foe = put(st, 1, 'line', M.cx, M.cy);
    const shots = secs => { const seen = new Set(), at = { ground: [], up: [] }; run(st, secs, () => { for (const s of foe._m) { s.hp = s.mhp; s.cd = 1e6; } for (const p of st.projectiles) if (p.n === 2 && !seen.has(p.id)) { seen.add(p.id); at[p.flak ? 'up' : 'ground'].push(p.dmg); } }); return at; };
    const mean = l => l.reduce((a, x) => a + x, 0) / l.length, before = mean(shots(4).ground);
    step(st, [order([bombers[0]], 1, guns.x, guns.y, 'attack', guns.id)]); down();
    const T = AIR.stun.squad, during = shots(T - 0.3), after = (shots(1), shots(4));
    assert(before > 0 && during.ground.length && after.ground.length, 'nobody fired');
    assert(Math.abs(mean(during.ground) / before - AIR.stun.hit) < 0.02, `a bombed squad hits ${(mean(during.ground) / before).toFixed(2)} times as hard, not ${AIR.stun.hit}`);
    assert(Math.abs(mean(after.ground) / before - 1) < 0.02, 'the squad never recovered');
    const up = during.up; for (const d of up) assert(Math.abs(d - bombers[0]._m[0].mhp * AIR.flak.ranged.hit) < 1e-6, 'a bombed squad hits planes weaker');
    // and hand to hand: what one blow takes off, bombed and not
    const blow = shaken => {
      const { st, M, bombers, down } = bombing('blow'), a = put(st, 2, 'line', M.cx, M.cy - 5), b = put(st, 1, 'line', M.cx, M.cy - 4); let hurt = 0, blows = 0;
      if (shaken) { step(st, [order(bombers, 1, a.x, a.y, 'attack', a.id)]); down(); }
      for (const s of b._m) s.hp = s.mhp;
      run(st, T - 0.3, () => { blows += st.events.filter(e => e.type === 'melee' && e.n === 2).length; for (const s of b._m) { hurt += s.mhp - s.hp; s.hp = s.mhp; s.cd = 1e6; } });
      assert(blows > 5, 'nobody struck'); return hurt / blows;
    };
    const r = blow(true) / blow(false); assert(Math.abs(r - AIR.stun.hit) < 0.08, `a bombed Line squad hits ${r.toFixed(2)} times as hard, not ${AIR.stun.hit}`);
    return `${Math.round((1 - AIR.stun.hit) * 100)}% weaker for ${T} s`;
  });

  await check('only the first bomb on a battle shakes anyone; troops further off can still be surprised', () => {
    const { st, M } = bombing('guard', []), at = d => put(st, 2, 'line', M.cx + d, M.cy), G = AIR.stun.guard, a = at(-G), b = at(0), far = at(G + 5); step(st, null);   // a and b in one battle, out of reach of the same bomb
    const drop = q => { const s = q._m[0]; hooks.bombed(st, 1, s.x, s.y); }, now = () => [a, b, far].map(q => shaken(st, q)).join();
    drop(a); assert(now() === 'true,false,false', `after the first bomb: ${now()}`);
    drop(b); assert(now() === 'true,false,false', `a second bomb on the same battle shook more: ${now()}`);
    drop(far); assert(now() === 'true,false,true', `a bomb on troops ${G + 5} tiles further off shook nobody: ${now()}`);
    st.tick += AIR.stun.every * TICK_RATE; drop(b); assert(now() === 'false,true,false', `${AIR.stun.every} seconds later: ${now()}`);
  });
  await check('no number of bombers can keep a squad shaken for good', () => {
    const { st, M, bombers } = bombing('dazed', [], 3), sq = put(st, 2, 'line', M.cx, M.cy - 4), secs = 4 * AIR.stun.every; let bombs = 0, shook = 0;
    run(st, secs, t => {
      for (const q of bombers) { q.arm = 0; if (t % 10 === 0 && q.st === 'park') q.order = { kind: 'sortie', gx: sq.x, gy: sq.y, attack: true, tgt: sq.id, fx: 0, fy: 1 }; }
      for (const s of sq._m) { s.hp = s.mhp; s.cd = 1e6; } bombs += st.events.filter(e => e.type === 'impact' && e.kind === 'bomb').length; if (shaken(st, sq)) shook++;
    });
    const part = shook / (secs * TICK_RATE); assert(bombs > 12, `only ${bombs} bombs fell`); assert(shook > 0 && part < 0.55, `the squad was shaken ${(part * 100).toFixed(0)}% of the time under ${bombs} bombs`);
    return `shaken ${(part * 100).toFixed(0)}% of the time under ${bombs} bombs in ${secs} s`;
  });
  await check('planes whose Airfield falls land at another with room, or crash', () => {
    const st = quiet('lost'), A = town(st, 1, ['airfield']), a = at(st, A), C = nextTo(st, A, 1, ['airfield']), B = nextTo(st, A, 2), b = at(st, B);
    plane(st, C, 'bomber'); plane(st, C, 'bomber');   // room for one more
    const out = [plane(st, A, 'fighter'), plane(st, A, 'fighter')], home = plane(st, A, 'bomber');
    step(st, [order(out, 1, b.cx, b.cy)]);
    run(st, 3);
    assert(out.every(q => q.st === 'out'), 'the fighters are not in the air');
    A.owner = 2;   // taken while they are out
    run(st, 40);
    assert(!alive(st, home), 'a plane parked at a captured Airfield escaped');
    const saved = out.filter(q => alive(st, q));
    assert(saved.length === 1 && saved[0].home === C.id && saved[0].st === 'park', `${saved.length} of two planes found the one free place`);
    // no Airfield left at all
    const last = st.squads.filter(q => q.air && q.n === 1);
    step(st, [order(last, 1, b.cx, b.cy)]); run(st, 3);
    C.buildings = []; run(st, 40);
    assert(!st.squads.some(q => q.air && q.n === 1), 'planes with nowhere to land are still flying');
    return 'one landed, one crashed';
  });

  await check('planes replay identically from a save, on the ground and in the air', () => {
    const setup = () => {
      const st = quiet('flight'), A = town(st, 1, ['airfield']), B = nextTo(st, A, 2, ['airfield']), b = at(st, B), a = at(st, A);
      const X = ['bomber', 'bomber', 'fighter'].map(r => plane(st, A, r)), Y = ['fighter', 'fighter', 'bomber'].map(r => plane(st, B, r));
      put(st, 2, 'ranged', b.cx, b.cy + 1); put(st, 2, 'siege', b.cx + 1, b.cy + 2); put(st, 1, 'ranged', a.cx, a.cy + 1);
      return { st, X, Y, a, b };
    };
    const go = (st, t) => {   // both sides send everything every 20 s
      if (t % (20 * TICK_RATE) !== 0) return null;
      const A = st.regions.find(R => R.owner === 1 && R.buildings.includes('airfield')), B = st.regions.find(R => R.owner === 2 && R.buildings.includes('airfield')), of = n => st.squads.filter(q => q.air && q.n === n);
      return [[1, B], [2, A]].filter(([n]) => of(n).length).map(([n, R]) => order(of(n), n, at(st, R).cx, at(st, R).cy));
    };
    const a = setup().st, b = setup().st, copies = []; let fired = 0, aloft = 0;
    for (let t = 0; t < 100 * TICK_RATE; t++) {
      step(a, go(a, t)); step(b, go(b, t)); for (const c of copies) step(c, go(c, t));
      fired += a.events.filter(e => e.type === 'fire' && isPlane(e.role)).length;
      if (t % (15 * TICK_RATE) === 60) { if (a.squads.some(q => q.air && q.st !== 'park')) aloft++; copies.push(deserialize(serialize(a))); }
    }
    assert(fired > 5 && aloft > 2, `only ${fired} attacks, ${aloft} saves with planes in the air`);
    assert(checksum(a) === checksum(b), 'two runs of the same air battle differ');
    copies.forEach((c, k) => assert(checksum(c) === checksum(a), `the match saved at ${k * 15 + 3} s went on differently`));
    // a save from 2.17 (state version 6) has no planes and still loads
    const old = createMatch({ seed: 'old', mode: 'sp', size: 'small', type: 'islands', players: [{ name: 'A', color: 1, human: true }, { name: 'B', color: 2, ai: { personality: 'warlord', difficulty: 'normal' } }] });
    run(old, 30);
    const raw = JSON.parse(serialize(old)); raw.version = 6;
    const back = deserialize(JSON.stringify(raw));
    run(old, 30); run(back, 30);
    assert(checksum(old) === checksum(back), 'a 2.17 save went on differently');
    // multiplayer carries every order planes take
    for (const c of [order([{ id: 5 }], 1, 3, 4, 'attack', 9), order([{ id: 5 }], 1, 3, 4, 'hold'), { p: 1, type: 'build', region: 3, kind: 'airfield' }, { p: 1, type: 'recruit', region: 3, role: 'bomber' }]) {
      const s = sanitize(c); assert(s && s.type === c.type && s.kind === c.kind && s.role === c.role && s.target === c.target, `a ${c.type} order for planes does not pass the server`);
    }
    return `${fired} attacks, ${copies.length} saves, ${aloft} with planes in the air`;
  });

  // A match that begins in the Industrial Age, seven towns each and full stores, with an army at every AI's capital.
  const later = (difficulty, players) => {
    const st = createMatch({ seed: 'airai', mode: 'sp', size: 'medium', type: 'continent', players: players.map((ai, k) => ({ name: 'N' + k, color: k + 1, ...(ai ? { ai: { personality: ['warlord', 'architect', 'merchant', 'opportunist'][k], difficulty } } : { human: true }) })) });
    const m = st.map, A = st.nations.filter(N => N.id > 0), d = (R, n) => (at(st, R).cx - m.regions[m.starts[n - 1]].cx) ** 2 + (at(st, R).cy - m.regions[m.starts[n - 1]].cy) ** 2;
    for (const R of st.regions) R.camp = false;
    for (const N of A) { startAge(st, N, 2); N.pending = null; N.res = { food: 800, wood: 900, gold: 1200 }; }
    for (let k = 0; k < 6; k++) for (const N of A) { const R = st.regions.filter(R => R.owner === 0).sort((a, b) => d(a, N.id) - d(b, N.id) || a.id - b.id)[0]; if (R) { R.owner = N.id; R.level = 2; } }
    for (const N of A) if (N.ai) { const M = m.regions[N.capital]; for (let k = 0; k < 6; k++) spawnSquad(st, N.id, k % 2 ? 'ranged' : 'line', M.cx + (k % 4) - 2, M.cy + 2 + (k >> 2)); }
    rebuildIndex(st);
    return { st, d };
  };
  const watch = (st, secs, n) => {
    const got = { field: 0, bomber: 0, fighter: 0, sorties: 0 };
    run(st, secs, () => { for (const e of st.events) {
      if (n && e.n !== n) continue;
      if (e.type === 'built' && e.kind === 'airfield') got.field = got.field || st.tick / TICK_RATE;
      if (e.type === 'recruited' && got[e.role] !== undefined) got[e.role]++;
      if (e.type === 'takeoff') got.sorties++;
    } });
    return got;
  };

  await check('AIs build Airfields and send planes on every difficulty, Easy later and less often', () => {
    const [easy, normal, hard] = ['easy', 'normal', 'hard'].map(d => watch(later(d, [1, 1, 1, 1]).st, 300));
    for (const [d, g] of Object.entries({ easy, normal, hard })) assert(g.field && g.bomber && g.sorties, `the ${d} AIs built ${g.field ? 'an' : 'no'} Airfield and ${g.bomber} bombers, and flew ${g.sorties} times`);
    assert(easy.field > normal.field + 20 && normal.field >= hard.field, `Airfields at ${easy.field}, ${normal.field} and ${hard.field} s`);
    assert(easy.sorties < normal.sorties && easy.sorties < hard.sorties, `Easy flew ${easy.sorties} times, Normal ${normal.sorties}, Hard ${hard.sorties}`);
    return `first Airfield after ${easy.field.toFixed(0)}, ${normal.field.toFixed(0)}, ${hard.field.toFixed(0)} s; ${easy.sorties}, ${normal.sorties}, ${hard.sorties} flights`;
  });

  await check('AIs answer enemy planes with fighters and Ranged squads on every difficulty', () => {
    const out = [];
    for (const d of ['easy', 'normal', 'hard']) {
      const { st, d: far } = later(d, [0, 1, 0]), home = at(st, st.regions[st.nations[1].capital]), F = st.regions.filter(R => R.owner === 1 && !R.capital).sort((a, b) => far(a, 1) - far(b, 1))[0];
      F.buildings = ['airfield']; for (const r of ['bomber', 'bomber', 'fighter']) basePlane(st, F, r);
      for (let k = 0; k < 14; k++) spawnSquad(st, 1, k % 2 ? 'ranged' : 'line', home.cx + (k % 5) - 2, home.cy + 2 + Math.floor(k / 5));
      setWar(st, 1, 2, true); rebuildIndex(st);
      const got = watch(st, 240, 2);
      assert(got.fighter, `the ${d} AI built no fighters against three enemy planes`);
      const share = foes => { const want = { line: 0.3, ranged: 0.3, shock: 0.25, siege: 0.15 }; armyAgainstPlanes({ sky: { foes: Array(foes), bombers: foes } }, want); return want.ranged / (want.line + want.ranged + want.shock + want.siege); };
      assert(share(3) > share(0) * 1.2 && share(6) > share(3) * 1.1 && share(12) > share(6) * 1.1, `the ${d} AI does not want more Ranged squads the more planes it faces`);
      out.push(got.fighter);
    }
    return `${out.join(', ')} fighters`;
  });

  await check('AI bombers pick the target worth most and leave well-guarded ones alone', () => {
    const st = quiet('pick'), A = town(st, 1, ['airfield']), B = nextTo(st, A, 2), b = at(st, B), N = st.nations[1];
    N.human = false; N.ai = { personality: 'warlord', difficulty: 'hard' };
    const lone = put(st, 2, 'line', b.cx + 4, b.cy), guns = put(st, 2, 'siege', b.cx - 3, b.cy + 1), bomber = plane(st, A, 'bomber');
    const aim = () => { bomber.order = { kind: 'idle' }; airForce(st, N, {}, { ...DIFFICULTY.hard, counterSkill: 1 }, { sky: lookToSky(st, N, { own: st.regions.filter(R => R.owner === 1) }), threats: [], own: [] }); step(st, null); return bomber.order.tgt ?? -1; };
    assert(aim() === guns.id, `the bomber went for ${aim() === lone.id ? 'one lone squad' : 'nothing'} with siege guns in reach`);
    bomber.st = 'park'; bomber.arm = 0; bomber.up = 0; bomber.x = at(st, A).cx; bomber.y = at(st, A).cy;
    for (let k = 0; k < 10; k++) put(st, 2, 'ranged', guns.x + (k % 5) - 2, guns.y + (k > 4 ? 1.2 : -1.2));
    step(st, null);
    assert(aim() !== guns.id, 'one bomber was sent into ten Ranged squads');
  });
  await check('AI bombers stop towns that are busy, and hit the troops that are fighting first', () => {
    const { st, A, B, M, bombers } = bombing('busy', ['barracks'], 3), N = st.nations[1]; N.human = false; N.ai = { personality: 'warlord', difficulty: 'hard' };
    const think = () => { for (const q of bombers) Object.assign(q, { st: 'park', arm: 0, up: 0, shot: false, order: { kind: 'idle' } }); airForce(st, N, {}, { ...DIFFICULTY.hard, counterSkill: 1 }, { sky: lookToSky(st, N, { own: [A] }), threats: [], own: [A] }); return bombers.filter(q => q.order.kind === 'sortie').map(q => q.order); };
    const at = o => o.tgt >= 0 ? 'squad' : Math.hypot(o.gx - M.cx, o.gy - M.cy) < 1 ? 'town' : 'nowhere';
    step(st, null);
    assert(!think().length, 'bombers were sent at a town that was doing nothing');
    B.queue = [{ role: 'shock', left: 200, total: 220 }, { role: 'shock', left: 220, total: 220 }];
    const go = think(); assert(go.length === 1 && at(go[0]) === 'town', `${go.length} bombers went for the busy town, not one`);
    B.bomb = st.tick - (AIR.stun.town + 2) * TICK_RATE; assert(!think().length, 'a bomber was sent at a town that cannot be stopped again yet'); B.bomb = undefined; B.queue = [];
    // two squads alike, one of them in a fight
    const calm = put(st, 2, 'line', M.cx + 1, M.cy + 4), busy = put(st, 2, 'line', M.cx - 6, M.cy + 4); busy.st = 'fight'; step(st, null); busy.st = 'fight'; calm.st = 'idle';
    const o = think(); assert(o.length && o[0].tgt === busy.id, 'the bombers left the squad that was fighting');
  });
  await check('AI bombers spread their bombs over a battle', () => {
    const { st, A, M, bombers } = bombing('busy', [], 3), N = st.nations[1]; N.human = false; N.ai = { personality: 'warlord', difficulty: 'hard' };
    // three pairs of squads in a fight, further apart than a bomb shakes
    const all = [-7, 0, 7].flatMap(d => [0, 0.6].map(e => put(st, 2, 'line', M.cx + d, M.cy + 3 + e))); step(st, null); for (const q of all) q.st = 'fight';
    airForce(st, N, {}, { ...DIFFICULTY.hard, counterSkill: 1 }, { sky: lookToSky(st, N, { own: [A] }), threats: [], own: [A] });
    const spots = new Set(bombers.filter(q => q.order.kind === 'sortie').map(q => Math.round((q.order.gx - M.cx) / 7)));
    assert(spots.size === 3, `three bombers went for ${spots.size} of the three groups`);
  });
  await check('the AI follows the front with its planes', () => {
    // its only Airfield is out of reach of the town it wants, and it holds land that is not
    const st = quiet('follow', { size: 'large' }), N = st.nations[1], m = st.map; N.human = false; N.ai = { personality: 'warlord', difficulty: 'normal' };
    const d = (a, b) => Math.hypot(at(st, a).cx - at(st, b).cx, at(st, a).cy - at(st, b).cy), free = st.regions.filter(R => R.owner === 0 && m.starts.every(s => d(R, st.regions[s]) > 9));
    const [A, B, T] = free.flatMap(A => free.flatMap(B => free.filter(T => d(A, T) > AIR.range[2] + 4 && d(B, T) > 7 && d(B, T) < 13).map(T => [A, B, T])))[0]; A.owner = B.owner = 1; T.owner = 2; A.buildings = ['airfield'];
    for (const R of free.filter(R => R.owner === 0).slice(0, 6)) R.owner = 1;
    const q = [plane(st, A, 'bomber'), plane(st, A, 'bomber'), plane(st, A, 'bomber')]; step(st, null);
    const view = () => { const own = st.regions.filter(R => R.owner === 1), ctx = { own, frontier: [], threats: [] }; ctx.sky = lookToSky(st, N, ctx); return ctx; };
    const want = near => fieldToBuild(st, N, { airFrom: -1e6 }, DIFFICULTY.normal, view(), 200, near), R = want(at(st, T));
    assert(R && d(R, T) < AIR.range[2] - 2, 'no second Airfield was wanted near the front');
    assert(!want({ cx: at(st, A).cx + 6, cy: at(st, A).cy }), 'a second Airfield was wanted with the front in reach of the first');
    B.buildings = ['airfield']; airForce(st, N, { target: T.id }, DIFFICULTY.normal, view()); step(st, null);
    assert(q.every(q => q.home === B.id), `${q.filter(q => q.home === B.id).length} of 3 bombers moved to the Airfield near the front`);
  });
}
