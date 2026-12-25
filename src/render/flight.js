// How high each plane is drawn over the table, for both boards and for clicking on it. The simulation only knows the place
// a plane is over; it climbs in the first moments of a sortie and comes down on the way to its stand.
import { TICK_RATE } from '../config.js';
import { standOf } from '../sim/planes.js';

export const CRUISE = { fighter: 66, bomber: 56 };          // mm above the felt (a soldier is about 30 tall)
export const LIFT = Math.cos(47 * Math.PI / 180) / 40;      // tiles further up the picture for each of those mm
const CLIMB = 1.1 * TICK_RATE, GLIDE = 3.4;                 // ticks to climb, tiles to come down over
const ease = u => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };

export function heightOf(state, sq, alpha = 0) {
  if (sq.st === 'park') return 0;
  let u = ease((sq.up + alpha) / CLIMB);
  if (sq.st === 'back') { const s = standOf(state, sq); if (s) u = Math.min(u, ease((Math.hypot(s.x - sq.x, s.y - sq.y) - 0.35) / GLIDE)); }
  return CRUISE[sq.role] * u;
}
// Nearer the camera, so a little larger.
export const sizeAt = (sq, h) => 0.84 + 0.3 * h / CRUISE[sq.role];
// The height at which a shot ends: a plane's own when it is aimed at one, otherwise null.
export function aimedHigh(state, p) {
  const t = p.tgt >= 0 && state._byId ? state._byId.get(p.tgt) : null, sq = t && state._sq ? state._sq.get(t.sq) : null;
  return sq && sq.air ? heightOf(state, sq) : p.flak ? CRUISE.bomber : null;
}
// The strip in front of a town's Airfield, where its planes stand: no house is drawn on it.
export function offStrip(R, spots) {
  const k = R.capital ? -1 : R.buildings.indexOf('airfield'); if (k < 0) return () => true;
  const [bx, by] = R.buildings.length + (R.build ? 1 : 0) > 1 ? spots[Math.min(k, spots.length - 1)] : [0, 0.15];
  return ([x, y]) => Math.abs(x - bx) > 1.6 || y - by < 0.3 || y - by > 1.4;
}
// The planes in the air, as points on the screen (a place name under one is drawn faint).
export const inTheAir = (r, state) => (state._air || []).filter(sq => sq._m.length).map(sq => r.planeSpot(state, sq));
// The Airfields of the selected planes, whose reach is drawn round them.
export function homesOf(state, ui) {
  const out = new Set();
  if (ui.selected) for (const id of ui.selected) { const sq = state._sq && state._sq.get(id); if (sq && sq.air && sq._m.length) out.add(sq.home); }
  return out;
}
