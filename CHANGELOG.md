# Changelog

## Warbox 2.1: smarter troops, detailed towns, world wars (December 2026)

### Pathfinding

Troops now reach where they are sent. Before, soldiers often stopped short behind a lake edge, a town or another squad and stayed there.

- **Routes keep clear of edges.** Whole-map routes keep a margin from cliffs and water. Each soldier heads for the furthest point it can see on the route, and uses a small local route to get round tight corners.
- **Troops make way for each other.** A soldier bends around friendly troops in its path, keeping right when meeting another squad head on. Moving troops ease past standing ones, and a soldier that stops making progress sidesteps and tries again.
- **Armies march as one block** behind a lead squad, fall into column through narrow ground, and re-form on the far side. Each squad stops at its own spot instead of crowding the centre.
- **Squads are sensible about targets.** They only chase enemies they can reach, step back onto land if they end up somewhere impassable, wait a limited time for stragglers, and spread out when several are sent to the same spot.
- **Faster, too.** Enemy searches skip grid cells that hold only friends, so the same results cost about a quarter less time.

Measured with the new movement benchmark (`node tests/pathing_bench.mjs 8`). It runs the real simulation on every map type with no AI, 8 trials each. "Before" is Warbox 2.0 on its own Large map (92×62).

- *Arrived:* the squad reached its spot.
- *Time:* median march time against the ideal walking time.
- *In formation:* soldiers within 1.2 tiles of their place.
- *Stranded:* soldiers more than 4 tiles from their squad.

| Scenario | Arrived (before → after) | Time | In formation | Stranded |
| --- | --- | --- | --- | --- |
| Long march, one squad | 99% → 100% | 0.99× → 0.87× | 79% → 99% | 19% → 0% |
| Army of six | 99% → 100% | 0.95× → 0.98× | 90% → 99% | 8% → 0% |
| Two armies crossing paths | 99% → 100% | | 93% → 99% | 4% → 0% |
| Eight squads sent to one spot | 100% → 100% | | 91% → 99% | 3% → 0% |
| Marching through a standing army | 100% → 100% | 1.02× → 1.01× | 90% → 99% | 7% → 0% |
| Army of twelve in the highlands | 100% → 100% | 1.00× → 1.04× | 93% → 98% | 4% → 0% |
| Attack across a river (enemy beaten in 2 min) | 38% → 100% | | | |

When eight squads are sent to one spot, they used to pile on top of each other: 672 pairs before, 13 now.

### Eight nations on Large maps

- **Bigger Large maps:** 120×80 tiles with about 66 regions, for up to 7 AI rivals. Medium takes up to 5 rivals and Small up to 3, and the setup screen offers the right counts for each size.
- **Four new nation colours:** Violet, Rose, Teal and Onyx.
- **Smooth with a full map:** eight AIs played 15 minutes on Large with up to 1,144 soldiers. A simulation tick averaged 1.7 ms (worst 12 ms), and the browser held 60 fps, zoomed out over about 1,000 soldiers.
- **Old saves still load,** with their wars intact.

### Buildings

- **Every building is a detailed toy model** in three-quarter view, with lit and shaded sides, textured roofs, windows, doors and props. Models are drawn at three times screen resolution, with a smaller copy for far zoom.
- **Each age has its own architecture:** timber and thatch, then stone and tile, then brick and smokestacks, then glass and concrete. Houses come in three designs.
- **New models for every building:**
  - capitals: a castle, a bastioned palace, a town hall with a clock tower, a domed capitol;
  - barracks, markets and forts;
  - workshops: a smithy, a windmill, a factory and a power plant;
  - bandit camps and building sites.
- **Living towns:** chimneys, smokestacks and camp fires smoke when you zoom in, and towns sit on a ground patch that grows with them.

## Warbox 2: a complete rebuild (December 2026)

Warbox 2 replaces the pixel sandbox with a short, readable strategy game: a war of nations fought by toy soldiers, swords to tanks in fifteen minutes. No code or saves carry over from v11. The originals are kept untouched in `legacy/` (v10 and v11).

### Cut

Every v11 feature was marked keep, rebuild, merge or cut; `docs/AUDIT.md` has the full list with reasons. The largest cuts:

- **The sandbox:** all 51 sandbox tools, from terrain painting to god powers, plus ores, weather, day and night, and the globe view. None of them asked the player for a decision, and several made the map hard to read.
- **Simulated civilians:** genes, races, religions, families and the settler founding phase. You start with a capital and act in the first second.
- **The sprawl:** 11 resources became 3; about 40 building types became 4; a 43-technology tree and 60 unit upgrades became four ages with one doctrine choice each.
- **Ships, planes and the space age.** Land war keeps battles readable.
- **Interface clutter:** the 29-step tutorial, objectives panel, first-time notes, flag designer, performance switch, key rebinding, error-recovery panel and load governor.

### New

- **Regions:** claim land next to yours, grow towns, and give each region one building: Barracks, Fort, Market or Workshop.
- **Three resources, each with a job:** Food feeds the army, Wood buys land and buildings, Gold recruits and buys ages. A surplus can be traded at half value.
- **Squads, not individuals:** four roles with clear counters (Line beats Shock, Shock beats Ranged and Siege, Ranged beats Line, Siege breaks walls), formations, routing and reinforcement at barracks.
- **Four ages** (Medieval, Gunpowder, Industrial, Modern) that transform every unit, each with a choice of two doctrines.
- **Matches that end:** Conquest, Domination or Endless; Total War and the Last Stand raise the pressure late in a match, and multiplayer has a 15-minute limit.
- **AI rivals** with four personalities and three difficulties. They expand, trade, make alliances and declare war, and always say why.
- **Bandit camps** that guard loot near your borders.
- **Multiplayer:** 1v1 and 2v2 with room codes, AI fill-ins, reconnecting, an AI that holds a dropped player's nation in 2v2, desync recovery and one-click rematches, on maps that are exact mirrors.
- **A 5-minute tutorial** that teaches by playing.
- **Commander rank,** which unlocks map types and the Large map size. Nothing unlocked makes an army stronger.
- **A new look:** a painted toy diorama with bobbing, toppling toys, particles, a live AI match behind the title, and procedural music and sound.
- **Saves:** five slots plus an autosave, with export and import.
- **Phones and tablets:** touch controls and a compact layout.
- **One-file offline build,** a test suite, and a fairness script for mirrored AI duels.

### Under the hood

- A deterministic simulation at 20 ticks per second with seeded randomness, separate from rendering. Every action is a command, so the same code runs in the browser, in Node tests and in multiplayer.
- A dependency-free lockstep relay server (`npm start`) that also serves the game.
- Smooth online play: the server's turn clock never drifts, and each client buffers turns just enough to absorb network jitter. Over a lossy 120–200 ms round trip, stutter fell from 13% of play time to about 2%.
- About 60 fps with 1,000 soldiers fighting (59 fps measured in headless Chromium).
- Every balance number lives in `src/config.js`.

## v11: a first 15 minutes that teaches (December 2026)

The focus of this version is the new-player experience: Phase 2 of `docs/ROADMAP.md`.

### Added

- **Welcome screen** on the first new world: what Warbox is, the main controls, and a choice between starting the tutorial and playing without it. The game is paused while it is open.
- **Interactive tutorial,** 10 lessons and 29 steps, taught through real play: the world, founding your nation, resources, building, people and food, research and eras, expansion, defence, diplomacy, and the road ahead. Each step highlights the button to press, shows live progress (for example "Farms placed: 0/1") and advances by itself when done. You can go **back**, **skip a step**, **pause**, **review** any finished lesson, **restart**, or **turn it off** at any time from the guide box, HELP, or the Esc menu. Steps that depend on waiting (construction, a birth) offer "continue anyway" after a while.
- **"Your next objectives" panel:** after or instead of the tutorial, up to 3 suggestions drawn from the state of your nation, such as no farm, homes full, food falling, research available, era ready, no barracks, no rally flag, or time to found a new town. Alerts come first (enemy soldiers at your buildings, food running out), and most suggestions have a one-click BUILD, RESEARCH or WAR TAB button. It can be minimised.
- **First-time menu notes:** a short explanation the first time you open the Build menu, War tab, Unit Upgrades, Nations panel and Save panel.
- **Version label** on the title screen and in the browser tab.

### Changed

- **Founding:**
  - 10 to 20 settlers (was up to 50). The counter reads "SETTLERS PLACED: 12 / 20 · READY TO FOUND".
  - As soon as 10 are placed, a panel appears with a **CHOOSE CAPITAL SITE** button. Before, the prompt only appeared after switching to the hand tool, which nothing told you to do.
  - The capital starts with a town hall and **5 houses (room for 20)**. Before, it got at least 13 finished houses (room for 52).
  - The capital also starts with 30 extra food, so people do not go hungry before the first farm produces.
- **Housing per era is now 4 / 5 / 6 / 8** people per home (Medieval / Gunpowder / Industrial / Modern). It was 4 in every era.
- **Settings tab** shows only what matters in Survival: the ore overlay, controls and saves. The terrain brush, blank map, weather, wind, gene law and subspecies controls are gone.
- **How to Play** text rewritten to match the game, and the Nations panel's long help paragraph replaced with two accurate sentences. The old paragraph claimed nations attack rivals that look weaker, which they don't.
- **Multiplayer** on the title screen is now a plain note ("coming in a future update") instead of a button that did nothing.

### Fixed

- **Nations could be wiped out without the player doing anything wrong.** World generation scattered sandbox biomes into every map. Settling on "Singularity Swamp" gave people plague and then turned them into zombies. New worlds now use only the 13 natural biomes, and the plague, zombie and mutation effects are removed, including for old saves that still contain those biomes.
- The "Realm Ledger" notification stayed in the middle of the screen forever. Notifications now fade out as designed.
- "Step 1" told you to "keep placing until you have 10" when you already had 16.
- The founding message promised "a farm and a granary" that were never built.
- The flag designer no longer pops up the moment your nation is founded. It's still one press of **F** away.
- **Esc** could not close the pause menu (it closed and instantly reopened), and closing the Controls overlay with Esc also opened the menu. Esc now closes whatever is open, and the pause menu really pauses the game.
- **T** ("next tab") cycled through tabs that don't exist in Survival, and closing Settings with **G** switched to a hidden tab.
- The tab title said "Space Age" and the page title said "Survival v7".

### Removed

- **Pressing A declared war on the nearest nation,** and a red ATTACK NEAREST button was on screen from minute one. Both are gone; war is declared deliberately from the War tab.
- **Random world events** every minute (heal everyone, a meteor, an illness, free food for every nation), which had no cause in the simulation.
- **Four overlapping guidance systems,** replaced by the tutorial and the objectives panel:
  - the STEP/NEXT advisor box;
  - the war-first SUGGESTED ACTIONS checklist (barracks, then 25 soldiers, then "crush your rivals");
  - the 33-step UI tour, which still described tabs that no longer exist;
  - the How to Play popup that opened by itself.
- The brush-size box in the corner, which only served sandbox terrain painting.

### Saves

- No save format change. v10 saves load in v11 (tested), keeping their larger starting towns. Tutorial progress is stored separately on this device and is never part of a save.

### Tests performed (headless Chromium, desktop 1280×800 and iPhone 13 emulation)

- The complete tutorial played as a new player would, from the welcome screen to "Tutorial complete", then reviewing a finished lesson. Every step advanced from real game state. One exception: "watch a worker" was completed by selecting a person through the game's selection state, because clicking a one-pixel person is unreliable in automation.
- Playing without the tutorial: objectives before and after founding, the HUMAN and BUILD buttons, founding by the hand tool, and a 1,500-day unattended run in which the nation stayed stable.
- Every documented keyboard shortcut (B, W, F, G, N, T, O, P, C, Space, Esc, V, 1–9).
- Saves: a v10 save loaded in v11, a v11 save, reload and load round trip, and tutorial progress resuming correctly after loading.
- World generation produces only biomes 0–12.
- No JavaScript errors in any of the runs above.

### Known limitations

- Tested in Chromium only (desktop, plus phone emulation). Not yet tried on real phones, Safari or Firefox.
- The game keeps running while you read tutorial text (only the welcome screen pauses it). Highlights point at buttons and panels, not at places on the map.
- When an action is unavailable, the game still often shows only red costs, with no sentence saying what to do (roadmap, v12).
- The sandbox systems removed from the UI and world generation still run in the simulation (gene mutation, faith conversion, schemes). They no longer endanger nations, but they cost time each tick.
- AI nations never start wars on their own. They are peaceful rather than strategic (roadmap, Phase 4).
- The population-based slowdown of the simulation (above 300 people) and the 1,400-person cap are unchanged (roadmap, Phase 6).
- Technology cards in the Research section have blank icon boxes (unchanged from v10).

### Next priorities

1. **v12:** say why something can't be done, everywhere: shop cards, war tools, upgrades. Hide locked war tools and upgrade cards. Label the resource bar, and show food production against consumption.
2. Population and economy pass (Phase 3): long-run growth check, fewer resource types, a production and consumption summary.
3. Performance (Phase 6): fix the housing search and movement hot spots, then remove the population throttle and raise the caps.
