# Warbox

A pixel-art world sandbox and nation survival game that runs entirely in the browser. There is nothing to install and no build step.

## Play

Open `index.html` in a browser. It works straight from disk (double-click it) or from any static web host, such as GitHub Pages.

Saved games live in the browser that played them, tied to the address the game was opened from. To move a world to another browser or address, use **SAVE → EXPORT**, then **IMPORT FILE** in the new place.

## Code layout

`index.html` holds the page markup and loads the files below in this order. The order matters: each later script builds on, and in places wraps, what the earlier ones defined.

| File | What it does |
| --- | --- |
| `css/style.css` | Base look: layout, panels, pixel font, mobile layout |
| `js/game.js` | Core game: world generation, terrain, people, nations, buildings, ships, rendering and input |
| `css/controls.css`, `js/controls.js` | Key rebinding, settings and housing maintenance |
| `css/performance.css`, `js/performance.js` | Lower rendering cost |
| `css/stability.css`, `js/stability.js` | Keeps errors from freezing the game; recovers a lost canvas |
| `js/load-governor.js` | Adaptive load governor |
| `js/survival.js` | Title screen and Survival mode: founding, player nation, builder, saves, war, upgrades, flags, conquest and hover help |
| `js/game-over.js` | Game Over screen |
| `css/streamlined-ui.css`, `js/event-feed.js` | Streamlined HUD; event feed limited to your own nation |
| `css/tutorial.css`, `js/tutorial.js` | Welcome screen, interactive tutorial and the "next objectives" panel |

`docs/ROADMAP.md` holds the audit and the development plan. `CHANGELOG.md` lists what changed in each version.

## Single-file copy

To share the game as one HTML file, run:

```bash
node tools/build-single-file.mjs
```

This writes `dist/warbox.html` with every stylesheet and script inlined.
