// Save slots in localStorage (autosave + 5 slots), plus export/import as a file.
// A save holds only the simulation state; the map is regenerated from its seed.
import { serialize, deserialize } from '../sim/state.js';
import { AGES, TICK_RATE } from '../config.js';
import { fmtTime } from '../core/util.js';

const PREFIX = 'warbox2-save-';
export const SLOTS = ['auto', 'slot1', 'slot2', 'slot3', 'slot4', 'slot5'];

function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function safeSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }

export function metaOf(state, me) {
  const N = state.nations[me];
  return { nation: N ? N.name : '?', age: N ? AGES[N.age].name : '', time: fmtTime(state.tick, TICK_RATE), regions: state.regions.filter(r => r.owner === me).length,
    rivals: state.nations.filter(n => n.id > 0 && n.id !== me && n.alive).length, saved: new Date().toISOString(), me, settings: state.settings, size: state.mapOpts.size, type: state.mapOpts.type, map: state.mapOpts.custom ? state.map.name : '' };
}

export function saveTo(slot, state, me) {
  const data = { v: 2, meta: metaOf(state, me), state: serialize(state) };
  return safeSet(PREFIX + slot, JSON.stringify(data)) ? null : 'Your browser refused to store the save (storage full or disabled).';
}
export function listSaves() {
  return SLOTS.map(slot => {
    const raw = safeGet(PREFIX + slot); if (!raw) return { slot, empty: true };
    try { const d = JSON.parse(raw); return { slot, meta: d.meta }; } catch (e) { return { slot, broken: true }; }
  });
}
export function loadFrom(slot) {
  const raw = safeGet(PREFIX + slot); if (!raw) throw new Error('That slot is empty.');
  const d = JSON.parse(raw);
  return { state: deserialize(d.state), me: d.meta.me };
}
export function deleteSave(slot) { try { localStorage.removeItem(PREFIX + slot); } catch (e) { /* ignore */ } }
export function exportSave(slot) {
  const raw = safeGet(PREFIX + slot); if (!raw) return;
  const blob = new Blob([raw], { type: 'application/json' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `warbox-${slot}-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
export async function importSave(file, slot = 'slot5') {
  const text = await file.text();
  const d = JSON.parse(text);
  if (!d || d.v !== 2 || !d.state) throw new Error('This is not a Warbox 2 save file.');
  deserialize(d.state); // validates
  if (!safeSet(PREFIX + slot, text)) throw new Error('Your browser refused to store the save.');
  return slot;
}
