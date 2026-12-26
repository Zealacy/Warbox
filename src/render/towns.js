// Towns and buildings: painted toy models in a three-quarter view whose architecture follows the owner's age
// (timber and thatch, then stone and tile, brick and smokestacks, glass and concrete), plus capitals, barracks,
// forts, markets, workshops, harbours, farms, lumber mills, bandit camps and building sites. Every model is drawn once into a cached canvas.
import { NATION_COLORS, TOWN_SPOTS } from '../config.js';
import { offStrip } from './flight.js';
import { halted } from '../sim/world.js';
import { INK, rgba, shade } from './palette.js';
import { PX, MAT, Toy, hull } from './toy.js';

const RES = 3;              // canvas pixels per model unit, so buildings stay sharp up close

// ------------------------------------------------------------------ houses
function house(t, age, col, v) {
  const roof = col.base, trim = col.dark;
  if (age === 0) {
    if (v === 0) {        // timber-framed cottage under a tiled roof
      t.shadow(-10, -6, 20, 12);
      t.box(-10, -6, 20, 12, 0, 10, MAT.plaster);
      for (const x of [-10, -3.5, 3.5, 10]) t.line([[x, 0, -6], [x, 10, -6]], MAT.timber, 1.3);
      t.line([[-10, 5, -6], [10, 5, -6]], MAT.timber, 1.2); t.line([[-10, 0, -6], [-3.5, 5, -6]], MAT.timber, 1); t.line([[3.5, 5, -6], [10, 10, -6]], MAT.timber, 1);
      t.win(-1.8, 0, 3.6, 6.2, -6, MAT.door);
      t.win(5, 5.6, 3, 2.8, -6, MAT.lit, { cross: true, shutters: trim });
      t.win(-8, 5.6, 3, 2.8, -6, MAT.lit, { cross: true });
      const s = t.roofX(-10, -6, 20, 12, 10, 8, roof, MAT.plaster); t.texture(s, 4, shade(roof, -0.3));
      t.chimney(5, 1, 13, 6);
    } else if (v === 1) { // gable-fronted cottage with a woodpile
      t.shadow(-8, -7, 16, 14);
      t.box(-8, -7, 16, 14, 0, 9, MAT.plaster);
      t.line([[-8, 9, -7], [8, 9, -7]], MAT.timber, 1.4);
      t.win(-2, 0, 4, 6, -7, MAT.door);
      const r = t.roofZ(-8, -7, 16, 14, 9, 9, roof, MAT.plaster);
      t.win(-1.3, 11, 2.6, 2.6, -7, MAT.lit, { cross: true });
      t.winS(8, -3, 3.5, 3, 3, MAT.lit);
      t.box(8.6, -7, 1, 7, 0, 5.6, MAT.woodDark, { lw: 0.8 });
      for (let k = 0; k < 3; k++) for (let j = 0; j < 3 - k; j++) t.logEnd(11 + j * 2.3 + k * 1.15, 1.1 + k * 2, -7.4, 1.15);
      void r;
    } else {              // log longhouse with a barrel by the door
      t.shadow(-12, -5, 24, 10);
      t.box(-12, -5, 24, 10, 0, 8, MAT.log);
      for (let y = 1.6; y < 8; y += 1.6) t.line([[-12, y, -5], [12, y, -5]], shade(MAT.log, -0.3), 0.6);
      t.win(-1.8, 0, 3.6, 5.8, -5, MAT.door);
      t.win(-8.5, 3.4, 3, 2.4, -5, MAT.lit); t.win(5.5, 3.4, 3, 2.4, -5, MAT.lit);
      const s = t.roofX(-12, -5, 24, 10, 8, 7, roof, MAT.log); t.texture(s, 3, shade(roof, -0.3));
      t.barrel(-5, -7.5);
    }
  } else if (age === 1) {
    if (v === 0) {        // two-storey townhouse with shutters
      t.shadow(-9, -6, 18, 12);
      t.box(-9, -6, 18, 12, 0, 17, MAT.whitewash);
      t.line([[-9, 8.5, -6], [9, 8.5, -6]], MAT.stoneDark, 1);
      t.win(-1.8, 0, 3.6, 6.4, -6, trim); t.line([[-2.8, 6.8, -6], [2.8, 6.8, -6]], INK, 1);
      for (const x of [-6.5, 4]) { t.win(x, 2.2, 2.6, 3.6, -6, MAT.glass, { shutters: trim, cross: true }); t.win(x, 10.8, 2.6, 3.6, -6, MAT.glass, { shutters: trim, cross: true }); }
      t.win(-1.3, 10.8, 2.6, 3.6, -6, MAT.glass, { cross: true });
      t.winS(9, -3, 10.8, 2.6, 3.4); t.winS(9, 1.5, 10.8, 2.6, 3.4);
      const s = t.roofX(-9, -6, 18, 12, 17, 7, roof, MAT.whitewash); t.texture(s, 4, shade(roof, -0.3));
      t.chimney(-6, 1, 19, 5);
    } else if (v === 1) { // tall merchant's house with a stepped gable
      t.shadow(-7, -7, 14, 14);
      t.box(-7, -7, 14, 14, 0, 17, MAT.stone);
      t.roofZ(-7, -7, 14, 14, 17, 10, roof, MAT.stone, 0.8);
      for (const [x, y] of [[-7, 17], [-5, 20], [-3, 23]]) t.box(x, -7.6, 2.4, 1.2, y, 2.6, MAT.stone, { lw: 1 });
      for (const [x, y] of [[4.6, 17], [2.6, 20], [0.6, 23]]) t.box(x, -7.6, 2.4, 1.2, y, 2.6, MAT.stone, { lw: 1 });
      t.arch(-2, 0, 4, 7, -7, MAT.door);
      for (const x of [-5.5, 2.8]) { t.win(x, 9.5, 2.7, 4, -7, MAT.glass, { cross: true, sill: MAT.stoneDark }); }
      t.win(-1.2, 19, 2.4, 2.8, -7, MAT.lit);
      t.winS(7, -4, 9.5, 2.6, 4); t.winS(7, 1, 9.5, 2.6, 4);
    } else {              // farmhouse with a lower wing
      t.shadow(-11, -6, 22, 12);
      t.box(2, -5, 9, 10, 0, 8, MAT.plaster);
      const s2 = t.roofX(2, -5, 9, 10, 8, 5, shade(roof, -0.08), MAT.plaster); t.texture(s2, 3, shade(roof, -0.35));
      t.box(-11, -6, 13, 12, 0, 13, MAT.whitewash);
      t.win(-6.5, 0, 3.4, 6, -6, MAT.door);
      t.win(-9.5, 7.5, 2.4, 3.2, -6, MAT.glass, { cross: true, shutters: trim }); t.win(-1.8, 7.5, 2.4, 3.2, -6, MAT.glass, { cross: true, shutters: trim });
      t.win(5, 2.5, 3, 3, -5, MAT.glass, { cross: true });
      const s = t.roofX(-11, -6, 13, 12, 13, 7, roof, MAT.whitewash); t.texture(s, 4, shade(roof, -0.3));
      t.chimney(-4, 0, 15, 5);
    }
  } else if (age === 2) {
    const brickLines = (x, z, w, h) => { for (let y = 2; y < h; y += 2) t.line([[x, y, z], [x + w, y, z]], rgba(INK, 0.22), 0.5); };
    if (v === 0) {        // brick terrace, two front doors and smoking chimneys
      t.shadow(-12, -6, 24, 12);
      t.box(-12, -6, 24, 12, 0, 16, MAT.brick); brickLines(-12, -6, 24, 16);
      for (const x of [-9.5, 4.5]) { t.arch(x, 0, 3.4, 6.6, -6, trim); }
      for (const x of [-5, 9]) t.win(x - 1.2, 2.2, 2.4, 3.6, -6, MAT.lit, { cross: true, frame: MAT.stone });
      for (const x of [-9.6, -4.8, 4.4, 9.2]) t.win(x - 1.2, 10, 2.4, 3.6, -6, MAT.lit, { cross: true, frame: MAT.stone });
      t.line([[-12, 8, -6], [12, 8, -6]], MAT.stone, 1.4);
      const s = t.roofX(-12, -6, 24, 12, 16, 6, MAT.slate, MAT.brick); t.texture(s, 4, shade(MAT.slate, -0.3), 'tile');
      t.line([[s.d[0], s.d[1], s.d[2]], [s.c[0], s.c[1], s.c[2]]], roof, 2.2);
      t.chimney(-7, 0, 17, 6, MAT.brickDark); t.chimney(6, 0, 17, 6, MAT.brickDark);
    } else if (v === 1) { // tall narrow house with a mansard roof
      t.shadow(-7, -6, 14, 12);
      t.box(-7, -6, 14, 12, 0, 21, MAT.brick); brickLines(-7, -6, 14, 21);
      t.arch(-1.8, 0, 3.6, 7, -6, trim);
      for (const y of [8.5, 14.5]) for (const x of [-4.8, 2.4]) t.win(x, y, 2.4, 3.8, -6, MAT.lit, { cross: true, frame: MAT.stone });
      t.box(-7.6, -6.6, 15.2, 13.2, 21, 1.2, MAT.stone, { lw: 1 });
      t.face([[-7.2, 22.2, -6.2], [7.2, 22.2, -6.2], [5.6, 27.5, -4], [-5.6, 27.5, -4]], roof);
      t.face([[7.2, 22.2, -6.2], [7.2, 22.2, 6.2], [5.6, 27.5, 4], [5.6, 27.5, -4]], shade(roof, -0.2));
      t.face([[-5.6, 27.5, -4], [5.6, 27.5, -4], [5.6, 27.5, 4], [-5.6, 27.5, 4]], MAT.slate);
      t.win(-1.2, 23.2, 2.4, 2.8, -5.3, MAT.lit);
      t.chimney(2, 0, 27.5, 4, MAT.brickDark);
    } else {              // brick house with a painted porch
      t.shadow(-10, -7, 20, 13);
      t.box(-10, -5, 20, 11, 0, 13, MAT.brick); brickLines(-10, -5, 20, 13);
      t.win(-1.8, 0, 3.6, 6.4, -5, trim);
      for (const x of [-8, 5.4]) t.win(x, 2.4, 2.8, 3.6, -5, MAT.lit, { cross: true, frame: MAT.stone });
      for (const x of [-8, -1.4, 5.4]) t.win(x, 8.4, 2.8, 3, -5, MAT.lit, { cross: true, frame: MAT.stone });
      const s = t.roofX(-10, -5, 20, 11, 13, 6, MAT.slate, MAT.brick); t.texture(s, 3, shade(MAT.slate, -0.3));
      for (const x of [-9, -4, 4, 9]) t.box(x - 0.5, -8.5, 1, 1, 0, 7, '#ffffff', { lw: 0.9 });
      t.face([[-10, 7, -9.5], [10, 7, -9.5], [10, 8.6, -5], [-10, 8.6, -5]], roof);
      t.chimney(5, 0, 15, 5, MAT.brickDark);
    }
  } else {
    if (v === 0) {        // apartment block with coloured balconies
      t.shadow(-10, -8, 20, 16);
      t.box(-10, -8, 20, 16, 0, 28, MAT.concrete);
      t.win(-2, 0, 4, 5, -8, MAT.glassDark);
      for (let f = 0; f < 4; f++) {
        const y = 6 + f * 5.4;
        for (const x of [-8, -2.4, 3.2]) t.win(x, y, 4.6, 3.2, -8, f % 2 ? MAT.glass : MAT.lit);
        t.box(-9, -9.6, 18, 1.6, y - 1, 1.2, col.base, { lw: 0.9 });
        t.winS(10, -6, y, 3.4, 3.2); t.winS(10, 0, y, 3.4, 3.2);
      }
      t.box(-10.4, -8.4, 20.8, 16.8, 28, 1.2, MAT.concreteDark, { lw: 1 });
      t.box(2, -1, 5, 4, 29.2, 2.6, MAT.metal, { lw: 1 });
      t.line([[-6, 29.2, 2], [-6, 31.5, 2]], INK, 1);
      { const [dx, dy] = t.P(-6, 32.5, 2), g = t.g; g.beginPath(); g.ellipse(dx, dy, 2.6, 1.3, -0.5, 0, Math.PI * 2); g.fillStyle = '#f4f6f8'; g.fill(); g.lineWidth = 1; g.strokeStyle = INK; g.stroke(); }
    } else if (v === 1) { // glass-fronted house with solar panels
      t.shadow(-11, -7, 22, 14);
      t.box(1, -6, 10, 12, 0, 8, MAT.whitewash);
      t.win(2.5, 1.2, 7, 5.2, -6, MAT.glass);
      t.box(0.6, -6.4, 10.8, 12.8, 8, 1, col.base, { lw: 1 });
      t.box(-11, -7, 12, 14, 0, 14, MAT.concrete);
      t.win(-9.5, 0, 9, 6.2, -7, MAT.glass); t.line([[-5, 0, -7], [-5, 6.2, -7]], INK, 0.8);
      t.win(-9.5, 8, 9, 4.4, -7, MAT.lit);
      t.box(-11.4, -7.4, 12.8, 14.8, 14, 1, col.base, { lw: 1 });
      t.face([[-9.5, 15.2, -4], [-1, 15.2, -4], [-1, 18, 3], [-9.5, 18, 3]], '#2f4a78', 1);
      for (const x of [-6.7, -3.8]) t.line([[x, 15.2, -4], [x, 18, 3]], '#8fb3e8', 0.6);
    } else {              // slim tower block
      t.shadow(-7, -7, 14, 14);
      t.box(-7, -7, 14, 14, 0, 40, MAT.glassDark, { topCol: MAT.concreteDark, sideCol: shade(MAT.glassDark, -0.25) });
      for (let y = 4; y < 40; y += 4) t.line([[-7, y, -7], [7, y, -7]], rgba('#ffffff', 0.5), 0.7);
      for (const x of [-3.5, 0, 3.5]) t.line([[x, 0, -7], [x, 40, -7]], rgba(INK, 0.35), 0.6);
      for (let y = 4; y < 40; y += 4) t.line([[7, y, -7], [7, y, 7]], rgba('#ffffff', 0.3), 0.6);
      for (let k = 0; k < 7; k++) t.win(-3 + (k % 3) * 3.5, 6 + ((k * 5) % 8) * 4, 2.4, 2.4, -7, MAT.lit, {});
      t.box(-7.4, -7.4, 14.8, 14.8, 40, 2, col.base, { lw: 1 });
      t.win(-2, 0, 4, 4, -7, MAT.door);
      t.line([[3, 42, 3], [3, 47, 3]], INK, 1); t.g.fillStyle = '#ff4a3d'; const [lx, ly] = t.P(3, 47, 3); t.g.beginPath(); t.g.arc(lx, ly, 0.9, 0, Math.PI * 2); t.g.fill();
    }
  }
}

// ------------------------------------------------------------------ capitals
function keep(t, age, col) {
  if (age === 0) {        // stone castle: curtain wall, central keep, round towers with coloured roofs
    t.shadow(-18, -9, 36, 18);
    t.box(-16, -8, 32, 16, 0, 10, MAT.stone);
    for (let y = 2.5; y < 10; y += 2.5) t.line([[-16, y, -8], [16, y, -8]], rgba(INK, 0.18), 0.5);
    t.merlons(-16, -8, 32, 16, 10, MAT.stone, 2.4, 2.1);
    t.cyl(16, 8, 4.2, 0, 15, MAT.stone); t.cone(16, 8, 5, 15, 9, col.base);
    t.cyl(-16, 8, 4.2, 0, 15, MAT.stone); t.cone(-16, 8, 5, 15, 9, col.base);
    t.box(-7, -2, 14, 9, 10, 15, shade(MAT.stone, 0.05));
    t.merlons(-7, -2, 14, 9, 25, shade(MAT.stone, 0.05), 2.2, 1.8);
    t.win(-1.5, 15, 3, 4.5, -2, '#3b3140'); t.winS(7, 1, 15, 2.4, 4, '#3b3140');
    t.flag(0, 27.2, 2.5, 10, col.base, 1.2);
    t.arch(-4, 0, 8, 8.5, -8, '#3b3140');
    for (let x = -3; x <= 3; x += 1.5) t.line([[x, 0.2, -8], [x, 6.5, -8]], MAT.metal, 0.6);
    t.banner(-12.5, 3, -8, 4, 5.5, col.base); t.banner(8.5, 3, -8, 4, 5.5, col.base);
    t.cyl(16, -8, 4.6, 0, 16, MAT.stone); t.cone(16, -8, 5.4, 16, 10, col.base);
    t.cyl(-16, -8, 4.6, 0, 16, MAT.stone); t.cone(-16, -8, 5.4, 16, 10, col.base);
    t.win(-17, 8, 2, 3.4, -12.5, '#3b3140'); t.win(15, 8, 2, 3.4, -12.5, '#3b3140');
  } else if (age === 1) { // palace inside a bastioned wall, with a cupola
    t.shadow(-19, -10, 38, 20);
    t.box(-17, -9, 34, 18, 0, 6, MAT.stoneDark, { topCol: '#8fc46a' });
    for (const [x, z] of [[-19, -11], [13, -11]]) { t.box(x, z, 6, 6, 0, 7, MAT.stoneDark); t.box(x + 2, z + 2, 2, 1, 7, 1.4, MAT.metalDark, { lw: 0.8 }); }
    t.box(-12, -3, 24, 10, 6, 13, MAT.whitewash);
    for (const x of [-10, -6, 3, 7]) { t.win(x, 8.2, 2.6, 3.6, -3, MAT.glass, { cross: true, frame: MAT.stone }); t.win(x, 13.6, 2.6, 3.4, -3, MAT.glass, { cross: true, frame: MAT.stone }); }
    t.arch(-2, 6, 4, 6.5, -3, col.dark);
    t.winS(12, -1, 13.6, 2.6, 3.4); t.winS(12, 3, 13.6, 2.6, 3.4);
    const s = t.roofX(-12, -3, 24, 10, 19, 6, col.base, MAT.whitewash); t.texture(s, 3, shade(col.base, -0.3));
    t.box(-3, 0, 6, 5, 23, 4, MAT.whitewash, { lw: 1.1 });
    t.dome(0, 2.5, 3.4, 27, col.base);
    t.flag(0, 30.4, 2.5, 7, col.base);
    t.face([[-3, 0, -9], [3, 0, -9], [3, 6, -9], [-3, 6, -9]], shade(MAT.stoneDark, -0.15));
    t.arch(-2.2, 0, 4.4, 5, -9.01, '#3b3140');
  } else if (age === 2) { // brick town hall with a clock tower
    t.shadow(-17, -8, 34, 16);
    t.box(-16, -7, 32, 14, 0, 14, MAT.brick);
    for (let y = 2; y < 14; y += 2) t.line([[-16, y, -7], [16, y, -7]], rgba(INK, 0.2), 0.5);
    t.line([[-16, 7, -7], [16, 7, -7]], MAT.stone, 1.3);
    for (const x of [-14, -10, -6, 4, 8, 12]) { t.arch(x, 1.6, 2.4, 4.4, -7, MAT.lit); t.arch(x, 8.6, 2.4, 4, -7, MAT.lit); }
    const s = t.roofX(-16, -7, 32, 14, 14, 6, MAT.slate, MAT.brick); t.texture(s, 3, shade(MAT.slate, -0.3));
    t.box(-5, -9, 10, 3, 0, 10, MAT.stone);
    for (const x of [-4.4, -1.6, 1.2, 3.8]) t.box(x, -10.6, 0.8, 0.8, 0, 9.6, '#ffffff', { lw: 0.8 });
    t.face([[-5.6, 10, -9.6], [5.6, 10, -9.6], [0, 14, -9.6]], MAT.stone);
    t.box(-4, -2, 8, 7, 14, 16, MAT.stone);
    const [cx, cy] = t.P(0, 25, -2); const g = t.g;
    g.beginPath(); g.arc(cx, cy, 2.8, 0, Math.PI * 2); g.fillStyle = '#fffbe9'; g.fill(); g.lineWidth = 1.1; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy - 2); g.moveTo(cx, cy); g.lineTo(cx + 1.5, cy + 0.5); g.lineWidth = 0.8; g.stroke();
    t.win(-1.4, 17, 2.8, 3.4, -2, MAT.lit);
    t.pyramid(-4, -2, 8, 7, 30, 7, col.base, 0.8);
    t.flag(0, 37, 1.5, 7, col.base);
  } else {                // white capitol with a coloured dome and a colonnade
    t.shadow(-19, -9, 38, 18);
    t.box(-19, -6, 13, 12, 0, 11, MAT.concrete); t.box(6, -6, 13, 12, 0, 11, MAT.concrete);
    for (const x0 of [-18, 7]) for (let k = 0; k < 4; k++) { t.win(x0 + k * 3, 2, 1.8, 3.4, -6, MAT.glass); t.win(x0 + k * 3, 6.4, 1.8, 3, -6, MAT.glass); }
    t.box(-19.3, -6.3, 13.6, 12.6, 11, 1, MAT.concreteDark, { lw: 0.9 }); t.box(5.7, -6.3, 13.6, 12.6, 11, 1, MAT.concreteDark, { lw: 0.9 });
    t.box(-7, -7, 14, 13, 0, 14, MAT.whitewash);
    t.cyl(0, 0, 6, 14, 5, MAT.whitewash);
    t.dome(0, 0, 6, 19, col.base);
    t.cyl(0, 0, 1.4, 24.6, 2.4, MAT.whitewash);
    t.flag(0, 27, 0, 7, col.base);
    t.box(-8, -10, 16, 3, 0, 1.2, MAT.concreteDark, { lw: 0.9 });
    for (let k = 0; k < 6; k++) t.cyl(-6.5 + k * 2.6, -8.6, 0.7, 1.2, 9.6, '#ffffff', false);
    t.face([[-8, 10.8, -10], [8, 10.8, -10], [8, 12.8, -10], [-8, 12.8, -10]], MAT.whitewash, 1);
    t.face([[-8, 12.8, -10], [8, 12.8, -10], [0, 16, -10]], MAT.whitewash, 1);
    t.banner(-3, 2, -7.01, 6, 1.4, col.base);
  }
}

// ------------------------------------------------------------------ military
function barracks(t, age, col) {
  if (age === 0) {        // timber hall, palisade, practice dummy and a spear rack
    t.shadow(-14, -8, 28, 16);
    t.ground(-14, -10, 28, 4, MAT.dirt, 0);
    t.box(-13, -5, 22, 11, 0, 9, MAT.log);
    for (let y = 1.5; y < 9; y += 1.5) t.line([[-13, y, -5], [9, y, -5]], shade(MAT.log, -0.3), 0.6);
    t.win(-3, 0, 6, 6.4, -5, MAT.door); t.line([[0, 0, -5], [0, 6.4, -5]], INK, 0.7);
    const s = t.roofX(-13, -5, 22, 11, 9, 7, col.base, MAT.log); t.texture(s, 4, shade(col.base, -0.32), 'shingle');
    t.banner(-10, 3, -5.01, 3.4, 5, col.light); t.banner(5, 3, -5.01, 3.4, 5, col.light);
    for (let x = 1; x <= 13; x += 2.4) t.stick([x, 0, -9], [x, 4.2, -9], MAT.wood, 1.1);
    t.stick([0.5, 3, -9], [13.5, 3, -9], MAT.wood, 0.9); t.stick([0.5, 1.4, -9], [13.5, 1.4, -9], MAT.wood, 0.9);
    t.line([[-12, 0, -8], [-12, 7, -8]], MAT.woodDark, 1.4); t.line([[-14, 5, -8], [-10, 5, -8]], MAT.woodDark, 1.4);
    t.g.beginPath(); const [hx, hy] = t.P(-12, 8, -8); t.g.arc(hx, hy, 1.4, 0, Math.PI * 2); t.g.fillStyle = MAT.straw; t.g.fill(); t.g.lineWidth = 0.9; t.g.strokeStyle = INK; t.g.stroke();
    for (const x of [-6, -4.5, -3]) t.line([[x, 0, -8.5], [x + 0.6, 9, -8.5]], MAT.woodDark, 0.9);
    t.flag(10, 9, -4, 9, col.base);
  } else if (age === 1) { // stone barracks with a drill yard and stacked muskets
    t.shadow(-15, -9, 30, 17);
    t.ground(-15, -11, 30, 5, MAT.sand, 0);
    t.box(-14, -6, 26, 12, 0, 11, MAT.stone);
    for (let k = 0; k < 6; k++) t.win(-12.5 + k * 4.2, 3.4, 2.2, 3.8, -6, MAT.glass, { cross: true, frame: MAT.whitewash });
    t.arch(-1.6, 0, 3.2, 6, -6, col.dark);
    const s = t.roofX(-14, -6, 26, 12, 11, 6, col.base, MAT.stone); t.texture(s, 3, shade(col.base, -0.3));
    for (const x of [-9, 4]) { const [px, py] = t.P(x, 0, -9); const g = t.g; g.lineWidth = 0.9; g.strokeStyle = INK; g.beginPath(); g.moveTo(px - 2, py); g.lineTo(px, py - 6); g.lineTo(px + 2, py); g.moveTo(px, py); g.lineTo(px, py - 6.5); g.stroke(); }
    t.cyl(13.5, -8, 1.6, 0, 1.6, MAT.woodDark); t.face([[13.5, 2.6, -8], [18, 3.6, -8], [18, 4.6, -8], [13.5, 3.6, -8]], MAT.metalDark, 1);
    t.flag(12, 11, 6, 10, col.base);
  } else if (age === 2) { // brick barracks behind sandbags
    t.shadow(-15, -9, 30, 17);
    t.box(-14, -6, 26, 12, 0, 13, MAT.brick);
    for (let y = 2; y < 13; y += 2) t.line([[-14, y, -6], [12, y, -6]], rgba(INK, 0.2), 0.5);
    for (let k = 0; k < 5; k++) t.arch(-12.5 + k * 5.2, 3, 2.6, 5.4, -6, MAT.lit);
    const s = t.roofX(-14, -6, 26, 12, 13, 5, MAT.slate, MAT.brick); t.texture(s, 3, shade(MAT.slate, -0.3));
    t.line([[-14.5, 13.2, -6.6], [12.5, 13.2, -6.6]], col.base, 2);
    for (let k = 0; k < 6; k++) { t.cyl(-12 + k * 2.6, -9.5, 1.3, 0, 1.6, MAT.sand); t.cyl(-10.7 + k * 2.6, -9.5, 1.3, 1.6, 1.6, MAT.sand); }
    t.flag(12, 13, 5, 10, col.base);
  } else {                // army base: curved hut, radio mast, fence
    t.shadow(-15, -9, 30, 17);
    t.ground(-15, -10, 30, 19, '#9aa28a', 0);
    const g = t.g, front = [], back = [];
    for (let k = 0; k <= 12; k++) { const a = Math.PI * k / 12, x = -Math.cos(a) * 8, y = Math.sin(a) * 8; front.push(t.P(x - 4, y, -6)); back.push(t.P(x - 4, y, 8)); }
    t.shaded(hull(front.concat(back)), MAT.olive);
    for (let k = 1; k < 6; k++) { const z = -6 + k * 2.4; const arc = []; for (let j = 0; j <= 12; j++) { const a = Math.PI * j / 12; arc.push(t.P(-Math.cos(a) * 8 - 4, Math.sin(a) * 8, z)); } g.beginPath(); arc.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = 0.6; g.strokeStyle = rgba(INK, 0.4); g.stroke(); }
    t.shape2d(front, shade(MAT.olive, 0.1), 1.4);
    t.win(-6.2, 0, 4.4, 5.2, -6, MAT.metalDark); t.win(-11, 2.6, 2, 2, -6, MAT.lit); t.win(1, 2.6, 2, 2, -6, MAT.lit);
    t.banner(-5.4, 6, -6.01, 2.8, 1.4, col.base);
    t.box(7, -4, 7, 7, 0, 6, MAT.concrete); t.box(6.6, -4.4, 7.8, 7.8, 6, 0.8, col.base, { lw: 0.9 });
    t.line([[11, 6.8, 0], [11, 22, 0]], INK, 1); for (let y = 9; y < 22; y += 3) t.line([[10, y, 0], [12, y + 1.5, 0]], INK, 0.6);
    t.g.fillStyle = '#ff4a3d'; const [lx, ly] = t.P(11, 22, 0); g.beginPath(); g.arc(lx, ly, 0.9, 0, Math.PI * 2); g.fill();
    for (let x = -14; x <= 14; x += 3.5) t.line([[x, 0, -9.5], [x, 3.6, -9.5]], MAT.metalDark, 0.9);
    t.line([[-14, 3, -9.5], [14, 3, -9.5]], MAT.metal, 0.7); t.line([[-14, 1.5, -9.5], [14, 1.5, -9.5]], MAT.metal, 0.7);
    t.flag(-14, 0, 6, 15, col.base);
  }
}

function tower(t, age, col) {
  if (age === 0) {        // round watchtower with battlements
    t.shadow(-7, -7, 14, 14);
    t.cyl(0, 0, 6, 0, 22, MAT.stone);
    for (let y = 3; y < 22; y += 3) { const g = t.g, p = t.ring(0, 0, 6, y, 28).slice(0, 15); g.beginPath(); p.forEach(([x, yy], i) => (i ? g.lineTo(x, yy) : g.moveTo(x, yy))); g.lineWidth = 0.5; g.strokeStyle = rgba(INK, 0.25); g.stroke(); }
    const ring = []; for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2; ring.push([Math.cos(a) * 5, Math.sin(a) * 5]); }
    ring.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    for (const [x, z] of ring) t.box(x - 1.1, z - 1.1, 2.2, 2.2, 22, 2.6, MAT.stone, { lw: 0.9 });
    t.arch(-1.6, 0, 3.2, 5.6, -6, MAT.door);
    t.win(-0.8, 13, 1.6, 3.6, -6, '#3b3140');
    t.flag(0, 24.6, 0, 8, col.base);
  } else if (age === 1) { // low star bastion with cannon
    t.shadow(-11, -10, 22, 20);
    t.face([[-10, 0, 0], [0, 0, -10], [10, 0, 0], [0, 0, 10]], MAT.stoneDark, 1.2);
    const top = 7;
    t.face([[0, 0, -10], [10, 0, 0], [8, top, 0], [0, top, -8]], shade(MAT.stone, -0.18));
    t.face([[-10, 0, 0], [0, 0, -10], [0, top, -8], [-8, top, 0]], MAT.stone);
    t.face([[-8, top, 0], [0, top, -8], [8, top, 0], [0, top, 8]], '#8fc46a');
    t.cyl(0, 0, 3.6, top, 7, MAT.stone); t.cone(0, 0, 4.4, top + 7, 5, col.base);
    for (const [x, z, dx] of [[-4, -4, -1], [4, -4, 1]]) { t.cyl(x, z, 1, top, 1, MAT.woodDark, true); const [a, b] = t.P(x, top + 1.4, z); const g = t.g; g.beginPath(); g.moveTo(a, b); g.lineTo(a + dx * 5, b + 2.5); g.lineWidth = 2.2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 1.2; g.strokeStyle = MAT.metalDark; g.stroke(); }
    t.flag(0, top + 12, 0, 6, col.base);
  } else if (age === 2) { // concrete blockhouse behind sandbags
    t.shadow(-10, -8, 20, 16);
    t.box(-9, -7, 18, 14, 0, 10, MAT.concreteDark);
    t.win(-7, 5, 14, 1.6, -7, '#2c2433');
    t.box(-3.5, -3, 7, 6, 10, 5, MAT.concrete);
    t.win(-2.6, 12, 5.2, 1.2, -3, '#2c2433');
    for (let k = 0; k < 7; k++) t.cyl(-8.5 + k * 2.8, -9, 1.4, 0, 1.6, MAT.sand);
    for (let k = 0; k < 6; k++) t.cyl(-7.1 + k * 2.8, -9, 1.4, 1.6, 1.6, MAT.sand);
    t.flag(7, 10, 5, 8, col.base);
  } else {                // bunker with a gun turret and radar
    t.shadow(-11, -9, 22, 18);
    t.face([[-11, 0, -8], [11, 0, -8], [9, 6, -6], [-9, 6, -6]], MAT.concreteDark);
    t.face([[11, 0, -8], [11, 0, 8], [9, 6, 6], [9, 6, -6]], shade(MAT.concreteDark, -0.2));
    t.face([[-9, 6, -6], [9, 6, -6], [9, 6, 6], [-9, 6, 6]], MAT.concrete);
    t.win(-6, 2.4, 12, 1.3, -7.2, '#2c2433');
    t.cyl(0, 0, 4.4, 6, 3.6, MAT.olive);
    const [a, b] = t.P(0, 8, -2), g = t.g; g.beginPath(); g.moveTo(a, b); g.lineTo(a - 12, b + 3); g.lineWidth = 2.6; g.strokeStyle = INK; g.stroke(); g.lineWidth = 1.4; g.strokeStyle = MAT.metal; g.stroke();
    t.line([[7, 6, 4], [7, 13, 4]], INK, 1);
    const [rx, ry] = t.P(7, 14, 4); g.beginPath(); g.ellipse(rx, ry, 3.6, 1.6, -0.4, 0, Math.PI * 2); g.fillStyle = MAT.concrete; g.fill(); g.lineWidth = 1; g.strokeStyle = INK; g.stroke();
    t.box(-9.4, -6.4, 18.8, 1, 6, 0.6, col.base, { lw: 0.8 });
    t.flag(-8, 6, 5, 8, col.base);
  }
}

// ------------------------------------------------------------------ trade and industry
function market(t, age, col) {
  const stripes = (x, z, w, d, y, rh, n) => {   // a striped awning sloping toward the viewer
    for (let k = 0; k < n; k++) {
      const a = x + w * k / n, b = x + w * (k + 1) / n;
      t.face([[a, y, z], [b, y, z], [b, y + rh, z + d], [a, y + rh, z + d]], k % 2 ? '#ffffff' : col.base, 0.9);
    }
    t.line([[x, y, z], [x + w, y, z]], INK, 1.2);
  };
  if (age <= 1) {         // market square: stalls, crates, barrels and sacks
    t.shadow(-15, -9, 30, 17, 0.7);
    t.ground(-15, -9, 30, 17, age ? '#d8cdb4' : MAT.dirt, 0);
    if (age === 1) {
      t.box(-12, 1, 24, 7, 0, 12, MAT.stone);
      for (let k = 0; k < 4; k++) t.arch(-10.5 + k * 6, 0, 3.6, 7.5, 1, '#5b4b40');
      const s = t.roofX(-12, 1, 24, 7, 12, 5, col.base, MAT.stone); t.texture(s, 3, shade(col.base, -0.3));
    }
    if (age === 0) {
      t.cyl(0, 4, 2.8, 0, 3.4, MAT.stone);
      t.shape2d(t.ring(0, 4, 2, 3.41), '#3f6fae', 0.8);
      t.stick([-2.4, 3.4, 4], [-2.4, 9, 4], MAT.woodDark, 1); t.stick([2.4, 3.4, 4], [2.4, 9, 4], MAT.woodDark, 1);
      t.roofX(-3.4, 2, 6.8, 4, 9, 3, col.base, MAT.wood, 0.8);
    }
    for (const [x, z] of [[-12, -6], [2, -6]]) {
      t.box(x, z, 9, 4, 0, 3.4, MAT.wood, { lw: 1 });
      for (const px of [x, x + 9]) t.line([[px, 3.4, z], [px, 8, z]], MAT.woodDark, 1.1);
      stripes(x - 0.6, z - 1.6, 10.2, 5.6, 8, 2, 5);
      for (let k = 0; k < 3; k++) { const [px, py] = t.P(x + 2 + k * 2.6, 4.2, z + 1.5); t.g.beginPath(); t.g.arc(px, py, 1.1, 0, Math.PI * 2); t.g.fillStyle = ['#e0443e', '#f0a722', '#7cc04a'][k]; t.g.fill(); t.g.lineWidth = 0.7; t.g.strokeStyle = INK; t.g.stroke(); }
    }
    t.crate(12, -7); t.crate(12, -3.5, 2.6); t.barrel(-14, -7.5); t.barrel(-14.5, -3.5);
    const [sx, sy] = t.P(0, 0, -8.5); t.shape2d([[sx - 2, sy], [sx - 1.6, sy - 3], [sx, sy - 3.8], [sx + 1.6, sy - 3], [sx + 2, sy]], MAT.canvas, 0.9);
  } else if (age === 2) { // shop row with awnings and a sign
    t.shadow(-14, -7, 28, 14);
    t.box(-14, -6, 28, 12, 0, 15, MAT.brick);
    for (let y = 2; y < 15; y += 2) t.line([[-14, y, -6], [14, y, -6]], rgba(INK, 0.18), 0.5);
    for (const x of [-12.5, 1.5]) { t.win(x, 0.6, 11, 5.6, -6, MAT.lit, { frame: MAT.woodDark }); t.line([[x + 5.5, 0.6, -6], [x + 5.5, 6.2, -6]], INK, 0.7); }
    for (const x of [-12, -6, 2, 8]) t.win(x, 10, 3, 3.2, -6, MAT.glass, { cross: true, frame: MAT.stone });
    stripes(-13.5, -9.5, 12, 3.4, 6.6, 1.6, 6); stripes(1, -9.5, 12, 3.4, 6.6, 1.6, 6);
    t.box(-6, -6.4, 12, 0.4, 7.6, 2.2, col.dark, { lw: 0.9 });
    const s = t.roofX(-14, -6, 28, 12, 15, 4, MAT.slate, MAT.brick); t.texture(s, 2, shade(MAT.slate, -0.3));
    t.crate(-14, -10.5, 2.4); t.barrel(13.5, -9.5);
  } else {                // shopping centre with a glass front and a coloured sign band
    t.shadow(-16, -9, 32, 18);
    t.ground(-16, -12, 32, 4, '#8a8f98', 0);
    t.box(-15, -7, 30, 14, 0, 12, MAT.concrete);
    t.win(-13, 0, 26, 6.4, -7, MAT.glass); for (let x = -9; x < 13; x += 4) t.line([[x, 0, -7], [x, 6.4, -7]], rgba(INK, 0.5), 0.6);
    t.win(-3, 0, 6, 5, -7.05, MAT.glassDark);
    t.box(-15.4, -7.6, 30.8, 1, 7.4, 3, col.base, { lw: 1 });
    t.box(-8, -1, 6, 5, 12, 2, MAT.metal, { lw: 0.9 }); t.box(4, 0, 4, 4, 12, 1.6, MAT.metal, { lw: 0.9 });
    for (const x of [-12, -6, 6, 12]) { t.line([[x, 0, -11], [x, 6, -11]], MAT.metalDark, 0.9); const [px, py] = t.P(x, 6.4, -11); t.g.beginPath(); t.g.arc(px, py, 0.9, 0, Math.PI * 2); t.g.fillStyle = MAT.lit; t.g.fill(); }
  }
}

function workshop(t, age, col) {
  if (age === 0) {        // smithy: forge glowing through the open front, anvil outside
    t.shadow(-12, -7, 24, 14);
    t.ground(-12, -10, 20, 4, MAT.dirt, 0);
    t.box(-11, -5, 18, 10, 0, 9, MAT.stone);
    t.win(-7, 0, 8, 6.4, -5, '#3a2a24');
    const g = t.g, [fx, fy] = t.P(-3, 1.6, -5), gl = g.createRadialGradient(fx, fy, 0.5, fx, fy, 5);
    gl.addColorStop(0, MAT.flame); gl.addColorStop(0.5, MAT.fire); gl.addColorStop(1, rgba(MAT.fire, 0));
    g.fillStyle = gl; g.beginPath(); g.arc(fx, fy, 5, 0, Math.PI * 2); g.fill();
    t.win(3, 3.6, 2.6, 2.6, -5, MAT.lit, { cross: true });
    const s = t.roofX(-11, -5, 18, 10, 9, 6, col.dark, MAT.stone); t.texture(s, 3, shade(col.dark, -0.35));
    t.box(4, 1, 4, 4, 9, 10, MAT.stoneDark); t.smoke.push(t.P(6, 20, 3));
    t.box(9, -8, 3, 2, 0, 2.4, MAT.woodDark, { lw: 0.9 }); t.box(8.4, -8.2, 4.2, 2.4, 2.4, 1.2, MAT.metalDark, { lw: 0.9 });
    t.line([[12.6, 3, -7], [14.4, 3.2, -7]], MAT.metalDark, 1.2);
    t.banner(-10, 3.5, -5.01, 2.6, 4, col.base);
  } else if (age === 1) { // windmill with coloured sails beside a shed
    t.shadow(-12, -7, 24, 14);
    t.box(3, -4, 9, 8, 0, 6, MAT.plaster); const s = t.roofX(3, -4, 9, 8, 6, 4, col.dark, MAT.plaster); t.texture(s, 2, shade(col.dark, -0.35));
    const base = hull(t.ring(-4, 0, 6, 0).concat(t.ring(-4, 0, 3.8, 20))); t.shaded(base, MAT.whitewash);
    t.cone(-4, 0, 4.6, 20, 6, col.base);
    t.arch(-5.6, 0, 3.2, 5, -6, MAT.door); t.win(-4.8, 10, 1.8, 2.6, -5, MAT.lit);
    const g = t.g, [hx, hy] = t.P(-4, 20, -5);
    for (let k = 0; k < 4; k++) {
      const a = 0.35 + k * Math.PI / 2, ux = Math.cos(a), uy = Math.sin(a), L = 15, W = 3.2;
      g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + ux * L, hy + uy * L); g.lineWidth = 1.4; g.strokeStyle = MAT.woodDark; g.stroke();
      const px = -uy, py = ux;
      t.shape2d([[hx + ux * 4, hy + uy * 4], [hx + ux * L, hy + uy * L], [hx + ux * L + px * W, hy + uy * L + py * W], [hx + ux * 4 + px * W, hy + uy * 4 + py * W]], k % 2 ? '#ffffff' : col.light, 1);
    }
    g.beginPath(); g.arc(hx, hy, 1.4, 0, Math.PI * 2); g.fillStyle = MAT.woodDark; g.fill(); g.lineWidth = 0.9; g.strokeStyle = INK; g.stroke();
    t.crate(9, -7, 2.6); t.crate(12, -7, 2.6);
  } else if (age === 2) { // factory with a saw-tooth roof and smokestacks
    t.shadow(-15, -8, 30, 16);
    t.box(-14, -6, 26, 12, 0, 11, MAT.brick);
    for (let y = 2; y < 11; y += 2) t.line([[-14, y, -6], [12, y, -6]], rgba(INK, 0.2), 0.5);
    for (let k = 0; k < 5; k++) t.arch(-12.6 + k * 5, 2, 3, 5.6, -6, MAT.lit);
    for (let k = 0; k < 4; k++) {
      const x = -14 + k * 6.5;
      t.face([[x, 11, -6], [x + 6.5, 11, -6], [x + 6.5, 11, 6], [x, 11, 6]], MAT.slate, 1);
      t.face([[x, 11, -6], [x, 16, -6], [x, 16, 6], [x, 11, 6]], MAT.glassDark, 1);
      t.face([[x, 16, -6], [x + 6.5, 11, -6], [x + 6.5, 11, 6], [x, 16, 6]], shade(MAT.slate, 0.1), 1);
    }
    t.line([[-14.4, 11, -6.4], [12.4, 11, -6.4]], col.base, 2.2);
    t.cyl(8, 3, 1.8, 11, 16, MAT.brickDark); t.smoke.push(t.P(8, 28, 3));
    t.cyl(3, 4, 1.6, 11, 12, MAT.brickDark); t.smoke.push(t.P(3, 24, 4));
    t.cyl(14, -4, 2.6, 0, 7, MAT.metal);
  } else {                // modern plant: glass band, silos and pipes
    t.shadow(-16, -9, 32, 18);
    t.cyl(-12, 4, 3.4, 0, 14, MAT.concrete); t.dome(-12, 4, 3.4, 14, MAT.concreteDark);
    t.cyl(-5, 5, 3.4, 0, 14, MAT.concrete); t.dome(-5, 5, 3.4, 14, MAT.concreteDark);
    t.box(-4, -7, 18, 12, 0, 10, MAT.concrete);
    t.win(-2.5, 4, 15, 3.6, -7, MAT.glass); for (let x = 1; x < 12; x += 3.4) t.line([[x, 4, -7], [x, 7.6, -7]], rgba(INK, 0.5), 0.6);
    t.win(0, 0, 5, 3.4, -7, MAT.metalDark);
    t.box(-4.4, -7.4, 18.8, 1, 10, 1.2, col.base, { lw: 0.9 });
    t.line([[-9, 9, 4], [-4, 9, 1]], MAT.metalDark, 1.8);
    t.cyl(10, 2, 1.4, 10, 9, '#ffffff'); t.line([[8.6, 16, 2], [11.4, 16, 2]], '#e0443e', 1.4); t.smoke.push(t.P(10, 20, 2));
    t.box(-15, -9, 4, 3, 0, 3, MAT.metal, { lw: 0.9 });
  }
}

// ------------------------------------------------------------------ airfields
// a strip in front for the planes, a hangar behind it and a windsock
function airfield(t, age, col) {
  const strip = [MAT.dirt, '#c7ab78', '#a9a59c', '#7c828a'][age], roof = [MAT.straw, col.dark, col.base, col.base][age], wall = [MAT.woodDark, MAT.wood, MAT.metal, MAT.concrete][age];
  t.ground(-28, -30, 56, 17, strip); for (let i = 0; i < 6; i++) t.ground(-24 + i * 8.4, -22.2, 4.8, 1.3, '#fff6e0', 0);
  t.shadow(-17, -8, 27, 16);
  if (age < 2) { t.box(-16, -7, 24, 14, 0, 9, wall); t.win(-12, 0, 16, 7.4, -7, '#33261f'); const s = t.roofX(-16, -7, 24, 14, 9, 7, roof, wall); t.texture(s, 3, shade(roof, -0.3), age ? 'tile' : 'thatch'); }
  else {
    const N = age === 2 ? 10 : 4, H = age === 2 ? 15 : 13, arc = z => Array.from({ length: N + 1 }, (_, i) => { const a = Math.PI * i / N; return [-3 - Math.cos(a) * 14, Math.sin(a) * H, z]; }), f = arc(-8), b = arc(8);
    for (let i = N - 1; i >= 0; i--) t.face([f[i], f[i + 1], b[i + 1], b[i]], shade(roof, 0.22 - 0.5 * i / N), age === 2 ? 0.7 : 1.1);
    t.face(f, age === 2 ? '#efe3c4' : MAT.concrete); t.face(f.map(([x, y]) => [-3 + (x + 3) * 0.84, y * 0.84, -8]), '#2c2733', 1);
    if (age === 2) { for (const x of [15, 20]) for (const z of [-3, 3]) t.stick([x, 0, z], [x, 11, z], MAT.wood, 1.2); t.box(13.6, -4, 8, 8, 11, 6, '#efe3c4'); t.win(15, 12.6, 5.2, 3, -4, MAT.lit); t.pyramid(13.6, -4, 8, 8, 17, 4, col.dark); }
    else { t.cyl(17, 0, 2.8, 0, 17, MAT.concreteDark); t.cyl(17, 0, 5, 17, 4.6, MAT.glassDark); t.cyl(17, 0, 5.4, 21.6, 1.6, col.base); t.stick([17, 23, 0], [17, 29, 0], MAT.metalDark, 0.8); }
  }
  t.stick([25, 0, -6], [25, 15, -6], MAT.wood, 1.2); for (let i = 0; i < 3; i++) t.stick([25.6 + i * 2.6, 14 - i * 0.7, -6], [28 + i * 2.6, 13.4 - i * 0.7, -6], i & 1 ? '#fff6e0' : '#ea6a35', 3.4 - i * 0.6);
}

// ------------------------------------------------------------------ harbours
function harbour(t, age, col) {
  if (age === 0) {        // timber boathouse under thatch with a prow in the door, nets drying on poles
    t.shadow(-14, -8, 28, 16);
    t.ground(-15, -11, 30, 5, MAT.sand, 0);
    t.box(-13, -5, 16, 11, 0, 7, MAT.log);
    for (let y = 1.4; y < 7; y += 1.4) t.line([[-13, y, -5], [3, y, -5]], shade(MAT.log, -0.3), 0.6);
    t.win(-9.5, 0, 8, 5.8, -5, '#3a2a24');
    t.face([[-8.9, 4.4, -5.2], [-5.5, 0.4, -5.2], [-2.1, 4.4, -5.2], [-5.5, 3.2, -5.2]], MAT.wood, 0.9);
    t.stick([-5.5, 3.6, -5.3], [-5.5, 6.6, -5.6], MAT.wood, 1);
    const s = t.roofX(-13, -5, 16, 11, 7, 7, MAT.straw, MAT.log); t.texture(s, 4, shade(MAT.straw, -0.3), 'thatch');
    t.barrel(8.5, 3); t.crate(10.6, 1.2, 2.6);
    for (const x of [6, 13.5]) t.stick([x, 0, -6], [x, 8.4, -6], MAT.wood, 1.1);
    t.stick([5.4, 8, -6], [14.1, 8, -6], MAT.wood, 0.9);
    t.face([[6.4, 7.8, -6], [13.1, 7.8, -6], [12.6, 2.6, -6], [9.7, 1.8, -6], [6.9, 2.6, -6]], rgba('#d9c9a0', 0.55), 0.7);
    for (let x = 7.4; x < 13; x += 1.3) t.line([[x, 7.8, -6], [x - 0.2, 2.2, -6]], rgba(INK, 0.4), 0.45);
    for (const y of [3.6, 5.2, 6.6]) t.line([[6.6, y, -6], [12.9, y, -6]], rgba(INK, 0.4), 0.45);
    t.stick([-14.4, 0, -7.6], [-12.6, 9, -5.4], MAT.woodDark, 0.8); t.stick([-13.2, 0, -7.6], [-11.6, 9, -5.4], MAT.woodDark, 0.8);
    t.flag(3.6, 7, -5, 8, col.base);
  } else if (age === 1) { // stone warehouse with a hoist, and a timber crane swinging a crate
    t.shadow(-15, -8, 30, 16);
    t.ground(-15, -11, 30, 5, '#c2b9a5', 0);
    t.box(-14, -5, 17, 11, 0, 11, MAT.stone);
    t.arch(-9, 0, 5, 6.4, -5, MAT.door);
    t.win(-7.9, 7.6, 2.8, 2.8, -5, MAT.woodDark);
    t.stick([-6.5, 10.8, -5], [-6.5, 10.8, -7.8], MAT.woodDark, 0.9); t.line([[-6.5, 10.6, -7.6], [-6.5, 7, -7.6]], INK, 0.5);
    for (const x of [-12.8, -1.2]) t.win(x, 4, 2, 2.8, -5, MAT.glass, { cross: true, frame: MAT.whitewash });
    const s = t.roofX(-14, -5, 17, 11, 11, 6, col.base, MAT.stone); t.texture(s, 3, shade(col.base, -0.3));
    t.barrel(5.2, 4); t.barrel(8.4, 5);
    t.box(6, -2.5, 3, 3, 0, 1.6, MAT.stoneDark);
    t.stick([7.5, 1.6, -1], [7.5, 15.5, -1], MAT.wood, 1.6);
    t.stick([7.5, 9, -1], [12.4, 15.6, -3], MAT.wood, 1);
    t.stick([7.5, 14.6, -1], [16, 17.4, -4.2], MAT.wood, 1.3);
    t.line([[15.7, 17.2, -4.2], [15.7, 7.8, -4.2]], INK, 0.6);
    t.box(14.3, -5.6, 2.8, 2.8, 5, 2.8, MAT.wood, { lw: 1 });
    t.crate(1, -9.6, 2.8); t.barrel(5.4, -8.6);
    t.flag(3.2, 11, -5, 7, col.base);
  } else if (age === 2) { // brick dock office, crates on the quay and an iron lattice crane
    t.shadow(-15, -8, 30, 16);
    t.ground(-15, -11, 30, 5, '#a8a090', 0);
    t.box(-14, -5, 14, 10, 0, 12, MAT.brick);
    for (let y = 2; y < 12; y += 2) t.line([[-14, y, -5], [0, y, -5]], rgba(INK, 0.2), 0.5);
    for (const x of [-12.4, -8.2, -4]) { t.arch(x, 1.6, 2.6, 4.4, -5, MAT.lit); t.win(x, 7.8, 2.6, 2.4, -5, MAT.glass); }
    const s = t.roofX(-14, -5, 14, 10, 12, 4, MAT.slate, MAT.brick); t.texture(s, 2, shade(MAT.slate, -0.3));
    t.line([[-14.4, 12.2, -5.4], [0.4, 12.2, -5.4]], col.base, 2);
    t.chimney(-11, 0, 14, 4);
    t.box(5, -1.5, 4, 4, 0, 1.4, MAT.stoneDark);
    t.stick([5.6, 1.4, 1.8], [6.6, 16, 0.6], MAT.metalDark, 0.9); t.stick([8.4, 1.4, 1.8], [7.4, 16, 0.6], MAT.metalDark, 0.9);
    t.stick([5.6, 1.4, -1.2], [6.6, 16, 0.2], MAT.metalDark, 0.9); t.stick([8.4, 1.4, -1.2], [7.4, 16, 0.2], MAT.metalDark, 0.9);
    for (let y = 2.6; y < 15; y += 2.6) t.line([[5.8 + y * 0.06, y, -1], [8.2 - y * 0.06, y + 2.6, -1]], MAT.metalDark, 0.6);
    t.box(5.4, -1.8, 3.8, 3.8, 15.6, 3, col.base, { lw: 1 }); t.win(6, 16.4, 2.4, 1.4, -1.8, MAT.glass);
    t.stick([9.2, 17.6, 0], [17.6, 16, -4.4], MAT.metalDark, 1); t.stick([9.2, 18.6, 0], [17.6, 16, -4.4], MAT.metalDark, 0.6);
    t.line([[17.2, 16, -4.4], [17.2, 8.4, -4.4]], INK, 0.6); t.box(15.8, -5.8, 2.8, 2.8, 5.6, 2.8, MAT.wood, { lw: 1 });
    t.crate(9.6, -9.4, 3); t.crate(12.8, -9.4, 3); t.crate(11.2, -9.6, 2.6, MAT.woodDark);
    t.flag(-0.4, 12, -5, 7, col.base);
  } else {                // container terminal: a concrete office, stacked containers and a gantry crane
    t.shadow(-16, -9, 32, 18);
    t.ground(-16, -11, 32, 20, '#c9ced6', 0);
    t.box(-15, -4, 10, 9, 0, 9, MAT.concrete);
    t.win(-14.2, 4.6, 8.4, 3, -4, MAT.glass); for (let x = -11.4; x < -6; x += 2.8) t.line([[x, 4.6, -4], [x, 7.6, -4]], rgba(INK, 0.5), 0.6);
    t.win(-12, 0, 3, 3.8, -4, MAT.metalDark);
    t.box(-15.4, -4.4, 10.8, 9.8, 9, 0.9, col.base, { lw: 0.9 });
    const box = (x, z, y, c) => { t.box(x, z, 7, 3, y, 3, c, { lw: 1 }); for (let k = 1; k < 7; k++) t.line([[x + k, y + 0.3, z], [x + k, y + 2.7, z]], rgba(INK, 0.28), 0.5); };
    t.stick([4, 0, 5], [4, 18, 5], MAT.metalDark, 1.3); t.stick([15, 0, 5], [15, 18, 5], MAT.metalDark, 1.3);
    box(-3, 3, 0, '#9aa3ae'); box(-3, 3, 3, col.dark);
    box(6, 1, 0, '#c9b28a'); box(6, 1, 3, col.base);
    box(-3, -1, 0, col.base); box(6, -3, 0, '#9aa3ae');
    t.stick([4, 0, -6], [4, 18, -6], MAT.metalDark, 1.3); t.stick([15, 0, -6], [15, 18, -6], MAT.metalDark, 1.3);
    t.box(3.4, -6.6, 12.2, 12.4, 18, 1.4, col.base, { lw: 1 });
    t.box(8.4, -6.2, 3, 3, 15.6, 2.4, MAT.concrete, { lw: 0.9 }); t.win(8.8, 16.4, 2.2, 1.2, -6.2, MAT.glass);
    t.line([[9.9, 15.6, -4.7], [9.9, 9, -4.7]], INK, 0.6);
    t.flag(-15, 9.9, 4, 6, col.base);
  }
}

// ------------------------------------------------------------------ farms and lumber mills
function farm(t, age, col) {
  const field = (x, z, w, d, crop, soil) => {   // a ploughed field in rows of crop
    t.ground(x, z, w, d, soil, 1);
    for (let k = 0.8; k < d; k += 1.6) t.line([[x + 0.4, 0, z + k], [x + w - 0.4, 0, z + k]], crop, 1.1);
  };
  t.shadow(-16, -10, 32, 19, 0.7);
  if (age <= 1) {
    field(-16, -10, 13, 8, '#d9b53f', MAT.dirt); field(-16, -1, 13, 9, '#7cae46', '#a58a5c');
    if (age === 0) {      // thatched barn, a haystack and a fence
      t.box(-1, -5, 13, 10, 0, 7, MAT.log);
      for (let y = 1.4; y < 7; y += 1.4) t.line([[-1, y, -5], [12, y, -5]], shade(MAT.log, -0.3), 0.5);
      t.win(3.5, 0, 4, 5.4, -5, MAT.door);
      const r = t.roofX(-1, -5, 13, 10, 7, 7, MAT.straw, MAT.log); t.texture(r, 3, shade(MAT.straw, -0.25));
      t.cone(13.5, -7.5, 2.4, 0, 5, MAT.straw);
    } else {              // stone barn with a coloured roof and a small windmill
      t.box(-1, -5, 13, 10, 0, 9, MAT.stone);
      t.arch(3.4, 0, 4.4, 6.4, -5, MAT.door);
      const r = t.roofX(-1, -5, 13, 10, 9, 6, col.base, MAT.stone); t.texture(r, 3, shade(col.base, -0.3));
      t.cyl(14, 4, 2.2, 0, 11, MAT.whitewash); t.cone(14, 4, 2.6, 11, 3.6, col.dark);
      const [hx, hy] = t.P(14, 11.5, 1.6);
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; t.shape2d([[hx, hy], [hx + Math.cos(a) * 7, hy + Math.sin(a) * 7], [hx + Math.cos(a + 0.35) * 7, hy + Math.sin(a + 0.35) * 7]], MAT.canvas, 0.8); }
    }
    for (let x = -1; x <= 13; x += 3.5) t.stick([x, 0, -8.5], [x, 2.6, -8.5], MAT.woodDark, 0.7);
    t.line([[-1, 2, -8.5], [13, 2, -8.5]], MAT.woodDark, 0.8);
  } else {
    field(-16, -10, 13, 8, '#e1c24a', age === 2 ? '#9e8458' : '#8d7a5a'); field(-16, -1, 13, 9, '#5f9e3c', '#8d7a5a');
    if (age === 2) {      // red timber barn and a grain silo
      t.box(-1, -5, 12, 10, 0, 9, '#b0453a');
      for (let x = 0.5; x < 11; x += 1.5) t.line([[x, 0, -5], [x, 9, -5]], rgba(INK, 0.25), 0.5);
      t.win(3, 0, 5, 6, -5, '#ffffff', { cross: true });
      t.roofZ(-1, -5, 12, 10, 9, 6, MAT.slate, '#b0453a');
      t.cyl(14, 1, 3, 0, 15, MAT.metal); t.dome(14, 1, 3, 15, MAT.metalDark);
      t.line([[11.1, 15, -1], [11.1, 15, 1]], INK, 0.6);
    } else {              // steel shed, twin silos and a tractor
      t.box(-1, -5, 12, 10, 0, 8, MAT.concreteDark);
      for (let x = 0; x < 11; x += 1.2) t.line([[x, 0, -5], [x, 8, -5]], rgba(INK, 0.22), 0.5);
      t.win(2, 0, 7, 6, -5, MAT.metalDark);
      t.roofX(-1, -5, 12, 10, 8, 3, col.base, MAT.concreteDark);
      for (const [x, z] of [[13.5, 3], [13.5, -2.6]]) { t.cyl(x, z, 2.6, 0, 16, MAT.metal); t.cone(x, z, 2.6, 16, 2.4, MAT.metalDark); }
      t.box(-12, -12.5, 4, 3, 0, 2.6, col.base, { lw: 0.9 }); t.box(-11.4, -12.2, 2.4, 2.4, 2.6, 2.4, MAT.glass, { lw: 0.8 });
    }
  }
  t.flag(10.5, age >= 2 ? 9 : 7, -5, 6, col.base);
}

function lumber(t, age, col) {
  const logs = (x, z, n, w = 10) => {   // a pile of logs, ends toward the viewer
    for (let k = 0; k < n; k++) for (let j = 0; j < n - k; j++) t.logEnd(x + j * 2.3 + k * 1.15, 1.1 + k * 2, z, 1.15);
    t.stick([x - 1, 1.1, z + w * 0.05], [x - 1, 1.1, z + w], MAT.log, 0.1);
  };
  t.shadow(-15, -9, 30, 17, 0.75);
  t.ground(-15, -9, 30, 17, age >= 2 ? '#b8a990' : '#b59a6a', 0);
  for (let k = 0; k < 7; k++) { const x = -13 + (k * 37 % 26), z = -8 + (k * 19 % 15); t.line([[x, 0, z], [x + 1.2, 0, z + 0.3]], '#e6cf98', 0.9); }   // sawdust
  if (age === 0) {        // open saw shed on posts, a sawpit and stumps
    for (const [x, z] of [[-10, -4], [2, -4], [-10, 5], [2, 5]]) t.stick([x, 0, z], [x, 8, z], MAT.woodDark, 1.2);
    const r = t.roofX(-11, -5, 14, 11, 8, 4.5, MAT.straw, MAT.wood); t.texture(r, 2, shade(MAT.straw, -0.25));
    t.box(-8, -1, 9, 2, 1.6, 1.4, MAT.log, { lw: 0.9 }); t.line([[-3.5, 1, -1.5], [-3.5, 7, -1.5]], MAT.metal, 0.8);
    for (const [x, z] of [[-13, -7], [-12, 7]]) t.cyl(x, z, 1.4, 0, 1.2, MAT.log);
    t.box(-14.6, -7.4, 0.5, 0.5, 1.2, 2.2, MAT.metalDark, { lw: 0.6 });
  } else if (age === 1) { // water-wheel sawmill in timber and stone
    t.box(-11, -5, 14, 10, 0, 4, MAT.stone); t.box(-11, -5, 14, 10, 4, 6, MAT.wood);
    for (let x = -10; x < 3; x += 1.6) t.line([[x, 4, -5], [x, 10, -5]], shade(MAT.wood, -0.3), 0.5);
    t.win(-6.5, 0, 4, 6, -5, MAT.door);
    const r = t.roofX(-11, -5, 14, 10, 10, 5, col.base, MAT.wood); t.texture(r, 3, shade(col.base, -0.3));
    const [wx, wy] = t.P(-11.4, 4.5, 0);
    t.g.beginPath(); t.g.ellipse(wx, wy, 2.6, 5.4, 0, 0, Math.PI * 2); t.g.fillStyle = MAT.woodDark; t.g.fill(); t.g.lineWidth = 1.2; t.g.strokeStyle = INK; t.g.stroke();
    t.g.beginPath(); t.g.ellipse(wx, wy, 1.4, 3.6, 0, 0, Math.PI * 2); t.g.fillStyle = MAT.wood; t.g.fill(); t.g.stroke();
  } else if (age === 2) { // brick steam sawmill with a stack
    t.box(-12, -5, 15, 10, 0, 10, MAT.brick);
    for (let y = 2; y < 10; y += 2) t.line([[-12, y, -5], [3, y, -5]], rgba(INK, 0.2), 0.5);
    t.arch(-8.5, 0, 5, 7, -5, MAT.woodDark);
    for (const x of [-11, -2]) t.win(x, 5, 2.4, 3, -5, MAT.lit, { cross: true, frame: MAT.stone });
    t.roofX(-12, -5, 15, 10, 10, 4, MAT.slate, MAT.brick);
    t.chimney(-1, 2, 14, 6, MAT.brickDark);
  } else {                // timber yard: a steel shed, a conveyor and stacked planks
    t.box(-12, -5, 15, 10, 0, 9, MAT.concreteDark);
    for (let x = -11; x < 3; x += 1.2) t.line([[x, 0, -5], [x, 9, -5]], rgba(INK, 0.2), 0.5);
    t.win(-9, 0, 8, 6, -5, MAT.metalDark);
    t.roofX(-12, -5, 15, 10, 9, 2.5, col.base, MAT.concreteDark);
    t.stick([3, 3, -2], [9, 8, -2], MAT.metalDark, 1.4);
  }
  logs(4.5, -6.5, age >= 2 ? 4 : 3);
  if (age >= 1) for (let k = 0; k < (age >= 3 ? 3 : 2); k++) t.box(5.5, 2 + k * 0.1, 8, 4, k * 1.1, 1.1, k % 2 ? '#e3c590' : '#d4b27a', { lw: 0.8 });
  t.flag(age === 0 ? -10 : 3, age === 0 ? 8 : 10, -5, 6, col.base);
}

// ------------------------------------------------------------------ bandits and building sites
function tents(t) {
  t.shadow(-14, -9, 28, 17, 0.8);
  t.ground(-14, -9, 28, 17, '#a89a74', 0);
  for (let x = -12; x <= 12; x += 2.4) t.stick([x, 0, 8.5], [x, 6, 8.5], MAT.log, 1.3);
  t.stick([-12.5, 4.2, 8.5], [12.5, 4.2, 8.5], MAT.woodDark, 0.9);
  for (let z = 6; z >= -6; z -= 2.4) t.stick([13, 0, z], [13, 6, z], MAT.log, 1.3);
  const tent = (x, z, w, d, h, c) => {
    t.face([[x + w / 2, h, z], [x + w / 2, h, z + d], [x + w + 1, 0, z + d], [x + w + 1, 0, z]], shade(c, -0.2));
    t.face([[x - 1, 0, z], [x + w + 1, 0, z], [x + w / 2, h, z]], c);
    t.face([[x + w / 2 - 1.6, 0, z], [x + w / 2 + 1.6, 0, z], [x + w / 2, h * 0.6, z]], '#3a2a24', 0.9);
  };
  tent(-11, 0, 9, 7, 9, '#c29a6b'); tent(1, 1, 8, 6, 8, '#a8845a');
  t.crate(8, -8, 2.6, MAT.wood); t.barrel(11.5, -7);
  const g = t.g;
  for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; t.cyl(-1 + Math.cos(a) * 2.4, -6 + Math.sin(a) * 1.6, 0.7, 0, 0.8, MAT.stoneDark, true); }
  const [fx, fy] = t.P(-1, 0.6, -6);
  const gl = g.createRadialGradient(fx, fy, 0.3, fx, fy, 5); gl.addColorStop(0, rgba(MAT.flame, 0.8)); gl.addColorStop(1, rgba(MAT.fire, 0));
  g.fillStyle = gl; g.beginPath(); g.arc(fx, fy, 5, 0, Math.PI * 2); g.fill();
  t.shape2d([[fx - 1.8, fy], [fx - 0.8, fy - 3.4], [fx, fy - 1.8], [fx + 0.6, fy - 4.6], [fx + 1.8, fy]], MAT.fire, 0.9);
  t.shape2d([[fx - 0.8, fy], [fx, fy - 2.4], [fx + 0.8, fy]], MAT.flame, 0);
  t.smoke.push([fx, fy - 4]);
  t.line([[7, 0, -5], [7, 13, -5]], INK, 1.5);
  const [px, py] = t.P(7, 13, -5);
  t.shape2d([[px, py], [px + 8, py + 0.8], [px + 7, py + 3], [px + 8, py + 5.6], [px, py + 6]], '#3a2f2a', 1.1);
  g.beginPath(); g.arc(px + 3.6, py + 2.8, 1.6, 0, Math.PI * 2); g.fillStyle = '#f1ead8'; g.fill();
  g.fillStyle = '#3a2f2a'; g.fillRect(px + 2.7, py + 2.3, 0.7, 0.7); g.fillRect(px + 3.9, py + 2.3, 0.7, 0.7);
}

function scaffold(t) {
  t.shadow(-11, -7, 22, 14, 0.6);
  t.ground(-11, -7, 22, 14, MAT.dirt, 0);
  t.box(-8, -4, 16, 9, 0, 5, MAT.stone, { lw: 1.1 });
  for (let y = 1.6; y < 5; y += 1.6) t.line([[-8, y, -4], [8, y, -4]], rgba(INK, 0.25), 0.5);
  const poles = [[-10, -6], [0, -6], [10, -6], [-10, 6], [10, 6]];
  for (const [x, z] of poles.slice(3)) t.stick([x, 0, z], [x, 15, z], MAT.wood, 1.3);
  for (const y of [7, 13]) { t.stick([10, y, 6], [10, y, -6], MAT.straw, 1.4); t.stick([-10, y, -6], [10, y, -6], MAT.straw, 1.6); }
  for (const [x, z] of poles.slice(0, 3)) t.stick([x, 0, z], [x, 15, z], MAT.wood, 1.3);
  t.stick([-10, 0, -6], [0, 13, -6], MAT.wood, 0.8);
  t.line([[-4, 0, -6.6], [-4, 7, -6.6]], MAT.wood, 0.8); t.line([[-2.4, 0, -6.6], [-2.4, 7, -6.6]], MAT.wood, 0.8);
  for (let y = 1.4; y < 7; y += 1.4) t.line([[-4, y, -6.6], [-2.4, y, -6.6]], MAT.wood, 0.7);
  t.stick([13, 0, 0], [13, 20, 0], MAT.wood, 1.4); t.stick([13, 20, 0], [2, 18, 0], MAT.wood, 1.2);
  t.line([[4, 18.4, 0], [4, 11, 0]], INK, 0.6); t.box(3, -1, 2, 2, 9.5, 1.5, MAT.brick, { lw: 0.7 });
  for (let k = 0; k < 3; k++) t.box(5 + k * 1.6, -10, 1.4, 2.4, 0, 1.2 + (k === 1 ? 1.2 : 0), MAT.brick, { lw: 0.7 });
}

// ------------------------------------------------------------------ sprite cache
// canvas size in model units and where the model's anchor (its footprint centre on the ground) sits
const FRAME = { house: [60, 26, 50], keep: [76, 36, 56], barracks: [64, 30, 46], market: [64, 30, 44], workshop: [64, 30, 46],
  fort: [56, 26, 44], camp: [60, 29, 42], scaffold: [56, 26, 42], harbour: [64, 30, 46], farm: [66, 32, 44], lumber: [64, 30, 44], airfield: [80, 38, 52] };
const DRAW = { house, keep, barracks, market, workshop, fort: tower, camp: tents, scaffold, harbour, farm, lumber, airfield };
const BANDIT = { base: '#9c917f', light: '#c2b8a6', dark: '#6b6152' };

export class TownSprites {
  constructor() { this.cache = new Map(); }
  // a model for (kind, nation colour, age, variant): { canvas, small, u, ax, ay, smoke }
  get(kind, color, age, variant = 0) {
    const key = kind + '|' + color + '|' + age + '|' + variant;
    let m = this.cache.get(key);
    if (!m) {
      const [u, ax, ay] = FRAME[kind], c = document.createElement('canvas');
      c.width = c.height = u * RES;
      const g = c.getContext('2d'); g.scale(RES, RES); g.lineJoin = 'round'; g.lineCap = 'round';
      const t = new Toy(g, ax, ay), col = color > 0 ? NATION_COLORS[color] : BANDIT;
      DRAW[kind](t, age, col, variant);
      m = { canvas: c, small: null, u, ax, ay, smoke: t.smoke };
      this.cache.set(key, m);
    }
    return m;
  }
  // a third-size copy for drawing far away, where shrinking the full canvas every frame would cost more
  small(m) {
    if (!m.small) {
      const c = document.createElement('canvas'); c.width = c.height = m.u;
      const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(m.canvas, 0, 0, m.u, m.u); m.small = c;
    }
    return m.small;
  }
}

const PLAZA = ['rgba(168,128,80,0.2)', 'rgba(170,150,112,0.22)', 'rgba(128,112,100,0.22)', 'rgba(104,110,122,0.24)'];
const HOUSE_SPOTS = [[-1.0, -0.55], [0.95, -0.6], [-1.25, 0.45], [1.25, 0.5], [-0.15, -1.15], [0.2, 1.0], [-2.0, -0.1], [2.05, 0.0]];

export function drawTown(g, r, state, R, M, ppt, time) {
  const k = ppt / PX, owner = R.owner;
  const color = owner > 0 ? (r.colorOf[owner] ?? 0) : 0;
  const N = owner > 0 ? state.nations[owner] : null, age = N ? N.age : 0;
  const sprites = r.towns, near = ppt >= 20;
  const put = (m, dx, dy, scale = 1) => {
    const [sx, sy] = r.toScreen(M.cx + dx, M.cy + dy), f = k * scale, size = m.u * f;
    g.drawImage(size * r.dpr < m.u * 1.3 ? sprites.small(m) : m.canvas, sx - m.ax * f, sy - m.ay * f, size, size);
    if (near && m.smoke.length) puffs(g, m, sx - m.ax * f, sy - m.ay * f, f, time, M.id);
  };
  // the town's ground: trodden earth, then cobbles, then paving, growing with the town
  if (!R.camp || owner > 0) {
    const [cx, cy] = r.toScreen(M.cx, M.cy + 0.1), lv = owner > 0 ? R.level : 0.5, rx = (0.95 + 0.42 * lv) * ppt, ry = rx * 0.58;
    g.fillStyle = PLAZA[owner > 0 ? age : 0]; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 6.283); g.fill();
    g.beginPath(); g.ellipse(cx, cy, rx * 0.72, ry * 0.72, 0, 0, 6.283); g.fill();
    if (owner > 0 && R.level >= 4) { g.beginPath(); g.ellipse(cx, cy, rx * 0.46, ry * 0.46, 0, 0, 6.283); g.fill(); }   // a level 4 town's paved square
  }
  // houses fill the yards back to front, so nearer ones overlap those behind
  const houses = owner > 0 ? [0, 2, 4, 6, 8][R.level] || 2 : (M.camp && R.camp ? 0 : 2);
  // with two or three buildings, houses keep clear of the yards the buildings stand in
  const nb = R.capital ? 1 : R.buildings.length + (R.build ? 1 : 0), clear = nb > 1 ? TOWN_SPOTS.slice(0, nb) : [];
  const yards = HOUSE_SPOTS.filter(([x, y]) => clear.every(([bx, by]) => (x - bx) * (x - bx) + (y - by) * (y - by) > 0.7)).filter(offStrip(R, TOWN_SPOTS));
  const spots = [];
  for (let i = 0; i < Math.min(houses, yards.length); i++) spots.push({ i, s: yards[(i + M.id) % yards.length] });
  spots.sort((a, b) => a.s[1] - b.s[1]);
  const main = () => {
    if (R.camp) put(sprites.get('camp', 0, 0), 0, 0.2, 1.05);
    if (R.capital) put(sprites.get('keep', color, age), 0, 0.15, 1.12);
    else {
      // the first building stands in the middle; a second and third sit to either side, a little smaller
      const n = R.buildings.length + (R.build ? 1 : 0);
      for (let j = 0; j < n; j++) {
        const kind = j < R.buildings.length ? R.buildings[j] : 'scaffold', [dx, dy] = n === 1 ? [0, 0.15] : TOWN_SPOTS[j];
        put(sprites.get(kind, kind === 'scaffold' ? 0 : color, kind === 'scaffold' ? 0 : age), dx, dy, kind === 'scaffold' ? 0.9 : n === 1 ? 1 : 0.86);
      }
    }
    if (R.capital && R.build) put(sprites.get('scaffold', 0, 0), 0, 0.15, 0.95);
  };
  let drawn = false;
  for (const { i, s: [hx, hy] } of spots) {
    if (!drawn && hy * 0.9 + 0.1 > 0.15) { main(); drawn = true; }
    put(sprites.get('house', owner > 0 ? color : 0, age, (i + M.id) % 3), hx * 0.9, hy * 0.9 + 0.1, 0.78);
  }
  if (!drawn) main();
  if (R.build) bar(g, r, M.cx, M.cy - 1.6, 1 - R.build.left / R.build.total, halted(state, R) ? '#9a9186' : '#e2bb62');
  if (R.claim) {
    put(sprites.get('scaffold', 0, 0), 0.9, 0.2, 0.6);
    bar(g, r, M.cx, M.cy - 1.4, 1 - R.claim.left / R.claim.total, NATION_COLORS[r.colorOf[R.claim.by] ?? 0].light);
  }
  if (R.capture && R.capture.prog > 0) bar(g, r, M.cx, M.cy - 1.9, R.capture.prog, NATION_COLORS[r.colorOf[R.capture.by] ?? 0].base, true);
  if ((R.capital || R.buildings.includes('fort')) && R.hp < R.mhp) bar(g, r, M.cx, M.cy + 0.9, R.hp / R.mhp, '#dc6a5e');
}

// drifting smoke from chimneys, stacks and camp fires (drawn only up close)
function puffs(g, m, x0, y0, f, time, seed) {
  for (let j = 0; j < m.smoke.length; j++) {
    const [px, py] = m.smoke[j];
    for (let n = 0; n < 3; n++) {
      const t = (time * 0.35 + n / 3 + (seed * 0.13 + j * 0.37) % 1) % 1;
      const x = x0 + (px + t * 5 + Math.sin(time * 1.3 + n + j) * 0.8) * f, y = y0 + (py - t * 11) * f, rad = (1.2 + t * 2.6) * f;
      g.fillStyle = `rgba(236,232,240,${(0.55 * (1 - t)).toFixed(3)})`;
      g.beginPath(); g.arc(x, y, rad, 0, 6.283); g.fill();
    }
  }
}

// a slim progress pill on a dark track (with a pennant in the attacker's colour while a town is being taken)
function bar(g, r, x, y, frac, col, flag) {
  const [sx, sy] = r.toScreen(x, y), w = 38, h = 5, x0 = Math.round(sx - w / 2), y0 = Math.round(sy), f = Math.max(0, Math.min(1, frac));
  g.fillStyle = 'rgba(16,14,22,0.62)'; g.beginPath(); g.roundRect(x0 - 2, y0 - 2, w + 4, h + 4, (h + 4) / 2); g.fill();
  if (f > 0) { g.fillStyle = col; g.beginPath(); g.roundRect(x0, y0, Math.max(h, w * f), h, h / 2); g.fill(); }
  if (flag) {
    g.strokeStyle = 'rgba(16,14,22,0.7)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0 - 7, y0 + h + 2); g.lineTo(x0 - 7, y0 - 9); g.stroke();
    g.fillStyle = col; g.beginPath(); g.moveTo(x0 - 6.4, y0 - 9); g.lineTo(x0 + 1, y0 - 6); g.lineTo(x0 - 6.4, y0 - 3); g.closePath(); g.fill();
  }
}
