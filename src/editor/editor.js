// The map maker's editor: brushes, towns and mirror mode over the same board a match is played on. It draws with the
// match renderer and shows the first moment of a match on the map, so what you paint is what you play.
import { makeRenderer, tooSlow } from '../render3d/look.js';
import { paintBoard, TILE, MARGIN } from '../render/terrain.js';
import { drawTown } from '../render/towns.js';
import { INK } from '../render/palette.js';
import { T, MAP_SIZES, NATION_COLORS } from '../config.js';
import { blankMap, buildMap } from '../sim/custommap.js';
import { previewMatch } from '../sim/sim.js';
import { mapProblems } from '../sim/mapcheck.js';
import { encodeMap, townName } from '../sim/mapcode.js';
import { storeMap, sizeLabel } from '../client/maps.js';
import { openRules } from '../ui/rules.js';
import { openShare } from '../ui/share.js';
import { icon } from '../ui/icons.js';
import { Draft, BRUSHES, SIZES, RIVERS } from './draft.js';

const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const TOOLS = [['move', 'Move'], ['land', 'Land'], ['sea', 'Sea'], ['hills', 'Hills'], ['mountain', 'Mountain'], ['forest', 'Forest'], ['river', 'River'], ['town', 'Town'], ['capital', 'Capital'], ['camp', 'Bandits']];
const FILL = 'fill';
const NEAR = 1.7;             // tiles from a town that still count as pointing at it
const FLAT = { [T.WATER]: '#6cc4ee', [T.SAND]: '#f0d58f', [T.PLAINS]: '#8fd067', [T.FOREST]: '#62ad4e', [T.HILLS]: '#b7c66a', [T.MOUNTAIN]: '#a7ae8a' };

// Where each tool's photograph is taken on the staged board, and how many tiles across.
const SPOTS = { land: [7, 6, 4.4], sea: [19, 6.5, 5], hills: [31, 6, 5], mountain: [43, 6.2, 5.4], forest: [7, 18, 4.6], river: [19, 18, 4.6], town: [31, 18, 5.2], capital: [43, 18, 6], camp: [19, 30, 5] };
function stage() {
  const m = blankMap('small', null, T.PLAINS, 1), { w, h } = MAP_SIZES.small, patch = (k, t) => { const [cx, cy] = SPOTS[k]; for (let y = Math.floor(cy - 5); y < cy + 5; y++) for (let x = Math.floor(cx - 6); x < cx + 6; x++) if (x > 0 && y > 0 && x < w - 1 && y < h - 1) m.tiles[y * w + x] = t; };
  for (const [k, t] of [['hills', T.HILLS], ['mountain', T.MOUNTAIN], ['forest', T.FOREST]]) patch(k, t);
  const [sx, sy] = SPOTS.sea, [rx, ry] = SPOTS.river; for (let y = 1; y < 12; y++) for (let x = sx - 6; x < sx + 6; x++) { const d = (x - sx) + (y - sy) * 0.9; if (d > 0.2) m.tiles[y * w + x] = T.WATER; else if (d > -1) m.tiles[y * w + x] = T.SAND; }
  for (let x = rx - 6; x < rx + 6; x++) for (const y of new Set([Math.round(ry - 0.5 + Math.sin(x * 0.9) * 0.9), Math.round(ry - 0.5 + Math.sin((x + 1) * 0.9) * 0.9)])) m.tiles[y * w + x] = T.WATER;
  const town = (k, more) => ({ i: Math.floor(SPOTS[k][1]) * w + Math.floor(SPOTS[k][0]), cap: 0, camp: false, archers: false, rich: false, slots: 1, res: '', nm: 7, ...more });
  m.towns = [town('town'), town('capital', { cap: 1 }), town('camp', { camp: true })]; const map = buildMap(m); return { map, state: previewMatch(map), colours: [0, 1], kept: null };
}

export class Editor {
  constructor(app, id, m) {
    this.app = app; this.id = id; this.draft = new Draft(m);
    this.tool = 'land'; this.size = { brush: 5, river: 1, town: 1 }; this.nation = 1; this.sel = -1;
    this.pointers = new Map(); this.keys = new Set(); this.hot = null; this.stroke = null; this.cost = 0; this.on = false;
    this.problems = []; this.listOpen = false; this.hold = false;   // hold: the rules are open over the board
  }

  // ------------------------------------------------ opening and closing
  open() {
    this.on = true; this.canvas = this.app.canvas; this.root = this.app.hud;
    this.r = makeRenderer(this.canvas, this.app.settings.graphics); this.sprites = this.r.towns; this.stage = null; this.shots = 0;
    this.ui = { selected: new Set(), region: -1, hoverRegion: -1, box: null, marker: null };
    this.build(); this.layout();
    this.map = buildMap(this.draft.snapshot()); this.state = previewMatch(this.map); this.colours = this.state.nations.map(N => N.color);
    this.r.setMap(this.map, this.colours); this.shown = this.draft.version; this.checked = -1;
    if (this.cam) { Object.assign(this.r.cam, this.cam); this.r.clampCam(); }
    this.listen(); this.refreshUi(); this.last = performance.now();
    const loop = now => { if (!this.on) return; const dt = Math.max(0, Math.min(100, now - this.last)); this.last = now; this.frame(now, dt); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  // Leaves the board to something else. The map, its undo steps and the view stay for the next open().
  close() {
    if (!this.on) return;
    this.finish(); this.flush(); this.on = false; this.cam = { ...this.r.cam }; if (this.stage) { this.r.strike(this.stage); this.stage = null; }
    for (const f of this.off) f(); this.off = [];
    this.root.innerHTML = ''; this.canvas.style.cursor = '';
  }

  frame(now, dt) {
    if (this.r.lost || this.r.hopeless) { if (this.r.hopeless) tooSlow(); this.finish(); this.close(); this.open(); return; }
    const k = this.keys, sp = 0.7 * dt, dx = (k.has('arrowleft') || k.has('a') ? sp : 0) - (k.has('arrowright') || k.has('d') ? sp : 0), dy = (k.has('arrowup') || k.has('w') ? sp : 0) - (k.has('arrowdown') || k.has('s') ? sp : 0);
    if (dx || dy) this.r.pan(dx, dy);
    this.refresh(now);
    if (this.checked !== this.shown && !this.stroke && this.shown === this.draft.version) { this.checked = this.shown; this.problems = mapProblems(this.draft.m, this.map); this.problemList(); }
    const s = this.sel >= 0 ? this.map.regions.findIndex(R => R.town === this.sel) : -1; this.ui.region = s;
    this.r.render(this.state, 1, this.ui, dt / 1000);
    this.overlay(this.r.g);
    if (this.r.photo && this.todo.size && !this.stroke && now > this.shots) this.photograph(now);
  }

  // Brings the board up to date with the draft. On a big map this takes a moment, so while painting it waits its turn and
  // the fresh tiles show as flat colour until then.
  refresh(now) {
    if (this.draft.version === this.shown || (this.stroke && now - this.built < this.cost * 1.5)) return;
    const t0 = performance.now(); this.shown = this.draft.version;
    const map = buildMap(this.draft.snapshot()), state = previewMatch(map), colours = state.nations.map(N => N.color);
    this.r.changeMap(map, state, colours); this.map = map; this.state = state; this.colours = colours;
    this.built = performance.now(); this.cost = this.built - t0;
  }

  // ------------------------------------------------ the page
  build() {
    const toys = !!this.r.photo, pic = (k, c) => (toys ? '<img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==">' : `<img alt="" src="${this.picture(k, c)}">`); this.todo = new Set(toys ? Object.keys(SPOTS) : []);
    this.root.innerHTML = `<div class="ed" data-tool="${this.tool}">
      <div class="ed-top">
        <div class="card ed-name"><button class="btn icon sm" data-ed="back" aria-label="Back to my maps">${icon('back', 20)}</button><div><b></b><small></small></div></div>
        <div class="ed-group"><button class="btn icon" data-ed="undo" aria-label="Undo">${icon('undo', 22)}</button><button class="btn icon" data-ed="redo" aria-label="Redo">${icon('redo', 22)}</button></div>
        <div class="ed-group end"><button class="btn" data-ed="problems"></button><button class="btn" data-ed="rules">Rules</button><button class="btn" data-ed="share">Share</button><button class="btn gold" data-ed="test">Test</button></div>
      </div>
      <div class="card ed-list"></div>
      <div class="card ed-tools">
        <div class="ed-grid">${TOOLS.map(([k, label]) => `<button class="tool" data-ed="tool" data-v="${k}">${k === 'move' ? `<span class="pic">${icon('hand', 26)}</span>` : pic(k, 1)}<span>${label}</span></button>`).join('')}</div>
        <div class="ed-opts"></div>
        <div class="ed-mirror"><span>Mirror</span><div class="seg">${[['', 'Off'], ['rot180', '2 way'], ['mirror4', '4 way']].map(([v, label]) => `<button data-ed="mirror" data-v="${v}" aria-label="${v === '' ? 'Mirror off' : v === 'rot180' ? 'Two sides' : 'Four corners'}">${label}</button>`).join('')}</div></div>
      </div>
      <div class="card ctx ed-town"></div>
    </div>`;
    this.el = this.root.firstElementChild;
  }
  $(q) { return this.el.querySelector(q); }

  // The toy board's buttons are photographs of a little staged board, taken one a frame once its toys are made.
  photograph(now) {
    const S = this.stage || (this.stage = stage()), kind = [...this.todo][0], [x, y, wide] = SPOTS[kind], col = this.draft.m.nations[Math.min(this.nation, this.draft.m.nations.length) - 1].color;
    if (S.colours[1] !== col) { this.r.strike(S); S.colours = [0, col]; }
    const c = this.r.photo(S, x, y, wide, 128, 88); this.r.render(this.state, 1, this.ui, 0); this.overlay(this.r.g); if (!c) { this.shots = now + 250; return; }
    this.$(`[data-v=${kind}] img`).src = c.toDataURL('image/png'); this.todo.delete(kind);
  }
  // On the flat board a tool's button shows a bit of the real thing.
  picture(kind, colour) {
    const w = 15, h = 13, ground = BRUSHES[kind] === undefined || kind === 'river' || kind === 'sea' ? T.PLAINS : BRUSHES[kind], tiles = new Uint8Array(w * h).fill(ground);
    if (kind === 'sea') for (let i = 0; i < w * h; i++) if (i % w + Math.floor(i / w) > 11) tiles[i] = T.WATER;
    if (kind === 'river') for (let x = 0; x < w; x++) { const y = Math.round(6 + Math.sin(x * 0.9) * 0.9), y1 = Math.round(6 + Math.sin((x + 1) * 0.9) * 0.9); for (let k = Math.min(y, y1); k <= Math.max(y, y1); k++) tiles[k * w + x] = T.WATER; }
    const town = BRUSHES[kind] === undefined, M = { id: 1, cx: 7.5, cy: 6.9, camp: kind === 'camp', dock: -1 };
    const map = { w, h, seed: 'custom', tiles, region: new Int16Array(w * h).fill(-1), regions: town ? [{ ...M, type: '' }] : [] };
    const c = document.createElement('canvas'), k = kind === 'mountain' ? 1.05 : 1.25; c.width = 128; c.height = 88;
    const g = c.getContext('2d'), ox = (7.5 + MARGIN) * TILE - c.width / k / 2, oy = (6.5 + MARGIN) * TILE - c.height / k / 2;
    g.setTransform(k, 0, 0, k, -ox * k, -oy * k); paintBoard(g, map, ox, oy, ox + c.width / k, oy + c.height / k); g.setTransform(1, 0, 0, 1, 0, 0);
    if (town) drawTown(g, { colorOf: [0, colour], towns: this.sprites, dpr: 1, toScreen: (x, y) => [((x + MARGIN) * TILE - ox) * k, ((y + MARGIN) * TILE - oy) * k] }, { nations: [null, { age: 0 }] },
      { owner: kind === 'capital' ? 1 : 0, level: 1, camp: kind === 'camp', capital: kind === 'capital', buildings: [], hp: 1, mhp: 1 }, M, TILE * k, 0);
    return c.toDataURL();
  }

  refreshUi() {
    const d = this.draft, m = d.m, el = this.el; if (!this.on) return;
    if (this.sel >= 0 && !d.townAt(this.sel)) this.sel = -1;
    this.nation = Math.min(this.nation, m.nations.length);
    this.$('.ed-name b').textContent = m.name; this.$('.ed-name small').textContent = this.unsaved ? 'Not saved' : sizeLabel(m);
    el.dataset.tool = this.tool;
    this.$('[data-ed=undo]').setAttribute('aria-disabled', !d.past.length); this.$('[data-ed=redo]').setAttribute('aria-disabled', !d.future.length);
    for (const b of el.querySelectorAll('[data-ed=tool]')) { b.classList.toggle('on', b.dataset.v === this.tool); b.setAttribute('aria-pressed', b.dataset.v === this.tool); }
    for (const b of el.querySelectorAll('[data-ed=mirror]')) b.classList.toggle('on', b.dataset.v === (m.sym || ''));
    const cap = NATION_COLORS[m.nations[this.nation - 1].color].base;
    if (this.capPic !== cap) { this.capPic = cap; if (this.r.photo) { this.todo.add('capital'); this.shots = 0; } else this.$('[data-v=capital] img').src = this.picture('capital', m.nations[this.nation - 1].color); }
    this.$('.ed-opts').innerHTML = this.options(); this.townPanel();
    this.canvas.style.cursor = this.tool === 'move' ? 'grab' : 'crosshair';
  }
  kind() { return this.tool === 'river' ? 'river' : this.tool === 'town' ? 'town' : BRUSHES[this.tool] === undefined ? '' : 'brush'; }
  options() {
    const kind = this.kind(), m = this.draft.m, cur = this.size[kind];
    const dot = (v, d) => `<button class="${v === cur ? 'on' : ''}" data-ed="size" data-v="${v}" aria-label="${v} ${v === 1 ? 'tile' : 'tiles'} wide"><i style="--d:${d}px"></i></button>`;
    const fill = `<button class="${cur === FILL ? 'on' : ''}" data-ed="size" data-v="${FILL}" aria-label="Fill">${icon('bucket', 20)}</button>`;
    if (kind === 'brush') return `<div class="seg sizes">${SIZES.map((v, k) => dot(v, 5 + k * 4)).join('')}${fill}</div>`;
    if (kind === 'river') return `<div class="seg sizes">${RIVERS.map((v, k) => dot(v, 5 + k * 3)).join('')}</div>`;
    if (kind === 'town') return `<div class="seg sizes">${dot(1, 9)}${fill}</div>`;
    if (this.tool === 'capital') return `<div class="seg sizes nations">${m.nations.map((N, k) => `<button class="${k + 1 === this.nation ? 'on' : ''}" data-ed="nation" data-v="${k + 1}" aria-label="${NATION_COLORS[N.color].name}"><span class="sw ${this.draft.capitalOf(k + 1) ? '' : 'none'}" style="--c:${NATION_COLORS[N.color].base}"></span></button>`).join('')}</div>`;
    return '';
  }
  townPanel() {
    const p = this.$('.ed-town'), t = this.draft.townAt(this.sel), m = this.draft.m; p.classList.toggle('on', !!t); if (!t) { p.innerHTML = ''; return; }
    const R = this.map.regions.find(o => o.town === t.i), type = R ? R.type : 'food';
    const seg = (key, opts, cur) => `<div class="seg">${opts.map(([v, label, aria]) => `<button class="${v === cur ? 'on' : ''}" data-ed="town" data-k="${key}" data-v="${v}" ${aria ? `aria-label="${aria}"` : ''}>${label}</button>`).join('')}</div>`;
    const big = t.rich || t.slots === 3, camp = t.camp ? (big || t.archers ? 'big' : 'small') : '';
    p.innerHTML = `<div class="ctx-h"><b>${esc(townName(t.nm))}</b><button class="btn sm icon" data-ed="rename" aria-label="Another name">${icon('dice', 18)}</button><button class="btn sm close" data-ed="deselect" aria-label="Close">${icon('close', 16)}</button></div>
      <div class="ed-form">
        <span>Resource</span>${seg('res', [['', `Auto ${icon(type, 18)}`], ['food', icon('food', 20), 'Food'], ['wood', icon('wood', 20), 'Wood'], ['gold', icon('gold', 20), 'Gold']], t.res)}
        <span>Land</span>${seg('rich', [[false, 'Normal'], [true, `Rich ${icon('star', 14)}`]], t.rich)}
        <span>Building slots</span>${seg('slots', [[1, '1'], [2, '2'], [3, '3']], t.slots)}
        ${t.cap ? '' : `<span>Bandits</span>${seg('camp', big ? [['', 'None'], ['big', 'Camp']] : [['', 'None'], ['small', 'Small camp'], ['big', 'Big camp']], camp)}`}
        <span>Capital</span><div class="seg colors"><button class="${t.cap ? '' : 'on'}" data-ed="town" data-k="cap" data-v="0">None</button>${m.nations.map((N, k) => `<button class="${t.cap === k + 1 ? 'on' : ''}" data-ed="town" data-k="cap" data-v="${k + 1}" aria-label="${NATION_COLORS[N.color].name}"><span class="sw" style="--c:${NATION_COLORS[N.color].base}"></span></button>`).join('')}</div>
      </div>
      <div class="row"><button class="btn sm" data-ed="remove">Remove town</button></div>`;
  }
  problemList() {
    const list = this.problems, bad = list.filter(p => p.bad).length, b = this.$('[data-ed=problems]'), box = this.$('.ed-list');
    b.innerHTML = `${icon(list.length ? 'warn' : 'tick', 18)}<span>Problems</span>${list.length ? `<b class="count ${bad ? 'bad' : ''}">${list.length}</b>` : ''}`;
    b.setAttribute('aria-expanded', this.listOpen); this.$('[data-ed=test]').setAttribute('aria-disabled', bad > 0);
    box.classList.toggle('on', this.listOpen);
    box.innerHTML = list.length ? list.map((p, k) => `<button class="${p.bad ? 'bad' : ''}" data-ed="problem" data-v="${k}" ${p.i < 0 && !p.nation ? 'data-nowhere' : ''}>${icon('warn', 18)}<span>${esc(p.text)}</span></button>`).join('') : `<p>${icon('tick', 18)} Nothing to fix.</p>`;
  }
  // The board keeps clear of the trays: how much of the view they cover on each side.
  layout() {
    const tools = this.$('.ed-tools').getBoundingClientRect(), top = this.$('.ed-top').getBoundingClientRect().bottom, low = tools.width > innerWidth * 0.6;
    this.r.pad = { l: low ? 0 : tools.right, r: 0, t: top, b: low ? innerHeight - tools.top : 0 };
  }

  say(text) {
    clearTimeout(this.sayT); if (this.note) this.note.remove();
    this.note = this.el.appendChild(Object.assign(document.createElement('div'), { className: 'toast', textContent: text }));
    const n = this.note; this.sayT = setTimeout(() => n.remove(), 2600);
  }

  // ------------------------------------------------ actions
  // One finished change: a reason when it could not be done, else it is stored.
  act(f) { const why = this.draft.act(f); if (why && why !== 'gone') { this.say(why); this.app.audio.ui('deny'); } else this.changed(); this.refreshUi(); return !why; }
  changed() { clearTimeout(this.saveT); this.dirty = true; this.saveT = setTimeout(() => this.flush(), 300); }
  flush() {
    clearTimeout(this.saveT); if (!this.dirty) return;
    this.dirty = false; const why = storeMap(this.id, this.draft.m), was = this.unsaved; this.unsaved = why;
    if (why && why !== was && this.on) this.say(why);
    if (this.on && !!why !== !!was) this.refreshUi();
  }
  undo(redo) { this.finish(); if (redo ? this.draft.redo() : this.draft.undo()) { this.app.audio.ui('tap'); this.changed(); } else this.app.audio.ui('deny'); this.refreshUi(); }

  click(b) {
    const { ed, v, k } = b.dataset, d = this.draft; if (b.getAttribute('aria-disabled') === 'true') { this.app.audio.ui('deny'); if (ed === 'test') { this.showList(true); this.say('Fix the red problems first.'); } return; }
    if (ed === 'undo' || ed === 'redo') { this.undo(ed === 'redo'); return; }
    this.app.audio.ui('tap');
    switch (ed) {
      case 'back': this.app.go('maps'); break;
      case 'problems': this.showList(!this.listOpen); break;
      case 'problem': { const p = this.problems[+v]; if (p && p.i >= 0) { this.look(p.i); this.ping = { i: p.i, t: performance.now() }; } else if (p && p.nation) { this.setTool('capital'); this.nation = p.nation; this.refreshUi(); } if (this.narrow()) this.showList(false); break; }
      case 'rules': this.finish(); this.sel = -1; this.showList(false); this.refreshUi(); openRules(this); break;
      case 'share': this.finish(); this.flush(); this.sel = -1; this.showList(false); this.refreshUi(); this.hold = true; openShare(this.app, d.m, encodeMap(d.m), () => { this.app.screens.clear(); this.hold = false; }); break;
      case 'test': this.finish(); this.flush(); this.app.startCustom(encodeMap(d.m), 1, true); break;
      case 'tool': this.setTool(v); break;
      case 'size': this.size[this.kind()] = v === FILL ? FILL : +v; this.refreshUi(); break;
      case 'nation': this.nation = +v; this.refreshUi(); { const t = d.capitalOf(this.nation); if (t) this.look(t.i); } break;
      case 'mirror': if ((d.m.sym || '') !== v) { this.sel = -1; this.act(() => d.setMirror(v)); this.layout(); } break;
      case 'rename': this.act(() => d.renameTown(this.sel)); break;
      case 'deselect': this.sel = -1; this.refreshUi(); break;
      case 'remove': this.act(() => d.removeTown(this.sel)); break;
      case 'town': this.act(() => k === 'cap' ? (+v ? d.setCapital(this.sel, +v) : d.changeTown(this.sel, { cap: 0 })) : k === 'camp' ? d.changeTown(this.sel, { camp: !!v, archers: v === 'big' })
        : d.changeTown(this.sel, { [k]: k === 'rich' ? v === 'true' : k === 'slots' ? +v : v })); break;
    }
  }
  setTool(v) {
    this.finish(); this.tool = v; if (BRUSHES[v] !== undefined) this.sel = -1;
    if (v === 'capital') { const free = this.draft.m.nations.findIndex((_, k) => !this.draft.capitalOf(k + 1)); if (free >= 0) this.nation = free + 1; }
    this.refreshUi(); this.layout();
  }
  narrow() { return innerWidth <= 760; }
  showList(on) { this.listOpen = on; if (on && this.narrow()) { this.sel = -1; this.refreshUi(); } this.problemList(); }
  // Moves the view to a tile, close enough to see it.
  look(i) { const c = this.r.cam; c.zoom = Math.max(c.zoom, Math.min(1.1, c.zoom * 2.2)); this.r.centerOn(i % this.draft.w + 0.5 - (this.r.pad.l - this.r.pad.r) / 2 / this.r.ppt, Math.floor(i / this.draft.w) + 0.5 - (this.r.pad.t - this.r.pad.b) / 2 / this.r.ppt); }

  // ------------------------------------------------ mouse, touch and keys
  listen() {
    this.off = []; const on = (t, type, f, o) => { t.addEventListener(type, f, o); this.off.push(() => t.removeEventListener(type, f, o)); }, c = this.canvas;
    on(c, 'pointerdown', e => this.down(e)); on(window, 'pointermove', e => this.move(e)); on(window, 'pointerup', e => this.up(e)); on(window, 'pointercancel', e => this.up(e, true));
    on(c, 'pointerleave', () => { if (!this.pointers.size) this.hot = null; });
    on(c, 'wheel', e => { e.preventDefault(); this.r.zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
    on(c, 'contextmenu', e => e.preventDefault());
    on(this.el, 'click', e => { const b = e.target.closest('[data-ed]'); if (b) this.click(b); });
    on(window, 'resize', () => { this.r.resize(); this.layout(); this.r.clampCam(); });
    on(window, 'keydown', e => this.key(e)); on(window, 'keyup', e => this.keys.delete(e.key.toLowerCase())); on(window, 'blur', () => this.keys.clear());
    on(document, 'visibilitychange', () => { if (document.hidden) this.flush(); }); on(window, 'pagehide', () => this.flush());
  }
  pos(e) { const r = this.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  tile(x, y) { const [wx, wy] = this.r.toWorld(x, y); return { wx, wy, x: Math.max(0, Math.min(this.draft.w - 1, Math.floor(wx))), y: Math.max(0, Math.min(this.draft.h - 1, Math.floor(wy))), out: wx < 0 || wy < 0 || wx >= this.draft.w || wy >= this.draft.h }; }

  // One finger or the left button paints; two fingers, the right button or Space moves the view. A touch waits until it
  // moves or lifts before it paints, so the first finger of two leaves no mark.
  down(e) {
    this.canvas.setPointerCapture?.(e.pointerId); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    const [x, y] = this.pos(e); this.pointers.set(e.pointerId, { x, y });
    if (this.pointers.size === 2) {
      const s = this.stroke; if (s) { if (s.began && performance.now() - s.t < 350) this.draft.cancel(); this.finish(true); }
      const [a, b] = [...this.pointers.values()]; this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; return;
    }
    if (this.pointers.size > 2) return;
    const at = this.tile(x, y), s = this.stroke = { x, y, lx: x, ly: y, t: performance.now(), touch: e.pointerType === 'touch', tx: at.x, ty: at.y, moved: false };
    if (e.button !== 0 || this.keys.has(' ')) { s.mode = 'pan'; return; }
    if (BRUSHES[this.tool] !== undefined) { s.mode = 'paint'; if (!s.touch) this.begin(at); return; }
    const t = this.draft.townNear(at.wx, at.wy, NEAR);
    s.mode = t ? 'grab' : 'pan'; s.town = t ? t.i : -1; s.tap = true;
  }
  begin(at) {
    const s = this.stroke, size = this.size[this.kind()]; if (s.began) return; s.began = true;
    this.draft.begin();
    if (size === FILL) { if (!at.out) this.draft.fill(this.tool, at.y * this.draft.w + at.x); } else this.draft.paint(this.tool, s.tx, s.ty, s.tx, s.ty, size);
  }
  move(e) {
    const [x, y] = this.pos(e), at = this.tile(x, y), s = this.stroke;
    if (!this.pointers.has(e.pointerId)) { this.hot = e.target === this.canvas ? at : null; return; }
    this.pointers.set(e.pointerId, { x, y });
    if (this.pinch && this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      this.r.zoomAt(cx, cy, d / this.pinch.d); this.r.pan(cx - this.pinch.cx, cy - this.pinch.cy); this.pinch = { d, cx, cy }; return;
    }
    if (!s) return;
    if (!s.moved && Math.hypot(x - s.x, y - s.y) > (s.touch ? 8 : 4)) s.moved = true;
    this.hot = s.touch && s.mode !== 'paint' ? null : at;
    if (s.mode === 'pan') { if (s.moved) this.r.pan(x - s.lx, y - s.ly); }
    else if (s.mode === 'paint') {
      if (s.touch && !s.moved) return;
      this.begin(at);
      if (this.size[this.kind()] !== FILL && (at.x !== s.tx || at.y !== s.ty)) { this.draft.paint(this.tool, s.tx, s.ty, at.x, at.y, this.size[this.kind()]); s.tx = at.x; s.ty = at.y; }
    } else if (s.mode === 'grab' && s.moved) {
      if (!s.began) { s.began = true; this.draft.begin(); this.sel = -1; }
      const i = at.y * this.draft.w + at.x; s.why = this.draft.moveTown(s.town, i); if (!s.why) s.town = i;
    }
    s.lx = x; s.ly = y;
  }
  up(e, cancel) {
    if (!this.pointers.delete(e.pointerId)) return;
    if (this.pointers.size < 2) this.pinch = null;
    const s = this.stroke, [x, y] = this.pos(e); if (!s || this.pointers.size) return;
    if (cancel) { this.finish(); return; }
    if (s.mode === 'paint' && !s.began) this.begin(this.tile(x, y));
    if (s.touch) this.hot = null;
    if (s.mode === 'grab' && s.moved) { this.sel = s.town; if (s.why) { this.say(s.why); this.app.audio.ui('deny'); } }
    this.finish();
    if (s.tap && !s.moved) this.tap(this.tile(x, y), s.town);
  }
  // Ends the stroke in progress as one undo step.
  finish() {
    const s = this.stroke; this.stroke = null; if (!s || !s.began) { if (s) this.draft.cancel(); return; }
    if (this.draft.end()) { this.changed(); if (s.mode === 'grab') this.app.audio.ui('tap'); }
    this.refreshUi();
  }
  // A tap with a tool that places things, or with Move.
  tap(at, town) {
    if (at.out) return;
    const d = this.draft, i = at.y * d.w + at.x, pick = j => { this.sel = j; if (j >= 0 && this.narrow()) this.showList(false); this.app.audio.ui('select'); this.refreshUi(); };
    if (this.tool === 'move') { const r = this.map.region[i], to = town >= 0 ? town : r >= 0 ? this.map.regions[r].town : -1; pick(to === this.sel && town < 0 ? -1 : to); return; }
    if (this.tool === 'town') {
      if (this.size.town === FILL) { if (this.act(() => d.scatter(i))) this.app.audio.ui('order'); return; }
      if (town >= 0) { pick(town); return; }
      if (this.act(() => d.addTown(i))) pick(i);
    } else if (this.tool === 'capital') {
      const j = town >= 0 ? town : i;
      if (this.act(() => d.setCapital(j, this.nation))) { this.app.audio.ui('order'); this.setTool('capital'); }
    } else if (this.tool === 'camp') {
      const t = town >= 0 ? d.townAt(town) : null;
      if (t && t.cap) { this.say('Bandits can\'t hold a capital.'); this.app.audio.ui('deny'); return; }
      if (this.act(() => t ? d.changeTown(town, { camp: !t.camp }) : d.addTown(i, { camp: true }))) this.app.audio.ui('order');
    }
  }
  key(e) {
    if (/INPUT|TEXTAREA|SELECT/.test((document.activeElement && document.activeElement.tagName) || '')) return;
    const k = e.key.toLowerCase(); if (this.hold) return;
    if (e.ctrlKey || e.metaKey) { if (k === 'z' || k === 'y') { e.preventDefault(); this.undo(k === 'y' || e.shiftKey); } return; }
    if (k === ' ') e.preventDefault();
    this.keys.add(k);
    if ((k === '[' || k === ']') && this.size[this.kind()]) { const list = this.kind() === 'river' ? RIVERS : this.kind() === 'town' ? [1, FILL] : [...SIZES, FILL], at = list.indexOf(this.size[this.kind()]); this.size[this.kind()] = list[Math.max(0, Math.min(list.length - 1, at + (k === ']' ? 1 : -1)))]; this.refreshUi(); }
    if (k === 'escape') { if (this.listOpen) this.showList(false); else if (this.sel >= 0) { this.sel = -1; this.refreshUi(); } }
    if ((k === 'delete' || k === 'backspace') && this.sel >= 0) this.act(() => this.draft.removeTown(this.sel));
  }

  // ------------------------------------------------ drawn over the board
  overlay(g) {
    const r = this.r, p = r.ppt, d = this.draft, { w, h } = d;
    // tiles painted since the board was last brought up to date
    if (d.version !== this.shown) for (let i = 0; i < w * h; i++) if (d.m.tiles[i] !== this.map.tiles[i]) { const [x, y] = r.toScreen(i % w, Math.floor(i / w)); if (x > -p && y > -p && x < r.w && y < r.h) { g.fillStyle = FLAT[d.m.tiles[i]]; g.fillRect(x, y, p + 0.5, p + 0.5); } }
    // the lines of a mirrored map
    if (d.m.sym) {
      const line = (x0, y0, x1, y1) => { const [ax, ay] = r.toScreen(x0, y0), [bx, by] = r.toScreen(x1, y1); for (const [c, lw] of [[INK, 5], ['#ffffff', 2.4]]) { g.strokeStyle = c; g.lineWidth = lw; g.setLineDash([10, 9]); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); } g.setLineDash([]); };
      g.globalAlpha = 0.75; line(w / 2, 0, w / 2, h); if (d.m.sym === 'mirror4') line(0, h / 2, w, h / 2); g.globalAlpha = 1;
    }
    const ring = (i, col, lw = 3, rad = 1.25) => { const [x, y] = r.toScreen(i % w + 0.5, Math.floor(i / w) + 0.6); for (const [c, l] of [[INK, lw + 2.5], [col, lw]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.ellipse(x, y, rad * p, rad * 0.62 * p, 0, 0, 6.283); g.stroke(); } };
    const s = this.stroke, grabbed = s && s.mode === 'grab' && s.moved ? s.town : -1;
    if (grabbed >= 0 || this.sel >= 0) { const [a, ...rest] = d.orbit(grabbed >= 0 ? grabbed : this.sel); for (const j of rest) ring(j, 'rgba(255,255,255,.75)', 2); ring(a, '#ffcb3a'); }
    const ago = this.ping ? performance.now() - this.ping.t : 9e9;
    if (ago < 2600) { g.globalAlpha = Math.min(1, (2600 - ago) / 600); ring(this.ping.i, '#ff6a55', 4, 1.6 + 1.2 * Math.abs(Math.sin(ago / 260))); g.globalAlpha = 1; }
    const at = this.hot; if (!at || this.hold || at.out || this.pinch || (s && s.mode === 'pan')) return;
    const i = at.y * w + at.x, size = this.size[this.kind()];
    if (BRUSHES[this.tool] !== undefined) {
      const key = `${i},${size},${this.tool},${d.m.sym},${size === FILL ? d.version : 0}`;
      if (this.printKey !== key) { this.printKey = key; const list = size === FILL ? [i] : [...d.strokeTiles(this.tool, at.x, at.y, at.x, at.y, size)]; this.print = [new Set(list), ...d.mirrors(i).map((_, k) => new Set(list.map(j => d.mirrors(j)[k])))]; }
      this.print.forEach((set, k) => this.outline(g, set, k ? 0.55 : 1));
    } else if (this.tool !== 'move' && grabbed < 0) {
      const t = d.townNear(at.wx, at.wy, NEAR);
      if (t) ring(t.i, '#ffffff', 2.4); else if (size !== FILL) { const ok = !d.blocked(i); for (const j of ok ? d.orbit(i) : [i]) ring(j, ok ? '#a6f59a' : '#ff8b7a', 2.4); }
    } else if (grabbed < 0) { const t = d.townNear(at.wx, at.wy, NEAR); if (t) ring(t.i, '#ffffff', 2.4); }
  }
  // The outer edge of a set of tiles.
  outline(g, set, alpha) {
    const { w } = this.draft, r = this.r; g.beginPath();
    for (const i of set) {
      const x = i % w, y = Math.floor(i / w), [ax, ay] = r.toScreen(x, y), [bx, by] = r.toScreen(x + 1, y + 1);
      if (!set.has(i - w)) { g.moveTo(ax, ay); g.lineTo(bx, ay); } if (!set.has(i + w)) { g.moveTo(ax, by); g.lineTo(bx, by); }
      if (!set.has(i - 1)) { g.moveTo(ax, ay); g.lineTo(ax, by); } if (!set.has(i + 1)) { g.moveTo(bx, ay); g.lineTo(bx, by); }
    }
    g.lineCap = 'round'; g.globalAlpha = alpha; g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 2.4; g.stroke(); g.globalAlpha = 1;
  }
}
