// The film's music and sound, played live by WebAudio on the same clock as the picture. One tune runs through it: in the
// minor for the war, and the same notes in the major on a music box once the lamp is on. High notes belong to the music:
// every other sound is noise or a low note, because small speakers turn anything else into chirping.
import { CUTS, HITS } from './cuts.js';

const { min, max, sin, random, PI } = Math, hz = n => 440 * 2 ** ((n - 69) / 12);
// the tune: steps of the scale and how many beats each lasts, four bars
const TUNE = [[0, 2], [2, 2], [4, 3], [3, 1], [2, 1], [1, 1], [2, 1], [3, 1], [0, 4]], MINOR = [0, 2, 3, 5, 7, 8, 10], MAJOR = [0, 2, 4, 5, 7, 9, 11];
const step = (root, scale, k) => root + 12 * Math.floor(k / 7) + scale[((k % 7) + 7) % 7];
export const tune = (root, scale, at, beat) => { let t = at; return TUNE.map(([k, d]) => { const n = { n: step(root, scale, k), t, d: d * beat }; t += d * beat; return n; }); };
export const WAR = { root: 57, at: 14 }, TOYS = { root: 72, at: 45 };

// ------------------------------------------------------------------ the instruments
export class Band {
  constructor(c, out, music = 1, sound = 1) {
    this.c = c; this.live = new Set(); const end = c.createDynamicsCompressor(); end.threshold.value = -9; end.knee.value = 6; end.ratio.value = 12; end.attack.value = 0.002; end.release.value = 0.18; const soft = c.createWaveShaper(), curve = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 1.25) / Math.tanh(1.25); } soft.curve = curve;
    this.swell = this.gain(1, end); this.ear = c.createBiquadFilter(); this.ear.type = 'lowpass'; this.ear.Q.value = 0.3; this.ear.frequency.value = 20000; this.ear.connect(this.swell); this.all = this.gain(0.6, this.ear);   // the limiter adds its own five decibels
    end.connect(soft).connect(out); this.mus = this.gain(music, this.all); this.snd = this.gain(sound, this.all); this.near = this.gain(0.6 * music, this.swell); this.near.connect(this.gain(0, this.all));
    const len = c.sampleRate * 2, N = this.noise = c.createBuffer(2, len, c.sampleRate); for (let k = 0; k < 2; k++) { const d = N.getChannelData(k); for (let i = 0; i < len; i++) d[i] = random() * 2 - 1; }
    this.hall = this.verb(2.9, 1500, 0.02); this.room = this.verb(0.75, 4200, 0.004);
  }
  gain(v, to) { const g = this.c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  // an echo: noise that dies away and loses its top as it does
  verb(d, cut, wait) {
    const c = this.c, n = Math.floor(c.sampleRate * (d + wait)), B = c.createBuffer(2, n, c.sampleRate), w = Math.floor(wait * c.sampleRate); for (let k = 0; k < 2; k++) { const o = B.getChannelData(k); let y = 0; for (let i = w; i < n; i++) { const u = (i - w) / (n - w), a = 1 - Math.exp(-2 * PI * cut * (1 - 0.75 * u) / c.sampleRate); y += a * (random() * 2 - 1 - y); o[i] = y * Math.exp(-6.2 * u) * min(1, (i - w) / 90); } }
    const v = c.createConvolver(); v.buffer = B; v.connect(this.gain(1, this.all)); return v;
  }
  // a blast close by: for d seconds the world is heard as if through a wall. What goes to the near bus stays clear
  deaf(t, d) { const f = this.ear.frequency; f.setValueAtTime(20000, t); f.exponentialRampToValueAtTime(330, t + 0.09); f.setValueAtTime(330, t + d - 0.75); f.exponentialRampToValueAtTime(20000, t + d); }
  play(s, t, end) { s.start(max(0, t)); s.stop(end); this.live.add(s); s.onended = () => { this.live.delete(s); s.disconnect(); }; return s; }
  // where a sound goes: dry to its bus, with some of it into an echo
  way(bus, wet = 0, echo = this.hall, pan = 0) { const g = this.gain(1); let o = g; if (pan && this.c.createStereoPanner) { o = this.c.createStereoPanner(); o.pan.value = pan; g.connect(o); } o.connect(bus); if (wet) o.connect(this.gain(wet * bus.gain.value, echo)); g.pan = o.pan; return g; }
  shape(p, t, a, v, d, hold = 0) { p.setValueAtTime(0, max(0, t)); p.linearRampToValueAtTime(v, t + a); if (hold) p.setValueAtTime(v, t + a + hold); p.setTargetAtTime(0, t + a + hold, d / 4); }
  // noise through a filter that can slide, and move across the ears
  air(t, d, f0, f1, v, o = {}) {
    const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = this.gain(0), w = this.way(o.bus || this.snd, o.wet ?? 0.2, o.echo, o.pan || 0); s.buffer = this.noise; s.loop = true; s.playbackRate.value = o.rate || 1; f.type = o.type || 'bandpass'; f.Q.value = o.q ?? 0.8; f.frequency.setValueAtTime(f0, max(0, t)); f.frequency.exponentialRampToValueAtTime(f1, t + d);
    if (o.pan1 !== undefined && w.pan) { w.pan.setValueAtTime(o.pan || 0, max(0, t)); w.pan.linearRampToValueAtTime(o.pan1, t + d); } const a = o.a ?? 0.004, r = o.r ?? Math.max(0.02, d - a); this.shape(g.gain, t, a, v, r, max(0, d - a - r)); if (o.beat) { const l = c.createOscillator(), lg = this.gain(v * (o.deep ?? 0.5), g.gain); l.frequency.value = o.beat; l.connect(lg); this.play(l, t, t + d); } s.connect(f).connect(g).connect(w); this.play(s, t, t + d + r); return g;
  }
  // one voice with a sliding pitch
  voice(type, f0, f1, t, d, v, o = {}) {
    const c = this.c, s = c.createOscillator(), g = this.gain(0), w = this.way(o.bus || this.snd, o.wet ?? 0.2, o.echo, o.pan || 0); s.type = type; s.frequency.setValueAtTime(f0, max(0, t)); if (f1 !== f0) s.frequency.exponentialRampToValueAtTime(f1, t + (o.slide || d)); if (o.cents) s.detune.value = o.cents;
    if (o.pan1 !== undefined && w.pan) { w.pan.setValueAtTime(o.pan || 0, max(0, t)); w.pan.linearRampToValueAtTime(o.pan1, t + d); } if (o.shake) { const l = c.createOscillator(); l.frequency.value = o.shake; const lg = this.gain(o.shakeBy ?? f0 * 0.006, s.frequency); l.connect(lg); this.play(l, t, t + d + 0.5); }
    const a = o.a ?? 0.004, r = o.r ?? max(0.02, d - a); this.shape(g.gain, t, a, v, r, max(0, d - a - r)); let at = s; if (o.cut) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = o.q ?? 0.7; f.frequency.setValueAtTime(o.cut, max(0, t)); if (o.cut1) f.frequency.exponentialRampToValueAtTime(o.cut1, t + (o.cutIn || d)); at = s.connect(f); } at.connect(g).connect(w); this.play(s, t, t + d + r * 1.5); return g;
  }
  // ---- music
  strings(ns, t, d, v, o = {}) { for (const n of ns) for (const c of [-7, 6]) this.voice('sawtooth', hz(n), hz(n), t, d, v / Math.sqrt(ns.length), { bus: o.bus || this.mus, a: o.a ?? 0.25, r: o.r ?? 0.5, cut: o.cut || 900, cut1: o.cut1, cents: c, shake: o.shake ?? 5, pan: c / 14, wet: o.wet ?? 0.5, echo: o.echo }); }
  brass(n, t, d, v, o = {}) { for (const c of [-6, 0, 7]) this.voice('sawtooth', hz(n) * 0.985, hz(n), t, d, v * 0.45, { bus: this.mus, slide: 0.05, a: o.a ?? 0.03, r: o.r ?? min(0.35, d * 0.6), cut: 420, cut1: o.bright || 2200, cutIn: o.open || 0.09, cents: c, wet: 0.45, pan: c / 30 }); }
  // men's voices, a long way back in the hall
  choir(ns, t, d, v) { for (const n of ns) for (const [c, k, cut] of [[-9, 1, 760], [0, 0.7, 1250], [8, 1, 760]]) this.voice(c ? 'sawtooth' : 'triangle', hz(n), hz(n), t, d, v * k / Math.sqrt(ns.length), { bus: this.mus, a: 0.22, r: 0.55, cut, q: 1.3, cents: c, shake: 5.4, shakeBy: hz(n) * 0.007, pan: c / 16, wet: 0.95 }); }
  drum(t, v, f = 58) { this.voice('sine', f * 2.1, f, t, 0.55, v, { bus: this.mus, slide: 0.07, wet: 0.35 }); this.air(t, 0.07, 700, 260, v * 0.5, { bus: this.mus, type: 'lowpass', wet: 0.3 }); }
  snare(t, v, pan = 0) { this.air(t, 0.11, 2300, 1900, v, { bus: this.mus, q: 0.6, wet: 0.25, pan }); this.voice('triangle', 215, 165, t, 0.06, v * 0.5, { bus: this.mus, wet: 0.1 }); }
  box(n, t, v, o = {}) { const f = hz(n), E = { bus: this.mus, wet: o.wet ?? 0.35, echo: this.room, pan: (n % 12 - 6) / 16 }; this.voice('sine', f, f, t, 1.9, v, { ...E, r: 1.9 }); this.voice('sine', f * 2.003, f * 2.003, t, 0.9, v * 0.32, E); this.voice('sine', f * 5.41, f * 5.41, t, 0.16, v * 0.22, E); this.air(t, 0.012, 5200, 4200, v * 0.35, { ...E, q: 2 }); }
  piano(n, t, v) { const f = hz(n), E = { bus: this.mus, wet: 0.3, echo: this.room }; this.voice('triangle', f, f, t, 0.55, v, E); this.voice('sine', f * 3.01, f * 3.01, t, 0.24, v * 0.4, E); this.voice('sine', f * 6.9, f * 6.9, t, 0.07, v * 0.25, E); this.air(t, 0.02, 1500, 900, v * 0.4, { ...E, q: 1.4 }); }
  pluck(n, t, v) { const f = hz(n); this.voice('triangle', f, f, t, 0.34, v, { bus: this.mus, wet: 0.25, echo: this.room, cut: 1900, cut1: 300 }); }
  reed(n, t, d, v) { const f = hz(n); this.voice('square', f, f, t, d, v, { bus: this.mus, a: 0.05, r: 0.12, cut: 1300, shake: 5.2, shakeBy: f * 0.005, wet: 0.35, echo: this.room }); }
  // ---- the war
  boom(t, v, big = 1, o = {}) {
    const wet = o.wet ?? 0.5, pan = o.pan || 0; this.voice('sine', 95, 26, t, 1.5 * big, v, { slide: 0.9 * big, wet: 0.2, pan: pan * 0.4 }); this.voice('triangle', 150, 34, t, 0.5, v * 0.55, { slide: 0.3, pan: pan * 0.6 });
    this.air(t, 1.7 * big, 2600, 90, v * 0.9, { type: 'lowpass', q: 0.3, wet, pan }); this.air(t, 0.06, 3400, 1800, v * 0.6, { q: 0.4, wet: 0.4, pan }); if (o.dirt !== false) for (let i = 0; i < 16 * big; i++) { const f = 350 + random() * 900; this.air(t + 0.25 + random() * 1.1 * big, 0.04, f, f * 0.8, v * 0.16 * random(), { q: 0.7, pan: random() * 1.6 - 0.8 }); }
  }
  far(t, v, pan = 0) { this.voice('sine', 62, 34, t, 0.9, v, { pan, wet: 0.8 }); this.air(t, 1.1, 260, 70, v * 0.8, { type: 'lowpass', a: 0.03, wet: 0.9, pan }); }
  breath(t, v) { this.air(t, 0.62, 900, 1700, v, { a: 0.3, r: 0.3, q: 0.9, wet: 0.05 }); this.air(t + 0.75, 0.95, 1300, 480, v * 1.3, { a: 0.12, r: 0.75, q: 0.7, wet: 0.05 }); }
  heart(t, v, bus) { this.voice('sine', 74, 40, t, 0.2, v, { bus, wet: 0.05, slide: 0.08 }); this.voice('sine', 62, 38, t + 0.24, 0.22, v * 0.7, { bus, wet: 0.05, slide: 0.08 }); }
  shout(t, d, v) { for (const [f, k, p] of [[430, 0.8, -0.4], [640, 0.65, 0.4], [930, 0.4, 0]]) this.air(t, d, f, f * 0.86, v * k, { q: 2.4, a: 0.18, r: d * 0.7, beat: 3.1 + f / 400, deep: 0.25, wet: 0.6, pan: p }); }
  plane(t, v, side) { for (const [f, k] of [[92, 1], [184, 0.5], [277, 0.4]]) { for (const [a, b, at, d, up] of [[1.28, 1.2, t - 0.75, 0.8, true], [1.05, 0.74, t, 0.9, false]]) this.voice('sawtooth', f * a, f * b, at, d, v * k * 0.4, { slide: up ? d : 0.22, a: up ? 0.7 : 0.02, r: up ? 0.08 : 0.8, cut: 1500, shake: 23, shakeBy: f * 0.03, pan: up ? side : side * 0.1, pan1: up ? side * 0.1 : -side, wet: 0.3 }); } this.air(t - 0.4, 1.1, 700, 260, v * 0.8, { a: 0.4, r: 0.65, q: 0.6, pan: side, pan1: -side }); }
  // ---- the house
  click(t, v = 1) { this.air(t, 0.014, 3600, 2400, v, { q: 0.9, wet: 0.25, echo: this.room }); this.voice('sine', 210, 120, t + 0.004, 0.07, v * 0.7, { wet: 0.4, echo: this.room }); this.air(t + 0.03, 0.012, 2100, 1700, v * 0.5, { q: 0.8, wet: 0.3, echo: this.room }); }
  rain(t, d, v) { const a = this.air(t, d, 5200, 5200, v, { type: 'highpass', q: 0.2, a: 1.4, r: 1.6, wet: 0.1, echo: this.room }); this.air(t, d, 900, 900, v * 0.5, { q: 0.4, a: 1.6, r: 1.6, wet: 0.1, echo: this.room }); return a; }
  tread(t, v) { this.voice('sine', 58, 31, t, 0.42, v, { slide: 0.12, wet: 0.35 }); this.air(t, 0.2, 210, 80, v * 0.7, { type: 'lowpass', wet: 0.45 }); this.voice('sawtooth', 168, 131, t + 0.16, 0.3, v * 0.05, { a: 0.08, r: 0.16, cut: 700, shake: 31, shakeBy: 22, wet: 0.5 }); }
  // something small and hard on wood: a dull tap
  knock(t, v, f = 260) { this.voice('triangle', f, f, t, 0.05, v * 0.8, { wet: 0.3, echo: this.room }); this.air(t, 0.022, 1300, 1000, v * 0.8, { q: 0.6, wet: 0.35, echo: this.room }); }
  silence(t) { for (const s of [...this.live]) try { s.stop(t); } catch { /* it had not begun */ } }
}

// ------------------------------------------------------------------ the score: [when, what, play]
export function score() {
  const L = [], at = (t, what, play) => L.push([t, what, play]), H = HITS, S = CUTS.map(c => c.at); let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // everything before the attack is held back, so that the signal and what follows it land harder
  at(0, 'held back', (b, t) => b.swell.gain.setValueAtTime(0.6, t)); at(H.signal - 0.12, 'let go', (b, t) => { b.swell.gain.setValueAtTime(0.6, t); b.swell.gain.linearRampToValueAtTime(1, t + 0.12); });
  // ---- 1. the flare. Wind, guns a long way off, two low notes
  at(0, 'wind', (b, t) => { b.air(t, 17, 420, 300, 0.075, { a: 2, r: 3, q: 0.7, beat: 0.23, deep: 0.5, wet: 0.1 }); b.air(t, 14.5, 950, 700, 0.022, { a: 3, r: 2, q: 1, beat: 0.17, deep: 0.6, wet: 0.2, pan: -0.4 }); });
  at(0, 'drone', (b, t) => { b.strings([33], t, 10, 0.055, { a: 1.6, r: 0.3, cut: 260, cut1: 420 }); b.strings([40], t + 2, 8, 0.028, { a: 2, r: 0.3, cut: 320 }); });
  [[0.35, -0.6, 0.35], [2.6, 0.5, 0.5], [3.35, 0.7, 0.4], [4.4, -0.4, 0.55], [5.3, 0.2, 0.5], [7.1, 0.6, 0.5], [8.7, -0.7, 0.6], [9.4, 0.3, 0.45], [11.3, -0.3, 0.3], [12.3, 0.5, 0.3]].forEach(([t, p, v]) => at(t, 'distant gun', (b, x) => b.far(x, v * 0.62, p)));
  at(H.flare - 0.8, 'flare climbs', (b, t) => { b.air(t, 0.8, 320, 1300, 0.30, { a: 0.5, r: 0.12, q: 0.7, wet: 0.5, pan: 0.2 }); });
  at(H.flare, 'flare', (b, t) => { b.air(t, 0.05, 3000, 1200, 0.65, { wet: 0.8 }); b.voice('sine', 240, 70, t, 0.4, 0.5, { slide: 0.12, wet: 0.8 }); b.air(t + 0.05, 5, 5200, 3800, 0.045, { type: 'highpass', a: 0.25, r: 3.5, wet: 0.4 }); b.strings([76, 81, 83], t, 6.2, 0.055, { a: 1.4, r: 2.5, cut: 5200, cut1: 1800, shake: 4 }); });
  // ---- 2. the line. The tune, low and slow
  [[45, 0], [48, 1], [52, 2], [50, 3.2]].forEach(([n, d], i) => at(S[1] + d, 'tune, low', (b, t) => b.strings([n, n - 12], t, i === 3 ? 0.95 : 1.35, 0.15, { a: 0.12, r: 0.45, cut: 620 + i * 160 })));
  for (let i = 0; i < 4; i++) at(S[1] + i, 'soft drum', (b, t) => b.drum(t, 0.20 + i * 0.05, 52)); at(8.05, 'cloth', (b, t) => b.air(t, 0.4, 1400, 2600, 0.05, { a: 0.2, r: 0.2, pan: -0.3 })); at(8.62, 'pistol', (b, t) => { b.air(t, 0.014, 1900, 1600, 0.20, { q: 0.6, wet: 0.4, pan: -0.25 }); b.air(t + 0.09, 0.018, 1500, 1200, 0.26, { q: 0.6, wet: 0.4, pan: -0.25 }); });
  for (let k = 0; k < 14; k++) at(9.1 + k * 0.0625, 'snare roll', (b, t) => b.snare(t, 0.015 + k * 0.007));
  // ---- 3. him. Everything stops but his breath and his heart
  [10, 10.95, 11.85, 12.65, 13.35].forEach((t, i) => at(t + 0.12, 'heart', (b, x) => b.heart(x, 0.30 + i * 0.07))); at(10.3, 'breath', (b, t) => b.breath(t, 0.13)); at(12.05, 'breath', (b, t) => b.breath(t, 0.16));
  at(10.6, 'high string', (b, t) => { b.strings([88], t, 3.4, 0.05, { a: 3.0, r: 0.1, cut: 3800, shake: 7 }); b.strings([87], t + 1.4, 2.0, 0.035, { a: 1.9, r: 0.1, cut: 3800, shake: 7 }); });
  // his friend looks back at him: two warm notes
  at(S[2] + 1.0, 'friend', (b, t) => { b.strings([57, 60], t, 0.95, 0.075, { a: 0.35, r: 0.4, cut: 760 }); b.strings([57, 64], t + 0.95, 1.25, 0.085, { a: 0.3, r: 0.6, cut: 820 }); });
  // the signal to go: half a bar of drums and one low note that swells into the attack
  at(H.signal, 'signal', (b, t) => { b.brass(40, t, 0.52, 0.19, { a: 0.44, r: 0.05, bright: 2400, open: 0.5 }); b.brass(52, t, 0.52, 0.12, { a: 0.44, r: 0.05, bright: 2400, open: 0.5 }); for (let k = 0; k < 4; k++) b.drum(t + k * 0.125, 0.14 + k * 0.07, 58 + k * 4); for (let k = 0; k < 8; k++) b.snare(t + k * 0.0625, 0.03 + k * 0.014); b.air(t, 0.5, 2200, 5200, 0.08, { type: 'highpass', a: 0.48, r: 0.02, wet: 0.3 }); });
  // ---- 4 to 8. the attack: the tune in the brass, over drums that never let go. Then again and higher, with voices behind it, until the bomb cuts it off
  tune(WAR.root, MINOR, WAR.at, 0.5).forEach((q, i) => at(q.t, 'tune, brass', (b, t) => { b.brass(q.n, t, q.d * 0.95, 0.30, { bright: 2600 }); b.brass(q.n - 12, t, q.d * 0.95, 0.24, { bright: 1500 }); if (i === 2 || i === 8) b.brass(q.n + 7, t, q.d * 0.9, 0.12, { bright: 2000 }); }));
  tune(WAR.root + 5, MINOR, 23, 0.5).forEach((q, i) => at(q.t, 'tune, all of them', (b, t) => { b.brass(q.n, t, q.d * 0.95, 0.27, { bright: 3000 }); b.brass(q.n - 12, t, q.d * 0.95, 0.22, { bright: 1700 }); b.strings([q.n + 12], t, q.d * 0.97, 0.13, { a: 0.05, r: 0.25, cut: 3200, shake: 7 }); b.choir([q.n - 12, q.n], t, q.d, 0.10 + 0.012 * i); }));
  [[[50, 57, 62], 23, 2], [[46, 53, 62], 25, 2], [[45, 52, 61], 27, 1], [[43, 50, 58], 28, 1], [[50, 57, 65], 29, 1], [[49, 57, 64], 30, 1]].forEach(([c, t, d]) => at(t, 'voices', (b, x) => b.choir(c, x, d * 1.05, 0.17)));
  const bass = { 14: [33, 33, 29, 29, 28, 26, 33, 33, 28, 38, 38, 34, 34, 33, 31, 38, 33], 35: [33, 29, 28] }; for (const from in bass) for (let i = 0; i < bass[from].length * 2; i++) { const t = +from + i * 0.5, n = bass[from][Math.floor(i / 2)]; if (t === H.tankGun) continue; const quiet = t > H.tankGun && t < 29; [0, 0.25].forEach(d => at(t + d, 'low strings', (b, x) => { b.voice('sawtooth', hz(n), hz(n), x, 0.2, quiet ? 0.14 : 0.2, { bus: b.mus, cut: 700, cut1: 240, wet: 0.2 }); b.voice('sawtooth', hz(n + 12), hz(n + 12), x, 0.17, quiet ? 0.05 : 0.08, { bus: b.mus, cut: 1100, cut1: 400, wet: 0.2, cents: 8 }); }));
    const beat = i % 4, loud = quiet ? 0.55 : 1; at(t, 'drum', (b, x) => b.drum(x, (beat === 0 ? 0.75 : 0.42) * loud, beat === 0 ? 50 : 62)); if (beat === 1 || beat === 3) at(t + 0.25, 'drum', (b, x) => b.drum(x, 0.40 * loud, 70)); for (let k = 0; k < 4; k++) at(t + k * 0.125, 'snare', (b, x) => b.snare(x, (k === 0 ? 0.10 : [0, 0.03, 0.055, 0.035][k]) * loud * (beat % 2 ? 1.5 : 1), 0.15)); }
  at(S[3], 'over the top', (b, t) => { b.boom(t, 0.42, 0.6, { dirt: false }); b.shout(t + 0.1, 2.6, 0.30); b.air(t, 1.5, 6000, 5200, 0.09, { type: 'highpass', wet: 0.4 }); });
  [[S[3], 17.5], [S[8] + 0.6, 6.3]].forEach(([s, d]) => at(s, 'battle', (b, t) => b.air(t, d, 150, 170, 0.12, { type: 'lowpass', a: 0.4, r: 0.3, beat: 5.3, deep: 0.4, wet: 0.3 }))); at(17.2, 'shout', (b, t) => b.shout(t, 2.2, 0.16)); for (let i = 0; i < 60; i++) { const t = 14.2 + i * 0.39 + R() * 0.2, p = R() * 1.6 - 0.8, v = 0.05 + R() * 0.07; at(t, 'rifle', (b, x) => { b.air(x, 0.05, 1500, 700, v * 2.8, { q: 0.4, wet: 0.9, pan: p }); b.voice('triangle', 320, 90, x, 0.06, v, { wet: 0.8, pan: p }); }); }
  H.burst.forEach((h, i) => at(h, 'burst', (b, t) => b.boom(t, 0.85, 0.8, { pan: i ? 0.6 : -0.5 })));
  // 6. a switch is thrown, and there they stand in the light. Half a second later the whole line fires
  at(H.beam - 0.9, 'something turns', (b, t) => { b.voice('sawtooth', 62, 88, t, 0.9, 0.075, { a: 0.3, r: 0.05, cut: 520, shake: 13, shakeBy: 4, wet: 0.3 }); b.air(t, 0.9, 240, 460, 0.16, { a: 0.8, r: 0.05, q: 0.8, wet: 0.4 }); });
  at(H.beam, 'beam', (b, t) => { b.boom(t, 0.62, 0.55, { dirt: false }); b.air(t, 0.05, 900, 420, 0.7, { q: 0.6, wet: 0.7 }); for (const n of [40, 47, 52, 56, 64]) b.brass(n, t, 0.95, 0.20, { bright: 3400, open: 0.05 }); b.choir([52, 59, 64, 68], t, 0.95, 0.26); b.strings([76, 80], t, 0.95, 0.10, { a: 0.03, r: 0.2, cut: 4200, shake: 10 }); b.air(t, 1.5, 6500, 5000, 0.13, { type: 'highpass', wet: 0.5 }); b.voice('sine', 100, 100, t, 1.9, 0.06, { a: 0.05, r: 0.5, wet: 0.2 }); });
  const crack = (t, v, p) => at(t, 'rifle', (b, x) => { b.air(x, 0.05, 1700, 700, v * 2.8, { q: 0.4, wet: 0.8, pan: p }); b.voice('triangle', 330, 85, x, 0.07, v, { wet: 0.7, pan: p }); }); at(H.volley, 'volley', (b, t) => { b.boom(t, 0.42, 0.45, { dirt: false }); b.air(t, 0.5, 1900, 500, 0.45, { q: 0.4, wet: 0.8 }); });
  for (let i = 0; i < 9; i++) crack(H.volley + 0.055 * i, 0.20, i / 5 - 0.8); for (let i = 0; i < 18; i++) crack(H.volley + 0.62 + i * 0.055 + R() * 0.03, 0.13 + R() * 0.05, R() * 1.6 - 0.8);
  // 7. the tank
  at(22.4, 'engine', (b, t) => { b.voice('sawtooth', 34, 47, t, 4.7, 0.20, { a: 1.6, r: 0.4, cut: 240, cut1: 520, shake: 11, shakeBy: 5, wet: 0.15 }); b.air(t, 4.7, 190, 330, 0.34, { a: 1.7, r: 0.4, q: 1.1, beat: 11.5, deep: 0.6, wet: 0.15 }); }); for (let i = 0; i < 17; i++) at(23.6 + i * 0.13 + R() * 0.02, 'tracks', (b, t) => { b.air(t, 0.05, 620 + (i % 3) * 90, 520, 0.07 + i * 0.008, { q: 0.9, wet: 0.3 }); b.voice('triangle', 118 + (i % 4) * 9, 104, t, 0.05, 0.05 + i * 0.004, { wet: 0.3 }); });
  at(H.slam, 'slam', (b, t) => { b.boom(t, 0.75, 0.7); for (const f of [131, 173, 291, 467]) b.voice('triangle', f, f * 0.985, t, 0.9 - f / 2400, 0.12, { wet: 0.5 }); }); at(H.slam + 0.15, 'turret', (b, t) => { b.voice('sawtooth', 96, 168, t, 0.7, 0.07, { a: 0.1, r: 0.06, slide: 0.35, cut: 1300, wet: 0.2 }); b.air(t + 0.7, 0.04, 800, 600, 0.5, { q: 0.8, wet: 0.4 }); });
  at(H.tankGun, 'tank gun', (b, t) => { b.boom(t, 1.1, 1.0); b.air(t + 0.12, 1.2, 900, 220, 0.25, { q: 0.4, a: 0.05, wet: 0.9 }); });
  // 8. overhead
  H.planes.forEach((h, i) => at(h - 0.76, 'plane', (b, t) => b.plane(t + 0.76, 0.42 + i * 0.05, i % 2 ? -0.8 : 0.8))); for (let g = 0; g < 4; g++) for (let i = 0; i < 6; i++) at(27.35 + g * 0.95 + i * 0.085, 'machine gun', (b, t) => { b.air(t, 0.045, 1500, 600, 0.17, { q: 0.6, wet: 0.7, pan: g % 2 ? 0.6 : -0.5 }); b.voice('triangle', 230, 80, t, 0.05, 0.10, { wet: 0.5, pan: g % 2 ? 0.6 : -0.5 }); });
  at(H.planes[1] - 0.6, 'plane on fire', (b, t) => { b.air(t, 1.7, 420, 210, 0.42, { a: 0.6, r: 0.9, q: 0.5, beat: 9, deep: 0.45, wet: 0.4, pan: -0.6, pan1: 0.7 }); b.air(t, 1.6, 900, 500, 0.12, { a: 0.6, r: 0.9, q: 0.5, wet: 0.4, pan: -0.6, pan1: 0.7 }); });
  for (let k = 0; k < 24; k++) at(29.5 + k * 0.0625, 'snare roll', (b, t) => b.snare(t, 0.03 + k * 0.010));
  // the bomb: a rush of air that drops and grows until it lands
  at(H.bomb, 'bomb falls', (b, t) => { const d = H.fall - H.bomb; b.air(t, d, 1700, 420, 0.72, { q: 0.7, a: d * 0.94, r: 0.02, pan: 0.45, pan1: 0 }); b.air(t, d, 260, 110, 0.6, { type: 'lowpass', a: d * 0.94, r: 0.02 }); });
  // ---- 9. it lands. After that there is his heart, one low string that remembers the tune, and the rest of the war behind a wall
  at(H.fall, 'bomb', (b, t) => { b.boom(t, 1.45, 1.5, { wet: 0.7 }); b.deaf(t + 0.16, 3.7); }); tune(WAR.root, MINOR, H.fall + 0.25, 0.46).slice(0, 4).forEach((q, i) => at(q.t, 'one string', (b, t) => { b.strings([q.n], t, q.d * 1.08, 0.17, { bus: b.near, a: 0.16, r: 0.3, cut: 950, wet: 0 }); b.strings([q.n - 12], t, q.d * 1.08, 0.075 + 0.012 * i, { bus: b.near, a: 0.2, r: 0.3, cut: 520, wet: 0 }); }));
  [0.75, 1.55, 2.3, 2.95, 3.5].forEach((d, i) => at(H.fall + d, 'heart', (b, t) => b.heart(t, 0.36 + i * 0.04, b.near))); at(H.turn, 'he looks back', (b, t) => b.voice('sine', 98, 49, t, 0.9, 0.20, { bus: b.near, slide: 0.12, wet: 0 })); [[31.9, -0.6], [32.9, 0.5], [33.6, -0.2], [34.2, 0.7]].forEach(([t, p]) => at(t, 'burst far off', (b, x) => b.boom(x, 0.20, 0.6, { pan: p })));
  // 10. three guns, three chords
  [[45, 57, 60, 64], [41, 57, 60, 65], [40, 56, 59, 64]].forEach((c, i) => at(H.guns[i], 'gun', (b, t) => { b.boom(t, 0.9 + i * 0.12, 0.9 + i * 0.1, { pan: [-0.35, 0, 0.35][i] }); for (const n of c) b.brass(n, t, 0.8, 0.17 + i * 0.03, { bright: 3000 }); b.strings(c.map(n => n + 12), t, 0.95, 0.12, { a: 0.03, r: 0.3, cut: 3400 }); b.air(t, 1.3, 7000, 5200, 0.10, { type: 'highpass', wet: 0.4 }); }));
  at(H.shell - 1.25, 'falling shell', (b, t) => { b.air(t, 1.25, 1500, 380, 0.70, { q: 0.7, a: 1.1, r: 0.02, pan: -0.5, pan1: 0 }); b.air(t, 1.25, 240, 100, 0.6, { type: 'lowpass', a: 1.1, r: 0.02 }); });
  // ---- 11. the hit, and everything runs down like a clockwork
  at(H.shell, 'shell', (b, t) => { b.boom(t, 1.5, 1.7, { wet: 0.8 }); b.voice('sawtooth', 220, 18, t + 0.12, 1.5, 0.30, { slide: 1.35, a: 0.05, r: 0.5, cut: 1600, cut1: 90, wet: 0.6 }); b.voice('sawtooth', 331, 26, t + 0.12, 1.5, 0.16, { slide: 1.35, a: 0.05, r: 0.5, cut: 1800, cut1: 90, wet: 0.6 }); b.voice('sine', 49, 44, t + 0.6, 4.3, 0.035, { a: 1, r: 1, wet: 0.2 }); });
  for (let i = 0, d = 0.05, t = H.shell + 0.35; t < H.shell + 1.7; i++, t += d, d *= 1.24) at(t, 'debris slows', (b, x) => b.air(x, 0.05 + i * 0.012, 700 / (1 + i * 0.12), 600 / (1 + i * 0.12), 0.20, { q: 0.7, wet: 0.7, pan: sin(i * 2.4) * 0.8 }));
  H.steps.forEach((h, i) => at(h, 'footstep', (b, t) => b.tread(t, 0.42 + i * 0.22)));
  // ---- 12. click
  at(H.lamp, 'lamp', (b, t) => { b.click(t, 1.0); b.voice('sine', 100, 100, t + 0.04, 19, 0.007, { a: 0.3, r: 2, wet: 0 }); b.rain(t + 0.4, 21, 0.028); });
  at(H.drop, 'it all drops', (b, t) => { for (let i = 0; i < 34; i++) { const d = 0.12 + R() * 0.55 + (i > 24 ? 0.25 : 0), f = 150 + R() * 260; b.knock(t + d, 0.06 + R() * 0.18, f); } b.air(t + 0.1, 0.7, 700, 300, 0.12, { q: 0.4, a: 0.3, r: 0.4, echo: b.room }); });
  // ---- 13 and 14. the same tune on a music box, then the whole toy band
  [0, 1, 2].forEach(k => { const t0 = TOYS.at + k * 4;
    tune(TOYS.root, MAJOR, t0, 0.25).forEach(q => at(q.t, 'tune, music box', (b, t) => { b.box(q.n, t, k ? 0.26 : 0.32); if (k) b.piano(q.n, t, 0.19); if (k === 2) { b.reed(q.n - 12, t, q.d * 0.9, 0.08); b.box(q.n + 12, t, 0.10); } }));
    [[60, 64, 67], [60, 65, 69], [57, 60, 64], [55, 59, 62]].forEach((c, j) => { const t = t0 + j; at(t, 'toy band', (b, x) => { b.pluck(c[0] - 12, x, k ? 0.36 : 0.24); [0.25, 0.75].forEach(d => { if (k) c.forEach(n => b.pluck(n, x + d, 0.10)); }); if (!k) c.forEach((n, i) => b.box(n + 12, x + 0.25 + i * 0.125, 0.08)); b.pluck(c[0] - (k ? 5 : 0), x + 0.5, k ? 0.28 : 0.12); if (k === 2) { b.strings(c.map(n => n + 0), x, 1.15, 0.12, { a: 0.15, r: 0.3, cut: 1500, wet: 0.3, echo: b.room }); [0, 0.5].forEach(d => b.knock(x + d, 0.08, 190)); [0.25, 0.75].forEach(d => b.air(x + d, 0.05, 2600, 2000, 0.05, { bus: b.mus, wet: 0.3, echo: b.room })); } }); }); });
  // thunder over the house, on the very instrument that played the guns
  at(H.thunder, 'thunder', (b, t) => { [[0, 0.34, 0.5], [0.16, 0.42, 0.1], [0.42, 0.30, -0.4], [0.95, 0.20, -0.7], [1.5, 0.12, 0.3]].forEach(([d, v, p]) => b.far(t + d, v, p)); b.air(t, 3.2, 240, 60, 0.16, { type: 'lowpass', a: 0.08, r: 2.4, beat: 4.1, deep: 0.5, wet: 0.6 }); });
  // ---- 15. he wobbles, he goes over, and the box is opened
  at(TOYS.at + 12, 'held note', (b, t) => { b.box(79, t, 0.20); b.box(83, t, 0.12); b.pluck(43, t, 0.28); });
  for (let i = 0; i < 9; i++) at(H.wobble + i * 0.105 - i * i * 0.002, 'wobble', (b, t) => b.knock(t, 0.08 + 0.018 * i, i % 2 ? 230 : 255)); at(H.tik, 'tik', (b, t) => { b.knock(t, 0.75, 300); b.knock(t + 0.085, 0.24, 330); b.knock(t + 0.135, 0.09, 345); });
  const last = tune(TOYS.root, MAJOR, 0, 0.25).slice(4, 8); last.forEach((q, i) => at(H.title - 1 + i * 0.25, 'last bar', (b, t) => { b.box(q.n, t, 0.28); if (i % 2 === 0) b.pluck([48, 0, 43][i], t, 0.28); }));
  at(H.title, 'title', (b, t) => { for (const n of [72, 76, 79, 84]) b.box(n, t, 0.22); b.piano(72, t, 0.22); for (const n of [36, 48]) b.pluck(n, t, 0.42); b.strings([48, 55, 60, 64], t, 2.6, 0.17, { a: 0.06, r: 1.8, cut: 1600, wet: 0.3, echo: b.room }); });
  for (let i = 0; i < 6; i++) at(H.title + 0.30 + i * 0.07, 'letter', (b, t) => b.knock(t, 0.42, [300, 340, 320, 370, 350, 270][i]));
  return L.sort((a, b) => a[0] - b[0]);
}

// ------------------------------------------------------------------ playing it with the picture
export class Score {
  constructor(audio) {
    this.audio = audio; audio.loud(true, this); this.c = audio.ctx || null; this.list = score(); this.next = 0; if (!this.c) return;
    this.band = new Band(this.c, this.c.destination, audio.muted ? 0 : min(1.3, audio.settings.music * 1.9), audio.muted ? 0 : min(1.2, audio.settings.sfx * 1.15)); this.band.swell.gain.value = 0.6;
  }
  get on() { return !!this.c && this.c.state === 'running'; }
  // the picture stands still until the film is ready: wind, and guns a long way off
  wake() { if (!this.c) return; const t = this.c.currentTime + 0.05; this.wind = this.band.air(t, 40, 420, 300, 0.075, { a: 0.9, r: 3, q: 0.7, beat: 0.23, deep: 0.5, wet: 0.1 }); this.gun = t + 0.7; }
  waiting() { if (!this.on || this.t0 !== undefined) return; if (this.gun < this.c.currentTime + 0.3) { this.band.far(max(this.gun, this.c.currentTime), 0.18 + 0.16 * random(), random() * 1.4 - 0.7); this.gun = this.c.currentTime + 1.2 + 2.2 * random(); } }
  start() { if (!this.c) return; const t = this.c.currentTime; this.t0 = t + 0.15; this.synced = this.on; if (this.wind) { this.wind.gain.cancelScheduledValues(t); this.wind.gain.setTargetAtTime(0, t, 0.8); } }
  // seconds of the film heard so far, or null without sound
  time() { if (!this.on || this.t0 === undefined || !this.synced) return null; return this.c.currentTime - this.t0 - min(0.25, this.c.outputLatency || this.c.baseLatency || 0); }
  tend(T, ahead = 0.6) {
    if (!this.on || this.t0 === undefined) return; if (!this.synced) { this.t0 = this.c.currentTime + 0.05 - T; this.synced = true; } const now = this.c.currentTime - this.t0;
    while (this.next < this.list.length && this.list[this.next][0] < now + ahead) { const [t, , play] = this.list[this.next++]; if (t > now - 0.05) play(this.band, this.t0 + t); }
  }
  pause(hidden) { if (!this.c) return; if (hidden) this.c.suspend(); else this.c.resume(); }
  stop(d) { setTimeout(() => this.audio.loud(false, this), d * 1000 + 300); if (!this.c) return; const t = this.c.currentTime, b = this.band; if (this.c.state === 'suspended') this.c.resume(); b.all.gain.setValueAtTime(0.6, t); b.all.gain.linearRampToValueAtTime(0, t + d); b.silence(t + d + 0.05); this.next = this.list.length; setTimeout(() => b.all.disconnect(), d * 1000 + 300); }
}
