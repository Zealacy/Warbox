// Draws the battle as a photographed tabletop of real toys. It keeps the game's own camera, so every click, label and
// order lands where it does in the flat drawing; only the picture under them is new.
import { Renderer } from '../render/renderer.js';
import { MARGIN, TILE, prepare } from '../render/terrain.js';
import { paintMap } from '../render/thumb.js';
import { Particles } from '../render/particles.js';
import { CHEST, RUG } from '../render/palette.js';
import { NATION_COLORS } from '../config.js';
import { built, draw, finishProgram, geometry, place, sculpted, startProgram, target, texture, uniforms } from './gl.js';
import { AO_BLUR_FS, AO_FS, BLUR_FS, FILL_FS, FOCUS_FS, GROUND_FS, GROUND_VS, OBJECT_FS, OBJECT_VS, PRINT_FS, SCREEN_VS, SHADOW_FS } from './shaders.js';
import { buildGround, dyeOf } from './ground.js';
import { borderLines, random, yarn } from './scenery.js';
import { Kit, metal, wood, painted } from './kit.js';
import { GRAIN, recipe } from './recipes.js';
import { Store } from './store.js';
import { layTown, townSign } from './towns.js';
import { PRESETS, SLOWER, pick } from './presets.js';
import { arriving, lagOf, leaving, painted as repainted, parcelAt, restage, rulerAt, turnAt, turned } from './hands.js';
import { FALL, GAP, HIGH, STAGE, TICKS, staged } from './pieces.js';
import { lying, pinsOf, restring, settles, spread } from './wool.js';
import { PARCEL } from './props.js';
import { BOX, boxAt, toyAt } from './packing.js';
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
// Where the light comes from, its own two axes, and how wide it looks from the table: a window, or the lamp of Showcase, lower and smaller.
const light = (at, wide) => { const SUN = norm(at), SUNX = norm(cross([0, 0, 1], SUN)); return { SUN, SUNX, SUNY: cross(SUN, SUNX), wide }; };
const WINDOW = light([-0.60, 0.30, 0.74], 0.14), LAMP = light([-0.66, 0.36, 0.62], 0.10);
export const linear = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => (v / 255) ** 2.2); };
const NOWHERE = -1000;                      // pins that were always there
const WHITE = [1, 1, 1], EDGE = 2.6;        // the sea reaches this far past the map (tiles)

const SHEER = new Set(['bit.flash', 'bit.blast', 'bit.flame', 'bit.crown', 'bit.drop']);   // clear plastic: light goes through

// How many screen pixels a millimetre takes before a model needs its finer copies
const levelFor = (key, kind, fine) => {
  if (fine < 0.3) return 99;
  if (key.startsWith('man')) { const l = GRAIN.findIndex(g => g * fine > 0.95); return l < 0 ? GRAIN.length - 1 : l; }
  if (kind === 'KIT') return fine > 2.4 ? 0 : fine > 0.95 ? 1 : 2; return fine > 1.5 ? 0 : fine > 0.85 ? 1 : fine > 0.42 ? 2 : 3;
};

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
    this.mind = new Map(); this.fallenToys = []; this.loose = []; this.waves = []; this.ghosts = []; this.piles = new Map(); this.towns3 = []; this.M = new Float32Array(16); this.N = new Float32Array(16); this.fade = 0; this.sounds = []; this.clear();
    this.sets = new Map(); this.prog = null; this.next = null; this.sounds = []; this.lights = [];
    this.empty = gl.createVertexArray(); this.white = texture(gl, 1, 1, { data: new Uint8Array([255, 255, 255, 255]) }); this.store = new Store(gl);
    const cmp = this.compare = gl.createSampler(); for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.samplerParameteri(cmp, k, v);
    const ring = 40, pos = [], nor = [], idx = []; for (let k = 0; k < ring; k++) { const a = k / ring * 2 * PI; for (const r of [12.9, 15.3]) { pos.push(cos(a) * r, 0.5, sin(a) * r * 0.88); nor.push(0, 1, 0); } const b = k * 2, c = (k + 1) % ring * 2; idx.push(b, b + 1, c, c, b + 1, c + 1); }
    const n = pos.length / 3; this.ring = sculpted(gl, { pos: new Float32Array(pos), nor: new Float32Array(nor), col: new Uint8Array(n * 4), srf: new Uint8Array(n * 4), idx: new Uint16Array(idx) });
  }
  // The shaders of one look, all started at once; the browser works on them side by side while the board goes on as it is.
  shaders(look) {
    let S = this.sets.get(look); if (S) return S; const gl = this.gl, more = look ? `\n#define ${look}` : ''; this.sets.set(look, S = { prog: {}, todo: [] }); const P = (k, v, f, d = '') => S.todo.push([k, startProgram(gl, k, v, f, d + more)]);
    for (const k of ['PLASTIC', 'THING', 'WOOD', 'BRUSH', 'FOAM', 'COTTON', 'PAPER', 'YARN', 'RING', 'KIT']) P(k, OBJECT_VS, OBJECT_FS, `#define ${k}`); for (const k of ['LAND', 'WALL', 'SEA', 'TABLE']) P(k, GROUND_VS, GROUND_FS, `#define ${k}`);
    P('shadeObj', OBJECT_VS, SHADOW_FS, '#define SHADOW'); P('shadeYarn', OBJECT_VS, SHADOW_FS, '#define SHADOW\n#define YARN'); P('shadeGround', GROUND_VS, SHADOW_FS, '#define SHADOW');
    for (const [k, f] of [['ao', AO_FS], ['aoBlur', AO_BLUR_FS], ['focus', FOCUS_FS], ['blur', BLUR_FS], ['fill', FILL_FS], ['print', PRINT_FS]]) if (look !== 'LITE' || k === 'print') P(k, SCREEN_VS, f); return S;
  }
  // changes to the preset picked last once its shaders are ready; now: wait for them
  settleQuality(now = false) {
    const q = this.next; if (!q) return true; const S = this.shaders(PRESETS[q].look || ''); while (S.todo.length && (now || built(this.gl, S.todo[0][1]))) { const [k, p] = S.todo.shift(); S.prog[k] = finishProgram(this.gl, p); } if (S.todo.length) return false;
    this.next = null; this.quality = q; this.Q = PRESETS[q]; this.prog = S.prog; this.size = ''; this.shade = null; this.lights.length = 0; if (this.watch) this.watch.since = max(this.watch.since, performance.now() + 700); return true;
  }
  // nothing in the players' hands: no wool being laid, no toys on their way
  clear() { this.strung = new Map(); this.wool = null; this.loosed = []; this.pins = []; this.dyeing = null; this.dyeNow = null; this.ages = []; this.turns = new Map(); this.packs = []; this.packed = new Set(); }
  // a new match, or a new choice in Settings
  begin(graphics) {
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const auto = graphics === 'auto', q = auto ? this.found || (this.found = this.guess()) : graphics; this.setQuality(q);
    this.auto = auto; this.watch = null; this.hopeless = false;
    this.fx = new Particles(); this.banners = []; this.pad = { l: 0, r: 0, t: 0, b: 0 }; this.bannerShape = 'swallow'; this.bannerOwner = -1; this.shake = 0; this.resize();
  }
  // Automatic quality: a first guess from the kind of machine, then lower if the pictures come too slowly
  guess() {
    return pick(this.chip, { touch: matchMedia('(pointer: coarse)').matches, small: min(screen.width, screen.height) < 600 });
  }
  keepUp() {
    const now = performance.now(), W = this.watch || (this.watch = { gaps: [], at: now, last: now, since: now + 4000, slow: 0, before: 0, done: false }), gap = now - W.last; W.last = now;
    if (W.done || !this.auto || document.hidden || this.bare || this.next) { W.gaps.length = 0; W.at = now; return; }
    if (!this.store.ready || now < W.since || (this.store.busy > 1 && now < W.since + 6000)) { W.gaps.length = 0; W.at = now; return; }   // models still being made
    W.gaps.push(gap); if (now - W.at < 2500 || W.gaps.length < 5) return;
    const mid = W.gaps.sort((a, b) => a - b)[W.gaps.length >> 1]; W.gaps.length = 0; W.at = now;
    if (W.before) {   // did the last step help? If not, something else is slow: put it back and leave it
      const helped = mid < W.before * 0.88; if (!helped && mid < 90) { this.found = W.from; this.setQuality(W.from); W.done = true; return; } W.before = 0;
    }
    W.slow = mid > 27 ? W.slow + 1 : 0; if (W.slow < 2) return; W.slow = 0;
    const next = SLOWER[this.quality]; if (next) { W.before = mid; W.from = this.quality; this.found = next; this.setQuality(next); } else if (mid > 100) this.hopeless = true; else W.done = true;
  }
  // While the workers are idle, make what each nation will need in its next age, so nobody waits for a model
  foresee(state) {
    const S = this.store; if (!state.nations || S.wants.size || S.busy || this.time < (this.foresaw || 0)) return; this.foresaw = this.time + 0.2; let n = 0;
    for (const N of state.nations) if (N && !N.dead) for (const age of [N.age, Math.min(3, N.age + 1)]) {
      const keys = []; for (const role of ['line', 'ranged', 'shock', 'siege']) keys.push(...this.castOf(role, age)); for (const v of [0, 1, 2]) keys.push(`house.${age}.${v}`); keys.push(`keep.${age}`); if (age === N.age || N.ageUp) for (const R of state.regions) if (R.owner === N.id) { keys.push(`plaza.${age}.${R.level}`); for (const b of R.buildings) keys.push(`${b}.${age}`); }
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
    this.map = map; this.colorOf = colorOf; this.small = null; this.owners = null; this.terrVer = -1; this.ghosts = []; this.afloat = null; this.mind.clear(); this.planes = new Map(); this.wrecks = []; this.downed = []; this.strings = []; this.loose.length = this.fallenToys.length = this.waves.length = this.sounds.length = 0; this.shake = 0;
    this.build(); this.ages = []; this.turns = new Map(); this.packs = []; this.packed = new Set(); this.fitCamera();
  }
  // a changed version of the map (the map maker)
  changeMap(map, state, colorOf) { this.map = map; this.colorOf = colorOf; this.small = null; this.terrVer = -1; this.build(); }
  clearBoard() {
    const gl = this.gl; if (this.board) { for (const k of ['land', 'wall', 'sea', 'table', 'rim']) { const g = this.board[k]; for (const b of g.bufs) gl.deleteBuffer(b); gl.deleteVertexArray(g.vao); } gl.deleteTexture(this.field); gl.deleteTexture(this.dye); } this.dropWool(); this.dye = this.dyeing = this.dyeNow = null;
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
    this.settleQuality(!this.prog && this.store.ready); this.buffers(); if (!this.store.ready || !this.prog) return null; const real = { ...this };
    if (stage.kept) Object.assign(this, stage.kept); else { this.board = this.field = this.dye = null; this.clear(); this.map = stage.map; this.colorOf = stage.colours; this.build(); }
    Object.assign(this, { cam: { x, y, zoom: 1 }, loose: [], fallenToys: [], waves: [], ghosts: [], lights: [], mind: new Map(), afloat: null, sounds: [], bare: true, noBlur: true, fade: 1, shake: 0 });
    this.cam.zoom = min(240, this.w / wide * 0.5, this.h / (wide * h / w) * 0.8) / this.ppt; this.render(stage.state, 1, {}, 0);
    const done = [...this.piles.values()].every(p => !p.n || (this.store.have.get(p.key) || [])[p.level]), c = done && document.createElement('canvas'), k = this.W / this.w, pw = wide * this.ppt * k;
    if (done) { c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(this.view, this.W / 2 - pw / 2, this.H / 2 - pw * h / w / 2, pw, pw * h / w, 0, 0, w, h); }
    stage.kept = {}; for (const q of ['map', 'colorOf', 'board', 'rug', 'field', 'dye', 'dyeNow', 'dyeing', 'wool', 'loosed', 'strung', 'ages', 'turns', 'packs', 'packed', 'pins', 'towns3', 'fixed', 'high', 'rings3', 'owners', 'terrVer']) stage.kept[q] = this[q];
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
  scrap(geo) { for (const b of geo.bufs) this.gl.deleteBuffer(b); this.gl.deleteVertexArray(geo.vao); }
  dropWool() { for (const y of this.strung.values()) if (y.geo) this.scrap(y.geo); for (const y of this.loosed) this.scrap(y.geo); this.strung = new Map(); this.wool = null; this.loosed = []; this.pins = []; }
  // Wool and pins along each nation's border, and its colour rubbed into the felt. When a town changes hands only what
  // moved is picked up and laid again (see wool.js).
  lay(state) {
    const gl = this.gl, T = this.time, owners = state.regions.map(r => r.owner), was = this.owners; this.terrVer = state.terrVer; const first = !this.wool || !was || was.length !== owners.length, still = first || this.calm || this.bare;
    const moved = first ? [] : owners.map((o, i) => (o !== was[i] ? i : -1)).filter(i => i >= 0); if (!first && !moved.length) return;
    const linearOf = n => linear(NATION_COLORS[this.colorOf[n] ?? 0].base), D = dyeOf(this.map, owners, owners.map(n => (n > 0 ? linearOf(n) : null))), towns = moved.map(i => this.map.regions[i]); this.owners = owners;
    if (still || !this.dyeNow) { if (this.dye) gl.deleteTexture(this.dye); this.dyeing = null; this.dyeNow = D; this.dye = texture(gl, this.map.w, this.map.h, { data: D }); } else this.dyeing = spread(this.dyeNow, D, this.map.w, towns, T + 0.9, new Uint8Array(D.length));
    const touched = first ? new Set(owners) : new Set(moved.flatMap(i => [owners[i], was[i]]));
    for (const n of touched) if (n > 0) {
      const old = still ? null : this.strung.get(n), W = restring(old ? old.line : still ? null : { lines: [], up: [] }, borderLines(this.map, owners, n), T, towns.find(M => owners[M.id] === n || was[M.id] === n)), tint = linearOf(n);
      const spin = (list, open) => { const M = yarn(list.map(l => l.pts), 1 / SE, undefined, undefined, list.map(l => l.at), open); return M.verts ? geometry(gl, [[0, M.pos, 3], [1, M.nor, 3], [2, M.col, 4, gl.UNSIGNED_BYTE, true], [3, M.srf, 4, gl.UNSIGNED_BYTE, true], [4, M.along, 3]], M.idx, false) : null; };
      const had = this.strung.get(n); if (had && had.geo) this.scrap(had.geo); const until = lying(W) ? 0 : settles(W) + 0.2; if (W.up.length) this.loosed.push({ geo: spin(W.up, true), tint, until });
      this.strung.set(n, { line: W, geo: W.lines.length ? spin(W.lines, false) : null, tint, until });
      const pins = this.pins.filter(p => p.n === n), next = pinsOf(still ? [] : pins, W, T); this.pins = this.pins.filter(p => p.n !== n);
      for (const p of next) { if (!p.m) { p.n = n; p.tint = tint; p.m = placed(new Float32Array(16), p.x, p.y, 0, 0, 0.16, (p.seed - 0.5) * 0.4, 1, tint, p.seed); } this.pins.push(p); }
    }
    this.wool = [...this.strung.values()].filter(y => y.geo);
  }
  // once a picture: the colour creeping through the felt, and wool that has been picked up
  settle() {
    const T = this.time, gl = this.gl; for (const y of this.loosed) if (T > y.until) this.scrap(y.geo); this.loosed = this.loosed.filter(y => T <= y.until);
    if (this.dyeing) { const done = this.dyeing.at(T); this.dyeNow = this.dyeing.now; gl.bindTexture(gl.TEXTURE_2D, this.dye); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.map.w, this.map.h, gl.RGBA, gl.UNSIGNED_BYTE, this.dyeNow); if (done) this.dyeing = null; }
  }
  tintOf(n) { const c = this.colorOf[n] ?? 0; return (this.tints || (this.tints = NATION_COLORS.map(q => linear(q.base))))[c]; }
  // Towns are laid out again only when something about them changes; hands do the rest (see hands.js).
  townsOf(state) {
    for (const N of state.nations || []) if (N) {
      const was = this.ages[N.id]; this.ages[N.id] = N.age; if (was === undefined || was === N.age || this.calm || this.bare || !N.alive) continue;
      const M = this.map.regions[N.capital] || { cx: this.map.w / 2, cy: this.map.h / 2 }; this.turns.set(N.id, { from: was, to: N.age, t0: this.time, x: M.cx, y: M.cy });
    }
    for (const [n, q] of this.turns) if (turned(q, this.time)) this.turns.delete(n);
    state.regions.forEach((R, i) => {
      const sign = townSign(state, R), t = this.towns3[i], here = t && t.map === this.map; if (here && t.sign === sign) return; const M = this.map.regions[R.id], L = layTown(this.map, state, R, M), turn = this.turns.get(R.owner);
      const now = this.towns3[i] = restage(here ? t : null, { sign, map: this.map, owner: R.owner, age: R.owner > 0 && state.nations[R.owner] ? state.nations[R.owner].age : 0, items: L.items, smoke: L.smoke, x: M.cx, y: M.cy }, this.time, { calm: this.calm || this.bare, lag: turn ? lagOf(turn, M.cx, M.cy) : 0 });
      if (here) for (const o of now.items) if (o.t0 > 0 && !this.store.have.get(o.key)) this.store.want(o.key, recipe(o.key).levels - 2, 2e3);
      for (const o of now.items) { o.tint = this.tintOf(o.own); o.m = placed(new Float32Array(16), o.x, o.y, o.z, o.yaw, 0, 0, o.s, o.tint, o.seed); }
    });
  }
  // the age a nation's toys are shown in while its new ones are being handed out: { age, up, away }, or null
  handing(n, x, y, id) { const q = this.turns.get(n); return q ? turnAt(q, x, y, id, this.time) : null; }
  // One toy of a town, on its way in or standing where it belongs.
  stand(t, o) {
    const T = this.time; if (o.still) { this.pile(o.key).add(o.m); return; } const M = this.N;
    if (o.t0 > 0 && T >= o.t0 && !o.ready) { const S = this.store.have.get(o.key); if (S) o.ready = S.find(Boolean); else { o.t0 = T + 0.02; this.store.want(o.key, recipe(o.key).levels - 2, 2e3); } }   // nothing comes before its model is made
    const p = arriving(o, T), k = repainted(o, T), a = o.was === undefined ? null : this.tintOf(o.was), tint = a && k < 1 ? a.map((c, i) => c + (o.tint[i] - c) * k) : o.tint;
    if (!p && k >= 1) { o.still = true; this.pile(o.key).add(o.m); return; } if (p && p.hidden) return;
    if (!p) { this.put(o.key, o.x, o.y, o.z, o.yaw, 0, 0, o.s, tint, o.seed); return; }
    if (p.stage !== undefined) {
      placed(M, o.x, o.y, o.z, o.yaw, 0, 0, o.s, tint, staged(p.stage, o.seed)); this.pile(o.key).add(M);
      const down = min(o.ready ? o.ready.pieces : 1, Math.floor((p.stage - FALL) / GAP) + 1); if (down > (o.down || 0)) { o.down = down; this.sound('click', o.x, o.y, down); } return;
    }
    if (p.parcel) {   // the paper goes up crumpled
      const q = p.parcel, s = o.ready && o.ready.span || [-15, 0, -15, 15, 30, 15], c = q.off / 170; if (q.inside) this.pile(o.key).add(o.m); placed(this.M, o.x, o.y, o.z + q.z + q.off, o.yaw + c * 1.4, c * 0.5, 0, o.s * (1 - 0.72 * c), WHITE, o.seed); hung(M, this.M, [(s[0] + s[3]) / 2, 0, (s[2] + s[5]) / 2]);
      for (let r = 0; r < 12; r += 4) { M[r] *= (s[3] - s[0] + 3) / PARCEL; M[r + 1] *= (max(6, s[4]) + 2) / PARCEL; M[r + 2] *= (s[5] - s[2] + 3) / PARCEL; } this.pile('parcel').add(M, q.walls, q.laps, q.tied ? 1 : 0);
      if (!o.down && T > o.t0 + 0.26) { o.down = 1; this.sound('drop', o.x, o.y); } if (!q.tied && !o.untied) { o.untied = true; this.sound('paper', o.x, o.y); this.loose.push({ k: 'bit.thread', leaf: 1, x: o.x, y: o.y, z: 34, vx: (o.seed - 0.5) * 3, vy: 0.4, vz: 90, t: 0, life: 1.8, s: 0.9, yaw: o.seed * 6, pitch: 0, spin: 7, tint: WHITE, seed: o.seed }); } return;
    }
    if (o.how === 'stick' && !o.down && T > o.t0 + 0.26) { o.down = 1; this.sound('stick', o.x, o.y); } if (o.how === 'slide' && !o.down) { o.down = 1; this.sound('drop', o.x, o.y); }
    this.put(o.key, p.x, p.y, p.z, p.yaw, p.pitch, p.roll, p.s, tint, o.seed);
  }
  townPlay(t, seen) {
    const T = this.time, near = this.ppt >= 20; for (const o of t.items) this.stand(t, o);
    const base = t.items[0]; if (t.leaving.length) t.leaving = t.leaving.filter(o => { const p = leaving(o, T, t) || (o.how === 'gone' && base && !base.ready && T < o.out + 5 && o.key.startsWith('plaza') ? o : null); if (!p) return false; if (T >= o.out && !o.gone && o.how !== 'gone') { o.gone = true; if (o.how === 'pluck') this.sound('pluck', o.x, o.y); } this.put(o.key, p.x, p.y, p.z, p.yaw, p.pitch || 0, p.roll || 0, p.s, this.tintOf(o.own), o.seed); return true; });
    const r = rulerAt(t, T); if (r) { this.put('ruler', r.x, r.y, r.z, 0, 0, 0, 1, WHITE, 0.4); if (t.swept !== t.sweep) { t.swept = t.sweep; this.sound('sweep', t.x, t.y); } }
    if (near) for (const q of t.smoke) if (q.on.still) for (let k = 0; k < 3; k++) { const a = q.on, s = a.s, c = cos(a.yaw), b = sin(a.yaw), lx = q.at[0] * s + 2.4 * k + sin(T * 0.8 + k * 1.3 + t.x) * (0.5 + k), lz = q.at[2] * s; this.put('cotton', a.x + (-b * lx + c * lz) * MM, a.y - (c * lx + b * lz) * MM * SE, q.at[1] * s + k * 6.5 - 5, k * 2 + t.x, 0, 0, 0.30 + k * 0.13, [0.62, 0.59, 0.55], 0.3 * k); }
  }
  sound(kind, x, y, n = 0) { if (this.sounds.length < 40 && !this.bare) this.sounds.push({ kind, x, y, n }); }
  // toys going back into their box
  packing() {
    const T = this.time; this.packs = this.packs.filter(P => T < P.gone);
    for (const P of this.packs) {
      const b = boxAt(P, T); this.put('toybox', P.x, P.y, b.z, -PI / 2 + 0.14, 0, 0, P.s * (1 + b.sit), WHITE, 0.3, 0, 0, b.lid);
      if (T > P.lands && !P.down) { P.down = true; this.sound('box', P.x, P.y); } if (T > P.shut && !P.closed) { P.closed = true; this.sound('lid', P.x, P.y); if (P.last) this.shake = min(6, this.shake + 2); }
      for (const o of P.toys) { const p = toyAt(P, o, T); if (!p || (p.in && T >= P.shut)) continue; if (p.in && !o.in) { o.in = true; this.sound('hop', P.x, P.y); } const z = p.in ? b.z + p.z - P.z : p.z; this.put(o.key, p.x, p.y, z, o.yaw, p.pitch, p.roll, 1, this.tintOf(o.n), o.seed); }
    }
  }
  // is this spot under the toy box?
  boxed(x, y) { return this.packs.some(P => this.time > P.lands - 0.1 && this.time < P.gone && abs(x - P.x) < BOX.wide * MM * P.s / 2 && y < P.y + BOX.deep * MM * P.s / 2 * SE + 0.1 && y > P.y - (BOX.deep / 2 * SE + BOX.high * CE) * MM * P.s); }
  // how long the end screen waits (milliseconds) so the lid can shut first
  get wait() { let t = 1600; for (const P of this.packs) if (P.last) t = max(t, (P.end - this.time) * 1000 + 150); return t; }

  // ------------------------------------------------------------------ picture sizes
  setQuality(q) { if (!this.prog) { this.Q = PRESETS[q]; this.quality = q; } this.next = this.prog && q === this.quality ? null : q; if (this.next) this.shaders(PRESETS[q].look || ''); }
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

  // pins: pressed in behind the thread, or pulled out ahead of it
  pinned(seen) {
    const T = this.time; let gone = false;
    for (const p of this.pins) {
      if (!seen(p.x, p.y)) { if (p.out !== undefined && T > p.out + 0.4) gone = true; continue; } let up = 0;
      if (p.out !== undefined) { const u = (T - p.out) / 0.35; if (u >= 1) { gone = true; continue; } up = 170 * max(0, u) ** 2; } else if (p.at !== NOWHERE && T < p.at) { const u = (p.at - T) / 0.16; if (u > 1) continue; up = 60 * u; } else if (p.at !== NOWHERE && !p.in) { p.in = true; this.sound('pin', p.x, p.y); }
      if (up) { p.lift = placed(p.lift || new Float32Array(16), p.x, p.y, up, 0, 0.16, (p.seed - 0.5) * 0.4, 1, p.tint, p.seed); this.pile('pin').add(p.lift); } else this.pile('pin').add(p.m);
    }
    if (gone) this.pins = this.pins.filter(p => p.out === undefined || T < p.out + 0.35);
  }
  // everything that stands on the board, sorted into piles
  gather(state, alpha, ui, dt, seen) {
    for (const p of this.piles.values()) p.n = 0; const T = this.time, near = this.ppt >= 20;
    this.makeRoom(state, dt, seen); for (const f of this.fixed) if (seen(f.x, f.y)) this.pile(f.key).add(f.m);
    this.pinned(seen);
    for (const t of this.towns3) if (seen(t.x, t.y, 3)) this.townPlay(t, seen); this.packing();
    fly(this, dt); for (const p of this.loose) if (seen(p.x, p.y)) this.put(p.k, p.x, p.y, p.z, p.yaw, p.pitch || 0, 0, p.size ?? p.s, p.tint, p.seed);
    shots(this, state, alpha, seen);
    this.live = state._byId; const rings = [];
    for (const sq of state.squads) {
      if (sq.air || this.packed.has(sq.n)) continue; const tint = this.tintOf(sq.n), sel = ui.selected && ui.selected.has(sq.id), N = state.nations && state.nations[sq.n], age = N ? N.age : 0, role = sq.role, turning = this.turns.has(sq.n); let keys = this.castOf(role, age), kind = isBuilt(role, age) ? 2 : role === 'shock' ? 1 : 0; const dazed = kind < 2 && shaken(state, sq) ? 0.13 : 0; sq._age = age;
      for (const s of sq._m) {
        if (s.ab || sq.ship) continue; const x = s.px + (s.x - s.px) * alpha, y = s.py + (s.y - s.py) * alpha; if (!seen(x, y)) continue; let held = 0;
        if (turning) { const q = this.handing(sq.n, x, y, s.id), a = q ? q.age : age; if (q && q.away) continue; keys = this.castOf(role, a); kind = isBuilt(role, a) ? 2 : role === 'shock' ? 1 : 0; held = q ? q.up : 0; }
        const p = pose(this, s, sq, x, y, dt, kind), lift = this.rise(x, y); p.z = p.z === undefined ? lift : p.z + (lift - p.z) * min(1, dt * 12); p.key = keys[s.id % 3];
        const roll = p.out + dazed * sin(T * 8 + s.id * 1.7), tip = kind === 2 ? p.pitch : p.lean, worn = min(3, Math.floor((1 - s.hp / s.mhp) * 4)); this.put(p.key, x, y, p.z + p.up + held + abs(sin(tip)) * (kind ? 19 : 9) + abs(sin(roll)) * (kind ? 11 : 10.5), p.yaw, tip, roll, 1, tint, worn + (s.id * 0.3719) % 1 * 0.99, p.wheel, p.turret, p.kick); if (sel) rings.push([x, y, p.yaw, role === 'line' || role === 'ranged' ? 1 : role === 'shock' ? 1.6 : 2.1]);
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
          at[1] = q.at[1]; at[2] = q.at[2]; at[0] = q.at[0]; let yaw = 0, pitch = 0, roll = 0, from = p.data.subarray(i * 16, i * 16 + 16), late = 0; const kick = t[i * 3 + 2], stage = from[15];
          if (stage >= STAGE) { const u = ((Math.floor(stage) - STAGE) / TICKS - ((geo.pieces || 1) - 1) * GAP) / FALL; if (u < 0) { d.fill(0, i * 16, i * 16 + 16); continue; } late = u < 1 ? HIGH * (1 - u * u) : 0; }   // sails go on last
          if (q.kind === 'wall') { yaw = q.yaw; pitch = t[i * 3] * PI / 2; } else if (q.kind === 'lap') { from = hung(this.M, from, at, q.yaw, t[i * 3] * PI / 2, 0); at[0] = at[2] = 0; at[1] = q.up; pitch = (t[i * 3 + 1] - 1) * PI / 2; } else if (q.kind === 'lid') pitch = -kick; else if (q.kind === 'tie' && kick < 0.5) { d.fill(0, i * 16, i * 16 + 16); continue; }
          if (q.kind === 'sails') { const a = this.time * 0.7; if (q.axis === 'x') pitch = a; else roll = a + p.data[i * 16 + 15] * 6; } else if (q.kind === 'wheel') pitch = t[i * 3] / q.r; else if (q.kind === 'turret') { yaw = t[i * 3 + 1]; if (q.aft) yaw += PI * Math.exp(-6 * abs(yaw)); at[0] -= sin(yaw) * kick * 2.2; at[2] -= cos(yaw) * kick * 2.2; } else if (q.kind === 'spin') yaw = this.time * 1.6; else if (q.kind === 'prop') roll = t[i * 3]; else if (q.kind === 'gun') { at[1] -= kick * 0.9; at[2] -= kick * 5; } else if (q.kind === 'arm') pitch = -1.15 + min(1, kick) * 1.5;
          if ((q.kind === 'turret' && t[i * 3 + 1] > 90) || (kick > 8 && q.kind === 'wheel' && n0 < 2)) { d.fill(0, i * 16, i * 16 + 16); continue; }
          const m = hung(d.subarray(i * 16, i * 16 + 16), from, at, yaw, pitch, roll); if (stage >= STAGE) { m[15] = stage % 1; m[3] += from[1] * late; m[7] += from[5] * late; m[11] += from[9] * late; }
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
    this.store.tend(this.time); this.keepUp(); this.settleQuality(!this.prog && this.store.ready); this.buffers(); this.foresee(state);
    if (!this.store.ready || !this.prog) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0.05, 0.035, 0.03, 1); gl.clear(gl.COLOR_BUFFER_BIT); this.banners = []; this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, this.canvas.width, this.canvas.height); return; }
    if (state.regions && this.terrVer !== state.terrVer) this.lay(state); if (state.regions) { this.townsOf(state); this.settle(); } this.fade = min(1, this.fade + max(dt, 0.016) * 1.8);
    let jx = 0, jy = 0; if (this.shake > 0) { if (this.shakeOn !== false) { jx = (Math.random() - 0.5) * this.shake; jy = (Math.random() - 0.5) * this.shake; } this.shake = max(0, this.shake - dt * 20); }
    const ppt = this.ppt, Q = this.Q, X = this.store.surf, vw = this.w / ppt, vh = this.h / ppt, cx = this.cam.x - jx / ppt, cy = this.cam.y - jy / ppt;
    const far = max(vw, vh) * 3.2, range = 1 / (vh * 1.6 / SE + 8);
    const lamp = Q.look === 'LAMP', lite = Q.look === 'LITE', { SUN, SUNX, SUNY, wide } = lamp ? LAMP : WINDOW, cam = [cx, cy, 2 / vw, 2 / vh], lens = [SE, CE, 1 / far, range];
    // shadow box: everything in view and what can throw a shadow into it
    const pts = []; for (const x of [cx - vw / 2 - 1.5, cx + vw / 2 + 1.5]) for (const y of [-(cy - vh / 2 - 1) / SE + 1.5, -(cy + vh / 2 + 1.5) / SE - 1.5]) for (const z of [-0.4, 1.8]) pts.push([x, y, z]);
    const span = A => { const v = pts.map(p => dot(p, A)); return [min(...v), max(...v)]; }, [x0, x1] = span(SUNX), [y0, y1] = span(SUNY), [z0, z1] = span(SUN), E = max(x1 - x0, y1 - y0) * 1.02, tx = E / Q.shadow, mx = Math.round((x0 + x1) / 2 / tx) * tx, my = Math.round((y0 + y1) / 2 / tx) * tx, D = z1 - z0 + 1;
    const col = (i, A, k, c) => [A[0] * k, A[1] * k, A[2] * k, c][i], shade = new Float32Array(16);
    for (let i = 0; i < 4; i++) { shade[i * 4] = col(i, SUNX, 1 / E, 0.5 - mx / E); shade[i * 4 + 1] = col(i, SUNY, 1 / E, 0.5 - my / E); shade[i * 4 + 2] = col(i, SUN, -1 / D, (z1 + 0.5) / D); shade[i * 4 + 3] = i === 3 ? 1 : 0; }

    const wx0 = cx - vw / 2 - 1.5, wx1 = cx + vw / 2 + 1.5, wy0 = cy - vh / 2 - 1.5, wy1 = cy + vh / 2 + 2.4, seen = (x, y, r = 0) => x > wx0 - r && x < wx1 + r && y > wy0 - r && y < wy1 + r;
    this.wx0 = wx0; this.wx1 = wx1; this.wy0 = wy0; this.wy1 = wy1;
    const rings = this.gather(state, alpha, ui, dt, seen), [draws, cast] = this.choose(ppt * this.sharp / 40 * (Q.fine || 1));
    let n = 0; if (rings.length) { const d = new Float32Array(rings.length * 16); for (const [x, y, a, k = 1, c = [1.5, 1.45, 1.3], z, slim, thin = 1] of rings) { placed(this.M, x, y, z ?? this.rise(x, y), a, 0, 0, k, c, thin); if (slim) for (const i of [0, 4, 8]) this.M[i] *= slim; d.set(this.M, 16 * n++); } place(gl, this.ring, d, n); draws.push(['RING', this.ring]); }
    draws.push(['KIT', this.board.rim]); cast.push(this.board.rim); const wool = this.wool || [];

    // shadows
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shade); gl.viewport(0, 0, Q.shadow, Q.shadow); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    const plain = (tint = WHITE, seed = 0) => { gl.vertexAttrib4f(8, 1, 0, 0, 0); gl.vertexAttrib4f(9, 0, 1, 0, 0); gl.vertexAttrib4f(10, 0, 0, 1, 0); gl.vertexAttrib4f(11, ...tint, seed); };
    let S = this.prog.shadeObj; gl.useProgram(S.p); uniforms(gl, S, { uShade: shade }); this.tris = 0; for (const geo of cast) this.tris += draw(gl, geo); plain(); const busy = y => y.until > this.time; for (const y of wool) if (!busy(y)) draw(gl, y.geo);
    if (this.loosed.length || wool.some(busy)) { S = this.prog.shadeYarn; gl.useProgram(S.p); for (const [list, way] of [[wool.filter(busy), 1], [this.loosed, -1]]) { uniforms(gl, S, { uShade: shade, uTime: this.time, uWay: way }); for (const y of list) draw(gl, y.geo); } }
    S = this.prog.shadeGround; gl.useProgram(S.p); uniforms(gl, S, { uShade: shade, uLens: lens }); draw(gl, this.board.land); draw(gl, this.board.wall);
    gl.disable(gl.POLYGON_OFFSET_FILL);

    // the scene
    const T = this.T, F = this.F; gl.bindFramebuffer(gl.FRAMEBUFFER, F.many || F.main); gl.viewport(0, 0, this.W, this.H); gl.clearColor(0.05, 0.035, 0.025, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const common = { uCam: cam, uLens: lens, uSun: SUN, uSunX: SUNX, uSunY: SUNY, uShade: shade, uShadow: [0, this.shadeTex], uShadowDepth: [1, this.shadeTex], uShadeSize: [1 / Q.shadow, wide / E, D, Q.taps], uWear: [2, X.wear], uFelt: [3, X.felt], uSand: [4, X.sand], uFilm: [5, X.film], uCard: [6, X.card], uField: [7, this.field], uFieldBox: this.board.box, uDye: [8, this.dye || this.white], uDyeBox: [1 / this.map.w, 1 / this.map.h, this.dye ? 1 : 0], uRug: this.rug, uTime: this.time };
    if (lamp) Object.assign(common, { uPool: [cx, -cy / SE, 2 / vw, 2 / vh * SE] }, this.fires(cx, cy, vw, vh));
    const use = k => { const p = this.prog[k]; gl.useProgram(p.p); uniforms(gl, p, common); return p; }; gl.bindSampler(0, this.compare);
    let last = ''; for (const [kind, geo] of draws) { if (kind !== last) { use(kind); last = kind; } this.tris += draw(gl, geo); }
    if (wool.length || this.loosed.length) { const p = use('YARN'); for (const y of wool) { uniforms(gl, p, { uWay: busy(y) ? 1 : 0 }); plain(y.tint, 0.3); this.tris += draw(gl, y.geo); } for (const y of this.loosed) { uniforms(gl, p, { uWay: -1 }); plain(y.tint, 0.3); this.tris += draw(gl, y.geo); } }
    for (const [k, g] of [['LAND', 'land'], ['WALL', 'wall'], ['SEA', 'sea'], ['TABLE', 'table']]) { use(k); this.tris += draw(gl, this.board[g]); }
    gl.bindSampler(0, null); gl.disable(gl.DEPTH_TEST);
    if (F.many) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, F.many); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F.main); gl.blitFramebuffer(0, 0, this.W, this.H, 0, 0, this.W, this.H, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); }

    // the lens
    gl.bindVertexArray(this.empty);
    const pass = (k, to, ww, hh, vals) => { const p = this.prog[k]; gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, ww, hh); gl.useProgram(p.p); uniforms(gl, p, vals); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const hw = this.W >> 1, hh = this.H >> 1, px = this.sharp;
    if (Q.ao) { pass('ao', F.aoA, hw, hh, { uDepth: [0, T.depth], uCam: cam, uLens: lens, uPixel: [1 / hw, 1 / hh] }); for (const [a, b, s] of [['aoA', 'aoB', [1 / hw, 0]], ['aoB', 'aoA', [0, 1 / hh]]]) pass('aoBlur', F[b], hw, hh, { uSrc: [0, T[a]], uDepth: [1, T.depth], uStep: s, uLens: lens }); }
    if (lite) { pass('print', null, this.W, this.H, { uSrc: [0, T.color], uSize: [this.W, this.H], uTime: this.time, uGrain: 0.026, uFade: this.fade }); gl.bindVertexArray(null); if (!this.bare) this.marks(state, alpha, ui, jx, jy); return; }
    // tilt-shift: a sharp band across the middle, softer towards the top and bottom
    const half = vh / 2 * CE / SE, most = this.noBlur || !Q.blur ? 0 : min(4.8, 0.9 + ppt * 0.09) * px, band = max(half * 0.60, this.ppt > 95 ? 0.95 : 1.5);   // never so narrow that a figure in the middle goes soft
    pass('focus', F.focus, this.W, this.H, { uSrc: [0, T.color], uDepth: [1, T.depth], uAo: [2, Q.ao ? T.aoA : this.white], uLens: lens, uCam: cam, uFilm: [3, X.film], uTime: this.time, uFocus: [0.42, band, most / max(half - band, 1) * 0.95, most] });
    pass('blur', F.sharp, this.W, this.H, { uSrc: [0, T.focus], uPixel: [1 / this.W, 1 / this.H], uMost: most, uTaps: Q.blur });
    if (most) pass('fill', F.focus, this.W, this.H, { uSrc: [0, T.sharp], uPixel: [1 / this.W, 1 / this.H] }); const done = most ? T.focus : T.sharp;
    pass('blur', F.glow, hw, hh, { uSrc: [0, done], uPixel: [1 / this.W, 1 / this.H], uMost: 0, uTaps: 0 }); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.glow); gl.generateMipmap(gl.TEXTURE_2D);
    pass('print', null, this.W, this.H, { uSrc: [0, done], uGlow: [1, T.glow], uSize: [this.W, this.H], uTime: this.time, uGrain: 0.026, uFade: this.fade });
    gl.bindVertexArray(null);
    if (!this.bare) this.marks(state, alpha, ui, jx, jy);
  }

  // Showcase: the six brightest of the explosions, gun flashes and fires in view, for the shaders
  fires(cx, cy, vw, vh) {
    const T = this.time, on = []; this.lights = this.lights.filter(l => T - l.t0 < l.life); if (this.lights.length > 80) this.lights.splice(0, this.lights.length - 80);
    for (const l of this.lights) { if (abs(l.x - cx) > vw / 2 + 3 || abs(l.y - cy) > vh / 2 + 4) continue; const u = (T - l.t0) / l.life, k = l.power * min(1, u * 12 + 0.4) * (1 - u) ** 1.7 * (this.calm ? 0.35 : 1); if (k > 0.004) on.push([k, l]); }
    on.sort((a, b) => b[0] - a[0]); on.length = min(6, on.length); const at = new Float32Array(24), of = new Float32Array(18);
    on.forEach(([k, l], i) => { const r = 1.5 + 2.4 * sqrt(l.power); at.set([l.x, -l.y / SE, l.z * MM, 1 / (r * r)], i * 4); of.set([6.4 * k, 2.1 * k, 0.42 * k], i * 3); }); return { uBlast: at, uFire: of, uBlasts: on.length };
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
