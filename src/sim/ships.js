// Warships: squads of one ship that sail on water and never go ashore. Patrol ships hunt boats and other ships; gunships
// shell the coast. They use the same squads, orders, targeting grid and projectiles as the troops (units.js), so towers,
// shooters and siege guns fire at them like at anything else.
//
//   order.kind   'move' while sailing somewhere, 'idle' once there. A ship waiting off an enemy harbour blockades it.
//   order.gx/gy  its place on the water; a waiting ship goes back there after chasing something off.
//   order.aim    a point on land it was sent against: it stops as soon as that is in range.
//   order.tgt    the one enemy squad it goes for, or with order.esc the boat it escorts.
//   order.hold   waits without chasing anything.
import { ROLES, SHIPS, BLOCKADE, PATHING, AIR, TICK_RATE, DT } from '../config.js';
import { hostile, nationAge, attack, foesOf, eachNear, sail } from './units.js';
import { overhead, shootUp } from './planes.js';

export const isShip = role => !!(ROLES[role] && ROLES[role].ship);
const speedOf = (state, sq) => SHIPS.speed[sq.role][nationAge(state, sq.n)] * DT;
const waterOf = (state, sq) => state.path.wpart[state.path.tileAt(sq.x, sq.y)];
const centre = (w, i) => ({ x: (i % w) + 0.5, y: (i - (i % w)) / w + 0.5 });
const dist = (a, x, y) => Math.sqrt((a.x - x) * (a.x - x) + (a.y - y) * (a.y - y));

// ------------------------------------------------------------ orders
const stay = (sq, hold = false) => ({ kind: 'idle', gx: sq.x, gy: sq.y, attack: true, hold, tgt: -1, esc: false, aim: null, fx: sq.fx, fy: sq.fy });

// Sends warships to a point, against an enemy squad or to a boat of ours. On land the point means the coast near it: a
// harbour's dock when it is at a harbour, else wherever the ship first has the point in range. Returns how many cannot
// get there (cut off by land, or too far inland for their guns); those go as near as they can.
export function orderShips(state, ships, x, y, mode, target = -1) {
  if (!ships.length) return 0;
  if (mode === 'hold') { for (const sq of ships) { sq.order = stay(sq, true); sq.foe = -1; sq.st = 'idle'; } return 0; }
  const go = (sq, more) => { sq.order = { kind: 'move', gx: sq.x, gy: sq.y, attack: mode !== 'move', hold: false, tgt: -1, esc: false, aim: null, fx: sq.fx, fy: sq.fy, ...more }; sq.st = 'move'; sq.foe = -1; sq.still = 0; sq.engT = 1; };
  const q = target >= 0 ? state._sq.get(target) : null;
  if (q) { for (const sq of ships) go(sq, { gx: q.x, gy: q.y, tgt: q.id, esc: mode === 'escort' }); return 0; }
  const P = state.path, m = state.map, w = m.w, i = P.tileAt(x, y), wet = i >= 0 && P.wpart[i] >= 0;
  let at = { x, y }, aim = null;
  if (!wet) {
    const M = i >= 0 && m.region[i] >= 0 ? m.regions[m.region[i]] : null;
    const port = M && M.dock >= 0 && state.regions[M.id].buildings.includes('harbour') && (dist({ x, y }, M.cx, M.cy) < 3 || dist(centre(w, M.pier), x, y) < 2);
    if (port) at = centre(w, M.dock);
    else aim = at;
  }
  let cx = 0, cy = 0; for (const sq of ships) { cx += sq.x; cy += sq.y; } cx /= ships.length; cy /= ships.length;
  const d = dist(at, cx, cy), fx = d > 0.5 ? (at.x - cx) / d : ships[0].fx, fy = d > 0.5 ? (at.y - cy) / d : ships[0].fy;
  const taken = [];
  for (const o of state.squads) if (o.ship && o.n === ships[0].n && !ships.includes(o)) taken.push({ x: o.order.gx, y: o.order.gy });
  let cut = 0;
  for (const sq of ships) {
    const near = P.nearestWater(at.x, at.y, waterOf(state, sq));
    if (near < 0) { cut++; continue; }
    const c = centre(w, near), reach = ROLES[sq.role].range * 0.8;
    if (aim ? dist(c, aim.x, aim.y) > reach : dist(c, at.x, at.y) > 1.5) cut++;
    const spot = openWater(state, c, fx, fy, taken);
    taken.push(spot);
    go(sq, { gx: spot.x, gy: spot.y, aim: aim && { x: aim.x, y: aim.y, r: reach } });
  }
  return cut;
}

// A place on the water near c for one more ship, tried ring by ring across and along the way the ships are heading: the
// closest free one, away from the shore if there is one right beside c. In a strait the shore is never far, so there the
// ships wait where they were sent.
const RINGS = [];
for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) RINGS.push([a, b]);
RINGS.sort((p, q) => p[0] * p[0] + p[1] * p[1] - q[0] * q[0] - q[1] * q[1] || q[1] - p[1] || p[0] - q[0]);
function openWater(state, c, fx, fy, taken) {
  const P = state.path, gap = SHIPS.spacing, near = gap * 0.9;
  for (const roomy of [true, false]) for (const [a, b] of RINGS) {
    const x = c.x + (-fy * a - fx * b) * gap, y = c.y + (fx * a - fy * b) * gap;
    if (!P.wet(x, y) || (roomy && (dist(c, x, y) > SHIPS.offShore || P.wpen[P.tileAt(x, y)] >= PATHING.edgeCost))) continue;
    if (taken.some(t => dist(t, x, y) < near) || !P.clearLine(c.x, c.y, x, y, P.wcost)) continue;
    return { x, y };
  }
  return c;
}

// ------------------------------------------------------------ each tick
export function updateShips(state, hooks) {
  for (const sq of state.squads) {
    if (!sq.ship) continue;
    const s = sq._m[0]; if (!s || s.hp <= 0) continue;
    if (s.hit > 0) sq.hurtT = state.tick;
    if (--sq.engT <= 0) { sq.engT = 5; sq.foe = pickFoe(state, sq); }
    steer(state, sq);
    shoot(state, sq, s, hooks);
  }
}

// The enemy afloat this ship goes for: one near it, and for a waiting ship no further from its place than its leash.
// Patrol ships would rather catch a boat full of troops than fight a warship. An escort never leaves its boat; it only
// fires at what comes in range.
function pickFoe(state, sq) {
  const o = sq.order, R = ROLES[sq.role];
  if (!o.attack || o.hold || o.tgt >= 0) return -1;
  const water = waterOf(state, sq);
  let best = -1, bs = Infinity;
  for (const t of state.squads) {
    if (!(t.ab || t.ship) || !t._m.length || !hostile(state, sq.n, t.n)) continue;
    const d = dist(t, sq.x, sq.y);
    if (d > R.engage || (o.kind === 'idle' && dist(t, o.gx, o.gy) > SHIPS.leash + R.range * 0.5)) continue;
    if (waterOf(state, t) !== water && d > R.range) continue;
    const score = d * (sq.role === 'patrol' && !t.ship ? 0.5 : 1) * (t.id === sq.foe ? 0.8 : 1);
    if (score < bs) { bs = score; best = t.id; }
  }
  return best;
}

function steer(state, sq) {
  const o = sq.order, R = ROLES[sq.role];
  const foe = sq.foe >= 0 ? state._sq.get(sq.foe) : null;
  sq.under = false;
  if (foe && foe._m.length && (foe.ab || foe.ship)) {
    sq.st = 'fight';
    if (dist(foe, sq.x, sq.y) > R.range * 0.85) sailTo(state, sq, foe.x, foe.y); else face(sq, foe.x - sq.x, foe.y - sq.y, 0.3);
  } else if (o.tgt >= 0) follow(state, sq);
  else if (o.kind === 'move') {
    sq.st = 'move';
    const there = o.aim && dist(o.aim, sq.x, sq.y) <= o.aim.r;
    if (there || sailTo(state, sq, o.gx, o.gy)) arrive(sq, !!there);
    // jostled by other ships right at its place: near enough
    else if (dist(sq, sq.px, sq.py) < speedOf(state, sq) * 0.2) { if (++sq.still > 2 * TICK_RATE && dist(sq, o.gx, o.gy) < 3) arrive(sq, true); } else sq.still = 0;
  } else {
    sq.st = 'idle';
    // back to its place after a chase, or after being pushed aside
    if (sq.away || dist(sq, o.gx, o.gy) > 1.2) sq.away = !sailTo(state, sq, o.gx, o.gy);
    else if (!o.aim) face(sq, o.fx, o.fy, 0.4);
  }
  // ships keep clear of each other, but never so hard that two of them block a strait
  const v = speedOf(state, sq) * 0.5, room = SHIPS.spacing * 0.85;
  for (const b of state.squads) {
    if (b === sq || !b.ship) continue;
    const bx = sq.x - b.x, by = sq.y - b.y, b2 = bx * bx + by * by;
    if (b2 >= room * room) continue;
    if (b2 < 1e-8) { sail(state, sq, sq.id < b.id ? 1 : -1, 0, v); continue; }
    const bd = Math.sqrt(b2);
    sail(state, sq, bx / bd, by / bd, Math.min(v, (room - bd) * 0.12));
  }
}

function arrive(sq, here) {
  const o = sq.order;
  sq.st = 'idle'; sq.still = 0; sq.away = false;
  sq.order = { ...o, kind: 'idle', gx: here ? sq.x : o.gx, gy: here ? sq.y : o.gy, fx: sq.fx, fy: sq.fy };
}

// Going for one enemy squad, or keeping beside a boat of ours. A ship is done when the enemy is gone, or when the boat
// has landed or gone down; then it waits where it is.
function follow(state, sq) {
  const o = sq.order, q = state._sq.get(o.tgt), P = state.path, w = state.map.w, range = ROLES[sq.role].range;
  const on = q && q._m.length && (o.esc ? !hostile(state, sq.n, q.n) && (q.ab || q.order.sea) : hostile(state, sq.n, q.n));
  if (!on) { sq.order = stay(sq); sq.st = 'idle'; return; }
  if (o.esc) {
    sq.st = 'move';
    if (!q.ab) {   // still on the way to the pier: wait off the dock
      const d = centre(w, q.order.sea.dock);
      if (dist(d, sq.x, sq.y) > 2.5) sailTo(state, sq, d.x, d.y);
      return;
    }
    // on the side of the boat the ship is nearer to; right behind it where there is no room beside
    const side = (sq.x - q.x) * -q.fy + (sq.y - q.y) * q.fx < 0 ? -1 : 1;
    const x = q.x - q.fy * side * SHIPS.escort, y = q.y + q.fx * side * SHIPS.escort, beside = P.wet(x, y) && P.clearLine(q.x, q.y, x, y, P.wcost);
    if (beside) sailTo(state, sq, x, y); else if (dist(q, sq.x, sq.y) > SHIPS.escort) sailTo(state, sq, q.x, q.y);
    return;
  }
  sq.st = 'fight';
  const d = dist(q, sq.x, sq.y);
  if (d <= range * 0.85) { face(sq, q.x - sq.x, q.y - sq.y, 0.3); return; }
  if (q.ab || q.ship) { sailTo(state, sq, q.x, q.y); return; }
  // on land: to the nearest water, looked up again now and then while they march
  if (o.goal === undefined || (state.tick + sq.id) % TICK_RATE === 0) o.goal = P.nearestWater(q.x, q.y, waterOf(state, sq));
  if (o.goal >= 0) { const c = centre(w, o.goal); sailTo(state, sq, c.x, c.y); }
}

function face(sq, dx, dy, k = 1) {
  const d = Math.sqrt(dx * dx + dy * dy); if (d < 1e-6) return;
  const t = SHIPS.turn[sq.role] * k;
  sq.fx += (dx / d - sq.fx) * t; sq.fy += (dy / d - sq.fy) * t;
  let l = Math.sqrt(sq.fx * sq.fx + sq.fy * sq.fy);
  if (l < 0.05) { sq.fx = -dy / d; sq.fy = dx / d; l = 1; }   // turning right round: swing out to one side
  sq.fx /= l; sq.fy /= l;
}

// One tick of sailing towards (x, y). True once there, or when no water leads there.
function sailTo(state, sq, x, y) {
  const P = state.path, d = dist(sq, x, y);
  if (d < 0.25) return true;
  let tx = x, ty = y;
  if (!P.clearWide(sq.x, sq.y, x, y, 0.35, P.wcost)) {
    const goal = P.tileAt(x, y);
    if (goal < 0 || P.wpart[goal] !== waterOf(state, sq)) return true;
    if (goal !== P.tileAt(sq.x, sq.y)) {
      const wp = P.waypoint(P.waterField(goal, sq.x, sq.y), sq.x, sq.y, PATHING.look, 0.35);
      if (!wp) return true;
      tx = wp.x; ty = wp.y;
    }
  }
  const dx = tx - sq.x, dy = ty - sq.y, l = Math.sqrt(dx * dx + dy * dy), v = speedOf(state, sq);
  if (l < 1e-6) return false;
  sail(state, sq, dx / l, dy / l, l < v ? l : v);
  sq.under = true;   // under way (for the wake)
  face(sq, dx, dy);
  return false;
}

// ------------------------------------------------------------ guns
// A ship fires at whatever is in range, sailing or not: its own target first, then the enemy it wants most, then walls,
// then (gunships) a town without walls. Bandits are left alone unless it was sent against them.
const WANT = { patrol: { boat: 2.2, ship: 1.5, land: 1 }, gunship: { boat: 1.3, ship: 1.2, land: 1 } };
function shoot(state, sq, s, hooks) {
  const R = ROLES[sq.role], r2 = R.range * R.range;
  let t = s.tgt >= 0 ? state._byId.get(s.tgt) : null;
  if (t && (t.hp <= 0 || !hostile(state, sq.n, t.n) || (t.x - sq.x) * (t.x - sq.x) + (t.y - sq.y) * (t.y - sq.y) > r2)) t = null;
  if (s.cd > 0) return;
  if (sq.role === 'patrol' && state._air.length) {   // a plane in reach first
    const up = overhead(state, sq.n, sq.x, sq.y, AIR.flak.patrol.range);
    if (up) { s.cd = Math.round(R.cd * TICK_RATE); s.atk = 6; shootUp(state, sq.n, 'patrol', sq.x, sq.y, up, hooks); return; }
  }
  if (--s.acq <= 0 || !t) { s.acq = 3; t = pickMark(state, sq, R); }
  s.tgt = t ? t.id : -1;
  const b = t ? null : pickTown(state, sq, R);
  if (!t && !b) { s.cd = 4; return; }   // nothing in range: look again shortly
  attack(state, s, t, b, dist(t || b, sq.x, sq.y), hooks);
  sq.hitT = state.tick;
}

function pickMark(state, sq, R) {
  const o = sq.order, W = WANT[sq.role], want = sq.foe >= 0 ? sq.foe : o.esc ? -1 : o.tgt, camp = !!o.aim || (o.tgt >= 0 && !o.esc);
  let best = null, bs = Infinity;
  eachNear(state, sq.x, sq.y, R.range, foesOf(state, sq.n), t => {
    if (t.n === 0 && !camp) return;
    const w = (isShip(t.role) ? W.ship * (o.esc ? 2 : 1) : t.ab ? W.boat : W.land) * (t.sq === want ? 6 : 1);
    const score = ((t.x - sq.x) * (t.x - sq.x) + (t.y - sq.y) * (t.y - sq.y)) / (w * w);
    if (score < bs || (score === bs && t.id < best.id)) { bs = score; best = t; }
  });
  return best;
}

function pickTown(state, sq, R) {
  let best = null, bs = Infinity;
  for (const T of state.regions) {
    if (T.owner <= 0 || (T.hp <= 0 && sq.role !== 'gunship')) continue;
    const M = state.map.regions[T.id], d = (M.cx - sq.x) * (M.cx - sq.x) + (M.cy - sq.y) * (M.cy - sq.y);
    if (d > R.range * R.range || !hostile(state, sq.n, T.owner)) continue;
    const score = d + (T.hp > 0 ? 0 : 1e4);
    if (score < bs) { bs = score; best = { x: M.cx, y: M.cy, region: T.id }; }
  }
  return best;
}

// The hostile ship nearest (x, y) within r: what a fort's guns reach for beyond their usual range.
export function nearestShip(state, n, x, y, r) {
  let best = null, bd = r * r;
  for (const sq of state.squads) {
    if (!sq.ship || !sq._m.length || !hostile(state, n, sq.n)) continue;
    const d = (sq.x - x) * (sq.x - x) + (sq.y - y) * (sq.y - y);
    if (d < bd) { bd = d; best = sq._m[0]; }
  }
  return best;
}

// ------------------------------------------------------------ blockades
// R.blk = { by, from, seen, on }: whose ships wait off this region's harbour, since when, when last seen, and whether the
// blockade has set in. `on` is what the rest of the game asks about (blockaded in units.js).
export function tickBlockades(state, hooks) {
  if (state.tick % 5 !== 0) return;
  for (const R of state.regions) {
    const port = R.owner > 0 && R.buildings.includes('harbour') && state.map.regions[R.id].dock >= 0;
    if (!port) { if (R.blk) R.blk = null; continue; }
    const c = centre(state.map.w, state.map.regions[R.id].dock);
    let by = -1;
    for (const sq of state.squads) {
      if (!sq.ship || sq.order.kind !== 'idle' || !hostile(state, R.owner, sq.n) || dist(sq, c.x, c.y) > BLOCKADE.radius) continue;
      if (by < 0 || (R.blk && R.blk.by === sq.n)) by = sq.n;
    }
    if (by >= 0) {
      if (!R.blk) R.blk = { by, from: state.tick, seen: state.tick, on: false };
      R.blk.seen = state.tick; R.blk.by = by;
      if (!R.blk.on && state.tick - R.blk.from >= BLOCKADE.set * TICK_RATE) {
        R.blk.on = true;
        hooks.event(state, { type: 'blockade', n: R.owner, by, region: R.id, x: c.x, y: c.y, on: true });
      }
    } else if (R.blk && (!R.blk.on || state.tick - R.blk.seen >= BLOCKADE.lift * TICK_RATE)) {
      if (R.blk.on) hooks.event(state, { type: 'blockade', n: R.owner, by: R.blk.by, region: R.id, x: c.x, y: c.y, on: false });
      R.blk = null;
    }
  }
}
