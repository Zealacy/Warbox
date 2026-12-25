// How a toy soldier runs. Lengths are in mm in the soldier's own frame: x to his left, y up, z the way he faces.
import { bend } from '../render3d/figures.js';
import { JOINT, MEN, SHIN, THIGH } from './cast.js';

const { sin, cos, PI, max, min, atan2, asin } = Math, ease = v => v * v * (3 - 2 * v);
export const STRIDE = 56, STANCE = 0.36, SOLE = 5.2;   // mm covered in a full stride of two steps; share of it a foot is down; ankle height when standing
const HALF_STEP = STRIDE * STANCE / 2;
// Where one ankle is at a point in the stride: planted feet slide back exactly as fast as he runs forward, so they never skate.
export function footAt(p) {
  p -= Math.floor(p); if (p < STANCE) { const v = p / STANCE; return { z: HALF_STEP * (1 - 2 * v), y: SOLE + 2.4 * max(0, v - 0.7) / 0.3, tip: v < 0.18 ? -0.25 * (1 - v / 0.18) : max(0, v - 0.62) * 1.5, down: true }; }
  const q = (p - STANCE) / (1 - STANCE); return { z: -HALF_STEP - 5 * sin(PI * min(1, q * 1.7)) * (1 - q) + (2 * HALF_STEP + 2.5 * sin(PI * q)) * ease(q), y: SOLE + 2.4 * (1 - q) * (1 - q) + 13.5 * sin(PI * q ** 0.82), tip: 0.57 + 0.6 * sin(PI * min(1, q * 1.5)) - 0.82 * ease(q), down: false };
}
export const bob = p => 1.3 * cos((p - STANCE / 2) * 4 * PI + PI);   // lowest over a planted foot, highest between steps
// The pieces of both legs. phase: a number for a runner, null for the pose's own stance. Each piece: which model, where it hangs, how it is turned.
export function legs(pose, phase, out = []) {
  const M = MEN[pose], hip = M.hip;
  for (const s of [1, -1]) {
    const f = M.legs[s > 0 ? 0 : 1], h = [hip[0] + s * 2.3, hip[1], hip[2]]; let a, tip, turn = (f[3] || 0) * PI / 180, k = f[4];
    if (phase === null) { a = [f[0], f[1], f[2]]; tip = max(0, f[1] - 6) * 0.075; } else { const q = footAt(phase + (s > 0 ? 0 : 0.5)); a = [s * 2.5, q.y, q.z]; tip = q.tip; turn *= 0.4; k = null; }
    k = k || bend(h, a, THIGH, SHIN, [s * 0.18 + sin(turn) * 0.5, 0.1, 1]); out.push(hang('thigh', h, k), hang('shin', k, a), { key: 'boot', at: [a[0] - JOINT * sin(turn) * sin(tip), a[1] - JOINT * cos(tip), a[2] - JOINT * cos(turn) * sin(tip)], yaw: turn, pitch: tip, roll: 0, from: a });
  }
  return out;
}
function hang(key, a, b) {   // a limb modelled pointing straight down from (0, JOINT, 0), turned to run from a towards b
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), roll = asin(max(-1, min(1, d[0] / l))), pitch = atan2(-d[2], -d[1]), cr = cos(roll), U = [-sin(roll), cos(pitch) * cr, sin(pitch) * cr];
  return { key, at: [a[0] - U[0] * JOINT, a[1] - U[1] * JOINT, a[2] - U[2] * JOINT], yaw: 0, pitch, roll, from: a, to: b, long: l };
}
