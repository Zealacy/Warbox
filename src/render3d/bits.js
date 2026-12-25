// Small loose things: shots, splinters, sand, and the clear plastic pieces that stand for flashes, flames and splashes.
import { card, clear, lit, metal, own, painted, plastic, print, wood } from './kit.js';

const { sin, cos, PI } = Math;
const spikes = (k, n, seed, f) => { for (let i = 0; i < n; i++) { const a = i * 2.39996 + seed, u = 1 - (i + 0.5) / n * 1.15, r = Math.sqrt(Math.max(0, 1 - u * u)); f([cos(a) * r, u, sin(a) * r], i); } };
const cone = (k, d, a, b, r, paint) => k.rod(d.map(v => v * a), d.map(v => v * b), r, paint, { r1: 0.05, n: 6 });
export const LOOSE = {
  grit(k) { k.lathe([0, 0.5, 0], [[0.01, -0.9], [0.95, 0], [0.01, 0.9]], own(plastic('#ffffff', { rough: 0.95 })), { n: 4 }); },
  chunk(k) { k.box([0, 0, 0], [3.4, 1.6, 2.4], own(plastic('#ffffff')), { bevel: 0.2, ry: 12 }).box([1.4, 0.4, 0.6], [2, 1.5, 1.2], own(plastic('#ffffff')), { bevel: 0.2, ry: -30 }); },
  stick(k) { k.box([0, 0, 0], [1.3, 1, 9], own(wood('#ffffff')), { bevel: 0.2 }).box([0.5, 0.2, 3], [0.7, 0.8, 5], own(wood('#ffffff')), { bevel: 0.1, ry: 9 }); },
  block(k) { k.box([0, 0, 0], [6.4, 5, 5], own(painted('#ffffff')), { bevel: 0.5 }); },
  paper(k) { k.sheet([0, 0.5, 1].map(v => [0, 0.5, 1].map(u => [(u - 0.5) * 3, 0.4 + 0.5 * sin(u * 3), (v - 0.5) * 4.4])), own(print('#ffffff'))); },
  // clear orange plastic, as sold to stick on the end of a toy gun
  flash(k) { k.at([0, 0, 0], [90, 0, 0], k => { spikes(k, 9, 0.4, (d, i) => cone(k, [d[0] * 0.55, Math.abs(d[1]) + 0.5, d[2] * 0.55], 0, 8 + (i % 3) * 3.4, 2.2, lit(i % 3 ? '#ff8a1c' : '#ffc53a'))); k.ball([0, 1.6, 0], 2.9, lit('#ffe08a')); }); },
  blast(k) { spikes(k, 17, 1, (d, i) => cone(k, d, 0, 17 + (i * 7 % 5) * 3.2, 4.2, lit(['#ff6a12', '#ff9a22', '#ffc640'][i % 3]))); k.ball([0, 0, 0], 8.4, lit('#ffdc7a')); },
  flame(k) { for (const [x, z, h, r, c] of [[0, 0, 17, 4.2, '#ff7a14'], [2.6, 1, 11, 2.8, '#ff9a22'], [-2.4, 1.2, 12.6, 2.9, '#ff8a1c'], [0.4, -2.2, 10, 2.6, '#ffb52e']]) k.lathe([x, 0, z], [[0.01, 0], [r * 0.7, h * 0.06], [r, h * 0.24], [r * 0.72, h * 0.5], [r * 0.3, h * 0.78], [0.01, h]], lit(c), { n: 9 }); k.lathe([0.2, 0.4, 0.8], [[0.01, 0], [2, 1.6], [1.4, 5], [0.01, 9]], lit('#ffe594'), { n: 8 }); },
  // resin splashes: a crown of drops round a ring of ripples
  crown(k) { const W = clear('#cfeaf2'); for (let i = 0; i < 13; i++) { const a = i / 13 * PI * 2, c = cos(a), s = sin(a), h = 11 + (i * 5 % 4) * 3; k.rod([c * 7, 0, s * 7], [c * 11.5, h, s * 11.5], 1.7, W, { r1: 0.5, n: 6 }).ball([c * 11.8, h + 0.6, s * 11.8], 1.15, W); } k.lathe([0, 0, 0], [[14.4, 0], [13, 0.9], [9.4, 0.6], [8.2, 2.6], [7.4, 5], [6.4, 3.4], [5.4, 0]], W, { n: 26 }); k.lathe([0, 0, 0], [[19, 0], [18, 0.8], [17, 0]], W, { n: 26 }); },
  drop(k) { k.ball([0, 0, 0], 1.25, clear('#cfeaf2')); },
  arrow(k) { k.rod([0, 0, -9], [0, 0, 8], 0.55, wood('#d3a867'), { n: 5 }).rod([0, 0, 7.6], [0, 0, 11], 1.3, metal('#b9bcc0'), { r1: 0.05, n: 6 }); for (let i = 0; i < 3; i++) k.at([0, 0, -6.6], [0, 0, i * 120], k => k.box([0, 0.3, 0], [0.35, 2.1, 5], own(print('#ffffff')), { bevel: 0 })); },
  shell(k) { k.ball([0, 0, 0], 2.7, metal('#4c4e55', { rough: 0.36 })); },
  round(k) { k.rod([0, 0, -3.4], [0, 0, 1.4], 0.75, metal('#d9a441', { rough: 0.22 }), { n: 7 }).rod([0, 0, 1.4], [0, 0, 3.6], 0.75, metal('#b8703c'), { r1: 0.15, n: 7 }); },
  rocket(k) { k.rod([0, 0, -8], [0, 0, 6], 1.7, own(plastic('#ffffff')), { n: 12 }).rod([0, 0, 6], [0, 0, 10.6], 1.7, plastic('#e9dfc6'), { r1: 0.1, n: 12 }); for (let i = 0; i < 4; i++) k.at([0, 0, -6.4], [0, 0, i * 90 + 45], k => k.box([0, 1.4, 0], [0.5, 2.8, 3.6], plastic('#33343a'), { bevel: 0.1 })); k.rod([0, 0, -8], [0, 0, -13], 1.3, lit('#ff9a22'), { r1: 0.1, n: 7 }); },
  // what a plane drops, and a length of the thread one hung from
  bomb(k) { k.rod([0, 0, -4], [0, 0, 2.6], 2, metal('#3b3e45', { rough: 0.4 }), { n: 12 }).at([0, 0, 2.6], [90, 0, 0], k => k.lathe([0, 0, 0], [[2, 0], [1.6, 2], [0.01, 3.4]], painted('#c8402f'), { n: 12 })).rod([0, 0, -7], [0, 0, -4], 0.7, metal('#3b3e45'), { r1: 2, n: 12 }); for (let i = 0; i < 4; i++) k.at([0, 0, -6.6], [0, 0, i * 90 + 45], k => k.box([0, 0.6, 0], [0.4, 2.2, 2.8], metal('#8a8d93'), { bevel: 0.1 })); },
  thread(k) { const p = i => [sin(i * 0.9) * 2.6, 0.4 + sin(i * 1.7) * 0.3, (i - 4) * 4.4]; for (let i = 0; i < 8; i++) k.rod(p(i), p(i + 1), 0.28, print('#f0e8d6'), { n: 4, bevel: 0 }); },
  // floating wreckage and a slab of the ground a gun stands on
  plank(k) { k.box([0, 0, 0], [3.4, 1.2, 15], own(painted('#ffffff')), { bevel: 0.3 }); },
  coin(k) { k.cyl([0, 0, 0], 3, 0.9, card('#e8d28e')); },
};
export function bit(k, name) { LOOSE[name](k); return k; }
