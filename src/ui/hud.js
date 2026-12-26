// In-match interface: resources, age, clock, context panel (squads or region), feed, banners, minimap,
// tooltips and the pause / end / doctrine dialogs. Every disabled button explains why.
import { ALL_ROLES, SHIP_ORDER, AIR_ORDER, AIR, SHIPS, BLOCKADE, ROLES, ROLE_INFO, UNIT_NAMES, BUILDINGS, AGES, NATION_COLORS, TICK_RATE, REGION_YIELD,
  LEVEL_MULT, RICH_MULT, ECON, ECON_YIELD, DOMINATION, TOTAL_WAR, PERSONALITIES, CAPITAL_INCOME, TRADE, HARBOUR_YIELD, ALLIANCE, AGE_DISCOUNT, REINFORCE, OLD_DOCTRINES } from '../config.js';
import { icon } from './icons.js';
import { MARGIN } from '../render/terrain.js';
import { validate } from '../sim/commands.js';
import { atWar, hostile, blockaded } from '../sim/units.js';
import { claimCost, buildingCost, recruitCost, ageCost, ageDiscounts, developCost, nameOf, dominationShare, dominationHold, has, slotsOf, freeSlots, econYield, harbourYield, bigTownSlot, allied, underFire, berth, halted, shaken } from '../sim/world.js';
import { squadSize, maxLevel, perk, tradeGet, claimTicks, buildingYieldMult, doctrineOffer, doctrineInfo, doctrineParent, doctrineNext, tradeGoods, fieldRefillTime } from '../sim/ages.js';
import { isPlane, planesAt, roomAt } from '../sim/planes.js';
import { ageChanges } from './ageinfo.js';
import { fmtTime } from '../core/util.js';
import { UNLOCK_NAMES } from '../client/profile.js';
import { touch } from './device.js';
import { wearColour } from './theme.js';

const RES = ['food', 'wood', 'gold'];
const RES_TIP = {
  food: 'Every soldier eats. If food runs out, your army starves. From farmland, farms and harbours.',
  wood: 'Pays for claiming land, buildings, archers and siege. From forests and lumber mills.',
  gold: 'Recruits squads and buys new ages. From hills, markets, harbours and your capital.',
};
// What one ally sends a nation in its current age.
const allyTrade = N => Object.fromEntries(Object.entries(ALLIANCE.trade).map(([k, v]) => [k, v * (1 + ALLIANCE.perAge * N.age)]));
const perSec = y => Object.entries(y).map(([k, v]) => `+${v.toFixed(1)} ${k}`).join(', ');
const tokens = y => Object.entries(y).map(([k, v]) => `<span class="cost">${icon(k, 14)}+${v.toFixed(1)}</span>`).join('');
const BETRAY = Math.round(ALLIANCE.betrayal * 100);
const fmt = v => (Math.abs(v) >= 1000 ? (v / 1000).toFixed(1) + 'k' : Math.floor(v).toString());
const costHtml = c => Object.entries(c).map(([k, v]) => `<span class="cost">${icon(k, 14)}${v}</span>`).join('');
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const kbd = keys => keys.split(' ').map(x => `<kbd>${x}</kbd>`).join(' ');
const docName = id => (doctrineInfo(id) || {}).name || OLD_DOCTRINES[id] || id;
const DOC_KIND = { attack: ['Attack', 'attack'], defence: ['Defence', 'fort'], economy: ['Economy', 'gold'] };
// The age card's list of what the next age brings starts open on wide screens and closed on phones; the choice is remembered.
const AGE_LIST_KEY = 'warbox.ageList';
function ageListOpen() { try { const v = localStorage.getItem(AGE_LIST_KEY); if (v !== null) return v === '1'; } catch (e) { /* storage blocked */ } return !touch(); }
function rememberAgeList(open) { try { localStorage.setItem(AGE_LIST_KEY, open ? '1' : '0'); } catch (e) { /* storage blocked */ } }
const KEYS = [['Q', 'army'], ['V', 'ships'], ['X', 'planes'], ['H', 'hold'], ['1–8', 'recruit'], ['C', 'claim'], ['E', 'develop'], ['B F K G P O L I', 'build'], ['T', 'next age'], ['R', 'rally flag'], ['N', 'nations'], ['Space', 'pause'], ['M', 'sound']];

export class Hud {
  constructor(root, game) {
    this.root = root; this.game = game; this.t = 0; this.lastKey = {};
    if (game.me > 0) wearColour(game.colorOf[game.me]);
    root.innerHTML = `
      <div class="hud-top">
        <div class="card res-card" id="hRes"></div>
        <div class="card age-card" id="hAge"></div>
        <div class="card clock-card" id="hClock"></div>
        <div class="top-btns" id="hBtns"></div>
      </div>
      <div class="card trade" id="hTrade"></div>
      <div class="feed" id="hFeed"></div>
      <div class="banner" id="hBanner"></div>
      <div class="notice" id="hNotice"></div>
      <div class="card ctx" id="hCtx"></div>
      <div class="hint" id="hHint"></div>
      <div class="card mini" id="hMini"><canvas width="220" height="150"></canvas></div>
      <div class="tip" id="hTip"></div>
      <div class="modal" id="hModal"></div>`;
    this.$ = id => root.querySelector('#' + id);
    this.ac = new AbortController();   // the root outlives this HUD, so its listeners are removed in destroy()
    this.mini = this.$('hMini').querySelector('canvas');
    this.miniG = this.mini.getContext('2d');
    this.miniDirty = true;
    this.pings = [];   // minimap rings over towns under attack
    this.bindTips();
    this.buildButtons();
    this.$('hMini').addEventListener('pointerdown', e => this.miniClick(e));
    this.$('hMini').addEventListener('pointermove', e => { if (e.buttons) this.miniClick(e); });
    this.root.addEventListener('click', e => { this.held = null; this.onClick(e); }, { signal: this.ac.signal });
    this.held = null;
    this.root.addEventListener('pointerdown', e => { this.held = e.target.closest('[data-act]'); }, { signal: this.ac.signal });
    for (const up of ['pointerup', 'pointercancel']) window.addEventListener(up, () => setTimeout(() => { this.held = null; }), { signal: this.ac.signal });   // after its click
    this.selectionChanged();
    if (game.state.mode === 'battle') { this.$('hMini').style.display = 'none'; }
  }
  destroy() { this.ac.abort(); this.root.innerHTML = ''; document.body.classList.remove('modal-open'); }
  later(ms, fn) { return setTimeout(() => { if (!this.ac.signal.aborted) fn(); }, ms); }
  get st() { return this.game.state; }
  get me() { return this.game.me; }
  get N() { return this.st.nations[this.me]; }

  // ---------------------------------------------------------------- tooltips
  bindTips() {
    const opt = { signal: this.ac.signal };
    this.root.addEventListener('pointerover', e => { const el = e.target.closest('[data-tip]'); if (el) this.showTip(el); }, opt);
    this.root.addEventListener('pointerout', e => { if (e.target.closest('[data-tip]')) this.hideTip(); }, opt);
    document.addEventListener('pointermove', e => { this.px = e.clientX; this.py = e.clientY; }, opt);
  }
  showTip(el) {
    const tip = this.$('hTip'), why = el.getAttribute('data-why');
    this.tipEl = el;
    tip.innerHTML = `<b>${el.getAttribute('data-title') || ''}</b>${el.getAttribute('data-tip')}${why ? `<div class="why">${icon('close', 12)} ${why}</div>` : ''}`;
    tip.classList.add('on');
    const r = el.getBoundingClientRect(), tr = tip.getBoundingClientRect();
    let x = r.left + r.width / 2 - tr.width / 2, y = r.top - tr.height - 10;
    if (y < 8) y = r.bottom + 10;
    tip.style.left = Math.max(8, Math.min(window.innerWidth - tr.width - 8, x)) + 'px'; tip.style.top = y + 'px';
  }
  hideTip() { this.tipEl = null; this.$('hTip').classList.remove('on'); }
  // a button redrawn under the pointer gets no pointerout: follow its replacement, or close the tip
  refreshTip() {
    if (!this.tipEl || this.tipEl.isConnected) return;
    const at = this.px === undefined ? null : document.elementFromPoint(this.px, this.py), el = at && at.closest('[data-tip]');
    if (el && this.root.contains(el)) this.showTip(el); else this.hideTip();
  }

  buildButtons() {
    const sp = this.st.mode === 'sp' || this.st.mode === 'battle' || this.st.mode === 'tutorial';
    this.$('hBtns').innerHTML =
      (this.st.mode === 'sp' ? `<button class="btn icon" data-act="diplo" aria-label="Nations" data-title="Nations (N)" data-tip="">${icon('flag', 22)}</button>` : '') +
      (sp ? `<button class="btn icon" data-act="pause" id="hPause" aria-label="Pause" data-title="Pause (Space)" data-tip="">${icon('pause', 22)}</button>` : '') +
      `<button class="btn icon" data-act="sound" id="hSound" aria-label="Sound" data-title="Sound (M)" data-tip="">${icon('sound', 22)}</button>` +
      `<button class="btn icon" data-act="menu" aria-label="Menu" data-title="Menu (Esc)" data-tip="">${icon('menu', 22)}</button>`;
    this.game.session.canPause = sp;
  }

  // ---------------------------------------------------------------- per frame
  update(dt) {
    this.t += dt;
    const st = this.st, N = this.N;
    if (!N) return;
    if (this.t - (this.lastKey.res || 0) > 200) { this.lastKey.res = this.t; this.renderTop(); this.renderTrade(); this.renderCtx(); this.renderHint(); this.refreshTip(); }
    if (this.t - (this.lastKey.watch || 0) > 500) { this.lastKey.watch = this.t; this.watchTowns(); }
    if (this.t - (this.lastKey.mini || 0) > (this.pings.length ? 60 : 250)) { this.lastKey.mini = this.t; this.drawMini(); }
    if (st.over && !this.endShown) { this.endShown = true; this.later(this.game.renderer.wait || 1600, () => this.showEnd()); }
    if (N.pending && !this.doctrineShown && !st.over) this.showDoctrine();
    this.feedTick();
  }

  renderTrade() {
    const k = this.tradeOpen;
    if (!k || this.st.mode === 'battle') { this.set('hTrade', ''); return; }
    const opts = RES.filter(o => o !== k).map(o => {
      const why = validate(this.st, { p: this.me, type: 'trade', give: k, get: o });
      return `<button class="btn sm" data-act="trade" data-give="${k}" data-get="${o}" ${why ? `aria-disabled="true" data-why="${esc(why)}"` : ''}>${icon(k, 16, 'r-' + k)}${TRADE.lot} ${icon('arrow', 14)} ${icon(o, 16, 'r-' + o)}${tradeGet(this.st, this.me)}</button>`;
    }).join('');
    this.set('hTrade', `<b>Trade ${k}</b>${opts}<small>You get ${tradeGet(this.st, this.me)} for every ${TRADE.lot}. Land of the right kind is always better.</small>`);
  }

  renderTop() {
    const st = this.st, N = this.N;
    if (st.mode === 'battle') {
      const mine = st.soldiers.filter(s => s.n === this.me).length, theirs = st.soldiers.filter(s => s.n !== this.me && s.n > 0).length;
      this.set('hRes', `<div class="vs"><span class="sw" style="--c:${this.col(this.me).base}"></span>${mine} <small>your soldiers</small></div><div class="vs"><span class="sw" style="--c:${this.col(2).base}"></span>${theirs} <small>enemy</small></div>`);
      this.set('hAge', `<div class="age-name">Field battle</div><small>Beat the enemy army</small>`);
      this.set('hClock', `${icon('timer', 18)}<b>${fmtTime(st.tick, TICK_RATE)}</b>`);
      return;
    }
    const inc = N.inc || {};
    const soldiers = st.soldiers.filter(s => s.n === this.me && !ROLES[s.role].ship && !isPlane(s.role)).length, ships = st.squads.filter(q => q.n === this.me && q.ship).length, planes = st.squads.filter(q => q.n === this.me && q.air).length;
    this.set('hRes', RES.map(k => {
      const v = inc[k] || 0, low = k === 'food' && v < 0;
      return `<div class="res tradeable ${low ? 'bad' : ''} ${this.tradeOpen === k ? 'on' : ''}" data-act="tradeopen" data-k="${k}" data-title="${k[0].toUpperCase() + k.slice(1)}" data-tip="${RES_TIP[k]}${k === 'food' ? ` Your army eats ${(inc.upkeep || 0).toFixed(1)} per second.` : ''}${inc.allies ? ` Trade with ${plural(inc.allies, 'ally', 'allies')} brings ${(allyTrade(N)[k] * inc.allies).toFixed(1)} per second.` : ''} Click to trade it away.">${icon(k, 22, 'r-' + k)}<b>${fmt(N.res[k])}</b><small class="${v < 0 ? 'neg' : 'pos'}">${v >= 0 ? '+' : ''}${v.toFixed(1)}</small></div>`;
    }).join('') + `<div class="res army tradeable" data-act="selall" data-title="Army${touch() ? '' : ' (Q)'}" data-tip="${touch() ? 'Tap' : 'Click'} to select every squad.">${icon('people', 22)}<b>${soldiers}</b></div>`
      + (ships ? `<div class="res army tradeable" data-act="selships" data-title="Ships${touch() ? '' : ' (V)'}" data-tip="${touch() ? 'Tap' : 'Click'} to select every ship.">${icon('patrol', 22)}<b>${ships}</b></div>` : '')
      + (planes ? `<div class="res army tradeable" data-act="selplanes" data-title="Planes${touch() ? '' : ' (X)'}" data-tip="${touch() ? 'Tap' : 'Click'} to select every plane.">${icon('fighter', 22)}<b>${planes}</b></div>` : ''));
    // age, and what the next one brings
    let age = `<div class="age-name">${AGES[N.age].name}<span class="wide-only"> Age</span></div>`;
    if (N.ageUp) { const f = 1 - N.ageUp.left / N.ageUp.total; age += `<div class="prog"><i style="width:${(f * 100).toFixed(1)}%"></i></div><small>Advancing to the ${AGES[N.age + 1].name} Age</small>`; }
    else if (N.age < 3) {
      const why = validate(st, { p: this.me, type: 'age' }), cost = ageCost(st, this.me), d = ageDiscounts(st, this.me);
      const off = Math.round((1 - (d.smaller ? 1 - AGE_DISCOUNT.smaller : 1) * (d.known ? 1 - AGE_DISCOUNT.known : 1)) * 100);
      const deal = off ? ` ${off}% off: ${[d.smaller ? 'you hold fewer regions than the leader' : '', d.known ? 'another nation already reached it' : ''].filter(Boolean).join(', and ')}.` : '';
      age += `<button class="btn gold sm" data-act="age" ${why ? 'aria-disabled="true"' : ''} data-title="Advance to the ${AGES[N.age + 1].name} Age (T)" data-tip="Takes ${AGES[N.age + 1].time} seconds. Then you choose a doctrine.${deal}" ${why ? `data-why="${esc(why)}"` : ''}>${icon('age', 16)} ${AGES[N.age + 1].name} ${costHtml(cost)}</button>`;
    } else age += `<small>Top age reached</small>`;
    if (N.age < 3) {
      if (this.ageList === undefined) this.ageList = ageListOpen();
      const next = AGES[N.age + 1].name, items = ageChanges(N.age + 1).filter(c => !c.extra);
      age += `<button class="age-tog" data-act="ageList" aria-expanded="${this.ageList}">${next} brings ${icon('arrow', 12)}</button>`;
      // and the doctrines that age will offer, which follow from the one picked in this age
      const docs = N.pending ? [] : doctrineOffer(N.doctrines, N.age + 1);
      if (this.ageList) age += `<ul class="age-next">${items.map(c => `<li data-title="${esc(c.short)}" data-tip="${esc(c.long)}">${icon(c.icon, 15)}<span>${c.short}</span></li>`).join('')}`
        + (docs.length ? `<li class="sub">Doctrines on offer</li>` + docs.map(d => `<li data-title="${esc(d.name)} (${DOC_KIND[d.kind][0].toLowerCase()})" data-tip="${esc(this.docTip(d))}">${icon(DOC_KIND[d.kind][1], 15)}<span>${d.name}</span></li>`).join('') : '') + `</ul>`;
    }
    this.set('hAge', age);
    // clock and goal
    let goal = '';
    const mode = st.settings.victory;
    const lastStandAt = st.settings.totalWarAt + TOTAL_WAR.lastStandAfter * TICK_RATE;
    if (st.dom) goal = `<span class="warn">${esc(teamLabel(st, st.dom.team))} dominates: ${Math.max(0, dominationHold(st) - Math.floor((st.tick - st.dom.since) / TICK_RATE))} s</span>`;
    else if (st.settings.totalWarAt && !st.totalWar) goal = `<span data-title="Total War" data-tip="Incomes will rise by half and every wall will weaken.">Total War in ${fmtTime(Math.max(0, st.settings.totalWarAt - st.tick), TICK_RATE)}</span>`;
    else if (st.lastStand) goal = `<span class="warn" data-title="Last Stand" data-tip="Walls cannot be repaired, and holding ${Math.round(dominationShare(st) * 100)}% of the map for ${dominationHold(st)} s wins.">Last Stand${st.settings.limitAt ? ': ends in ' + fmtTime(Math.max(0, st.settings.limitAt - st.tick), TICK_RATE) : ''}</span>`;
    else if (st.totalWar) goal = `<span class="warn" data-title="Total War" data-tip="Incomes are up by half and walls are weaker. Next: the Last Stand, when walls crumble for good.">Total War: Last Stand in ${fmtTime(Math.max(0, lastStandAt - st.tick), TICK_RATE)}</span>`;
    else if (st.tutorial && st.tutorial.target >= 0) goal = `Take ${esc(st.map.regions[st.tutorial.target].name)}`;
    else goal = mode === 'endless' ? 'Endless' : mode === 'domination' ? `Hold ${Math.round(DOMINATION.share * 100)}% of the map` : 'Take every rival capital';
    this.set('hClock', `${icon('timer', 18)}<b>${fmtTime(st.tick, TICK_RATE)}</b><small>${goal}</small>`);
  }

  // A panel is left as it is while one of its buttons is held down: a press on a button that was replaced would do nothing.
  set(id, html) { const el = this.$(id); if (el._h !== html && !el.contains(this.held)) { el._h = html; el.innerHTML = html; } }
  col(n) { return NATION_COLORS[this.game.colorOf[n] ?? 0]; }

  // ---------------------------------------------------------------- context panel
  selectionChanged() { this.ctxKey = ''; this.renderCtx(); this.renderHint(); }

  renderCtx() {
    const st = this.st, ui = this.game.ui;
    const el = this.$('hCtx');
    if (ui.selected.size) { this.set('hCtx', this.squadPanel()); el.classList.add('on'); return; }
    if (ui.region >= 0) { this.set('hCtx', this.regionPanel(ui.region)); el.classList.add('on'); return; }
    el.classList.remove('on'); this.set('hCtx', '');
  }

  closeBtn() { return `<button class="btn icon xs close" data-act="deselect" aria-label="Deselect" data-title="Deselect${touch() ? '' : ' (Esc)'}" data-tip="">${icon('close', 14)}</button>`; }

  squadPanel() {
    const st = this.st, groups = {};
    for (const id of this.game.ui.selected) { const sq = st._sq.get(id); if (!sq) continue; (groups[sq.role] = groups[sq.role] || []).push(sq); }
    const N = this.N;
    let rows = '';
    for (const role of ALL_ROLES) {
      const list = groups[role]; if (!list) continue;
      const plane = isPlane(role), ship = ROLES[role].ship || plane, alive = list.reduce((a, s) => a + (ship ? (s._m[0] ? s._m[0].hp / s._m[0].mhp : 0) : s._m.length), 0), size = list.reduce((a, s) => a + s.size, 0);
      const states = new Set(list.map(s => s.st));
      const doing = plane ? this.planesDoing(list) : ship ? this.shipsDoing(list) : states.has('rout') ? 'Retreating' : states.has('fight') ? 'Fighting' : states.has('move') ? 'Marching' : states.has('reform') ? 'Regrouping' : 'Waiting', dazed = list.filter(q => shaken(st, q)).length;
      const info = ROLE_INFO[role];
      rows += `<div class="sqrow" data-title="${UNIT_NAMES[role][N.age]}" data-tip="${info.blurb} Strong against ${info.strong}; weak against ${info.weak}.">
        <span class="role r-${role}">${icon(role, 20)}</span>
        <span class="nm">${list.length > 1 ? list.length + ' × ' : ''}${UNIT_NAMES[role][N.age]}<small>${doing}${dazed ? `, ${dazed < list.length ? dazed + ' ' : ''}shaken` : ''}</small></span>
        <span class="hp"><i style="width:${(alive / size * 100).toFixed(0)}%"></i></span><span class="cnt">${ship ? Math.ceil(alive / size * 100) + '%' : `${alive}/${size}`}</span></div>`;
    }
    const count = roles => roles.reduce((a, r) => a + (groups[r] || []).length, 0), fleet = count(SHIP_ORDER), wing = count(AIR_ORDER), land = Object.values(groups).reduce((a, l) => a + l.length, 0) - fleet - wing;
    const have = what => st.squads.some(q => q.n === this.me && q[what]), ships = have('ship'), planes = have('air'), airOnly = wing && !land && !fleet;
    const how = airOnly ? `${touch() ? 'Tap' : 'Right-click'} an enemy squad or town inside the ring. They attack once, then fly home to rearm. ${touch() ? 'Tap' : 'Right-click'} another of your Airfields to move them there.`
      : land ? (touch() ? 'Tap the map to send them. They fight anything hostile on the way.' : 'Right-click the map to attack-move there. Ctrl+right-click marches without stopping to fight.')
      : `${touch() ? 'Tap' : 'Right-click'} water to sail, an enemy to attack, your own boat to escort. Wait off an enemy harbour to blockade it.`;
    return `<div class="ctx-h"><b>${[land ? plural(land, 'squad') : '', fleet ? plural(fleet, 'ship') : '', wing ? plural(wing, 'plane') : ''].filter(Boolean).join(', ')} selected</b>${this.closeBtn()}</div>${rows}
      <div class="row">
        ${airOnly ? `<button class="btn sm" data-act="hold" data-title="Fly home (H)" data-tip="">${icon('airfield', 16)} Fly home</button>`
          : `<button class="btn sm" data-act="hold" data-title="Hold (H)" data-tip="They still ${land ? 'fight anything that comes close' : 'fire at anything in range'}.${wing ? ' Planes fly home.' : ''}">${icon('hold', 16)} Hold</button>`}
        <button class="btn sm" data-act="selall" data-title="Whole army (Q)" data-tip="">${icon('people', 16)} ${ships || planes ? 'Army' : 'All'}</button>
        ${ships ? `<button class="btn sm" data-act="selships" data-title="All ships (V)" data-tip="">${icon('patrol', 16)} Ships</button>` : ''}
        ${planes ? `<button class="btn sm" data-act="selplanes" data-title="All planes (X)" data-tip="">${icon('fighter', 16)} Planes</button>` : ''}
      </div>
      <div class="tiny howto">${how}</div>`;
  }
  // what a group of ships is up to, in a word: the most pressing thing any of them does
  shipsDoing(list) {
    const st = this.st, w = st.map.w, sea = d => ({ x: (d % w) + 0.5, y: Math.floor(d / w) + 0.5 });
    const off = q => q.order.kind === 'idle' && st.regions.some(R => { if (!R.blk || !R.blk.on || R.blk.by !== q.n) return false; const d = sea(st.map.regions[R.id].dock); return Math.hypot(d.x - q.x, d.y - q.y) <= BLOCKADE.radius; });
    if (list.some(q => q.st === 'fight')) return 'Fighting';
    if (list.some(off)) return 'Blockading';
    if (list.some(q => q.order.esc)) return 'Escorting';
    if (list.some(q => q.order.kind === 'move')) return 'Sailing';
    if (list.some(q => st.tick - q.hitT < 5 * TICK_RATE)) return 'Firing';
    return list.some(q => q._m[0] && q._m[0].hp < q._m[0].mhp && berth(st, q)) ? 'Under repair' : 'Waiting';
  }

  // the same for planes
  planesDoing(list) {
    const parked = list.filter(q => q.st === 'park'), out = list.filter(q => q.st === 'out'), wait = parked.filter(q => q.arm > 0);
    if (out.length) return out.some(q => q.order.tgt < 0 && q.wait) ? 'Circling' : 'Flying out';
    if (parked.length < list.length) return 'Flying home';
    if (wait.length === list.length) return `Rearming, ${Math.ceil(Math.min(...wait.map(q => q.arm)) / TICK_RATE)} s`;
    return wait.length ? `${parked.length - wait.length} of ${list.length} ready` : 'Ready';
  }

  // A building's description with this nation's numbers filled in (they rise with the Industrial Age and Mercantilism).
  buildingTip(kind, n) {
    const st = this.st, m = buildingYieldMult(st, n, kind);
    let t = BUILDINGS[kind].desc.replace('{rate}', (ECON_YIELD.base * m).toFixed(1)).replace('{gold}', (HARBOUR_YIELD.gold * m).toFixed(1)).replace('{food}', (HARBOUR_YIELD.food * m).toFixed(1));
    if (kind === 'barracks' && perk(st, n, 'fieldRefill')) t += ` In your own land they also refill anywhere, one soldier every ${fieldRefillTime(st, n, true)} seconds.`;
    const goods = tradeGoods(st, n);
    if (goods && (kind === 'market' || kind === 'harbour')) t += ` World Trade: it also brings in Food and Wood, ${Math.round(goods * 100)}% of its Gold each.`;
    return t;
  }

  regionPanel(rid) {
    const st = this.st, R = st.regions[rid], M = st.map.regions[rid], me = this.me, N = this.N;
    const own = R.owner === me, neutral = R.owner === 0;
    const yieldNow = REGION_YIELD * LEVEL_MULT[R.level] * (M.rich ? RICH_MULT : 1), top = Math.max(R.level, maxLevel(st, R.owner > 0 ? R.owner : me));
    const ownerName = neutral ? (R.camp ? 'Bandit camp' : 'Unclaimed village') : own ? 'Your land' : nameOf(st, R.owner);
    const shelled = underFire(st, R), shut = blockaded(st, R), by = shut ? (R.blk.by === me ? 'you' : esc(esc(nameOf(st, R.blk.by)))) : '';
    let html = `<div class="ctx-h"><b>${esc(M.name)}</b><span class="tag" style="--c:${neutral ? '#b9ad97' : this.col(R.owner).base}">${esc(ownerName)}</span>${this.closeBtn()}</div>
      <div class="facts"><span data-title="${cap(M.type)} a second" data-tip="">${icon(M.type, 18)} +${(yieldNow * (shelled ? SHIPS.shelled.income : 1)).toFixed(1)}/s ${M.rich ? '<b class="rich">Rich</b>' : ''}</span>
      ${shelled ? `<span class="bad" data-title="Under fire from the sea" data-tip="It earns half until the shelling stops.">${icon('gunship', 16)} Shelled</span>` : ''}
      ${halted(st, R) ? `<span class="bad" data-title="All work stopped" data-tip="No building, recruiting or refilling here for another ${Math.ceil(AIR.stun.town - (st.tick - R.bomb) / TICK_RATE)} seconds.">${icon('bomber', 16)} Bombed</span>` : ''}
      <span data-title="Town level ${R.level} of ${top}" data-tip="Towns grow when no fighting is nearby. Each level adds yield and militia.${top < 4 ? ` Level 4 comes with the ${AGES[2].name} Age.` : ''}">${('<i class="star on">' + icon('star', 14) + '</i>').repeat(R.level)}${('<i class="star">' + icon('star', 14) + '</i>').repeat(top - R.level)}</span>
      ${R.capital ? `<span>${icon('crown', 16)} Capital</span>` : ''}</div>`;
    const slots = slotsOf(st, R), extra = bigTownSlot(st, R), base = slots - extra;
    if (base > 1) html += `<div class="slotnote ${base === 3 ? 'gold' : ''}" data-title="${base === 3 ? 'Stronghold' : 'Contested ground'}" data-tip="Most regions hold one building.">${icon('barracks', 14)} ${base === 3 ? 'Stronghold' : 'Contested'}: ${base} building slots</div>`;
    if (extra && !R.capital) html += `<div class="slotnote" data-title="Level 4 town" data-tip="In the ${AGES[3].name} Age a level 4 town holds one more building.">${icon('barracks', 14)} Level 4 town: +${extra} building slot</div>`;
    if (!R.capital && (R.buildings.length || slots > 1)) {
      html += `<div class="blist">` + R.buildings.map(b => `<span data-title="${BUILDINGS[b].name}" data-tip="${b === 'harbour' && shut ? `Blockaded by ${by}: no income, and troops can neither board nor land until the ships are driven off.` : esc(this.buildingTip(b, R.owner))}">${icon(b, 16)} ${BUILDINGS[b].name}${ECON[b] ? ` <small>+${econYield(st, R, b).toFixed(1)} ${ECON[b]}/s${this.goodsNote(R, b)}</small>` : b === 'harbour' ? shut ? ' <small class="bad">Blockaded</small>' : ` <small>${perSec(harbourYield(st, R))}/s${this.goodsNote(R, b)}</small>` : b === 'airfield' && own ? ` <small>${planesAt(st, rid)} of ${AIR.perField} planes</small>` : ''}</span>`).join('')
        + (R.build ? '' : '<span class="empty">' + '<i></i>'.repeat(Math.max(0, slots - R.buildings.length)) + '</span>') + `</div>`;
    }
    if (R.hp > 0 && R.mhp > 0) html += `<div class="bar2" data-title="Walls" data-tip="While the walls stand the town cannot be captured. Siege units wreck walls fastest."><i style="width:${(R.hp / R.mhp * 100).toFixed(0)}%"></i><span>${Math.ceil(R.hp)} / ${Math.ceil(R.mhp)}</span></div>`;
    if (R.claim) html += `<div class="bar2 gold"><i style="width:${((1 - R.claim.left / R.claim.total) * 100).toFixed(0)}%"></i><span>Claiming…</span></div>`;
    if (R.build) html += `<div class="bar2 ${halted(st, R) ? 'idle' : 'gold'}"><i style="width:${((1 - R.build.left / R.build.total) * 100).toFixed(0)}%"></i><span>${halted(st, R) ? `${BUILDINGS[R.build.kind].name}: work stopped` : `Building ${BUILDINGS[R.build.kind].name}…`}</span></div>`;
    if (neutral) {
      const why = validate(st, { p: me, type: 'claim', region: rid });
      html += `<div class="row"><button class="btn gold" data-act="claim" ${why ? 'aria-disabled="true"' : ''} data-title="Claim ${esc(M.name)} (C)" data-tip="Takes ${Math.round(claimTicks(st, me, TICK_RATE) / TICK_RATE * 10) / 10} seconds.${perk(st, me, 'claimReach') >= 2 ? ' You can claim up to two regions from your border.' : ''}" ${why ? `data-why="${esc(why)}"` : ''}>${icon('claim', 18)} Claim ${costHtml(claimCost(st, me))}</button></div>`;
    } else if (own) {
      if (R.level < LEVEL_MULT.length - 1) {   // at the top level for this age the button stays, saying when the town can grow on
        const why = validate(st, { p: me, type: 'develop', region: rid }), gain = Math.round((LEVEL_MULT[R.level + 1] / LEVEL_MULT[R.level] - 1) * 100);
        const econ = R.buildings.filter(b => ECON[b]).map(b => BUILDINGS[b].name);
        html += `<div class="row"><button class="btn sm" data-act="develop" ${why ? 'aria-disabled="true"' : ''} data-title="Develop to level ${R.level + 1} (E)" data-tip="Grows it now: +${gain}% yield${econ.length ? ' (its ' + econ.join(' and ') + ' too)' : ''} and a bigger militia." ${why ? `data-why="${esc(why)}"` : ''}>${icon('star', 16)} Develop<span class="costs">${costHtml(developCost(st, me, R))}</span></button></div>`;
      }
      const free = freeSlots(st, R);
      if (free > 0 && !R.build) {
        const head = slots === 1 ? 'Build (one per region)' : `Build (${free} of ${slots} slots free)`;
        html += `<div class="sub">${head}</div><div class="row wrap">` + Object.entries(BUILDINGS).filter(([k, B]) => (!B.coastal || M.pier >= 0) && !has(R, k) && N.age >= (B.age || 0)).map(([k, B]) => {
          const why = validate(st, { p: me, type: 'build', region: rid, kind: k });
          const adds = ECON[k] ? ` Here: +${econYield(st, R, k).toFixed(1)} ${ECON[k]} per second now.` : k === 'harbour' ? ` Here: ${perSec(harbourYield(st, R))} per second now.` : '';
          return `<button class="btn sm" data-act="build" data-kind="${k}" ${why ? 'aria-disabled="true"' : ''} data-title="${B.name} (${B.key})" data-tip="${esc(this.buildingTip(k, me))}${adds}" ${why ? `data-why="${esc(why)}"` : ''}>${icon(k, 18)} ${B.name}<span class="costs">${costHtml(buildingCost(st, me, k))}</span></button>`;
        }).join('') + `</div>`;
      }
      const wing = has(R, 'airfield') ? st.squads.filter(q => q.air && q.n === me && q.home === rid) : [];
      if (wing.length) html += `<div class="row"><button class="btn sm gold" data-act="selfield" data-title="Select these planes" data-tip="">${icon('fighter', 16)} Select ${plural(wing.length, 'plane')}<span class="costs">${this.planesDoing(wing)}</span></button></div>`;
      const canRecruit = R.capital || has(R, 'airfield') || has(R, 'barracks') || has(R, 'workshop') || has(R, 'harbour');
      if (canRecruit) {
        const roles = [...(R.capital || has(R, 'barracks') ? ['line', 'ranged', 'shock'] : []), ...(has(R, 'workshop') ? ['siege'] : []), ...(has(R, 'harbour') ? SHIP_ORDER : []), ...(has(R, 'airfield') && N.age >= AIR.age ? AIR_ORDER : [])];
        if (roles.length) html += `<div class="sub">Recruit</div><div class="row wrap">` + roles.map(role => {
          const why = validate(st, { p: me, type: 'recruit', region: rid, role }), info = ROLE_INFO[role];
          return `<button class="btn sm unit" data-act="recruit" data-role="${role}" ${why ? 'aria-disabled="true"' : ''} data-title="${UNIT_NAMES[role][N.age]} (${info.key})" data-tip="${info.blurb} Strong against ${info.strong}; weak against ${info.weak}.${ROLES[role].ship || isPlane(role) ? '' : ` Squad of ${squadSize(st, me, role)}.`}" ${why ? `data-why="${esc(why)}"` : ''}><span class="role r-${role}">${icon(role, 18)}</span>${UNIT_NAMES[role][N.age]}<span class="costs">${costHtml(recruitCost(st, me, role))}</span></button>`;
        }).join('') + `</div>`;
        if (R.queue.length) html += `<div class="queue${halted(st, R) ? ' idle' : ''}">${R.queue.map((q, i) => `<span class="qi r-${q.role}" title="${UNIT_NAMES[q.role][N.age]}">${icon(q.role, 16)}${i === 0 ? `<i style="width:${((1 - q.left / q.total) * 100).toFixed(0)}%"></i>` : ''}</span>`).join('')}</div>`;
        const rally = N.rally;
        if (roles.some(r => !isPlane(r))) html += `<div class="tiny">${roles.every(r => ROLES[r].ship || isPlane(r)) ? 'New ships wait at the dock, or sail to a rally flag on the water.' : rally ? 'New squads march to your rally flag.' : 'New squads wait at the town.'} <a href="#" data-act="rally">${rally ? 'Clear rally flag' : touch() ? 'Set rally flag, then tap the map' : 'Set rally flag (R, then click)'}</a></div>`;
      }
    } else {
      const war = atWar(st, me, R.owner);
      html += `<div class="tiny">${war ? `At war. Select squads, then ${touch() ? 'tap' : 'right-click'} this town to attack.` : `You are at peace with ${esc(nameOf(st, R.owner))}. Declare war from the Nations panel to attack.`}</div>`;
    }
    return html;
  }

  renderHint() {
    const st = this.st, ui = this.game.ui;
    const t = s => `<span>${s}</span>`, k = (keys, what) => `<span>${kbd(keys)} ${what}</span>`;
    let h = '';
    if (touch()) h = this.rallyMode ? t('Tap the map to place your rally flag.') : ui.selected.size ? t(this.game.only('air') ? 'Tap an enemy to attack' : this.game.only('ship') ? 'Tap to sail or attack' : 'Tap the map to send your squads') + (this.game.only('air') ? '' : t('Tap a flag to add or swap a squad')) : t('Tap a flag to select a squad') + t('Tap the army count to select them all') + t('Drag to move, pinch to zoom');
    else if (st.mode === 'battle') h = ui.selected.size ? t('Right-click to send your squads') + t('Shift-click adds a squad') + k('H', 'holds') : t('Click a flag to select a squad') + k('Q', 'selects your whole army') + t('Drag to move, scroll to zoom');
    else if (this.rallyMode) h = t('Click the map to place your rally flag.') + k('Esc', 'cancels');
    else if (this.game.only('air')) h = t('Right-click an enemy to attack') + k('H', 'fly home') + k('X', 'all planes') + k('Esc', 'deselects');
    else if (this.game.only('ship')) h = t('Right-click to sail or attack') + k('H', 'holds') + k('V', 'all ships') + k('Esc', 'deselects');
    else if (ui.selected.size) h = t('Right-click to attack-move') + t('Ctrl+right-click to march') + k('H', 'holds') + k('Esc', 'deselects');
    else if (ui.region >= 0) h = k('C', 'claim') + k('E', 'develop') + k('B F K G P O L I', 'build') + k('1–8', 'recruit') + k('T', 'next age');
    else h = t('Click a region to claim or build') + t('Click a flag to select a squad') + k('Q', 'whole army') + t('Drag to move');
    this.set('hHint', h);
  }

  // ---------------------------------------------------------------- actions
  onClick(e) {
    const b = e.target.closest('[data-act]'); if (!b) return;
    e.preventDefault();
    if (b.getAttribute('aria-disabled') === 'true') { this.game.audio && this.game.audio.ui('deny'); this.flashWhy(b); return; }
    const act = b.dataset.act, rid = this.game.ui.region, g = this.game;
    this.game.audio && this.game.audio.ui('click');
    switch (act) {
      case 'claim': g.send({ type: 'claim', region: rid }); break;
      case 'build': g.send({ type: 'build', region: rid, kind: b.dataset.kind }); break;
      case 'develop': g.send({ type: 'develop', region: rid }); break;
      case 'recruit': g.send({ type: 'recruit', region: rid, role: b.dataset.role }); break;
      case 'age': g.send({ type: 'age' }); break;
      case 'tradeopen': this.tradeOpen = this.tradeOpen === b.dataset.k ? null : b.dataset.k; this.renderTrade(); break;
      case 'trade': g.send({ type: 'trade', give: b.dataset.give, get: b.dataset.get }); break;
      case 'hold': g.hold(); break;
      case 'selall': g.selectAll(); break;
      case 'selships': g.selectAll('ship'); break;
      case 'selplanes': g.selectAll('air'); break;
      case 'selfield': g.selectAll('air', rid); break;
      case 'deselect': g.ui.selected.clear(); g.ui.region = -1; this.selectionChanged(); this.hideTip(); break;
      case 'rally': if (this.N.rally) g.send({ type: 'rally', x: null }); else this.startRally(); break;
      case 'pause': g.session.paused = !g.session.paused; this.pauseChanged(); break;
      case 'sound': if (g.audio) { g.audio.toggle(); this.$('hSound').innerHTML = icon(g.audio.muted ? 'mute' : 'sound', 22); } break;
      case 'menu': this.openMenu(); break;
      case 'goto': { const M = this.st.map.regions[+b.dataset.at]; if (M) { g.renderer.centerOn(M.cx, M.cy); g.cameraMoved(); } break; }
      case 'diplo': this.openDiplomacy(); break;
      case 'ageList': this.ageList = !this.ageList; rememberAgeList(this.ageList); break;
      case 'doctrine': g.send({ type: 'doctrine', id: b.dataset.id }); this.closeModal(); this.doctrineShown = false; this.doctrineDone = this.N.age; break;
      case 'resume': this.closeModal(); g.session.paused = false; this.pauseChanged(); break;
      case 'quit': this.closeModal(); g.onExit && g.onExit('menu'); break;
      case 'rematch': this.closeModal(); g.onExit && g.onExit('rematch'); break;
      case 'save': g.onExit && g.onExit('save'); break;
      case 'load': g.onExit && g.onExit('load'); break;
      case 'surrender': if (confirm('Surrender this match?')) { g.send({ type: 'surrender' }); this.closeModal(); } break;
      case 'dip': g.send({ type: 'diplo', target: +b.dataset.n, action: b.dataset.a }); this.later(150, () => this.openDiplomacy()); break;
      case 'offer': g.send({ type: 'diplo', target: +b.dataset.n, action: b.dataset.a }); b.closest('.offer')?.remove(); break;
      case 'closemodal': this.closeModal(); break;
    }
    this.later(60, () => { this.ctxKey = ''; this.renderCtx(); this.renderTop(); this.renderTrade(); });
  }
  flashWhy(b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); const why = b.getAttribute('data-why'); if (why) this.toast(why, 'bad'); }

  startRally() {
    this.rallyMode = true; this.renderHint();
    const c = this.game.canvas;
    const once = e => {
      if (e.button !== 0) return;
      e.stopPropagation();
      const r = c.getBoundingClientRect(), [wx, wy] = this.game.renderer.toWorld(e.clientX - r.left, e.clientY - r.top);
      this.game.send({ type: 'rally', x: +wx.toFixed(2), y: +wy.toFixed(2) });
      this.rallyMode = false; this.renderHint();
      c.removeEventListener('pointerdown', once, true);
    };
    c.addEventListener('pointerdown', once, { capture: true, signal: this.ac.signal });
  }

  onKey(e, k) {
    if (this.modalOpen) { if (k === 'escape' && this.modalClosable) { this.closeModal(); if (this.game.session.canPause) { this.game.session.paused = false; this.pauseChanged(); } return true; } return true; }
    const st = this.st, g = this.game, rid = g.ui.region;
    if (k === 's' && (e.ctrlKey || e.metaKey)) {
      if (st.mode === 'sp' && !g.options.test) g.onExit && g.onExit('save'); else this.toast(st.mode === 'mp' ? 'Multiplayer matches are not saved.' : 'This match cannot be saved.', 'bad');
      return true;
    }
    if (k === 'escape' && this.tradeOpen) { this.tradeOpen = null; this.renderTrade(); this.renderTop(); return true; }
    if (k === 't') { this.clickAct('age'); return true; }
    if (k === 'm') { this.clickAct('sound'); return true; }
    if (k === 'n' && st.mode === 'sp') { this.openDiplomacy(); return true; }
    if (k === 'r' && st.mode !== 'battle') { if (this.N.rally) g.send({ type: 'rally', x: null }); else this.startRally(); return true; }
    const roleKeys = { 1: 'line', 2: 'ranged', 3: 'shock', 4: 'siege', 5: 'patrol', 6: 'gunship', 7: 'fighter', 8: 'bomber' };
    if (roleKeys[k] && st.mode !== 'battle') {
      let target = rid;
      if (target < 0 || st.regions[target].owner !== this.me) target = this.N.capital;
      const plane = isPlane(roleKeys[k]), yard = plane ? 'airfield' : ROLES[roleKeys[k]].ship ? 'harbour' : roleKeys[k] === 'siege' ? 'workshop' : '';
      if (yard && !has(st.regions[target], yard)) {   // the one with the least to do, for ships the way out open, for planes with room
        const list = st.regions.filter(R => R.owner === this.me && has(R, yard)).sort((a, b) => (plane ? roomAt(st, b) - roomAt(st, a) : 0) || (blockaded(st, a) ? 1 : 0) - (blockaded(st, b) ? 1 : 0) || a.queue.length - b.queue.length);
        if (list.length) target = list[0].id;
      }
      const why = validate(st, { p: this.me, type: 'recruit', region: target, role: roleKeys[k] });
      if (why) { this.toast(why, 'bad'); g.audio && g.audio.ui('deny'); }
      else { g.send({ type: 'recruit', region: target, role: roleKeys[k] }); g.audio && g.audio.ui('click'); }
      return true;
    }
    if (rid >= 0) {
      const map = { c: ['claim'], b: ['build', 'barracks'], f: ['build', 'fort'], g: ['build', 'workshop'], e: ['develop'] };
      const a = map[k] || (k === 'k' ? ['build', 'market'] : k === 'p' ? ['build', 'harbour'] : k === 'o' ? ['build', 'farm'] : k === 'l' ? ['build', 'lumber'] : k === 'i' ? ['build', 'airfield'] : null);
      if (a) {
        const cmd = a[0] === 'build' ? { type: 'build', region: rid, kind: a[1] } : { type: a[0], region: rid };
        const why = validate(st, { p: this.me, ...cmd });
        if (why) { this.toast(why, 'bad'); g.audio && g.audio.ui('deny'); } else { g.send(cmd); g.audio && g.audio.ui('click'); }
        return true;
      }
    }
    return false;
  }
  clickAct(act) { const b = this.root.querySelector(`[data-act="${act}"]`); if (b) b.click(); }

  notice(text) { const el = this.$('hNotice'); el.textContent = text || ''; el.classList.toggle('on', !!text); }
  pauseChanged() { const b = this.$('hPause'); if (b) b.innerHTML = icon(this.game.session.paused ? 'play' : 'pause', 22); this.set('hBanner', this.game.session.paused ? '<div class="big">PAUSED</div>' : ''); }
  hover() {}
  cameraMoved() {}

  // ---------------------------------------------------------------- events, feed, banners, toasts
  events(list) {
    const st = this.st, me = this.me;
    for (const e of list) {
      if (e.type === 'feed') this.pushFeed(e.text, e.kind, e.n, e.at);
      else if (e.type === 'refused' && e.p === me) this.toast(e.why, 'bad');
      else if (e.type === 'age' && e.n === me) this.announce(`${AGES[e.age].name.toUpperCase()} AGE`, 'Choose a doctrine.');
      else if (e.type === 'age' && e.n !== me) this.announce(`${nameOf(st, e.n)} reaches the ${AGES[e.age].name} Age`, '', 'small');
      else if (e.type === 'totalWar') this.announce('TOTAL WAR', 'Incomes +50%. Every wall is weakened.');
      else if (e.type === 'lastStand') this.announce('LAST STAND', `Walls crumble and cannot be repaired. Hold ${Math.round(dominationShare(st) * 100)}% of the map to win.`, 'red');
      else if (e.type === 'war' && (e.a === me || e.b === me)) this.announce('WAR', e.reason || '', 'red');
      else if (e.type === 'eliminated') this.announce(e.n === me ? 'YOUR CAPITAL HAS FALLEN' : `${nameOf(st, e.n).toUpperCase()} HAS FALLEN`, '', e.n === me ? 'red' : '');
      else if (e.type === 'offer' && e.to === me) this.offer(e);
      else if (e.type === 'recruited' && e.n === me) this.miniDirty = true;
      else if (e.type === 'loot' && e.n === me) this.game.renderer.fx.text(e.x, e.y - 1, e.text, '#ffd24a');
      else if (e.type === 'landed' && e.n !== me && atWar(st, me, e.n)) this.enemyLanding(e);
      else if (e.type === 'blockade' && (e.n === me || e.by === me)) this.blockade(e);
      else if (e.type === 'cut' && e.n === me && e.planes) this.toast(`${e.count === 1 ? 'A plane' : e.count + ' planes'} can't reach that, so ${e.count === 1 ? 'it stays' : 'they stay'} at the Airfield.`, 'bad');
      else if (e.type === 'cut' && e.n === me && e.ships) this.toast(`${e.count === 1 ? 'A ship' : e.count + ' ships'} can't reach that, so ${e.count === 1 ? 'it sails' : 'they sail'} as near as ${e.count === 1 ? 'it' : 'they'} can.`, 'bad');
      else if (e.type === 'cut' && e.n === me) this.toast(`${e.count === 1 ? 'A squad' : e.count + ' squads'} can't get there, so ${e.count === 1 ? 'it goes' : 'they go'} as near as ${e.count === 1 ? 'it' : 'they'} can.${e.harbour ? '' : ' Build a harbour (P) to ship troops across water.'}`, 'bad');
      if (e.type === 'captured' || e.type === 'claimed') this.miniDirty = true;
    }
  }
  // a blockade of our harbour, or by our ships, begins or ends
  blockade(e) {
    const st = this.st, M = st.map.regions[e.region], mine = e.n === this.me;
    this.pushFeed(mine ? (e.on ? `${nameOf(st, e.by)} blockades ${M.name}.` : `${M.name} is open again.`) : e.on ? `Your ships blockade ${M.name}.` : `Your blockade of ${M.name} is over.`, mine === e.on ? 'war' : 'peace', e.on ? e.by : e.n, e.region);
    if (!e.on) return;
    this.ping(e.region, e.by, e);
    if (mine && this.game.audio) this.game.audio.ui('alarm');
  }
  // an enemy boat beached on our land: say where, at most once a region every 20 seconds
  enemyLanding(e) {
    const st = this.st, m = st.map, rid = m.region[Math.floor(e.y) * m.w + Math.floor(e.x)], R = st.regions[rid];
    if (!R || R.owner !== this.me) return;
    this._landed = this._landed || new Map();
    if (this.t - (this._landed.get(rid) || -1e9) < 20000) return;
    this._landed.set(rid, this.t);
    this.pushFeed(`${nameOf(st, e.n)} landed troops at ${m.regions[rid].name}.`, 'war', e.n, rid);
    this.ping(rid, e.n);
    this.game.audio && this.game.audio.ui('alarm');
  }
  // A town of ours with an enemy at the gates: say so when the attack starts (after 20 quiet seconds there),
  // ring it on the minimap, and sound the alarm unless the town is already on screen.
  watchTowns() {
    const st = this.st, me = this.me, m = st.map;
    if (st.mode === 'battle' || st.over || !this.N.alive) return;
    const quiet = this._quiet || (this._quiet = new Map());
    for (const R of st.regions) {
      if (R.owner !== me || st.tick - R.fight > TICK_RATE) continue;
      const M = m.regions[R.id];
      let foe = null, best = 10 * 10;
      for (const sq of st.squads) {
        if (sq.ab || !hostile(st, me, sq.n)) continue;
        if (sq.air && sq.st === 'park') continue;
        const d = (sq.x - M.cx) ** 2 + (sq.y - M.cy) ** 2 + (sq.ship ? 0 : sq.air ? 64 : 36);   // land squads count within 8 tiles, ships within 10, planes within 6
        if (d < best) { best = d; foe = sq; }
      }
      if (!foe) continue;
      const last = quiet.get(R.id); quiet.set(R.id, this.t);
      if (last !== undefined && this.t - last < 20000) continue;
      this.pushFeed(foe.n === 0 ? `Bandits are raiding ${M.name}.` : `${nameOf(st, foe.n)} is ${foe.ship ? 'shelling' : foe.air ? 'bombing' : 'attacking'} ${M.name}.`, 'war', foe.n, R.id);
      this.ping(R.id, foe.n);
      if (!this.onScreen(M.cx, M.cy) && this.t - (this._alarmAt || -1e9) > 6000) { this._alarmAt = this.t; this.game.audio && this.game.audio.ui('alarm'); }
    }
  }
  onScreen(x, y) { const r = this.game.renderer, [sx, sy] = r.toScreen(x, y); return sx > 0 && sy > 0 && sx < r.w && sy < r.h; }
  ping(rid, n, at) {
    const M = this.st.map.regions[rid];
    this.pings.push({ x: at ? at.x : M.cx, y: at ? at.y : M.cy, t: this.t, c: n > 0 ? this.col(n).base : '#5d554a' });
    if (this.pings.length > 6) this.pings.shift();
  }
  pushFeed(text, kind, n, at = -1) {
    const f = this.$('hFeed');
    const d = document.createElement('div');
    d.className = 'fi ' + (kind || '');
    const c = n > 0 ? this.col(n).base : '#ffd24a';
    d.innerHTML = `<i style="background:${c}"></i>${esc(text)}`;
    if (at >= 0) { d.classList.add('go'); d.dataset.act = 'goto'; d.dataset.at = at; }
    d._t = this.t;
    f.prepend(d);
    while (f.children.length > 6) f.lastChild.remove();
  }
  feedTick() { for (const d of this.$('hFeed').children) d.classList.toggle('old', this.t - d._t > 9000); }
  announce(title, sub, cls = '') {
    this.set('hBanner', `<div class="big ${cls}">${esc(title)}</div>${sub ? `<div class="subt">${esc(sub)}</div>` : ''}`);
    clearTimeout(this._ann); this._ann = this.later(3200, () => this.set('hBanner', this.game.session.paused ? '<div class="big">PAUSED</div>' : ''));
    this.game.audio && this.game.audio.ui(cls === 'red' ? 'alarm' : 'fanfare');
  }
  toast(text, cls) {
    const el = document.createElement('div'); el.className = 'toast ' + (cls || ''); el.textContent = text;
    this.root.appendChild(el); setTimeout(() => el.classList.add('out'), 2200); setTimeout(() => el.remove(), 2700);
  }
  offer(e) {
    const st = this.st, from = st.nations[e.from];
    const el = document.createElement('div'); el.className = 'card offer';
    el.innerHTML = `<b>${esc(from.name)}</b> offers ${e.kind === 'peace' ? 'peace' : 'an alliance'}.<div class="row"><button class="btn sm gold" data-act="offer" data-a="accept" data-n="${e.from}">Accept</button><button class="btn sm" data-act="offer" data-a="decline" data-n="${e.from}">Decline</button></div>`;
    this.root.appendChild(el); setTimeout(() => el.remove(), 20000);
  }

  // ---------------------------------------------------------------- minimap
  // A small copy of the painted map with each nation's land washed in its colour, squads as dots and the view's
  // frame. The base is redrawn only when territory changes.
  drawMini() {
    const st = this.st, m = st.map, g = this.miniG, c = this.mini, R = this.game.renderer, toy = R && R.little, plate = R && (toy || R.plate);
    const sx = c.width / m.w, sy = c.height / m.h;
    if (this.miniDirty || this.miniVer !== st.terrVer || !this.miniBase || (plate && !this.miniPlate)) {
      this.miniVer = st.terrVer; this.miniDirty = false; this.miniPlate = !!plate;
      const b = this.miniBase || (this.miniBase = document.createElement('canvas'));
      b.width = c.width; b.height = c.height;
      const bg = b.getContext('2d'); bg.imageSmoothingEnabled = true; bg.imageSmoothingQuality = 'high';
      // the land in each owner's colour, one pixel a tile, then scaled up smoothly over the map
      const own = document.createElement('canvas'); own.width = m.w; own.height = m.h;
      const og = own.getContext('2d'), img = og.createImageData(m.w, m.h);
      const water = [74, 165, 226], land = { 2: [236, 214, 150], 3: [146, 196, 108], 4: [98, 160, 84], 5: [184, 196, 118], 6: [160, 164, 170] };
      for (let i = 0; i < m.w * m.h; i++) {
        const t = m.tiles[i], r = m.region[i], o = r >= 0 ? st.regions[r].owner : 0;
        if (plate) { if (o > 0 && t > 1) { const hex = NATION_COLORS[this.game.colorOf[o] ?? 0].base, n = parseInt(hex.slice(1), 16); img.data.set([(n >> 16) & 255, (n >> 8) & 255, n & 255, toy ? 120 : t === 6 ? 70 : 150], i * 4); } continue; }
        let c3 = t <= 1 ? water : land[t];
        if (o > 0) { const hex = NATION_COLORS[this.game.colorOf[o] ?? 0].base, n = parseInt(hex.slice(1), 16); c3 = [((n >> 16) & 255) * 0.6 + c3[0] * 0.4, ((n >> 8) & 255) * 0.6 + c3[1] * 0.4, (n & 255) * 0.6 + c3[2] * 0.4]; }
        img.data.set([c3[0], c3[1], c3[2], 255], i * 4);
      }
      og.putImageData(img, 0, 0);
      if (toy) bg.drawImage(toy.call(R, b.width, b.height), 0, 0);
      else if (plate) { const k = plate.width / (m.w + 2 * MARGIN); bg.drawImage(plate, MARGIN * k, MARGIN * k, m.w * k, m.h * k, 0, 0, b.width, b.height); }
      bg.drawImage(own, 0, 0, b.width, b.height);
    }
    g.drawImage(this.miniBase, 0, 0, c.width, c.height);
    for (const sq of st.squads) {
      if (sq.air && sq.st === 'park') continue;
      g.fillStyle = sq.n === 0 ? '#5d554a' : NATION_COLORS[this.game.colorOf[sq.n] ?? 0].base;
      g.beginPath();
      if (sq.ship) { const x = sq.x * sx, y = sq.y * sy; g.moveTo(x - 4.4, y - 1.6); g.lineTo(x + 4.4, y - 1.6); g.lineTo(x + 2.4, y + 2.4); g.lineTo(x - 2.4, y + 2.4); g.closePath(); }   // a hull
      else if (sq.air) { const x = sq.x * sx, y = sq.y * sy, a = sq.fx, b = sq.fy, at = (f, l) => [x + a * f - b * l, y + b * f + a * l]; [[4.2, 0], [0.8, 4.2], [-1, 4.2], [-0.4, 0.9], [-3.6, 1.8], [-3.6, -1.8], [-0.4, -0.9], [-1, -4.2], [0.8, -4.2]].forEach(([f, l], i) => { const p = at(f, l); if (i) g.lineTo(...p); else g.moveTo(...p); }); g.closePath(); }   // wings
      else g.arc(sq.x * sx, sq.y * sy, 2.3, 0, 6.283);
      g.fill();
      g.strokeStyle = 'rgba(20,18,26,0.75)'; g.lineWidth = 1; g.stroke();
    }
    // towns under attack: a red ring with the attacker's colour inside, and a pulse going out every second,
    // for six seconds
    this.pings = this.pings.filter(p => this.t - p.t < 6000);
    const ring = (x, y, r, a) => { g.globalAlpha = a; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.strokeStyle = '#231d2e'; g.lineWidth = 4.5; g.stroke(); g.strokeStyle = '#f0574a'; g.lineWidth = 2.5; g.stroke(); };
    for (const p of this.pings) {
      const age = this.t - p.t, f = (age % 1000) / 1000, fade = Math.min(1, (6000 - age) / 1500), x = p.x * sx, y = p.y * sy;
      ring(x, y, 7 + f * 16, (1 - f) * fade);
      ring(x, y, 7, fade);
      g.beginPath(); g.arc(x, y, 3.4, 0, 6.283); g.fillStyle = p.c; g.fill(); g.strokeStyle = '#fff8ea'; g.lineWidth = 1.4; g.stroke();
      g.globalAlpha = 1;
    }
    const r = this.game.renderer, [x0, y0] = r.toWorld(0, 0), [x1, y1] = r.toWorld(r.w, r.h);
    g.strokeStyle = 'rgba(20,18,26,0.45)'; g.lineWidth = 3; g.strokeRect(x0 * sx, y0 * sy, (x1 - x0) * sx, (y1 - y0) * sy);
    g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 1.2; g.strokeRect(x0 * sx, y0 * sy, (x1 - x0) * sx, (y1 - y0) * sy);
  }
  miniClick(e) {
    const r = this.mini.getBoundingClientRect(), m = this.st.map;
    this.game.renderer.centerOn((e.clientX - r.left) / r.width * m.w, (e.clientY - r.top) / r.height * m.h);
  }

  // ---------------------------------------------------------------- dialogs
  modal(html, closable = true, kind = '') { this.modalOpen = true; document.body.classList.add('modal-open'); this.modalClosable = closable; this.set('hModal', `<div class="card dlg ${kind}">${html}</div>`); this.$('hModal').classList.add('on'); this.hideTip(); }
  closeModal() { this.modalOpen = false; document.body.classList.remove('modal-open'); this.$('hModal').classList.remove('on'); this.set('hModal', ''); }
  openMenu() {
    const g = this.game, sp = g.session.canPause;
    if (sp) { g.session.paused = true; this.pauseChanged(); }
    const single = this.st.mode === 'sp' && !g.options.test;
    this.modal(`<h2>${sp ? 'Paused' : 'Menu'}</h2><div class="col list">
      <button class="btn gold" data-act="resume">Resume</button>
      ${single ? `<button class="btn" data-act="save">Save game</button><button class="btn" data-act="load">Load game</button>` : ''}
      ${this.st.mode !== 'battle' && this.st.mode !== 'tutorial' ? `<button class="btn" data-act="surrender">Surrender</button>` : ''}
      <button class="btn" data-act="quit">${g.options.test ? 'Back to the editor' : 'Quit to title'}</button></div>
      ${touch() ? '' : `<div class="keys">${KEYS.map(([a, b]) => `<span>${kbd(a)} ${b}</span>`).join('')}</div>`}`);
  }
  // World Trade: the Food and Wood a Market or Harbour also brings in.
  goodsNote(R, b) {
    const goods = tradeGoods(this.st, R.owner); if (!goods || (b !== 'market' && b !== 'harbour')) return '';
    const g = (b === 'market' ? econYield(this.st, R, b) : harbourYield(this.st, R).gold) * goods;
    return `, +${g.toFixed(1)} food and wood`;
  }
  // A doctrine's tooltip on the age card: what it does, and what it builds on.
  docTip(d) { const from = doctrineParent(d.id); return d.desc + (from ? ` Offered because you chose ${docName(from)}.` : ''); }
  showDoctrine() {
    const N = this.N; if (this.doctrineDone === N.age) return;
    this.doctrineShown = true;
    const opts = doctrineOffer(N.doctrines, N.pending), changes = ageChanges(N.pending), later = AGES[N.pending + 1];
    this.modal(`<h2>${AGES[N.pending].name} Age</h2>${changes.length ? `
      <ul class="changes">${changes.map(c => `<li data-title="${esc(c.short)}" data-tip="${esc(c.long)}">${icon(c.icon, 18)}<span>${c.short}</span></li>`).join('')}</ul>` : ''}
      <h3>Choose a doctrine</h3><p class="lead">You keep it for the rest of the match${later ? ', and it decides what the next age offers' : ''}.</p>
      <div class="cards three">${opts.map(d => {
        const from = doctrineParent(d.id), to = later && doctrineInfo(doctrineNext(d.id));
        return `<button class="btn doc k-${d.kind}${from ? ' path' : ''}" data-act="doctrine" data-id="${d.id}"${to ? ` data-title="Leads to ${esc(to.name)} in the ${later.name} Age" data-tip="${esc(to.desc)}"` : ''}>`
          + `<small class="kind">${icon(DOC_KIND[d.kind][1], 15)}<span class="kt">${DOC_KIND[d.kind][0]}${from ? `<em>, follows ${docName(from)}</em>` : ''}</span></small><b>${d.name}</b><span>${d.desc}</span>`
          + (to ? `<small class="leads">${icon('arrow', 12)} Leads to ${to.name}</small>` : '') + `</button>`;
      }).join('')}</div>`, false, 'wide');
  }
  showEnd() {
    const st = this.st, N = this.N, won = st.winner === N.team && st.winner !== -1;
    const how = { conquest: 'Every rival capital has fallen.', surrender: 'The enemy surrendered.', domination: 'Domination: the map is yours.', battle: 'The field is yours.', time: 'Time ran out; the stronger side won.', defeat: 'Your capital has fallen.' }[st.endHow] || '';
    const winner = st.winner === -1 ? 'Nobody won.' : `${esc(teamLabel(st, st.winner))} won.`;
    const lead = won ? how : st.endHow === 'battle' ? 'Your army was destroyed.' : N.surrendered ? `You surrendered. ${winner}` : !N.alive ? `Your capital has fallen. ${winner}`
      : st.endHow === 'surrender' ? `Your ally surrendered. ${winner}` : st.endHow === 'time' ? `Time ran out. ${winner}` : st.endHow === 'domination' ? `${winner} They held the map long enough.` : winner;
    const s = N.stats, chart = this.matchChart();
    this.modal(`<h2 class="${won ? 'win' : 'lose'}">${won ? 'Victory' : 'Defeat'}</h2><p class="lead">${lead}</p>
      ${chart}
      <div class="stats"><div><b>${fmtTime(st.tick, TICK_RATE)}</b><small>Match time</small></div><div><b>${s.kills || 0}</b><small>Enemies defeated</small></div><div><b>${s.losses || 0}</b><small>Soldiers lost</small></div>${chart ? '' : `<div><b>${s.peak || 0}</b><small>Most regions</small></div>`}<div><b class="word">${AGES[N.age].name}</b><small>Final age</small></div></div>
      ${this.game.reward ? `<p class="reward">${icon('crown', 18)} +${this.game.reward.gain} rank points, rank ${this.game.reward.level}.${this.game.reward.newly.length ? ' Unlocked: ' + this.game.reward.newly.map(k => UNLOCK_NAMES[k] || k).join(', ') + '.' + ({ 0: '', 1: ' Pick it in Settings.' }[this.game.reward.newly.filter(k => !/^(map|size):/.test(k)).length] ?? ' Pick them in Settings.') : ''}</p>` : st.mapOpts.custom && !this.game.options.test ? '<p class="reward">Custom maps earn no rank points.</p>' : ''}
      <div class="col"><button class="btn gold" data-act="rematch">${st.mode === 'mp' ? 'Rematch' : 'Play again'}</button><button class="btn" data-act="quit">${this.game.options.test ? 'Back to the editor' : 'Title screen'}</button></div>`, false, chart ? 'end' : '');
    this.game.audio && this.game.audio.ui(won ? 'victory' : 'defeat');
  }
  // The match as a chart: regions held by each nation over time. On your line, the ages you reached and the wars
  // you joined or ended; a cross where each capital fell; dashed lines for Total War and the Last Stand.
  matchChart() {
    const st = this.st, h = st.hist, me = this.me;
    if (!h || st.mode === 'battle' || h.land.length < 3) return '';
    const small = window.innerWidth < 560, W = small ? 340 : 600, H = small ? 180 : 220, L = 28, R = 12, T = 24, B = 20;
    const t0 = h.from, t1 = h.land[h.land.length - 1][0], span = Math.max(1, t1 - t0);
    const ids = st.nations.filter(n => n.id > 0).map(n => n.id);
    let top = 1; for (const row of h.land) for (let k = 1; k < row.length; k++) top = Math.max(top, row[k]);
    const stepY = top > 40 ? 20 : top > 20 ? 10 : 5; top = Math.ceil(top / stepY) * stepY;
    const X = t => (L + (t - t0) / span * (W - L - R)).toFixed(1), Y = v => (T + (1 - v / top) * (H - T - B)).toFixed(1);
    const at = (n, t) => { let v = 0; for (const row of h.land) { if (row[0] > t) break; v = row[n] || 0; } return v; };
    const when = t => fmtTime(t, TICK_RATE), name = n => n === me ? 'You' : esc(nameOf(st, n));
    let svg = `<text x="${L}" y="${T - 10}">Regions</text>`;
    for (let v = 0; v <= top; v += stepY) svg += `<line class="g" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 6}" y="${+Y(v) + 4}" text-anchor="end">${v}</text>`;
    const mins = span / TICK_RATE / 60, stepM = mins > 24 ? 5 : mins > (small ? 8 : 12) ? 2 : 1;
    for (let m = Math.ceil(t0 / TICK_RATE / 60 / stepM) * stepM; m * 60 * TICK_RATE <= t1; m += stepM) svg += `<text x="${X(m * 60 * TICK_RATE)}" y="${H - 4}" text-anchor="middle">${m}:00</text>`;
    for (const [t, k] of h.ev) if (k === 'tw' || k === 'ls') svg += `<line class="mark" x1="${X(t)}" x2="${X(t)}" y1="${T}" y2="${H - B}"/><text class="mk" x="${+X(t) + 4}" y="${T - 10}">${k === 'tw' ? 'Total War' : 'Last Stand'}</text>`;
    // one line per nation, yours drawn last so it sits on top
    const marks = [];
    for (const n of ids.filter(n => n !== me).concat(ids.includes(me) ? [me] : [])) {
      const fall = h.ev.find(e => e[1] === 'fall' && e[2] === n), end = fall ? fall[0] : t1, pts = [];
      for (const row of h.land) if (row[0] <= end) pts.push(`${X(row[0])},${Y(row[n] || 0)}`);
      if (fall) { pts.push(`${X(end)},${Y(at(n, end - 1))}`, `${X(end)},${Y(0)}`); }
      const c = this.col(n).base, w = n === me ? 4.2 : 2.6, most = Math.max(...h.land.map(r => r[n] || 0));
      svg += `<g data-title="${name(n)}" data-tip="Most land: ${plural(most, 'region')}."><polyline class="ln ink" stroke-width="${w + 2.4}" points="${pts.join(' ')}"/><polyline class="ln" stroke="${c}" stroke-width="${w}" points="${pts.join(' ')}"/></g>`;
      if (fall) { const by = fall[3]; marks.push(`<g class="fall" transform="translate(${X(end)},${Y(at(n, end - 1))})" data-title="${n === me ? 'Your capital fell' : `${name(n)} fell`}" data-tip="${by > 0 ? `To ${name(by)}, at ${when(end)}.` : `At ${when(end)}.`}"><circle r="6.5" fill="${c}"/><path d="M-2.6,-2.6L2.6,2.6M2.6,-2.6L-2.6,2.6"/></g>`); }
    }
    // your ages, and your wars and peace treaties
    for (const [t, k, a, b] of h.ev) {
      if (t <= t0 + TICK_RATE) continue;   // sides set at the start of a team match
      const x = X(t), y = Y(at(me, t));
      if (k === 'age' && a === me) marks.push(`<g class="agem" transform="translate(${x},${y})" data-title="${AGES[b].name} Age" data-tip="At ${when(t)}."><path d="M0,-6.5L6.5,0L0,6.5L-6.5,0Z"/></g>`);
      else if ((k === 'war' || k === 'peace') && (a === me || b === me)) {
        const foe = a === me ? b : a;
        marks.push(`<g class="${k}m" transform="translate(${x},${y})" data-title="${k === 'war' ? 'War with' : 'Peace with'} ${name(foe)}" data-tip="At ${when(t)}."><circle r="5.5"/><circle r="2.3" fill="${this.col(foe).base}" stroke="none"/></g>`);
      }
    }
    const legend = ids.filter(n => n === me).concat(ids.filter(n => n !== me)).map(n => `<span><i style="--c:${this.col(n).base}"></i>${n === me ? `${esc(nameOf(st, n))} <small>(you)</small>` : name(n)}</span>`).join('');
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Regions held by each nation during the match">${svg}${marks.join('')}</svg><div class="legend">${legend}</div>`;
  }
  openDiplomacy() {
    const st = this.st, me = this.me;
    const rows = st.nations.filter(T => T.id > 0 && T.id !== me).map(T => {
      const rel = T.alive ? (atWar(st, me, T.id) ? 'war' : this.N.rel[T.id] === 'ally' ? 'ally' : 'peace') : 'fallen';
      const P = T.ai ? PERSONALITIES[T.ai.personality] : null;
      const mood = T.ai && T.ai.mood && T.ai.mood[me] ? T.ai.mood[me] : '';
      const acts = !T.alive ? '' : rel === 'war' ? `<button class="btn sm" data-act="dip" data-a="peace" data-n="${T.id}">${icon('peace', 16)} Offer peace</button>`
        : rel === 'ally' ? `<button class="btn sm red" data-act="dip" data-a="war" data-n="${T.id}" data-title="Break the alliance" data-tip="You lose their trade, and your troops fight ${esc(T.name)} at ${BETRAY}% strength until you make peace or one of you falls. Every other nation trusts you less too.">${icon('war', 16)} Declare war</button>`
        : `<button class="btn sm red" data-act="dip" data-a="war" data-n="${T.id}">${icon('war', 16)} Declare war</button><button class="btn sm" data-act="dip" data-a="ally" data-n="${T.id}" data-title="Propose alliance" data-tip="Allies trade: each one adds ${perSec(allyTrade(this.N))} a second to your income, more in later ages.">${icon('ally', 16)} Propose alliance</button>`;
      const trade = allied(st, me, T.id) ? `<div class="trade-line">Trade ${tokens(allyTrade(this.N))} <small>a second</small></div>` : '';
      const oath = !T.alive ? '' : this.N.broke && this.N.broke[T.id] !== undefined ? `<div class="oath">You broke your alliance: your troops fight them at ${BETRAY}% until you make peace.</div>`
        : T.broke && T.broke[me] !== undefined ? `<div class="oath">They broke your alliance: their troops fight you at ${BETRAY}% until you make peace.</div>` : '';
      return `<div class="nrow"><span class="sw" style="--c:${this.col(T.id).base}"></span><div class="nn"><b>${esc(T.name)}</b><small>${P ? P.label + ', ' : ''}${AGES[T.age].name} Age, ${plural((T.inc && T.inc.regions) || 0, 'region')}</small>${T.doctrines && T.doctrines.length ? `<small>${T.doctrines.map(docName).join(', ')}</small>` : ''}${mood ? `<small class="mood">“${esc(mood)}”</small>` : ''}${trade}${oath}</div><span class="rel ${rel}">${rel === 'war' ? 'At war' : rel === 'ally' ? 'Allied' : rel === 'fallen' ? 'Fallen' : 'At peace'}</span><div class="acts">${acts}</div></div>`;
    }).join('');
    this.modal(`<h2>Nations</h2>${rows}<div class="col"><button class="btn" data-act="closemodal">Close</button></div>`);
  }
}

function cap(s) { return s[0].toUpperCase() + s.slice(1); }
function plural(n, word, many = word + 's') { return `${n} ${n === 1 ? word : many}`; }
function teamLabel(st, team) { return st.nations.filter(N => N.id > 0 && N.team === team).map(N => N.name).join(' & ') || 'Nobody'; }
