// AI players. They run inside the deterministic simulation and act only through commands,
// exactly like a human, so every client computes the same AI decisions.
import { DIFFICULTY, PERSONALITIES, ROLES, TICK_RATE } from '../config.js';
import { applyCommand, validate } from './commands.js';
import { hooks } from './world.js';

export function initAI({ personality = 'warlord', difficulty = 'normal' }) {
  const D = DIFFICULTY[difficulty] || DIFFICULTY.normal;
  return { personality, difficulty, income: D.income, next: 0, mem: {} };
}

export function issue(state, cmd) { return applyCommand(state, cmd, hooks); }
// Issues a nation's command if it is allowed. True when it was.
export function tryCmd(state, N, cmd) { const c = { p: N.id, ...cmd }; return validate(state, c) ? false : (issue(state, c), true); }
// How much one soldier (or warship) counts for when armies are compared.
export const power = s => s.hp * ROLES[s.role].dmg / ROLES[s.role].cd / 100;

export function aiTick(state) {
  for (const N of state.nations) {
    if (N.id === 0 || !N.alive || !(N.ai || N.aiControl)) continue;
    const ai = N.ai || (N.ai = initAI({ personality: 'architect', difficulty: 'normal' }));
    if (state.tick < ai.next) continue;
    const D = DIFFICULTY[ai.difficulty] || DIFFICULTY.normal;
    // each nation has its own tick in the cycle, spread evenly, so AIs of one difficulty never think on the same tick
    const period = Math.round(D.think * TICK_RATE) + 2, slot = Math.round(N.id * period / Math.max(1, state.nations.length - 1)) % period;
    ai.next = state.tick + 1 + ((slot - state.tick - 1) % period + period) % period;
    if (state.mode === 'battle') battleAI(state, N);
    else if (matchAI) matchAI(state, N, ai, D, PERSONALITIES[ai.personality] || PERSONALITIES.architect);
  }
}

// Battle sandbox: every idle squad advances on the nearest enemy army.
function battleAI(state, N) {
  const mine = state.squads.filter(sq => sq.n === N.id && sq.st === 'idle');
  if (!mine.length) return;
  let tx = 0, ty = 0, c = 0;
  for (const s of state.soldiers) if (s.n !== N.id && s.n > 0) { tx += s.x; ty += s.y; c++; }
  if (!c) return;
  issue(state, { p: N.id, type: 'order', squads: mine.map(s => s.id), x: tx / c, y: ty / c, mode: 'attack' });
}

let matchAI = null;
export function setMatchAI(fn) { matchAI = fn; }
