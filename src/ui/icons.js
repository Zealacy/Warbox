// Hand-drawn vector icons (inline SVG). No emoji anywhere in the interface.
const I = {
  food: '<path d="M12 21V9" stroke-width="2"/><path d="M12 9c-3-1-4-4-3-6 3 0 4 3 3 6zM12 13c-3-1-5-3-4-6 3 0 4 3 4 6zM12 13c3-1 5-3 4-6-3 0-4 3-4 6zM12 17c-3-1-5-3-4-6 3 0 4 3 4 6zM12 17c3-1 5-3 4-6-3 0-4 3-4 6z" fill="currentColor"/>',
  wood: '<rect x="3" y="8" width="16" height="9" rx="4.5" fill="currentColor"/><ellipse cx="19" cy="12.5" rx="2.8" ry="4.5" fill="#f6e7c8" stroke-width="1.6"/><ellipse cx="19" cy="12.5" rx="1" ry="1.8" fill="none" stroke-width="1.2"/>',
  gold: '<circle cx="12" cy="12" r="8.5" fill="currentColor"/><circle cx="12" cy="12" r="5.5" fill="none" stroke-width="1.6"/><path d="M12 8.5v7" stroke-width="1.6"/>',
  people: '<circle cx="9" cy="8" r="3.2" fill="currentColor"/><path d="M3.5 19c0-4 2.5-6 5.5-6s5.5 2 5.5 6z" fill="currentColor"/><circle cx="16.5" cy="9" r="2.6" fill="currentColor"/><path d="M15 13.5c3 0 5.5 1.6 5.5 5.5h-4" fill="currentColor"/>',
  line: '<path d="M14 3v18" stroke-width="2.4"/><path d="M14 2l-2.5 4h5z" fill="currentColor"/><circle cx="9" cy="13" r="5" fill="currentColor"/>',
  ranged: '<path d="M7 3c7 3 7 15 0 18" fill="none" stroke-width="2.4"/><path d="M7 3v18" stroke-width="1"/><path d="M5 12h14" stroke-width="2"/><path d="M20 12l-4-2.5v5z" fill="currentColor"/>',
  shock: '<path d="M4 20l3-8 6-6 5 1-1 4-4 1 2 8z" fill="currentColor"/><circle cx="16" cy="8.5" r="0.9" fill="#fff" stroke="none"/>',
  siege: '<circle cx="9" cy="15" r="5" fill="currentColor"/><path d="M11 11l8-6" stroke-width="4"/><circle cx="20" cy="4.5" r="1.5" fill="currentColor"/>',
  barracks: '<path d="M3 11l9-6 9 6v9H3z" fill="currentColor"/><path d="M10 20v-5h4v5" fill="#f6e7c8" stroke-width="1.4"/>',
  fort: '<path d="M4 21V8h3v3h3V8h4v3h3V8h3v13z" fill="currentColor"/><path d="M10 21v-5h4v5" fill="#f6e7c8" stroke-width="1.4"/>',
  market: '<path d="M3 9l2-5h14l2 5z" fill="currentColor"/><path d="M5 9v11h14V9" fill="#f6e7c8" stroke-width="1.6"/><circle cx="12" cy="15" r="2.5" fill="currentColor"/>',
  workshop: '<circle cx="12" cy="12" r="5" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="#f6e7c8" stroke-width="1.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" stroke-width="2.6"/>',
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

export function icon(name, size = 20, extra = '') {
  return `<svg class="ico ${extra}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[name] || ''}</svg>`;
}
