// The materials the interface is made of, painted once at start-up into small tiles for the stylesheet: kraft card,
// white printed paper, the corrugated edge of a cut box, and masking tape.
import { chance } from './chance.js';

function tile(w, h, paint, scale = 2) {
  const c = document.createElement('canvas'); c.width = w * scale; c.height = h * scale; const g = c.getContext('2d'); g.scale(scale, scale); paint(g, w, h); return `url(${c.toDataURL('image/png')})`;
}
// short pulp fibres and flecks, wrapped at the edges so the tile repeats
function pulp(g, w, h, R, n, light, dark, long) {
  for (let i = 0; i < n; i++) {
    const x = R() * w, y = R() * h, a = R() * 6.283, l = 2 + R() * long, b = (R() - 0.5) * 1.6; g.strokeStyle = R() < 0.5 ? light : dark; g.globalAlpha = 0.05 + R() * 0.17; g.lineWidth = 0.3 + R() * 0.5;
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { if (x + dx < -20 || x + dx > w + 20 || y + dy < -20 || y + dy > h + 20) continue; g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + Math.cos(a) * l * 0.5 + b, y + dy + Math.sin(a) * l * 0.5 - b, x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke(); }
  }
  g.globalAlpha = 1;
}
export function makePaper() {
  const s = document.documentElement.style, R = chance(7);
  s.setProperty('--kraft', tile(240, 240, (g, w, h) => {
    g.fillStyle = '#cfab7e'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) { const q = g.createLinearGradient(0, y, 0, y + 8); q.addColorStop(0, 'rgba(90,58,24,.050)'); q.addColorStop(0.5, 'rgba(255,238,205,.055)'); q.addColorStop(1, 'rgba(90,58,24,.050)'); g.fillStyle = q; g.fillRect(0, y, w, 8); }   // the flutes show through the liner
    pulp(g, w, h, R, 1500, '#f3d9ae', '#6f4c26', 11);
    for (let i = 0; i < 70; i++) { g.fillStyle = R() < 0.7 ? 'rgba(74,46,20,.42)' : 'rgba(255,240,212,.6)'; g.beginPath(); g.ellipse(R() * w, R() * h, 0.35 + R() * 0.6, 0.3 + R() * 0.4, R() * 3, 0, 6.3); g.fill(); }
  }));
  s.setProperty('--paper', tile(200, 200, (g, w, h) => { g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, w, h); pulp(g, w, h, R, 750, '#ffffff', '#a89a80', 9); }));
  s.setProperty('--flute', tile(12, 9, (g, w, h) => {
    g.fillStyle = '#4c3218'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b28a5a'; g.lineWidth = 1.5; g.beginPath(); for (let x = -1; x <= w + 1; x += 0.5) { const y = h / 2 + Math.sin(x / w * 2 * Math.PI) * 2.5; if (x < 0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke();
    g.fillStyle = '#dcbb8d'; g.fillRect(0, 0, w, 1.5); g.fillStyle = '#a67d4d'; g.fillRect(0, h - 1.7, w, 1.7);
  }));
  s.setProperty('--tape', tile(160, 40, (g, w, h) => {
    g.fillStyle = 'rgba(232,210,158,.95)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 210; i++) { const x = R() * w; g.strokeStyle = R() < 0.5 ? 'rgba(255,246,216,.36)' : 'rgba(142,108,54,.13)'; g.lineWidth = 0.4 + R() * 0.7; g.beginPath(); g.moveTo(x, -2); g.quadraticCurveTo(x + (R() - 0.5) * 3, h / 2, x + (R() - 0.5) * 3, h + 2); g.stroke(); }
  }));
}
