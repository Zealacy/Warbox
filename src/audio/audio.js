// Procedural audio: every sound effect and the music are synthesised with WebAudio, no sound files.
// The march follows the war: calm when at peace, drums and brass when battles start.

const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
const CHORDS = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]];   // C, Am, F, G
const SCALE = [60, 62, 64, 67, 69, 72, 74, 76];                            // C major pentatonic, two octaves

export class Audio {
  constructor(settings) {
    this.settings = { music: 0.5, sfx: 0.8, ...settings };
    this.muted = false; this.ctx = null; this.track = null; this.want = null;
    this.last = new Map(); this.intensity = 0; this.step = 0;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 1;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp).connect(c.destination);
    this.sfxBus = c.createGain(); this.sfxBus.connect(this.master);
    this.musicBus = c.createGain(); this.musicBus.connect(this.master);
    this.apply(this.settings);
    const len = c.sampleRate; this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.timer = setInterval(() => this.schedule(), 30);
    if (this.want) this.music(this.want);
  }
  apply(s) {
    this.settings = { ...this.settings, ...s };
    if (!this.ctx) return;
    this.sfxBus.gain.value = this.settings.sfx;
    this.musicBus.gain.value = this.settings.music * 0.55;
  }
  toggle() { this.muted = !this.muted; if (this.master) this.master.gain.value = this.muted ? 0 : 1; }

  // ------------------------------------------------------------ building blocks
  env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  tone(type, f, t, a, d, vol, bus, f2) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d);
    this.env(g, t, a, vol, d); o.connect(g).connect(bus || this.sfxBus); o.start(t); o.stop(t + a + d + 0.05);
  }
  hiss(t, a, d, vol, type, f, q, bus) {
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.playbackRate.value = 0.8 + Math.random() * 0.4;
    fl.type = type; fl.frequency.value = f; fl.Q.value = q || 1;
    this.env(g, t, a, vol, d); s.connect(fl).connect(g).connect(bus || this.sfxBus);
    s.start(t, Math.random() * 0.5); s.stop(t + a + d + 0.05);
  }
  allow(key, gapMs) { const now = performance.now(), l = this.last.get(key) || 0; if (now - l < gapMs) return false; this.last.set(key, now); return true; }

  // ------------------------------------------------------------ effects
  ui(name) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    switch (name) {
      case 'click': this.tone('triangle', 720, t, 0.004, 0.06, 0.25, null, 480); break;
      case 'tap': this.hiss(t, 0.002, 0.05, 0.3, 'bandpass', 1400, 3); this.tone('sine', 260, t, 0.003, 0.05, 0.15); break;
      case 'select': this.tone('triangle', 660, t, 0.004, 0.05, 0.2); this.tone('triangle', 990, t + 0.05, 0.004, 0.07, 0.18); break;
      case 'order': this.hiss(t, 0.002, 0.08, 0.35, 'bandpass', 900, 2); this.tone('triangle', 520, t, 0.004, 0.08, 0.18, null, 600); break;
      case 'deny': this.tone('square', 150, t, 0.004, 0.14, 0.12); this.tone('square', 120, t + 0.08, 0.004, 0.14, 0.1); break;
      case 'fanfare': [0, 4, 7, 12].forEach((n, i) => this.brass(60 + n, t + i * 0.11, 0.18, 0.22)); break;
      case 'alarm': for (let i = 0; i < 3; i++) { this.tone('square', 440, t + i * 0.28, 0.01, 0.12, 0.12); this.tone('square', 330, t + i * 0.28 + 0.14, 0.01, 0.12, 0.12); } break;
      case 'victory': [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => this.brass(55 + n, t + i * 0.12, 0.3, 0.25)); this.roll(t, 1.2); break;
      case 'defeat': [12, 10, 7, 3, 0].forEach((n, i) => this.brass(48 + n, t + i * 0.22, 0.4, 0.2)); break;
      case 'coin': [0, 7, 12].forEach((n, i) => this.tone('square', NOTE(84 + n), t + i * 0.05, 0.002, 0.08, 0.08)); break;
      case 'chime': this.tone('sine', 880, t, 0.003, 0.5, 0.18); this.tone('sine', 1320, t, 0.003, 0.35, 0.1); break;
    }
  }
  brass(n, t, d, vol, bus) {
    const c = this.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = NOTE(n); f.type = 'lowpass'; f.frequency.setValueAtTime(600, t); f.frequency.linearRampToValueAtTime(2400, t + 0.06); f.frequency.linearRampToValueAtTime(900, t + d);
    this.env(g, t, 0.02, vol, d); o.connect(f).connect(g).connect(bus || this.sfxBus); o.start(t); o.stop(t + d + 0.1);
  }
  roll(t, d) { for (let k = 0; k < d / 0.045; k++) this.hiss(t + k * 0.045, 0.002, 0.04, 0.12 + k * 0.004, 'bandpass', 1800, 1); }

  // positional volume: loud near the centre of the view, silent far away
  near(game, x, y) {
    const r = game.renderer, [sx, sy] = r.toScreen(x, y);
    const dx = (sx - r.w / 2) / r.w, dy = (sy - r.h / 2) / r.h, d = Math.sqrt(dx * dx + dy * dy);
    return Math.max(0, 1 - d * 1.3) * Math.min(1, 0.4 + r.cam.zoom * 0.5);
  }

  events(list, game) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime, me = game.me;
    for (const e of list) {
      const v = e.x !== undefined ? this.near(game, e.x, e.y) : 1;
      switch (e.type) {
        case 'melee': if (v > 0.05 && this.allow('melee', 55)) { this.hiss(t, 0.001, 0.05, 0.22 * v, 'highpass', 2600 + Math.random() * 1500, 4); this.tone('square', 900 + Math.random() * 500, t, 0.001, 0.03, 0.05 * v); } break;
        case 'fire':
          if (v < 0.05) break;
          if (e.kind === 'arrow' && this.allow('arrow', 45)) this.hiss(t, 0.005, 0.09, 0.12 * v, 'bandpass', 2200, 2);
          else if (e.kind === 'bullet' && this.allow('bullet', 40)) { this.hiss(t, 0.001, 0.07, 0.3 * v, 'lowpass', 1600, 1); this.tone('square', 220, t, 0.001, 0.03, 0.06 * v); }
          else if ((e.kind === 'shell' || e.kind === 'rocket') && this.allow('cannon', 90)) { this.tone('sine', 90, t, 0.004, 0.35, 0.45 * v, null, 45); this.hiss(t, 0.002, 0.2, 0.25 * v, 'lowpass', 700, 1); }
          break;
        case 'impact': if (e.big && v > 0.05 && this.allow('boom', 80)) { this.tone('sine', 70, t, 0.005, 0.5, 0.5 * v, null, 35); this.hiss(t, 0.003, 0.45, 0.4 * v, 'lowpass', 900, 0.8); } break;
        case 'die': if (v > 0.15 && this.allow('die', 70)) this.tone('sine', 340, t, 0.002, 0.07, 0.07 * v, null, 160); break;
        case 'claimed': case 'built': if (e.n === me) this.ui('chime'); break;
        case 'recruited': if (e.n === me && this.allow('rec', 300)) [0, 5, 9].forEach((n, i) => this.brass(67 + n, t + i * 0.08, 0.12, 0.12)); break;
        case 'grow': if (e.n === me && this.allow('grow', 400)) this.tone('triangle', 784, t, 0.003, 0.25, 0.12); break;
        case 'loot': if (e.n === me) this.ui('coin'); break;
        case 'captured': if (e.n === me || e.from === me) this.ui(e.n === me ? 'fanfare' : 'alarm'); break;
        case 'fortFall': if (v > 0.05) { this.tone('sine', 55, t, 0.01, 0.9, 0.6, null, 30); this.hiss(t, 0.01, 0.8, 0.5, 'lowpass', 500, 0.7); } break;
        case 'militia': if (e.n === me && this.allow('mil', 2000)) this.roll(t, 0.6); break;
        case 'board': case 'landed':   // a splash, and oars knocking as the boat comes in
          if (v > 0.08 && this.allow('boat', 250)) {
            this.hiss(t, 0.01, 0.4, 0.3 * v, 'lowpass', 700, 0.8); this.hiss(t + 0.05, 0.003, 0.15, 0.12 * v, 'highpass', 3000, 1);
            if (e.type === 'landed') [0, 0.12].forEach(d => this.tone('triangle', 180, t + d, 0.002, 0.07, 0.1 * v, null, 120));
          }
          break;
        case 'totalWar': case 'lastStand': this.ui('alarm'); this.roll(t + 0.8, 1.4); break;
      }
    }
  }

  // ------------------------------------------------------------ music
  music(name) {
    this.want = name;
    if (!this.ctx) return;
    this.track = { name, bpm: name === 'title' ? 92 : 104, start: this.ctx.currentTime + 0.1 };
    this.nextT = this.track.start; this.step = 0; this.melody = 4;
  }
  tick(st, game) {
    // battle intensity drives the drums: share of squads currently fighting
    let f = 0; for (const sq of st.squads) if (sq.st === 'fight') f++;
    const target = Math.min(1, f / 6);
    this.intensity += (target - this.intensity) * 0.02;
  }
  schedule() {
    if (!this.ctx || !this.track || this.muted) return;
    const c = this.ctx, spb = 60 / this.track.bpm / 4, bus = this.musicBus;
    while (this.nextT < c.currentTime + 0.12) {
      const t = this.nextT, s = this.step % 16, bar = Math.floor(this.step / 16), chord = CHORDS[bar % 4], hot = this.intensity;
      if (s % 8 === 0) for (const n of chord) this.pad(n + 12, t, spb * 7.5, 0.035);
      if (s % 4 === 0) this.tone('triangle', NOTE(chord[0] - 12), t, 0.005, spb * 3, 0.16, bus);
      if (s % 8 === 0) this.tone('sine', 120, t, 0.002, 0.18, 0.35 * (0.5 + hot * 0.5), bus, 45);
      if (s % 8 === 4) this.hiss(t, 0.001, 0.09, 0.08 + 0.12 * hot, 'bandpass', 1800, 0.8, bus);
      if (hot > 0.35 && (s % 2 === 1)) this.hiss(t, 0.001, 0.04, 0.05 * hot, 'bandpass', 2000, 1, bus);
      if (s % 2 === 0) this.hiss(t, 0.001, 0.02, 0.03, 'highpass', 7000, 1, bus);
      // melody: a gentle random walk on the pentatonic scale, louder and busier in battle
      if (s % (hot > 0.4 ? 2 : 4) === 0 && Math.random() < 0.75) {
        this.melody = Math.max(0, Math.min(SCALE.length - 1, this.melody + Math.floor(Math.random() * 3) - 1));
        const n = SCALE[this.melody];
        if (hot > 0.5) this.brass(n, t, spb * 1.6, 0.05, bus); else this.tone('square', NOTE(n), t, 0.01, spb * 1.8, 0.035, bus);
      }
      this.nextT += spb; this.step++;
    }
  }
  pad(n, t, d, vol) {
    const c = this.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = NOTE(n); o.detune.value = (Math.random() - 0.5) * 12;
    f.type = 'lowpass'; f.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.4); g.gain.linearRampToValueAtTime(0.0001, t + d);
    o.connect(f).connect(g).connect(this.musicBus); o.start(t); o.stop(t + d + 0.1);
  }
}
