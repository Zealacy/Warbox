// Commander profile: rank from experience, and what it unlocks. Stored on this device only.
// Unlocks add variety: new maps up to rank 5, and from rank 5 looks for the toy box (a chest, a rug, banner shapes)
// that the player picks in Settings. Nothing is ever sold and nothing gives a stronger army.
const KEY = 'warbox2-profile';
const UNLOCKS = { 'map:highlands': 2, 'map:rivers': 3, 'size:large': 4, 'size:huge': 5,
  'chest:walnut': 5, 'banner:pennant': 6, 'rug:moss': 7, 'chest:red': 8, 'banner:square': 9, 'rug:navy': 10 };
export const UNLOCK_NAMES = { 'map:highlands': 'Highlands maps', 'map:rivers': 'Twin Rivers maps', 'size:large': 'Large maps', 'size:huge': 'Huge maps',
  'chest:walnut': 'the walnut toy chest', 'banner:pennant': 'pennant banners', 'rug:moss': 'the moss-green rug',
  'chest:red': 'the red painted chest', 'banner:square': 'square banners', 'rug:navy': 'the navy rug' };
// The looks, in the order Settings shows them; the first of each is what everyone starts with.
export const LOOK_CHOICES = {
  chest: [['honey', 'Honey'], ['walnut', 'Walnut'], ['red', 'Red paint']],
  rug: [['plum', 'Plum'], ['moss', 'Moss'], ['navy', 'Navy']],
  banner: [['swallow', 'Swallowtail'], ['pennant', 'Pennant'], ['square', 'Square']],
};
// the looks to show: each picked one if it is unlocked, otherwise the first
export function looksOf(settings, p = profile()) {
  const out = {};
  for (const [kind, opts] of Object.entries(LOOK_CHOICES)) {
    const v = settings[kind];
    out[kind] = opts.some(([k]) => k === v) && unlocked(p, kind + ':' + v) ? v : opts[0][0];
  }
  return out;
}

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
