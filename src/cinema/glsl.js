// The film's own lens, light and air. Same surfaces as the game's board, lit and photographed differently.
import { CAMERA as BOARD_CAMERA, OBJECT_FS, OBJECT_VS, STUDIO as BOARD_STUDIO } from '../render3d/shaders.js';

export const CAMERA = `
uniform mat4 uVP; uniform vec3 uEye; uniform vec4 uCam, uLens;
vec4 project(vec3 p) { return uVP * vec4(p, 1.0); }
vec3 toEye(vec3 p) { return normalize(uEye - p); }
`;
export const LAMPS = `
uniform int uLamps; uniform vec4 uLampAt[LAMPS], uLampCol[LAMPS], uLampAim[LAMPS];   // place and reach, colour and size, direction and cosine of the cone (-2: all round)
vec3 lampAt(int i, vec3 p, out vec3 L) { vec3 q = uLampAt[i].xyz - p; float d2 = dot(q, q), d = sqrt(d2); L = q / d; float f = smoothstep(1.0, 0.2, d / uLampAt[i].w) / (d2 + uLampCol[i].w); float c = dot(-L, uLampAim[i].xyz); if (uLampAim[i].w > -1.5) f *= smoothstep(uLampAim[i].w, mix(uLampAim[i].w, 1.0, 0.45), c); return uLampCol[i].rgb * f; }
`;
// the lamp over the table: light only under its shade, weaker the farther it has to go. w: cosine of the edge, 0 when there is no lamp
// uConeAim: which way a searchlight points, and 1; 0 for the lamp, which hangs straight down
const CONE = `uniform vec4 uCone, uConeAim; float pool(vec3 p) { if (uCone.w <= 0.0) return 1.0; vec3 q = uCone.xyz - p; float l = length(q);
  if (uConeAim.w > 0.5) { float c = dot(-q / l, uConeAim.xyz), off = acos(clamp(c, -1.0, 1.0)) / uCone.w; return smoothstep(1.0, 0.55, off) * (0.75 + 0.25 * smoothstep(0.5, 0.0, off)); } return smoothstep(uCone.w - 0.035, uCone.w + 0.055, q.z / l) * min(1.0, uCone.z / l * 1.12); }`;
export const STUDIO = `
uniform vec3 uSun, uSunX, uSunY; uniform mat4 uShade; uniform sampler2DShadow uShadow; uniform sampler2D uShadowDepth; uniform vec4 uShadeSize; uniform vec2 uBias;
uniform vec3 uKey, uUp, uSide, uDown; uniform vec3 uDisc;   // the main light, light from everywhere, size and strength of the main light in reflections; z: how much the room shows
${LAMPS}
#define KEY uKey
uniform float uTick; float hash(vec2 p) { return fract(52.9829189 * fract(dot(p + uTick * 5.588238, vec2(0.06711056, 0.00583715)))); }
${CONE}
float shadow0(vec3 p, vec3 n) {
  vec3 q = (uShade * vec4(p + n * uBias.x, 1.0)).xyz; if (any(lessThan(q, vec3(0.0))) || any(greaterThan(q, vec3(1.0)))) return 1.0;
  float a = hash(gl_FragCoord.xy) * 6.2832; mat2 R = mat2(cos(a), sin(a), -sin(a), cos(a)); float found = 0.0, sum = 0.0, reach = uShadeSize.y * 1.3;
  float wide = max(uShadeSize.x * 1.4, reach * 0.12), lit = 0.0; int taps = int(uShadeSize.w);
#if LOOK > 0
  for (int i = 0; i < LOOK; i++) { float r = sqrt((float(i) + 0.5) / float(LOOK)), t = float(i) * 2.39996; float d = texture(uShadowDepth, q.xy + R * vec2(cos(t), sin(t)) * r * reach).r; if (d < q.z - uBias.y) { found += 1.0; sum += d; } }
  if (found < 0.5) return 1.0;
  wide = clamp((q.z - sum / found) * uShadeSize.z * uShadeSize.y * 0.62, uShadeSize.x * 1.1, reach);
#endif
  for (int i = 0; i < taps; i++) { float r = sqrt((float(i) + 0.5) / float(taps)), t = float(i) * 2.39996 + 1.0; lit += texture(uShadow, vec3(q.xy + R * vec2(cos(t), sin(t)) * r * wide, q.z - uBias.y)); }
  return lit / float(taps);
}
float shadow(vec3 p, vec3 n) { return shadow0(p, n) * pool(p); }
float slab(float u, float half_, float s) { return smoothstep(-s, s, u + half_) - smoothstep(-s, s, u - half_); }
vec3 windowSeen(vec3 r, float rough) { float a = acos(clamp(dot(r, uSun), -1.0, 1.0)), s = 0.02 + rough * 0.22 + rough * rough * 1.7; float m = 1.0 - smoothstep(uDisc.x - s, uDisc.x + s, a), k = uDisc.x / (uDisc.x + s * 0.6); return KEY * uDisc.y * m * k * k; }
vec3 roomSeen(vec3 r, float rough) {
  vec3 c = mix(uDown, mix(uSide, uUp, smoothstep(0.0, 0.7, r.z)), smoothstep(-0.12 - rough, 0.10 + rough, r.z)) * 1.3; c += KEY * 0.045 * pow(max(dot(r, uSun), 0.0), 5.0);
  return c;
}
vec3 roomLight(vec3 n) { return (n.z > 0.0 ? mix(uSide, uUp, n.z) : mix(uSide, uDown, -n.z)) + KEY * 0.035 * max(dot(n, uSun), 0.0); }
struct Surface { vec3 base; float rough, metal, open, coat, wrap, shine; vec3 glow; };
float ggx(float nh, float r) { float a = max(r * r, 0.004), d = nh * nh * (a * a - 1.0) + 1.0; return a * a / (3.1416 * d * d); }
vec3 lit(Surface s, vec3 p, vec3 n, vec3 flatN, vec3 v, float sh) {
  float nv = clamp(dot(n, v), 0.02, 1.0), nl = dot(n, uSun); vec3 r = reflect(-v, n);
  vec3 f0 = mix(vec3(0.045), s.base, s.metal), F = f0 + (max(vec3(1.0 - s.rough), f0) - f0) * pow(1.0 - nv, 5.0);
  float soft = max(0.0, (nl + s.wrap) / (1.0 + s.wrap)), wide = smoothstep(-0.25, 0.35, nl) * 0.10;
  vec3 diffuse = s.base * (1.0 - s.metal) * (KEY * (soft + wide) * mix(vec3(sh), pow(vec3(sh), vec3(0.72, 0.9, 1.0)), 0.6) * 0.86 + roomLight(n) * 1.02 * s.open) * 0.52;
  float hidden = clamp(pow(nv + s.open, exp2(-16.0 * s.rough - 1.0)) - 1.0 + s.open, 0.0, 1.0), seen = mix(sh, 1.0, 0.03);
  vec3 spec = (windowSeen(r, s.rough) * seen * s.shine + roomSeen(r, s.rough) * 0.75) * F * hidden;
  if (s.coat > 0.0) spec += (windowSeen(reflect(-v, flatN), 0.09) * seen + roomSeen(r, 0.1) * 0.6) * (0.04 + 0.6 * pow(1.0 - nv, 5.0)) * s.coat * hidden;
  vec3 more = vec3(0.0); for (int i = 0; i < LAMPS; i++) { if (i >= uLamps) break;
    vec3 L; vec3 c = lampAt(i, p, L); if (max(c.r, max(c.g, c.b)) < 1e-4) continue; float ln = dot(n, L), w = max(0.0, (ln + s.wrap) / (1.0 + s.wrap)); vec3 h = normalize(L + v); float nh = clamp(dot(n, h), 0.0, 1.0), vh = clamp(dot(v, h), 0.0, 1.0); vec3 Fl = f0 + (1.0 - f0) * pow(1.0 - vh, 5.0);
    more += c * (s.base * (1.0 - s.metal) * w * 0.32 * mix(0.5, 1.0, s.open) + (Fl * ggx(nh, max(s.rough, 0.16)) + s.coat * 0.05 * ggx(max(dot(flatN, h), 0.0), 0.20)) * max(ln, 0.0) * 0.30 * hidden);
  }
  vec3 sum = diffuse + spec + more + s.glow * (sh * 0.8 + 0.2) * s.open * min(1.0, (KEY.r + KEY.g) * 0.12 + 0.03); return min(max(sum, vec3(0.0)), vec3(240.0));   // brighter than this and the picture's own numbers run out
}
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
`;
export const CLAY_VS = `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=5) in vec4 aMud;   // aMud: open, wet, phase of the finger ridges, how strongly pressed
${CAMERA}
uniform vec3 uShift; out vec3 vP, vN, vQ; out vec4 vMud;
#ifdef SHADOW
uniform mat4 uShade;
#endif
void main() { vQ = aPos; vP = aPos + uShift; vN = aNor; vMud = aMud;
#ifdef SHADOW
  gl_Position = vec4((uShade * vec4(vP, 1.0)).xyz * 2.0 - 1.0, 1.0);
#else
  gl_Position = project(vP);
#endif
}`;
export const CLAY_FS = `
${CAMERA}
${STUDIO}
in vec3 vP, vN, vQ; in vec4 vMud; uniform sampler2D uWear, uCard, uFelt, uSand, uFilm; uniform vec3 uClay; out vec4 color;
vec3 bumped(vec3 n, float h) { vec3 dx = dFdx(vP), dy = dFdy(vP), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * n - g + 1e-9 * n); }
void main() {
  vec3 n = normalize(vN), g = n, v = toEye(vP); Surface s; s.glow = vec3(0.0); s.metal = 0.0; s.shine = 1.0;
  vec2 m = vQ.xy + vec2(vQ.z * 0.7, vQ.z * 0.4); vec4 a = texture(uWear, m * 0.23), b = texture(uWear, m * 0.71 + 0.3), c = texture(uCard, m * 0.9), d = texture(uWear, m * 0.06 + 0.6);
  float px = length(fwidth(vP)), near = smoothstep(0.013, 0.004, px), ridge = sin(vMud.z) * vMud.w;
  float h = (a.a - 0.5) * 0.030 + (b.a - 0.5) * 0.012 - a.g * 0.004 + ridge * 0.0052 * near + (c.b - 0.5) * 0.0022 * near; n = bumped(n, h);
  float wet = vMud.y; s.base = uClay * (0.80 + 0.30 * d.a + 0.16 * (b.a - 0.5) + 0.10 * ridge * near) * mix(1.0, 0.62, smoothstep(0.45, 0.9, a.g)); s.base = mix(s.base, uClay * vec3(1.55, 1.45, 1.35), smoothstep(0.60, 0.95, d.g) * 0.25);   // marbled where two colours were kneaded together
  s.rough = mix(0.46 + 0.22 * b.r, 0.40, vMud.w * 0.5); s.coat = 0.22; s.wrap = 0.14; s.open = vMud.x;
  if (wet > 0.0) { float k = smoothstep(0.35, 0.6, wet); s.base = mix(s.base, uClay * 0.30, k); s.rough = mix(s.rough, 0.07, k); s.coat = mix(s.coat, 0.9, k); n = normalize(mix(n, vec3((a.rg - 0.5) * 0.012, 1.0), k)); g = normalize(mix(g, vec3(0.0, 0.0, 1.0), k)); }
  color = vec4(lit(s, vP, n, g, v, shadow(vP, g)), 1.0 - smoothstep(0.42, 0.62, wet));   // how little it mirrors
}`;
export const SCREEN_VS = `out vec2 uv; void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
// corner shade for a real lens
export const AO_FS = `
in vec2 uv; uniform sampler2D uDepth; uniform vec4 uNF; uniform vec2 uPixel; uniform float uReach; out vec4 color;   // near, far, tan x, tan y
float zOf(float d) { return 2.0 * uNF.x * uNF.y / (uNF.y + uNF.x - (d * 2.0 - 1.0) * (uNF.y - uNF.x)); }
vec3 at(vec2 q) { float z = zOf(texture(uDepth, q).r); return vec3((q * 2.0 - 1.0) * uNF.zw * z, -z); }
uniform float uTick; float hash(vec2 p) { return fract(52.9829189 * fract(dot(p + uTick * 5.588238, vec2(0.06711056, 0.00583715)))); }
void main() {
  vec3 p = at(uv), r = at(uv + vec2(uPixel.x, 0.0)), l = at(uv - vec2(uPixel.x, 0.0)), u = at(uv + vec2(0.0, uPixel.y)), d = at(uv - vec2(0.0, uPixel.y)); if (-p.z > uNF.y * 0.9) { color = vec4(1.0); return; }
  vec3 dx = abs(r.z - p.z) < abs(p.z - l.z) ? r - p : p - l, dy = abs(u.z - p.z) < abs(p.z - d.z) ? u - p : p - d, n = normalize(cross(dx, dy)); float a = hash(gl_FragCoord.xy) * 6.2832, sum = 0.0;
  for (int i = 0; i < 24; i++) { float k = (float(i) + 0.5) / 24.0, t = float(i) * 2.39996 + a, far = uReach * mix(0.06, 1.0, k * k); vec2 q2 = uv + vec2(cos(t), sin(t)) * far / (uNF.zw * -p.z) * 0.5; if (q2 != clamp(q2, vec2(0.002), vec2(0.998))) continue; vec3 q = at(q2) - p; float D = length(q) + 1e-5; sum += max(dot(n, q) / D - 0.12, 0.0) * smoothstep(uReach * 2.1, uReach * 0.3, D); }
  color = vec4(clamp(1.0 - sum / 24.0 * 2.2, 0.0, 1.0), 0.0, 0.0, 1.0);
}`;
export const AO_BLUR_FS = `
in vec2 uv; uniform sampler2D uSrc, uDepth; uniform vec2 uStep; uniform vec4 uNF; out vec4 color;
float zOf(float d) { return 2.0 * uNF.x * uNF.y / (uNF.y + uNF.x - (d * 2.0 - 1.0) * (uNF.y - uNF.x)); }
void main() { float z = zOf(texture(uDepth, uv).r), sum = 0.0, w = 0.0; for (int i = -4; i <= 4; i++) { vec2 q = uv + uStep * float(i); float k = exp(-float(i * i) * 0.09) * max(0.0, 1.0 - abs(zOf(texture(uDepth, q).r) - z) / (z * 0.03)); sum += texture(uSrc, q).r * k; w += k; } color = vec4(sum / max(w, 1e-4)); }`;
const WORLD = `
uniform mat4 uInv; uniform vec3 uEye;
vec3 worldAt(vec2 q, float d) { vec4 p = uInv * vec4(q * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
uniform float uTick; float hash(vec2 p) { return fract(52.9829189 * fract(dot(p + uTick * 5.588238, vec2(0.06711056, 0.00583715)))); }
`;
// light caught by smoke and mist: walks along each ray and asks the shadow picture whether the main light gets there
export const AIR_FS = `
in vec2 uv; uniform sampler2D uDepth, uWear; uniform sampler2DShadow uShadow; uniform mat4 uShade; ${WORLD} ${LAMPS} ${CONE}
uniform vec4 uAir, uPuff[SMOKE], uPuffCol; uniform int uPuffs; uniform vec4 uMist; uniform vec3 uAirCol, uKey, uSun; uniform float uSteps, uFar, uClock; out vec4 color;   // uAir: thickness, thinning per tile of height, ground height, how much light goes on forwards; uMist: strength of the beams, patchiness, lamp glow, size of patches
float phase(float c, float g) { return (1.0 - g * g) / (12.566 * pow(1.0 + g * g - 2.0 * g * c, 1.5)); }
float inSmoke, shaded;   // how much of what thick() found was smoke, and how much of the main light gets into it
#ifdef PUFFS
float puffAt(int i, vec3 q) { float d = dot(q, q); if (d >= 1.0) return 0.0; float o = float(i) * 0.37, m = textureLod(uWear, q.xz * 0.16 + vec2(o, uClock * 0.012), 0.0).a * 0.62 + textureLod(uWear, q.yz * 0.41 + vec2(o + 0.2, o), 0.0).a * 0.38; return smoothstep(0.42, 0.72, m + 0.42 * (1.0 - d) - 0.10) * min(1.0, (1.0 - d) * 2.5); }
#endif
float thick(vec3 p) { inSmoke = 0.0; shaded = 1.0; float n = texture(uWear, p.xy * uMist.w + vec2(p.z * 0.05 + uClock * 0.01, uClock * 0.006)).a * 0.65 + texture(uWear, p.xy * uMist.w * 2.7 + vec2(0.4 + uClock * 0.013, p.z * 0.11)).a * 0.35; float k = uAir.x * exp(-max(p.z - uAir.z, 0.0) * uAir.y) * mix(1.0, smoothstep(0.30, 0.72, n) * 2.0, uMist.y);
#ifdef PUFFS
  float sum = 0.0, lit = 0.0; for (int i = 0; i < SMOKE; i++) { if (i >= uPuffs) break; float r = uPuff[i].w; vec3 q = (p - uPuff[i].xyz) / r; float d = puffAt(i, q); if (d > 0.0) { sum += d; lit += d * exp(-uPuffCol.w * r * 0.55 * (puffAt(i, q + uSun * 0.28) + puffAt(i, q + uSun * 0.62))); } }
  if (sum > 0.0) { float a = sum * uPuffCol.w; inSmoke = a / (a + k); shaded = lit / sum; k += a; }
#endif
  return k; }
void main() {
  float d = texture(uDepth, uv).r; vec3 p = worldAt(uv, d), r = p - uEye; float L = length(r); r /= L; L = d >= 0.99999 ? uFar : min(L, uFar); vec3 S = vec3(0.0); float T = 1.0, j = hash(gl_FragCoord.xy), N = uSteps, was = 0.0, ph = phase(dot(r, uSun), uAir.w) + 0.02;
  for (float i = 0.0; i < N; i++) {
    float u = (i + 1.0) / N, to = L * u * mix(u, 1.0, 0.25), dt = to - was, t = was + dt * j; was = to; vec3 q = uEye + r * t; float k = thick(q) * dt; if (k < 1e-6) continue; vec3 c = uAirCol; vec3 s = (uShade * vec4(q, 1.0)).xyz; float sh = any(lessThan(s, vec3(0.0))) || any(greaterThan(s, vec3(1.0))) ? 1.0 : texture(uShadow, vec3(s.xy, s.z - 0.0004)); c += uKey * uMist.x * mix(ph, 0.11 * shaded, inSmoke) * sh * pool(q);
    for (int l = 0; l < LAMPS; l++) { if (l >= uLamps) break; vec3 D; vec3 e = lampAt(l, q, D); c += min(e, vec3(60.0)) * uMist.z * (phase(-dot(r, -D), 0.45) + 0.03); }
    float a = 1.0 - exp(-k); S += T * a * c * mix(vec3(1.0), uPuffCol.rgb, inSmoke); T *= 1.0 - a; if (T < 0.004) break;
  }
  color = vec4(S, T);
}`;
export const MIX_FS = `
in vec2 uv; uniform sampler2D uSrc, uDepth, uAo, uFog, uWear; uniform vec2 uPixel; uniform vec4 uNF; ${WORLD}
uniform vec3 uSun, uKey, uZenith, uHorizon, uFire; uniform vec4 uSky; uniform vec4 uGlowAt[8]; uniform vec3 uGlowCol[8]; uniform float uAspect, uAoOn, uClock; out vec4 color;   // uSky: 1 when there is a sky, cloud strength, cloud light, fire direction; uGlowAt: place on screen, size, distance
float zOf(float d) { return 2.0 * uNF.x * uNF.y / (uNF.y + uNF.x - (d * 2.0 - 1.0) * (uNF.y - uNF.x)); }
vec3 sky(vec3 r) {
  float up = max(r.z, 0.0); vec3 c = mix(uHorizon, uZenith, pow(min(up * 1.6, 1.0), 0.6)); float s = max(dot(r, uSun), 0.0);
  vec2 q = r.xy / (r.z + 0.22); float f = 0.0, w = 0.5; vec2 o = q * 0.045; for (int i = 0; i < 5; i++) { f += texture(uWear, o + vec2(uClock * 0.002, 0.0)).a * w; o = o * 2.03 + 0.17; w *= 0.5; } float cl = smoothstep(0.40, 0.66, f) * uSky.y * smoothstep(-0.02, 0.10, r.z);
  c = mix(c, c * 0.35, cl * 0.5); c += uKey * uSky.z * (pow(s, 26.0) * 0.55 + pow(s, 5.0) * 0.10) * (0.35 + 1.5 * cl * (0.5 + f)); vec2 a = normalize(r.xy + 1e-5); float e = max(dot(a, vec2(cos(uSky.w), sin(uSky.w))), 0.0); 
  // columns of smoke stand in front of the burning horizon
  vec2 h = vec2(atan(r.y, r.x) * 0.21, up * 0.42); h.x += up * 0.10; float m = texture(uWear, h + vec2(0.0, -uClock * 0.0012)).a * 0.52 + texture(uWear, h * 2.6 + vec2(0.31, -uClock * 0.0025)).a * 0.30 + texture(uWear, h * 6.3 + vec2(0.7, -uClock * 0.005)).a * 0.18, dark = smoothstep(0.40, 0.60, m);
  c += uFire * (pow(e, 9.0) * exp(-up * 9.0) * 1.35 + pow(e, 3.0) * exp(-up * 18.0) * 0.35) * mix(1.5, 0.16, dark); return c * mix(1.0, 0.72, dark * exp(-up * 3.0));
}
void main() {
  float d = texture(uDepth, uv).r, z = zOf(d); vec4 seen = texture(uSrc, uv); vec3 c = seen.rgb; if (d >= 0.99999) c = uSky.x > 0.5 ? sky(normalize(worldAt(uv, d) - uEye)) : vec3(0.0); else if (uAoOn > 0.5) { float ao = texture(uAo, uv).r; c *= mix(vec3(1.0), pow(vec3(ao), vec3(0.9, 1.0, 1.06)), 0.9); }
  vec4 f = vec4(0.0); float w = 0.0; vec2 b = floor(uv / uPixel - 0.5); for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) { vec2 q = (b + vec2(x, y) + 0.5) * uPixel; float k = 1.0 / (0.002 + abs(zOf(texture(uDepth, q).r) - z) / z); f += texture(uFog, q) * k; w += k; } f /= w;
  // the four by four pattern the walk leaves behind, evened out
  vec4 g = vec4(0.0); float gw = 0.0; for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec2 q = uv + (vec2(x, y) + 0.5) * uPixel; float k = exp(-abs(zOf(texture(uDepth, q).r) - z) / z * 24.0) + 1e-4; g += texture(uFog, q) * k; gw += k; } f = mix(f, g / gw, 0.9);
  c = c * f.a + f.rgb; for (int i = 0; i < 8; i++) if (uGlowAt[i].z > 0.0) { vec2 q = (uv - uGlowAt[i].xy) * vec2(uAspect, 1.0); float r2 = dot(q, q) / (uGlowAt[i].z * uGlowAt[i].z); float hid = smoothstep(uGlowAt[i].w * 0.97, uGlowAt[i].w, z); c += uGlowCol[i] * (exp(-r2 * 1.4) * hid + 0.012 / (r2 * 0.12 + 1.0) * mix(0.35, 1.0, hid)); }
  color = vec4(c, d >= 0.99999 ? 1.0 : seen.a);
}`;
// Standing water: walks along the mirrored ray through what is already in the picture. Where that ends, it takes the sky in the same direction.
export const MIRROR_FS = `
in vec2 uv; uniform sampler2D uSrc, uDepth, uFog, uWear; uniform vec4 uNF; ${WORLD} uniform mat4 uVP; uniform vec3 uHorizon; uniform float uSteps, uClock; out vec4 color;
float zOf(float d) { return 2.0 * uNF.x * uNF.y / (uNF.y + uNF.x - (d * 2.0 - 1.0) * (uNF.y - uNF.x)); }
void main() {
  vec4 c = texture(uSrc, uv); float wet = 1.0 - c.a; color = vec4(c.rgb, 1.0); if (wet < 0.02) return;
  vec3 p = worldAt(uv, texture(uDepth, uv).r), v = p - uEye; float far = length(v); v /= far; float j = hash(gl_FragCoord.xy);
  vec2 rip = (texture(uWear, p.xy * 0.55 + uClock * 0.013).rg - 0.5) * 0.030 + (texture(uWear, p.xy * 1.7 - uClock * 0.021).rg - 0.5) * 0.016; vec3 n = normalize(vec3(rip * mix(1.0, 0.35, min(1.0, far / 12.0)), 1.0)), r = reflect(v, n); r.z = max(r.z, 0.004);
  vec3 got = uHorizon; float edge = 0.0, was = 0.0, len = 0.06; vec2 at = uv; bool hit = false;
  for (float i = 0.0; i < uSteps; i++) {
    float t = was + len * (0.6 + 0.8 * j); vec4 q = uVP * vec4(p + r * t, 1.0); vec2 s = q.xy / q.w * 0.5 + 0.5; if (q.w <= 0.0 || s != clamp(s, vec2(0.001), vec2(0.999))) break;
    float z = zOf(texture(uDepth, s).r); if (q.w > z && q.w - z < len * 1.6 + 0.12) { float a = was, b = t; for (int k = 0; k < 5; k++) { float m = (a + b) * 0.5; vec4 e = uVP * vec4(p + r * m, 1.0); vec2 o = e.xy / e.w * 0.5 + 0.5; if (e.w > zOf(texture(uDepth, o).r)) { b = m; s = o; } else a = m; } at = s; hit = true; break; }
    was = t; len *= 1.22;
  }
  if (!hit) { vec4 q = uVP * vec4(r, 0.0); at = q.w > 0.0 ? q.xy / q.w * 0.5 + 0.5 : vec2(-1.0); }
  vec2 m = min(at, 1.0 - at); edge = smoothstep(0.0, 0.06, min(m.x, m.y)); if (edge > 0.0) got = mix(uHorizon, min(texture(uSrc, clamp(at, 0.0, 1.0)).rgb, vec3(40.0)), edge);
  float f = 0.03 + 0.97 * pow(1.0 - clamp(dot(-v, n), 0.0, 1.0), 5.0); color.rgb = mix(c.rgb, got * vec3(0.90, 0.95, 1.0), f * wet * texture(uFog, uv).a);
}`;
// the smear of a moving camera: how far each point has slid across the frame while the shutter was open
export const MOVE_FS = `
in vec2 uv; uniform sampler2D uSrc, uDepth; ${WORLD} uniform mat4 uWas; uniform vec2 uShutter; uniform vec4 uWith; out vec4 color;   // uShutter: share of a frame it is open, taps; uWith: how far whatever stands above a height has moved along with the camera
void main() {
  vec3 p = worldAt(uv, texture(uDepth, uv).r); if (p.z > uWith.w) p -= uWith.xyz; vec4 q = uWas * vec4(p, 1.0); vec2 v = q.w > 0.0 ? (uv - (q.xy / q.w * 0.5 + 0.5)) * uShutter.x : vec2(0.0); float l = length(v); if (l > 0.035) v *= 0.035 / l; if (l < 0.0012) { color = texture(uSrc, uv); return; }
  float j = hash(gl_FragCoord.xy) - 0.5, n = uShutter.y; vec4 c = vec4(0.0); for (float i = 0.0; i < n; i++) { vec3 s = min(texture(uSrc, uv + v * ((i + 0.5 + j) / n - 0.5)).rgb, vec3(60.0)); c += vec4(s, 1.0) / (1.0 + 0.6 * max(s.r, max(s.g, s.b))); } color = vec4(c.rgb / c.a, 1.0);
}`;
// how blurred each point is, in pixels; the sign says in front or behind
export const FOCUS_FS = `
in vec2 uv; uniform sampler2D uSrc, uDepth; uniform vec4 uNF; uniform vec4 uFocus; out vec4 color;   // distance, strength, most, sharp zone
float zOf(float d) { return 2.0 * uNF.x * uNF.y / (uNF.y + uNF.x - (d * 2.0 - 1.0) * (uNF.y - uNF.x)); }
void main() { float z = zOf(texture(uDepth, uv).r), c = (z - uFocus.x) / z; c = sign(c) * max(abs(c) - uFocus.w, 0.0) * uFocus.y; color = vec4(min(texture(uSrc, uv).rgb, vec3(60.0)), clamp(c, -uFocus.z, uFocus.z)); }`;
export const BLUR_FS = `
in vec2 uv; uniform sampler2D uSrc; uniform vec2 uPixel; uniform float uMost, uTaps, uSquash; out vec4 color;
uniform float uTick; float hash(vec2 p) { return fract(52.9829189 * fract(dot(p + uTick * 5.588238, vec2(0.06711056, 0.00583715)))); }
void main() {
  vec4 mid = texture(uSrc, uv); float own = abs(mid.a), a = hash(gl_FragCoord.xy) * 6.2832, w = 1.0, spread = own; vec3 sum = mid.rgb; int taps = int(uTaps); if (uMost < 0.3) { color = mid; return; }
  for (int i = 0; i < taps; i++) {
    float r = sqrt((float(i) + 0.5) / float(taps)) * uMost, t = float(i) * 2.39996 + a; vec4 s = textureLod(uSrc, uv + vec2(cos(t) * uSquash, sin(t)) * r * uPixel, 0.0); float size = abs(s.a); if (s.a < mid.a) size = max(0.0, min(size, max(own * 1.3, s.a < 0.0 ? size : 0.0))); if (s.a > mid.a) size = min(size, own * 1.3 + 0.01);
    float k = smoothstep(r - 1.2, r + 1.2, size) * (1.0 + 1.5 * smoothstep(1.0, 8.0, max(s.r, max(s.g, s.b)))); sum += s.rgb * k; w += k; spread += size * k;
  }
  color = vec4(sum / w, spread / w);
}`;
export const FILL_FS = `
in vec2 uv; uniform sampler2D uSrc; uniform vec2 uPixel; out vec4 color;
void main() { vec4 mid = texture(uSrc, uv); float own = abs(mid.a), w = 0.0; vec3 sum = vec3(0.0); if (own < 0.6) { color = mid; return; } float k2 = own > 9.0 ? 2.0 : 1.0; for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec4 s = texture(uSrc, uv + vec2(x, y) * uPixel * k2); float k = exp(-abs(s.a - mid.a) * 0.35) + 0.001; sum += s.rgb * k; w += k; } color = vec4(mix(mid.rgb, sum / w, smoothstep(0.6, 1.4, own)), mid.a); }`;
export const DOWN_FS = `
in vec2 uv; uniform sampler2D uSrc; uniform vec2 uPixel; uniform float uFirst; out vec4 color;
vec3 t(vec2 o) { vec3 c = texture(uSrc, uv + o * uPixel).rgb; return uFirst > 0.5 ? c / (1.0 + max(c.r, max(c.g, c.b)) * 0.02) : c; }
void main() { color = vec4((t(vec2(0)) * 4.0 + t(vec2(-1, -1)) * 2.0 + t(vec2(1, -1)) * 2.0 + t(vec2(-1, 1)) * 2.0 + t(vec2(1, 1)) * 2.0 + t(vec2(-2, 0)) + t(vec2(2, 0)) + t(vec2(0, -2)) + t(vec2(0, 2))) / 16.0, 1.0); }`;
export const UP_FS = `
in vec2 uv; uniform sampler2D uSrc, uOver; uniform vec2 uPixel; uniform float uK; out vec4 color; vec3 t(vec2 o) { return texture(uSrc, uv + o * uPixel).rgb; }
void main() { vec3 c = (t(vec2(0)) * 4.0 + (t(vec2(-1, 0)) + t(vec2(1, 0)) + t(vec2(0, -1)) + t(vec2(0, 1))) * 2.0 + t(vec2(-1, -1)) + t(vec2(1, -1)) + t(vec2(-1, 1)) + t(vec2(1, 1))) / 16.0; color = vec4(texture(uOver, uv).rgb + c * uK, 1.0); }`;
export const STREAK_FS = `
in vec2 uv; uniform sampler2D uSrc; uniform float uStep, uCut; out vec4 color;
void main() { vec3 c = vec3(0.0); float w = 0.0; for (int i = -7; i <= 7; i++) { float k = exp(-abs(float(i)) * 0.26); vec3 s = texture(uSrc, uv + vec2(float(i) * uStep, 0.0)).rgb; if (uCut > 0.0) s *= smoothstep(uCut, uCut * 3.0, max(s.r, max(s.g, s.b))); c += s * k; w += k; } color = vec4(c / w, 1.0); }`;
export const PRINT_FS = `
in vec2 uv; uniform sampler2D uSrc, uGlow, uStreak, uHot; uniform vec2 uSize; uniform float uTime, uGrain, uBloom, uHalo, uSharp, uFlare, uLight, uVig, uSat, uContrast, uFade, uSplit, uNight; uniform vec3 uShadeTint, uLightTint, uWhite; out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 film(vec3 x) { x = max(x, 0.0); return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main() {
  vec2 q = uv - 0.5; if (uFade <= 0.0) { color = vec4(0.0, 0.0, 0.0, 1.0); return; } vec2 asp = vec2(min(uSize.x / uSize.y, 1.9), 1.0); float r2 = dot(q * asp, q * asp); vec2 off = q * r2 * uSplit; vec3 c = vec3(texture(uSrc, uv + off).r, texture(uSrc, uv).g, texture(uSrc, uv - off).b);
  { vec2 o = 0.9 / vec2(textureSize(uSrc, 0)); vec3 a = texture(uSrc, uv + vec2(o.x, 0.0)).rgb, b = texture(uSrc, uv - vec2(o.x, 0.0)).rgb, d = texture(uSrc, uv + vec2(0.0, o.y)).rgb, e = texture(uSrc, uv - vec2(0.0, o.y)).rgb, lo = min(c, min(min(a, b), min(d, e))), hi = max(c, max(max(a, b), max(d, e))); c = clamp(c + (c - (a + b + d + e) * 0.25) * uSharp, lo, hi); }
  { vec3 h = texture(uHot, uv).rgb; c += vec3(1.0, 0.24, 0.05) * max(0.0, max(h.r, max(h.g, h.b)) - 1.2) * uHalo; }   // film's red halo
  c += texture(uGlow, uv).rgb * uBloom + texture(uStreak, uv).rgb * vec3(0.55, 0.78, 1.0) * uFlare; c *= uLight * (1.0 - uVig * smoothstep(0.08, 0.95, r2));
  c += uWhite; vec3 f = pow(film(c), vec3(1.0 / 2.2)); float y = dot(f, vec3(0.28, 0.60, 0.12)); f = mix(vec3(y), f, uSat); { float g = clamp((f.g - max(f.r * 0.93, f.b)) * 14.0, 0.0, 1.0) * uNight * (1.0 - smoothstep(0.72, 0.92, y)); f = mix(f, vec3(0.92, 0.95, 1.0) * y * 0.74, g); }
  f *= mix(uShadeTint, uLightTint, smoothstep(0.05, 0.75, y)); f = clamp(mix(f, f * f * (3.0 - 2.0 * f), uContrast), 0.0, 1.0);
  f += (hash(gl_FragCoord.xy + uTime * 61.0) + hash(gl_FragCoord.xy * 1.7 + 9.0 + uTime * 37.0) - 1.0) * uGrain * (0.35 + 0.65 * smoothstep(0.0, 0.25, y)) * (1.0 - y * 0.55); color = vec4(f * uFade, 1.0);
}`;
// a point of light: tracers, sparks, embers. The tint is the light itself
export const SPARK_FS = `
in vec3 vP, vN, vO, vON; in vec4 vCol, vSrf; flat in vec4 vTint; flat in float vWorn; uniform vec3 uEye; out vec4 color;
void main() { color = vec4(vTint.rgb * mix(0.35, 1.0, pow(max(dot(normalize(vN), normalize(uEye - vP)), 0.0), 1.5)), 1.0); }`;
// the game's own shaders, with the film's lens and light put in
const swap = t => t.replace(BOARD_CAMERA, CAMERA).replace(BOARD_STUDIO, STUDIO);
const POOLS = OBJECT_FS.replace('color = vec4(seen, 1.0);', 'color = vec4(seen, 1.0);\n#ifdef KIT\n  if (vSrf.x < 0.055 && vON.y > 0.9) color.a = 0.0;\n#endif\n');   // a sheet of water, made from plastic
export const FILM_OBJECT_VS = swap(OBJECT_VS), FILM_OBJECT_FS = swap(POOLS), filmed = swap;
