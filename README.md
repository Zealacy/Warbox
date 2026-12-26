# Warbox

**A war of nations fought in a toy box. Swords to tanks in fifteen minutes.**

Claim land, choose what each region builds, send your armies at the enemy and race through four ages: Medieval, Gunpowder, Industrial and Modern. You give orders to squads and make the big decisions; the little plastic soldiers do the fighting. Play against up to seven AI rivals with their own personalities, or against friends in 1v1 and 2v2.

Warbox runs in the browser. Single player needs nothing installed.

![Red archers and amber pikemen, cuirassiers and musketeers fight through the toy town of Cinderwood, at minute 5:25](docs/screenshots/battle.jpg)

## Play

- **Online:** the GitHub Pages site for this repository (normally `https://zealacy.github.io/Warbox/`).
- **Offline, one file:** run `npm run build`, then open `dist/Warbox.html` straight from disk. It holds the whole game.
- **From this folder:** run `npm start` (Node 18 or newer) and open <http://localhost:8080>. Opening `index.html` directly from disk does not work, because browsers do not load ES modules from `file://` addresses. Use the one-file build for that.

The first visit opens with a 63-second film, drawn live by the game itself. Skip it whenever you like; **Watch the intro** on the title screen plays it again.

![A shell bursts behind a soldier holding out his hand to a fallen friend in a red scarf](docs/screenshots/film.jpg)

New players should start with **Tutorial** on the title screen. It has three lessons that teach by playing: **First steps** (5 minutes), **Ships** and **Planes** (3 minutes each).

## How to play

| Do this | How |
| --- | --- |
| Select a squad | Click its flag. Shift-click adds more; drag a box to select several |
| Select your whole army | **Q** |
| Select all your ships | **V** |
| Select all your planes | **X** |
| Attack-move | Right-click the map. Squads fight anything hostile on the way |
| March without stopping | Ctrl + right-click |
| Hold position | **H** |
| Claim a region | Click it, then **C** |
| Develop a town (grow it now) | Click it, then **E** |
| Build | Click your region, then **B** Barracks, **F** Fort, **K** Market, **O** Farm, **L** Lumber Mill, **G** Workshop, **P** Harbour (coast only) or **I** Airfield (from the Industrial Age) |
| Recruit | **1** Line, **2** Ranged, **3** Shock, **4** Siege (at the selected town, or your capital) |
| Build a warship | **5** Patrol ship, **6** Gunship (at a Harbour) |
| Build a plane | **7** Fighter, **8** Bomber (at an Airfield) |
| Sail, attack, escort | With ships selected, right-click water, an enemy, or your own troop boat |
| Send planes, bring them home | With planes selected, right-click an enemy inside the ring; **H** brings them home |
| Advance an age | **T** |
| Trade a surplus | Click a resource at the top: 100 of it buys 50 of another |
| Rally flag for new squads | **R**, then click |
| Nations and diplomacy | **N** (single player) |
| Go to the place a message is about | Click the message |
| Move the camera | Drag, WASD or arrow keys; scroll to zoom; click the minimap |
| Pause, sound, menu, save | **Space**, **M**, **Esc**, **Ctrl+S** |

Every button that cannot be used says why when you hover over it (or tap it).

**On a phone or tablet:** tap a flag to select a squad, tap the map to send it, tap the army count at the top to select every squad, the ship count for every ship or the plane count for every plane, drag to move and pinch to zoom. The close button on a panel deselects.

**Counters:** Line beats Shock, Shock beats Ranged and Siege, Ranged beats Line, and Siege wrecks walls. At sea, patrol ships beat gunships for the same price; forts and Siege units near the coast beat both. In the air, Fighters beat Bombers, and Ranged squads, forts and patrol ships shoot down either.

**Buildings:** most regions hold one building. A few contested regions in the middle of the map or between nations hold two, and bandit strongholds (one to three per map) hold three. Farms, Lumber Mills and Markets add food, wood and gold. Their output grows as you develop the town, and is half as much again on land that already yields that resource.

**Crossing water:** build a Harbour on your coast. After that, send squads across the water the usual way: they march to the harbour, board a boat, sail, land on the beach nearest their goal and march on. Squads on an island where you have no harbour are fetched off the nearest beach instead (slower to board). Troop boats can't fight, but warships, archers, guns and towers can sink them. A harbour also lets you claim land across a narrow strait.

**Warships:** a Harbour builds two kinds, and both change with every age. **Patrol ships** (Galley, Sloop, Torpedo Boat, Destroyer) are fast and cheap: they hunt troop boats and guard crossings. **Gunships** (Catapult Ship, Frigate, Ironclad, Battleship) are slow and expensive: they shell towns, walls and troops near the coast. Ships can't capture a town, so troops still have to land. A town under shellfire earns half and can't repair its walls. Troops in a boat take a quarter of the damage while one of your warships is beside it, and an unguarded boat rarely gets past a patrol ship.

![Blue ironclads guarding two paddle steamers trade fire with red frigates under puffs of cotton wool smoke](docs/screenshots/warships.jpg)

**Blockades:** a warship waiting off an enemy harbour closes it after two seconds. The harbour earns nothing, and nobody can board or land there until the ship is driven off. Damaged ships repair off your own harbours.

**Airfields and planes:** from the Industrial Age a region can hold an Airfield, which builds planes and holds three. Planes can't take or hold land. A plane flies out, attacks once and comes home to rearm, and it can only be sent so far from its Airfield (the ring on the map shows how far). **Fighters** hit nothing but planes, and take off by themselves when enemy planes come near. **Bombers** drop one bomb that hits a small area. It destroys most of a Siege unit, half a patrol ship or a third of a gunship, and hurts every squad in a crowd, but a single Line squad loses about a quarter and a wall is barely marked. The squads near a bomb are shaken: for 10 seconds they hit 70% weaker, which is the moment to charge. A bomb on a town stops its building, recruiting and refilling for 10 seconds. Only the first bomb on a battle shakes anyone for the next 20 seconds, and a town can be stopped once in that time. Ranged squads of every age, forts, capitals and patrol ships fire at planes. If a town falls, the planes parked there are lost, and those in the air need another Airfield with room or they crash.

![Two green biplanes hang from their threads over the red Airfield at Oakwood while a red bomber sets off for the green guns](docs/screenshots/planes.jpg)

**Maps:** Continent, Highlands, Twin Rivers, and Archipelago, where every nation starts on its own island. Sizes run from Small (20 regions, up to 4 nations) through Medium and Large to Huge (about 116 regions, up to 8 nations).

**Your own maps:** see [Map maker](#map-maker).

**Winning:** take every rival capital (Conquest), or hold most of the map for a while (Domination). Late in a match, pressure rises in two steps. **Total War** raises incomes by half and weakens every wall. The **Last Stand** follows: walls crumble and can't be repaired, and Domination needs less land. A multiplayer match also has a 15-minute limit, after which the highest score wins.

## Map maker

![A 1v1 map being painted in mirror mode: each half is the other turned halfway round, and the brush shows on both](docs/screenshots/map-maker.jpg)

**Map maker** on the title screen lists your maps. Make a new one from sea, from land or from a generated map, then:

| Do this | How |
| --- | --- |
| Paint | Pick a brush and drag. The dots set its size; the bucket fills an area |
| Place or move a town, capital or camp | Pick **Town**, **Capital** or **Bandits** and click; drag a town with **Move** |
| Set a region's resource, Rich land and building slots | With **Move**, click its town |
| Keep both sides the same | **Mirror**: 2 way or 4 way |
| Undo, redo | **Ctrl+Z**, **Ctrl+Y** |
| See what is wrong | **Problems**; click a line to go there |
| Name, nations, start and goal | **Rules** |
| Try it | **Test**; leaving the match brings you back |

Maps save themselves in your browser. **Share** gives a link, a file or a text code, and **Import** takes any of the three. Your maps also appear in **New game**, and mirrored maps for 2 or 4 nations when you create a multiplayer room. Matches on them earn no rank points.

## Multiplayer

Multiplayer works wherever the game runs: on GitHub Pages, from the one-file build, or from `npm start`. Nobody needs to run a server.

1. Choose **Multiplayer**, type your name, pick a map (one of your own mirrored maps, if you like) and create a 1v1 or 2v2 room.
2. Share the room code. The others choose **Multiplayer**, type it in and press **Join room**. Empty slots can be filled with AI.
3. Everyone presses **Ready**, and the player who created the room presses **Start**.

Each team's half of the map is an exact mirror of the other. A player who drops can rejoin from the title screen with **Multiplayer**, then **Rejoin**, and the match pauses for up to 45 seconds while they reconnect. After that, an AI takes over their nation in 2v2 and hands it back when they return; in 1v1 the absent player concedes. If the player who created the room drops or leaves, the next player in slot order takes the room over and the match carries on. A rematch is one click on the end screen.

Everyone in a room needs the same version of Warbox. Anyone with a different one is told which side has to reload the page.

### How it is hosted

Rooms run on [Supabase Realtime](https://supabase.com/docs/guides/realtime), on a free Supabase project set up for Warbox. Everyone in a room joins one broadcast channel named after its code, and the room itself (`src/net/relay.js`) runs in the browser of the player who created it. The project's address and its publishable key are in `src/net/cloud.js`; a publishable key is meant to be shipped in web pages, and the project stores nothing but one row the lobby reads so the free project counts as in use.

The free plan allows 100 Realtime messages a second across every match being played, and 2 million a month. A message counts once when sent and once more for each player who receives it. Turns go out four at a time and each player sends at most one message per 25 ms beat, so a 1v1 match uses about 11 messages a second and a 2v2 with four people about 25. That is room for seven or eight 1v1 matches at once, and about 50 hours of 1v1 play a month. Going over the per-second limit disconnects players until traffic drops; the Supabase Pro plan raises the limits fivefold.

A free project is paused after a week without use. Creating or joining a room counts as use. If the project is paused anyway, it can be resumed from the Supabase dashboard.

A custom map adds little to that. Its code is a few hundred characters (16,000 at most), goes to each player once when they join, and comes back as a single number that says which map their game built. The match starts only when every number is the same.

### Playing on a local network

`npm start` also runs the same rooms itself, for play without the internet. Open <http://localhost:8080/?server=local> on that computer, or its network address with `?server=local` on the end on the others. Any address of the form `?server=ws://host:port/ws` points the game at a Warbox server elsewhere.

### Why lockstep

The simulation is deterministic: fixed 20 ticks per second, seeded random numbers, and no floating-point functions that differ between machines. Every action is a command. Clients therefore send only their commands, and every client runs the same match.

The room never simulates anything. It stamps commands into 50 ms turns, sends them to everyone and keeps the log. This keeps traffic tiny, even with a thousand soldiers on the map. The log also makes reconnecting simple: a snapshot from a player who is still connected, plus the turns since it.

Turns fall due on an exact 50 ms beat but reach players unevenly, four at a time online, and TCP holds every later packet behind a lost one. A client that ran each turn the moment it landed would make armies stutter. Instead, each client measures how unevenly turns arrive and plays them on its own steady clock, just late enough that 97% arrive in time. Online, an order takes effect a little under half a second after the click. The host's own turns wait as long as they take to reach the others, so the host's orders land no sooner than anyone else's. Your own orders still show at once, with a marker and a sound. A client that falls far behind, for example after its tab was hidden, catches up at full speed.

Clients exchange state checksums every five seconds. If one ever disagrees, the majority state wins and only the diverged client reloads.

### Custom maps

A map's code holds what its maker chose: the terrain, the towns, the nations and the rules. Regions, borders, harbours and sea routes are worked out from it by the same code that finishes a generated map (`src/sim/regions.js`), so every machine gets the same map from the same code, and a save only keeps the code. `src/sim/mapcode.js` is the only way in, and it treats every code as if a stranger wrote it: the length, checksum, sizes, counts and every value are checked, a mirrored map must be an exact mirror, and anything else is refused with a reason.

## Development

| Command | What it does |
| --- | --- |
| `npm start` | Serves the game on port 8080, with rooms for local network play |
| `npm test` | Determinism, map symmetry, save/load in mid-battle, eight nations on Large and Huge maps, AI-vs-AI, warships (sailing, blockades, shelling, forts, repairs, saves, AIs at sea), aircraft (sorties, anti-aircraft fire, dogfights, bombs, saves, AIs with planes), custom maps (export and import, hostile codes, mirror mode, saves, online play), the opening film (when it plays, its cuts, sounds and framing), network playout, online rooms (against a stand-in for Supabase) and server checks, and the one-file build (its order, and that every name arrives) |
| `npm run build` | One-file offline build in `dist/Warbox.html` (no dependencies) |
| `node tests/ai_match.mjs <seed> <size> <minutes>` | One headless four-AI match with a timeline |
| `node tests/mp_fairness.mjs <games> <1v1/2v2> <personality>` | Mirrored AI duels: win rates per side and match lengths |
| `node tests/pathing_bench.mjs [trials]` | Movement benchmark: how reliably squads and armies reach their spot, keep formation and get round obstacles and other troops |

Every balance number lives in `src/config.js`.

| Folder | What's in it |
| --- | --- |
| `src/sim/` | The deterministic simulation: map generation, units, world rules, commands, AI. No DOM, so it runs in Node for tests and AI balancing |
| `src/render3d/` | The toy board: WebGL 2 renderer, shaders, and the code that sculpts every model |
| `src/cinema/` | The opening film: its cut list, shots, models, lighting and score |
| `src/render/` | The Classic board (flat canvas) and what both boards share: the camera, terrain layout, nation colours |
| `src/ui/` | HUD, title and setup screens, icons, tutorial (`lessons.js` holds the lessons, `tutorial.js` shows them) |
| `src/editor/` | The map maker: the draft with its brushes and undo (`draft.js`), and the screen (`editor.js`) |
| `src/client/` | Game loop, input, local session, saves, your maps, profile and unlocks |
| `src/net/` | Multiplayer: the room (`relay.js`), the Supabase connection (`cloud.js`), the lockstep session and the lobby |
| `src/audio/` | Procedural sound effects and music |
| `server/` | Static file server that also runs rooms for local network play |
| `docs/` | Audit of the old version, design, progress checklist |
| `legacy/` | The original v10 single file and v11, kept untouched |

## History

Warbox 2 is a complete rebuild. The earlier pixel-art sandbox survives untouched in `legacy/`: `legacy/v10/` is the original single file and `legacy/v11/` is the last version before the rebuild. See `CHANGELOG.md` and `docs/AUDIT.md`, and `docs/screenshots/before-after.jpg` for the two side by side.
