// Runs the simulation locally at a fixed 20 ticks per second (single player and the title screen).
// Player input becomes commands that are applied on the next tick, exactly like multiplayer.
import { TICK_RATE } from '../config.js';
import { step } from '../sim/sim.js';

const TICK_MS = 1000 / TICK_RATE;

export class LocalSession {
  constructor(state, me) {
    this.state = state; this.me = me;
    this.queue = []; this.paused = false; this.acc = 0; this.speed = 1;
    this.online = false;
  }
  send(cmd) { this.queue.push({ ...cmd, p: this.me }); }
  update(dtMs) {
    const out = [];
    if (this.paused || this.state.over && this.state._overShown) return out;
    this.acc += Math.min(dtMs, 250) * this.speed;
    let n = 0;
    while (this.acc >= TICK_MS && n < 10) {
      const cmds = this.queue; this.queue = [];
      for (const e of step(this.state, cmds)) out.push(e);
      this.acc -= TICK_MS; n++;
    }
    if (this.acc > TICK_MS * 4) this.acc = 0;
    return out;
  }
  alpha() { return this.paused ? 1 : Math.min(1, this.acc / TICK_MS); }
}
