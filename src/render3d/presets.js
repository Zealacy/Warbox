// How finely the toy board is drawn. pixels: the most it is drawn with; budget: triangles a picture, shadows included;
// bits: how much flies about; fine: below 1 the models are taken a size simpler; look: which set of shaders.
export const PRESETS = {
  showcase: { scale: 1, msaa: 4, shadow: 4096, taps: 28, ao: true, blur: 40, pixels: 4.2e6, budget: 5e6, bits: 1, look: 'LAMP' },
  tabletop: { scale: 1, msaa: 4, shadow: 4096, taps: 28, ao: true, blur: 40, pixels: 4.2e6, budget: 5e6, bits: 1 },
  eased: { scale: 0.8, msaa: 4, shadow: 2048, taps: 16, ao: true, blur: 22, pixels: 2.2e6, budget: 2.4e6, bits: 0.6 },   // Tabletop for a slower machine; only Auto picks it
  light: { scale: 0.7, msaa: 0, shadow: 1024, taps: 4, ao: false, blur: 0, pixels: 1.1e6, budget: 7e5, bits: 0.25, fine: 0.7, look: 'LITE' },
};
export const CHOICES = [['auto', 'Auto'], ['light', 'Light'], ['tabletop', 'Tabletop'], ['showcase', 'Showcase'], ['classic', 'Classic']];
export const SLOWER = { showcase: 'tabletop', tabletop: 'eased', eased: 'light' };

// a choice saved by an earlier version, or anything else found in the settings
const BEFORE = new Map([['high', 'tabletop'], ['medium', 'auto'], ['low', 'light']]);
export const carried = g => (CHOICES.some(c => c[0] === g) ? g : BEFORE.get(g) || 'auto');

// Automatic: a first guess from the graphics chip and the kind of screen. It steps down later if the pictures come too slowly.
export function pick(chip, { touch, small }) {
  if (touch && small || /mali|adreno|powervr|videocore/i.test(chip)) return 'light'; if (touch) return 'eased';
  if (/\bhd graphics/i.test(chip) && !/uhd|or similar/i.test(chip)) return 'light';
  if (/intel|radeon\(tm\) graphics/i.test(chip) && !/arc/i.test(chip)) return 'eased';
  return /geforce rtx|radeon rx [5-9]\d{3}|apple m\d+ (pro|max|ultra)/i.test(chip) ? 'showcase' : 'tabletop';
}
