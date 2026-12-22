// The map maker's screens: the list of the player's own maps, and starting a new one.
import { MAP_SIZES, MAP_TYPES, T } from '../config.js';
import { icon } from './icons.js';
import { esc, seg, mapArt } from './screens.js';
import { listMaps, loadMap, addMap, duplicateMap, removeMap } from '../client/maps.js';
import { mapThumb } from '../render/thumb.js';
import { Editor, sizeLabel } from '../editor/editor.js';
import { Draft } from '../editor/draft.js';
import { blankMap, fromGenerated } from '../sim/custommap.js';
import { generateMap } from '../sim/mapgen.js';
import { groupSize, MAP_LIMITS } from '../sim/mapcode.js';
import { mapProblems } from '../sim/mapcheck.js';

// Shows a screen whose buttons carry data-m; `act` gets the button's data and the button.
export function mapScreen(app, html, act, cls = 'dim') {
  const S = app.screens; S.show(html, cls);
  S.root.onclick = e => {
    const b = e.target.closest('[data-m], [data-seg] [data-v]'); if (!b) return;
    if (b.getAttribute('aria-disabled') === 'true') { app.audio.ui('deny'); return; }
    app.audio.ui(b.dataset.m ? 'click' : 'tap');
    act(b.dataset.m ? b.dataset : { m: 'pick', k: b.parentElement.dataset.seg, v: b.dataset.v }, b);
  };
  return S.root;
}

// ------------------------------------------------------------ my maps
export function openMaps(app, sure = '') {
  app.showBattle();
  const maps = listMaps(), rows = maps.map(e => {
    if (e.broken) return `<div class="mymap"><span class="thumb"></span><div><b>Unreadable map</b><small>${esc(e.broken)}</small></div><span class="acts">${sure === e.id ? confirm(e.id) : `<button class="btn sm" data-m="ask" data-id="${e.id}">Delete</button>`}</span></div>`;
    const bad = mapProblems(e.m).filter(p => p.bad).length;
    return `<div class="mymap"><img class="thumb" alt="" src="${mapThumb(e.m, e.code)}"><div><b>${esc(e.m.name)}</b><small>${esc(sizeLabel(e.m))}${e.m.sym ? ', mirrored' : ''}</small>${bad ? `<small class="bad">${bad} ${bad === 1 ? 'problem' : 'problems'} to fix</small>` : ''}</div>
      <span class="acts">${sure === e.id ? confirm(e.id) : `<button class="btn sm gold" data-m="edit" data-id="${e.id}">Edit</button><button class="btn sm" data-m="copy" data-id="${e.id}">Duplicate</button><button class="btn sm" data-m="ask" data-id="${e.id}">Delete</button>`}</span></div>`;
  }).join('');
  mapScreen(app, `<div class="card setup"><h2>My maps</h2>
    <div class="mymaps">${rows || '<p class="lead">No maps yet.</p>'}</div>
    <div class="row end"><button class="btn" data-m="back">Back</button><button class="btn gold big" data-m="new">New map</button></div></div>`, d => {
    switch (d.m) {
      case 'back': app.showTitle(); break;
      case 'new': openNew(app); break;
      case 'edit': editMap(app, d.id); break;
      case 'copy': { const { why } = duplicateMap(d.id); if (why) alert(why); openMaps(app); break; }
      case 'ask': openMaps(app, d.id); break;
      case 'keep': openMaps(app); break;
      case 'delete': removeMap(d.id); openMaps(app); break;
    }
  });
}
const confirm = id => `<span class="sure">Delete it for good?</span><button class="btn sm red" data-m="delete" data-id="${id}">Delete</button><button class="btn sm" data-m="keep">Keep</button>`;

export function editMap(app, id, m = null) {
  if (!m) { try { m = loadMap(id).m; } catch (e) { alert(e.message); return; } }
  app.stopGame(); app.screens.clear();
  app.editor = new Editor(app, id, m); app.editor.open();
}

// ------------------------------------------------------------ a new map
const wish = { from: 'continent', size: 'medium', sym: '', nations: 4 };
const FROM = [['sea', 'Empty sea'], ['land', 'Empty land'], ...Object.entries(MAP_TYPES).map(([k, t]) => [k, t.label])];
export function openNew(app) {
  const gs = groupSize(wish.sym || null), step = gs, least = Math.max(2, gs);
  wish.nations = Math.max(least, Math.min(MAP_LIMITS.nations, Math.round(wish.nations / gs) * gs));
  mapScreen(app, `<div class="card setup"><h2>New map</h2>
    <div class="sub">Start from</div>
    <div class="maps three" data-seg="from">${FROM.map(([k, label]) => `<button class="mapcard ${k === wish.from ? 'on' : ''}" data-v="${k}">${mapArt(k)}<b>${esc(label)}</b></button>`).join('')}</div>
    <div class="sub">Map size</div>${seg('size', Object.entries(MAP_SIZES).map(([k, s]) => [k, s.label]), wish.size)}
    <div class="trio">
      <div><div class="sub">Nations</div><div class="stepper" data-seg="nations"><button data-v="${wish.nations - step}" ${wish.nations <= least ? 'aria-disabled="true"' : ''} aria-label="Fewer nations">−</button><b>${wish.nations}</b><button data-v="${wish.nations + step}" ${wish.nations >= MAP_LIMITS.nations ? 'aria-disabled="true"' : ''} aria-label="More nations">+</button></div></div>
      <div><div class="sub">Mirror</div>${seg('sym', [['', 'Off'], ['rot180', '2 way'], ['mirror4', '4 way']], wish.sym)}</div>
    </div>
    <div class="row end"><button class="btn" data-m="back">Back</button><button class="btn gold big" data-m="make">Make map</button></div></div>`, d => {
    if (d.m === 'back') openMaps(app);
    else if (d.m === 'make') make(app);
    else {
      wish[d.k] = d.k === 'nations' ? +d.v : d.v;
      // the two online sizes come with the mirror and the nations they are played with
      if (d.k === 'size' && d.v === 'duel') Object.assign(wish, { sym: 'rot180', nations: 2 }); else if (d.k === 'size' && d.v === 'teams') Object.assign(wish, { sym: 'mirror4', nations: 4 });
      openNew(app);
    }
  });
}

function make(app) {
  const sym = wish.sym || null; let m;
  if (wish.from === 'sea' || wish.from === 'land') m = blankMap(wish.size, sym, wish.from === 'sea' ? T.WATER : T.PLAINS, wish.nations);
  else {
    // the generator places two nations on a two-sided map and four on a four-sided one; more are added after
    const first = sym ? groupSize(sym) : wish.nations; let g = null;
    for (let k = 0; !g && k < 40; k++) try { g = generateMap({ seed: Math.random().toString(36).slice(2), size: wish.size, type: wish.from, symmetry: sym, players: first }); } catch (e) { /* another seed */ }
    if (!g) { alert('That map would not fit together. Try a larger size or fewer nations.'); return; }
    m = fromGenerated(g);
    if (wish.nations > first) { const d = new Draft(m); d.setNations(wish.nations); m = d.m; }
  }
  const names = new Set(listMaps().map(e => e.m && e.m.name)); let k = 1; while (names.has('Map ' + k)) k++; m.name = 'Map ' + k;
  const { id, why } = addMap(m); if (why) alert(why);
  editMap(app, id, m);
}
