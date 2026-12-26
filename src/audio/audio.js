// Procedural audio: every sound effect and the music are synthesised with WebAudio, no sound files.
// The match music changes band with the player's age and follows the war: calm at peace, busier in battle.

const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
const CHORDS = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]];   // title: C, Am, F, G
const SCALE = [60, 62, 64, 67, 69, 72, 74, 76];                            // C major pentatonic, two octaves

// A match's band changes with the player's age. Each age has its own key, tempo, four-chord phrase, scale for
// the tune, and rhythms the tune is cut from (16 sixteenths a bar, 1 = a note starts). `leap` is the widest step.
const AGE_MUSIC = [
  { bpm: 96, leap: 1, chords: [[50, 53, 57], [48, 52, 55], [43, 47, 50], [45, 48, 52]],   // Medieval, D dorian: Dm C G Am
    scale: [62, 64, 65, 67, 69, 71, 72, 74, 76, 77],
    rhythms: [[1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0], [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0], [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0]] },
  { bpm: 112, leap: 1, chords: [[43, 47, 50], [48, 52, 55], [50, 54, 57], [43, 47, 50]],   // Gunpowder, G major march: G C D G
    scale: [67, 69, 71, 72, 74, 76, 78, 79, 81, 83],
    rhythms: [[1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0], [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0], [1, 0, 0, 0, 1, 0, 1, 1, 1, 0, 0, 0, 1, 0, 0, 0]] },
  { bpm: 116, leap: 2, chords: [[46, 50, 53], [43, 46, 50], [51, 55, 58], [41, 45, 48]],   // Industrial, B flat brass band: Bb Gm Eb F
    scale: [65, 67, 69, 70, 72, 74, 75, 77, 79, 81],
    rhythms: [[1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0], [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0], [1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0]] },
  { bpm: 124, leap: 2, chords: [[40, 43, 47], [48, 52, 55], [43, 47, 50], [50, 54, 57]],   // Modern, E minor: Em C G D
    scale: [64, 66, 67, 69, 71, 72, 74, 76, 78, 79],
    rhythms: [[1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0], [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0], [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]] },
];
const PRESSURE_BPM = [0, 6, 12];   // faster at Total War, faster again at the Last Stand

export class Audio {
  constructor(settings) {
    this.settings = { music: 0.5, sfx: 0.8, ...settings };
    this.muted = false; this.ctx = null; this.track = null; this.want = null;
    this.last = new Map(); this.intensity = 0; this.step = 0;
    this.arr = 0; this.wantArr = 0; this.pressure = 0; this.motif = null;
  }

  // A browser stays silent until the player does something. On a phone Safari counts only the end of a tap, and it cuts the sound off for a call.
  listen(page) { for (const e of ['pointerdown', 'keydown', 'click']) page.addEventListener(e, () => this.unlock(), true); }
  // A phone set to silent mutes games but not videos. `by` is the film while it plays; the game itself stays muted there.
  loud(on, by) {
    if (!on && this.by !== by) return; this.by = on ? by : null; const s = globalThis.navigator && navigator.audioSession; if (s) s.type = on ? 'playback' : 'auto';
  }
  unlock() {
    if (this.ctx) { if (this.ctx.state !== 'running' && this.ctx.state !== 'closed') this.ctx.resume().catch(() => {}); return; }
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
  // a plane starting up: a clockwork whirr for a propeller, a long breath of air for a jet
  engine(t, v, jet) {
    if (jet) { this.hiss(t, 0.5, 0.9, v * 0.8, 'bandpass', 900, 0.8); this.tone('sine', 420, t, 0.4, 0.8, v * 0.12, null, 980); return; }
    for (let k = 0; k < 16; k++) { const u = k / 16, at = t + (1 - (1 - u) ** 1.6) * 1.05; this.tone('square', 105 + u * 70, at, 0.002, 0.045, v * 0.2 * (1 - u * 0.6)); this.hiss(at, 0.001, 0.03, v * 0.2 * (1 - u * 0.5), 'bandpass', 1300 + u * 900, 3); }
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
          if (e.kind === 'bomb') { if (this.allow('bomb', 120)) this.tone('sine', 1250, t, 0.03, 0.5, 0.07 * v, null, 480); break; }   // it whistles down
          if (e.role === 'fighter' && this.allow('strafe', 90)) for (let k = 0; k < 5; k++) this.hiss(t + k * 0.055, 0.001, 0.045, 0.2 * v, 'bandpass', 1500, 1);
          if (e.kind === 'arrow' && this.allow('arrow', 45)) this.hiss(t, 0.005, 0.09, 0.12 * v, 'bandpass', 2200, 2);
          else if (e.kind === 'bullet' && this.allow('bullet', 40)) { this.hiss(t, 0.001, 0.07, 0.3 * v, 'lowpass', 1600, 1); this.tone('square', 220, t, 0.001, 0.03, 0.06 * v); }
          else if ((e.kind === 'shell' || e.kind === 'rocket') && this.allow('cannon', 90)) { this.tone('sine', 90, t, 0.004, 0.35, 0.45 * v, null, 45); this.hiss(t, 0.002, 0.2, 0.25 * v, 'lowpass', 700, 1); }
          break;
        case 'impact': if (e.big && v > 0.05 && this.allow('boom', 80)) { this.tone('sine', 70, t, 0.005, 0.5, 0.5 * v, null, 35); this.hiss(t, 0.003, 0.45, 0.4 * v, 'lowpass', 900, 0.8); } break;
        case 'die':
          if (e.role === 'patrol' || e.role === 'gunship') {   // a ship goes down: the blast, then the water closing over it
            if (v > 0.05 && this.allow('sink', 200)) { this.tone('sine', 65, t, 0.005, 0.7, 0.5 * v, null, 32); this.hiss(t, 0.004, 0.5, 0.4 * v, 'lowpass', 800, 0.8); this.hiss(t + 0.25, 0.15, 1.1, 0.25 * v, 'lowpass', 600, 0.7); }
            break;
          }
          if (e.role === 'fighter' || e.role === 'bomber') {   // the threads snap, then wood and tin hit the table
            if (v > 0.05 && this.allow('crash', 150)) { const d = e.ground ? 0 : 0.45; this.tone('triangle', 1900, t, 0.001, 0.09, 0.12 * v, null, 900); this.hiss(t + d, 0.002, 0.3, 0.4 * v, 'lowpass', 1100, 0.9); [0, 0.09, 0.21].forEach((k, i) => this.tone('triangle', 260 + i * 70, t + d + k, 0.001, 0.07, 0.16 * v, null, 150)); }
            break;
          }
          if (v > 0.15 && this.allow('die', 70)) this.tone('sine', 340, t, 0.002, 0.07, 0.07 * v, null, 160); break;
        case 'takeoff': if (v > 0.06 && this.allow('takeoff', 220)) this.engine(t, 0.34 * v, e.age >= 3); break;
        case 'touchdown': if (v > 0.1 && this.allow('touchdown', 300)) { this.hiss(t, 0.002, 0.06, 0.12 * v, 'bandpass', 2600, 3); this.hiss(t + 0.12, 0.002, 0.05, 0.08 * v, 'bandpass', 2300, 3); } break;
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

  // What hands do on the board: wood knocking on wood, paper, a pin pushed into felt. Low and short, all of it.
  toys(list, game) {
    if (!this.ctx || this.muted) return; const t = this.ctx.currentTime;
    for (const s of list) {
      const v = this.near(game, s.x, s.y); if (v < 0.06) continue; const knock = (f, d, a, at = t) => this.tone('triangle', f, at, 0.001, d, a * v, null, f * 0.8);
      switch (s.kind) {
        case 'click': if (this.allow('click', 60)) { knock(250 + (s.n % 4) * 28, 0.05, 0.13); this.hiss(t, 0.001, 0.025, 0.10 * v, 'bandpass', 1500, 2); } break;
        case 'drop': if (this.allow('drop', 70)) { knock(165, 0.07, 0.15); this.hiss(t, 0.001, 0.05, 0.10 * v, 'lowpass', 900, 1); } break;
        case 'pluck': if (this.allow('pluck', 150)) { this.hiss(t, 0.02, 0.12, 0.10 * v, 'bandpass', 700, 1.5); knock(200, 0.05, 0.12, t + 0.34); } break;
        case 'stick': if (this.allow('stick', 120)) { knock(135, 0.09, 0.24); this.hiss(t, 0.001, 0.05, 0.16 * v, 'lowpass', 1100, 1); } break;
        case 'pin': if (this.allow('pin', 90)) this.hiss(t, 0.001, 0.02, 0.05 * v, 'bandpass', 1100, 2); break;
        case 'sweep': if (this.allow('sweep', 260)) { this.hiss(t + 0.1, 0.22, 0.32, 0.20 * v, 'lowpass', 800, 0.8); [0.24, 0.33, 0.45, 0.52].forEach((d, i) => knock(150 + i * 22, 0.05, 0.10, t + d)); } break;
        case 'paper': if (this.allow('paper', 80)) for (let k = 0; k < 3; k++) this.hiss(t + k * 0.09, 0.02, 0.09, 0.08 * v, 'bandpass', 2400 - k * 300, 0.8); break;
        case 'hop': if (this.allow('hop', 45)) { knock(190 + Math.random() * 110, 0.04, 0.10); this.hiss(t, 0.001, 0.02, 0.05 * v, 'bandpass', 1300, 2); } break;
        case 'box': this.hiss(t, 0.002, 0.16, 0.30 * v, 'lowpass', 420, 0.8); knock(88, 0.16, 0.35); break;
        case 'lid': this.hiss(t, 0.002, 0.22, 0.42 * v, 'lowpass', 520, 0.8); knock(74, 0.22, 0.5); knock(128, 0.08, 0.18, t + 0.09); break;
      }
    }
  }

  // ------------------------------------------------------------ music
  hush() { this.want = null; this.track = null; }   // no music until music() is called again
  music(name, wait = 0.1) {
    this.want = name;
    if (!this.ctx) return;
    this.track = { name, start: this.ctx.currentTime + wait };
    this.nextT = this.track.start; this.step = 0; this.melody = 4; this.motif = null;
    if (name === 'match') { this.arr = this.wantArr = 0; this.pressure = 0; }
  }
  tick(st, game) {
    // battle intensity drives the drums: share of squads currently fighting
    let f = 0; for (const sq of st.squads) if (sq.st === 'fight') f++;
    const target = Math.min(1, f / 6);
    this.intensity += (target - this.intensity) * 0.02;
    const N = st.nations[game.me];
    this.wantArr = N ? Math.min(AGE_MUSIC.length - 1, N.age) : 0;
    this.pressure = st.lastStand ? 2 : st.totalWar ? 1 : 0;
  }
  // `ahead` is how far past now to schedule; an offline render passes the whole length.
  schedule(ahead = 0.12) {
    if (!this.ctx || !this.track || this.muted) return;
    const c = this.ctx, bus = this.musicBus, title = this.track.name === 'title';
    while (this.nextT < c.currentTime + ahead) {
      const t = this.nextT, s = this.step % 16, bar = Math.floor(this.step / 16);
      if (title) { const spb = 60 / 92 / 4; this.titleStep(t, s, bar, spb, bus); this.nextT += spb; this.step++; continue; }
      // a new age's band comes in at the start of a four-bar phrase, after a snare roll
      if (s === 0 && bar % 4 === 0 && this.arr !== this.wantArr) { this.arr = this.wantArr; this.motif = null; }
      const A = AGE_MUSIC[this.arr], spb = 60 / (A.bpm + PRESSURE_BPM[this.pressure]) / 4;
      const hot = Math.max(this.intensity, this.pressure * 0.25), chord = A.chords[bar % 4];
      if (this.arr !== this.wantArr && bar % 4 === 3 && s >= 8) this.snare(t, 0.05 + (s - 8) * 0.012, bus);
      [this.medieval, this.gunpowder, this.industrial, this.modern][this.arr].call(this, t, s, bar, spb, chord, hot, bus);
      this.nextT += spb; this.step++;
    }
  }
  titleStep(t, s, bar, spb, bus) {
    const chord = CHORDS[bar % 4], hot = this.intensity;
    if (s % 8 === 0) for (const n of chord) this.pad(n + 12, t, spb * 7.5, 0.035);
    if (s % 4 === 0) this.tone('triangle', NOTE(chord[0] - 12), t, 0.005, spb * 3, 0.16, bus);
    if (s % 8 === 0) this.tone('sine', 120, t, 0.002, 0.18, 0.35 * (0.5 + hot * 0.5), bus, 45);
    if (s % 8 === 4) this.hiss(t, 0.001, 0.09, 0.08 + 0.12 * hot, 'bandpass', 1800, 0.8, bus);
    if (s % 2 === 0) this.hiss(t, 0.001, 0.02, 0.03, 'highpass', 7000, 1, bus);
    // melody: a gentle random walk on the pentatonic scale
    if (s % 4 === 0 && Math.random() < 0.75) {
      this.melody = Math.max(0, Math.min(SCALE.length - 1, this.melody + Math.floor(Math.random() * 3) - 1));
      this.tone('square', NOTE(SCALE[this.melody]), t, 0.01, spb * 1.8, 0.035, bus);
    }
  }

  // Medieval: a pipe over a drone, a hand drum and a tambourine.
  medieval(t, s, bar, spb, chord, hot, bus) {
    if (s === 0) { this.pad(50, t, spb * 16, 0.024); this.pad(57, t, spb * 16, 0.019); for (const n of chord) this.pad(n + 12, t, spb * 15, 0.014); }
    if (s === 0 || s === 8) this.tone('triangle', NOTE(chord[0] - 12), t, 0.006, spb * 5, 0.13, bus);
    const tabor = { 0: 0.3, 6: 0.17, 8: 0.24, 10: hot > 0.3 ? 0.14 : 0, 14: hot > 0.55 ? 0.12 : 0 }[s];
    if (tabor) this.tabor(t, tabor, bus);
    if (s === 4 || s === 12 || (hot > 0.45 && s % 4 === 2)) this.hiss(t, 0.001, 0.07, 0.025 + 0.04 * hot, 'highpass', 6500, 2, bus);
    this.tune(AGE_MUSIC[0], t, s, bar, spb, chord, hot, (n, d, v) => this.lead(n, t, d, 0.05 * v, 'triangle', 5.2, 4000));
  }
  // Gunpowder: a fife and snare march, with a plucked bass going root and fifth.
  gunpowder(t, s, bar, spb, chord, hot, bus) {
    if (s === 0) for (const n of chord) this.pad(n + 12, t, spb * 15, 0.016);
    if (s === 0) this.tone('triangle', NOTE(chord[0] - 12), t, 0.004, spb * 3, 0.16, bus);
    if (s === 8) this.tone('triangle', NOTE(chord[0] - 5), t, 0.004, spb * 3, 0.14, bus);
    if (s === 0 || s === 8) this.kick(t, 0.3, bus);
    if (s === 4 || s === 12) this.snare(t, 0.1 + 0.14 * hot, bus);
    if (hot > 0.3 && (s === 14 || s === 15)) this.snare(t, 0.06, bus);
    if (hot > 0.6 && (s === 2 || s === 10)) this.snare(t, 0.04, bus);
    this.tune(AGE_MUSIC[1], t, s, bar, spb, chord, hot, (n, d, v) => this.lead(n, t, d, 0.03 * v, 'square', 6.4, 2600));
  }
  // Industrial: a brass band. Tuba on the beat, horns on the off-beat, a cornet on the tune.
  industrial(t, s, bar, spb, chord, hot, bus) {
    if (s === 0) this.brass(chord[0] - 12, t, spb * 2.6, 0.1, bus);
    if (s === 8) this.brass(chord[0] - 5, t, spb * 2.6, 0.088, bus);
    if (s === 4 || s === 12 || (hot > 0.5 && s % 4 === 2)) for (const n of chord) this.brass(n + 12, t, spb * 1.2, 0.038, bus);
    if (s === 0 || s === 8) this.kick(t, 0.3, bus);
    if (s === 4 || s === 12) this.snare(t, 0.09 + 0.12 * hot, bus);
    if (hot > 0.5 && (s === 14 || s === 15)) this.snare(t, 0.06, bus);
    if (s === 0 && (bar % 4 === 0 || (hot > 0.5 && bar % 2 === 0))) this.hiss(t, 0.002, 1.1, 0.06, 'highpass', 5200, 0.7, bus);
    this.tune(AGE_MUSIC[2], t, s, bar, spb, chord, hot, (n, d, v) => this.brass(n, t, d, 0.09 * v, bus));
  }
  // Modern: a driving bass in eighths, timpani, a snare backbeat, hi-hats, strings and brass.
  modern(t, s, bar, spb, chord, hot, bus) {
    if (s === 0) for (const n of chord) this.pad(n + 12, t, spb * 16, 0.026);
    if (s % 2 === 0) this.bassSaw(chord[0] - 12 + (s % 4 === 2 ? 12 : 0), t, spb * 1.5, 0.085, bus);
    if (s === 0 || s === 8 || (hot > 0.4 && s === 10)) this.kick(t, 0.32, bus);
    if (s === 4 || s === 12) this.snare(t, 0.11 + 0.08 * hot, bus);
    if (s % 2 === 1 || hot > 0.5) this.hiss(t, 0.001, 0.025, 0.02 + 0.03 * hot, 'highpass', 7000, 1, bus);
    if (s === 0 && (bar % 4 === 0 || hot > 0.5)) this.tone('sine', NOTE(chord[0] - 12), t, 0.004, 0.7, 0.3, bus, NOTE(chord[0] - 12) * 0.96);
    this.tune(AGE_MUSIC[3], t, s, bar, spb, chord, hot, (n, d, v) => this.brass(n, t, d, 0.05 * v, bus));
  }

  // The tune: a one-bar motif made at the start of each phrase, played, moved up a step, played again, then
  // brought home to the chord's root. Notes on the strong beats are pulled to the chord. Calm play leaves out
  // the off-beats and plays softer.
  tune(A, t, s, bar, spb, chord, hot, play) {
    const pb = bar % 4, sc = A.scale;
    if (!this.motif || (s === 0 && pb === 0)) {
      const rh = A.rhythms[Math.floor(Math.random() * A.rhythms.length)];
      let d = Math.floor(sc.length / 2) - 2 + Math.floor(Math.random() * 3);
      this.motif = rh.map(on => {
        if (!on) return -1;
        let st = Math.random() < 0.15 ? 0 : (1 + Math.floor(Math.random() * A.leap)) * (Math.random() < 0.5 ? -1 : 1);
        if (d + st < 0 || d + st > sc.length - 1) st = -st;   // turn back at the ends of the range
        return (d += st);
      });
    }
    let k = this.motif[s];
    if (k < 0 || (hot < 0.25 && s % 4 !== 0)) return;
    let len = 1; while (s + len < 16 && this.motif[s + len] < 0) len++;
    if (hot < 0.25) len = Math.min(len + (4 - len % 4) % 4, 16 - s);
    k = Math.min(sc.length - 1, k + (pb === 1 ? 1 : 0));
    const pcs = chord.map(n => n % 12), last = pb === 3 && s + len >= 16;
    if (s === 0 || s === 8 || last) {
      let best = k, bd = 99;
      for (let j = 0; j < sc.length; j++) {
        const fit = last ? sc[j] % 12 === pcs[0] : pcs.includes(sc[j] % 12);
        if (fit && Math.abs(j - k) < bd) { bd = Math.abs(j - k); best = j; }
      }
      k = best;
    }
    play(sc[k], spb * len * 0.92, hot < 0.25 ? 0.75 : 1);
  }

  // ------------------------------------------------------------ instruments
  // a pipe, fife or whistle: one oscillator with a little vibrato through a soft filter
  lead(n, t, d, vol, type, vib, cut) {
    const c = this.ctx, o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = type; o.frequency.value = NOTE(n);
    lfo.frequency.value = vib; lg.gain.value = NOTE(n) * 0.007; lfo.connect(lg).connect(o.frequency);
    f.type = 'lowpass'; f.frequency.value = cut;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.025); g.gain.setValueAtTime(vol, t + d * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + d);
    o.connect(f).connect(g).connect(this.musicBus); o.start(t); lfo.start(t); o.stop(t + d + 0.05); lfo.stop(t + d + 0.05);
  }
  bassSaw(n, t, d, vol, bus) {
    const c = this.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = NOTE(n); f.type = 'lowpass'; f.frequency.value = 480; f.Q.value = 2;
    this.env(g, t, 0.004, vol, d); o.connect(f).connect(g).connect(bus); o.start(t); o.stop(t + d + 0.05);
  }
  kick(t, vol, bus) { this.tone('sine', 120, t, 0.002, 0.18, vol, bus, 45); }
  snare(t, vol, bus) { this.hiss(t, 0.001, 0.11, vol, 'bandpass', 2400, 0.9, bus); this.tone('triangle', 200, t, 0.001, 0.05, vol * 0.5, bus, 150); }
  tabor(t, vol, bus) { this.tone('sine', 190, t, 0.002, 0.14, vol, bus, 110); this.hiss(t, 0.001, 0.05, vol * 0.3, 'bandpass', 900, 1.5, bus); }
  pad(n, t, d, vol) {
    const c = this.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = NOTE(n); o.detune.value = (Math.random() - 0.5) * 12;
    f.type = 'lowpass'; f.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.4); g.gain.linearRampToValueAtTime(0.0001, t + d);
    o.connect(f).connect(g).connect(this.musicBus); o.start(t); o.stop(t + d + 0.1);
  }
}
