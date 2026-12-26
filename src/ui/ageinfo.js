// What each age changes, in words, built from the numbers in config.js so the text always matches the game.
// ageChanges(age) lists what arriving in that age brings: { icon, short, long } for the age card and the doctrine dialog.
import { AGES, AGE_PERKS as P, FORT, KEEP, ROLES, AIR, BOATS, TRADE, LEVEL_MULT, REINFORCE, CLAIM, OVEREXTEND_GOLD } from '../config.js';

const more = (a, b) => Math.round((a / b - 1) * 100) + '%';    // 1.5 vs 1 -> 50%
const less = (a, b) => Math.round((1 - a / b) * 100) + '%';    // 0.6 vs 1 -> 40%
const tiles = v => (Math.round(v * 10) / 10).toString();
// what a tower reach of r tiles outshoots, as a phrase to follow the reach
const outranges = r => r > ROLES.siege.range ? `, past a siege gun's ${ROLES.siege.range}` : r > ROLES.ranged.range ? `, further than Ranged squads shoot (${ROLES.ranged.range})` : '';

export function ageChanges(age) {
  const a = age, b = age - 1, out = [], changed = (...keys) => keys.some(k => P[k][a] !== P[k][b]);
  if (b < 0) return out;
  if (changed('towerRange', 'towerDmg', 'walls')) out.push({ icon: 'fort', short: 'Cannon towers on forts and keeps',
    long: `Forts and keeps get cannon towers: they shoot ${tiles(FORT.range * P.towerRange[a])} tiles (keeps ${tiles(KEEP.range * P.towerRange[a])})${outranges(FORT.range * P.towerRange[a])}, and hit ${more(P.towerDmg[a], P.towerDmg[b])} harder. Walls are ${more(P.walls[a], P.walls[b])} stronger.` });
  if (changed('squadExtra')) { const d = P.squadExtra[a] - P.squadExtra[b]; out.push({ icon: 'line', short: `Line and Ranged squads +${d}`,
    long: `Line and Ranged squads have ${d} more soldiers (${ROLES.line.size + P.squadExtra[a]} and ${ROLES.ranged.size + P.squadExtra[a]}). Squads you already have grow too, and fill up at a barracks.` }); }
  if (changed('tradeGet')) out.push({ icon: 'market', short: `Trades bring back ${P.tradeGet[a]}`,
    long: `A trade of ${TRADE.lot} brings back ${P.tradeGet[a]} instead of ${P.tradeGet[b]}.` });
  if (changed('boatLoad')) out.push({ icon: 'harbour', short: 'Bigger, faster boats',
    long: `Boats sail ${more(BOATS.speed[a], BOATS.speed[b])} faster and board and land in ${less(P.boatLoad[a], P.boatLoad[b])} less time.` });
  if (a === AIR.age) out.push({ icon: 'fighter', short: 'Airfields and planes',
    long: `You can build Airfields, which hold ${AIR.perField} planes each. Fighters bring down enemy planes, and Bombers hit siege units, ships and packed troops up to ${AIR.range[a]} tiles away. Squads near a bomb hit ${Math.round((1 - AIR.stun.hit) * 100)}% weaker for ${AIR.stun.squad} seconds, and a bombed town stops building and recruiting for ${AIR.stun.town}. Ranged squads, forts and patrol ships can shoot planes down.` });
  else if (a > AIR.age) out.push({ icon: 'fighter', short: 'Jets',
    long: `Planes become jets: they fly ${more(AIR.speed.fighter[a], AIR.speed.fighter[b])} faster and reach ${AIR.range[a]} tiles from their Airfield, up from ${AIR.range[b]}.` });
  if (changed('econ')) out.push({ icon: 'farm', short: `Farms, mills and markets +${more(P.econ[a], P.econ[b])}`,
    long: `Farms, Lumber Mills and Markets produce ${more(P.econ[a], P.econ[b])} more.` });
  if (changed('buildTime', 'growTime')) out.push({ icon: 'timer', short: 'Faster building and town growth',
    long: `Buildings go up in ${less(P.buildTime[a], P.buildTime[b])} less time, and towns grow in ${less(P.growTime[a], P.growTime[b])} less peace time.` });
  if (changed('maxLevel')) out.push({ icon: 'star', short: `Towns grow to level ${P.maxLevel[a]}`,
    long: `Towns can grow to level ${P.maxLevel[a]}, where they produce ${more(LEVEL_MULT[P.maxLevel[a]], LEVEL_MULT[P.maxLevel[b]])} more than at level ${P.maxLevel[b]}.` });
  if (changed('fieldRefill')) out.push({ icon: 'barracks', short: 'Squads refill in your own land',
    long: `Damaged squads refill anywhere inside your land, one soldier every ${REINFORCE.field} seconds, not only at a barracks.` });
  if (changed('homeSpeed')) out.push({ icon: 'flag', short: `${more(P.homeSpeed[a], P.homeSpeed[b])} faster in your own land`,
    long: `Your troops move ${more(P.homeSpeed[a], P.homeSpeed[b])} faster inside your own land.` });
  if (changed('bigTownSlot')) out.push({ icon: 'star', short: 'Level 4 towns: one more building',
    long: 'Level 4 towns get an extra building slot (your capital keeps its keep and barracks).' });
  if (changed('claimReach', 'claimTime', 'claims')) out.push({ icon: 'claim', short: 'Claim land two regions out',
    long: `Claim land up to two regions from your border, past a free village. Claims take ${tiles(CLAIM.time * P.claimTime[a])} seconds instead of ${tiles(CLAIM.time * P.claimTime[b])}, ${P.claims[a]} at a time.` });
  if (changed('recruitTime', 'queue')) out.push({ icon: 'people', short: `Faster recruiting, queues of ${P.queue[a]}`,
    long: `Squads train in ${less(P.recruitTime[a], P.recruitTime[b])} less time, and each town can queue ${P.queue[a]} of them.` });
  if (changed('siegeRange')) out.push({ icon: 'siege', short: 'Siege outranges every tower',
    long: `Siege units shoot ${tiles(ROLES.siege.range * P.siegeRange[a])} tiles, further than any fort's or keep's towers (${tiles(KEEP.range * P.towerRange[a])}).` });
  if (changed('upkeep')) out.push({ icon: 'food', short: `Soldiers eat ${less(P.upkeep[a], P.upkeep[b])} less`,
    long: `Each soldier eats ${less(P.upkeep[a], P.upkeep[b])} less food.` });
  if (changed('freeRegions')) out.push({ icon: 'map', short: `${P.freeRegions[a]} regions before over-extension`,
    long: `You can hold ${P.freeRegions[a]} regions before each extra one costs ${OVEREXTEND_GOLD} gold per second, up from ${P.freeRegions[b]}.` });
  const s = AGES[a].stat / AGES[b].stat, v = AGES[a].speed / AGES[b].speed;
  out.push({ icon: 'age', short: `Troops and walls ${more(s, 1)} stronger`, extra: true,
    long: `Troops and walls are ${more(s, 1)} stronger${v > 1.001 ? `, troops march ${more(v, 1)} faster` : ''}, and every unit takes on its ${AGES[a].name} look.` });
  return out;
}
