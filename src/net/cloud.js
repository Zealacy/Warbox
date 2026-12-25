// Online play through Supabase Realtime, so multiplayer needs no server of its own and works from GitHub
// Pages and from the single-file build. Everyone in a room joins one broadcast channel named after the room
// code. The player who creates the room runs it (src/net/relay.js) in their browser: the others send their
// commands there, and it sends the turns back. If that player drops out, the next player in slot order takes
// the room over from what they already know, and the match carries on.
//
// CloudConnection has the same shape as the WebSocket Connection in client.js (open, on, send, close), so
// the lobby and NetSession work with either.
//
// The free Supabase plan allows 100 messages a second across every match being played, and a message counts
// once when sent and once more for each player who receives it. So the room sends turns four at a time (five
// messages a second), and each player packs whatever it has to say within one beat into a single message.
import { VERSION } from '../config.js';
import { Relay, TURN_MS, otherVersion } from './relay.js';

export const CLOUD = {
  url: 'https://uxxyolvlffhsexuvxdjv.supabase.co',
  key: 'sb_publishable_RWPzdIgyjLNYynTRNBRcJQ_7jU-K1OR', // a publishable key, made to be shipped in web pages
  // a one-row table read when a player goes online: free projects pause after a week with no database use,
  // and Realtime alone does not count
  ping: '/rest/v1/lobby_ping?select=id',
};
export const NET = {
  batch: 4,           // turns per message
  part: 60 * 1024,    // longer messages go in pieces (the free plan caps one at 256 KB)
  beat: 25,           // ms between looks at the outbox, the turn clock and the timers below
  quiet: 3000,        // say something at least this often, so the others know we are still here
  lost: 12000,        // the room drops a player it has not heard from for this long
  hostLost: 8000,     // players look for a new host after this long without a word from the room
  heartbeat: 20000,   // Realtime needs one at least every 25 s
  joinRetry: 2500, joinWait: 6000, rejoinWait: 60000,
  grace: 45000,       // how long a match waits for a dropped player
};

const hosted = new Map(); // rooms this tab runs, by code; they outlive a dropped connection
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const pick = (chars, n) => Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
const newId = () => pick('abcdefghijklmnopqrstuvwxyz0123456789', 16);

// ------------------------------------------------------------ the Realtime socket (Phoenix protocol, JSON 1.0.0)
class Channel {
  constructor(cfg, WS) { this.cfg = cfg; this.WS = WS; this.ref = 0; this.replies = new Map(); this.topic = null; this.joinRef = null; this.rtt = 100; this.dead = false; }
  open() {
    return new Promise((resolve, reject) => {
      const url = this.cfg.url.replace(/^http/, 'ws') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(this.cfg.key) + '&vsn=1.0.0';
      let ws;
      try { ws = new this.WS(url); } catch { reject(new Error('This browser cannot open the connection for online play.')); return; }
      this.ws = ws;
      const timer = setTimeout(() => { try { ws.close(); } catch { /* already closed */ } reject(new Error('No answer from the online service. Check your connection.')); }, 8000);
      ws.onopen = () => { clearTimeout(timer); resolve(); };
      ws.onerror = () => { clearTimeout(timer); reject(new Error('Cannot reach the online service. Check your connection.')); };
      ws.onclose = () => {
        clearTimeout(timer); this.dead = true;
        for (const r of this.replies.values()) r.reject(new Error('closed'));
        this.replies.clear();
        if (this.onclose) this.onclose();
      };
      ws.onmessage = ev => this.receive(ev.data);
    });
  }
  push(topic, event, payload, joinRef = null) {
    const ref = String(++this.ref);
    if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify({ topic, event, payload, ref, join_ref: joinRef }));
    return ref;
  }
  request(topic, event, payload, joinRef, ms = 6000) {
    const ref = this.push(topic, event, payload, joinRef);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.replies.delete(ref); reject(new Error('timeout')); }, ms);
      this.replies.set(ref, { resolve: r => { clearTimeout(timer); resolve(r); }, reject: e => { clearTimeout(timer); reject(e); } });
    });
  }
  async join(topic) {
    if (this.topic) this.push(this.topic, 'phx_leave', {}, this.joinRef);
    this.topic = topic; this.joinRef = String(this.ref + 1);
    const r = await this.request(topic, 'phx_join', { config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, private: false } }, this.joinRef);
    if (r.status !== 'ok') throw new Error(String(r.response && r.response.reason || 'refused'));
  }
  async heartbeat() {
    const t = Date.now();
    await this.request('phoenix', 'heartbeat', {}, null, 5000);
    this.rtt = this.rtt * 0.5 + (Date.now() - t) * 0.5;
  }
  send(payload) { this.push(this.topic, 'broadcast', { type: 'broadcast', event: 'w', payload }, this.joinRef); }
  receive(text) {
    let m; try { m = JSON.parse(text); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.event === 'phx_reply') { const r = this.replies.get(m.ref); if (r) { this.replies.delete(m.ref); r.resolve(m.payload || {}); } return; }
    if (m.topic !== this.topic) return;
    if (m.event === 'broadcast' && m.payload && m.payload.event === 'w') { if (this.onmsg) this.onmsg(m.payload.payload); return; }
    if (m.event === 'system' && m.payload && m.payload.status === 'error') { this.error = String(m.payload.message || ''); return; } // a phx_close follows
    if (m.event === 'phx_close' || m.event === 'phx_error') this.close();
  }
  close() { this.dead = true; try { this.ws.close(); } catch { /* already closed */ } }
}

// A beat that keeps going in a hidden tab, where browsers slow ordinary timers to once a second or less.
// Timers inside a worker are not slowed, so the room's turn clock and the keep-alives run on one.
function startBeat(fn, ms) {
  let worker = null, timer = null;
  const fallback = () => { if (worker) { worker.terminate(); worker = null; } if (!timer) timer = setInterval(fn, ms); };
  if (typeof Worker !== 'undefined' && typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
    try {
      worker = new Worker(URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${ms});`], { type: 'text/javascript' })));
      worker.onmessage = () => fn();
      worker.onerror = fallback;
    } catch { worker = null; }
  }
  if (!worker) fallback();
  return () => { if (worker) worker.terminate(); if (timer) clearInterval(timer); worker = null; timer = null; };
}

// ------------------------------------------------------------ the room, when this tab runs it
class Hosting {
  constructor(conn, code, epoch) {
    this.conn = conn; this.code = code; this.epoch = epoch;
    this.peers = new Map();   // player id -> relay handler
    this.seen = new Map();    // player id -> when we last heard from them
    this.relay = new Relay({ batch: NET.batch, grace: NET.grace, publicIds: true, code: () => code, fanout: (peers, msg) => this.fan(peers, msg) });
    this.self = { id: conn.id, local: true, send: m => this.conn.deliverLocal(m) };
    this.local = null;        // the relay handler for this tab's own player
    this.clock = performance.now();
  }
  remote(id) { return { id, send: m => this.conn.queue(id, m) }; }
  fan(peers, msg) {
    const ids = [];
    for (const p of peers) if (p.local) p.send(msg); else ids.push(p.id);
    if (ids.length) this.conn.queue(ids.length === 1 ? ids[0] : ids, msg);
  }
  fromPlayer(id, m) {
    this.seen.set(id, Date.now());
    if (m.t === 'alive') return;
    if (m.t === 'bye') { const h = this.peers.get(id); if (h) { this.peers.delete(id); h.closed(); } return; }
    let h = this.peers.get(id);
    if (!h || m.t === 'join') { h = this.relay.connect(this.remote(id)); this.peers.set(id, h); }
    h.message(m);
  }
  tick() {
    // turns fall due every TURN_MS; a late beat sends every turn that is due, a long stall skips ahead
    const t = performance.now();
    if (t - this.clock > 3000) this.clock = t - TURN_MS;
    while (t - this.clock >= TURN_MS) { this.clock += TURN_MS; this.relay.tick(); }
    const now = Date.now();
    for (const [id, h] of this.peers) if (now - (this.seen.get(id) || 0) > NET.lost) { this.peers.delete(id); h.closed(); }
  }
  // how long this tab's own player waits for each turn: about as long as a turn takes to reach the others,
  // so the host's orders don't land sooner than everyone else's
  get delay() { return Math.min(300, Math.round(2 * this.conn.ch.rtt)); }
}

// ------------------------------------------------------------ the connection the lobby and the match use
export class CloudConnection {
  constructor({ cfg = CLOUD, WebSocket: WS = globalThis.WebSocket } = {}) {
    this.cfg = cfg; this.WS = WS;
    this.handlers = new Set(); this.status = 'closed'; this.closedByUs = false;
    this.id = newId(); this.name = 'Player'; this.version = VERSION;
    this.code = null; this.joined = false;
    this.host = null;               // a Hosting while this tab runs the room
    this.hostId = null; this.epoch = 0; this.lastHost = 0; this.gone = new Set();
    this.view = null; this.start = null; this.map = ''; this.log = []; this.next = 0; // what a player knows, to take over the room
    this.out = []; this.inbox = []; this.parts = new Map(); this.lastSent = 0; this.lastBeat = 0;
  }

  async open() {
    this.status = 'connecting';
    const ch = this.ch = new Channel(this.cfg, this.WS);
    try { await ch.open(); } catch (e) { this.status = 'closed'; throw e; }
    this.status = 'open';
    ch.onclose = () => this.dropped();
    ch.onmsg = p => this.receive(p);
    this.stopBeat = startBeat(() => this.beat(), NET.beat);
    this.lastBeat = Date.now();
    ch.heartbeat().catch(() => {});
    if (this.cfg.ping && typeof fetch === 'function') fetch(this.cfg.url + this.cfg.ping, { headers: { apikey: this.cfg.key } }).catch(() => {});
    if (typeof addEventListener === 'function') addEventListener('pagehide', this.onHide = () => this.close(false));
    return this;
  }
  on(h) { this.handlers.add(h); return () => this.handlers.delete(h); }
  emit(m) { for (const h of [...this.handlers]) h(m); }

  send(m) {
    if (!m || this.status !== 'open') return;
    if (m.t === 'create') { this.create(m).catch(e => this.fail(e)); return; }
    if (m.t === 'join') { this.join(m).catch(e => this.fail(e)); return; }
    if (this.host) { if (this.host.local) this.host.local.message(m); }
    else if (this.code) this.queue('host', m);
  }

  close(left = true) {
    if (this.status === 'closed') return;
    this.closedByUs = true;
    if (this.host || this.code) this.queue(this.host ? '*' : 'host', { t: 'bye', left });
    this.flush(); // while still the host, so the others know the room is passing on
    if (this.host) { hosted.delete(this.host.code); this.host = null; }
    this.stop();
    const ch = this.ch; setTimeout(() => ch.close(), 300);
  }
  stop() {
    this.status = 'closed'; this.joined = false;
    if (this.stopBeat) { this.stopBeat(); this.stopBeat = null; }
    if (this.onHide && typeof removeEventListener === 'function') removeEventListener('pagehide', this.onHide);
  }
  dropped() {
    if (this.status === 'closed') return;
    const why = this.ch.error || '';
    this.stop();
    this.emit({ t: '_closed', busy: /too many/i.test(why) });
  }
  fail(e) {
    const why = String(e && e.message || e);
    const msg = /rate|too many|limit/i.test(why) ? 'Online play is busy right now. Try again in a minute.'
      : /timeout|closed/.test(why) ? 'No answer from the online service. Check your connection.' : why;
    this.emit({ t: 'error', msg });
  }

  // ---- rooms
  async enter(code) {
    if (this.joined && this.code === code) return;
    this.joined = false; this.code = code; this.map = '';
    await this.ch.join('realtime:warbox-' + code);
    this.joined = true;
  }
  async create(m) {
    this.name = m.name;
    const code = pick(CODE_CHARS, 4);
    await this.enter(code);
    const host = this.host = new Hosting(this, code, 1);
    hosted.set(code, host);
    this.hostId = this.id; this.epoch = 1;
    host.local = host.relay.connect(host.self);
    host.local.message({ ...m, v: this.version });
  }
  async join(m) {
    const code = String(m.code || '').toUpperCase();
    this.name = m.name; this.refused = false;
    if (m.token) this.id = m.token;
    const mine = hosted.get(code);
    if (mine && mine.self.id === this.id) {
      // this tab runs that room and lost its connection: take the room back
      await this.enter(code);
      mine.conn = this; this.host = mine; this.hostId = this.id; this.epoch = mine.epoch;
      mine.local = mine.relay.connect(mine.self);
      mine.local.message({ t: 'join', code, token: this.id, name: m.name, v: this.version });
      return;
    }
    await this.enter(code);
    this.hostId = null; this.epoch = 0; this.lastHost = Date.now(); this.gone.clear();
    // the id doubles as the rejoin token, so asking twice never takes two slots
    const msg = { t: 'join', code, token: this.id, name: m.name, v: this.version };
    this.joining = { msg, retry: Date.now() + NET.joinRetry, end: Date.now() + (m.token ? NET.rejoinWait : NET.joinWait) };
    this.queue('host', msg);
  }

  // ---- outgoing: everything said within one beat goes out as one message
  queue(to, m) { this.out.push([to, m]); }
  flush() {
    if (!this.out.length || !this.joined || this.ch.dead) return;
    const env = { f: this.id, b: this.out };
    if (this.host) env.e = this.host.epoch;
    this.out = [];
    const text = JSON.stringify(env);
    if (text.length <= NET.part) this.ch.send(env);
    else {
      const id = pick('abcdefghijklmnopqrstuvwxyz', 6), n = Math.ceil(text.length / NET.part);
      for (let i = 0; i < n; i++) this.ch.send({ f: this.id, p: [id, i, n, text.slice(i * NET.part, (i + 1) * NET.part)] });
    }
    this.lastSent = Date.now();
  }
  // the room's messages to this tab's own player; turns wait (see Hosting.delay), and nothing overtakes them
  deliverLocal(m) { this.inbox.push([Date.now() + (m.t === 'turns' && this.host ? this.host.delay : 0), m]); }

  beat() {
    if (this.status !== 'open') return;
    const now = Date.now();
    while (this.inbox.length && this.inbox[0][0] <= now) this.fromRoom(this.inbox.shift()[1]);
    if (this.host) { if (this.joined) this.host.tick(); }
    else if (this.joined && this.hostId && !this.joining && !this.electing && now - this.lastHost > NET.hostLost) this.hostQuiet();
    if (this.joining && now > this.joining.retry) {
      if (now > this.joining.end) { this.joining = null; this.emit({ t: 'error', msg: 'No room with that code. Check it with your friend.' }); }
      else { this.joining.retry = now + NET.joinRetry; this.queue('host', this.joining.msg); }
    }
    if (!this.out.length && this.joined && (this.host || this.hostId) && now - this.lastSent > NET.quiet) this.queue(this.host ? '*' : 'host', { t: 'alive' });
    this.flush();
    if (now - this.lastBeat > NET.heartbeat) { this.lastBeat = now; this.ch.heartbeat().catch(() => {}); }
  }

  // ---- incoming
  receive(env) {
    if (!env || typeof env !== 'object' || typeof env.f !== 'string' || env.f === this.id) return;
    if (Array.isArray(env.p)) {
      const [id, i, n, d] = env.p, key = env.f + ':' + id;
      if (typeof d !== 'string' || !(n > 0 && n < 400) || !(i >= 0 && i < n)) return;
      let rec = this.parts.get(key);
      if (!rec) { rec = { bits: new Array(n), got: 0, at: Date.now() }; this.parts.set(key, rec); }
      if (rec.bits[i] === undefined) { rec.bits[i] = d; rec.got++; }
      for (const [k, r] of this.parts) if (Date.now() - r.at > 30000) this.parts.delete(k);
      if (rec.got < n) return;
      this.parts.delete(key);
      try { env = JSON.parse(rec.bits.join('')); } catch { return; }
      if (!env || env.f !== key.slice(0, key.lastIndexOf(':'))) return;
    }
    if (!Array.isArray(env.b)) return;
    const fromRoom = typeof env.e === 'number';
    if (fromRoom && !this.fromHost(env.f, env.e)) return;
    for (const item of env.b) {
      if (!Array.isArray(item)) continue;
      const [to, m] = item;
      if (!m || typeof m.t !== 'string') continue;
      const mine = to === '*' || to === this.id || (Array.isArray(to) && to.includes(this.id)) || (to === 'host' && !!this.host);
      if (!mine) continue;
      if (fromRoom) this.fromRoom(m);
      else if (this.host) this.host.fromPlayer(env.f, m);
    }
  }
  // Is this message from the room's host? A takeover raises the room's epoch; when two tabs both think they
  // run the room, the later epoch wins, then the lower id.
  fromHost(f, e) {
    if (this.host) {
      if (e > this.host.epoch || (e === this.host.epoch && f < this.id)) this.stepDown(f, e);
      return false;
    }
    if (this.hostId === null || e > this.epoch || (e === this.epoch && f === this.hostId)) {
      this.hostId = f; this.epoch = e; this.lastHost = Date.now();
      return true;
    }
    return false;
  }
  fromRoom(m) {
    if (this.refused) return;
    switch (m.t) {
      case 'alive': return;
      case 'bye': this.gone.add(this.hostId); this.elect(!!m.left); return;
      case 'host': if (this.start && this.log.length > m.turn) this.queue('host', { t: 'tail', n: m.turn, c: this.log.slice(m.turn) }); return;
      case 'welcome': {
        this.joining = null;
        // a host from before 2.18 lets every version in, so turn back here
        const other = otherVersion(m.v, this.version);
        if (other) { this.refused = true; this.queue('host', { t: 'leave' }); this.emit({ t: 'error', msg: other }); return; }
        this.code = m.code; break;
      }
      case 'error': this.joining = null; break;
      case 'room': this.view = m.room; break;
      case 'map': this.map = String(m.code || ''); break;
      case 'start': this.start = m; if (!m.resume) { this.log = []; this.next = 0; } break;
      case 'snap': for (let i = 0; i < m.turns.length; i++) this.log[m.tick + i] = m.turns[i]; this.next = m.tick + m.turns.length; break;
      case 'replay': this.log = m.turns.slice(); this.next = m.turns.length; break;
      case 'turns': {
        if (!Array.isArray(m.c)) return;
        for (let i = 0; i < m.c.length; i++) this.log[m.n + i] = m.c[i];
        if (m.n <= this.next) this.next = Math.max(this.next, m.n + m.c.length);
        else if (!this.host && Date.now() - (this.askedAt || 0) > 1000) { this.askedAt = Date.now(); this.queue('host', { t: 'resend', from: this.next }); }
        break;
      }
    }
    this.emit(m);
  }

  // ---- when the host goes quiet
  async hostQuiet() {
    this.electing = true;
    this.emit({ t: '_quiet' });
    try { await this.ch.heartbeat(); } catch { this.electing = false; return; } // our own link is down: reconnecting handles that
    this.electing = false;
    if (Date.now() - this.lastHost <= NET.hostLost || this.host || this.status !== 'open') return;
    this.gone.add(this.hostId);
    this.elect(false);
  }
  // the first player in slot order who is still here runs the room from now on
  elect(left) {
    const v = this.view; if (!v || this.host) return;
    const next = v.slots.filter(s => !s.empty && !s.ai && s.connected && !s.left && !this.gone.has(s.pid)).sort((a, b) => a.slot - b.slot)[0];
    if (!next) return;
    if (next.pid === this.id) this.takeOver(left);
    else { this.hostId = next.pid; this.lastHost = Date.now(); } // give them time; if they are quiet too, the next in line steps up
  }
  takeOver(left) {
    const code = this.view.code, host = this.host = new Hosting(this, code, this.epoch + 1);
    hosted.set(code, host);
    this.hostId = this.id; this.epoch = host.epoch;
    const handlers = host.relay.adopt({ view: this.view, start: this.start, map: this.map, log: this.log, gone: [...this.gone], left, peer: id => id === this.id ? host.self : host.remote(id) });
    for (const [id, h] of handlers) {
      if (id === this.id) host.local = h;
      else { host.peers.set(id, h); host.seen.set(id, Date.now()); }
    }
    const room = host.relay.rooms.get(code);
    this.queue('*', { t: 'host', turn: room.turn });
    // anyone who missed the last turns before the takeover gets them again
    if (room.turn) this.queue('*', { t: 'turns', n: Math.max(0, room.turn - 40), c: room.log.slice(Math.max(0, room.turn - 40)) });
  }
  // another tab runs the room with a better claim: hand it over and rejoin as a player
  stepDown(f, e) {
    hosted.delete(this.host.code);
    this.host = null; this.hostId = f; this.epoch = e; this.lastHost = Date.now(); this.inbox = [];
    this.queue('host', { t: 'join', code: this.code, token: this.id, name: this.name, v: this.version });
  }
}
