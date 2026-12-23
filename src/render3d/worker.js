// Runs beside the game in its own thread and makes models and surfaces as they are asked for, so the game never waits.
import { buffersOf, cooked } from './recipes.js';

onmessage = e => { const { key, level } = e.data; let model = null, error = ''; try { model = cooked(key, level); } catch (x) { error = String(x && x.stack || x); } postMessage({ key, level, model, error }, model ? buffersOf(model) : []); };
