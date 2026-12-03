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
- [x] Lockstep relay server (rooms, codes, turns, command log); commands are whitelisted and sanitized, and the sender is stamped by the server
- [x] Client: lobby, teams, ready, start, AI fill-ins, rematch
- [x] Reconnect (snapshot from a connected player, or full replay), 45 s grace, then AI takeover in 2v2 (handed back on return) or a concession in 1v1
- [x] Desync checksums every 5 s; the majority state wins and only the diverged client reloads
- [x] Exactly mirrored maps for 1v1 (rotated) and 2v2 (mirrored both ways), with mirrored towns, camps and every unit placement
- [x] Late pressure: Total War (8:00 multiplayer, 15:00 single player), Last Stand 4 minutes later, 15:00 time limit in multiplayer
- [x] Two connected browser clients tested: sync, drop and rejoin, host rejoin, forced desync recovery, abandonment, 2v2 takeover and handback, trading, rematch
- [x] Smooth over real connections: a drift-free server turn clock, and a client playout buffer that measures arrival jitter and plays turns on a steady clock (97% on time)
- [x] Tested over TLS (`wss://`) through a proxy with 120–200 ms round trips and lost-packet stalls: sync, rejoin, surrender, rematch

## Stage 4: Content, tutorial, polish
- [x] Procedural sound effects and music
- [x] Tutorial match (teaches by playing, about 5 minutes, tested end to end)
- [x] Unlocks: commander rank unlocks map types and the Large map size (sideways only, nothing makes an army stronger)
- [x] Visual polish: animations, particles, title attract mode (a live AI match behind the title)
- [x] Performance: 59 fps with 1,000 soldiers fighting in headless Chromium (render 2.5 ms, simulation 1.3 ms per frame); the simulation keeps real time when frames drop
- [x] Trade: 100 of a surplus buys 50 of another resource, so lopsided land is never a dead end; the AI uses it too
- [x] Single-file offline build (`npm run build`), README with hosting notes
- [x] Phone layout: compact two-row top bar, panels as bottom sheets, tap to select and tap to order, touch wording in hints and the tutorial (checked in phone emulation)
- [x] Ctrl+S opens Save in single player
- [x] Final report

## Verification log
- `npm test`: determinism, save/load continuation, mirror symmetry (18 maps), command validation (including trade), a four-AI match, an AI duel, the playout buffer under network jitter, and the server's turn and sanitizing logic.
- Fairness, mirrored AI duels: 80 1v1 games before the economy changes (slot 1 won 41, slot 2 won 39; east side 43, west 37). After the trade and economy changes: 1v1 11 to 9 (median 12.3 min), 2v2 9 to 7 (median 9.7 min).
- Bandits stay within 7.5 tiles of their camp; every camp is at least 11 tiles from a starting capital; the AIs still clear camps.
- Browser (Chromium via Playwright): title, setup, match, tutorial end to end (294 s), two-client multiplayer, trade popover, tooltips, repeated match start and quit without leaked listeners, save and load round trip, one-file build from `file://`.
- Phone (390 × 664 emulation): tap to select, tap to order, close button deselects, army count selects all, region panel as a bottom sheet; the top bar uses 124 px.
- Networking over TLS with emulated internet delay (60–100 ms each way, 2% of packets held 200 ms), 30 s with two clients: stalls fell from 61 (3.8 s) to 8–10 (0.4–0.7 s), frame jank from 8 to 0.5–0.8 ticks/s (localhost: 0.5), and no frames ran several turns at once (before: 12–13). Orders take effect about 350 ms after the click on that link, and the click itself shows at once. `npm test` replays 80 s of jittery arrivals with a hidden-tab gap and checks the same.
- The tutorial rival is capped (30 soldiers, no age-ups) so the lesson cannot be lost while learning.
