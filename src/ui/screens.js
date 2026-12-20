// Out-of-match screens: title, single-player setup, load game, settings, multiplayer lobby shell.
import { MAP_SIZES, MAP_TYPES, DIFFICULTY, PERSONALITIES, NATION_COLORS } from '../config.js';
import { icon } from './icons.js';
import { listSaves, deleteSave, exportSave, importSave } from '../client/save.js';
import { profile, rankOf, unlocked, unlockRank, UNLOCK_NAMES, LOOK_CHOICES, looksOf } from '../client/profile.js';
import { wearColour } from './theme.js';
import { blockLogo } from './logo.js';
import { nextSplash, splashSize } from './splash.js';
import { LOOKS } from '../render/palette.js';

const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
// The colours rivals get, in order: every nation colour but the player's.
export const rivalColors = mine => NATION_COLORS.map((_, c) => c).filter(c => c > 0 && c !== mine);

// opts: [value, label, tooltip, locked message, picture (HTML put before the label)]
const seg = (name, opts, cur) => `<div class="seg" data-seg="${name}">${opts.map(([v, label, extra = '', locked = '', pic = '']) => `<button class="${v === cur ? 'on' : ''}" data-v="${v}" ${locked ? `aria-disabled="true" data-title="Locked" data-tip="${esc(locked)}"` : extra ? `data-title="${esc(label)}" data-tip="${esc(extra)}"` : ''}>${pic}${esc(label)}${locked ? ' ' + icon('close', 12) : ''}</button>`).join('')}</div>`;

// A small picture of each toy-box look for its button: the chest's wood, the rug's cloth, the banner's cut.
const FLAGS = { swallow: 'M4 2h13l-4 4.5 4 4.5H4z', pennant: 'M4 2l14 4.5L4 11z', square: 'M4 2h12v9H4z' };
function lookPic(kind, v) {
  if (kind === 'chest') return `<span class="sw" style="--c:${LOOKS.chest[v].rim};border-color:${LOOKS.chest[v].wallShade}"></span>`;
  if (kind === 'rug') return `<span class="sw" style="--c:${LOOKS.rug[v]}"></span>`;
  return `<svg class="flag" viewBox="0 0 20 16" aria-hidden="true"><path d="M3 1v14" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/><path d="${FLAGS[v]}" fill="var(--me)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
}

// Little painted previews of each map type for the setup screen.
function mapArt(k) {
  const sea = '<rect width="120" height="68" fill="#47a2e0"/>', dark = '#3e9a46', edge = '#231d2e';
  const defs = '';
  const hill = (x, y) => `<path d="M${x - 6} ${y}q6 -7 12 0z" fill="#b9cf8a" stroke="${edge}" stroke-width=".7"/>`;
  const tree = (x, y) => `<circle cx="${x}" cy="${y}" r="2.4" fill="${dark}" stroke="${edge}" stroke-width=".6"/>`;
  const mtn = (x, y, s = 1) => `<path d="M${x - 7 * s} ${y}l${7 * s} ${-11 * s}l${7 * s} ${11 * s}z" fill="#bfc4cf" stroke="${edge}" stroke-width=".8"/><path d="M${x} ${y - 11 * s}l${7 * s} ${11 * s}h${-5 * s}z" fill="#8f96a3"/><path d="M${x - 2.6 * s} ${y - 7 * s}l${2.6 * s} ${-4 * s}l${2.6 * s} ${4 * s}z" fill="#fff"/>`;
  const shapes = {
    continent: `<path d="M14 22c10-14 34-12 48-14s34 2 44 12 4 22-6 32-36 12-52 10-30-2-36-14 -4-18 2-26z" fill="#93c070" stroke="${edge}" stroke-width="1.1"/>${hill(36, 38)}${hill(78, 30)}${tree(52, 46)}${tree(57, 44)}${tree(90, 44)}${mtn(64, 34, .8)}`,
    highlands: `<path d="M8 16c14-10 40-8 56-10s40 0 48 10 2 34-8 42-40 6-58 6-34-2-38-14 -6-24 0-34z" fill="#93c070" stroke="${edge}" stroke-width="1.1"/>${mtn(30, 34)}${mtn(44, 30, 1.2)}${mtn(60, 40)}${mtn(78, 30, 1.1)}${mtn(92, 44, .9)}${tree(22, 50)}${tree(72, 52)}`,
    rivers: `<path d="M8 14c16-8 44-8 60-8s38 2 44 12 2 32-6 40-38 8-56 8-36-2-40-14-8-28-2-38z" fill="#93c070" stroke="${edge}" stroke-width="1.1"/><path d="M40 6c-6 14 8 22 0 34s4 18-2 28M82 6c6 12-8 20 0 32s-4 20 2 30" stroke="#4f86b3" stroke-width="5" fill="none"/><path d="M40 6c-6 14 8 22 0 34s4 18-2 28M82 6c6 12-8 20 0 32s-4 20 2 30" stroke="#9cc6e3" stroke-width="1.4" fill="none"/>${hill(20, 36)}${hill(100, 30)}${tree(62, 24)}${tree(60, 46)}`,
    islands: `<path d="M10 20c6-10 22-10 28-2s2 20-6 22-24 0-22-20z" fill="#93c070" stroke="${edge}" stroke-width="1"/><path d="M50 10c10-6 22-2 24 8s-6 16-16 14-14-14-8-22z" fill="#93c070" stroke="${edge}" stroke-width="1"/><path d="M84 30c8-8 24-4 26 6s-8 18-18 16-14-14-8-22z" fill="#93c070" stroke="${edge}" stroke-width="1"/><path d="M40 46c8-6 18-2 18 6s-10 12-16 8-6-10-2-14z" fill="#93c070" stroke="${edge}" stroke-width="1"/>${tree(24, 30)}${tree(62, 20)}${hill(96, 40)}<path d="M70 44l6 -4 4 4z" fill="#fff" stroke="${edge}" stroke-width=".8"/>`,
  };
  return `<svg class="mapart" viewBox="0 0 120 68" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${defs}${sea}<g fill="none" stroke="#ffffff" stroke-opacity=".35" stroke-width="1"><path d="M6 60q4-3 8 0M100 10q4-3 8 0M96 62q4-3 8 0"/></g>${shapes[k] || ''}</svg>`;
}

const LOOK_LABELS = { chest: 'Chest', rug: 'Rug', banner: 'Your banners' };

// The next rank that unlocks something, and what it unlocks, for the title and settings screens.
function nextUnlock(p, level) {
  const keys = Object.keys(UNLOCK_NAMES).filter(k => !unlocked(p, k) && unlockRank(k) > level);
  if (!keys.length) return null;
  const rank = Math.min(...keys.map(unlockRank)), names = keys.filter(k => unlockRank(k) === rank).map(k => UNLOCK_NAMES[k]);
  return { rank, names: names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0] };
}

export class Screens {
  constructor(root, app) { this.root = root; this.app = app; this.setup = { size: 'medium', type: 'continent', rivals: 3, difficulty: 'normal', victory: 'conquest', color: 1, personalities: Array(7).fill('random'), seed: '' }; }
  clear() { this.stopSplash(); const t = document.getElementById('sTip'); if (t) t.classList.remove('on'); this.root.innerHTML = ''; this.root.className = ''; document.body.classList.remove('screen-open'); }
  show(html, cls = '') {
    this.stopSplash();
    const t = document.getElementById('sTip'); if (t) t.classList.remove('on');
    const g = this.app.game, inMatch = g && !g.options.attract && g.me > 0;   // over a match: that match's colour, else the one picked in setup
    wearColour(inMatch ? g.colorOf[g.me] : this.setup.color);
    document.body.classList.add('screen-open');
    this.root.className = 'screen ' + cls; this.root.innerHTML = html; this.bind();
  }

  bind() {
    const tip = document.getElementById('sTip') || Object.assign(document.body.appendChild(document.createElement('div')), { id: 'sTip', className: 'tip' });
    this.root.onpointerover = e => {
      const el = e.target.closest('[data-tip]'); if (!el) return;
      tip.innerHTML = `<b>${el.getAttribute('data-title') || ''}</b>${el.getAttribute('data-tip')}`; tip.classList.add('on');
      const r = el.getBoundingClientRect(), tr = tip.getBoundingClientRect();
      tip.style.left = Math.max(8, Math.min(innerWidth - tr.width - 8, r.left + r.width / 2 - tr.width / 2)) + 'px'; tip.style.top = Math.max(8, r.top - tr.height - 10) + 'px';
    };
    this.root.onpointerout = e => { if (e.target.closest('[data-tip]')) tip.classList.remove('on'); };
    this.root.onclick = e => {
      const s = e.target.closest('[data-seg] button, [data-seg] .mapcard');
      if (s) { if (s.getAttribute('aria-disabled') === 'true') { this.app.audio.ui('deny'); return; } const name = s.parentElement.dataset.seg; this.setup[name] = isNaN(+s.dataset.v) ? s.dataset.v : +s.dataset.v; this.app.audio.ui('tap'); this.renderSetup(); return; }
      const b = e.target.closest('[data-go]'); if (!b) return;
      tip.classList.remove('on');
      if (b.getAttribute('aria-disabled') === 'true') { this.app.audio.ui('deny'); return; }
      this.app.audio.ui('click');
      this.app.go(b.dataset.go, b.dataset);
    };
  }

  title() {
    const p = profile(), rank = rankOf(p.xp);
    const hasSave = listSaves().some(s => !s.empty && !s.broken);
    const next = nextUnlock(p, rank.level);
    this.show(`
      <div class="title-card">
        <div class="brand">
          <h1 class="logo" aria-label="Warbox">${blockLogo('WARBOX')}</h1>
          <button class="splash" type="button" aria-live="polite" aria-label="Show another line"></button>
        </div>
        <div class="menu">
          <button class="btn gold" data-go="setup">Single player</button>
          <button class="btn" data-go="mp">Multiplayer</button>
          <button class="btn" data-go="tutorial">Tutorial <small>5 min</small></button>
          <button class="btn" data-go="load" ${hasSave ? '' : 'aria-disabled="true" data-title="No saves yet" data-tip="Your games are saved automatically every minute and when you choose Save in the pause menu."'}>Load game${hasSave ? '' : ' <small>No saves yet</small>'}</button>
          <button class="btn" data-go="settings">Settings</button>
        </div>
        <div class="rank-wrap"><div class="card rank" data-title="Commander rank" data-tip="You earn rank by playing matches; winning earns more. Ranks unlock new map types and larger maps. Nothing you unlock makes an army stronger.">
          <b>${icon('crown', 18)} Rank ${rank.level}</b><span class="xpbar"><i style="width:${rank.frac * 100}%"></i></span>
          <span>${p.wins} ${p.wins === 1 ? 'win' : 'wins'} from ${p.matches} ${p.matches === 1 ? 'match' : 'matches'}.${next ? ` Rank ${next.rank} unlocks ${next.names}.` : ''}</span></div></div>
      </div>`, 'title');
    // the splash line: a new one every nine seconds, or straight away when clicked
    const el = this.root.querySelector('.splash');
    const put = fresh => { const t = nextSplash(); el.style.setProperty('--fs', splashSize(t) + 'px'); el.innerHTML = `<span>${esc(t)}</span>`; el.classList.toggle('fresh', fresh); };
    put(false);
    el.onclick = e => { e.stopPropagation(); this.app.audio.ui('tap'); put(true); clearInterval(this.splashTimer); this.splashTimer = setInterval(() => put(true), 9000); };
    this.splashTimer = setInterval(() => put(true), 9000);
  }
  stopSplash() { clearInterval(this.splashTimer); this.splashTimer = 0; }

  renderSetup() {
    const s = this.setup, p = profile();
    const persOpts = [['random', 'Random'], ...Object.entries(PERSONALITIES).map(([k, v]) => [k, v.label, v.blurb])];
    const maxRivals = MAP_SIZES[s.size].rivals, cols = rivalColors(s.color), rivals = [];
    s.rivals = Math.min(s.rivals, maxRivals);
    for (let i = 0; i < s.rivals; i++) rivals.push(`<div class="rival"><span class="sw" style="--c:${NATION_COLORS[cols[i]].base}"></span>${seg('p' + i, persOpts, s.personalities[i] || 'random')}</div>`);
    const sizeTip = k => `${MAP_SIZES[k].regions} regions, up to ${MAP_SIZES[k].rivals + 1} nations.`;
    // the battlefield: one painted card per map type
    const maps = Object.entries(MAP_TYPES).map(([k, t]) => {
      const lock = unlocked(p, 'map:' + k) ? '' : `Reach rank ${unlockRank('map:' + k)} to unlock.`;
      return `<button class="mapcard ${k === s.type ? 'on' : ''}" data-v="${k}" ${lock ? `aria-disabled="true" data-title="Locked" data-tip="${esc(lock)}"` : `data-title="${esc(t.label)}" data-tip="${esc(t.desc)}"`}>
        ${mapArt(k)}<b>${esc(t.label)}</b>${lock ? `<span class="lock">Unlocks at rank ${unlockRank('map:' + k)}</span>` : ''}</button>`;
    }).join('');
    const dots = Array.from({ length: s.rivals }, (_, i) => `<span class="sw" style="--c:${NATION_COLORS[cols[i]].base}"></span>`).join('');
    this.show(`
      <div class="card setup">
        <div class="setup-h"><h2>New game</h2><span class="you"><span class="sw" style="--c:${NATION_COLORS[s.color].base}"></span>You play ${NATION_COLORS[s.color].name}</span></div>
        <div class="sub">Battlefield</div>
        <div class="maps" data-seg="type">${maps}</div>
        <div class="trio">
          <div><div class="sub">Map size</div>${seg('size', [['small', 'Small', sizeTip('small') + ' Quick and close.'], ['medium', 'Medium', sizeTip('medium')], ['large', 'Large', sizeTip('large') + ' Room for a world war.', unlocked(p, 'size:large') ? '' : `Reach rank ${unlockRank('size:large')} to unlock.`]], s.size)}</div>
          <div><div class="sub">Rivals</div><div class="stepper" data-seg="rivals"><button data-v="${Math.max(1, s.rivals - 1)}" ${s.rivals <= 1 ? 'aria-disabled="true"' : ''} aria-label="Fewer rivals">−</button><b>${s.rivals}</b><span class="dots">${dots}</span><button data-v="${Math.min(maxRivals, s.rivals + 1)}" ${s.rivals >= maxRivals ? 'aria-disabled="true"' : ''} aria-label="More rivals">+</button></div></div>
          <div><div class="sub">Difficulty</div>${seg('difficulty', Object.entries(DIFFICULTY).map(([k, d]) => [k, d.label, k === 'easy' ? 'Slower, gentler rivals. Good for learning.' : k === 'hard' ? 'Faster, richer rivals that counter your army.' : 'A fair fight.']), s.difficulty)}</div>
        </div>
        <details class="more" ${this.moreOpen ? 'open' : ''}><summary>More options <small>Goal, colour, rival personalities and world seed</small></summary>
          <div class="grid2">
            <label>Goal</label>${seg('victory', [['conquest', 'Conquest', 'Take every rival capital (or hold 65% of the map for 45 s).'], ['domination', 'Domination', 'Hold 65% of the map for 45 seconds.'], ['endless', 'Endless', 'No victory screen: keep building and fighting as long as you like.']], s.victory)}
            <label>Your colour</label><div class="seg colors" data-seg="color">${NATION_COLORS.slice(1).map((_, k) => k + 1).map(c => `<button class="${c === s.color ? 'on' : ''}" data-v="${c}" data-title="${NATION_COLORS[c].name}" data-tip="Play as ${NATION_COLORS[c].name}." aria-label="${NATION_COLORS[c].name}"><span class="sw" style="--c:${NATION_COLORS[c].base}"></span></button>`).join('')}</div>
            <label>World seed</label><input id="seed" placeholder="Random" value="${esc(s.seed)}" maxlength="24" aria-label="World seed">
          </div>
          <div class="sub">Rival personalities</div>${rivals.join('')}
        </details>
        <div class="row end">
          <button class="btn" data-go="title">Back</button>
          <button class="btn gold big" data-go="start">Start battle</button>
        </div>
      </div>`, 'dim');
    const seed = this.root.querySelector('#seed'); seed.oninput = () => { this.setup.seed = seed.value.replace(/[^\w -]/g, ''); };
    const more = this.root.querySelector('.more'); more.ontoggle = () => { this.moreOpen = more.open; };
  }

  load(inMatch = false) {
    const saves = listSaves();
    const rows = saves.map(s => {
      const label = s.slot === 'auto' ? 'Autosave' : 'Slot ' + s.slot.slice(4);
      if (s.empty) return `<div class="slot empty"><b>${label}</b><small>Empty</small>${inMatch && s.slot !== 'auto' ? `<button class="btn sm" data-go="saveSlot" data-slot="${s.slot}">Save here</button>` : ''}</div>`;
      if (s.broken) return `<div class="slot"><b>${label}</b><small>Unreadable save</small><button class="btn sm" data-go="delSave" data-slot="${s.slot}">Delete</button></div>`;
      const m = s.meta;
      return `<div class="slot"><b>${label}</b><small>${esc(m.nation)} in the ${esc(m.age)} Age with ${esc(m.regions)} ${+m.regions === 1 ? 'region' : 'regions'} after ${esc(m.time)}. Saved ${esc(new Date(m.saved).toLocaleString())}.</small>
        <span class="acts">${inMatch && s.slot !== 'auto' ? `<button class="btn sm" data-go="saveSlot" data-slot="${s.slot}">Overwrite</button>` : ''}<button class="btn sm ${inMatch ? '' : 'gold'}" data-go="loadSlot" data-slot="${s.slot}">Load</button><button class="btn sm" data-go="exportSave" data-slot="${s.slot}" data-title="Export" data-tip="Download this save as a file.">Export</button><button class="btn sm" data-go="delSave" data-slot="${s.slot}">Delete</button></span></div>`;
    }).join('');
    this.show(`<div class="card setup"><h2>${inMatch ? 'Save or load' : 'Load game'}</h2>${rows}
      <div class="row end"><button class="btn" data-go="${inMatch ? 'resumeMatch' : 'title'}">Back</button><label class="btn file">Import file<input type="file" accept=".json,application/json" id="impFile" hidden></label></div></div>`, 'dim');
    const f = this.root.querySelector('#impFile');
    f.onchange = async () => { try { await importSave(f.files[0]); this.load(inMatch); } catch (e) { alert(e.message); } };
  }

  settings(st) {
    const p = profile(), rank = rankOf(p.xp).level, looks = looksOf(st, p), next = nextUnlock(p, rank);
    this.show(`<div class="card setup"><h2>Settings</h2>
      <div class="grid2">
        <label>Music</label><input type="range" min="0" max="100" value="${Math.round(st.music * 100)}" id="sMusic">
        <label>Effects</label><input type="range" min="0" max="100" value="${Math.round(st.sfx * 100)}" id="sSfx">
        <label>Screen shake</label>${seg('shake', [['on', 'On'], ['off', 'Off']], st.shake ? 'on' : 'off')}
      </div>
      <div class="sub">Toy box</div>
      <div class="grid2">${Object.entries(LOOK_LABELS).map(([kind, label]) => `<label>${label}</label>${seg(kind, LOOK_CHOICES[kind].map(([v, name]) =>
        [v, name, '', unlocked(p, kind + ':' + v) ? '' : `Reach rank ${unlockRank(kind + ':' + v)} to unlock.`, lookPic(kind, v)]), looks[kind])}`).join('')}
      </div>
      ${next ? `<p class="lead">You are rank ${rank}. Rank ${next.rank} unlocks ${next.names}.</p>` : ''}
      <div class="row end"><button class="btn gold" data-go="title">Done</button></div></div>`, 'dim');
    const m = this.root.querySelector('#sMusic'), f = this.root.querySelector('#sSfx');
    m.oninput = () => this.app.setSetting('music', m.value / 100);
    f.oninput = () => this.app.setSetting('sfx', f.value / 100);
    // these options are settings, not match setup: stop the click before the screen's setup handler sees it
    this.root.querySelector('[data-seg="shake"]').onclick = e => { e.stopPropagation(); const b = e.target.closest('button'); if (b) { this.app.audio.ui('click'); this.app.setSetting('shake', b.dataset.v === 'on'); this.settings(this.app.settings); } };
    for (const kind of Object.keys(LOOK_LABELS)) this.root.querySelector(`[data-seg="${kind}"]`).onclick = e => {
      e.stopPropagation();
      const b = e.target.closest('button'); if (!b) return;
      if (b.getAttribute('aria-disabled') === 'true') { this.app.audio.ui('deny'); return; }
      this.app.audio.ui('click'); this.app.setSetting(kind, b.dataset.v); this.app.applyLooks(); this.settings(this.app.settings);
    };
  }
}

