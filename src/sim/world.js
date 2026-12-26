// Regions, economy, buildings, recruitment, ages, towers, capture, militia, bandits and victory.
// Also provides the hooks the unit simulation calls into.
import { TICK_RATE, DT, ROLES, ALL_ROLES, RECRUIT, REINFORCE, AGES, DOCTRINES, DOCTRINE, START_RES, CAPITAL_INCOME, REGION_YIELD, RICH_MULT,
  LEVEL_MULT, ECON, ECON_YIELD, OVEREXTEND_GOLD, CLAIM, STARVE, BUILDINGS, FORT, KEEP, CAPTURE,
  MILITIA, BANDITS, TOTAL_WAR, DOMINATION, MATCH_LIMIT, PROJECTILE_BY_AGE, PROJECTILE_SPEED, AGE_DISCOUNT, WALL_REPAIR, DEVELOP, NATION_SLOTS, HARBOUR_YIELD, ALLIANCE, SHIPS, AIR } from '../config.js';
import { hostile, atWar, spawnSquad, addSoldier, orderSquads, countNear, nearestHostile, freeSlot, unitHp, blockaded, overhead, shootUp } from './units.js';
import { isShip, orderShips, nearestShip, tickBlockades } from './ships.js';
import { isPlane, basePlane } from './planes.js';
import { perk, hasDoc, maxLevel, growTicks, wallScale, towerOf, siegeRangeMult, buildingYieldMult, incomeMult, upkeepMult, freeRegions,
  militiaSize, militiaCooldown, fieldRefill, squadSize, recruitDocMult, buildDocMult, homeDefence, wallDamageMult, wallCover,
  tradeGoods, fieldRefillTime } from './ages.js';

export const hooks = {
  event(state, e) { state.events.push(e); },
  // a second of repairs to a parked plane, for part of its price
  mendPlane(state, sq, s) {
    const N = state.nations[sq.n], F = AIR.repair, part = Math.min(F.rate, 1 - s.hp / s.mhp), c = recruitCost(state, sq.n, sq.role);
    for (const k in c) c[k] *= part * F.costShare;
    if (!canAfford(N, c)) return;
    pay(N, c); s.hp = Math.min(s.mhp, s.hp + s.mhp * part);
    hooks.event(state, { type: 'repair', n: sq.n, sq: sq.id, x: sq.x, y: sq.y });
  },
  stranded(state, sq) { feed(state, sq.n, `${nameOf(state, sq.n)} has no Airfield for a plane in the air. It crashed.`, 'warn'); },
  // Siege that outranges the towers (AGE_PERKS.siegeRange) also starts on the walls from that far out.
  structureTarget(state, sq) {
    const R = regionAtPoint(state, sq.x, sq.y, 1), reach = ROLES[sq.role].range * hooks.rangeMult(state, sq);
    return R && structureHostile(state, R, sq.n) && withinTown(state, R, sq.x, sq.y, Math.max(ROLES[sq.role].engage + 1, reach)) ? townPos(state, R) : null;
  },
  structureFor(state, s, sq) {
    const R = regionAtPoint(state, s.x, s.y, 1);
    if (!R || !structureHostile(state, R, s.n)) return null;
    const p = townPos(state, R), d = Math.sqrt((p.x - s.x) ** 2 + (p.y - s.y) ** 2);
    return d <= Math.max(ROLES[s.role].acquire + 2, ROLES[s.role].range * hooks.rangeMult(state, s) + 0.5) ? p : null;
  },
  retreatPoint(state, sq) {
    let best = null, bd = Infinity;
    for (const R of state.regions) {
      if (R.owner !== sq.n) continue;
      const M = state.map.regions[R.id], d = (M.cx - sq.x) ** 2 + (M.cy - sq.y) ** 2;
      if (d < bd && !enemyNearTown(state, R, sq.n, 5)) { bd = d; best = openSpot(state, M, 0, 1.2); }
    }
    const N = state.nations[sq.n];
    return best || (N && N.home) || null;
  },
  rangeMult(state, s) { return s.role === 'siege' ? siegeRangeMult(state, s.n) : 1; },
  splashMult(state, s) { return s.role === 'siege' && hasDoc(state, s.n, 'barrage') ? DOCTRINE.barrage.splash : 1; },
  damageMult(state, s) { return (s.role === 'shock' && hasDoc(state, s.n, 'blitz') ? DOCTRINE.blitz.dmg : 1) * (shaken(state, state._sq.get(s.sq)) ? AIR.stun.hit : 1); },
  // walls shelter their defenders; Trench Warfare shelters them anywhere in their own land
  defenceMult(state, t) {
    const R = regionAtPoint(state, t.x, t.y, 0);
    if (!R || R.owner !== t.n || t.n <= 0) return 1;
    let m = R.hp > 0 && (R.capital || has(R, 'fort')) ? wallCover(state, t.n, R.capital) : 1;
    return m * homeDefence(state, t.n);
  },
  // A nation that broke an alliance fights that nation at ALLIANCE.betrayal strength: it deals that share of its damage,
  // and takes damage as if its troops had that share of their health.
  oathMult(state, a, b) {
    if (a <= 0 || b <= 0) return 1;
    const A = state.nations[a], B = state.nations[b];
    if (A && A.broke && A.broke[b]) return ALLIANCE.betrayal;
    if (B && B.broke && B.broke[a]) return 1 / ALLIANCE.betrayal;
    return 1;
  },
  damageStructure(state, rid, dmg, n) {
    const R = state.regions[rid]; if (!R || R.hp <= 0 || !hostile(state, n, R.owner)) return;
    const A = state.nations[n]; if (A && A.broke && A.broke[R.owner]) dmg *= ALLIANCE.betrayal;
    R.hp -= dmg * wallDamageMult(state, R.owner); R.fight = state.tick;
    if (R.hp <= 0) {
      R.hp = 0;
      const p = townPos(state, R);
      hooks.event(state, { type: 'fortFall', x: p.x, y: p.y, n, owner: R.owner, capital: R.capital });
      if (!R.capital) { drop(R, 'fort'); R.mhp = 0; feed(state, n, `${nameOf(state, n)} broke the fort at ${state.map.regions[rid].name}.`, 'war', rid); }
      else feed(state, n, `The keep of ${nameOf(state, R.owner)} has fallen! Its capital can now be taken.`, 'war', rid);
    }
  },
  // a warship's shell came down on a town
  shelled(state, rid, n) {
    const R = state.regions[rid]; if (!R || !hostile(state, n, R.owner)) return;
    R.shell = R.fight = state.tick;
  },
  // a bomb came down at (x, y): it shakes the squads near by, puts the others in that battle on guard, and stops a town
  // that stands there
  bombed(state, n, x, y) {
    const near = (sq, r) => sq._m.some(s => (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y) <= r * r), again = t => t === undefined || state.tick - t >= AIR.stun.every * TICK_RATE;
    for (const sq of state.squads) if (!sq.air && hostile(state, n, sq.n) && again(sq.guard) && near(sq, AIR.stun.guard)) { sq.guard = state.tick; if (near(sq, AIR.stun.reach)) sq.shook = state.tick; }
    for (const R of state.regions) {
      if (R.owner <= 0 || !hostile(state, n, R.owner) || !withinTown(state, R, x, y, ROLES.bomber.splash)) continue;
      R.fight = state.tick;
      if (!again(R.bomb)) continue;
      R.bomb = state.tick;
      hooks.event(state, { type: 'bombed', n: R.owner, by: n, region: R.id, x: state.map.regions[R.id].cx, y: state.map.regions[R.id].cy });
    }
  },
  kill(state, t, src) {
    const victim = state.nations[t.n]; if (victim) victim.stats.losses = (victim.stats.losses || 0) + 1;
    if (src && src.n !== undefined && state.nations[src.n]) { const K = state.nations[src.n]; K.stats.kills = (K.stats.kills || 0) + 1; }
    if (t.n === 0 && src && src.n > 0) state._lastBanditKiller = src.n;
    const R = isPlane(t.role) ? null : regionAtPoint(state, t.x, t.y, 0); if (R) R.fight = state.tick;
  },
  squadLost(state, sq) {
    if (sq.bandit && sq.camp >= 0) {
      const camp = state.regions[sq.camp];
      if (camp.camp && !state.squads.some(o => o !== sq && o.camp === sq.camp && o._m.some(s => s.hp > 0))) {
        camp.camp = false;
        const who = state._lastBanditKiller;
        if (who > 0 && state.nations[who] && state.nations[who].alive) {
          const N = state.nations[who]; for (const [k, v] of Object.entries(BANDITS.loot)) N.res[k] += v;
          const M = state.map.regions[camp.id];
          hooks.event(state, { type: 'loot', n: who, x: M.cx, y: M.cy, text: `+${BANDITS.loot.gold} gold +${BANDITS.loot.wood} wood` });
          feed(state, who, `${nameOf(state, who)} cleared the bandit camp at ${M.name}.`, 'loot', camp.id);
        }
      }
    }
  },
};

// ------------------------------------------------------------ helpers
export const nameOf = (state, n) => (state.nations[n] ? state.nations[n].name : 'Someone');
// `at` is the region the line is about, if any: the interface moves the camera there when the line is clicked.
export function feed(state, n, text, kind, at = -1) {
  state.feed.push({ t: state.tick, n, text, kind, at });
  if (state.feed.length > 40) state.feed.shift();
  hooks.event(state, { type: 'feed', n, text, kind, at });
}
export function townPos(state, R) { const M = state.map.regions[R.id]; return { x: M.cx, y: M.cy, region: R.id }; }
export function regionAtPoint(state, x, y) {
  const m = state.map, xi = Math.floor(x), yi = Math.floor(y);
  if (xi < 0 || yi < 0 || xi >= m.w || yi >= m.h) return null;
  const r = m.region[yi * m.w + xi];
  return r >= 0 ? state.regions[r] : null;
}
function withinTown(state, R, x, y, r) { const M = state.map.regions[R.id]; return (M.cx - x) ** 2 + (M.cy - y) ** 2 <= r * r; }
function structureHostile(state, R, n) { return R.hp > 0 && R.owner > 0 && (R.capital || has(R, 'fort')) && hostile(state, n, R.owner); }
export function enemyNearTown(state, R, n, r) {
  const M = state.map.regions[R.id];
  return countNear(state, M.cx, M.cy, r, s => !s.ab && hostile(state, n, s.n)) > 0;   // boats passing offshore do not count
}
export function ownedRegions(state, n) { return state.regions.filter(R => R.owner === n); }
export function hasHarbour(state, n) { return state.regions.some(R => R.owner === n && has(R, 'harbour')); }
// A region's finished buildings, its building slots, and how many are still free (one under construction takes one).
export const has = (R, kind) => R.buildings.includes(kind);
export const drop = (R, kind) => { const i = R.buildings.indexOf(kind); if (i >= 0) R.buildings.splice(i, 1); };
// A level 4 town gets one more slot in the Modern Age (AGE_PERKS.bigTownSlot).
export const bigTownSlot = (state, R) => R.owner > 0 && R.level >= 4 ? perk(state, R.owner, 'bigTownSlot') : 0;
export const slotsOf = (state, R) => (state.map.regions[R.id].slots || 1) + bigTownSlot(state, R);
export const freeSlots = (state, R) => R.capital ? 0 : slotsOf(state, R) - R.buildings.length - (R.build ? 1 : 0);
// What a Farm, Lumber Mill or Market here adds per second for its owner (before nation-wide multipliers).
export function econYield(state, R, kind) {
  const M = state.map.regions[R.id];
  return ECON_YIELD.base * LEVEL_MULT[R.level] * (M.type === ECON[kind] ? ECON_YIELD.match : 1) * buildingYieldMult(state, R.owner, kind);
}
// What a Harbour here brings in per second for its owner.
export function harbourYield(state, R) {
  const m = LEVEL_MULT[R.level] * buildingYieldMult(state, R.owner, 'harbour'), out = {};
  for (const k in HARBOUR_YIELD) out[k] = HARBOUR_YIELD[k] * m;
  return out;
}
// A town under a warship's shells: it earns less, does not grow and cannot mend its walls.
export const underFire = (state, R) => R.shell !== undefined && state.tick - R.shell < SHIPS.shelled.time * TICK_RATE;
// After a bomb (AIR.stun): a town where all work has stopped, and a squad that hits weaker.
export const halted = (state, R) => R.bomb !== undefined && state.tick - R.bomb < AIR.stun.town * TICK_RATE;
export const shaken = (state, sq) => !!sq && sq.shook !== undefined && state.tick - sq.shook < AIR.stun.squad * TICK_RATE;
// Next to a nation's land: across a border, or across a narrow strait once the nation has a harbour.
export function isAdjacentToOwned(state, rid, n, port = null) {
  const M = state.map.regions[rid];
  if (M.adj.some(a => state.regions[a].owner === n)) return true;
  return M.seaAdj.length > 0 && M.seaAdj.some(a => state.regions[a].owner === n) && (port ?? hasHarbour(state, n));
}
// Close enough to claim: next to the nation's land, or with a claim reach of 2 (Modern Age), next to an unowned
// region that is (across a strait too, with a harbour). Returns 0 when out of reach, else the distance (1 or 2).
export function claimDistance(state, rid, n) {
  const port = hasHarbour(state, n);
  if (isAdjacentToOwned(state, rid, n, port)) return 1;
  if (perk(state, n, 'claimReach') < 2) return 0;
  const M = state.map.regions[rid];
  for (const a of M.adj) if (state.regions[a].owner === 0 && isAdjacentToOwned(state, a, n, port)) return 2;
  if (port) for (const a of M.seaAdj) if (state.regions[a].owner === 0 && isAdjacentToOwned(state, a, n, port)) return 2;
  return 0;
}
export function acrossTheSea(state, rid, n) { return state.map.regions[rid].seaAdj.some(a => state.regions[a].owner === n); }

export function costMult(state, n, role) {
  return AGES[state.nations[n].age].costMult * recruitDocMult(state, n, role);
}
export function recruitCost(state, n, role) {
  const m = costMult(state, n, role), c = {};
  for (const [k, v] of Object.entries(RECRUIT[role].cost)) c[k] = Math.round(v * m);
  return c;
}
export function developCost(state, n, R) {
  const m = DEVELOP.mult[Math.min(R.level + 1, DEVELOP.mult.length - 1)], c = {};
  for (const [k, v] of Object.entries(DEVELOP.cost)) c[k] = Math.round(v * m);
  return c;
}
export function claimCost(state, n) {
  const owned = ownedRegions(state, n).length, m = 1 + CLAIM.growth * Math.max(0, owned - 1), c = {};
  for (const [k, v] of Object.entries(CLAIM.cost)) c[k] = Math.round(v * m);
  return c;
}
export function buildingCost(state, n, kind) {
  const m = buildDocMult(state, n, kind), c = {};
  for (const [k, v] of Object.entries(BUILDINGS[kind].cost)) c[k] = Math.round(v * m);
  return c;
}
// The next age's price, with the catch-up discounts (AGE_DISCOUNT) for a nation that is behind.
export function ageDiscounts(state, n) {
  const N = state.nations[n], mine = ownedRegions(state, n).length;
  let lead = 0, known = false;
  for (const o of state.nations) if (o.id > 0 && o.alive && o.id !== n) { lead = Math.max(lead, ownedRegions(state, o.id).length); if (o.age > N.age) known = true; }
  return { smaller: mine < lead, known };
}
export function ageCost(state, n) {
  const N = state.nations[n]; if (N.age >= 3) return null;
  const base = AGES[N.age + 1].cost, d = ageDiscounts(state, n);
  const disc = (d.smaller ? 1 - AGE_DISCOUNT.smaller : 1) * (d.known ? 1 - AGE_DISCOUNT.known : 1), c = {};
  for (const [k, v] of Object.entries(base)) c[k] = Math.round(v * disc);
  return c;
}
export const canAfford = (N, c) => Object.entries(c).every(([k, v]) => N.res[k] >= v);
export const pay = (N, c) => { for (const [k, v] of Object.entries(c)) N.res[k] -= v; };
export function shortfall(N, c) {
  const miss = Object.entries(c).filter(([k, v]) => N.res[k] < v).map(([k, v]) => `${Math.ceil(v - N.res[k])} ${k}`);
  return miss.length ? 'Need ' + miss.join(' and ') + ' more.' : null;
}

export function incomeOf(state, n) {
  const N = state.nations[n], inc = { food: 0, wood: 0, gold: 0 }, goods = tradeGoods(state, n);
  let count = 0;
  for (const R of state.regions) {
    if (R.owner !== n) continue; count++;
    const M = state.map.regions[R.id], fire = underFire(state, R) ? SHIPS.shelled.income : 1;
    if (R.capital) for (const k in CAPITAL_INCOME) inc[k] += CAPITAL_INCOME[k] * fire;
    inc[M.type] += REGION_YIELD * LEVEL_MULT[R.level] * (M.rich ? RICH_MULT : 1) * fire;
    for (const b of R.buildings) if (ECON[b]) inc[ECON[b]] += econYield(state, R, b) * fire;
    const port = R.buildings.includes('harbour') && !blockaded(state, R);   // a blockaded harbour brings in nothing
    if (port) { const h = harbourYield(state, R); for (const k in h) inc[k] += h[k] * fire; }
    if (goods) { const g = ((R.buildings.includes('market') ? econYield(state, R, 'market') : 0) + (port ? harbourYield(state, R).gold : 0)) * fire; inc.food += g * goods; inc.wood += g * goods; }
  }
  const trade = tradeOf(state, n);
  for (const k in trade) inc[k] += trade[k];
  const mult = (N.ai ? N.ai.income : 1) * (state.totalWar ? TOTAL_WAR.incomeMult : 1) * incomeMult(state, n);
  inc.food *= mult; inc.wood *= mult; inc.gold *= mult;
  let upkeep = 0; for (const s of state.soldiers) if (s.n === n) upkeep += RECRUIT[s.role].upkeep;
  for (const sq of state.squads) if (sq.n === n && sq.militia) upkeep -= RECRUIT.line.upkeep * sq._m.length;   // militia eat nothing
  upkeep *= upkeepMult(state, n);
  inc.upkeep = upkeep;
  inc.food -= upkeep;
  inc.gold -= OVEREXTEND_GOLD * Math.max(0, count - freeRegions(state, n));
  inc.regions = count;
  inc.allies = trade.allies;
  return inc;
}

// Allies trade: each living ally or teammate adds ALLIANCE.trade per second, more in later ages.
export const allied = (state, a, b) => {
  const A = state.nations[a], B = state.nations[b];
  return !!(A && B && a !== b && a > 0 && b > 0 && B.alive && !atWar(state, a, b) && (A.rel[b] === 'ally' || A.team === B.team));
};
export function tradeOf(state, n) {
  const N = state.nations[n], out = { food: 0, wood: 0, gold: 0, allies: 0 };
  for (const B of state.nations) if (allied(state, n, B.id)) out.allies++;
  const m = out.allies * (1 + ALLIANCE.perAge * (N ? N.age : 0));
  for (const k in ALLIANCE.trade) out[k] = ALLIANCE.trade[k] * m;
  return out;
}
// Declaring war on an ally: the betrayer fights that nation at ALLIANCE.betrayal strength until peace or a fall.
export function markBetrayal(state, a, b) {
  const A = state.nations[a]; A.broke = A.broke || {}; A.broke[b] = state.tick;
  feed(state, a, `${A.name} broke its alliance with ${nameOf(state, b)}. Its troops fight at ${Math.round(ALLIANCE.betrayal * 100)}% against them until they make peace.`, 'war');
}
export function forgive(state, a, b) {
  for (const [X, y] of [[state.nations[a], b], [state.nations[b], a]]) if (X && X.broke && X.broke[y] !== undefined) delete X.broke[y];
}

// ------------------------------------------------------------ setup
export function addNation(state, opts) {
  const id = state.nations.length;
  const N = {
    id, name: opts.name, color: opts.color, team: opts.team ?? id, alive: true, age: 0, ageUp: null, doctrines: [], pending: null,
    res: { ...START_RES }, inc: { food: 0, wood: 0, gold: 0, upkeep: 0, regions: 0 }, capital: -1, home: null, rally: null,
    ai: opts.ai || null, human: !!opts.human, stats: { kills: 0, losses: 0, trained: 0, peak: 0, ages: [] }, starve: 0, rel: {},
  };
  state.nations.push(N);
  return N;
}

export function setCapital(state, n, rid) {
  const R = state.regions[rid], N = state.nations[n], M = state.map.regions[rid];
  R.owner = n; R.capital = true; R.level = 2; R.camp = false;
  R.hp = R.mhp = KEEP.hp; N.capital = rid; N.home = openSpot(state, M, 0, 1.4);
  state.terrVer++;
}

export function spawnCamps(state) {
  for (const R of state.regions) {
    if (!R.camp || R.owner) continue;
    const M = state.map.regions[R.id], sy = towardCentre(state.map, M)[1];
    const hold = M.slots === 3;   // a stronghold (three building slots) is held by the biggest band
    const roles = hold ? ['line', 'ranged', 'line'] : M.rich ? ['line', 'ranged'] : M.campArchers ? ['ranged', 'line'] : ['line'];
    roles.forEach((role, k) => {
      const at = openSpot(state, M, (k - (roles.length - 1) / 2) * 2.2, 0.8);
      const sq = spawnSquad(state, 0, role, at.x, at.y, { bandit: true, camp: R.id, size: role === 'line' ? (M.rich || hold ? 8 : 6) : hold ? 6 : 5, fx: 0, fy: sy });
      sq.order.fx = 0; sq.order.fy = sy;
    });
  }
}

// unit placement offsets point toward the map centre, so mirrored starts get mirrored layouts
export function towardCentre(map, M) { return [M.cx < map.w / 2 ? 1 : -1, M.cy < map.h / 2 ? 1 : -1]; }

// The spot ox across and oy towards the map's middle from a town. On a custom map, where a town may stand right on the
// shore or under a cliff, it is the nearest tile that can be walked to from the town, found the same way on both sides
// of a mirrored map.
export function openSpot(state, M, ox, oy) {
  const [sx, sy] = towardCentre(state.map, M), P = state.path, home = P.tileAt(M.cx, M.cy);
  const on = (a, b) => P.same(P.tileAt(M.cx + a * sx, M.cy + b * sy), home);
  if (!state.map.code || on(ox, oy)) return { x: M.cx + ox * sx, y: M.cy + oy * sy };
  let best = [0, 0], bd = Infinity;
  for (let b = -8; b <= 8; b++) for (let a = -8; a <= 8; a++) {
    const d = (a - ox) * (a - ox) + (b - oy) * (b - oy);
    if (d < bd && on(a, b)) { bd = d; best = [a, b]; }
  }
  return { x: M.cx + best[0] * sx, y: M.cy + best[1] * sy };
}

export function setWar(state, a, b, on) {
  if (!state.war[a * NATION_SLOTS + b] !== !on) history(state).ev.push([state.tick, on ? 'war' : 'peace', a, b]);
  state.war[a * NATION_SLOTS + b] = state.war[b * NATION_SLOTS + a] = on ? 1 : 0;
}

// ------------------------------------------------------------ history, for the chart on the end screen
// Every 5 seconds, the regions each nation holds; and the moments that shaped the match: wars and peace (from
// setWar), ages, capitals falling, Total War and the Last Stand. It lives in the state, so saves and rejoins keep
// it; a save from before 2.12 starts its history when loaded (`from`).
const HISTORY_EVERY = 5 * TICK_RATE;
const history = state => state.hist || (state.hist = { from: state.tick, land: [], ev: [] });
export function recordHistory(state) {
  const h = history(state);
  if (h.done) return;
  for (const e of state.events) {
    if (e.type === 'age') h.ev.push([state.tick, 'age', e.n, e.age]);
    else if (e.type === 'eliminated') h.ev.push([state.tick, 'fall', e.n, e.by]);
    else if (e.type === 'totalWar') h.ev.push([state.tick, 'tw']);
    else if (e.type === 'lastStand') h.ev.push([state.tick, 'ls']);
  }
  if (state.tick % HISTORY_EVERY === 0 || state.over) {   // and once more as the match ends
    const held = new Array(state.nations.length).fill(0);
    for (const R of state.regions) if (R.owner > 0) held[R.owner]++;
    h.land.push([state.tick, ...held.slice(1)]);
    if (state.over) h.done = true;
  }
}

// ------------------------------------------------------------ per tick
export function tickWorld(state) {
  if (state.settings.totalWarAt && !state.totalWar && state.tick >= state.settings.totalWarAt) {
    state.totalWar = true;
    for (const R of state.regions) if (R.hp > 0) { R.hp *= TOTAL_WAR.wallMult; R.mhp *= TOTAL_WAR.wallMult; }
    hooks.event(state, { type: 'totalWar' });
    feed(state, -1, 'Total War has begun.', 'war');
  }
  if (state.totalWar && !state.lastStand && state.tick >= state.settings.totalWarAt + TOTAL_WAR.lastStandAfter * TICK_RATE) {
    state.lastStand = true;
    for (const R of state.regions) if (R.hp > 0) { R.hp *= TOTAL_WAR.lastStandWallMult; R.mhp *= TOTAL_WAR.lastStandWallMult; }
    hooks.event(state, { type: 'lastStand' });
    feed(state, -1, 'The Last Stand has begun.', 'war');
  }
  // economy (income is recomputed every second, applied every tick)
  if (state.tick % TICK_RATE === 0) for (const N of state.nations) if (N.id > 0 && N.alive) {
    N.inc = incomeOf(state, N.id);
    N.stats.peak = Math.max(N.stats.peak, N.inc.regions);
  }
  for (const N of state.nations) {
    if (N.id === 0 || !N.alive) continue;
    N.res.food += N.inc.food * DT; N.res.wood += N.inc.wood * DT; N.res.gold += N.inc.gold * DT;
    if (N.res.gold < 0) N.res.gold = 0;
    if (N.res.food < 0) {
      N.res.food = 0;
      if (++N.starve >= STARVE.interval * TICK_RATE) {
        N.starve = 0;
        for (const s of state.soldiers) if (s.n === N.id && !s.militia) s.hp -= s.mhp * STARVE.damage;
        if (state.tick % (TICK_RATE * 10) < STARVE.interval * TICK_RATE) feed(state, N.id, `${N.name} has no food: soldiers are starving.`, 'warn');
      }
    } else N.starve = 0;
    if (N.ageUp && --N.ageUp.left <= 0) completeAge(state, N);
  }
  tickBlockades(state, hooks);
  for (const R of state.regions) tickRegion(state, R);
  refillInField(state);
  repairShips(state);
}

// Once a second, a damaged ship lying off an open harbour of its own nation (or an ally's) is patched up, for a share of
// its price, as long as it stays out of the fighting.
function repairShips(state) {
  const F = SHIPS.repair;
  if (state.tick % TICK_RATE !== 0) return;
  for (const sq of state.squads) {
    const s = sq.ship && sq._m[0]; if (!s || s.hp <= 0 || s.hp >= s.mhp) continue;
    if (state.tick - Math.max(sq.hurtT, sq.hitT) < F.calm * TICK_RATE || !berth(state, sq)) continue;
    const N = state.nations[sq.n], part = Math.min(F.rate, 1 - s.hp / s.mhp), c = recruitCost(state, sq.n, sq.role);
    for (const k in c) c[k] *= part * F.costShare;
    if (!canAfford(N, c)) continue;
    pay(N, c); s.hp = Math.min(s.mhp, s.hp + s.mhp * part);
    hooks.event(state, { type: 'repair', n: sq.n, sq: sq.id, x: sq.x, y: sq.y });
  }
}
// The region whose harbour a ship lies off and can be repaired at, or null.
export function berth(state, sq) {
  const w = state.map.w, r = SHIPS.repair.radius;
  for (const R of state.regions) {
    if (!has(R, 'harbour') || (R.owner !== sq.n && !allied(state, sq.n, R.owner)) || blockaded(state, R)) continue;
    const d = state.map.regions[R.id].dock, dx = (d % w) + 0.5 - sq.x, dy = (d - (d % w)) / w + 0.5 - sq.y;
    if (dx * dx + dy * dy <= r * r) return R;
  }
  return null;
}

// From the Industrial Age a damaged squad standing in its own land (with Supply Lines, anywhere) regains a soldier
// every REINFORCE.field seconds (fieldRefillTime: less with Motorised Columns or Defence in Depth), for the same price
// as at a barracks, as long as no enemy is near. A squad is looked at only on ticks that every possible interval
// shares (REFILL_STEP), so finding where it stands stays rare.
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const REFILL_STEP = [REINFORCE.field, REINFORCE.field * DOCTRINE.motorised.refill, REINFORCE.field * DOCTRINE.depth.refill]
  .map(t => Math.round(t * TICK_RATE)).reduce(gcd);
function refillInField(state) {
  for (const sq of state.squads) {
    if (sq.n <= 0 || sq.militia || sq.bandit || sq.ab || sq.st === 'fight' || sq.st === 'rout' || sq.st === 'reform') continue;
    if ((state.tick + sq.id) % REFILL_STEP !== 0 || sq._m.length >= sq.size) continue;
    const N = state.nations[sq.n]; if (!N || !N.alive || N.age < 2) continue;
    const here = regionAtPoint(state, sq.x, sq.y), home = !!here && here.owner === sq.n;
    if ((state.tick + sq.id) % Math.round(fieldRefillTime(state, sq.n, home) * TICK_RATE) !== 0) continue;
    if (!fieldRefill(state, sq.n, home)) continue;
    if (countNear(state, sq.x, sq.y, 6, s => !s.ab && hostile(state, sq.n, s.n)) > 0) continue;
    const full = recruitCost(state, sq.n, sq.role), c = {};
    for (const [k, v] of Object.entries(full)) c[k] = Math.ceil(v / sq.size * REINFORCE.costShare);
    if (!canAfford(N, c)) continue;
    const slot = freeSlot(sq); if (slot < 0) continue;
    pay(N, c); addSoldier(state, sq, slot);
  }
}

function tickRegion(state, R) {
  const M = state.map.regions[R.id];
  // claims: paused while enemies stand at the village
  if (R.claim) {
    const by = R.claim.by;
    if (!state.nations[by].alive) R.claim = null;
    else if (!enemyNearTown(state, R, by, CAPTURE.radius + 1) && --R.claim.left <= 0) {
      R.claim = null; R.owner = by; R.level = 1; R.grow = 0; R.capture = null; state.terrVer++;
      hooks.event(state, { type: 'claimed', n: by, x: M.cx, y: M.cy, region: R.id });
      feed(state, by, `${nameOf(state, by)} claimed ${M.name}.`, 'claim', R.id);
    }
  }
  if (R.owner <= 0) return;
  const N = state.nations[R.owner];
  const enemyClose = enemyNearTown(state, R, R.owner, 6);
  if (enemyClose) R.fight = state.tick;
  // town growth in peace time
  if (R.level < maxLevel(state, R.owner) && state.tick - R.fight > TICK_RATE * 5) {
    if (++R.grow >= growTicks(state, R.owner, R.level, TICK_RATE)) { R.grow = 0; R.level++; hooks.event(state, { type: 'grow', n: R.owner, x: M.cx, y: M.cy, level: R.level }); }
  }
  // construction
  const stopped = halted(state, R);
  if (R.build && !stopped && --R.build.left <= 0) {
    const kind = R.build.kind; R.build = null; R.buildings.push(kind);
    if (kind === 'fort') { R.mhp = R.hp = FORT.hp * wallScale(state, R.owner, false) * (state.totalWar ? TOTAL_WAR.wallMult : 1) * (state.lastStand ? TOTAL_WAR.lastStandWallMult : 1); }
    hooks.event(state, { type: 'built', n: R.owner, x: M.cx, y: M.cy, kind });
    feed(state, R.owner, `${BUILDINGS[kind].name} finished at ${M.name}.`, 'build', R.id);
  }
  // recruitment queue
  if (R.queue.length && !stopped && !enemyNearTown(state, R, R.owner, CAPTURE.radius)) {
    const q = R.queue[0];
    if (--q.left <= 0) {
      R.queue.shift();
      const w = state.map.w, ship = isShip(q.role);   // a ship is launched at the dock
      const at = ship ? { x: (M.dock % w) + 0.5, y: (M.dock - (M.dock % w)) / w + 0.5 } : openSpot(state, M, 0.6, 1.6);
      const plane = isPlane(q.role), sq = plane ? basePlane(state, R, q.role) : spawnSquad(state, R.owner, q.role, at.x, at.y, { home: R.id, fx: 0, fy: towardCentre(state.map, M)[1] });
      N.stats.trained++;
      hooks.event(state, { type: 'recruited', n: R.owner, x: ship ? at.x : M.cx, y: ship ? at.y : M.cy, role: q.role, sq: sq.id });
      if (ship) { const to = N.rally && state.path.wet(N.rally.x, N.rally.y) ? N.rally : at; orderShips(state, [sq], to.x, to.y, 'attack'); }
      else if (N.rally && !plane) orderSquads(state, [sq], N.rally.x, N.rally.y, 'attack');
    }
  }
  // walls repair themselves in peace time
  if (R.hp > 0 && R.hp < R.mhp && !enemyClose && !state.lastStand && !underFire(state, R)) R.hp = Math.min(R.mhp, R.hp + R.mhp * WALL_REPAIR * DT);
  // towers
  if (R.hp > 0 && (R.capital || has(R, 'fort'))) {
    const spec = towerOf(state, R.owner, R.capital);
    const up = R.towerCd > 0 || !state._air.length ? null : overhead(state, R.owner, M.cx, M.cy, spec.range);   // planes first: they are soon gone
    if (R.towerCd > 0) R.towerCd--;
    else if (up) { R.towerCd = Math.round(spec.cd * TICK_RATE / spec.towers); shootUp(state, R.owner, 'tower', M.cx, M.cy, up, hooks, { high: 1.2, tower: true }); }
    else {
      const t = nearestHostile(state, R.owner, M.cx, M.cy, spec.range, null) || nearestShip(state, R.owner, M.cx, M.cy, spec.range + SHIPS.fortReach);
      if (t) {
        R.towerCd = Math.round(spec.cd * TICK_RATE / spec.towers);
        const kind = PROJECTILE_BY_AGE.ranged[N.age], d = Math.sqrt((t.x - M.cx) ** 2 + (t.y - M.cy) ** 2);
        state.projectiles.push({ id: state.nextId++, kind, n: R.owner, role: 'ranged', x0: M.cx, y0: M.cy - 1.2, tx: t.x, ty: t.y, t: 0,
          dur: Math.max(2, Math.round(d / PROJECTILE_SPEED[kind] * TICK_RATE)), tgt: t.id, b: -1, dmg: spec.dmg, splash: 0, fort: 1 });
        hooks.event(state, { type: 'fire', n: R.owner, role: 'ranged', kind, x: M.cx, y: M.cy - 1, tx: t.x, ty: t.y, age: N.age, tower: true });
      }
    }
  }
  // militia rise when the town is attacked
  if (R.militiaCd > 0) R.militiaCd--;
  else if (enemyClose && (R.level >= 2 || R.capital)) {
    const size = militiaSize(state, R.owner, R.capital);
    const at = openSpot(state, M, -0.5, 1.2);
    const sq = spawnSquad(state, R.owner, 'line', at.x, at.y, { militia: true, home: R.id, size, fx: 0, fy: towardCentre(state.map, M)[1] });
    R.militiaCd = Math.round(militiaCooldown(state, R.owner, R.capital) * TICK_RATE);
    const foe = nearestHostile(state, R.owner, M.cx, M.cy, 8, null);
    if (foe) orderSquads(state, [sq], foe.x, foe.y, 'attack');
    hooks.event(state, { type: 'militia', n: R.owner, x: M.cx, y: M.cy });
  }
  // capture
  tickCapture(state, R, M);
  // reinforcement at barracks and the capital
  if ((has(R, 'barracks') || R.capital) && state.tick % Math.round(REINFORCE.interval * TICK_RATE) === R.id % 10 && !enemyClose && !stopped) {
    for (const sq of state.squads) {
      if (sq.n !== R.owner || sq.militia || sq._m.length >= sq.size || sq.st === 'fight' || sq.st === 'rout' || sq.ab) continue;
      if ((sq.x - M.cx) ** 2 + (sq.y - M.cy) ** 2 > 16) continue;
      const full = recruitCost(state, R.owner, sq.role), c = {};
      for (const [k, v] of Object.entries(full)) c[k] = Math.ceil(v / sq.size * REINFORCE.costShare);
      if (!canAfford(N, c)) continue;
      const slot = freeSlot(sq); if (slot < 0) continue;
      pay(N, c); const s = addSoldier(state, sq, slot), at = openSpot(state, M, 0, 0.5); s.x = s.px = at.x; s.y = s.py = at.y;
      hooks.event(state, { type: 'reinforce', n: R.owner, x: M.cx, y: M.cy });
      break;
    }
  }
}

function tickCapture(state, R, M) {
  const owner = R.owner;
  const counts = new Map(); let defenders = 0;
  const g = state._grid;
  if (!g) return;
  const r = CAPTURE.radius, cell = 2;
  const x0 = Math.max(0, Math.floor((M.cx - r) / cell)), x1 = Math.min(g.gw - 1, Math.floor((M.cx + r) / cell));
  const y0 = Math.max(0, Math.floor((M.cy - r) / cell)), y1 = Math.min(g.gh - 1, Math.floor((M.cy + r) / cell));
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) for (const s of g.cells[cy * g.gw + cx]) {
    if (s.hp <= 0 || s.ab || (s.x - M.cx) ** 2 + (s.y - M.cy) ** 2 > r * r) continue;   // a boat offshore neither takes nor holds a town
    if (s.n === owner || !hostile(state, owner, s.n)) { defenders++; continue; }
    if (s.n === 0) continue;   // bandits raid but never capture
    counts.set(s.n, (counts.get(s.n) || 0) + 1);
  }
  let by = -1, most = 0; for (const [n, c] of counts) if (c > most || (c === most && n < by)) { by = n; most = c; }
  const walls = R.hp > 0 && (R.capital || has(R, 'fort'));
  if (by > 0 && !defenders && !walls) {
    if (!R.capture || R.capture.by !== by) R.capture = { by, prog: R.capture && R.capture.by === by ? R.capture.prog : 0 };
    R.capture.prog += Math.min(most, CAPTURE.fullAt) / CAPTURE.fullAt / (CAPTURE.time * TICK_RATE) * (hasDoc(state, by, 'blitz') ? DOCTRINE.blitz.capture : 1);
    R.fight = state.tick;
    if (R.capture.prog >= 1) transfer(state, R, by);
  } else if (R.capture) {
    R.capture.prog -= CAPTURE.decay / (CAPTURE.time * TICK_RATE);
    if (R.capture.prog <= 0) R.capture = null;
  }
}

function transfer(state, R, by) {
  const M = state.map.regions[R.id], old = R.owner, wasCapital = R.capital;
  R.capture = null; R.claim = null; R.queue = []; R.build = null; R.blk = null;
  hooks.event(state, { type: 'captured', n: by, from: old, x: M.cx, y: M.cy, region: R.id, capital: wasCapital });
  if (wasCapital) { eliminate(state, old, by); return; }
  if (has(R, 'fort')) { drop(R, 'fort'); R.hp = R.mhp = 0; }
  R.owner = by; R.level = Math.max(1, R.level - 1); R.grow = 0; state.terrVer++;
  const O = state.nations[old]; if (O) { O.grudges = O.grudges || {}; O.grudges[by] = (O.grudges[by] || 0) + 1; }
  feed(state, by, `${nameOf(state, by)} captured ${M.name} from ${nameOf(state, old)}.`, 'capture', R.id);
}

export function eliminate(state, n, by) {
  const N = state.nations[n]; if (!N || !N.alive) return;
  const cap = state.regions.find(R => R.owner === n && R.capital);
  N.alive = false; N.ageUp = null; N.broke = {};
  for (const X of state.nations) if (X.broke && X.broke[n] !== undefined) delete X.broke[n];
  for (const R of state.regions) {
    if (R.owner !== n) { if (R.claim && R.claim.by === n) R.claim = null; continue; }
    R.owner = 0; R.capital = false; R.buildings = []; R.build = null; R.queue = []; R.hp = R.mhp = 0; R.capture = null; R.level = 1; R.blk = null;
  }
  for (const s of state.soldiers) if (s.n === n && s.hp > 0) { s.hp = 0; hooks.event(state, { type: 'die', x: s.x, y: s.y, n, role: s.role, face: s.face, age: N.age, by }); }
  state.terrVer++;
  hooks.event(state, { type: 'eliminated', n, by });
  feed(state, by, by > 0 ? `${nameOf(state, by)} took the capital of ${N.name}. ${N.name} is no more.` : N.surrendered === 'left' ? `${N.name} left the match.` : N.surrendered ? `${N.name} surrendered.` : `${N.name} has been eliminated.`, 'fall', by > 0 && cap ? cap.id : -1);
}

// Apply a change to a nation (a new age or doctrine) and bring its soldiers' health, its walls and its squad sizes in
// line with the new rules, keeping every soldier's and wall's share of health.
export function strengthen(state, N, change) {
  const hpOf = () => ALL_ROLES.map(r => [unitHp(state, N.id, r, false), unitHp(state, N.id, r, true)]);
  const extra = r => squadSize(state, N.id, r) - ROLES[r].size;
  const h0 = hpOf(), w0 = [wallScale(state, N.id, false), wallScale(state, N.id, true)], x0 = ALL_ROLES.map(extra);
  change();
  const h1 = hpOf(), w1 = [wallScale(state, N.id, false), wallScale(state, N.id, true)], x1 = ALL_ROLES.map(extra);
  const militia = new Set(state.squads.filter(q => q.n === N.id && q.militia).map(q => q.id));
  for (const s of state.soldiers) if (s.n === N.id) {
    const i = ALL_ROLES.indexOf(s.role), k = militia.has(s.sq) ? 1 : 0, r = h1[i][k] / h0[i][k];
    s.mhp *= r; s.hp *= r;
  }
  for (const R of state.regions) if (R.owner === N.id && R.mhp > 0) { const k = R.capital ? 1 : 0, r = w1[k] / w0[k]; R.mhp *= r; R.hp *= r; }
  for (const q of state.squads) if (q.n === N.id && !q.militia && !q.bandit) q.size += x1[ALL_ROLES.indexOf(q.role)] - x0[ALL_ROLES.indexOf(q.role)];
}

// A nation that starts the match in a later age, with that age's doctrine still to choose.
export function startAge(state, N, age) {
  strengthen(state, N, () => { N.age = age; });
  N.pending = DOCTRINES[age] ? age : null;
}

export function completeAge(state, N) {
  strengthen(state, N, () => { N.age++; N.ageUp = null; N.stats.ages.push(state.tick); });
  N.pending = DOCTRINES[N.age] ? N.age : null;
  hooks.event(state, { type: 'age', n: N.id, age: N.age });
  feed(state, N.id, `${N.name} entered the ${AGES[N.age].name} Age.`, 'age');
}

// ------------------------------------------------------------ after units
export function postWorld(state) {
  // militia go home once the threat is gone
  for (const sq of state.squads) {
    if (!sq.militia) continue;
    if (sq.st === 'fight') { sq.idleT = 0; continue; }
    if (++sq.idleT > MILITIA.linger * TICK_RATE) for (const s of sq._m) s.hp = 0;
    else if (sq.st === 'idle' && sq.idleT % 40 === 0) {
      const foe = nearestHostile(state, sq.n, sq.x, sq.y, 9, null);
      if (foe) orderSquads(state, [sq], foe.x, foe.y, 'attack');
    }
  }
  checkVictory(state);
}

function teamOf(state, n) { return state.nations[n].team; }

export function checkVictory(state) {
  if (state.over) return;
  const alive = state.nations.filter(N => N.id > 0 && N.alive);
  const human = state.nations.find(N => N.human && N.id > 0);
  const mode = state.settings.victory || 'conquest';
  if (mode === 'battle') {
    const armies = new Set(state.soldiers.filter(s => s.n > 0).map(s => teamOf(state, s.n)));
    if (armies.size <= 1 && state.tick > 20) finish(state, armies.size ? [...armies][0] : -1, 'battle');
    return;
  }
  const teams = new Set(alive.map(N => N.team));
  if (teams.size <= 1 && mode !== 'endless') { finish(state, teams.size ? [...teams][0] : -1, state.surrenderTick === state.tick ? 'surrender' : 'conquest'); return; }
  if (state.mode === 'sp' && human && !human.alive) { finish(state, alive.length ? alive[0].team : -1, 'defeat'); return; }
  if (mode === 'endless') return;
  // domination: one team holds most of the map for a while
  const held = new Map(); let total = state.regions.length;
  for (const R of state.regions) if (R.owner > 0) { const t = teamOf(state, R.owner); held.set(t, (held.get(t) || 0) + 1); }
  let lead = -1, most = 0; for (const [t, c] of held) if (c > most) { most = c; lead = t; }
  const share = dominationShare(state), hold = dominationHold(state);
  if (most / total >= share) {
    if (!state.dom || state.dom.team !== lead) { state.dom = { team: lead, since: state.tick }; feed(state, -1, `${teamName(state, lead)} controls ${Math.round(share * 100)}% of the map. Domination in ${hold} s unless someone takes land back!`, 'war'); }
    else if (state.tick - state.dom.since >= hold * TICK_RATE) finish(state, lead, 'domination');
  } else state.dom = null;
  if (state.settings.limitAt && state.tick >= state.settings.limitAt) {
    const score = new Map();
    for (const N of alive) score.set(N.team, (score.get(N.team) || 0) + N.inc.regions * 10 + N.stats.kills * 0.2 + N.age * 15);
    let best = -1, bs = -1; for (const [t, sc] of score) if (sc > bs) { bs = sc; best = t; }
    finish(state, best, 'time');
  }
}
export function dominationShare(state) { return state.lastStand ? DOMINATION.lastStandShare : DOMINATION.share; }
export function dominationHold(state) { return state.lastStand ? DOMINATION.lastStandHold : DOMINATION.hold; }
export function teamName(state, team) {
  const members = state.nations.filter(N => N.id > 0 && N.team === team);
  return members.map(N => N.name).join(' and ');
}
function finish(state, team, how) {
  state.over = true; state.winner = team; state.endHow = how;
  hooks.event(state, { type: 'over', team, how });
}
