// The player's own maps, kept in this browser: one map code each (sim/mapcode.js), and a list of which there are.
import { encodeMap, decodeMap, findCode, MapError } from '../sim/mapcode.js';
import { MAP_SIZES } from '../config.js';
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
export const sizeLabel = m => `${MAP_SIZES[m.size].label}, ${m.nations.length} nations`;

// ------------------------------------------------------------ sharing
// Chats and mail cut longer links short, so a bigger map goes as a file.
export const LINK_LIMIT = 2000, FILE_LIMIT = 64 * 1024;
const SITE = 'https://zealacy.github.io/Warbox/';   // for the single-file game, whose own address means nothing to anyone else
export function mapLink(code, at) {
  const link = (/^https?:$/.test(at.protocol) ? at.origin + at.pathname : SITE) + '#map=' + code;
  return link.length <= LINK_LIMIT ? link : '';
}
export const mapFile = (m, code) => ({ name: `${m.name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'map'}.warbox.txt`, text: code + '\n' });
// The map in a pasted link, message or code: { m, code }, or a MapError that says what is wrong with it.
export function takeMap(text) {
  const code = findCode(text); if (!code) throw new MapError('There is no Warbox map in this.');
  return { m: decodeMap(code), code };
}
// The size is checked before anything is read.
export async function takeFile(file) {
  if (file.size > FILE_LIMIT) throw new MapError('This file is too big to be a Warbox map.');
  return takeMap(await file.text());
}
