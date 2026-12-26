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
   - A surplus can be **traded** (100 for 50, for 65 from the Gunpowder Age), so lopsided land is never a dead end, but the right land is always better.
3. **Build** one structure per region (two on a few contested regions, three on bandit strongholds): a **Barracks** (recruit here), a **Fort** (towers, blocks capture), a **Farm**, **Lumber Mill** or **Market** (food, wood or gold, growing with the town and half as much again on matching land), a **Workshop** (siege) or a **Harbour** (on the coast: squads sail from it to any beach, boats fetch squads off the beaches of islands without one, and land across a strait becomes claimable) or, from the Industrial Age, an **Airfield** (planes). Where you put each one is the strategy.
4. **Fight** with squads of 2 to 14 toys in four roles: Line beats Shock, Shock beats Ranged and Siege, Ranged beats Line, and Siege breaks forts and capitals. Right-click a place to send them; they fight on their own. Beaten squads run home, and barracks refill them (from the Industrial Age, anywhere in your own land).
5. **Advance** an age (Medieval → Gunpowder → Industrial → Modern). Each age changes how your nation runs (see Ages below), units grow a little stronger and change look, and you pick one of three doctrines: one for attack, one for defence, one for the economy. What you pick decides what the next age offers (see Doctrines below).
6. **Win** by taking every rival capital (Conquest) or holding 65% of the map for 45 seconds (Domination). Late in a match the pressure rises, so stalemates break and every match ends.

## A match, minute by minute

- **Minute 1.** You see your capital, a ring of unclaimed regions with clear yield icons, and two bandit camps. You claim farmland, then forest, and recruit a first squad of spearmen to clear a camp for loot. Something pays off every 20 seconds.
- **Minute 5.** Borders meet. You have a barracks on the front and a fort on the pass, and you face a choice: save 250 gold for the Gunpowder Age or spend it on knights to punish your rival's archers. The first real battle happens over a gold hill; the losers break and run home to refill.
- **Minute 8.** Total War (at minute 15 in single player): incomes rise by half and every wall weakens, so sitting behind forts stops paying.
- **Minute 12.** The Last Stand: walls crumble and can't be repaired, and Domination needs only 55% of the map for 30 seconds. Industrial artillery shells a fort while armoured cars sweep the flanks. One push breaks through and the enemy capital's keep falls. The toy box shakes, the defeated toys topple, and the rematch button is one click away. If nobody breaks through, a multiplayer match ends at minute 15 and the highest score wins.

## Ages (since 2.9)

An age-up is a change in how you play, not only bigger numbers. Every perk is permanent and stacks with the ages after it; the numbers live in `AGE_PERKS` in `src/config.js`, and the age card and doctrine dialog build their text from them (`src/ui/ageinfo.js`), so the words always match the game. `src/sim/ages.js` is the one place the simulation asks what an age or doctrine gives a nation.

| Age | Economy | Building | Army | Reach |
|---|---|---|---|---|
| Gunpowder | Trades bring back 65 instead of 50; 9 regions before over-extension costs gold (was 6) | Forts and keeps get cannon towers: 35% more reach (8.8 tiles, past any archer), 50% more damage, 20% stronger walls | Line and Ranged squads +2 soldiers (existing squads grow too) | Boats 37% faster, boarding and landing 40% quicker |
| Industrial | Farms, mills and markets +30%; towns grow 40% faster in peace | Buildings go up 40% faster; towns grow to level 4 | Damaged squads refill anywhere in your own land, one soldier every 5 s | 25% faster movement in your own land |
| Modern | Soldiers eat 20% less; 12 regions before over-extension | Level 4 towns get an extra building slot | Recruiting 30% faster, queues of 8; siege reaches 13.5 tiles, past every tower | Claim land two regions out (past a free village), in 45% less time, 3 claims at a time |

The stat jump per age is smaller than before 2.9 (troops and walls ×1.25, ×1.5, ×1.75 instead of ×1.5, ×2.2, ×3.2) and late-age recruits cost a little less (×1.5, ×2.1, ×2.8 instead of ×1.6, ×2.3, ×3.2), so being an age ahead helps without deciding the match: over 24 four-AI matches the first nation to reach the Modern Age won 9 times (16 before 2.9). An age costs 20% less if another nation already reached it and 20% less if you hold fewer regions than the leader (both together: 36% off; before 2.9 only the second, at 25%).

**Doctrines** (since 2.10, they branch). Each age offers three, one for attack, one for defence and one for the economy, and you keep the one you pick. The pick builds a path: in the next age its follow-up takes the place of the standard doctrine of its kind, and the other two kinds offer their standard doctrines. Committing to a line is rewarded with a deeper version of it, and two players who made similar choices can still end a match with different sets.

| Age | Attack | Defence | Economy |
|---|---|---|---|
| Gunpowder | Conscription: Line and Ranged 25% cheaper, train 30% faster | Fortified Towns: forts 40% cheaper, walls +60%, towers +30% | Mercantilism: markets and harbours +40%, trades bring back 75 |
| Industrial | Supply Lines: refill anywhere out of a fight, even in enemy land; +15% speed everywhere | Trench Warfare: 25% less damage taken in your own land | Heavy Industry: +20% food, wood and gold |
| Industrial follow-ups | Mass Levy (after Conscription): Line and Ranged squads +4 soldiers at the same price | Star Forts (after Fortified Towns): one more tower on forts and the keep; defenders inside their walls take 30% less damage instead of 15% | Trading Companies (after Mercantilism): markets and harbours +40% again, trades bring back 90 |
| Modern | Blitzkrieg: Shock +30% health and damage, captures twice as fast | Home Guard: militia twice as big, twice as often, at full strength | Planned Economy: soldiers eat 40% less, no over-extension cost |
| Modern follow-ups | Total Mobilisation (after Mass Levy): Line and Ranged 25% cheaper again, train twice as fast. Motorised Columns (after Supply Lines): +30% speed everywhere instead of +15%, field refills twice as fast | Bunker Line (after Star Forts): fort and keep walls take 40% less damage, towers shoot twice as fast. Defence in Depth (after Trench Warfare): 40% less damage in your own land instead of 25%, refills there twice as fast | World Trade (after Trading Companies): markets and harbours also bring in food and wood, half their gold; trades bring back 100. Mass Production (after Heavy Industry): every squad and building 25% cheaper |

So every pick in the first two ages opens one follow-up: Conscription → Mass Levy → Total Mobilisation, Fortified Towns → Star Forts → Bunker Line, Mercantilism → Trading Companies → World Trade are the three committed lines, and Supply Lines, Trench Warfare and Heavy Industry each lead to a Modern follow-up of their own. That makes 18 doctrines and 27 paths. A follow-up is never on offer without its doctrine, and it replaces the standard doctrine of its kind for that nation only (after Conscription the Industrial attack choice is Mass Levy, not Supply Lines).

The numbers and the branching table (`DOCTRINE`, `DOCTRINES`, `DOCTRINE_NEXT`) live in `src/config.js`, and every description is built from those numbers. `doctrineOffer(doctrines, age)` in `src/sim/ages.js` is a pure function of the doctrines already picked; the doctrine command refuses anything else with a reason, the dialog shows exactly its three, and the AI chooses from it. Each card says what it leads to next age, and the age card's "{age} brings" list ends with the three doctrines you will be offered. The AI weighs the three on offer by its personality and its situation (see AI rivals below), and takes whatever defence doctrine is on offer when it is losing land under attack. Saves keep the list of picks as before, so older saves load, also with the choice open; a pair of picks that 2.9 allowed but 2.10 does not keeps working.

In saves from before 2.9, Barrage keeps working. Railways (25% faster in your own land) is now what every Industrial nation gets, so it adds nothing on top.

## AI rivals (since 2.11)

Each AI has a personality and a difficulty. The difficulty sets how fast it thinks, how well it counters your troops and how much it earns; the personality (`PERSONALITIES` in `src/config.js`) sets how it plays: how big an army it keeps, how far it expands, how keen it is on new ages, forts and markets, which troops it favours, how much stronger than a neighbour it must be before it declares war, when it asks for peace, and how readily it makes allies.

| Personality | Plays | Weak spot |
|---|---|---|
| Warlord | Large army from the start, leans to attack doctrines, the first war of most matches | Thin economy, slow through the ages |
| Architect | Expands widely, builds forts, leans to defence doctrines, takes each age as soon as it can pay | Spreads its army over a lot of land |
| Merchant | Markets, leans to trade doctrines, offers trade alliances | Slow to go to war |
| Opportunist | Balanced; also strikes a nation already at war, and picks doctrines mostly by its situation | Strong at nothing in particular |

The personalities should win about equally often. The test is four Normal AIs on Medium, one of each personality, over 96 matches: 24 maps, each played four times with the personalities rotated through the starting seats, so a seat's advantage cancels out. In 2.10 the Opportunist won 55 of 96. Two experiments showed that its balanced numbers did it: removing its "strike a nation already at war" rule or giving it the Warlord's doctrines changed nothing, while giving the Warlord the Opportunist's numbers raised the Warlord's wins from 13% to 31%. So 2.10.1 removed the other personalities' weak spots rather than adding one to the Opportunist:

- Every AI fights one war at a time; the Warlord used to fight two and bled in both. It also wants a 30% edge before it declares war, not 5%.
- Architects and Merchants keep 90% and 85% of the usual army, not 70% and 55%, and an Architect no longer stops recruiting at a smaller army than anyone else to save for an age.
- An AI that is crushing a neighbour (stronger by 1.3 times the edge it needs to declare war) turns down peace. Before, a winning AI made peace whenever it held no grudge, which let wars stop short of a result.
- An alliance of every nation left no longer holds; its members treat each other like any other nation. Before, nations that had allied against a common enemy sat at peace from that enemy's fall until Total War, for up to ten minutes.

Result: wins 22, 18, 29 and 27 (Warlord, Architect, Merchant, Opportunist), and a median match of 8.5 minutes instead of 10.5. Tuning by numbers alone made matches longer: evenly matched AIs fought to a draw and made peace, so a match waited for Total War. Finishing wars and breaking up blocs brought the length back down.

### Doctrine choice (2.11)

Each doctrine on offer gets a score, and the AI takes the highest. The score adds four things: the personality's lean towards the doctrine's kind (`lean` in `PERSONALITIES`: 1 for its favourite kind, 0.62 for the others; the Opportunist 0.8 attack, 0.6 defence, 0.75 economy), how well the doctrine's line suits the nation now (`doctrineFit` in `src/sim/ai_match.js`, 0 to about 0.8), 0.1 for a follow-up, and up to 0.25 of chance. Each fit stays near 0 in an ordinary match and rises only when its reason is plain: a neighbour's army is bigger (Conscription, Home Guard), enemy troops are inside the borders (Fortified Towns, Trench Warfare, Home Guard), most of the army is in enemy land (Supply Lines, and Blitzkrieg when also winning a war), the nation is large (Heavy Industry), it owns markets and harbours (Mercantilism), or it is short of food or holds more land than is free (Planned Economy). With every fit at 0 the favourite kind wins, because its lead of 0.38 is larger than the chance. A nation losing land under attack still takes the defence doctrine, as before.

The fits were tuned on 235 logged AI choices before any match was played. In the survey Warlords took an attack doctrine 92% of the time, and Architects and Merchants their favourite kind 83%. The 2.10.1 survey on 96 matches had looked even, but a second set of 24 maps gave 17, 16, 29 and 34 for 2.10.2, so 2.11 judges balance on both sets together (192 matches). With situational choice and the old army sizes, Merchants won 41 of the first 96. Smaller Merchant armies alone moved those wins to the Opportunist, which picks on whoever is weakest; two diagnostics showed that the Opportunist's own doctrine choices made no difference (33 wins with situational choice switched off for it, 35 with it switched off for everyone else). The final numbers: Merchant army ×0.82 (was 0.85), Architect ×0.95 (was 0.9), Opportunist ×1.0 (was 1.05). Wins over 192 matches 47, 37, 55 and 53 (2.10.2: 39, 34, 58 and 61).

## Warships (since 2.16)

Before 2.16 whoever crossed first usually got across, because only shooters on land could sink a boat. Two ships now make the water worth holding.

- **Ships are squads of one.** They use the same selection, flags, orders, targeting grid and projectiles as troops (`src/sim/units.js`), so towers and siege guns fire at them with no special case. What differs is in `src/sim/ships.js`: they steer on water-only flow fields that share their code with the land fields, keep clear of the shore, and can never stand on a land tile.
- **Two jobs.** A patrol ship catches boats: each shot hits four soldiers packed on board, so an unguarded boat of twelve lasts six or seven seconds. A gunship outranges archers, breaks walls and splashes troops, but is a poor shot at boats. For the same price patrol ships beat gunships, so a bombardment needs company. Crews eat a lot, so a big fleet is paid for in soldiers.
- **Counters on land.** Forts and keeps reach three tiles further at ships and hit them twice as hard. Siege units do the most damage to gunships. Archers slowly beat a patrol ship that stays in range.
- **A blockade is a ship that waits.** There is no separate order: any warship standing off an enemy harbour closes it after two seconds, and it opens three seconds after the last one leaves. It stops the harbour's income, boarding there, and landing within five tiles. Troops waiting at a closed harbour walk to another one if there is one.
- **Shelling prepares, troops capture.** Shells take down walls and halve what the town earns. Capture counts soldiers on land only.
- **Escorts stay put.** A ship told to escort never leaves its boat to chase, and troops in a boat with a friendly warship beside it take a quarter of the damage. On a long crossing past one patrol ship, no one gets through alone and most of a squad does with two escorts.

**The AI at sea** (`src/sim/ai_navy.js`, numbers in `AI_NAVY`). The sea matters to an AI when a rival it might fight has its capital on another island. Then a share of what its forces cost goes into ships: a fifth at peace, half at war. On a map with one landmass it builds none, unless enemy ships shell its coast. Each time it thinks, its ships take the first job that fits: go home to repair, drive off ships near its towns, close the best enemy harbour they can stand up to (a third of the patrol ships, and they stay there), hunt troop boats, escort its own boats (up to half the patrol ships), shell the town its army is about to land at, join a blockade, or go home. A landing waits up to 45 seconds for the gunships to start firing, then eight more.

## Aircraft (since 2.18)

Planes give the late ages something new without giving the match to whoever gets there first. They support an army; they never replace one.

- **Planes are squads of one**, like ships, and use the same selection, orders and projectiles. `src/sim/planes.js` holds what differs. They stay out of the grid that troops search for targets, so nothing on the ground can fight, block or count them, and they can't capture or defend a town.
- **One order, one attack.** A plane flies out, attacks once, comes home and rearms (8 seconds for a Fighter, 12 for a Bomber). So a plane is worth what its bomb destroys, and a player chooses targets one at a time.
- **An Airfield is a real cost.** It takes a building slot, holds three planes and sets how far they can go (20 tiles, 28 for jets). If the town falls the parked planes are lost, so an Airfield near the front is a risk.
- **Anti-aircraft fire is the same in every age.** Each hit takes a share of a plane's full health: 0.9% from a Ranged soldier, 8% from a tower, 9% from a patrol ship. A nation still in the Medieval Age can shoot down a jet, so the first Airfield is an advantage it has to work for.
- **Bombs punish crowds and heavy kit.** The bomb falls for 0.7 seconds and hits 1.5 tiles around where it lands. The counter table does the rest: 2.6 times the damage to Siege units, 3.5 to patrol ships, 5 to gunships, 0.6 to foot soldiers and to walls.
- **A bomb buys a moment** (since 2.22, `AIR.stun`). Damage alone made a bomber about as good as the troops its price would have bought, so nobody needed one. Now the squads within 4 tiles of a bomb hit 70% weaker for 10 seconds, and a town it falls on builds, recruits and refills nothing for 10 seconds. Neither wins anything by itself; both reward having troops ready. Shaken squads shoot at planes as well as ever, so the first bomb never makes the second one safer.
- **A few bombers, not twenty.** A town can be stopped once every 20 seconds. The first bomb on a battle also puts every squad within 8 tiles on guard for 20 seconds, and further bombs there shake nobody. Without the first limit two jets kept an unguarded capital shut 99% of the time. Without the second, a side that put nearly half its money into planes won 67% of its matches against one that never answered them; with it, 59%. More Ranged squads on the other side bring that below half (see the second table).
- **Fighters defend by themselves.** Parked Fighters take off when enemy planes come within 13 tiles, so nobody has to watch the sky.

**The AI in the air** (`src/sim/ai_air.js`, numbers in `AI_AIR` and `DIFFICULTY`). It wants 50 soldiers before its first Airfield and before each plane, and a fifth of what its forces cost in planes at war. Each time it thinks, it scores every enemy in reach by what one bomb would destroy there and what the squads near it could not do while shaken, less what the guns on the way would cost it, and sends nothing if no target is worth a bomb. It sends its bombers one at a time to the best target left, so they spread over a battle, and one goes to a busy town when stopping it is worth more. When the town its army is after lies out of reach of its Airfields it builds another one closer and moves its planes there. Enemy planes make it want Fighters, fewer Siege units and more Ranged squads, 5% more of the army for each plane up to 60%. Easy waits longer between flights and for its first Airfield.

**Balance of 2.18 against 2.17.** The four-AI sets were played on the same maps in both versions. In the duels two equal AIs play each map twice, swapping sides. Normal difficulty unless it says otherwise.

| Test | Result |
|---|---|
| Duels where one side never builds planes (416: Continent and Archipelago, starting in the Industrial or Modern Age, plus Easy and Hard) | That side won 205 (49%; 44% to 53% in each set) |
| Duels where one side puts everything it can into planes (288) | That side won 74 (26%) |
| Four AIs: wins of the first nation with an Airfield (156 matches) | 78 (50%); the same nations on the same maps won 86 (55%) without planes |
| Four AIs on Medium: wins of the first nation in the Industrial Age | 37% (43% in 2.17) |
| Median length, four AIs: Normal, Hard, Easy, Archipelago | 8.2 → 8.3, 7.4 → 7.3, 10.6 → 10.4 and 10.4 → 10.7 minutes |

**Balance of 2.22 against 2.21.** Two equal AIs, each map played twice with the sides swapped, on 1v1 and Medium continents, starting in the Industrial or Modern Age. "Answers" means the side without planes trains more Ranged squads when it sees some, as every AI in the game does.

| Test | 2.21 | 2.22 |
|---|---|---|
| Troops and planes against a side without planes that answers (640) | 292 (46%) | 335 (52%) |
| Troops and planes against a side without planes that ignores them (Medium, Industrial; 128 and 256) | 65 (51%) | 161 (63%) |
| All it can into planes against a side without planes that answers (640) | not measured | 266 (42%) |
| All it can into planes against troops and planes (640) | not measured | 258 (40%) |
| Four AIs: wins of the first nation with an Airfield (156 matches) | 78 (50%) | 86 (55%) |
| Median length, four AIs: Normal, Hard, Easy, Archipelago | 8.3, 7.3, 10.4, 10.7 min | 8.2, 7.3, 10.5, 10.8 min |

One result is about 2 points either way in the sets of 640, 3 in the set of 256 and 4 in those near 150. So planes went from a loss to level against an opponent that answers them, and to a clear gain against one that doesn't. On Archipelago, Hard and Easy (64 duels each) the mix won 31, 29 and 34. The AI sends its squads at a target one after another and never holds them back for a bomb, so a player who times the charge should get more out of it than these numbers show.

## The tutorial (three lessons since 2.20)

First steps is a match against a slowed-down rival. Ships and planes did not go into it: its map has no sea, planes come two ages later, and it would have become twice as long. They have a lesson each, on a map picked for it, with the war already on and a rival that never moves, so there is time to read.

| Lesson | Set-up | Steps |
|---|---|---|
| Ships | A coast town of yours, one of Kesh's with a Harbour on the next island | Harbour, patrol ship, close their Harbour, gunship, shell the town, cross, take it |
| Planes | Industrial Age, an enemy Airfield with a battery behind it | Airfield, bomber, bomb the battery, fighter, meet a bomber, take the Airfield |

Rules the checks hold every lesson to:

- Doing what each step asks, and nothing else, finishes the lesson.
- Waiting costs nothing: no soldiers lost, no money lost. A step pays for what it asks for as long as it lasts.
- Skipping steps never leaves a player stuck, and taking the town early ends the lesson.
- A step that finishes by itself lasts long enough to be read.
- On a phone, ships, planes and soldiers are picked with the counts at the top, since they can be off screen.

## Art direction (since 2.17): real toys, photographed

The owner's brief for 2.17: a war being fought with real, physical toys, filmed by a great miniature photographer. The toy part is obvious and the rendering is realistic, not cartoony. One tile is 40 mm of tabletop and a soldier stands about 55 mm tall; everything else on the board is sized to match.

- **The board** is a wooden box on a woven rug. Land is felt and packing paper on thick card with a cut edge, hills are stepped cork, mountains crumpled paper with dry-brushed tips, trees railway-model foam and bottle-brush pines, and the sea is wrinkled cellophane, taped down, over blue card. Borders are two-ply wool with map pins. A pencil, a cotton reel, dice and buttons lie on the rug to give the scale.
- **Nations** keep their eight colours as the colour of the plastic. A soldier is mostly bare plastic with small painted details, and simpler copies seen from far off hold the paint back, so a crowd always reads as its nation first.
- **Units** keep one silhouette per role and age. Soldiers are sculpted as one moulding with a seam, a base and three poses; vehicles, siege engines and ships are assembled from wood, plastic, card and die-cast metal. Wear grows with damage: scuffs, chipped paint, bare plastic at the edges.
- **Motion** has weight: rocking marches, a tip on stopping, a topple with a bounce. Beaten toys lie where they fell for a while. No gore, ever.
- **Effects** are things that could be on the table: cotton wool, sand, plastic chips, card flames, paper confetti, thread for tracer.
- **The camera** is a shallow lens over the board. The sharp band always covers the middle of the screen, the blur is measured against the size of a soldier so figures at the edges can still be told apart, and flags, names, bars and marks are drawn over the picture, never blurred.
- **Classic** (`src/render/`) is the painted, outlined board of 2.8 to 2.16. It stays as a choice in Settings and as the fallback.
- **Sound** is all procedural: wooden clacks, musket pops and cannon booms, and music that changes band with your age (since 2.12): a pipe and hand drum in the Medieval Age, a fife and snare march in the Gunpowder Age, a brass band in the Industrial Age, a driving bass with timpani and brass in the Modern Age. It swells when battles start and speeds up at Total War and the Last Stand.

## The opening film (since 2.19): "Lights Out"

The owner's brief: it starts so close and dramatic that it feels like a real war, and ends by revealing that it's all toys on a table. Three concepts were considered and this one was chosen because the reveal comes from one ordinary action, a lamp being switched on.

- **Story.** A dark battlefield flickers with gunfire from beyond the horizon. A flare climbs over no man's land; the officer raises his arm; one frightened soldier looks round, and his friend in the red scarf nods back. They go over the top, the friend first, and run side by side until a searchlight finds them. The tank, the planes, one of them burning, and a bomb that comes down at whoever is watching. It throws the friend to the ground; our man runs on, stops, looks back and goes to him. Three guns fire, and the shell hits right behind the two of them in slow motion, with his hand held out and a few millimetres between their fingers. Footsteps on the stairs, a click, and the lamp comes on: they are green toys on moulded stands, and the war is on a table in a child's bedroom while a storm passes outside. He wobbles and falls over, the maker's stamp under his feet says WARBOX, his friend still has a hand in the air, and the camera rises to the title screen's own view of the map.
- **Why two of them** (since 2.21). The owner asked for more drama. The first cut had one soldier with nothing to lose but himself. The red scarf is the only strong colour in the dark, so the friend can be found in every picture, and the hands that don't quite meet are still there, as plastic, when the light comes on.
- **The way in.** The film waits on its own first picture, which is alive with wind, embers and gun flashes, and runs on from it without a cut. A first visit needs a click there, because browsers allow no sound before one. Until 2.19.1 it waited on a light switch on a bedroom wall, which was hard to recognise and gave the house away before the war had begun.
- **Sound on phones.** While the film plays the page asks for the sound rules of a video (`audioSession`), so an iPhone set to silent plays it. The game itself stays quiet there.
- **What may sound high.** Only the music. Every other sound is noise or a note below 500 Hz, without fast trills or slides. The film first came out with a trilling whistle, zipping bullets and falling bombs made of high notes, and on a small speaker, which drops the low booms, they were all that was left: the owner heard chirping. A check (`nothing in the film chirps`) holds the score to this.
- **Playing fair.** Everything seen in the dark is what it turns out to be: burnt matches for posts, dried beans for sandbags, lolly sticks in the trench, jacks for tank traps, building blocks for the ruined town. Nothing is swapped when the lamp comes on except the light.
- **Camera.** Low and close for the war, at a toy's eye level, on long lenses with a shallow focus. Nothing moves like the game's camera until the last two seconds, which turn into it.
- **Cuts** (`src/cinema/cuts.js`) fall on the beat at 120 a minute: 15 shots in 63 seconds, named in `N` so that no other file counts them. One tune runs through the score, in the minor for the war and in the major on a music box once the lamp is on. After the bomb everything goes through one filter (`deaf`) and only his heart and a low string stay clear, so the guns that follow sound louder than they are.
- **Light** (since 2.21). Each night shot has one strong light behind the men and a weak cold one in front, so shapes read first and faces second. Wet ground mirrors what stands on it (`MIRROR_FS`), smoke is lit from inside by flashes, and dark smoke stands in front of the burning horizon to keep the sky from looking like sunset.
- **What moves with the camera stays sharp** (`with` in a shot's frame): men who run beside it would otherwise be smeared by their own motion blur.
- **When it plays** (`wantsFilm`): once, on the first visit, on the toy board only. Shared maps, custom servers, a match waiting to be rejoined and returning players skip it. It pauses the title's battle and touches no save.
- **Slower devices.** Four settings share the same shots (`STEPS`): fewer pixels, lamps, shadow and mist steps, coarser mirrors and simpler figures. The film measures the machine while its first picture waits on screen, starts on a setting it can hold, and steps down at a cut if it has to.
- **Comfort.** No gore. Turning off screen shake, or asking the device for reduced motion, calms the camera and dims the white flashes.

## Interface (since 2.17): the packaging

The interface is what the toys came in. The owner's brief for 2.8 still holds: friendly and toy-like, and not serious.

- **Card.** Panels are kraft card with a corrugated lower edge. The card, paper, flute and tape surfaces are painted at start-up (`src/ui/paper.js`), so there are no image files.
- **Punched pieces.** Buttons are thick card tokens printed white, yellow (the main action) or red (war). They press down when clicked. A disabled button is still in its sheet: a dashed outline with no thickness.
- **Stickers.** Nations, unit roles and states are vinyl stickers with a white die-cut border. Numbers sit on white labels.
- **Tape.** Announcements, messages, Victory and Defeat are embossed label tape. The hint bar and the splash line are masking tape.
- **Lettering.** Alfa Slab One, a wood-type slab, for headings, buttons and numbers; Barlow Semi Condensed for running text and map labels.
- **The WARBOX logo** is six wooden alphabet blocks (`src/ui/logo.js`), carved and lit pixel by pixel, each letter in a nation colour.
- **The splash line** (`src/ui/splash.js`) is the owner's list of lines, shuffled so none repeats until all have shown. It respects reduced motion.
- **Pictures of the board** are taken from the board. Map choices are small card-and-felt boards painted from a generated map (`src/render/thumb.js`), and the map maker photographs its own tools.
- **Your colour** still marks your nation (`src/ui/theme.js`) where it means "you": the colour swatch, your tag on the map.
- **Keys look like keys** (little white keycaps), in the hint bar and the pause menu.
- **The end screen tells the match** (since 2.12): a chart of every nation's land over time, with your ages, wars and peace, each capital's fall, Total War and the Last Stand marked on it, details on hover.
- **Alerts point somewhere.** A town under attack gets a message, a ring on the minimap and the alarm (not when it is already on screen); any message about a place moves the camera there when clicked.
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
| Pill badges and pill buttons | Map labels are paper place cards since 2.17 |
| An icon on every button and before every heading; icons in rounded coloured tiles | Removed from menus and headings in 2.7; icons stay where they carry meaning (resources, unit roles, buildings) |
| Everything centred: logo, tagline, button stack, footer slogan | The title is a left-aligned column; dialogs are centred trays |
| Rows of identical rounded cards with equal weight | Map choices are painted pictures that press in like the other pieces |
| Uniform 10–16 px corner radius everywhere, or the opposite: a different radius on every element | Radius goes by material: card and punched pieces are nearly square (3 to 5 px), only pegs and pins are round. The sizes are CSS variables (`--r-key` to `--r-round`); add a new piece to the nearest one |
| Entrance animations on every panel; looping pulses | Panels pop open only when you open them; the one looping motion is the splash line the owner asked for, and the starving and tutorial warnings blink because they need attention. All of it stops under reduced motion |
| Middle-dot separators and arrow links ("→ More options") | Removed in 2.7 |
| Near-black with an acid accent, all-caps monospace chrome, hairline "broadsheet" layouts (the newer tells) | Not used: keep it that way |
| Cinzel or Trajan-style capitals for anything "historic" | Removed in 2.7 (an overused genre default, if not strictly an AI tell) |
| Hand-drawn "sketch" doodles and scribbles as decoration (a 2026 tell) | Not used. The one scribble is the owner's credit line on the title screen |
| Lists of bold lead-ins ("**Feature:** text") in the README and docs | The README's "Features" list became sentences in 2.10.2; the rules section keeps bold topic names so it can be scanned like a game manual |
| A README or store page whose screenshot shows an older interface | Retaken in 2.10.2; retake `docs/screenshots/battle.jpg` whenever the HUD changes |
| Over-explained options: a description or tooltip on every control, often restating its label ("Pause: pause or resume the game") | Cut in 2.11.1. Obvious controls show only their name and shortcut; a tooltip sentence stays only for a real consequence or a number shown nowhere else |
| The same fact twice: a paragraph over a form that describes its buttons, a log line that repeats the banner, a tag that repeats the name ("AI Normal AI") | Cut in 2.14.1 |
| A layout that holds at the two sizes it was tested at and breaks between them | Checked at eight widths from 768 to 1280 px in 2.14.1; check the widths between breakpoints whenever the top bar changes |
| Borrowed icons that mean something else (a cross for "locked") | Padlock drawn in 2.14.1 |

## The 5 biggest differences from Warbox v11

1. **A strategy game, not a sandbox.** No terrain painting, god powers or settler placement during a match. You make decisions about regions, armies and ages. The map maker (since 2.15) is where terrain is painted, before a match starts; once it starts the land is fixed, on a custom map as on a built-in one.
2. **Orders, not individuals.** Squads of toy soldiers with formations, counters, routing and reinforcement replace thousands of simulated civilians with genes and jobs.
3. **Matches with an ending.** 10–15 minute matches, four ages in one match, Conquest and Domination victories, Total War and Last Stand pressure, and quick rematches. Endless mode is optional.
4. **Real multiplayer.** 1v1 and 2v2 rooms with codes, reconnect and rematch, built on a deterministic lockstep simulation. AI rivals have personalities and announce why they go to war.
5. **A new look and feel.** The flat pixel world with its sphere view becomes a painted toy diorama with readable regions, bold team colours, animation, particles, music and a clean screen where the map dominates.

## The map maker (since 2.15)

- **It looks like the game.** The editor runs the match renderer on a match that never ticks, so terrain, towns and camps are the ones you will play on. A brush stroke repaints only the ground tiles it touched.
- **Few words.** Tools are small painted samples with one- or two-word names. Explanations appear only when something is refused or on the problem list.
- **You place towns, the game draws borders.** Regions grow from the towns with the generator's own code (`src/sim/regions.js`), so a border can never be wrong, only moved by moving a town.
- **An edit can't break a map.** `Draft` (`src/editor/draft.js`) accepts or refuses each edit as a whole and keeps the terrain, the towns and their mirror images legal, so every autosave can be opened again.
- **Mirror mode is exact.** An edit is applied to a tile and its mirror images together, and a town belongs to a group with its images, so both sides are the same to the tile. Two way turns the map half round, as built-in 1v1 maps do; four way mirrors it both ways, as 2v2 maps do.
- **Problems come in two kinds.** Serious ones stop a match (a nation without a capital, a capital that no other can reach by land or by harbour); the others are advice. `src/sim/mapcheck.js` finds the routes over land and between harbours and beaches the way boats use them.
- **The code is the map.** Sharing, saves and multiplayer all pass the same text code (`src/sim/mapcode.js`), a few hundred characters for most maps. Nothing is stored on a server.
- **No rank from custom maps**, so nobody can build an easy map to climb.

## Engineering shape

- **Simulation:** fixed-step (20 ticks per second), deterministic, seeded, with no `Math.random` or trigonometry. It runs unchanged in the browser and in Node, for tests and AI-vs-AI balancing. Every player and AI action is a command.
- **Rendering** is hand-written WebGL 2 with no libraries (`src/render3d/`), interpolating between ticks. Models are made in code: figures and scenery are sculpted as distance fields and turned into triangles, buildings and vehicles are put together from bevelled parts (`src/render3d/kit.js`). Background workers make them when they are first needed, and prepare the next age while idle.
- **Detail:** every model has three to six copies, picked by its size on screen. Each quality level sets a budget of triangles for a picture, shadows included, and the heaviest groups give way first. Quality levels also set the resolution, shadow size, blur and number of loose bits (`QUALITY` in `src/render3d/toyrenderer.js`).
- **Auto quality** starts at High or Medium by device, steps down when frames come too slowly, puts the last step back if it did not help, and falls back to the Classic board when Low is still too slow or there is no graphics chip.
- **Flags, labels, marks and the selection box** are drawn on a second, flat canvas on top, which also takes all input.
- **Multiplayer:** a lockstep room (`src/net/relay.js`) that runs in the browser of the player who created it, over Supabase Realtime broadcast channels (`src/net/cloud.js`), or in the Node server for play on a local network. If the room's player drops, the next player takes the room over from the room view, start message and turns they already hold. Clients send only commands; the room stamps them into 50 ms turns, sends them four at a time online and keeps the command log, so reconnecting is a snapshot plus replay. Desyncs are caught with state checksums, and only the client that diverged reloads. Each client plays turns on a steady clock that trails their arrival just enough to absorb network jitter, so armies move smoothly over real connections. Maps are exact mirrors (rotated for 1v1, mirrored both ways for 2v2), and every unit placement is mirrored too.
- **Unlocks** are sideways: map types and the Large map size up to rank 4, the Huge map size at rank 5, and looks for the toy box (two more chest woods, two rugs, two flag shapes for your own squads) from rank 5 to rank 10. Nothing unlocked makes an army stronger.
- **Balance:** every number lives in `src/config.js`.
- **Movement:** whole-map flow fields with a clearance margin, small local fields round corners, and string-pulled waypoints. Soldiers steer around friends and give way by firmness; armies march as a block behind a lead squad. `tests/pathing_bench.mjs` measures it.
- **Scale:** a Large map holds 8 nations (120×80 tiles, about 66 regions), and a Huge map the same 8 on 160×106 tiles (about 116 regions). Huge stops there because the terrain plate and territory layer are each one canvas of 4,648 × 3,136 pixels, under the 16.7 million pixels Safari allows a canvas. Enemy searches, and the AI's count of armies near a town, use a spatial grid with a per-cell nation mask, so a tick stays near 2 ms with 1,000 soldiers. Each AI takes its turn on its own tick of a cycle, spread evenly, so AIs of the same difficulty never think on the same tick.
- **Classic buildings** are small 3D toy models in an oblique projection, drawn once per kind, colour and age into cached canvases at 3× resolution.
- **Classic soldiers and terrain** use the same toy kit (`src/render/toy.js`). Soldier sheets (4 roles × 6 frames × 2 facings per colour and age) are drawn as vectors at the exact zoom a row at a time; the ground is painted at the exact zoom in 512 px tiles, and only tiles near a region that changes hands are repainted.
