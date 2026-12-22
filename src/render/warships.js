// Warships: a patrol ship and a gunship for each age, built from the same toy hull parts as the troop boats (boats.js)
// and drawn the same way: side on, once per colour, age and facing, into a cached canvas.
import { NATION_COLORS } from '../config.js';
import { INK, rgba, shade } from './palette.js';
import { MAT, Fig } from './toy.js';
import { poly, gunwale, beamAt, inside, outside, foam, bust, pennant, sail, rect, RES, CANVAS } from './boats.js';

const W = 100, H = 82, AX = 50, AY = 72;   // canvas size and where the waterline centre sits (model units)
const NAVY = '#5f6b7c', IRON = '#4b4654', BRONZE = '#d39a3c', OAK = '#8a5a32';

// a line of the hull drawn along the near side, at a share f of the way up from the water
const strake = (t, G, f, col, lw) => t.line((lw > 2 ? G.slice(1, -1) : G).map(([x, y, w]) => [x, y * f, -w * (0.9 + 0.1 * f)]), col, lw);
// square gun ports with lifted lids, a muzzle in each
function ports(t, G, xs, y, col) {
  for (const x of xs) {
    const z = -beamAt(G, x)[2] * 0.97;
    rect(t, x - 1.1, y - 0.9, x + 1.1, y + 1.1, z, '#2a2026');
    t.line([[x - 1.3, y + 1.4, z - 0.1], [x + 1.3, y + 1.4, z - 0.1]], col, 0.9);
    t.ball([x + 0.1, y - 0.1, z - 0.4], 0.62, '#6b6574', 0.4);
  }
}
// a gun turret on deck, barrels pointing to x > 0 (or astern with d = -1)
function turret(t, x, y, r, col, o = {}) {
  const d = o.d || 1, n = o.guns || 1, len = o.len || 8;
  for (let k = n - 1; k >= 0; k--) { const z = n === 1 ? 0 : k * 2.4 - 1.2; t.limb([x + d * r * 0.5, y + r * 0.55, z], [x + d * (r + len), y + r * 0.55 + (o.up ?? 1.2), z], 0.75, shade(col, -0.18), 0.8); }
  t.cyl(x, 0, r, y - 0.6, 1.2, shade(col, -0.2), true, 0.9);
  t.panel([[x - d * r, y + 0.4], [x - d * r * 0.85, y + r * 1.02], [x + d * r * 0.45, y + r * 1.02], [x + d * r * 1.05, y + 0.4]], -0.4, col, 1, 0.3, -0.24);
}
function funnel(t, x, y, h, r, col, lean = 0) {
  t.limb([x, y, 0], [x - lean, y + h, 0], r, col, 1);
  t.limb([x - lean * 0.82, y + h * 0.82, 0], [x - lean, y + h, 0], r, '#2b2630', 0.9);
  t.disc(x - lean, y + h + r * 0.55, 0, r * 0.8, r * 0.34, '#171320', 0.7);
  t.smoke.push(t.P(x - lean, y + h + 2.4, 0));
}
const stay = (t, a, b) => t.line([a, b], rgba(INK, 0.55), 0.5);

// ------------------------------------------------------------------ patrol ships
function galley(t, col) {        // Medieval: long and low with a bronze ram, one bank of oars and a striped sail
  const o = { L: 44, w: 4.8, h: 3.4, bow: 3.6, stern: 5, p: 2.1, deck: 1, skin: '#a8683a', inner: MAT.woodDark, floor: '#c89a62' };
  const G = gunwale(o);
  // the far oars, then the hull with its rowers
  for (let k = 0; k < 7; k++) t.line([[-12 + k * 3.7, 3, 4.6], [-14.4 + k * 3.7, -0.6, 9.5]], '#7d5431', 1);
  inside(t, o, G);
  for (const x of [-9, -2.6, 9.4]) bust(t, x, 0.4, o.deck, 0, col);
  t.limb([3.4, o.deck, 0], [3.4, 28, 0], 0.85, MAT.woodDark);
  sail(t, -5, 11.4, 24.5, 12.4, 0.4, CANVAS, () => { for (const y of [12, 18.2]) rect(t, -8, y, 14, y + 3.1, 0.4, col.base); });
  t.limb([-6, 24.8, 0], [12.4, 24.8, 0], 0.55, MAT.woodDark);
  pennant(t, 3.4, 29.4, col.base, 9);
  stay(t, [3.4, 28, 0], [20, 7, 0]); stay(t, [3.4, 28, 0], [-20, 8.4, 0]);
  const wl = outside(t, o, G);
  strake(t, G, 0.62, col.base, 1.9); strake(t, G, 0.3, rgba(INK, 0.38), 0.6);
  // stern post curling over the steersman's awning; bronze ram and a painted eye at the bow
  t.limb([-20.6, 7.4, 0], [-22.6, 12.2, 0], 1, '#a8683a'); t.limb([-22.6, 12.2, 0], [-20.4, 14.8, 0], 0.85, '#a8683a'); t.ball([-19.8, 14.4, 0], 1, BRONZE, 0.7);
  t.panel([[-19.6, 9.6], [-11.6, 9.2], [-12.6, 13], [-15.8, 14.2], [-18.8, 13.2]], -2.4, col.base, 0.9);
  t.panel([[19.6, 2.8], [27.4, 1.2], [27.2, 0.1], [19, 0.2]], -0.6, BRONZE, 0.9);
  t.limb([20.6, 6.2, 0], [22.4, 10.2, 0], 1, '#a8683a'); t.ball([22.6, 10.8, 0], 1, BRONZE, 0.7);
  t.ball([16.6, 3.3, -2.6], 1.35, '#fff8ea', 0.7); t.ball([16.9, 3.2, -2.9], 0.6, INK, 0);
  // the near oars
  for (let k = 0; k < 7; k++) {
    const x = -12.6 + k * 3.7;
    t.stick([x, 2.6, -4.6], [x - 3, -1.2, -9.4], '#c58a54', 0.9); t.stick([x - 2.7, -0.9, -9], [x - 3.6, -1.9, -10.6], '#e2bd8a', 1.7);
  }
  foam(t, wl);
}

function sloop(t, col) {         // Gunpowder: one tall mast, a great gaff sail and jibs, a few light guns
  const o = { L: 42, rake: 3, w: 5.4, h: 5, bow: 2.6, stern: 1.8, p: 2.4, deck: 2.4, skin: '#b9803f', inner: '#5e3c22', floor: '#d3a870' };
  const G = gunwale(o);
  inside(t, o, G);
  for (const x of [-13, 5.6]) bust(t, x, 0.6, o.deck, 1, col);
  // jibs forward, the gaff mainsail aft of the mast with its boom over the stern
  t.panel([[20.6, 10.6], [4.6, 31], [6.4, 11.4]], 0.4, CANVAS, 1); t.panel([[27.4, 11.4], [6, 34.6], [17, 13.4]], 0.6, shade(CANVAS, -0.06), 1);
  t.panel([[1.6, 9.2], [1.6, 28], [-12.4, 33.8], [-17.8, 10.8]], 0.2, CANVAS, 1, 0.3, -0.2);
  t.panel([[1.6, 15], [1.6, 20.6], [-14.7, 23.6], [-16.1, 17.6]], 0.15, col.base, 0);
  t.line([[1.6, 9.2, 0.2], [1.6, 28, 0.2], [-12.4, 33.8, 0.2], [-17.8, 10.8, 0.2], [1.6, 9.2, 0.2]], INK, 1);
  t.limb([2.6, o.deck, 0], [2.6, 39, 0], 0.9, MAT.woodDark);
  t.limb([2.4, 28.2, 0], [-13, 34.4, 0], 0.55, MAT.woodDark); t.limb([2.4, 9.2, 0], [-19, 10.4, 0], 0.6, MAT.woodDark);
  pennant(t, 2.6, 39.6, col.base, 11);
  t.limb([17.4, 6.6, 0], [28.6, 11.6, 0], 0.7, MAT.woodDark);
  stay(t, [2.6, 37, 0], [28.6, 11.8, 0]); stay(t, [2.6, 37, 0], [-18.6, 8, 0]);
  const wl = outside(t, o, G);
  strake(t, G, 0.78, col.base, 1.9); strake(t, G, 0.24, rgba(INK, 0.36), 0.6);
  ports(t, G, [-7, -0.6, 5.8], 2.5, col.base);
  t.ball([-19.2, 8.2, -1.2], 0.9, MAT.flame, 0.7);
  foam(t, wl);
}

function torpedoBoat(t, col) {   // Industrial: a low dark hull with a turtle-back bow, two raked funnels, a tube on deck
  const o = { L: 48, w: 4.6, h: 3.2, bow: 2, stern: 0.2, p: 3, deck: 2.6, skin: '#454a55', inner: '#5a5262', floor: '#a98f6c' };
  const G = gunwale(o);
  inside(t, o, G);
  // the turtle-back over the bow
  poly(t, [[10, 3.6, 4.2], [11.6, 8, 0], [22.8, 6.4, 0], [23.8, 5.2, 0], [20, 3.8, -2.4], [10, 2.8, -4.6]], '#6d7482', 1, 0.36, -0.2);
  t.limb([13.4, o.deck, 0], [13.4, 19.6, 0], 0.5, MAT.woodDark); pennant(t, 13.4, 20.2, col.base, 7);
  funnel(t, -1, o.deck, 9.6, 1.9, col.base, 1.6); funnel(t, -8.4, o.deck, 9.6, 1.9, col.base, 1.6);
  stay(t, [13.4, 19, 0], [-10, 12.6, 0]); stay(t, [13.4, 19, 0], [23, 5.8, 0]);
  // conning tower, the torpedo tube on its mount, and a sailor aft
  t.cyl(7, 0, 2.5, o.deck, 5.2, '#d9d2c4', true, 1); rect(t, 5.2, 5.8, 8.6, 6.7, -2.4, '#2f3a4a');
  bust(t, -13.4, 0.2, o.deck, 2, col);
  t.cyl(-19, 0, 1.5, o.deck, 1.6, IRON, true, 0.8);
  t.limb([-22.6, 5.2, 0], [-15.4, 5.6, 0], 1.15, '#b7bcc6', 0.9); t.ball([-15, 5.6, 0], 1, '#c0503f', 0.7);
  const wl = outside(t, o, G);
  poly(t, wl.concat(G.map(([x, , w]) => [x, 0.9, -w * 0.92]).reverse()), '#c0503f', 0.6, 0.15, -0.2);
  strake(t, G, 0.86, col.base, 1.3);
  for (const x of [-12, -7, -2, 3]) { const [, , w] = beamAt(G, x); t.ball([x, 1.9, -w * 0.96], 0.5, MAT.glass, 0.45); }
  foam(t, wl);
}

function destroyer(t, col) {     // Modern: a raked grey hull, one gun forward, a glazed bridge, radar and missiles aft
  const o = { L: 52, rake: 6, w: 5, h: 4.6, bow: 3.2, stern: 0, deck: 3.8, skin: '#8f9aa8', inner: '#6d7683', floor: '#a3acb6',
    wz: u => u > 0 ? 5 * Math.sqrt(Math.max(0, 1 - u ** 2.2)) : 5 * Math.sqrt(Math.max(0, 1 - Math.max(0, (-u - 0.8) / 0.2) ** 2)) };
  const G = gunwale(o);
  inside(t, o, G);
  turret(t, 14, 6.2, 3.4, '#b4bcc7', { len: 6.4 });
  // bridge with a band of windows, the mast over it, then the funnel block
  t.box(-3, -3, 11, 6, 4, 5, '#a7b0bc'); t.box(-0.6, -2.6, 7.4, 5.2, 9, 3.8, '#a7b0bc');
  rect(t, 0, 10.2, 6.4, 11.8, -2.6, '#2f3a4a'); t.box(-1.2, -2.9, 8.6, 5.8, 12.8, 0.8, col.base, { lw: 0.9 });
  t.limb([1, 13.6, 0], [0.2, 25, 0], 0.55, NAVY); t.line([[-2.6, 20, 0], [3.4, 20, 0]], INK, 0.9);
  t.panel([[-2.8, 21.4], [3.4, 21.4], [2.6, 24], [-2, 24]], -0.3, '#dfe3e8', 0.8); pennant(t, 0.2, 26.6, col.base, 6);
  t.box(-11, -2.4, 5.6, 4.8, 4, 6.4, '#97a1ae'); t.box(-11.4, -2.7, 6.4, 5.4, 10.4, 1.4, '#2b2630', { lw: 0.8 }); t.smoke.push(t.P(-8.4, 13, 0));
  // a box of missiles, tipped up, and the flag at the stern
  t.panel([[-20, 4.6], [-13.4, 4.6], [-13, 8.6], [-19, 10.4]], -1, NAVY, 0.9);
  for (const [x, y] of [[-14.6, 6], [-14.4, 7.7]]) t.ball([x + 0.8, y, -1.4], 0.8, '#c0503f', 0.5);
  t.line([[-23, 4.4, 0], [-23, 11.6, 0]], INK, 0.8); pennant(t, -23, 12, col.base, -5);
  const wl = outside(t, o, G);
  strake(t, G, 0.84, col.base, 1.6); strake(t, G, 0.42, rgba(INK, 0.22), 0.5);
  t.line([[20.2, 4.6, -1.7], [19.2, 3, -1.9]], INK, 0.8);   // anchor
  foam(t, wl);
}

// ------------------------------------------------------------------ gunships
function catapultShip(t, col) {  // Medieval: a fat clinker cog with a castle at each end and a catapult between them
  const o = { L: 50, w: 8.4, h: 7.4, bow: 3.4, stern: 3.4, p: 2.6, deck: 4, skin: '#9c6636', inner: '#5e3c22', floor: '#c89a62' };
  const G = gunwale(o);
  inside(t, o, G);
  t.limb([-9, o.deck, 1], [-9, 40, 1], 1.1, MAT.woodDark);
  sail(t, -18.6, 1, 36.4, 21, 1, CANVAS, () => { rect(t, -20, 20, -8.8, 38, 1, col.base); });
  t.limb([-19.8, 36.8, 1], [2, 36.8, 1], 0.7, MAT.woodDark); pennant(t, -9, 41, col.base, 10);
  stay(t, [-9, 40, 1], [23, 16, 0]); stay(t, [-9, 40, 1], [-24, 17, 0]);
  // the catapult: a wooden frame, a throwing arm with its bucket and stone, and the counterweight
  t.limb([2, o.deck, 3], [6, 15.6, 3], 0.8, MAT.wood); t.limb([10, o.deck, 3], [6, 15.6, 3], 0.8, MAT.wood);
  t.limb([13.4, 9.6, 0], [-3.4, 22.6, 0], 0.95, '#c58a54'); t.box(11.8, -1.8, 4, 3.6, 6.6, 3.8, IRON, { lw: 0.9 });
  t.ball([-4.6, 23.8, 0], 2.3, '#a8a090', 0.9);
  t.limb([2, o.deck, -3], [6, 15.6, -3], 0.8, MAT.wood); t.limb([10, o.deck, -3], [6, 15.6, -3], 0.8, MAT.wood); t.limb([6, 15.6, -3.4], [6, 15.6, 3], 0.7, MAT.woodDark);
  bust(t, -4.4, -3.4, o.deck, 0, col);
  const wl = outside(t, o, G);
  for (const f of [0.3, 0.56]) strake(t, G, f, rgba(INK, 0.36), 0.6);
  strake(t, G, 0.84, col.base, 2);
  // fighting castles, crenellated and hung with the nation's colours
  for (const [x, w, y] of [[-26, 11.6, 9.4], [15.6, 10.4, 9.4]]) {
    t.box(x, -5.4, w, 10.4, y, 5.4, '#b07a43'); t.line([[x, y + 2.7, -5.4], [x + w, y + 2.7, -5.4]], rgba(INK, 0.4), 0.6);
    t.merlons(x, -5.4, w, 10.4, y + 5.4, '#b07a43', 2, 2, false);
    t.banner(x + w / 2 - 1.8, y - 0.6, -5.5, 3.6, 5.2, col.base);
  }
  foam(t, wl);
}

function frigate(t, col) {       // Gunpowder: two banks of guns, three masts of square sails and a gilded stern
  const o = { L: 58, rake: 3.4, w: 7.6, h: 9.4, bow: 3, stern: 2.6, p: 2.8, deck: 5.6, skin: '#7a4d2b', inner: '#5e3c22', floor: '#c89a62' };
  const G = gunwale(o);
  inside(t, o, G);
  const mast = (x, h, sails, w) => {
    for (const [foot, top, k] of sails) { sail(t, x - w * k, x + w * k, top, foot, 0.5, CANVAS, k > 0.95 ? () => rect(t, x - w * 1.2, foot + (top - foot) * 0.34, x + w * 1.2, foot + (top - foot) * 0.68, 0.5, col.base) : null); }
    t.limb([x, o.deck, 0], [x, h, 0], 0.9, MAT.woodDark);
    for (const [, top, k] of sails) t.limb([x - w * k - 0.8, top + 0.3, 0], [x + w * k + 0.8, top + 0.3, 0], 0.5, MAT.woodDark);
  };
  mast(-15.6, 42, [[18, 27.4, 1], [28.8, 37.4, 0.76]], 5.6);
  mast(16, 45, [[17, 28, 1], [29.4, 39.6, 0.78]], 6);
  mast(0.6, 52, [[17.4, 30.4, 1], [31.8, 41.6, 0.8], [42.8, 48.6, 0.56]], 7.2);
  pennant(t, 0.6, 53, col.base, 12); pennant(t, 16, 45.8, col.base, 7);
  stay(t, [16, 44, 0], [36, 18.6, 0]); stay(t, [0.6, 51, 0], [16, 34, 0]); stay(t, [-15.6, 41, 0], [-27, 17, 0]);
  t.limb([25.4, 12, 0], [36.6, 18.4, 0], 0.8, MAT.woodDark);
  const wl = outside(t, o, G);
  strake(t, G, 0.42, '#e9d6a8', 2.8); strake(t, G, 0.8, col.base, 2.8);
  ports(t, G, [-15.4, -9.6, -3.8, 2, 7.8, 13.6, 19], 3.6, '#c0503f'); ports(t, G, [-12.4, -6.6, -0.8, 5, 10.8, 16.4], 7.6, CANVAS);
  // the gallery at the stern, with gilt trim and lanterns, and a gilded figurehead
  t.box(-28, -4.8, 9.6, 9.4, 9.4, 6, OAK);
  for (const x of [-26.6, -23.6, -20.8]) t.win(x, 11.4, 1.8, 2.2, -4.8, MAT.lit);
  t.line([[-28, 10.2, -4.9], [-18.4, 10.2, -4.9]], BRONZE, 1.2);
  t.box(-28.6, -5.2, 10.8, 10.2, 15.4, 0.9, col.base, { lw: 0.9 });
  t.line([[-28, 16.3, -4.6], [-28, 19.6, -4.6]], INK, 0.8); t.ball([-28, 20.6, -4.6], 1.1, MAT.flame, 0.7);
  t.limb([26.6, 9.6, 0], [28.8, 12.4, 0], 0.9, BRONZE); t.ball([29.2, 13.4, 0], 1.2, BRONZE, 0.7);
  foam(t, wl);
}

function ironclad(t, col) {      // Industrial: an armoured box on the water with a ram bow, two turrets and a tall funnel
  const o = { L: 58, w: 8.2, h: 4.6, bow: 0.8, stern: 0.4, p: 3.4, deck: 4, skin: '#55505f', inner: '#3a3542', floor: '#b09a78' };
  const G = gunwale(o);
  inside(t, o, G);
  t.limb([-9, o.deck, 2], [-9, 27, 2], 0.7, MAT.woodDark); t.box(-11, 0, 4, 4, 18.4, 2, '#c9c1b2', { lw: 0.8 }); pennant(t, -9, 28, col.base, 8);
  // the armoured casemate, its funnel and a pilot house
  t.box(-9.6, -5.6, 18.6, 11, 4.4, 5.4, '#6a6474', { topCol: '#b09a78' });
  for (const x of [-7.6, -2.6, 2.4, 6.4]) t.ball([x, 7.2, -5.7], 0.5, '#8f8a99', 0.4);
  funnel(t, -1.4, 10, 13, 2.9, col.base, 0); t.line([[-4.2, 19.6, 0], [1.4, 19.6, 0]], CANVAS, 1.4);
  t.cyl(5.4, 0, 2.6, 10, 4.4, '#d9d2c4', true, 1); rect(t, 3.6, 12, 7.2, 13.1, -2.4, '#2f3a4a');
  stay(t, [-9, 26, 2], [24, 5.4, 0]); stay(t, [-9, 26, 2], [-26, 5, 0]);
  turret(t, 16, 5, 4.6, '#7a7484', { guns: 2, len: 6, up: 0.8 }); turret(t, -17.6, 5, 4.6, '#7a7484', { guns: 2, len: 6, up: 0.8, d: -1 });
  const wl = outside(t, o, G);
  poly(t, wl.concat(G.map(([x, , w]) => [x, 1.4, -w * 0.92]).reverse()), '#c0503f', 0.7, 0.15, -0.2);
  strake(t, G, 0.92, col.base, 1.7);
  for (let x = -24; x <= 24; x += 4) { const [, , w] = beamAt(G, x); t.ball([x, 2.8, -w * 0.95], 0.42, '#8f8a99', 0.35); }
  t.panel([[26.4, 3.4], [33, 0.9], [32.6, -0.4], [26, 0]], -0.8, '#6a6474', 1);   // ram
  foam(t, wl);
}

function battleship(t, col) {    // Modern: a long grey hull, three twin turrets, a tower of bridges and a broad funnel
  const o = { L: 68, rake: 6, w: 7.4, h: 5.4, bow: 3.4, stern: 0.2, p: 2.9, deck: 4.8, skin: '#7d8897', inner: '#59626f', floor: '#b9a27e' };
  const G = gunwale(o);
  inside(t, o, G);
  turret(t, 23, 7.4, 4, '#a7b0bc', { guns: 2, len: 7 });
  t.cyl(13.2, 0, 3.8, 5, 5.6, '#8b95a3', true, 1); turret(t, 13.2, 11.4, 4, '#a7b0bc', { guns: 2, len: 7.4 });
  // deckhouse, bridge tower with windows, funnel, then the masts
  t.box(-13, -4.2, 22, 8.4, 5, 4.6, '#97a1ae'); for (const x of [-11, -7.6, -4.2, -0.8, 2.6, 6]) t.win(x, 6.6, 1.5, 1.5, -4.2, MAT.glassDark);
  t.box(0.6, -3.2, 7.4, 6.4, 9.6, 6.2, '#a7b0bc'); rect(t, 1.2, 12.4, 7.4, 14, -3.2, '#2f3a4a');
  t.box(1.4, -2.6, 5.6, 5.2, 15.8, 4.6, '#a7b0bc'); rect(t, 2, 17.4, 6.4, 18.8, -2.6, '#2f3a4a'); t.box(0.8, -2.9, 6.8, 5.8, 20.4, 0.9, col.base, { lw: 0.9 });
  t.limb([4, 21.3, 0], [4, 31, 0], 0.6, NAVY); t.panel([[0.6, 25.4], [7.4, 25.4], [6.4, 28.2], [1.6, 28.2]], -0.3, '#dfe3e8', 0.8); pennant(t, 4, 32.4, col.base, 7);
  t.box(-9.4, -2.7, 6.4, 5.4, 9.6, 8, col.base); t.box(-9.8, -3, 7.2, 6, 17.6, 1.6, '#2b2630', { lw: 0.9 }); t.smoke.push(t.P(-6.2, 20.4, 0));
  t.limb([-12, 9.6, 0], [-12, 22, 0], 0.5, NAVY); t.line([[-14.6, 18, 0], [-9.6, 18, 0]], INK, 0.8);
  stay(t, [4, 30, 0], [31, 9, 0]); stay(t, [-12, 21.6, 0], [-31, 6.4, 0]);
  turret(t, -20.8, 7.2, 4, '#a7b0bc', { guns: 2, len: 7, d: -1 });
  t.line([[-31.6, 5.6, 0], [-31.6, 13, 0]], INK, 0.8); pennant(t, -31.6, 13.4, col.base, -6);
  const wl = outside(t, o, G);
  poly(t, wl.concat(G.map(([x, , w]) => [x, 1.2, -w * 0.92]).reverse()), '#9c3f36', 0.6, 0.12, -0.2);
  strake(t, G, 0.9, col.base, 2);
  for (const x of [-22, -16, -10, -4, 2, 8, 14]) { const [, , w] = beamAt(G, x); t.ball([x, 3.4, -w * 0.96], 0.5, MAT.glass, 0.45); }
  t.line([[27.6, 5.6, -2], [26.6, 3.8, -2.2]], INK, 0.9);
  foam(t, wl);
}

const DRAW = { patrol: [galley, sloop, torpedoBoat, destroyer], gunship: [catapultShip, frigate, ironclad, battleship] };
// how long each hull is next to a troop boat (for its shadow, its wake and its selection ring), and how tall it stands in tiles
const LEN = { patrol: [1.05, 1, 1.12, 1.18], gunship: [1.2, 1.35, 1.36, 1.52] };
const TALL = { patrol: [1.05, 1.35, 0.8, 0.95], gunship: [1.4, 1.8, 1, 1.15] };

export class ShipSprites {
  constructor() { this.cache = new Map(); }
  // a warship for (role, nation colour, age, facing), in the same form as BoatSprites.get
  get(role, color, age, dir) {
    age = Math.max(0, Math.min(3, age | 0));
    const key = `${role}${color}.${age}${dir < 0 ? 'l' : 'r'}`;
    let m = this.cache.get(key);
    if (!m) {
      const c = document.createElement('canvas'); c.width = W * RES; c.height = H * RES;
      const g = c.getContext('2d'); g.scale(RES, RES); g.lineJoin = 'round'; g.lineCap = 'round';
      const t = new Fig(g, AX, AY, dir < 0 ? -1 : 1);
      DRAW[role][age](t, NATION_COLORS[color] || NATION_COLORS[0]);
      m = { canvas: c, small: null, w: W, h: H, ax: AX, ay: AY, smoke: t.smoke, len: LEN[role][age], tall: TALL[role][age] };
      this.cache.set(key, m);
    }
    return m;
  }
}
