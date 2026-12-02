# Changelog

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
