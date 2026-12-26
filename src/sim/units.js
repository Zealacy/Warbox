// Squads and soldiers: formations, movement, targeting, combat, projectiles, routing.
// Deterministic: only + - * / sqrt floor min max, iteration in array order, randomness from state.rng.
import { ROLES, COUNTER, AGES, TICK_RATE, DT, TERRAIN_SPEED, TERRAIN_DEFENCE, HILL_RANGE_BONUS, T,
  PROJECTILE_SPEED, PROJECTILE_BY_AGE, DAMAGE_JITTER, LEASH, ROUT_AT, ROUT_SPEED, REFORM_TIME, FORT, KEEP, BANDITS, PATHING, NATION_SLOTS, BOATS, SHIPS, BLOCKADE } from '../config.js';
import { next } from '../core/rng.js';
import { DOCTRINE, AIR } from '../config.js';
import { hasDoc, militiaHp, squadSize, moveMult, perk } from './ages.js';

const CELL = 2;
// bandits guard their own camp and ignore anyone outside it, unless that someone just hit them
function inCamp(state, sq, t, extra) {
  if (sq.camp < 0) return true;
  const angry = sq.hitAt !== undefined && state.tick - sq.hitAt < BANDITS.angryFor * TICK_RATE;
  const r = (angry ? BANDITS.angryGuard : BANDITS.guard) + extra;
  const M = state.map.regions[sq.camp], dx = t.x - M.cx, dy = t.y - M.cy;
  return dx * dx + dy * dy <= r * r;
}

export function hostile(state, a, b) {
  if (a === b) return false;
  if (a === 0 || b === 0) return true;                       // bandits fight everyone
  const A = state.nations[a], B = state.nations[b];
  if (!A || !B) return false;
  if (A.team === B.team) return false;
  return atWar(state, a, b);
}

// Whether nations a and b are at war.
export const atWar = (state, a, b) => state.war[a * NATION_SLOTS + b] === 1;

export function nationAge(state, n) { const N = state.nations[n]; return N ? N.age : 0; }
export function statMult(state, n) { return AGES[nationAge(state, n)].stat; }

export function unitHp(state, n, role, militia) {
  let hp = ROLES[role].hp * statMult(state, n);
  if (role === 'shock' && hasDoc(state, n, 'blitz')) hp *= DOCTRINE.blitz.hp;
  if (militia) hp *= militiaHp(state, n);
  if (n === 0) hp *= 0.85;   // bandits are rabble
  return hp;
}

function tileAt(state, x, y) { const m = state.map; return m.tiles[Math.floor(y) * m.w + Math.floor(x)]; }
export function passableAt(state, x, y) {
  const m = state.map; if (x < 0 || y < 0 || x >= m.w || y >= m.h) return false;
  return m.cost[Math.floor(y) * m.w + Math.floor(x)] > 0;
}

// ------------------------------------------------------------ creation
export function spawnSquad(state, n, role, x, y, opts = {}) {
  const R = ROLES[role];
  const sq = {
    id: state.nextId++, n, role, x, y, px: x, py: y, fx: opts.fx ?? 1, fy: opts.fy ?? 0,
    order: { kind: 'idle', gx: x, gy: y, goal: -1, attack: true, fx: opts.fx ?? 1, fy: opts.fy ?? 0 },
    st: 'idle', stT: 0, size: opts.size ?? squadSize(state, n, role), home: opts.home ?? -1, engT: (state.nextId % 4), pend: null, still: 0,
    ...(R.ship ? { ship: 1, hurtT: -999 } : {}), ...(R.air ? { air: 1, slot: opts.slot ?? 0, arm: 0, shot: false, up: 0, wait: 0 } : {}), seen: -999, hitT: -999, fT: 0, calm: 0, foe: -1, militia: !!opts.militia, bandit: !!opts.bandit, camp: opts.camp ?? -1, idleT: 0, reinT: 0, _m: [],
  };
  state.squads.push(sq);
  const count = opts.count ?? sq.size;
  for (let k = 0; k < count; k++) addSoldier(state, sq, k);
  placeAtSlots(state, sq);
  return sq;
}

export function addSoldier(state, sq, slot) {
  const hp = unitHp(state, sq.n, sq.role, sq.militia);
  const s = { id: state.nextId++, sq: sq.id, n: sq.n, role: sq.role, slot, x: sq.x, y: sq.y, px: sq.x, py: sq.y,
    hp, mhp: hp, cd: Math.floor(next(state.rng) * 10), tgt: -1, acq: slot % 6, face: sq.fx < 0 ? -1 : 1, mv: 0, chg: 0, atk: 0, hit: 0,
    ms: 0, stk: 0, prg: 0, det: 0, stc: 0, gh: 0, ...(sq.ship ? { ab: 1 } : {}) };   // ab: afloat; ms: 0 standing, 1 marching, 2 fighting; stk/prg/det/stc/gh: stuck detection
  state.soldiers.push(s);
  sq._m.push(s);
  return s;
}

function slotPos(sq, slot) {
  const R = ROLES[sq.role], cols = Math.min(R.cols, sq.size), rows = Math.ceil(sq.size / cols);
  const col = slot % cols, row = Math.floor(slot / cols);
  const ox = (col - (cols - 1) / 2) * R.spacing, oy = (row - (rows - 1) / 2) * R.spacing;
  // facing f, right vector r = (-fy, fx); rows trail behind the front
  return { x: sq.x + -sq.fy * ox - sq.fx * oy, y: sq.y + sq.fx * ox - sq.fy * oy };
}

// Where a soldier's slot really is: pulled in towards the squad's centre whenever rock or water would cut it off,
// so every slot can be walked to in a straight line from the centre.
function slotPoint(state, sq, slot) {
  const p = slotPos(sq, slot), P = state.path;
  if (P.clearLine(sq.x, sq.y, p.x, p.y)) return p;
  for (let f = 0.7; f > 0.1; f -= 0.3) {
    const x = sq.x + (p.x - sq.x) * f, y = sq.y + (p.y - sq.y) * f;
    if (P.clearLine(sq.x, sq.y, x, y)) return { x, y };
  }
  return { x: sq.x, y: sq.y };
}

function placeAtSlots(state, sq) {
  for (const s of sq._m) {
    let p = slotPos(sq, s.slot);
    if (!passableAt(state, p.x, p.y)) p = { x: sq.x, y: sq.y };
    s.x = s.px = p.x; s.y = s.py = p.y;
  }
}

// ------------------------------------------------------------ orders
const ROW_OF = { line: 0, shock: 0, ranged: 1, siege: 2 };

// Orders a group of squads to a point. Several squads form one army block:
// line in front, ranged behind, siege at the back, shock on the flanks.
// Every squad goes: on foot, by sea, or (when it cannot get there at all) to the nearest ground it can reach.
// A routing squad remembers the order and follows it once it has rallied. Returns how many squads cannot get there.
export function orderSquads(state, squads, x, y, mode) {
  if (!squads.length) return 0;
  if (mode === 'hold') {
    for (const sq of squads) { sq.pend = null; sq.order = { kind: 'idle', gx: sq.x, gy: sq.y, goal: -1, attack: true, fx: sq.fx, fy: sq.fy }; if (sq.st !== 'rout' && sq.st !== 'reform') sq.st = 'idle'; }
    return 0;
  }
  const P = state.path, w = state.map.w;
  let cx = 0, cy = 0; for (const sq of squads) { cx += sq.x; cy += sq.y; } cx /= squads.length; cy /= squads.length;
  let dx = x - cx, dy = y - cy, d = Math.sqrt(dx * dx + dy * dy);
  if (d < 0.5) { dx = squads[0].fx; dy = squads[0].fy; d = 1; }
  const fx = dx / d, fy = dy / d, rx = -fy, ry = fx;
  const rows = [[], [], []], flanks = [];
  for (const sq of squads) (sq.role === 'shock' && squads.length > 1 ? flanks : rows[ROW_OF[sq.role]]).push(sq);
  const width = sq => Math.min(ROLES[sq.role].cols, sq.size) * ROLES[sq.role].spacing + 0.8;
  const depth = sq => Math.ceil(sq.size / Math.min(ROLES[sq.role].cols, sq.size)) * ROLES[sq.role].spacing + 0.8;
  const goals = new Map();
  let back = 0, frontWidth = 0;
  rows.forEach((row, ri) => {
    if (!row.length) return;
    const total = row.reduce((a, s) => a + width(s), 0);
    if (ri === 0) frontWidth = total;
    let off = -total / 2;
    const rowDepth = Math.max(...row.map(depth));
    for (const sq of row) { const wdt = width(sq); goals.set(sq, [off + wdt / 2, back + rowDepth / 2 - (ri === 0 ? rowDepth / 2 : 0)]); off += wdt; }
    back += rowDepth;
  });
  let fl = frontWidth / 2 + 0.6, fr = -frontWidth / 2 - 0.6;
  flanks.forEach((sq, k) => {
    const wdt = width(sq);
    if (k % 2 === 0) { goals.set(sq, [fl + wdt / 2, 0]); fl += wdt; } else { goals.set(sq, [fr - wdt / 2, 0]); fr -= wdt; }
  });
  const aim = P.nearestPassable(x, y);   // the ground the order points at
  if (aim < 0) return 0;
  const center = squads.length > 1 ? aim : -1;
  let pace = Infinity; for (const sq of squads) pace = Math.min(pace, ROLES[sq.role].speed);
  // the army marches as a block: the front-centre squad leads, the others keep their place around it
  const grp = squads.length > 1 ? squads.filter(q => q.st !== 'rout').sort((a, b) => lead(goals.get(a)) - lead(goals.get(b)) || a.id - b.id).map(q => q.id) : null;
  const gid = grp ? state.nextId++ : 0;
  let cut = 0;
  for (const sq of squads) {
    const [ox, oy] = goals.get(sq);
    const spot = freeSpot(state, sq, squads, x + rx * ox - fx * oy, y + ry * ox - fy * oy, rx, ry, fx, fy);
    let gx = spot.x, gy = spot.y, goal = P.nearestPassable(gx, gy);
    if (goal < 0) continue;
    // every place in the block is on the same ground as the point ordered: one across water or behind a ridge from it
    // (the wide flank of a big army on a small island) is pulled in towards that point
    if (!P.same(goal, aim)) {
      goal = aim; gx = (aim % w) + 0.5; gy = Math.floor(aim / w) + 0.5;
      for (let k = 1; k < 8; k++) {
        const t = 1 - k / 8, qx = x + (spot.x - x) * t, qy = y + (spot.y - y) * t, i = P.tileAt(qx, qy);
        if (P.same(i, aim)) { goal = i; gx = qx; gy = qy; break; }
      }
    }
    const px = passableAt(state, gx, gy) ? gx : (goal % w) + 0.5, py = passableAt(state, gx, gy) ? gy : Math.floor(goal / w) + 0.5;
    if (sq.st === 'rout') { sq.pend = { x: px, y: py, mode }; continue; }   // running: it comes once it has rallied
    sq.pend = null; sq.idleT = 0;
    // by sea: a squad already afloat sails on; one ashore marches to a harbour when it cannot walk there or sailing is much faster
    if (sq.ab) {
      const F = P.seaField(aim);
      if (P.distAt(F, sq.x, sq.y) < 0) { cut++; continue; }   // no beach on this water leads there: the boat waits
      sq.order = { kind: 'move', gx: px, gy: py, goal, attack: mode !== 'move', fx, fy, route: -1, rx: x, ry: y, pace: 0, gid: 0, grp: null, ox, oy,
        sea: { leg: 1, goal: aim, gx: px, gy: py, fgoal: goal } };
      sq.st = 'sail';
      continue;
    }
    const plan = seaPlan(state, sq, aim);
    if (plan) {
      sq.order = { kind: 'move', gx: (plan.pier % w) + 0.5, gy: Math.floor(plan.pier / w) + 0.5, goal: plan.pier, attack: mode !== 'move', fx, fy, route: -1, rx: x, ry: y,
        pace: 0, gid: 0, grp: null, ox, oy, sea: { leg: 0, h: plan.h, dock: plan.dock, goal: aim, gx: px, gy: py, fgoal: goal } };
      if (sq.st !== 'reform') sq.st = 'move';
      continue;
    }
    if (!P.same(standTile(P, sq), aim)) {
      // no way there at all (no harbour, no sea route): go to the ground nearest its place and wait there
      cut++;
      const near = nearestOnGround(state, sq, px, py);
      if (near < 0) continue;
      sq.order = { kind: 'move', gx: (near % w) + 0.5, gy: Math.floor(near / w) + 0.5, goal: near, attack: mode !== 'move', fx, fy, route: -1, rx: x, ry: y,
        pace: 0, gid: 0, grp: null, ox, oy };
      if (sq.st !== 'reform') sq.st = 'move';
      continue;
    }
    // a group shares one route (so an army never splits around a mountain) and marches at its slowest pace
    sq.order = { kind: 'move', gx: px, gy: py, goal, attack: mode !== 'move', fx, fy, route: center, rx: x, ry: y, pace: squads.length > 1 ? pace : 0,
      gid, grp, ox, oy };
    if (sq.st !== 'reform') sq.st = 'move';
  }
  return cut;
}

// The open tile a squad (or anything at x, y) stands on: its own, or the nearest open one if it is on rock or water.
function standTile(P, o) { const i = P.tileAt(o.x, o.y); return i >= 0 && P.passable(i) ? i : P.nearestPassable(o.x, o.y); }

// The open tile nearest (x, y) on the ground a squad stands on: where it goes when it cannot get to (x, y) at all.
function nearestOnGround(state, sq, x, y) {
  const P = state.path, w = state.map.w, n = w * state.map.h, at = standTile(P, sq);
  let best = -1, bd = Infinity;
  for (let i = 0; i < n; i++) {
    if (!P.same(i, at)) continue;
    const ex = (i % w) + 0.5 - x, ey = (i - (i % w)) / w + 0.5 - y, e = ex * ex + ey * ey;
    if (e < bd) { bd = e; best = i; }
  }
  return best;
}

// Whether a squad should go by sea to reach a goal tile, and from which of its nation's harbours. Null: walk (or no way
// at all). Sailing wins when the goal cannot be walked to, or when marching to a harbour, sailing and landing costs
// under BOATS.preferSea of the walk. A squad on ground with none of its nation's harbours (an island taken without
// one) is fetched off the beach instead, if the nation has a harbour anywhere: { h: -1 }.
export function seaPlan(state, sq, goal) {
  if (goal < 0) return null;
  const P = state.path, m = state.map, at = standTile(P, sq);
  let harbours = null;
  for (const R of state.regions) if (R.owner === sq.n && R.buildings.includes('harbour') && m.regions[R.id].dock >= 0) (harbours || (harbours = [])).push(R.id);
  if (!harbours) return null;
  const walkable = P.same(at, goal);
  const F = P.seaField(goal), walk = walkable ? P.distAt(F, sq.x, sq.y) : -1;   // a sea field's land part is the walking distance
  let best = null, bc = Infinity;
  for (const id of harbours) {
    const M = m.regions[id];
    if (!P.same(M.pier, at)) continue;
    const sail = P.distTile(F, M.dock);
    if (sail < 0) continue;
    const toPier = P.distAt(P.field(M.pier), sq.x, sq.y);
    if (toPier < 0) continue;
    const c = toPier + (BOATS.boardCost >> 1) + sail + (blockaded(state, state.regions[id]) ? BLOCKADE.detour : 0);
    if (c < bc) { bc = c; best = { h: id, pier: M.pier, dock: M.dock, cost: c }; }
  }
  if (!best && !walkable) return beachPlan(state, sq, F);
  if (!best || (walk >= 0 && bc >= walk * BOATS.preferSea)) return null;
  return best;
}

// The beach where boats should fetch a squad: a shore tile on its ground beside water with a sea route to the goal,
// cheapest by the straight walk there plus the sail on. Null when there is none.
function beachPlan(state, sq, F) {
  const P = state.path, m = state.map, w = m.w, n = w * m.h, at = standTile(P, sq);
  let best = null, bc = Infinity;
  const consider = (i, j) => {
    if (!m.sea[j]) return;
    const sail = P.distTile(F, j); if (sail < 0) return;
    const ex = (i % w) + 0.5 - sq.x, ey = (i - (i % w)) / w + 0.5 - sq.y, c = Math.sqrt(ex * ex + ey * ey) * 10 + sail;
    if (c < bc) { bc = c; best = { h: -1, pier: i, dock: j, cost: c }; }
  };
  for (let i = 0; i < n; i++) {
    if (!P.same(i, at)) continue;
    const x = i % w;
    if (x > 0) consider(i, i - 1);
    if (x < w - 1) consider(i, i + 1);
    if (i >= w) consider(i, i - w);
    if (i < n - w) consider(i, i + w);
  }
  return best;
}

// Whether nation n can get a squad standing at (x, y) to the goal tile at all, on foot or by sea.
export function canGetTo(state, n, x, y, goal) {
  if (goal < 0) return false;
  if (state.path.same(standTile(state.path, { x, y }), goal)) return true;
  return !!seaPlan(state, { n, x, y }, goal);
}

// Whether warships at war with nation n keep it from using this region's harbour (see tickBlockades in ships.js).
export const blockaded = (state, R, n = R.owner) => !!(R.blk && R.blk.on && hostile(state, R.blk.by, n));

// How central a squad's place in the army block is (lower leads): front row first, then nearest the middle.
const lead = ([ox, oy]) => (oy > 0.5 ? 1000 : 0) + (ox < 0 ? -ox : ox);

// Where a squad marching with its army should be: its place in the block around the lead squad, turned to the
// way the leader faces. Null when it leads, has no army, or the ground there is not open (a pass, a ford):
// then it falls into column along the route and re-forms once there is room again.
function blockPlace(state, sq) {
  const o = sq.order, P = state.path;
  if (!o.grp || o.route < 0) return null;
  let L = null;
  for (const id of o.grp) { const q = state._sq.get(id); if (q && q.order.gid === o.gid && q.order.route >= 0 && q.st === 'move') { L = q; break; } }
  if (!L || L === sq) return null;
  const dx = o.ox - L.order.ox, dy = o.oy - L.order.oy, rx = -L.fy, ry = L.fx;
  const x = L.x + rx * dx - L.fx * dy, y = L.y + ry * dx - L.fy * dy;
  if (!P.open(x, y) || !P.clearWide(L.x, L.y, x, y, 0.4)) return null;
  return { x, y, L };
}

// True when this squad leads an army block and most of the others are well out of their places.
function blockBehind(state, sq) {
  const o = sq.order; let n = 0, out = 0;
  for (const id of o.grp) {
    const q = state._sq.get(id);
    if (!q || q === sq || q.order.gid !== o.gid || q.st !== 'move') continue;
    const p = blockPlace(state, q); if (!p) continue;
    if (p.L !== sq) return false;
    n++; const dx = p.x - q.x, dy = p.y - q.y; if (dx * dx + dy * dy > PATHING.blockLag * PATHING.blockLag) out++;
  }
  return out * 2 > n && n > 0;
}

// A spot near (x, y) that no other friendly squad holds or is heading to, so squads sent to one place spread out
// instead of crowding the same ground. Tries sideways first, then further back.
const SPOT_TRIES = [[1, 0], [-1, 0], [2, 0], [-2, 0], [0, 1], [1, 1], [-1, 1], [0, 2], [3, 0], [-3, 0], [2, 1], [-2, 1]];
function freeSpot(state, sq, group, x, y, rx, ry, fx, fy) {
  const gap = PATHING.goalSpacing, P = state.path;
  const taken = (px, py) => {
    for (const o of state.squads) {
      if (o.n !== sq.n || o === sq || o.militia || o.air || o.st === 'rout' || group.includes(o)) continue;
      const m = o.order.kind === 'move', sea = m && o.order.sea;   // a squad bound for a harbour is really headed past it
      const ox = (m ? (sea ? sea.gx : o.order.gx) : o.x) - px, oy = (m ? (sea ? sea.gy : o.order.gy) : o.y) - py;
      if (ox * ox + oy * oy < gap * gap) return true;
    }
    return false;
  };
  if (!taken(x, y)) return { x, y };
  for (const [a, b] of SPOT_TRIES) {
    const px = x + (rx * a - fx * b) * gap, py = y + (ry * a - fy * b) * gap;
    if (P.open(px, py) && P.clearLine(x, y, px, py) && !taken(px, py)) return { x: px, y: py };
  }
  return { x, y };
}

// ------------------------------------------------------------ spatial hash
export function buildGrid(state) {
  const m = state.map, gw = Math.ceil(m.w / CELL), gh = Math.ceil(m.h / CELL);
  let g = state._grid;
  if (!g || g.gw !== gw || g.gh !== gh) { g = { gw, gh, cells: Array.from({ length: gw * gh }, () => []), mask: new Int32Array(gw * gh) }; state._grid = g; }
  for (const c of g.cells) c.length = 0;
  g.mask.fill(0);
  for (const s of state.soldiers) {
    if (s.hp <= 0 || ROLES[s.role].air) continue;   // planes are nothing to anyone on the ground (planes.js)
    const cx = Math.min(gw - 1, Math.max(0, Math.floor(s.x / CELL))), cy = Math.min(gh - 1, Math.max(0, Math.floor(s.y / CELL)));
    g.cells[cy * gw + cx].push(s); g.mask[cy * gw + cx] |= 1 << s.n;   // which nations have soldiers in each cell
  }
}

// The nations hostile to n, as bits, so searches for enemies skip cells that hold only friends.
export function foesOf(state, n) {
  let m = 0; for (let b = 0; b < state.nations.length; b++) if (hostile(state, n, b)) m |= 1 << b;
  return m;
}

// Nearest hostile soldier within r of (x, y); counters make preferred targets look closer.
// With `from`, a target that can be walked to in a straight line from that soldier beats one that cannot
// (a melee soldier picks the enemy on its own bank before the one across the river).
export function nearestHostile(state, n, x, y, r, role, from) {
  const g = state._grid, pref = role ? COUNTER[role] : null, P = state.path;
  const x0 = Math.max(0, Math.floor((x - r) / CELL)), x1 = Math.min(g.gw - 1, Math.floor((x + r) / CELL));
  const y0 = Math.max(0, Math.floor((y - r) / CELL)), y1 = Math.min(g.gh - 1, Math.floor((y + r) / CELL));
  let best = null, bs = Infinity, seen = null, ss = Infinity; const r2 = r * r, foes = foesOf(state, n);
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
    if (!(g.mask[cy * g.gw + cx] & foes)) continue;
    for (const s of g.cells[cy * g.gw + cx]) {
      if (s.hp <= 0 || !hostile(state, n, s.n) || (from && s.ab)) continue;   // swords cannot reach a boat
      const dx = s.x - x, dy = s.y - y, d2 = dx * dx + dy * dy;
      if (d2 > r2) continue;
      let score = d2;
      if (pref) { const p = 1 + (pref[s.role] - 1) * 0.45; score = d2 / (p > 0.3 ? p * p : 0.09); }
      if (score < bs || (score === bs && s.id < best.id)) { bs = score; best = s; }
      if (from && (score < ss || (score === ss && s.id < seen.id)) && P.clearLine(from.x, from.y, s.x, s.y)) { ss = score; seen = s; }
    }
  }
  return seen || best;
}

// Up to k hostile soldiers within r of (x, y), nearest first.
function hostilesNear(state, n, x, y, r, k, ashore) {
  const g = state._grid, out = [];
  const x0 = Math.max(0, Math.floor((x - r) / CELL)), x1 = Math.min(g.gw - 1, Math.floor((x + r) / CELL));
  const y0 = Math.max(0, Math.floor((y - r) / CELL)), y1 = Math.min(g.gh - 1, Math.floor((y + r) / CELL));
  const r2 = r * r, foes = foesOf(state, n);
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
    if (!(g.mask[cy * g.gw + cx] & foes)) continue;
    for (const s of g.cells[cy * g.gw + cx]) {
      if (s.hp <= 0 || !hostile(state, n, s.n) || (ashore && s.ab)) continue;
      const dx = s.x - x, dy = s.y - y, d2 = dx * dx + dy * dy;
      if (d2 > r2) continue;
      // keep the k best in order (k is tiny)
      let i = out.length;
      while (i > 0 && (out[i - 1].d2 > d2 || (out[i - 1].d2 === d2 && out[i - 1].s.id > s.id))) i--;
      if (i < k) { out.splice(i, 0, { d2, s }); if (out.length > k) out.pop(); }
    }
  }
  return out;
}

// Can this squad get at (x, y)? A straight walk, or a path through the local field around it that is not
// much longer than the straight line. Squads never stop to fight what they cannot reach.
function canReach(state, sq, x, y, straight) {
  const P = state.path;
  if (P.clearLine(sq.x, sq.y, x, y)) return true;
  const f = P.local(P.tileAt(x, y), state.tick);
  if (!f) return false;
  const d = P.distAt(f, sq.x, sq.y);
  return d >= 0 && d <= (straight * 1.8 + 3) * 10;
}

// The enemy soldier this squad should engage: shooters take anything within range; everyone else only
// what they can reach.
function engageable(state, sq, r) {
  const R = ROLES[sq.role], shoot = R.range * 0.95;
  for (const { d2, s } of hostilesNear(state, sq.n, sq.x, sq.y, r, 4, shoot <= 0)) {
    if (sq.bandit && !inCamp(state, sq, s, 0)) continue;
    if (shoot > 0 && d2 <= shoot * shoot) return s;
    if (canReach(state, sq, s.x, s.y, Math.sqrt(d2))) return s;
  }
  return null;
}

// Calls fn(s) for each living soldier within r of (x, y) whose nation is in the bit mask `nations`.
export function eachNear(state, x, y, r, nations, fn) {
  const g = state._grid || (buildGrid(state), state._grid);
  const x0 = Math.max(0, Math.floor((x - r) / CELL)), x1 = Math.min(g.gw - 1, Math.floor((x + r) / CELL));
  const y0 = Math.max(0, Math.floor((y - r) / CELL)), y1 = Math.min(g.gh - 1, Math.floor((y + r) / CELL));
  const r2 = r * r;
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
    const c = cy * g.gw + cx;
    if (!(g.mask[c] & nations)) continue;
    for (const s of g.cells[c]) {
      const dx = s.x - x, dy = s.y - y;
      if ((nations >> s.n) & 1 && s.hp > 0 && dx * dx + dy * dy <= r2) fn(s);
    }
  }
}

export function countNear(state, x, y, r, pred) {
  const g = state._grid;
  const x0 = Math.max(0, Math.floor((x - r) / CELL)), x1 = Math.min(g.gw - 1, Math.floor((x + r) / CELL));
  const y0 = Math.max(0, Math.floor((y - r) / CELL)), y1 = Math.min(g.gh - 1, Math.floor((y + r) / CELL));
  let c = 0; const r2 = r * r;
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) for (const s of g.cells[cy * g.gw + cx]) {
    const dx = s.x - x, dy = s.y - y;
    if (s.hp > 0 && dx * dx + dy * dy <= r2 && pred(s)) c++;
  }
  return c;
}

// ------------------------------------------------------------ movement helpers
// Step along (ux, uy) by `step`, sliding along walls instead of stopping at them.
function slide(state, o, ux, uy, step) {
  const nx = o.x + ux * step, ny = o.y + uy * step, P = state.path;
  if (P.open(nx, ny)) { o.x = nx; o.y = ny; return step; }
  if (ux * ux > 1e-6 && P.open(nx, o.y)) { o.x = nx; return step * (ux < 0 ? -ux : ux); }
  if (uy * uy > 1e-6 && P.open(o.x, ny)) { o.y = ny; return step * (uy < 0 ? -uy : uy); }
  return 0;
}

function moveToward(state, o, tx, ty, maxStep) {
  const dx = tx - o.x, dy = ty - o.y, d = Math.sqrt(dx * dx + dy * dy);
  if (d < 1e-6) return 0;
  const moved = slide(state, o, dx / d, dy / d, d < maxStep ? d : maxStep);
  if (dx > 0.02) o.face = 1; else if (dx < -0.02) o.face = -1;
  return moved;
}

function squadSpeed(state, sq) {
  const r = state.map.region[Math.floor(sq.y) * state.map.w + Math.floor(sq.x)];
  return ROLES[sq.role].speed * moveMult(state, sq.n, sq.n > 0 && r >= 0 && state.regions[r].owner === sq.n);
}

// Where a soldier should walk next to reach (gx, gy). Straight there when nothing is in the way; otherwise via
// (vx, vy), which is the squad's centre or the enemy it chases, following the furthest visible point of a local path.
// `fallback` is the squad's own route, for a soldier left too far behind for a local path. Null: no way known.
function wayTo(state, s, gx, gy, vx, vy, fallback) {
  const P = state.path;
  if (P.clearLine(s.x, s.y, gx, gy)) return { x: gx, y: gy };
  const vt = P.tileAt(vx, vy);
  if (vt === P.tileAt(s.x, s.y) || ((vx !== gx || vy !== gy) && P.clearLine(s.x, s.y, vx, vy))) return { x: vx, y: vy };
  const f = P.local(vt, state.tick);
  if (f) { const wp = P.waypoint(f, s.x, s.y, 6, 0); if (wp) return wp; }
  if (fallback) { const wp = P.waypoint(fallback, s.x, s.y, 6, 0); if (wp) return wp; }
  return null;
}

// How firmly a soldier holds its ground when bodies overlap: standing troops step aside for marching ones,
// and both make room around fighters.
const FIRM = [1, 2, 3];
// No other soldier further away than this matters to a walking one: overlaps are under 1 tile, and troops in the
// way count up to 1.4 tiles ahead and 1.22 to the side (so under 1.86 tiles, squared 3.45).
const REACH2 = 3.5;

// Step towards (tx, ty), bending around troops in the way and keeping clear of overlapping ones. Soldiers that
// meet head on both keep to their right. A soldier that has not got anywhere for a while sidesteps briefly.
function walk(state, s, tx, ty, step, g) {
  const dx = tx - s.x, dy = ty - s.y, d = Math.sqrt(dx * dx + dy * dy);
  const R = ROLES[s.role], look = 1.4;
  let ux = 0, uy = 0; if (d > 1e-6) { ux = dx / d; uy = dy / d; }
  const rx = -uy, ry = ux;
  let ax = 0, ay = 0, pushX = 0, pushY = 0;
  const cx = Math.min(g.gw - 1, Math.max(0, Math.floor(s.x / CELL))), cy = Math.min(g.gh - 1, Math.max(0, Math.floor(s.y / CELL)));
  for (let yy = cy - 1; yy <= cy + 1; yy++) {
    if (yy < 0 || yy >= g.gh) continue;
    for (let xx = cx - 1; xx <= cx + 1; xx++) {
      if (xx < 0 || xx >= g.gw) continue;
      for (const o of g.cells[yy * g.gw + xx]) {
        const ox = o.x - s.x, oy = o.y - s.y, d2 = ox * ox + oy * oy;
        if (d2 >= REACH2 || o === s || o.hp <= 0 || o.ab) continue;
        const room = R.radius + ROLES[o.role].radius;
        // separation: overlapping bodies push apart; the firmer one gives less ground. A marching soldier is not held
        // back by standing friendly troops of other squads (they step aside for it), and one that has been held up
        // for a while slips through friendly troops altogether until it is free.
        const min = room * 0.85, friend = o.sq !== s.sq && !hostile(state, s.n, o.n);
        if (d2 < min * min && !(friend && ((s.ms === 1 && o.ms === 0) || s.gh > 0))) {
          if (d2 < 1e-8) pushX += s.id < o.id ? 0.05 : -0.05;
          else {
            const od = Math.sqrt(d2), fs = FIRM[s.ms], fo = FIRM[o.ms], ov = (min - od) * fo / (fs + fo);
            pushX -= ox / od * ov; pushY -= oy / od * ov;
          }
        }
        // avoidance: bend around friendly troops from other squads that stand in the way
        if (d > 1e-6 && o.sq !== s.sq && !hostile(state, s.n, o.n)) {
          const ahead = ox * ux + oy * uy;
          if (ahead > 0 && ahead < look) {
            const side = ox * rx + oy * ry, wide = room + 0.12, as = side < 0 ? -side : side;
            if (as < wide) {
              const k = (1 - ahead / look) * (1 - as / wide);
              const dir = side > 0.05 ? -1 : 1;   // away from it; dead ahead: keep right
              ax += rx * dir * k; ay += ry * dir * k;
            }
          }
        }
      }
    }
  }
  let moved = 0;
  const before = s.x * ux + s.y * uy;
  if (step > 0 && d > 1e-6) {
    let mx = ux + ax * PATHING.avoid, my = uy + ay * PATHING.avoid;
    if (s.gh > 0) { s.gh--; mx = ux; my = uy; }   // slipping through: straight along the path
    else if (s.det > 0) {
      // sidestep, to the side that has open ground (rock or water on the usual side: the other)
      s.det--; let dir = (s.id & 1) ? 1 : -1;
      if (!state.path.open(s.x + rx * dir * 0.6, s.y + ry * dir * 0.6)) dir = -dir;
      mx += rx * dir * 1.2; my += ry * dir * 1.2;
    }
    const ml = Math.sqrt(mx * mx + my * my) || 1;
    moved = slide(state, s, mx / ml, my / ml, d < step ? d : step);
    if (moved === 0) moved = slide(state, s, ux, uy, d < step ? d : step);   // steering pushed into a wall
    if (dx > 0.02) s.face = 1; else if (dx < -0.02) s.face = -1;
  }
  if (pushX || pushY) {
    const px = pushX * 0.6, py = pushY * 0.6, pl = Math.sqrt(px * px + py * py);
    slide(state, s, px / pl, py / pl, pl);
  }
  if (step > 0 && d > 1e-6) {
    // stuck detection: forward progress over the last second, after any shoving by the troops around it
    s.prg = Math.round((s.prg + (s.x * ux + s.y * uy - before)) * 1000) / 1000;
    if (++s.stk >= PATHING.stuckAfter * TICK_RATE) {
      if (s.prg < step * s.stk * 0.2 && d > 0.8) {
        // held up: sidestep; held up again straight after a sidestep: slip through other troops for a while
        if ((s.stc = (s.stc | 0) + 1) >= 2) { s.gh = Math.round(PATHING.slip * TICK_RATE); s.stc = 0; }
        else s.det = Math.round(PATHING.detour * TICK_RATE);
      } else s.stc = 0;
      s.stk = 0; s.prg = 0;
    }
  } else { s.stk = 0; s.prg = 0; s.det = 0; s.stc = 0; s.gh = 0; }
  return moved;
}

// ------------------------------------------------------------ squad update
export function updateSquads(state, hooks) {
  const P = state.path, w = state.map.w;
  for (const sq of state.squads) {
    sq.px = sq.x; sq.py = sq.y; sq._f = null;
    if (sq.ship || sq.air) continue;   // see ships.js and planes.js
    const alive = sq._m.length;
    if (!alive) continue;
    if (!sq.ab && !P.open(sq.x, sq.y)) {   // a squad centre on rock or water moves to the nearest open ground
      const i = P.nearestPassable(sq.x, sq.y);
      if (i >= 0) { sq.x = sq.px = (i % w) + 0.5; sq.y = sq.py = (i - (i % w)) / w + 0.5; }
    }
    if (--sq.engT <= 0) {
      sq.engT = 4;
      if (sq.st !== 'rout' && sq.st !== 'reform' && !sq.ab) {
        const R = ROLES[sq.role];
        const forced = sq.order.kind === 'move' && !sq.order.attack;
        // a squad that gave up a fight it could not get at only answers enemies right on top of it for a while
        const calm = state.tick < (sq.calm || 0);
        let foe = forced ? null : engageable(state, sq, calm ? Math.min(R.engage, R.range > 0 ? R.range * 0.95 : 2.5) : R.engage + (sq.bandit ? 2 : 0));
        // squads support each other: if a friendly squad nearby is trading blows, join in from further away
        // (not one that is merely in fight mode: two squads backing each other up could stand still for ever)
        if (!foe && !forced && !sq.bandit && !calm) {
          for (const o of state.squads) {
            if (o === sq || o.n !== sq.n || o.ship || o.st !== 'fight' || state.tick - (o.hitT ?? -999) > 40) continue;
            const ox = o.x - sq.x, oy = o.y - sq.y;
            if (ox * ox + oy * oy > 100) continue;
            foe = engageable(state, sq, R.engage + 6); break;
          }
        }
        let target = foe;
        if (!target && !forced && !sq.bandit && !calm) {
          const b = hooks.structureTarget(state, sq);
          if (b && canReach(state, sq, b.x, b.y, Math.sqrt((b.x - sq.x) * (b.x - sq.x) + (b.y - sq.y) * (b.y - sq.y)))) target = b;
        }
        if (target) { sq.seen = state.tick; sq.foe = target.id ?? -1; if (sq.st !== 'fight') { sq.st = 'fight'; sq.fT = state.tick; } }
        else if (sq.st === 'fight' && state.tick - sq.seen > 30) sq.st = sq.order.kind === 'move' ? 'move' : 'idle';
        // never stand in a fight for ever without landing a blow: give it up and carry on with the order
        if (sq.st === 'fight' && state.tick - Math.max(sq.hitT ?? -999, sq.fT || 0) > PATHING.giveUp * TICK_RATE) {
          sq.st = sq.order.kind === 'move' ? 'move' : 'idle'; sq.calm = state.tick + Math.round(PATHING.calm * TICK_RATE); sq.foe = -1;
        }
        // break and run when beaten
        if (sq.st === 'fight' && !sq.militia && !sq.bandit && alive / sq.size < ROUT_AT) {
          const mine = countNear(state, sq.x, sq.y, 7, s => s.n === sq.n || !hostile(state, sq.n, s.n));
          const theirs = countNear(state, sq.x, sq.y, 7, s => hostile(state, sq.n, s.n));
          if (theirs > mine * 1.2) {
            const home = hooks.retreatPoint(state, sq);
            if (home) {
              const goal = P.nearestPassable(home.x, home.y);
              sq.st = 'rout'; sq.order = { kind: 'move', gx: home.x, gy: home.y, goal, attack: false, fx: sq.fx, fy: sq.fy };
              hooks.event(state, { type: 'rout', n: sq.n, sq: sq.id, x: sq.x, y: sq.y });
            }
          }
        }
      }
    }
    if (sq.st === 'reform') { if (--sq.stT <= 0) sq.st = sq.order.kind === 'move' ? 'move' : 'idle'; continue; }   // rallied: carry on with any order
    if (sq.pend && sq.st !== 'rout') { const p = sq.pend; sq.pend = null; orderSquads(state, [sq], p.x, p.y, p.mode); }   // an order given while it ran
    if (sq.st === 'fight') {
      // the formation centre follows the fight so the squad re-forms where it stands (never onto rock or water)
      let cx = 0, cy = 0; for (const s of sq._m) { cx += s.x; cy += s.y; } cx /= alive; cy /= alive;
      let nx = sq.x + (cx - sq.x) * 0.08, ny = sq.y + (cy - sq.y) * 0.08;
      if (sq.bandit && sq.camp >= 0) {
        const M = state.map.regions[sq.camp], mx = nx - M.cx, my = ny - M.cy;
        if (mx * mx + my * my > 25) { nx += (M.cx - nx) * 0.05; ny += (M.cy - ny) * 0.05; }
      }
      if (P.open(nx, ny) && P.clearLine(sq.x, sq.y, nx, ny)) { sq.x = nx; sq.y = ny; }
      continue;
    }
    if (sq.st === 'board' || sq.st === 'sail' || sq.st === 'land') { seaTick(state, sq, hooks); continue; }
    if (sq.st === 'idle') {
      sq.idleT++; sq.wt = 0;
      // re-face the ordered direction once arrived
      sq.fx += (sq.order.fx - sq.fx) * 0.15; sq.fy += (sq.order.fy - sq.fy) * 0.15;
      const l = Math.sqrt(sq.fx * sq.fx + sq.fy * sq.fy) || 1; sq.fx /= l; sq.fy /= l;
      continue;
    }
    // moving or routing
    const o = sq.order;
    const dgx = o.gx - sq.x, dgy = o.gy - sq.y, dg = Math.sqrt(dgx * dgx + dgy * dgy);
    if (o.sea && o.sea.leg === 0 && dg < 0.6 && sq.st === 'move') { sq.st = 'board'; sq.stT = Math.round((o.sea.h >= 0 ? BOATS.board : BOATS.beach) * perk(state, sq.n, 'boatLoad') * TICK_RATE); continue; }
    if (dg < 0.35) {
      if (sq.st === 'rout') { sq.st = 'reform'; sq.stT = REFORM_TIME * TICK_RATE; hooks.event(state, { type: 'rally', n: sq.n, sq: sq.id, x: sq.x, y: sq.y }); }
      else sq.st = 'idle';
      sq.order = { ...o, kind: 'idle' }; sq.idleT = 0;
      continue;
    }
    let goalTile = o.goal;
    // an army shares one route until each squad nears its own spot or the army's (rear squads stop short of the front)
    // (or the route's end: an order into water ends the route on the shore, short of the point clicked)
    if (o.route >= 0) {
      const ex = sq.x - o.gx, ey = sq.y - o.gy, cx = sq.x - o.rx, cy = sq.y - o.ry;
      const ux = sq.x - (o.route % w) - 0.5, uy = sq.y - (o.route - (o.route % w)) / w - 0.5;
      if (ex * ex + ey * ey > 36 && cx * cx + cy * cy > 36 && ux * ux + uy * uy > 4) goalTile = o.route; else o.route = -1;
    }
    let tgt = null, place = goalTile === o.route ? blockPlace(state, sq) : null;
    if (place && !P.clearWide(sq.x, sq.y, place.x, place.y, 0.3)) place = null;
    // a squad well ahead of its place (the block's leader fell behind, or a straggler took over the lead) waits for the
    // block to come up instead of marching back to it
    const ahead = place && (place.x - sq.x) * place.L.fx + (place.y - sq.y) * place.L.fy < -1.5;
    if (place) tgt = place;
    else if (goalTile === o.goal && P.clearWide(sq.x, sq.y, o.gx, o.gy, 0.3)) tgt = { x: o.gx, y: o.gy };
    else {
      // near the goal a small local field will do; further out, or if the way leaves its window, the whole map
      const gxT = goalTile % w, gyT = (goalTile - gxT) / w, ax = Math.floor(sq.x), ay = Math.floor(sq.y), LR = PATHING.localRadius - 1;
      let field = (gxT - ax < LR && ax - gxT < LR && gyT - ay < LR && ay - gyT < LR) ? P.localFree(goalTile) : null;
      if (field && P.distAt(field, sq.x, sq.y) < 0) field = null;
      if (!field) field = P.field(goalTile);
      sq._f = field;
      const wp = P.waypoint(field, sq.x, sq.y, PATHING.look, 0.3);
      if (!wp) {
        if (goalTile !== o.goal) { o.route = -1; continue; }   // the army's way is cut off from here: make for its own place
        sq.st = 'idle'; sq.order = { ...o, kind: 'idle' }; continue;   // no way there
      }
      tgt = wp.end && goalTile === o.goal && P.clearLine(sq.x, sq.y, o.gx, o.gy) ? { x: o.gx, y: o.gy } : wp;
    }
    // slow down for stragglers, but only for a while: a squad never waits forever for soldiers held up behind
    let behind = 0;
    for (const s of sq._m) { const p = slotPoint(state, sq, s.slot), lx = p.x - s.x, ly = p.y - s.y; if (lx * lx + ly * ly > 4.8) behind++; }
    let base = squadSpeed(state, sq);
    if (o.pace && sq.st !== 'rout') {
      const paced = o.pace * (base / ROLES[sq.role].speed);
      if (place) {   // a squad out of its place in the block may hurry to get back into it
        const ex = place.x - sq.x, ey = place.y - sq.y, e = Math.sqrt(ex * ex + ey * ey);
        base = e > 1 ? Math.min(base * PATHING.blockHurry, paced * PATHING.blockHurry) : Math.min(base, paced);
      } else base = Math.min(base, paced * (o.grp && o.route >= 0 ? PATHING.blockPace : 1));
    }
    let v = base * TERRAIN_SPEED[tileAt(state, sq.x, sq.y)] * DT * (sq.st === 'rout' ? ROUT_SPEED : 1);
    if (place) { const ex = place.x - sq.x, ey = place.y - sq.y; if (ex * ex + ey * ey < 0.09) v = Math.min(v, Math.sqrt(ex * ex + ey * ey) + base * DT * 0.5); }
    // the leader of an army block eases off while most of the block is out of place
    let ease = 0.35;
    if (o.grp && o.route >= 0 && !place && behind * 2 <= alive && blockBehind(state, sq)) { behind = alive; ease = PATHING.blockEase; }
    if ((behind * 2 > alive || (alive <= 2 && behind > 0)) && sq.st !== 'rout') {   // a two-gun battery waits for either gun
      sq.wt = (sq.wt || 0) + 1;
      if (sq.wt <= PATHING.waitFor * TICK_RATE) v *= ease;
      else if (sq.wt > (PATHING.waitFor + 3) * TICK_RATE) sq.wt = 0;
    } else sq.wt = 0;
    if (ahead && sq.st !== 'rout') v = 0;
    const mx = tgt.x - sq.x, my = tgt.y - sq.y, md = Math.sqrt(mx * mx + my * my) || 1;
    if (moveToward(state, sq, tgt.x, tgt.y, v) === 0) {
      // never stall on a corner: fall back to the centre of the next tile on the path
      const f = sq._f, nt = f ? P.nextTile(f, P.tileAt(sq.x, sq.y)) : -1;
      if (nt >= 0) moveToward(state, sq, (nt % w) + 0.5, (nt - (nt % w)) / w + 0.5, v);
    }
    // a marching squad that has not budged for a while gives up the army's route; one already near its place stops there
    if (sq.x === sq.px && sq.y === sq.py && sq.st === 'move') {
      if ((sq.still = (sq.still || 0) + 1) >= PATHING.stillFor * TICK_RATE) {
        sq.still = 0;
        if (o.route >= 0) o.route = -1;
        else if (dg < 2.5) { sq.st = 'idle'; sq.order = { ...o, kind: 'idle' }; sq.idleT = 0; continue; }
      }
    } else sq.still = 0;
    // face the way the march goes (a squad shuffling into its place in the block faces where the army faces)
    // (a block's leader turns slowly, so the block wheels instead of swinging its rear ranks about)
    const hx = place ? place.L.fx : mx / md, hy = place ? place.L.fy : my / md, turn = o.grp && o.route >= 0 && !place ? 0.1 : 0.25;
    sq.fx = sq.fx * (1 - turn) + hx * turn; sq.fy = sq.fy * (1 - turn) + hy * turn;
    const l = Math.sqrt(sq.fx * sq.fx + sq.fy * sq.fy) || 1; sq.fx /= l; sq.fy /= l;
  }
}

// ------------------------------------------------------------ boats
// Boarding at a harbour's pier, sailing along a sea field, and landing on a beach.
function seaTick(state, sq, hooks) {
  const o = sq.order, P = state.path, w = state.map.w;
  if (!o.sea) { sq.st = sq.ab ? 'idle' : 'move'; return; }
  if (sq.st === 'board') {
    const R = o.sea.h >= 0 ? state.regions[o.sea.h] : null;
    if (o.sea.h >= 0 && (!R || R.owner !== sq.n || !R.buildings.includes('harbour'))) {   // the harbour was lost on the way: think again
      orderSquads(state, [sq], o.sea.gx, o.sea.gy, o.attack ? 'attack' : 'move');
      if (sq.st === 'board') sq.st = 'move';
      return;
    }
    if (R && blockaded(state, R, sq.n)) { o.sea.shut = true; return; }   // nobody puts out while warships lie off the harbour
    o.sea.shut = false;
    if (--sq.stT > 0) return;
    const d = o.sea.dock;
    sq.ab = 1; sq.x = sq.px = (d % w) + 0.5; sq.y = sq.py = (d - (d % w)) / w + 0.5;
    o.sea.leg = 1; sq.st = 'sail';
    hooks.event(state, { type: 'board', n: sq.n, sq: sq.id, x: sq.x, y: sq.y, region: o.sea.h });
    return;
  }
  if (sq.st === 'land') {
    if (--sq.stT > 0) return;
    const L = o.sea.land, lx = (L % w) + 0.5, ly = (L - (L % w)) / w + 0.5;
    hooks.event(state, { type: 'landed', n: sq.n, sq: sq.id, x: lx, y: ly, bx: sq.x, by: sq.y, fx: sq.fx, fy: sq.fy, age: nationAge(state, sq.n) });
    sq.ab = 0; sq.x = sq.px = lx; sq.y = sq.py = ly;
    for (const s of sq._m) {
      s.ab = 0;
      const k = s.slot, ox = ((k % 3) - 1) * 0.35, oy = ((Math.floor(k / 3) % 3) - 1) * 0.35;
      const x = lx + ox, y = ly + oy, ok = passableAt(state, x, y) && P.clearLine(lx, ly, x, y);
      s.x = s.px = ok ? x : lx; s.y = s.py = ok ? y : ly;
    }
    sq.order = { ...o, goal: o.sea.fgoal, gx: o.sea.gx, gy: o.sea.gy, route: -1, sea: null };
    sq.st = 'move';
    return;
  }
  // sailing
  const F = P.seaField(o.sea.goal), step = P.seaStep(F, sq.x, sq.y, PATHING.look);
  if (!step) { sq.st = 'idle'; sq.order = { ...o, kind: 'idle', sea: null, fx: sq.fx, fy: sq.fy }; return; }   // no way on: wait afloat
  // no landing under the guns of a blockade: the boat waits off the beach until it is broken or gets another order
  o.sea.shut = step.land >= 0 && landingShut(state, sq.n, (step.land % w) + 0.5, (step.land - (step.land % w)) / w + 0.5);
  if (o.sea.shut) return;
  if (step.land >= 0) { sq.st = 'land'; sq.stT = Math.round(BOATS.land * perk(state, sq.n, 'boatLoad') * TICK_RATE); o.sea.land = step.land; return; }
  const v = BOATS.speed[nationAge(state, sq.n)] * DT;
  const dx = step.x - sq.x, dy = step.y - sq.y, d = Math.sqrt(dx * dx + dy * dy);
  if (d > 1e-6) {
    sail(state, sq, dx / d, dy / d, d < v ? d : v);
    sq.fx = sq.fx * 0.8 + dx / d * 0.2; sq.fy = sq.fy * 0.8 + dy / d * 0.2;
    const l = Math.sqrt(sq.fx * sq.fx + sq.fy * sq.fy) || 1; sq.fx /= l; sq.fy /= l;
  }
  // boats keep a little room between them
  for (const b of state.squads) {
    if (b === sq || !b.ab) continue;
    const bx = sq.x - b.x, by = sq.y - b.y, b2 = bx * bx + by * by;
    if (b2 >= 0.81 || b2 < 1e-8) continue;
    const bd = Math.sqrt(b2), push = (0.9 - bd) * 0.12;
    sail(state, sq, bx / bd, by / bd, push);
  }
}

// Whether (x, y) is a beach by a blockaded harbour where n's boats cannot land.
function landingShut(state, n, x, y) {
  for (const R of state.regions) {
    if (!R.blk || !blockaded(state, R, n)) continue;
    const w = state.map.w, d = state.map.regions[R.id].dock, dx = (d % w) + 0.5 - x, dy = (d - (d % w)) / w + 0.5 - y;
    if (dx * dx + dy * dy <= BLOCKADE.radius * BLOCKADE.radius) return true;
  }
  return false;
}

// Move a boat or ship by `step` along (ux, uy), sliding along coasts instead of running aground.
export function sail(state, o, ux, uy, step) {
  const nx = o.x + ux * step, ny = o.y + uy * step, P = state.path;
  if (P.wet(nx, ny)) { o.x = nx; o.y = ny; return step; }
  if (ux * ux > 1e-6 && P.wet(nx, o.y)) { o.x = nx; return step; }
  if (uy * uy > 1e-6 && P.wet(o.x, ny)) { o.y = ny; return step; }
  return 0;
}

// ------------------------------------------------------------ soldier update
export function updateSoldiers(state, hooks) {
  const sqById = state._sq, g = state._grid, P = state.path;
  for (const s of state.soldiers) {
    s.px = s.x; s.py = s.y; s.mv = 0;
    if (s.hp <= 0) continue;
    if (s.cd > 0) s.cd--;
    if (s.atk > 0) s.atk--;
    if (s.hit > 0) s.hit--;
    const sq = sqById.get(s.sq); if (!sq) continue;
    if (sq.ship) {
      s.x = sq.x; s.y = sq.y; s.ms = 1; s.mv = sq.under ? 1 : 0;
      s.face = sq.fx < 0 ? -1 : 1;
      continue;
    }
    if (sq.air) { s.x = sq.x; s.y = sq.y; s.mv = sq.st === 'park' ? 0 : 1; s.face = sq.fx < 0 ? -1 : 1; continue; }
    if (sq.ab) {   // aboard: seated in rows along the boat, facing the way it sails
      const k = s.slot, along = (1.5 - (k % 4)) * 0.17, side = ((Math.floor(k / 4) % 3) - 1) * 0.13;
      s.ab = 1; s.ms = 1; s.tgt = -1; s.mv = sq.st === 'sail' ? 1 : 0; s.det = 0;
      s.x = sq.x + sq.fx * along - sq.fy * side; s.y = sq.y + sq.fy * along + sq.fx * side;
      s.face = sq.fx < 0 ? -1 : 1;
      continue;
    }
    if (s.ab) s.ab = 0;
    // Ranged soldiers shoot at a plane in reach before anything on the ground, on the march too
    if (s.role === 'ranged' && s.cd <= 0 && state._air.length && sq.st !== 'rout' && !sq.bandit) {
      const t = overhead(state, s.n, s.x, s.y, AIR.flak.ranged.range);
      if (t) { s.cd = Math.round(ROLES.ranged.cd * TICK_RATE * (0.9 + next(state.rng) * 0.2)); s.atk = 6; shootUp(state, s.n, 'ranged', s.x, s.y, t, hooks); }
    }
    if (!P.open(s.x, s.y)) {   // never stand inside rock or water
      const i = P.nearestPassable(s.x, s.y);
      if (i >= 0) { s.x = s.px = (i % state.map.w) + 0.5; s.y = s.py = (i - (i % state.map.w)) / state.map.w + 0.5; }
    }
    const R = ROLES[s.role];
    const speed = squadSpeed(state, sq) * TERRAIN_SPEED[tileAt(state, s.x, s.y)] * DT;
    // decide where to go: (gx, gy) via (vx, vy) at up to `step` this tick
    let gx = s.x, gy = s.y, vx = sq.x, vy = sq.y, step = 0, route = null;
    if (sq.st === 'rout') {
      s.ms = 1; s.tgt = -1;
      gx = sq.x + (s.slot % 3 - 1) * 0.5; gy = sq.y + (Math.floor(s.slot / 3) % 3 - 1) * 0.5; step = speed * ROUT_SPEED * 1.15;
    } else if (sq.st === 'fight') {
      s.ms = 2;
      let t = s.tgt >= 0 ? state._byId.get(s.tgt) : null;
      if (t && (t.hp <= 0 || !hostile(state, s.n, t.n))) t = null;
      if (--s.acq <= 0 || !t) {
        s.acq = 6;
        let nt = nearestHostile(state, s.n, s.x, s.y, R.acquire, s.role, R.range > 0 ? null : s);
        if (!nt && sq.foe >= 0) {   // nothing near this soldier: go for the enemy its squad is fighting
          const f = state._byId.get(sq.foe);
          if (f && f.hp > 0 && f.sq !== undefined && hostile(state, s.n, f.n) && !(f.ab && R.range === 0)) nt = f;
        }
        if (nt) t = nt;
      }
      s.tgt = t ? t.id : -1;
      if (t) { const fx = s.x - sq.x, fy = s.y - sq.y; if (sq.bandit ? !inCamp(state, sq, t, 2) : fx * fx + fy * fy > LEASH * LEASH) { t = null; s.tgt = -1; } }
      const b = !t && !sq.bandit ? hooks.structureFor(state, s, sq) : null;
      if (t || b) {
        const tx = t ? t.x : b.x, ty = t ? t.y : b.y;
        const d = Math.sqrt((tx - s.x) * (tx - s.x) + (ty - s.y) * (ty - s.y));
        const onHill = tileAt(state, s.x, s.y) === T.HILLS;
        const reach = R.range > 0 ? R.range * (onHill ? HILL_RANGE_BONUS : 1) * hooks.rangeMult(state, s) : R.reach + (t ? ROLES[t.role].radius : 0.9);
        if (d > reach) { gx = tx; gy = ty; vx = tx; vy = ty; step = speed * 1.15; }
        else {
          if (tx > s.x + 0.02) s.face = 1; else if (tx < s.x - 0.02) s.face = -1;
          if (s.cd <= 0) { attack(state, s, t, b, d, hooks); sq.hitT = state.tick; }
        }
      } else { const p = slotPoint(state, sq, s.slot); gx = p.x; gy = p.y; step = speed * 1.3; }
    } else {
      const p = slotPoint(state, sq, s.slot), dx = p.x - s.x, dy = p.y - s.y, d = Math.sqrt(dx * dx + dy * dy);
      // a soldier still making for its place counts as marching even when its squad has stopped, so the troops
      // it has to pass (standing ones of other squads) step aside for it
      s.ms = sq.st === 'move' || d > 0.6 ? 1 : 0; route = sq._f;
      if (d > 0.04) { gx = p.x; gy = p.y; step = Math.min(d, speed * 1.35); }
      if (sq.st === 'idle' && d < 0.3) s.face = sq.fx < -0.2 ? -1 : sq.fx > 0.2 ? 1 : s.face;
    }
    let tx = gx, ty = gy;
    if (step > 0) {
      const wp = wayTo(state, s, gx, gy, vx, vy, route);
      if (wp) { tx = wp.x; ty = wp.y; }
      else if (s.tgt >= 0 && R.range === 0) { s.tgt = -1; s.acq = 0; step = 0; }   // that enemy cannot be reached: pick another
    }
    const moved = walk(state, s, tx, ty, step, g);
    if (moved > 0.004) { s.mv = 1; s.chg += moved; }
  }
}

export function attack(state, s, t, b, d, hooks) {
  const R = ROLES[s.role];
  s.cd = Math.round(R.cd * TICK_RATE * (0.9 + next(state.rng) * 0.2));
  s.atk = 6;
  const base = R.dmg * statMult(state, s.n) * hooks.damageMult(state, s);
  if (R.range > 0) {
    const age = nationAge(state, s.n);
    const kind = PROJECTILE_BY_AGE[s.role][age];
    const tx = t ? t.x : b.x, ty = t ? t.y : b.y;
    const dur = Math.max(2, Math.round(d / PROJECTILE_SPEED[kind] * TICK_RATE));
    state.projectiles.push({ id: state.nextId++, kind, n: s.n, role: s.role, x0: s.x, y0: s.y - 0.35, tx, ty, t: 0, dur,
      tgt: t ? t.id : -1, b: b ? b.region : -1, dmg: base, splash: (R.splash || 0) * hooks.splashMult(state, s) });
    hooks.event(state, { type: 'fire', n: s.n, role: s.role, kind, x: s.x, y: s.y, tx, ty, age });
  } else {
    let dmg = base;
    if (R.charge && s.chg >= 2.5) { dmg *= R.charge; hooks.event(state, { type: 'charge', x: s.x, y: s.y, n: s.n }); }
    s.chg = 0;
    if (t) damage(state, t, dmg * COUNTER[s.role][t.role], s, hooks);
    else hooks.damageStructure(state, b.region, dmg * (R.vsBuilding || 1), s.n);
    hooks.event(state, { type: 'melee', x: t ? t.x : b.x, y: t ? t.y : b.y, n: s.n, role: s.role, age: nationAge(state, s.n) });
  }
}

// ------------------------------------------------------------ fire at planes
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
  const age = nationAge(state, n), role = by === 'patrol' ? 'patrol' : 'ranged', kind = PROJECTILE_BY_AGE.ranged[age], d = Math.sqrt((t.x - x) * (t.x - x) + (t.y - y) * (t.y - y));
  state.projectiles.push({ id: state.nextId++, kind, n, role, x0: x, y0: y - (more.high || 0.35), tx: t.x, ty: t.y, t: 0, dur: Math.max(2, Math.round(d / PROJECTILE_SPEED[kind] * TICK_RATE)),
    tgt: t.id, b: -1, dmg: t.mhp * AIR.flak[by].hit, splash: 0, flak: 1 });
  hooks.event(state, { type: 'fire', n, role, kind, x, y: y - (more.high ? 1 : 0), tx: t.x, ty: t.y, age, up: true, ...(more.tower ? { tower: true } : {}) });
}

export function damage(state, t, amount, src, hooks) {
  if (t.hp <= 0) return;
  const jitter = 1 + (next(state.rng) - 0.5) * 2 * DAMAGE_JITTER;
  const cover = ROLES[t.role].air ? 1 : TERRAIN_DEFENCE[tileAt(state, t.x, t.y)] * hooks.defenceMult(state, t);   // no cover up there
  const dmg = amount * jitter * cover * (src && hooks.oathMult ? hooks.oathMult(state, src.n, t.n) : 1);
  t.hp -= dmg; t.hit = 4;
  if (t.n === 0 && src && src.n > 0) { const sq = state._sq.get(t.sq); if (sq) sq.hitAt = state.tick; }
  if (t.hp <= 0) {
    t.hp = 0;
    hooks.event(state, { type: 'die', x: t.x, y: t.y, n: t.n, role: t.role, face: t.face, age: nationAge(state, t.n), by: src ? src.n : -1 });
    hooks.kill(state, t, src);
  }
}

// What a shot does to one soldier or ship on top of its damage: the counter table, more against troops packed in a boat,
// and the heavy guns of a fort against ships.
const hitMult = (state, p, t) => {
  if (p.flak) return 1;   // a share of a plane's health (AIR.flak)
  const ship = ROLES[t.role].ship;
  if (p.fort && ship) return SHIPS.fortDmg;
  return COUNTER[p.role][t.role] * (t.ab && !ship ? (ROLES[p.role].vsBoat || 1) * (screened(state, t) ? SHIPS.screen.damage : 1) : 1);
};
// Whether a warship of its own side sails beside the boat this soldier sits in.
function screened(state, t) {
  const r2 = SHIPS.screen.radius * SHIPS.screen.radius;
  for (const q of state.squads) if (q.ship && (q.n === t.n || !hostile(state, q.n, t.n)) && (q.x - t.x) * (q.x - t.x) + (q.y - t.y) * (q.y - t.y) <= r2) return true;
  return false;
}

export function updateProjectiles(state, hooks) {
  const list = state.projectiles;
  let w = 0;
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (++p.t < p.dur) { list[w++] = p; continue; }
    const t = p.tgt >= 0 ? state._byId.get(p.tgt) : null;
    let ix = p.tx, iy = p.ty;
    if (t && t.hp > 0) { ix = t.x; iy = t.y; }
    const bomb = p.role === 'bomber';   // falls on whatever is there, walls and all
    if (bomb && p.b >= 0) hooks.damageStructure(state, p.b, p.dmg * ROLES.bomber.vsBuilding, p.n);
    if (p.b >= 0 && !t && !bomb) { hooks.damageStructure(state, p.b, p.dmg * (ROLES[p.role].vsBuilding || 1), p.n); if (ROLES[p.role].ship) hooks.shelled(state, p.b, p.n); hooks.event(state, { type: 'impact', kind: p.kind, x: ix, y: iy, big: p.splash > 0 }); continue; }
    if (p.splash > 0) {
      const g = state._grid, r = p.splash;
      const x0 = Math.max(0, Math.floor((ix - r) / CELL)), x1 = Math.min(g.gw - 1, Math.floor((ix + r) / CELL));
      const y0 = Math.max(0, Math.floor((iy - r) / CELL)), y1 = Math.min(g.gh - 1, Math.floor((iy + r) / CELL));
      const victims = [];
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) for (const o of g.cells[cy * g.gw + cx]) {
        if (o.hp <= 0 || !hostile(state, p.n, o.n)) continue;
        const d = Math.sqrt((o.x - ix) ** 2 + (o.y - iy) ** 2);
        if (d <= r) victims.push([o, d]);
      }
      for (const [o, d] of victims) damage(state, o, p.dmg * hitMult(state, p, o) * (1 - 0.5 * d / r), { n: p.n }, hooks);
      if (bomb) hooks.bombed(state, p.n, ix, iy);
      hooks.event(state, { type: 'impact', kind: p.kind, x: ix, y: iy, big: true });
    } else {
      if (t && t.hp > 0) {
        const more = (t.ab && ROLES[p.role].boatHits || 1) - 1, boat = more && !ROLES[t.role].ship && state._sq.get(t.sq);
        damage(state, t, p.dmg * hitMult(state, p, t), { n: p.n }, hooks);
        if (boat) { let k = more; for (const o of boat._m) if (k > 0 && o !== t && o.hp > 0) { k--; damage(state, o, p.dmg * hitMult(state, p, o), { n: p.n }, hooks); } }
      }
      hooks.event(state, { type: 'impact', kind: p.kind, x: ix, y: iy, big: false, ...(p.flak || p.role === 'fighter' ? { air: true } : {}) });
    }
  }
  list.length = w;
}

// Remove dead soldiers and empty squads (keeps array order deterministic).
export function cleanup(state, hooks) {
  let w = 0;
  for (const s of state.soldiers) if (s.hp > 0) state.soldiers[w++] = s;
  state.soldiers.length = w;
  let k = 0;
  for (const sq of state.squads) {
    if (sq._m.some(s => s.hp > 0)) state.squads[k++] = sq;
    else hooks.squadLost(state, sq);
  }
  state.squads.length = k;
}

export function rebuildIndex(state) {
  const byId = state._byId || (state._byId = new Map()); byId.clear();
  const sqm = state._sq || (state._sq = new Map()); sqm.clear();
  const air = state._air || (state._air = []); air.length = 0;   // the planes off the ground
  for (const sq of state.squads) { sq._m = []; sqm.set(sq.id, sq); if (sq.air && sq.st !== 'park') air.push(sq); }
  for (const s of state.soldiers) { byId.set(s.id, s); const sq = sqm.get(s.sq); if (sq) sq._m.push(s); }
}

export function freeSlot(sq) {
  const used = new Set(sq._m.map(s => s.slot));
  for (let k = 0; k < sq.size; k++) if (!used.has(k)) return k;
  return -1;
}

export { slotPos };
