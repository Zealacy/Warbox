// What a nation's age and doctrines change. Every age bonus and doctrine effect is looked up here, so the simulation,
// the AI and the interface always agree on the numbers. Pure functions of the state: safe for lockstep.
import { AGES, AGE_PERKS, DOCTRINE, ROLES, RECRUIT, BUILDINGS, CLAIM, LEVEL_UP_TIME, MILITIA, FORT, KEEP } from '../config.js';

export const ageOf = (state, n) => { const N = state.nations[n]; return N ? N.age : 0; };
export const perk = (state, n, key) => AGE_PERKS[key][ageOf(state, n)];
export const hasDoc = (state, n, id) => { const N = state.nations[n]; return !!(N && N.doctrines && N.doctrines.includes(id)); };

// Line and Ranged squads grow by AGE_PERKS.squadExtra.
export const squadSize = (state, n, role) => ROLES[role].size + (role === 'line' || role === 'ranged' ? perk(state, n, 'squadExtra') : 0);
export const maxLevel = (state, n) => perk(state, n, 'maxLevel');
export const claimsAtOnce = (state, n) => perk(state, n, 'claims');
export const queueSize = (state, n) => perk(state, n, 'queue');
export const claimTicks = (state, n, tickRate) => Math.round(CLAIM.time * perk(state, n, 'claimTime') * tickRate);
export const buildTicks = (state, n, kind, tickRate) => Math.round(BUILDINGS[kind].time * perk(state, n, 'buildTime') * tickRate);
export const growTicks = (state, n, level, tickRate) => Math.round(LEVEL_UP_TIME[level] * perk(state, n, 'growTime') * tickRate);
export function recruitTicks(state, n, role, tickRate) {
  const conscripts = (role === 'line' || role === 'ranged') && hasDoc(state, n, 'conscription');
  return Math.round(RECRUIT[role].time * perk(state, n, 'recruitTime') * (conscripts ? DOCTRINE.conscription.time : 1) * tickRate);
}
export const tradeGet = (state, n) => hasDoc(state, n, 'mercantile') ? Math.max(DOCTRINE.mercantile.trade, perk(state, n, 'tradeGet')) : perk(state, n, 'tradeGet');
export const freeRegions = (state, n) => hasDoc(state, n, 'planned') ? Infinity : perk(state, n, 'freeRegions');
export const upkeepMult = (state, n) => perk(state, n, 'upkeep') * (hasDoc(state, n, 'planned') ? DOCTRINE.planned.upkeep : 1);
// Output of a Farm, Lumber Mill or Market (`kind`), or a Harbour, owned by n.
export function buildingYieldMult(state, n, kind) {
  let m = kind === 'harbour' ? 1 : perk(state, n, 'econ');
  if ((kind === 'market' || kind === 'harbour') && hasDoc(state, n, 'mercantile')) m *= DOCTRINE.mercantile.yield;
  return m;
}
export const incomeMult = (state, n) => hasDoc(state, n, 'industry') ? DOCTRINE.industry.income : 1;

// Walls: a fort's or a keep's strength relative to FORT.hp / KEEP.hp.
export const wallScale = (state, n, capital) => AGES[ageOf(state, n)].stat * perk(state, n, 'walls') * (!capital && hasDoc(state, n, 'fortified') ? DOCTRINE.fortified.walls : 1);
export function towerOf(state, n, capital) {
  const spec = capital ? KEEP : FORT;
  return {
    range: spec.range * perk(state, n, 'towerRange'),
    dmg: spec.dmg * AGES[ageOf(state, n)].stat * perk(state, n, 'towerDmg') * (!capital && hasDoc(state, n, 'fortified') ? DOCTRINE.fortified.towers : 1),
    cd: spec.cd, towers: spec.towers,
  };
}
// Siege reach: AGE_PERKS.siegeRange, and Barrage in old saves.
export const siegeRangeMult = (state, n) => perk(state, n, 'siegeRange') * (hasDoc(state, n, 'barrage') ? DOCTRINE.barrage.range : 1);
export const militiaSize = (state, n, capital) => (capital ? MILITIA.capitalSize : MILITIA.size) * (hasDoc(state, n, 'homeguard') ? DOCTRINE.homeguard.size : 1);
export const militiaCooldown = (state, n, capital) => (capital ? MILITIA.capitalCooldown : MILITIA.cooldown) * (hasDoc(state, n, 'homeguard') ? DOCTRINE.homeguard.cooldown : 1);
export const militiaHp = (state, n) => hasDoc(state, n, 'homeguard') ? DOCTRINE.homeguard.hp : MILITIA.hpMult;
// Movement multiplier for a squad of n; `home` when it stands in n's own land.
export const moveMult = (state, n, home) => AGES[ageOf(state, n)].speed * (home ? perk(state, n, 'homeSpeed') : 1) * (hasDoc(state, n, 'supply') ? DOCTRINE.supply.speed : 1);
// Squads refill away from a barracks: anywhere in their own land from the Industrial Age; anywhere with Supply Lines.
export const fieldRefill = (state, n, home) => hasDoc(state, n, 'supply') || (home && perk(state, n, 'fieldRefill') > 0);
