// Hand-drawn vector icons (inline SVG). No emoji anywhere in the interface.
const I = {
  people: '<circle cx="9" cy="8" r="3.2" fill="currentColor"/><path d="M3.5 19c0-4 2.5-6 5.5-6s5.5 2 5.5 6z" fill="currentColor"/><circle cx="16.5" cy="9" r="2.6" fill="currentColor"/><path d="M15 13.5c3 0 5.5 1.6 5.5 5.5h-4" fill="currentColor"/>',
  line: '<path d="M14 3v18" stroke-width="2.4"/><path d="M14 2l-2.5 4h5z" fill="currentColor"/><circle cx="9" cy="13" r="5" fill="currentColor"/>',
  ranged: '<path d="M7 3c7 3 7 15 0 18" fill="none" stroke-width="2.4"/><path d="M7 3v18" stroke-width="1"/><path d="M5 12h14" stroke-width="2"/><path d="M20 12l-4-2.5v5z" fill="currentColor"/>',
  shock: '<path d="M4 20l3-8 6-6 5 1-1 4-4 1 2 8z" fill="currentColor"/><circle cx="16" cy="8.5" r="0.9" fill="#fff" stroke="none"/>',
  siege: '<circle cx="9" cy="15" r="5" fill="currentColor"/><path d="M11 11l8-6" stroke-width="4"/><circle cx="20" cy="4.5" r="1.5" fill="currentColor"/>',
  barracks: '<path d="M3 11l9-6 9 6v9H3z" fill="currentColor"/><path d="M10 20v-5h4v5" fill="#f6e7c8" stroke-width="1.4"/>',
  fort: '<path d="M4 21V8h3v3h3V8h4v3h3V8h3v13z" fill="currentColor"/><path d="M10 21v-5h4v5" fill="#f6e7c8" stroke-width="1.4"/>',
  market: '<path d="M3 9l2-5h14l2 5z" fill="currentColor"/><path d="M5 9v11h14V9" fill="#f6e7c8" stroke-width="1.6"/><circle cx="12" cy="15" r="2.5" fill="currentColor"/>',
  workshop: '<circle cx="12" cy="12" r="5" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="#f6e7c8" stroke-width="1.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" stroke-width="2.6"/>',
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
  star: '<path d="M12 3l2.4 5.6 6 .6-4.6 4 1.4 6-5.2-3.2L6.8 19l1.4-6-4.6-4 6-.6z" fill="currentColor"/>',
  timer: '<circle cx="12" cy="13" r="8" fill="none" stroke-width="2.2"/><path d="M12 13V8.5M9.5 2.5h5" stroke-width="2.2"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="currentColor"/><path d="M9 4v14M15 6v14" stroke-width="1.4" stroke="#f6e7c8"/>',
  arrow: '<path d="M4 12h14" stroke-width="2.6"/><path d="M13 6l6 6-6 6" stroke-width="2.6"/>',
};

// Resource tokens: small painted objects with their own colours, gradients and highlights, used in the top bar,
// on costs, in panels and (as images) on the map's region labels.
const ear = (x, y, a) => {
  let g = `<g transform="translate(${x} ${y}) rotate(${a})">`;
  for (let k = 0; k < 3; k++) for (const sd of [-1, 1]) g += `<ellipse cx="${sd * 1.25}" cy="${-1.4 - k * 2.1}" rx="1.25" ry="1.85" transform="rotate(${sd * 24} ${sd * 1.25} ${-1.4 - k * 2.1})" fill="url(#tkWheat)" stroke="#5a3a12" stroke-width="0.7"/>`;
  return g + `<ellipse cx="0" cy="-8.2" rx="1.1" ry="1.9" fill="url(#tkWheat)" stroke="#5a3a12" stroke-width="0.7"/><path d="M0 -9.8v-2.6M-.9 -9.4l-1.3 -2.3M.9 -9.4l1.3 -2.3" stroke="#c79a3a" stroke-width="0.5"/></g>`;
};
const log = (x, y, len) => `<rect x="${x}" y="${y - 3.1}" width="${len}" height="6.2" rx="3.1" fill="url(#tkBark)" stroke="#3b2414" stroke-width="0.9"/>`
  + `<path d="M${x + 2.5} ${y - 1.2}h${len - 6}M${x + 4} ${y + 1.3}h${len - 8}" stroke="#5b3a22" stroke-width="0.6" opacity="0.7"/>`
  + `<ellipse cx="${x + len - 1}" cy="${y}" rx="2.3" ry="3.1" fill="url(#tkRing)" stroke="#3b2414" stroke-width="0.9"/><ellipse cx="${x + len - 1}" cy="${y}" rx="1.1" ry="1.6" fill="none" stroke="#b07a43" stroke-width="0.55"/>`;
const TOKENS = {
  food: `<defs><linearGradient id="tkWheat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b0"/><stop offset=".5" stop-color="#f5c443"/><stop offset="1" stop-color="#d48a16"/></linearGradient></defs>
    <path d="M12 22.5L12 12.5M12 22.5L8.6 13.5M12 22.5L15.4 13.5M12 22.5L10.2 13M12 22.5L13.8 13" stroke="#a87418" stroke-width="1.25" fill="none"/>
    ${ear(7.6, 13.2, -24)}${ear(16.4, 13.2, 24)}${ear(12, 12, 0)}
    <rect x="9.3" y="16.6" width="5.4" height="2.4" rx="1" fill="#e0443e" stroke="#5a1f1a" stroke-width="0.7"/><path d="M9.8 17.2h4.4" stroke="#ff9a8a" stroke-width="0.5"/>`,
  wood: `<defs><linearGradient id="tkBark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d0975a"/><stop offset=".55" stop-color="#9a6234"/><stop offset="1" stop-color="#6e4220"/></linearGradient>
    <radialGradient id="tkRing" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fff0cc"/><stop offset="1" stop-color="#e2b46e"/></radialGradient></defs>
    ${log(2.2, 17.2, 17)}${log(5, 10.6, 16.6)}<path d="M7 5.5l2.2 2.6M9.6 4.6l.8 2.9" stroke="#5f8f3a" stroke-width="1.2"/><ellipse cx="8.7" cy="4.4" rx="1.6" ry="1" fill="#7cc04a" stroke="#2f4f1a" stroke-width="0.6" transform="rotate(-25 8.7 4.4)"/>`,
  gold: `<defs><radialGradient id="tkCoin" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#fffbe0"/><stop offset=".35" stop-color="#ffd84a"/><stop offset=".8" stop-color="#e0a414"/><stop offset="1" stop-color="#a86d08"/></radialGradient>
    <linearGradient id="tkEdge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e7a817"/><stop offset="1" stop-color="#8a5806"/></linearGradient></defs>
    <ellipse cx="15.5" cy="19.6" rx="6.6" ry="2.4" fill="url(#tkEdge)" stroke="#4a2e05" stroke-width="0.9"/><ellipse cx="15.5" cy="18.4" rx="6.6" ry="2.4" fill="#f5c537" stroke="#4a2e05" stroke-width="0.9"/>
    <ellipse cx="15.5" cy="16.6" rx="6.6" ry="2.4" fill="url(#tkEdge)" stroke="#4a2e05" stroke-width="0.9"/><ellipse cx="15.5" cy="15.4" rx="6.6" ry="2.4" fill="#ffd84a" stroke="#4a2e05" stroke-width="0.9"/>
    <circle cx="9.6" cy="11.8" r="7.8" fill="url(#tkEdge)" stroke="#4a2e05" stroke-width="1"/><circle cx="9.2" cy="11.2" r="7.3" fill="url(#tkCoin)" stroke="#4a2e05" stroke-width="1"/>
    <circle cx="9.2" cy="11.2" r="5.2" fill="none" stroke="#b97d0c" stroke-width="0.8" stroke-dasharray="1.1 0.9"/>
    <path d="M9.2 7.4l1.15 2.4 2.6.3-1.95 1.75.55 2.6-2.35-1.35-2.35 1.35.55-2.6-1.95-1.75 2.6-.3z" fill="#fff3b0" stroke="#a86d08" stroke-width="0.7"/>
    <path d="M4.6 8.6a5.6 5.6 0 0 1 3-2.6" stroke="#ffffff" stroke-width="1.1" opacity=".85" fill="none"/>`,
};
export const TOKEN_SVG = name => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="48" height="48" fill="none" stroke-linecap="round" stroke-linejoin="round">${TOKENS[name]}</svg>`;

export function icon(name, size = 20, extra = '') {
  if (TOKENS[name]) return `<svg class="ico tok ${extra}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TOKENS[name]}</svg>`;
  return `<svg class="ico ${extra}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[name] || ''}</svg>`;
}
