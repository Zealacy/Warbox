// Warbox multiplayer server: serves the game files and relays lockstep turns over WebSocket.
// No dependencies (Node 18+). Run: node server/server.js   (PORT=8080 by default)
//
// How multiplayer works: every client runs the same deterministic simulation. Clients send only their
// commands; this server stamps them into 50 ms turns and broadcasts each turn to everyone in the room.
// It never simulates anything itself. It keeps the turn log, so a player who drops out can rejoin from a
// snapshot (asked of a connected player) or by replaying the whole match.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +(process.env.PORT || 8080), HOST = process.env.HOST || '0.0.0.0';
const TURN_MS = 50;                 // one simulation tick per turn (20 per second)
const GRACE_MS = +(process.env.GRACE_MS || 45000);   // how long a match waits for a dropped player
const MAX_MSG = 64 * 1024, MAX_SNAP = 8 * 1024 * 1024;
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
// AI fill-ins: the same personality on both sides of a mirrored slot pair, so AI-filled teams stay even
const AI_PERSONALITY = ['opportunist', 'opportunist', 'warlord', 'warlord'];
const CMD_TYPES = new Set(['order', 'claim', 'build', 'recruit', 'develop', 'age', 'doctrine', 'rally', 'surrender', 'trade']);

// ------------------------------------------------------------ static files
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.md': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let url;
  try { url = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (url === '/health') { res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ ok: true, rooms: rooms.size })); return; }
  if (url.endsWith('/')) url += 'index.html';
  const file = path.resolve(ROOT, '.' + url);
  if (!file.startsWith(ROOT + path.sep) || url.split('/').some(p => p.startsWith('.')) || url.startsWith('/server/') || url.startsWith('/node_modules/')) { res.writeHead(404).end('Not found'); return; }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404).end('Not found'); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' });
    fs.createReadStream(file).pipe(res);
  });
});

// ------------------------------------------------------------ minimal WebSocket (RFC 6455)
class Socket {
  constructor(sock) {
    this.sock = sock; this.buf = Buffer.alloc(0); this.frag = null; this.open = true;
    this.onmessage = null; this.onclose = null;
    sock.setNoDelay(true);
    sock.on('data', d => this.data(d));
    sock.on('close', () => this.closed());
    sock.on('error', () => this.closed());
  }
  data(d) {
    this.buf = Buffer.concat([this.buf, d]);
    for (;;) {
      if (this.buf.length < 2) return;
      const b0 = this.buf[0], b1 = this.buf[1], fin = b0 & 0x80, op = b0 & 0x0f, masked = b1 & 0x80;
      let len = b1 & 0x7f, off = 2;
      if (len === 126) { if (this.buf.length < 4) return; len = this.buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (this.buf.length < 10) return; const big = this.buf.readBigUInt64BE(2); if (big > BigInt(MAX_SNAP)) return this.close(1009); len = Number(big); off = 10; }
      if (!masked) return this.close(1002);
      if (len > MAX_SNAP) return this.close(1009);
      if (this.buf.length < off + 4 + len) return;
      const mask = this.buf.subarray(off, off + 4), payload = Buffer.from(this.buf.subarray(off + 4, off + 4 + len));
      for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];
      this.buf = this.buf.subarray(off + 4 + len);
      if (op === 0x8) return this.close(1000);
      if (op === 0x9) { this.frame(0xa, payload); continue; }
      if (op === 0xa) continue;
      if (op === 0x1 || op === 0x0) {
        this.frag = this.frag ? Buffer.concat([this.frag, payload]) : payload;
        if (this.frag.length > MAX_SNAP) return this.close(1009);
        if (fin) { const text = this.frag.toString('utf8'); this.frag = null; if (this.onmessage) this.onmessage(text); }
      }
    }
  }
  frame(op, payload) {
    if (!this.open) return;
    const n = payload.length; let head;
    if (n < 126) head = Buffer.from([0x80 | op, n]);
    else if (n < 65536) { head = Buffer.alloc(4); head[0] = 0x80 | op; head[1] = 126; head.writeUInt16BE(n, 2); }
    else { head = Buffer.alloc(10); head[0] = 0x80 | op; head[1] = 127; head.writeBigUInt64BE(BigInt(n), 2); }
    this.sock.write(Buffer.concat([head, payload]));
  }
  send(obj) { this.frame(0x1, Buffer.from(JSON.stringify(obj))); }
  close(code = 1000) { if (!this.open) return; const p = Buffer.alloc(2); p.writeUInt16BE(code); this.frame(0x8, p); this.open = false; this.sock.end(); this.closed(); }
  closed() { if (this.dead) return; this.dead = true; this.open = false; if (this.onclose) this.onclose(); }
}

server.on('upgrade', (req, sock) => {
  if (new URL(req.url, 'http://x').pathname !== '/ws' || (req.headers.upgrade || '').toLowerCase() !== 'websocket') { sock.destroy(); return; }
  const key = req.headers['sec-websocket-key'];
  if (!key) { sock.destroy(); return; }
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  connect(new Socket(sock));
});

// ------------------------------------------------------------ rooms and lockstep
const rooms = new Map();      // code -> room
const byToken = new Map();    // player token -> { room, player }

function newCode() { let c; do { c = Array.from({ length: 4 }, () => CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]).join(''); } while (rooms.has(c)); return c; }
const cleanName = s => String(s || '').replace(/[\u0000-\u001f\u007f<>"&]/g, '').trim().slice(0, 16) || 'Player';

function roomView(room, me) {
  return { code: room.code, mode: room.mode, mapType: room.mapType, phase: room.phase, host: room.host, size: room.size,
    slots: room.slots.map((p, i) => p ? { slot: i + 1, name: p.ai ? 'AI' : p.name, ai: !!p.ai, ready: p.ai || p.ready, connected: p.ai || p.connected, you: p === me } : { slot: i + 1, empty: true }),
    paused: room.paused ? { who: room.paused.who, until: room.paused.until } : null };
}
function broadcastRoom(room) { for (const p of room.slots) if (p && !p.ai && p.ws && p.connected) p.ws.send({ t: 'room', room: roomView(room, p) }); }
function sendAll(room, msg) { for (const p of room.slots) if (p && !p.ai && p.ws && p.connected && p.live) p.ws.send(msg); }

function connect(ws) {
  let me = null, room = null, cmdBudget = 30, lastRefill = Date.now();
  ws.onmessage = text => {
    if (text.length > MAX_MSG && !text.startsWith('{"t":"snap"')) { ws.close(1009); return; }
    let m; try { m = JSON.parse(text); } catch { return; }
    if (!m || typeof m.t !== 'string') return;
    switch (m.t) {
      case 'ping': ws.send({ t: 'pong', at: m.at }); break;
      case 'create': {
        leave();
        const mode = m.mode === '2v2' ? '2v2' : '1v1', size = mode === '2v2' ? 4 : 2;
        room = { code: newCode(), mode, size, mapType: ['continent', 'highlands', 'rivers', 'islands'].includes(m.mapType) ? m.mapType : 'continent', phase: 'lobby',
          slots: new Array(size).fill(null), host: 1, turn: 0, log: [], pending: [], hashes: new Map(), paused: null, rematch: new Set(), seed: '', created: Date.now() };
        rooms.set(room.code, room);
        me = addPlayer(room, ws, m.name);
        broadcastRoom(room);
        break;
      }
      case 'join': {
        const r = rooms.get(String(m.code || '').toUpperCase());
        if (!r) { ws.send({ t: 'error', msg: 'No room with that code. Check the four letters with your friend.' }); return; }
        // rejoin with a token (reconnect), or take a free slot in the lobby
        const known = m.token && byToken.get(m.token);
        if (known && known.room === r) { leave(true); room = r; me = known.player; me.ws = ws; me.connected = true; me.live = false; resume(room, me); return; }
        if (r.phase !== 'lobby') { ws.send({ t: 'error', msg: 'That match has already started.' }); return; }
        const free = r.slots.findIndex(s => !s);
        if (free < 0) { ws.send({ t: 'error', msg: 'That room is full.' }); return; }
        leave(); room = r; me = addPlayer(room, ws, m.name);
        broadcastRoom(room);
        break;
      }
      case 'slot': {
        if (!room || room.phase !== 'lobby' || !me) return;
        const s = (m.slot | 0) - 1; if (s < 0 || s >= room.size || room.slots[s]) return;
        room.slots[room.slots.indexOf(me)] = null; room.slots[s] = me; me.ready = false;
        broadcastRoom(room); break;
      }
      case 'ai': {
        if (!room || room.phase !== 'lobby' || !me || slotOf(room, me) !== room.host) return;
        const s = (m.slot | 0) - 1; if (s < 0 || s >= room.size) return;
        if (m.on && !room.slots[s]) room.slots[s] = { ai: true, difficulty: ['easy', 'normal', 'hard'].includes(m.difficulty) ? m.difficulty : 'normal' };
        else if (!m.on && room.slots[s] && room.slots[s].ai) room.slots[s] = null;
        broadcastRoom(room); break;
      }
      case 'ready': if (room && me && room.phase === 'lobby') { me.ready = !!m.on; broadcastRoom(room); } break;
      case 'start': {
        if (!room || !me || room.phase !== 'lobby' || slotOf(room, me) !== room.host) return;
        if (room.slots.some(p => !p || (!p.ai && (!p.ready || !p.connected)))) { ws.send({ t: 'error', msg: 'Every slot needs a ready player or an AI.' }); return; }
        startMatch(room); break;
      }
      case 'cmd': {
        if (!room || !me || room.phase !== 'playing') return;
        const now = Date.now(); cmdBudget = Math.min(30, cmdBudget + (now - lastRefill) / 1000 * 15); lastRefill = now;
        if (cmdBudget < 1) return; cmdBudget--;
        const c = sanitize(m.c); if (!c) return;
        c.p = slotOf(room, me);
        room.pending.push(c); break;
      }
      case 'hash': if (room && me && room.phase === 'playing') checkHash(room, me, m.n | 0, m.h >>> 0); break;
      case 'snap': {
        if (!room || !room.snapWait || room.snapDonor !== me || typeof m.data !== 'string') return;
        const tick = Math.max(0, Math.min(room.turn, m.tick | 0));
        const waiters = room.snapWait; room.snapWait = null; room.snapDonor = null;
        for (const w of waiters) if (w.connected) { w.ws.send({ t: 'snap', tick, data: m.data, turns: room.log.slice(tick) }); w.live = true; }
        maybeUnpause(room);
        break;
      }
      case 'over': if (room && room.phase === 'playing') { room.phase = 'over'; broadcastRoom(room); } break;
      case 'rematch': {
        if (!room || !me || room.phase !== 'over') return;
        room.rematch.add(slotOf(room, me));
        const humans = room.slots.filter(p => p && !p.ai && p.connected).map(p => slotOf(room, p));
        if (humans.every(s => room.rematch.has(s))) startMatch(room);
        else sendAll(room, { t: 'rematchVotes', votes: [...room.rematch] });
        break;
      }
      case 'leave': leave(); ws.send({ t: 'left' }); break;
    }
  };
  ws.onclose = () => leave(true);

  function leave(dropped) {
    if (!room || !me) return;
    const r = room, p = me; room = null; me = null;
    if (p.ws !== ws) return;           // this player already reconnected on a newer socket
    if (r.phase === 'lobby' || !dropped) {
      if (r.phase === 'lobby') { r.slots[r.slots.indexOf(p)] = null; byToken.delete(p.token); }
      else { p.connected = false; p.left = true; }
    } else { p.connected = false; p.live = false; if (r.phase === 'playing') pauseFor(r, p); }
    if (r.snapWait) { r.snapWait = r.snapWait.filter(w => w !== p); if (r.snapDonor === p || !r.snapWait.length) requestSnap(r, r.snapWait); }
    if (r.slots.every(s => !s || s.ai || !s.connected)) { if (r.phase === 'lobby' || Date.now() - r.created > 0) scheduleCleanup(r); }
    else {
      if (r.phase === 'lobby' && !r.slots[r.host - 1]) { const h = r.slots.findIndex(s => s && !s.ai); if (h >= 0) r.host = h + 1; }
      broadcastRoom(r);
    }
  }
}

function addPlayer(room, ws, name) {
  const s = room.slots.findIndex(x => !x);
  const p = { name: cleanName(name), token: crypto.randomBytes(16).toString('hex'), ready: false, connected: true, live: false, ws };
  room.slots[s] = p; byToken.set(p.token, { room, player: p });
  ws.send({ t: 'welcome', token: p.token, code: room.code });
  return p;
}
const slotOf = (room, p) => room.slots.indexOf(p) + 1;

function startMatch(room) {
  room.phase = 'playing'; room.turn = 0; room.log = []; room.pending = []; room.hashes = new Map(); room.rematch = new Set(); room.paused = null;
  room.seed = crypto.randomBytes(5).toString('hex');
  const players = room.slots.map((p, i) => ({ slot: i + 1, name: p.ai ? ['Valdoria', 'Kesh', 'Orrin', 'Talmark'][i] : p.name, ai: p.ai ? { personality: AI_PERSONALITY[i], difficulty: p.difficulty } : null }));
  for (const p of room.slots) if (p && !p.ai && p.connected) { p.live = true; p.ws.send({ t: 'start', seed: room.seed, mode: room.mode, mapType: room.mapType, players, you: slotOf(room, p), code: room.code }); }
  broadcastRoom(room);
}

// a dropped player: pause the match, then hand the nation to the AI (2v2) or concede (1v1)
function pauseFor(room, p) {
  room.paused = { who: p.name, until: Date.now() + GRACE_MS, slot: slotOf(room, p) };
  sendAll(room, { t: 'paused', who: p.name, ms: GRACE_MS });
}
function maybeUnpause(room) {
  if (!room.paused) return;
  const p = room.slots[room.paused.slot - 1];
  if (p && p.connected && p.live) { room.paused = null; sendAll(room, { t: 'resumed' }); broadcastRoom(room); }
}
function resume(room, p) {
  p.ws.send({ t: 'welcome', token: p.token, code: room.code });
  if (room.phase === 'lobby') { broadcastRoom(room); return; }
  const players = room.slots.map((q, i) => ({ slot: i + 1, name: q.ai ? ['Valdoria', 'Kesh', 'Orrin', 'Talmark'][i] : q.name, ai: q.ai ? { personality: AI_PERSONALITY[i], difficulty: q.difficulty } : null }));
  p.ws.send({ t: 'start', seed: room.seed, mode: room.mode, mapType: room.mapType, players, you: slotOf(room, p), code: room.code, resume: true });
  if (p.aiTook && room.phase === 'playing') { p.aiTook = false; room.pending.push({ p: slotOf(room, p), type: 'aiControl', on: false }); }
  requestSnap(room, [...(room.snapWait || []).filter(w => w !== p), p]);
  broadcastRoom(room);
}

// bring the given players up to date: a snapshot from a live player, or a full replay of the turn log
function requestSnap(room, waiters) {
  waiters = waiters.filter(w => w.connected);
  room.snapWait = null; room.snapDonor = null;
  if (!waiters.length) return;
  const donor = room.slots.find(q => q && !q.ai && q.connected && q.live && !waiters.includes(q));
  if (donor) { room.snapWait = waiters; room.snapDonor = donor; room.snapAt = Date.now(); donor.ws.send({ t: 'snapreq' }); return; }
  for (const w of waiters) { w.ws.send({ t: 'replay', turns: room.log }); w.live = true; }
  maybeUnpause(room);
}

function checkHash(room, p, n, h) {
  let rec = room.hashes.get(n); if (!rec) room.hashes.set(n, rec = new Map());
  rec.set(slotOf(room, p), h);
  const live = room.slots.filter(q => q && !q.ai && q.connected && q.live).map(q => slotOf(room, q));
  if (live.every(s => rec.has(s))) {
    const vals = new Set([...rec.values()]);
    room.hashes.delete(n);
    if (vals.size > 1 && !room.snapWait) {
      // desync: the most common state wins (ties go to the lowest slot); the others reload a snapshot of it
      const votes = new Map(); for (const v of rec.values()) votes.set(v, (votes.get(v) || 0) + 1);
      let best = null, bestN = 0; for (const s of live) { const v = rec.get(s); if (votes.get(v) > bestN) { best = v; bestN = votes.get(v); } }
      const wrong = live.filter(s => rec.get(s) !== best).map(s => room.slots[s - 1]);
      for (const q of wrong) { q.live = false; q.ws.send({ t: 'desync', tick: n }); }
      requestSnap(room, wrong);
    }
  }
  for (const k of room.hashes.keys()) if (k < n - 400) room.hashes.delete(k);
}

function sanitize(c) {
  if (!c || typeof c !== 'object' || !CMD_TYPES.has(c.type)) return null;
  const out = { type: c.type };
  for (const k of ['region', 'x', 'y', 'target']) if (c[k] !== undefined) { const v = Number(c[k]); if (!Number.isFinite(v) || Math.abs(v) > 10000) return null; out[k] = Math.round(v * 100) / 100; }
  if (c.type === 'rally' && c.x === null) out.x = null;
  for (const k of ['kind', 'role', 'mode', 'id', 'action', 'give', 'get']) if (c[k] !== undefined) { if (typeof c[k] !== 'string' || c[k].length > 20) return null; out[k] = c[k]; }
  if (c.squads !== undefined) { if (!Array.isArray(c.squads) || c.squads.length > 200) return null; out.squads = c.squads.map(v => v | 0); }
  return out;
}

// The turn clock. It never drifts: turns fall due every TURN_MS on a monotonic clock and a timer that fires late
// sends every turn that is due, so a match runs at exactly 20 turns a second and players can measure network
// jitter against that beat. After a long stall (the machine slept) it skips ahead instead of flooding turns.
let clockAt = performance.now();
function turnClock() {
  const t = performance.now();
  if (t - clockAt > 1000) clockAt = t - TURN_MS;
  while (t - clockAt >= TURN_MS) { clockAt += TURN_MS; for (const room of rooms.values()) roomTurn(room); }
  setTimeout(turnClock, Math.max(1, clockAt + TURN_MS - performance.now()));
}
function roomTurn(room) {
  const now = Date.now();
  if (room.phase !== 'playing' && room.phase !== 'over') return;
  if (room.paused) {
    if (now < room.paused.until) return;
    const slot = room.paused.slot; room.paused = null;
    const gone = room.slots[slot - 1];
    if (room.mode === '2v2') { room.pending.push({ p: slot, type: 'aiControl', on: true }); if (gone) gone.aiTook = true; }
    else room.pending.push({ p: slot, type: 'surrender', reason: 'left' });
    sendAll(room, { t: 'resumed' });
  }
  if (room.snapWait && now - room.snapAt > 15000) { const w = room.snapWait; room.snapWait = null; for (const q of w) if (q.connected) { q.ws.send({ t: 'replay', turns: room.log }); q.live = true; } maybeUnpause(room); }
  const msg = { t: 'turn', n: room.turn, c: room.pending };
  room.log.push(room.pending); room.pending = []; room.turn++;
  sendAll(room, msg);
}
turnClock();

function scheduleCleanup(room) {
  clearTimeout(room.cleanup);
  room.cleanup = setTimeout(() => {
    if (room.slots.every(s => !s || s.ai || !s.connected)) { rooms.delete(room.code); for (const p of room.slots) if (p && p.token) byToken.delete(p.token); }
  }, room.phase === 'lobby' ? 5000 : GRACE_MS + 60000);
}

server.listen(PORT, HOST, () => console.log(`Warbox server on http://localhost:${PORT}  (game files + multiplayer at /ws)`));
