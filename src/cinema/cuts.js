// The opening film on paper: when it plays, where the cuts and the big hits fall, how it is framed and how light it can get.
// Nothing here draws or makes a sound; the picture (shots.js) and the score (score.js) both read their times from this file.
export const BEAT = 0.5;   // 120 to the minute: every cut lands on a beat

const LIST = [['flare', 'The flare', 6], ['line', 'The line', 4], ['him', 'Him', 4], ['over', 'Over the top', 3], ['charge', 'The charge', 4], ['light', 'The searchlight', 3], ['tank', 'The tank', 3], ['sky', 'Overhead', 4], ['down', 'The one who fell', 4],
  ['guns', 'The guns', 3], ['hit', 'The hit', 5], ['click', 'Click', 2], ['back', 'Pulling back', 6], ['table', 'The table', 6], ['last', 'The last word', 6]];
let t = 0;
export const CUTS = LIST.map(([key, name, d], i) => { const c = { n: i + 1, key, name, at: t, d }; t += d; return c; }), N = Object.fromEntries(CUTS.map(c => [c.key, c.n]));   // N.guns: the number of that shot
export const LENGTH = t, LAMP_ON = CUTS[N.click - 1].at;
export const ACTS = { night: CUTS.filter(c => c.n < N.click).map(c => c.n), lamp: CUTS.filter(c => c.n >= N.click).map(c => c.n) };
// What picture and sound must agree on, in seconds from the first frame
export const HITS = {
  flare: 1, signal: 13.5, burst: [18.5, 20], beam: 22, volley: 22.5, slam: 25.5, tankGun: 26.5, planes: [27.5, 28.5, 29.5], bomb: 29.4, fall: 31, turn: 32.5, guns: [35, 36, 37], shell: 38, slow: 39,
  steps: [39.8, 40.7, 41.5, 42.2], lamp: LAMP_ON, drop: 44, lightning: 52, thunder: 52.75, wobble: 57.5, tip: 58.5, tik: 59, title: 61,
};
export function shotAt(time) { let c = CUTS[0]; for (const q of CUTS) if (time >= q.at) c = q; return { ...c, u: Math.max(0, time - c.at) }; }

// ------------------------------------------------------------------ when it plays
const KEY = 'warbox2-film'; let seenNow = false;   // where storage is blocked it still plays only once while the page is open
export function haveSeen() { if (seenNow) return true; try { return localStorage.getItem(KEY) !== null; } catch { return false; } }
export function markSeen() { seenNow = true; try { localStorage.setItem(KEY, '1'); } catch { /* storage blocked */ } }
// a match this player dropped out of less than ten minutes ago can still be rejoined
export function canRejoin(now = Date.now()) { try { const r = JSON.parse(localStorage.getItem('warbox2-rejoin')); return !!r && now - r.at < 6e5; } catch { return false; } }
// A shared map or a multiplayer address goes straight to what it is for, and so does a player who can rejoin a match.
export const wantsFilm = ({ hash, search, seen, rejoin, toys }) => toys && !seen && !rejoin && !hash.startsWith('#map=') && !new URLSearchParams(search).has('server');

// ------------------------------------------------------------------ the frame
const WIDE = 2.39;
// Where the picture sits in a window: wide with black above and below, or the whole of an upright screen.
export function framed(w, h) {
  const a = w / h; let fw = w, fh = h; if (a > WIDE) fw = Math.round(h * WIDE); else if (a >= 1) fh = Math.min(h, Math.round(w / (a < 1.5 ? 1.85 : a < 2 ? WIDE : a)));
  return { x: (w - fw) >> 1, y: (h - fh) >> 1, w: fw, h: fh };
}

// ------------------------------------------------------------------ how much is drawn
// pixels: size of the picture before it is enlarged to the screen; air: steps through the smoke; blur: taps for the lens;
// puffs: clouds of smoke at once; mirror: steps along a reflection in standing water, 0 for none; sharp: how much the print is sharpened
export const STEPS = [
  { name: 'full', pixels: 1.9e6, msaa: 4, shadow: 4096, taps: 20, look: 12, air: 36, airAt: 2, ao: true, blur: 44, lamps: 8, fine: 1, puffs: 12, mirror: 30, sharp: 0.55 },
  { name: 'good', pixels: 1.0e6, msaa: 4, shadow: 2048, taps: 12, look: 8, air: 24, airAt: 2, ao: true, blur: 28, lamps: 6, fine: 0.8, puffs: 10, mirror: 22, sharp: 0.5 },
  { name: 'light', pixels: 0.56e6, msaa: 2, shadow: 2048, taps: 8, look: 0, air: 16, airAt: 3, ao: false, blur: 16, lamps: 4, fine: 0.5, puffs: 6, mirror: 14, sharp: 0.4 },
  { name: 'thin', pixels: 0.30e6, msaa: 0, shadow: 1024, taps: 4, look: 0, air: 10, airAt: 4, ao: false, blur: 8, lamps: 3, fine: 0.34, puffs: 4, mirror: 0, sharp: 0.3 },
];
// The step to go on with when pictures take `ms`. A screen that only shows 30 a second (a phone saving power) is given
// its own rate as `rate`, so that it is not taken for a slow one.
export const pace = (step, ms, rate = 16.7) => { const slow = Math.max(21, rate * 1.35); return Math.min(STEPS.length - 1, step + (ms > slow ? 1 : 0) + (ms > Math.max(70, rate * 2.5) ? 1 : 0) + (ms > 200 ? 1 : 0)); };

// Can the film begin? needs: how many models each shot still waits for; each: seconds one takes at the present rate.
export const canStart = (needs, each) => { let sum = 0; return needs.every((n, i) => { sum += n; return !n || sum * each * 1.6 < CUTS[i].at; }); };
// The film's clock: runs with the screen and leans towards the sound, or jumps to it when it has fallen well behind.
export const follow = (t, dt, sound) => { const next = t + dt; if (sound === null) return next; const off = sound - next; return Math.max(t, Math.abs(off) > 0.12 ? sound : next + off * 0.08); };

// The battle the title screen shows after the film: always the same one, so the clay can sit in open country in the middle of it.
export const FILM_BOARD = { seed: 'film', at: [29, -31.5] };
