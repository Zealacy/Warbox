// Sharing a custom map as a link, a file or a text code, and bringing one in. The whole map is in the code, so nothing
// is stored anywhere else, and a map from someone else is only used after sim/mapcode.js has checked all of it.
import { MapError } from '../sim/mapcode.js';
import { listMaps, addMap, sizeLabel, mapLink, mapFile, takeMap, takeFile } from '../client/maps.js';
import { mapThumb } from '../render/thumb.js';
import { esc } from './screens.js';

export const problem = e => e instanceof MapError ? e.message : 'This map could not be read.';

async function copy(field) {
  field.focus(); field.select();
  try { await navigator.clipboard.writeText(field.value); return true; } catch (e) { try { return document.execCommand('copy'); } catch (e2) { return false; } }
}

export function openShare(app, m, code, back) {
  const link = mapLink(code, location), copier = (id, value, label) => `<div class="copy"><input class="inp" id="${id}" readonly value="${esc(value)}" aria-label="${label}"><button class="btn" data-m="copy" data-of="${id}">Copy</button></div>`;
  app.screens.panel(`<div class="card setup share"><h2>Share map</h2>
    ${card(m, code)}
    <div class="sub">Link</div>${link ? copier('mapLink', link, 'Link') : '<p class="lead">This map is too big for a link. Send the file.</p>'}
    <div class="sub">File</div><button class="btn ${link ? '' : 'gold'}" data-m="file">Save file</button>
    <div class="sub">Text code</div>${copier('mapText', code, 'Text code')}
    <div class="row end"><button class="btn" data-m="back">Back</button></div></div>`, async (d, b) => {
    if (d.m === 'back') back();
    else if (d.m === 'copy') { const ok = await copy(document.getElementById(d.of)); b.textContent = ok ? 'Copied' : matchMedia('(pointer: coarse)').matches ? 'Hold to copy' : 'Press Ctrl+C'; setTimeout(() => { b.textContent = 'Copy'; }, 1800); }
    else if (d.m === 'file') {
      const { name, text } = mapFile(m, code), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = name;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    }
  });
}
const card = (m, code) => `<div class="mymap"><img class="thumb" alt="" src="${mapThumb(m, code)}"><div><b>${esc(m.name)}</b><small>${esc(sizeLabel(m))}</small>${m.intro ? `<p>${esc(m.intro)}</p>` : ''}</div></div>`;

// Paste a link or code, or pick a file. `text` is what a link brought along, `why` a reason the last try failed.
export function openImport(app, text = '', why = '') {
  if (text && !why) { try { found(app, takeMap(text)); return; } catch (e) { why = problem(e); } }
  app.screens.panel(`<div class="card setup share"><h2>Import map</h2>
    <div class="sub">Link or text code</div><textarea class="inp" id="mapPaste" rows="5" spellcheck="false" aria-label="Link or text code">${esc(text.slice(0, 20000))}</textarea>
    ${why ? `<p class="why" role="alert">${esc(why)}</p>` : ''}
    <div class="row"><button class="btn gold" data-m="read">Import</button><label class="btn file">Choose file<input type="file" id="mapPick" accept=".txt,text/plain" hidden></label></div>
    <div class="row end"><button class="btn" data-m="back">Back</button></div></div>`, d => {
    if (d.m === 'back') { app.go('maps'); return; }
    const v = app.screens.root.querySelector('#mapPaste').value; openImport(app, v, v.trim() ? '' : 'Paste a link or a text code first.');
  });
  app.screens.root.querySelector('#mapPick').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { found(app, await takeFile(f)); } catch (err) { openImport(app, '', problem(err)); } };
}

// A map that passed every check, before it is added.
function found(app, { m, code }) {
  const have = listMaps().some(e => e.code === code);
  app.screens.panel(`<div class="card setup share"><h2>${have ? 'You have this map' : 'Add this map?'}</h2>${card(m, code)}
    <div class="row end"><button class="btn" data-m="back">${have ? 'Back' : 'Not now'}</button>${have ? '' : '<button class="btn gold big" data-m="add">Add map</button>'}</div></div>`, d => {
    if (d.m === 'add') { const { why } = addMap(m); if (why) alert(why); }
    app.go('maps');
  });
}
