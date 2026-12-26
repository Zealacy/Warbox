// The toy board's little scenes: buildings going up in pieces, flags and wool changing hands, a new age unwrapped, the losers packed away.
import { cooked, recipe } from '../src/render3d/recipes.js';
import { MOST, dropAt, upIn } from '../src/render3d/pieces.js';
import { STOOD, arriving, leaving, parcelAt, restage, rulerAt, turnAt } from '../src/render3d/hands.js';
import { layTown } from '../src/render3d/towns.js';
import { PIN, pinsOf, restring, spread } from '../src/render3d/wool.js';
import { borderLines, yarn } from '../src/render3d/scenery.js';
import { BOX, boxAt, losersOf, packUp, toyAt } from '../src/render3d/packing.js';
import { happen } from '../src/render3d/effects.js';
import { CHOICES, PRESETS, SLOWER, carried, pick } from '../src/render3d/presets.js';
import { createMatch } from '../src/sim/sim.js';
import { MAP_TYPES, T } from '../src/config.js';

const TOWN = ['barracks', 'fort', 'market', 'workshop', 'harbour', 'farm', 'lumber', 'airfield', 'keep'].flatMap(k => [0, 1, 2, 3].map(a => `${k}.${a}`)).concat([0, 1, 2, 3].flatMap(a => [0, 1, 2].map(v => `house.${a}.${v}`)), 'scaffold');

export async function toyChecks(check, assert) {
  await check('a building goes up from the ground in pieces, and every piece lands', () => {
    let least = 99, most = 0;
    for (const key of TOWN) for (let level = 0; level < recipe(key).levels; level++) {
      const m = cooked(key, level), P = m.pieces, low = new Array(P).fill(1e9), used = new Set(); if (key.startsWith('house') || key === 'scaffold' || level === 0) { least = Math.min(least, P); most = Math.max(most, P); }
      assert(P >= 2 && P <= MOST, `${key} at level ${level} comes in ${P} pieces`);
      for (let i = 0; i < m.verts; i++) { const k = m.srf[i * 4 + 1]; used.add(k); low[k] = Math.min(low[k], m.pos[i * 3 + 1]); }
      assert(used.size === P && Math.max(...used) === P - 1, `${key} at level ${level}: pieces ${[...used]} of ${P}`);
      for (let i = 0; i < m.count; i += 3) { const [a, b, c] = [0, 1, 2].map(k => m.srf[m.idx[i + k] * 4 + 1]); assert(a === b && b === c, `${key} at level ${level}: a triangle is stretched between two pieces`); }
      if (level < recipe(key).far) assert(low[0] <= 2.5, `${key} at level ${level} starts ${low[0].toFixed(1)} mm up in the air`);
    }
    for (let k = 0; k < MOST; k++) {
      assert(dropAt(k * 0.1 - 0.01, k) === null, `piece ${k} shows before its turn`); assert(dropAt(upIn(MOST), k) === 0, `piece ${k} never comes to rest`);
      let was = 1e9, down = false; for (let t = 0; t < upIn(MOST); t += 0.01) { const h = dropAt(t, k); if (h === null) continue; assert(h >= 0, 'a piece sinks into the table'); if (!down) { assert(h <= was, 'a piece goes up while it falls'); was = h; if (h < 0.5) down = true; } else assert(h < 6, 'it bounces like a ball'); }
    }
    assert(upIn(MOST) < 2.2, 'it takes too long'); return `${TOWN.length} models in ${least} to ${most} pieces, up in ${upIn(MOST).toFixed(1)} s at most`;
  });

  const st = createMatch({ seed: 'hands', mode: 'sp', size: 'medium', type: 'continent', players: [0, 1, 2].map(k => ({ name: 'N' + k, color: k + 1, ai: { personality: 'merchant', difficulty: 'normal' } })), victory: 'endless' });
  const town = (R, was, time, o = {}) => { const M = st.map.regions[R.id], L = layTown(st.map, st, R, M); return restage(was, { owner: R.owner, age: R.owner > 0 ? st.nations[R.owner].age : 0, x: M.cx, y: M.cy, items: L.items }, time, o); };
  const free = st.regions.filter(R => R.owner === 0 && !R.camp && !R.capital), [spare, other] = free, held = o => Object.assign(spare, { owner: 1, level: 2, buildings: ['market'], build: null, claim: null }, o);
  const still = t => t.leaving.length === 0 && t.items.every(o => o.t0 === STOOD && o.paint === undefined), done = (t, at) => t.leaving.every(o => leaving(o, at, t) === null) && t.items.every(o => arriving(o, at) === null);

  await check('a town seen for the first time just stands there, and so does every town when motion is turned down', () => {
    held(); const a = town(spare, null, 50); assert(still(a), 'a new match began with toys in the air');
    held({ buildings: ['market', 'farm'] }); assert(still(town(spare, a, 60, { calm: true })), 'motion was turned down and toys still flew'); held({ owner: 2 }); assert(still(town(spare, a, 60, { calm: true })), 'motion was turned down and the flag still changed hands');
  });

  await check('a finished building drops in, its scaffold is lifted off, and the rest of the town is left alone', () => {
    held({ buildings: ['market'], build: { kind: 'farm' } }); const a = town(spare, null, 0); held({ buildings: ['market', 'farm'], build: null }); const b = town(spare, a, 20), come = b.items.filter(o => o.t0 !== STOOD), go = b.leaving;
    assert(come.length === 1 && come[0].key === 'farm.0' && come[0].how === 'build' && come[0].t0 === 20, 'what came: ' + come.map(o => o.key + ' ' + o.how));
    assert(go.length === 1 && go[0].key === 'scaffold' && go[0].out > 20 && go[0].out < 22.5, 'what went: ' + go.map(o => `${o.key} at ${o.out}`)); assert(!done(b, 21) && done(b, 24), 'it never settles');
    held({ buildings: ['market', 'farm'], level: 3 }); const c = town(spare, b, 20.5), farm = c.items.find(o => o.key === 'farm.0'); assert(farm.t0 === 20 && farm.how === 'build' && c.leaving.some(o => o.key === 'scaffold'), 'another change in the middle of it made the farm start again');
    held({ buildings: ['market'], level: 2 }); const d = town(spare, null, 0); held({ buildings: ['market'], build: { kind: 'farm' } }); const e = town(spare, d, 30), m = e.items.find(o => o.key === 'market.0'); assert(m.how === 'slide' && !e.leaving.some(o => o.key === 'market.0'), 'the market should be pushed along to make room, not taken off and put back');
  });

  await check('a captured town has its flag plucked out before the new one is stuck in, and then changes colour', () => {
    held(); const a = town(spare, null, 0), F = t => t.items.filter(o => o.key === 'stake'); assert(F(a).length === 1 && F(a)[0].own === 1, 'a town that belongs to somebody has no flag'); held({ owner: 0 }); assert(F(town(spare, null, 0)).length === 0, 'nobody\'s town has a flag');
    held({ owner: 2, level: 1 }); const b = town(spare, a, 10), out = b.leaving.find(o => o.key === 'stake'), into = F(b)[0]; assert(out && out.how === 'pluck' && out.own === 1 && out.out === 10, 'the old flag was not plucked out'); assert(into.how === 'stick' && into.own === 2, 'the new flag was not stuck in');
    let t = 10; while (leaving(out, t, b)) t += 0.01; assert(into.t0 >= t - 0.02, `both flags in at once: out by ${t.toFixed(2)}, in from ${into.t0}`); assert(into.t0 < 11.2, 'it takes too long');
    const same = b.items.filter(o => a.items.some(q => q.key === o.key && q.x === o.x && q.y === o.y && o.key !== 'stake')); assert(same.length > 2 && same.every(o => o.t0 === STOOD && o.was === 1 && o.paint >= into.t0), 'the houses should stay and change colour once the flag is in'); assert(done(b, 14), 'it never settles');
    held({ owner: 0 }); const c = town(spare, b, 40); assert(c.leaving.some(o => o.how === 'pluck' && o.own === 2) && !F(c).length, 'a fallen nation keeps its flag up');
  });

  await check('a new age sweeps the old toys off and unwraps the new ones, the capital first', () => {
    held({ level: 4, buildings: ['market', 'farm', 'barracks'] }); const a = town(spare, null, 0); st.nations[1].age = 1; const b = town(spare, a, 100, { lag: 0.7 }); st.nations[1].age = 0;
    const flat = o => /^(plaza|stake)/.test(o.key), olds = a.items.filter(o => !flat(o)), news = b.items.filter(o => !flat(o)); assert(b.leaving.filter(o => o.how === 'sweep').length === olds.length, 'not everything is swept off'); assert(news.length > 6 && news.every(o => o.how === 'wrap'), 'not everything comes wrapped');
    for (const o of b.leaving) if (o.how === 'sweep') { assert(leaving(o, 100.6, b).x === o.x, 'it moved before its turn'); let far = -1e9; for (let t = 100.7; t < 101.33; t += 0.02) { const p = leaving(o, t, b), r = rulerAt(b, t); if (!p) break; assert(p.x >= far - 1e-6, 'it slid back'); far = p.x; assert(!r || p.x >= r.x - 0.05 || r.z > 1, `${o.key} went through the ruler`); } assert(far > b.x + 1.5, `${o.key} was not pushed off`); assert(leaving(o, 102.2, b) === null, 'it stays about'); }
    const first = Math.min(...news.map(o => o.t0)), swept = 101.3; assert(first >= swept, `parcels land at ${first} while the ruler is still at work`); assert(done(b, 104.6), 'it takes too long');
    for (const o of news) { let seen = 0; for (let t = o.t0; t < o.t0 + 3; t += 0.02) { const p = arriving(o, t); if (!p) break; const q = parcelAt(t - o.t0); assert(q.laps >= seen - 1e-9, 'a parcel closes again'); seen = q.laps; assert(!q.inside || q.laps > 0, 'the toy shows through the paper'); } assert(seen === 1, 'a parcel stays shut'); }
    const turn = { from: 0, to: 1, t0: 0, x: 10, y: 10 }, near = turnAt(turn, 11, 10, 0, 0.05), late = turnAt(turn, 60, 40, 0, 0.05); assert(near.age === 0 && late.age === 0 && late.up === 0, 'a soldier changed at once');
    let changed = 0; for (let t = 0; t < 4; t += 0.01) { const p = turnAt(turn, 60, 40, 3, t); if (!p) { changed = changed || t; continue; } assert(!changed, 'it came back'); assert(p.age === 0 || p.up > 0 || t > 1, 'a soldier changes while it stands on the table'); } assert(changed > 1 && changed < 3.2, 'the farthest soldier is done at ' + changed);
  });

  await check('a town\'s flag stands on dry land, clear of its buildings, on every kind of map', () => {
    let n = 0, far = 0; for (const type of Object.keys(MAP_TYPES)) for (const size of ['small', 'large']) {
      const st = createMatch({ seed: 'flags', mode: 'sp', size, type, players: [0, 1, 2].map(k => ({ name: 'N' + k, color: k + 1, ai: { personality: 'merchant', difficulty: 'normal' } })) }), m = st.map;
      for (const R of st.regions) for (const b of [[], ['airfield'], ['market', 'airfield', 'farm'], ['market', 'farm', 'barracks', 'fort']]) for (const level of [1, 4]) {
        if (R.owner === 0) R.owner = 1; R.camp = null; R.level = level; if (!R.capital) R.buildings = b; const M = m.regions[R.id], L = layTown(m, st, R, M).items, f = L.find(o => o.key === 'stake'); n++;
        assert(f, 'no flag at ' + M.name); const t = m.tiles[Math.floor(f.y) * m.w + Math.floor(f.x)]; assert(t >= T.SAND, `the flag of ${M.name} stands in the sea (${type})`); far = Math.max(far, Math.hypot(f.x - M.cx, f.y - M.cy));
        for (const o of L) if (o !== f && !/^(plaza|jetty|post|lamp)/.test(o.key)) { const w = /^(house|scaffold)/.test(o.key) ? 0.42 : 0.6; assert(Math.abs(o.x - f.x) > w * o.s || Math.abs(o.y - f.y) > w * 0.62 * o.s, `the flag of ${M.name} is stuck in its ${o.key}`); }
      }
    }
    return `${n} towns, at most ${far.toFixed(1)} tiles from the middle`;
  });

  await check('wool stays where the border stays; the rest is picked up and laid again round the new land', () => {
    const m = st.map, owners = st.regions.map(R => R.owner), cap = st.nations[1].capital, grow = owners.slice(); for (const i of [...m.regions[cap].adj].slice(0, 3)) grow[i] = 1; const next = m.regions.findIndex((M, i) => grow[i] !== 1 && M.adj.some(j => grow[j] === 1)), more = grow.slice(); more[next] = 1;
    const a = restring(null, borderLines(m, grow, 1), 5), key = p => `${p[0].toFixed(4)},${p[1].toFixed(4)}`; assert(a.lines.every(l => l.at.every(t => t < 0)) && !a.up.length, 'the first wool of a match should lie there already');
    const was = new Set(a.lines.flatMap(l => l.pts.map(key))), b = restring(a, borderLines(m, more, 1), 50, m.regions[next]); let kept = 0, laid = 0, last = 0, first = 1e9;
    const far = p => Math.min(...a.lines.flatMap(l => l.pts.map(q => Math.hypot(p[0] - q[0], p[1] - q[1]))));
    for (const l of b.lines) l.pts.forEach((p, i) => { if (was.has(key(p))) { kept++; assert(l.at[i] < 0, 'wool that stays was laid again'); } else if (far(p) > 0.006) { laid++; last = Math.max(last, l.at[i]); first = Math.min(first, l.at[i]); assert(l.at[i] > 50, 'new wool was there before its time'); } });
    assert(kept > 40 && laid > 20, `${kept} points kept, ${laid} laid`); const now = b.lines.flatMap(l => l.pts), off = new Set(b.up.flatMap(l => l.pts.map(key))); for (const l of a.lines) for (const p of l.pts) if (!off.has(key(p))) assert(Math.min(...now.map(q => Math.hypot(p[0] - q[0], p[1] - q[1]))) < 0.006, 'some of the old wool is neither kept nor picked up');
    const lifted = Math.max(...b.up.flatMap(l => l.at)); assert(lifted <= first + 0.25 && first > 50.6 && first < 51.2, `picked up until ${lifted.toFixed(2)}, laid from ${first.toFixed(2)}`); assert(last < 52.2, 'it takes until ' + last);
    for (const l of b.lines) for (let i = 0, n = l.at.length; i < n; i++) { const t = l.at[i], u = l.at[(i + 1) % n]; if (t > 0 && u > 0 && u < t) assert(t - u > 0.1 || t === u, 'the thread jumps about'); }
    const again = restring(b, borderLines(m, more, 1), 51); assert(again.lines.every((l, i) => l.at.every((t, k) => t === b.lines[i].at[k])) && !again.up.length, 'an unchanged border started again');
    const every = restring(b, [], 60); assert(!every.lines.length && every.up.length && Math.max(...every.up.flatMap(l => l.at)) < 60.9, 'a fallen nation keeps its wool');
    const w = yarn(b.lines.map(l => l.pts), 1.367, undefined, undefined, b.lines.map(l => l.at)); assert(w.along.length === w.verts * 3 && w.along.every(Number.isFinite), 'the yarn does not carry its times'); const lone = yarn(b.up.map(l => l.pts), 1.367, undefined, undefined, b.up.map(l => l.at), true); assert(lone.idx.every(i => i < lone.verts), 'a loose end of yarn is broken');
    return `${kept} points kept, ${laid} laid in ${(last - first).toFixed(1)} s`;
  });

  await check('the pins stay in the wool that stays, and the thread is pinned again where it is new', () => {
    const m = st.map, owners = st.regions.map(R => R.owner), cap = st.nations[1].capital; for (const i of [...m.regions[cap].adj].slice(0, 4)) owners[i] = 1; const next = m.regions.findIndex((M, i) => owners[i] !== 1 && M.adj.some(j => owners[j] === 1)), more = owners.slice(); more[next] = 1;
    const a = restring(null, borderLines(m, owners, 1), 5), A = pinsOf([], a, 5), b = restring(a, borderLines(m, more, 1), 50, m.regions[next]), B = pinsOf(A, b, 50), near = (p, L) => Math.min(...L.flatMap(l => l.pts.map(q => Math.hypot(q[0] - p.x, q[1] - p.y))));
    const stay = B.filter(p => p.out === undefined && p.at < 0), out = B.filter(p => p.out !== undefined), into = B.filter(p => p.at > 50); assert(A.every(p => p.at < 0) && stay.length > 2 && into.length > 0, `${stay.length} stay, ${out.length} out, ${into.length} new`);
    assert(stay.length + out.length === A.length, 'a pin was lost'); for (const p of [...stay, ...into]) assert(near(p, b.lines) < 1e-6, 'a pin holds nothing'); for (const p of out) assert(near(p, b.lines) > 0.01 && p.out >= 50 && p.out < 51, 'a pin was pulled out of wool that stays');
    for (const p of into) { let d = 1e9; for (const l of b.lines) l.pts.forEach((q, i) => { if (Math.hypot(q[0] - p.x, q[1] - p.y) < 1e-6) d = Math.min(d, Math.abs(l.at[i] - p.at)); }); assert(d < 0.2, 'a pin goes in where there is no thread yet'); }
    for (const l of b.lines) { let far = 0, all = 0; const on = l.pts.map(q => B.some(p => p.out === undefined && Math.hypot(q[0] - p.x, q[1] - p.y) < 1e-6)); for (let k = 0; k < 2 * l.pts.length; k++) { const i = k % l.pts.length, q = l.pts[i], r = l.pts[(i + 1) % l.pts.length]; if (on[i]) far = 0; far += Math.hypot(r[0] - q[0], r[1] - q[1]); all = Math.max(all, far); } assert(all < PIN * 2.1, `${all.toFixed(1)} tiles of wool without a pin`); }
  });

  await check('a nation\'s colour spreads through the felt from the town that changed hands', () => {
    const from = new Uint8Array(40).fill(20), to = new Uint8Array(40).fill(220), S = spread(from, to, 10, [{ cx: 0, cy: 0 }], 5, new Uint8Array(40)); assert(S.at(5) === false && S.now[0] === 20, 'it changed before its time');
    S.at(5.4); assert(S.now[0] > S.now[36], 'it does not spread'); let t = 5; while (!S.at(t)) { t += 0.05; assert(t < 8, 'it never ends'); } assert(S.now.every(v => v === 220), 'some of the old colour is left'); return `${(t - 5).toFixed(1)} s over ten tiles`;
  });

  await check('the losing army hops into the toy box one by one, and the lid shuts on all of it', () => {
    const N = (id, team, alive = true) => ({ id, team, alive }), S = (o, ...n) => ({ over: true, nations: [N(0, 0), ...n], ...o });
    assert(losersOf(S({ winner: 1, endHow: 'conquest' }, N(1, 1), N(2, 2, false), N(3, 1), N(4, 4))).join() === '2,4', 'the wrong army is packed away'); assert(!losersOf(S({ winner: -1, endHow: 'time' }, N(1, 1), N(2, 2))).length, 'nobody won and an army is packed away');
    assert(losersOf(S({ winner: 2, endHow: 'defeat' }, N(1, 1, false), N(2, 2), N(3, 3))).join() === '1', 'you lost, and it packs an army that is still playing');
    let slow = 0; for (const [n, wide] of [[1, 12], [12, 40], [65, 40], [400, 110]]) {
      const toys = Array.from({ length: n }, (_, i) => ({ key: 'man.line.0.0', x: 20 + Math.sin(i * 7) * wide * 0.6, y: 15 + Math.cos(i * 3) * wide * 0.4, z: 0, yaw: i, seed: (i * 0.37) % 1, n: 2 })), P = packUp(toys, st.map, { x: 20, y: 15, w: wide, h: wide * 0.6 }, 100), lands = boxAt(P, P.lands + 0.01).z;
      assert(P.toys.length === n && boxAt(P, 100).z > lands + 50, 'the box is there from the start'); const rim = BOX.high * P.s, W = BOX.wide / 80 * P.s, D = BOX.deep / 80 * P.s * 0.7313; let last = 0;
      for (const o of P.toys) { let was = null; for (let t = 100; t < P.shut; t += 1 / 60) { const p = toyAt(P, o, t); if (!p) break; const inside = Math.abs(p.x - P.x) < W && Math.abs(p.y - P.y) < D; if (was !== null && inside && !was) assert(p.z - P.z > rim * 0.95, `a toy goes through the side of the box, ${(p.z - P.z).toFixed(0)} mm up of ${rim.toFixed(0)}`); if (t > P.lands || !inside) was = inside; }
        const e = toyAt(P, o, P.shut); if (e) assert(Math.abs(e.x - P.x) < W && Math.abs(e.y - P.y) < D && e.z >= P.z && e.z < P.z + rim, 'a toy is still outside when the lid shuts'); last = Math.max(last, o.go); }
      assert(boxAt(P, P.shut - 0.01).lid > 0.05 && boxAt(P, P.shut).lid === 0 && boxAt(P, last).lid > 1.2, 'the lid shuts too early or not at all'); slow = Math.max(slow, P.end - 100); if (n > 100) assert(P.toys.filter(o => toyAt(P, o, P.shut)).length <= 90, 'hundreds of toys in the air');
    }
    assert(slow < 4.2, `the end screen waits ${slow.toFixed(1)} s`); assert(packUp([], st.map, { x: 20, y: 15, w: 40, h: 24 }, 0) === null, 'a box for nobody'); return `${slow.toFixed(1)} s at most`;
  });

  await check('once the losers are in the box nothing of theirs moves on the board, and reduced motion leaves them standing', () => {
    const board = o => ({ loose: [], waves: [], fallenToys: [], ghosts: [], packs: [], packed: new Set(), mind: new Map(), Q: { bits: 1 }, fx: { text() {} }, map: st.map, time: 10, w: 900, h: 600, ppt: 30, cam: { x: 20, y: 15 }, wx0: 5, wx1: 35, wy0: 5, wy1: 25, shake: 0, tintOf: () => [1, 1, 1], castOf: () => ['a', 'b', 'c'], rise: () => 0, wet: () => false, store: { want() {} }, ...o });
    const squad = (id, n) => ({ id, n, role: 'line', x: 18 + n, y: 15, _m: [{ id: id * 10, x: 18 + n, y: 15 }, { id: id * 10 + 1, x: 18.4 + n, y: 15 }] }), nation = (id, team) => ({ id, team, age: 0, alive: true });
    const end = { over: true, winner: 1, endHow: 'conquest', nations: [nation(0, 0), nation(1, 1), nation(2, 2), nation(3, 1)], squads: [squad(1, 1), squad(2, 2), squad(3, 3)], regions: [] }, over = [{ type: 'over', team: 1 }];
    const fight = [{ type: 'die', n: 2, role: 'line', x: 20, y: 15 }, { type: 'fire', n: 2, role: 'siege', age: 1, kind: 'shell', x: 20, y: 15, tx: 22, ty: 15 }, { type: 'impact', big: true, x: 20, y: 15 }, { type: 'fire', n: 1, role: 'siege', age: 1, kind: 'shell', x: 20, y: 15, tx: 22, ty: 15 }, { type: 'eliminated', n: 2 }, { type: 'captured', capital: true, from: 2, n: 1, x: 20, y: 15 }];
    const r = board(); happen(r, end, over); assert(r.packs.length === 1 && r.packs[0].toys.length === 2 && [...r.packed].join() === '2', 'the losers are not packed away'); happen(r, end, fight); assert(r.packs.length === 1, 'a second box comes for them');
    assert(!r.fallenToys.length && !r.loose.some(p => p.k !== 'bit.paper'), 'the fight goes on without them'); assert(r.waves.length === 1, 'the town they still held did not change hands');
    const out = board(), still = { ...end, winner: 2, endHow: 'defeat', nations: [nation(0, 0), { ...nation(1, 1), alive: false }, nation(2, 2), nation(3, 3)] }; happen(out, still, over); happen(out, still, [{ ...fight[1], n: 3 }]); assert(out.loose.length, 'you are out, the others play on, and their guns make no smoke');
    const calm = board({ calm: true }); happen(calm, end, over); assert(!calm.packs.length && !calm.packed.size, 'the box comes in spite of reduced motion');
  });

  await check('three presets: Tabletop is the look of 2.22 on High, and settings from before are carried over', () => {
    assert(CHOICES.map(c => c[1]).join() === 'Auto,Light,Tabletop,Showcase,Classic', 'the choices in Settings'); for (const [k] of CHOICES) assert(k === 'auto' || k === 'classic' || PRESETS[k], k + ' is not a preset');
    const { look, ...old } = PRESETS.tabletop; assert(!look && JSON.stringify(old) === JSON.stringify({ scale: 1, msaa: 4, shadow: 4096, taps: 28, ao: true, blur: 40, pixels: 4.2e6, budget: 5e6, bits: 1 }), 'Tabletop has changed');
    assert(PRESETS.light.budget < 1e6 && PRESETS.light.pixels <= 1.1e6 && !PRESETS.light.ao && !PRESETS.light.blur, 'Light is heavier than Low was'); assert(PRESETS.light.look && PRESETS.showcase.look && PRESETS.light.look !== PRESETS.showcase.look, 'the presets draw alike');
    for (const [was, is] of [['high', 'tabletop'], ['medium', 'auto'], ['low', 'light'], ['classic', 'classic'], ['auto', 'auto'], ['showcase', 'showcase'], ['tabletop', 'tabletop'], ['light', 'light'], ['eased', 'auto'], [undefined, 'auto'], ['toString', 'auto'], [7, 'auto']]) assert(carried(was) === is, `${was} became ${carried(was)}`);
    let q = 'showcase', path = []; while (q) { path.push(q); q = SLOWER[q]; } assert(path.join() === 'showcase,tabletop,eased,light', 'Auto steps down ' + path);
  });

  await check('Auto picks a preset for each kind of device', () => {
    const desk = { touch: false, small: false }, cases = [
      ['showcase', desk, 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)'], ['showcase', desk, 'ANGLE (AMD, AMD Radeon RX 6700 XT (0x73DF) Direct3D11 vs_5_0 ps_5_0, D3D11)'], ['showcase', desk, 'ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro, Unspecified Version)'], ['showcase', desk, 'ANGLE (Apple, ANGLE Metal Renderer: Apple M4 Max, Unspecified Version)'],
      ['tabletop', desk, 'ANGLE (NVIDIA, NVIDIA GeForce GTX 1060 6GB Direct3D11 vs_5_0 ps_5_0, D3D11)'], ['tabletop', desk, 'ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)'], ['tabletop', desk, 'Apple GPU'], ['tabletop', desk, 'GeForce GTX 980, or similar'], ['tabletop', desk, 'ANGLE (AMD, AMD Radeon RX 580 2048SP Direct3D11 vs_5_0 ps_5_0, D3D11)'],
      ['eased', desk, 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x9A49) Direct3D11 vs_5_0 ps_5_0, D3D11)'], ['eased', desk, 'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)'], ['eased', desk, 'ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)'], ['eased', desk, 'Intel(R) HD Graphics 400, or similar'],
      ['light', desk, 'ANGLE (Intel, Intel(R) HD Graphics 4000 Direct3D11 vs_5_0 ps_5_0, D3D11)'], ['light', { touch: true, small: true }, 'Apple GPU'], ['light', { touch: true, small: true }, 'Adreno (TM) 750'], ['eased', { touch: true, small: false }, 'Apple GPU'], ['light', { touch: false, small: false }, 'Mali-G57'], ['tabletop', desk, ''],
    ];
    for (const [want, how, chip] of cases) assert(pick(chip, how) === want, `${chip || 'an unknown chip'} gets ${pick(chip, how)}, not ${want}`); return `${cases.length} devices`;
  });
}
