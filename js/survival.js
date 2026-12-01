/* Warbox extension bundle: stability, Survival, saves, founding, building families and guidance */

(function(){
  'use strict';
  const canvas=document.getElementById('c');
  if(!canvas) return;
  let contextLost=false, wasPaused=false, lossCount=0;
  const panel=document.getElementById('wbstability');
  const msg=document.getElementById('wbstabilitymsg');
  function report(text){
    if(msg) msg.textContent=text;
    if(panel) panel.style.display='block';
  }

  // Stop adding simulation/rendering load while the browser is recovering
  // the main 2D context. World arrays are left untouched.
  canvas.addEventListener('contextlost', function(event){
    if(event && event.preventDefault) event.preventDefault();
    if(contextLost) return;
    contextLost=true;
    lossCount++;
    try { wasPaused=paused; paused=true; } catch(e) {}
    report('MAIN MAP CONTEXT LOST. Simulation paused safely while the browser restores graphics. World data is being kept in memory.');
  });

  canvas.addEventListener('contextrestored', function(){
    try {
      // Do not resize the canvas here: resizing clears it and can interfere
      // with the browser's restoration process. The normal draw() rebuilds
      // the visible frame from the retained world/terrain data.
      if(typeof mountainLayerDirty !== 'undefined') mountainLayerDirty=true;
      if(typeof drawFailed !== 'undefined') drawFailed=false;
      contextLost=false;
      try { paused=wasPaused; } catch(e) {}
      report('MAP GRAPHICS RESTORED. Repainting from the current world… (context losses this session: '+lossCount+')');
      requestAnimationFrame(function(){
        try { if(typeof draw==='function') draw(performance.now()); } catch(e) {}
      });
    } catch(err) {
      report('The browser restored the canvas, but repainting failed: '+(err && err.message ? err.message : err));
    }
  });

  // Guard every render call while the context is lost. The simulation loop
  // remains alive, but is paused by the loss handler until restoration.
  const previousDraw=draw;
  draw=function(time){
    if(contextLost) return;
    try {
      if(typeof cx !== 'undefined' && typeof cx.isContextLost==='function' && cx.isContextLost()) return;
    } catch(e) { return; }
    return previousDraw.apply(this, arguments);
  };

  // If the browser reports a lost context without delivering restoration
  // promptly, keep the status visible instead of repeatedly attempting draws.
  document.addEventListener('visibilitychange', function(){
    if(!document.hidden && contextLost){
      report('MAIN MAP GRAPHICS ARE STILL RECOVERING. Simulation remains paused; the world data has not been reset.');
    }
  });
})();



(function(){'use strict';
// Globe-view panning: while dragging to pan, use raw pointer coordinates instead of the sphere-remapped ones.
let panning=false;
window.WB_PAN=function(e,t){
 if(t==='pointerdown'){panning=(tool==='pan'||e.button!==0);return panning}
 if(t==='pointerup'){const r=panning;panning=false;return r}
 if(t==='pointermove')return panning&&e.buttons!==0;
 return false};
})();



(function(){'use strict';
const t=document.getElementById('title');if(!t)return;
const card=t.querySelector('.card'),go=document.getElementById('tGo');if(!card||!go)return;
const css=document.createElement('style');css.textContent=`
#title .menu{display:flex;flex-direction:column;gap:10px;margin-top:6px}
#title .menu button,#title .back{width:100%;font:400 12px var(--px);letter-spacing:2px;color:#f1e6b8;background:#3c3e32;border:4px solid #000;box-shadow:inset 0 3px 0 #5a5c48,inset 0 -3px 0 #25261c;cursor:pointer;border-radius:0;height:48px}
#title .menu button:hover,#title .back:hover{background:#e4a43b;color:#2b1a05}
#title .menu #tSingle{height:60px;font-size:14px;color:#fff;background:#e4483b;box-shadow:inset 0 4px 0 #ff8f7c,inset 0 -4px 0 #a8281c,0 4px 0 #000}
#title .menu #tSingle:hover{background:#e4483b;color:#fff;filter:brightness(1.12)}
#title .menu #tMulti{height:54px;color:#c9c9b8;border-color:#171811;background:#292b24}
#title .menu #tMulti:hover{background:#34372d;color:#fff}
#title .head{font:400 12px var(--px);letter-spacing:2px;color:#ffd65a;margin:2px 0 4px}
#title .back{height:34px;font-size:8px;margin-top:10px}
#title #tSetup .lab{margin-top:8px}
#title.hide{display:none}`;document.head.appendChild(css);
const kids=[...card.children],tip=card.querySelector('.tip');
const setup=document.createElement('div');setup.id='tSetup';setup.style.display='none';
const main=document.createElement('div');main.id='tMain';main.className='menu';
const head=document.createElement('div');head.className='head';head.textContent='WARBOX';
const single=document.createElement('button');single.id='tSingle';single.textContent='SINGLE PLAYER';
const multi=document.createElement('button');multi.id='tMulti';multi.textContent='MULTIPLAYER';
const multiNote=document.createElement('div');multiNote.id='tMultiNote';multiNote.className='tip';multiNote.style.cssText='display:none;text-align:center;margin:0;color:#ffd65a';multiNote.textContent='MULTIPLAYER IS IN DEVELOPMENT';
main.append(head,single,multi,multiNote);
const setupHead=document.createElement('div');setupHead.className='head';setupHead.textContent='WORLD CREATOR';
setup.append(setupHead);
for(const k of kids){if(k.classList.contains('lab')||k.classList.contains('seg'))setup.appendChild(k)}
go.textContent='CREATE WORLD';setup.appendChild(go);
const back=document.createElement('button');back.className='back';back.textContent=' BACK';setup.appendChild(back);
card.insertBefore(main,tip);card.insertBefore(setup,tip);
single.onclick=()=>{main.style.display='none';setup.style.display='block'};
multi.onclick=()=>{multiNote.style.display=multiNote.style.display==='none'?'block':'none'};
back.onclick=()=>{setup.style.display='none';main.style.display='flex'};
/* Singleplayer uses the original Survival rules. Creative mode is removed. */
window.WB_MODE='survival';
const oldMode=document.getElementById('tMode');if(oldMode)oldMode.remove();
go.addEventListener('click',()=>{window.WB_MODE='survival';});
})();


(function(){'use strict';
const ALLOW=new Set(['pan','human','rally','w_hold','w_hunt','w_push','w_levy','w_elite','w_cry','w_medic','w_war','w_peace','w_scout','w_heavy','w_arty']),KEEP_TABS=['races','war','build','units','nations','more'],HIDE_BTNS=['fast','wa','pa'];
window.WB_SPAWNED=0;let applied=false;
const css=document.createElement('style');css.textContent=`#wbQuota{position:fixed;z-index:21;left:50%;bottom:150px;transform:translateX(-50%);display:none;padding:6px 12px;font:400 8px var(--px);letter-spacing:1px;color:#f1e6b8;background:#2b2c22;border:3px solid #000;box-shadow:inset 0 0 0 2px #4d4f3d}`;document.head.appendChild(css);
const hud=document.createElement('div');hud.id='wbQuota';document.body.appendChild(hud);
const surv=()=>window.WB_MODE==='survival';
function updHud(){const placingPeople=surv()&&tool==='human';const count=Math.min(50,window.WB_SPAWNED||0);hud.style.display=placingPeople?'block':'none';hud.textContent='PEOPLE PLACED: '+count+' / 50'+(count>=50?' · LIMIT REACHED':'')}
function filterTb(){if(!surv())return;const tb=document.getElementById('tb');if(!tb)return;tb.querySelectorAll('[data-t]').forEach(b=>{if(!ALLOW.has(b.dataset.t))b.remove()});tb.querySelectorAll('.grp').forEach(g=>{if(!g.children.length)g.remove()});if(!tb.querySelector('[data-t="pan"]')){const g=document.createElement('div');g.className='grp';g.innerHTML=slot('pan');tb.insertBefore(g,tb.firstChild)}}
const _showTab=showTab;showTab=function(id){if(surv()&&!KEEP_TABS.includes(id))id='races';_showTab(id);filterTb()};
const _setTool=setTool;setTool=function(t){if(surv()&&!ALLOW.has(t))t='pan';_setTool(t);updHud()};
const _useRaw=useRaw;useRaw=function(e,first){
 if(!surv()||tool!=='human')return _useRaw(e,first);
 if((window.WB_SPAWNED||0)>=50){updHud();return}
 _useRaw(e,first);updHud()};
function apply(){const s=surv();
 document.querySelectorAll('#tabs [data-tab]').forEach(b=>{b.style.display=(s&&!KEEP_TABS.includes(b.dataset.tab))?'none':''});
 for(const id of HIDE_BTNS){const b=document.getElementById(id);if(b)b.style.display=s?'none':''}
 updHud();
 if(s){applied=true;showTab('races');setTool('pan')}
 else if(applied){applied=false;showTab('world');setTool('pan')}}
window.WBMode={apply,updHud};
const go=document.getElementById('tGo');
if(go)go.addEventListener('click',()=>{window.WB_SPAWNED=0;apply()});
for(const id of ['nw','worldSize'])document.getElementById(id)?.addEventListener(id==='nw'?'click':'change',()=>{window.WB_SPAWNED=0;updHud()});
})();



(function(){'use strict';
/* ===== Survival: player-controlled nation (builder, eras, research, vehicles) ===== */
const surv=()=>window.WB_MODE==='survival';
const mine=n=>!!n&&surv()&&window.WB_PLAYER===n.id;
window.WB_PLAYER=null;window.WB_ORDER=null;
const $=id=>document.getElementById(id);
const RES=['food','wood','stone','iron','gold','coal','copper','silver','oil','uranium','ammo'];
const COSTS={Farm:{wood:3,stone:1},'Lumber Camp':{wood:4},Quarry:{wood:3},Blacksmith:{wood:4,stone:3},Market:{wood:5,stone:2},Manor:{wood:7,stone:4},Granary:{wood:4,stone:2},Sawmill:{wood:6,iron:1},Ironworks:{wood:6,stone:4,iron:3},Barracks:{wood:5,stone:5,iron:2},'Trading Post':{wood:5,stone:3},Castle:{wood:10,stone:12,iron:4},'Mechanized Farm':{wood:8,iron:4},Factory:{wood:10,stone:6,iron:8},'Rail Depot':{wood:8,stone:8,iron:6},University:{wood:8,stone:6,gold:5},Hospital:{wood:7,stone:7,gold:4},'City Hall':{wood:10,stone:10,gold:5},'Automated Farm':{wood:12,iron:8,gold:5},'Power Plant':{wood:10,stone:10,iron:10},'Research Lab':{wood:8,stone:8,iron:8,gold:10},Airport:{wood:12,stone:8,iron:12,gold:8},'Capital Complex':{wood:14,stone:14,iron:10,gold:15},Cottage:{wood:5,stone:2},'Worker Housing':{wood:5,stone:3},Apartment:{wood:8,stone:6},'District Hall':{wood:12,stone:10,gold:3}};
const HOUSING=['Cottage','Manor','Worker Housing','Apartment'];
const costOf=(type,n)=>{if(typeof SPECIAL_COST!=='undefined'&&SPECIAL_COST[type])return SPECIAL_COST[type];if(COSTS[type])return COSTS[type];return buildingCost(type,n,{})};
const SPECIALS=[['Harbor','shipbuilding'],['Garage','engine'],['Arms Factory','engine'],['Airport','aviation'],['Nuclear Plant','nuclear'],['Space Administration','rocketry'],['Spacecraft Factory','rocketry'],['Launch Pad','spaceflight']];
const VEH=[['truck','Truck'],['car','Car'],['tank','Tank'],['ship','Ship'],['plane','Plane']];
const VCOST={truck:{wood:6,iron:4},car:{wood:6,iron:5,oil:2},tank:{iron:12,oil:3,gold:2},ship:{wood:12,iron:2},plane:{iron:10,oil:4,gold:3}};
const done=(n,t)=>Hs.some(h=>h.n===n.id&&h.type===t&&h.stage>=2&&Hs.includes(h));
const missing=(n,c)=>Object.entries(c).map(([k,v])=>[k,Math.ceil(v-(n.stock[k]||0))]).filter(x=>x[1]>0);
const needText=(n,c)=>missing(n,c).map(([k,v])=>v+' more '+k).join(', ');
const ok=(n,c)=>!missing(n,c).length;
const chips=(n,c)=>Object.entries(c).map(([k,v])=>'<i class="'+((n.stock[k]||0)>=v?'':'lack')+'">'+v+' '+k+'</i>').join('');

/* ---------- which buildings exist for this nation ---------- */
function catalog(n){
 const out=[],seen=new Set(['Town Hall']);
 const ageHome=HOUSING[n.era]||'Cottage';
 const push=(type,unlocked,extra)=>{if(seen.has(type))return;seen.add(type);out.push({type,unlocked,...extra})};
 out.push({type:ageHome,unlocked:true,kind:'home'});seen.add(ageHome);HOUSING.forEach(h=>seen.add(h));
 for(let e=0;e<=n.era;e++)for(const t of (BUILDING_TYPES[e]||[]))push(t,true);
 const lm=landmarkFor(n);if(lm){const built=Hs.some(h=>h.n===n.id&&h.type===lm);push(lm,true,{landmark:true,built})}
 for(const [t,tech] of SPECIALS){let unlocked=hasTech(n,tech);let note=null;
  if(unlocked&&t==='Spacecraft Factory'&&!done(n,'Space Administration')){note='Needs a finished Space Administration'}
  if(unlocked&&t==='Launch Pad'&&(!hasTech(n,'spaceflight')||!done(n,'Spacecraft Factory'))){unlocked=hasTech(n,'spaceflight');note='Needs a finished Spacecraft Factory'}
  push(t,unlocked,{special:true,note})}
 push('District Hall',true,{town:true});
 for(let e=n.era+1;e<4;e++)for(const t of (BUILDING_TYPES[e]||[])){if(HOUSING.includes(t))continue;push(t,false)}
 return out}
const label=t=>t==='District Hall'?'New Town':t;

/* ---------- placement validity ---------- */
const DIRS=[[0,1],[1,0],[-1,0],[0,-1]];
function coastDir(ix,iy){for(const [dx,dy] of DIRS){if(ter[(iy+dy)*W+wrapXf(ix+dx)]<2&&ter[(iy+2*dy)*W+wrapXf(ix+2*dx)]<2)return{dx,dy}}return null}
function treesNear(ix,iy,r){let c=0;for(let y=Math.max(0,iy-r);y<=Math.min(H-1,iy+r);y++)for(let xx=ix-r;xx<=ix+r;xx++)c+=(treeTile.get(y*W+wrapXf(xx))||[]).length;return c}
function mountNear(ix,iy,r){for(let y=Math.max(0,iy-r);y<=Math.min(H-1,iy+r);y++)for(let xx=ix-r;xx<=ix+r;xx++)if(ter[y*W+wrapXf(xx)]===5)return true;return false}
function flatArea(n,ix,iy,x0,x1,y0,y1){for(let y=iy+y0;y<=iy+y1;y++)for(let xx=ix+x0;xx<=ix+x1;xx++){if(y<1||y>=H-1)return false;const i=y*W+wrapXf(xx),t2=ter[i];if(t2!==2&&t2!==3)return false;const o=own[i];if(o&&o!==n.id)return false}return true}
function anchors(n){return anchorsOf(n)}
function valid(type,ix,iy,n){
 ix=wrapXf(ix);if(iy<3||iy>=H-3)return{ok:false,reason:'Too close to the map edge.'};
 const i=iy*W+ix,x=ix+.5,y=iy+.5;
 if(ter[i]<2)return{ok:false,reason:'Buildings need dry land.'};
 if(!walk(ix,iy))return{ok:false,reason:'Too steep to build on.'};
 if(ter[i]===5)return{ok:false,reason:'Cannot build on a mountain.'};
 if(own[i]&&own[i]!==n.id)return{ok:false,reason:'That land belongs to another nation.'};
 const rs=resources[i];if(rs>=2&&rs!==4)return{ok:false,reason:'An ore deposit is here.'};
 const gap=type==='Airport'||/Launch|Space/.test(type)?4:2.4;
 if(Hs.some(h=>hyW(dX(h.x,x),h.y-y)<gap))return{ok:false,reason:'Too close to another building.'};
 const an=anchors(n);if(!an.length)return{ok:false,reason:'You need a town centre first.'};
 let near=null,nd=1e9;for(const a of an){const d=hyW(dX(a.x,x),a.y-y);if(d<nd){nd=d;near=a}}
 const maxD=type==='Airport'?24:/Launch|Space/.test(type)?34:type==='District Hall'?80:20;
 if(/Launch|Space/.test(type)){}else if(nd>maxD)return{ok:false,reason:'Too far from your towns.'};
 if(!sameLand(near.x,near.y,x,y))return{ok:false,reason:'Not on the same landmass as your town.'};
 const r={ok:true,extra:{}};
 if(type==='Harbor'){const d=coastDir(ix,iy);if(!d)return{ok:false,reason:'Harbors must be on the coast.'};if(Hs.some(h=>h.type==='Harbor'&&h.hp>0&&hyW(dX(h.x,x),h.y-y)<6))return{ok:false,reason:'Too close to another harbor (piers would overlap).'};r.extra.wdir=d}
 else if(type==='Lumber Camp'||type==='Sawmill'){if(treesNear(ix,iy,4)<2)return{ok:false,reason:type+'s need forest nearby.'}}
 else if(type==='Quarry'){if(!mountNear(ix,iy,3))return{ok:false,reason:'Quarries must be next to mountains.'}}
 else if(type==='Airport'){if(!flatArea(n,ix,iy,-5,5,-3,1))return{ok:false,reason:'Airports need a long, flat, open area.'};if(Hs.some(h=>h.x>x-8&&h.x<x+8&&h.y>y-5&&h.y<y+3))return{ok:false,reason:'Too close to another building.'}}
 else if(/Launch|Space/.test(type)){if(!flatArea(n,ix,iy,-3,3,-3,1))return{ok:false,reason:'Space sites need flat open ground.'};if(Hs.some(h=>h.n!==n.id&&h.hp>0&&hyW(dX(h.x,x),h.y-y)<32))return{ok:false,reason:'Too close to another nation.'}}
 else if(type==='District Hall'){
   if(n.pop<14)return{ok:false,reason:'A new town needs a population of 14.'};
   if(nd<10)return{ok:false,reason:'Place a new town at least 10 tiles from an existing town.'};
   if(nd>80)return{ok:false,reason:'Place a new town within 80 tiles of your nation.'};
   if(!lineIsLand(near.x,near.y,x,y,n.id))return{ok:false,reason:'No land route from your town.'}}
 r.extra.origin=near;return r}

const DEPENDENT=new Set(['Harbor','Lumber Camp','Sawmill','Quarry','Airport','Launch Pad','Space Administration','Spacecraft Factory']);
function candidates(type,n){
 const an=anchors(n),c0=n.cityCenter||an[0];if(!c0)return[];
 const R0=/Launch|Space/.test(type)?34:type==='Airport'?24:type==='District Hall'?82:20,seen=new Set(),out=[];
 for(const a of an){const ax=a.x|0,ay=a.y|0;for(let y=Math.max(3,ay-R0);y<=Math.min(H-4,ay+R0);y++)for(let xu=ax-R0;xu<=ax+R0;xu++){const x=wrapXf(xu),k=y*W+x;if(seen.has(k))continue;seen.add(k);const v=valid(type,x,y,n);if(v.ok)out.push({x,y,d:hyW(dX(x+.5,c0.x),y+.5-c0.y)})}}
 out.sort((a,b)=>a.d-b.d);return out}
function suggest(type,n,cands){
 if(!cands.length)return null;
 if(!DEPENDENT.has(type)&&type!=='District Hall'){ // keep homes and workshops close to the centre, with a little variety
   const near=cands.filter(c=>c.d>=2.6&&c.d<=9);const pool=near.length?near:cands;return pool[Math.min(pool.length-1,Math.floor(Math.random()*Math.min(pool.length,12)))]}
 if(type==='District Hall'){const ok2=cands.filter(c=>c.d>=10&&c.d<=20);const pool=ok2.length?ok2:cands;return pool[Math.floor(Math.random()*pool.length)]}
 return cands[0]}

/* ---------- town starter layouts ---------- */
const TOWN_LAYOUTS=[
 [{x:-4,y:-3,k:'home'},{x:4,y:-3,k:'home'},{x:-4,y:3,k:'home'},{x:4,y:3,k:'home'},{x:0,y:7,k:'farm'},{x:7,y:0,k:'granary'}],
 [{x:-6,y:-3,k:'home'},{x:-2,y:-3,k:'home'},{x:2,y:3,k:'home'},{x:6,y:3,k:'home'},{x:-1,y:7,k:'farm'},{x:6,y:-5,k:'granary'}],
 [{x:-5,y:-5,k:'home'},{x:5,y:-5,k:'home'},{x:-5,y:5,k:'home'},{x:5,y:5,k:'home'},{x:0,y:8,k:'farm'},{x:0,y:-8,k:'granary'}],
 [{x:0,y:-6,k:'home'},{x:-6,y:0,k:'home'},{x:6,y:0,k:'home'},{x:0,y:6,k:'home'},{x:-7,y:6,k:'farm'},{x:7,y:-6,k:'granary'}],
 [{x:-3,y:-5,k:'home'},{x:3,y:-5,k:'home'},{x:-3,y:5,k:'home'},{x:3,y:5,k:'home'},{x:7,y:2,k:'farm'},{x:-7,y:-2,k:'granary'}]
];
function townPackage(n,layoutIndex=0){
 const home=HOUSING[n.era]||'Cottage';
 const farm=['Farm','Mechanized Farm','Automated Farm'][n.era]||'Farm';
 return TOWN_LAYOUTS[layoutIndex].map(p=>({x:p.x,y:p.y,type:p.k==='home'?home:p.k==='farm'?farm:'Granary',kind:p.k}));
}
function townPackageCost(n,layoutIndex=0){
 const total={};for(const [k,v] of Object.entries(costOf('District Hall',n)))total[k]=(total[k]||0)+v;
 for(const p of townPackage(n,layoutIndex))for(const [k,v] of Object.entries(costOf(p.type,n)))total[k]=(total[k]||0)+v;
 return total;
}
function townPackageValid(n,cx,cy,layoutIndex=0){
 const pack=townPackage(n,layoutIndex),sites=[];
 for(const p of pack){
  const x=wrapXf(cx+p.x),y=cy+p.y,ix=x|0,iy=y|0;
  if(iy<3||iy>=H-3||!walk(ix,iy)||ter[iy*W+ix]<2||ter[iy*W+ix]===5)return{ok:false,reason:'The full town layout needs clear, walkable land.'};
  const ownId=own[iy*W+ix];if(ownId&&ownId!==n.id)return{ok:false,reason:'The town layout crosses another nation’s land.'};
  const ri=resources[iy*W+ix];if(ri>=2&&ri!==4)return{ok:false,reason:'An ore deposit blocks part of this town layout.'};
  if(!sameLand(cx+.5,cy+.5,x+.5,y+.5))return{ok:false,reason:'The town layout must fit on the same landmass.'};
  if(Hs.some(h=>h.hp>0&&!h.ruin&&hyW(dX(h.x,x+.5),h.y-(y+.5))<2.5))return{ok:false,reason:'A building is blocking one of the town plots.'};
  sites.push({x,y});
 }
 for(let i=0;i<sites.length;i++)for(let j=i+1;j<sites.length;j++)
  if(hyW(dX(sites[i].x,sites[j].x),sites[i].y-sites[j].y)<2.6)return{ok:false,reason:'This layout has overlapping building plots.'};
 return{ok:true};
}
/* ---------- placement mode ---------- */
let pl=null;
const ov=document.createElement('canvas');ov.id='wbGhost';const cvEl=document.getElementById('c');(cvEl?cvEl.parentNode:document.body).appendChild(ov);
const hud=document.createElement('div');hud.id='wbPlace';hud.innerHTML='<div id="wbPT"></div><div id="wbTownLayouts" style="display:none"><div class="wbLayoutTitle">TOWN LAYOUT</div><div class="wbLayoutChoices"><button data-layout="0" class="on">I · CENTRAL</button><button data-layout="1">II · ROW</button><button data-layout="2">III · GREEN</button><button data-layout="3">IV · CROSS</button><button data-layout="4">V · COMPACT</button></div></div><div class="r"><button id="wbOk">✓ PLACE</button><button id="wbTab">⇥ NEXT SPOT</button><button id="wbNo">✕ CANCEL</button></div>';document.body.appendChild(hud);
const css=document.createElement('style');css.textContent=`
#wbGhost{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:4}
#wbPlace{position:fixed;z-index:30;left:50%;transform:translateX(-50%);bottom:150px;display:none;padding:8px 12px;text-align:center;font:400 8px/1.7 var(--px);color:#f1e6b8;background:#2b2c22;border:3px solid #000;box-shadow:inset 0 0 0 2px #4d4f3d;max-width:92vw}
#wbPlace .r{display:flex;gap:6px;justify-content:center;margin-top:6px}
#wbTownLayouts{margin:6px auto 2px;max-width:560px}
#wbTownLayouts .wbLayoutTitle{font:400 7px var(--px);letter-spacing:1px;color:#ffd65a;margin-bottom:5px}
#wbTownLayouts .wbLayoutChoices{display:flex;gap:4px;justify-content:center;flex-wrap:wrap}
#wbTownLayouts button{font:400 7px var(--px);color:#f1e6b8;background:#3c3e32;border:3px solid #000;padding:5px 6px;cursor:pointer}
#wbTownLayouts button.on{background:#8a7440;color:#fff2c2;box-shadow:inset 0 0 0 1px #e4c16b}
#wbTownLayouts button:disabled{opacity:.35;cursor:not-allowed}
#wbPlace button{font:400 8px var(--px);color:#f1e6b8;background:#3c3e32;border:3px solid #000;box-shadow:inset 0 2px 0 #5a5c48,inset 0 -2px 0 #25261c;padding:6px 8px;cursor:pointer}
#wbPlace button:hover{background:#e4a43b;color:#2b1a05}
#wbPlace b.bad{color:#ff8f7c}#wbPlace b.good{color:#9be37a}
#wbBuilder{font-family:var(--px)}
#wbBuilder h4{margin:12px 0 5px;font:400 8px var(--px);color:#ffd65a;letter-spacing:1px}
#wbBuilder .grid{display:grid;grid-template-columns:repeat(2,1fr);gap:5px}
#wbBuilder button.bb{text-align:left;font:400 7px/1.5 var(--px);color:#f1e6b8;background:#3c3e32;border:3px solid #000;box-shadow:inset 0 2px 0 #5a5c48,inset 0 -2px 0 #25261c;padding:6px;cursor:pointer;border-radius:0}
#wbBuilder button.bb:hover{background:#4a4c3c}
#wbBuilder button.bb.lack b{color:#ff6a5a}
#wbBuilder button.bb.mystery{color:#7d7f66;background:#2c2d24}
#wbBuilder button.bb.mystery b{color:#7d7f66;letter-spacing:2px}
#wbBuilder button.bb.built{opacity:.55}
#wbBuilder button.bb b{display:block;font-weight:400;color:#ffe7a1;margin-bottom:3px}
#wbBuilder .cs i{display:inline-block;font-style:normal;margin:1px 5px 0 0;color:#b8d9a0}
#wbBuilder .cs i.lack{color:#ff6a5a}
#wbBuilder .wbbar{height:10px;background:#1b1c14;border:2px solid #000;margin:4px 0}
#wbBuilder .wbbar div{height:100%;background:#e4a43b}
#wbBuilder .go{width:100%;margin-top:4px;font:400 8px var(--px);padding:8px;color:#fff;background:#e4483b;border:3px solid #000;cursor:pointer}
#wbBuilder small{display:block;font:400 7px/1.6 var(--px);color:#aeb08f}
#wbBuilder .ready{color:#9be37a}`;document.head.appendChild(css);
const orbit=()=>[...document.querySelectorAll('.g29')].some(e=>e.style.display==='block'&&/Drag to rotate/.test(e.textContent));
const flat=()=>typeof __zMin==='function'?z>=__zMin()*2.6:true;
function centerOn(x,y){cam.x=wrapXf(x-cv.width/z/2);cam.y=y-cv.height/z/2}
function onScreen(x,y){let dx=((x-cam.x)%W+W)%W;if(dx>W-cv.width/z)dx-=W;const sx=dx*z,sy=(y-cam.y)*z;return sx>40&&sy>40&&sx<cv.width-40&&sy<cv.height-170}
function startPlace(type){
 const n=N[window.WB_PLAYER];if(!n)return;
 if(orbit()){log('Descend to the surface (click the globe) before placing buildings.');return}
 const cands=candidates(type,n);
 if(!cands.length){log('There is nowhere to put a '+label(type)+' right now'+(type==='Harbor'?' — harbors need coastline near your towns.':type==='Quarry'?' — quarries need mountains near your towns.':'.'));return}
 const s=suggest(type,n,cands);
 pl={type,n:n.id,cands,x:s.x,y:s.y,ci:cands.indexOf(s),layout:0};
 if(!flat())z=Math.max(z,__zMin()*3.2);
 if(!onScreen(pl.x+.5,pl.y+.5)||z<4)z=Math.max(z,6);
 centerOn(pl.x+.5,pl.y+.5);
 try{setTool('pan')}catch(e){}
 hud.style.display='block';updHud()}
function curValid(){if(!pl)return null;const n=N[pl.n];if(!n)return null;const v=valid(pl.type,pl.x,pl.y,n);return v}
function updHud(){if(!pl)return;const n=N[pl.n],v=curValid(),isTown=pl.type==='District Hall',c=costOf(pl.type,n),aff=ok(n,c);
 $('wbTownLayouts').style.display='none';
 $('wbPT').innerHTML='PLACING <b class="good">'+label(pl.type).toUpperCase()+'</b><br>'+(v&&v.ok?(aff?'<b class="good">'+(isTown?'Town hall site is clear':'Spot looks good')+'</b>':'<b class="bad">Not enough resources: '+needText(n,c)+'</b>'):'<b class="bad">'+(v?v.reason:'Invalid spot')+'</b>')+(isTown?'<br>Place the town exactly inside the green preview · up to 80 tiles from an existing town':'')+'<br>ARROWS move · ENTER/CLICK place · TAB next spot · ESC cancel'}
function cancelPlace(){pl=null;hud.style.display='none';const g=ov.getContext('2d');g.clearRect(0,0,ov.width,ov.height)}
function move(dx,dy){if(!pl)return;const n=N[pl.n];
 if(DEPENDENT.has(pl.type)&&pl.cands.length){ // snap between valid sites in the pressed direction
   let best=null,bs=1e9;for(const c of pl.cands){if(c.x===pl.x&&c.y===pl.y)continue;let ddx=c.x-pl.x;ddx-=Math.round(ddx/W)*W;const ddy=c.y-pl.y,along=ddx*dx+ddy*dy;if(along<=0)continue;const lat=Math.abs(ddx*dy)+Math.abs(ddy*dx),sc=along+lat*1.6;if(sc<bs){bs=sc;best=c}}
   if(best){pl.x=best.x;pl.y=best.y}
 }else{pl.x=wrapXf(pl.x+dx);pl.y=Math.max(3,Math.min(H-4,pl.y+dy))}
 if(!onScreen(pl.x+.5,pl.y+.5))centerOn(pl.x+.5,pl.y+.5);updHud()}
function nextSpot(){if(!pl||!pl.cands.length)return;pl.ci=(pl.ci+1)%Math.min(pl.cands.length,60);const c=pl.cands[pl.ci];pl.x=c.x;pl.y=c.y;if(!onScreen(pl.x+.5,pl.y+.5))centerOn(pl.x+.5,pl.y+.5);updHud()}
function confirmPlace(){
 if(!pl)return;const n=N[pl.n];if(!n){cancelPlace();return}
 const v=curValid(),type=pl.type,isTown=type==='District Hall',c=costOf(type,n);
 if(!v||!v.ok){log(v?v.reason:'You cannot build there.');return}
 if(!ok(n,c)){log('Not enough resources for '+(isTown?'a town hall':'a '+label(type))+': need '+needText(n,c)+'.');return}
 if(Hs.length+1>=700){log('The world has too many buildings.');return}
 Object.entries(c).forEach(([k,q])=>n.stock[k]-=q);
 let h;const x=pl.x,y=pl.y;
 if(isTown){
  h=build(x,y,n,type,v.extra.origin);
  log(n.name+' founded '+h.townName+' with a town hall.');
 }
 else{h=build(x,y,n,type);
  if(v.extra.wdir)h.wdir=v.extra.wdir;
  if(type==='Airport'){h.rw={x0:h.x-5,x1:h.x+5};const cx0=h.x|0,cy0=h.y|0;for(let yy=cy0-3;yy<=cy0+1;yy++)for(let xx=cx0-5;xx<=cx0+5;xx++){const i=yy*W+xx;if(resources[i]){resources[i]=0;resourceQty[i]=0;treeVariant[i]=0}dt(xx,yy)}clearTreesRect(cx0-5,cy0-3,cx0+5,cy0+1)}
  if(type==='Launch Pad'){const cx0=h.x|0,cy0=h.y|0;clearTreesRect(cx0-3,cy0-3,cx0+3,cy0+1)}
  if(/Space|Spacecraft|Launch/.test(type)&&!n._spaceport)n._spaceport={x:h.x,y:h.y};
  log(n.name+' began building a '+label(type)+'.')}
 workNodesDay=-999;
 cancelPlace();renderBuilder(true)}
// keyboard
window.addEventListener('keydown',e=>{if(!pl)return;const k=e.key;
 const m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[k];
 if(m){move(m[0],m[1]);e.preventDefault();e.stopImmediatePropagation();return}
 if(k==='Enter'){confirmPlace();e.preventDefault();e.stopImmediatePropagation();return}
 if(k==='Tab'){nextSpot();e.preventDefault();e.stopImmediatePropagation();return}
 if(k==='Escape'){cancelPlace();e.preventDefault();e.stopImmediatePropagation()}},true);
$('wbOk').onclick=confirmPlace;$('wbNo').onclick=cancelPlace;$('wbTab').onclick=nextSpot;
$('wbTownLayouts').addEventListener('click',e=>{const b=e.target.closest('button[data-layout]');if(!b||!pl||pl.type!=='District Hall')return;const ix=+b.dataset.layout;if(!townPackageValid(N[pl.n],pl.x,pl.y,ix).ok)return;pl.layout=ix;updHud()});
// mouse: left click moves/places, left drag pans; right button keeps the game's own panning
let md=null;
function worldAt(e){const r=cv.getBoundingClientRect();return{x:wrapXf(((e.clientX-r.left)*cv.width/r.width)/z+cam.x),y:((e.clientY-r.top)*cv.height/r.height)/z+cam.y}}
['pointerdown','pointermove','pointerup'].forEach(t=>window.addEventListener(t,e=>{
 if(!pl||e.target!==cv)return;
 if(t==='pointerdown'&&e.button===0){md={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false};e.stopImmediatePropagation();e.preventDefault();return}
 if(!md)return;
 if(t==='pointermove'){e.stopImmediatePropagation();const dx=e.clientX-md.x,dy=e.clientY-md.y;if(Math.hypot(e.clientX-md.sx,e.clientY-md.sy)>5)md.moved=true;if(md.moved){cam.x=wrapXf(cam.x-dx/z);cam.y-=dy/z}md.x=e.clientX;md.y=e.clientY;return}
 if(t==='pointerup'&&e.button===0){e.stopImmediatePropagation();const was=md;md=null;if(!was.moved){const w=worldAt(e),ix=w.x|0,iy=w.y|0;if(ix===pl.x&&iy===pl.y)confirmPlace();else{pl.x=ix;pl.y=iy;updHud()}}}
},true));
// ghost drawing
function draw(){requestAnimationFrame(draw);
 if(ov.width!==cv.width||ov.height!==cv.height){ov.width=cv.width;ov.height=cv.height}
 if(!pl)return;const g=ov.getContext('2d');g.clearRect(0,0,ov.width,ov.height);
 const sp=(wx,wy)=>{let dx=((wx-cam.x)%W+W)%W;if(dx>W-cv.width/z)dx-=W;return[dx*z,(wy-cam.y)*z]};
 const t=performance.now()/300;
 if(DEPENDENT.has(pl.type)){g.fillStyle='rgba(155,227,122,.55)';for(let i=0;i<Math.min(pl.cands.length,120);i++){const c=pl.cands[i],[px,py]=sp(c.x+.5,c.y+.5);g.fillRect(px-2,py-2,4,4)}}
 const n=N[pl.n],isTown=pl.type==='District Hall',v=curValid(),cost=costOf(pl.type,n),good=v&&v.ok&&ok(n,cost),[px,py]=sp(pl.x+.5,pl.y+.5),s=z*1.6;
 g.save();g.globalAlpha=.9;g.lineWidth=3;g.strokeStyle=good?'#9be37a':'#ff6a5a';g.fillStyle=good?'rgba(155,227,122,.28)':'rgba(255,106,90,.28)';
 g.fillRect(px-s/2,py-s/2,s,s);g.setLineDash([6,4]);g.lineDashOffset=-t*4;g.strokeRect(px-s/2,py-s/2,s,s)
 if(v&&v.extra&&v.extra.wdir){g.setLineDash([]);g.strokeStyle='#6ec6ff';g.beginPath();g.moveTo(px,py);g.lineTo(px+v.extra.wdir.dx*z*1.5,py+v.extra.wdir.dy*z*1.5);g.stroke()}
 g.setLineDash([]);g.font='bold '+Math.max(10,Math.min(16,z*.9))+'px monospace';g.textAlign='center';g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=3;g.strokeText(label(pl.type),px,py-s/2-6);g.fillText(label(pl.type),px,py-s/2-6);g.restore()}
requestAnimationFrame(draw);

/* ---------- vehicles ---------- */
function vehicleState(n,k){
 const e=hasTech(n,'engine');
 if(k==='truck'){if(!(e||hasTech(n,'steam')))return{lock:true};if(!n.hs.some(h=>(h.type==='Garage'||h.type==='Factory')&&h.stage>=2))return{need:'Build a Garage or Factory first.'};return{}}
 if(k==='car'||k==='tank'){if(!e)return{lock:true};if(!n.hs.some(h=>(h.type==='Garage'||h.type==='Factory')&&h.stage>=2))return{need:'Build a Garage first.'};return{}}
 if(k==='ship'){if(!hasTech(n,'shipbuilding'))return{lock:true};if(!harborPortsOf(n).length)return{need:'Build and finish a Harbor first.'};return{}}
 if(k==='plane'){if(!hasTech(n,'aviation'))return{lock:true};if(!n.hs.some(h=>h.type==='Airport'&&h.stage>=2))return{need:'Build and finish an Airport first.'};return{}}
 return{lock:true}}
const counts=n=>({v:vehicles.filter(x=>x.n===n.id).length,p:planes.filter(x=>x.n===n.id).length,s:ships.filter(x=>x.n===n.id).length});
function order(k){
 const n=N[window.WB_PLAYER];if(!n)return;const st=vehicleState(n,k),nm=VEH.find(v=>v[0]===k)[1];
 if(st.lock){log('That has not been unlocked yet. Advance your age and research more technology.');return}
 if(st.need){log(st.need);return}
 const c=VCOST[k];if(!ok(n,c)){log('Not enough resources for a '+nm+': need '+needText(n,c)+'.');return}
 const before=vehicles.length+planes.length+ships.length;
 window.WB_ORDER={n:n.id,kind:(k==='ship'||k==='plane')?null:k,cat:k};
 try{stepMobileAssets()}catch(e){console.error(e)}
 window.WB_ORDER=null;
 if(vehicles.length+planes.length+ships.length>before){Object.entries(c).forEach(([r,q])=>n.stock[r]=Math.max(0,n.stock[r]-q));log(n.name+' built a '+nm+'.')}
 else log('Could not deploy a '+nm+' — it needs a road-connected pair of buildings, a free crew, and room under the unit cap.');
 renderBuilder(true)}

/* ---------- panel ---------- */
let host=null,lastKey='';
function ensureHost(){if(host&&document.body.contains(host))return host;const nd=$('nd');if(!nd||!nd.parentNode)return null;host=document.createElement('div');host.id='wbBuilder';nd.parentNode.insertBefore(host,nd.nextSibling);
 host.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,v=b.dataset.v;
  const n=N[window.WB_PLAYER];if(!n)return;
  if(a==='build'){const it=catalog(n).find(c=>c.type===v);if(!it)return;
    if(!it.unlocked){log('That building has not been discovered yet. Advance your age and research more technology.');return}
    if(it.note){log(it.note+'.');return}
    if(it.built){log('You already built your '+v+'.');return}
    const c=costOf(v,n);if(!ok(n,c)){log('Not enough resources for a '+label(v)+': need '+needText(n,c)+'.');return}
    startPlace(v)}
  else if(a==='veh')order(v);
  else if(a==='mil'||a==='fleet'||a==='xtra')deployExtra(a,v);
  else if(a==='era')advanceEra(n);
  else if(a==='tech')doResearch(n,v);
  else if(a==='mine'){active=n.id;pnl(true)}});
 return host}
function eraProgress(n){const th=ERA_THRESH[n.era];return th?Math.min(1,n.ageProgress/th):1}
function advanceEra(n){if(n.era>=3)return;if(eraProgress(n)<1){log(n.name+' is not ready for the next age yet ('+Math.floor(eraProgress(n)*100)+'%).');return}
 n.era++;n.ageProgress=0;log(n.name+' has advanced to the '+ERAS[n.era]+' Age!');if(n.cityCenter)n.cityCenter.level=n.era+1;Hs.filter(h=>h.n===n.id).forEach(h=>{h.hp+=20;h.maxhp+=20});renderBuilder(true)}
function techCost(t){const c={...(t.cost||{})};c.gold=(c.gold||0)+8+t.age*6;return c}
function doResearch(n,id){const t=TECH_TREE.find(x=>x.id===id);if(!t)return;const c=techCost(t);if(!ok(n,c)){log('Not enough resources to research '+t.name+': need '+needText(n,c)+'.');return}
 if(research(n,id,false))renderBuilder(true);else log('Could not research '+t.name+'.')}
/* ---------- vehicle build sections: cars, land vehicles, ships, planes ---------- */
const XCOST={landing:{wood:8,iron:6,oil:2},cargoplane:{iron:8,oil:3,gold:2}};
const VSECT=[
 ['CARS & TRUCKS',[['veh','truck','Truck'],['veh','car','Car']]],
 ['LAND VEHICLES',[['veh','tank','Tank'],['mil','scout','Scout Tank'],['mil','heavy','Heavy Tank'],['mil','arty','Artillery']]],
 ['SHIPS',[['veh','ship','Patrol Ship'],['xtra','landing','Landing Ship'],['fleet','gunboat','Gunboat'],['fleet','destroyer','Destroyer']]],
 ['PLANES',[['veh','plane','Plane'],['xtra','cargoplane','Cargo Plane'],['fleet','fighter','Fighter'],['fleet','bomber','Bomber']]]];
const techNm=id=>{try{const t=TECH_TREE.find(x=>x.id===id);return t?t.name:id}catch(e){return id}};
function vInfo(n,k){
 const gar=()=>n.hs.some(h=>(h.type==='Garage'||h.type==='Factory')&&h.stage>=2&&Hs.includes(h)),
  har=()=>harborPortsOf(n).length>0,
  apt=()=>n.hs.some(h=>h.type==='Airport'&&h.stage>=2&&Hs.includes(h));
 const eng=hasTech(n,'engine'),sb=hasTech(n,'shipbuilding'),av=hasTech(n,'aviation'),war=!!n.en.size;
 const fu=kk=>(window.WBFleet&&WBFleet.UNITS[kk])?WBFleet.UNITS[kk].cost:{};
 let lock='',need='',cost={};
 switch(k){
  case 'truck':cost=VCOST.truck;if(!(eng||hasTech(n,'steam')))lock=techNm('steam');else if(!gar())need='a finished Garage or Factory';break;
  case 'car':case 'tank':cost=VCOST[k];if(!eng)lock=techNm('engine');else if(!gar())need='a finished Garage';break;
  case 'scout':case 'heavy':case 'arty':cost=(window.WBMil&&WBMil.MIL[k])?WBMil.MIL[k].cost:{};if(!eng)lock=techNm('engine');else if(!gar())need='a finished Garage';else if(!war)need='a war (see War tab)';break;
  case 'ship':cost=VCOST.ship;if(!sb)lock=techNm('shipbuilding');else if(!har())need='a finished Harbor';break;
  case 'landing':cost=XCOST.landing;if(!sb)lock=techNm('shipbuilding');else if(!eng)lock=techNm('engine');else if(!har())need='a finished Harbor';break;
  case 'gunboat':case 'destroyer':cost=fu(k);if(!sb)lock=techNm('shipbuilding');else if(!har())need='a finished Harbor';else if(!war)need='a war (see War tab)';break;
  case 'plane':cost=VCOST.plane;if(!av)lock=techNm('aviation');else if(!apt())need='a finished Airport';break;
  case 'cargoplane':cost=XCOST.cargoplane;if(!av)lock=techNm('aviation');else if(!apt())need='a finished Airport';break;
  case 'fighter':case 'bomber':cost=fu(k);if(!av)lock=techNm('aviation');else if(!apt())need='a finished Airport';else if(!war)need='a war (see War tab)';break;
 }
 return{lock,need,cost}}
function vCard(n,act,k,nm){
 const i=vInfo(n,k),lv=(window.WB_UNITLV?WB_UNITLV(n,k):0),a=!i.lock&&!i.need&&ok(n,i.cost);
 const note=i.lock?'Locked: research '+i.lock:(i.need?'Needs: '+i.need:'');
 return'<button class="bb'+(a?'':' lack')+'" data-act="'+act+'" data-v="'+k+'"><div class="ic" data-unit="'+k+'"></div><b>'+nm+(lv?' <em style="font-style:normal;color:#9be37a;font-size:7px">Lv'+lv+'</em>':'')+'</b><span class="cs">'+chips(n,i.cost)+'</span>'+(note?'<small>'+note+'</small>':'')+'</button>'}
function vehicleSections(n,c){
 let s='<h4>VEHICLES</h4>';
 for(const [title,items] of VSECT)s+='<h5>'+title+'</h5><div class="grid">'+items.map(([act,k,nm])=>vCard(n,act,k,nm)).join('')+'</div>';
 return s+'<small>Vehicles '+c.v+' · Planes '+c.p+' · Ships '+c.s+' · Upgrade them in the Unit Upgrades tab</small>'}
function fillUnitIcons(h,n){if(!window.WBUnitArt)return;h.querySelectorAll('.ic[data-unit]').forEach(el=>WBUnitArt.fill(el,el.dataset.unit,n))}
function buildXtra(n,k){
 const c=XCOST[k],nm=k==='landing'?'Landing Ship':'Cargo Plane';
 if(!ok(n,c)){log('Not enough resources for a '+nm+': need '+needText(n,c)+'.');return false}
 if(!crewFree(n)){log('No free crew for a '+nm+'. Grow your population or build more housing.');return false}
 if(k==='landing'){const hb=harborPortsOf(n);if(!hb.length){log('Build a finished Harbor with open water for a Landing Ship.');return false}if(ships.length>=180){log('Ship cap reached (180).');return false}const port=hb[hb.length>1?1:0];
  const lsh={id:++shipSeq,n:n.id,harbor:port.h,port,state:'idle',mission:null,kind:'landing',other:null,targetNation:null,landing:null,pax:[],cargoKind:null,cargoAmount:0,t:0,dir:1,speed:.16,hp:140,cd:0,wait:10};
  setPath(lsh,[{...port.berth},{x:port.berth.x+port.h.wdir.dx*.02,y:port.berth.y+port.h.wdir.dy*.02}]);ships.push(lsh)}
 else{const home=n.hs.find(h=>h.type==='Airport'&&h.stage>=2&&Hs.includes(h));if(!home){log('Build and finish an Airport first for a Cargo Plane.');return false}if(planes.length>=120){log('Aircraft cap reached (120).');return false}const fr=acFrom(home);
  planes.push({n:n.id,from:fr,rw:true,to:{x:fr.x+1,y:fr.y},toRw:false,t:0,dir:1,wait:12,fromBuilding:home,speed:.5,mission:'airlift',targetNation:null,hp:60,ramp:false,veh:[]})}
 Object.entries(c).forEach(([r,q])=>n.stock[r]=Math.max(0,n.stock[r]-q));log(n.name+' built a '+nm+'.');return true}
function deployExtra(act,k){
 const n=N[window.WB_PLAYER];if(!n)return;const i=vInfo(n,k);
 if(i.lock){log('That has not been unlocked yet. Research '+i.lock+'.');return}
 if(i.need){log('You need '+i.need+' first.');return}
 if(act==='mil'){if(window.WBMil)WBMil.spawnMil(n,k)}
 else if(act==='fleet'){if(window.WBFleet)WBFleet.spawn(n,k)}
 else buildXtra(n,k);
 renderBuilder(true)}

let readyNote=-1;
function renderBuilder(force){
 const h=ensureHost();if(!h)return;
 if(!surv()||!window.WB_PLAYER||!N[window.WB_PLAYER]){h.innerHTML='';h.style.display='none';lastKey='';return}
 const n=N[window.WB_PLAYER];h.style.display='';
 if(active!==n.id){const k='other'+active;if(!force&&lastKey===k)return;lastKey=k;h.innerHTML='<h4>YOUR NATION</h4><small>Select <b>'+n.name+'</b> to give orders.</small><button class="go" data-act="mine">SELECT '+n.name.toUpperCase()+'</button>';return}
 const st=RES.map(r=>Math.floor(n.stock[r]||0)).join(','),c=counts(n);
 const key=[n.id,n.era,n.tech,n.hs.length,st,Math.floor(eraProgress(n)*50),c.v,c.p,c.s,Hs.length,!!pl,JSON.stringify(n.unitUp||{}),n.en.size].join('|');
 if(!force&&key===lastKey)return;lastKey=key;
 const cat=catalog(n);let html='';
 // era
 const p=eraProgress(n);
 html+='<h4>AGE PATH</h4><small>'+ERAS[n.era]+' Age'+(n.era<3?' · progress '+Math.floor(p*100)+'%':' · final age')+'</small>';
 if(n.era<3){html+='<div class="wbbar"><div style="width:'+Math.floor(p*100)+'%"></div></div>';
  if(p>=1)html+='<button class="go" data-act="era">ADVANCE TO THE '+ERAS[n.era+1].toUpperCase()+' AGE</button><small class="ready">Your people are ready. Advancing unlocks new buildings but you can wait.</small>';
  else html+='<small>Grow your population, buildings and technology to be ready for the next age.</small>'}
 // research
 const techs=TECH_TREE.filter(t=>!hasTech(n,t.id)&&t.age<=n.era&&t.req.every(r=>hasTech(n,r)));
 const lockedT=TECH_TREE.filter(t=>!hasTech(n,t.id)).length-techs.length;
 html+='<h4>RESEARCH</h4>';
 if(techs.length){html+='<div class="grid">'+techs.map(t=>{const co=techCost(t),a=ok(n,co);return'<button class="bb'+(a?'':' lack')+'" data-act="tech" data-v="'+t.id+'"><b>'+t.name+'</b><span class="cs">'+chips(n,co)+'</span><small>'+t.desc+'</small></button>'}).join('')+'</div>'}
 else html+='<small>No research available right now.</small>';
 if(lockedT>0)html+='<small>'+lockedT+' more technologies are still hidden.</small>';
 // buildings
 html+='<h4>BUILD</h4><div class="grid">'+cat.map(it=>{
  if(!it.unlocked)return'<button class="bb mystery" data-act="build" data-v="'+it.type+'"><b>? ? ?</b><small>Mystery building</small></button>';
  const co=costOf(it.type,n),a=ok(n,co)&&!it.note;
  return'<button class="bb'+(a?'':' lack')+(it.built?' built':'')+'" data-act="build" data-v="'+it.type+'"><b>'+label(it.type)+(it.built?' ✓':'')+'</b><span class="cs">'+chips(n,co)+'</span>'+(it.note?'<small>'+it.note+'</small>':'')+'</button>'}).join('')+'</div>';
 // vehicles
 html+=vehicleSections(n,c);
 h.innerHTML=html;try{fillUnitIcons(h,n)}catch(e){console.error(e)}
 // Render the consolidated building catalogue in the same synchronous UI pass.
 // This prevents the legacy catalogue and upgraded catalogue from alternating.
 if(typeof window.WB_RENDER_BUILDING_FAMILIES==='function')window.WB_RENDER_BUILDING_FAMILIES(true);
 if(p>=1&&readyNote!==n.era&&n.era<3){readyNote=n.era;log(n.name+' is ready to advance to the '+ERAS[n.era+1]+' Age!')}}

/* ---------- hooks used by source patches ---------- */
window.WBNation={
 holdEra:n=>mine(n),holdTech:n=>mine(n),
 deployOk:n=>!mine(n)||!!(window.WB_ORDER&&window.WB_ORDER.n===n.id),
 allow:(n,kind)=>{if(!mine(n))return true;const o=window.WB_ORDER;if(!o||o.n!==n.id)return false;if(kind==='auto')return false;if(kind==='vehicle')return o.cat==='truck'||o.cat==='car'||o.cat==='tank';return o.cat===kind},
 cancel:cancelPlace,render:renderBuilder};
/* ---------- upkeep ---------- */
const _newNation=newNation;
newNation=function(){const n=_newNation.apply(this,arguments);if(surv()&&!window.WB_PLAYER)window.WB_PLAYER=n.id;if(mine(n)){n.nextBuildAttempt=n.nextSpecial=n.nextDistrictCheck=1e9}return n};
setInterval(()=>{
 if(!surv()){if(pl)cancelPlace();renderBuilder();return}
 if(window.WB_PLAYER&&!N[window.WB_PLAYER]){window.WB_PLAYER=null;if(pl)cancelPlace()}
 const n=N[window.WB_PLAYER];
 if(n){n.nextBuildAttempt=n.nextSpecial=n.nextDistrictCheck=1e9;
  const rp=$('rp');if(rp&&!window.__wbOpened){window.__wbOpened=true;if(rp.classList.contains('hidden'))showTab('nations');active=n.id;pnl(true)}}
 if(pl&&!N[pl.n])cancelPlace();
 if(pl)updHud();
 renderBuilder()},400);
const resetP=()=>{window.WB_PLAYER=null;window.__wbOpened=false;window.WB_ORDER=null;if(pl)cancelPlace();lastKey=''};
for(const [id,ev] of [['tGo','click'],['nw','click'],['worldSize','change']]){const el=$(id);if(el)el.addEventListener(ev,resetP)}
window.WBNationApi={reset:resetP};
})();



/* ===== Warbox v94: Save / Load system ===== */
(function(){
'use strict';
const VERSION=2,SLOTS=['slot1','slot2','slot3','slot4','slot5'];
const $$=id=>document.getElementById(id);
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v===null?d:v}catch(e){return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
let busy=false,lastAutoDay=-1;

/* ---------- styles + DOM ---------- */
const css=document.createElement('style');css.textContent=`
#saveBtn{height:34px;padding:0 9px;font-size:8px;background:#33342a;border:3px solid #1b1c14;color:#f1e6b8;box-shadow:inset 0 0 0 2px #4b4d3c;cursor:pointer}
#saveBtn:hover,#saveBtn.on{background:#e4483b}
#saveOverlay{position:fixed;inset:0;z-index:60;background:#080a08c8;display:none;align-items:center;justify-content:center;padding:14px}
#saveOverlay.show{display:flex}
#saveCard{width:min(760px,96vw);max-height:90vh;overflow:auto;background:#3c3e32;color:#f1e6b8;border:4px solid #17180f;box-shadow:inset 0 0 0 3px #66684e,7px 7px 0 #0009;padding:14px}
#saveCard h3{font-size:12px;margin:2px 0 10px;color:#f6e7a8}
.svrow{display:grid;grid-template-columns:92px 1fr auto;gap:8px;align-items:center;padding:8px 0;border-top:2px solid #292a20;font-size:8px}
.svn{color:#ffd65a}.svi{line-height:1.8;min-width:0}.svi span{color:#aeb08f;font-size:7px}
.sva{display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end}
#saveCard button{padding:7px 8px;font-size:7px;background:#24251d;color:#fff0b8;border:3px solid #111;cursor:pointer;border-radius:0}
#saveCard button:hover:not(:disabled){background:#a23b2f}
#saveCard button:disabled{opacity:.35;cursor:default}
.svfoot{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;padding-top:10px;border-top:2px solid #292a20}
#saveMsg{margin-top:8px;font-size:7px;line-height:1.8;color:#aeb08f;min-height:14px}#saveMsg.err{color:#ff8a7a}
#saveToast{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:70;background:#24251d;color:#f6e7a8;border:3px solid #111;padding:8px 14px;font-size:9px;display:none;pointer-events:none}
#tLoad{margin-top:10px;width:100%;height:40px;font:400 10px var(--px);letter-spacing:2px;color:#f1e6b8;background:#3c3e32;border:4px solid #000;box-shadow:inset 0 3px 0 #5a5c48,inset 0 -3px 0 #25261c;cursor:pointer;border-radius:0}
#tLoad:hover{background:#e4a43b;color:#2b1a05}
@media(max-width:700px){.svrow{grid-template-columns:1fr}.sva{justify-content:flex-start}}
`;document.head.appendChild(css);

const ov=document.createElement('div');ov.id='saveOverlay';
ov.innerHTML='<div id="saveCard"><h3> SAVE / LOAD</h3><div id="saveRows"></div><div class="svfoot"><button id="svExportCur">EXPORT CURRENT WORLD</button><button id="svImport">IMPORT FILE</button><button id="svAuto"></button><button id="svClose">CLOSE</button></div><div id="saveMsg"></div><input type="file" id="svFile" accept=".wbsave,application/octet-stream" style="display:none"></div>';
document.body.appendChild(ov);
const toastEl=document.createElement('div');toastEl.id='saveToast';document.body.appendChild(toastEl);
let toastT=0;function toast(t){toastEl.textContent=t;toastEl.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>toastEl.style.display='none',2200)}
function setMsg(t,err){const m=$$('saveMsg');m.textContent=t||'';m.className=err?'err':''}

/* ---------- binary container ---------- */
function pack(hdr,arrs){
 hdr.arrays=arrs.map(([n,a])=>({n,t:a instanceof Float32Array?'f32':'u8',len:a.length}));
 const hb=new TextEncoder().encode(JSON.stringify(hdr));let total=8+hb.length;for(const [,a] of arrs)total+=a.byteLength;
 const out=new Uint8Array(total),dv=new DataView(out.buffer);out.set([0x57,0x42,0x58,0x31],0);dv.setUint32(4,hb.length);out.set(hb,8);let off=8+hb.length;
 for(const [,a] of arrs){out.set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength),off);off+=a.byteLength}
 return out}
function unpack(u8){
 if(u8.length<8||u8[0]!==0x57||u8[1]!==0x42||u8[2]!==0x58||u8[3]!==0x31)throw new Error('This is not a Warbox save file.');
 const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength),hl=dv.getUint32(4);if(8+hl>u8.length)throw new Error('Save file is damaged.');
 const hdr=JSON.parse(new TextDecoder().decode(u8.subarray(8,8+hl)));let off=8+hl;const A={};
 for(const m of hdr.arrays){const bytes=m.len*(m.t==='f32'?4:1);if(off+bytes>u8.length)throw new Error('Save file is truncated.');const s=u8.slice(off,off+bytes);A[m.n]=m.t==='f32'?new Float32Array(s.buffer):new Uint8Array(s.buffer);off+=bytes}
 return{hdr,A}}
async function compress(u8){if(!window.CompressionStream)return u8;try{return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())}catch(e){return u8}}
async function decompress(u8){if(u8[0]===0x1f&&u8[1]===0x8b){if(!window.DecompressionStream)throw new Error('This browser cannot read compressed saves.');return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}return u8}

/* ---------- IndexedDB ---------- */
let dbp=null;
function openDB(){if(dbp)return dbp;dbp=new Promise((res,rej)=>{if(!window.indexedDB){rej(new Error('IndexedDB is not available'));return}
 const r=indexedDB.open('warbox-saves',1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('meta',{keyPath:'id'});d.createObjectStore('data')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});dbp.catch(()=>{dbp=null});return dbp}
const rq=r=>new Promise((res,rej)=>{r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
async function dbPut(meta,bytes){const d=await openDB(),t=d.transaction(['meta','data'],'readwrite');t.objectStore('meta').put(meta);t.objectStore('data').put(bytes,meta.id);return new Promise((res,rej)=>{t.oncomplete=res;t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error||new Error('Storage write failed (disk quota?)'))})}
async function dbGet(id){const d=await openDB(),v=await rq(d.transaction('data').objectStore('data').get(id));return v==null?null:(v instanceof Uint8Array?v:new Uint8Array(v))}
async function dbMetas(){const d=await openDB();return rq(d.transaction('meta').objectStore('meta').getAll())}
async function dbDel(id){const d=await openDB(),t=d.transaction(['meta','data'],'readwrite');t.objectStore('meta').delete(id);t.objectStore('data').delete(id);return new Promise((res,rej)=>{t.oncomplete=res;t.onerror=()=>rej(t.error)})}

/* ---------- snapshot ---------- */
const SKIP_N=new Set(['civ','adults','hs','culture','cityCenter','districts','rally']),KEEP_N=new Set(['_nextColony','_distFail','_colonyTry','_lastInvasion']);
const SKIP_P=new Set(['tg','jobTarget','aboard','boardShip','boardTo','invasionTarget','job','jobUntil','_tm','_k']);
const SKIP_B=new Set(['roadTo','lake']);
function snapNation(n){const o={};for(const k of Object.keys(n)){if(SKIP_N.has(k)||(k[0]==='_'&&!KEEP_N.has(k)))continue;const v=n[k];if(typeof v==='function')continue;o[k]=v instanceof Set?{__set:[...v]}:v}
 o.cityCenterId=n.cityCenter?n.cityCenter.id:null;o.districtIds=(n.districts||[]).filter(h=>h&&h.id!==undefined).map(h=>h.id);o.rallyId=n.rally?n.rally.id:null;return o}
function snapBuilding(h){const o={};for(const k of Object.keys(h)){if(SKIP_B.has(k)||(k[0]==='_'&&k!=='_open'))continue;if(k==='stockpile'&&h.type==='City Center')continue;const v=h[k];if(typeof v==='function')continue;o[k]=v}
 o.roadToId=h.roadTo&&h.roadTo.id!==undefined?h.roadTo.id:null;return o}
function snapPerson(p){const o={};for(const k of Object.keys(p)){if(SKIP_P.has(k))continue;const v=p[k];if(typeof v==='function')continue;o[k]=v}return o}
function snapshot(){
 const live=trees.filter(t=>!t.dead),tf=new Float32Array(live.length*8);
 live.forEach((t,i)=>{const o=i*8;tf[o]=t.x;tf[o+1]=t.y;tf[o+2]=t.s;tf[o+3]=t.v;tf[o+4]=t.max;tf[o+5]=t.qty;tf[o+6]=t.young?1:0;tf[o+7]=t.age||0});
 const of=oilFound.length===W*H?oilFound:new Uint8Array(W*H);
 const arrs=[['biome',biome],['ter',ter],['resources',resources],['resourceQty',resourceQty],['treeVariant',treeVariant],['resourceOffsetX',resourceOffsetX],['resourceOffsetY',resourceOffsetY],['siteQty',siteQty],['siteMaxQty',siteMaxQty],['topography',topography],['found',found],['oilFound',of],['trees',tf]];
 const hdr={game:'warbox',mode:window.WB_MODE||'survival',spawned:window.WB_SPAWNED||0,player:window.WB_PLAYER==null?null:window.WB_PLAYER,session:window.WB_SESSION?window.WB_SESSION.snapshot():null,v:VERSION,ts:Date.now(),W,H,T,day,active,nextPersonId,nextBuildingId,rallySeq,shipSeq,geneLaw,mxWx:{...mxWx},cam:{x:cam.x,y:cam.y,z},
  usedTowns:[...usedTowns],nations:N.map(n=>n?snapNation(n):null),buildings:Hs.filter(h=>h&&h.hp>0).map(snapBuilding),people:P.filter(p=>p&&p.hp>0).map(snapPerson),graves:GRV.map(g=>({...g})),mines:mines.map(m=>({...m})),
  SUBS:{...SUBS},ASUBS:{...ASUBS},ANI:ANI.map(a=>({...a})),MXB:MXB.map(s=>({...s})),MONO:MONO.map(m=>({...m})),scorch:[...MX_SCORCH],bed:[...bedSet],
  sats:SP.sats.map(s=>({n:s.n,u:s.u,v:s.v,th:s.th,em:s.em,alt:s.alt,w:s.w,d0:s.d0,end:s.end,id:s.id})),spNid:SP.nid};
 return{hdr,arrs}}

/* ---------- restore ---------- */
function reviveNation(o){const n={};for(const k of Object.keys(o)){const v=o[k];n[k]=(v&&typeof v==='object'&&Array.isArray(v.__set))?new Set(v.__set):v}
 n.culture=CULTURES[(n.style|0)%CULTURES.length];n.civ=[];n.adults=[];n.hs=[];n._jobCounts=Object.create(null);n._buildersByBuilding=new Map();n._landmarkBonus=1;n._techFlags=Object.create(null);
 if(!n.en)n.en=new Set();if(!n.unlocked)n.unlocked=new Set();return n}
function apply(hdr,A){
 if(hdr.game!=='warbox')throw new Error('This is not a Warbox save file.');
 if(hdr.v>VERSION)throw new Error('This save was made by a newer version of the game.');
 const n=hdr.W*hdr.H;
 for(const k of ['biome','ter','resources','resourceQty','treeVariant','resourceOffsetX','resourceOffsetY','siteQty','siteMaxQty','topography','found','oilFound'])if(!A[k]||A[k].length!==n)throw new Error('Save file is damaged ('+k+').');
 if(!A.trees)throw new Error('Save file is damaged (trees).');
 // The title screen's animation loop only stops via its own Play button, so press it with settings that do not regenerate anything.
 if($$('title')){const mp=document.querySelector('#tMap [data-v="random"]'),sz=document.querySelector('#tSize [data-v="'+$$('worldSize').value+'"]');if(mp)mp.click();if(sz)sz.click();window.WB_LOADING_SAVE=true;$$('tGo').click();window.WB_LOADING_SAVE=false}
 W=hdr.W;H=hdr.H;T=hdr.T;GW=Math.ceil(W/G);GH=Math.ceil(H/G);
 tc.width=W*T;tc.height=H*T;oc.width=W;oc.height=H;oi=ox.createImageData(W,H);mountainCanvas.width=W;mountainCanvas.height=H;mountainLayerDirty=true;
 biome=A.biome;ter=A.ter;resources=A.resources;resourceQty=A.resourceQty;treeVariant=A.treeVariant;resourceOffsetX=A.resourceOffsetX;resourceOffsetY=A.resourceOffsetY;
 siteQty=A.siteQty;siteMaxQty=A.siteMaxQty;topography=A.topography;found=A.found;oilFound=A.oilFound;own=new Uint8Array(n);mineTile=new Map();
 cells=[];for(let i=0;i<GW*GH;i++)cells.push([]);
 // transient things are cleared; ships, planes and vehicles are rebuilt by the nations on their own
 selP=null;followP=false;lastPiHtml='';mxPoss=null;$$('pi').classList.add('hidden');
 caravans=[];vehicles=[];planes=[];ships=[];bombs=[];tr=[];fx=[];POWM=[];WB_FL.length=0;WB_PT.length=0;spReset();
 window.WB_MODE=hdr.mode||'survival';window.WB_SPAWNED=hdr.spawned||0;window.WB_PLAYER=hdr.player==null?null:hdr.player;if(window.WB_SESSION)window.WB_SESSION.restore(hdr.session,window.WB_PLAYER);window.__wbOpened=false;if(window.WBMode)window.WBMode.apply();day=hdr.day;nextPersonId=hdr.nextPersonId;nextBuildingId=hdr.nextBuildingId;rallySeq=hdr.rallySeq||0;shipSeq=hdr.shipSeq||0;
 usedTowns.clear();(hdr.usedTowns||[]).forEach(x=>usedTowns.add(x));
 // buildings
 Hs=hdr.buildings.map(o=>{const h={...o};delete h.roadToId;return h});
 const byId=new Map();Hs.forEach(h=>byId.set(h.id,h));hdr.buildings.forEach((o,i)=>{Hs[i].roadTo=o.roadToId!=null?(byId.get(o.roadToId)||null):null});
 // nations
 N=[null];for(let i=1;i<hdr.nations.length;i++)N.push(hdr.nations[i]?reviveNation(hdr.nations[i]):null);
 if(window.WB_SESSION)window.WB_SESSION.restore(hdr.session,window.WB_PLAYER);
 for(let i=1;i<N.length;i++){const nt=N[i],o=hdr.nations[i];if(!nt)continue;
  nt.cityCenter=byId.get(o.cityCenterId)||null;nt.districts=(o.districtIds||[]).map(id=>byId.get(id)).filter(Boolean);
  nt.rallies=Array.isArray(nt.rallies)?nt.rallies:[];nt.rally=nt.rallies.find(r=>r.id===o.rallyId)||null;delete nt.cityCenterId;delete nt.districtIds;delete nt.rallyId}
 for(const h of Hs){if(h.type==='City Center'){h.stockpile=(N[h.n]&&N[h.n].stock)||{food:0,wood:0,stone:0,iron:0,gold:0}}if(h.tiles&&h.depo!==undefined)for(const j of h.tiles)mineTile.set(j,h)}
 mines=hdr.mines||[];
 // people
 GRV=(hdr.graves||[]).filter(g=>g&&g.t>0&&isFinite(g.x)&&isFinite(g.y)).map(g=>({x:+g.x,y:+g.y,t:+g.t,c:String(g.c||'rgb(150,150,150)'),s:g.s?1:0,k:(g.k|0)%3}));
 P=hdr.people.map(o=>{const p={...o};p.job=null;p.jobTarget=null;p.jobUntil=0;p.tg=null;if(p.traits)recalcTraits(p);return p});
 for(const p of P)if(!land(p.x,p.y)){const sp=landSpot(p.x,p.y,p.n,14,0);if(sp){p.x=sp.x;p.y=sp.y}} // anyone who was on a ship at sea is put ashore
 // trees
 trees=[];treeTile=new Map();deadTrees=0;treesDirty=true;roadGrid=null;
 const F=A.trees;for(let i=0;i<F.length;i+=8){const t={x:F[i],y:F[i+1],s:F[i+2],v:F[i+3],max:F[i+4],qty:F[i+5],young:!!F[i+6],age:F[i+7],dead:false};trees.push(t);const k=(t.y|0)*W+(wrapXf(t.x)|0);let a=treeTile.get(k);if(!a){a=[];treeTile.set(k,a)}a.push(t)}
 // extras
 for(const k of Object.keys(SUBS))delete SUBS[k];Object.assign(SUBS,hdr.SUBS||{Common:{geno:'AAAAAA',trait:null,parent:null}});
 for(const k of Object.keys(ASUBS))delete ASUBS[k];Object.assign(ASUBS,hdr.ASUBS||{});
 ANI.length=0;(hdr.ANI||[]).forEach(a=>ANI.push(a));MXB.length=0;(hdr.MXB||[]).forEach(s=>MXB.push(s));MONO=hdr.MONO||[];
 MX_SCORCH.clear();(hdr.scorch||[]).forEach(k=>MX_SCORCH.add(k));bedSet.clear();(hdr.bed||[]).forEach(k=>bedSet.add(k));
 geneLaw=hdr.geneLaw||'normal';Object.assign(mxWx,{rain:false,wind:0,dir:0},hdr.mxWx||{});
 SP.nid=hdr.spNid||1;SP.sats.length=0;for(const s of hdr.sats||[]){const nt=N[s.n];if(nt)SP.sats.push({...s,nat:nt})}
 // keep the settings widgets in step (without firing their handlers)
 const setSel=(id,v)=>{const s=$$(id);if(!s)return;if([...s.options].some(o=>o.value===v)){s.value=v;const b=s.nextElementSibling;if(b&&b.classList.contains('pxsel'))b.textContent='< '+s.options[s.selectedIndex].textContent+' >'}};
 setSel('geneLaw',geneLaw);setSel('wxSel',mxWx.rain?'1':'0');setSel('windSel',String(mxWx.wind||0));setSel('worldSize',W+'x'+H);
 const wd=$$('windDir');if(wd)wd.textContent='Wind '+MX_DIRS[mxWx.dir||0][2];
 // rebuild everything that is derived
 landCompDay=-9999;dockBlock=null;_occDay=-1;workNodesDay=-999;tradeCycleDay=-1;oilDirty=false;
 buildMountainPeaks();renderMountainLayer();
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)dt(x,y);
 if(window.wbRedrawWater)window.wbRedrawWater();
 terr();computeOilLakes();bldRebuild();rebuildWorkNodes();
 active=N[hdr.active]?hdr.active:(N.findIndex(q=>q)>0?N.findIndex(q=>q):0);
 const zm=window.__zMin?window.__zMin():1.2;z=Math.max(zm,Math.min(40,hdr.cam.z||zm));cam.x=hdr.cam.x;cam.y=hdr.cam.y;
 pk='';pnl(1);log('Game loaded: day '+day+'.')}

/* ---------- actions ---------- */
const fmt=ts=>new Date(ts).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).toUpperCase();
const slotName=id=>id==='auto'?'Autosave':'Slot '+id.slice(4);
async function buildBytes(){const s=snapshot();return{hdr:s.hdr,bytes:await compress(pack(s.hdr,s.arrs))}}
async function saveTo(id,silent){
 if(busy)return;busy=true;
 try{const {hdr,bytes}=await buildBytes();
  const meta={id,ts:Date.now(),day:hdr.day,pop:hdr.people.length,nations:hdr.nations.filter(Boolean).length,W:hdr.W,H:hdr.H,bytes:bytes.length};
  await dbPut(meta,bytes);lsSet('warbox-lastslot',id==='auto'?'slot1':id);
  if(silent)toast('Autosaved');else{toast('Saved to '+slotName(id));setMsg('Saved to '+slotName(id)+' ('+Math.round(bytes.length/1024)+' KB).')}
  log('Game saved to '+slotName(id)+'.')}
 catch(e){console.error(e);const m='Save failed: '+(e&&e.message||e);toast(m);setMsg(m,1)}
 finally{busy=false;if(ov.classList.contains('show'))render()}}
async function loadBytes(raw){
 const u8=await decompress(raw),{hdr,A}=unpack(u8);
 try{apply(hdr,A)}catch(e){console.error(e);throw new Error('Loading failed part-way ('+e.message+'). Please reload the page.')}}
const needConfirm=()=>(P.length||Hs.length)&&!confirm('Load this save? Unsaved progress in the current world will be lost.');
async function loadSlot(id){
 if(busy)return;if(needConfirm())return;busy=true;
 try{const b=await dbGet(id);if(!b)throw new Error('That slot is empty.');await loadBytes(b);toast('Loaded '+slotName(id));close()}
 catch(e){console.error(e);setMsg(e.message,1);toast(e.message)}finally{busy=false}}
function download(u8,name){const url=URL.createObjectURL(new Blob([u8],{type:'application/octet-stream'})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000)}
async function exportSlot(id){try{const b=await dbGet(id);if(!b)throw new Error('That slot is empty.');const m=(await dbMetas()).find(x=>x.id===id);download(b,'warbox-'+id+'-day'+(m?m.day:0)+'.wbsave');setMsg('Exported '+slotName(id)+'.')}catch(e){setMsg(e.message,1)}}
async function exportCurrent(){if(busy)return;busy=true;try{const {hdr,bytes}=await buildBytes();download(bytes,'warbox-day'+hdr.day+'.wbsave');setMsg('Exported the current world.')}catch(e){setMsg('Export failed: '+e.message,1)}finally{busy=false}}
async function removeSlot(id){if(!confirm('Delete '+slotName(id)+'?'))return;try{await dbDel(id);setMsg('Deleted '+slotName(id)+'.')}catch(e){setMsg(e.message,1)}render()}

/* ---------- UI ---------- */
const autoOn=()=>lsGet('warbox-autosave','1')==='1';
function autoLabel(){$$('svAuto').textContent='AUTOSAVE: '+(autoOn()?'ON (2 MIN)':'OFF')}
async function render(){
 let metas=[];try{metas=await dbMetas()}catch(e){setMsg('Browser storage is unavailable: '+e.message,1)}
 const by={};metas.forEach(m=>by[m.id]=m);
 $$('saveRows').innerHTML=['auto',...SLOTS].map(id=>{const m=by[id],has=!!m;
  return '<div class="svrow"><div class="svn">'+slotName(id).toUpperCase()+'</div><div class="svi">'+(has?'DAY '+m.day+' · '+m.pop+' PEOPLE · '+m.nations+' NATIONS<br><span>'+m.W+'×'+m.H+' · '+fmt(m.ts)+' · '+Math.round(m.bytes/1024)+' KB</span>':'<span>— EMPTY —</span>')+'</div><div class="sva"><button data-a="save" data-id="'+id+'">SAVE</button><button data-a="load" data-id="'+id+'"'+(has?'':' disabled')+'>LOAD</button><button data-a="export" data-id="'+id+'"'+(has?'':' disabled')+'>EXPORT</button><button data-a="del" data-id="'+id+'"'+(has?'':' disabled')+'>DELETE</button></div></div>'}).join('');
 autoLabel()}
function open(){ov.classList.add('show');$$('saveBtn').classList.add('on');setMsg('');render()}
function close(){ov.classList.remove('show');$$('saveBtn').classList.remove('on')}
$$('saveRows').addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;const id=b.dataset.id,a=b.dataset.a;
 if(a==='save'){if(by_has(id)&&!confirm('Overwrite '+slotName(id)+'?'))return;saveTo(id)}else if(a==='load')loadSlot(id);else if(a==='export')exportSlot(id);else if(a==='del')removeSlot(id)});
function by_has(id){const row=[...document.querySelectorAll('#saveRows button[data-a="load"]')].find(x=>x.dataset.id===id);return !!row&&!row.disabled}
$$('svClose').onclick=close;ov.addEventListener('click',e=>{if(e.target===ov)close()});
$$('svExportCur').onclick=exportCurrent;
$$('svImport').onclick=()=>$$('svFile').click();
$$('svFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||busy)return;if(needConfirm())return;busy=true;
 try{await loadBytes(new Uint8Array(await f.arrayBuffer()));toast('Imported '+f.name);close()}catch(err){console.error(err);setMsg(err.message,1)}finally{busy=false}};
$$('svAuto').onclick=()=>{lsSet('warbox-autosave',autoOn()?'0':'1');autoLabel()};

// entry points: top bar button, settings group, title screen, Ctrl+S
const sb=document.createElement('button');sb.id='saveBtn';sb.textContent=' SAVE';sb.title='Save / load (Ctrl+S quick-saves)';sb.onclick=()=>ov.classList.contains('show')?close():open();
const top=$$('top');if(top)top.appendChild(sb);
const more=$$('more');if(more){const sec=document.createElement('div');sec.className='sg';sec.innerHTML='<h4>Saves</h4><button id="svOpenBtn"> SAVE / LOAD</button><div class="hint">Ctrl+S quick-saves<br>Autosave every 2 min<br>Export saves to a file</div>';more.appendChild(sec);sec.querySelector('button').onclick=open}
const go=$$('tGo');if(go){const b=document.createElement('button');b.id='tLoad';b.textContent='LOAD GAME';b.onclick=open;(document.getElementById('tMain')||go.parentNode).appendChild(b)}
window.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();e.stopImmediatePropagation();if(!P.length&&!Hs.length){toast('Nothing to save yet');return}saveTo(lsGet('warbox-lastslot','slot1'))}
 else if(e.key==='Escape'&&ov.classList.contains('show')){close()}},true);
setInterval(()=>{if(!autoOn()||busy||document.hidden||(!P.length&&!Hs.length)||day===lastAutoDay)return;lastAutoDay=day;saveTo('auto',true)},120000);
window.WarboxSave={save:saveTo,load:loadSlot,open};
})();



(function(){'use strict';
const $=id=>document.getElementById(id),surv=()=>window.WB_MODE==='survival';
// Keep every automatically founded settlement under the single player nation in Survival.
// The ordinary nation-founding code still supplies its town centre and starter homes.
const priorNewNation=window.newNation;
if(typeof priorNewNation==='function')window.newNation=function(){
 if(surv()&&window.WB_PLAYER!=null&&!window.WB_ALLOW_NEW_NATION&&typeof N!=='undefined'&&N[window.WB_PLAYER])return N[window.WB_PLAYER];
 return priorNewNation.apply(this,arguments)
};
function applyDifficulty(){if(!surv())return;const n=typeof N!=='undefined'?N[window.WB_PLAYER]:null;if(!n)return;
 const d=window.WB_DIFFICULTY||'normal';
 // Small, bounded starting-stock adjustments; combat and population rules remain unchanged.
 const factor=d==='easy'?1.25:d==='hard'?.78:1;
 if(!n._survivalDifficultyApplied){for(const k of ['food','wood','stone','iron','gold'])n.stock[k]=Math.round((n.stock[k]||0)*factor);n._survivalDifficultyApplied=d}
}
function randomLand(){for(let k=0;k<900;k++){const x=2+Math.random()*(W-4),y=4+Math.random()*(H-8);if(walk(x,y)&&ter[(y|0)*W+wrapXf(x|0)]>=2&&!Hs.some(h=>hyW(dX(h.x,x),h.y-y)<8))return{x,y}}return null}
function spawnNpcNation(){
 const spot=randomLand();if(!spot)return false;
 window.WB_ALLOW_NEW_NATION=true;let n;try{n=window.newNation()}finally{window.WB_ALLOW_NEW_NATION=false}
 if(!n)return false;
 const cx=spot.x,cy=spot.y;const th=build(cx,cy,n,'Town Hall');th.stage=3;th.progress=0;
 const homes=[];for(let i=0;i<13;i++){let found=null;for(let r=0;r<80&&!found;r++){const a=Math.random()*Math.PI*2,d=2.4+Math.random()*3.2,x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d;if(walk(x,y)&&ter[(y|0)*W+wrapXf(x|0)]>=2&&!Hs.some(h=>hyW(dX(h.x,x),h.y-y)<1.8))found={x,y}}
  if(found){const h=build(found.x,found.y,n,'Cottage');h.stage=3;h.progress=0;homes.push(h)}}
 if(homes.length<13){
  for(let i=homes.length;i<13;i++){
   let found=null;
   for(let tries=0;tries<420&&!found;tries++){
    const a=tries*2.3999632297,d=6+((tries*.61803398875)%1)*6.5,x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d,ix=wrapXf(x)|0,iy=y|0;
    if(iy<3||iy>=H-3||!walk(x,y)||ter[iy*W+ix]<2||!sameLand(cx,cy,x,y))continue;
    if(Hs.some(h=>h.n===n.id&&hyW(dX(h.x,x),h.y-y)<1.8))continue;
    found={x,y};
   }
   if(found){const h=build(found.x,found.y,n,'Cottage');h.stage=3;h.progress=0;homes.push(h)}
  }
 }
 if(homes.length<13){Hs=Hs.filter(h=>h.n!==n.id);N[n.id]=null;return false}
 for(let i=0;i<50;i++){const h=homes[i%homes.length],a=Math.random()*Math.PI*2,r=.25+Math.random()*1.2,p=mkP(h.x+Math.cos(a)*r,h.y+Math.sin(a)*r,n.id);p.n=n.id;p.homeId=h.id;p.ageDays=ADULT_AGE_DAYS+30+Math.random()*150;p.sex=i%2?'female':'male';P.push(p)}
 n.nextBirthDay=day+260;n.pop=50;n.housingCapacity=homes.length*homeCapacityPerHouse(n);n.housingUsed=50;n.foundingHousingAllowance=50;n.nextBuildAttempt=day+8;n.nextSpecial=day+20;n.nextDistrictCheck=day+45;
 return true
}
// Used by Survival setup to seed neighbouring AI nations when requested.
window.WB_SPAWN_NPC_NATION=spawnNpcNation;
// Survival worlds begin with three independent neighbouring civilizations. They start neutral.
if(window.WB_NPC_COUNT==null)window.WB_NPC_COUNT=3;
let scenarioDone=false;
const go=$('tGo');if(go)go.addEventListener('click',()=>{
 scenarioDone=false;
 if(window.WB_LOADING_SAVE||!surv())return;
 // Wait until the base world-generation click handler has completed.
 setTimeout(()=>{
  if(scenarioDone||!surv())return;scenarioDone=true;
  window.WB_PLAYER=null;window.WB_SPAWNED=0;
  const count=Math.max(0,Math.min(6,+window.WB_NPC_COUNT||0));
  let made=0;for(let i=0;i<count;i++)if(spawnNpcNation())made++;
  // NPCs are created before the player starts placing people; they remain independent nations.
  window.WB_PLAYER=null;
  if(window.WBMode&&window.WBMode.apply)window.WBMode.apply();
  if(made)log(made+' neighbouring nations have settled the world.');
 },350);
});
// After the player nation is founded, apply the selected starting economy once.
setInterval(()=>{if(!surv())return;if(window.WB_PLAYER!=null)applyDifficulty()},500);

})();



/* Creative sandbox enforcement removed: Singleplayer is Survival-only. */



/* Town halls no longer auto-spawn starter buildings. */;



/* ===== Survival foundation: one player nation, healthy NPCs, local command protocol ===== */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const isSurvival=()=>window.WB_MODE==='survival';
 const LOCAL_PLAYER='local-player-1';
 const MAX_COMMANDS=256;
 function makeSession(id){
  return {protocol:1,id:id||('wb-'+Date.now().toString(36)+'-'+Math.floor(Math.random()*0xFFFFFF).toString(36)),
   transport:'none',authority:'local',localPlayerId:LOCAL_PLAYER,nextSeq:1,commands:[],
   record(type,nation,payload){
    if(!isSurvival()||!nation||nation.id!==window.WB_PLAYER)return null;
    const cmd={protocol:1,sessionId:this.id,seq:this.nextSeq++,day:typeof day==='number'?day:0,
     actor:this.localPlayerId,nationId:nation.id,nationKey:nation.networkId||null,
     type,payload:payload&&typeof payload==='object'?JSON.parse(JSON.stringify(payload)):{}};
    this.commands.push(cmd);if(this.commands.length>MAX_COMMANDS)this.commands.splice(0,this.commands.length-MAX_COMMANDS);
    return cmd;
   },
   snapshot(){return{protocol:this.protocol,id:this.id,transport:'none',authority:'local',localPlayerId:this.localPlayerId,nextSeq:this.nextSeq,commands:this.commands.slice(-MAX_COMMANDS)}},
   restore(data,playerId){
    if(data&&data.protocol===1){this.protocol=1;this.id=data.id||this.id;this.transport='none';this.authority='local';this.localPlayerId=data.localPlayerId||LOCAL_PLAYER;this.nextSeq=Math.max(1,data.nextSeq||1);this.commands=Array.isArray(data.commands)?data.commands.slice(-MAX_COMMANDS):[]}else{this.id='wb-load-'+Date.now().toString(36)+'-'+Math.floor(Math.random()*0xFFFFFF).toString(36);this.nextSeq=1;this.commands=[]}
    if(typeof N!=='undefined')N.forEach(n=>{if(!n)return;if(n.id===playerId){n.ownerId=this.localPlayerId;n.controlMode='manual';n.networkId=n.networkId||this.id+':nation:'+n.id}else{n.ownerId=n.ownerId||'ai:'+n.id;n.controlMode='ai';n.networkId=n.networkId||this.id+':nation:'+n.id}});
   }
  };
 }
 window.WB_SESSION=makeSession();
 window.WB_SESSION_API={record:(type,nation,payload)=>window.WB_SESSION.record(type,nation,payload)};

 function tagNation(n,isPlayer){
  if(!n)return n;
  n.networkId=n.networkId||window.WB_SESSION.id+':nation:'+n.id;
  n.ownerId=isPlayer?LOCAL_PLAYER:('ai:'+n.id);
  n.controlMode=isPlayer?'manual':'ai';
  n.isPlayerControlled=!!isPlayer;
  return n;
 }

 // NPC setup must never accidentally claim the first NPC as the human player's nation.
 if(typeof window.newNation==='function'){
  const createNation=window.newNation;
  window.newNation=function(){
   const priorPlayer=window.WB_PLAYER;
   const n=createNation.apply(this,arguments);
   const npc=!!window.WB_ALLOW_NEW_NATION;
   if(npc){window.WB_PLAYER=priorPlayer;tagNation(n,false);n.nextBuildAttempt=day+8;n.nextSpecial=day+20;n.nextDistrictCheck=day+45}
   else if(isSurvival()&&n){window.WB_PLAYER=n.id;tagNation(n,true);n.nextBuildAttempt=n.nextSpecial=n.nextDistrictCheck=1e9;
    window.WB_SESSION.record('nation.founded',n,{name:n.name})}
   else if(n)tagNation(n,false);
   return n;
  };
 }

 // The initial 50 people are the founding pool, not a 20-person cap.
 // Anyone placed after the first 10-person founding cluster joins that same nation.
 if(typeof window.useRaw==='function'){
  const useHuman=window.useRaw;
  window.useRaw=function(e,first){
   const before=typeof P!=='undefined'?P.length:0;
   const result=useHuman.apply(this,arguments);
   if(!isSurvival()||typeof P==='undefined')return result;
   const n=window.WB_PLAYER!=null&&typeof N!=='undefined'?N[window.WB_PLAYER]:null;
   const added=P.slice(before).filter(p=>p&&p.hp>0);
   if(added.length){
    if(n){
     for(const p of added){
      if(p.n&&p.n!==n.id)continue;
      p.n=n.id;p.ageDays=Math.max(p.ageDays||0,ADULT_AGE_DAYS+1);
      p.birthDay=typeof day==='number'?day:0;
      if(!assignHome(p,n))p.homeId=null;
     }
     n.nextBuildAttempt=n.nextSpecial=n.nextDistrictCheck=1e9;
    }
    window.WB_SESSION.record('people.placed',n,{people:added.map(p=>({id:p.id,x:+p.x.toFixed(2),y:+p.y.toFixed(2)}))});
   }
   return result;
  };
 }

 // A player capital must retain all 50 founders; no one is detached by the housing pass.
 const priorHousing=window.enforceHousing;
 if(typeof priorHousing==='function'){
  window.enforceHousing=function(n){
   if(isSurvival()&&n&&n.id===window.WB_PLAYER){
    n.nextBuildAttempt=n.nextSpecial=n.nextDistrictCheck=1e9;
   }
   return priorHousing.apply(this,arguments);
  };
 }

 // Journal the state-changing actions the local player takes. This is a local record only:
 // no socket, server, peer discovery, or multiplayer behavior is enabled.
 if(typeof window.build==='function'){
  const buildBase=window.build;
  window.build=function(x,y,n,type){
   const firstId=typeof nextBuildingId==='number'?nextBuildingId:0;
   const h=buildBase.apply(this,arguments);
   if(isSurvival()&&n&&n.id===window.WB_PLAYER){
    const created=typeof Hs!=='undefined'?Hs.filter(b=>b&&b.id>=firstId&&b.n===n.id):[h];
    created.forEach(b=>window.WB_SESSION.record('building.completed',n,{buildingId:b.id,type:b.type,x:b.x,y:b.y}));
   }
   return h;
  };
 }
 if(typeof window.research==='function'){
  const researchBase=window.research;
  window.research=function(n,id,free){
   const ok=researchBase.apply(this,arguments);
   if(ok&&isSurvival()&&n&&n.id===window.WB_PLAYER&&!free)window.WB_SESSION.record('research.completed',n,{technology:id});
   return ok;
  };
 }
 if(typeof window.addRally==='function'){
  const rallyBase=window.addRally;
  window.addRally=function(n,x,y){
   const r=rallyBase.apply(this,arguments);
   if(isSurvival()&&n&&n.id===window.WB_PLAYER)window.WB_SESSION.record('army.rally-set',n,{rallyId:r.id,x:r.x,y:r.y});
   return r;
  };
 }
 document.addEventListener('click',e=>{
  if(!isSurvival())return;
  const n=typeof N!=='undefined'&&window.WB_PLAYER!=null?N[window.WB_PLAYER]:null;
  if(!n)return;
  const action=e.target.closest('#wbBuilder [data-act]');
  if(action&&action.dataset.act==='era')window.WB_SESSION.record('era.advance-requested',n,{from:n.era,to:n.era+1});
  if(action&&action.dataset.act==='veh')window.WB_SESSION.record('vehicle.deploy-requested',n,{kind:action.dataset.v});
  const war=e.target.closest('#rp [data-w]');
  if(war)window.WB_SESSION.record('diplomacy.war-toggle-requested',n,{targetNationId:+war.dataset.w});
  const dip=e.target.closest('#rp [data-dip]');
  if(dip){const [relation,target]=dip.dataset.dip.split(':');window.WB_SESSION.record('diplomacy.relation-requested',n,{relation,targetNationId:+target})}
 },true);

 // Preserve the founding cap across fresh worlds; NPC count is bounded by the title-screen selector.
 const startNewWorld=()=>{window.WB_SESSION=makeSession();window.WB_PLAYER=null;window.WB_SPAWNED=0};
 const go=$('tGo');if(go)go.addEventListener('click',()=>{if(!window.WB_LOADING_SAVE)setTimeout(startNewWorld,0)});
 // Keep the player nation explicitly manual and every other nation explicitly AI-owned.
 setInterval(()=>{
  if(!isSurvival()||typeof N==='undefined')return;
  N.forEach(n=>{
   if(!n)return;
   if(n.id===window.WB_PLAYER){
    tagNation(n,true);n.nextBuildAttempt=n.nextSpecial=n.nextDistrictCheck=1e9;
    // Sweep any founders who were placed just outside the initial founding cluster into the same nation.
    const stragglers=P.filter(p=>p&&p.hp>0&&!p.n);
    for(const p of stragglers){p.n=n.id;p.ageDays=Math.max(p.ageDays||0,ADULT_AGE_DAYS+1);if(!assignHome(p,n))p.homeId=null}
   }else if(!n.ownerId||n.ownerId===LOCAL_PLAYER){tagNation(n,false)}
  });
 },900);
})();



(function(){'use strict';
/* Survival founding: the player chooses the capital site after gathering the founding group. */
const $=id=>document.getElementById(id),surv=()=>window.WB_MODE==='survival';
let pending=null,armed=false;
const css=document.createElement('style');css.textContent=`#wbFoundingChoice{position:fixed;z-index:10020;left:50%;top:18px;transform:translateX(-50%);width:min(520px,calc(100vw - 28px));padding:12px 15px;background:#302f25;border:4px solid #090a07;box-shadow:inset 0 0 0 2px #77704b,0 5px 18px #000b;color:#f4e7b9;font:400 9px/1.7 var(--px);display:none;text-align:center;pointer-events:none}#wbFoundingChoice b{color:#ffd65a}#wbFoundingChoice small{display:block;color:#c4c09d;font:400 8px/1.6 var(--px);margin-top:4px}`;document.head.appendChild(css);
const panel=document.createElement('div');panel.id='wbFoundingChoice';panel.innerHTML='<b>CHOOSE YOUR CAPITAL LOCATION</b><small>Your people are placed. Click suitable open land to found your nation, or switch back to Human to place more people first.</small>';document.body.appendChild(panel);
function cluster(){
 if(!surv()||window.WB_PLAYER!=null||!Array.isArray(P))return;
 // Rebuild the founding group every scan so people added after the first ten are included.
 if(tool!=='pan'){
  pending=null;armed=false;panel.style.display='none';window.WB_FOUNDING_PENDING=false;return;
 }
 const free=P.filter(p=>p&&p.hp>0&&!p.n&&!p.s);
 if(free.length>=10){pending=free.slice();armed=true;panel.style.display='block';window.WB_FOUNDING_PENDING=true;}
 else{pending=null;armed=false;panel.style.display='none';window.WB_FOUNDING_PENDING=false;}
}
function validSite(x,y){
 const ix=((x|0)%W+W)%W,iy=y|0;if(iy<4||iy>=H-4)return{ok:false,why:'Choose land away from the edge of the map.'};
 if(typeof walk==='function'&&!walk(x,y))return{ok:false,why:'Choose open, buildable land.'};
 if(typeof ter!=='undefined'&&ter[iy*W+ix]<2)return{ok:false,why:'Your capital must be placed on land.'};
 if(typeof Hs!=='undefined'&&Hs.some(h=>Math.hypot((((h.x-x)+W/2)%W+W)%W-W/2,h.y-y)<4))return{ok:false,why:'That area is too close to another settlement. Choose another site.'};
 const settlers=P.filter(p=>p&&p.hp>0&&!p.n&&!p.s).length;const homeCount=Math.max(13,Math.ceil(settlers/Math.max(1,homeCapacityPerHouse({era:0}))));
 const sites=typeof findFoundingHomeSites==='function'?findFoundingHomeSites(x,y,homeCount):null;
 if(!sites||sites.length<homeCount)return{ok:false,why:'There is not enough suitable land nearby for homes for everyone you placed. Try a wider, flatter area.'};
 return{ok:true,sites};
}
function worldPoint(e){const r=cv.getBoundingClientRect();return{x:wrapXf(((e.clientX-r.left)*cv.width/r.width)/z+cam.x),y:((e.clientY-r.top)*cv.height/r.height)/z+cam.y}}
function foundAt(x,y){
 const v=validSite(x,y);if(!v.ok){if(typeof log==='function')log(v.why);return false}
 const settlers=P.filter(p=>p&&p.hp>0&&!p.n&&!p.s);if(settlers.length<10){panel.style.display='none';pending=null;armed=false;window.WB_FOUNDING_PENDING=false;return false}
 let n;try{n=window.newNation()}catch(e){if(typeof log==='function')log('Could not establish a nation at this location.');return false}
 if(!n)return false;
 n._foundingHomeSites=v.sites;
 const hall=build(x,y,n,'Town Hall');hall.stage=3;hall.progress=0;
 const homes=v.sites.map(site=>{const h=build(site.x,site.y,n,'Cottage');h.stage=3;h.progress=0;return h});
 delete n._foundingHomeSites;
 settlers.forEach((q,i)=>{q.n=n.id;q.homeId=homes[Math.floor(i/homeCapacityPerHouse(n))].id;q.sex=q.sex||(i%2===0?'male':'female');q.ageDays=Math.max(ADULT_AGE_DAYS+1,q.ageDays||300);q.lifeExpectancy=Math.max(q.lifeExpectancy||MIN_LIFESPAN_DAYS,q.ageDays+250);q.motherId=null;q.fatherId=null});
 n.nextBirthDay=day+200;n.pop=settlers.length;n.housingCapacity=homes.length*homeCapacityPerHouse(n);n.housingUsed=settlers.length;n.foundingHousingAllowance=settlers.length;
 window.WB_PLAYER=n.id; n.nextBuildAttempt=n.nextSpecial=n.nextDistrictCheck=1e9; n.stock.wood+=12;n.stock.stone+=8;n.stock.iron+=4;n.stock.gold+=6;
 if(window.WB_SESSION&&window.WB_SESSION.record)window.WB_SESSION.record('nation.founded',n,{name:n.name,x:+x.toFixed(2),y:+y.toFixed(2)});
 window.WB_SPAWNED=Math.max(window.WB_SPAWNED||0,P.length);
 pending=null;armed=false;window.WB_FOUNDING_PENDING=false;panel.style.display='none';
 if(window.WBMode&&window.WBMode.updHud)window.WBMode.updHud();
 if(typeof log==='function'){log('You chose the homeland for '+n.name+'. Your nation was founded with '+settlers.length+' settlers.');log('Your capital begins with '+homes.length+' homes, a farm and a granary.');}
 if(typeof pnl==='function')pnl(1);return true;
}
// Scan periodically so the founding prompt appears as soon as ten settlers are gathered.
setInterval(cluster,450);
let press=null;
window.addEventListener('pointerdown',e=>{if(armed&&surv()&&e.target===cv&&e.button===0)press={x:e.clientX,y:e.clientY};},true);
window.addEventListener('pointerup',e=>{
 if(!armed||!surv()||e.target!==cv||e.button!==0||!press)return;
 const moved=Math.hypot(e.clientX-press.x,e.clientY-press.y);press=null;
 if(moved<6){e.preventDefault();e.stopImmediatePropagation();const p=worldPoint(e);foundAt(p.x,p.y)}
},true);
window.WBFounding={cancel(){pending=null;armed=false;window.WB_FOUNDING_PENDING=false;panel.style.display='none'},get pending(){return !!pending}};
})();



/* ===== Survival: consolidated building families + individual upgrades ===== */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const homes=['Cottage','Manor','Worker Housing','Apartment'];
 const families=[
  {id:'home',name:'Housing',desc:'Provides homes for your growing population. Housing capacity rises with each age.',build:n=>homes[n.era]||'Cottage',match:t=>homes.includes(t),upgrade:null},
  {id:'farm',name:'Farm',desc:'Produces food. Irrigation, machinery and automation improve its output.',build:n=>n.era>=3?'Automated Farm':n.era>=2?'Mechanized Farm':'Farm',match:t=>/^(Farm|Mechanized Farm|Automated Farm)$/.test(t),tiers:[['Farm',0,[]],['Mechanized Farm',2,['steam']],['Automated Farm',3,['automation']]],costs:[{wood:5,stone:3,iron:2},{wood:9,iron:5,gold:2}]},
  {id:'forestry',name:'Forestry Yard',desc:'Workers harvest timber. Upgrade it into a Sawmill for stronger, more efficient production.',build:n=>n.era>=1?'Sawmill':'Lumber Camp',match:t=>t==='Lumber Camp'||t==='Sawmill',tiers:[['Lumber Camp',0,[]],['Sawmill',1,['masonry']]],costs:[{wood:7,iron:2}]},
  {id:'quarry',name:'Quarry',desc:'Extracts stone from the surrounding land. Essential for stronger buildings.',build:n=>'Quarry',match:t=>t==='Quarry'},
  {id:'workshop',name:'Workshop',desc:'Turns raw materials into tools and military equipment. Develops from a Blacksmith into Ironworks and later a Factory.',build:n=>n.era>=2&&hasTech(n,'steam')?'Factory':n.era>=1?'Ironworks':'Blacksmith',match:t=>['Blacksmith','Ironworks','Factory'].includes(t),tiers:[['Blacksmith',0,[]],['Ironworks',1,['smithing']],['Factory',2,['steam']]],costs:[{wood:8,stone:5,iron:4},{wood:12,stone:8,iron:8}]},
  {id:'market',name:'Market',desc:'Generates gold and supports trade. Upgrade it into a Trading Post to strengthen commerce.',build:n=>n.era>=1?'Trading Post':'Market',match:t=>t==='Market'||t==='Trading Post',tiers:[['Market',0,[]],['Trading Post',1,['trade']]],costs:[{wood:8,stone:5,gold:2}]},
  {id:'barracks',name:'Barracks',desc:'Trains and supports your army. Fortifications allow an upgrade into a defensive Castle.',build:n=>'Barracks',match:t=>t==='Barracks'||t==='Castle',tiers:[['Barracks',0,[]],['Castle',1,['fortification']]],costs:[{wood:9,stone:10,iron:5}]},
  {id:'academy',name:'Academy',desc:'Supports learning and advanced research. Develops into a Research Lab in the modern age.',build:n=>n.era>=3?'Research Lab':'University',match:t=>t==='University'||t==='Research Lab',tiers:[['University',2,[]],['Research Lab',3,['computing']]],costs:[{wood:10,stone:8,gold:6}]},
  {id:'hospital',name:'Hospital',desc:'Improves public health and helps your population thrive.',build:n=>'Hospital',match:t=>t==='Hospital'},
  {id:'granary',name:'Granary',desc:'A dedicated food storehouse that supports your settlement’s food economy.',build:n=>'Granary',match:t=>t==='Granary'},
  {id:'town',name:'New Town',desc:'Establishes a connected settlement or colony with its own local center.',build:n=>'District Hall',match:t=>t==='District Hall'}
 ];
 const extras=[
  ['Rail Depot',2,['rail'],'Connects settlements and improves long-distance movement.'],
  ['Power Plant',2,['electricity'],'Provides electrical power for advanced industry.'],
  ['City Hall',2,[],'An advanced civic center for a growing city.'],
  ['Capital Complex',3,[],'A major modern capital landmark for your nation.']
 ];
 const specials=[
  ['Harbor','shipbuilding','A coastal shipyard for building ships and sending settlers overseas.'],
  ['Garage','engine','Builds and maintains land vehicles.'],['Arms Factory','engine','Produces advanced military equipment.'],
  ['Airport','aviation','Enables aircraft operations and air power.'],['Nuclear Plant','nuclear','Generates advanced power using uranium.'],
  ['Space Administration','rocketry','Coordinates your nation’s space program.'],['Spacecraft Factory','rocketry','Constructs spacecraft for the space program.'],['Launch Pad','spaceflight','Launches spacecraft once the program is established.']
 ];
 const BUILD_COSTS={Farm:{wood:3,stone:1},'Lumber Camp':{wood:4},Quarry:{wood:3},Blacksmith:{wood:4,stone:3},Market:{wood:5,stone:2},Manor:{wood:7,stone:4},Granary:{wood:4,stone:2},Sawmill:{wood:6,iron:1},Ironworks:{wood:6,stone:4,iron:3},Barracks:{wood:5,stone:5,iron:2},'Trading Post':{wood:5,stone:3},Castle:{wood:10,stone:12,iron:4},'Mechanized Farm':{wood:8,iron:4},Factory:{wood:10,stone:6,iron:8},'Rail Depot':{wood:8,stone:8,iron:6},University:{wood:8,stone:6,gold:5},Hospital:{wood:7,stone:7,gold:4},'City Hall':{wood:10,stone:10,gold:5},'Automated Farm':{wood:12,iron:8,gold:5},'Power Plant':{wood:10,stone:10,iron:10},'Research Lab':{wood:8,stone:8,iron:8,gold:10},Airport:{wood:12,stone:8,iron:12,gold:8},'Capital Complex':{wood:14,stone:14,iron:10,gold:15},Cottage:{wood:5,stone:2},'Worker Housing':{wood:5,stone:3},Apartment:{wood:8,stone:6},'District Hall':{wood:12,stone:10,gold:3}};
 const priceOf=(type,n)=>{if(typeof SPECIAL_COST!=='undefined'&&SPECIAL_COST[type])return SPECIAL_COST[type];return BUILD_COSTS[type]||buildingCost(type,n,{})};
 const upgradeCost=(fam,index,n)=>{const c=(fam.costs||[])[index-1]||{wood:8,stone:6,iron:3};const scale=1+Math.max(0,n.era-1)*.25;return Object.fromEntries(Object.entries(c).map(([k,v])=>[k,Math.ceil(v*scale)]))};
 const canTier=(n,t)=>n.era>=t[1]&&t[2].every(x=>hasTech(n,x));
 const resText=c=>Object.entries(c).map(([k,v])=>v+' '+k).join(' · ');
 const enough=(n,c)=>Object.entries(c).every(([k,v])=>(n.stock[k]||0)>=v);
 const currentTier=f=>f.tiers.findIndex(t=>t[0]===f.type);
 function upgradeOne(n,h,f){
  if(!h||h.stage<2||h.n!==n.id)return;
  const idx=f.tiers.findIndex(t=>t[0]===h.type);if(idx<0||idx>=f.tiers.length-1)return;
  const next=f.tiers[idx+1];if(!canTier(n,next)){log('Research the required technology and advance your age before this upgrade.');return}
  const cost=upgradeCost(f,idx+1,n);if(!enough(n,cost)){log('Not enough resources. Upgrade requires '+resText(cost)+'.');return}
  Object.entries(cost).forEach(([k,v])=>n.stock[k]-=v);
  const old=h.type;h.type=next[0];h.kind=h.type.toLowerCase().replace(/[^a-z]/g,'');h.level=(h.level||1)+1;h.upgradedFrom=old;
  if(window.WB_SESSION&&window.WB_SESSION.record)window.WB_SESSION.record('building.upgraded',n,{buildingId:h.id,from:old,to:h.type,level:h.level});
  log((f.name||old)+' upgraded: '+old+' → '+h.type+'.');
  if(window.WBNation&&window.WBNation.render)window.WBNation.render(true);
  refresh(true);
 }
 function refresh(force){
  const host=$('wbBuilder');if(!host||host.style.display==='none'||!window.WB_PLAYER||!N[window.WB_PLAYER])return;
  const n=N[window.WB_PLAYER];if(active!==n.id)return;
  const headings=[...host.querySelectorAll('h4')],bh=headings.find(x=>x.textContent.trim()==='BUILD');if(!bh)return;
  const oldGrid=bh.nextElementSibling;if(!oldGrid||!oldGrid.classList.contains('grid'))return;
  const minAge={barracks:0,academy:2,hospital:1,granary:1};
  const available=families.filter(f=>(f.id!=='home'||n.pop>0)&&n.era>=(minAge[f.id]||0));
  let html='';
  for(const f of available){
   const type=f.build(n),built=Hs.filter(h=>h.n===n.id&&h.stage>=2&&f.match(h.type));
   const isHome=f.id==='home';
   const cost=priceOf(type,n);
   const blocked=isHome?false:(!enough(n,cost));
   html+='<button class="bb'+(blocked?' lack':'')+'" data-act="build" data-v="'+type+'" title="'+f.desc+'"><b>'+f.name+'</b><small>'+f.desc+'</small><span class="cs">'+resText(cost)+'</span>'+(built.length?'<small>'+built.length+' built</small>':'')+'</button>';
  }
  const extraHtml=extras.filter(([t,age,req])=>n.era>=age&&req.every(x=>hasTech(n,x))).map(([t,age,req,desc])=>{const cost=priceOf(t,n);return '<button class="bb'+(!enough(n,cost)?' lack':'')+'" data-act="build" data-v="'+t+'" title="'+desc+'"><b>'+t+'</b><small>'+desc+'</small><span class="cs">'+resText(cost)+'</span></button>'}).join('');
  const lm=landmarkFor(n),lmBuilt=Hs.some(h=>h.n===n.id&&h.type===lm);
  const landmarkHtml=lm&&!lmBuilt?'<button class="bb" data-act="build" data-v="'+lm+'" title="A unique cultural landmark that reflects your nation’s identity."><b>'+lm+'</b><small>Your culture’s unique landmark. Provides a lasting national bonus.</small><span class="cs">'+resText(buildingCost(lm,n,{}))+'</span></button>':'';
  const specialHtml=specials.filter(([t,tech])=>hasTech(n,tech)).map(([t,tech,desc])=>{
   let note='';if(t==='Spacecraft Factory'&&!Hs.some(h=>h.n===n.id&&h.type==='Space Administration'&&h.stage>=2))note='Requires Space Administration';
   if(t==='Launch Pad'&&!Hs.some(h=>h.n===n.id&&h.type==='Spacecraft Factory'&&h.stage>=2))note='Requires Spacecraft Factory';
   const cost=priceOf(t,n);
   return '<button class="bb'+(!enough(n,cost)||note?' lack':'')+'" data-act="build" data-v="'+t+'" title="'+desc+'"><b>'+t+'</b><small>'+desc+'</small><span class="cs">'+resText(cost)+'</span>'+(note?'<small>'+note+'</small>':'')+'</button>';
  }).join('');
  let upgrades='';
  for(const f of families.filter(x=>x.tiers)){
   for(const h of Hs.filter(h=>h.n===n.id&&h.stage>=2&&f.match(h.type))){
    const idx=f.tiers.findIndex(t=>t[0]===h.type),next=f.tiers[idx+1];if(!next)continue;
    const ok=canTier(n,next),cost=upgradeCost(f,idx+1,n),afford=enough(n,cost);
    upgrades+='<button class="bb'+(ok&&afford?'':' lack')+'" data-act="upgrade" data-id="'+h.id+'" title="'+f.desc+'"><b>Upgrade '+f.name+' '+(['I','II','III','IV','V'][idx]||String(idx+1))+'</b><small>'+h.type+' → '+next[0]+(ok?'':' · locked by research')+'</small><span class="cs">'+resText(cost)+'</span></button>';
   }
  }
  const wrap=document.createElement('div');wrap.className='grid';wrap.innerHTML='<h5>CORE BUILDINGS</h5><div class="grid">'+html+'</div>'+(extraHtml||landmarkHtml||specialHtml?'<h5>ADVANCED & CULTURAL</h5><div class="grid">'+extraHtml+landmarkHtml+specialHtml+'</div>':'')+(upgrades?'<h5>BUILDING UPGRADES</h5><small>Upgrade completed buildings individually. Each upgrade keeps its location and identity.</small><div class="grid">'+upgrades+'</div>':'<small>Complete buildings to unlock individual upgrade options.</small>');
  oldGrid.replaceWith(wrap);
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('#wbBuilder [data-act="upgrade"]');if(!b)return;
  const n=N[window.WB_PLAYER];if(!n)return;
  const h=Hs.find(x=>x.id===+b.dataset.id&&x.n===n.id);if(!h)return;
  const f=families.find(x=>x.tiers&&x.match(h.type));if(f)upgradeOne(n,h,f);
 });
 // The base Survival renderer calls this directly after it paints the panel.
 // No polling: a second timer was racing the legacy renderer and caused flicker.
 window.WB_RENDER_BUILDING_FAMILIES=refresh;
 document.addEventListener('click',e=>{if(e.target.closest('#wbBuilder [data-act="build"]'))setTimeout(()=>refresh(true),30)});
 window.WB_BUILDING_FAMILIES=families.map(f=>({id:f.id,name:f.name,description:f.desc}));
})();



/* ===== Survival player guidance: optional milestone checklist ===== */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const panel=$('rp');
 if(!panel)return;
 const guide=document.createElement('section');
 guide.id='wbMilestones';
 guide.innerHTML='<div class="wbm-head"><div><b>SUGGESTED ACTIONS</b><small id="wbm-count">Your next goals</small></div><button type="button" id="wbm-toggle" aria-expanded="true" aria-controls="wbm-body">HIDE</button></div><div id="wbm-body" class="wbm-body"></div>';
 const nl=$('nl'),firstHeading=panel.querySelector('h3');
 if(firstHeading)panel.insertBefore(guide,firstHeading);else if(nl)panel.insertBefore(guide,nl);
 const style=document.createElement('style');
 style.textContent=`
 #wbMilestones{margin:7px 0 12px;padding:8px;background:var(--pn2,rgba(38,56,46,.92));border:1px solid var(--bd,#796849);color:var(--tx,#f4ebd0);font:inherit}
 #wbMilestones .wbm-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
 #wbMilestones .wbm-head b{display:block;color:var(--ac,#e8b85d);font-size:10px;letter-spacing:.08em}
 #wbMilestones .wbm-head small{display:block;opacity:.75;margin-top:2px;font-size:9px}
 #wbMilestones button{font:inherit;font-size:9px;padding:4px 7px;cursor:pointer}
 #wbMilestones .wbm-body{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin-top:8px}
 #wbMilestones .wbm-item{display:flex;gap:6px;align-items:flex-start;padding:5px;background:rgba(0,0,0,.14);border:1px solid rgba(160,145,105,.22);font-size:9px;line-height:1.4}
 #wbMilestones .wbm-mark{flex:0 0 14px;width:14px;height:14px;display:grid;place-items:center;border:1px solid var(--bd,#796849);color:#9be37a;font-weight:bold}
 #wbMilestones .wbm-item.done .wbm-mark{background:rgba(110,170,90,.18);border-color:#789b60}
 #wbMilestones .wbm-item b{display:block;font-size:9px;color:var(--tx,#f4ebd0)}
 #wbMilestones .wbm-item i{font-style:normal;color:var(--ac,#e8b85d);float:right}
 #wbMilestones .wbm-item small{display:block;opacity:.72;font-size:8px;margin-top:2px}
 #wbMilestones .wbm-empty{font-size:9px;line-height:1.6;opacity:.85}
 @media(max-width:520px){#wbMilestones .wbm-body{grid-template-columns:1fr}}
 `;
 document.head.appendChild(style);
 const body=$('wbm-body'),count=$('wbm-count'),toggle=$('wbm-toggle');
 let collapsed=false,lastKey='';
 toggle.addEventListener('click',()=>{collapsed=!collapsed;body.style.display=collapsed?'none':'grid';toggle.textContent=collapsed?'SHOW':'HIDE';toggle.setAttribute('aria-expanded',String(!collapsed))});
 const has=(n,names)=>Hs.some(h=>h&&h.n===n.id&&h.stage>=2&&names.includes(h.type));
 function render(){
  const survival=window.WB_MODE==='survival';
  guide.style.display=survival?'block':'none';
  if(!survival)return;
  const id=window.WB_PLAYER,n=id&&typeof N!=='undefined'?N[id]:null;
  if(!n){
   const free=typeof P!=='undefined'?P.filter(p=>p&&p.hp>0&&!p.n).length:0;
   const msg=free>=10?'Place at least 10 settlers close together on suitable land. You will then choose the exact location for your capital.':'Your starting settlers are gathering. Place at least 10 people close together on suitable land to begin founding.';
   const key='unfounded|'+msg;
   if(key!==lastKey){lastKey=key;count.textContent='First objective · establish a homeland';body.innerHTML='<div class="wbm-empty">'+msg+'</div>'}
   return;
  }
  const housing=typeof housingCapacity==='function'?housingCapacity(n):(+n.housingCapacity||0);
  const settlements=(n.districts||[]).filter(h=>h&&Hs.includes(h)).length+1;
  const cnt=names=>Hs.filter(h=>h&&h.n===n.id&&h.stage>=2&&names.includes(h.type)).length;
  const st=k=>Math.floor((n.stock&&n.stock[k])||0),techs=n.unlocked?n.unlocked.size:0,era=n.era||0;
  const FARMS=['Farm','Mechanized Farm','Automated Farm'],FORGE=['Blacksmith','Ironworks','Factory'];
  // [title, hint, current, target, group] — shown in order; first unfinished goals are "active"
  const C=window.WB_CONQ||{};
  const goals=[
   ['Farms','Build 2 farms',cnt(FARMS),2],
   ['Barracks','Build a Barracks',cnt(['Barracks','Castle']),1],
   ['Blacksmith','Build a Blacksmith',cnt(FORGE),1],
   ['Army','Train 25 soldiers',n.sol||0,25],
   ['Citizens','Reach 80 citizens',n.pop,80],
   ['Expand','Found a 2nd settlement',settlements,2],
   ['Research','Unlock 4 technologies',techs,4],
   ['Garage','Build a Garage for vehicles',cnt(['Garage','Factory']),1],
   ['Conquest','Destroy rival nations',C.dead||0,Math.max(1,C.total||1)]
  ].map(g=>({t:g[0],h:g[1],c:Math.max(0,g[2]),m:g[3],k:g[4],d:g[2]>=g[3]}));
  const done=goals.filter(g=>g.d).length,active=goals.filter(g=>!g.d).slice(0,4);window.WB_GOALS=active;
  const key=n.id+'|'+goals.map(g=>g.d?1:0).join('')+'|'+active.map(g=>Math.floor(g.c)).join(',');
  if(key===lastKey)return;lastKey=key;
  count.textContent=done+'/'+goals.length+' complete · '+(active.length?'next: '+active[0].t:'all goals achieved');
  const fmt=g=>g.k==='pct'?Math.min(100,Math.round(g.c))+'%':Math.min(Math.floor(g.c),g.m)+'/'+g.m;
  const row=g=>'<div class="wbm-item '+(g.d?'done':'')+'"><span class="wbm-mark">'+(g.d?'✓':'·')+'</span><span><b>'+g.t+(g.d?'':' <i>'+fmt(g)+'</i>')+'</b><small>'+g.h+'</small>'+(g.d?'':'<em style="display:block;height:3px;margin-top:3px;background:rgba(0,0,0,.35)"><u style="display:block;height:100%;width:'+Math.min(100,g.c/g.m*100)+'%;background:var(--ac,#e8b85d)"></u></em>')+'</span></div>';
  body.innerHTML=active.map(row).join('')+(done?'<div class="wbm-empty" style="grid-column:1/-1">Completed: '+goals.filter(g=>g.d).map(g=>g.t).join(' · ')+'</div>':'');
 }
 const base=window.pnl;
 if(typeof base==='function')window.pnl=function(){const out=base.apply(this,arguments);render();return out};
 document.addEventListener('click',e=>{if(e.target.closest('#wbBuilder,#nd,#nl'))setTimeout(render,80);if(e.target.closest('#tMode'))setTimeout(render,0)});
 document.addEventListener('change',e=>{if(e.target.closest('#wbBuilder'))setTimeout(render,80)});
 render();
})();


/* ===== War tab: sword icon, rally + war powers (stances, levy, elite, battle cry, medics, war/peace) ===== */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const surv=()=>window.WB_MODE==='survival';
 // ---- pixel art (24x24, same flat palette as the other tool icons) ----
 const R=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
 const diag=(x0,y0,n,dx,dy,w,h,c)=>{let s='';for(let k=0;k<n;k++)s+=R(x0+k*dx,y0+k*dy,w,h,c);return s};
 const sword=
  diag(17,1,9,-2,2,4,3,'#dfe6e6')+diag(19,3,8,-2,2,2,3,'#9aa7a6')+
  R(5,15,10,3,'#c8892f')+diag(3,13,3,2,2,3,3,'#e4a43b')+
  R(3,17,3,3,'#8a5a2b')+R(1,19,3,3,'#8a5a2b')+R(0,21,3,3,'#e4a43b');
 const ART={
  w_sword:sword,
  w_hold:R(5,3,14,3,'#cfd6d6')+R(4,5,16,10,'#3f6fb5')+R(6,14,12,3,'#3f6fb5')+R(9,17,6,3,'#3f6fb5')+R(11,20,2,2,'#3f6fb5')+R(11,5,2,13,'#e4a43b')+R(5,9,14,2,'#e4a43b'),
  w_hunt:R(11,1,2,17,'#d8c7a1')+R(9,3,6,2,'#cfd6d6')+R(10,0,4,3,'#dfe6e6')+R(7,18,10,2,'#8a5a2b')+R(5,8,3,2,'#df573e')+R(16,8,3,2,'#df573e')+R(8,10,2,2,'#df573e')+R(14,10,2,2,'#df573e'),
  w_push:R(2,9,12,6,'#df573e')+R(14,5,3,14,'#df573e')+R(17,7,3,10,'#df573e')+R(20,9,2,6,'#df573e')+R(3,10,9,1,'#f5c36a'),
  w_levy:R(3,11,18,3,'#8a5a2b')+R(4,4,3,9,'#cfd6d6')+R(10,4,3,9,'#cfd6d6')+R(16,4,3,9,'#cfd6d6')+R(10,14,3,8,'#8a5a2b')+R(4,2,3,3,'#dfe6e6')+R(10,2,3,3,'#dfe6e6')+R(16,2,3,3,'#dfe6e6'),
  w_elite:R(5,6,14,12,'#9aa7a6')+R(7,4,10,3,'#cfd6d6')+R(9,9,6,3,'#29352d')+R(11,12,2,6,'#29352d')+R(10,0,4,5,'#df573e')+R(8,17,8,3,'#e4a43b'),
  w_cry:R(2,10,6,5,'#d8bd72')+R(8,8,6,9,'#e4a43b')+R(14,5,5,15,'#c8892f')+R(19,3,3,3,'#f5e39d')+R(19,10,3,3,'#f5e39d')+R(19,17,3,3,'#f5e39d'),
  w_medic:R(3,3,18,18,'#e7ddbd')+R(9,5,6,14,'#df573e')+R(5,9,14,6,'#df573e'),
  w_war:diag(3,2,9,2,2,4,3,'#dfe6e6')+diag(17,2,9,-2,2,4,3,'#dfe6e6')+R(9,19,6,3,'#8a5a2b')+R(2,17,5,3,'#e4a43b')+R(17,17,5,3,'#e4a43b')+R(9,11,6,3,'#df573e'),
  w_peace:R(5,2,3,20,'#d8c7a1')+R(8,3,12,9,'#f1ede0')+R(8,9,12,3,'#cfd6d6')+R(10,5,6,2,'#cfd6d6')
 };
 Object.assign(TOOL_ART,ART);
 const NAMES={
  w_hold:'Hold: army stays near the rally flag',
  w_hunt:'Hunt: army engages enemies it finds (default)',
  w_push:'Push: idle army marches on enemy towns',
  w_levy:'Levy: draft 8 citizens (10 food, 5 gold)',
  w_elite:'Elite Guard: upgrade 5 soldiers (16 iron, 12 gold)',
  w_cry:'Battle Cry: +30% army damage (15 gold, 10 food)',
  w_medic:'Medics: heal army 50% (12 gold, 8 food)',
  w_war:'War: click a rival nation on the map',
  w_peace:'Peace: click a rival nation on the map'
 };
 Object.assign(TOOL_NAME,NAMES);TOOL_NAME.rally='Rally flag: plant where your army gathers';
 // ---- tab ----
 const races=TABS.find(t=>t[0]==='races');if(races)races[3]=races[3].map(g=>g.filter(x=>x!=='rally')).filter(g=>g.length);
 const ni=TABS.findIndex(t=>t[0]==='nations');
 TABS.splice(ni<0?TABS.length:ni,0,['war','War','w_sword',[['rally','w_hold','w_hunt','w_push'],['w_levy','w_elite','w_cry','w_medic'],['w_war','w_peace']]]);
 const tabsEl=$('tabs');
 tabsEl.innerHTML=TABS.filter(t=>t[0]!=='powers').map(t=>'<button class="tab'+(t[0]==curTab?' on':'')+'" data-tab="'+t[0]+'" title="'+t[1]+'">'+(t[2]?toolSvg(t[2]):DOTS)+'</button>').join('');
 // ---- actions ----
 const COST={levy:{food:10,gold:5},elite:{iron:16,gold:12},cry:{gold:15,food:10},medic:{gold:12,food:8}};
 const afford=(n,c)=>Object.entries(c).every(([k,v])=>(n.stock[k]||0)>=v);
 const pay=(n,c)=>Object.entries(c).forEach(([k,v])=>n.stock[k]-=v);
 const cd=(n,k)=>Math.max(0,(n['_wc_'+k]||0)-day);
 const army=n=>P.filter(p=>p&&p.hp>0&&p.n===n.id&&p.s);
 const say=m=>{try{toast(m)}catch(e){}log(m)};
 const mine=()=>{const id=surv()?window.WB_PLAYER:active;const n=id!=null?N[id]:null;if(!n)say(surv()?'Found your nation first.':'Select a nation first.');return n};
 function markStance(){const n=surv()?N[window.WB_PLAYER]:N[active],s=(n&&n._stance)||'hunt';document.querySelectorAll('#tb [data-t^="w_"]').forEach(b=>{const t=b.dataset.t;if(t==='w_hold'||t==='w_hunt'||t==='w_push')b.classList.toggle('on',t==='w_'+s)})}
 function run(t){
  const n=mine();if(!n)return;const a=army(n);
  if(t==='w_hold'||t==='w_hunt'||t==='w_push'){n._stance=t.slice(2);say(n.name+' army stance: '+t.slice(2).toUpperCase()+'.')}
  else if(t==='w_levy'){if(!afford(n,COST.levy))return say('Levy needs 10 food and 5 gold.');const pool=P.filter(p=>p&&p.hp>0&&p.n===n.id&&!p.s&&p.ageDays>=ADULT_AGE_DAYS).slice(0,8);if(pool.length<2||n.pop-pool.length<10)return say('Not enough citizens to levy safely.');pay(n,COST.levy);pool.forEach(p=>{soldier(p,0);p.ox=(Math.random()-.5)*2.4;p.oy=(Math.random()-.5)*2.4});say(n.name+' levies '+pool.length+' citizens into the army.')}
  else if(t==='w_elite'){if(!afford(n,COST.elite))return say('Elite Guard needs 16 iron and 12 gold.');const pool=a.filter(p=>!p.u).slice(0,5);if(!pool.length)return say('Train regular soldiers first.');pay(n,COST.elite);pool.forEach(p=>soldier(p,1));say(n.name+' raises '+pool.length+' elite guards.')}
  else if(t==='w_cry'){if(cd(n,'cry'))return say('Battle Cry is recovering.');if(!afford(n,COST.cry))return say('Battle Cry needs 15 gold and 10 food.');pay(n,COST.cry);n._cry=day+1500;n._wc_cry=day+3600;say(n.name+' sounds a battle cry!')}
  else if(t==='w_medic'){if(cd(n,'medic'))return say('Medics are recovering.');if(!afford(n,COST.medic))return say('Medics need 12 gold and 8 food.');pay(n,COST.medic);a.forEach(p=>{p.hp=Math.min(p.mh||p.hp,p.hp+(p.mh||0)*.5)});n._wc_medic=day+1800;say(n.name+' medics tend the wounded.')}
  markStance();
 }
 function nationAt(e){const r=cv.getBoundingClientRect(),wx=wrapXf((e.clientX-r.left)/z+cam.x),wy=(e.clientY-r.top)/z+cam.y;const o=own[(wy|0)*W+(wx|0)];return o&&N[o]?N[o]:null}
 // ---- hook tool selection: command powers fire instantly and keep the previous tool ----
 const INSTANT=new Set(['w_hold','w_hunt','w_push','w_levy','w_elite','w_cry','w_medic']);
 const _setTool=setTool;
 setTool=function(t){if(INSTANT.has(t)){const prev=tool;run(t);_setTool(INSTANT.has(prev)?'pan':prev);markStance();return}_setTool(t);markStance()};
 const _showTab=showTab;showTab=function(id){_showTab(id);markStance()};
 const _useRaw=useRaw;
 useRaw=function(e,first){
  if(tool==='w_war'||tool==='w_peace'){
   if(!first)return;const n=mine();if(!n)return;const o=nationAt(e);
   if(!o)return say('Click a nation on the map.');if(o.id===n.id)return say('That is your own nation.');
   if(tool==='w_war'){if(n.en.has(o.id))return say('Already at war with '+o.name+'.');setWar(n.id,o.id,true)}
   else{if(!n.en.has(o.id))return say('You are not at war with '+o.name+'.');setWar(n.id,o.id,false);say('Peace made with '+o.name+'.')}
   if(window.pnl)window.pnl(true);return}
  return _useRaw(e,first)};
 // ---- combat modifiers ----
 const baseFire=fire;
 fire=function(p,t,st,rg){const n=N[p.n],hp0=t.hp,out=baseFire.apply(this,arguments);if(n&&(n._cry||0)>day&&t.hp<hp0)t.hp-=(hp0-t.hp)*.3;return out};
 const baseFind=find;
 find=function(p,n){
  const st=n&&n._stance;
  if(st==='hold'&&n.rally){const t=baseFind(p,n);return t&&hyW(dX(t.x,n.rally.x),t.y-n.rally.y)<9?t:null}
  const t=baseFind(p,n);
  if(!t&&st==='push'&&!p.invasionTarget){let best=null,bd=1e9;for(const h of Hs){if(h.hp<=0||h.ruin||h.stage<2||!n.en.has(h.n)||!sameLand(p.x,p.y,h.x,h.y))continue;const d=hyW(dX(h.x,p.x),h.y-p.y);if(d<bd){bd=d;best=h}}if(best)p.invasionTarget=best}
  return t};
 window.WarCmd={run,markStance};
})();


/* ===== Build tab: Clash-style structure shop (hosts the builder in its own panel) ===== */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const surv=()=>window.WB_MODE==='survival';
 const rp=$('rp');if(!rp)return;
 TOOL_ART.w_hammer='<rect x="3" y="3" width="13" height="6" fill="#9aa7a6"/><rect x="3" y="3" width="13" height="2" fill="#dfe6e6"/><rect x="13" y="3" width="3" height="6" fill="#6f7b7a"/><rect x="9" y="9" width="4" height="13" fill="#8a5a2b"/><rect x="9" y="9" width="2" height="13" fill="#b07a3c"/><rect x="16" y="5" width="4" height="2" fill="#6f7b7a"/>';
 TABS.splice(TABS.findIndex(t=>t[0]==='nations'),0,['build','Build','w_hammer',null]);
 $('tabs').innerHTML=TABS.filter(t=>t[0]!=='powers').map(t=>'<button class="tab'+(t[0]==curTab?' on':'')+'" data-tab="'+t[0]+'" title="'+t[1]+'">'+(t[2]?toolSvg(t[2]):DOTS)+'</button>').join('');
 // panel
 const shop=document.createElement('section');shop.id='wbShop';
 shop.innerHTML='<div class="sh-head"><b>STRUCTURES</b><button class="sh-x" title="Close">✕</button></div><div class="sh-res"></div><div class="sh-cats"></div><div class="sh-body"></div>';
 rp.parentNode.insertBefore(shop,rp);
 const CATS=[['build','BUILD'],['upgrade','UPGRADE'],['research','RESEARCH'],['vehicles','VEHICLES'],['age','AGE']];
 let cat='build';
 const css=document.createElement('style');
 css.textContent=`#wbShop{display:none;position:absolute;right:8px;top:8px;width:380px;max-width:calc(100% - 125px);max-height:calc(100% - 16px);overflow:hidden;flex-direction:column;z-index:9;background:linear-gradient(160deg,rgba(52,44,30,.98),rgba(31,26,18,.98));border:3px solid #000;box-shadow:inset 0 0 0 3px #8a6d3b,0 6px 0 #0008;font-family:var(--px,monospace);color:#f1e6b8}
 #wbShop.show{display:flex}
 #wbShop .sh-head{display:flex;justify-content:space-between;align-items:center;padding:8px 10px;background:#6b4a22;border-bottom:3px solid #000}
 #wbShop .sh-head b{font:400 10px var(--px,monospace);color:#ffe7a1;letter-spacing:2px;text-shadow:0 2px 0 #000}
 #wbShop .sh-x{font:400 9px var(--px,monospace);background:#e4483b;color:#fff;border:3px solid #000;cursor:pointer;padding:3px 7px}
 #wbShop .sh-res{display:flex;flex-wrap:wrap;gap:4px;padding:6px 8px;background:#2a2214;border-bottom:3px solid #000}
 #wbShop .sh-res span{font:400 8px var(--px,monospace);padding:3px 6px;background:#16120a;border:2px solid #000;color:#f1e6b8}
 #wbShop .sh-cats{display:flex;gap:3px;padding:6px 8px 0;background:#3a2f1b}
 #wbShop .sh-cats button{flex:1;font:400 7px var(--px,monospace);padding:7px 2px;color:#d9c48a;background:#4d3d22;border:3px solid #000;border-bottom:0;cursor:pointer}
 #wbShop .sh-cats button.on{background:#e4a43b;color:#2b1a05}
 #wbShop .sh-body{overflow:auto;padding:8px;background:#e4a43b0d;border-top:3px solid #000;scrollbar-width:thin;scrollbar-color:#8e7949 transparent}
 #wbShop #wbBuilder{display:block}
 #wbShop #wbBuilder h4{margin:4px 0 6px;font:400 9px var(--px,monospace);color:#ffd65a}
 #wbShop #wbBuilder h5{grid-column:1/-1;margin:10px 0 4px;font:400 8px var(--px,monospace);color:#e4a43b;letter-spacing:1px;border-bottom:2px solid #5a4624;padding-bottom:3px}
 #wbShop #wbBuilder .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
 #wbShop #wbBuilder .grid.wrap{display:block}
 #wbShop #wbBuilder>.grid:has(>h5){display:block}
 #wbShop #wbBuilder>.grid>.grid{margin-bottom:6px}
 #wbShop button.bb{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;padding:6px 4px 7px;min-height:92px;background:linear-gradient(#5b4a2a,#3d3119);border:3px solid #000;box-shadow:inset 0 2px 0 #8a6d3b,inset 0 -3px 0 #2a2010;color:#f1e6b8;font:400 7px/1.4 var(--px,monospace);cursor:pointer}
 #wbShop button.bb:hover{filter:brightness(1.18)}
 #wbShop button.bb b{margin:0;font:400 8px/1.3 var(--px,monospace);color:#ffe7a1}
 #wbShop button.bb .ic{width:100%;height:38px;display:grid;place-items:center;background:#7aa65a;border:2px solid #000;box-shadow:inset 0 0 0 2px #9bc477}
 #wbShop button.bb .ic{overflow:hidden}#wbShop button.bb .ic canvas{image-rendering:pixelated;width:64px;height:32px;display:block;position:static}
 #wbShop button.bb .ic.t{background:#4b6b8f;box-shadow:inset 0 0 0 2px #6f93bd;font:400 14px var(--px,monospace);color:#fff}
 #wbShop button.bb .cs{display:flex;flex-wrap:wrap;justify-content:center;gap:2px;margin-top:auto}
 #wbShop button.bb .cs i{margin:0;padding:1px 4px;background:#16120a;border:1px solid #000;color:#b8d9a0;font-style:normal;font-size:7px}
 #wbShop button.bb .cs i.lack{color:#ff6a5a}
 #wbShop button.bb.lack{background:linear-gradient(#4a3a25,#2f2515)}
 #wbShop button.bb.lack .ic{filter:grayscale(.6) brightness(.8)}
 #wbShop button.bb small.hide{display:none}
 #wbShop button.bb small{color:#c9b58f;font-size:6px}
 #wbShop #wbBuilder [data-cat]{display:none}
 #wbShop[data-cat="build"] #wbBuilder [data-cat="build"],#wbShop[data-cat="upgrade"] #wbBuilder [data-cat="upgrade"],#wbShop[data-cat="research"] #wbBuilder [data-cat="research"],#wbShop[data-cat="vehicles"] #wbBuilder [data-cat="vehicles"],#wbShop[data-cat="age"] #wbBuilder [data-cat="age"]{display:block}
 #wbShop[data-cat="build"] #wbBuilder .grid:not(.wrap)[data-cat="build"],#wbShop[data-cat="research"] #wbBuilder .grid[data-cat="research"],#wbShop[data-cat="vehicles"] #wbBuilder .grid[data-cat="vehicles"]{display:grid}
 #wbShop #wbBuilder .grid.wrap{display:none!important}
 #wbShop[data-cat="build"] #wbBuilder .grid.wrap,#wbShop[data-cat="upgrade"] #wbBuilder .grid.wrap{display:block!important}
 #wbShop #wbBuilder .grid.wrap>.grid{display:grid!important}
 #wbShop #wbBuilder .grid.wrap>.off,#wbShop #wbBuilder .grid.wrap>.grid.off,#wbShop #wbBuilder .off{display:none!important}
 #wbShop .wbbar{height:14px;background:#16120a;border:3px solid #000;margin:6px 0}#wbShop .wbbar div{height:100%;background:linear-gradient(#ffd65a,#c8892f)}
 #wbShop .go{width:100%;font:400 9px var(--px,monospace);padding:9px;color:#fff;background:#4b9a3a;border:3px solid #000;box-shadow:inset 0 3px 0 #7bc866,inset 0 -3px 0 #2d6a20;cursor:pointer;margin-top:6px}
 #wbShop .sh-empty{font:400 8px/1.7 var(--px,monospace);color:#aeb08f;padding:8px}
 @media(max-width:700px){#wbShop{top:auto;bottom:6px;left:112px;right:6px;width:auto;max-width:none;max-height:52%}}`;
 document.head.appendChild(css);
 shop.querySelector('.sh-body').appendChild(document.createElement('div')).id='wbShopHold';
 const hold=$('wbShopHold');
 const catsEl=shop.querySelector('.sh-cats');
 catsEl.innerHTML=CATS.map(c=>'<button data-c="'+c[0]+'">'+c[1]+'</button>').join('');
 function setCat(c){cat=c;shop.dataset.cat=c;catsEl.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.c===c))}
 catsEl.onclick=e=>{const b=e.target.closest('button[data-c]');if(b){setCat(b.dataset.c);reshape()}};
 shop.querySelector('.sh-x').onclick=()=>toggle(false);
 setCat('build');
 // move the existing builder into the panel
 function adopt(){const h=$('wbBuilder');if(h&&h.parentNode!==hold)hold.appendChild(h);return h}
 const ICON={wood:'',stone:'',iron:'',gold:'',food:'',coal:'',ammo:''};
 function resBar(){const n=N[window.WB_PLAYER];const el=shop.querySelector('.sh-res');if(!n){el.innerHTML='';return}
  const html=['food','wood','stone','iron','gold','coal','ammo'].map(k=>'<span title="'+k+'">'+(ICON[k]||'')+' '+Math.floor(n.stock[k]||0)+'</span>').join('');if(el.innerHTML!==html)el.innerHTML=html}
 function reshape(){
  const h=adopt();if(!h)return;
  let sec='';let seenUp=false;
  for(const c of h.children){
   if(c.tagName==='H4'){const t=c.textContent.trim();sec=t==='AGE PATH'?'age':t==='RESEARCH'?'research':t==='BUILD'?'build':t==='VEHICLES'?'vehicles':'';c.dataset.cat=sec;continue}
   if(sec==='build'&&c.classList.contains('grid')&&c.querySelector(':scope>h5')){
    c.dataset.cat='build';c.classList.add('wrap');
    // split: everything from BUILDING UPGRADES on moves to the upgrade category
    let up=false;for(const k of c.children){if(k.tagName==='H5'&&/UPGRADES/.test(k.textContent))up=true;if(k.tagName==='SMALL'&&/upgrade/i.test(k.textContent))up=true;k.dataset.cat=up?'upgrade':'build'}
    // the wrapper itself must show in both categories
    c.dataset.cat='build';c.dataset.both='1';
    continue}
   c.dataset.cat=sec;
  }
  // wrapper visibility for upgrade category: show wrapper, hide its build children and vice versa
  const w=h.querySelector(':scope>.grid.wrap');
  if(w){w.dataset.cat=(cat==='build'||cat==='upgrade')?cat:'build';
   for(const k of w.children)k.classList.toggle('off',k.dataset.cat!==cat)}
  // card polish
  const n=N[window.WB_PLAYER];
  h.querySelectorAll('button.bb').forEach(b=>{
   if(!b.querySelector('.ic')){
    const a=b.dataset.act,v=b.dataset.v;const ic=document.createElement('div');ic.className='ic';
    let ok=false;
    if(a==='build'&&n&&!b.classList.contains('mystery')){try{const cv2=bSprite(n,v,n.era,0);if(cv2&&cv2.width){const c=document.createElement('canvas');c.width=cv2.width;c.height=cv2.height;c.getContext('2d').drawImage(cv2,0,0);ic.appendChild(c);ok=true}}catch(e){}}
    if(!ok){ic.classList.add('t');ic.textContent=b.classList.contains('mystery')?'?':a==='upgrade'?'':a==='tech'?'':a==='veh'?'':(v||'?').charAt(0)}
    b.insertBefore(ic,b.firstChild)}
   b.querySelectorAll('small').forEach(s=>{const keep=/Requires|locked|built|Mystery|needs|Need/i.test(s.textContent)||b.dataset.act==='tech';s.classList.toggle('hide',!keep)})});
  const emptyHint=h.querySelector('.sh-empty');
 }
 const obs=new MutationObserver(()=>{reshape();resBar()});
 function watch(){const h=adopt();if(h&&!h._wbObs){h._wbObs=1;obs.observe(h,{childList:true})}}
 setInterval(()=>{watch();if(shop.classList.contains('show')){reshape();resBar()}},500);
 // ---- open/close, mutually exclusive with the Nations panel ----
 function toggle(on){
  const open=on===undefined?!shop.classList.contains('show'):on;
  if(open&&!rp.classList.contains('hidden'))_showTab('nations');
  shop.classList.toggle('show',open);
  const t=document.querySelector('#tabs [data-tab="build"]');if(t)t.classList.toggle('on',open);
  if(open){watch();reshape();resBar()}
 }
 const _showTab=showTab;
 showTab=function(id){
  if(id==='build'){if(!surv())return;if(window.WB_PLAYER==null||!N[window.WB_PLAYER]){try{toast('Found your nation first: place 10+ people on land.')}catch(e){}return}toggle();return}
  if(id==='nations'&&shop.classList.contains('show')){shop.classList.remove('show');const t=document.querySelector('#tabs [data-tab="build"]');if(t)t.classList.remove('on')}
  _showTab(id)};
 // survival-only tab
 setInterval(()=>{const t=document.querySelector('#tabs [data-tab="build"]');if(t)t.style.display=surv()?'':'none';if(!surv()&&shop.classList.contains('show'))toggle(false)},400);
 window.WarboxShop={toggle,setCat};
})();

/* ===== Unit Upgrades tab: level up every unit type (soldiers, cars, armour, ships, aircraft) ===== */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const surv=()=>window.WB_MODE==='survival';
 const rp=$('rp');if(!rp)return;
 const say=m=>{try{toast(m)}catch(e){}try{log(m)}catch(e){}};
 const MAXLV=5;
 const R=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
 // tab icon: three stacked rank chevrons
 {let a='';[3,9,15].forEach((y,i)=>{const c=['#fff0b0','#ffd65a','#e4a43b'][i],d='#7a4d12';a+=R(11,y,2,2,c)+R(9,y+2,2,2,c)+R(13,y+2,2,2,c)+R(7,y+4,2,2,c)+R(15,y+4,2,2,c)+R(7,y+5,2,1,d)+R(15,y+5,2,1,d)});TOOL_ART.w_units=a}
 const techName=id=>{try{const t=TECH_TREE.find(x=>x.id===id);return t?t.name:id}catch(e){return id}};
 const eng=n=>hasTech(n,'engine'),shp=n=>hasTech(n,'shipbuilding'),avi=n=>hasTech(n,'aviation');
 // step = bonus per level. base = resources for level 1 (each further level costs ~90% more).
 const UD=[
  {k:'soldier',g:'inf',name:'Soldier',hp:.10,dmg:.10,spd:.03,base:{iron:5,gold:3,ammo:1},ok:n=>true,req:'',desc:'Regular infantry. Applies to every soldier you have and train.'},
  {k:'elite',g:'inf',name:'Elite Guard',hp:.12,dmg:.12,spd:.03,base:{iron:8,gold:6,ammo:1},ok:n=>true,req:'',desc:'Heavy elite troops raised with Elite Guard in the War tab.'},
  {k:'truck',g:'car',name:'Truck',hp:.12,spd:.08,base:{wood:5,iron:4},ok:n=>eng(n)||hasTech(n,'steam'),req:techName('steam'),desc:'Hauls goods along your roads.'},
  {k:'car',g:'car',name:'Car',hp:.12,spd:.08,base:{iron:5,gold:2,oil:1},ok:eng,req:techName('engine'),desc:'Fast road vehicle.'},
  {k:'tank',g:'land',name:'Tank',hp:.12,dmg:.12,spd:.05,base:{iron:9,gold:4,oil:2},ok:eng,req:techName('engine'),desc:'Garage-built assault tank.'},
  {k:'scout',g:'land',name:'Scout Tank',hp:.12,dmg:.12,spd:.08,base:{iron:6,gold:4,ammo:1},ok:eng,req:techName('engine'),desc:'Fast, light raider.'},
  {k:'heavy',g:'land',name:'Heavy Tank',hp:.14,dmg:.14,spd:.04,base:{iron:12,gold:8,ammo:2},ok:eng,req:techName('engine'),desc:'Slow armoured juggernaut.'},
  {k:'arty',g:'land',name:'Artillery',hp:.10,dmg:.14,spd:.04,base:{iron:9,gold:6,ammo:2},ok:eng,req:techName('engine'),desc:'Long-range siege guns.'},
  {k:'ship',g:'sea',name:'Patrol Ship',hp:.12,spd:.06,base:{wood:8,iron:2},ok:shp,req:techName('shipbuilding'),desc:'Harbor patrol and cargo ships.'},
  {k:'landing',g:'sea',name:'Landing Ship',hp:.14,spd:.06,base:{wood:6,iron:4,oil:1},ok:n=>shp(n)&&eng(n),req:techName('engine'),desc:'Carries soldiers across the sea.'},
  {k:'gunboat',g:'sea',name:'Gunboat',hp:.12,dmg:.12,spd:.06,rng:.04,base:{wood:6,iron:5,gold:3,ammo:1},ok:shp,req:techName('shipbuilding'),desc:'Coastal raider that shells buildings.'},
  {k:'destroyer',g:'sea',name:'Destroyer',hp:.14,dmg:.14,spd:.05,rng:.05,base:{iron:14,gold:8,ammo:2},ok:shp,req:techName('shipbuilding'),desc:'Armoured warship with long guns.'},
  {k:'plane',g:'air',name:'Plane',hp:.12,spd:.06,base:{iron:6,oil:2,gold:2},ok:avi,req:techName('aviation'),desc:'Patrol and cargo aircraft.'},
  {k:'cargoplane',g:'air',name:'Cargo Plane',hp:.12,spd:.06,base:{iron:6,oil:2,gold:2},ok:avi,req:techName('aviation'),desc:'Airlifts troops across the sea.'},
  {k:'fighter',g:'air',name:'Fighter',hp:.12,dmg:.12,spd:.05,rng:.04,base:{iron:6,gold:4,ammo:1},ok:avi,req:techName('aviation'),desc:'Fast dogfighter and strafer.'},
  {k:'bomber',g:'air',name:'Bomber',hp:.14,dmg:.14,spd:.04,base:{iron:12,gold:8,ammo:2},ok:avi,req:techName('aviation'),desc:'Heavy bomb runs.'}
 ];
 const GROUPS=[['inf','INFANTRY'],['car','CARS & TRUCKS'],['land','LAND VEHICLES'],['sea','SHIPS'],['air','AIRCRAFT']];
 const byKey={};UD.forEach(d=>byKey[d.k]=d);
 const lvl=(n,k)=>Math.max(0,Math.min(MAXLV,((n&&n.unitUp&&n.unitUp[k])|0)));
 const mult=(n,k,s)=>{const d=byKey[k];return d&&d[s]?1+lvl(n,k)*d[s]:1};
 // ---- hooks used by the combat code ----
 window.WB_UPM=(n,k,s)=>(n&&n.unitUp)?mult(n,k,s):1;
 const ucache=new Map();
 window.WB_UPU=(n,k,U0)=>{if(!n||!n.unitUp||!U0||!lvl(n,k))return U0;const key=n.id+'|'+k+'|'+lvl(n,k),c=ucache.get(key);if(c&&c.b===U0)return c.o;
  const o=Object.assign({},U0,{dmg:U0.dmg*mult(n,k,'dmg'),speed:U0.speed*mult(n,k,'spd'),range:U0.range*mult(n,k,'rng')});ucache.set(key,{b:U0,o});return o};
 window.WB_UNITLV=(n,k)=>lvl(n,k);
 // ---- apply HP / speed / damage to units that already exist ----
 function sync(n,e,k,useMul,fleet){
  const hm=mult(n,k,'hp'),sm=mult(n,k,'spd'),dm=mult(n,k,'dmg');
  if((e._uh||1)!==hm){const r=hm/(e._uh||1);if(typeof e.hp==='number')e.hp*=r;if(typeof e.mhp==='number')e.mhp*=r;e._uh=hm}
  if(!fleet&&(e._us||1)!==sm){const r=sm/(e._us||1);if(typeof e.speed==='number')e.speed*=r;e._us=sm}
  if(useMul&&(e._ud||1)!==dm){const r=dm/(e._ud||1);e.mul=(e.mul||1)*r;e._ud=dm}
 }
 function reconcile(n){
  const id=n.id;
  for(const v of vehicles)if(v.n===id&&byKey[v.type])sync(n,v,v.type,true,false);
  for(const s of ships)if(s.n===id)sync(n,s,/^landing/.test(s.kind||'')?'landing':'ship',false,false);
  for(const p of planes)if(p.n===id)sync(n,p,p.mission==='airlift'?'cargoplane':'plane',false,false);
  for(const u of (window.WB_FLEET||[]))if(u.n===id&&byKey[u.kind])sync(n,u,u.kind,false,true);
 }
 setInterval(()=>{if(!surv())return;const n=N[window.WB_PLAYER];if(!n||!n.unitUp)return;try{reconcile(n)}catch(e){}},500);
 // ---- how many of each unit are in service ----
 function count(n,k){
  try{const id=n.id;
   if(k==='soldier')return P.filter(p=>p&&p.hp>0&&p.n===id&&p.s&&!p.u).length;
   if(k==='elite')return P.filter(p=>p&&p.hp>0&&p.n===id&&p.s&&p.u).length;
   if(k==='truck'||k==='car'||k==='tank'||k==='scout'||k==='heavy'||k==='arty')return vehicles.filter(v=>v.n===id&&v.type===k).length;
   if(k==='ship')return ships.filter(s=>s.n===id&&!/^landing/.test(s.kind||'')).length;
   if(k==='landing')return ships.filter(s=>s.n===id&&/^landing/.test(s.kind||'')).length;
   if(k==='plane')return planes.filter(p=>p.n===id&&p.mission!=='airlift').length;
   if(k==='cargoplane')return planes.filter(p=>p.n===id&&p.mission==='airlift').length;
   return (window.WB_FLEET||[]).filter(u=>u.n===id&&u.kind===k).length}catch(e){return 0}
 }
 // ---- unit artwork (shared with the Build tab vehicle cards) ----
 const toCanvas=r=>{if(!r)return null;if(r instanceof HTMLCanvasElement)return r;if(r.c instanceof HTMLCanvasElement)return r.c;if(r.canvas instanceof HTMLCanvasElement)return r.canvas;return null};
 function infSvg(n,elite){const t=(n&&n.css)||'#4a6b8a';
  return '<svg viewBox="0 0 24 24" shape-rendering="crispEdges" style="width:40px;height:40px">'+(elite?R(11,0,2,4,'#e4483b'):'')+R(8,3,8,3,elite?'#d7b24a':'#8e9aa2')+R(8,3,8,1,'#dfe6e6')+R(9,6,6,4,'#e0b78a')+R(10,7,1,1,'#222')+R(13,7,1,1,'#222')+R(7,10,10,8,t)+R(7,10,10,2,'rgba(255,255,255,.25)')+R(7,16,10,2,'#3b3f45')+R(8,18,3,5,'#3b3f45')+R(13,18,3,5,'#3b3f45')+R(19,3,1,19,'#8a5a2b')+R(18,1,3,3,'#dfe6e6')+R(3,10,5,7,elite?'#d7b24a':'#9a3a2a')+R(3,10,5,1,'#fff3')+'</svg>'}
 function sprite(k,n){
  try{let r=null;const steam=hasTech(n,'steamships'),jet=hasTech(n,'jets');
   switch(k){
    case 'truck':case 'car':case 'tank':case 'scout':case 'heavy':case 'arty':r=vehSprite(k,n,null,'s');break;
    case 'ship':r=shipSprite('patrol',n,steam,null,'s');break;
    case 'landing':r=shipSprite('landing',n,steam,null,'s');break;
    case 'gunboat':case 'destroyer':if(window.WBSprites){const m=wbTechN(n);r=wbTechFin(WBSprites.sea(k,m,'s'),m)}break;
    case 'fighter':case 'bomber':if(window.WBSprites){const m=wbTechN(n);r=wbTechFin(WBSprites.air(k,m,'s'),m)}break;
    case 'plane':r=planeSprite(n,jet,false,'s');break;
    case 'cargoplane':r=planeSprite(n,false,false,'s','airlift');break}
   return toCanvas(r)}catch(e){return null}
 }
 function fill(el,k,n){
  el.textContent='';
  if(k==='soldier'||k==='elite'){el.innerHTML=infSvg(n,k==='elite');return}
  const c=sprite(k,n);
  if(c&&c.width){const o=document.createElement('canvas');o.width=c.width;o.height=c.height;o.getContext('2d').drawImage(c,0,0);
   const s=Math.max(1,Math.min(Math.floor(110/o.width),Math.floor(40/o.height)));
   o.style.cssText='position:static;display:block;image-rendering:pixelated;width:'+o.width*s+'px;height:'+o.height*s+'px;max-width:96%;max-height:42px;object-fit:contain';el.appendChild(o)}
  else{el.textContent=(byKey[k]?byKey[k].name:k).charAt(0)}
 }
 window.WBUnitArt={fill};
 // ---- panel ----
 const panel=document.createElement('section');panel.id='wbUnits';
 panel.innerHTML='<div class="un-head"><b>UNIT UPGRADES</b><button class="un-x" title="Close">✕</button></div><div class="un-res"></div><div class="un-note"></div><div class="un-body"></div>';
 rp.parentNode.insertBefore(panel,rp);
 const css=document.createElement('style');
 css.textContent=`#wbUnits{display:none;position:absolute;right:8px;top:8px;width:392px;max-width:calc(100% - 125px);max-height:calc(100% - 16px);overflow:hidden;flex-direction:column;z-index:9;background:linear-gradient(160deg,rgba(40,48,40,.98),rgba(24,28,22,.98));border:3px solid #000;box-shadow:inset 0 0 0 3px #7f8f55,0 6px 0 #0008;font-family:var(--px,monospace);color:#f1e6b8}
 #wbUnits.show{display:flex}
 #wbUnits .un-head{display:flex;justify-content:space-between;align-items:center;padding:8px 10px;background:#4d5f2c;border-bottom:3px solid #000}
 #wbUnits .un-head b{font:400 10px var(--px,monospace);color:#f4ffbf;letter-spacing:2px;text-shadow:0 2px 0 #000}
 #wbUnits .un-x{font:400 9px var(--px,monospace);background:#e4483b;color:#fff;border:3px solid #000;cursor:pointer;padding:3px 7px}
 #wbUnits .un-res{display:flex;flex-wrap:wrap;gap:4px;padding:6px 8px;background:#1d241a;border-bottom:3px solid #000}
 #wbUnits .un-res span{font:400 8px var(--px,monospace);padding:3px 6px;background:#10150d;border:2px solid #000;color:#f1e6b8}
 #wbUnits .un-note{font:400 7px/1.6 var(--px,monospace);color:#c9d3a4;padding:6px 10px;background:#2a3322;border-bottom:3px solid #000}
 #wbUnits .un-body{overflow:auto;padding:8px;scrollbar-width:thin;scrollbar-color:#7f8f55 transparent}
 #wbUnits h5{margin:10px 0 5px;font:400 8px var(--px,monospace);color:#b9d46a;letter-spacing:1px;border-bottom:2px solid #46552b;padding-bottom:3px}
 #wbUnits h5:first-child{margin-top:2px}
 #wbUnits .un-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
 #wbUnits button.uc{display:flex;flex-direction:column;align-items:stretch;gap:4px;text-align:left;padding:6px;min-height:128px;background:linear-gradient(#46513a,#2c3425);border:3px solid #000;box-shadow:inset 0 2px 0 #7f8f55,inset 0 -3px 0 #1c2217;color:#f1e6b8;font:400 7px/1.4 var(--px,monospace);cursor:pointer}
 #wbUnits button.uc:hover{filter:brightness(1.15)}
 #wbUnits button.uc.lack{background:linear-gradient(#3c4234,#262c20)}
 #wbUnits button.uc.lock{cursor:default;background:linear-gradient(#34372f,#22251d)}
 #wbUnits button.uc.lock .ic{filter:grayscale(1) brightness(.55)}
 #wbUnits button.uc.max{background:linear-gradient(#5a5224,#37320f);box-shadow:inset 0 2px 0 #d7b24a,inset 0 -3px 0 #2b2608}
 #wbUnits .ic{height:46px;display:grid;place-items:center;overflow:hidden;border:2px solid #000;background:#6f8f52;box-shadow:inset 0 0 0 2px #8eb06d;font:400 14px var(--px,monospace);color:#fff}
 #wbUnits .ic.sea{background:#4b6b8f;box-shadow:inset 0 0 0 2px #6f93bd}
 #wbUnits .ic.air{background:#6a9bc4;box-shadow:inset 0 0 0 2px #93bde0}
 #wbUnits .ic.car{background:#8a8a6a;box-shadow:inset 0 0 0 2px #a9a98a}
 #wbUnits .un-t{display:flex;justify-content:space-between;align-items:baseline;gap:4px}
 #wbUnits .un-t b{font:400 8px/1.3 var(--px,monospace);color:#f4ffbf}
 #wbUnits .un-t em{font-style:normal;font-size:7px;color:#ffd65a;white-space:nowrap}
 #wbUnits .pips{display:flex;gap:2px}
 #wbUnits .pips i{flex:1;height:6px;background:#10150d;border:1px solid #000}
 #wbUnits .pips i.on{background:#ffd65a;box-shadow:inset 0 -2px 0 #c8892f}
 #wbUnits .pips i.cap{background:#2b2f22;border-color:#556}
 #wbUnits .st{display:flex;flex-wrap:wrap;gap:2px 8px;color:#c9d3a4;font-size:6px}
 #wbUnits .st b{color:#9be37a;font-weight:400}#wbUnits .st em{font-style:normal;color:#ffd65a}
 #wbUnits .cs{display:flex;flex-wrap:wrap;gap:2px;margin-top:auto}
 #wbUnits .cs i{padding:1px 4px;background:#10150d;border:1px solid #000;color:#b8d9a0;font-style:normal;font-size:7px}
 #wbUnits .cs i.lack{color:#ff6a5a}
 #wbUnits .un-s{color:#aeb08f;font-size:6px}#wbUnits .un-s.warn{color:#ffb25a}
 #wbUnits .un-empty{font:400 8px/1.7 var(--px,monospace);color:#aeb08f;padding:8px}
 @media(max-width:700px){#wbUnits{top:auto;bottom:6px;left:112px;right:6px;width:auto;max-width:none;max-height:52%}}`;
 document.head.appendChild(css);
 const body=panel.querySelector('.un-body'),resEl=panel.querySelector('.un-res'),noteEl=panel.querySelector('.un-note');
 const RESK=['food','wood','stone','iron','gold','coal','oil','ammo'];
 const cap=n=>Math.min(MAXLV,2+(n.era|0));
 function stateOf(n,d){
  const lv=lvl(n,d.k),c=cap(n);
  if(!d.ok(n))return{locked:true,lv};
  if(lv>=MAXLV)return{max:true,lv};
  const cost={};for(const [r,v] of Object.entries(d.base))cost[r]=Math.ceil(v*(1+lv*.9));
  const afford=Object.entries(cost).every(([r,v])=>(n.stock[r]||0)>=v);
  if(lv>=c)return{capped:true,lv,cost,afford};
  return{lv,cost,afford};
 }
 const chips=(n,c)=>Object.entries(c).map(([k,v])=>'<i class="'+((n.stock[k]||0)>=v?'':'lack')+'">'+v+' '+k+'</i>').join('');
 const pct=v=>'+'+Math.round(v*100)+'%';
 function cardHtml(n,d){
  const s=stateOf(n,d),lv=s.lv,nx=lv+1,c=cap(n);
  let pips='';for(let i=1;i<=MAXLV;i++)pips+='<i class="'+(i<=lv?'on':(i>c?'cap':''))+'"></i>';
  const stats=['hp','dmg','spd','rng'].filter(x=>d[x]).map(x=>{const lab={hp:'HP',dmg:'DMG',spd:'SPD',rng:'RNG'}[x];
   return '<span>'+lab+' <b>'+pct(lv*d[x])+'</b>'+(!s.locked&&!s.max&&!s.capped?' <em>→ '+pct(nx*d[x])+'</em>':'')+'</span>'}).join('');
  const n0=count(n,d.k);
  let foot='<span class="un-s">'+(s.locked?'':n0+' in service')+'</span>';
  let cls='uc'+(s.locked?' lock':s.max?' max':s.afford&&!s.capped?'':' lack');
  let costHtml='';
  if(s.locked)foot='<span class="un-s warn">Locked: research '+d.req+'</span>';
  else if(s.max)foot='<span class="un-s">MAX LEVEL · '+n0+' in service</span>';
  else if(s.capped){costHtml='<span class="cs">'+chips(n,s.cost)+'</span>';foot='<span class="un-s warn">Advance to the next Age to go past Lv '+lv+' · '+n0+' in service</span>'}
  else costHtml='<span class="cs">'+chips(n,s.cost)+'</span>';
  return '<button class="'+cls+'" data-k="'+d.k+'" title="'+d.desc+'"><div class="ic '+d.g+'" data-k="'+d.k+'"></div><div class="un-t"><b>'+d.name+'</b><em>LV '+lv+'/'+MAXLV+'</em></div><div class="pips">'+pips+'</div><div class="st">'+stats+'</div>'+costHtml+foot+'</button>';
 }
 let lastKey='',tickN=0;
 function render(force){
  const n=N[window.WB_PLAYER];
  if(!n){body.innerHTML='<div class="un-empty">Found your nation first: place 10+ people on land.</div>';resEl.textContent='';noteEl.textContent='';lastKey='';return}
  const rh=RESK.map(k=>'<span title="'+k+'">'+k+' '+Math.floor(n.stock[k]||0)+'</span>').join('');
  if(resEl.innerHTML!==rh)resEl.innerHTML=rh;
  const tot=UD.reduce((a,d)=>a+((n.unitUp&&n.unitUp[d.k])||0),0);const nt='<b style="color:#8fe08f">Total upgrades: '+tot+' / '+(UD.length*MAXLV)+'</b> · Upgrades boost every unit of that type, now and in the future. Level cap: <b style="color:#ffd65a">Lv '+cap(n)+'</b> in the '+ERAS[n.era]+' Age (rises with each Age, max Lv '+MAXLV+').';
  if(noteEl.innerHTML!==nt)noteEl.innerHTML=nt;
  const key=[n.id,n.era,JSON.stringify(n.unitUp||{}),RESK.map(k=>Math.floor(n.stock[k]||0)).join(','),UD.map(d=>d.ok(n)?1:0).join(''),(tickN%4===0)?tickN:''].join('|');
  if(!force&&key===lastKey)return;lastKey=key;
  const sc=body.scrollTop;
  body.innerHTML=GROUPS.map(([g,t])=>'<h5>'+t+'</h5><div class="un-grid">'+UD.filter(d=>d.g===g).map(d=>cardHtml(n,d)).join('')+'</div>').join('');
  body.querySelectorAll('.ic[data-k]').forEach(el=>fill(el,el.dataset.k,n));
  body.scrollTop=sc;
 }
 function upgrade(k){
  const n=N[window.WB_PLAYER];if(!n)return;const d=byKey[k];if(!d)return;const s=stateOf(n,d);
  if(s.locked)return say(d.name+' is locked. Research '+d.req+' first.');
  if(s.max)return say(d.name+' is already at maximum level.');
  if(s.capped)return say('Advance to the next Age to upgrade '+d.name+' beyond level '+s.lv+'.');
  const miss=Object.entries(s.cost).map(([r,v])=>[r,Math.ceil(v-(n.stock[r]||0))]).filter(x=>x[1]>0);
  if(miss.length)return say('Not enough resources to upgrade '+d.name+': need '+miss.map(([r,v])=>v+' more '+r).join(', ')+'.');
  Object.entries(s.cost).forEach(([r,v])=>n.stock[r]=Math.max(0,(n.stock[r]||0)-v));
  const oldHp=mult(n,k,'hp');
  n.unitUp=n.unitUp||{};n.unitUp[k]=s.lv+1;
  if(k==='soldier'||k==='elite'){const r=mult(n,k,'hp')/oldHp;for(const p of P)if(p&&p.hp>0&&p.n===n.id&&p.s&&(p.u?'elite':'soldier')===k){p.mh*=r;p.hp*=r}}
  try{reconcile(n)}catch(e){}
  say(n.name+' upgraded '+d.name+' to level '+(s.lv+1)+'.');
  render(true);try{if(window.WBNation&&WBNation.render)WBNation.render(true)}catch(e){}
 }
 panel.addEventListener('click',e=>{const b=e.target.closest('button.uc[data-k]');if(b){upgrade(b.dataset.k);return}});
 panel.querySelector('.un-x').onclick=()=>toggle(false);
 setInterval(()=>{tickN++;if(panel.classList.contains('show'))render()},500);
 // ---- open/close, mutually exclusive with the Build shop and the Nations panel ----
 const _showTab=showTab;
 function toggle(on){
  const open=on===undefined?!panel.classList.contains('show'):on;
  if(open){try{if(window.WarboxShop)WarboxShop.toggle(false)}catch(e){}
   if(!rp.classList.contains('hidden'))_showTab('nations')}
  panel.classList.toggle('show',open);
  const t=document.querySelector('#tabs [data-tab="units"]');if(t)t.classList.toggle('on',open);
  if(open)render(true);
 }
 showTab=function(id){
  if(id==='units'){if(!surv())return;if(window.WB_PLAYER==null||!N[window.WB_PLAYER]){say('Found your nation first: place 10+ people on land.');return}toggle();return}
  if((id==='build'||id==='nations')&&panel.classList.contains('show')){panel.classList.remove('show');const t=document.querySelector('#tabs [data-tab="units"]');if(t)t.classList.remove('on')}
  _showTab(id)};
 // register the tab (right after Build)
 TABS.splice(TABS.findIndex(t=>t[0]==='nations'),0,['units','Unit Upgrades','w_units',null]);
 $('tabs').innerHTML=TABS.filter(t=>t[0]!=='powers').map(t=>'<button class="tab'+(t[0]==curTab?' on':'')+'" data-tab="'+t[0]+'" title="'+t[1]+'">'+(t[2]?toolSvg(t[2]):DOTS)+'</button>').join('');
 setInterval(()=>{const t=document.querySelector('#tabs [data-tab="units"]');if(t)t.style.display=surv()?'':'none';if(!surv()&&panel.classList.contains('show'))toggle(false)},400);
 window.WarboxUnits={toggle,upgrade,render};
})();




/* ===== Flags: designer, NPC flags, and nation colour theme ===== */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const surv=()=>window.WB_MODE==='survival';
 const PAL=['#c8302c','#e8602c','#f0a030','#f2d24a','#8fbf3a','#2f8f4a','#2aa6a0','#3a78c8','#2a4aa8','#6a3fa8','#b04aa0','#ff7a9a','#e8e2d0','#a8a8a8','#5a5a5a','#1c1c24','#7a4a2a','#d8b878','#6ad0f0','#a0e070','#802020','#204020','#101830','#f8f8f0'];
 const hex2rgb=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));
 const PATS=[
  ['Solid',(u,v)=>0],['Split H',(u,v)=>v<.5?0:1],['Split V',(u,v)=>u<.5?0:1],
  ['Tri H',(u,v)=>v<.34?0:v<.67?1:2],['Tri V',(u,v)=>u<.34?0:u<.67?1:2],
  ['Nordic',(u,v)=>Math.abs(u-.36)<.09||Math.abs(v-.5)<.13?1:0],['Cross',(u,v)=>Math.abs(u-.5)<.1||Math.abs(v-.5)<.14?1:0],
  ['Saltire',(u,v)=>Math.abs(Math.abs(u-.5)*.62-Math.abs(v-.5))<.09?1:0],['Diagonal',(u,v)=>u*.62>v?0:1],
  ['Pennant',(u,v)=>u<.5&&Math.abs(v-.5)<.5-u*.95?1:0],['Quarters',(u,v)=>(u<.5)===(v<.5)?0:1],
  ['Disc',(u,v)=>Math.hypot((u-.5)*1.6,v-.5)<.28?1:0],['Border',(u,v)=>(u<.1||u>.9||v<.16||v>.84)?1:0],
  ['Checks',(u,v)=>((u*5|0)+(v*3|0))%2?1:0],['Rays',(u,v)=>((Math.atan2(v-.5,(u-.5)*1.6)/Math.PI*5+10)|0)%2?1:0],
  ['Slants',(u,v)=>(((u+v*.62)*4)|0)%2?1:0],['Bars',(u,v)=>(v*5|0)%2?1:0],['Diamond',(u,v)=>Math.abs(u-.5)*.7+Math.abs(v-.5)<.36?1:0],
  ['Band',(u,v)=>Math.abs(v-.5)<.17?1:0],['Chevron',(u,v)=>Math.abs(v-.5)*1.2<u-.15&&u<.6?1:0]
 ];
 const EMB=[
  ['None',null],['Star',['...#...','...#...','#######','.#####.','..###..','.##.##.','.#...#.']],
  ['Crown',['#..#..#','##.#.##','#######','#######','#######','#######','.......']],
  ['Sword',['...#...','..###..','...#...','...#...','...#...','.#####.','...#...']],
  ['Tree',['..###..','.#####.','#######','.#####.','...#...','...#...','..###..']],
  ['Sun',['#..#..#','.#.#.#.','..###..','###.###','..###..','.#.#.#.','#..#..#']],
  ['Moon',['..###..','.##....','##.....','##.....','##.....','.##....','..###..']],
  ['Skull',['.#####.','#######','##.#.##','#######','.#####.','..#.#..','..#.#..']],
  ['Cross',['...#...','...#...','#######','...#...','...#...','...#...','...#...']],
  ['Tower',['#.#.#.#','#######','.#####.','.#.#.#.','.#####.','.#####.','#######']],
  ['Axe',['..###..','.####..','.####..','..##...','..#....','..#....','..#....']]
 ];
 const sig=f=>[f.p,f.a,f.b,f.c,f.e].join('|');
 const cache=new Map();
 function px(f,w,h){
  const key=sig(f)+'@'+w+'x'+h;let r=cache.get(key);if(r)return r;
  const cols=[f.a,f.b,f.c],pat=PATS[f.p%PATS.length][1],emb=EMB[f.e%EMB.length][1];
  const es=emb?Math.floor(Math.min(h*.8,w*.5)/7)*7:0,ex=(w-es)/2,ey=(h-es)/2;
  r=[];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   let col=cols[pat((i+.5)/w,(j+.5)/h)||0];
   if(es>0&&i+.5>=ex&&i+.5<ex+es&&j+.5>=ey&&j+.5<ey+es){const bx=((i+.5-ex)/es*7)|0,by=((j+.5-ey)/es*7)|0;if(emb[by][bx]==='#')col=f.c}
   r.push(col)}
  if(cache.size>600)cache.clear();cache.set(key,r);return r}
 function canvas(f,w,h,scale){const c=document.createElement('canvas');c.width=w*scale;c.height=h*scale;const g=c.getContext('2d'),p=px(f,w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){g.fillStyle=p[j*w+i];g.fillRect(i*scale,j*scale,scale,scale)}return c}
 const rnd=a=>a[(Math.random()*a.length)|0];
 function randomFlag(seedHue){
  const a=seedHue!=null?hslHex(seedHue,.55,.45):rnd(PAL);let b=rnd(PAL),c=rnd(PAL);
  while(b===a)b=rnd(PAL);while(c===b)c=rnd(PAL);
  const f={p:(Math.random()*PATS.length)|0,a,b,c,e:Math.random()<.65?1+((Math.random()*(EMB.length-1))|0):0};f.sig=sig(f);return f}
 function hslHex(h,s,l){const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>Math.round(255*(l-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1))));return'#'+[f(0),f(8),f(4)].map(v=>v.toString(16).padStart(2,'0')).join('')}
 function apply(n,f){f.sig=sig(f);n.flag=f;n.rgb=hex2rgb(f.a);n.css='rgb('+n.rgb.join(',')+')'}
 window.WBFlag={px,canvas,apply,randomFlag,PATS,EMB,PAL};
 window.wbFlagWorld=function(n,x,y,w){
  const f=n.flag;if(!f){cx.fillStyle=n.css;cx.fillRect(x,y,w,w*.62);return}
  const cw=8,ch=5,p=px(f,cw,ch),u=w/cw;cx.fillStyle='#1a1410';cx.fillRect(x-u*.3,y-u*.3,w+u*.6,u*ch+u*.6);
  for(let j=0;j<ch;j++)for(let i=0;i<cw;i++){cx.fillStyle=p[j*cw+i];cx.fillRect(x+i*u,y+j*u,u+.004,u+.004)}};
 // ---- NPC + every new nation gets a flag; colour theme follows the primary colour ----
 const _nn=newNation;
 newNation=function(){const n=_nn.apply(this,arguments);if(n){let g=0;while(g++<30&&N.some(o=>o&&o!==n&&o.name===n.name))n.name=NA[(Math.random()*10)|0]+NB[(Math.random()*7)|0]}if(n&&!n.flag){const f=randomFlag((n.id*67+Math.random()*30)%360);apply(n,f)}return n};
 setInterval(()=>{for(const n of N){if(n&&!n.flag)apply(n,randomFlag((n.id*67)%360))}},1500);
 // ---- patch sprites/draw sources (done at runtime on the functions' text is not possible), so wrap helpers ----
 // ---- designer UI ----
 const css=document.createElement('style');
 css.textContent=`#wbFlagEd{position:fixed;inset:0;z-index:260;display:none;align-items:center;justify-content:center;background:rgba(6,10,24,.78)}#wbFlagEd.show{display:flex}
 #wbFlagEd .card{width:min(640px,96vw);max-height:92vh;overflow:auto;padding:14px;background:linear-gradient(#34362b,#22231a);border:4px solid #000;box-shadow:inset 0 0 0 3px #8a6d3b,0 8px 0 #0008;color:#f1e6b8;font:400 8px/1.7 var(--px,monospace)}
 #wbFlagEd h2{margin:0 0 8px;font:400 13px var(--px,monospace);color:#ffd65a;text-shadow:0 2px 0 #000}
 #wbFlagEd .wrap{display:grid;grid-template-columns:200px 1fr;gap:12px}@media(max-width:560px){#wbFlagEd .wrap{grid-template-columns:1fr}}
 #wbFlagEd .pv{border:4px solid #000;box-shadow:0 0 0 3px #8a6d3b;display:block;width:192px;height:120px;image-rendering:pixelated;margin:4px 0 10px}
 #wbFlagEd h4{margin:8px 0 4px;font:400 8px var(--px,monospace);color:#e4a43b;letter-spacing:1px}
 #wbFlagEd .row{display:flex;flex-wrap:wrap;gap:4px}
 #wbFlagEd .opt{padding:2px;background:#16120a;border:3px solid #000;cursor:pointer;line-height:0}#wbFlagEd .opt.on{border-color:#ffd65a;background:#4d3d22}
 #wbFlagEd .opt canvas{width:40px;height:26px;image-rendering:pixelated}#wbFlagEd .opt.e canvas{width:26px;height:26px}
 #wbFlagEd .sw{width:20px;height:20px;border:3px solid #000;cursor:pointer;padding:0}#wbFlagEd .sw.on{outline:3px solid #ffd65a}
 #wbFlagEd .slot{display:flex;gap:6px;align-items:center;margin:4px 0}#wbFlagEd .slot b{width:74px;font-weight:400;color:#ffe7a1}
 #wbFlagEd input[type=color]{width:30px;height:24px;border:3px solid #000;padding:0;background:none;cursor:pointer}
 #wbFlagEd button.b{font:400 8px var(--px,monospace);color:#fff;background:#3c3e32;border:3px solid #000;padding:8px 10px;cursor:pointer;box-shadow:inset 0 2px 0 #5a5c48}
 #wbFlagEd button.b.go{background:#4b9a3a;box-shadow:inset 0 3px 0 #7bc866,inset 0 -3px 0 #2d6a20}#wbFlagEd button.b:hover{filter:brightness(1.15)}
 #wbFlagEd canvas{position:static!important;inset:auto!important;bottom:auto!important;top:auto!important;cursor:default!important;display:block}
 #wbFlagEd canvas.pv{width:192px!important;height:120px!important}
 #wbFlagEd .opt canvas{width:40px!important;height:26px!important}#wbFlagEd .opt.e canvas{width:26px!important;height:26px!important}
 #wbFlagBtn{font:400 8px var(--px,monospace)}`;
 document.head.appendChild(css);
 const ed=document.createElement('div');ed.id='wbFlagEd';document.body.appendChild(ed);
 let draft=null,target=null,first=false;
 function open(n,isFirst){target=n;first=!!isFirst;draft=Object.assign({},n.flag||randomFlag());render();ed.classList.add('show')}
 function close(){ed.classList.remove('show')}
 function render(){
  const slotRow=(key,label)=>'<div class="slot"><b>'+label+'</b><div class="row" style="flex:1">'+PAL.map(c=>'<button class="sw'+(draft[key]===c?' on':'')+'" data-k="'+key+'" data-c="'+c+'" style="background:'+c+'"></button>').join('')+'</div><input type="color" data-k="'+key+'" value="'+draft[key]+'"></div>';
  ed.innerHTML='<div class="card"><h2>'+(first?'DESIGN YOUR FLAG':'EDIT YOUR FLAG')+'</h2><div class="wrap"><div><canvas class="pv" id="wbFlagPv" width="32" height="20"></canvas><div class="row"><button class="b" data-a="rand">RANDOMIZE</button></div><div class="row" style="margin-top:6px"><button class="b go" data-a="save">'+(first?'RAISE THE FLAG':'SAVE FLAG')+'</button>'+(first?'':'<button class="b" data-a="cancel">CANCEL</button>')+'</div><h4 style="margin-top:10px">YOUR COLOURS THEME</h4><div style="color:#aeb08f">Your primary colour tints your homes, borders and banners.</div></div><div>'
  +'<h4>PATTERN</h4><div class="row" id="wbFlagPats"></div><h4>EMBLEM</h4><div class="row" id="wbFlagEmbs"></div><h4>COLOURS</h4>'+slotRow('a','Primary')+slotRow('b','Secondary')+slotRow('c','Emblem')+'</div></div></div>';
  const pats=ed.querySelector('#wbFlagPats');PATS.forEach((p,i)=>{const d=document.createElement('div');d.className='opt'+(draft.p===i?' on':'');d.title=p[0];d.dataset.p=i;d.appendChild(canvas(Object.assign({},draft,{p:i,e:0}),8,5,1));pats.appendChild(d)});
  const embs=ed.querySelector('#wbFlagEmbs');EMB.forEach((e,i)=>{const d=document.createElement('div');d.className='opt e'+(draft.e===i?' on':'');d.title=e[0];d.dataset.e=i;const c=document.createElement('canvas');c.width=7;c.height=7;const g=c.getContext('2d');g.fillStyle='#2a2a2a';g.fillRect(0,0,7,7);if(e[1]){g.fillStyle='#f1e6b8';e[1].forEach((row,y)=>[...row].forEach((ch,x)=>{if(ch==='#')g.fillRect(x,y,1,1)}))}else{g.fillStyle='#777';g.fillRect(2,3,3,1)}d.appendChild(c);embs.appendChild(d)});
  const pv=ed.querySelector('#wbFlagPv'),g=pv.getContext('2d'),p=px(draft,32,20);for(let j=0;j<20;j++)for(let i=0;i<32;i++){g.fillStyle=p[j*32+i];g.fillRect(i,j,1,1)}}
 ed.addEventListener('click',e=>{
  const t=e.target.closest('[data-p],[data-e],.sw,[data-a]');if(!t)return;
  if(t.dataset.p!=null){draft.p=+t.dataset.p;render()}
  else if(t.dataset.e!=null){draft.e=+t.dataset.e;render()}
  else if(t.classList.contains('sw')){draft[t.dataset.k]=t.dataset.c;render()}
  else if(t.dataset.a==='rand'){draft=randomFlag();render()}
  else if(t.dataset.a==='cancel')close();
  else if(t.dataset.a==='save'){if(target){apply(target,draft);target._flagSet=true;try{log(target.name+' raises a new flag.')}catch(x){}if(window.pnl)window.pnl(true)}close()}});
 ed.addEventListener('input',e=>{const t=e.target;if(t.type==='color'){draft[t.dataset.k]=t.value;const pv=ed.querySelector('#wbFlagPv');if(pv){const g=pv.getContext('2d'),p=px(draft,32,20);for(let j=0;j<20;j++)for(let i=0;i<32;i++){g.fillStyle=p[j*32+i];g.fillRect(i,j,1,1)}}}});
 // top-bar button + auto-open on founding
 const flagAction=()=>{const n=N[window.WB_PLAYER];if(surv()&&n)open(n,false);else try{toast('Found your nation first.')}catch(e){}};
 setInterval(()=>{
  const n=surv()&&window.WB_PLAYER!=null?N[window.WB_PLAYER]:null;
  if(n&&!n._flagSet&&!n._flagAsked&&!ed.classList.contains('show')&&!document.querySelector('#title:not(.gone)')){n._flagAsked=true;open(n,true)}
 },700);
 window.WarboxFlag={open};
 const nationPanel=document.getElementById('nd');
 if(nationPanel){const addFlagButton=()=>{if(!nationPanel.querySelector('#wbNationFlagBtn')){const b=document.createElement('button');b.id='wbNationFlagBtn';b.textContent='EDIT NATION FLAG';b.style.cssText='width:100%;margin:6px 0 10px;padding:8px;font:inherit;background:#34362b;border:2px solid #111;color:#f1e6b8;cursor:pointer';b.addEventListener('click',flagAction);nationPanel.prepend(b)}};new MutationObserver(addFlagButton).observe(nationPanel,{childList:true});addFlagButton();}
})();


/* ===== Conquest layer: war-first objectives, faster pace, military vehicles, victory & defeat, streamlined UI ===== */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const surv=()=>window.WB_MODE==='survival';
 const player=()=>surv()&&window.WB_PLAYER!=null?N[window.WB_PLAYER]:null;
 const say=m=>{try{toast(m)}catch(e){}try{log(m)}catch(e){}};
 // ---------------- military vehicle roster ----------------
 const MIL={
  scout:{name:'Scout Tank',k:.82,tint:'#d8c27a',hp:165,speed:.30,mul:.38,stand:1.8,cost:{iron:6,gold:4,ammo:2},desc:'Fast, light and cheap. Raids enemy buildings quickly but dies fast.'},
  heavy:{name:'Heavy Tank',k:1.28,tint:'#262c2a',hp:600,speed:.12,mul:1.25,stand:1.8,cost:{iron:22,gold:14,ammo:4},desc:'Slow armoured juggernaut that deals huge damage to buildings.'},
  arty:{name:'Artillery',k:1,tint:'#7a4a2a',hp:210,speed:.14,mul:.82,stand:7,cost:{iron:15,gold:10,ammo:4},desc:'Shells enemy buildings from 7 tiles away, out of reach of defenders.'}
 };
 window.WB_MIL=MIL;
 const _vs=vehSprite;
 vehSprite=function(type,n,cargo,v){
  const s=_vs.apply(this,arguments),M=MIL[type];if(!M||!s||!s.c)return s;
  const k=M.k,w=Math.round(s.c.width*k),h=Math.round(s.c.height*k),o=document.createElement('canvas');o.width=w;o.height=h;
  const g=o.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(s.c,0,0,w,h);
  g.globalCompositeOperation='source-atop';g.globalAlpha=.32;g.fillStyle=M.tint;g.fillRect(0,0,w,h);g.globalAlpha=1;g.globalCompositeOperation='source-over';
  const ax=Math.round(s.ax*k),ay=Math.round(s.ay*k);
  if(type==='arty'){g.fillStyle='#15110d';g.fillRect(ax-1,ay-17,3,10);g.fillStyle='#5a6068';g.fillRect(ax,ay-17,1,9)}
  if(type==='heavy'){g.fillStyle='#15110d';g.fillRect(ax-3,ay-15,7,2)}
  return{c:o,ax,ay}};
 function garageOf(n){return n.hs.filter(h=>(h.type==='Garage'||h.type==='Factory')&&h.stage>=2&&Hs.includes(h))[0]}
 const afford=(n,c)=>Object.entries(c).every(([k,v])=>(n.stock[k]||0)>=v);
 const pay=(n,c)=>Object.entries(c).forEach(([k,v])=>n.stock[k]-=v);
 function spawnMil(n,kind,quiet){
  const M=MIL[kind];if(!M||!n)return false;const g=garageOf(n);
  const fail=m=>{if(!quiet)say(m);return false};
  if(!g)return fail('Build a Garage first (needs Internal Combustion).');
  if(!n.en.size)return fail('Declare war on a rival first.');
  if(vehicles.filter(v=>v.n===n.id&&MIL[v.type]).length>=18)return fail('Vehicle cap reached.');
  if(!afford(n,M.cost))return fail(M.name+' needs '+Object.entries(M.cost).map(([k,v])=>v+' '+k).join(', ')+'.');
  const v={n:n.id,roadRef:roadGrid,fromBuilding:g,toBuilding:g,t:0,dir:1,type:kind,speed:M.speed,cargoKind:null,cargoAmount:0,phase:'outbound',hp:M.hp,homeB:g,mul:M.mul,stand:M.stand,armed:true};
  if(!tankAssault(v,n,g))return fail('No reachable enemy building by land.');
  pay(n,M.cost);vehicles.push(v);fx.push({x:g.x,y:g.y,l:8,t:'s'});
  if(!quiet)say(n.name+' deploys a '+M.name+'.');return true}
 window.WBMil={spawnMil,MIL};
 const DIFFS={easy:{iv:90,tgt:.25,start:5000,mil:140,boost:1},normal:{iv:45,tgt:.55,start:3300,mil:70,boost:0},hard:{iv:28,tgt:.85,start:1700,mil:40,boost:-1}};
 const DIFF=()=>DIFFS[window.WB_DIFFICULTY]||DIFFS.normal;
const boosted=new Set();
 function headStart(n){if(boosted.has(n.id))return;boosted.add(n.id);const b=DIFF().boost;if(b>0){n.stock.food+=40;n.stock.wood+=40;n.stock.stone+=25;n.stock.iron+=15;n.stock.gold+=25}}
 // ---------------- conquest HUD + victory/defeat ----------------
 const css=document.createElement('style');
 css.textContent=`#wbConq{position:fixed;left:50%;top:92px;transform:translateX(-50%);z-index:20;display:none;padding:6px 14px;background:linear-gradient(#45473a,#2d2e24);border:3px solid #15160f;box-shadow:inset 0 3px 0 #6a6c58,inset 0 0 0 2px #8a6d3b;font:400 9px var(--px,monospace);color:#f6e7a8;letter-spacing:1px;white-space:nowrap}
 #wbConq b{color:#ff8a6a;font-weight:400}#wbConq i{font-style:normal;color:#b8d9a0}
 #wbEnd{position:fixed;inset:0;z-index:400;display:none;align-items:center;justify-content:center;background:rgba(6,10,24,.8)}#wbEnd.show{display:flex}
 #wbEnd .card{width:min(440px,92vw);padding:20px;text-align:center;background:linear-gradient(#34362b,#22231a);border:4px solid #000;box-shadow:inset 0 0 0 3px #8a6d3b,0 8px 0 #0008;color:#f1e6b8;font:400 9px/1.9 var(--px,monospace)}
 #wbEnd h1{margin:0 0 10px;font:400 18px var(--px,monospace);color:#ffd65a;text-shadow:0 3px 0 #000}#wbEnd.lose h1{color:#ff6a5a}
 #wbEnd .row{display:flex;gap:6px;margin-top:14px}#wbEnd button{flex:1;font:400 9px var(--px,monospace);color:#fff;background:#3c3e32;border:3px solid #000;padding:10px;cursor:pointer;box-shadow:inset 0 2px 0 #5a5c48}#wbEnd button.go{background:#4b9a3a}
 body.wbLite #tod,body.wbLite #ledgerToggle,body.wbLite #perfBtn,body.wbLite #led{display:none!important}
 #wbSpd{display:none!important}`;
 document.head.appendChild(css);
 const hud=document.createElement('div');hud.id='wbConq';document.body.appendChild(hud);
 const end=document.createElement('div');end.id='wbEnd';document.body.appendChild(end);
 const seen=new Set();let ended=false,startDay=null;
 function stats(){const n=player();return n?'Day '+(day-(startDay||0))+' · '+n.hs.length+' buildings · '+n.pop+' citizens · '+n.sol+' soldiers':''}
 function showEnd(win){ended=true;end.className='show'+(win?'':' lose');
  end.innerHTML='<div class="card"><h1>'+(win?'WORLD CONQUERED':'YOUR NATION HAS FALLEN')+'</h1>'+(win?'Every rival nation has been destroyed. The world is yours.':'Your last city has been lost.')+'<br><br><span style="color:#b8d9a0">'+(win?stats():'Rivals destroyed: '+(seen.size-[...seen].filter(i=>N[i]).length))+'</span><div class="row">'+(win?'<button id="wbEk">KEEP PLAYING</button>':'<button id="wbEk">KEEP WATCHING</button>')+'<button class="go" id="wbEh">HOME SCREEN</button></div></div>';
  $('wbEk').onclick=()=>end.classList.remove('show');$('wbEh').onclick=()=>location.reload()}
 let wasPlayer=false;
 setInterval(()=>{
  if(!surv()){hud.style.display='none';return}
  document.body.classList.add('wbLite');
  const pid=window.WB_PLAYER,me=pid!=null?N[pid]:null;
  for(const n of N)if(n&&n.id!==pid)seen.add(n.id);
  if(pid!=null)seen.delete(pid);
  if(me){wasPlayer=true;if(startDay==null)startDay=day;headStart(me)}
  const alive=[...seen].filter(i=>N[i]).length,dead=seen.size-alive;
  if(me&&window._wbDead!=null&&dead>window._wbDead){try{toast(' A rival nation has been destroyed! '+alive+' left.');log('A rival nation has fallen. '+alive+' remain.')}catch(e){}}
  window._wbDead=me?dead:null;
  hud.style.display=me?'block':'none';
  if(me)window.WB_CONQ={dead:dead,total:seen.size};hud.innerHTML=' RIVALS <b>'+alive+'</b> LEFT · <i>'+dead+'/'+seen.size+' destroyed</i>';
  if(!ended&&wasPlayer){if(!me&&pid!=null)showEnd(false);else if(me&&seen.size>0&&alive===0)showEnd(true)}
 },800);
 // ---------------- pace + AI aggression ----------------
 const sp=$('sp');if(sp)sp.value=6;
 // Simulation speed is fixed at normal 1x; no speed selector or startup acceleration.
 let lastDay=-1;
 const _tick=tick;
 tick=function(){const r=_tick.apply(this,arguments);if(day!==lastDay){lastDay=day;try{daily()}catch(e){}}return r};
 function nearest(n,list){let b=null,bd=1e9;for(const o of list){const a=n.cityCenter,c=o.cityCenter;if(!a||!c)continue;const d=Math.hypot(dX(a.x,c.x),a.y-c.y);if(d<bd){bd=d;b=o}}return b}
 function daily(){
  if(!surv())return;
  const me=player();
  const D=DIFF();
  if(day%D.iv===0){
   // v95: a battered AI sues for peace and rests, so wars are costly but nations are not wiped out in minutes
   for(const n of N){if(!n||n===me)continue;n.peakPop=Math.max(n.peakPop||0,n.pop);if(!n.en.size)continue;
    if(n.pop<=Math.max(12,n.peakPop*.4)||(n.warWeariness||0)>=36){for(const e of [...n.en])setWar(n.id,e,false);n.peaceUntil=day+3200;try{log(n.name+' sues for peace.')}catch(x){}}}
   // Nations remain neutral unless the player or a deliberate diplomacy action starts a war.
   // No background target selection or automatic declarations occur here.
  }
  if(day%D.mil===0){for(const n of N){if(!n||n===me||!n.en.size||!garageOf(n))continue;spawnMil(n,['scout','heavy','arty'][(Math.random()*3)|0],true)}}
 }
 // ---------------- armoury powers in the War tab ----------------
 const R=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
 TOOL_ART.w_scout=R(3,13,18,6,'#b8a45e')+R(3,13,18,1,'#e2d08a')+R(7,8,9,5,'#a08c4a')+R(15,9,8,2,'#2a2a22')+R(4,19,16,3,'#2c302d')+R(7,10,3,2,'#e7ddbd');
 TOOL_ART.w_heavy=R(2,12,20,8,'#4c5650')+R(2,12,20,1,'#7a8a80')+R(6,5,12,7,'#3b443f')+R(6,5,12,1,'#6a7a70')+R(17,7,7,3,'#1c211e')+R(3,20,18,3,'#1d201e')+R(9,7,3,3,'#9a3a2a');
 TOOL_ART.w_arty=R(3,14,17,6,'#7a6a3a')+R(3,14,17,1,'#a8964e')+R(9,10,7,4,'#5a4e2a')+R(13,1,3,12,'#2a2a22')+R(14,0,1,10,'#7a828a')+R(4,20,15,3,'#2c302d');
 Object.assign(TOOL_NAME,{w_scout:'Scout: fast raider tank (6 iron, 4 gold, 2 ammo)',w_heavy:'Heavy: armoured juggernaut (22 iron, 14 gold, 4 ammo)',w_arty:'Artillery: long-range siege (15 iron, 10 gold, 4 ammo)'});
 const war=TABS.find(t=>t[0]==='war');if(war&&!war[3].some(g=>g.includes('w_scout')))war[3].splice(2,0,['w_scout','w_heavy','w_arty','w_gunboat','w_destroyer','w_fighter','w_bomber']);
 const _setTool=setTool;
 setTool=function(t){if(MIL[t.slice(2)]&&t.startsWith('w_')){const n=player()||(surv()?null:N[active]);if(!n)return say('Found your nation first.');spawnMil(n,t.slice(2));return}return _setTool.apply(this,arguments)};
 // ---------------- streamlined Nations panel ----------------
 const HIDE=new Set(['Society (selected nation)','Culture landmarks','Research effects','Branching research','Overseas colonies','Space programme','Nation controls','Buildings','Connected settlements','Diplomacy','Selected nation orders']);
 function declutter(){
  if(!surv())return;
  for(const box of [$('rp'),$('nd')]){if(!box)continue;let hide=false;
   for(const el of box.children){
    if(el.id==='wbMilestones'||el.id==='nl'||el.id==='nd'||el.id==='wbShop')continue;
    if(el.tagName==='H3'){hide=HIDE.has(el.textContent.trim())}
    else if(el.tagName==='SMALL'||el.id==='soc')el.style.display='none';
    el.style.display=hide||el.tagName==='SMALL'||el.id==='soc'?'none':''}}
  const nd=$('nd');if(nd)nd.style.maxHeight='none'}
 const mo=new MutationObserver(()=>{clearTimeout(mo._t);mo._t=setTimeout(declutter,60)});
 const rp=$('rp'),nd=$('nd');if(rp)mo.observe(rp,{childList:true});if(nd)mo.observe(nd,{childList:true});
 setInterval(declutter,1500);
})();


/* ===== Advisor: always tells the player what to do next, warns about danger, one-click attack ===== */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const surv=()=>window.WB_MODE==='survival';
 const player=()=>surv()&&window.WB_PLAYER!=null?N[window.WB_PLAYER]:null;
 const css=document.createElement('style');
 css.textContent=`#wbAdv{position:fixed;left:12px;top:132px;z-index:19;display:none;width:min(330px,60vw);padding:8px 10px;background:linear-gradient(#34362b,#22231a);border:3px solid #15160f;box-shadow:inset 0 0 0 2px #8a6d3b,0 4px 0 rgba(0,0,0,.4);font:400 8px/1.7 var(--px,monospace);color:#f1e6b8}
 #wbAdv .t{color:#ffd65a;letter-spacing:1px}#wbAdv .w{color:#ff8a6a;margin-top:3px}#wbAdv .r{display:flex;gap:5px;margin-top:6px}
 #wbAdv button{font:400 8px var(--px,monospace);color:#fff;background:#3c3e32;border:3px solid #000;padding:5px 8px;cursor:pointer;box-shadow:inset 0 2px 0 #5a5c48}
 #wbAdv button.atk{background:#c33f2c;box-shadow:inset 0 2px 0 #ff8a6a,inset 0 -3px 0 #8a2a1c}#wbAdv button:hover{filter:brightness(1.15)}
 #wbAdv.pulse{animation:wbPulseB .9s steps(2) infinite}@keyframes wbPulseB{50%{border-color:#ff6a5a}}
 @media(max-width:700px){#wbAdv{top:auto;bottom:150px}}`;
 document.head.appendChild(css);
 const box=document.createElement('div');box.id='wbAdv';document.body.appendChild(box);
 let lastHtml='',warnAt=0;
 const dist=(a,b)=>Math.hypot(dX(a.x,b.x),a.y-b.y);
 function nearestRival(me){let b=null,bd=1e9;const c=me.cityCenter;if(!c)return null;for(const o of N){if(!o||o.id===me.id||!o.cityCenter)continue;const d=dist(c,o.cityCenter);if(d<bd){bd=d;b=o}}return b}
 function attack(){
  const me=player();if(!me)return;
  let t=[...me.en].map(i=>N[i]).filter(Boolean)[0]||nearestRival(me);
  if(!t){try{toast('No rivals left.')}catch(e){}return}
  if(!me.en.has(t.id))setWar(me.id,t.id,true);
  me._stance='push';
  if(window.WarCmd)try{WarCmd.run('w_levy')}catch(e){}
  try{toast('Attacking '+t.name+'! Army set to PUSH.');log('You march on '+t.name+'.')}catch(e){}
 }

 function buildIt(){
  const BI={Farms:['Farm','Mechanized Farm','Automated Farm'],Barracks:['Barracks'],Blacksmith:['Blacksmith','Ironworks'],Garage:['Garage'],Expand:['District Hall'],Citizens:['Cottage','Manor','Worker Housing','Apartment']};
  const g=(window.WB_GOALS||[])[0];if(!g||!BI[g.t])return;
  const cards=[...document.querySelectorAll('#wbBuilder button.bb[data-act="build"]')].filter(b=>BI[g.t].includes(b.dataset.v)&&!b.disabled);
  if(!cards.length){try{toast('Not available yet. Research the needed technology first.')}catch(e){}showTab('build');return}
  cards[0].click();try{toast('Click the map where you want it built.')}catch(e){}
 }
 // pause automatically when the tab/window is hidden
 let autoPaused=false;
 document.addEventListener('visibilitychange',()=>{try{if(document.hidden){if(surv()&&!paused){paused=true;autoPaused=true}}else if(autoPaused){paused=false;autoPaused=false}}catch(e){}});
 function threat(me){
  let best=null,bd=14;
  for(const p of P){if(!p||p.hp<=0||!p.s||!me.en.has(p.n))continue;
   for(const h of me.hs){if(h.hp<=0||h.stage<2)continue;const d=dist(p,h);if(d<bd){bd=d;best=h}}}
  return best}
 function update(){
  if(!surv()){box.style.display='none';return}
  const me=player();let t='',w='',btn='';
  if(!me){
   const free=P.filter(p=>p&&!p.n&&p.hp>0).length;
   t='STEP 1 · FOUND YOUR NATION';w=free?free+' settlers placed. Keep placing until you have 10 or more.':'Pick the Human tool, then click or drag on green land to place people.';
  }else{
   const food=Math.floor(me.stock.food||0),hc=typeof housingCapacity==='function'?housingCapacity(me):0;
   const g=(window.WB_GOALS||[])[0],th=threat(me);
   if(th){w=' ENEMY ATTACKING YOUR BUILDINGS! Raise Levy, Elite Guard or Battle Cry in the War tab.'}
   else if(food<4&&me.pop>12)w=' Food is running out. Build more Farms.';
   else if(hc&&hc<me.pop)w=' Not enough homes. Build houses before you grow.';
   else if(window.WBFleet&&window.WBFleet.hint(me))w=window.WBFleet.hint(me);
   if(!me.en.size&&me.sol>=12)t='READY? · Your army can attack. Press ATTACK.';
   else if(g)t='NEXT · '+g.t.toUpperCase()+': '+g.h;
   else t='All goals done. Crush your rivals!';
   const BI={Farms:['Farm','Mechanized Farm','Automated Farm'],Barracks:['Barracks'],Blacksmith:['Blacksmith','Ironworks'],Garage:['Garage'],Expand:['District Hall'],Citizens:['Cottage','Manor','Worker Housing','Apartment']};
   const bi=g&&BI[g.t]&&!th?'<button class="atk" style="background:#4b9a3a" data-a="bi">BUILD IT</button>':'';
   btn=bi+'<button data-a="build">OPEN BUILD</button><button data-a="war">WAR TAB</button><button class="atk" data-a="atk"> ATTACK NEAREST</button>';
  }
  const html='<div class="t">'+t+'</div>'+(w?'<div class="w">'+w+'</div>':'')+(btn?'<div class="r">'+btn+'</div>':'');
  box.classList.toggle('pulse',!!w&&w.indexOf('')===0);
  if(html!==lastHtml){lastHtml=html;box.innerHTML=html}
  box.style.display='block'}
 box.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='bi')buildIt();else if(a==='build')showTab('build');else if(a==='war')showTab('war');else if(a==='atk')attack()});
 setInterval(update,900);
 // keyboard shortcuts
 addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||''))return;
  if(document.querySelector('#title:not(.gone)')||document.querySelector('#wbOv.show,#wbFlagEd.show,#wbEnd.show,#wbTour.show'))return;
  const k=e.key.toLowerCase();
  if(k==='b'&&surv())showTab('build');else if(k==='w'&&surv())showTab('war');else if(k==='f'&&surv())document.getElementById('wbNationFlagBtn')?.click();
  else if(k==='a'&&surv()&&player())attack();
  });
 window.WBAdvisor={attack};
})();

/* ===== Pixel icon set: replaces emoji in the UI with game-style sprites ===== */
(function(){
const PAL={'.':null,o:'#7a4a00',y:'#ffd23f',Y:'#fff0a0',b:'#8a5a2b',d:'#5a3a1c',w:'#f2f2f2',l:'#9fb4d8',s:'#aab4c0',g:'#58c04a',G:'#2f7a2c',r:'#e04040',R:'#a02020',k:'#202028',B:'#3b6fd8',n:'#4a4f5c',h:'#8d97a6',O:'#ff8a28',p:'#e8a8b8',t:'#c9a070'};
const G={
wheat:["...y.y..","..yyyyy.","...yyy..","..y.y.y.","...yyy..","....g...","....g...","....g..."],
wood:["..bbbb..",".bddddb.","bdyyyydb","bdyddydb","bdyyyydb",".bddddb.","..bbbb..","........"],
stone:["........","..hhhh..",".hhhhhs.","hhhhhsss","hhhhsssn","hssssnnn",".nnnnnn.","........"],
iron:["........","..wwwww.",".wllllls","wlllllss","wsssssss","ssnnnnnn","........","........"],
gold:["..oooo..",".oyyYyo.","oyyYyyyo","oyyoyyyo","oyyoyyyo","oyyyyyyo",".oyyyyo.","..oooo.."],
sword:["......ww",".....www","....www.","b..www..",".bww....","..bb....",".bdb....","bd.b...."],
shield:["dddddddd","dllllBBd","dllllBBd","dllllBBd",".dllBBd.",".dllBBd.","..dBBd..","...dd..."],
skull:["..wwww..",".wwwwww.","wwkwwkww","wwkwwkww",".wwwwww.","..wkkw..","..wwww..","...w.w.."],
flag:[".drrrr..",".drrrrr.",".drrrr..",".d......",".d......",".d......",".d......","ddd....."],
save:["nnnnnnn.","nsssssnn","nsssssnn","nnnnnnnn","nwwwwwwn","nwwkkwwn","nwwkkwwn","nnnnnnnn"],
menu:["........","wwwwwwww","........","wwwwwwww","........","wwwwwwww","........","........"],
hammer:["hhhhhh..","hhhhhhh.","hhhhhh..","..bb....","..bb....","..bb....","..bb....","..bb...."],
warn:["...oo...","..oyyo..","..okko..",".oykkyo.",".oyyyyo.","oyykkyyo","oyyyyyyo","oooooooo"],
check:["......g.",".....gg.","g...gg..","gg.gg...",".ggg....","..g.....","........","........"],
cross:["r.....r.",".r...r..","..r.r...","...r....","..r.r...",".r...r..","r.....r.","........"],
star:["...yy...","...yy...","yyyyyyyy",".yyyyyy.","..yyyy..","..yyyy..",".yy..yy.",".y....y."],
bolt:["....yy..","...yy...","..yy....","..yyyy..","....yy..","...yy...","...y....","........"],
fire:["....r...","...rr...","..rOr.r.",".rOOrrr.",".rOYOOr.",".rOYYOr.","..rOOr..","...rr..."],
sun:["...y....","..yyy...",".yyyyy..","yyyyyyy.","bbbbbbbb","BBBBBBBB","bBBbBBbB","BBBBBBBB"],
castle:["w.w.w.w.","wwwwwww.","wwkwkww.","wwwwwww.","wwkkkww.","wwkkkww.","wwkkkww.","nnnnnnn."],
book:["..bbbbb.",".bwwwwwb",".bwkkkwb",".bwwwwwb",".bwkkkwb",".bwwwwwb","..bbbbb.","........"],
peace:["..wwww..",".w.w.ww.","w..w..ww","wwwwwwww","w.w.w.ww",".w..w.w.","..wwww..","........"],
person:["..tttt..",".tttttt.",".tttttt.","..tttt..",".BBBBBB.","BBBBBBBB","BBBBBBBB","........"],
pick:[".sssss..","s...sss.","....bsss","...b...s","..b.....",".b......","b.......","........"],
hand:["..t.t...",".tttt.t.",".ttttttt",".ttttttt",".ttttttt","..tttttt","...ttttt","....ttt."],
scroll:["bbbbbbb.","bwwwwwwb",".bwkkwb.",".bwwwwb.",".bwkkwb.",".bwwwwb.","bwwwwwwb","bbbbbbb."],
pencil:["......yy",".....yyb","....yyb.","...yyb..","..yyb...",".pyb....","pp......","........"],
gear:["...hh...",".h.hh.h.","..hhhh..","hhh..hhh","hhh..hhh","..hhhh..",".h.hh.h.","...hh..."],
bomb:["......y.",".....y..","...nnn..","..nnnnn.",".nnwnnn.",".nnnnnn.","..nnnn..","........"],
town:["...r....","..rrr...",".rrrrr..","wwwwwww.","wkwwwkw.","wkwwwkw.","wwwwwww.","........"]
};
const M={'⚑':'flag','☰':'menu','✓':'check','✕':'cross','★':'star','✎':'pencil'};
// Never allow empty match keys: an empty regex alternative matches between every character.
const keys=Object.keys(M).filter(k=>k.length>0).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
const RE=new RegExp('('+keys.join('|')+')\\uFE0F?','g');
const cache={};
function svg(name){if(cache[name])return cache[name];const g=G[name];let r='';g.forEach((row,y)=>{let x=0;while(x<8){const c=row[x];if(c==='.'||!PAL[c]){x++;continue}let e=x;while(e<8&&row[e]===c)e++;r+='<rect x="'+x+'" y="'+y+'" width="'+(e-x)+'" height="1" fill="'+PAL[c]+'"/>';x=e}});return cache[name]='<svg class="pxi" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">'+r+'</svg>'}
window.WBIcon=(n)=>svg(n);window.WB_ICONS=Object.keys(G);
const st=document.createElement('style');st.textContent='.pxi{display:inline-block;width:1.05em;height:1.05em;vertical-align:-.17em;margin:0 .12em 0 0;image-rendering:pixelated;filter:drop-shadow(1px 1px 0 rgba(0,0,0,.55))}button .pxi:only-child{margin:0}';document.head.appendChild(st);
const SKIP=new Set(['SCRIPT','STYLE','TEXTAREA','TITLE','OPTION','INPUT','SELECT','CANVAS','SVG']);
function conv(root){if(!root||(!root.isConnected&&root!==document.body))return;const base=root.nodeType===3?root.parentNode:root;if(!base||base.closest?.('.pxw'))return;const w=document.createTreeWalker(base,NodeFilter.SHOW_TEXT,{acceptNode(t){const p=t.parentNode;if(!p||SKIP.has(p.nodeName.toUpperCase())||p.closest?.('.pxw'))return NodeFilter.FILTER_REJECT;RE.lastIndex=0;return RE.test(t.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT}});const list=[];let t;while(t=w.nextNode())list.push(t);for(const t of list){const s=t.nodeValue;const sp=document.createElement('span');sp.className='pxw';sp.style.display='contents';sp.innerHTML=s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])).replace(RE,(m,a)=>svg(M[a]));t.parentNode.replaceChild(sp,t)}}
let q=new Set(),sched=false;
function flush(){sched=false;const a=[...q];q=new Set();for(const n of a){try{conv(n.nodeType===3?n.parentNode:n)}catch(e){}}}
new MutationObserver(ms=>{for(const m of ms){if(m.target.classList&&m.target.classList.contains('pxi'))continue;if(m.type==='characterData')q.add(m.target);else for(const n of m.addedNodes)if(n.nodeType===1||n.nodeType===3)q.add(n)}if(q.size&&!sched){sched=true;requestAnimationFrame(flush)}}).observe(document.body,{childList:true,subtree:true,characterData:true});
setTimeout(()=>conv(document.body),300);
})();

/* ===== Flags in nations list ===== */
(function(){const c=document.createElement('style');c.textContent='#toast{top:140px!important;bottom:auto!important;transform:translateX(-50%)!important;max-width:min(420px,60vw)!important;padding:6px 12px!important;font-size:12px!important;opacity:.96}#toast *{font-size:inherit}';document.head.appendChild(c)})();

(function(){const C={};const css=document.createElement('style');css.textContent='[data-i]>i{width:24px!important;height:16px!important;border:2px solid #000;image-rendering:pixelated;background-size:100% 100%!important;display:inline-block}';document.head.appendChild(css);
function url(n){const f=n.flag;if(!f||!window.WBFlag)return null;const k=f.sig||JSON.stringify(f);if(!C[k]){try{C[k]=WBFlag.canvas(f,6,4,4).toDataURL()}catch(e){return null}}return C[k]}
setInterval(()=>{document.querySelectorAll('[data-i]>i').forEach(el=>{const n=N[+el.parentNode.dataset.i];if(!n)return;const u=url(n);if(u&&el.dataset.fu!==u){el.dataset.fu=u;el.style.backgroundImage='url('+u+')'}})},800)})();
/* ===== Fleet sprites: armoured vehicles, warships and aircraft share the Pm pixel palette + outline of the rest of the game ===== */
(function(){
 'use strict';
 const STEEL='#6d747b',STEEL_L='#9aa2a8',DK='#1f2327',TRK='#2c302d',TRK_L='#4a504b',LAMP='#ffe48a';
 const hullCol=(n,t)=>{const C=cultCols(n),st=C.st,base=['#6f8a4a','#59616a',n.css,'#d6deee'][st];
  return t==='scout'?sh(base,1.14):t==='heavy'?sh(base,.76):(st===2?sh(base,.92):st===3?'#b9c4d8':st===1?'#66605a':'#8a7440')};
 const wheel=(P,x,y,r)=>{P.d(x,y,r,'#23262a');P.d(x,y,r-1,'#3b4046');P.p(x,y,STEEL_L)};
 const track=(P,x0,x1,y0,h)=>{P.r(x0,y0,x1-x0,h,TRK);P.r(x0+1,y0,x1-x0-2,1,TRK_L);for(let x=x0+2;x<x1-1;x+=3)P.p(x,y0+h-1,'#14100c');P.d(x0+2,y0+h-3,2,TRK_L);P.d(x1-3,y0+h-3,2,TRK_L);for(let x=x0+6;x<x1-5;x+=5)P.d(x,y0+h-3,2,'#3b403c');};
 // ---------- land: scout / heavy / arty ----------
 function milSide(type,n){
  const C=cultCols(n),css=n.css,acc=C.acc,P=Pm(46,30),gy=26,hc=hullCol(n,type),hl=sh(hc,1.22),hd=sh(hc,.74);
  if(type==='scout'){
   P.r(9,gy-8,26,5,hc);P.r(9,gy-8,26,1,hl);P.r(9,gy-4,26,1,hd);P.l(35,gy-8,39,gy-4,hc);P.l(8,gy-8,6,gy-4,hd);
   P.r(10,gy-6,24,1,css);P.r(33,gy-6,2,2,LAMP);
   [13,21,30].forEach(x=>wheel(P,x,gy-2,3));
   P.r(16,gy-13,11,5,hc);P.r(16,gy-13,11,1,hl);P.r(26,gy-12,1,4,hd);P.r(18,gy-11,3,2,'#a9dfe8');P.p(19,gy-11,'#e5f8fb');
   P.r(27,gy-11,11,2,STEEL);P.r(27,gy-11,11,1,STEEL_L);P.r(37,gy-12,2,4,DK);
   P.r(20,gy-16,4,3,hd);P.r(18,gy-16,3,1,DK);P.p(17,gy-16,DK);P.r(23,gy-17,1,2,'#d9463a');
   return P.fin(23,gy+1)}
  if(type==='heavy'){
   track(P,4,42,gy-7,8);P.r(5,gy-9,36,2,sh(hc,.6));
   P.r(7,gy-16,32,9,hc);P.r(7,gy-16,32,1,hl);P.r(7,gy-8,32,1,hd);P.l(7,gy-16,4,gy-9,hc);P.l(39,gy-16,42,gy-10,hd);
   for(let x=10;x<38;x+=5){P.p(x,gy-14,hl);P.p(x,gy-10,hd)}P.r(8,gy-12,30,1,css);P.r(8,gy-13,30,1,acc);
   P.r(35,gy-14,4,2,LAMP);
   const tx=12,ty=gy-26;P.r(tx,ty,20,10,hc);P.r(tx,ty,20,1,hl);P.r(tx+19,ty+1,1,9,hd);P.r(tx,ty+9,20,1,hd);P.l(tx,ty,tx-2,ty+5,hc);
   P.r(tx+3,ty+3,5,3,css);P.p(tx+4,ty+3,'#fff');P.r(tx+14,ty+2,3,3,hd);
   P.r(tx+20,ty+3,14,4,STEEL);P.r(tx+20,ty+3,14,1,STEEL_L);P.r(tx+33,ty+1,3,8,DK);P.r(tx+19,ty+2,2,6,DK);
   P.r(tx+5,ty-3,6,3,hc);P.r(tx+5,ty-3,6,1,hl);P.r(tx+7,ty-5,1,2,STEEL);P.r(tx+8,ty-6,3,1,DK);
   return P.fin(23,gy+1)}
  // arty: self-propelled howitzer
  track(P,5,35,gy-6,7);
  P.r(7,gy-12,26,6,hc);P.r(7,gy-12,26,1,hl);P.r(7,gy-7,26,1,hd);P.l(32,gy-12,35,gy-7,hd);P.r(9,gy-9,22,1,css);
  P.r(9,gy-20,15,9,hc);P.r(9,gy-20,15,1,hl);P.r(23,gy-19,1,8,hd);P.r(11,gy-17,6,5,DK);P.r(12,gy-16,4,1,'#3a4046');
  for(let i=0;i<3;i++){P.l(20,gy-17-i*0,40,gy-30+i*0,STEEL)}
  for(let k=0;k<=20;k++){const x=20+k,y=gy-17-Math.round(k*.62);P.p(x,y,STEEL_L);P.p(x,y+1,STEEL);P.p(x,y+2,sh(STEEL,.7))}
  P.r(38,gy-31,3,4,DK);P.r(19,gy-19,5,4,hd);P.d(21,gy-17,2,STEEL);
  P.r(24,gy-17,7,4,'#6d4a26');P.r(24,gy-17,7,1,'#a67c46');P.r(25,gy-15,5,1,'#4a3220');
  P.r(1,gy-5,5,4,hd);P.r(1,gy-5,5,1,hl);P.l(1,gy-1,5,gy-1,DK);
  return P.fin(23,gy+1);
 }
 function milFB(type,n,back){
  const C=cultCols(n),css=n.css,acc=C.acc,P=Pm(28,30),gy=26,m=14,hc=hullCol(n,type),hl=sh(hc,1.22),hd=sh(hc,.74);
  if(type==='scout'){
   P.r(3,gy-5,5,5,'#23262a');P.r(20,gy-5,5,5,'#23262a');P.r(3,gy-5,5,1,STEEL);P.r(20,gy-5,5,1,STEEL);
   P.r(6,gy-11,16,7,hc);P.r(6,gy-11,16,1,hl);P.r(21,gy-11,1,7,hd);P.r(6,gy-6,16,1,css);
   P.r(8,gy-16,12,5,hc);P.r(8,gy-16,12,1,hl);P.r(19,gy-16,1,5,hd);
   if(!back){P.r(9,gy-9,3,2,LAMP);P.r(16,gy-9,3,2,LAMP);P.d(14,gy-13,2,DK);P.p(14,gy-13,STEEL);P.r(7,gy-5,14,2,'#3a3f44')}
   else{for(let x=9;x<19;x+=2)P.r(x,gy-9,1,3,hd);P.r(9,gy-10,3,1,'#d9463a');P.r(16,gy-10,3,1,'#d9463a')}
   return P.fin(m,gy+1)}
  if(type==='heavy'){
   track(P,1,8,gy-9,9);track(P,20,27,gy-9,9);P.r(2,gy-11,6,2,hd);P.r(20,gy-11,6,2,hd);
   P.r(7,gy-16,14,9,hc);P.r(7,gy-16,14,1,hl);P.r(20,gy-16,1,9,hd);P.r(8,gy-12,12,1,css);
   P.r(8,gy-25,13,9,hc);P.r(8,gy-25,13,1,hl);P.r(20,gy-24,1,8,hd);P.r(8,gy-17,13,1,hd);
   if(!back){P.d(14,gy-20,3,DK);P.d(14,gy-20,2,'#3a4046');P.p(14,gy-20,STEEL_L);P.r(9,gy-14,3,2,LAMP);P.r(17,gy-14,3,2,LAMP)}
   else{P.r(10,gy-22,9,4,hd);for(let x=11;x<19;x+=2)P.r(x,gy-21,1,2,'#14100c');P.r(9,gy-14,3,2,'#d9463a');P.r(17,gy-14,3,2,'#d9463a')}
   P.r(12,gy-28,4,3,hc);P.p(13,gy-29,DK);
   return P.fin(m,gy+1)}
  track(P,3,9,gy-8,8);track(P,19,25,gy-8,8);
  P.r(8,gy-14,12,7,hc);P.r(8,gy-14,12,1,hl);P.r(19,gy-14,1,7,hd);P.r(9,gy-10,10,1,css);
  P.r(9,gy-21,10,8,hc);P.r(9,gy-21,10,1,hl);P.r(18,gy-20,1,7,hd);
  if(!back){P.r(12,gy-28,4,10,STEEL);P.r(12,gy-28,1,10,STEEL_L);P.r(12,gy-29,4,2,DK);P.r(10,gy-12,3,2,LAMP);P.r(16,gy-12,3,2,LAMP)}
  else{P.r(11,gy-19,6,5,DK);P.r(11,gy-19,6,1,'#3a4046');P.r(12,gy-28,4,9,STEEL);P.r(12,gy-29,4,2,DK);P.r(6,gy-4,5,4,hd);P.r(17,gy-4,5,4,hd)}
  return P.fin(m,gy+1);
 }
 // ---------- sea: gunboat / destroyer ----------
 const hullShip=(n)=>{const st=cultCols(n).st;return['#7d8a92','#5d666e',n.css,'#c8d2e0'][st]};
 function seaSide(kind,n){
  const C=cultCols(n),css=n.css,acc=C.acc,big=kind==='destroyer',w=big?84:56,h=big?40:30,P=Pm(w,h),wl=h-6,hc=hullShip(n),hl=sh(hc,1.2),hd=sh(hc,.72),deck='#8a7a62';
  const L=big?74:48,x0=4;
  // hull: raked bow (right), flat stern (left)
  for(let x=x0;x<x0+L;x++){const t=(x-x0)/L,bow=t>.82?Math.round((t-.82)*(big?36:30)):0,depth=big?9:7;for(let y=wl-depth+bow;y<=wl;y++){const lowEdge=y>=wl-1;let c=y===wl-depth+bow?hl:lowEdge?sh(hc,.5):y>wl-depth+bow+depth*.55?hd:hc;P.p(x,y,c)}}
  P.r(x0,wl-(big?9:7),L-3,1,sh(hc,1.3));P.r(x0+2,wl-(big?5:4),L-8,1,css);P.r(x0+2,wl-(big?4:3),L-8,1,acc);
  for(let x=x0+6;x<x0+L-6;x+=6)P.p(x,wl-(big?7:5),'#15110d');
  // deck + superstructure
  const dy=wl-(big?9:7)-1;P.r(x0+2,dy,L-8,2,deck);P.r(x0+2,dy,L-8,1,sh(deck,1.25));
  if(!big){
   P.r(x0+18,dy-7,13,7,hc);P.r(x0+18,dy-7,13,1,hl);P.r(x0+30,dy-6,1,6,hd);P.r(x0+20,dy-5,8,2,'#a9dfe8');P.r(x0+20,dy-5,8,1,'#e5f8fb');
   P.r(x0+23,dy-13,1,6,'#4d311a');P.r(x0+24,dy-13,5,3,css);P.r(x0+26,dy-14,1,1,'#fff');
   P.r(x0+36,dy-4,6,4,hd);P.r(x0+36,dy-4,6,1,hc);P.r(x0+41,dy-3,9,1,STEEL_L);P.r(x0+41,dy-2,9,1,STEEL);P.r(x0+49,dy-4,2,3,DK);
   P.r(x0+4,dy-3,5,3,hd);P.r(x0+5,dy-4,3,1,STEEL);
   return P.fin(w>>1,wl+1)}
  // destroyer
  P.r(x0+20,dy-9,22,9,hc);P.r(x0+20,dy-9,22,1,hl);P.r(x0+41,dy-8,1,8,hd);for(let x=x0+22;x<x0+40;x+=4)P.r(x,dy-6,3,2,'#a9dfe8');P.r(x0+22,dy-6,18,1,'#e5f8fb');
  P.r(x0+24,dy-15,14,6,hc);P.r(x0+24,dy-15,14,1,hl);P.r(x0+27,dy-13,8,2,'#a9dfe8');
  P.r(x0+30,dy-24,1,9,'#4d311a');P.r(x0+26,dy-20,9,1,STEEL_L);P.r(x0+28,dy-26,5,2,STEEL);P.r(x0+31,dy-28,1,3,'#d9463a');
  P.r(x0+31,dy-25,6,3,css);P.r(x0+36,dy-26,1,1,'#fff');
  P.r(x0+10,dy-11,6,11,'#393b42');P.r(x0+10,dy-11,6,1,'#16130f');P.r(x0+10,dy-8,6,1,css);P.r(x0+15,dy-10,1,10,'#25272c');
  P.r(x0+44,dy-6,9,6,hd);P.r(x0+44,dy-6,9,1,hc);P.r(x0+52,dy-5,12,2,STEEL_L);P.r(x0+52,dy-4,12,1,STEEL);P.r(x0+63,dy-6,2,5,DK);
  P.r(x0+56,dy-9,9,5,hd);P.r(x0+56,dy-9,9,1,hc);P.r(x0+64,dy-8,10,2,STEEL_L);P.r(x0+73,dy-9,2,4,DK);
  P.r(x0+3,dy-5,8,3,hd);P.r(x0+3,dy-5,8,1,hc);P.r(x0+3,dy-4,1,1,DK);
  P.r(x0+44,dy-2,8,2,'#d9463a');P.r(x0+45,dy-2,6,1,'#7a1f18');
  return P.fin(w>>1,wl+1);
 }
 function seaFB(kind,n,back){
  const C=cultCols(n),css=n.css,big=kind==='destroyer',w=big?28:22,h=big?44:30,P=Pm(w,h),wl=h-6,m=w>>1,hc=hullShip(n),hl=sh(hc,1.2),hd=sh(hc,.72),hw=big?9:7;
  for(let y=wl-(big?9:7);y<=wl;y++){const r=y-(wl-(big?9:7)),ww=Math.round(hw*(.55+.45*Math.min(1,(r+1)/4)));for(let x=m-ww;x<=m+ww;x++){let c=r===0?hl:r<2?hc:y===wl?sh(hc,.5):hc;if(x===m-ww)c=sh(c,1.12);if(x===m+ww)c=sh(c,.78);if(r===3)c=css;P.p(x,y,c)}}
  const dy=wl-(big?9:7)-1;P.r(m-hw+2,dy,hw*2-3,2,'#8a7a62');
  if(!big){P.r(m-3,dy-7,7,7,hc);P.r(m-3,dy-7,7,1,hl);if(!back){P.r(m-2,dy-5,5,2,'#a9dfe8')}else P.r(m-2,dy-5,5,2,hd);P.r(m,dy-13,1,6,'#4d311a');P.r(m+1,dy-13,4,2,css);P.r(m-1,dy-10,3,3,hd);if(!back){P.r(m-1,dy-3,3,1,DK);P.r(m,dy-4,1,3,STEEL)}return P.fin(m,wl+1)}
  P.r(m-5,dy-9,11,9,hc);P.r(m-5,dy-9,11,1,hl);P.r(m+5,dy-8,1,8,hd);if(!back)P.r(m-4,dy-6,9,2,'#a9dfe8');
  P.r(m-4,dy-15,9,6,hc);P.r(m-4,dy-15,9,1,hl);P.r(m,dy-25,1,10,'#4d311a');P.r(m-3,dy-21,7,1,STEEL_L);P.r(m-2,dy-27,5,2,STEEL);P.r(m+1,dy-30,1,3,'#d9463a');
  P.r(m-3,dy-11,7,2,css);
  if(!back){P.r(m-3,dy-5,7,5,hd);P.r(m-3,dy-5,7,1,hc);P.r(m,dy-4,1,4,STEEL_L);P.r(m-1,dy-1,3,1,DK)}else{P.r(m-3,dy-4,7,4,hd);P.r(m-3,dy-4,7,1,hc);P.r(m-3,dy-12,7,2,'#393b42')}
  return P.fin(m,wl+1);
 }
 // ---------- air: fighter / bomber ----------
 const airCol=(n,k)=>{const st=cultCols(n).st;return k==='fighter'?['#a6b2c0','#8a929c',n.css,'#e8ecf6'][st]:['#7f8b6a','#6a6e74',sh(n.css,.8),'#c3cde0'][st]};
 function airSide(kind,n){
  const css=n.css,C=cultCols(n),acc=C.acc,hc=airCol(n,kind),hl=sh(hc,1.2),hd=sh(hc,.72);
  if(kind==='fighter'){const P=Pm(48,18);
   for(let x=4;x<44;x++){const t=(x-4)/40,hh=t<.1?1:t>.86?Math.max(0,Math.round((1-t)*14)):3;for(let y=8-hh;y<=8+hh;y++)P.p(x,y,y===8-hh?hl:y>=8+hh-1?hd:hc)}
   P.r(18,5,10,2,'#9fd8ff');P.r(18,5,10,1,'#e5f8fb');P.r(26,6,3,1,sh('#9fd8ff',.7));
   P.l(14,9,24,14,hd);P.l(15,9,25,14,hc);P.l(16,9,26,14,hc);P.r(22,13,5,1,hd);
   P.l(4,7,1,2,hd);P.l(5,7,2,2,hc);P.r(2,3,4,4,hc);P.r(2,3,4,1,hl);P.r(3,4,2,1,css);
   P.l(7,8,3,12,hd);P.l(8,8,5,12,hc);
   P.r(40,8,3,1,DK);P.r(43,8,2,1,'#d9463a');P.r(10,7,18,1,css);
   P.r(6,8,4,2,'#ffb347');P.p(5,8,'#fff3b0');
   P.r(25,12,1,3,DK);P.r(30,12,1,3,DK);
   return P.fin(24,9)}
  const P=Pm(72,26);
  for(let x=4;x<64;x++){const t=(x-4)/60,hh=t<.08?1:t>.88?Math.max(0,Math.round((1-t)*22)):4;for(let y=11-hh;y<=11+hh;y++)P.p(x,y,y===11-hh?hl:y>=11+hh-1?hd:hc)}
  P.r(51,7,9,3,'#9fd8ff');P.r(51,7,9,1,'#e5f8fb');P.r(56,8,2,1,sh('#9fd8ff',.7));
  P.r(10,11,40,1,css);P.r(10,12,40,1,acc);for(let x=14;x<48;x+=6)P.p(x,9,hl);
  P.l(18,12,32,20,hd);P.l(19,12,33,20,hc);P.l(20,12,34,20,hc);P.l(21,12,35,20,hd);
  P.r(26,19,4,3,hd);P.r(26,19,4,1,hc);P.r(33,20,4,3,hd);P.r(33,20,4,1,hc);
  P.l(8,10,2,2,hd);P.l(9,10,4,2,hc);P.l(10,10,6,2,hc);P.r(2,0,6,9,hc);P.r(2,0,6,1,hl);P.r(3,2,3,1,css);
  P.l(8,12,3,17,hd);P.l(9,12,6,17,hc);
  P.r(60,11,3,1,DK);P.r(62,11,3,1,'#d9463a');
  P.r(34,17,5,3,'#2a2e32');P.r(35,19,3,2,'#a6a198');P.r(36,21,1,2,'#d9463a');
  return P.fin(36,12);
 }
 function airFB(kind,n,back){
  const css=n.css,hc=airCol(n,kind),hl=sh(hc,1.2),hd=sh(hc,.72);
  if(kind==='fighter'){const P=Pm(34,18),m=17;
   P.r(m-2,5,5,9,hc);P.r(m-2,5,5,1,hl);P.r(m+2,6,1,8,hd);if(!back){P.r(m-1,3,3,3,'#9fd8ff');P.p(m,3,'#e5f8fb');P.p(m,1,DK);P.r(m-1,13,3,1,'#ffb347')}else{P.r(m-3,12,7,2,hd);P.r(m-1,13,3,1,'#ffb347');P.r(m-1,2,3,5,hc);P.r(m-1,1,3,1,css)}
   P.l(m-3,9,m-15,12,hd);P.l(m-3,10,m-15,13,hc);P.l(m+3,9,m+15,12,hd);P.l(m+3,10,m+15,13,hc);P.r(m-16,12,2,2,css);P.r(m+14,12,2,2,css);
   P.r(m-3,8,2,2,DK);P.r(m+2,8,2,2,DK);
   return P.fin(m,10)}
  const P=Pm(54,22),m=27;
  P.r(m-3,6,7,11,hc);P.r(m-3,6,7,1,hl);P.r(m+3,7,1,10,hd);if(!back){P.r(m-2,4,5,3,'#9fd8ff');P.r(m-2,4,5,1,'#e5f8fb')}else{P.r(m-2,3,5,4,hc);P.r(m-1,2,3,1,css)}
  P.r(m-25,9,22,3,hc);P.r(m-25,9,22,1,hl);P.r(m+4,9,22,3,hc);P.r(m+4,9,22,1,hl);P.r(m-25,11,22,1,hd);P.r(m+4,11,22,1,hd);P.r(m-26,9,2,3,css);P.r(m+25,9,2,3,css);
  for(const ex of [m-16,m-8,m+9,m+17]){P.r(ex-1,12,3,4,'#3a4046');P.r(ex-1,12,3,1,STEEL_L);P.p(ex,15,'#ffb347')}
  P.r(m-4,17,9,2,hd);
  return P.fin(m,11);
 }
 const S={mil:milSide,milFB,sea:seaSide,seaFB,air:airSide,airFB};
 window.WBSprites={
  mil:(type,n,v)=>v==='s'?milSide(type,n):milFB(type,n,v==='b'),
  sea:(kind,n,v)=>v==='s'?seaSide(kind,n):seaFB(kind,n,v==='b'),
  air:(kind,n,v)=>v==='s'?airSide(kind,n):airFB(kind,n,v==='b')};
 // replace the car-looking Scout / Heavy / Artillery sprites with real armoured vehicles
 const _veh=vehSprite;
 vehSprite=function(type,n,cargo,v){
  if(type==='scout'||type==='heavy'||type==='arty'){const m=wbTechN(n);return wbTechFin(window.WBSprites.mil(type,m,v),m)}
  return _veh.apply(this,arguments)};
 // fix: cargo (airlift) aircraft never showed because a wrapper dropped the 5th argument
 const _pl=planeSprite;
 planeSprite=function(n,jet,bomb,v,ak){const m=wbTechN(n);return wbTechFin(_ps16(m,jet,bomb,v,ak),m)};
})();

/* ===== Fleet: military-only warships and aircraft (Gunboat, Destroyer, Fighter, Bomber) ===== */
(function(){
 'use strict';
 const surv=()=>window.WB_MODE==='survival';
 const player=()=>surv()&&window.WB_PLAYER!=null?N[window.WB_PLAYER]:null;
 const say=m=>{try{toast(m)}catch(e){}try{log(m)}catch(e){}};
 const R=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
 const UNITS={
  gunboat:{name:'Gunboat',air:false,hp:270,speed:.2,range:5.5,dmg:5,cd:48,cost:{wood:10,iron:8,gold:4,ammo:2},need:'Harbor',tech:'Shipbuilding',desc:'Cheap coastal raider. Shells enemy buildings from the sea (range 5.5).'},
  destroyer:{name:'Destroyer',air:false,hp:900,speed:.14,range:8.5,dmg:13,cd:58,cost:{iron:24,gold:14,ammo:4},need:'Harbor',tech:'Shipbuilding',desc:'Armoured warship with long-range guns (8.5). Outranges castles and forts.'},
  fighter:{name:'Fighter',air:true,hp:165,speed:.85,range:2.2,dmg:4,cd:24,cost:{iron:9,gold:6,ammo:2},need:'Airport',tech:'Aviation',desc:'Fast aircraft. Hunts enemy planes, then strafes buildings and soldiers.'},
  bomber:{name:'Bomber',air:true,hp:390,speed:.5,range:1.2,dmg:0,cd:0,cost:{iron:20,gold:12,ammo:4},need:'Airport',tech:'Aviation',desc:'Heavy aircraft. Drops bomb runs on any enemy building, even across the sea.'}
 };
 const CAP={sea:6,air:8};
 const DEF=/Castle|Fort|Watch|Bastion|Citadel|Arsenal|Barracks|Tower|Armory|Garrison/;
 const PRIO=/Barracks|Castle|Bastion|Citadel|Arsenal|Fort|Airport|Harbor|Garage|Factory|Watch|Tower|Armory|Garrison/;
 const FL=[];window.WB_FLEET=FL;let seq=0,lastTer=null,planBudget=0;
 const dist=(ax,ay,bx,by)=>hyW(dX(ax,bx),ay-by);
 const alive=h=>h&&h.hp>0&&!h.ruin&&Hs.includes(h);
 const harborOf=n=>Hs.find(h=>h.n===n.id&&h.type==='Harbor'&&h.stage>=2&&h.wdir&&alive(h));
 const airportOf=n=>Hs.find(h=>h.n===n.id&&h.type==='Airport'&&h.stage>=2&&alive(h));
 const afford=(n,c)=>Object.entries(c).every(([k,v])=>(n.stock[k]||0)>=v);
 const pay=(n,c)=>Object.entries(c).forEach(([k,v])=>n.stock[k]-=v);
 const enemyNation=(n,id)=>n.en.has(id);
 const costText=c=>Object.entries(c).map(([k,v])=>v+' '+k).join(', ');
 // ---------------- spawning ----------------
 function spawn(n,kind,quiet,saved){
  const U=UNITS[kind];if(!U||!n)return false;
  const fail=m=>{if(!quiet)say(m);return false};
  const ai=quiet&&!saved;
  if(!saved&&!n.en.size)return fail('Declare war on a rival first.');
  const home=U.air?airportOf(n):harborOf(n);
  if(!home)return fail('Build '+(U.air?'an ':'a ')+U.need+' first (needs '+U.tech+').');
  const kindCap=U.air?'air':'sea';
  if(!saved&&FL.filter(u=>u.n===n.id&&UNITS[u.kind].air===U.air).length>=CAP[kindCap])return fail((U.air?'Aircraft':'Warship')+' cap reached ('+CAP[kindCap]+').');
  let cost=U.cost;if(ai){cost={};for(const[k,v]of Object.entries(U.cost))if(k!=='ammo')cost[k]=Math.ceil(v*.8)}
  if(!saved&&!afford(n,cost))return fail(U.name+' needs '+costText(cost)+'.');
  let x,y;
  if(U.air){const a=acFrom(home);x=a.x;y=a.y}
  else{const pt=portOf(home);if(!pt)return fail('The harbor has no open water.');x=pt.berth.x;y=pt.berth.y}
  if(!saved)pay(n,cost);
  // fleetSave.hp is captured from the live (already upgraded) unit. Restore it as-is
  // and stamp the HP multiplier so reconcile() cannot apply the same upgrade twice.
  const hpMul=window.WB_UPM?window.WB_UPM(n,kind,'hp'):1;
  const maxHp=U.hp*hpMul;
  const u={id:++seq,n:n.id,kind,air:U.air,x,y,hp:saved?Math.max(10,Math.min(maxHp,saved.hp||maxHp)):maxHp,mhp:maxHp,_uh:hpMul,state:'dock',cd:20,wait:saved?0:25,hx:1,hy:0,pts:null,pi:0,target:null,runs:0,maxRuns:0,home};
  FL.push(u);fx.push({x,y,l:8,t:'s'});
  if(!quiet)say(n.name+' launches a '+U.name+'.');
  return true;
 }
 function count(n,air){return FL.filter(u=>u.n===n.id&&(air===undefined||u.air===air)).length}
 // ---------------- helpers ----------------
 function follow(u,sp){let left=sp;
  while(left>0&&u.pts&&u.pi<u.pts.length){const q=u.pts[u.pi],dx=dX(q.x,u.x),dy=q.y-u.y,d=Math.hypot(dx,dy);
   if(d<=left){u.x=wrapXf(q.x);u.y=q.y;left-=d;u.pi++;if(d>.01){u.hx=dx/d;u.hy=dy/d}}
   else{u.x=wrapXf(u.x+dx/d*left);u.y+=dy/d*left;u.hx=dx/d;u.hy=dy/d;left=0}}
  return !u.pts||u.pi>=u.pts.length}
 function flyTo(u,tx,ty,sp){const dx=dX(tx,u.x),dy=ty-u.y,d=Math.hypot(dx,dy);if(d<=sp){u.x=wrapXf(tx);u.y=ty;return true}
  u.hx=dx/d;u.hy=dy/d;u.x=wrapXf(u.x+u.hx*sp);u.y+=u.hy*sp;return false}
 function hurt(u,dmg){u.hp-=dmg}
 function bldDamage(n,h,base){const en=N[h.n];h.hp-=base*(1+n.era*.12)*(en&&hasTech(en,'fortification')?.58:1);if(h.hp<0)h.hp=0}
 // defenders shoot back: soldiers and fortified buildings near the unit
 function hostileFire(u,n,U){
  if((day+u.id)%8!==0)return;let dm=0,bl=0;
  const rs=U.air?3:4;
  for(const p of P){if(!p.s||p.hp<=0||!n.en.has(p.n))continue;if(Math.abs(p.y-u.y)<rs&&dist(p.x,p.y,u.x,u.y)<rs)dm+=U.air?.35:.5}
  for(const h of Hs){if(!alive(h)||h.stage<2||!n.en.has(h.n)||!DEF.test(h.type))continue;if(dist(h.x,h.y,u.x,u.y)<(U.air?6:7.5)){dm+=U.air?1.2:1.6;if(++bl>=3)break}}
  if(dm>0)hurt(u,dm*(u.state==='dock'?0:1));
 }
 function enemyFleet(u,n,rng){let b=null,bd=rng;for(const q of FL){if(q===u||q.hp<=0||!n.en.has(q.n))continue;const d=dist(q.x,q.y,u.x,u.y);if(d<bd){bd=d;b=q}}return b}
 // ---------------- naval ----------------
 function seaFlood(sx,sy){
  const total=W*H,par=new Int32Array(total).fill(-2),dst=new Float32Array(total),q=new Int32Array(total);let qh=0,qt=0;
  const s=sy*W+sx;q[qt++]=s;par[s]=-1;
  const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  while(qh<qt){const c=q[qh++],px=c%W,py=(c/W)|0;for(const[dx,dy]of dirs){const nx=wrapXf(px+dx),ny=py+dy;if(!isSea(nx,ny))continue;if(dx&&dy&&(!isSea(px+dx,py)||!isSea(px,py+dy)))continue;const k=ny*W+(nx|0);if(par[k]!==-2)continue;par[k]=c;dst[k]=dst[c]+(dx&&dy?1.41:1);q[qt++]=k}}
  return{par,dst};
 }
 function pathFrom(u,par,goal){const raw=[];for(let k=goal;k>=0;k=par[k])raw.push({x:(k%W)+.5,y:((k/W)|0)+.5});raw.reverse();
  raw[0]={x:u.x,y:u.y};const out=[raw[0]];let i=0;
  while(i<raw.length-1){let j=raw.length-1;while(j>i+1&&!clearSea(raw[i],raw[j]))j--;out.push(raw[j]);i=j}
  out.shift();return out}
 // choose the enemy building we can shell from open water (shore bombardment) and plot a sea route to a firing position
 function planSea(u,n,U){
  const sx=wrapXf(u.x)|0,sy=u.y|0;
  if(!isSea(sx,sy)&&!nudge(u)){u.wait=120;return false}
  const sx2=wrapXf(u.x)|0,sy2=u.y|0;
  const foes=Hs.filter(h=>alive(h)&&h.stage>=2&&n.en.has(h.n)).map(h=>[dist(h.x,h.y,u.x,u.y),h]).sort((a,b)=>a[0]-b[0]).slice(0,45);
  if(!foes.length){u.wait=80;return false}
  const{par,dst}=seaFlood(sx2,sy2),rr=Math.floor(U.range*.85);let best=null,bs=1e9;
  for(const[,h]of foes){const hx=h.x|0,hy=h.y|0;let bt=-1,bd=1e9;
   for(let dy=-rr;dy<=rr;dy++)for(let dx=-rr;dx<=rr;dx++){const dd=Math.hypot(dx,dy);if(dd>rr||dd<1.5)continue;const yy=hy+dy;if(yy<1||yy>=H-1)continue;const k=yy*W+(wrapXf(hx+dx)|0);if(par[k]===-2)continue;if(dst[k]<bd){bd=dst[k];bt=k}}
   if(bt<0)continue;const sc=bd-(PRIO.test(h.type)?14:/City Center|Town Hall|Capital/.test(h.type)?8:0)+(planned(n,h)?6:0);
   if(sc<bs){bs=sc;best={h,k:bt}}}
  if(!best){u.wait=150;return false}
  u.target=best.h;u.pts=pathFrom(u,par,best.k);u.pi=0;u.state='sail';return true}
 function nudge(u){for(let r=1;r<=4;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const x=u.x+dx,y=u.y+dy;if(isSea(x,y)){u.x=wrapXf((x|0)+.5);u.y=(y|0)+.5;return true}}return false}
 const planned=(n,h)=>FL.some(q=>q.n===n.id&&q.target===h);
 function planHome(u,n){const hb=harborOf(n);if(!hb){u.state='idle';u.wait=200;return}const pt=portOf(hb);if(!pt){u.state='idle';u.wait=200;return}
  if(dist(u.x,u.y,pt.berth.x,pt.berth.y)<.6){u.state='dock';u.x=pt.berth.x;u.y=pt.berth.y;return}
  const sx=wrapXf(u.x)|0,sy=u.y|0;if(!isSea(sx,sy)||planBudget<=0){u.state='idle';u.wait=60;return}planBudget--;
  const{par}=seaFlood(sx,sy),g=(pt.berth.y|0)*W+(wrapXf(pt.berth.x)|0);
  if(par[g]===-2){u.state='idle';u.wait=200;return}
  u.pts=pathFrom(u,par,g);u.pi=0;u.state='home';u.home=hb}
 function seaTick(u,n,U){
  u.cd=Math.max(0,u.cd-1);if(u.wait>0)u.wait--;
  const war=n.en.size>0,sp=U.speed*(1+(hasTech(n,'steamships')?.1:0));
  if(u.hp<u.mhp*.3&&u.state!=='home'&&u.state!=='dock'&&u.state!=='idle'){u.target=null;planHome(u,n)}
  if(u.state==='dock'){u.hp=Math.min(u.mhp,u.hp+.35);
   if(war&&!u.wait&&u.hp>=u.mhp*.8&&planBudget>0){planBudget--;if(!planSea(u,n,U))u.wait=Math.max(u.wait,90)}return}
  if(u.state==='idle'){if(u.wait<=0){if(war&&u.hp>=u.mhp*.5&&planBudget>0){planBudget--;planSea(u,n,U)}else planHome(u,n)}return}
  if(u.state==='home'){if(follow(u,sp)){const hb=harborOf(n),pt=hb&&portOf(hb);if(pt){u.x=pt.berth.x;u.y=pt.berth.y}u.state='dock';u.wait=20}hostileFire(u,n,U);return}
  if(!war&&u.state!=='home'){u.target=null;planHome(u,n);return}
  if(u.state==='sail'){
   if(!alive(u.target)||!n.en.has(u.target.n)){u.state='idle';u.wait=1;return}
   const done=follow(u,sp);shoot(u,n,U);hostileFire(u,n,U);if(done)u.state='siege';return}
  if(u.state==='siege'){
   hostileFire(u,n,U);
   if(!alive(u.target)||!n.en.has(u.target.n)){u.target=null;u.state='idle';u.wait=1;return}
   if(dist(u.x,u.y,u.target.x,u.target.y)>U.range+1.5){u.state='idle';u.wait=1;return}
   shoot(u,n,U);
  }
 }
 // gunnery: prefers a hostile ship or fleet unit in range, else the building we came for
 function shoot(u,n,U){
  if(u.cd>0)return;
  const e=enemyFleet(u,n,U.range);
  if(e){u.cd=U.cd;const d=U.dmg*(1+n.era*.12);e.hp-=d;tr.push([u.x,u.y-.5,e.x,e.y,5,4]);fx.push({x:e.x,y:e.y,l:6,t:'s'});return}
  for(const s of ships){if(s.sunk||!n.en.has(s.n))continue;const q=shipPos(s);if(dist(q.x,q.y,u.x,u.y)<=U.range){u.cd=U.cd;s.hp=(s.hp??70)-U.dmg*(1+n.era*.12);if(s.hp<=0)s.sunk=true;tr.push([u.x,u.y-.5,q.x,q.y,5,4]);fx.push({x:q.x,y:q.y,l:6,t:'s'});return}}
  const h=u.target;if(!alive(h)||dist(u.x,u.y,h.x,h.y)>U.range+.8)return;
  u.cd=U.cd;bldDamage(n,h,U.dmg);tr.push([u.x,u.y-.5,h.x,h.y,5,4]);fx.push({x:h.x+(R_()-.5),y:h.y+(R_()-.5)*.6,l:12,t:'b',r:1.2});
 }
 const R_=()=>Math.random();
 // ---------------- air ----------------
 const airHomePt=(n,u)=>{let b=null,bd=1e9;for(const h of Hs){if(h.n!==n.id||h.type!=='Airport'||h.stage<2||!alive(h))continue;const d=dist(h.x,h.y,u.x,u.y);if(d<bd){bd=d;b=h}}return b};
 function bldTarget(u,n){
  let best=null,bs=-1e9;
  for(const h of Hs){if(!alive(h)||h.stage<2||!n.en.has(h.n))continue;const d=dist(h.x,h.y,u.x,u.y);if(d>150)continue;
   let sc=(PRIO.test(h.type)?14:/City Center|Town Hall|Capital/.test(h.type)?9:0)-d*.18+R_()*4;if(FL.some(q=>q!==u&&q.n===n.id&&q.target===h))sc-=9;if(sc>bs){bs=sc;best=h}}
  return best}
 function sortie(u,n){
  if(u.kind==='bomber'&&(n.stock.ammo||0)<1)return false;
  const t=bldTarget(u,n);if(!t)return false;
  if(u.kind==='bomber')n.stock.ammo-=1;
  u.state='out';u.target=t;u.runs=0;u.maxRuns=u.kind==='bomber'?3:4;u.fuel=700;return true}
 // nearest hostile aircraft (fleet units or the older cargo/bomber planes)
 function enemyAir(u,n,rng){let b=null,bd=rng;
  for(const q of FL){if(q===u||q.hp<=0||!q.air||!n.en.has(q.n))continue;const d=dist(q.x,q.y,u.x,u.y);if(d<bd){bd=d;b={x:q.x,y:q.y,ref:q}}}
  for(const p of planes){if(!n.en.has(p.n)||p.lost||p.parked||!p.from||!p.to)continue;const pos=planePos(p),d=dist(pos.x,pos.y,u.x,u.y);if(d<bd){bd=d;b={x:pos.x,y:pos.y,plane:p}}}
  return b}
 function egressPoint(u,h,len){const dx=dX(h.x,u.x),dy=h.y-u.y,d=Math.hypot(dx,dy)||1;return{x:wrapXf(h.x+dx/d*len),y:Math.max(3,Math.min(H-3,h.y+dy/d*len))}}
 function airTick(u,n,U){
  u.cd=Math.max(0,u.cd-1);if(u.wait>0)u.wait--;
  const war=n.en.size>0,home=airHomePt(n,u);
  if(u.state!=='dock')hostileFire(u,n,U);
  if(u.hp<=0)return;
  if(u.state==='dock'){u.hp=Math.min(u.mhp,u.hp+.5);if(home){const a=acFrom(home);u.x=a.x;u.y=a.y}
   if(war&&u.wait<=0&&u.hp>=u.mhp*.75){if(!sortie(u,n))u.wait=60}return}
  u.fuel=(u.fuel||0)-1;
  if(u.state==='return'){
   if(!home){u.fuel-=3;if(u.fuel<-200)u.hp=0;flyTo(u,u.x+(u.hx||1)*5,Math.max(3,Math.min(H-3,u.y+(u.hy||0)*5)),U.speed);return}
   const a=acFrom(home);if(flyTo(u,a.x,a.y,U.speed)){u.state='dock';u.wait=40;u.target=null}return}
  if(u.hp<u.mhp*.3||u.fuel<=0||!war){u.state='return';return}
  if(u.state==='out'){
   if(u.kind==='fighter'){const e=enemyAir(u,n,40);
    if(e){flyTo(u,e.x,e.y,U.speed*1.05);
     if(u.cd<=0&&dist(u.x,u.y,e.x,e.y)<U.range+.8){u.cd=U.cd;const d=U.dmg*(1+n.era*.1);if(e.ref)e.ref.hp-=d;else if(e.plane){e.plane.hp=(e.plane.hp??60)-d;if(e.plane.hp<=0)e.plane.lost=true}
      tr.push([u.x,u.y-.4,e.x,e.y-.4,4,4]);fx.push({x:e.x,y:e.y,l:5,t:'s'})}
     return}}
   if(!alive(u.target)||!n.en.has(u.target.n)){const t=bldTarget(u,n);if(!t){u.state='return';return}u.target=t}
   const h=u.target;flyTo(u,h.x,h.y,U.speed);
   if(dist(u.x,u.y,h.x,h.y)<1.5){
    if(u.kind==='bomber'){for(let i=0;i<4;i++)bombs.push({n:n.id,targetNation:h.n,x:u.x+(R_()-.5)*.6,y:u.y-2.2-R_()*1.2,tx:h.x+(R_()-.5)*2.6,ty:h.y+(R_()-.5)*2.6,t:0,speed:.12+R_()*.04,damage:8+n.era*2});u.egress=egressPoint(u,h,11)}
    else{bldDamage(n,h,U.dmg);fx.push({x:h.x,y:h.y,l:12,t:'b',r:1.2});tr.push([u.x,u.y-.5,h.x,h.y,4,4]);
     let k=0;for(const p of P){if(p.hp<=0||!n.en.has(p.n))continue;if(dist(p.x,p.y,h.x,h.y)<2.2){p.hp-=4;if(++k>=3)break}}
     u.egress=egressPoint(u,h,8)}
    u.runs++;u.state='egress'}
   return}
  if(u.state==='egress'){if(flyTo(u,u.egress.x,u.egress.y,U.speed))u.state=u.runs>=u.maxRuns?'return':'out'}
 }
 // ---------------- tick ----------------
 function fleetTick(){
  if(lastTer!==ter){const old=lastTer!==null;lastTer=ter;FL.length=0;
   if(old||true)for(const n of N){if(!n||!Array.isArray(n.fleetSave))continue;for(const s of n.fleetSave)try{spawn(n,s.k,true,s)}catch(e){}}}
  planBudget=1;
  for(let i=FL.length-1;i>=0;i--){const u=FL[i],n=N[u.n];
   if(!n){FL.splice(i,1);continue}
   const U=window.WB_UPU?WB_UPU(n,u.kind,UNITS[u.kind]):UNITS[u.kind];
   if(u.air)airTick(u,n,U);else seaTick(u,n,U);
   if(u.hp<=0){const nm=n.name;fx.push({x:u.x,y:u.y,l:20,t:'b',r:1.8});log(U.name+' of '+nm+' was '+(u.air?'shot down':'sunk')+'.');FL.splice(i,1)}}
  if(day%60===0)for(const n of N){if(!n)continue;const mine=FL.filter(u=>u.n===n.id);if(mine.length||n.fleetSave)n.fleetSave=mine.map(u=>({k:u.kind,hp:Math.round(u.hp)}))}
  // AI nations build their own fleets (this is what lets island wars progress)
  const iv={easy:140,normal:70,hard:40}[window.WB_DIFFICULTY]||70;
  if(day%iv===17)for(const n of N){if(!n||(surv()&&n.id===window.WB_PLAYER)||!n.en.size)continue;
   const sea=typeof needsSea==='function'&&needsSea(n),opts=[];
   if(harborOf(n))opts.push('gunboat','destroyer','destroyer');if(airportOf(n))opts.push('fighter','bomber','bomber');
   if(!opts.length||(!sea&&Math.random()>.4))continue;spawn(n,opts[(Math.random()*opts.length)|0],true)}
 }
 const _tick=tick;tick=function(){const r=_tick.apply(this,arguments);try{fleetTick()}catch(e){if(!window.__fleetErr){window.__fleetErr=e;console.error('fleet',e)}}return r};
 // ---------------- drawing ----------------
 function fleetSprite(u,n,vw){const m=wbTechN(n);return wbTechFin(UNITS[u.kind].air?WBSprites.air(u.kind,m,vw):WBSprites.sea(u.kind,m,vw),m)}
 function drawFleet(){
  const t=performance.now();
  for(const u of FL){const n=N[u.n];if(!n||!visibleWorld(u.x,u.y,5))continue;
   const U=UNITS[u.kind],d=Math.round(Math.atan2(u.hy||0,u.hx||1)/(Math.PI/4)),ang=d*Math.PI/4;
   const spr=getSpr('fl3|'+u.kind+'|'+n.style+wbNRace(n)+'|'+n.id+'|'+n.css,vw=>fleetSprite(u,n,vw),d);
   if(U.air){const parked=u.state==='dock',lift=parked?0:1;
    cx.fillStyle='rgba(10,20,27,'+(.38-.14*lift)+')';cx.beginPath();cx.ellipse(u.x+.3*lift,u.y+.3,(u.kind==='bomber'?1.5:1.05),.3,0,0,7);cx.fill();
    putSpr(spr,u.x,u.y-.05-1.1*lift,u.kind==='bomber'?.055:.06);
    if(!parked){cx.fillStyle='rgba(255,255,255,.28)';cx.fillRect(u.x-(u.hx||0)*1.7-.05,u.y-1.1-(u.hy||0)*.85,.12,.07)}
    if(u.hp<u.mhp){const by=u.y-2.2;cx.fillStyle='#19221f';cx.fillRect(u.x-.5,by,1,.1);cx.fillStyle='#d85d45';cx.fillRect(u.x-.47,by+.02,.94*Math.max(0,u.hp/u.mhp),.06)}
   }else{
    const bob=Math.sin(t/420+u.x*1.3)*.03,y=u.y+bob;
    cx.fillStyle='rgba(235,250,252,.22)';cx.beginPath();cx.ellipse(u.x,y+.3,u.kind==='destroyer'?2:1.4,.45,0,0,7);cx.fill();
    if(u.state==='sail'||u.state==='home'){for(let k=0;k<3;k++){const r=1.5+k*.6;cx.fillStyle='rgba(225,247,250,'+(.6-k*.17)+')';cx.fillRect(u.x-Math.cos(ang)*r-.14,y+.28-Math.sin(ang)*r*.5,.28,.07)}}
    putSpr(spr,u.x,y+.14,.05);
    if(u.hp<u.mhp){const by=y-(u.kind==='destroyer'?2.2:1.7);cx.fillStyle='#19221f';cx.fillRect(u.x-.5,by,1,.1);cx.fillStyle='#d85d45';cx.fillRect(u.x-.47,by+.02,.94*Math.max(0,u.hp/u.mhp),.06)}
   }}
 }
 const _dp=drawPow;drawPow=function(){if(!(window.__lod>=2)){try{drawFleet()}catch(e){if(!window.__fleetDrawErr){window.__fleetDrawErr=e;console.error('fleetdraw',e)}}}return _dp.apply(this,arguments)};
 // ---------------- War-tab buttons (icons, tooltips, dock) ----------------
 TOOL_ART.w_gunboat=R(2,15,19,4,'#7d8a92')+R(2,15,19,1,'#b4c0c8')+R(4,19,15,2,'#3c4348')+R(7,10,6,5,'#8e9aa2')+R(8,11,4,2,'#a9dfe8')+R(14,12,8,2,'#2a2a22')+R(14,11,3,3,'#5a6068')+R(10,4,1,6,'#4d311a')+R(11,4,3,2,'#e04040')+R(3,16,17,1,'#4b9a3a');
 TOOL_ART.w_destroyer=R(1,15,22,4,'#7d8a92')+R(1,15,22,1,'#b4c0c8')+R(3,19,18,2,'#3c4348')+R(6,8,9,7,'#8e9aa2')+R(7,10,7,2,'#a9dfe8')+R(3,6,3,9,'#393b42')+R(11,2,1,6,'#4d311a')+R(16,11,7,2,'#2a2a22')+R(16,10,4,3,'#5a6068')+R(17,13,6,2,'#2a2a22')+R(2,16,20,1,'#4b9a3a');
 TOOL_ART.w_fighter=R(2,11,19,3,'#aab4c0')+R(2,11,19,1,'#e8ecf4')+R(21,12,3,1,'#d8453a')+R(8,13,7,6,'#8d97a6')+R(8,13,7,1,'#b8c0cc')+R(2,6,4,6,'#8d97a6')+R(11,9,5,2,'#9fd8ff')+R(3,13,6,1,'#4b9a3a');
 TOOL_ART.w_bomber=R(2,10,20,4,'#7f8b6a')+R(2,10,20,1,'#a9b690')+R(22,11,2,2,'#d8453a')+R(8,3,5,18,'#6a7a5a')+R(8,3,5,1,'#8a9a78')+R(2,5,4,6,'#6a7a5a')+R(15,9,4,2,'#9fd8ff')+R(9,6,3,2,'#2a2a22')+R(9,16,3,2,'#2a2a22')+R(3,12,18,1,'#4b9a3a');
 Object.assign(TOOL_NAME,{w_gunboat:'Gunboat: coastal raider (10 wood, 8 iron, 4 gold, 2 ammo). Needs a Harbor.',w_destroyer:'Destroyer: long-range warship (24 iron, 14 gold, 4 ammo). Needs a Harbor.',w_fighter:'Fighter: hunts planes, strafes targets (9 iron, 6 gold, 2 ammo). Needs an Airport.',w_bomber:'Bomber: bomb runs on any enemy building (20 iron, 12 gold, 4 ammo). Needs an Airport.'});
 const war=TABS.find(t=>t[0]==='war');
 if(war&&!war[3].some(g=>g.includes('w_gunboat'))){const i=war[3].findIndex(g=>g.includes('w_scout'));war[3].splice(i>=0?i+1:war[3].length,0,['w_gunboat','w_destroyer','w_fighter','w_bomber'])}
 const _setTool=setTool;
 setTool=function(t){if(typeof t==='string'&&t.startsWith('w_')&&UNITS[t.slice(2)]){const n=player()||(surv()?null:N[active]);if(!n)return say('Found your nation first.');spawn(n,t.slice(2));return}return _setTool.apply(this,arguments)};
 // advisor helper: tells the player what to do when the enemy is across the water
 function hint(n){if(!n||!n.en.size||typeof needsSea!=='function'||!needsSea(n))return'';
  if(FL.some(u=>u.n===n.id))return'';
  if(harborOf(n)||airportOf(n))return'TIP: Your enemy is across the sea. Train Gunboats, Destroyers or Bombers in the War tab.';
  return'TIP: Your enemy is across the sea. Research Shipbuilding, build a Harbor, then train warships.'}
 window.WBFleet={UNITS,CAP,spawn,count,hint,list:FL};
})();

/* ===== Visual polish: every circle/ring effect is drawn as chunky pixels + unified UI chrome ===== */
(function(){
 'use strict';
 // ---------- pixel-art circles: arc()/ellipse() fills and strokes on the world canvas become pixel blocks ----------
 const c=cx,o={};
 for(const k of ['beginPath','arc','ellipse','moveTo','lineTo','rect','closePath','quadraticCurveTo','bezierCurveTo','arcTo','fill','stroke'])o[k]=c[k].bind(c);
 let shapes=[],other=false;
 const scale=()=>{const m=c.getTransform();return Math.hypot(m.a,m.b)||1};
 c.beginPath=function(){shapes=[];other=false;return o.beginPath()};
 c.arc=function(x,y,r,a0,a1,ccw){if(Math.abs(a1-a0)>=6.28&&r>0)shapes.push([x,y,r,r]);else other=true;return o.arc(x,y,r,a0,a1,ccw)};
 c.ellipse=function(x,y,rx,ry,rot,a0,a1,ccw){if(!rot&&Math.abs(a1-a0)>=6.28&&rx>0&&ry>0)shapes.push([x,y,rx,ry]);else other=true;return o.ellipse(x,y,rx,ry,rot,a0,a1,ccw)};
 for(const k of ['moveTo','lineTo','rect','closePath','quadraticCurveTo','bezierCurveTo','arcTo'])c[k]=function(){other=true;return o[k].apply(null,arguments)};
 function cellFor(rx,ry,sc){return Math.max(Math.min(rx,ry)/7,2/sc)}
 function blob(x,y,rx,ry,u,inner){ // filled ellipse (or ring when inner>0) as horizontal pixel runs
  const y0=Math.round((y-ry)/u)*u,y1=y+ry;
  for(let yy=y0;yy<=y1;yy+=u){
   const dy=(yy+u/2-y)/ry;if(dy>1||dy<-1)continue;
   const w=rx*Math.sqrt(1-dy*dy),xa=Math.round((x-w)/u)*u,xb=Math.round((x+w)/u)*u;
   if(inner>0){const ri=1-inner,di=Math.abs(dy)<ri?Math.sqrt(ri*ri-dy*dy):-1;
    if(di>0){const wi=rx*di/ri*ri,ia=Math.round((x-wi)/u)*u,ib=Math.round((x+wi)/u)*u;
     if(ia>xa)c.fillRect(xa,yy,ia-xa,u);if(xb>ib)c.fillRect(ib,yy,xb-ib,u);continue}}
   c.fillRect(xa,yy,Math.max(u,xb-xa),u)}}
 c.fill=function(){
  if(arguments.length||other||!shapes.length)return o.fill.apply(null,arguments);
  const sc=scale();for(const s of shapes)blob(s[0],s[1],s[2],s[3],cellFor(s[2],s[3],sc),0)};
 c.stroke=function(){
  if(arguments.length||other||!shapes.length)return o.stroke.apply(null,arguments);
  const sc=scale(),fs=c.fillStyle,dash=c.getLineDash();c.fillStyle=c.strokeStyle;
  for(const s of shapes){const u=cellFor(s[2],s[3],sc),lw=Math.max(c.lineWidth,u),rx=s[2]+lw/2,ry=s[3]+lw/2,inner=Math.min(.95,lw/Math.max(rx,ry));
   if(dash.length){const d=Math.max(dash[0],u);for(let yy=Math.round((s[1]-ry)/u)*u;yy<=s[1]+ry;yy+=u)for(let xx=Math.round((s[0]-rx)/u)*u;xx<=s[0]+rx;xx+=u){const dx=(xx+u/2-s[0])/rx,dy=(yy+u/2-s[1])/ry,q=dx*dx+dy*dy;if(q<=1&&q>=(1-inner)*(1-inner)&&((Math.atan2(dy,dx)+3.2)*s[2]/d|0)%2===0)c.fillRect(xx,yy,u,u)}}
   else blob(s[0],s[1],rx,ry,u,inner)}
  c.fillStyle=fs};
 // ---------- UI chrome ----------
 const css=document.createElement('style');
 css.textContent=`
 :root{--gold:#e4a43b;--gold2:#ffd65a;--ink:#1c1d15;--plate:#3c3e32;--plate2:#4b4d3e}
 *{image-rendering:pixelated}
 /* tabs: raised bevelled plates, active tab lifts and glows */
 .tab{height:36px;background:linear-gradient(#5a5c4a,#3e402f);border-color:#15160f;box-shadow:inset 0 3px 0 #7b7d67,inset 0 -3px 0 #2a2b1f;transition:none}
 .tab svg{width:26px;height:26px;filter:drop-shadow(1px 0 0 #000) drop-shadow(-1px 0 0 #000) drop-shadow(0 1px 0 #000) drop-shadow(0 -1px 0 #000) drop-shadow(0 3px 0 rgba(0,0,0,.4))}
 .tab:hover{background:linear-gradient(#6c6e58,#4b4d3a)}
 .tab.on{height:42px;margin-top:-6px;background:linear-gradient(#ff7a5e,#c33f2c);box-shadow:inset 0 3px 0 #ffb09f,inset 0 -3px 0 #8a2a1c,0 -3px 0 #000}
 #tabs{gap:4px}
 /* dock + tool slots */
 #dock{background:linear-gradient(#45473a,#32342a);border-top:4px solid #15160f;box-shadow:inset 0 3px 0 #6a6c58,inset 0 6px 0 #4b4d3e}
 #tb button.slot{background:linear-gradient(#34362b,#25261c)!important}
 #tb button.slot:hover{background:linear-gradient(#45473a,#30322a)!important;transform:translateY(-3px)}
 #tb button.slot.on{background:linear-gradient(#7a3f30,#4a2a22)!important;outline:3px solid var(--gold2);outline-offset:-3px;animation:wbPulse .8s steps(2) infinite}
 @keyframes wbPulse{50%{outline-color:#ff8a6a}}
 /* top bar */
 #top button,#top>div,#top>b{background:linear-gradient(#45473a,#2d2e24)!important;border:3px solid #15160f!important;box-shadow:inset 0 3px 0 #6a6c58,inset 0 -3px 0 #1d1e15!important;border-radius:0!important;color:#f6e7a8}
 #top button:hover{background:linear-gradient(#5a5c4a,#3a3b2e)!important}
 #top button.on,#saveBtn.on{background:linear-gradient(#ff7a5e,#c33f2c)!important}
 /* panels: heavy pixel frame with gold inner trim */
 #rp,#pi{border:3px solid #15160f!important;border-radius:0!important;box-shadow:inset 0 0 0 3px #8a6d3b,0 6px 0 rgba(0,0,0,.45)!important;background:linear-gradient(160deg,rgba(46,58,44,.98),rgba(26,34,26,.99))!important}
 #rp h3{font-family:var(--px);font-size:9px;letter-spacing:2px;color:var(--gold2);text-shadow:0 2px 0 #000;border-bottom:3px solid #5a4624;padding-bottom:5px}
 #rp button{border-radius:0!important;border:3px solid #15160f!important;box-shadow:inset 0 2px 0 rgba(255,255,255,.18),inset 0 -3px 0 rgba(0,0,0,.35)}
 #rp button:hover{filter:brightness(1.15)}
 /* power tooltips / hint */
 #hint{font-family:var(--px)}
 /* pixel-stepped animations for DOM elements */
 #wbTourHi{transition:none}
 #wbOv.show .card,#wbTourTip{animation:wbPop .18s steps(3)}
 @keyframes wbPop{from{transform:scale(.85);opacity:0}to{transform:none;opacity:1}}
 #wbShop.show{animation:wbSlide .2s steps(4)}
 @keyframes wbSlide{from{transform:translateX(30px);opacity:0}to{transform:none;opacity:1}}
 .toast,#toast{border-radius:0!important}`;
 document.head.appendChild(css);
})();


/* ===== Hover help: every power, building, tab and button explains itself ===== */
(function(){
 'use strict';
 const D={
  pan:'Move the camera and click nations or people to inspect them.',human:'Spawn people. Place 10+ close together on good land to found a nation.',name:'Click a person, town or nation to rename it.',
  water:'Paint deep water. Drag to flood land.',sand:'Paint beaches and desert sand.',dirt:'Bare soil. Plant seeds on it to grow biomes.',mountain:'Raise rocky mountains that hold ore.',
  forest:'Plant dense harvestable forest for wood.',tree:'Plant a single tree.',crop:'Plant farmland that workers harvest for food.',
  iron:'Place iron ore in mountains. Needed for tools, soldiers and elite troops.',gold:'Place gold ore in mountains. Gold pays for research and trade.',coal:'Place coal in mountains for industry.',copper:'Place copper ore for advanced tech.',silver:'Place silver ore for trade and luxury.',oil:'Place oil deposits for modern industry.',uranium:'Place uranium for nuclear power.',
  bomb:'Drops an explosion that destroys terrain, buildings and people in its blast.',kill:'Erase people and buildings under the brush.',tnt:'Plants TNT that detonates after a long fuse.',grenade:'Plants a grenade with a short fuse.',landmine:'Hidden mine that explodes when someone steps on it.',
  magnet:'Grab units and drag them around the map.',light:'Cures plague, madness and curses. May bless the people it touches.',bloodrain:'Heals units caught in the red rain.',plague:'Infects people. The disease spreads from person to person.',
  tsar:'Catastrophic nuclear blast that wipes out everything nearby.',infinity:'Erases half of all living people instantly.',antimatter:'Obliterating antimatter blast, stronger than any bomb.',zombie:'Infects units. Bitten units turn into zombies and spread it.',
  rally:'Plant a flag where your soldiers gather. Ships ferry them if it is overseas.',
  w_hold:'Army holds near the rally flag and only fights nearby enemies. Good for defence.',w_hunt:'Default stance. Soldiers seek out and attack enemies they find.',w_push:'Idle soldiers march on the nearest enemy town and attack it.',
  w_levy:'Instantly drafts 8 adult citizens into soldiers. Costs 10 food and 5 gold.',w_elite:'Upgrades 5 regular soldiers into heavy elite troops with more health and speed. Costs 16 iron and 12 gold.',
  w_cry:'Boosts all army damage by 30% for a while, then recovers. Costs 15 gold and 10 food.',w_medic:'Heals your whole army by half of its health. Costs 12 gold and 8 food.',
  w_war:'Click a rival nation on the map to declare war on it. Its allies may join.',w_peace:'Click a nation you are fighting to end the war.',
  shovelup:'Raise land step by step: water, sand, dirt, mountain.',shovelup2:'',shoveldown:'Lower land step by step: mountain, dirt, sand, water.',rain:'Waters bare dirt into meadow and heals people.',sponge:'Soaks up water and cleans scorch marks.',
  fire:'Burns trees and people and leaves scorch marks.',lootrain:'Drops weapons and armor on people.',monolith:'Pulses mutations and awakens new life.',earthquake:'Splits the land with a violent quake.',vortex:'A spinning storm that drags and destroys what it touches.'
 };
 const TAB={world:'Terrain: paint water, sand, dirt and mountains, or raise and lower land.',races:'Races: place humans and animals, and name things.',nature:'Nature: plant trees and crops, and place ores.',biomes:'Biomes: seed new climates onto bare dirt.',powers:'Powers: bombs, plagues and divine tools.',civ:'Civilization: nation tools.',war:'War: rally flags, army stances, levies, elite troops and declaring war or peace.',build:'Build: structures, upgrades, research, vehicles and your age path.',nations:'Nations: your realm panel with milestones, stats and orders.',more:'Settings: speed, brush, world options and saves.'};
 const B={
  Cottage:'Basic home. Houses citizens so your population can grow.',Manor:'Larger home. Houses more citizens.','Worker Housing':'Industrial housing for a bigger workforce.',Apartment:'Dense modern housing for a large population.',
  Farm:'Produces food. Keep it above zero or your people starve.','Mechanized Farm':'Machine-driven farm with higher food output.','Automated Farm':'Fully automated farm with the highest food output.',
  'Lumber Camp':'Workers harvest timber here for wood.',Sawmill:'Upgraded timber yard with faster, more efficient wood production.',Quarry:'Extracts stone from the land. Needed for stronger buildings.',
  Blacksmith:'Forges tools and weapons. Unlocks stronger troops.',Ironworks:'Heavy metal works for advanced weapons and tools.',Factory:'Mass production for industrial goods and equipment.',
  Market:'Generates gold and supports trade.','Trading Post':'Upgraded market that strengthens commerce and gold income.',Barracks:'Trains and supports your army.',Castle:'Fortified military base. Strong defence for your soldiers.',
  University:'Supports learning and advanced research.','Research Lab':'Modern lab that speeds up advanced research.',Hospital:'Improves public health and helps your population thrive.',Granary:'Stores food and supports your settlement food economy.',
  'District Hall':'Founds a connected second settlement or colony with its own centre.','Town Hall':'The heart of your capital.','Rail Depot':'Connects settlements and speeds long-distance movement.','Power Plant':'Provides electricity for advanced industry.',
  'City Hall':'Advanced civic centre for a growing city.','Capital Complex':'Modern capital landmark for your nation.',Harbor:'Shipyard. Builds ships and sends settlers overseas.',Garage:'Builds and maintains land vehicles.',
  'Arms Factory':'Produces advanced military equipment.',Airport:'Enables aircraft and air power.','Nuclear Plant':'Generates advanced power from uranium.','Space Administration':'Coordinates your space programme.','Spacecraft Factory':'Builds spacecraft for the space programme.','Launch Pad':'Launches spacecraft once the programme is established.',
  truck:'Hauls goods and troops over land.',car:'Fast light vehicle for scouting and transport.',tank:'Armoured vehicle that assaults enemy buildings. Uses ammo.',ship:'Sails the seas to ferry troops, trade or invade.',plane:'Aircraft that bombs and scouts. Needs an airport.'
 };
 const tip=document.createElement('div');tip.id='wbTip';document.body.appendChild(tip);
 const css=document.createElement('style');
 css.textContent=`#wbTip{position:fixed;z-index:500;display:none;max-width:260px;padding:8px 10px;background:linear-gradient(#34362b,#22231a);border:3px solid #000;box-shadow:inset 0 0 0 2px #8a6d3b,0 4px 0 rgba(0,0,0,.5);color:#f1e6b8;font:400 8px/1.7 var(--px,monospace);pointer-events:none}
 #wbTip b{display:block;color:#ffd65a;font-weight:400;font-size:9px;margin-bottom:3px}#wbTip .c{display:block;margin-top:5px;color:#b8d9a0}#wbTip.show{display:block}`;
 document.head.appendChild(css);
 const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
 const split=t=>{const i=t.indexOf(':');return i>0&&i<28?[t.slice(0,i),t.slice(i+1).trim()]:[t,'']};
 function info(el){
  const slot=el.closest('#tb [data-t]');
  if(slot){const id=slot.dataset.t,full=(TOOL_NAME[id]||id),[nm,ds]=split(full);return[nm,D[id]||ds||'']}
  const tab=el.closest('#tabs [data-tab]');
  if(tab){const t=tab.dataset.tab,[nm,ds]=split(TAB[t]||tab.title||tab.dataset.tip||'');return[nm,ds]}
  const bb=el.closest('button.bb');
  if(bb){const v=bb.dataset.v,nm=(bb.querySelector('b')||{}).textContent||v||'',mystery=bb.classList.contains('mystery');
   if(mystery)return['? ? ?','Not discovered yet. Advance your age and research more technology.'];
   let ds=B[v]||bb.dataset.tip||'';if(bb.dataset.act==='upgrade')ds='Upgrades this completed building to its next tier, keeping its location.';
   const t=bb.querySelector('.tech-desc');const sm=bb.dataset.act==='tech'?(bb.querySelector('small')||{}).textContent:'';
   return[nm.replace(/ ✓$/,''),sm||ds,(bb.querySelector('.cs')||{}).textContent||'']}
  const mi=el.closest('.wbm-item');if(mi)return[(mi.querySelector('b')||{}).textContent,(mi.querySelector('small')||{}).textContent];
  const g=el.closest('[data-tip]');if(g){const[nm,ds]=split(g.dataset.tip);return[nm,ds]}
  return null}
 let cur=null;
 function adoptTitle(el){const t=el.closest('[title]');if(t&&t.getAttribute('title')){t.dataset.tip=t.getAttribute('title');t.removeAttribute('title')}}
 document.addEventListener('mouseover',e=>{
  const t=e.target.nodeType===1?e.target:e.target.parentElement;if(!t)return;
  adoptTitle(t);
  const i=info(t);if(!i||!i[0]&&!i[1]){cur=null;tip.classList.remove('show');return}
  cur=t.closest('#tb [data-t],#tabs [data-tab],button.bb,.wbm-item,[data-tip]');
  tip.innerHTML='<b>'+esc(i[0]||'')+'</b>'+esc(i[1]||'')+(i[2]?'<span class="c">Cost: '+esc(i[2])+'</span>':'');
  tip.classList.add('show');move(e)});
 function move(e){if(!tip.classList.contains('show'))return;const w=tip.offsetWidth,h=tip.offsetHeight;let x=e.clientX+16,y=e.clientY+18;if(x+w>innerWidth-6)x=e.clientX-w-12;if(y+h>innerHeight-6)y=e.clientY-h-14;tip.style.left=Math.max(4,x)+'px';tip.style.top=Math.max(4,y)+'px'}
 document.addEventListener('mousemove',move);
 setInterval(()=>document.querySelectorAll('[title]').forEach(t=>{if(t.id==='wbTip')return;const v=t.getAttribute('title');if(v){t.dataset.tip=v;t.removeAttribute('title')}}),400);
 document.addEventListener('mouseout',e=>{if(cur&&!cur.contains(e.relatedTarget)){cur=null;tip.classList.remove('show')}});
 document.addEventListener('pointerdown',()=>tip.classList.remove('show'),true);
 document.addEventListener('scroll',()=>tip.classList.remove('show'),true);
})();

/* ===== Main menu exit + first-time hints ===== */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const css=document.createElement('style');
 css.textContent=`#wbOv{position:fixed;inset:0;z-index:200;display:none;align-items:center;justify-content:center;background:rgba(6,10,24,.72)}
 #wbOv.show{display:flex}
 #wbOv .card{width:min(460px,92vw);max-height:86vh;overflow:auto;padding:18px;background:#2b2c22;border:4px solid #000;box-shadow:inset 0 0 0 4px #4d4f3d,0 8px 0 #0008;color:#f1e6b8;font:400 8px/1.8 var(--px,monospace)}
 #wbOv h2{margin:0 0 10px;font:400 14px var(--px,monospace);color:#ffd65a}
 #wbOv ol,#wbOv ul{margin:0 0 12px;padding-left:18px}#wbOv li{margin:6px 0}#wbOv b{color:#ffd65a;font-weight:400}
 #wbOv .row{display:flex;gap:6px}
 #wbOv button,#wbMenuBtn,#wbHelpBtn,#tHelp{font:400 8px var(--px,monospace);color:#fff;background:#3c3e32;border:3px solid #000;padding:8px 10px;cursor:pointer;flex:1}
 #wbOv button.red{background:#e4483b}#wbOv button.gold{background:#e4a43b;color:#2b1a05}
 #wbMenuBtn,#wbHelpBtn{flex:none;padding:4px 8px}#tHelp{width:100%;margin-top:8px;flex:none}`;
 document.head.appendChild(css);
 const ov=document.createElement('div');ov.id='wbOv';document.body.appendChild(ov);
 const close=()=>ov.classList.remove('show');
 const show=h=>{ov.innerHTML='<div class="card">'+h+'</div>';ov.classList.add('show')};
 ov.addEventListener('click',e=>{if(e.target===ov)close()});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&ov.classList.contains('show'))close()});
 const HINTS='<h2>HOW TO PLAY</h2><ol>'
 +'<li><b>Place settlers.</b> Pick the  tool and click on grassland to place 10+ people close together.</li>'
 +'<li><b>Found your capital.</b> Choose a site; your people build homes, farms and a granary on their own.</li>'
 +'<li><b>Build.</b> Use the builder panel on the Nations tab. Cards show costs; red means you lack a resource.</li>'
 +'<li><b>Follow the milestones</b> at the top of the Nations panel: they list your next goals with progress.</li>'
 +'<li><b>Research &amp; grow.</b> Spend gold on technology to unlock new buildings and eras.</li>'
 +'<li><b>Wage war.</b> Plant a ⚑ rally flag so soldiers gather, then use War Command: stances, levy, elite guard, battle cry.</li></ol>'
 +'<ul><li>Drag to pan, wheel to zoom. Hotkeys: <b>B</b> build, <b>W</b> war, <b>A</b> attack nearest rival, <b>F</b> flag, <b>1-4</b> speed.</li><li> SAVE or Ctrl+S saves; autosave runs every 2 minutes.</li><li>Keep food above zero and homes above population.</li></ul>';
 function helpOpen(first){show(HINTS+'<div class="row"><button class="gold" id="wbHelpOk">'+(first?'LET’S PLAY':'CLOSE')+'</button></div>');$('wbHelpOk').onclick=close}
 function menuOpen(){show('<h2>PAUSED</h2><div class="row" style="flex-direction:column"><button class="gold" id="wbR">RESUME</button><button id="wbH">HOW TO PLAY</button><button id="wbS">SAVE GAME</button><button class="red" id="wbX">SAVE &amp; EXIT TO HOME SCREEN</button><button id="wbX2">EXIT WITHOUT SAVING</button></div>');
  $('wbR').onclick=close;$('wbH').onclick=()=>helpOpen(false);
  $('wbS').onclick=()=>{if(window.WarboxSave)window.WarboxSave.open();close()};
  $('wbX').onclick=async()=>{try{if(window.WarboxSave&&(P.length||Hs.length))await window.WarboxSave.save('auto',true)}catch(e){}location.reload()};
  $('wbX2').onclick=()=>{if(confirm('Leave without saving? Unsaved progress will be lost.'))location.reload()}}
 const top=$('top');
 if(top){const m=document.createElement('button');m.id='wbMenuBtn';m.textContent='☰ MENU';m.title='Pause menu';m.onclick=menuOpen;const h=document.createElement('button');h.id='wbHelpBtn';h.textContent='? HELP';h.onclick=()=>helpOpen(false);top.appendChild(h);top.appendChild(m)}
 const card=document.querySelector('#title .card');
 if(card){const b=document.createElement('button');b.id='tHelp';b.textContent='? HOW TO PLAY';b.onclick=()=>helpOpen(false);card.appendChild(b)}
 addEventListener('keydown',e=>{if(e.key==='Escape'&&!ov.classList.contains('show')&&!document.querySelector('#title:not(.gone)')&&!document.querySelector('#svOv.show'))menuOpen()});
 // first-time players: show hints once, after the title screen is dismissed
 let seen=false;try{seen=localStorage.getItem('warbox-hints')==='1'}catch(e){}
 if(!seen){const t=$('title');const iv=setInterval(()=>{if(!t||t.classList.contains('gone')||!document.body.contains(t)){clearInterval(iv);try{localStorage.setItem('warbox-hints','1')}catch(e){}setTimeout(()=>helpOpen(true),400)}},500)}
})();


/* ===== Interactive in-game tour: highlights the real controls ===== */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const css=document.createElement('style');
 css.textContent=`#wbTour{position:fixed;inset:0;z-index:300;display:none}#wbTour.show{display:block}
 #wbTourHi{position:fixed;border:3px solid #ffd65a;box-shadow:0 0 0 9999px rgba(6,10,24,.7),0 0 14px #ffd65a;pointer-events:none;transition:all .25s}
 #wbTourTip{position:fixed;width:min(300px,88vw);padding:12px;background:#2b2c22;border:4px solid #000;box-shadow:inset 0 0 0 3px #4d4f3d,0 6px 0 #0008;color:#f1e6b8;font:400 8px/1.8 var(--px,monospace)}
 #wbTourTip h3{margin:0 0 6px;font:400 10px var(--px,monospace);color:#ffd65a}
 #wbTourTip .r{display:flex;gap:5px;margin-top:8px;align-items:center}#wbTourTip .r span{flex:1;color:#aeb08f}
 #wbTourTip button{font:400 8px var(--px,monospace);color:#fff;background:#3c3e32;border:3px solid #000;padding:6px 9px;cursor:pointer}
 #wbTourTip button.go{background:#e4a43b;color:#2b1a05}`;
 document.head.appendChild(css);
 const root=document.createElement('div');root.id='wbTour';root.innerHTML='<div id="wbTourHi"></div><div id="wbTourTip"></div>';document.body.appendChild(root);
 const hi=$('wbTourHi'),tip=$('wbTourTip');
 const tab=t=>()=>{try{if(t==='nations'){const rp=$('rp');if(rp&&rp.classList.contains('hidden'))showTab('nations')}else showTab(t)}catch(e){}};
 const T=(sel,txt)=>()=>[...document.querySelectorAll(sel)].find(b=>new RegExp(txt,'i').test(b.textContent+' '+(b.title||'')));
 const B=(sel)=>()=>document.querySelector(sel);
 const STEPS=[
  [B('#dy'),'Day & population','Shows the current day, your world population and the number of nations.'],
  [B('#eraBadge'),'Era clock','The current world era. Click it to advance to the next era.'],
  [B('#vw'),'Nation / town view','Switch map labels between nation names and individual town names (V).'],
  [B('#pl'),'Pause / play','Freeze or resume the simulation. Space also toggles it.'],
  [B('#tod'),'Time of day','Live clock showing whether it is day or night in your world.'],
  [B('#snd'),'Sound','Turn music and effects on or off.'],
  [B('#ledgerToggle'),'Realm ledger','Show or hide your realm statistics box.'],
  [B('#perfBtn'),'Performance mode','Caps rendering at 30 FPS for smoother play on slower machines. Simulation speed is unchanged.'],
  [B('#saveBtn'),'Save / load','Open save slots. Ctrl+S quick-saves, and autosave runs every 2 minutes.'],
  [B('#wbMenuBtn'),'Menu','Pause menu: save, replay this tour, or exit to the home screen. Esc opens it too.'],
  [B('#tabs [data-tab="war"]'),'War tab ','All military powers live here: rally flag, stances, levy, elite guard, battle cry, medics, war and peace.',tab('war')],
  [B('#tb [data-t="rally"]'),'Rally flag','Pick it, then click land to plant a flag where your soldiers gather. Click a flag to select it.'],
  [B('#tabs [data-tab="world"]'),'Terrain tab','Paint water, sand, dirt and mountains, or dig and raise land.'],
  [B('#tabs [data-tab="nature"]'),'Nature tab','Plant trees, forests and crops, and seed ore, coal, gold and oil.'],
  [B('#tabs [data-tab="nations"]'),'Nations tab','Opens or closes the Nations panel on the right.',tab('nations')],
  [B('#wbMilestones'),'Survival milestones','Your next four goals with live progress bars. Completed goals collapse into a strip.'],
  [B('#wbm-toggle'),'Hide / show goals','Collapse the milestone list when you want more room.'],
  [B('#rc'),'Delete rally','Removes the selected rally flag.',tab('nations')],
  [B('#dr'),'Draft slider','Sets what share of your citizens are drafted into the army.'],
  [B('#tb [data-t="w_hold"]'),'Hold stance','Soldiers stay near your rally flag and only fight foes close to it.',tab('war')],
  [B('#tb [data-t="w_hunt"]'),'Hunt stance','Default. Soldiers engage enemies they find.'],
  [B('#tb [data-t="w_push"]'),'Push stance','Idle soldiers march on the nearest enemy town.'],
  [B('#tb [data-t="w_levy"]'),'Levy','Instantly drafts 8 citizens into the army for food and gold.'],
  [B('#tb [data-t="w_elite"]'),'Elite Guard','Upgrades 5 soldiers to heavy troops. Costs iron and gold.'],
  [B('#tb [data-t="w_cry"]'),'Battle Cry','+30% army damage for a while, then a cooldown.'],
  [B('#tb [data-t="w_medic"]'),'Field Medics','Heals your whole army by half its health.'],
  [B('#tb [data-t="w_war"]'),'Declare War','Pick it, then click a rival nation on the map to declare war.'],
  [B('#tb [data-t="w_peace"]'),'Sue for Peace','Pick it, then click a nation you are fighting to end the war.'],
  [B('#tabs [data-tab="build"]'),'Build tab ','Opens the Structures shop: all buildings, upgrades, research, vehicles and your age path.',()=>{try{WarboxShop.toggle(true)}catch(e){}}],
  [B('#tabs [data-tab="units"]'),'Unit Upgrades tab ','Level up soldiers, vehicles, ships and aircraft. Upgrades apply to units already alive and to new ones.',()=>{try{WarboxUnits.toggle(true)}catch(e){}}],
  [B('#wbShop .sh-cats'),'Shop categories','Switch between Build, Upgrade, Research, Vehicles and Age.'],
  [B('#wbShop .sh-res'),'Resources','Your current stock. Costs on cards turn red when you are short.'],
  [B('#wbShop button.bb[data-act="build"]'),'Building card','Pick a building, then place it on the map. Hover any card for what it does.']
 ];
 let i=0,dir=1;
 function place(){
  const s=STEPS[i];if(s[3])s[3]();
  setTimeout(()=>{
   const el=s[0]();const ok=el&&el.getBoundingClientRect().width>0&&getComputedStyle(el).visibility!=='hidden';
   if(!ok){if(dir>0&&i<STEPS.length-1){i++;return place()}if(dir<0&&i>0){i--;return place()}}
   if(ok){el.scrollIntoView({block:'nearest'});const r=el.getBoundingClientRect(),p=4;
    hi.style.cssText+=';left:'+(r.left-p)+'px;top:'+(r.top-p)+'px;width:'+(r.width+2*p)+'px;height:'+(r.height+2*p)+'px';
   }else hi.style.cssText+=';left:50%;top:50%;width:0;height:0';
   const note=ok?'':'<br><span style="color:#ff8a6a">(Not available right now. Appears once you found a nation in Survival.)</span>';
   tip.innerHTML='<h3>'+s[1]+'</h3>'+s[2]+note+'<div class="r"><span>'+(i+1)+' / '+STEPS.length+'</span>'+(i?'<button id="wtB">BACK</button>':'')+'<button class="go" id="wtN">'+(i<STEPS.length-1?'NEXT':'DONE')+'</button><button id="wtS">SKIP</button></div>';
   const r=ok?el.getBoundingClientRect():{left:innerWidth/2-150,top:innerHeight/2-60,right:innerWidth/2+150,bottom:innerHeight/2};
   const tw=Math.min(300,innerWidth*.88),th=tip.offsetHeight;
   let x=r.left,y=r.bottom+12;if(x+tw>innerWidth-8)x=innerWidth-tw-8;if(x<8)x=8;
   if(y+th>innerHeight-8)y=r.top-th-12;if(y<8)y=Math.max(8,Math.min(innerHeight-th-8,r.top+10));
   if(ok&&r.width>innerWidth*.5&&r.height>innerHeight*.5){x=8;y=innerHeight-th-8}
   tip.style.left=x+'px';tip.style.top=y+'px';
   $('wtN').onclick=()=>{dir=1;if(i<STEPS.length-1){i++;place()}else end()};
   const b=$('wtB');if(b)b.onclick=()=>{dir=-1;i--;place()};
   $('wtS').onclick=end;
  },80);
 }
 function end(){root.classList.remove('show');try{localStorage.setItem('warbox-tour','1')}catch(e){}}
 window.WarboxTour={start(){if(document.querySelector('#title:not(.gone)'))return;i=0;dir=1;root.classList.add('show');place()}};
 addEventListener('keydown',e=>{if(e.key==='Escape'&&root.classList.contains('show')){e.stopImmediatePropagation();end()}},true);
 addEventListener('resize',()=>{if(root.classList.contains('show'))place()});
 // wire into the help screen + HELP button + menu
 const ovEl=$('wbOv');
 if(ovEl)new MutationObserver(()=>{
  const card=ovEl.querySelector('.card');if(!card||card.querySelector('#wbTourGo'))return;
  const row=card.querySelector('.row');if(!row||!card.querySelector('h2')||card.querySelector('h2').textContent!=='HOW TO PLAY')return;
  if(document.querySelector('#title:not(.gone)'))return;
  const b=document.createElement('button');b.id='wbTourGo';b.className='red';b.textContent='SHOW ME AROUND';
  b.onclick=()=>{ovEl.classList.remove('show');setTimeout(()=>window.WarboxTour.start(),100)};row.insertBefore(b,row.firstChild)
 }).observe(ovEl,{childList:true});
})();

