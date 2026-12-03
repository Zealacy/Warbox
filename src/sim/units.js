// Squads and soldiers: formations, movement, targeting, combat, projectiles, routing.
// Deterministic: only + - * / sqrt floor min max, iteration in array order, randomness from state.rng.
import { ROLES, COUNTER, AGES, TICK_RATE, DT, TERRAIN_SPEED, TERRAIN_DEFENCE, HILL_RANGE_BONUS, T,
  PROJECTILE_SPEED, PROJECTILE_BY_AGE, DAMAGE_JITTER, LEASH, ROUT_AT, ROUT_SPEED, REFORM_TIME, FORT, KEEP, BANDITS } from '../config.js';
import { next } from '../core/rng.js';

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
  return state.war[a * 8 + b] === 1;
}

export function nationAge(state, n) { const N = state.nations[n]; return N ? N.age : 0; }
export function statMult(state, n) { return AGES[nationAge(state, n)].stat; }

export function unitHp(state, n, role, militia) {
  let hp = ROLES[role].hp * statMult(state, n);
  const N = state.nations[n];
  if (N && role === 'shock' && N.doctrines.includes('blitz')) hp *= 1.25;
  if (militia) hp *= 0.65;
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
    st: 'idle', stT: 0, size: opts.size ?? R.size, home: opts.home ?? -1, engT: (state.nextId % 4),
    seen: -999, militia: !!opts.militia, bandit: !!opts.bandit, camp: opts.camp ?? -1, idleT: 0, reinT: 0, _m: [],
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
    hp, mhp: hp, cd: Math.floor(next(state.rng) * 10), tgt: -1, acq: slot % 6, face: sq.fx < 0 ? -1 : 1, mv: 0, chg: 0, atk: 0, hit: 0 };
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
export function orderSquads(state, squads, x, y, mode) {
  if (!squads.length) return;
  if (mode === 'hold') {
    for (const sq of squads) { sq.order = { kind: 'idle', gx: sq.x, gy: sq.y, goal: -1, attack: true, fx: sq.fx, fy: sq.fy }; if (sq.st !== 'rout' && sq.st !== 'reform') sq.st = 'idle'; }
    return;
  }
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
  const center = squads.length > 1 ? state.path.nearestPassable(x, y) : -1;
  let pace = Infinity; for (const sq of squads) pace = Math.min(pace, ROLES[sq.role].speed);
  for (const sq of squads) {
    if (sq.st === 'rout') continue;
    const [ox, oy] = goals.get(sq);
    const gx = x + rx * ox - fx * oy, gy = y + ry * ox - fy * oy;
    const goal = state.path.nearestPassable(gx, gy);
    if (goal < 0) continue;
    const w = state.map.w;
    const px = passableAt(state, gx, gy) ? gx : (goal % w) + 0.5, py = passableAt(state, gx, gy) ? gy : Math.floor(goal / w) + 0.5;
    // a group shares one route (so an army never splits around a mountain) and marches at its slowest pace
    sq.order = { kind: 'move', gx: px, gy: py, goal, attack: mode !== 'move', fx, fy, route: center, rx: x, ry: y, pace: squads.length > 1 ? pace : 0 };
    if (sq.st !== 'reform') sq.st = 'move';
    sq.idleT = 0;
  }
}

// ------------------------------------------------------------ spatial hash
export function buildGrid(state) {
  const m = state.map, gw = Math.ceil(m.w / CELL), gh = Math.ceil(m.h / CELL);
  let g = state._grid;
  if (!g || g.gw !== gw || g.gh !== gh) { g = { gw, gh, cells: Array.from({ length: gw * gh }, () => []) }; state._grid = g; }
  for (const c of g.cells) c.length = 0;
  for (const s of state.soldiers) {
    if (s.hp <= 0) continue;
    const cx = Math.min(gw - 1, Math.max(0, Math.floor(s.x / CELL))), cy = Math.min(gh - 1, Math.max(0, Math.floor(s.y / CELL)));
    g.cells[cy * gw + cx].push(s);
  }
}

// Nearest hostile soldier within r of (x, y); counters make preferred targets look closer.
export function nearestHostile(state, n, x, y, r, role) {
  const g = state._grid, pref = role ? COUNTER[role] : null;
  const x0 = Math.max(0, Math.floor((x - r) / CELL)), x1 = Math.min(g.gw - 1, Math.floor((x + r) / CELL));
  const y0 = Math.max(0, Math.floor((y - r) / CELL)), y1 = Math.min(g.gh - 1, Math.floor((y + r) / CELL));
  let best = null, bs = Infinity; const r2 = r * r;
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
    for (const s of g.cells[cy * g.gw + cx]) {
      if (s.hp <= 0 || !hostile(state, n, s.n)) continue;
      const dx = s.x - x, dy = s.y - y, d2 = dx * dx + dy * dy;
      if (d2 > r2) continue;
      let score = d2;
      if (pref) { const p = 1 + (pref[s.role] - 1) * 0.45; score = d2 / (p > 0.3 ? p * p : 0.09); }
      if (score < bs || (score === bs && s.id < best.id)) { bs = score; best = s; }
    }
  }
  return best;
}

export function countNear(state, x, y, r, pred) {
  const g = state._grid;
  const x0 = Math.max(0, Math.floor((x - r) / CELL)), x1 = Math.min(g.gw - 1, Math.floor((x + r) / CELL));
  const y0 = Math.max(0, Math.floor((y - r) / CELL)), y1 = Math.min(g.gh - 1, Math.floor((y + r) / CELL));
  let c = 0; const r2 = r * r;
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) for (const s of g.cells[cy * g.gw + cx]) {
    if (s.hp > 0 && (s.x - x) ** 2 + (s.y - y) ** 2 <= r2 && pred(s)) c++;
  }
  return c;
}

// ------------------------------------------------------------ movement helpers
function moveToward(state, o, tx, ty, maxStep) {
  const dx = tx - o.x, dy = ty - o.y, d = Math.sqrt(dx * dx + dy * dy);
  if (d < 1e-6) return 0;
  const step = d < maxStep ? d : maxStep;
  const nx = o.x + dx / d * step, ny = o.y + dy / d * step;
  if (passableAt(state, nx, ny)) { o.x = nx; o.y = ny; }
  else if (passableAt(state, nx, o.y)) o.x = nx;
  else if (passableAt(state, o.x, ny)) o.y = ny;
  else return 0;
  if (dx > 0.02) o.face = 1; else if (dx < -0.02) o.face = -1;
  return step;
}

function squadSpeed(state, sq) {
  const N = state.nations[sq.n];
  let v = ROLES[sq.role].speed * AGES[N ? N.age : 0].speed;
  if (N && N.doctrines.includes('railways') && state.regions) {
    const r = state.map.region[Math.floor(sq.y) * state.map.w + Math.floor(sq.x)];
    if (r >= 0 && state.regions[r].owner === sq.n) v *= 1.25;
  }
  return v;
}

// ------------------------------------------------------------ squad update
export function updateSquads(state, hooks) {
  for (const sq of state.squads) {
    sq.px = sq.x; sq.py = sq.y;
    const alive = sq._m.length;
    if (!alive) continue;
    if (--sq.engT <= 0) {
      sq.engT = 4;
      if (sq.st !== 'rout' && sq.st !== 'reform') {
        const R = ROLES[sq.role];
        const forced = sq.order.kind === 'move' && !sq.order.attack;
        let foe = forced ? null : nearestHostile(state, sq.n, sq.x, sq.y, R.engage + (sq.bandit ? 2 : 0), null);
        if (foe && sq.bandit && !inCamp(state, sq, foe, 0)) foe = null;
        // squads support each other: if a friendly squad nearby is fighting, join in from further away
        if (!foe && !forced && !sq.bandit) {
          for (const o of state.squads) {
            if (o === sq || o.n !== sq.n || o.st !== 'fight' || (o.x - sq.x) ** 2 + (o.y - sq.y) ** 2 > 100) continue;
            foe = nearestHostile(state, sq.n, sq.x, sq.y, R.engage + 6, null); break;
          }
        }
        const target = foe || (forced || sq.bandit ? null : hooks.structureTarget(state, sq));
        if (target) { sq.seen = state.tick; if (sq.st !== 'fight') sq.st = 'fight'; }
        else if (sq.st === 'fight' && state.tick - sq.seen > 30) sq.st = sq.order.kind === 'move' ? 'move' : 'idle';
        // break and run when beaten
        if (sq.st === 'fight' && !sq.militia && !sq.bandit && alive / sq.size < ROUT_AT) {
          const mine = countNear(state, sq.x, sq.y, 7, s => s.n === sq.n || !hostile(state, sq.n, s.n));
          const theirs = countNear(state, sq.x, sq.y, 7, s => hostile(state, sq.n, s.n));
          if (theirs > mine * 1.2) {
            const home = hooks.retreatPoint(state, sq);
            if (home) {
              const goal = state.path.nearestPassable(home.x, home.y);
              sq.st = 'rout'; sq.order = { kind: 'move', gx: home.x, gy: home.y, goal, attack: false, fx: sq.fx, fy: sq.fy };
              hooks.event(state, { type: 'rout', n: sq.n, sq: sq.id, x: sq.x, y: sq.y });
            }
          }
        }
      }
    }
    if (sq.st === 'reform') { if (--sq.stT <= 0) sq.st = 'idle'; continue; }
    if (sq.st === 'fight') {
      // the formation anchor follows the fight so the squad re-forms where it stands
      let cx = 0, cy = 0; for (const s of sq._m) { cx += s.x; cy += s.y; } cx /= alive; cy /= alive;
      sq.x += (cx - sq.x) * 0.08; sq.y += (cy - sq.y) * 0.08;
      if (sq.bandit && sq.camp >= 0) { const M = state.map.regions[sq.camp], d = Math.sqrt((sq.x - M.cx) ** 2 + (sq.y - M.cy) ** 2); if (d > 5) { sq.x += (M.cx - sq.x) * 0.05; sq.y += (M.cy - sq.y) * 0.05; } }
      continue;
    }
    if (sq.st === 'idle') {
      sq.idleT++;
      // re-face the ordered direction once arrived
      sq.fx += (sq.order.fx - sq.fx) * 0.15; sq.fy += (sq.order.fy - sq.fy) * 0.15;
      const l = Math.sqrt(sq.fx * sq.fx + sq.fy * sq.fy) || 1; sq.fx /= l; sq.fy /= l;
      continue;
    }
    // moving or routing
    const o = sq.order;
    const dgx = o.gx - sq.x, dgy = o.gy - sq.y, dg = Math.sqrt(dgx * dgx + dgy * dgy);
    if (dg < 0.35) {
      if (sq.st === 'rout') { sq.st = 'reform'; sq.stT = REFORM_TIME * TICK_RATE; hooks.event(state, { type: 'rally', n: sq.n, sq: sq.id, x: sq.x, y: sq.y }); }
      else sq.st = 'idle';
      sq.order = { ...o, kind: 'idle' }; sq.idleT = 0;
      continue;
    }
    let goalTile = o.goal;
    if (o.route >= 0) { if ((sq.x - o.rx) ** 2 + (sq.y - o.ry) ** 2 > 36) goalTile = o.route; else o.route = -1; }
    const field = state.path.field(goalTile);
    let tgt = goalTile === o.goal && (Math.floor(sq.y) * state.map.w + Math.floor(sq.x) === o.goal || dg < 1.2) ? { x: o.gx, y: o.gy } : state.path.steer(field, sq.x, sq.y);
    if (!tgt) { sq.st = 'idle'; sq.order = { ...o, kind: 'idle' }; continue; }
    // never let the two-tile lookahead cut through an impassable corner
    if (!passableAt(state, (sq.x + tgt.x) / 2, (sq.y + tgt.y) / 2)) {
      const i = Math.floor(sq.y) * state.map.w + Math.floor(sq.x), j = field.next[i];
      if (j >= 0) tgt = { x: (j % state.map.w) + 0.5, y: Math.floor(j / state.map.w) + 0.5 };
    }
    let lag = 0; for (const s of sq._m) { const p = slotPos(sq, s.slot); lag += Math.abs(p.x - s.x) + Math.abs(p.y - s.y); } lag /= alive;
    let base = squadSpeed(state, sq);
    if (o.pace && sq.st !== 'rout') base = Math.min(base, o.pace * (base / ROLES[sq.role].speed));
    let v = base * TERRAIN_SPEED[tileAt(state, sq.x, sq.y)] * DT * (sq.st === 'rout' ? ROUT_SPEED : 1);
    if (lag > 2.2 && sq.st !== 'rout') v *= 0.35;
    const mx = tgt.x - sq.x, my = tgt.y - sq.y, md = Math.sqrt(mx * mx + my * my) || 1;
    moveToward(state, sq, tgt.x, tgt.y, v);
    sq.fx = sq.fx * 0.75 + (mx / md) * 0.25; sq.fy = sq.fy * 0.75 + (my / md) * 0.25;
    const l = Math.sqrt(sq.fx * sq.fx + sq.fy * sq.fy) || 1; sq.fx /= l; sq.fy /= l;
  }
}

// ------------------------------------------------------------ soldier update
export function updateSoldiers(state, hooks) {
  const sqById = state._sq;
  const g = state._grid;
  for (const s of state.soldiers) {
    s.px = s.x; s.py = s.y; s.mv = 0;
    if (s.hp <= 0) continue;
    if (s.cd > 0) s.cd--;
    if (s.atk > 0) s.atk--;
    if (s.hit > 0) s.hit--;
    const sq = sqById.get(s.sq); if (!sq) continue;
    const R = ROLES[s.role];
    const age = nationAge(state, s.n);
    const speed = squadSpeed(state, sq) * TERRAIN_SPEED[tileAt(state, s.x, s.y)] * DT;
    let moved = 0;
    if (sq.st === 'rout') {
      moved = moveToward(state, s, sq.x + (s.slot % 3 - 1) * 0.5, sq.y + (Math.floor(s.slot / 3) % 3 - 1) * 0.5, speed * ROUT_SPEED * 1.15);
      s.tgt = -1;
    } else if (sq.st === 'fight') {
      let t = s.tgt >= 0 ? state._byId.get(s.tgt) : null;
      if (t && (t.hp <= 0 || !hostile(state, s.n, t.n))) t = null;
      if (--s.acq <= 0 || !t) {
        s.acq = 6;
        const nt = nearestHostile(state, s.n, s.x, s.y, R.acquire, s.role);
        if (nt) t = nt;
      }
      s.tgt = t ? t.id : -1;
      const fromSquad = Math.sqrt((s.x - sq.x) ** 2 + (s.y - sq.y) ** 2);
      if (t && (sq.bandit ? !inCamp(state, sq, t, 2) : fromSquad > LEASH)) { t = null; s.tgt = -1; }
      const b = !t && !sq.bandit ? hooks.structureFor(state, s, sq) : null;
      if (t || b) {
        const tx = t ? t.x : b.x, ty = t ? t.y : b.y;
        const d = Math.sqrt((tx - s.x) ** 2 + (ty - s.y) ** 2);
        const onHill = tileAt(state, s.x, s.y) === T.HILLS;
        let reach = R.range > 0 ? R.range * (onHill ? HILL_RANGE_BONUS : 1) * hooks.rangeMult(state, s) : R.reach + (t ? ROLES[t.role].radius : 0.9);
        if (d > reach) moved = moveToward(state, s, tx, ty, speed * 1.15);
        else {
          if (tx > s.x + 0.02) s.face = 1; else if (tx < s.x - 0.02) s.face = -1;
          if (s.cd <= 0) attack(state, s, t, b, d, hooks);
        }
      } else {
        const p = slotPos(sq, s.slot); moved = moveToward(state, s, p.x, p.y, speed * 1.3);
      }
    } else {
      const p = slotPos(sq, s.slot);
      const d = Math.sqrt((p.x - s.x) ** 2 + (p.y - s.y) ** 2);
      if (d > 0.04) moved = moveToward(state, s, p.x, p.y, Math.min(d, speed * 1.35));
      if (sq.st === 'idle' && d < 0.3) s.face = sq.fx < -0.2 ? -1 : sq.fx > 0.2 ? 1 : s.face;
    }
    if (moved > 0.004) { s.mv = 1; s.chg += moved; }
    // separation: nudge away from overlapping neighbours (this soldier only; each soldier does the same)
    const cx = Math.min(g.gw - 1, Math.max(0, Math.floor(s.x / CELL))), cy = Math.min(g.gh - 1, Math.max(0, Math.floor(s.y / CELL)));
    let pushX = 0, pushY = 0;
    for (let yy = cy - 1; yy <= cy + 1; yy++) {
      if (yy < 0 || yy >= g.gh) continue;
      for (let xx = cx - 1; xx <= cx + 1; xx++) {
        if (xx < 0 || xx >= g.gw) continue;
        for (const o of g.cells[yy * g.gw + xx]) {
          if (o === s || o.hp <= 0) continue;
          const min = (R.radius + ROLES[o.role].radius) * 0.85;
          const dx = s.x - o.x, dy = s.y - o.y, d2 = dx * dx + dy * dy;
          if (d2 >= min * min) continue;
          if (d2 < 1e-8) { pushX += (s.id < o.id ? 0.05 : -0.05); continue; }
          const d = Math.sqrt(d2), ov = (min - d) * 0.5;
          pushX += dx / d * ov; pushY += dy / d * ov;
        }
      }
    }
    if (pushX || pushY) {
      const nx = s.x + pushX * 0.6, ny = s.y + pushY * 0.6;
      if (passableAt(state, nx, ny)) { s.x = nx; s.y = ny; }
    }
  }
}

function attack(state, s, t, b, d, hooks) {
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

export function damage(state, t, amount, src, hooks) {
  if (t.hp <= 0) return;
  const jitter = 1 + (next(state.rng) - 0.5) * 2 * DAMAGE_JITTER;
  const dmg = amount * jitter * TERRAIN_DEFENCE[tileAt(state, t.x, t.y)] * hooks.defenceMult(state, t);
  t.hp -= dmg; t.hit = 4;
  if (t.n === 0 && src && src.n > 0) { const sq = state._sq.get(t.sq); if (sq) sq.hitAt = state.tick; }
  if (t.hp <= 0) {
    t.hp = 0;
    hooks.event(state, { type: 'die', x: t.x, y: t.y, n: t.n, role: t.role, face: t.face, age: nationAge(state, t.n), by: src ? src.n : -1 });
    hooks.kill(state, t, src);
  }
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
    if (p.b >= 0 && !t) { hooks.damageStructure(state, p.b, p.dmg * (ROLES[p.role].vsBuilding || 1), p.n); hooks.event(state, { type: 'impact', kind: p.kind, x: ix, y: iy, big: p.splash > 0 }); continue; }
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
      for (const [o, d] of victims) damage(state, o, p.dmg * COUNTER[p.role][o.role] * (1 - 0.5 * d / r), { n: p.n }, hooks);
      hooks.event(state, { type: 'impact', kind: p.kind, x: ix, y: iy, big: true });
    } else {
      if (t && t.hp > 0) damage(state, t, p.dmg * COUNTER[p.role][t.role], { n: p.n }, hooks);
      hooks.event(state, { type: 'impact', kind: p.kind, x: ix, y: iy, big: false });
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
  for (const sq of state.squads) { sq._m = []; sqm.set(sq.id, sq); }
  for (const s of state.soldiers) { byId.set(s.id, s); const sq = sqm.get(s.sq); if (sq) sq._m.push(s); }
}

export function freeSlot(sq) {
  const used = new Set(sq._m.map(s => s.slot));
  for (let k = 0; k < sq.size; k++) if (!used.has(k)) return k;
  return -1;
}

export { slotPos };
