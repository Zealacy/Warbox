# Warbox audit and roadmap

Written December 2026, starting from v10, the version imported from the old repository. It covers what was found by reading the code and by playing scripted sessions in Chromium, and the order the work should happen in. Update this file as phases complete.

## 1. How the game is built today

The game is about 760 KB of JavaScript in 8 layers, loaded in order by `index.html`:

| Layer | Size | What it really contains |
| --- | --- | --- |
| `js/game.js` | 532 KB | The core simulation and renderer, followed by more than 25 "MOD" and "vNN" patch layers appended over time: genes, monoliths, god possession, weather, races, equipment, religion editors, fire, wildlife, clans, per-race art, space age, globe view |
| `js/controls.js` | 9 KB | Key rebinding, settings, housing maintenance |
| `js/performance.js` | 1 KB | Caps rendering at 30, 18 or 13 FPS depending on population |
| `js/stability.js` | 4 KB | Wraps `tick`, `draw` and `loop` in try/catch, shows a recovery panel |
| `js/load-governor.js` | 1 KB | Computes a load label that is no longer shown. Does nothing visible |
| `js/survival.js` | 230 KB | Survival mode: title screen, founding, builder and shop, saves, war powers, unit upgrades, flags, conquest layer, advisor, milestones, hover help, tour |
| `js/game-over.js` | 2 KB | Game Over overlay |
| `js/event-feed.js` | 1 KB | Filters the event log to your own nation |

Later layers change earlier ones by reassigning global functions. For example, `tick` (the simulation step) is wrapped 10 times, `draw` 7 times, world generation (`gen`) 7 times, and `showTab`, `setTool` and `newNation` 4 times each. The UI is driven by 23 `setInterval` pollers, 18 of them in `survival.js`.

## 2. Audit findings

### Keep: these work and are the game's identity

- **Individually simulated people** with ages, homes, families, jobs, carried cargo and visible work: woodcutters at real trees, miners wearing down deposits, builders walking to sites.
- **Finite, visible resources.** Trees, ore and stone shrink as they are harvested.
- **Housing tied to real houses.** Capacity comes from finished homes, through `housingCapacity()`.
- **Four eras** (Medieval, Gunpowder, Industrial, Modern) with a tech tree, cultures and era-specific architecture.
- **AI nations** that build, research, trade, ally, send colonists overseas, run supply trucks and harbors, and remember past wars (`memories`, `hostility`, `trust`).
- **Naval transport, colonies and vehicles** as real state machines.
- **Pixel-art style and the globe view.**
- **The save system:** 5 slots, autosave, export/import, a version field, validation, and refusal of newer formats.
- **A multiplayer-minded foundation:** `WB_SESSION` records player actions as commands, and nations carry `ownerId`, `controlMode` and `networkId`.

### Bugs found by playing

| # | Problem | Cause | Impact |
| --- | --- | --- | --- |
| B1 | A new nation can be wiped out within about 1,000 days without the player doing anything wrong | World generation deals every biome in `BIO`, including the sandbox ones added later: Singularity Swamp (plague, then zombies), Paradox (random mutation), Celestial, Clover and Infernal. Settling on Singularity Swamp kills the colony | Critical. New players lose and never learn why |
| B2 | Founding is hard to discover. "Step 1" says "16 settlers placed. Keep placing until you have 10 or more" | Advisor text ignores the count, and the capital prompt only appears after switching to the Pan tool, which nothing says | High. The very first step is confusing |
| B3 | The "Realm Ledger" notification never goes away and covers the middle of the screen | A later stylesheet sets `#toast{opacity:.96}`, overriding the hide rule | High. Constant clutter |
| B4 | Founding builds a town hall plus at least 13 finished houses (capacity 52) | The Survival founding override ignores the core's own `STARTER_HOME_COUNT=5` / `FOUNDING_HOUSING_CAPACITY=20` | Breaks the "about 20 capacity, build over time" design |
| B5 | The founding message says "Your capital begins with 13 homes, a farm and a granary", but no farm or granary is built | Stale text | Misleading. Players don't know they must build food |
| B6 | A flag designer pops up the moment the nation is founded | Auto-open after founding | Interrupts the first minute |
| B7 | A random "world event" every 60 s heals everyone, drops a meteor, spreads an illness or gives everyone food | Leftover sandbox feature | Events unrelated to the simulation |
| B8 | The tab title changes to "Warbox — Space Age"; the file says v10 and the page title says "Survival v7" | Stale strings | No clear version |
| B9 | Pressing **A** declares war on the nearest nation, and the advisor shows a red ATTACK NEAREST button from minute one | War-first advisor | Accidental, unprovoked wars by the player |

### Overlapping systems to consolidate

- **Guidance:** at least 8 systems compete for attention: the How to Play modal, a 33-step UI tour (it still describes Terrain and Nature tabs that no longer exist), first-time hints, the STEP/NEXT advisor box, the SUGGESTED ACTIONS checklist, the RIVALS LEFT banner, hover help, and toasts. They should become one tutorial plus one objectives panel, keeping hover help.
- **Goals are war-first.** The checklist runs Farms → Barracks → Blacksmith → 25 soldiers → … → Conquest, and the advisor ends with "Crush your rivals!" It should be a balanced progression instead.
- **Function wrapping chains.** For example, the person inspector (`renderPerson`, `mxInfoRefresh`) is rebuilt by 4 layers, and `stepP` is wrapped twice for possession mode.

### Sandbox leftovers to remove from Survival

God powers and editors (monolith, earthquake, vortex, sponge, loot rain, trait and gene editor, possession mode, religion, culture and language editors, subspecies, gene law), the "everyone to war" and "everyone at peace" buttons, the terrain brush, "New blank map", weather and wind controls, and the sandbox biomes. Most are already hidden in Survival, but their code still runs every tick (`mxTick`, `mxConvert`, `mxSchemes`, `mxBiomeTick`, and so on), and some of it (biomes, conversion) still changes the world.

### Too complex for its value

- **11 stockpiled resources** (food, wood, stone, iron, gold, coal, copper, silver, oil, uranium, ammo). Copper and silver duplicate gold and iron. Ammo is a hidden upkeep. Should be about 7: food, wood, stone, iron, coal, gold, plus oil in the Modern era.
- **The War tab shows 14 tools in the Medieval era,** including tanks and artillery. Unit Upgrades lists 60 upgrades, most locked. The rule should be: show only what can be used now, plus one line on what unlocks next.
- **The resource bar in the shop is unlabelled numbers.**
- **Two large panels open on the right at the same time** (Nations and shop), covering about a third of the map.

### Technical debt

- Patch layering by reassignment, as described in section 1. Every new feature adds another wrapper. Consolidate as each system is reworked; don't rewrite everything at once.
- A hard world cap of `GLOBAL_POPULATION_LIMIT=1400` people and 700 buildings.
- `Math.random` (`R`) is used everywhere, including the simulation, so a run cannot be reproduced.
- UI refresh is done by about 23 timers rebuilding HTML from polled state.

### Performance (measured in headless Chromium)

| People | Simulation step (unthrottled) | Notes |
| --- | --- | --- |
| 300 | ~2.8 ms | 113 days per 10 s |
| 1,400 | ~6.4 ms | Throttled to 44 days per 10 s |
| 3,000 | ~8.3 ms | Throttled to 44 days per 10 s |

- **The game hides cost by slowing itself down.** `loop()` multiplies simulation speed by 0.72, 0.52, 0.38 or 0.28 as population passes 300, 500, 700 and 900, and runs only 1 step per frame above 900. `performance.js` drops rendering to 18 or 13 FPS. At 3,000 people a full-speed simulation would cost about 13% of one CPU core here, so the throttle is not needed at these sizes.
- **Hot spots** at 3,000 people: `stepP` and `go` (movement) take about 25%; finding a home for homeless people (`findHomeWithSpace`, `homeOccupancy`, `isHomeBuilding`) takes about 15% because it scans every building for every homeless person; `rebuildWorkNodes` about 5%; building collision `bldHit` about 3%.
- The globe view re-uploads the full map canvas as a WebGL texture every frame (`texImage2D`).

## 3. Multiplayer foundations (no networking yet)

Each item below should be respected whenever the related system is touched:

1. **Fixed-step simulation, separate from rendering.** Ticks run on a clock, never skipped or scaled by load. Rendering interpolates.
2. **Deterministic simulation randomness.** A seeded PRNG for everything in `tick()`; `Math.random` only for visuals.
3. **Commands, not direct mutation.** Player actions (place building, research, declare war, set rally, draft) go through one command function that validates and applies. `WB_SESSION.record` is the seed of this; it needs to become the path actions take, not just a log.
4. **Stable IDs and ownership.** People and buildings already have IDs. Keep separating `ownerId` (player or AI) from nation and from `controlMode`.
5. **Serializable match state.** The save snapshot already covers most of it. Keep it complete and versioned, since it doubles as the network snapshot.
6. **No authority in browser-local state.** Tutorial progress and preferences stay local; nothing about the match does.
7. **Elimination is a rule in one place:** a nation is eliminated when it has no population left, or no settlement and no way to rebuild. Use the same rule for single player and multiplayer.

## 4. Roadmap

Priorities: **P0** blocks new players or breaks the game; **P1** is high impact; **P2** is important; **P3** is polish.

### Phase 1: Audit (done, this document)

### Phase 2: New-player experience (v11 started this)

- [x] P0 Remove sandbox biomes from world generation and disable plague, zombie and mutation effects (B1)
- [x] P0 Clear founding flow: count settlers correctly, one button to choose the capital site, no tool switching needed (B2)
- [x] P0 Fix the stuck notification (B3)
- [x] P0 Starting conditions: Medieval era, 10–20 settlers, town hall plus 5 homes (capacity 20), enough resources for the first farm and house, no other pre-built buildings (B4, B5)
- [x] P1 Interactive 10-stage tutorial with highlights, live objectives and progress, auto-advance, and pause, review, skip and restart
- [x] P1 One objectives panel ("Your next objectives") replaces the advisor box and the war-first checklist
- [x] P1 Remove interruptions and sandbox noise: auto flag popup, random world events, accidental war hotkey and button (B6, B7, B9)
- [x] P1 Version shown on the title screen and in the tab title (B8)
- [x] P1 Housing per era 4/5/6/8
- [x] P1 A short explanation the first time each menu opens (Build, War, Unit Upgrades, Nations, Save)
- [x] P1 Settings tab trimmed to Survival controls; every documented shortcut works (T, G, Esc, F); the pause menu really pauses
- [x] P2 Replace the long, partly wrong Nations panel paragraph and the non-working MULTIPLAYER button
- [ ] P1 Contextual "why can't I" messages on every disabled action (shop cards, war tools, upgrades)
- [ ] P1 Hide locked War-tab tools and locked upgrade cards; show only the next unlock
- [ ] P2 Label the resource bar with icons and names, and add a production/consumption summary ("+20 food/day, −15 eaten")
- [ ] P2 Open one side panel at a time and make panels collapsible
- [ ] P2 Optional advanced lessons: economy, settlement planning, research, army composition, naval, industry

### Phase 3: Core gameplay

- [ ] P1 Population health check over long runs: births, lifespan (old age around 1,000+ days of adult life), migration, recovery after war
- [ ] P1 Consolidate resources to about 7 and migrate old saves
- [ ] P1 Production and consumption accounting per resource (feeds the UI summary and the AI)
- [ ] P2 Job priorities instead of per-worker micromanagement (food, materials, construction, research)
- [ ] P2 Construction queue and visible progress for player buildings
- [ ] P2 Remove the remaining sandbox systems from the tick (gene mutation, faith conversion, schemes, possession) or turn the useful ones (weather, wildlife) into real gameplay

### Phase 4: Strategy

- [ ] P1 AI diplomacy with understandable causes of war: border pressure, resource disputes, rivalry memory, broken alliances. No unprovoked wars. Show the reason in the log and in the nation panel
- [ ] P1 Military recruitment through buildings: barracks, then unit types per era with clear costs and counters; slower, readable battles that keep civilian speed unchanged
- [ ] P2 Diplomacy panel: trade agreements, resource exchange, alliance, peace, with the AI's attitude shown
- [ ] P2 Victory conditions for single player: survival plus a choice of conquest or era goals, replacing the always-on RIVALS LEFT banner

### Phase 5: Visuals

- [ ] P2 Consistent sprite scale (people small next to buildings and trees), era-distinct architecture pass, less noisy biome colors
- [ ] P3 Replace the remaining Unicode symbols and arrows in the UI with pixel icons

### Phase 6: Performance

- [ ] P1 Remove the population-based simulation throttle and FPS caps once the hot spots are fixed
- [ ] P1 Per-nation free-home index (replaces the O(people × buildings) home search), spatial grid for building collision, incremental work-node updates
- [ ] P1 Raise the population cap (1,400) and building cap (700) to targets backed by measurement
- [ ] P2 Seeded PRNG plus a fixed-step loop (also multiplayer foundation 1 and 2)
- [ ] P2 Replace UI polling timers with event-driven updates; avoid rebuilding HTML that hasn't changed
- [ ] P3 Move pathfinding or AI planning to a Web Worker if profiling shows it is needed

### Phase 7: Polish

- [ ] Save/load regression tests per release, including loading old saves
- [ ] Tutorial re-test whenever a system it teaches changes
- [ ] Consolidate the CSS override layers (lots of `!important`)

## 5. Versions

| Version | Focus |
| --- | --- |
| v10 | Imported baseline |
| v11 | Phase 2 core: tutorial, objectives, founding and starting conditions, sandbox biome removal, first-minute bug fixes. See `CHANGELOG.md` |
| v12 (next) | Finish Phase 2: contextual "why" messages, hide locked content, resource labels and summary |
