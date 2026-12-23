// Chooses how the board is drawn: as photographed toys (WebGL 2), or flat as in earlier versions when the browser cannot,
// or when Classic is picked in Settings. Setting up the toy board is slow, so one is kept for as long as the page is open.
import { Renderer } from '../render/renderer.js';
import { ToyRenderer } from './toyrenderer.js';

let toy = null, broken = '', slow = false, losses = 0;
export const toyBoard = () => toy;
export const cannot = () => broken;           // why the toy board is not available, or ''
export const tooSlow = () => { slow = true; };   // the automatic setting stays with the flat board from here on
export function makeRenderer(canvas, graphics = 'auto') {
  const auto = graphics === 'auto'; let view = document.getElementById('view');
  if (toy && toy.lost) {   // the browser took the board's graphics away: start again on a clean canvas
    const fresh = view.cloneNode(false); view.replaceWith(fresh); view = fresh; toy = null; if (++losses > 3) broken = 'The browser keeps stopping the toy board.';
  }
  if (graphics !== 'classic' && !broken && view && !(auto && slow)) {
    try {
      if (!toy) toy = new ToyRenderer(canvas, view, auto);
      toy.begin(graphics); view.hidden = false; return toy;
    } catch (e) { toy = null; if (auto) slow = true; else broken = 'This browser cannot draw the toy board.'; console.warn(e.message); }
  }
  if (view) view.hidden = true; return new Renderer(canvas);
}
