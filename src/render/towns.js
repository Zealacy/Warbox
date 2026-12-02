// Towns and buildings: small painted toy houses whose style follows the owner's age,
// plus barracks, forts, markets, workshops, capital keeps and bandit camps.
import { NATION_COLORS, FORT, KEEP, AGES } from '../config.js';
import { INK, CREAM, rgba, shade } from './palette.js';

const S = 48;          // sprite canvas size
const PX = 30;         // sprite pixels per world tile
const BASE_Y = 42;     // ground line inside the sprite

function cv() { const c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d'); g.lineJoin = 'round'; g.lineCap = 'round'; return [c, g]; }
function stroke(g, w = 2) { g.lineWidth = w; g.strokeStyle = INK; g.stroke(); }
function rect(g, x, y, w, h, fill, lw = 2) { g.beginPath(); g.rect(x, y, w, h); g.fillStyle = fill; g.fill(); stroke(g, lw); }
function tri(g, pts, fill, lw = 2) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillStyle = fill; g.fill(); stroke(g, lw); }
function shadow(g, w) { g.fillStyle = rgba('#000000', 0.22); g.beginPath(); g.ellipse(S / 2 + 2, BASE_Y + 1, w, 4, 0, 0, Math.PI * 2); g.fill(); }

function house(g, age, roof, wall) {
  shadow(g, 13);
  if (age === 0) {
    rect(g, 13, 28, 22, 14, wall);
    tri(g, [10, 29, 24, 15, 38, 29], roof);
    rect(g, 21, 33, 6, 9, shade(roof, -0.35), 1.6);
  } else if (age === 1) {
    rect(g, 12, 26, 24, 16, wall);
    tri(g, [10, 27, 15, 16, 33, 16, 38, 27], roof);
    rect(g, 15, 30, 5, 5, '#9fd3ff', 1.4); rect(g, 28, 30, 5, 5, '#9fd3ff', 1.4); rect(g, 21.5, 33, 5, 9, shade(roof, -0.35), 1.4);
  } else if (age === 2) {
    rect(g, 12, 24, 24, 18, '#c46a4b');
    g.strokeStyle = rgba(INK, 0.35); g.lineWidth = 1; for (let y = 28; y < 42; y += 4) { g.beginPath(); g.moveTo(12, y); g.lineTo(36, y); g.stroke(); }
    rect(g, 29, 12, 5, 10, '#8c4b37', 1.6);
    tri(g, [10, 25, 24, 15, 38, 25], roof);
    rect(g, 16, 30, 5, 6, '#ffe9a3', 1.4); rect(g, 27, 30, 5, 6, '#ffe9a3', 1.4);
  } else {
    rect(g, 11, 18, 26, 24, '#dfe5ea');
    rect(g, 11, 18, 26, 5, roof);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) rect(g, 14 + c * 7.5, 26 + r * 7, 5, 4.5, '#9fd3ff', 1.2);
  }
}

function keep(g, age, col) {
  shadow(g, 20);
  const stone = age >= 3 ? '#cfd6dc' : age === 2 ? '#c46a4b' : '#c9c3b4';
  if (age <= 1) {
    rect(g, 8, 20, 32, 22, stone);
    for (let i = 0; i < 4; i++) rect(g, 8 + i * 8.6, 15, 5, 5, stone, 1.6);
    rect(g, 18, 8, 12, 14, shade(stone, 0.08));
    for (let i = 0; i < 2; i++) rect(g, 18 + i * 7.5, 4, 4.5, 4, shade(stone, 0.08), 1.4);
    rect(g, 20.5, 31, 7, 11, '#4a3b30', 1.6);
  } else if (age === 2) {
    rect(g, 7, 18, 34, 24, stone);
    rect(g, 30, 4, 6, 16, '#8c4b37', 1.6);
    tri(g, [6, 19, 24, 9, 42, 19], col.base);
    for (let c = 0; c < 4; c++) rect(g, 10 + c * 7.6, 25, 5, 6, '#ffe9a3', 1.2);
  } else {
    rect(g, 6, 20, 36, 22, stone);
    rect(g, 14, 10, 20, 12, shade(stone, -0.08));
    g.beginPath(); g.moveTo(30, 10); g.lineTo(30, 1); stroke(g, 2);
    for (let c = 0; c < 5; c++) rect(g, 9 + c * 6.4, 26, 4, 5, '#9fd3ff', 1.1);
  }
  // flag
  g.beginPath(); g.moveTo(24, age <= 1 ? 8 : 10); g.lineTo(24, -2); stroke(g, 2);
  tri(g, [24, -2, 36, 1, 24, 4], col.base, 1.6);
}

function barracks(g, age, col) {
  shadow(g, 16);
  rect(g, 8, 26, 32, 16, age >= 2 ? '#c46a4b' : '#e4d3ae');
  tri(g, [6, 27, 12, 19, 36, 19, 42, 27], col.dark);
  rect(g, 20, 32, 8, 10, '#4a3b30', 1.6);
  g.beginPath(); g.moveTo(38, 19); g.lineTo(38, 5); stroke(g, 2);
  tri(g, [38, 5, 47, 8, 38, 11], col.base, 1.6);
  g.beginPath(); g.moveTo(12, 30); g.lineTo(17, 38); g.moveTo(17, 30); g.lineTo(12, 38); g.lineWidth = 2; g.strokeStyle = col.light; g.stroke();
}
function market(g, age, col) {
  shadow(g, 15);
  rect(g, 11, 30, 26, 12, '#e4d3ae');
  for (let i = 0; i < 4; i++) tri(g, [8 + i * 8, 30, 12 + i * 8, 20, 16 + i * 8, 30], i % 2 ? '#ffffff' : col.base, 1.4);
  g.beginPath(); g.moveTo(8, 30); g.lineTo(40, 30); stroke(g, 2);
  for (const [x, c] of [[15, '#e0443e'], [22, '#f0a722'], [29, '#25b07a']]) { g.beginPath(); g.arc(x, 36, 2.6, 0, Math.PI * 2); g.fillStyle = c; g.fill(); stroke(g, 1.2); }
}
function workshop(g, age, col) {
  shadow(g, 16);
  rect(g, 8, 24, 26, 18, age >= 2 ? '#b8bcc2' : '#c9a06b');
  tri(g, [6, 25, 21, 15, 36, 25], col.dark);
  g.beginPath(); g.arc(36, 24, 7, 0, Math.PI * 2); g.fillStyle = col.light; g.fill(); stroke(g, 2);
  g.beginPath(); g.arc(36, 24, 2.5, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; rect(g, 36 + Math.cos(a) * 8 - 1.6, 24 + Math.sin(a) * 8 - 1.6, 3.2, 3.2, col.light, 1.1); }
}
function tower(g, age, col) {
  shadow(g, 10);
  const stone = age >= 3 ? '#cfd6dc' : age === 2 ? '#c46a4b' : '#c9c3b4';
  rect(g, 16, 14, 16, 28, stone);
  for (let i = 0; i < 3; i++) rect(g, 15 + i * 6.5, 9, 4.5, 5, stone, 1.4);
  rect(g, 21, 22, 6, 7, '#3b3140', 1.4);
  g.beginPath(); g.moveTo(24, 9); g.lineTo(24, 0); stroke(g, 1.8);
  tri(g, [24, 0, 32, 2.5, 24, 5], col.base, 1.4);
}
function tents(g) {
  shadow(g, 15);
  tri(g, [6, 41, 15, 24, 24, 41], '#a57c52');
  tri(g, [20, 41, 30, 20, 40, 41], '#8a6a46');
  g.beginPath(); g.moveTo(30, 20); g.lineTo(30, 10); stroke(g, 1.8);
  tri(g, [30, 10, 38, 13, 30, 16], '#5a3e2b', 1.4);
}
function scaffold(g) {
  g.strokeStyle = '#8b5a2b'; g.lineWidth = 2.5;
  g.beginPath(); for (const x of [12, 24, 36]) { g.moveTo(x, 42); g.lineTo(x, 18); } g.moveTo(10, 30); g.lineTo(38, 30); g.moveTo(10, 20); g.lineTo(38, 20); g.moveTo(12, 42); g.lineTo(24, 20); g.stroke();
  g.lineWidth = 1; g.strokeStyle = INK; g.stroke();
}

const DRAW = { house, keep, barracks, market, workshop, fort: tower, camp: tents, scaffold };

export class TownSprites {
  constructor() { this.cache = new Map(); }
  get(kind, color, age) {
    const key = kind + '|' + color + '|' + age;
    let c = this.cache.get(key);
    if (!c) {
      let g; [c, g] = cv();
      const col = NATION_COLORS[color] || NATION_COLORS[0];
      if (kind === 'house') house(g, age, color === 0 ? '#9c917f' : col.base, color === 0 ? '#e7dfcf' : CREAM);
      else DRAW[kind](g, age, col);
      this.cache.set(key, c);
    }
    return c;
  }
}

const HOUSE_SPOTS = [[-1.0, -0.55], [0.95, -0.6], [-1.25, 0.45], [1.25, 0.5], [-0.15, -1.15], [0.2, 1.0], [-2.0, -0.1], [2.05, 0.0]];

export function drawTown(g, r, state, R, M, ppt, time) {
  const k = ppt / PX, size = S * k, owner = R.owner;
  const color = owner > 0 ? (r.colorOf[owner] ?? 0) : 0;
  const N = owner > 0 ? state.nations[owner] : null, age = N ? N.age : 0;
  const put = (spr, dx, dy, scale = 1) => {
    const [sx, sy] = r.toScreen(M.cx + dx, M.cy + dy);
    g.drawImage(spr, sx - size * scale / 2, sy - BASE_Y * k * scale, size * scale, size * scale);
  };
  const houses = owner > 0 ? [0, 2, 4, 6][R.level] || 2 : (M.camp && R.camp ? 0 : 2);
  const sprites = r.towns;
  for (let i = 0; i < houses; i++) {
    const [hx, hy] = HOUSE_SPOTS[(i + M.id) % HOUSE_SPOTS.length];
    put(sprites.get('house', owner > 0 ? color : 0, age), hx * 0.9, hy * 0.9 + 0.1, 0.8);
  }
  if (R.camp) put(sprites.get('camp', 0, 0), 0, 0.2, 1.1);
  if (R.capital) put(sprites.get('keep', color, age), 0, 0.15, 1.45);
  else if (R.building && !R.build) put(sprites.get(R.building === 'fort' ? 'fort' : R.building, color, age), 0, 0.15, 1.1);
  if (R.build) {
    put(sprites.get('scaffold', 0, 0), 0, 0.15, 1);
    bar(g, r, M.cx, M.cy - 1.6, 1 - R.build.left / R.build.total, '#ffd24a');
  }
  if (R.claim) {
    put(sprites.get('scaffold', 0, 0), 0.9, 0.2, 0.7);
    bar(g, r, M.cx, M.cy - 1.4, 1 - R.claim.left / R.claim.total, NATION_COLORS[r.colorOf[R.claim.by] ?? 0].light);
  }
  if (R.capture && R.capture.prog > 0) bar(g, r, M.cx, M.cy - 1.9, R.capture.prog, NATION_COLORS[r.colorOf[R.capture.by] ?? 0].base, true);
  if ((R.building === 'fort' || R.capital) && R.hp < R.mhp) bar(g, r, M.cx, M.cy + 0.9, R.hp / R.mhp, '#ff6a5a');
}

function bar(g, r, x, y, frac, col, flag) {
  const [sx, sy] = r.toScreen(x, y);
  const w = 40, h = 7;
  g.fillStyle = INK; g.beginPath(); g.roundRect(sx - w / 2 - 2, sy - 2, w + 4, h + 4, 3); g.fill();
  g.fillStyle = '#4a4458'; g.fillRect(sx - w / 2, sy, w, h);
  g.fillStyle = col; g.fillRect(sx - w / 2, sy, w * Math.max(0, Math.min(1, frac)), h);
  if (flag) { g.fillStyle = col; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(sx - w / 2 - 6, sy - 9); g.lineTo(sx - w / 2 + 4, sy - 5); g.lineTo(sx - w / 2 - 6, sy - 1); g.closePath(); g.fill(); g.stroke(); }
}
