// What a nation's age and doctrines change. Every age bonus and doctrine effect is looked up here, so the simulation,
// the AI and the interface always agree on the numbers. Pure functions of the state: safe for lockstep.
import { AGES, AGE_PERKS, DOCTRINE, DOCTRINES, DOCTRINE_NEXT, DOCTRINE_KINDS, ROLES, RECRUIT, BUILDINGS, CLAIM, LEVEL_UP_TIME, MILITIA, FORT, KEEP, REINFORCE } from '../config.js';

export const ageOf = (state, n) => { const N = state.nations[n]; return N ? N.age : 0; };
export const perk = (state, n, key) => AGE_PERKS[key][ageOf(state, n)];
export const hasDoc = (state, n, id) => { const N = state.nations[n]; return !!(N && N.doctrines && N.doctrines.includes(id)); };

// ---------------------------------------------------------------- doctrine paths
const INFO = {}, AGE_OF = {}, PARENT = {};
for (const a in DOCTRINES) for (const d of DOCTRINES[a]) { INFO[d.id] = d; AGE_OF[d.id] = +a; }
for (const [from, to] of Object.entries(DOCTRINE_NEXT)) PARENT[to] = from;
export const doctrineInfo = id => INFO[id] || null;      // { id, kind, name, desc } or null (also for doctrines from before 2.9)
export const doctrineAge = id => AGE_OF[id] || 0;
export const doctrineParent = id => PARENT[id] || null;   // the doctrine a follow-up builds on
export const doctrineNext = id => DOCTRINE_NEXT[id] || null;
// The three doctrines offered when `age` arrives to a nation that has picked `doctrines` (ids, in any order), in the
// order attack, defence, economy. The pick of the age before decides it: its follow-up (DOCTRINE_NEXT) takes the place
// of the standard doctrine of its kind. Pure: the doctrine command, the dialog and the AI all ask this.
export function doctrineOffer(doctrines, age) {
  if (!DOCTRINES[age]) return [];
  const prev = (doctrines || []).find(id => AGE_OF[id] === age - 1), next = prev && DOCTRINE_NEXT[prev];
  return DOCTRINE_KINDS.map(kind => {
    if (next && INFO[next].kind === kind) return INFO[next];
    return DOCTRINES[age].find(d => d.kind === kind && !PARENT[d.id]);
  });
}
// Why `id` cannot be picked when `age` arrives to a nation with `doctrines`, or null when it is on offer.
export function doctrineRefusal(doctrines, age, id) {
  const offer = doctrineOffer(doctrines, age);
  if (offer.some(d => d.id === id)) return null;
  const d = INFO[id];
  if (!d || AGE_OF[id] !== age) return 'Not a choice for this age.';
  if (PARENT[id]) return `${d.name} follows ${INFO[PARENT[id]].name}, which you did not choose.`;
  const instead = offer.find(o => o.kind === d.kind);
  return `${instead.name} takes the place of ${d.name}, because you chose ${INFO[PARENT[instead.id]].name}.`;
}

// Line and Ranged squads grow by AGE_PERKS.squadExtra, and by Mass Levy.
const massed = role => role === 'line' || role === 'ranged';
export const squadSize = (state, n, role) => ROLES[role].size + (massed(role) ? perk(state, n, 'squadExtra') + (hasDoc(state, n, 'levy') ? DOCTRINE.levy.extra : 0) : 0);
export const maxLevel = (state, n) => perk(state, n, 'maxLevel');
export const claimsAtOnce = (state, n) => perk(state, n, 'claims');
export const queueSize = (state, n) => perk(state, n, 'queue');
export const claimTicks = (state, n, tickRate) => Math.round(CLAIM.time * perk(state, n, 'claimTime') * tickRate);
export const buildTicks = (state, n, kind, tickRate) => Math.round(BUILDINGS[kind].time * perk(state, n, 'buildTime') * tickRate);
export const growTicks = (state, n, level, tickRate) => Math.round(LEVEL_UP_TIME[level] * perk(state, n, 'growTime') * tickRate);
export function recruitTicks(state, n, role, tickRate) {
  let m = perk(state, n, 'recruitTime');
  if (massed(role) && hasDoc(state, n, 'conscription')) m *= DOCTRINE.conscription.time;
  if (massed(role) && hasDoc(state, n, 'mobilisation')) m *= DOCTRINE.mobilisation.time;
  return Math.round(RECRUIT[role].time * m * tickRate);
}
// Price multipliers on top of the age's: Conscription and Total Mobilisation for Line and Ranged, Mass Production for all.
export function recruitDocMult(state, n, role) {
  let m = 1;
  if (massed(role) && hasDoc(state, n, 'conscription')) m *= DOCTRINE.conscription.cost;
  if (massed(role) && hasDoc(state, n, 'mobilisation')) m *= DOCTRINE.mobilisation.cost;
  if (hasDoc(state, n, 'production')) m *= DOCTRINE.production.cost;
  return m;
}
export const buildDocMult = (state, n, kind) => (kind === 'fort' && hasDoc(state, n, 'fortified') ? DOCTRINE.fortified.cost : 1) * (hasDoc(state, n, 'production') ? DOCTRINE.production.cost : 1);
// What a trade of TRADE.lot brings back: the best of the age's rate and the trade doctrines'.
export function tradeGet(state, n) {
  let v = perk(state, n, 'tradeGet');
  for (const id of ['mercantile', 'companies', 'worldtrade']) if (hasDoc(state, n, id)) v = Math.max(v, DOCTRINE[id].trade);
  return v;
}
export const freeRegions = (state, n) => hasDoc(state, n, 'planned') ? Infinity : perk(state, n, 'freeRegions');
export const upkeepMult = (state, n) => perk(state, n, 'upkeep') * (hasDoc(state, n, 'planned') ? DOCTRINE.planned.upkeep : 1);
// Output of a Farm, Lumber Mill or Market (`kind`), or a Harbour, owned by n.
export function buildingYieldMult(state, n, kind) {
  let m = kind === 'harbour' ? 1 : perk(state, n, 'econ');
  if ((kind === 'market' || kind === 'harbour') && hasDoc(state, n, 'mercantile')) m *= DOCTRINE.mercantile.yield;
  if ((kind === 'market' || kind === 'harbour') && hasDoc(state, n, 'companies')) m *= DOCTRINE.companies.yield;
  return m;
}
// World Trade: the share of a Market's or Harbour's Gold that it also brings in as Food and as Wood.
export const tradeGoods = (state, n) => hasDoc(state, n, 'worldtrade') ? DOCTRINE.worldtrade.share : 0;
export const incomeMult = (state, n) => hasDoc(state, n, 'industry') ? DOCTRINE.industry.income : 1;

// Walls: a fort's or a keep's strength relative to FORT.hp / KEEP.hp.
export const wallScale = (state, n, capital) => AGES[ageOf(state, n)].stat * perk(state, n, 'walls') * (!capital && hasDoc(state, n, 'fortified') ? DOCTRINE.fortified.walls : 1);
export function towerOf(state, n, capital) {
  const spec = capital ? KEEP : FORT;
  return {
    range: spec.range * perk(state, n, 'towerRange'),
    dmg: spec.dmg * AGES[ageOf(state, n)].stat * perk(state, n, 'towerDmg') * (!capital && hasDoc(state, n, 'fortified') ? DOCTRINE.fortified.towers : 1),
    cd: spec.cd * (hasDoc(state, n, 'bunkers') ? DOCTRINE.bunkers.towerCd : 1),
    towers: spec.towers + (hasDoc(state, n, 'starforts') ? DOCTRINE.starforts.towers : 0),
  };
}
// Walls: the share of damage they take (Bunker Line), and the share their defenders take (FORT.defence, less with Star Forts).
export const wallDamageMult = (state, n) => hasDoc(state, n, 'bunkers') ? DOCTRINE.bunkers.walls : 1;
export const wallCover = (state, n, capital) => hasDoc(state, n, 'starforts') ? DOCTRINE.starforts.cover : capital ? KEEP.defence : FORT.defence;
// Damage taken by n's troops inside n's own land: Trench Warfare, or Defence in Depth in its place.
export const homeDefence = (state, n) => hasDoc(state, n, 'depth') ? DOCTRINE.depth.defence : hasDoc(state, n, 'trenches') ? DOCTRINE.trenches.defence : 1;
// Siege reach: AGE_PERKS.siegeRange, and Barrage in old saves.
export const siegeRangeMult = (state, n) => perk(state, n, 'siegeRange') * (hasDoc(state, n, 'barrage') ? DOCTRINE.barrage.range : 1);
export const militiaSize = (state, n, capital) => (capital ? MILITIA.capitalSize : MILITIA.size) * (hasDoc(state, n, 'homeguard') ? DOCTRINE.homeguard.size : 1);
export const militiaCooldown = (state, n, capital) => (capital ? MILITIA.capitalCooldown : MILITIA.cooldown) * (hasDoc(state, n, 'homeguard') ? DOCTRINE.homeguard.cooldown : 1);
export const militiaHp = (state, n) => hasDoc(state, n, 'homeguard') ? DOCTRINE.homeguard.hp : MILITIA.hpMult;
// Movement multiplier for a squad of n; `home` when it stands in n's own land.
// Supply Lines speeds troops everywhere, Motorised Columns more so (in its place).
const marchMult = (state, n) => hasDoc(state, n, 'motorised') ? DOCTRINE.motorised.speed : hasDoc(state, n, 'supply') ? DOCTRINE.supply.speed : 1;
export const moveMult = (state, n, home) => AGES[ageOf(state, n)].speed * (home ? perk(state, n, 'homeSpeed') : 1) * marchMult(state, n);
// Squads refill away from a barracks: anywhere in their own land from the Industrial Age; anywhere with Supply Lines.
export const fieldRefill = (state, n, home) => hasDoc(state, n, 'supply') || (home && perk(state, n, 'fieldRefill') > 0);
// Seconds between soldiers for a squad refilling in the field (`home`: in its own land). Motorised Columns halve it
// everywhere, Defence in Depth in your own land.
export function fieldRefillTime(state, n, home) {
  let t = REINFORCE.field;
  if (hasDoc(state, n, 'motorised')) t *= DOCTRINE.motorised.refill;
  else if (home && hasDoc(state, n, 'depth')) t *= DOCTRINE.depth.refill;
  return t;
}
