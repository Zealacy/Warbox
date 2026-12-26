// The wool round a nation's land when the land changes: what stays lies still, what no longer belongs is picked up, and
// the thread is laid again round the new border from the town that changed hands, with the pins going in behind it.
const { min, max, hypot, round } = Math;
export const PIN = 4.6;                                       // tiles of wool from one pin to the next
const LAID = -1000, PICK = 0.15, PICKED = 0.55, LAY = 0.95, LONG = 0.95, FAST = 11;   // seconds after the change: picked up from and until about, laid from, at most this long, or so many tiles a second
const id = p => round(p[0] * 256) * 65536 + round(p[1] * 256);
const step = (a, b) => hypot(b[0] - a[0], b[1] - a[1]);

// The runs of points in a line for which `odd` holds: lists of indexes in order. A loop that is odd all round starts nearest `at`.
function runs(pts, odd, open, at) {
  const n = pts.length, O = pts.map(odd); if (!O.includes(true)) return []; let s = 0;
  if (!open) { if (O.includes(false)) { while (!(O[s] && !O[(s + n - 1) % n])) s++; } else if (at) { let d = Infinity; pts.forEach((p, i) => { const e = step(p, [at.cx, at.cy]); if (e < d) { d = e; s = i; } }); } }
  const out = []; let run = null; for (let k = 0; k < n; k++) { const i = open ? k : (s + k) % n; if (O[i]) (run || out[out.push(run = []) - 1]).push(i); else run = null; } return out;
}
// was: what this gave last time, or null at the start of a match. loops: the border now (see borderLines). at: { cx, cy }, the town that changed hands.
// Gives { lines: [{ pts, at }], up: [{ pts, at }] }: for every point the time it is laid, or picked up.
export function restring(was, loops, time, at = null) {
  if (!was) return { lines: loops.map(pts => ({ pts, at: pts.map(() => LAID) })), up: [] };
  const known = new Map(), now = new Set(); for (const l of was.lines) l.pts.forEach((p, i) => known.set(id(p), l.at[i])); for (const L of loops) for (const p of L) now.add(id(p));
  const lines = loops.map(pts => {
    const T = pts.map(p => known.get(id(p)));
    for (const run of runs(pts, p => !known.has(id(p)), false, at)) { let far = 0; const D = run.map((i, k) => (far += k ? step(pts[run[k - 1]], pts[i]) : 0)), v = max(FAST, far / LONG); run.forEach((i, k) => { T[i] = time + LAY + D[k] / v; }); }
    return { pts, at: T };
  });
  const up = []; for (const l of was.lines) for (const run of runs(l.pts, p => !now.has(id(p)), false, at)) {
    let far = 0; const n = l.pts.length, pts = run.map(i => l.pts[i]), D = pts.map((p, k) => (far += k ? step(pts[k - 1], p) : 0)), k = (PICKED - PICK) / max(far, 3); const a = pts.map((_, i) => time + PICK + D[i] * k);
    if (run.length < n) { pts.unshift(l.pts[(run[0] + n - 1) % n]); a.unshift(a[0]); pts.push(l.pts[(run[run.length - 1] + 1) % n]); a.push(a[a.length - 1]); } else { pts.push(pts[0]); a.push(a[a.length - 1]); }   // up to where it met the wool that stays
    up.push({ pts, at: a });
  }
  return { lines, up };
}
export const lying = w => w.lines.every(l => l.at.every(t => t === LAID));
export const settles = w => max(0, ...w.lines.flatMap(l => l.at), ...w.up.flatMap(l => l.at));   // when the last of it lies still

// was: the pins so far, each { x, y, at: pressed in at, out: pulled out at }. Those in wool that stays stay; gaps are pinned.
export function pinsOf(was, wool, time) {
  const here = new Map(), out = []; for (const l of wool.lines) l.pts.forEach((p, i) => here.set(id(p), l.at[i]));
  const on = new Set(); for (const p of was) { if (p.out !== undefined) { if (p.out + 0.5 > time) out.push(p); continue; } const k = id([p.x, p.y]); if (here.has(k)) { on.add(k); out.push(p); } else out.push({ ...p, out: time + PICK + (out.length % 5) * 0.05 }); }
  for (const { pts, at } of wool.lines) {
    const n = pts.length; let far = 0, s = pts.findIndex(p => on.has(id(p))); if (s < 0) { s = 0; far = PIN; }
    const ahead = i => { let d = 0; for (let k = 0; k < n && d < PIN * 0.6; k++) { const a = pts[(i + k) % n], b = pts[(i + k + 1) % n]; if (k && on.has(id(a))) return false; d += step(a, b); } return !on.has(id(pts[(i + n) % n])); };
    for (let k = 0; k < n; k++) { const i = (s + k) % n, p = pts[i]; if (on.has(id(p))) far = 0; else if (far > PIN && ahead(i)) { far = 0; on.add(id(p)); out.push({ x: p[0], y: p[1], at: at[i] === LAID ? LAID : at[i] + 0.08, seed: (i * 0.618) % 1 }); } far += step(p, pts[(i + 1) % n]); }
  }
  return out;
}

// The colour rubbed into the felt, from one picture (one point a tile) to the next, outwards from the towns that changed hands.
// at(t) mixes `now` and says whether it is done.
export function spread(from, to, w, towns, time, now) {
  const n = from.length / 4, start = new Float32Array(n).fill(-1); now.set(from); let end = time;
  for (let i = 0; i < n; i++) { let same = true; for (let k = 0; k < 4; k++) if (from[i * 4 + k] !== to[i * 4 + k]) same = false; if (same) continue; let d = towns.length ? Infinity : 0; for (const c of towns) d = min(d, hypot(i % w + 0.5 - c.cx, Math.floor(i / w) + 0.5 - c.cy)); start[i] = time + min(0.9, d * 0.075); end = max(end, start[i] + 0.5); }
  return { now, to, at(t) {
    if (t <= time) return end === time; for (let i = 0; i < n; i++) if (start[i] >= 0) { const u = max(0, min(1, (t - start[i]) / 0.5)), k = u * u * (3 - 2 * u); for (let c = i * 4; c < i * 4 + 4; c++) now[c] = round(from[c] + (to[c] - from[c]) * k); }
    return t >= end;
  } };
}
