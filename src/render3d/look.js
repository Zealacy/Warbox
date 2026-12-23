// Chooses how the board is drawn: as photographed toys (WebGL 2), or flat as in earlier versions when the browser cannot,
// or when Classic is picked in Settings. Setting up the toy board is slow, so one is kept for as long as the page is open.
import { Renderer } from '../render/renderer.js';
import { ToyRenderer } from './toyrenderer.js';

let toy = null, broken = '';
export const toyBoard = () => toy;
export const cannot = () => broken;           // why the toy board is not available, or ''
export function makeRenderer(canvas, graphics = 'auto') {
  const view = document.getElementById('view');
  if (graphics !== 'classic' && !broken && view) {
    try {
      if (!toy) toy = new ToyRenderer(canvas, view, 'high');
      toy.begin(graphics); view.hidden = false; return toy;
    } catch (e) { broken = e.message || 'WebGL 2 is missing'; console.warn(broken); }
  }
  if (view) view.hidden = true; return new Renderer(canvas);
}
