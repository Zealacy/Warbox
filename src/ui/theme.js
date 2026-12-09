// The interface wears the player's nation colour: primary buttons, the selected option and the menu marker all
// take it, with white lettering when that is readable at the button's bold size (contrast 3.2:1), dark otherwise.
import { NATION_COLORS } from '../config.js';

const lum = hex => {
  const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
};

export function wearColour(index) {
  const c = NATION_COLORS[index] || NATION_COLORS[1], L = lum(c.base), s = document.documentElement.style;
  s.setProperty('--me', c.base);
  s.setProperty('--me-dark', c.dark);
  s.setProperty('--me-ink', 1.05 / (L + 0.05) >= 3.2 ? '#ffffff' : '#0e1b27');
}
