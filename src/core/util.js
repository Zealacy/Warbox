// Small deterministic helpers shared by the simulation and the client.

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };
export const dist = (ax, ay, bx, by) => Math.sqrt(dist2(ax, ay, bx, by));
export const smooth = t => t * t * (3 - 2 * t);

// FNV-1a over a list of numbers, rounded so tiny float noise never matters. Used for desync checks.
export function hashNumbers(nums) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < nums.length; i++) {
    let v = Math.round(nums[i] * 1000) | 0;
    for (let k = 0; k < 4; k++) { h ^= v & 255; h = Math.imul(h, 16777619) >>> 0; v >>= 8; }
  }
  return h >>> 0;
}

export function fmtTime(ticks, rate) {
  const s = Math.floor(ticks / rate), m = Math.floor(s / 60);
  return m + ':' + String(s % 60).padStart(2, '0');
}
