// How toys move. Figures are weights on small stands: walked along by hand, they rock from foot to foot, lurch when they
// start and stop, jolt when hit and settle with a wobble. Vehicles roll on turning wheels, nod on their axles and recoil.
// When a toy is beaten it is knocked over; its hat, weapon, wheels or turret come off and lie beside it.

const { sin, cos, max, min, abs, sqrt, atan2, exp, PI } = Math, SE = sin(47 * PI / 180);
export const near = a => { a %= 2 * PI; return a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a; };

export function pose(r, s, sq, x, y, dt, kind) {   // kind: 0 on foot, 1 on horseback, 2 on wheels
  let m = r.mind.get(s.id); const T = r.time;
  if (!m) r.mind.set(s.id, m = { yaw: atan2(-sq.fy / SE, sq.fx), roll: 0, rv: 0, pitch: 0, pv: 0, x, y, mv: 0, atk: 0, hit: 0, ph: (s.id * 0.618) % 1 * 6.283, skew: ((s.id * 0.7548) % 1 - 0.5) * (kind ? 0.2 : 0.42), up: 0, gait: 0, wheel: 0, turret: 0, kick: 0, jolt: 0 });
  const dx = x - m.x, dy = -(y - m.y) / SE, far = sqrt(dx * dx + dy * dy), go = s.mv === 1 && far > 1e-4; m.x = x; m.y = y; m.t = T;
  const t = s.tgt >= 0 && s.ms === 2 && r.live ? r.live.get(s.tgt) : null, aim = t ? atan2(-(t.y - s.y) / SE, t.x - s.x) : null, gun = kind === 2 && sq.role === 'siege', tower = kind === 2 && !gun;
  const want = aim !== null && !tower ? aim : go ? atan2(dy, dx) : tower ? m.yaw : atan2(-sq.fy / SE, sq.fx) + m.skew;
  const turn = near(want - m.yaw), rate = kind === 2 ? 3.2 : go ? 9 : 5; m.yaw += turn * min(1, dt * rate); m.gait += ((go ? 1 : 0) - m.gait) * min(1, dt * 10); const g = m.gait;
  const fired = s.atk > 0 && s.atk > m.atk, struck = s.hit > m.hit; m.atk = s.atk; m.hit = s.hit;
  if (kind === 2) {
    m.wheel += far * 40 * (cos(near(atan2(dy, dx) - m.yaw)) < 0 ? -1 : 1); m.turret += near((aim !== null ? aim - m.yaw : 0) - m.turret) * min(1, dt * 5);
    if (go && !m.mv) m.pv -= 0.55; if (!go && m.mv) m.pv += 0.7; if (fired) { m.kick = 1; m.pv -= 1.3 * cos(m.turret); m.rv += 0.9 * sin(m.turret); } if (struck) { m.rv += (s.id & 1 ? 1 : -1) * 0.9; m.pv += 0.5; }
    m.kick = max(0, m.kick - dt * (sq.role === 'siege' && sq._age === 0 ? 0.55 : 2.6)); if (go) { m.jolt -= far; if (m.jolt < 0) { m.jolt = 0.25 + (m.wheel * 7.3 % 1) * 0.5; m.rv += ((m.wheel * 3.7 % 1) - 0.5) * 0.55; m.pv += ((m.wheel * 5.1 % 1) - 0.5) * 0.3; } }
    m.mv = go ? 1 : 0; spring(m, dt, 420, 11, 460, 11); m.up = 0; m.out = m.roll; return m;
  }
  if (go && !m.mv) { m.pv -= 1.6; m.rv += (s.id & 1 ? 1 : -1) * 0.8; } if (!go && m.mv) { m.pv += 2.3; m.rv += (s.id & 2 ? 1 : -1) * 0.9; }
  if (fired) m.pv += kind ? 3 : 5.2; if (struck) { m.pv -= 3.4; m.rv += (s.id % 3 - 1) * 2.4; }
  m.mv = go ? 1 : 0; spring(m, dt, 300, 7.5, 340, 7.5);
  if (kind) { const step = m.ph + T * 10.5; m.out = m.roll; m.lean = m.pitch + g * 0.115 * sin(step); m.up = g * 5.5 * max(0, cos(step)); }   // a horse is hopped along, nose down, nose up
  else { const step = m.ph + T * 13; m.out = m.roll + g * 0.125 * sin(step); m.lean = m.pitch + g * 0.05; m.up = g * 2.2 * abs(cos(step)); }
  return m;
}
export function spring(m, dt, a, b, c, d) { for (let k = 0, h = min(dt, 0.05) / 2; k < 2; k++) { m.pv += (-a * m.pitch - b * m.pv) * h; m.pitch += m.pv * h; m.rv += (-c * m.roll - d * m.rv) * h; m.roll += m.rv * h; } }

// ------------------------------------------------------------------ knocked over
// how each kind of toy ends up: turned by so much, resting so high (mm). Vehicles on their side or their roof
const REST = { 'car.shock.2': [PI, 21.4], 'car.shock.3': [PI, 13.8], 'car.siege.3': [1.62, 12], 'car.siege.0': [1.62, 14], 'car.siege.1': [1.75, 15], 'car.siege.2': [1.75, 15] };
const LIE = 9;   // seconds a beaten toy lies there before a hand takes it away
export function knockOver(r, e) {
  let m = null; for (const q of r.mind.values()) if (abs(q.x - e.x) < 0.3 && abs(q.y - e.y) < 0.3 && q.key) { m = q; break; }
  const R = Math.random, key = m ? m.key : r.castOf(e.role, e.age || 0)[0], car = key.startsWith('car'), tint = r.tintOf(e.n), L = r.fallenToys, yaw = m ? m.yaw : R() * 6;
  if (L.length > (r.Q.bits < 0.5 ? 60 : 220)) L.shift(); L.push({ key, x: e.x, y: e.y, x0: e.x, y0: e.y, vx: 0, vy: 0, n: e.n, yaw, t0: r.time, side: R() < 0.5 ? 1 : -1, back: car ? 0 : (R() - 0.3) * 0.7, seed: R(), car, wheel: m ? m.wheel : 0 });
  const toss = (k, v, up, o = {}) => { const a = R() * 6.283; r.loose.push({ k, solid: 1, x: e.x, y: e.y, z: 20 + R() * 20, vx: cos(a) * v, vy: sin(a) * v, vz: up, t: 0, life: 6 + R() * 2.5, s: 1, yaw: a, pitch: 0, spin: (R() - 0.5) * 18, tint, seed: R(), ...o }); };
  const bits = r.Q.bits;
  if (car) { const turret = key === 'car.shock.2' || key === 'car.shock.3'; if (turret) toss(`piece.${key}.${key === 'car.shock.2' ? 4 : 0}`, 0.7 + R() * 0.5, 150 + R() * 40, { spin: 5, rest: 0 }); if (key !== 'car.shock.3') for (let k = 0; k < 2; k++) toss(`piece.${key}.${k}`, 1 + R(), 90 + R() * 70, { rest: 0, spin: 9, flat: 1.57 }); for (let k = 0; k < 6 * bits; k++) toss('bit.chunk', 0.7 + R() * 1.5, 70 + R() * 110, { s: 0.8 + R() * 0.8 }); return; }
  const [, role, age] = key.split('.'); toss(`drop.${role}.${age}.0`, 0.5 + R() * 0.7, 95 + R() * 60, { z: 48, spin: 7 }); if (R() < 0.35 + bits * 0.5) toss(`drop.${role}.${age}.1`, 0.4 + R() * 0.6, 60 + R() * 50, { spin: 4, z: 34 }); for (let k = 0; k < 3 * bits; k++) toss('bit.chunk', 0.6 + R() * 1.2, 40 + R() * 90, { s: 0.45 + R() * 0.45 });
}
export function drawFallen(r, seen) {
  const T = r.time, L = r.fallenToys; let w = 0; const turn = r.shove = ((r.shove || 0) + 1) % 6;
  for (const f of L) {
    const t = T - f.t0; if (t > LIE) continue; L[w++] = f; if (!seen(f.x, f.y)) continue;
    if (w % 6 === turn) {   // toys still in play shove the beaten ones aside, and the beaten ones do not lie on top of each other
      let px = 0, py = 0; const push = (x, y, far, k) => { const dx = f.x - x, dy = (f.y - y) / SE, d = sqrt(dx * dx + dy * dy); if (d < far && d > 0.001) { px += dx / d * (far - d) * k; py += dy / d * (far - d) * k; } };
      for (const q of r.mind.values()) if (abs(q.x - f.x) < 0.7 && abs(q.y - f.y) < 0.5 && T - q.t < 0.2) push(q.x, q.y, 0.62, 1); for (let i = 0; i < w - 1; i++) { const o = L[i]; if (abs(o.x - f.x) < 0.75 && abs(o.y - f.y) < 0.55) push(o.x, o.y, 0.7, 0.8); }
      const out = Math.hypot(f.x + px - f.x0, (f.y + py - f.y0) / SE), room = min(1, 1.3 / max(out, 0.01)); f.vx = (f.x0 + (f.x + px - f.x0) * room - f.x) * 3; f.vy = (f.y0 + (f.y + py - f.y0) * room - f.y) * 3;
    }
    if (T !== f.at) { const dt = min(0.05, T - (f.at ?? T)); f.at = T; if (!r.wet(f.x + f.vx * dt, f.y + f.vy * dt)) { f.x += f.vx * dt; f.y += f.vy * dt; } } const gone = t > LIE - 0.8 ? ((t - LIE + 0.8) / 0.8) ** 2 * 190 : 0, z = r.rise(f.x, f.y) + gone, tint = r.tintOf(f.n), worn = 3 + f.seed * 0.99;
    if (f.car) { const [a1, h] = REST[f.key] || [1.6, 12], u = min(1, t / 0.55), b = t > 0.55 ? abs(sin((t - 0.55) * 11)) * 0.13 * exp(-(t - 0.55) * 6) : 0, a = u * u * (3 - 2 * u) * a1 - b; r.put(f.key, f.x, f.y, z + sin(u * PI) * 34 + h * abs(sin(a / 2 * (a1 > 2 ? 1 : PI / 2 / 0.81))) ** 1.2, f.yaw, 0, a * f.side, 1, tint, worn, f.wheel, 99, t > 0.1 ? 9 : 0); continue; }
    const wide = f.key.startsWith('man.shock') ? 12 : 10.5, u = min(1, t / 0.34), b = t > 0.34 ? max(0, sin((t - 0.34) * 17)) * 0.20 * exp(-(t - 0.34) * 9) : 0, a = u * u * 1.62 - b;   // past flat: it rests on the rim of its stand
    r.put(f.key, f.x, f.y, z + abs(sin(a * f.back)) * 9 + abs(sin(a)) * wide, f.yaw, a * f.back, a * f.side, 1, tint, worn);
  }
  L.length = w;
}
