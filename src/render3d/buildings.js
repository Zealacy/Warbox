// Towns, built the way a child with a big toy box would build them (mm, front towards +z). Every age is a different set:
// Medieval from wooden blocks, matchsticks and cork; Gunpowder from a painted wooden village; Industrial from tinplate and
// printed card; Modern from a plastic kit with clear windows. Parts in the nation's colour are made with own().
import { arch, brick, card, cast, clear, cloth, cork, disc, metal, own, painted, plastic, print, rubber, sand, scored, string, waved, wood } from './kit.js';

const { sin, cos, PI, max } = Math;
const PINE = wood('#d0a066'), BEECH = wood('#c08a52'), OAK = wood('#8f5f38'), MATCH = wood('#dcb980'), TIP = plastic('#8e2b22', { rough: 0.7 });
const CREAM = painted('#e0d3b2'), WHITE = painted('#e6e0d2'), STONE = painted('#a9a294'), DARKSTONE = painted('#7d776c'), BROWN = painted('#4f3221'), GLASS = painted('#26323b', { rough: 0.12 }), LIT = painted('#d9b45c');
const TIN = metal('#b4b7ba'), DULL = metal('#7c7f84', { rough: 0.42 }), BRASS = metal('#c79a48'), IRON = cast('#34363b'), GREYCARD = card('#8c8a84'), CLEAR = clear(), SMOKED = clear('#5b7480');
const GREY = plastic('#a5a9ac'), PALE = plastic('#cfd0cc'), DARK = plastic('#55595e'), OLIVE = plastic('#5f6846'), BLACK = rubber('#1d1b1a'), RED = painted('#a5342a');
const OWN = own(painted('#ffffff')), OWNROOF = own(scored('#ffffff')), OWNTIN = own(cast('#ffffff')), OWNPLASTIC = own(plastic('#ffffff')), OWNCLOTH = own(cloth('#ffffff')), OWNDARK = own(painted('#ffffff'), '#a8a8a8'), OWNCARD = own(waved('#ffffff'));

// ------------------------------------------------------------------ parts
// a window or door stuck on a wall that faces the front, or (side) the right-hand wall
function win(k, x, y, z, w, h, o = {}) {
  const put = f => (o.side ? k.at([z, y, x], [0, 90, 0], f) : k.at([x, y, z], [0, 0, 0], f)), frame = o.frame || WHITE, pane = o.pane || GLASS;
  return put(k => {
    k.box([0, -0.5, 0.1], [w + 1.2, h + 1, 0.7], frame, { bevel: 0 }).box([0, 0, 0.35], [w, h, 0.6], pane, { bevel: 0 });
    if (o.cross && !k.fine) k.box([0, 0, 0.6], [0.5, h, 0.5], frame, { bevel: 0 }).box([0, h / 2 - 0.25, 0.6], [w, 0.5, 0.5], frame, { bevel: 0 });
    if (o.shut) for (const s of [-1, 1]) k.box([s * (w / 2 + 1.7), -0.4, 0.3], [2.1, h + 0.8, 0.7], o.shut, { bevel: 0.15 });
  });
}
const door = (k, x, y, z, w, h, paint = BROWN, round = false) => {
  k.at([x, y, z], k => { if (round) k.prism(arch(w, h, 6), -0.2, 0.7, paint, { bevel: 0.2 }); else k.box([0, 0, 0.25], [w, h, 0.9], paint, { bevel: 0.2 }); });
  if (k.fine < 2) k.ball([x + w * 0.3, y + h * 0.45, z + 0.8], 0.45, BRASS);
};
// a paper or cloth flag on a cocktail stick
export function flag(k, x, y, z, h = 16, w = 9, paint = OWNCLOTH) {
  k.rod([x, y, z], [x, y + h, z], 0.5, MATCH, { n: 5 }).ball([x, y + h, z], 0.95, BRASS);
  const rows = [0, 0.5, 1].map(v => [0, 0.25, 0.5, 0.75, 1].map(u => [x + 0.4 + u * w, y + h - 1 - v * w * 0.62 - u * 0.5, z + sin(u * 5 + v) * 0.9 * u]));
  return k.sheet(rows, paint);
}
const stack = (k, x, y, z, h, r, paint, rim = paint) => { k.cyl([x, y, z], r, h, paint, { top: r * 0.82 }).cyl([x, y + h - 1.6, z], r * 1.02, 1.8, rim); if (k.fine < 2) k.cyl([x, y + h + 0.1, z], r * 0.6, 0.15, BLACK); };
const match = (k, a, b) => { k.rod(a, b, 0.95, MATCH, { n: 4, bevel: 0 }); if (k.fine < 2) k.ball(b, 1.25, TIP, { tall: 1.3 }); };
const barrel = (k, x, z, s = 1, y = 0) => k.lathe([x, y, z], [[0, 0], [2.3 * s, 0], [3 * s, 3 * s], [2.3 * s, 6 * s], [0, 6 * s]], cork());
const crate = (k, x, z, s = 5, y = 0, paint = PINE, ry = 12) => k.box([x, y, z], [s, s, s], paint, { ry, bevel: 0.4 });
const battlements = (k, x, z, w, d, y, paint, s = 3.4) => {
  for (const [L, along] of [[w, 1], [d, 0]]) { const n = max(2, Math.round(L / (s * 1.9))); for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const t = (i / (n - 1) - 0.5) * (L - s); k.box(along ? [x + t, y, z + e * (d - s * 0.62) / 2] : [x + e * (w - s * 0.62) / 2, y, z + t], along ? [s, s * 0.8, s * 0.62] : [s * 0.62, s * 0.8, s], paint, { bevel: 0.35 }); } }
};
const tuft = (k, x, y, z, r = 2.6) => k.ball([x, y, z], r, sand('#6c7d3c'), { tall: 0.8 });
const ground = (k, w, d, paint, seed = 1, h = 0.8) => { const n = 26, p = []; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, r = 1 + 0.05 * sin(a * 3 + seed) + 0.03 * sin(a * 7 + seed * 2), c = cos(a), s = sin(a), e = 0.42; p.push([Math.sign(c) * Math.abs(c) ** e * w / 2 * r, Math.sign(s) * Math.abs(s) ** e * d / 2 * r]); } k.at([0, 0, 0], [-90, 0, 0], k => k.prism(p, 0, h, paint, { bevel: 0.25 })); };

// ------------------------------------------------------------------ houses
const HOUSES = [
  [k => {   // half-timbered cottage: a block with painted beams, a cork chimney
    k.box([0, 0, 0], [28, 15, 17], CREAM); for (const x of [-13, -4.4, 4.4, 13]) k.box([x, 0, 8.6], [1.8, 15, 0.6], BROWN, { bevel: 0.15 });
    k.box([0, 7, 8.7], [27.6, 1.5, 0.6], BROWN, { bevel: 0.15 }); for (const s of [-1, 1]) k.box([s * 8.7, 0, 8.6], [1.4, 9.4, 0.5], BROWN, { rz: s * -42, bevel: 0.1 }); for (const z of [-7.4, 7.4]) k.box([14.2, 0, z], [0.6, 15, 1.8], BROWN, { bevel: 0.1 });
    door(k, 0, 0, 8.7, 5.4, 6.6, OAK); win(k, 0, 9.4, 8.6, 4.4, 4, { frame: BROWN, pane: LIT }); win(k, 0, 6, 14.1, 4.6, 4.6, { side: 1, frame: BROWN });
    k.roof([0, 15, 0], [32, 13, 22], OWNROOF); k.cyl([8, 19, -3.4], 2.2, 11, cork());
  }, k => {   // plain blocks, gable to the front, with a pile of matches by the wall
    k.box([0, 0, 0], [21, 13, 20], PINE).roof([0, 13, 0], [25, 13, 24], OWNROOF, { along: 'z' }); door(k, 0, 0, 10, 5.6, 8.4, BROWN, true); k.at([0, 17.4, 12], k => k.cyl([0, 0, 0], 0.1, 0.1, BROWN)).at([0, 18, 11.8], [90, 0, 0], k => k.cyl([0, 0, 0], 2, 0.9, BROWN));
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) match(k, [13.6 + i * 2.1 + j * 1.05, 1 + j * 1.8, -7], [13.6 + i * 2.1 + j * 1.05, 1 + j * 1.8, 8 + ((i * 7 + j * 3) % 3)]);
    win(k, -7, 5, 10, 3.6, 3.6, { frame: BROWN, pane: LIT }); win(k, 7, 5, 10, 3.6, 3.6, { frame: BROWN, pane: LIT });
  }, k => {   // a cabin of dowels under a folded cardboard roof
    k.box([0, 0, 0], [25, 12, 12], BROWN); for (let j = 0; j < 4; j++) { const y = 1.6 + j * 3.1; for (const z of [-7, 7]) k.rod([-16, y, z], [16, y, z], 1.6, j & 1 ? BEECH : PINE); for (const x of [-13.4, 13.4]) k.rod([x, y + 1.3, -9.6], [x, y + 1.3, 9.6], 1.5, BEECH); }
    door(k, -3, 0, 8.4, 5.6, 8.6, OAK); win(k, 6.6, 5, 8.2, 4, 3.8, { frame: BROWN, pane: LIT }); k.roof([0, 13, 0], [35, 11, 24], OWNCARD); barrel(k, -12, 12, 0.9);
  }],
  [k => {   // two-storey townhouse with shutters
    k.box([0, 0, 0], [25, 23, 17], WHITE).box([0, 10.6, 0], [26, 1.4, 18], DARKSTONE, { bevel: 0.3 }).box([0, 0, 0], [26, 2, 18], DARKSTONE, { bevel: 0.3 }); door(k, 0, 0, 8.7, 5, 8, OWNDARK);
    for (const x of [-8.2, 8.2]) { win(k, x, 3.6, 8.5, 3.4, 5, { shut: OWN, cross: 1 }); win(k, x, 14.2, 8.5, 3.4, 5, { shut: OWN, cross: 1 }); } win(k, 0, 14.2, 8.5, 3.4, 5, { cross: 1 }); for (const z of [-4, 4]) win(k, z, 14.2, 12.5, 3.4, 5, { side: 1, cross: 1 });
    k.roof([0, 23, 0], [28, 10, 20.5], OWNROOF); k.box([-8, 25, -2], [4, 11, 4], RED).box([-8, 35.6, -2], [5, 1.2, 5], DARKSTONE);
  }, k => {   // merchant's house with a stepped gable
    k.box([0, 0, 0], [20, 22, 20], CREAM).roof([0, 22, -1], [21.5, 13, 20], OWNROOF, { along: 'z' });
    k.prism([[-10.6, 22], [10.6, 22], [10.6, 26], [7, 26], [7, 30], [3.6, 30], [3.6, 34], [2, 34], [2, 37.5], [-2, 37.5], [-2, 34], [-3.6, 34], [-3.6, 30], [-7, 30], [-7, 26], [-10.6, 26]], 8.4, 10.8, STONE, { bevel: 0.4 });
    door(k, 0, 0, 10, 5.4, 9.6, OWNDARK, true); for (const x of [-5.6, 5.6]) win(k, x, 12.8, 10, 3.6, 5.4, { cross: 1, frame: STONE }); win(k, 0, 25, 10.8, 3.2, 4, { pane: LIT, frame: STONE }); for (const z of [-5, 4]) win(k, z, 12.6, 10, 3.4, 5, { side: 1, frame: STONE });
  }, k => {   // farmhouse with a lower wing
    k.box([9, 0, 0], [13, 11, 13], CREAM).roof([9, 11, 0], [15, 7, 16], OWNROOF).box([-6, 0, 0], [18, 17, 16], WHITE).roof([-6, 17, 0], [21, 10, 19.5], OWNROOF).box([-6, 0, 0], [18.8, 1.8, 16.8], DARKSTONE);
    door(k, -6, 0, 8.1, 4.6, 8, OWNDARK); for (const x of [-11.6, -0.6]) win(k, x, 9.4, 8, 3.2, 4.4, { shut: OWN, cross: 1 }); win(k, 9.6, 3.6, 6.5, 4, 4, { cross: 1 }); k.box([-1, 20, -2], [3.6, 11, 3.6], RED);
  }],
  [k => {   // terrace of printed card, two doors and two stacks
    k.box([0, 0, 0], [31, 21, 17], brick()).box([0, 10, 0], [31.8, 1.3, 17.8], CREAM, { bevel: 0.2 }); for (const x of [-10.6, 4.4]) door(k, x, 0, 8.6, 4.6, 8.4, OWN, true);
    for (const x of [-4.6, 10.6]) win(k, x, 3, 8.5, 3.6, 5, { cross: 1, pane: LIT }); for (const x of [-11.4, -4, 4, 11.4]) win(k, x, 13, 8.5, 3.2, 5, { cross: 1 }); k.roof([0, 21, 0], [33.5, 8, 20], OWNROOF);
    for (const x of [-9, 8]) { k.box([x, 23, -2], [5, 9, 4], brick('#8d4430')); for (const s of [-1.2, 1.2]) k.cyl([x + s, 32, -2], 0.9, 2.4, RED); }
  }, k => {   // tall house under a mansard
    k.box([0, 0, 0], [20, 28, 16], brick('#9c4f38')).box([0, 27.6, 0], [22, 1.8, 18], CREAM, { bevel: 0.4 }); door(k, 0, 0, 8.1, 5, 9, OWN, true); for (const y of [11.6, 19.8]) for (const x of [-6, 0, 6]) win(k, x, y, 8, 3, 5, { cross: 1 });
    k.at([0, 29.4, 0], [0, 90, 0], k => k.prism([[-8.4, 0], [8.4, 0], [6, 8], [-6, 8]], -10.4, 10.4, OWNROOF)); for (const x of [-4.6, 4.6]) k.box([x, 30.6, 7.4], [4.4, 5, 2.6], CREAM).box([x, 31.4, 8.8], [2.6, 3.2, 0.3], GLASS, { bevel: 0 }); k.box([7, 33, -3], [3.4, 8, 4], brick('#8d4430'));
  }, k => {   // brick house with a tin porch
    k.box([0, 0, -1], [27, 18, 15], brick('#ad5e42')).roof([0, 18, -1], [29.5, 8.5, 18.5], OWNROOF); door(k, 0, 0, 6.6, 5, 8.4, WHITE); for (const x of [-8.6, 8.6]) win(k, x, 3, 6.5, 4, 5, { cross: 1, pane: LIT }); for (const x of [-8.6, 0, 8.6]) win(k, x, 11.6, 6.5, 3.6, 4.2, { cross: 1 });
    for (const x of [-12, -4.4, 4.4, 12]) k.rod([x, 0, 12.4], [x, 9.2, 12.4], 0.7, TIN); k.at([0, 9.2, 10], [14, 0, 0], k => k.box([0, 0, 0], [28, 0.9, 8], own(waved('#ffffff', { coat: 1 })), { bevel: 0.2 })); k.box([8, 21, -3], [4.4, 9, 4], brick('#8d4430'));
  }],
  [k => {   // plastic apartment block with coloured balconies
    k.box([0, 0, 0], [26, 40, 19], PALE).box([0, 40, 0], [27.4, 1.8, 20.4], DARK); k.box([-4, 41.8, -2], [8, 4, 6], GREY); door(k, 0, 0, 9.6, 6.4, 7, SMOKED);
    for (let f = 0; f < 4; f++) { const y = 9.6 + f * 7.7; for (const x of [-8, 0, 8]) k.box([x, y, 9.4], [6.4, 5, 0.7], f & 1 ? CLEAR : SMOKED, { bevel: 0 }); k.box([0, y - 1.6, 11], [24, 1.9, 3.6], OWNPLASTIC, { bevel: 0.35 }); for (const z of [-4.6, 4.6]) k.box([13, y, z], [0.7, 4.6, 5], SMOKED, { bevel: 0 }); }
    k.at([7, 42, 3], [-38, 24, 0], k => k.lathe([0, 1.5, 0], [[0.4, 0], [3.6, 1.6], [3.9, 1.6], [3.4, 2], [0.01, 0.7]], TIN)).rod([7, 41.6, 3], [7, 44.4, 3], 0.4, DULL);
  }, k => {   // glass-fronted house with solar panels
    k.box([8, 0, 0], [14, 11, 16], PALE).box([8, 11, 0], [15.6, 1.6, 17.6], OWNPLASTIC).box([8, 1.4, 8], [10.4, 7.6, 0.7], CLEAR, { bevel: 0 }); k.box([-6, 0, 0], [16, 19, 19], GREY).box([-6, 19, 0], [17.6, 1.6, 20.6], OWNPLASTIC);
    k.box([-6, 1, 9.5], [12, 7.4, 0.7], SMOKED, { bevel: 0 }).box([-6, 11, 9.5], [12, 5.4, 0.7], CLEAR, { bevel: 0 }).box([-6, 1, 9.8], [0.7, 15.4, 0.7], DARK, { bevel: 0 }); k.at([-6, 20.8, 0], [-24, 0, 0], k => { k.box([0, 1.6, 0], [12.4, 0.8, 9.4], TIN).box([0, 2.3, 0], [11.6, 0.3, 8.6], clear('#2c4478'), { bevel: 0 }); for (const x of [-3, 0, 3]) k.box([x, 2.5, 0], [0.25, 0.2, 8.6], TIN, { bevel: 0 }); }); tuft(k, 13, 2, 11);
  }, k => {   // a tower of clear plastic
    k.box([0, 0, 0], [18, 54, 18], SMOKED).box([0, 0, 0], [19.4, 6, 19.4], GREY); for (let f = 1; f < 7; f++) k.box([0, 6 + f * 7, 0], [19, 1.1, 19], PALE, { bevel: 0.25 }); for (const x of [-9, 0, 9]) k.box([x, 0, 9.1], [1.2, 54, 0.8], PALE, { bevel: 0 }); for (const z of [-9, 0, 9]) k.box([9.1, 0, z], [0.8, 54, 1.2], PALE, { bevel: 0 });
    k.box([0, 54, 0], [20, 3, 20], OWNPLASTIC).rod([4, 57, 3], [4, 67, 3], 0.45, TIN, { n: 6 }).ball([4, 67, 3], 1, plastic('#c23a2c')); door(k, 0, 0, 9.8, 6, 5, DARK);
  }],
];

// ------------------------------------------------------------------ capitals
const KEEPS = [
  k => {   // castle of building blocks: arch, walls, four turned towers, a cloth flag on top
    const S = PINE, W = 27, D = 15; k.box([0, 0, -D], [2 * W, 17, 6], BEECH).box([-W, 0, 0], [6, 17, 2 * D], S).box([W, 0, 0], [6, 17, 2 * D], S);
    for (const s of [-1, 1]) k.box([s * 16.5, 0, D], [21, 17, 6], S); k.at([0, 0, D], k => { k.prism([[-6, 9], [-4.6, 12], [0, 13.6], [4.6, 12], [6, 9], [6, 17], [-6, 17]], -3.4, 3.4, RED); for (const x of [-3.2, 0, 3.2]) k.rod([x, 0, 0], [x, 13, 0], 0.55, OAK, { n: 5 }); k.box([0, 4.6, 0], [11.6, 0.9, 0.9], OAK, { bevel: 0.1 }).box([0, 9, 0], [11.6, 0.9, 0.9], OAK, { bevel: 0.1 }); });
    battlements(k, 0, 0, 2 * W + 6, 2 * D + 6, 17, S, 4.4); k.box([0, 0, -2], [23, 42, 15], CREAM).box([0, 42, -2], [25, 2, 17], RED); battlements(k, 0, -2, 25, 17, 44, CREAM, 4.4);
    door(k, 0, 21, 5.6, 5, 8, BROWN, true); for (const x of [-7.6, 7.6]) win(k, x, 27, 5.5, 2.4, 6, { frame: BROWN }); win(k, -2, 30, 11.5, 2.4, 6, { side: 1, frame: BROWN }); flag(k, 0, 44, -2, 25, 15);
    for (const [x, z] of [[-W, -D], [W, -D], [-W, D], [W, D]]) k.lathe([x, 0, z], [[0, 0], [7.4, 0], [7.4, 2.4], [6.2, 3], [6.2, 23], [7.2, 24], [7.2, 27], [0, 27]], BEECH).cone([x, 27, z], 8.2, 16, OWN).ball([x, 43, z], 1.4, BRASS); for (const x of [-15.5, 15.5]) k.sheet([[15, 0], [9, 0], [3.4, 0]].map(([y]) => [-3, 0, 3].map(u => [x + u, y + (y < 4 && !u ? 2 : 0), D + 3.4])), OWNCLOTH);
  },
  k => {   // painted palace on a green, inside a low star of card, with a turned dome
    k.box([0, 0, 0], [62, 8, 36], STONE).box([0, 8, 0], [58, 0.6, 32], cloth('#5f7a3a')); battlements(k, 0, 0, 62, 36, 8, STONE, 4); for (const [x, z] of [[-31, 18], [31, 18], [-31, -18], [31, -18]]) k.at([x, 0, z], [0, 45, 0], k => k.box([0, 0, 0], [13, 11, 13], DARKSTONE)).cyl([x, 11, z], 2, 1.6, OAK).at([x, 13.6, z], [82, x < 0 ? -35 : 35, 0], k => k.cyl([0, -2, 0], 1.5, 9, BRASS, { top: 1.1 }));
    k.box([0, 8, -2], [42, 24, 17], WHITE).box([0, 8, -2], [43, 2, 18], DARKSTONE).box([0, 19.6, -2], [42.8, 1.2, 17.8], CREAM); k.box([0, 8, 7], [15, 26, 5], WHITE).prism([[-8.6, 34], [8.6, 34], [0, 40]], 6, 10, CREAM);
    for (const x of [-17.4, -11.6, 11.6, 17.4]) for (const y of [11.6, 22.4]) win(k, x, y, 6.5, 3.4, 6, { cross: 1, frame: CREAM }); door(k, 0, 8, 9.6, 5.6, 10, OWNDARK, true); for (const x of [-4.6, 4.6]) win(k, x, 23, 9.5, 3, 6, { cross: 1, frame: CREAM }); for (const z of [-6, 2]) for (const y of [11.6, 22.4]) win(k, z, y, 21, 3.2, 6, { side: 1, frame: CREAM });
    k.roof([0, 32, -2], [45, 9, 21], OWNROOF, { flat: 6 }).cyl([0, 38, -1], 8, 8, WHITE).cyl([0, 45.6, -1], 9, 1.6, CREAM).ball([0, 47, -1], 8, OWN, { from: 0, tall: 0.95 }).cyl([0, 54, -1], 1.6, 3.4, BRASS); flag(k, 0, 57, -1, 14, 10); k.at([0, 0, 18.2], k => k.prism(arch(8.6, 7), -1, 0.6, BROWN));
  },
  k => {   // tinplate town hall with a clock tower
    k.box([0, 0, 0], [58, 23, 24], brick('#a4553c')).box([0, 0, 0], [59, 2.4, 25], STONE).box([0, 11, 0], [58.8, 1.4, 24.8], CREAM, { bevel: 0.2 }).box([0, 22, 0], [60, 2, 26], CREAM, { bevel: 0.4 }); for (const x of [-24.6, -18.8, -13, 13, 18.8, 24.6]) { win(k, x, 3.8, 12, 3.6, 5.6, { cross: 1, pane: LIT }); win(k, x, 13.6, 12, 3.6, 6, { cross: 1 }); } for (const z of [-6, 1, 8]) for (const y of [3.8, 13.6]) win(k, z, y, 29, 3.4, 5.6, { side: 1 });
    k.roof([0, 24, 0], [60, 9, 27], OWNROOF, { flat: 5 }).box([0, 0, 13], [18, 3, 7], STONE); for (const x of [-7.2, -2.4, 2.4, 7.2]) k.cyl([x, 3, 15], 1.2, 14, WHITE); k.box([0, 17, 14], [19, 2.4, 6], WHITE).prism([[-9.8, 19.4], [9.8, 19.4], [0, 25]], 12, 17, WHITE); door(k, 0, 3, 12.4, 6, 10, OWNDARK, true);
    k.box([0, 24, 1], [15, 28, 14], STONE).box([0, 51, 1], [17.4, 2.6, 16.4], CREAM); k.at([0, 42.6, 8.1], [90, 0, 0], k => k.cyl([0, 0, 0], 5.4, 0.9, BRASS).cyl([0, 0.9, 0], 4.6, 0.2, print('#ece4cf'))).box([0, 42.6, 9.3], [0.7, 3.6, 0.2], BLACK, { bevel: 0 }).at([0, 42.6, 9.4], [0, 0, -110], k => k.box([0, 0, 0], [0.7, 2.8, 0.2], BLACK, { bevel: 0 })); win(k, 0, 28, 8, 4, 6, { pane: LIT });
    k.at([0, 53.6, 1], [0, 45, 0], k => k.lathe([0, 0, 0], [[0, 0], [11, 0], [0.3, 15]], OWNTIN, { n: 4 })); flag(k, 0, 67, 1, 10, 9);
  },
  k => {   // white plastic capitol: two wings, a colonnade and a dome in the nation's colour
    for (const s of [-1, 1]) { k.box([s * 22, 0, 0], [22, 18, 21], PALE).box([s * 22, 18, 0], [23.4, 1.8, 22.4], GREY); for (let i = 0; i < 4; i++) for (const y of [3, 10.6]) k.box([s * 22 - 7.5 + i * 5, y, 10.4], [3.4, 5.4, 0.7], SMOKED, { bevel: 0 }); }
    for (const z of [-5, 1, 7]) for (const y of [3, 10.6]) k.box([33, y, z - 1], [0.7, 5.4, 3.6], SMOKED, { bevel: 0 }); k.box([0, 0, 0], [25, 23, 22], PALE).box([0, 0, 14], [28, 2, 9], GREY).box([0, 0, 19], [22, 1, 3], GREY); for (let i = 0; i < 6; i++) k.cyl([-10.5 + i * 4.2, 2, 15.4], 1.2, 15.4, PALE); k.box([0, 17.4, 14], [27, 3.2, 8], PALE).prism([[-14.4, 20.6], [14.4, 20.6], [0, 27]], 10, 18, PALE); door(k, 0, 2, 11, 6, 10, SMOKED);
    k.box([0, 8, 18.1], [16, 2.2, 0.5], OWNPLASTIC); k.cyl([0, 23, 0], 11.6, 4, GREY).cyl([0, 27, 0], 10, 8, PALE); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; k.box([cos(a) * 10, 28.4, sin(a) * 10], [1.6, 5, 1.6], SMOKED, { ry: -a * 57.3, bevel: 0 }); }
    k.cyl([0, 35, 0], 11.2, 1.6, PALE).ball([0, 36.4, 0], 10.4, OWNPLASTIC, { from: 0, tall: 0.98 }).cyl([0, 46, 0], 2.4, 4, PALE); flag(k, 0, 50, 0, 13, 10);
  },
];

// ------------------------------------------------------------------ military
const BARRACKS = [
  k => {   // long hall of blocks behind a palisade of matches, with a rack of spears
    k.box([-3, 0, -3], [40, 14, 18], OAK); for (let j = 0; j < 4; j++) k.rod([-23.6, 1.8 + j * 3.5, 6.2], [17.6, 1.8 + j * 3.5, 6.2], 1.7, j & 1 ? BEECH : PINE); door(k, -3, 0, 7.6, 9, 9.6, BROWN); k.roof([-3, 14, -3], [45, 13, 25], OWNROOF);
    for (let i = 0; i < 9; i++) match(k, [3 + i * 2.6, 0, 15 + (i % 2) * 0.4], [3 + i * 2.6, 9.6 + (i * 5 % 3) * 0.5, 15 + (i % 2) * 0.4]); k.rod([1.6, 5.4, 16.2], [25.6, 5.4, 16.2], 0.7, string()); for (const x of [-17, -13.4, -9.8]) k.rod([x, 0, 14.6], [x + 0.8, 17, 12], 0.5, MATCH, { n: 5 }).cone([x + 0.8, 16.6, 12], 1.1, 3.4, TIN);
    k.rod([-22, 0, 14], [-22, 11, 14], 0.8, OAK).rod([-25.4, 7.4, 14], [-18.6, 7.4, 14], 0.6, OAK).ball([-22, 12.4, 14], 2.2, string('#d8b45e')); flag(k, 18, 14, 2, 21, 12);
  },
  k => {   // painted stone barracks with a drill yard, stacked muskets and a cannon
    k.box([-2, 0, -4], [44, 15, 19], CREAM).box([-2, 0, -4], [45, 2.4, 20], DARKSTONE).roof([-2, 15, -4], [47.4, 10, 23], OWNROOF); for (let i = 0; i < 6; i++) if (i !== 3) win(k, -19 + i * 6.8, 5, 5.5, 3.4, 5.4, { cross: 1 }); door(k, 1.4, 0, 5.7, 5.6, 9.4, OWNDARK, true); for (const x of [-14, 12]) k.box([x, 18, -4], [3.6, 9, 3.6], RED);
    for (const x of [-15, 8]) for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.4; k.rod([x + cos(a) * 3, 0, 14 + sin(a) * 2.4], [x - cos(a) * 0.6, 12, 14 - sin(a) * 0.4], 0.55, OAK, { n: 5 }); } k.at([22, 4, 11], [78, 34, 0], k => k.cyl([0, -3, 0], 1.9, 11, BRASS, { top: 1.4 })); for (const s of [-1, 1]) k.at([22 + s * 2.4, 3.4, 11 - s * 1.6], [0, 34, 90], k => k.cyl([0, -0.5, 0], 3.4, 1, BEECH)); flag(k, 20, 15, 1, 19, 12);
  },
  k => {   // printed brick barracks behind a wall of sandbags (dried beans in cloth)
    k.box([-2, 0, -4], [44, 19, 19], brick('#a4553c')).box([-2, 9, -4], [44.8, 1.2, 19.8], CREAM, { bevel: 0.2 }).roof([-2, 19, -4], [47, 8, 23], OWNROOF); for (let i = 0; i < 5; i++) { win(k, -18 + i * 8, 2.6, 5.5, 4, 5.4, { cross: 1, pane: LIT }); win(k, -18 + i * 8, 11.4, 5.5, 4, 5, { cross: 1 }); }
    for (let j = 0; j < 2; j++) for (let i = 0; i < 7 - j; i++) k.at([-20 + i * 6.2 + j * 3, j * 3, 15], k => k.ball([0, 1.7, 0], 3.4, cloth('#b39a68'), { tall: 0.5, oval: 0.62 })); flag(k, 21, 19, 2, 18, 12); k.cyl([14, 22, -6], 2, 11, TIN);
  },
  k => {   // half a tin can for a hut, a wire mast and a fence of paper clips
    k.at([-6, 0, -3], [0, 0, 0], k => k.prism([...Array(15)].map((_, i) => { const a = i / 14 * PI; return [cos(a) * 14, sin(a) * 14]; }), -12, 12, waved('#6d7752', { coat: 1, rough: 0.4 }), { bevel: 0.4 })); for (const z of [-9, -1, 7]) k.at([-6, 0, z], k => k.prism([...[...Array(13)].map((_, i) => { const a = i / 12 * PI; return [cos(a) * 14.6, sin(a) * 14.6]; }), ...[...Array(13)].map((_, i) => { const a = (12 - i) / 12 * PI; return [cos(a) * 13.6, sin(a) * 13.6]; })], -0.6, 0.6, OWNTIN, { bevel: 0.2 }));
    door(k, -6, 0, 9.3, 9, 9, DARK); for (const s of [-1, 1]) win(k, -6 + s * 8.6, 4.4, 9.2, 3.2, 3.2, { pane: CLEAR, frame: DARK }); k.box([17, 0, -4], [14, 10, 14], GREY).box([17, 10, -4], [15.4, 1.6, 15.4], OWNPLASTIC).box([17, 3.4, 3.2], [9, 4, 0.6], CLEAR, { bevel: 0 });
    for (const [dx, dz] of [[-2, -1.4], [2, -1.4], [0, 2]]) k.rod([17 + dx, 11.6, -4 + dz], [17, 36, -4], 0.4, TIN, { n: 5 }); for (const y of [17, 22, 27]) k.at([17, y, -4], k => k.lathe([0, 0, 0], [[1.7 - (y - 17) * 0.09, 0], [2 - (y - 17) * 0.09, 0.4], [1.7 - (y - 17) * 0.09, 0.8]], TIN, { n: 6 })); k.ball([17, 36.6, -4], 1.3, plastic('#c23a2c'));
    for (let i = 0; i < 9; i++) k.rod([-24 + i * 6, 0, 16], [-24 + i * 6, 6.6, 16], 0.45, TIN, { n: 5 }); for (const y of [2.6, 5.8]) k.rod([-24.4, y, 16], [24.4, y, 16], 0.32, TIN, { n: 5 }); flag(k, -24, 0, 4, 32, 12);
  },
];
const FORTS = [
  k => {   // watchtower: a stack of cotton reels with block battlements
    k.lathe([0, 0, 0], [[0, 0], [13, 0], [13, 3], [10.4, 4], [10.4, 33], [12.6, 34.6], [12.6, 38], [0, 38]], PINE); for (const y of [12, 21, 30]) k.lathe([0, y, 0], [[10.4, 0], [11.1, 0.4], [11.1, 1.2], [10.4, 1.6]], OWN);
    for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + 0.17; k.box([cos(a) * 10.6, 38, sin(a) * 10.6], [4, 4.4, 3], BEECH, { ry: 90 - a * 57.3 }); } door(k, 0, 0, 12.4, 6, 9.4, BROWN, true); win(k, 0, 23, 10, 2, 6, { frame: BROWN }); flag(k, 0, 38, 0, 18, 12); for (const s of [-1, 1]) match(k, [s * 14, 0, 8], [s * 14, 9, 8]);
  },
  k => {   // star bastion in painted wood with brass cannon
    const star = (r, q) => [...Array(8)].map((_, i) => { const a = i / 8 * PI * 2 + PI / 8 * 0; return [cos(a) * (i & 1 ? q : r), sin(a) * (i & 1 ? q : r)]; });
    k.at([0, 0, 0], [-90, 0, 0], k => k.prism(star(21, 13), 0, 11, STONE)).at([0, 11, 0], [-90, 0, 0], k => k.prism(star(19.6, 12), 0, 0.7, cloth('#5f7a3a'), { bevel: 0.1 })).at([0, 4, 0], [-90, 0, 0], k => k.prism(star(21.6, 13.4), 0, 1.4, DARKSTONE, { bevel: 0.2 }));
    k.cyl([0, 11, 0], 7, 13, CREAM).cyl([0, 23, 0], 8, 1.8, DARKSTONE).cone([0, 24.8, 0], 8.6, 9, OWN); door(k, 0, 11, 6.8, 4, 7, BROWN, true); for (const a of [-40, 40, -130, 130]) k.at([sin(a * PI / 180) * 11, 12.4, cos(a * PI / 180) * 11], [0, a, 0], k => k.box([0, 0, 0], [3.4, 1.6, 5], OAK).at([0, 2.6, -2], [84, 0, 0], k => k.cyl([0, 0, 0], 1.5, 11, BRASS, { top: 1.1 }))); flag(k, 0, 33, 0, 13, 11);
  },
  k => {   // blockhouse of grey card with gun slits, sandbags in front
    k.box([0, 0, -2], [34, 17, 22], GREYCARD).box([0, 17, -2], [37, 2.4, 25], painted('#8f8d86')).box([0, 9.4, 9.2], [25, 2.6, 0.7], BLACK, { bevel: 0 }).box([17.1, 9.4, -2], [0.7, 2.6, 13], BLACK, { bevel: 0 }).box([0, 19.4, -3], [16, 8.6, 13], GREYCARD).box([0, 28, -3], [18, 1.8, 15], OWN).box([0, 23.6, 3.7], [10, 1.8, 0.6], BLACK, { bevel: 0 });
    for (const x of [-7, 5]) k.at([x, 10.6, 8.6], [90, 0, 0], k => k.cyl([0, 0, 0], 0.9, 6.6, IRON)); for (let j = 0; j < 2; j++) for (let i = 0; i < 6 - j; i++) k.at([-15.4 + i * 6.2 + j * 3, j * 3, 15.6], k => k.ball([0, 1.7, 0], 3.4, cloth('#b39a68'), { tall: 0.5, oval: 0.62 })); flag(k, 13, 19.4, -8, 17, 12);
  },
  k => {   // moulded bunker with a turning gun and a radar dish
    k.at([0, 0, 0], [0, 0, 0], k => k.prism([[-22, 0], [22, 0], [17, 11], [-17, 11]], -15, 13, GREY, { bevel: 0.8 })).box([0, 4.6, 13], [24, 2.4, 0.8], BLACK, { bevel: 0 }).box([0, 11, -1], [31, 1.2, 25], OWNPLASTIC); k.cyl([-3, 12.2, 0], 9, 2, DARK).lathe([-3, 14, 0], [[0, 0], [8, 0], [7.4, 5], [5, 7.4], [0, 7.4]], OLIVE);
    k.at([-3, 18, 3], [82, -26, 0], k => { for (const s of [-1.4, 1.4]) k.cyl([s, 2, 0], 0.9, 16, DARK).cyl([s, 16, 0], 1.2, 2.4, BLACK); }); k.rod([12, 12, -6], [12, 23, -6], 0.8, TIN).at([12, 23, -6], [58, 22, 0], k => k.lathe([0, 0, 0], [[0.4, 0], [6.6, 2.2], [7, 2.2], [6.4, 3], [0.01, 1.2]], PALE).rod([0, 1, 0], [0, 6, 0], 0.35, TIN, { n: 5 })); flag(k, -15, 12, -9, 18, 12); if (!k.fine) for (const [x, z] of [[-14, 10], [14, 10], [-14, -11], [14, -11]]) k.screw([x, 12.2, z], [0, 1, 0], 1.1);
  },
];

// ------------------------------------------------------------------ trade and industry
const stripes = (k, x, y, z, w, d, n) => { for (let i = 0; i < n; i++) k.at([x + (i + 0.5) * w / n, y, z], [24, 0, 0], k => k.box([0, 0, 0], [w / n - 0.1, 0.7, d], i & 1 ? cloth('#e4dcc8') : OWNCLOTH, { bevel: 0.12 })); };
function stall(k, x, z, ry = 0) {
  k.at([x, 0, z], [0, ry, 0], k => { k.box([0, 0, 0], [15, 5.4, 6.4], PINE); for (const s of [-1, 1]) k.rod([s * 7, 0, 3.6], [s * 7, 12.4, 3.6], 0.6, MATCH, { n: 5 }).rod([s * 7, 0, -3], [s * 7, 15.4, -3], 0.6, MATCH, { n: 5 }); stripes(k, -8.4, 13, 1, 16.8, 10.4, 6); const F = [plastic('#b8412f'), plastic('#d39a2b'), plastic('#7a9440')]; for (let i = 0; i < 9; i++) k.ball([-5.4 + (i % 5) * 2.7, 6.2 + (i > 4 ? 1.4 : 0), i > 4 ? 0 : 1.2], 1.25, F[i % 3]); });
}
const MARKETS = [
  k => { ground(k, 54, 34, sand('#b28f5e'), 2); stall(k, -13, 5, 6); stall(k, 11, 7, -7); k.lathe([0, 0, -10], [[0, 0], [6, 0], [6, 6.4], [4.6, 6.4], [4.6, 3], [0.01, 3]], cork()); for (const s of [-1, 1]) k.rod([s * 5.4, 5, -10], [s * 5.4, 17, -10], 0.8, OAK); k.roof([0, 16.4, -10], [16, 7, 12], OWNROOF); barrel(k, -23, -3); barrel(k, -21, -10, 0.85); crate(k, 23, -3, 6); crate(k, 22, -11, 5, 0, BEECH, -20); },
  k => { ground(k, 56, 36, card('#a79b84'), 3); k.box([0, 0, -9], [44, 18, 13], CREAM).box([0, 0, -9], [45, 2.4, 14], DARKSTONE).roof([0, 18, -9], [47, 9, 17], OWNROOF); for (let i = 0; i < 4; i++) k.at([-15.6 + i * 10.4, 2, -2.4], k => k.prism(arch(6.8, 11.4), -0.3, 0.5, BROWN, { bevel: 0.15 })); k.box([0, 24, -9], [8, 9, 8], WHITE).at([0, 33, -9], [0, 45, 0], k => k.lathe([0, 0, 0], [[0, 0], [6.6, 0], [0.2, 9]], OWN, { n: 4 })).at([0, 29, -4.9], [90, 0, 0], k => k.cyl([0, 0, 0], 2.4, 0.4, BRASS)); stall(k, -14, 9, 5); stall(k, 12, 10, -6); barrel(k, 25, 4); },
  k => { k.box([0, 0, -3], [48, 23, 18], brick('#a4553c')).box([0, 11.4, -3], [48.8, 1.4, 18.8], CREAM, { bevel: 0.2 }).roof([0, 23, -3], [51, 6, 21], OWNROOF, { flat: 6 }); for (const x of [-12.4, 12.4]) { k.box([x, 1.2, 6.2], [19, 8.4, 0.7], LIT, { bevel: 0 }).box([x, 1.2, 6.6], [0.7, 8.4, 0.5], OAK, { bevel: 0 }); stripes(k, x - 10.4, 9.4, 9.6, 20.8, 7.6, 8); } for (const x of [-18, -9, 0, 9, 18]) win(k, x, 14.4, 6, 4, 5.4, { cross: 1 }); k.box([0, 12.4, 7], [21, 4, 0.8], OWNDARK); if (k.fine < 2) for (let i = 0; i < 7; i++) k.box([-7.4 + i * 2.5, 13.4, 7.5], [1.5, 2, 0.2], CREAM, { bevel: 0 }); crate(k, -21, 13, 5); barrel(k, 20, 14, 0.9); },
  k => { ground(k, 60, 38, plastic('#6f7479'), 4); k.box([0, 0, -5], [54, 18, 22], PALE).box([0, 18, -5], [55.4, 1.6, 23.4], GREY).box([0, 1, 6.2], [47, 9.4, 0.8], CLEAR, { bevel: 0 }); for (let i = 0; i < 9; i++) k.box([-23.4 + i * 5.85, 1, 6.7], [0.7, 9.4, 0.7], DARK, { bevel: 0 }); k.box([0, 11.6, 6.6], [55, 4.6, 1.6], OWNPLASTIC); for (let i = 0; i < 5; i++) if (k.fine < 2) k.box([-8 + i * 4, 12.8, 7.5], [2.6, 2.2, 0.4], PALE, { bevel: 0.1 }); k.box([-12, 19.6, -7], [11, 4, 8], GREY).box([10, 19.6, -5], [8, 3, 7], GREY); for (const x of [-22, -9, 9, 22]) k.rod([x, 0, 15], [x, 12, 15], 0.5, TIN, { n: 6 }).ball([x, 12.6, 15], 1.4, LIT); },
];
const WORKSHOPS = [
  k => { ground(k, 46, 32, sand('#a5835a'), 5); k.box([-4, 0, -3], [31, 14, 17], STONE).box([-10, 0, 5.4], [13, 9.6, 0.8], BLACK, { bevel: 0 }).ball([-10, 1.6, 6], 3.4, plastic('#e06a1e'), { tall: 0.6 }).ball([-9, 2.4, 6.6], 1.8, plastic('#f0b33a')); win(k, 5, 5, 5.5, 4, 4, { frame: BROWN, pane: LIT }); k.roof([-4, 14, -3], [35, 10, 22], OWNROOF).box([6, 14, -5], [7, 18, 7], cork('#9c7450')); k.box([18, 0, 10], [5, 3.6, 5], OAK).at([18, 3.6, 10], k => k.prism([[-6, 2], [-2.6, 2], [-2, 0], [2.6, 0], [3, 2], [4, 3.6], [-3.4, 3.6]], -1.7, 1.7, IRON, { bevel: 0.3 })); k.sheet([12, 7, 2.4].map(y => [-3, 0, 3].map(u => [11.7, y, -3 + u])), OWNCLOTH); },
  k => {   // windmill turned from one piece, sails of paper on matchsticks (the sails turn: see parts)
    k.box([13, 0, -1], [18, 9, 15], CREAM).roof([13, 9, -1], [21, 7, 18.5], OWNROOF); k.lathe([-8, 0, 0], [[0, 0], [11.4, 0], [11.4, 2.4], [10, 3], [7.4, 30], [0, 30]], WHITE).lathe([-8, 30, 0], [[0, 0], [8.8, 0], [8.8, 1.4], [6.8, 6], [0.01, 11]], OWN); door(k, -8, 2, 10, 5, 9, BROWN, true); win(k, -8, 17, 8.3, 3.4, 4, { frame: BROWN, pane: LIT }); k.rod([-8, 32, 5], [-8, 32, 12], 1.4, OAK);
    k.part('sails', [-8, 32, 12.4], k => { k.ball([0, 0, 0.6], 2, BRASS); for (let i = 0; i < 4; i++) k.at([0, 0, 0], [0, 0, i * 90 + 20], k => { k.rod([0, 0, 0], [0, 23, 0], 0.7, MATCH, { n: 5 }); k.sheet([5, 14, 22].map(y => [0.6, 3, 5.6].map((u, j) => [u, y, -0.6 + j * 0.7])), i & 1 ? cloth('#e4dcc8') : OWNCLOTH); if (!k.fine) for (const y of [5, 10.6, 16.3, 22]) k.rod([0, y, 0], [5.8, y, 0.8], 0.3, MATCH, { n: 4 }); }); }); crate(k, 14, 12, 5); crate(k, 20, 11, 4, 0, BEECH, 30);
  },
  k => {   // printed-card factory with a saw-tooth roof and two thread-reel stacks
    k.box([-2, 0, -2], [44, 17, 20], brick('#a4553c')).box([-2, 16, -2], [45, 1.8, 21], OWN); for (let i = 0; i < 5; i++) { k.at([-19.4 + i * 8.7, 3, 8], k => k.prism(arch(5.4, 9.4), -0.3, 0.5, LIT, { bevel: 0.1 })); } for (let i = 0; i < 4; i++) k.at([-24 + i * 11, 17.6, 0], k => k.prism([[0, 0], [11, 0], [0, 8]], -11.6, 7.6, OWNROOF)).box([-24.2 + i * 11, 18.2, -2], [0.6, 6.4, 17], CLEAR, { bevel: 0 });
    stack(k, 13, 16, -7, 27, 3.4, brick('#8d4430'), CREAM); stack(k, 4, 16, -8, 21, 3, brick('#8d4430'), CREAM); k.lathe([23, 0, 6], [[0, 0], [4.6, 0], [4.6, 11], [3.6, 13], [0, 13]], TIN);
  },
  k => {   // plastic plant with soda-can silos and a striped stack
    for (const x of [-22, -12]) k.lathe([x, 0, -5], [[0, 0], [5.2, 0], [5.6, 1.4], [5.6, 19], [4.4, 22], [0, 22]], TIN).lathe([x, 7, -5], [[5.7, 0], [5.75, 7]], OWNTIN); k.box([8, 0, 0], [33, 15, 20], PALE).box([8, 15, 0], [34.4, 1.8, 21.4], OWNPLASTIC).box([10, 6.4, 10.1], [25, 5, 0.7], CLEAR, { bevel: 0 }).box([-3, 0, 10.2], [8, 6, 0.7], DARK, { bevel: 0 });
    k.rod([-14, 18, -3], [-4, 13, -2], 1.2, DARK); k.cyl([16, 16.8, -4], 2.8, 18, PALE, { top: 2.4 }).cyl([16, 26, -4], 2.85, 3, plastic('#c23a2c')).cyl([16, 32, -4], 2.7, 3, plastic('#c23a2c')); k.box([-22, 0, 12], [7, 5, 6], GREY).box([4, 16.8, 3], [8, 3, 6], GREY); if (!k.fine) for (const x of [-6, 22]) for (const z of [-8, 8]) k.screw([x, 16.8, z], [0, 1, 0], 1.1);
  },
];
export const SMOKES = { workshop: [[6, 34, -5], null, [13, 45, -7], [16, 36, -4]], barracks: [null, null, null, null], camp: [[-3, 9, 9]] };   // where cotton comes out of the stacks

const cranes = (k, x, z, h, reach, post, paint) => { k.rod([x, 0, z], [x, h, z], post, paint).rod([x, h - 2, z], [x + reach, h + 3, z + 7], post * 0.8, paint).rod([x, h * 0.55, z], [x + reach * 0.55, h + 0.6, z + 3.8], post * 0.6, paint).rod([x + reach, h + 2.6, z + 7], [x + reach, 11, z + 7], 0.3, string(), { n: 4 }); crate(k, x + reach, z + 7, 5, 5.6); };
const HARBOURS = [
  k => { ground(k, 54, 34, sand('#c0a06c'), 6); k.box([-10, 0, -3], [28, 11, 18], OAK); for (let j = 0; j < 3; j++) k.rod([-25.6, 1.8 + j * 3.6, 6.2], [5.6, 1.8 + j * 3.6, 6.2], 1.7, j & 1 ? BEECH : PINE); k.box([-10, 0, 7.2], [13, 9.6, 0.8], BLACK, { bevel: 0 }).at([-10, 0, 8], k => k.prism([[-4.6, 5.6], [0, 0.4], [4.6, 5.6], [0, 4]], 0, 2.4, PINE)); k.roof([-10, 11, -3], [33, 12, 24], OWNCARD); for (const x of [11, 24]) k.rod([x, 0, 8], [x, 14, 8], 0.8, MATCH, { n: 5 }); k.rod([10, 13.4, 8], [25, 13.4, 8], 0.6, MATCH, { n: 5 }); for (let i = 0; i < 6; i++) k.rod([12 + i * 2.2, 13.2, 8], [12.6 + i * 1.9, 3, 8.4], 0.22, string(), { n: 4 }); for (let j = 0; j < 4; j++) k.rod([12, 5 + j * 2.4, 8.3], [23, 5 + j * 2.4, 8.3], 0.22, string(), { n: 4 }); barrel(k, 13, -6); crate(k, 20, -7, 5); flag(k, 5, 10, 4, 18, 11); },
  k => { ground(k, 56, 34, card('#a79b84'), 7); k.box([-11, 0, -3], [29, 17, 18], CREAM).box([-11, 0, -3], [30, 2.4, 19], DARKSTONE).roof([-11, 17, -3], [32, 10, 22], OWNROOF); door(k, -11, 0, 6.2, 8, 9.6, BROWN, true); win(k, -11, 12, 6, 4, 4, { pane: BROWN }); for (const x of [-20, -2]) win(k, x, 6, 6, 3.4, 4.6, { cross: 1 }); cranes(k, 13, -3, 23, 11, 1.6, BEECH); k.box([13, 0, -3], [6, 2.6, 6], DARKSTONE); barrel(k, 8, 12); barrel(k, 13.6, 12.6, 0.85); crate(k, 0, 12, 5); flag(k, 5.4, 17, 4, 16, 11); },
  k => { ground(k, 56, 34, card('#8d877a'), 8); k.box([-13, 0, -3], [25, 20, 17], brick('#a4553c')).box([-13, 19.4, -3], [26, 1.6, 18], OWN).roof([-13, 21, -3], [26, 6, 18], OWNROOF, { flat: 5 }); for (const x of [-21, -13, -5]) { win(k, x, 3, 5.5, 4, 6, { pane: LIT, cross: 1 }); win(k, x, 12.4, 5.5, 4, 4.6, { cross: 1 }); } for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) k.rod([14 + a, 0, -3 + b], [14 + a * 0.4, 25, -3 + b * 0.4], 0.6, IRON, { n: 5 }); for (const y of [5, 11, 17]) for (const s of [-1, 1]) k.rod([14 - 2.6 * s, y, 0.4 - y * 0.05], [14 + 2 * s, y + 5, -0.6 - y * 0.05], 0.35, IRON, { n: 4 }); k.box([14, 25, -3], [7, 5.4, 7], OWNTIN).rod([16, 28, -2], [27, 26, 7], 0.8, IRON).rod([27, 26, 7], [27, 11, 7], 0.3, string(), { n: 4 }); crate(k, 27, 7, 5, 5.6); crate(k, 4, 12, 5.6); crate(k, 11, 12.6, 5, 0, BEECH, -14); flag(k, -1, 21, 3, 14, 11); },
  k => { ground(k, 60, 38, plastic('#8b9095'), 9); k.box([-20, 0, -5], [17, 14, 16], PALE).box([-20, 14, -5], [18.4, 1.6, 17.4], OWNPLASTIC).box([-20, 7, 3.2], [13, 4.6, 0.7], CLEAR, { bevel: 0 }); const box = (x, y, z, p) => k.box([x, y, z], [13, 6, 6], { ...waved('#ffffff', { coat: 1, rough: 0.35 }), ...p }, { bevel: 0.3 }), G = { col: '#8a9198' }, T = { col: '#ffffff', tint: 1 }, B = { col: '#b08a55' }; box(-3, 0, -9, G); box(-3, 6, -9, T); box(13, 0, -9, B); box(13, 6, -9, G); box(-3, 0, 0, T); box(13, 0, 1, T); box(4, 0, 11, B); for (const x of [6, 25]) for (const z of [-13, 9]) k.rod([x, 0, z], [x, 28, z], 1.2, DARK); k.box([15.4, 28, -2], [24, 2.6, 25], OWNPLASTIC).box([14, 24, 3], [6, 4, 6], PALE).rod([14, 24, 3], [14, 13, 3], 0.35, TIN, { n: 4 }); box(14, 8, 3, G); flag(k, -26, 15, -9, 12, 10); },
];
const rows = (k, x, z, w, d, crop, soil, tall = 3) => { k.box([x, 0, z], [w, 1.2, d], soil, { bevel: 0.4 }); for (let i = 0; i < Math.floor(d / 3.6); i++) k.box([x, 1, z - d / 2 + 2 + i * 3.6], [w - 2, tall, 1.7], crop, { bevel: k.fine ? 0 : 0.6 }); };
const EARTH = card('#6f4e31'), WHEAT = sand('#d0a748'), GREENS = sand('#6f8a3a');
const FARMS = [
  k => { rows(k, -19, 9, 22, 15, WHEAT, EARTH); rows(k, -19, -9, 22, 16, GREENS, EARTH, 2.4); k.box([9, 0, -3], [22, 11, 17], OAK); for (let j = 0; j < 3; j++) k.rod([-3.4, 1.8 + j * 3.6, 5.6], [21.4, 1.8 + j * 3.6, 5.6], 1.7, j & 1 ? PINE : BEECH); door(k, 9, 0, 7, 8, 9, BROWN); k.roof([9, 11, -3], [27, 12, 23], OWNCARD); k.cone([23, 0, 12], 5, 9, string('#d8b45e'), { n: 14 }); for (let i = 0; i < 6; i++) match(k, [-4 + i * 5, 0, 16], [-4 + i * 5, 5.6, 16]); k.rod([-5, 3.8, 16.4], [22, 3.8, 16.4], 0.5, string()); },
  k => { rows(k, -19, 9, 22, 15, WHEAT, EARTH); rows(k, -19, -9, 22, 16, GREENS, EARTH, 2.4); k.box([8, 0, -3], [22, 14, 17], CREAM).box([8, 0, -3], [23, 2.2, 18], DARKSTONE).roof([8, 14, -3], [25, 10, 21], OWNROOF); door(k, 8, 0, 5.6, 8, 10, BROWN, true); k.lathe([24, 0, 4], [[0, 0], [4.4, 0], [3.4, 18], [0, 18]], WHITE).cone([24, 18, 4], 4.6, 6, OWN); k.part('sails', [24, 18, 8.6], k => { for (let i = 0; i < 4; i++) k.at([0, 0, 0], [0, 0, i * 90 + 20], k => k.rod([0, 0, 0], [0, 11, 0], 0.4, MATCH, { n: 4 }).sheet([2.6, 7, 10.6].map(y => [0.4, 3].map((u, j) => [u, y, j * 0.5])), cloth('#e4dcc8'))); }); for (let i = 0; i < 6; i++) match(k, [-4 + i * 5, 0, 16], [-4 + i * 5, 5.6, 16]); k.rod([-5, 3.8, 16.4], [22, 3.8, 16.4], 0.5, string()); },
  k => { rows(k, -20, 9, 22, 15, WHEAT, EARTH, 3.4); rows(k, -20, -9, 22, 16, GREENS, EARTH, 2.6); k.box([6, 0, -2], [21, 13, 18], cast('#96352b')).at([6, 13, -2], k => k.prism([[-12, 0], [12, 0], [8.4, 8], [0, 12], [-8.4, 8]], -10.6, 10.6, OWNROOF)); door(k, 6, 0, 7.2, 9, 9.6, WHITE); if (!k.fine) for (const s of [-1, 1]) k.at([6, 0.6, 8.2], [0, 0, s * 42], k => k.box([0, -1.6, 0], [1, 12, 0.4], cast('#96352b'), { bevel: 0 })); k.lathe([23, 0, 2], [[0, 0], [5.6, 0], [6, 1.4], [6, 24], [5, 27], [2.4, 29.4], [0.01, 30]], TIN); for (const y of [6, 12, 18]) k.lathe([23, y, 2], [[6.02, 0], [6.4, 0.5], [6.02, 1]], TIN); },
  k => { rows(k, -20, 9, 22, 15, WHEAT, EARTH, 3.4); rows(k, -20, -9, 22, 16, GREENS, EARTH, 2.6); k.box([5, 0, -2], [22, 13, 18], PALE).roof([5, 13, -2], [24.4, 6, 21], own(waved('#ffffff', { coat: 1, rough: 0.35 }))).box([5, 0, 7.1], [13, 9.6, 0.8], DARK, { bevel: 0 }); for (const z of [-7, 5]) k.lathe([23, 0, z], [[0, 0], [5, 0], [5.3, 1.4], [5.3, 24], [0.6, 28.6], [0, 28.6]], TIN); k.at([-20, 1, 17], k => k.box([0, 1.4, 0], [9, 3.4, 5], OWNTIN).box([-2, 4.8, 0], [4, 4, 4.4], CLEAR)); for (const [x, r] of [[-23, 2.6], [-16.4, 1.7]]) for (const z of [14, 20]) k.at([x, r, z], [0, 90, 0], k => k.wheel(r, 1.4, { hub: cast('#c9a23a') })); },
];
const logs = (k, x, z, n, L = 17) => { for (let j = 0; j < n; j++) for (let i = 0; i < n - j; i++) k.rod([x + i * 4 + j * 2, 2 + j * 3.4, z - L / 2], [x + i * 4 + j * 2, 2 + j * 3.4, z + L / 2 + (i * 5 + j * 3) % 3], 2, wood(['#a97445', '#b98a58', '#976540'][(i + j) % 3])); };
const LUMBERS = [
  k => { ground(k, 52, 32, sand('#b8955f'), 11); for (const x of [-22, 1]) for (const z of [-10, 7]) k.rod([x, 0, z], [x, 13, z], 1.3, OAK); k.roof([-10.5, 13, -1.5], [29, 8, 24], OWNCARD).box([-10, 3, 0], [19, 3, 4], BEECH).at([-7, 6, 0], [90, 0, 0], k => k.cyl([0, -0.3, 0], 5, 0.6, TIN)); logs(k, 9, -1, 3); k.cyl([-22, 0, 12], 2.6, 3, wood('#a97445')); k.at([-22, 3, 12], [0, 0, -34], k => k.rod([0, 0, 0], [0, 8, 0], 0.5, MATCH, { n: 5 }).box([1, 0, 0], [3.4, 2.4, 0.8], TIN)); flag(k, -22, 13, 7, 12, 10); },
  k => { ground(k, 52, 32, sand('#b8955f'), 12); k.box([-9, 0, -2], [25, 7, 17], STONE).box([-9, 7, -2], [25, 10, 17], BEECH).roof([-9, 17, -2], [28, 9, 21], OWNROOF); door(k, -8, 0, 6.6, 7, 9.6, BROWN); k.part('sails', [-22.6, 8, 0], k => k.at([0, 0, 0], [0, 90, 0], k => { for (let i = 0; i < 8; i++) k.at([0, 0, 0], [0, 0, i * 45], k => k.rod([0, 0, 0], [0, 9.4, 0], 0.5, OAK, { n: 4 }).box([0, 7.6, 0], [0.8, 3, 5], PINE, { bevel: 0.1 })); k.at([0, 0, 0], [90, 0, 0], k => k.lathe([0, -0.5, 0], [[7, 0], [8.2, 0], [8.2, 1], [7, 1], [7, 0]], OAK)); }), { axis: 'x' }); logs(k, 9, -2, 3); for (let i = 0; i < 3; i++) k.box([13, i * 1.6, 12], [18, 1.4, 6], i & 1 ? MATCH : PINE, { ry: i * 3 }); flag(k, 3, 16, 6, 13, 10); },
  k => { ground(k, 52, 32, sand('#a98a5c'), 13); k.box([-10, 0, -2], [26, 17, 17], brick('#a4553c')).box([-10, 16.4, -2], [27, 1.4, 18], CREAM).roof([-10, 17.8, -2], [28, 7, 20], OWNROOF); door(k, -11, 0, 6.6, 8, 10.6, OAK, true); for (const x of [-19.4, -2]) win(k, x, 7, 6.5, 4, 5, { cross: 1, pane: LIT }); stack(k, -2, 17, -7, 20, 2.8, brick('#8d4430'), CREAM); logs(k, 8, -2, 4); for (let i = 0; i < 2; i++) k.box([13, i * 1.6, 13], [18, 1.4, 5], i & 1 ? MATCH : PINE, { ry: i * 4 }); flag(k, 3, 17, 6, 13, 10); },
  k => { ground(k, 52, 32, plastic('#8b8577'), 14); k.box([-10, 0, -2], [26, 15, 17], PALE).roof([-10, 15, -2], [28, 5, 20], own(waved('#ffffff', { coat: 1, rough: 0.35 }))).box([-9, 0, 6.6], [14, 10, 0.7], DARK, { bevel: 0 }).at([6, 9, -2], [0, 0, 28], k => k.box([0, 0, 0], [18, 1.2, 4], BLACK)); logs(k, 9, -2, 4); for (let i = 0; i < 4; i++) k.box([13, i * 1.6, 13], [18, 1.4, 6], i & 1 ? MATCH : PINE, { ry: i * 2 }); flag(k, 3, 15, 6, 14, 10); },
];

// a hangar at the back and a strip of card in front, taped down, where the planes stand (PLANE_STANDS in config.js)
const strip = (k, paint, tape) => { k.box([0, 0, 37], [90, 0.8, 34], paint, { bevel: 0.2 }); if (k.fine < 2) { for (let i = 0; i < 6; i++) k.box([-37 + i * 14.8, 0.8, 37], [8.4, 0.15, 1.8], tape, { bevel: 0, ry: (i * 7 % 5) - 2 }); for (const x of [-43, 43]) for (let i = 0; i < 4; i++) k.box([x, 0.8, 27 + i * 6.6], [3.4, 0.15, 3], tape, { bevel: 0 }); } };
const sock = (k, x, z, h = 22) => { k.rod([x, 0, z], [x, h, z], 0.6, MATCH, { n: 5 }); for (let i = 0; i < 4; i++) k.rod([x + 0.6 + i * 2.9, h - 1.4 - i * 0.5, z], [x + 3.5 + i * 2.9, h - 1.9 - i * 0.5, z], 2.2 - i * 0.3, i & 1 ? print('#f1e6cf') : print('#d2562c'), { r1: 1.9 - i * 0.3, n: 9 }); };
const vault = (w, h, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * PI; return [cos(a) * w / 2, sin(a) * h]; });
const AIRFIELDS = [
  k => { strip(k, sand('#b99a63'), print('#e9dcbd')); ground(k, 56, 32, sand('#b8955f'), 11); for (const x of [-20, 8]) for (const z of [-11, 9]) k.rod([x, 0, z], [x, 13, z], 1.3, OAK); k.roof([-6, 13, -1], [34, 9, 25], OWNCARD).box([-6, 0, -11], [28, 12, 1.4], PINE); sock(k, 20, 2); barrel(k, 17, 9); },
  k => { strip(k, sand('#b99a63'), print('#e9dcbd')); ground(k, 56, 32, card('#a79b84'), 12); k.box([-6, 0, -3], [32, 14, 18], BEECH).roof([-6, 14, -3], [35, 10, 21], OWNROOF).box([-6, 0, 6.2], [22, 11, 0.7], BLACK, { bevel: 0 }); for (const s of [-1, 1]) k.box([-6 + s * 14, 0, 7], [6, 11.6, 0.9], PINE, { bevel: 0.2 }); sock(k, 20, 2); barrel(k, 17, 9); },
  k => {   // a tin hangar with a curved roof, and a hut on stilts for whoever holds the flags
    strip(k, card('#8f8a80'), print('#efe6d0')); ground(k, 58, 32, card('#8d877a'), 13); k.at([-7, 0, -4], k => { k.prism(vault(36, 20), -10, 10, own(waved('#ffffff', { coat: 1, rough: 0.35 })), { bevel: 0.4 }); k.prism(vault(37.6, 21), 8.6, 10.8, CREAM, { bevel: 0.3 }); k.prism(vault(32, 17.4), 10, 11, BLACK, { bevel: 0 }); for (const s of [-1, 1]) k.box([s * 13.4, 0, 11.6], [7, 11, 0.9], GREYCARD, { bevel: 0.2 }); k.box([0, 15.2, 11], [13, 3, 0.5], CREAM, { bevel: 0.2 }); });
    for (const a of [-3, 3]) for (const b of [-3, 3]) k.rod([21 + a, 0, -5 + b], [21 + a * 0.8, 14, -5 + b * 0.8], 0.8, MATCH, { n: 5 }); k.box([21, 14, -5], [10, 8, 9], CREAM).roof([21, 22, -5], [12, 5, 11], OWNROOF); win(k, 21, 16, -0.5, 6, 4, { pane: LIT, cross: 1 }); sock(k, 27, 9, 20); barrel(k, 14, 9, 0.9); barrel(k, 19, 11, 0.8);
  }, k => {   // a kit-built hangar and a control tower with tinted windows
    strip(k, plastic('#6d7277'), print('#f2efe6')); ground(k, 60, 32, plastic('#8b9095'), 14); k.at([-8, 0, -4], k => { k.prism([[-18, 0], [18, 0], [18, 11], [11, 18], [-11, 18], [-18, 11]], -10, 10, PALE, { bevel: 0.5 }); k.prism([[-18.6, 10.8], [-11.2, 18.4], [11.2, 18.4], [18.6, 10.8], [18.6, 12.4], [11.6, 19.8], [-11.6, 19.8], [-18.6, 12.4]], -10.6, 10.6, OWNPLASTIC, { bevel: 0.3 }); k.box([0, 0, 10], [28, 11.4, 0.7], DARK, { bevel: 0 }); for (let i = -1; i < 2; i++) k.box([i * 9.4, 0, 10.6], [8.4, 11, 0.4], SMOKED, { bevel: 0 }); });
    k.cyl([20, 0, -5], 4, 20, PALE, { top: 3.2 }).cyl([20, 20, -5], 6, 1.4, OWNPLASTIC, { top: 6.8 }).cyl([20, 21.4, -5], 5.4, 5, SMOKED, { top: 6.8 }).cyl([20, 26.4, -5], 7, 1.4, OWNPLASTIC, { top: 6 }).rod([20, 27.8, -5], [20, 35, -5], 0.4, TIN, { n: 5 }).ball([20, 35.4, -5], 0.9, plastic('#d2412c')); sock(k, 27, 9, 17);
  },
];

// ------------------------------------------------------------------ bandits and building sites
function camp(k) {   // playing-card tents by a paper fire, behind a fence of twigs
  ground(k, 56, 36, sand('#a08358'), 15); for (let i = 0; i < 11; i++) k.rod([-25 + i * 5, 0, -15], [-25 + i * 5 + (i % 3 - 1), 12 + (i * 7 % 4), -15], 1.2, wood('#7d5a3b'), { n: 6, r1: 0.7 }); k.rod([-26, 7, -14], [26, 7.6, -14], 0.7, string());
  const tent = (x, z, s, ry, back) => k.at([x, 0, z], [0, ry, 0], k => { for (const e of [-1, 1]) k.at([e * 6.6 * s, 0, 0], [0, 0, e * 27], k => k.box([0, 0, 0], [0.6, 16 * s, 21 * s], print('#e9e2d0'), { bevel: 0.1 }).box([e * 0.32, 1.4 * s, 0], [0.2, 13.2 * s, 18 * s], print(back), { bevel: 0 })); k.at([0, 0, 0], [0, 0, 0], k => k.prism([[-5.4 * s, 0], [5.4 * s, 0], [0, 12.6 * s]], -9 * s, 7 * s, BROWN, { bevel: 0 })); });
  tent(-14, -3, 1, 14, '#8e3a34'); tent(13, -3, 0.9, -16, '#3d4a63'); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; k.ball([-1 + cos(a) * 5, 0.9, 11 + sin(a) * 4], 1.6, STONE, { tall: 0.8 }); }
  for (let i = 0; i < 4; i++) k.rod([-1 + cos(i * 1.6) * 3.4, 0.6, 11 + sin(i * 1.6) * 3], [-1 - cos(i * 1.6), 4.6, 11 - sin(i * 1.6)], 0.8, OAK, { n: 5 }); for (const [x, z, h, c] of [[-2, 11, 8, '#d5601f'], [0.4, 11.6, 10, '#e0862a'], [-0.6, 12.4, 6, '#efc04a']]) k.cone([x, 1, z], 1.9, h, print(c), { n: 5 });
  crate(k, 20, 12, 6); barrel(k, 13, 13); const pole = [18, 0, -8]; k.rod(pole, [18, 32, -8], 0.6, MATCH, { n: 5 }).sheet([0, 0.5, 1].map(v => [0, 0.33, 0.66, 1].map(u => [18.4 + u * 14, 31 - v * 9 - u, -8 + sin(u * 5) * 1])), cloth('#2d2825')).at([25.5, 26, -7.1], [90, 0, 0], k => k.cyl([0, 0, 0], 2.6, 0.5, print('#e2dac6'), { n: 12 }));
}
function scaffold(k) {   // lolly sticks and string round half-laid bricks, a pencil for a crane
  ground(k, 44, 32, card('#8f6b45'), 16); const L = wood('#dcbf8c'); k.box([0, 0, -1], [27, 9, 16], brick('#b06a4d')).box([0, 9, -1], [22, 3, 13], brick('#b06a4d')); for (const x of [-17, 0, 17]) for (const z of [-11, 11]) k.box([x, 0, z], [2.6, 25, 0.9], L, { bevel: 0.3 }); for (const y of [11, 21]) for (const z of [-10, 12]) k.box([0, y, z], [38, 2.4, 0.9], L, { bevel: 0.3 }).box([0, y + 1.4, z > 0 ? 9.6 : -8], [36, 0.8, 4], L, { bevel: 0.2 });
  k.at([-8, 0, 13.4], [-12, 0, 0], k => { for (const s of [-1.9, 1.9]) k.rod([s, 0, 0], [s, 14, 0], 0.5, MATCH, { n: 4 }); for (const y of [3, 6, 9, 12]) k.rod([-2, y, 0], [2, y, 0], 0.4, MATCH, { n: 4 }); }); k.at([21, 0, -6], k => { k.cyl([0, 0, 0], 1.7, 33, painted('#c8962e'), { n: 6 }).cone([0, 33, 0], 1.6, 5, PINE, { n: 6 }); }).rod([21, 31, -6], [5, 28, 0], 0.9, MATCH, { n: 5 }).rod([6, 28, 0], [6, 17, 0], 0.3, string(), { n: 4 }).box([6, 14, 0], [4.4, 2.8, 3], brick('#b06a4d')); for (let i = 0; i < 5; i++) k.box([9 + (i % 3) * 4.6, i > 2 ? 2.4 : 0, 14], [4, 2.3, 2.6], brick('#b06a4d'), { ry: i * 9, bevel: 0.25 });
}

// ------------------------------------------------------------------ what lies about: town ground, farmland, logs, ore, jetties
const SITES = [sand('#a98659'), card('#a08f73'), card('#87827a'), plastic('#7f8488')];
function plaza(k, age, level) { const r = 38 + 15.5 * level; ground(k, 2 * r, 2.05 * r * 0.78, SITES[age], level + age, 0.7); if (level >= 3) k.at([0, 0.7, 0], [-90, 0, 0], k => k.prism(disc(r * 0.5, 28, 1, 0.8), 0, 0.6, [card('#8a6a43'), card('#8b7f6c'), card('#6f6b66'), plastic('#a7abae')][age], { bevel: 0.2 })); }
function field(k, crop, dir) { const C = [WHEAT, GREENS, sand('#8a6238'), sand('#bda94e')][crop]; k.box([0, 0, 0], [36, 1.3, 49], card('#6f4e31'), { bevel: 0.5 }); const n = dir ? 7 : 9; for (let i = 0; i < n; i++) k.box(dir ? [-13.8 + i * 4.6, 1, 0] : [0, 1, -20.6 + i * 5.15], dir ? [2.2, crop === 2 ? 1.2 : 2.8 + crop * 0.6, 45] : [32.6, crop === 2 ? 1.2 : 2.8 + crop * 0.6, 2.2], C, { bevel: k.fine ? 0 : 0.7 }); }
// a hill is cork sheets cut with a knife and stacked, each with felt glued on top. HILLS lists the sheets: x, z, half-width, half-depth
export const HILLS = [[[0, 0, 31, 24], [4, -2, 19, 14]], [[0, 0, 28, 22], [-3, 1, 19, 14.5], [-5, 0, 10, 7.5]], [[0, 0, 34, 21], [-10, 1, 17, 12.5]]], STEP = 4;
function hill(k, v) {
  const N = k.fine === 2 ? 9 : k.fine ? 15 : 26, out = (x, z, a, b, i, s) => Array.from({ length: N }, (_, j) => { const t = j / N * PI * 2, w = 1 + 0.09 * sin(t * 2 + v * 2 + i) + 0.06 * sin(t * 3 + v + i * 2.3) + 0.03 * sin(t * 5 + i); return [x + cos(t) * a * w * s, -z + sin(t) * b * w * s]; });
  HILLS[v].forEach(([x, z, a, b], i) => k.at([0, i * STEP, 0], [-90, 0, 0], k => { k.prism(out(x, z, a, b, i, 1), 0, STEP - 0.9, cork('#b98a58'), { bevel: 0.3 }); k.prism(out(x, z, a, b, i, 0.975), STEP - 1, STEP, cloth(['#8d8445', '#a0924f', '#b0a05c'][i]), { bevel: k.fine ? 0 : 0.4 }); }));
}
function ore(k) { for (const [x, z, s, y] of [[0, 0, 9, 0], [-9, 3, 6, 0], [8, 4, 6.6, 0], [2, 8, 4.6, 0], [-3, -7, 5.6, 0]]) k.at([x, y, z], [0, x * 9, 0], k => k.lathe([0, 0, 0], [[0, 0], [s * 0.66, 0], [s * 0.72, s * 0.5], [s * 0.3, s * 0.95], [0, s]], x === 0 || x === 8 ? metal('#d3a53f', { rough: 0.24 }) : cork('#8a8176'), { n: 6, bevel: 0.6 })); }
function jetty(k, age) {   // 10 mm of deck along z, repeated; and its post
  const L = [wood('#c39457'), wood('#b98a58'), painted('#99958c'), GREY][age]; for (const x of [-4.8, 0, 4.8]) for (const z of [-2.5, 2.5]) k.box([x, 0, z], age < 2 ? [4.5, 1.1, 4.6] : [4.8, 1.3, 5], L, { bevel: 0.25 });
  for (const s of [-1, 1]) k.box([s * 6.2, -0.8, 0], [1.2, 1, 10], age < 2 ? OAK : DARK, { bevel: 0.2 });
}
function post(k, age) { for (const s of [-1, 1]) if (age < 2) k.rod([s * 6.6, -14, 0], [s * 6.6, 4.6, 0], 1.1, age ? OAK : MATCH, { n: 7 }); else k.rod([s * 6.6, -14, 0], [s * 6.6, 3.4, 0], 1, DARK, { n: 8 }); }
function lamp(k, age) { if (age < 2) for (const s of [-1, 1]) k.cyl([s * 5, 1, 0], 1.3, 3, cork()); else k.rod([-5, 1, 0], [-5, 16, 0], 0.6, IRON).ball([-5, 16.8, 0], 1.7, LIT); flag(k, 5.6, 1, 0, 17, 9); }

const KINDS = { keep: KEEPS, barracks: BARRACKS, fort: FORTS, market: MARKETS, workshop: WORKSHOPS, harbour: HARBOURS, farm: FARMS, lumber: LUMBERS, airfield: AIRFIELDS };
// name: house|kind : age : variant
export function building(k, kind, a = 0, b = 0) {
  if (kind === 'house') HOUSES[a][b](k); else if (KINDS[kind]) KINDS[kind][a](k);
  else if (kind === 'camp') camp(k); else if (kind === 'scaffold') scaffold(k); else if (kind === 'plaza') plaza(k, a, b); else if (kind === 'field') field(k, a, b); else if (kind === 'hill') hill(k, a); else if (kind === 'logs') logs(k, -8, 0, 4, 22); else if (kind === 'ore') ore(k);
  else if (kind === 'jetty') jetty(k, a); else if (kind === 'post') post(k, a); else if (kind === 'lamp') lamp(k, a); else throw new Error('no such building: ' + kind);
  return k;
}
