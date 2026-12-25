// Multiplayer client: a WebSocket connection to a Warbox server (online play uses CloudConnection in
// cloud.js, which has the same shape), and a lockstep session that advances the simulation only with turns
// received from the room (same interface as LocalSession).
import { TICK_RATE, VERSION } from '../config.js';
import { createMatch, step } from '../sim/sim.js';
import { serialize, deserialize, checksum } from '../sim/state.js';
import { decodeMap } from '../sim/mapcode.js';

const TICK_MS = 1000 / TICK_RATE;
// Playout buffer. Turns fall due exactly every TICK_MS but reach players unevenly (jitter, TCP holding later
// packets behind a lost one, and online play sending them four at a time). Running each turn the moment it lands makes armies stutter, so
// the client plays turns on its own steady clock, just late enough to absorb nearly all of that unevenness.
export const PLAYOUT = {
  samples: 200,    // recent turn arrivals measured (10 s)
  quantile: 0.97,  // how many of them should arrive in time
  margin: 10,      // ms of headroom on top
  maxDelay: 500,   // never buffer more than this beyond the fastest arrival (ms)
  slower: 0.1, faster: 0.2, gain: 0.08, // the clock drifts towards its target by at most -10% / +20% speed
  jump: 20,        // ticks behind (a hidden tab, a rejoin): jump instead of fast-forwarding
};

// A Warbox server named in the page address (?server=local for the server that served the page, or a
// ws:// address) is used instead of online play.
export function serverFromAddress() {
  try {
    const v = new URLSearchParams(location.search).get('server');
    if (!v) return null;
    if (v === 'local') return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';
    return v;
  } catch { return null; }
}

// keep turns in order whatever order they arrive in, once each
function put(q, t) {
  let i = q.length;
  while (i > 0 && q[i - 1].n > t.n) i--;
  if (i > 0 && q[i - 1].n === t.n) return;
  q.splice(i, 0, t);
}

export class Connection {
  constructor(url) { this.url = url; this.ws = null; this.handlers = new Set(); this.closedByUs = false; this.status = 'closed'; }
  open() {
    return new Promise((resolve, reject) => {
      let ws;
      try { ws = new WebSocket(this.url); } catch (e) { reject(new Error('That server address is not valid.')); return; }
      this.ws = ws; this.status = 'connecting';
      const timer = setTimeout(() => { try { ws.close(); } catch { /* ignore */ } reject(new Error('No answer from the server.')); }, 6000);
      ws.onopen = () => { clearTimeout(timer); this.status = 'open'; resolve(this); };
      ws.onerror = () => { clearTimeout(timer); if (this.status === 'connecting') reject(new Error('Cannot reach the multiplayer server.')); };
      ws.onclose = () => { this.status = 'closed'; for (const h of this.handlers) h({ t: '_closed' }); };
      ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch { return; } for (const h of [...this.handlers]) h(m); };
    });
  }
  on(h) { this.handlers.add(h); return () => this.handlers.delete(h); }
  send(obj) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(obj.t === 'create' || obj.t === 'join' ? { ...obj, v: VERSION } : obj)); }
  close() { this.closedByUs = true; if (this.ws) this.ws.close(); }
}

export function matchFromStart(start) {
  const team = slot => start.mode === '2v2' ? (slot % 2 === 1 ? 1 : 2) : slot;
  const nations = start.map ? decodeMap(start.map).nations : null;   // a custom map brings its own colours
  return createMatch({ seed: start.seed, mode: 'mp', type: start.mapType, custom: start.map || '',
    players: start.players.map(p => ({ name: p.name, color: nations ? nations[p.slot - 1].color : p.slot, team: team(p.slot), human: !p.ai, ai: p.ai || null })) });
}

export class NetSession {
  constructor(conn, start, now = () => performance.now()) {
    this.conn = conn; this.start = start; this.code = start.code; this.me = start.you;
    this.online = true; this.canPause = false; this.paused = false; this.speed = 1;
    this.state = matchFromStart(start);
    this.queue = []; this.buffer = []; this.waiting = !!start.resume;
    this.now = now;
    this.play = 0;          // playout clock in ticks: turn n runs when it reaches n + 1
    this.offsets = [];      // recent arrival offsets: arrival time minus n × TICK_MS
    this.lead = null;       // when turn 0 should run on this clock, given the measured jitter
    this.lastArrival = -Infinity;
    this.newest = -1;       // the latest turn number received
    this.notice = start.resume ? 'Rejoining the match…' : null; this.onReplace = null; this.onNotice = null;
    this.off = conn.on(m => this.handle(m));
  }
  dispose() { if (this.off) this.off(); }
  send(cmd) { if (!this.state.over) this.conn.send({ t: 'cmd', c: cmd }); }
  rematch() { this.conn.send({ t: 'rematch' }); this.say('Waiting for the other players to accept the rematch…'); }
  say(text) { this.notice = text; if (this.onNotice) this.onNotice(text); }

  handle(m) {
    switch (m.t) {
      case 'turns': {
        if (!Array.isArray(m.c)) break;
        if (this.quiet) { this.quiet = false; this.say(null); }
        for (let i = 0; i < m.c.length; i++) {
          const t = { n: m.n + i, c: m.c[i] };
          if (t.n > this.newest) { this.newest = t.n; this.arrived(t.n); } // turns sent again say nothing about timing
          put(this.waiting ? this.buffer : this.queue, t);
        }
        break;
      }
      case 'snapreq': this.conn.send({ t: 'snap', tick: this.state.tick, data: serialize(this.state) }); break;
      case 'snap': {
        const st = deserialize(m.data);
        this.replace(st);
        this.queue = m.turns.map((c, i) => ({ n: m.tick + i, c })).concat(this.buffer.filter(t => t.n >= m.tick + m.turns.length));
        this.buffer = []; this.waiting = false; this.say(null);
        break;
      }
      case 'replay': {
        this.replace(matchFromStart(this.start));
        this.queue = m.turns.map((c, i) => ({ n: i, c })).concat(this.buffer.filter(t => t.n >= m.turns.length));
        this.buffer = []; this.waiting = false; this.say(null);
        break;
      }
      case 'paused': this.say(`${m.who} lost connection. Waiting up to ${Math.round(m.ms / 1000)} s for them to return…`); break;
      case 'resumed': this.say(null); break;
      case 'desync': this.say('The game fell out of sync; restoring from the host…'); this.waiting = true; break;
      case 'rematchVotes': this.say('Rematch requested. Waiting for everyone to accept…'); break;
      case '_quiet': this.quiet = true; this.say('No word from the host. Waiting…'); break;
      case '_closed': if (!this.conn.closedByUs) this.say('Connection lost. Reconnecting…'); break;
    }
  }
  replace(st) { this.state = st; if (this.onReplace) this.onReplace(); }

  // Each turn's arrival is measured against the room's steady clock. The spread of those offsets is the
  // network's jitter, and the playout clock trails far enough behind to absorb nearly all of it.
  arrived(n) {
    const t = this.now(), o = this.offsets;
    // a hidden tab may get its messages late: those say nothing about the network
    if (typeof document !== 'undefined' && document.hidden) { o.length = 0; this.lead = null; return; }
    if (t - this.lastArrival > 1000) o.length = 0; // the match was paused or the link stalled: measure afresh
    this.lastArrival = t;
    o.push(t - n * TICK_MS); if (o.length > PLAYOUT.samples) o.shift();
    const s = o.slice().sort((a, b) => a - b), q = s[Math.min(s.length - 1, Math.floor(PLAYOUT.quantile * s.length))];
    this.lead = Math.min(q, s[0] + PLAYOUT.maxDelay) + PLAYOUT.margin;
  }

  update(dt = TICK_MS) {
    const out = [], t0 = this.now(); let n = 0;
    if (this.lead === null) this.play = this.state.tick + this.queue.length; // no timing yet: run what has arrived
    else {
      const err = (t0 - this.lead) / TICK_MS + 1 - this.play;
      if (err > PLAYOUT.jump) this.play += err;
      else this.play += dt / TICK_MS * (1 + Math.max(-PLAYOUT.slower, Math.min(PLAYOUT.faster, err * PLAYOUT.gain)));
    }
    // catch up quickly when far behind, but never freeze a frame for too long
    const budget = this.queue.length > 40 ? 400 : 8;
    while (this.queue.length && n < budget) {
      const turn = this.queue[0];
      if (turn.n < this.state.tick) { this.queue.shift(); continue; }
      if (turn.n > this.state.tick || this.play < turn.n + 1) break;
      this.queue.shift();
      for (const e of step(this.state, turn.c)) out.push(e);
      n++;
      if (this.state.tick % 100 === 0) this.conn.send({ t: 'hash', n: this.state.tick, h: checksum(this.state) });
      if (this.now() - t0 > 30) break;
    }
    // never run ahead of the turns that have arrived: hold the newest state until the next one lands
    if (this.play > this.state.tick + 1) this.play = this.state.tick + 1;
    if (this.state.over && !this.reported) { this.reported = true; this.conn.send({ t: 'over' }); }
    return n > 30 ? out.filter(e => e.type !== 'die' && e.type !== 'fire' && e.type !== 'melee' && e.type !== 'impact') : out;
  }
  alpha() { return Math.max(0, Math.min(1, this.play - this.state.tick)); }
}
