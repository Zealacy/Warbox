# Warbox 2 progress

Working checklist for the rebuild. Ticked items are done and verified in a browser.

## Stage 0: Preparation
- [x] Back up v10 (original single file) and v11 untouched in `legacy/` (+ local tag `legacy-v11`)
- [x] Audit every v11 feature and button (`docs/AUDIT.md`)
- [x] One-page design (`docs/DESIGN.md`)

## Stage 1: Fun core battle
- [x] Project skeleton: ES modules, `src/config.js`, seeded RNG, fixed-step loop
- [x] Map generation: terrain, regions, adjacency, town sites
- [x] Deterministic simulation: squads, soldiers, formations, flow-field movement, combat, counters, projectiles, routing
- [x] Renderer: toy-diorama terrain plate, unit sprite atlas, interpolation, particles
- [x] Input: select squads, right-click orders, camera pan/zoom
- [x] Battle scenario playable; tuned until readable and fun

## Stage 2: Full single player
- [x] Regions: claim, town growth, yields, capture, forts and keeps
- [x] Economy: Food / Wood / Gold, upkeep, expansion cost
- [x] Buildings: Barracks, Fort, Market, Workshop; recruiting queue; reinforcement
- [x] Ages and doctrines
- [x] Bandit camps, militia, Total War, victory (Conquest, Domination, Endless)
- [x] AI personalities, diplomacy with visible reasons, 3 difficulties
- [x] HUD, selection panels, tooltips with "why disabled", event feed, minimap
- [x] Menus: title, setup, pause, end screen; save / load / export / import
- [x] AI-vs-AI headless runs; balance pass

## Stage 3: Multiplayer
- [ ] Lockstep relay server (rooms, codes, turns, command log)
- [ ] Client: lobby, teams, ready, start, rematch
- [ ] Reconnect (snapshot + replay), desync checksums
- [ ] Symmetric fair maps for 1v1 and 2v2; Total War pressure
- [ ] Two connected browser clients tested

## Stage 4: Content, tutorial, polish
- [x] Procedural sound effects and music
- [ ] Tutorial match (teaches by playing)
- [ ] Unlocks: commander rank, doctrines, map types
- [ ] Visual polish: animations, particles, title attract mode
- [ ] Performance: 60 FPS with 1,000 units
- [ ] Single-file offline build, README, hosting notes, final report
