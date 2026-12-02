/* Warbox v11: welcome screen, interactive tutorial and the "next objectives" panel.
   One guide box on the left of the screen:
   - while the tutorial runs it shows the current lesson step, its live objective and progress;
   - otherwise it shows short recommendations drawn from the current state of your nation.
   Tutorial progress is a local preference (localStorage) and never part of the match state. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const KEY='warbox-tutorial-v1',UI_KEY='warbox-guide-ui-v1',TIPS_KEY='warbox-menu-tips-v1';
const load=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v&&typeof v==='object'?Object.assign(d,v):d}catch(e){return d}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const safe=(f,d)=>{try{return f()}catch(e){return d}};

/* ---------- game-state helpers ---------- */
const surv=()=>window.WB_MODE==='survival';
const me=()=>safe(()=>window.WB_PLAYER!=null?N[window.WB_PLAYER]||null:null,null);
const inGame=()=>{const t=$('title');return !t||t.classList.contains('gone')||!document.body.contains(t)};
const alive=n=>P.filter(p=>p&&p.hp>0&&p.n===n.id);
const freeSettlers=()=>safe(()=>P.filter(p=>p&&p.hp>0&&!p.n&&!p.s).length,0);
const FARMS=['Farm','Mechanized Farm','Automated Farm'],FORESTRY=['Lumber Camp','Sawmill'],BARRACKS=['Barracks','Castle'];
const mine=(n,types,done)=>Hs.filter(h=>h&&h.n===n.id&&(typeof types==='function'?types(h):types.includes(h.type))&&(!done||h.stage>=2)).length;
const homes=(n,done)=>mine(n,h=>isHomeBuilding(h),done);
const towns=n=>1+mine(n,['District Hall'],false);
const rallies=n=>(n.rallies&&n.rallies.length)||(n.rally?1:0);
const stock=(n,k)=>Math.floor((n.stock&&n.stock[k])||0);
const shop=()=>$('wbShop');
const shopOpen=()=>{const s=shop();return !!(s&&s.classList.contains('show'))};
const q=sel=>document.querySelector(sel);
const card=type=>q('#wbBuilder button.bb[data-act="build"][data-v="'+type+'"]');
const homeCard=()=>{const n=me();const t=['Cottage','Manor','Worker Housing','Apartment'][n?n.era:0]||'Cottage';return card(t)};
const nationsOpen=()=>{const rp=$('rp');return !!(rp&&!rp.classList.contains('hidden'))};
const tab=t=>q('#tabs [data-tab="'+t+'"]');
function openNations(){if(!nationsOpen())safe(()=>showTab('nations'))}
function openShop(cat){safe(()=>{if(!shopOpen())WarboxShop.toggle(true);if(cat)WarboxShop.setCat(cat)})}
function selectMyNation(){const n=me();if(!n)return;openNations();safe(()=>{active=n.id;pnl(1)})}
function famType(n,fam){const e=n?n.era:0;return fam==='farm'?(e>=3?'Automated Farm':e>=2?'Mechanized Farm':'Farm'):fam==='forestry'?(e>=1?'Sawmill':'Lumber Camp'):fam}
function buildNow(type){
 openShop('build');
 setTimeout(()=>{const c=type==='home'?homeCard():card(type);if(c&&!c.disabled){c.click()}else hint('Pick it in the Build menu. If the card is greyed out, research or resources are still missing.')},120);
}
function jobSummary(n){
 const c={};for(const p of alive(n)){if(p.s||(p.ageDays||0)<ADULT_AGE_DAYS)continue;const k=p.profession||'villager';c[k]=(c[k]||0)+1}
 const name={farmer:'farmers',miner:'miners',merchant:'merchants',builder:'builders',villager:'helpers',lumberjack:'woodcutters',woodcutter:'woodcutters',fisher:'fishers',researcher:'researchers'};
 return esc(Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,v])=>v+' '+(name[k]||k+'s')).join(', ')||'none yet');
}
const foodHist=[];
function foodTrend(n){const h=foodHist.filter(x=>x[0]>=day-40);if(h.length<2)return 0;return h[h.length-1][1]-h[0][1]}
function threat(n){
 let best=null,bd=14;
 for(const p of P){if(!p||p.hp<=0||!p.s||!n.en.has(p.n))continue;
  for(const h of n.hs||[]){if(!h||h.hp<=0||h.stage<2)continue;const d=Math.hypot(dX(p.x,h.x),p.y-h.y);if(d<bd){bd=d;best=h}}}
 return best;
}
function nextTech(n){
 if(typeof TECH_TREE==='undefined')return null;
 return TECH_TREE.filter(t=>safe(()=>techAvailable(n,t),false)).sort((a,b)=>a.age-b.age)[0]||null;
}

/* ---------- lessons ---------- */
// Step fields: t title, x text (string or fn), hi fn -> element(s) to highlight, ok fn -> objective done,
// prog fn -> [current,max,label], enter fn(ctx), skip fn -> already satisfied (silently advance),
// wait = game days before a "continue anyway" button appears, done = short completion message.
const L=[
 {t:'The world',s:[
  {t:'Move the map',x:'Drag the map with the mouse (or one finger) to look around your world.',
   enter:c=>{c.cx=cam.x;c.cy=cam.y},ok:c=>Math.hypot(dX(cam.x,c.cx),cam.y-c.cy)>=12,
   prog:c=>[Math.min(12,Math.hypot(dX(cam.x,c.cx),cam.y-c.cy)),12,'Moved'],done:'Nice. You can look anywhere.'},
  {t:'Zoom in and out',x:'Scroll the mouse wheel, or pinch on a touch screen. Zoom in to watch people work; zoom out to see the whole world.',
   enter:c=>{c.z=z},ok:c=>Math.max(z/c.z,c.z/z)>=1.35,done:'Good. Zoom in close whenever you want to see details.'},
  {t:'Read the land',x:'<b class="k">Green and brown ground</b> is good land to settle. <b class="k">Forests</b> give wood. <b class="k">Grey mountains</b> give stone and iron. <b class="k">Water</b> blocks walking until you build ships. The small map in the corner shows the whole world.',
   hi:()=>[$('mm')]},
  {t:'The top bar',x:'The top bar shows the day, how many people live in the world and how many nations exist. <b class="k">Ⅱ</b> pauses the game (or press Space). <b class="k">SAVE</b> keeps your progress, and the game also saves itself every 2 minutes.',
   hi:()=>[$('dy')]}
 ]},
 {t:'Found your nation',s:[
  {t:'Place your settlers',x:()=>'Pick the <b class="k">HUMAN</b> tool below, then click open green or brown land. Each click places a few settlers. You need at least '+FOUNDING_POPULATION_MIN+' (up to '+FOUNDING_SETTLER_MAX+').',
   enter:()=>safe(()=>showTab('races')),skip:()=>!!me(),ok:()=>!!me()||freeSettlers()>=FOUNDING_POPULATION_MIN,
   hi:()=>[q('#tb [data-t="human"]'),tab('races')],prog:()=>[Math.min(freeSettlers(),FOUNDING_POPULATION_MIN),FOUNDING_POPULATION_MIN,'Settlers'],done:'Your settlers are ready.'},
  {t:'Choose your capital',x:()=>'Press <b class="k">CHOOSE CAPITAL SITE</b>, then click open land near your settlers. Your town hall and '+STARTER_HOME_COUNT+' houses will be built there.',
   skip:()=>!!me(),ok:()=>!!me(),hi:()=>[$('wbChooseCapital')],done:'Your nation is founded!'},
  {t:'Meet your nation',x:()=>{const n=me();if(!n)return 'Found your nation first.';const pop=alive(n).length,cap=housingCapacity(n);
    return 'This panel describes <b class="k">'+esc(n.name)+'</b>. <b class="k">Population</b> ('+pop+') is how many people you have. <b class="k">Housing</b> ('+pop+'/'+cap+') is how many fit in your homes.<br>Your people choose jobs, gather and build on their own. <b class="k">You decide what to build, what to research and where to expand.</b>'},
   enter:()=>selectMyNation(),hi:()=>[$('nd')]}
 ]},
 {t:'Resources',s:[
  {t:'Your stockpile',x:()=>{const n=me();if(!n)return '';return '<div class="res"><span>Food <b>'+stock(n,'food')+'</b></span><span>Wood <b>'+stock(n,'wood')+'</b></span><span>Stone <b>'+stock(n,'stone')+'</b></span><span>Iron <b>'+stock(n,'iron')+'</b></span><span>Gold <b>'+stock(n,'gold')+'</b></span></div><b class="k">Food</b> feeds your people. <b class="k">Wood</b> and <b class="k">stone</b> build things. <b class="k">Iron</b> makes tools and weapons. <b class="k">Gold</b> pays for research and trade.'}},
  {t:'Watch a worker',x:'Click one of your people on the map to see their job and what they are carrying. Zoom in first: people are small!',
   ok:()=>{const n=me();return !!(n&&selP&&selP.n===n.id)},wait:120,done:'Every person has a name, a home and a job.'},
  {t:'Goods arrive',x:'Workers walk to trees, rocks and fields, then carry what they gather back to your town hall. Wait until some wood arrives.',
   enter:c=>{const n=me();c.w=n?n.stock.wood:0},ok:c=>{const n=me();if(!n)return false;c.w=Math.min(c.w,n.stock.wood);return n.stock.wood-c.w>=3},
   prog:c=>{const n=me();return [n?Math.max(0,Math.min(3,n.stock.wood-c.w)):0,3,'Wood gathered']},wait:150,done:'Resources come in on their own while your people work.'}
 ]},
 {t:'Build your settlement',s:[
  {t:'Open the Build menu',x:'Click the <b class="k">hammer</b> tab at the bottom (or press <b class="k">B</b>).',ok:()=>shopOpen(),hi:()=>[tab('build')],done:'This is where every building lives.'},
  {t:'Build a farm',x:'Farms grow food. Pick <b class="k">FARM</b>, then click near your town and press <b class="k">✓ PLACE</b>.',
   ok:()=>{const n=me();return !!n&&mine(n,FARMS)>=1},
   hi:()=>[card(famType(me(),'farm')),tab('build')],prog:()=>{const n=me();return [n?Math.min(1,mine(n,FARMS)):0,1,'Farms placed']},done:'Your first farm is planned.'},
  {t:'Build a house',x:()=>{const n=me();return 'Each house holds '+(n?homeCapacityPerHouse(n):4)+' people in this era. Pick <b class="k">HOUSING</b> and place it the same way.'},
   ok:()=>{const n=me();return !!n&&homes(n)>STARTER_HOME_COUNT},
   hi:()=>[homeCard(),tab('build')],prog:()=>{const n=me();return [n?Math.max(0,Math.min(1,homes(n)-STARTER_HOME_COUNT)):0,1,'New houses placed']},done:'More homes mean room to grow.'},
  {t:'Construction takes time',x:'Builders walk to each site and put it up over a few days. Watch the new farm and house rise.',
   ok:()=>{const n=me();return !!n&&mine(n,FARMS,true)>=1&&homes(n,true)>STARTER_HOME_COUNT},
   prog:()=>{const n=me();if(!n)return [0,2,'Finished'];return [(mine(n,FARMS,true)>=1?1:0)+(homes(n,true)>STARTER_HOME_COUNT?1:0),2,'Finished']},wait:240,done:'Construction complete!'}
 ]},
 {t:'People and food',s:[
  {t:'Food',x:()=>{const n=me();if(!n)return '';const t=foodTrend(n),pop=alive(n).length;
    return 'Every person eats every day. You have <b class="k">'+stock(n,'food')+' food</b> for '+pop+' people, and it is '+(t>1?'<b class="k">rising</b>':t<-1?'<b class="k">falling</b>':'<b class="k">steady</b>')+'. If food runs out, people fall sick. More farms mean more food.'}},
  {t:'Homes and growth',x:()=>{const n=me();if(!n)return '';const pop=alive(n).length,cap=housingCapacity(n);
    return 'Children are born when there is food and a free place in a home. You have <b class="k">'+pop+' people</b> and room for <b class="k">'+cap+'</b>. Wait for a child to be born.'},
   enter:c=>{const n=me();c.pop=n?alive(n).length:0},ok:c=>{const n=me();return !!n&&alive(n).some(p=>(p.ageDays||0)<ADULT_AGE_DAYS)},wait:200,done:'A child was born! Children grow up into workers.'},
  {t:'Jobs',x:()=>{const n=me();return 'Adults choose jobs by themselves. Right now you have: <b class="k">'+(n?jobSummary(n):'none')+'</b>. Build workplaces (farms, camps, quarries) and people will work there.'}}
 ]},
 {t:'Research and eras',s:[
  {t:'Open research',x:'In the Build menu, open the <b class="k">RESEARCH</b> section.',ok:()=>shopOpen()&&shop().dataset.cat==='research',
   hi:()=>[q('#wbShop.show .sh-cats button[data-c="research"]'),tab('build')],done:'Technologies are listed here.'},
  {t:'Research a technology',x:()=>{const n=me(),t=n&&nextTech(n),cost=t?8+t.age*6:8;return 'Pick a technology. <b class="k">Crop Rotation</b> (more food) is a good first choice. Research costs gold: you have <b class="k">'+(n?stock(n,'gold'):0)+'</b>, the first one costs '+cost+'.'},
   ok:()=>{const n=me();return !!(n&&n.unlocked&&n.unlocked.size>=1)},
   hi:()=>[q('#wbShop.show [data-act="tech"][data-v="agriculture"]'),q('#wbShop.show [data-act="tech"]'),q('#wbShop.show .sh-cats button[data-c="research"]'),tab('build')],
   prog:()=>{const n=me();return [n&&n.unlocked?Math.min(1,n.unlocked.size):0,1,'Researched']},wait:200,done:'New knowledge unlocks new buildings and bonuses.'},
  {t:'Eras',x:'Research and growth move your nation through four eras: <b class="k">Medieval, Gunpowder, Industrial</b> and <b class="k">Modern</b>. Each era unlocks new buildings and units, and houses hold more people (4, 5, 6, then 8). The <b class="k">AGE</b> section shows what the next era needs.',
   hi:()=>[q('#wbShop.show .sh-cats button[data-c="age"]')]}
 ]},
 {t:'Expand your nation',s:[
  {t:'Territory',x:'The coloured area around your town is your <b class="k">territory</b>. It grows as your town grows, and the resources inside it are yours to gather.'},
  {t:'New towns',x:'When land or resources run short, found a <b class="k">NEW TOWN</b> from the Build menu on good land near forests, mountains or the coast. It costs more, so it is fine to do this later.',
   ok:()=>{const n=me();return !!n&&towns(n)>=2},hi:()=>[card('District Hall'),tab('build')],laterOk:true,done:'Your nation now has a second town.'}
 ]},
 {t:'Defence and war',s:[
  {t:'Build a Barracks',x:'Soldiers protect your towns. A <b class="k">Barracks</b> trains them from your adults. Pick <b class="k">BARRACKS</b> in the Build menu and place it.',
   ok:()=>{const n=me();return !!n&&mine(n,BARRACKS)>=1},
   hi:()=>[card('Barracks'),tab('build')],prog:()=>{const n=me();return [n?Math.min(1,mine(n,BARRACKS)):0,1,'Barracks placed']},wait:200,done:'Your army has a home.'},
  {t:'Plant a rally flag',x:'Open the <b class="k">War</b> tab (sword, or press <b class="k">W</b>), pick <b class="k">RALLY</b>, then click near your town. Soldiers gather at the flag to defend.',
   ok:()=>{const n=me();return !!n&&rallies(n)>0},hi:()=>[q('#tb [data-t="rally"]'),tab('war')],done:'Soldiers will gather there.'},
  {t:'War is a choice',x:'Other nations do not start wars on their own; they only join a war to defend an ally. You declare war or make peace from the <b class="k">War</b> tab: pick WAR or PEACE, then click a nation. Your soldiers fight by themselves. <b class="k">HOLD</b>, <b class="k">HUNT</b> and <b class="k">PUSH</b> tell them how.',
   hi:()=>[q('#tb [data-t="w_war"]'),tab('war')]}
 ]},
 {t:'Diplomacy',s:[
  {t:'Meet your neighbours',x:'Open the <b class="k">Nations</b> panel (flag tab) and click another nation to see its size, era and relations.',
   enter:()=>selectMyNation(),ok:()=>{const n=me();return !!(n&&active&&active!==n.id&&N[active])},hi:()=>[q('#nl .nr:not(.me)'),$('nl'),tab('nations')],done:'Every nation has its own goals and memory.'},
  {t:'Relations',x:'<b class="k">Trade</b>: both of you earn gold. <b class="k">Alliance</b>: you defend each other. <b class="k">War</b>: you fight until someone makes peace. Nations remember how they were treated, so wars and broken alliances create enemies.',
   hi:()=>[q('#nd [data-dip]')]}
 ]},
 {t:'The road ahead',s:[
  {t:'Industry and machines',x:'Later eras bring factories, railways, cars, tanks, ships and aircraft. They appear in the Build menu as you research them, so you never have to learn everything at once.'},
  {t:'You are ready',x:'Tutorial complete! From now on the <b class="k">objectives panel</b> suggests a useful next step whenever you need one. You can reopen any lesson from <b class="k">HELP → TUTORIAL LESSONS</b>.',finish:true}
 ]}
];

/* ---------- state ---------- */
const st=load(KEY,{status:'new',lesson:0,step:0,done:[],fl:0,fs:0});
const ui=load(UI_KEY,{min:false});
const tipsSeen=load(TIPS_KEY,{});
let ctx={day0:0},review=false,reviewStatus=null,completing=false,newWorldPending=false,flash='',flashUntil=0,tipNow=null,lastHtml='',lastTarget=null,wasPausedBeforeModal=null;
const save=()=>store(KEY,st);
const step=()=>(L[st.lesson]||{s:[]}).s[st.step]||null;
const tutorialOn=()=>st.status==='active';
const atFrontier=()=>st.lesson===st.fl&&st.step===st.fs;

/* ---------- DOM ---------- */
const box=document.createElement('div');box.id='wbGuide';box.setAttribute('role','region');box.setAttribute('aria-label','Guide');
const pill=document.createElement('button');pill.id='wbGuidePill';pill.type='button';
const hiEl=document.createElement('div');hiEl.id='wbGuideHi';
const arrow=document.createElement('div');arrow.id='wbGuideArrow';
const welcome=document.createElement('div');welcome.id='wbWelcome';
const lessons=document.createElement('div');lessons.id='wbLessons';
document.body.append(box,pill,hiEl,arrow,welcome,lessons);

function pauseFor(on){safe(()=>{if(on){if(wasPausedBeforeModal===null){wasPausedBeforeModal=paused;paused=true}}else if(wasPausedBeforeModal!==null){paused=wasPausedBeforeModal;wasPausedBeforeModal=null}})}

/* ---------- tutorial flow ---------- */
function enterStep(){
 ctx={day0:typeof day==='number'?day:0};completing=false;lastHtml='';lastTarget=null;
 const s=step();if(s&&s.enter)safe(()=>s.enter(ctx));
 render();placeHi();setTimeout(placeHi,60);
}
function go(lesson,stepIdx){
 review=false;reviewStatus=null;
 st.lesson=Math.max(0,Math.min(L.length-1,lesson));st.step=Math.max(0,stepIdx|0);
 st.fl=st.lesson;st.fs=st.step;
 save();enterStep();
}
function startReview(lesson,stepIdx){
 if(!review)reviewStatus=st.status;
 review=true;st.status='active';st.lesson=lesson;st.step=stepIdx;enterStep();
}
function endReview(){
 review=false;st.status=reviewStatus&&reviewStatus!=='active'?reviewStatus:'active';reviewStatus=null;
 st.lesson=st.fl;st.step=st.fs;save();
 if(st.status==='active')enterStep();else{clearHi();lastHtml='';render()}
}
function advance(){
 const s=step();
 if(review){
  const i=st.step+1;
  if(i>=L[st.lesson].s.length||(st.lesson===st.fl&&i===st.fs)){endReview();return}
  st.step=i;enterStep();return;
 }
 if(s&&s.finish){finish();return}
 let l=st.lesson,i=st.step+1;
 if(i>=L[l].s.length){if(!st.done.includes(l))st.done.push(l);flash='LESSON '+(l+1)+' COMPLETE: '+L[l].t.toUpperCase();flashUntil=Date.now()+2600;l++;i=0}
 if(l>=L.length){finish();return}
 st.lesson=l;st.step=i;st.fl=l;st.fs=i;
 save();enterStep();
}
function back(){
 let l=st.lesson,i=st.step-1;
 if(i<0){l--;if(l<0)return;i=L[l].s.length-1}
 startReview(l,i);
}
function finish(){
 for(let i=0;i<L.length;i++)if(!st.done.includes(i))st.done.push(i);
 st.status='finished';review=false;reviewStatus=null;save();clearHi();
 flash='TUTORIAL COMPLETE. WELL DONE!';flashUntil=Date.now()+4000;render();
}
function startTutorial(fromLesson){
 st.status='active';if(fromLesson===undefined){st.done=[];fromLesson=0}
 go(fromLesson,0);
}
function pauseTutorial(){if(st.status==='active'){st.status='paused';save();clearHi();render()}}
function resumeTutorial(){if(st.status==='paused'||st.status==='active'){st.status='active';ui.min=false;store(UI_KEY,ui);go(st.fl,st.fs)}}
function pauseOrLeaveReview(){if(review)endReview();else pauseTutorial()}
function turnOff(){st.status='off';review=false;save();clearHi();render()}

/* ---------- highlight ---------- */
function visible(el){
 if(!el||!el.isConnected)return false;const r=el.getBoundingClientRect();
 if(r.width<2||r.height<2||r.bottom<0||r.right<0||r.top>innerHeight||r.left>innerWidth)return false;
 const cs=getComputedStyle(el);return cs.visibility!=='hidden'&&cs.display!=='none'&&+cs.opacity!==0;
}
function clearHi(){hiEl.style.display='none';arrow.style.display='none';lastTarget=null}
function placeHi(){
 const s=step();
 if(!tutorialOn()||ui.min||!s||!s.hi||completing||document.querySelector('#wbWelcome.show,#wbLessons.show,#wbOv.show,#svOv.show')){clearHi();return}
 const list=[].concat(safe(()=>s.hi(),[])||[]).filter(Boolean);
 let el=null;for(const c of list){if(visible(c)){el=c;break}}
 if(!el){
  // The target may be scrolled out of view inside a panel: bring the first candidate into view once.
  const first=list[0];if(first&&first!==lastTarget&&first.isConnected&&first.getClientRects().length){lastTarget=first;safe(()=>first.scrollIntoView({block:'nearest'}));}
  clearHi();return}
 if(el!==lastTarget){lastTarget=el;safe(()=>el.scrollIntoView({block:'nearest'}))}
 const r=el.getBoundingClientRect(),p=3;
 Object.assign(hiEl.style,{display:'block',left:(r.left-p)+'px',top:(r.top-p)+'px',width:(r.width+2*p)+'px',height:(r.height+2*p)+'px'});
 const ax=Math.round(r.left+r.width/2-9);
 if(r.top>40){arrow.className='';Object.assign(arrow.style,{display:'block',left:ax+'px',top:(r.top-p-17)+'px'})}
 else{arrow.className='up';Object.assign(arrow.style,{display:'block',left:ax+'px',top:(r.bottom+p+4)+'px'})}
}

/* ---------- contextual help: a short note the first time each menu opens ---------- */
const MENU_TIPS=[
 ['shop',()=>shopOpen(),'BUILD MENU: pick a card, then click the map and press ✓ PLACE. A red cost means you are short of that resource.'],
 ['war',()=>!!q('#tabs [data-tab="war"].on'),'WAR TAB: RALLY sets where soldiers gather. HOLD, HUNT and PUSH set how they fight. WAR and PEACE: pick one, then click a nation.'],
 ['units',()=>!!q('#tabs [data-tab="units"].on'),'UNIT UPGRADES: spend resources to make every unit of a type stronger, now and later. More upgrades unlock in later eras.'],
 ['nations',()=>nationsOpen(),'NATIONS: click a nation to see its size, era and how it feels about you.'],
 ['save',()=>!!q('#svOv.show'),'SAVE: five slots plus an autosave. EXPORT makes a file you can IMPORT on another computer.']
];
function hint(text){tipNow={text,until:Date.now()+12000,id:'hint'};render()}
function checkMenuTips(){
 for(const [id,open,text] of MENU_TIPS){
  if(tipsSeen[id]||!safe(open,false))continue;
  tipsSeen[id]=1;store(TIPS_KEY,tipsSeen);
  if(tutorialOn())continue; // the tutorial step already explains what is on screen
  tipNow={text,until:Date.now()+15000,id};
 }
}

/* ---------- objectives (outside the tutorial) ---------- */
function objectives(n){
 const out=[],add=(text,why,act,alert)=>out.push({text,why,act,alert});
 const pop=alive(n).length,cap=safe(()=>housingCapacity(n),0),food=stock(n,'food'),trend=foodTrend(n);
 const th=safe(()=>threat(n),null);
 if(th)add('Enemy soldiers are attacking your buildings','Your soldiers defend on their own. Plant a rally flag near the fight, or make peace in the War tab.',['WAR TAB',()=>safe(()=>showTab('war'))],true);
 if(n.en&&n.en.size){const foes=[...n.en].map(i=>N[i]).filter(Boolean).map(o=>o.name);if(foes.length)add('You are at war with '+foes.join(', '),'Soldiers fight by themselves. Use PEACE in the War tab when you want it to end.',['WAR TAB',()=>safe(()=>showTab('war'))],!th)}
 if(!mine(n,FARMS))add('Build a farm','Food keeps your people alive and lets children be born.',['BUILD',()=>buildNow(famType(n,'farm'))]);
 else if(food<Math.max(6,pop*.4)&&trend<=0)add('Food is running low','Build another farm so your people do not go hungry.',['BUILD',()=>buildNow(famType(n,'farm'))],true);
 if(cap&&pop>=cap)add('Your homes are full ('+pop+'/'+cap+')','Build another house so your population can grow.',['BUILD',()=>buildNow('home')]);
 else if(cap&&pop>=cap-2)add('Homes are almost full ('+pop+'/'+cap+')','A new house gives room for '+homeCapacityPerHouse(n)+' more people.',['BUILD',()=>buildNow('home')]);
 if(!mine(n,FORESTRY)&&stock(n,'wood')<25)add('Build a Forestry Yard','Woodcutters there keep wood coming in for new buildings.',['BUILD',()=>buildNow(famType(n,'forestry'))]);
 if(!mine(n,['Quarry'])&&stock(n,'stone')<15)add('Build a Quarry','Stone is needed for stronger buildings. Quarries need a mountain near your town.',['BUILD',()=>buildNow('Quarry')]);
 const t=nextTech(n);if(t){const cost=8+t.age*6;if(stock(n,'gold')>=cost&&safe(()=>techCostOk(n,t),true))add('Research '+t.name,t.desc+'.',['RESEARCH',()=>openShop('research')])}
 if(q('#wbBuilder [data-act="era"]'))add('Advance to the next era','Your nation is ready. A new era unlocks buildings and roomier houses.',['AGE',()=>openShop('age')]);
 const sol=alive(n).filter(p=>p.s).length;
 if(pop>=20&&!mine(n,BARRACKS))add('Build a Barracks','It trains soldiers to defend your towns.',['BUILD',()=>buildNow('Barracks')]);
 if(sol>=3&&!rallies(n))add('Plant a rally flag','Soldiers gather at the flag (War tab → RALLY).',['WAR TAB',()=>safe(()=>showTab('war'))]);
 if(pop>=35&&towns(n)<2)add('Found a new town','A second town claims more land and resources.',['BUILD',()=>buildNow('District Hall')]);
 const fleet=safe(()=>window.WBFleet&&window.WBFleet.hint(n),'');if(fleet)add(String(fleet).replace(/<[^>]+>/g,'').trim(),'',null);
 out.sort((a,b)=>(b.alert?1:0)-(a.alert?1:0));
 return out.slice(0,3);
}

/* ---------- rendering ---------- */
let actions=[];
function btn(label,fn,cls){actions.push(fn);return '<button type="button" data-g="'+(actions.length-1)+'"'+(cls?' class="'+cls+'"':'')+'>'+label+'</button>'}
function tipHtml(){
 if(!tipNow||Date.now()>tipNow.until){tipNow=null;return ''}
 return '<div class="tip">'+btn('✕',()=>{tipNow=null;render()})+esc(tipNow.text)+'</div>';
}
function render(){
 if(!surv()||!inGame()){box.classList.remove('show');pill.classList.remove('show');clearHi();return}
 actions=[];
 const n=me();
 let head='',body='';
 const flashing=flash&&Date.now()<flashUntil;
 if(tutorialOn()){
  const s=step()||{t:'',x:''},manual=!s.ok||review,lessonNo=st.lesson+1;
  if(ui.min){box.classList.remove('show');pill.textContent='TUTORIAL · LESSON '+lessonNo+' ▸';pill.classList.add('show');clearHi();return}
  head='<b>TUTORIAL · LESSON '+lessonNo+'/'+L.length+'</b><small>'+esc(L[st.lesson].t.toUpperCase())+'</small>'+btn('–',()=>{ui.min=true;store(UI_KEY,ui);render()});
  const text=typeof s.x==='function'?safe(()=>s.x(ctx),''):s.x;
  let prog='';
  if(s.prog&&!review){const p=safe(()=>s.prog(ctx),null);if(p){const pct=Math.max(0,Math.min(100,p[0]/p[1]*100));prog='<div class="prog"><span>'+esc(p[2]||'Progress')+': '+Math.floor(p[0])+'/'+p[1]+'</span><div class="wg-bar"><i style="width:'+pct+'%"></i></div></div>'}}
  const waited=s.wait&&typeof day==='number'&&day-ctx.day0>=s.wait;
  let row='';
  if(st.lesson>0||st.step>0)row+=btn('◂ BACK',back);
  if(manual)row+=btn(s.finish?'FINISH':'NEXT ▸',advance,'go');
  else if(s.laterOk)row+=btn('LATER ▸',advance,'go');
  else if(waited)row+=btn('CONTINUE ANYWAY ▸',advance,'go');
  else row+=btn('SKIP STEP',advance);
  row+=btn('LESSONS',openLessons)+btn(review?'DONE REVIEWING':'PAUSE',pauseOrLeaveReview);
  body=(flashing?'<div class="tip">'+esc(flash)+'</div>':'')+tipHtml()+'<h4>'+(review?'REVIEW · ':'')+esc(s.t.toUpperCase())+'</h4><p>'+text+'</p>'+prog+'<div class="ok">✓ '+esc(s.done||'Done!')+'</div><div class="row">'+row+'</div>';
 }else{
  if(ui.min){box.classList.remove('show');pill.textContent=(st.status==='paused'?'TUTORIAL PAUSED · ':'')+'OBJECTIVES ▸';pill.classList.add('show');clearHi();return}
  head='<b>YOUR NEXT OBJECTIVES</b>'+btn('–',()=>{ui.min=true;store(UI_KEY,ui);render()});
  let list='';
  if(!n){
   const f=freeSettlers();
   list='<ul class="obj"><li><i>▸</i><span>'+(f>=FOUNDING_POPULATION_MIN?'Choose your capital site<em>Press CHOOSE CAPITAL SITE at the top, then click open land near your settlers.</em>':'Place your settlers ('+f+'/'+FOUNDING_POPULATION_MIN+')<em>Pick the HUMAN tool and click open land. You need at least '+FOUNDING_POPULATION_MIN+'.</em>')+'</span>'+(f>=FOUNDING_POPULATION_MIN?'':btn('HUMAN',()=>{safe(()=>{showTab('races');setTool('human')})}))+'</li></ul>';
  }else{
   const o=objectives(n);
   list=o.length?'<ul class="obj">'+o.map(x=>'<li class="'+(x.alert?'alert':'')+'"><i>'+(x.alert?'!':'▸')+'</i><span>'+esc(x.text)+(x.why?'<em>'+esc(x.why)+'</em>':'')+'</span>'+(x.act?btn(x.act[0],x.act[1]):'')+'</li>').join('')+'</ul>':'<p class="wg-muted">Things are going well. Keep growing, researching and exploring.</p>';
  }
  const extra=st.status==='paused'?'<div class="row">'+btn('RESUME TUTORIAL',resumeTutorial,'go')+'</div>':'';
  body=(flashing?'<div class="tip">'+esc(flash)+'</div>':'')+tipHtml()+list+extra;
 }
 pill.classList.remove('show');
 const html='<div class="gh">'+head+'</div><div class="gb">'+body+'</div>';
 if(html!==lastHtml){lastHtml=html;box.innerHTML=html}
 box.classList.add('show');
}
box.addEventListener('click',e=>{const b=e.target.closest('button[data-g]');if(!b)return;const f=actions[+b.dataset.g];if(f)f()});
pill.addEventListener('click',()=>{ui.min=false;store(UI_KEY,ui);lastHtml='';render()});

/* ---------- welcome screen and lesson list ---------- */
function showWelcome(){
 welcome.innerHTML='<div class="card"><h2>WELCOME TO WARBOX</h2>'
 +'<p>You are building a civilization. Start with a small settlement, gather resources, construct buildings, grow your population, research technologies, and eventually develop a powerful nation.</p>'
 +'<h3>CONTROLS</h3><ul><li>Drag to move the map. Scroll or pinch to zoom.</li><li>Click people, buildings and nations to learn about them.</li><li>Tools and menus are in the bar at the bottom of the screen.</li><li>Space pauses the game. Esc opens the menu.</li></ul>'
 +'<p>The tutorial teaches you as you play, one step at a time. It takes about 10 to 15 minutes, and you can pause or leave it whenever you like.</p>'
 +'<div class="row"><button type="button" class="go" id="wbWStart">START TUTORIAL</button><button type="button" id="wbWSkip">PLAY WITHOUT TUTORIAL</button></div></div>';
 welcome.classList.add('show');pauseFor(true);
 $('wbWStart').onclick=()=>{welcome.classList.remove('show');pauseFor(false);startTutorial()};
 $('wbWSkip').onclick=()=>{welcome.classList.remove('show');pauseFor(false);turnOff()};
 setTimeout(()=>{const b=$('wbWStart');if(b)b.focus()},50);
}
function openLessons(){
 const cur=tutorialOn()||st.status==='paused';
 const rows=L.map((l,i)=>{const done=st.done.includes(i),isCur=cur&&i===st.fl;
  const label=done?'REVIEW':isCur?'CONTINUE':'START HERE';
  return '<li class="'+(done?'done':'')+(isCur?' cur':'')+'"><i>'+(done?'✓':isCur?'▸':'·')+'</i><span>'+(i+1)+'. '+esc(l.t)+'<small>'+l.s.map(s=>esc(s.t)).join(' · ')+'</small></span><button type="button" data-l="'+i+'">'+label+'</button></li>'}).join('');
 lessons.innerHTML='<div class="card"><h2>TUTORIAL LESSONS</h2><ol>'+rows+'</ol><div class="row">'
 +(cur?'<button type="button" class="go" id="wbLRes">CONTINUE TUTORIAL</button>':'<button type="button" class="go" id="wbLStart">START TUTORIAL</button>')
 +'<button type="button" id="wbLRestart">RESTART FROM LESSON 1</button>'+(st.status==='off'?'':'<button type="button" id="wbLOff">TURN TUTORIAL OFF</button>')+'<button type="button" id="wbLClose">CLOSE</button></div></div>';
 lessons.classList.add('show');
 const close=()=>lessons.classList.remove('show');
 lessons.querySelectorAll('button[data-l]').forEach(b=>b.onclick=()=>{const i=+b.dataset.l;close();
  ui.min=false;store(UI_KEY,ui);
  if(st.done.includes(i)&&!(cur&&i===st.fl))startReview(i,0);
  else{st.status='active';go(i,0)}});
 const r=$('wbLRes');if(r)r.onclick=()=>{close();resumeTutorial()};
 const s=$('wbLStart');if(s)s.onclick=()=>{close();ui.min=false;store(UI_KEY,ui);startTutorial()};
 $('wbLRestart').onclick=()=>{close();ui.min=false;store(UI_KEY,ui);startTutorial()};
 const o=$('wbLOff');if(o)o.onclick=()=>{close();turnOff()};
 $('wbLClose').onclick=close;
}
lessons.addEventListener('click',e=>{if(e.target===lessons)lessons.classList.remove('show')});
addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;
 if(lessons.classList.contains('show')){lessons.classList.remove('show');e.stopImmediatePropagation();e.preventDefault()}
 else if(welcome.classList.contains('show')){e.stopImmediatePropagation();e.preventDefault()}
},true);

/* ---------- new worlds and saves ---------- */
const goBtn=$('tGo');
if(goBtn)goBtn.addEventListener('click',()=>{if(!window.WB_LOADING_SAVE)newWorldPending=true},true);
function onNewWorld(){
 foodHist.length=0;
 if(st.status==='new'){showWelcome();return}
 if(tutorialOn()&&!review&&st.lesson>=1){flash='NEW WORLD: FOUND YOUR NATION AGAIN';flashUntil=Date.now()+3500;go(1,0)}
}

/* ---------- main loop ---------- */
function update(){
 if(!surv()||!inGame()){render();return}
 if(newWorldPending){newWorldPending=false;onNewWorld()}
 const n=me();
 if(n&&typeof day==='number'){const last=foodHist[foodHist.length-1];if(!last||last[0]!==day){foodHist.push([day,n.stock.food||0]);if(foodHist.length>80)foodHist.shift()}}
 checkMenuTips();
 if(tutorialOn()&&!welcome.classList.contains('show')){
  // Lessons after founding need a nation: a new world or a nationless save sends the tutorial back to founding.
  if(st.lesson>=2&&!n&&!review){go(1,0)}
  const s=step();
  if(s&&!review&&!completing&&!ui.min){
   if(s.skip&&safe(()=>s.skip(ctx),false)){advance();return}
   if(s.ok&&safe(()=>s.ok(ctx),false)){
    completing=true;box.classList.add('done');clearHi();render();
    setTimeout(()=>{box.classList.remove('done');completing=false;advance()},1500);
   }
  }
 }
 render();placeHi();
}
setInterval(update,400);
addEventListener('resize',()=>placeHi());

window.WBTutorial={openLessons,start:startTutorial,pause:pauseTutorial,resume:resumeTutorial,off:turnOff,state:()=>({...st,review})};
})();
