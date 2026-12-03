// Multiplayer screens: name and server, create a 1v1 or 2v2 room, join with a code,
// pick teams, fill empty slots with AI, ready up, start, rejoin after a drop, rematch.
import { NATION_COLORS, MAP_TYPES } from '../config.js';
import { icon } from '../ui/icons.js';
import { Connection, NetSession, defaultServer } from './client.js';

const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const store = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch { /* storage off */ } };
const read = (k, json) => { try { const v = localStorage.getItem(k); return json ? JSON.parse(v) : v; } catch { return null; } };

let lobby = null;
export function openLobby(app) { if (!lobby) lobby = new Lobby(app); lobby.app = app; lobby.home(); }

class Lobby {
  constructor(app) {
    this.app = app; this.root = document.getElementById('screens');
    this.name = read('warbox2-name') || 'Player';
    this.server = defaultServer();
    this.conn = null; this.room = null; this.status = ''; this.mapType = 'continent'; this.session = null;
  }

  show(html) {
    this.root.className = 'screen dim'; this.root.innerHTML = `<div class="card setup lobby">${html}</div>`;
    this.root.onclick = e => this.click(e);
    const n = this.root.querySelector('#mpName'); if (n) n.oninput = () => { this.name = n.value.slice(0, 16); store('warbox2-name', this.name); };
    const s = this.root.querySelector('#mpServer'); if (s) s.onchange = () => { this.server = s.value.trim(); store('warbox2-server', this.server); this.disconnect(); };
    const c = this.root.querySelector('#mpCode'); if (c) { c.oninput = () => { c.value = c.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); }; c.onkeydown = e => { if (e.key === 'Enter') this.join(c.value); }; }
  }

  home() {
    const rejoin = read('warbox2-rejoin', true);
    const canRejoin = rejoin && Date.now() - rejoin.at < 10 * 60 * 1000;
    this.show(`<h2>${icon('people', 26)} Multiplayer</h2>
      <p class="lead">1v1 or 2v2 on mirrored, fair maps. Matches run 10 to 15 minutes. Share a four-letter room code with your friends.</p>
      <div class="grid2">
        <label for="mpName">Your name</label><input id="mpName" class="inp" maxlength="16" value="${esc(this.name)}">
        <label>Map</label><div class="seg" data-seg="mpMap">${Object.entries(MAP_TYPES).map(([k, t]) => `<button class="${k === this.mapType ? 'on' : ''}" data-v="${k}" data-title="${esc(t.label)}" data-tip="${esc(t.desc)}">${t.label}</button>`).join('')}</div>
      </div>
      <div class="row wrap">
        <button class="btn gold big" data-mp="create" data-mode="1v1">${icon('war', 20)} Create 1v1 room</button>
        <button class="btn gold big" data-mp="create" data-mode="2v2">${icon('people', 20)} Create 2v2 room</button>
      </div>
      <div class="row"><input id="mpCode" class="inp code" placeholder="CODE" maxlength="4" aria-label="Room code"><button class="btn" data-mp="join">Join room</button></div>
      ${canRejoin ? `<div class="row"><button class="btn red" data-mp="rejoin">Rejoin match ${esc(rejoin.code)}</button></div>` : ''}
      <details class="srv"><summary>Server</summary><div class="row"><input id="mpServer" class="inp" value="${esc(this.server)}" aria-label="Server address"></div>
        <div class="tiny">Multiplayer needs a Warbox server. Anyone can run one with <b>npm start</b> (see the README); everyone then opens the address it prints, or enters it here.</div></details>
      <div class="status ${this.statusBad ? 'bad' : ''}">${esc(this.status)}</div>
      <div class="row end"><button class="btn" data-mp="back">Back</button></div>`);
  }

  async connect() {
    if (this.conn && this.conn.status === 'open') return this.conn;
    this.setStatus('Connecting to ' + this.server + '…');
    const conn = new Connection(this.server);
    try { await conn.open(); }
    catch (e) { this.setStatus(e.message + ' Is a Warbox server running at ' + this.server + '? See Server below.', true); throw e; }
    this.conn = conn; this.setStatus('');
    conn.on(m => this.message(m));
    return conn;
  }
  disconnect() { if (this.conn) { this.conn.close(); this.conn = null; } }
  setStatus(t, bad) { this.status = t; this.statusBad = !!bad; const el = this.root.querySelector('.status'); if (el) { el.textContent = t; el.classList.toggle('bad', !!bad); } }

  async click(e) {
    const seg = e.target.closest('[data-seg="mpMap"] button');
    if (seg) { this.mapType = seg.dataset.v; this.home(); return; }
    const b = e.target.closest('[data-mp]'); if (!b) return;
    if (b.getAttribute('aria-disabled') === 'true') { this.app.audio.ui('deny'); return; }
    this.app.audio.ui('click');
    const act = b.dataset.mp;
    try {
      if (act === 'back') { this.leave(); this.app.showTitle(); }
      else if (act === 'create') { const c = await this.connect(); c.send({ t: 'create', mode: b.dataset.mode, mapType: this.mapType, name: this.name }); }
      else if (act === 'join') this.join(this.root.querySelector('#mpCode').value);
      else if (act === 'rejoin') { const r = read('warbox2-rejoin', true); if (r) { this.server = r.server || this.server; const c = await this.connect(); c.send({ t: 'join', code: r.code, token: r.token, name: this.name }); } }
      else if (act === 'ready') this.conn.send({ t: 'ready', on: b.dataset.on === '1' });
      else if (act === 'slot') this.conn.send({ t: 'slot', slot: +b.dataset.slot });
      else if (act === 'ai') this.conn.send({ t: 'ai', slot: +b.dataset.slot, on: b.dataset.on === '1', difficulty: 'normal' });
      else if (act === 'start') this.conn.send({ t: 'start' });
      else if (act === 'leave') { this.leave(); this.home(); }
      else if (act === 'copy') { navigator.clipboard && navigator.clipboard.writeText(this.room.code); this.setStatus('Code copied.'); }
    } catch (err) { /* status already explains */ }
  }
  async join(code) {
    code = String(code || '').toUpperCase();
    if (code.length !== 4) { this.setStatus('Room codes have four letters.', true); return; }
    try { const c = await this.connect(); c.send({ t: 'join', code, name: this.name }); } catch { /* status shown */ }
  }
  leave() { if (this.conn) this.conn.send({ t: 'leave' }); store('warbox2-rejoin', null); this.room = null; this.disconnect(); }

  message(m) {
    switch (m.t) {
      case 'error': this.setStatus(m.msg, true); this.app.audio.ui('deny'); break;
      case 'welcome': this.token = m.token; store('warbox2-rejoin', { code: m.code, token: m.token, server: this.server, at: Date.now() }); break;
      case 'room': this.room = m.room; if (!this.session || this.room.phase === 'lobby') { if (!this.inMatch) this.renderRoom(); } break;
      case 'start': this.begin(m); break;
      case '_closed': if (this.inMatch && !this.conn.closedByUs) this.reconnect(); else if (!this.inMatch) { this.room = null; this.setStatus('Disconnected from the server.', true); } break;
    }
  }

  renderRoom() {
    const r = this.room; if (!r) return;
    const you = r.slots.find(s => s.you), isHost = you && you.slot === r.host;
    const team = s => r.mode === '2v2' ? (s % 2 === 1 ? 'West team' : 'East team') : (s === 1 ? 'West' : 'East');
    const rows = r.slots.map(s => {
      const col = NATION_COLORS[s.slot];
      let body;
      if (s.empty) body = `<span class="muted">Waiting for a player…</span>${you && !you.ready ? `<button class="btn sm" data-mp="slot" data-slot="${s.slot}">Take this slot</button>` : ''}${isHost ? `<button class="btn sm" data-mp="ai" data-slot="${s.slot}" data-on="1">Add AI</button>` : ''}`;
      else body = `<b>${esc(s.name)}</b>${s.you ? ' <small>(you)</small>' : ''}${s.ai ? ' <small>Normal AI</small>' : ''}<span class="rdy ${s.ready ? 'on' : ''}">${s.ready ? 'Ready' : 'Not ready'}</span>${!s.connected ? '<span class="rdy">Offline</span>' : ''}${s.ai && isHost ? `<button class="btn sm" data-mp="ai" data-slot="${s.slot}" data-on="0">Remove</button>` : ''}`;
      return `<div class="pslot"><span class="sw" style="--c:${col.base}"></span><span class="team">${team(s.slot)}</span>${body}</div>`;
    }).join('');
    const allReady = r.slots.every(s => !s.empty && s.ready && s.connected);
    this.show(`<h2>${icon('people', 26)} ${esc(r.mode)} room</h2>
      <div class="codebox"><small>Room code</small><b>${esc(r.code)}</b><button class="btn sm" data-mp="copy">Copy</button></div>
      <p class="lead">Share the code. ${r.mode === '2v2' ? 'Slots 1 and 3 fight slots 2 and 4. Empty slots can be filled with AI.' : 'Empty slots can be filled with an AI.'} Map: ${esc(MAP_TYPES[r.mapType].label)}.</p>
      ${rows}
      <div class="row end">
        <button class="btn" data-mp="leave">Leave</button>
        ${you ? `<button class="btn ${you.ready ? '' : 'gold'}" data-mp="ready" data-on="${you.ready ? 0 : 1}">${you.ready ? 'Not ready' : 'Ready'}</button>` : ''}
        ${isHost ? `<button class="btn gold big" data-mp="start" ${allReady ? '' : 'aria-disabled="true" data-title="Not yet" data-tip="Every slot needs a ready player or an AI."'}>${icon('play', 20)} Start</button>` : '<span class="muted">The host starts the match.</span>'}
      </div><div class="status ${this.statusBad ? 'bad' : ''}">${esc(this.status)}</div>`);
  }

  begin(start) {
    if (this.session) this.session.dispose();
    const session = new NetSession(this.conn, start);
    this.session = session; this.inMatch = true;
    this.app.run(session.state, start.you, { session });
    const game = this.app.game;
    session.onReplace = () => { if (game.renderer) { game.renderer.terrVer = -1; game.ui.selected.clear(); } };
    session.onNotice = t => game.hud.notice && game.hud.notice(t);
    if (session.notice) session.onNotice(session.notice);
    const exit = this.app.onExit.bind(this.app);
    game.onExit = kind => {
      if (kind === 'rematch') { session.rematch(); return; }
      if (kind === 'menu') { this.inMatch = false; session.dispose(); this.session = null; this.leave(); }
      exit(kind);
    };
  }

  async reconnect() {
    const r = read('warbox2-rejoin', true); if (!r) return;
    for (let i = 0; i < 30 && this.inMatch; i++) {
      await new Promise(res => setTimeout(res, 2000));
      try { const conn = new Connection(this.server); await conn.open(); this.conn = conn; conn.on(m => this.message(m)); conn.send({ t: 'join', code: r.code, token: r.token, name: this.name }); return; }
      catch { /* keep trying */ }
    }
    if (this.app.game && this.app.game.hud.notice) this.app.game.hud.notice('Could not reconnect. Quit to the title screen and use Rejoin when you are back online.');
  }
}
