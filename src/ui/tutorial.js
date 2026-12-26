// The tutorial: lessons.js holds the matches and what each step asks; this puts them on screen. A card says what to do,
// the map or the interface shows where, and it moves on the moment the player has done it.
import { atWar } from '../sim/units.js';
import { icon } from './icons.js';
import { touch } from './device.js';
import { LESSONS } from './lessons.js';

export function startLesson(app, id = LESSONS[0].id) {
  const lesson = LESSONS.find(l => l.id === id) || LESSONS[0], st = lesson.build();
  app.lastSetup = null;
  app.run(st, 1);
  new Tutorial(app, app.game, lesson);
}

class Tutorial {
  constructor(app, game, lesson) {
    this.app = app; this.game = game; this.lesson = lesson; this.spots = game.state.tutorial; this.me = game.me;
    this.sent = {}; this.i = -1; this.doneAt = 0; this.finished = false;
    const send = game.send.bind(game);
    game.send = cmd => { this.sent[cmd.type] = (this.sent[cmd.type] || 0) + 1; send(cmd); };
    const prev = game.onFrame;
    game.onFrame = () => { if (prev) prev(); this.frame(); };
    game.hud.endShown = true;            // the tutorial shows its own ending
    if (lesson.won) game.hud.ageList = false;   // the next age has no part in these, and its list hides the map
    this.el = document.createElement('div');
    this.el.className = 'card coach';
    game.hud.root.appendChild(this.el);
    this.el.addEventListener('click', e => this.click(e));
    this.steps = lesson.steps(this, touch());
    this.next();
  }

  get st() { return this.game.state; }
  get N() { return this.st.nations[this.me]; }
  get picked() { return this.game.ui.selected; }
  name(rid) { return rid >= 0 ? this.st.map.regions[rid].name : ''; }
  mine() { return this.st.squads.filter(q => q.n === this.me && !q.militia); }
  // top up the treasury so a step is never blocked by an empty purse
  ensure(cost) {
    const N = this.N, add = {};
    for (const k of ['food', 'wood', 'gold']) if ((cost[k] || 0) > N.res[k]) add[k] = Math.ceil(cost[k] - N.res[k] + 10);
    if (Object.keys(add).length) this.game.send({ type: 'grant', ...add });
  }

  next() {
    this.i++;
    while (this.i < this.steps.length && this.steps[this.i].skipIf && this.steps[this.i].skipIf()) this.i++;
    const s = this.steps[this.i];
    this.setHighlight(null);
    if (!s) return;
    if (s.enter) s.enter();
    this.keepAt = 0;
    // on a touch screen a tap with squads selected is an order, so a step that needs a town's card lets go of them
    if (this.picked.size && /"(build|recruit)"/.test(s.highlight || '')) { this.picked.clear(); this.game.hud.selectionChanged(); }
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
    this.el.innerHTML = `<div class="coach-h"><small>${this.lesson.name}: step ${this.i + 1} of ${total}</small><button class="btn icon xs" data-tut="quit" aria-label="Leave the tutorial" data-title="Leave the tutorial" data-tip="">${icon('close', 14)}</button></div>
      <h3>${s.title}</h3><p>${s.text}</p>
      <div class="row">${s.war && !war ? `<button class="btn red sm" data-tut="war">${icon('war', 16)} Declare war on Kesh</button>` : ''}
      ${this.lesson.won && this.i === total - 1 ? '' : '<a href="#" class="skip" data-tut="skip">Skip this step</a>'}</div>`;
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
    else if (act === 'again' || act === 'lesson') { this.game.hud.closeModal(); startLesson(this.app, act === 'again' ? this.lesson.id : b.dataset.id); }
    else if (act === 'play') { this.game.hud.closeModal(); this.app.go('title'); this.app.go('setup'); }
    else if (act === 'title') { this.game.hud.closeModal(); this.game.onExit('menu'); }
  }

  frame() {
    if (this.finished) return;
    const s = this.steps[this.i], ui = this.game.ui;
    if (this.st.over) { this.finish(this.st.winner === this.N.team); return; }
    if (this.lesson.won && this.lesson.won(this)) { this.finish(true); return; }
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
    if (s.keep && performance.now() > (this.keepAt || 0)) { this.keepAt = performance.now() + 250; s.keep(); }
    if (s.done()) {
      if (!this.doneAt) { this.doneAt = performance.now(); this.el.classList.add('good'); this.game.audio && this.game.audio.ui('select'); }
      else if (performance.now() - this.doneAt > 900) { this.doneAt = 0; this.el.classList.remove('good'); this.next(); }
    }
  }

  finish(won) {
    this.finished = true; this.setHighlight(null);
    const { game, lesson } = this, ui = game.ui, after = LESSONS[LESSONS.indexOf(lesson) + 1]; ui.beacon = null; ui.beaconRegion = -1;
    this.el.remove();
    game.hud.later(1400, () => {
      game.session.paused = true;   // the last two lessons end with the match still going
      const next = won && after ? `<button class="btn gold" data-tut="lesson" data-id="${after.id}">Next: ${after.name}</button>` : '';
      game.hud.modal(`<h2 class="${won ? 'win' : 'lose'}">${!won ? 'Not this time' : after ? 'Lesson complete' : 'Tutorial complete'}</h2>
        <p class="lead">${won ? lesson.after : 'Your capital fell. Try again: keep your army together and recruit counters to what you face.'}</p>
        <div class="col">${next}${won ? `<button class="btn${after ? '' : ' gold'}" data-tut="play">${icon('play', 18)} Play a match</button>` : `<button class="btn gold" data-tut="again">Try again</button>`}<button class="btn" data-tut="title">Title screen</button></div>`, false);
      const m = game.hud.$('hModal'); m.addEventListener('click', e => this.click(e));
      game.audio && game.audio.ui(won ? 'victory' : 'defeat');
    });
  }
}
