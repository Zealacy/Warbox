/* Warbox extension bundle: controls, settings and housing maintenance */

(function(){
 const defaults={pan:'p',settings:'g',nations:'n',controls:'c',tab:'t',pause:' ',ores:'o'};
 let binds={...defaults};
 try{const saved=JSON.parse(localStorage.getItem('warbox-keybinds-v1')||'{}');for(const k of Object.keys(defaults))if(typeof saved[k]==='string'&&saved[k].length===1)binds[k]=saved[k].toLowerCase();if(binds.settings==='f')binds.settings='g';try{localStorage.setItem('warbox-keybinds-v1',JSON.stringify(binds))}catch(e){}}catch(e){}
 const names={pan:'Pan / select tool',settings:'Open / close Settings',nations:'Open / close Nations panel',controls:'Open / close Controls',tab:'Next tool tab',pause:'Pause / play',ores:'Show / hide ores'};
 const overlay=document.getElementById('controlsOverlay');
 const rows=document.getElementById('keybindRows');
 const btn=document.createElement('button');btn.id='controlsBtn';btn.textContent=' CONTROLS';btn.title='Customize keyboard controls';document.getElementById('top').appendChild(btn);
 let listening=null,previousTool='human';
 function label(k){return k===' '?'SPACE':k.toUpperCase()}
 function render(){
  rows.innerHTML=Object.keys(defaults).map(k=>`<div class="keyrow"><span>${names[k]}</span><button data-bind="${k}">${label(binds[k])}</button></div>`).join('');
 }
 function save(){try{localStorage.setItem('warbox-keybinds-v1',JSON.stringify(binds))}catch(e){}render()}
 function open(){overlay.classList.add('show');overlay.setAttribute('aria-hidden','false');btn.classList.add('on');render()}
 function close(){listening=null;overlay.classList.remove('show');overlay.setAttribute('aria-hidden','true');btn.classList.remove('on')}
 btn.addEventListener('click',()=>overlay.classList.contains('show')?close():open());
 document.getElementById('closeControls').onclick=close;
 overlay.addEventListener('click',e=>{if(e.target===overlay)close()});
 rows.addEventListener('click',e=>{const b=e.target.closest('[data-bind]');if(!b)return;listening=b.dataset.bind;b.textContent='PRESS A KEY…';b.classList.add('listening')});
 document.getElementById('resetBinds').onclick=()=>{binds={...defaults};save()};
 function editableTarget(t){return t&&(/TEXTAREA|SELECT/.test(t.tagName)||(t.tagName==='INPUT'&&!/range|checkbox|button/.test(t.type))||t.isContentEditable)}
 function togglePan(){
  if(typeof setTool!=='function')return;
  if(tool==='pan'){setTool(previousTool||'human')}
  else{previousTool=tool;setTool('pan')}
 }
 function toggleSettings(){
  const isOpen=document.getElementById('more').classList.contains('show');
  showTab(isOpen?'races':'more');
 }
 function toggleNations(){showTab('nations')}
 const $$=id=>document.getElementById(id);
 function nudge(id,d){const s=$$(id);if(!s)return;s.value=Math.max(+s.min,Math.min(+s.max,+s.value+d));s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))}
 function click(id){const b=$$(id);if(b)b.click()}
 function nextTab(){const order=['races','war','more'];const on=document.querySelector('#tabs [data-tab].on:not([data-tab=nations]):not([data-tab=build])');const i=order.indexOf(on?on.dataset.tab:'races');showTab(order[(i+1)%order.length])}
 const acts={pan:togglePan,settings:toggleSettings,nations:toggleNations,controls:()=>btn.click(),tab:nextTab,pause:()=>click('pl'),ores:()=>click('ores')};
 window.addEventListener('keydown',e=>{
  if(listening){
   if(e.key==='Escape'){listening=null;render();return}
   if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
    const key=e.key.toLowerCase();
    if(!Object.values(binds).includes(key)||binds[listening]===key){binds[listening]=key;listening=null;save()}
    else{const b=rows.querySelector(`[data-bind="${listening}"]`);if(b)b.textContent='KEY IN USE'}
   }
   e.preventDefault();e.stopImmediatePropagation();return;
  }
  if(e.key==='Escape'&&overlay.classList.contains('show')){close();e.stopImmediatePropagation();return}
  if(editableTarget(e.target)||e.ctrlKey||e.metaKey||e.altKey||e.repeat||overlay.classList.contains('show'))return;
  if(typeof mxPoss!=='undefined'&&mxPoss)return;
  const k=e.key.toLowerCase();
  if(/^[1-9]$/.test(k)){const tb=[...document.querySelectorAll('#tb [data-t]')][+k-1];if(tb){e.preventDefault();tb.click()}return}
  const act=Object.keys(binds).find(n=>binds[n]===k);
  if(act&&acts[act]){e.preventDefault();const a=document.activeElement;if(a&&a.tagName==='BUTTON')a.blur();acts[act]()}
 },true);
 render();
})();


/* v36 perf: housing cache must refresh after enforceHousing */(function(){const _eh=enforceHousing;enforceHousing=function(n){const r=_eh.apply(this,arguments);_occDay=-1;return r}})();


/* v32: settings regrouped into side-by-side columns */
(function(){
 const more=document.getElementById('more');if(!more)return;
 const node=id=>{const e=document.getElementById(id);if(!e)return null;return e.tagName==='BUTTON'&&e.parentElement===more||e.tagName==='BUTTON'&&e.id==='controlsBtn'?e:(e.closest('label')||e)};
 const groups=[
  ['Map',['ores']],
  ['Controls',['controlsBtn']]
 ];
 const used=new Set();
 const hold=document.createElement('div');hold.id='wbSandboxHold';hold.hidden=true;document.body.appendChild(hold);
 ['br','fast','worldSize','mapType','nw','blankBtn','wxSel','windSel','windDir','geneLaw','subList','wa','pa'].forEach(id=>{const n=node(id);if(n&&!used.has(n)){used.add(n);hold.appendChild(n)}});
 groups.forEach(([title,ids])=>{
  const sec=document.createElement('div');sec.className='sg';
  const h=document.createElement('h4');h.textContent=title;sec.appendChild(h);
  ids.forEach(id=>{const n=node(id);if(n&&!used.has(n)){used.add(n);sec.appendChild(n)}});
  if(title==='Controls'){const t=document.createElement('div');t.className='hint';t.innerHTML='B build · W war · F flag<br>N nations · Esc menu · Space pause<br>CONTROLS lists every key';sec.appendChild(t)}
  if(sec.children.length>1)more.appendChild(sec);
 });
 const rest=[...more.children].filter(c=>!c.classList.contains('sg'));
 if(rest.length){const sec=document.createElement('div');sec.className='sg';sec.innerHTML='<h4>More</h4>';rest.forEach(r=>sec.appendChild(r));more.appendChild(sec)}
})();

// v46: separate small info tabs for each resource and vehicle type
{const RT=[['food','','Food'],['wood','','Wood'],['stone','','Stone'],['iron','','Iron'],['gold','','Gold'],['coal','','Coal'],['copper','','Copper'],['silver','','Silver'],['oil','','Oil'],['uranium','','Uranium'],['ammo','','Ammo'],['vehicles','','Vehicles'],['planes','','Planes'],['ships','','Ships']];let rtSel='food';
const RTHIDE=/^(Food|Wood \/ Stone|Iron \/ Gold|Coal \/ Copper|Silver \/ Oil|Uranium|Vehicles \/ Planes \/ Ships|People aboard ships)/;
function rtVal(a,k){if(['vehicles','planes','ships'].includes(k))return mobileCounts(a)[k];return Math.floor(a.stock[k]||0)}
function rtDraw(){const nd=$('nd'),a=N[active];if(!nd||!a)return;const g=nd.querySelector('.statgrid');if(!g)return;
 if(!g.dataset.rt){g.dataset.rt=1;[...g.children].forEach(c=>{if(RTHIDE.test((c.firstChild&&c.firstChild.textContent)||''))c.style.display='none'});const w=document.createElement('div');w.id='rtw';g.after(w)}
 const w=$('rtw');if(!w)return;const it=RT.find(r=>r[0]===rtSel);w.innerHTML='<div class="rt">'+RT.map(r=>`<button data-rt="${r[0]}" class="${r[0]===rtSel?'on':''}" title="${r[0]==='ammo'?'Ammunition: produced by Arms Factories; used by tanks, bombers, and landing operations':r[2]}">${r[1]}</button>`).join('')+`</div><div class="rtv"><span>${it[1]} ${it[2]}</span><b>${rtVal(a,rtSel)}</b></div>`}
const _pnl46=pnl;pnl=function(f){_pnl46(f);rtDraw()};
$('nd').addEventListener('click',e=>{const b=e.target.closest('[data-rt]');if(b){rtSel=b.dataset.rt;rtDraw()}});}

// v49: Arms Factory production. Each completed factory turns iron into ammunition (n.stock.ammo) used by the war systems.
const AMMO_CAP=240;
function armsFactories(n){return n.hs.filter(h=>h.type==='Arms Factory'&&h.stage>=2&&Hs.includes(h)&&h.hp>0&&!h.ruin)}
function armsTick(){if(day%10!==0)return;for(const n of N){if(!n)continue;if(n.stock.ammo===undefined)n.stock.ammo=0;const fs=armsFactories(n);if(!fs.length)continue;
 const trucks=vehicles.filter(v=>v.n===n.id&&v.type==='truck').length; // v52: factories stockpile locally; trucks haul it to the national stock (few trucks = slow supply)
 for(const h of fs){h.ammoStock=h.ammoStock||0;if(h.ammoStock<40&&n.stock.iron>=1){n.stock.iron-=1;h.ammoStock=Math.min(40,h.ammoStock+4)}
  const mv=Math.min(h.ammoStock,trucks?4*trucks:1,AMMO_CAP-n.stock.ammo);if(mv>0){h.ammoStock-=mv;n.stock.ammo+=mv;if(trucks)fx.push({x:h.x,y:h.y,l:7,t:'s'})}}}}
const _tick49=tick;tick=function(){_tick49();armsTick()};

// v67: highways. A nation with the Internal Combustion tech and 2+ towns can pave the trunk roads that join its towns (stone 20, iron 10, oil 4). Only town-to-town trunk tiles are upgraded; side roads to buildings stay dirt.
function highwayTick(){if(day%30!==0)return;for(const n of N){if(!n||n.highway||!hasTech(n,'engine'))continue;const towns=new Set([n.cityCenter,...(n.districts||[])].filter(h=>h&&Hs.includes(h)));if(towns.size<2)continue;if(n.stock.stone<20||n.stock.iron<10||n.stock.oil<4)continue;n.stock.stone-=20;n.stock.iron-=10;n.stock.oil-=4;n.highway=true;log(n.name+' paved a highway between its towns.');rebuildRoads()}}
const _tick67=tick;tick=function(){_tick67();highwayTick()};

