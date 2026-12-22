// A small picture of a custom map for lists and cards, drawn in the style of the battlefield cards in New game.
import { T, NATION_COLORS, MAP_SIZES } from '../config.js';
import { INK } from './palette.js';

const TINT = { [T.SAND]: [240, 213, 143], [T.PLAINS]: [147, 192, 112], [T.FOREST]: [86, 158, 74], [T.HILLS]: [190, 202, 126], [T.MOUNTAIN]: [170, 174, 160] };
const seen = new Map();

export function mapThumb(m, code) {
  let url = seen.get(code); if (url) return url;
  const { w, h } = MAP_SIZES[m.size], k = 300 / w, c = document.createElement('canvas'); c.width = 300; c.height = Math.round(h * k);
  const g = c.getContext('2d'); g.fillStyle = '#47a2e0'; g.fillRect(0, 0, c.width, c.height);
  const land = new Path2D(), tint = document.createElement('canvas'); tint.width = w; tint.height = h;
  const tg = tint.getContext('2d'), img = tg.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = m.tiles[y * w + x]; img.data.set([...(TINT[t] || TINT[T.SAND]), 255], (y * w + x) * 4);
    if (t > T.WATER) land.rect(x * k, y * k, k + 0.3, k + 0.3);
  }
  tg.putImageData(img, 0, 0);
  g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 5; g.stroke(land);
  g.save(); g.clip(land); g.imageSmoothingEnabled = true; g.drawImage(tint, 0, 0, c.width, c.height); g.restore();
  // a peak here and there in the mountains
  const step = Math.max(2, Math.round(9 / k));
  g.lineWidth = 1.4;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (m.tiles[y * w + x] !== T.MOUNTAIN || x % step !== (Math.floor(y / 2) % 2 ? 0 : step >> 1) || y % 2) continue;
    const px = (x + 0.5) * k, py = (y + 1) * k;
    g.beginPath(); g.moveTo(px - 7, py); g.lineTo(px, py - 11); g.lineTo(px + 7, py); g.closePath(); g.fillStyle = '#bfc4cf'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(px - 2.6, py - 7); g.lineTo(px, py - 11); g.lineTo(px + 2.6, py - 7); g.closePath(); g.fillStyle = '#fff'; g.fill();
  }
  for (const t of [...m.towns].sort((a, b) => a.cap - b.cap)) {
    const x = (t.i % w + 0.5) * k, y = (Math.floor(t.i / w) + 0.5) * k;
    g.beginPath(); if (t.cap) g.roundRect(x - 8, y - 8, 16, 16, 4); else g.arc(x, y, 2.6, 0, 6.283);
    g.fillStyle = t.cap ? NATION_COLORS[m.nations[t.cap - 1].color].base : t.camp ? '#6b5f50' : '#fff6e2'; g.fill(); g.lineWidth = t.cap ? 2.6 : 1.4; g.stroke();
  }
  url = c.toDataURL('image/png'); if (seen.size > 60) seen.clear(); seen.set(code, url);
  return url;
}
