// Shaders for the toy renderer. Lengths are in tiles; one tile is 40 mm of tabletop. World axes: x to the right,
// y away from the viewer, z up. The ground at z = 0 lands on exactly the screen position the game's 2D camera gives it.
import { FALL, GAP, HIGH, REST, STAGE, TICKS } from './pieces.js';

export const CAMERA = `
uniform vec4 uCam;      // centre of the view (tiles), clip units per tile across and up
uniform vec4 uLens;     // sine and cosine of the camera's height above the horizon, 1 / camera distance, depth range
vec4 project(vec3 p) {
  float w = 1.0 - p.z * uLens.z, up = p.y * uLens.x + uCam.y + p.z * uLens.y;
  float near = -p.y * uLens.y + p.z * uLens.x - uCam.y * uLens.y / uLens.x;
  return vec4((p.x - uCam.x) * uCam.z, up * uCam.w, -near * uLens.w * w, w);
}
vec3 toEye(vec3 p) { return normalize(vec3((uCam.x - p.x) * uLens.z, -uLens.y + (-uCam.y / uLens.x - p.y) * uLens.z, uLens.x)); }
`;

export const STUDIO = `
uniform vec3 uSun, uSunX, uSunY;          // towards the middle of the window, and the window's own axes
uniform mat4 uShade;                      // world to shadow map
uniform sampler2DShadow uShadow; uniform sampler2D uShadowDepth;
uniform vec4 uShadeSize;                  // texel, softness, depth of the map in tiles, taps
#ifdef LAMP
const vec3 KEY = vec3(5.70, 4.10, 2.45);  // a lamp over the table in the evening
uniform vec4 uPool;                       // where its light falls: the middle, and 1 / its reach across and up
uniform vec4 uBlast[6]; uniform vec3 uFire[6]; uniform int uBlasts;   // explosions and gun flashes: place, 1 / reach squared; colour
float pool(vec3 p) { return mix(1.08, 0.52, smoothstep(0.35, 1.6, length((p.xy - uPool.xy) * uPool.zw))); }
vec3 blastLight(vec3 p, vec3 n, float through) {   // through: how much of it passes into the thing, as into cotton wool
  vec3 c = vec3(0.0);
  for (int i = 0; i < uBlasts; i++) { vec3 d = uBlast[i].xyz - p; float q = dot(d, d), a = 1.0 - q * uBlast[i].w; if (a > 0.0) c += uFire[i] * a * a / (0.42 + q) * mix(max(dot(n, d) / sqrt(q + 1e-4) * 0.85 + 0.15, 0.0), 1.0, through); }
  return c;
}
#else
const vec3 KEY = vec3(4.70, 3.84, 2.86);  // afternoon light through a window
#endif
float hash(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

// Soft shadow: sharp where things touch, blurred further away, as from a wide window.
float shadow(vec3 p, vec3 n) {
  vec3 q = (uShade * vec4(p + n * 0.022, 1.0)).xyz;
  if (any(lessThan(q, vec3(0.0))) || any(greaterThan(q, vec3(1.0)))) return 1.0;
#ifdef LITE
  vec2 e = vec2(0.8, -0.8) * uShadeSize.x; q.z -= 0.0008; return 0.25 * (texture(uShadow, vec3(q.xy + e.xx, q.z)) + texture(uShadow, vec3(q.xy + e.xy, q.z)) + texture(uShadow, vec3(q.xy + e.yx, q.z)) + texture(uShadow, vec3(q.xy + e.yy, q.z)));
#else
  float a = hash(gl_FragCoord.xy) * 6.2832; mat2 R = mat2(cos(a), sin(a), -sin(a), cos(a));
  float found = 0.0, sum = 0.0, reach = uShadeSize.y * 1.3;
  for (int i = 0; i < 12; i++) {
    float r = sqrt((float(i) + 0.5) / 12.0), t = float(i) * 2.39996; float d = texture(uShadowDepth, q.xy + R * vec2(cos(t), sin(t)) * r * reach).r;
    if (d < q.z - 0.0006) { found += 1.0; sum += d; }
  }
  if (found < 0.5) return 1.0;
  float gap = (q.z - sum / found) * uShadeSize.z, wide = clamp(gap * uShadeSize.y * 0.62, uShadeSize.x * 1.1, reach), lit = 0.0; int taps = int(uShadeSize.w);
  for (int i = 0; i < taps; i++) {
    float r = sqrt((float(i) + 0.5) / float(taps)), t = float(i) * 2.39996 + 1.0;
    lit += texture(uShadow, vec3(q.xy + R * vec2(cos(t), sin(t)) * r * wide, q.z - 0.0005));
  }
  return mix(1.0, lit / float(taps), smoothstep(0.0, 3.0, found));   // a needle far above the table throws no shadow worth drawing
#endif
}
float slab(float u, float half_, float s) { return smoothstep(-s, s, u + half_) - smoothstep(-s, s, u - half_); }

// What a reflection sees: the window with its bars, a dim warm room, a lamp far off to the right.
vec3 windowSeen(vec3 r, float rough) {
  float c = dot(r, uSun); if (c < 0.04) return vec3(0.0);
  vec2 q = vec2(dot(r, uSunX), dot(r, uSunY)) / c; float s = 0.025 + rough * 0.22 + rough * rough * 1.7;
#ifdef LAMP
  return KEY * 5.0 * mix(1.0 - smoothstep(0.40 - s, 0.40 + s, length(q)), slab(q.x, 0.38, s) * slab(q.y, 0.38, s), smoothstep(0.05, 0.20, s));   // a round shade, spread thin over anything rough
#endif
  float m = slab(q.x, 0.50, s) * slab(q.y, 0.40, s), sharp = 1.0 - smoothstep(0.05, 0.20, s);
  float bars = (1.0 - slab(q.x, 0.022, s)) * (1.0 - slab(q.y - 0.06, 0.020, s));
  return KEY * 4.6 * m * mix(1.0, bars, sharp);
}
vec3 roomSeen(vec3 r, float rough) {
  vec3 wall = mix(vec3(0.13, 0.105, 0.085), vec3(0.34, 0.33, 0.33), smoothstep(-0.2, 0.9, r.z)), desk = vec3(0.12, 0.09, 0.06);
  vec3 c = mix(desk, wall, smoothstep(-0.25 - rough, 0.10 + rough, r.z));
  c += vec3(0.50, 0.40, 0.28) * pow(max(dot(r, uSun), 0.0), 3.0) * 0.7;                               // curtains round the window
  c += vec3(0.75, 0.82, 1.0) * smoothstep(0.93 - rough * 0.5, 1.0, dot(r, normalize(vec3(0.80, -0.10, 0.45)))) * 1.1;
#ifdef LAMP
  c *= vec3(0.66, 0.62, 0.68);
#endif
  return c;
}
vec3 roomLight(vec3 n) {   // light from everywhere else, for matte surfaces
  vec3 up = vec3(0.36, 0.40, 0.49), side = vec3(0.23, 0.225, 0.24), down = vec3(0.17, 0.125, 0.08);
  vec3 c = n.z > 0.0 ? mix(side, up, n.z) : mix(side, down, -n.z);
  c += vec3(0.17, 0.12, 0.07) * max(dot(n, uSun), 0.0) + vec3(0.05, 0.07, 0.11) * max(n.x * 0.8 - n.y * 0.4, 0.0);
#ifdef LAMP
  c *= vec3(0.58, 0.60, 0.74);   // evening outside: the shadows go deep and blue
#endif
  return c;
}
struct Surface { vec3 base; float rough, metal, open, coat, wrap, shine; vec3 glow; };
vec3 lit(Surface s, vec3 p, vec3 n, vec3 flatN, vec3 v, float sh) {
  float nv = clamp(dot(n, v), 0.02, 1.0), nl = dot(n, uSun); vec3 r = reflect(-v, n), key = KEY;
#ifdef LAMP
  key *= pool(p);
#endif
  vec3 f0 = mix(vec3(0.045), s.base, s.metal), F = f0 + (max(vec3(1.0 - s.rough), f0) - f0) * pow(1.0 - nv, 5.0);
  float soft = max(0.0, (nl + s.wrap) / (1.0 + s.wrap)), wide = smoothstep(-0.25, 0.35, nl) * 0.10;     // a wide light wraps round edges a little
#ifdef LITE
  vec3 diffuse = s.base * (1.0 - s.metal) * (key * (soft + wide) * sh * 0.86 + roomLight(n) * 1.02 * s.open) * 0.52, spec = (windowSeen(r, s.rough) * (0.12 + 0.88 * sh) * s.shine + roomSeen(r, s.rough) * 0.75) * (F + 0.04 * s.coat) * s.open;
  return diffuse + spec + s.glow * (sh * 0.8 + 0.2) * s.open;
#else
  vec3 fill = roomLight(n) * 1.02 * s.open;
#ifdef LAMP
  fill += blastLight(p, n, smoothstep(0.5, 0.75, s.wrap) * 0.75) * (0.35 + 0.65 * s.open);
#endif
  vec3 diffuse = s.base * (1.0 - s.metal) * (key * (soft + wide) * mix(vec3(sh), pow(vec3(sh), vec3(0.72, 0.9, 1.0)), 0.6) * 0.86 + fill) * 0.52;
  float hidden = clamp(pow(nv + s.open, exp2(-16.0 * s.rough - 1.0)) - 1.0 + s.open, 0.0, 1.0);          // reflections die in the crevices
  float seen = mix(sh, 1.0, 0.12);
  vec3 spec = (windowSeen(r, s.rough) * seen * s.shine + roomSeen(r, s.rough) * 0.75) * F * hidden;
  if (s.coat > 0.0) spec += (windowSeen(reflect(-v, flatN), 0.09) * seen + roomSeen(r, 0.1) * 0.6) * (0.04 + 0.6 * pow(1.0 - nv, 5.0)) * s.coat * hidden;
  return diffuse + spec + s.glow * (sh * 0.8 + 0.2) * s.open;
#endif
}
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
`;

// ------------------------------------------------------------------ objects: soldiers, trees, yarn, props
export const OBJECT_VS = `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec4 aCol; layout(location=3) in vec4 aSrf;
#ifdef YARN
layout(location=4) in vec3 aAlong; uniform float uTime, uWay;   // along the thread, round it, and when it is laid (uWay 1) or picked up (-1)
#endif
#ifdef KIT
layout(location=5) in vec4 aLoc; out vec4 vLoc;
#endif
layout(location=8) in vec4 iA; layout(location=9) in vec4 iB; layout(location=10) in vec4 iC; layout(location=11) in vec4 iTint;
${CAMERA}
out vec3 vP, vN, vO, vON; out vec4 vCol, vSrf; flat out vec4 vTint; flat out float vWorn;
#ifdef SHADOW
uniform mat4 uShade;
#endif
void main() {
  vec4 a = vec4(aPos, 1.0); float whole = floor(iTint.a);
#ifdef YARN
  float due = uWay * (aAlong.z - uTime);   // the thread hangs from a hand just ahead of where it lies; further on there is none yet
  if (due > 0.0) { float h = min(due / 0.16, 1.0); a.xyz -= aNor * 0.055 * smoothstep(0.55, 1.0, h); a.z += h * h * 1.15; a.x += h * h * 0.18; }
#endif
#if defined(KIT) || defined(SHADOW)
  if (whole >= ${STAGE}.0) {   // going up piece by piece (see pieces.js)
    float k = floor(aSrf.y * 255.0 + 0.5), t = (whole - ${STAGE}.0) / ${TICKS}.0 - k * ${GAP}, u = t / ${FALL}, q = clamp((t - ${FALL}) / ${REST}, 0.0, 1.0);
    if (t < 0.0) a.xyz = vec3(0.0); else if (u < 1.0) { a.y += ${HIGH}.0 * (1.0 - u * u); a.xz += vec2(sin(k * 2.4), cos(k * 2.4)) * 9.0 * (1.0 - u); } else a.y += 3.4 * abs(sin(q * 6.2832)) * (1.0 - q) * (1.0 - q);
  }
#endif
#ifdef RING
  if (length(aPos.xz * vec2(1.0, 1.136)) < 14.0) a.xz *= mix(15.3 / 12.9, 1.0, iTint.a);   // a thinner hoop
#endif
  vP = vec3(dot(iA, a), dot(iB, a), dot(iC, a));
#ifdef SHADOW
  gl_Position = vec4((uShade * vec4(vP, 1.0)).xyz * 2.0 - 1.0, 1.0);
#else
  vN = vec3(dot(iA.xyz, aNor), dot(iB.xyz, aNor), dot(iC.xyz, aNor)); vO = aPos; vON = aNor; vCol = aCol; vSrf = aSrf; vTint = iTint;   // the whole part of the last number says how battered this one is
#ifndef RING
  vWorn = whole < ${STAGE}.0 ? whole : 0.0; vTint.a = fract(iTint.a);
#endif
#ifdef YARN
  vO = vec3(aAlong.xy, 0.0);
#endif
#ifdef KIT
  vLoc = aLoc;
#endif
  gl_Position = project(vP);
#endif
}`;
export const SHADOW_FS = `void main() {}`;

export const OBJECT_FS = `
${CAMERA}
${STUDIO}
in vec3 vP, vN, vO, vON; in vec4 vCol, vSrf; flat in vec4 vTint; flat in float vWorn;
#ifdef KIT
in vec4 vLoc;
#endif
uniform sampler2D uWear, uCard, uFelt, uSand, uFilm;
out vec4 color;
vec4 around(sampler2D t, vec3 p, vec3 n) {   // a picture wrapped round a shape from three sides
#ifdef LITE
  vec3 a = abs(n); return texture(t, a.y > max(a.x, a.z) ? p.xz + 0.37 : a.x > a.z ? p.yz : p.xy + 0.71);   // or from the nearest one only
#endif
  vec3 w = pow(abs(n), vec3(4.0)); w /= w.x + w.y + w.z;
  return texture(t, p.yz) * w.x + texture(t, p.xz + 0.37) * w.y + texture(t, p.xy + 0.71) * w.z;
}
vec3 bumped(vec3 n, float h) {   // tilt the surface by a height known at this pixel and its neighbours
  vec3 dx = dFdx(vP), dy = dFdy(vP), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1);
  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * n - g + 1e-9 * n);
}
void main() {
  vec3 n = normalize(vN), v = toEye(vP), flatN = n; Surface s; s.glow = vec3(0.0); s.wrap = 0.08; s.coat = 0.0; s.shine = 1.0;
  float seed = vTint.a, open = vSrf.z;
#if defined(PLASTIC) || defined(WOOD) || defined(THING)
  // moulded plastic with dabs of paint. Millimetres: 1 unit of vO is 1 mm
  vec3 at = vO / 64.0 + vec3(seed * 7.31, seed * 3.77, seed * 5.13);
  vec4 w = around(uWear, at, vON), w2 = around(uWear, at * 2.3 + 0.4, vON);
  float edge = (vSrf.w - 0.5) * 2.0, detail = clamp(uCam.w * 9.0 - 0.15, 0.0, 1.0);
  vec3 plastic = vTint.rgb * (0.93 + 0.14 * fract(seed * 17.0));
  plastic *= 0.94 + 0.12 * w2.a;                                                                          // the melt never mixes quite evenly
#ifdef WOOD
  float ring = sin((vO.y * 0.9 + vO.z * 1.7 + w2.a * 5.0 + texture(uCard, vec2(vO.x * 0.006, vO.y * 0.05 + vO.z * 0.03) + seed).b * 5.0) * 1.6); plastic = vTint.rgb * (0.86 + 0.14 * ring) * (0.75 + 0.5 * texture(uCard, vec2(vO.x * 0.008, (vO.y + vO.z) * 0.05) + seed).b);
#endif
  float cover = smoothstep(0.42, 0.54, vCol.a + (w2.a - 0.5) * 0.30);                                      // a hand-held brush
  float chip = smoothstep(0.74, 0.79, edge * 0.42 + w.a * 0.60 + w2.g * 0.25 + (vTint.a - 0.5) * 0.16 + vWorn * 0.055), painted = cover * (1.0 - chip);
  vec3 paint = lin(vCol.rgb) * (0.90 + 0.2 * w2.a);
  s.base = mix(plastic, paint, painted); s.metal = vSrf.y * painted; s.rough = mix(0.235, vSrf.x, painted); s.coat = 0.55 * (1.0 - painted);
#ifdef WOOD
  s.rough = mix(0.62, vSrf.x, painted); s.coat = 0.0;
#endif
  float scratch = smoothstep(0.35 - vWorn * 0.07, 0.9 - vWorn * 0.10, w.g) * 0.8, rub = smoothstep(0.35, 0.95, edge) * (0.35 + w.a);
  s.base = mix(s.base, s.base * 0.72 + vec3(0.20), clamp(scratch * 0.35 + rub * 0.30 * (1.0 - painted), 0.0, 0.6));  // stress whitening and scuffs
  s.rough = clamp(s.rough + w.r * 0.24 + scratch * 0.25 + rub * 0.12, 0.12, 0.95);
  float seamAt = vO.z + (w2.a - 0.5) * 0.10, seam = 0.0;
#ifdef PLASTIC
  seam = exp(-pow(seamAt / 0.15, 2.0)) * step(2.4, vO.y);   // where the two halves of the mould met
#endif
  float height = seam * 0.0022 - chip * cover * 0.0012 + (w2.a - 0.5) * 0.0010;
  n = bumped(n, height * detail);
  float up = max(flatN.z, 0.0), dust = clamp(w.b * 1.3 * up + smoothstep(0.55, 0.05, open) * up * 0.40, 0.0, 1.0) * 0.55;
  s.base = mix(s.base, vec3(0.46, 0.42, 0.36), dust); s.rough = mix(s.rough, 0.95, dust); s.metal *= 1.0 - dust;
  s.glow = plastic * plastic * 0.16 * (1.0 - painted) * pow(1.0 - max(dot(n, v), 0.0), 2.0);                // light creeping through thin edges
  s.wrap = mix(0.20, 0.08, painted);
#elif defined(KIT)
  // things built from blocks, card, tin and string. vLoc: millimetres along the part's own grain, and what it is made of
  int code = int(vLoc.w + 0.5), mat = code & 15; bool coat = (code & 32) != 0; vec3 q = vLoc.xyz + vec3(seed * 31.0, 0.0, seed * 23.0);
  vec4 w = around(uWear, q / 64.0, vON), w2 = around(uWear, q / 27.0 + 0.4, vON);
  float detail = clamp(uCam.w * 9.0 - 0.15, 0.0, 1.0), edge = clamp((vSrf.w - 0.5) * 2.0, 0.0, 1.0), height = 0.0, up = max(flatN.z, 0.0), dusty = 0.5;
  vec3 c = lin(vCol.rgb); if ((code & 16) != 0) c *= vTint.rgb * (0.95 + 0.10 * fract(seed * 17.0));
  float chip = coat ? smoothstep(0.75, 0.80, edge * 0.40 + w.a * 0.58 + w2.g * 0.28 + (seed - 0.5) * 0.14 + vWorn * 0.05) : 0.0, scratch = smoothstep(0.35 - vWorn * 0.07, 0.9 - vWorn * 0.10, w.g) * 0.8;
  s.metal = 0.0; s.rough = vSrf.x;
  if (mat == 1 || mat == 13) {   // wood, bare or painted; 13 is scored across like shingles
    float line = texture(uCard, vec2(q.x * 0.006, (q.y + q.z * 0.8) * 0.052) + seed).b, ring = sin((q.y * 0.9 + q.z * 1.6 + w2.a * 5.0 + line * 5.0) * 1.5);
    vec3 bare = (coat ? vec3(0.60, 0.40, 0.215) : c) * (0.88 + 0.12 * ring) * (0.72 + 0.56 * line); height = (line - 0.5) * (coat ? 0.0011 : 0.0022);
    if (coat) { s.base = mix(c * (0.90 + 0.12 * line + 0.10 * w2.a), bare, chip); s.rough = mix(vSrf.x, 0.65, chip); s.coat = 0.30 * (1.0 - chip); height -= chip * 0.0012; } else { s.base = bare * (1.0 + 0.16 * edge); s.coat = 0.08; }
    if (mat == 13) { float row = fract(q.y / 3.1), cut = smoothstep(0.0, 0.22, row), up2 = fract(q.z / 7.2 + 0.5 * mod(floor(q.y / 3.1), 2.0)); float side = smoothstep(0.0, 0.06, up2) * smoothstep(1.0, 0.94, up2); s.base *= mix(1.0, mix(0.55, 1.06 - 0.10 * row, cut) * mix(0.80, 1.0, side), 0.35 + detail * 0.45) * (0.92 + 0.16 * fract(sin(dot(vec2(floor(q.y / 3.1), floor(q.z / 7.2 + 0.5 * mod(floor(q.y / 3.1), 2.0))), vec2(12.98, 78.23))) * 43758.5)); height += cut * 0.004 * detail; }
  } else if (mat == 2) {   // brown card: pulp fibres, the flutes just showing through, pale worn corners
    vec4 f = around(uCard, q / 48.0, vON); float flute = sin(q.x * 1.45); height = flute * 0.0022 + (f.b - 0.5) * 0.002;
    s.base = c * (0.72 + 0.56 * f.b) * (1.0 + flute * 0.05) * (1.0 + 0.35 * edge); s.base = mix(s.base, vec3(0.52, 0.40, 0.27), smoothstep(0.66, 0.74, edge * 0.5 + w.a * 0.6) * 0.5 * float((code & 16) != 0 || coat)); s.coat = 0.0;
  } else if (mat == 3) {   // metal: bare tin, or painted die-cast with the zinc showing where the paint has gone
    if (coat) { s.base = mix(c * (0.94 + 0.12 * w2.a), vec3(0.62, 0.62, 0.61), chip); s.metal = chip; s.rough = mix(vSrf.x, 0.36, chip); s.coat = 0.75 * (1.0 - chip); height = -chip * 0.0016; }
    else { s.base = c * (0.95 + 0.2 * w2.a); s.metal = 0.72; }
  } else if (mat == 4) { s.base = c * 0.55; s.coat = 1.0; s.glow = c * 0.22; dusty = 0.7;   // clear plastic
  } else if (mat == 5) { vec4 f = around(uFelt, q / 40.0, vON); float weave = sin(q.x * 7.0) * sin(q.y * 7.0); s.base = c * (0.62 + 0.76 * f.b) * (1.0 + 0.10 * weave * detail); s.wrap = 0.35; s.glow = c * 0.10; n = normalize(n + vec3(f.rg - 0.5, 0.0) * 0.5 * detail); s.coat = 0.0;
  } else if (mat == 6 || mat == 12) {   // printed paper: flat ink, white fibres at worn edges. 12: a sheet of printed bricks
    vec4 f = around(uCard, q / 40.0, vON); vec3 ink = c;
    if (mat == 12) { vec2 b = abs(vON.y) > 0.7 ? q.xz : abs(vON.x) > 0.7 ? q.zy : q.xy; float row = floor(b.y / 2.0); vec2 k = vec2(fract(b.x / 4.6 + 0.5 * mod(row, 2.0)), fract(b.y / 2.0)); float joint = 1.0 - smoothstep(0.03, 0.09, min(k.x, 1.0 - k.x) * 2.2) * smoothstep(0.06, 0.16, min(k.y, 1.0 - k.y)); float one = fract(sin(dot(vec2(floor(b.x / 4.6 + 0.5 * mod(row, 2.0)), row), vec2(12.98, 78.23))) * 43758.5); ink = mix(c * (0.72 + 0.56 * one), vec3(0.50, 0.43, 0.35), joint * mix(0.30, 0.75, detail)); }
    s.base = mix(ink * (0.86 + 0.28 * f.b), vec3(0.72, 0.68, 0.60), smoothstep(0.70, 0.82, edge * 0.55 + w.a * 0.55)); s.coat = 0.22; height = (f.b - 0.5) * 0.0008;
  } else if (mat == 7) { s.base = c * (0.8 + 0.4 * w2.a); s.coat = 0.0;                      // rubber
  } else if (mat == 8) { vec4 f = around(uSand, q / 26.0, vON); s.base = c * mix(0.38, 1.35, smoothstep(0.18, 0.55, f.b * 0.6 + f.a * 0.5)); n = normalize(n + vec3(f.rg - 0.5, 0.0) * 0.5); s.coat = 0.0;   // cork
  } else if (mat == 9) { float ply = abs(sin(q.y * 2.6 + atan(vON.z, vON.x) * 1.0)); s.base = c * (0.45 + 0.75 * ply); s.wrap = 0.3; s.coat = 0.0;   // string and twine
  } else if (mat == 10) { vec4 f = around(uSand, q / 22.0, vON); s.base = c * mix(0.45, 1.4, f.b); n = normalize(n + vec3(f.rg - 0.5, 0.0) * 1.2); s.coat = 0.0;   // sand on glue
  } else if (mat == 11) { s.base = c; s.wrap = 0.5; s.glow = c * 0.12; s.coat = 0.15;         // wax
  } else if (mat == 14) {   // corrugated: card or tin pressed into waves
    float wave = sin(q.x * 2.1); vec4 f = around(uCard, q / 48.0, vON); height = wave * 0.012; s.base = c * (0.80 + 0.40 * f.b) * mix(0.86 + 0.18 * wave, 0.95, 1.0 - detail); s.coat = coat ? 0.4 : 0.0;
  } else if (mat == 15) { float rim = 1.0 - max(dot(n, v), 0.0); s.base = c * 0.4; s.coat = 1.0; s.glow = c * (2.6 + 3.0 * rim * rim); dusty = 0.0;   // clear plastic lit from inside
  } else { s.base = c * (0.94 + 0.12 * w2.a); s.coat = 0.55; s.wrap = 0.18; s.glow = c * c * 0.14 * pow(1.0 - max(dot(n, v), 0.0), 2.0); s.base = mix(s.base, s.base * 0.72 + vec3(0.18), clamp(edge * (0.2 + w.a) * 0.5, 0.0, 0.5)); }   // moulded plastic
  if (vWorn > 0.0 && mat != 15) s.base = mix(s.base, s.base * 0.28 + vec3(0.012), clamp(smoothstep(0.62 - vWorn * 0.05, 0.86, w2.a + (w.a - 0.5) * 0.4) * vWorn * 0.26, 0.0, 0.8));   // soot
  if (mat <= 4) { s.base = mix(s.base, s.base * 0.75 + vec3(0.17), scratch * 0.22); s.rough = clamp(s.rough + w.r * 0.20 + scratch * 0.2, 0.05, 0.95); }
  n = bumped(n, height * detail);
  float dust = clamp(w.b * 1.2 * up + smoothstep(0.60, 0.15, open) * up * 0.35, 0.0, 1.0) * dusty; s.base = mix(s.base, vec3(0.46, 0.42, 0.36), dust); s.rough = mix(s.rough, 0.95, dust); s.metal *= 1.0 - dust; s.coat *= 1.0 - dust;
#elif defined(BRUSH)
  // bristles of dyed fibre twisted into wire, with a dusting of white on the tips
  float tip = vSrf.x; vec3 t = vTint.rgb * (0.72 + 0.56 * vSrf.w) * mix(0.55, 1.15, tip);
  s.base = mix(t, vec3(0.78, 0.80, 0.80), vCol.a * smoothstep(0.80, 1.0, tip) * 0.28); if (vCol.r < 0.5) s.base = vec3(0.30, 0.20, 0.12);
  s.rough = 0.62; s.metal = 0.0; s.wrap = 0.45; n = normalize(n + vec3(0.0, -0.1, 0.45));
#elif defined(FOAM)
  // clumps of ground foam glued to a peg
  vec4 f = around(uSand, vO / 34.0 + seed, vON), g = around(uSand, vO / 13.0 + seed, vON); float h = f.a * 0.62 + g.a * 0.38, wood = step(0.5, vCol.a);
  vec3 crumb = vTint.rgb * mix(0.34, 1.75, smoothstep(0.22, 0.72, h)) * mix(vec3(0.82, 0.92, 0.7), vec3(1.2, 1.1, 0.8), smoothstep(0.3, 0.8, f.b));
  s.base = mix(crumb, lin(vCol.rgb) * (0.8 + 0.4 * f.b), wood); n = normalize(n + vec3(f.rg - 0.5, 0.0) * mix(1.9, 0.12, wood) + vec3(0.0, g.rg - 0.5) * (1.0 - wood)); s.rough = mix(0.95, 0.5, wood); s.metal = 0.0; s.wrap = 0.25;
  open *= mix(0.55 + 0.6 * h, 1.0, wood);
#elif defined(COTTON)
  // cotton wool: soft, nearly white, light passing right through the edges
  vec4 f = around(uFelt, vO / 30.0 + seed, vON), g = around(uWear, vO / 40.0 + seed, vON);
  s.base = vTint.rgb * (0.74 + 0.36 * f.b) * (0.86 + 0.2 * g.a); n = normalize(n + vec3(f.rg - 0.5, 0.0) * 1.4 + vec3(0.0, g.a - 0.5, 0.3)); s.rough = 0.98; s.metal = 0.0; s.wrap = 0.75; open = mix(open, 1.0, 0.35);
  s.glow = vTint.rgb * vec3(0.55, 0.48, 0.40) * pow(1.0 - max(dot(flatN, v), 0.0), 2.0);
#elif defined(PAPER)
  // brown packing paper: hard little creases with flat faces between, worn pale along the folds; the tops dry-brushed white
  vec4 f = around(uCard, vO / 60.0 + seed, vON), k = around(uFilm, vO / 88.0 + seed * 3.0, vON); float worn = pow(k.b, 2.0), dry = smoothstep(0.46, 0.70, vSrf.w * 0.46 + f.b * 0.26 + (vO.y - 25.0) * 0.016 + (k.r - 0.5) * 0.3) * vCol.a;
  s.base = mix(vTint.rgb * (0.66 + 0.68 * f.b) * (1.0 + worn * 0.55), vec3(0.60, 0.585, 0.55), dry * 0.9); s.rough = 0.80; s.metal = 0.0; s.wrap = 0.12;
  vec2 ks = (k.rg - 0.5) * 1.15 * vCol.a + (f.rg - 0.5) * 0.35; n = normalize(n + vec3(ks.x, ks.y * 0.8, ks.y));
#elif defined(RING)
  color = vec4(vTint.rgb, 1.0); return;
#elif defined(YARN)
  // two-ply wool: vO.x runs along the yarn, vO.y round it
  float turnAt = vO.x * 13.0 + vO.y, ply = abs(sin(turnAt)), near = clamp(uCam.w * 9.0, 0.0, 1.0); vec4 f = texture(uCard, vec2(vO.x * 1.5, turnAt * 0.23)), f2 = texture(uFelt, vec2(vO.x * 0.9, vO.y * 0.12));
  float strand = clamp(0.5 + (f.b - 0.45) * 1.7 + (f2.b - 0.5) * 0.9, 0.0, 1.0);
  s.base = mix(vTint.rgb * 1.15, vTint.rgb * mix(0.42, 1.15, sqrt(ply)) * mix(0.45, 1.5, strand) + vec3(0.03) * smoothstep(0.7, 1.0, strand), vCol.a); s.rough = 0.95; s.metal = 0.0; s.wrap = 0.35; open *= mix(1.0, 0.35 + 0.65 * sqrt(ply), vCol.a);
  if (vCol.a > 0.5) { n = bumped(n, (sqrt(ply) * 0.030 + strand * 0.004) * near); n = normalize(n + vec3(f.rg - 0.5, 0.0) * 0.8 * near); }
#endif
  s.open = open;
  float sh = shadow(vP, flatN); vec3 seen = lit(s, vP, n, flatN, v, sh);
#if defined(BRUSH) || defined(FOAM) || defined(YARN)
  seen += s.base * KEY * 0.10 * pow(1.0 - max(dot(flatN, v), 0.0), 2.0) * sh;   // fuzz catching the light
#endif
  color = vec4(seen, 1.0);
}`;

// ------------------------------------------------------------------ the board: felt and sand on card, cellophane sea, table
export const GROUND_VS = `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor;   // aPos: tile column, tile row, height
${CAMERA}
out vec3 vP, vN; out vec2 vT;
#ifdef SHADOW
uniform mat4 uShade;
#endif
void main() {
  vT = aPos.xy; vP = vec3(aPos.x, -aPos.y / uLens.x, aPos.z); vN = aNor;
#ifdef SHADOW
  gl_Position = vec4((uShade * vec4(vP, 1.0)).xyz * 2.0 - 1.0, 1.0);
#else
  gl_Position = project(vP);
#endif
}`;

export const GROUND_FS = `
${CAMERA}
${STUDIO}
in vec3 vP, vN; in vec2 vT;
uniform sampler2D uField, uWear, uFelt, uSand, uFilm, uCard, uDye; uniform vec3 uDyeBox, uRug;
uniform vec4 uFieldBox;      // where the field lies: offset and 1 / size, in tiles
uniform float uTime;
out vec4 color;
vec4 field(vec2 t) { return texture(uField, (t + uFieldBox.xy) * uFieldBox.zw); }
vec2 snip(vec2 t) { return vec2(texture(uWear, t * 0.11).a, texture(uWear, t * 0.11 + 0.5).a) * 0.30 - 0.15; }
// how far inside a cut sheet this point is, in tiles
float inside(float f, float f1, float f2) { return (f - 0.5) / max(length(vec2(f1 - f, f2 - f)) * 16.0, 0.45); }
#if defined(LAND)
// the shade a sheet throws on what lies beside it
void under(float d, float past, inout Surface s) { s.base *= 1.0 - 0.55 * smoothstep(0.5, 0.56, past) * step(d, 0.0); s.base *= 1.0 - 0.50 * exp(min(d, 0.0) * 22.0); }
void sheetOf(int k, float d, vec2 down, vec2 m, vec2 gx, vec2 gy, float lod, float lie, inout Surface s, inout vec3 n, inout vec3 glow) {
  float a = k == 0 ? 0.35 : k == 1 ? 1.9 : 2.7; mat2 R = mat2(cos(a), sin(a), -sin(a), cos(a)) * 0.26; vec2 q = R * m; gx = R * gx; gy = R * gy;
  vec3 dye = k == 0 ? vec3(0.074, 0.158, 0.044) : k == 1 ? vec3(0.215, 0.168, 0.062) : vec3(0.026, 0.088, 0.040);
  vec4 w = textureGrad(uFelt, q, gx, gy), w2 = textureGrad(uFelt, q * 0.21 + 0.4, gx * 0.21, gy * 0.21);
  vec2 l = q * 0.12 + a; vec2 lx = gx * 0.12, ly = gy * 0.12; float limp = textureGrad(uWear, l, lx, ly).a, limp1 = textureGrad(uWear, l + vec2(0.004, 0.0), lx, ly).a, limp2 = textureGrad(uWear, l + vec2(0.0, 0.004), lx, ly).a;
  float hair = w.b - 0.5; vec3 c = dye * max(0.16, 1.0 + (w2.b - 0.5) * 0.9 + hair * mix(1.0, 2.3, lod)) * (0.78 + 0.44 * w2.a) * (0.86 + 0.28 * limp); c = mix(c, vec3(dot(c, vec3(0.35, 0.45, 0.2))) * vec3(1.10, 1.06, 0.80) * 1.3, smoothstep(0.12, 0.42, hair) * 0.45 * lod);   // stray undyed fibres
  vec2 fold = m / vec2(8.3, 10.9) + vec2(limp - 0.5) * 0.03 + float(k) * 0.37, near = (fract(fold) - 0.5) * vec2(8.3, 10.9), soft = exp(-near * near * 40.0) * near * 6.0;   // shop folds
  vec3 fn = vec3((w.rg - 0.5) * (0.6 + 0.8 * lod) + (w2.rg - 0.5) * 0.5 + vec2(limp - limp1, limp - limp2) * 8.0 + soft * 0.8, 1.0);
  float hem = exp(-max(d, 0.0) * 13.0), cut = smoothstep(0.045, 0.0, d) * max(0.0, normalize(down + 1e-6).y * -0.5 + 0.5); fn.xy += normalize(down + 1e-6) * hem * 0.9; c = mix(c * (1.0 + hem * 0.35), c * 1.9 + 0.02, cut * 0.6);   // the cut edge: thicker, paler, rolling over
  s.base = mix(s.base, c, lie); n = normalize(mix(n, normalize(fn), lie)); s.rough = 0.97; s.wrap = mix(s.wrap, 0.25, lie); glow = mix(glow, c * 0.9, lie);
}
#endif
void main() {
  vec3 v = toEye(vP), n = normalize(vN), g = n; Surface s; s.glow = vec3(0.0); s.metal = 0.0; s.coat = 0.0; s.wrap = 0.05; s.open = 1.0; s.shine = 1.0; s.rough = 0.9;
  vec2 m = vP.xy;   // tabletop position
#if defined(WALL)
  // the cut edge of three sheets of corrugated card
  float ply = 0.105, z = -vP.z - 0.012, k = floor(z / ply), h = fract(z / ply), along = mod(k, 2.0) < 0.5 ? m.x : m.y; float facing = mod(k, 2.0) < 0.5 ? abs(n.y) : abs(n.x);
  float wave = 0.5 + 0.34 * sin(along * 62.0 + k * 2.0), line = 1.0 - smoothstep(0.07, 0.17, abs(h - wave) / (1.0 + 1.2 * abs(cos(along * 62.0 + k * 2.0)))), liner = 1.0 - smoothstep(0.09, 0.15, min(h, 1.0 - h));
  float px = fwidth(along) * 62.0; float solid = max(max(line * smoothstep(0.25, 0.7, facing), liner), smoothstep(1.2, 3.2, px) * 0.45); if (z < 0.0) solid = 1.0;
  vec4 c = texture(uCard, vec2(along * 1.3, vP.z * 2.0 + k * 0.3));
  s.base = vec3(0.50, 0.335, 0.19) * (0.72 + 0.56 * c.b) * mix(0.30, 1.0, solid); s.open = mix(0.35, 0.95, solid) * smoothstep(-0.40, -0.05, vP.z);
  n = normalize(n + vec3(c.rg - 0.5, 0.0) * 0.5);
#elif defined(SEA)
  // painted card under blue cellophane, pulled tight
  float near = clamp(uCam.w * 9.0 - 0.25, 0.0, 1.0); vec2 sway = vec2(sin(uTime * 0.21), cos(uTime * 0.17)) * 0.010;
  vec4 a = texture(uFilm, m * 0.046 + sway), b = texture(uFilm, m.yx * 0.131 + 0.37 - sway * 1.7), c = texture(uCard, m * 0.35);
  float shore = field(vT).r, deep = texture(uField, (vT + uFieldBox.xy) * uFieldBox.zw, 4.5).r;
  vec2 slope = (a.rg - 0.5) * 0.34 + (b.gr - 0.5) * 0.15; n = normalize(vec3(slope, 1.0));
  vec3 paint = mix(vec3(0.010, 0.070, 0.165), vec3(0.036, 0.235, 0.315), smoothstep(0.02, 0.62, deep * 1.35 + (a.a - 0.5) * 0.45));
  s.base = paint * (0.84 + 0.32 * c.b) * (1.0 - 0.20 * a.b - 0.10 * b.b); s.rough = 0.34; s.shine = 0.10; s.open = 0.55 + 0.45 * smoothstep(0.55, 0.12, shore);
  float shs = shadow(vP, g); vec3 sea = lit(s, vP, n, g, v, shs);
  // the window, stretched along the folds: a wide soft sheen and a narrow bright one
  vec2 crisp = slope - (texture(uFilm, m * 0.046 + sway, 4.5).rg - 0.5) * 0.34;   // only the folds themselves: the slow swell of the sheet would flash white all at once
  vec3 n2 = normalize(vec3(slope * 1.5 + uSun.xy * 0.10, 1.0)), n3 = normalize(vec3(crisp * 4.2 + uSun.xy * 0.10, 1.0)); vec3 sheen = windowSeen(reflect(-v, n2), 0.42) * vec3(0.30, 0.62, 0.95) * 0.011 + windowSeen(reflect(-v, n3), 0.11) * vec3(0.72, 0.90, 1.0) * 0.013;
  sea += sheen * mix(0.45, 1.0, near) * (0.25 + 0.75 * shs); sea += KEY * vec3(0.7, 0.9, 1.0) * (pow(a.b, 2.0) * 0.045 + pow(b.b, 2.0) * 0.020) * mix(0.35, 1.0, near) * shs;
#ifdef LAMP
  color = vec4(sea, 0.0); return;   // marked for the mirror (see FOCUS_FS)
#endif
  color = vec4(sea, 1.0); return;
#elif defined(TABLE)
  // a woven rug: thick loops in rows, a lighter stripe now and then, trodden flat in places
  float row = m.y * 7.0, along = m.x * 9.0 + floor(row) * 0.5, loop = abs(sin(along * 3.1416)) * abs(sin(row * 3.1416)); vec4 f = texture(uFelt, m * 0.21), w = texture(uWear, m * 0.05); float near = clamp(uCam.w * 9.0 - 0.2, 0.0, 1.0);
  float across = abs(fract(m.y / 13.0 + 0.2) - 0.5), band = smoothstep(0.45, 0.46, across) + smoothstep(0.38, 0.385, across) * (1.0 - smoothstep(0.40, 0.405, across));
  s.base = mix(uRug, uRug * 0.55 + vec3(0.13, 0.105, 0.072), band * 0.6) * mix(0.9, 0.45 + 0.85 * sqrt(loop), 0.4 + 0.6 * near) * (0.7 + 0.6 * f.b) * (0.8 + 0.4 * w.a); s.rough = 0.98; s.wrap = 0.3;
  n = normalize(n + vec3(f.rg - 0.5, 0.0) * 0.8 + vec3(cos(along * 3.1416) * 0.3, cos(row * 3.1416) * 0.3, 0.0) * near);
#else
  // sand glued to card, with sheets of felt laid on top
  vec2 e = vec2(0.0625, 0.0), t = vT + snip(vT) * 0.5; vec4 f = field(t), fx = field(t + e.xy), fy = field(t + e.yx);
  float land = inside(f.r, fx.r, fy.r), grass = inside(f.g, fx.g, fy.g), wood = inside(f.b, fx.b, fy.b), rise = inside(f.a, fx.a, fy.a);
  float lod = clamp(uCam.w * 9.0, 0.0, 1.0);
  // card rim
  vec4 c = texture(uCard, m * 0.55); s.base = vec3(0.56, 0.385, 0.225) * (0.78 + 0.44 * c.b); n = normalize(vec3((c.rg - 0.5) * 0.35, 1.0));
  // sand: strewn thinner towards the rim, blown into low ripples
  vec4 a = texture(uSand, m * 0.44), a2 = texture(uSand, m * 0.13 + 0.3); float dune = texture(uWear, m * 0.045).a, bank = clamp((land - 0.06) / 0.16, 0.0, 1.0), have = smoothstep(0.0, 0.12, bank * 1.15 - a.a * 0.85 - 0.05);
  vec3 grit = mix(vec3(0.17, 0.105, 0.050), vec3(0.60, 0.44, 0.245), clamp(a.b * 0.75 + a2.b * 0.35 - 0.05, 0.0, 1.0)) * (0.86 + 0.28 * dune);
  vec3 sn = normalize(vec3((a.rg - 0.5) * 2.0 + (a2.rg - 0.5) * 1.1, 1.0)); s.base = mix(s.base, grit, have); n = normalize(mix(n, sn, have));
  // sheets of felt: grass, then hills, then woods on top. A pixel shows the top sheet and, along its cut edge, the one under it
  vec2 thrown = -uSun.xy / uSun.z * vec2(1.0, -uLens.x) * 0.055; vec4 fc = field(t - thrown);
  vec3 d = vec3(grass, rise, wood), past = vec3(fc.g, fc.a, fc.b), glow = vec3(0.0); float aa = max(fwidth(vT.x) * 0.7, 0.004);
  vec2 down[3] = vec2[3](vec2(f.g - fx.g, fy.g - f.g), vec2(f.a - fx.a, fy.a - f.a), vec2(f.b - fx.b, fy.b - f.b));
  vec2 gx = dFdx(m), gy = dFdy(m); int top = d.z > -aa ? 2 : d.y > -aa ? 1 : d.x > -aa ? 0 : -1, low = top > 1 && d.y > 0.0 ? 1 : top > 0 && d.x > 0.0 ? 0 : -1;
  if (low >= 0 && d[top] < aa) sheetOf(low, d[low], down[low], m, gx, gy, lod, 1.0, s, n, glow);
  for (int i = max(low, 0); i < 3; i++) if (i > low && i <= max(top, 0) && d[i] < aa) under(d[i], past[i], s);
  if (top >= 0) sheetOf(top, d[top], down[top], m, gx, gy, lod, smoothstep(-aa, aa, d[top]), s, n, glow);
  for (int i = top + 1; i < 3; i++) under(d[i], past[i], s);
  // the owner's colour, rubbed into the felt like chalk
  vec4 rub = texture(uDye, vT * uDyeBox.xy); if (rub.a > 0.01 && uDyeBox.z > 0.5 && vT.x > 0.0 && vT.y > 0.0 && vT.x * uDyeBox.x < 1.0 && vT.y * uDyeBox.y < 1.0) { vec3 dye = rub.rgb * rub.rgb; float grey = dot(s.base, vec3(0.3, 0.5, 0.2)), k = clamp(rub.a * (0.75 + (texture(uWear, m * 0.07).a - 0.5) * 0.9), 0.0, 0.85) * 0.54; s.base = mix(s.base, dye * (grey * 4.2 + 0.02), k); }
  vec4 lint = texture(uWear, m * 0.31); s.base = mix(s.base, vec3(0.62, 0.58, 0.50), smoothstep(0.45, 0.95, lint.b) * 0.5);   // lint
#endif
  float sh = shadow(vP, g); vec3 col = lit(s, vP, n, g, v, sh);
#if defined(LAND)
  col += glow * KEY * 0.035 * (0.25 + 0.75 * sh);   // loose fibres standing up in the light
#endif
  color = vec4(col, 1.0);
}`;

// ------------------------------------------------------------------ the lens
export const SCREEN_VS = `out vec2 uv; void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

// shade in corners and under things, from the depth picture (half size)
export const AO_FS = `
in vec2 uv; uniform sampler2D uDepth; uniform vec4 uCam, uLens; uniform vec2 uPixel; out vec4 color;
vec3 at(vec2 q) { float d = (texture(uDepth, q).r * 2.0 - 1.0) / uLens.w; vec2 s = (q * 2.0 - 1.0) / uCam.zw; return vec3(s, -d); }   // right, up, towards the eye
float hash(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  vec2 uv = clamp(uv, uPixel * 1.6, 1.0 - uPixel * 1.6); vec3 p = at(uv), r = at(uv + vec2(uPixel.x, 0.0)), l = at(uv - vec2(uPixel.x, 0.0)), u = at(uv + vec2(0.0, uPixel.y)), d = at(uv - vec2(0.0, uPixel.y));
  vec3 dx = abs(r.z - p.z) < abs(p.z - l.z) ? r - p : p - l, dy = abs(u.z - p.z) < abs(p.z - d.z) ? u - p : p - d, n = normalize(cross(dx, dy));
  float a = hash(gl_FragCoord.xy) * 6.2832, sum = 0.0;
  for (int i = 0; i < 20; i++) {
    float k = (float(i) + 0.5) / 20.0, t = float(i) * 2.39996 + a, far = mix(0.05, 0.62, k * k); vec2 o = vec2(cos(t), sin(t)) * far;
    vec2 w2 = uv + o * uCam.zw * 0.5; vec3 q = at(w2) - p; if (w2 != clamp(w2, vec2(0.004), vec2(0.996))) continue; float dist = length(q) + 1e-4;
    sum += max(dot(n, q) / dist - 0.12, 0.0) * smoothstep(1.3, 0.2, dist);
  }
  color = vec4(clamp(1.0 - sum / 20.0 * 2.3, 0.0, 1.0), 0.0, 0.0, 1.0);
}`;
export const AO_BLUR_FS = `
in vec2 uv; uniform sampler2D uSrc, uDepth; uniform vec2 uStep; uniform vec4 uLens; out vec4 color;
void main() {
  float z = texture(uDepth, uv).r, sum = 0.0, w = 0.0;
  for (int i = -4; i <= 4; i++) { vec2 q = uv + uStep * float(i); float k = exp(-float(i * i) * 0.09) * max(0.0, 1.0 - abs(texture(uDepth, q).r - z) * 2.0 / uLens.w * 4.0); sum += texture(uSrc, q).r * k; w += k; }
  color = vec4(sum / max(w, 1e-4));
}`;
// light times corner shade, with the size of each point's blur in alpha (pixels of the full picture)
export const FOCUS_FS = `
in vec2 uv; uniform sampler2D uSrc, uDepth, uAo; uniform vec4 uLens; uniform vec4 uFocus; out vec4 color;   // focus: depth, sharp half-width, blur per tile, most
#ifdef LAMP
uniform vec4 uCam; uniform sampler2D uFilm; uniform float uTime; const float SEA = -0.36;
float nearAt(vec2 q) { return -(textureLod(uDepth, q, 0.0).r * 2.0 - 1.0) / uLens.w; }
// What stands at the water's edge, upside down in the cellophane. The camera looks down at almost 45 degrees, so a
// reflected line of sight runs straight up the picture at nearly the same distance: one short walk finds what it meets.
vec3 mirrored(vec3 c, float wet) {
  vec2 s = (uv * 2.0 - 1.0) / uCam.zw; float n0 = nearAt(uv); vec2 m = vec2(s.x + uCam.x, (s.y - uCam.y - SEA * uLens.y) / uLens.x), sway = vec2(sin(uTime * 0.21), cos(uTime * 0.17)) * 0.010;
  vec2 slope = (texture(uFilm, m * 0.046 + sway).rg - 0.5) * 0.20 + (texture(uFilm, m.yx * 0.131 + 0.37 - sway * 1.7).gr - 0.5) * 0.16;
  vec2 go = vec2(slope.x * 0.9, 1.0) * uCam.zw * 0.5; float rise = uLens.x * uLens.x - uLens.y * uLens.y + slope.y * 0.6, was = 0.02, t = was;
  for (int i = 0; i < 22; i++) {
    float len = 0.045 + was * 0.11; t = was + len; vec2 q = uv + go * t; if (q != clamp(q, vec2(0.002), vec2(0.998))) break; float over = nearAt(q) - (n0 + rise * t);
    if (over > 0.0 && over < len * 1.3 + 0.10) { float a = was, b = t; for (int k = 0; k < 4; k++) { float h = (a + b) * 0.5; if (nearAt(uv + go * h) > n0 + rise * h) b = h; else a = h; } q = uv + go * b; vec4 seen = textureLod(uSrc, q, 0.0); return mix(c, min(seen.rgb, vec3(6.0)) * vec3(0.78, 0.92, 1.0), 0.52 * wet * seen.a * smoothstep(2.9, 0.7, b)); }
    was = t;
  }
  return c;
}
#endif
void main() {
#ifdef LAMP
  vec4 src = texture(uSrc, uv); vec3 c = src.a < 0.98 ? mirrored(src.rgb, 1.0 - src.a) : src.rgb; float ao = texture(uAo, uv).r; c *= mix(vec3(1.0), pow(vec3(ao), vec3(1.10, 1.28, 1.36)), 0.96);
#else
  vec3 c = texture(uSrc, uv).rgb; float ao = texture(uAo, uv).r; c *= mix(vec3(1.0), pow(vec3(ao), vec3(0.88, 1.0, 1.08)), 0.92);
#endif
  float z = -(texture(uDepth, uv).r * 2.0 - 1.0) / uLens.w - uFocus.x, b = max(abs(z) - uFocus.y, 0.0) * uFocus.z;
  color = vec4(min(c, vec3(7.0)), sign(z) * min(b, uFocus.w));
}`;
export const BLUR_FS = `
in vec2 uv; uniform sampler2D uSrc; uniform vec2 uPixel; uniform float uMost, uTaps; out vec4 color;
float hash(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  vec4 mid = texture(uSrc, uv); float own = abs(mid.a), a = hash(gl_FragCoord.xy) * 6.2832, w = 1.0, spread = own; vec3 sum = mid.rgb; int taps = int(uTaps);
  if (uMost < 0.3) { color = mid; return; }
  for (int i = 0; i < taps; i++) {
    float r = sqrt((float(i) + 0.5) / float(taps)) * uMost, t = float(i) * 2.39996 + a; vec4 s = textureLod(uSrc, uv + vec2(cos(t), sin(t)) * r * uPixel, 0.0);
    float size = abs(s.a); if (s.a < mid.a) size = min(size, own * 1.3);              // what lies behind does not smear over what is in front
    float k = smoothstep(r - 0.9, r + 0.9, size); k *= 1.0 + 0.5 * smoothstep(1.0, 5.0, max(s.r, max(s.g, s.b)));   // bright points open into discs
    sum += s.rgb * k; w += k; spread += size * k;
  }
  color = vec4(sum / w, spread / w);   // how blurred the result is, spill from a neighbour included
}`;
// the first pass turns its samples by a pattern that repeats every four pixels: averaging four by four evens it out
export const FILL_FS = `
in vec2 uv; uniform sampler2D uSrc; uniform vec2 uPixel; out vec4 color;
void main() {
  vec4 mid = texture(uSrc, uv); float own = abs(mid.a), w = 0.0; vec3 sum = vec3(0.0); if (own < 0.6) { color = mid; return; }
  for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec4 s = texture(uSrc, uv + vec2(x, y) * uPixel); float k = exp(-abs(s.a - mid.a) * 0.6) + 0.001; sum += s.rgb * k; w += k; }
  color = vec4(mix(mid.rgb, sum / w, smoothstep(0.6, 1.4, own)), mid.a);
}`;
export const PRINT_FS = `
in vec2 uv; uniform sampler2D uSrc, uGlow; uniform vec2 uSize; uniform float uTime, uGrain, uFade; out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() {
  vec2 q = uv - 0.5; float r2 = dot(q * vec2(uSize.x / uSize.y, 1.0), q * vec2(uSize.x / uSize.y, 1.0));
#ifdef LITE
  // straight from the board, with its jagged edges smoothed along their own direction
  vec2 px = 1.0 / uSize; vec3 c = texture(uSrc, uv).rgb; const vec3 Y = vec3(0.3, 0.59, 0.11);
  float a = dot(texture(uSrc, uv + px * vec2(-0.5, 0.5)).rgb, Y), b = dot(texture(uSrc, uv + px * vec2(0.5)).rgb, Y), e = dot(texture(uSrc, uv + px * vec2(-0.5)).rgb, Y), d = dot(texture(uSrc, uv + px * vec2(0.5, -0.5)).rgb, Y), lo = min(min(a, b), min(e, d)), hi = max(max(a, b), max(e, d));
  if (hi - lo > 0.10 * hi + 0.015) { vec2 go = vec2(e + d - a - b, a + e - b - d); go = clamp(go / (min(abs(go.x), abs(go.y)) + 0.03 * (a + b + e + d) + 1e-3), -3.0, 3.0) * px; vec3 near = 0.5 * (texture(uSrc, uv + go * 0.17).rgb + texture(uSrc, uv - go * 0.17).rgb), wide = 0.5 * near + 0.25 * (texture(uSrc, uv + go * 0.5).rgb + texture(uSrc, uv - go * 0.5).rgb); float y2 = dot(wide, Y); c = y2 < lo || y2 > hi ? near : wide; }
#else
  vec3 c = texture(uSrc, uv).rgb;
  vec3 g = textureLod(uGlow, uv, 2.0).rgb * 0.4 + textureLod(uGlow, uv, 3.5).rgb * 0.35 + textureLod(uGlow, uv, 5.0).rgb * 0.25; c = mix(c, g, 0.055);   // light scattered in the lens
#ifdef LAMP
  c += max(textureLod(uGlow, uv, 1.5).rgb - 1.1, 0.0) * 0.16 + max(textureLod(uGlow, uv, 3.2).rgb - 0.8, 0.0) * 0.22;   // and round whatever is very bright
#endif
#endif
  c *= 1.0 - 0.30 * smoothstep(0.12, 0.95, r2);
  c = max(c * 1.02 - 0.010, 0.0); vec3 f = (c * (6.2 * c + 0.5)) / (c * (6.2 * c + 1.7) + 0.06);   // film curve, ends in display values
  float y = dot(f, vec3(0.3, 0.59, 0.11)); 
#ifdef LAMP
  f = mix(vec3(y), f, 1.12);
#else
  f = mix(vec3(y), f, 1.06);
#endif
  f = mix(f, f * vec3(1.02, 1.0, 0.965), 0.8);
  f += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * uGrain * (1.0 - y * 0.6);
  color = vec4(f * uFade * uFade, 1.0);
}`;
