// Pre-rendered board: the wooden box, water, land blocks, trees and mountains (drawn once per map),
// plus a territory layer redrawn only when ownership changes.
import { T, NATION_COLORS } from '../config.js';
import { INK, LAND, WATER, TREE, WOOD, rgba, shade } from './palette.js';
import { lattice } from '../core/rng.js';

export const TILE = 28;     // plate pixels per tile
export const MARGIN = 3;    // tiles of wooden frame around the map

const isLand = t => t >= T.SAND;

export function renderPlate(map) {
  const { w, h, tiles } = map, seed = (map.seed.length * 7919) >>> 0;
  const c = document.createElement('canvas');
  c.width = (w + 2 * MARGIN) * TILE; c.height = (h + 2 * MARGIN) * TILE;
  const g = c.getContext('2d');
  g.lineJoin = 'round'; g.lineCap = 'round';
  const X = x => (x + MARGIN) * TILE, Y = y => (y + MARGIN) * TILE;
  const rnd = (x, y, k = 0) => lattice(seed + k * 101, x, y);

  // --- wooden box
  g.fillStyle = WOOD.frame; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = WOOD.grain; g.lineWidth = 2;
  for (let k = 0; k < 120; k++) {
    const horiz = k % 2 === 0, t = rnd(k, 3, 9);
    g.beginPath();
    if (horiz) { const yy = (k % 4 < 2 ? t * MARGIN * TILE : c.height - t * MARGIN * TILE); const x0 = rnd(k, 1, 4) * c.width; g.moveTo(x0, yy); g.lineTo(x0 + 60 + rnd(k, 2, 4) * 160, yy); }
    else { const xx = (k % 4 < 2 ? t * MARGIN * TILE : c.width - t * MARGIN * TILE); const y0 = rnd(k, 5, 4) * c.height; g.moveTo(xx, y0); g.lineTo(xx, y0 + 60 + rnd(k, 6, 4) * 160); }
    g.stroke();
  }
  g.fillStyle = WOOD.light; g.fillRect(0, 0, c.width, 6); g.fillRect(0, 0, 6, c.height);
  g.fillStyle = WOOD.dark; g.fillRect(0, c.height - 8, c.width, 8); g.fillRect(c.width - 8, 0, 8, c.height);
  g.lineWidth = 4; g.strokeStyle = INK; g.strokeRect(2, 2, c.width - 4, c.height - 4);
  // inner wall: the map sits a step lower than the rim
  g.fillStyle = WOOD.dark; g.fillRect(X(0) - 10, Y(0) - 10, w * TILE + 20, h * TILE + 20);
  g.strokeRect(X(0) - 10, Y(0) - 10, w * TILE + 20, h * TILE + 20);

  // --- water with shallows by distance to land
  const n = w * h, dist = new Uint8Array(n).fill(9), q = [];
  for (let i = 0; i < n; i++) if (isLand(tiles[i])) { dist[i] = 0; q.push(i); }
  for (let qi = 0; qi < q.length; qi++) {
    const i = q[qi], x = i % w; if (dist[i] >= 3) continue;
    for (const j of [i - 1, i + 1, i - w, i + w]) { if (j < 0 || j >= n || (j === i - 1 && x === 0) || (j === i + 1 && x === w - 1)) continue; if (dist[j] > dist[i] + 1) { dist[j] = dist[i] + 1; q.push(j); } }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (isLand(tiles[i])) continue;
    g.fillStyle = dist[i] === 1 ? WATER.foam : dist[i] === 2 ? WATER.shallow : WATER.deep;
    g.fillRect(X(x), Y(y), TILE + 1, TILE + 1);
  }
  g.strokeStyle = WATER.wave; g.lineWidth = 2.2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (dist[i] < 3 || rnd(x, y, 2) > 0.16) continue;
    const px = X(x) + rnd(x, y, 3) * TILE * 0.6, py = Y(y) + rnd(x, y, 4) * TILE * 0.8;
    g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + 6, py - 4, px + 12, py); g.quadraticCurveTo(px + 18, py + 4, px + 24, py); g.stroke();
  }

  // --- cliff faces under south-facing coasts (the land is a raised block)
  const face = Math.round(TILE * 0.32);
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!isLand(tiles[i]) || isLand(tiles[i + w])) continue;
    g.fillStyle = LAND.cliff; g.fillRect(X(x) - 0.5, Y(y + 1), TILE + 1, face);
    g.fillStyle = LAND.cliffDark; g.fillRect(X(x) - 0.5, Y(y + 1) + face - 4, TILE + 1, 4);
  }

  // --- ground
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = tiles[y * w + x]; if (!isLand(t)) continue;
    const v = rnd(x, y, 1);
    let col;
    if (t === T.SAND) col = LAND.sand[v < 0.5 ? 0 : 1];
    else if (t === T.FOREST) col = LAND.forest[Math.floor(v * 3)];
    else if (t === T.HILLS) col = LAND.hills[v < 0.5 ? 0 : 1];
    else if (t === T.MOUNTAIN) col = shade(LAND.hills[1], -0.12);
    else col = LAND.plains[Math.floor(v * 4)];
    g.fillStyle = col; g.fillRect(X(x), Y(y), TILE + 0.6, TILE + 0.6);
    if (t === T.PLAINS && rnd(x, y, 5) < 0.55) {
      g.strokeStyle = LAND.plainsTuft; g.lineWidth = 2;
      const px = X(x) + 5 + rnd(x, y, 6) * (TILE - 12), py = Y(y) + 8 + rnd(x, y, 7) * (TILE - 14);
      g.beginPath(); g.moveTo(px - 3, py - 4); g.lineTo(px, py); g.lineTo(px + 3, py - 5); g.stroke();
    }
  }
  // ink outline around the land block
  g.strokeStyle = INK; g.lineWidth = 3;
  g.beginPath();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!isLand(tiles[i])) continue;
    if (x > 0 && !isLand(tiles[i - 1])) { g.moveTo(X(x), Y(y)); g.lineTo(X(x), Y(y + 1)); }
    if (x < w - 1 && !isLand(tiles[i + 1])) { g.moveTo(X(x + 1), Y(y)); g.lineTo(X(x + 1), Y(y + 1)); }
    if (y > 0 && !isLand(tiles[i - w])) { g.moveTo(X(x), Y(y)); g.lineTo(X(x + 1), Y(y)); }
    if (y < h - 1 && !isLand(tiles[i + w])) { g.moveTo(X(x), Y(y + 1) + face); g.lineTo(X(x + 1), Y(y + 1) + face); g.moveTo(X(x), Y(y + 1)); g.lineTo(X(x + 1), Y(y + 1)); }
  }
  g.stroke();

  // --- hills, trees and mountains, back to front
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = tiles[y * w + x];
    if (t === T.HILLS) { if (rnd(x, y, 13) < 0.42) drawHill(g, X(x), Y(y), rnd(x, y, 8), 0.8 + rnd(x, y, 14) * 0.6); }
    else if (t === T.FOREST) {
      const k = 2 + (rnd(x, y, 9) < 0.45 ? 1 : 0);
      const pts = [];
      for (let j = 0; j < k; j++) pts.push([X(x) + 4 + rnd(x, y, 10 + j) * (TILE - 8), Y(y) + 6 + rnd(x, y, 20 + j) * (TILE - 8), 0.85 + rnd(x, y, 30 + j) * 0.35]);
      pts.sort((a, b) => a[1] - b[1]);
      for (const [px, py, s] of pts) drawTree(g, px, py, s);
    } else if (t === T.MOUNTAIN) {
      // big peaks on some tiles, smaller rocks on the rest, so ranges read as massifs rather than a grid
      const around = [tiles[(y - 1) * w + x], tiles[(y + 1) * w + x], tiles[y * w + x - 1], tiles[y * w + x + 1]].filter(v => v === T.MOUNTAIN).length;
      const r = rnd(x, y, 15);
      if (around >= 3 && r < 0.45) drawMountain(g, X(x), Y(y), rnd(x, y, 11), rnd(x, y, 12), 1.35 + r);
      else if (r < 0.75) drawMountain(g, X(x), Y(y), rnd(x, y, 11), rnd(x, y, 12), 0.75 + rnd(x, y, 16) * 0.35);
      else drawRocks(g, X(x), Y(y), rnd(x, y, 17));
    }
  }
  return c;
}

function drawTree(g, x, y, s) {
  const r = 7.5 * s;
  g.fillStyle = rgba('#000000', 0.2); g.beginPath(); g.ellipse(x + 3, y + 3, r * 0.95, r * 0.45, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = TREE.trunk; g.strokeStyle = INK; g.lineWidth = 1.6;
  g.beginPath(); g.roundRect(x - 1.8, y - 4, 3.6, 7, 1); g.fill(); g.stroke();
  g.beginPath(); g.arc(x, y - r - 2, r, 0, Math.PI * 2); g.fillStyle = TREE.canopy; g.fill(); g.lineWidth = 2; g.stroke();
  g.fillStyle = TREE.dark; g.beginPath(); g.arc(x + r * 0.3, y - r * 0.75 - 2, r * 0.62, 0.1, Math.PI * 0.95); g.fill();
  g.fillStyle = TREE.light; g.beginPath(); g.arc(x - r * 0.35, y - r * 1.35 - 2, r * 0.34, 0, Math.PI * 2); g.fill();
}

function drawHill(g, x, y, v, s = 1) {
  const cx = x + TILE * (0.25 + v * 0.5), by = y + TILE * (0.6 + v * 0.35), rw = TILE * 0.55 * s, rh = TILE * 0.36 * s;
  g.fillStyle = LAND.hillShade; g.beginPath(); g.ellipse(cx + 2, by, rw, rh, 0, Math.PI, 0); g.fill();
  g.fillStyle = LAND.hillLight; g.strokeStyle = INK; g.lineWidth = 2;
  g.beginPath(); g.ellipse(cx, by, rw * 0.92, rh, 0, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = rgba('#ffffff', 0.35); g.beginPath(); g.ellipse(cx - rw * 0.3, by - rh * 0.62, rw * 0.28, rh * 0.18, -0.4, 0, Math.PI * 2); g.fill();
}

function drawRocks(g, x, y, v) {
  for (let k = 0; k < 2; k++) {
    const cx = x + TILE * (0.3 + k * 0.4) + (v - 0.5) * 5, cy = y + TILE * (0.55 + k * 0.2), r = TILE * (0.16 + v * 0.08);
    g.fillStyle = k ? LAND.mountainDark : LAND.mountainLight; g.strokeStyle = INK; g.lineWidth = 1.8;
    g.beginPath(); g.ellipse(cx, cy, r * 1.3, r, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  }
}

function drawMountain(g, x, y, v, u, s = 1) {
  const bx = x + TILE / 2 + (v - 0.5) * 6, by = y + TILE + 2, hw = TILE * (0.62 + u * 0.12) * s, ht = TILE * (1.05 + v * 0.35) * s;
  g.fillStyle = rgba('#000000', 0.2); g.beginPath(); g.ellipse(bx + 4, by - 1, hw, 5, 0, 0, Math.PI * 2); g.fill();
  const peakX = bx + (u - 0.5) * 5, peakY = by - ht;
  g.lineWidth = 2.2; g.strokeStyle = INK;
  g.fillStyle = LAND.mountainLight; g.beginPath(); g.moveTo(bx - hw, by); g.lineTo(peakX, peakY); g.lineTo(peakX + 1, by); g.closePath(); g.fill();
  g.fillStyle = LAND.mountainDark; g.beginPath(); g.moveTo(peakX, peakY); g.lineTo(bx + hw, by); g.lineTo(peakX + 1, by); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(bx - hw, by); g.lineTo(peakX, peakY); g.lineTo(bx + hw, by); g.stroke();
  g.fillStyle = LAND.snow;
  g.beginPath(); g.moveTo(peakX, peakY); g.lineTo(peakX - ht * 0.22, peakY + ht * 0.3); g.lineTo(peakX - ht * 0.05, peakY + ht * 0.24); g.lineTo(peakX + ht * 0.06, peakY + ht * 0.34); g.lineTo(peakX + ht * 0.2, peakY + ht * 0.27); g.closePath(); g.fill(); g.lineWidth = 1.6; g.stroke();
}

// --- territory layer: coloured fills and bold borders, neutral region outlines
export function renderTerritory(map, owners, canvas) {
  const { w, h, region, tiles } = map;
  const c = canvas || document.createElement('canvas');
  c.width = (w + 2 * MARGIN) * TILE; c.height = (h + 2 * MARGIN) * TILE;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  const X = x => (x + MARGIN) * TILE, Y = y => (y + MARGIN) * TILE;
  const own = i => (region[i] >= 0 ? owners[region[i]] : -2);
  // fills
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, o = own(i);
    if (o > 0) { g.fillStyle = rgba(NATION_COLORS[colorOf(o)].base, 0.2); g.fillRect(X(x), Y(y), TILE, TILE); }
  }
  // neutral region boundaries: soft dashed lines
  g.setLineDash([5, 6]); g.lineWidth = 2; g.strokeStyle = rgba('#ffffff', 0.55); g.beginPath();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (region[i] < 0) continue;
    if (x < w - 1 && region[i + 1] >= 0 && region[i + 1] !== region[i] && own(i) <= 0 && own(i + 1) <= 0) { g.moveTo(X(x + 1), Y(y)); g.lineTo(X(x + 1), Y(y + 1)); }
    if (y < h - 1 && region[i + w] >= 0 && region[i + w] !== region[i] && own(i) <= 0 && own(i + w) <= 0) { g.moveTo(X(x), Y(y + 1)); g.lineTo(X(x + 1), Y(y + 1)); }
  }
  g.stroke(); g.setLineDash([]);
  // owned borders: thick team-coloured band on the inside edge, ink line on the outside
  const edges = []; // [x0,y0,x1,y1, owner, nx, ny]
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, o = own(i); if (o <= 0) continue;
    const nb = [[x - 1, y, -1, 0], [x + 1, y, 1, 0], [x, y - 1, 0, -1], [x, y + 1, 0, 1]];
    for (const [nx, ny, dx, dy] of nb) {
      const j = nx >= 0 && ny >= 0 && nx < w && ny < h ? ny * w + nx : -1;
      const oj = j >= 0 ? own(j) : -2;
      if (oj === o) continue;
      const x0 = dx === 1 ? X(x + 1) : X(x), y0 = dy === 1 ? Y(y + 1) : Y(y);
      const x1 = dx === 0 ? x0 + TILE : x0, y1 = dy === 0 ? y0 + TILE : y0;
      edges.push([x0, y0, x1, y1, o, dx, dy]);
    }
  }
  for (const pass of [0, 1]) {
    for (const [x0, y0, x1, y1, o, dx, dy] of edges) {
      const col = NATION_COLORS[colorOf(o)];
      if (pass === 0) { g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
      else { g.strokeStyle = col.base; g.lineWidth = 5; g.beginPath(); g.moveTo(x0 - dx * 3.5, y0 - dy * 3.5); g.lineTo(x1 - dx * 3.5, y1 - dy * 3.5); g.stroke(); }
    }
  }
  // internal boundaries between regions of the same owner
  g.setLineDash([3, 5]); g.lineWidth = 1.6; g.beginPath();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, o = own(i); if (o <= 0) continue;
    if (x < w - 1 && own(i + 1) === o && region[i + 1] !== region[i]) { g.strokeStyle = rgba(NATION_COLORS[colorOf(o)].dark, 0.6); g.moveTo(X(x + 1), Y(y)); g.lineTo(X(x + 1), Y(y + 1)); }
    if (y < h - 1 && own(i + w) === o && region[i + w] !== region[i]) { g.strokeStyle = rgba(NATION_COLORS[colorOf(o)].dark, 0.6); g.moveTo(X(x), Y(y + 1)); g.lineTo(X(x + 1), Y(y + 1)); }
  }
  g.stroke(); g.setLineDash([]);
  return c;
}

// owners[] holds nation ids; the colour index of a nation is set by the client before drawing.
let colorTable = [0, 1, 2, 3, 4, 1, 2, 3, 4];
export function setColorTable(t) { colorTable = t; }
function colorOf(n) { return colorTable[n] ?? 1; }
