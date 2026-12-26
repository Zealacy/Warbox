// The film camera: draws the shots in shots.js live, with the game's own toys, surfaces and graphics context.
// A shot has a still part, worked out once, and a live part, worked out for every picture.
import { built, draw, finishProgram, place, startProgram, target, texture, twin, uniforms } from '../render3d/gl.js';
import { GROUND_FS, GROUND_VS, OBJECT_VS, SHADOW_FS } from '../render3d/shaders.js';
import { hung, placed } from '../render3d/toyrenderer.js';
import { recipe } from '../render3d/recipes.js';
import { FILM, SHEER } from './cast.js';
import { CUTS, HITS, STEPS } from './cuts.js';
import { AIR_FS, AO_BLUR_FS, AO_FS, BLUR_FS, CLAY_FS, CLAY_VS, DOWN_FS, FILL_FS, FILM_OBJECT_FS, FILM_OBJECT_VS, FOCUS_FS, MIRROR_FS, MIX_FS, MOVE_FS, PRINT_FS, SCREEN_VS, SPARK_FS, STREAK_FS, UP_FS, filmed } from './glsl.js';

const { sin, cos, tan, max, min, hypot, ceil, round, sqrt, PI } = Math, SE = sin(47 * PI / 180);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = v => { const l = hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function mul(A, B) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = A[r] * B[c * 4] + A[4 + r] * B[c * 4 + 1] + A[8 + r] * B[c * 4 + 2] + A[12 + r] * B[c * 4 + 3]; return o; }

// The lens: where it is, which way is up, what it can see. fov is across the frame; on an upright screen the picture is
// cut from the sides and grows taller
export function lensOf(S, asp, O = [0, 0, 0]) {
  const eye = plus(S.eye, O), f = norm(sub(plus(S.aim, O), eye)), r0 = norm(cross(f, [0, 0, 1])), u0 = cross(r0, f), ro = (S.roll || 0) * PI / 180, right = r0.map((a, i) => a * cos(ro) + u0[i] * sin(ro)), up = u0.map((a, i) => a * cos(ro) - r0[i] * sin(ro));
  const wide = tan((S.fov || 40) * PI / 360), tx = S.tx ?? (asp >= 1.2 ? wide * min(1, max(0.8, asp / 2.39)) : wide * (S.tall || 0.62)), ty = tx / asp, near = S.near || 0.05, far = S.far || 160;
  const V = new Float32Array([right[0], up[0], -f[0], 0, right[1], up[1], -f[1], 0, right[2], up[2], -f[2], 0, -dot(right, eye), -dot(up, eye), dot(f, eye), 1]);
  const VP = mul(new Float32Array([1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, 0, 0, -(far + near) / (far - near), -1, 0, 0, -2 * far * near / (far - near), 0]), V);
  // back from the picture to the world: the view undone after the projection
  const k = (far - near) / (2 * far * near), h = (far + near) / (2 * far * near), inv = new Float32Array(16);
  for (let i = 0; i < 3; i++) { inv[i] = right[i] * tx; inv[4 + i] = up[i] * ty; inv[8 + i] = -eye[i] * k; inv[12 + i] = f[i] + eye[i] * h; } inv[11] = -k; inv[15] = h;
  return { eye, f, right, up, tx, ty, near, far, VP, inv };
}
const inside = (L, x, y, z, r) => { const p = [x - L.eye[0], y - L.eye[1], z - L.eye[2]], d = dot(p, L.f); if (d < -r) return 0; const D = max(d, 0.12); return Math.abs(dot(p, L.right)) - r * 1.3 < D * L.tx + r * L.tx && Math.abs(dot(p, L.up)) - r * 1.3 < D * L.ty + r * L.ty ? max(d - r * 0.6, 0.12) : 0; };

const SCREEN = { ao: AO_FS, aoBlur: AO_BLUR_FS, mix: MIX_FS, mirror: MIRROR_FS, move: MOVE_FS, focus: FOCUS_FS, blur: BLUR_FS, fill: FILL_FS, down: DOWN_FS, up: UP_FS, streak: STREAK_FS, print: PRINT_FS };
const HDR = gl => ({ internal: gl.RGBA16F, type: gl.HALF_FLOAT }), DEPTH = gl => ({ internal: gl.DEPTH_COMPONENT24, format: gl.DEPTH_COMPONENT, type: gl.UNSIGNED_INT, min: gl.NEAREST, mag: gl.NEAREST });
const KINDS = ['KIT', 'PLASTIC', 'THING', 'COTTON', 'SPARK', 'WOOD', 'BRUSH', 'FOAM', 'PAPER', 'YARN'];
const ALL = [...Object.keys(SCREEN), 'air', 'puffs', 'CLAY', 'shade', 'shadeClay', 'shadeGround', 'LAND', 'WALL', 'SEA', ...KINDS];
const BIG = /^film\.(room|clay)/;

// the moments of a shot that are looked at beforehand to learn which models it needs: spread evenly, and just after every blow
export const moments = shot => { const at = shot.n ? CUTS[shot.n - 1].at : 0; return [...Array.from({ length: 13 }, (_, i) => shot.d * i / 12), ...Object.values(HITS).flat().map(t => t - at + 0.06).filter(u => u > 0 && u < shot.d)]; };
export class Film {
  constructor(toy) {
    this.toy = toy; this.gl = toy.gl; this.store = toy.store; this.white = toy.white; this.progs = new Map(); this.twins = new Map(); this.stills = new Map(); this.tick = 0; this.step = -1; this.M = new Float32Array(16);
  }

  // ------------------------------------------------------------------ programs: one set for each amount of light and shade
  sort(k, Q = this.Q) { return `#define LAMPS ${Q.lamps}\n#define LOOK ${Q.look}\n#define SMOKE ${Q.puffs}\n#define ${k}`; }
  recipeFor(k, Q) {
    if (SCREEN[k]) return [SCREEN_VS, SCREEN[k], '']; if (k === 'air') return [SCREEN_VS, AIR_FS, this.sort('PLAIN', Q)]; if (k === 'puffs') return [SCREEN_VS, AIR_FS, this.sort('PUFFS', Q)];
    if (k === 'CLAY') return [CLAY_VS, CLAY_FS, this.sort(k, Q)]; if (k === 'shade') return [OBJECT_VS, SHADOW_FS, '#define SHADOW']; if (k === 'shadeClay') return [CLAY_VS, SHADOW_FS, '#define SHADOW']; if (k === 'shadeGround') return [GROUND_VS, SHADOW_FS, '#define SHADOW'];
    if (k === 'SPARK') return [FILM_OBJECT_VS, SPARK_FS, '#define THING']; if (['LAND', 'WALL', 'SEA'].includes(k)) return [filmed(GROUND_VS), filmed(GROUND_FS), this.sort(k, Q)]; return [FILM_OBJECT_VS, FILM_OBJECT_FS, this.sort(k, Q)];
  }
  begin(k, Q) { const [v, f, d] = this.recipeFor(k, Q), id = k + d; if (!this.progs.has(id)) this.progs.set(id, { half: startProgram(this.gl, k, v, f, d) }); return this.progs.get(id); }
  prog(k) { const e = this.begin(k); if (!e.done) { e.done = finishProgram(this.gl, e.half); e.half = null; } return e.done; }
  // start building these programs (for another amount of light, if Q is given), and say whether they are ready to be finished
  warm(names = ALL, Q) { return names.map(k => this.begin(k, Q)).every(e => e.done || built(this.gl, e.half)); }
  unfinished(names = ALL) { return names.find(k => !this.begin(k).done); }

  // ------------------------------------------------------------------ sizes
  // frame: where the picture sits on the canvas, in canvas pixels
  size(W, H, frame, step) {
    const Q = STEPS[step], gl = this.gl, k = min(1, sqrt(Q.pixels / (frame.w * frame.h))), w = max(16, round(frame.w * k)), h = max(16, round(frame.h * k)), key = [w, h, step].join(); this.frame = frame; this.CW = W; this.CH = H; if (key === this.key) return;
    this.key = key; this.free(); this.Q = Q; this.step = step; this.W = w; this.H = h; this.asp = w / h; this.stills.clear(); this.now = null; this.was = null;
    const made = this.made = [], T = (a, b, o) => { const t = texture(gl, a, b, o); made.push(() => gl.deleteTexture(t)); return t; }, F = (c, d) => { const f = target(gl, c, d); made.push(() => gl.deleteFramebuffer(f)); return f; }, hdr = HDR(gl), dep = DEPTH(gl), hw = ceil(w / 2), hh = ceil(h / 2), aw = ceil(w / Q.airAt), ah = ceil(h / Q.airAt), S = min(Q.shadow, gl.getParameter(gl.MAX_TEXTURE_SIZE));
    const p = this.pix = { hw, hh, aw, ah, S }; p.depth = T(w, h, dep); p.a = T(w, h, hdr); p.b = T(w, h, hdr); p.fscene = F(p.a, p.depth); p.fa = F(p.a); p.fb = F(p.b); if (Q.ao) { p.ao1 = T(hw, hh); p.ao2 = T(hw, hh); p.fao1 = F(p.ao1); p.fao2 = F(p.ao2); } p.fog = T(aw, ah, hdr); p.ffog = F(p.fog);
    for (const k of ['still', 'shade']) { p[k] = T(S, S, dep); p['f' + k] = F(null, p[k]); }
    if (Q.msaa) { const n = min(Q.msaa, gl.getParameter(gl.MAX_SAMPLES)), f = gl.createFramebuffer(), c = gl.createRenderbuffer(), d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA16F, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); p.many = f; made.push(() => { gl.deleteFramebuffer(f); gl.deleteRenderbuffer(c); gl.deleteRenderbuffer(d); }); }
    p.mips = []; let a = hw, b = hh; const n = step > 2 ? 5 : 7; for (let i = 0; i < n; i++) { const x = T(a, b, hdr), y = T(a, b, hdr); p.mips.push({ w: a, h: b, a: x, b: y, fa: F(x), fb: F(y) }); a = max(2, a >> 1); b = max(2, b >> 1); }
  }
  free() { for (const f of this.made || []) f(); this.made = null; }
  end() { this.free(); const gl = this.gl; for (const g of this.twins.values()) { gl.deleteVertexArray(g.vao); for (const b of g.bufs) gl.deleteBuffer(b); } this.twins.clear(); for (const e of this.progs.values()) if (e.done) gl.deleteProgram(e.done.p); this.progs.clear(); }

  // ------------------------------------------------------------------ piles of things
  // which copy of a model is fine enough when a millimetre takes `px` pixels
  level(key, px) {
    const F = key.startsWith('film.') && FILM[key.slice(5)], n = recipe(key).levels, last = recipe(key).far ?? n; if (F && F.kind === 'CLAY') return min(2, 2 - (this.step < 2) - (this.step < 1)); if (px < 0.28 && last < n) return last;
    if (F && F.grains) { const least = this.step > 1 && F.grains.length > 2 ? 1 : 0; for (let l = F.grains.length - 1; l > least; l--) if (F.grains[l] * px <= 1.7) return l; return least; } const kind = recipe(key).kind; return min(last - 1, kind === 'KIT' ? (px > 2.6 ? 0 : px > 1 ? 1 : 2) : px > 1.5 ? 0 : px > 0.85 ? 1 : px > 0.42 ? 2 : 3);
  }
  // a collector: put(key, [x, y, z], how it is turned) in tiles, or put.on(key, matrix) for parts already placed
  collector(O) {
    const list = [], M = () => new Float32Array(16), put = (key, at, o = {}) => {
      const m = placed(M(), at[0] + O[0], -(at[1] + O[1]) * SE, (at[2] + O[2]) * 40, o.yaw || 0, o.pitch || 0, o.roll || 0, o.s ?? 1, o.tint || [1, 1, 1], o.seed ?? (((at[0] * 0.618 + at[1] * 0.317) % 1) + 1) % 1); if (o.sy !== undefined) { m[1] *= o.sy; m[5] *= o.sy; m[9] *= o.sy; }
      list.push({ key, m, turns: o.wheel || o.turret || o.kick || o.nose ? o : null, r: BIG.test(key) ? 99 : 1.3 * (o.s ?? 1), sheer: o.sheer }); return m;
    };
    put.on = (key, m, r = 0.6) => { if (key !== 'film.clay' && (O[0] || O[1] || O[2])) { m = m.slice(); m[3] += O[0]; m[7] += O[1]; m[11] += O[2]; } list.push({ key, m, turns: null, r }); }; return { list, put };
  }
  // sort a list by model and copy, leaving out what the lenses never see
  sorted(list, lenses, shade, out = { show: new Map(), cast: new Map() }) {
    const scale = this.H / 2 * this.Q.fine / 40, box = shade && shade.m; const into = (map, key, l, it) => { const id = key + '/' + l; let p = map.get(id); if (!p) map.set(id, p = { key, l, items: [] }); p.items.push(it); };
    for (const it of list) {
      const m = it.m, x = m[3], y = m[7], z = m[11], size = it.r; let near = 0; for (const L of lenses) { const d = size > 50 ? max(4, 0.7 * hypot(x - L.eye[0], y - L.eye[1], z - L.eye[2])) : inside(L, x, y, z, size); if (d) near = max(near, scale / (L.ty * d)); }
      const big = hypot(m[0], m[4], m[8]) * 40; if (near) into(out.show, it.key, this.level(it.key, size > 50 ? max(0.3, near * big) : near * big), it);
      if (shade && !SHEER.has(it.key) && !it.sheer) { const u = box[0] * x + box[4] * y + box[8] * z + box[12], v = box[1] * x + box[5] * y + box[9] * z + box[13], e = size / shade.E; if (size > 50 || (u > -e && u < 1 + e && v > -e && v < 1 + e)) into(out.cast, it.key, max(near && size < 50 ? this.level(it.key, near * big * 0.45) : 0, this.level(it.key, this.pix.S / shade.E / 40 * 0.55 * big)), it); }
    }
    return out;
  }
  // put the sorted copies on the card; `who` keeps still and moving things apart
  lay(map, who) {
    const gl = this.gl, out = []; for (const p of map.values()) {
      const src = this.store.get(p.key, p.l); if (!src) continue; const n = p.items.length, id = who + p.key + '/' + p.l; let g = this.twins.get(id); if (!g || g.of !== src) { if (g) { gl.deleteVertexArray(g.vao); for (const b of g.bufs) gl.deleteBuffer(b); } g = twin(gl, src); g.of = src; g.kind = p.key.startsWith('film.spark') ? 'SPARK' : recipe(p.key).kind; this.twins.set(id, g); }
      if (!this.data || this.data.length < n * 16) this.data = new Float32Array(n * 32); const D = this.data; for (let i = 0; i < n; i++) D.set(p.items[i].m, i * 16); place(gl, g, D, n); out.push(g);
      (src.parts || []).forEach((q, k) => {
        const pid = id + '#' + k; let h = this.twins.get(pid); if (!h || h.of !== q.geo) { h = twin(gl, q.geo); h.of = q.geo; h.kind = g.kind; this.twins.set(pid, h); } const d = this.data;
        for (let i = 0; i < n; i++) { const o = p.items[i].turns || {}, at = [...q.at], kick = o.kick || 0; let yaw = 0, pitch = 0, roll = 0; if (q.kind === 'wheel') pitch = (o.wheel || 0) / q.r; else if (q.kind === 'turret') { yaw = o.turret || 0; at[2] -= kick * 2.2; } else if (q.kind === 'prop') roll = o.wheel || 0; else if (q.kind === 'gun') { at[1] -= kick * 0.9; at[2] -= kick * 5; pitch = -(o.nose || 0); } hung(this.M, p.items[i].m, at, yaw, pitch, roll); d.set(this.M, i * 16); }
        place(gl, h, d, n); out.push(h);
      });
    }
    return out.sort((a, b) => (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0));
  }
  // Ask for every model a shot needs, and return how many are still to come. `asked` leaves out those an earlier shot is already waiting for.
  fetch(shot, rank, asked = new Set()) {
    let missing = 0; const S = this.still(shot), want = map => { for (const p of map.values()) { const have = this.store.have.get(p.key), id = p.key + '/' + p.l; if ((!have || !have[p.l]) && !asked.has(id)) { asked.add(id); missing++; this.store.want(p.key, p.l, rank); } } }; want(S.sorted.show); want(S.sorted.cast);
    if (!S.moving) { S.moving = { show: new Map(), cast: new Map() }; for (const u of moments(shot)) { const c = this.collector(S.O); if (shot.live) shot.live(c.put, u, u); this.sorted(c.list, [lensOf(shot.frame(u, this.asp), this.asp, S.O)], S.shade, S.moving); } for (const m of [S.moving.show, S.moving.cast]) for (const p of m.values()) p.items = []; }
    want(S.moving.show); want(S.moving.cast); return missing;
  }

  // the main light, seen as a camera for its shadows
  shadeOf(L, O, aim) {
    const sun = norm(L.from), sx = norm(cross([0, 0, 1], sun)), sy = cross(sun, sx), E = L.size || 14, mid = plus(L.mid || aim, O), D = L.deep || 60, dz = dot(mid, sun) + D * 0.5, m = new Float32Array(16);
    for (let i = 0; i < 4; i++) { const c = (A, k, o) => (i < 3 ? A[i] * k : o); m[i * 4] = c(sx, 1 / E, 0.5 - dot(mid, sx) / E); m[i * 4 + 1] = c(sy, 1 / E, 0.5 - dot(mid, sy) / E); m[i * 4 + 2] = c(sun, -1 / D, dz / D); m[i * 4 + 3] = i === 3 ? 1 : 0; } return { sun, sx, sy, E, D, m };
  }
  still(shot) {
    let S = this.stills.get(shot); if (S) return S; const O = shot.origin ? this.origin : [0, 0, 0], c = this.collector(O), n = 8, lenses = Array.from({ length: n + 1 }, (_, i) => lensOf(shot.frame(shot.d * i / n, this.asp), this.asp, O)), f0 = shot.frame(0, this.asp);
    if (shot.still) shot.still(c.put, f0); if (shot.clay !== false) c.put.on('film.clay', new Float32Array(16), 99); const shade = this.shadeOf(f0.light, O, f0.aim); S = { O, shade, sorted: this.sorted(c.list, lenses, shade) }; this.stills.set(shot, S); return S;
  }

  // ------------------------------------------------------------------ one picture
  // u: seconds into the shot; o.show false draws without touching the screen
  picture(shot, u, dt, o = {}) {
    const gl = this.gl, Q = this.Q, p = this.pix, s = shot.frame(u, this.asp, o.time ?? u), S = this.still(shot), O = S.O, X = this.store.surf, { W, H } = this, cut = this.now !== shot; this.tick = (this.tick + 1) % 64;
    if (cut || S.fresh !== this.store.puts) { S.shown = this.lay(S.sorted.show, 's:'); S.castBy = this.lay(S.sorted.cast, 'c:'); S.fresh = this.store.puts; this.now = shot; S.shaded = false; if (cut) this.was = null; }
    const board = shot.origin && this.board ? this.board(shot, cut) : null, lens = lensOf(s, this.asp, O), c = this.collector(O); if (shot.live) shot.live(c.put, u, o.time ?? u, s);
    const moving = shot.moving || (shot.sways && this.step < 2), cone = s.cone ? [...plus(s.cone, O), s.cone[3]] : [0, 0, 0, 0], point = s.coneAim ? [...norm(s.coneAim), 1] : [0, 0, -1, 0], shade = moving ? this.shadeOf(s.light, O, s.aim) : S.shade, L = s.light, live = this.sorted(c.list, [lens], shade), shown = this.lay(live.show, 'l:'), casting = this.lay(live.cast, 'm:');
    // ---- shadows: what stands still is drawn once a shot
    const plain = (tint = [1, 1, 1]) => { gl.vertexAttrib4f(8, 1, 0, 0, 0); gl.vertexAttrib4f(9, 0, 1, 0, 0); gl.vertexAttrib4f(10, 0, 0, 1, 0); gl.vertexAttrib4f(11, ...tint, 0.3); };
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE); gl.viewport(0, 0, p.S, p.S); gl.clearDepth(1); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    const shadows = (to, list, ground, clean) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to); if (clean) gl.clear(gl.DEPTH_BUFFER_BIT); let q = this.prog('shade'); gl.useProgram(q.p); uniforms(gl, q, { uShade: shade.m }); for (const g of list) if (g.kind !== 'CLAY' && g.kind !== 'SPARK') draw(gl, g); if (ground && board) { for (const g of board.cast) draw(gl, g); plain(); for (const y of board.wool) draw(gl, y.geo); }
      const clay = ground && list.find(g => g.kind === 'CLAY'); if (clay) { q = this.prog('shadeClay'); gl.useProgram(q.p); uniforms(gl, q, { uShade: shade.m, uShift: O }); draw(gl, clay); } if (ground && board) { q = this.prog('shadeGround'); gl.useProgram(q.p); uniforms(gl, q, { uShade: shade.m, uLens: [SE, 0, 0, 0] }); draw(gl, board.land); draw(gl, board.wall); }
    };
    let map = p.still; if (!S.shaded || moving) { shadows(p.fstill, S.castBy, true, true); S.shaded = true; }
    if (casting.length) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, p.fstill); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, p.fshade); gl.blitFramebuffer(0, 0, p.S, p.S, 0, 0, p.S, p.S, gl.DEPTH_BUFFER_BIT, gl.NEAREST); shadows(p.fshade, casting, false, false); map = p.shade; } gl.disable(gl.POLYGON_OFFSET_FILL);
    // ---- the scene
    const lamps = (s.lamps || []).filter(l => l.col[0] + l.col[1] + l.col[2] > 0.01).slice(0, Q.lamps), pad = (a, n) => { const d = new Float32Array(n); d.set(a.flat().slice(0, n)); return d; }, amb = s.ambient;
    const lampU = { uLamps: lamps.length, uLampAt: pad(lamps.map(l => [...plus(l.at, O), l.reach || 20]), 4 * Q.lamps), uLampCol: pad(lamps.map(l => [...l.col, l.soft ?? 0.05]), 4 * Q.lamps), uLampAim: pad(lamps.map(l => (l.aim ? [...norm(l.aim), cos((l.cone || 25) * PI / 180)] : [0, 0, 1, -2])), 4 * Q.lamps), uTick: this.tick };
    const common = { uVP: lens.VP, uEye: lens.eye, uCam: [0, 0, 0, 1], uLens: [SE, 0, 0, 0], uSun: shade.sun, uSunX: shade.sx, uSunY: shade.sy, uKey: L.col, uDisc: [L.disc?.[0] ?? 0.05, L.disc?.[1] ?? 40, 0], uUp: amb[0], uSide: amb[1], uDown: amb[2], uShade: shade.m, uShadow: [0, map], uShadowDepth: [1, map], uShadeSize: [1 / p.S, (L.wide ?? 0.03) / shade.E * (L.throw ?? 1), shade.D, Q.taps], uBias: [shade.E / p.S * (L.bias ?? 2.2), (L.bias ?? 2.2) * shade.E / p.S / shade.D * 0.8], uWear: [2, X.wear], uFelt: [3, X.felt], uSand: [4, X.sand], uFilm: [5, X.film], uCard: [6, X.card], uCone: cone, uConeAim: point, uClay: s.clayTint || [0.115, 0.066, 0.036], uShift: O, uTime: 3, ...lampU, ...(board ? board.common : {}) };
    gl.bindFramebuffer(gl.FRAMEBUFFER, p.many || p.fscene); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bindSampler(0, this.toy.compare);
    const use = k => { const r = this.prog(k); gl.useProgram(r.p); uniforms(gl, r, common); }; let last = ''; const all = [...S.shown, ...shown, ...(board ? board.draws.map(([kind, g]) => ({ kind, g })) : [])].sort((a, b) => (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0));
    this.tris = 0; for (const it of all) { if (it.kind !== last) { use(it.kind); last = it.kind; } this.tris += draw(gl, it.g || it); }
    if (board) { if (board.wool.length) use('YARN'); for (const y of board.wool) { plain(y.tint); draw(gl, y.geo); } for (const [k, g] of [['LAND', board.land], ['WALL', board.wall], ['SEA', board.sea]]) { use(k); draw(gl, g); } }
    gl.bindSampler(0, null); gl.disable(gl.DEPTH_TEST); if (p.many) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, p.many); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, p.fscene); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); }
    // ---- air, focus, glow, print
    gl.bindVertexArray(this.toy.empty); const NF = [lens.near, lens.far, lens.tx, lens.ty], tick = this.tick, pass = (k, to, w, h, vals) => { const r = this.prog(k); gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, w, h); gl.useProgram(r.p); uniforms(gl, r, { uTick: tick, ...vals }); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const { hw, hh, aw, ah } = p, ao = Q.ao && s.ao !== false; if (ao) { pass('ao', p.fao1, hw, hh, { uDepth: [0, p.depth], uNF: NF, uPixel: [1 / hw, 1 / hh], uReach: s.aoReach || 0.35 }); pass('aoBlur', p.fao2, hw, hh, { uSrc: [0, p.ao1], uDepth: [1, p.depth], uStep: [1 / hw, 0], uNF: NF }); pass('aoBlur', p.fao1, hw, hh, { uSrc: [0, p.ao2], uDepth: [1, p.depth], uStep: [0, 1 / hh], uNF: NF }); }
    const A = s.air, puffs = (s.puffs || []).slice(0, Q.puffs), clock = o.time ?? u; gl.bindSampler(0, this.toy.compare); pass(puffs.length ? 'puffs' : 'air', p.ffog, aw, ah, { uShadow: [0, map], uDepth: [1, p.depth], uWear: [2, X.wear], uShade: shade.m, uInv: lens.inv, uEye: lens.eye, uAir: [A.thick, A.fall ?? 0.25, (A.ground ?? 0) + O[2], A.ahead ?? 0.6], uMist: [A.beam ?? 1, A.patch ?? 0.5, A.lamp ?? 0.4, A.grain ?? 0.03], uAirCol: A.col, uKey: L.col, uSun: shade.sun, uCone: cone, uConeAim: point, uSteps: Q.air, uFar: A.far || 60, uClock: clock, uPuffs: puffs.length, uPuff: pad(puffs.map(q => [...plus(q.at, O), q.r]), 4 * Q.puffs), uPuffCol: [...(s.puffTint || [1, 1, 1]), s.puffThick ?? 1.2], ...lampU }); gl.bindSampler(0, null);
    const VP = lens.VP, glows = (s.glows || []).map(g => { const w = plus(g.at, O), q = [0, 1, 2, 3].map(r => VP[r] * w[0] + VP[4 + r] * w[1] + VP[8 + r] * w[2] + VP[12 + r]); return q[3] <= 0.05 || g.col[0] + g.col[1] + g.col[2] < 0.01 ? null : { at: [q[0] / q[3] * 0.5 + 0.5, q[1] / q[3] * 0.5 + 0.5, g.size / (lens.ty * q[3]) * 0.5, q[3]], col: g.col }; }).filter(Boolean).slice(0, 8), sky = s.sky || {};
    pass('mix', p.fb, W, H, { uSrc: [0, p.a], uDepth: [1, p.depth], uAo: [2, ao ? p.ao1 : this.white], uFog: [3, p.fog], uWear: [4, X.wear], uPixel: [1 / aw, 1 / ah], uNF: NF, uInv: lens.inv, uEye: lens.eye, uSun: sky.sun ? norm(sky.sun) : shade.sun, uKey: sky.key || L.col, uZenith: sky.zenith || [0.004, 0.007, 0.014], uHorizon: sky.horizon || [0.02, 0.03, 0.05], uFire: sky.fire || [0, 0, 0], uSky: [s.sky ? 1 : 0, sky.cloud ?? 1, sky.shine ?? 0.05, sky.fireAt ?? 1.57], uGlowAt: pad(glows.map(g => g.at), 32), uGlowCol: pad(glows.map(g => g.col), 24), uAspect: this.asp, uAoOn: ao ? 1 : 0, uClock: clock });
    let at = 'b'; const go = (k, vals) => { const to = at === 'a' ? 'b' : 'a'; pass(k, p['f' + to], W, H, { uSrc: [0, p[at]], uDepth: [1, p.depth], uPixel: [1 / W, 1 / H], uNF: NF, ...vals }); at = to; };
    if (Q.mirror && s.mirror !== false && !shot.origin) go('mirror', { uFog: [2, p.fog], uWear: [3, X.wear], uInv: lens.inv, uEye: lens.eye, uVP: lens.VP, uHorizon: sky.horizon || [0.02, 0.03, 0.05], uSteps: Q.mirror, uClock: clock });
    if (this.was && Q.blur > 10 && dt > 0 && dt < 0.12) go('move', { uInv: lens.inv, uEye: lens.eye, uWas: this.was, uShutter: [min(1.6, 0.5 / 24 / dt), Q.blur > 20 ? 12 : 7], uWith: s.with ? [s.with[0] * dt, s.with[1] * dt, s.with[2] * dt, s.with[3] + O[2]] : [0, 0, 0, 1e6] }); this.was = lens.VP;
    const foc = s.focus || {}, dist = foc.at ? dot(sub(plus(foc.at, O), lens.eye), lens.f) : foc.d || 5, most = min(foc.most ?? 0.012, 0.03) * W; go('focus', { uFocus: [dist, (foc.k ?? 0.01) * W, most, foc.zone ?? 0.01] }); go('blur', { uMost: most, uTaps: Q.blur, uSquash: 1 }); go('fill', {});
    const m = p.mips, n = m.length; pass('down', m[0].fa, m[0].w, m[0].h, { uSrc: [0, p[at]], uPixel: [1 / W, 1 / H], uFirst: 1 }); for (let k = 1; k < n; k++) pass('down', m[k].fa, m[k].w, m[k].h, { uSrc: [0, m[k - 1].a], uPixel: [1 / m[k - 1].w, 1 / m[k - 1].h], uFirst: 0 });
    let from = m[n - 1].a; for (let k = n - 2; k >= 0; k--) { pass('up', m[k].fb, m[k].w, m[k].h, { uSrc: [0, from], uOver: [1, m[k].a], uPixel: [1 / m[k + 1].w, 1 / m[k + 1].h], uK: 0.95 }); from = m[k].b; }
    const G = s.film || {}, Z = m[3]; if (G.flare) { pass('streak', Z.fb, Z.w, Z.h, { uSrc: [0, m[1].a], uStep: 1.2 / Z.w, uCut: G.cut ?? 2.2 }); pass('streak', Z.fa, Z.w, Z.h, { uSrc: [0, Z.b], uStep: 5 / Z.w, uCut: 0 }); pass('streak', Z.fb, Z.w, Z.h, { uSrc: [0, Z.a], uStep: 13 / Z.w, uCut: 0 }); }
    if (o.show !== false) {
      const cv = gl.canvas, f = this.frame; if (cv.width !== this.CW || cv.height !== this.CH) { cv.width = this.CW; cv.height = this.CH; } gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.CW, this.CH); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      const r = this.prog('print'), hot = s.white || 0; gl.viewport(f.x, this.CH - f.y - f.h, f.w, f.h); if (o.bars) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, round(o.bars), this.CW, this.CH - 2 * round(o.bars)); } gl.useProgram(r.p); uniforms(gl, r, { uSrc: [0, p[at]], uGlow: [1, m[0].b], uStreak: [2, G.flare ? Z.b : m[0].b], uHot: [3, m[2].a], uHalo: G.halo ?? 0.012, uSharp: Q.sharp, uSize: [f.w, f.h], uTime: (tick * 0.618) % 1, uGrain: G.grain ?? 0.05, uBloom: G.bloom ?? 0.05, uFlare: G.flare ?? 0, uLight: G.light ?? 1, uVig: G.vig ?? 0.45, uSat: G.sat ?? 0.9, uContrast: G.contrast ?? 0.35, uFade: (s.fade ?? 1) * (o.fade ?? 1), uNight: G.night ?? 0, uSplit: G.split ?? 0.0025, uShadeTint: G.shade || [0.93, 1.0, 1.09], uLightTint: G.high || [1.03, 1.0, 0.95], uWhite: [hot, hot * 0.92, hot * 0.8] }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
    } else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.flush(); }
    gl.bindVertexArray(null);
  }
}
