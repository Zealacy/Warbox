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
export const WATER = { deep: '#2c66b5', shallow: '#3f88d6', wave: '#73b4f0', foam: '#d8efff' };
export const TREE = { canopy: '#3e9a46', light: '#6dc95c', dark: '#2b7438', trunk: '#8b5a2b' };
export const WOOD = { frame: '#a0673a', light: '#c58a54', dark: '#6e4224', grain: '#8a5530' };
export const TABLE = '#1e3a53';   // the open sea round the map: the deep water fades into it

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
