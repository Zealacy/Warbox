// What is drawn over the board for planes, the same on both boards: the reach of their Airfield, the threads they hang
// from, and their health and rearming.
import { AIR, TICK_RATE } from '../config.js';
import { LIFT, homesOf } from './flight.js';
import { reachOf } from '../sim/planes.js';

const { max, min } = Math;

// How far the selected planes can go from their Airfield: a chalk ring.
export function reach(g, r, state, ui) {
  for (const id of homesOf(state, ui)) {
    const R = state.regions[id], M = r.map.regions[id]; if (!R || R.owner <= 0) continue; const [x, y] = r.toScreen(M.cx, M.cy), q = reachOf(state, R.owner) * r.ppt;
    for (const [c, w] of [['rgba(30,20,12,0.22)', 4.5], ['rgba(255,250,235,0.7)', 2.4]]) { g.strokeStyle = c; g.lineWidth = w; g.setLineDash([9, 8]); g.beginPath(); g.arc(x, y, q, 0, 6.283); g.stroke(); } g.setLineDash([]);
  }
}
// The threads the planes hang from: they fade out of the picture a little way up.
export function threads(g, r) {
  g.lineCap = 'round';
  for (const s of r.strings || []) for (const [x, y, z] of s.ties) {
    const [sx, sy0] = r.toScreen(x, y), sy = sy0 - z * LIFT * r.ppt, L = 3.4 * r.ppt, tx = sx + s.lean * L, ty = sy - L; if (sx < -20 || sx > r.w + 20 || sy < 0 || ty > r.h) continue;
    for (const [c, a, w] of [['36,24,14', 0.34, 2.2], ['255,250,238', 0.88, 1.1]]) { const f = g.createLinearGradient(sx, sy, tx, ty); f.addColorStop(0, `rgba(${c},${a * s.on})`); f.addColorStop(0.45, `rgba(${c},${a * 0.7 * s.on})`); f.addColorStop(1, `rgba(${c},0)`); g.strokeStyle = f; g.lineWidth = w; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + s.lean * L * 0.2, sy - L * 0.5, tx, ty); g.stroke(); }
  }
}
// Planes carry no flags. A hurt or selected one has its health under it, and one of the player's own that is rearming shows how far along it is.
export function planeMarks(g, r, state, alpha, ui) {
  if (r.ppt < 12) return; const w = Math.round(max(16, min(28, r.ppt * 0.8)));
  for (const sq of state.squads) {
    if (!sq.air || !sq._m.length) continue; const s = sq._m[0], hp = s.hp / s.mhp, own = sq.n === ui.me, wait = own && sq.st === 'park' && sq.arm > 0, sel = ui.selected && ui.selected.has(sq.id); if (hp >= 1 && !sel && !wait) continue;
    const [x, y0] = r.planeSpot(state, sq, alpha), y = Math.round(y0 + 0.42 * r.ppt + 4), x0 = Math.round(x - w / 2); if (x < -30 || y < -10 || x > r.w + 30 || y > r.h + 10) continue;
    const bar = (y, f, c) => { g.fillStyle = 'rgba(28,20,14,0.82)'; g.beginPath(); g.roundRect(x0 - 1.2, y - 1.2, w + 2.4, 5, 1.2); g.fill(); g.fillStyle = c; g.fillRect(x0, y, max(1.5, w * f), 2.6); };
    if (hp < 1 || sel) bar(y, hp, hp > 0.5 ? '#7fce5b' : hp > 0.25 ? '#efb73a' : '#e5503f'); if (wait) bar(y + (hp < 1 || sel ? 5 : 0), 1 - sq.arm / (AIR.rearm[sq.role] * TICK_RATE), '#f6ead0');
  }
}
