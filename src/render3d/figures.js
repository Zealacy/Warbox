// Toy soldiers, sculpted in millimetres: about 55 mm from boots to hat. The plastic itself is the nation's colour; hands,
// boots and gear carry a dab of factory paint. Every kind of soldier is one casting mould with three poses.
// A figure stands on y = 0, faces +z and has its left hand on +x.
import { Model, ball, band, brick, egg, less, limb, matrix, only, plus, skirt, turn } from './sculpt.js';

const { abs, cos, max, min, pow, sin, sqrt, PI } = Math, D = PI / 180;
export const PAINT = {
  flesh: { col: '#d9a27c', rough: 0.52 }, boot: { col: '#26211f', rough: 0.36 }, wood: { col: '#7a4a28', rough: 0.42 }, pale: { col: '#b98a55', rough: 0.45 },
  steel: { col: '#c3c6ca', rough: 0.36, metal: 0.45 }, gun: { col: '#45484e', rough: 0.4, metal: 0.4 }, brass: { col: '#c99a45', rough: 0.3, metal: 1 }, mail: { col: '#84888e', rough: 0.55, metal: 0.4 },
  strap: { col: '#cbb48a', rough: 0.5 }, cloth: { col: '#5d6066', rough: 0.55 }, hide: { col: '#6d4a30', rough: 0.55 }, felt: { col: '#2b2a30', rough: 0.6 }, hair: { col: '#3a2719', rough: 0.55 }, cream: { col: '#e8dfc8', rough: 0.55 },
  gear: { col: '#4d4f45', rough: 0.6 }, glove: { col: '#33332f', rough: 0.55 }, lens: { col: '#20262c', rough: 0.12 }, bay: { col: '#6a3f25', rough: 0.45 }, grey: { col: '#a9a7a2', rough: 0.45 },
};
const F = PAINT;

// ------------------------------------------------------------------ small sums
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => sqrt(dot(a, a)), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, u) => add(a, add(b, a, -1), u);
const times = (A, B) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]); return o; };
// where the elbow or knee goes: two bones from a to b, bent towards `way`
function bend(a, b, l1, l2, way) {
  const d = add(b, a, -1), L = min(len(d), (l1 + l2) * 0.995), u = unit(d), c = (l1 * l1 + L * L - l2 * l2) / (2 * L), h = sqrt(max(0, l1 * l1 - c * c)); return add(add(a, u, c), unit(add(way, u, -dot(way, u))), h);
}
// folds in cloth: shallow waves that run round a limb or hang down a coat
const folds = (a, f, g) => (x, y, z) => a * sin(y * f + x * g + z * 0.7) * sin(x * 0.9 - z * 1.1 + y * 0.3);
const disc = (c, n, R, t, dome = 0) => { n = unit(n); return (x, y, z) => { const p = [x - c[0], y - c[1], z - c[2]], h = dot(p, n), r = sqrt(max(0, dot(p, p) - h * h)), a = r - R + 0.35, b = abs(h + dome * r * r) - t + 0.35; return min(max(a, b), 0) + sqrt(max(a, 0) ** 2 + max(b, 0) ** 2) - 0.35; }; };

// The stand: a slab with a soft rim and the stub where it was snapped off its frame.
function stand(m, rx, rz) {
  m.add((x, y, z) => {
    const k = pow(pow(abs(x / rx), 2.6) + pow(abs(z / rz), 2.6), 1 / 2.6), a = (k - 1) * min(rx, rz) + max(0, y - 1.1) * 0.55 + 0.45, b = abs(y - 1.1) - 0.65;
    return min(max(a, b), 0) + sqrt(max(a, 0) ** 2 + max(b, 0) ** 2) - 0.45;
  }, null, 0);
  m.add(brick([rx - 0.1, 0.95, 2.1], [0.75, 0.5, 0.85], 0.2), null, 0.3);
}

// ------------------------------------------------------------------ a jointed body
class Rig {
  // hip: middle of the hips. lean, twist, tilt: degrees the chest is turned from there. look: nod and turn of the head on top
  constructor({ hip = [0, 27, 0], lean = 0, twist = 0, tilt = 0, look = [0, 0, 0], span, deep }) {
    this.m = new Model(span, deep); this.hip = hip; this.R = matrix(lean, twist, tilt); this.neck = this.at([0, 18, 0.2]); this.H = matrix(look[0], look[1], look[2] || 0);
  }
  at(p, R = this.R, o = this.hip) { return [o[0] + R[0] * p[0] + R[1] * p[1] + R[2] * p[2], o[1] + R[3] * p[0] + R[4] * p[1] + R[5] * p[2], o[2] + R[6] * p[0] + R[7] * p[1] + R[8] * p[2]]; }
  wear(f, R, o) { return (x, y, z) => { const a = x - o[0], b = y - o[1], c = z - o[2]; return f(R[0] * a + R[3] * b + R[6] * c, R[1] * a + R[4] * b + R[7] * c, R[2] * a + R[5] * b + R[8] * c); }; }
  chest(f, paint, k) { this.m.add(this.wear(f, this.R, this.hip), paint, k); return this; }   // measured from the hips, y up the spine
  head(f, paint, k) { this.m.add(this.wear(f, this.H, this.neck), paint, k); return this; }    // measured from the top of the neck
  add(f, paint, k) { this.m.add(f, paint, k); return this; }
  thin(f, paint, k = 0.1) { this.m.add(f, paint, k); this.m.parts[this.m.parts.length - 1].thin = 1; return this; }

  // body and shoulders; kept so belts and straps can be wrapped round it
  torso(paint, wide = 1) {
    const f1 = plus(egg([0, 7.2, 0], [5.5 * wide, 9.2, 4.2 * wide]), folds(0.13, 0.9, 0.4)), f2 = egg([0, 11.6, 0.5], [5.9 * wide, 4.6, 4.1 * wide]), f3 = limb([-5.3, 14, -0.1], [5.3, 14, -0.1], 2.5 * wide);
    this.chest(f1, paint, 1.6).chest(f2, paint, 1.4).chest(f3, paint, 1.6); this.body = (x, y, z) => min(f1(x, y, z), f2(x, y, z), f3(x, y, z)) - 0.25; return this;
  }
  // a strap: a slice through the body, `n` across it, `off` from the hips, half as wide as `w`, `t` thick
  strap(n, off, w, t, paint, only2 = null) { n = unit(n); const f = this.body; return this.chest((x, y, z) => max(f(x, y, z) - t, abs(x * n[0] + y * n[1] + z * n[2] - off) - w, only2 ? only2(x, y, z) : -9), paint, 0.12); }

  // legs: feet as [x, ankle height, z, turn]; knees bend forwards, or down when kneeling
  legs(L, R, { thigh = F.cloth, shin = F.boot, foot = F.boot, cuff = 0, baggy = 0, fat = 1, pad = false } = {}) {
    for (const [s, f] of [[1, L], [-1, R]]) {
      const h = add(this.hip, [s * 2.3, 0, 0]), a = [f[0], f[1], f[2]], t = (f[3] || 0) * D, fwd = [sin(t), 0, cos(t)], k = f[4] || bend(h, a, 12.2, 11.2, [s * 0.18 + sin(t) * 0.5, 0.1, 1]);
      this.add(plus(limb(h, k, 3.5 * fat, 2.75 * fat), folds(0.14, 1.5, s * 0.55)), thigh, 0.5); if (baggy) this.add(plus(egg(mix(h, k, 0.62), [3.9, 6.2, 4.1]), folds(0.3, 0.5, 1.3)), thigh, 1.2);
      this.add(plus(limb(k, a, 2.65 * (cuff ? 1 : fat), 1.95), shin === null || shin === F.cloth ? folds(0.12, 1.5, 1) : () => 0), shin, 0.35); if (cuff) { const c = mix(k, a, 0.10), d = mix(k, a, 0.18); this.add(limb(c, d, 2.95), cuff === true ? shin : cuff, 0.2); }
      if (pad) this.add(egg(add(k, [0, 0.2, 1.1]), [2.4, 2.7, 2]), F.gear, 0.2);
      const heel = add(a, fwd, -0.7), flat = f[1] < 6; heel[1] = max(3.7, f[1] - 1.5); const toe = add(a, fwd, flat ? 4.4 : 3.6); toe[1] = 3.2; this.add(limb(heel, toe, 1.75, 1.45), foot, 0.7); if (flat) this.add(turn(brick([a[0] + fwd[0] * 1.6, 2.6, a[2] + fwd[2] * 1.6], [1.5, 0.55, 3.9], 0.4), [a[0] + fwd[0] * 1.6, 2.6, a[2] + fwd[2] * 1.6], 0, f[3] || 0, 0), foot, 0.3);
    }
    return this;
  }
  // an arm to a hand that holds something running along `d`
  arm(s, g, d, way = [s * 0.8, -0.75, -0.2], { sleeve = null, fore = sleeve, cuff = null, skin = F.flesh, puff = 0, pad = null } = {}) {
    const a = this.at([s * 6, 13.9, 0]), e = bend(a, g, 8.7, 8.8, way), w = mix(e, g, 0.84); d = unit(d); const x = unit(add(add(g, e, -1), d, -dot(add(g, e, -1), d)));
    this.add(plus(limb(a, e, 2.5, 2.1), folds(0.18, 1.3, s)), sleeve, 0.7); if (puff) this.add(plus(egg(mix(a, e, 0.42), [3.3, 4, 3.3]), folds(0.35, 1.5, 2.2)), sleeve, 1);
    this.add(plus(limb(e, w, 2.15, 1.75), folds(0.15, 1.1, s * 1.8)), fore, 0.6); if (cuff !== false) this.add(limb(mix(e, w, 0.78), mix(e, w, 0.98), 2.15, 2.25), cuff, 0.15); if (pad) this.add(egg(add(a, [s * 1.2, 0.8, 0]), [2.7, 2.5, 2.9]), pad, 0.2);
    this.add(limb(w, g, 1.3, 1.45), skin, 0.3); const over = unit([d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]]);
    for (let k = 0; k < 4; k++) { const c = add(g, d, (k - 1.5) * 0.78); this.add(limb(add(add(c, over, 0.9), x, -0.3), add(add(c, over, 0.55), x, 1.1), 0.5), skin, 0.12); } return this;
  }
  face({ beard = 0, tache = 0, hair = F.hair } = {}) {
    this.chest(limb([0, 14, 0], [0, 18.6, 0.3], 2.1), F.flesh, 0.3); this.head(egg([0, 3.9, 0.4], [3.05, 3.95, 3.45]), F.flesh, 0.4).head(egg([0, 1.6, 1.5], [2, 1.6, 2]), F.flesh, 0.8).head(limb([0, 4.6, 3.6], [0, 3.1, 4.35], 0.42, 0.68), F.flesh, 0.5).head(limb([-1.7, 5, 3.1], [1.7, 5, 3.1], 0.5), F.flesh, 0.6);
    for (const s of [-1, 1]) { this.head(egg([s * 3.1, 3.8, 0.1], [0.55, 1.1, 0.75]), F.flesh, 0.25).head(ball([s * 1.25, 4.1, 3.42], 0.36), F.felt, 0.05); if (tache) this.head(limb([s * 0.35, 2.3, 4], [s * 1.9, 1.8, 3.2], 0.55, 0.3), hair, 0.2); }
    if (beard) this.head(egg([0, 0.7, 2.2], [1.9, 1.9 + beard, 1.7]), hair, 0.4); return this.head(egg([0, 4, -0.8], [3.2, 3.4, 3.2]), hair, 0.2);
  }
}
// a bar from p along d, between two distances; r0 to r1 thick
const bar = (p, d, a, b, r0, r1 = r0, sq = 1) => limb(add(p, d, a), add(p, d, b), r0, r1, sq);

// ------------------------------------------------------------------ hats
const HAT = {
  kettle(r) {   // broad steel brim over a mail hood
    r.head(less(egg([0, 3.4, -0.3], [3.75, 4.7, 3.95]), ball([0, 3.7, 4.4], 2.9), 0.4), F.mail, 0.2).chest(skirt([0, 13.4, 0], 4.4, [6.2, 5.2], [3, 3], 0.6), F.mail, 0.5);
    r.head(only(egg([0, 5.6, 0], [4.1, 4.3, 4.3]), (x, y) => 5.4 - y), F.steel, 0.1).head(skirt([0, 4.7, 0], 1.5, [6.9, 7.2], [4, 4.2], 0.3), F.steel, 0.5).head(limb([0, 9.6, -3], [0, 9.9, 2.6], 0.5), F.steel, 0.5);
  },
  hood(r) { r.head(less(plus(egg([0, 4, -0.5], [3.9, 4.8, 4.2]), folds(0.14, 0.9, 1.1)), egg([0, 3.7, 4.6], [2.6, 3.3, 3]), 0.5), null, 0.2).head(limb([0, 7, -2.4], [0.3, 4.2, -7.4], 2.3, 0.7), null, 1.2).chest(plus(skirt([0, 12.2, 0], 6, [7.6, 5.9], [2.9, 3], 0.6), folds(0.25, 0.3, 1.2)), null, 0.6); },
  morion(r) {   // a comb along the top and a brim that sweeps up to two points
    r.head(only(egg([0, 5.6, 0], [3.95, 4.5, 4.3]), (x, y) => 5.2 - y), F.steel, 0.1).head(only(egg([0, 7.6, 0], [0.55, 5.4, 5.2]), (x, y) => 6 - y), F.steel, 0.6).head((x, y, z) => egg([0, 5.1, 0], [4.9, 0.55, 7.1])(x, y - z * z * 0.052 + x * x * 0.02, z) * 0.8, F.steel, 0.4);
    r.head(ball([3.6, 6.2, 1.2], 0.45), F.brass, 0.1).head(ball([-3.6, 6.2, 1.2], 0.45), F.brass, 0.1);
  },
  cavalier(r) {   // a wide felt hat with a feather
    r.head((x, y, z) => egg([0, 6, 0], [7.4, 0.62, 7.6])(x, y - 0.026 * max(0, x) ** 2 + 0.012 * z * z + 0.3 * sin(x * 0.7 + z * 0.5), z) * 0.8, null, 0.1).head(skirt([0, 6, 0], 5, [3.8, 3.9], [3.1, 3.2], 0.8), null, 0.6).head(band([0, 7, 0], 3.75, 3.85, 0.55, 0.22), F.brass, 0.1);
    r.head(plus(limb([3.4, 7.6, 2.4], [4.6, 11, -2.6], 1.1, 1.5), (x, y, z) => 0.22 * sin(z * 2.6 + y)), F.cream, 0.1).head(plus(limb([4.6, 11, -2.6], [4.4, 8.4, -7.6], 1.5, 0.6), (x, y, z) => 0.22 * sin(z * 2.6)), F.cream, 0.5);
  },
  kepi(r) {
    const o = [0, 6, 0], cap = less(skirt(o, 5.6, [3.75, 3.95], [3.1, 3.25], 0.35), skirt([0, 11.1, 0], 2, [2.5, 2.65], [2.6, 2.75], 0.2), 0.3);
    r.head(turn(cap, o, 9), null, 0.25).head(turn(band([0, 6.9, 0.05], 3.72, 3.92, 0.42, 0.24), o, 9), F.boot, 0.1).head(only(turn(egg([0, 5.9, 3], [3.5, 0.62, 4.1]), [0, 5.9, 3], 17), (x, y, z) => 1.6 - z), F.boot, 0.15).head(ball([0, 8.9, 4.3], 0.62), F.brass, 0.1);
  },
  brodie(r) { r.head(only(egg([0, 5.7, 0], [4.3, 3.7, 4.5]), (x, y) => 5.3 - y), null, 0.1).head(skirt([0, 5.1, 0], 0.95, [6.7, 7], [4.4, 4.6], 0.35), null, 0.7); for (const s of [-1, 1]) r.head(limb([s * 3.4, 5.4, 0.6], [s * 1.8, 0.8, 2.6], 0.32), F.hide, 0.1); },
  combat(r) {
    r.head(less(egg([0, 5.1, -0.3], [4.25, 4.5, 4.7]), brick([0, 1.2, 3.4], [6, 3.6, 3.2], 1.2), 0.5), null, 0.1).head(band([0, 6, -0.2], 4.35, 4.75, 0.45, 0.2), F.gear, 0.15).head(brick([0, 7.3, 4.15], [2.6, 1.15, 0.7], 0.6), F.gear, 0.2); for (const s of [-1, 1]) r.head(egg([s * 1.2, 7.35, 4.6], [1.05, 0.85, 0.6]), F.lens, 0.05).head(limb([s * 3.6, 3.6, 0.6], [s * 1.6, 0.6, 2.6], 0.34), F.gear, 0.1).head(egg([s * 3.9, 3.4, -0.2], [0.9, 1.5, 1.4]), F.gear, 0.2);
  },
  crest(r) {   // a heavy cavalry helmet: steel skull, brass comb, a mane of horsehair down the back
    r.head(only(egg([0, 5.4, -0.1], [3.9, 4.9, 4.3]), (x, y, z) => 4.9 - y + min(0, z) * 0.35), F.steel, 0.1).head(only(turn(egg([0, 5.5, 3], [3.5, 0.55, 3.9]), [0, 5.5, 3], 14), (x, y, z) => 1.4 - z), F.steel, 0.15).head(plus(limb([0, 9.4, 3.2], [0, 11.8, -2.6], 1, 1.4), () => 0), F.brass, 0.4);
    r.head(plus(limb([0, 12, -1.8], [0, 7.4, -7], 1.7, 1.9), (x, y, z) => 0.18 * sin(x * 4 + y)), F.felt, 0.3).head(plus(limb([0, 7.4, -7], [0, 0, -6.4], 1.9, 1), (x, y, z) => 0.18 * sin(x * 4)), F.felt, 0.6);
  },
  great(r) {   // a bucket helm with a slit, and a pair of horns so a knight reads from above
    r.head(skirt([0, -0.6, 0.2], 9.4, [3.9, 4.4], [3.5, 3.9], 0.9), F.steel, 0.1).head(brick([0, 4.6, 4.3], [2.9, 0.42, 0.7], 0.15), F.felt, 0.05).head(brick([0, 2.4, 4.45], [0.5, 3.2, 0.3], 0.2), F.brass, 0.1).head(brick([0, 5.6, 4.35], [3.2, 0.42, 0.35], 0.2), F.brass, 0.1);
    r.head(band([0, 8.2, 0.2], 3.6, 4, 0.7, 0.4), null, 0.1); for (const s of [-1, 1]) r.head(limb([s * 2, 8.6, 0], [s * 5.4, 11.4, -0.4], 1.3, 1), null, 0.4).head(limb([s * 5.4, 11.4, -0.4], [s * 5, 15, 0], 1, 0.35), null, 0.5);
  },
};

// ------------------------------------------------------------------ foot soldiers. pose: 0, 1 or 2
const FRONT = [0, 0, 1], UP = [0, 1, 0];
const FEET = { guard: [[3.3, 5.2, 3.4, 10], [-3.3, 5.2, -3, -24]], lunge: [[3, 5.2, 7, 4], [-3.2, 6.6, -7.4, -14]], step: [[2.8, 5.2, 4.2, 3], [-2.8, 6.4, -6, -6]], stand: [[3, 5.2, 0.6, 14], [-3, 5.2, 0.2, -16]], kneel: [[3.4, 5.2, 5.6, 6], [-3.2, 4.4, -8.6, -4, [-3.4, 4.2, 2.2]]] };

function spearman(pose) {
  const r = new Rig([{ twist: -14, look: [2, 6] }, { lean: 13, twist: -20, look: [0, 4], hip: [0, 25.6, 0.6] }, { lean: 5, twist: -6, look: [0, 0], hip: [0, 26.6, 0] }][pose]); stand(r.m, 11.6, 9.8);
  r.legs(...[FEET.guard, FEET.lunge, FEET.step][pose], { thigh: F.hide, shin: F.hide, foot: F.boot, cuff: F.strap, fat: 0.94 });
  const h = r.hip; r.add(plus(skirt([h[0], h[1] - 7.6, h[2]], 10.4, [6.4, 5.7], [4.8, 3.9], 0.5), folds(0.3, 0.2, 1.4)), null, 0.6); r.torso(null); r.strap(UP, 1.6, 0.8, 0.55, F.hide); r.strap([0.72, 0.7, 0], 7.4, 0.62, 0.4, F.hide); r.face({ beard: 0.6 }); HAT.kettle(r);
  // a short mace in the belt behind, and a round shield with an iron rim and boss
  r.chest(limb([-5.4, 3, -2], [-6.8, -5, -4.6], 0.6), F.wood, 0.1).chest(ball([-6.9, -5.6, -4.8], 1.3), F.steel, 0.2);
  const c = [[5.4, 33, 9.4], [6.6, 33.4, 8.8], [8.8, 31, 6.4]][pose], n = unit([[0.12, 0.10, 1], [0.24, 0.12, 1], [0.75, 0.12, 0.7]][pose]); r.arm(1, add(c, n, -2.4), [1, 0.2, 0], [0.9, -0.6, -0.3]);
  r.add(disc(c, n, 9.4, 0.75, 0.012), null, 0.1).add(less(disc(c, n, 9.6, 1.05, 0.012), disc(c, n, 8.5, 3), 0), F.steel, 0.1).add(ball(add(c, n, 0.1), 2.3), F.steel, 0.3);
  const side = unit([n[2], 0, -n[0]]); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; r.add(ball(add(add(add(c, side, cos(a) * 5.4), UP, sin(a) * 5.4), n, 0.5), 0.55), F.brass, 0.1); }
  const g = [[-9.4, 35, 4.6], [-8.2, 33.6, -1.4], [-9, 34, 3.6]][pose], d = unit([[0.02, 1, 0.05], [0.13, 0.10, 1], [-0.05, 0.84, 0.55]][pose]), [t0, t1] = [[-32.4, 38], [-19, 37], [-26, 37]][pose]; r.arm(-1, g, d, pose === 1 ? [-0.7, 0.1, -1] : undefined);
  return r.thin(bar(g, d, t0, t1, 0.72), F.pale).thin(bar(g, d, t1 - 1.5, t1 + 1.4, 1), F.steel, 0.2).thin(bar(g, d, t1 + 1.2, t1 + 4, 1.6, 1.7, 1), F.steel, 0.3).thin(bar(g, d, t1 + 4, t1 + 8.6, 1.7, 0.3, 1), F.steel, 0.2).m;
}

function archer(pose) {
  const r = new Rig([{ twist: -62, look: [0, 4], lean: -2 }, { twist: -24, look: [-2, 2] }, { lean: 7, twist: 4, look: [2, 0], hip: [0, 26.6, 0] }][pose]); stand(r.m, 11.6, 9.8);
  r.legs(...[[[3.4, 5.2, 5, -20], [-2.6, 5.2, -4.6, -62]], FEET.guard, FEET.step][pose], { thigh: F.hide, shin: F.hide, foot: F.boot, cuff: true, fat: 0.9 });
  const h = r.hip; r.add(plus(skirt([h[0], h[1] - 5.4, h[2]], 8.4, [6.1, 5.4], [4.8, 3.9], 0.5), folds(0.3, 0.2, 1.5)), null, 0.6); r.torso(null, 0.96); r.strap(UP, 1.8, 0.7, 0.5, F.hide); r.strap([0.76, 0.65, 0], 6.8, 0.6, 0.4, F.strap); r.face(); HAT.hood(r);
  // quiver across the back with five fletched arrows
  r.chest(limb([3.6, 2.6, -5.4], [-3.4, 14.4, -6], 2.1, 2.4), F.hide, 0.2).chest(limb([-3, 13.8, -6], [-3.5, 14.7, -6], 2.75), F.strap, 0.1); for (let k = 0; k < 5; k++) { const a = k * 1.257; r.chest(limb([-3.2, 14, -6], [-5 + cos(a) * 1.5, 19.6 + (k % 2) * 1.1, -6.2 + sin(a) * 1.5], 0.35), F.pale, 0).chest(limb([-4.5 + cos(a) * 1.3, 17.7 + (k % 2) * 1.1, -6.15 + sin(a) * 1.3], [-5 + cos(a) * 1.5, 19.7 + (k % 2) * 1.1, -6.2 + sin(a) * 1.5], 0.8, 0.95), F.cream, 0.1); }
  const g = [[2.6, 41, 16], [8.6, 28, 8], [8.4, 26.4, 5]][pose], up = unit([[0.05, 1, 0], [0.32, 1, 0.35], [0.15, 0.55, 1]][pose]), out = unit([[0, 0, 1], [0.5, -0.4, 0.8], [0.55, -0.8, 0.2]][pose]), L = 16.5, pull = pose ? 0 : 1, hand = [[-3.2, 41.6, 1.4], r.at([-5.6, 18.6, -5.4]), [-8.4, 28, 4.4]][pose];
  r.arm(1, g, up, pose ? undefined : [0.9, -0.2, 0.2], { fore: F.hide, cuff: false }); r.arm(-1, hand, pose === 0 ? UP : pose === 1 ? [0, 1, 0.2] : FRONT, [[-0.6, 0.3, -1], [-1, 0.9, 0.3], [-0.7, -0.8, -0.4]][pose], { fore: F.hide, cuff: false });
  const tip = s => add(add(g, up, s * L), out, -4.4 - pull * 2.6), mid = s => add(add(g, up, s * L * 0.55), out, -1 - pull * 0.6), nock = pull ? hand : null;
  for (const s of [-1, 1]) { r.thin(limb(g, mid(s), 1, 0.85), F.wood).thin(limb(mid(s), tip(s), 0.85, 0.5), F.wood, 0.2); r.thin(limb(tip(s), nock || mix(tip(1), tip(-1), 0.5), 0.24), F.cream, 0); } r.thin(bar(g, up, -2, 2, 1.25), F.hide);
  if (pose === 0) r.thin(limb(hand, add(g, [0.4, 0.7, 5.6]), 0.36), F.pale).thin(limb(add(g, [0.4, 0.7, 5]), add(g, [0.4, 0.7, 7.4]), 0.9, 0.2), F.steel); if (pose === 2) { const d = unit([0.1, -0.35, 1]); r.thin(bar(hand, d, -9, 9, 0.36), F.pale).thin(bar(hand, d, 8.6, 11, 0.9, 0.2), F.steel).thin(bar(hand, d, -9, -6.6, 0.95, 0.8), F.cream); }
  return r.m;
}

const breeches = { thigh: null, shin: F.cream, foot: F.boot, baggy: 1, cuff: F.brass };
function coatTails(r, long = 9) { const h = r.hip; r.add(less(plus(skirt([h[0], h[1] - long + 2, h[2] - 0.2], long + 1, [7.2, 6.4], [5, 4.1], 0.5), folds(0.32, 0.22, 1.3)), limb([h[0], h[1] - long - 1, h[2] + 9], [h[0], h[1] + 2, h[2] + 5], 3.4, 0.5), 0.5), null, 0.6); }
function pikeman(pose) {
  const r = new Rig([{ twist: -8, look: [2, 4] }, { lean: 12, twist: -36, look: [-8, 30], hip: [0, 25.4, 0.4] }, { lean: 3, look: [0, 0], hip: [0, 26.8, 0] }][pose]); stand(r.m, 11.6, 9.8); r.legs(...[FEET.stand, FEET.lunge, FEET.step][pose], breeches); coatTails(r, 7);
  r.torso(null); const plate = only(plus(r.body, () => -0.45), (x, y) => max(0.6 - y, y - 14.6)); r.chest(plate, F.steel, 0.1).chest(limb([0, 3, 4.7], [0, 12, 5], 0.6, 0.4), F.steel, 0.9); for (const s of [-1, 1]) r.chest(turn(brick([s * 3.2, -1.8, 4.2], [2.9, 3, 0.45], 0.35), [s * 3.2, 0, 4.2], -20, s * 22), F.steel, 0.2).chest(ball([s * 3.2, 0.2, 5.1], 0.42), F.brass, 0.1).chest(egg([s * 6.2, 14.6, 0], [2.9, 2.2, 3.1]), F.steel, 0.2);
  r.chest(band([0, 17, 0.2], 4.3, 4.1, 0.6, 0.6), F.cream, 0.3); r.face({ beard: 0.9, tache: 1 }); HAT.morion(r); r.chest(limb([5.4, 1.6, 1.4], [8.8, -9.6, -8.4], 0.7, 0.5), F.hide, 0.1).chest(limb([5.1, 2.6, 2.2], [4.8, 4.6, 3.4], 0.55), F.brass, 0.1);   // short sword
  const d = unit([[0.02, 1, 0.01], [0.09, 0.03, 1], [0.03, 0.9, -0.44]][pose]), g = [[-6.4, 37, 6.4], [-6.6, 36, -4.4], [-6.3, 31.6, 5.8]][pose], [t0, t1] = [[-34.4, 44], [-13, 43], [-5.5, 56]][pose], g2 = pose === 0 ? add(g, d, -8) : add(g, d, 15);
  r.arm(-1, g, d, pose === 1 ? [-1, 0.2, -0.6] : undefined, { puff: 1, cuff: F.cream }); if (pose === 2) r.arm(1, [8.4, 26.6, 4.6], FRONT, undefined, { puff: 1, cuff: F.cream }); else r.arm(1, g2, d, pose ? [0.7, -0.9, 0] : [0.9, -0.5, 0.2], { puff: 1, cuff: F.cream });
  return r.thin(bar(g, d, t0, t1, 0.78, 0.68), F.pale).thin(bar(g, d, t1 - 3, t1 + 0.6, 0.95), F.steel).thin(bar(g, d, t1 + 0.4, t1 + 5, 1.45, 0.25), F.steel, 0.2).m;
}

function gunAt(r, g, d, o) {   // a long gun with its trigger at g: stock, barrel, bands
  const { stock = 10, barrel = 30, fat = 1, wood = F.wood, metal = F.gun, bayonet = 0 } = o, up = unit(add(UP, d, -d[1])); const at = (t, u = 0) => add(add(g, d, t), up, u);
  r.thin(limb(at(-stock, -1.6), at(-3.4, -0.4), 1.8 * fat, 1.15 * fat, 1), wood).thin(limb(at(-3.8, -0.4), at(3, 0.3), 1.1 * fat), wood, 0.4).thin(limb(at(2.6, 0.3), at(barrel * 0.66, 0.35), 1.12 * fat, 0.9 * fat), wood, 0.4).thin(limb(at(1.6, 1), at(barrel, 0.95), 0.66 * fat, 0.55 * fat), metal, 0.12).thin(limb(at(1, 1.3), at(2.2, 2), 0.55), F.steel);
  for (const t of [barrel * 0.36, barrel * 0.63]) r.thin(limb(at(t - 0.35, 0.5), at(t + 0.35, 0.5), 1.3 * fat), F.brass); if (bayonet) r.thin(limb(at(barrel - 1.2, 0.3), at(barrel + bayonet, 0.3), 0.62, 0.2), F.steel, 0.2); return at;
}
function musketeer(pose) {
  const r = new Rig([{ twist: -44, look: [6, 2, 8], lean: 3 }, { twist: 8, look: [14, 14] }, { lean: 2, look: [0, 0], hip: [0, 26.8, 0] }][pose]); stand(r.m, 11.6, pose ? 9.8 : 11.4); r.legs(...[[[3, 5.2, 5.6, -8], [-3, 5.2, -4.6, -50]], FEET.stand, FEET.step][pose], breeches); coatTails(r, 10); r.torso(null);
  r.strap(UP, 1.6, 0.8, 0.5, F.hide); r.strap([-0.72, 0.7, 0], 6.2, 0.75, 0.5, F.strap); r.strap(UP, 14.4, 1.4, 0.55, F.cream, (x, y, z) => 1.5 - z); for (let k = 0; k < 6; k++) { const y = 12 - k * 1.9, x = 3.2 - k * 1.7; r.chest(limb([x, y, 4.9 - abs(x) * 0.12], [x + 0.2, y - 2.1, 5.3 - abs(x) * 0.12], 0.72), F.pale, 0.1); }   // wooden charges on the bandolier
  r.face({ tache: 1, beard: 0.4 }); HAT.cavalier(r); r.chest(limb([5.6, 1.4, 0], [8.6, -10, -9.4], 0.6, 0.45), F.hide, 0.1).chest(limb([5.4, 2.4, 0.9], [4.8, 5.4, 2.6], 0.5), F.brass, 0.1).chest(ball([5.4, 2, 0.8], 1.1), F.brass, 0.1);
  const d = unit([[0.09, 0.02, 1], [-0.05, 1, 0.02], [-0.02, 0.86, -0.5]][pose]), sleeve = { cuff: F.cream, puff: 0 };
  if (pose === 0) { const g = [-3.6, 40.4, 7]; r.arm(-1, g, d, [-1, 0.15, -0.2], sleeve); const at = gunAt(r, g, d, { stock: 8.5, barrel: 33, fat: 1.05 }), rest = at(13, -1.1); r.arm(1, rest, UP, [0.8, -0.8, 0.2], sleeve); r.thin(limb(rest, [2.6, 2.4, 10], 0.62), F.pale).thin(limb(add(rest, [-1.7, 1.6, 0]), rest, 0.42), F.steel).thin(limb(add(rest, [1.7, 1.6, 0]), rest, 0.42), F.steel); }
  if (pose === 1) { const g = [5, 13, 7.4]; const at = gunAt(r, g, d, { stock: 10, barrel: 32, fat: 1.05 }); r.arm(1, at(18, 0), d, [0.9, -0.5, 0.3], sleeve); const top = add(at(33), [0, 5, 0]); r.arm(-1, top, d, [-0.9, 0.1, 0.4], sleeve); r.thin(bar(top, d, -10, 7, 0.36), F.steel); }
  if (pose === 2) { const g = [6.6, 32, 5.2]; gunAt(r, add(g, d, 6), d, { stock: 9, barrel: 34, fat: 1.05 }); r.arm(1, g, d, [0.9, -0.7, -0.1], sleeve); r.arm(-1, [-8.6, 26.8, 4.2], FRONT, undefined, sleeve); }
  return r.m;
}

function rifleman(pose) {
  const r = new Rig([{ look: [0, 0] }, { twist: -46, lean: 3, look: [5, 2, 8] }, { lean: 14, twist: -26, look: [-4, 4], hip: [0, 25.4, 0.6] }][pose]); stand(r.m, 11.6, 9.8); r.legs(...[FEET.step, [[3, 5.2, 5.4, -6], [-3, 5.2, -4.6, -52]], FEET.lunge][pose], { cuff: true }); const h = r.hip;
  const coat = less(plus(skirt([h[0], h[1] - 8.4, h[2] - 0.3], 11.2, [6.5, 5.9], [4.9, 3.9], 0.5), folds(0.26, 0.24, 1.25)), limb([h[0] + 0.4, h[1] - 12, h[2] + 9.2], [h[0], h[1], h[2] + 5.2], 3.6, 0.6), 0.6); r.add(less(coat, skirt([h[0], h[1] - 10, h[2] - 0.3], 8, [5.6, 5], [3.4, 2.6], 0.3), 0.3), null, 0.5);
  r.torso(null).chest(band([0, 16.6, 0], 2.65, 2.55, 0.95, 0.35), null, 0.35).chest(limb([0.9, 3.4, 4.45], [0.6, 14.2, 4.3], 0.28), null, 0.35); for (let k = 0; k < 4; k++) r.chest(ball([-0.9, 5.4 + k * 2.6, 4.75], 0.5), F.brass, 0.12);
  r.strap(UP, 2.7, 0.8, 0.5, F.hide).chest(brick([0, 2.7, 4.9], [0.95, 0.75, 0.3], 0.2), F.brass, 0.12); for (const s of [-1, 1]) r.chest(turn(brick([s * 3.3, 2.2, 4.1], [1.45, 1.4, 0.95], 0.35), [s * 3.3, 2.2, 4.1], 0, s * 28), F.hide, 0.2).strap([1, 0, 0], s * 2.9, 0.52, 0.42, F.strap, (x, y) => 2.4 - y).chest(turn(brick([s * 6, 16.2, -0.1], [2, 0.36, 1.35], 0.3), [s * 6, 16.2, -0.1], 0, 0, -s * 17), F.brass, 0.12);
  r.chest(brick([0, 9.2, -6], [4.3, 4.7, 2], 0.7), F.hide, 0.3).chest(brick([0, 10.8, -7.9], [3.7, 2.7, 0.35], 0.3), F.hide, 0.15).chest(plus(limb([-5.4, 15.3, -5.9], [5.4, 15.3, -5.9], 2.05), x => 0.1 * sin(x * 1.7)), null, 0.25); for (const s of [-2.7, 2.7]) r.chest(limb([s, 17.4, -5.9], [s, 13.6, -7.9], 0.42), F.strap, 0.1).chest(limb([s, 13.6, -8.05], [s, 5, -8.1], 0.38), F.strap, 0.1);
  r.chest(limb([-6, -0.6, -3.2], [-6.9, -0.6, -3.6], 2.1), F.strap, 0.25); r.face({ tache: 1 }); HAT.kepi(r);
  const d = unit([[0.452, 0.888, 0.083], [0.09, 0.02, 1], [0.2, 0.17, 1]][pose]), g = [[-4.2, 31, 6.4], [-3.6, 40.4, 7], [-6.4, 29.6, 1.6]][pose], at = gunAt(r, g, d, { stock: 9, barrel: 26, bayonet: 9 }); r.arm(-1, g, d, pose === 1 ? [-1, 0.1, -0.2] : pose === 2 ? [-0.8, 0.1, -1] : undefined); r.arm(1, at(11.4, -0.2), d, [0.8, -0.9, 0.1]); return r.m;
}

function pack(r, big = 1) { r.chest(brick([0, 8.6, -6.2], [4.6 * big, 5.6, 2.3], 1), F.gear, 0.3).chest(brick([0, 6.4, -8.6], [3.4, 2.6, 0.9], 0.6), F.gear, 0.3).chest(limb([-4.6, 1.8, -6], [4.6, 1.8, -6], 1.7), F.gear, 0.2).chest(limb([3.4, 13, -6.6], [3.8, 25, -7], 0.3, 0.2), F.gun, 0.1); }
function vest(r) {
  r.chest(only(plus(r.body, () => -0.75), (x, y) => max(1.4 - y, y - 13.8)), F.gear, 0.12); for (const x of [-3, 0, 3]) r.chest(brick([x, 5.2, 5.2 - abs(x) * 0.12], [1.25, 1.9, 0.85], 0.35), F.gear, 0.12).chest(brick([x, 6.6, 5.9 - abs(x) * 0.12], [1.3, 0.55, 0.35], 0.2), F.strap, 0.1);
  r.chest(brick([2.6, 10.6, 4.9], [1.3, 1, 0.6], 0.3), F.strap, 0.1).chest(brick([-6, -2.4, 0.4], [1, 2.6, 1.6], 0.4), F.gear, 0.2); r.strap(UP, 0.8, 0.8, 0.6, F.gear);
}
function carbine(r, g, d) {   // a short modern rifle with a sight, a curved magazine and a hand guard
  const up = unit(add(UP, d, -d[1])), at = (t, u = 0) => add(add(g, d, t), up, u); r.thin(limb(at(-8.4, 0.1), at(-3, 0.8), 1.35, 0.8), F.gun).thin(limb(at(-3.2, 0.9), at(5, 0.9), 1.25), F.gun, 0.3).thin(limb(at(5, 0.9), at(13, 0.9), 1.15, 1), F.gun, 0.2).thin(limb(at(13, 0.9), at(19, 0.9), 0.5), F.gun).thin(limb(at(18.6, 0.9), at(20.4, 0.9), 0.78), F.gun).thin(limb(at(3.4, -0.4), at(4.8, -4.4), 0.95, 0.85), F.gun, 0.2).thin(limb(at(0.6, 2.7), at(4, 2.7), 0.85), F.gun, 0.4); return at;
}
function trooper(pose) {
  const r = new Rig([{ lean: 9, twist: -18, look: [-6, 8], hip: [0, 25.8, 0] }, { lean: 6, twist: -34, look: [3, 4, 6], hip: [0, 25.6, 0] }, { lean: 17, twist: 8, look: [-12, 0], hip: [0, 25.6, 1] }][pose]); stand(r.m, 11.6, 9.8); r.legs(...[FEET.guard, FEET.guard, [[2.8, 5.2, 6, 3], [-2.8, 9.4, -9, -6]]][pose], { thigh: null, shin: null, foot: F.hide, pad: true, fat: 1.02 });
  r.torso(null, 1.02); vest(r); pack(r); r.face({ hair: F.gear }); HAT.combat(r); const d = unit([[0.42, -0.42, 0.8], [0.08, 0.02, 1], [0.72, 0.52, 0.3]][pose]), g = [[-5.4, 34.4, 6.6], [-3.4, 39.6, 8], [-5.6, 30.6, 7.6]][pose], at = carbine(r, g, d), o = { skin: F.glove, cuff: null, pad: null }; r.arm(-1, g, d, pose === 1 ? [-1, -0.4, 0] : undefined, o); r.arm(1, at(9.4, -0.2), d, [0.8, -0.9, 0.2], o); return r.m;
}

// a heavy machine gun on three legs, its gunner sitting behind it
function gunner(pose) {
  const r = new Rig([{ hip: [0.4, 11, -7.4], lean: 16, look: [-10, 0] }, { hip: [0, 15.6, -7], lean: 14, twist: 8, look: [-8, 6] }, { hip: [0.4, 11, -7.4], lean: 10, twist: -14, look: [-6, 22] }][pose]); stand(r.m, 12.4, 14.6); r.legs(...(pose === 1 ? [[5, 5.2, -1, 12], [-3.4, 4.2, -14, -6, [-4.2, 4.4, -3.4]]] : [[8, 5.2, 2.4, 24], [-7.6, 5.2, 1.4, -26]]), { cuff: true }); const h = r.hip;
  r.add(plus(skirt([h[0], h[1] - 4.6, h[2]], 7, [6.4, 5.8], [5, 4], 0.6), folds(0.26, 0.24, 1.25)), null, 0.6); r.torso(null); r.strap(UP, 2.7, 0.8, 0.5, F.hide); for (const s of [-1, 1]) r.strap([1, 0, 0], s * 2.9, 0.55, 0.42, F.strap, (x, y) => 2.4 - y).chest(brick([s * 2.9, 5.6, 4.9], [1.3, 1.5, 0.8], 0.35), F.strap, 0.15); r.chest(brick([0, 8.8, -5.6], [3.8, 4.2, 1.7], 0.7), F.hide, 0.3); r.face(); HAT.brodie(r);
  const Y = 19.4, d = unit([0, 0.03, 1]), g = [0, Y, 5], t = (f, p, k) => r.thin(f, p, k); t(brick([0, Y + 0.4, 4.4], [1.5, 2, 4.6], 0.4), F.gun, 0.1); r.add(plus(limb([0, Y + 0.9, 8.6], [0, Y + 1.4, 20.6], 2.15), (x, y, z) => 0.16 * sin(z * 4.4)), F.gun, 0.2); t(limb([0, Y + 1.4, 20], [0, Y + 1.6, 24.4], 0.75), F.steel).thin(limb([0, Y + 1.6, 23.6], [0, Y + 1.65, 25.4], 1.15), F.gun);
  for (const [x, z] of [[8, 12.4], [-8, 12.4], [0, -3.4]]) r.add(limb([x * 0.12, Y - 3, 6 + (z - 6) * 0.1], [x, 2.7, z], 0.95, 0.75), F.gun, 0.4).add(ball([x, 2.7, z], 1.15), F.gun, 0.3); r.add(limb([0, Y - 1.4, 6], [0, Y - 4, 6], 1.5), F.gun, 0.4);
  r.add(brick([-8.8, 4.6, 5.6], [2.4, 2.5, 3.6], 0.35), null, 0.1).add(plus(limb([-7.6, 7.4, 5.6], [-1.6, Y, 5], 0.95, 0.95, 1), (x, y) => 0.2 * sin(y * 5)), F.brass, 0.1);   // ammunition belt out of its box
  for (const s of [-1, 1]) t(limb([s * 1.5, Y - 1, -0.6], [s * 1.5, Y + 2, -0.8], 0.6), F.wood); r.arm(-1, [-1.6, Y + 0.6, -0.7], UP); if (pose === 2) r.arm(1, r.at([9, 17, 9]), d, [0.6, -0.8, 0.2]); else r.arm(1, [1.6, Y + 0.6, -0.7], UP); void g; return r.m;
}
function rocketeer(pose) {
  const low = pose !== 1, r = new Rig([{ hip: [0, 17, -1.4], lean: 8, twist: -10, look: [-4, 4, 6] }, { lean: 6, twist: -16, look: [-2, 6, 6], hip: [0, 26.2, 0] }, { hip: [0, 17, -1.4], lean: 3, twist: 6, look: [-10, -4, 4] }][pose]); stand(r.m, 11.6, 10.6); r.legs(...(low ? FEET.kneel : FEET.guard), { thigh: null, shin: null, foot: F.hide, pad: true });
  r.torso(null, 1.02); vest(r); r.face({ hair: F.gear }); HAT.combat(r); r.chest(limb([3.4, 3, -5.4], [3.6, 12.4, -5.8], 1.9), F.strap, 0.2).chest(limb([-0.8, 3, -5.8], [-0.6, 12.4, -6.2], 1.9), F.strap, 0.2);
  const S = r.at([-6, 17.8, 0]), d = unit([[0.05, 0.10, 1], [0.05, 0.06, 1], [0.04, 0.34, 1]][pose]), at = (t, u = 0) => add(add(S, d, t), UP, u); r.add(bar(S, d, -13.6, 13, 2.35), null, 0.1).add(less(bar(S, d, 12.6, 15, 3), bar(S, d, 13, 19, 2.1)), F.gear, 0.1).add(less(bar(S, d, -15.4, -13, 3), bar(S, d, -19, -13.4, 2.1)), F.gear, 0.1);
  for (const t of [-6, 6.4]) r.add(bar(S, d, t - 0.5, t + 0.5, 2.62), F.gear, 0.1); r.add(brick(at(3, 0), [1, 1, 1], 0.2), F.gear, 0).add(limb(add(at(4), [2.6, 0.6, 0]), add(at(6.6), [3.4, 1.4, 0]), 1.3), F.gear, 0.2).add(ball(add(at(8), [3.7, 1.6, 0]), 0.95), F.lens, 0.1); const o = { skin: F.glove, cuff: null }, g = add(at(4.2), [0.2, -4.4, 0]), g2 = add(at(9.6), [0.6, -3.6, 0]); r.thin(limb(g, at(4.2, -2), 0.8), F.gun).thin(limb(g2, at(9.6, -2), 0.8), F.gun); r.arm(-1, g, UP, undefined, o); r.arm(1, g2, UP, [0.9, -0.6, 0.2], o); return r.m;
}

// ------------------------------------------------------------------ cavalry: horse and rider in one casting
function horse(r, coat, mane, pose) {
  const m = r, body = (x, y, z) => min(egg([0, 27.6, -0.5], [6, 6.9, 14.5])(x, y, z), egg([0, 28.4, 9.4], [5.5, 7, 6.6])(x, y, z), egg([0, 29, -9.8], [6.2, 6.8, 6.8])(x, y, z));
  m.add(egg([0, 27.6, -0.5], [6, 6.9, 14.5]), coat, 1).add(egg([0, 28.4, 9.4], [5.5, 7, 6.6]), coat, 2.5).add(egg([0, 29, -9.8], [6.2, 6.8, 6.8]), coat, 2.5);
  const low = pose === 0 ? [0, 39.4, 25] : [0, 43.4, 20.4], nose = pose === 0 ? [0, 33.6, 33.4] : [0, 36.2, 26.8]; m.add(limb([0, 31.6, 12], low, 5.2, 3.2), coat, 2.5).add(limb(low, nose, 3.1, 1.9), coat, 1.4).add(egg(add(nose, [0, -0.2, 0.4]), [1.95, 1.9, 1.9]), coat, 0.8);
  for (const s of [-1, 1]) m.add(limb(add(low, [s * 1.5, 2.2, -0.6]), add(low, [s * 1.9, 5.2, -0.6]), 0.9, 0.35), coat, 0.4).add(ball(add(mix(low, nose, 0.3), [s * 2.3, 1, 0]), 0.55), F.felt, 0.1);
  m.add(plus(limb([0, 38, 9.4], add(low, [0, 3.2, -1.6]), 1.5, 1.2), (x, y, z) => 0.3 * sin(y * 2.4 + z * 2)), mane, 0.8).add(plus(limb([0, 32.6, -15.4], [0, 27, -20.4], 1.5, 1.9), (x) => 0.2 * sin(x * 4)), mane, 0.8).add(plus(limb([0, 27, -20.4], [0.6, 13, -21], 1.9, 0.8), (x) => 0.2 * sin(x * 4)), mane, 1);
  // legs: hip or shoulder, knee, fetlock, hoof
  const L = pose === 0 ? [[3.3, 24, 10.6, 4, 17.6, 18, 3.8, 9.8, 14.6], [-3.3, 24, 10.6, -3.6, 15.4, 13.4, -3.6, 5.4, 11.4], [3.6, 25, -10, 3.8, 14.6, -8.6, 3.8, 5.4, -13.4], [-3.6, 25, -10, -3.8, 14.8, -12, -3.8, 5.6, -18]] : [[3.3, 24, 10.6, 3.6, 15.4, 14.4, 3.6, 5.4, 13.4], [-3.3, 24, 10.6, -3.6, 15, 9.6, -3.6, 5.4, 7.6], [3.6, 25, -10, 3.8, 14.8, -13, 3.8, 5.4, -15], [-3.6, 25, -10, -3.8, 14.6, -7, -3.8, 5.4, -10]];
  for (const q of L) { const a = q.slice(0, 3), b = q.slice(3, 6), c = q.slice(6); m.add(limb(a, b, a[2] < 0 ? 4 : 3.3, 1.9), coat, 1.6).add(limb(b, c, 1.75, 1.25), coat, 0.5).add(ball(b, 1.95), coat, 0.6).add(limb(c, add(c, [0, -1.9, 0.9]), 1.4, 1.7), mane === F.felt ? coat : mane, 0.4).add(skirt([c[0], c[1] - 4, c[2] + 1.2], 2.4, [2, 2.1], [1.5, 1.6], 0.3), F.boot, 0.2); }
  if (pose === 0) m.add(limb([4, 2, 13.6], [3.8, 6.4, 14.6], 0.9), null, 0.3);   // a peg under the raised hoof
  return { body, low, nose };
}
function bridle(r, H, tack) { const { low, nose } = H; for (const u of [0.62, 0.12]) { const c = mix(low, nose, u), n = unit(add(nose, low, -1)); r.add(less(disc(c, n, 3.3 - u * 0.75, 0.45), disc(c, n, 2.2 - u, 2)), tack, 0.1); } }
function knight(pose) {
  const r = new Rig([{ hip: [0, 37.4, -1.6], lean: 12, twist: -8, look: [-8, 4], deep: 60 }, { hip: [0, 37.4, -1.6], lean: 0, twist: 0, look: [0, 0], deep: 60 }, { hip: [0, 37.4, -1.6], lean: 6, twist: -8, look: [-2, 10], deep: 60 }][pose]), HP = pose === 0 ? 0 : 1; stand(r.m, 12.4, 21.5); const H = horse(r, F.grey, F.cream, HP);
  // a long cloth over the horse, scalloped at the hem
  const hem = (x, y, z) => 14.6 + 1.6 * abs(sin(z * 0.42)) - y, cape = less(plus(skirt([0, 11, -0.6], 25, [8.9, 20], [5, 13.4], 0.8), folds(0.45, 0.12, 0.9)), skirt([0, 10, -0.6], 22, [7.9, 19], [4.6, 12.8], 0.4)); r.add(only(cape, hem), null, 0.4).add(only(plus(H.body, () => -0.6), (x, y) => 24 - y), null, 0.5); r.add(only((x, y, z) => cape(x, y, z) - 0.25, (x, y, z) => max(hem(x, y, z), -(hem(x, y, z) + 1.5))), F.cream, 0);
  r.add(limb([0, 32, 12.6], mix([0, 32, 12.6], H.low, 0.92), 6, 3.9), null, 1.2).add(limb(add(H.low, [0, 1, 0.8]), add(mix(H.low, H.nose, 0.86), [0, 0.7, 0]), 3.1, 2.1), F.steel, 0.2).add(limb(add(H.low, [0, 3.2, 1.6]), add(H.low, [0, 7.4, 3]), 0.7, 0.2), F.brass, 0.3);
  r.legs([8, 17.6, 3.6, 8, [7.4, 28.6, 5.4]], [-8, 17.6, 3.6, -8, [-7.4, 28.6, 5.4]], { thigh: F.steel, shin: F.steel, foot: F.steel, pad: false, fat: 0.95 }); r.add(brick([0, 38.4, -6.2], [4.4, 3.2, 0.9], 0.6), F.hide, 0.4).add(brick([0, 36.6, 3.4], [3.4, 2.4, 0.9], 0.6), F.hide, 0.4);
  r.torso(null); r.strap(UP, 2.4, 0.7, 0.5, F.brass); for (const s of [-1, 1]) r.chest(egg([s * 6.4, 14.6, 0], [3, 2.6, 3.2]), F.steel, 0.2); r.face(); HAT.great(r); const o = { sleeve: F.steel, fore: F.steel, cuff: F.steel, skin: F.steel };
  const c = [9.4, 40, 7.6], n = unit([0.5, 0.1, 0.9]), sh = (x, y, z) => { const p = [x - c[0], y - c[1], z - c[2]], u = p[0] * n[2] - p[2] * n[0], v = p[1], h = dot(p, n) + u * u * 0.035, w = v > 0 ? 5.6 : 5.6 * sqrt(max(0, 1 - (v / 11) ** 2)); return max(abs(h) - 0.6, abs(u) - w, v - 6, -v - 11) * 0.85; }; r.arm(1, add(c, n, -2), [1, 0, 0], [0.9, -0.5, -0.2], o); r.add(sh, null, 0.1).add(only((x, y, z) => sh(x, y, z) - 0.3, (x, y, z) => min(abs((x - c[0]) * n[2] - (z - c[2]) * n[0]) - 1, abs(y - c[1] - 1.4) - 1)), F.cream, 0);
  const g = [[-7.6, 42, 3], [-9.4, 40.6, 5], [-9, 43, 5]][pose], d = unit([[0.16, 0.02, 1], [-0.03, 1, 0.12], [0.05, 0.55, 1]][pose]), [a, b] = [[-15, 42], [-12, 40], [-13, 40]][pose]; r.arm(-1, g, d, pose ? undefined : [-0.8, 0, -1], o);
  for (let k = 0; k < 6; k++) r.thin(bar(g, d, a + (b - a) * k / 6, a + (b - a) * (k + 1) / 6, 1.15 - k * 0.07), k % 2 ? F.cream : null, 0); r.thin(bar(g, d, b, b + 5, 1.1, 0.25), F.steel, 0.1); return r.add(skirt([0, 0, 0], 0.01, [0.01, 0.01], [0.01, 0.01]), F.steel, 0) && r.thin(disc(add(g, d, 2.6), d, 2.6, 0.5), F.steel).m;
}
function cuirassier(pose) {
  const r = new Rig([{ hip: [0, 37, -1.6], lean: 15, twist: -10, look: [-10, 6], deep: 60 }, { hip: [0, 37, -1.6], lean: 0, twist: 6, look: [0, -4], deep: 60 }, { hip: [0, 37, -1.6], lean: 7, twist: 10, look: [-4, -6], deep: 60 }][pose]); stand(r.m, 12.4, 21.5); const H = horse(r, pose === 2 ? F.felt : F.bay, F.felt, pose === 0 ? 0 : 1); bridle(r, H, F.strap);
  const cut = (x, y, z) => max(20.6 - y - max(0, -6 - z) * 0.25, abs(z + 4.6) - 9.4); r.add(only(plus(H.body, () => -0.75), cut), null, 0.3).add(only(plus(H.body, () => -0.95), (x, y, z) => max(cut(x, y, z), -(cut(x, y, z) + 1.3))), F.cream, 0); r.add(brick([0, 36, -5.8], [3.8, 2, 1], 0.7), F.hide, 0.5).add(plus(limb([-5.4, 36.4, -9], [5.4, 36.4, -9], 1.9), () => 0), null, 0.3);
  r.add(less(disc([0, 28.6, 13], [0, 0.2, 1], 7.2, 0.5), disc([0, 28.6, 13], [0, 0.2, 1], 6.2, 3)), F.strap, 0.1); r.legs([8, 18, 3, 8, [7.2, 28.4, 5.2]], [-8, 18, 3, -8, [-7.2, 28.4, 5.2]], { thigh: F.cream, shin: F.boot, foot: F.boot, cuff: true });
  r.torso(null); r.chest(only(plus(r.body, () => -0.55), (x, y) => max(1 - y, y - 14.2)), F.steel, 0.1).chest(limb([0, 3, 4.9], [0, 12, 5.1], 0.6, 0.4), F.steel, 0.9); r.strap(UP, 1.6, 0.8, 0.8, F.cream); for (const s of [-1, 1]) r.chest(egg([s * 6.6, 15, 0], [2.7, 1.3, 2.9]), F.brass, 0.2); r.chest(band([0, 16.6, 0], 2.8, 2.7, 0.9, 0.4), null, 0.3); r.face({ tache: 1 }); HAT.crest(r); r.chest(limb([5.6, 0, 0], [8.6, -13, -9], 0.75, 0.55), F.steel, 0.1);
  r.arm(1, [2.6, 40, 8.4], FRONT, [0.9, -0.6, 0], { cuff: F.cream }); r.thin(limb([2.6, 40, 8.8], add(H.nose, [1.6, 1.4, -1.6]), 0.4), F.strap); const g = [[-8.6, 48, 9], [-10.6, 55, 1], [-9.8, 41, 6]][pose], d = unit([[0.12, 0.18, 1], [0.25, 1, 0.35], [-0.12, 1, 0.3]][pose]); r.arm(-1, g, d, pose ? undefined : [-0.8, -0.5, 0.2], { cuff: F.cream });
  const q = t => add(add(g, d, t), unit(add([0, 0, -1], d, d[2])), t * t * 0.010); r.thin(limb(q(-1.4), q(1.6), 0.7), F.brass).thin(disc(q(1.8), d, 1.8, 0.45), F.brass); for (const t of [2, 9, 16]) r.thin(limb(q(t), q(t + 7), 1.05 - t * 0.02, 0.95 - t * 0.03 - (t > 15 ? 0.3 : 0), 1), F.steel, 0.1); return r.m;
}

const MOULDS = { line: [spearman, pikeman, rifleman, trooper], ranged: [archer, musketeer, gunner, rocketeer], shock: [knight, cuirassier] };
export const POSES = 3;
export const isCast = (role, age) => !!(MOULDS[role] && MOULDS[role][age]);   // the rest of an army is built, not cast: see vehicles.js
export const figure = (role, age, pose) => MOULDS[role][age](pose);

// ------------------------------------------------------------------ what comes off when one is beaten: 0 its hat, 1 what it carried
export function debris(role, age, n) {
  const r = new Rig({ hip: [0, -22.4, 0], span: [-30, 30] }); r.body = () => 9; r.chest = () => r;   // only what sits on the head
  if (n === 0) { HAT[{ line: ['kettle', 'morion', 'kepi', 'combat'], ranged: ['hood', 'cavalier', 'brodie', 'combat'], shock: ['great', 'crest'] }[role][age]](r); return r.m; }
  const g = [0, 1.6, 0], d = [0, 0, 1], long = (a, b, k, paint) => r.thin(bar(g, d, a, b, k), paint), tip = (a, k) => r.thin(bar(g, d, a, a + 7, k, 0.25), F.steel);
  if (role === 'shock') { if (age === 0) { for (let k = 0; k < 4; k++) long(-14 + k * 8, -6 + k * 8, 1.1, k % 2 ? F.cream : null); tip(18, 1.1); } else { long(-3, 3, 0.8, F.brass); long(3, 24, 0.95, F.steel); } }
  else if (role === 'line' && age < 2) { if (age === 0) { r.add(disc([0, 1.6, 0], UP, 9.4, 0.75, 0.012), null, 0.1).add(less(disc([0, 1.6, 0], UP, 9.6, 1.05, 0.012), disc([0, 1.6, 0], UP, 8.5, 3)), F.steel, 0.1).add(ball([0, 1.8, 0], 2.3), F.steel, 0.3); } else { long(-22, 16, 0.8, F.pale); tip(16, 1.5); } }
  else if (role === 'ranged' && age === 0) { const q = t => [0, 1.4, t]; r.thin(limb([4, 1.4, -14], [1, 1.4, -8], 0.6, 0.85), F.wood).thin(limb([1, 1.4, -8], q(0), 0.85, 1), F.wood).thin(limb(q(0), [1, 1.4, 8], 1, 0.85), F.wood).thin(limb([1, 1.4, 8], [4, 1.4, 14], 0.85, 0.6), F.wood); }
  else if (role === 'ranged' && age === 2) { r.add(plus(limb([0, 2.4, -2], [0, 2.4, 11], 2.15), (x, y, z) => 0.16 * sin(z * 4.4)), F.gun, 0.2).thin(limb([0, 2.4, 11], [0, 2.4, 15], 0.75), F.steel).add(brick([0, 2.4, -6], [1.5, 2, 4.6], 0.4), F.gun, 0.1); }
  else if (role === 'ranged' && age === 3) { r.add(bar([0, 2.6, 0], d, -13, 13, 2.35), null, 0.1).add(bar([0, 2.6, 0], d, 12.6, 15, 3), F.gear, 0.1).add(bar([0, 2.6, 0], d, -15.4, -13, 3), F.gear, 0.1); }
  else if (age === 3) carbine(r, g, d); else gunAt(r, g, d, { stock: 9, barrel: 27, bayonet: role === 'line' ? 8 : 0 });
  return r.m;
}
