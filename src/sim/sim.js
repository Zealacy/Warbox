// The fixed-step simulation: one call to step() advances the world by 1/20 s.
// Same state + same commands = same result on every machine (no Math.random, no clocks, no trig).
import { TICK_RATE, TOTAL_WAR, MATCH_LIMIT, ROLE_ORDER } from '../config.js';
import { blankState } from './state.js';
import { rebuildIndex, buildGrid, updateSquads, updateSoldiers, updateProjectiles, cleanup, spawnSquad, orderSquads } from './units.js';
import { updateShips } from './ships.js';
import { updatePlanes } from './planes.js';
import { hooks, tickWorld, postWorld, recordHistory, addNation, setCapital, spawnCamps, setWar, towardCentre, openSpot, startAge } from './world.js';
import { applyCommand } from './commands.js';
import { aiTick, initAI } from './ai.js';
import './ai_match.js';

export function step(state, commands) {
  state.events.length = 0;
  rebuildIndex(state);
  buildGrid(state);
  if (commands && commands.length) for (const c of commands) applyCommand(state, c, hooks);
  aiTick(state);
  tickWorld(state);
  buildGrid(state);
  updateSquads(state, hooks);
  updateShips(state, hooks);
  updatePlanes(state, hooks);
  updateSoldiers(state, hooks);
  updateProjectiles(state, hooks);
  cleanup(state, hooks);
  rebuildIndex(state);
  postWorld(state);
  recordHistory(state);
  state.tick++;
  return state.events;
}

const NAMES = ['Valdoria', 'Kesh', 'Orrin', 'Talmark', 'Brenna', 'Ulvan', 'Corvane', 'Dresh', 'Hallow', 'Mirren', 'Sarn', 'Tovak'];

// A full match: single player (sp) or multiplayer (mp). players: [{name, team, human, ai:{personality, difficulty}, color}]
// startOrder (optional) maps player k to a start position; tests use it to separate side bias from slot bias.
// custom: the code of a custom map (mapcode.js). Its rules decide the goal, Total War, and what every nation starts with.
export function createMatch({ seed, mode = 'sp', size = 'medium', type = 'continent', players, victory = 'conquest', totalWar = true, startOrder = null, custom = '' }) {
  const symmetry = mode === 'mp' ? (players.length > 2 ? 'mirror4' : 'rot180') : null;
  const sizeKey = mode === 'mp' ? (players.length > 2 ? 'teams' : 'duel') : size;
  const state = blankState({ seed, mode, map: custom ? { custom } : { seed: String(seed), size: sizeKey, type, symmetry, players: players.length }, settings: { victory } });
  const map = state.map, rules = map.rules;
  if (custom && players.some((_, k) => !(map.starts[k] >= 0))) throw new Error('This map has a nation without a capital.');
  if (totalWar) state.settings.totalWarAt = (mode === 'mp' ? TOTAL_WAR.multiplayerAt : TOTAL_WAR.singleplayerAt) * TICK_RATE;
  if (mode === 'mp') state.settings.limitAt = MATCH_LIMIT.multiplayer * TICK_RATE;
  if (rules) {
    state.settings.victory = mode === 'mp' && rules.goal === 'endless' ? 'conquest' : rules.goal;
    state.settings.totalWarAt = rules.war * 60 * TICK_RATE;   // 0: never
    // online the clock still runs out, as long after Total War as it does on a built-in map
    if (mode === 'mp' && rules.war) state.settings.limitAt += (rules.war * 60 - TOTAL_WAR.multiplayerAt) * TICK_RATE;
  }
  return setOut(state, players, startOrder);
}

// The first moment of a match on a map that is still being made: the capitals placed so far, their armies and the bandits.
export function previewMatch(map) {
  const state = blankState({ seed: 'preview', mode: 'sp', built: map, settings: {} });
  return setOut(state, map.nations.map(N => ({ color: N.color })), null);
}

function setOut(state, players, startOrder) {
  const { map, mode } = state, rules = map.rules;
  players.forEach((p, k) => {
    const N = addNation(state, { name: p.name || NAMES[k], color: p.color ?? (k + 1), team: p.team ?? k + 1, human: p.human, ai: p.ai ? initAI(p.ai) : null });
    const start = map.starts[startOrder ? startOrder[k] : k]; if (start >= 0) setCapital(state, N.id, start);   // (only a preview may lack one)
  });
  // everyone starts at war in multiplayer; in single player nations start at peace and declare war for reasons
  for (const A of state.nations) for (const B of state.nations) {
    if (A.id <= 0 || B.id <= 0 || A.id >= B.id) continue;
    const war = mode === 'mp' && A.team !== B.team;
    setWar(state, A.id, B.id, war);
    A.rel[B.id] = B.rel[A.id] = war ? 'war' : 'peace';
    const a = rules && map.nations[A.id - 1], b = rules && map.nations[B.id - 1];
    if (mode === 'sp' && a && b && a.side && a.side === b.side) A.rel[B.id] = B.rel[A.id] = 'ally';
  }
  if (rules) for (const N of state.nations) if (N.id > 0) { N.res = { food: rules.food, wood: rules.wood, gold: rules.gold }; if (rules.age) startAge(state, N, rules.age); }
  spawnCamps(state);
  // a starting guard at each capital
  for (const N of state.nations) {
    if (N.id === 0 || N.capital < 0) continue;
    const M = map.regions[N.capital], [sx, sy] = towardCentre(map, M);
    if (rules) { startArmy(state, N, M, rules.army); continue; }
    spawnSquad(state, N.id, 'line', M.cx - 1.4 * sx, M.cy + 1.8 * sy, { home: N.capital, fx: 0, fy: sy });
    spawnSquad(state, N.id, 'ranged', M.cx + 1.6 * sx, M.cy + 1.8 * sy, { home: N.capital, fx: 0, fy: sy });
  }
  rebuildIndex(state);
  return state;
}

// A custom map's starting army, in rows of four in front of the capital. With one Line and one Ranged squad they stand
// just where the guard of a built-in map does.
function startArmy(state, N, M, army) {
  const [, sy] = towardCentre(state.map, M), roles = ROLE_ORDER.flatMap((role, k) => Array(army[k]).fill(role));
  roles.forEach((role, k) => {
    const row = Math.floor(k / 4), inRow = Math.min(4, roles.length - row * 4), col = k % 4;
    const at = openSpot(state, M, (col - (inRow - 1) / 2) * 3 + (inRow === 2 ? 0.1 : 0), 1.8 + row * 2.4);
    spawnSquad(state, N.id, role, at.x, at.y, { home: N.capital, fx: 0, fy: sy });
  });
}

// The stage-one sandbox: two armies on a small board, no economy.
export function createBattle({ seed = 'battle', armies } = {}) {
  const state = blankState({ seed, mode: 'battle', map: { seed: String(seed), size: 'small', type: 'continent', symmetry: 'rot180', players: 2 }, settings: { victory: 'battle' } });
  const map = state.map;
  const A = addNation(state, { name: 'Crimson', color: 1, team: 1, human: true });
  const B = addNation(state, { name: 'Cobalt', color: 2, team: 2, ai: initAI({ personality: 'warlord', difficulty: 'normal' }) });
  setWar(state, A.id, B.id, true);
  const sa = map.regions[map.starts[0]], sb = map.regions[map.starts[1]];
  A.home = { x: sa.cx, y: sa.cy }; B.home = { x: sb.cx, y: sb.cy };
  const comp = armies || ['line', 'line', 'ranged', 'ranged', 'shock', 'siege'];
  const place = (N, M, F) => {
    const squads = comp.map((role, k) => spawnSquad(state, N.id, role, M.cx + ((k % 3) - 1) * 1.6, M.cy + (Math.floor(k / 3) - 0.5) * 2.2, { home: M.id }));
    const dx = F.cx - M.cx, dy = F.cy - M.cy, d = Math.sqrt(dx * dx + dy * dy) || 1;
    orderSquads(state, squads, M.cx + dx / d * 3, M.cy + dy / d * 3, 'move');
  };
  place(A, sa, sb); place(B, sb, sa);
  rebuildIndex(state);
  return state;
}
