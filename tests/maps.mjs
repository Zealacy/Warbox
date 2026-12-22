// The checks for built-in map generation and for custom maps: their code, their borders and rules, and playing on them.
import { deepStrictEqual } from 'node:assert';
import { createHash } from 'node:crypto';
import { generateMap } from '../src/sim/mapgen.js';
import { mirrorsOf } from '../src/sim/regions.js';
import { encodeMap, decodeMap, findCode, seal, cleanText, MapError, MAP_LIMITS, mirrorTown, mapFault } from '../src/sim/mapcode.js';
import { buildMap, customMap, mapPrint, blankMap, fromGenerated } from '../src/sim/custommap.js';
import { mapProblems, playable, onlineMode } from '../src/sim/mapcheck.js';
import { createMatch, previewMatch, step } from '../src/sim/sim.js';
import { mapLink, mapFile, takeMap, takeFile, LINK_LIMIT, FILE_LIMIT } from '../src/client/maps.js';
import { Draft, BRUSHES, SIZES } from '../src/editor/draft.js';
import { serialize, deserialize, checksum } from '../src/sim/state.js';
import { T, TICK_RATE, MAP_SIZES, MOVE_COST } from '../src/config.js';

const TYPES = ['continent', 'highlands', 'rivers', 'islands'];
const SYM = { duel: 'rot180', teams: 'mirror4' }, SEATS = { small: 3, medium: 4, large: 8, huge: 8, duel: 2, teams: 4 };
const generated = (size, type, seed) => generateMap({ seed, size, type, symmetry: SYM[size] || null, players: SEATS[size] });
export const customAIs = m => m.nations.map((N, k) => ({ name: 'N' + (k + 1), color: N.color, team: k + 1, ai: { personality: N.who, difficulty: N.hard } }));
export const play = (st, ticks) => { for (let i = 0; i < ticks && !st.over; i++) step(st, null); return st; };
// a small fixed random source, so a failure can be repeated
const dice = seed => () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;

// A map painted by hand, as the editor would leave it: two islands, a river, hills, and three nations.
export function paintedMap() {
  const m = blankMap('small', null, T.WATER, 3), { w } = MAP_SIZES.small, at = (x, y) => y * w + x;
  const box = (x0, y0, x1, y1, t) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m.tiles[at(x, y)] = t; };
  box(3, 3, 34, 36, T.PLAINS); box(8, 5, 14, 14, T.FOREST); box(20, 22, 27, 30, T.HILLS); box(17, 10, 18, 20, T.MOUNTAIN);
  box(3, 19, 16, 19, T.WATER);   // a river to the west coast
  box(41, 6, 54, 32, T.PLAINS); box(46, 12, 50, 18, T.FOREST);
  const town = (x, y, more = {}) => ({ i: at(x, y), res: '', rich: false, slots: 1, camp: false, archers: false, cap: 0, nm: x * 7 + y, ...more });
  m.towns = [town(8, 9, { cap: 1 }), town(28, 9, { rich: true, res: 'gold' }), town(8, 28), town(26, 26, { cap: 2 }), town(24, 16, { camp: true, archers: true, slots: 3 }), town(15, 33),
    town(48, 10, { cap: 3 }), town(47, 25, { slots: 2 })].sort((a, b) => a.i - b.i);
  m.name = 'Two Shores & <b>more</b>'; m.intro = 'Ærø "holds" the west — 東の島 waits.';
  m.nations[1].color = 7; m.nations[2].hard = 'hard'; m.nations[2].who = 'merchant';
  return m;
}

// Built-in maps as they were before the map maker (2.14.1): the start of a hash of everything in the map.
const BUILT_IN = {
  'small continent keep': 'a17078aac905', 'small highlands keep': '6555f95e548d', 'small rivers keep': '371871c3a527', 'small islands keep': 'd61d37361a55',
  'medium continent keep': '335351b87c7e', 'medium highlands keep': '7e77b237222f', 'medium rivers keep': 'c39d6f74a5b6', 'medium islands keep': '996d862b220c',
  'large continent keep': '3fd4828ca1f3', 'large highlands keep': 'ad357dc07579', 'large rivers keep': '803d937e795b', 'large islands keep': 'b7e351fbaff4',
  'huge continent keep': '9ede3f7c40d8', 'huge highlands keep': '63a4b5973f6c', 'huge rivers keep': 'df763f15cad7', 'huge islands keep': '3ca8fe90954d',
  'duel continent keep': '2221d742b7bf', 'duel highlands keep': 'f0517266535f', 'duel rivers keep': '5605c0d13715', 'duel islands keep': '813e4593a099',
  'teams continent keep': '1fe9e3b610a7', 'teams highlands keep': 'fdef2d9519c0', 'teams rivers keep': 'a3f3ad1ba7a2', 'teams islands keep': 'c97a4d5572c2',
};
const printOf = m => createHash('sha1').update(JSON.stringify(m, (k, v) => ArrayBuffer.isView(v) ? Array.from(v) : v)).digest('hex').slice(0, 12);

export async function mapChecks(check, assert) {
  const refused = (code, what) => {
    try { decodeMap(code); } catch (e) { assert(e instanceof MapError && e.message.length > 10, `${what}: refused without a proper reason (${e.stack})`); return e.message; }
    throw new Error(`${what}: accepted`);
  };

  await check('built-in maps generate exactly as before the map maker', () => {
    for (const [key, print] of Object.entries(BUILT_IN)) {
      const [size, type, seed] = key.split(' ');
      assert(printOf(generated(size, type, seed)) === print, `${key} changed`);
    }
    return `${Object.keys(BUILT_IN).length} maps`;
  });

  await check('a custom map survives export and import unchanged', () => {
    const maps = [paintedMap(), blankMap('huge', null, T.PLAINS), blankMap('teams', 'mirror4', T.WATER)]; let longest = 0;
    for (const size of Object.keys(MAP_SIZES)) for (const type of TYPES) maps.push(fromGenerated(generated(size, type, 'io'), `${type} ${size}`));
    // every kind of ground at random, every town slot used, the longest texts and the furthest settings
    const r = dice(5), wild = blankMap('huge', null, T.PLAINS, 8), { w, h } = MAP_SIZES.huge;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) wild.tiles[y * w + x] = 1 + Math.floor(r() * 6);
    for (let i = 0; wild.towns.length < MAP_LIMITS.towns; i += 1 + Math.floor(r() * 100)) if (MOVE_COST[wild.tiles[i]]) wild.towns.push({ i, res: ['', 'food', 'wood', 'gold'][i % 4], rich: i % 3 === 0, slots: 1 + i % 3, camp: i % 5 === 0, archers: i % 10 === 0, cap: 0, nm: i % 1500 });
    wild.name = '島'.repeat(MAP_LIMITS.name); wild.intro = '🏰'.repeat(MAP_LIMITS.intro);
    Object.assign(wild.rules, { age: 3, food: 5000, wood: 0, gold: 10, army: [4, 4, 4, 4], goal: 'endless', war: 60 }); wild.nations.forEach((N, k) => { N.side = k % 5; N.color = 8 - k; });
    maps.push(wild);
    for (const m of maps) {
      const code = encodeMap(m), back = decodeMap(code);
      deepStrictEqual(back, m); assert(encodeMap(back) === code, `${m.name}: a second export differs`);
      assert(findCode(`Try my map!\nhttps://example.org/Warbox/#map=${code}\nHave fun`) === code, 'the code was not found in a message');
      assert(findCode(code.replace(/(.{60})/g, '$1\n')) === code, 'a code broken over lines was not read');
      longest = Math.max(longest, code.length);
    }
    assert(encodeMap(wild).length < MAP_LIMITS.code, 'the most detailed map does not fit');
    return `${maps.length} maps, the longest code ${longest} characters`;
  });

  await check('broken and hostile maps are refused with a reason', () => {
    const good = encodeMap(paintedMap()), body = good.slice(5, -6);
    const why = new Set([refused('', 'nothing'), refused(null, 'null'), refused({}, 'an object'), refused('<script>alert(1)</script>', 'a script'), refused('{"version":5}', 'a save'),
      refused('WBM2-' + good.slice(5), 'a later version'), refused('WBM1-', 'an empty code'), refused('WBM1-' + 'A'.repeat(MAP_LIMITS.code), 'an endless code'), refused(good.slice(0, -40), 'half a code'),
      refused(good + 'AAAA', 'a code with more after it'), refused(seal(body + 'AAAA'), 'a sealed code with more after it'), refused(seal(body.slice(0, -30)), 'a sealed half'), refused(good.replace(/.$/, c => c === 'A' ? 'B' : 'A'), 'one letter wrong')]);
    // the parts of a map that must agree with each other
    const wrong = (what, change) => { const m = paintedMap(); change(m); let msg = ''; try { encodeMap(m); } catch (e) { msg = e instanceof MapError ? e.message : ''; } assert(msg, `${what}: accepted`); why.add(msg); };
    wrong('a town at sea', m => { m.towns[0].i = 5; }); wrong('two towns on one tile', m => { m.towns[1].i = m.towns[0].i; }); wrong('two capitals', m => { m.towns[1].cap = 1; });
    wrong('a capital for nobody', m => { m.towns[1].cap = 7; }); wrong('one nation', m => { m.nations.length = 1; }); wrong('nine nations', m => { while (m.nations.length < 9) m.nations.push(m.nations[0]); });
    wrong('the same colour twice', m => { m.nations[1].color = m.nations[0].color; }); wrong('an unknown tile', m => { m.tiles[300] = 9; }); wrong('land on the edge', m => { m.tiles[3] = T.PLAINS; });
    wrong('the wrong amount of terrain', m => { m.tiles = new Uint8Array(12); }); wrong('an unknown size', m => { m.size = '__proto__'; }); wrong('too much gold', m => { m.rules.gold = 1e9; }); wrong('half a soldier', m => { m.rules.army = [0.5, 0, 0, 0]; });
    wrong('a name with hidden characters', m => { m.name = 'a\u202Eb'; }); wrong('a name with line breaks', m => { m.name = 'a\nb'; }); wrong('an endless name', m => { m.name = 'x'.repeat(500); }); wrong('a lopsided mirror', m => { m.sym = 'rot180'; });
    assert(cleanText('  a\u0000\u202Eb\n\n<i>c</i>\u200B ', 9) === 'ab <i>c</', 'text is not cleaned: ' + cleanText('  a\u0000\u202Eb\n\n<i>c</i>\u200B ', 9));
    // thousands of codes with a valid seal around nonsense: each is refused with a reason, or is a whole, legal map
    const r = dice(11), abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', any = () => abc[Math.floor(r() * 64)];
    let bad = 0, legal = 0;
    for (let k = 0; k < 3000; k++) {
      let b = body;
      if (k % 3 === 0) b = Array.from({ length: 8 + Math.floor(r() * 700) }, any).join('');
      else for (let c = 0; c <= k % 4; c++) { const at = Math.floor(r() * (k % 3 === 1 ? 40 : b.length)); b = b.slice(0, at) + any() + b.slice(at + 1); }
      let m; try { m = decodeMap(seal(b)); } catch (e) { assert(e instanceof MapError, `a nonsense code broke the reader: ${e.stack}`); why.add(e.message); bad++; continue; }
      legal++; const built = buildMap(m); mapProblems(m, built);
      assert(m.name === cleanText(m.name, MAP_LIMITS.name) && m.towns.length <= MAP_LIMITS.towns && built.tiles.length === built.w * built.h, 'a nonsense code gave an illegal map');
    }
    // a save carrying a tampered map is refused the same way
    const st = createMatch({ seed: 'x', custom: good, players: customAIs(paintedMap()) }), raw = JSON.parse(serialize(st)); raw.mapOpts.custom = good.replace('WBM1-A', 'WBM1-B');
    let msg = ''; try { deserialize(JSON.stringify(raw)); } catch (e) { msg = e.message; } assert(/damaged/.test(msg), 'a save with a broken map loaded');
    return `${why.size} different reasons; of 3000 nonsense codes ${bad} were refused and ${legal} were legal maps`;
  });

  await check('mirrored custom maps are exact mirrors', () => {
    let n = 0;
    for (const [size, sym, seats] of [['duel', 'rot180', 2], ['teams', 'mirror4', 4], ['small', 'rot180', 2], ['medium', 'mirror4', 4], ['large', 'rot180', 4], ['huge', 'mirror4', 8]]) for (const type of TYPES) {
      let g = null; for (let k = 0; !g && k < 9; k++) try { g = generateMap({ seed: 'mir' + k, size, type, symmetry: sym, players: sym === 'mirror4' ? 4 : 2 }); } catch (e) { /* this seed has no room; try the next */ }
      const m = fromGenerated(g, 'Mirror'); while (m.nations.length < seats) m.nations.push({ color: m.nations.length + 1, who: 'warlord', hard: 'normal', side: 0 });
      const map = customMap(encodeMap(m)), other = i => mirrorsOf(i, map.w, map.h, sym);
      for (let i = 0; i < map.tiles.length; i++) other(i).forEach((j, k) => {
        assert(map.tiles[i] === map.tiles[j] && map.sea[i] === map.sea[j], `${size} ${type}: tile ${i} differs from its mirror`);
        assert((map.region[i] < 0) === (map.region[j] < 0) && (map.region[i] < 0 || map.regions[map.region[i]].mirror[k] === map.region[j]), `${size} ${type}: the border at tile ${i} is not mirrored`);
      });
      for (const R of map.regions) R.mirror.forEach((id, k) => {
        const K = map.regions[id], key = o => JSON.stringify([o.type, o.rich, o.slots, o.camp, o.campArchers, o.tiles, o.passable, o.forest, o.hills, o.adj.length, o.seaAdj.length]);
        assert(key(R) === key(K) && K.town === other(R.town)[k] && (R.pier < 0 ? K.pier < 0 : K.pier === other(R.pier)[k] && other(R.dock)[k] === K.dock), `${size} ${type}: ${R.name} and ${K.name} differ`);
        assert(JSON.stringify([...R.adj.map(a => map.regions[a].mirror[k])].sort((a, b) => a - b)) === JSON.stringify(K.adj), `${size} ${type}: neighbours of ${R.name} are not mirrored`);
      });
      if (seats <= 4) assert(onlineMode(m) === (seats === 2 ? '1v1' : '2v2'), `${size} ${type}: not offered online`);
      n++;
    }
    // both sides also start with the same soldiers on mirrored spots, even with a capital right on the shore
    const m = blankMap('duel', 'rot180', T.WATER), { w, h } = MAP_SIZES.duel;
    for (let y = 5; y < h - 5; y++) for (let x = 4; x < w - 4; x++) m.tiles[y * w + x] = T.PLAINS;
    const cap = { i: 6 * w + 4, res: '', rich: false, slots: 1, camp: false, archers: false, cap: 1, nm: 4 }, mid = { ...cap, i: 14 * w + 28, cap: 0, nm: 9, camp: true };
    for (const t of [cap, mid]) m.towns.push(t, mirrorTown(t, mirrorsOf(t.i, w, h, 'rot180')[0], 1));
    m.towns.sort((a, b) => a.i - b.i); m.rules.army = [4, 4, 2, 2];
    const st = createMatch({ seed: 's', mode: 'mp', custom: encodeMap(m), players: customAIs(m) }), of = n => st.squads.filter(q => q.n === n), A = of(1), B = of(2);
    assert(A.length === 12 && A.every((q, k) => Math.abs(q.x - (w - B[k].x)) < 1e-9 && Math.abs(q.y - (h - B[k].y)) < 1e-9 && MOVE_COST[m.tiles[Math.floor(q.y) * w + Math.floor(q.x)]] > 0), 'the armies do not start on mirrored, dry ground');
    return `${n} maps`;
  });

  await check('borders, the problem list and the rules follow what was painted', () => {
    const m = paintedMap(), map = buildMap(m), { w } = map, name = i => map.region[i] < 0 ? '' : map.regions[map.region[i]].town;
    assert(playable(mapProblems(m)), 'a good map has problems: ' + JSON.stringify(mapProblems(m)));
    for (const R of map.regions) assert(name(R.town) === R.town, 'a town is outside its own region');
    assert(!map.regions.find(R => R.town === m.towns[0].i).adj.includes(map.regions.findIndex(R => R.town === 28 * w + 8)), 'a border crosses the river');
    assert(map.type === 'islands', 'the AI is not told that it must sail');
    const texts = change => { const c = paintedMap(); change(c, (x0, y0, x1, y1, t) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) c.tiles[y * w + x] = t; }); return mapProblems(c); };
    const has = (list, re, bad) => { const p = list.find(q => re.test(q.text)); assert(p && p.bad === bad, `expected ${re}: ${JSON.stringify(list)}`); return p; };
    has(texts(c => { c.towns.find(t => t.cap === 2).cap = 0; }), /^Teal has no capital\.$/, true);
    const p = has(texts((c, box) => { box(41, 6, 54, 6, T.MOUNTAIN); box(41, 32, 54, 32, T.MOUNTAIN); box(41, 6, 41, 32, T.MOUNTAIN); box(54, 6, 54, 32, T.MOUNTAIN); }), /^Amber's capital can't be reached: mountains close it in\.$/, true);
    assert(p.i === m.towns.find(t => t.cap === 3).i, 'the problem does not point at the capital');
    has(texts((c, box) => { box(35, 1, 56, 38, T.PLAINS); box(38, 1, 40, 38, T.MOUNTAIN); box(1, 1, 56, 2, T.MOUNTAIN); box(1, 37, 56, 38, T.MOUNTAIN); box(1, 3, 2, 36, T.MOUNTAIN); box(55, 3, 56, 36, T.MOUNTAIN); box(44, 25, 45, 26, T.WATER); }), /can't be reached/, true);
    has(texts((c, box) => { box(44, 8, 52, 13, T.WATER); box(48, 10, 49, 11, T.PLAINS); }), /^Amber's capital has too little land\.$/, true);
    has(texts((c, box) => { box(37, 34, 40, 38, T.PLAINS); }), /^Some land has no town\.$/, false);
    // the rules reach the match
    Object.assign(m.rules, { age: 2, food: 700, wood: 50, gold: 0, army: [2, 1, 0, 1], goal: 'domination', war: 5 }); m.nations[0].side = m.nations[2].side = 3;
    const st = createMatch({ seed: 'r', custom: encodeMap(m), players: customAIs(m) }), N = st.nations[1];
    assert(st.nations.slice(1).every(N => N.age === 2 && N.pending === 2 && N.res.food === 700 && N.res.gold === 0), 'starting age or resources are wrong');
    assert(st.squads.filter(q => q.n === 1).map(q => q.role).join() === 'line,line,ranged,siege', 'the starting army is wrong');
    assert(N.rel[3] === 'ally' && N.rel[2] === 'peace' && st.settings.victory === 'domination' && st.settings.totalWarAt === 300 * TICK_RATE, 'alliances, goal or Total War are wrong');
    m.rules.war = 0; assert(!createMatch({ seed: 'r', custom: encodeMap(m), players: customAIs(m) }).settings.totalWarAt, 'Total War is not off');
    const a = mapPrint(customMap(encodeMap(m))); m.towns[2].rich = !m.towns[2].rich; assert(a !== mapPrint(customMap(encodeMap(m))), 'two different maps have the same print');
    return 'unreachable, closed in, no capital, too little land, no town';
  });

  await check('a match on a custom map replays identically from a save', () => {
    const m = paintedMap(); m.rules.age = 1; m.rules.war = 3;
    const st = play(createMatch({ seed: 'cs', custom: encodeMap(m), players: customAIs(m) }), 60 * TICK_RATE); let saves = 0;
    for (let k = 0; k < 5; k++) {
      const copy = deserialize(serialize(st));
      assert(checksum(copy) === checksum(st) && mapPrint(copy.map) === mapPrint(st.map), `changed on load (save ${k + 1})`);
      play(st, 40 * TICK_RATE); play(copy, 40 * TICK_RATE); saves++;
      assert(checksum(copy) === checksum(st), `diverged after loading (save ${k + 1}, tick ${st.tick})`);
    }
    return `${saves} saves, to ${(st.tick / TICK_RATE / 60).toFixed(1)} min`;
  });

  await check('AIs finish a match on a custom map', () => {
    const m = paintedMap(); m.rules.war = 6; m.rules.army = [2, 2, 1, 0]; m.nations.forEach((N, k) => { N.who = ['warlord', 'opportunist', 'merchant'][k]; N.hard = 'hard'; });
    const st = play(createMatch({ seed: 'fin', custom: encodeMap(m), players: customAIs(m) }), 40 * 60 * TICK_RATE);
    assert(st.over && st.winner > 0, 'nobody had won after 40 minutes');
    assert(st.regions.some(R => R.buildings.includes('harbour')), 'no AI built a harbour, though a rival is across the sea');
    return `${st.endHow} at ${(st.tick / TICK_RATE / 60).toFixed(1)} min`;
  });

  await check('sharing: links, files and pasted text carry the whole map, and anything else is refused', async () => {
    const m = paintedMap(), code = encodeMap(m), web = new URL('https://example.org/game/?x=1#old'), disk = new URL('file:///home/me/Warbox.html'), same = (o, what) => { deepStrictEqual(o.m, m, what); assert(o.code === code, what); };
    const link = mapLink(code, web), file = mapFile(m, code);
    assert(link === 'https://example.org/game/#map=' + code && mapLink(code, disk).startsWith('https://') && !mapLink(code, disk).includes('/home/'), 'a link has the wrong address');
    same(takeMap(link), 'link'); same(takeMap(code), 'code'); same(takeMap(`Try this one: ${link} (it is hard)`), 'message'); same(takeMap(code.replace(/(.{60})/g, '$1\n  ')), 'broken lines');
    same(await takeFile(new Blob([file.text])), 'file'); same(await takeFile(new Blob(['\uFEFF' + file.text.replace('\n', '\r\n')])), 'file from Windows');
    assert(/^[\p{L}\p{N}-]+\.warbox\.txt$/u.test(file.name) && mapFile({ name: '../..' }, code).name === 'map.warbox.txt', `odd file name ${file.name}`);
    const big = fromGenerated(generated('huge', 'highlands', 'big')), long = encodeMap(big); assert(long.length > LINK_LIMIT && mapLink(long, web) === '', 'a map too big for a link got one');
    deepStrictEqual((await takeFile(new Blob([mapFile(big, long).text]))).m, big);
    const no = async f => { try { await f(); } catch (e) { assert(e instanceof MapError, e.stack); return e.message; } throw new Error('accepted'); };
    let read = false; const huge = { size: FILE_LIMIT + 1, text: async () => { read = true; return code; } };
    const why = [await no(() => takeFile(huge)), await no(() => takeMap('hello')), await no(() => takeMap(link.slice(0, -9))), await no(() => takeFile(new Blob([new Uint8Array(3000)]))), await no(() => takeMap('#map=<img src=x onerror=alert(1)>'))];
    assert(!read, 'a file that is too big was read'); assert(/too big/.test(why[0]) && /no Warbox map/.test(why[1]) && /damaged/.test(why[2]), why.join(' '));
    return `${code.length} characters as a code; Huge ${long.length}`;
  });

  // ------------------------------------------------ painting
  await check('painting: every edit leaves a legal map, and undo and redo bring back the exact map', () => {
    for (const [size, sym] of [['small', null], ['duel', 'rot180'], ['medium', 'mirror4']]) {
      const r = dice(size.length * 977), int = n => Math.floor(r() * n), d = new Draft(blankMap(size, sym, T.PLAINS, sym ? undefined : 3)), before = encodeMap(d.m), kinds = Object.keys(BRUSHES), codes = [];
      for (let k = 0; k < 120; k++) {
        const x = int(d.w), y = int(d.h), i = y * d.w + x, t = d.m.towns.length ? d.m.towns[int(d.m.towns.length)].i : -1;
        const why = d.act(() => [() => { d.paint(kinds[int(6)], x, y, int(d.w), int(d.h), SIZES[int(4)]); return ''; }, () => { d.fill(kinds[int(5)], i); return ''; }, () => d.addTown(i, { camp: r() < 0.3 }),
          () => d.moveTown(t, i), () => d.setCapital(i, 1 + int(d.m.nations.length)), () => d.changeTown(t, { rich: r() < 0.5, slots: 1 + int(3) }), () => d.removeTown(t)][int(7)]());
        assert(typeof why === 'string', 'an edit gave no answer'); codes.push(encodeMap(d.m));
        assert(!mapFault(d.m), `${size}: ${mapFault(d.m)}`); previewMatch(buildMap(d.snapshot()));
      }
      const last = encodeMap(d.m), steps = d.past.length; assert(steps > 20, 'too few edits went through');
      while (d.undo()); assert(encodeMap(d.m) === before, 'undo did not go back to the start');
      while (d.redo()); assert(encodeMap(d.m) === last, 'redo did not come back');
    }
  });
  await check('mirror mode: what is painted on one side is exactly on the others', () => {
    for (const [size, sym, group] of [['duel', 'rot180', 2], ['teams', 'mirror4', 4]]) {
      const d = new Draft(blankMap(size, sym, T.WATER)), { w, h } = d, at = (x, y) => y * w + x;
      d.act(() => { d.paint('land', 5, 5, w - 6, h - 6, 9); d.paint('hills', 6, 6, 12, 9, 5); d.paint('river', 3, 12, 20, 12, 2); return ''; });
      assert(!d.act(() => d.addTown(at(9, 7), { rich: true })) && !d.act(() => d.setCapital(at(9, 7), 2)), 'could not place a capital');
      assert(d.m.towns.length === group && new Set(d.m.towns.map(t => t.cap)).size === group, 'every side needs its own capital');
      const map = buildMap(d.snapshot());
      for (let i = 0; i < w * h; i++) for (const j of mirrorsOf(i, w, h, sym)) assert(map.tiles[i] === map.tiles[j] && (map.region[i] < 0) === (map.region[j] < 0), 'the sides differ');
      const areas = new Set(map.starts.map(s => map.regions[s].area)); assert(areas.size === 1, 'capital regions differ in size');
    }
  });
}
