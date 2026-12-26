// What is laid over the picture and always sharp: paper flags, embossed label tape with the place names, order marks,
// progress strips, and the pointers of the tutorial. Sizes and places are the same as in the flat drawing, so every click
// still lands. Pieces with soft shadows are drawn once and kept.
import { BLOCKADE, NATION_COLORS, ROLES, TICK_RATE } from '../config.js';
import { shade, rgba } from '../render/palette.js';
import { roleGlyph } from '../render/sprites.js';
import { TOKEN_SVG } from '../ui/icons.js';
import { inTheAir } from '../render/flight.js';
import { askew, stars } from '../render/bombmarks.js';
import { halted } from '../sim/world.js';

const { sin, max, min, abs, PI } = Math, SQUASH = 0.73;
const kept = new Map();
// a small picture made once at the screen's own sharpness: (0, 0) of `paint` lies ax, ay from its corner
function piece(g, key, k, w, h, ax, ay, paint) {
  const id = key + '@' + k.toFixed(2); let c = kept.get(id);
  if (!c) { if (kept.size > 700) kept.clear(); c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const q = c.getContext('2d'); q.setTransform(k, 0, 0, k, ax * k, ay * k); paint(q); kept.set(id, c); }
  g.drawImage(c, -ax, -ay, c.width / k, c.height / k);
}
const colour = (r, n) => NATION_COLORS[r.colorOf[n] ?? 0];
const soft = (g, k, blur = 5, x = 2, y = 2.5) => { g.shadowColor = 'rgba(20,12,6,0.5)'; g.shadowBlur = blur * k; g.shadowOffsetX = x * k; g.shadowOffsetY = y * k; };

// ------------------------------------------------------------------ flags
// A printed paper flag folded round a cocktail stick. The player's own take the shape picked in Settings.
function cloth(g, shape, top, w, h) {
  g.beginPath(); g.moveTo(-1.6, top);
  if (shape === 'pennant') { g.quadraticCurveTo(12, top + 1, w + 4, top + h / 2); g.quadraticCurveTo(12, top + h - 1, -1.6, top + h); }
  else { g.bezierCurveTo(8, top - 0.7, 17, top + 0.9, w + 1, top + 0.3); if (shape !== 'square') g.lineTo(w - 4, top + h / 2 + 0.3); g.lineTo(w + 1, top + h + 0.3); g.bezierCurveTo(17, top + h + 0.9, 8, top + h - 0.7, -1.6, top + h); }
  g.closePath();
}
function flag(g, r, state, sq, x, y, sel, s) {
  const c = colour(r, sq.n), w = 25, h = 18, top = -h - 4, frac = sq.ship ? sq._m[0].hp / sq._m[0].mhp : sq._m.length / sq.size, rout = sq.st === 'rout';
  const shape = r.bannerShape && (r.bannerOwner < 0 || sq.n === r.bannerOwner) ? r.bannerShape : 'swallow', k = r.dpr * s, sway = sin(r.time * 1.7 + sq.id) * 0.02;
  g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(s, s); if (sel) g.translate(0, -4); stars(g, r, state, sq, sin(askew(r, state, sq)) * 28, top - 9); g.rotate(sway + askew(r, state, sq));
  piece(g, `f${c.base}${sq.role}${shape}${rout ? 1 : 0}${sel ? 1 : 0}${sq.militia ? 1 : 0}`, k, 46, 58, 9, 36, g => {
    soft(g, k); let f = g.createLinearGradient(-1.2, 0, 1.2, 0); f.addColorStop(0, '#f0d6a6'); f.addColorStop(0.5, '#d9b57c'); f.addColorStop(1, '#93683a'); g.fillStyle = f;
    g.beginPath(); g.moveTo(0, top - 8); g.lineTo(1.2, top - 3); g.lineTo(1.2, 13); g.lineTo(0, 16); g.lineTo(-1.2, 13); g.lineTo(-1.2, top - 3); g.closePath(); g.fill();
    cloth(g, shape, top, w, h); g.fillStyle = '#f7f1e3'; g.fill(); g.shadowColor = 'transparent';
    g.save(); cloth(g, shape, top, w, h); g.clip(); g.lineJoin = 'round'; cloth(g, shape, top, w, h); g.fillStyle = rout ? '#efe8d8' : c.base; g.fill(); g.strokeStyle = rout ? c.base : '#f7f1e3'; g.lineWidth = rout ? 4 : 2.6; g.stroke();
    f = g.createLinearGradient(-2, 0, w, 0); f.addColorStop(0, 'rgba(0,0,0,0.42)'); f.addColorStop(0.09, 'rgba(255,255,255,0.28)'); f.addColorStop(0.3, 'rgba(0,0,0,0.04)'); f.addColorStop(0.62, 'rgba(255,255,255,0.12)'); f.addColorStop(1, 'rgba(0,0,0,0.16)'); g.fillStyle = f; g.fillRect(-3, top - 3, w + 8, h + 6); g.restore();
    roleGlyph(g, sq.role, shape === 'pennant' ? 9.4 : w / 2 - 0.6, top + h / 2, shape === 'pennant' ? 11 : 12.5, rout ? c.dark : '#fffaf0');
    if (sq.militia) { g.font = '800 9px "Barlow Semi Condensed", system-ui, sans-serif'; g.lineWidth = 2.4; g.strokeStyle = shade(c.base, -0.6); g.strokeText('M', w - 8, top + 7); g.fillStyle = '#fffaf0'; g.fillText('M', w - 8, top + 7); }
    if (sel) { cloth(g, shape, top, w, h); g.strokeStyle = '#fffdf4'; g.lineWidth = 2; g.stroke(); }
  });
  g.fillStyle = 'rgba(28,20,14,0.82)'; g.beginPath(); g.roundRect(-1, 3, w + 2, 5, 1.2); g.fill(); g.fillStyle = frac > 0.5 ? '#7fce5b' : frac > 0.25 ? '#efb73a' : '#e5503f'; g.fillRect(0.2, 4.2, max(1.5, (w - 0.4) * frac), 2.6);
  g.restore();
}
export function flags(g, r, state, alpha, ui) {
  const ppt = r.ppt, s = max(0.42, min(1, ppt / 30)); r.banners = [];
  for (const sq of state.squads) {
    if (!sq._m.length || sq.air || r.packed.has(sq.n)) continue;
    const [sx, sy0] = r.toScreen(sq.px + (sq.x - sq.px) * alpha, sq.py + (sq.y - sq.py) * alpha); if (sx < -40 || sx > r.w + 40 || sy0 < -60 || sy0 > r.h + 60) continue;
    const R = ROLES[sq.role], rows = Math.ceil(sq.size / min(R.cols, sq.size)), tall = sq.ship ? r.tallOf(state, sq) : sq.ab ? 1.3 : rows * R.spacing / 2 + 1.1, sy = sy0 - max(30 * s, tall * ppt);
    if (!r.boxed(sq.x, sq.y)) flag(g, r, state, sq, sx, sy, ui.selected && ui.selected.has(sq.id), s); r.banners.push({ id: sq.id, x: sx, y: sy, n: sq.n, s });
  }
}

// ------------------------------------------------------------------ orders
// The way a selected squad is going: a chalk line, dashed. Ships and boats also get a ring round the hull.
export function ways(g, r, state, alpha, ui) {
  if (!ui.selected || !ui.selected.size) return; g.lineCap = 'round';
  for (const id of ui.selected) {
    const sq = state._sq && state._sq.get(id); if (!sq || !sq._m.length) continue; const o = sq.order, sea = o.sea;
    if (!(o.kind === 'move' || o.kind === 'sortie' || sq.st === 'move' || sea)) continue;
    const mark = (sq.ship || sq.air) && o.tgt >= 0 && state._sq.get(o.tgt), [ax, ay] = sq.air ? r.planeSpot(state, sq, alpha) : r.toScreen(sq.px + (sq.x - sq.px) * alpha, sq.py + (sq.y - sq.py) * alpha), [gx, gy] = mark ? r.toScreen(mark.x, mark.y) : r.toScreen(o.gx, o.gy);
    for (const [c, w] of [['rgba(30,20,12,0.28)', 5], ['rgba(255,250,235,0.92)', 3]]) { g.setLineDash([2, 7]); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(ax, ay); g.lineTo(gx, gy); if (sea && sea.leg === 0) { const [fx, fy] = r.toScreen(sea.gx, sea.gy); g.lineTo(fx, fy); } g.stroke(); }
    g.setLineDash([]);
  }
}
export function marker(g, r, ui) {
  if (!ui.marker || r.time - ui.marker.t >= 0.6) return; const [x, y] = r.toScreen(ui.marker.x, ui.marker.y), u = (r.time - ui.marker.t) / 0.6;
  g.strokeStyle = rgba(ui.marker.col || '#fffaeb', 1 - u); g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 10 + u * 22, (10 + u * 22) * SQUASH, 0, 0, 6.283); g.stroke();
}
export function box(g, ui) {
  if (!ui.box) return; const { x0, y0, x1, y1 } = ui.box, x = min(x0, x1), y = min(y0, y1), w = abs(x1 - x0), h = abs(y1 - y0);
  g.fillStyle = 'rgba(255,250,235,0.14)'; g.strokeStyle = 'rgba(255,250,235,0.95)'; g.lineWidth = 1.5; g.setLineDash([6, 4]); g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); g.setLineDash([]);
}

// ------------------------------------------------------------------ place names: embossed label tape
const TOKENS = {};
function token(g, type, x, y, size) { let im = TOKENS[type]; if (!im) { im = TOKENS[type] = new Image(); im.onload = () => kept.clear(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(TOKEN_SVG(type)); } if (im.complete && im.naturalWidth) g.drawImage(im, x - size / 2, y - size / 2, size, size); }
export function star(g, x, y, r) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -PI / 2 + k * PI / 5, q = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + sin(a) * q); } g.closePath(); }
export function labels(g, r, state, ui) {
  if (!state.regions || state.mode === 'battle') return;
  for (const id of [ui.hoverRegion, ui.region]) if (id >= 0) { const on = id === ui.region; r.outlineRegion(g, id, on ? 'rgba(255,250,235,0.95)' : 'rgba(255,250,235,0.55)', on ? 2.6 : 1.8); }
  const ppt = r.ppt; if (ppt < 16) return;
  const fs = Math.round(min(13, 9.5 + ppt * 0.09)), k = r.dpr, up = inTheAir(r, state);
  for (const R of state.regions) {
    const M = r.map.regions[R.id], [sx, sy] = r.toScreen(M.cx, M.cy + 1.42); if (sx < -100 || sx > r.w + 100 || sy < -40 || sy > r.h + 40 || r.boxed(M.cx, M.cy + 1.42)) continue;
    const own = R.owner > 0 ? colour(r, R.owner) : null, text = M.name.toUpperCase(), font = `800 ${fs}px "Barlow Semi Condensed", "Arial Narrow", system-ui, sans-serif`;
    g.font = font; g.letterSpacing = '1px'; const tw = g.measureText(text).width; g.letterSpacing = '0px';
    const h = fs + 8, w = tw + h + 11 + (M.rich ? 14 : 0), tilt = (((M.id * 0.618) % 1) - 0.5) * 0.035, over = up.some(([x, y]) => abs(x - sx) < w / 2 + ppt * 0.5 && abs(y - sy) < h / 2 + ppt * 0.45);
    g.save(); if (over) g.globalAlpha = 0.35; g.translate(Math.round(sx), Math.round(sy)); g.rotate(tilt);
    piece(g, `l${text}${own ? own.base : ''}${fs}${M.type}${M.rich ? 1 : 0}`, k, w + 16, h + 16, w / 2 + 7, h / 2 + 7, g => {
      const x0 = -w / 2, y0 = -h / 2, tape = () => { g.beginPath(); g.roundRect(x0, y0, w, h, 1.6); };
      soft(g, k, 3.5, 1.2, 2); tape(); g.fillStyle = own ? own.base : '#e9dcbd'; g.fill(); g.shadowColor = 'transparent';
      g.save(); tape(); g.clip(); let f = g.createLinearGradient(0, y0, 0, y0 + h); for (const [a, c] of own ? [[0, 'rgba(255,255,255,0.45)'], [0.12, 'rgba(255,255,255,0.10)'], [0.5, 'rgba(0,0,0,0.02)'], [0.88, 'rgba(0,0,0,0.14)'], [1, 'rgba(0,0,0,0.34)']] : [[0, 'rgba(255,255,255,0.35)'], [0.2, 'rgba(255,255,255,0)'], [1, 'rgba(120,80,30,0.22)']]) f.addColorStop(a, c); g.fillStyle = f; g.fillRect(x0, y0, w, h);
      f = g.createLinearGradient(x0, 0, x0 + w, 0); f.addColorStop(0.2, 'rgba(255,255,255,0)'); f.addColorStop(0.36, 'rgba(255,255,255,0.16)'); f.addColorStop(0.46, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(x0, y0, w, h); g.restore();
      g.fillStyle = '#fdf8ea'; g.beginPath(); g.arc(x0 + h / 2 + 1, 0, h / 2 - 2.4, 0, 6.283); g.fill(); token(g, M.type, x0 + h / 2 + 1, 0, h - 6);
      g.font = font; g.letterSpacing = '1px'; g.textAlign = 'left'; g.textBaseline = 'middle'; const tx = x0 + h + 4, ty = 1.4;
      if (own) { g.fillStyle = 'rgba(0,0,0,0.42)'; g.fillText(text, tx + 0.7, ty + 0.9); g.fillStyle = '#fffdf6'; } else g.fillStyle = '#3a2c1e'; g.fillText(text, tx, ty); g.letterSpacing = '0px';
      if (M.rich) { star(g, x0 + w - 10, 0, 5); g.fillStyle = '#ffd24a'; g.strokeStyle = 'rgba(60,34,8,0.8)'; g.lineWidth = 1; g.fill(); g.stroke(); }
    }); g.restore();
  }
}

// ------------------------------------------------------------------ progress strips and blockades
// a strip of card filled in with marker pen
function strip(g, r, x, y, frac, col, pin) {
  const [sx, sy] = r.toScreen(x, y); if (sx < -40 || sy < -20 || sx > r.w + 40 || sy > r.h + 20) return; const w = 40, h = 6, x0 = Math.round(sx - w / 2), y0 = Math.round(sy), f = max(0, min(1, frac));
  g.fillStyle = 'rgba(20,12,6,0.35)'; g.fillRect(x0 - 1, y0, w + 5, h + 4); g.fillStyle = '#efe4c8'; g.fillRect(x0 - 2, y0 - 2, w + 4, h + 4); g.fillStyle = '#3b2f24'; g.fillRect(x0 - 0.5, y0 - 0.5, w + 1, h + 1); g.fillStyle = col; g.fillRect(x0, y0, w * f, h); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x0, y0, w * f, 1.6);
  if (pin) { g.strokeStyle = '#e2c391'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0 - 7, y0 + h + 2); g.lineTo(x0 - 7, y0 - 10); g.stroke(); g.fillStyle = col; g.beginPath(); g.moveTo(x0 - 6.4, y0 - 10); g.lineTo(x0 + 2, y0 - 6.8); g.lineTo(x0 - 6.4, y0 - 3.6); g.closePath(); g.fill(); }
}
export function strips(g, r, state) {
  for (const R of state.regions || []) {
    const M = r.map.regions[R.id];
    if (R.build) strip(g, r, M.cx, M.cy - 1.6, 1 - R.build.left / R.build.total, halted(state, R) ? '#9a9186' : '#e2b04a');
    if (R.claim) strip(g, r, M.cx, M.cy - 1.4, 1 - R.claim.left / R.claim.total, colour(r, R.claim.by).light);
    if (R.capture && R.capture.prog > 0) strip(g, r, M.cx, M.cy - 1.9, R.capture.prog, colour(r, R.capture.by).base, true);
    if ((R.capital || R.buildings.includes('fort')) && R.hp < R.mhp) strip(g, r, M.cx, M.cy + 0.9, R.hp / R.mhp, '#d8503f');
  }
}
// A blockaded harbour: a round paper sticker with a struck-out anchor, ringed in the blockader's colour. While the blockade
// is setting in the sticker is faint and the ring fills.
export function blockades(g, r, state) {
  for (const R of state.regions || []) {
    if (!R.blk) continue; const M = r.map.regions[R.id], w = r.map.w, [sx, sy0] = r.toScreen((M.pier % w) + 0.5, Math.floor(M.pier / w) + 0.2); if (sx < -30 || sy0 < -30 || sx > r.w + 30 || sy0 > r.h + 60) continue;
    const q = max(9, min(17, r.ppt * 0.42)), on = R.blk.on, sy = sy0 - q - max(8, 0.35 * r.ppt) - (on ? abs(sin(r.time * 2.6)) * q * 0.22 : 0), k = q / 13;
    g.save(); g.translate(sx, sy); g.globalAlpha = on ? 1 : 0.65; g.rotate(-0.08); g.fillStyle = 'rgba(20,12,6,0.35)'; g.beginPath(); g.arc(1.6, 2.4, q + 3.2, 0, 6.283); g.fill();
    g.fillStyle = '#fbf4e2'; g.beginPath(); g.arc(0, 0, q + 3.4, 0, 6.283); g.fill(); g.strokeStyle = colour(r, R.blk.by).base; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, q + 1, -PI / 2, -PI / 2 + 6.283 * (on ? 1 : min(1, (state.tick - R.blk.from) / (BLOCKADE.set * TICK_RATE)))); g.stroke();
    g.scale(k, k); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#2b2118'; g.lineWidth = 2; g.beginPath(); g.arc(0, -5.6, 1.7, 0, 6.283); g.moveTo(0, -3.8); g.lineTo(0, 6.6); g.moveTo(-3.4, -1.6); g.lineTo(3.4, -1.6); g.moveTo(-6, 1.8); g.quadraticCurveTo(-5, 6.6, 0, 6.8); g.quadraticCurveTo(5, 6.6, 6, 1.8); g.stroke();
    g.strokeStyle = '#cf3a2e'; g.lineWidth = 2.6; g.beginPath(); g.arc(0, 0, 10.2, 0, 6.283); g.moveTo(-7.2, -7.2); g.lineTo(7.2, 7.2); g.stroke(); g.restore();
  }
}

// ------------------------------------------------------------------ the tutorial's pointer
export function beacon(g, r, ui) {
  const GOLD = '#f2c14e', EDGE = 'rgba(43,28,14,0.9)'; g.lineJoin = 'round';
  if (ui.beaconRegion >= 0) { g.globalAlpha = 0.55 + 0.45 * abs(sin(r.time * 3)); r.outlineRegion(g, ui.beaconRegion, GOLD, 3.5); g.globalAlpha = 1; }
  const M = ui.beaconRegion >= 0 && r.map.regions[ui.beaconRegion], at = ui.beacon || (M ? { x: M.cx, y: M.cy } : null); if (!at) return;
  const [bx, by] = r.toScreen(at.x, at.y), p = (r.time * 1.4) % 1;
  if (bx < 30 || by < 90 || bx > r.w - 30 || by > r.h - 30) {   // off screen: an arrow on the edge of the view
    const dx = bx - r.w / 2, dy = by - r.h / 2, k = min((r.w / 2 - 46) / abs(dx || 1e-6), (r.h / 2 - 70) / abs(dy || 1e-6)), a = Math.atan2(dy, dx), bob = sin(r.time * 5) * 5;
    g.save(); g.translate(r.w / 2 + dx * k + Math.cos(a) * bob, r.h / 2 + dy * k + sin(a) * bob); g.rotate(a); g.fillStyle = GOLD; g.strokeStyle = EDGE; g.lineWidth = 2; g.beginPath(); g.moveTo(22, 0); g.lineTo(0, -16); g.lineTo(0, -7); g.lineTo(-18, -7); g.lineTo(-18, 7); g.lineTo(0, 7); g.lineTo(0, 16); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  g.strokeStyle = rgba(GOLD, 1 - p); g.lineWidth = 3; g.beginPath(); g.ellipse(bx, by, 14 + p * 30, (14 + p * 30) * SQUASH, 0, 0, 6.283); g.stroke();
  const ay = by - 40 - abs(sin(r.time * 4)) * 12; g.fillStyle = GOLD; g.strokeStyle = EDGE; g.lineWidth = 2; g.beginPath(); g.moveTo(bx, ay + 18); g.lineTo(bx - 13, ay); g.lineTo(bx - 5, ay); g.lineTo(bx - 5, ay - 14); g.lineTo(bx + 5, ay - 14); g.lineTo(bx + 5, ay); g.lineTo(bx + 13, ay); g.closePath(); g.fill(); g.stroke();
}
