// Out-of-match screens: title, single-player setup, load game, settings, multiplayer lobby shell.
import { MAP_SIZES, MAP_TYPES, DIFFICULTY, PERSONALITIES, NATION_COLORS } from '../config.js';
import { icon } from './icons.js';
import { listSaves, deleteSave, exportSave, importSave } from '../client/save.js';
import { profile, rankOf, unlocked, unlockRank } from '../client/profile.js';

const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
// The colours rivals get, in order: every nation colour but the player's.
export const rivalColors = mine => NATION_COLORS.map((_, c) => c).filter(c => c > 0 && c !== mine);

const seg = (name, opts, cur) => `<div class="seg" data-seg="${name}">${opts.map(([v, label, extra = '', locked = '']) => `<button class="${v === cur ? 'on' : ''}" data-v="${v}" ${locked ? `aria-disabled="true" data-title="Locked" data-tip="${esc(locked)}"` : extra ? `data-title="${esc(label)}" data-tip="${esc(extra)}"` : ''}>${esc(label)}${locked ? ' ' + icon('close', 12) : ''}</button>`).join('')}</div>`;

export class Screens {
  constructor(root, app) { this.root = root; this.app = app; this.setup = { size: 'medium', type: 'continent', rivals: 3, difficulty: 'normal', victory: 'conquest', color: 1, personalities: Array(7).fill('random'), seed: '' }; }
  clear() { this.root.innerHTML = ''; this.root.className = ''; }
  show(html, cls = '') { this.root.className = 'screen ' + cls; this.root.innerHTML = html; this.bind(); }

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
      const s = e.target.closest('[data-seg] button');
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
    this.show(`
      <div class="title-card">
        <div class="logo"><span>WAR</span><span>BOX</span></div>
        <div class="tagline">A war of nations fought in a toy box.<br>Swords to tanks in fifteen minutes.</div>
        <div class="menu">
          <button class="btn gold big" data-go="setup">${icon('flag', 22)} Single player</button>
          <button class="btn big" data-go="mp">${icon('people', 22)} Multiplayer</button>
          <button class="btn" data-go="tutorial">${icon('star', 20)} Tutorial <small>5 minutes</small></button>
          <button class="btn" data-go="load" ${hasSave ? '' : 'aria-disabled="true" data-title="No saves yet" data-tip="Your games are saved automatically every minute and when you choose Save in the pause menu."'}>${icon('map', 20)} Load game</button>
          <button class="btn" data-go="settings">${icon('sound', 20)} Settings</button>
        </div>
        <div class="rank" data-title="Commander rank" data-tip="You earn rank by playing matches; winning earns more. Ranks unlock new map types and larger maps. Nothing you unlock makes an army stronger.">${icon('crown', 18)} Rank ${rank.level} <span class="xpbar"><i style="width:${rank.frac * 100}%"></i></span> <small>${p.wins} wins · ${p.matches} matches</small></div>
      </div>
      <div class="credit">Warbox 2 · made with care · every battle is simulated toy by toy</div>`, 'title');
  }

  renderSetup() {
    const s = this.setup, p = profile();
    const typeOpts = Object.entries(MAP_TYPES).map(([k, t]) => [k, t.label, t.desc, unlocked(p, 'map:' + k) ? '' : `Reach rank ${unlockRank('map:' + k)} to unlock.`]);
    const persOpts = [['random', 'Random'], ...Object.entries(PERSONALITIES).map(([k, v]) => [k, v.label, v.blurb])];
    const maxRivals = MAP_SIZES[s.size].rivals, cols = rivalColors(s.color), rivals = [];
    s.rivals = Math.min(s.rivals, maxRivals);
    for (let i = 0; i < s.rivals; i++) rivals.push(`<div class="rival"><span class="sw" style="--c:${NATION_COLORS[cols[i]].base}"></span>${seg('p' + i, persOpts, s.personalities[i] || 'random')}</div>`);
    const sizeTip = k => `${MAP_SIZES[k].regions} regions, up to ${MAP_SIZES[k].rivals + 1} nations.`;
    this.show(`
      <div class="card setup">
        <h2>${icon('flag', 26)} New game</h2>
        <div class="grid2">
          <label>Map size</label>${seg('size', [['small', 'Small', sizeTip('small') + ' Quick and close.'], ['medium', 'Medium', sizeTip('medium')], ['large', 'Large', sizeTip('large') + ' Room for a world war.', unlocked(p, 'size:large') ? '' : `Reach rank ${unlockRank('size:large')} to unlock.`]], s.size)}
          <label>Map type</label>${seg('type', typeOpts, s.type)}
          <label>Rivals</label>${seg('rivals', Array.from({ length: maxRivals }, (_, i) => [i + 1, String(i + 1)]), s.rivals)}
          <label>Difficulty</label>${seg('difficulty', Object.entries(DIFFICULTY).map(([k, d]) => [k, d.label, k === 'easy' ? 'Slower, gentler rivals. Good for learning.' : k === 'hard' ? 'Faster, richer rivals that counter your army.' : 'A fair fight.']), s.difficulty)}
          <label>Goal</label>${seg('victory', [['conquest', 'Conquest', 'Take every rival capital (or hold 65% of the map for 45 s).'], ['domination', 'Domination', 'Hold 65% of the map for 45 seconds.'], ['endless', 'Endless', 'No victory screen: keep building and fighting as long as you like.']], s.victory)}
          <label>Your colour</label><div class="seg colors" data-seg="color">${NATION_COLORS.slice(1).map((_, k) => k + 1).map(c => `<button class="${c === s.color ? 'on' : ''}" data-v="${c}"><span class="sw" style="--c:${NATION_COLORS[c].base}"></span>${NATION_COLORS[c].name}</button>`).join('')}</div>
        </div>
        <div class="sub">Rival personalities</div>${rivals.join('')}
        <div class="row end">
          <input id="seed" placeholder="World seed (optional)" value="${esc(s.seed)}" maxlength="24" aria-label="World seed">
          <button class="btn" data-go="title">Back</button>
          <button class="btn gold big" data-go="start">${icon('play', 20)} Start</button>
        </div>
      </div>`, 'dim');
    const seed = this.root.querySelector('#seed'); seed.oninput = () => { this.setup.seed = seed.value.replace(/[^\w -]/g, ''); };
  }

  load(inMatch = false) {
    const saves = listSaves();
    const rows = saves.map(s => {
      const label = s.slot === 'auto' ? 'Autosave' : 'Slot ' + s.slot.slice(4);
      if (s.empty) return `<div class="slot empty"><b>${label}</b><small>Empty</small>${inMatch && s.slot !== 'auto' ? `<button class="btn sm gold" data-go="saveSlot" data-slot="${s.slot}">Save here</button>` : ''}</div>`;
      if (s.broken) return `<div class="slot"><b>${label}</b><small>Unreadable save</small><button class="btn sm" data-go="delSave" data-slot="${s.slot}">Delete</button></div>`;
      const m = s.meta;
      return `<div class="slot"><b>${label}</b><small>${esc(m.nation)} · ${esc(m.age)} Age · ${esc(m.regions)} regions · ${esc(m.time)} · ${esc(new Date(m.saved).toLocaleString())}</small>
        <span class="acts">${inMatch && s.slot !== 'auto' ? `<button class="btn sm gold" data-go="saveSlot" data-slot="${s.slot}">Overwrite</button>` : ''}<button class="btn sm ${inMatch ? '' : 'gold'}" data-go="loadSlot" data-slot="${s.slot}">Load</button><button class="btn sm" data-go="exportSave" data-slot="${s.slot}" data-title="Export" data-tip="Download this save as a file.">Export</button><button class="btn sm" data-go="delSave" data-slot="${s.slot}">Delete</button></span></div>`;
    }).join('');
    this.show(`<div class="card setup"><h2>${icon('map', 26)} ${inMatch ? 'Save or load' : 'Load game'}</h2>${rows}
      <div class="row end"><label class="btn file">Import file<input type="file" accept=".json,application/json" id="impFile" hidden></label><button class="btn" data-go="${inMatch ? 'resumeMatch' : 'title'}">Back</button></div></div>`, 'dim');
    const f = this.root.querySelector('#impFile');
    f.onchange = async () => { try { await importSave(f.files[0]); this.load(inMatch); } catch (e) { alert(e.message); } };
  }

  settings(st) {
    this.show(`<div class="card setup"><h2>${icon('sound', 26)} Settings</h2>
      <div class="grid2">
        <label>Music</label><input type="range" min="0" max="100" value="${Math.round(st.music * 100)}" id="sMusic">
        <label>Effects</label><input type="range" min="0" max="100" value="${Math.round(st.sfx * 100)}" id="sSfx">
        <label>Screen shake</label>${seg('shake', [['on', 'On'], ['off', 'Off']], st.shake ? 'on' : 'off')}
      </div>
      <div class="row end"><button class="btn gold" data-go="title">Done</button></div></div>`, 'dim');
    const m = this.root.querySelector('#sMusic'), f = this.root.querySelector('#sSfx');
    m.oninput = () => this.app.setSetting('music', m.value / 100);
    f.oninput = () => this.app.setSetting('sfx', f.value / 100);
    this.root.querySelector('[data-seg="shake"]').onclick = e => { const b = e.target.closest('button'); if (b) { this.app.setSetting('shake', b.dataset.v === 'on'); this.settings(this.app.settings); } };
  }
}

