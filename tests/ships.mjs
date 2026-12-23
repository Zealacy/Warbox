// The checks for warships: sailing, saves, blockades, shelling, forts, repairs and orders. Called from tests/run.mjs.
import { createMatch, step } from '../src/sim/sim.js';
import { serialize, deserialize, checksum } from '../src/sim/state.js';
import { validate } from '../src/sim/commands.js';
import { spawnSquad, rebuildIndex } from '../src/sim/units.js';
import { setWar, incomeOf, harbourYield, startAge, recruitCost, underFire } from '../src/sim/world.js';
import { sanitize } from '../src/net/relay.js';
import { ROLES, SHIPS, SHIP_ORDER, BLOCKADE, FORT, TICK_RATE, UNIT_NAMES, ROLE_INFO, AGES } from '../src/config.js';

// An archipelago with nobody on it: no armies, no bandits, plenty of everything. Nations 1 and 2 are at war.
function quiet(seed, players = 3) {
  const st = createMatch({ seed, mode: 'sp', size: 'medium', type: 'islands', players: Array.from({ length: players }, (_, k) => ({ name: 'N' + (k + 1), color: k + 1, human: k === 0 })) });
  st.squads.length = 0; st.soldiers.length = 0;
  for (const R of st.regions) R.camp = false;
  for (const N of st.nations) if (N.id > 0) N.res = { food: 1e6, wood: 1e6, gold: 1e6 };
  setWar(st, 1, 2, true);
  rebuildIndex(st);
  return st;
}
const mid = (st, i) => ({ x: (i % st.map.w) + 0.5, y: Math.floor(i / st.map.w) + 0.5 });
const dockOf = (st, R) => mid(st, st.map.regions[R.id].dock);
// A free coastal region well away from every capital's guns, given to nation n with these buildings.
function town(st, n, buildings, skip = 0) {
  const m = st.map, far = R => Math.min(...m.starts.map(s => (m.regions[s].cx - m.regions[R.id].cx) ** 2 + (m.regions[s].cy - m.regions[R.id].cy) ** 2));
  const R = st.regions.filter(R => R.owner === 0 && m.regions[R.id].dock >= 0).sort((a, b) => far(b) - far(a) || a.id - b.id)[skip];
  R.owner = n; R.buildings = [...buildings];
  if (buildings.includes('fort')) R.hp = R.mhp = FORT.hp;
  return R;
}
const put = (st, n, role, x, y) => { const q = spawnSquad(st, n, role, x, y); rebuildIndex(st); return q; };
const order = (squads, p, x, y, mode = 'attack', target) => ({ p, type: 'order', squads: squads.map(q => q.id), x, y, mode, ...(target === undefined ? {} : { target }) });
const run = (st, secs, each) => { for (let t = 0; t < secs * TICK_RATE; t++) { step(st, null); if (each && each(t) === false) return t / TICK_RATE; } return secs; };
const near = (a, b, tol) => Math.abs(a - b) <= tol;

export async function shipChecks(check, assert) {
  await check('warships are built at a Harbour, with a reason when they are not', () => {
    const st = quiet('yard'), R = town(st, 1, ['harbour']), B = town(st, 1, ['barracks'], 1), cap = st.nations[1].capital;
    for (const role of SHIP_ORDER) {
      assert(ROLE_INFO[role] && UNIT_NAMES[role].length === AGES.length && ROLES[role].ship, `${role} is missing a name or numbers`);
      for (const r of [cap, B.id]) assert(/Harbour/.test(validate(st, { p: 1, type: 'recruit', region: r, role })), `${role} can be built without a Harbour`);
      assert(validate(st, { p: 1, type: 'recruit', region: R.id, role }) === null, `${role} cannot be built at a Harbour`);
    }
    assert(validate(st, { p: 1, type: 'recruit', region: R.id, role: 'line' }) !== null, 'a Harbour trains infantry');
    const before = { ...st.nations[1].res }, cost = recruitCost(st, 1, 'patrol');
    step(st, [{ p: 1, type: 'recruit', region: R.id, role: 'patrol' }]);
    assert(near(before.gold - st.nations[1].res.gold, cost.gold, 2), 'the ship was not paid for');
    run(st, 30);
    const q = st.squads.find(q => q.n === 1);
    assert(q && q.ship && q.role === 'patrol' && st.path.wet(q.x, q.y), 'no ship was launched');
    st.nations[1].res.gold = 0;
    assert(/gold/.test(validate(st, { p: 1, type: 'recruit', region: R.id, role: 'gunship' })), 'a ship nobody can pay for gave no reason');
    return `${UNIT_NAMES.patrol[0]} launched at the dock`;
  });

  await check('ships reach every place they are sent, stay on water and never get stuck', () => {
    let trips = 0, longest = 0;
    for (const [seed, size] of [['s1', 'medium'], ['s2', 'small'], ['s3', 'large']]) {
      const st = createMatch({ seed, mode: 'sp', size, type: 'islands', players: [{ name: 'A', color: 1, human: true }, { name: 'B', color: 2 }] });
      st.squads.length = 0; st.soldiers.length = 0; for (const R of st.regions) R.camp = false;
      st.nations[1].res = { food: 1e7, wood: 0, gold: 0 };
      const P = st.path, m = st.map, seas = [];
      for (let i = 0; i < P.wpart.length; i++) if (P.wpart[i] >= 0) seas.push(i);
      let r = 7; const pick = n => { r = (r * 1103515245 + 12345) % 2147483648; return Math.floor(r / 2147483648 * n); };
      const fleet = Array.from({ length: 8 }, (_, k) => { const c = mid(st, seas[pick(seas.length)]); return spawnSquad(st, 1, SHIP_ORDER[k % 2], c.x, c.y); });
      rebuildIndex(st);
      for (let go = 0; go < 6; go++) {
        // half the time all together to one place, otherwise each its own way: places on land as well as on the water
        const cmds = go % 2 ? [order(fleet, 1, pick(m.w * 10) / 10, pick(m.h * 10) / 10)] : fleet.map(q => order([q], 1, pick(m.w * 10) / 10, pick(m.h * 10) / 10, 'move'));
        step(st, cmds);
        const goal = fleet.map(q => ({ ...q.order }));
        const took = run(st, 150, () => {
          for (const q of fleet) assert(P.wet(q.x, q.y), `${q.role} went on land at ${q.x.toFixed(1)},${q.y.toFixed(1)}`);
          return fleet.some(q => q.order.kind === 'move');
        });
        longest = Math.max(longest, took);
        fleet.forEach((q, k) => {
          const o = goal[k], d = o.aim ? Math.hypot(q.x - o.aim.x, q.y - o.aim.y) - o.aim.r : Math.hypot(q.x - o.gx, q.y - o.gy), end = Math.hypot(q.x - o.gx, q.y - o.gy);
          assert(q.order.kind === 'idle' && (Math.min(d, end) < 3.2), `${seed}: a ${q.role} stopped ${end.toFixed(1)} tiles from its place (${q.st}, ${q.order.kind})`);
          trips++;
        });
      }
    }
    return `${trips} voyages, the longest ${longest.toFixed(0)} s`;
  });

  await check('ships wait where they are sent, in a strait and close to shore too', () => {
    const st = quiet('strait'), P = st.path, seas = [];
    for (let i = 0; i < P.wpart.length; i++) if (P.wpart[i] >= 0) seas.push(i);
    const a = mid(st, seas[0]), pair = [put(st, 1, 'patrol', a.x, a.y), put(st, 1, 'gunship', a.x, a.y)];
    let sent = 0, worst = 0;
    for (let k = 0; k < seas.length; k += 17) {
      if (P.wpart[seas[k]] !== P.wpart[seas[0]]) continue;
      const c = mid(st, seas[k]);
      step(st, [order(pair, 1, c.x, c.y, 'move')]); sent++;
      for (const q of pair) worst = Math.max(worst, Math.hypot(q.order.gx - c.x, q.order.gy - c.y));
      // (in a channel one tile wide the second ship lines up behind the first)
      assert(worst < 4, `ships sent to ${c.x},${c.y} went to wait ${worst.toFixed(1)} tiles away`);
    }
    return `${sent} places, never more than ${worst.toFixed(1)} tiles off`;
  });

  await check('ships replay identically from a save, at sea and in a fight', () => {
    const setup = () => {
      const st = quiet('fleet'), R = town(st, 2, ['harbour']), F = town(st, 2, ['fort'], 1), d = dockOf(st, R), f = dockOf(st, F);
      const A = ['gunship', 'patrol', 'patrol'].map((r, k) => put(st, 1, r, d.x + k * 0.2, d.y)), B = ['patrol', 'gunship'].map((r, k) => put(st, 2, r, f.x + k * 0.2, f.y));
      put(st, 2, 'ranged', st.map.regions[R.id].cx, st.map.regions[R.id].cy + 1);
      step(st, [order(A, 1, f.x, f.y), order(B, 2, d.x, d.y)]);
      return st;
    };
    const a = setup(), b = setup(), copies = [];
    let shots = 0;
    for (let t = 0; t < 120 * TICK_RATE; t++) {
      step(a, null); step(b, null); for (const c of copies) step(c, null);
      shots += a.events.filter(e => e.type === 'fire' && ROLES[e.role].ship).length;
      if (t % (20 * TICK_RATE) === 77) copies.push(deserialize(serialize(a)));
    }
    assert(shots > 20, `only ${shots} shots were fired`);
    assert(checksum(a) === checksum(b), 'two runs of the same battle differ');
    copies.forEach((c, k) => assert(checksum(c) === checksum(a), `the match saved at ${k * 20 + 4} s went on differently`));
    // a save from 2.15 (state version 5) has no ships and still loads
    const old = JSON.parse(serialize(createMatch({ seed: 'v5', size: 'small', players: [{ name: 'A' }, { name: 'B' }] }))); old.version = 5;
    step(deserialize(JSON.stringify(old)), null);
    return `${shots} shots, ${copies.length} saves; a version 5 save loads`;
  });

  await check('a blockade stops a harbour\'s income, boarding and landing until it is driven off', () => {
    const st = quiet('block'), R = town(st, 2, ['harbour']), M = st.map.regions[R.id], d = dockOf(st, R);
    const full = incomeOf(st, 2), h = harbourYield(st, R), seen = [];
    const ship = put(st, 1, 'patrol', d.x, d.y);
    ship.order.kind = 'move'; ship.order.gx = d.x; ship.order.gy = d.y;   // only passing: that is no blockade
    const watch = () => { for (const e of st.events) if (e.type === 'blockade') seen.push(e.on); };
    step(st, [order([ship], 1, 0, 0, 'hold')]); run(st, BLOCKADE.set + 1, watch);
    assert(R.blk && R.blk.on && R.blk.by === 1 && seen.join() === 'true', 'a ship holding off the harbour does not blockade it');
    let inc = incomeOf(st, 2);
    assert(near(full.gold - inc.gold, h.gold, 1e-9) && near(full.food - inc.food, h.food, 1e-9), `the blockade costs ${(full.gold - inc.gold).toFixed(2)} gold, not the harbour's ${h.gold}`);
    // troops at the pier wait
    const far = st.map.regions.find(X => X.island !== M.island && X.pier >= 0), sq = put(st, 2, 'line', M.cx, M.cy + 0.5);
    step(st, [order([sq], 2, far.cx, far.cy, 'move')]);
    run(st, 25, () => { for (const s of sq._m) s.hp = s.mhp; });   // (the ship shells them while they wait)
    assert(!sq.ab && sq.st === 'board' && sq.order.sea.shut, `troops at a blockaded pier are not held up (${sq.st})`);
    // and a boat coming home cannot land there
    const boat = put(st, 2, 'shock', d.x, d.y); boat.ab = 1; for (const s of boat._m) s.ab = 1;
    step(st, [order([boat], 2, M.cx, M.cy, 'move')]);
    run(st, 10, () => { for (const s of boat._m) s.hp = s.mhp; });
    assert(boat.ab, 'a boat landed at a blockaded harbour');
    // driven off: everything works again
    step(st, [order([ship], 1, dockOf(st, st.regions[far.id]).x, dockOf(st, st.regions[far.id]).y, 'move')]);
    run(st, BLOCKADE.lift + 12, watch);
    assert(!R.blk && seen.join() === 'true,false', `the blockade did not end when the ship left (${seen})`);
    assert(!boat.ab, 'the boat never landed after the blockade');
    assert(sq.ab || sq.order.sea === null, 'the troops never sailed after the blockade');
    inc = incomeOf(st, 2);
    assert(inc.gold > full.gold - 1e-9, 'the harbour\'s income did not come back');
    // nations at peace do not blockade each other
    setWar(st, 1, 2, false); step(st, [order([ship], 1, d.x, d.y, 'move')]); run(st, 40);
    assert(!R.blk, 'a ship at peace blockades a harbour');
    return `-${h.gold} gold a second while it lasts`;
  });

  await check('ships wear down walls and troops but never take a town', () => {
    const st = quiet('shell'), F = town(st, 2, ['fort']), M = st.map.regions[F.id], d = dockOf(st, F), ships = [];
    for (let k = 0; k < 5; k++) ships.push(put(st, 1, k < 4 ? 'gunship' : 'patrol', d.x + k * 0.1, d.y));
    const guard = put(st, 2, 'line', M.cx, M.cy + 0.6), level = F.level = 3;
    step(st, [order(ships, 1, M.cx, M.cy)]);
    let hurt = false;
    run(st, 240, () => { hurt = hurt || ships.some(q => q._m[0] && q._m[0].hp < q._m[0].mhp); assert(F.owner === 2 && !F.capture, 'ships began to capture a town'); });
    assert(F.hp === 0 && !F.buildings.includes('fort'), 'four gunships could not break a fort');
    assert(hurt, 'the fort never hit a ship');
    assert(!st.squads.includes(guard), 'shells did not harm the troops at the town');
    assert(F.owner === 2 && F.level === level, 'shelling cost the nation its town');
    // an open town under fire earns half and does not grow; both end with the shelling
    assert(underFire(st, F), 'an open town in range is not shelled');
    const low = incomeOf(st, 2)[M.type], grow = F.grow;
    assert(F.grow === grow, 'a town grows under fire');
    step(st, [order(ships, 1, dockOf(st, st.regions[M.id]).x, dockOf(st, st.regions[M.id]).y, 'hold')]);
    for (const q of ships) if (q._m[0]) q._m[0].hp = 0;
    run(st, SHIPS.shelled.time + 2);
    assert(!underFire(st, F) && incomeOf(st, 2)[M.type] > low + 0.4, 'the town\'s income did not come back after the shelling');
    // soldiers still have to land for it: they take it
    const inf = put(st, 1, 'line', M.cx, M.cy + 0.6); step(st, [order([inf], 1, M.cx, M.cy)]);
    run(st, 40);
    assert(F.owner === 1, 'infantry could not take the town the ships had opened');
    return 'fort broken, town kept until infantry landed';
  });

  await check('forts and siege guns sink ships, patrol ships beat gunships, and boats need guarding', () => {
    const lost = (st, qs) => qs.filter(q => !st.squads.includes(q)).length;
    { // a fort outranges a lone patrol ship and sinks it, further out than it could hit troops
      const st = quiet('fort'), F = town(st, 2, ['fort']), M = st.map.regions[F.id], d = dockOf(st, F), q = put(st, 1, 'patrol', d.x, d.y);
      step(st, [order([q], 1, M.cx, M.cy)]); run(st, 60);
      assert(lost(st, [q]) === 1 && F.hp > F.mhp * 0.5, 'a fort did not beat a lone patrol ship');
    }
    { // siege on the shore against a gunship
      const st = quiet('siege'), R = town(st, 2, ['workshop']), M = st.map.regions[R.id], d = dockOf(st, R), g = put(st, 2, 'siege', M.cx, M.cy + 0.6), q = put(st, 1, 'gunship', d.x, d.y);
      step(st, [order([q], 1, M.cx, M.cy)]); run(st, 60);
      assert(lost(st, [q]) === 1 && !lost(st, [g]), 'siege did not beat a gunship');
    }
    { // two patrol ships cost less than a gunship and win
      const st = quiet('duel'), d = dockOf(st, town(st, 0, [])), a = [0, 1].map(k => put(st, 1, 'patrol', d.x + k * 0.3, d.y)), b = [put(st, 2, 'gunship', d.x, d.y + 0.2)];
      const cost = r => Object.values(recruitCost(st, 1, r)).reduce((x, y) => x + y, 0);
      assert(cost('patrol') * 2 <= cost('gunship'), 'two patrol ships cost more than a gunship');
      step(st, [order(a, 1, d.x, d.y), order(b, 2, d.x, d.y)]); run(st, 90);
      assert(lost(st, b) === 1 && lost(st, a) < 2, 'two patrol ships lost to a gunship');
    }
    // a boat full of infantry against one patrol ship: alone it is caught, with an escort more gets through
    const cross = guard => {
      const st = quiet('hunt'), m = st.map, H = town(st, 2, ['harbour']), M = m.regions[H.id], d = dockOf(st, H);
      const T = m.regions.filter(X => X.island !== M.island && X.pier >= 0 && !m.starts.includes(X.id)).sort((a, b) => Math.abs(Math.hypot(a.cx - M.cx, a.cy - M.cy) - 24) - Math.abs(Math.hypot(b.cx - M.cx, b.cy - M.cy) - 24))[0];
      const boat = put(st, 2, 'line', M.cx, M.cy + 0.6), mine = guard ? [put(st, 2, 'patrol', d.x, d.y), put(st, 2, 'patrol', d.x, d.y)] : [], t = mid(st, T.dock), hunter = put(st, 1, 'patrol', t.x, t.y);
      step(st, [order([boat], 2, T.cx, T.cy, 'move'), ...(guard ? [order(mine, 2, d.x, d.y, 'escort', boat.id)] : [])]);
      step(st, [order([hunter], 1, d.x, d.y, 'attack', boat.id)]);
      run(st, 90, () => st.squads.includes(boat) && (boat.st !== 'idle'));
      return st.squads.includes(boat) ? boat._m.length : 0;
    };
    const alone = cross(false), guarded = cross(true);
    assert(alone <= 3 && guarded > alone + 3, `${alone} of 12 soldiers crossed alone, ${guarded} with an escort`);
    return `${alone} of 12 soldiers crossed alone, ${guarded} with two escorts`;
  });

  await check('damaged ships are repaired off their own harbour, for a price, and not under a blockade', () => {
    const st = quiet('repair'), R = town(st, 1, ['harbour']), d = dockOf(st, R), M = st.map.regions[R.id], q = put(st, 1, 'gunship', d.x, d.y), s = q._m[0];
    s.hp = s.mhp * 0.5;
    const foe = put(st, 2, 'patrol', d.x, d.y); step(st, [order([foe], 2, 0, 0, 'hold')]);
    const still = secs => { for (let t = 0; t < secs * TICK_RATE; t++) { step(st, null); foe._m[0].cd = 99; s.cd = 99; } };   // side by side with silent guns
    still(BLOCKADE.set + 1); s.hp = s.mhp * 0.5; still(10);
    assert(R.blk && R.blk.on && s.hp <= s.mhp * 0.5, 'a ship was repaired in a blockaded harbour');
    foe._m[0].hp = 0; run(st, BLOCKADE.lift + 1);
    const at = s.hp, gold = st.nations[1].res.gold, inc = st.nations[1].inc.gold;
    run(st, 10);
    const cost = recruitCost(st, 1, 'gunship').gold * SHIPS.repair.costShare * (s.hp - at) / s.mhp;
    assert(s.hp > at + s.mhp * SHIPS.repair.rate * 8, 'a ship off its own harbour was not repaired');
    assert(near(gold + inc * 10 - st.nations[1].res.gold, cost, cost * 0.2 + 1), 'repairs cost the wrong amount');
    // far from a harbour nothing mends it
    const P = st.path, sea = P.wpart[M.dock], out = st.map.regions.filter(X => X.dock >= 0 && P.wpart[X.dock] === sea).map(X => mid(st, X.dock)).sort((a, b) => Math.hypot(b.x - d.x, b.y - d.y) - Math.hypot(a.x - d.x, a.y - d.y)), o = out[0]; s.hp = s.mhp * 0.5; q.x = o.x; q.y = o.y; q.order = { ...q.order, gx: o.x, gy: o.y }; run(st, 12);
    assert(s.hp === s.mhp * 0.5, 'a ship was repaired on the open sea');
    // a right-click on the harbour town brings it in
    step(st, [order([q], 1, M.cx, M.cy)]); run(st, 120, () => q.order.kind === 'move'); run(st, 8);
    assert(s.hp > s.mhp * 0.5, 'a ship sent to its harbour was not repaired');
    return 'half a gunship mended';
  });

  await check('orders to ships are refused with a reason, and pass the relay', () => {
    const st = quiet('why'), d = dockOf(st, town(st, 1, ['harbour'])), a = put(st, 1, 'patrol', d.x, d.y), c = put(st, 1, 'line', st.map.regions[st.nations[1].capital].cx, st.map.regions[st.nations[1].capital].cy + 2);
    const b = put(st, 3, 'patrol', d.x, d.y), e = put(st, 2, 'patrol', d.x, d.y);
    const why = (squads, mode, target) => validate(st, order(squads, 1, 5, 5, mode, target));
    const cases = [[why([], 'attack'), /Select/], [why([a], 'attack', 99999), /gone/], [why([a], 'attack', b.id), /not at war with N3/], [why([a], 'attack', e.id), null],
      [why([a], 'escort', c.id), /not going to sea/], [why([a], 'escort', e.id), /your own boats/], [why([c], 'escort', a.id), /Only warships/], [why([a], 'escort', a.id), /troops on board/]];
    cases.forEach(([got, want], k) => assert(want ? got && want.test(got) : got === null, `case ${k}: ${got}`));
    st.events.length = 0; step(st, [order([a], 1, 5, 5, 'attack', b.id)]);
    assert(st.events.some(x => x.type === 'refused' && x.p === 1), 'a refused order gave no reason to the player');
    const boat = put(st, 1, 'line', d.x, d.y); boat.ab = 1; for (const s of boat._m) s.ab = 1;
    assert(why([a], 'escort', boat.id) === null, 'a boat at sea cannot be escorted');
    const cmd = order([a], 1, 12.34, 5, 'escort', boat.id), through = sanitize(cmd);
    assert(through.mode === 'escort' && through.target === boat.id && through.squads[0] === a.id && through.x === 12.34, 'the relay changes an escort order');
    assert(sanitize({ type: 'recruit', region: 3, role: 'gunship' }).role === 'gunship', 'the relay drops a ship order');
    return `${cases.length} cases`;
  });

  const P = ['warlord', 'architect', 'merchant', 'opportunist'];
  for (const difficulty of ['easy', 'normal', 'hard']) await check(`AIs use warships on an archipelago: ${difficulty}`, () => {
    const built = new Set(), did = { escort: 0, hunt: 0, shell: 0, blockade: 0 };
    for (const g of [0, 1]) {
      const st = createMatch({ seed: 'fleet' + g, mode: 'sp', size: 'small', type: 'islands', players: [0, 1].map(k => ({ name: 'AI ' + k, ai: { personality: P[k + g * 2], difficulty } })) });
      for (let t = 0; t < 7 * 60 * TICK_RATE && !st.over; t++) {
        step(st, null);
        for (const e of st.events) if (e.type === 'blockade' && e.on) did.blockade++;
        if (t % 20) continue;
        for (const q of st.squads) {
          if (!q.ship) continue;
          built.add(g * 1e6 + q.id);
          assert(st.path.wet(q.x, q.y), 'an AI ship is on land');
          const prey = q.foe >= 0 ? q.foe : q.order.tgt, f = st.squads.find(o => o.id === prey);
          if (q.order.esc) did.escort++; else if (f && f.ab && !f.ship) did.hunt++;
        }
        for (const R of st.regions) if (underFire(st, R)) did.shell++;
      }
    }
    assert(built.size >= 4, `only ${built.size} ships in two matches`);
    for (const k in did) assert(did[k] > 0, `the AIs never ${{ escort: 'escorted a boat', hunt: 'hunted a boat', shell: 'shelled a town', blockade: 'blockaded a harbour' }[k]}`);
    return `${built.size} ships, ${did.blockade} blockades`;
  });

  await check('AIs build no warships where the sea does not matter', () => {
    for (const type of ['continent', 'highlands', 'rivers']) {
      const st = createMatch({ seed: 'dry', mode: 'sp', size: 'medium', type, players: P.map((p, k) => ({ name: 'AI ' + k, ai: { personality: p, difficulty: 'hard' } })) });
      for (let t = 0; t < 4 * 60 * TICK_RATE && !st.over; t++) { step(st, null); if (t % 100 === 0) assert(!st.squads.some(q => q.ship) && !st.regions.some(R => R.queue.some(q => ROLES[q.role].ship)), `an AI built a warship on ${type}`); }
    }
  });
}
