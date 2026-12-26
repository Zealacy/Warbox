// The lessons of the tutorial: for each one a small match set up for it, and the steps that lead through it. The steps
// ask everything of a coach `t` (the one on screen is in tutorial.js, the checks bring their own):
//   st, me, N, spots   the match, the player and the places the lesson is about
//   mine()             the player's squads, ships and planes;  picked: the ids of the selected ones
//   sent               how many commands of each type the player has given
//   ensure(cost)       tops up the treasury, so that a step is never blocked by an empty purse
import { createMatch } from '../sim/sim.js';
import { spawnSquad, rebuildIndex } from '../sim/units.js';
import { ageCost, buildingCost, openSpot, recruitCost, setWar, startAge, underFire } from '../sim/world.js';
import { basePlane, orderPlanes } from '../sim/planes.js';
import { AGES, AIR, BUILDINGS, ROLES, ROLE_INFO, TICK_RATE, UNIT_NAMES } from '../config.js';

const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const PLAYERS = foe => [{ name: 'Valdoria', human: true, color: 1, team: 1 }, { name: 'Kesh', color: 2, team: 2, ...foe }];
const match = (seed, type, foe) => createMatch({ seed, mode: 'tutorial', size: 'small', type, victory: 'conquest', totalWar: false, players: PLAYERS(foe) });
const apart = (a, b) => Math.hypot(a.cx - b.cx, a.cy - b.cy);

// Every bandit camp but one goes: the others would only distract.
function onlyCamp(st, keep = -1) {
  for (const sq of st.squads) if (sq.n === 0 && (keep < 0 || sq.camp !== keep)) { sq.dead = true; for (const s of st.soldiers) if (s.sq === sq.id) s.hp = 0; }
  st.soldiers = st.soldiers.filter(s => s.hp > 0); st.squads = st.squads.filter(sq => !sq.dead);
  for (const R of st.regions) if (R.camp && R.id !== keep) R.camp = false;
  rebuildIndex(st);
}

// ------------------------------------------------------------------ first steps
// A small two-nation map. The rival grows slowly, never advances an age, keeps a small army and stays at
// peace until the last step; one bandit camp sits near the player's capital.
function buildFirst() {
  const st = match('warbox-tutorial', 'continent', { ai: { personality: 'merchant', difficulty: 'easy' } });
  const me = st.nations[1], foe = st.nations[2], map = st.map;
  foe.ai.income = 0.45; foe.ai.maxArmy = 30; foe.ai.noAge = true;
  const keep = st.regions[foe.capital]; keep.mhp *= 0.5; keep.hp = keep.mhp;
  // hops from the player's capital, to pick the regions the steps point at
  const hops = new Array(map.regions.length).fill(99), q = [me.capital]; hops[me.capital] = 0;
  while (q.length) { const r = q.shift(); for (const a of map.regions[r].adj) if (hops[a] > hops[r] + 1) { hops[a] = hops[r] + 1; q.push(a); } }
  const home = map.regions[me.capital], dist = r => (map.regions[r].cx - home.cx) ** 2 + (map.regions[r].cy - home.cy) ** 2;
  const nearFoe = r => r === foe.capital || map.regions[foe.capital].adj.includes(r);
  const free = st.regions.filter(R => R.owner === 0 && !R.camp && hops[R.id] === 1).sort((a, b) => dist(a.id) - dist(b.id));
  const claim = free.length ? free[0].id : -1;
  // the camp: the nearest existing one two hops away, or a new one
  let camp = st.regions.filter(R => R.camp && R.owner === 0 && hops[R.id] === 2 && !nearFoe(R.id)).sort((a, b) => dist(a.id) - dist(b.id))[0];
  if (!camp) {
    const cand = st.regions.filter(R => R.owner === 0 && hops[R.id] === 2 && R.id !== claim && !nearFoe(R.id)).sort((a, b) => dist(a.id) - dist(b.id))[0];
    if (cand) {
      cand.camp = true; const M = map.regions[cand.id];
      spawnSquad(st, 0, 'line', M.cx - 1.1, M.cy + 0.8, { bandit: true, camp: cand.id, size: 6 });
      spawnSquad(st, 0, 'ranged', M.cx + 1.1, M.cy + 0.8, { bandit: true, camp: cand.id, size: 4 });
      camp = cand;
    }
  }
  onlyCamp(st, camp ? camp.id : -1);
  st.tutorial = { claim, camp: camp ? camp.id : -1, foe: foe.id };
  return st;
}

function firstSteps(t, touch) {
  const me = t.me, sp = t.spots, unit = r => UNIT_NAMES[r][t.N.age], Tap = touch ? 'Tap' : 'Click';   // phones and tablets get touch wording
  const owned = rid => rid >= 0 && t.st.regions[rid].owner === me;
  return [
    { id: 'pick', title: 'Your soldiers', text: `${Tap} the flag above one of your squads to select it.`,
      beacon: () => { const q = t.mine()[0]; return q ? { x: q.x, y: q.y - 1.6 } : null; },
      done: () => t.picked.size > 0 },
    { id: 'order', title: 'Give an order', text: `${touch ? 'Tap' : 'Right-click'} the land to march there. Squads fight anything hostile they meet on the way.`,
      done: () => t.sent.order > 0 },
    { id: 'army', title: 'The whole army', text: touch ? 'Tap the <b>army count</b> at the top to select every squad at once.' : 'Press <b>Q</b> (or click the army count at the top) to select every squad at once.',
      highlight: '[data-act="selall"]',
      done: () => { const m = t.mine(); return m.length > 0 && m.every(q => t.picked.has(q.id)); } },
    { id: 'claim', title: 'Claim land', text: touch ? `Close your squads' card with the cross, or a tap is an order to them. Then tap <b>${esc(t.name(sp.claim))}</b> in the gold ring and press <b>Claim</b>.` : `Click <b>${esc(t.name(sp.claim))}</b> in the gold ring, then press <b>Claim</b> (or <b>C</b>).`,
      region: sp.claim, highlight: touch ? '[data-act="deselect"], [data-act="claim"]' : '[data-act="claim"]', skipIf: () => sp.claim < 0,
      enter: () => t.ensure({ gold: 80 }),
      done: () => owned(sp.claim) || (t.st.regions[sp.claim].claim && t.st.regions[sp.claim].claim.by === me) },
    { id: 'income', title: 'Land is income', text: 'Your flag goes up in a few seconds. Every region adds <b>food</b>, <b>wood</b> or <b>gold</b> to your income, shown at the top. Food feeds your army.',
      region: sp.claim, highlight: '#hRes', skipIf: () => sp.claim < 0,
      done: () => owned(sp.claim) },
    { id: 'barracks', title: 'Build a Barracks', text: `${Tap} <b>${esc(t.name(sp.claim))}</b> again and press <b>Barracks</b>${touch ? '' : ' (or <b>B</b>)'}. Most regions hold one building. A Barracks trains troops near the front.`,
      region: sp.claim, highlight: '[data-act="build"][data-kind="barracks"]', skipIf: () => !owned(sp.claim),
      enter: () => t.ensure(buildingCost(t.st, me, 'barracks')),
      done: () => { const R = t.st.regions[sp.claim]; return R.buildings.includes('barracks') || (R.build && R.build.kind === 'barracks'); } },
    { id: 'raise', title: 'Raise an army', text: `${touch ? `Tap your capital and recruit two squads: <b>${unit('line')}</b> and <b>${unit('shock')}</b>.` : `Recruit two squads: press <b>1</b> for ${unit('line')} and <b>3</b> for ${unit('shock')}.`} Spears beat horses, horses beat archers, archers beat spears.`,
      highlight: '[data-act="recruit"]', region: touch ? t.N.capital : -1,
      enter: () => { const a = recruitCost(t.st, me, 'line'), b = recruitCost(t.st, me, 'shock'); t.ensure({ food: (a.food || 0) + (b.food || 0), wood: (a.wood || 0) + (b.wood || 0), gold: (a.gold || 0) + (b.gold || 0) }); },
      done: () => (t.sent.recruit || 0) >= 2 },
    { id: 'bandits', title: 'Clear the bandits', text: `Bandits hold <b>${esc(t.name(sp.camp))}</b>. When your new squads are out, ${touch ? 'tap the army count, then tap the camp' : 'press <b>Q</b> and right-click the camp'}. Camps pay loot when they fall.`,
      region: sp.camp, skipIf: () => sp.camp < 0,
      done: () => !t.st.squads.some(q => q.n === 0 && q.camp === sp.camp) },
    { id: 'age', title: 'A new age', text: `${touch ? 'Tap' : 'Press <b>T</b> or'} the <b>${AGES[1].name}</b> button at the top. Each age changes how your nation works: this one brings cannon towers, bigger squads and better trades. The list under the button shows what is next. Then you choose a doctrine.`,
      highlight: '[data-act="age"]',
      enter: () => t.ensure(ageCost(t.st, me)),
      done: () => t.N.age >= 1 || !!t.N.ageUp },
    { id: 'capital', title: 'Take their capital', text: `Kesh's capital is marked. Declare war, then send your army. Break the walls, then hold the town until the capture bar fills. Workshops${touch ? '' : ' (<b>G</b>)'} build siege units that wreck walls.`,
      region: t.st.nations[sp.foe].capital, war: true,
      done: () => t.st.over },
  ];
}

// ------------------------------------------------------------------ ships and planes
// Kesh has no AI in these two: it holds a town, and the player takes it from the water or with the air's help.
function war(st) {
  const [, me, foe] = st.nations; setWar(st, 1, 2, true); me.rel[2] = foe.rel[1] = 'war'; onlyCamp(st);
  const M = st.map.regions[me.capital], at = openSpot(st, M, 0, 3); spawnSquad(st, 1, 'shock', at.x, at.y, { home: M.id });
}
const give = (st, rid, n, buildings = []) => { Object.assign(st.regions[rid], { owner: n, camp: false, buildings }); st.terrVer++; };

// A coast town of the player's, and one of Kesh's on the next island.
function buildShips() {
  const st = match('lesson-islands-18', 'islands'), { regions, w } = st.map, home = regions[st.nations[1].capital], keep = regions[st.nations[2].capital], dock = R => ({ cx: R.dock % w, cy: Math.floor(R.dock / w) });
  const pairs = []; for (const H of regions) if (H.pier >= 0 && home.adj.includes(H.id)) for (const F of regions) if (F.pier >= 0 && F.island !== home.island && apart(F, keep) > 10 && apart(dock(H), dock(F)) >= 7) pairs.push([H, F, apart(dock(H), dock(F))]);
  const [H, F] = pairs.sort((a, b) => a[2] - b[2])[0]; war(st); give(st, H.id, 1); give(st, F.id, 2, ['harbour']);
  rebuildIndex(st); st.tutorial = { foe: 2, home: H.id, target: F.id }; return st;
}

// "press <b>Harbour</b> (or <b>P</b>)", and the name a unit has in the player's age
const press = (what, key, touch) => `press <b>${what}</b>${touch ? '' : ` (or <b>${key}</b>)`}`;
const send = touch => touch ? 'tap' : 'right-click';
const queued = (t, role) => t.st.regions[t.spots.home].queue.some(q => q.role === role), have = (t, role) => t.mine().some(q => q.role === role);
// Asked a few times a second for as long as the step lasts, so there is always money for what it wants. Should the player lose
// the ship or plane a step needs, or have skipped the building it comes from, there is money for that too.
const site = (t, kind) => () => { const R = t.st.regions[t.spots.home], up = R.buildings.includes(kind); if (!R.build && !up) t.ensure(buildingCost(t.st, t.me, kind)); return up; };
const spare = (t, role) => () => { if (site(t, ROLES[role].air ? 'airfield' : 'harbour')() && !have(t, role) && !queued(t, role)) t.ensure(recruitCost(t.st, t.me, role)); };
const count = what => `.hud-top [data-act="sel${what}"]`;   // the numbers at the top select from anywhere on the map

function shipSteps(t, touch) {
  const { home, target } = t.spots, st = t.st, H = esc(t.name(home)), F = esc(t.name(target)), Tap = touch ? 'Tap' : 'Click', unit = r => UNIT_NAMES[r][t.N.age], R = st.regions[home], T = st.regions[target], build = role => `[data-act="recruit"][data-role="${role}"]`;
  return [
    { id: 'harbour', title: 'Build a Harbour', text: `Kesh holds <b>${F}</b> across the water. ${Tap} <b>${H}</b> on your coast and ${press(BUILDINGS.harbour.name, BUILDINGS.harbour.key, touch)}.`,
      region: home, highlight: '[data-act="build"][data-kind="harbour"]', keep: site(t, 'harbour'),
      done: () => R.buildings.includes('harbour') || !!R.build && R.build.kind === 'harbour' },
    { id: 'patrol', title: 'Build a patrol ship', text: `When the Harbour is up, ${press(unit('patrol'), ROLE_INFO.patrol.key, touch)} at ${H}. It is quick, and it hunts troop boats and other ships.`,
      region: home, highlight: build('patrol'), keep: spare(t, 'patrol'), done: () => have(t, 'patrol') },
    { id: 'blockade', title: 'Close their Harbour', text: `${touch ? 'Tap the <b>ship count</b> at the top' : `Click the ${unit('patrol')}'s flag (or press <b>V</b>)`}, then ${send(touch)} <b>${F}</b>. While your ship waits off a Harbour, nobody can board there and it earns nothing.`,
      region: target, highlight: count('ships'), keep: spare(t, 'patrol'), done: () => !!T.blk && T.blk.on },
    { id: 'gunship', title: 'Build a gunship', text: `${Tap} <b>${H}</b> and ${press(unit('gunship'), ROLE_INFO.gunship.key, touch)}. It is slow, and its shells reach the shore.`,
      region: home, highlight: build('gunship'), keep: spare(t, 'gunship'), done: () => have(t, 'gunship') },
    { id: 'shell', title: 'Shell the town', text: `${touch ? 'Tap the <b>ship count</b>' : `Click the ${unit('gunship')}'s flag (or press <b>V</b>)`} and ${send(touch)} <b>${F}</b> again. Shells break walls, and a town under fire earns half.`,
      region: target, highlight: count('ships'), keep: spare(t, 'gunship'), done: () => have(t, 'gunship') && underFire(st, T) },
    { id: 'cross', title: 'Cross the water', text: `${touch ? 'Tap the <b>army count</b> at the top' : 'Press <b>Q</b>'} to select your soldiers, then ${send(touch)} <b>${F}</b>. They board at your Harbour by themselves. With a warship close by, their boat takes a quarter of the damage.`,
      region: target, highlight: count('all'), keep: site(t, 'harbour'), done: () => t.mine().some(q => q.ab) },
    { id: 'land', title: 'Take the town', text: `Only soldiers can take a town. Once ashore they march to <b>${F}</b> and hold it until the bar fills.`,
      region: target, keep: site(t, 'harbour'), done: () => won(t) },
  ];
}

// A town for the Airfield, one of Kesh's in reach of it with an Airfield and a battery beside it. Both nations are in the Industrial Age.
function buildPlanes() {
  const st = match('lesson-planes-73', 'continent'), { regions } = st.map, home = regions[st.nations[1].capital], keep = regions[st.nations[2].capital];
  for (const n of [1, 2]) { startAge(st, st.nations[n], 2); st.nations[n].pending = null; }
  const pairs = []; for (const H of regions) if (home.adj.includes(H.id) && H.id !== keep.id) for (const F of regions) { const d = apart(H, F); if (F !== home && F !== keep && F !== H && !home.adj.includes(F.id) && F.island === H.island && apart(F, keep) > 10 && d > 9 && d < 15) pairs.push([H, F, apart(home, F) + d]); }
  const [H, F] = pairs.sort((a, b) => a[2] - b[2])[0]; war(st); give(st, H.id, 1); give(st, F.id, 2, ['airfield']);
  // the battery stands behind the town, where it can't reach the player's capital
  const far = 1 + 3 / apart(home, F), guns = spawnSquad(st, 2, 'siege', home.cx + (F.cx - home.cx) * far, home.cy + (F.cy - home.cy) * far, { home: F.id }); basePlane(st, st.regions[F.id], 'bomber');
  rebuildIndex(st); st.tutorial = { foe: 2, home: H.id, target: F.id, guns: guns.id }; return st;
}

function planeSteps(t, touch) {
  const { home, target, foe } = t.spots, st = t.st, H = esc(t.name(home)), F = esc(t.name(target)), Tap = touch ? 'Tap' : 'Click', unit = r => UNIT_NAMES[r][t.N.age], R = st.regions[home], build = role => `[data-act="recruit"][data-role="${role}"]`;
  const guns = () => st.squads.find(q => q.id === t.spots.guns), health = q => q ? q._m.reduce((a, s) => a + s.hp, 0) : 0; let whole = 0, due = 0, raider = null;
  return [
    { id: 'airfield', title: 'Build an Airfield', text: `This lesson starts in the ${AGES[2].name} Age, the first with planes. ${Tap} <b>${H}</b> and ${press(BUILDINGS.airfield.name, BUILDINGS.airfield.key, touch)}.`,
      region: home, highlight: '[data-act="build"][data-kind="airfield"]', keep: site(t, 'airfield'),
      done: () => R.buildings.includes('airfield') || !!R.build && R.build.kind === 'airfield' },
    { id: 'bomber', title: 'Build a bomber', text: `When the Airfield is up, ${press(unit('bomber'), ROLE_INFO.bomber.key, touch)} at ${H}. An Airfield holds three planes.`,
      region: home, highlight: build('bomber'), keep: spare(t, 'bomber'), done: () => have(t, 'bomber') },
    { id: 'bomb', title: 'Drop a bomb', text: `Kesh has ${UNIT_NAMES.siege[2]} at ${F}. ${touch ? 'Tap the <b>plane count</b> at the top' : 'Click your bomber (or press <b>X</b>)'}, then ${send(touch)} the marked guns. It drops one bomb, flies home and rearms.`,
      region: target, highlight: count('planes'), beacon: guns, enter: () => { whole = health(guns()); }, keep: spare(t, 'bomber'), done: () => health(guns()) < whole },
    { id: 'fighter', title: 'Build a fighter', text: `Kesh has a bomber too. ${Tap} <b>${H}</b> and ${press(unit('fighter'), ROLE_INFO.fighter.key, touch)}. It shoots down other planes and nothing else.`,
      region: home, highlight: build('fighter'), keep: spare(t, 'fighter'), done: () => have(t, 'fighter') },
    { id: 'raid', title: 'Enemy bomber', text: `Kesh is sending it to ${H}. Your ${unit('fighter')} takes off by itself when enemy planes come near. ${UNIT_NAMES.ranged[2]}, forts and patrol ships shoot at planes too.`,
      region: home, beacon: () => raider && raider._m.length ? { x: raider.x, y: raider.y - 1.6 } : null,
      enter: () => { due = st.tick + 7 * TICK_RATE; }, keep: () => { if (!raider && st.tick >= due) raider = raid(st, foe, target, home); },
      done: () => !!raider && (!st.squads.includes(raider) || raider.st === 'park') },
    { id: 'take', title: 'Take the Airfield', text: `Planes cannot take land, but they can soften it up: squads near a bomb hit ${Math.round((1 - AIR.stun.hit) * 100)}% weaker for ${AIR.stun.squad} seconds. Bomb ${F} if your bomber is ready, then ${touch ? 'tap the <b>army count</b>' : 'press <b>Q</b>'} and ${send(touch)} <b>${F}</b>.`,
      region: target, highlight: count('all'), done: () => won(t) },
  ];
}
// Kesh's bomber comes in from the far side of the map, already worn enough for one good burst to bring it down.
function raid(st, foe, from, to) {
  const { regions } = st.map, M = regions[to], K = regions[st.nations[foe].capital], far = Math.min(1, 24 / apart(K, M)), q = basePlane(st, st.regions[from], 'bomber');
  rebuildIndex(st); for (const s of q._m) s.hp = 60; q.arm = 0; orderPlanes(st, [q], M.cx, M.cy, 'attack');
  Object.assign(q, { st: 'out', up: 99, wait: 0, fx: Math.sign(M.cx - K.cx), fy: 0 });   // in the air already, at its full height
  for (const o of [q, ...q._m]) { o.x = o.px = M.cx + (K.cx - M.cx) * far; o.y = o.py = M.cy + (K.cy - M.cy) * far; } return q;
}

// ------------------------------------------------------------------
// won: over as soon as this is true, whichever step the player is at (the first lesson ends with its match);
// after: what the closing card says then
const won = t => t.st.regions[t.spots.target].owner === t.me;
export const LESSONS = [
  { id: 'first', name: 'First steps', time: '5 min', build: buildFirst, steps: firstSteps, after: 'You took their capital. A full match has several rivals, and they expand, make alliances and declare war too.' },
  { id: 'ships', name: 'Ships', time: '3 min', build: buildShips, steps: shipSteps, won, after: 'The town is yours. Patrol ships beat gunships, so when a rival has a fleet of its own, send both together.' },
  { id: 'planes', name: 'Planes', time: '3 min', build: buildPlanes, steps: planeSteps, won, after: 'The Airfield is yours. In a match, planes and Airfields come with the Industrial Age.' },
];
