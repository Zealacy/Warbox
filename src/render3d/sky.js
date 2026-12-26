// Planes in the air: each hangs from two threads that somebody out of the picture is holding. They climb, bank and swing
// as they turn, trail cotton when hurt, and when one is shot down the threads snap and it drops onto the table.
import { AIR, ROLES } from '../config.js';
import { CRUISE, heightOf, sizeAt } from '../render/flight.js';
import { WINGS } from './aircraft.js';
import { boom, puff, splash } from './effects.js';
import { near, spring } from './motion.js';

const { sin, cos, max, min, abs, atan2, exp, PI } = Math, SE = sin(47 * PI / 180), FRONT = -PI / 2, R = Math.random;
const SOOT = [0.16, 0.15, 0.145], GREY = [0.46, 0.44, 0.42], FAN = [-0.24, 0, 0.24], LIE = 8;
const turned = (x, y, yaw, left, fwd) => [x + (cos(yaw) * fwd - sin(yaw) * left) / 40, y - (sin(yaw) * fwd + cos(yaw) * left) / 40 * SE];

// draws one plane turning about its own middle, and returns where its two threads are tied: [x, y, height in mm]
function hang(r, key, look, x, y, z, yaw, pitch, roll, s, tint, seed, prop) {
  const c = look.mid * s, up = c * (1 - cos(roll) * cos(pitch)), side = c * sin(roll), fore = -c * sin(pitch), [X, Y] = turned(x, y, yaw, side, fore);
  r.put(key, X, Y, z + up, yaw, pitch, roll, s, tint, seed, prop);
  return [1, -1].map(q => { const l = look.eye[0] * q * s, u = look.eye[1] * s, f = look.eye[2] * s, [a, b] = turned(X, Y, yaw, l * cos(roll) - u * sin(roll), f); return [a, b, z + up + u * cos(roll) + l * sin(roll)]; });
}

export function sky(r, state, alpha, dt, seen, sel, rings) {
  const T = r.time, minds = r.planes || (r.planes = new Map()); r.strings = [];
  for (const sq of state.squads) {
    if (!sq.air || !sq._m.length || r.packed.has(sq.n)) continue;
    const x = sq.px + (sq.x - sq.px) * alpha, y = sq.py + (sq.y - sq.py) * alpha, s = sq._m[0], N = state.nations && state.nations[sq.n], hand = r.handing(sq.n, x, y, sq.id), age = max(2, hand ? hand.age : N ? N.age : 2), look = WINGS[sq.role][age], down = sq.st === 'park';
    const want = down ? FRONT + FAN[sq.slot % 3] : atan2(-sq.fy / SE, sq.fx); let m = minds.get(sq.id); if (!m) minds.set(sq.id, m = { yaw: want, roll: 0, rv: 0, pitch: 0, pv: 0, prop: sq.id, spin: 0, atk: 0, hit: 0, z: heightOf(state, sq, alpha) });
    const turn = near(want - m.yaw), high = heightOf(state, sq, alpha), was = m.z; m.yaw += turn * min(1, dt * (down ? 3 : 7)); m.z += (high - m.z) * min(1, dt * 12); m.x = x; m.y = y; m.t = T;
    m.spin += ((down ? 0 : 1) - m.spin) * min(1, dt * (down ? 1.2 : 5)); m.prop += m.spin * dt * 23;
    m.rv += near(turn) * dt * (down ? 0 : 62); if (dt > 0 && !down) m.pv -= max(-1.6, min(1.6, (m.z - was) / dt / 90)) * dt * 26;
    if (s.atk > m.atk) m.pv += sq.role === 'bomber' ? -2.6 : 1.5; if (s.hit > m.hit) { m.rv += (R() < 0.5 ? 1 : -1) * 3.2; m.pv += 1.2; } m.atk = s.atk; m.hit = s.hit; spring(m, dt, 34, 5, 38, 4.4);
    if (!seen(x, y, 3) || (hand && hand.away)) continue;
    const hp = s.hp / s.mhp, bob = m.z / CRUISE[sq.role] * sin(T * 2.3 + sq.id) * 1.6, size = sizeAt(sq, m.z), z = (down ? r.rise(x, y) : 0) + max(0, m.z + bob) + (hand ? hand.up : 0), roll = max(-0.75, min(0.75, m.roll)) + (z > 4 ? sin(T * 1.7 + sq.id * 2.1) * 0.035 : 0), tint = r.tintOf(sq.n), worn = min(3, Math.floor((1 - hp) * 4)) + (sq.id * 0.3719) % 1 * 0.99;
    const ties = hang(r, `plane.${sq.role}.${age}`, look, x, y, z, m.yaw, m.pitch, roll, size, tint, worn, m.prop);
    if (m.z > 1.5) r.strings.push({ ties, lean: -m.roll * 0.5 - cos(m.yaw) * 0.05, on: min(1, m.z / 22) });
    if (hp < 0.6 && R() < dt * (hp < 0.3 ? 16 : 8)) puff(r, x, y, z + look.mid, 0.2 + R() * 0.16, 1.1 + R() * 0.7, hp < 0.3 ? SOOT : GREY, -cos(m.yaw) * 0.3, sin(m.yaw) * 0.22, 8);
    if (sel && sel.has(sq.id)) rings.push([x, y, m.yaw, look.span * size / 21, undefined, z + 1, 0.86]);
  }
  // shot down since the last picture: from here on it is a thing that falls
  r.wrecks = r.wrecks || [];
  for (const e of r.downed || []) {
    let m = null, id = -1; for (const [k, q] of minds) if (abs(q.x - e.x) < 0.6 && abs(q.y - e.y) < 0.6 && (!state._sq || !state._sq.has(k) || !state._sq.get(k)._m.length)) { m = q; id = k; break; } if (m) minds.delete(id);
    const age = max(2, e.age || 2), yaw = m ? m.yaw : R() * 6, z = e.ground ? 0 : m ? m.z : CRUISE[e.role], v = e.ground ? 0 : AIR.speed[e.role][age] * 0.55;
    r.wrecks.push({ key: `plane.${e.role}.${age}`, look: WINGS[e.role][age], x: e.x, y: e.y, z, vx: cos(yaw) * v, vy: -sin(yaw) * SE * v, vz: 40, yaw, roll: m ? m.roll : 0, side: R() < 0.5 ? 1 : -1, pitch: 0, n: e.n, t0: T, hit: 0, prop: m ? m.prop : 0, seed: R() });
    if (e.ground) continue; puff(r, e.x, e.y, z + 8, 0.6, 1, SOOT); r.loose.push(...[0, 1].map(k => ({ k: 'bit.thread', leaf: 1, x: e.x + (k - 0.5) * 0.5, y: e.y, z: z + 46, vx: R() - 0.5, vy: R() - 0.5, vz: 30, t: 0, life: 5 + R() * 2, s: 1, yaw: R() * 6, pitch: 0, spin: 2 + R() * 2, tint: [1, 1, 1], seed: R() })));
  }
  r.downed = []; let w = 0;
  for (const f of r.wrecks) {
    const since = f.hit ? T - f.hit : 0; if (since > LIE || T < f.t0) continue; const tint = r.tintOf(f.n), step = min(0.05, dt);
    if (!f.hit) {
      f.vz -= 420 * step; f.z += f.vz * step; f.x += f.vx * step; f.y += f.vy * step; f.roll += f.side * step * 3.4; f.pitch = min(0.75, f.pitch + step * 1.5); f.prop += step * 14; if (R() < dt * 26) puff(r, f.x, f.y, f.z + 8, 0.24 + R() * 0.2, 1.2 + R() * 0.8, SOOT, 0, 0, 10);
      if (f.z <= r.rise(f.x, f.y)) {
        if (r.wet(f.x, f.y)) { splash(r, f.x, f.y, 1.4); for (let k = 0; k < 3 + 4 * r.Q.bits; k++) { const a = R() * 6.28, v = 0.2 + R() * 0.5; r.loose.push({ k: k % 2 ? 'bit.plank' : 'bit.stick', drift: 1, x: f.x, y: f.y, z: -14, vx: cos(a) * v, vy: sin(a) * v, t: 0, life: 5 + R() * 3, s: 0.6 + R() * 0.5, yaw: a * 3, tint, seed: R() }); } continue; }
        f.hit = T; f.z = r.rise(f.x, f.y); f.from = [near(f.roll), f.pitch]; boom(r, f.x, f.y, f.z, 0.7); r.shake = min(6, (r.shake || 0) + 1);
        for (let k = 0; k < 4 + 8 * r.Q.bits; k++) { const a = R() * 6.28, v = 0.6 + R() * 1.6; r.loose.push({ k: k % 3 ? 'bit.chunk' : 'bit.stick', solid: 1, x: f.x, y: f.y, z: f.z + 8, vx: cos(a) * v, vy: sin(a) * v, vz: 70 + R() * 110, t: 0, life: 4 + R() * 3, s: 0.6 + R() * 0.7, yaw: a, pitch: 0, spin: (R() - 0.5) * 20, tint: k % 3 ? tint : [0.55, 0.38, 0.2], seed: R() }); }
      }
    }
    r.wrecks[w++] = f; if (!seen(f.x, f.y, 3)) continue;
    if (!f.hit) { hang(r, f.key, f.look, f.x, f.y, f.z, f.yaw, f.pitch, f.roll, 1, tint, 3 + f.seed * 0.99, f.prop); continue; }
    // it rocks to rest on a wing tip and its nose, and after a while a hand lifts it away
    const u = min(1, since / 0.3), k = u * u * (3 - 2 * u), over = abs(f.from[0]) > 1.7 ? PI * Math.sign(f.from[0]) : 0, rest = over + f.side * 0.3 + sin(since * 13) * 0.16 * exp(-since * 5), roll = f.from[0] + (rest - f.from[0]) * k, pitch = f.from[1] + (0.12 - f.from[1]) * k, gone = since > LIE - 0.8 ? ((since - LIE + 0.8) / 0.8) ** 2 * 190 : 0;
    hang(r, f.key, f.look, f.x, f.y, f.z + gone + (over ? -2 : 3) * k + abs(sin(min(since, 0.36) / 0.36 * PI)) * 9, f.yaw, pitch, roll, 1, tint, 3 + f.seed * 0.99, f.prop); if (since < 5 && R() < dt * 4 * (1 - since / 5)) puff(r, f.x, f.y, f.z + 9, 0.26, 1.6, SOOT, 0.1, -0.1, 26);
  }
  r.wrecks.length = w; if (minds.size > 60) for (const [id, m] of minds) if (T - m.t > 6) minds.delete(id);
}
export const flies = role => !!(ROLES[role] && ROLES[role].air);
