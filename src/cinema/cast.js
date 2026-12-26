// The opening film's own models. Every prop in its war is a household thing: sandbags are dried beans, tank traps are jacks,
// shattered trees are burnt matches, dead ones are twigs from the garden, the town is building blocks.
// Soldiers come two ways: whole castings on their stands, and the same men in pieces (body, thigh, shin, boot), who can run.
import { Rig, PAINT as F, add, bend, folds, gunAt, mix, stand, unit } from '../render3d/figures.js';
import { Model, ball, band, brick, egg, less, limb, meshing, plus, skirt, turn } from '../render3d/sculpt.js';
import { Kit, cloth, lit, metal, own, painted, plastic, print, wood } from '../render3d/kit.js';
import { random } from '../render3d/scenery.js';
import { clay } from './clay.js';
import { ROOM } from './room.js';
import { LETTER } from './letters.js';

const { sin, cos, abs, hypot, max, min, PI, exp } = Math, UP = [0, 1, 0], FRONT = [0, 0, 1];

// ------------------------------------------------------------------ soldiers: greatcoats, tin helmets, long bayonets
function tin(r, near) {   // a shallow dish of a helmet with a rolled rim and a chin strap
  const tilt = f => turn(f, [0, 5.6, 0], 5);
  r.head(tilt(less(egg([0, 5.6, 0], [4.55, 4.35, 4.85]), brick([0, 1.2, 0], [9, 4.1, 9], 0.1), 0.2)), null, 0.1).head(tilt((x, y, z) => { const a = hypot(x / 7.15, z / 7.55); return max(abs(y - 4.95 - 1.05 * max(0, min(1, (1 - a) / 0.38)) ** 1.5) - 0.42, (a - 1) * 7.3) * 0.9; }), null, 0.7).head(tilt((x, y, z) => { const a = hypot(x / 7.15, z / 7.55), k = (a - 1) * 7.3; return hypot(k, y - 4.95) - 0.46; }), null, 0.2).head(tilt(ball([0, 9.75, 0], 0.42)), null, 0.2);
  if (near) { const P = [[3.15, 5.2, 0.55], [2.78, 3.1, 0.75], [2.42, 1.75, 0.95], [1.45, 0.22, 1.75], [0, -0.28, 2.15]]; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) r.head(limb([s * P[i][0], P[i][1], P[i][2]], [s * P[i + 1][0], P[i + 1][1], P[i + 1][2]], 0.23), F.hide, 0.05); r.head(brick([-2.66, 2.62, 0.98], [0.16, 0.42, 0.34], 0.08), F.brass, 0.03); return; }
  for (const s of [-1, 1]) r.head(limb([s * 3.5, 4.8, 0.5], [s * 2.5, 0.6, 2.4], 0.36), F.hide, 0.1); r.head(limb([-2.5, 0.6, 2.4], [2.5, 0.6, 2.4], 0.36), F.hide, 0.2);
}
function features(r) {   // brow, cheeks, jaw, a shut mouth
  r.chest(limb([0, 14, 0], [0, 18.6, 0.3], 2.1), F.flesh, 0.3).head(egg([0, 3.9, 0.3], [3.0, 4.0, 3.4]), F.flesh, 0.4).head(egg([0, 1.2, 1.5], [1.85, 1.35, 1.9]), F.flesh, 0.7).head(limb([0, 4.9, 3.35], [0, 3.2, 4.45], 0.38, 0.62), F.flesh, 0.45).head(limb([-1.75, 5.15, 3.0], [1.75, 5.15, 3.0], 0.55), F.flesh, 0.5);
  for (const s of [-1, 1]) r.head(egg([s * 1.7, 3.2, 2.7], [0.95, 0.75, 0.7]), F.flesh, 0.5).head(egg([s * 3.05, 3.8, 0], [0.5, 1.1, 0.75]), F.flesh, 0.25).head(ball([s * 1.25, 4.2, 3.12], 0.5), { col: '#e9e2d2', rough: 0.2 }, 0.05).head(ball([s * 1.22, 4.2, 3.42], 0.27), { col: '#17120f', rough: 0.12 }, 0.03);
  r.head(limb([-0.85, 1.95, 3.35], [0.85, 1.95, 3.35], 0.24), { col: '#9a5c46', rough: 0.5 }, 0.1).head(egg([0, 4, -0.9], [3.15, 3.3, 3.1]), F.hair, 0.2);
}
const MUD = { col: '#6b4f39', rough: 0.62 };
const SKIN = { col: '#c98f6c', rough: 0.44 }, LIP = { col: '#a8705a', rough: 0.40 }, LID = { col: '#bb8161', rough: 0.40 };
// the hero, for close-ups. All in mm from the top of his neck: chin at 0, brow at 5, the brim just above it
const melt = (k, ...fs) => (x, y, z) => { let d = fs[0](x, y, z); for (let i = 1; i < fs.length; i++) { const e = fs[i](x, y, z), h = max(k - abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; } return d; };
const EYES = [1, -1].map(s => [s * 1.18, 4.02, 2.42]), both = f => [f(1), f(-1)];
function young(r, { eyes = true, tache = false, mud = false } = {}) {
  const h = (f, p, k) => r.head(f, p, k), S = SKIN; r.chest(limb([0, 13, -0.2], [0, 18.9, 0.1], 2.0, 1.85), S, 0.3);
  const skull = melt(0.9, egg([0, 4.7, -0.5], [2.95, 3.7, 3.6]), egg([0, 3.3, 0.8], [2.45, 3.1, 2.35]), ...both(s => limb([s * 2.15, 2.1, -0.5], [s * 0.62, 0.34, 2.15], 0.72, 0.62)), egg([0, 0.42, 2.42], [0.80, 0.62, 0.66]), limb([-0.95, 1.75, 2.0], [0.95, 1.75, 2.0], 0.98));
  const bones = melt(0.55, skull, ...both(s => egg([s * 1.72, 3.05, 1.92], [0.78, 0.50, 0.92])), ...both(s => limb([s * 0.35, 4.86, 2.95], [s * 1.95, 4.78, 2.25], 0.42, 0.36)));
  const holes = melt(0.3, ...both(s => egg([s * 1.16, 3.98, 3.18], [0.92, 0.60, 0.72]))), hollow = melt(0.5, ...both(s => egg([s * 2.55, 1.75, 2.2], [0.75, 0.9, 1.0])));
  const nose = melt(0.35, limb([0, 4.55, 2.85], [0, 3.10, 3.92], 0.30, 0.36), ball([0, 2.90, 3.94], 0.36), ...both(s => ball([s * 0.40, 2.72, 3.52], 0.25))), nostrils = melt(0.05, ...both(s => egg([s * 0.24, 2.46, 3.74], [0.13, 0.16, 0.22])));
  h(less(melt(0.42, less(less(bones, holes, 0.5), hollow, 0.9), nose), nostrils, 0.12), S, 0.4);
  h(melt(0.16, ...both(s => limb([s * 0.14, 1.84, 3.08], [s * 1.08, 1.60, 2.56], 0.17, 0.08))), LIP, 0.14); h(melt(0.16, limb([-0.22, 1.42, 3.02], [0.22, 1.42, 3.02], 0.19), ...both(s => limb([s * 0.22, 1.42, 3.02], [s * 0.98, 1.53, 2.60], 0.19, 0.08))), LIP, 0.12);
  for (const s of [1, -1]) {
    const e = EYES[s > 0 ? 0 : 1], at = (a, u, z) => [e[0] + a, e[1] + u, e[2] + z]; h(melt(0.12, limb(at(-s * 0.60, 0.10, 0.42), at(-s * 0.05, 0.40, 0.58), 0.13), limb(at(-s * 0.05, 0.40, 0.58), at(s * 0.62, 0.16, 0.30), 0.14)), S, 0.16); h(melt(0.12, limb(at(-s * 0.55, -0.10, 0.44), at(s * 0.02, -0.36, 0.56), 0.10), limb(at(s * 0.02, -0.36, 0.56), at(s * 0.60, -0.02, 0.32), 0.10)), S, 0.16);
    h(melt(0.15, limb([s * 0.42, 4.98, 3.30], [s * 1.25, 5.12, 3.02], 0.19, 0.17), limb([s * 1.25, 5.12, 3.02], [s * 2.05, 4.86, 2.36], 0.17, 0.08)), F.hair, 0.06); h(less(egg([s * 2.92, 3.45, -0.35], [0.36, 1.10, 0.78]), egg([s * 3.25, 3.55, -0.20], [0.30, 0.70, 0.44]), 0.12), S, 0.2);
  }
  h(less(egg([0, 4.75, -0.85], [3.08, 3.6, 3.45]), brick([0, 2.4, 3.0], [4, 6, 2.6], 0.2), 0.2), F.hair, 0.05);
  if (eyes) for (const e of EYES) h(ball(e, 0.62), { col: '#d9d4c8', rough: 0.12 }, 0).head(ball([e[0], e[1], e[2] + 0.34], 0.34), { col: '#17100b', rough: 0.08 }, 0.02);
  if (tache) for (const s of [1, -1]) h(melt(0.2, limb([s * 0.12, 2.22, 3.42], [s * 0.95, 1.98, 3.06], 0.30, 0.26), limb([s * 0.95, 1.98, 3.06], [s * 1.62, 1.72, 2.42], 0.26, 0.09)), F.hair, 0.05);
  if (mud) for (const [a, b, c, w, t, d] of [[1.62, 2.72, 2.12, 0.62, 0.20, 0.55], [-1.1, 4.95, 2.85, 0.6, 0.18, 0.42], [0.55, 0.62, 2.70, 0.40, 0.20, 0.38]]) h((x, y, z) => egg([a, b, c], [w, t, d])(x, y, z) + 0.10 * sin(x * 7 + a) * sin(y * 8 + z * 5), MUD, 0.05);
}
function lids(r) { for (const e of EYES) r.head(egg([e[0], e[1], e[2] + 0.02], [0.72, 0.64, 0.70]), LID, 0).head(limb([e[0] - 0.55, e[1] - 0.22, e[2] + 0.42], [e[0] + 0.05, e[1] - 0.34, e[2] + 0.62], 0.09), F.hair, 0.03).head(limb([e[0] + 0.05, e[1] - 0.34, e[2] + 0.62], [e[0] + 0.55, e[1] - 0.2, e[2] + 0.42], 0.09), F.hair, 0.03); }
// one eyeball, so that he can look about; EYE says where the two of them sit on the soldier who waits
const eye = k => k.ball([0, 0, 0], 0.62, plastic('#d9d4c8', { rough: 0.10 }), { n: 22 }).ball([0, 0, 0.20], 0.47, plastic('#3d2a1c', { rough: 0.08 }), { n: 18 }).ball([0, 0, 0.36], 0.335, plastic('#050404', { rough: 0.05 }), { n: 16 });
function coat(r, wide, blow, hero, tails = true) {
  const h = r.hip, f = folds(0.30, 0.22, 1.25);
  if (tails) { const c = less(plus(skirt([h[0], h[1] - 9.4, h[2] - 0.3 - blow], 12.2, [6.9 * wide, 6.4 * wide], [4.9, 3.9], 0.5), f), limb([h[0] + 0.4, h[1] - 13, h[2] + 10.4], [h[0], h[1], h[2] + 5.2], 4.4, 0.6), 0.6); r.add(less(c, skirt([h[0], h[1] - 11, h[2] - 0.3 - blow], 9, [6 * wide, 5.5 * wide], [3.4, 2.6], 0.3), 0.3), null, 0.5); }
  r.torso(null).chest(band([0, hero ? 15.5 : 16.7, 0], 2.9, hero ? 1.9 : 2.8, 1.25, 0.42), null, 0.35).chest(limb([0.9, 3.4, 4.45], [0.6, 14.2, 4.3], 0.28), null, 0.35); for (let k = 0; k < 4; k++) r.chest(ball([-0.9, 5.4 + k * 2.6, 4.75], 0.5), F.brass, 0.12);
  r.strap(UP, 2.7, 0.8, 0.5, F.hide).chest(brick([0, 2.7, 4.9], [0.95, 0.75, 0.3], 0.2), F.brass, 0.12); for (const s of [-1, 1]) { r.strap([1, 0, 0], s * 2.9, 0.52, 0.42, F.strap, (x, y) => 2.4 - y); for (const u of [2.4, 4.4]) r.chest(turn(brick([s * u, 3.6 + (u > 3 ? -0.2 : 0), 4.5 - u * 0.12], [0.85, 1.5, 0.85], 0.3), [s * u, 3.6, 4.4], 0, s * u * 7), F.strap, 0.15); }
  r.chest(brick([0, 9.2, -6], [4.3, 4.7, 2], 0.7), F.gear, 0.3).chest(brick([0, 10.8, -7.9], [3.7, 2.7, 0.35], 0.3), F.gear, 0.15).chest(plus(limb([-5.4, 15.3, -5.9], [5.4, 15.3, -5.9], 2.05), x => 0.1 * sin(x * 1.7)), F.strap, 0.25).chest(limb([-6, -0.6, -3.2], [-6.9, -0.6, -3.6], 2.1), F.strap, 0.25); for (const s of [-2.7, 2.7]) r.chest(limb([s, 13.6, -8.05], [s, 5, -8.1], 0.38), F.hide, 0.1);
}
const RIFLE = { stock: 9, barrel: 27, bayonet: 10, tip: 0.36 };
const rifle = (r, d, g, back, fore) => { d = unit(d); const at = gunAt(r, g, d, RIFLE); r.arm(-1, g, d, back); r.arm(1, at(12, -0.2), d, fore); };
// Everyone the film needs: how he leans, where his feet are, what his arms do. legs: [side, ankle height, forward, turn] for left and right
export const MEN = {
  run: { hip: [0, 25.6, 0], lean: -24, twist: -16, look: [3, 4], legs: [[2.8, 5.2, 11, 2], [-2.8, 13.4, -12.6, -6]], coat: [1.12, 2.2], arms: r => rifle(r, [0.42, 0.20, 1], [-6.4, 28.6, 10.2], [-0.9, 0.0, -1], [0.9, -0.8, 0.1]) },
  run2: { hip: [0, 25.2, 0], lean: -29, twist: 12, look: [5, -6], legs: [[2.8, 12.6, -12, 6], [-2.9, 5.2, 10.4, -2]], coat: [1.12, 2.2], arms: r => rifle(r, [0.86, 0.5, 0.52], [-5.6, 27.4, 14.4], [-1, -0.5, -0.5], [0.6, -1, 0.1]) },
  climb: { hip: [0, 24.4, 0], lean: -33, twist: 8, look: [14, 0], legs: [[3.4, 14.4, 9.4, 4, [4.4, 24.6, 9.6]], [-2.8, 5.8, -9, -4]], coat: [1.12, 1.8], arms: r => { const d = unit([0.5, 0.75, 0.55]), g = [-8.4, 28.5, 15]; gunAt(r, g, d, RIFLE); r.arm(-1, g, d, [-1, 0, -0.6]); r.arm(1, [7.4, 26.5, 21.5], [1, 0.1, 0.1], [0.9, -0.2, -0.4]); } },
  aim: { hip: [0, 26, -3.6], lean: -9, twist: -44, look: [2, 2, 9], legs: [[3, 5.2, 4.6, -6], [-3, 5.2, -6.4, -50]], coat: [1.04, 0], arms: r => rifle(r, [0.08, 0.0, 1], [-3.4, 38.6, 7.8], [-1, 0.05, -0.2], [0.7, -0.9, 0.1]) },
  wait: { hip: [0, 26.6, 0], lean: 9, twist: -6, look: [-7, 10], legs: [[3, 5.2, 3.4, 10], [-3, 5.2, -2.6, -18]], coat: [1.02, 0], arms: r => { const d = unit([0.05, 1, 0.05]), g = [-3.4, 33.4, 10.6], at = gunAt(r, g, d, { stock: 21, barrel: 21, bayonet: 10, tip: 0.36 }); r.arm(-1, g, d, [-0.9, -0.7, -0.1]); r.arm(1, at(6.6, 0), d, [0.9, -0.8, -0.1]); } },
  call: { hip: [0, 26.4, 0], lean: 8, twist: 26, look: [-4, -30], legs: [[3, 5.2, 7.4, 8], [-3, 6.4, -7, -20]], coat: [1.05, 1], arms: r => { r.head(limb([0, 2.1, 3.6], [0, 2.0, 5.6], 0.5), F.brass, 0.05); r.arm(1, [9.6, 27, 5], FRONT, [0.8, -0.8, -0.2]); } },
};
// an arm with the hand held open: s 1 left, -1 right; g the palm, `to` where the fingers point
function open(r, s, g, to, way) {
  const a = r.at([s * 6, 13.9, 0]), e = bend(a, g, 8.7, 8.8, way), w = mix(e, g, 0.82), t = unit(to), x = unit([t[2], 0, -t[0]]); r.add(plus(limb(a, e, 2.5, 2.1), folds(0.18, 1.3, s)), null, 0.7).add(plus(limb(e, w, 2.15, 1.7), folds(0.15, 1.1, s * 1.8)), null, 0.6).add(limb(mix(e, w, 0.8), mix(e, w, 0.98), 2.1, 2.2), null, 0.15).add(limb(w, g, 1.15, 1.35), F.flesh, 0.3);
  for (let k = 0; k < 4; k++) { const b = add(add(g, x, (k - 1.5) * 0.78), t, 0.5), l = 2.7 - 0.35 * abs(k - 1.4); r.add(limb(b, add(b, unit(add(t, x, (k - 1.5) * 0.10)), l), 0.46, 0.36), F.flesh, 0.12); } r.add(limb(add(g, x, s * -1.0), add(add(g, x, s * -2.1), t, 1.5), 0.52, 0.42), F.flesh, 0.15);
}
// The two who end the war: one down on his back with a hand up, the other bent over him with a hand out. HAND: where their fingertips are, in mm.
const POSED = {
  reach: { hip: [0, 20.6, -1.6], lean: -40, twist: 16, look: [-24, 4], legs: [[3.6, 5.2, 7.6, 8], [-3, 6.6, -9.6, -8]], coat: [1.12, 2.4], arms: r => { rifle1(r, [0.10, 1, 0.07], [9.6, 20.4, 9.4]); open(r, -1, HAND.reach[0], [0.05, -0.28, 1], [-0.9, -0.5, 0.1]); } },
  down: { hip: [0, 5.8, 0], lean: 46, twist: 12, look: [8, -6], legs: [[3.6, 5.2, 12.6, 14], [-3.4, 4.4, 20.4, -16]], coat: null, arms: r => { r.arm(-1, [-10.4, 3.4, -10.5], [0.2, 0, 1], [-1, 0.3, -0.5]); open(r, 1, HAND.down[0], [0.1, 0.42, 1], [1, -0.7, 0.1]); } },
};
const tips = (g, to) => [g, add(g, unit(to), 3.2)], HAND = { reach: tips([-2.6, 21.4, 23.2], [0.05, -0.28, 1]), down: tips([3.6, 21.0, 3.4], [0.1, 0.42, 1]) }, rifle1 = (r, d, g) => { d = unit(d); gunAt(r, g, d, { stock: 14, barrel: 20, bayonet: 10, tip: 0.36 }); r.arm(1, g, d, [1, -0.2, -0.5]); };
MEN.reach = POSED.reach;
export const REACH = HAND.reach[1], GRASP = HAND.down[1];
const rigOf = m => new Rig({ hip: m.hip, lean: m.lean, twist: m.twist, look: m.look });
const body = (name, face = features, arms = MEN[name].arms) => () => { const m = MEN[name], r = rigOf(m); coat(r, m.coat[0], m.coat[1], face !== features); if (face) { face(r); tin(r); } arms(r); if (!face) r.m.wear = 0.25; return r.m; };
const head = () => { const r = rigOf(MEN.wait); young(r, { eyes: false, mud: true }); tin(r, true); r.m.wear = 0.12; return r.m; }, friend = r => young(r, { tache: true });
export const EYE = (() => { const r = rigOf(MEN.wait); return EYES.map(e => r.at(e, r.H, r.neck)); })(), LOOK = MEN.wait.look.map(v => v * PI / 180);
const beside = r => { const d = unit([0.02, 1, 0.12]), g = [0.2, 22.0, 12.2], at = gunAt(r, g, d, { stock: 13, barrel: 13, bayonet: 13, tip: 0.42 }); r.arm(-1, g, d, [-0.9, -0.7, -0.1]); r.arm(1, at(5.4, 0), d, [0.9, -0.8, -0.1]); r.thin(limb(at(25, 0.3), at(29, 0.3), 0.44, 0.1), F.steel); };   // for his close-up: only the bayonet comes up beside his face
// The officer's right arm with his pistol. It turns at the shoulder, so it is made apart; the shoulder is where the body has it.
export const SHOULDER = rigOf(MEN.call).at([-6, 13.9, 0]);
function pistol() {
  const r = rigOf(MEN.call), g = r.at([-10.4, 29, 5]), d = unit([0, 0.86, 0.5]); r.arm(-1, g, d, [-1, 0.2, -0.3]);
  return r.thin(limb(add(g, d, 0.6), add(add(g, d, 1.6), [0, 0.9, 1.6]), 0.9), F.gun).thin(limb(add(add(g, d, 1.6), [0, 0.6, 0.6]), add(add(g, d, 3.2), [0, 3.4, 5.6]), 0.62), F.gun).m;
}
const casting = () => { const m = POSED.reach, r = rigOf(m); stand(r.m, 11.6, 11.6); r.legs(...m.legs, { cuff: true }); coat(r, m.coat[0], m.coat[1], true); young(r); tin(r); m.arms(r); return r.m; };
const slab = () => new Model().add((x, y, z) => { const k = hypot(x / 12.4, (z - 1) / 21), a = (k - 1) * 12.4 + max(0, y - 1.1) * 0.55, b = abs(y - 1.1) - 0.8; return max(a, b); }, null, 0);
const fallen = () => {   // his coat lies spread out under him
  const m = POSED.down, r = rigOf(m); r.legs(...m.legs, { cuff: true });
  r.add(plus(egg([0, 3.0, 2.2], [8.6, 2.4, 9.6]), folds(0.34, 0.5, 1.1)), null, 0.8); coat(r, 1.05, 0, true, false); friend(r); tin(r); m.arms(r); return r.m;
};
// Where a scarf sits on each of them: the foot of the neck and how the chest is turned there
export const NECK = Object.fromEntries(Object.entries({ ...MEN, ...POSED }).map(([k, m]) => [k, { at: rigOf(m).at([0, 16.5, 0.15]), yaw: -m.twist * PI / 180, pitch: -m.lean * PI / 180, roll: 0 }]));
// Legs in pieces. Each hangs from its joint at y = 20: hip to knee 12.2 mm, knee to ankle 11.2 mm.
export const JOINT = 20, THIGH = 12.2, SHIN = 11.2;
const thigh = () => new Model().add(plus(limb([0, 20, 0], [0, 7.8, 0], 3.5, 2.75), folds(0.14, 1.5, 0.55)), F.cloth, 0.5);
const shin = () => new Model().add(plus(limb([0, 20, 0], [0, 8.8, 0], 2.7, 1.95), folds(0.12, 1.5, 1)), F.boot, 0.35).add(limb([0, 18.6, 0], [0, 17.6, 0], 2.95), F.boot, 0.2);
const boot = () => new Model().add(limb([0, 18.5, -0.7], [0, 18, 4.4], 1.75, 1.45), F.boot, 0.7).add(brick([0, 17.4, 1.6], [1.5, 0.55, 3.9], 0.4), F.boot, 0.3).add(limb([0, 20.6, 0], [0, 19, 0], 1.95), F.boot, 0.5);
const base = () => { const m = new Model(); stand(m, 11.6, 11.6); return m; };

// ------------------------------------------------------------------ props
function bean(seed) { const R = random(seed), m = new Model([-20, 20], 20), a = 9 + R() * 1.6, b = 4.5 + R() * 0.6, c = 3.5 + R() * 0.5, bent = 0.030 + R() * 0.018; return m.add((x, y, z) => (egg([0, 4, 0], [a, c, b])(x, y, z - bent * x * x + 0.8) + (abs(x) < 3 ? 0.35 * (1 - (x / 3) ** 2) * exp(-(((z + b * 0.9) / 1.6) ** 2)) : 0)) * 0.85, { col: ['#a5825a', '#8a6a48', '#77563a'][seed % 3], rough: 0.42 }, 0); }
const clod = seed => { const R = random(seed), m = new Model([-14, 14], 14), a = [0, 1, 2].map(() => 3 + R() * 2.4), n = [R() * 6, R() * 6]; return m.add(plus(egg([0, 0, 0], a), (x, y, z) => 0.7 * sin(x * 0.9 + n[0]) * sin(y * 1.1 + n[1]) * sin(z * 0.8 + n[0])), { col: '#6d5140', rough: 0.5 }, 0); };
const jack = k => { const M = metal('#a9adb2', { rough: 0.32 }), arms = [[0.78, 0.62, 0.05], [-0.62, 0.62, 0.48], [-0.16, 0.62, -0.77]].map(unit); arms.forEach((d, i) => { for (const s of [1, -1]) { const e = d.map(v => v * 19 * s); k.rod([0, 13.2, 0], [e[0], 13.2 + e[1], e[2]], 2.1, M, { r1: 1.3, n: 14 }); if (i < 2) k.ball([e[0], 13.2 + e[1], e[2]], 3.1, M); else k.rod([e[0] * 0.98, 13.2 + e[1] * 0.98, e[2] * 0.98], [e[0] * 1.12, 13.2 + e[1] * 1.12, e[2] * 1.12], 1.3, M, { r1: 0.2, n: 12 }); } }); k.ball([0, 13.2, 0], 3, M); };
const match = (seed, L, burnt) => k => {   // a used match: pale below, charred and curling above
  const R = random(seed), n = 11; let p = [0, -6, 0], d = unit([(R() - 0.5) * 0.12, 1, (R() - 0.5) * 0.12]);
  for (let i = 0; i < n; i++) { const u = i / n, b = u > 1 - burnt, col = b ? (u > 0.9 ? '#0d0b0b' : '#1a1614') : u > 1 - burnt - 0.12 ? '#5a3b22' : '#dcc096', q = add(p, d, L / n), thin = b ? 1.32 - (u - 1 + burnt) * 0.5 : 1.42; k.rod(p, add(q, d, 0.25), thin, wood(col, { rough: b ? 0.85 : 0.6 }), { n: 4, r1: b ? thin - 0.04 : thin }); p = q; if (b) d = unit(add(d, [(R() - 0.4) * 0.35, 0, (R() - 0.5) * 0.35])); }
  k.ball(p, 1.9, wood('#0c0a0a', { rough: 0.95 }), { tall: 1.35 });
};
const twig = (seed, L) => k => {
  const R = random(seed), bark = u => wood(u > 0.6 ? '#6a4d33' : '#4b3525', { rough: 0.8 });
  const grow = (p, d, len, r, dep) => { const n = dep === 0 ? 9 : 5; for (let i = 0; i < n; i++) { const q = add(p, d, len / n), r1 = r * (1 - 0.72 / n); k.rod(p, add(q, d, 0.4), r, bark(dep / 3), { r1, n: dep > 1 ? 5 : 9 }); if (dep < 3 && i > (dep ? 0 : 2) && R() < 0.8) { const a = R() * 6.28, side = unit([cos(a), 0.55 + R() * 0.5, sin(a)]); grow(q, unit(add(d, side, 1.1)), len * (0.34 + R() * 0.26) * (1 - i / n * 0.4), r1 * 0.62, dep + 1); } p = q; r = r1; d = unit(add(d, [(R() - 0.5) * 0.45, 0.06, (R() - 0.5) * 0.45])); } };
  grow([0, -8, 0], [0.04, 1, 0.02], L, 5.2, 0);
};
const wire = seed => k => { const R = random(seed), M = metal('#7d8186', { rough: 0.4 }), L = 96, n = [150, 100, 64][k.fine]; let last = null; for (let i = 0; i <= n; i++) { const u = i / n, a = u * PI * 2 * 7.3 + seed, rr = 8.4 + sin(u * 46.5 + seed) * 1.6, p = [(u - 0.5) * L + sin(a * 0.5) * 1.5, 8.6 + sin(a) * rr, cos(a) * rr * 0.95]; if (last) k.rod(last, p, 0.36, M, { n: k.fine ? 3 : 5, bevel: 0 }); if (i % 5 === 2 && k.fine < 2) { const q = [R() - 0.5, R() - 0.5, R() - 0.5].map(v => v * 3.4); k.rod(add(p, q, -0.6), add(p, q, 0.6), 0.24, M, { n: 4, r1: 0.06, bevel: 0 }); } last = p; } };
const lolly = k => { const o = []; for (let i = 0; i <= 12; i++) { const a = -PI / 2 + PI * i / 12; o.push([50 + cos(a) * 5, sin(a) * 5]); } for (let i = 0; i <= 12; i++) { const a = PI / 2 + PI * i / 12; o.push([-50 + cos(a) * 5, sin(a) * 5]); } k.at([0, 1, 0], [90, 0, 0], q => q.prism(o, -1, 1, wood('#d9ba88'), { bevel: 0.45 })); k.at([0, 1, 0], [90, 0, 0], q => q.prism(o.filter(p => p[0] > 26).concat([[26, -5], [26, 5]]).map(([x, y]) => [x * 1.002, y * 1.01]), -1.03, 1.03, wood('#c96a5a'), { bevel: 0.4 })); };
const PLAIN = own(painted('#ffffff'));
const BLOCK = {
  box: k => k.box([0, 0, 0], [38, 38, 38], PLAIN, { bevel: 1.4 }), tall: k => k.box([0, 0, 0], [30, 76, 30], PLAIN, { bevel: 1.4 }), plank: k => k.box([0, 0, 0], [114, 18, 34], own(wood('#ffffff')), { bevel: 1.2 }), roof: k => k.roof([0, 0, 0], [40, 26, 40], PLAIN, { bevel: 1.4 }), drum: k => k.cyl([0, 0, 0], 16, 76, PLAIN, { bevel: 1.4 }),
  arch: k => { const o = [[-38, 0], [-20, 0]]; for (let i = 0; i <= 14; i++) { const a = PI - PI * i / 14; o.push([cos(a) * 20, 14 + sin(a) * 20]); } o.push([20, 0], [38, 0], [38, 50], [-38, 50]); k.prism(o, -15, 15, PLAIN, { bevel: 1.2 }); },
};
function under(k) {   // the hero's stand seen from below: a rim, and the maker's name standing up out of the plastic
  const P = own(plastic('#ffffff', { rough: 0.3 })), edge = (r, i, n) => { const a = i / n * PI * 2, c = cos(a), s = sin(a), e = 2 / 2.6; return [Math.sign(c) * abs(c) ** e * r, Math.sign(s) * abs(s) ** e * r]; };
  k.at([0, 0, 0], [90, 0, 0], q => q.prism(Array.from({ length: 48 }, (_, i) => edge(11.5, i, 48)), -0.55, 0.2, P, { bevel: 0.25 }));
  const w = 2.62, gap = 0.64, T = 6 * w + 5 * gap, s = w / 5; [...'WARBOX'].forEach((ch, n) => { const x0 = -T / 2 + n * (w + gap); for (const [a, b, c, d] of LETTER[ch]) { const p = [x0 + a * s, -0.75, (b - 3.5) * s * 1.35], q = [x0 + c * s, -0.75, (d - 3.5) * s * 1.35]; k.rod(p, q, 0.44, P, { n: 10 }).ball(p, 0.44, P).ball(q, 0.44, P); } });
  for (let i = 0; i < 60; i++) { const a = edge(10.9, i, 60), b = edge(10.9, i + 1, 60); k.rod([a[0], -0.75, a[1]], [b[0], -0.75, b[1]], 0.42, P, { n: 7, bevel: 0 }); }
  k.lathe([0, -0.95, -5.6], [[0, 0], [1.7, 0], [1.7, 0.6], [0, 0.6]], P, { n: 40, bevel: 0.2 }).lathe([0, -0.95, 5.8], [[1.4, 0], [1.9, 0], [1.9, 0.6], [1.4, 0.6]], P, { n: 40, bevel: 0.2 });
}
// the tank from below: plates and rivets, hatches, drain plugs, axles, tow hooks and a length of chain
function belly(k) {
  const P = own(plastic('#ffffff', { rough: 0.36 })), D = plastic('#1b1d1f', { rough: 0.5 }), S = metal('#8d9298', { rough: 0.35 }), dot = (x, z, y = 3.5) => k.ball([x, y, z], 0.32, P, { n: 7 });
  for (const [z, l] of [[-15.6, 8.6], [-6.4, 8.8], [2.8, 8.6], [12, 8.8]]) { k.box([0, 3.3, z], [12.2, 0.8, l], P, { bevel: 0.25 }); for (const x of [-5.4, 5.4]) for (let i = 0; i < 5; i++) dot(x, z - l / 2 + 0.9 + i * (l - 1.8) / 4, 3.25); for (const e of [-1, 1]) for (let i = 1; i < 5; i++) dot(-5.4 + i * 2.16, z + e * (l / 2 - 0.9), 3.25); }
  k.cyl([0, 2.75, 2.8], 2.7, 0.7, P, { bevel: 0.2 }).cyl([0, 2.45, 2.8], 1.1, 0.4, D); for (let i = 0; i < 8; i++) { const a = i * PI / 4; k.ball([cos(a) * 2.1, 2.8, 2.8 + sin(a) * 2.1], 0.28, S, { n: 6 }); } k.box([0, 2.85, -15.6], [6.4, 0.6, 4.4], P, { bevel: 0.2 }).box([0, 2.5, -15.6], [4.6, 0.4, 0.5], D);
  for (let i = 0; i < 6; i++) k.rod([-7.6, 4.1, -15 + i * 6], [7.6, 4.1, -15 + i * 6], 0.9, D, { n: 8 }); k.rod([-3.4, 3, -19.6], [-3.4, 3, 10.4], 0.62, D, { n: 8 }).rod([-3.4, 3, 10.4], [-5.6, 3.4, 13.4], 0.62, D, { n: 8 });
  for (const s of [-1, 1]) { k.rod([s * 3.9, 6.4, 19.8], [s * 3.9, 5.2, 23.2], 0.75, S, { n: 9 }).rod([s * 3.9, 5.2, 23.2], [s * 3.9, 7.4, 24.2], 0.7, S, { n: 9 }); for (let i = 0; i < 4; i++) dot(s * (1.6 + i * 1.35), 19 + 0.3, 5.0); }
  for (let i = 0; i <= 12; i++) { const u = i / 12, x = -3.9 + 7.8 * u, y = 6.2 - 3.6 * (1 - (2 * u - 1) ** 2), z = 23.6, a = i % 2; k.rod([x - 0.42, y + (a ? 0.22 : 0), z + (a ? 0 : 0.22)], [x + 0.42, y - (a ? 0.22 : 0), z - (a ? 0 : 0.22)], 0.3, S, { n: 6 }); }
}
// A strip of red felt, tied on. The wrap goes round his neck; the ends are made of short lengths, so that they can fly.
const FELT = cloth('#a5150d'), wrap = k => { for (const [y, r, t, a] of [[0.1, 3.5, 1.05, 0.10], [1.25, 3.15, 0.95, -0.14]]) { const p = []; for (let i = 0; i <= 26; i++) { const u = i / 26 * PI * 2; p.push([cos(u) * r, y + a * r * sin(u + 0.6), sin(u) * r * 1.02 + 0.1]); } k.line(p, t, FELT, { n: 9, bevel: 0 }); } k.ball([-2.1, 0.5, -3.3], 1.45, FELT, { tall: 1.1 }).rod([-3.2, 0.2, -3.1], [-1.0, 0.9, -3.9], 1.2, FELT, { n: 9 }); };
const tail = k => k.box([0, -0.25, 2.5], [3.0, 0.5, 5.6], FELT, { bevel: 0.2 }), fringe = k => { k.box([0, -0.25, 1.9], [3.0, 0.5, 4.2], FELT, { bevel: 0.2 }); for (let i = 0; i < 6; i++) k.rod([-1.25 + i * 0.5, 0, 3.6], [-1.3 + i * 0.52, -0.1 + (i % 2) * 0.2, 5.4], 0.19, FELT, { n: 5, bevel: 0 }); };
const lid = () => { const r = new Rig({ hip: [0, -18, -0.2] }); tin(r); r.m.wear = 0.5; return r.m; };   // a helmet nobody is wearing
// the searchlight: a pocket torch. Its glass is at the front, 74 mm from the middle
const torch = k => k.at([0, 0, 0], [90, 0, 0], q => { const Z = metal('#aeb3b8', { rough: 0.26 }), B = painted('#1f2a33', { rough: 0.3 }), o = { n: 48, bevel: 0.5 }; q.lathe([0, -80, 0], [[0, 0], [15, 0], [17.5, 3], [17.5, 12], [0, 12]], Z, o).lathe([0, -68, 0], [[17, 0], [17, 96], [0, 96]], B, o); for (let i = 0; i < 9; i++) q.lathe([0, -58 + i * 6, 0], [[17, 0], [17.9, 0.8], [17.9, 2.2], [17, 3]], B, { n: 40, bevel: 0.2 });
  q.lathe([0, 26, 0], [[17, 0], [19, 2], [24.5, 28], [26, 34], [26, 48], [23, 48], [22, 42], [8, 30], [0, 30]], Z, o).lathe([0, 66, 0], [[0, 0], [22.4, 0], [22.4, 1.6], [0, 1.6]], lit('#ffe9b8'), { n: 40, bevel: 0 }).box([0, -14, 18], [9, 22, 4], Z, { bevel: 1 }).box([0, -4, 20.5], [6, 8, 3], painted('#b3261b'), { bevel: 0.8 }); });
const thread = k => k.rod([0, 0, 0], [0, 1000, 0], 0.22, print('#efe8d8'), { n: 5, bevel: 0 });
// points of light: a tracer drawn out along its path, and a spark
const tracer = k => k.rod([0, 0, -30], [0, 0, 30], 0.12, print('#ffffff'), { n: 6, r1: 0.5, bevel: 0 }), spark = k => k.ball([0, 0, 0], 0.6, print('#ffffff'), { n: 5 }), pane = k => k.box([0, 0, -18.6], [1490, 1290, 0.4], print('#ffffff'), { bevel: 0 });
// the bomb that falls at the camera, turned on a lathe: brass fuse, red nose, yellow band, four fins in a ring
const fire = k => { const R = random(12), W = print('#ffffff'); k.ball([0, 0, 1.5], 1.9, W, { n: 14 }); for (let i = 0; i < 15; i++) { const a = i * 2.4, w = 0.15 + 0.85 * (i / 15) ** 0.8, l = (15 - 9 * w) * (0.7 + 0.6 * R()); k.rod([cos(a) * w, sin(a) * w, 0.6], [cos(a) * w * l * 0.8, sin(a) * w * l * 0.8, l], 1.5 - 0.6 * w, W, { n: 7, r1: 0.05, bevel: 0 }); } };
const bomb = k => { const S = metal('#3d4245', { rough: 0.34 }), Y = painted('#8f2a1b', { rough: 0.42 }), F = metal('#8a8d90', { rough: 0.32 }), o = { n: 56, bevel: 0.1 }; k.at([0, 0, 0], [90, 0, 0], k => {
  k.lathe([0, 0, 0], [[0.01, -9.5], [1.1, -9.5], [1.5, -7.5], [2.7, -3.6], [3.8, 0], [4.2, 3], [4.1, 5.8]], S, o).lathe([0, 5.8, 0], [[4.1, 0], [3.7, 2.2], [2.9, 4.1], [1.5, 5.6], [0.01, 5.9]], metal('#33393c', { rough: 0.30 }), o).lathe([0, 2.6, 0], [[4.0, 0], [4.36, 0], [4.36, 1.3], [4.0, 1.3]], Y, o);
  k.lathe([0, 11.1, 0], [[0, 0], [1.25, 0], [1.25, 0.9], [0.8, 1.2], [0.7, 2.0], [0.01, 2.2]], metal('#c79a4a', { rough: 0.25 }), { n: 32 }).lathe([0, -12.4, 0], [[4.0, 0], [4.3, 0], [4.3, 3.4], [4.0, 3.4]], F, o); });
  for (let i = 0; i < 4; i++) k.at([0, 0, 0], [0, 0, i * 90 + 45], k => k.box([0, 1.0, -9.2], [0.42, 3.2, 6.2], F, { bevel: 0.1 })); };

// ------------------------------------------------------------------ the list
const sculpt = (kind, model, ...grains) => ({ kind, grains, levels: grains.length, make: l => meshing(model(), grains[l]) }), kit = f => ({ kind: 'KIT', levels: 3, make: l => { const k = new Kit(l); f(k); return k.done(); } });
export const FILM = {
  hero: sculpt('PLASTIC', casting, 0.34, 0.55, 1, 2), face: sculpt('PLASTIC', body('wait', null, beside), 0.45, 0.5, 1.2, 2), head: sculpt('PLASTIC', head, 0.17, 0.24, 0.4, 0.8), eye: kit(eye), lids: sculpt('PLASTIC', () => { const r = rigOf(MEN.wait); lids(r); return r.m; }, 0.2, 0.28, 0.4),
  arm: sculpt('PLASTIC', pistol, 0.45, 0.8, 1.5), thigh: sculpt('PLASTIC', thigh, 0.55, 0.9, 1.8), shin: sculpt('PLASTIC', shin, 0.55, 0.9, 1.8), boot: sculpt('PLASTIC', boot, 0.55, 0.9, 1.8), base: sculpt('PLASTIC', base, 0.55, 0.95, 1.9),
  'body.hero': sculpt('PLASTIC', body('run', young), 0.42, 0.7, 1.3, 2.4), 'body.mate': sculpt('PLASTIC', body('run2', friend), 0.42, 0.7, 1.3, 2.4), 'body.pal': sculpt('PLASTIC', body('wait', friend, r => { const d = unit([0.16, 1, -0.10]), g = [6.9, 30.5, 8.6]; gunAt(r, g, d, { stock: 20, barrel: 20, bayonet: 10, tip: 0.36 }); r.arm(1, g, d, [0.9, -0.8, -0.3]); r.arm(-1, [-4.6, 24.6, 10.2], [1, 0.1, 0.3], [-0.9, -0.6, -0.2]); }), 0.40, 0.65, 1.3, 2.4), mate: sculpt('PLASTIC', fallen, 0.34, 0.55, 1, 2), slab: sculpt('PLASTIC', slab, 0.6, 0.9, 1.3), lid: sculpt('PLASTIC', lid, 0.4, 0.8, 1.6), scarf: kit(wrap), tail: kit(tail), fringe: kit(fringe), torch: kit(torch), under: kit(under), belly: kit(belly), thread: kit(thread), 'spark.line': kit(tracer), 'spark.dot': kit(spark), 'spark.fire': kit(fire), 'spark.pane': kit(pane), bomb: kit(bomb), flood: kit(k => k.lathe([0, 0, 0], [[0, 0], [170, 0], [170, 0.2], [0, 0.2]], plastic('#060a0f', { rough: 0.05, coat: 1 }), { n: 64, bevel: 0 })), jack: kit(jack), lolly: kit(lolly), clay: { kind: 'CLAY', levels: 3, make: l => clay([0.05, 0.075, 0.12][l]) },
};
for (const name in MEN) FILM['body.' + name] = sculpt('PLASTIC', body(name, name === 'reach' ? young : undefined), 0.5, 0.8, 1.4, 2.4);
for (let i = 0; i < 3; i++) { FILM['bean.' + i] = sculpt('THING', () => bean(i), 0.6, 1.1, 2); FILM['clod.' + i] = sculpt('THING', () => clod(i + 5), 0.6, 1.1, 2); FILM['wire.' + i] = kit(wire(i + 1)); FILM['twig.' + i] = { kind: 'KIT', levels: 2, make: l => { const k = new Kit(l + 1); twig(i * 7 + 3, 130 + i * 30)(k); return k.done(); } }; }
for (let i = 0; i < 4; i++) FILM['match.' + i] = kit(match(i + 2, 40 + i * 5, 0.35 + i * 0.1));
for (const b in BLOCK) FILM['block.' + b] = kit(BLOCK[b]);
for (const r in ROOM) FILM['room.' + r] = kit(ROOM[r]);
// clear plastic, wire and thread let the light through
export const SHEER = new Set(['bit.flash', 'bit.blast', 'bit.flame', 'film.thread', 'film.spark.line', 'film.spark.dot', 'film.spark.fire', 'film.spark.pane', 'film.room.jar', 'film.room.lamp', 'film.room.frame']);
export const GREEN = [0.055, 0.150, 0.045], TAN = [0.40, 0.255, 0.105];
