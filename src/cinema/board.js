// The table the war was on: the title screen's own board, with the slab of clay sitting in the middle of it.
import { FILM_BOARD } from './cuts.js';

const SE = Math.sin(47 * Math.PI / 180), [OX, OY] = FILM_BOARD.at;
const covered = (x, y) => { const X = x - OX, Y = -y / SE - OY; return (X / 15.9) ** 2 + (Y / 8.9) ** 2 < 2 && Math.hypot((X / 16.2) ** 2, (Y / 9.2) ** 2) < 1.02 || (X > -10 && X < 13 && Y > 8 && Y < 16.6); };   // under the slab, or where the block town stands
export const origin = [OX, OY, 0.02];
// what the film draws of the board in a shot. The board does not move while the film runs, so it is gathered once a shot
export function boardOf(toy, state) {
  let last = null; const seen = (x, y) => !covered(x, y);
  return (shot, cut) => {
    if (last && !cut && last.fresh === toy.store.puts) return last;
    if (toy.terrVer !== state.terrVer) toy.lay(state); toy.townsOf(state); for (const t of toy.towns3) for (const o of t.items) o.t0 = -9;
    const near = toy.cam.zoom; toy.cam.zoom = 1; toy.gather(state, 1, {}, 0, seen); const [draws, cast] = toy.choose(shot.fine ?? 0.5); toy.cam.zoom = near;
    const B = toy.board; return (last = { fresh: toy.store.puts, draws: [...draws, ['KIT', B.rim]], cast: [...cast, B.rim], wool: toy.wool || [], land: B.land, wall: B.wall, sea: B.sea, common: { uField: [7, toy.field], uFieldBox: B.box, uDye: [8, toy.dye || toy.white], uDyeBox: [1 / toy.map.w, 1 / toy.map.h, toy.dye ? 1 : 0], uRug: toy.rug } });
  };
}
// ask for what the title screen will show of the board when the film is over, and say whether it is all there
export function askTitle(toy, state) {
  const c = toy.cam, w = toy.w / toy.ppt / 2 + 1.5, h = toy.h / toy.ppt / 2 + 2.4; if (toy.terrVer !== state.terrVer) toy.lay(state); toy.townsOf(state);
  toy.gather(state, 1, {}, 0, (x, y, r = 0) => Math.abs(x - c.x) < w + r && Math.abs(y - c.y) < h + r); toy.choose(toy.ppt * (toy.sharp || toy.dpr) / 40); return boardReady(toy);
}
// is everything the board shows in this shot made?
export const boardReady = toy => [...toy.piles.values()].every(p => !p.n || (toy.store.have.get(p.key) || [])[p.level]);
