// Aircraft: squads of one plane that live at an Airfield. A sortie goes out, makes one attack and comes home to rearm.
// Planes are left out of the grid the troops use (units.js: buildGrid), so nothing on the ground sees them: they take and
// hold no land, block nobody and are no target for swords, siege guns or splash. What does shoot at them (Ranged squads,
// towers, patrol ships) asks overhead() below; fighters look through state._air, the planes that are off the ground.
//
//   sq.home      the region whose Airfield it flies from
//   sq.st        'park' on the ground, 'out' on its way to attack, 'back' on its way home
//   sq.arm       ticks until it can take off again
//   sq.shot      it has made this sortie's attack
//   sq.up        ticks since it took off
//   order.kind   'sortie' has somewhere to go (now, or as soon as it is rearmed); 'idle' nothing to do
//   order.tgt    the enemy squad it is after; -1: whatever it finds at order.gx/gy
import { ROLES, AIR, COUNTER, TOWN_SPOTS, PLANE_STANDS, PROJECTILE_BY_AGE, PROJECTILE_SPEED, TICK_RATE, DT } from '../config.js';
import { hostile, nationAge, statMult, spawnSquad } from './units.js';
import { recruitCost, canAfford, pay, feed, nameOf } from './world.js';

export const isPlane = role => !!(ROLES[role] && ROLES[role].air);
const FIELD = 'airfield';
const dist = (a, x, y) => Math.sqrt((a.x - x) * (a.x - x) + (a.y - y) * (a.y - y));
const speedOf = (state, sq) => AIR.speed[sq.role][nationAge(state, sq.n)] * DT;
export const reachOf = (state, n) => AIR.range[nationAge(state, n)];
const middle = (state, rid) => { const M = state.map.regions[rid]; return { x: M.cx, y: M.cy }; };

// ------------------------------------------------------------ Airfields
// Planes that live at a region's Airfield, in the air or not, and how many more it can take (planes being built count).
export const planesAt = (state, rid) => { let c = 0; for (const sq of state.squads) if (sq.air && sq.home === rid && sq._m.length) c++; return c; };
export const roomAt = (state, R) => R.buildings.includes(FIELD) ? AIR.perField - planesAt(state, R.id) - R.queue.filter(q => isPlane(q.role)).length : 0;
const based = (state, sq) => { const R = state.regions[sq.home]; return !!R && R.owner === sq.n && R.buildings.includes(FIELD); };

// Where a parked plane stands: beside the Airfield, wherever that stands in its town.
function stand(state, rid, slot) {
  const R = state.regions[rid], M = state.map.regions[rid], k = R.buildings.indexOf(FIELD), many = R.buildings.length + (R.build ? 1 : 0) > 1;
  const [bx, by] = many && k >= 0 ? TOWN_SPOTS[Math.min(k, TOWN_SPOTS.length - 1)] : [0, 0.15], [sx, sy] = PLANE_STANDS[slot % PLANE_STANDS.length];
  return { x: M.cx + bx + sx, y: M.cy + by + sy };
}
// ...and where this one will stand, or null when its Airfield is gone (for drawing it come down).
export const standOf = (state, sq) => (based(state, sq) ? stand(state, sq.home, sq.slot) : null);
function freeStand(state, rid, but) {
  for (let k = 0; k < AIR.perField; k++) if (!state.squads.some(q => q !== but && q.air && q.home === rid && q.slot === k)) return k;
  return 0;
}
// A new plane, ready on its Airfield.
export function basePlane(state, R, role) {
  const slot = freeStand(state, R.id, null), at = stand(state, R.id, slot);
  const sq = spawnSquad(state, R.owner, role, at.x, at.y, { home: R.id, slot, fx: 0, fy: 1 });
  sq.st = 'park';
  return sq;
}

// ------------------------------------------------------------ orders
const rest = sq => ({ kind: 'idle', gx: sq.x, gy: sq.y, attack: true, tgt: -1, fx: 0, fy: 1 });
// The region whose Airfield an order at (x, y) means, when it is one of n's own: planes sent there move to it.
function fieldAt(state, n, x, y) {
  for (const R of state.regions) if (R.owner === n && R.buildings.includes(FIELD) && dist({ x, y }, state.map.regions[R.id].cx, state.map.regions[R.id].cy) < 2.5) return R;
  return null;
}
const mark = (state, target) => { const q = target >= 0 ? state._sq.get(target) : null; return q && q._m.length ? q : null; };

// Why these planes cannot carry out an order, or null when at least one can.
export function planeRefusal(state, planes, x, y, mode, target = -1) {
  if (mode === 'hold' || !planes.length) return null;
  const n = planes[0].n, R = target >= 0 ? null : fieldAt(state, n, x, y);
  if (R && !planes.every(q => q.home === R.id)) return roomAt(state, R) > 0 ? null : `The Airfield at ${state.map.regions[R.id].name} has no room.`;
  if (R) return null;
  const q = mark(state, target), at = q || { x, y };
  return planes.some(p => canReach(state, p, at.x, at.y)) ? null : `Too far. These planes reach ${reachOf(state, n)} tiles from their Airfield.`;
}
const canReach = (state, sq, x, y) => { const c = middle(state, sq.home); return dist(c, x, y) <= reachOf(state, sq.n); };

// Sends planes against an enemy squad, to a place, home ('hold') or to another Airfield. One on the ground leaves as soon as
// it is armed, one that has already attacked goes home first. Returns how many cannot do it: out of range, or no room.
export function orderPlanes(state, planes, x, y, mode, target = -1) {
  let cut = 0;
  const q = mark(state, target), n = planes.length ? planes[0].n : 0, R = !q && mode !== 'hold' ? fieldAt(state, n, x, y) : null;
  for (const sq of planes) {
    if (mode === 'hold' || (R && sq.home === R.id)) { sq.order = rest(sq); if (sq.st === 'out') sq.st = 'back'; continue; }
    if (R) {   // over to that Airfield, with its place there kept from now on
      if (roomAt(state, R) <= 0) { cut++; continue; }
      if (sq.st === 'park') { if (sq.arm > 0) sq.shot = true; launch(state, sq, middle(state, R.id)); }
      sq.home = R.id; sq.slot = freeStand(state, R.id, sq); sq.order = rest(sq); sq.st = 'back';
      continue;
    }
    const at = q || { x, y };
    if (!canReach(state, sq, at.x, at.y)) { cut++; continue; }
    sq.order = { kind: 'sortie', gx: at.x, gy: at.y, attack: true, tgt: q ? q.id : -1, fx: 0, fy: 1 };
    if (sq.st === 'back' && !sq.shot) sq.st = 'out';
  }
  return cut;
}

// ------------------------------------------------------------ each tick
export function updatePlanes(state, hooks) {
  for (const sq of state.squads) {
    if (!sq.air) continue;
    const s = sq._m[0]; if (!s || s.hp <= 0) continue;
    if (!based(state, sq) && !elsewhere(state, sq, s, hooks)) continue;
    if (sq.st === 'park') parked(state, sq, s, hooks); else flying(state, sq, s, hooks);
  }
}

// Its Airfield is gone. On the ground the plane goes with it; in the air it makes for the nearest of its nation's others
// with room, and with none it comes down. True when it flies on.
function elsewhere(state, sq, s, hooks) {
  if (sq.st !== 'park') {
    let best = null, bd = Infinity;
    for (const R of state.regions) {
      if (R.owner !== sq.n || roomAt(state, R) <= 0) continue;
      const c = middle(state, R.id), d = dist(c, sq.x, sq.y);
      if (d < bd) { bd = d; best = R; }
    }
    if (best) { sq.home = best.id; sq.slot = freeStand(state, best.id, sq); return true; }
    feed(state, sq.n, `${nameOf(state, sq.n)} has no Airfield for a plane in the air. It crashed.`, 'warn');
  }
  s.hp = 0;
  hooks.event(state, { type: 'die', x: sq.x, y: sq.y, n: sq.n, role: sq.role, face: s.face, age: nationAge(state, sq.n), by: -1, ground: sq.st === 'park' });
  return false;
}

function parked(state, sq, s, hooks) {
  const at = stand(state, sq.home, sq.slot); sq.x = at.x; sq.y = at.y; sq.fx = 0; sq.fy = 1;
  if (sq.arm > 0) sq.arm--;
  if ((state.tick + sq.id) % TICK_RATE === 0 && s.hp < s.mhp) mend(state, sq, s, hooks);
  if (sq.arm > 0) return;
  const o = sq.order;
  if (o.kind === 'idle' && sq.role === 'fighter' && (state.tick + sq.id) % 5 === 0) scramble(state, sq);
  if (sq.order.kind !== 'sortie') return;
  // someone else is on the strip: wait for it
  const R = state.regions[sq.home];
  if (state.tick - (R.strip ?? -999) < AIR.strip * TICK_RATE) return;
  const q = mark(state, sq.order.tgt), to = q || { x: sq.order.gx, y: sq.order.gy };
  if (!canReach(state, sq, to.x, to.y)) { sq.order = rest(sq); return; }
  R.strip = state.tick;
  launch(state, sq, to);
  hooks.event(state, { type: 'takeoff', n: sq.n, sq: sq.id, role: sq.role, x: sq.x, y: sq.y, age: nationAge(state, sq.n) });
}
function launch(state, sq, to) {
  const dx = to.x - sq.x, dy = to.y - sq.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
  sq.fx = dx / d; sq.fy = dy / d; sq.st = 'out'; sq.up = 0; sq.wait = 0;
}
function mend(state, sq, s, hooks) {
  const N = state.nations[sq.n], F = AIR.repair, part = Math.min(F.rate, 1 - s.hp / s.mhp), c = recruitCost(state, sq.n, sq.role);
  for (const k in c) c[k] *= part * F.costShare;
  if (!canAfford(N, c)) return;
  pay(N, c); s.hp = Math.min(s.mhp, s.hp + s.mhp * part);
  hooks.event(state, { type: 'repair', n: sq.n, sq: sq.id, x: sq.x, y: sq.y });
}

// Parked fighters meet enemy planes that come near, no more of them than it takes to bring each one down.
function scramble(state, sq) {
  const c = middle(state, sq.home), hit = ROLES.fighter.dmg * statMult(state, sq.n);
  let best = null, bs = Infinity;
  for (const t of state._air) {
    if (!t._m.length || !hostile(state, sq.n, t.n)) continue;
    const d = dist(t, c.x, c.y); if (d > AIR.scramble) continue;
    let sent = 0; for (const o of state.squads) if (o !== sq && o.air && o.n === sq.n && o.role === 'fighter' && !o.shot && o.order.tgt === t.id) sent++;
    if (sent * hit * COUNTER.fighter[t.role] >= t._m[0].hp) continue;
    const score = d * (t.role === 'bomber' ? 0.7 : 1);
    if (score < bs) { bs = score; best = t; }
  }
  if (best) sq.order = { kind: 'sortie', gx: best.x, gy: best.y, attack: true, tgt: best.id, fx: 0, fy: 1 };
}

function flying(state, sq, s, hooks) {
  sq.up++;
  if (sq.st === 'out' && sq.up > AIR.fuel * TICK_RATE) sq.st = 'back';
  if (sq.st === 'out') { if (sq.role === 'fighter') hunt(state, sq, s, hooks); else raid(state, sq, s, hooks); }
  if (sq.st !== 'back') return;
  const c = stand(state, sq.home, sq.slot), d = dist(c, sq.x, sq.y);
  // down once it is there, or as it goes past
  if (d < 0.7 || (d < 2.5 && (c.x - sq.x) * sq.fx + (c.y - sq.y) * sq.fy < 0 && sq.up > TICK_RATE)) {
    sq.st = 'park'; sq.x = c.x; sq.y = c.y; sq.fx = 0; sq.fy = 1;
    sq.arm = Math.round((sq.shot ? AIR.rearm[sq.role] : AIR.turnround) * TICK_RATE); sq.shot = false;
    if (sq.order.kind !== 'sortie') sq.order = rest(sq);
    hooks.event(state, { type: 'touchdown', n: sq.n, sq: sq.id, role: sq.role, x: sq.x, y: sq.y });
    return;
  }
  fly(state, sq, c.x, c.y);
}

// One tick of flight towards (x, y), never off the board. A plane cannot stop or turn on the spot.
function fly(state, sq, x, y) {
  const dx = x - sq.x, dy = y - sq.y, d = Math.sqrt(dx * dx + dy * dy), v = speedOf(state, sq), m = state.map;
  if (d > 1e-6) {
    let ax = dx / d, ay = dy / d;
    if (ax * sq.fx + ay * sq.fy < 0) { const side = sq.fx * ay - sq.fy * ax < 0 ? -1 : 1; ax = -sq.fy * side; ay = sq.fx * side; }   // behind it: a hard turn to the nearer side
    sq.fx += (ax - sq.fx) * AIR.turn; sq.fy += (ay - sq.fy) * AIR.turn;
    const l = Math.sqrt(sq.fx * sq.fx + sq.fy * sq.fy);
    sq.fx /= l; sq.fy /= l;
  }
  sq.x = Math.min(m.w - 0.5, Math.max(0.5, sq.x + sq.fx * v)); sq.y = Math.min(m.h - 0.5, Math.max(0.5, sq.y + sq.fy * v));
}
const done = (sq, spent) => { sq.shot = sq.shot || spent; sq.order = rest(sq); sq.st = 'back'; };

// A bomber: over its target, one bomb, home. Nothing left to hit there: home with the bomb still on board.
function raid(state, sq, s, hooks) {
  const o = sq.order;
  let q = mark(state, o.tgt), wall = null;
  if (q && (!hostile(state, sq.n, q.n) || q.air || !canReach(state, sq, q.x, q.y))) q = null;
  if (!q) {
    o.tgt = -1;
    const near = dist(sq, o.gx, o.gy);
    if (near < AIR.seek) {   // close enough to see what is there
      let bd = AIR.seek;
      for (const t of state.squads) {
        if (t.air || !t._m.length || !hostile(state, sq.n, t.n)) continue;
        const d = dist(t, o.gx, o.gy); if (d < bd) { bd = d; q = t; }
      }
      if (q) o.tgt = q.id;
      else {
        for (const R of state.regions) if (R.hp > 0 && R.owner > 0 && hostile(state, sq.n, R.owner) && dist(middle(state, R.id), o.gx, o.gy) < 2.5) wall = { ...middle(state, R.id), region: R.id };
        if (!wall && near < 1) { done(sq, false); return; }
      }
    }
  }
  if (q) { o.gx = q.x; o.gy = q.y; }
  const at = q ? heart(q) : wall || { x: o.gx, y: o.gy }, dx = at.x - sq.x, dy = at.y - sq.y, d = Math.sqrt(dx * dx + dy * dy);
  // (the bomb falls ahead of the plane, so it lets go a little short of its target)
  if ((q || wall) && (d < speedOf(state, sq) * AIR.drop * TICK_RATE * 0.5 + 0.3 || (d < 3 && dx * sq.fx + dy * sq.fy < 0))) {
    const age = nationAge(state, sq.n), afloat = q && (q.ship || q.ab);
    state.projectiles.push({ id: state.nextId++, kind: PROJECTILE_BY_AGE.bomber[age], n: sq.n, role: 'bomber', x0: sq.x, y0: sq.y, tx: at.x, ty: at.y, t: 0, dur: Math.round(AIR.drop * TICK_RATE),
      tgt: afloat ? q._m[0].id : -1, b: q ? -1 : wall.region, dmg: ROLES.bomber.dmg * statMult(state, sq.n), splash: ROLES.bomber.splash });
    hooks.event(state, { type: 'fire', n: sq.n, role: 'bomber', kind: 'bomb', x: sq.x, y: sq.y, tx: at.x, ty: at.y, age });
    s.atk = 6; sq.hitT = state.tick;
    done(sq, true);
    return;
  }
  fly(state, sq, at.x, at.y);
}
// The middle of a squad's soldiers.
function heart(q) { let x = 0, y = 0; for (const s of q._m) { x += s.x; y += s.y; } return { x: x / q._m.length, y: y / q._m.length }; }

// A fighter: after its target, or round and round where it was sent until a plane comes or its time is up.
function hunt(state, sq, s, hooks) {
  const o = sq.order, sees = ROLES.fighter.engage;
  let t = mark(state, o.tgt);
  if (t && (!t.air || t.st === 'park' || !hostile(state, sq.n, t.n))) { if (!t.air && hostile(state, sq.n, t.n)) { o.gx = t.x; o.gy = t.y; } t = null; }
  if (t && dist(middle(state, sq.home), t.x, t.y) > reachOf(state, sq.n) * 1.2) { done(sq, false); return; }
  if (!t) {
    let bs = Infinity;
    for (const q of state._air) {
      if (!q._m.length || !hostile(state, sq.n, q.n)) continue;
      const d = dist(q, sq.x, sq.y); if (d > sees) continue;
      const score = d * (q.role === 'bomber' ? 0.7 : 1);
      if (score < bs) { bs = score; t = q; }
    }
  }
  if (t) {
    const dx = t.x - sq.x, dy = t.y - sq.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d <= ROLES.fighter.range && (d < 0.8 || (dx * sq.fx + dy * sq.fy) / d > 0.5)) {   // in its sights
      const age = nationAge(state, sq.n), kind = PROJECTILE_BY_AGE.fighter[age], m = t._m[0];
      state.projectiles.push({ id: state.nextId++, kind, n: sq.n, role: 'fighter', x0: sq.x, y0: sq.y, tx: t.x, ty: t.y, t: 0, dur: Math.max(2, Math.round(d / PROJECTILE_SPEED[kind] * TICK_RATE)),
        tgt: m.id, b: -1, dmg: ROLES.fighter.dmg * statMult(state, sq.n), splash: 0 });
      hooks.event(state, { type: 'fire', n: sq.n, role: 'fighter', kind, x: sq.x, y: sq.y, tx: t.x, ty: t.y, age });
      s.atk = 6; sq.hitT = state.tick;
      done(sq, true);
      return;
    }
    fly(state, sq, t.x, t.y);
    return;
  }
  if (o.tgt >= 0) { const q = mark(state, o.tgt); if (!q || q.air) { done(sq, false); return; } }   // what it was after has landed or gone down
  const d = dist(sq, o.gx, o.gy);
  if (d < 4 && ++sq.wait > AIR.loiter * TICK_RATE) { done(sq, false); return; }
  if (d < 2.2) fly(state, sq, sq.x + sq.fx - sq.fy, sq.y + sq.fy + sq.fx); else fly(state, sq, o.gx, o.gy);   // round in a circle
}

// ------------------------------------------------------------ fire from below
// The hostile plane in the air nearest (x, y) within r, or null.
export function overhead(state, n, x, y, r) {
  let best = null, bd = r * r;
  for (const sq of state._air) {
    if (!sq._m.length || !hostile(state, n, sq.n)) continue;
    const d = (sq.x - x) * (sq.x - x) + (sq.y - y) * (sq.y - y);
    if (d < bd && sq._m[0].hp > 0) { bd = d; best = sq._m[0]; }
  }
  return best;
}
// One shot at a plane: `by` is a key of AIR.flak, and the hit takes that share of the plane's full health.
export function shootUp(state, n, by, x, y, t, hooks, more = {}) {
  const age = nationAge(state, n), role = by === 'patrol' ? 'patrol' : 'ranged', kind = PROJECTILE_BY_AGE.ranged[age], d = dist(t, x, y);
  state.projectiles.push({ id: state.nextId++, kind, n, role, x0: x, y0: y - (more.high || 0.35), tx: t.x, ty: t.y, t: 0, dur: Math.max(2, Math.round(d / PROJECTILE_SPEED[kind] * TICK_RATE)),
    tgt: t.id, b: -1, dmg: t.mhp * AIR.flak[by].hit, splash: 0, flak: 1 });
  hooks.event(state, { type: 'fire', n, role, kind, x, y: y - (more.high ? 1 : 0), tx: t.x, ty: t.y, age, up: true, ...(more.tower ? { tower: true } : {}) });
}
