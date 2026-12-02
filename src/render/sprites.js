// Procedural toy figurines: every role, age, team colour, walk frame and facing,
// painted once into one sprite sheet so the renderer only ever calls drawImage.
import { INK, rgba, shade } from './palette.js';
import { NATION_COLORS, ROLE_ORDER } from '../config.js';

export const CELL = 64;            // sprite cell in pixels
export const UNIT = 36;            // sprite pixels per world tile
export const FOOT_Y = 55;          // feet / base centre inside the cell
const COLS = 20;

function ell(g, x, y, rx, ry, fill, stroke = INK, lw = 2) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); } }
function rr(g, x, y, w, h, r, fill, stroke = INK, lw = 2) { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); } }
function poly(g, pts, fill, stroke = INK, lw = 2) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); } }
function line(g, x0, y0, x1, y1, col, lw) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = lw + 2.2; g.stroke(); g.strokeStyle = col; g.lineWidth = lw; g.stroke(); }
function wheel(g, x, y, r, c, frame) {
  ell(g, x, y, r, r, c.dark);
  ell(g, x, y, r * 0.42, r * 0.42, c.light, INK, 1.4);
  g.strokeStyle = INK; g.lineWidth = 1.3; g.beginPath();
  const a = frame ? Math.PI / 4 : 0;
  for (let k = 0; k < 2; k++) { const ang = a + k * Math.PI / 2; g.moveTo(x + Math.cos(ang) * r * 0.45, y + Math.sin(ang) * r * 0.45); g.lineTo(x + Math.cos(ang) * r * 0.9, y + Math.sin(ang) * r * 0.9); g.moveTo(x - Math.cos(ang) * r * 0.45, y - Math.sin(ang) * r * 0.45); g.lineTo(x - Math.cos(ang) * r * 0.9, y - Math.sin(ang) * r * 0.9); }
  g.stroke();
}

function baseDisc(g, c, w = 11) { ell(g, 32, FOOT_Y, w, w * 0.38, c.dark); g.fillStyle = rgba('#ffffff', 0.25); g.beginPath(); g.ellipse(30, FOOT_Y - 1, w * 0.6, w * 0.16, 0, 0, Math.PI * 2); g.fill(); }

function hat(g, c, age, hx, hy) {
  if (age === 0) { poly(g, [hx - 6, hy - 1, hx - 5, hy - 6, hx, hy - 8.5, hx + 5, hy - 6, hx + 6, hy - 1], c.light); line(g, hx + 2.5, hy - 1, hx + 2.5, hy + 4, c.light, 1.4); }
  else if (age === 1) poly(g, [hx - 8, hy - 2, hx, hy - 9, hx + 8, hy - 2, hx, hy - 4], c.dark);
  else if (age === 2) { ell(g, hx, hy - 3, 8.2, 2.4, c.dark); ell(g, hx, hy - 4.5, 4.6, 3.4, c.dark, INK, 1.6); }
  else { g.beginPath(); g.ellipse(hx, hy - 2.5, 6.6, 6, 0, Math.PI, 0); g.closePath(); g.fillStyle = c.dark; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); line(g, hx - 6.6, hy - 2.5, hx + 6.6, hy - 2.5, c.dark, 1.2); }
}

function person(g, c, age, frame, opts = {}) {
  const kneel = opts.kneel, lean = opts.lean || 0;
  const step = frame ? 3 : 0.5;
  const top = kneel ? 37 : 31;
  if (!kneel) {
    rr(g, 28.2 - step, 44, 4, 10, 1.5, c.dark);
    rr(g, 31.8 + step, 44, 4, 10, 1.5, c.base);
  } else {
    rr(g, 27, 47, 11, 5, 2, c.dark);                  // folded legs
  }
  rr(g, 26.5 + lean, top, 11.5, 14, 3.5, c.base);       // torso
  g.fillStyle = rgba('#ffffff', 0.35); g.fillRect(28 + lean, top + 2, 2.2, 9);
  const hx = 32.2 + lean, hy = top - 5;
  ell(g, hx, hy, 5.4, 5.4, c.base);
  g.fillStyle = rgba('#ffffff', 0.45); g.beginPath(); g.arc(hx - 1.8, hy - 1.8, 1.6, 0, Math.PI * 2); g.fill();
  hat(g, c, age, hx, hy);
  return { hx, hy, top };
}

function horse(g, c, frame) {
  const k = frame ? 2.5 : 0;
  for (const [x, dx] of [[21, -k], [26, k], [38, k], [43, -k]]) rr(g, x + dx, 44, 3.6, 10, 1.5, shade(c.light, -0.15));
  ell(g, 32, 41, 14, 6.5, c.light);                     // body
  poly(g, [43, 40, 50, 30, 54, 31, 52, 37, 47, 43], c.light);   // neck and head
  poly(g, [17, 38, 12, 44, 15, 45, 19, 41], c.dark, INK, 1.6);  // tail
  g.fillStyle = INK; g.beginPath(); g.arc(51, 32.5, 1, 0, Math.PI * 2); g.fill();
}

function drawUnit(g, role, age, c, frame) {
  if (role === 'line') {
    baseDisc(g, c);
    const p = person(g, c, age, frame);
    if (age === 0) { line(g, 38, 52, 40, 9, shade(c.dark, 0.1), 2); poly(g, [40, 4, 37.5, 11, 42.5, 11], c.light, INK, 1.4); ell(g, 27, 39, 5.5, 6, c.light); ell(g, 27, 39, 1.6, 1.6, c.dark, null); }
    else if (age === 1) { line(g, 39, 53, 40.5, 3, shade(c.dark, 0.1), 2); poly(g, [40.7, 0, 38.6, 6, 42.6, 6], c.light, INK, 1.3); rr(g, 35, 36, 6, 4, 1.5, c.base); }
    else if (age === 2) { line(g, 29, 50, 43, 19, shade(c.dark, 0.05), 2.6); line(g, 43, 19, 46, 12, c.light, 1.3); rr(g, 35, 35, 5, 4, 1.5, c.base); }
    else { line(g, 22, p.top + 1, 46, p.top - 3, c.dark, 4.2); ell(g, 46.5, p.top - 3.2, 2.2, 2.6, c.light, INK, 1.4); rr(g, 34, 36, 6, 4, 1.5, c.base); }
  } else if (role === 'ranged') {
    baseDisc(g, c);
    if (age === 0) {
      const p = person(g, c, age, frame);
      g.beginPath(); g.moveTo(39, 18); g.quadraticCurveTo(49, 32, 39, 47); g.lineWidth = 4.2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 2.2; g.strokeStyle = c.light; g.stroke();
      g.beginPath(); g.moveTo(39, 18); g.lineTo(39, 47); g.lineWidth = 1; g.strokeStyle = INK; g.stroke();
      rr(g, 23, p.top - 2, 4, 12, 1.5, c.dark, INK, 1.5);
    } else if (age === 1) {
      const p = person(g, c, age, frame);
      line(g, 28, p.top + 5, 52, p.top + 1, shade(c.dark, 0.1), 2.4); rr(g, 34, p.top + 3, 6, 4, 1.5, c.base);
    } else {
      const p = person(g, c, age, frame, { kneel: true, lean: -2 });
      rr(g, 33, p.top + 2, 15, 5.5, 2, c.dark);              // gun body
      line(g, 47, p.top + 4, 56, p.top + 3.5, c.dark, 2);     // barrel
      line(g, 44, p.top + 7, 48, 52, c.dark, 1.4); line(g, 44, p.top + 7, 41, 52, c.dark, 1.4);
      if (age === 3) { rr(g, 37, p.top - 1, 6, 3, 1, c.light, INK, 1.2); }
    }
  } else if (role === 'shock') {
    if (age <= 1) {
      baseDisc(g, c, 17);
      horse(g, c, frame);
      // rider
      rr(g, 27, 27, 10.5, 12, 3.5, c.base);
      ell(g, 32, 22, 5, 5, c.base);
      g.fillStyle = rgba('#ffffff', 0.45); g.beginPath(); g.arc(30.4, 20.4, 1.5, 0, Math.PI * 2); g.fill();
      if (age === 0) { poly(g, [26.5, 21, 27, 15.5, 32, 13.5, 37, 15.5, 37.5, 21], c.light); poly(g, [31, 13.5, 28, 7, 34, 9], c.dark, INK, 1.2); line(g, 24, 38, 58, 22, c.light, 2); poly(g, [58, 22, 54, 21, 56.5, 25.5], c.light, INK, 1.2); }
      else { poly(g, [25, 20, 32, 12, 39, 20, 32, 17.5], c.dark); line(g, 37, 31, 47, 14, c.light, 1.8); }
    } else if (age === 2) {
      ell(g, 32, FOOT_Y - 1, 22, 4.2, rgba('#000000', 0.25), null);
      rr(g, 11, 31, 40, 15, 4, c.base);
      poly(g, [44, 31, 53, 36, 53, 44, 51, 46, 44, 46], c.base);
      rr(g, 15, 33, 22, 5, 2, c.light, INK, 1.4);
      rr(g, 22, 24, 13, 8, 3, c.dark);
      line(g, 34, 27.5, 47, 27.5, c.dark, 2);
      wheel(g, 19, 48, 6, c, frame); wheel(g, 44, 48, 6, c, frame);
    } else {
      ell(g, 32, FOOT_Y - 1, 25, 4.5, rgba('#000000', 0.25), null);
      rr(g, 7, 41, 50, 12, 6, shade(c.dark, -0.1));
      for (let k = 0; k < 5; k++) ell(g, 13 + k * 9.5 + (frame ? 2 : 0) % 9.5, 47, 3, 3, c.dark, INK, 1.2);
      poly(g, [8, 41, 12, 32, 52, 32, 57, 41], c.base);
      g.fillStyle = rgba('#ffffff', 0.3); g.fillRect(14, 34, 34, 3);
      rr(g, 20, 21, 20, 12, 6, c.base);
      line(g, 38, 26, 61, 25, c.dark, 3);
      ell(g, 30, 21, 3.5, 2, c.light, INK, 1.2);
    }
  } else { // siege
    ell(g, 32, FOOT_Y - 1, 22, 4.5, rgba('#000000', 0.25), null);
    if (age === 0) {
      rr(g, 12, 40, 38, 7, 2, c.dark);
      poly(g, [24, 40, 30, 22, 36, 40], null, INK, 0); line(g, 25, 40, 31, 22, c.dark, 2.6); line(g, 37, 40, 31, 22, c.dark, 2.6);
      line(g, 31, 24, 50, 13 - (frame ? 2 : 0), c.light, 3);
      ell(g, 51, 12 - (frame ? 2 : 0), 4.2, 3.2, c.base);
      wheel(g, 18, 48, 5.5, c, 0); wheel(g, 44, 48, 5.5, c, 0);
    } else if (age === 1) {
      line(g, 14, 46, 30, 42, c.dark, 3);
      rr(g, 22, 33, 32, 9, 4.5, c.base); rr(g, 52, 34, 4, 7, 1.5, c.dark, INK, 1.4);
      g.fillStyle = rgba('#ffffff', 0.35); g.fillRect(25, 35, 24, 2);
      wheel(g, 30, 45, 9, c, frame);
    } else if (age === 2) {
      line(g, 10, 50, 28, 43, c.dark, 3);
      g.save(); g.translate(30, 38); g.rotate(-0.38); rr(g, -4, -4.5, 36, 9, 3.5, c.base); rr(g, 30, -5, 5, 10, 1.5, c.dark, INK, 1.4); g.restore();
      rr(g, 24, 30, 9, 16, 2, c.light, INK, 1.6);
      wheel(g, 26, 47, 8, c, frame);
    } else {
      rr(g, 9, 36, 44, 10, 3, c.dark);
      rr(g, 43, 28, 13, 15, 3, c.base);
      rr(g, 46, 30, 7, 6, 1.5, c.light, INK, 1.3);
      g.save(); g.translate(14, 32); g.rotate(-0.45);
      rr(g, 0, -3, 28, 11, 2, c.base);
      for (let k = 0; k < 3; k++) { line(g, 3, 0 + k * 3.3, 31, 0 + k * 3.3, c.light, 1.4); }
      g.restore();
      wheel(g, 17, 48, 5.5, c, frame); wheel(g, 30, 48, 5.5, c, frame); wheel(g, 48, 48, 5.5, c, frame);
    }
  }
}

export class UnitSprites {
  constructor() {
    const roles = ROLE_ORDER.length, total = NATION_COLORS.length * 4 * roles * 4;
    this.canvas = document.createElement('canvas');
    this.canvas.width = COLS * CELL; this.canvas.height = Math.ceil(total / COLS) * CELL;
    const g = this.canvas.getContext('2d');
    let idx = 0;
    for (let col = 0; col < NATION_COLORS.length; col++) for (let age = 0; age < 4; age++) for (let r = 0; r < roles; r++) for (let f = 0; f < 4; f++) {
      const x = (idx % COLS) * CELL, y = Math.floor(idx / COLS) * CELL;
      g.save(); g.translate(x, y);
      if (f & 1) { g.translate(CELL, 0); g.scale(-1, 1); }
      g.lineJoin = 'round';
      drawUnit(g, ROLE_ORDER[r], age, NATION_COLORS[col], f >> 1);
      g.restore();
      idx++;
    }
  }
  // returns [sx, sy] in the sheet; facing: 1 right, -1 left
  src(color, age, role, frame, facing) {
    const r = ROLE_ORDER.indexOf(role);
    const idx = ((color * 4 + age) * ROLE_ORDER.length + r) * 4 + frame * 2 + (facing < 0 ? 1 : 0);
    return [(idx % COLS) * CELL, Math.floor(idx / COLS) * CELL];
  }
}

// Small role glyphs for squad banners and buttons (white on a team-coloured flag).
export function roleGlyph(g, role, x, y, s, col = '#fff') {
  g.save(); g.translate(x, y); g.scale(s / 16, s / 16); g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
  if (role === 'line') { g.lineWidth = 2; g.beginPath(); g.moveTo(0, 7); g.lineTo(0, -7); g.stroke(); g.beginPath(); g.moveTo(0, -8); g.lineTo(-2.5, -4); g.lineTo(2.5, -4); g.closePath(); g.fill(); g.beginPath(); g.arc(-3.5, 1.5, 4, 0, Math.PI * 2); g.fill(); }
  else if (role === 'ranged') { g.lineWidth = 2; g.beginPath(); g.arc(-3, 0, 7, -Math.PI / 2.4, Math.PI / 2.4); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.moveTo(-6, 0); g.lineTo(7, 0); g.stroke(); g.beginPath(); g.moveTo(8, 0); g.lineTo(4, -2.5); g.lineTo(4, 2.5); g.closePath(); g.fill(); }
  else if (role === 'shock') { g.beginPath(); g.moveTo(-6, 6); g.lineTo(-3, -2); g.lineTo(2, -6); g.lineTo(6, -5); g.lineTo(5, -1); g.lineTo(1, 0); g.lineTo(3, 6); g.closePath(); g.fill(); }
  else { g.beginPath(); g.arc(0, 1, 5.5, 0, Math.PI * 2); g.fill(); g.lineWidth = 1.6; g.beginPath(); g.moveTo(3, -4); g.quadraticCurveTo(6, -8, 8, -7); g.stroke(); }
  g.restore();
}
