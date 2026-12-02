// Seeded, deterministic random numbers for the simulation (sfc32).
// The simulation must never use Math.random: every client and test run must see the same numbers.

export function hashString(str) {
  // xmur3-style string hash -> 32-bit seed
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}

export function makeRng(seed) {
  const s = typeof seed === 'string' ? hashString(seed) : seed >>> 0;
  return [0x9e3779b9, s, 0x85ebca6b ^ s, 0xc2b2ae35];
}

// Advances the state array in place and returns a float in [0, 1).
export function next(r) {
  let a = r[0] >>> 0, b = r[1] >>> 0, c = r[2] >>> 0, d = r[3] >>> 0;
  const t = (((a + b) >>> 0) + d) >>> 0;
  d = (d + 1) >>> 0;
  a = b ^ (b >>> 9);
  b = (c + (c << 3)) >>> 0;
  c = (c << 21) | (c >>> 11);
  c = (c + t) >>> 0;
  r[0] = a; r[1] = b; r[2] = c; r[3] = d;
  return t / 4294967296;
}

export function warm(r, n = 12) { for (let i = 0; i < n; i++) next(r); return r; }
export const range = (r, lo, hi) => lo + (hi - lo) * next(r);
export const int = (r, n) => Math.floor(next(r) * n);
export const pick = (r, arr) => arr[Math.floor(next(r) * arr.length)];
export function shuffle(r, arr) {
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(next(r) * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
  return arr;
}

// Stateless lattice noise used by map generation (deterministic for a seed).
export function lattice(seed, x, y) {
  let h = (seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = (h ^ (h >>> 16)) >>> 0;
  return h / 4294967296;
}
