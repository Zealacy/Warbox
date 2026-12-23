// Visual-only effects. They never touch the simulation, so they may use Math.random freely.
import { rgba } from './palette.js';
import { NATION_COLORS } from '../config.js';
import { UnitSprites, PX } from './sprites.js';

const MAX = 2600;

export class Particles {
  constructor() { this.ground = []; this.air = []; }

  push(list, p) { if (list.length < MAX) list.push(p); else list[(Math.random() * MAX) | 0] = p; }

  fallen(x, y, color, age, role, face, sprites) {
    this.push(this.ground, { k: 'fallen', x, y, color, age, role, face, t: 0, life: 3.2, roll: face > 0 ? 1 : -1 });
    for (let i = 0; i < 3; i++) this.push(this.air, { k: 'bit', x, y: y - 0.3, vx: (Math.random() - 0.5) * 2.4, vy: -1.5 - Math.random() * 1.5, col: NATION_COLORS[color].light, t: 0, life: 0.6 });
  }
  spark(x, y) { this.push(this.air, { k: 'spark', x: x + (Math.random() - 0.5) * 0.3, y: y - 0.35 - Math.random() * 0.3, t: 0, life: 0.22, r: 0.18 + Math.random() * 0.12 }); }
  smoke(x, y, big) { this.push(this.air, { k: 'smoke', x, y: y - 0.4, vx: (Math.random() - 0.5) * 0.4, vy: -0.5, t: 0, life: big ? 1.3 : 0.8, r: big ? 0.5 : 0.22 }); }
  flash(x, y) { this.push(this.air, { k: 'flash', x, y: y - 0.45, t: 0, life: 0.08 }); }
  dust(x, y) { this.push(this.ground, { k: 'dust', x: x + (Math.random() - 0.5) * 0.4, y: y + 0.05, t: 0, life: 0.55, r: 0.12 + Math.random() * 0.1 }); }
  boom(x, y, big, wet = false) {
    this.push(this.air, { k: 'boom', x, y, t: 0, life: big ? 0.5 : 0.32, r: big ? 0.95 : 0.5 });
    if (!wet) this.push(this.ground, { k: 'scorch', x, y, t: 0, life: 6, r: big ? 0.7 : 0.35 });
    for (let i = 0; i < (big ? 3 : 1); i++) this.smoke(x + (Math.random() - 0.5) * 0.8, y + (Math.random() - 0.5) * 0.5, false);
    for (let i = 0; i < (big ? 8 : 4); i++) this.push(this.air, { k: 'bit', x, y: y - 0.2, vx: (Math.random() - 0.5) * 4, vy: -2 - Math.random() * 2.5, col: '#6b5a44', t: 0, life: 0.7 });
  }
  ring(x, y, col) { this.push(this.ground, { k: 'ring', x, y, t: 0, life: 0.6, col }); }
  text(x, y, txt, col) { this.push(this.air, { k: 'text', x, y, txt, col, t: 0, life: 1.6 }); }
  confetti(x, y, colors) {
    for (let i = 0; i < 18; i++) this.push(this.air, { k: 'conf', x: x + (Math.random() - 0.5) * 2, y: y - 1, vx: (Math.random() - 0.5) * 5, vy: -4 - Math.random() * 4, col: colors[i % colors.length], t: 0, life: 1.6 + Math.random() * 0.6, rot: Math.random() * 6 });
  }
  wave(x, y, col) { this.push(this.ground, { k: 'wave', x, y, t: 0, life: 1.4, col }); }
  splash(x, y, big) {   // a ripple and a spray of drops, where water is struck
    this.push(this.ground, { k: 'ripple', x, y, t: 0, life: big ? 1 : 0.7, r: big ? 0.7 : 0.35 });
    for (let i = 0; i < (big ? 7 : 4); i++) this.push(this.air, { k: 'drop', x: x + (Math.random() - 0.5) * 0.3, y: y - 0.05, vx: (Math.random() - 0.5) * (big ? 2.4 : 1.4), vy: -1.6 - Math.random() * 1.6, t: 0, life: 0.45 + Math.random() * 0.2 });
  }

  update(dt) {
    for (const list of [this.ground, this.air]) {
      let w = 0;
      for (const p of list) {
        p.t += dt;
        if (p.t >= p.life) continue;
        if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'bit' || p.k === 'conf' || p.k === 'drop') p.vy += 9 * dt; }
        list[w++] = p;
      }
      list.length = w;
    }
  }

  draw(g, view, list, sprites) {
    const ppt = view.ppt;
    for (const p of list) {
      const [sx, sy] = view.toScreen(p.x, p.y);
      if (sx < -80 || sy < -80 || sx > view.w + 80 || sy > view.h + 80) continue;
      const u = p.t / p.life;
      switch (p.k) {
        case 'fallen': {
          const B = sprites.sheet(p.color, p.age), f = ppt / PX / B.s, a = u > 0.75 ? 1 - (u - 0.75) / 0.25 : 1;
          const tip = Math.min(1, p.t / 0.18), [cx, cy] = UnitSprites.cell(B, p.role, 0, p.face);
          g.save(); g.globalAlpha = a; g.translate(sx, sy); g.rotate(p.roll * tip * Math.PI / 2 * 0.92);
          g.drawImage(B.canvas, cx, cy, B.cw, B.ch, -B.ax * f, -B.ay * f, B.cw * f, B.ch * f);
          g.restore(); break;
        }
        case 'dust': g.fillStyle = rgba('#d8c7a0', 0.45 * (1 - u)); g.beginPath(); g.arc(sx, sy, p.r * ppt * (1 + u), 0, 6.283); g.fill(); break;
        case 'scorch': g.fillStyle = rgba('#3a3028', 0.3 * (1 - u)); g.beginPath(); g.ellipse(sx, sy, p.r * ppt, p.r * ppt * 0.55, 0, 0, 6.283); g.fill(); break;
        case 'ring': g.strokeStyle = rgba(p.col || '#ffffff', 0.85 * (1 - u)); g.lineWidth = 2; g.beginPath(); g.ellipse(sx, sy, (0.3 + u * 0.9) * ppt, (0.15 + u * 0.45) * ppt, 0, 0, 6.283); g.stroke(); break;
        case 'wave': g.strokeStyle = rgba(p.col, 0.6 * (1 - u)); g.lineWidth = 3 * (1 - u) + 1; g.beginPath(); g.ellipse(sx, sy, u * 9 * ppt, u * 5 * ppt, 0, 0, 6.283); g.stroke(); break;
        case 'spark': {   // a small glint where blades meet: two crossed strokes that fade
          const r = p.r * ppt * (0.45 + u * 0.5), a = 1 - u;
          g.strokeStyle = rgba('#fff6d8', 0.9 * a); g.lineWidth = Math.max(1, 0.03 * ppt);
          g.beginPath(); g.moveTo(sx - r, sy - r * 0.35); g.lineTo(sx + r, sy + r * 0.35); g.moveTo(sx - r * 0.35, sy + r * 0.7); g.lineTo(sx + r * 0.35, sy - r * 0.7); g.stroke(); break;
        }
        case 'flash': g.fillStyle = 'rgba(255,236,170,0.8)'; g.beginPath(); g.arc(sx, sy, 0.13 * ppt, 0, 6.283); g.fill(); break;
        case 'smoke': g.fillStyle = rgba('#e9e5dc', 0.6 * (1 - u)); g.beginPath(); g.arc(sx, sy, p.r * ppt * (0.6 + u * 1.2), 0, 6.283); g.fill(); break;
        case 'boom': {
          // a blast: a soft fireball with a hot core over a ring of dust thrown out along the ground
          const r = p.r * ppt * (0.35 + u * 0.75), cy = sy - 0.25 * ppt;
          g.strokeStyle = rgba('#d8c7a0', 0.5 * (1 - u)); g.lineWidth = 2;
          g.beginPath(); g.ellipse(sx, sy, r * 1.35, r * 0.6, 0, 0, 6.283); g.stroke();
          if (u < 0.7) {
            const k = 1 - u / 0.7, R = r * 0.9 * k + 2, gr = g.createRadialGradient(sx, cy, 0, sx, cy, R);
            gr.addColorStop(0, 'rgba(255,246,214,0.95)'); gr.addColorStop(0.35, 'rgba(255,196,90,0.9)'); gr.addColorStop(0.75, 'rgba(226,104,40,0.75)'); gr.addColorStop(1, 'rgba(160,60,30,0)');
            g.fillStyle = gr; g.beginPath(); g.arc(sx, cy, R, 0, 6.283); g.fill();
          }
          break;
        }
        case 'bit': g.fillStyle = p.col; g.fillRect(sx - 2, sy - 2, 4, 4); break;
        case 'ripple': g.strokeStyle = rgba('#ffffff', 0.75 * (1 - u)); g.lineWidth = 2; g.beginPath(); g.ellipse(sx, sy, (0.12 + u * p.r) * ppt, (0.05 + u * p.r * 0.4) * ppt, 0, 0, 6.283); g.stroke(); break;
        case 'drop': g.fillStyle = rgba('#e8f6ff', 0.9 * (1 - u * 0.6)); g.beginPath(); g.arc(sx, sy, Math.max(1.4, 0.035 * ppt), 0, 6.283); g.fill(); break;
        case 'conf': g.save(); g.globalAlpha = 1 - u * u; g.translate(sx, sy); g.rotate(p.rot + u * 9); g.fillStyle = p.col; g.fillRect(-2.5, -1.5, 5, 3); g.restore(); break;
        case 'text': {
          g.globalAlpha = u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1;
          g.font = '400 15px "Alfa Slab One", "Arial Narrow", system-ui, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round';
          const yy = sy - 18 - u * 22; g.lineWidth = 3; g.strokeStyle = 'rgba(20,18,26,0.75)'; g.strokeText(p.txt, sx, yy); g.fillStyle = p.col || '#fff'; g.fillText(p.txt, sx, yy);
          g.globalAlpha = 1; break;
        }
      }
    }
  }
}
