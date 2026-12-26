// The things hands bring to the table: a town's flag, the ruler that sweeps a town clear, the parcels a new age comes in,
// and the box the losers go back into. Millimetres, front towards +z.
import { BOX } from './packing.js';
import { LETTER } from '../cinema/letters.js';
import { card, metal, own, painted, print, string, wood } from './kit.js';

const { sin, cos, PI } = Math;
const KRAFT = print('#a97d4e', { rough: 0.85 }), INNER = print('#c9a273', { rough: 0.9 }), TWINE = string('#d8c7a2'), CARTON = card('#b98d58'), INK = print('#2b2622');
export const PARCEL = 40;                                     // a parcel is this wide, high and deep before it is cut to fit

export const PROPS = {
  // a cocktail stick with a paper flag folded round it
  stake(k) {
    k.cone([0, 0, 0], 2.2, 0.9, card('#8f6b45'), { n: 9 }).rod([0, -3, 0], [0, 45, 0], 0.72, wood('#e6cb96'), { n: 7 }).ball([0, 45.6, 0], 1.75, own(painted('#ffffff')));
    const rows = [0, 0.34, 0.68, 1].map(v => [0, 0.17, 0.34, 0.5, 0.67, 0.84, 1].map(u => [0.5 + u * 23, 43.4 - v * 13 - u * 1.2, v * 8 * u ** 0.6 + sin(u * 5.2 + v * 0.8) * 1.9 * u])); k.sheet(rows, own(print('#ffffff')));
    k.cyl([0, 28.6, 0], 1.05, 15.2, own(print('#ffffff'), '#e4e4e4'), { n: 8, bevel: 0 });
  },
  // a school ruler on its edge, its marks towards the front
  ruler(k) {
    k.box([0, 0, 0], [158, 25, 2.8], wood('#dcb673'), { bevel: 0.5 }).box([0, 0, 1.2], [158, 1.6, 0.9], metal('#b9bcc0'), { bevel: 0.1 }); if (k.fine === 2) return;
    for (let i = 0; i <= 30; i++) k.box([-75 + i * 5, 2, 1.5], [0.45, i % 2 ? 4.6 : i % 10 ? 7 : 10, 0.12], INK, { bevel: 0 });
  },
  // Four sides that fall outwards, each with a quarter of the lid folded in from its top edge, and string round it all.
  parcel(k) {
    const S = PARCEL, h = S / 2, t = 0.7;
    for (let i = 0; i < 4; i++) { const a = i * PI / 2; k.part('wall', [sin(a) * h, 0, cos(a) * h], k => k.box([0, 0, 0], [S, S, t], KRAFT, { bevel: 0.15 }).box([0, 0.3, -0.35], [S - 1.4, S - 0.6, t * 0.5], INNER, { bevel: 0 }), { yaw: a }); }
    for (let i = 0; i < 4; i++) { const a = i * PI / 2; k.part('lap', [sin(a) * h, 0, cos(a) * h], k => k.prism([[-h, 0], [h, 0], [0.6, h - 0.5], [-0.6, h - 0.5]], -t / 2, t / 2, KRAFT, { bevel: 0.12 }), { yaw: a, up: S }); }
    k.part('tie', [0, 0, 0], k => {
      const e = h + 0.9, y = S + 0.8; for (const [a, b] of [[1, 0], [0, 1]]) k.line([[-a * e, 0, -b * e], [-a * e, y, -b * e], [a * e, y, b * e], [a * e, 0, b * e]], 0.75, TWINE, { n: 5, bevel: 0 });
      for (const s of [-1, 1]) k.line([0, 1, 2, 3, 4, 5].map(i => { const a = i / 5 * PI * 2; return [s * (4.2 - 4.2 * cos(a)), y + 1 + 1.4 * sin(a / 2), 3 * sin(a) + s * 1.4]; }), 0.65, TWINE, { n: 5, bevel: 0 }).rod([0, y + 0.8, 0], [s * 5, y + 0.4, 6.6], 0.6, TWINE, { n: 5, bevel: 0 });
    });
  },
  // the box it all came out of, its name in cut-out card letters
  toybox(k) {
    const { wide: w, deep: d, high: h } = BOX, t = 2.2; k.box([0, 0, 0], [w, t, d], CARTON); for (const s of [-1, 1]) k.box([0, 0, s * (d - t) / 2], [w, h, t], CARTON, { bevel: 0.4 }).box([s * (w - t) / 2, 0, 0], [t, h, d - 2 * t], CARTON, { bevel: 0.4 });
    k.box([0, 6.5, d / 2 + 0.1], [w - 11, h - 13, 0.6], print('#a8281c'), { bevel: 0.1 }); const L = print('#f0e4c4'), z = d / 2 + 0.7, c = w * 0.0202, gap = 2.6, T = 6 * 5 * c + 5 * gap;
    [...'WARBOX'].forEach((ch, n) => { const x0 = -T / 2 + n * (5 * c + gap); for (const [a, b, e, f] of LETTER[ch]) k.rod([x0 + a * c, h / 2 + (b - 3.5) * c * 1.25, z], [x0 + e * c, h / 2 + (f - 3.5) * c * 1.25, z], 1.25, L, { n: 6, bevel: 0 }); });
    k.part('lid', [0, h + 0.2, -d / 2], k => { k.box([0, 0, d / 2], [w + 3, 1.6, d + 3], CARTON, { bevel: 0.3 }).box([0, -7, d + 1], [w + 3, 7.4, 1.4], CARTON, { bevel: 0.3 }); for (const s of [-1, 1]) k.box([s * (w / 2 + 0.9), -7, d / 2], [1.3, 7.4, d + 2], CARTON, { bevel: 0.3 }); k.box([0, 1.5, d / 2], [w * 0.55, 0.3, 8], print('#d9c79a'), { bevel: 0 }); });
  },
};
