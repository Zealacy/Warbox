# Warbox AI-slop audit, 21 December 2026 (third pass, after 2.14)

A check of Warbox 2.14 against the things that currently make a game look like generic AI output. It isn't about hiding that AI helped build Warbox. The first two passes are in `ai-slop-audit-2026-12-20.md`; this one looks hardest at what was added since: attack alerts and the end-screen chart (2.12), the Huge map (2.13) and online multiplayer (2.14). You can add this file to `.gitignore` if you don't want it shipped.

**Checked:** title, New game (with and without More options), settings, multiplayer, room (empty, guest, ready, copied), match at 0:01, 1:30 and 6:00, Nations, doctrine dialog, pause, end screen, tutorial text, every tooltip, status, error and message-list line, the README, the 2.12 to 2.14 changelog entries, `docs/DESIGN.md`, and the comments in the new network code. Screens were looked at in Chromium at 1280×800 and as an iPhone 13; the match's top bar also at eight widths from 768 to 1280 px.

**Left alone:** the splash lines and the scribbled credit line (the owner's writing), credits, licences, and how the project describes its own making.

## Research

Fresh searches on 21 December 2026. The session's network blocks most article sites, so apart from two sources read in full (the pixelslop pattern catalogue, from its npm package, and the ux-skill ban list on GitHub), these rest on search summaries. Nothing here is filled in from memory.

| Tell | How it was checked here | Strength | Source |
|---|---|---|---|
| **Always check:** over-explained options, tooltips that restate the label | read every label, tooltip and lead together | High | the owner's own feedback |
| Redundant information: the same thing said twice in a row | read each screen, and what happens at the same moment (banner, message list, clock) | Medium | pixelslop 0.3.8, pattern 19 |
| Docs that promise what the code doesn't do | check README claims against the code | Medium | alm0stsurely.github.io (7 March 2026), hackernoon.com |
| Panels that break or don't match | screenshots and measured widths | Medium | carried over from the second pass (itch.io comments, notebookcheck.net) |
| All buttons the same weight; nested cards; icons above headings; one-sided accent borders | screenshots, CSS | Medium | pixelslop 0.3.8, patterns 9, 15, 18, 20 |
| Purple-to-blue gradients, Inter, three equal cards, glow, glassmorphism, emoji as icons, mixed icon styles, 1 px borders with 40 px shadow blur | grep and screenshots | High | ux-skill ban list; 925studios.co; Hacker News item 49290499 |
| **Newer in writing:** "this matters", "why X matters", "looking ahead", "dependable" (Graphite's phrase study) | grep | Medium | gizmodo.com, inc.com, theaiinsider.tech (October 2026) |
| **Newer in writing:** "Here's the twist", "The punchline is"; tidy closing summaries | grep; read endings | Medium | prsa.org (April 2026) and search summaries |
| Comments are no longer a tell in code; the same problem solved several ways in one repository is | read the new network code | Low | dev.to/yuvrajangadsingh, arXiv 2603.27130 |

## Findings

No gradients, glow, emoji, Inter, accent stripes or stock phrases turned up, and the new screens use the same pieces as the old ones.

| # | Where | Tell | Severity | Done |
|---|---|---|---|---|
| 23 | Multiplayer room | A paragraph over the players: "Share the code. Slots 1 and 3 fight slots 2 and 4. Empty slots can be filled with AI." The Copy and Add AI buttons and the team names say all of it, and the slots have no numbers on screen | Obvious | Only the map's name is left |
| 24 | Multiplayer room | An AI's row read "AI Normal AI Ready" | Obvious | "Normal AI" |
| 25 | Match top bar, 901 to about 1240 px wide (small laptops, tablets) | The age button stuck out of its card and the clock wrapped onto three lines; from 701 to 900 px the clock and buttons floated over the middle of the map | Obvious | Fits at every width measured, including with five-figure stocks and the Total War clock |
| 26 | Bottom hint strip | Ran under the minimap at 1280 px, and cut a hint off mid-word on narrower screens | Obvious | Stops short of the minimap; hints that don't fit are hidden whole |
| 27 | Copy button in a room | Said "Code copied." even when the browser refused | Obvious | Says "Your browser blocked copying." when it fails, including on plain http addresses, where browsers offer no clipboard |
| 28 | Room code messages, README, 2.14 changelog | "Room codes have four letters", but codes use numbers too (one test room was S75E) | Subtle | Reworded |
| 29 | README, How it is hosted | "Opening the multiplayer screen counts as use" of the free Supabase project. The database is read only when you create or join a room | Subtle | Corrected |
| 30 | Room, Ready button | Its opposite was labelled "Not ready", the same words as the status next to your name | Subtle | "Unready" |
| 31 | Locked map sizes and toy-box looks | Marked with the close cross, which looks like a button to remove them | Subtle | A padlock |
| 32 | Hints, Settings, unlock names | A squad's marker was a "flag" in the tutorial, README and phone hints, and a "banner" elsewhere | Subtle | "Flag" everywhere |
| 33 | Total War and Last Stand | The message list repeated the announcement in capitals, ending "Finish it!"; the clock's tooltip added "Matches always reach a finish." | Subtle | "Total War has begun."; the tooltip keeps only the effect |
| 34 | New age announcement; army and Export tooltips | "New powers for your nation." before "Choose a doctrine."; "Food income already pays for them."; "Download this save as a file." | Subtle | Cut |
| 35 | Tutorial | The end listed everything you had just done and closed on "That is the whole game; the rest is strategy.", then "Total War raises the stakes"; the Barracks step had an aside about regions the player hasn't met | Subtle | The end says what a full match adds; the aside is gone |
| 36 | README screenshot | Showed the old hint strip | Subtle | Retaken |
| 37 | End screen | Four stat boxes in a row resembles the "hero metrics" pattern | Intentional? | Kept: it is what players look for after a match, and the chart leads |
| 38 | Splash line "Does multiplayer work? I don't know" | Out of date since 2.14 | The owner's call | Not touched |
| 39 | `CHANGELOG.md`, 2.10.1 and older | Lists that open with a bold sentence (item 10 in the first pass) | The owner's call | Not touched; entries since 2.10.2 are plain paragraphs |

**Code:** the new network files have comments that give reasons, no leftover logging, and one implementation of the room shared by the server and the browser. Nothing to change.

**Art:** no image needs a person to redraw it.

## Verification

- `npm test`: all 34 checks pass. `npm run build`: `dist/Warbox.html`, 673 KB.
- The same screens were taken again at 1280×800 and on an iPhone 13 with no console errors, with the rooms running live on Supabase.
- Top bar measured at 768, 820, 1023, 1024, 1120, 1121, 1279 and 1280 px, each at the start, with stocks over 10,000, and in Total War: every card stays inside the screen with at least 7 px between them.
- Copy tested with the clipboard allowed (the code arrives), refused and missing (the message says so).
- Released as 2.14.1, a small update.
