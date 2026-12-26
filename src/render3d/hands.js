// What the players' hands do to the towns, all worked out from the time alone: which toys arrive, move and leave when a
// town changes, and where each of them is on its way. Times in seconds, places in tiles, heights in millimetres.
import { MOST, upIn } from './pieces.js';

const { min, max, abs, sin, cos, exp, PI, hypot } = Math, ease = u => u * u * (3 - 2 * u), part = (t, a, b) => max(0, min(1, (t - a) / (b - a)));
export const STOOD = -9;                                      // standing since before anyone looked
const OUT = 0.62, IN = 0.26, QUIVER = 0.75, LIFT = 0.42, SLIDE = 0.55, UP = upIn(MOST);
const DOWN = 0.12, ACROSS = 0.62, AWAY = 0.95, REACH = 2.75;  // the ruler: set down, across the town, lifted off; it starts and stops this far from the middle
const LAND = 0.26, LAPS = [0.40, 0.62], WALLS = [0.58, 0.86], OFF = [1.12, 1.46];   // a parcel: dropped, its lid folds open, its sides fall outwards, the paper is whisked away
const TURN = 0.8;                                             // one toy soldier taken away and the next set down
const flat = o => o.key.startsWith('plaza'), flag = o => o.key === 'stake', same = (a, b) => a.key === b.key && abs(a.x - b.x) < 1e-6 && abs(a.y - b.y) < 1e-6;

// A town as it was and as it is now, each { owner, age, x, y, items }. Marks every toy of the new town with how and when
// it comes, and lists the ones on their way out. lag: a new age reaches the towns far from the capital later.
export function restage(was, now, time, { calm = false, lag = 0 } = {}) {
  now.leaving = []; if (!was || calm) { for (const o of now.items) o.t0 = STOOD; return now; }
  now.leaving = was.leaving.filter(o => leaving(o, time, was)); if (now.leaving.some(o => o.how === 'sweep')) now.sweep = was.sweep;
  const olds = was.items.filter(o => o.t0 <= time), taken = new Set(), handed = was.owner !== now.owner, aged = now.owner > 0 && was.owner > 0 && was.age !== now.age;
  const planted = handed ? time + (was.owner > 0 ? OUT + 0.02 : 0.1) : 0, shown = planted + IN, start = aged ? (handed ? shown + 0.15 : time + lag) : 0; if (aged) now.sweep = start;
  const keep = (o, a) => { taken.add(a); for (const k of ['t0', 'how', 'from', 'was', 'paint']) if (a[k] !== undefined) o[k] = a[k]; if (a.own !== o.own) { o.was = a.own; o.paint = (now.owner > 0 ? shown : time + 0.2) + 0.12 * hypot(o.x - now.x, o.y - now.y); } };
  const loose = []; let n = 0, last = time;
  for (const o of now.items) { const a = was.items.find(a => same(a, o) && !taken.has(a) && !(flag(o) && (handed || aged))); if (a) keep(o, a); else loose.push(o); }
  for (const o of loose) {
    if (flag(o)) continue; if (flat(o)) { o.t0 = aged ? start + ACROSS : time; o.how = 'set'; continue; }
    if (aged) { o.t0 = last = start + AWAY + 0.06 * n++; o.how = 'wrap'; continue; }
    let a = null, d = 3; for (const q of olds) if (q.key === o.key && !taken.has(q)) { const e = hypot(q.x - o.x, q.y - o.y); if (e < d) { d = e; a = q; } }
    if (a) { keep(o, a); o.from = { x: a.x, y: a.y, z: a.z, yaw: a.yaw, s: a.s }; o.t0 = time; o.how = 'slide'; } else { o.t0 = time + (handed && now.owner > 0 ? shown - time : 0) + 0.12 * n++; o.how = 'build'; }
  }
  for (const o of loose) if (flag(o)) { o.how = 'stick'; o.t0 = aged ? last + WALLS[1] : handed ? planted : time + (olds.some(flag) ? OUT + 0.02 : 0); }
  const built = loose.some(o => o.how === 'build');
  for (const o of olds) {
    if (taken.has(o)) continue; const near = hypot(o.x - now.x, o.y - now.y) < 2.4;
    const how = flag(o) ? 'pluck' : flat(o) ? 'gone' : aged && near ? 'sweep' : o.key.startsWith('fort') && handed ? 'gone' : 'lift';
    now.leaving.push({ ...o, how, out: how === 'pluck' ? (aged && !handed ? start : time) : how === 'sweep' ? start : how === 'gone' ? (aged && flat(o) ? start + ACROSS : time) : aged ? start + 0.2 : handed ? time + 0.3 : o.key === 'scaffold' && built ? time + UP - 0.15 : time });
  }
  return now;
}

const steady = o => ({ x: o.x, y: o.y, z: o.z, yaw: o.yaw, pitch: 0, roll: 0, s: o.s });
// where a toy that is leaving is now, or null once it is gone
export function leaving(o, t, town) {
  const u = t - o.out, p = steady(o); if (o.how === 'gone') return u < 0 ? p : null; if (u < 0) return p;
  if (o.how === 'lift') { if (u > LIFT) return null; const k = u / LIFT; p.z += 190 * k * k; p.roll = 0.16 * sin(k * 5 + o.seed * 6); return p; }
  if (o.how === 'pluck') {   // a tug or two to loosen it, then up and away
    if (u > OUT) return null; const k = part(u, 0.34, OUT), w = part(u, 0, 0.1) * (1 - k); p.z += 1.5 * abs(sin(u * 20)) * w + 200 * k * k; p.roll = 0.17 * sin(u * 21) * w - 0.5 * k; p.pitch = 0.09 * cos(u * 17) * w; return p;
  }
  // swept: pushed along by the ruler, over on its side, and off the board with it
  const r = rulerAt(town, t); if (!r) return null; const edge = r.x + 0.24 * o.s + 0.10 * ((o.seed * 7.7) % 1); if (edge <= o.x) return p;
  const pushed = min(1, (edge - o.x) / 0.55); p.x = edge; p.y += 0.16 * sin(o.seed * 40) * pushed; p.roll = -1.42 * ease(pushed); p.yaw += (o.seed - 0.5) * 1.3 * pushed; p.z += 11 * ease(pushed) * o.s + 5 * sin(pushed * PI) + r.z; return p;
}
// the ruler that sweeps a town: { x, y, z }, or null when it is not about
export function rulerAt(town, t) {
  const u = t - town.sweep; if (!(u >= 0) || u >= AWAY) return null; const k = part(u, DOWN, ACROSS), up = part(u, ACROSS, AWAY);
  return { x: town.x - REACH + 2 * REACH * ease(k) + 0.3 * up, y: town.y - 0.05, z: 70 * (1 - part(u, 0, DOWN)) ** 2 + 200 * up * up };
}
// how far a parcel has been opened, s seconds after it was dropped: its lid and sides from 0 to 1, how high it is, and whether the toy in it can be seen
export function parcelAt(s) {
  const laps = ease(part(s, ...LAPS)), w = part(s, ...WALLS), off = part(s, ...OFF), fall = part(s, 0, LAND), rest = s - LAND;
  return { z: s < LAND ? 95 * (1 - fall * fall) : 4 * abs(sin(rest * 14)) * exp(-rest * 11), laps, walls: w < 1 ? w * w : 1 - 0.05 * sin((s - WALLS[1]) * 30) * exp(-(s - WALLS[1]) * 14), off: 170 * off * off, tied: s < LAPS[0] - 0.04, inside: laps > 0, gone: s > OFF[1] };
}
// where a toy that is arriving is now: hidden, or its place and how it comes. Null once it stands.
export function arriving(o, t) {
  const u = t - o.t0; if (o.t0 === STOOD) return null; if (u < 0) return { hidden: true }; if (o.how === 'set') return null; const p = steady(o);
  if (o.how === 'build') { if (u >= UP) return null; p.stage = u; return p; }
  if (o.how === 'wrap') { p.parcel = parcelAt(u); return p.parcel.gone ? null : p; }
  if (o.how === 'slide') { if (u >= SLIDE) return null; const k = ease(u / SLIDE), a = o.from; for (const q of ['x', 'y', 'z', 'yaw', 's']) p[q] = a[q] + (o[q] - a[q]) * k; p.z += 12 * sin(k * PI); p.roll = 0.05 * sin(u * 30) * (1 - k); return p; }
  if (u >= IN + QUIVER) return null; if (u < IN) { const k = u / IN; p.z += 120 * (1 - k * k); p.roll = 0.25 * (1 - k); return p; }   // a flag: jabbed in, and it quivers
  const q = u - IN; p.roll = 0.24 * sin(q * 38) * exp(-q * 6.5); p.pitch = 0.07 * sin(q * 31) * exp(-q * 6); return p;
}
// how much of a building's new colour shows
export const painted = (o, t) => (o.paint === undefined ? 1 : ease(part(t, o.paint, o.paint + 0.35)));

// A nation's soldiers, ships and planes in a new age: each is lifted off and its successor set down, near the capital first.
// { age, up: mm }, or null once it is done.
export const lagOf = (turn, x, y) => min(1.3, hypot(x - turn.x, y - turn.y) / 36);
export function turnAt(turn, x, y, id, t) {
  const u = t - turn.t0 - 0.15 - lagOf(turn, x, y) - (id % 7) * 0.03; if (u >= TURN) return null; if (u < 0) return { age: turn.from, up: 0 };
  const a = part(u, 0, 0.26), b = part(u, 0.52, TURN); return u < 0.5 ? { age: turn.from, up: 190 * a * a, away: a >= 1 } : { age: turn.to, up: b < 0.75 ? 120 * (1 - (b / 0.75) ** 2) : 0.01 + 4 * sin((b - 0.75) / 0.25 * PI), away: u < 0.52 };
}
export const turned = (turn, t) => t - turn.t0 > 0.15 + 1.3 + 0.18 + TURN;
