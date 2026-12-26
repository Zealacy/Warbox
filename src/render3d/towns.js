// Where a town's models stand: the same places the flat drawing uses, with every piece set down slightly askew, as by hand.
import { T, TOWN_SPOTS } from '../config.js';
import { offStrip } from '../render/flight.js';
import { SMOKES } from './buildings.js';

const HOUSE_SPOTS = [[-1.0, -0.55], [0.95, -0.6], [-1.25, 0.45], [1.25, 0.5], [-0.15, -1.15], [0.2, 1.0], [-2.0, -0.1], [2.05, 0.0]];
const FRONT = -Math.PI / 2, D = Math.PI / 180;
const jitter = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v) - 0.5; };

// what the look of a town depends on; when it changes the town is laid out again
export const townSign = (state, R) => { const N = R.owner > 0 ? state.nations[R.owner] : null; return `${R.owner}/${N ? N.age : 0}/${R.level}/${R.buildings.join()}/${R.build ? 1 : 0}/${R.claim ? 1 : 0}/${R.camp ? 1 : 0}/${R.capital ? 1 : 0}`; };

// [{ key, x, y, z, yaw, s, own }] in tiles (z in mm), and the chimneys that smoke
export function layTown(map, state, R, M) {
  const out = [], smoke = [], owner = R.owner, N = owner > 0 ? state.nations[owner] : null, age = N ? N.age : 0; let n = 0;
  const put = (key, dx, dy, s, turn = 0, wild = 9) => {
    const yaw = FRONT + (turn + jitter(M.id + 1, n++) * 2 * wild) * D, o = { key, x: M.cx + dx, y: M.cy + dy, z: 0, yaw, s, seed: jitter(M.id + 7, n) + 0.5 }; out.push(o);
    const [kind, a] = key.split('.'), S = SMOKES[kind] && SMOKES[kind][kind === 'camp' ? 0 : +a]; if (S) smoke.push({ on: o, at: S }); return o;
  };
  if (!R.camp || owner > 0) put(`plaza.${owner > 0 ? age : 0}.${owner > 0 ? R.level : 0}`, 0, 0.1, 1, 0, 3);
  const houses = owner > 0 ? [0, 2, 4, 6, 8][R.level] || 2 : (M.camp && R.camp ? 0 : 2);
  const count = R.capital ? 1 : R.buildings.length + (R.build ? 1 : 0), clear = count > 1 ? TOWN_SPOTS.slice(0, count) : [];
  const yards = HOUSE_SPOTS.filter(([x, y]) => clear.every(([bx, by]) => (x - bx) * (x - bx) + (y - by) * (y - by) > 0.7)).filter(offStrip(R, TOWN_SPOTS));
  for (let i = 0; i < Math.min(houses, yards.length); i++) {
    const [hx, hy] = yards[(i + M.id) % yards.length], v = (i + M.id) % 3;
    put(`house.${age}.${v}`, hx * 0.98, hy * 0.98 + 0.1, 1.12, -hx * 9, 11);
  }
  if (R.camp) put('camp', 0, 0.2, 1.1, 0, 5);
  if (R.capital) put(`keep.${age}`, 0, 0.12, 1.22, -7, 4);
  else for (let j = 0; j < count; j++) {
    const kind = j < R.buildings.length ? R.buildings[j] : 'scaffold', [dx, dy] = count === 1 ? [0, 0.15] : TOWN_SPOTS[j];
    put(kind === 'scaffold' ? 'scaffold' : `${kind}.${age}`, dx, dy, count === 1 ? 1.16 : 0.98, -dx * 7 - 3, 5);
  }
  if (R.capital && R.build) put('scaffold', 0.05, 0.95, 0.9, 4, 5);
  if (R.claim) put('scaffold', 0.9, 0.2, 0.66, -8, 5);
  if (R.buildings.includes('harbour') && M.dock >= 0 && M.pier >= 0) jetty(map, M, age, out);
  if (owner > 0) { const [x, y] = flagSpot(map, R, M, out); out.push({ key: 'stake', x, y, z: 0, yaw: FRONT - 0.55 + jitter(M.id, 31) * 0.4, s: R.capital ? 1.25 : 1, seed: jitter(M.id, 5) + 0.5 }); }
  for (const o of out) o.own = owner > 0 ? owner : 0;
  return { items: out, smoke };
}

// The flag that says whose town it is: stuck in the ground in front, clear of the buildings, on the town's own dry land.
const FLAGS = [[-0.8, 1.02], [0.85, 1.02], [-1.75, 0.95], [1.8, 0.95], [-0.62, -0.78], [0.55, -0.85], [-1.75, -0.75], [1.7, -0.8]];
for (let r = 1.5; r < 4.6; r += 0.4) for (let k = 0; k < 16; k++) FLAGS.push([Math.cos(k * 0.3927 + 1.4) * r, Math.sin(k * 0.3927 + 1.4) * r * 0.85]);
function flagSpot(map, R, M, out) {
  const off = offStrip(R, TOWN_SPOTS), { w, tiles, region } = map; let spare = null;
  for (const [dx, dy] of FLAGS) {
    const x = M.cx + dx, y = M.cy + dy, i = Math.floor(y) * w + Math.floor(x), t = tiles[i]; if (x < 0 || y < 0 || x >= w || y >= map.h || !(t >= T.SAND)) continue;
    if (!off([dx, dy]) || out.some(o => { if (/^(plaza|jetty|post|lamp)/.test(o.key)) return false; const n = /^(house|scaffold)/.test(o.key) ? 0.5 : 0.7; return Math.abs(o.x - x) < n * o.s && Math.abs(o.y - y) < n * 0.72 * o.s; })) continue;
    if (t <= T.PLAINS && region[i] === R.id) return [x, y]; if (!spare) spare = [x, y];   // on a hill or among trees if need be
  }
  return spare || [M.cx - 0.8, M.cy + 1.02];
}

const SE = Math.sin(47 * D);
function jetty(map, M, age, out) {   // from the pier (a shore tile) out over the dock (a sea tile)
  const w = map.w, x0 = (M.pier % w) + 0.5, y0 = Math.floor(M.pier / w) + 0.5, x1 = (M.dock % w) + 0.5, y1 = Math.floor(M.dock / w) + 0.5;
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, ax = x0 + dx * 0.05, ay = y0 + dy * 0.05, bx = x1 + dx / L * 0.22, by = y1 + dy / L * 0.22;
  const long = Math.hypot(bx - ax, (by - ay) / SE), yaw = Math.atan2(-(by - ay) / SE, bx - ax), n = Math.max(2, Math.round(long / 0.25)), s = long / n / 0.25;
  const at = (u, key, z = -1.2) => out.push({ key, x: ax + (bx - ax) * u, y: ay + (by - ay) * u, z, yaw, s: key.startsWith('jetty') ? s : 1, seed: (u * 7.3) % 1 });
  for (let i = 0; i < n; i++) { at((i + 0.5) / n, 'jetty.' + age); if (i % 2 === 1) at((i + 0.5) / n, 'post.' + age); }
  at(0.94, 'lamp.' + age, 0);
}
