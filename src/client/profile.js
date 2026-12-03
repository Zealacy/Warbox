// Commander profile: rank from experience, and what it unlocks. Stored on this device only.
// Unlocks add variety (new map types); nothing is ever sold and nothing gives a stronger army.
const KEY = 'warbox2-profile';
const UNLOCKS = { 'map:highlands': 2, 'map:rivers': 3, 'size:large': 4 };
export const UNLOCK_NAMES = { 'map:highlands': 'Highlands maps', 'map:rivers': 'Twin Rivers maps', 'size:large': 'Large maps' };

export function profile() {
  try { const p = JSON.parse(localStorage.getItem(KEY)); if (p && typeof p.xp === 'number') return { wins: 0, matches: 0, ...p }; } catch (e) { /* fresh profile */ }
  return { xp: 0, wins: 0, matches: 0 };
}
export function rankOf(xp) {
  let level = 1, need = 200, left = xp;
  while (left >= need) { left -= need; level++; need = Math.round(need * 1.35); }
  return { level, frac: left / need, need };
}
export function unlocked(p, key) { return rankOf(p.xp).level >= (UNLOCKS[key] || 0); }
export function unlockRank(key) { return UNLOCKS[key] || 0; }
export function award({ won, minutes, difficulty }) {
  const p = profile(), before = rankOf(p.xp).level;
  const gain = Math.round((won ? 120 : 45) * ({ easy: 0.8, normal: 1, hard: 1.4 }[difficulty] || 1) + Math.min(60, minutes * 4));
  p.xp += gain; p.matches++; if (won) p.wins++;
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* storage disabled */ }
  const after = rankOf(p.xp).level;
  const newly = Object.entries(UNLOCKS).filter(([, r]) => r > before && r <= after).map(([k]) => k);
  return { gain, level: after, rankedUp: after > before, newly };
}
