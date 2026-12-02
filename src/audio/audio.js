// Placeholder-free silent audio interface; the procedural audio engine replaces this in stage 4.
export class Audio {
  constructor() { this.muted = false; }
  toggle() { this.muted = !this.muted; }
  ui() {}
  events() {}
  tick() {}
}
