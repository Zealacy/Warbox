// Movement benchmark: how reliably squads and their soldiers reach where they are sent.
//   node tests/pathing_bench.mjs [trials]
// Runs the real simulation with no AI and no bandits, so only movement is measured.
import { createMatch, step } from '../src/sim/sim.js';
import { spawnSquad, orderSquads, slotPos, rebuildIndex } from '../src/sim/units.js';
import { setWar } from '../src/sim/world.js';
import { ROLES, TICK_RATE } from '../src/config.js';

const TRIALS = +(process.argv[2] || 6);
const ROLE_LIST = ['line', 'ranged', 'shock', 'siege'];

function world(seed, type) {
  const st = createMatch({ seed, mode: 'sp', size: 'large', type, totalWar: false,
    players: [{ name: 'A', human: true, color: 1, team: 1 }, { name: 'B', human: true, color: 2, team: 2 }] });
  st.squads = st.squads.filter(q => q.n !== 0); st.soldiers = st.soldiers.filter(s => s.n !== 0);
  for (const R of st.regions) R.camp = false;
  for (const N of st.nations) N.res.food = N.res.wood = N.res.gold = 1e7;   // big armies never starve mid-march
  rebuildIndex(st);
  return st;
}
let rs = 1;
const rnd = () => (rs = (rs * 1103515245 + 12345) % 2147483648) / 2147483648;
const tileOf = (st, x, y) => Math.floor(y) * st.map.w + Math.floor(x);
function randomLand(st) { for (;;) { const i = Math.floor(rnd() * st.map.w * st.map.h); if (st.map.cost[i] > 0) return i; } }
// a destination whose walking cost from (x, y) lies in [lo, hi] tiles
function destination(st, x, y, lo, hi) {
  for (let k = 0; k < 400; k++) {
    const g = randomLand(st), f = st.path.field(g), d = f.dist[tileOf(st, x, y)] / 10;
    if (d >= lo && d <= hi) return { g, d };
  }
  return null;
}
const center = (st, i) => ({ x: (i % st.map.w) + 0.5, y: Math.floor(i / st.map.w) + 0.5 });
// spawn on open ground near (x, y)
const at = (st, x, y) => center(st, st.path.nearestPassable(x, y));
const spawn = (st, n, role, x, y, o = {}) => { const p = at(st, x, y); return spawnSquad(st, n, role, p.x, p.y, o); };

// run until every squad is idle (or time runs out); report arrival and how many soldiers made it to formation
function run(st, squads, goals, limit) {
  const ids = squads.map(q => q.id);
  let t = 0, arrived = new Map();
  for (; t < limit * TICK_RATE; t++) {
    step(st, null);
    ids.forEach((id, k) => {
      const q = st._sq.get(id); if (!q || arrived.has(id)) return;
      const d = Math.sqrt((q.x - goals[k].x) ** 2 + (q.y - goals[k].y) ** 2);
      if (q.st === 'idle' && d < 1.5) arrived.set(id, t / TICK_RATE);
    });
    if (arrived.size === ids.length) break;
  }
  for (let k = 0; k < 5 * TICK_RATE; k++) step(st, null);   // let formations settle
  let soldiers = 0, formed = 0, stranded = 0;
  for (const id of ids) {
    const q = st._sq.get(id); if (!q) continue;
    for (const s of q._m) {
      soldiers++;
      const p = slotPos(q, s.slot), ds = Math.sqrt((p.x - s.x) ** 2 + (p.y - s.y) ** 2), da = Math.sqrt((q.x - s.x) ** 2 + (q.y - s.y) ** 2);
      if (ds < 1.2) formed++;
      if (da > 4) stranded++;
    }
  }
  return { arrived, soldiers, formed, stranded };
}

const totals = {};
const add = (name, r, n, ratio) => {
  const T = totals[name] || (totals[name] = { squads: 0, arrived: 0, soldiers: 0, formed: 0, stranded: 0, ratio: [] });
  T.squads += n; T.arrived += r.arrived.size; T.soldiers += r.soldiers; T.formed += r.formed; T.stranded += r.stranded;
  if (ratio) T.ratio.push(...ratio);
};

const t0 = Date.now();
for (let trial = 0; trial < TRIALS; trial++) {
  for (const type of ['continent', 'highlands', 'rivers']) {
    const seed = `bench-${type}-${trial}`;
    // 1. single squads on long marches
    {
      rs = 1000 + trial * 7 + type.length; const st = world(seed, type), squads = [], goals = [], ideal = [];
      for (const role of ROLE_LIST) {
        const start = center(st, randomLand(st));
        const dest = destination(st, start.x, start.y, 25, 60); if (!dest) continue;
        const q = spawnSquad(st, 1, role, start.x, start.y, {});
        rebuildIndex(st); orderSquads(st, [q], center(st, dest.g).x, center(st, dest.g).y, 'move');
        squads.push(q); goals.push({ x: q.order.gx, y: q.order.gy }); ideal.push(dest.d / ROLES[role].speed);
      }
      const r = run(st, squads, goals, 120);
      add('long march, one squad', r, squads.length, squads.map((q, k) => r.arrived.has(q.id) ? r.arrived.get(q.id) / ideal[k] : null).filter(v => v));
    }
    // 2. a six-squad army marching together
    {
      rs = 2000 + trial * 13 + type.length; const st = world(seed, type);
      const start = center(st, randomLand(st)), dest = destination(st, start.x, start.y, 25, 50);
      if (dest) {
        const squads = ['line', 'line', 'ranged', 'ranged', 'shock', 'siege'].map((role, k) => spawn(st, 1, role, start.x + (k % 3 - 1) * 2, start.y + Math.floor(k / 3) * 2));
        rebuildIndex(st); const D = center(st, dest.g); orderSquads(st, squads, D.x, D.y, 'move');
        const goals = squads.map(q => ({ x: q.order.gx, y: q.order.gy }));
        const r = run(st, squads, goals, 150);
        add('army of six', r, squads.length, squads.map(q => r.arrived.has(q.id) ? r.arrived.get(q.id) / (dest.d / 1.0) : null).filter(v => v));
      }
    }
    // 3. two friendly armies swap places through each other
    {
      rs = 3000 + trial * 17 + type.length; const st = world(seed, type);
      const a = center(st, randomLand(st)), dest = destination(st, a.x, a.y, 10, 16);
      if (dest) {
        const b = center(st, dest.g);
        const A = ['line', 'line', 'ranged', 'shock'].map((role, k) => spawn(st, 1, role, a.x + (k % 2) * 2, a.y + Math.floor(k / 2) * 2));
        const B = ['line', 'ranged', 'ranged', 'shock'].map((role, k) => spawn(st, 1, role, b.x + (k % 2) * 2, b.y + Math.floor(k / 2) * 2));
        rebuildIndex(st); orderSquads(st, A, b.x, b.y, 'move'); orderSquads(st, B, a.x, a.y, 'move');
        const all = [...A, ...B], goals = all.map(q => ({ x: q.order.gx, y: q.order.gy }));
        add('two armies crossing', run(st, all, goals, 90), all.length);
      }
    }
    // 5. a twelve-squad army through the highlands (passes and ridges)
    if (type === 'highlands') {
      rs = 5000 + trial * 23; const st = world(seed, type);
      const start = center(st, randomLand(st)), dest = destination(st, start.x, start.y, 30, 55);
      if (dest) {
        const roles = ['line', 'line', 'line', 'line', 'ranged', 'ranged', 'ranged', 'shock', 'shock', 'siege', 'siege', 'line'];
        const squads = roles.map((role, k) => spawn(st, 1, role, start.x + (k % 4 - 1.5) * 2.2, start.y + Math.floor(k / 4) * 2.2));
        rebuildIndex(st); const D = center(st, dest.g); orderSquads(st, squads, D.x, D.y, 'move');
        const goals = squads.map(q => ({ x: q.order.gx, y: q.order.gy }));
        const r = run(st, squads, goals, 200);
        add('army of twelve, highlands', r, squads.length, squads.map(q => r.arrived.has(q.id) ? r.arrived.get(q.id) / dest.d : null).filter(v => v));
      }
    }
    // 6. eight squads sent one at a time to the same spot: they should spread out, not pile up
    {
      rs = 6000 + trial * 29 + type.length; const st = world(seed, type);
      const start = center(st, randomLand(st)), dest = destination(st, start.x, start.y, 12, 25);
      if (dest) {
        const D = center(st, dest.g), squads = [];
        for (let k = 0; k < 8; k++) { const q = spawn(st, 1, ROLE_LIST[k % 3], start.x + (k % 4) * 2, start.y + Math.floor(k / 4) * 2); rebuildIndex(st); orderSquads(st, [q], D.x, D.y, 'move'); squads.push(q); }
        const goals = squads.map(q => ({ x: q.order.gx, y: q.order.gy }));
        const r = run(st, squads, goals, 120);
        let close = 0;
        for (let i = 0; i < squads.length; i++) for (let j = i + 1; j < squads.length; j++) { const a = squads[i], b = squads[j]; if ((a.x - b.x) ** 2 + (a.y - b.y) ** 2 < 1.5 * 1.5) close++; }
        add('eight squads, one spot', r, squads.length);
        (totals['eight squads, one spot'].piled = (totals['eight squads, one spot'].piled || 0) + close);
      }
    }
    // 7. an army marching straight through a friendly army standing on its route
    {
      rs = 7000 + trial * 31 + type.length; const st = world(seed, type);
      const start = center(st, randomLand(st)), dest = destination(st, start.x, start.y, 22, 40);
      if (dest) {
        const f = st.path.field(dest.g); let i = tileOf(st, start.x, start.y);
        while (f.dist[i] > f.dist[tileOf(st, start.x, start.y)] / 2 && f.next[i] >= 0) i = f.next[i];
        const mid = center(st, i);
        for (const [k, role] of ['line', 'line', 'line', 'ranged', 'ranged', 'siege'].entries()) spawn(st, 1, role, mid.x + (k % 3 - 1) * 2.4, mid.y + (Math.floor(k / 3) - 0.5) * 2.4);
        const squads = ['line', 'line', 'ranged', 'ranged', 'shock', 'line'].map((role, k) => spawn(st, 1, role, start.x + (k % 3 - 1) * 2, start.y + Math.floor(k / 3) * 2));
        rebuildIndex(st); const D = center(st, dest.g); orderSquads(st, squads, D.x, D.y, 'move');
        const goals = squads.map(q => ({ x: q.order.gx, y: q.order.gy }));
        const r = run(st, squads, goals, 150);
        add('through a standing army', r, squads.length, squads.map(q => r.arrived.has(q.id) ? r.arrived.get(q.id) / (dest.d / 1.55) : null).filter(v => v));
      }
    }
    // 4. attack-move on an enemy just across a river: close in a straight line, far by land.
    //    Do the attackers march round by the ford and win, or stall at the bank?
    if (type === 'rivers') {
      rs = 4000 + trial * 19; const st = world(seed, type);
      setWar(st, 1, 2, true); st.nations[1].rel[2] = st.nations[2].rel[1] = 'war';
      let pair = null;
      for (let k = 0; k < 4000 && !pair; k++) {
        const i = randomLand(st), a = center(st, i), ang = rnd() * 6.283, r = 4 + rnd() * 3;
        const b = { x: a.x + r * Math.cos(ang), y: a.y + r * Math.sin(ang) };
        if (b.x < 0 || b.y < 0 || b.x >= st.map.w || b.y >= st.map.h || st.map.cost[tileOf(st, b.x, b.y)] === 0) continue;
        const j = tileOf(st, b.x, b.y), d = st.path.field(j).dist[i] / 10;
        const caps = st.nations.filter(N => N.id > 0).map(N => st.map.regions[N.capital]);
        if (d >= 18 && d <= 45 && caps.every(M => (M.cx - b.x) ** 2 + (M.cy - b.y) ** 2 > 144 && (M.cx - a.x) ** 2 + (M.cy - a.y) ** 2 > 144)) pair = { a, b: center(st, j), d };
      }
      if (pair) {
        const A = ['line', 'line', 'shock'].map((role, k) => spawn(st, 1, role, pair.a.x + (k - 1) * 1.5, pair.a.y));
        const foe = spawn(st, 2, 'ranged', pair.b.x, pair.b.y);
        rebuildIndex(st); orderSquads(st, A, pair.b.x, pair.b.y, 'attack');
        const beaten = () => !st._sq.has(foe.id) || foe.st === 'rout';   // destroyed, or broken and fleeing
        let t = 0; for (; t < 120 * TICK_RATE && !beaten(); t++) step(st, null);
        const T = totals['attack across a river'] || (totals['attack across a river'] = { squads: 0, arrived: 0, soldiers: 0, formed: 0, stranded: 0, ratio: [], note: true });
        T.squads++; if (beaten()) { T.arrived++; T.ratio.push(t / TICK_RATE / (pair.d / 1.55)); }
      }
    }
  }
}

const pct = (a, b) => b ? (100 * a / b).toFixed(0) + '%' : '-';
const med = v => { if (!v.length) return '-'; const s = v.slice().sort((a, b) => a - b); return s[s.length >> 1].toFixed(2) + 'x'; };
console.log(`Movement benchmark: ${TRIALS} trials on each map type (${((Date.now() - t0) / 1000).toFixed(0)} s)\n`);
console.log('scenario'.padEnd(30), 'squads', 'arrived'.padStart(8), 'time vs ideal'.padStart(14), 'in formation'.padStart(13), 'stranded'.padStart(9));
for (const [name, T] of Object.entries(totals)) {
  console.log(name.padEnd(30), String(T.squads).padStart(6), pct(T.arrived, T.squads).padStart(8), med(T.ratio).padStart(14),
    (T.note ? '-' : pct(T.formed, T.soldiers)).padStart(13), (T.note ? '-' : pct(T.stranded, T.soldiers)).padStart(9));
}
console.log('\narrived: the squad reached its spot (attack across a river: the enemy squad was destroyed or broken within 2 minutes).');
console.log('time vs ideal: median time / (walking distance / speed). in formation: soldiers within 1.2 tiles of their slot.');
console.log('stranded: soldiers more than 4 tiles from their squad.');
if (totals['eight squads, one spot']) console.log(`eight squads, one spot: ${totals['eight squads, one spot'].piled} pairs of squads ended on top of each other (centres under 1.5 tiles apart).`);
