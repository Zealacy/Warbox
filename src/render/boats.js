// Boats: the craft a squad crosses water in, one for each age (a longship, a galleon, a steamer and a landing
// craft), painted as toy models seen side on with the squad seated aboard; and the jetty at every harbour.
// Each boat is drawn once per colour, age, facing and crew size into a cached canvas.
import { NATION_COLORS } from '../config.js';
import { INK, rgba, shade } from './palette.js';
import { MAT, Fig, PX } from './toy.js';

const RES = 3, W = 76, H = 60, AX = 38, AY = 52;   // canvas size and where the waterline centre sits (model units)
const SKIN = '#f4c8a0', STEEL = '#ccd3de', FELT = '#3b3342', OLIVE = '#717d4f', CANVAS = '#f3ecd9';

// ------------------------------------------------------------------ hull kit
// A filled polygon of model points, shaded from the top down.
function poly(t, pts, col, lw = 1, a = 0.22, b = -0.3) {
  const g = t.g, s = pts.map(p => t.P(p[0], p[1], p[2]));
  let x0 = 1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, y] of s) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  g.beginPath(); s.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  const gr = g.createLinearGradient(x0, y0, x0 + (y1 - y0) * 0.3, y1);
  gr.addColorStop(0, shade(col, a)); gr.addColorStop(0.45, col); gr.addColorStop(1, shade(col, b));
  g.fillStyle = gr; g.fill();
  if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); }
}

// The gunwale from stern to bow: [x, height, half-beam]. o: L length, w half-beam, h freeboard amidships,
// bow / stern rise of the sheer at the ends, p fullness (higher is fuller), or wz(u) for a custom plan.
function gunwale(o) {
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const u = -1 + i / 12, a = Math.abs(u);
    pts.push([u * o.L / 2, o.h + (u > 0 ? o.bow : o.stern) * a * a * a, o.wz ? o.wz(u) : o.w * Math.sqrt(Math.max(0, 1 - a ** o.p))]);
  }
  return pts;
}
const beamAt = (G, x) => { let best = G[0]; for (const p of G) if (Math.abs(p[0] - x) < Math.abs(best[0] - x)) best = p; return best; };

// the far wall seen from inside, then the floor
function inside(t, o, G) {
  const D = o.deck;
  poly(t, G.map(([x, y, w]) => [x, y, w]).concat(G.map(([x, , w]) => [x, D, w * 0.8]).reverse()), o.inner, 1, 0.12, -0.35);
  poly(t, G.map(([x, , w]) => [x, D, w * 0.8]).concat(G.map(([x, , w]) => [x, D, -w * 0.8]).reverse()), o.floor, 0.8, 0.12, -0.2);
}
// the near side down to the waterline, with the hull dimly seen below the water; returns the waterline. o.rake: how far
// the bow leans out over the water
function outside(t, o, G) {
  const lean = x => (o.rake && x > 0 ? o.rake * (2 * x / o.L) ** 3 : 0);
  const top = G.map(([x, y, w]) => [x, y, -w]), wl = G.map(([x, , w]) => [x - lean(x), 0, -w * 0.9]);
  const g = t.g;
  t.trace(wl.concat(G.map(([x, , w]) => [(x - lean(x)) * 0.88, -3.2, -w * 0.4]).reverse())); g.fillStyle = rgba('#10264f', 0.32); g.fill();
  poly(t, top.concat(wl.slice().reverse()), o.skin, 1.3, 0.24, -0.32);
  return wl;
}
const foam = (t, wl) => { t.line(wl, rgba('#ffffff', 0.8), 1.4); };

// ------------------------------------------------------------------ crew
// seats fill the middle row first, then the far row, then the near one; middle seats before the ends
const ORDER = [1, 2, 0, 3];
const ROWS = [0, 3.7, -3.7];   // z of the middle, far and near rows
function crew(t, o, n, age, col, row) {
  for (let r = 0; r < 3; r++) {
    if (ROWS[r] !== row) continue;
    for (let i = 0; i < 4; i++) {
      const seat = r * 4 + i; if (seat >= n) continue;
      const x = o.xs[i] + (r === 1 ? 1.2 : r === 2 ? -1.2 : 0);
      bust(t, x, row, o.deck, age, col);
    }
  }
}
const HATS = [
  (t, x, y, z) => { t.disc(x, y + 1.1, z, 4.4, 1.2, STEEL); t.cap([x, y + 1.2, z], 3, STEEL, 0.8, 2.8); },
  (t, x, y, z, c) => { t.disc(x, y + 1.3, z, 4.9, 1.3, FELT); t.cap([x, y + 1.5, z], 2.8, FELT, 0.8, 2.6); t.limb([x - 1, y + 3.6, z], [x - 3.8, y + 2.6, z], 0.6, c.light, 0.5); },
  (t, x, y, z) => { t.disc(x, y + 1.2, z, 4.8, 1.1, OLIVE); t.cap([x, y + 1.3, z], 2.9, OLIVE, 0.8, 2.6); },
  (t, x, y, z, c) => { t.cap([x - 0.1, y + 0.5, z], 3.3, OLIVE, 0.8, 3.5); t.limb([x - 3.1, y + 0.9, z], [x + 3, y + 0.9, z], 0.45, c.base, 0.35); },
];
function bust(t, x, z, y, age, col) {
  t.pill(x - 2.5, y, x + 2.3, y + 6.2, z, 2, col.base);
  const hx = x + 0.2, hy = y + 8.6;
  t.ball([hx, hy, z], 2.8, SKIN, 0.8);
  t.ball([hx + 1.7, hy + 0.4, z - 0.2], 0.4, INK, 0);
  HATS[age](t, hx, hy, z, col);
}

// a pennant streaming back from the top of a mast
function pennant(t, x, y, col, len = 9) {
  t.panel([[x, y], [x - len, y - 1.3], [x - len * 0.75, y - 1.9], [x, y - 3]], 0, col, 0.8);
}
// a sail facing the viewer, bellied a little at the foot; stripes(t) paints over it, clipped to the cloth
function sail(t, x0, x1, top, foot, z, col, stripes) {
  const m = (x0 + x1) / 2, pts = [[x0, top], [x1, top], [x1 + 0.9, (top + foot) / 2], [x1 + 0.3, foot + 0.8], [m, foot - 0.8], [x0 - 0.3, foot + 0.8], [x0 - 0.9, (top + foot) / 2]];
  t.panel(pts, z, col, 1, 0.3, -0.22);
  if (stripes) {
    const g = t.g; g.save(); g.beginPath(); pts.map(([x, y]) => t.P(x, y, z)).forEach(([sx, sy], i) => (i ? g.lineTo(sx, sy) : g.moveTo(sx, sy))); g.closePath(); g.clip();
    stripes(); g.restore();
    g.beginPath(); pts.map(([x, y]) => t.P(x, y, z)).forEach(([sx, sy], i) => (i ? g.lineTo(sx, sy) : g.moveTo(sx, sy))); g.closePath(); g.lineWidth = 1; g.strokeStyle = INK; g.stroke();
  }
}
const rect = (t, x0, y0, x1, y1, z, col) => t.face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], col, 0);

// ------------------------------------------------------------------ the four boats
function longship(t, col, n) {   // Medieval: clinker hull, dragon prow, striped square sail, shields on the rail
  const o = { L: 40, w: 6.2, h: 4.2, bow: 6, stern: 5, p: 2, deck: 1, skin: MAT.wood, inner: MAT.woodDark, floor: '#c89a62', xs: [-9.5, -3.5, 2.5, 8.5] };
  const G = gunwale(o);
  inside(t, o, G);
  crew(t, o, n, 0, col, ROWS[1]);
  sail(t, -10.5, 10.5, 26, 11.5, 0.6, CANVAS, () => { for (const x of [-10.5, -2.1, 6.3]) rect(t, x, 9, x + 4.2, 27, 0.6, col.base); });
  t.limb([0, o.deck, 0], [0, 31, 0], 0.9, MAT.woodDark);
  t.limb([-11.4, 26.4, 0], [11.4, 26.4, 0], 0.6, MAT.woodDark);
  t.line([[0, 31, 0], [19.5, 10.5, 0]], rgba(INK, 0.6), 0.5); t.line([[0, 31, 0], [-19.5, 9.5, 0]], rgba(INK, 0.6), 0.5);
  crew(t, o, n, 0, col, ROWS[0]);
  crew(t, o, n, 0, col, ROWS[2]);
  const wl = outside(t, o, G);
  for (const f of [0.36, 0.7]) t.line(G.map(([x, y, w]) => [x, y * f, -w * (0.9 + 0.1 * f)]), rgba(INK, 0.38), 0.6);
  // shields along the near rail
  const shields = [col.base, CANVAS, col.dark];
  for (let k = 0; k < 9; k++) {
    const x = -13.6 + k * 3.4, [, y, w] = beamAt(G, x);
    t.ball([x, y - 0.9, -w - 0.2], 2.05, shields[k % 3], 0.8); t.ball([x, y - 0.9, -w - 0.3], 0.55, STEEL, 0.5);
  }
  // dragon at the prow, a curl at the stern
  t.limb([19.4, 8.6, 0], [21.2, 13.6, 0], 1.1, MAT.wood);
  t.panel([[20.2, 13.2], [24.8, 14.6], [24.6, 16.2], [22, 17.6], [19.9, 16.6]], 0, MAT.wood, 0.9);
  t.panel([[20.6, 16.8], [19.4, 19.4], [21.8, 17.4]], 0, col.base, 0.7);
  t.ball([22.3, 15.9, -0.3], 0.45, INK, 0);
  t.limb([-19.4, 8, 0], [-20.6, 12.4, 0], 1, MAT.wood); t.limb([-20.6, 12.4, 0], [-19, 14.6, 0], 0.9, MAT.wood); t.ball([-18.6, 14, 0], 0.9, MAT.wood, 0.7);
  foam(t, wl);
}

function galleon(t, col, n) {    // Gunpowder: tall dark hull, gun ports, two masts with canvas, a stern castle
  const o = { L: 42, w: 7, h: 7, bow: 3, stern: 1.2, p: 2.6, deck: 3.2, skin: '#8a5a32', inner: '#5e3c22', floor: '#c89a62', xs: [-6.5, -1, 4.5, 10] };
  const G = gunwale(o);
  inside(t, o, G);
  crew(t, o, n, 1, col, ROWS[1]);
  // fore and main masts
  sail(t, 7.6, 16.4, 21, 13, 0.5, CANVAS);
  sail(t, -6.5, 8.5, 24.5, 14, 0.5, CANVAS, () => { rect(t, -0.4, 13, 2.4, 26, 0.5, col.base); rect(t, -7.5, 18.2, 9.5, 20.4, 0.5, col.base); });
  sail(t, -4.6, 6.6, 33, 26.4, 0.5, CANVAS);
  t.limb([12, o.deck, 0], [12, 28, 0], 0.8, MAT.woodDark); t.limb([1, o.deck, 0], [1, 37, 0], 0.95, MAT.woodDark);
  for (const [a, b, y] of [[7, 17, 21.4], [-7.4, 9.4, 25], [-5.4, 7.4, 33.4]]) t.limb([a, y, 0], [b, y, 0], 0.5, MAT.woodDark);
  pennant(t, 1, 37.6, col.base, 10);
  t.line([[1, 37, 0], [27, 13.4, 0]], rgba(INK, 0.55), 0.5); t.line([[1, 37, 0], [-19, 14, 0]], rgba(INK, 0.55), 0.5);
  crew(t, o, n, 1, col, ROWS[0]);
  crew(t, o, n, 1, col, ROWS[2]);
  t.limb([18.6, 8.6, 0], [27.4, 13.6, 0], 0.7, MAT.woodDark);   // bowsprit
  const wl = outside(t, o, G);
  t.line(G.map(([x, y, w]) => [x, y - 1.4, -w * 0.99]), col.base, 1.8);
  for (const x of [-9, -3, 3, 9]) { const [, , w] = beamAt(G, x); rect(t, x - 1, 2.6, x + 1, 4.4, -w * 0.96, '#2a2026'); t.line([[x - 1.2, 4.6, -w * 0.97], [x + 1.2, 4.6, -w * 0.97]], col.base, 0.8); }
  // stern castle with a gallery of lit windows and a lantern
  t.box(-20.5, -4.2, 8.5, 8.4, 6.4, 6, '#8a5a32');
  for (const x of [-19.2, -16.6, -14.1]) t.win(x, 8.4, 1.6, 2, -4.2, MAT.lit);
  t.box(-21, -4.6, 9.5, 9.2, 12.4, 0.8, col.base, { lw: 0.9 });
  t.line([[-20.6, 13.2, -4.2], [-20.6, 16, -4.2]], INK, 0.8); t.ball([-20.6, 16.8, -4.2], 0.9, MAT.flame, 0.7);
  foam(t, wl);
}

function steamer(t, col, n) {    // Industrial: iron hull with a red boot-top, a deckhouse, a funnel in the nation's colour
  const o = { L: 44, w: 6.4, h: 5, bow: 2.6, stern: 0.6, p: 3, deck: 2.2, skin: '#3b3340', inner: '#5a5262', floor: '#b9a27e', xs: [0, 5.5, 11, 16.2] };
  const G = gunwale(o);
  inside(t, o, G);
  crew(t, o, n, 2, col, ROWS[1]);
  // deckhouse and funnel aft, a signal mast forward
  t.box(-19, -3.4, 10, 6.8, 4.4, 5, MAT.whitewash);
  for (const x of [-17.6, -14.6, -11.6]) t.win(x, 6.2, 1.8, 1.8, -3.4, MAT.glassDark);
  t.box(-19.6, -3.8, 11.2, 7.6, 9.4, 0.8, MAT.woodDark, { lw: 0.9 });
  t.cyl(-5.2, 0, 2.2, 4.2, 12.4, col.base); t.cyl(-5.2, 0, 2.25, 16.6, 1.6, '#2b2630');
  t.smoke.push(t.P(-5.2, 19, 0));
  t.limb([17, o.deck, 0], [17, 22, 0], 0.6, MAT.woodDark); pennant(t, 17, 22.4, col.base, 7);
  t.line([[17, 22, 0], [-5.2, 18, 0]], rgba(INK, 0.55), 0.5); t.line([[17, 22, 0], [22, 8, 0]], rgba(INK, 0.55), 0.5);
  crew(t, o, n, 2, col, ROWS[0]);
  crew(t, o, n, 2, col, ROWS[2]);
  const wl = outside(t, o, G);
  poly(t, wl.concat(G.map(([x, , w]) => [x, 1.2, -w * 0.92]).reverse()), '#c0503f', 0.7, 0.15, -0.2);
  for (const x of [-14, -10, -6, -2, 2, 6, 10]) { const [, , w] = beamAt(G, x); t.ball([x, 3.1, -w * 0.97], 0.6, MAT.glass, 0.5); }
  // a white rail on stanchions
  const rail = G.map(([x, y, w]) => [x, y + 1.5, -w]);
  t.line(rail, CANVAS, 0.9);
  for (let i = 2; i < G.length - 2; i += 2) t.line([[G[i][0], G[i][1], -G[i][2]], rail[i]], CANVAS, 0.6);
  foam(t, wl);
}

function lander(t, col, n) {     // Modern: a grey steel box with a bow ramp and a wheelhouse aft
  const GREY = '#8b95a3';
  const o = { L: 42, h: 6.2, bow: 0, stern: 0, deck: 1.4, skin: GREY, inner: '#6d7683', floor: '#9aa3ae', xs: [-7, -1.5, 4, 9.5],
    wz: u => u > 0 ? 7 : 7 * Math.sqrt(Math.max(0, 1 - Math.max(0, (-u - 0.7) / 0.3) ** 2)) };
  const G = gunwale(o);
  inside(t, o, G);
  // the bow ramp, with its ribs
  poly(t, [[21, 0, -6.3], [21, 7.4, -7], [21, 7.4, 7], [21, 0, 6.3]], shade(GREY, -0.08), 1.1);
  for (const z of [-4, -1, 2, 5]) t.line([[21, 0.6, z], [21, 7, z]], rgba(INK, 0.4), 0.6);
  crew(t, o, n, 3, col, ROWS[1]);
  crew(t, o, n, 3, col, ROWS[0]);
  crew(t, o, n, 3, col, ROWS[2]);
  const wl = outside(t, o, G);
  for (const x of [-12, -4, 4, 12]) t.line([[x, 0.4, -6.4], [x, 6, -7]], rgba(INK, 0.3), 0.6);
  t.line(G.map(([x, y, w]) => [x, y - 1, -w]), col.base, 1.6);
  // wheelhouse with a dark window band, a coloured roof and a radio mast
  t.box(-21, -3.2, 7, 6.4, 6.2, 6.4, GREY);
  rect(t, -20.4, 9.8, -14.6, 11.4, -3.2, '#2f3a4a');
  t.box(-21.3, -3.5, 7.6, 7, 12.6, 0.9, col.base, { lw: 0.9 });
  t.line([[-17.5, 13.5, 0], [-17.5, 22, 0]], INK, 0.8); pennant(t, -17.5, 22.4, col.base, 6);
  foam(t, wl);
}

const DRAW = [longship, galleon, steamer, lander];
export { poly, gunwale, beamAt, inside, outside, foam, bust, pennant, sail, rect, RES, CANVAS };   // the warships are built from the same parts (warships.js)

export class BoatSprites {
  constructor() { this.cache = new Map(); }
  // a boat for (nation colour, age, facing, crew): { canvas, small, w, h, ax, ay, smoke }
  get(color, age, dir, n) {
    n = Math.max(0, Math.min(12, n | 0)); age = Math.max(0, Math.min(3, age | 0));
    const key = ((color * 4 + age) * 2 + (dir < 0 ? 0 : 1)) * 13 + n;
    let m = this.cache.get(key);
    if (!m) {
      const c = document.createElement('canvas'); c.width = W * RES; c.height = H * RES;
      const g = c.getContext('2d'); g.scale(RES, RES); g.lineJoin = 'round'; g.lineCap = 'round';
      const t = new Fig(g, AX, AY, dir < 0 ? -1 : 1);
      DRAW[age](t, NATION_COLORS[color] || NATION_COLORS[0], n);
      m = { canvas: c, small: null, w: W, h: H, ax: AX, ay: AY, smoke: t.smoke };
      this.cache.set(key, m);
    }
    return m;
  }
  small(m) {   // a third-size copy for far away
    if (!m.small) {
      const c = document.createElement('canvas'); c.width = m.w; c.height = m.h;
      const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(m.canvas, 0, 0, m.w, m.h); m.small = c;
    }
    return m.small;
  }
}

// ------------------------------------------------------------------ drawing a boat on the board
// (sx, sy) is the boat's centre on screen; (fx, fy) its heading on the board. o: { moving, alpha, sink (0..1) }
export function drawBoat(g, r, m, sx, sy, fx, fy, time, seed, o = {}) {
  const ppt = r.ppt, k = ppt / PX, a = o.alpha ?? 1, sink = o.sink || 0, L = m.len || 1;
  g.save(); if (a < 1) g.globalAlpha = a;
  // a wake trailing back from the stern, and churned water
  if (o.moving) {
    const bx = sx - fx * 0.55 * L * ppt, by = sy - fy * 0.5 * ppt, px = -fy, py = fx;
    g.strokeStyle = rgba('#ffffff', 0.45); g.lineWidth = Math.max(1.2, 0.05 * ppt); g.lineCap = 'round';
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(bx + px * s * 0.16 * ppt, by + py * s * 0.1 * ppt);
      g.quadraticCurveTo(bx - fx * 0.6 * ppt + px * s * 0.3 * ppt, by - fy * 0.6 * ppt + py * s * 0.2 * ppt, bx - fx * 1.4 * ppt + px * s * 0.55 * ppt, by - fy * 1.4 * ppt + py * s * 0.36 * ppt);
      g.stroke();
    }
    for (let j = 0; j < 4; j++) {
      const u = (time * 1.1 + j / 4 + seed * 0.37) % 1, cx = bx - fx * u * 1.2 * ppt, cy = by - fy * u * 1.2 * ppt;
      g.fillStyle = rgba('#ffffff', 0.5 * (1 - u)); g.beginPath(); g.ellipse(cx, cy, (0.07 + u * 0.16) * ppt, (0.04 + u * 0.08) * ppt, 0, 0, 6.283); g.fill();
    }
  }
  // the water around the hull
  const rx = 0.74 * L * ppt, ry = 0.2 * ppt;
  g.fillStyle = rgba('#10264f', 0.16 * (1 - sink)); g.beginPath(); g.ellipse(sx + 0.06 * ppt, sy + 0.04 * ppt, rx, ry, 0, 0, 6.283); g.fill();
  g.strokeStyle = rgba('#ffffff', 0.32 * (1 - sink)); g.lineWidth = Math.max(1, 0.035 * ppt);
  g.beginPath(); g.ellipse(sx, sy, rx * (1 + 0.04 * Math.sin(time * 3 + seed)), ry, 0, 0, 6.283); g.stroke();
  // the boat, bobbing and rocking; a sinking boat settles below the waterline as it goes
  const bob = Math.sin(time * 2.1 + seed * 1.3) * 0.7 * k + sink * 16 * L * k, roll = Math.sin(time * 1.5 + seed) * (o.moving ? 0.03 : 0.045) + sink * 0.35 * (fx < 0 ? -1 : 1);
  if (sink > 0) { g.beginPath(); g.rect(sx - 2 * ppt, sy - 3 * ppt, 4 * ppt, 3 * ppt + 0.05 * ppt); g.clip(); }
  g.translate(sx, sy + bob); g.rotate(roll);
  const w = m.w * k, h = m.h * k;
  g.drawImage(w * r.dpr < m.w * 1.3 ? r.boats.small(m) : m.canvas, -m.ax * k, -m.ay * k, w, h);
  // funnel smoke, drifting astern
  if (m.smoke.length && ppt >= 20 && !sink) {
    const dir = fx < 0 ? 1 : -1;
    for (const [px, py] of m.smoke) for (let n = 0; n < 3; n++) {
      const u = (time * 0.5 + n / 3 + seed * 0.13) % 1;
      const x = (px - m.ax + dir * u * 7 + Math.sin(time * 1.3 + n) * 0.6) * k, y = (py - m.ay - u * 8) * k, rad = (1.1 + u * 2.4) * k;
      g.fillStyle = `rgba(90,84,96,${(0.5 * (1 - u)).toFixed(3)})`; g.beginPath(); g.arc(x, y, rad, 0, 6.283); g.fill();
    }
  }
  g.restore();
}

// ------------------------------------------------------------------ jetties
// A harbour's jetty runs from its pier (a shore tile) out over its dock (a sea tile), on posts.
const DECK = [['#b07a43', '#7d5431'], ['#a8743f', '#6e4a2c'], ['#cfc8b8', '#a8a090'], ['#dfe3e8', '#b9c0c9']];
export function drawJetty(g, r, M, age, color, time) {
  if (!(M.pier >= 0) || !(M.dock >= 0)) return;
  const w = r.map.w, ppt = r.ppt;
  const x0 = (M.pier % w) + 0.5, y0 = Math.floor(M.pier / w) + 0.5, x1 = (M.dock % w) + 0.5, y1 = Math.floor(M.dock / w) + 0.5;
  let dx = x1 - x0, dy = y1 - y0; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
  const sx0 = x0 + dx * 0.05, sy0 = y0 + dy * 0.05, ex = x1 + dx * 0.22, ey = y1 + dy * 0.22;
  const hw = 0.16, px = -dy * hw, py = dx * hw, lift = 0.1 * ppt;
  const [ax, ay] = r.toScreen(sx0 + px, sy0 + py), [bx, by] = r.toScreen(ex + px, ey + py), [cx, cy] = r.toScreen(ex - px, ey - py), [qx, qy] = r.toScreen(sx0 - px, sy0 - py);
  const [top, side] = DECK[age];
  // posts standing in the water, each with a ripple
  g.lineWidth = Math.max(1, 0.03 * ppt);
  for (let u = 0.35; u <= 1.01; u += 0.32) {
    for (const s of [-1, 1]) {
      const [wx, wy] = r.toScreen(sx0 + (ex - sx0) * u + px * s * 1.05, sy0 + (ey - sy0) * u + py * s * 1.05);
      g.strokeStyle = rgba('#ffffff', 0.35); g.beginPath(); g.ellipse(wx, wy + 0.02 * ppt, 0.07 * ppt, 0.025 * ppt, 0, 0, 6.283); g.stroke();
      g.fillStyle = side; g.strokeStyle = INK; g.beginPath(); g.rect(wx - 0.025 * ppt, wy - lift, 0.05 * ppt, lift); g.fill(); g.stroke();
    }
  }
  // the deck, with its thickness showing below
  const quad = (o, fill) => { g.beginPath(); g.moveTo(ax, ay - o); g.lineTo(bx, by - o); g.lineTo(cx, cy - o); g.lineTo(qx, qy - o); g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = Math.max(1, 0.035 * ppt); g.strokeStyle = INK; g.stroke(); };
  quad(lift * 0.4, side); quad(lift, top);
  if (age < 2) {   // planks
    g.strokeStyle = rgba(INK, 0.3); g.lineWidth = Math.max(0.6, 0.015 * ppt);
    for (let u = 0.08; u < 1; u += 0.08) {
      const ux = sx0 + (ex - sx0) * u, uy = sy0 + (ey - sy0) * u, [p0x, p0y] = r.toScreen(ux + px, uy + py), [p1x, p1y] = r.toScreen(ux - px, uy - py);
      g.beginPath(); g.moveTo(p0x, p0y - lift); g.lineTo(p1x, p1y - lift); g.stroke();
    }
  }
  // bollards at the end, and a lamp from the Industrial age on
  for (const s of [-1, 1]) {
    const [bx2, by2] = r.toScreen(ex - dx * 0.08 + px * s * 0.6, ey - dy * 0.08 + py * s * 0.6), rr = 0.035 * ppt;
    g.fillStyle = age < 2 ? '#6e4a2c' : '#4a4f5a'; g.strokeStyle = INK; g.lineWidth = Math.max(0.8, 0.02 * ppt);
    g.beginPath(); g.ellipse(bx2, by2 - lift - rr, rr, rr * 1.4, 0, 0, 6.283); g.fill(); g.stroke();
  }
  if (age >= 2) {
    const [lx, ly] = r.toScreen(ex - dx * 0.3 - px * 0.7, ey - dy * 0.3 - py * 0.7);
    g.strokeStyle = INK; g.lineWidth = Math.max(1, 0.025 * ppt); g.beginPath(); g.moveTo(lx, ly - lift); g.lineTo(lx, ly - lift - 0.32 * ppt); g.stroke();
    g.fillStyle = '#ffe39a'; g.beginPath(); g.arc(lx, ly - lift - 0.34 * ppt, 0.045 * ppt, 0, 6.283); g.fill(); g.stroke();
  }
  // the harbour's colours on a post at the shore end
  const col = NATION_COLORS[color] || NATION_COLORS[0], [fx0, fy0] = r.toScreen(sx0 - px * 1.3, sy0 - py * 1.3), fh = 0.42 * ppt, wave = Math.sin(time * 4) * 0.02 * ppt;
  g.strokeStyle = INK; g.lineWidth = Math.max(1, 0.03 * ppt); g.beginPath(); g.moveTo(fx0, fy0); g.lineTo(fx0, fy0 - fh); g.stroke();
  g.fillStyle = col.base; g.beginPath(); g.moveTo(fx0, fy0 - fh); g.lineTo(fx0 + 0.22 * ppt, fy0 - fh + 0.05 * ppt + wave); g.lineTo(fx0, fy0 - fh + 0.12 * ppt); g.closePath(); g.fill(); g.lineWidth = Math.max(0.8, 0.02 * ppt); g.stroke();
}
