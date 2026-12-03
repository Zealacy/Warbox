# Audit of Warbox v11

Every feature and button in v11 (`legacy/v11/`), marked **KEEP**, **REBUILD**, **MERGE** or **CUT**. When unsure, cut.

## Menus and screens

| Feature / button | Verdict | Reason |
| --- | --- | --- |
| Title screen with animated scene | REBUILD | The first screen sells the game; it becomes a live AI battle on the new board |
| SINGLE PLAYER | REBUILD | Becomes a setup screen: map, rivals, difficulty, victory goal |
| "Multiplayer: coming later" note | REBUILD | Real 1v1 and 2v2 rooms with codes |
| LOAD GAME | KEEP | Saving long single-player games is essential; rebuilt for the new state |
| World creator: map Random / Ocean / Land / Island | REBUILD | Map types must be designed for play: Continent, Highlands, Twin Rivers |
| World creator: size Small / Medium / Large / Huge | MERGE | Three sizes tied to the number of rivals |
| HOW TO PLAY popup | MERGE | Into a 5-minute tutorial that teaches by playing |
| Welcome screen | CUT | The title screen and tutorial replace it |
| 10-lesson, 29-step tutorial | REBUILD | Too long for the new game; one short guided match instead |
| Lessons list, review, pause tutorial | CUT | Unnecessary for a short tutorial |
| "Your next objectives" panel | CUT | A clear match goal and readable state replace advice text |
| First-time menu notes | CUT | Fewer menus; tooltips explain every button |
| Pause menu (resume, how to play, tutorial, save, exit) | REBUILD | Resume, Save, Load, Surrender, Quit. Volume settings live on the title screen; M toggles sound in a match |
| Game Over overlay | REBUILD | Victory or defeat screen with stats and Rematch |
| Flag designer | CUT | Bold team colours and emblems identify nations better than custom flags |

## Top bar

| Feature / button | Verdict | Reason |
| --- | --- | --- |
| Day / population / nations readout | REBUILD | Becomes resources with income, age and the match clock |
| Nation view / town view toggle (V) | CUT | Labels show what matters at each zoom level |
| Pause / play | KEEP | Single player only (Space) |
| Sound on/off | KEEP | Plus music and effects volume |
| SAVE | MERGE | Into the pause menu and Ctrl+S |
| ? HELP | MERGE | Into the pause menu |
| MENU | KEEP | Esc |
| LEDGER statistics box | CUT | End-of-match stats replace it |
| PERFORMANCE: ON | CUT | The game must run at 60 FPS without a switch |
| CONTROLS (key rebinding) | CUT | A small fixed set of hotkeys shown on the buttons themselves |
| Era badge | REBUILD | The age button: progress and "Advance" in one place |
| Time-of-day clock | CUT | Day and night hurt readability |
| Rivals left banner | REBUILD | Victory progress in the top bar |

## Map and view

| Feature | Verdict | Reason |
| --- | --- | --- |
| Globe / sphere view (WebGL) | CUT | Pretty, but bends the map, hides territory and costs a canvas upload per frame |
| Day/night cycle | CUT | Readability |
| Minimap | REBUILD | Shows territory and armies; click to jump |
| Weather (rain, wind) | CUT | No decision attached |
| 18 biomes, including sandbox biomes | MERGE | Into plains, forest and hills, which change yields and combat, plus mountains and water |
| Individually harvestable trees | CUT | The economy works by region; trees are scenery |
| Ores: iron, gold, coal, copper, silver, oil, uranium | CUT | Seven near-identical materials; replaced by three resources |
| Ore overlay toggle | CUT | No ores |
| Territory fills and borders | REBUILD | Regions with bold borders are the core of the map |
| Town and nation labels | REBUILD | Region names and yields, readable at a glance |
| Roads and highways | CUT | Movement cost comes from terrain |
| Wildlife and animal subspecies | CUT | No decision attached |
| Graves, ruins, scorch marks | CUT | Particles and fallen toys show battle damage instead |

## Sandbox tools (51 tools across the World, Races, Nature and Powers tabs)

| Feature | Verdict | Reason |
| --- | --- | --- |
| Pan tool | KEEP | Becomes drag-to-pan, the camera's default |
| Place humans | CUT | Every nation starts with a capital |
| Name a person, town or nation | CUT | Names are generated |
| Terrain painting: water, shallow, sand, dirt, mountain, shovel up, shovel down | CUT | This is a strategy game, not a sandbox |
| Plant tree, forest or crop; 10 biome seeds; rain | CUT | Sandbox |
| Place ores: iron, gold, coal, copper, silver, oil, uranium | CUT | Sandbox |
| God powers: bomb, TNT, grenade, landmine, kill, magnet, divine light, blood rain, plague, zombie, Tsar Bomba, antimatter, infinity coin, monolith, earthquake, vortex, sponge, fire, loot rain | CUT | No place in a fair war game |
| Trait seed tools (skilled farmer, woodsman, miner) | CUT | Sandbox |
| Brush size | CUT | Sandbox |

## People and nations

| Feature | Verdict | Reason |
| --- | --- | --- |
| Individually simulated civilians: age, family, homes, jobs | MERGE | Each region's town has a level from 1 to 3 that drives its yield and grows in peacetime |
| Traits, genes, races, equipment, clans, rulers, religion, culture, language editors | CUT | Hundreds of numbers no player decides anything about |
| Person inspector, thought bubbles, god possession | CUT | Micromanaging individuals is out |
| Births, lifespans, housing capacity | CUT | Town levels cover growth |
| Founding with 10–20 settlers | CUT | Start with a capital and act in the first second |
| Nation colours | REBUILD | Four bold, distinct team colours |

## Economy

| Feature | Verdict | Reason |
| --- | --- | --- |
| 11 stockpiled resources | REBUILD | Three: Food sustains armies, Wood builds and expands, Gold recruits and advances ages |
| Supply trucks and stockpiles | CUT | Invisible bookkeeping |
| About 40 building types, upgrade tiers, cultural landmarks | REBUILD | One building slot per region: Barracks, Fort, Market or Workshop |
| Placement mode with ghost and town layouts | CUT | Two clicks: pick a region, pick a building |
| Research tree (15 shown, 28 hidden technologies) | REBUILD | At each new age, choose one of two doctrines |
| Four eras | KEEP | The heart of the fantasy, rebuilt as a short dramatic age-up that transforms every unit and town |
| Trade routes and caravans | MERGE | Into the Market building and the Trade action (100 of a surplus buys 50 of another resource) |
| Overseas colonies and naval transport | CUT | Complexity without a clear decision |
| Space age: rockets, satellites, GPS, orbit rings, follow launches | CUT | Outside the four-age design |

## Military

| Feature | Verdict | Reason |
| --- | --- | --- |
| Automatic draft slider | CUT | You recruit squads on purpose |
| Rally flags | MERGE | Squad orders replace them, plus one optional rally flag for new squads (R) |
| Stances: hold, hunt, push | MERGE | Into three orders: attack-move (default), march (Ctrl + right-click) and hold (H) |
| Levy, Elite Guard, Battle Cry, Medics buttons | CUT | Busywork buttons |
| Scout, Heavy and Artillery tools | REBUILD | Four unit roles with clear counters: Line, Ranged, Shock, Siege |
| Unit Upgrades panel (60 upgrades, mostly locked) | CUT | Ages and doctrines give a few big, readable upgrades |
| Cars, trucks, tanks, ships, planes, bombers | MERGE | Into the age looks of the four roles, for example Shock goes from knight to dragoon to armoured car to tank |
| Naval combat | CUT | Land war only, so battles stay readable |
| Declare war / peace tools | REBUILD | A diplomacy panel in single player |
| Conquest objectives and victory / defeat | REBUILD | Conquest, Domination and Endless goals |
| ATTACK NEAREST button and A hotkey (already cut in v11) | CUT | Wars need reasons |

## AI and diplomacy

| Feature | Verdict | Reason |
| --- | --- | --- |
| AI nations that build and research | REBUILD | Four personalities that expand, ally and declare war for visible reasons |
| Trade / alliance / rival relations with memories | REBUILD | War, peace and alliance, with the reason always shown |

## Systems

| Feature | Verdict | Reason |
| --- | --- | --- |
| Save / load: 5 slots, autosave, export and import | KEEP | Rebuilt for the new state; old saves are not supported |
| Error recovery panel (stability layer) | CUT | Clean code instead of a safety net |
| Load governor and population throttle | CUT | The new simulation runs at full speed |
| Event feed | REBUILD | A short feed of battles, captures and diplomacy |
| Hover help | REBUILD | Every button has a tooltip; disabled buttons say why |
| Sound | REBUILD | Procedural effects and music that follows the war |
| Multiplayer | NEW | Room codes, 1v1 and 2v2, reconnect, rematch |
