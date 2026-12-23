// Toy soldiers, sculpted in millimetres. The plastic itself is the nation's colour; hands, boots and gear carry a dab of
// factory paint. Style test: the Industrial Age line soldier only.
import { Model, ball, egg, limb, skirt, brick, band, turn, less, only, plus } from './sculpt.js';

const { sin, max, sqrt } = Math;
export const PAINT = {
  flesh: { col: '#d9a27c', rough: 0.52 }, boot: { col: '#26211f', rough: 0.36 }, wood: { col: '#7a4a28', rough: 0.42 },
  steel: { col: '#c3c6ca', rough: 0.42, metal: 0.45 }, gun: { col: '#54575d', rough: 0.4, metal: 0.4 }, brass: { col: '#c99a45', rough: 0.3, metal: 1 },
  strap: { col: '#cbb48a', rough: 0.5 }, cloth: { col: '#5d6066', rough: 0.55 }, hide: { col: '#6d4a30', rough: 0.55 }, blanket: { col: '#cfc3a6', rough: 0.72 }, felt: { col: '#2b2a30', rough: 0.6 }, hair: { col: '#3a2719', rough: 0.55 },
};

// folds in cloth: shallow waves that run round a limb or hang down a coat
const folds = (a, f, g) => (x, y, z) => a * sin(y * f + x * g + z * 0.7) * sin(x * 0.9 - z * 1.1 + y * 0.3);

// The stand: a slab with a soft rim, the stub where it was snapped off its frame, and marks of the pins that pushed it out.
function stand(m, rx, rz) {
  const slab = (x, y, z) => {
    const k = Math.pow(Math.pow(Math.abs(x / rx), 2.6) + Math.pow(Math.abs(z / rz), 2.6), 1 / 2.6), side = (k - 1) * Math.min(rx, rz) + max(0, y - 1.1) * 0.55, end = Math.abs(y - 1.1) - 1.1, r = 0.45;
    const a = side + r, b = end + r; return Math.min(max(a, b), 0) + sqrt(max(a, 0) ** 2 + max(b, 0) ** 2) - r;
  };
  m.add(slab, null, 0);
  m.add(brick([rx - 0.1, 0.95, 2.1], [0.75, 0.5, 0.85], 0.2), null, 0.3);
  return m;
}

export function rifleman() {
  const m = new Model(), F = PAINT;
  stand(m, 11.6, 9.8);
  // legs in mid stride: left forward, right behind on its toe. Trousers tucked into tall boots
  const lh = [2.3, 27, 0.2], lk = [2.9, 15.4, 4.4], la = [2.8, 5.2, 4.2], rh = [-2.3, 27, -0.4], rk = [-2.7, 15.2, -1.2], ra = [-2.8, 6.4, -6];
  m.add(plus(limb(lh, lk, 3.5, 2.75), folds(0.14, 1.5, 0.6)), F.cloth, 0.4).add(plus(limb(rh, rk, 3.5, 2.7), folds(0.14, 1.4, -0.5)), F.cloth, 0.6);
  m.add(limb(lk, la, 2.7, 1.95), F.boot, 0.35).add(limb(rk, ra, 2.65, 1.9), F.boot, 0.35);
  m.add(band([2.88, 13.6, 4.35], 2.75, 2.75, 0.45, 0.3), F.boot, 0.2).add(band([-2.72, 13.5, -1.9], 2.75, 2.75, 0.45, 0.3), F.boot, 0.2);
  m.add(limb([2.8, 3.7, 3.4], [3, 3.2, 8.4], 1.75, 1.45), F.boot, 0.7).add(limb([-2.8, 5, -6.6], [-2.9, 3, -2.6], 1.65, 1.4), F.boot, 0.7);
  m.add(brick([2.85, 2.6, 5.6], [1.5, 0.55, 4], 0.4), F.boot, 0.3);
  // greatcoat: skirts hanging open at the front, body, shoulders
  const coat = less(plus(skirt([0, 18.6, -0.3], 11.2, [6.5, 5.9], [4.9, 3.9], 0.5), folds(0.26, 0.24, 1.25)), limb([0.4, 15, 9.2], [0, 27, 5.2], 3.6, 0.6), 0.6);
  m.add(less(coat, skirt([0, 17, -0.3], 8, [5.6, 5.0], [3.4, 2.6], 0.3), 0.3), null, 0.5);
  m.add(plus(egg([0, 34.2, 0], [5.5, 9.2, 4.2]), folds(0.13, 0.9, 0.4)), null, 1.6);
  m.add(egg([0, 38.6, 0.5], [5.9, 4.6, 4.1]), null, 1.4).add(limb([-5.3, 41, -0.1], [5.3, 41, -0.1], 2.5), null, 1.6);
  m.add(limb([0, 41, 0], [0, 46, 0.4], 2.1), F.flesh, 0.3).add(band([0, 43.6, 0.2], 2.65, 2.55, 0.95, 0.35), null, 0.35);
  // front of the coat: the closing seam and a row of buttons
  m.add(limb([0.9, 30.4, 4.35], [0.6, 41.2, 4.05], 0.28), null, 0.35);
  for (let k = 0; k < 4; k++) m.add(ball([-0.9, 32.4 + k * 2.6, 4.5 + (k === 1 || k === 2 ? 0.12 : -0.1)], 0.48), F.brass, 0.12);
  // belt, plate and two cartridge boxes
  m.add(band([0, 29.7, -0.1], 5.25, 4.35, 0.75, 0.3), F.hide, 0.15).add(brick([0, 29.7, 4.55], [0.95, 0.75, 0.3], 0.2), F.brass, 0.12);
  for (const s of [-1, 1]) m.add(turn(brick([s * 3.3, 29.2, 4], [1.45, 1.4, 0.95], 0.35), [s * 3.3, 29.2, 4], 0, s * 28, 0), F.hide, 0.2);
  // knapsack with a rolled blanket strapped on top, and a canteen on the hip
  m.add(brick([0, 36.2, -6], [4.3, 4.7, 2], 0.7), F.hide, 0.3).add(brick([0, 37.8, -7.9], [3.7, 2.7, 0.35], 0.3), F.hide, 0.15);
  m.add(plus(limb([-5.4, 42.3, -5.9], [5.4, 42.3, -5.9], 2.05), (x, y, z) => 0.1 * sin(x * 1.7)), null, 0.25);
  for (const s of [-2.7, 2.7]) {
    m.add(band([s, 42.3, -5.9], 0.5, 2.2, 0.01, 0.01), F.strap, 0);
    m.add(limb([s, 44.4, -5.9], [s, 40.6, -7.9], 0.42), F.strap, 0.1).add(limb([s, 40.6, -8.05], [s, 32, -8.1], 0.38), F.strap, 0.1);
    const over = [[s * 1.15, 43.4, -2.6]]; for (const y of [42.6, 40.6, 38.2, 35.6, 33, 30.6]) over.push([s * (1.2 - (42 - y) * 0.012), y, m.front(s * (1.2 - (42 - y) * 0.012), y) + 0.12]);
    for (let k = 0; k + 1 < over.length; k++) m.add(limb(over[k], over[k + 1], 0.52, 0.52), F.strap, 0.06);
  }
  m.add(limb([-6, 26.4, -3.2], [-6.9, 26.4, -3.6], 2.1), F.strap, 0.25);
  // head: face, nose, ears, a proper moustache
  m.add(egg([0, 48.9, 0.6], [3.05, 3.95, 3.45]), F.flesh, 0.4).add(egg([0, 46.6, 1.7], [2, 1.6, 2]), F.flesh, 0.8);
  m.add(limb([0, 49.6, 3.8], [0, 48.1, 4.55], 0.42, 0.68), F.flesh, 0.5).add(limb([-1.7, 50, 3.3], [1.7, 50, 3.3], 0.5), F.flesh, 0.6);
  for (const s of [-1, 1]) {
    m.add(egg([s * 3.1, 48.8, 0.3], [0.55, 1.1, 0.75]), F.flesh, 0.25).add(ball([s * 1.25, 49.1, 3.62], 0.34), F.felt, 0.05);
    m.add(limb([s * 0.35, 47.3, 4.2], [s * 1.9, 46.8, 3.4], 0.55, 0.3), F.hair, 0.2);
  }
  m.add(egg([0, 49, -0.6], [3.15, 3.3, 3.2]), F.hair, 0.2);
  // kepi: leaning forward, a pale band, a sunken top and a glossy peak
  const cap = less(skirt([0, 51, 0], 5.6, [3.75, 3.95], [3.1, 3.25], 0.35), skirt([0, 56.1, 0], 2, [2.5, 2.65], [2.6, 2.75], 0.2), 0.3);
  m.add(turn(cap, [0, 51, 0], 9, 0, 0), null, 0.25).add(turn(band([0, 51.9, 0.05], 3.72, 3.92, 0.42, 0.24), [0, 51, 0], 9, 0, 0), F.boot, 0.1);
  m.add(only(turn(egg([0, 50.9, 3], [3.5, 0.62, 4.1]), [0, 50.9, 3], 17, 0, 0), (x, y, z) => 1.6 - z), F.boot, 0.15);
  m.add(ball([0, 53.9, 4.3], 0.62), F.brass, 0.1);
  // the rifle across the chest, butt low on the right, muzzle and bayonet up past the left shoulder
  const A = [-8.4, 22.6, 5.6], d = [0.452, 0.888, 0.083], at = (t, dx = 0, dz = 0) => [A[0] + d[0] * t + dx, A[1] + d[1] * t, A[2] + d[2] * t + dz];
  const thin = (f, paint, k) => { m.add(f, paint, k); m.parts[m.parts.length - 1].thin = 1; };
  thin(limb(at(0), at(6.5), 1.75, 1.15, 1.45), F.wood, 0.1); thin(limb(at(6), at(10.5), 1.15, 0.92), F.wood, 0.4);
  thin(limb(at(10), at(29), 1.12, 0.9), F.wood, 0.4); thin(limb(at(10.5, 0.12, 0.62), at(35.5, 0.12, 0.35), 0.62, 0.52), F.gun, 0.12);
  thin(limb(at(11.6, -0.3, 1), at(12.6, -1.5, 1.6), 0.36, 0.5), F.steel, 0.1);
  for (const t of [18.6, 28.6]) thin(limb(at(t - 0.35), at(t + 0.35), 1.28), F.brass, 0.1);
  thin(limb(at(34.4, 0.3, 0), at(44, 0.3, 0), 0.62, 0.22, 1), F.steel, 0.2);
  // arms: sleeves with creases at the elbow, turned-back cuffs, hands closed round the wood
  const rs = [-6, 40.9, 0], re = [-9.3, 32.9, 0.2], rw = [-5.6, 31.1, 4.6], ls = [6, 40.9, 0], le = [9, 34.4, 3], lw = [3.4, 39.4, 6.2];
  m.add(plus(limb(rs, re, 2.5, 2.15), folds(0.18, 1.3, 1)), null, 0.7).add(plus(limb(re, rw, 2.2, 1.8), folds(0.16, 1.1, 1.8)), null, 0.6);
  m.add(plus(limb(ls, le, 2.5, 2.15), folds(0.18, 1.3, -1)), null, 0.7).add(plus(limb(le, lw, 2.2, 1.8), folds(0.16, 1.1, -1.8)), null, 0.6);
  const toward = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  m.add(limb(toward(re, rw, 0.72), toward(re, rw, 0.98), 2.2, 2.3), null, 0.15).add(limb(toward(le, lw, 0.72), toward(le, lw, 0.98), 2.2, 2.3), null, 0.15);
  const rg = at(9.6, -0.2, 0.2), lg = at(20.4, 0.2, 0.2);
  m.add(limb(toward(re, rw, 1.05), rg, 1.3, 1.45), F.flesh, 0.3).add(limb(toward(le, lw, 1.05), lg, 1.3, 1.45), F.flesh, 0.3);
  for (const [g, s] of [[rg, 1], [lg, -1]]) for (let k = 0; k < 4; k++) {   // fingers
    const u = (k - 1.5) * 0.78; m.add(limb([g[0] + d[0] * u - 0.95 * s, g[1] + d[1] * u + 0.3 * s, g[2] + 0.9], [g[0] + d[0] * u + 0.95 * s, g[1] + d[1] * u - 0.4 * s, g[2] + 1.05], 0.46), F.flesh, 0.12);
  }
  // epaulettes, so the shoulders read from above
  for (const s of [-1, 1]) m.add(turn(brick([s * 6, 43.2, -0.1], [2, 0.36, 1.35], 0.3), [s * 6, 43.2, -0.1], 0, 0, -s * 17), F.brass, 0.12);
  return m;
}
