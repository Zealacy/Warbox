// The style test: one unit (the Industrial Age line soldier) and one patch of a real map, drawn as photographed toys.
// The match, the camera, the clicks and the orders are the game's own. Not linked from the game.
import { blankState } from '../sim/state.js';
import { addNation, setWar } from '../sim/world.js';
import { spawnSquad, rebuildIndex } from '../sim/units.js';
import { LocalSession } from '../client/session.js';
import { Game } from '../client/game.js';
import { Input } from '../client/input.js';
import { ToyRenderer, QUALITY } from './toyrenderer.js';

const OWN = [[18, 0], [19, 0], [17, 1], [12, 1], [15, 1]];   // region, side
const $ = id => document.getElementById(id), ask = new URLSearchParams(location.search);

// what: 'march' two squads a side; 'fight' the same with muskets, ordered to attack; 'teams' one squad of every nation;
// 'crowd' 1,200 soldiers, about as many as one view of the busiest match holds
function patch(what) {
  const guns = what === 'fight' ? 'ranged' : 'line', many = what === 'teams' || what === 'crowd', N = [];
  const st = blankState({ seed: 'styletest', mode: 'battle', map: { seed: 'toy48', size: 'small', type: 'continent', symmetry: 'rot180', players: 2 }, settings: { victory: 'battle' } });
  for (let c = 1; c <= (many ? 8 : 2); c++) { const n = addNation(st, { name: 'Nation ' + c, color: c, team: c, human: c === 1 }); n.age = 2; N.push(n.id); }
  if (what === 'teams') N.forEach((n, i) => spawnSquad(st, n, 'line', 30.4 + (i % 4) * 3.7, 28.4 + Math.floor(i / 4) * 3.8, { fx: 0, fy: 1 }));
  else if (what === 'crowd') {
    const land = []; for (let y = 19; y < 36; y += 2.4) for (let x = 24; x < 53; x += 2.9) { const t = st.map.tiles[Math.floor(y) * st.map.w + Math.floor(x)]; if (t > 2 && t < 6) land.push([x, y]); }
    for (let k = 0; k < 100; k++) { const [x, y] = land[k % land.length]; spawnSquad(st, N[k % 8], 'line', x + (k >= land.length ? 1.2 : 0), y + (k >= land.length ? 1 : 0), { fx: k & 1 ? 1 : -1, fy: 0.3 }); }
  } else {
    setWar(st, N[0], N[1], true);
    for (const [r, n] of OWN) st.regions[r].owner = N[n]; st.terrVer++;
    spawnSquad(st, N[0], 'line', 40.4, 28.2, { fx: -0.98, fy: 0.2 }); spawnSquad(st, N[0], guns, 40.8, 32.0, { fx: -0.98, fy: 0.2 });
    spawnSquad(st, N[1], 'line', 31.6, 28.0, { fx: 0.98, fy: 0.2 }); spawnSquad(st, N[1], guns, 31.2, 31.8, { fx: 0.98, fy: 0.2 });
    for (const q of st.squads) if (q.n === N[1]) q.order = { ...q.order, kind: 'hold' };
  }
  rebuildIndex(st); return st;
}

class Test extends Game {
  constructor(state, renderer) {
    super({ canvas: $('over'), session: new LocalSession(state, 1), colorOf: [0, 1, 2, 3, 4, 5, 6, 7, 8], options: { attract: true, overview: true } });
    this.attract = false; this.drift = null; this.renderer = renderer; renderer.setMap(state.map, this.colorOf); this.input = new Input($('over'), this);
  }
}

const VIEWS = { 'Game view': [38, 29.5, 1.05], 'Closest zoom': [40.5, 30.6, 2.6], 'Macro': [39.4, 31.9, 7] };
const SCENES = { 'March': 'march', 'Fight': 'fight', '8 nations': 'teams', '1,200 soldiers': 'crowd' };
function start() {
  const r = new ToyRenderer($('view'), $('over'), ask.get('q') || 'high'), bar = $('bar'); let game = null, frames = 0, since = performance.now(), now = 'march';
  const look = v => { r.cam.zoom = v[2] * (innerWidth < 700 ? 0.8 : 1); r.centerOn(v[0], v[1]); }, fps = document.createElement('span'); fps.id = 'fps';
  const play = what => {
    now = what; if (game) game.stop(); game = window.game = new Test(patch(what), r); look(what === 'teams' ? [36, 30.2, 1.9] : VIEWS['Game view']);
    if (what === 'fight') game.send({ type: 'order', squads: game.state.squads.filter(q => q.n === 1).map(q => q.id), x: 32, y: 30, mode: 'attack' });
    game.onFrame = () => { frames++; const t = performance.now(); if (t - since > 1000) { fps.textContent = `${Math.round(frames * 1000 / (t - since))} fps`; frames = 0; since = t; } };
    if (!ask.has('still')) game.start();
  };
  const group = (names, pick, on) => { const box = document.createElement('div'), all = Object.keys(names).map(k => { const b = document.createElement('button'); b.textContent = k; b.onclick = () => { pick(names[k]); mark(); }; box.append(b); return [names[k], b]; }), mark = () => { if (on) for (const [v, b] of all) b.classList.toggle('on', on() === v); }; mark(); bar.append(box); };
  play(ask.get('scene') || 'march');
  group(VIEWS, look); group(SCENES, play, () => now); group(Object.fromEntries(Object.keys(QUALITY).map(k => [k[0].toUpperCase() + k.slice(1), k])), k => r.setQuality(k), () => r.quality); bar.append(fps);
  $('wait').remove(); if (ask.has('still')) bar.remove();
}
requestAnimationFrame(() => setTimeout(() => { try { start(); } catch (e) { $('wait').textContent = e.message; throw e; } }, 30));
