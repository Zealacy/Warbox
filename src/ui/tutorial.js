// The tutorial: a short guided match that teaches by playing. Each step asks for one thing, marks where
// to do it on the map or the interface, and moves on the moment the player has done it.
import { createMatch } from '../sim/sim.js';
import { spawnSquad, rebuildIndex, atWar } from '../sim/units.js';
import { ageCost, buildingCost, recruitCost } from '../sim/world.js';
import { AGES, UNIT_NAMES } from '../config.js';
import { icon } from './icons.js';
import { touch } from './device.js';

const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

export function startTutorial(app) {
  const st = buildScenario();
  app.lastSetup = null;
  app.run(st, 1);
  new Tutorial(app, app.game, st.tutorial);
}

// A small two-nation map. The rival grows slowly, never advances an age, keeps a small army and stays at
// peace until the last step; one bandit camp sits near the player's capital.
function buildScenario() {
  const st = createMatch({ seed: 'warbox-tutorial', mode: 'tutorial', size: 'small', type: 'continent', victory: 'conquest', totalWar: false,
    players: [{ name: 'Valdoria', human: true, color: 1, team: 1 }, { name: 'Kesh', color: 2, team: 2, ai: { personality: 'merchant', difficulty: 'easy' } }] });
  const me = st.nations[1], foe = st.nations[2], map = st.map;
  foe.ai.income = 0.45; foe.ai.maxArmy = 30; foe.ai.noAge = true;
  const keep = st.regions[foe.capital]; keep.mhp *= 0.5; keep.hp = keep.mhp;
  // hops from the player's capital, to pick the regions the steps point at
  const hops = new Array(map.regions.length).fill(99), q = [me.capital]; hops[me.capital] = 0;
  while (q.length) { const r = q.shift(); for (const a of map.regions[r].adj) if (hops[a] > hops[r] + 1) { hops[a] = hops[r] + 1; q.push(a); } }
  const home = map.regions[me.capital], dist = r => (map.regions[r].cx - home.cx) ** 2 + (map.regions[r].cy - home.cy) ** 2;
  const nearFoe = r => r === foe.capital || map.regions[foe.capital].adj.includes(r);
  const free = st.regions.filter(R => R.owner === 0 && !R.camp && hops[R.id] === 1).sort((a, b) => dist(a.id) - dist(b.id));
  const claim = free.length ? free[0].id : -1;
  // the camp: the nearest existing one two hops away, or a new one
  let camp = st.regions.filter(R => R.camp && R.owner === 0 && hops[R.id] === 2 && !nearFoe(R.id)).sort((a, b) => dist(a.id) - dist(b.id))[0];
  if (!camp) {
    const cand = st.regions.filter(R => R.owner === 0 && hops[R.id] === 2 && R.id !== claim && !nearFoe(R.id)).sort((a, b) => dist(a.id) - dist(b.id))[0];
    if (cand) {
      cand.camp = true; const M = map.regions[cand.id];
      spawnSquad(st, 0, 'line', M.cx - 1.1, M.cy + 0.8, { bandit: true, camp: cand.id, size: 6 });
      spawnSquad(st, 0, 'ranged', M.cx + 1.1, M.cy + 0.8, { bandit: true, camp: cand.id, size: 4 });
      camp = cand;
    }
  }
  // other camps would only distract here
  for (const sq of st.squads) if (sq.n === 0 && camp && sq.camp !== camp.id) { sq.dead = true; for (const s of st.soldiers) if (s.sq === sq.id) s.hp = 0; }
  st.soldiers = st.soldiers.filter(s => s.hp > 0); st.squads = st.squads.filter(sq => !sq.dead);
  for (const R of st.regions) if (R.camp && (!camp || R.id !== camp.id)) R.camp = false;
  rebuildIndex(st);
  st.tutorial = { claim, camp: camp ? camp.id : -1, foe: foe.id };
  return st;
}

class Tutorial {
  constructor(app, game, spots) {
    this.app = app; this.game = game; this.spots = spots;
    this.sent = {}; this.i = -1; this.doneAt = 0; this.finished = false;
    const send = game.send.bind(game);
    game.send = cmd => { this.sent[cmd.type] = (this.sent[cmd.type] || 0) + 1; send(cmd); };
    const prev = game.onFrame;
    game.onFrame = () => { if (prev) prev(); this.frame(); };
    game.hud.endShown = true;            // the tutorial shows its own ending
    this.el = document.createElement('div');
    this.el.className = 'card coach';
    game.hud.root.appendChild(this.el);
    this.el.addEventListener('click', e => this.click(e));
    this.steps = this.makeSteps();
    this.next();
  }

  get st() { return this.game.state; }
  get N() { return this.st.nations[this.game.me]; }
  name(rid) { return rid >= 0 ? this.st.map.regions[rid].name : ''; }
  mine() { return this.st.squads.filter(q => q.n === this.game.me && !q.militia); }
  // top up the treasury so a step is never blocked by an empty purse
  ensure(cost) {
    const N = this.N, add = {};
    for (const k of ['food', 'wood', 'gold']) if ((cost[k] || 0) > N.res[k]) add[k] = Math.ceil(cost[k] - N.res[k] + 10);
    if (Object.keys(add).length) this.game.send({ type: 'grant', ...add });
  }

  makeSteps() {
    const g = this.game, me = g.me, sp = this.spots, unit = r => UNIT_NAMES[r][this.N.age];
    const owned = rid => rid >= 0 && this.st.regions[rid].owner === me;
    const T = touch(), Tap = T ? 'Tap' : 'Click';   // phones and tablets get touch wording
    return [
      { title: 'Your soldiers', text: `${Tap} the flag above one of your squads to select it.`,
        beacon: () => { const q = this.mine()[0]; return q ? { x: q.x, y: q.y - 1.6 } : null; },
        done: () => g.ui.selected.size > 0 },
      { title: 'Give an order', text: `${T ? 'Tap' : 'Right-click'} the land to march there. Squads fight anything hostile they meet on the way.`,
        done: () => this.sent.order > 0 },
      { title: 'The whole army', text: T ? 'Tap the <b>army count</b> at the top to select every squad at once. You will use it all the time.' : 'Press <b>Q</b> (or click the army count at the top) to select every squad at once. You will use it all the time.',
        highlight: '[data-act="selall"]',
        done: () => { const m = this.mine(); return m.length > 0 && m.every(q => g.ui.selected.has(q.id)); } },
      { title: 'Claim land', text: `${Tap} <b>${esc(this.name(sp.claim))}</b> in the gold ring, then press <b>Claim</b>${T ? '' : ' (or <b>C</b>)'}.`,
        region: sp.claim, highlight: '[data-act="claim"]', skipIf: () => sp.claim < 0,
        enter: () => this.ensure({ gold: 80 }),
        done: () => owned(sp.claim) || (this.st.regions[sp.claim].claim && this.st.regions[sp.claim].claim.by === me) },
      { title: 'Land is income', text: 'Your flag goes up in a few seconds. Every region adds <b>food</b>, <b>wood</b> or <b>gold</b> to your income, shown at the top. Food feeds your army.',
        region: sp.claim, highlight: '#hRes', skipIf: () => sp.claim < 0,
        done: () => owned(sp.claim) },
      { title: 'Build a Barracks', text: `${Tap} <b>${esc(this.name(sp.claim))}</b> again and press <b>Barracks</b>${T ? '' : ' (or <b>B</b>)'}. Most regions hold one building (contested land holds two, bandit strongholds three); barracks train troops near the front.`,
        region: sp.claim, highlight: '[data-act="build"][data-kind="barracks"]', skipIf: () => !owned(sp.claim),
        enter: () => this.ensure(buildingCost(this.st, me, 'barracks')),
        done: () => { const R = this.st.regions[sp.claim]; return R.buildings.includes('barracks') || (R.build && R.build.kind === 'barracks'); } },
      { title: 'Raise an army', text: `${T ? `Tap your capital and recruit two squads: <b>${unit('line')}</b> and <b>${unit('shock')}</b>.` : `Recruit two squads: press <b>1</b> for ${unit('line')} and <b>3</b> for ${unit('shock')}.`} Spears beat horses, horses beat archers, archers beat spears.`,
        highlight: '[data-act="recruit"]', region: T ? this.N.capital : -1,
        enter: () => { const a = recruitCost(this.st, me, 'line'), b = recruitCost(this.st, me, 'shock'); this.ensure({ food: (a.food || 0) + (b.food || 0), wood: (a.wood || 0) + (b.wood || 0), gold: (a.gold || 0) + (b.gold || 0) }); },
        done: () => (this.sent.recruit || 0) >= 2 },
      { title: 'Clear the bandits', text: `Bandits hold <b>${esc(this.name(sp.camp))}</b>. When your new squads are out, ${T ? 'tap the army count, then tap the camp' : 'press <b>Q</b> and right-click the camp'}. Camps pay loot when they fall.`,
        region: sp.camp, skipIf: () => sp.camp < 0,
        done: () => !this.st.squads.some(q => q.n === 0 && q.camp === sp.camp) },
      { title: 'A new age', text: `${T ? 'Tap' : 'Press <b>T</b> or'} the <b>${AGES[1].name}</b> button at the top. Each age changes how your nation works: this one brings cannon towers, bigger squads and better trades. The list under the button shows what is next. Then you choose a doctrine.`,
        highlight: '[data-act="age"]',
        enter: () => this.ensure(ageCost(this.st, me)),
        done: () => this.N.age >= 1 || !!this.N.ageUp },
      { title: 'Take their capital', text: `Kesh's capital is marked. Declare war, then send your army. Break the walls, then hold the town until the capture bar fills. Workshops${T ? '' : ' (<b>G</b>)'} build siege units that wreck walls.`,
        region: this.st.nations[sp.foe].capital, war: true,
        done: () => this.st.over },
    ];
  }

  next() {
    this.i++;
    while (this.i < this.steps.length && this.steps[this.i].skipIf && this.steps[this.i].skipIf()) this.i++;
    const s = this.steps[this.i];
    this.setHighlight(null);
    if (!s) return;
    if (s.enter) s.enter();
    this.render();
    this.setHighlight(s.highlight);
    // bring the step's target into the part of the map that the interface leaves visible
    const M = s.region >= 0 ? this.st.map.regions[s.region] : null, tgt = M ? { x: M.cx, y: M.cy } : s.beacon ? s.beacon() : null;
    if (tgt) {
      const r = this.game.renderer, v = this.freeView(), [sx, sy] = r.toScreen(tgt.x, tgt.y);
      const mx = (v.right - v.left) * 0.15, my = (v.bottom - v.top) * 0.15;
      if (sx < v.left + mx || sx > v.right - mx || sy < v.top + my || sy > v.bottom - my) {
        const p = r.ppt;
        this.glide = { x: tgt.x - ((v.left + v.right) / 2 - r.w / 2) / p, y: tgt.y - ((v.top + v.bottom) / 2 - r.h / 2) / p, t: 0 };
      }
    }
  }

  // the screen area not covered by the top bar, the coach card or a full-width panel (phones)
  freeView() {
    const r = this.game.renderer, v = { left: 0, top: 0, right: r.w, bottom: r.h };
    for (const el of document.querySelectorAll('.hud-top > *')) v.top = Math.max(v.top, el.getBoundingClientRect().bottom);
    const c = this.el.getBoundingClientRect();
    if (c.width > r.w * 0.6) v.top = Math.max(v.top, c.bottom); else v.right = Math.min(v.right, c.left);
    const ctx = document.getElementById('hCtx');
    if (ctx && ctx.classList.contains('on')) { const b = ctx.getBoundingClientRect(); if (b.width > r.w * 0.6) v.bottom = Math.min(v.bottom, b.top); }
    return v;
  }

  render() {
    const s = this.steps[this.i], total = this.steps.length;
    const war = atWar(this.st, this.game.me, this.spots.foe);
    this.el.innerHTML = `<div class="coach-h"><small>Tutorial step ${this.i + 1} of ${total}</small><button class="btn icon xs" data-tut="quit" aria-label="Leave the tutorial" data-title="Leave the tutorial" data-tip="">${icon('close', 14)}</button></div>
      <h3>${s.title}</h3><p>${s.text}</p>
      <div class="row">${s.war && !war ? `<button class="btn red sm" data-tut="war">${icon('war', 16)} Declare war on Kesh</button>` : ''}
      <a href="#" class="skip" data-tut="skip">Skip this step</a></div>`;
  }

  setHighlight(sel) {
    for (const el of document.querySelectorAll('.coach-glow')) el.classList.remove('coach-glow');
    this.highlight = sel;
  }

  click(e) {
    const b = e.target.closest('[data-tut]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const act = b.dataset.tut;
    this.game.audio && this.game.audio.ui('click');
    if (act === 'quit') this.game.onExit('menu');
    else if (act === 'skip') this.next();
    else if (act === 'war') { this.game.send({ type: 'diplo', target: this.spots.foe, action: 'war' }); this.game.hud.later(120, () => this.render()); }
    else if (act === 'again') { this.game.hud.closeModal(); startTutorial(this.app); }
    else if (act === 'play') { this.game.hud.closeModal(); this.app.go('title'); this.app.go('setup'); }
    else if (act === 'title') { this.game.hud.closeModal(); this.game.onExit('menu'); }
  }

  frame() {
    if (this.finished) return;
    const s = this.steps[this.i], ui = this.game.ui;
    if (this.st.over) { this.finish(); return; }
    if (!s) { ui.beacon = null; ui.beaconRegion = -1; return; }
    if (this.glide) {
      const c = this.game.renderer.cam, k = 0.12;
      this.game.renderer.centerOn(c.x + (this.glide.x - c.x) * k, c.y + (this.glide.y - c.y) * k);
      if (++this.glide.t > 40 || Math.abs(c.x - this.glide.x) + Math.abs(c.y - this.glide.y) < 0.2) this.glide = null;
    }
    const b = s.beacon ? s.beacon() : null;
    ui.beacon = b; ui.beaconRegion = s.region >= 0 ? s.region : -1;
    // keep the glow on the button even when the HUD re-renders it
    if (this.highlight) for (const el of document.querySelectorAll(this.highlight)) if (!el.classList.contains('coach-glow')) el.classList.add('coach-glow');
    if (s.war) { const war = atWar(this.st, this.game.me, this.spots.foe); if (war !== this.wasWar) { this.wasWar = war; this.render(); } }
    if (s.done()) {
      if (!this.doneAt) { this.doneAt = performance.now(); this.el.classList.add('good'); this.game.audio && this.game.audio.ui('select'); }
      else if (performance.now() - this.doneAt > 900) { this.doneAt = 0; this.el.classList.remove('good'); this.next(); }
    }
  }

  finish() {
    this.finished = true; this.setHighlight(null);
    const ui = this.game.ui; ui.beacon = null; ui.beaconRegion = -1;
    this.el.remove();
    const won = this.st.winner === this.N.team;
    this.game.hud.later(1400, () => {
      this.game.hud.modal(`<h2 class="${won ? 'win' : 'lose'}">${won ? 'Tutorial complete' : 'Not this time'}</h2>
        <p class="lead">${won ? 'You claimed land, built, recruited, cleared bandits, advanced an age and took a capital. That is the whole game; the rest is strategy.' : 'Your capital fell. Try again: keep your army together and recruit counters to what you face.'}</p>
        <div class="tiny">In a real match, rival nations expand, make alliances and declare war for their own reasons. Total War raises the stakes as time runs on.</div>
        <div class="col">${won ? `<button class="btn gold" data-tut="play">${icon('play', 18)} Play a match</button>` : `<button class="btn gold" data-tut="again">Try again</button>`}<button class="btn" data-tut="title">Title screen</button></div>`, false);
      const m = this.game.hud.$('hModal'); m.addEventListener('click', e => this.click(e));
      this.game.audio && this.game.audio.ui(won ? 'victory' : 'defeat');
    });
  }
}
