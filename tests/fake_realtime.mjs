// A stand-in for Supabase Realtime in tests: the parts of its Phoenix protocol that cloud.js uses (join,
// heartbeat, broadcast to the other members of a channel), with network delay, a message count kept the way
// Supabase bills it (once when sent, once per receiver) and the free plan's 256 KB limit on one message.
export class FakeRealtime {
  constructor({ delay = () => 30 } = {}) {
    this.delay = delay; this.topics = new Map(); this.events = []; this.tooBig = 0;
    const hub = this;
    this.WebSocket = class {
      constructor(url) {
        this.url = url; this.readyState = 0; this.topics = new Set(); hub.last = this;
        setTimeout(() => { if (this.readyState === 0) { this.readyState = 1; this.onopen && this.onopen(); } }, 5);
      }
      send(text) {
        if (this.readyState !== 1) return;
        const m = JSON.parse(text);
        if (m.event === 'phx_join') {
          let set = hub.topics.get(m.topic); if (!set) hub.topics.set(m.topic, set = new Set());
          set.add(this); this.topics.add(m.topic);
          this.later(() => this.deliver({ topic: m.topic, event: 'phx_reply', payload: { status: 'ok', response: {} }, ref: m.ref, join_ref: m.join_ref }));
        } else if (m.event === 'phx_leave') {
          const set = hub.topics.get(m.topic); if (set) set.delete(this); this.topics.delete(m.topic);
        } else if (m.event === 'heartbeat') {
          this.later(() => this.deliver({ topic: 'phoenix', event: 'phx_reply', payload: { status: 'ok', response: {} }, ref: m.ref }));
        } else if (m.event === 'broadcast') {
          if (text.length > 256 * 1024) { hub.tooBig++; return; }
          if (m.payload && m.payload.payload && m.payload.payload.p) hub.pieces = (hub.pieces || 0) + 1;
          const now = Date.now();
          hub.events.push(now);
          for (const other of hub.topics.get(m.topic) || []) {
            if (other === this) continue;
            hub.events.push(now);
            const out = JSON.stringify({ topic: m.topic, event: 'broadcast', payload: m.payload, ref: null });
            other.later(() => other.deliver(out));
          }
        }
      }
      // messages on one socket arrive in order, as over TCP
      later(fn) { const at = Math.max(Date.now() + hub.delay(), this.next || 0); this.next = at; setTimeout(fn, at - Date.now()); }
      deliver(m) { if (this.readyState === 1 && this.onmessage) this.onmessage({ data: typeof m === 'string' ? m : JSON.stringify(m) }); }
      close() { this.kill(); }
      // the link dies: the socket closes and the others in its channels hear nothing more from it
      kill() {
        if (this.readyState === 3) return;
        this.readyState = 3;
        for (const t of this.topics) { const set = hub.topics.get(t); if (set) set.delete(this); }
        setTimeout(() => this.onclose && this.onclose(), 1);
      }
      // the link goes silent without closing (a laptop lid shut, a phone in a tunnel)
      freeze() { this.readyState = 2; for (const t of this.topics) { const set = hub.topics.get(t); if (set) set.delete(this); } }
    };
  }
  // messages per second over the last ms milliseconds, counted the way Supabase counts them
  rate(ms) { const since = Date.now() - ms; return this.events.filter(t => t >= since).length / (ms / 1000); }
}
