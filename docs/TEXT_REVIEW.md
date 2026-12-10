# Warbox 2.8 text review

Fill in the right-hand column for any line you want changed and leave the rest blank. Words in {curly brackets} are filled in by the game (a number, a nation, a region), so keep them somewhere in your version. Button names, error messages and your splash lines are not in this list.

## Title screen

| # | Current text | Your version |
|---|---|---|
| 1 | Your games are saved automatically every minute and when you choose Save in the pause menu. | |
| 2 | You earn rank by playing matches; winning earns more. Ranks unlock new map types and larger maps. Nothing you unlock makes an army stronger. | |
| 3 | {wins} wins from {matches} matches. Rank {n} unlocks {things}. | |

## New game screen

| # | Current text | Your version |
|---|---|---|
| 4 | Continent: One broad landmass with open fronts. | |
| 5 | Highlands: Mountain walls and narrow passes. Forts matter. | |
| 6 | Twin Rivers: Rivers split the land; fords become battlefields. | |
| 7 | Archipelago: Islands split by narrow seas. Harbours and boats decide the war. | |
| 8 | Small map: {n} regions, up to {n} nations. Quick and close. | |
| 9 | Large map: {n} regions, up to {n} nations. Room for a world war. | |
| 10 | Easy: Slower, gentler rivals. Good for learning. | |
| 11 | Normal: A fair fight. | |
| 12 | Hard: Faster, richer rivals that counter your army. | |
| 13 | Conquest: Take every rival capital (or hold 65% of the map for 45 s). | |
| 14 | Domination: Hold 65% of the map for 45 seconds. | |
| 15 | Endless: No victory screen: keep building and fighting as long as you like. | |
| 16 | More options: Goal, colour, rival personalities and world seed | |
| 17 | Warlord: Builds armies early and attacks the weakest neighbour. | |
| 18 | Architect: Expands, fortifies and races through the ages. | |
| 19 | Merchant: Grows rich, seeks allies, fights when provoked. | |
| 20 | Opportunist: Strikes whoever is already at war or left undefended. | |

## Multiplayer

| # | Current text | Your version |
|---|---|---|
| 21 | 1v1 or 2v2 on mirrored, fair maps. Matches run 10 to 15 minutes. Share a four-letter room code with your friends. | |
| 22 | Multiplayer needs a Warbox server. Anyone can run one with npm start (see the README); everyone then opens the address it prints, or enters it here. | |
| 23 | Share the code. Slots 1 and 3 fight slots 2 and 4. Empty slots can be filled with AI. | |
| 24 | Every slot needs a ready player or an AI. | |

## Top bar (tooltips)

| # | Current text | Your version |
|---|---|---|
| 25 | Food: Food feeds your soldiers. Every soldier eats; if food runs out, your army starves. Farmland, farms and harbours produce it, and allies send some. | |
| 26 | Wood: Wood pays for claiming land, buildings, archers and siege. Forests and lumber mills produce it, and allies send some. | |
| 27 | Gold: Gold recruits squads and buys new ages. Hills, markets, harbours and your capital produce it, and allies send some. | |
| 28 | Army: Soldiers in your army; the food income shown already pays for them. Click (or press Q) to select every squad. | |
| 29 | Next age: Every unit and building grows stronger and changes look, and you choose a doctrine. Takes {n} seconds. | |
| 30 | Total War (coming): At this time incomes rise by half and all walls weaken. Matches always reach a finish. | |
| 31 | Total War (started): Incomes are up by half and walls are weaker. Next: the Last Stand, when walls crumble for good. | |
| 32 | Last Stand: Walls cannot be repaired, and holding {x}% of the map for {n} s wins. | |
| 33 | Nations: See every nation, its mood towards you, and make war, peace or alliances. | |
| 34 | Pause: Pause or resume the game. | |
| 35 | Sound: Music and sound on or off. | |
| 36 | Menu: Pause menu: save, load, settings, quit. | |
| 37 | Trading resources: You get half the value. Land of the right kind is always better. | |

## Soldiers

| # | Current text | Your version |
|---|---|---|
| 38 | Line (spearmen and so on): Steady close-combat infantry. Holds the line and stops charges. | |
| 39 | Ranged (archers and so on): Shoots from a distance. Shreds infantry, dies to charges. | |
| 40 | Shock (knights and so on): Fast and heavy. Charges shooters and guns, breaks on spears. | |
| 41 | Siege (catapults and so on): Huge range, splash damage, wrecks walls. Needs a Workshop. | |
| 42 | Hold: Stop and hold this position. Squads still fight anything that comes close. | |
| 43 | All: Select every squad you own. | |
| 44 | Right-click the map to attack-move there. Ctrl+right-click marches without stopping to fight. | |

## Region panel

| # | Current text | Your version |
|---|---|---|
| 45 | This region produces {food/wood/gold}. Towns grow from level 1 to 3 in peace time, raising the yield. | |
| 46 | Towns grow while no fighting happens nearby. Higher levels produce more and raise militia when attacked. | |
| 47 | The richest prize on the map: this region holds three buildings instead of one. Clear the bandits to claim it. | |
| 48 | Land between nations worth fighting over: this region holds two buildings instead of one. | |
| 49 | While the walls stand the town cannot be captured. Siege units wreck walls fastest. | |
| 50 | Claim: Your builders raise your flag over the village in 7 seconds. Its {food/wood/gold} joins your income. | |
| 51 | Develop: Feed the town to grow it now: +{n}% yield, and from any Farm, Lumber Mill or Market here and a bigger militia. Towns also grow by themselves in peace time. | |
| 52 | New squads wait at the town. / New squads march to your rally flag. | |
| 53 | At war. Send an army: select squads, then right-click this town. Walls must fall before it can be taken. | |
| 54 | You are at peace with {nation}. Declare war from the Nations panel to attack. | |

## Buildings

| # | Current text | Your version |
|---|---|---|
| 55 | Barracks: Recruit squads here. Damaged squads refill here. | |
| 56 | Fort: Towers shoot invaders, defenders take less damage, and the town cannot be captured until it falls. | |
| 57 | Farm: Adds Food: 0.9 per second at a level 1 town, more as the town grows, and half as much again on farmland. | |
| 58 | Lumber Mill: Adds Wood: 0.9 per second at a level 1 town, more as the town grows, and half as much again in forest land. | |
| 59 | Market: Adds Gold: 0.9 per second at a level 1 town, more as the town grows, and half as much again on gold land. Best deep inside your land, where towns grow. | |
| 60 | Workshop: Builds Siege units, the only real answer to forts and capitals. | |
| 61 | Harbour: Your squads can cross water: they board here and land on any beach. Land across the sea becomes claimable. Also brings in 0.5 gold and 0.3 food per second at a level 1 town, more as the town grows. Coast only. | |

## Doctrines (the choice at each new age)

| # | Current text | Your version |
|---|---|---|
| 62 | Choose how your nation fights in this age. You keep it for the rest of the match. | |
| 63 | Conscription: Line and Ranged squads cost 20% less. | |
| 64 | Fortified Towns: Forts cost 30% less and have 60% more strength. | |
| 65 | Railways: All your units move 25% faster inside your territory. | |
| 66 | Heavy Industry: +25% Wood and Gold income. | |
| 67 | Blitzkrieg: Shock units get +25% health and damage. | |
| 68 | Barrage: Siege units get +40% range and splash. | |

## Nations panel

| # | Current text | Your version |
|---|---|---|
| 69 | Declare war on an ally: You lose their trade, and your troops fight {nation} at 70% strength until you make peace or one of you falls. Every other nation trusts you less too. | |
| 70 | Propose alliance: Allies trade: each one adds {amounts} a second to your income, more in later ages. | |
| 71 | You broke your alliance: your troops fight them at 70% until you make peace. | |
| 72 | They broke your alliance: their troops fight you at 70% until you make peace. | |

## What rival nations say (their mood, shown in the Nations panel)

| # | Current text | Your version |
|---|---|---|
| 73 | You will not last long. | |
| 74 | We would welcome peace. | |
| 75 | Steel answers steel. | |
| 76 | Friends stand together. | |
| 77 | We are watching your border. | |
| 78 | We remember what you did. | |
| 79 | We have no quarrel with you. | |

## What rival nations say when they declare war

| # | Current text | Your version |
|---|---|---|
| 80 | Your borders look thin. We will take what you cannot hold. | |
| 81 | Your army is small. That is a mistake. | |
| 82 | You took our land. We have not forgotten. | |
| 83 | You broke faith with us. Now you pay. | |
| 84 | Our borders press together. There is room for only one of us. | |
| 85 | We need your land more than you do. | |
| 86 | You are busy with another war. This is our chance. | |
| 87 | While your army is away, we strike. | |
| 88 | You grow too strong. We will stop you before it is too late. | |
| 89 | Only one of us can rule this land. | |
| 90 | The time for peace is over. | |

## News feed (top left)

| # | Current text | Your version |
|---|---|---|
| 91 | {nation} asks {nation} for peace: "Our armies are spent." | |
| 92 | {nation} joins the war to defend its ally {nation}. | |
| 93 | {nation} proposes an alliance to {nation} against {nation}. | |
| 94 | {nation} wants to trade with {nation} and offers an alliance. | |
| 95 | {nation} broke its alliance with {nation}. Its troops fight at 70% against them until they make peace. | |

## Big banners and pop-up messages

| # | Current text | Your version |
|---|---|---|
| 96 | New age (under the age name): Your army and towns transform. Choose a doctrine. | |
| 97 | TOTAL WAR: Incomes +50%. Every wall is weakened. | |
| 98 | LAST STAND: Walls crumble and cannot be repaired. Hold {x}% of the map to win. | |
| 99 | A squad can't get there, so it goes as near as it can. Build a harbour (P) to ship troops across water. | |

## Victory and defeat

| # | Current text | Your version |
|---|---|---|
| 100 | Every rival capital has fallen. | |
| 101 | The enemy surrendered. | |
| 102 | Domination: the map is yours. | |
| 103 | The field is yours. | |
| 104 | Time ran out; the stronger side won. | |
| 105 | Your army was destroyed. | |
| 106 | {winner} won. They held the map long enough. | |

## Tutorial

| # | Current text | Your version |
|---|---|---|
| 107 | Your soldiers: Click the flag above one of your squads to select it. | |
| 108 | Give an order: Right-click the land to march there. Squads fight anything hostile they meet on the way. | |
| 109 | The whole army: Press Q (or click the army count at the top) to select every squad at once. You will use it all the time. | |
| 110 | Claim land: Click {region} in the gold ring, then press Claim (or C). | |
| 111 | Land is income: Your flag goes up in a few seconds. Every region adds food, wood or gold to your income, shown at the top. Food feeds your army. | |
| 112 | Build a Barracks: Click {region} again and press Barracks (or B). Most regions hold one building (contested land holds two, bandit strongholds three); barracks train troops near the front. | |
| 113 | Raise an army: Recruit two squads: press 1 for {unit} and 3 for {unit}. Spears beat horses, horses beat archers, archers beat spears. | |
| 114 | Clear the bandits: Bandits hold {region}. When your new squads are out, press Q and right-click the camp. Camps pay loot when they fall. | |
| 115 | A new age: Press T or the {age} button at the top. Every soldier grows stronger and changes look, and you choose a doctrine. | |
| 116 | Take their capital: Kesh's capital is marked. Declare war, then send your army. Break the walls, then hold the town until the capture bar fills. Workshops (G) build siege units that wreck walls. | |
| 117 | Tutorial complete: You claimed land, built, recruited, cleared bandits, advanced an age and took a capital. That is the whole game; the rest is strategy. | |
| 118 | Not this time: Your capital fell. Try again: keep your army together and recruit counters to what you face. | |
| 119 | In a real match, rival nations expand, make alliances and declare war for their own reasons. Total War raises the stakes as time runs on. | |

## Outside the game

| # | Current text | Your version |
|---|---|---|
| 120 | Page description (shows in search results and link previews): Warbox: a war of nations fought in a toy box. Swords to tanks in fifteen minutes. | |
