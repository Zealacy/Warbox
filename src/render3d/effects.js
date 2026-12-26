// What flies about in a battle, all of it made of things: tufts of cotton wool for smoke, clear orange plastic for a
// flash, real sand, chips of plastic, paper scraps, and splashes cast in clear resin.
import { ROLES } from '../config.js';
import { CRUISE, aimedHigh } from '../render/flight.js';
import { knockOver } from './motion.js';
import { losersOf, packUp } from './packing.js';

const { sin, cos, max, min, abs, exp, PI } = Math, R = Math.random;
const WHITE = [1, 1, 1], SAND = [0.52, 0.36, 0.18], COTTON = [0.80, 0.77, 0.72], SOOT = [0.17, 0.155, 0.15];

// kinds of motion: solid (falls, bounces, lies there), puff (swells and hangs), glow (one bright moment), leaf (flutters), rise (a splash)
export function puff(r, x, y, z, s, life, tint, vx = 0, vy = 0, vz = 12) { r.loose.push({ k: 'cotton', puff: 1, x, y, z, vx, vy, vz, t: 0, life, s, yaw: R() * 6.28, tint, seed: R() }); }
function sand(r, x, y, n, power, z = 2) { for (let k = 0; k < n; k++) { const a = R() * 6.283, v = (0.25 + R()) * power; r.loose.push({ k: 'bit.grit', solid: 1, x, y, z, vx: cos(a) * v, vy: sin(a) * v, vz: (50 + R() * 150) * Math.sqrt(power), t: 0, life: 1.4 + R() * 1.6, s: 0.6 + R() * 0.9, yaw: a, pitch: 0, spin: 5, tint: SAND, seed: R() }); } }
// Showcase: light that falls on what is near (see fires() in toyrenderer.js)
export function shine(r, x, y, z, power, life) { if (r.Q.look === 'LAMP') r.lights.push({ x, y, z, power, life, t0: r.time }); }
function glow(r, k, x, y, z, s, life, yaw = R() * 6.28, pitch = 0) { r.loose.push({ k, glow: 1, x, y, z, vx: 0, vy: 0, vz: 0, t: 0, life, s, yaw, pitch, tint: WHITE, seed: R() }); }
function chips(r, x, y, n, tint, power = 1, k = 'bit.chunk', z = 14) { for (let i = 0; i < n; i++) { const a = R() * 6.283, v = (0.5 + R() * 1.4) * power; r.loose.push({ k, solid: 1, x, y, z, vx: cos(a) * v, vy: sin(a) * v, vz: 50 + R() * 120 * power, t: 0, life: 3 + R() * 3, s: 0.5 + R() * 0.8, yaw: a, pitch: 0, spin: (R() - 0.5) * 22, tint, seed: R() }); } }
export function splash(r, x, y, s) { r.loose.push({ k: 'bit.crown', rise: 1, x, y, z: -14.5, t: 0, life: 0.75, s, yaw: R() * 6, tint: WHITE, seed: R() }); for (let k = 0; k < 9 * r.Q.bits + 2; k++) { const a = R() * 6.283, v = 0.4 + R() * 0.8 * s; r.loose.push({ k: 'bit.drop', solid: 1, wet: 1, x, y, z: -8, vx: cos(a) * v, vy: sin(a) * v, vz: 70 + R() * 90 * s, t: 0, life: 1.4, s: 0.5 + R() * 0.7, yaw: 0, pitch: 0, spin: 0, tint: WHITE, seed: R() }); } }
export function boom(r, x, y, z = 0, size = 1, wet = false) {
  const q = r.Q.bits; glow(r, 'bit.blast', x, y, z + 7, 1.05 * size, 0.24); shine(r, x, y, z + 24, 1.1 * size, 0.62);
  for (let k = 0; k < 4; k++) puff(r, x + (R() - 0.5) * 0.25, y + (R() - 0.5) * 0.2, z + 12 + k * 9, (0.75 - k * 0.07) * size, 1.3 + R() * 0.7, k < 2 ? SOOT : [0.36, 0.33, 0.31], (R() - 0.5) * 0.5, (R() - 0.5) * 0.4, 30 + k * 16);
  for (let k = 0; k < 3 + 4 * q; k++) { const a = R() * 6.283; puff(r, x + cos(a) * 0.25, y + sin(a) * 0.2, z + 6, (0.45 + R() * 0.3) * size, 0.9 + R() * 0.7, COTTON, cos(a) * 2.2 * size, sin(a) * 1.7 * size, 10); }
  if (wet) splash(r, x, y, 1.2 * size); else { sand(r, x, y, Math.round(34 * q), 1.25 * size); chips(r, x, y, Math.round(5 * q), [0.10, 0.09, 0.085], 1); }
}
const wave = (r, x, y, tint, big = 1) => r.waves.push({ x, y, t0: r.time, tint, big });

// A nation has fallen, or the match is over: its toys go back into the box. Returns the nations being packed away.
function packAway(r, state, events) {
  const over = events.some(e => e.type === 'over') && state.mode !== 'lesson', fell = events.filter(e => e.type === 'eliminated').map(e => e.n), out = new Set(over ? losersOf(state) : fell); if (!out.size || r.bare || r.calm || r.wx0 === undefined || (state.over && !over)) return new Set();
  const w = r.w / r.ppt, h = r.h / r.ppt; let x = r.cam.x, y = r.cam.y;
  if (!over) { const e = events.find(e => e.type === 'captured' && e.capital && out.has(e.from)); if (!e || e.x < r.wx0 + 2 || e.x > r.wx1 - 2 || e.y < r.wy0 + 2 || e.y > r.wy1 - 2) return new Set(); x = e.x + (e.x > r.cam.x ? -2.6 : 2.6); y = e.y + 0.9; }
  const toys = [], add = (key, x, y, n, o = {}) => toys.push({ key, x, y, z: 0, yaw: -1.57, seed: R(), n, ...o });
  for (const e of events) if (e.type === 'die' && out.has(e.n)) { if (ROLES[e.role].air) add(`plane.${e.role}.${max(2, e.age || 2)}`, e.x, e.y, e.n); else if (ROLES[e.role].ship) add(`ship.${e.role}.${e.age || 0}`, e.x, e.y, e.n, { z: -14 }); else { const m = [...r.mind.values()].find(q => q.key && abs(q.x - e.x) < 0.3 && abs(q.y - e.y) < 0.3); add(m ? m.key : r.castOf(e.role, e.age || 0)[0], e.x, e.y, e.n, { yaw: m ? m.yaw : -1.57, z: r.wet(e.x, e.y) ? -14 : r.rise(e.x, e.y) }); } }
  r.fallenToys = r.fallenToys.filter(f => { if (!out.has(f.n)) return true; add(f.key, f.x, f.y, f.n, { yaw: f.yaw, lie: 1.5 * f.side, z: 8 }); return false; });
  if (over) for (const q of state.squads) if (out.has(q.n) && !q.ab) {
    const N = state.nations[q.n], age = N ? N.age : 0; if (q.air || q.ship) { if (q._m.length) add(q.air ? `plane.${q.role}.${max(2, age)}` : `ship.${q.role}.${age}`, q.x, q.y, q.n, { z: q.ship ? -14 : 0 }); continue; }
    for (const s of q._m) { const m = r.mind.get(s.id); add(m && m.key || r.castOf(q.role, age)[s.id % 3], s.x, s.y, q.n, { yaw: m ? m.yaw : -1.57, z: r.rise(s.x, s.y) }); }
  }
  const P = packUp(toys, r.map, { x, y, w, h }, r.time, over); if (!P) return new Set(); if (over) { r.packs = r.packs.filter(p => !p.last); for (const n of out) r.packed.add(n); } r.packs.push(P); return out;
}

const FIGHT = new Set(['fire', 'impact', 'melee', 'die', 'charge', 'fortFall', 'board', 'landed']);
// the match is over and everyone who was fighting the winners is in the box
export const quiet = (r, state) => !!r.packed.size && state.nations.every(N => !N || !(N.id > 0) || !N.alive || r.packed.has(N.id) || N.team === state.winner);
export function happen(r, state, events) {
  const L = r.loose, q = r.Q.bits, fly = (x, y) => !(r.wx0 === undefined) && (x < r.wx0 - 4 || x > r.wx1 + 4 || y < r.wy0 - 4 || y > r.wy1 + 4);   // far out of sight: only sounds
  const away = events.some(e => e.type === 'eliminated' || e.type === 'over') ? packAway(r, state, events) : null;
  const peace = quiet(r, state);
  for (const e of events) {
    if ((peace && FIGHT.has(e.type)) || (r.packed.has(e.n) && FIGHT.has(e.type)) || (away && e.type === 'die' && away.has(e.n))) continue; const ship = ROLES[e.role] && ROLES[e.role].ship, plane = ROLES[e.role] && ROLES[e.role].air;
    if (e.type === 'income') { r.fx.text(e.x, e.y, e.text, e.col); continue; } if (e.type === 'age') { for (const Q of state.regions) if (Q.owner === e.n) { const M = r.map.regions[Q.id]; wave(r, M.cx, M.cy, r.tintOf(e.n), 1.3); } continue; }
    if (e.type === 'impact' && e.big) r.shake = min(6, r.shake + 1.5); if (e.type === 'fortFall') r.shake = 8; if (e.x === undefined || fly(e.x, e.y)) continue;
    switch (e.type) {
      case 'fire': {
        if (e.kind === 'arrow' || e.kind === 'bomb') break; const dx = e.tx - e.x, dy = e.ty - e.y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, big = e.role === 'siege' || e.role === 'gunship', off = ship ? 0.62 : big ? 0.75 : e.role === 'ranged' && e.age === 3 ? 0.46 : 0.62, z = plane ? CRUISE[e.role] + 8 : ship ? -1 : big ? 18 : e.role === 'shock' ? 25 : 31, yaw = Math.atan2(-dy / 0.7313, dx), x = e.x + ux * off, y = e.y + uy * off;
        if (e.role === 'siege' && e.age === 0) break; glow(r, 'bit.flash', x, y, z, big ? 1.35 : 0.6, 0.11, yaw); shine(r, x + ux * 0.2, y + uy * 0.2, z + 6, big ? 0.42 : 0.07, big ? 0.24 : 0.13); if (big) for (let k = 0; k < 3 + 3 * q; k++) puff(r, x + ux * k * 0.05, y + uy * k * 0.05, z, 0.42 + R() * 0.3, 0.9 + R() * 0.8, COTTON, ux * (0.6 + k * 0.5) + (R() - 0.5) * 0.5, uy * (0.6 + k * 0.5) + (R() - 0.5) * 0.4, 9); else if (R() < 0.35 + q * 0.4) puff(r, x, y, z, 0.26 + R() * 0.14, 0.45 + R() * 0.3, COTTON, ux * 0.28, uy * 0.28, 5); break;
      }
      case 'impact': if (e.air) { if (R() < 0.5 + q * 0.5) { chips(r, e.x, e.y, 1 + Math.round(q * 2), COTTON, 0.4, 'bit.chunk', CRUISE.bomber + 8); puff(r, e.x, e.y, CRUISE.bomber + 8, 0.22, 0.5, SOOT, 0, 0, 4); } } else if (e.big) { const wet = r.wet(e.x, e.y); boom(r, e.x, e.y, wet ? -11 : 0, 1, wet); } else if (e.kind !== 'arrow' && R() < 0.4 + q * 0.6) { if (r.wet(e.x, e.y)) splash(r, e.x, e.y, 0.3); else sand(r, e.x, e.y, 2 + Math.round(3 * q), 0.35, 8); } break;
      case 'melee': if (R() < 0.25 + q * 0.3) chips(r, e.x, e.y, 1 + Math.round(q), r.tintOf(e.n), 0.6, 'bit.chunk', 26); break;
      case 'die': if (plane) { (r.downed || (r.downed = [])).push(e); if (e.ground) boom(r, e.x, e.y, 0, 0.7); } else if (ship) { boom(r, e.x, e.y, -6, 1.2, true); chips(r, e.x, e.y, 10 * q, r.tintOf(e.n), 1.3); chips(r, e.x, e.y, 6 * q, [0.4, 0.24, 0.11], 1.3, 'bit.stick'); } else if (r.wet(e.x, e.y)) splash(r, e.x, e.y, 0.5); else knockOver(r, e); break;
      case 'board': splash(r, e.x, e.y, 0.8); break;
      case 'landed': splash(r, e.bx, e.by, 0.8); sand(r, e.x, e.y, 10 * q, 0.6); r.ghosts.push({ kind: 'leave', x: e.bx, y: e.by, fx: -e.fx, fy: -e.fy, n: e.n, age: e.age, t0: r.time, life: 2.6, seed: e.sq }); break;
      case 'charge': sand(r, e.x, e.y, 2 + 3 * q, 0.5); break;
      case 'captured': { const c = r.tintOf(e.n); wave(r, e.x, e.y, c, 1.5); for (let k = 0; k < 16 + 26 * q; k++) { const a = R() * 6.283, v = R() * 1.4; L.push({ k: 'bit.paper', leaf: 1, x: e.x, y: e.y, z: 40, vx: cos(a) * v, vy: sin(a) * v, vz: 90 + R() * 110, t: 0, life: 3.4 + R() * 1.6, s: 0.8 + R() * 0.5, yaw: a, pitch: 0, spin: 6 + R() * 8, tint: k % 3 ? c : [0.85, 0.82, 0.74], seed: R() }); } break; }
      case 'claimed': wave(r, e.x, e.y, r.tintOf(e.n)); break; case 'built': wave(r, e.x, e.y, WHITE, 0.7); sand(r, e.x, e.y, 8 * q, 0.5); break; case 'repair': wave(r, e.x, e.y, [0.35, 0.75, 0.42], 0.7); break;
      case 'fortFall': boom(r, e.x, e.y, 8, 1.3); boom(r, e.x + 0.6, e.y + 0.3, 0, 1); chips(r, e.x, e.y, 16 * q, [0.62, 0.42, 0.23], 1.5, 'bit.block', 26); chips(r, e.x, e.y, 14 * q, [0.4, 0.24, 0.11], 1.4, 'bit.stick', 26); break;
    }
  }
  const most = 200 + 1000 * q; if (L.length > most) L.splice(0, L.length - most);
}

export function fly(r, dt) {
  const L = r.loose; let w = 0;
  for (const p of L) {
    p.t += dt; if (p.t > p.life) continue; L[w++] = p; const u = p.t / p.life;
    if (p.solid) {
      if (!p.still) {
        p.vz -= 640 * dt; p.z += p.vz * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.yaw += p.spin * dt; p.pitch += p.spin * 1.3 * dt; const floor = p.floor ?? (p.floor = p.wet || r.wet(p.x, p.y) ? -14 : r.rise(p.x, p.y));
        if (p.z < floor && p.vz < 0) { if (floor < 0 || r.wet(p.x, p.y)) { p.life = p.t; continue; } p.z = floor; if (abs(p.vz) > 34) { p.vz *= -0.36; p.vx *= 0.55; p.vy *= 0.55; p.spin *= 0.5; } else { p.still = 1; p.pitch = p.flat || 0; } }
      }
      p.size = p.s * min(1, (p.life - p.t) * 3);
    } else if (p.puff) { const f = exp(-dt * 3.2); p.vx *= f; p.vy *= f; p.vz = p.vz * f + 5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.size = p.s * min(1, 0.35 + p.t * 9) * (1 + u * 0.7) * (u > 0.7 ? 1 - ((u - 0.7) / 0.3) ** 2 : 1); p.yaw += dt * 0.6; }
    else if (p.drift) { const f = exp(-dt * 0.9); p.vx *= f; p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; p.z = -13.9 + sin(p.t * 2 + p.seed * 9) * 0.5 - max(0, p.t - p.life + 1) * 3; p.yaw += dt * 0.2; p.size = p.s; }
    else if (p.glow) p.size = p.s * (u < 0.3 ? 0.4 + 2 * u : u < 0.55 ? 1 : max(0.02, 1 - (u - 0.55) / 0.45));
    else if (p.rise) p.size = p.s * (u < 0.35 ? sin(u / 0.35 * PI / 2) : 1 - ((u - 0.35) / 0.65) ** 1.6);
    else if (p.leaf) { const f = exp(-dt * 1.7); p.vx = p.vx * f + sin(p.t * 5 + p.seed * 9) * 1.1 * dt; p.vy *= f; p.vz = max(-46, p.vz - 260 * dt); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.z < 1) { p.z = 1; p.vx = p.vy = 0; p.pitch = 0; } else { p.yaw += p.spin * dt; p.pitch = sin(p.t * p.spin) * 1.1; } p.size = p.s * min(1, (p.life - p.t) * 3); }
  }
  L.length = w;
  w = 0; for (const v of r.waves) if (r.time - v.t0 < 0.9) r.waves[w++] = v; r.waves.length = w;
}

// shots in the air
export function shots(r, state, alpha, seen) {
  if (quiet(r, state)) return; for (const p of state.projectiles) {
    const u = min(1, (p.t + alpha) / p.dur), t = p.tgt >= 0 && state._byId ? state._byId.get(p.tgt) : null, tx = t ? t.x : p.tx, ty = t ? t.y : p.ty, x = p.x0 + (tx - p.x0) * u, y = p.y0 + (ty - p.y0) * u; if (!seen(x, y, 4)) continue;
    const yaw = Math.atan2(-(ty - p.y0) / 0.7313, tx - p.x0), far = Math.hypot(tx - p.x0, ty - p.y0) * 40 || 1, high = p.kind === 'shell' ? min(4, p.dur / 20 * 3.5) * 55 : p.kind === 'arrow' ? 40 : p.kind === 'rocket' ? 105 : 0, up = aimedHigh(state, p), plane = ROLES[p.role] && ROLES[p.role].air, from = plane ? CRUISE[p.role] + 4 : ROLES[p.role] && ROLES[p.role].ship ? 0 : 34, to = up !== null ? up + 9 : r.wet(tx, ty) ? -7 : 20, z = p.kind === 'bomb' ? from + (to - 16 - from) * u * u : from + (to - from) * u + sin(u * PI) * (up !== null ? high * 0.25 : high), pitch = -Math.atan2(up !== null ? up - from : cos(u * PI) * PI * high - 14, far), id = (p.x0 * 7.7 + p.y0 * 3.1) % 1;
    if (p.kind === 'bomb') r.put('bit.bomb', x, y, z, yaw, 0.15 + 1.2 * u, 0, 1.15, WHITE, id); else if (p.kind === 'arrow') r.put('bit.arrow', x, y, z, yaw, pitch, 0, 1, r.tintOf(p.n ?? 0), id); else if (p.kind === 'shell') r.put('bit.shell', x, y, z, yaw, u * 9, 0, 1, WHITE, id); else if (p.kind === 'rocket') { r.put('bit.rocket', x, y, z, yaw, pitch, 0, 1, r.tintOf(p.n ?? 0), id); if (R() < 0.6) puff(r, x, y, z, 0.24, 0.8, COTTON, 0, 0, 2); }
    else r.put('bit.round', x, y, z, yaw, pitch, 0, 1, WHITE, id);
  }
}
