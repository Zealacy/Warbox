// Every player and AI action is a command: validated, then applied inside the simulation tick.
// validate() returns null when allowed, or a sentence saying why not (shown on disabled buttons).
import { ROLES, BUILDINGS, AGES, TICK_RATE, UNIT_NAMES, DIPLOMACY, TRADE, AIR } from '../config.js';
import { orderSquads, hostile, atWar } from './units.js';
import { orderShips, isShip } from './ships.js';
import { orderPlanes, planeRefusal, roomAt, isPlane } from './planes.js';
import { claimCost, buildingCost, recruitCost, ageCost, developCost, canAfford, pay, shortfall, claimDistance, acrossTheSea, enemyNearTown,
  feed, nameOf, allied as friends, setWar, eliminate, has, freeSlots, slotsOf, markBetrayal, forgive, strengthen } from './world.js';
import { perk, maxLevel, claimsAtOnce, queueSize, claimTicks, buildTicks, recruitTicks, tradeGet, doctrineRefusal } from './ages.js';

export function validate(state, c) {
  const N = state.nations[c.p];
  if (!N || !N.alive) return 'Your nation has fallen.';
  if (state.over) return 'The match is over.';
  switch (c.type) {
    case 'order': {
      if (!Array.isArray(c.squads) || !c.squads.length) return 'Select a squad first.';
      const sent = state.squads.filter(o => o.n === c.p && c.squads.includes(o.id)), planes = sent.filter(o => o.air);
      if (planes.length && planes.length === sent.length) { const no = planeRefusal(state, planes, +c.x, +c.y, c.mode, c.target); if (no) return no; }
      if (c.target === undefined && c.mode !== 'escort') return null;
      // warships or planes sent at one enemy squad, or warships to guard a boat
      const q = state.squads.find(o => o.id === c.target), mine = sent.filter(o => o.ship);
      if (q && planes.length && c.mode !== 'escort') return hostile(state, c.p, q.n) ? null : `You are not at war with ${nameOf(state, q.n)}.`;
      if (!q) return 'That squad is gone.';
      if (!mine.length) return c.mode === 'escort' ? 'Only warships can escort a boat.' : null;
      if (c.mode === 'escort') {
        if (q.n !== c.p && !friends(state, c.p, q.n)) return 'You can only escort your own boats.';
        return q.ship ? 'Escort a boat with troops on board.' : !q.ab && !q.order.sea ? 'Those troops are not going to sea.' : null;
      }
      return hostile(state, c.p, q.n) ? null : `You are not at war with ${nameOf(state, q.n)}.`;
    }
    case 'claim': {
      const R = state.regions[c.region]; if (!R) return 'Unknown region.';
      if (R.owner === c.p) return 'You already own this region.';
      if (R.owner > 0) return 'Another nation owns this region. Capture its town with an army.';
      if (R.camp) return 'Bandits camp here. Defeat them first.';
      if (R.claim) return R.claim.by === c.p ? 'Already being claimed.' : `${nameOf(state, R.claim.by)} is already claiming it.`;
      if (!claimDistance(state, c.region, c.p)) return acrossTheSea(state, c.region, c.p) ? 'Build a Harbour to claim land across the water.'
        : perk(state, c.p, 'claimReach') >= 2 ? 'You can only claim regions up to two away from your land.' : 'You can only claim regions next to your land.';
      const k = claimsAtOnce(state, c.p);
      if (state.regions.filter(x => x.claim && x.claim.by === c.p).length >= k) return `You can claim ${k} regions at a time.`;
      if (enemyNearTown(state, R, c.p, 4)) return 'Enemy troops stand at this village.';
      return shortfall(N, claimCost(state, c.p));
    }
    case 'build': {
      const R = state.regions[c.region], B = BUILDINGS[c.kind]; if (!R || !B) return 'Unknown building.';
      if (R.owner !== c.p) return 'You can only build in your own regions.';
      if (R.capital) return 'Your capital already has a keep and a barracks.';
      if (N.age < (B.age || 0)) return `${/^[AEIOU]/.test(B.name) ? 'An' : 'A'} ${B.name} needs the ${AGES[B.age].name} Age.`;
      if (R.build) return 'Something is already being built here.';
      if (has(R, c.kind)) return `This region already has a ${B.name}.`;
      if (freeSlots(state, R) <= 0) { const k = slotsOf(state, R); return k === 1 ? `This region already has a ${BUILDINGS[R.buildings[0]].name}. Most regions hold one building.` : `All ${k} building slots here are taken.`; }
      if (B.coastal && state.map.regions[c.region].pier < 0) return 'A Harbour needs a coast with open water.';
      return shortfall(N, buildingCost(state, c.p, c.kind));
    }
    case 'develop': {
      const R = state.regions[c.region]; if (!R) return 'Unknown region.';
      if (R.owner !== c.p) return 'You can only develop your own towns.';
      if (R.level >= maxLevel(state, c.p)) return R.level < 4 ? `This town is fully grown until the ${AGES[2].name} Age.` : 'This town is fully grown.';
      if (enemyNearTown(state, R, c.p, 6)) return 'Not while enemies are at the town.';
      return shortfall(N, developCost(state, c.p, R));
    }
    case 'recruit': {
      const R = state.regions[c.region]; if (!R || !ROLES[c.role]) return 'Unknown unit.';
      if (R.owner !== c.p) return 'Recruit in your own towns.';
      if (isShip(c.role)) { if (!has(R, 'harbour')) return 'Warships are built at a Harbour.'; }
      else if (isPlane(c.role)) {
        if (N.age < AIR.age) return `Planes come with the ${AGES[AIR.age].name} Age.`;
        if (!has(R, 'airfield')) return 'Planes are built at an Airfield.';
        if (roomAt(state, R) <= 0) return `An Airfield holds ${AIR.perField} planes.`;
      } else if (c.role === 'siege') { if (!has(R, 'workshop')) return 'Siege units are built at a Workshop.'; }
      else if (!R.capital && !has(R, 'barracks')) return 'Squads are recruited at your capital or a Barracks.';
      if (R.queue.length >= queueSize(state, c.p)) return `This queue is full (${queueSize(state, c.p)}).`;
      return shortfall(N, recruitCost(state, c.p, c.role));
    }
    case 'age': {
      if (N.age >= 3) return 'You have reached the Modern Age.';
      if (N.ageUp) return 'Already advancing.';
      if (N.pending) return 'Choose a doctrine for your current age first.';
      return shortfall(N, ageCost(state, c.p));
    }
    case 'doctrine': {
      if (!N.pending) return 'No doctrine to choose right now.';
      { const why = doctrineRefusal(N.doctrines, N.pending, c.id); if (why) return why; }
      return null;
    }
    case 'rally': return null;
    case 'trade': {
      const K = ['food', 'wood', 'gold'];
      if (!K.includes(c.give) || !K.includes(c.get) || c.give === c.get) return 'Choose two different resources to trade.';
      return N.res[c.give] < TRADE.lot ? `You need ${TRADE.lot} ${c.give} to trade.` : null;
    }
    case 'diplo': {
      const T = state.nations[c.target]; if (!T || !T.alive || T.id === c.p || T.id === 0) return 'Unknown nation.';
      if (state.mode === 'mp') return 'Teams are fixed in multiplayer.';
      const war = atWar(state, c.p, c.target), allied = N.rel[c.target] === 'ally';
      if (c.action === 'war') return war ? 'Already at war.' : null;
      if (c.action === 'peace') return !war ? 'You are not at war.' : null;
      if (c.action === 'ally') return war ? 'Make peace first.' : allied ? 'Already allies.' : null;
      if (c.action === 'accept' || c.action === 'decline') return T.offer && T.offer.to === c.p ? null : 'There is no offer to answer.';
      return 'Unknown action.';
    }
    case 'surrender': return null;
    case 'aiControl': return null;
    case 'grant': return state.mode === 'tutorial' ? null : 'Only the tutorial hands out resources.';
  }
  return 'Unknown command.';
}

export function applyCommand(state, c, hooks) {
  const why = validate(state, c);
  if (why) { if (c.type !== 'order' || c.target !== undefined) hooks.event(state, { type: 'refused', p: c.p, why }); return why; }
  const N = state.nations[c.p];
  switch (c.type) {
    case 'order': {
      const set = new Set(c.squads);
      const squads = state.squads.filter(sq => set.has(sq.id) && sq.n === c.p && !sq.militia);
      const mode = c.mode === 'move' || c.mode === 'hold' ? c.mode : 'attack', fleet = squads.filter(sq => sq.ship);
      const short = fleet.length ? orderShips(state, fleet, +c.x, +c.y, c.mode === 'escort' ? 'escort' : mode, c.target === undefined ? -1 : c.target) : 0;
      if (short) hooks.event(state, { type: 'cut', n: c.p, count: short, ships: true });
      if (c.mode === 'escort') break;
      const planes = squads.filter(sq => sq.air), left = planes.length ? orderPlanes(state, planes, +c.x, +c.y, mode, c.target === undefined ? -1 : c.target) : 0;
      if (left) hooks.event(state, { type: 'cut', n: c.p, count: left, planes: true });
      const cut = orderSquads(state, fleet.length || planes.length ? squads.filter(sq => !sq.ship && !sq.air) : squads, +c.x, +c.y, mode);
      if (cut) hooks.event(state, { type: 'cut', n: c.p, count: cut, harbour: state.regions.some(R => R.owner === c.p && has(R, 'harbour')) });
      break;
    }
    case 'claim': {
      const cost = claimCost(state, c.p); pay(N, cost);
      const t = claimTicks(state, c.p, TICK_RATE);
      state.regions[c.region].claim = { by: c.p, left: t, total: t };
      break;
    }
    case 'build': {
      const cost = buildingCost(state, c.p, c.kind); pay(N, cost);
      const t = buildTicks(state, c.p, c.kind, TICK_RATE);
      state.regions[c.region].build = { kind: c.kind, left: t, total: t };
      break;
    }
    case 'develop': {
      const R = state.regions[c.region]; pay(N, developCost(state, c.p, R)); R.level++; R.grow = 0;
      const M = state.map.regions[R.id]; hooks.event(state, { type: 'grow', n: c.p, x: M.cx, y: M.cy, level: R.level });
      break;
    }
    case 'recruit': {
      const cost = recruitCost(state, c.p, c.role); pay(N, cost);
      const t = recruitTicks(state, c.p, c.role, TICK_RATE);
      state.regions[c.region].queue.push({ role: c.role, left: t, total: t });
      hooks.event(state, { type: 'queued', n: c.p, role: c.role, region: c.region });
      break;
    }
    case 'age': {
      pay(N, ageCost(state, c.p));
      const t = Math.round(AGES[N.age + 1].time * TICK_RATE);
      N.ageUp = { left: t, total: t };
      hooks.event(state, { type: 'ageStart', n: c.p });
      break;
    }
    case 'doctrine': {
      strengthen(state, N, () => { N.doctrines.push(c.id); N.pending = null; });
      hooks.event(state, { type: 'doctrine', n: c.p, id: c.id });
      break;
    }
    case 'trade': N.res[c.give] -= TRADE.lot; N.res[c.get] += tradeGet(state, c.p); hooks.event(state, { type: 'trade', n: c.p, give: c.give, get: c.get }); break;
    case 'rally': N.rally = c.x === null || c.x === undefined ? null : { x: +c.x, y: +c.y }; break;
    case 'diplo': diplomacy(state, c, hooks); break;
    case 'surrender': N.surrendered = c.reason === 'left' ? 'left' : true; state.surrenderTick = state.tick; eliminate(state, c.p, -1); break;
    case 'grant': for (const k of ['food', 'wood', 'gold']) N.res[k] += Math.max(0, Math.min(5000, +c[k] || 0)); break;
    case 'aiControl': N.aiControl = !!c.on; if (!c.on && N.human) N.ai = null; feed(state, c.p, c.on ? `${N.name} lost connection. An AI commands their nation until they return.` : `${N.name} is back in command.`, 'diplo'); break;
  }
  return null;
}

// Player diplomacy (single player). AI answers are decided in ai.js; here we record the act and its reason.
function diplomacy(state, c, hooks) {
  const N = state.nations[c.p], T = state.nations[c.target];
  if (c.action === 'war') {
    const betrayed = N.rel[c.target] === 'ally';
    setWar(state, c.p, c.target, true); N.rel[c.target] = T.rel[c.p] = 'war';
    if (betrayed) markBetrayal(state, c.p, c.target);
    if (T.ai) { T.ai.warSince = T.ai.warSince || {}; T.ai.warSince[c.p] = state.tick; }
    T.grudges = T.grudges || {}; T.grudges[c.p] = (T.grudges[c.p] || 0) + (betrayed ? 5 : 2);
    feed(state, c.p, `${N.name} declared war on ${T.name}.`, 'war');
    hooks.event(state, { type: 'war', a: c.p, b: c.target, reason: 'declared by ' + N.name });
    // allies of the target answer the call
    for (const A of state.nations) if (A.id > 0 && A.alive && A.id !== c.p && A.rel[c.target] === 'ally' && !atWar(state, A.id, c.p)) {
      setWar(state, A.id, c.p, true); A.rel[c.p] = N.rel[A.id] = 'war';
      feed(state, A.id, `${A.name} joins the war to defend its ally ${T.name}.`, 'war');
    }
  } else if (c.action === 'peace' || c.action === 'ally') {
    T.offer = null;
    N.offer = { to: c.target, kind: c.action, t: state.tick };
    hooks.event(state, { type: 'offer', from: c.p, to: c.target, kind: c.action });
  } else if (c.action === 'accept') {
    const kind = T.offer.kind; T.offer = null;
    if (kind === 'peace') {
      setWar(state, c.p, c.target, false); N.rel[c.target] = T.rel[c.p] = 'peace'; forgive(state, c.p, c.target); feed(state, c.p, `${N.name} and ${T.name} made peace.`, 'peace');
      for (const [X, Y] of [[N, T], [T, N]]) if (X.ai) { X.ai.truce = X.ai.truce || {}; X.ai.truce[Y.id] = state.tick + DIPLOMACY.truce * TICK_RATE; }
    }
    else { N.rel[c.target] = T.rel[c.p] = 'ally'; feed(state, c.p, `${N.name} and ${T.name} are now allies.`, 'peace'); }
  } else if (c.action === 'decline') { T.offer = null; feed(state, c.p, `${N.name} refused ${T.name}'s offer.`, 'diplo'); }
}

export function unitLabel(state, n, role) { const N = state.nations[n]; return UNIT_NAMES[role][N ? N.age : 0]; }
