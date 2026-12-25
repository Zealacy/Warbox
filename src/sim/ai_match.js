// Full-match AI: economy, buildings, ages, army composition, attacks, defence and diplomacy.
// Deterministic (uses state.rng only) and acts only through commands, like a human player.
import { ROLES, ROLE_ORDER, RECRUIT, TICK_RATE, AGES, BUILDINGS, ECON, PERSONALITIES, DIFFICULTY, FORT, KEEP, DIPLOMACY, TRADE, ALLIANCE, AI_NAVY } from '../config.js';
import { next } from '../core/rng.js';
import { setMatchAI, issue, tryCmd, power } from './ai.js';
import { hostile, atWar, eachNear, blockaded } from './units.js';
import { isShip } from './ships.js';
import { isPlane } from './planes.js';
import { lookToSea, shipToBuild, buildShip, holdLanding, navy } from './ai_navy.js';
import { lookToSky, fieldToBuild, planeToBuild, buildPlane, armyAgainstPlanes, airForce } from './ai_air.js';
import { incomeOf, ownedRegions, claimCost, buildingCost, recruitCost, ageCost, developCost, canAfford, feed, nameOf, setWar, enemyNearTown, towardCentre, claimDistance, has as hasB, freeSlots, econYield, markBetrayal, regionAtPoint } from './world.js';
import { maxLevel, claimsAtOnce, queueSize, upkeepMult, doctrineOffer, doctrineParent, freeRegions } from './ages.js';
const m0 = state => state.map;
const AI_HOARD_MAX = 2;   // a gold hoard at most doubles the army an AI is willing to keep

// Armies are counted without warships and planes: those have an AI of their own (ai_navy.js, ai_air.js).
const apart = role => isShip(role) || isPlane(role);
function armyPower(state, n) { let p = 0; for (const s of state.soldiers) if (s.n === n && !apart(s.role)) p += power(s); return p; }
function powerNear(state, x, y, r, pred) {
  let nations = 0, p = 0;
  for (let n = 0; n < state.nations.length; n++) if (pred(n)) nations |= 1 << n;
  if (nations) eachNear(state, x, y, r, nations, s => { if (!isShip(s.role)) p += power(s); });
  return p;
}

function analyze(state, N) {
  const m = state.map, own = ownedRegions(state, N.id), ownSet = new Set(own.map(R => R.id));
  const enemies = state.nations.filter(o => o.id > 0 && o.alive && o.id !== N.id && hostile(state, N.id, o.id));
  const frontier = own.filter(R => m.regions[R.id].adj.some(a => { const o = state.regions[a].owner; return o > 0 && o !== N.id; }));
  // a coastal region facing an enemy across a strait is a front too
  for (const R of own) if (!frontier.includes(R) && m.regions[R.id].seaAdj.some(a => { const o = state.regions[a].owner; return o > 0 && o !== N.id && hostile(state, N.id, o); })) frontier.push(R);
  const threats = [];
  for (const R of own) {
    const M = m.regions[R.id];
    const p = powerNear(state, M.cx, M.cy, 7, n => n !== N.id && hostile(state, N.id, n) && n !== 0);
    if (p > 0) threats.push({ R, M, p });
  }
  const squads = state.squads.filter(sq => sq.n === N.id && !sq.militia && !sq.ship && !sq.air);
  // islands: where we hold land, and where we have a harbour to sail from
  const islands = new Set(own.map(R => m.regions[R.id].island)), ports = new Set();
  const docks = own.filter(R => hasB(R, 'harbour') && m.regions[R.id].dock >= 0);
  for (const R of own) if (hasB(R, 'harbour') && !blockaded(state, R)) ports.add(m.regions[R.id].island);
  // a place is in reach when it shares an island with our land, or when we can sail from somewhere
  const inReach = M => islands.has(M.island) || ports.size > 0;
  const ctx = { own, ownSet, enemies, frontier, threats, squads, islands, ports, docks, inReach, inc: N.inc && N.inc.regions !== undefined ? N.inc : incomeOf(state, N.id) };
  ctx.sea = lookToSea(state, N, ctx);
  ctx.sky = lookToSky(state, N, ctx);
  return ctx;
}

export function matchAI(state, N, ai, D, P) {
  const ctx = analyze(state, N);
  ai.mood = ai.mood || {};
  if (N.pending) chooseDoctrine(state, N, ai, ctx);
  if (state.mode === 'sp' && state.tick % (TICK_RATE * 6) < Math.round(D.think * TICK_RATE) + 1) diplomacy(state, N, ai, D, P, ctx);
  defend(state, N, ai, ctx);
  economy(state, N, ai, D, P, ctx);
  military(state, N, ai, D, P, ctx);
  navy(state, N, ai, D, ctx);
  airForce(state, N, ai, D, ctx);
}

// ------------------------------------------------------------ doctrines
// Each of the three doctrines on offer scores the personality's lean towards its kind (PERSONALITIES[].lean), plus how
// well it suits the nation right now (doctrineFit), plus a little for a follow-up, so a nation tends to stay on a line
// it started, plus a little chance, so two matches don't play out alike. With nothing pulling elsewhere each
// personality takes its favourite kind (the lean leads by more than the chance can make up); an army out in enemy land,
// a shortage of food or an enemy inside the borders can tip it to another. Any nation that is losing land under attack
// digs in, taking whatever defence doctrine it is offered.
const FOLLOW_UP = 0.1, CHANCE = 0.25;

// How well each line of doctrines (named by its first doctrine) suits the nation's situation, 0 to about 0.8. Each one
// stays near 0 in an ordinary match and rises only when its reason is plain to see, so it can outweigh a personality's lean.
export function doctrineFit(state, N, ctx = analyze(state, N)) {
  let mine = 0, abroad = 0, shock = 0, count = 0;
  for (const s of state.soldiers) {
    if (s.n !== N.id || apart(s.role)) continue;
    mine += power(s); count++;
    if (s.role === 'shock') shock++;
    const R = regionAtPoint(state, s.x, s.y);
    if (R && R.owner > 0 && R.owner !== N.id) abroad++;
  }
  if (count) { abroad /= count; shock /= count; }                           // shares of our army
  const rivals = new Set(ctx.enemies.map(o => o.id));                       // our neighbours and anyone at war with us
  for (const R of ctx.frontier) for (const a of state.map.regions[R.id].adj) { const o = state.regions[a].owner; if (o > 0 && o !== N.id) rivals.add(o); }
  let rival = 0; for (const o of rivals) rival = Math.max(rival, armyPower(state, o));
  const outmatched = Math.min(4, rival / (mine + 1));                       // above 1: one of them has the bigger army
  const threat = Math.min(3, ctx.threats.reduce((a, t) => a + t.p, 0) / (mine + 1));   // enemy strength inside our land, against our army
  const war = ctx.enemies.some(o => atWar(state, N.id, o.id));
  let trade = 0, forts = 0; for (const R of ctx.own) { trade += hasB(R, 'market') + hasB(R, 'harbour'); forts += hasB(R, 'fort'); }
  const hungry = ctx.inc.food < ctx.inc.upkeep * 0.1;                        // the army eats nearly all the food we grow
  const over = Math.max(0, ctx.own.length - freeRegions(state, N.id));
  return {
    conscription: Math.min(0.6, Math.max(0, outmatched - 1.15) * 0.7),       // a neighbour's army is bigger: more troops, sooner
    fortified: Math.min(0.6, threat * 0.7) + Math.min(0.2, forts * 0.1),      // walls where the enemy already is
    mercantile: Math.min(0.35, trade * 0.12),                                 // markets and harbours to make the most of
    supply: Math.min(0.7, Math.max(0, abroad - 0.2) * 1.3),                   // an army fighting far from home
    trenches: Math.min(0.7, threat * 0.9),                                    // the fighting is on our own land
    industry: Math.min(0.5, Math.max(0, ctx.own.length - 8) * 0.07),          // a big nation
    blitz: Math.min(0.3, Math.max(0, shock - 0.1) * 3) + (war && outmatched < 0.8 ? Math.min(0.5, 0.1 + abroad * 0.6) : 0),   // horse and tanks, and the upper hand in enemy land
    homeguard: outmatched > 1.3 ? Math.min(0.7, (outmatched - 1.2) * 0.5 + threat * 0.5) : 0,   // outnumbered at home
    planned: (hungry ? 0.6 : 0) + Math.min(0.5, over * 0.12),                 // short of food, or more land than is free
  };
}
const lineOf = id => { while (doctrineParent(id)) id = doctrineParent(id); return id; };

function chooseDoctrine(state, N, ai, ctx) {
  const opts = doctrineOffer(N.doctrines, N.pending);
  if (!opts.length) return;
  const losing = ctx.threats.length > 0 && ctx.own.length < (N.stats.peak || 0) * 0.7;
  let pick = losing && opts.find(d => d.kind === 'defence');
  if (!pick) {
    const lean = (PERSONALITIES[ai.personality] || PERSONALITIES.opportunist).lean, fit = doctrineFit(state, N, ctx);
    let best = -1;
    for (const d of opts) {
      const score = lean[d.kind] + (fit[lineOf(d.id)] || 0) + (doctrineParent(d.id) ? FOLLOW_UP : 0) + CHANCE * next(state.rng);
      if (score > best) { best = score; pick = d; }
    }
  }
  tryCmd(state, N, { type: 'doctrine', id: pick.id });
}

// ------------------------------------------------------------ defence
function defend(state, N, ai, ctx) {
  repel(state, N, ctx);
  if (!ctx.threats.length) return;
  ctx.threats.sort((a, b) => b.p - a.p || a.R.id - b.R.id);
  const t = ctx.threats[0];
  // pull the nearest free squads (not already fighting) to the threatened town
  const free = ctx.squads.filter(sq => sq.st !== 'fight' && sq.st !== 'rout' && sq.st !== 'reform')
    .map(sq => ({ sq, d: (sq.x - t.M.cx) ** 2 + (sq.y - t.M.cy) ** 2 })).sort((a, b) => a.d - b.d || a.sq.id - b.sq.id);
  let sent = 0, need = t.p * 1.3;
  const chosen = [];
  for (const { sq } of free) { if (sent >= need) break; chosen.push(sq.id); sent += sq._m.reduce((a, s) => a + power(s), 0); }
  if (chosen.length) { tryCmd(state, N, { type: 'order', squads: chosen, x: t.M.cx, y: t.M.cy + 0.5 * towardCentre(m0(state), t.M)[1], mode: 'attack' }); ai.defending = state.tick; }
}

// Warships off one of our towns: siege guns and archers near by go down to the shore. (Swords cannot reach a ship.)
function repel(state, N, ctx) {
  const r = ctx.sea.raiders[0]; if (!r) return;
  const M = state.map.regions[r.R.id], w = state.map.w, at = M.pier >= 0 ? { x: (M.pier % w) + 0.5, y: Math.floor(M.pier / w) + 0.5 } : { x: M.cx, y: M.cy };
  const near = ctx.squads.filter(sq => (sq.role === 'siege' || sq.role === 'ranged') && (sq.st === 'idle' || sq.st === 'move') && !sq.order.sea && (sq.x - at.x) ** 2 + (sq.y - at.y) ** 2 < 400 && !((sq.order.rx - at.x) ** 2 + (sq.order.ry - at.y) ** 2 < 9));
  const go = near.sort((a, b) => (b.role === 'siege') - (a.role === 'siege') || a.id - b.id).slice(0, 3);
  if (go.length) tryCmd(state, N, { type: 'order', squads: go.map(sq => sq.id), x: at.x, y: at.y, mode: 'attack' });
}

// ------------------------------------------------------------ economy
function economy(state, N, ai, D, P, ctx) {
  const m = state.map, inc = ctx.inc, own = ctx.own;
  const threatened = ctx.threats.length > 0;
  const soldiers = state.soldiers.filter(s => s.n === N.id && !apart(s.role)).length;
  // 0. trade a surplus for whatever runs short, keeping enough of everything for the next age
  const K = ['food', 'wood', 'gold'], nextAge = (!ai.noAge && ageCost(state, N.id)) || {};
  const keep = k => Math.max(k === 'food' ? 250 : 200, (nextAge[k] || 0) * 1.15);
  const spare = K.filter(k => N.res[k] >= keep(k) + TRADE.lot).sort((a, b) => (N.res[b] - keep(b)) - (N.res[a] - keep(a)) || K.indexOf(a) - K.indexOf(b))[0];
  const short = K.filter(k => N.res[k] < keep(k)).sort((a, b) => (keep(b) - N.res[b]) - (keep(a) - N.res[a]) || K.indexOf(a) - K.indexOf(b))[0];
  if (spare && short && spare !== short) tryCmd(state, N, { type: 'trade', give: spare, get: short });
  // a warship is due: its wood comes before another market or mill, and spare gold buys what is missing
  const pressed = ctx.threats.reduce((a, t) => a + t.p, 0) > armyPower(state, N.id) * AI_NAVY.pressed;   // a small raid does not stop the shipyards
  const ship = !pressed && shipToBuild(state, N, D, ctx, soldiers), hull = ship ? recruitCost(state, N.id, ship) : null;
  if (hull && N.res.wood < hull.wood && N.res.gold >= hull.gold + TRADE.lot) tryCmd(state, N, { type: 'trade', give: 'gold', get: 'wood' });
  // 1. claim land
  const claiming = state.regions.filter(R => R.claim && R.claim.by === N.id).length;
  const want = Math.round((6 + state.tick / (TICK_RATE * 40)) * P.expand * D.expand);
  if (claiming < claimsAtOnce(state, N.id) && own.length < want) {
    // favour the kind of land whose income lags behind the others
    const gross = { food: inc.food + (inc.upkeep || 0), wood: inc.wood, gold: inc.gold }, tot = Math.max(0.1, gross.food + gross.wood + gross.gold);
    const need = {}; for (const k of K) need[k] = (0.34 - gross[k] / tot) * 12 + (k === 'food' && inc.food < 1 ? 2 : 0);
    const cands = [];
    for (const R of state.regions) {
      if (R.owner !== 0 || R.camp || R.claim) continue;
      const M = m.regions[R.id];
      const dist = claimDistance(state, R.id, N.id);   // 2: a region beyond a free one, from the Modern Age
      if (!dist) continue;
      const cap = m.regions[N.capital];
      let score = 10 - Math.sqrt((M.cx - cap.cx) ** 2 + (M.cy - cap.cy) ** 2) * 0.12 + (M.rich ? 4 : 0) - (dist - 1) * 2;
      score += need[M.type] || 0;
      if (enemyNearTown(state, R, N.id, 5)) score -= 20;
      cands.push({ R, score });
    }
    cands.sort((a, b) => b.score - a.score || a.R.id - b.R.id);
    for (const c of cands.slice(0, 2)) if (tryCmd(state, N, { type: 'claim', region: c.R.id })) break;
    // boxed in on our island while free land lies across the water: a harbour is the way out
    if (!cands.length && state.regions.some(R => R.owner === 0 && !R.claim && m.regions[R.id].seaAdj.some(a => state.regions[a].owner === N.id))) ai.needHarbour = state.tick;
  }
  // 2. advance age when rich enough (tech-loving personalities first)
  if (!N.ageUp && !N.pending && N.age < 3 && !threatened && !ai.noAge) {
    const cost = ageCost(state, N.id);
    if (cost && canAfford(N, cost) && (soldiers >= (20 + N.age * 15) / P.tech || P.tech > 1.2)) tryCmd(state, N, { type: 'age' });
  }
  // 3. buildings: barracks on the front, forts at the border, markets inside, a workshop once rich
  const free = own.filter(R => freeSlots(state, R) > 0);
  const has = k => own.filter(R => hasB(R, k) || (R.build && R.build.kind === k)).length;
  const frontSet = new Set(ctx.frontier.map(R => R.id));
  const pick = (list, pref) => list.sort((a, b) => pref(b) - pref(a) || a.id - b.id)[0];
  const targetRegion = ai.target >= 0 ? m.regions[ai.target] : null;
  const distTo = (R, M2) => M2 ? Math.sqrt((m.regions[R.id].cx - M2.cx) ** 2 + (m.regions[R.id].cy - M2.cy) ** 2) : 0;
  if (free.length) {
    const wantBarracks = 1 + Math.floor(own.length / 7) + (N.res.gold > 1200 ? 2 : 0);
    const wantWorkshop = (N.age >= 1 || P.favour === 'siege') && own.length >= 5 ? 1 : 0;
    const wantForts = Math.floor(ctx.frontier.length * 0.35 * P.forts);
    const wantMarkets = Math.floor(own.length * 0.18 * P.markets);
    // farms when the army eats most of the food, lumber mills when wood runs short (with a wood surplus they wait)
    const foodTight = inc.food < 1.5 + soldiers * 0.01, woodTight = N.res.wood < 250 && inc.wood < 2.5;
    const wantFarms = Math.floor(own.length * 0.14) + (foodTight ? 1 : 0);
    const wantMills = Math.floor(own.length * 0.1) + (woodTight ? 1 : 0);
    // a harbour on every island we hold land on, once boats matter (an archipelago, no free land, or a foe over the water)
    const seaMatters = state.mapOpts.type === 'islands' || (ai.needHarbour !== undefined && state.tick - ai.needHarbour < TICK_RATE * 60);
    const portless = seaMatters ? [...ctx.islands].filter(i => !ctx.ports.has(i) && !own.some(R => R.build && R.build.kind === 'harbour' && m.regions[R.id].island === i)) : [];
    const order = [];
    if (portless.length && has('harbour') < 4 && (own.length >= 2 || ai.needHarbour !== undefined)) order.push('harbour');
    if (has('barracks') < wantBarracks) order.push('barracks');
    if (has('workshop') < wantWorkshop) order.push('workshop');
    const strip = !pressed && fieldToBuild(state, N, ai, D, ctx, soldiers, targetRegion);
    if (strip) order.push('airfield');
    if (has('fort') < wantForts && ctx.enemies.length) order.push('fort');
    if (has('barracks') >= 1) {   // farms and mills come after the first barracks
      if (has('farm') < wantFarms && foodTight) order.push('farm');
      if (has('market') < wantMarkets) order.push('market');
      if (has('farm') < wantFarms) order.push('farm');
      if (has('lumber') < wantMills) order.push('lumber');
    } else if (has('market') < wantMarkets) order.push('market');
    for (const kind of order) {
      let R;
      if (hull && ECON[kind] && N.res.wood < hull.wood + buildingCost(state, N.id, kind).wood) continue;
      if (kind === 'harbour') {
        // on an island without one, where most of our squads stand, facing the most land we do not hold
        const here = new Map(); for (const sq of ctx.squads) { const r = m.region[Math.floor(sq.y) * m.w + Math.floor(sq.x)]; if (r >= 0) here.set(m.regions[r].island, (here.get(m.regions[r].island) || 0) + 1); }
        R = pick(free.filter(X => m.regions[X.id].pier >= 0 && portless.includes(m.regions[X.id].island)),
          X => (here.get(m.regions[X.id].island) || 0) * 2 + m.regions[X.id].seaAdj.filter(a => state.regions[a].owner !== N.id).length * 3 + X.level);
      } else if (kind === 'airfield') R = strip;
      else if (kind === 'barracks' || kind === 'workshop') R = pick(free.filter(X => !hasB(X, kind)), X => (frontSet.has(X.id) ? 5 : 0) - distTo(X, targetRegion) * 0.1 + X.level);
      else if (kind === 'fort') R = pick(free.filter(X => frontSet.has(X.id) && !hasB(X, kind)), X => X.level + (state.map.regions[X.id].rich ? 2 : 0));
      else R = pick(free.filter(X => !frontSet.has(X.id) && !hasB(X, kind)), X => econYield(state, X, kind) * 2 + (state.map.regions[X.id].slots > 1 ? 1 : 0));
      if (R && hasB(R, kind)) continue;
      if (R && tryCmd(state, N, { type: 'build', region: R.id, kind })) break;
      if (R && !ECON[kind]) break;   // a military building has a place but not the money yet: save for it, not a cheaper mill
    }
  }
  // 4. a rich nation develops its towns (prefer food when the army is hungry, then the biggest towns: a level 4 town
  // earns most, and in the Modern Age it gains a building slot)
  const top = maxLevel(state, N.id);
  const dev = own.filter(R => R.level < top).sort((a, b) => (m.regions[b.id].type === 'food') - (m.regions[a.id].type === 'food') || b.level - a.level || a.id - b.id)[0];
  if (dev) {
    const c = developCost(state, N.id, dev);
    if (N.res.food > c.food + 150 && N.res.wood > c.wood + 80) tryCmd(state, N, { type: 'develop', region: dev.id });
  }
  // 5. recruit up to what food can feed
  const upkeepPer = 0.03 * upkeepMult(state, N.id);
  // a food stockpile feeds extra soldiers for a while; a gold hoard raises the army we are willing to keep
  let crews = 0; for (const sq of [...ctx.sea.ships, ...ctx.sky.planes]) crews += RECRUIT[sq.role].upkeep * upkeepMult(state, N.id);   // what the ships and planes eat is not there for soldiers
  const sustainable = Math.max(10, (inc.food + (inc.upkeep || 0) - crews + N.res.food / 300) / upkeepPer * 0.85);
  // save for the next age once the army is decent (nations that care little for tech wait for a bigger one)
  const minArmy = (28 + N.age * 22) / Math.min(1, P.tech);
  const saving = !ai.noAge && !N.ageUp && !N.pending && N.age < 3 && soldiers >= minArmy && !threatened && state.tick > TICK_RATE * 120;
  const reserveForAge = saving ? (ageCost(state, N.id) || {}).gold || 0 : 0;
  const hoard = Math.min(AI_HOARD_MAX, 1 + Math.max(0, N.res.gold - reserveForAge - 1000) / 2000);
  const cap = Math.min(sustainable, (20 + state.tick / (TICK_RATE * 4)) * P.aggression * (threatened ? 1.5 : 1) * hoard, ai.maxArmy || Infinity);
  if (ship && N.res.food > 5 && buildShip(state, N, ctx, ship, reserveForAge, targetRegion)) return;
  const plane = !pressed && N.res.food > 5 && planeToBuild(state, N, D, ctx, soldiers);
  if (plane && buildPlane(state, N, ctx, plane, reserveForAge, targetRegion)) return;
  if (soldiers < cap && N.res.food > 5) {
    const role = chooseRole(state, N, ai, D, P, ctx);
    const deep = queueSize(state, N.id) > 5 ? 3 : 2;   // longer queues in the Modern Age
    const spots = own.filter(R => (role === 'siege' ? hasB(R, 'workshop') : R.capital || hasB(R, 'barracks')) && R.queue.length < deep);
    const near = targetRegion || (ctx.threats[0] && ctx.threats[0].M);
    spots.sort((a, b) => distTo(a, near) - distTo(b, near) || a.id - b.id);
    for (const R of spots) {
      const cost = recruitCost(state, N.id, role);
      if (reserveForAge && N.res.gold - (cost.gold || 0) < reserveForAge && !threatened) break;
      if (tryCmd(state, N, { type: 'recruit', region: R.id, role })) break;
    }
  }
}

function chooseRole(state, N, ai, D, P, ctx) {
  const mine = { line: 0, ranged: 0, shock: 0, siege: 0 }, theirs = { line: 0, ranged: 0, shock: 0, siege: 0 };
  for (const s of state.soldiers) {
    if (apart(s.role)) continue;
    if (s.n === N.id) mine[s.role] += ROLES[s.role].hp / 100;
    else if (s.n > 0 && hostile(state, N.id, s.n)) theirs[s.role] += ROLES[s.role].hp / 100;
  }
  const want = { line: 0.34, ranged: 0.28, shock: 0.22, siege: 0.1 };
  want[P.favour] += 0.14;
  if (next(state.rng) < D.counterSkill) {
    const tot = theirs.line + theirs.ranged + theirs.shock + theirs.siege || 1;
    want.shock += theirs.ranged / tot * 0.5 + theirs.siege / tot * 0.3;
    want.line += theirs.shock / tot * 0.6;
    want.ranged += theirs.line / tot * 0.5;
  }
  const hasWorkshop = state.regions.some(R => R.owner === N.id && hasB(R, 'workshop'));
  const forts = state.regions.some(R => R.owner > 0 && R.owner !== N.id && hostile(state, N.id, R.owner) && R.hp > 0);
  if (forts) want.siege += 0.12;
  armyAgainstPlanes(ctx, D, want);
  if (ctx.sea.raiders.length) { want.siege += 0.15; want.ranged += 0.1; }   // guns and archers to drive ships off
  if (!hasWorkshop) want.siege = 0;
  const total = mine.line + mine.ranged + mine.shock + mine.siege || 1;
  let best = 'line', bv = -Infinity;
  for (const r of ROLE_ORDER) { const v = want[r] - mine[r] / total + next(state.rng) * 0.05; if (v > bv && want[r] > 0) { bv = v; best = r; } }
  return best;
}

// ------------------------------------------------------------ military
function military(state, N, ai, D, P, ctx) {
  const m = state.map;
  if (ai.target === undefined) ai.target = -1;
  const ready = ctx.squads.filter(sq => sq.st === 'idle' || sq.st === 'move');
  const myPower = ctx.squads.reduce((a, sq) => a + sq._m.reduce((b, s) => b + power(s), 0), 0);
  // bandit camps next to our land are worth clearing for loot when we are not at war
  const warTargets = ctx.enemies.filter(o => o.id > 0);
  if (!warTargets.length) {
    const camp = state.regions.find(R => R.camp && (m.regions[R.id].adj.some(a => state.regions[a].owner === N.id) || (ctx.ports.size && m.regions[R.id].seaAdj.some(a => state.regions[a].owner === N.id))));
    if (camp && ready.length) {
      const M = m.regions[camp.id];
      const def = powerNear(state, M.cx, M.cy, 6, n => n === 0);
      if (myPower > def * 2.2 * D.attackRatio) { tryCmd(state, N, { type: 'order', squads: ready.map(s => s.id), x: M.cx, y: M.cy, mode: 'attack' }); return; }
    }
    // gather at the capital's front door
    const cap = m.regions[N.capital];
    const idleFar = ctx.squads.filter(sq => sq.st === 'idle' && (sq.x - cap.cx) ** 2 + (sq.y - cap.cy) ** 2 > 64 && !camp);
    if (idleFar.length && state.tick % (TICK_RATE * 10) < TICK_RATE * D.think) tryCmd(state, N, { type: 'order', squads: idleFar.map(s => s.id), x: cap.cx, y: cap.cy + 2.5 * towardCentre(m, cap)[1], mode: 'attack' });
    return;
  }
  // choose a target town: weakest valuable enemy region touching our land, or their capital when strong
  const cands = [];
  let overSea = false;
  for (const R of state.regions) {
    if (R.owner <= 0 || !warTargets.some(o => o.id === R.owner)) continue;
    const M = m.regions[R.id];
    if (!ctx.inReach(M)) { overSea = true; continue; }   // across the water and no harbour yet
    const touching = M.adj.some(a => state.regions[a].owner === N.id) || M.seaAdj.some(a => state.regions[a].owner === N.id);
    const def = powerNear(state, M.cx, M.cy, 7, n => n === R.owner || (n > 0 && !hostile(state, R.owner, n) && n !== N.id)) + (R.hp > 0 ? R.hp / 60 : 0);
    let score = (touching ? 6 : 0) + R.level * 1.5 + (M.rich ? 2 : 0) + (R.capital ? 8 : 0) - def * 0.15;
    const cap = m.regions[N.capital];
    score -= Math.sqrt((M.cx - cap.cx) ** 2 + (M.cy - cap.cy) ** 2) * 0.08;
    cands.push({ R, M, def, score });
  }
  if (overSea) ai.needHarbour = state.tick;
  if (!cands.length) return;
  cands.sort((a, b) => b.score - a.score || a.R.id - b.R.id);
  const T = cands[0];
  ai.target = T.R.id;
  const hasSiege = ctx.squads.some(sq => sq.role === 'siege');
  const wallsBlock = T.R.hp > 0 && !hasSiege && T.R.hp > myPower * 30;
  const ratio = myPower / Math.max(1, T.def);
  const attacking = ctx.squads.filter(sq => sq.order.kind === 'move' && sq.order.attack && (sq.order.rx - T.M.cx) ** 2 + (sq.order.ry - T.M.cy) ** 2 < 9);
  const soldiers = state.soldiers.filter(s => s.n === N.id && !apart(s.role)).length;
  const sustainable = ((N.inc.food || 0) + (N.inc.upkeep || 0)) / (0.03 * upkeepMult(state, N.id)) * 0.85;
  const committed = state.totalWar || soldiers >= sustainable * 0.85 || N.res.gold > 2000;
  // a landing waits while our gunships shell the town
  const across = ready.length > 0 && !ready.some(sq => { const r = m.region[Math.floor(sq.y) * m.w + Math.floor(sq.x)]; return r >= 0 && m.regions[r].island === T.M.island; });
  const strong = ratio >= (committed ? 0.85 : D.attackRatio / P.aggression) && !wallsBlock;
  if (strong && !(across && holdLanding(state, N, ai, ctx, T))) {
    const go = ready.filter(sq => !attacking.includes(sq));
    if (go.length) tryCmd(state, N, { type: 'order', squads: go.map(s => s.id), x: T.M.cx, y: T.M.cy + 0.6 * towardCentre(m, T.M)[1], mode: 'attack' });
  } else {
    // stage at our town nearest the target and wait for reinforcements
    let best = null, bd = Infinity;
    for (const R of ctx.own) { const M = m.regions[R.id], d = (M.cx - T.M.cx) ** 2 + (M.cy - T.M.cy) ** 2; if (d < bd) { bd = d; best = M; } }
    if (best) {
      const stray = ctx.squads.filter(sq => sq.st === 'idle' && (sq.x - best.cx) ** 2 + (sq.y - best.cy) ** 2 > 25);
      if (stray.length) tryCmd(state, N, { type: 'order', squads: stray.map(s => s.id), x: best.cx + (T.M.cx - best.cx) * 0.15, y: best.cy + (T.M.cy - best.cy) * 0.15 + 0.8 * towardCentre(m, best)[1], mode: 'attack' });
    }
  }
}

// ------------------------------------------------------------ diplomacy (single player)
const LINES = {
  weak: ['Your borders look thin. We will take what you cannot hold.', 'Your army is small. That is a mistake.'],
  grudge: ['You took our land. We have not forgotten.', 'You broke faith with us. Now you pay.'],
  land: ['Our borders press together. There is room for only one of us.', 'We need your land more than you do.'],
  chance: ['You are busy with another war. This is our chance.', 'While your army is away, we strike.'],
  power: ['You grow too strong. We will stop you before it is too late.'],
  finale: ['Only one of us can rule this land.', 'The time for peace is over.'],
};
function say(state, kind, salt) { const l = LINES[kind]; return l[(state.tick + salt) % l.length]; }

function diplomacy(state, N, ai, D, P, ctx) {
  const m = state.map, myPow = armyPower(state, N.id) + 1;
  const minWarTick = Math.round(({ easy: 260, normal: 170, hard: 120 }[ai.difficulty] || 170) / P.aggression) * TICK_RATE;
  const regionsOf = n => state.regions.filter(R => R.owner === n).length;
  const neighbours = new Set();
  const overSea = state.mapOpts.type === 'islands' || ctx.ports.size > 0;   // shores facing each other count once boats matter
  for (const R of ctx.own) for (const a of (overSea ? [...m.regions[R.id].adj, ...m.regions[R.id].seaAdj] : m.regions[R.id].adj)) { const o = state.regions[a].owner; if (o > 0 && o !== N.id) neighbours.add(o); }
  const avgRegions = state.nations.filter(o => o.id > 0 && o.alive).reduce((a, o) => a + regionsOf(o.id), 0) / Math.max(1, state.nations.filter(o => o.id > 0 && o.alive).length);
  // answer offers made to us
  for (const O of state.nations) {
    if (!O.offer || O.offer.to !== N.id || !O.alive) continue;
    const theirPow = armyPower(state, O.id) + 1;
    let accept;
    // a nation that is crushing a neighbour fights on and takes its land; any other war can end in peace
    if (O.offer.kind === 'peace') accept = myPow / theirPow < 1.3 * P.warRatio || !neighbours.has(O.id);
    else accept = (N.grudges && N.grudges[O.id] || 0) < 1 && state.nations.some(E => E.id > 0 && E.alive && atWar(state, N.id, E.id) && atWar(state, O.id, E.id)) || P.allyBias > 1.2;
    issue(state, { p: N.id, type: 'diplo', target: O.id, action: accept ? 'accept' : 'decline' });
  }
  const aliveCount = state.nations.filter(o => o.id > 0 && o.alive).length;
  const finale = state.totalWar || aliveCount <= 2;
  // an alliance holds only while someone outside it is left to fight (else nobody would ever fight again)
  const blocOnly = state.nations.every(o => o.id <= 0 || !o.alive || o.id === N.id || N.rel[o.id] === 'ally');
  for (const T of state.nations) {
    if (T.id <= 0 || T.id === N.id || !T.alive) continue;
    const theirPow = armyPower(state, T.id) + 1, ratio = myPow / theirPow;
    const war = atWar(state, N.id, T.id), ally = N.rel[T.id] === 'ally';
    const grudge = (N.grudges && N.grudges[T.id]) || 0;
    // mood shown in the diplomacy panel
    ai.mood[T.id] = war ? (ratio > 1.3 ? 'You will not last long.' : ratio < 0.6 ? 'We would welcome peace.' : 'Steel answers steel.')
      : ally ? 'Friends stand together.' : ratio > P.warRatio && neighbours.has(T.id) ? 'We are watching your border.' : grudge ? 'We remember what you did.' : 'We have no quarrel with you.';
    if (war) {
      const since = (ai.warSince && ai.warSince[T.id]) || 0;
      if (ratio < P.peaceRatio && state.tick - since > DIPLOMACY.minWar * TICK_RATE && (!N.offer || N.offer.to !== T.id) && next(state.rng) < 0.5) {
        issue(state, { p: N.id, type: 'diplo', target: T.id, action: 'peace' });
        feed(state, N.id, `${N.name} asks ${T.name} for peace: "Our armies are spent."`, 'diplo');
      }
      continue;
    }
    if (ally && !blocOnly && !(finale && aliveCount <= 2)) continue;
    if (state.tick < minWarTick || (!finale && ((ai.truce && ai.truce[T.id] > state.tick) || (T.ai && T.ai.truce && T.ai.truce[N.id] > state.tick)))) continue;
    let reason = null;
    const otherWar = state.nations.some(E => E.id > 0 && E.alive && E.id !== N.id && atWar(state, T.id, E.id));
    if (finale) reason = 'finale';
    else if (grudge >= 2 && ratio > 0.8) reason = 'grudge';
    else if (neighbours.has(T.id) && ratio > P.warRatio) reason = ratio > P.warRatio * 1.4 ? 'weak' : 'land';
    else if (otherWar && ai.personality === 'opportunist' && ratio > 0.9) reason = 'chance';
    else if (regionsOf(T.id) > avgRegions * 1.7 && regionsOf(T.id) > 8 && ratio > 0.7 && T.human) reason = 'power';
    if (reason && (finale || atWarCount(state, N.id) === 0) && next(state.rng) < (finale ? 0.8 : DIPLOMACY.declareChance)) {
      const text = say(state, reason, N.id);
      setWar(state, N.id, T.id, true); N.rel[T.id] = T.rel[N.id] = 'war';
      if (ally) markBetrayal(state, N.id, T.id);
      markWar(state, N, T);
      feed(state, N.id, `${N.name} declares war on ${T.name}: "${text}"`, 'war');
      state.events.push({ type: 'war', a: N.id, b: T.id, reason: `${N.name}: "${text}"` });
      // allies are called in
      for (const A of state.nations) if (A.id > 0 && A.alive && A.id !== N.id && A.rel[T.id] === 'ally' && !atWar(state, A.id, N.id)) {
        setWar(state, A.id, N.id, true); A.rel[N.id] = N.rel[A.id] = 'war';
        feed(state, A.id, `${A.name} joins the war to defend its ally ${T.name}.`, 'war');
      }
      break;
    }
    // alliances against a shared enemy
    const shared = state.nations.find(E => E.id > 0 && E.alive && E.id !== T.id && atWar(state, N.id, E.id) && atWar(state, T.id, E.id));
    if (shared && !ally && next(state.rng) < 0.3 * P.allyBias && (!N.offer || N.offer.to !== T.id)) {
      issue(state, { p: N.id, type: 'diplo', target: T.id, action: 'ally' });
      feed(state, N.id, `${N.name} proposes an alliance to ${T.name} against ${shared.name}.`, 'diplo');
    }
    // merchants offer alliances for the trade, now and then, to nations they hold nothing against
    else if (!ally && !grudge && P.allyBias > 1.2 && state.tick > minWarTick && !(ai.asked && ai.asked[T.id] > state.tick)
      && (!N.offer || N.offer.to !== T.id) && next(state.rng) < 0.25) {
      ai.asked = ai.asked || {}; ai.asked[T.id] = state.tick + ALLIANCE.offerEvery * TICK_RATE;
      issue(state, { p: N.id, type: 'diplo', target: T.id, action: 'ally' });
      feed(state, N.id, `${N.name} wants to trade with ${T.name} and offers an alliance.`, 'diplo');
    }
  }
}
function markWar(state, A, B) {
  for (const [X, Y] of [[A, B], [B, A]]) if (X.ai) { X.ai.warSince = X.ai.warSince || {}; X.ai.warSince[Y.id] = state.tick; }
}
function atWarCount(state, n) { let c = 0; for (const o of state.nations) if (o.id > 0 && o.alive && atWar(state, n, o.id)) c++; return c; }

setMatchAI(matchAI);
