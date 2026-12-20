// The painted-toy palette. One place for every colour the board uses.
export const INK = '#231d2e';          // outlines and text
export const CREAM = '#fff5e1';
export const PAPER = '#f6e7c8';

export const LAND = {
  plains: ['#8fd067', '#89c962', '#95d56c', '#86c45d'], plainsTuft: '#6fb34c',
  forest: ['#5fae4f', '#5aa64b', '#64b453'],
  hills: ['#bfcb6e', '#b6c366'], hillLight: '#d9e28f', hillShade: '#97a650',
  sand: ['#f2d792', '#eecf86'], sandShade: '#d8b56a',
  mountain: '#9aa1ad', mountainLight: '#c9ced8', mountainDark: '#6c7282', snow: '#ffffff',
  cliff: '#b07a4b', cliffDark: '#7d5233',
};
export const WATER = { deep: '#2e71b4', shallow: '#6cc4ee', wave: '#d4f1ff', foam: '#f2fbff' };
export const TREE = { canopy: '#3e9a46', light: '#6dc95c', dark: '#2b7438', trunk: '#8b5a2b' };
export const WOOD = { frame: '#a0673a', light: '#c58a54', dark: '#6e4224', grain: '#8a5530' };
// The toy chest the map sits in: wood, its inner walls in shade on the far sides and lit on the near ones, with brass
// corner caps; and the playroom rug it stands on. Honey wood on a plum rug to start with; higher ranks unlock other
// woods and rugs (src/client/profile.js), and setLooks puts the player's choice in place before the board is painted.
export const LOOKS = {
  chest: {
    honey:  { rim: '#d39050', rimLight: '#eab06c', rimDark: '#a8662f', grain: '#bb7a3f', wallShade: '#6f3f20', wallLit: '#c07f42' },
    walnut: { rim: '#8d5d3b', rimLight: '#ad7a52', rimDark: '#613d24', grain: '#764b2f', wallShade: '#3e2415', wallLit: '#7d5235' },
    red:    { rim: '#d4493e', rimLight: '#f07a66', rimDark: '#9c2d27', grain: '#c03f36', wallShade: '#5e1d1c', wallLit: '#b9463b' },   // painted, like a toy chest from a shop
  },
  rug: { plum: '#4a3f6b', moss: '#3f5c46', navy: '#2e3e64' },
};
export const CHEST = { ...LOOKS.chest.honey, brass: '#f0c04a', brassLight: '#fbe08a', brassDark: '#b9862a' };
export const RUG = { color: LOOKS.rug.plum };   // the rug round the toy chest
export function setLooks({ chest, rug } = {}) {
  Object.assign(CHEST, LOOKS.chest[chest] || LOOKS.chest.honey);
  RUG.color = LOOKS.rug[rug] || LOOKS.rug.plum;
}

export function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (f >= 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
  else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
  return '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}
export function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
