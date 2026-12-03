// Multiplayer client: a WebSocket connection that reconnects, and a lockstep session that advances
// the simulation only with turns received from the server (same interface as LocalSession).
import { TICK_RATE } from '../config.js';
import { createMatch, step } from '../sim/sim.js';
import { serialize, deserialize, checksum } from '../sim/state.js';

const TICK_MS = 1000 / TICK_RATE;

export function defaultServer() {
  const saved = (() => { try { return localStorage.getItem('warbox2-server'); } catch { return null; } })();
  if (saved) return saved;
  if (location.protocol === 'http:' || location.protocol === 'https:') return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';
  return 'ws://localhost:8080/ws';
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
  send(obj) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(obj)); }
  close() { this.closedByUs = true; if (this.ws) this.ws.close(); }
}

export function matchFromStart(start) {
  const team = slot => start.mode === '2v2' ? (slot % 2 === 1 ? 1 : 2) : slot;
  return createMatch({ seed: start.seed, mode: 'mp', type: start.mapType,
    players: start.players.map(p => ({ name: p.name, color: p.slot, team: team(p.slot), human: !p.ai, ai: p.ai || null })) });
}

export class NetSession {
  constructor(conn, start) {
    this.conn = conn; this.start = start; this.code = start.code; this.me = start.you;
    this.online = true; this.canPause = false; this.paused = false; this.speed = 1;
    this.state = matchFromStart(start);
    this.queue = []; this.buffer = []; this.waiting = !!start.resume; this.lastStep = performance.now();
    this.notice = start.resume ? 'Rejoining the match…' : null; this.onReplace = null; this.onNotice = null;
    this.off = conn.on(m => this.handle(m));
  }
  dispose() { if (this.off) this.off(); }
  send(cmd) { if (!this.state.over) this.conn.send({ t: 'cmd', c: cmd }); }
  rematch() { this.conn.send({ t: 'rematch' }); this.say('Waiting for the other players to accept the rematch…'); }
  say(text) { this.notice = text; if (this.onNotice) this.onNotice(text); }

  handle(m) {
    switch (m.t) {
      case 'turn': (this.waiting ? this.buffer : this.queue).push(m); break;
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
      case '_closed': if (!this.conn.closedByUs) this.say('Connection lost. Reconnecting…'); break;
    }
  }
  replace(st) { this.state = st; if (this.onReplace) this.onReplace(); }

  update() {
    const out = []; let n = 0;
    // catch up quickly when behind, but never freeze a frame for too long
    const budget = this.queue.length > 40 ? 400 : 8, t0 = performance.now();
    while (this.queue.length && n < budget) {
      const turn = this.queue[0];
      if (turn.n < this.state.tick) { this.queue.shift(); continue; }
      if (turn.n > this.state.tick) break;
      this.queue.shift();
      for (const e of step(this.state, turn.c)) out.push(e);
      n++;
      if (this.state.tick % 100 === 0) this.conn.send({ t: 'hash', n: this.state.tick, h: checksum(this.state) });
      if (performance.now() - t0 > 30) break;
    }
    if (n) this.lastStep = performance.now();
    if (this.state.over && !this.reported) { this.reported = true; this.conn.send({ t: 'over' }); }
    return n > 30 ? out.filter(e => e.type !== 'die' && e.type !== 'fire' && e.type !== 'melee' && e.type !== 'impact') : out;
  }
  alpha() { return Math.min(1, (performance.now() - this.lastStep) / TICK_MS); }
}
