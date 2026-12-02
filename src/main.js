// Boot: stage 1 starts straight into a field battle.
import { createBattle } from './sim/sim.js';
import { LocalSession } from './client/session.js';
import { Game } from './client/game.js';
import { Audio } from './audio/audio.js';

const canvas = document.getElementById('board');
const hud = document.getElementById('hud');
const audio = new Audio();
let game = null;

function startBattle(seed) {
  if (game) game.stop();
  const state = createBattle({ seed });
  const session = new LocalSession(state, 1);
  game = new Game({ canvas, hudRoot: hud, session, colorOf: state.nations.map(n => n.color), audio, onExit: () => startBattle(String(Math.random()).slice(2, 8)), options: { overview: true } });
  game.start();
  window.__game = game;
}
startBattle(new URLSearchParams(location.search).get('seed') || 'alpha');
