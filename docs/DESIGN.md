# Warbox 2 design

## Hook

**A war of nations fought in a toy box. Swords to tanks in fifteen minutes.**

The world is a hand-made diorama in a wooden box, and your nation is an army of tiny painted toys. You never steer a single soldier: you claim land, choose what each region builds, send armies at the enemy, and race through four ages. Each age turns your whole army, from knights and archers to tanks and rocket artillery, in one flash.

## Core loop (every 20–30 seconds something pays off)

1. **Claim** a neighbouring region (2 clicks). Its yield joins your income at once, and the town grows over time.
2. **Spend** three resources, each pulling a different way:
   - **Food** keeps armies alive. Every soldier eats, so farmland sets how big your army can be.
   - **Wood** buys expansion, buildings and siege.
   - **Gold** recruits soldiers and buys the next age.
   - A surplus can be **traded** at half value (100 for 50), so lopsided land is never a dead end, but the right land is always better.
3. **Build** one structure per region (two on a few contested regions, three on bandit strongholds): a **Barracks** (recruit here), a **Fort** (towers, blocks capture), a **Farm**, **Lumber Mill** or **Market** (food, wood or gold, growing with the town and half as much again on matching land), a **Workshop** (siege) or a **Harbour** (on the coast: squads sail from it to any beach, boats fetch squads off the beaches of islands without one, and land across a strait becomes claimable). Where you put each one is the strategy.
4. **Fight** with squads of 2 to 12 toys in four roles: Line beats Shock, Shock beats Ranged and Siege, Ranged beats Line, and Siege breaks forts and capitals. Right-click a place to send them; they fight on their own. Beaten squads run home, and barracks refill them.
5. **Advance** an age (Medieval → Gunpowder → Industrial → Modern). Units grow stronger and change look, and you pick one of two doctrines.
6. **Win** by taking every rival capital (Conquest) or holding 65% of the map for 45 seconds (Domination). Late in a match the pressure rises, so stalemates break and every match ends.

## A match, minute by minute

- **Minute 1.** You see your capital, a ring of unclaimed regions with clear yield icons, and two bandit camps. You claim farmland, then forest, and recruit a first squad of spearmen to clear a camp for loot. Something pays off every 20 seconds.
- **Minute 5.** Borders meet. You have a barracks on the front and a fort on the pass, and you face a choice: save 250 gold for the Gunpowder Age or spend it on knights to punish your rival's archers. The first real battle happens over a gold hill; the losers break and run home to refill.
- **Minute 8.** Total War (at minute 15 in single player): incomes rise by half and every wall weakens, so sitting behind forts stops paying.
- **Minute 12.** The Last Stand: walls crumble and can't be repaired, and Domination needs only 55% of the map for 30 seconds. Industrial artillery shells a fort while armoured cars sweep the flanks. One push breaks through and the enemy capital's keep falls. The toy box shakes, the defeated toys topple, and the rematch button is one click away. If nobody breaks through, a multiplayer match ends at minute 15 and the highest score wins.

## Art direction: "Painted Toy Diorama"

- **The board** floats in open sea that darkens towards the edges of the screen. Land is a raised plate with rounded coasts, a visible cliff edge, white surf and an ink outline. Plains are felt green with tufts and flowers; trees are shaded clustered canopies, hills are lit domes and mountains are faceted grey with snow caps. Food regions show crop fields, wood regions log piles and gold regions ore. Water deepens from turquoise shallows to deep blue, with painted wave strokes. Squads at sea ride in a boat of their age (longship, galleon, steamer, landing craft) with the soldiers seated aboard; boats bob, leave a wake, and cannot fight.
- **Nations** are eight bold plastic-toy colours (crimson, cobalt, amber, jade, violet, rose, teal, onyx) with dark ink outlines and a flat highlight. Owned regions are edged with thick coloured borders like fences on a game board.
- **Units** are shaded painted figurines on round team-coloured bases, in the same three-quarter view and upper-left light as the buildings. Each role keeps a clear silhouette per age (spear, bow, knight, catapult; pike, musket, cuirassier, cannon; rifle, machine gun, armoured car, howitzer; assault rifle, launcher, tank, rocket truck), and each age has its own uniform and headgear. They step as they march, strike when they attack, flash when hit and topple over when killed.
- **Effects** are cartoon smoke puffs, sparks and arcing shells; captures throw confetti and new ages sweep a shockwave of colour.
- **The interface** is described in its own section below.
- **Sound** is all procedural: drum and fife marches that swell when battles start, wooden clacks, musket pops and cannon booms.

## Interface (since 2.7)

Every choice comes from the game itself, so the menus could not belong to any other product:

- **Panels are the sea.** Solid blocks in the blue of the open sea round every map (`#172c40`), with a crisp dark edge. No glass, blur, glow, gradients or soft drop shadows.
- **Your colour is the only bright colour.** Primary buttons, the selected option and the menu marker take the colour of the nation you play (`src/ui/theme.js`), with white lettering where it reads at 3.2:1 and dark lettering otherwise.
- **Lettering.** Big Shoulders, condensed poster lettering, for names, headings and numbers; its stencil cut for the WARBOX mark, like a stencilled crate. Signika, a signage face, for running text: it stays readable small over a busy map. Headings are in normal case; only event banners ("VALDORIA HAS FALLEN") shout.
- **Shapes.** Corners of 2 to 3 px. Buttons have a hard bottom edge, like the thickness of a game piece, and press down when clicked.
- **Menus are lists.** The title, pause and dialog screens are a panel down the left side with the live battle beside it. Menu items are big left-aligned words; the squad's swallow-tailed standard, in your colour, flies beside the one under the pointer.
- **Keys look like keys**, in the hint bar and the pause menu.
- **Words do the work of decoration.** Separate facts are separate sentences or rows, not strings joined by dots.

## Keeping clear of the AI look

"AI-made" interfaces share a recognisable look, and what counts as that look keeps moving: as each default is called out, generators and designers switch to the next one, which then becomes the tell. Recheck this list against current write-ups before any visual change (search for "AI slop design tells" and "vibe-coded look" with the current year), and replace a choice only with one that comes from the game, never with the next fashionable default.

Tells as of December 2026, and where Warbox stands:

| Tell | Status |
|---|---|
| Inter (or Geist, Roboto) for everything | Removed in 2.7 (2.5 and 2.6 used Inter) |
| The "tasteful default": warm cream or beige page, serif display heading, dark ink or terracotta buttons, hairline borders, soft editorial cards | Removed in 2.7 (2.6 was exactly this) |
| Purple or blue gradients, gradient text, glow and coloured shadows | None since 2.6 |
| Glassmorphism: backdrop blur behind panels and dialogs | Removed in 2.7 |
| Small uppercase labels with wide letter-spacing ("BATTLEFIELD", "RECRUIT") | Removed in 2.7 |
| Pill badges and pill buttons | Removed in 2.7 |
| An icon on every button and before every heading; icons in rounded coloured tiles | Removed from menus and headings in 2.7; icons stay where they carry meaning (resources, unit roles, buildings) |
| Everything centred: logo, tagline, button stack, footer slogan | Replaced by a left-hand panel in 2.7 |
| Rows of identical rounded cards with equal weight | Map choices are plain pictures with their names |
| Uniform 10–16 px corner radius everywhere | 2–3 px |
| Entrance animations on every panel; looping pulses | Removed; only the event banner has a short stamp, and the starving and tutorial warnings blink because they need attention |
| Middle-dot separators and arrow links ("→ More options") | Removed in 2.7 |
| Near-black with an acid accent, all-caps monospace chrome, hairline "broadsheet" layouts (the newer tells) | Not used: keep it that way |
| Cinzel or Trajan-style capitals for anything "historic" | Removed in 2.7 (an overused genre default, if not strictly an AI tell) |

## The 5 biggest differences from Warbox v11

1. **A strategy game, not a sandbox.** No terrain painting, god powers or settler placement. You make decisions about regions, armies and ages.
2. **Orders, not individuals.** Squads of toy soldiers with formations, counters, routing and reinforcement replace thousands of simulated civilians with genes and jobs.
3. **Matches with an ending.** 10–15 minute matches, four ages in one match, Conquest and Domination victories, Total War and Last Stand pressure, and quick rematches. Endless mode is optional.
4. **Real multiplayer.** 1v1 and 2v2 rooms with codes, reconnect and rematch, built on a deterministic lockstep simulation. AI rivals have personalities and announce why they go to war.
5. **A new look and feel.** The flat pixel world with its sphere view becomes a painted toy diorama with readable regions, bold team colours, animation, particles, music and a clean screen where the map dominates.

## Engineering shape

- **Simulation:** fixed-step (20 ticks per second), deterministic, seeded, with no `Math.random` or trigonometry. It runs unchanged in the browser and in Node, for tests and AI-vs-AI balancing. Every player and AI action is a command.
- **Rendering** is Canvas 2D at 60 FPS, interpolating between ticks, using pre-rendered sprite atlases and a terrain plate drawn once.
- **Multiplayer:** a lockstep relay server. Clients send only commands; the server stamps them into 50 ms turns and keeps the command log, so reconnecting is a snapshot plus replay. Desyncs are caught with state checksums, and only the client that diverged reloads. Each client plays turns on a steady clock that trails their arrival just enough to absorb network jitter, so armies move smoothly over real connections. Maps are exact mirrors (rotated for 1v1, mirrored both ways for 2v2), and every unit placement is mirrored too.
- **Unlocks** are sideways: map types and the Large map size. Nothing unlocked makes an army stronger.
- **Balance:** every number lives in `src/config.js`.
- **Movement:** whole-map flow fields with a clearance margin, small local fields round corners, and string-pulled waypoints. Soldiers steer around friends and give way by firmness; armies march as a block behind a lead squad. `tests/pathing_bench.mjs` measures it.
- **Scale:** a Large map holds 8 nations (120×80 tiles, about 66 regions). Enemy searches use a spatial grid with a per-cell nation mask, so a tick stays near 2 ms with 1,000 soldiers.
- **Buildings** are small 3D toy models in an oblique projection, drawn once per kind, colour and age into cached canvases at 3× resolution.
- **Soldiers and terrain** use the same toy kit (`src/render/toy.js`). Soldier sheets (4 roles × 6 frames × 2 facings per colour and age) are drawn as vectors at the exact zoom a row at a time; the ground is painted at the exact zoom in 512 px tiles, and only tiles near a region that changes hands are repainted.
