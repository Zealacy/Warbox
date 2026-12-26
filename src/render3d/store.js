// Models as they are needed. Ask for one at a level of detail and get the nearest that is ready; the one asked for is
// made in the background (simplest first, so something stands on the board at once) and takes over when it is done.
import { sculpted, texture } from './gl.js';
import { cook, recipe } from './recipes.js';

const HELPERS = 2;
export class Store {
  constructor(gl) {
    this.gl = gl; this.have = new Map(); this.wants = new Map(); this.busy = 0; this.surf = {}; this.idle = []; this.job = null; this.failed = new Set();
    for (const k of ['wear', 'felt', 'sand', 'film', 'card']) { this.surf[k] = texture(gl, 1, 1, { data: new Uint8Array([128, 128, 128, 128]) }); this.want('~' + k, 0, 1e6); }
    try { for (let i = 0; i < Math.min(HELPERS, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)); i++) this.hire(); } catch { this.idle = null; }   // no workers here: made between frames instead
    this.next();
  }
  hire() {
    const own = document.getElementById('sculptor');   // the one-file build carries the worker's code in the page
    const w = own ? new Worker(URL.createObjectURL(new Blob([own.textContent], { type: 'text/javascript' }))) : new Worker(new URL('src/render3d/worker.js', document.baseURI), { type: 'module' });
    w.onmessage = e => { const { key, level, model, error } = e.data; this.busy--; if (error) { console.error(error); this.failed.add(key + '/' + level); } else this.put(key, level, model); if (this.idle) { this.idle.push(w); this.next(); } };
    w.onerror = e => { e.preventDefault(); this.idle = null; this.busy = 0; for (const [k, v] of this.sent || []) this.wants.set(k, v); };
    this.idle.push(w); this.hands = (this.hands || 0) + 1;
  }
  // more hands for a big job, as many as the machine has to spare
  crowd(n) { if (this.idle) while (this.hands < Math.min(n, (navigator.hardwareConcurrency || 2) - 1)) this.hire(); this.next(); }
  get ready() { return !!this.surfaced; }
  want(key, level, rank = 0) {
    const id = key + '/' + level; if (this.failed.has(id) || (this.sent && this.sent.has(id))) return; const w = this.wants.get(id); if (w) { w.rank = Math.max(rank, w.rank); w.at = this.now || 0; return; }
    this.wants.set(id, { key, level, rank, at: this.now || 0 });
  }
  // the most wanted job: surfaces, then models with nothing to show yet, then finer copies
  pick() { let best = null, id = ''; for (const [k, w] of this.wants) { if (w.rank < 1e5 && (this.now || 0) - w.at > 4) { this.wants.delete(k); continue; } if (!best || w.rank > best.rank) { best = w; id = k; } } if (best) { this.wants.delete(id); (this.sent = this.sent || new Map()).set(id, best); } return best; }
  next() { while (this.idle && this.idle.length) { const w = this.pick(); if (!w) return; this.busy++; this.idle.pop().postMessage({ key: w.key, level: w.level }); } }
  // once a frame. Without workers, spend a few milliseconds on the job in hand
  tend(now, ms = 5) {
    this.now = now; if (this.idle) { this.next(); return; }
    const t = performance.now(); while (performance.now() - t < ms) {
      if (!this.job) { const w = this.pick(); if (!w) return; this.job = { ...w, run: cook(w.key, w.level) }; }
      let r; try { r = this.job.run.next(); } catch (x) { console.error(x); this.failed.add(this.job.key + '/' + this.job.level); this.job = null; continue; }
      if (r.done) { this.put(this.job.key, this.job.level, r.value); this.job = null; }
    }
  }
  put(key, level, m) {
    const gl = this.gl; if (this.sent && !this.sent.delete(key + '/' + level)) return; if (gl.isContextLost()) return;
    if (key[0] === '~') { gl.deleteTexture(this.surf[key.slice(1)]); this.surf[key.slice(1)] = texture(gl, m.size, m.size, { data: m.data, wrap: gl.REPEAT, mips: true, aniso: 8 }); this.count = (this.count || 0) + 1; if (this.count === 5) this.surfaced = true; return; }
    const geo = sculpted(gl, m); geo.pieces = m.pieces; geo.span = m.span; geo.parts = (m.parts || []).map(p => ({ ...p, mesh: null, geo: sculpted(gl, p.mesh) }));
    let S = this.have.get(key); if (!S) this.have.set(key, S = []); S[level] = geo; this.puts = (this.puts || 0) + 1;
  }
  // the nearest copy that is ready, or null
  get(key, level) {
    const n = recipe(key).levels, l = Math.min(level, n - 1), S = this.have.get(key); if (S && S[l]) return S[l];
    if (!S) { const first = Math.max(l, n - 2); this.want(key, first, 1e3); if (l < first) this.want(key, l, 1); return null; }   // the last copy is only for views of the whole board
    this.want(key, l, 10 - l); for (let d = 1; d < n; d++) { if (S[l + d]) return S[l + d]; if (l - d >= 0 && S[l - d]) return S[l - d]; } return null;
  }
  // give back every model whose name starts like this
  forget(start) {
    const gl = this.gl, free = g => { if (!g) return; gl.deleteVertexArray(g.vao); for (const b of g.bufs) gl.deleteBuffer(b); for (const p of g.parts || []) free(p.geo); };
    for (const [key, S] of this.have) if (key.startsWith(start)) { S.forEach(free); this.have.delete(key); } for (const [id, w] of this.wants) if (w.key.startsWith(start)) this.wants.delete(id); for (const id of [...(this.sent || new Map()).keys()]) if (id.startsWith(start)) this.sent.delete(id);   // still being made: not kept when it comes
  }
  kind(key) { return recipe(key).kind; }
}
