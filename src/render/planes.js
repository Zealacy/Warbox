// Planes on the Classic board: cut-out toys seen from above at the board's own slant, hanging from two threads.
// Everything is given as [left, up, forward] in fortieths of a tile and turned, banked and flattened as it is drawn.
import { NATION_COLORS, ROLES } from '../config.js';
import { INK, shade } from './palette.js';
import { CRUISE, heightOf, sizeAt } from './flight.js';

const { sin, cos, max, min, abs, atan2, PI } = Math, SE = sin(47 * PI / 180), CE = cos(47 * PI / 180), FAN = [-0.24, 0, 0.24], LIE = 6;
const near = a => { a %= 2 * PI; return a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a; };
const both = pts => [...pts, ...pts.slice().reverse().map(([l, f]) => [-l, f])];   // half an outline, mirrored

const WING = (w, back, front, r = 2.4) => both([[w - r, front], [w, front - r], [w, back + r], [w - r, back]]);
const PARTS = {
  fighter2: { eye: [13.5, 17, 2], len: 19, props: [[0, 9, 14, 8]], low: [WING(19, -4, 5), 6], body: [both([[4.4, 12.6], [4.6, 5], [3.2, -8], [1.4, -19]]), 10], nose: both([[4.8, 13], [4.8, 8.6]]), tail: [WING(8.5, -19, -13, 1.6), 10], fin: [[0, 10, -19.5], [0, 10, -12.6], [0, 17, -16], [0, 17, -19.5]], struts: [14], top: [WING(22, -2.2, 8.2), 16], band: [8.6, 11], round: [16, 3, 3.4], pilot: [14, -3] },
  bomber2: { eye: [18, 21, 1], len: 25, props: [[12, 13.6, 11, 7], [-12, 13.6, 11, 7]], low: [WING(26, -5.4, 6.6), 7], body: [both([[2, 20.4], [4.8, 15], [5.2, 6], [3, -14], [1.6, -25]]), 12], cream: true, tail: [WING(10, -26, -18, 1.6), 12], fin: [[8.6, 10, -26], [8.6, 10, -18.6], [8.6, 18, -22], [8.6, 18, -26]], fin2: true, struts: [6, 23], pods: [12, -4, 8.6, 3], top: [WING(29, -4.4, 8.6), 21], band: [13.8, 16.4], round: [22.4, 2, 4.2], pilot: [17, 14], pilot2: [17.4, 3] },
  fighter3: { eye: [8.5, 12, -7], len: 21, props: [], low: [both([[3.6, 8], [18, -13], [18, -17], [3, -16]]), 7], body: [both([[0.6, 26], [2.4, 15], [3.8, 4], [3.6, -14], [2.6, -20]]), 9], nose: both([[0.6, 26], [1.4, 21]]), fin: [[4, 10, -20], [4, 10, -10], [6, 19, -15], [6, 19, -20]], fin2: true, round: [11, -10.6, 3], low3: true, canopy: [7.4, 2.4, 5] },
  bomber3: { eye: [14, 15, -5], len: 28, props: [], low: [both([[4, 9.6], [29, -10], [29, -14.4], [6, -4.6]]), 11], body: [both([[1, 28], [3.8, 21], [4.4, 14], [4.2, -8], [2.4, -21], [1, -28]]), 11], cream: true, jets: [[11, 1], [18, -4]], tail: [both([[2, -20], [11, -26], [11, -28.6], [2, -25.6]]), 12], fin: [[0, 13, -28.6], [0, 13, -16.6], [0, 26, -24], [0, 26, -29.4]], round: [21, -8.6, 3.2], low3: true, canopy: [20.4, 2.8, 2.2] },
};

function paint(g, S, P, col, prop, far) {
  const at = (l, u, f) => S(l, u, f), path = pts => { g.beginPath(); pts.forEach((p, i) => { const q = at(...p); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); };
  const slab = (pts, u, fill, lw = 1.5) => { path(pts.map(([l, f]) => [l, u, f])); g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw * S.k; g.strokeStyle = INK; g.stroke(); } };
  const disc = (l, u, f, r, fill, lw = 0) => slab(Array.from({ length: 14 }, (_, i) => [l + cos(i / 14 * 2 * PI) * r, f + sin(i / 14 * 2 * PI) * r]), u, fill, lw);
  const target = u => { const [l, f, r] = P.round; for (const s of [1, -1]) { disc(l * s, u, f, r, '#fdf4df'); if (!far) disc(l * s, u, f, r * 0.62, shade(col.base, -0.3)); disc(l * s, u, f, r * 0.3, '#e0443e'); } };
  const rod = (a, b, c, w) => { g.beginPath(); g.moveTo(...at(...a)); g.lineTo(...at(...b)); g.lineWidth = w * S.k; g.strokeStyle = c; g.stroke(); };
  g.lineJoin = 'round'; g.lineCap = 'round';
  if (P.jets) for (const [l, f] of P.jets) for (const s of [1, -1]) slab([[l * s - 2, f + 5], [l * s + 2, f + 5], [l * s + 1.6, f - 4], [l * s - 1.6, f - 4]], 8, '#8d95a1', 1.1);
  slab(P.low[0], P.low[1], P.low3 ? col.base : shade(col.base, -0.18)); if (P.low3) target(P.low[1] + 0.6);
  if (P.struts) for (const l of P.struts) for (const s of [1, -1]) for (const f of [-1.5, 5]) rod([l * s, P.low[1], f], [l * s, P.top[1], f + 0.8], '#d9b57c', 1.2);
  if (P.pods) { const [l, b, f, r] = P.pods; for (const s of [1, -1]) { slab([[l * s - r, f], [l * s + r, f], [l * s + r * 0.5, b], [l * s - r * 0.5, b]], 14, shade(col.base, -0.3), 1.1); slab([[l * s - r, f + 2], [l * s + r, f + 2], [l * s + r, f - 0.6], [l * s - r, f - 0.6]], 14, '#aab1bb', 1); } }
  if (P.tail) slab(P.tail[0], P.tail[1], col.base, 1.3);
  slab(P.body[0], P.body[1], P.cream ? '#f1e6cc' : shade(col.base, 0.1)); if (P.nose) slab(P.nose, P.body[1] + 0.2, P.low3 ? '#3f4348' : '#aab1bb', 1.1);
  for (const s of P.fin2 ? [1, -1] : [1]) { path(P.fin.map(([l, u, f]) => [l * s, u, f])); g.fillStyle = shade(col.base, -0.1); g.fill(); g.lineWidth = 1.3 * S.k; g.strokeStyle = INK; g.stroke(); }
  if (P.canopy) { const [f, r, h] = P.canopy; slab([[0, f + h], [r, f + 1], [r, f - 2], [0, f - h], [-r, f - 2], [-r, f + 1]], P.body[1] + 2, '#7fc1ea', 1.1); }
  for (const q of [P.pilot, P.pilot2]) if (q) disc(0, q[0], q[1], 2.1, '#6b452a', 1);
  if (P.top) { slab(P.top[0], P.top[1], col.base); const [a, b] = P.band, y = P.top[1]; for (const s of [1, -1]) slab([[a * s, -2], [b * s, -2], [b * s, 7.8], [a * s, 7.8]], y, '#fdf4df', 0); target(y); }
  for (const [l, u, f, r] of P.props) { const n = 12, ring = Array.from({ length: n }, (_, i) => [l + cos(i / n * 2 * PI) * r, u + sin(i / n * 2 * PI) * r, f]); path(ring); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fill(); const c = cos(prop) * r, s = sin(prop) * r; rod([l - c, u - s, f], [l + c, u + s, f], INK, 2.8); rod([l - c, u - s, f], [l + c, u + s, f], '#c08a52', 1.4); disc(l, u, f + 0.6, 1.2, '#e0b050', 0.8); }
}
// one plane with its shadow; returns where the threads are tied: [x, y in tiles, height]
function drawPlane(g, r, { key, x, y, z, yaw, roll, pitch, size, col, prop, wreck }) {
  const P = PARTS[key], ppt = r.ppt, k = ppt / 40 * size, [sx, sy] = r.toScreen(x, y), ca = cos(yaw), sa = sin(yaw), cr = cos(roll), sr = sin(roll), cp = cos(pitch), sp = sin(pitch), mid = P.body[1];
  const place = (l, u0, f0) => { const u1 = u0 - mid, f = f0 * cp + u1 * sp, u2 = u1 * cp - f0 * sp, L = l * cr - u2 * sr, u = u2 * cr + l * sr + mid; return [ca * f - sa * L, sa * f + ca * L, u]; };
  const S = (l, u, f) => { const [e, n, h] = place(l, u, f); return [sx + e * k, sy - n * SE * k - (h * size + z) * CE * ppt / 40]; }; S.k = max(0.35, ppt / 34 * size);
  const flat = (l, f) => { const [e, n] = place(l, 0, f); return [sx + (e * size + z * 0.42) * ppt / 40, sy - (n * SE * size - z * 0.2) * ppt / 40]; };
  g.fillStyle = `rgba(27,20,38,${wreck ? 0.3 : 0.26 - 0.08 * z / 66})`; for (const pts of [(P.top || P.low)[0], P.body[0]]) { g.beginPath(); pts.forEach(([l, f], i) => { const q = flat(l, f); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.fill(); }
  paint(g, S, P, col, prop, ppt < 16);
  return [1, -1].map(s => { const [e, n, h] = place(P.eye[0] * s, P.eye[1], P.eye[2]); return [x + e * size / 40, y - n * SE * size / 40, h * size + z]; });
}

// every plane: those standing at an Airfield go into the sorted list with the soldiers, those in the air are drawn over it all
export function planesOnBoard(r, state, list, alpha, dt) {
  const minds = r.planes || (r.planes = new Map()), T = r.time, air = []; r.strings = [];
  for (const sq of state.squads) {
    if (!sq.air || !sq._m.length) continue; const N = state.nations && state.nations[sq.n], age = max(2, N ? N.age : 2), down = sq.st === 'park', s = sq._m[0], x = sq.px + (sq.x - sq.px) * alpha, y = sq.py + (sq.y - sq.py) * alpha, want = down ? -PI / 2 + FAN[sq.slot % 3] : atan2(-sq.fy / SE, sq.fx);
    let m = minds.get(sq.id); if (!m) minds.set(sq.id, m = { yaw: want, roll: 0, prop: sq.id, spin: 0, z: heightOf(state, sq, alpha) }); const turn = near(want - m.yaw), was = m.z;
    m.yaw += turn * min(1, dt * (down ? 3 : 7)); m.roll += (max(-0.7, min(0.7, down ? 0 : turn * 2.2)) - m.roll) * min(1, dt * 4); m.z += (heightOf(state, sq, alpha) - m.z) * min(1, dt * 12); m.spin += ((down ? 0 : 1) - m.spin) * min(1, dt * 3); m.prop += m.spin * dt * 23; m.t = T; m.x = x; m.y = y;
    const it = { y, x, plane: { key: sq.role + age, x, y, z: m.z + m.z / CRUISE[sq.role] * sin(T * 2.3 + sq.id) * 1.6, yaw: m.yaw, roll: m.roll, pitch: dt > 0 ? -max(-0.3, min(0.3, (m.z - was) / dt / 260)) : 0, size: sizeAt(sq, m.z), col: NATION_COLORS[r.colorOf[sq.n] ?? 0], prop: m.prop }, sq, hit: s.hit > 2, hp: s.hp / s.mhp };
    if (it.plane.z < 3) list.push(it); else air.push(it);
  }
  for (const e of r.downed || []) {
    let m = null; for (const [k, q] of minds) if (abs(q.x - e.x) < 0.6 && abs(q.y - e.y) < 0.6 && !(state._sq && state._sq.has(k) && state._sq.get(k)._m.length)) { m = q; minds.delete(k); break; }
    const yaw = m ? m.yaw : 0; (r.wrecks || (r.wrecks = [])).push({ t0: T, hit: e.ground ? T : 0, side: Math.random() < 0.5 ? 1 : -1, vz: 30, plane: { key: e.role + max(2, e.age || 2), x: e.x, y: e.y, z: e.ground ? 0 : m ? m.z : CRUISE[e.role], yaw, roll: m ? m.roll : 0, pitch: 0, size: 1, col: NATION_COLORS[r.colorOf[e.n] ?? 0], prop: 0, wreck: true } });
  }
  r.downed = []; let w = 0;
  for (const f of r.wrecks || []) {
    const p = f.plane, h = min(0.05, dt); if (f.hit && T - f.hit > LIE) continue;
    if (!f.hit) { f.vz -= 420 * h; p.z += f.vz * h; p.x += cos(p.yaw) * h * 3; p.y -= sin(p.yaw) * SE * h * 3; p.roll += f.side * h * 5; p.pitch = min(0.7, p.pitch + h * 1.5); if (Math.random() < 0.5) r.fx.smoke(p.x, p.y - p.z / 40 * CE, true); if (p.z <= 0) { p.z = 0; f.hit = T; const wet = r.wet(p.x, p.y); r.fx.boom(p.x, p.y, true, wet); if (wet) { r.fx.splash(p.x, p.y, true); continue; } p.roll = f.side * 0.42; p.pitch = 0.14; } }
    else if (T - f.hit < 3 && Math.random() < 0.08) r.fx.smoke(p.x, p.y - 0.2, true);
    r.wrecks[w++] = f; if (f.hit) list.push({ y: p.y, x: p.x, plane: p, sq: null, hp: 1, fade: min(1, (LIE - T + f.hit) * 2) }); else air.push({ plane: p, sq: null, hp: 1 });
  }
  if (r.wrecks) r.wrecks.length = w; if (minds.size > 60) for (const [id, m] of minds) if (T - m.t > 6) minds.delete(id);
  return air;
}
export function drawPlaneItem(g, r, it, sel) {
  const p = it.plane, [sx, sy] = r.toScreen(p.x, p.y); if (sx < -80 || sy < -60 || sx > r.w + 80 || sy > r.h + 140) return;
  if (sel) { g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2; g.beginPath(); g.ellipse(sx, sy, 0.66 * r.ppt, 0.4 * r.ppt, 0, 0, 6.283); g.stroke(); }
  if (it.fade !== undefined) g.globalAlpha = it.fade; const ties = drawPlane(g, r, p); g.globalAlpha = 1; if (it.sq && p.z > 1.5) r.strings.push({ ties, lean: -p.roll * 0.5, on: min(1, p.z / 22) });
  const top = sy - p.z / 40 * CE * r.ppt; if (it.hit) { g.fillStyle = 'rgba(255,240,225,0.4)'; g.beginPath(); g.ellipse(sx, top - 0.18 * r.ppt, 0.5 * r.ppt, 0.3 * r.ppt, 0, 0, 6.283); g.fill(); }
  if (it.hp < 0.6 && Math.random() < 0.12) r.fx.smoke(p.x, p.y - p.z / 40 * CE - 0.2, it.hp < 0.3);
}
export const isAir = role => !!(ROLES[role] && ROLES[role].air);
