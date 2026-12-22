// The rules of a custom map: its name and intro, the nations, what everyone starts with, and how it is won.
// The whole visit is one undo step in the editor.
import { AGES, DIFFICULTY, NATION_COLORS, PERSONALITIES, ROLE_ORDER, ROLE_INFO } from '../config.js';
import { MAP_LIMITS, GOALS, cleanText, groupSize } from '../sim/mapcode.js';
import { icon } from './icons.js';
import { esc, seg } from './screens.js';

const WARS = [0, 5, 8, 10, 15, 20, 30], SIDES = ['None', 'A', 'B', 'C', 'D'], RES = ['food', 'wood', 'gold'];
export const GOAL_NAMES = { conquest: 'Conquest', domination: 'Domination', endless: 'Endless' };
const swatch = c => `<span class="sw" style="--c:${NATION_COLORS[c].base}"></span>`;

export function openRules(editor) {
  const { app, draft } = editor; let open = -1;
  draft.begin(); editor.hold = true;
  const done = () => {
    const m = draft.m; m.name = cleanText(m.name, MAP_LIMITS.name) || 'My map'; m.intro = cleanText(m.intro, MAP_LIMITS.intro);
    app.screens.clear(); editor.hold = false; if (draft.end()) editor.changed(); editor.refreshUi();
  };
  const draw = () => {
    const m = draft.m, r = m.rules, gs = groupSize(m.sym), least = Math.max(2, gs);
    const nation = (N, k) => `<div class="nation ${k === open ? 'open' : ''}"><button data-m="nation" data-k="${k}" aria-expanded="${k === open}">${swatch(N.color)}<b>${NATION_COLORS[N.color].name}</b><small>${PERSONALITIES[N.who].label}, ${DIFFICULTY[N.hard].label}${N.side ? `, allies ${SIDES[N.side]}` : ''}</small></button>
      ${k !== open ? '' : `<div class="grid2"><label>Colour</label><div class="seg colors" data-seg="color">${NATION_COLORS.slice(1).map((C, c) => `<button class="${c + 1 === N.color ? 'on' : ''}" data-v="${c + 1}" aria-label="${C.name}">${swatch(c + 1)}</button>`).join('')}</div>
        <label>AI</label>${seg('who', Object.entries(PERSONALITIES).map(([v, p]) => [v, p.label]), N.who)}
        <label>Difficulty</label>${seg('hard', Object.entries(DIFFICULTY).map(([v, d]) => [v, d.label]), N.hard)}
        <label>Allies</label>${seg('side', SIDES.map((s, v) => [v, s]), N.side)}</div>`}</div>`;
    const wars = [...new Set([...WARS, r.war])].sort((a, b) => a - b);
    app.screens.panel(`<div class="card setup rules"><h2>Rules</h2>
      <div class="grid2">
        <label for="mapName">Name</label><input class="inp" id="mapName" maxlength="${MAP_LIMITS.name}" value="${esc(m.name)}">
        <label for="mapIntro">Intro</label><textarea class="inp" id="mapIntro" rows="2" maxlength="${MAP_LIMITS.intro}">${esc(m.intro)}</textarea>
      </div>
      <div class="sub">Nations</div>
      <div class="stepper" data-seg="nations"><button data-v="${m.nations.length - gs}" ${m.nations.length <= least ? 'aria-disabled="true"' : ''} aria-label="Fewer nations">−</button><b>${m.nations.length}</b><button data-v="${m.nations.length + gs}" ${m.nations.length >= MAP_LIMITS.nations ? 'aria-disabled="true"' : ''} aria-label="More nations">+</button></div>
      <div class="nations">${m.nations.map(nation).join('')}</div>
      <div class="sub">Everyone starts with</div>
      <div class="grid2">
        <label>Age</label>${seg('age', AGES.map((A, v) => [v, A.name]), r.age)}
        <label>Resources</label><div class="amounts">${RES.map(k => `<span>${icon(k, 22)}<input class="inp" type="number" inputmode="numeric" min="0" max="${MAP_LIMITS.res}" step="${MAP_LIMITS.resStep}" data-res="${k}" value="${r[k]}" aria-label="${k}"></span>`).join('')}</div>
        <label>Army</label><div class="muster">${ROLE_ORDER.map((q, i) => `<span>${icon(q, 20)}<small>${ROLE_INFO[q].name}</small><span class="stepper" data-seg="army${i}"><button data-v="${r.army[i] - 1}" ${r.army[i] <= 0 ? 'aria-disabled="true"' : ''} aria-label="Fewer ${ROLE_INFO[q].name}">−</button><b>${r.army[i]}</b><button data-v="${r.army[i] + 1}" ${r.army[i] >= MAP_LIMITS.squads ? 'aria-disabled="true"' : ''} aria-label="More ${ROLE_INFO[q].name}">+</button></span></span>`).join('')}</div>
      </div>
      <div class="sub">Winning</div>
      <div class="grid2">
        <label>Goal</label>${seg('goal', GOALS.map(g => [g, GOAL_NAMES[g]]), r.goal)}
        <label>Total War</label>${seg('war', wars.map(v => [v, v ? v + ' min' : 'Off']), r.war)}
      </div>
      <div class="row end"><span></span><button class="btn gold big" data-m="done">Done</button></div></div>`, d => {
      const r = draft.m.rules;
      if (d.m === 'done') { done(); return; }
      if (d.m === 'nation') open = +d.k === open ? -1 : +d.k;
      else if (d.k === 'nations') { draft.setNations(+d.v); open = -1; }
      else if (d.k === 'color' || d.k === 'side') draft.changeNation(open, { [d.k]: +d.v });
      else if (d.k === 'who' || d.k === 'hard') draft.changeNation(open, { [d.k]: d.v });
      else if (d.k.startsWith('army')) r.army[+d.k[4]] = +d.v;
      else r[d.k] = d.k === 'goal' ? d.v : +d.v;
      draw();
    });
    const root = app.screens.root;
    root.oninput = e => {
      const el = e.target, m = draft.m;
      if (el.id === 'mapName') m.name = el.value; else if (el.id === 'mapIntro') m.intro = el.value;
      else if (el.dataset.res) { const s = MAP_LIMITS.resStep; m.rules[el.dataset.res] = Math.max(0, Math.min(MAP_LIMITS.res, Math.round((+el.value || 0) / s) * s)); }
    };
    root.onchange = e => { const k = e.target.dataset.res; if (k) e.target.value = draft.m.rules[k]; };
  };
  draw();
}
