// The app: title screen with a live AI battle behind it, setup, matches, saves, settings.
import { createMatch, step } from './sim/sim.js';
import { setWar } from './sim/world.js';
import { spawnSquad, rebuildIndex } from './sim/units.js';
import { LocalSession } from './client/session.js';
import { Game } from './client/game.js';
import { Audio } from './audio/audio.js';
import { Screens, OWN, rivalColors } from './ui/screens.js';
import { saveTo, loadFrom, deleteSave, exportSave } from './client/save.js';
import { award, looksOf } from './client/profile.js';
import { setLooks } from './render/palette.js';
import { PERSONALITIES, TICK_RATE } from './config.js';
import { decodeMap } from './sim/mapcode.js';
import { makePaper } from './ui/paper.js';
import { loadMap } from './client/maps.js';

const NAMES = ['Valdoria', 'Kesh', 'Orrin', 'Talmark', 'Brenna', 'Ulvan', 'Corvane', 'Dresh', 'Hallow', 'Mirren', 'Sarn', 'Tovak', 'Esk', 'Lornhold'];

class App {
  constructor() {
    makePaper();
    this.canvas = document.getElementById('board');
    this.hud = document.getElementById('hud');
    this.screens = new Screens(document.getElementById('screens'), this);
    this.settings = loadSettings();
    this.audio = new Audio(this.settings);
    this.game = null; this.editor = null;
    this.autosaveAt = 0;
    window.addEventListener('pointerdown', () => this.audio.unlock(), { once: false });
    window.addEventListener('keydown', () => this.audio.unlock());
    this.showTitle();
    window.addEventListener('hashchange', () => this.openLink()); this.openLink();
  }

  // A shared map arrives in the address (#map=…). During a match or in the editor it waits for the title screen.
  openLink() {
    if (location.hash.startsWith('#map=')) { this.linked = location.hash.slice(5); history.replaceState(null, '', location.pathname + location.search); }
    if (!this.linked || !this.game || !this.game.attract) return;
    const text = this.linked; this.linked = ''; import('./ui/share.js').then(m => m.openImport(this, text));
  }

  // the toy-box looks go into the palette before a board is painted; changing one repaints the board behind Settings
  applyLooks() {
    const looks = looksOf(this.settings); setLooks(looks);
    const g = this.game; if (!g) return looks;
    const r = g.renderer, cam = { ...r.cam };
    r.bannerShape = looks.banner; r.setMap(g.state.map, g.colorOf); Object.assign(r.cam, cam);
    return looks;
  }

  setSetting(k, v) { this.settings[k] = v; try { localStorage.setItem('warbox2-settings', JSON.stringify(this.settings)); } catch (e) { /* ignore */ } this.audio.apply(this.settings); }

  stopGame() { if (this.editor) this.editor.close(); if (this.game) { this.game.stop(); this.game = null; } this.hud.innerHTML = ''; }

  run(state, me, opts = {}) {
    this.stopGame();
    const session = opts.session || new LocalSession(state, me);
    const looks = looksOf(this.settings); setLooks(looks);
    this.game = new Game({ canvas: this.canvas, hudRoot: opts.attract ? null : this.hud, session, colorOf: state.nations.map(n => n.color), audio: this.audio,
      onExit: kind => this.onExit(kind), options: { ...opts, shake: this.settings.shake, graphics: this.settings.graphics, looks } });
    this.game.onFrame = () => this.everyFrame();
    this.game.start();
    window.__game = this.game; // for automated browser checks; every client already sees the whole match
    if (!opts.attract) { this.screens.clear(); this.audio.music('match'); }
  }

  everyFrame() {
    const g = this.game; if (!g || g.options.attract) return;
    const st = g.state;
    if (st.mode === 'sp' && !g.options.test && !st.over && performance.now() > this.autosaveAt) { this.autosaveAt = performance.now() + 60000; if (st.tick > TICK_RATE * 20) saveTo('auto', st, g.me); }
    if (st.over && !g.awarded && st.mode !== 'battle') {
      g.awarded = true;
      const N = st.nations[g.me];
      if (N && st.mode !== 'tutorial' && !st.mapOpts.custom) g.reward = award({ won: st.winner === N.team, minutes: st.tick / TICK_RATE / 60, difficulty: (this.lastSetup && this.lastSetup.difficulty) || 'normal' });
    }
  }

  // behind Settings the title battle stops wandering and shows the whole box, so a new chest or rug can be seen
  showWholeBox() { const g = this.game; if (g && g.attract) { g.drift = null; g.renderer.fitCamera(); } }

  // The battle behind the menus, unless it is already going.
  showBattle() {
    if (this.game && this.game.attract) return;
    this.stopGame(); this.editor = null;
    this.run(attractWorld(), -1, { attract: true });
    this.audio.music('title');
  }
  showTitle() { this.stopGame(); this.showBattle(); this.screens.title(); this.openLink(); }

  go(action, data = {}) {
    switch (action) {
      case 'title': this.showTitle(); break;
      case 'setup': this.screens.setup.back = 'title'; this.screens.renderSetup(); break;
      case 'start': { const s = this.screens.setup; if (s.type.startsWith(OWN)) this.startCustom(loadMap(s.type.slice(OWN.length)).code, s.seat); else this.startSingle(s); break; }
      case 'tutorial': import('./ui/tutorial.js').then(m => m.startTutorial(this)); break;
      case 'mp': import('./net/lobby.js').then(m => m.openLobby(this)); break;
      case 'maps': import('./ui/maps.js').then(m => m.openMaps(this)); break;
      case 'load': this.screens.load(false); break;
      case 'settings': this.screens.settings(this.settings); this.showWholeBox(); break;
      case 'loadSlot': {
        try { const { state, me } = loadFrom(data.slot); this.lastSetup = setupOf(state, me); this.run(state, me); }
        catch (e) { alert('Could not load: ' + e.message); }
        break;
      }
      case 'saveSlot': { const g = this.game; const err = saveTo(data.slot, g.state, g.me); if (err) alert(err); this.screens.load(true); break; }
      case 'delSave': deleteSave(data.slot); this.screens.load(!!(this.game && !this.game.options.attract)); break;
      case 'exportSave': exportSave(data.slot); break;
      case 'resumeMatch': this.screens.clear(); if (this.game) { this.game.session.paused = false; this.game.hud.pauseChanged(); } break;
    }
  }

  startSingle(setup) {
    this.lastSetup = { ...setup };
    const seed = setup.seed || String(Math.floor(Math.random() * 1e9));
    const pool = Object.keys(PERSONALITIES);
    const names = NAMES.slice().sort(() => Math.random() - 0.5);
    const players = [{ name: names[0], human: true, color: setup.color, team: 1 }];
    const colors = rivalColors(setup.color);
    for (let i = 0; i < setup.rivals; i++) {
      let p = setup.personalities[i];
      if (!p || p === 'random') p = pool[Math.floor(Math.random() * pool.length)];
      players.push({ name: names[i + 1], color: colors[i], team: i + 2, ai: { personality: p, difficulty: setup.difficulty } });
    }
    const st = createMatch({ seed, mode: 'sp', size: setup.size, type: setup.type, players, victory: setup.victory });
    this.autosaveAt = performance.now() + 60000;
    this.run(st, 1);
  }

  // A match on a custom map: the player takes one nation, and the map says how the others play. `test` comes from the editor and goes back there.
  startCustom(code, seat, test = false) {
    this.lastSetup = { custom: code, seat, test };
    const m = decodeMap(code), names = NAMES.slice().sort(() => Math.random() - 0.5);
    const players = m.nations.map((N, k) => ({ name: names[k], color: N.color, team: k + 1, ...(k + 1 === seat ? { human: true } : { ai: { personality: N.who, difficulty: N.hard } }) }));
    this.autosaveAt = performance.now() + 60000;
    this.run(createMatch({ seed: String(Math.floor(Math.random() * 1e9)), mode: 'sp', custom: code, players }), seat, { test });
  }

  onExit(kind) {
    if (kind === 'menu') { if (this.game && this.game.options.test) { this.stopGame(); this.screens.clear(); this.audio.music('title'); this.editor.open(); } else this.showTitle(); }
    else if (kind === 'rematch') {
      if (this.game && this.game.session.online) this.game.session.rematch();
      else if (this.lastSetup && this.lastSetup.custom) this.startCustom(this.lastSetup.custom, this.lastSetup.seat, this.lastSetup.test);
      else if (this.lastSetup) this.startSingle({ ...this.lastSetup, seed: '' });
      else this.showTitle();
    } else if (kind === 'save' || kind === 'load') { if (this.game) { this.game.session.paused = true; this.game.hud.closeModal(); } this.screens.load(true); }
  }
}

// What New game would have to say to get a loaded match again, for Play again at its end.
function setupOf(st, me) {
  const o = st.mapOpts, rivals = st.nations.filter(N => N.id > 0 && N.id !== me);
  if (o.custom) return { custom: o.custom, seat: me };
  return { size: o.size, type: o.type, rivals: rivals.length, personalities: rivals.map(N => N.ai ? N.ai.personality : 'random'), difficulty: rivals[0]?.ai?.difficulty || 'normal', victory: st.settings.victory, color: st.nations[me].color, seed: '' };
}

// A small four-nation war for the title screen: everyone already at war, armies on the march.
function attractWorld() {
  const pers = ['warlord', 'opportunist', 'architect', 'merchant'];
  const st = createMatch({ seed: 'title-' + Math.floor(Math.random() * 1e6), mode: 'sp', size: 'small', type: 'continent',
    players: pers.map((p, i) => ({ name: NAMES[i], color: i + 1, team: i + 1, ai: { personality: p, difficulty: 'hard' } })), victory: 'endless', totalWar: false });
  for (const A of st.nations) for (const B of st.nations) if (A.id > 0 && B.id > A.id) { setWar(st, A.id, B.id, true); A.rel[B.id] = B.rel[A.id] = 'war'; }
  for (const N of st.nations) {
    if (N.id === 0) continue;
    N.res.gold += 600; N.res.wood += 300; N.res.food += 300;
    const M = st.map.regions[N.capital];
    ['line', 'shock', 'ranged', 'line'].forEach((r, k) => spawnSquad(st, N.id, r, M.cx + (k - 1.5) * 2, M.cy + 2.5, { home: N.capital }));
  }
  rebuildIndex(st);
  for (let i = 0; i < 40 * TICK_RATE; i++) step(st, null);
  return st;
}

function loadSettings() {
  const d = { music: 0.5, sfx: 0.8, shake: true, graphics: 'auto' };
  try { return { ...d, ...JSON.parse(localStorage.getItem('warbox2-settings') || '{}') }; } catch (e) { return d; }
}

window.__app = new App(); // for automated browser checks
