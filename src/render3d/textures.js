// Close-up surfaces, made by code when the game starts and tiled without a seam: wear on plastic, felt, sand, crumpled
// cellophane and card. Heights are turned into slopes once, so the shaders only look things up.
import { texture } from './gl.js';

function random(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// A square canvas whose drawings wrap round the edges.
function sheet(size, back = '#808080') {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = back; g.fillRect(0, 0, size, size); g.lineCap = 'round';
  const wrap = (x, y, r, paint) => {
    for (const dx of x < r ? [0, size] : x > size - r ? [0, -size] : [0]) for (const dy of y < r ? [0, size] : y > size - r ? [0, -size] : [0]) { g.save(); g.translate(x + dx, y + dy); paint(g); g.restore(); }
  };
  const read = () => { const d = g.getImageData(0, 0, size, size).data, a = new Float32Array(size * size); for (let i = 0; i < a.length; i++) a[i] = d[i * 4] / 255; return a; };
  return { g, wrap, read };
}
const grey = (v, a = 1) => { const k = Math.round(v * 255); return `rgba(${k},${k},${k},${a})`; };

// Smooth noise that repeats every `size` pixels.
function noise(size, cells, seed) {
  const R = random(seed), v = Float32Array.from({ length: cells * cells }, R), a = new Float32Array(size * size), S = t => t * t * (3 - 2 * t);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size * cells, w = y / size * cells, i = Math.floor(u), j = Math.floor(w), fx = S(u - i), fy = S(w - j), i1 = (i + 1) % cells, j1 = (j + 1) % cells;
    const p = v[j * cells + i], q = v[j * cells + i1], r = v[j1 * cells + i], s = v[j1 * cells + i1];
    a[y * size + x] = p + (q - p) * fx + (r - p) * fy + (p - q - r + s) * fx * fy;
  }
  return a;
}
function layers(size, cells, n, seed) { const a = new Float32Array(size * size); let amp = 0.5, sum = 0; for (let o = 0; o < n; o++) { const b = noise(size, cells << o, seed + o * 17); for (let i = 0; i < a.length; i++) a[i] += b[i] * amp; sum += amp; amp *= 0.5; } for (let i = 0; i < a.length; i++) a[i] /= sum; return a; }

const byte = v => Math.max(0, Math.min(255, Math.round(v * 255)));
// red and green: slope of the height; blue and alpha: two more pictures
function slopes(gl, size, h, k, b, a) {
  const d = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, l = y * size + (x + size - 1) % size, r = y * size + (x + 1) % size, u = ((y + size - 1) % size) * size + x, w = ((y + 1) % size) * size + x;
    d[i * 4] = byte(0.5 - (h[r] - h[l]) * k); d[i * 4 + 1] = byte(0.5 - (h[w] - h[u]) * k); d[i * 4 + 2] = byte(b[i]); d[i * 4 + 3] = byte(a[i]);
  }
  return texture(gl, size, size, { data: d, wrap: gl.REPEAT, mips: true, aniso: 8 });
}

// Wear, 64 mm across: red smears and fingerprints, green scratches, blue dust and lint, alpha blotches.
function wear(gl, N = 1024) {
  const R = random(11), mm = N / 64, soft = layers(N, 6, 5, 3), blotch = layers(N, 10, 4, 77);
  const smear = Float32Array.from(soft, v => Math.max(0, Math.min(1, (v - 0.42) * 2.2)) * 0.5);
  for (let k = 0; k < 7; k++) {   // fingerprints: bent ridges 0.5 mm apart inside an oval
    const cx = R() * N, cy = R() * N, a = R() * 6.283, ca = Math.cos(a), sa = Math.sin(a), rx = (6.4 + R() * 1.6) * mm, ry = (8.4 + R() * 2) * mm, strong = 0.55 + R() * 0.4, swirl = 0.5 + R() * 0.8, L = Math.ceil(ry);
    for (let y = -L; y <= L; y++) for (let x = -L; x <= L; x++) {
      const u = (x * ca + y * sa) / rx, v = (-x * sa + y * ca) / ry, q = u * u + v * v; if (q > 1) continue;
      const i = ((Math.floor(cy + y) % N + N) % N) * N + (Math.floor(cx + x) % N + N) % N;
      const arch = Math.sqrt((u * 1.15) ** 2 + (v * 0.8 + 0.22 + swirl * u * u) ** 2) * 9.5 * mm, ridge = 0.5 + 0.5 * Math.sin(arch / (0.52 * mm) * 6.283);
      const press = Math.min(1, (1 - q) * 2.6) * Math.max(0, Math.min(1, (blotch[i] - 0.3) * 3.2));
      smear[i] = Math.max(smear[i], Math.pow(ridge, 1.4) * press * strong);
    }
  }
  const S = sheet(N, '#000');
  for (let k = 0; k < 520; k++) {
    const x = R() * N, y = R() * N, long = R() < 0.12, L = (long ? 8 + R() * 16 : 0.8 + R() * 4) * mm, a = R() < 0.55 ? 0.6 + (R() - 0.5) * 0.9 : R() * 6.283, b = (R() - 0.5) * L * 0.12;
    S.wrap(x, y, L, g => { g.rotate(a); g.strokeStyle = grey(1, 0.18 + R() * 0.7); g.lineWidth = (0.04 + R() * R() * 0.14) * mm; g.beginPath(); g.moveTo(-L / 2, 0); g.quadraticCurveTo(0, b, L / 2, 0); g.stroke(); });
  }
  const D = sheet(N, '#000');
  for (let k = 0; k < 2600; k++) { const x = R() * N, y = R() * N, r = (0.03 + R() ** 4 * 0.2) * mm; D.wrap(x, y, r + 2, g => { g.fillStyle = grey(1, 0.25 + R() * 0.7); g.beginPath(); g.ellipse(0, 0, r, r * (0.5 + R() * 0.5), R() * 3, 0, 6.283); g.fill(); }); }
  for (let k = 0; k < 60; k++) { const x = R() * N, y = R() * N, L = (1.2 + R() * 4) * mm; D.wrap(x, y, L, g => { g.rotate(R() * 6.283); g.strokeStyle = grey(1, 0.5 + R() * 0.5); g.lineWidth = (0.05 + R() * 0.06) * mm; g.beginPath(); g.moveTo(-L / 2, 0); g.bezierCurveTo(-L / 4, L * (R() - 0.5), L / 4, L * (R() - 0.5), L / 2, L * 0.2 * (R() - 0.5)); g.stroke(); }); }
  const s = S.read(), t = D.read(), d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { d[i * 4] = byte(smear[i]); d[i * 4 + 1] = byte(s[i]); d[i * 4 + 2] = byte(t[i]); d[i * 4 + 3] = byte(blotch[i]); }
  return texture(gl, N, N, { data: d, wrap: gl.REPEAT, mips: true, aniso: 8 });
}

// Felt: matted wool, thousands of short bent fibres over a fine nap. Blue: light and dark fibres; alpha: thick and thin places.
function felt(gl, N = 1024) {
  const R = random(5), S = sheet(N), C = sheet(N);
  for (let k = 0; k < 42000; k++) {
    const x = R() * N, y = R() * N, L = 7 + R() * R() * 34, a = R() * 6.283, b = (R() - 0.5) * L * 1.3, c = (R() - 0.5) * L, v = R(), w = 0.6 + R() * 0.8;
    const stroke = g => { g.rotate(a); g.lineWidth = w; g.beginPath(); g.moveTo(-L / 2, 0); g.bezierCurveTo(-L / 6, b, L / 6, c, L / 2, 0); g.stroke(); };
    S.wrap(x, y, L, g => { g.strokeStyle = grey(0.25 + R() * 0.5, 0.4); stroke(g); });
    if (k % 2) C.wrap(x, y, L, g => { g.strokeStyle = v < 0.16 ? grey(1, 0.34 + v * 2) : v > 0.80 ? grey(0, 0.5) : grey(0.30 + v * 0.40, 0.5); stroke(g); });
  }
  const thick = layers(N, 9, 5, 31), h = S.read(), c = C.read(), nap = Float32Array.from(h, () => R());
  for (let i = 0; i < h.length; i++) { const f = (nap[i] + nap[(i + 1) % h.length] - 1) * 0.5; h[i] += f * 0.45; c[i] += f * 0.34; }
  return slopes(gl, N, h, 1.0, c, thick);
}

// Sand: packed grains, each its own size, height and shade. Alpha: height, for grains strewn thin at an edge.
function sand(gl, N = 1024) {
  const R = random(9), S = sheet(N, grey(0.18)), C = sheet(N, grey(0.4));
  for (let k = 0; k < 17000; k++) {
    const x = R() * N, y = R() * N, r = 2 + R() * R() * 4.4, top = 0.3 + k / 17000 * 0.55, v = R(), a = R() * 3, e = 0.7 + R() * 0.3;
    S.wrap(x, y, r + 1, g => { const f = g.createRadialGradient(0, 0, 0, 0, 0, r); f.addColorStop(0, grey(top)); f.addColorStop(0.6, grey(top * 0.86)); f.addColorStop(1, grey(top * 0.45, 0.6)); g.fillStyle = f; g.beginPath(); g.ellipse(0, 0, r, r * e, a, 0, 6.283); g.fill(); });
    C.wrap(x, y, r + 1, g => { g.fillStyle = grey(v < 0.07 ? 0.05 + v : v > 0.9 ? 1 : 0.35 + v * 0.35); g.beginPath(); g.ellipse(0, 0, r, r * e, a, 0, 6.283); g.fill(); });
  }
  const h = S.read();
  return slopes(gl, N, h, 1.3, C.read(), h);
}

// Cellophane that has been crumpled and smoothed out again: flat facets meeting in sharp creases, at three sizes.
function film(gl, N = 1024) {
  const R = random(21), h = new Float32Array(N * N), crease = new Float32Array(N * N);
  for (const [cells, amp] of [[7, 1], [17, 0.36], [41, 0.1]]) {
    const pt = Array.from({ length: cells * cells }, () => [R(), R(), (R() - 0.5) * 1.5, (R() - 0.5) * 1.5, R() * 0.5]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N * cells, v = y / N * cells, i = Math.floor(u), j = Math.floor(v); let a = 1e9, b = 1e9;
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
        const c = pt[((j + q + cells) % cells) * cells + (i + p + cells) % cells], dx = u - i - p - c[0], dy = v - j - q - c[1];
        const e = c[2] * dx * 0.5 + c[3] * dy * 0.5 + (dx * dx + dy * dy) * 0.75 + c[4]; if (e < a) { b = a; a = e; } else if (e < b) b = e;
      }
      const k = y * N + x; h[k] += a * amp / cells * 7; crease[k] = Math.max(crease[k], Math.max(0, 1 - (b - a) * 16) * Math.sqrt(amp));
    }
  }
  return slopes(gl, N, h, 34, crease, layers(N, 5, 4, 8));
}

// Card and paper: pulp fibres and flecks.
function card(gl, N = 512) {
  const R = random(14), S = sheet(N), C = sheet(N);
  for (let k = 0; k < 5200; k++) {
    const x = R() * N, y = R() * N, L = 4 + R() * 22, a = (R() - 0.5) * 1.5, v = R();
    S.wrap(x, y, L, g => { g.rotate(a); g.strokeStyle = grey(R(), 0.18); g.lineWidth = 0.7 + R(); g.beginPath(); g.moveTo(-L / 2, 0); g.lineTo(L / 2, (R() - 0.5) * 4); g.stroke(); });
    C.wrap(x, y, L, g => { g.rotate(a); g.strokeStyle = grey(v < 0.1 ? 0 : v > 0.95 ? 1 : 0.35 + v * 0.3, v < 0.1 ? 0.35 : 0.22); g.lineWidth = v < 0.1 ? 1 : 0.8 + R(); g.beginPath(); g.moveTo(-L / 2, 0); g.lineTo(L / 2, (R() - 0.5) * 5); g.stroke(); });
  }
  return slopes(gl, N, S.read(), 0.9, C.read(), layers(N, 4, 5, 91));
}

export function surfaces(gl) { return { wear: wear(gl), felt: felt(gl), sand: sand(gl), film: film(gl), card: card(gl) }; }
