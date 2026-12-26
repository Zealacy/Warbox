// Draws the battle as a photographed tabletop of real toys. It keeps the game's own camera, so every click, label and
// order lands where it does in the flat drawing; only the picture under them is new.
import { Renderer } from '../render/renderer.js';
import { MARGIN, TILE, prepare } from '../render/terrain.js';
import { paintMap } from '../render/thumb.js';
import { Particles } from '../render/particles.js';
import { CHEST, RUG } from '../render/palette.js';
import { NATION_COLORS } from '../config.js';
import { draw, geometry, place, program, sculpted, target, texture, uniforms } from './gl.js';
import { AO_BLUR_FS, AO_FS, BLUR_FS, FILL_FS, FOCUS_FS, GROUND_FS, GROUND_VS, OBJECT_FS, OBJECT_VS, PRINT_FS, SCREEN_VS, SHADOW_FS } from './shaders.js';
import { buildGround, dyeOf } from './ground.js';
import { borderLines, random, yarn } from './scenery.js';
import { Kit, metal, wood, painted } from './kit.js';
import { GRAIN, recipe } from './recipes.js';
import { Store } from './store.js';
import { layTown, townSign } from './towns.js';
import { HILLS, STEP } from './buildings.js';
import { isBuilt } from './vehicles.js';
import { fleet, tallShip } from './fleet.js';
import { sky } from './sky.js';
import { drawFallen, pose } from './motion.js';
import { fly, happen, shots } from './effects.js';
import { beacon, blockades, box, flags, labels, marker, strips, ways } from './overlay.js';
import { planeMarks, reach, threads } from '../render/skymarks.js';
import { stops } from '../render/bombmarks.js';
import { shaken } from '../sim/world.js';

const { sin, cos, sqrt, max, min, abs, PI } = Math;
const MM = 1 / 40;                          // tiles per millimetre
const ELEV = 47 * PI / 180, SE = sin(ELEV), CE = cos(ELEV);
const norm = v => { const l = sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2); return v.map(a => a / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const SUN = norm([-0.60, 0.30, 0.74]), SUNX = norm(cross([0, 0, 1], SUN)), SUNY = cross(SUN, SUNX);
const LIGHT = 0.14;                         // how wide the window looks from the table
export const linear = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => (v / 255) ** 2.2); };
const WHITE = [1, 1, 1], EDGE = 2.6;        // the sea reaches this far past the map (tiles)

export const QUALITY = {   // pixels: the most the board is drawn with; budget: triangles a picture, shadows included; bits: how much flies about
  high: { scale: 1, msaa: 4, shadow: 4096, taps: 28, ao: true, blur: 40, pixels: 4.2e6, budget: 5e6, bits: 1 },
  medium: { scale: 0.8, msaa: 4, shadow: 2048, taps: 16, ao: true, blur: 22, pixels: 2.2e6, budget: 2.4e6, bits: 0.6 },
  low: { scale: 0.65, msaa: 0, shadow: 1024, taps: 8, ao: false, blur: 0, pixels: 1.1e6, budget: 1e6, bits: 0.25 },
};

const SHEER = new Set(['bit.flash', 'bit.blast', 'bit.flame', 'bit.crown', 'bit.drop']);   // clear plastic: light goes through

// How many screen pixels a millimetre takes before a model needs its finer copies
const levelFor = (key, kind, fine) => {
  if (fine < 0.3) return 99;
  if (key.startsWith('man')) { const l = GRAIN.findIndex(g => g * fine > 0.95); return l < 0 ? GRAIN.length - 1 : l; }
  if (kind === 'KIT') return fine > 2.4 ? 0 : fine > 0.95 ? 1 : 2; return fine > 1.5 ? 0 : fine > 0.85 ? 1 : fine > 0.42 ? 2 : 3;
};
const DOWN = { high: 'medium', medium: 'low' };

// ------------------------------------------------------------------ placing things
// A placement is three rows of [left, up, forward, position] in tiles, a tint and a random number: 16 floats.
export function placed(m, x, y, z, yaw, pitch, roll, s, tint, seed) {   // x, y on the board (tiles), z in mm, yaw on the table
  const a = cos(yaw), b = sin(yaw), cp = cos(pitch), sp = sin(pitch), cr = cos(roll), sr = sin(roll), k = s * MM;
  // left, up and forward after rolling and pitching: (cr, sr cp, sr sp), (-sr, cr cp, cr sp), (0, -sp, cp); then turned
  m[0] = (-b * cr + a * sr * sp) * k; m[4] = (a * cr + b * sr * sp) * k; m[8] = sr * cp * k;
  m[1] = (b * sr + a * cr * sp) * k; m[5] = (-a * sr + b * cr * sp) * k; m[9] = cr * cp * k;
  m[2] = a * cp * k; m[6] = b * cp * k; m[10] = -sp * k;
  m[3] = x; m[7] = -y / SE; m[11] = z * MM; m[12] = tint[0]; m[13] = tint[1]; m[14] = tint[2]; m[15] = seed; return m;
}
// a part hung on a placed thing at `at` (mm in the thing's own frame), turned about its own axes
export function hung(m, P, at, yaw = 0, pitch = 0, roll = 0) {
  const a = cos(yaw), b = sin(yaw), cp = cos(pitch), sp = sin(pitch), cr = cos(roll), sr = sin(roll);
  const L = [a * cr + b * sp * sr, cp * sr, -b * cr + a * sp * sr], U = [-a * sr + b * sp * cr, cp * cr, b * sr + a * sp * cr], F = [b * cp, -sp, a * cp];
  for (let r = 0; r < 12; r += 4) { const l = P[r], u = P[r + 1], f = P[r + 2], p = P[r + 3]; m[r] = l * L[0] + u * L[1] + f * L[2]; m[r + 1] = l * U[0] + u * U[1] + f * U[2]; m[r + 2] = l * F[0] + u * F[1] + f * F[2]; m[r + 3] = p + l * at[0] + u * at[1] + f * at[2]; }
  m[12] = P[12]; m[13] = P[13]; m[14] = P[14]; m[15] = P[15]; return m;
}
class Pile {   // every copy of one model in this picture
  constructor(key) { this.key = key; this.kind = recipe(key).kind; this.data = new Float32Array(16 * 16); this.turns = new Float32Array(3 * 16); this.n = 0; }
  add(m, wheel = 0, turret = 0, kick = 0) {   // the three numbers move its parts: how far it has rolled (mm), turret angle, recoil
    if ((this.n + 1) * 16 > this.data.length) { for (const k of ['data', 'turns']) { const d = new Float32Array(this[k].length * 2); d.set(this[k]); this[k] = d; } }
    const t = this.turns, i = this.n * 3; t[i] = wheel; t[i + 1] = turret; t[i + 2] = kick; this.data.set(m, 16 * this.n++);
  }
}

export class ToyRenderer extends Renderer {
  constructor(canvas, view, careful = false) {   // careful: give up if the browser would have to draw without a graphics chip
    super(canvas);                          // the 2D canvas on top carries flags, marks and the selection box
    this.view = view;
    const gl = this.gl = view.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: careful });
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('This browser cannot draw the 3D board (it needs WebGL 2).');
    gl.getExtension('OES_texture_float_linear'); const x = gl.getExtension('WEBGL_debug_renderer_info'); this.chip = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    if (careful && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(this.chip)) throw new Error('No graphics chip: the flat board is faster here.');
    view.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }, { once: true });
    this.mind = new Map(); this.fallenToys = []; this.loose = []; this.waves = []; this.ghosts = []; this.piles = new Map(); this.towns3 = []; this.M = new Float32Array(16); this.fade = 0;
    const P = (n, v, f, d = '') => program(gl, n, v, f, d);
    this.prog = {}; for (const k of ['PLASTIC', 'THING', 'WOOD', 'BRUSH', 'FOAM', 'COTTON', 'PAPER', 'YARN', 'RING', 'KIT']) this.prog[k] = P(k, OBJECT_VS, OBJECT_FS, `#define ${k}`);
    for (const k of ['LAND', 'WALL', 'SEA', 'TABLE']) this.prog[k] = P(k, GROUND_VS, GROUND_FS, `#define ${k}`);
    this.prog.shadeObj = P('object shadows', OBJECT_VS, SHADOW_FS, '#define SHADOW'); this.prog.shadeGround = P('ground shadows', GROUND_VS, SHADOW_FS, '#define SHADOW');
    for (const [k, f] of [['ao', AO_FS], ['aoBlur', AO_BLUR_FS], ['focus', FOCUS_FS], ['blur', BLUR_FS], ['fill', FILL_FS], ['print', PRINT_FS]]) this.prog[k] = P(k, SCREEN_VS, f);
    this.empty = gl.createVertexArray(); this.white = texture(gl, 1, 1, { data: new Uint8Array([255, 255, 255, 255]) }); this.store = new Store(gl);
    const cmp = this.compare = gl.createSampler(); for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.samplerParameteri(cmp, k, v);
    const ring = 40, pos = [], nor = [], idx = []; for (let k = 0; k < ring; k++) { const a = k / ring * 2 * PI; for (const r of [12.9, 15.3]) { pos.push(cos(a) * r, 0.5, sin(a) * r * 0.88); nor.push(0, 1, 0); } const b = k * 2, c = (k + 1) % ring * 2; idx.push(b, b + 1, c, c, b + 1, c + 1); }
    const n = pos.length / 3; this.ring = sculpted(gl, { pos: new Float32Array(pos), nor: new Float32Array(nor), col: new Uint8Array(n * 4), srf: new Uint8Array(n * 4), idx: new Uint16Array(idx) });
    this.setQuality('high');
  }
  // a new match, or a new choice in Settings
  begin(graphics) {
    const auto = graphics === 'auto', q = auto ? this.found || (this.found = this.guess()) : graphics; if (q !== this.quality) this.setQuality(q);
    this.auto = auto; this.watch = null; this.hopeless = false;
    this.fx = new Particles(); this.banners = []; this.pad = { l: 0, r: 0, t: 0, b: 0 }; this.bannerShape = 'swallow'; this.bannerOwner = -1; this.shake = 0; this.resize();
  }
  // Automatic quality: a first guess from the kind of machine, then lower if the pictures come too slowly
  guess() {
    const chip = this.chip;
    return matchMedia('(pointer: coarse)').matches || /intel|mali|adreno|powervr|videocore|radeon\(tm\) graphics/i.test(chip) && !/arc/i.test(chip) ? 'medium' : 'high';
  }
  keepUp() {
    const now = performance.now(), W = this.watch || (this.watch = { gaps: [], at: now, last: now, since: now + 4000, slow: 0, before: 0, done: false }), gap = now - W.last; W.last = now;
    if (W.done || !this.auto || document.hidden || this.bare) { W.gaps.length = 0; W.at = now; return; }
    if (!this.store.ready || now < W.since || (this.store.busy > 1 && now < W.since + 6000)) { W.gaps.length = 0; W.at = now; return; }   // models still being made
    W.gaps.push(gap); if (now - W.at < 2500 || W.gaps.length < 5) return;
    const mid = W.gaps.sort((a, b) => a - b)[W.gaps.length >> 1]; W.gaps.length = 0; W.at = now;
    if (W.before) {   // did the last step help? If not, something else is slow: put it back and leave it
      const helped = mid < W.before * 0.88; if (!helped && mid < 90) { this.found = W.from; this.setQuality(W.from); W.done = true; return; } W.before = 0;
    }
    W.slow = mid > 27 ? W.slow + 1 : 0; if (W.slow < 2) return; W.slow = 0;
    const next = DOWN[this.quality]; if (next) { W.before = mid; W.from = this.quality; this.found = next; this.setQuality(next); } else if (mid > 100) this.hopeless = true; else W.done = true;
  }
  // While the workers are idle, make what each nation will need in its next age, so nobody waits for a model
  foresee(state) {
    const S = this.store; if (!state.nations || S.wants.size || S.busy || this.time < (this.foresaw || 0)) return; this.foresaw = this.time + 0.2; let n = 0;
    for (const N of state.nations) if (N && !N.dead) for (const age of [N.age, Math.min(3, N.age + 1)]) {
      const keys = []; for (const role of ['line', 'ranged', 'shock', 'siege']) keys.push(...this.castOf(role, age)); for (const v of [0, 1, 2]) keys.push(`house.${age}.${v}`); keys.push(`keep.${age}`);
      for (const k of keys) if (!S.have.get(k) && !n) { S.want(k, recipe(k).levels - 2, 0.01); n++; }
    }
    if (!n) this.foresaw = this.time + 5;
  }
  // the small flat picture of the whole board, for the corner map
  little(w, h) { if (!this.small || this.small.width !== w) this.small = paintMap(this.map.tiles, this.map.w, this.map.h, w, h); return this.small; }   // the small map in the corner

  // round one region: a chalk line that follows the wool
  outlineRegion(g, rid, col, w) {
    let L = this.rings3.get(rid); if (!L) this.rings3.set(rid, L = borderLines(this.map, { [rid]: 1 }, 1)); if (!L.length) return;
    g.save(); g.lineJoin = 'round'; g.beginPath(); for (const loop of L) { loop.forEach(([x, y], i) => { const [a, b] = this.toScreen(x, y); if (i) g.lineTo(a, b); else g.moveTo(a, b); }); g.closePath(); }
    g.strokeStyle = 'rgba(30,18,8,0.35)'; g.lineWidth = w + 2.4; g.translate(1, 1.6); g.stroke(); g.translate(-1, -1.6); g.strokeStyle = col; g.lineWidth = w; g.stroke(); g.restore();
  }

  // ------------------------------------------------------------------ the board
  setMap(map, colorOf) {
    this.map = map; this.colorOf = colorOf; this.small = null; this.owners = null; this.terrVer = -1; this.ghosts = []; this.afloat = null; this.mind.clear(); this.planes = new Map(); this.wrecks = []; this.downed = []; this.strings = []; this.loose.length = this.fallenToys.length = this.waves.length = 0; this.shake = 0;
    this.build(); this.fitCamera();
  }
  // a changed version of the map (the map maker)
  changeMap(map, state, colorOf) { this.map = map; this.colorOf = colorOf; this.small = null; this.terrVer = -1; this.build(); }
  clearBoard() {
    const gl = this.gl; if (this.board) { for (const k of ['land', 'wall', 'sea', 'table', 'rim']) { const g = this.board[k]; for (const b of g.bufs) gl.deleteBuffer(b); gl.deleteVertexArray(g.vao); } gl.deleteTexture(this.field); gl.deleteTexture(this.dye); } this.dropWool(); this.dye = null;
  }
  build() {
    this.rings3 = new Map();
    const gl = this.gl, map = this.map, B = buildGround(map), G = m => geometry(gl, [[0, m.pos, 3], [1, m.nor, 3]], m.idx, false); this.clearBoard();
    this.board = { land: G(B.top), wall: G(B.wall), sea: G(B.sea), table: G(B.table), box: B.box, rim: sculpted(gl, rim(map.w, map.h)) };
    place(gl, this.board.rim, placed(this.M, map.w / 2, map.h / 2, 0, -PI / 2, 0, 0, 1, WHITE, 0.4), 1); this.rug = linear(RUG.color);
    this.field = texture(gl, B.W, B.H, { data: B.field, mips: true }); this.towns3 = [];
    // trees, stones, hills and peaks stand where the game puts them
    let wind; const P = prepare(map), spot = (x, y) => { wind = random((Math.imul(Math.round(x * 64) + 7, 73856093) ^ Math.imul(Math.round(y * 64) + 3, 19349663)) >>> 0); };   // each thing's chances come from where it stands, so changing one place on a map leaves the others alone
    this.fixed = []; this.high = new Map();
    const add = (key, x, y, yaw, s, tint, z = 0) => { const seed = wind(); this.fixed.push({ key, x, y, z, yaw, s, tint, seed, move: /^(pine|tree|bush)/.test(key), m: placed(new Float32Array(16), x, y, z, yaw, 0, 0, s, tint, seed) }); };
    for (const it of P.items) {
      const x = it.x / TILE - MARGIN, y = it.y / TILE - MARGIN, s = it.s; spot(x, y); const r = wind(), t = wind(), yaw = wind() * 6.283, green = [[0.10, 0.21, 0.045], [0.155, 0.26, 0.05], [0.075, 0.175, 0.05]][Math.floor(t * 3)];
      if (it.k === 'pine') add(r < 0.5 ? 'pineA' : 'pineB', x, y, yaw, 0.72 + s * 0.28, [0.045 + t * 0.03, 0.155 + t * 0.05, 0.075]);
      else if (it.k === 'tree') add(r < 0.5 ? 'treeA' : 'treeB', x, y, yaw, 0.68 + s * 0.26, green); else if (it.k === 'bush') add('bush', x, y, yaw, 0.68 + s * 0.26, green);
      else if (it.k === 'rocks') add('stones', x, y, yaw, 0.68 + s * 0.26, WHITE); else if (it.k === 'peak') add(r < 0.5 ? 'peakA' : 'peakB', x, y, yaw, s * 0.95, linear('#b28c5f'));
      else if (it.k === 'hill') { const v = Math.floor(r * 3), a = -PI / 2 + (t - 0.5) * 1.2, k = 0.62 + s * 0.3; add(`hill.${v}`, x, y, a, k, WHITE); this.raise(x, y, a, k, v); } else if (it.k === 'logs') add('logs', x, y, -PI / 2 + 0.5 + (t - 0.5) * 0.5, 0.95, WHITE); else if (it.k === 'ore') add('ore', x, y, yaw, s * 1.05, WHITE);
    }
    for (const f of P.fields.values()) spot(f.x, f.y), add(`field.${f.crop}.${f.dir ? 0 : 1}`, f.x + 0.5, f.y + 0.5, -PI / 2 + (wind() - 0.5) * 0.10, 0.96, WHITE);
    // what was left lying about on the rug round the box
    spot(map.w, map.h); const w = map.w, h = map.h, E = EDGE + 0.6, low = -14.8, pine = [0.62, 0.42, 0.23], lay = (k, x, y, yaw, tint) => add(k, x, y, yaw, 1, tint, low);
    lay('pencil', w * 0.62, h + E + 1.6, 1.40, [0.1, 0.3, 0.2]); lay('reel', w * 0.83, h + E + 1.3, 0.4, pine); lay('cubeA', w * 0.52, h + E + 1.3, 0.5, pine); lay('cubeB', w * 0.485, h + E + 1.0, 0.95, pine); lay('button', w * 0.60, h + E + 0.7, 0.4, [0.55, 0.47, 0.33]);
    lay('cubeB', w + E + 1.6, h * 0.45, 0.3, pine); lay('button', w + E + 1.2, h * 0.52, 1.1, [0.05, 0.09, 0.16]); lay('pencil', -E - 1.6, h * 0.7, 0.1, [0.1, 0.3, 0.2]); lay('reel', w * 0.2, -E - 1.4, 0, pine); lay('cubeA', -E - 1.8, h * 0.3, 0.7, pine);
    // tape holding the cellophane to the box
    for (let x = 3; x < w - 2; x += 11.5) { add('tape', x + wind() * 3, h + EDGE - 0.5, wind() * 0.2 - 0.1, 0.8, [0.72, 0.60, 0.38], -13.2); add('tape', x + wind() * 3, -EDGE + 0.5, wind() * 0.2 - 0.1, 0.8, [0.72, 0.60, 0.38], -13.2); }
  }
  // A photograph of a corner of another, staged board, w by h pixels and `wide` tiles across. Null until its models are made.
  photo(stage, x, y, wide, w, h) {
    this.buffers(); if (!this.store.ready) return null; const real = { ...this };
    if (stage.kept) Object.assign(this, stage.kept); else { this.board = this.field = this.dye = this.wool = null; this.pins = []; this.map = stage.map; this.colorOf = stage.colours; this.build(); }
    Object.assign(this, { cam: { x, y, zoom: 1 }, loose: [], fallenToys: [], waves: [], ghosts: [], mind: new Map(), afloat: null, bare: true, noBlur: true, fade: 1, shake: 0 });
    this.cam.zoom = min(240, this.w / wide * 0.5, this.h / (wide * h / w) * 0.8) / this.ppt; this.render(stage.state, 1, {}, 0);
    const done = [...this.piles.values()].every(p => !p.n || (this.store.have.get(p.key) || [])[p.level]), c = done && document.createElement('canvas'), k = this.W / this.w, pw = wide * this.ppt * k;
    if (done) { c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(this.view, this.W / 2 - pw / 2, this.H / 2 - pw * h / w / 2, pw, pw * h / w, 0, 0, w, h); }
    stage.kept = {}; for (const q of ['map', 'colorOf', 'board', 'rug', 'field', 'dye', 'wool', 'pins', 'towns3', 'fixed', 'high', 'rings3', 'owners', 'terrVer']) stage.kept[q] = this[q];
    Object.assign(this, real); return c;
  }
  strike(stage) {   // the staged board goes back in its drawer
    if (!stage.kept) return; const real = { ...this }; Object.assign(this, stage.kept); this.clearBoard(); Object.assign(this, real); stage.kept = null;
  }
  // hills are flat-topped steps: what stands on one is lifted by as many millimetres
  raise(x, y, yaw, s, v) { const c = cos(yaw), b = sin(yaw), H = { x, y, c, b, s, v }; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = Math.floor(x + i) * 512 + Math.floor(y + j); if (this.high.has(k)) this.high.get(k).push(H); else this.high.set(k, [H]); } }
  rise(x, y) {
    const L = this.high.get(Math.floor(x) * 512 + Math.floor(y)); if (!L) return 0; let top = 0;
    for (const H of L) { const X = (x - H.x) * 40 / H.s, Y = -(y - H.y) * 40 / SE / H.s, px = -H.b * X + H.c * Y, pz = H.c * X + H.b * Y; let n = 0; for (const [a, d, w, h] of HILLS[H.v]) { const u = (px - a) / w, q = (pz - d) / h; if (u * u + q * q < 0.95) n++; else break; } top = max(top, n * STEP * H.s); }
    return top;
  }
  dropWool() { for (const y of this.wool || []) { for (const b of y.geo.bufs) this.gl.deleteBuffer(b); this.gl.deleteVertexArray(y.geo.vao); } this.wool = null; this.pins = []; }
  // wool and pins along each nation's border, and its colour rubbed into the felt
  lay(state) {
    const gl = this.gl, owners = state.regions.map(r => r.owner), same = this.wool && this.owners && this.owners.length === owners.length && owners.every((o, i) => o === this.owners[i]); this.terrVer = state.terrVer; if (same) return;
    this.owners = owners; this.dropWool(); this.wool = []; const tints = owners.map(n => (n > 0 ? linear(NATION_COLORS[this.colorOf[n] ?? 0].base) : null)), D = dyeOf(this.map, owners, tints);
    if (this.dye) gl.deleteTexture(this.dye); this.dye = texture(gl, this.map.w, this.map.h, { data: D });
    for (const n of new Set(owners)) if (n > 0) {
      const loops = borderLines(this.map, owners, n), tint = linear(NATION_COLORS[this.colorOf[n] ?? 0].base), M = yarn(loops, 1 / SE); if (!M.verts) continue;
      this.wool.push({ geo: geometry(gl, [[0, M.pos, 3], [1, M.nor, 3], [2, M.col, 4, gl.UNSIGNED_BYTE, true], [3, M.srf, 4, gl.UNSIGNED_BYTE, true], [4, M.along, 2]], M.idx, false), tint });
      for (const L of loops) { let far = 3; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; far += Math.hypot(b[0] - a[0], b[1] - a[1]); if (far > 4.6) { far = 0; const seed = (i * 0.618) % 1; this.pins.push({ x: a[0], y: a[1], m: placed(new Float32Array(16), a[0], a[1], 0, 0, 0.16, (seed - 0.5) * 0.4, 1, tint, seed) }); } } }
    }
  }
  tintOf(n) { const c = this.colorOf[n] ?? 0; return (this.tints || (this.tints = NATION_COLORS.map(q => linear(q.base))))[c]; }
  // towns are laid out again only when something about them changes; new pieces are set down from above
  townsOf(state) {
    state.regions.forEach((R, i) => {
      const sign = townSign(state, R), t = this.towns3[i]; if (t && t.sign === sign && t.map === this.map) return; const M = this.map.regions[R.id], L = layTown(this.map, state, R, M), old = t && t.map === this.map ? new Set(t.items.map(o => o.key + o.x + o.y)) : null;
      for (const o of L.items) { o.tint = this.tintOf(o.own); o.t0 = old && !old.has(o.key + o.x + o.y) ? this.time : -9; o.m = placed(new Float32Array(16), o.x, o.y, o.z, o.yaw, 0, 0, o.s, o.tint, o.seed); }
      this.towns3[i] = { sign, map: this.map, items: L.items, smoke: L.smoke, x: M.cx, y: M.cy };
    });
  }

  // ------------------------------------------------------------------ picture sizes
  setQuality(q) { this.quality = q; this.Q = QUALITY[q]; this.size = ''; this.shade = null; }
  buffers() {
    const gl = this.gl, Q = this.Q, sharp = this.sharp = this.dpr * min(Q.scale, Math.sqrt(Q.pixels / (this.w * this.h * this.dpr * this.dpr))), W = max(2, Math.round(this.w * sharp)), H = max(2, Math.round(this.h * sharp)), key = `${W}x${H}/${this.quality}`;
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

  // Trees never hide a soldier: those in a squad's way are nudged aside and pushed down into the felt until it has passed.
  makeRoom(state, dt, seen) {
    const near = new Map(), key = (x, y) => Math.floor(x) * 512 + Math.floor(y), f = min(1, dt * 7);
    for (const s of state.soldiers) if (!s.ab && seen(s.x, s.y)) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = key(s.x + i, s.y + j); if (near.has(k)) near.get(k).push(s); else near.set(k, [s]); }
    for (const t of this.fixed) {
      if (!t.move || !seen(t.x, t.y)) continue; const men = near.get(key(t.x, t.y)); if (!men && !t.low && !t.dx && !t.dy) continue;
      let ax = 0, ay = 0, low = 0; for (const s of men || []) { const dx = t.x - s.x, dy = t.y + 0.15 - s.y, d = sqrt(dx * dx + dy * dy), k = max(0, 1 - d / 0.95); if (k > 0) { ax += dx / (d + 0.05) * k; ay += dy / (d + 0.05) * k; low = max(low, k); } }
      const L = sqrt(ax * ax + ay * ay), m = L > 1e-4 ? 0.26 * min(1, L) / L : 0; low = min(1, low * 1.9);
      t.dx = (t.dx || 0) + (ax * m - (t.dx || 0)) * f; t.dy = (t.dy || 0) + (ay * m - (t.dy || 0)) * f; t.low = (t.low || 0) + (low - (t.low || 0)) * f; if (!men && t.low < 0.004) t.low = t.dx = t.dy = 0;
      placed(t.m, t.x + t.dx, t.y + t.dy, t.z, t.yaw, 0, 0, t.s * (1 - 0.52 * t.low), t.tint, t.seed);
    }
  }

  effects(state, events) { happen(this, state, events); }

  // ------------------------------------------------------------------ one picture
  pile(key) { let p = this.piles.get(key); if (!p) this.piles.set(key, p = new Pile(key)); return p; }
  put(key, x, y, z, yaw, pitch, roll, s, tint, seed, wheel, turret, kick) { this.pile(key).add(placed(this.M, x, y, z, yaw, pitch, roll, s, tint, seed), wheel, turret, kick); }

  // everything that stands on the board, sorted into piles
  gather(state, alpha, ui, dt, seen) {
    for (const p of this.piles.values()) p.n = 0; const T = this.time, near = this.ppt >= 20;
    this.makeRoom(state, dt, seen); for (const f of this.fixed) if (seen(f.x, f.y)) this.pile(f.key).add(f.m);
    for (const p of this.pins) if (seen(p.x, p.y)) this.pile('pin').add(p.m);
    for (const t of this.towns3) {
      if (!seen(t.x, t.y, 3)) continue;
      for (const o of t.items) {
        const age = T - o.t0; if (age < 0.9) { const u = age / 0.5, drop = u < 1 ? (1 - u * u) * 95 : abs(sin((u - 1) * 5)) * 7 * (1.8 - u); placed(o.m, o.x, o.y, o.z + max(0, drop), o.yaw, 0, u < 1 ? 0 : sin(u * 14) * 0.05 * (1.8 - u), o.s, o.tint, o.seed); } else if (!o.set) { o.set = true; placed(o.m, o.x, o.y, o.z, o.yaw, 0, 0, o.s, o.tint, o.seed); }
        this.pile(o.key).add(o.m);
      }
      if (near) for (const q of t.smoke) for (let k = 0; k < 3; k++) { const a = q.on, s = a.s, c = cos(a.yaw), b = sin(a.yaw), lx = q.at[0] * s + 2.4 * k + sin(T * 0.8 + k * 1.3 + t.x) * (0.5 + k), lz = q.at[2] * s; this.put('cotton', a.x + (-b * lx + c * lz) * MM, a.y - (c * lx + b * lz) * MM * SE, q.at[1] * s + k * 6.5 - 5, k * 2 + t.x, 0, 0, 0.30 + k * 0.13, [0.62, 0.59, 0.55], 0.3 * k); }
    }
    fly(this, dt); for (const p of this.loose) if (seen(p.x, p.y)) this.put(p.k, p.x, p.y, p.z, p.yaw, p.pitch || 0, 0, p.size ?? p.s, p.tint, p.seed);
    shots(this, state, alpha, seen);
    this.live = state._byId; const rings = [];
    for (const sq of state.squads) {
      if (sq.air) continue; const tint = this.tintOf(sq.n), sel = ui.selected && ui.selected.has(sq.id), N = state.nations && state.nations[sq.n], age = N ? N.age : 0, role = sq.role, keys = this.castOf(role, age), kind = isBuilt(role, age) ? 2 : role === 'shock' ? 1 : 0, dazed = kind < 2 && shaken(state, sq) ? 0.13 : 0; sq._age = age;
      for (const s of sq._m) {
        if (s.ab || sq.ship) continue; const x = s.px + (s.x - s.px) * alpha, y = s.py + (s.y - s.py) * alpha; if (!seen(x, y)) continue;
        const p = pose(this, s, sq, x, y, dt, kind), lift = this.rise(x, y); p.z = p.z === undefined ? lift : p.z + (lift - p.z) * min(1, dt * 12); p.key = keys[s.id % 3];
        const roll = p.out + dazed * sin(T * 8 + s.id * 1.7), tip = kind === 2 ? p.pitch : p.lean, worn = min(3, Math.floor((1 - s.hp / s.mhp) * 4)); this.put(p.key, x, y, p.z + p.up + abs(sin(tip)) * (kind ? 19 : 9) + abs(sin(roll)) * (kind ? 11 : 10.5), p.yaw, tip, roll, 1, tint, worn + (s.id * 0.3719) % 1 * 0.99, p.wheel, p.turret, p.kick); if (sel) rings.push([x, y, p.yaw, role === 'line' || role === 'ranged' ? 1 : role === 'shock' ? 1.6 : 2.1]);
      }
    }
    fleet(this, state, alpha, dt, seen, ui.selected, rings); sky(this, state, alpha, dt, seen, ui.selected, rings); drawFallen(this, seen); for (const v of this.waves) { const u = (T - v.t0) / 0.9; if (u < 0.88) rings.push([v.x, v.y, 0, (0.8 + 5.4 * (1 - (1 - u) ** 2)) * v.big, v.tint.map(c => c * 1.5), undefined, 0, 0.9 * (1 - u) ** 1.5]); }
    if (this.mind.size > state.soldiers.length * 2 + 64) for (const [id, m] of this.mind) if (T - m.t > 5) this.mind.delete(id);
    return rings;
  }
  castOf(role, age) { const c = this.casts || (this.casts = {}), k = role + age; return c[k] || (c[k] = [0, 1, 2].map(p => (isBuilt(role, age) ? `car.${role}.${age}` : `man.${role}.${age}.${p}`))); }
  // Which copy of each model to draw. The whole picture has a budget of triangles: the heaviest piles give way first.
  choose(fine) {
    const S = this.store, list = []; let sum = 0;
    for (const p of this.piles.values()) if (p.n) { const r = recipe(p.key); p.last = r.levels - (fine < 0.45 ? 1 : 2); p.level = min(p.last, levelFor(p.key, p.kind, fine)); p.tris = this.weigh(p, p.level); sum += p.tris; list.push(p); }
    for (let guard = 0; sum > this.Q.budget && guard < 200; guard++) { let big = null; for (const p of list) if (p.level < p.last && (!big || p.tris > big.tris)) big = p; if (!big) break; big.level++; sum -= big.tris; big.tris = this.weigh(big, big.level); sum += big.tris; }
    const draws = [], cast = [], gl = this.gl; list.sort((a, b) => (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0));
    for (const p of list) {
      const geo = S.get(p.key, p.level); if (!geo) continue; place(gl, geo, p.data, p.n); draws.push([p.kind, geo]);
      if (SHEER.has(p.key)) continue; const shape = p.level < p.last ? S.get(p.key, p.level + 1) : geo; if (shape !== geo) place(gl, shape, p.data, p.n); cast.push(shape);
      for (const [n0, q] of (geo.parts || []).entries()) {   // sails, wheels and turrets turn on their own
        const d = this.data && this.data.length >= p.n * 16 ? this.data : (this.data = new Float32Array(p.n * 32)), t = p.turns, at = [...q.at];
        for (let i = 0; i < p.n; i++) {
          let yaw = 0, pitch = 0, roll = 0; const kick = t[i * 3 + 2]; at[1] = q.at[1]; at[2] = q.at[2]; at[0] = q.at[0];
          if (q.kind === 'sails') { const a = this.time * 0.7; if (q.axis === 'x') pitch = a; else roll = a + p.data[i * 16 + 15] * 6; } else if (q.kind === 'wheel') pitch = t[i * 3] / q.r; else if (q.kind === 'turret') { yaw = t[i * 3 + 1]; if (q.aft) yaw += PI * Math.exp(-6 * abs(yaw)); at[0] -= sin(yaw) * kick * 2.2; at[2] -= cos(yaw) * kick * 2.2; } else if (q.kind === 'spin') yaw = this.time * 1.6; else if (q.kind === 'prop') roll = t[i * 3]; else if (q.kind === 'gun') { at[1] -= kick * 0.9; at[2] -= kick * 5; } else if (q.kind === 'arm') pitch = -1.15 + min(1, kick) * 1.5;
          if ((q.kind === 'turret' && t[i * 3 + 1] > 90) || (kick > 8 && q.kind === 'wheel' && n0 < 2)) { d.fill(0, i * 16, i * 16 + 16); continue; }
          hung(d.subarray(i * 16, i * 16 + 16), p.data.subarray(i * 16, i * 16 + 16), at, yaw, pitch, roll);
        }
        place(gl, q.geo, d, p.n); draws.push([p.kind, q.geo]); cast.push(q.geo);
      }
    }
    return [draws, cast];
  }
  weigh(p, level) { return this.heft(p, level) + (SHEER.has(p.key) ? 0 : this.heft(p, min(p.last, level + 1))); }   // drawn once for the picture and once for its shadow
  heft(p, level) { const S = this.store.have.get(p.key); if (!S) return 0; for (let d = 0; d < 5; d++) { if (S[level + d]) return S[level + d].count / 3 * p.n * 3 ** d; if (S[level - d]) return S[level - d].count / 3 * p.n / 3 ** d; } return 0; }

  render(state, alpha, ui, dt) {
    const gl = this.gl; this.time += dt; this.fx.update(dt); if (!this.map || this.lost) return;
    this.store.tend(this.time); this.keepUp(); this.buffers(); this.foresee(state);
    if (!this.store.ready) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0.05, 0.035, 0.03, 1); gl.clear(gl.COLOR_BUFFER_BIT); this.banners = []; this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, this.canvas.width, this.canvas.height); return; }
    if (state.regions && this.terrVer !== state.terrVer) this.lay(state); if (state.regions) this.townsOf(state); this.fade = min(1, this.fade + max(dt, 0.016) * 1.8);
    let jx = 0, jy = 0; if (this.shake > 0) { if (this.shakeOn !== false) { jx = (Math.random() - 0.5) * this.shake; jy = (Math.random() - 0.5) * this.shake; } this.shake = max(0, this.shake - dt * 20); }
    const ppt = this.ppt, Q = this.Q, X = this.store.surf, vw = this.w / ppt, vh = this.h / ppt, cx = this.cam.x - jx / ppt, cy = this.cam.y - jy / ppt;
    const far = max(vw, vh) * 3.2, range = 1 / (vh * 1.6 / SE + 8);
    const cam = [cx, cy, 2 / vw, 2 / vh], lens = [SE, CE, 1 / far, range];
    // shadow box: everything in view and what can throw a shadow into it
    const pts = []; for (const x of [cx - vw / 2 - 1.5, cx + vw / 2 + 1.5]) for (const y of [-(cy - vh / 2 - 1) / SE + 1.5, -(cy + vh / 2 + 1.5) / SE - 1.5]) for (const z of [-0.4, 1.8]) pts.push([x, y, z]);
    const span = A => { const v = pts.map(p => dot(p, A)); return [min(...v), max(...v)]; }, [x0, x1] = span(SUNX), [y0, y1] = span(SUNY), [z0, z1] = span(SUN), E = max(x1 - x0, y1 - y0) * 1.02, tx = E / Q.shadow, mx = Math.round((x0 + x1) / 2 / tx) * tx, my = Math.round((y0 + y1) / 2 / tx) * tx, D = z1 - z0 + 1;
    const col = (i, A, k, c) => [A[0] * k, A[1] * k, A[2] * k, c][i], shade = new Float32Array(16);
    for (let i = 0; i < 4; i++) { shade[i * 4] = col(i, SUNX, 1 / E, 0.5 - mx / E); shade[i * 4 + 1] = col(i, SUNY, 1 / E, 0.5 - my / E); shade[i * 4 + 2] = col(i, SUN, -1 / D, (z1 + 0.5) / D); shade[i * 4 + 3] = i === 3 ? 1 : 0; }

    const wx0 = cx - vw / 2 - 1.5, wx1 = cx + vw / 2 + 1.5, wy0 = cy - vh / 2 - 1.5, wy1 = cy + vh / 2 + 2.4, seen = (x, y, r = 0) => x > wx0 - r && x < wx1 + r && y > wy0 - r && y < wy1 + r;
    this.wx0 = wx0; this.wx1 = wx1; this.wy0 = wy0; this.wy1 = wy1;
    const rings = this.gather(state, alpha, ui, dt, seen), [draws, cast] = this.choose(ppt * this.sharp / 40);
    let n = 0; if (rings.length) { const d = new Float32Array(rings.length * 16); for (const [x, y, a, k = 1, c = [1.5, 1.45, 1.3], z, slim, thin = 1] of rings) { placed(this.M, x, y, z ?? this.rise(x, y), a, 0, 0, k, c, thin); if (slim) for (const i of [0, 4, 8]) this.M[i] *= slim; d.set(this.M, 16 * n++); } place(gl, this.ring, d, n); draws.push(['RING', this.ring]); }
    draws.push(['KIT', this.board.rim]); cast.push(this.board.rim); const wool = this.wool || [];

    // shadows
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shade); gl.viewport(0, 0, Q.shadow, Q.shadow); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    const plain = (tint = WHITE, seed = 0) => { gl.vertexAttrib4f(8, 1, 0, 0, 0); gl.vertexAttrib4f(9, 0, 1, 0, 0); gl.vertexAttrib4f(10, 0, 0, 1, 0); gl.vertexAttrib4f(11, ...tint, seed); };
    let S = this.prog.shadeObj; gl.useProgram(S.p); uniforms(gl, S, { uShade: shade }); this.tris = 0; for (const geo of cast) this.tris += draw(gl, geo); plain(); for (const y of wool) draw(gl, y.geo);
    S = this.prog.shadeGround; gl.useProgram(S.p); uniforms(gl, S, { uShade: shade, uLens: lens }); draw(gl, this.board.land); draw(gl, this.board.wall);
    gl.disable(gl.POLYGON_OFFSET_FILL);

    // the scene
    const T = this.T, F = this.F; gl.bindFramebuffer(gl.FRAMEBUFFER, F.many || F.main); gl.viewport(0, 0, this.W, this.H); gl.clearColor(0.05, 0.035, 0.025, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const common = { uCam: cam, uLens: lens, uSun: SUN, uSunX: SUNX, uSunY: SUNY, uShade: shade, uShadow: [0, this.shadeTex], uShadowDepth: [1, this.shadeTex], uShadeSize: [1 / Q.shadow, LIGHT / E, D, Q.taps], uWear: [2, X.wear], uFelt: [3, X.felt], uSand: [4, X.sand], uFilm: [5, X.film], uCard: [6, X.card], uField: [7, this.field], uFieldBox: this.board.box, uDye: [8, this.dye || this.white], uDyeBox: [1 / this.map.w, 1 / this.map.h, this.dye ? 1 : 0], uRug: this.rug, uTime: this.time };
    const use = k => { const p = this.prog[k]; gl.useProgram(p.p); uniforms(gl, p, common); return p; }; gl.bindSampler(0, this.compare);
    let last = ''; for (const [kind, geo] of draws) { if (kind !== last) { use(kind); last = kind; } this.tris += draw(gl, geo); }
    if (wool.length) use('YARN'); for (const y of wool) { plain(y.tint, 0.3); this.tris += draw(gl, y.geo); }
    for (const [k, g] of [['LAND', 'land'], ['WALL', 'wall'], ['SEA', 'sea'], ['TABLE', 'table']]) { use(k); this.tris += draw(gl, this.board[g]); }
    gl.bindSampler(0, null); gl.disable(gl.DEPTH_TEST);
    if (F.many) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, F.many); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F.main); gl.blitFramebuffer(0, 0, this.W, this.H, 0, 0, this.W, this.H, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); }

    // the lens
    gl.bindVertexArray(this.empty);
    const pass = (k, to, ww, hh, vals) => { const p = this.prog[k]; gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, ww, hh); gl.useProgram(p.p); uniforms(gl, p, vals); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const hw = this.W >> 1, hh = this.H >> 1, px = this.sharp;
    if (Q.ao) { pass('ao', F.aoA, hw, hh, { uDepth: [0, T.depth], uCam: cam, uLens: lens, uPixel: [1 / hw, 1 / hh] }); for (const [a, b, s] of [['aoA', 'aoB', [1 / hw, 0]], ['aoB', 'aoA', [0, 1 / hh]]]) pass('aoBlur', F[b], hw, hh, { uSrc: [0, T[a]], uDepth: [1, T.depth], uStep: s, uLens: lens }); }
    // tilt-shift: a sharp band across the middle, softer towards the top and bottom
    const half = vh / 2 * CE / SE, most = this.noBlur || !Q.blur ? 0 : min(4.8, 0.9 + ppt * 0.09) * px, band = max(half * 0.60, this.ppt > 95 ? 0.95 : 1.5);   // never so narrow that a figure in the middle goes soft
    pass('focus', F.focus, this.W, this.H, { uSrc: [0, T.color], uDepth: [1, T.depth], uAo: [2, Q.ao ? T.aoA : this.white], uLens: lens, uFocus: [0.42, band, most / max(half - band, 1) * 0.95, most] });
    pass('blur', F.sharp, this.W, this.H, { uSrc: [0, T.focus], uPixel: [1 / this.W, 1 / this.H], uMost: most, uTaps: Q.blur });
    if (most) pass('fill', F.focus, this.W, this.H, { uSrc: [0, T.sharp], uPixel: [1 / this.W, 1 / this.H] }); const done = most ? T.focus : T.sharp;
    pass('blur', F.glow, hw, hh, { uSrc: [0, done], uPixel: [1 / this.W, 1 / this.H], uMost: 0, uTaps: 0 }); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.glow); gl.generateMipmap(gl.TEXTURE_2D);
    pass('print', null, this.W, this.H, { uSrc: [0, done], uGlow: [1, T.glow], uSize: [this.W, this.H], uTime: this.time, uGrain: 0.026, uFade: this.fade });
    gl.bindVertexArray(null);
    if (!this.bare) this.marks(state, alpha, ui, jx, jy);
  }

  // Flags, place names, order marks and the selection box: drawn over the picture, always sharp.
  marks(state, alpha, ui, jx = 0, jy = 0) {
    const g = this.g; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, this.w, this.h); g.globalAlpha = 1; g.translate(jx, jy);
    reach(g, this, state, ui); ways(g, this, state, alpha, ui); threads(g, this); strips(g, this, state); this.fx.draw(g, { ppt: this.ppt, w: this.w, h: this.h, toScreen: (x, y) => this.toScreen(x, y) }, this.fx.air, this.sprites);
    flags(g, this, state, alpha, ui); planeMarks(g, this, state, alpha, ui); blockades(g, this, state); stops(g, this, state, true); labels(g, this, state, ui); marker(g, this, ui); beacon(g, this, ui); box(g, ui);
  }
  tallOf(state, sq) { return tallShip(state, sq); }
}

// The wooden box the war is fought in: four planks with brass corners, in the wood picked in Settings.
function rim(w, h) {
  const k = new Kit(0), X = (w / 2 + EDGE) * 40, Z = (h / 2 + EDGE) / SE * 40, t = 20, y = -15, H = 23, P = CHEST.rim === '#d4493e' ? painted(CHEST.rim) : wood(CHEST.rim, { rough: 0.42 }), brass = metal(CHEST.brass, { rough: 0.3 });
  for (const s of [-1, 1]) { k.box([0, y, s * (Z + t / 2)], [2 * X + 2 * t, H, t], P, { bevel: 1.6 }); k.box([s * (X + t / 2), y, 0], [t, H, 2 * Z], P, { bevel: 1.6 }); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * (X + t / 2), z = sz * (Z + t / 2); k.box([x - sx * 14, y + H - 0.4, z], [50, 1.6, t + 2], brass, { bevel: 0.5 }).box([x, y + H - 0.4, z - sz * 23], [t + 2, 1.6, 34], brass, { bevel: 0.5 }).box([x + sx * (t / 2 + 0.3), y + 2, z - sz * 12], [1.4, H - 1, 46], brass, { bevel: 0.4 }).box([x - sx * 12, y + 2, z + sz * (t / 2 + 0.3)], [46, H - 1, 1.4], brass, { bevel: 0.4 }); for (const [a, b] of [[0, 0], [-sx * 30, 0], [0, -sz * 32]]) k.screw([x + a, y + H + 1.2, z + b], [0, 1, 0], 2.6, brass); }
  return k.done();
}
