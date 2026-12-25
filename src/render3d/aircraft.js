// Planes that hang on threads over the board: biplanes of painted wood, matchsticks and tin for the Industrial Age, and
// jets out of a plastic model kit for the Modern one. In mm, nose towards +z, standing on their wheels.
import { cast, clear, metal, own, painted, plastic, print, rubber, wood } from './kit.js';

const { sin, cos, PI } = Math;
const MATCH = wood('#dcb980'), BEECH = wood('#c08a52'), CREAM = painted('#eadfc4'), RED = painted('#b23a2c'), LEATHER = painted('#5c3a22'), SKIN = painted('#d9a878'), DARKHOLE = rubber('#201c1a');
const TIN = metal('#b9bcc0'), BRASS = metal('#c79a48'), STEEL = metal('#83868c', { rough: 0.4 }), IRON = cast('#33353a'), GLASS = clear('#bcd6dc'), SMOKED = clear('#4d6472');
const OWN = own(painted('#ffffff')), OWNDARK = own(painted('#ffffff'), '#a4a4a4'), OWNPLASTIC = own(plastic('#ffffff')), OWNDEEP = own(plastic('#ffffff'), '#9c9c9c');
const PALE = plastic('#cfd1cd'), GREY = plastic('#8d9297'), DARK = plastic('#3f4348'), WHITE = plastic('#ece8dd'), DECAL = print('#f3ecd9'), DECALRED = print('#c8402f'), DECALBLUE = own(print('#ffffff'), '#8a8a8a');

// where the two threads are tied on: [left, up, forward], and the height it turns about
export const WINGS = {
  fighter: [null, null, { eye: [13.5, 17.2, 2.4], mid: 9, span: 44 }, { eye: [8.5, 12.4, -7], mid: 8, span: 36 }],
  bomber: [null, null, { eye: [18, 21.6, 2], mid: 11, span: 58 }, { eye: [14, 15.4, -5], mid: 10, span: 58 }],
};

// a flat piece cut to an outline of [left, forward] points, lying at height y
const flat = (k, pts, y, thick, paint, o) => k.at([0, y + thick / 2, 0], [90, 0, 0], k => k.prism(pts, -thick / 2, thick / 2, paint, o));
// a wing with rounded tips from one side to the other
function wing(span, chord, z, n = 5, sweep = 0) {
  const a = [], w = span / 2 - chord * 0.42, r = chord / 2;
  for (let i = 0; i <= n; i++) { const t = -PI / 2 + i / n * PI; a.push([w + cos(t) * chord * 0.42, z - sweep + sin(t) * r]); }
  if (sweep) a.push([0, z + r]);
  for (let i = 0; i <= n; i++) { const t = PI / 2 + i / n * PI; a.push([-w + cos(t) * chord * 0.42, z - sweep + sin(t) * r]); }
  if (sweep) a.push([0, z - r]);
  return a;
}
// a turned body lying along the plane: [radius, forward] from the tail to the nose
const body = (k, y, prof, paint, o = {}) => k.at([o.x || 0, y, 0], [90, 0, 0], k => k.lathe([0, 0, 0], prof, paint, o));
// the round paper stickers on the wings
function roundel(k, x, y, z, r) {
  if (k.fine === 2) { k.cyl([x, y, z], r, 0.15, DECAL, { n: 8, bevel: 0 }); return; }
  k.cyl([x, y, z], r, 0.14, DECAL, { n: 20, bevel: 0 }).cyl([x, y + 0.14, z], r * 0.68, 0.1, DECALBLUE, { n: 18, bevel: 0 }).cyl([x, y + 0.24, z], r * 0.32, 0.1, DECALRED, { n: 14, bevel: 0 });
}
const eye = (k, [x, y, z]) => { if (k.fine < 2) for (const s of [1, -1]) k.at([s * x, y - 0.9, z], [90, 0, 0], k => k.lathe([0, 0, 0], [[0.5, -0.25], [0.95, 0], [0.5, 0.25], [0.5, -0.25]], BRASS, { n: 10 })); };
const prop = (k, at, r, paint = BEECH) => k.part('prop', at, k => {
  for (const s of [0, 180]) k.at([0, 0, 0], [0, 0, s], k => k.at([0, r * 0.52, 0], [0, 24, 0], k => k.box([0, -r * 0.48, 0], [r * 0.24, r * 0.96, 0.8], paint, { bevel: 0.3 }).box([0, r * 0.32, 0.05], [r * 0.25, r * 0.17, 0.86], RED, { bevel: 0.2 })));
  k.at([0, 0, -0.6], [90, 0, 0], k => k.lathe([0, 0, 0], [[0, 0], [1.5, 0], [1.4, 1.2], [0.7, 2.4], [0.01, 2.7]], BRASS, { n: 12 }));
});
const gear = (k, x, r, z, y0, tyre = rubber('#2b2826')) => { for (const s of [1, -1]) { k.at([s * x, r, z], [0, 0, s < 0 ? 180 : 0], k => k.wheel(r, r * 0.62, { tyre, hub: TIN })); if (k.fine < 2) { k.rod([s * x * 0.86, r, z], [s * x * 0.42, y0, z + 1.6], 0.42, STEEL, { n: 5 }).rod([s * x * 0.86, r, z], [s * x * 0.42, y0, z - 2], 0.42, STEEL, { n: 5 }); } } if (k.fine < 2) k.rod([-x, r, z], [x, r, z], 0.4, STEEL, { n: 5 }); };
const pilot = (k, y, z, r = 2) => { k.ball([0, y, z], r, LEATHER); if (k.fine < 2) k.ball([0, y - 0.1, z + r * 0.42], r * 0.76, SKIN).box([0, y + 0.1, z + r * 1.1], [r * 1.5, r * 0.5, 0.5], TIN, { bevel: 0.15 }); };
const wires = (k, list) => { if (k.fine === 0) for (const [a, b] of list) k.rod(a, b, 0.14, STEEL, { n: 4, bevel: 0 }); };

const FIGHTERS = [null, null, k => {   // a biplane, turned and carved from wood
  body(k, 9, [[0, -19], [1.1, -19], [2.4, -10], [4, 0], [4.4, 6], [4.4, 8.6]], OWN); body(k, 9, [[0, 8.4], [4.9, 8.4], [5.1, 10], [4.9, 12.4], [3.6, 13.2], [0, 13.2]], TIN); if (k.fine < 2) for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; k.ball([cos(a) * 2.9, 9 + sin(a) * 2.9, 13], 0.95, IRON); }
  prop(k, [0, 9, 14.2], 8.4);
  flat(k, wing(44, 10.4, 3), 15.6, 1.5, OWN, { bevel: 0.45 }); flat(k, wing(38, 9, 0.6), 5.6, 1.4, OWN, { bevel: 0.45 });
  for (const s of [1, -1]) { flat(k, [[s * 8.6, -1.9], [s * 11, -1.9], [s * 11, 7.9], [s * 8.6, 7.9]], 17.06, 0.16, DECAL, { bevel: 0 }); roundel(k, s * 16, 17.1, 3, 3.5); for (const z of [-1.6, 4.4]) k.rod([s * 14, 6.8, z - 0.8], [s * 14, 15.8, z + 0.8], 0.7, MATCH, { n: 5 }).rod([s * 3, 11.4, z + 0.5], [s * 5.4, 15.8, z + 1], 0.55, MATCH, { n: 5 }); }
  wires(k, [1, -1].flatMap(s => [[[s * 14, 7, -2], [s * 5, 15.6, 0]], [[s * 14, 15.6, 5], [s * 4, 7, 4]], [[s * 14, 7, 4], [s * 5, 15.6, 5]]]));
  flat(k, wing(17, 6.4, -16), 9.6, 1.1, OWN, { bevel: 0.35 }); k.at([0, 10, 0], [0, 90, 0], k => k.prism([[19.6, 0], [12.4, 0], [14.6, 6], [17.4, 7.4], [19.8, 6]], -0.55, 0.55, OWNDARK, { bevel: 0.3 })); if (k.fine < 2) k.at([0, 10, 0], [0, 90, 0], k => k.prism([[19.7, 0.4], [18, 0.4], [18.3, 6.9], [19.9, 5.9]], -0.66, 0.66, DECAL, { bevel: 0 }));
  k.at([0, 12.6, -2.6], [-6, 0, 0], k => k.cyl([0, 0, 0], 2.5, 0.8, DARKHOLE, { n: 14 })); pilot(k, 14.2, -2.8, 1.9); if (k.fine < 2) k.box([0, 13, 0.9], [4, 2.2, 0.35], GLASS, { rx: -24, bevel: 0.1 }).rod([1.3, 13.4, 2], [1.3, 13.4, 9.4], 0.5, IRON, { n: 6 }).rod([-1.3, 13.4, 2], [-1.3, 13.4, 9.4], 0.5, IRON, { n: 6 });
  gear(k, 6.2, 3, 5.4, 6); k.rod([0, 8.2, -17], [0, 5.4, -19], 0.55, STEEL, { n: 5 }); eye(k, WINGS.fighter[2].eye);
}, k => {   // a delta jet from a plastic kit
  body(k, 8, [[0, -20], [2.6, -20], [3.3, -17], [3.9, -4], [3.7, 6], [2.5, 15], [1, 22], [0.01, 26]], OWNPLASTIC, { oval: 0.92 }); body(k, 8, [[1.9, -21.6], [2.9, -21.4], [2.7, -18.6], [1.9, -18.6], [1.9, -21.6]], DARK); body(k, 8, [[0, -20.4], [1.9, -20.4]], IRON);
  body(k, 8, [[1.02, 21.9], [0.62, 23.7], [0.01, 26.1]], DARK);
  flat(k, [[0, 9], [3.6, 7], [18, -13], [18, -17], [3, -16], [0, -16], [-3, -16], [-18, -17], [-18, -13], [-3.6, 7]], 6.9, 1.2, OWNPLASTIC, { bevel: 0.4 }); for (const s of [1, -1]) {
    k.box([s * 4.2, 5.6, 3], [3, 4.8, 13], GREY, { bevel: 0.6 }).box([s * 4.2, 6.2, 9.4], [2, 3.4, 0.6], DARKHOLE, { bevel: 0.1 }); k.at([s * 4.4, 9.6, 0], [0, 90, s * -14], k => k.prism([[20, 0], [10, 0], [15.6, 9.4], [20, 9.4]], -0.45, 0.45, OWNDEEP, { bevel: 0.25 }));
    k.rod([s * 18.4, 7.5, -20], [s * 18.4, 7.5, -8], 0.95, WHITE, { n: 8 }).rod([s * 18.4, 7.5, -8], [s * 18.4, 7.5, -5], 0.95, DECALRED, { r1: 0.1, n: 8 }); roundel(k, s * 11, 8.12, -10.6, 3.1); flat(k, [[s * 5.4, -14.8], [s * 7, -14.8], [s * 7, 0.4], [s * 5.4, 2.6]], 8.1, 0.14, DECAL, { bevel: 0 });
  }
  k.at([0, 10.6, 7.4], [6, 0, 0], k => { k.ball([0, 0, 0], 2.5, DARK, { tall: 0.7 }); k.at([0, 0.2, 0], [90, 0, 0], k => k.lathe([0, 0, 0], [[0.01, -5.4], [1.6, -3.4], [2.5, 0], [2, 3.4], [0.01, 6]], SMOKED, { oval: 1.05, n: k.fine === 2 ? 7 : 16 })); });
  for (const s of [1, -1]) k.at([s * 6, 1.7, -8], [0, 0, 0], k => k.wheel(1.7, 1.3)).rod([s * 6, 1.8, -8], [s * 5, 6.8, -8], 0.55, STEEL, { n: 5 }); k.at([0, 1.5, 11], k => k.wheel(1.5, 1.2)).rod([0, 1.6, 11], [0, 6, 11], 0.5, STEEL, { n: 5 }); eye(k, WINGS.fighter[3].eye);
}];

const bombs = (k, list) => { for (const [x, y, z] of list) k.rod([x, y, z - 3], [x, y, z + 2], 1.15, IRON, { n: 8 }).ball([x, y, z + 2], 1.15, DECALRED); };
const BOMBERS = [null, null, k => {   // a big biplane with two engines hung between the wings
  body(k, 11, [[0, -25], [1.6, -25], [2.8, -14], [4.6, -2], [5.2, 8], [5, 15], [3.4, 19], [0.01, 20.6]], CREAM, { oval: 1.06 }); body(k, 11, [[2.1, -18.6], [3, -12.6], [3.15, -12.6], [2.2, -18.6]], OWN);
  flat(k, wing(58, 13, 2, 6), 20, 1.7, OWN, { bevel: 0.5 }); flat(k, wing(52, 12, 0.6, 6), 7, 1.7, OWN, { bevel: 0.5 });
  for (const s of [1, -1]) {
    body(k, 13.6, [[0, -5.6], [1.4, -5.4], [2.9, 1], [2.9, 6.4]], OWNDARK, { x: s * 12 }); body(k, 13.6, [[0, 6.2], [3.3, 6.2], [3.4, 7.6], [3.1, 9.6], [0, 9.8]], TIN, { x: s * 12 }); prop(k, [s * 12, 13.6, 10.8], 7);
    for (const x of [6.2, 12, 23]) for (const z of [-2.2, 4.6]) k.rod([s * x, 8.4, z - 0.8], [s * x, 20.2, z + 0.4], 0.75, MATCH, { n: 5 }); roundel(k, s * 22.4, 21.72, 2, 4.4); flat(k, [[s * 13.8, -4.2], [s * 16.4, -4.2], [s * 16.4, 8.2], [s * 13.8, 8.2]], 21.66, 0.16, DECAL, { bevel: 0 });
    k.at([s * 8.6, 12, 0], [0, 90, 0], k => k.prism([[26, -2], [18.6, -2], [20, 5.4], [23, 7], [26, 5.6]], -0.6, 0.6, OWN, { bevel: 0.35 }));
  }
  wires(k, [1, -1].flatMap(s => [[[s * 23, 8.6, -2], [s * 12, 20, 0]], [[s * 23, 20, 4], [s * 12, 8.6, 4]], [[s * 12, 8.6, -2], [s * 6, 20, -1]]]));
  flat(k, wing(20, 7.6, -22), 12, 1.2, OWN, { bevel: 0.4 }); k.cyl([0, 15.6, 13.6], 2.6, 1, DARKHOLE, { n: 14 }); pilot(k, 17.6, 13.4, 2); k.cyl([0, 15.9, 3], 2.6, 1, DARKHOLE, { n: 14 }); pilot(k, 17.9, 2.8, 2); if (k.fine < 2) k.rod([0, 18, 15.6], [0, 19.4, 21], 0.45, IRON, { n: 6 });
  bombs(k, [[2.4, 4.6, 1], [-2.4, 4.6, 1], [0, 4.4, -4]]); gear(k, 11, 3.6, 4.6, 8); k.rod([0, 9.4, -22], [0, 6, -24.4], 0.6, STEEL, { n: 5 }); eye(k, WINGS.bomber[2].eye);
}, k => {   // a swept-wing jet with paired engines under each wing
  body(k, 10, [[0, -28], [1, -28], [2.6, -20], [4.2, -8], [4.4, 14], [3.8, 21], [2, 26], [0.01, 28]], PALE); body(k, 10, [[2.3, 25.3], [1.2, 27.2], [0.01, 28.1]], DARK); body(k, 10, [[4.36, 9], [4.5, 9], [4.5, 12], [4.36, 12]], OWN);
  for (const s of [1, -1]) {
    k.at([s * 3, 11.4, 0], [0, 0, s * 3], k => flat(k, [[0, 11], [s * 26, -10], [s * 26, -14.4], [s * 6, -4.6], [0, -4]], 0, 1.6, OWNPLASTIC, { bevel: 0.45 })); for (const [x, z] of [[11, 3.6], [18, -2]]) body(k, 7.6, [[1.4, -4.4], [2.1, -3.6], [2.4, 2], [2.1, 4], [1.6, 3.8], [1.4, -4.4]], GREY, { x: s * x }), k.at([0, 0, 0], k => k.box([s * x, 9.2, z - 2], [1, 2.4, 6], GREY, { bevel: 0.2 }));
    k.at([s * 21, 13.9, -8.2], [0, 0, s * 3], k => roundel(k, 0, 0, 0, 3.2)); flat(k, [[0, -20], [s * 11, -26], [s * 11, -28.6], [0, -25.6]], 12, 1.1, OWNPLASTIC, { bevel: 0.3 });
  }
  k.at([0, 13, 0], [0, 90, 0], k => k.prism([[28.6, 0], [16.6, 0], [24, 13], [29.4, 13]], -0.6, 0.6, OWNPLASTIC, { bevel: 0.35 })); if (k.fine < 2) k.at([0, 13, 0], [0, 90, 0], k => k.prism([[28.95, 7.4], [20.8, 7.4], [22.3, 10], [29.15, 10]], -0.68, 0.68, DECAL, { bevel: 0 }));
  k.box([0, 12.6, 20.4], [5.6, 2.2, 3.6], SMOKED, { bevel: 0.7, rx: 10 }); if (k.fine < 2) for (const s of [1, -1]) for (let i = 0; i < 4; i++) k.box([s * 4.4, 10.8, 5 - i * 4.4], [0.3, 1.4, 1.8], DARKHOLE, { bevel: 0.1 });
  bombs(k, [[0, 4.6, 3], [0, 4.6, -5]]); for (const s of [1, -1]) k.at([s * 4.4, 2, -5], k => k.wheel(2, 1.8)).rod([s * 4.4, 2, -5], [s * 3, 7, -5], 0.6, STEEL, { n: 5 }); k.at([0, 1.8, 16], k => k.wheel(1.8, 1.6)).rod([0, 2, 16], [0, 7, 16], 0.6, STEEL, { n: 5 }); eye(k, WINGS.bomber[3].eye);
}];
export function aircraft(k, role, age) { (role === 'bomber' ? BOMBERS : FIGHTERS)[age](k); return k; }
