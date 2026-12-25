// The opening film on paper: when it plays, where the cuts and the big hits fall, how it is framed and how light it can get.
// Nothing here draws or makes a sound; the picture (shots.js) and the score (score.js) both read their times from this file.
export const BEAT = 0.5;   // 120 to the minute: every cut lands on a beat

const LENGTHS = [6, 4, 4, 3, 4, 3, 4, 3, 5, 2, 6, 6, 6];
export const NAMES = ['The flare', 'The line', 'Him', 'Over the top', 'The charge', 'The tank', 'Overhead', 'The guns', 'The hit', 'Click', 'Pulling back', 'The table', 'The last word'];
let t = 0;
export const CUTS = LENGTHS.map((d, i) => { const c = { n: i + 1, name: NAMES[i], at: t, d }; t += d; return c; });
export const LENGTH = t, LAMP_ON = CUTS[9].at;
export const ACTS = { night: [1, 2, 3, 4, 5, 6, 7, 8, 9], lamp: [10, 11, 12, 13] };
// What picture and sound must agree on, in seconds from the first frame
export const HITS = {
  flare: 1, whistle: 13.5, burst: [18.5, 20], slam: 22.5, tankGun: 23.5, planes: [24.5, 25.5, 26.5], guns: [28, 29, 30], shell: CUTS[8].at, slow: 32,
  steps: [32.8, 33.7, 34.5, 35.2], lamp: LAMP_ON, drop: 37, wobble: 50.5, tip: 51.5, bomb: 26.4, lightning: 45, thunder: 45.75, tik: 52, title: 54,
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
// pixels: size of the picture before it is enlarged to the screen; air: steps through the smoke; blur: taps for the lens
export const STEPS = [
  { name: 'full', pixels: 1.9e6, msaa: 4, shadow: 4096, taps: 20, look: 12, air: 36, airAt: 2, ao: true, blur: 44, lamps: 8, fine: 1 },
  { name: 'good', pixels: 1.0e6, msaa: 4, shadow: 2048, taps: 12, look: 8, air: 24, airAt: 2, ao: true, blur: 28, lamps: 6, fine: 0.8 },
  { name: 'light', pixels: 0.56e6, msaa: 2, shadow: 2048, taps: 8, look: 0, air: 16, airAt: 3, ao: false, blur: 16, lamps: 4, fine: 0.5 },
  { name: 'thin', pixels: 0.30e6, msaa: 0, shadow: 1024, taps: 4, look: 0, air: 10, airAt: 4, ao: false, blur: 8, lamps: 3, fine: 0.34 },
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
