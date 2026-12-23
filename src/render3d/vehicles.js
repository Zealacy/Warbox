// Guns, engines of war and motor vehicles: die-cast metal, painted wood, rubber tyres, brass, and screws holding them
// together. Built with the kit; wheels, turrets, barrels and throwing arms are parts that move on their own.
import { card, cast, clear, cloth, metal, own, painted, plastic, rubber, string, wood } from './kit.js';

const { cos, sin, PI } = Math;
const OWNCAST = own(cast('#ffffff', { rough: 0.3 })), OWNWOOD = own(painted('#ffffff', { rough: 0.36 })), OWNPLASTIC = own(plastic('#ffffff', { rough: 0.3 }));
const DARK = cast('#33343a', { rough: 0.38 }), STEEL = metal('#a9acb0', { rough: 0.34 }), BRASS = metal('#c79c4a', { rough: 0.28 }), BRONZE = metal('#b0793c', { rough: 0.26 }), OAK = wood('#a87646'), PALE = wood('#cfa56c'), TYRE = rubber(), GLASS = clear('#8fb3bd'), CREAM = cast('#e9dfc6', { rough: 0.4 }), LAMP = clear('#e8d9a6'), CANVAS = cloth('#a3906a');

// an outline seen from the left, [forward, up], as wide as w
export const side = (k, pts, w, paint, x = 0, o) => k.at([x, 0, 0], [0, -90, 0], k => k.prism(pts, -w / 2, w / 2, paint, o));
const wheels = (k, r, w, at, o) => { for (const [x, z] of at) k.part('wheel', [x, r, z], k => k.at([0, 0, 0], [0, 0, x < 0 ? 180 : 0], k => k.wheel(r, w, o)), { r }); };
const base = (k, w, d, paint) => k.at([0, 0, 0], [-90, 0, 0], k => k.prism(Array.from({ length: k.fine ? 24 : 40 }, (_, i) => { const a = i / (k.fine ? 24 : 40) * PI * 2, q = Math.pow(Math.pow(Math.abs(cos(a)), 2.8) + Math.pow(Math.abs(sin(a)), 2.8), -1 / 2.8); return [cos(a) * q * w / 2, sin(a) * q * d / 2]; }), 0, 1.8, paint, { bevel: 0.6 }));
const rivets = (k, list, dir, r = 0.5, paint = OWNCAST) => { if (!k.fine) for (const p of list) k.screw(p, dir, r, paint); };

// ------------------------------------------------------------------ shock troops on wheels and tracks
function armouredCar(k) {
  k.box([0, 5.4, 0], [11.6, 2.6, 43], DARK).box([0, 5, 21.6], [15.5, 2, 1.6], DARK).box([0, 5, -21], [14, 2, 1.4], DARK);
  side(k, [[-19, 8], [20.2, 8], [20.2, 14.6], [8.6, 16.2], [5.6, 21.4], [-15.6, 21.4], [-19, 14]], 14.4, OWNCAST, 0, { bevel: 0.7 }); side(k, [[9, 16.4], [19.8, 14.9], [19.8, 15.7], [9, 17.3]], 8, OWNCAST);
  for (let i = 0; i < 5; i++) k.box([-4 + i * 2, 9, 20.4], [0.8, 5, 0.6], DARK, { bevel: 0.15 }); k.box([0, 17.8, 7.6], [9.6, 1.1, 0.8], DARK, { rx: -28, bevel: 0.2 });   // louvres and driver's slit
  for (const s of [-1, 1]) { side(k, [[-20, 9.4], [-17, 12.4], [-9, 12.4], [-6, 8.6], [6, 7.6], [8.6, 11.4], [17.6, 11.4], [20.4, 8.6], [19.8, 7.8], [17, 10.4], [9, 10.4], [6.6, 6.6], [-6.4, 7.6], [-9.4, 11.4], [-16.6, 11.4], [-19.4, 8.8]], 4.8, OWNCAST, s * 9, { bevel: 0.3 }); k.lathe([s * 6.4, 14.6, 21], [[0, 0], [1, 0], [1.5, 1.4], [0, 1.4]], BRASS, { n: 12 }).ball([s * 6.4, 14.4, 21.4], 1.9, BRASS).ball([s * 6.4, 14.4, 22.4], 1.45, LAMP); k.box([s * 7.4, 13.6, -4], [0.6, 6, 8.4], OWNCAST, { bevel: 0.3 }).box([s * 7.6, 16, -6.8], [0.6, 0.8, 2], STEEL, { bevel: 0.2 }); rivets(k, [[s * 7.3, 10, -15], [s * 7.3, 10, -10], [s * 7.3, 19.6, -13], [s * 7.3, 19.6, 3], [s * 7.3, 13.4, 9], [s * 7.3, 10, 15]], [s, 0, 0]); }
  k.at([-8.6, 14, 3.4], [0, 0, 0], k => k.wheel(4.6, 2.2, { hub: CREAM })); k.box([0, 9, -21.4], [9, 5, 3], CANVAS, { bevel: 1 }); wheels(k, 6, 3.4, [[8.6, 13.2], [-8.6, 13.2], [8.6, -13.2], [-8.6, -13.2]], { hub: CREAM });
  k.part('turret', [0, 21.2, -4.4], k => { k.lathe([0, 0, 0], [[0, 0], [6.9, 0], [6.7, 6.4], [5.4, 7.8], [0, 8.2]], OWNCAST, { bevel: 0.6 }).box([0, 1.8, 6], [4.4, 3.8, 2], OWNCAST, { bevel: 0.6 }).rod([0, 3.6, 6.4], [0, 3.8, 14.6], 1.15, DARK).rod([0, 3.8, 14.4], [0, 3.9, 18.4], 0.55, STEEL).cyl([1.8, 7.8, -1.4], 2.4, 1, OWNCAST).screw([0, 8.2, 2.4], [0, 1, 0], 1.1); if (!k.fine) for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; k.screw([cos(a) * 6.8, 1.2, sin(a) * 6.8], [cos(a), 0, sin(a)], 0.45, OWNCAST); } });
}
function tank(k) {
  side(k, [[-22, 6.4], [-20.4, 4], [18, 4], [23, 9], [15.4, 13], [-20, 13.6], [-22.4, 12]], 13, OWNCAST, 0, { bevel: 0.6 });
  for (const s of [-1, 1]) {
    const loop = [[-18.4, 0.4], [15.4, 0.4], [20.4, 3.6], [21.6, 7], [19.6, 9.6], [-19.6, 9.8], [-22, 7.6], [-21.6, 3.4]]; side(k, loop, 6, TYRE, s * 9.6, { bevel: 0.5 });
    if (k.fine < 2) for (let e = 0; e < loop.length; e++) { const a = loop[e], b = loop[(e + 1) % loop.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / (k.fine ? 3 : 2)); if (e === 4) continue; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; k.box([s * 9.6, a[1] + (b[1] - a[1]) * u - 0.4, a[0] + (b[0] - a[0]) * u], [6.3, 0.8, 0.9], TYRE, { rx: -Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / PI, bevel: 0.1 }); } }
    for (let i = 0; i < 6; i++) k.at([s * 12.4, 4.6, -15 + i * 6], [0, 0, 90], k => k.lathe([0, -0.7, 0], [[0, 0], [2.7, 0], [2.7, 1.4], [1.2, 1.6], [0, 1.6]], OWNCAST, { n: 14, bevel: 0.3 })); side(k, [[-20.8, 7], [18.4, 7], [21.4, 9.8], [18, 11.6], [-20.6, 12]], 1.1, OWNCAST, s * 13, { bevel: 0.3 }); for (let i = 0; i < 4; i++) k.box([s * 13.65, 7.4, -15 + i * 9.6], [0.4, 3.9, 0.5], DARK, { bevel: 0.1 }); rivets(k, [-18, -9.5, 0, 9.5, 17].map(z => [s * 13.7, 10.6, z]), [s, 0, 0], 0.6, STEEL);
    k.box([s * 8.4, 12.4, -15], [6, 3, 9], OWNCAST, { bevel: 0.5 }).ball([s * 8.6, 11.6, 19], 1.1, LAMP);
  }
  for (let i = 0; i < 5; i++) k.box([0, 13.4, -19.4 + i * 1.7], [10, 0.5, 0.8], DARK, { bevel: 0.1 }); k.box([0, 6, -23], [8, 3.4, 2], DARK).box([3, 11.6, 15.6], [3.6, 0.8, 2.6], OWNCAST, { rx: 27, bevel: 0.3 });
  k.part('turret', [0, 13.4, -1.6], k => {
    k.at([0, 0, 0], [-90, 0, 0], k => k.prism([[-8.4, 9.6], [-9.4, 3], [-5.4, -9.4], [5.4, -9.4], [9.4, 3], [8.4, 9.6]], 0, 3, OWNCAST, { bevel: 0.6 }).prism([[-7.2, 9], [-8, 3], [-4.2, -8], [4.2, -8], [8, 3], [7.2, 9]], 2.8, 6.2, OWNCAST, { bevel: 0.9 })); k.box([0, 1.4, 8.6], [4.4, 3.4, 3], OWNCAST, { bevel: 0.7 });
    k.rod([0, 3.1, 9], [0, 3.7, 29], 1.2, OWNCAST).rod([0, 3.4, 17], [0, 3.55, 21.4], 1.75, OWNCAST).rod([0, 3.66, 27.6], [0, 3.72, 30.4], 1.55, DARK); k.cyl([3.2, 6, -2.4], 2.7, 1.3, OWNCAST).cyl([3.2, 7.2, -2.4], 2, 0.4, DARK).box([-3.4, 6, 1.6], [2.6, 1.6, 2.4], OWNCAST).box([-3.4, 6.5, 2.9], [1.8, 0.9, 0.3], GLASS, { bevel: 0.1 }); k.rod([3.2, 7.6, -0.4], [3.2, 8.2, 6], 0.45, DARK).box([3.2, 7.2, -1.4], [1, 1.2, 3.2], DARK);
    k.rod([-6.4, 6, -7.4], [-7.6, 21, -9.6], 0.28, STEEL, { n: 5 }); k.box([0, 1.2, -10.8], [13, 3.8, 3], CANVAS, { bevel: 1.1 }).screw([-2.6, 6.2, -5], [0, 1, 0], 1.1); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.rod([s * 8.4, 3, 2.6 - i * 2.1], [s * 9.9, 4.2, 3.6 - i * 2.1], 0.75, DARK, { n: 8 });
  });
}

// ------------------------------------------------------------------ guns and engines of war
function catapult(k) {
  for (const s of [-1, 1]) { k.box([s * 9, 5.4, 0], [3.4, 4, 52], OWNWOOD, { bevel: 0.5 }); k.box([s * 9, 9, 3], [3, 17, 3.4], OAK, { bevel: 0.4 }); k.rod([s * 9, 9.6, 17], [s * 9, 23, 4.8], 1.4, OAK).rod([s * 9, 9.6, -11], [s * 9, 23, 1.4], 1.4, OAK); for (const z of [-20, -3, 14, 21]) k.screw([s * 10.8, 7.4, z], [s, 0, 0], 1, BRASS); }
  for (const z of [-24, 24]) k.box([0, 5.8, z], [21, 3.2, 3], OAK); k.box([0, 6, 12], [15, 2.4, 2.6], OAK).box([0, 25.4, 3], [24, 3.4, 4], OWNWOOD).at([0, 0, 0], [0, 0, 0], k => k.box([0, 25, 0.6], [9, 4.4, 1.4], CANVAS, { bevel: 0.6 })); for (const x of [-3, 0, 3]) k.rod([x, 24.8, -0.4], [x, 29.6, -0.4], 0.3, string(), { n: 5 });
  k.at([0, 8.4, -5], [0, 0, 90], k => k.lathe([0, -9, 0], [[0, 0], [2.6, 0], [2.6, 5.4], [1.9, 9], [2.6, 12.6], [2.6, 18], [0, 18]], string('#d8c08e'), { bevel: 0.2 })); for (const s of [-1, 1]) k.at([s * 11, 8.4, -5], [0, 0, 90], k => k.cyl([0, -0.8, 0], 3.4, 1.6, BRASS, { n: 8 }));
  k.at([0, 9.4, -20], [0, 0, 90], k => k.cyl([0, -8, 0], 1.5, 16, OAK)); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4; k.rod([s * 12, 9.4, -20], [s * 12, 9.4 + cos(a) * 5, -20 + sin(a) * 5], 0.5, OAK, { n: 5 }); }
  k.sheet([0, 0.35, 0.7, 1].map(v => [-1, -0.4, 0.3, 1].map(u => [u * 6.4, 23.6 - v * 9, 5.4 + v * 1.4 + 0.5 * sin(u * 4 + v * 3)])), own(cloth('#ffffff')));
  wheels(k, 5.6, 3, [[12.6, 16], [-12.6, 16], [12.6, -15], [-12.6, -15]], { tyre: OAK, hub: PALE });
  k.part('arm', [0, 8.4, -5], k => { k.box([0, 0, 0], [2.6, 27, 2.8], PALE, { bevel: 0.6 }).lathe([0, 27, 0], [[0, 0], [2, 0], [4.8, 3], [4.4, 3.4], [2, 1.2], [0, 1]], OAK).ball([0, 30.2, 0], 3.1, { ...card('#8d8a84') }); for (const y of [7, 14, 21]) k.at([0, y, 0], [0, 0, 0], k => k.box([0, 0, 0], [3.1, 1.6, 3.3], string('#cbb07c'), { bevel: 0.3 })); });
}
function fieldGun(k) {   // a bronze cannon on spoked wheels
  base(k, 32, 50, OWNPLASTIC); for (const s of [-1, 1]) { side(k, [[-22, 1.8], [-18, 1.8], [2, 9.4], [12, 9.8], [13, 13], [10, 16.4], [2, 16], [-20, 6]], 2.6, OWNWOOD, s * 4, { bevel: 0.4 }); for (const [z, y] of [[8, 13], [0, 11.6], [-10, 7]]) k.screw([s * 5.4, y, z], [s, 0, 0], 0.95, BRASS); }
  k.box([0, 3, -19], [6, 3, 6], OWNWOOD).rod([0, 5, -20.6], [0, 8.6, -25], 0.7, STEEL).at([0, 11, 6], [0, 0, 90], k => k.cyl([0, -12.4, 0], 1.5, 24.8, STEEL)).box([0, 9.6, -3], [5.4, 2.4, 4], OAK).box([0, 11.8, -4], [3.4, 1.8, 5], PALE);
  for (const [x, z] of [[-9.4, -11], [-6, -11], [-7.7, -8]]) k.ball([x, 3.5, z], 1.8, DARK); k.ball([-7.7, 6.2, -10], 1.8, DARK); k.lathe([10, 1.8, -13], [[0, 0], [2.6, 0], [2.9, 5], [2.5, 5], [2.3, 1], [0, 1]], OAK).rod([10, 4.4, -13], [8, 20, -15], 0.5, PALE).lathe([8, 19.6, -15], [[0, 0], [1.3, 0], [1.3, 3], [0, 3.2]], cloth('#d9cfb8'));
  wheels(k, 10.4, 2.6, [[10.6, 6], [-10.6, 6]], { spokes: 10, tyre: STEEL, hub: OAK, rim: 0.82 });
  k.part('gun', [0, 16.4, 5], k => k.at([0, 0, 0], [84, 0, 0], k => { k.lathe([0, -13.6, 0], [[0.01, -2.6], [1, -2.4], [1.1, -1.4], [0.8, -0.8], [3.2, 0], [4, 0.8], [4, 2.4], [3.6, 2.8], [3.4, 10], [3.8, 10.6], [3.8, 11.8], [3.2, 12.4], [2.6, 27], [3.6, 28.4], [3.6, 30], [2.9, 31], [1.9, 31], [1.8, 26], [0.01, 26]], BRONZE, { bevel: 0.25 }); }).at([0, -0.6, 1], [0, 0, 90], k => k.cyl([0, -5.6, 0], 1.3, 11.2, BRONZE)));
}
function howitzer(k) {
  base(k, 34, 54, OWNPLASTIC); for (const s of [-1, 1]) { k.at([s * 3.4, 0, 2], [0, 180 - s * 13, 0], k => side(k, [[0, 6.4], [27, 2], [28.6, 2], [28.6, 4.8], [1, 9.8]], 2.6, OWNCAST, 0, { bevel: 0.4 }).box([0, 1.8, 28], [4.4, 4, 1.2], DARK)); }
  k.box([0, 6, 4], [11, 4, 6], OWNCAST).at([0, 7.6, 5], [0, 0, 90], k => k.cyl([0, -12.6, 0], 1.3, 25.2, STEEL)).cyl([0, 9, 4], 4, 3, DARK);
  const skin = OWNCAST; for (const s of [-1, 1]) { k.at([s * 7.6, 6.4, 8], [-7, -s * 12, 0], k => k.prism([[-4.8, 0], [4.8, 0], [4.8, 13], [s * -1 + 3.4, 17], [s * -1 - 3.4, 17], [-4.8, 13]], -0.45, 0.45, skin, { bevel: 0.2 })); rivets(k, [8, 12, 16, 20].map(y => [s * 11, y, 8.6 - (y - 6) * 0.12]), [0, 0, 1], 0.5, STEEL); } k.box([0, 6.6, 8.2], [7, 6, 0.9], skin, { rx: -7, bevel: 0.2 });
  for (const [x, z] of [[10.4, -12], [10.4, -16], [12.6, -8]]) k.lathe([x, 1.8, z], [[0, 0], [1.5, 0], [1.5, 6], [1.2, 6.6], [0.8, 9], [0.01, 10.2]], BRASS); k.box([-10.6, 1.8, -13], [6, 4.4, 9], wood('#8c7a4e')).box([-10.6, 6, -13], [6.4, 0.7, 9.4], wood('#8c7a4e'));
  wheels(k, 7.4, 3.2, [[12.4, 5], [-12.4, 5]], { hub: OWNCAST });
  k.part('gun', [0, 15.4, 5], k => k.at([0, 0, 0], [68, 0, 0], k => { k.lathe([0, -9, 0], [[0, 0], [3.6, 0], [3.6, 5], [3.1, 6], [2.7, 24], [3.4, 25], [3.4, 27.4], [2, 27.4], [1.9, 22], [0.01, 22]], DARK, { bevel: 0.3 }).lathe([0, -4, -4.6], [[0, 0], [1.7, 0], [1.7, 19], [1.2, 20], [0, 20]], OWNCAST, { bevel: 0.3 }).box([0, -3, -2.4], [4, 3, 4], OWNCAST).box([0, 9, -2.4], [3, 2.4, 4], OWNCAST); }));
}
function rocketTruck(k) {
  k.box([0, 6, -1], [9, 3, 56], DARK).box([0, 5.4, 27.6], [19, 3.2, 2.4], DARK); for (const s of [-1, 1]) { k.box([s * 7.6, 5.4, 4], [5, 5, 9], DARK, { bevel: 0.8 }); for (const z of [17, -10, -21]) side(k, [[z - 6.6, 11], [z - 5.4, 13.4], [z + 5.4, 13.4], [z + 6.6, 11], [z + 5.6, 11], [z + 4.6, 12.4], [z - 4.6, 12.4], [z - 5.6, 11]], 5, OWNCAST, s * 9.6, { bevel: 0.2 }); }
  side(k, [[9, 9], [28, 9], [28.6, 15.6], [24.6, 26], [10, 26.4], [9, 25]], 20, OWNCAST, 0, { bevel: 0.9 }); k.at([0, 20.4, 27], [-21, 0, 0], k => { for (const s of [-1, 1]) k.box([s * 4.4, -3.4, 0], [7.6, 7.4, 0.6], GLASS, { bevel: 0.2 }); }); for (const s of [-1, 1]) { k.box([s * 10.05, 17, 18.4], [0.5, 6.4, 7], GLASS, { bevel: 0.2 }).box([s * 10.1, 10, 18.4], [0.4, 6, 8], OWNCAST, { bevel: 0.15 }).box([s * 10.4, 14, 15.6], [0.4, 0.7, 2], STEEL, { bevel: 0.1 }).box([s * 11.6, 18.6, 25], [1, 4.6, 2], DARK).ball([s * 7.4, 11.4, 28.4], 1.7, LAMP); rivets(k, [[s * 10.1, 11, 11], [s * 10.1, 24.6, 11], [s * 10.1, 24.6, 22.6]], [s, 0, 0], 0.6, STEEL); }
  for (let i = 0; i < 4; i++) k.box([0, 9.8 + i * 1.3, 28.7], [9, 0.6, 0.6], DARK, { bevel: 0.1 }); k.box([0, 9, -11.6], [18.4, 2.6, 36], OWNCAST, { bevel: 0.5 }).box([0, 11.4, 3.6], [17, 9, 4.6], DARK, { bevel: 0.7 }).rod([8, 20, 4], [8, 28, 4], 0.9, STEEL);
  wheels(k, 6.2, 4, [[9.8, 17], [-9.8, 17], [9.8, -10], [-9.8, -10], [9.8, -21], [-9.8, -21]], { hub: OWNCAST });
  k.part('turret', [0, 11.6, -13], k => { k.cyl([0, 0, 0], 7, 2.4, DARK).box([0, 2, -3], [10, 5, 8], OWNCAST); for (const s of [-1, 1]) k.rod([s * 5.6, 3, 5], [s * 5.6, 12, 7], 1, STEEL); k.at([0, 7, -5.4], [-24, 0, 0], k => { for (let r = 0; r < 2; r++) for (const x of [-5.7, 0, 5.7]) k.at([x, r * 5.7 + 2.6, -8], [90, 0, 0], k => k.lathe([0, 0, 0], [[0, 0], [2.6, 0], [2.6, 33], [2, 33], [1.9, 30], [0.01, 30]], OWNCAST, { n: k.fine ? 10 : 18, bevel: 0.25 }).lathe([0, 27.6, 0], [[0, 0], [1.8, 0], [1.8, 2.6], [0.01, 6.6]], cast('#e9dfc6'), { n: 12, bevel: 0.2 })); for (const z of [-4, 8, 20]) k.box([0, -0.4, z], [17.8, 12.2, 1.4], OWNCAST, { bevel: 0.3 }); }); });
}

const BUILT = { 'shock.2': armouredCar, 'shock.3': tank, 'siege.0': catapult, 'siege.1': fieldGun, 'siege.2': howitzer, 'siege.3': rocketTruck };
export const isBuilt = (role, age) => !!BUILT[role + '.' + age];
export function vehicle(k, role, age) { BUILT[role + '.' + age](k); return k; }
