// The player's own maps, kept in this browser: one map code each (sim/mapcode.js), and a list of which there are.
import { encodeMap, decodeMap } from '../sim/mapcode.js';
import { mapProblems } from '../sim/mapcheck.js';

const LIST = 'warbox2-maps', KEY = id => 'warbox2-map-' + id;
const FULL = 'Your browser refused to store the map. Its storage is full or turned off.';
const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };

// [{ id, at (last change, ms) }], newest first
function index() {
  try { const l = JSON.parse(get(LIST)); if (Array.isArray(l)) return l.filter(e => e && typeof e.id === 'string' && /^\w{1,20}$/.test(e.id)).map(e => ({ id: e.id, at: +e.at || 0 })); } catch (e) { /* start afresh */ }
  return [];
}

// Every map: { id, at, code, m }, or { id, at, broken: why } for one that cannot be read any more.
export function listMaps() {
  return index().sort((a, b) => b.at - a.at).map(e => { try { const code = get(KEY(e.id)); return { ...e, code, m: decodeMap(code || '') }; } catch (err) { return { ...e, broken: err.message }; } });
}
export function loadMap(id) { const code = get(KEY(id)); return { id, code, m: decodeMap(code || '') }; }
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// How many problems stop a map from being played. Remembered by code, as the lists ask for it every time they are drawn.
const checked = new Map();
export function badMap(code) {
  if (!checked.has(code)) checked.set(code, mapProblems(decodeMap(code)).filter(p => p.bad).length);
  return checked.get(code);
}

// Stores a map. Returns the reason when it could not, or ''.
export function storeMap(id, m) {
  let code; try { code = encodeMap(m); } catch (e) { return e.message; }
  if (!set(KEY(id), code)) return FULL;
  const list = index().filter(e => e.id !== id); list.push({ id, at: Date.now() });
  return set(LIST, JSON.stringify(list)) ? '' : FULL;
}
export function removeMap(id) {
  set(LIST, JSON.stringify(index().filter(e => e.id !== id)));
  try { localStorage.removeItem(KEY(id)); } catch (e) { /* nothing to remove */ }
}
// Adds a map under a new id: { id, why }.
export function addMap(m) { const id = newId(); return { id, why: storeMap(id, m) }; }
export function duplicateMap(id) {
  const { m } = loadMap(id), base = m.name.replace(/ \d+$/, ''), names = new Set(listMaps().map(e => e.m && e.m.name));
  let k = 2; while (names.has(`${base} ${k}`)) k++;
  return addMap({ ...m, name: Array.from(base).slice(0, 27).join('').trim() + ' ' + k });
}
