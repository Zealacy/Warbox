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

## Stage 5: Warbox 2.1 (smarter troops, detailed towns, eight nations)
- [x] Pathfinding: routes keep a margin from cliffs and water; soldiers aim for the furthest visible point and use small local routes round corners
- [x] Troops make way for each other (keep right head on, give way by firmness) and sidestep when they stop making progress
- [x] Armies march as a block behind a lead squad, fall into column through narrow ground and re-form; each squad stops at its own spot
- [x] Squads only chase reachable enemies, get back onto land, wait a limited time for stragglers and spread out at a shared destination
- [x] Movement benchmark (`tests/pathing_bench.mjs`) with seven scenarios, run against the old code and the new
- [x] Large maps of 120×80 with about 66 regions and up to 7 rivals; four new nation colours; the war table holds 8 nations
- [x] Saves from version 2 migrate with their wars intact
- [x] Detailed buildings for every age: houses in 3 designs, capitals, barracks, markets, workshops, forts, camps and building sites, with smoke and town ground patches
- [x] Checked in the browser: 8 nations on Large at 60 fps, setup screen on desktop and phone, the one-file build

## Stage 6: Warbox 2.2 (painted toy soldiers and land)
- [x] Shared toy drawing kit (`src/render/toy.js`) for buildings, soldiers and terrain: oblique projection, materials, shaded boxes, cylinders, limbs and balls
- [x] Soldiers: a shaded figurine for every role and age, six frames each (stand, four steps, attack), uniforms and headgear per age, team-coloured bases
- [x] Vehicles and machines: horses, armoured cars, tanks with moving tracks, catapults, cannons, howitzers and rocket trucks
- [x] Figures drawn as vectors at the exact zoom, a row at a time within a frame budget; a base sheet stands in meanwhile
- [x] Land: rounded coasts with fillets, surf, cliff faces and an ink outline; water deepening from the shore; fields, log piles and ore by region type; shaded trees, pines, hills and mountains
- [x] Ground painted at the exact zoom in 512 px tiles, nearest the centre first; only tiles near a region that changed hands are repainted
- [x] Checked in the browser: 8 nations on Large at 60 fps at every zoom, every age in a match, phone, tutorial, the one-file build

## Stage 7: Warbox 2.3 (boats and sea crossings)
Design: a **Harbour** (new building, coastal regions only) lets a nation's squads cross water. Orders stay orders: a squad
sent somewhere it cannot walk to, or much faster by sea, marches to the nearest harbour, boards a boat, sails and lands on
the nearest beach to its goal, then marches on. Boats cannot fight; shooters and towers can sink them. Regions across a
narrow strait count as neighbours for claims once you own a harbour. A new **Archipelago** map type puts nations on
separate islands.
- [x] Map: water bodies, a pier and dock for every coastal region, sea neighbours across straits
- [x] Map: Archipelago type (islands for every map size, mirrored for multiplayer)
- [x] Pathing: sea fields (land plus water, boats land anywhere, board only at harbours)
- [x] Units: route planning by sea, marching to the harbour, boarding, sailing, landing; boats steer apart
- [x] Rules: Harbour building, claims across straits, boats ignored by captures and town alarms, shot by shooters and towers
- [x] AI: builds harbours when land runs out or a target lies across water, claims and attacks across the sea
- [x] Look: boats for every age (longship, galleon, steamer, landing craft) in team colours, wakes, boarding and landing
- [x] Look: Harbour buildings with a jetty for every age; splashes, an empty boat pulling away after a landing, sinking boats
- [x] Interface: Harbour button (coastal regions only) and key P, claim refusals that point to a harbour, enemy landing alerts, sounds, Archipelago in the setup screen and lobby
- [x] Tests: determinism with boats, archipelago maps for every size and symmetry, a crossing, AIs expand over water
- [x] Checked in the browser: matches on Archipelago and Continent, speed with 8 nations, phone, one-file build

## Warbox 2.3.1 (whole-army orders: every squad goes)
Report: ordering the whole army (Q, then right-click) too often left squads standing or stuck. A benchmark of whole-army
orders after six minutes of AI play (4 seeds on each map type, 5 targets each) found four causes, now fixed:
- [x] A squad re-forming after a rout took the order, then stood still when it had re-formed: it now marches on
- [x] A routing squad ignored the order: it keeps it and follows it once it has rallied
- [x] An order into water ends the army's route on the shore; a squad that reached that point with its own place still more than 6 tiles off stood on it for good: it now leaves the route there
- [x] On islands, a squad at the edge of a wide army could get a place on another island or across water from the point clicked: it sailed, landed and stopped. Every place is now on the same ground as the point clicked (`Pathing.same`, from land components worked out once per map)
- [x] Squads on an island where their nation has no harbour ignored orders over water: boats now fetch them off the nearest beach (if the nation has a harbour anywhere; 7 s to board, an empty boat rows in). With no way at all they go as near as they can, and the player is told why
- [x] Safety net: a marching squad that has not budged for 3 s leaves the army's route, or stops if it is within 2.5 tiles of its place
- [x] Test: a whole army spread over two islands, with a re-forming and a routing squad, gets to a far island; replays identically, including from a save taken while a squad runs

## Warbox 2.4 (building slots, Farm and Lumber Mill)
- [x] Regions hold a list of buildings (`R.buildings`); 2.3 saves migrate (state version 4)
- [x] Map data: `slots` 1, 2 or 3 per region, set without drawing from the random generator, so terrain is unchanged. Strongholds are bandit camps with three bands: 1 on Small/Medium single player, otherwise 2. Two-slot regions are those nearest the middle and evenly split between starts: 3 or 4, mirrored in multiplayer
- [x] Farm (food) and Lumber Mill (wood); Farm, Mill and Market give 0.9 × town level multiplier, × 1.5 on matching land
- [x] Build rules: no duplicates, slots full, one build at a time; Barracks + Workshop recruits all four roles
- [x] AI: farms and mills when short, only after its first barracks; saves for military buildings
- [x] Region panel: slot tag, building list with output, slot boxes, build buttons while slots are free; keys O and L
- [x] Art: farm and lumber mill models for all four ages; up to three buildings drawn per town, houses kept clear
- [x] Test: slot counts per map, strongholds, building rules, develop raises a mill's output, 2.3 save migration

## Warbox 2.5 (graphics)
- [x] Squad banners scale with the zoom (full size at the normal zoom, never below 42%); hit test scales with them
- [x] Camera: the board is centred when it fits the view, otherwise its edges stop at the screen edges
- [x] Banner redrawn: rippling swallow-tail cloth, folds, hem, gilt finial, gradient strength bar, selection glow; gradients cached per colour (no fps cost)
- [x] Resource tokens (wheat sheaf, logs, coins) as SVG with gradients; the same art drawn on the map's region plaques as images
- [x] Region plaques: shadow, gradient face, inner highlight, token well
- [x] New game screen: map cards with painted previews, size, a rivals stepper, difficulty; the rest under More options; sticky Start on phones
- [x] Interface layer: gradient faces, inner highlights, ambient shadows, gold gradient, gradient logo, title lighting, blurred modal backdrops, smooth minimap, soft view lighting
- [x] Stale setup tooltip hidden when the screen changes

## Warbox 2.5.1 (squads and soldiers stuck by mountains, crowds and fights)
- [x] Whole-squad census (marching or fighting, same state and order for 8 s, no blow and the soldiers' centre moved under 0.5): 6,134 of 36,062 squad-seconds in 2.5. Nearly all were squads in "fight" with no soldier holding a target: they backed each other up from engage + 6 tiles while soldiers acquire within 6-8
- [x] Support only for squads that landed a blow in the last 2 s; soldiers with no enemy in reach go for their squad's foe; no blow for 8 s (PATHING.giveUp): the squad carries on with its order and answers only enemies right next to it for 6 s (PATHING.calm). Census after: 7 of 17,827
- [x] Test: four AIs on a Continent for 6 minutes, no squad frozen (without the fix: 381 squad-seconds)
- [x] Census of stuck units in AI matches (every map type): the paths were right. Stragglers were wedged in other squads standing against rock (equally firm once their own squad stopped), or shoved back by a crowd as fast as they walked
- [x] A soldier more than 0.6 tiles from its place counts as marching; marching soldiers are not pushed back by standing friendly troops of other squads (those still step aside)
- [x] Stuck detection measures progress after shoving; a sidestep goes to the open side; held up twice running: slips through other troops for 2.5 s
- [x] Test: four AIs on Highlands for 7 minutes, no soldier stuck away from its squad (2.5: 8 soldier-seconds)
- [x] The archipelago test checks that every surviving AI built a harbour at some point (one can lose it in a war)

## Warbox 2.6 (a calmer, cleaner look)
- [x] Interface restyled from scratch (styles/game.css): paper surfaces, hairline borders, soft shadows, ink primary buttons, a brass accent, Cinzel display type with Inter for text, slim bars, pill tags; phone layout kept
- [x] Logo in Cinzel between gold hairlines; new favicon; map cards on the setup screen repainted in a muted palette
- [x] Sea: wooden frame and coast glow removed; depth ramp computed on the board plus its margin, scaled up and blurred, fading into the open-sea colour; the plate's edges fade into it too
- [x] Borders: clipped to the land shape and to each owner's area (no square beads past a rounded coast); one band in the owner's colour with a dark edge; fill tint 0.18; owned mountains drawn again over the tint so they stay grey
- [x] Thinner, lighter ink on coasts, cliffs, hills and peaks; fewer hills and waves
- [x] Flat label pills, softer outlines, hit flashes and beacons; battle effects without ink outlines; slim town bars
- [x] Minimap built from the painted plate with an owner overlay, round squad dots, a clearer view frame
- [x] Fix: the PAUSED banner is hidden while a dialog is open

## Warbox 2.7 (menus without the AI look)
- [x] Researched the current AI-look tells (December 2026 write-ups): Inter, purple gradients, glass blur, uppercase tracked labels, pills, icon-on-everything, centred stacks, and the newer "tasteful default" of cream, serif headings and dark ink buttons. 2.6 matched nearly all of it
- [x] New rules in docs/DESIGN.md, each taken from the game: sea-blue solid panels, the player's colour as the only bright colour (src/ui/theme.js), Big Shoulders (stencil for the logo) and Signika, 2-3 px corners, buttons with a hard bottom edge, menus as left-hand lists with the squad standard as marker, kbd keys
- [x] styles/game.css rewritten; title, setup, load, settings, lobby, pause, nations, doctrine, victory and defeat moved to the left-hand panel; decorative icons, uppercase labels, middle dots and the footer slogan removed
- [x] Map labels as square plaques in Signika; floating numbers in Signika
- [x] Dated checklist of tells in docs/DESIGN.md, to recheck before any visual change
- [x] Fixes: PAUSED banner behind the save screen; "1 regions"

## Warbox 2.8 (back in the toy box; harbour and alliance income)
- [x] styles/game.css rewritten as toy pieces: trays with a moulded lip, chunky buttons that press down, pressed-in picked options, Titan One / Baloo 2 / Gochi Hand; phone layouts kept
- [x] WARBOX as wooden alphabet blocks (src/ui/logo.js); block-letter favicon
- [x] Splash line under the logo from the owner's list (src/ui/splash.js): shuffle bag, changes every 9 s or on click, timer cleared when the title closes; credit line on tape, names alternate each time the game opens (localStorage `warbox.creditFirst`)
- [x] Redrawn resource tokens (src/ui/icons.js)
- [x] Board: wooden toy chest with brass corners in the margin, rug colour outside it, brighter sea ramp and waves, whiter surf, full-ink coastline; region labels as toy tags in Baloo 2; floating numbers in Titan One
- [x] Harbours yield gold and food (HARBOUR_YIELD); allies and teammates trade (ALLIANCE.trade, more per age); declaring war on an ally sets `broke`, and the betrayer deals and takes damage at 70% against that nation (units and towns) until peace or a fall; Merchant AIs offer trade alliances
- [x] HUD: harbour yield in the region panel and build tip, trade per ally and betrayals in the Nations panel, a warning on "Declare war" against an ally, trade in the resource tooltips
- [x] Movement: squads well ahead of their army-block place wait instead of marching back; two-gun batteries wait for a straggler

## Warbox 2.8.1
- [x] Credit strip removed from the title screen at the owner's request (markup, `credit()` in src/ui/splash.js, its styles and the Gochi Hand font)

## Warbox 2.9 (ages that change how you play)
- [x] `AGE_PERKS` in src/config.js: per-age tower reach and damage, walls, squad size, trade rate, free regions, boat loading, building yield, build and growth time, top town level, refill in the field, home speed, extra slot for level 4 towns, claim reach, time and count, recruit time, queue length, siege reach, upkeep
- [x] src/sim/ages.js: the one lookup for every perk and doctrine; commands, world, units, renderer and AI all ask it
- [x] Smaller stat steps (×1.25 / 1.5 / 1.75), recruit cost ×1.5 / 2.1 / 2.8, `AGE_DISCOUNT` (another nation already there, fewer regions than the leader)
- [x] Nine doctrines, three per age (attack, defence, economy); Railways and Barrage kept for old saves
- [x] Level 4 towns (`LEVEL_MULT[4]`, `LEVEL_UP_TIME[3]`, `DEVELOP.mult[4]`); an extra building slot for them in the Modern Age; a fourth build spot and a wider square in the town art
- [x] Claims two regions out through an unowned middle region (also across the sea with a harbour); several claims at once
- [x] Squads refill in the field (`refillInField`), paying the barracks price share; `strengthen()` rescales soldiers, walls and squad sizes when an age or doctrine lands
- [x] Saves: `STATE_VERSION` 5 with a migration that rescales troops and walls of 4 and older saves and grows their squads
- [x] AI: picks doctrines by personality (defence when losing), develops towns to level 4, claims far regions, queues deeper, scales its army to the upkeep; its gold hoard at most doubles its army; an alliance of every nation left breaks up in Total War
- [x] Interface: "{age} brings" list on the age card (open on desktop, closed on phones, remembered), doctrine dialog with what changed and three cards, tooltips with live numbers (squad size, yields, town level of 3 or 4, claim time and reach, trade rate), level 4 slot note, doctrines in the Nations panel; the tutorial's "A new age" step rewritten
- [x] docs/TEXT_REVIEW.md: changed lines updated, new lines 121 to 154

## Warbox 2.10 (doctrine paths)
- [x] `DOCTRINE_NEXT` in src/config.js: each Gunpowder and Industrial doctrine leads to one follow-up in the next age (18 doctrines, 27 paths); follow-up numbers in `DOCTRINE`, descriptions built from them; `DOCTRINE_KINDS`
- [x] `doctrineOffer(doctrines, age)` in src/sim/ages.js: a pure function of the picks so far; the follow-up of the last pick replaces the standard doctrine of its kind. `doctrineRefusal` gives the reason a doctrine is not on offer, used by the doctrine command
- [x] Nine follow-ups in the sim: Mass Levy (squad size), Star Forts (towers on forts and keep, cover for defenders), Trading Companies (yield, trade), Total Mobilisation (price, training time), Motorised Columns (speed, field refills), Bunker Line (wall damage, tower rate), Defence in Depth (home damage, refills at home), World Trade (food and wood from markets and harbours, trade), Mass Production (every price)
- [x] Field refills look at a squad only on ticks every refill interval shares, so the faster intervals cost nothing extra
- [x] AI: a doctrine path per personality, ranked from the offer; a losing AI still takes the defence offer, on every difficulty
- [x] Interface: doctrine cards say what they lead to (and what a follow-up follows), with the next doctrine's description on hover; follow-ups have a gold edge; the age card's "{age} brings" list ends with the three doctrines on offer; market and harbour tooltips and yields show World Trade's food and wood
- [x] docs/TEXT_REVIEW.md: line 62 updated, new lines 155 to 174

## Warbox 2.10.1 (even rivals)
- [x] Seat-rotated survey (each personality in each of the four seats on every map) to tell a personality's edge from a seat's: in 2.10 the Opportunist won 55 of 96 matches, and the seats 26, 29, 23 and 18
- [x] Cause found by swapping parts: the Opportunist without its "strike a nation at war" rule won 31 of 48, with the Warlord's doctrines 27 of 48; a Warlord given the Opportunist's numbers rose from 13% to 31% of wins. The Opportunist was the only personality without a weak spot
- [x] Tried and dropped: no alliance trade and a lower Opportunist ally bias (no change), the Opportunist favouring Ranged (it won more), a richer Warlord (more even, but matches 1.1 min longer), allies counting in war decisions (2.7 min longer)
- [x] `PERSONALITIES`: Warlord army ×1.35 (was 1.5), declares war at a 1.3× edge (was 1.05×); Architect army ×0.9 (was 0.7); Merchant army ×0.85 (was 0.55)
- [x] AI: one war at a time for every personality (the Warlord fought two); a tech-minded AI saves for an age only once its army is as big as anyone's
- [x] AI: a nation crushing a neighbour turns down peace (an even war, or one with no shared border, still ends); an alliance of every nation left holds only while someone outside it is left to fight, at any time (was: only in Total War)
- [x] Tests: the bloc breakup before Total War and in it; peace turned down while crushing a neighbour, accepted when even and when far off (both checks fail on 2.10)

## Warbox 2.10.2 (tidy corners)
- [x] AI-look audit of every screen at desktop and phone sizes, the README, docs, CSS and source comments, against tells from fresh searches (`ai-slop-audit-2026-12-20.md`)
- [x] CSS: every corner on the scale in `docs/DESIGN.md`, as variables `--r-key`, `--r-sm`, `--r`, `--r-tray`, `--r-big`, `--r-round` (was 17 different sizes)
- [x] README: new top screenshot from the current build; the multiplayer "Features" list written as sentences
- [x] The last em dash, in a comment in `src/sim/units.js`, rewritten

## Warbox 2.11 (rivals who read the map; ranks that keep giving)
- [x] AI: each doctrine on offer scored by the personality's lean (`lean` in `PERSONALITIES`), how well its line suits the nation now (`doctrineFit`), a small follow-up bonus and a little chance; a losing AI still takes the defence offer
- [x] Situation scores tuned offline on 235 logged AI choices so they stay near 0 normally and rise only for a plain reason: a bigger neighbour, enemies inside the borders, an army abroad, a large nation, markets and harbours, hunger or too much land
- [x] Balance judged on two sets of 24 maps (192 matches): Merchant army ×0.82 (was 0.85), Architect ×0.95 (was 0.9), Opportunist ×1.0 (was 1.05)
- [x] Ranks 5 to 10 unlock toy-box looks: walnut and red painted chests, moss and navy rugs, pennant and square banners for the player's own squads (`UNLOCKS`, `LOOK_CHOICES`, `looksOf` in `src/client/profile.js`; `LOOKS`, `setLooks` in `src/render/palette.js`)
- [x] Settings: a Toy box section with a small picture on each look button and the rank each locked one needs; the title battle behind Settings stops and shows the whole box; the end screen says "Pick it in Settings" after unlocking a look
- [x] Fixed: Screen shake On or Off in Settings jumped to the New game screen (the click reached the setup handler)
- [x] Tests: the AI picks by personality at peace and digs in when losing on every difficulty; an army abroad tips an Opportunist to Supply Lines; hunger and invasion raise the right scores; looks unlock at their ranks and a locked or unknown pick falls back

## Warbox 2.11.1 (say it once)
- [x] Second AI-look audit (`ai-slop-audit-2026-12-20.md`, second pass), this time reading every label and tooltip together and checking for over-explained options
- [x] Tooltips that restated their label cut to name and shortcut; screen-reader labels on the icon-only top-bar, close and tutorial buttons
- [x] Doctrine dialog: short change lines with the numbers on hover; lead cut to one sentence
- [x] Army panel instruction shown only where the hint strip is hidden (900 px and below)
- [x] Resource, unit, region, Claim, Develop, rank, setup and multiplayer text trimmed; the 2.11 changelog line reworded

## Warbox 2.12 (the war room)
- [x] Town under attack: a message when an attack starts (after 20 quiet seconds at that town), a pulsing red ring on the minimap, and the alarm unless the town is on screen; worked out in the interface from the simulation's own fight marker, so the lockstep simulation is unchanged
- [x] Messages carry the region they are about (`feed(..., at)`); clicking one centres the camera there
- [x] Music: a band for each age (`AGE_MUSIC` in `src/audio/audio.js`) with its own key, tempo, chords and rhythms; phrase-built tune; a snare roll into a new band; faster at Total War and the Last Stand
- [x] Match history in the state (`state.hist`: land every 5 seconds, wars, peace, ages, falls, Total War, Last Stand), kept in saves and rejoins
- [x] End screen chart of land over time with those moments marked, hover details, legend; works at phone width

## Warbox 2.13 (the huge map)
- [x] Huge map size: 160×106 tiles, 116 regions, up to 8 nations; 3 strongholds and 6 two-building regions; a 6×4 island grid on Archipelago
- [x] Unlocks at rank 5; the setup screen lists four sizes, two by two on phones up to 440 px wide
- [x] AI: `powerNear` counts soldiers through the spatial grid (`eachNear` in `src/sim/units.js`) instead of the whole soldier list
- [x] AI turns spread evenly over a cycle of the old average length (think time plus 2 ticks), so AIs of the same difficulty never share a tick
- [x] Tests: Huge maps in the slot, island and eight-nation checks, with a 3-minute eight-AI Huge playout

## Warbox 2.14 (online multiplayer)
- [x] The room logic moved out of the Node server into `src/net/relay.js`, shared by the server and the browser; turns go out in batches (`turns` messages), and players who miss a batch ask for it again
- [x] `src/net/cloud.js`: a Supabase Realtime connection (Phoenix protocol over a plain WebSocket, no library), one broadcast channel per room code, the room run by the creator's tab on a worker beat that keeps going in a hidden tab, messages packed per 25 ms beat and split into pieces over 60 KB
- [x] Takeover: a host that leaves says goodbye and the next player in slot order runs the room at once; a host that goes silent for 8 s is replaced once the player has checked their own link; the room's epoch settles any double claim
- [x] The host's own turns wait twice its measured round trip, so its orders land no sooner than the others'
- [x] Lobby: no Server box; `?server=local` or `?server=ws://…` uses a Warbox server instead
- [x] Supabase project "warbox" (free plan, us-east-1): Realtime only, plus a one-row `lobby_ping` table (read-only through row level security) read when a player goes online, so the project counts as in use
- [x] Tests: a stand-in for Realtime (`tests/fake_realtime.mjs`) runs create, join and lockstep play, a rejoin from a snapshot sent in pieces, and a takeover with the AI stepping in for the old host

## Warbox 2.14.1 (fits the screen)
- [x] Third AI-look audit (`ai-slop-audit-2026-12-21.md`), centred on what 2.12 to 2.14 added: room text, alerts, end screen, README
- [x] Room screen: lead cut to the map name, AI rows say "Normal AI", Ready and Unready, Copy reports a failure, room codes no longer described as letters
- [x] Top bar: cards keep their natural width; income under the stocks from 1024 to 1279 px, age card on a second row from 701 to 1023 px
- [x] Hint strip clear of the minimap; hints that don't fit wrap out of sight
- [x] Padlock icon for locked choices; "flag" for a squad's marker in every hint, Settings and unlock names
- [x] README: what counts as use of the free project corrected, screenshot retaken

## Warbox 2.15 (the map maker)
- [x] Map format: `src/sim/mapcode.js` turns a map into a text code and back, with a checksum and checks on every value; `src/sim/custommap.js` builds the playable map with the generator's region code, which moved to `src/sim/regions.js`
- [x] Built-in maps unchanged: fingerprints of maps from 2.14.1 match for every type, size and symmetry
- [x] Checks (`src/sim/mapcheck.js`): capitals, colours, land and sea routes between nations, harbours, towns nobody can reach
- [x] Editor (`src/editor/`): brushes, fill, rivers, towns, capitals, camps, region settings, mirror mode, undo and redo, autosave; mouse, pen and touch
- [x] Rules, problem list, test matches that return to the editor, custom maps in New game, saves that carry the map
- [x] Sharing by link (up to 2,000 characters), file and text code; imports refused with a reason
- [x] Multiplayer: the room keeps the map's code, sends it once to each player, and starts only when every player's build has the same fingerprint; rejoin and takeover keep the map
- [x] No rank points on custom maps
- [x] Tests: maps survive export and import, thousands of damaged or hostile codes, exact mirrors, replays from saves, an AI match to the end, every edit leaving a legal map, sharing, an online room in step, and a rejoin and takeover on a custom map

## Warbox 2.16 (naval war)
- [x] Two warships at the Harbour, squads of one ship: sailing on water-only flow fields, sea fights, shelling, blockades, forts with more reach at ships, repairs at harbours (`src/sim/ships.js`, numbers in `ROLES`, `COUNTER`, `RECRUIT`, `SHIPS` and `BLOCKADE`)
- [x] Orders with a target (attack one squad, escort a boat), each refused with a reason; they pass the multiplayer whitelist; saves are version 6 and older ones load
- [x] Eight ships drawn in the toy style (`src/render/warships.js`) with wakes, smoke, fire and sinking; badge, panel, messages and minimap ring for blockades
- [x] Mouse, keyboard and touch: keys 5, 6 and V, ship count at the top, tap to sail, attack or escort
- [x] AI at sea (`src/sim/ai_navy.js`) on every difficulty; none on maps with one landmass
- [x] Balance against 2.15: Continent, Highlands and Twin Rivers play out soldier for soldier as before. On Archipelago four-AI matches take 11.0 minutes (10.6 before) and duels 6.6 (6.3 before); ignoring the sea loses 42 of 64 duels, putting everything into ships wins 24 of 48
- [x] Speed: eight Hard AIs on a Huge Archipelago take 3.7 ms a tick on average (2.8 in 2.15) with up to 62 ships, worst tick 21.5 ms of the 50 allowed
- [x] Tests: replays from saves, ships never stuck or on land, ships wait where they are sent, blockades stop and restore income, shelling never captures, forts and siege sink ships, repairs, refusals, AIs at sea on each difficulty and none on land maps

## Warbox 2.17 (real toys on a real table)
- [x] The board is drawn in WebGL 2 by hand-written code in `src/render3d/`, with no libraries and no image files: physically based plastic, metal, wood, felt, card and cellophane under one window light, with soft shadows, ambient occlusion and depth of field. Flags, names and marks stay on the sharp 2D canvas above it
- [x] Every model is sculpted in code and meshed in background workers: soldiers of every role and age with bases and seam lines, guns, vehicles, boats and warships, houses, forts, harbours, farms, trees, hills and mountains
- [x] Motion: soldiers rock as they march, tip and fall over; vehicles lose parts; cotton smoke, sand and plastic chips; boats shed planks as they sink
- [x] Interface as packaging: corrugated card, punched card buttons, stickers, label tape; map pictures and map maker tools photographed from the board
- [x] Graphics setting (Auto, High, Medium, Low, Classic), changed in the middle of a match. Auto steps down on slow frames and uses Classic where the browser draws in software; a lost graphics context is rebuilt
- [x] Teams at a glance: helmets and shoulders are in the nation's plastic, measured as the share of a soldier's upper half in its colour (pikemen 63% to 81%, spearmen 65% to 79%, cuirassiers 50% to 56%; the rest 72% to 90%)
- [x] Speed: a whole Huge map at High went from 12.0 to 3.7 million triangles with far-off copies; Low draws 0.75 to 1.9 million
- [x] `src/sim`, `src/net`, `server`, `src/config.js` and `src/client/input.js` are unchanged from 2.16
- [x] `npm test` passes (60 checks). New: every toy on the board can be built (198 models); it fails if a model's code has a missing name, which happened to the catapult during the final tidy
- [x] Browser (Chromium via Playwright): real mouse, keyboard and touch input at 1280 × 800 and on a phone size, a two-player match between the new board and Classic, the graphics setting, a lost graphics context, the map maker, and the one-file build (1,410 KB) from `file://`; no page errors
- [ ] Frame rate on a real graphics card, a real phone, Safari and Firefox: not tested, since the test machine draws WebGL in software

## Warbox 2.18 (planes on wires)
- [x] Airfields and two planes with a biplane and a jet each: sorties, rearming, range, Fighters that take off by themselves, anti-aircraft fire that is equal in every age, bombs with splash, planes lost or moved when their Airfield falls (`src/sim/planes.js`; numbers in `ROLES`, `COUNTER`, `RECRUIT`, `BUILDINGS` and `AIR`)
- [x] AI builds, uses and answers planes on every difficulty (`src/sim/ai_air.js`)
- [x] Both boards: planes on threads that lean into turns, shadows, bombs, crashes with snapped threads, an Airfield for each age, the range ring. A place name under a plane turns faint
- [x] Mouse, keyboard and touch: keys 7, 8, I, X and H, the plane count at the top, planes on the minimap, sounds, How to play, age card
- [x] Online rooms take only players with the version of whoever made the room, checked against the published 2.17 in a live room both ways round. The version is in `src/config.js` as well as `package.json`; a test keeps the two and the changelog the same
- [x] Saves are version 7; version 6 and older ones load. Matches play out move for move as in 2.17 until the first Airfield goes up (eight AI matches on four map types)
- [x] Balance against 2.17: see DESIGN.md, Aircraft
- [x] Speed: eight Hard AIs on Huge take 4.07 ms a tick on average (4.02 in 2.17) with up to 43 planes; Large 2.04 (2.04)
- [x] `npm test` adds 18 checks, 78 in all: 14 for aircraft, one of them an online match with a rejoin while planes are in the air, and one each for rooms with mixed versions, the version number, the one-file build and faded messages
- [x] The one-file build stops with a message when two files import each other. The first plane code did, and its one-file game opened as a blank page; with the files untangled, eight whole matches replay exactly as before
- [x] Two older faults with clicks: a faded message no longer catches taps meant for the board, and a press on a panel button counts even if the panel redraws under it (75 of 75 presses while planes rearm)
- [x] Browser (Chromium via Playwright): planes picked, sent, brought home and built with a real mouse and with fingers on a phone size; four AI air wars drawn from start to finish on Classic, Low, Medium and High without an error; the one-file build (1,556 KB) from `file://`
- [ ] Frame rate with planes on a real graphics card or phone: not tested, since the test machine draws WebGL in software

## Warbox 2.19 (the opening film)
- [x] Three concepts, a storyboard with a rendered picture for each shot, the owner's go-ahead, then the film: `src/cinema/`
- [x] A film lens and renderer on the toy board's own models and materials: focus, motion blur, lit mist and smoke, shadows, lamps, flares, film grain (`film.js`, `glsl.js`)
- [x] A cast sculpted for the film: a soldier with a face, eyes and eyelids, running legs, bomb, wire, burnt matches, beans, jacks, building blocks, a bedroom at night
- [x] Score and sound made in code and timed to the cuts; about 8 dB between the last breath and the attack; no clipping
- [x] Three critic rounds on frames from every shot, with before and after pictures for the owner
- [x] Gate, skip, replay, hand-over to the title, upright phones, four quality settings, reduced motion
- [x] Models for the film: about 22 s of sculpting on the full setting and 13 s on the lighter ones, spread over worker threads while the film loads and plays
- [x] The one-file build passes on every name of an `export const A = 1, B = 2` line. It used to pass on only the first, which broke the film there; since 2.17 it had also lost the height of the hills, so soldiers who passed one turned invisible (105 of 132 on screen in a 2.18 file after half a minute, 0 now). A new check compares every name asked for with every name given
- [x] `npm test` passes (101 checks), 23 of them new since 2.18; the one-file build (1,783 KB) plays the film from `file://`
- [ ] Frame rate on a real graphics card and a real phone: not tested, since the test machine draws WebGL in software

## Warbox 2.20 (ships and planes in the tutorial)
- [x] The owner picked the tutorial: it never mentioned ships or planes. Two new lessons of their own, Ships and Planes, beside the old one, now First steps (`src/ui/lessons.js`)
- [x] A check plays every lesson by doing only what its steps say: 80 s of waiting in Ships, 64 s in Planes, never more than 24 s at a time
- [x] Played with real clicks and keys at desktop size and real taps on an iPhone-sized screen, all three lessons. That found four faults the first draft had: Kesh's guns shelled the player's capital until there was no money for the Fighter, phones hid the ship to tap behind the card, the enemy bomber was shot down in under a second, and the clock named the wrong goal
- [x] In First steps on a phone, claiming land needs the squads' card closed first; the step now says so
- [x] `npm test` adds 9 checks, 114 in all
- [ ] Watched by a new player: not tested

## Warbox 2.22 (bombs that open the way)
- [x] The owner's go-ahead for two of four ideas for planes: bombed towns stop work, bombed squads hit weaker. The aim: planes and troops together beat an equal side without planes, and planes alone still lose
- [x] A bomb stops a town for 10 seconds, at most once every 20 (`AIR.stun`, `hooks.bombed`, `halted`). A bomber can be sent at any enemy town, not only one with walls
- [x] Squads within 4 tiles of a bomb hit 70% weaker for 10 seconds. The first bomb puts everyone within 8 tiles on guard for 20 seconds, so more bombs there shake nobody
- [x] The AI counts both effects when it picks a target, sends its bombers one by one so they spread over a battle, builds a new Airfield when the front leaves the old ones behind, and answers many planes with many more Ranged squads
- [x] On both boards: a crossed-out hammer with a ring that runs down over a stopped town, crooked flags and stars over shaken squads. In words: region and squad panels, the Bomber card, the age card, How to play, the Planes lesson
- [x] Played with real clicks and taps. That found a fault: sending a bomber at a town from a phone sent it at the militia whose flag hangs over the town. Planes sent at a town now go for the town, with a check
- [x] Tried and left out because the matches did not change: charging sooner when a bomber is ready (the AI already attacks in 95% of its decisions), dropping the bomb just before the armies meet, spending more on planes, waiting for a bigger army first
- [x] Duels of 640 matches: troops with planes win 52% against an equal side that answers planes with Ranged squads (46% in 2.21), and 63% of 256 against one that ignores them (51% in 2.21). All it can into planes wins 42% against no planes and 40% against a mix. Four-AI matches are as long as before
- [x] AI time a tick with eight Hard AIs: Large 2.1 to 2.4 ms, Huge 4.2 to 4.5 ms
- [x] `npm test` adds 10 checks, 131 in all
- [ ] Troops with planes do not clearly beat an opponent that answers well; they are level with it
- [ ] Ideas 3 and 4 (fighters that help on the ground, weaker anti-aircraft fire from Archers): not started, the owner decides

## Warbox 2.21 (a new cut of the opening film)
- [x] The owner asked for more drama and better graphics in the film. A second soldier in a red scarf gives the story something to lose; two new shots (searchlight, bomb) and the other 13 filmed again (`src/cinema/shots.js`)
- [x] New in the picture: mirrors in wet ground, lit and shaded smoke, beams in mist, a burning sky with smoke in front of it, better helmets, faces and hands, muzzle fire
- [x] The score rewritten for the new cut: choir and brass in the second half of the attack, four seconds of dulled hearing after the bomb, the guns bringing it back. Measured second by second against the old one; peaks stay below full scale
- [x] Found on the way: since 2.19 every soldier on the table was drawn at the wrong place in the lamplit shots, far outside the picture. Fixed, with a check
- [x] Critic rounds on every shot, wide and upright, with before and after pictures for the owner
- [x] Cost against 2.20 on the same machine: 10 to 15% more drawing per picture, the same wait before the film starts (20 s in a software renderer)
- [x] Played from the first click to the title at desktop and phone size, from the server and from the one-file build with reduced motion
- [x] `npm test` adds 7 checks, 121 in all
- [ ] Frame rate on a real graphics card and a real phone: not tested, since the test machine draws WebGL in software

## Warbox 2.19.2 (no chirps in the film)
- [x] The owner heard "weird chirpy sound effects". Each of the film's 52 kinds of sound was recorded alone and measured: 15 were high notes, most of them sliding or trilling. They are gone or remade as noise and low taps, and the tune is untouched
- [x] Compared before and after on a spectrogram of the whole film, and in loudness shot by shot (within 1 dB, apart from the drum roll that replaces the whistle)
- [x] `npm test` adds 1 check, 105 in all

## Warbox 2.19.1 (film sound on phones, a new way in)
- [x] The owner heard no sound. Tried with real taps under Chrome's rule and Safari's (read from WebKit's source): both ways into the film make sound. What was left is the iPhone's silent switch, which mutes a page that only uses Web Audio; the film now asks for the rules of a video
- [x] The light switch is replaced by the film's first picture, waiting; no black wait before the first shot
- [x] `npm test` adds 3 checks, 104 in all
- [ ] Heard on a real iPhone set to silent: not tested, there is none here

## Verification log
- `npm test`: determinism, save/load continuation, mirror symmetry (18 maps), command validation (including trade), a four-AI match, an AI duel, the playout buffer under network jitter, and the server's turn and sanitizing logic.
- Fairness, mirrored AI duels: 80 1v1 games before the economy changes (slot 1 won 41, slot 2 won 39; east side 43, west 37). After the trade and economy changes: 1v1 11 to 9 (median 12.3 min), 2v2 9 to 7 (median 9.7 min).
- Bandits stay within 7.5 tiles of their camp; every camp is at least 11 tiles from a starting capital; the AIs still clear camps.
- Browser (Chromium via Playwright): title, setup, match, tutorial end to end (294 s), two-client multiplayer, trade popover, tooltips, repeated match start and quit without leaked listeners, save and load round trip, one-file build from `file://`.
- Phone (390 × 664 emulation): tap to select, tap to order, close button deselects, army count selects all, region panel as a bottom sheet; the top bar uses 124 px.
- Networking over TLS with emulated internet delay (60–100 ms each way, 2% of packets held 200 ms), 30 s with two clients: stalls fell from 61 (3.8 s) to 8–10 (0.4–0.7 s), frame jank from 8 to 0.5–0.8 ticks/s (localhost: 0.5), and no frames ran several turns at once (before: 12–13). Orders take effect about 350 ms after the click on that link, and the click itself shows at once. `npm test` replays 80 s of jittery arrivals with a hidden-tab gap and checks the same.
- The tutorial rival is capped (30 soldiers, no age-ups) so the lesson cannot be lost while learning.
- Movement benchmark, 8 trials on every map type, Warbox 2.0 → 2.1: every scenario now arrives 100% (an attack across a river went from 38%), soldiers in formation 79–93% → 98–99%, stranded soldiers 3–19% → 0%, and eight squads sent to one spot pile up in 13 pairs instead of 672.
- Eight AIs on Large for 15 minutes: 1.66 ms per tick on average, worst tick 12 ms, peak 1,144 soldiers, no errors. Four hard AIs for 10 minutes: 0.86 ms average, worst 11 ms.
- Browser with eight nations on Large: 60 fps at the start, at normal zoom, and zoomed out over about 1,000 soldiers (59.5 fps).
- `npm test` adds: a save and continue every 25 s through a battle, and eight nations on every Large map type (distinct capitals and colours, none adjacent, at least 6 of 8 AIs expand in 4 minutes).
- A Warbox 2.0 save loads, keeps all its wars and runs 2,400 ticks cleanly.
- Warbox 2.3: Continent, Highlands and Twin Rivers maps are generated byte for byte as in 2.2 (fingerprints of 24 maps match), and 2.2 saves made at minute 4 load and run 2,400 more ticks without errors.
- `npm test` adds: archipelago maps (every nation on its own island, 9 maps), mirrored archipelagos for multiplayer, a crossing that lands on another island and replays identically (including from a save made at sea), and four AIs that take to the sea (every survivor builds a harbour; at least two hold land on two islands).
- Archipelago AI matches: four hard AIs on Medium for 10 minutes build their first harbours at 1.1–1.9 minutes and board 183 times; 1.05 ms per tick on average, worst 13 ms. Eight AIs on Large: peak 1,559 soldiers, 668 boardings, 2.47 ms per tick on average, worst 18.5 ms. On Continent the AIs build the odd harbour but rarely sail.
- Browser: Archipelago with eight nations on Large holds 60 fps with 22 boats afloat, zoomed in and zoomed out; boats of all four ages, landings and a sinking checked in screenshots; the one-file build and a phone (iPhone 13 emulation) play Archipelago at 16× speed until boats sail, without errors.
- Warbox 2.2, eight nations on Large after 9 minutes (about 1,000 soldiers), steady fps zoomed out / normal / close: 60.4, 60.2, 59.3 to 60.4. Warbox 2.1 on the same test: 59.8, 59.2, 60.2. A zoom change can cost one or two frames of 50 to 80 ms in headless software rendering while sharper art is painted; steady frames stay at 16.8 ms.
- Warbox 2.2 sprite and ground costs (software rendering): a base figure sheet 7 ms, a close-up sheet 17 ms split into rows of under 6 ms, a 512 px ground tile 0.1 to 1.8 ms.
- Warbox 2.3.1, whole-army orders (the player's whole army after 6 minutes of AI play, sent to an enemy capital and to points 20 tiles off in four directions; 4 seeds on each map type, 2 minutes per order). Before: 498 of 615 squads arrived (Continent 114/115, Highlands 183/190, Twin Rivers 145/145, Archipelago 56/165, where squads ignored the order, gave up after landing or never moved). After: 695 of 695 arrived, for attack-moves and plain moves alike (Archipelago 245/245; more squads there because the AIs now ship troops off harbourless islands during the 6 minutes).
- `npm test` adds: a whole army over two islands, with a re-forming and a routing squad, reaches a far island and replays identically (including from a save taken while a squad runs). On 2.3 the same order leaves 6 of 10 squads behind.
- Browser: squads on a harbourless island wait on the beach while an empty boat rows in, then cross; with no harbour at all the order shows "can't get there" with a hint to build one. The one-file build and a phone run Archipelago at 16× speed without errors.
- Warbox 2.4: `npm test` passes (14 checks). Strongholds / two-slot regions per map: Small and Medium single player 1 / 3; Large and multiplayer 2 / 4. The four-AI test now counts each AI at its peak region count: with richer economies, an Easy AI sometimes expands and is then beaten in two wars by 6 minutes.
- Economy, four Normal AIs on Medium for 10 minutes (4 seeds): average income 24.1 → 29.6 per second, average army 119 → 122 soldiers; they held 10 farms, 4 mills, 16 markets and 7 regions with two or more buildings.
- Browser: towns with three buildings in all four ages, a two-building town with a farm under construction, region panels on desktop and phone (390 × 844), the one-file build; no errors.
- Warbox 2.5: `npm test` passes. Eight AIs on Large after 6 minutes (about 650 soldiers), zoomed out and at normal zoom: 60 fps (before caching the banner gradients, zoomed out fell to 48). Browser: title, New game with and without More options, map cards, rivals stepper, a match at four zooms, close-ups of the top bar, standards, plaques and region panel, pause menu, iPhone 13 emulation (title, setup with Start on screen, match), and the one-file build from `file://`; no errors.
- Warbox 2.5.1 stuck census, four AIs on Medium for 8 minutes, 2 seeds on each map type. Soldiers stuck more than 2.5 tiles from their squad: 68 of 1,129 soldier-seconds (2.5) → 0 of 1,118. Squads that kept their order but did not move in 5 s: 0 of 17,290 squad-seconds. Per-tick local path requests were never refused (8 AIs on Large). An army of 10 squads sent behind mountains through 6 standing squads of its own, 17 orders: everyone gathered after 523 s in total (2.5: 718 s, 2 soldiers left behind).
- Warbox 2.6: `npm test` passes; the one-file build works. Eight AIs on Large after 6 minutes, render time per frame against 2.5.1: zoomed out 2.1 ms (was 2.3), at zoom 1.2 0.85 ms (was 0.84), while panning 3.2 ms (was 3.7); 60 fps throughout. Browser: title, New game with More options, multiplayer, settings, tutorial coach, region and army panels, nations, pause, victory and defeat, battles in two ages, a match at three zooms, iPhone 13 emulation; no errors.
- Warbox 2.7: `npm test` passes; the one-file build loads the new fonts from `file://` and starts a match. Browser: title (hover and the list marker), New game with More options in Crimson and Jade, multiplayer, settings, save and load in a match, tutorial coach, region and army panels, trade, an event banner, nations, doctrine, victory and defeat, pause, iPhone 13 emulation (title, setup, match); no errors.
- Warbox 2.8: `npm test` passes (17 checks), including a new one: a harbour adds its yield, an ally adds its trade, and in a squad duel the betrayer's lead in health falls from 590 to 244, back to fair after peace. Stuck census after the movement fixes: 0 of 3,131 squad-seconds frozen, 0 of 18 soldier-seconds wedged. Pathing benchmark against 2.7: every scenario still arrives 100% with none stranded.
- Browser (Chromium via Playwright) for 2.8: title (logo blocks, splash, credit), New game with and without More options, settings, multiplayer lobby, tutorial, pause menu, Nations panel with an ally and a betrayal, region panel, victory, the toy chest at far and close zoom; and on a 390 × 844 phone the title, top bar and region panel. No console errors.
- Warbox 2.9: `npm test` passes (23 checks). New: each age's bonuses arrive with it (squads of 14, a keep reaching 10.1 tiles, a level 4 town with an extra slot, a claim two regions out); saves made in each of the four ages replay identically and a version 4 save loads; four AIs reach the late ages and pick 8 different doctrines; on every difficulty the AI claims two regions out (easy 3, normal 3, hard 5 claims), grows level 4 towns and fills their extra slot; all nine doctrines do what they say; an alliance of every nation left breaks up in Total War (the check fails without the fix).
- Balance, 24 four-AI matches on Medium (one of each personality, Normal) on 2.8.1 against 2.9, same seeds, both with the alliance fix so only the ages differ: median length 11.8 → 11.4 min, mean 11.8 → 12.1, 75th percentile 14.0 → 14.3. The first nation to reach the Modern Age won 16 → 9 matches; the only nation an age ahead at minute 7 won 9 → 5. Peak soldiers, median 468 → 490. Sim cost, median 0.90 → 1.16 ms per tick (worst match 1.58 → 2.49). Before the late-age retune, a Merchant stacking three economy doctrines reached 1,600 soldiers and 10 ms per tick; after it, the worst match peaks at 1,161.
- Mirrored AI duels on 2.8.1 against 2.9: Warlord pairs, 16 maps, slot 1 won 5 → 8 of 16, median 5.2 → 5.5 min (longest 14.9 → 9.2); Architect pairs, 8 maps, 4 to 4 on both, median 6.0 → 5.3 min.
- Pathing benchmark: identical to 2.8.1 in every scenario (100% arrived, none stranded).
- Browser (Chromium via Playwright), desktop 1280 × 800 and phone 390 × 844: the age card in all four ages with its list, the doctrine dialog after each age-up, a level 4 town with two buildings and its slot note, the Nations panel with doctrines; no console errors.
- Warbox 2.10: `npm test` passes (28 checks). New: each of the nine picks before the Modern Age leads to the expected offer (18 doctrines, 27 paths, every doctrine reachable, old doctrine ids lead nowhere); a doctrine not on offer is refused with its reason, and sending it anyway changes nothing; all nine follow-ups do what they say, measured in the running sim (the keep fires every 9 → 7 ticks with Star Forts and 7 → 4 with Bunker Line, refills away from home 4 → 8 soldiers in 20 s with Motorised Columns, at home 4 → 8 with Defence in Depth); saves replay identically across a branch, two picks from one save split and each replays, and 2.9 and version 4 saves load with the choice open; on every difficulty each personality follows its path, and a losing AI takes the defence offer each age. The late-ages AI check now also counts follow-ups (5 in an 11-minute match).
- Balance, 24 four-AI matches on Medium, 2.9 against 2.10, same seeds: median length 11.4 → 12.1 min, mean 12.1 → 12.6, 75th percentile 14.3 → 14.5, longest 19.9 → 18.7. Wins by personality: Warlord 0 → 2, Architect 9 → 6, Merchant 2 → 4, Opportunist 13 → 12. Peak soldiers, median 490 → 526; sim cost, median 1.02 → 1.08 ms per tick (worst match 2.32 → 2.45).
- Mirrored AI duels, 8 maps for each personality: the same results as 2.9 (Warlord 4–4, Architect 4–4, Merchant 4–4, Opportunist 2–6; medians 6.2, 5.3, 7.3 and 4.2 min), since duels rarely get past the Gunpowder pick.
- Doctrine lines held fixed, four identical Opportunist AIs with seats rotated over 24 maps: Conscription → Mass Levy → Total Mobilisation won 6, Fortified Towns → Star Forts → Bunker Line 4, Mercantilism → Trading Companies → World Trade 7, Conscription → Heavy Industry → Mass Production 7 (2.9's four lines on the same test: 7, 6, 4, 7). The other follow-ups: Blitzkrieg 8, Home Guard 6, Motorised Columns 5, Defence in Depth 5. Twelve Warlord matches: 5, 3, 1, 3. Star Forts first gave forts a third tower and faster repairs; its line won 3 of 24 and held the fewest regions, so it now also covers the keep and protects the defenders inside the walls.
- Pathing benchmark: identical to 2.9 in every scenario (100% arrived, none stranded).
- Browser (Chromium via Playwright), desktop 1280 × 800 and phone 390 × 844, along the attack, fort and trade lines: the doctrine dialog in all three ages with "follows" and "Leads to" lines and the hover tooltip, the age card's "Doctrines on offer", the Nations panel; one-file build from `file://`; no console errors.
- Warbox 2.10.1: `npm test` passes (29 checks). New: an alliance of every nation left breaks up before Total War when one member is defenceless (first war 0.9 s later), and in Total War (0.3 s); an AI crushing a neighbour turns down peace, and accepts it in an even war and in a war with no shared border. Both checks fail on 2.10.
- Balance, 96 four-AI matches on Medium (24 maps, personalities rotated through the four seats), 2.10 against 2.10.1, same seeds: wins Warlord 13 → 22, Architect 16 → 18, Merchant 12 → 29, Opportunist 55 → 27; median length 10.5 → 8.5 min, mean 11.0 → 9.0, 75th percentile 12.4 → 10.4, longest 17.6 → 14.0. Wins by seat 26, 29, 23, 18 → 24, 30, 19, 23.
- On the way there: tuning the personalities' numbers alone (one war at a time, bigger Architect and Merchant armies, a shorter truce) took the Opportunist to 43 of 96 but made matches longer (mean 12.0 min, 75th percentile 14.6), and making the Architect favour Ranged gave 11, 12, 13 and 12 of 48 with a median of 13 min. A traced long match showed why: three nations that had allied against the Warlord sat at peace from minute 5 until Total War at 15. Refusing peace when crushing a neighbour, and breaking up such blocs, brought the length down.
- Standard survey (24 four-AI matches, fixed seats), 2.10 against 2.10.1: winners by seat 2, 6, 4, 12 → 5, 5, 7, 7; median 12.1 → 8.2 min, longest 18.7 → 15.6; peak soldiers, median 526 → 391; nations reaching the Modern Age 60 → 31 of 96 (matches end sooner); sim cost, median 1.08 → 1.04 ms per tick (worst match 2.45 → 1.38).
- Mirrored AI duels, 8 maps for each personality: Warlord 4–4 → 1–7, Architect 4–4 → 2–6, Merchant 4–4 → 5–3, Opportunist 2–6 (unchanged). Warlord duels over 48 maps: slot 1 won 20 of 48 on 2.10 and 19 of 48 on 2.10.1, so the lean towards slot 2 was there before; median 4.4 min on both.
- One-file build (604 KB) loads from `file://` and runs a match with no console errors.
- Warbox 2.10.2: `npm test` passes (29 checks); one-file build 604 KB. Before and after screenshots of ten screens at 1280 × 800 and on an iPhone 13: in-match screens differ only in corners (chips in the nations panel, the age card bar, the pause menu keys), by a pixel or two; menu screens differ only where the live map behind them moved. No console errors on either size.
- Warbox 2.11: `npm test` passes (30 checks). The late-ages check now asks for one AI in the Modern Age instead of two: on its setup (Small map, 11 minutes) 7 of 24 AIs reached it over six seeds, against 12 on 2.10.2, because the Opportunist now takes Heavy Industry only once it is large.
- Balance, four Normal AIs on Medium, personalities rotated through the seats, on two sets of 24 maps (192 matches), 2.10.2 against 2.11: wins Warlord 39 → 47, Architect 34 → 37, Merchant 58 → 55, Opportunist 61 → 53. First set alone 22, 18, 29, 27 → 22, 22, 22, 30; second set 17, 16, 29, 34 → 25, 15, 33, 23. Median length 8.39 → 8.71 min on the first set and 8.71 → 8.54 on the second; longest 14.0 → 16.9 and 19.0 → 16.9. Nations reaching the Modern Age 291 → 260 of 768.
- Doctrines over the same 192 matches: on 2.10.2 Supply Lines, Trench Warfare, Blitzkrieg, Home Guard, Planned Economy, Motorised Columns and Defence in Depth were never picked, and each personality played 3 lines; on 2.11 every doctrine was picked (rarest: Defence in Depth 4 times, Blitzkrieg 6) and the personalities played 9, 15, 17 and 26 different lines. Favourite kind: Warlord 92%, Architect 83%, Merchant 83%.
- Warbox 2.11.1: `npm test` passes (30 checks); one-file build 612 KB. The 14 audit screens retaken at 1280 × 800 and on an iPhone 13 with no console errors: the doctrine dialog fits the desktop screen without scrolling, the army panel's instruction line shows on the phone only, and the pause and food tooltips render as checked by hover.
- Warbox 2.12: `npm test` passes (30 checks). Alerts, in the browser at 1280 × 800 and on an iPhone 13: two rival squads placed at the capital with the camera elsewhere give one line ("Valdoria is attacking Whitegate."), one minimap ring and the alarm; clicking the line centres the camera on the town; two more seconds of fighting add no second line. Music, rendered offline for 9 seconds each: level above 300 Hz from -48.9 dB (Industrial, calm) to -43.1 dB (Medieval, in battle), with the title at -47.5 dB; battle adds 1 to 2.5 dB in every age; the band switched from Medieval to Industrial within one phrase of the age changing, and the tempo rose at Total War. History: a full 8.6-minute match records 105 samples and 16 moments (about 2 KB); a save reloads with its history and plays on identically; a save without history starts one when loaded. End screen screenshots at both sizes after full matches with no stats overflowing and no console errors; the 14 standard screens retaken with no console errors.
- On the way there (first set of maps unless noted): situational choice with the old army sizes gave 16, 16, 41, 23; Merchant ×0.8 gave 20, 18, 22, 36; Merchant ×0.82 with a pickier Opportunist (war at 1.4×) 16, 26, 21, 33, or with the Opportunist leaning to attack 20, 23, 21, 32; Merchant ×0.82 and Architect ×0.95 22, 19, 29, 26 on the first set but 12, 22, 24, 38 on the second. Switching situational choice off for the Opportunist alone gave it 33 wins, and off for everyone but it 35, so its own choices were not its edge.
- Browser (Chromium via Playwright), desktop 1280 × 800 and iPhone 13: Settings at rank 1 (locked looks faded, with the rank each needs) and at rank 10 in two sets of looks, the board repainted behind it, the whole box behind Settings, pennant banners on the player's own squads in a match; no console errors.
- Warbox 2.13: `npm test` passes (30 checks). Huge maps of every type generate in 0.09 to 0.16 s with 108 to 136 regions. Eight Normal AIs on Huge, 10 matches: first war at 2.2 min, first capital lost at 4.7 min, every match over by about 22 min (Large, 10 matches: 2.1, 4.2 and 18 min). Simulation in Node with eight AIs: Huge 3.0 ms a tick on average, 99th percentile 8.6 ms; Large 1.7 ms and 6.4 ms. AI turns on Huge: median 1.26 ms before and 0.28 ms after, slowest 18.6 ms before and 2.7 ms after; ticks over 20 ms in a 25-minute Huge match went from 68 to 3, and over 30 ms from 12 to 0. Four Normal AIs on Medium, 64 matches each on 2.12 and 2.13: wins by Merchant, Opportunist, Warlord and Architect 25, 16, 11, 12 and 25, 17, 11, 11; first war 2.1 to 2.4 min, first capital 4.2 to 5.0 min, end 8.1 to 9.5 min on both. In the browser at 1280 × 800 and on an iPhone 13: a Huge match with seven rivals plays 10 minutes, zooms out to the whole map and in to a battle, with the same frame times as Large and no console errors; the size buttons fit one row from 600 px and two by two on the iPhone SE, iPhone 13 and Pixel 5.
- Warbox 2.14: `npm test` passes (34 checks). Online rooms against the stand-in for Realtime: a 1v1 uses 11.2 messages a second; a rejoin snapshot went in 14 to 17 pieces and the rejoined match equals the room's; when the host goes silent player 2 takes over and the AI takes slot 1 after the grace. Turns sent four at a time with 40 to 140 ms of network delay run 333 ms after falling due, with 0.1% of frames held. Live against the Supabase project in Chromium: a room opens in 0.5 s and a player joins in 0.7 s; a 1v1 billed 11.0 messages a second (host 5.0 sent, guest 0.5) and the guest's match equalled the host's turn log; when the host closed the tab, the guest took over, waited 45 s and won. A 2v2 with three people: the host leaving the lobby handed the room on in 0.3 s, a guest reloading the page rejoined in 2.5 s, the new host navigating away handed the room on in 0.06 s and the AI took that nation after 45 s. A forced desync was repaired from a snapshot, a rematch started with a new seed on both screens, and the one-file build opened from `file://` hosted a room joined from a web page. No console errors.
