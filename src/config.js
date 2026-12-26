// Every balance number in Warbox lives here.
// Times are in seconds and rates are per second unless a name says otherwise; the simulation converts to ticks.

export const VERSION = '2.22';          // the same as in package.json; players in an online room must all have the same one
export const TICK_RATE = 20;            // simulation steps per second
export const DT = 1 / TICK_RATE;

// ---------------------------------------------------------------- terrain
export const T = { DEEP: 0, WATER: 1, SAND: 2, PLAINS: 3, FOREST: 4, HILLS: 5, MOUNTAIN: 6 };
export const MOVE_COST = [0, 0, 11, 10, 15, 13, 0];          // flow-field step cost; 0 = impassable
export const TERRAIN_SPEED = [0, 0, 0.95, 1, 0.72, 0.82, 0];  // movement multiplier on each terrain
export const TERRAIN_DEFENCE = [1, 1, 1, 1, 0.8, 0.88, 1];    // damage taken multiplier (forest and hills give cover)
export const HILL_RANGE_BONUS = 1.15;                          // ranged/siege shooting from hills

// ---------------------------------------------------------------- path finding
export const PATHING = {
  fieldCache: 96,          // whole-map flow fields kept in memory
  seaCache: 48,            // whole-map sea fields kept in memory
  waterCache: 48,          // whole-map fields for warships kept in memory
  localRadius: 12,         // local fields cover this many tiles around their goal
  localCache: 384,         // local fields kept in memory
  localBudget: 40,         // different local fields soldiers may ask for in one tick
  edgeCost: 6,             // extra cost of a step beside a mountain or water (a plains step costs 10)
  nearEdgeCost: 2,         // ... and one tile further out, so formations keep a margin when a short detour allows
  look: 10,                // tiles ahead a squad looks for the furthest point it can walk to in a straight line
  avoid: 0.9,              // how hard soldiers bend around other troops in their way
  stuckAfter: 1.0,         // seconds without real progress before a soldier sidesteps...
  detour: 0.8,             // ...for this long
  slip: 2.5,               // held up again straight after: it slips through friendly troops for this long
  giveUp: 8,               // seconds a squad stays in a fight without anyone in it landing a blow before it carries on with its order
  calm: 6,                 // ...after which it only answers enemies right next to it for this long
  waitFor: 4,              // seconds a squad slows for stragglers before marching on regardless
  stillFor: 3,             // seconds a marching squad may stand stock-still before it leaves the army's route (or stops, if nearly there)
  goalSpacing: 1.8,        // squads sent to the same spot spread out at least this far
  blockPace: 1.0,          // an army's lead squad marches at this share of the army's pace, so the rest can keep up
  blockHurry: 1.3,         // a squad out of its place in the army block may go this much faster to get back in
  blockLag: 4,             // tiles out of place before a squad counts as having fallen out of the block
  blockEase: 0.6,          // the lead squad slows to this share while most of the block has fallen out
};

export const MAP_SIZES = {
  small:  { w: 58, h: 40, regions: 20, label: 'Small', rivals: 3 },
  medium: { w: 74, h: 50, regions: 30, label: 'Medium', rivals: 5 },
  large:  { w: 120, h: 80, regions: 66, label: 'Large', rivals: 7 },
  huge:   { w: 160, h: 106, regions: 116, label: 'Huge', rivals: 7 },
  duel:   { w: 62, h: 42, regions: 22, label: '1v1' },
  teams:  { w: 80, h: 54, regions: 34, label: '2v2' },
};
export const MAP_TYPES = {
  continent: { label: 'Continent', land: 0.6, hills: 0.62, mountains: 0.78, forest: 0.56, desc: 'One broad landmass with open fronts.' },
  highlands: { label: 'Highlands', land: 0.66, hills: 0.5, mountains: 0.66, forest: 0.6, desc: 'Mountain walls and narrow passes. Forts matter.' },
  rivers:    { label: 'Twin Rivers', land: 0.62, hills: 0.66, mountains: 0.82, forest: 0.5, rivers: 2, desc: 'Rivers split the land; fords become battlefields.' },
  islands:   { label: 'Archipelago', land: 0.5, hills: 0.64, mountains: 0.84, forest: 0.52, islands: true, desc: 'Islands split by narrow seas. Harbours and boats decide the war.' },
};
// Archipelago layout: island centres on a jittered grid (columns x rows per map size), straits of about `strait` tiles
export const ISLANDS = { grid: { small: [3, 2], medium: [4, 2], large: [5, 3], huge: [6, 4], duel: [4, 2], teams: [4, 2] }, strait: 1.6, minIsland: 30 };

// ---------------------------------------------------------------- boats
// A Harbour lets a nation's squads cross water. Squads board at a harbour's pier and land on any beach.
export const BOATS = {
  speed: [1.9, 2.6, 2.9, 3.3],   // tiles per second, by age (bigger, faster boats from the Gunpowder Age)
  board: 2.5,                     // seconds to board at the pier (AGE_PERKS.boatLoad shortens boarding and landing)
  beach: 7,                       // seconds to board off a beach, for troops on ground with none of their harbours (boats come to fetch them)
  land: 1.8,                      // seconds to land on a beach
  seaCost: 7,                     // sea step cost in path fields (a plains step on foot costs 10)
  boardCost: 60,                  // extra path cost of boarding and landing (about 6 tiles of walking)
  preferSea: 0.7,                 // when land is possible too, sail only if it costs under 70% of the walk
  strait: 8,                      // regions this many water tiles apart or closer are neighbours across the sea
  minSea: 24,                     // water bodies smaller than this are ponds: no boats
};

// ---------------------------------------------------------------- units
// Four roles keep the same job in every age; only their look and strength change.
export const ROLE_ORDER = ['line', 'ranged', 'shock', 'siege'];
export const ROLES = {
  //       squad size, hp, damage, melee reach, range, cooldown s, speed tiles/s, acquire radius, engage radius, body radius
  line:   { size: 12, hp: 100, dmg: 11, reach: 0.85, range: 0,   cd: 1.0, speed: 1.55, acquire: 6,  engage: 5.5, radius: 0.3,  spacing: 0.72, cols: 4 },
  ranged: { size: 10, hp: 70,  dmg: 8,  reach: 0,    range: 6.5, cd: 1.5, speed: 1.55, acquire: 8,  engage: 7.5, radius: 0.3,  spacing: 0.78, cols: 5 },
  shock:  { size: 6,  hp: 190, dmg: 16, reach: 1.0,  range: 0,   cd: 1.1, speed: 2.9,  acquire: 7,  engage: 6.5, radius: 0.42, spacing: 1.05, cols: 3, charge: 1.9 },
  siege:  { size: 2,  hp: 150, dmg: 30, reach: 0,    range: 10,  cd: 4.2, speed: 1.0,  acquire: 11, engage: 11,  radius: 0.55, spacing: 1.6,  cols: 2, splash: 1.35, vsBuilding: 5 },
  // Warships (ship: true) are squads of one that sail (src/sim/ships.js); their speed is in SHIPS. engage: how far one
  // goes for an enemy afloat. vsBoat: damage to troops packed in a boat; boatHits: how many of them each shot hits.
  patrol:  { size: 1, hp: 420,  dmg: 24, reach: 0,   range: 5,   cd: 1.0, speed: 2.8,  acquire: 8,  engage: 9,   radius: 0.6,  spacing: 1.7,  cols: 4, vsBoat: 4.5, boatHits: 4, vsBuilding: 0.4, ship: true },
  gunship: { size: 1, hp: 1000, dmg: 40, reach: 0,   range: 8.5, cd: 3.4, speed: 1.5,  acquire: 9,  engage: 8.5, radius: 0.8,  spacing: 1.9,  cols: 4, vsBoat: 0.5, splash: 1.4, vsBuilding: 3, ship: true },
  // Planes (air: true) are squads of one that fly from an Airfield (src/sim/planes.js); their speed and reach are in AIR.
  // dmg: one whole attack, the only one of a sortie. engage: how far a fighter sees another plane.
  fighter: { size: 1, hp: 110,  dmg: 70, reach: 0,   range: 3,   cd: 1.0, speed: 6,    acquire: 0,  engage: 8,   radius: 0.4,  spacing: 1.2,  cols: 3, air: true },
  bomber:  { size: 1, hp: 200,  dmg: 70, reach: 0,   range: 0.5, cd: 1.0, speed: 4.5,  acquire: 0,  engage: 4,   radius: 0.5,  spacing: 1.2,  cols: 3, vsBoat: 1, splash: 1.5, vsBuilding: 0.6, air: true },
};
export const SHIP_ORDER = ['patrol', 'gunship'];
export const AIR_ORDER = ['fighter', 'bomber'];
export const ALL_ROLES = [...ROLE_ORDER, ...SHIP_ORDER, ...AIR_ORDER];
// Damage multiplier, attacker role -> defender role. Line beats Shock, Shock beats Ranged and Siege, Ranged beats Line.
// At sea: for the same price patrol ships beat gunships; Siege on the shore beats both; Ranged squads slowly beat a patrol ship.
// In the air: fighters hit only planes. Bombs hit everything on the ground or the water; what hits a plane is in AIR.flak.
export const COUNTER = {
  line:    { line: 1,    ranged: 1.15, shock: 2.3,  siege: 1.8, patrol: 0.2, gunship: 0.2 },   // (no sword reaches a ship)
  ranged:  { line: 1.65, ranged: 1,    shock: 0.5,  siege: 1.2, patrol: 0.35, gunship: 0.2 },
  shock:   { line: 0.5,  ranged: 2.5,  shock: 1,    siege: 2.6, patrol: 0.2, gunship: 0.2 },
  siege:   { line: 1.25, ranged: 1.25, shock: 0.75, siege: 1,   patrol: 1.5, gunship: 4 },
  patrol:  { line: 0.6,  ranged: 0.6,  shock: 0.4,  siege: 0.6, patrol: 1,   gunship: 0.9 },
  gunship: { line: 1,    ranged: 1.1,  shock: 0.7,  siege: 0.6, patrol: 0.9, gunship: 1 },
  fighter: { fighter: 0.9, bomber: 1.4 },
  bomber:  { line: 0.6,  ranged: 0.6,  shock: 0.6,  siege: 2.6, patrol: 3.5, gunship: 5 },
};
export const PROJECTILE_SPEED = { arrow: 13, bullet: 34, shell: 9, rocket: 14, bomb: 6 };
export const PROJECTILE_BY_AGE = { ranged: ['arrow', 'bullet', 'bullet', 'bullet'], siege: ['shell', 'shell', 'shell', 'rocket'],
  patrol: ['arrow', 'shell', 'shell', 'shell'], gunship: ['shell', 'shell', 'shell', 'shell'],
  fighter: ['bullet', 'bullet', 'bullet', 'bullet'], bomber: ['bomb', 'bomb', 'bomb', 'bomb'] };
export const DAMAGE_JITTER = 0.15;       // +-15% per hit
export const LEASH = 9;                  // soldiers drift at most this far from their squad while fighting
export const ROUT_AT = 0.34;             // a squad below this share of its soldiers may break and run
export const ROUT_SPEED = 1.3;
export const REFORM_TIME = 4;            // seconds a routed squad needs to recover once safe

export const UNIT_NAMES = {
  line:   ['Spearmen', 'Pikemen', 'Riflemen', 'Assault Infantry'],
  ranged: ['Archers', 'Musketeers', 'Machine Gunners', 'Fire Team'],
  shock:  ['Knights', 'Cuirassiers', 'Armoured Cars', 'Tanks'],
  siege:  ['Catapults', 'Cannons', 'Howitzers', 'Rocket Artillery'],
  patrol:  ['Galley', 'Sloop', 'Torpedo Boat', 'Destroyer'],
  gunship: ['Catapult Ship', 'Frigate', 'Ironclad', 'Battleship'],
  fighter: ['Biplane', 'Biplane', 'Biplane', 'Jet Fighter'],   // (no planes before the Industrial Age)
  bomber:  ['Biplane Bomber', 'Biplane Bomber', 'Biplane Bomber', 'Jet Bomber'],
};
export const ROLE_INFO = {
  line:   { name: 'Line', key: '1', strong: 'Shock and Siege', weak: 'Ranged', blurb: 'Close-combat infantry that holds its ground.' },
  ranged: { name: 'Ranged', key: '2', strong: 'Line', weak: 'Shock', blurb: 'Shoots from a distance.' },
  shock:  { name: 'Shock', key: '3', strong: 'Ranged and Siege', weak: 'Line', blurb: 'Fast and heavy.' },
  siege:  { name: 'Siege', key: '4', strong: 'Forts and capitals', weak: 'Shock', blurb: 'Long range and splash damage. Needs a Workshop.' },
  patrol:  { name: 'Patrol ship', key: '5', strong: 'troop boats and Gunships', weak: 'Ranged on the shore and forts', blurb: 'Fast. Hunts at sea and blockades harbours.' },
  gunship: { name: 'Gunship', key: '6', strong: 'towns, walls and troops near the coast', weak: 'Patrol ships and Siege', blurb: 'Slow. Shells the shore from out at sea.' },
  fighter: { name: 'Fighter', key: '7', strong: 'planes', weak: 'Ranged, forts and patrol ships', blurb: 'Hits only planes. Takes off by itself when enemy planes come near its Airfield.' },
  bomber:  { name: 'Bomber', key: '8', strong: 'Siege, ships and packed troops', weak: 'Fighters, Ranged, forts and patrol ships', blurb: 'Drops one bomb, then flies home to rearm. Squads near the bomb hit weaker for a while, and a bombed town stops all work.' },
};

export const RECRUIT = {
  line:   { cost: { gold: 45, wood: 10 }, time: 8,  upkeep: 0.03 },   // upkeep = food per soldier per second
  ranged: { cost: { gold: 40, wood: 30 }, time: 8,  upkeep: 0.03 },
  shock:  { cost: { gold: 90 },           time: 11, upkeep: 0.08 },
  siege:  { cost: { gold: 70, wood: 80 }, time: 14, upkeep: 0.16 },
  patrol:  { cost: { gold: 75, wood: 40 },   time: 10, upkeep: 0.4 },   // (a ship's whole crew)
  gunship: { cost: { gold: 160, wood: 90 }, time: 20, upkeep: 0.8 },
  fighter: { cost: { gold: 45, wood: 20 },   time: 10, upkeep: 0.25 },
  bomber:  { cost: { gold: 80, wood: 35 },   time: 14, upkeep: 0.4 },
};
// A squad at a friendly barracks or the capital regains a soldier every `interval` s for 90% of its share of the price.
// From the Industrial Age a squad anywhere in its own land (and with Supply Lines, anywhere outside a fight) regains one every `field` s.
export const REINFORCE = { interval: 2.5, costShare: 0.9, field: 5 };

// ---------------------------------------------------------------- warships
// Two ships built at a Harbour. Their fighting numbers are in ROLES, COUNTER and RECRUIT with the squads'.
export const SHIPS = {
  speed: { patrol: [2.8, 3.4, 3.8, 4.2], gunship: [1.5, 1.8, 2.0, 2.3] },   // tiles per second by age (a boat full of troops: BOATS.speed)
  turn: { patrol: 0.16, gunship: 0.08 },   // how quickly each swings round, 0 to 1 a tick
  spacing: 1.7,          // ships sent to one place keep this far apart
  offShore: 2.5,         // a ship sent close to land waits up to this far from there if that takes it off the shore
  leash: 8,              // a ship waiting on the water goes this far from its place after an enemy, then comes back
  escort: 1.7,           // how far off a boat's side its escort sails
  screen: { radius: 3, damage: 0.25 },   // troops in a boat take this share of damage with a warship of their side this near
  fortReach: 3,          // forts and keeps reach this much further out to sea...
  fortDmg: 2,            // ...and hit ships this many times as hard
  // off a harbour of its own a damaged ship regains `rate` of its health a second for `costShare` of that share of its
  // price, once it has been out of the fighting for `calm` seconds
  repair: { radius: 4.5, rate: 0.035, costShare: 0.4, calm: 5 },
  // a town hit by a warship's shells: for this many seconds it earns `income` of its yield, and does not grow or repair its walls
  shelled: { time: 5, income: 0.5 },
};
// An enemy warship waiting within `radius` tiles of a harbour's dock blockades it after `set` seconds: no income, and
// nobody boards there or lands within `radius` of it. It ends when no such ship has been there for `lift` seconds.
// detour: how much longer a route (10 = one plains tile) troops accept to board at a harbour that is open.
export const BLOCKADE = { radius: 5, set: 2, lift: 3, detour: 600 };

// ---------------------------------------------------------------- aircraft
// Planes are built at an Airfield from the Industrial Age and fly from it: out, one attack, home, rearm. They are off the
// ground for everything else: they take and hold no land, block nobody and raise no alarm.
export const AIR = {
  age: 2,                // the first age with Airfields and planes
  perField: 3,           // planes one Airfield can hold, counting those still being built
  // by age (a nation keeps its planes only from `age` on, so the first two are never used)
  speed: { fighter: [6, 6, 6, 9], bomber: [4.5, 4.5, 4.5, 7] },   // tiles per second
  range: [20, 20, 20, 28],   // how far from its Airfield a plane can be sent, in tiles
  rearm: { fighter: 8, bomber: 12 },   // seconds on the ground after an attack...
  turnround: 2,          // ...and after coming home without one
  strip: 0.6,            // seconds between two planes taking off from one Airfield
  turn: 0.12,            // how quickly a plane swings round, 0 to 1 a tick
  loiter: 9,             // seconds a fighter circles where it was sent, waiting for enemy planes
  fuel: 45,              // seconds in the air before a plane goes home whatever happens
  seek: 4,               // a bomber sent to a place looks this far around it for something to hit
  drop: 0.7,             // seconds a bomb takes to come down
  scramble: 13,          // parked fighters take off against enemy planes this close to their Airfield
  // What a bomb does besides its damage. For `town` seconds the town it falls on builds nothing, recruits nobody and fills up
  // no squads. For `squad` seconds the squads within `reach` tiles deal `hit` times their damage on the ground. The same
  // town can't be stopped twice in `every` seconds, and the bomb puts all squads within `guard` tiles on their guard for as
  // long: no other bomb shakes them. So a few bombers are worth having, and many more add little.
  stun: { town: 10, every: 20, squad: 10, hit: 0.3, reach: 4, guard: 8 },
  // What shoots at planes, and the share of a plane's full health each hit takes. The same in every age, so Archers are as
  // good against a jet as a Fire Team is; a jet is only quicker out of their reach. Towers shoot as far as at anything else.
  flak: { ranged: { range: 6.5, hit: 0.009 }, tower: { hit: 0.08 }, patrol: { range: 6.5, hit: 0.09 } },
  // parked planes regain `rate` of their health a second for `costShare` of that share of their price
  repair: { rate: 0.05, costShare: 0.4 },
};
// Where a town's buildings stand around its middle, in tiles, when it has more than one (the fourth: a level 4 town's extra
// slot). Planes park beside their Airfield, so the simulation and both ways of drawing the board share this.
export const TOWN_SPOTS = [[0, -0.05], [-1.35, 0.35], [1.35, 0.4], [0.05, 1.05]];
export const PLANE_STANDS = [[-0.95, 0.7], [0, 0.88], [0.95, 0.7]];   // around the Airfield's own place

// ---------------------------------------------------------------- ages
// Each age makes troops and walls stronger (stat), raises recruiting costs (costMult) and changes how a nation runs
// (AGE_PERKS). The stat steps are small, so an age ahead helps without deciding a war on its own.
export const AGES = [
  { name: 'Medieval',   stat: 1.0,  speed: 1.0,  costMult: 1.0,  cost: null,                     time: 0 },
  { name: 'Gunpowder',  stat: 1.25, speed: 1.0,  costMult: 1.5,  cost: { gold: 300, wood: 180, food: 120 },  time: 22 },
  { name: 'Industrial', stat: 1.5,  speed: 1.12, costMult: 2.1,  cost: { gold: 640, wood: 380, food: 260 },  time: 26 },
  { name: 'Modern',     stat: 1.75, speed: 1.25, costMult: 2.8,  cost: { gold: 1100, wood: 620, food: 420 }, time: 30 },
];
// What each age changes, by age (index 0 = Medieval). Every value holds from the age where it first changes.
export const AGE_PERKS = {
  // Gunpowder: cannon towers, bigger squads, better trades, more land before over-extension, bigger and faster boats
  towerDmg:    [1, 1.5, 1.5, 1.5],      // forts and keeps: tower damage...
  towerRange:  [1, 1.35, 1.35, 1.35],   // ...tower range (a fort then reaches 8.8 tiles, past any archer; a siege gun's 10 still outranges it)...
  walls:       [1, 1.2, 1.2, 1.2],      // ...and wall strength, on top of the age's stat
  squadExtra:  [0, 2, 2, 2],            // extra soldiers in Line and Ranged squads
  tradeGet:    [50, 65, 65, 65],        // a trade of TRADE.lot brings back this much
  freeRegions: [6, 9, 9, 12],           // regions held before each extra one costs OVEREXTEND_GOLD
  boatLoad:    [1, 0.6, 0.6, 0.6],      // time to board and land
  // Industrial: busier buildings, faster building and growth, level 4 towns, refills in your own land, faster at home
  econ:        [1, 1, 1.3, 1.3],        // Farm, Lumber Mill and Market output
  buildTime:   [1, 1, 0.6, 0.6],
  growTime:    [1, 1, 0.6, 0.6],        // peace time a town needs to grow a level
  maxLevel:    [3, 3, 4, 4],
  fieldRefill: [0, 0, 1, 1],            // damaged squads refill anywhere in your own land (REINFORCE.field)
  homeSpeed:   [1, 1, 1.25, 1.25],      // movement inside your own land
  // Modern: an extra building slot in level 4 towns, claims two regions out and quicker, faster recruiting and longer
  // queues, siege that outranges every tower, lighter upkeep
  bigTownSlot: [0, 0, 0, 1],
  claimReach:  [1, 1, 1, 2],            // 2: a region next to an unclaimed region next to your land
  claimTime:   [1, 1, 1, 0.55],
  claims:      [2, 2, 2, 3],            // claims running at once
  recruitTime: [1, 1, 1, 0.7],
  queue:       [5, 5, 5, 8],            // squads waiting in one town's queue
  siegeRange:  [1, 1, 1, 1.35],         // 13.5 tiles, past every tower (a keep's reach 10.1)
  upkeep:      [1, 1, 1, 0.8],          // food each soldier eats
};
// Ages cost less for nations that are behind: `smaller` off for holding fewer regions than the leader, and `known` off
// an age another nation has already reached. Both together: 0.8 x 0.8, so 36% off.
export const AGE_DISCOUNT = { smaller: 0.2, known: 0.2 };
// Walls and towers of a Fort, and of the keep every capital has.
export const FORT = { hp: 1100, towers: 2, dmg: 12, range: 6.5, cd: 1.4, defence: 0.85 };
export const KEEP = { hp: 3600, towers: 3, dmg: 14, range: 7.5, cd: 1.2, defence: 0.85 };
// The numbers behind each doctrine.
export const DOCTRINE = {
  conscription: { cost: 0.75, time: 0.7 },             // Line and Ranged squads: price and training time
  fortified:    { cost: 0.6, walls: 1.6, towers: 1.3 }, // forts: price, wall strength, tower damage
  mercantile:   { yield: 1.4, trade: 75 },             // Markets and Harbours; what a trade brings back
  supply:       { speed: 1.15 },                       // movement everywhere (and squads refill outside your land)
  trenches:     { defence: 0.75 },                     // damage taken inside your own land
  industry:     { income: 1.2 },                       // all income before upkeep
  blitz:        { hp: 1.3, dmg: 1.3, capture: 2 },     // Shock units; how fast they take towns
  homeguard:    { size: 2, cooldown: 0.5, hp: 1 },     // militia size, time between risings, health (normally MILITIA.hpMult)
  planned:      { upkeep: 0.6 },                       // food each soldier eats (and no over-extension cost)
  // follow-ups (2.10): offered only to a nation that picked the doctrine before them in DOCTRINE_NEXT
  levy:         { extra: 4 },                          // more soldiers in Line and Ranged squads, same price
  starforts:    { towers: 1, cover: 0.7 },             // forts and the keep: extra towers; damage taken by defenders inside their walls (FORT.defence)
  companies:    { yield: 1.4, trade: 90 },             // Markets and Harbours again (on top of Mercantilism); a trade
  mobilisation: { cost: 0.75, time: 0.5 },             // Line and Ranged again (on top of Conscription): price, training time
  motorised:    { speed: 1.3, refill: 0.5 },           // movement everywhere (in place of Supply Lines' 1.15); time between field refills
  bunkers:      { walls: 0.6, towerCd: 0.5 },          // forts and keeps: damage their walls take; time between tower shots
  depth:        { defence: 0.6, refill: 0.5 },         // damage taken in your own land (in place of Trench Warfare's); refill time there
  worldtrade:   { share: 0.5, trade: 100 },            // Markets and Harbours also yield Food and Wood, this share of their Gold
  production:   { cost: 0.75 },                        // every squad and building
  barrage:      { range: 1.4, splash: 1.4 },           // only in saves from before 2.9: Siege range and splash
};
const pct = m => Math.round(Math.abs(1 - m) * 100) + '%', D = DOCTRINE;
const faster = m => Math.abs(m - 0.5) < 1e-9 ? 'twice as fast' : `${pct(m)} faster`;   // a time multiplier, in words
const times = k => ({ 2: 'twice', 3: 'three times', 4: 'four times' }[k] || `${k} times`);
const shareOf = m => Math.abs(m - 0.5) < 1e-9 ? 'half as much as' : `${Math.round(m * 100)}% as much as`;
// Every doctrine, by the age it is chosen in. Each age offers three, one of each kind: attack, defence, economy.
export const DOCTRINE_KINDS = ['attack', 'defence', 'economy'];
export const DOCTRINES = {
  1: [
    { id: 'conscription', kind: 'attack', name: 'Conscription', desc: `Line and Ranged squads cost ${pct(D.conscription.cost)} less and train ${faster(D.conscription.time)}.` },
    { id: 'fortified', kind: 'defence', name: 'Fortified Towns', desc: `Forts cost ${pct(D.fortified.cost)} less, with ${pct(D.fortified.walls)} stronger walls and towers that hit ${pct(D.fortified.towers)} harder.` },
    { id: 'mercantile', kind: 'economy', name: 'Mercantilism', desc: `Markets and Harbours earn ${pct(D.mercantile.yield)} more, and a trade brings back ${D.mercantile.trade} instead of ${AGE_PERKS.tradeGet[1]}.` },
  ],
  2: [
    { id: 'supply', kind: 'attack', name: 'Supply Lines', desc: `Damaged squads refill anywhere outside a fight, even in enemy land, and your troops march ${pct(D.supply.speed)} faster everywhere.` },
    { id: 'trenches', kind: 'defence', name: 'Trench Warfare', desc: `Your troops take ${pct(D.trenches.defence)} less damage inside your own land.` },
    { id: 'industry', kind: 'economy', name: 'Heavy Industry', desc: `+${pct(D.industry.income)} Food, Wood and Gold income.` },
    { id: 'levy', kind: 'attack', name: 'Mass Levy', desc: `Line and Ranged squads have ${D.levy.extra} more soldiers, at the same price.` },
    { id: 'starforts', kind: 'defence', name: 'Star Forts', desc: `Forts and your capital's keep get one more tower each, and defenders inside their walls take ${pct(D.starforts.cover)} less damage instead of ${pct(FORT.defence)}.` },
    { id: 'companies', kind: 'economy', name: 'Trading Companies', desc: `Markets and Harbours earn ${pct(D.companies.yield)} more again, and a trade brings back ${D.companies.trade}.` },
  ],
  3: [
    { id: 'blitz', kind: 'attack', name: 'Blitzkrieg', desc: `Shock units get ${pct(D.blitz.hp)} more health and damage, and take towns twice as fast.` },
    { id: 'homeguard', kind: 'defence', name: 'Home Guard', desc: 'Towns raise militia twice as big and twice as often, and the militia fight at full strength.' },
    { id: 'planned', kind: 'economy', name: 'Planned Economy', desc: `Soldiers eat ${pct(D.planned.upkeep)} less food, and holding many regions costs no gold.` },
    { id: 'mobilisation', kind: 'attack', name: 'Total Mobilisation', desc: `Line and Ranged squads cost ${pct(D.mobilisation.cost)} less again and train ${faster(D.mobilisation.time)}.` },
    { id: 'motorised', kind: 'attack', name: 'Motorised Columns', desc: `Your troops march ${pct(D.motorised.speed)} faster everywhere (instead of ${pct(D.supply.speed)}), and damaged squads refill ${faster(D.motorised.refill)} anywhere.` },
    { id: 'bunkers', kind: 'defence', name: 'Bunker Line', desc: `The walls of your forts and capital take ${pct(D.bunkers.walls)} less damage, and their towers shoot ${faster(D.bunkers.towerCd)}.` },
    { id: 'depth', kind: 'defence', name: 'Defence in Depth', desc: `Your troops take ${pct(D.depth.defence)} less damage inside your own land (instead of ${pct(D.trenches.defence)}), and damaged squads there refill ${faster(D.depth.refill)}.` },
    { id: 'worldtrade', kind: 'economy', name: 'World Trade', desc: `Markets and Harbours also bring in Food and Wood, ${shareOf(D.worldtrade.share)} their Gold, and a trade brings back ${D.worldtrade.trade}.` },
    { id: 'production', kind: 'economy', name: 'Mass Production', desc: `Every squad and building costs ${pct(D.production.cost)} less.` },
  ],
};
// The branching table. Picking the doctrine on the left offers the one on the right in the next age, in place of that
// age's standard doctrine of the same kind; the other two kinds offer their standard doctrines. A doctrine that is
// nobody's follow-up is its age's standard one.
export const DOCTRINE_NEXT = {
  conscription: 'levy', fortified: 'starforts', mercantile: 'companies',        // Gunpowder -> Industrial
  supply: 'motorised', trenches: 'depth', industry: 'production',               // Industrial -> Modern
  levy: 'mobilisation', starforts: 'bunkers', companies: 'worldtrade',
};
// Doctrines from saves made before 2.9, still honoured.
export const OLD_DOCTRINES = { railways: 'Railways', barrage: 'Barrage' };

// ---------------------------------------------------------------- economy
export const START_RES = { food: 100, wood: 130, gold: 170 };
export const CAPITAL_INCOME = { food: 1.2, wood: 1.3, gold: 1.7 };
export const REGION_YIELD = 1.0;                  // per second at town level 1
export const RICH_MULT = 1.6;
export const LEVEL_MULT = [0, 1, 1.6, 2.3, 2.8];  // index = town level (level 4 from the Industrial Age)
export const LEVEL_UP_TIME = [0, 40, 100, 160];   // seconds of peace a town needs to reach level 2, 3 and 4 (times AGE_PERKS.growTime)
// Building descriptions fill {rate}, {gold} and {food} with the owner's current numbers.
// Farms, Lumber Mills and Markets each add their resource: `base` per second times the town's level multiplier
// (so developing a town raises its building too), and `match` times more on land that already yields that resource.
export const ECON = { farm: 'food', lumber: 'wood', market: 'gold' };
export const ECON_YIELD = { base: 0.9, match: 1.5 };
// Building slots: one per region. A few contested regions between nations hold two, and the bandit stronghold
// (the most central bandit camp) holds three. Counts are per map size; multiplayer maps get mirrored sets.
export const SLOTS = { contested: { small: 3, medium: 3, large: 4, huge: 6 }, strongholds: { small: 1, medium: 1, large: 2, huge: 3 } };
export const DEVELOP = { cost: { food: 110, wood: 40 }, mult: [0, 0, 1, 1.6, 2.4] };  // feed a town to raise it one level now: price times mult[new level]
export const OVEREXTEND_GOLD = 0.12;              // gold per second for each region past AGE_PERKS.freeRegions
export const CLAIM = { cost: { wood: 40, gold: 20 }, growth: 0.12, time: 7 };   // time times AGE_PERKS.claimTime
export const TRADE = { lot: 100 };                // sell 100 of one resource for AGE_PERKS.tradeGet of another, any time
export const STARVE = { interval: 2, damage: 0.03 };   // with no food, every soldier loses 3% health every 2 s
// Harbours earn from fishing boats and the docks: this much per second at a level 1 town, times the town's level multiplier.
export const HARBOUR_YIELD = { gold: 0.5, food: 0.3 };
// Allies trade with each other: every living ally (or teammate) adds `trade` per second, a share `perAge` more for each
// age past the first. A nation that declares war on its ally fights that nation at `betrayal` strength: its troops deal
// 70% damage to it and take damage as if they had 70% health, until the two make peace or one of them falls.
export const ALLIANCE = { trade: { gold: 1.2, food: 0.6, wood: 0.6 }, perAge: 0.3, betrayal: 0.7, offerEvery: 180 };

export const BUILDINGS = {
  barracks: { name: 'Barracks', key: 'B', cost: { wood: 70 },           time: 10, desc: 'Recruit squads here. Damaged squads refill here, fastest.' },
  fort:     { name: 'Fort',     key: 'F', cost: { wood: 80, gold: 40 }, time: 14, desc: 'Towers shoot invaders, defenders take less damage, and the town cannot be captured until it falls.' },
  farm:     { name: 'Farm',     key: 'O', cost: { wood: 55, gold: 15 }, time: 10, desc: 'Adds Food: {rate} per second at a level 1 town, more as the town grows, and half as much again on farmland.' },
  lumber:   { name: 'Lumber Mill', key: 'L', cost: { wood: 30, gold: 45 }, time: 10, desc: 'Adds Wood: {rate} per second at a level 1 town, more as the town grows, and half as much again in forest land.' },
  market:   { name: 'Market',   key: 'K', cost: { wood: 60, gold: 20 }, time: 10, desc: 'Adds Gold: {rate} per second at a level 1 town, more as the town grows, and half as much again on gold land. Best deep inside your land, where towns grow.' },
  workshop: { name: 'Workshop', key: 'G', cost: { wood: 90, gold: 50 }, time: 14, desc: 'Builds Siege units, the best answer to forts and capitals.' },
  harbour:  { name: 'Harbour',  key: 'P', cost: { wood: 90, gold: 30 }, time: 12, coastal: true, desc: 'Your squads can cross water: they board here and land on any beach. Land across the sea becomes claimable. Also brings in {gold} gold and {food} food per second at a level 1 town, more as the town grows. Coast only.' },
  airfield: { name: 'Airfield', key: 'I', cost: { wood: 90, gold: 60 }, time: 16, age: AIR.age, desc: `Builds Fighters and Bombers, and holds up to ${AIR.perField}. If the town falls, the planes parked here are lost.` },
};
// FORT and KEEP (the capital's walls) are set out above the doctrines, which use them.
export const WALL_REPAIR = 0.015;                 // walls regain 1.5% of their strength per second when no enemy is near
export const CAPTURE = { radius: 3, time: 10, fullAt: 6, decay: 2 };   // fullAt = attackers needed for full speed
export const MILITIA = { size: 6, capitalSize: 9, cooldown: 45, capitalCooldown: 28, hpMult: 0.65, linger: 25 };
// bandits guard their camp: they fight only enemies within `guard` tiles of it, or within `angryGuard` tiles
// for `angryFor` seconds after being hit. No camp is closer than `minStartDist` tiles to a starting capital.
export const BANDITS = { loot: { gold: 110, wood: 60 }, campChance: 0.35, richCampChance: 0.85, guard: 7, angryGuard: 12, angryFor: 10, minStartDist: 11 };

// ---------------------------------------------------------------- match
// Late-game pressure: Total War (more income, weaker walls), then the Last Stand (walls crumble, no repairs,
// domination needs less land), then in multiplayer the time limit, where the highest score wins.
export const TOTAL_WAR = { incomeMult: 1.5, wallMult: 0.6, multiplayerAt: 480, singleplayerAt: 900, lastStandAfter: 240, lastStandWallMult: 0.5 };
export const DOMINATION = { share: 0.65, hold: 45, lastStandShare: 0.55, lastStandHold: 30 };
export const MATCH_LIMIT = { multiplayer: 900 };   // at 15:00 the highest score wins

// ---------------------------------------------------------------- AI
export const DIFFICULTY = {
  easy:   { label: 'Easy',   income: 0.8,  think: 3.0, counterSkill: 0.25, attackRatio: 1.6, expand: 0.8, navy: 0.75, air: 0.6, airWait: 50 },
  normal: { label: 'Normal', income: 1.0,  think: 2.0, counterSkill: 0.65, attackRatio: 1.3, expand: 1.0, navy: 1.0, air: 1.0, airWait: 15 },
  hard:   { label: 'Hard',   income: 1.15, think: 1.0, counterSkill: 0.95, attackRatio: 1.1, expand: 1.2, navy: 1.2, air: 1.2, airWait: 0 },
};
// The AI at sea (src/sim/ai_navy.js); each difficulty's `navy` scales what it spends.
export const AI_NAVY = {
  army: 16,              // soldiers before the first ship
  share: [0.2, 0.5],     // part of what its forces cost that goes into ships: at peace, and at war with someone across the sea
  pressed: 0.6,          // enemy strength at its towns, against its own army, that stops it building ships
  answer: 0.12,          // the same where the sea does not matter but enemy ships shell its coast
  guns: 0.45,            // part of the fleet's cost in gunships, at war
  most: 12,              // ships at most
  hurt: 0.5, mended: 0.9,   // ships below this share of their health go home, and stay until they have this much
  raid: 10,              // enemy ships within this many tiles of one of its towns are raiders
  close: 0.34,           // part of the patrol ships that go to close an enemy harbour before any go hunting
  hunt: 26,              // patrol ships go this far after a troop boat
  fort: 110,             // how strong a fort counts against ships (a new gunship: about 120)
  shore: 6, massed: 3.5, // archers and siege guns this close to a place on the water count too, each this many times as much for shooting together
  odds: 1.1,             // strength wanted, for each point of the enemy's, before going to an enemy coast
  leave: 1.3,            // the enemy's strength, against that of its own ships there, that makes them leave
  shell: 8, wait: 45,    // a landing waits for this many seconds of shelling, and for the gunships at most this long
};
// The AI in the air (src/sim/ai_air.js); each difficulty's `air` scales what it spends, and it waits `airWait` seconds into
// the Industrial Age before its first Airfield.
export const AI_AIR = {
  army: 50,              // soldiers before the first Airfield, and before each plane
  alarm: 0.5,            // the share of that which will do when the enemy has planes
  land: 6, perField: 9,  // regions before the first Airfield, and for each one after it
  fields: 3,             // Airfields at most
  share: 0.2,            // part of what its forces cost that goes into planes, at war
  peace: 0.08,           // the same with nobody to fight
  answer: 0.6,           // fighters wanted for each enemy plane
  ranged: 0.05, most: 0.6,   // more Ranged squads wanted for each enemy plane, up to this much of the army
  siege: 0.5,            // Siege wanted against enemy bombers, as a share of what it would want otherwise
  fit: 0.7,              // planes below this share of their health stay on the ground
  worth: 28,             // what a bomb should destroy, at least, in gold and wood at Medieval prices
  battle: 1.5,           // how much more it cares about an enemy squad that is fighting
  blow: 0.045,           // what a point of damage is worth that a bombed squad doesn't deal, in gold
  halt: 0.5,             // what stopping a town is worth, as a share of the price of the work that stops
  risk: 0.9,             // the share of its health a plane may expect to lose on the way there and back
};
export const DIPLOMACY = { truce: 120, minWar: 60, declareChance: 0.35 };   // seconds of truce after peace; seconds before peace talks
// lean: how much each personality likes each kind of doctrine; the situation can still tip the choice (src/sim/ai_match.js)
export const PERSONALITIES = {
  warlord:     { label: 'Warlord',     blurb: 'Builds armies early and attacks the weakest neighbour.', aggression: 1.35, expand: 0.85, tech: 0.7, forts: 0.3, markets: 0.6, favour: 'shock', warRatio: 1.3, peaceRatio: 0.35, allyBias: 0.3, lean: { attack: 1, defence: 0.62, economy: 0.62 } },
  architect:   { label: 'Architect',   blurb: 'Expands, fortifies and races through the ages.',        aggression: 0.95, expand: 1.25, tech: 1.5, forts: 1.2, markets: 1.0, favour: 'siege', warRatio: 1.7, peaceRatio: 0.6, allyBias: 0.6, lean: { attack: 0.62, defence: 1, economy: 0.62 } },
  merchant:    { label: 'Merchant',    blurb: 'Grows rich, seeks allies, fights when provoked.',        aggression: 0.82, expand: 1.05, tech: 1.0, forts: 0.6, markets: 1.8, favour: 'ranged', warRatio: 2.0, peaceRatio: 0.8, allyBias: 1.5, lean: { attack: 0.62, defence: 0.62, economy: 1 } },
  opportunist: { label: 'Opportunist', blurb: 'Strikes whoever is already at war or left undefended.',   aggression: 1.0, expand: 1.0, tech: 1.0, forts: 0.5, markets: 0.9, favour: 'line', warRatio: 1.25, peaceRatio: 0.5, allyBias: 0.8, lean: { attack: 0.8, defence: 0.6, economy: 0.75 } },
};
// Nation ids index war and relation tables; bandits are 0 and a match has at most 8 nations besides.
export const NATION_SLOTS = 16;

export const NATION_COLORS = [
  { id: 'bandit', name: 'Bandits', base: '#8a7f6e', light: '#b9ad97', dark: '#4e463b' },
  { id: 'crimson', name: 'Crimson', base: '#e0443e', light: '#ff8a72', dark: '#8c1f25' },
  { id: 'cobalt', name: 'Cobalt', base: '#3b7fe0', light: '#86b8ff', dark: '#1d4590' },
  { id: 'amber', name: 'Amber', base: '#f0a722', light: '#ffd36b', dark: '#9a5c0d' },
  { id: 'jade', name: 'Jade', base: '#25b07a', light: '#76e0ad', dark: '#0f6646' },
  { id: 'violet', name: 'Violet', base: '#9157d9', light: '#c49cff', dark: '#4f2a8a' },
  { id: 'rose', name: 'Rose', base: '#e8579f', light: '#ff9cce', dark: '#8f2360' },
  { id: 'teal', name: 'Teal', base: '#14aabd', light: '#6fe0ec', dark: '#0b5e69' },
  { id: 'onyx', name: 'Onyx', base: '#4d5466', light: '#959db0', dark: '#23262f' },
];
