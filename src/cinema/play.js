// Runs the opening film over the title screen: the wall switch, the dark, the film, and the way back to the title.
// The title's battle stands still while it plays; the game's own loop calls frame().
import { CUTS, HITS, LENGTH, STEPS, canStart, follow, framed, markSeen, pace, shotAt } from './cuts.js';
import { SHOTS, calm, gate, title } from './shots.js';
import { Film } from './film.js';
import { askTitle, boardOf, boardReady, origin } from './board.js';
import { Score } from './score.js';

const { min, max, exp } = Math, SE = Math.sin(47 * Math.PI / 180), clamp = v => max(0, min(1, v)), smooth = v => { const t = clamp(v); return t * t * (3 - 2 * t); }, middle = a => [...a].sort((x, y) => x - y)[a.length >> 1];
const FIRST = ['KIT', 'shade', 'air', 'ao', 'aoBlur', 'mix', 'move', 'focus', 'blur', 'fill', 'down', 'up', 'streak', 'print'];   // what the wall switch needs
const STEP_FOR = { high: 0, medium: 1, low: 2 };

export class Player {
  constructor(app, { replay = false } = {}) {
    this.app = app; this.game = app.game; this.toy = app.game.renderer; this.replay = replay; this.phase = 'load'; this.age = 0; this.T = 0; this.gaps = []; this.rate = 16.7; this.needs = CUTS.map(() => 1e3); this.looked = -1; this.costs = new Map(); this.made0 = this.toy.store.puts || 0; this.fixed = false;
    calm.k = !app.settings.shake ? 0 : matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.15 : 1; Object.assign(gate, { lever: 0, light: 1, t: 0 });
    this.cam = new Film(this.toy); this.cam.origin = origin; this.cam.board = boardOf(this.toy, this.game.state); this.step = STEP_FOR[this.toy.quality] ?? 1; this.toy.store.crowd(8);
    const box = this.box = document.createElement('div'); box.className = 'film-ui'; box.innerHTML = '<button class="btn gold film-go" type="button" hidden>Turn off the light</button><button class="film-skip" type="button">Skip</button>'; document.body.append(box);
    this.go = box.querySelector('.film-go'); this.go.onclick = e => { e.stopPropagation(); this.flip(); }; box.querySelector('.film-skip').onclick = e => { e.stopPropagation(); this.skip(); }; box.onclick = () => { if (this.phase === 'gate') this.flip(); };
    this.key = e => { if (e.key === 'Escape' || (this.phase !== 'gate' && (e.key === ' ' || e.key === 'Enter'))) { e.preventDefault(); e.stopPropagation(); this.skip(); } }; window.addEventListener('keydown', this.key, true);
    this.hidden = () => { if (this.score) this.score.pause(document.hidden); }; document.addEventListener('visibilitychange', this.hidden);
    app.audio.hush(); this.game.film = this; this.fit();
  }

  // ------------------------------------------------------------------ the picture's size
  // Where the title's camera will be when the game takes over: the last shot of the film ends on the same view.
  aim() { const { toy } = this, c = toy.cam; toy.centerOn(origin[0] - (innerWidth > innerHeight ? 0.10 * toy.w / toy.ppt : 0), -origin[1] * SE); Object.assign(title, { x: c.x - origin[0], y: -c.y / SE - origin[1], wide: toy.w / toy.ppt }); }
  // The last shot is drawn for the whole window, with the bars painted over it, so that they can open.
  fit() {
    const w = innerWidth, h = innerHeight, k = min(devicePixelRatio || 1, this.step > 1 ? 1.5 : 2), W = Math.round(w * k), H = Math.round(h * k), f = framed(W, H), whole = this.phase === 'roll' && shotAt(this.T).n === 13; this.bars = whole ? f.y : 0; this.aim(); this.cam.size(W, H, whole ? { x: 0, y: 0, w: W, h: H } : f, this.step);
    this.box.style.setProperty('--bar', Math.round(f.y / k) + 'px'); this.box.style.setProperty('--side', Math.round(f.x / k) + 'px');
  }

  // ------------------------------------------------------------------ getting ready, a little at a time
  // ask for the models again now and then (the store forgets old wishes) and count what each shot still waits for
  look() {
    if (this.age - this.looked < 0.25) return; this.looked = this.age; const n = this.phase === 'roll' ? shotAt(this.T).n : 0, asked = new Set();
    CUTS.forEach((c, i) => { this.needs[i] = c.n < n ? 0 : this.cam.fetch(SHOTS[c.n], 9e4 - 1e3 * (c.n - n), asked); }); if (n < 13 && !boardReady(this.toy)) this.needs[9]++; if (n < 9 && !this.ready) this.ready = askTitle(this.toy, this.game.state);
    const made = (this.toy.store.puts || 0) - this.made0; this.each = made > 3 ? this.age / made : 0.4;
  }
  // one job for this picture: finish a program, or play a shot once where nobody sees it, which also tells how fast this machine is
  prepare() {
    if (!this.cam.warm()) return; const wait = this.cam.unfinished(); if (wait) { this.cam.prog(wait); return; }
    const c = CUTS.find((q, i) => !this.costs.has(q.n) && !this.needs[i]); if (!c) return; const shot = SHOTS[c.n], gl = this.toy.gl, px = new Uint8Array(4); if (shot.origin && !boardReady(this.toy)) return;
    let ms = 0; for (let k = 0; k < 2; k++) { const t = performance.now(); this.cam.picture(shot, shot.d * 0.6, 1 / 60, { show: false }); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms = performance.now() - t; }
    this.costs.set(c.n, ms); this.lighter(ms * 1.15);
  }
  // go on with a lighter picture, once the programs for it are there
  lighter(ms) { if (this.fixed) return; const next = max(this.wish ?? 0, pace(this.step, ms, this.rate)); if (next <= this.step) return; this.wish = next; if (this.phase === 'roll' && !this.cam.warm(undefined, STEPS[next])) return; this.step = next; this.costs.clear(); this.gaps.length = 0; this.fit(); this.cam.warm(); }
  get prepared() { return canStart(this.needs, this.each) && this.cam.warm() && !this.cam.unfinished() && CUTS.every((c, i) => this.costs.has(c.n) || this.needs[i]); }

  // ------------------------------------------------------------------ one picture
  frame(ms) {
    const dt = min(ms, 100) / 1000; this.age += dt; this.clock = (this.clock || 0) + dt; this.toy.time += dt; this.toy.store.tend(this.toy.time, 12);
    if (this.toy.lost) { this.close(); return; }
    try { if (this.phase !== 'roll') this.fit(); this[this.phase](dt, ms); if (this.leaving) this.close(this.leaving); } catch (e) { console.error(e); this.close(); }
  }
  to(phase) { this.phase = phase; this.clock = 0; this.gaps.length = 0; }
  wall(dt, fade) { gate.t += dt; this.cam.picture(SHOTS[0], 0, dt, { time: gate.t, fade }); }

  load(dt, ms) {
    this.gaps.push(ms); const wall = this.cam.fetch(SHOTS[0], 2e5); if (this.age > 12) { markSeen(); this.close(); return; }
    if (wall || !this.toy.store.ready || !this.cam.warm(FIRST)) return; const next = this.cam.unfinished(FIRST); if (next) { this.cam.prog(next); return; }
    if (this.gaps.length > 8) this.rate = max(8, middle(this.gaps)); this.wall(0, 0); if (!this.probed) { this.probed = true; return; }
    const t = performance.now(), px = new Uint8Array(4), gl = this.toy.gl; this.wall(0, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const cost = performance.now() - t, was = this.step; this.lighter(cost * 1.3); if (this.step !== was) { this.probed = false; return; }
    if (cost > 140 && !this.replay) { markSeen(); this.close(); return; }   // too slow even for the lightest picture
    document.body.classList.add('film-on'); this.to('gate'); if (!this.replay) { this.go.hidden = false; this.go.focus({ preventScroll: true }); }
  }
  gate(dt) { this.look(); this.wall(dt, smooth(this.clock / 0.8)); if (this.clock > 0.9) this.prepare(); if (this.replay && this.clock > 1.5) this.flip(); }
  flip() {
    if (this.phase !== 'gate') return; markSeen(); this.go.hidden = true; this.to('dark'); this.app.audio.unlock(); this.score = new Score(this.app.audio); this.score.flip();
  }
  dark(dt) {
    const t = this.clock; gate.lever = clamp(t / 0.09) ** 2; gate.light = t < 0.06 ? 1 : exp(-(t - 0.06) * 13); this.look(); if (this.out === undefined && t > 0.6) this.prepare();
    if (this.out === undefined && t > 2.0 && (this.prepared || t > 25)) this.out = t; const left = this.out === undefined ? 1 : 1 - (t - this.out) / 0.6; this.wall(dt, smooth(left)); this.score.waiting(); if (left <= 0) { this.score.start(); this.T = 0; this.n = 0; this.to('roll'); }
  }
  roll(dt, ms) {
    const sound = this.score.time(), before = this.T; if (sound !== null && sound < 0) return; this.T = follow(this.T, dt, sound); this.score.tend(this.T); if (this.T >= LENGTH) { this.T = LENGTH - 0.001; this.leaving = this.leaving || 1.3; }
    const c = shotAt(this.T); if (c.n !== this.n) { if (this.gaps.length > 5) this.lighter(middle(this.gaps)); this.n = c.n; this.gaps.length = 0; this.fit(); } else { this.gaps.push(ms); if (this.gaps.length === 8 && middle(this.gaps) > 150) this.lighter(middle(this.gaps)); }
    this.look(); if (this.T >= HITS.title && !this.titled) { this.titled = true; document.body.classList.add('film-title'); }
    this.cam.picture(SHOTS[c.n], c.u, this.T - before, { time: this.T, bars: this.bars * (1 - smooth((this.T - HITS.title + 1.2) / 1.4)) });
  }

  // ------------------------------------------------------------------ and back to the title
  skip() { markSeen(); if (this.phase === 'load') this.close(); else this.leaving = 0.45; }   // the last picture has to be kept in the same breath as it is drawn
  close(fade = 0.45) {
    if (this.over) return; this.over = true; const { app, game, toy } = this, body = document.body, view = toy.view; let last = null;
    if (this.phase !== 'load' && !toy.lost) { last = document.createElement('canvas'); last.className = 'film-last'; last.width = view.width; last.height = view.height; last.getContext('2d').drawImage(view, 0, 0); body.append(last); }
    window.removeEventListener('keydown', this.key, true); document.removeEventListener('visibilitychange', this.hidden); this.box.remove(); body.classList.remove('film', 'film-on'); setTimeout(() => body.classList.remove('film-title'), 2500);
    if (this.score) this.score.stop(this.titled ? 6 : 0.4); game.film = null; if (!toy.lost) { this.cam.end(); toy.store.forget('film.'); } toy.size = '';
    if (game.drift && !toy.lost) { this.aim(); toy.fade = 1; game.drift = { x: toy.cam.x, y: toy.cam.y, t: 9000 }; } if (game.running) app.audio.music('title', this.titled ? 1.2 : 0.1);
    if (last) { last.style.transitionDuration = fade + 's'; requestAnimationFrame(() => requestAnimationFrame(() => { last.style.opacity = 0; })); setTimeout(() => last.remove(), fade * 1000 + 400); }
  }
}
