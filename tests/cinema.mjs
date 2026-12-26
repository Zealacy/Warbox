// The opening film: when it plays, how it is cut, and that every shot can be drawn. Run by tests/run.mjs.
import { FILM } from '../src/cinema/cast.js';
import { STANCE, STRIDE, footAt, legs } from '../src/cinema/walk.js';
import { cooked, recipe } from '../src/render3d/recipes.js';
import { ACTS, BEAT, CUTS, HITS, LAMP_ON, LENGTH, N, STEPS, canRejoin, canStart, framed, follow, haveSeen, markSeen, pace, shotAt, wantsFilm } from '../src/cinema/cuts.js';
import { Store } from '../src/render3d/store.js';
import { Band, Score, TOYS, WAR, score, tune } from '../src/cinema/score.js';
import { Audio } from '../src/audio/audio.js';
import { SHOTS, hands, lean, title } from '../src/cinema/shots.js';
import { Film, lensOf, moments } from '../src/cinema/film.js';
import { height as clayHeight } from '../src/cinema/clay.js';

// As much of a browser's sound as the game asks for. Like Safari, it stays silent until it is asked to start inside a finished tap, a click or a key press.
function speakers() {
  const knob = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} }), hand = { ok: false };
  const node = () => { const n = { connect: to => to, disconnect() {}, start() {}, stop() {} }; for (const k of ['gain', 'frequency', 'Q', 'pan', 'detune', 'playbackRate', 'threshold', 'knee', 'ratio', 'attack', 'release']) n[k] = knob(); return n; };
  class Context { constructor() { this.state = hand.ok ? 'running' : 'suspended'; this.currentTime = 0; this.sampleRate = 8000; this.destination = node(); } createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; } resume() { if (hand.ok) this.state = 'running'; return Promise.resolve(); } suspend() { this.state = 'suspended'; return Promise.resolve(); } }
  for (const k of ['Gain', 'DynamicsCompressor', 'WaveShaper', 'Convolver', 'BufferSource', 'Oscillator', 'BiquadFilter', 'StereoPanner']) Context.prototype['create' + k] = node;
  return { Context, hand };
}

export async function cinemaChecks(check, assert) {
  await check('the film plays on a first visit only, and a link skips it', () => {
    const first = { hash: '', search: '', seen: false, rejoin: false, toys: true };
    assert(wantsFilm(first), 'a first visit gets no film');
    assert(!wantsFilm({ ...first, seen: true }), 'it played a second time');
    assert(!wantsFilm({ ...first, hash: '#map=abc' }), 'a shared map waited behind the film');
    assert(!wantsFilm({ ...first, search: '?server=ws://localhost:8080' }), 'a multiplayer address waited behind the film');
    assert(!wantsFilm({ ...first, rejoin: true }), 'a player on the way back to an online match had to sit through it');
    assert(!wantsFilm({ ...first, toys: false }), 'it tried to play without the toy board');
    assert(wantsFilm({ ...first, search: '?utm_source=x', hash: '#top' }), 'an ordinary address lost the film');
  });

  await check('having seen the film is remembered apart from saves and settings', () => {
    const real = globalThis.localStorage, box = new Map([['warbox2-settings', '{"music":0.2}'], ['warbox2-save-1', 'x']]), before = JSON.stringify([...box]);
    globalThis.localStorage = { getItem: k => (box.has(k) ? box.get(k) : null), setItem: (k, v) => box.set(k, String(v)), removeItem: k => box.delete(k) };
    try {
      assert(!haveSeen(), 'seen before it was shown'); markSeen(); assert(haveSeen(), 'forgotten at once');
      assert(box.size === 3, 'it wrote more than one thing'); assert(JSON.stringify([...box].slice(0, 2)) === before, 'it changed a save or a setting');
      globalThis.localStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
      markSeen(); assert(haveSeen(), 'with storage blocked it would play again after every match');
    } finally { globalThis.localStorage = real; }
  });

  await check('a player who dropped out of a match a moment ago gets the title, not the film', () => {
    const real = globalThis.localStorage; let text = null; globalThis.localStorage = { getItem: k => (k === 'warbox2-rejoin' ? text : null) };
    try { assert(!canRejoin(1e9), 'nothing to rejoin'); text = JSON.stringify({ code: 'ABCD', at: 1e9 - 6e4 }); assert(canRejoin(1e9), 'a match a minute old was forgotten'); assert(!canRejoin(1e9 + 6e5), 'an old match still blocks the film'); text = '{'; assert(!canRejoin(1e9), 'a broken note blocks the film'); } finally { globalThis.localStorage = real; }
  });

  await check('a finished tap wakes the sound on a phone, also after a call has cut it off', () => {
    const { Context, hand } = speakers(), page = new EventTarget(), real = globalThis.window; globalThis.window = { AudioContext: Context }; const a = new Audio({}); let inner = 0; page.addEventListener('click', () => inner++);
    const tap = () => { page.dispatchEvent(new Event('pointerdown')); hand.ok = true; page.dispatchEvent(new Event('click')); hand.ok = false; };   // only the end of a touch counts for Safari
    try {
      a.listen(page); tap(); assert(a.ctx && a.ctx.state === 'running', `after a tap the sound is ${a.ctx && a.ctx.state}`);
      a.ctx.state = 'interrupted'; tap(); assert(a.ctx.state === 'running', 'after a phone call it stayed silent'); assert(inner === 2, 'the taps were swallowed');
    } finally { clearInterval(a.timer); globalThis.window = real; }
  });

  await check('a phone set to silent plays the film aloud like a video, and only the film', async () => {
    const { Context, hand } = speakers(), real = globalThis.window, had = Object.getOwnPropertyDescriptor(navigator, 'audioSession'), session = { type: 'auto' }; globalThis.window = { AudioContext: Context }; Object.defineProperty(navigator, 'audioSession', { value: session, configurable: true }); const a = new Audio({});
    try {
      hand.ok = true; a.unlock(); assert(session.type === 'auto', 'the whole game ignores the silent switch'); const s = new Score(a); assert(session.type === 'playback', `the film is ${session.type}, which a silent phone mutes`);
      s.stop(0.01); await new Promise(r => setTimeout(r, 400)); assert(session.type === 'auto', 'the game after the film ignores the silent switch');
      delete navigator.audioSession; new Score(a).stop(0);
    } finally { clearInterval(a.timer); globalThis.window = real; if (had) Object.defineProperty(navigator, 'audioSession', had); else delete navigator.audioSession; }
  });

  await check('the cut: fifteen shots, about a minute, every cut on the beat', () => {
    assert(CUTS.length === 15, `${CUTS.length} shots`); assert(LENGTH < 66 && LENGTH > 40, `${LENGTH} s long`); let t = 0;
    for (const c of CUTS) { assert(c.at === t, `shot ${c.n} starts at ${c.at}, not ${t}`); assert(c.d >= 2, `shot ${c.n} is too short to read`); assert(Number.isInteger(c.at / BEAT), `shot ${c.n} is off the beat`); t += c.d; }
    assert(t === LENGTH, 'the shots do not fill the film');
    assert(shotAt(0).n === 1 && shotAt(LENGTH - 0.01).n === 15 && shotAt(LENGTH + 5).n === 15 && shotAt(-1).n === 1, 'the ends are wrong');
    for (const c of CUTS) { assert(shotAt(c.at).n === c.n, `at ${c.at} s the film shows shot ${shotAt(c.at).n}`); assert(Math.abs(shotAt(c.at + 1).u - 1) < 1e-9, 'shot time is off'); }
    assert(shotAt(LAMP_ON).n === N.click && shotAt(LAMP_ON).u === 0, 'the lamp is not lit on the cut'); assert(ACTS.night.length + ACTS.lamp.length === 15 && ACTS.night.every(n => n < N.click) && ACTS.lamp.every(n => n >= N.click), 'night and lamplight are mixed up');
    const all = Object.values(HITS).flat(); assert(all.length > 8 && all.every(h => h >= 0 && h < LENGTH), 'a hit falls outside the film');
    assert(HITS.guns.length === 3 && HITS.guns.every(h => shotAt(h).n === N.guns && Number.isInteger(h / BEAT)), 'the guns do not fire on the beat'); assert(HITS.shell === CUTS[N.hit - 1].at, 'the shell does not land on the cut');
    return `${LENGTH} s`;
  });

  await check('the picture is wide on a wide screen and fills an upright phone', () => {
    const f = (w, h) => framed(w, h), fits = (w, h) => { const r = f(w, h); assert(r.x >= 0 && r.y >= 0 && r.x + r.w <= w && r.y + r.h <= h && r.w > 0 && r.h > 0, `off the screen at ${w} by ${h}`); return r.w / r.h; };
    assert(Math.abs(fits(1920, 1080) - 2.39) < 0.02, 'not wide on a desktop'); assert(Math.abs(fits(3440, 1440) - 2.39) < 0.02, 'wrong on a very wide screen'); assert(Math.abs(fits(844, 390) - 844 / 390) < 0.02, 'a phone on its side loses height');
    const p = f(390, 844); assert(p.w === 390 && p.h === 844, 'black bars on an upright phone'); assert(fits(820, 1180) < 1, 'a tablet held upright got the wide picture'); fits(1024, 768); fits(300, 200);
  });

  await check('the film gets lighter until it runs smoothly, and never drops below the last step', () => {
    for (let i = 1; i < STEPS.length; i++) assert(STEPS[i].pixels < STEPS[i - 1].pixels && STEPS[i].air <= STEPS[i - 1].air && STEPS[i].blur <= STEPS[i - 1].blur && STEPS[i].puffs <= STEPS[i - 1].puffs && STEPS[i].mirror < STEPS[i - 1].mirror, `step ${i} is not lighter`);
    assert(pace(0, 14) === 0, 'it gave up quality it could afford'); assert(pace(0, 40) > 0, 'it stayed slow'); assert(pace(0, 400) === STEPS.length - 1, 'a very slow device was not taken all the way down'); assert(pace(STEPS.length - 1, 900) === STEPS.length - 1, 'it fell off the end');
    let s = 0; for (let k = 0; k < 9; k++) s = pace(s, 30); assert(s > 0, 'a film at 33 pictures a second was left alone on a fast step');
  });

  await check('the film runs on from the picture it waits on, and that picture can be read', () => {
    for (const asp of [2.39, 0.46]) for (const t of [3, 7.7, 20.1]) {
      const wait = SHOTS[1].frame(0, asp, t), go = SHOTS[1].frame(1 / 60, asp, t + 1 / 60); assert(wait.fade === undefined || wait.fade === 1, 'it starts from black');
      for (const k of ['eye', 'aim']) assert(Math.hypot(...wait[k].map((v, i) => v - go[k][i])) < 0.004, `the camera's ${k} jumps when the film starts`); assert(Math.abs(wait.fov - go.fov) < 0.05, 'the lens jumps');
    }
    let top = 0, dark = 0; for (let t = 0; t < 30; t += 0.05) { const f = SHOTS[1].frame(0, 2.39, t), far = f.lamps.filter(l => l.at[1] > 20).reduce((s, l) => s + Math.max(...l.col), 0); top = Math.max(top, far); if (far < 60) dark++; }
    assert(top > 120, `the guns on the horizon light nothing (${top.toFixed(0)})`); assert(dark > 200, 'they never stop flashing');
  });

  await check('every model the film uses can be made', () => {
    const bad = []; let points = 0; for (const name in FILM) try {
      const R = recipe('film.' + name), m = cooked('film.' + name, R.levels - 1); points += m.verts; if (!m.count || m.pos.some(v => !Number.isFinite(v)) || m.idx.some(i => i >= m.verts)) bad.push(name + ' is broken');
    } catch (e) { bad.push(`${name}: ${e.message}`); }
    assert(!bad.length, bad.join('\n       ')); return `${Object.keys(FILM).length} models, ${points} points at their simplest`;
  });

  await check('running soldiers have legs of one length and feet that do not skate', () => {
    let worst = 0; for (let i = 0; i < 200; i++) for (const L of legs('run', i / 200)) if (L.long !== undefined) { const want = L.key === 'thigh' ? 12.2 : 11.2; worst = Math.max(worst, Math.abs(L.long - want)); assert(Math.abs(L.long - want) < 0.45, `a ${L.key} is ${L.long.toFixed(1)} mm long at ${i / 200}`); }
    for (let p = 0.02; p < STANCE - 0.02; p += 0.02) { const v = (footAt(p + 0.001).z - footAt(p - 0.001).z) / 0.002; assert(Math.abs(v + STRIDE) < 0.5, 'a planted foot slides'); }
    for (let i = 0; i < 400; i++) { const a = footAt(i / 400), b = footAt((i + 1) / 400); assert(Math.abs(a.z - b.z) < 1.2 && Math.abs(a.y - b.y) < 0.6 && a.y >= 5.1, `a foot jumps at ${i / 400}`); }
    return `within ${worst.toFixed(2)} mm`;
  });

  await check('every shot can be played from start to finish, wide and upright', () => {
    assert(!SHOTS[0] && SHOTS.length === CUTS.length + 1, `${SHOTS.length - 1} shots drawn for a cut of ${CUTS.length}`); const bad = new Set(); let most = 0;
    for (const s of SHOTS.slice(1)) for (const u of [0, 1]) { const f = s.frame(u, 2.39); assert([...f.eye, ...f.aim].every(Number.isFinite), `shot ${s.n} has no camera when it is asked for its models`); }
    for (const s of SHOTS.slice(1)) for (const asp of [2.39, 0.46]) {
      let n = 0; const seen = (k, m) => { n++; try { recipe(k); } catch { bad.add(`shot ${s.n} asks for ${k}`); } if (!m.every(Number.isFinite)) bad.add(`shot ${s.n} puts ${k} nowhere`); }, put = (k, at) => seen(k, at); put.on = (k, m) => seen(k, [...m]);
      s.still(put, s.frame(0, asp, 0)); const still = n; for (let i = 0; i <= 40; i++) {
        const u = s.d * i / 40, t = s.n ? CUTS[s.n - 1].at + u : u, f = s.frame(u, asp, t); n = 0; s.live(put, u, t); most = Math.max(most, n);
        if (![...f.eye, ...f.aim, f.fov, ...f.light.from, ...f.light.col].every(Number.isFinite)) bad.add(`shot ${s.n} loses its camera at ${u}`);
        const [x, y, z] = f.eye; if (s.clay !== false && Math.abs(x) < 15 && Math.abs(y) < 8.5 && z < clayHeight(x, y) + 0.12) bad.add(`shot ${s.n}: the camera is in the mud at ${u.toFixed(1)}`);
      } assert(still > 0, `shot ${s.n} is empty`);
    }
    assert(!bad.size, [...bad].slice(0, 8).join('\n       ')); return `up to ${most} things moving at once`;
  });

  await check('the soldier who falls over lands on the beat and stays down', () => {
    const at = t => lean(t - CUTS[N.last - 1].at), flat = at(HITS.tik + 1.5); assert(at(CUTS[N.last - 1].at) === 0 && at(HITS.wobble - 0.01) === 0, 'he starts to fall too early'); assert(at(HITS.tip) < 0.3, 'he is over before he tips'); assert(flat > 1.3, 'he never lies down');
    for (let t = HITS.tip; t < HITS.tik - 0.02; t += 0.01) assert(at(t + 0.01) >= at(t) - 1e-9 && at(t) < flat, 'he does not fall in one go'); assert(Math.abs(at(HITS.tik) - flat) < 0.02, 'he does not land on the beat'); for (let t = HITS.tik; t < LENGTH; t += 0.01) assert(at(t) <= flat + 1e-4, 'he falls through the table');
  });

  await check('a phone held to 30 pictures a second to save power keeps its quality', () => {
    assert(pace(1, 34, 33.3) === 1, 'a steady 30 was taken for a slow phone'); assert(pace(1, 60, 33.3) > 1, 'a phone that misses its own rate was left alone'); assert(pace(1, 34) > 1, 'a 60 a second screen at 30 was left alone');
  });

  await check('the film starts when each shot will have its models in time', () => {
    const none = CUTS.map(() => 0); assert(canStart(none, 1), 'all there, and it waits'); const late = [...none]; late[N.click - 1] = 20; assert(canStart(late, 0.5), 'it waits for models that are 43 seconds away'); assert(!canStart(late, 5), 'it starts although the lamplit shots cannot be ready');
    const now = [...none]; now[0] = 1; assert(!canStart(now, 0.01), 'it starts without the first shot'); const soon = [...none]; soon[1] = 40; assert(!canStart(soon, 0.5), 'it starts although shot 2 cannot be ready');
  });

  await check('the picture follows the sound without jumping back', () => {
    let t = 0, a = 0; for (let i = 0; i < 600; i++) { a += 1 / 60; const n = follow(t, 1 / 60 * (1 + 0.4 * Math.sin(i)), a + 0.012 * Math.sin(i * 1.7)); assert(n >= t, 'time ran backwards'); assert(n - t < 0.05, 'the picture jumped'); t = n; } assert(Math.abs(t - a) < 0.03, `${(t - a).toFixed(3)} s apart after ten seconds`);
    assert(Math.abs(follow(4, 0.016, 6) - 6) < 0.02, 'it did not catch up after a stall'); assert(follow(6, 0.016, 5.95) >= 6, 'it went back'); assert(Math.abs(follow(3, 0.02, null) - 3.02) < 1e-9, 'without sound it stands still');
  });

  await check('the film gives its models back when it is over', () => {
    const freed = [], S = Object.create(Store.prototype); Object.assign(S, { have: new Map(), wants: new Map(), failed: new Set(), gl: { deleteVertexArray: v => freed.push(v), deleteBuffer: b => freed.push(b) } }); const geo = (n, parts = []) => ({ vao: 'v' + n, bufs: ['b' + n], parts });
    S.have.set('film.hero', [geo(1), undefined, geo(2, [{ geo: geo(3) }])]); S.have.set('car.shock.3', [geo(4)]); S.want('film.arm', 0, 5); S.want('tree', 0, 5); S.forget('film.');
    assert([...S.have.keys()].join() === 'car.shock.3', 'the wrong models were kept'); assert(freed.sort().join() === 'b1,b2,b3,v1,v2,v3', 'freed ' + freed); assert([...S.wants.keys()].join() === 'tree/0', 'it still asks for film models');
    S.sent = new Map([['film.base/0', {}], ['tree/1', {}]]); S.gl.isContextLost = () => { throw new Error('kept a model that came too late'); }; S.forget('film.'); S.put('film.base', 0, {}); assert(S.sent.has('tree/1'), 'it forgot a model the board is waiting for');
  });

  await check('every blow in the picture is heard when it is seen', () => {
    const L = score(), when = w => L.filter(e => e[1] === w).map(e => e[0]), on = (w, times) => { const have = when(w); for (const t of [times].flat()) assert(have.some(h => Math.abs(h - t) < 1e-6), `no ${w} at ${t}, only at ${have.slice(0, 5)}`); };
    on('flare', HITS.flare); on('signal', HITS.signal); on('burst', HITS.burst); on('slam', HITS.slam); on('tank gun', HITS.tankGun); on('gun', HITS.guns); on('shell', HITS.shell); on('footstep', HITS.steps); on('lamp', HITS.lamp); on('it all drops', HITS.drop); on('wobble', HITS.wobble); on('tik', HITS.tik); on('title', HITS.title); on('bomb falls', HITS.bomb); on('thunder', HITS.thunder); on('beam', HITS.beam); on('volley', HITS.volley); on('bomb', HITS.fall);
    assert(L.every((e, i) => e[0] >= 0 && e[0] < LENGTH && (!i || e[0] >= L[i - 1][0])), 'out of order or outside the film'); assert(!L.some(e => e[0] > HITS.slow && e[0] < HITS.lamp - 0.5 && !['footstep', 'debris slows'].includes(e[1])), 'something breaks the silence before the lamp'); return `${L.length} sounds`;
  });

  // On a phone's small speaker the low notes drop out and these are all that is left.
  await check('nothing in the film chirps: only the music plays high notes', () => {
    const wrong = new Map(), b = Object.assign(Object.create(Band.prototype), { c: { currentTime: 0 }, mus: 'music', snd: 'sound', gain: () => ({ gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {} } }), swell: { gain: { setValueAtTime() {}, linearRampToValueAtTime() {} } }, near: 'near', deaf() {} }); let cue = ''; const no = why => wrong.set(cue, why);
    b.voice = (type, f0, f1, t, d, v, o = {}) => { if (o.bus !== b.mus && Math.max(f0, f1) > 500) no(`a note at ${Math.round(Math.max(f0, f1))} Hz`); };
    b.air = (t, d, f0, f1, v, o = {}) => { if (o.bus === b.mus) return; const top = Math.max(f0, f1), q = o.type ? 0 : o.q ?? 0.8; if (top > 1000 && q > 1.2) no(`noise that whistles at ${top} Hz`); if (top > 1000 && o.beat > 2) no(`trembling at ${o.beat} a second, ${top} Hz`); if (d < 0.2 && q > 1 && Math.max(f0 / f1, f1 / f0) > 1.5) no(`noise that slides from ${Math.round(f0)} to ${Math.round(f1)} Hz`); };
    for (const [t, what, play] of score()) { cue = what; play(b, t); } assert(!wrong.size, [...wrong].map(([k, v]) => `${k}: ${v}`).join('; '));
  });

  await check('the bomb is heard falling until it lands, and thunder follows its lightning', () => {
    assert(HITS.fall === CUTS[N.down - 1].at, 'the bomb does not land on the cut'); assert(HITS.bomb > HITS.planes[2] - 0.5 && HITS.bomb < HITS.fall - 1, 'the fall does not lead up to it'); assert(shotAt(HITS.bomb).n === N.sky, 'the bomb falls in another shot'); assert(HITS.lightning > LAMP_ON && HITS.thunder > HITS.lightning && HITS.thunder - HITS.lightning < 2, 'thunder without its lightning');
  });

  await check('the last picture of the film is the title screen seen by its own camera', () => {
    const SE = Math.sin(47 * Math.PI / 180), was = { ...title }, s = SHOTS[N.last]; let worst = 0;
    try { for (const [vw, vh] of [[46, 26], [18, 39], [60, 25]]) {
      Object.assign(title, { x: 2.5, y: -1.2, wide: vw }); const L = lensOf(s.frame(s.d, vw / vh), vw / vh);
      for (const [a, b] of [[0, 0], [0.9, 0.9], [-0.9, 0.9], [-0.9, -0.9], [0.9, -0.9]]) { const p = [title.x + a * vw / 2, title.y + b * vh / 2 / SE, 0], q = [0, 1, 3].map(r => L.VP[r] * p[0] + L.VP[4 + r] * p[1] + L.VP[8 + r] * p[2] + L.VP[12 + r]); worst = Math.max(worst, Math.abs(q[0] / q[2] - a), Math.abs(q[1] / q[2] - b)); }
    } } finally { Object.assign(title, was); }
    assert(worst < 0.03, `the board jumps by ${(worst * 50).toFixed(1)}% of the screen when the game takes over`); return `within ${(worst * 50).toFixed(1)}% of the screen`;
  });

  await check('the name under the soldier fits the picture, wide and upright', () => {
    const s = SHOTS[N.last], O = [0, 0, 0], RIM = 11.6 / 40; for (const asp of [2.39, 1.78, 1.33, 0.75, 0.46]) for (let u = 2.1; u < 3; u += 0.2) {
      let M = null; const put = () => 0; put.on = () => 0; s.live(Object.assign((k, at, o) => { if (k === 'film.under') M = { at, o }; }, { on: () => 0 }), u, 50 + u); const L = lensOf(s.frame(u, asp), asp, O);
      for (const a of [-1, 1]) for (const b of [-1, 1]) { const y = M.o.yaw, p = [M.at[0] - Math.sin(y) * a * RIM * 0.95, M.at[1] + Math.cos(y) * a * RIM * 0.95, M.at[2] + b * RIM * 0.95], q = [0, 1, 3].map(r => L.VP[r] * p[0] + L.VP[4 + r] * p[1] + L.VP[8 + r] * p[2] + L.VP[12 + r]); assert(Math.abs(q[0] / q[2]) < 0.98 && Math.abs(q[1] / q[2]) < 0.98, `cut off at ${asp} to 1 after ${u.toFixed(1)} s`); }
    }
  });

  await check('no ember floats between the lens and what it is looking at', () => {
    for (const n of ACTS.night) for (let u = 0; u < CUTS[n - 1].d; u += 0.15) {
      const s = SHOTS[n], f = s.frame(u, 2.39, CUTS[n - 1].at + u), far = Math.hypot(...f.focus.at.map((q, i) => q - f.eye[i])), put = (k, at, o) => { if (k !== 'film.spark.dot' || Math.max(...o.tint) < 0.4) return; const d = Math.hypot(...at.map((q, i) => q - f.eye[i])); assert(d > far * 0.5, `shot ${n} after ${u.toFixed(2)} s: a coal ${(d / far).toFixed(2)} of the way`); };
      if (n === 1) continue; put.on = () => 0; s.live(put, u, CUTS[n - 1].at + u, f);   // the star shell in shot 1 drips its own sparks
    }
  });

  await check('the close-up is sharp on his eyes, before the focus goes to his friend and after it comes back', () => {
    const s = SHOTS[N.him], at = CUTS[N.him - 1].at; for (const u of [0.4, 0.8, 3.0, 3.4, 3.9]) { const f = s.frame(u, 2.39, at + u), d = f.aim.map((q, i) => q - f.eye[i]), l = Math.hypot(...d), deep = p => p.reduce((t, q, i) => t + (q - f.eye[i]) * d[i] / l, 0); let n = 0; const put = () => 0; put.on = (k, M) => { if (k !== 'film.eye') return; n++; const off = Math.abs(deep([M[3], M[7], M[11]]) - deep(f.focus.at)); assert(off < 0.12, `after ${u} s the focus is ${off.toFixed(2)} tiles off his eyes`); }; s.live(put, u, at + u, f); assert(n === 2, 'no eyes'); }
  });

  await check('nothing stands right in front of the lens while the two of them are in the picture', () => {
    for (const n of [N.hit, N.click, N.back]) for (let u = 0; u < CUTS[n - 1].d; u += 0.1) { const f = SHOTS[n].frame(u, 2.39, CUTS[n - 1].at + u), d = f.aim.map((q, i) => q - f.eye[i]), l = Math.hypot(...d); const put = (k, at) => { if (!/jack|match|twig|wire/.test(k)) return; const w = at.map((q, i) => q - f.eye[i]), z = w.reduce((t, q, i) => t + q * d[i] / l, 0); assert(z < -0.6 || Math.hypot(...w) > 1.4, `shot ${n} after ${u.toFixed(1)} s: ${k} is ${Math.hypot(...w).toFixed(2)} tiles from the lens`); }; put.on = () => 0; SHOTS[n].still(put); }
  });

  await check('every model a shot shows, however briefly, was asked for before the shot', () => {
    for (let n = 1; n <= CUTS.length; n++) {
      const s = SHOTS[n], seen = us => { const K = new Set(), put = k => { K.add(k); }; put.on = k => K.add(k); for (const u of us) s.live(put, u, CUTS[n - 1].at + u, s.frame(u, 1.78, CUTS[n - 1].at + u)); return K; }, fine = []; for (let u = 0; u < s.d; u += 1 / 60) fine.push(u);
      const asked = seen(moments(s)), missed = [...seen(fine)].filter(k => !asked.has(k)); assert(!missed.length, `shot ${n} never asked for ${missed.join(', ')}`);
    }
  });

  await check('the lighter settings never wait for the finest figures', () => {
    const finest = step => { const f = Object.create(Film.prototype); f.step = step; return ['film.hero', 'film.head', 'film.face', 'film.body.run'].map(k => f.level(k, 40)); };
    assert(finest(0).every(l => l === 0), 'full gets them'); for (const step of [2, 3]) assert(finest(step).every(l => l > 0), `step ${step} asks for levels ${finest(step)}`);
  });

  await check('the bomb arrives nose first in the middle of the picture', () => {
    const s = SHOTS[N.sky], O = [0, 0, 0], at = CUTS[N.sky - 1].at; for (const asp of [2.39, 1.78, 0.46]) for (const u of [3.5, 3.7, 3.95]) {
      let B = null; const put = (k, at, o) => { if (k === 'film.bomb') B = { at, o }; }; put.on = () => 0; const f = s.frame(u, asp, at + u); s.live(put, u, at + u, f); const L = lensOf(f, asp, O), q = [0, 1, 3].map(r => L.VP[r] * B.at[0] + L.VP[4 + r] * B.at[1] + L.VP[8 + r] * B.at[2] + L.VP[12 + r]);
      assert(Math.abs(q[0] / q[2]) < 0.4 && Math.abs(q[1] / q[2]) < 0.45, `off to one side at ${asp} to 1 after ${u} s: ${(q[0] / q[2]).toFixed(2)}, ${(q[1] / q[2]).toFixed(2)}`);
    }
  });

  // everything a shot puts down at a moment, as [model, middle in tiles]
  const props = (n, u, out = []) => { const s = SHOTS[n], put = (k, at) => { out.push([k, at]); return 0; }; put.on = (k, m) => out.push([k, [m[3], -m[7] / Math.sin(47 * Math.PI / 180), m[11] / 40]]); s.still(put, s.frame(0, 2.39)); s.live(put, u, CUTS[n - 1].at + u, s.frame(u, 2.39, CUTS[n - 1].at + u)); return out; }, has = (n, u, k) => props(n, u).some(p => p[0] === k);

  await check('the friend with the red scarf is there from the line to the last picture', () => {
    for (const n of [N.line, N.him, N.over, N.charge, N.light, N.down, ...ACTS.lamp, N.hit]) for (const u of [0.1, CUTS[n - 1].d / 2, CUTS[n - 1].d - 0.1]) assert(has(n, u, 'film.scarf'), `${CUTS[n - 1].name}: no scarf after ${u.toFixed(1)} s`);
    for (const n of [N.hit, ...ACTS.lamp]) assert(has(n, 0.5, 'film.mate'), `${CUTS[n - 1].name}: he is not lying there`);
  });

  await check('the men stay where they stood when the lamp comes on', () => {
    // the lamp shots happen on the game's own table, which has its middle elsewhere: whatever a shot puts down has to move there with it
    const O = [3.5, -2.25, 0.4], f = Object.create(Film.prototype), a = f.collector([0, 0, 0]), b = f.collector(O); for (const c of [a, b]) { SHOTS[N.click].still(c.put, SHOTS[N.click].frame(0, 2.39)); SHOTS[N.click].live(c.put, 0.5, CUTS[N.click - 1].at + 0.5); }
    const step = i => [3, 7, 11].map(k => b.list[i].m[k] - a.list[i].m[k]), first = step(a.list.findIndex(p => p.key === 'film.hero')); assert(Math.abs(first[0] - O[0]) < 1e-3, 'the hero himself did not move'); const left = new Set(); a.list.forEach((p, i) => { if (step(i).some((v, k) => Math.abs(v - first[k]) > 1e-3)) left.add(p.key); }); assert(!left.size, `left behind: ${[...left].join(', ')}`);
  });

  await check('he holds out his hand to his friend, and they do not quite reach each other', () => {
    for (const n of [N.hit, ...ACTS.lamp]) { const [a, b] = hands(n, 0); const d = Math.hypot(...a.map((v, i) => v - b[i])) * 40; assert(d > 2 && d < 9, `${CUTS[n - 1].name}: their hands are ${d.toFixed(1)} mm apart`); }
  });

  await check('every light in the war is still on the table when the lamp comes on', () => {
    for (const n of ACTS.lamp) assert(has(n, 0.5, 'film.torch'), `${CUTS[n - 1].name}: the searchlight is gone`); const t = props(N.click, 0.5).find(p => p[0] === 'film.torch')[1], war = SHOTS[N.light].frame(1, 2.39); assert(Math.hypot(war.cone[0] - t[0], war.cone[1] - t[1], war.cone[2] - t[2]) < 3.2, 'the searchlight shone from somewhere else');
  });

  await check('the searchlight finds the lens on the beat', () => {
    const off = u => { const f = SHOTS[N.light].frame(u, 2.39), d = f.eye.map((v, i) => v - f.cone[i]), l = Math.hypot(...d), a = Math.hypot(...f.coneAim); return Math.acos(Math.min(1, d.reduce((s, v, i) => s + v * f.coneAim[i], 0) / l / a)) / f.cone[3]; }, hit = HITS.beam - CUTS[N.light - 1].at; assert(off(hit) < 0.35, `it misses by ${off(hit).toFixed(2)} of its width`); assert(off(0.1) > 1.2, 'it is there from the start');
  });

  await check('the war and the toys play one tune, in the minor and then the major', () => {
    const a = tune(WAR.root, [0, 2, 3, 5, 7, 8, 10], 0, 0.5), b = tune(TOYS.root, [0, 2, 4, 5, 7, 9, 11], 0, 0.5); assert(a.length === b.length && a.every((n, i) => n.t === b[i].t && n.d === b[i].d), 'the rhythm changed'); for (let i = 1; i < a.length; i++) assert(Math.sign(a[i].n - a[i - 1].n) === Math.sign(b[i].n - b[i - 1].n), 'the shape changed');
    assert(b[2].n - b[0].n === 7 && b[1].n - b[0].n === 4 && a[1].n - a[0].n === 3, 'not minor and major'); assert(a.at(-1).t + a.at(-1).d === 8, 'not four bars');
  });
}
