// Warbox multiplayer server: serves the game files and relays lockstep turns over WebSocket.
// No dependencies (Node 18+). Run: node server/server.js   (PORT=8080 by default)
//
// The game normally plays online through Supabase (src/net/cloud.js), with the room run in the host's
// browser. This server runs the same rooms (src/net/relay.js) for play on a local network without it:
// open the address it prints with ?server=local on the end.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Relay, TURN_MS } from '../src/net/relay.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +(process.env.PORT || 8080), HOST = process.env.HOST || '0.0.0.0';
const GRACE_MS = +(process.env.GRACE_MS || 45000);   // how long a match waits for a dropped player
const MAX_MSG = 64 * 1024, MAX_SNAP = 8 * 1024 * 1024;

// ------------------------------------------------------------ static files
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.md': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let url;
  try { url = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (url === '/health') { res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ ok: true, rooms: relay.rooms.size })); return; }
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

// ------------------------------------------------------------ rooms and lockstep (src/net/relay.js)
const relay = new Relay({ random: n => crypto.randomInt(n), grace: GRACE_MS });

function connect(ws) {
  const h = relay.connect(ws);
  ws.onmessage = text => {
    if (text.length > MAX_MSG && !text.startsWith('{"t":"snap"')) { ws.close(1009); return; }
    let m; try { m = JSON.parse(text); } catch { return; }
    h.message(m);
  };
  ws.onclose = () => h.closed();
}

// The turn clock. It never drifts: turns fall due every TURN_MS on a monotonic clock and a timer that fires late
// sends every turn that is due, so a match runs at exactly 20 turns a second and players can measure network
// jitter against that beat. After a long stall (the machine slept) it skips ahead instead of flooding turns.
let clockAt = performance.now();
function turnClock() {
  const t = performance.now();
  if (t - clockAt > 1000) clockAt = t - TURN_MS;
  while (t - clockAt >= TURN_MS) { clockAt += TURN_MS; relay.tick(); }
  setTimeout(turnClock, Math.max(1, clockAt + TURN_MS - performance.now()));
}
turnClock();

server.listen(PORT, HOST, () => console.log(`Warbox server: open http://localhost:${PORT}/?server=local  (game files + multiplayer at /ws)`));
