// The checks for the tutorial's lessons: a player who does what each step asks, and nothing else, gets to the end.
// Called from tests/run.mjs.
import { LESSONS } from '../src/ui/lessons.js';
import { step } from '../src/sim/sim.js';
import { validate } from '../src/sim/commands.js';
import { BUILDINGS, ROLE_INFO, TICK_RATE, UNIT_NAMES } from '../src/config.js';

// Stands in for the coach on screen: the same few things the steps ask of it.
function pupil(lesson, touch = false) {
  const st = lesson.build(), t = { st, me: 1, spots: st.tutorial, sent: {}, picked: new Set(), queue: [], refused: [],
    get N() { return st.nations[1]; }, name: rid => st.map.regions[rid].name, mine: () => st.squads.filter(q => q.n === 1 && !q.militia),
    send(c) { t.sent[c.type] = (t.sent[c.type] || 0) + 1; t.queue.push({ ...c, p: 1 }); },
    ensure(cost) { const add = {}; for (const k of ['food', 'wood', 'gold']) if ((cost[k] || 0) > t.N.res[k]) add[k] = Math.ceil(cost[k] - t.N.res[k] + 10); if (Object.keys(add).length) t.send({ type: 'grant', ...add }); },
    start(s) { t.step = s; if (s.enter) s.enter(); t.run(0.2); },
    run(seconds, until = () => false) { for (let i = 0; i < seconds * TICK_RATE; i++) { if (until()) return true; if (i % 5 === 0 && t.step && t.step.keep) t.step.keep(); const cmds = t.queue; t.queue = []; for (const c of cmds) { const why = c.type === 'grant' ? null : validate(st, c); if (why) t.refused.push(`${c.type}: ${why}`); } step(st, cmds); } return until(); } };
  t.steps = lesson.steps(t, touch); return t;
}
const kind = role => q => q.role === role, at = (t, rid) => { const M = t.st.map.regions[rid]; return { x: M.cx, y: M.cy }; };
const order = (t, squads, rid) => t.send({ type: 'order', squads: squads.map(q => q.id), ...at(t, rid) });
const ready = (t, kind) => { const up = t.run(30, () => t.st.regions[t.spots.home].buildings.includes(kind)); t.run(0.5); return up; };
const troops = t => t.mine().filter(q => !q.ship && !q.air), recruit = (t, role, region) => t.send({ type: 'recruit', region, role });
// What the player does at each step.
const DO = {
  pick: t => t.picked.add(t.mine()[0].id), order: t => order(t, [t.mine()[0]], t.N.capital), army: t => t.mine().forEach(q => t.picked.add(q.id)),
  claim: t => t.send({ type: 'claim', region: t.spots.claim }), income: () => {}, barracks: t => t.send({ type: 'build', region: t.spots.claim, kind: 'barracks' }),
  raise: t => { recruit(t, 'line', t.N.capital); recruit(t, 'shock', t.N.capital); }, bandits: t => { t.run(30); order(t, troops(t), t.spots.camp); }, age: t => t.send({ type: 'age' }),
  harbour: t => t.send({ type: 'build', region: t.spots.home, kind: 'harbour' }), patrol: t => { ready(t, 'harbour'); recruit(t, 'patrol', t.spots.home); }, blockade: t => order(t, t.mine().filter(kind('patrol')), t.spots.target),
  gunship: t => recruit(t, 'gunship', t.spots.home), shell: t => order(t, t.mine().filter(kind('gunship')), t.spots.target), cross: t => order(t, troops(t), t.spots.target), land: () => {},
  airfield: t => t.send({ type: 'build', region: t.spots.home, kind: 'airfield' }), bomber: t => { ready(t, 'airfield'); recruit(t, 'bomber', t.spots.home); },
  bomb: t => { const q = t.st.squads.find(o => o.id === t.spots.guns); t.send({ type: 'order', squads: t.mine().filter(kind('bomber')).map(o => o.id), x: q.x, y: q.y, target: q.id }); },
  fighter: t => recruit(t, 'fighter', t.spots.home), raid: () => {}, take: t => order(t, troops(t), t.spots.target),
};

export async function lessonChecks(check, assert) {
  for (const lesson of LESSONS) await check(`${lesson.name}: doing what each step asks finishes it`, () => {
    const t = pupil(lesson); let asked = 0, slow = ['', 0];
    for (const [i, s] of t.steps.entries()) {
      if (s.skipIf && s.skipIf()) assert(false, `"${s.id}" would be skipped on this map`);
      t.start(s); assert(!s.done(), `"${s.id}" counts as done before the player does anything`);
      if (s.war) return `${i} steps in ${Math.round(asked)} s, then a war`;   // the last step of the first lesson is a small match of its own
      assert(DO[s.id], `nobody knows how to do "${s.id}"`); const from = t.st.tick; DO[s.id](t); assert(t.run(100, () => s.done()), `"${s.id}" never finishes; refused: ${t.refused.join('; ') || 'nothing'}`);
      const took = (t.st.tick - from) / TICK_RATE; asked += took; if (took > slow[1]) slow = [s.id, took]; assert(!t.refused.length, `the game refuses what "${s.id}" asks for: ${t.refused[0]}`); assert(!t.st.over, `the match ends at "${s.id}"`);
    }
    assert(slow[1] < 45, `"${slow[0]}" keeps the player waiting for ${Math.round(slow[1])} s`); return `${t.steps.length} steps in ${Math.round(asked)} s, the longest ${slow[0]} with ${Math.round(slow[1])} s`;
  });

  await check('ships and planes: every kind of ship and plane has its step, and nobody is told to press a key that does something else', () => {
    const all = LESSONS.map(l => pupil(l)), said = t => t.steps.map(s => s.text).join(' '), words = all.map(said).join(' ');
    for (const k of ['patrol', 'gunship']) assert(words.includes(UNIT_NAMES[k][0]), `no word of the ${UNIT_NAMES[k][0]}`); for (const k of ['fighter', 'bomber']) assert(words.includes(UNIT_NAMES[k][2]), `no word of the ${UNIT_NAMES[k][2]}`); for (const k of ['harbour', 'airfield']) assert(words.includes(BUILDINGS[k].name), `no word of the ${BUILDINGS[k].name}`);
    const keys = { ...Object.fromEntries(Object.entries(BUILDINGS).map(([k, b]) => [k, b.key])), ...Object.fromEntries(Object.entries(ROLE_INFO).map(([k, r]) => [k, r.key])) };
    for (const t of all) for (const s of t.steps) if (keys[s.id]) assert(s.text.includes(`<b>${keys[s.id]}</b>`), `"${s.id}" does not name its key, ${keys[s.id]}`);
    for (const l of LESSONS) for (const s of pupil(l, true).steps) { assert(!/click|<b>[A-Z0-9]<\/b>|undefined/i.test(s.text), `a phone is told: ${s.text}`); assert(s.title && s.text && !/[—–]/.test(s.text), `"${s.id}" has no proper text`); }
  });

  await check('on a phone, squads that may be off screen are picked with the counts at the top', () => {
    const pick = { blockade: 'selships', shell: 'selships', cross: 'selall', bomb: 'selplanes', take: 'selall' }; let n = 0;
    for (const l of LESSONS) for (const s of pupil(l, true).steps) if (pick[s.id]) { n++; assert((s.highlight || '').includes(pick[s.id]) && / count<\/b>/.test(s.text), `"${s.id}" leaves the player looking for the squads: ${s.text}`); }
    assert(n === Object.keys(pick).length, 'a step is missing');
  });

  await check('a player who takes their time loses nothing, and an empty purse never stops a lesson', () => {
    for (const l of LESSONS.slice(1)) {
      const t = pupil(l), men = () => t.st.soldiers.filter(s => s.n === 1 && s.hp > 0).length, had = men(), gold = t.N.res.gold; t.run(150);
      assert(men() >= had, `${l.name}: ${had - men()} soldiers are lost while the player reads`); assert(t.N.res.gold > gold, `${l.name}: gold falls from ${Math.round(gold)} to ${Math.round(t.N.res.gold)}`);
      for (const s of t.steps) {
        t.start(s); const buy = /"(build|recruit)"/.test(s.highlight || ''); if (s.id === 'patrol') ready(t, 'harbour'); if (s.id === 'bomber') ready(t, 'airfield');
        if (buy) { for (const k in t.N.res) t.N.res[k] = 0; assert(s.keep, `${l.name}: nobody pays for "${s.id}"`); t.run(0.2); }
        DO[s.id](t); assert(t.run(100, () => s.done()), `${l.name}: "${s.id}" never finishes`);
        if (buy) { const gold = t.N.res.gold; t.run(1); assert(t.N.res.gold < gold + 20, `${l.name}: "${s.id}" goes on paying once it is bought`); }
      }
    }
  });

  await check('skipping steps, or taking the town before being asked to, leaves nobody stuck', () => {
    for (const l of LESSONS.slice(1)) {
      const t = pupil(l), last = t.steps[t.steps.length - 1], site = l.id === 'ships' ? 'harbour' : 'airfield'; for (const s of t.steps) { t.start(s); if (s !== last && s.id !== site) { for (const k in t.N.res) t.N.res[k] = 0; t.run(1.5); } }
      if (l.id === 'ships') { for (const k in t.N.res) t.N.res[k] = 0; t.run(1.5); DO.harbour(t); assert(ready(t, 'harbour'), `no Harbour: ${t.refused.join('; ')}`); } order(t, troops(t), t.spots.target);
      assert(t.run(150, () => last.done()), `${l.name}: the last step can't be done after skipping the others`);
      const u = pupil(l); assert(!l.won(u), `${l.name} is won at the start`); u.st.regions[u.spots.target].owner = 1; assert(l.won(u), `${l.name} goes on after its town is taken`);
    }
  });

  await check('every step lasts long enough to be read when it finishes by itself', () => {
    for (const l of LESSONS) { const t = pupil(l); for (const s of t.steps) { t.start(s); if (s.war) break; const by = t.st.tick; if (String(DO[s.id]) === '() => {}') { assert(t.run(100, () => s.done()), `"${s.id}" never finishes`); const took = (t.st.tick - by) / TICK_RATE, words = s.text.replace(/<[^>]*>/g, '').split(' ').length; assert(took > words / 4, `"${s.id}" is gone after ${took.toFixed(1)} s, with ${words} words to read`); } else { DO[s.id](t); t.run(100, () => s.done()); } } }
  });

  await check('the enemy bomber that comes over is met by the player\'s own fighter', () => {
    const t = pupil(LESSONS.find(l => l.id === 'planes')); for (const s of t.steps) { t.start(s); if (s.id === 'raid') break; DO[s.id](t); assert(t.run(100, () => s.done()), `"${s.id}" never finishes`); }
    const foe = t.spots.foe, up = () => t.st.squads.find(q => q.n === foe && q.role === 'bomber' && q.st === 'out'); assert(t.run(15, up), 'no bomber comes'); const raider = up(), from = t.st.tick; const town = t.st.regions[t.spots.home];
    assert(t.run(40, () => !t.st.squads.includes(raider)), 'the bomber gets away'); assert(t.st.tick - from > 2 * TICK_RATE, `it is shot down after ${(t.st.tick - from) / TICK_RATE} s, before anybody sees it`); assert(town.owner === 1 && town.buildings.includes('airfield'), 'the player lost the Airfield'); assert(t.mine().some(kind('fighter')), 'the Fighter was lost');
  });
}
