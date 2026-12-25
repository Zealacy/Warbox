// Hand-drawn vector icons (inline SVG). No emoji anywhere in the interface.
const I = {
  people: '<circle cx="9" cy="8" r="3.2" fill="currentColor"/><path d="M3.5 19c0-4 2.5-6 5.5-6s5.5 2 5.5 6z" fill="currentColor"/><circle cx="16.5" cy="9" r="2.6" fill="currentColor"/><path d="M15 13.5c3 0 5.5 1.6 5.5 5.5h-4" fill="currentColor"/>',
  line: '<path d="M14 3v18" stroke-width="2.4"/><path d="M14 2l-2.5 4h5z" fill="currentColor"/><circle cx="9" cy="13" r="5" fill="currentColor"/>',
  ranged: '<path d="M7 3c7 3 7 15 0 18" fill="none" stroke-width="2.4"/><path d="M7 3v18" stroke-width="1"/><path d="M5 12h14" stroke-width="2"/><path d="M20 12l-4-2.5v5z" fill="currentColor"/>',
  shock: '<path d="M4 20l3-8 6-6 5 1-1 4-4 1 2 8z" fill="currentColor"/><circle cx="16" cy="8.5" r="0.9" fill="#fff" stroke="none"/>',
  siege: '<circle cx="9" cy="15" r="5" fill="currentColor"/><path d="M11 11l8-6" stroke-width="4"/><circle cx="20" cy="4.5" r="1.5" fill="currentColor"/>',
  patrol: '<path d="M2.5 15h19l-3.6 5.5H6z" fill="currentColor"/><path d="M10.5 15V2.5" stroke-width="2"/><path d="M13 4l6.5 8.5H13z" fill="currentColor"/><path d="M8 7.5l-3.6 5H8z" fill="currentColor" stroke-width="1.4"/>',
  fighter: '<path d="M10.6 2.5h2.8l.6 5.2 8 1.4v3.6l-8 .6-.9 5 3 1.6v2.1h-8.2v-2.1l3-1.6-.9-5-8-.6V9.1l8-1.4z" fill="currentColor" stroke-width="1.4"/><path d="M8.3 2.7h7.4" stroke-width="2"/>',
  bomber: '<path d="M10.4 3h3.2l.5 4.3h8.4v3.9l-8.4 1.3-.7 5.7 3.2 1.3v2H7.4v-2l3.2-1.3-.7-5.7-8.4-1.3V7.3h8.4z" fill="currentColor" stroke-width="1.4"/><path d="M4 5.6h3.8M16.2 5.6H20" stroke-width="2"/><path d="M12 7v5" stroke="#f6e7c8" stroke-width="1.6"/>',
  gunship: '<path d="M1.5 14.5h21l-2.8 6H4z" fill="currentColor"/><path d="M5 14V10h8v4z" fill="currentColor"/><path d="M7.8 10V4" stroke-width="3.4"/><path d="M13 11l8-4.5" stroke-width="2.8"/>',
  barracks: '<path d="M3 11l9-6 9 6v9H3z" fill="currentColor"/><path d="M10 20v-5h4v5" fill="#f6e7c8" stroke-width="1.4"/>',
  fort: '<path d="M4 21V8h3v3h3V8h4v3h3V8h3v13z" fill="currentColor"/><path d="M10 21v-5h4v5" fill="#f6e7c8" stroke-width="1.4"/>',
  market: '<path d="M3 9l2-5h14l2 5z" fill="currentColor"/><path d="M5 9v11h14V9" fill="#f6e7c8" stroke-width="1.6"/><circle cx="12" cy="15" r="2.5" fill="currentColor"/>',
  workshop: '<circle cx="12" cy="12" r="5" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="#f6e7c8" stroke-width="1.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" stroke-width="2.6"/>',
  airfield: '<path d="M3 20.5V12c0-4.5 3.8-7.5 9-7.5s9 3 9 7.5v8.5z" fill="currentColor"/><path d="M6.5 20.5v-7h11v7" fill="#f6e7c8" stroke-width="1.4"/><path d="M12 13.8v4.9M7.8 15.6h8.4" stroke-width="2"/>',
  harbour: '<path d="M12 4v15" stroke-width="2.2"/><circle cx="12" cy="4.5" r="1.8" fill="none" stroke-width="1.8"/><path d="M8 8h8" stroke-width="2"/><path d="M4 13c0 4.5 3.6 7 8 7s8-2.5 8-7" fill="none" stroke-width="2.4"/><path d="M2.5 14.5L4 12l2 2.3M21.5 14.5L20 12l-2 2.3" fill="currentColor" stroke-width="1.4"/>',
  farm: '<path d="M3 20l3-9h12l3 9z" fill="#f6e7c8" stroke-width="1.4"/><path d="M5 17h14M6 14h12" stroke-width="1.6"/><path d="M8 11V6l4-3 4 3v5z" fill="currentColor"/>',
  lumber: '<rect x="2" y="12" width="13" height="7" rx="3.5" fill="currentColor"/><ellipse cx="15" cy="15.5" rx="2.2" ry="3.5" fill="#f6e7c8" stroke-width="1.4"/><path d="M14 3l7 7-2.5 2.5-7-7z" fill="currentColor"/><path d="M15.5 9.5l-3 3" stroke-width="1.4"/>',
  claim: '<path d="M6 21V4" stroke-width="2.4"/><path d="M6 4h12l-3 4 3 4H6z" fill="currentColor"/>',
  age: '<path d="M12 2l2.6 6.3 6.4.5-4.9 4.2 1.5 6.5L12 16l-5.6 3.5 1.5-6.5L3 8.8l6.4-.5z" fill="currentColor"/>',
  crown: '<path d="M3 18l1.5-10 5 5L12 6l2.5 7 5-5L21 18z" fill="currentColor"/><path d="M3 21h18" stroke-width="2.4"/>',
  hold: '<path d="M12 3l7 3v6c0 5-3.5 8-7 9-3.5-1-7-4-7-9V6z" fill="currentColor"/>',
  attack: '<path d="M4 20L18 6M14 4h6v6" fill="none" stroke-width="2.6"/><path d="M4 14l6 6" stroke-width="2.6"/>',
  pause: '<rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/>',
  play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16" stroke-width="2.6"/>',
  sound: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8c2 2 2 6 0 8M18.5 5.5c3.5 3.5 3.5 9.5 0 13" fill="none" stroke-width="2"/>',
  mute: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" stroke-width="2.2"/>',
  war: '<path d="M5 19L19 5M19 19L5 5" stroke-width="2.6"/><path d="M3 17l4 4M17 3l4 4M3 7l4-4M17 21l4-4" stroke-width="2.6"/>',
  peace: '<path d="M12 21c-5-3-8-6.5-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 3.5c0 4-3 7.5-8 10.5z" fill="currentColor"/>',
  ally: '<path d="M3 12l4-4 4 3 2-2 4 1 4 4-6 6-3-2-2 2z" fill="currentColor"/>',
  skull: '<path d="M12 3c-4.5 0-7.5 3-7.5 7 0 2.4 1.2 4 2.5 5v3h10v-3c1.3-1 2.5-2.6 2.5-5 0-4-3-7-7.5-7z" fill="currentColor"/><circle cx="9" cy="11" r="1.7" fill="#f6e7c8" stroke="none"/><circle cx="15" cy="11" r="1.7" fill="#f6e7c8" stroke="none"/>',
  flag: '<path d="M6 21V3" stroke-width="2.4"/><path d="M6 4h11l-2.5 3.5L17 11H6z" fill="currentColor"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" stroke-width="2.6"/>',
  lock: '<path d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3" fill="none" stroke-width="2.6"/><rect x="5" y="11" width="14" height="10" rx="2.5" fill="currentColor"/>',
  star: '<path d="M12 3l2.4 5.6 6 .6-4.6 4 1.4 6-5.2-3.2L6.8 19l1.4-6-4.6-4 6-.6z" fill="currentColor"/>',
  timer: '<circle cx="12" cy="13" r="8" fill="none" stroke-width="2.2"/><path d="M12 13V8.5M9.5 2.5h5" stroke-width="2.2"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="currentColor"/><path d="M9 4v14M15 6v14" stroke-width="1.4" stroke="#f6e7c8"/>',
  arrow: '<path d="M4 12h14" stroke-width="2.6"/><path d="M13 6l6 6-6 6" stroke-width="2.6"/>',
  back: '<path d="M20 12H6" stroke-width="2.8"/><path d="M11 6l-6 6 6 6" stroke-width="2.8"/>',
  undo: '<path d="M5 9h9a5.5 5.5 0 0 1 0 11H8" stroke-width="2.8"/><path d="M9 4L4 9l5 5" stroke-width="2.8"/>',
  redo: '<path d="M19 9h-9a5.5 5.5 0 0 0 0 11h6" stroke-width="2.8"/><path d="M15 4l5 5-5 5" stroke-width="2.8"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="4" stroke-width="2.4"/><g fill="currentColor" stroke="none"><circle cx="9" cy="9" r="1.7"/><circle cx="15" cy="9" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="9" cy="15" r="1.7"/><circle cx="15" cy="15" r="1.7"/></g>',
  hand: '<path d="M8.5 13V6.2a1.6 1.6 0 0 1 3.2 0V11 4.6a1.6 1.6 0 0 1 3.2 0V11 6a1.6 1.6 0 0 1 3.2 0v8.5c0 4-2.4 6.5-6 6.5-3 0-4.6-1.2-6-3.7L3.8 13c-.8-1.6 1.2-2.8 2.4-1.5z" fill="#fffaf0" stroke-width="2"/>',
  bucket: '<path d="M4 11l8-8 8 8-7.5 8a2 2 0 0 1-3 0z" fill="#fffaf0" stroke-width="2.2"/><path d="M5.5 12h13L12.4 19a2 2 0 0 1-2.8 0z" fill="currentColor" stroke="none"/><path d="M21 15c1 1.6 1.3 2.4 1.3 3.2a1.4 1.4 0 0 1-2.8 0c0-.8.5-1.6 1.5-3.2z" fill="currentColor" stroke-width="1"/>',
  tick: '<path d="M5 13l5 5L19 6" stroke-width="3"/>',
  warn: '<path d="M12 3.5L22 20.5H2z" fill="currentColor"/><path d="M12 10v5M12 17.8v.2" stroke="#fffaf0" stroke-width="2.4"/>',
};

// Resource tokens: little toy props drawn on a 32-unit grid with the same ink outline and upper-left light as the
// soldiers and buildings: a tied sheaf of wheat, a stack of logs, and a crowned coin with a pile behind it. Used in the
// top bar, on costs, in panels and (as images) on the map's region labels.
const K = '#231d2e';
const ear = (x, y, a, s = 1) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">
  <path d="M0 -7.2V-11M-1.1 -6.2L-3.2 -9.8M1.1 -6.2L3.2 -9.8" stroke="#a8741c" stroke-width=".9" stroke-linecap="round"/>
  <path d="M0 -7.4C3.9 -4.6 3.9 4 0 6.8C-3.9 4 -3.9 -4.6 0 -7.4Z" fill="url(#fEar)" stroke="${K}" stroke-width="1.3"/>
  <path d="M0 -5.8V5.4M-2.9 -2.2Q0 -.8 2.9 -2.2M-3.1 1Q0 2.4 3.1 1M-2.3 4Q0 5.1 2.3 4" stroke="#b77c14" stroke-width=".9" fill="none" stroke-linecap="round"/>
  <path d="M-1.6 -4.8Q-2.2 -2.5 -1.9 -.4" stroke="#fff8d0" stroke-width="1" fill="none" stroke-linecap="round" opacity=".9"/></g>`;
const logEnd = (cx, cy, r, ox, oy) => `
  <path d="M${cx} ${cy}L${cx + ox} ${cy + oy}" stroke="${K}" stroke-width="${2 * r + 2.6}" stroke-linecap="round"/>
  <path d="M${cx} ${cy}L${cx + ox} ${cy + oy}" stroke="url(#wBark)" stroke-width="${2 * r}" stroke-linecap="round"/>
  <path d="M${cx + 1} ${cy - r * .55}L${cx + ox + 1.2} ${cy + oy - r * .5}" stroke="#c98a4e" stroke-width="1.1" stroke-linecap="round" opacity=".9"/>
  <path d="M${cx + 1.5} ${cy + r * .45}L${cx + ox + 1} ${cy + oy + r * .5}" stroke="#5e3416" stroke-width="1" stroke-linecap="round" opacity=".8"/>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#wRing)" stroke="${K}" stroke-width="1.3"/>
  <circle cx="${cx}" cy="${cy}" r="${r * .62}" fill="none" stroke="#c99254" stroke-width=".9"/>
  <circle cx="${cx}" cy="${cy}" r="${r * .27}" fill="none" stroke="#c99254" stroke-width=".9"/>
  <path d="M${cx + r * .15} ${cy - r * .1}L${cx + r * .7} ${cy - r * .55}" stroke="#a8713a" stroke-width=".8" stroke-linecap="round"/>`;
const TOKENS = {
  food: `<defs><linearGradient id="fEar" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0a6"/><stop offset=".45" stop-color="#ffcb3d"/><stop offset="1" stop-color="#e08f12"/></linearGradient>
    <linearGradient id="fStalk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f3c45a"/><stop offset="1" stop-color="#c98a22"/></linearGradient>
    <linearGradient id="fBand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a62"/><stop offset="1" stop-color="#d63a2c"/></linearGradient></defs>
    <path d="M12.4 18.4L19.6 18.4L18 22.2L22.4 30.2Q16 31.6 9.6 30.2L14 22.2Z" fill="url(#fStalk)" stroke="${K}" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M14.4 23.5L11.8 29.6M16 23.5V30.4M17.6 23.5L20.2 29.6" stroke="#a8741c" stroke-width=".9" stroke-linecap="round"/>
    ${ear(9.6, 14.2, -32, 1.04)}${ear(22.4, 14.2, 32, 1.04)}${ear(16, 12.2, 0, 1.1)}
    <rect x="11.6" y="19.6" width="8.8" height="3.8" rx="1.7" fill="url(#fBand)" stroke="${K}" stroke-width="1.2"/>
    <path d="M13.4 20.8h4.6" stroke="#ffb3a6" stroke-width=".9" stroke-linecap="round"/>`,
  wood: `<defs><linearGradient id="wBark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b87a45"/><stop offset=".6" stop-color="#8a5328"/><stop offset="1" stop-color="#6a3c1a"/></linearGradient>
    <radialGradient id="wRing" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#fff0c8"/><stop offset=".7" stop-color="#f1cc8a"/><stop offset="1" stop-color="#dcab62"/></radialGradient></defs>
    ${logEnd(8.2, 24, 5.5, 5.4, -3.8)}${logEnd(19.6, 24, 5.5, 5.4, -3.8)}${logEnd(13.9, 14.4, 5.5, 5.4, -3.8)}
    <path d="M22.6 7.4Q25.1 4.6 27.7 5.4Q26.5 8.6 22.6 7.4Z" fill="#7cc24a" stroke="${K}" stroke-width="1.1" stroke-linejoin="round"/><path d="M20.9 9.8Q21.7 8.2 22.8 7.4" stroke="#5a8f30" stroke-width="1" fill="none" stroke-linecap="round"/>`,
  gold: `<defs><radialGradient id="gFace" cx=".34" cy=".3" r=".85"><stop offset="0" stop-color="#fff7c9"/><stop offset=".42" stop-color="#ffd43f"/><stop offset="1" stop-color="#e6970f"/></radialGradient>
    <linearGradient id="gEdge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e09a14"/><stop offset="1" stop-color="#9a5806"/></linearGradient></defs>
    <ellipse cx="22.4" cy="25.6" rx="7.8" ry="3" fill="url(#gEdge)" stroke="${K}" stroke-width="1.3"/>
    <ellipse cx="22.4" cy="24" rx="7.8" ry="3" fill="#ffcc38" stroke="${K}" stroke-width="1.3"/>
    <ellipse cx="22.4" cy="21.4" rx="7.8" ry="3" fill="url(#gEdge)" stroke="${K}" stroke-width="1.3"/>
    <ellipse cx="22.4" cy="19.8" rx="7.8" ry="3" fill="#ffd84d" stroke="${K}" stroke-width="1.3"/>
    <ellipse cx="22.4" cy="19.8" rx="4.6" ry="1.6" fill="none" stroke="#d99312" stroke-width=".9"/>
    <ellipse cx="13.4" cy="15.8" rx="9.6" ry="10.4" fill="url(#gEdge)" stroke="${K}" stroke-width="1.3"/>
    <ellipse cx="12.2" cy="15.2" rx="9.3" ry="10.2" fill="url(#gFace)" stroke="${K}" stroke-width="1.3"/>
    <ellipse cx="12.2" cy="15.2" rx="6.7" ry="7.5" fill="none" stroke="#cf880f" stroke-width="1.1"/>
    <path d="M8.4 18.6L7.6 12.4L10.4 14.6L12.2 10.6L14 14.6L16.8 12.4L16 18.6Z" fill="#ffe27a" stroke="#b5700a" stroke-width="1" stroke-linejoin="round"/>
    <path d="M5.4 11.2A8.4 8.4 0 0 1 9.4 6.1" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".9"/>`,
};
export const TOKEN_SVG = name => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="64" height="64" fill="none" stroke-linecap="round" stroke-linejoin="round">${TOKENS[name]}</svg>`;

export function icon(name, size = 20, extra = '') {
  if (TOKENS[name]) return `<svg class="ico tok ${extra}" viewBox="0 0 32 32" width="${size}" height="${size}" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TOKENS[name]}</svg>`;
  return `<svg class="ico ${extra}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[name] || ''}</svg>`;
}
