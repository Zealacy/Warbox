// Phones and tablets get touch wording ("tap") instead of mouse and keyboard wording.
export const touch = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
