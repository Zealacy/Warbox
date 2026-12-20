# Warbox AI-slop audit, 20 December 2026

This is a check of Warbox against the things that currently make a game or site look like generic AI output. It isn't about hiding that AI helped build Warbox. It's about whether anything here looks templated, careless or mass-produced. This file is a working note: add it to `.gitignore` if you don't want it shipped.

**What was checked:** every screen a player sees (title, setup, settings, multiplayer, match HUD at 0:00 and 1:30, nations panel, doctrine dialog, pause menu), at desktop (1280×800) and phone (iPhone 13) sizes. Also the page title, meta description and favicon, the README and docs, the CSS, the source comments, and the two raster images in `docs/screenshots/`.

**What was left alone:** the title splash lines in `src/ui/splash.js` and the scribbled credit line are the owner's own writing. Licences and credits weren't touched.

## How the checklist was built

Fresh web searches on 20 December 2026, one angle at a time: website and UI tells, writing tells (including Wikipedia's "Signs of AI writing"), code tells, and game art and UI tells. The session's network refused direct page fetches (illos.dev, 925studios.co, no404.tr, wikipedia.org, forbes.com and tracysheen.com all failed DNS). So the checklist rests on the search engine's summaries of those pages rather than full reads. Tells that several independent sources named are weighted above one-off claims.

**Strength** is how much the tell makes a project look like AI output to an ordinary visitor or player. High means people notice it at a glance; Low means only designers or developers would.

### Visual and UI tells

| Tell | How it was checked here | Strength | Sources (2026) |
|---|---|---|---|
| Purple or indigo gradients, gradient text, neon glow, blurred coloured shadows | grep `gradient`, `blur`, `rgba` shadows in CSS; screenshots | High | illos.dev, 925studios.co, no404.tr, mowgli.ai, tremoloo.com |
| Inter or Geist everywhere | font stacks in CSS and `index.html` | Medium | fontlark.com, dev.to/polydraft, illos.dev |
| Centred hero with a pill badge, three identical icon cards, bento grid | screenshots | High | 925studios.co, theaspiringnerd.com, saasui.design |
| **Newer:** warm cream page + high-contrast serif + terracotta accent (near #D97757) | `:root` colours, fonts, screenshots | Medium, rising | dev.to/skillselion (Anthropic's frontend-design skill), deniz.in, solodesign.cc |
| **Newer:** near-black page with one acid-green or vermilion accent; broadsheet hairlines and zero radius | screenshots | Medium | same as above |
| **Newer:** hand-drawn "Excalidraw" doodle accents that don't keep one hand across images | screenshots, SVG art | Medium, new in 2026 | illos.dev, tim-schipper.nl |
| Small uppercase tracked labels above headings ("eyebrows") | grep `text-transform: uppercase`, `letter-spacing` | Medium | tim-schipper.nl, strictthemes.com, freeformsystems.ai |
| Middle-dot meta strings ("A · B · C") and "→" appended to links and buttons | grep `·`, `→` in UI strings | Medium | dev.to/skillselion, tim-schipper.nl |
| 3–4 px coloured left-border "accent stripe" cards | grep `border-left` | Medium | theaspiringnerd.com, illos.dev |
| Inconsistent radii, shadows and spacing (no shared scale) | list every `border-radius` and `box-shadow` | Low to medium | no404.tr, regards.design, mowgli.ai |
| Fade-and-slide-up on every section, hover-lift on every card, looping pulses | grep `@keyframes`, `transition`, `:hover` | Medium | 925studios.co, illos.dev |
| Emoji used as icons or bullets | grep for emoji ranges in source, README, docs | High | no404.tr, maxiality.com |
| Generic button labels ("Submit", "Get started"), bare empty states, placeholder text left in, dead `#` links | read UI strings; screenshots | Medium | no404.tr, vibe0.com.au, axonbuild.com |
| Missing keyboard focus styles; motion that ignores reduced-motion | grep `:focus`, `prefers-reduced-motion` | Low | no404.tr, regards.design |
| Default favicon or missing title and description | `index.html` | Medium | no404.tr, maxiality.com |

### Game-specific tells

| Tell | How it was checked here | Strength | Sources (2026) |
|---|---|---|---|
| Emoji or stock icon-font HUD icons | screenshots; `src/ui/icons.js` | High | aioapex.com, daily.dev |
| Neon outlines, glossy "polished RPG HUD" kits, gold-on-parchment with Cinzel capitals | screenshots, fonts | Medium | itch.io AI-generated UI tag listings, leonardo.ai examples |
| AI-art artifacts: mixed styles, lighting or outline weights between assets; too-perfect symmetry; garbled detail | look at every sprite and screenshot | High | indieforgames.com, aioapex.com, daily.dev |
| Players can now filter out disclosed AI games (itch.io) and read Steam's AI disclosures | (context, not a check) | n/a | itch.io, blog.promise.legal, zing.co.uk |

### Writing tells

| Tell | How it was checked here | Strength | Sources (2026) |
|---|---|---|---|
| "Not X, but Y" contrasts; groups of three; even sentence rhythm; tidy closing summaries | grep contrast patterns; read README and docs | Medium | Wikipedia "Signs of AI writing" (via techspot.com), forbes.com (21 May 2026), tracysheen.com |
| Inflated words: testament, pivotal, delve, tapestry, seamless, robust, leverage, multifaceted, elevate | grep across README, docs, UI strings | High | Wikipedia, searchenginejournal.com, thehumanizer.ai |
| **Newer (mid-2026):** quietly, steady, dependable, clearer, "this matters", "looking ahead", shift, signal, land | grep, then read each match | Medium | forbes.com (May 2026), tracysheen.com |
| Bold-colon lists ("**Feature:** text") and a "Features:" label over them | grep `**Word:**` | Medium | Wikipedia, sorank.com, structurawp.com |
| Emoji in headings and bullets | grep | High | Wikipedia, tomsguide.com |
| Em dashes (Wikipedia now files them under "historical indicators") | grep `—` | Low | Wikipedia (via techspot.com) |

### Code tells

| Tell | How it was checked here | Strength | Sources (2026) |
|---|---|---|---|
| Comments that narrate what the next line does, and "This file contains…" headers | grep comment openers (`// set`, `// loop`, `This file`) and read samples | Low to medium | dzone.com, entropicthoughts.com, dev.to/yuvrajangadsingh |
| Leftover `console.log`, TODOs, unused imports, generic names | grep | Low | dzone.com, blog.gopenai.com |

## Findings

Severity: **Obvious** means an ordinary player would likely notice it and write the game off. **Subtle** means designers or developers would notice. **Intentional?** means it matches a tell but looks like a deliberate choice.

**Obvious: none.** No gradients, glows, emoji, purple, Inter, pill badges, uppercase eyebrows, middle-dot strings, "→" buttons, accent-stripe cards or stock phrases were found. Buttons say what they do ("Start battle", "Quit to title"). Empty states are specific ("No saves yet", "0 wins from 0 matches. Rank 2 unlocks Highlands maps."). The favicon is a custom toy block, and the page description is specific. All game art is drawn in code in one toy style.

| # | Where | Tell | Severity | Fixed? |
|---|---|---|---|---|
| 1 | `README.md`, top image `docs/screenshots/battle.jpg` | The first thing a GitHub visitor sees is a 2.2 screenshot. It shows the old HUD, which has since been redesigned twice: an uppercase tracked "MEDIEVAL AGE" label, a middle-dot hint bar and Inter. The game has dropped all three, but the README still shows them. | Subtle | Yes: retaken from the current build |
| 2 | `README.md`, Multiplayer section | A "Features:" label over a bold-colon list (**Fair maps:**, **Dropped players:**, **Rematch:**) | Subtle | Yes: rewritten as plain sentences |
| 3 | `styles/game.css` | 17 different corner radii (4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 17, 18, 24 px and more). `docs/DESIGN.md` already sets a scale by piece (keys 6, small buttons 11, buttons 14, trays 18, big trays 24, tags round), but about half the rules ignored it. | Subtle | Yes: snapped to that scale through CSS variables |
| 4 | `src/sim/units.js:447` | The one em dash left in the project, in a code comment | Subtle (barely) | Yes |
| 5 | `styles/game.css` `--tray: #fffaf0` | Cream panels are part of the newer "cream + serif + terracotta" tell | Intentional? | Kept. Here it's warm white toy plastic with a 3 px ink rim, Titan One and Baloo 2, and sunshine-yellow and red accents. There's no serif or terracotta, so it doesn't read as that look. |
| 6 | Doctrine dialog cards | A small label with an icon above each card title ("Attack", "Defence", "Economy"), and a "Leads to X" line with an arrow icon | Intentional? | Kept. The label shows which slot the card fills and, for a follow-up, which doctrine it follows. The arrow line tells you what the next age will offer. Both carry information; neither is decoration. |
| 7 | `README.md`, How to play | Bold lead-ins on rule paragraphs (**Counters:**, **Buildings:**, **Crossing water:**, **Maps:**, **Winning:**) and on the three ways to play | Intentional? | Kept. They work as a rules glossary you scan for a topic, the way a board-game manual does. |
| 8 | Button and map-card hover lift; splash line bob | Hover-lift and looping motion | Intentional? | Kept. The lift is the toy press that every piece shares. The bob is the owner's splash line. Both stop under reduced motion. |
| 9 | `docs/screenshots/before-after.jpg` | Shows the 2.x look from early December | n/a | Kept. It's a historical side-by-side of the rebuild and is described that way in the README. |
| 10 | `CHANGELOG.md` | 146 of its 226 bullets open with a bold sentence ("- **Warlords pick their fights.** They fight…"). That's the bold lead-in list pattern, used throughout. | Subtle | Not yet: rewriting the whole changelog's voice is the owner's call. The 2.10.2 entry is written as plain paragraphs. |

**Code and comments:** the comments explain why, not what. There are no "This file contains" headers, no `console.log` or TODOs, and the names come from the game (squad, region, doctrine, harbour). Nothing to change.

**Raster art:** the only raster files are the two screenshots above. All troops, buildings, terrain, icons and the logo are drawn in code in one toy-figure style with one ink outline weight, and they look consistent in every screenshot. No art needs a human redraw.

## Verification

- Re-ran the checks after the fixes. No `border-radius` in the CSS uses a raw pixel value any more. They use the six scale variables, one nested value (`calc(var(--r) - 5px)` for the map picture inside its card), `30%` for colour swatches and `50%` for round dots. The README has no "Features:" list. There are no em dashes left in the source, README, docs or changelog.
- `npm test`: all 29 checks pass. `npm run build` writes `dist/Warbox.html` (604 KB).
- The same ten screens were screenshotted again at 1280×800 and on an iPhone 13, then compared pixel by pixel with the earlier shots. In-match screens differ only in corners (nations-panel chips, the age card, the pause menu's keys), by a pixel or two. Menu screens differ only where the live map behind them moved. There were no console errors at either size.
- Shipped as Warbox 2.10.2 (a small update under the project's versioning rules), with entries in `CHANGELOG.md` and `docs/PROGRESS.md`. The tell table in `docs/DESIGN.md` gained rows for the radius scale, sketch doodles, bold lead-in lists and out-of-date screenshots.

## Left for a person

- **Changelog voice (item 10):** either leave the old entries and write new ones as plain paragraphs, as 2.10.2 does, or rewrite all past entries the same way.
- Items 5–8 are kept as deliberate choices. Change them only if you disagree with the reasons above.
- Nothing needs a redraw.

---

# Second pass, 20 December 2026 (after 2.11)

A fresh run of the audit after 2.11 shipped. This pass checked every tell again, and added one the owner asked to be checked on every run: **over-explained options**. That means a description, subtitle or tooltip on every menu item, button or setting, often one that only restates the label.

## New research

Searches on 20 December 2026 for UI, writing, code and game tells. Page fetches failed again (tim-schipper.nl, paralect.com, paperpilot.dev, wikipedia.org and fastcompany.com all failed DNS behind this session's network allowlist), so these rows rest on search summaries.

| Tell | How it was checked here | Strength | Sources (2026) |
|---|---|---|---|
| **Always check:** over-explained options; every control explained at the same length, tooltips that restate the label | read every label, tooltip and printed note together, in code and on screen | High | the owner's own feedback |
| Things in a game come with overly long explanations of what mechanics do | read dialogs, panels and tooltips on screen | High | paperpilot.dev "Recognizing Vibe Coded Games" (via search), echoed by axonbuild.com |
| Emoji in place of icons; neon glows and outlines on UI; a modal on first launch; "first click" achievements; grandiose upgrade names; nested rounded boxes | grep emoji ranges; screenshots; launch flow | Medium | paperpilot.dev, obviouslydesignedbyai.com, medium.com/@marciacripps |
| Windows and panels that don't match each other or break | screenshots of every panel at two sizes | Medium | itch.io player comments, notebookcheck.net on World of ClaudeCraft |
| Uppercase eyebrows, pill badges, one radius and shadow everywhere, cream + serif + terracotta, purple gradients | screenshots, CSS | Medium | ralabs.org, 925studios.co, tremoloo.com, paralect.com |
| Writing: em dashes now a "historical" sign; newer tics "genuinely", "what (actually) matters", "quietly", "steady", "multifaceted"; "X rather than Y" corrective framing; "it's not X, it's Y" | grep README, docs, changelog, UI strings | Medium | Wikipedia "Signs of AI writing" (via tiero.co.uk, mattpaige68.substack.com), fastcompany.com (Sept 2026), towardsdatascience.com |
| Code: locally tidy but globally incoherent; uniform docstrings | read samples | Low | dev.to/yuvrajangadsingh, dzone.com |

## Findings

No emoji, glows, gradients, first-launch popup or achievements were found, and the panels match each other at both sizes. The findings are almost all one tell: saying things twice, or explaining what a label already says.

| # | Where | Tell | Severity | Fixed? |
|---|---|---|---|---|
| 11 | Army panel (`src/ui/hud.js`) | Prints "Right-click the map to attack-move there. Ctrl+right-click marches without stopping to fight." directly above the hint strip, which says the same thing | Obvious | Yes. The line is hidden when the hint strip is on screen and still shows on phones, where the strip is hidden. |
| 12 | Doctrine dialog | "What changed:" repeats the age card's list as six long paragraphs full of exact numbers; the lead line "One for attack, one for defence, one for the economy" restates the labels on the three cards | Obvious | Yes. Each change is one short line ("Troops and walls 25% stronger") with the exact numbers on hover; the lead is cut to what you can't see on the cards: you keep the doctrine and it decides the next age's offer. |
| 13 | Top-bar buttons, army and tutorial controls, colour swatches, age-card toggle | Tooltips that restate their label: "Pause or resume the game", "Music and sound on or off", "Pause menu: save, load, settings, quit", "See every nation, its mood towards you…", "Select every squad you own", "Deselect", "Back to the title screen", "Play as Crimson", "Show what it brings" | Obvious | Yes. These show only their name and key ("Pause (Space)"). Hold keeps one line, "They still fight anything that comes close", because that isn't obvious. The age-card toggle has no tooltip. Icon-only buttons gained screen-reader labels. |
| 14 | New game screen | "More options" carries a subtitle listing what's inside; tips that add nothing: Normal "A fair fight.", Easy "Good for learning.", Small "Quick and close.", Large "Room for a world war." | Obvious | Yes. Subtitle and the four filler tips removed. Easy and Hard keep one line each because difficulty has a real effect; the map sizes keep their region and nation counts. |
| 15 | Title screen | The rank card's tooltip runs three sentences, most of which the card already says, and it is out of date since 2.11 (it says ranks unlock only maps). The disabled Load game button says "No saves yet" and then explains autosave on hover. | Subtle | Yes. Rank: "Every match earns rank, a win more. Unlocks never make an army stronger." Load game: the hover text is gone; "No saves yet" stays. |
| 16 | Squad tooltips (`ROLES` blurbs in `src/config.js`) | Each blurb says what the squad beats and loses to, then "Strong against…; weak against…" says it again ("Shreds infantry, dies to charges. Strong against Line; weak against Shock.") | Subtle | Yes. Blurbs now say only what the counters line doesn't: "Fast and heavy.", "Long range and splash damage. Needs a Workshop." |
| 17 | Resource tooltips | Three sentences each, with "and allies send some" on all three even though a line about ally trade is added when you have allies; food says the same thing three ways | Subtle | Yes. One line each ("Every soldier eats. If food runs out, your army starves. From farmland, farms and harbours."); the ally line appears only when you have allies. |
| 18 | Region tooltips | The region-type tooltip explains town growth, which the town-level tooltip next to it also explains. Claim and Develop add flavour and repeat it ("Your builders raise your flag over the village", "Towns also grow by themselves in peace time") | Subtle | Yes. The type tooltip is just the resource name; the town-level tooltip carries growth and the level-4 note; Claim says how long it takes; Develop says what you get now. The rival-town note drops "Walls must fall", which the walls bar already explains. |
| 19 | Multiplayer screen | An intro paragraph that reads like a pitch ("1v1 or 2v2 on mirrored, fair maps…") above buttons that already say Create 1v1 room, Create 2v2 room and Join room | Subtle | Yes. "Maps are mirrored, so both sides start even. Matches take 10 to 15 minutes." Only the two facts the buttons don't give. |
| 20 | `CHANGELOG.md`, 2.11 entry | "with their personality as a leaning rather than a fixed path": the "X rather than Y" framing now listed as a tell | Subtle | Yes. "Their personality still decides which kind they lean towards." |
| 21 | Bottom hint strip | Always shows basic controls ("Drag to move the map") on desktop, even for experienced players | Intentional? | Kept. It changes with what you have selected and is the only place desktop players see the shortcuts mid-match; it hides on phones. |
| 22 | Age card list, doctrine cards, Total War, alliance and betrayal tooltips, building and doctrine tooltips | Explanations | Intentional? | Kept. They explain real consequences or numbers you can't see anywhere else, in one short line with detail on hover, which is the pattern the fixes above move towards. |

## Verification (second pass)

- `npm test`: all 30 checks pass. `npm run build`: dist/Warbox.html builds (612 KB).
- The same 14 screens were screenshotted again at desktop (1280×800) and phone (iPhone 13) sizes, with no console errors. The doctrine dialog now fits on one desktop screen, where before it scrolled past six paragraphs. The desktop army panel no longer repeats the hint strip, and the phone panel still shows its one line. Tooltips that lost their sentence show the name and key alone ("Pause (Space)").
- A text search of the changed files for the writing tells in the checklist ("rather than", "genuinely", "actually", "quietly", "steady") finds nothing new. "Steady" left the Line squad's blurb.
- Released as 2.11.1.

What's left: nothing from this pass needs a person to redraw or replace. The splash lines and the scribbled credit line are the owner's own writing and were not touched. Items 21 and 22 were kept on purpose; say if you'd like the hint strip to hide after the first few matches.

You can add this file to `.gitignore` if you don't want it shipped with the game.
