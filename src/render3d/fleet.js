// Boats and warships on the cellophane sea: they bob, turn, trail cotton, smoke when hurt and go down by the stern.
import { BOATS, ROLES, TICK_RATE } from '../config.js';
import { perk } from '../sim/ages.js';
import { DROP } from './ground.js';
import { SHIP } from './ships.js';
import { near, spring } from './motion.js';
import { puff, splash, shine } from './effects.js';

const { sin, cos, max, min, atan2, sqrt } = Math, SE = sin(47 * Math.PI / 180), SEA = -DROP * 40, SOOT = [0.16, 0.15, 0.145], GREY = [0.44, 0.42, 0.40];
// where the soldiers aboard sit: [left, up, forward]
const SEATS = [[-17, -11, -6, 7, 12], [-11, -6, 7, 11.4], [14, 18.6, -18, -23], [-11, -5, 1, 7, 13]].map((zs, age) => { const y = [1.6, 5, 4.4, 3][age], out = []; for (const z of zs) for (const x of age === 2 ? [2.6, -2.6, 0] : [0, 4.7, -4.7]) out.push([x, y, z + (x ? 0 : 1.6)]); return out; });
const away = (x, y, yaw, [a, b, c]) => [x + (cos(yaw) * c - sin(yaw) * a) / 40, y - (sin(yaw) * c + cos(yaw) * a) / 40 * SE, b];
const heading = (fx, fy) => atan2(-fy / SE, fx);

export function fleet(r, state, alpha, dt, seen, sel, rings) {
  const T = r.time, helm = r.helm || (r.helm = new Map()), afloat = new Map();
  const float = (id, key, look, x, y, yaw, tint, seed, o = {}) => {
    const wob = o.moving ? 0.035 : 0.05, roll = (o.roll || 0) + sin(T * 1.5 + id) * wob, pitch = (o.pitch || 0) + sin(T * 1.13 + id * 2.1) * 0.022, z = SEA + sin(T * 2.1 + id * 1.3) * 0.7 + (o.z || 0); r.put(key, x, y, z, yaw, pitch, roll, 1, tint, seed, o.wheel || 0, o.turret || 0, o.kick || 0);
    if (o.moving) { const k = look.len / 58; r.put('wake', x, y, SEA + 0.4, yaw, 0, 0, k * (o.speed ?? 1) * (0.95 + 0.05 * sin(T * 5 + id)), [1, 1, 1], 0.4); }
    if (look.smoke && !o.cold) for (const f of look.smoke) if (Math.random() < dt * (o.moving ? 4 : 1.8)) { const [sx, sy, sz] = away(x, y, yaw, f); puff(r, sx, sy, z + sz + 2, 0.17 + Math.random() * 0.12, 1.3 + Math.random() * 0.6, GREY, -cos(yaw) * 0.25, sin(yaw) * 0.18, 26); }
    return z;
  };
  for (const sq of state.squads) {
    if (r.packed.has(sq.n)) continue; const N = state.nations[sq.n], hand = r.handing(sq.n, sq.x, sq.y, sq.id), age = hand ? hand.age : N ? N.age : 0, S = sq.order.sea, tint = r.tintOf(sq.n);
    if (sq.st === 'board' && S && S.h < 0 && sq._m.length) {   // an empty boat coming in to fetch troops off a beach
      const w = r.map.w, bx = (S.dock % w) + 0.5, by = Math.floor(S.dock / w) + 0.5, ax = bx - sq.order.gx, ay = by - sq.order.gy, u = max(0, min(1, 1 - (sq.stT - alpha) / (BOATS.beach * perk(state, sq.n, 'boatLoad') * TICK_RATE))), e = (1 - u) * (1 - u) * 4, x = bx + ax * e, y = by + ay * e;
      if (seen(x, y, 2)) float(sq.id, 'ship.transport.' + age, SHIP.transport[age], x, y, heading(-ax, -ay), tint, 0.4, { moving: u < 0.9, z: max(0, 0.18 - u) * 600, wheel: -e * 40 });
    }
    if (!(sq.ab || sq.ship) || !sq._m.length) continue; afloat.set(sq.id, sq);
    const x = sq.px + (sq.x - sq.px) * alpha, y = sq.py + (sq.y - sq.py) * alpha; if (!seen(x, y, 2)) continue;
    let m = helm.get(sq.id); const want = heading(sq.fx, sq.fy); if (!m) helm.set(sq.id, m = { yaw: want, roll: 0, rv: 0, pitch: 0, pv: 0, turret: 0, kick: 0, atk: 0, hit: 0, x, y, wheel: 0, way: 0 });
    const far = sqrt((x - m.x) ** 2 + ((y - m.y) / SE) ** 2), moving = sq.ship ? sq.under : sq.st === 'sail' && (sq.x !== sq.px || sq.y !== sq.py); m.x = x; m.y = y; m.t = T; m.wheel += min(far, 1) * 40; const turn = near(want - m.yaw); m.yaw += turn * min(1, dt * 2.6); m.way += ((moving ? 1 : 0) - m.way) * min(1, dt * 2.5);
    const role = sq.ship ? sq.role : 'transport', look = SHIP[role][age], s = sq._m[0], hp = sq.ship ? s.hp / s.mhp : 1;
    if (sq.ship) { const t = s.tgt >= 0 && s.ms === 2 && r.live ? r.live.get(s.tgt) : null, aim = t ? near(atan2(-(t.y - s.y) / SE, t.x - s.x) - m.yaw) : 0; m.turret += near(aim - m.turret) * min(1, dt * 3); if (s.atk > 0 && s.atk > m.atk) { m.kick = 1; m.rv -= 1.5 * sin(aim || 1); } m.atk = s.atk; }
    let hit = 0; for (const q of sq._m) hit = max(hit, q.hit); if (hit > m.hit) m.rv += (T * 7 | 0) % 2 ? 1.3 : -1.3; m.hit = hit; if (hand && hand.away) continue; m.kick = max(0, m.kick - dt * (role === 'gunship' && age === 0 ? 0.55 : 2.4)); m.rv += turn * dt * 2.4; spring(m, dt, 60, 4, 70, 3.4);
    const worn = sq.ship ? min(3, Math.floor((1 - hp) * 4)) : 0, z = float(sq.id, `ship.${role}.${age}`, look, x, y, m.yaw, tint, worn + (sq.id * 0.3719) % 1 * 0.99, { moving: m.way > 0.08, speed: m.way, roll: m.roll, pitch: m.pitch - (1 - hp) * 0.04, wheel: m.wheel, turret: m.turret, kick: m.kick, z: hand ? hand.up : 0 });
    if (!sq.ship) { const seats = SEATS[age], n = min(12, sq._m.length); for (let i = 0; i < n; i++) { const p = away(x, y, m.yaw, seats[i]); r.put('sailor.' + age, p[0], p[1], z + p[2], m.yaw + ((i * 0.618) % 1 - 0.5) * 0.7, 0, m.roll + sin(T * 1.5 + sq.id) * 0.05, 1, tint, (i * 0.37) % 1); } }
    else if (hp < 0.5) {
      const at = away(x, y, m.yaw, [0, 12, -look.len * 0.12]); if (Math.random() < dt * (hp < 0.25 ? 11 : 6)) puff(r, at[0], at[1], z + at[2], 0.28 + Math.random() * 0.2, 1.4 + Math.random() * 0.8, SOOT, -cos(m.yaw) * 0.2, sin(m.yaw) * 0.15, 34);
      if (hp < 0.25) shine(r, x, y, z + 26, 0.8 + 0.12 * sin(T * 13 + sq.id), 1e-3); if (hp < 0.25) for (const [a, c, k] of [[1.6, -0.16, 0.85], [-1.8, 0.04, 0.65], [0.4, 0.2, 0.55]]) { const f = away(x, y, m.yaw, [a, 8, c * look.len]); r.put('bit.flame', f[0], f[1], z + f[2], T * 2 + c * 9, sin(T * 9 + c * 30) * 0.12, 0, k * (0.9 + 0.16 * sin(T * 13 + c * 40 + sq.id)), [1, 1, 1], 0.5); }
    }
    if (sel && sel.has(sq.id)) rings.push([x, y, m.yaw, look.len / 19, undefined, SEA + 0.6, 0.46]);
  }
  if (r.afloat && r.afloatOf === state) for (const [id, sq] of r.afloat) {   // gone since the last picture: sunk (a landing makes its own ghost)
    if (afloat.has(id) || !(sq.ab || sq.ship)) continue; const N = state.nations[sq.n], m = helm.get(id), age = N ? N.age : 0; helm.delete(id);
    r.ghosts.push({ kind: 'sink', x: sq.x, y: sq.y, yaw: m ? m.yaw : heading(sq.fx, sq.fy), n: sq.n, age, role: sq.ship ? sq.role : 'transport', t0: T, life: 3.2, seed: id });
    for (let k = 0; k < 3 + 5 * r.Q.bits; k++) { const a = Math.random() * 6.28, v = 0.2 + Math.random() * 0.5; r.loose.push({ k: k % 3 ? 'bit.plank' : 'bit.stick', drift: 1, x: sq.x, y: sq.y, z: SEA, vx: cos(a) * v, vy: sin(a) * v, t: 0, life: 6 + Math.random() * 4, s: 0.6 + Math.random() * 0.6, yaw: a * 3, tint: k % 2 ? r.tintOf(sq.n) : [0.42, 0.27, 0.14], seed: Math.random() }); }
  }
  r.afloat = afloat; r.afloatOf = state; let w = 0;
  for (const g of r.ghosts) {
    const u = (T - g.t0) / g.life; if (u >= 1 || u < 0) continue; r.ghosts[w++] = g; const role = g.role || 'transport', look = SHIP[role][g.age], tint = r.tintOf(g.n);
    if (g.kind === 'leave') { const x = g.x + g.fx * u * 1.1, y = g.y + g.fy * u * 1.1; if (seen(x, y, 2)) float(g.seed, `ship.${role}.${g.age}`, look, x, y, heading(g.fx, g.fy), tint, 0.4, { moving: u < 0.8, cold: 1, z: max(0, u - 0.82) ** 2 * 9000, wheel: u * 44 }); continue; }
    if (!seen(g.x, g.y, 2)) continue; const e = u * u; float(g.seed, `ship.${role}.${g.age}`, look, g.x, g.y, g.yaw, tint, 3.4, { cold: 1, pitch: -(0.75 * min(1, u * 1.6)), roll: 0.5 * u * (g.seed & 1 ? 1 : -1), z: -e * look.len * 0.95 }); if (Math.random() < dt * 5) splash(r, g.x + (Math.random() - 0.5) * 0.8, g.y + (Math.random() - 0.5) * 0.4, 0.35);
  }
  r.ghosts.length = w; if (helm.size > 200) for (const [id, m] of helm) if (T - m.t > 8) helm.delete(id);
}
export const tallShip = (state, sq) => { const N = state.nations[sq.n]; return ROLES[sq.role] && SHIP[sq.role] ? SHIP[sq.role][N ? N.age : 0].tall : 1.3; };
