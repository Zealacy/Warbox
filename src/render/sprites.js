// Toy soldiers: every role and age as a little painted figurine on a base, or a toy vehicle, in the same
// three-quarter view and light as the buildings. Each nation colour and age gets one sheet of
// 4 roles x 6 frames x 2 facings. A base sheet is drawn on first use; once the zoom settles the sheet is
// drawn again at exactly the zoom's size (shrunk from the base when far away, redrawn as vectors up close),
// so soldiers stay sharp and the renderer only ever copies unscaled pixels.
import { INK, rgba, shade } from './palette.js';
import { NATION_COLORS, ROLE_ORDER } from '../config.js';
import { PX, Fig } from './toy.js';

export { PX };
export const CW = 64, CH = 56, AX = 32, AY = 46;   // cell size and where the feet stand in it (model units)
export const FRAMES = 6;                            // 0 standing, 1-4 walking, 5 attacking
export const BASE = 1.5;                            // pixels per model unit of the base sheets
const MAX = 4;                                      // the sharpest sheet ever drawn (pixels per unit)

const M = {
  skin: '#f4c8a0', steel: '#ccd3de', steelDark: '#8e98a9', brass: '#e8b84e', bronze: '#c8873a',
  leather: '#8d5c37', wood: '#b47c45', woodDark: '#77512f', cloth: '#f3ecd9', boot: '#3a3037',
  khaki: '#c2b182', olive: '#717d4f', oliveDark: '#4f5838', gun: '#454852', gunLight: '#7a808c',
  tyre: '#312d36', horse: '#a96a3c', mane: '#3d2b22', grey: '#ddd6c8', feather: '#fbf7ec',
  felt: '#3b3342', rocket: '#ebe5d6', glass: '#9fd6ff',
};
const G = 2.2;   // top of a figure's base, where its feet stand

// ------------------------------------------------------------------ people
const DRESS = [
  { legs: '#7b5b3d', boot: '#4b3527', belt: M.leather },                    // Medieval: tunic and hose
  { legs: M.cloth, boot: M.boot, belt: '#f6f1e6', cross: true },            // Gunpowder: coat, breeches, cross belts
  { legs: M.khaki, boot: '#4d3b2d', belt: M.leather, buttons: true },       // Industrial: greatcoat and puttees
  { legs: '#56604a', boot: '#27242b', belt: '#3f4636', vest: true },        // Modern: fatigues and a vest
];

// feet for a frame: n = near foot [x, lift], r = far foot, by = body bob, sw = arm swing
function gait(f) {
  if (f < 1 || f > 4) return { n: [1.4, 0], r: [-1.4, 0], by: 0, sw: 0 };
  const p = f - 1;
  return { n: [[3, 0], [0.4, 0], [-3, 0], [0, 1.8]][p], r: [[-3, 0], [0, 1.8], [3, 0], [0.4, 0]][p], by: p % 2 ? 0.6 : -0.2, sw: [-1.8, 0, 1.8, 0][p] };
}
const far = col => shade(col, -0.2);

function base(t, col, rx = 6, rz = rx) { t.foot(rx * 1.05); t.cyl(0, 0, rx, 0, G, col, true, 0.9, rz); }

function arm(t, sh, hand, col, z, glove = M.skin) {
  const dx = hand[0] - sh[0], dy = hand[1] - sh[1], L = Math.hypot(dx, dy);
  if (L > 6.5) {   // bend the elbow down and back
    const e = [sh[0] + dx * 0.5 - 1.1, sh[1] + dy * 0.5 - 1.4, z];
    t.limb([sh[0], sh[1], z], e, 1.4, col); t.limb(e, [hand[0], hand[1], z], 1.3, col);
  } else t.limb([sh[0], sh[1], z], [hand[0], hand[1], z], 1.4, col);
  return () => t.ball([hand[0], hand[1], z], 1.25, glove, 0.8);
}

// A standing or kneeling soldier. o: coat, hat(t, hx, hy), back, front, held (callbacks), near/far hand
// positions (functions of the pose), kneel, glove.
function man(t, c, age, f, o = {}) {
  const d = DRESS[age], w = gait(f), kneel = !!o.kneel;
  const by = kneel ? -4.2 : w.by, coat = o.coat || c.base, glove = o.glove || M.skin;
  const hip = 10.2 + by, sh = 17.6 + by, k = { hip, sh, by, f, sw: w.sw, kneel };
  const farHand = (o.far && o.far(k)) || [-w.sw * 0.6 - 0.2, hip + 0.9];
  const nearHand = (o.near && o.near(k)) || [w.sw * 0.6 + 0.8, hip + 0.5];
  base(t, c.dark);
  // far arm and anything carried on the back sit behind the body
  const farGrip = arm(t, [0.1, sh, 2.3], farHand, far(coat), 2.3, far(glove)); farGrip();
  if (o.back) o.back(k);
  // legs
  const boot = (x, y, z, col) => t.limb([x - 0.5, y, z], [x + 1.5, y, z], 1.2, col);
  if (kneel) {
    t.limb([-0.3, hip, 1.3], [2, G + 1.1, 1.3], 1.8, far(d.legs)); t.limb([2, G + 1.1, 1.3], [-4, G + 1, 1.3], 1.6, far(d.legs));
    t.limb([-6, G + 0.9, 1.3], [-4.4, G + 0.9, 1.3], 1.2, far(d.boot));
    t.limb([0.4, hip, -1.3], [5, hip + 1.4, -1.3], 1.8, d.legs); t.limb([5, hip + 1.4, -1.3], [5.2, G + 1.3, -1.3], 1.65, d.legs);
    boot(5.4, G + 0.9, -1.3, d.boot);
  } else {
    const [rx, rl] = w.r, [nx, nl] = w.n;
    t.limb([-0.3, hip, 1.3], [rx, G + 1.6 + rl, 1.3], 1.75, far(d.legs)); boot(rx, G + 0.9 + rl, 1.3, far(d.boot));
    t.limb([0.3, hip, -1.3], [nx, G + 1.6 + nl, -1.3], 1.75, d.legs); boot(nx, G + 0.9 + nl, -1.3, d.boot);
  }
  // body
  if (age <= 1) t.panel([[-4.3, hip - 3.4], [4.5, hip - 3.4], [4, hip + 1], [-3.8, hip + 1]], 0, shade(coat, -0.06));
  t.pill(-3.8, hip - 1, 3.9, sh + 2.2, 0, 2.7, coat);
  if (o.plate) t.pill(-3.4, hip + 0.9, 3.7, sh + 1.6, 0, 2.2, M.steel, 0.8);
  if (d.vest) { t.pill(-4.1, hip + 0.4, 4.2, sh + 0.8, 0, 1.6, shade(c.dark, 0.08), 0.8); t.pill(1, hip + 1.4, 3.6, hip + 4, 0, 0.6, shade(c.dark, -0.15), 0.6); }
  t.limb([-3.7, hip + 0.4], [3.8, hip + 0.4], 0.62, d.belt, 0.55);
  if (d.cross && !o.plate) { t.stick([-3, sh + 1.4, 0], [3.2, hip + 0.9, 0], d.belt, 0.9); t.stick([3.2, sh + 1.4, 0], [-3, hip + 0.9, 0], d.belt, 0.9); }
  if (d.buttons) for (const y of [hip + 3, hip + 6]) t.ball([3.1, y, 0], 0.55, M.brass, 0.4);
  // head
  const hx = 0.5, hy = sh + 5.1;
  if (o.hatBack) o.hatBack(t, hx, hy);
  t.limb([0.3, sh + 1.6], [0.4, sh + 3], 1.2, M.skin, 0);
  t.ball([hx, hy, 0], 3.6, M.skin, 0.9);
  t.ball([hx + 2.2, hy + 0.5, -0.3], 0.5, INK, 0);
  if (o.hat) o.hat(t, hx, hy);
  if (o.front) o.front(k);
  const nearGrip = arm(t, [0.7, sh, -2.3], nearHand, coat, -2.3, glove);
  if (o.held) o.held(k);
  nearGrip();
}

// ------------------------------------------------------------------ hats
const hats = {
  kettle: (t, x, y) => { t.disc(x, y + 1.4, 0, 6, 1.6, M.steel); t.cap([x, y + 1.6, 0], 3.9, M.steel, 0.9, 3.6); },
  hood: c => (t, x, y) => { t.ball([x - 0.4, y + 0.4, 0], 4.2, c.light); t.panel([[x - 3.6, y + 2.2], [x - 7, y - 1.2], [x - 3, y - 2.6]], 0, c.light, 0.8); t.ball([x + 1.1, y - 0.1, 0], 2.7, M.skin, 0.7); t.ball([x + 2.5, y + 0.4, -0.3], 0.48, INK, 0); },
  morion: (t, x, y) => {
    t.panel([[x - 6.4, y + 3.2], [x - 4.4, y + 1.2], [x + 4.4, y + 1.2], [x + 6.4, y + 3.2], [x + 4, y + 2.2], [x - 4, y + 2.2]], 0, M.steel, 0.8);
    t.cap([x, y + 1.8, 0], 3.7, M.steel, 0.9, 4.2); t.panel([[x - 2.6, y + 5.2], [x, y + 7.6], [x + 2.6, y + 5.2]], 0, M.steel, 0.8);
  },
  cavalier: c => (t, x, y) => {
    t.disc(x, y + 1.8, 0, 6.8, 1.9, M.felt); t.cap([x, y + 2, 0], 3.6, M.felt, 0.9, 3.4);
    t.limb([x - 1.2, y + 4.4, -0.5], [x - 4.6, y + 3, -0.5], 0.8, c.light, 0.6); t.limb([x - 4.6, y + 3, -0.5], [x - 6, y + 1.2, -0.5], 0.6, c.light, 0.6);
  },
  kepi: c => (t, x, y) => {
    t.panel([[x - 3.6, y + 1], [x + 3.6, y + 1], [x + 3.1, y + 5.6], [x - 3.3, y + 5.2]], 0, c.dark, 0.9);
    t.limb([x - 3.5, y + 1.8], [x + 3.5, y + 1.8], 0.55, c.light, 0.4);
    t.panel([[x + 2.6, y + 1.4], [x + 6, y + 0.4], [x + 2.6, y + 0.4]], 0, M.felt, 0.7);
  },
  brodie: (t, x, y) => { t.disc(x, y + 1.6, 0, 6.6, 1.5, M.olive); t.cap([x, y + 1.8, 0], 3.8, M.olive, 0.9, 3.4); },
  combat: c => (t, x, y) => {
    t.cap([x - 0.2, y + 0.6, 0], 4.3, M.olive, 0.9, 4.6);
    t.limb([x - 4.1, y + 1.1], [x + 4, y + 1.1], 0.6, c.base, 0.4);
    t.limb([x + 1.2, y + 2.8, -0.4], [x + 3.4, y + 2.6, -0.4], 0.7, '#2c2a31', 0.4);
  },
  greathelm: c => (t, x, y) => {
    t.pill(x - 3.7, y - 3.9, x + 3.8, y + 3.6, 0, 1.4, M.steel);
    t.limb([x + 0.4, y + 0.6], [x + 3.7, y + 0.6], 0.38, INK, 0);
    t.limb([x - 0.4, y + 3.8, 0], [x - 2.6, y + 5.6, 0], 1, c.light, 0.6); t.ball([x - 3, y + 5.6, 0], 1.3, c.light, 0.6); t.ball([x - 1.2, y + 4.4, 0], 1.1, c.base, 0.6);
  },
  cuirassier: c => (t, x, y) => {
    t.limb([x - 2, y + 3.6], [x - 6.4, y - 1.6], 1.1, c.dark, 0.6);
    t.cap([x, y + 1.2, 0], 3.9, M.steel, 0.9, 4.4); t.limb([x - 3.2, y + 4.6], [x + 2.2, y + 6], 0.8, M.brass, 0.6);
    t.limb([x + 2.4, y + 1.1], [x + 5.2, y + 0.8], 0.45, M.steel, 0.4);
  },
};

// ------------------------------------------------------------------ weapons
function spear(t, a, b, tip = 4.4, col = M.wood) {
  t.limb(a, b, 0.55, col, 0.7);
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  const e = [b[0] + ux * tip, b[1] + uy * tip];
  t.panel([[b[0] - uy * 1.1, b[1] + ux * 1.1], e, [b[0] + uy * 1.1, b[1] - ux * 1.1], [b[0] - ux * 0.6, b[1] - uy * 0.6]], 0, M.steel, 0.7);
}
function roundShield(t, x, y, r, c) {
  t.ball([x, y, -0.6], r, c.base, 1);
  const g = t.g, [px, py] = t.P(x, y, -0.6);
  g.beginPath(); g.arc(px, py, r * 0.72, 0, 6.283); g.lineWidth = r * 0.22; g.strokeStyle = rgba(shade(c.light, 0.2), 0.85); g.stroke();
  t.ball([x, y, -0.6], r * 0.3, M.steel, 0.7);
}
function gun(t, butt, muzzle, stock, bayonet) {
  const dx = muzzle[0] - butt[0], dy = muzzle[1] - butt[1];
  const at = u => [butt[0] + dx * u, butt[1] + dy * u, butt[2] || 0];
  t.limb(at(0), at(0.58), 0.95, stock, 0.7);
  t.limb(at(0.4), at(1), 0.45, M.gun, 0.6);
  if (bayonet) { const L = Math.hypot(dx, dy); t.limb(at(1), at(1 + 4.6 / L), 0.28, M.steel, 0.45); }
}
function bow(t, top, mid, bot, string) {
  const g = t.g, A = t.P(top[0], top[1], 0), B = t.P(mid[0], mid[1], 0), C = t.P(bot[0], bot[1], 0);
  const ctl = [2 * B[0] - (A[0] + C[0]) / 2, 2 * B[1] - (A[1] + C[1]) / 2];
  g.beginPath(); g.moveTo(A[0], A[1]); g.quadraticCurveTo(ctl[0], ctl[1], C[0], C[1]);
  g.lineCap = 'round'; g.lineWidth = 2.6; g.strokeStyle = INK; g.stroke(); g.lineWidth = 1.2; g.strokeStyle = M.wood; g.stroke();
  const S = string ? t.P(string[0], string[1], 0) : null;
  g.beginPath(); g.moveTo(A[0], A[1]); if (S) g.lineTo(S[0], S[1]); g.lineTo(C[0], C[1]); g.lineWidth = 0.45; g.strokeStyle = '#f3ecd9'; g.stroke();
}

// ------------------------------------------------------------------ the four roles, by age
function line(t, c, age, f) {
  const atk = f === 5;
  if (age === 0) man(t, c, 0, f, {
    hat: hats.kettle, near: k => atk ? [3.2, k.sh - 2.6] : [3.6, k.hip + 3.6], far: k => [2.4, k.sh - 3.2],
    front: k => roundShield(t, 3.4, k.sh - 4.6, 5.3, c),
    held: k => atk ? spear(t, [-7.5, k.sh - 1.4], [20, k.sh - 3.6]) : spear(t, [4.5, G + 1], [6.1, 38.4]),
  });
  else if (age === 1) man(t, c, 1, f, {
    hat: hats.morion, plate: true,
    near: k => atk ? [-1.4, k.sh - 3] : [4, k.hip + 4.2], far: k => atk ? [5, k.sh - 2.8] : [4.8, k.sh - 0.4],
    held: k => atk ? spear(t, [-11, k.sh - 2.1], [24.5, k.sh - 3.6], 3.6) : spear(t, [4.3, G + 1], [5.4, 40.2], 3.4),
  });
  else if (age === 2) man(t, c, 2, f, {
    hat: hats.kepi(c), near: k => atk ? [1.8, k.sh - 1.4] : [3.6, k.hip + 0.8], far: k => atk ? [8.5, k.sh - 0.9] : undefined,
    held: k => atk ? gun(t, [-1, k.sh - 0.6], [16.5, k.sh - 0.2], M.wood, true) : gun(t, [3, k.hip - 1.4], [4.6, k.sh + 11], M.wood, true),
  });
  else man(t, c, 3, f, {
    hat: hats.combat(c), glove: '#2f2c33',
    back: k => t.pill(-6.3, k.hip + 1, -2.6, k.sh + 0.6, 1.2, 1.4, M.olive, 0.8),
    near: k => atk ? [1.8, k.sh - 1.4] : [2.2, k.sh - 3.4], far: k => atk ? [8, k.sh - 1] : [7, k.sh - 4.4],
    held: k => {
      const [b, m] = atk ? [[-0.5, k.sh - 0.8], [14, k.sh - 0.6]] : [[-0.5, k.sh - 1.6], [11.5, k.sh - 5.8]];
      t.limb(b, m, 0.95, M.gun, 0.7); const u = 0.45, p = [b[0] + (m[0] - b[0]) * u, b[1] + (m[1] - b[1]) * u];
      t.limb(p, [p[0] + 0.4, p[1] - 2.6], 0.6, M.gun, 0.5);
    },
  });
}

function ranged(t, c, age, f) {
  const atk = f === 5, walk = f >= 1 && f <= 4;
  if (age === 0) man(t, c, 0, f, {
    hat: hats.hood(c), coat: c.base,
    back: k => { t.limb([-4.4, k.hip + 0.6, 1.4], [-2.6, k.sh + 3.6, 1.4], 1.5, M.leather, 0.8); for (const dx of [-0.6, 0.5, 1.4]) t.limb([-2.8 + dx, k.sh + 3.6, 1.4], [-3.2 + dx, k.sh + 6.2, 1.4], 0.5, dx > 0 ? M.feather : c.light, 0.4); },
    near: k => atk ? [0.6, k.sh - 0.6] : undefined, far: k => atk ? [9.4, k.sh - 1.2] : [4.6, k.hip + 2.2],
    front: k => atk ? bow(t, [8.8, k.sh + 7.4], [12.2, k.sh - 1.2], [8.8, k.sh - 9.4], [0.6, k.sh - 0.6]) : bow(t, [5.2, k.hip + 10.4], [8.4, k.hip + 2.2], [5.2, k.hip - 6.2]),
    held: k => { if (atk) { t.limb([0.6, k.sh - 0.6], [13.4, k.sh - 1.2], 0.3, M.woodDark, 0.4); spear(t, [12.2, k.sh - 1.15], [13.4, k.sh - 1.2], 1.6, M.woodDark); } },
  });
  else if (age === 1) man(t, c, 1, f, {
    hat: hats.cavalier(c),
    near: k => atk ? [1.8, k.sh - 1.2] : [2.8, k.hip + 2.4], far: k => atk ? [9, k.sh - 0.6] : undefined,
    held: k => atk ? gun(t, [-0.8, k.sh - 0.6], [18, k.sh + 0.2], M.woodDark) : gun(t, [2.6, k.hip + 1.6], [-3.6, k.sh + 13], M.woodDark),
  });
  else if (age === 2) man(t, c, 2, f, {
    hat: hats.brodie, kneel: !walk,
    near: k => walk ? [2, k.sh + 0.8] : [5.6, 9.2], far: k => walk ? undefined : [6.6, 10.6],
    front: k => {
      if (walk) { t.limb([-6, k.sh + 2.1, -1], [3, k.sh + 2.4, -1], 1.4, M.gun, 0.8); t.limb([3, k.sh + 2.4, -1], [9, k.sh + 2.6, -1], 1.55, M.gunLight, 0.8); return; }
      t.box(-7.2, -2, 3.4, 2.6, 0, 2.6, M.olive, { lw: 0.8 });
      for (const [x, z] of [[7.5, 1.5], [12.6, -1], [14.2, 1.5]]) t.stick([10.4, 8.6, 0], [x, G - 1.4, z], M.gun, 0.7);
      t.limb([5.4, 9.6, -0.5], [9.6, 9.8, -0.5], 1.5, M.gun, 0.8);
      t.limb([9.6, 9.9, -0.5], [17.4, 10.2, -0.5], 1.65, M.gunLight, 0.8);
      for (const x of [11.5, 13.5, 15.5]) t.line([[x, 8.4, -0.5], [x, 11.6, -0.5]], rgba(INK, 0.55), 0.5);
      t.limb([17.4, 10.2, -0.5], [19.4, 10.3, -0.5], 0.6, M.gun, 0.5);
    },
  });
  else man(t, c, 3, f, {
    hat: hats.combat(c), glove: '#2f2c33', kneel: !walk,
    near: k => walk ? [2.6, k.sh - 0.8] : [1.8, k.sh - 0.6], far: k => walk ? undefined : [5.6, k.sh + 0.2],
    held: k => {
      const [a, b] = walk ? [[-7, k.sh + 0.6], [9, k.sh + 3.2]] : [[-8.5, k.sh + 1.4], [10.5, k.sh + 1.8]];
      t.limb(a, b, 1.45, M.olive, 0.8);
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
      t.limb([a[0] + ux * 6, a[1] + uy * 6], [a[0] + ux * 7.6, a[1] + uy * 7.6], 1.55, c.base, 0.6);
      t.ball([b[0] + ux * 1.6, b[1] + uy * 1.6], 1.9, M.oliveDark, 0.8);
      t.pill(a[0] + ux * 9 - 0.8, a[1] + uy * 9 + 1.3, a[0] + ux * 9 + 1.2, a[1] + uy * 9 + 3.1, -0.5, 0.4, M.gun, 0.6);
    },
  });
}

// a horse in a four-step gallop, its far legs a shade darker
function horse(t, c, f, coat, cloth) {
  const p = f >= 1 && f <= 4 ? f - 1 : -1, by = p < 0 ? 0 : [-0.3, 0.7, -0.3, 0.7][p];
  const A = p < 0 ? [1.4, 0] : [[2.8, 0], [0.4, 0], [-2.6, 0], [0.6, 2.4]][p];
  const B = p < 0 ? [-1.2, 0] : [[-2.6, 0], [0.6, 2.4], [2.8, 0], [0.4, 0]][p];
  const legPair = (hx, foot, z, col) => {
    const knee = [hx + foot[0] * 0.45, 6.6 + foot[1] * 0.7];
    t.limb([hx, 11.5 + by, z], knee, 1.55, col, 0.8); t.limb(knee, [hx + foot[0], G + 0.8 + foot[1], z], 1.05, col, 0.8);
    t.limb([hx + foot[0] - 0.3, G + 0.5 + foot[1], z], [hx + foot[0] + 0.9, G + 0.5 + foot[1], z], 1, M.mane, 0.6);
  };
  legPair(6.8, B, 2, far(coat)); legPair(-6.6, A, 2, far(coat));
  t.limb([-9.4, 15.6 + by], [-12.2, 8.8 + by], 1.3, M.mane, 0.8);
  t.ball([0, 13.6 + by, 0], 9.8, coat, 0.9, 5);
  t.panel([[5.4, 11.6 + by], [9.6, 13 + by], [14.6, 21.4 + by], [12, 23.8 + by], [6.4, 18 + by]], 0, coat);
  t.ball([14.6, 21.2 + by, 0], 3.9, coat, 0.9, 2.2, 0.55);
  t.limb([7.4, 17.8 + by], [11.6, 23.4 + by], 0.95, M.mane, 0.6);
  t.panel([[11.2, 24.6 + by], [11.8, 27 + by], [12.8, 24.2 + by]], 0, coat, 0.6);
  t.ball([14.4, 22.4 + by, -0.3], 0.5, INK, 0);
  if (cloth) cloth(by);
  legPair(6.2, A, -2, coat); legPair(-7.2, B, -2, coat);
  return by;
}

function rider(t, c, age, f, by, o) {
  const hip = 17.2 + by, sh = 24.6 + by;
  const farHand = o.far ? o.far(sh) : [4.2, hip + 3];
  arm(t, [0.1, sh, 2.3], farHand, far(o.coat || c.base), 2.3, far(M.skin))();
  t.limb([0, hip, -1.6], [3.2, hip - 3, -1.6], 1.8, o.legs); t.limb([3.2, hip - 3, -1.6], [2.4, hip - 7.6, -1.6], 1.6, M.boot);
  t.limb([1.8, hip - 8, -1.6], [4, hip - 8, -1.6], 1.1, M.boot);
  t.pill(-3.4, hip - 1, 3.6, sh + 2, 0, 2.6, o.coat || c.base);
  if (o.plate) t.pill(-3.1, hip + 1, 3.4, sh + 1.6, 0, 2.2, M.steel, 0.8);
  t.limb([-3.3, hip + 0.4], [3.5, hip + 0.4], 0.6, M.leather, 0.5);
  const hx = 0.5, hy = sh + 5;
  t.limb([0.3, sh + 1.6], [0.4, sh + 3], 1.2, M.skin, 0);
  t.ball([hx, hy, 0], 3.5, M.skin, 0.9); t.ball([hx + 2.1, hy + 0.5, -0.3], 0.5, INK, 0);
  o.hat(t, hx, hy);
  if (o.front) o.front(sh);
  const hand = o.near(sh), grip = arm(t, [0.7, sh, -2.3], hand, o.coat || c.base, -2.3);
  if (o.held) o.held(sh);
  grip();
}

function wheelSet(t, xs, y, zN, zF, r, col, hub, f, spokes = 4) {
  const turn = -(f >= 1 && f <= 4 ? f - 1 : 0) * Math.PI / (spokes * 4);
  for (const x of xs) t.wheel(x, y, zF, r, far(col), far(hub), turn, spokes);
  return () => { for (const x of xs) t.wheel(x, y, zN, r, col, hub, turn, spokes); };
}
function roundel(t, x, y, z, r, c) { t.ball([x, y, z], r, '#fbf6ea', 0.6); t.ball([x, y, z], r * 0.62, c.base, 0); }

function shock(t, c, age, f) {
  const atk = f === 5;
  if (age === 0) {
    base(t, c.dark, 12, 5.5);
    const by = horse(t, c, f, M.grey, by => {
      t.panel([[-9.6, 18.6 + by], [8.6, 18.6 + by], [9.6, 9 + by], [7.4, 7.6 + by], [5, 9 + by], [2.6, 7.6 + by], [0.2, 9 + by], [-2.2, 7.6 + by], [-4.6, 9 + by], [-7, 7.6 + by], [-9.6, 9 + by]], -1, c.base);
      t.limb([-9.4, 18.4 + by, -1], [8.6, 18.4 + by, -1], 0.8, c.light, 0.5);
      t.stick([11.6, 23.4 + by, -0.6], [16.4, 20.6 + by, -0.6], c.dark, 0.5); t.stick([12.6, 21.2 + by, -0.6], [4.6, 20.4 + by, -0.6], c.dark, 0.35);
    });
    rider(t, c, 0, f, by, {
      legs: M.steel, hat: hats.greathelm(c), plate: true,
      front: sh => { t.panel([[-6.4, sh - 1.4], [-0.6, sh - 1.4], [-0.6, sh - 6.4], [-3.5, sh - 9.2], [-6.4, sh - 6.4]], -2.6, c.base); t.panel([[-5.4, sh - 2.6], [-1.6, sh - 2.6], [-3.5, sh - 5.4]], -2.7, c.light, 0); },
      near: sh => atk ? [3.4, sh - 3.4] : [3.6, sh - 4.4],
      held: sh => {
        const [a, b] = atk ? [[-6, sh - 2.6], [27, sh - 4.4]] : [[3, sh - 9.6], [9.4, sh + 14.6]];
        t.limb(a, b, 0.7, M.wood, 0.7);
        const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
        spear(t, [b[0] - ux, b[1] - uy], b, 3, M.wood);
        const q = [b[0] - ux * 2.4, b[1] - uy * 2.4], tail = [q[0] - ux * 6.4 - uy * 1.6, q[1] - uy * 6.4 + ux * 1.6];
        t.panel([q, [q[0] - uy * 2.6, q[1] + ux * 2.6], tail], -0.2, c.light, 0.6);
      },
    });
  } else if (age === 1) {
    base(t, c.dark, 12, 5.5);
    const by = horse(t, c, f, M.horse, by => {
      t.panel([[-6.4, 18.2 + by], [4.6, 18.2 + by], [4.2, 10.6 + by], [-6, 10.6 + by]], -1, c.base, 0.8);
      t.limb([-6.2, 10.9 + by, -1], [4.3, 10.9 + by, -1], 0.55, M.brass, 0.4);
    });
    rider(t, c, 1, f, by, {
      legs: M.cloth, hat: hats.cuirassier(c), plate: true,
      near: sh => atk ? [7, sh + 1.2] : [3.4, sh - 2.4],
      held: sh => {
        const [h, tip] = atk ? [[7, sh + 1.2], [16.6, sh + 7.6]] : [[3.4, sh - 2.4], [5.4, sh + 10.6]];
        t.limb(h, tip, 0.5, M.steel, 0.5); t.limb([h[0] - 1.2, h[1] + 0.4], [h[0] + 1.2, h[1] - 0.4], 0.5, M.brass, 0.4);
      },
    });
  } else if (age === 2) {   // armoured car
    t.foot(17, 5.5, 1);
    const near = wheelSet(t, [-7.6, 7.2], 3.9, -5.6, 5.6, 3.9, M.tyre, M.gunLight, f, 3);
    t.box(-12.5, -5, 24.5, 10, 3.6, 6.6, c.base);
    t.box(-9.5, -4.4, 15.5, 8.8, 10.2, 3.6, shade(c.base, 0.06));
    t.box(9.8, -4.6, 3.6, 9.2, 3.6, 4.2, shade(c.base, -0.06));
    t.cyl(-2.2, 0, 4, 13.8, 3.6, c.base, true, 0.9);
    t.cap([-2.2, 17.4, 0], 4, shade(c.base, 0.08), 0.9, 1.6);
    t.limb([1.4, 15.6, -1], [12.4, 16.2, -1], 0.6, M.gun, 0.6);
    t.face([[2, 11.4, -4.4], [5.4, 11.4, -4.4], [5.4, 12.8, -4.4], [2, 12.8, -4.4]], '#2c2a31', 0.6);
    roundel(t, -5.6, 7, -5, 2, c);
    t.limb([-11, 10.4, -5], [8, 10.4, -5], 0.35, shade(c.base, -0.35), 0);
    near();
  } else {   // tank
    t.foot(19, 6, 1);
    t.box(-15, -6.6, 30, 13.2, 0.8, 6, '#3f3a45');
    t.box(-13.6, -6, 27.6, 12, 6.8, 4.4, c.base);
    t.box(12, -5.6, 3.6, 11.2, 6.8, 2.6, shade(c.base, -0.05));
    const p = f >= 1 && f <= 4 ? f - 1 : 0;
    for (let x = -14.4 + (p * 0.6) % 2.4; x < 15; x += 2.4) t.line([[x, 0.9, -6.6], [x, 2, -6.6]], '#5e5866', 0.6);
    for (const x of [-11, -6, -1, 4, 9]) t.wheel(x, 3.9, -6.7, 2.3, '#4a4552', M.gunLight, -p * Math.PI / 12, 3);
    t.box(-6.4, -4.6, 12, 9.2, 11.2, 4.4, c.base);
    t.box(-3.6, -3.8, 6.4, 7.6, 15.6, 1.2, shade(c.base, 0.05), { lw: 0.7 });
    const [bx, kick] = atk ? [24, -1.6] : [26, 0];
    t.limb([5.6 + kick, 13.4, -0.6], [bx + kick, 13.6, -0.6], 0.95, shade(c.base, -0.1), 0.7);
    t.limb([bx + kick - 2.2, 13.6, -0.6], [bx + kick, 13.6, -0.6], 1.3, M.gun, 0.6);
    t.stick([-5, 15.6, 3], [-7, 26, 3], M.gun, 0.4);
    roundel(t, -0.4, 13.4, -4.6, 1.7, c);
    t.limb([-13.4, 9, -6], [13.8, 9, -6], 0.35, shade(c.base, -0.35), 0);
  }
}

function siege(t, c, age, f) {
  const atk = f === 5, kick = atk ? -2 : 0;
  if (age === 0) {   // catapult
    t.foot(16, 5.5, 1);
    const near = wheelSet(t, [-8.6, 7.6], 3.4, -5.6, 4.4, 3.2, M.wood, M.woodDark, f, 3);
    t.box(-12.6, 1.6, 25, 2.2, 3.4, 2.4, shade(M.wood, -0.1));
    t.box(-12.6, -5.4, 25, 2.2, 3.4, 2.4, M.wood);
    t.box(-11, -4.6, 2, 9, 4, 1.6, M.wood);
    for (const z of [3, -4.6]) { t.stick([-1, 5.4, z], [3, 15.6, z], M.wood, 1.3); t.stick([7, 5.4, z], [3, 15.6, z], M.wood, 1.3); }
    t.limb([3, 15.6, -4.8], [3, 15.6, 3.2], 0.9, M.woodDark, 0.6);
    const [a, b] = atk ? [[3, 15.6, -0.6], [10.4, 28.4, -0.6]] : [[3, 15.6, -0.6], [-11.4, 7.8, -0.6]];
    t.limb(a, b, 0.95, M.wood, 0.8);
    t.ball(b, 2.4, M.woodDark, 0.8, 1.6);
    if (!atk) t.ball([b[0], b[1] + 1.6, -0.6], 1.6, M.steelDark, 0.7);
    t.panel([[-6.4, 5.4], [4.8, 5.4], [4.8, 3.6], [-6.4, 3.6]], -5.5, c.base, 0.6);
    near();
  } else if (age === 1) {   // cannon
    t.foot(15, 5, 0);
    t.wheel(0 + kick, 6, 4.6, 6, far(M.wood), far(M.woodDark), 0, 6);
    t.limb([-12.6 + kick, 2.6, 0], [1.6 + kick, 7.6, 0], 1.8, c.dark, 0.8);
    const lift = atk ? 1.2 : 0;
    t.limb([-6 + kick, 9.2 - lift * 0.4], [13.4 + kick, 10.6 + lift], 2.1, M.bronze, 0.9);
    t.limb([-6.6 + kick, 9.1 - lift * 0.4], [-3.4 + kick, 9.4 - lift * 0.3], 2.6, M.bronze, 0.8);
    t.limb([12.4 + kick, 10.5 + lift], [13.6 + kick, 10.6 + lift], 2.5, M.bronze, 0.8);
    t.ball([-7.6 + kick, 9.1, 0], 1, M.bronze, 0.6);
    t.wheel(0 + kick, 6, -4.6, 6, M.wood, M.woodDark, -(f >= 1 && f <= 4 ? f - 1 : 0) * Math.PI / 24, 6);
    t.panel([[-11.4 + kick, 2.4], [-9.4 + kick, 2.4], [-9.4 + kick, 4.8], [-11.4 + kick, 4.8]], -2, c.light, 0.5);
  } else if (age === 2) {   // howitzer
    t.foot(16, 5.5, 0);
    t.stick([-14, G - 0.8, 3.6], [1, 6.4, 1.6], shade(c.dark, -0.1), 1.6);
    t.wheel(1.6 + kick, 4.8, 5, 4.8, far(M.tyre), far(M.gunLight), 0, 3);
    const up = atk ? 4 : 1.6;
    t.limb([-6 + kick, 8.6], [15 + kick, 11.2 + up], 1.45, shade(c.base, -0.1), 0.8);
    t.limb([-4 + kick, 7.8], [6 + kick, 9.4 + up * 0.5], 1.7, M.olive, 0.8);
    t.limb([13.4 + kick, 11 + up * 0.95], [15.6 + kick, 11.3 + up], 1.8, M.gun, 0.6);
    t.panel([[1.4 + kick, 3.6], [5, 3.6], [5, 15.4], [3.6, 16.8], [1.4, 16.8]], -3.6, c.base);
    t.stick([-14, G - 0.8, -3.6], [1, 6.4, -1.6], c.dark, 1.6);
    t.wheel(1.6 + kick, 4.8, -5, 4.8, M.tyre, M.gunLight, -(f >= 1 && f <= 4 ? f - 1 : 0) * Math.PI / 12, 3);
  } else {   // rocket artillery truck
    t.foot(18, 6, 1);
    const near = wheelSet(t, [-9.6, -3.4, 8.6], 3.2, -5.4, 5.4, 3.2, M.tyre, M.gunLight, f, 3);
    t.box(-14.4, -5, 29, 10, 3.4, 2.6, '#3f3a45');
    t.box(7, -5, 7.8, 10, 6, 7.4, c.base);
    t.box(7, -5.2, 7.8, 0.3, 9.6, 3, M.glass, { lw: 0.7, top: false });
    t.box(-14, -4.6, 19.6, 9.2, 6, 2, shade(c.base, -0.12));
    const [a, b] = atk ? [[-12.6, 8.6], [1.2, 20.4]] : [[-13.4, 9.4], [3.4, 15.2]];
    for (const [z, y] of [[2.4, 0], [0, 0], [-2.4, 0], [2.4, 2.6], [0, 2.6], [-2.4, 2.6]]) t.limb([a[0], a[1] + y, z], [b[0], b[1] + y, z], 1.25, z < 0 ? c.base : far(c.base), 0.7);
    for (const z of [-2.4, 0, 2.4]) for (const y of [0, 2.6]) t.ball([b[0] + 0.6, b[1] + y + 0.2, z], 0.9, M.rocket, 0.5);
    t.stick([-4, 6.8, -1], [-6.6, a[1] + 3.6, -1], M.gun, 0.9);
    roundel(t, 10.9, 9.6, -5.1, 1.8, c);
    near();
  }
}

const DRAW = { line, ranged, shock, siege };

// ------------------------------------------------------------------ sheets
// A sheet holds one row per role; rows can be drawn a few at a time so a big sheet never stalls a frame.
function newSheet(S) {
  const cw = Math.max(4, Math.round(CW * S)), ch = Math.max(4, Math.round(CH * S));
  const c = document.createElement('canvas'); c.width = cw * FRAMES * 2; c.height = ch * ROLE_ORDER.length;
  return { canvas: c, cw, ch, ax: AX * cw / CW, ay: AY * ch / CH, s: cw / CW, rows: 0 };
}
function drawRow(P, color, age) {
  const g = P.canvas.getContext('2d'), col = NATION_COLORS[color] || NATION_COLORS[0], r = P.rows, role = ROLE_ORDER[r];
  const sx = P.cw / CW, sy = P.ch / CH;
  for (let side = 0; side < 2; side++) for (let f = 0; f < FRAMES; f++) {
    g.save(); g.translate((side * FRAMES + f) * P.cw, r * P.ch);
    g.beginPath(); g.rect(0, 0, P.cw, P.ch); g.clip();
    g.scale(sx, sy); g.lineJoin = 'round'; g.lineCap = 'round';
    DRAW[role](new Fig(g, AX, AY, side ? -1 : 1), col, age, f);
    g.restore();
  }
  P.rows++;
}
function drawSheet(color, age, S) { const P = newSheet(S); while (P.rows < ROLE_ORDER.length) drawRow(P, color, age); return P; }

export class UnitSprites {
  constructor() { this.base = new Map(); this.pages = new Map(); this.scale = 0; this.want = 0; this.since = 0; this.queue = []; this.busy = null; this.built = 0; }
  // the base sheet for a colour and age, drawn on first use. With soon set, at most one is drawn per frame and
  // the colour's sheet for another age stands in meanwhile.
  sheet(color, age, soon = false) {
    const k = color * 4 + age; let p = this.base.get(k);
    if (p) return p;
    if (soon && this.built > 0) for (let a = 0; a < 4; a++) { const q = this.base.get(color * 4 + a); if (q) return q; }
    this.built++; p = drawSheet(color, age, BASE); this.base.set(k, p);
    return p;
  }
  // tell the sprites the zoom (pixels per model unit) once a frame; a new size is used once it has held for a moment
  zoom(S, time) {
    this.built = 0;
    S = Math.min(MAX, Math.max(0.1, S));
    if (Math.abs(S - this.want) > this.want * 0.01) { this.want = S; this.since = time; }
    else if (this.scale !== this.want && time - this.since > 0.12) { this.scale = this.want; this.pages.clear(); this.queue.length = 0; this.busy = null; }
  }
  // the sheet at the settled zoom, or null while it is still to be drawn
  page(color, age) {
    if (this.scale !== this.want) return null;
    const k = color * 4 + age, p = this.pages.get(k);
    if (p) return p;
    if (this.scale && !this.queue.includes(k)) this.queue.push(k);
    return null;
  }
  // draw waiting sheets, a row at a time, for up to ms milliseconds (always at least one row)
  work(ms) {
    const t0 = performance.now();
    while (this.queue.length && performance.now() - t0 < ms) {
      const k = this.queue[0], color = k >> 2, age = k & 3, S = this.scale;
      if (Math.abs(S / BASE - 1) < 0.03) { this.pages.set(k, this.sheet(color, age)); this.queue.shift(); continue; }
      if (!this.busy || this.busy.k !== k) this.busy = { k, P: newSheet(S) };
      drawRow(this.busy.P, color, age);
      if (this.busy.P.rows === ROLE_ORDER.length) { this.pages.set(k, this.busy.P); this.queue.shift(); this.busy = null; }
    }
  }
  // where a frame sits in a sheet
  static cell(P, role, frame, face) { return [((face < 0 ? FRAMES : 0) + frame) * P.cw, ROLE_ORDER.indexOf(role) * P.ch]; }
}

// Small role glyphs for squad banners and buttons (white on a team-coloured flag).
export function roleGlyph(g, role, x, y, s, col = '#fff') {
  g.save(); g.translate(x, y); g.scale(s / 16, s / 16); g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
  if (role === 'line') { g.lineWidth = 2; g.beginPath(); g.moveTo(0, 7); g.lineTo(0, -7); g.stroke(); g.beginPath(); g.moveTo(0, -8); g.lineTo(-2.5, -4); g.lineTo(2.5, -4); g.closePath(); g.fill(); g.beginPath(); g.arc(-3.5, 1.5, 4, 0, Math.PI * 2); g.fill(); }
  else if (role === 'ranged') { g.lineWidth = 2; g.beginPath(); g.arc(-3, 0, 7, -Math.PI / 2.4, Math.PI / 2.4); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.moveTo(-6, 0); g.lineTo(7, 0); g.stroke(); g.beginPath(); g.moveTo(8, 0); g.lineTo(4, -2.5); g.lineTo(4, 2.5); g.closePath(); g.fill(); }
  else if (role === 'shock') { g.beginPath(); g.moveTo(-6, 6); g.lineTo(-3, -2); g.lineTo(2, -6); g.lineTo(6, -5); g.lineTo(5, -1); g.lineTo(1, 0); g.lineTo(3, 6); g.closePath(); g.fill(); }
  else if (role === 'patrol') { g.beginPath(); g.moveTo(-7.5, 3); g.lineTo(7.5, 3); g.lineTo(4.5, 7); g.lineTo(-5, 7); g.closePath(); g.fill(); g.lineWidth = 1.6; g.beginPath(); g.moveTo(-1.5, 3); g.lineTo(-1.5, -8); g.stroke(); g.beginPath(); g.moveTo(0.3, -7.5); g.lineTo(6.4, 1.2); g.lineTo(0.3, 1.2); g.closePath(); g.fill(); g.beginPath(); g.moveTo(-3.2, -4.4); g.lineTo(-6.6, 1.2); g.lineTo(-3.2, 1.2); g.closePath(); g.fill(); }
  else if (role === 'gunship') { g.beginPath(); g.moveTo(-8.5, 2.4); g.lineTo(8.5, 2.4); g.lineTo(6, 7); g.lineTo(-6.6, 7); g.closePath(); g.fill(); g.fillRect(-5.6, -2, 7.4, 3.4); g.fillRect(-3.8, -7.6, 2.8, 5); g.lineWidth = 2.2; g.beginPath(); g.moveTo(1.6, -0.4); g.lineTo(7.4, -4); g.stroke(); }
  else if (role === 'fighter' || role === 'bomber') {   // seen from above, nose up: a bomber's wings are wider and squarer
    const w = role === 'bomber' ? 8.6 : 7.6, c = role === 'bomber' ? 3.6 : 2.6;
    g.fillRect(-1.5, -7.6, 3, 14.6); g.fillRect(-w, -4.2, w * 2, c); g.fillRect(-3.4, 5, 6.8, 2.2);
    if (role === 'bomber') { g.fillRect(-5.4, -6.2, 1.8, 3); g.fillRect(3.6, -6.2, 1.8, 3); } else g.fillRect(-3.2, -8.4, 6.4, 1.3);
  }
  else { g.beginPath(); g.arc(0, 1, 5.5, 0, Math.PI * 2); g.fill(); g.lineWidth = 1.6; g.beginPath(); g.moveTo(3, -4); g.quadraticCurveTo(6, -8, 8, -7); g.stroke(); }
  g.restore();
}
