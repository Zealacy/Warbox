// What a bomb leaves behind, the same on both boards: a badge over a town where work has stopped, and stars round the flag
// of a squad that is shaken.
import { AIR, TICK_RATE } from '../config.js';
import { INK } from './palette.js';
import { halted, shaken } from '../sim/world.js';

const { sin, cos, max, min, PI } = Math, OCHRE = '#e2b04a', RED = '#d23c30';
const left = (state, from, time) => max(0, 1 - (state.tick - from) / (time * TICK_RATE));

// A struck-out hammer in a ring that runs down as the stop ends. `paper`: a sticker on the toy board, inked on Classic.
export function stops(g, r, state, paper) {
  for (const R of state.regions || []) {
    if (!halted(state, R)) continue;
    const M = r.map.regions[R.id], q = max(9, min(17, r.ppt * 0.42)), [sx, sy0] = r.toScreen(M.cx, M.cy - 1.7), sy = sy0 - q - 6;
    if (sx < -30 || sy0 < -30 || sx > r.w + 30 || sy > r.h + 30) continue;
    g.save(); g.translate(sx, sy); if (paper) { g.rotate(0.07); g.fillStyle = 'rgba(20,12,6,0.35)'; g.beginPath(); g.arc(1.6, 2.4, q + 3.2, 0, 6.283); g.fill(); }
    g.fillStyle = paper ? '#fbf4e2' : INK; g.beginPath(); g.arc(0, 0, q + 3.6, 0, 6.283); g.fill();
    if (!paper) { g.fillStyle = '#fff8ea'; g.beginPath(); g.arc(0, 0, q - 0.5, 0, 6.283); g.fill(); }
    g.strokeStyle = OCHRE; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, q + 1.2, -PI / 2, -PI / 2 + 6.283 * left(state, R.bomb, AIR.stun.town)); g.stroke();
    g.scale(q / 13, q / 13); g.lineCap = 'round'; g.lineJoin = 'round'; g.save(); g.rotate(0.62);
    g.strokeStyle = '#8a5a2c'; g.lineWidth = 2.8; g.beginPath(); g.moveTo(0, -3.4); g.lineTo(0, 8.4); g.stroke();
    g.fillStyle = '#3a332e'; g.beginPath(); g.moveTo(-5.4, -7.6); g.lineTo(3.4, -7.6); g.lineTo(6.4, -5); g.lineTo(3.4, -3); g.lineTo(-5.4, -3); g.closePath(); g.fill(); g.restore();
    g.strokeStyle = RED; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-7.4, -7.4); g.lineTo(7.4, 7.4); g.stroke(); g.restore();
  }
}

// How far a shaken squad's flag hangs over, in radians (0 for any other), and the stars that go round the top of its pole.
export const askew = (r, state, sq) => shaken(state, sq) ? 0.3 * min(1, left(state, sq.shook, AIR.stun.squad) * 4) + sin(r.time * 7 + sq.id) * 0.05 : 0;
export function stars(g, r, state, sq, x, y) {
  if (!shaken(state, sq)) return; const on = min(1, left(state, sq.shook, AIR.stun.squad) * 5);
  g.lineJoin = 'round';
  for (let k = 0; k < 3; k++) {
    const a = r.time * 3.4 + sq.id + k * 2.094, X = x + cos(a) * 12, Y = y + sin(a) * 4.2, R = (sin(a) > 0 ? 4.6 : 3.7) * on; if (R < 0.4) continue;
    g.beginPath(); for (let i = 0; i < 10; i++) { const b = -PI / 2 + i * PI / 5, q = i % 2 ? R * 0.45 : R; g.lineTo(X + cos(b) * q, Y + sin(b) * q); } g.closePath();
    g.strokeStyle = 'rgba(43,28,14,0.9)'; g.lineWidth = 1.8; g.stroke(); g.fillStyle = '#ffd34d'; g.fill();
  }
}
