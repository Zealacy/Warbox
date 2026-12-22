// Multiplayer screens: name, create a 1v1 or 2v2 room, join with a code, pick teams, fill empty slots
// with AI, ready up, start, rejoin after a drop, rematch. Rooms live online (cloud.js) unless the page
// address names a Warbox server.
import { NATION_COLORS, MAP_TYPES, DIFFICULTY } from '../config.js';
import { Connection, NetSession, serverFromAddress } from './client.js';
import { CloudConnection } from './cloud.js';
import { decodeMap } from '../sim/mapcode.js';
import { buildMap, mapPrint } from '../sim/custommap.js';
import { onlineMode } from '../sim/mapcheck.js';
import { listMaps, badMap, sizeLabel } from '../client/maps.js';
import { mapThumb } from '../render/thumb.js';
import { MAP_SIZES } from '../config.js';

const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const store = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch { /* storage off */ } };
const read = (k, json) => { try { const v = localStorage.getItem(k); return json ? JSON.parse(v) : v; } catch { return null; } };
const connection = server => server ? new Connection(server) : new CloudConnection();

let lobby = null;
export function openLobby(app) { if (!lobby) lobby = new Lobby(app); lobby.app = app; lobby.home(); }

class Lobby {
  constructor(app) {
    this.app = app; this.root = document.getElementById('screens');
    this.name = read('warbox2-name') || 'Player';
    this.server = serverFromAddress();
    this.conn = null; this.room = null; this.status = ''; this.mapType = 'continent'; this.session = null;
    this.map = null;   // the room's custom map, once it is here: { for: the room's print, code, m, print }
  }

  show(html) {
    this.root.className = 'screen dim'; this.root.innerHTML = `<div class="card setup lobby">${html}</div>`;
    this.root.onclick = e => this.click(e);
    const n = this.root.querySelector('#mpName'); if (n) n.oninput = () => { this.name = n.value.slice(0, 16); store('warbox2-name', this.name); };
    const c = this.root.querySelector('#mpCode'); if (c) { c.oninput = () => { c.value = c.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); }; c.onkeydown = e => { if (e.key === 'Enter') this.join(c.value); }; }
  }

  home() {
    const rejoin = read('warbox2-rejoin', true);
    const canRejoin = rejoin && Date.now() - rejoin.at < 10 * 60 * 1000;
    // the player's own maps that are mirrored and ready to play
    const mine = listMaps().filter(e => e.m), own = mine.filter(e => onlineMode(e.m) && !badMap(e.code)); this.pick = own.find(e => 'my:' + e.id === this.mapType) || null;
    if (!this.pick && !MAP_TYPES[this.mapType]) this.mapType = 'continent';
    const mode = this.pick && onlineMode(this.pick.m);
    this.show(`<h2>Multiplayer</h2>
      <p class="lead">Maps are mirrored, so both sides start even. Matches take 10 to 15 minutes.</p>
      <div class="grid2">
        <label for="mpName">Your name</label><input id="mpName" class="inp" maxlength="16" value="${esc(this.name)}">
        <label>Map</label><div class="seg" data-seg="mpMap">${Object.entries(MAP_TYPES).map(([k, t]) => `<button class="${k === this.mapType ? 'on' : ''}" data-v="${k}" data-title="${esc(t.label)}" data-tip="${esc(t.desc)}">${t.label}</button>`).join('')}</div>
        ${mine.length ? `<label>My maps</label>${own.length ? `<div class="seg" data-seg="mpMap">${own.map(e => `<button class="${e === this.pick ? 'on' : ''}" data-v="my:${e.id}">${esc(e.m.name)} <small>${onlineMode(e.m)}</small></button>`).join('')}</div>` : '<span class="muted">Online maps need Mirror on, with 2 or 4 nations.</span>'}` : ''}
      </div>
      <div class="row wrap">
        ${mode !== '2v2' ? '<button class="btn gold big" data-mp="create" data-mode="1v1">Create 1v1 room</button>' : ''}
        ${mode !== '1v1' ? `<button class="btn ${mode ? 'gold' : ''} big" data-mp="create" data-mode="2v2">Create 2v2 room</button>` : ''}
      </div>
      <div class="row"><input id="mpCode" class="inp code" placeholder="CODE" maxlength="4" aria-label="Room code"><button class="btn" data-mp="join">Join room</button></div>
      ${canRejoin ? `<div class="row"><button class="btn red" data-mp="rejoin">Rejoin match ${esc(rejoin.code)}</button></div>` : ''}
      ${this.server ? `<div class="tiny">Playing through the Warbox server at ${esc(this.server)}.</div>` : ''}
      <div class="status ${this.statusBad ? 'bad' : ''}">${esc(this.status)}</div>
      <div class="row end"><button class="btn" data-mp="back">Back</button></div>`);
  }

  async connect() {
    if (this.conn && this.conn.status === 'open') return this.conn;
    this.setStatus('Connecting…');
    const conn = connection(this.server);
    try { await conn.open(); }
    catch (e) { this.setStatus(this.server ? e.message + ' Is a Warbox server running at ' + this.server + '?' : e.message, true); throw e; }
    this.conn = conn; this.setStatus('');
    conn.on(m => { if (this.conn === conn) this.message(m); });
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
      else if (act === 'create') { const c = await this.connect(); this.setStatus('Opening a room…'); c.send({ t: 'create', mode: b.dataset.mode, ...(this.pick ? { map: this.pick.code } : { mapType: this.mapType }), name: this.name }); }
      else if (act === 'join') this.join(this.root.querySelector('#mpCode').value);
      else if (act === 'rejoin') { const r = read('warbox2-rejoin', true); if (r) { if (r.server !== this.server) { this.disconnect(); this.server = r.server || null; } const c = await this.connect(); c.send({ t: 'join', code: r.code, token: r.token, name: this.name }); } }
      else if (act === 'ready') this.conn.send({ t: 'ready', on: b.dataset.on === '1' });
      else if (act === 'slot') this.conn.send({ t: 'slot', slot: +b.dataset.slot });
      else if (act === 'ai') this.conn.send({ t: 'ai', slot: +b.dataset.slot, on: b.dataset.on === '1', difficulty: 'normal' });
      else if (act === 'start') this.conn.send({ t: 'start' });
      else if (act === 'leave') { this.leave(); this.home(); }
      else if (act === 'copy') {
        // the clipboard is missing on plain http addresses, and a browser can refuse it
        const ok = await Promise.resolve().then(() => navigator.clipboard.writeText(this.room.code)).then(() => true, () => false);
        this.setStatus(ok ? 'Code copied.' : 'Your browser blocked copying.', !ok);
      }
    } catch (err) { /* status already explains */ }
  }
  async join(code) {
    code = String(code || '').toUpperCase();
    if (code.length !== 4) { this.setStatus('Room codes are four characters long.', true); return; }
    try { const c = await this.connect(); this.setStatus('Looking for room ' + code + '…'); c.send({ t: 'join', code, name: this.name }); } catch { /* status shown */ }
  }
  leave() { if (this.conn) this.conn.send({ t: 'leave' }); store('warbox2-rejoin', null); this.room = null; this.map = null; clearTimeout(this.mapTimer); this.disconnect(); }

  message(m) {
    switch (m.t) {
      case 'error': this.setStatus(m.msg, true); this.app.audio.ui('deny'); break;
      case 'welcome': this.status = ''; this.statusBad = false; this.token = m.token; this.pid = m.pid; store('warbox2-rejoin', { code: m.code, token: m.token, server: this.server, at: Date.now() }); break;
      case 'room':
        this.room = m.room;
        for (const s of this.room.slots) s.you = !!s.pid && s.pid === this.pid;
        this.syncMap();
        if (!this.session || this.room.phase === 'lobby') { if (!this.inMatch) this.renderRoom(); }
        break;
      case 'map': this.gotMap(String(m.code || '')); break;
      case 'start': this.begin(m); break;
      case '_closed':
        if (this.inMatch && !this.conn.closedByUs) this.reconnect();
        else if (!this.inMatch) { this.room = null; this.conn = null; this.home(); this.setStatus(m.busy ? 'Online play is busy right now. Try again in a minute.' : 'Disconnected. Check your connection and try again.', true); }
        break;
    }
  }

  // A room with a custom map starts only when every player's game has built the same map from it. Ask for the map, then
  // report what came of it; either message may get lost, so keep at it until the room knows.
  syncMap() {
    clearTimeout(this.mapTimer);
    const r = this.room, you = r && r.slots.find(s => s.you);
    if (!you || r.custom == null || r.phase !== 'lobby' || you.map !== 'wait' || !this.conn) return;
    this.conn.send(this.map && this.map.for === r.custom ? { t: 'hasMap', print: this.map.print } : { t: 'map' });
    this.mapTimer = setTimeout(() => this.syncMap(), 1500);
  }
  gotMap(code) {
    const r = this.room; if (!r || r.custom == null || (this.map && this.map.for === r.custom)) return;
    this.map = { for: r.custom, code, m: null, print: 0 };
    try { const m = decodeMap(code), map = buildMap(m); Object.assign(this.map, { m, print: mapPrint(map) }); } catch { /* the room hears that it did not work */ }
    this.syncMap(); if (!this.inMatch) this.renderRoom();
  }

  renderRoom() {
    const r = this.room; if (!r) return;
    const map = r.custom != null && this.map && this.map.for === r.custom ? this.map : null, m = map && map.m;
    const west = slot => { const t = m && m.towns.find(o => o.cap === slot); return t ? t.i % MAP_SIZES[m.size].w < MAP_SIZES[m.size].w / 2 : slot % 2 === 1; };
    const you = r.slots.find(s => s.you), isHost = you && you.slot === r.host;
    const team = s => (west(s) ? 'West' : 'East') + (r.mode === '2v2' ? ' team' : '');
    const rows = r.slots.map(s => {
      const col = NATION_COLORS[m && m.nations[s.slot - 1] ? m.nations[s.slot - 1].color : s.slot], late = s.map === 'wait' ? 'Getting the map…' : s.map === 'bad' ? 'Can\'t read the map' : '';
      let body;
      if (s.empty) body = `<span class="muted">Waiting for a player…</span>${you && !you.ready ? `<button class="btn sm" data-mp="slot" data-slot="${s.slot}">Take this slot</button>` : ''}${isHost ? `<button class="btn sm" data-mp="ai" data-slot="${s.slot}" data-on="1">Add AI</button>` : ''}`;
      else if (s.ai) body = `<b>${esc((DIFFICULTY[s.difficulty] || DIFFICULTY.normal).label)} AI</b>${isHost ? `<button class="btn sm" data-mp="ai" data-slot="${s.slot}" data-on="0">Remove</button>` : ''}`;
      else body = `<b>${esc(s.name)}</b>${s.you ? ' <small>(you)</small>' : ''}<span class="rdy ${s.ready && !late ? 'on' : ''}">${late || (s.ready ? 'Ready' : 'Not ready')}</span>${!s.connected ? '<span class="rdy">Offline</span>' : ''}`;
      return `<div class="pslot"><span class="sw" style="--c:${col.base}"></span><span class="team">${team(s.slot)}</span>${body}</div>`;
    }).join('');
    const allReady = r.slots.every(s => !s.empty && s.ready && s.connected && (!s.map || s.map === 'ok'));
    this.show(`<h2>${esc(r.mode)} room</h2>
      <div class="codebox"><small>Room code</small><b>${esc(r.code)}</b><button class="btn sm" data-mp="copy">Copy</button></div>
      ${m ? `<div class="mymap"><img class="thumb" alt="" src="${mapThumb(m, map.code)}"><div><b>${esc(m.name)}</b><small>${esc(sizeLabel(m))}</small>${m.intro ? `<p>${esc(m.intro)}</p>` : ''}</div></div>`
    : `<p class="lead">${r.custom == null ? `Map: ${esc((MAP_TYPES[r.mapType] || MAP_TYPES.continent).label)}` : map ? 'This map can\'t be read here. Reload the page and join again.' : 'Getting the map…'}</p>`}
      ${rows}
      <div class="row end">
        <button class="btn" data-mp="leave">Leave</button>
        ${you ? `<button class="btn ${you.ready ? '' : 'gold'}" data-mp="ready" data-on="${you.ready ? 0 : 1}">${you.ready ? 'Unready' : 'Ready'}</button>` : ''}
        ${isHost ? `<button class="btn gold big" data-mp="start" ${allReady ? '' : 'aria-disabled="true" data-title="Not yet" data-tip="Every slot needs a ready player or an AI."'}>Start</button>` : '<span class="muted">The host starts the match.</span>'}
      </div><div class="status ${this.statusBad ? 'bad' : ''}">${esc(this.status)}</div>`);
  }

  begin(start) {
    if (this.session) this.session.dispose();
    let session; try { session = new NetSession(this.conn, start); } catch { this.leave(); this.home(); this.setStatus('The match could not start: its map can\'t be read here.', true); return; }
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
      try { const conn = connection(this.server); await conn.open(); this.conn = conn; conn.on(m => { if (this.conn === conn) this.message(m); }); conn.send({ t: 'join', code: r.code, token: r.token, name: this.name }); return; }
      catch { /* keep trying */ }
    }
    if (this.app.game && this.app.game.hud.notice) this.app.game.hud.notice('Could not reconnect. Quit to the title screen and use Rejoin when you are back online.');
  }
}
