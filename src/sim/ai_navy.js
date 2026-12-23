// The AI's warships: whether the sea matters, how much to spend on ships, and what each ship does. Called by the match AI
// (ai_match.js) with its view of the match (ctx); like everything the AI does, it acts through commands. Numbers: AI_NAVY.
import { RECRUIT, ROLES, COUNTER, SHIPS, BLOCKADE, AI_NAVY, TICK_RATE } from '../config.js';
import { hostile, blockaded, eachNear, foesOf } from './units.js';
import { isShip } from './ships.js';
import { recruitCost, has, allied } from './world.js';
import { tryCmd, power } from './ai.js';

const dist = (a, x, y) => Math.sqrt((a.x - x) * (a.x - x) + (a.y - y) * (a.y - y));
const strength = sq => sq._m.reduce((a, s) => a + power(s), 0);
const health = sq => sq._m.length ? sq._m[0].hp / sq._m[0].mhp : 0;
const worth = role => RECRUIT[role].cost.gold + (RECRUIT[role].cost.wood || 0);
const dockAt = (state, R) => { const w = state.map.w, i = state.map.regions[R.id].dock; return { x: (i % w) + 0.5, y: (i - (i % w)) / w + 0.5, i, R }; };

// What the fleet's decisions rest on. `matters`: a rival we may have to fight sits on another island.
export function lookToSea(state, N, ctx) {
  const m = state.map, home = m.regions[N.capital].island;
  const matters = state.nations.some(o => o.id > 0 && o.id !== N.id && o.alive && !allied(state, N.id, o.id) && m.regions[o.capital].island !== home);
  const ships = state.squads.filter(sq => sq.ship && sq._m.length && sq.n === N.id);
  const foes = state.squads.filter(sq => sq.ship && sq._m.length && hostile(state, N.id, sq.n));
  // enemy ships close to a town or harbour of ours, each with the town it is closest to
  const raiders = [];
  for (const q of foes) {
    let at = null, bd = AI_NAVY.raid;
    for (const R of ctx.own) { const M = m.regions[R.id], d = dist(q, M.cx, M.cy); if (d < bd) { bd = d; at = R; } }
    if (at) raiders.push({ q, R: at });
  }
  const overseas = ctx.enemies.some(o => m.regions[o.capital].island !== home);
  return { matters, ships, foes, raiders, overseas };
}

// The ship to build next, or null. Ships take a set share of what the nation spends on its forces, more at war.
export function shipToBuild(state, N, D, ctx, soldiers) {
  const sea = ctx.sea, A = AI_NAVY;
  if (!ctx.docks.length || soldiers < A.army || sea.ships.length >= A.most) return null;
  if (!sea.matters && !sea.raiders.length) return null;
  let fleet = 0, guns = 0, troops = 0;
  for (const sq of sea.ships) { fleet += worth(sq.role); if (sq.role === 'gunship') guns += worth(sq.role); }
  for (const R of ctx.own) for (const q of R.queue) if (isShip(q.role)) { fleet += worth(q.role); if (q.role === 'gunship') guns += worth(q.role); } else troops += worth(q.role);
  for (const sq of ctx.squads) troops += worth(sq.role);
  const share = !sea.matters ? A.answer : sea.overseas || sea.raiders.length ? A.share[1] : A.share[0];
  if (fleet >= (fleet + troops) * share * D.navy) return null;
  return sea.overseas && fleet > 0 && (guns === 0 || !sea.raiders.length) && guns < (fleet + worth('gunship')) * A.guns ? 'gunship' : 'patrol';
}

// Orders the next ship at the harbour nearest the fighting. True when it was ordered, or when the nation should save for it.
export function buildShip(state, N, ctx, role, reserve, near) {
  const cost = recruitCost(state, N.id, role);
  if (N.res.gold - cost.gold < reserve) return false;
  const M = state.map.regions, d = R => near ? (M[R.id].cx - near.cx) ** 2 + (M[R.id].cy - near.cy) ** 2 : 0;
  for (const R of ctx.docks.filter(R => R.queue.length < 2).sort((a, b) => blockaded(state, a) - blockaded(state, b) || d(a) - d(b) || a.id - b.id))
    if (tryCmd(state, N, { type: 'recruit', region: R.id, role })) return true;
  return N.res.gold < cost.gold || N.res.wood < (cost.wood || 0);
}

// Whether a landing at town T should wait: gunships shell it first, for a while, if we have any and they can reach it.
// The bombardment starts here; the fleet reads ai.shell.
export function holdLanding(state, N, ai, ctx, T) {
  const guns = ctx.sea.ships.filter(sq => sq.role === 'gunship' && health(sq) > AI_NAVY.hurt);
  if (!guns.length || !shellable(state, guns[0], T.M)) { ai.shell = null; return false; }
  if (!ai.shell || ai.shell.r !== T.R.id) ai.shell = { r: T.R.id, from: state.tick, hit: 0, go: false };
  const S = ai.shell;
  if (S.go) return false;
  if (!S.hit && guns.some(sq => dist(sq, T.M.cx, T.M.cy) <= ROLES.gunship.range)) S.hit = state.tick;
  S.go = (S.hit > 0 && state.tick - S.hit >= AI_NAVY.shell * TICK_RATE) || state.tick - S.from >= AI_NAVY.wait * TICK_RATE;
  return !S.go;
}
function shellable(state, sq, M) {
  const P = state.path, w = state.map.w, i = P.nearestWater(M.cx, M.cy, P.wpart[P.tileAt(sq.x, sq.y)]);
  return i >= 0 && dist({ x: (i % w) + 0.5, y: (i - (i % w)) / w + 0.5 }, M.cx, M.cy) <= ROLES.gunship.range * 0.8;
}

// What waits for ships at a place: enemy warships, archers and guns on the shore, and the forts and keeps whose guns reach it.
function danger(state, N, sea, x, y) {
  let p = 0;
  for (const q of sea.foes) if (dist(q, x, y) < AI_NAVY.raid) p += strength(q);
  for (const R of state.regions) if (R.hp > 0 && hostile(state, N.id, R.owner)) { const M = state.map.regions[R.id]; if (dist({ x: M.cx, y: M.cy }, x, y) < AI_NAVY.raid) p += AI_NAVY.fort; }
  eachNear(state, x, y, AI_NAVY.shore, foesOf(state, N.id), s => { if (s.n > 0 && !s.ab && ROLES[s.role].range > 1 && !isShip(s.role)) p += power(s) * COUNTER[s.role].patrol * AI_NAVY.massed; });
  return p;
}

// ------------------------------------------------------------ what each ship does
export function navy(state, N, ai, D, ctx) {
  const sea = ctx.sea, A = AI_NAVY, P = state.path;
  if (!sea.ships.length) return;
  const water = sq => P.wpart[P.tileAt(sq.x, sq.y)];
  const docks = ctx.docks.map(R => dockAt(state, R));
  const nearestDock = (sq, open) => docks.filter(d => P.wpart[d.i] === water(sq) && !(open && blockaded(state, d.R))).sort((a, b) => dist(a, sq.x, sq.y) - dist(b, sq.x, sq.y) || a.R.id - b.R.id)[0];
  const free = new Set(sea.ships);
  const send = (list, x, y) => {   // to a place, unless they are on their way or there already
    const go = list.filter(sq => sq.order.tgt >= 0 || sq.order.hold || !(sq.order.aim ? dist(sq.order.aim, x, y) < 1 : dist({ x: sq.order.gx, y: sq.order.gy }, x, y) < 6));
    if (go.length) tryCmd(state, N, { type: 'order', squads: go.map(sq => sq.id), x, y, mode: 'attack' });
    for (const sq of list) free.delete(sq);
  };
  const against = (list, q, mode = 'attack') => {
    const go = list.filter(sq => sq.order.tgt !== q.id || sq.order.esc !== (mode === 'escort'));
    if (go.length) tryCmd(state, N, { type: 'order', squads: go.map(sq => sq.id), x: q.x, y: q.y, mode, target: q.id });
    for (const sq of list) free.delete(sq);
  };
  const closest = (q, pred = () => true) => [...free].filter(sq => water(sq) === water(q) && pred(sq)).sort((a, b) => dist(a, q.x, q.y) - dist(b, q.x, q.y) || a.id - b.id);

  const left = () => [...free].filter(sq => health(sq) >= A.hurt), fit = list => list.reduce((a, sq) => a + strength(sq), 0);

  // 1. badly damaged ships go home, and stay until they are mended
  for (const sq of sea.ships) {
    const h = health(sq); if (h >= A.mended) continue;
    const dock = nearestDock(sq, true); if (!dock) continue;
    const there = dist(dock, sq.x, sq.y) <= SHIPS.repair.radius;
    if (h < A.hurt || (there && !sea.raiders.length)) { if (there) free.delete(sq); else send([sq], dock.x, dock.y); }
  }
  // 2. enemy ships off our coast: everyone who is free, once together they are a match for them
  if (sea.raiders.length) {
    const all = sea.raiders.reduce((a, r) => a + strength(r.q), 0), first = sea.raiders.slice().sort((a, b) => blockaded(state, b.R) - blockaded(state, a.R) || a.q.id - b.q.id)[0].q;
    const list = closest(first); let sum = 0; const go = [];
    for (const sq of list) { if (sum >= all * 1.6) break; go.push(sq); sum += strength(sq); }
    if (go.length && sum >= all * A.odds * 0.7) against(go, first);
  }
  // the enemy harbour these ships should close: the best earner within reach whose guns they can stand up to
  const harbourFor = list => {
    const lead = list[0], p = fit(list); let best = null, bs = -Infinity;
    if (lead && ctx.enemies.length) for (const R of state.regions) {
      if (!has(R, 'harbour') || !hostile(state, N.id, R.owner)) continue;
      const d = dockAt(state, R); if (d.i < 0 || P.wpart[d.i] !== water(lead)) continue;
      if (danger(state, N, sea, d.x, d.y) * A.odds > p) continue;
      const score = R.level * 3 + (R.blk && R.blk.by === N.id ? 8 : 0) + (R.id === ai.target ? 6 : 0) - dist(d, lead.x, lead.y) * 0.15;
      if (score > bs) { bs = score; best = d; }
    }
    return best;
  };
  // 3. a harbour to close: some of the patrol ships, those off one already before the others. No boat leaves a closed harbour.
  {
    const posted = sq => state.regions.some(R => R.blk && R.blk.by === N.id && dist(dockAt(state, R), sq.x, sq.y) <= BLOCKADE.radius);
    const patrols = left().filter(sq => sq.role === 'patrol'), most = Math.ceil(patrols.length * A.close);
    const go = patrols.filter(sq => !sq.order.esc && water(sq) === water(patrols[0])).sort((a, b) => posted(b) - posted(a) || a.id - b.id).slice(0, most);
    const d = harbourFor(go); if (d) send(go, d.x, d.y);
  }
  // 4. boats full of enemy troops: the nearest patrol ships, two to a boat
  const boats = state.squads.filter(q => q.ab && q._m.length && hostile(state, N.id, q.n));
  for (const q of boats) {
    const go = closest(q, sq => sq.role === 'patrol' && dist(sq, q.x, q.y) < A.hunt).slice(0, 2);
    if (go.length && danger(state, N, sea, q.x, q.y) <= go.reduce((a, sq) => a + strength(sq), 0) * 1.5) against(go, q);
  }
  // 5. at war, our own boats: an escort for every second one, and for squads on their way to the pier, from up to half the patrol ships
  const crossing = !ctx.enemies.length ? [] : state.squads.filter(q => q.n === N.id && !q.ship && q._m.length && (q.ab || q.order.sea));
  const guards = new Set(sea.ships.filter(sq => sq.order.esc).map(sq => sq.order.tgt));
  for (const sq of sea.ships) if (sq.order.esc && free.has(sq) && crossing.some(q => q.id === sq.order.tgt)) free.delete(sq);   // (already at it)
  let want = Math.min(Math.ceil(crossing.length / 2), Math.ceil(sea.ships.filter(sq => sq.role === 'patrol').length / 2)) - guards.size;
  for (const q of crossing) {
    if (want <= 0) break;
    if (guards.has(q.id)) continue;
    const at = q.ab ? q : { x: (q.order.sea.dock % state.map.w) + 0.5, y: Math.floor(q.order.sea.dock / state.map.w) + 0.5 };
    const go = closest(at, sq => sq.role === 'patrol')[0]; if (!go) break;
    against([go], q, 'escort'); want--;
  }
  // 6. the town our army is about to land at: gunships shell it, and patrol ships stay round them (closer in, archers would sink them)
  const T = ai.shell && state.regions[ai.shell.r];
  if (T && hostile(state, N.id, T.owner)) {
    const M = state.map.regions[T.id], go = left().filter(sq => shellable(state, sq, M)), guns = go.filter(sq => sq.role === 'gunship');
    if (guns.length && fit(go) >= danger(state, N, sea, M.cx, M.cy) * A.odds) { send(guns, M.cx, M.cy); send(go.filter(sq => sq.role === 'patrol').slice(0, guns.length), guns[0].x, guns[0].y); }
  }
  // 7. whoever is left joins in closing a harbour
  const pool = left(), port = harbourFor(pool);
  if (port) send(pool.filter(sq => water(sq) === water(pool[0])), port.x, port.y);
  // 8. nothing to do, or too hot where they are (archers and guns have come down to the shore): off the nearest harbour of ours
  for (const sq of [...free]) {
    const d = nearestDock(sq, false); if (!d) continue;
    const prey = sq.order.tgt >= 0 && !sq.order.esc && state.squads.find(q => q.id === sq.order.tgt), ashore = prey && !prey.ab && !prey.ship;
    const away = dist(d, sq.x, sq.y) > BLOCKADE.radius, hot = away && danger(state, N, sea, sq.x, sq.y) > fit(sea.ships.filter(o => dist(o, sq.x, sq.y) < A.raid)) * A.leave;
    if (ashore || hot || (sq.order.kind === 'idle' && dist(d, sq.x, sq.y) > BLOCKADE.radius * 2)) send([sq], d.x, d.y);
  }
}
