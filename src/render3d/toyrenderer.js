// Draws the battle as a photographed tabletop of real toys. It keeps the game's own camera, so every click, label and
// order lands where it did before; only the picture under them is new. Style test: one soldier and the open ground.
import { Renderer } from '../render/renderer.js';
import { MARGIN, TILE, prepare } from '../render/terrain.js';
import { roleGlyph } from '../render/sprites.js';
import { NATION_COLORS, ROLES } from '../config.js';
import { draw, geometry, place, program, sculpted, target, texture, uniforms } from './gl.js';
import { AO_BLUR_FS, AO_FS, BLUR_FS, FILL_FS, FOCUS_FS, GROUND_FS, GROUND_VS, OBJECT_FS, OBJECT_VS, PRINT_FS, SCREEN_VS, SHADOW_FS } from './shaders.js';
import { surfaces } from './textures.js';
import { buildGround } from './ground.js';
import { mesh } from './sculpt.js';
import { rifleman } from './figures.js';
import { bead, borderLines, bush, button, cotton, cube, foamTree, mapPin, peak, pebbles, pencil, pine, random, reel, shard, tape, yarn } from './scenery.js';

const { sin, cos, sqrt, max, min, abs, PI } = Math;
const MM = 1 / 40;                          // tiles per millimetre
const ELEV = 47 * PI / 180, SE = sin(ELEV), CE = cos(ELEV);
const norm = v => { const l = sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2); return v.map(a => a / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const SUN = norm([-0.60, 0.30, 0.74]), SUNX = norm(cross([0, 0, 1], SUN)), SUNY = cross(SUN, SUNX);
const LIGHT = 0.14;                         // how wide the window looks from the table
const linear = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => (v / 255) ** 2.2); };
const GRAIN = [0.5, 0.95, 1.7, 3, 4.6];          // sculpt detail in mm, near to far

export const QUALITY = {
  high: { scale: 1, msaa: 4, shadow: 4096, taps: 28, ao: true, blur: 40, budget: 3.2e6 },
  medium: { scale: 0.8, msaa: 4, shadow: 2048, taps: 16, ao: true, blur: 22, budget: 1.6e6 },
  low: { scale: 0.65, msaa: 0, shadow: 1024, taps: 8, ao: false, blur: 0, budget: 0.7e6 },
};

export class ToyRenderer extends Renderer {
  constructor(canvas, over, quality = 'high') {
    super(over);                            // the 2D canvas on top carries flags, marks and the selection box
    this.view = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('This browser cannot draw the 3D board (it needs WebGL 2).');
    gl.getExtension('OES_texture_float_linear');
    this.surf = surfaces(gl); this.quality = quality; this.mind = new Map(); this.fallenToys = []; this.loose = [];
    const P = (n, v, f, d = '') => program(gl, n, v, f, d);
    this.prog = {}; for (const k of ['PLASTIC', 'THING', 'WOOD', 'BRUSH', 'FOAM', 'COTTON', 'PAPER', 'YARN', 'RING']) this.prog[k] = P(k, OBJECT_VS, OBJECT_FS, `#define ${k}`);
    for (const k of ['LAND', 'WALL', 'SEA', 'TABLE']) this.prog[k] = P(k, GROUND_VS, GROUND_FS, `#define ${k}`);
    this.prog.shadeObj = P('object shadows', OBJECT_VS, SHADOW_FS, '#define SHADOW'); this.prog.shadeGround = P('ground shadows', GROUND_VS, SHADOW_FS, '#define SHADOW');
    for (const [k, f] of [['ao', AO_FS], ['aoBlur', AO_BLUR_FS], ['focus', FOCUS_FS], ['blur', BLUR_FS], ['fill', FILL_FS], ['print', PRINT_FS]]) this.prog[k] = P(k, SCREEN_VS, f);
    this.empty = gl.createVertexArray(); this.data = new Float32Array(16 * 4096); this.white = texture(gl, 1, 1, { data: new Uint8Array([255, 255, 255, 255]) });
    const cmp = this.compare = gl.createSampler(); for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.samplerParameteri(cmp, k, v);
    this.things(); this.setQuality(quality);
  }

  // ------------------------------------------------------------------ models
  things() {
    const gl = this.gl, S = M => sculpted(gl, M), set = (kind, geos) => ({ kind, geos, list: [] });
    this.manAt = GRAIN.map(() => null);
    this.kit = {
      pineA: set('BRUSH', [S(pine(1500, 1)), S(pine(420, 1)), S(pine(130, 1))]), pineB: set('BRUSH', [S(pine(1300, 2, 50, 15)), S(pine(360, 2, 50, 15)), S(pine(110, 2, 50, 15))]),
      treeA: set('FOAM', [S(mesh(foamTree(1), 1.0)), S(mesh(foamTree(1), 2)), S(mesh(foamTree(1), 3.4))]), treeB: set('FOAM', [S(mesh(foamTree(5), 1.0)), S(mesh(foamTree(5), 2)), S(mesh(foamTree(5), 3.4))]),
      bush: set('FOAM', [S(mesh(bush(3), 1.0)), S(mesh(bush(3), 2)), S(mesh(bush(3), 3.4))]), stones: set('THING', [S(mesh(pebbles(4), 0.8)), S(mesh(pebbles(4), 1.8)), S(mesh(pebbles(4), 3))]),
      peakA: set('PAPER', [S(peak(1)), S(peak(1, 27, 50, 40)), S(peak(1, 27, 50, 24))]), peakB: set('PAPER', [S(peak(7, 24, 41)), S(peak(7, 24, 41, 40)), S(peak(7, 24, 41, 24))]), pin: set('PLASTIC', [S(mesh(mapPin(), 0.5)), S(mesh(mapPin(), 1.4))]),
      cotton: set('COTTON', [S(cotton(2, 1.1, 1500)), S(cotton(2, 2, 260)), S(cotton(2, 3.2, 60))]), shard: set('THING', [S(mesh(shard(3), 0.4)), S(mesh(shard(3), 0.9))]), bead: set('THING', [S(mesh(bead(), 0.45)), S(mesh(bead(), 1.1))]),
      pencil: set('THING', [S(mesh(pencil(), 0.8))]), button: set('THING', [S(mesh(button(), 0.6))]), cubeA: set('WOOD', [S(mesh(cube({ col: '#c4472f', rough: 0.4 }), 1))]), cubeB: set('WOOD', [S(mesh(cube({ col: '#e8dcc0', rough: 0.45 }), 1))]), reel: set('WOOD', [S(mesh(reel('#2f4f86'), 0.8))]), tape: set('PAPER', [S(tape(2))]),
    };
    const ring = 40, pos = [], nor = [], idx = []; for (let k = 0; k < ring; k++) { const a = k / ring * 2 * PI; for (const r of [12.9, 15.3]) { pos.push(cos(a) * r, 0.5, sin(a) * r * 0.88); nor.push(0, 1, 0); } const b = k * 2, c = (k + 1) % ring * 2; idx.push(b, b + 1, c, c, b + 1, c + 1); }
    const n = pos.length / 3; this.ring = S({ pos: new Float32Array(pos), nor: new Float32Array(nor), col: new Uint8Array(n * 4), srf: new Uint8Array(n * 4), idx: new Uint16Array(idx) });
  }
  man(level) { return this.manAt[level] || (this.manAt[level] = sculpted(this.gl, mesh(rifleman(), GRAIN[level]))); }

  // ------------------------------------------------------------------ the board
  setMap(map, colorOf) {
    if (!this.gl) { this.map = map; this.colorOf = colorOf; return; }
    const gl = this.gl, B = buildGround(map); this.map = map; this.colorOf = colorOf; this.mind.clear(); this.loose.length = this.fallenToys.length = 0; this.wool = null;
    const G = m => geometry(gl, [[0, m.pos, 3], [1, m.nor, 3]], m.idx, false);
    this.board = { land: G(B.top), wall: G(B.wall), sea: G(B.sea), table: G(B.table), box: B.box };
    this.field = texture(gl, B.W, B.H, { data: B.field, mips: true });
    // trees, stones and peaks stand where the game puts them
    const wind = random(map.w * 31 + map.h); this.fixed = [];
    for (const it of prepare(map).items) {
      const x = it.x / TILE - MARGIN, y = it.y / TILE - MARGIN, s = it.s, r = wind(), t = wind();
      const k = it.k === 'pine' ? (r < 0.5 ? 'pineA' : 'pineB') : it.k === 'tree' ? (r < 0.5 ? 'treeA' : 'treeB') : it.k === 'bush' ? 'bush' : it.k === 'rocks' ? 'stones' : it.k === 'peak' ? (r < 0.5 ? 'peakA' : 'peakB') : null;
      if (!k) continue;
      const tint = it.k === 'pine' ? [0.045 + t * 0.03, 0.155 + t * 0.05, 0.075] : it.k === 'tree' || it.k === 'bush' ? [[0.10, 0.21, 0.045], [0.155, 0.26, 0.05], [0.075, 0.175, 0.05]][Math.floor(t * 3)] : it.k === 'peak' ? linear('#b28c5f') : [1, 1, 1];
      this.fixed.push({ k, x, y, yaw: wind() * 6.283, s: it.k === 'peak' ? s * 0.95 : it.k === 'pine' ? 0.72 + s * 0.28 : 0.68 + s * 0.26, tint, seed: wind() });
    }
    // the edge of the table: tape holding the cellophane down, and what was left lying about
    const w = map.w, h = map.h, E = 2.6, low = -13.6, lay = (k, x, y, yaw, tint, z = low - 1.2, s = 1) => this.fixed.push({ k, x, y, yaw, s, tint, seed: wind(), z });
    for (let x = 1; x < w; x += 9.5) { lay('tape', x + wind() * 2, h + E, 1.57 + wind() * 0.2, [0.72, 0.60, 0.38], low + 0.4); lay('tape', x + wind() * 2, -E, 1.57 + wind() * 0.2, [0.72, 0.60, 0.38], low + 0.4); }
    for (let y = 3; y < h; y += 9.5) { lay('tape', -E, y + wind() * 2, wind() * 0.2, [0.72, 0.60, 0.38], low + 0.4); lay('tape', w + E, y + wind() * 2, wind() * 0.2, [0.72, 0.60, 0.38], low + 0.4); }
    const wood = [0.62, 0.42, 0.23]; lay('pencil', w * 0.62, h + E + 2.2, 1.40, [0.1, 0.3, 0.2]); lay('reel', w * 0.83, h + E + 1.9, 0.4, wood); lay('cubeA', w * 0.52, h + E + 1.9, 0.5, wood); lay('cubeB', w * 0.485, h + E + 1.5, 0.95, wood); lay('button', w * 0.60, h + E + 1.0, 0.4, [0.55, 0.47, 0.33]);
    lay('cubeB', w + E + 1.6, h * 0.45, 0.3, wood); lay('button', w + E + 1.2, h * 0.52, 1.1, [0.05, 0.09, 0.16]); lay('pencil', -E - 1.6, h * 0.7, 0.1, [0.1, 0.3, 0.2]); lay('reel', w * 0.2, -E - 1.4, 0, wood);
    this.fitCamera();
  }
  // wool and pins along each nation's border
  lay(state) {
    const gl = this.gl, owners = state.regions.map(r => r.owner); this.owners = owners; this.terrVer = state.terrVer; this.wool = []; this.pins = [];
    for (const n of new Set(owners)) if (n > 0) {
      const loops = borderLines(this.map, owners, n), tint = linear(NATION_COLORS[this.colorOf[n] ?? 0].base), M = yarn(loops, 1 / SE); if (!M.verts) continue;
      this.wool.push({ geo: geometry(gl, [[0, M.pos, 3], [1, M.nor, 3], [2, M.col, 4, gl.UNSIGNED_BYTE, true], [3, M.srf, 4, gl.UNSIGNED_BYTE, true], [4, M.along, 2]], M.idx, false), tint });
      for (const L of loops) { let far = 3; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; far += Math.hypot(b[0] - a[0], b[1] - a[1]); if (far > 4.6) { far = 0; this.pins.push({ x: a[0], y: a[1], tint, seed: (i * 0.618) % 1 }); } } }
    }
  }

  // ------------------------------------------------------------------ picture sizes
  setQuality(q) { this.quality = q; this.Q = QUALITY[q]; this.size = ''; this.shade = null; }
  buffers() {
    const gl = this.gl, Q = this.Q, W = max(2, Math.round(this.w * this.dpr * Q.scale)), H = max(2, Math.round(this.h * this.dpr * Q.scale)), key = `${W}x${H}/${this.quality}`;
    if (key === this.size) return;
    for (const o of this.made || []) o(); this.made = []; this.size = key; this.W = W; this.H = H; this.view.width = W; this.view.height = H;
    const tex = (w, h, o) => { const t = texture(gl, w, h, o); this.made.push(() => gl.deleteTexture(t)); return t; }, fb = (c, d) => { const f = target(gl, c, d); this.made.push(() => gl.deleteFramebuffer(f)); return f; };
    const hdr = { internal: gl.RGBA16F, format: gl.RGBA, type: gl.HALF_FLOAT }, dep = { internal: gl.DEPTH_COMPONENT24, format: gl.DEPTH_COMPONENT, type: gl.UNSIGNED_INT, min: gl.NEAREST, mag: gl.NEAREST }, one = { internal: gl.R8, format: gl.RED };
    const T = this.T = { color: tex(W, H, hdr), depth: tex(W, H, dep), focus: tex(W, H, hdr), sharp: tex(W, H, hdr), aoA: tex(W >> 1, H >> 1, one), aoB: tex(W >> 1, H >> 1, one), glow: tex(W >> 1, H >> 1, { ...hdr, mips: true }) };
    this.F = { main: fb(T.color, T.depth), focus: fb(T.focus), sharp: fb(T.sharp), aoA: fb(T.aoA), aoB: fb(T.aoB), glow: fb(T.glow) };
    if (Q.msaa) {
      const f = gl.createFramebuffer(), c = gl.createRenderbuffer(), d = gl.createRenderbuffer(), n = min(Q.msaa, gl.getParameter(gl.MAX_SAMPLES));
      gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA16F, W, H); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, W, H);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
      this.F.many = f; this.made.push(() => { gl.deleteFramebuffer(f); gl.deleteRenderbuffer(c); gl.deleteRenderbuffer(d); });
    }
    if (!this.shade) { const s = Q.shadow, t = texture(gl, s, s, dep); if (this.shadeTex) gl.deleteTexture(this.shadeTex); this.shadeTex = t; this.shade = target(gl, null, t); }
  }

  // ------------------------------------------------------------------ toy motion: each figure is a weight on a small stand
  // It rocks from foot to foot as if walked along by hand, lurches when it starts and stops, and settles with a wobble.
  pose(s, sq, x, y, dt) {
    let m = this.mind.get(s.id); const T = this.time;
    if (!m) { const fx = sq.fx, fy = -sq.fy / SE; this.mind.set(s.id, m = { yaw: Math.atan2(fy, fx), roll: 0, rv: 0, pitch: 0, pv: 0, x, y, mv: 0, atk: 0, hit: 0, ph: (s.id * 0.618) % 1 * 6.283, skew: ((s.id * 0.7548) % 1 - 0.5) * 0.42, hop: 0 }); }
    const dx = x - m.x, dy = -(y - m.y) / SE, go = s.mv === 1 && dx * dx + dy * dy > 1e-8; m.x = x; m.y = y; m.t = T;
    const t = s.tgt >= 0 && s.ms === 2 && this.live ? this.live.get(s.tgt) : null;
    let want = t ? Math.atan2(-(t.y - s.y) / SE, t.x - s.x) : go ? Math.atan2(dy, dx) : Math.atan2(-sq.fy / SE, sq.fx) + m.skew;
    let turn = (want - m.yaw) % (2 * PI); if (turn > PI) turn -= 2 * PI; if (turn < -PI) turn += 2 * PI; m.yaw += turn * min(1, dt * (go ? 9 : 5));
    if (go && !m.mv) { m.pv -= 1.6; m.rv += (s.id & 1 ? 1 : -1) * 0.8; } if (!go && m.mv) { m.pv += 2.3; m.rv += (s.id & 2 ? 1 : -1) * 0.9; } m.mv = go ? 1 : 0;
    if (s.atk > 0 && s.atk > m.atk) m.pv += 5.2; m.atk = s.atk; if (s.hit > m.hit) { m.pv -= 3.4; m.rv += (s.id % 3 - 1) * 2.4; } m.hit = s.hit;
    for (let k = 0, h = min(dt, 0.05) / 2; k < 2; k++) { m.pv += (-300 * m.pitch - 7.5 * m.pv) * h; m.pitch += m.pv * h; m.rv += (-340 * m.roll - 7.5 * m.rv) * h; m.roll += m.rv * h; }
    const step = m.ph + T * 13; m.gait = (m.gait || 0) + ((go ? 1 : 0) - (m.gait || 0)) * min(1, dt * 10); const g = m.gait;
    return { yaw: m.yaw + sin(step) * 0.10 * g, roll: m.roll + sin(step) * 0.115 * g, pitch: m.pitch + 0.035 * g, up: abs(cos(step)) * 1.7 * g };
  }
  // write one copy: place x, y (tiles), height (mm), turn, lean, size, colour
  put(o, x, y, z, yaw, pitch, roll, s, tint, seed) {
    if ((o + 1) * 16 > this.data.length) { const d = new Float32Array(this.data.length * 2); d.set(this.data); this.data = d; }
    const D = this.data, i = o * 16, a = cos(yaw), b = sin(yaw), cp = cos(pitch), sp = sin(pitch), cr = cos(roll), sr = sin(roll), k = s * MM;
    // columns: the model's left, up and forward after rolling and pitching, then turned to face (a, b)
    const L = [cr, sr, 0], U = [-sr, cr, 0], pit = v => [v[0], v[1] * cp - v[2] * sp, v[1] * sp + v[2] * cp], out = v => [-b * v[0] + a * v[2], a * v[0] + b * v[2], v[1]];
    const l = out(pit(L)), u = out(pit(U)), f = out(pit([0, 0, 1])), lift = z + abs(sp) * 9 * s + abs(sr) * 10.5 * s;
    D[i] = l[0] * k; D[i + 1] = u[0] * k; D[i + 2] = f[0] * k; D[i + 3] = x; D[i + 4] = l[1] * k; D[i + 5] = u[1] * k; D[i + 6] = f[1] * k; D[i + 7] = -y / SE;
    D[i + 8] = l[2] * k; D[i + 9] = u[2] * k; D[i + 10] = f[2] * k; D[i + 11] = lift * MM; D[i + 12] = tint[0]; D[i + 13] = tint[1]; D[i + 14] = tint[2]; D[i + 15] = seed;
  }

  // Trees never hide a soldier: those in a squad's way are nudged aside and pushed down into the felt until it has passed.
  makeRoom(state, dt) {
    const near = new Map(), key = (x, y) => Math.floor(x) * 512 + Math.floor(y);
    for (const s of state.soldiers) if (!s.ab) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = key(s.x + i, s.y + j); if (near.has(k)) near.get(k).push(s); else near.set(k, [s]); }
    const f = min(1, dt * 7);
    for (const t of this.fixed) {
      if (!/^(pine|tree|bush)/.test(t.k)) continue;
      let ax = 0, ay = 0, low = 0; for (const s of near.get(key(t.x, t.y)) || []) { const dx = t.x - s.x, dy = t.y + 0.15 - s.y, d = sqrt(dx * dx + dy * dy), k = max(0, 1 - d / 0.95); if (k > 0) { ax += dx / (d + 0.05) * k; ay += dy / (d + 0.05) * k; low = max(low, k); } }
      const L = sqrt(ax * ax + ay * ay), m = L > 1e-4 ? 0.26 * min(1, L) / L : 0; low = min(1, low * 1.9);
      t.dx = (t.dx || 0) + (ax * m - (t.dx || 0)) * f; t.dy = (t.dy || 0) + (ay * m - (t.dy || 0)) * f; t.low = (t.low || 0) + (low - (t.low || 0)) * f;
    }
  }

  effects(state, events) {
    const R = Math.random, loose = this.loose;
    for (const e of events) {
      if (e.type === 'fire' && e.kind !== 'arrow') {   // a tuft of cotton wool at the muzzle
        const dx = e.tx - e.x, dy = e.ty - e.y, l = Math.hypot(dx, dy) || 1; loose.push({ k: 'cotton', x: e.x + dx / l * 0.42, y: e.y + dy / l * 0.42, z: 26, vx: dx / l * 0.7, vy: dy / l * 0.7, vz: 10, t: 0, life: 0.9 + R() * 0.5, s: 0.40 + R() * 0.2, yaw: R() * 6.28, tint: [0.80, 0.77, 0.72], seed: R() });
      }
      if (e.type === 'die') {   // knocked over, with a few bits snapped off
        let m = null; for (const q of this.mind.values()) if (abs(q.x - e.x) < 0.25 && abs(q.y - e.y) < 0.25) { m = q; break; }
        const tint = linear(NATION_COLORS[this.colorOf[e.n] ?? 0].base); this.fallenToys.push({ x: e.x, y: e.y, n: e.n, yaw: m ? m.yaw : 0, t0: this.time, side: R() < 0.5 ? 1 : -1, back: (R() - 0.3) * 0.7, seed: R() });
        for (let k = 0; k < 4; k++) { const a = R() * 6.283, v = 0.6 + R() * 1.3; loose.push({ k: 'shard', x: e.x, y: e.y, z: 24 + R() * 16, vx: cos(a) * v, vy: sin(a) * v, vz: 40 + R() * 90, t: 0, life: 5 + R() * 3, s: 0.8 + R() * 0.9, yaw: a, spin: (R() - 0.5) * 22, tint, seed: R() }); }
      }
    }
    if (loose.length > 700) loose.splice(0, loose.length - 700);
  }
  // Everything thrown about: bits fall, bounce and slide to a stop; cotton swells, hangs and is plucked away.
  tumble(dt) {
    let w = 0; for (const p of this.loose) {
      p.t += dt; if (p.t > p.life) continue; this.loose[w++] = p;
      if (p.k === 'shard') { p.vz -= 620 * dt; p.z += p.vz * dt; if (p.z < 0) { p.z = 0; p.vz = abs(p.vz) > 30 ? -p.vz * 0.38 : 0; p.vx *= 0.55; p.vy *= 0.55; p.spin *= 0.5; } p.x += p.vx * dt; p.y += p.vy * dt; p.yaw += p.spin * dt; p.pitch = p.z > 0.5 ? p.yaw * 1.7 : 0; p.size = p.s * min(1, (p.life - p.t) * 2.5); }
      else { const f = Math.exp(-dt * 3.4); p.vx *= f; p.vy *= f; p.vz = p.vz * f + 5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const u = p.t / p.life; p.size = p.s * min(1, 0.35 + p.t * 9) * (1 + u * 0.7) * (u > 0.72 ? 1 - ((u - 0.72) / 0.28) ** 2 : 1); p.yaw += dt * 0.6; }
    }
    this.loose.length = w;
  }

  // ------------------------------------------------------------------ one picture
  render(state, alpha, ui, dt) {
    const gl = this.gl, dpr = this.dpr; this.time += dt; if (!this.map) return;
    this.buffers(); if (this.terrVer !== state.terrVer || !this.wool) this.lay(state);
    const ppt = this.ppt, Q = this.Q, vw = this.w / ppt, vh = this.h / ppt, cx = this.cam.x, cy = this.cam.y;
    const far = max(vw, vh) * 3.2, range = 1 / (vh * 1.6 / SE + 8);
    const cam = [cx, cy, 2 / vw, 2 / vh], lens = [SE, CE, 1 / far, range];
    // shadow box: everything in view and what can throw a shadow into it
    const pts = []; for (const x of [cx - vw / 2 - 1.5, cx + vw / 2 + 1.5]) for (const y of [-(cy - vh / 2 - 1) / SE + 1.5, -(cy + vh / 2 + 1.5) / SE - 1.5]) for (const z of [-0.4, 1.8]) pts.push([x, y, z]);
    const span = A => { const v = pts.map(p => dot(p, A)); return [min(...v), max(...v)]; }, [x0, x1] = span(SUNX), [y0, y1] = span(SUNY), [z0, z1] = span(SUN), E = max(x1 - x0, y1 - y0) * 1.02, tx = E / Q.shadow, mx = Math.round((x0 + x1) / 2 / tx) * tx, my = Math.round((y0 + y1) / 2 / tx) * tx, D = z1 - z0 + 1;
    const col = (i, A, k, c) => [A[0] * k, A[1] * k, A[2] * k, c][i], shade = new Float32Array(16);
    for (let i = 0; i < 4; i++) { shade[i * 4] = col(i, SUNX, 1 / E, 0.5 - mx / E); shade[i * 4 + 1] = col(i, SUNY, 1 / E, 0.5 - my / E); shade[i * 4 + 2] = col(i, SUN, -1 / D, (z1 + 0.5) / D); shade[i * 4 + 3] = i === 3 ? 1 : 0; }

    // everything that stands on the board
    const wx0 = cx - vw / 2 - 1.5, wx1 = cx + vw / 2 + 1.5, wy0 = cy - vh / 2 - 1.5, wy1 = cy + vh / 2 + 2.4, seen = (x, y) => x > wx0 && x < wx1 && y > wy0 && y < wy1;
    const fine = ppt * dpr * Q.scale / 40, near = fine > 1.5 ? 0 : fine > 0.85 ? 1 : 2, draws = [], cast = [];
    // a budget of triangles: the bigger the crowd, the simpler each copy. Shadows are soft, so they use a simpler copy still
    const pick = (geos, n, from, most) => { let k = min(from, geos.length - 1); while (k < geos.length - 1 && geos[k].count / 3 * n > most) k++; return k; };
    const add = (kind, geo, n, shape = geo) => { place(gl, geo, this.data, n); if (shape && shape !== geo) place(gl, shape, this.data, n); if (n) { draws.push([kind, geo]); if (shape) cast.push(shape); } };
    for (const k in this.kit) this.kit[k].list.length = 0;
    this.makeRoom(state, dt); for (const f of this.fixed) if (seen(f.x, f.y)) this.kit[f.k].list.push(f);
    for (const p of this.pins) if (seen(p.x, p.y)) this.kit.pin.list.push(p);
    this.tumble(dt); for (const p of this.loose) if (seen(p.x, p.y)) this.kit[p.k].list.push(p);
    for (const p of state.projectiles) if (p.kind !== 'arrow') {
      const u = min(1, (p.t + alpha) / p.dur), t = p.tgt >= 0 && state._byId ? state._byId.get(p.tgt) : null, x = p.x0 + ((t ? t.x : p.tx) - p.x0) * u, y = p.y0 + ((t ? t.y : p.ty) - p.y0) * u;
      if (seen(x, y)) this.kit.bead.list.push({ x, y, z: 32 - u * 6, tint: [1, 1, 1], seed: 0.3 });
    }
    for (const k in this.kit) { const K = this.kit[k]; let n = 0; for (const f of K.list) this.put(n++, f.x + (f.dx || 0), f.y + (f.dy || 0), f.z || 0, f.yaw || 0, k === 'pin' ? 0.16 : f.pitch || 0, k === 'pin' ? (f.seed - 0.5) * 0.4 : 0, (f.size ?? f.s ?? 1) * (1 - 0.52 * (f.low || 0)), f.tint, f.seed); const k0 = pick(K.geos, n, near, Q.budget * 0.12); add(K.kind, K.geos[k0], n, K.geos[min(k0 + 1, K.geos.length - 1)]); }
    let level = GRAIN.findIndex(g => g * fine > 0.95); if (level < 0) level = GRAIN.length - 1;
    this.live = state._byId; let n = 0; const rings = [];
    for (const sq of state.squads) {
      const tint = linear(NATION_COLORS[this.colorOf[sq.n] ?? 0].base), sel = ui.selected && ui.selected.has(sq.id);
      for (const s of sq._m) {
        const x = s.px + (s.x - s.px) * alpha, y = s.py + (s.y - s.py) * alpha; if (!seen(x, y)) continue;
        const p = this.pose(s, sq, x, y, dt); this.put(n++, x, y, p.up, p.yaw, p.pitch, p.roll, 1, tint, (s.id * 0.3719) % 1); if (sel) rings.push([x, y, p.yaw]);
      }
    }
    let w = 0; for (const f of this.fallenToys) {   // knocked over: it topples, bounces once and lies there
      const t = this.time - f.t0; if (t > 9) continue; this.fallenToys[w++] = f; if (!seen(f.x, f.y)) continue;
      const u = min(1, t / 0.34), b = t > 0.34 ? max(0, sin((t - 0.34) * 17)) * 0.20 * Math.exp(-(t - 0.34) * 9) : 0, a = (u * u) * 1.66 - b;   // past flat: it rests on the rim of its stand and on its head
      this.put(n++, f.x + f.side * sin(f.yaw) * 0.0, f.y, t > 8 ? (t - 8) ** 2 * 260 : 0, f.yaw, a * f.back, a * f.side, 1, linear(NATION_COLORS[this.colorOf[f.n] ?? 0].base), f.seed);
    }
    this.fallenToys.length = w; while (n && level < GRAIN.length - 1 && this.man(level).count / 3 * n > Q.budget * 0.5) level++;
    this.men = n; this.level = level; if (n) add('PLASTIC', this.man(level), n, this.man(min(level + 1, GRAIN.length - 1)));
    if (this.mind.size > state.soldiers.length * 2 + 64) for (const [id, m] of this.mind) if (this.time - m.t > 5) this.mind.delete(id);
    n = 0; for (const [x, y, a] of rings) this.put(n++, x, y, 0, a, 0, 0, 1, [1, 0.97, 0.88], 1.5); if (n) add('RING', this.ring, n, null);

    // shadows
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shade); gl.viewport(0, 0, Q.shadow, Q.shadow); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    const plain = (tint = [1, 1, 1], seed = 0) => { gl.vertexAttrib4f(8, 1, 0, 0, 0); gl.vertexAttrib4f(9, 0, 1, 0, 0); gl.vertexAttrib4f(10, 0, 0, 1, 0); gl.vertexAttrib4f(11, ...tint, seed); };
    let S = this.prog.shadeObj; gl.useProgram(S.p); uniforms(gl, S, { uShade: shade }); this.tris = 0; for (const geo of cast) this.tris += draw(gl, geo); plain(); for (const y of this.wool) draw(gl, y.geo);
    S = this.prog.shadeGround; gl.useProgram(S.p); uniforms(gl, S, { uShade: shade, uLens: lens }); draw(gl, this.board.land); draw(gl, this.board.wall);
    gl.disable(gl.POLYGON_OFFSET_FILL);

    // the scene
    const T = this.T, F = this.F, X = this.surf; gl.bindFramebuffer(gl.FRAMEBUFFER, F.many || F.main); gl.viewport(0, 0, this.W, this.H); gl.clearColor(0.05, 0.035, 0.025, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const common = { uCam: cam, uLens: lens, uSun: SUN, uSunX: SUNX, uSunY: SUNY, uShade: shade, uShadow: [0, this.shadeTex], uShadowDepth: [1, this.shadeTex], uShadeSize: [1 / Q.shadow, LIGHT / E, D, Q.taps], uWear: [2, X.wear], uFelt: [3, X.felt], uSand: [4, X.sand], uFilm: [5, X.film], uCard: [6, X.card], uField: [7, this.field], uFieldBox: this.board.box, uTime: this.time };
    const use = k => { const p = this.prog[k]; gl.useProgram(p.p); uniforms(gl, p, common); return p; }; gl.bindSampler(0, this.compare);
    let last = ''; for (const [kind, geo] of draws) { if (kind !== last) { use(kind); last = kind; } this.tris += draw(gl, geo); }
    use('YARN'); for (const y of this.wool) { plain(y.tint, 0.3); this.tris += draw(gl, y.geo); }
    for (const [k, g] of [['LAND', 'land'], ['WALL', 'wall'], ['SEA', 'sea'], ['TABLE', 'table']]) { use(k); this.tris += draw(gl, this.board[g]); }
    gl.bindSampler(0, null); gl.disable(gl.DEPTH_TEST);
    if (F.many) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, F.many); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F.main); gl.blitFramebuffer(0, 0, this.W, this.H, 0, 0, this.W, this.H, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); }

    // the lens
    gl.bindVertexArray(this.empty);
    const pass = (k, to, ww, hh, vals) => { const p = this.prog[k]; gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, ww, hh); gl.useProgram(p.p); uniforms(gl, p, vals); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const hw = this.W >> 1, hh = this.H >> 1, px = dpr * Q.scale;
    if (Q.ao) { pass('ao', F.aoA, hw, hh, { uDepth: [0, T.depth], uCam: cam, uLens: lens, uPixel: [1 / hw, 1 / hh] }); for (const [a, b, s] of [['aoA', 'aoB', [1 / hw, 0]], ['aoB', 'aoA', [0, 1 / hh]]]) pass('aoBlur', F[b], hw, hh, { uSrc: [0, T[a]], uDepth: [1, T.depth], uStep: s, uLens: lens }); }
    // tilt-shift: a sharp band across the middle, softer towards the top and bottom
    const half = vh / 2 * CE / SE, most = this.noBlur || !Q.blur ? 0 : min(9, 3.2 + ppt * 0.035) * px, band = max(half * 0.42, this.ppt > 95 ? 0.95 : 1.5);   // never so narrow that a figure in the middle goes soft
    pass('focus', F.focus, this.W, this.H, { uSrc: [0, T.color], uDepth: [1, T.depth], uAo: [2, Q.ao ? T.aoA : this.white], uLens: lens, uFocus: [0.42, band, most / max(half - band, 1) * 0.95, most] });
    pass('blur', F.sharp, this.W, this.H, { uSrc: [0, T.focus], uPixel: [1 / this.W, 1 / this.H], uMost: most, uTaps: Q.blur });
    if (most) pass('fill', F.focus, this.W, this.H, { uSrc: [0, T.sharp], uPixel: [1 / this.W, 1 / this.H] }); const done = most ? T.focus : T.sharp;
    pass('blur', F.glow, hw, hh, { uSrc: [0, done], uPixel: [1 / this.W, 1 / this.H], uMost: 0, uTaps: 0 }); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.glow); gl.generateMipmap(gl.TEXTURE_2D);
    pass('print', null, this.W, this.H, { uSrc: [0, done], uGlow: [1, T.glow], uSize: [this.W, this.H], uTime: this.time, uGrain: 0.026 });
    gl.bindVertexArray(null);
    if (!this.bare) this.marks(state, alpha, ui);
  }

  // Flags, the way ahead, order marks and the selection box: drawn over the picture, always sharp.
  marks(state, alpha, ui) {
    const g = this.g, ppt = this.ppt; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, this.w, this.h);
    this.banners = []; const bs = max(0.42, min(1, ppt / 30));
    for (const sq of state.squads) {
      if (!sq._m.length) continue;
      const [sx, sy0] = this.toScreen(sq.px + (sq.x - sq.px) * alpha, sq.py + (sq.y - sq.py) * alpha); if (sx < -40 || sx > this.w + 40 || sy0 < -60 || sy0 > this.h + 60) continue;
      const R = ROLES[sq.role], rows = Math.ceil(sq.size / min(R.cols, sq.size)), sy = sy0 - max(30 * bs, (rows * R.spacing / 2 + 1.1) * ppt), sel = ui.selected && ui.selected.has(sq.id);
      if (sel && sq.order.kind === 'move') { const [gx, gy] = this.toScreen(sq.order.gx, sq.order.gy); g.setLineDash([2, 7]); g.lineCap = 'round'; g.strokeStyle = 'rgba(255,250,235,0.85)'; g.lineWidth = 3; g.beginPath(); g.moveTo(sx, sy0); g.lineTo(gx, gy); g.stroke(); g.setLineDash([]); }
      this.flag(g, sq, sx, sy, sel, bs); this.banners.push({ id: sq.id, x: sx, y: sy, n: sq.n, s: bs });
    }
    if (ui.marker && this.time - ui.marker.t < 0.6) { const [mx, my] = this.toScreen(ui.marker.x, ui.marker.y), u = (this.time - ui.marker.t) / 0.6; g.strokeStyle = `rgba(255,250,235,${1 - u})`; g.lineWidth = 3; g.beginPath(); g.ellipse(mx, my, 10 + u * 22, (10 + u * 22) * SE, 0, 0, 6.283); g.stroke(); }
    if (ui.box) { const { x0, y0, x1, y1 } = ui.box; g.fillStyle = 'rgba(255,250,235,0.14)'; g.strokeStyle = 'rgba(255,250,235,0.95)'; g.lineWidth = 1.5; g.setLineDash([6, 4]); g.fillRect(min(x0, x1), min(y0, y1), abs(x1 - x0), abs(y1 - y0)); g.strokeRect(min(x0, x1), min(y0, y1), abs(x1 - x0), abs(y1 - y0)); g.setLineDash([]); }
  }
  // A printed paper flag folded round a cocktail stick, with the squad's strength on a strip below. Same size and place
  // as the old one, so clicking it feels the same.
  flag(g, sq, x, y, sel, s) {
    const c = NATION_COLORS[this.colorOf[sq.n] ?? 0], w = 25, h = 18, frac = sq._m.length / sq.size, top = -h - 4, curl = sin(this.time * 1.7 + sq.id) * 0.5;
    g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(s, s); if (sel) g.translate(0, -4);
    g.shadowColor = 'rgba(20,12,6,0.5)'; g.shadowBlur = 5; g.shadowOffsetX = 2 * this.dpr; g.shadowOffsetY = 2.5 * this.dpr;
    let f = g.createLinearGradient(-1.2, 0, 1.2, 0); f.addColorStop(0, '#f0d6a6'); f.addColorStop(0.5, '#d9b57c'); f.addColorStop(1, '#93683a'); g.fillStyle = f;
    g.beginPath(); g.moveTo(0, top - 8); g.lineTo(1.2, top - 3); g.lineTo(1.2, 13); g.lineTo(0, 16); g.lineTo(-1.2, 13); g.lineTo(-1.2, top - 3); g.closePath(); g.fill();
    const cloth = () => { g.beginPath(); g.moveTo(-1.6, top); g.bezierCurveTo(8, top - 0.7, 17, top + 0.8 + curl, w + 1, top + curl); g.lineTo(w - 4, top + h / 2 + curl); g.lineTo(w + 1, top + h + curl); g.bezierCurveTo(17, top + h + 0.8 + curl, 8, top + h - 0.7, -1.6, top + h); g.closePath(); };
    cloth(); g.fillStyle = '#f7f1e3'; g.fill(); g.shadowColor = 'transparent';
    g.save(); cloth(); g.clip(); g.fillStyle = c.base; g.fillRect(-0.4, top + 1.3 + curl * 0.5, w, h - 2.6);
    f = g.createLinearGradient(-2, 0, w, 0); f.addColorStop(0, 'rgba(0,0,0,0.42)'); f.addColorStop(0.09, 'rgba(255,255,255,0.28)'); f.addColorStop(0.3, 'rgba(0,0,0,0.04)'); f.addColorStop(0.62, 'rgba(255,255,255,0.12)'); f.addColorStop(1, 'rgba(0,0,0,0.16)'); g.fillStyle = f; g.fillRect(-3, top - 3, w + 8, h + 6); g.restore();
    roleGlyph(g, sq.role, w / 2 - 0.6, top + h / 2 + curl * 0.6, 12.5, '#fffaf0');
    g.fillStyle = 'rgba(28,20,14,0.82)'; g.beginPath(); g.roundRect(-1, 3, w + 2, 5, 1.2); g.fill(); g.fillStyle = frac > 0.5 ? '#7fce5b' : frac > 0.25 ? '#efb73a' : '#e5503f'; g.fillRect(0.2, 4.2, max(1.5, (w - 0.4) * frac), 2.6);
    if (sel) { cloth(); g.strokeStyle = '#fffdf4'; g.lineWidth = 2; g.stroke(); }
    g.restore();
  }
}
