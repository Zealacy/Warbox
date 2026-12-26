// The end of a war: a toy box is set down and the losers go back into it. All of it worked out from the time alone.
import { T } from '../config.js';

const { min, max, abs, sin, cos, exp, PI, hypot, floor } = Math, ease = u => u * u * (3 - 2 * u), part = (t, a, b) => max(0, min(1, (t - a) / (b - a)));
export const BOX = { wide: 96, deep: 62, high: 42 };          // the box in mm, at size 1; a real one would be a good deal bigger than one soldier
const SE = sin(47 * PI / 180), DROP = 0.4, OPEN = 0.3, HOP = 0.62, SPREAD = 1.75, SHUT = 0.34, HOLD = 0.75, MOST = 80;   // seconds, and how many toys hop; the rest are lifted off

// whose toys are packed away once the match is over
export function losersOf(state) {
  if (!state.over || state.winner === -1) return []; const all = state.nations.filter(N => N && N.id > 0 && N.team !== state.winner);
  return (state.endHow === 'defeat' ? all.filter(N => !N.alive) : all).map(N => N.id);   // you are out, the others play on
}
// Dry land for the box, as near the middle of the view as there is any.
function ground(map, x, y) {
  const dry = (a, b) => a >= 0 && b >= 0 && a < map.w && b < map.h && map.tiles[floor(b) * map.w + floor(a)] >= T.SAND && map.tiles[floor(b) * map.w + floor(a)] <= T.FOREST;
  for (let r = 0; r < 12; r += 0.5) for (let k = 0; k < 16; k++) { const a = x + cos(k * 0.3927) * r, b = y + sin(k * 0.3927) * r; if (dry(a, b) && dry(a - 1, b) && dry(a + 1, b)) return [a, b]; } return [x, y];
}
// toys: [{ key, x, y, z, yaw, seed, … }]. view: { x, y, w, h } in tiles. last: the end of the match; otherwise one nation has fallen and the box goes again.
export function packUp(toys, map, view, time, last = true) {
  if (!toys.length) return null; const s = max(1.3, min(6, min(view.w, view.h * 1.7) * (last ? 0.26 : 0.16) / (BOX.wide / 40))), [x, y] = ground(map, view.x, view.y), P = { x, y, z: 0, s, t0: time, lands: time + DROP, last };
  const W = BOX.wide / 80 * s, D = BOX.deep / 80 * s * SE, far = o => hypot(o.x - x, (o.y - y) / SE), order = toys.slice().sort((a, b) => far(a) - far(b)), hop = order.slice(0, MOST), gap = min(0.1, SPREAD / hop.length);
  hop.forEach((o, i) => {
    o.go = P.lands + OPEN + i * gap; o.under = abs(o.x - x) < W + 0.15 && abs(o.y - y) < D + 0.15; const u = (o.seed * 7.3) % 1, v = (o.seed * 13.7 + i * 0.37) % 1;
    o.to = [x + (u - 0.5) * 1.55 * W, y + (v - 0.5) * 1.35 * D, 4 * s + (i % 4) * 2.4 * s]; const d = hypot(o.x - x, o.y - y), near = min(1, max(view.w, view.h) * 0.62 / max(d, 0.01)); o.from = [x + (o.x - x) * near, y + (o.y - y) * near];   // from beyond the picture's edge, not from across the map
  });
  order.slice(MOST).forEach((o, i) => { o.go = P.lands + (i % 40) * 0.03; o.off = true; });
  P.toys = order; P.closes = P.lands + OPEN + (hop.length - 1) * gap + HOP + 0.05; P.shut = P.closes + SHUT; P.end = P.shut + HOLD; P.gone = last ? Infinity : P.end + 0.5; return P;
}
// where a toy is now: { x, y, z, pitch, roll }, or null once it is off the board
export function toyAt(P, o, t) {
  if (o.off) { const u = (t - o.go) / 0.45; return u >= 1 ? null : { x: o.x, y: o.y, z: o.z + 190 * max(0, u) ** 2, pitch: 0, roll: 0 }; }
  if (o.under && t > P.lands - 0.06) return { x: o.to[0], y: o.to[1], z: P.z + o.to[2], pitch: 1.4, roll: o.seed * 6, in: 1 };   // it stood where the box came down
  const u = part(t, o.go, o.go + HOP); if (t < o.go) return { x: o.x, y: o.y, z: o.z, pitch: 0, roll: 0 };
  const k = min(1, u / 0.74), z1 = P.z + o.to[2], peak = BOX.high * P.s * 1.45 + 34, from = o.from; return { x: from[0] + (o.to[0] - from[0]) * k, y: from[1] + (o.to[1] - from[1]) * k, z: o.z + (z1 - o.z) * u + peak * 4 * u * (1 - u), pitch: u * (4.7 + 3 * o.seed), roll: u * o.seed * 6, in: u >= 1 ? 1 : 0 };
}
// the box: { z, lid: how far open (radians), sit: a squash as it lands or shuts }
export function boxAt(P, t) {
  const u = part(t, P.t0, P.lands), away = part(t, P.end, P.gone === Infinity ? Infinity : P.gone), q = t - P.lands, c = t - P.shut, wob = (a, k) => (a > 0 ? sin(a * 30) * exp(-a * 11) * k : 0);
  const lid = 1.95 * ease(part(t, P.lands + 0.04, P.lands + OPEN)) * (1 - part(t, P.closes, P.shut) ** 2); return { z: P.z + 170 * P.s ** 0.5 * (1 - u * u) + abs(wob(q, 3)) + 260 * away * away, lid, sit: wob(q, 0.03) + wob(c, 0.02) };
}
