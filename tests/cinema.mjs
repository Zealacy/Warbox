// The opening film: when it plays, how it is cut, and that every shot can be drawn. Run by tests/run.mjs.
import { FILM } from '../src/cinema/cast.js';
import { STANCE, STRIDE, footAt, legs } from '../src/cinema/walk.js';
import { cooked, recipe } from '../src/render3d/recipes.js';
import { ACTS, BEAT, CUTS, HITS, LAMP_ON, LENGTH, STEPS, framed, haveSeen, markSeen, pace, shotAt, wantsFilm } from '../src/cinema/cuts.js';
import { SHOTS, lean } from '../src/cinema/shots.js';
import { height as clayHeight } from '../src/cinema/clay.js';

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

  await check('the cut: thirteen shots, under a minute, every cut on the beat', () => {
    assert(CUTS.length === 13, `${CUTS.length} shots`); assert(LENGTH < 60 && LENGTH > 40, `${LENGTH} s long`); let t = 0;
    for (const c of CUTS) { assert(c.at === t, `shot ${c.n} starts at ${c.at}, not ${t}`); assert(c.d >= 2, `shot ${c.n} is too short to read`); assert(Number.isInteger(c.at / BEAT), `shot ${c.n} is off the beat`); t += c.d; }
    assert(t === LENGTH, 'the shots do not fill the film');
    assert(shotAt(0).n === 1 && shotAt(LENGTH - 0.01).n === 13 && shotAt(LENGTH + 5).n === 13 && shotAt(-1).n === 1, 'the ends are wrong');
    for (const c of CUTS) { assert(shotAt(c.at).n === c.n, `at ${c.at} s the film shows shot ${shotAt(c.at).n}`); assert(Math.abs(shotAt(c.at + 1).u - 1) < 1e-9, 'shot time is off'); }
    assert(shotAt(LAMP_ON).n === 10 && shotAt(LAMP_ON).u === 0, 'the lamp is not lit on the cut'); assert(ACTS.night.every(n => n < 10) && ACTS.lamp.every(n => n >= 10), 'night and lamplight are mixed up');
    const all = Object.values(HITS).flat(); assert(all.length > 8 && all.every(h => h >= 0 && h < LENGTH), 'a hit falls outside the film');
    assert(HITS.guns.length === 3 && HITS.guns.every(h => shotAt(h).n === 8 && Number.isInteger(h / BEAT)), 'the guns do not fire on the beat'); assert(HITS.shell === CUTS[8].at, 'the shell does not land on the cut');
    return `${LENGTH} s`;
  });

  await check('the picture is wide on a wide screen and fills an upright phone', () => {
    const f = (w, h) => framed(w, h), fits = (w, h) => { const r = f(w, h); assert(r.x >= 0 && r.y >= 0 && r.x + r.w <= w && r.y + r.h <= h && r.w > 0 && r.h > 0, `off the screen at ${w} by ${h}`); return r.w / r.h; };
    assert(Math.abs(fits(1920, 1080) - 2.39) < 0.02, 'not wide on a desktop'); assert(Math.abs(fits(3440, 1440) - 2.39) < 0.02, 'wrong on a very wide screen'); assert(Math.abs(fits(844, 390) - 844 / 390) < 0.02, 'a phone on its side loses height');
    const p = f(390, 844); assert(p.w === 390 && p.h === 844, 'black bars on an upright phone'); assert(fits(820, 1180) < 1, 'a tablet held upright got the wide picture'); fits(1024, 768); fits(300, 200);
  });

  await check('the film gets lighter until it runs smoothly, and never drops below the last step', () => {
    for (let i = 1; i < STEPS.length; i++) assert(STEPS[i].pixels < STEPS[i - 1].pixels && STEPS[i].air <= STEPS[i - 1].air && STEPS[i].blur <= STEPS[i - 1].blur, `step ${i} is not lighter`);
    assert(pace(0, 14) === 0, 'it gave up quality it could afford'); assert(pace(0, 40) > 0, 'it stayed slow'); assert(pace(0, 400) === STEPS.length - 1, 'a very slow device was not taken all the way down'); assert(pace(STEPS.length - 1, 900) === STEPS.length - 1, 'it fell off the end');
    let s = 0; for (let k = 0; k < 9; k++) s = pace(s, 30); assert(s > 0, 'a film at 33 pictures a second was left alone on a fast step');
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
    assert(SHOTS.length === CUTS.length + 1, `${SHOTS.length} shots drawn for a cut of ${CUTS.length} and the wall switch`); const bad = new Set(); let most = 0;
    for (const s of SHOTS) for (const asp of [2.39, 0.46]) {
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
    const at = t => lean(t - CUTS[12].at), flat = at(HITS.tik + 1.5); assert(at(CUTS[12].at) === 0 && at(HITS.wobble - 0.01) === 0, 'he starts to fall too early'); assert(at(HITS.tip) < 0.3, 'he is over before he tips'); assert(flat > 1.3, 'he never lies down');
    for (let t = HITS.tip; t < HITS.tik - 0.02; t += 0.01) assert(at(t + 0.01) >= at(t) - 1e-9 && at(t) < flat, 'he does not fall in one go'); assert(Math.abs(at(HITS.tik) - flat) < 0.02, 'he does not land on the beat'); for (let t = HITS.tik; t < 56; t += 0.01) assert(at(t) <= flat + 1e-4, 'he falls through the table');
  });
}
