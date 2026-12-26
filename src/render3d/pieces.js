// How a building goes up. Its blocks are sorted into a few pieces, and a hand drops them in one after the other, from
// the ground up. The model carries each point's piece number; the board's shader does the dropping.
export const MOST = 12;                                   // pieces in one building at most
export const GAP = 0.1, FALL = 0.24, REST = 0.3, HIGH = 78;   // seconds from one piece to the next, falling, coming to rest; dropped from so high (mm)
export const STAGE = 8, TICKS = 128;                      // a copy that is going up says so in its last number: STAGE and more, in 1/TICKS s

// boxes: each block's [x0, y0, z0, x1, y1, z1]. The biggest blocks lead a piece each; every other one goes with the piece it touches.
export function piecesOf(boxes, most = MOST) {
  const size = b => (b[3] - b[0] + 0.6) * (b[4] - b[1] + 0.6) * (b[5] - b[2] + 0.6), away = (a, b) => { let d = 0; for (let k = 0; k < 3; k++) d += Math.max(0, a[k] - b[k + 3], b[k] - a[k + 3]) ** 2; return d; };
  const by = boxes.map((_, i) => i).sort((a, b) => size(boxes[b]) - size(boxes[a]) || a - b), lead = by.slice(0, most);
  lead.sort((a, b) => boxes[a][1] - boxes[b][1] || size(boxes[b]) - size(boxes[a]) || a - b);   // from the ground up, the big block first
  const of = new Uint8Array(boxes.length);
  boxes.forEach((b, i) => { let best = 0, near = Infinity; lead.forEach((l, k) => { const d = i === l ? -1 : away(b, boxes[l]) + size(boxes[l]) * 1e-7; if (d < near) { near = d; best = k; } }); of[i] = best; });
  return { of, count: lead.length };
}
// how high piece k is t seconds after the first was let go (mm), or null before its turn
export function dropAt(t, k) {
  const s = t - k * GAP; if (s < 0) return null; if (s < FALL) return HIGH * (1 - (s / FALL) ** 2); if (s >= FALL + REST) return 0;
  const u = (s - FALL) / REST; return 3.4 * Math.abs(Math.sin(u * Math.PI * 2)) * (1 - u) ** 2;
}
export const upIn = count => (count - 1) * GAP + FALL + REST;   // seconds until all of it stands
export const staged = (t, seed) => STAGE + Math.floor(t * TICKS) + Math.min(0.999, seed);
