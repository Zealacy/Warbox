// The AI's aircraft: whether to build an Airfield, how much to spend on planes, what each one attacks, and how an army
// changes when the enemy has some. Called by the match AI (ai_match.js) with its view of the match (ctx); like everything
// the AI does, it acts through commands. Numbers: AI_AIR.
import { RECRUIT, ROLES, COUNTER, AIR, AI_AIR, TICK_RATE } from '../config.js';
import { next } from '../core/rng.js';
import { hostile, eachNear, foesOf, statMult } from './units.js';
import { isPlane, roomAt, reachOf } from './planes.js';
import { recruitCost, has, freeSlots } from './world.js';
import { towerOf } from './ages.js';
import { tryCmd } from './ai.js';

const dist = (a, x, y) => Math.sqrt((a.x - x) * (a.x - x) + (a.y - y) * (a.y - y));
const worth = role => RECRUIT[role].cost.gold + (RECRUIT[role].cost.wood || 0);
const health = sq => sq._m.length ? sq._m[0].hp / sq._m[0].mhp : 0;

// What the air war looks like from here.
export function lookToSky(state, N, ctx) {
  const planes = [], foes = [];
  for (const sq of state.squads) if (sq.air && sq._m.length) { if (sq.n === N.id) planes.push(sq); else if (hostile(state, N.id, sq.n)) foes.push(sq); }
  return { planes, foes, bombers: foes.filter(q => q.role === 'bomber').length, fields: ctx.own.filter(R => has(R, 'airfield')) };
}

// ------------------------------------------------------------ spending
// Soldiers it wants before spending on planes: an army comes first, though less of one when the enemy already flies.
const enough = (ctx, D) => AI_AIR.army / Math.max(1, D.air) * (ctx.sky.foes.length ? AI_AIR.alarm : 1);
// Where to put an Airfield, or null when it is not wanted yet: behind the front, close enough to reach over it.
export function fieldToBuild(state, N, ai, D, ctx, soldiers, target) {
  const A = AI_AIR;
  if (N.age < AIR.age || D.air <= 0) return null;
  if (ai.airFrom === undefined) ai.airFrom = state.tick;
  if (state.tick - ai.airFrom < D.airWait * TICK_RATE || soldiers < enough(ctx, D) || ctx.own.length < A.land) return null;
  const coming = ctx.own.filter(R => R.build && R.build.kind === 'airfield').length, have = ctx.sky.fields.length;
  if (coming || have >= Math.min(Math.round(A.fields * Math.max(1, D.air)), 1 + Math.floor((ctx.own.length - A.land) / A.perField * D.air))) return null;
  if (have && ctx.sky.fields.some(R => roomAt(state, R) > 0)) return null;   // fill the first one first
  const m = state.map, front = new Set(ctx.frontier.map(R => R.id)), reach = reachOf(state, N.id) * 0.75;
  let best = null, bs = -Infinity;
  for (const R of ctx.own) {
    if (freeSlots(state, R) <= 0 || has(R, 'airfield') || ctx.threats.some(t => t.R === R)) continue;
    const M = m.regions[R.id], d = target ? dist({ x: M.cx, y: M.cy }, target.cx, target.cy) : 0;
    const score = (front.has(R.id) ? -4 : 0) - Math.max(0, d - reach) * 0.8 - d * 0.05 + (M.slots > 1 ? 1 : 0);
    if (score > bs) { bs = score; best = R; }
  }
  return best;
}

// The plane to build next, or null. Planes take a set share of what the nation spends on its forces, more at war, and
// enough fighters to answer the enemy's planes come first.
export function planeToBuild(state, N, D, ctx, soldiers) {
  const sky = ctx.sky, A = AI_AIR;
  if (N.age < AIR.age || soldiers < enough(ctx, D) || !sky.fields.some(R => roomAt(state, R) > 0)) return null;
  let air = 0, fighters = 0, troops = 0;
  const add = role => { if (isPlane(role)) { air += worth(role); if (role === 'fighter') fighters++; } else troops += worth(role); };
  for (const sq of sky.planes) add(sq.role);
  for (const sq of ctx.squads) add(sq.role);
  for (const sq of ctx.sea.ships) add(sq.role);
  for (const R of ctx.own) for (const q of R.queue) add(q.role);
  const war = ctx.enemies.length > 0, short = fighters < sky.foes.length * A.answer * D.air;
  if (air >= (air + troops) * (war ? A.share : A.peace) * D.air * (short ? 1.4 : 1)) return null;
  return short || (!fighters && air > worth('bomber') * 2) ? 'fighter' : 'bomber';
}

// Orders the next plane at the Airfield nearest the fighting. True when it was ordered, or when it is worth saving for.
export function buildPlane(state, N, ctx, role, reserve, near) {
  const cost = recruitCost(state, N.id, role);
  if (N.res.gold - cost.gold < reserve) return false;
  const M = state.map.regions, d = R => near ? (M[R.id].cx - near.cx) ** 2 + (M[R.id].cy - near.cy) ** 2 : 0;
  for (const R of ctx.sky.fields.filter(R => roomAt(state, R) > 0 && R.queue.length < 3).sort((a, b) => d(a) - d(b) || a.id - b.id))
    if (tryCmd(state, N, { type: 'recruit', region: R.id, role })) return true;
  return N.res.gold < cost.gold || N.res.wood < (cost.wood || 0);
}

// How the army changes when the enemy flies: more Ranged squads to shoot planes down, less Siege for bombers to hit.
export function armyAgainstPlanes(ctx, D, want) {
  const A = AI_AIR;
  if (!ctx.sky.foes.length || D.air <= 0) return;
  want.ranged += Math.min(A.most, ctx.sky.foes.length * A.ranged);
  if (ctx.sky.bombers) want.siege *= A.siege + (1 - A.siege) / (1 + ctx.sky.bombers);
}

// ------------------------------------------------------------ flying
export function airForce(state, N, ai, D, ctx) {
  const sky = ctx.sky; if (!sky.planes.length) return;
  shelter(state, N, ctx);
  const ready = sky.planes.filter(sq => sq.st === 'park' && sq.arm <= 0 && sq.order.kind === 'idle' && health(sq) >= AI_AIR.fit);
  if (!ready.length) return;
  const foes = foesOf(state, N.id), careful = next(state.rng) < D.counterSkill;
  for (const R of sky.fields) {
    const here = ready.filter(sq => sq.home === R.id), M = state.map.regions[R.id], bombers = here.filter(sq => sq.role === 'bomber'), fighters = here.filter(sq => sq.role === 'fighter');
    if (bombers.length) {
      const t = pickTarget(state, N, M, bombers, foes, careful);
      if (t) {
        tryCmd(state, N, { type: 'order', squads: bombers.map(q => q.id), x: t.q.x, y: t.q.y, mode: 'attack', target: t.q.id });
        // fighters go along when the enemy has some of its own to meet them
        if (sky.foes.some(q => q.role === 'fighter') && fighters.length) { tryCmd(state, N, { type: 'order', squads: fighters.map(q => q.id), x: t.q.x, y: t.q.y, mode: 'attack' }); continue; }
      }
    }
    // enemy planes in the air anywhere in reach, beyond where fighters rise by themselves
    for (const q of state._air) {
      if (!fighters.length) break;
      if (!hostile(state, N.id, q.n) || dist(q, M.cx, M.cy) > reachOf(state, N.id) * 0.8 || q.st === 'back') continue;
      const f = fighters.pop();
      tryCmd(state, N, { type: 'order', squads: [f.id], x: q.x, y: q.y, mode: 'attack', target: q.id });
    }
  }
}

// Planes leave an Airfield the enemy is about to take, for another with room.
function shelter(state, N, ctx) {
  for (const t of ctx.threats) {
    if (!has(t.R, 'airfield')) continue;
    const here = ctx.sky.planes.filter(q => q.home === t.R.id && q.st === 'park');
    if (!here.length) continue;
    let ours = 0; eachNear(state, t.M.cx, t.M.cy, 7, 1 << N.id, () => { ours++; });
    let theirs = 0; eachNear(state, t.M.cx, t.M.cy, 5, foesOf(state, N.id), () => { theirs++; });
    if (theirs < 6 || ours > theirs * 0.8) continue;
    const to = ctx.sky.fields.find(R => R !== t.R && roomAt(state, R) > 0 && !ctx.threats.some(x => x.R === R));
    if (to) { const M = state.map.regions[to.id]; tryCmd(state, N, { type: 'order', squads: here.slice(0, roomAt(state, to)).map(q => q.id), x: M.cx, y: M.cy, mode: 'attack' }); }
  }
}

// The enemy squad where bombs do the most for what it costs to get there. A careful AI looks at what would shoot at the
// planes on the way; a careless one only at the target.
function pickTarget(state, N, M, bombers, foes, careful) {
  const R = ROLES.bomber, reach = reachOf(state, N.id), dmg = R.dmg * statMult(state, N.id), n = bombers.length, at = { x: M.cx, y: M.cy };
  const speed = AIR.speed.bomber[N.age];
  let best = null, bs = AI_AIR.worth;
  for (const q of state.squads) {
    if (q.air || q.militia || q.n === 0 || !q._m.length || !hostile(state, N.id, q.n)) continue;
    const d = dist(q, at.x, at.y); if (d > reach - 1.5) continue;
    let hurt = 0;
    eachNear(state, q.x, q.y, R.splash, foes, s => {
      const k = Math.min(s.hp, dmg * COUNTER.bomber[s.role] * 0.75 * n) / s.mhp;
      hurt += k * worth(s.role) / ROLES[s.role].size;
    });
    hurt = hurt / n * (q.st === 'fight' ? AI_AIR.battle : 1);
    if (hurt <= bs) continue;
    if (careful) {
      // hits on the way in and out, shared among the planes that go together
      let guns = 0;
      eachNear(state, q.x, q.y, AIR.flak.ranged.range, foes, s => { if (s.role === 'ranged') guns += AIR.flak.ranged.hit / ROLES.ranged.cd; else if (s.role === 'patrol') guns += AIR.flak.patrol.hit; });
      for (const T of state.regions) {
        if (T.hp <= 0 || T.owner <= 0 || !(T.capital || has(T, 'fort')) || !hostile(state, N.id, T.owner)) continue;
        const W = state.map.regions[T.id], spec = towerOf(state, T.owner, T.capital);
        if (dist(q, W.cx, W.cy) < spec.range) guns += AIR.flak.tower.hit * spec.towers / spec.cd;
      }
      const lost = guns * 2 * (AIR.flak.ranged.range / speed) / n;
      if (lost > AI_AIR.risk) continue;
      hurt -= lost * worth('bomber') * 0.5;
      if (hurt <= bs) continue;
    }
    bs = hurt; best = { q, hurt };
  }
  return best;
}
