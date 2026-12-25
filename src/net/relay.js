// The multiplayer room: lobby slots, lockstep turns, drops and rejoins, desync repair and rematches.
// It runs in the Node server (server/server.js) and, for online play, in the browser of the player who
// created the room (src/net/cloud.js). It never simulates anything: players send their commands, the
// room stamps them into 50 ms turns and sends every turn to everyone.
//
// A peer is anything with send(msg). The owner calls connect(peer) for each player's link, passes that
// player's messages to the handler it returns, and calls tick() every TURN_MS.

import { decodeMap } from '../sim/mapcode.js';
import { buildMap, mapPrint } from '../sim/custommap.js';
import { mapProblems, playable, onlineMode } from '../sim/mapcheck.js';

export const TURN_MS = 50;
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
// AI fill-ins: the same personality on both sides of a mirrored slot pair, so AI-filled teams stay even
const AI_PERSONALITY = ['opportunist', 'opportunist', 'warlord', 'warlord'];
const AI_NAMES = ['Valdoria', 'Kesh', 'Orrin', 'Talmark'];
const CMD_TYPES = new Set(['order', 'claim', 'build', 'recruit', 'develop', 'age', 'doctrine', 'rally', 'surrender', 'trade']);
const MAP_TYPES = ['continent', 'highlands', 'rivers', 'islands'];

export const cleanName = s => String(s || '').replace(/[\u0000-\u001f\u007f<>"&]/g, '').trim().slice(0, 16) || 'Player';

// A custom map a host brings, checked like any map from outside: its code, the mode it is for, the print every player's
// game must arrive at, and who its nations are. null when it cannot be played online.
export function onlineMap(code) {
  try {
    const m = decodeMap(code), mode = onlineMode(m), map = mode && buildMap(m);
    return map && playable(mapProblems(m, map)) ? { code, mode, print: mapPrint(map), nations: m.nations } : null;
  } catch (e) { return null; }
}

// The room only passes commands on, and every player's game works out the match from them. Two versions with different
// rules would drift apart, so a room takes only players who have the version of the player who made it. Games before
// 2.18 send no version, and show the refusal like any other error. null when the versions match.
const parts = v => String(v || '').split('.').map(n => +n || 0);
export function otherVersion(room, mine, rejoin = false) {
  if (String(room || '') === String(mine || '')) return null;
  const a = parts(room), b = parts(mine), k = [0, 1, 2].find(i => (a[i] || 0) !== (b[i] || 0));
  if ((a[k] || 0) > (b[k] || 0)) return `This room plays Warbox ${room}. Reload the page to update your game.`;
  return rejoin ? 'This match runs on an older version of Warbox, so your game can\'t rejoin it.' : 'The host has an older version of Warbox. They should reload the page and open a new room.';
}

export class Relay {
  // random(n): a whole number from 0 to n - 1 (the Node server passes crypto.randomInt).
  // batch: turns per 'turns' message. publicIds: the peer's own id is its rejoin token (online play, where
  // every message is seen by the whole channel anyway). fanout(peers, msg): send one message to many peers.
  constructor({ now = () => Date.now(), random = n => Math.floor(Math.random() * n), grace = 45000, batch = 1, code = null, publicIds = false, fanout = null } = {}) {
    Object.assign(this, { now, random, grace, batch, fixedCode: code, publicIds, fanout });
    this.rooms = new Map();     // code -> room
    this.byToken = new Map();   // player token -> { room, player }
  }

  newCode() {
    if (this.fixedCode) return this.fixedCode();
    let c; do { c = Array.from({ length: 4 }, () => CODE_CHARS[this.random(CODE_CHARS.length)]).join(''); } while (this.rooms.has(c));
    return c;
  }
  newId() { return Array.from({ length: 16 }, () => this.random(256).toString(16).padStart(2, '0')).join(''); }

  newRoom(code, mode, mapType, map = null, v = '') {
    mode = (map ? map.mode : mode) === '2v2' ? '2v2' : '1v1';
    const size = mode === '2v2' ? 4 : 2;
    const room = { code, mode, size, map, v: String(v || '').slice(0, 12), mapType: MAP_TYPES.includes(mapType) ? mapType : 'continent', phase: 'lobby',
      slots: new Array(size).fill(null), host: 1, turn: 0, sent: 0, log: [], pending: [], hashes: new Map(), paused: null, rematch: new Set(), seed: '', created: this.now() };
    this.rooms.set(code, room);
    return room;
  }

  view(room) {
    const map = room.map, has = p => !map ? {} : { map: p.print === undefined ? 'wait' : p.print === map.print ? 'ok' : 'bad' };
    return { code: room.code, v: room.v, mode: room.mode, mapType: room.mapType, custom: map ? map.print : null, phase: room.phase, host: room.host, size: room.size,
      slots: room.slots.map((p, i) => !p ? { slot: i + 1, empty: true }
        : p.ai ? { slot: i + 1, name: 'AI', ai: true, difficulty: p.difficulty, ready: true, connected: true }
        : { slot: i + 1, name: p.name, pid: p.pid, ready: p.ready, connected: p.connected, left: !!p.left, aiTook: !!p.aiTook, ...has(p) }),
      paused: room.paused ? { who: room.paused.who, until: room.paused.until } : null };
  }
  sendTo(players, msg) {
    const peers = players.filter(p => p && !p.ai && p.ws && p.connected).map(p => p.ws);
    if (!peers.length) return;
    if (this.fanout) this.fanout(peers, msg); else for (const w of peers) w.send(msg);
  }
  broadcastRoom(room) { this.sendTo(room.slots, { t: 'room', room: this.view(room) }); }
  sendAll(room, msg) { this.sendTo(room.slots.filter(p => p && p.live), msg); }
  slotOf(room, p) { return room.slots.indexOf(p) + 1; }
  players(room) { return room.slots.map((p, i) => ({ slot: i + 1, name: p.ai ? AI_NAMES[i] : p.name, ai: p.ai ? { personality: room.map ? room.map.nations[i].who : AI_PERSONALITY[i], difficulty: p.difficulty } : null })); }
  startOf(room, p, more = {}) { return { t: 'start', seed: room.seed, mode: room.mode, mapType: room.mapType, ...(room.map ? { map: room.map.code } : {}), players: this.players(room), you: this.slotOf(room, p), code: room.code, ...more }; }

  // one player's link; room and player are given when the room was taken over from another host
  connect(ws, room = null, player = null) {
    const relay = this, h = { room, me: player, budget: 30, refill: this.now(), lastResend: 0, lastMap: { read: 0, send: 0 } };
    const mapDue = (what, ms) => { const now = relay.now(); if (now - h.lastMap[what] < ms) return false; h.lastMap[what] = now; return true; };   // building or sending a map is work: not too often
    h.message = m => {
      if (!m || typeof m.t !== 'string') return;
      let room = h.room, me = h.me;
      switch (m.t) {
        case 'ping': ws.send({ t: 'pong', at: m.at }); break;
        case 'create': {
          const map = m.map && mapDue('read', 500) ? onlineMap(m.map) : null;
          if (m.map && !map) { ws.send({ t: 'error', msg: 'This map can\'t be played online.' }); return; }
          h.leave();
          room = h.room = relay.newRoom(relay.newCode(), m.mode, m.mapType, map, m.v);
          h.me = relay.addPlayer(room, ws, m.name);
          relay.broadcastRoom(room);
          break;
        }
        case 'join': {
          const r = relay.rooms.get(String(m.code || '').toUpperCase());
          if (!r) { ws.send({ t: 'error', msg: 'No room with that code. Check it with your friend.' }); return; }
          // rejoin with a token (reconnect), or take a free slot in the lobby
          const known = m.token && relay.byToken.get(m.token), other = otherVersion(r.v, m.v, known && known.room === r && r.phase !== 'lobby');
          if (other) { ws.send({ t: 'error', msg: other }); return; }
          if (known && known.room === r) {
            h.leave(true); h.room = r; h.me = known.player;
            const p = h.me; p.ws = ws; p.connected = true; p.live = false; p.left = false;
            relay.resume(r, p); return;
          }
          if (r.phase !== 'lobby') { ws.send({ t: 'error', msg: 'That match has already started.' }); return; }
          if (!r.slots.some(s => !s)) { ws.send({ t: 'error', msg: 'That room is full.' }); return; }
          h.leave(); h.room = r; h.me = relay.addPlayer(r, ws, m.name);
          relay.broadcastRoom(r);
          break;
        }
        case 'slot': {
          if (!room || room.phase !== 'lobby' || !me) return;
          const s = (m.slot | 0) - 1; if (s < 0 || s >= room.size || room.slots[s]) return;
          room.slots[room.slots.indexOf(me)] = null; room.slots[s] = me; me.ready = false;
          relay.broadcastRoom(room); break;
        }
        case 'ai': {
          if (!room || room.phase !== 'lobby' || !me || relay.slotOf(room, me) !== room.host) return;
          const s = (m.slot | 0) - 1; if (s < 0 || s >= room.size) return;
          if (m.on && !room.slots[s]) room.slots[s] = { ai: true, difficulty: room.map ? room.map.nations[s].hard : ['easy', 'normal', 'hard'].includes(m.difficulty) ? m.difficulty : 'normal' };
          else if (!m.on && room.slots[s] && room.slots[s].ai) room.slots[s] = null;
          relay.broadcastRoom(room); break;
        }
        // a custom map: each player asks for it once, builds it, and says what came out
        case 'map': if (room && me && room.map && mapDue('send', 1000)) ws.send({ t: 'map', code: room.map.code }); break;
        case 'hasMap': if (room && me && room.map && room.phase === 'lobby') { me.print = m.print >>> 0; relay.broadcastRoom(room); } break;
        case 'ready': if (room && me && room.phase === 'lobby') { me.ready = !!m.on; relay.broadcastRoom(room); } break;
        case 'start': {
          if (!room || !me || room.phase !== 'lobby' || relay.slotOf(room, me) !== room.host) return;
          if (room.slots.some(p => !p || (!p.ai && (!p.ready || !p.connected)))) { ws.send({ t: 'error', msg: 'Every slot needs a ready player or an AI.' }); return; }
          const off = room.map && room.slots.find(p => !p.ai && p.print !== room.map.print);
          if (off) { ws.send({ t: 'error', msg: off.print === undefined ? `${off.name} is still getting the map.` : `${off.name}'s game reads this map differently. Everyone should reload the page.` }); return; }
          relay.startMatch(room); break;
        }
        case 'cmd': {
          if (!room || !me || room.phase !== 'playing') return;
          const now = relay.now(); h.budget = Math.min(30, h.budget + (now - h.refill) / 1000 * 15); h.refill = now;
          if (h.budget < 1) return; h.budget--;
          const c = sanitize(m.c); if (!c) return;
          c.p = relay.slotOf(room, me);
          room.pending.push(c); break;
        }
        case 'hash': if (room && me && room.phase === 'playing') relay.checkHash(room, me, m.n | 0, m.h >>> 0); break;
        case 'snap': {
          if (!room || !room.snapWait || room.snapDonor !== me || typeof m.data !== 'string') return;
          const tick = Math.max(0, Math.min(room.sent, m.tick | 0));
          const waiters = room.snapWait; room.snapWait = null; room.snapDonor = null;
          const live = waiters.filter(w => w.connected);
          relay.sendTo(live, { t: 'snap', tick, data: m.data, turns: room.log.slice(tick, room.sent) });
          for (const w of live) w.live = true;
          relay.maybeUnpause(room);
          break;
        }
        // a player who is missing turns (a message was lost) asks for them again
        case 'resend': {
          if (!room || !me || !me.live || room.phase === 'lobby') return;
          const now = relay.now(); if (now - h.lastResend < 1000) return; h.lastResend = now;
          const from = Math.max(0, Math.min(room.sent, m.from | 0));
          if (from < room.sent) ws.send({ t: 'turns', n: from, c: room.log.slice(from, room.sent) });
          break;
        }
        // after a takeover: turns the old host sent that the new one never received
        case 'tail': {
          if (!room || !me || room.phase !== 'playing' || (m.n | 0) !== room.turn || room.turn !== room.sent || !Array.isArray(m.c) || m.c.length > 400) return;
          const turns = m.c.map(cs => Array.isArray(cs) ? cs.map(sanitizeStamped).filter(Boolean) : []);
          room.log.push(...turns); room.turn = room.sent = room.log.length;
          relay.sendAll(room, { t: 'turns', n: m.n, c: turns });
          break;
        }
        case 'over': if (room && room.phase === 'playing') { room.phase = 'over'; relay.flushTurns(room); relay.broadcastRoom(room); } break;
        case 'rematch': {
          if (!room || !me || room.phase !== 'over') return;
          room.rematch.add(relay.slotOf(room, me));
          const humans = room.slots.filter(p => p && !p.ai && p.connected).map(p => relay.slotOf(room, p));
          if (humans.every(s => room.rematch.has(s))) relay.startMatch(room);
          else relay.sendAll(room, { t: 'rematchVotes', votes: [...room.rematch] });
          break;
        }
        case 'leave': h.leave(); ws.send({ t: 'left' }); break;
      }
    };
    h.closed = () => h.leave(true);
    h.leave = dropped => {
      const r = h.room, p = h.me;
      if (!r || !p) return;
      h.room = null; h.me = null;
      if (p.ws !== ws) return;           // this player already reconnected on a newer link
      if (r.phase === 'lobby' || !dropped) {
        if (r.phase === 'lobby') { r.slots[r.slots.indexOf(p)] = null; relay.byToken.delete(p.token); }
        else { p.connected = false; p.left = true; }
      } else { p.connected = false; p.live = false; if (r.phase === 'playing') relay.pauseFor(r, p); }
      if (r.snapWait) { r.snapWait = r.snapWait.filter(w => w !== p); if (r.snapDonor === p || !r.snapWait.length) relay.requestSnap(r, r.snapWait); }
      if (r.slots.every(s => !s || s.ai || !s.connected)) relay.scheduleCleanup(r);
      else {
        if (r.phase === 'lobby' && !r.slots[r.host - 1]) { const i = r.slots.findIndex(s => s && !s.ai); if (i >= 0) r.host = i + 1; }
        relay.broadcastRoom(r);
      }
    };
    return h;
  }

  addPlayer(room, ws, name) {
    const s = room.slots.findIndex(x => !x);
    const pid = this.publicIds && ws.id ? ws.id : this.newId();
    const p = { name: cleanName(name), pid, token: this.publicIds ? pid : this.newId(), ready: false, connected: true, live: false, ws };
    room.slots[s] = p; this.byToken.set(p.token, { room, player: p });
    ws.send({ t: 'welcome', token: p.token, pid: p.pid, code: room.code, v: room.v });
    return p;
  }

  startMatch(room) {
    Object.assign(room, { phase: 'playing', turn: 0, sent: 0, log: [], pending: [], hashes: new Map(), rematch: new Set(), paused: null });
    room.seed = Array.from({ length: 5 }, () => this.random(256).toString(16).padStart(2, '0')).join('');
    for (const p of room.slots) if (p && !p.ai && p.connected) { p.live = true; p.ws.send(this.startOf(room, p)); }
    this.broadcastRoom(room);
  }

  // a dropped player: pause the match, then hand the nation to the AI (2v2) or concede (1v1)
  pauseFor(room, p) {
    this.flushTurns(room);
    room.paused = { who: p.name, until: this.now() + this.grace, slot: this.slotOf(room, p) };
    this.sendAll(room, { t: 'paused', who: p.name, ms: this.grace });
  }
  maybeUnpause(room) {
    if (!room.paused) return;
    const p = room.slots[room.paused.slot - 1];
    if (p && p.connected && p.live) { room.paused = null; this.sendAll(room, { t: 'resumed' }); this.broadcastRoom(room); }
  }
  resume(room, p) {
    p.ws.send({ t: 'welcome', token: p.token, pid: p.pid, code: room.code, v: room.v });
    if (room.phase === 'lobby') { this.broadcastRoom(room); return; }
    p.ws.send(this.startOf(room, p, { resume: true }));
    if (p.aiTook && room.phase === 'playing') { p.aiTook = false; room.pending.push({ p: this.slotOf(room, p), type: 'aiControl', on: false }); }
    this.requestSnap(room, [...(room.snapWait || []).filter(w => w !== p), p]);
    this.broadcastRoom(room);
  }

  // bring the given players up to date: a snapshot from a live player, or a full replay of the turn log
  requestSnap(room, waiters) {
    waiters = waiters.filter(w => w.connected);
    room.snapWait = null; room.snapDonor = null;
    if (!waiters.length) return;
    const donor = room.slots.find(q => q && !q.ai && q.connected && q.live && !waiters.includes(q));
    if (donor) { room.snapWait = waiters; room.snapDonor = donor; room.snapAt = this.now(); donor.ws.send({ t: 'snapreq' }); return; }
    this.replay(room, waiters);
  }
  replay(room, waiters) {
    const live = waiters.filter(w => w.connected);
    this.sendTo(live, { t: 'replay', turns: room.log.slice(0, room.sent) });
    for (const w of live) w.live = true;
    this.maybeUnpause(room);
  }

  checkHash(room, p, n, h) {
    let rec = room.hashes.get(n); if (!rec) room.hashes.set(n, rec = new Map());
    rec.set(this.slotOf(room, p), h);
    const live = room.slots.filter(q => q && !q.ai && q.connected && q.live).map(q => this.slotOf(room, q));
    if (live.every(s => rec.has(s))) {
      const vals = new Set([...rec.values()]);
      room.hashes.delete(n);
      if (vals.size > 1 && !room.snapWait) {
        // desync: the most common state wins (ties go to the lowest slot); the others reload a snapshot of it
        const votes = new Map(); for (const v of rec.values()) votes.set(v, (votes.get(v) || 0) + 1);
        let best = null, bestN = 0; for (const s of live) { const v = rec.get(s); if (votes.get(v) > bestN) { best = v; bestN = votes.get(v); } }
        const wrong = live.filter(s => rec.get(s) !== best).map(s => room.slots[s - 1]);
        for (const q of wrong) { q.live = false; q.ws.send({ t: 'desync', tick: n }); }
        this.requestSnap(room, wrong);
      }
    }
    for (const k of room.hashes.keys()) if (k < n - 400) room.hashes.delete(k);
  }

  // One turn for every room. The owner calls this every TURN_MS on a clock that does not drift.
  tick() { for (const room of this.rooms.values()) this.roomTurn(room); }
  roomTurn(room) {
    const now = this.now();
    if (room.phase !== 'playing' && room.phase !== 'over') return;
    if (room.paused) {
      if (now < room.paused.until) return;
      const slot = room.paused.slot; room.paused = null;
      const gone = room.slots[slot - 1];
      if (room.mode === '2v2') { room.pending.push({ p: slot, type: 'aiControl', on: true }); if (gone) gone.aiTook = true; }
      else room.pending.push({ p: slot, type: 'surrender', reason: 'left' });
      this.sendAll(room, { t: 'resumed' });
    }
    if (room.snapWait && now - room.snapAt > 15000) { const w = room.snapWait; room.snapWait = null; room.snapDonor = null; this.replay(room, w); }
    room.log.push(room.pending); room.pending = []; room.turn++;
    if (room.turn - room.sent >= this.batch) this.flushTurns(room);
  }
  flushTurns(room) {
    if (room.sent >= room.turn) return;
    const msg = { t: 'turns', n: room.sent, c: room.log.slice(room.sent, room.turn) };
    room.sent = room.turn;
    this.sendAll(room, msg);
  }

  scheduleCleanup(room) {
    clearTimeout(room.cleanup);
    room.cleanup = setTimeout(() => {
      if (room.slots.every(s => !s || s.ai || !s.connected)) { this.rooms.delete(room.code); for (const p of room.slots) if (p && p.token) this.byToken.delete(p.token); }
    }, room.phase === 'lobby' ? 5000 : this.grace + 60000);
  }

  // Take over a room whose host has gone, from what this player already knows: the last room view, the
  // match's start message, the custom map if there is one, and the turns received so far. Returns a handler for each player still here.
  adopt({ view, start, log, map = '', gone = [], left = false, peer }) {
    const custom = view.custom != null && onlineMap((start && start.map) || map);
    const room = this.newRoom(view.code, view.mode, view.mapType, custom || null, view.v);
    room.phase = view.phase;
    if (start) room.seed = start.seed;
    room.log = Array.from({ length: log.length }, (_, i) => log[i] || []);
    room.turn = room.sent = room.log.length;
    const handlers = new Map();
    for (const s of view.slots) {
      if (s.empty) continue;
      if (s.ai) { room.slots[s.slot - 1] = { ai: true, difficulty: s.difficulty || 'normal' }; continue; }
      const out = gone.includes(s.pid);
      if (out && room.phase === 'lobby') continue;
      const p = { name: s.name, pid: s.pid, token: s.pid, ready: s.ready, connected: s.connected && !out, left: s.left || (out && left), aiTook: s.aiTook, ws: null };
      if (custom && s.map === 'ok') p.print = custom.print;
      p.live = p.connected && room.phase !== 'lobby';
      room.slots[s.slot - 1] = p;
      this.byToken.set(p.token, { room, player: p });
      if (p.connected) { p.ws = peer(p.pid); handlers.set(p.pid, this.connect(p.ws, room, p)); }
    }
    const mine = room.slots.findIndex(p => p && !p.ai && p.ws && p.ws.local);
    room.host = mine >= 0 ? mine + 1 : 1;
    if (room.phase === 'playing') {
      const away = room.slots.find(p => p && !p.ai && !p.connected && !p.left && !p.aiTook);
      if (away) this.pauseFor(room, away);
    }
    this.broadcastRoom(room);
    return handlers;
  }
}

export function sanitize(c) {
  if (!c || typeof c !== 'object' || !CMD_TYPES.has(c.type)) return null;
  const out = { type: c.type };
  for (const k of ['region', 'x', 'y', 'target']) if (c[k] !== undefined) { const v = Number(c[k]); if (!Number.isFinite(v) || Math.abs(v) > 10000) return null; out[k] = Math.round(v * 100) / 100; }
  if (c.type === 'rally' && c.x === null) out.x = null;
  for (const k of ['kind', 'role', 'mode', 'id', 'action', 'give', 'get']) if (c[k] !== undefined) { if (typeof c[k] !== 'string' || c[k].length > 20) return null; out[k] = c[k]; }
  if (c.squads !== undefined) { if (!Array.isArray(c.squads) || c.squads.length > 200) return null; out.squads = c.squads.map(v => v | 0); }
  return out;
}
// a command already stamped by a host: the player's slot, and the two commands only a host issues
function sanitizeStamped(c) {
  if (!c || typeof c !== 'object') return null;
  const p = c.p | 0; if (p < 1 || p > 4) return null;
  if (c.type === 'aiControl') return { p, type: 'aiControl', on: !!c.on };
  if (c.type === 'surrender' && c.reason === 'left') return { p, type: 'surrender', reason: 'left' };
  const out = sanitize(c); if (out) out.p = p;
  return out;
}
