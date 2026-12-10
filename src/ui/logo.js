// The WARBOX logo: a row of wooden alphabet blocks, each letter painted in a nation's colour inside a raised frame,
// set down a little crooked, the way a child lines blocks up. Drawn as inline SVG in the same ink as everything else.
import { NATION_COLORS } from '../config.js';
import { shade } from '../render/palette.js';

const INK = '#231d2e';
const TILT = [-5, 3, -2, 4, -3, 6], LIFT = [3, -3, 1, -1, 4, -2];

// One block: a front face with the letter, the top face lit from the upper left and the right face in shade.
export function block(ch, c, { tilt = 0, lift = 0, cls = 'blk' } = {}) {
  const d = 17, s = 90, x = 5, y = 5 + d, lip = shade(c, -0.45);
  return `<svg class="${cls}" viewBox="0 0 118 118" style="--tilt:${tilt}deg;--lift:${lift}px" aria-hidden="true">
    <path d="M${x} ${y}L${x + d} ${y - d}H${x + s + d}L${x + s} ${y}Z" fill="#fde3b3" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M${x + 13} ${y - 4}L${x + d + 4} ${y - d + 4}H${x + s + d - 13}L${x + s - 4} ${y - 4}Z" fill="none" stroke="${shade(c, 0.35)}" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M${x + s} ${y}L${x + s + d} ${y - d}V${y + s - d}L${x + s} ${y + s}Z" fill="#d79c55" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M${x + s + 4} ${y + 9}L${x + s + d - 4} ${y - d + 13}V${y + s - d - 9}L${x + s + 4} ${y + s - 13}Z" fill="none" stroke="${shade(c, -0.25)}" stroke-width="3" stroke-linejoin="round"/>
    <rect x="${x}" y="${y}" width="${s}" height="${s}" rx="4" fill="#f6cd8c" stroke="${INK}" stroke-width="5"/>
    <path d="M${x + 6} ${y + 30}q20 -6 40 0t38 -2M${x + 8} ${y + 62}q24 5 42 -1t32 3" stroke="#e8b46c" stroke-width="2" fill="none" stroke-linecap="round"/>
    <rect x="${x + 9}" y="${y + 9}" width="${s - 18}" height="${s - 18}" rx="6" fill="none" stroke="${shade(c, -0.3)}" stroke-width="5.5"/>
    <rect x="${x + 9}" y="${y + 9}" width="${s - 18}" height="${s - 18}" rx="6" fill="none" stroke="${c}" stroke-width="3.2"/>
    <path d="M${x + 4} ${y + 4}h${s - 10}" stroke="#ffeccb" stroke-width="2.4" stroke-linecap="round"/>
    <text x="${x + s / 2 + 2}" y="${y + s / 2 + 25}" text-anchor="middle" font-family="Titan One, Arial Rounded MT Bold, sans-serif" font-size="66" fill="${lip}">${ch}</text>
    <text x="${x + s / 2}" y="${y + s / 2 + 22}" text-anchor="middle" font-family="Titan One, Arial Rounded MT Bold, sans-serif" font-size="66" fill="${c}" stroke="${INK}" stroke-width="3.5" paint-order="stroke" stroke-linejoin="round">${ch}</text>
  </svg>`;
}

// The six letters take the first six nation colours: crimson, cobalt, amber, jade, violet, rose... in a cheerful order.
const ORDER = [1, 2, 4, 3, 5, 7];
export function blockLogo(word = 'WARBOX') {
  return [...word].map((ch, i) => block(ch, NATION_COLORS[ORDER[i % ORDER.length]].base, { tilt: TILT[i % 6], lift: LIFT[i % 6] })).join('');
}
