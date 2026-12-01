const $=i=>document.getElementById(i),G=6,R=Math.random;let W=480,H=270,T=6,GW=Math.ceil(W/G),GH=Math.ceil(H/G);
const cv=$('c'),cx=cv.getContext('2d'),tc=document.createElement('canvas'),tcx=tc.getContext('2d'),oc=document.createElement('canvas'),ox=oc.getContext('2d'),mountainCanvas=document.createElement('canvas'),mctx=mountainCanvas.getContext('2d');
tc.width=W*T;tc.height=H*T;oc.width=W;oc.height=H;mountainCanvas.width=W;mountainCanvas.height=H;let oi=ox.createImageData(W,H),mountainLayerDirty=true;
const JOB_TRAIT={wood:'wood',stone:'stone',farm:'food',iron:'industry',gold:'trade',coal:'industry',copper:'industry',silver:'trade',oil:'industry',uranium:'research'};
const ERAS=['Medieval','Gunpowder','Industrial','Modern'],ERA_TECH=[['Masonry','Farming','Blacksmithing','Trade'],['Gunpowder','Navigation','Advanced metallurgy','Printing'],['Steam power','Railways','Electricity','Mass production'],['Computing','Aviation','Medicine','Automation']],TECH_TREE=[{id:'agriculture',name:'Crop Rotation',branch:'Economy',age:0,req:[],effect:'food',desc:'More reliable food production'},{id:'forestry',name:'Managed Forestry',branch:'Economy',age:0,req:[],effect:'wood',desc:'Gather wood faster'},{id:'masonry',name:'Stone Masonry',branch:'Industry',age:0,req:[],effect:'stone',desc:'Unlock quarries and stone buildings'},{id:'smithing',name:'Ironworking',branch:'Military',age:0,req:[],effect:'iron',desc:'Unlock stronger troops and smithies'},{id:'trade',name:'Trade Routes',branch:'Diplomacy',age:0,req:[],effect:'trade',desc:'Trade improves relations and income'},{id:'irrigation',name:'Irrigation',branch:'Economy',age:1,req:['agriculture'],effect:'food',desc:'Boost farms and population support'},{id:'fortification',name:'Fortifications',branch:'Military',age:1,req:['masonry'],effect:'defense',desc:'Unlock castles and tougher buildings'},{id:'navigation',name:'Navigation',branch:'Diplomacy',age:1,req:['trade'],effect:'trade',desc:'Better diplomatic reach'},{id:'steam',name:'Steam Power',branch:'Industry',age:2,req:['masonry'],effect:'industry',desc:'Unlock factories and faster construction'},{id:'rail',name:'Rail Networks',branch:'Industry',age:2,req:['steam','trade'],effect:'trade',desc:'Improves resource logistics'},{id:'medicine',name:'Public Health',branch:'Society',age:2,req:['irrigation'],effect:'health',desc:'Improves population growth'},{id:'electricity',name:'Electricity',branch:'Industry',age:2,req:['steam'],effect:'industry',desc:'Unlocks power stations'},{id:'computing',name:'Computing',branch:'Industry',age:3,req:['electricity'],effect:'industry',desc:'Modern production boost'},{id:'aviation',name:'Aviation',branch:'Military',age:3,req:['rail'],effect:'military',desc:'Improves military strength'},{id:'automation',name:'Automation',branch:'Industry',age:3,req:['computing'],effect:'industry',desc:'Greatly improves production'}],BUILDING_TYPES=[['Cottage','Farm','Lumber Camp','Quarry','Blacksmith','Barracks','Market','Town Hall'],['Manor','Granary','Sawmill','Ironworks','Trading Post','Castle'],['Worker Housing','Mechanized Farm','Factory','Rail Depot','University','Hospital','City Hall'],['Apartment','Automated Farm','Power Plant','Research Lab','Hospital','Capital Complex']],ST=[{hp:34,d:.62,r:1.4,v:.1,c:30},{hp:48,d:1.3,r:5,v:.11,c:46},{hp:76,d:2.3,r:7,v:.14,c:34},{hp:136,d:4.6,r:10,v:.2,c:24}];

TECH_TREE.push(
{id:'bronze',name:'Bronze Working',branch:'Industry',age:0,req:['smithing'],effect:'copper',desc:'Unlocks copper mining',cost:{}},
{id:'prospecting',name:'Prospecting',branch:'Economy',age:0,req:['masonry'],effect:'silver',desc:'Unlocks silver mining and coin minting at markets',cost:{}},
{id:'coalmining',name:'Coal Mining',branch:'Industry',age:1,req:['smithing'],effect:'coal',desc:'Unlocks coal mining; coal fires forges and factories',cost:{}},
{id:'shipbuilding',name:'Shipbuilding',branch:'Diplomacy',age:1,req:['navigation'],effect:'ships',desc:'Unlocks Harbors, where ships are built',cost:{wood:6}},
{id:'oildrilling',name:'Oil Drilling',branch:'Industry',age:2,req:['steam','coalmining'],effect:'oil',desc:'Unlocks oil wells; fuel for cars, planes and tanks',cost:{coal:6}},
{id:'engine',name:'Internal Combustion',branch:'Industry',age:2,req:['oildrilling'],effect:'vehicles',desc:'Unlocks Garages: trucks, cars and tanks',cost:{oil:6}},
{id:'steamships',name:'Steam Ships',branch:'Military',age:2,req:['shipbuilding','steam'],effect:'ships',desc:'Faster, tougher ships from your Harbors',cost:{coal:5}},
{id:'electronics',name:'Electronics',branch:'Industry',age:2,req:['electricity','bronze'],effect:'research',desc:'Copper wiring speeds up research',cost:{copper:6}},
{id:'nuclear',name:'Nuclear Power',branch:'Industry',age:3,req:['electricity','computing'],effect:'uranium',desc:'Unlocks uranium mining and Nuclear Plants',cost:{copper:6}},
{id:'jets',name:'Jet Engines',branch:'Military',age:3,req:['aviation','engine'],effect:'military',desc:'Jet aircraft from your Airports fly much faster',cost:{oil:10}}
);
function newTechLines(a){return[hasTech(a,'bronze')?'Copper mining':null,hasTech(a,'prospecting')?'Silver mining & minting':null,hasTech(a,'coalmining')?'Coal-fired smelting':null,hasTech(a,'shipbuilding')?'Harbors & ships':null,hasTech(a,'oildrilling')?'Oil wells':null,hasTech(a,'engine')?'Garages: cars & tanks':null,hasTech(a,'steamships')?'Steam ships':null,hasTech(a,'electronics')?'Copper electronics +research':null,hasTech(a,'nuclear')?'Uranium & Nuclear Plants':null,hasTech(a,'jets')?'Jet aircraft':null,hasTech(a,'rocketry')?'Rockets & Space Admin':null,hasTech(a,'spaceflight')?'Launch Pads':null,hasTech(a,'satellites')?'Satellites':null,hasTech(a,'gps')?'GPS network':null,hasTech(a,'surveying')?'Deposit surveys':null,hasTech(a,'assaying')?'Wider surveys':null,hasTech(a,'deepmining')?'Deep shafts +50% ore':null,hasTech(a,'geophysics')?'Deep oil & uranium surveys':null]}


TECH_TREE.push(
{id:'surveying',name:'Geological Survey',branch:'Geology',age:0,req:['masonry'],effect:'survey',desc:'Surveyors locate hidden iron, gold, coal, copper and silver deposits near your towns so mines can be dug',cost:{}},
{id:'assaying',name:'Assaying',branch:'Geology',age:1,req:['surveying'],effect:'survey',desc:'Surveys cover a wider area around your settlements',cost:{}},
{id:'deepmining',name:'Deep Shafts',branch:'Geology',age:1,req:['surveying','smithing'],effect:'mining',desc:'Mines and wells yield 50% more',cost:{wood:8}},
{id:'geophysics',name:'Geophysics',branch:'Geology',age:2,req:['assaying','steam'],effect:'survey',desc:'Reveals deep oil and uranium and surveys a very wide area',cost:{}}
);

const TOOLS=[['pan','','Pan / select nation'],['human','','Place humans'],['name','','Name a person, town or nation'],['water','','Water'],['sand','','Sand'],['dirt','','Dirt (bare land - plant seeds on it)'],['forest','','Plant harvestable trees'],['mountain','','Mountain / stone terrain'],['tree','','Plant one tree'],['crop','','Plant harvestable crops'],['iron','','Place iron ore (mountains)'],['gold','','Place gold ore (mountains)'],['bomb','','Bomb'],['kill','','Erase units'],['rally','','Rally point for selected nation'],['tnt','','TNT (90-tick fuse)'],['landmine','','Landmine'],['magnet','','Divine Magnet: drag units'],['light','','Divine Light: cures plague, madness, curses; may bless'],['bloodrain','','Blood Rain: heals units'],['plague','','Plague: spreads between units'],['tsar','','Tsar Bomba'],['infinity','','Infinity Coin: erases half of all people'],['grenade','','Grenade (25-tick fuse)'],['antimatter','','Antimatter Bomb'],['zombie','','Zombie infection: bitten units turn']];
const TT={water:0,sand:2,dirt:3,mountain:5};
let biome=new Uint8Array(W*H),ter=new Uint8Array(W*H),resources=new Uint8Array(W*H),resourceQty=new Uint8Array(W*H),treeVariant=new Uint8Array(W*H),resourceOffsetX=new Float32Array(W*H),resourceOffsetY=new Float32Array(W*H),siteQty=new Uint8Array(W*H),siteMaxQty=new Uint8Array(W*H),topography=new Float32Array(W*H),own=new Uint8Array(W*H),found=new Uint8Array(W*H),mineTile=new Map(),P=[],Hs=[],N=[null],tr=[],fx=[],roadCache=[],mountainPeaks=[],mountainLinks=[],mines=[],day=0,paused=false,active=0,tool='human',z=5,cam={x:0,y:0},mw={x:0,y:0},cells=[],lastSp=0,logs=[],pk='',drawFrame=0,lastHudText='';


const NEW_RES=['coal','copper','silver','oil','uranium'],KIND_BY_ID={1:'wood',2:'iron',3:'gold',4:'farm',5:'coal',6:'copper',7:'silver',8:'oil',9:'uranium'},RESID={coal:5,copper:6,silver:7,oil:8,uranium:9},
RES_TECH={coal:'coalmining',copper:'bronze',silver:'prospecting',oil:'oildrilling',uranium:'nuclear'},RES_TARGET={coal:14,copper:10,silver:8,oil:12,uranium:5},
RES_LABEL={coal:'Coal miners',copper:'Copper miners',silver:'Silver miners',oil:'Oil drillers',uranium:'Uranium miners'},ORE_FX={coal:'#2d2d33',copper:'#d9803c',silver:'#e4ecf8',oil:'#20182a',uranium:'#8dff55'},
MINER_JOBS=['stone','iron','gold','coal','copper','silver','oil','uranium'];
function newNeeds(n){const out=[];for(const k of NEW_RES)if(hasTech(n,RES_TECH[k]))out.push([k,((RES_TARGET[k]-(n.stock[k]||0))/RES_TARGET[k])*.9]);return out}
function techCostOk(n,t){return Object.entries(t.cost||{}).every(([k,v])=>(n.stock[k]||0)>=v)}

const SPR=new Map();
function mkc(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function pixMap(rows,pal){const h=rows.length,w=Math.max(...rows.map(r=>r.length)),c=mkc(w,h),g=c.getContext('2d');for(let y=0;y<h;y++)for(let x=0;x<rows[y].length;x++){const col=pal[rows[y][x]];if(col){g.fillStyle=col;g.fillRect(x,y,1,1)}}return c}
const TREE_ROUND=["...oooo...","..oLLWGo..",".oLLWLGGo.","oLLLGGGGGo","oLLGGGGGDo","oLGGGGGDDo","oGGGGGDDDo",".oGGDDDDo.","..ooDDDoo.","...otTo...","...otTo...","..ssssss.."],
TREE_PINE=["....o....","...oLo...","..oLGGo..","...oGGo..","..oLLGGo.",".oLLGGGDo","..oGGGDo.",".oLGGDDDo","oLLGGGDDo",".ooGDDDoo","...oTto..","...oTto..",".sssssss."],
TREE_SAP=["..ooo..",".oLGGo.",".oGGDo.","..ooo..","...t...","...t...",".sssss."];
const TREE_PAL=[['#255631','#397d3b','#6fb34c'],['#315d2d','#4d8b39','#8fbd54'],['#3d683d','#6a9c4e','#bad092'],['#6c472b','#bd6136','#e4ad4e'],['#183e30','#286247','#4c8a53'],['#32653a','#5f9c45','#a3ca61']];
function lighten(h){const n=parseInt(h.slice(1),16),f=c=>Math.min(255,c+46);return '#'+[(n>>16)&255,(n>>8)&255,n&255].map(f).map(c=>c.toString(16).padStart(2,'0')).join('')}
function treeSpr(v,sap){const key='t'+v+'|'+sap;let s=SPR.get(key);if(s)return s;if(v>=6){s=xTreeSpr(v,sap);SPR.set(key,s);return s}const g=TREE_PAL[v%6],pal={o:v===3?'#4a2c18':'#15301f',D:g[0],G:g[1],L:g[2],W:lighten(g[2]),T:v===2?'#9a987e':'#4e3320',t:v===2?'#cfcdb0':'#7a5434'};s=pixMap(sap?TREE_SAP:(v===0||v===4)?TREE_PINE:TREE_ROUND,pal);SPR.set(key,s);return s}


// ===================== Biomes =====================
// Bare land is DIRT. Seeds planted on dirt turn it into a biome: each has its own ground colours, tree species, density and regrowth.
const CACTUS=["....oo....","...oLGo...",".oo.oLGo.o","oLGooLGooo","oLGGLLGGLo",".ooGLLGGoo","...oLLGDo.","...oLGGDo.","...oLGGDo.","...oooooo.","..sssssss."],
CACTUS_S=["..oo..",".oLGo.",".oLGo.","oGLGGo",".oLGo.","..oo.."],
PALM=["oo..ooo..oo","oLoooLLoooLo","oGLLGoGLLGGo",".oGGGoGGGGo.","..ooGGoGGoo.","....oLGo....","....otTo....","....otTo....","....otTo....",".....tT.....","...ssssss..."],
ACACIA=["..ooooooo..",".oLLGGGGGo.","oLGGGGGGGGo",".ooGGoGGoo.",".....t.....",".....t.....","....tt.....","....tt....."],
DEAD=["..o.o..","..tooo.",".ot.t.o","..tt...","o.tt.o.",".otto..","..tt...","..tt...","..tt...",".ttt..."],
WILLOW=["...oooo...","..oGGLGo..",".oGGGGGGo.","oGGLGGGGGo","oGGGGLGGGo","oGoGGGoGGo","o.oGoGo.oo","..o.o.o...","....t.....","....t.....","...tt....."],
TREE_PAL_X={9:['#2d5a4b','#3f7a63','#eef4f8'],11:['#14522a','#1f7a38','#4db35a'],13:['#7a2a1c','#b4432a','#e27a3a'],14:['#9a7218','#d4a62a','#f0d26a']};
function xTreeSpr(v,sap){
 if(v===6)return pixMap(sap?CACTUS_S:CACTUS,{o:'#16401f',L:'#6fc060',G:'#3f9a45',D:'#2c7a35'});
 if(v===7)return pixMap(sap?TREE_SAP:PALM,{o:'#17401f',G:'#3fa044',L:'#74cc5a',D:'#2d7a34',t:'#9a6a3a'});
 if(v===8)return pixMap(sap?TREE_SAP:ACACIA,{o:'#2a2a12',D:'#6e7a2a',G:'#98a83a',L:'#c8d062',t:'#5a3d22'});
 if(v===10)return pixMap(DEAD,{o:'#241a12',t:'#6a5238',L:'#8a7358'});
 if(v===12)return pixMap(sap?TREE_SAP:WILLOW,{o:'#1a2e1c',D:'#3b5e38',G:'#4f7a45',L:'#7aa65a',t:'#5e4a32'});
 const g=TREE_PAL_X[v]||TREE_PAL[3];
 return pixMap(sap?TREE_SAP:v===9?TREE_PINE:TREE_ROUND,{o:'#0b1d12',D:g[0],G:g[1],L:g[2],W:lighten(g[2]),T:'#4e3320',t:'#7a5434'});
}
// trees: [variant, weight]; dens = chance a freshly seeded tile gets a tree; regrow = how readily new saplings take root
const BIO=[
 {id:0,name:'Generic',base:['#8c6b46','#876742','#91704b','#82633f'],dk:'#6e5233',lt:'#a88a63',lt2:'#b99a70',acc:'#7a8f45',dens:.3,regrow:1,trees:[[0,2],[1,3],[2,2],[3,1],[4,1],[5,2]]},
 {id:1,name:'Meadow',base:['#5fa23c','#5c9e3a','#62a63f','#5a9a38'],dk:'#4f8d31',lt:'#76b84a',lt2:'#8cc95a',rare:'#f4e27a',rare2:'#f08ab0',dens:.07,regrow:.6,trees:[[2,4],[1,3],[0,1]]},
 {id:2,name:'Forest',base:['#3f7a35','#3b7432','#437f38','#38702f'],dk:'#2d5c27',lt:'#559443',lt2:'#68a850',acc:'#6a4a2c',dens:.8,regrow:1,trees:[[0,3],[1,3],[5,3],[4,2],[2,1]]},
 {id:3,name:'Taiga',base:['#4a7658','#467254','#4e7c5c','#436e51'],dk:'#365a43',lt:'#5f8f6d',lt2:'#7aa584',acc:'#8a7550',dens:.62,regrow:1,trees:[[4,4],[0,4],[9,2]]},
 {id:4,name:'Tundra',base:['#eef4f8','#e8eff5','#f3f8fb','#e1ebf2'],dk:'#bfd0de',lt:'#ffffff',lt2:'#ffffff',acc:'#a9bfd2',rare:'#7aa0c0',dens:.06,regrow:.2,trees:[[9,5],[10,1]]},
 {id:5,name:'Jungle',base:['#2f8f3a','#2b8836','#34953f','#287f33'],dk:'#1b5e25',lt:'#4fbf50',lt2:'#78d86a',acc:'#1d4f26',rare:'#e0503a',rare2:'#f2d04a',dens:.95,regrow:1,trees:[[11,6],[7,3],[5,2]]},
 {id:6,name:'Desert',base:['#e3c07a','#ddb972','#e8c783','#d9b46b'],dk:'#c9a259',lt:'#f1d79b',lt2:'#f7e5b5',acc:'#b8924a',rare:'#9a9a8a',dens:.05,regrow:.12,trees:[[6,6],[10,1],[7,1]]},
 {id:7,name:'Savanna',base:['#b9a34a','#b39c45','#c0aa52','#ad9640'],dk:'#8c7a33',lt:'#d7c46a',lt2:'#e6d585',acc:'#7a6a2a',dens:.09,regrow:.5,trees:[[8,6],[2,1]]},
 {id:8,name:'Swamp',base:['#4a5e3a','#455836','#4f6340','#405232'],dk:'#33452a',lt:'#617a4c',lt2:'#74905a',acc:'#3d5a58',rare:'#5f8a86',dens:.4,regrow:.8,trees:[[12,4],[10,2],[11,1]]},
 {id:9,name:'Autumn',base:['#8b6a34','#85642f','#91703a','#7f602c'],dk:'#664a22',lt:'#c9742a',lt2:'#d8b040',acc:'#b0452a',rare:'#e8903a',dens:.7,regrow:1,trees:[[3,4],[13,3],[14,3],[2,1]]}
];
function pickBiomeVariant(B){let tot=0;for(const t of B.trees)tot+=t[1];let r=R()*tot;for(const t of B.trees){r-=t[1];if(r<=0)return t[0]}return B.trees[0][0]}
function treeVarAt(x,y){const i=(y|0)*W+(wrapXf(x)|0);return ter[i]===3?pickBiomeVariant(BIO[biome[i]]||BIO[0]):(R()*6|0)}

function wbGround(X,Y,hash,r,b,B){
 const q=k=>((hash>>>k)%(T-1)),f=(a,c,w,h,col)=>{tcx.fillStyle=col;tcx.fillRect(X+a,Y+c,w,h)},g=(hash>>>8)&15,a=q(3),c=q(6)+1,L2=B.lt2||B.lt;
 if(b===1||b===2||b===5||b===7){
  if(g<4){f(a,c,1,2,B.dk);f(a+1,c-1,1,1,L2);if(a>0)f(a-1,c-1,1,1,B.lt)}
  else if(g<6){f(q(10),q(12),1,1,L2);f(q(10),q(12)+1,1,1,B.dk)}
  if(b===1&&g>=13){const col=g&1?B.rare:B.rare2;f(a,c,1,1,col);f(a,c-1,1,1,'#fff7c0')}
  if(b===2&&g===12){f(a,c,2,1,'#d9453a');f(a,c+1,1,1,'#efe6c8')}
  if(b===2&&g>=7&&g<10)f(q(14),q(16),1,1,B.acc);
  if(b===5&&g>=6&&g<9){f(a,c,3,1,L2);f(a+1,c-1,1,1,L2)}
  if(b===7&&g>=6&&g<9){f(a,c-1,1,3,B.lt);f(a+1,c,1,2,B.dk)}
 }else if(b===6){
  if(g<5){f(a,c,3,1,B.dk);f(a+1,c-1,2,1,L2)}else if(g===9){f(a,c,2,1,'#a89a7a');f(a,c+1,1,1,'#6b5a3c')}
 }else if(b===4){
  if(g<3)f(a,c,1,1,'#ffffff');else if(g<6)f(a,c,2,1,B.dk);else if(g===8)f(a,c,1,1,B.acc)
 }else if(b===3){
  if(g<4)f(a,c,2,1,B.dk);else if(g===5)f(a,c,2,1,'#e8f0f4')
 }else if(b===8){
  if(g<3){f(a,c,3,1,'#35524f');f(a+1,c-1,1,1,'#6f9c97')}else if(g===5){f(a,c-2,1,3,'#7a8a45');f(a,c-2,1,1,'#8c5a30')}
 }else if(b===9){
  if(g<4)f(a,c,1,1,B.lt);else if(g<7)f(a,c,1,1,B.acc);else if(g===9)f(a,c,2,1,'#e8903a')
 }else{
  if(g<4){f(a,c,2,1,'#a49377');f(a,c+1,1,1,'#5e4630')}else if(g===5){f(a,c,3,1,B.dk);f(a+2,c+1,1,1,B.dk)}
 }
}
function gIdx(x,y,r){let h=(((x>>2)*73856093)^((y>>2)*19349663))>>>0;h=((h^(h>>>13))*1274126177)>>>0;let i=h&3;if(r>.93)i=(i+1)&3;return i}
// ---- WRAP: world is a cylinder in x (no side borders) ----
function wrapXf(x){return x<0?(x<-W?((x%W)+W)%W:x+W):x>=W?(x>=2*W?x%W:x-W):x}
const wx_=wrapXf;
function dXf(a,b){let d=a-b;if(d>W/2)d-=W;else if(d<-W/2)d+=W;return d}
const dX=dXf;
function hyW(dx,dy){if(dx>W/2)dx-=W;else if(dx<-W/2)dx+=W;return Math.sqrt(dx*dx+dy*dy)}
function drawGround(X,Y,x,y,hash,r,b){
 const B=BIO[b]||BIO[0],px=k=>((hash>>>k)%T)%5;
 tcx.fillStyle=B.base[gIdx(x,y,r)];tcx.fillRect(X,Y,T,T);
 if(r<.5){tcx.fillStyle=B.dk;tcx.fillRect(X+px(3),Y+px(7),1,2);if(r<.2)tcx.fillRect(X+px(13),Y+px(5),1,1)}
 tcx.fillStyle=B.lt;tcx.fillRect(X+px(9),Y+px(11),1,1);
 if(r>.8){tcx.fillStyle=B.lt2||B.lt;tcx.fillRect(X+px(2),Y+px(4),1,1)}
 if(B.acc&&((hash>>>6)&7)===0){tcx.fillStyle=B.acc;tcx.fillRect(X+px(15),Y+px(17),1,1)}
 if(B.rare&&r<.05){tcx.fillStyle=B.rare;tcx.fillRect(X+2,Y+3,1,1)}
 if(B.rare2&&r>.96){tcx.fillStyle=B.rare2;tcx.fillRect(X+3,Y+2,1,1)}
 wbGround(X,Y,hash,r,b,B);
 // soft, dithered edges where two biomes meet
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;const j=ny*W+nx;if(ter[j]!==3||biome[j]===b)continue;
  const nb=BIO[biome[j]]||BIO[0];tcx.fillStyle=nb.base[(((hash>>>5)+dx*3+dy*7)&3)];
  for(let k=((hash>>>(5+dx+dy*2))&1);k<T;k+=2){const ex=dx===1?X+T-1:dx===-1?X:X+k,ey=dy===1?Y+T-1:dy===-1?Y:Y+k;tcx.fillRect(ex,ey,1,1)}}
}
function seedBiome(wx,wy,br,bid){
 const B=BIO[bid],conv=[];let x0=W,y0=H,x1=0,y1=0;
 for(let y=Math.max(1,Math.floor(wy-br));y<=Math.min(H-2,Math.floor(wy+br));y++)for(let xu=Math.floor(wx-br);xu<=Math.floor(wx+br);xu++){const x=wrapXf(xu);
  if((x+.5-wx)**2+(y+.5-wy)**2>br*br+.5)continue;const i=y*W+x;if(ter[i]!==3||biome[i]===bid)continue;
  biome[i]=bid;clearTreesTile(x,y);conv.push(i);if(x<x0)x0=x;if(y<y0)y0=y;if(x>x1)x1=x;if(y>y1)y1=y}
 if(!conv.length)return false;
 for(const i of conv){const x=i%W,y=i/W|0;
  for(let a=0;a<2;a++){if(R()>B.dens*(a?.35:1))continue;
   const tx=x+.1+R()*.8,ty=y+.1+R()*.8,s=bid===5?.95+R()*.3:.85+R()*.3;
   if(!treeRoom(tx,ty,s)||nearBuilding(tx,ty,1)||roadAt(x,y))continue;
   addTree(tx,ty,{s,v:pickBiomeVariant(B)});break}}
 for(let y=Math.max(0,y0-1);y<=Math.min(H-1,y1+1);y++)for(let x=Math.max(0,x0-1);x<=Math.min(W-1,x1+1);x++)dt(x,y);
 workNodesDay=-999;return true;
}

// ===================== Individual tree objects =====================
// Trees are their own objects (not terrain tiles): each has an exact position, size and species, keeps a minimum spacing so canopies never overlap,
// and can be chopped down, planted, burned and slowly re-seeded.
let trees=[],treeTile=new Map(),treesDirty=false,deadTrees=0,roadGrid=null;
const treeSpacing=(a,b)=>(a+b)*.5*1.0;
function treeRoom(x,y,s,ignore){const tx=wrapXf(x)|0,ty=y|0;for(let yy=ty-2;yy<=ty+2;yy++)for(let xx=tx-2;xx<=tx+2;xx++){const arr=treeTile.get(yy*W+xx);if(!arr)continue;for(const t of arr){if(t===ignore||t.dead)continue;if(hyW(dX(t.x,x),(t.y-y)*.9)<treeSpacing(t.s,s))return false}}return true}
function nearBuilding(x,y,r){for(const h of Hs)if(Math.abs(dX(h.x,x))<r&&Math.abs(h.y-y)<r&&hyW(dX(h.x,x),h.y-y)<r)return true;return false}
function roadAt(ix,iy){return !!(roadGrid&&roadGrid[iy*W+ix])}
function treeGround(x,y){const ix=wrapXf(x)|0,iy=y|0;if(y<1||iy>=H-1)return false;const t=ter[iy*W+ix];return t===3||t===2}
function pickVariant(forest){const mix=R();return forest>.7?(mix<.42?0:mix<.63?4:mix<.82?5:1):forest<.48?(mix<.3?2:mix<.55?3:mix<.8?1:0):(mix<.23?0:mix<.42?1:mix<.58?2:mix<.72?3:mix<.88?4:5)}
function addTree(x,y,o={}){
 const s=o.s||(.85+R()*.3),max=Math.max(3,Math.round(3.5+s*2.2+R()*1.6)),t={x,y,s,v:o.v!==undefined?o.v:(R()*6|0),max,qty:o.young?1:max,young:!!o.young,age:0,dead:false};
 trees.push(t);const i=(y|0)*W+(wrapXf(x)|0);let arr=treeTile.get(i);if(!arr){arr=[];treeTile.set(i,arr)}arr.push(t);treesDirty=true;return t}
function removeTree(t){if(t.dead)return;t.dead=true;deadTrees++;const i=(t.y|0)*W+(wrapXf(t.x)|0),arr=treeTile.get(i);if(arr){const k=arr.indexOf(t);if(k>=0)arr.splice(k,1);if(!arr.length)treeTile.delete(i)}}
function chopTree(t){t.qty-=1;fx.push({x:t.x,y:t.y-.3,l:8,t:'work',kind:'wood'});if(t.qty<=0)removeTree(t)}
function clearTreesNear(x,y,r){const c=Math.ceil(r)+1,tx=wrapXf(x)|0,ty=y|0;for(let yy=ty-c;yy<=ty+c;yy++)for(let xx=tx-c;xx<=tx+c;xx++){const arr=treeTile.get(yy*W+xx);if(!arr)continue;for(const t of arr.slice())if(hyW(dX(t.x,x),t.y-y)<r)removeTree(t)}}
function clearTreesTile(x,y){const arr=treeTile.get(y*W+x);if(arr)for(const t of arr.slice())removeTree(t)}
function clearTreesRect(x0,y0,x1,y1){for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)clearTreesTile(x,y)}
function plantTree(wx,wy){for(let k=0;k<12;k++){const x=wx+(k?(R()-.5)*k*.18:0),y=wy+(k?(R()-.5)*k*.18:0),s=.85+R()*.3;if(treeGround(x,y)&&!nearBuilding(x,y,1)&&!roadAt(x|0,y|0)&&treeRoom(x,y,s)){addTree(x,y,{s,v:treeVarAt(x,y)});return true}}return false}
function plantForest(wx,wy,br){const n=Math.max(4,br*br*2.2|0);for(let k=0;k<n;k++){const a=R()*6.283,r=Math.sqrt(R())*(br+.6),x=wx+Math.cos(a)*r,y=wy+Math.sin(a)*r,s=.85+R()*.3;if(treeGround(x,y)&&!nearBuilding(x,y,1)&&!roadAt(x|0,y|0)&&treeRoom(x,y,s))addTree(x,y,{s,v:treeVarAt(x,y)})}}
function treeCap(){return Math.min(40000,Math.floor(W*H*.08))}
function genTrees(seeds,clump){
 for(let i=seeds.length-1;i>0;i--){const j=R()*(i+1)|0,t=seeds[i];seeds[i]=seeds[j];seeds[j]=t}
 const cap=treeCap();
 for(const sd of seeds){if(trees.length>=cap)break;
  const bid=biome[sd.y*W+sd.x],BB=BIO[bid]||BIO[0],sc=bid?Math.min(1.5,BB.dens/.45):1,chance=Math.min(.97,sd.c*(.55+clump(sd.x,sd.y)*.9)*sc),att=sd.lone?1:8;
  for(let a=0;a<att;a++){if(R()>chance)continue;const x=sd.x+.1+R()*.8,y=sd.y+.1+R()*.8,s=.85+R()*.3;if(!treeRoom(x,y,s))continue;addTree(x,y,{s,v:bid?pickBiomeVariant(BB):sd.lone?(R()*6|0):pickVariant(sd.f)});break}}
}
function treeStep(){
 if(day%30===0){
  for(const t of trees){if(t.young&&!t.dead){t.age+=30;if(t.age>=300){t.young=false;t.qty=t.max}}}
  if(trees.length&&trees.length<treeCap())for(let k=0;k<Math.min(70,4+trees.length*.02);k++){
   const par=trees[R()*trees.length|0];if(!par||par.dead||par.young||R()>.4)continue;
   const a=R()*6.283,r=1.2+R()*1.6,x=par.x+Math.cos(a)*r,y=par.y+Math.sin(a)*r,s=.85+R()*.3;
   if(!treeGround(x,y)||ter[(y|0)*W+(wrapXf(x)|0)]!==3||roadAt(x|0,y|0)||nearBuilding(x,y,1.3)||!treeRoom(x,y,s))continue;
   const bb=BIO[biome[(y|0)*W+(wrapXf(x)|0)]]||BIO[0];if(R()>bb.regrow)continue;addTree(x,y,{s,v:pickBiomeVariant(bb),young:true})}}
 if(deadTrees>300){trees=trees.filter(t=>!t.dead);deadTrees=0;treesDirty=true}
}
function drawTreeSprite(t){
 const sp=treeSpr(t.v,t.young),k=t.young?.62:(.8+.2*Math.min(1,t.qty/t.max)),sc=t.s*k*.098,w=sp.width*sc,hh=sp.height*sc;
 cx.drawImage(sp,t.x-w/2,t.y-hh+.08,w,hh)}
// Reuse render scratch arrays to avoid allocating fresh population/building arrays every frame.
let _drawPeopleScratch=[],_drawBuildingScratch=[];
function drawTreesAndPeople(time){
 if(treesDirty){trees=trees.filter(t=>!t.dead);deadTrees=0;trees.sort((a,b)=>a.y-b.y);treesDirty=false}
 const y0=cam.y-.1,y1=cam.y+cv.height/z+1.6,x0=cam.x-1.2,x1=cam.x+cv.width/z+1.2;
 let lo=0,hi=trees.length;while(lo<hi){const m=(lo+hi)>>1;if(trees[m].y<y0)lo=m+1;else hi=m}
 const people=_drawPeopleScratch;people.length=0;
 for(let i=0;i<P.length;i++){const p=P[i];if(!p.aboard&&p.x>=x0&&p.x<=x1&&p.y>=y0-1.5&&p.y<=y1)people.push(p)}
 people.sort((a,b)=>a.y-b.y);
 const lod=z>=3?0:z>=1.8?1:3;
 if(z>=3){cx.fillStyle='rgba(8,24,8,.26)';cx.beginPath();for(let k=lo;k<trees.length&&trees[k].y<=y1;k++){const t=trees[k];if(t.dead||t.x<x0||t.x>x1)continue;const sp=treeSpr(t.v,t.young),kk=t.young?.62:(.8+.2*Math.min(1,t.qty/t.max)),w=sp.width*t.s*kk*.098;cx.moveTo(t.x+w*.36,t.y+.04);cx.ellipse(t.x,t.y+.04,w*.36,.1,0,0,7)}cx.fill()}
 const bl=_drawBuildingScratch;bl.length=0;
 for(let i=0;i<Hs.length;i++){const h=Hs[i];if(visibleWorld(h.x,h.y,h.type==='Airport'?8:4))bl.push([h,h.y+(h.type==='Airport'?-1.15:0)+.5])}
 bl.sort((a,b)=>a[1]-b[1]);let bi=0;
 let ti=lo,pi=0;
 while(true){
  while(ti<trees.length&&(trees[ti].dead||trees[ti].x<x0||trees[ti].x>x1||(lod&&(((trees[ti].x*7+trees[ti].y*13)|0)&lod)))&&trees[ti].y<=y1)ti++;
  const t=window.__lod!==1&&ti<trees.length&&trees[ti].y<=y1?trees[ti]:null,q=pi<people.length?people[pi]:null,b=bi<bl.length?bl[bi]:null;
  if(!t&&!q&&!b)break;
  const ty=t?t.y:1e9,qy=q?q.y:1e9,by=b?b[1]:1e9;
  if(t&&ty<=qy&&ty<=by){drawTreeSprite(t);ti++}else if(b&&by<=qy){drawBuildingSprite(b[0],time);bi++}else{drawPersonSprite(q,time);pi++}}
}

const DIPLOMACY=['neutral','trade','alliance','rival'],ERA_THRESH=[1000,2000,3200],ERA_PACE=.08;
// Each culture has a signature landmark for every age. These buildings have their own silhouettes and economic / military effects.
const CULTURE_LANDMARKS=[
 ['Elder Grove','Canopy Watchtower','Living Foundry','Verdant Nexus'],
 ['Stone Moot','Granite Bastion','Mountain Works','Highland Citadel'],
 ['Guild Exchange','Powder Arsenal','Merchant Exchange','Sky Market'],
 ['Sage Archive','Astral Observatory','Academy of Sciences','Quantum Spire']
];
let caravans=[],vehicles=[],planes=[],ships=[],bombs=[];
const CULTURES=[
 {name:'Sylvan League',tag:'Sylvan',roof:'#4d8d49',accent:'#9aca65',wood:1.38,food:1.16,stone:0.9,trade:1,industry:0.94,research:1,attack:1,defense:0.96,unit:'Ranger'},
 {name:'Highland Clans',tag:'Highland',roof:'#657a80',accent:'#d2d8c6',wood:0.92,food:0.94,stone:1.38,trade:0.92,industry:1.16,research:0.94,attack:1.02,defense:1.22,unit:'Shieldbearer'},
 {name:'Free Cities',tag:'Guild',roof:'#c18a3c',accent:'#f4d77d',wood:1,food:1,stone:1,trade:1.42,industry:1.04,research:1.04,attack:0.98,defense:1,unit:'Skirmisher'},
 {name:'Sage Concord',tag:'Sage',roof:'#647cb6',accent:'#b7d8ef',wood:0.96,food:1.03,stone:1.02,trade:1.08,industry:1.08,research:1.38,attack:1.08,defense:0.98,unit:'Arcanist'}
];
let workNodes=[],workNodesByKind={wood:[],iron:[],gold:[],farm:[],stone:[],coal:[],copper:[],silver:[],oil:[],uranium:[]},workGrid=[],workNodesDay=-999,tradeCycleDay=-1;
for(let i=0;i<GW*GH;i++)cells.push([]);
let evolutionBoost=false,showOres=true;
const TOOL_ART={
pan:'<path fill="#d8d1a0" d="M4 10h3V4h3V2h3v2h2v5h2V7h3v3h2v7l-4 5H9l-5-6z"/><path fill="#f3e5bd" d="M10 4h2v7h-2zM14 9h2v4h-2z"/>',
human:'<rect x="9" y="2" width="6" height="6" fill="#efc38c"/><rect x="8" y="2" width="8" height="2" fill="#5a3e29"/><rect x="7" y="8" width="10" height="7" fill="#e4b65c"/><rect x="5" y="9" width="3" height="7" fill="#efc38c"/><rect x="16" y="9" width="3" height="7" fill="#efc38c"/><rect x="8" y="15" width="3" height="6" fill="#524436"/><rect x="13" y="15" width="3" height="6" fill="#524436"/>',
name:'<rect x="3" y="4" width="4" height="16" fill="#f3d783"/><rect x="9" y="4" width="4" height="16" fill="#d8ead0"/><rect x="15" y="4" width="6" height="16" fill="#8dc1d2"/><rect x="3" y="8" width="18" height="2" fill="#28362a"/><rect x="3" y="15" width="18" height="2" fill="#28362a"/>',
water:'<path fill="#6bd0d6" d="M2 5h5V3h5v2h5v3h5v3h-5v2h-5v-2H7v-2H2zM2 15h6v-2h5v2h7v3h-7v2H8v-2H2z"/><path fill="#d4f4df" d="M3 6h4v1H3zM13 15h5v1h-5z"/>',
sand:'<rect x="3" y="4" width="5" height="4" fill="#e6c77c"/><rect x="10" y="3" width="6" height="5" fill="#d8b56a"/><rect x="6" y="11" width="6" height="4" fill="#f1db9c"/><rect x="15" y="13" width="5" height="4" fill="#c9a360"/>',
grass:'<rect x="3" y="14" width="18" height="6" fill="#45853b"/><path fill="#92d15b" d="M4 15V8h3v7h2V5h3v10h3V9h3v6h2v4H4z"/><rect x="10" y="12" width="2" height="2" fill="#f4e7a0"/>',
forest:'<path fill="#245d32" d="M12 1 3 12h5l-3 5h6v5h3v-5h6l-3-5h5z"/><path fill="#438a3d" d="M12 3 7 10h4l-3 4h8l-3-4h4z"/><rect x="11" y="16" width="3" height="6" fill="#86613a"/>',
mountain:'<path fill="#6d7775" d="M1 20 8 6l4 5 4-9 7 18z"/><path fill="#e5ead9" d="M13 8 16 2l4 9-4-2-2 2z"/><path fill="#9da9a0" d="M4 17 8 9l3 4-2 1-2-1z"/>',
tree:'<rect x="10" y="13" width="4" height="9" fill="#8a5d35"/><rect x="6" y="7" width="12" height="9" fill="#2d7438"/><rect x="8" y="3" width="8" height="9" fill="#438f3e"/><rect x="10" y="2" width="5" height="5" fill="#71b64a"/><rect x="5" y="9" width="4" height="5" fill="#347c36"/>',
iron:'<path fill="#525f61" d="M3 12 6 5h10l5 6-2 8H6z"/><path fill="#b9c7c8" d="M6 7h8l3 4-4 1-1 3H7l-1-4z"/><rect x="9" y="8" width="3" height="2" fill="#e3eee6"/>',
gold:'<path fill="#75542b" d="M3 12 6 5h11l4 7-3 7H6z"/><path fill="#e9b936" d="M6 7h9l3 5-4 1-2 3H7l-2-5z"/><rect x="10" y="7" width="4" height="2" fill="#fff0a0"/>',
bomb:'<rect x="8" y="2" width="8" height="3" fill="#d8bd72"/><rect x="12" y="0" width="3" height="3" fill="#f5e39d"/><rect x="5" y="5" width="14" height="14" fill="#333e3e"/><rect x="3" y="8" width="18" height="8" fill="#4b5751"/><rect x="7" y="7" width="4" height="4" fill="#9ba7a1"/><rect x="8" y="17" width="8" height="3" fill="#222b28"/>',
kill:'<rect x="4" y="3" width="16" height="15" fill="#e7ddbd"/><rect x="7" y="1" width="10" height="3" fill="#e7ddbd"/><rect x="7" y="8" width="3" height="4" fill="#29352d"/><rect x="14" y="8" width="3" height="4" fill="#29352d"/><rect x="9" y="14" width="6" height="2" fill="#29352d"/><rect x="7" y="18" width="3" height="4" fill="#e7ddbd"/><rect x="14" y="18" width="3" height="4" fill="#e7ddbd"/>',
crop:'<path fill="#6d9d43" d="M4 21h2V9H4zM10 21h2V5h-2zM16 21h2V8h-2z"/><path fill="#f0d064" d="M3 8 6 4 8 9zM9 5 12 1 14 6zM15 8 18 4 20 9z"/>',
rally:'<rect x="5" y="2" width="3" height="20" fill="#d8c7a1"/><path fill="#df573e" d="M8 3h12v3h-3v3H8z"/><rect x="8" y="4" width="6" height="2" fill="#f5c36a"/>'
};
Object.assign(TOOL_ART,{"tnt": "<rect x=\"4\" y=\"8\" width=\"16\" height=\"12\" fill=\"#c8402c\"/><rect x=\"4\" y=\"12\" width=\"16\" height=\"3\" fill=\"#f0d8a0\"/><rect x=\"11\" y=\"2\" width=\"2\" height=\"6\" fill=\"#ddd\"/><rect x=\"10\" y=\"1\" width=\"4\" height=\"2\" fill=\"#ffd040\"/>", "landmine": "<rect x=\"3\" y=\"13\" width=\"18\" height=\"6\" fill=\"#3a3d3a\"/><rect x=\"6\" y=\"10\" width=\"12\" height=\"3\" fill=\"#555a55\"/><rect x=\"11\" y=\"7\" width=\"2\" height=\"3\" fill=\"#d44\"/>", "magnet": "<rect x=\"3\" y=\"3\" width=\"5\" height=\"12\" fill=\"#d33\"/><rect x=\"16\" y=\"3\" width=\"5\" height=\"12\" fill=\"#d33\"/><rect x=\"3\" y=\"15\" width=\"18\" height=\"5\" fill=\"#9aa\"/><rect x=\"3\" y=\"3\" width=\"5\" height=\"3\" fill=\"#eee\"/><rect x=\"16\" y=\"3\" width=\"5\" height=\"3\" fill=\"#eee\"/>", "light": "<rect x=\"10\" y=\"2\" width=\"4\" height=\"20\" fill=\"#ffe680\"/><rect x=\"2\" y=\"10\" width=\"20\" height=\"4\" fill=\"#ffe680\"/><rect x=\"8\" y=\"8\" width=\"8\" height=\"8\" fill=\"#fff6c0\"/>", "bloodrain": "<rect x=\"4\" y=\"3\" width=\"16\" height=\"6\" fill=\"#8a8f9a\"/><rect x=\"6\" y=\"11\" width=\"2\" height=\"4\" fill=\"#c22\"/><rect x=\"11\" y=\"14\" width=\"2\" height=\"5\" fill=\"#c22\"/><rect x=\"16\" y=\"11\" width=\"2\" height=\"4\" fill=\"#c22\"/><rect x=\"8\" y=\"18\" width=\"2\" height=\"3\" fill=\"#c22\"/>", "plague": "<rect x=\"5\" y=\"4\" width=\"14\" height=\"12\" fill=\"#7fbf4a\"/><rect x=\"8\" y=\"8\" width=\"3\" height=\"3\" fill=\"#1c2a14\"/><rect x=\"13\" y=\"8\" width=\"3\" height=\"3\" fill=\"#1c2a14\"/><rect x=\"8\" y=\"16\" width=\"8\" height=\"4\" fill=\"#5c9434\"/>", "tsar": "<rect x=\"6\" y=\"6\" width=\"12\" height=\"12\" fill=\"#ff8a30\"/><rect x=\"2\" y=\"10\" width=\"20\" height=\"4\" fill=\"#ffd060\"/><rect x=\"10\" y=\"2\" width=\"4\" height=\"20\" fill=\"#ffd060\"/><rect x=\"9\" y=\"9\" width=\"6\" height=\"6\" fill=\"#fff\"/>", "infinity": "<rect x=\"3\" y=\"8\" width=\"7\" height=\"8\" fill=\"#9a5fd8\"/><rect x=\"14\" y=\"8\" width=\"7\" height=\"8\" fill=\"#9a5fd8\"/><rect x=\"9\" y=\"10\" width=\"6\" height=\"4\" fill=\"#e0c0ff\"/><rect x=\"5\" y=\"10\" width=\"3\" height=\"4\" fill=\"#17231f\"/><rect x=\"16\" y=\"10\" width=\"3\" height=\"4\" fill=\"#17231f\"/>"});
Object.assign(TOOL_ART,{grenade:'<rect x="7" y="8" width="10" height="12" fill="#5a7a3a"/><rect x="9" y="5" width="6" height="3" fill="#999"/><rect x="15" y="3" width="4" height="2" fill="#ddd"/><rect x="9" y="11" width="6" height="2" fill="#3a5624"/>',antimatter:'<rect x="5" y="5" width="14" height="14" fill="#1a1030"/><rect x="8" y="8" width="8" height="8" fill="#7a4cff"/><rect x="10" y="10" width="4" height="4" fill="#fff"/><rect x="2" y="11" width="20" height="2" fill="#c0a0ff"/>',zombie:'<rect x="6" y="3" width="12" height="10" fill="#6f9a5a"/><rect x="8" y="6" width="3" height="3" fill="#c22"/><rect x="13" y="6" width="3" height="3" fill="#222"/><rect x="7" y="13" width="10" height="7" fill="#4a5a7a"/><rect x="2" y="13" width="5" height="3" fill="#6f9a5a"/><rect x="17" y="13" width="5" height="3" fill="#6f9a5a"/>'});
function toolSvg(id){return `<svg viewBox="0 0 24 24" aria-hidden="true" shape-rendering="crispEdges">${TOOL_ART[id]||''}</svg>`}

Object.assign(TOOL_ART,{
coal:'<path fill="#16161c" d="M3 17 5 9h6l2 4 3-5h5l2 9-3 4H6z"/><path fill="#44444f" d="M6 10h4l1 3H7zM15 10h3l1 5h-4z"/><rect x="7" y="11" width="2" height="1" fill="#8a8a98"/>',
copper:'<path fill="#6b3418" d="M3 17 5 9h6l2 4 3-5h5l2 9-3 4H6z"/><path fill="#d27a36" d="M6 10h4l1 3H7zM15 10h3l1 5h-4z"/><rect x="8" y="16" width="3" height="2" fill="#4fb08a"/><rect x="7" y="11" width="2" height="1" fill="#ffc88a"/>',
silver:'<path fill="#6d788c" d="M3 17 5 9h6l2 4 3-5h5l2 9-3 4H6z"/><path fill="#dfe7f4" d="M6 10h4l1 3H7zM15 10h3l1 5h-4z"/><rect x="8" y="11" width="2" height="2" fill="#fff"/>',
oil:'<path fill="#0d0a0c" d="M12 2c4 5 7 8 7 12a7 7 0 0 1-14 0c0-4 3-7 7-12z"/><path fill="#5a3f7a" d="M9 12c0 2 1 4 3 5-2-4-2-6 0-9-2 1-3 2-3 4z"/><rect x="14" y="9" width="2" height="2" fill="#7a5ea0"/>',
uranium:'<path fill="#1c4a12" d="M12 2 18 8l-1 10-5 4-5-4-1-10z"/><path fill="#4fc22e" d="M12 4 16 8l-1 8-3 3-3-3-1-8z"/><path fill="#c8ff88" d="M11 6h2v4h-2z"/><rect x="8" y="12" width="2" height="2" fill="#c8ff88"/>'
});
TOOLS.push(['coal','','Place coal (mountains)'],['copper','','Place copper (mountains)'],['silver','','Place silver (mountains)'],['oil','','Place a hidden underground oil lake (sand / grass)'],['uranium','','Place uranium (mountains)']);
// ----- seed tools (Nature tab) -----
const SEED_IDS={seed_generic:0,seed_meadow:1,seed_forest:2,seed_taiga:3,seed_tundra:4,seed_jungle:5,seed_desert:6,seed_savanna:7,seed_swamp:8,seed_autumn:9};
const SEED_TIPS=['Generic seed: plain dirt with light scrub (the default biome)','Meadow seed: green grassland with flowers','Forest seed: dense mixed woodland','Taiga seed: cold pine forest','Tundra seed: snowy ground, few frosted pines','Jungle seed: lush, dense tropical canopy','Desert seed: dry sand with cacti and palms','Savanna seed: golden grass with acacias','Swamp seed: murky bog with willows and dead trees','Autumn seed: orange and red leaf forest'];
Object.keys(SEED_IDS).forEach((id,k)=>{
 const B=BIO[k];
 TOOLS.push([id,'',SEED_TIPS[k]]);
 TOOL_ART[id]='<path fill="#5e4026" d="M8 3h8v3H8z"/><path fill="#8d6a3f" d="M6 6h12l2 4v9l-2 3H6l-2-3v-9z"/><rect x="9" y="2" width="6" height="2" fill="#d2b274"/><rect x="7" y="10" width="10" height="8" fill="'+B.base[0]+'"/><rect x="7" y="10" width="10" height="2" fill="'+B.lt+'"/><rect x="9" y="13" width="2" height="2" fill="'+B.dk+'"/><rect x="13" y="15" width="2" height="2" fill="'+(B.rare||B.lt2||B.lt)+'"/><rect x="5" y="19" width="14" height="1" fill="#5e4026"/>';
});
TOOL_ART.dirt='<rect x="2" y="15" width="20" height="6" fill="#6f5232"/><rect x="4" y="12" width="16" height="4" fill="#8c6b46"/><rect x="7" y="10" width="10" height="3" fill="#a88a63"/><rect x="9" y="14" width="2" height="2" fill="#5a4128"/><rect x="14" y="12" width="2" height="1" fill="#c3a57a"/><rect x="11" y="7" width="2" height="4" fill="#7a8f45"/><rect x="9" y="6" width="2" height="2" fill="#98b058"/>';
const TABS=[['world','Terrain','mountain',[['pan','water','sand','dirt','mountain']]],['races','Races','human',[['human','name'],['rally']]],['nature','Nature','tree',[['tree','forest','crop'],['seed_generic','seed_meadow','seed_forest','seed_taiga','seed_tundra','seed_jungle','seed_desert','seed_savanna','seed_swamp','seed_autumn'],['iron','gold','coal','copper'],['silver','oil','uranium']]],['powers','Powers','bomb',[['bomb','kill','tnt','landmine','magnet'],['light','bloodrain','plague'],['tsar','infinity','grenade','antimatter','zombie']]],['nations','Nations','rally',null],['more','Settings','',null]];
let curTab='world';
const TOOL_NAME=Object.fromEntries(TOOLS.map(t=>[t[0],t[2]]));
function slot(id){return `<button class="slot${id==tool?' on':''}" data-t="${id}" aria-label="${TOOL_NAME[id]}" title="${TOOL_NAME[id]}">${toolSvg(id)}</button>`}
const DOTS='<svg viewBox="0 0 24 24"><rect x="3" y="10" width="4" height="4" fill="#f1e6b8"/><rect x="10" y="10" width="4" height="4" fill="#f1e6b8"/><rect x="17" y="10" width="4" height="4" fill="#f1e6b8"/></svg>';
$('tabs').innerHTML=TABS.filter(t=>t[0]!=='powers').map(t=>`<button class="tab${t[0]==curTab?' on':''}" data-tab="${t[0]}" title="${t[1]}">${t[2]?toolSvg(t[2]):DOTS}</button>`).join('');
function showTab(id){const T0=TABS.find(t=>t[0]===id);if(id==='nations'){$('rp').classList.toggle('hidden');$('pi').classList.toggle('solo',$('rp').classList.contains('hidden'));$('tabs').querySelector('[data-tab=nations]').classList.toggle('on',!$('rp').classList.contains('hidden'));return}
 curTab=id;[...$('tabs').children].forEach(q=>{if(q.dataset.tab!=='nations')q.classList.toggle('on',q.dataset.tab===id)});
 if(id==='more'){$('tb').style.display='none';$('more').classList.add('show')}else{$('more').classList.remove('show');$('tb').style.display='flex';$('tb').innerHTML=T0[3].map(g=>`<div class="grp">${g.map(slot).join('')}</div>`).join('')}}
$('tabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(b)showTab(b.dataset.tab)};
function syncLt(){const br=+$('br').value;$('ltI').innerHTML=toolSvg(tool);const d=Math.max(4,Math.min(40,br*5+2));mxBrush(br)}
function setTool(t){tool=t;document.querySelectorAll('#tb [data-t]').forEach(q=>q.classList.toggle('on',q.dataset.t==t));$('hint').textContent=(TOOL_NAME[t]||t)+' · Click or drag to use';syncLt()}

(function(){const pn=$('panel'),tp=$('wbtip');
$('pgL').onclick=()=>pn.scrollBy({left:-320});$('pgR').onclick=()=>pn.scrollBy({left:320});
pn.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){pn.scrollLeft+=e.deltaY;e.preventDefault()}},{passive:false});
function tip(e){const b=e.target.closest&&e.target.closest('.slot,.tab');if(!b){tp.style.display='none';return}
 const t=b.dataset.t?(TOOL_NAME[b.dataset.t]||b.dataset.t):(b.title||'');if(b.title){b.dataset.tt=b.title;b.removeAttribute('title')}
 const txt=b.dataset.t?t:b.dataset.tt;tp.textContent=txt;tp.style.display='block';
 const r=b.getBoundingClientRect();tp.style.left=Math.max(4,Math.min(innerWidth-tp.offsetWidth-4,r.left+r.width/2-tp.offsetWidth/2))+'px';tp.style.top=(r.top-tp.offsetHeight-8)+'px'}
$('dock').addEventListener('mouseover',tip);$('dock').addEventListener('mouseleave',()=>tp.style.display='none');
$('dock').addEventListener('click',()=>setTimeout(()=>{tp.style.display='none'},0));
})();
function log_(){}
function log(m){logs.push([m,day]);if(logs.length>5)logs.shift();$('lg').innerHTML=logs.map(l=>'<div>◆ '+l[0]+'</div>').join('')}
// Tall mountain interiors are impassable on foot; units must path around them (or sail / fly). Mining wears a peak down until it can be crossed.
const HIGH_PEAK=.62;
function high(i){return ter[i]===5&&topography[i]>=HIGH_PEAK&&siteQty[i]>=6}
const land=(x,y)=>y>=0&&y<H&&ter[(y|0)*W+(wrapXf(x)|0)]>=2,walk=(x,y)=>land(x,y)&&!high((y|0)*W+(wrapXf(x)|0));
function mkN(fs){const L=fs.map(([f,w])=>{const n=f+2;return{f,n,w,a:Array.from({length:n*n},R)}});return(x,y)=>{let v=0;L.forEach(l=>{const fx=x/W*l.f,fy=y/H*l.f,ix=fx|0,iy=fy|0;let a=fx-ix,b=fy-iy;a=a*a*(3-2*a);b=b*b*(3-2*b);const g=(p,q)=>l.a[(iy+q)*l.n+((ix+p)%l.f)],t=g(0,0)+(g(1,0)-g(0,0))*a,u=g(0,1)+(g(1,1)-g(0,1))*a;v+=(t+(u-t)*b)*l.w});return v}}

function drawNewOre(rr,X,Y,qty,ox,oy){
 const sz=Math.max(2,Math.min(5,Math.ceil(5*qty/8))),cx0=Math.round(X+T/2+ox-sz/2),cy0=Math.round(Y+T/2+oy-sz/2);
 if(rr===8){tcx.fillStyle='#0d0a0c';tcx.fillRect(cx0-1,cy0+1,sz+2,sz);tcx.fillStyle='#2a1f33';tcx.fillRect(cx0,cy0+1,sz,1);tcx.fillStyle='#5a3f7a';tcx.fillRect(cx0,cy0+1,1,1);tcx.fillStyle='#6b5a3a';tcx.fillRect(cx0+sz-1,cy0-2,1,4);tcx.fillRect(cx0+sz-2,cy0-3,3,1);return}
 const pal={5:['#14141a','#2d2d36','#6a6a78'],6:['#6b3418','#c26a2e','#4fb08a'],7:['#6d788c','#c9d3e3','#ffffff'],9:['#1c4a12','#4fc22e','#c8ff88']}[rr];
 tcx.fillStyle=pal[0];tcx.fillRect(cx0-1,cy0-1,sz+2,sz+2);tcx.fillStyle=pal[1];tcx.fillRect(cx0,cy0,sz,sz);tcx.fillStyle=pal[2];tcx.fillRect(cx0,cy0,1,1);if(sz>3)tcx.fillRect(cx0+sz-2,cy0+sz-2,1,1);
 if(rr===9){tcx.fillStyle='rgba(120,255,80,.35)';tcx.fillRect(cx0-2,cy0-2,sz+4,1);tcx.fillRect(cx0-2,cy0+sz+1,sz+4,1)}
}

// ===== v10 Step 2: WorldBox-style blocky dithered coasts & depth bands =====
function wbEdge(X,Y,x,y,t,L){
 const f=(a,b,w,h,c)=>{tcx.fillStyle=c;tcx.fillRect(X+a,Y+b,w,h)};
 const ck=(i,row)=>((X+i+Y+row)&1)===0;
 // draw an edge band on a given side: rows of solid / dithered / sparse pixels
 const band=(side,cols)=>{for(let row=0;row<cols.length;row++){const [mode,c]=cols[row];for(let i=0;i<T;i++){let on=mode===1||(mode===2&&ck(i,row))||(mode===3&&ck(i,row)&&((X+i)&3)===0);if(!on)continue;
   if(side===0)f(i,row,1,1,c);else if(side===1)f(i,T-1-row,1,1,c);else if(side===2)f(row,i,1,1,c);else f(T-1-row,i,1,1,c)}}};
 const nb=[L(x,y-1),L(x,y+1),L(x-1,y),L(x+1,y)];
 if(t===0){let near=0,mid=0;for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const v=L(x+dx,y+dy);if(v!==0){const d=Math.max(Math.abs(dx),Math.abs(dy));if(d<=2)near++;else mid++}}
  if(near){f(0,0,T,T,'#2f74c9');for(let yy=0;yy<T;yy+=2)for(let xx=(yy>>1&1);xx<T;xx+=2)f(xx,yy,1,1,'#3a82d6')}
  else if(mid){f(0,0,T,T,'#2c6cbf');for(let yy=1;yy<T;yy+=2)for(let xx=(yy>>1&1);xx<T;xx+=2)f(xx,yy,1,1,'#2864b6')}
  else{const hh=((x*31+y*17)&7);if(hh===0)f(1,2,2,1,'#245aa6');else if(hh===3)f(3,1,1,1,'#2f6fc2')}
 }else if(t===1){
  const land=nb.some(v=>v>=2);
  if(land){nb.forEach((v,si)=>{if(v>=2)band(si,[[1,'#e9f7ff'],[2,'#cdeeff'],[3,'#a8dcf8']])});
   // diagonal corners
   const dg=[[-1,-1,0,0],[1,-1,T-1,0],[-1,1,0,T-1],[1,1,T-1,T-1]];dg.forEach(d=>{if(L(x+d[0],y+d[1])>=2&&nb[0]<2&&nb[1]<2&&nb[2]<2&&nb[3]<2)f(d[2],d[3],1,1,'#e9f7ff')})}
  else{let ring=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(L(x+dx,y+dy)>=2)ring++;
   if(ring){f(0,0,T,T,'#63b3ee');for(let yy=0;yy<T;yy+=2)for(let xx=(yy>>1&1);xx<T;xx+=2)f(xx,yy,1,1,'#78c2f2')}
   else if(((x*7+y*13)&7)===1){f(1,1,3,1,'#8ccaf4');f(2,3,2,1,'#3f89d3')}}
 }else if(t===2){
  nb.forEach((v,si)=>{if(v<2)band(si,[[1,'#c3a763'],[2,'#d3b978'],[3,'#dcc487']])});
  if(((x*11+y*5)&7)===2)f(2,2,1,1,'#b99d5c');
 }else if(t===3){
  nb.forEach((v,si)=>{if(v===2)band(si,[[2,'#e3cb88'],[3,'#ead493']])});
 }
}
function dt(x,y){
 const i=y*W+x;if(x<0||y<0||x>=W||y>=H)return;
 const t=ter[i],hash=((x*73856093)^(y*19349663))>>>0,r=(hash%97)/97,X=x*T,Y=y*T;
 const mountainHeight=topography[i]||.5;
 const h2=(hash>>>3),px=(k)=>((hash>>>k)%T);
 const L=(x0,y0)=>y0>=0&&y0<H?ter[y0*W+wrapXf(x0)]:0;
 if(t===6){tcx.fillStyle=['#5a5c5f','#54565a','#606265','#4f5154'][(r*4)|0];tcx.fillRect(X,Y,T,T);tcx.fillStyle='#3b3d40';tcx.fillRect(X+px(3)%5,Y+px(7)%5,2,1);if(r>.5){tcx.fillRect(X+px(11)%4,Y+px(14)%5+1,1,2)}if(r>.7){tcx.fillStyle='#78797c';tcx.fillRect(X+px(5)%5,Y+px(9)%5,1,1)}}
 else if(t===0){const v=(r*5)|0;tcx.fillStyle=['#2b66b8','#2a62b1','#2d6abf','#2860ab','#2c68bb'][v%5];tcx.fillRect(X,Y,T,T);if(r>.82){tcx.fillStyle='#3677c9';tcx.fillRect(X+1+px(5)%3,Y+(px(9)%5),2,1)}}
 else if(t===1){tcx.fillStyle=['#4a9be4','#4696df','#4fa0e9','#4592dc'][(r*4)|0];tcx.fillRect(X,Y,T,T);
   // lighter shallows hugging the coast, like WorldBox
   if(L(x-1,y)>=2||L(x+1,y)>=2||L(x,y-1)>=2||L(x,y+1)>=2){tcx.fillStyle='#78c2f2';tcx.fillRect(X,Y,T,T);tcx.fillStyle='#9bd6f8';if(L(x,y-1)>=2)tcx.fillRect(X,Y,T,1);if(L(x,y+1)>=2)tcx.fillRect(X,Y+T-1,T,1);if(L(x-1,y)>=2)tcx.fillRect(X,Y,1,T);if(L(x+1,y)>=2)tcx.fillRect(X+T-1,Y,1,T)}
   else if(r>.7){tcx.fillStyle='#5aaeee';tcx.fillRect(X+px(4)%4,Y+px(8)%5,2,1)}}
 else if(t===2){tcx.fillStyle=['#e7d08f','#e3cb88','#ead493','#dfc782'][(r*4)|0];tcx.fillRect(X,Y,T,T);tcx.fillStyle='#d1b774';tcx.fillRect(X+px(3)%5,Y+px(7)%5,1,1);tcx.fillRect(X+px(11)%5,Y+px(14)%5,1,1);if(r>.55){tcx.fillStyle='#f3e2aa';tcx.fillRect(X+px(5)%5,Y+px(9)%5,1,1)}
   if(L(x-1,y)<2||L(x+1,y)<2||L(x,y+1)<2||L(x,y-1)<2){tcx.fillStyle='rgba(255,255,255,.14)';tcx.fillRect(X,Y,T,1)}}
 else if(t===5){tcx.fillStyle=mountainHeight>.64?'#74786f':'#6c7066';tcx.fillRect(X,Y,T,T);tcx.fillStyle='#5f6359';tcx.fillRect(X+px(3)%5,Y+px(8)%5,2,1);tcx.fillStyle='#8a8d80';tcx.fillRect(X+px(12)%5,Y+px(6)%5,1,1)}
 else{drawGround(X,Y,x,y,hash,r,biome[i])}
 wbEdge(X,Y,x,y,t,L);
 // Harvestable individual tree sprites replace the old non-harvestable forest floor.
 const qty=resourceQty[i]||0,rr=resources[i],objDX=(resourceOffsetX[i]||0)*T*.62,objDY=(resourceOffsetY[i]||0)*T*.42;
 if(showOres&&rr&&rr!==8&&qty>0&&(!isUnderground(i)||found[i])){if(isUnderground(i)){tcx.fillStyle='#e8d9a8';tcx.fillRect(X+T-2,Y,1,3);tcx.fillStyle='#d44b3f';tcx.fillRect(X+T-1,Y,1,1)}
   if(isUnderground(i)){/* discovered mountain ore: small marker only, drawn below, so the rock tile stays visible */}else if(rr===1){
     const v=treeVariant[i]||0,health=qty/7,sp=treeSpr(v,health<.5);
     tcx.drawImage(sp,Math.round(X+T/2+objDX-sp.width*.39),Math.round(Y+T+objDY-sp.height*.78+1),Math.round(sp.width*.78),Math.round(sp.height*.78));
   }else if(rr>=5){drawNewOre(rr,X,Y,qty,objDX,objDY)}else if(rr===4){
     const rows=Math.max(1,Math.ceil(qty/2));
     for(let k=0;k<rows;k++){const px=X+2+objDX+(k%3)*3,py=Y+T-2+objDY-Math.floor(k/3)*3;tcx.fillStyle='#39783b';tcx.fillRect(px,py-3,1,4);tcx.fillStyle='#e4c357';tcx.fillRect(px-1,py-3,2,1);if(qty>=4)tcx.fillRect(px+1,py-2,1,2)}
   }else{
     const cap=rr===2?7:5,sz=Math.max(2,Math.ceil((T-3)*qty/cap));
     const mountainOre=t===5&&rr===2;
     tcx.fillStyle=rr===2?(mountainOre?'#514840':'#515e62'):'#75502a';tcx.fillRect(X+T/2+objDX-sz/2,Y+T/2+objDY-sz/2,sz,sz);
     tcx.fillStyle=rr===2?(mountainOre?'#9b806c':'#becbd0'):'#f0c83b';tcx.fillRect(X+T/2+objDX-sz/2+1,Y+T/2+objDY-sz/2+1,Math.max(1,sz-2),Math.max(1,sz-2));
     if(qty>2){tcx.fillStyle=rr===2?(mountainOre?'#d3b897':'#eef4ed'):'#fff0a1';tcx.fillRect(X+T/2+objDX-1,Y+2+objDY,2,2)}
   }
 }
 // Mountain tiles are rocky foothills; larger connected ridgelines and sharp peaks are drawn in a separate layer.
 // Pixel-stepped rocky foothills blend mountain bases into grassland instead of a hard terrain boundary.
 if(t===3){
   let near=0;for(let yy=Math.max(0,y-2);yy<=Math.min(H-1,y+2);yy++)for(let xx=Math.max(0,x-2);xx<=Math.min(W-1,x+2);xx++)if(ter[yy*W+xx]===5)near++;
   if(near>0){const strength=Math.min(1,near/7);tcx.fillStyle=strength>.55?'#777d70':'#8b8a6b';if(hash%3!==0){tcx.fillRect(X+1,Y+T-3,Math.max(2,Math.round(T*strength*.65)),2);tcx.fillStyle='#626e62';tcx.fillRect(X+2,Y+T-4,Math.max(1,Math.round(T*strength*.3)),1)}if(hash%5===0){tcx.fillStyle='#a39a79';tcx.fillRect(X+T-4,Y+T-5,2,2)}}
 }
 if(t===5){
   const q=siteQty[i]||0;
   // Base rock texture stays mottled; the large ridge silhouettes are drawn separately above it.
   tcx.fillStyle=q>0?'#505b5b':'#68736d';tcx.fillRect(X+1,Y+T*.72,Math.max(2,T*.22),1);
   tcx.fillStyle='#79847f';tcx.fillRect(X+((hash>>>2)%7),Y+T*.68+((hash>>>5)%3),1,1);
   tcx.fillStyle='#3d4848';tcx.fillRect(X+((hash>>>8)%6)+2,Y+T*.79,1,1);
   if(q>0&&q<siteMaxQty[i]*.7){tcx.fillStyle='#a3977b';tcx.fillRect(X+((hash>>>12)%6)+1,Y+T*.73,1,1)}
 }
 if(showOres&&t===5&&rr&&rr!==8&&qty>0&&found[i]){
   const MK={2:['#d5e2de','#f4f6e5'],3:['#e9b936','#fff0a0'],5:['#2d2d36','#8a8a98'],6:['#c26a2e','#ffc88a'],7:['#c9d3e3','#ffffff'],9:['#4fc22e','#c8ff88']}[rr];
   if(MK){const mx=Math.round(X+T/2-2+objDX*.4),my=Math.round(Y+T/2-2+objDY*.4);
     tcx.fillStyle='rgba(30,30,24,.75)';tcx.fillRect(mx-1,my-1,6,5);
     tcx.fillStyle=MK[0];tcx.fillRect(mx,my,4,3);tcx.fillStyle=MK[1];tcx.fillRect(mx+1,my,2,1);
     if(rr===9){tcx.fillStyle='rgba(120,255,80,.4)';tcx.fillRect(mx-2,my+4,8,1)}}}
}
function buildMountainPeaks(){
 mountainPeaks=[];
 // Sample broad windows and pick one high mountain tile per window; overlapping facets form coherent massifs.
 for(let gy=6;gy<H-6;gy+=10)for(let gx=0;gx<W;gx+=14){
   // Jitter sample windows so summits don't line up in a grid across the range.
   const jx=(((gx*374761393+gy*668265263)>>>0)%9)-4,jy=(((gx*2246822519+gy*3266489917)>>>0)%7)-3,centerX=wrapXf(gx+jx),centerY=Math.max(4,Math.min(H-5,gy+jy));
   let best=-1,bestI=-1;
   for(let yy=Math.max(1,centerY-3);yy<=Math.min(H-2,centerY+3);yy++)for(let xxu=centerX-4;xxu<=centerX+4;xxu++){const xx=wrapXf(xxu);
     const i=yy*W+xx;if(ter[i]!==5)continue;
     let neighbours=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){if(!dx&&!dy)continue;if(ter[(yy+dy)*W+wrapXf(xx+dx)]===5)neighbours++}
     if(neighbours<6)continue;
     const score=topography[i]+(((i*2654435761)>>>0)%1000)*.0000008;
     if(score>best){best=score;bestI=i}
   }
   if(bestI<0)continue;
   const x=bestI%W,y=bestI/W|0,hash=((bestI*2246822519)>>>0);
   if(mountainPeaks.some(p=>hyW(dX(p.x,x+.5),p.y-(y+.5))<4.3))continue;
   mountainPeaks.push({x:x+.5,y:y+.5,i:bestI,h:1.25+(hash%12)/10,w:3.0+((hash>>>7)%26)/10,lean:(((hash>>>15)%7)-3)*.055,kind:(hash>>>20)%3});
 }
 mountainPeaks.sort((a,b)=>(a.y+a.h*.78)-(b.y+b.h*.78));
 mountainLinks=[];const linked=new Set();
 for(let i=0;i<mountainPeaks.length;i++){
   const a=mountainPeaks[i],near=[];
   for(let j=i+1;j<mountainPeaks.length;j++){
     const b=mountainPeaks[j],d=hyW(dX(a.x,b.x),a.y-b.y);if(d>15)continue;
     let land=0,samples=0;for(let k=0;k<=8;k++){const xx=wrapXf(Math.round(a.x+(dX(b.x,a.x))*k/8)),yy=Math.round(a.y+(b.y-a.y)*k/8);if(yy>=0&&yy<H){samples++;if(ter[yy*W+xx]===5)land++}}
     if(samples&&land/samples>=.62)near.push({j,d});
   }
   near.sort((u,v)=>u.d-v.d);
   for(const v of near.slice(0,1)){const key=i+','+v.j;if(!linked.has(key)){linked.add(key);mountainLinks.push([i,v.j])}}
 }
}
function drawMountainRanges(ctx=cx){
 // Broad linked ridges are painted first; individual summits then add sharp faces and snowcaps.
 for(const link of mountainLinks){
   const a=mountainPeaks[link[0]],b=mountainPeaks[link[1]],qa=siteQty[a.i]||0,qb=siteQty[b.i]||0;
   if((ter[a.i]!==5&&qa<=0)||(ter[b.i]!==5&&qb<=0))continue;
   const sa=qa>0?.38+.62*Math.sqrt(qa/(siteMaxQty[a.i]||1)):.28,sb=qb>0?.38+.62*Math.sqrt(qb/(siteMaxQty[b.i]||1)):.28;
   const ax=a.x,ay=a.y,ah=a.h*sa,bx=ax+dX(b.x,a.x),by=b.y,bh=b.h*sb;
   const saddleX=(ax+bx)/2,saddleY=(ay+by)/2-Math.min(ah,bh)*.12;
   ctx.fillStyle='#5b5e56';ctx.beginPath();ctx.moveTo(ax-a.w*sa*.43,ay+ah*.45);ctx.lineTo(ax,ay-ah*.18);ctx.lineTo(saddleX,saddleY);ctx.lineTo(bx,by-bh*.18);ctx.lineTo(bx+b.w*sb*.43,by+bh*.45);ctx.lineTo(bx,by+bh*.52);ctx.lineTo(ax,ay+ah*.52);ctx.closePath();ctx.fill();
   ctx.fillStyle='#7d7f73';ctx.beginPath();ctx.moveTo(ax-a.w*sa*.32,ay+ah*.50);ctx.lineTo(ax,ay-ah*.18);ctx.lineTo(saddleX,saddleY+.35);ctx.lineTo(bx,by-bh*.18);ctx.lineTo(bx-.10,by+bh*.22);ctx.lineTo(saddleX,by+bh*.45);ctx.lineTo(ax,ay+ah*.42);ctx.closePath();ctx.fill();
 }
 for(const p of mountainPeaks){
   const qty=siteQty[p.i]||0,max=siteMaxQty[p.i]||1;
   if(ter[p.i]!==5&&qty<=0)continue;
   const scale=qty>0?.38+.62*Math.sqrt(qty/max):.28;
   const x=p.x,y=p.y,w=p.w*scale,h=p.h*scale,lean=p.lean;
   const topY=Math.round((y-h*.76)*2)/2,baseY=Math.round((y+h*.58)*2)/2,left=Math.round((x-w*.60)*2)/2,right=Math.round((x+w*.60)*2)/2;
   ctx.fillStyle='rgba(28,28,22,.62)';ctx.beginPath();ctx.moveTo(left,baseY);ctx.lineTo(Math.round((x-w*.50)*2)/2,Math.round((y-h*.20)*2)/2);ctx.lineTo(Math.round((x-w*.16+lean*h)*2)/2,topY);ctx.lineTo(Math.round((x+w*.05)*2)/2,Math.round((y-h*.32)*2)/2);ctx.lineTo(Math.round((x+w*.36)*2)/2,Math.round((y-h*.05)*2)/2);ctx.lineTo(right,baseY);ctx.closePath();ctx.fill();
   // Main sun-facing facet and a deep blue-grey shadow face.
   ctx.fillStyle=p.kind===1?'#b3b2a1':'#a4a392';ctx.beginPath();ctx.moveTo(left+(.07*w),baseY);ctx.lineTo(x-w*.50,y-h*.20);ctx.lineTo(x-w*.16+lean*h,topY);ctx.lineTo(x+.02*w,y-h*.02);ctx.lineTo(x-w*.12,y+h*.34);ctx.lineTo(x-w*.05,y+h*.68);ctx.closePath();ctx.fill();
   ctx.fillStyle=p.kind===2?'#53554d':'#62645a';ctx.beginPath();ctx.moveTo(x-w*.16+lean*h,topY);ctx.lineTo(x+.02*w,y-h*.02);ctx.lineTo(x+w*.36,y-h*.05);ctx.lineTo(right,baseY);ctx.lineTo(x+w*.10,y+h*.68);ctx.lineTo(x-w*.12,y+h*.34);ctx.closePath();ctx.fill();
   // Rock strata and fractured side-ridges stop the range reading as a pile of identical stones.
   ctx.fillStyle='#c4c3b2';ctx.beginPath();ctx.moveTo(x-w*.50,y-h*.20);ctx.lineTo(x-w*.34,y-h*.17);ctx.lineTo(x-w*.12,y+h*.16);ctx.lineTo(x-w*.28,y+h*.08);ctx.closePath();ctx.fill();
   ctx.fillStyle='#6f7167';ctx.beginPath();ctx.moveTo(x+w*.08,y+h*.12);ctx.lineTo(x+w*.30,y+h*.02);ctx.lineTo(x+w*.45,y+h*.35);ctx.lineTo(x+w*.21,y+h*.25);ctx.closePath();ctx.fill();
   if(h>3.25){
     ctx.fillStyle='#dbe3da';ctx.beginPath();ctx.moveTo(x-w*.16+lean*h,topY);ctx.lineTo(x-w*.30+lean*h,topY+h*.24);ctx.lineTo(x-w*.12+lean*h,topY+h*.18);ctx.lineTo(x+.02*w,topY+h*.30);ctx.lineTo(x-w*.03,topY+h*.13);ctx.closePath();ctx.fill();
     ctx.fillStyle='#f0f0df';ctx.beginPath();ctx.moveTo(x-w*.16+lean*h,topY);ctx.lineTo(x-w*.22+lean*h,topY+h*.13);ctx.lineTo(x-w*.08+lean*h,topY+h*.10);ctx.closePath();ctx.fill();
   }
 }
}
function renderMountainLayer(){
 if(!mountainLayerDirty)return;
 if(mountainCanvas.width!==W||mountainCanvas.height!==H){mountainCanvas.width=W;mountainCanvas.height=H;}
 mctx.clearRect(0,0,W,H);mctx.imageSmoothingEnabled=false;for(const o of [-W,0,W]){mctx.save();mctx.translate(o,0);drawMountainRanges(mctx);mctx.restore()}mountainLayerDirty=false;
}
function createMineFor(n,tileIdx){
 const x=tileIdx%W+.5,y=(tileIdx/W|0)+.5;
 let m=mines.find(m=>hyW(dX(m.x,x),m.y-y)<5.5);
 if(!m){m={x,y,n:n.id,stage:1,progress:0,active:true,ore:'stone'};mines.push(m);log(n.name+' crews cut a mine entrance into the mountains.');fx.push({x,y,l:18,t:'work',kind:'stone'});}
 else if(m.n===n.id){m.progress++;if(m.progress>=5){m.progress=0;m.stage=Math.min(3,m.stage+1)}}
 return m;
}
function drawMineSprite(m,time){cx.save();cx.translate(m.x,m.y);cx.scale(.65,.65);cx.translate(-m.x,-m.y);drawMineRaw(m,time);cx.restore()}
function drawMineRaw(m,time){
 const x=m.x,y=m.y,stage=m.stage||1;
 cx.fillStyle='rgba(14,19,16,.42)';cx.fillRect(x-.82,y+.30,1.64,.17);
 // Rubble mound and dark tunnel mouth set into the mountain's lower face.
 cx.fillStyle='#58625f';cx.beginPath();cx.moveTo(x-.8,y+.25);cx.lineTo(x-.55,y-.12);cx.lineTo(x-.32,y-.24);cx.lineTo(x+.38,y-.24);cx.lineTo(x+.67,y+.14);cx.lineTo(x+.84,y+.25);cx.closePath();cx.fill();
 cx.fillStyle='#182220';cx.fillRect(x-.35,y-.17,.70,.51);cx.fillStyle='#2d3633';cx.fillRect(x-.25,y-.12,.50,.45);
 cx.fillStyle='#8a6841';cx.fillRect(x-.43,y-.24,.09,.64);cx.fillRect(x+.34,y-.24,.09,.64);cx.fillRect(x-.46,y-.26,.98,.09);
 cx.fillStyle='#c3a16a';cx.fillRect(x-.41,y-.24,.11,.07);cx.fillRect(x+.33,y-.24,.11,.07);
 if(stage>=2){cx.fillStyle='#9b774a';cx.fillRect(x-.58,y+.21,1.16,.06);cx.fillRect(x-.54,y+.29,1.08,.045);cx.fillStyle='#353c39';cx.fillRect(x-.30,y+.20,.60,.05);cx.fillStyle='#c2c9c0';cx.fillRect(x-.27,y+.21,.06,.04);cx.fillRect(x+.20,y+.21,.06,.04)}
 if(stage>=3){cx.fillStyle='#d6b85f';cx.fillRect(x-.61,y-.05,.10,.10);cx.fillStyle='#f7de8b';cx.fillRect(x-.58,y-.03,.04,.05);cx.fillStyle='#707c75';cx.fillRect(x+.51,y-.08,.10,.14)}
}
// Random biome patchwork: every new world scatters regions of all ten seed biomes (generic, meadow, forest, taiga, tundra, jungle, desert, savanna, swamp, autumn).
function assignRandomBiomes(seeds){
 const land=[];for(let i=0;i<W*H;i++)if(ter[i]===3)land.push(i);
 if(!land.length)return;
 const K=Math.max(10,Math.min(26,Math.round(land.length/2200))),minD=Math.sqrt(land.length/K)*.7,centers=[],deck=[];
 for(let tries=0;centers.length<K&&tries<K*80;tries++){const i=land[R()*land.length|0],x=i%W,y=i/W|0;if(centers.every(c=>hyW(dX(c.x,x),c.y-y)>=minD))centers.push({x,y,w:.75+R()*.7})}
 // Deal biomes from a shuffled deck so every biome appears before any repeats.
 for(const c of centers){if(!deck.length){for(let k=0;k<BIO.length;k++)deck.push(k);for(let k=deck.length-1;k>0;k--){const j=R()*(k+1)|0,t=deck[k];deck[k]=deck[j];deck[j]=t}}c.b=deck.pop()}
 const warp=mkN([[9,.6],[21,.4]]);
 for(const i of land){const x=i%W,y=i/W|0,wv=(warp(x,y)-.5)*14;let bd=1e9,bb=0;for(const c of centers){const d=hyW(dX(c.x,x),c.y-y)/c.w+wv;if(d<bd){bd=d;bb=c.b}}biome[i]=bb}
 // Dense biomes (forest, jungle, taiga, autumn, swamp) also get trees on open ground, not only on forest-noise patches.
 const seeded=new Set(seeds.map(q=>q.y*W+q.x));
 for(const i of land){const B=BIO[biome[i]];if(B.dens>.3&&!seeded.has(i)&&!resources[i]&&R()<B.dens*.55)seeds.push({x:i%W,y:(i/W)|0,c:Math.min(.95,B.dens),f:.5})}
}
function gen(){found.fill(0);mineTile.clear();biome.fill(0);
 const a=mkN([[5,.45],[10,.35],[20,.2]]),b=mkN([[8,.6],[16,.4]]),forestMap=mkN([[5,.38],[11,.36],[23,.26]]),clumpMap=mkN([[14,.5],[33,.5]]),treeSeeds=[],ridgeMap=mkN([[3,.25],[6,.25],[12,.25],[24,.25]]);
 trees=[];treeTile=new Map();treesDirty=true;deadTrees=0;roadGrid=null;resources.fill(0);resourceQty.fill(0);treeVariant.fill(0);resourceOffsetX.fill(0);resourceOffsetY.fill(0);siteQty.fill(0);siteMaxQty.fill(0);topography.fill(0);
 let treesPlaced=0;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const i=y*W+x,v=a(x,y)-.5*Math.pow(Math.abs(2*y/H-1),3),ridge=ridgeMap(x,y),forest=forestMap(x,y);
   topography[i]=v+Math.max(0,ridge-.52)*.42;
   // Mountains now form broad, continuous highland bands rather than isolated rocky dots.
   // The ridge field is intentionally low-frequency: its high areas become connected mountain chains.
   let raw=v<.4?0:v<.46?1:(v>.49&&ridge>.56)?5:v<.5?2:b(x,y)>.55?4:3;
   ter[i]=raw===4?3:raw;
   siteQty[i]=ter[i]===5?(12+(R()*13|0)):0;siteMaxQty[i]=siteQty[i];
   // A broad forest-density field creates dense groves, lighter edges, and scattered young trees at the margins.
   const wooded=raw===4||(raw===3&&forest>.47&&ridge<.78);
   const treeChance=raw===4?Math.min(.95,.62+forest*.36):wooded?Math.min(.72,Math.max(.28,(forest-.40)*1.7)):0;
   if(wooded&&ter[i]===3)treeSeeds.push({x,y,c:treeChance,f:forest});
   else if(ter[i]===3&&raw===3&&R()<.012)treeSeeds.push({x,y,c:1,f:forest,lone:true});
   else if(ter[i]===5&&R()<.035){resources[i]=2;resourceQty[i]=5+(R()*6|0)}
   else if(ter[i]===5&&R()<.012){resources[i]=3;resourceQty[i]=3+(R()*4|0)}
   else if(ter[i]===3&&R()<.006){resources[i]=4;resourceQty[i]=3+(R()*3|0)}else if(ter[i]===5&&R()<.035){resources[i]=5;resourceQty[i]=5+(R()*6|0)}else if(ter[i]===5&&R()<.032){resources[i]=6;resourceQty[i]=5+(R()*5|0)}else if(ter[i]===5&&R()<.03){resources[i]=7;resourceQty[i]=4+(R()*4|0)}else if(ter[i]===5&&R()<.02){resources[i]=9;resourceQty[i]=3+(R()*3|0)}
   if(resources[i]){resourceOffsetX[i]=(R()-.5)*.78;resourceOffsetY[i]=(R()-.5)*.58;}
 }
 assignRandomBiomes(treeSeeds);genTrees(treeSeeds,clumpMap);genOilLakes();buildMountainPeaks();mountainLayerDirty=true;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)dt(x,y);renderMountainLayer();
 P=[];Hs=[];N=[null];own.fill(0);tr=[];fx=[];GRV=[];roadCache=[];mines=[];workNodes=[];workNodesDay=-999;tradeCycleDay=-1;caravans=[];vehicles=[];planes=[];ships=[];bombs=[];active=0;day=0;pk='';resize();terr();rebuildWorkNodes();pnl(1)
}

function setWorldSize(width,height){
  W=Math.max(160,Math.min(800,Math.round(width/10)*10));H=Math.max(90,Math.min(450,Math.round(height/10)*10));
  T=W>=640?5:W>=480?6:7;GW=Math.ceil(W/G);GH=Math.ceil(H/G);
  tc.width=W*T;tc.height=H*T;oc.width=W;oc.height=H;oi=ox.createImageData(W,H);
  biome=new Uint8Array(W*H);ter=new Uint8Array(W*H);resources=new Uint8Array(W*H);resourceQty=new Uint8Array(W*H);treeVariant=new Uint8Array(W*H);resourceOffsetX=new Float32Array(W*H);resourceOffsetY=new Float32Array(W*H);siteQty=new Uint8Array(W*H);siteMaxQty=new Uint8Array(W*H);topography=new Float32Array(W*H);own=new Uint8Array(W*H);found=new Uint8Array(W*H);mineTile=new Map();mountainCanvas.width=W;mountainCanvas.height=H;mountainLayerDirty=true;
  cells=[];for(let i=0;i<GW*GH;i++)cells.push([]);
  gen();
}
function resize(){
 // The canvas can be measured before its layout has settled (for example, during
 // immediate file startup). Never leave the camera with a zero/NaN zoom.
 const host=$('st');
 const width=Math.max(1,Math.round(cv.clientWidth||host?.clientWidth||innerWidth||1));
 const height=Math.max(1,Math.round(cv.clientHeight||host?.clientHeight||innerHeight||1));
 if(cv.width!==width)cv.width=width;
 if(cv.height!==height)cv.height=height;
 // Start zoomed into a region of the larger world so tile art and sprites read as larger pixels.
 z=Math.max(.01,Math.min(width/W,height/H)*1.3);
 cam.x=-(width/z-W)/2;cam.y=-(height/z-H)/2;
}
function hsl(h){const l=.5,a=.35,f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1))))};return[f(0),f(8),f(4)]}
const NA=['Ar','Kor','Val','Mer','Thal','Zan','Bel','Dra','Ost','Ven'],NB=['ia','land','mark','gard','stan','heim','ora'];
const HOME_CAPACITY_BY_ERA=[4,4,4,4],FOUNDING_POPULATION_MIN=10,FOUNDING_HOUSING_CAPACITY=20,STARTER_HOME_COUNT=5,ADULT_AGE_DAYS=2000,MIN_LIFESPAN_DAYS=9000,MAX_LIFESPAN_DAYS=11000,GLOBAL_POPULATION_LIMIT=1400;
function homeCapacityPerHouse(n){const era=Math.max(0,Math.min(3,Math.floor(n&&Number.isFinite(n.era)?n.era:0)));return HOME_CAPACITY_BY_ERA[era]}
const HOME_BUILDING_TYPES=new Set(['Cottage','Manor','Worker Housing','Apartment','House','Dwelling']);
let nextPersonId=1,nextBuildingId=1;
function isHomeBuilding(h){return !!h&&HOME_BUILDING_TYPES.has(h.type)}
function housingCapacity(n){const perHome=homeCapacityPerHouse(n);return Hs.reduce((sum,h)=>sum+(h.n===n.id&&isHomeBuilding(h)&&h.stage>=2?perHome:0),0)}
function reservedHousingCapacity(n){const perHome=homeCapacityPerHouse(n);return Hs.reduce((sum,h)=>sum+(h.n===n.id&&isHomeBuilding(h)?perHome:0),0)}
let _occDay=-1,_occMap=null;
function occMap(){if(_occDay!==day||!_occMap){_occDay=day;_occMap=new Map();for(const q of P)if(q.hp>0&&q.homeId!=null)_occMap.set(q.homeId,(_occMap.get(q.homeId)||0)+1)}return _occMap}
function homeOccupancy(homeId,exclude=null){let c=occMap().get(homeId)||0;if(exclude&&exclude.hp>0&&exclude.homeId===homeId)c--;return c}
function findHomeWithSpace(n,preferredId=null,exclude=null){const cap=homeCapacityPerHouse(n),homes=Hs.filter(h=>h.n===n.id&&isHomeBuilding(h)&&h.stage>=2);if(preferredId!==null){const preferred=homes.find(h=>h.id===preferredId);if(preferred&&homeOccupancy(preferred.id,exclude)<cap)return preferred;}return homes.find(h=>homeOccupancy(h.id,exclude)<cap)||null}
function assignHome(p,n,preferredId=null){const h=findHomeWithSpace(n,preferredId,p);if(!h)return false;const m=occMap();if(p.hp>0){if(p.homeId!=null&&p.homeId!==h.id)m.set(p.homeId,Math.max(0,(m.get(p.homeId)||0)-1));if(p.homeId!==h.id)m.set(h.id,(m.get(h.id)||0)+1)}p.homeId=h.id;return true}
function enforceHousing(n){
 const cap=homeCapacityPerHouse(n),people=P.filter(p=>p.hp>0&&p.n===n.id),homes=Hs.filter(h=>h.n===n.id&&isHomeBuilding(h)&&h.stage>=2),valid=new Set(homes.map(h=>h.id)),occupancy=new Map(homes.map(h=>[h.id,0]));
 const hById=new Map(homes.map(h=>[h.id,h])),pending=[];for(const p of people){const hh=hById.get(p.homeId);if(valid.has(p.homeId)&&(occupancy.get(p.homeId)||0)<cap&&(!hh||sameLand(p.x,p.y,hh.x,hh.y)))occupancy.set(p.homeId,(occupancy.get(p.homeId)||0)+1);else{p.homeId=null;pending.push(p);}}
 for(const p of pending){let h=null,hd=1e9;for(const q of homes){if((occupancy.get(q.id)||0)>=cap)continue;const dd=hyW(dX(q.x,p.x),q.y-p.y)+(sameLand(q.x,q.y,p.x,p.y)?0:500);if(dd<hd){hd=dd;h=q}}if(h){p.homeId=h.id;occupancy.set(h.id,(occupancy.get(h.id)||0)+1);}else{p.n=0;p.s=0;p.job=null;p.jobTarget=null;p.homeId=null;}}
 const housed=people.filter(p=>p.n===n.id);n.pop=housed.length;n.sol=housed.filter(p=>p.s).length;n.civ=housed.filter(p=>!p.s);n.adults=housed.filter(p=>p.ageDays>=ADULT_AGE_DAYS);n.housingCapacity=homes.length*cap;n.housingUsed=housed.length;n.homeless=people.length-housed.length;
}
function tryBirth(n){
 if(day<(n.nextBirthDay||0)||P.length>=GLOBAL_POPULATION_LIMIT)return false;
 const residents=P.filter(p=>p.hp>0&&p.n===n.id),capacity=housingCapacity(n);
 if(residents.length>=capacity||n.stock.food<Math.max(8,residents.length*.08)||n.foodShortage>12)return false;
 const adults=residents.filter(p=>!p.s&&p.ageDays>=ADULT_AGE_DAYS&&!hasTr(p,'infertile'));
 const mothers=adults.filter(p=>p.sex==='female'&&day>=(p.nextChildDay||0));
 for(let attempt=0;attempt<Math.min(8,mothers.length);attempt++){
   const mother=mothers[Math.floor(R()*mothers.length)];
   const fathers=adults.filter(p=>p.sex==='male'&&p.id!==mother.id&&day>=(p.nextChildDay||0)&&hyW(dX(p.x,mother.x),p.y-mother.y)<18&&p.motherId!==mother.id&&p.fatherId!==mother.id&&!(p.motherId&&p.motherId===mother.motherId)&&!(p.fatherId&&p.fatherId===mother.fatherId));
   if(!fathers.length)continue;
   fathers.sort((a,b)=>(Number(b.homeId===mother.homeId)-Number(a.homeId===mother.homeId))+hyW(dX(a.x,mother.x),a.y-mother.y)-hyW(dX(b.x,mother.x),b.y-mother.y));
   const father=fathers[0],home=findHomeWithSpace(n,mother.homeId);if(!home)continue;
   const child=mkP(home.x+(R()-.5)*.35,home.y+.45+(R()-.5)*.35,n.id);
   child.ageDays=0;child.lifeExpectancy=MIN_LIFESPAN_DAYS+Math.floor(R()*(MAX_LIFESPAN_DAYS-MIN_LIFESPAN_DAYS+1));child.sex=R()<.5?'female':'male';inheritTraits(child,mother,father);child.motherId=mother.id;child.fatherId=father.id;child.parentNames={mother:mother.name||'Unknown',father:father.name||'Unknown'};child.homeId=home.id;child.profession='child';child.job=null;child.jobTarget=null;child.nextChildDay=0;child.birthDay=day;child.name='';child.isMoving=false;
   P.push(child);mother.nextChildDay=day+Math.round((420+Math.floor(R()*200))*traitMul(mother,'cool'));father.nextChildDay=day+Math.round((300+Math.floor(R()*150))*traitMul(father,'cool'));n.nextBirthDay=day+55+Math.floor(R()*55);n.pop++;n.civ.push(child);n.housingUsed=n.pop;
   log((mother.name||'A mother')+' and '+(father.name||'a father')+' welcomed a child in '+(home.townName||n.name)+'.');return true;
 }
 return false;
}
function findFoundingHomeSites(cx,cy,count=STARTER_HOME_COUNT){
 const sites=[],golden=2.399963229728653;
 for(let attempt=0;attempt<(window.WB_MODE==='survival'?900:420)&&sites.length<count;attempt++){
   const angle=attempt*golden+(R()-.5)*.22,ring=3.2+((attempt*0.61803398875)%1)*(window.WB_MODE==='survival'?8.2:4.8);
   const x=cx+Math.cos(angle)*ring,y=cy+Math.sin(angle)*ring;
   if(window.WB_MODE==='survival'&&!sameLand(cx,cy,x,y))continue;
   if(!walk(x,y)||y<2||y>=H-2)continue;
   if(Hs.some(h=>hyW(dX(h.x,x),h.y-y)<2.5))continue;
   if(sites.some(q=>hyW(dX(q.x,x),q.y-y)<2.7))continue;
   sites.push({x:wrapXf(x),y});
 }
 return sites.length===count?sites:null;
}
function newNation(){const id=N.length,c=hsl((id*67+R()*30)%360),style=(id-1)%CULTURES.length;const n={id,name:NA[R()*10|0]+NB[R()*7|0],rgb:c,css:`rgb(${c})`,era:0,res:0,pop:0,sol:0,civ:[],hs:[],en:new Set(),draft:.35,rally:null,intelligence:1,tech:0,techs:[],unlocked:new Set(),ageProgress:0,style,culture:CULTURES[style],stock:{food:18,wood:12,stone:8,iron:2,gold:4,coal:0,copper:0,silver:0,oil:0,uranium:0,ammo:0},relations:{},memories:{},cityCenter:null,districts:[],tradeIncome:0,foodShortage:0,warWeariness:0,nextBuildAttempt:0,nextDistrictCheck:0,nextBirthDay:day+200+Math.floor(R()*160),housingCapacity:0,housingUsed:0,adults:[],_jobCounts:Object.create(null),_buildersByBuilding:new Map(),_landmarkBonus:1,_techFlags:Object.create(null)};N.push(n);if(!active)active=id;return n}
function landmarkFor(n,era=n.era){return CULTURE_LANDMARKS[n&&n.style||0]?.[Math.max(0,Math.min(3,era))]||'Civic Landmark'}
function mkP(x,y,n){x=wrapXf(x);const skins=['#f0c99a','#dba779','#bd8059','#f4d4a6','#996344'],hairs=['#4a3024','#29241e','#8c5a32','#b5a36a','#e0d0a1','#5b342a'],clothes=['#b75d48','#477b9b','#a88a4f','#6f8c53','#8b6b9b','#c5c4ad','#4d6260','#d19b62','#8b4c65'];const initialAge=ADULT_AGE_DAYS+Math.floor(R()*130);const p={id:nextPersonId++,x,y,n,s:0,u:0,mh:8,hp:8,cd:0,wt:0,bt:30+R()*60,sc:0,tg:null,tx:x,ty:y,ox:R()*6-3,oy:R()*6-3,ageDays:initialAge,lifeExpectancy:MIN_LIFESPAN_DAYS+Math.floor(R()*(MAX_LIFESPAN_DAYS-MIN_LIFESPAN_DAYS+1)),sex:R()<.5?'female':'male',motherId:null,fatherId:null,homeId:null,nextChildDay:0,birthDay:n?day:0,skin:skins[R()*skins.length|0],hair:hairs[R()*hairs.length|0],clothes:clothes[R()*clothes.length|0],look:R()*7|0,build:R()*3|0,walkSeed:R()*6.28,idSeed:R()*100000,name:'',profession:['farmer','miner','merchant','builder','villager'][R()*5|0],isMoving:false,isWorking:false,facing:R()<.5?-1:1,job:null,jobTarget:null,jobUntil:0,workTime:0,carry:{kind:null,amount:0},workerTool:0};rollBornTraits(p);return p}
function soldier(p,u){p.s=1;p.u=u;const n=N[p.n],cult=n&&n.culture;p.unitType=cult?cult.unit:'Soldier';p.profession='soldier';p.mh=ST[n?n.era:0].hp*(u==1?2.5:1)*(cult?cult.defense:1)*(n&&hasTech(n,'smithing')?1.12:1)*traitMul(p,'hp')*(n&&window.WB_UPM?WB_UPM(n,u?'elite':'soldier','hp'):1);p.hp=p.mh;p.tg=null;p.job=null;p.jobTarget=null;p.carry={kind:null,amount:0}}
function unsold(p){p.s=0;p.u=0;p.mh=8;p.hp=Math.min(p.hp,8)}
function build(x,y,n,type,connectTo=null){type=type|| (n.cityCenter?'Cottage':'Town Hall');const center=type==='Town Hall'||type==='City Center',district=type==='District Hall';const fort=hasTech(n,'fortification')?1.2:1;const h={id:nextBuildingId++,h:1,stage:0,progress:0,x:(wrapXf(x)|0)+.5,y:(y|0)+.5,n:n.id,hp:(40+n.era*40)*2.4*fort,maxhp:(40+n.era*40)*2.4*fort,bt:0,type:center?'City Center':type,kind:center?'center':district?'district':type.toLowerCase().replace(/[^a-z]/g,''),level:1,roadTo:district?connectTo:null,settlementId:null,eraBuilt:n.era,stockpile:center?n.stock:{food:0,wood:0,stone:0,iron:0,gold:0}};if(center||district)h.townName=townName(n);Hs.push(h);clearTreesNear(h.x,h.y,type==='Airport'?2:1.05);if(type===landmarkFor(n))n._landmarkBonus=1.15;if(center){n.cityCenter=h;n.districts=n.districts||[];if(!n.districts.includes(h))n.districts.unshift(h)}if(district){n.districts=n.districts||[];n.districts.push(h)}const anchor=connectTo||nearestSettlement(n,{x:h.x,y:h.y});h.settlementId=anchor?anchor.settlementId||anchor.id:h.id;fx.push({x:x,y:y,l:8,t:'s'});return h}
function lineIsLand(x1,y1,x2,y2,nid,loose){const d=hyW(dX(x2,x1),y2-y1),steps=Math.max(2,Math.ceil(d*2));for(let j=0;j<=steps;j++){const t=j/steps,x=x1+dX(x2,x1)*t,y=y1+(y2-y1)*t,ix=wrapXf(x)|0,iy=y|0;if(!(loose?land(x,y):walk(x,y)))return false;const owner=own[iy*W+ix];if(owner&&owner!==nid)return false;}return true}
function buildingCost(type,n,costs){if(costs[type])return costs[type];const e=n.era,style=n.style;const base=[{wood:7,stone:4,gold:1},{wood:8,stone:7,iron:2},{wood:10,stone:8,iron:5,gold:3},{wood:12,stone:10,iron:8,gold:7}][e]||{wood:8,stone:6};const out={...base};if(style===0){out.wood=Math.max(4,(out.wood||0)-2);out.food=2}else if(style===1){out.stone=(out.stone||0)+3;out.wood=Math.max(3,(out.wood||0)-1)}else if(style===2){out.gold=(out.gold||0)+2;out.wood=Math.max(3,(out.wood||0)-1)}else{out.gold=(out.gold||0)+1;out.iron=(out.iron||0)+1}return out}
function hasTech(n,id){return n.unlocked&&n.unlocked.has(id)}
function techAvailable(n,t){return t.age<=n.era&& !hasTech(n,t.id)&&t.req.every(id=>hasTech(n,id))}
function research(n,id,free=false){const t=TECH_TREE.find(x=>x.id===id);if(!t||!techAvailable(n,t))return false;const cost=8+t.age*6;if(!techCostOk(n,t))return false;if(!free&&n.stock.gold<cost)return false;if(!free)n.stock.gold-=cost;for(const [k,v] of Object.entries(t.cost||{}))n.stock[k]-=v;n.unlocked.add(id);n.tech++;n.techs.push(t.name);if(id==='fortification')Hs.filter(h=>h.n===n.id).forEach(h=>{h.hp*=1.28;h.maxhp*=1.28});if(id==='smithing')P.filter(p=>p.n===n.id&&p.s).forEach(p=>{p.mh*=1.18;p.hp=Math.min(p.mh,p.hp*1.18)});if(id==='medicine')n.foodShortage=Math.max(0,n.foodShortage-8);if(id==='trade'||id==='navigation'){for(const other of N.filter(q=>q&&q.id!==n.id&&n.relations[q.id]==='trade')){memoryOf(n,other.id).trust=Math.min(10,memoryOf(n,other.id).trust+1);memoryOf(other,n.id).trust=Math.min(10,memoryOf(other,n.id).trust+1)}}log(n.name+' researched '+t.name+'. '+t.desc+'.');return true}
function memoryOf(n,id){if(!n.memories)n.memories={};if(!n.memories[id])n.memories[id]={wars:0,hostility:0,trust:0,lastWar:0,lastEvent:'',lastDay:0,traded:0};return n.memories[id]}
function setRelation(a,b,relation){const A=N[a],B=N[b];if(!A||!B||a===b)return;if(relation==='rival'){setWar(a,b,true);return}const old=A.relations[b]||'neutral';if(A.en.has(b))setWar(a,b,false,false);A.relations[b]=relation;B.relations[a]=relation;const ma=memoryOf(A,b),mb=memoryOf(B,a);ma.lastEvent=mb.lastEvent='diplomacy: '+relation;ma.lastDay=mb.lastDay=day;if(relation==='alliance'){ma.trust+=2;mb.trust+=2}if(relation==='trade'){ma.trust+=1;mb.trust+=1}if(old==='alliance'&&relation!=='alliance'){ma.hostility+=1;mb.hostility+=1;ma.lastEvent=mb.lastEvent='alliance broken'}if(relation==='alliance'||relation==='trade'||relation==='neutral'){A.en.delete(b);B.en.delete(a)}log(A.name+' and '+B.name+': '+relation+'.');pnl(1)}
function power(n){return n.pop+n.hs.length*3+n.era*12+n.tech*3+n.sol*2}
function setWar(a,b,on,chain=true){if(!N[a]||!N[b]||a==b)return;const A=N[a],B=N[b],was=A.en.has(b);if(on){A.en.add(b);B.en.add(a);A.relations[b]=B.relations[a]='rival';if(!was){A.warWeariness=Math.max(0,A.warWeariness||0);B.warWeariness=Math.max(0,B.warWeariness||0);const ma=memoryOf(A,b),mb=memoryOf(B,a);ma.wars++;mb.wars++;ma.hostility+=2;mb.hostility+=2;ma.lastWar=mb.lastWar=day;ma.lastEvent=mb.lastEvent='war declared';ma.lastDay=mb.lastDay=day;log('War: '+A.name+' vs '+B.name+'!')}if(chain){for(const ally of N.filter(q=>q&&q.id!==a&&q.id!==b&&A.relations[q.id]==='alliance'&&!q.en.has(b)&&q.relations[b]!=='alliance'))setWar(ally.id,b,true,false);for(const ally of N.filter(q=>q&&q.id!==a&&q.id!==b&&B.relations[q.id]==='alliance'&&!q.en.has(a)&&q.relations[a]!=='alliance'))setWar(ally.id,a,true,false)}}else{A.en.delete(b);B.en.delete(a);A.warWeariness=Math.max(0,(A.warWeariness||0)-1);B.warWeariness=Math.max(0,(B.warWeariness||0)-1);if(A.relations[b]==='rival')A.relations[b]=B.relations[a]='neutral';const ma=memoryOf(A,b),mb=memoryOf(B,a);ma.lastEvent=mb.lastEvent='peace declared';ma.lastDay=mb.lastDay=day;ma.hostility=Math.max(0,ma.hostility-.5);mb.hostility=Math.max(0,mb.hostility-.5);log('Peace: '+A.name+' and '+B.name+'; past conflicts are remembered.')}pnl(1)}
function find(p,n){const gx=p.x/G|0,gy=p.y/G|0;let bp=null,bd=1e9,bh=null,hd=1e9;
for(let j=gy-2;j<=gy+2;j++)for(let i0=gx-2;i0<=gx+2;i0++){if(j<0||j>=GH)continue;const i=i0<0?i0+GW:i0>=GW?i0-GW:i0;for(const e of cells[j*GW+i]){if(e.n==p.n||e.aboard||!n.en.has(e.n))continue;const d=(dX(e.x,p.x))**2+(e.y-p.y)**2;if(e.h){if(d<hd){hd=d;bh=e}}else if(d<bd){bd=d;bp=e}}}return bp||bh}
let bldBuckets=new Map();
// Buildings are solid: people steer around the footprint like they do around mountains (unless it is their destination).
function bldRebuild(){const m=new Map();for(const h of Hs){if(!(h.hp>0)||h.ruin||h.stage<1)continue;const n=N[h.n];if(!n)continue;const s=bSprite(n,h.type||'Cottage',n.era,h.id|0),sc=s.sc||.135,w=Math.max(.7,s.width*sc*K_B*.78),dep=Math.min(1.1,.42+w*.2),yb=h.y+(h.type==='Airport'?-1.15:0)+.5,r={x0:h.x-w/2,x1:h.x+w/2,cxm:h.x,hwd:w/2,y0:yb-dep,y1:yb,h};
  for(let ty=Math.floor(r.y0-.5);ty<=Math.floor(r.y1+.5);ty++)for(let tx=Math.floor(r.x0-.5);tx<=Math.floor(r.x1+.5);tx++){const k=ty*W+wrapXf(tx);let a=m.get(k);if(!a)m.set(k,a=[]);a.push(r)}}
 if(typeof MXB!=='undefined')for(const q of MXB){const c=mxSprC(q.t,0),u=MXS.u[q.t]||.09,w=Math.max(.6,c.width*u*.8),yb=q.y+.4,r={x0:q.x-w/2,x1:q.x+w/2,cxm:q.x,hwd:w/2,y0:yb-.4,y1:yb,h:{hp:1,ruin:false,mx:q}};for(let ty=Math.floor(r.y0-.5);ty<=Math.floor(r.y1+.5);ty++)for(let tx=Math.floor(r.x0-.5);tx<=Math.floor(r.x1+.5);tx++){const k=ty*W+wrapXf(tx);let a=m.get(k);if(!a)m.set(k,a=[]);a.push(r)}}
 bldBuckets=m}
function bldHit(x,y,pad=0){x=wrapXf(x);const a=bldBuckets.get((y|0)*W+(x|0));if(a)for(const r of a)if(r.h.hp>0&&!r.h.ruin&&Math.abs(dX(x,r.cxm))<=r.hwd+pad&&y>=r.y0-pad&&y<=r.y1+pad)return r;return null}
function bldFree(x,y,tB){const r=bldHit(x,y);return !r||(tB&&r.h===tB.h&&y>r.y1-.4)}
function go(p,tx,ty,v){
 const ox=p.x,oy=p.y,dx=dX(tx,p.x),dy=ty-p.y,d=hyW(dx,dy)||1,m=ter[(p.y|0)*W+(p.x|0)]===5?.45:1,step=v*m*traitMul(p,'spd'),base=Math.atan2(dy,dx);
 // A unit already standing inside a peak may step out; otherwise tall mountains block movement and the unit steers around them.
 const ok0=((p.x>=0&&p.y>=0&&p.x<W&&p.y<H&&high((p.y|0)*W+(p.x|0)))||(p.jobTarget&&p.jobTarget.mine&&MINER_JOBS.includes(p.job)))?land:walk,inB=bldHit(p.x,p.y),tB=bldHit(tx,ty,.45),ok=(x,y)=>ok0(x,y)&&(inB||bldFree(x,y,tB)),side=p.side||1;let moved=false;
 for(const off of [0,.6,-.6,1.2,-1.2,1.9,-1.9,2.6,-2.6]){const a=base+off*side,nx=p.x+Math.cos(a)*step,ny=p.y+Math.sin(a)*step;if(ok(nx,ny)){p.x=wrapXf(nx);p.y=ny;moved=true;if(off)p.side=off*side>0?1:-1;break}}
 if(!moved)p.wt=0;
 p.isMoving=hyW(dX(p.x,ox),p.y-oy)>.001;if(p.isMoving&&Math.abs(dx)>.01)p.facing=dx>=0?1:-1;
}
function rebuildWorkNodes(){
 workNodes=[];workNodesByKind={wood:[],iron:[],gold:[],farm:[],stone:[],coal:[],copper:[],silver:[],oil:[],uranium:[]};workGrid=Array.from({length:GW*GH},()=>[]);
 const add=q=>{workNodes.push(q);workNodesByKind[q.kind].push(q);const gx=Math.max(0,Math.min(GW-1,(q.x/G)|0)),gy=Math.max(0,Math.min(GH-1,(q.y/G)|0));workGrid[gy*GW+gx].push(q)};
 for(let y=1;y<H-1;y++)for(let x=0;x<W;x++){
   const i=y*W+x,r=resources[i],terrain=ter[i],ox=(resourceOffsetX[i]||0)*.58,oy=(resourceOffsetY[i]||0)*.42;
   const q={x:x+.5+ox,y:y+.5+oy,tileIdx:i,resource:true};
   if(isUnderground(i)){const mh=mineTile.get(i);if(mh&&mh.stage>=3&&Hs.includes(mh)&&resourceQty[i]>0)add({...q,x:mh.x+(((i*7)%5)-2)*.08,y:mh.y+.42,kind:KIND_BY_ID[r],mine:mh})}
   else if(r===2&&resourceQty[i]>0)add({...q,kind:'iron'});
   else if(r===3&&resourceQty[i]>0)add({...q,kind:'gold'});
   else if(r===4&&resourceQty[i]>0)add({...q,kind:'farm'});else if(r>=5&&resourceQty[i]>0)add({...q,kind:KIND_BY_ID[r]});
   else if(terrain===5&&siteQty[i]>0)add({kind:'stone',x:x+.5+ox,y:y+.5+oy,resource:false,baseSite:true,tileIdx:i});
 }
 for(const t of trees)if(!t.dead)add({x:t.x,y:t.y+.14,resource:true,kind:'wood',tree:t});
 workNodesDay=day;
}
function nearestSettlement(n,p){
 const anchors=(n.districts&&n.districts.length?n.districts:[]).filter(a=>a&&Hs.includes(a));
 if(!anchors.length&&n.cityCenter)anchors.push(n.cityCenter);
 const sl=anchors.filter(a=>sameLand(a.x,a.y,p.x,p.y)),use=sl.length?sl:anchors;let best=null,bd=1e9;for(const a of use){const d=(dX(a.x,p.x))**2+(a.y-p.y)**2;if(d<bd){bd=d;best=a}}
 return best||n.cityCenter||n.hs[0]||null;
}
function workTarget(n,p,job){
 const a=nearestSettlement(n,p);if(!a)return null;
 const candidates=[];const push=q=>{if(!q||!land(q.x,q.y)||(q.tree&&q.tree.dead))return;if(q.mine&&q.mine.n!==n.id)return;const ad=(dX(q.x,a.x))**2+(q.y-a.y)**2;if(ad>361)return;const dx=dX(q.x,p.x),dy=q.y-p.y;candidates.push({q,score:dx*dx+dy*dy+ad*.025})};
 // Farms near the current settlement are searched separately; resource nodes use a spatial grid.
 if(job==='farm'){
   for(const h of n.hs){if(/Farm/.test(h.type)&&h.stage>=1&&Math.abs(dX(h.x,a.x))<14&&Math.abs(h.y-a.y)<14)push({kind:'farm',x:h.x,y:h.y,building:h})}
 }
 const radius=3, gx=(a.x/G)|0,gy=(a.y/G)|0;
 for(let yy=Math.max(0,gy-radius);yy<=Math.min(GH-1,gy+radius);yy++)for(let xu=gx-radius;xu<=gx+radius;xu++){const xx=xu<0?xu+GW:xu>=GW?xu-GW:xu;
   const bucket=workGrid[yy*GW+xx];for(const q of bucket){if(q.kind===job)push(q);else if(job==='iron'&&q.kind==='stone')push({...q,kind:'iron',fallback:true});else if(job==='gold'&&q.kind==='stone'&&((q.tileIdx%5)===0))push({...q,kind:'gold',fallback:true})}
 }
 if(!candidates.length&&job==='farm'){
   for(const [dx,dy] of [[-2,1],[2,2],[1,-2],[-3,-1],[3,-2]]){const x=a.x+dx,y=a.y+dy;if(walk(x,y))push({kind:'farm',x,y,forage:true})}
 }
 if(!candidates.length&&(job==='iron'||job==='gold')){const fallback=workTarget(n,p,'stone');return fallback?{...fallback,kind:job,fallback:true}:null;}
 candidates.sort((u,v)=>u.score-v.score);
 // Checking terrain lines is costly; only test the best few local destinations.
 for(let i=0;i<Math.min(5,candidates.length);i++){const q=candidates[i].q;if(!lineIsLand(a.x,a.y,q.x,q.y,n.id,MINER_JOBS.includes(job)))continue;
   // Give each worker a small personal approach point around a shared tree, mine, or farm.
   const angle=(p.walkSeed||0)+(p.idSeed||0)*.31,spread=q.building?.type?0.32:0.22;
   return {...q,x:q.x+Math.cos(angle)*spread,y:q.y+Math.sin(angle)*spread};
 }
 return candidates.length?{...candidates[0].q,x:candidates[0].q.x+Math.cos(p.walkSeed||0)*.25,y:candidates[0].q.y+Math.sin(p.walkSeed||0)*.25}:null;
}
function changeWorkerJob(p,n,next,targetBuilding=null){const counts=n&&n._jobCounts,old=p.job,builders=n&&n._buildersByBuilding;if(old==='build'&&p.jobTarget?.building&&builders){const h=p.jobTarget.building;builders.set(h,Math.max(0,(builders.get(h)||0)-1));}if(counts&&old!==next){if(old)counts[old]=Math.max(0,(counts[old]||0)-1);if(next)counts[next]=(counts[next]||0)+1;}p.job=next;if(next==='build'&&targetBuilding&&builders)builders.set(targetBuilding,(builders.get(targetBuilding)||0)+1);}
function chooseWorkerJob(p,n){
 const total=Math.max(1,(n.adults||n.civ).length),foodTarget=Math.max(18,n.pop*.75),woodTarget=24,stoneTarget=18,ironTarget=10,goldTarget=12;
 const needs=[['farm',(foodTarget-n.stock.food)/foodTarget],['wood',(woodTarget-n.stock.wood)/woodTarget],['stone',(stoneTarget-n.stock.stone)/stoneTarget],['iron',(ironTarget-n.stock.iron)/ironTarget],['gold',(goldTarget-n.stock.gold)/goldTarget],...newNeeds(n)];
 needs.sort((a,b)=>b[1]-a[1]);
 const counts=n._jobCounts||(n._jobCounts=Object.create(null)),old=p.job;
 // A small dedicated builder crew visibly travels to unfinished buildings and speeds staged construction.
 const builders=n._buildersByBuilding||(n._buildersByBuilding=new Map()),buildCap=Math.max(1,Math.ceil(total*.10)),buildAssigned=(counts.build||0)-(old==='build'?1:0);
 if(buildAssigned<buildCap){let target=null,bd=1e9;for(const h of n.hs){if(h.stage>=3||!Hs.includes(h)||!sameLand(h.x,h.y,p.x,p.y))continue;let atSite=builders.get(h)||0;if(old==='build'&&p.jobTarget?.building===h)atSite--;if(atSite>=3)continue;const d=(dX(h.x,p.x))**2+(h.y-p.y)**2;if(d<bd){bd=d;target=h;}}if(target){changeWorkerJob(p,n,'build',target);p.profession='builder';p.jobTarget={x:target.x,y:target.y,building:target};p.jobUntil=day+90;p.workTime=0;return true;}}
 for(const [job,score] of needs){if(score<-.15)continue;const caps={farm:Math.max(2,Math.ceil(total*(n.stock.food<foodTarget*.45?.62:.44))),wood:Math.max(1,Math.ceil(total*.26)),stone:Math.max(1,Math.ceil(total*.2)),iron:Math.max(1,Math.ceil(total*.18)),gold:Math.max(1,Math.ceil(total*.12)),coal:Math.max(1,Math.ceil(total*.09)),copper:Math.max(1,Math.ceil(total*.08)),silver:Math.max(1,Math.ceil(total*.06)),oil:Math.max(1,Math.ceil(total*.08)),uranium:2};const assigned=(counts[job]||0)-(old===job?1:0);if(assigned>=caps[job])continue;const target=workTarget(n,p,job);if(target){if(old!==job){if(old)counts[old]=Math.max(0,(counts[old]||0)-1);if(old==='build'&&p.jobTarget?.building){const h=p.jobTarget.building;const bm=n._buildersByBuilding; if(bm)bm.set(h,Math.max(0,(bm.get(h)||0)-1));}counts[job]=(counts[job]||0)+1;}p.job=job;p.profession=job==='farm'?'farmer':job==='wood'?'woodcutter':job==='deliver'?'merchant':MINER_JOBS.includes(job)?'miner':p.profession;p.jobTarget=target;p.jobUntil=day+85+R()*55;p.workTime=0;p.workerTool=job==='wood'?1:job==='iron'||job==='stone'||job==='gold'?2:3;return true}}
 if(old!=='idle'){if(old)counts[old]=Math.max(0,(counts[old]||0)-1);if(old==='build'&&p.jobTarget?.building){const h=p.jobTarget.building;const bm=n._buildersByBuilding;if(bm)bm.set(h,Math.max(0,(bm.get(h)||0)-1));}counts.idle=(counts.idle||0)+1;}p.job='idle';p.jobTarget=null;p.jobUntil=day+25+R()*25;return false;
}
function deliverWorkerCargo(p,n){
 const home=nearestSettlement(n,p);if(!home){if(p.job&&n._jobCounts)n._jobCounts[p.job]=Math.max(0,(n._jobCounts[p.job]||0)-1);p.job=null;return}
 if(p.job!=='deliver'&&n._jobCounts){if(p.job)n._jobCounts[p.job]=Math.max(0,(n._jobCounts[p.job]||0)-1);n._jobCounts.deliver=(n._jobCounts.deliver||0)+1;}p.job='deliver';p.profession='merchant';p.jobTarget=home;
 if(hyW(dX(home.x,p.x),home.y-p.y)>1.2){go(p,home.x,home.y,.15*(n._moveBonus||1));return}
 const carried=p.carry.kind,amt=p.carry.amount,k=carried==='farm'?'food':carried;
 if(k&&amt>0){n.stock[k]=Math.min(999,(n.stock[k]||0)+amt*2);if(k==='gold')n.tradeIncome+=amt;fx.push({x:home.x,y:home.y,l:5,t:'s'})}
 p.carry={kind:null,amount:0};if(p.job&&n._jobCounts)n._jobCounts[p.job]=Math.max(0,(n._jobCounts[p.job]||0)-1);p.job=null;p.jobTarget=null;p.jobUntil=day+1;
}
function stepWorker(p,n){
 if(!n||p.s||p.ageDays<ADULT_AGE_DAYS)return false;
 if(day%80===0&&(!p.jobTarget||!land(p.jobTarget.x,p.jobTarget.y)))p.jobUntil=0;
 if(p.carry&&p.carry.amount>=2){deliverWorkerCargo(p,n);return true}
 if(p.job==='deliver'){deliverWorkerCargo(p,n);return true}
 if(!p.job||day>=p.jobUntil||!p.jobTarget||!land(p.jobTarget.x,p.jobTarget.y)){chooseWorkerJob(p,n);if(!p.jobTarget)return false}
 let t=p.jobTarget;
 if(p.job==='build'){
   const h=t.building;if(!h||!Hs.includes(h)||h.stage>=3){changeWorkerJob(p,n,null);p.jobTarget=null;p.jobUntil=day+1;return false;}
   if(hyW(dX(h.x,p.x),h.y-p.y)>1.05){p.isWorking=false;go(p,h.x+(p.walkSeed%1-.5)*.7,h.y+((p.walkSeed*1.7)%1-.5)*.7,.14*(n._moveBonus||1));return true;}
   p.isMoving=false;p.isWorking=true;p.workTime++;h.progress+=.014*n.intelligence*(n._workBase||1);
   if(p.workTime%8===0)fx.push({x:h.x+(R()-.5)*.7,y:h.y+(R()-.5)*.5,l:10,t:'work',kind:'stone'});
   if(h.progress>=1){h.progress=0;h.stage=Math.min(3,h.stage+1);h.hp=Math.min(h.maxhp,h.hp+10);if(h.stage>=3){log(n.name+' completed '+h.type+' construction.');changeWorkerJob(p,n,null);p.jobTarget=null;p.jobUntil=day+1;} }
   return true;
 }
 if(t.tree&&t.tree.dead){p.jobUntil=0;p.jobTarget=null;chooseWorkerJob(p,n);if(!p.jobTarget)return false;t=p.jobTarget}
 if(t.tileIdx!==undefined&&((t.resource&&(!resources[t.tileIdx]||resourceQty[t.tileIdx]<=0))||(t.baseSite&&siteQty[t.tileIdx]<=0))){p.jobUntil=0;p.jobTarget=null;chooseWorkerJob(p,n);if(!p.jobTarget)return false;t=p.jobTarget}
 if(hyW(dX(t.x,p.x),t.y-p.y)>(t.tileIdx!==undefined&&high(t.tileIdx)?1.7:1.05)){p.isWorking=false;go(p,t.x,t.y,.14*(n._moveBonus||1));return true}
 p.isMoving=false;p.isWorking=true;p.workTime++;
 const trait=JOB_TRAIT[p.job]||'trade';const flags=n._techFlags||{};const workRate=(n._workBase||1)*(n._culture?(n._culture[trait]||1):1)*traitWork(p,p.job);
 const interval=Math.max(7,Math.floor((p.job==='farm'?20: p.job==='wood'?23: p.job==='stone'?27: p.job==='iron'?31:36)/workRate));
 if(p.workTime%interval===0){let kind=p.job,amount=1;
   if(kind==='farm'){if(t.forage)amount=.45;else if(flags.agriculture)amount=1.35;if(flags.irrigation)amount*=1.25;if(flags.automation)amount*=1.2;}
   else if(kind==='wood'){if(t.resource)amount=1.2;if(flags.forestry)amount*=1.4;}
   else if(kind==='stone'){if(flags.masonry)amount*=1.35;}
   else if(kind==='iron'){if(t.resource)amount=1.1;if(flags.smithing)amount*=1.4;if(t.fallback)kind='stone';}
   else if(kind==='oil'){amount=1.3}else if(kind==='uranium'){amount=.8}else if(kind==='gold'){if(!t.resource)amount=.2;if(flags.trade)amount*=1.25;if(flags.navigation)amount*=1.15;}
   if(t.mine&&hasTech(n,'deepmining'))amount*=1.5;if(!p.carry.kind)p.carry.kind=kind;if(p.carry.kind===kind)p.carry.amount+=amount;
   // Gathering consumes the landscape itself: ore piles shrink, then disappear; forest and mountain work sites are exhausted into cleared ground.
   if(t.tree){chopTree(t.tree)}else if(t.tileIdx!==undefined){const i=t.tileIdx;if(t.resource){resourceQty[i]=Math.max(0,resourceQty[i]-1);dt(i%W,i/W|0);if(resourceQty[i]===0){resources[i]=0;treeVariant[i]=0;resourceOffsetX[i]=0;resourceOffsetY[i]=0;dt(i%W,i/W|0);workNodesDay=-999;log(kind==='wood'?'A harvestable tree was felled.':kind==='farm'?'A crop patch was harvested.':'An ore deposit was exhausted.')}}else if(t.baseSite){siteQty[i]=Math.max(0,siteQty[i]-1);mountainLayerDirty=true;dt(i%W,i/W|0);const depleted=(siteMaxQty[i]||0)-siteQty[i];if(depleted>=2)createMineFor(n,i);if(siteQty[i]===0&&(siteMaxQty[i]||0)>0){ter[i]=3;siteMaxQty[i]=0;dt(i%W,i/W|0);workNodesDay=-999;if(window._lastMineExhaustLogDay!==day){window._lastMineExhaustLogDay=day;log('A mined mountain face is exhausted; the mine remains as a worked tunnel.')}}}}
   fx.push({x:t.x,y:t.y,l:15,t:'work',kind:kind});fx.push({x:p.x,y:p.y,l:4,t:'s'});
   if(p.carry.amount>=1.5)deliverWorkerCargo(p,n);
 }
 return true;
}
function fire(p,t,st,rg){p.cd=st.c*(p.u==2?2.5:1);p.fights=(p.fights||0)+1;const n=N[p.n],cult=n&&n.culture;let dmg=st.d*(p.u?1.5:1)*(.7+R()*.6)*(cult?cult.attack:1)*traitMul(p,'dmg');if(n)dmg*=Math.max(.72,1-(n.warWeariness||0)*.004);if(n&&window.WB_UPM)dmg*=WB_UPM(n,p.u?'elite':'soldier','dmg');if(n&&hasTech(n,'smithing'))dmg*=1.22;if(n&&hasTech(n,'aviation'))dmg*=1.22;if(n&&hasTech(n,'computing'))dmg*=1.08;if(n&&hasTech(n,'fortification')&&t.h&&N[t.n]&&N[t.n].id===n.id)dmg*=.78;const defender=N[t.n];if(t.h&&defender&&hasTech(defender,'fortification'))dmg*=.72;t.hp-=dmg;
if(rg>2)tr.push([p.x,p.y,t.x,t.y,5,n.era]);else fx.push({x:t.x,y:t.y,l:6,t:'s'});
if(p.u==2){fx.push({x:t.x,y:t.y,l:12,t:'b',r:1.5});P.forEach(q=>{if(q!==t&&n.en.has(q.n)&&hyW(dX(q.x,t.x),q.y-t.y)<1.8)q.hp-=dmg*.5})}
if(t.h&&t.hp<=0){const o=N[t.n];t.n=p.n;t.hp=40+n.era*40;t.bt=0;log(n.name+' captured a house of '+(o?o.name:'?')+'!')}}
function stepP(p){const n=N[p.n];if((day+(p.id||0))%20===0)traitTick(p);p.isMoving=false;p.isWorking=false;if(p.ageDays===undefined)p.ageDays=ADULT_AGE_DAYS+200;if(p.lifeExpectancy===undefined)p.lifeExpectancy=MIN_LIFESPAN_DAYS+100;p.ageDays++;/* Age never reduces health. Citizens die instantly only when they reach their individual lifespan; otherwise health changes only through damage and explicit healing. */if(p.ageDays>=p.lifeExpectancy){if(p.hp>0&&p.name)log(p.name+' has died of old age.');p.hp=0;return;}if(!p.s&&p.ageDays<ADULT_AGE_DAYS){const home=Hs.find(h=>h.id===p.homeId);if(home){if(day>=(p.childWanderDay||0)){p.childWanderDay=day+35+R()*45;const a=R()*Math.PI*2,r=.25+R()*1.25;p.tx=home.x+Math.cos(a)*r;p.ty=home.y+Math.sin(a)*r;}if(hyW(p.tx-p.x,p.ty-p.y)>.25)go(p,p.tx,p.ty,.025); }return;}if(p.ageDays===ADULT_AGE_DAYS&&!p.s){p.profession='villager';p.job=null;p.jobTarget=null;if(p.name)log(p.name+' has reached adulthood.');}if(p.aboard)return;if(p.boardShip){const bt=p.boardTo;if(bt&&hyW(dX(bt.x,p.x),bt.y-p.y)>.9)go(p,bt.x,bt.y,p.s?.13:.1);return}if(p.cd>0)p.cd--;if(!land(p.x,p.y))p.hp-=.4;
if(p.s&&n){const st=ST[n.era],rg=st.r*(p.u==2?1.8:1)*(hasTech(n,'aviation')?1.4:1)*(hasTech(n,'computing')?1.08:1),v=st.v*(p.u==1?1.5:p.u==2?.7:1)*(hasTech(n,'rail')?1.12:1)*(window.WB_UPM?WB_UPM(n,p.u?'elite':'soldier','spd'):1);
if(!p.tg||p.tg.hp<=0||!n.en.has(p.tg.n)||--p.sc<=0){p.tg=find(p,n);p.sc=6}
const t=p.tg;if(t){if(hyW(dX(t.x,p.x),t.y-p.y)<=rg){if(p.cd<=0)fire(p,t,st,rg)}else go(p,t.x,t.y,v);return}
if(p.invasionTarget){if(hyW(dX(p.invasionTarget.x,p.x),p.invasionTarget.y-p.y)>2){go(p,p.invasionTarget.x,p.invasionTarget.y,v);return}else p.invasionTarget=null}
if(n.rally){if(sameLand(p.x,p.y,n.rally.x,n.rally.y)){const tx=n.rally.x+p.ox,ty=n.rally.y+p.oy;if(hyW(dX(tx,p.x),ty-p.y)>1){go(p,tx,ty,v);return}}else{const hub=rallyHub(n,p);if(hub){const hx=hub.x+p.ox*.4,hy=hub.y+p.oy*.4;if(hyW(dX(hx,p.x),hy-p.y)>1.2){go(p,hx,hy,v);return}}}}}
if(n&&!p.s&&stepWorker(p,n))return;
if(!n){const o=own[(p.y|0)*W+(p.x|0)];if(o&&N[o]&&assignHome(p,N[o])){p.n=o;return}
if(--p.bt<=0){p.bt=50+R()*60;const tt=ter[(p.y|0)*W+(p.x|0)];if(tt==2||tt==3){const gx=p.x/G|0,gy=p.y/G|0,mates=[];
for(let j=gy-1;j<=gy+1;j++)for(let i0=gx-1;i0<=gx+1;i0++)if(j>=0&&j<GH)for(const e of cells[j*GW+(i0<0?i0+GW:i0>=GW?i0-GW:i0)])if(!e.h&&!e.n&&e!==p&&hyW(dX(e.x,p.x),e.y-p.y)<4)mates.push(e);
if(mates.length>=FOUNDING_POPULATION_MIN-1&&!Hs.some(h=>hyW(dX(h.x,p.x),h.y-p.y)<4)){const founderPool=[...new Set([p,...mates])].filter(q=>q&&q.hp>0&&!q.n),settlers=founderPool.slice(0,(window.WB_MODE==='survival'?50:FOUNDING_HOUSING_CAPACITY));if(settlers.length>=FOUNDING_POPULATION_MIN&&window.WB_MODE!=='survival'){const sites=findFoundingHomeSites(p.x,p.y,(window.WB_MODE==='survival'?13:STARTER_HOME_COUNT));if(sites){const nn=newNation();if(window.WB_MODE==='survival')nn._foundingHomeSites=sites;build(p.x,p.y,nn,'Town Hall');const starterHomes=sites.map(site=>{const h=build(site.x,site.y,nn,'Cottage');h.stage=3;h.progress=0;return h;});delete nn._foundingHomeSites;settlers.forEach((q,i)=>{q.n=nn.id;q.homeId=starterHomes[Math.floor(i/homeCapacityPerHouse(nn))].id;q.sex=q.sex||(i%2===0?'male':'female');q.ageDays=Math.max(ADULT_AGE_DAYS+1,q.ageDays||300);q.lifeExpectancy=Math.max(q.lifeExpectancy||MIN_LIFESPAN_DAYS,q.ageDays+250);q.motherId=null;q.fatherId=null;});nn.nextBirthDay=day+200;nn.pop=settlers.length;nn.housingCapacity=starterHomes.length*homeCapacityPerHouse(nn);nn.housingUsed=settlers.length;nn.foundingHousingAllowance=settlers.length;log('A new nation, '+nn.name+', was founded with '+settlers.length+' founders ('+ERAS[nn.era]+')');log(nn.name+' begins with '+nn.housingCapacity+' housing spaces across '+starterHomes.length+' homes.');pnl(1)}}}}}}
if(--p.wt<=0){p.wt=32+R()*82;const anchors=n&&(n.districts||[]).filter(a=>a&&Hs.includes(a)&&sameLand(a.x,a.y,p.x,p.y)),a=anchors&&anchors.length?anchors[Math.floor(R()*anchors.length)]:n&&n.cityCenter?n.cityCenter:p;let placed=false;for(let k=0;k<9&&!placed;k++){const ang=R()*Math.PI*2,rad=4+R()*13,tx=a.x+Math.cos(ang)*rad,ty=a.y+Math.sin(ang)*rad;if(!walk(tx,ty))continue;const ix=wrapXf(tx)|0,iy=ty|0;if(Hs.some(h=>hyW(dX(h.x,tx),h.y-ty)<1.45))continue;p.tx=tx;p.ty=ty;placed=true}if(!placed){p.tx=a.x+(R()-.5)*5;p.ty=a.y+(R()-.5)*5}}
if(hyW(p.tx-p.x,p.ty-p.y)>.4){go(p,p.tx,p.ty,.05)}else p.isMoving=false}

function unitRouteFor(n){
 const start=n.cityCenter&&Hs.includes(n.cityCenter)?n.cityCenter:n.hs[0];if(!start)return null;
 const candidates=[...(n.districts||[]),...n.hs].filter(h=>h&&Hs.includes(h)&&h!==start);
 let best=null,bd=-1;
 for(const h of candidates){const d=hyW(dX(h.x,start.x),h.y-start.y);if(d>1.5&&d>bd&&lineIsLand(start.x,start.y,h.x,h.y,n.id)){best=h;bd=d}}
 // Small nations still get visible local traffic: use a land route around the capital until a second district exists.
 if(!best){
   for(let r=3;r<=9&&!best;r++)for(let k=0;k<24&&!best;k++){
     const a=k*Math.PI/12,x=start.x+Math.cos(a)*r,y=start.y+Math.sin(a)*r;
     if(y<1||y>=H-1||!walk(x,y)||!lineIsLand(start.x,start.y,x,y,n.id))continue;
     if(Hs.some(h=>h.n===n.id&&hyW(dX(h.x,x),h.y-y)<1.8))continue;
     best={x,y};
   }
 }
 return best?{from:{x:start.x,y:start.y},to:{x:best.x,y:best.y},fromBuilding:start,toBuilding:best.h?best:null}:null;
}
function waterLine(x1,y1,x2,y2){const d=hyW(dX(x2,x1),y2-y1),steps=Math.max(3,Math.ceil(d*2));for(let j=1;j<steps;j++){const t=j/steps,x=wrapXf(Math.floor(x1+dX(x2,x1)*t)),y=Math.floor(y1+(y2-y1)*t);if(y<0||y>=H||ter[y*W+x]>=2)return false}return true}
function findPort(anchor){if(!anchor)return null;let best=null,bd=1e9;for(let r=0;r<=10;r++){for(let y=Math.max(1,(anchor.y|0)-r);y<=Math.min(H-2,(anchor.y|0)+r);y++)for(let xu=(anchor.x|0)-r;xu<=(anchor.x|0)+r;xu++){const x=wrapXf(xu);if(!walk(x+.5,y+.5))continue;const d=(x+.5-anchor.x)**2+(y+.5-anchor.y)**2;if(d>100||d>=bd)continue;for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){const wx=wrapXf(x+dx),wy=y+dy;if(ter[wy*W+wx]<2){best={land:{x:x+.5,y:y+.5},water:{x:wx+.5,y:wy+.5}};bd=d;break}}}if(best&&r>Math.sqrt(bd)+1)break}return best}
function openSeaWaypoint(port){if(!port)return null;const s=port.water;let best=null,score=-1e9;for(let r=5;r<=15;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const x=wrapXf((s.x|0)+dx),y=(s.y|0)+dy;if(y<1||y>=H-1||ter[y*W+x]>=2)continue;const xx=x+.5,yy=y+.5,d=hyW(dX(xx,s.x),yy-s.y);if(d<5||!waterLine(s.x,s.y,xx,yy))continue;const openness=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>ter[(y+b)*W+wrapXf(x+a)]<2).length;const lw=port.h&&port.h._lastWp,v=openness*10-d*.08+R()*12-(lw&&hyW(dX(xx,lw.x),yy-lw.y)<5?14:0);if(v>score){score=v;best={x:xx,y:yy}}}if(best&&port.h)port.h._lastWp=best;return best}
function selectCargo(stock,exclude=null,central=false){
 const keys=['food','wood','stone','iron','gold','coal','copper','silver','oil','uranium'];
 const reserve=k=>central?(k==='food'?10:k==='wood'?4:k==='stone'?3:k==='iron'?2:3):1;
 const options=keys.filter(k=>k!==exclude&&(stock[k]||0)>=reserve(k)+1).sort((a,b)=>((stock[b]||0)-reserve(b))-((stock[a]||0)-reserve(a)));
 if(!options.length)return {kind:null,amount:0};
 const kind=options[0],amount=Math.min(3,Math.max(1,Math.floor(stock[kind]-reserve(kind))));
 if(amount<=0)return {kind:null,amount:0};stock[kind]-=amount;return {kind,amount};
}
function truckTransferAtOutpost(v){
 const n=N[v.n],d=v.toBuilding;if(!n||!d||!Hs.includes(d))return;
 if(v.cargoKind&&v.cargoAmount>0){if(!d.stockpile)d.stockpile={food:0,wood:0,stone:0,iron:0,gold:0};d.stockpile[v.cargoKind]=Math.min(999,(d.stockpile[v.cargoKind]||0)+v.cargoAmount);fx.push({x:d.x,y:d.y,l:7,t:'s'});v.lastDelivered=v.cargoKind;}
 // Pick up harvested goods from the outpost for return to the national treasury.
 const load=selectCargo(d.stockpile||{},v.lastDelivered,false);v.cargoKind=load.kind;v.cargoAmount=load.amount;v.phase='returning';
}
function truckTransferAtCapital(v){
 const n=N[v.n];if(!n)return;
 let returnedKind=null;
 if(v.phase==='returning'&&v.cargoKind&&v.cargoAmount>0){returnedKind=v.cargoKind;n.stock[v.cargoKind]=Math.min(999,(n.stock[v.cargoKind]||0)+v.cargoAmount);if(v.cargoKind==='gold')n.tradeIncome+=v.cargoAmount;fx.push({x:v.from.x,y:v.from.y,l:6,t:'s'});}
 // Avoid immediately loading the exact same resource that just arrived; the next run should redistribute something else.
 const load=selectCargo(n.stock,returnedKind,true);v.cargoKind=load.kind;v.cargoAmount=load.amount;v.phase='outbound';v.lastDelivered=null;
}
function openWarTarget(n,fromPort=null){
 for(const id of n.en){const enemy=N[id];if(!enemy||!enemy.cityCenter)continue;const p=findPort(enemy.cityCenter);if(!p)continue;if(!fromPort||waterLine(fromPort.water.x,fromPort.water.y,p.water.x,p.water.y))return {nation:enemy,port:p}}
 return null;
}
function launchBombingRun(plane){
 const n=N[plane.n],enemy=N[plane.targetNation];if(!n||!enemy||!n.en.has(enemy.id))return;
 const target=plane.to;for(let i=0;i<3;i++){const ox=(R()-.5)*2.8,oy=(R()-.5)*2.8;bombs.push({n:n.id,targetNation:enemy.id,x:target.x+(R()-.5)*.8,y:target.y-2.5-R()*1.2,tx:target.x+ox,ty:target.y+oy,t:0,speed:.13+R()*.04,damage:16+ n.era*4});}
 if(plane._logT!==plane.targetB){plane._logT=plane.targetB;log(n.name+' aircraft began a bombing run over '+enemy.name+'.')}
}
function impactBomb(b){
 const n=N[b.n],enemy=N[b.targetNation];if(!n||!enemy||!n.en.has(enemy.id))return;const x=b.tx,y=b.ty,r=2.05;
 for(const p of P){if(p.n===enemy.id&&hyW(dX(p.x,x),p.y-y)<r)p.hp-=b.damage*(.55+R()*.7)}
 for(const h of Hs){if(h.n===enemy.id&&hyW(dX(h.x,x),h.y-y)<r+0.5){h.hp-=b.damage*(hasTech(enemy,'fortification')?.58:1);if(h.hp<=0)h.hp=0}}
 fx.push({x,y,l:20,t:'b',r:1.3});fx.push({x:x+.65,y:y-.25,l:13,t:'b',r:.65});
}
function stepBombs(){const left=[];for(const b of bombs){b.t+=b.speed;if(b.t>=1){impactBomb(b)}else left.push(b)}bombs=left;}
// ===================== Person inspector =====================
let selP=null,followP=false,lastPiHtml='',lastPiT=0;
function piEsc(t){return String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
const JOB_LABEL={farm:'Farming',wood:'Cutting wood',stone:'Quarrying stone',iron:'Mining iron',gold:'Mining gold',coal:'Mining coal',copper:'Mining copper',silver:'Mining silver',oil:'Drilling oil',uranium:'Mining uranium',deliver:'Trading',build:'Building'};
function selectPerson(p){selP=p;followP=false;lastPiHtml='';renderPerson(true)}
function closePerson(){selP=null;followP=false;lastPiHtml='';$('pi').classList.add('hidden')}
function renamePerson(p){const lineage=p.parentNames?' - child of '+p.parentNames.mother+' and '+p.parentNames.father:' - founder / parentage unknown';const raw=prompt('Name this person'+lineage+':',p.name||'');if(raw===null)return;const name=String(raw).replace(/[<>"&]/g,'').trim().slice(0,18);p.name=name;log(name?'Person named '+name+'.':'Person name cleared.');lastPiHtml='';renderPerson(true)}
function renderPerson(force){
 const el=$('pi');if(!selP)return;
 const p=selP;
 if(p.hp<=0||!P.includes(p)){
   const nm=p.name||'This person';
   el.innerHTML='<div class="pt"><b>'+piEsc(nm)+' has passed away.</b></div><div class="row2"><button data-pi="close">Close</button></div>';
   selP=null;followP=false;lastPiHtml='';el.classList.remove('hidden');el.classList.toggle('solo',$('rp').classList.contains('hidden'));return}
 const n=N[p.n],age=p.ageDays||0,life=p.lifeExpectancy||MIN_LIFESPAN_DAYS,stage=age<ADULT_AGE_DAYS?'Child':age>life*.75?'Elder':'Adult';
 const home=Hs.find(h=>h.id===p.homeId),role=p.s?(p.unitType||'Soldier'):(p.profession?p.profession[0].toUpperCase()+p.profession.slice(1):'Villager');
 const doing=p.s?(p.tg?'In combat':'On duty'):(p.job?(JOB_LABEL[p.job]||p.job):(stage==='Child'?'Playing':'Idle'));
 const hpPct=Math.max(0,Math.min(100,(p.hp/Math.max(1,p.mh))*100)),lifePct=Math.max(0,Math.min(100,age/life*100));
 const fx=[],tm=p._tm||{};const pct=(k,l)=>{const v=tm[k];if(v&&Math.abs(v-1)>.005)fx.push(l+' '+(v>1?'+':'')+Math.round((v-1)*100)+'%')};
 pct('work','Work');pct('dmg','Damage');pct('hp','Health');pct('spd','Speed');pct('farm','Farming');pct('wood','Wood');pct('mine','Mining');pct('life','Lifespan');
 if(tm.cool&&tm.cool<1)fx.push('Children more often');if(hasTr(p,'infertile'))fx.push('Cannot have children');
 const tl=(p.traits||[]).map(id=>{const t=TRAITS[id];if(!t)return'';return '<div class="tc"><em>'+t.ic+'</em><div><b>'+piEsc(t.n)+'</b><span class="tg '+(t.born?'born':'acq')+'">'+(t.born?'Born':'Acquired')+'</span><small>'+piEsc(t.d)+'</small></div></div>'}).join('')||'<small>No traits yet.</small>';
 const prog=[];if(age>=ADULT_AGE_DAYS){
   if(!hasTr(p,'veteran')&&traitFits(p,'veteran'))prog.push('Veteran: '+Math.min(25,p.fights||0)+'/25 fights');
   if(!hasTr(p,'hardworker')&&traitFits(p,'hardworker'))prog.push('Hard worker: '+Math.min(60,p.workAcc||0)+'/60 work');
   const ja=p.jobAcc||{};[['farm','skilledfarmer','Skilled farmer'],['wood','woodsman','Woodsman'],['mine','miner','Seasoned miner']].forEach(([g,id,l])=>{if(!hasTr(p,id)&&(ja[g]||0)>0)prog.push(l+': '+Math.min(30,ja[g])+'/30 '+g)});
 }
 const html='<div class="pt"><i style="background:'+(n?n.css:'#777')+'"></i><b>'+piEsc(p.name||(p.s?(p.unitType||'Soldier'):'Unnamed villager'))+'</b><span>'+(p.sex==='female'?'\u2640':'\u2642')+'</span></div>'
  +'<h3>Life</h3>'
  +'<div class="pr"><span>Nation</span><span>'+(n?piEsc(n.name):'Stateless wanderer')+'</span></div>'
  +'<div class="pr"><span>Stage</span><span>'+stage+'</span></div>'
  +'<div class="pr"><span>Age</span><span>'+age+' / ~'+life+' days</span></div><div class="bar2"><div style="width:'+lifePct+'%;background:#8fb4d8"></div></div>'
  +'<div class="pr"><span>Health</span><span>'+Math.ceil(p.hp)+' / '+Math.ceil(p.mh)+'</span></div><div class="bar2"><div style="width:'+hpPct+'%;background:'+(hpPct>55?'#85bd57':hpPct>25?'#e0b340':'#d85d45')+'"></div></div>'
  +'<div class="pr"><span>Role</span><span>'+piEsc(role)+'</span></div>'
  +'<div class="pr"><span>Doing</span><span>'+piEsc(doing)+'</span></div>'
  +'<div class="pr"><span>Home</span><span>'+(home?piEsc(home.townName||home.type||'House'):'None')+'</span></div>'
  +'<div class="pr"><span>Parents</span><span>'+(p.parentNames?piEsc(p.parentNames.mother)+' & '+piEsc(p.parentNames.father):'Founder')+'</span></div>'
  +'<div class="pr"><span>Battles fought</span><span>'+(p.fights||0)+'</span></div>'
  +'<h3>Traits</h3>'+tl
  +(fx.length?'<h3>Effects</h3><small>'+fx.join(' \u00B7 ')+'</small>':'')
  +(prog.length?'<h3>Progress</h3><small>'+prog.join('<br>')+'</small>':'')
  +'<div class="row2"><button data-pi="follow" class="'+(followP?'on':'')+'">'+(followP?'Following':'Follow')+'</button><button data-pi="rename">Rename</button><button data-pi="close">Close</button></div>';
 if(force||html!==lastPiHtml){lastPiHtml=html;el.innerHTML=html}
 el.classList.remove('hidden');el.classList.toggle('solo',$('rp').classList.contains('hidden'));
}
// ===================== Traits =====================
// Born traits are rolled at birth (and can be inherited); acquired traits are earned over a lifetime.
const TRAITS={
 strong:{n:'Strong',ic:'',cat:'Body',born:1,w:10,m:{work:1.12,dmg:1.2},d:'+12% work, +20% damage'},
 frail:{n:'Frail',ic:'',cat:'Body',born:1,w:6,m:{work:.88,hp:.85,life:.92},d:'-12% work, -15% health, shorter life'},
 tough:{n:'Tough',ic:'',cat:'Body',born:1,w:8,m:{hp:1.25},d:'+25% health'},
 swift:{n:'Swift',ic:'',cat:'Body',born:1,w:8,m:{spd:1.15},d:'+15% movement speed'},
 longlived:{n:'Long-lived',ic:'',cat:'Body',born:1,w:6,m:{life:1.25},d:'+25% lifespan'},
 fertile:{n:'Fertile',ic:'',cat:'Body',born:1,w:8,m:{cool:.65},d:'Has children more often'},
 infertile:{n:'Infertile',ic:'',cat:'Body',born:1,w:2,m:{},d:'Cannot have children'},
 clever:{n:'Clever',ic:'',cat:'Mind',born:1,w:8,m:{work:1.08,learn:1.5},d:'+8% work, learns new traits faster'},
 diligent:{n:'Diligent',ic:'',cat:'Mind',born:1,w:8,m:{work:1.1},d:'+10% work'},
 lazy:{n:'Lazy',ic:'',cat:'Mind',born:1,w:6,m:{work:.9},d:'-10% work'},
 brave:{n:'Brave',ic:'',cat:'Spirit',born:1,w:7,m:{dmg:1.1,hp:1.1},d:'+10% damage and health'},
 lucky:{n:'Lucky',ic:'',cat:'Spirit',born:1,w:5,m:{life:1.1},d:'+10% lifespan'},
 veteran:{n:'Veteran',ic:'',cat:'Acquired',born:0,w:0,m:{dmg:1.2,hp:1.1},d:'Seasoned fighter: +20% damage, +10% health'},
 hardworker:{n:'Hard worker',ic:'',cat:'Acquired',born:0,w:0,m:{work:1.12},d:'+12% work'},
 skilledfarmer:{n:'Skilled farmer',ic:'',cat:'Acquired',born:0,w:0,m:{farm:1.25},d:'+25% farming'},
 woodsman:{n:'Woodsman',ic:'',cat:'Acquired',born:0,w:0,m:{wood:1.25},d:'+25% wood gathering'},
 miner:{n:'Seasoned miner',ic:'',cat:'Acquired',born:0,w:0,m:{mine:1.25},d:'+25% mining'},
 wise:{n:'Wise',ic:'',cat:'Acquired',born:0,w:0,m:{work:1.06,learn:1.2},d:'Gained with age: +6% work'},
 zombie:{n:'Zombie',ic:'',cat:'Divine',born:0,w:0,m:{dmg:1.2,work:.5,life:.6},d:'Undead: bites neighbours to spread the infection'},
 immortal:{n:'Immortal',ic:'',cat:'Divine',born:0,w:0,m:{life:40},d:'Practically never dies of old age'},
 blessed:{n:'Blessed',ic:'',cat:'Divine',born:0,w:0,m:{hp:1.3,work:1.1,life:1.2},d:'+30% health, +10% work, +20% lifespan'},
 cursed:{n:'Cursed',ic:'',cat:'Divine',born:0,w:0,m:{hp:.8,work:.8,life:.85},d:'-20% health and work, shorter life'},
 infected:{n:'Infected',ic:'',cat:'Divine',born:0,w:0,m:{work:.8},d:'Loses health and spreads plague to neighbours'},
 venomous:{n:'Venomous',ic:'',cat:'Divine',born:0,w:0,m:{dmg:1.3},d:'+30% damage'},
 madness:{n:'Madness',ic:'',cat:'Divine',born:0,w:0,m:{work:.7},d:'Attacks nearby units at random'},
 sickly:{n:'Sickly',ic:'',cat:'Acquired',born:0,w:0,m:{work:.9,life:.93},d:'-10% work, shorter life'}
},TRAIT_CONFLICT=[['strong','frail'],['tough','frail'],['longlived','frail'],['fertile','infertile'],['diligent','lazy'],['hardworker','lazy'],['blessed','cursed'],['immortal','cursed']],BORN_TRAITS=Object.keys(TRAITS).filter(k=>TRAITS[k].born);
function hasTr(p,id){return !!(p.traits&&p.traits.includes(id))}
function recalcTraits(p){const m={work:1,dmg:1,hp:1,spd:1,cool:1,life:1,learn:1,farm:1,wood:1,mine:1};for(const id of p.traits||[]){const t=TRAITS[id];if(t)for(const k in t.m)m[k]*=t.m[k]}p._tm=m}
function traitMul(p,k){return(p._tm&&p._tm[k])||1}
function traitWork(p,job){const m=p._tm;if(!m)return 1;let w=m.work;if(job==='farm')w*=m.farm;else if(job==='wood')w*=m.wood;else if(MINER_JOBS.includes(job))w*=m.mine;return w}
function traitFits(p,id){return !hasTr(p,id)&&!TRAIT_CONFLICT.some(([a,b])=>(id===a&&hasTr(p,b))||(id===b&&hasTr(p,a)))}
function pickTrait(p,pool){const opts=pool.filter(id=>traitFits(p,id));if(!opts.length)return null;let tot=0;for(const id of opts)tot+=TRAITS[id].w||1;let r=R()*tot;for(const id of opts){r-=TRAITS[id].w||1;if(r<=0)return id}return opts[0]}
function rollBornTraits(p){p.traits=[];const r=R(),k=r<.35?0:r<.8?1:2;for(let i=0;i<k;i++){const id=pickTrait(p,BORN_TRAITS);if(id)p.traits.push(id)}recalcTraits(p);p.lifeExpectancy=Math.round(p.lifeExpectancy*traitMul(p,'life'))}
function inheritTraits(c,mo,fa){c.traits=[];for(const par of[mo,fa])for(const id of(par.traits||[]))if(TRAITS[id]&&TRAITS[id].born&&traitFits(c,id)&&R()<.35)c.traits.push(id);
 if(R()<.25){const id=pickTrait(c,BORN_TRAITS);if(id)c.traits.push(id)}
 if(c.traits.length>3)c.traits.length=3;recalcTraits(c);c.lifeExpectancy=Math.round(c.lifeExpectancy*traitMul(c,'life'))}
function grantTrait(p,id){if(!TRAITS[id]||!traitFits(p,id)||(p.traits||[]).length>=5)return false;(p.traits=p.traits||[]).push(id);const t=TRAITS[id];recalcTraits(p);if(t.m.life)p.lifeExpectancy=Math.round(p.lifeExpectancy*t.m.life);if(p.s&&t.m.hp){p.mh*=t.m.hp;p.hp=Math.min(p.mh,p.hp*t.m.hp)}if(p.name)log(p.name+' became '+t.n+'.');fx.push({x:p.x,y:p.y,l:8,t:'s'});return true}
function traitTick(p){
 if(!p.traits)rollBornTraits(p);plagueTick(p);
 if(p.ageDays<ADULT_AGE_DAYS)return;
 const learn=traitMul(p,'learn');
 if(p.isWorking&&p.job){p.workAcc=(p.workAcc||0)+1;const g=p.job==='farm'?'farm':p.job==='wood'?'wood':MINER_JOBS.includes(p.job)?'mine':null;
   if(g){p.jobAcc=p.jobAcc||{};p.jobAcc[g]=(p.jobAcc[g]||0)+1;if(p.jobAcc[g]>=30&&R()<.2*learn)grantTrait(p,g==='farm'?'skilledfarmer':g==='wood'?'woodsman':'miner')}
   if(p.workAcc>=60&&R()<.15*learn)grantTrait(p,'hardworker')}
 if((p.fights||0)>=25&&R()<.3*learn)grantTrait(p,'veteran');
 if(p.ageDays>p.lifeExpectancy*.6&&R()<.04*learn)grantTrait(p,'wise');
 if(R()<.0006)grantTrait(p,'sickly');
}
function traitLine(p){const l=(p.traits||[]).map(id=>TRAITS[id]?TRAITS[id].ic+' '+TRAITS[id].n:'').filter(Boolean);return '\nTraits: '+(l.length?l.join(', '):'none')+'\nName'}
let ruinDirty=false;
// When a nation's last citizen dies the nation ceases to exist: its buildings are abandoned, turn gray, and slowly rot away.
function collapseNation(n){
 const ghost={id:-n.id,name:n.name,rgb:[124,124,118],css:'rgb(124,124,118)',style:n.style,culture:{...(n.culture||CULTURES[0]),roof:'#7b7b74',accent:'#a5a59c'},era:n.era,hs:[],districts:[],cityCenter:null};
 let k=0;
 for(const h of Hs){if(h.n!==n.id)continue;h.ghost=ghost;h.ruin=true;h.ruinAge=0;h.ruinLife=700+((h.id||k)*37)%500;h.oldNation=n.id;h.n=0;h.settlementId=null;k++}
 P.forEach(p=>{if(p.n===n.id){p.n=0;unsold(p)}});
 N.forEach(m=>m&&m.en.delete(n.id));
 N[n.id]=null;if(active==n.id)active=0;
 log(n.name+' has died out. '+k+' abandoned buildings are left to rot.');
 workNodesDay=-999;ruinDirty=true;
}
function stepRuins(){
 for(const h of Hs){if(!h.ruin)continue;h.ruinAge=(h.ruinAge||0)+1;if(h.ruinAge>=h.ruinLife){h.hp=0;ruinDirty=true;fx.push({x:h.x,y:h.y,l:12,t:'s'})}}
}
function mkPath(pts){const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+hyW(dX(pts[i].x,pts[i-1].x),pts[i].y-pts[i-1].y));return{pts,cum,len:Math.max(.5,cum[cum.length-1])}}
function setPath(o,pts){const p=mkPath(pts);o.pts=p.pts;o.cum=p.cum;o.len=p.len;o.from=pts[0];o.to=pts[pts.length-1]}
function pathAt(o,t){const pts=o.pts;if(!pts||pts.length<2)return{x:o.from.x+(dX(o.to.x,o.from.x))*t,y:o.from.y+(o.to.y-o.from.y)*t,hx:dX(o.to.x,o.from.x),hy:o.to.y-o.from.y};const d=Math.max(0,Math.min(1,t))*o.len;let i=1;while(i<pts.length-1&&o.cum[i]<d)i++;const a=pts[i-1],b=pts[i],seg=Math.max(1e-6,o.cum[i]-o.cum[i-1]),k=Math.max(0,Math.min(1,(d-o.cum[i-1])/seg));return{x:a.x+(dX(b.x,a.x))*k,y:a.y+(b.y-a.y)*k,hx:dX(b.x,a.x),hy:b.y-a.y}}
// Road vehicles follow connected path tiles only (BFS over the road grid).
function roadPathBetween(a,b){
 if(!roadGrid||!a||!b)return null;
 const near=p=>{const px=wrapXf(p.x)|0,py=p.y|0;let best=null,bd=99;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const x=px+dx,y=py+dy;if(y<1||y>=H-1||!roadGrid[y*W+x])continue;const d=Math.abs(dx)+Math.abs(dy);if(d<bd){bd=d;best=[x,y]}}return best};
 const s0=near(a),e0=near(b);if(!s0||!e0)return null;
 const par=new Int32Array(W*H).fill(-2),start=s0[1]*W+s0[0],goal=e0[1]*W+e0[0],q=[start];par[start]=-1;let found=start===goal;
 for(let h=0;h<q.length&&!found;h++){const c=q[h],cx0=c%W,cy0=(c/W)|0;for(const [dx,dy] of [[0,1],[1,0],[-1,0],[0,-1]]){const nx=cx0+dx,ny=cy0+dy;if(ny<1||ny>=H-1)continue;const k=ny*W+nx;if(par[k]!==-2||!roadGrid[k])continue;par[k]=c;if(k===goal){found=true;break}q.push(k)}}
 if(!found)return null;
 const tiles=[];for(let k=goal;k>=0;k=par[k])tiles.push({x:(k%W)+.5,y:((k/W)|0)+.5});tiles.reverse();
 return [{x:a.x,y:a.y},...tiles,{x:b.x,y:b.y}];
}
function roadRouteFor(n){
 const start=n.cityCenter&&Hs.includes(n.cityCenter)?n.cityCenter:n.hs[0];if(!start||!roadGrid)return null;
 const cands=[...(n.districts||[]),...n.hs].filter(h=>h&&Hs.includes(h)&&h!==start&&hyW(dX(h.x,start.x),h.y-start.y)>1.5).sort((a,b)=>hyW(dX(b.x,start.x),b.y-start.y)-hyW(dX(a.x,start.x),a.y-start.y)).slice(0,8);
 for(const h of cands){const pts=roadPathBetween(start,h);if(pts)return{start,building:h,pts}}
 return null;
}
function shipPos(s){const p=pathAt(s,s.t);return {x:p.x,y:p.y}}
// v95: keep-right lane offset for ships at sea; fades to zero near harbors and never moves a ship onto land.
function laneOff(s,sp){if(!s.pts||s.state==='idle'||s.state==='boarding'||s.state==='unloading'||s.kind==='landing'||s.kind==='landing_open')return null;const L=s.len||1,d=Math.max(0,Math.min(1,s.t))*L,e=Math.min(d,L-d),g=Math.max(0,Math.min(1,(e-1.6)/2.2));if(g<=0)return null;const sg=s.dir||1,hx=sp.hx*sg,hy=(sp.hy||0)*sg,hl=Math.hypot(hx,hy)||1,k=(.18+((s.id||0)%3)*.2)*g,ox=-hy/hl*k,oy=hx/hl*k,tx=sp.x+ox,ty=sp.y+oy;if(ty<1||ty>=H-1||ter[(ty|0)*W+(wrapXf(tx)|0)]>=2)return null;return{x:ox,y:oy}}
// ===================== Naval transport =====================
// Ships carry real people. Troop ships load soldiers at their home harbor, sail a real water route to an enemy
// beach and put the troops ashore. Merchant ships carry traders and cargo and must tie up at the partner's
// harbor pier to trade. Everything is a small state machine: idle -> boarding -> sailing -> unloading/trading -> sailing home -> idle.
let shipSeq=0,navBudget=0;
let dockBlock=null;
// Pier length (limited by the open water in front of the harbor) and how many berths fit along each side.
function pierOf(h){if(h._pier&&day-h._pier.d<120)return h._pier;let cnt=0;for(let k=1;k<=8;k++){const x=h.x+h.wdir.dx*k,y=h.y+h.wdir.dy*k;if(y<1||y>=H-1||ter[(y|0)*W+(wrapXf(x)|0)]>=2)break;cnt++}
 const L=Math.max(2.4,Math.min(6.6,cnt-1.4));return h._pier={L,cap:Math.max(1,Math.floor((L-1.45)/1.25)+1),d:day}}
function dockRebuild(){const m=new Uint8Array(W*H);for(const h of Hs){if(h.type!=='Harbor'||!h.wdir||h.stage<2||!(h.hp>0))continue;const pr=pierOf(h),d=h.wdir;
  for(let a=.2;a<=.25+pr.L;a+=.35)for(const lt of [-1,0,1]){const x=h.x+d.dx*a-d.dy*lt,y=h.y+d.dy*a+d.dx*lt,ix=wrapXf(x)|0,iy=y|0;if(iy>0&&iy<H-1&&ter[iy*W+ix]<2)m[iy*W+ix]=1}}dockBlock=m}
const isSea=(x,y)=>y>=1&&y<H-1&&ter[(y|0)*W+(wrapXf(x)|0)]<2&&!(dockBlock&&dockBlock[(y|0)*W+(wrapXf(x)|0)]);
// A leg is clear when every sample point (and a small margin around it, except right at the endpoints) is open water, so ships never clip coastlines.
function clearSea(a,b){const d=hyW(dX(b.x,a.x),b.y-a.y),steps=Math.max(2,Math.ceil(d*5));for(let j=1;j<steps;j++){const t=j/steps,x=a.x+(dX(b.x,a.x))*t,y=a.y+(b.y-a.y)*t;if(!isSea(x,y))return false;if(d*t>1&&d*(1-t)>1&&!(isSea(x+.4,y)&&isSea(x-.4,y)&&isSea(x,y+.4)&&isSea(x,y-.4)))return false}return true}
// Breadth-first search over water tiles (8-way, no corner cutting), then string-pulled so ships sail straight legs around islands.
function seaPath(a,b){
 const sx=wrapXf(a.x)|0,sy=a.y|0,ex=b.x|0,ey=b.y|0;if(!isSea(sx,sy)||!isSea(ex,ey))return null;
 const total=W*H,par=new Int32Array(total).fill(-2),start=sy*W+sx,goal=ey*W+ex,q=new Int32Array(total);let qh=0,qt=0;q[qt++]=start;par[start]=-1;
 const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
 while(qh<qt&&par[goal]===-2){const c=q[qh++],px=c%W,py=(c/W)|0;for(const [dx,dy] of dirs){const nx=px+dx,ny=py+dy;if(!isSea(nx,ny))continue;if(dx&&dy&&(!isSea(px+dx,py)||!isSea(px,py+dy)))continue;const k=ny*W+nx;if(par[k]!==-2)continue;par[k]=c;q[qt++]=k}}
 if(par[goal]===-2)return null;
 const raw=[];for(let k=goal;k>=0;k=par[k])raw.push({x:(k%W)+.5,y:((k/W)|0)+.5});raw.reverse();
 const out=[raw[0]];let i=0;while(i<raw.length-1){let j=raw.length-1;while(j>i+1&&!clearSea(raw[i],raw[j]))j--;out.push(raw[j]);i=j}
 return out;
}
function pathLength(p){let d=0;for(let i=1;i<p.length;i++)d+=hyW(dX(p[i].x,p[i-1].x),p[i].y-p[i-1].y);return d}
// A free standing spot on land near a point (used for disembarking and boarding queues).
function landSpot(cx0,cy0,nid,rmax=5,sep=.6){
 for(let r=0;r<=rmax;r++)for(let k=0;k<20;k++){const ang=k*Math.PI/10+r*.37,x=cx0+Math.cos(ang)*r*.65,y=cy0+Math.sin(ang)*r*.65;if(!walk(x,y))continue;if(!P.some(q=>q.n===nid&&!q.aboard&&q.hp>0&&hyW(dX(q.x,x),q.y-y)<sep))return{x,y}}
 return null;
}
// Harbors: the pier runs out over the water; ships moor beside the pier tip ("berth") so they are really docked.
function berthOf(h,dock){const pr=pierOf(h),a=.35+pr.L+1.1,bb={x:h.x+h.wdir.dx*a,y:h.y+h.wdir.dy*a};if(bb.y>1&&bb.y<H-1&&ter[(bb.y|0)*W+(wrapXf(bb.x)|0)]<2)return bb;const d=h.wdir,px=-d.dy,py=d.dx;for(const sg of [1,-1]){const bx=dock.x+px*.62*sg,by=dock.y+py*.62*sg;if(isSea(bx,by)&&isSea(bx+d.dx*.9,by+d.dy*.9))return{x:bx,y:by}}return{x:dock.x,y:dock.y}}
function portOf(h){
 if(!h||h.type!=='Harbor'||!h.wdir||h.stage<2||!Hs.includes(h))return null;
 let wx=h.x+h.wdir.dx,wy=h.y+h.wdir.dy;for(let k=0;k<3;k++){const nx=wx+h.wdir.dx,ny=wy+h.wdir.dy;if(ny>1&&ny<H-1&&ter[(ny|0)*W+(wrapXf(nx)|0)]<2){wx=nx;wy=ny}else break}
 const dock={x:h.x+h.wdir.dx,y:h.y+h.wdir.dy};
 const berth=berthOf(h,dock);return{h,land:{x:h.x,y:h.y},water:{x:berth.x,y:berth.y},dock,berth};
}
function harborPortsOf(n){return n.hs.map(portOf).filter(Boolean)}
function troopCapacity(n){return Math.min(12,5+n.era*2+(hasTech(n,'steamships')?1:0))}
const freePerson=p=>p.hp>0&&!p.aboard&&!p.boardShip&&p.ageDays>=ADULT_AGE_DAYS;
function musterTroops(n,port,cap){
 const d=p=>hyW(dX(p.x,port.land.x),p.y-port.land.y);
 const troops=P.filter(p=>p.n===n.id&&p.s&&freePerson(p)&&d(p)<32).sort((a,b)=>d(a)-d(b)).slice(0,cap);
 if(troops.length<4&&(n.adults||[]).length>=10){
   const rec=(n.adults||[]).filter(p=>!p.s&&freePerson(p)&&d(p)<32).sort((a,b)=>d(a)-d(b)).slice(0,4-troops.length);
   for(const p of rec){soldier(p,R()<.15?1:R()<.3?2:0);troops.push(p)}
 }
 return troops;
}
function musterTraders(n,port){
 const want=(n.adults||[]).length>=12?2:(n.adults||[]).length>=6?1:0;if(!want)return[];
 const d=p=>hyW(dX(p.x,port.land.x),p.y-port.land.y);
 return (n.adults||[]).filter(p=>!p.s&&freePerson(p)&&d(p)<32).sort((a,b)=>d(a)-d(b)).slice(0,want);
}
function pickInvasion(n,port){
 navBudget--;const from=port.berth,cands=[],last=n._lastInvTarget;
 for(const id of n.en){const e=N[id];if(!e)continue;
   const anchors=anchorsOf(e).slice().sort((a,b)=>hyW(dX(a.x,from.x),a.y-from.y)-hyW(dX(b.x,from.x),b.y-from.y)).slice(0,5).sort(()=>R()-.5).slice(0,3);
   for(const a of anchors){const lp=findPort(a);if(!lp)continue;const path=seaPath(from,lp.water);if(!path)continue;const len=pathLength(path);cands.push({nation:e,anchor:a,land:lp.land,water:lp.water,path,len,score:len*(1+R()*.6)+(last===a?45:0)})}}
 if(!cands.length)return null;
 cands.sort((a,b)=>a.score-b.score);n._lastInvTarget=cands[0].anchor;return cands[0];
}
function pickTrade(n,port){
 navBudget--;const from=port.berth;
 const partners=N.filter(o=>o&&o.id!==n.id&&o.relations[n.id]==='trade'&&!n.en.has(o.id)&&!o.en.has(n.id)&&o.hs.some(h=>h.type==='Harbor')).sort((a,b)=>((n._shipTrade&&n._shipTrade[a.id])||0)-((n._shipTrade&&n._shipTrade[b.id])||0));
 for(const o of partners.slice(0,3)){
   const pv=n._portVisit||{},ports=harborPortsOf(o).sort((a,b)=>((pv[a.h.id]||0)-(pv[b.h.id]||0))||(hyW(dX(a.berth.x,from.x),a.berth.y-from.y)-hyW(dX(b.berth.x,from.x),b.berth.y-from.y)));
   for(const pt of ports.slice(0,3)){const path=seaPath(from,pt.berth);if(path){(n._portVisit||(n._portVisit={}))[pt.h.id]=day;return{nation:o,port:pt,path}}}
 }
 return null;
}
function setShipPath(s,port,path,tail){const pts=path.map(p=>({x:p.x,y:p.y}));pts[0]={...port.berth};if(tail)pts[pts.length-1]=tail;setPath(s,pts);s.t=0;s.dir=1}
function startBoarding(s,port,people){
 s.pax=people;s.boardStart=day;s.state='boarding';
 for(const p of people){p.boardShip=s;p.boardTo={x:port.land.x,y:port.land.y};p.tg=null;p.invasionTarget=null;p.jobTarget=null;p.job=null;p.jobUntil=0}
}
// ===================== Overseas colonies =====================
// Ships carry settlers (men and women) and a small supply kit to an unclaimed coast. A nation sends them when a resource has
// stayed scarce for a long time, when its home landmass has no room for another town, or just to add another outpost.
const colonyKit=why=>why==='scarce'?{wood:7,stone:4,gold:1,food:2}:{wood:14,stone:9,gold:3,food:6};
const colonyCount=n=>(n.districts||[]).filter(h=>h&&h.colony&&Hs.includes(h)).length;
const colonyCapacity=n=>Math.min(8,4+n.era);
function refundKit(s,n){if(s.kit){for(const [k,v] of Object.entries(s.kit))n.stock[k]=Math.min(999,(n.stock[k]||0)+v);s.kit=null}}
function colonyReason(n){
 const F=n._forceColony;if(n.colonize===false&&!F)return null;
 if(!F&&(day<(n._nextColony||0)||day<(n._colonyTry||0)))return null;
 const ad=(n.adults||[]).length;if(ad<(F?8:10)||(!F&&n.pop<14))return null;
 if(ships.some(v=>v.n===n.id&&v.mission==='colony'&&v.state!=='idle'))return null;
 if(!F&&colonyCount(n)>=Math.min(6,1+Math.floor(n.pop/30)))return null;
 const T={food:Math.max(18,n.pop*.75),wood:24,stone:18,iron:10,gold:12},low=n._low||(n._low={});let worst=null,ws=.4,why=null,res=null;
 for(const k in T){const r=(n.stock[k]||0)/T[k];if(r<.4){if(low[k]==null)low[k]=day;if(r<ws){ws=r;worst=k}}else low[k]=null}
 if(F)why='expand';
 else if(worst&&day-low[worst]>=100){why='scarce';res=worst}
 else if((n._distFail||0)>=2&&n.pop>=18)why='crowded';
 else if(n.pop>=26&&R()<.05)why='expand';
 if(!why)return null;
 const kit=colonyKit(why);if(!Object.entries(kit).every(([k,v])=>(n.stock[k]||0)>=v))return null;
 return{why,res,kit};
}
function siteRichness(x,y,wt){let s=0;const x0=x|0,y0=y|0;
 for(let yy=Math.max(1,y0-7);yy<=Math.min(H-2,y0+7);yy++)for(let xxu=x0-7;xxu<=x0+7;xxu++){const xx=wrapXf(xxu);
   if(dX(xx,x0)**2+(yy-y0)**2>49)continue;const i=yy*W+xx;if(ter[i]<2)continue;const r=resources[i];
   if(r===1&&resourceQty[i]>0)s+=wt.wood||.5;else if(r===2)s+=(wt.iron||.5)*1.5;else if(r===3)s+=(wt.gold||.5)*1.5;else if(r===4)s+=wt.food||.5;else if(ter[i]===5)s+=(wt.stone||.5)*.5;else if(ter[i]===3)s+=(wt.food||.5)*.12}
 return s}
// Find an unclaimed coast within sailing range, favouring land rich in whatever the nation is short of.
function pickColony(n,port,rs){
 navBudget--;n._colonyTry=day+25;
 const from=port.berth,anchors=anchorsOf(n),range=60+n.era*28,wt={};if(rs.res)wt[rs.res]=4;
 const cands=[];
 for(let k=0;k<500&&cands.length<40;k++){
   const x=3+R()*(W-6),y=3+R()*(H-6),ix=wrapXf(x)|0,iy=y|0,i=iy*W+ix;
   if(ter[i]<2||ter[i]===5||!walk(x,y)||own[i])continue;
   if(![[2,0],[-2,0],[0,2],[0,-2]].some(([dx,dy])=>ter[(iy+dy)*W+wrapXf(ix+dx)]<2))continue;
   const d=hyW(dX(x,from.x),y-from.y);if(d>range)continue;
   if(anchors.some(a=>hyW(dX(a.x,x),a.y-y)<18)||Hs.some(h=>hyW(dX(h.x,x),h.y-y)<(h.n===n.id?7:18)))continue;
   cands.push({x,y,sc:d*.6-siteRichness(x,y,wt)*.8})}
 cands.sort((a,b)=>a.sc-b.sc);
 for(const c of cands.slice(0,3)){const lp=findPort({x:c.x,y:c.y});if(!lp)continue;const path=seaPath(from,lp.water);if(path)return{site:{x:c.x,y:c.y},land:lp.land,water:lp.water,path}}
 return null;
}
function musterColonists(n,port,cap){
 const d=p=>hyW(dX(p.x,port.land.x),p.y-port.land.y),pool=(n.adults||[]).filter(p=>!p.s&&freePerson(p)&&d(p)<32).sort((a,b)=>d(a)-d(b));
 const f=pool.filter(p=>p.sex==='female'),m=pool.filter(p=>p.sex!=='female'),out=[];
 for(let i=0;out.length<cap&&(i<f.length||i<m.length);i++){if(f[i])out.push(f[i]);if(out.length<cap&&m[i])out.push(m[i])}
 return(f.length&&m.length&&(n.adults||[]).length-out.length>=6)?out:[];
}
// On arrival: raise a district hall and two starter homes near the landing so the colony has its own centre, housing and territory.
function foundColony(s,n){
 const L=s.landing;let site=null;
 for(let r=1.6;r<=7&&!site;r+=.7)for(let k=0;k<16&&!site;k++){
   const a=k*Math.PI/8+r,x=L.x+Math.cos(a)*r,y=L.y+Math.sin(a)*r,ix=wrapXf(x)|0,iy=y|0;
   if(iy<3||iy>=H-3||!walk(x,y)||ter[iy*W+ix]===5||!sameLand(x,y,L.x,L.y))continue;
   const o=own[iy*W+ix];if(o&&o!==n.id)continue;if(Hs.some(h=>hyW(dX(h.x,x),h.y-y)<3.4))continue;site={x,y}}
 if(!site)return null;
 const nh=build(site.x,site.y,n,'District Hall',null);nh.settlementId=nh.id;nh.stage=2;nh.colony=true;nh.colonyDay=day;
 const home=['Cottage','Manor','Worker Housing','Apartment'][n.era]||'Cottage';let made=0;
 for(let k=0;k<48&&made<2;k++){const a=k*2.4+.5,r=2.6+(k%4)*.5,x=site.x+Math.cos(a)*r,y=site.y+Math.sin(a)*r,ix=wrapXf(x)|0,iy=y|0;
   if(iy<2||iy>=H-2||!walk(x,y)||ter[iy*W+ix]===5)continue;const o=own[iy*W+ix];if(o&&o!==n.id)continue;
   if(Hs.some(h=>hyW(dX(h.x,x),h.y-y)<2.5))continue;const h=build(x,y,n,home);h.stage=3;made++}
 n.nextDistrictCheck=Math.max(n.nextDistrictCheck||0,day+30);s.colonyName=nh.townName;s.kit=null;
 terr();workNodesDay=-999;return nh;
}
function planShip(s,n){
 let port=portOf(s.harbor);
 if(!port){const hs=harborPortsOf(n);if(!hs.length){if(day-(s.idleSince||(s.idleSince=day))>240)s.disband=true;return}port=hs[0];s.harbor=port.h;setPath(s,[{...port.berth},{x:port.berth.x+.02,y:port.berth.y}])}
 s.idleSince=0;s.port=port;if(navBudget<=0)return;
 const steam=hasTech(n,'steamships')?1.5:1;
 // 0. Ferry: carry soldiers to a rally flag that sits on another landmass.
 if(n.rally&&navBudget>0&&ships.filter(v=>v.n===n.id&&v.mission==='ferry'&&v.state!=='idle').length<3){
   const troops=musterFerry(n,port,troopCapacity(n));
   if(troops.length>=2){const f=pickFerry(n,port);
     if(f){setShipPath(s,port,f.path,f.tail);
       Object.assign(s,{kind:'warship',mission:'ferry',other:null,targetNation:null,landing:{...f.land},targetPoint:null,speed:.19*steam,cargoKind:null,cargoAmount:0,landed:0});
       s.hp=Math.max(s.hp||70,steam>1?110:70);startBoarding(s,port,troops);return}}
 }
 // 1. Invasion: carry soldiers across the water and land them on an enemy beach.
 if(n.en.size&&day-(n._lastInvasion||-999)>=50&&ships.filter(v=>v.n===n.id&&v.mission==='invasion'&&v.state!=='idle').length<3){
   const inv=pickInvasion(n,port);
   if(inv){const troops=musterTroops(n,port,troopCapacity(n));
     if(troops.length>=3){
       const end=inv.path[inv.path.length-1],dx=dX(inv.land.x,end.x),dy=inv.land.y-end.y,dd=hyW(dx,dy)||1;
       setShipPath(s,port,inv.path,{x:end.x+dx/dd*.3,y:end.y+dy/dd*.3});
       Object.assign(s,{kind:'warship',mission:'invasion',other:inv.nation.id,targetNation:inv.nation.id,landing:{...inv.land},targetPoint:{x:inv.anchor.x,y:inv.anchor.y},speed:.19*steam,cargoKind:null,cargoAmount:0,landed:0});
       s.hp=Math.max(s.hp||70,steam>1?110:70);n._lastInvasion=day;startBoarding(s,port,troops);return}
     // not enough men to launch: put any recruits back to work
   }
 }
 // 1b. Colony: carry settlers and a supply kit to an unclaimed shore (scarce resources, no room at home, or plain expansion).
 if(navBudget>0&&hasTech(n,'shipbuilding')){const rs=colonyReason(n);
   if(rs){const col=pickColony(n,port,rs);
     if(!col){if(n._forceColony){n._forceColony=false;log(n.name+' found no safe, unclaimed shore for a colony.')}}
     else{const crew=musterColonists(n,port,colonyCapacity(n));
       if(crew.length<4){if(n._forceColony){n._forceColony=false;log(n.name+' cannot spare enough settlers for a colony.')}}
       else{for(const [k,v] of Object.entries(rs.kit))n.stock[k]-=v;
         const end=col.path[col.path.length-1],dx=dX(col.land.x,end.x),dy=col.land.y-end.y,dd=hyW(dx,dy)||1;
         setShipPath(s,port,col.path,{x:end.x+dx/dd*.3,y:end.y+dy/dd*.3});
         Object.assign(s,{kind:'merchant',mission:'colony',other:null,targetNation:null,landing:{...col.land},targetPoint:{...col.site},speed:.13*steam,cargoKind:null,cargoAmount:0,landed:0,kit:rs.kit,colonyWhy:rs.why,colonyRes:rs.res});
         n._forceColony=false;n._nextColony=day+180;startBoarding(s,port,crew);return}}}}
 // 2. Trade: carry traders and goods to a partner's harbor and tie up at its pier.
 if(navBudget>0){
   const tr=pickTrade(n,port);
   if(tr){const ld=selectCargo(n.stock,null,true);
     if(ld.kind){
       setShipPath(s,port,tr.path,{...tr.port.berth});
       Object.assign(s,{kind:'merchant',mission:'trade',other:tr.nation.id,targetNation:null,landing:null,speed:.13*steam,cargoKind:ld.kind,cargoAmount:ld.amount,tradePort:tr.port});
       (n._shipTrade||(n._shipTrade={}))[tr.nation.id]=day;
       const traders=musterTraders(n,port);if(traders.length)startBoarding(s,port,traders);else{s.pax=[];s.state='outbound'}return}
   }
 }
 // 3. Patrol the coast while there is nothing to carry.
 const dest=openSeaWaypoint(port);
 if(dest){const pts=seaPath(port.berth,dest);if(!pts||pts.length<2)return;pts[0]={...port.berth};setPath(s,pts);s.t=0;s.dir=1;Object.assign(s,{kind:'patrol',mission:'patrol',other:null,targetNation:null,landing:null,speed:.12*steam,pax:[]});s.state='outbound'}
}
function cancelBoarding(s,n,port){refundKit(s,n);
 for(const p of s.pax){p.boardShip=null;p.aboard=null}s.pax=[];
 if(s.cargoAmount>0&&s.cargoKind){n.stock[s.cargoKind]=Math.min(999,(n.stock[s.cargoKind]||0)+s.cargoAmount)}
 s.cargoAmount=0;s.cargoKind=null;s.mission=null;s.state='idle';s.t=0;s.dir=1;s.wait=80;
}
function boardStep(s,n){
 const port=s.port;s.pax=s.pax.filter(p=>p.hp>0&&p.boardShip===s);
 const ready=s.pax.filter(p=>hyW(dX(p.x,port.land.x),p.y-port.land.y)<1.1),timeout=day-s.boardStart>400;
 if(ready.length<s.pax.length&&!timeout)return;
 // Everyone who made it to the pier climbs aboard; stragglers are left on the quay.
 for(const p of s.pax){p.boardShip=null;if(ready.includes(p))p.aboard=s}
 s.pax=ready;
 const warOk=s.mission==='invasion'?(N[s.targetNation]&&n.en.has(s.targetNation)):s.mission==='ferry'?!!n.rally:true;
 if(!warOk||s.pax.length<(s.mission==='invasion'?3:s.mission==='colony'?4:1)){for(const p of s.pax){p.aboard=null;const sp=landSpot(port.land.x,port.land.y,n.id,6);if(sp){p.x=sp.x;p.y=sp.y}}cancelBoarding(s,n,port);return}
 s.state='outbound';s.dir=1;s.t=0;s.wait=8;syncPax(s);
 if(s.mission==='invasion'){const e=N[s.targetNation];log(n.name+' troop ships set sail for '+(e?e.name:'enemy shores')+' carrying '+s.pax.length+' soldiers.')}
 else if(s.mission==='ferry')log(n.name+' ships ferry '+s.pax.length+' soldiers to the rally flag across the water.');
 else if(s.mission==='colony')log(n.name+' colony ship sets sail with '+s.pax.length+' settlers'+({scarce:' in search of '+(s.colonyRes||'resources'),crowded:' to find room to grow',expand:' to found an overseas outpost'}[s.colonyWhy]||'')+'.');
}
function syncPax(s){if(!s.pax||!s.pax.length)return;const sp=shipPos(s);for(const p of s.pax)if(p.aboard===s&&p.hp>0){p.x=sp.x;p.y=sp.y}}
function releasePaxAtSea(s){for(const p of s.pax||[]){if(p.aboard===s)p.aboard=null;p.boardShip=null}s.pax=[]}
function recallShip(s){s.dir=-1;s.state='inbound'}
function checkRecall(s,n){
 if(s.mission==='trade'){const o=N[s.other];if(!o||n.en.has(o.id)||o.en.has(n.id))recallShip(s)}
 else if(s.mission==='invasion'){const e=N[s.targetNation];if(!e||!n.en.has(e.id))recallShip(s)}
 else if(s.mission==='ferry'){if(!n.rally)recallShip(s)}
 else if(s.mission==='colony'){const o=own[(s.landing.y|0)*W+(wrapXf(s.landing.x)|0)];if(o&&o!==n.id)recallShip(s)}
}
function shipArrive(s,n){
 if(s.mission==='colony'){
   if(!s.pax.some(p=>p.aboard===s&&p.hp>0)){recallShip(s);s.wait=10;return}
   if(!foundColony(s,n)){log(n.name+' colonists found no room to settle and sail home.');recallShip(s);s.wait=10;return}
   s.state='unloading';s.wait=14;s.landed=0;return;
 }
 if(s.mission==='invasion'){
   const e=N[s.targetNation];
   if(!e||!n.en.has(e.id)||!s.pax.some(p=>p.aboard===s&&p.hp>0)){recallShip(s);s.wait=10;return}
   s.state='unloading';s.wait=14;s.landed=0;return;
 }
 if(s.mission==='ferry'){
   if(!n.rally||!s.pax.some(p=>p.aboard===s&&p.hp>0)){recallShip(s);s.wait=10;return}
   s.state='unloading';s.wait=14;s.landed=0;return;
 }
 if(s.mission==='trade'){
   const o=N[s.other],tp=o?harborPortsOf(o).find(p=>hyW(dX(p.berth.x,s.to.x),p.berth.y-s.to.y)<1.3):null;
   // A merchant can only trade at a working harbor of the partner; otherwise it turns around with its cargo.
   if(!o||!tp||n.en.has(o.id)||o.en.has(n.id)){recallShip(s);s.wait=15;return}
   const k=s.cargoKind,amt=s.cargoAmount;
   if(amt>0&&k){
     o.stock[k]=Math.min(999,(o.stock[k]||0)+amt);
     memoryOf(n,o.id).traded+=amt;memoryOf(o,n.id).traded+=amt;memoryOf(n,o.id).trust=Math.min(10,memoryOf(n,o.id).trust+.35);memoryOf(o,n.id).trust=Math.min(10,memoryOf(o,n.id).trust+.35);
     fx.push({x:tp.dock.x,y:tp.dock.y,l:10,t:'s'});
     const back=selectCargo(o.stock,k,true);s.cargoKind=back.kind;s.cargoAmount=back.amount;
   }
   // Traders step onto the pier while the ship is moored.
   for(const p of s.pax){if(p.aboard!==s||p.hp<=0)continue;const sp=landSpot(tp.land.x,tp.land.y,n.id,4,.5)||{x:tp.land.x,y:tp.land.y};p.aboard=null;p.x=sp.x;p.y=sp.y;p.boardShip=s;p.boardTo={x:tp.land.x+(R()-.5)*.8,y:tp.land.y+(R()-.5)*.8}}
   s.state='trade_wait';s.wait=70;return;
 }
 s.wait=20;recallShip(s);
}
function leaveDock(s,n){
 for(const p of s.pax){if(p.hp<=0)continue;p.boardShip=null;p.aboard=s}
 syncPax(s);recallShip(s);
}
function unloadTroop(s,n){
 while(s.pax.length&&(s.pax[0].hp<=0||s.pax[0].aboard!==s))s.pax.shift();
 const p=s.pax.shift();if(!p)return;
 const tp=s.targetPoint||s.landing,spot=landSpot(s.landing.x,s.landing.y,n.id,6)||{x:s.landing.x,y:s.landing.y};
 p.aboard=null;p.x=spot.x;p.y=spot.y;p.wt=0;p.invasionTarget=(s.mission==='ferry'||s.mission==='colony')?null:{x:tp.x,y:tp.y};if(s.mission==='colony'){p.homeId=null;p.job=null;p.jobTarget=null;p.jobUntil=0;p.carry={kind:null,amount:0}}s.landed=(s.landed||0)+1;
 fx.push({x:spot.x,y:spot.y,l:8,t:'s'});
}
function finishLanding(s,n){
 const e=N[s.targetNation];if(s.landed&&s.mission==='colony')log(n.name+' settlers ('+s.landed+') came ashore and raised the colony of '+(s.colonyName||'a new town')+'.');else if(s.landed)log(s.mission==='ferry'?n.name+' ferried '+s.landed+' soldiers to its rally point.':n.name+' landed '+s.landed+' troops on the shore near '+(e?e.name:'the enemy')+'!');
 s.landed=0;s.wait=25;recallShip(s);
}
function shipDockHome(s,n){refundKit(s,n);
 s.t=0;s.dir=1;s.state='idle';s.wait=30;
 const port=portOf(s.harbor)||s.port;
 for(const p of s.pax||[]){if(p.aboard!==s||p.hp<=0)continue;const base=port?port.land:shipPos(s),sp=landSpot(base.x,base.y,n.id,12)||{x:base.x,y:base.y};p.aboard=null;p.x=sp.x;p.y=sp.y;p.job=null;p.jobTarget=null;p.invasionTarget=null;p.wt=0}
 s.pax=(s.pax||[]).filter(p=>p.aboard===s&&p.hp>0);
 if(s.cargoAmount>0&&s.cargoKind){const rk=s.cargoKind;n.stock[rk]=Math.min(999,(n.stock[rk]||0)+s.cargoAmount);if(rk==='gold')n.tradeIncome+=s.cargoAmount;fx.push({x:s.from.x,y:s.from.y,l:6,t:'s'});s.cargoKind=null;s.cargoAmount=0}
}
// v57: landing ship loading cycle at the dock: bow door opens -> up to 3 vehicles drive aboard one by one -> door closes. Phases: idle, opening, loading, closing, loaded.
function stepLanding(s,n){const L=s.ld||(s.ld={ph:'idle',tm:0});s.veh=s.veh||[];if(L.ph==='idle'||L.ph==='opening'||L.ph==='loading'||L.ph==='closing')s.state='idle';const cand=()=>vehicles.filter(v=>v.n===n.id&&(wbIsTank(v.type)||v.type==='truck'||v.type==='car')&&v.crew!==false);
 if(L.ph==='idle'){if((day+s.id)%10===0&&n.en.size&&(n.stock.ammo||0)>=4&&s.veh.length<3&&cand().length){L.ph='opening';L.tm=0}return}
 L.tm++;
 if(L.ph==='opening'){s.kind='landing_open';if(L.tm>=30){L.ph='loading';L.tm=0}}
 else if(L.ph==='loading'){if(L.tm%40===0){const c=cand().sort((a,b)=>(wbIsTank(b.type))-(wbIsTank(a.type)))[0];if(c&&s.veh.length<3){vehicles.splice(vehicles.indexOf(c),1);s.veh.push({type:c.type,t:0});fx.push({x:shipPos(s).x,y:shipPos(s).y,l:6,t:'s'})}if(!c||s.veh.length>=3){L.ph='closing';L.tm=0}}}
 else if(L.ph==='closing'){if(L.tm>=30){s.kind='landing';L.ph='loaded';L.tm=0}}
 // v58: loaded ships sail to an enemy beach (pickInvasion/setShipPath), wait with the ramp down, then return to port. Unloading comes next.
 else if(L.ph==='loaded'){s.state='idle';if(s.veh.length&&day>=(L.nextSail||0)&&(day+s.id)%10===0&&navBudget>0){const port=portOf(s.harbor)||s.port,inv=port&&pickInvasion(n,port);
   if(inv){const end=inv.path[inv.path.length-1],dx=dX(inv.land.x,end.x),dy=inv.land.y-end.y,dd=hyW(dx,dy)||1;setShipPath(s,port,inv.path,{x:end.x+dx/dd*.3,y:end.y+dy/dd*.3});s.landing={...inv.land};s.dir=1;L.ph='sailing';L.tm=0}else L.nextSail=day+40}}
 else if(L.ph==='sailing'){s.state='outbound';s.t=Math.min(1,s.t+s.speed/(s.len||1));if(s.t>=1){L.ph='beached';L.tm=0;s.kind='landing_open'}}
 else if(L.ph==='beached'){s.state='idle';if(L.tm%30===5&&s.veh.length)unloadLanding(s,n);if(L.tm>=100){s.kind='landing';L.ph='returning';L.tm=0;s.dir=-1}}
 else if(L.ph==='returning'){s.state='inbound';s.t=Math.max(0,s.t-s.speed/(s.len||1));if(s.t<=0){s.t=0;s.dir=1;L.ph='loaded';L.nextSail=day+60}}}
// v59/v64: shared by landing ships and cargo planes: drive the next vehicle in `list` off at landing point ld. Tanks attack the nearest enemy building off-road; trucks/cars drive up and back. Landed vehicles are lost after their sortie (v.landed -> dead on return).
function landVehicle(n,ld,list){if(!ld||!list.length)return false;let best=null,bd=60;
 for(const h of Hs){if(h.hp<=0||h.ruin||!n.en.has(h.n)||h.stage<2)continue;const d=hyW(dX(h.x,ld.x),h.y-ld.y);if(d<bd&&d>2.5&&lineWalk(ld.x,ld.y+.3,h.x,h.y+.6)){bd=d;best=h}}
 if(!best)return false;const q=list.shift(),dx=dX(best.x,ld.x),dy=best.y-ld.y,k=Math.max(0,(bd-(v.stand||1.8))/bd);
 const v={n:n.id,roadRef:roadGrid,fromBuilding:null,toBuilding:best,t:0,dir:1,type:q.type,speed:wbIsTank(q.type)?.17:q.type==='truck'?.23:.34,cargoKind:null,cargoAmount:0,phase:'outbound',hp:80,homeB:null,armed:true,offroad:true,assault:wbIsTank(q.type)?best:null,landed:true};
 setPath(v,[{x:ld.x,y:ld.y+.3},{x:wrapXf(ld.x+dx*k),y:ld.y+.3+dy*k}]);vehicles.push(v);fx.push({x:ld.x,y:ld.y,l:6,t:'s'});return true}
function unloadLanding(s,n){landVehicle(n,s.landing,s.veh)}
// v64: true when the nation is at war but none of the nearest enemy buildings (within tank range) can be reached over land -> it needs sea or air transport.
function needsSea(n){if(!n.en.size||!n.cityCenter)return false;const c=n._sea;if(c&&day-c.d<40)return c.v;const cc=n.cityCenter;
 const foes=Hs.filter(h=>h.hp>0&&!h.ruin&&h.stage>=2&&n.en.has(h.n)).map(h=>[hyW(dX(h.x,cc.x),h.y-cc.y),h]).filter(a=>a[0]<70&&a[0]>3).sort((a,b)=>a[0]-b[0]).slice(0,8);
 const v=!foes.some(a=>lineWalk(cc.x,cc.y+.6,a[1].x,a[1].y+.6));n._sea={d:day,v};return v}
function stepShips(){
 navBudget=2;if(day%5===0||!dockBlock)dockRebuild();
 for(const s of ships){
   const n=N[s.n];if(!n)continue;
   if(s.wait>0){s.wait--;continue}
   if(s.crew===false){if(s.state==='idle')continue;if(s.state==='boarding'||s.state==='trade_wait'){leaveDock(s,n);continue}if(s.dir>0&&s.state!=='unloading')recallShip(s)}
   if(s.kind==='landing'||s.kind==='landing_open'){stepLanding(s,n);continue} // v57: landing ships stay in port and load vehicles; sailing comes later
   if(s.state==='idle'){if((day+s.id)%8===0)planShip(s,n);continue}
   if(s.state==='boarding'){boardStep(s,n);continue}
   if(s.state==='unloading'){if(day%2===0)unloadTroop(s,n);if(!s.pax.length)finishLanding(s,n);continue}
   if(s.state==='trade_wait'){leaveDock(s,n);continue}
   if(s.dir>0&&(day+s.id)%20===0)checkRecall(s,n);
   {const me=pathAt(s,s.t),sg=s.dir||1,hx=me.hx*sg,hy=(me.hy||0)*sg,hl=Math.hypot(hx,hy)||1;let blocked=false;
    // v95: do not sail through a ship directly ahead on the same course (open water only)
    if(s.t>.04&&s.t<.96){for(const o of ships){if(o===s||o.sunk||o._pd===undefined||day-o._pd>2)continue;const ddx=dX(o._px,me.x),ddy=o._py-me.y,dd=Math.hypot(ddx,ddy);if(dd>1.1)continue;const fwd=(ddx*hx+ddy*hy)/hl,al=(o._hx*hx+o._hy*hy)/(hl*(Math.hypot(o._hx,o._hy)||1));if(fwd>0&&al>.3){blocked=true;break}}}
    if(blocked&&(s._yd=(s._yd||0)+1)<90){s._px=me.x;s._py=me.y;s._hx=hx;s._hy=hy;s._pd=day;syncPax(s);continue}
    if(!blocked)s._yd=0}
   const dist=s.len||1;s.t+=(s.speed/dist)*s.dir;
   if(s.t>=1){s.t=1;if(s.dir>0)shipArrive(s,n);else s.dir=-1}
   else if(s.t<=0){s.t=0;shipDockHome(s,n)}
   {const p2=pathAt(s,s.t),g2=s.dir||1;s._px=p2.x;s._py=p2.y;s._hx=p2.hx*g2;s._hy=(p2.hy||0)*g2;s._pd=day}
   syncPax(s);
 }
}

// ===================== Rally points (multiple, selectable, deletable) =====================
let rallySeq=0,lastRl='';
const ralliesOf=n=>n.rallies||(n.rallies=[]);
function addRally(n,x,y){const r={id:++rallySeq,x,y};ralliesOf(n).push(r);n.rally=r;return r}
function deleteRally(n,r){if(!n||!r)return;const a=ralliesOf(n),i=a.indexOf(r);if(i>=0)a.splice(i,1);if(n.rally===r)n.rally=a.length?a[a.length-1]:null}
function selectRally(n,r){if(n&&r&&ralliesOf(n).includes(r))n.rally=r}
function renderRallies(){
 const el=$('rl');if(!el)return;const n=N[active];let h='';
 if(n){const a=ralliesOf(n);h=a.length?'<small style="display:block;margin-top:4px">Rally points (selected flag is where soldiers gather; ships ferry them across water):</small>'+a.map((r,i)=>`<span style="display:inline-flex;gap:2px;margin:2px"><button data-rsel="${r.id}" class="${n.rally===r?'on':''}">⚑ Rally ${i+1}${n.rally===r?' ✓':''}</button><button data-rdel="${r.id}" title="Delete this rally point">✕</button></span>`).join(''):'<small style="display:block;margin-top:4px">No rally points. Use the flag tool (Races tab) to plant one; click a flag to select it.</small>'}
 if(h!==lastRl){lastRl=h;el.innerHTML=h}
}
// ----- land masses: lets soldiers and ships know when a rally flag is across the water -----
let landComp=null,landCompDay=-9999;
function buildLandComp(){
 landComp=new Int32Array(W*H);landCompDay=day;let id=0;const st=[];
 for(let s0=0;s0<W*H;s0++){if(landComp[s0]||!walk((s0%W)+.5,((s0/W)|0)+.5))continue;id++;landComp[s0]=id;st.push(s0);
   while(st.length){const c=st.pop(),x=c%W,y=(c/W)|0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=wrapXf(x+dx),ny=y+dy;if(ny<0||ny>=H)continue;const k=ny*W+nx;if(landComp[k]||!walk(nx+.5,ny+.5))continue;landComp[k]=id;st.push(k)}}}
}
function compAt(x,y){if(!landComp||landComp.length!==W*H||day<landCompDay||day-landCompDay>120)buildLandComp();const xi=wrapXf(x)|0,yi=y|0;return yi<0||yi>=H?0:landComp[yi*W+xi]}
function sameLand(ax,ay,bx,by){const a=compAt(ax,ay),b=compAt(bx,by);return !a||!b||a===b}
// Soldiers whose rally flag is overseas wait at the nearest own harbor on their landmass for a ship.
function rallyHub(n,p){
 const c=compAt(p.x,p.y),k=n._hub||(n._hub={}),e=k[c];if(e&&day-e.day<60)return e.pt;
 let best=null,bd=1e9;for(const pt of harborPortsOf(n)){if(compAt(pt.land.x,pt.land.y)!==c)continue;const d=hyW(dX(pt.land.x,p.x),pt.land.y-p.y);if(d<bd){bd=d;best=pt.land}}
 k[c]={day,pt:best};return best;
}
// Beach tiles on the rally flag's landmass, nearest first.
function shoreNear(a,maxR=45){
 const rc=compAt(a.x,a.y),out=[],x0=a.x|0,y0=a.y|0;
 for(let y=Math.max(1,y0-maxR);y<=Math.min(H-2,y0+maxR);y++)for(let xu=x0-maxR;xu<=x0+maxR;xu++){const x=wrapXf(xu);
   if(compAt(x+.5,y+.5)!==rc)continue;
   for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){if(isSea(x+dx,y+dy)){out.push({d:hyW(x+.5-a.x,y+.5-a.y),land:{x:x+.5,y:y+.5},water:{x:x+dx+.5,y:y+dy+.5}});break}}}
 out.sort((p,q)=>p.d-q.d);return out;
}
function musterFerry(n,port,cap){
 const r=n.rally;if(!r)return[];const hc=compAt(port.land.x,port.land.y),d=p=>hyW(dX(p.x,port.land.x),p.y-port.land.y);
 return P.filter(p=>p.n===n.id&&p.s&&freePerson(p)&&compAt(p.x,p.y)===hc&&d(p)<32&&hyW(dX(p.x,r.x),p.y-r.y)>8).sort((a,b)=>d(a)-d(b)).slice(0,cap);
}
// Sea route to the rally flag: dock at one of our own harbors on that landmass if possible, otherwise land on the nearest beach.
function pickFerry(n,port){
 const r=n.rally;if(!r)return null;
 const hc=compAt(port.land.x,port.land.y),rc=compAt(r.x,r.y);if(!hc||!rc||hc===rc)return null;
 const f=n._ferryFail;if(f&&f.id===r.id&&day-f.day<200)return null;
 navBudget--;const from=port.berth;let best=null;
 for(const pt of harborPortsOf(n)){if(compAt(pt.land.x,pt.land.y)!==rc)continue;const path=seaPath(from,pt.berth);if(path){const len=pathLength(path)+hyW(dX(pt.land.x,r.x),pt.land.y-r.y)*.5;if(!best||len<best.len)best={path,len,land:pt.land,tail:{...pt.berth}}}}
 if(!best){let tried=0;for(const sh of shoreNear(r)){if(tried++>=5)break;const path=seaPath(from,sh.water);if(!path)continue;const end=path[path.length-1],dx=dX(sh.land.x,end.x),dy=sh.land.y-end.y,dd=hyW(dx,dy)||1;best={path,len:pathLength(path),land:sh.land,tail:{x:end.x+dx/dd*.3,y:end.y+dy/dd*.3}};break}}
 if(!best)n._ferryFail={id:r.id,day};
 return best;
}
// ===================== Bombers: keep attacking, change targets when one is destroyed =====================
const BOMB_PRIO=/Barracks|Castle|Bastion|Citadel|Arsenal|Fort|Airport|Harbor|Garage|Factory|Power Plant|Nuclear|Ironworks|Blacksmith|Watch|Research Lab|Space Administration|Spacecraft Factory|Launch Pad/;
function planePos(p){return{x:p.from.x+(dX(p.to.x,p.from.x))*p.t,y:p.from.y+(p.to.y-p.from.y)*p.t}}
function pickBombTarget(p,n,pos){
 let best=null,bs=-1e9;
 for(const h of Hs){if(h.hp<=0||h.n===n.id||!n.en.has(h.n))continue;
   const w=BOMB_PRIO.test(h.type)?3:/City Center|District|Town Hall|Capital/.test(h.type)?2:1,d=hyW(dX(h.x,pos.x),h.y-pos.y);
   let sc=w*10-d*.12+R()*3;if(planes.some(q=>q!==p&&q.n===n.id&&q.targetB===h))sc-=8;if(p.recent&&p.recent.includes(h))sc-=9;
   if(sc>bs){bs=sc;best=h}}
 return best;
}
function bomberLeg(p,from,to,stage,rw=false,toRw=false){p.from={x:from.x,y:from.y};p.to={x:to.x,y:to.y};p.t=0;p.dir=1;p.stage=stage;p.rw=rw;p.toRw=toRw}
function homeAirport(n,p){return(p.fromBuilding&&Hs.includes(p.fromBuilding)&&p.fromBuilding.n===n.id&&p.fromBuilding.stage>=2?p.fromBuilding:null)||n.hs.find(h=>h.type==='Airport'&&h.stage>=2&&Hs.includes(h))||null}
function startSortie(p,n,home){
 const o=acFrom(home),tb=pickBombTarget(p,n,o);if(!tb)return false;
 if((n.stock.ammo||0)<2)return false; // v50: bombers need ammunition from the Arms Factory
 const load=Math.min(5+(hasTech(n,'jets')?2:0),Math.floor(n.stock.ammo));n.stock.ammo-=load;p.bombsLoaded=load;
 if(p.cargoAmount>0&&p.cargoKind){n.stock[p.cargoKind]=Math.min(999,(n.stock[p.cargoKind]||0)+p.cargoAmount);p.cargoAmount=0;p.cargoKind=null}
 Object.assign(p,{sortie:true,mission:'bombing',fromBuilding:home,toBuilding:null,targetB:tb,targetNation:tb.n,runs:0,maxRuns:load,phase:null});noteTarget(p,tb);p.tRuns=0;
 bomberLeg(p,o,{x:tb.x,y:tb.y},'attack',true,false);return true;
}
function bomberReturn(p,n){
 const home=homeAirport(n,p);if(!home){p.lost=true;return}
 p.fromBuilding=home;bomberLeg(p,planePos(p),acFrom(home),'return',false,true);
}
function retargetBomber(p,n,pos){
 const nb=pickBombTarget(p,n,pos);if(!nb){bomberReturn(p,n);return}
 p.targetB=nb;p.targetNation=nb.n;noteTarget(p,nb);p.tRuns=0;bomberLeg(p,pos,{x:nb.x,y:nb.y},'attack');
}
function landBomber(p,n){
 const home=homeAirport(n,p);if(!home){p.lost=true;return}
 p.fromBuilding=home;p.runs=0;if(p.crew===false){parkPlane(p,n);return}
 if(n.en.size&&startSortie(p,n,home)){p.wait=50;return}
 const route=unitRouteFor(n);
 if(route){Object.assign(p,{sortie:false,mission:'patrol',targetB:null,targetNation:null,stage:null,toRw:false,rw:true,t:0,dir:1,wait:36});p.from=acFrom(home);p.to=route.to}
 else p.wait=60;
}
function stepBomber(p,n){
 if(p.wait>0){p.wait--;return}
 p._k=p._k||((Math.random()*20)|0);
 if(p.stage!=='return'&&(day+p._k)%20===0&&!Hs.some(h=>h.hp>0&&n.en.has(h.n))){bomberReturn(p,n);if(p.lost)return}
 const dist=Math.max(1,hyW(dX(p.to.x,p.from.x),p.to.y-p.from.y)),run=Math.min(p.rw?p.t*dist:99,p.toRw?(1-p.t)*dist:99);
 p.t+=p.speed*Math.min(1,.28+Math.abs(run)/8)/dist;if(p.t<1)return;
 p.t=1;const pos={x:p.to.x,y:p.to.y},tb=p.targetB,alive=tb&&Hs.includes(tb)&&tb.hp>0&&n.en.has(tb.n);
 if(p.stage==='attack'){
   if(alive){launchBombingRun(p);p.runs++;p.tRuns=(p.tRuns||0)+1;const dx=dX(p.to.x,p.from.x),dy=p.to.y-p.from.y,d=hyW(dx,dy)||1;bomberLeg(p,pos,{x:wrapXf(pos.x+dx/d*9),y:Math.max(2,Math.min(H-3,pos.y+dy/d*9))},'egress')}
   else retargetBomber(p,n,pos);
 }else if(p.stage==='egress'){
   if(p.runs>=p.maxRuns){bomberReturn(p,n);return}
   if(alive&&(p.tRuns||0)<2)bomberLeg(p,pos,{x:tb.x,y:tb.y},'attack');
   else{if(tb&&!alive)log(n.name+' aircraft destroyed a '+tb.type+' of '+(N[tb.n]?N[tb.n].name:'the enemy')+' and moved on to a new target.');p.tRuns=0;retargetBomber(p,n,pos)}
 }else if(p.stage==='return'){landBomber(p,n)}
}

function navalCombat(){
 // Ships can only engage nearby enemies. Bucket positions into the same coarse spatial grid used by people.
 const buckets=Array.from({length:GW*GH},()=>[]),pos=new Array(ships.length);
 for(let i=0;i<ships.length;i++){
   const s=ships[i];pos[i]=shipPos(s);s.cd=Math.max(0,(s.cd||0)-1);
   const x=Math.max(0,Math.min(GW-1,Math.floor(pos[i].x/G))),y=Math.max(0,Math.min(GH-1,Math.floor(pos[i].y/G)));
   buckets[y*GW+x].push(i);
 }
 for(let i=0;i<ships.length;i++){
   const a=ships[i],p=pos[i];if(!N[a.n]||a.sunk)continue;const gx=Math.floor(p.x/G),gy=Math.floor(p.y/G);
   for(let yy=Math.max(0,gy-1);yy<=Math.min(GH-1,gy+1);yy++)for(let xu=gx-1;xu<=gx+1;xu++)for(const j of buckets[yy*GW+(xu<0?xu+GW:xu>=GW?xu-GW:xu)]){
     if(j<=i)continue;const b=ships[j];if(b.sunk||!N[b.n]||a.n===b.n||!N[a.n].en.has(b.n))continue;const q=pos[j];if(hyW(dX(p.x,q.x),p.y-q.y)>2.7)continue;
     if(a.cd===0){const dmg=5+N[a.n].era*2+(hasTech(N[a.n],'smithing')?3:0);b.hp=(b.hp??70)-dmg;a.cd=24;tr.push([p.x,p.y,q.x,q.y,5,4]);fx.push({x:q.x,y:q.y,l:5,t:'s'});}
     if(b.cd===0){const dmg=5+N[b.n].era*2+(hasTech(N[b.n],'smithing')?3:0);a.hp=(a.hp??70)-dmg;b.cd=24;tr.push([q.x,q.y,p.x,p.y,5,4]);fx.push({x:p.x,y:p.y,l:5,t:'s'});}
     if((a.hp||0)<=0)a.sunk=true;if((b.hp||0)<=0)b.sunk=true;
   }
 }
 for(const s of ships){if(!s.sunk)continue;const p=shipPos(s);fx.push({x:p.x,y:p.y,l:20,t:'b',r:1.8});let lost=0;for(const q of s.pax||[]){if(q.aboard===s&&q.hp>0){q.hp=0;lost++}q.boardShip=null}log('A '+(s.kind==='warship'?'warship':'ship')+' of '+(N[s.n]?.name||'a nation')+' was sunk'+(lost?' with '+lost+' people aboard':'')+'.');}
 ships=ships.filter(s=>!s.sunk);
}

const SPECIAL_COST={Harbor:{wood:14,stone:6,iron:2},Garage:{wood:8,stone:5,iron:6},Airport:{wood:14,stone:12,iron:12,gold:8,oil:4},'Nuclear Plant':{stone:14,iron:12,copper:8,uranium:3,gold:8},'Arms Factory':{wood:6,stone:8,iron:10,gold:2}};
function anchorsOf(n){const a=(n.districts||[]).filter(h=>h&&Hs.includes(h));return a.length?a:(n.cityCenter?[n.cityCenter]:[])}
function siteFree(x,y,r){return !Hs.some(h=>hyW(dX(h.x,x),h.y-y)<r)}
// v65: space buildings form a remote spaceport: first one 14-28 tiles from the town, on the nation's own/unclaimed land, at least 32 tiles from every other nation's buildings; later ones cluster 5-10 tiles around it.
function spaceSite(n,type,anchors){const sp=n._spaceport,has=sp&&Hs.some(h=>h.n===n.id&&/Space Administration|Spacecraft Factory|Launch Pad/.test(h.type)),c=has?sp:anchors[0];
 for(let tries=0;tries<260;tries++){const ang=R()*Math.PI*2,rad=has?5+R()*5:14+R()*14,x=wrapXf(c.x+Math.cos(ang)*rad)|0,y=(c.y+Math.sin(ang)*rad)|0;if(y<6||y>H-5)continue;let ok=true;
  for(let yy=y-3;yy<=y+1&&ok;yy++)for(let xx=x-3;xx<=x+3;xx++){const t2=ter[yy*W+wrapXf(xx)];if(t2!==2&&t2!==3){ok=false;break}const o=own[yy*W+wrapXf(xx)];if(o&&o!==n.id){ok=false;break}}
  if(!ok||!siteFree(x+.5,y+.5,6))continue;if(Hs.some(h=>h.n!==n.id&&h.hp>0&&hyW(dX(h.x,x+.5),h.y-y-.5)<32))continue;
  if(!has)n._spaceport={x:x+.5,y:y+.5};return{x:x+.5,y:y+.5}}return null}
function findSpecialSite(n,type){
 const anchors=anchorsOf(n);if(!anchors.length)return null;
 if(type==='Launch Pad'||type==='Space Administration'||type==='Spacecraft Factory'){const r=spaceSite(n,type,anchors);if(r)return r}
 if(type==='Harbor'){let best=null,bd=1e9;
   for(const a of anchors)for(let y=Math.max(3,(a.y|0)-14);y<=Math.min(H-4,(a.y|0)+14);y++)for(let xu=(a.x|0)-14;xu<=(a.x|0)+14;xu++){const x=wrapXf(xu);
     const i=y*W+x;if(ter[i]<2||ter[i]===5||(own[i]&&own[i]!==n.id))continue;
     let dir=null;for(const [dx,dy] of [[0,1],[1,0],[-1,0],[0,-1]]){if(ter[(y+dy)*W+wrapXf(x+dx)]<2&&ter[(y+2*dy)*W+wrapXf(x+2*dx)]<2){dir={dx,dy};break}}
     if(!dir||!siteFree(x+.5,y+.5,3.2))continue;const d=hyW(dX(x,a.x),y-a.y);if(d<bd&&lineIsLand(a.x,a.y,x+.5,y+.5,n.id)){bd=d;best={x:x+.5,y:y+.5,wdir:dir}}}
   return best}
 if(type==='Launch Pad'){const a=anchors[0];for(let tries=0;tries<160;tries++){const ang=R()*Math.PI*2,rad=9+R()*12,x=(a.x+Math.cos(ang)*rad)|0,y=(a.y+Math.sin(ang)*rad)|0;if(x<8||y<6||x>W-9||y>H-5)continue;let ok=true;
     for(let yy=y-3;yy<=y+1&&ok;yy++)for(let xx=x-3;xx<=x+3;xx++){const t2=ter[yy*W+xx];if(t2!==2&&t2!==3){ok=false;break}const o=own[yy*W+xx];if(o&&o!==n.id){ok=false;break}}
     if(!ok||!siteFree(x+.5,y+.5,7))continue;return{x:x+.5,y:y+.5}}return null}
 if(type==='Airport'){const a=anchors[0];for(let tries=0;tries<120;tries++){const ang=R()*Math.PI*2,rad=7+R()*12,x=wrapXf(a.x+Math.cos(ang)*rad)|0,y=(a.y+Math.sin(ang)*rad)|0;if(y<5||y>H-5)continue;let ok=true;
     for(let yy=y-3;yy<=y+1&&ok;yy++)for(let xx=x-5;xx<=x+5;xx++){const t2=ter[yy*W+xx];if(t2!==2&&t2!==3){ok=false;break}const o=own[yy*W+xx];if(o&&o!==n.id){ok=false;break}}
     if(!ok||Hs.some(h=>h.x>x-8&&h.x<x+8&&h.y>y-5&&h.y<y+3))continue;return{x:x+.5,y:y+.5}}return null}
 for(let tries=0;tries<50;tries++){const a=anchors[R()*anchors.length|0],ang=R()*Math.PI*2,rad=3+R()*9,x=a.x+Math.cos(ang)*rad,y=a.y+Math.sin(ang)*rad,ix=wrapXf(x)|0,iy=y|0;
   if(iy<2||iy>=H-2||!walk(x,y)||ter[iy*W+ix]===5)continue;const o=own[iy*W+ix];if(o&&o!==n.id)continue;if(!siteFree(x,y,2.8))continue;return{x,y}}
 return null}

function isUnderground(i){const r=resources[i];return r===8||(ter[i]===5&&(r===2||r===3||r>=5))}
const SURVEY_TECH_FOR=r=>r===8||r===9?'geophysics':'surveying';
function surveyStep(n){
 if(!hasTech(n,'surveying')||day%12!==(n.id%12)||!n.cityCenter)return;
 const rad=hasTech(n,'geophysics')?28:hasTech(n,'assaying')?20:13,anchors=n.hs.filter(h=>Hs.includes(h));if(!anchors.length)return;
 let got=0;
 for(let t=0;t<3&&got<2;t++){const a=anchors[R()*anchors.length|0];
   for(let y=Math.max(1,(a.y|0)-rad);y<=Math.min(H-2,(a.y|0)+rad)&&got<2;y++)for(let xu=(a.x|0)-rad;xu<=(a.x|0)+rad&&got<2;xu++){const x=wrapXf(xu);
     const i=y*W+x,r=resources[i];if(!r||r===8||found[i]||resourceQty[i]<=0||!isUnderground(i))continue;
     if(!hasTech(n,SURVEY_TECH_FOR(r))||hyW(dX(x,a.x),y-a.y)>rad||R()>.1)continue;
     found[i]=n.id;dt(x,y);mountainLayerDirty=true;got++;log(n.name+' surveyors discovered '+(KIND_BY_ID[r]||'ore')+' deposits underground.')}}
}

// ===================== Underground oil lakes =====================
// Oil is never drawn: touching tiles of hidden oil merge into one lake. A nation's prospectors discover a lake once its settlements are near,
// then it builds exactly one visible oil pump per lake, which drains the lake into the nation's oil stock.
let oilLake=new Int32Array(1),oilFound=new Uint8Array(1),oilLakes=[],oilDirty=false;
function computeOilLakes(){
 if(oilLake.length!==W*H)oilLake=new Int32Array(W*H);else oilLake.fill(0);
 if(oilFound.length!==W*H)oilFound=new Uint8Array(W*H);
 oilLakes=[];
 for(let i=0;i<W*H;i++){
  if(resources[i]!==8||resourceQty[i]<=0||oilLake[i])continue;
  const lake={id:oilLakes.length+1,tiles:[],found:0,well:null,cursor:0,dry:false,cx:0,cy:0},q=[i];oilLake[i]=lake.id;
  for(let k=0;k<q.length;k++){const c=q[k],x=c%W,y=c/W|0;lake.tiles.push(c);lake.cx+=x;lake.cy+=y;if(oilFound[c])lake.found=oilFound[c];
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;const j=ny*W+nx;if(resources[j]===8&&resourceQty[j]>0&&!oilLake[j]){oilLake[j]=lake.id;q.push(j)}}}
  lake.cx/=lake.tiles.length;lake.cy/=lake.tiles.length;oilLakes.push(lake)}
 // keep existing pumps attached to the lake they stand on
 for(const h of Hs){if(h.type!=='Oil Well')continue;h.lake=null;let bd=36;for(const L of oilLakes)for(const t of L.tiles){const d=(t%W+.5-h.x)**2+((t/W|0)+.5-h.y)**2;if(d<bd){bd=d;h.lake=L}}if(h.lake)h.lake.well=h}
}
function genOilLakes(){
 oilFound=new Uint8Array(W*H);
 const count=Math.max(4,Math.round(W*H/6500)),ok=i=>ter[i]>=2&&ter[i]!==5&&!resources[i];
 for(let k=0;k<count;k++){
  let seed=-1;for(let t=0;t<80;t++){const x=3+(R()*(W-6)|0),y=3+(R()*(H-6)|0),i=y*W+x;if(ok(i)){seed=i;break}}
  if(seed<0)continue;
  const size=9+(R()*22|0),front=[seed];let placed=0;
  while(front.length&&placed<size){const j=R()*front.length|0,c=front[j];front[j]=front[front.length-1];front.pop();
   if(!ok(c))continue;resources[c]=8;resourceQty[c]=5+(R()*6|0);placed++;
   const x=c%W,y=c/W|0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(ny>1&&ny<H-2)front.push(ny*W+nx)}}
 }
 computeOilLakes();
}
function oilStep(n){
 if(!n||!n.cityCenter)return;
 // pumps drain their lake a little every few days
 if(day%6===0)for(const h of Hs){
  if(h.n!==n.id||h.type!=='Oil Well'||h.stage<3||!h.lake)continue;const L=h.lake;let tile=-1;
  for(let k=0;k<L.tiles.length;k++){L.cursor=(L.cursor+1)%L.tiles.length;const i=L.tiles[L.cursor];if(resources[i]===8&&resourceQty[i]>0){tile=i;break}}
  if(tile<0){h.hp=0;L.well=null;L.dry=true;h.lake=null;log('The oil lake pumped by '+n.name+' ran dry.');continue}
  resourceQty[tile]--;if(resourceQty[tile]<=0){resources[tile]=0;resourceQty[tile]=0}
  n.stock.oil=Math.min(999,(n.stock.oil||0)+2*(hasTech(n,'automation')?1.3:1)*(hasTech(n,'electricity')?1.15:1));fx.push({x:h.x+(R()-.5)*.4,y:h.y-.1,l:6,t:'s'})}
 if(!hasTech(n,'oildrilling')||day%9!==n.id%9||(n.adults||n.civ).length<4||Hs.length>=700)return;
 const anchors=n.hs.filter(h=>Hs.includes(h)&&!/Oil Well|Mine/.test(h.type));if(!anchors.length)return;
 const rad=hasTech(n,'geophysics')?40:26;
 for(const L of oilLakes){
  if(L.dry)continue;if(L.well&&!Hs.includes(L.well)){L.well=null}
  // discovery: someone from this nation lives or works near the hidden lake
  if(!L.found){let near=1e9;for(const a of anchors)for(const t of L.tiles){const d=hyW(t%W+.5-a.x,(t/W|0)+.5-a.y);if(d<near)near=d}
   if(near<=rad&&R()<.4){L.found=n.id;for(const t of L.tiles)oilFound[t]=n.id;log(n.name+' prospectors discovered an underground oil lake.')}
   continue}
  // exactly one pump per lake, built by the nation that found it
  if(L.found!==n.id||L.well)continue;
  const c={wood:10,stone:4,iron:6};if(!Object.entries(c).every(([k,v])=>(n.stock[k]||0)>=v))continue;
  let a0=anchors[0],ad=1e9;for(const a of anchors){const d=hyW(L.cx-a.x,L.cy-a.y);if(d<ad){ad=d;a0=a}}
  let site=-1,sd=1e9;
  for(const t of L.tiles){if(resources[t]!==8||resourceQty[t]<=0)continue;const x=t%W+.5,y=(t/W|0)+.5;if(!walk(x,y)||(own[t]&&own[t]!==n.id))continue;if(Hs.some(h=>hyW(dX(h.x,x),h.y-y)<1.6))continue;const d=hyW(dX(x,a0.x),y-a0.y);if(d<sd&&lineIsLand(a0.x,a0.y,x,y,n.id,true)){sd=d;site=t}}
  if(site<0)continue;
  Object.entries(c).forEach(([k,v])=>n.stock[k]-=v);
  const h=build((site%W)+.5,(site/W|0)+.5,n,'Oil Well');h.lake=L;h.oilTile=site;L.well=h;log(n.name+' began building an oil pump.')}
}
function drawPumpjack(h,x,y,time,n){
 const t=(time||0)/460+h.x*2.1,a=Math.sin(t)*.3,px=x-.05,py=y-.22,gy=y+.46;
 cx.fillStyle='#0d0a0c';cx.beginPath();cx.ellipse(x-.62,gy,.3,.09,0,0,7);cx.fill();
 cx.fillStyle='#3a3a42';cx.fillRect(x-.82,gy-.06,1.7,.12);cx.fillStyle='#55555e';cx.fillRect(x-.82,gy-.06,1.7,.03);
 // motor housing and crank
 cx.fillStyle='#2b2b32';cx.fillRect(x+.46,gy-.34,.38,.3);cx.fillStyle=n.css;cx.fillRect(x+.46,gy-.34,.38,.07);cx.fillStyle='#8a8f96';cx.fillRect(x+.52,gy-.2,.26,.05);
 // samson post (A frame)
 cx.strokeStyle='#6b6f74';cx.lineWidth=.09;cx.beginPath();cx.moveTo(x-.3,gy);cx.lineTo(px,py);cx.lineTo(x+.2,gy);cx.stroke();cx.beginPath();cx.moveTo(x-.18,gy-.3);cx.lineTo(x+.09,gy-.3);cx.stroke();
 // walking beam rocking on its pivot
 const lx=px-Math.cos(a)*.78,ly=py-Math.sin(a)*.78,rx=px+Math.cos(a)*.52,ry=py+Math.sin(a)*.52;
 cx.strokeStyle='#d44b3f';cx.lineWidth=.12;cx.beginPath();cx.moveTo(lx,ly);cx.lineTo(rx,ry);cx.stroke();
 cx.fillStyle='#a53a30';cx.fillRect(lx-.14,ly-.12,.2,.24);cx.fillStyle='#303037';cx.fillRect(rx-.06,ry-.04,.2,.22);
 cx.fillStyle='#e8c85a';cx.fillRect(px-.05,py-.05,.1,.1);
 // polished rod follows the horsehead
 cx.strokeStyle='#cfd3d6';cx.lineWidth=.045;cx.beginPath();cx.moveTo(lx-.04,ly+.1);cx.lineTo(lx-.04,gy-.02);cx.stroke();
}
function planMines(n){
 if(!n.cityCenter)return;
 if(day%5===0)for(const h of Hs){if(h.n!==n.id||!h.depo&&h.depo!==0||h.depo===undefined)continue;
   if(h.stage>=3&&!h._open){h._open=true;workNodesDay=-999;log(n.name+' opened a '+(h.type==='Mine'?'mine':'oil well')+'.')}
   if(h._open&&h.tiles&&h.tiles.every(i=>!resources[i]||resourceQty[i]<=0)){h.hp=0;log('A '+(h.type==='Mine'?'mine':'well')+' of '+n.name+' ran dry.')}}
 if(day%22!==(n.id*5)%22||(n.adults||n.civ).length<4||Hs.length>=700)return;
 if(Hs.filter(h=>h.n===n.id&&(h.type==='Mine'||h.type==='Oil Well')).length>=Math.min(16,2+Math.floor(n.pop/8)))return;
 const anchors=anchorsOf(n);let best=null,bd=1e9;const have={};for(const h of Hs)if(h.n===n.id&&h.type==='Mine'&&h.ore)have[h.ore]=(have[h.ore]||0)+1;
 for(const a of anchors)for(let y=Math.max(2,(a.y|0)-24);y<=Math.min(H-3,(a.y|0)+24);y++)for(let xu=(a.x|0)-24;xu<=(a.x|0)+24;xu++){const x=wrapXf(xu);
   const i=y*W+x,r=resources[i];if(!r||r===8||!found[i]||resourceQty[i]<=0||!isUnderground(i)||mineTile.has(i))continue;
   if(!hasTech(n,(r===2||r===3)?'surveying':RES_TECH[KIND_BY_ID[r]]))continue;if(own[i]&&own[i]!==n.id)continue;
   const kd=KIND_BY_ID[r],d=hyW(dX(x,a.x),y-a.y)*(1+(have[kd]||0)*.7)*((kd==='uranium'||kd==='silver')?.55:1)*((n.stock[kd]||0)>25?1.7:1);if(d<bd&&lineIsLand(a.x,a.y,x+.5,y+.5,n.id,true)&&!Hs.some(q=>q.hp>0&&!q.ruin&&Math.abs(dX(q.x,x+.5))<1.1&&Math.abs(q.y-(y+.5))<1.1)){bd=d;best={i,x,y,r}}}
 if(!best)return;
 const type=best.r===8?'Oil Well':'Mine',c=type==='Mine'?{wood:8,stone:6}:{wood:10,stone:4,iron:6};
 if(!Object.entries(c).every(([k,v])=>(n.stock[k]||0)>=v))return;
 Object.entries(c).forEach(([k,v])=>n.stock[k]-=v);
 const h=build(best.x+.5,best.y+.5,n,type);h.depo=best.i;h.ore=KIND_BY_ID[best.r];h.tiles=[];
 for(let yy=best.y-2;yy<=best.y+2;yy++)for(let xu=best.x-2;xu<=best.x+2;xu++){const xx=wrapXf(xu),j=yy*W+xx;if(yy>0&&yy<H&&resources[j]&&found[j]&&isUnderground(j)&&!mineTile.has(j)&&(resources[j]===8)===(best.r===8)){mineTile.set(j,h);h.tiles.push(j)}}
 log(n.name+' began digging a '+(type==='Mine'?'mine':'well')+' at a discovered '+KIND_BY_ID[best.r]+' deposit.');
}
function planSpecials(n){
 if(!n.cityCenter||day<(n.nextSpecial||0)||(n.adults||n.civ).length<4||Hs.length>=700)return;
 const have=t=>Hs.filter(h=>h.n===n.id&&h.type===t).length,wants=[];
 if(hasTech(n,'shipbuilding')&&have('Harbor')<1+Math.floor(anchorsOf(n).length/3))wants.push('Harbor');
 if(hasTech(n,'engine')&&have('Garage')<1+(n.pop>90?1:0))wants.push('Garage');
 if(hasTech(n,'engine')&&have('Arms Factory')<1+(n.pop>140?1:0))wants.push('Arms Factory');
 if(hasTech(n,'aviation')&&have('Airport')<1)wants.push('Airport');
 if(hasTech(n,'nuclear')&&have('Nuclear Plant')<1)wants.push('Nuclear Plant');
 if(hasTech(n,'rocketry')&&have('Space Administration')<1+(n.pop>100?1:0))wants.push('Space Administration');
 if(hasTech(n,'rocketry')&&Hs.some(h=>h.n===n.id&&h.type==='Space Administration'&&h.stage>=2)&&have('Spacecraft Factory')<1)wants.push('Spacecraft Factory');
 if(hasTech(n,'spaceflight')&&have('Spacecraft Factory')>=1&&have('Launch Pad')<1+(n.pop>140?1:0))wants.push('Launch Pad');
 for(const type of wants){const c=SPECIAL_COST[type];if(!Object.entries(c).every(([k,v])=>(n.stock[k]||0)>=v))continue;
   const site=findSpecialSite(n,type);if(!site){n.nextSpecial=day+40;continue}
   Object.entries(c).forEach(([k,v])=>n.stock[k]-=v);const h=build(site.x,site.y,n,type);
   if(site.wdir)h.wdir=site.wdir;
   if(type==='Airport'){h.rw={x0:h.x-5,x1:h.x+5};const cx0=h.x|0,cy0=h.y|0;for(let yy=cy0-3;yy<=cy0+1;yy++)for(let xx=cx0-5;xx<=cx0+5;xx++){const i=yy*W+xx;if(resources[i]){resources[i]=0;resourceQty[i]=0;treeVariant[i]=0}dt(xx,yy)}clearTreesRect(cx0-5,cy0-3,cx0+5,cy0+1);workNodesDay=-999}
   if(type==='Launch Pad'){const cx0=h.x|0,cy0=h.y|0;clearTreesRect(cx0-3,cy0-3,cx0+3,cy0+1);workNodesDay=-999}
   log(n.name+' began building a '+type+'.');n.nextSpecial=day+30;return}
 n.nextSpecial=day+20;
}
function harborPort(n){const h=n.hs.find(q=>q.type==='Harbor'&&q.stage>=2&&Hs.includes(q)&&q.wdir);if(!h)return null;let wx=h.x+h.wdir.dx,wy=h.y+h.wdir.dy;for(let k=0;k<3;k++){const nx=wx+h.wdir.dx,ny=wy+h.wdir.dy;if(ny>1&&ny<H-1&&ter[(ny|0)*W+(wrapXf(nx)|0)]<2){wx=nx;wy=ny}else break}return{land:{x:h.x,y:h.y},water:{x:wx,y:wy},dock:{x:h.x+h.wdir.dx,y:h.y+h.wdir.dy}}}
function acFrom(h){return h&&h.rw?{x:h.rw.x0+.6,y:h.y}:{x:h.x,y:h.y}}

function noteTarget(p,t){const r=p.recent||(p.recent=[]);r.push(t);if(r.length>4)r.shift()}
// After finishing a run, a road vehicle picks a fresh destination (tanks head for the front line in wartime).
function repickVehicle(v,n){
 if(!n||!roadGrid)return;
 const start=v.fromBuilding&&Hs.includes(v.fromBuilding)&&v.fromBuilding.n===n.id?v.fromBuilding:(n.cityCenter&&Hs.includes(n.cityCenter)?n.cityCenter:n.hs[0]);if(!start)return;
 const recent=v.recent||(v.recent=[]),ok=h=>h&&Hs.includes(h)&&h!==start&&hyW(dX(h.x,start.x),h.y-start.y)>1.5;
 let cands=n.hs.filter(h=>ok(h)&&!recent.includes(h));
 if(!cands.length){recent.length=0;cands=n.hs.filter(ok)}
 if(!cands.length)return;
 v.armed=false;v.offroad=false;v.assault=null;
 if(wbIsTank(v.type)&&n.en.size&&(n.stock.ammo||0)>=2){const foes=Hs.filter(h=>h.hp>0&&n.en.has(h.n)); // v53: tanks only deploy to the front with ammo (2 per deployment)
   if(foes.length){n.stock.ammo-=2;v.armed=true;const fd=h=>{let m=1e9;for(const f of foes){const d=hyW(dX(f.x,h.x),f.y-h.y);if(d<m)m=d}return m};cands=cands.map(h=>[fd(h),h]).sort((a,b)=>a[0]-b[0]).slice(0,4).map(a=>a[1])}}
 if(v.armed&&tankAssault(v,n,start))return;
 cands.sort(()=>R()-.5);
 for(const h of cands.slice(0,5)){const pts=roadPathBetween(start,h);if(pts){setPath(v,pts);v.fromBuilding=start;v.toBuilding=h;v.roadRef=roadGrid;recent.push(h);if(recent.length>4)recent.shift();return}}
}
// v54: armed tanks leave the roads and drive the shortest straight line to the nearest enemy building, unless water or mountains are in the way.
function lineWalk(x1,y1,x2,y2){const d=hyW(dX(x2,x1),y2-y1),st=Math.max(2,Math.ceil(d*2));for(let j=0;j<=st;j++){const t=j/st;if(!walk(x1+dX(x2,x1)*t,y1+(y2-y1)*t))return false}return true}
function tankAssault(v,n,start){let best=null,bd=70;for(const h of Hs){if(h.hp<=0||h.ruin||!n.en.has(h.n)||h.stage<2)continue;const d=hyW(dX(h.x,start.x),h.y-start.y);if(d<bd&&d>3&&lineWalk(start.x,start.y+.6,h.x,h.y+.6)){bd=d;best=h}}
 if(!best)return false;const dx=dX(best.x,start.x),dy=best.y-start.y,k=Math.max(0,(bd-1.8)/bd);
 setPath(v,[{x:start.x,y:start.y+.6},{x:wrapXf(start.x+dx*k),y:start.y+.6+dy*k}]);v.fromBuilding=start;v.toBuilding=best;v.offroad=true;v.assault=best;return true}
function assaultHit(v){const h=v.assault,n=N[v.n];v.assault=null;if(!h||!n||!Hs.includes(h)||h.hp<=0)return;const en=N[h.n];h.hp-=(18+n.era*5)*(v.mul||1)*(en&&hasTech(en,'fortification')?.58:1);if(h.hp<0)h.hp=0;fx.push({x:h.x,y:h.y,l:12,t:'b',r:1.5})}
function pickPatrolDest(n,from,avoid){
 const cands=n.hs.filter(h=>Hs.includes(h)&&h!==avoid&&hyW(dX(h.x,from.x),h.y-from.y)>4);
 if(cands.length&&R()<.7){const h=cands[R()*cands.length|0];return{x:h.x,y:h.y,b:h}}
 for(let k=0;k<20;k++){const a=R()*6.283,r=8+R()*18,x=from.x+Math.cos(a)*r,y=from.y+Math.sin(a)*r;if(y>2&&y<H-2)return{x,y,b:null}}
 return null;
}
// After landing, a non-bombing aircraft picks a new cargo airport or patrol destination instead of repeating the same leg.
function repickPlane(p,n){
 if(!n)return;const home=homeAirport(n,p);if(!home)return;
 const origin=acFrom(home),all=n.hs.filter(h=>h.type==='Airport'&&h.stage>=2&&Hs.includes(h)&&h!==home);
 let aps=all.filter(h=>h!==p.lastDest);if(!aps.length)aps=all;
 let cargo=false,dest,destB=null;
 if(aps.length&&R()<.5){destB=aps[R()*aps.length|0];dest=acFrom(destB);cargo=true}
 else{const q=pickPatrolDest(n,origin,p.lastDest);if(!q)return;dest={x:q.x,y:q.y};destB=q.b}
 if(cargo){if(!(p.cargoAmount>0)){const ld=selectCargo(n.stock,null,true);p.cargoKind=ld.kind;p.cargoAmount=ld.amount}p.mission='cargo';p.toBuilding=destB;p.toRw=true;p.phase='outbound'}
 else{if(p.cargoAmount>0&&p.cargoKind)n.stock[p.cargoKind]=Math.min(999,(n.stock[p.cargoKind]||0)+p.cargoAmount);p.cargoAmount=0;p.cargoKind=null;p.mission='patrol';p.toBuilding=null;p.toRw=false}
 p.sortie=false;p.targetB=null;p.targetNation=null;p.stage=null;p.fromBuilding=home;p.rw=true;p.from=origin;p.to=dest;p.t=0;p.dir=1;p.lastDest=destB;
}
// ===== Operators: every vehicle, aircraft and ship needs a crew member from the adult/soldier population =====
const OPERATOR_SHARE=.5;
function operatorCap(n){return Math.floor(((n.adults?n.adults.length:0)+(n.sol||0))*OPERATOR_SHARE)}
function assetCount(n){let c=0;for(const v of vehicles)if(v.n===n.id)c++;for(const v of planes)if(v.n===n.id)c++;for(const v of ships)if(v.n===n.id)c++;return c}
function crewFree(n){return operatorCap(n)>assetCount(n)}
// Assets beyond the number of available operators lose their crew and head home to park.
function assignCrews(){
 const by=new Map(),add=a=>{let e=by.get(a.n);if(!e)by.set(a.n,e=[]);e.push(a)};
 vehicles.forEach(add);planes.forEach(add);ships.forEach(add);
 for(const [id,arr] of by){const n=N[id];if(!n)continue;const cap=operatorCap(n);arr.sort((a,b)=>(a.crew===false)-(b.crew===false));arr.forEach((a,i)=>{a.crew=i<cap})}
}
// Unique parking slot per asset inside its dock / lot / ramp.
function assignSlots(){
 const fix=(list,key)=>{const g=new Map();for(const a of list){const k=key(a);if(!k)continue;let e=g.get(k);if(!e)g.set(k,e=[]);e.push(a)}
  for(const e of g.values()){const used=new Set();for(const a of e){if(a.slot!==undefined&&!used.has(a.slot))used.add(a.slot);else a.slot=undefined}let i=0;for(const a of e)if(a.slot===undefined){while(used.has(i))i++;a.slot=i;used.add(i)}}};
 fix(vehicles,v=>v.homeB);fix(planes,p=>p.fromBuilding&&p.fromBuilding.type==='Airport'&&p.fromBuilding.rw?p.fromBuilding:null);fix(ships,s=>s.harbor&&s.harbor.wdir?s.harbor:null);
}
const dockSlot=(h,i)=>{const d=h.wdir,pr=pierOf(h),col=i>>1,al=1.45+(col%pr.cap)*1.25,lat=(i&1?1:-1)*(1.25+Math.floor(col/pr.cap)*1.4);return{x:h.x+al*d.dx-lat*d.dy,y:h.y+al*d.dy+lat*d.dx}};
const lotSlot=(h,i)=>({x:h.x-1.9+(i%5)*.95,y:h.y+1.7+((i/5)|0)*.72});
const rampSlot=(h,i)=>({x:h.rw.x0+2.2+(i%4)*1.8,y:h.y+2.15+((i/4)|0)*1.4});
function garageOf(v,n){const h=v.homeB;if(h&&Hs.includes(h)&&h.n===n.id&&h.stage>=2)return h;return n.hs.find(g=>(g.type==='Garage'||g.type==='Factory')&&g.stage>=2&&Hs.includes(g))||null}
function beginParkReturn(v,n){
 v.dir=1;if(v.cargoAmount>0&&v.cargoKind&&n){n.stock[v.cargoKind]=Math.min(999,(n.stock[v.cargoKind]||0)+v.cargoAmount)}v.cargoAmount=0;v.cargoKind=null;v.phase='outbound';
 const hb=n?garageOf(v,n):null,pts=hb?roadPathBetween(v.pts[0],hb):null;
 if(pts){setPath(v,pts);v.t=0;v.parkState='returning';v.homeB=hb}else{v.parkState='parked';v.homeB=null}
}
function resumeVehicle(v){
 const n=N[v.n];v.parkState=null;v.t=0;v.dir=1;const hb=n&&garageOf(v,n)||v.homeB;
 if(hb){v.homeB=hb;v.fromBuilding=hb;setPath(v,[{x:hb.x,y:hb.y},{x:hb.x+.05,y:hb.y}]);repickVehicle(v,n)}
}
function parkVehicleStep(v){
 const step=v.speed/(v.len||1);
 if(v.parkState==='parked'){if(v.crew!==false){resumeVehicle(v);return false}return true}
 if(v.parkState==='returning'){v.t+=step;if(v.t>=1){v.t=1;v.parkState='parked'}return true}
 if(v.t>0){v.dir=-1;v.t-=step;if(v.t<=0){v.t=0;beginParkReturn(v,N[v.n])}return true}
 beginParkReturn(v,N[v.n]);return true;
}
// v61: cargo plane at its airport: ramp opens -> up to 3 vehicles drive aboard one by one -> ramp closes. Phases: idle, opening, loading, closing, loaded (flight comes later).
function stepAirlift(p,n){const L=p.ld||(p.ld={ph:'idle',tm:0});p.veh=p.veh||[];if(L.ph!=='flying'&&L.ph!=='landed'&&L.ph!=='returning'){p.t=0;p.dir=1}
 if(!p.fromBuilding||!Hs.includes(p.fromBuilding)||p.fromBuilding.hp<=0){p.lost=true;return}
 const cand=()=>vehicles.filter(v=>v.n===n.id&&(wbIsTank(v.type)||v.type==='truck'||v.type==='car')&&v.crew!==false);
 if(L.ph==='idle'){const k=p._k||(p._k=(Math.random()*10)|0);if((day+k)%10===0&&n.en.size&&(n.stock.ammo||0)>=4&&p.veh.length<3&&cand().length){L.ph='opening';L.tm=0;p.ramp=true}return}
 L.tm++;
 if(L.ph==='opening'){if(L.tm>=30){L.ph='loading';L.tm=0}}
 else if(L.ph==='loading'){if(L.tm%40===0){const c=cand().sort((a,b)=>(wbIsTank(b.type))-(wbIsTank(a.type)))[0];if(c&&p.veh.length<3){vehicles.splice(vehicles.indexOf(c),1);p.veh.push({type:c.type,t:0});fx.push({x:p.from.x-1,y:p.from.y,l:6,t:'s'})}if(!c||p.veh.length>=3){L.ph='closing';L.tm=0}}}
 else if(L.ph==='closing'){if(L.tm>=30){p.ramp=false;L.ph='loaded';L.tm=0}}
 // v62: loaded plane flies to a field near the nearest enemy building, lands, waits with the ramp down, then flies home. Unloading comes next.
 else if(L.ph==='loaded'){if(p.veh.length&&day>=(L.nextFly||0)&&(day+(p._k||0))%10===0){const fr=acFrom(p.fromBuilding);let tb=null,bd=150;for(const h of Hs){if(h.hp<=0||h.ruin||h.stage<2||!n.en.has(h.n))continue;const d=hyW(dX(h.x,fr.x),h.y-fr.y);if(d<bd&&d>14){bd=d;tb=h}}
   let pt=null;if(tb)for(let i=0;i<40&&!pt;i++){const a=R()*6.283,r=7+R()*5,x=wrapXf(tb.x+Math.cos(a)*r),y=tb.y+Math.sin(a)*r;if(y>3&&y<H-3&&walk(x,y))pt={x,y}}
   if(pt){p.from=fr;p.to=pt;p.rw=true;p.toRw=true;p.t=0;p.dir=1;p.landing=pt;L.ph='flying';L.tm=0}else L.nextFly=day+40}}
 else if(L.ph==='flying'){const d=Math.max(1,hyW(dX(p.to.x,p.from.x),p.to.y-p.from.y));p.t=Math.min(1,p.t+p.speed/d);if(p.t>=1){L.ph='landed';L.tm=0;p.ramp=true}}
 else if(L.ph==='landed'){if(L.tm%30===5&&p.veh.length)landVehicle(n,p.landing,p.veh);if(L.tm>=100){p.ramp=false;L.ph='returning';L.tm=0;p.dir=-1}}
 else if(L.ph==='returning'){const d=Math.max(1,hyW(dX(p.to.x,p.from.x),p.to.y-p.from.y));p.t=Math.max(0,p.t-p.speed/d);if(p.t<=0){p.t=0;p.dir=1;L.ph='loaded';L.nextFly=day+60}}}
function parkPlane(p,n){
 const home=homeAirport(n,p);if(!home){p.lost=true;return}
 if(p.cargoAmount>0&&p.cargoKind)n.stock[p.cargoKind]=Math.min(999,(n.stock[p.cargoKind]||0)+p.cargoAmount);
 const o=acFrom(home);Object.assign(p,{parked:true,sortie:false,mission:'patrol',targetB:null,targetNation:null,stage:null,cargoKind:null,cargoAmount:0,toBuilding:null,toRw:false,rw:true,fromBuilding:home,from:o,to:{x:o.x+3,y:o.y},t:0,dir:1,wait:0});
}
function unparkPlane(p,n){p.parked=false;p.wait=24;repickPlane(p,n)}
// Drawing: smoothly blend a moving asset into / out of its parking slot.
function lotShift(v){const h=v.homeB;if(!h||v.slot===undefined||!(h.hp>0)||!v.pts)return null;const S=lotSlot(h,v.slot);let b=0,o;
 if(v.parkState){o=v.pts[v.pts.length-1];b=Math.max(0,Math.min(1,1-(1-v.t)*(v.len||1)/2.5))}
 else{o=v.pts[0];if(hyW(dX(o.x,h.x),o.y-h.y)<.05)b=Math.max(0,1-v.t*(v.len||1)/2.5)}
 return b>0?{x:(dX(S.x,o.x))*b,y:(S.y-o.y)*b}:null}
// Docked ships leave/arrive along the open side lane of the pier (never over it): slot -> lane end beside the berth -> real sea path.
function dockShift(s){const h=s.harbor;if(!h||s.slot===undefined||!h.wdir||!(h.hp>0)||!s.pts)return null;const len=s.len||1,dist=s.t*len;
 const S=dockSlot(h,s.slot),O=s.pts[0],d=h.wdir,vx=dX(S.x,O.x),vy=S.y-O.y,A=vx*d.dx+vy*d.dy,lx=vx-A*d.dx,ly=vy-A*d.dy,T={x:O.x+lx,y:O.y+ly},l1=hyW(lx,ly),l2=Math.abs(A),Lp=Math.max(.5,l1+l2),D0=Math.min(Lp,6,len*.45),ramp=Math.max(.3,Math.min(2.5,len*.25));if(dist>D0+ramp)return null;const f=Math.min(1,dist/D0),m=f*Lp;
 let rx,ry;if(m<=l2){const k=m/(l2||1);rx=S.x+(dX(T.x,S.x))*k;ry=S.y+(T.y-S.y)*k}else{const k=(m-l2)/(l1||1);rx=T.x+(dX(O.x,T.x))*k;ry=T.y+(O.y-T.y)*k}
 const g=Math.max(0,Math.min(1,(dist-D0)/ramp)),p=pathAt(s,s.t);return{x:rx+g*(dX(p.x,O.x))-p.x,y:ry+g*(p.y-O.y)-p.y}}
function rampShift(p){const h=p.fromBuilding;if(!h||!h.rw||p.slot===undefined||!(h.hp>0))return null;const S=rampSlot(h,p.slot),o=acFrom(h),dist=Math.max(1,hyW(dX(p.to.x,p.from.x),p.to.y-p.from.y));let b=0;
 if(p.rw&&hyW(dX(p.from.x,o.x),p.from.y-o.y)<.05)b=Math.max(b,1-p.t*dist/3.5);
 if(p.toRw&&hyW(dX(p.to.x,o.x),p.to.y-o.y)<.05)b=Math.max(b,1-(1-p.t)*dist/3.5);
 b=Math.min(1,b);return b>0?{x:(dX(S.x,o.x))*b,y:(S.y-o.y)*b}:null}
function stepMobileAssets(){
 if(day%3===0){assignCrews();assignSlots()}
 // Retarget existing aircraft and ships when diplomacy turns into war.
 if(day%40===0){
   for(const p of planes){const n=N[p.n];if(!n||p.sortie||p.parked||p.crew===false||p.t>.01||p.dir<0)continue;const home=n.hs.find(h=>h.type==='Airport'&&h.stage>=2)||null;if(home&&n.en.size&&Hs.some(h=>h.hp>0&&n.en.has(h.n))){if(startSortie(p,n,home))continue}else if(!n.en.size&&p.mission==='bombing'&&home){const route=unitRouteFor(n);if(route){p.from=acFrom(home);p.to=route.to;p.toRw=false;p.targetNation=null;p.mission='patrol';p.t=0;p.dir=1;}}}

 }
 // Deploy vehicles, aircraft, and ships according to the nation's technology, roads, ports and actual stocks.
 if(day%160===0||window.WB_ORDER){for(const n of N){if(!n||!n.cityCenter)continue;if(window.WBNation&&!WBNation.deployOk(n))continue;
   const route=unitRouteFor(n),rr=roadRouteFor(n),mineVehicles=vehicles.filter(v=>v.n===n.id).length;
   const garages=n.hs.filter(h=>(h.type==='Garage'||h.type==='Factory')&&h.stage>=2&&Hs.includes(h)),garage=garages[0],engine=hasTech(n,'engine');if((!window.WBNation||WBNation.allow(n,'vehicle'))&&rr&&garage&&(engine||hasTech(n,'steam'))&&mineVehicles<Math.min(14,2+garages.length*3)&&vehicles.length<240&&n.stock.wood>=5&&n.stock.iron>=4&&(!engine||n.stock.oil>=1)&&n.hs.length>=2&&crewFree(n)){
     const trucksNow=vehicles.filter(v=>v.n===n.id&&v.type==='truck').length;const type=(window.WB_ORDER&&window.WB_ORDER.kind)?window.WB_ORDER.kind:(engine&&n.en.size&&hasTech(n,'aviation')&&mineVehicles>=4?'tank':trucksNow<Math.min(4,1+Math.floor(n.pop/35))?'truck':engine?'car':'truck');
     const load=type==='truck'?selectCargo(n.stock,null,true):{kind:null,amount:0};
     let vpts=garage!==rr.start?roadPathBetween(garage,rr.building):null;if(!vpts)vpts=rr.pts;const v={n:n.id,roadRef:roadGrid,fromBuilding:rr.start,toBuilding:rr.building,t:0,dir:1,type,speed:type==='tank'?.17:type==='truck'?.23:.34,cargoKind:load.kind,cargoAmount:load.amount,phase:'outbound',hp:80,homeB:garage};
     setPath(v,vpts);vehicles.push(v);n.stock.wood=Math.max(0,n.stock.wood-.45);n.stock.iron=Math.max(0,n.stock.iron-.35);if(engine)n.stock.oil=Math.max(0,n.stock.oil-.5);
   }
   const airports=n.hs.filter(h=>h.type==='Airport'&&h.stage>=2&&Hs.includes(h)),airport=airports.length>0,aircraft=planes.filter(v=>v.n===n.id).length;
   if((!window.WBNation||WBNation.allow(n,'plane'))&&route&&hasTech(n,'aviation')&&airport&&aircraft<Math.min(10,3+airports.length*3)&&planes.length<120&&n.stock.iron>=1&&n.stock.oil>=1&&crewFree(n)){
     const home=n.hs.find(h=>h.type==='Airport'&&h.stage>=2)||null;const target=n.en.size>0&&Hs.some(h=>h.hp>0&&n.en.has(h.n));
     const to=route.to;
     const destAp=!target?airports.find(a=>a!==home):null;const pl={n:n.id,from:acFrom(home),rw:true,to,toRw:false,t:0,dir:1,wait:12,fromBuilding:home,speed:hasTech(n,'jets')?.95:.62,mission:'patrol',targetNation:null,hp:45};if(destAp){pl.to=acFrom(destAp);pl.toRw=true;pl.toBuilding=destAp;pl.mission='cargo';const ld=selectCargo(n.stock,null,true);pl.cargoKind=ld.kind;pl.cargoAmount=ld.amount;pl.phase='outbound'}if(target)startSortie(pl,n,home);planes.push(pl);n.stock.iron=Math.max(0,n.stock.iron-.7);n.stock.oil=Math.max(0,n.stock.oil-.8);n.stock.gold=Math.max(0,n.stock.gold-.4);
   }
   if((!window.WBNation||WBNation.allow(n,'auto'))&&airport&&hasTech(n,'aviation')&&n.en.size&&needsSea(n)&&(n.stock.ammo||0)>=6&&n.stock.iron>=5&&n.stock.oil>=3&&!planes.some(v=>v.n===n.id&&v.mission==='airlift')&&!ships.some(v=>v.n===n.id&&(v.kind==='landing'||v.kind==='landing_open'))&&planes.length<120&&crewFree(n)){ // v61: one cargo plane per nation at war without a landing ship
     const home=airports[0],fr=acFrom(home);planes.push({n:n.id,from:fr,rw:true,to:{x:fr.x+1,y:fr.y},toRw:false,t:0,dir:1,wait:12,fromBuilding:home,speed:.5,mission:'airlift',targetNation:null,hp:60,ramp:false,veh:[]});n.stock.iron-=5;n.stock.oil-=3;log(n.name+' commissioned a cargo plane.');
   }
   const harbors=harborPortsOf(n),ownShips=ships.filter(v=>v.n===n.id).length;
   if((!window.WBNation||WBNation.allow(n,'ship'))&&harbors.length&&hasTech(n,'shipbuilding')&&ownShips<Math.min(9,2+3*harbors.length)&&ships.length<180&&n.stock.wood>=1&&crewFree(n)){
     const load=h=>ships.filter(v=>v.n===n.id&&v.harbor===h).length,port=harbors.sort((a,b)=>load(a.h)-load(b.h))[0],steam=hasTech(n,'steamships');
     const shp={id:++shipSeq,n:n.id,harbor:port.h,port,state:'idle',mission:null,kind:'patrol',other:null,targetNation:null,landing:null,pax:[],cargoKind:null,cargoAmount:0,t:0,dir:1,speed:.12*(steam?1.5:1),hp:steam?110:70,cd:0,wait:10};
     setPath(shp,[{...port.berth},{x:port.berth.x+port.h.wdir.dx*.02,y:port.berth.y+port.h.wdir.dy*.02}]);ships.push(shp);n.stock.wood=Math.max(0,n.stock.wood-.6);
   }
   if((!window.WBNation||WBNation.allow(n,'auto'))&&harbors.length&&hasTech(n,'engine')&&n.en.size&&needsSea(n)&&(n.stock.ammo||0)>=10&&n.stock.iron>=6&&n.stock.oil>=2&&!ships.some(v=>v.n===n.id&&(v.kind==='landing'||v.kind==='landing_open'))&&ships.length<180&&crewFree(n)){ // v56: one landing ship per nation at war
     const port=harbors[harbors.length>1?1:0];
     const lsh={id:++shipSeq,n:n.id,harbor:port.h,port,state:'idle',mission:null,kind:'landing',other:null,targetNation:null,landing:null,pax:[],cargoKind:null,cargoAmount:0,t:0,dir:1,speed:.16,hp:140,cd:0,wait:10};
     setPath(lsh,[{...port.berth},{x:port.berth.x+port.h.wdir.dx*.02,y:port.berth.y+port.h.wdir.dy*.02}]);ships.push(lsh);n.stock.iron-=6;n.stock.oil-=2;log(n.name+' launched a landing ship.');
   }
 }}
 // Move each asset. Endpoint events perform real loading/unloading, bombing, and troop landings.
 for(const v of vehicles){if(!N[v.n])continue;if(v.parkState==='parked'&&v.crew===false){v.roadRef=roadGrid}else if(!v.offroad&&v.roadRef!==roadGrid){const ok=v.pts.slice(1,-1).every(p=>roadGrid&&roadGrid[(p.y|0)*W+(p.x|0)]);if(ok)v.roadRef=roadGrid;else{const np=roadPathBetween(v.pts[0],v.pts[v.pts.length-1]);if(np){setPath(v,np);v.roadRef=roadGrid}else{v.dead=true;continue}}}if((v.parkState||v.crew===false)&&parkVehicleStep(v))continue;const oldT=v.t,dist=v.len||1,vp0=(!v.offroad&&roadGrid)?pathAt(v,v.t):null,hwB=vp0&&roadGrid[(vp0.y|0)*W+(wrapXf(vp0.x)|0)]===3?1.6:1;v.t+=(v.speed*hwB/dist)*v.dir; // v68: +60% speed on paved highway tiles
if(v.t>=1){v.t=1;v.dir=-1;if(v.assault&&oldT<1)assaultHit(v);if(v.type==='truck'&&oldT<1&&v.phase==='outbound')truckTransferAtOutpost(v);}
   if(v.t<=0){v.t=0;v.dir=1;if(v.type==='truck'&&oldT>0)truckTransferAtCapital(v);if(oldT>0){if(v.landed)v.dead=true;else repickVehicle(v,N[v.n])}}
 }
 for(const p of planes){if(!N[p.n])continue;
   if(p.mission==='airlift'){stepAirlift(p,N[p.n]);continue}
   if(p.parked){if(p.crew!==false)unparkPlane(p,N[p.n]);continue}
   if(p.crew===false){if(p.sortie){if(p.stage!=='return'){bomberReturn(p,N[p.n]);if(p.lost)continue}}else if(p.t<=.001&&p.dir>0){parkPlane(p,N[p.n]);continue}else if(p.dir>0&&p.t>0)p.dir=-1}
   if(p.sortie){stepBomber(p,N[p.n]);continue}
   // A cargo flight whose destination airport was lost turns into a patrol and returns its goods.
   if(p.mission==='cargo'&&p.toBuilding&&!Hs.includes(p.toBuilding)){const n0=N[p.n];if(p.cargoAmount>0&&p.cargoKind)n0.stock[p.cargoKind]=Math.min(999,(n0.stock[p.cargoKind]||0)+p.cargoAmount);p.cargoAmount=0;p.cargoKind=null;p.mission='patrol';p.toRw=false;p.toBuilding=null}
   if(p.wait>0){p.wait--;continue}
   const oldT=p.t,dist=Math.max(1,hyW(dX(p.to.x,p.from.x),p.to.y-p.from.y)),run=Math.min(p.rw?p.t*dist:99,p.toRw?(1-p.t)*dist:99);p.t+=(p.speed*Math.min(1,.28+Math.abs(run)/8)/dist)*p.dir;
   // Landing: aircraft touch down and sit on the runway to unload / load before flying again.
   if(p.t>=1){p.t=1;p.dir=-1;if(p.toRw){p.wait=36;if(p.mission==='cargo')truckTransferAtOutpost(p)}else if(oldT<1&&p.mission==='bombing'&&p.targetNation&&N[p.targetNation]&&N[p.n].en.has(p.targetNation))launchBombingRun(p);}
   if(p.t<=0){p.t=0;p.dir=1;p.wait=36;if(p.mission==='cargo')truckTransferAtCapital(p);{const n1=N[p.n],hm=n1&&n1.hs.find(h=>h.type==='Airport'&&h.stage>=2&&Hs.includes(h));if(p.crew===false)parkPlane(p,n1);else if(!(hm&&n1.en.size&&startSortie(p,n1,hm)))repickPlane(p,n1)}}}
 stepShips();
 stepBombs();navalCombat();
 vehicles=vehicles.filter(v=>N[v.n]&&!v.dead);planes=planes.filter(v=>N[v.n]&&!v.lost);ships=ships.filter(v=>{if(N[v.n]&&!v.disband)return true;releasePaxAtSea(v);return false});
}
function mobileCounts(n){return {vehicles:vehicles.filter(v=>v.n===n.id).length,planes:planes.filter(v=>v.n===n.id).length,ships:ships.filter(v=>v.n===n.id).length}}

let GRV=[];const GRAVE_BODY=420,GRAVE_TTL=3600,GRAVE_MAX=160;
function addGrave(p){if(!p||p.aboard||GRV.length>=GRAVE_MAX)return;const x=p.x,y=p.y;if(!(x>=0)||!(y>=1)||y>=H-1||ter[(y|0)*W+(wrapXf(x)|0)]<2)return;const n=N[p.n];GRV.push({x,y,t:GRAVE_TTL,c:n&&n.css?n.css:'rgb(150,150,150)',s:p.s?1:0,k:((p.id||0)%3)})}
function stepGraves(){if(!GRV.length)return;let w=0;for(let i=0;i<GRV.length;i++){const g=GRV[i];g.t--;if(g.t>0)GRV[w++]=g}GRV.length=w}
function drawGraves(){if(!GRV.length)return;for(const g of GRV){if(!visibleWorld(g.x,g.y,2))continue;const age=GRAVE_TTL-g.t,al=Math.min(1,g.t/500);cx.globalAlpha=al;
 cx.fillStyle='rgba(0,0,0,.28)';cx.fillRect(g.x-.34,g.y+.16,.68,.12);
 if(age<GRAVE_BODY){const f=g.k;cx.fillStyle=g.s?'#c9ccd0':'#d8b878';cx.fillRect(g.x-.3,g.y-.02,.46,.14);cx.fillStyle='#f0d2b2';cx.fillRect(g.x+.16,g.y-.04,.13,.14);cx.fillStyle=g.c;cx.fillRect(g.x-.3+f*.02,g.y+.1,.46,.05);if(g.s){cx.fillStyle='#8a8f96';cx.fillRect(g.x+.3,g.y-.16,.04,.3)}}
 else{cx.fillStyle='#7a6a54';cx.fillRect(g.x-.22,g.y+.1,.44,.1);cx.fillStyle='#8c7b62';cx.fillRect(g.x-.17,g.y+.06,.34,.06);cx.fillStyle=g.k===1?'#9a9a94':'#6b5842';cx.fillRect(g.x-.04,g.y-.3,.08,.38);cx.fillRect(g.x-.14,g.y-.2,.28,.07);cx.fillStyle=g.c;cx.fillRect(g.x-.14,g.y-.2,.28,.03)}
 cx.globalAlpha=1}}
function tick(){day++;powerTick();if(day%4===1)bldRebuild();cells.forEach(c=>c.length=0);P.forEach(p=>cells[(p.y/G|0)*GW+(p.x/G|0)].push(p));Hs.forEach(h=>cells[(h.y/G|0)*GW+(h.x/G|0)].push(h));
N.forEach(n=>{if(n){n.pop=0;n.sol=0;n.civ=[];n.adults=[];n._jobCounts=Object.create(null);n._buildersByBuilding=new Map()}});P.forEach(p=>{const n=N[p.n];if(n){n.pop++;if(p.s)n.sol++;else{n.civ.push(p);if(p.ageDays>=ADULT_AGE_DAYS)n.adults.push(p);if(p.job)n._jobCounts[p.job]=(n._jobCounts[p.job]||0)+1;if(p.job==='build'&&p.jobTarget?.building){const h=p.jobTarget.building;n._buildersByBuilding.set(h,(n._buildersByBuilding.get(h)||0)+1);}}}});
N.forEach(n=>{if(!n)return;if(n.pop>0){n._emptyTicks=0;return}n._emptyTicks=(n._emptyTicks||0)+1;if(n._emptyTicks>=3&&n.hs.length)collapseNation(n)});
N.forEach(n=>{if(!n)return;const f=n._techFlags||(n._techFlags={});for(const id of ['rail','automation','electricity','steam','agriculture','irrigation','forestry','masonry','smithing','trade','navigation'])f[id]=hasTech(n,id);const c=n.culture||CULTURES[0];n._workBase=(f.automation?1.55:f.electricity?1.28:f.steam?1.18:1)*(n._landmarkBonus||1);n._moveBonus=f.rail?1.2:1;n._culture=c;});
P.forEach(stepP);
Hs.forEach(h=>{if(ter[(h.y|0)*W+(wrapXf(h.x)|0)]<2)h.hp=0;});
N.forEach(n=>{if(!n)return;let forestBonus=n._forestBonus||0,oreBonus=n._oreBonus||0,foodSites=0;if(n._resourceBonusDay===undefined||day-n._resourceBonusDay>=24){forestBonus=0;oreBonus=0;for(const h of n.hs){const x=h.x|0,y=h.y|0;for(let yy=Math.max(0,y-5);yy<=Math.min(H-1,y+5);yy++)for(let xxu=x-5;xxu<=x+5;xxu++){const xx=wrapXf(xxu);const rr=resources[yy*W+xx];forestBonus+=(treeTile.get(yy*W+xx)||[]).length*.000025;if(rr===2)oreBonus+=.00006;else if(rr===3)oreBonus+=.00009}if(/Farm/.test(h.type))foodSites++;}n._forestBonus=forestBonus;n._oreBonus=oreBonus;n._resourceBonusDay=day;}else{forestBonus=n._forestBonus||0;oreBonus=n._oreBonus||0;}
// Civilization economy: gather, store, then consume resources each simulation day.
const farms=n.hs.filter(h=>/Farm/.test(h.type)&&h.stage>=2).length,lumber=n.hs.filter(h=>/Lumber Camp|Sawmill/.test(h.type)&&h.stage>=2).length,quarries=n.hs.filter(h=>h.type==='Quarry'&&h.stage>=2).length,ironworks=n.hs.filter(h=>h.type==='Ironworks'||h.type==='Factory').filter(h=>h.stage>=2).length,markets=n.hs.filter(h=>/Market|Trading Post/.test(h.type)&&h.stage>=2).length;const culture=n.culture||CULTURES[0];const landmarkCount=n.hs.filter(h=>h.type===landmarkFor(n)).length, tradePartners=Object.values(n.relations).filter(v=>v==='trade').length;const guildBoost=n.style===2?1.22:1,groveBoost=n.style===0?1.16:1,highlandBoost=n.style===1?1.18:1,sageBoost=n.style===3?1.12:1;const industryBoost=(hasTech(n,'steam')?1.16:1)*(hasTech(n,'electricity')?1.22:1)*(hasTech(n,'automation')?1.35:1);n.stock.wood=Math.min(999,n.stock.wood+lumber*.022*culture.wood*groveBoost*(hasTech(n,'forestry')?1.55:1)+(hasTech(n,'automation')?lumber*.025:0));n.stock.stone=Math.min(999,n.stock.stone+quarries*.025*culture.stone*highlandBoost*(hasTech(n,'masonry')?1.3:1));const smithies=n.hs.filter(h=>h.type==='Blacksmith'&&h.stage>=2).length;n.stock.iron=Math.min(999,n.stock.iron+(ironworks+smithies*.6)*.022*industryBoost*(hasTech(n,'smithing')?1.45:1));n.stock.gold=Math.min(999,n.stock.gold+markets*.014*culture.trade*guildBoost*(hasTech(n,'trade')?1.35:1)*(1+tradePartners*.06));n.stock.food=Math.min(999,n.stock.food+farms*.12*culture.food*groveBoost+(hasTech(n,'agriculture')?farms*.016:0)+(hasTech(n,'irrigation')?farms*.018:0)+(hasTech(n,'automation')?farms*.022:0));if(landmarkCount){if(n.style===0){n.stock.wood=Math.min(999,n.stock.wood+.055*landmarkCount);n.stock.food=Math.min(999,n.stock.food+.075*landmarkCount)}else if(n.style===1){n.stock.stone=Math.min(999,n.stock.stone+.06*landmarkCount);n.stock.iron=Math.min(999,n.stock.iron+.025*landmarkCount)}else if(n.style===2){n.stock.gold=Math.min(999,n.stock.gold+.09*landmarkCount);n.tradeIncome+=.04*landmarkCount}else{n.stock.gold=Math.min(999,n.stock.gold+.025*landmarkCount);n.ageProgress+=.04*landmarkCount}}
{const fac=n.hs.filter(h=>/Factory|Power Plant|Ironworks|Blacksmith|Nuclear Plant/.test(h.type)&&h.stage>=2).length;if(fac&&n.stock.coal>=.03*fac){n.stock.coal-=.012*fac;n.stock.iron=Math.min(999,n.stock.iron+.012*fac)}
 if(hasTech(n,'electronics')&&n.stock.copper>.05){n.stock.copper-=.003;n.res=Math.min(30,n.res+.01)}
 if(markets&&n.stock.silver>=.03*markets){n.stock.silver-=.015*markets;n.stock.gold=Math.min(999,n.stock.gold+.03*markets)}
 const nuc=n.hs.filter(h=>h.type==='Nuclear Plant'&&h.stage>=2).length;if(nuc&&n.stock.uranium>=.01*nuc){n.stock.uranium-=.004*nuc;n.ageProgress+=.5*nuc;n.stock.gold=Math.min(999,n.stock.gold+.02*nuc)}}
// Armies consume supplies and prolonged wars create visible fatigue.
const warCost=n.en.size;n.stock.food=Math.max(0,n.stock.food-n.sol*.0025);n.stock.gold=Math.max(0,n.stock.gold-warCost*.018);n.warWeariness=Math.max(0,Math.min(50,(n.warWeariness||0)+(warCost?warCost*.008:-.012)));
const foodNeed=n.pop*.006;n.stock.food-=foodNeed;if(n.stock.food<0){n.foodShortage++;n.stock.food=0;if(day%30===0&&n.civ.length&&!hasTech(n,'medicine')){const victim=n.civ[R()*n.civ.length|0];victim.hp-=.05;}}else n.foodShortage=Math.max(0,n.foodShortage-1);n.res=Math.min(30,n.res+(n.adults||n.civ).length*(.002+n.intelligence*.0005)+forestBonus+oreBonus);
// The city center is the anchor of territorial growth and is always the first civic building.
if(!n.cityCenter||!Hs.includes(n.cityCenter)){n.cityCenter=n.hs.find(h=>h.type==='City Center'||h.type==='Town Hall')||n.hs[0]||null;}
// Building types are age-specific, with real resource costs and staged construction.
Hs.filter(h=>h.n===n.id&&h.stage<3).forEach(h=>{h.progress+=.006*n.intelligence+(hasTech(n,'masonry')?.001:0)+(hasTech(n,'steam')?.002:0)+(hasTech(n,'automation')?.002:0);if(h.progress>=1){h.stage++;h.progress=0;h.hp=Math.min(h.maxhp,h.hp+10)}});
const researchCampus=n.hs.filter(h=>/University|Research Lab|Academy|Archive|Observatory|Spire|Space Administration/.test(h.type)&&h.stage>=2).length;if(day%45===0&&!(window.WBNation&&WBNation.holdTech(n))){const candidates=TECH_TREE.filter(t=>techAvailable(n,t)&&techCostOk(n,t));if(!candidates.length){const blocked=TECH_TREE.filter(t=>techAvailable(n,t));if(blocked.length){n._stall=(n._stall||0)+1;if(n._stall>=8){for(const [k,v] of Object.entries(blocked[0].cost||{}))if((n.stock[k]||0)<v){n.stock[k]=v;log(n.name+' trades abroad for '+v+' '+k+' to continue research.')}n._stall=0}}}else n._stall=0;if(candidates.length){const t=candidates.sort((a,b)=>(b.id==='surveying')-(a.id==='surveying')||a.age-b.age)[0];if(R()<.45*Math.min(.95,.4*n.intelligence*(n.culture?n.culture.research:1)+(hasTech(n,'trade')?.06:0)+(hasTech(n,'computing')?.16:0)+(hasTech(n,'electricity')?.08:0)+Math.min(.2,researchCampus*.045)+(landmarkCount?.12:0)))research(n,t.id,true)}}
const threshold=ERA_THRESH[n.era]||999999;const landmarkAgeBonus=landmarkCount?.14:0;n.ageProgress+=((n.pop*.006)+(n.hs.length*.025)+(n.tech*.3)+oreBonus*4+forestBonus*1.7+researchCampus*.06)*(hasTech(n,'medicine')?1.1:1)*(hasTech(n,'computing')?1.12:1)*(1+landmarkAgeBonus)*sageBoost*n.intelligence*ERA_PACE;if(n.era<3&&n.ageProgress>=threshold&&!(window.WBNation&&WBNation.holdEra(n))){n.era++;n.ageProgress=0;log(n.name+' has advanced to the '+ERAS[n.era]+' Age!');if(n.cityCenter)n.cityCenter.level=n.era+1;Hs.filter(h=>h.n===n.id).forEach(h=>{h.hp+=20;h.maxhp+=20})}
// Build one of each useful civic building when the nation can afford it; no instant free houses.
const availableTypes=BUILDING_TYPES[n.era]||BUILDING_TYPES[0];const landmark=landmarkFor(n);const landmarkBuilt=Hs.some(h=>h.n===n.id&&h.type===landmark);const homeNeed=reservedHousingCapacity(n)-n.pop<=1;const ageHome=['Cottage','Manor','Worker Housing','Apartment'][n.era]||'Cottage';let desired=homeNeed?ageHome:((n.hs.length>=3&&!landmarkBuilt)?landmark:availableTypes.find(type=>!Hs.some(h=>h.n===n.id&&h.type===type)&&type!=='Town Hall'));const costs={Farm:{wood:3,stone:1},'Lumber Camp':{wood:4},Quarry:{wood:3},Blacksmith:{wood:4,stone:3},Market:{wood:5,stone:2},Manor:{wood:7,stone:4},Granary:{wood:4,stone:2},Sawmill:{wood:6,iron:1},Ironworks:{wood:6,stone:4,iron:3},Barracks:{wood:5,stone:5,iron:2},'Trading Post':{wood:5,stone:3},Castle:{wood:10,stone:12,iron:4},'Mechanized Farm':{wood:8,iron:4},Factory:{wood:10,stone:6,iron:8},'Rail Depot':{wood:8,stone:8,iron:6},University:{wood:8,stone:6,gold:5},Hospital:{wood:7,stone:7,gold:4},'City Hall':{wood:10,stone:10,gold:5},'Automated Farm':{wood:12,iron:8,gold:5},'Power Plant':{wood:10,stone:10,iron:10},'Research Lab':{wood:8,stone:8,iron:8,gold:10},Airport:{wood:12,stone:8,iron:12,gold:8},'Capital Complex':{wood:14,stone:14,iron:10,gold:15},'Cottage':{wood:5,stone:2},'Manor':{wood:7,stone:4},'Worker Housing':{wood:5,stone:3},'Apartment':{wood:8,stone:6}};if(desired===landmark&&!Object.entries(buildingCost(landmark,n,costs)).every(([k,v])=>(n.stock[k]||0)>=v))desired=availableTypes.find(type=>!Hs.some(h=>h.n===n.id&&h.type===type)&&type!=='Town Hall');if(!desired&&n.pop>n.hs.length*3){desired=['Cottage','Manor','Worker Housing','Apartment'][n.era]}if(desired&&day>=(n.nextBuildAttempt||0)&&(n.adults||n.civ).length&&(homeNeed||n.pop>=n.hs.length*2)&&n.stock.food>2&&Hs.length<700){const c=buildingCost(desired,n,costs);if(Object.entries(c).every(([k,v])=>(n.stock[k]||0)>=v)){const anchors=(n.districts||[]).filter(a=>a&&Hs.includes(a));const anchor=anchors.length?anchors[R()*anchors.length|0]:n.cityCenter;let site=null;for(let tries=0;tries<24&&!site;tries++){const ang=R()*Math.PI*2,rad=3+R()*Math.min(14,3+n.hs.length*.35),x=anchor?anchor.x+Math.cos(ang)*rad:n.civ[0].x+(R()-.5)*6,y=anchor?anchor.y+Math.sin(ang)*rad:n.civ[0].y+(R()-.5)*6,ix=wrapXf(x)|0,iy=y|0,i=iy*W+ix;if(iy>1&&iy<H-2&&walk(x,y)&&(!own[i]||own[i]===n.id)&&(!anchor||hyW(dX(anchor.x,x),anchor.y-y)<17)&&!Hs.some(h=>hyW(dX(h.x,x),h.y-y)<3.2))site={x,y}}if(!site)n.nextBuildAttempt=day+24;if(site){Object.entries(c).forEach(([k,v])=>n.stock[k]-=v);build(site.x,site.y,n,desired);n.nextBuildAttempt=day+18;n.stock.food=Math.max(0,n.stock.food-1)}}}
if(oilDirty&&day%2===0){computeOilLakes();oilDirty=false}planSpecials(n);planMines(n);surveyStep(n);oilStep(n);
if(day%3==0){const garrison=Math.min(Math.round(n.pop*.4),5*n.hs.filter(h=>(h.type==='Barracks'||h.type==='Castle')&&h.stage>=2&&h.hp>0).length),want=Math.max(n.en.size?Math.round(n.pop*n.draft):0,garrison),availableAdults=(n.adults||n.civ).filter(p=>!p.s&&p.ageDays>=ADULT_AGE_DAYS);for(let k=0;k<3;k++){if(n.sol<want&&availableAdults.length){const p=availableAdults.splice(R()*availableAdults.length|0,1)[0],r=R();soldier(p,r<.15?1:r<.3?2:0);n.sol++}else if(n.sol>want+1){const s=P.find(p=>p.n==n.id&&p.s);if(s){unsold(s);n.sol--}}}}});
// City planning: settlements expand from civic anchors, then establish new districts as population and supplies grow.
N.forEach(n=>{if(!n)return;if(n.cityCenter&&day>=(n.nextDistrictCheck||0)&&n.pop>=14&&n.hs.length>=6&&(n.districts||[]).length-colonyCount(n)<1+Math.floor(n.pop/25)&&n.stock.wood>=12&&n.stock.stone>=10&&n.stock.gold>=3&&Hs.length<700){
 const anchors=(n.districts||[]).filter(a=>a&&Hs.includes(a));let site=null;
 // Use the newest outpost as the next anchor so a civilization grows as a chain of connected settlements.
 const oCands=anchors.slice(-5).reverse();if(!oCands.length)oCands.push(n.cityCenter);let origin=oCands[0];for(const oc of oCands){origin=oc;
 for(let tries=0;tries<26&&!site;tries++){
   const ang=R()*Math.PI*2,rad=7+R()*5,x=origin.x+Math.cos(ang)*rad,y=origin.y+Math.sin(ang)*rad,ix=wrapXf(x)|0,iy=y|0;
   if(iy<2||iy>=H-2||!walk(x,y))continue;
   const tileOwner=own[iy*W+ix];if(tileOwner&&tileOwner!==n.id)continue;
   if(anchors.some(a=>hyW(dX(a.x,x),a.y-y)<8.5))continue;
   if(Hs.some(h=>h.n===n.id&&hyW(dX(h.x,x),h.y-y)<3.5))continue;
   if(!lineIsLand(origin.x,origin.y,x,y,n.id))continue;
   site={x,y};}if(site)break}if(site){n.stock.wood-=12;n.stock.stone-=10;n.stock.gold-=3;const nh=build(site.x,site.y,n,'District Hall',origin);n.nextDistrictCheck=day+45;n._distFail=0;log(n.name+' founded the town of '+nh.townName+'.');}else{n.nextDistrictCheck=day+40;n._distFail=(n._distFail||0)+1}
}});
// Diplomacy: trade pacts and alliances can emerge before opportunistic wars.
if(day%240===0){const alive=N.filter(Boolean);for(const a of alive){if(window.WBNation&&WBNation.holdEra(a))continue;for(const b of alive){if(!b||a.id>=b.id||a.en.has(b.id)||(a.relations[b.id]==='alliance'))continue;const rel=a.relations[b.id]||'neutral',dist=a.hs[0]&&b.hs[0]?hyW(dX(a.hs[0].x,b.hs[0].x),a.hs[0].y-b.hs[0].y):999;if(dist<(hasTech(a,'navigation')&&hasTech(b,'navigation')?48:34)&&hasTech(a,'trade')&&hasTech(b,'trade')&&rel==='neutral'&&memoryOf(a,b.id).hostility<4&&memoryOf(b,a.id).hostility<4&&R()<.22){setRelation(a.id,b.id,'trade');break}if(rel==='trade'&&a.era>=1&&b.era>=1&&memoryOf(a,b.id).trust>=2&&R()<.09)setRelation(a.id,b.id,'alliance')}}}
// Trade agreements exchange real stockpiles. Surpluses are sent to partners who need them.
if(day%120===0&&tradeCycleDay!==day){tradeCycleDay=day;const alive=N.filter(Boolean);for(const a of alive)for(const b of alive){if(a.id>=b.id||a.en.has(b.id)||a.relations[b.id]!=='trade')continue;const keys=['food','wood','stone','iron','gold'];let moved=0;for(const k of keys){const floorA=k==='food'?Math.max(12,a.pop*.35):k==='wood'?8:k==='stone'?7:k==='iron'?3:4;const floorB=k==='food'?Math.max(12,b.pop*.35):k==='wood'?8:k==='stone'?7:k==='iron'?3:4;const excessA=a.stock[k]-floorA,excessB=b.stock[k]-floorB;if(excessA>3&&b.stock[k]<floorB+3){const amount=Math.min((hasTech(a,'trade')?4:2)+(hasTech(a,'navigation')?2:0)+(hasTech(a,'rail')?2:0),Math.floor(excessA),Math.max(1,Math.ceil(floorB+5-b.stock[k])));a.stock[k]-=amount;b.stock[k]+=amount;moved+=amount} else if(excessB>3&&a.stock[k]<floorA+3){const amount=Math.min((hasTech(b,'trade')?4:2)+(hasTech(b,'navigation')?2:0)+(hasTech(b,'rail')?2:0),Math.floor(excessB),Math.max(1,Math.ceil(floorA+5-a.stock[k])));b.stock[k]-=amount;a.stock[k]+=amount;moved+=amount}}
 if(moved){memoryOf(a,b.id).traded+=moved;memoryOf(b,a.id).traded+=moved;memoryOf(a,b.id).trust=Math.min(10,memoryOf(a,b.id).trust+.35);memoryOf(b,a.id).trust=Math.min(10,memoryOf(b,a.id).trust+.35);a.tradeIncome+=moved;b.tradeIncome+=moved;caravans.push({a:a.id,b:b.id,t:0,cargo:moved});if(caravans.length>30)caravans.shift();}
}}
// Independent AI war declarations are disabled. Nations may trade and form alliances,
// but they do not attack one another without a deliberate war order.
stepMobileAssets();treeStep();
stepRuins();stepGraves();{let w=0;for(let r=0;r<P.length;r++){const p=P[r];if(p&&p.hp>0)P[w++]=p;else if(p&&p.n)addGrave(p)}P.length=w;w=0;for(let r=0;r<Hs.length;r++){const h=Hs[r];if(h&&h.hp>0)Hs[w++]=h}Hs.length=w;}
N.forEach(n=>{if(!n)return;enforceHousing(n);tryBirth(n);});
if(day%20==0||ruinDirty){ruinDirty=false;terr();pnl(0)}if(day%60===0||workNodesDay<0)rebuildWorkNodes();
caravans=caravans.filter(c=>c.t<1&&N[c.a]&&N[c.b]);caravans.forEach(c=>{const a=N[c.a],b=N[c.b],d=Math.max(1,hyW((a.cityCenter?.x||0)-(b.cityCenter?.x||0),(a.cityCenter?.y||0)-(b.cityCenter?.y||0)));c.t=Math.min(1,c.t+((hasTech(a,'rail')?.34:.2)/d))});tr=tr.filter(t=>--t[4]>0);fx=fx.filter(f=>--f.l>0)}
function terr(){own.fill(0);const dd=new Float32Array(W*H).fill(99);N.forEach(n=>n&&(n.hs=[]));
Hs.forEach(h=>{const n=N[h.n];if(!n)return;n.hs.push(h);const R7=10,a=h.x|0,b=h.y|0;for(let y=Math.max(0,b-R7);y<=Math.min(H-1,b+R7);y++)for(let xu=a-R7;xu<=a+R7;xu++){const x=wrapXf(xu);const d=dX(x,a)**2+(y-b)**2,i=y*W+x;if(d<=R7*R7&&d<dd[i]&&ter[i]>=2){dd[i]=d;own[i]=h.n}}});
N.forEach(n=>{if(n&&!n.hs.length){P.forEach(p=>{if(p.n==n.id){p.n=0;unsold(p)}});N.forEach(m=>m&&m.en.delete(n.id));N[n.id]=null;if(active==n.id)active=0;log(n.name+' has fallen!')}});
const d=oi.data;for(let i=0;i<W*H;i++){const o=own[i],n=o&&N[o];if(!n){d[i*4+3]=0;continue}const x=i%W,y=i/W|0,b=(own[y*W+(x>0?x-1:W-1)]!=o)||(own[y*W+(x<W-1?x+1:0)]!=o)||(y>0&&own[i-W]!=o)||(y<H-1&&own[i+W]!=o);wbOvTile(d,i,n,own,x,y,b)}ox.putImageData(oi,0,0);N.forEach(n=>{if(n)n._landmarkBonus=n.hs.some(h=>h.type===landmarkFor(n))?1.15:1});rebuildRoads()}

// Cache road segments only when territory/building ownership is refreshed.
const roadCanvas=mkc(1,1),rcx=roadCanvas.getContext('2d');
// Roads follow whole tiles: every building has a door tile below it, a short spur runs to the nearest path, and district halls are joined by main roads.
function rebuildRoads(){roadCache=[];
 const RT=new Uint8Array(W*H),occ=new Uint8Array(W*H);
 for(const h of Hs){const i=(h.y|0)*W+(wrapXf(h.x)|0);if(i>=0&&i<W*H)occ[i]=1}
 const pass=(x,y)=>{if(y<1||y>=H-1)return false;x=wrapXf(x);return ter[y*W+x]>=2&&!high(y*W+x)&&!occ[y*W+x]};
 N.forEach(n=>{
  if(!n||!n.hs.length)return;
  let rec=null;const hw=[],list=[],mark=(x,y,k)=>{x=wrapXf(x);const i=y*W+x;if(!RT[i])list.push(i);if(rec&&k===2)rec.push(i);if(k>RT[i])RT[i]=k};
  const lpath=(x0,y0,x1,y1,vf)=>{x1=x0+dX(x1,x0);const out=[[x0,y0]];let x=x0,y=y0;const sy=()=>{while(y!==y1){y+=y1>y?1:-1;out.push([x,y])}},sx=()=>{while(x!==x1){x+=x1>x?1:-1;out.push([x,y])}};if(vf){sy();sx()}else{sx();sy()}return out};
  const clear=pts=>pts.every(([x,y])=>RT[y*W+wrapXf(x)]||pass(x,y));
  const bfs=(x0,y0,x1,y1)=>{x1=x0+dX(x1,x0);const m=8,ax=Math.min(x0,x1)-m,ay=Math.max(1,Math.min(y0,y1)-m),bx=Math.max(x0,x1)+m,by=Math.min(H-2,Math.max(y0,y1)+m),bw=bx-ax+1,bh=by-ay+1,par=new Int32Array(bw*bh).fill(-2),q=[(y0-ay)*bw+(x0-ax)];par[q[0]]=-1;
   for(let h=0;h<q.length;h++){const c=q[h],cx0=c%bw+ax,cy0=(c/bw|0)+ay;if(cx0===x1&&cy0===y1){const out=[];for(let k=c;k>=0;k=par[k])out.push([wrapXf(k%bw+ax),(k/bw|0)+ay]);return out.reverse()}
    for(const [dx,dy] of [[0,1],[1,0],[-1,0],[0,-1]]){const nx=cx0+dx,ny=cy0+dy;if(nx<ax||ny<ay||nx>bx||ny>by)continue;const k=(ny-ay)*bw+nx-ax;if(par[k]!==-2)continue;if(!(RT[ny*W+wrapXf(nx)]||pass(nx,ny)))continue;par[k]=c;q.push(k)}}
   return null};
  const connect=(sx,sy,kind,maxD)=>{
   if(RT[sy*W+wrapXf(sx)]){mark(sx,sy,kind);return true}
   const cand=[];for(const i of list){const y=i/W|0,x=sx+dX(i%W,sx),d=Math.abs(x-sx)+Math.abs(y-sy);if(d<=maxD)cand.push([d,x,y])}
   cand.sort((a,b)=>a[0]-b[0]);const top=cand.slice(0,4);
   for(const [,x,y] of top)for(const vf of [true,false]){const pts=lpath(sx,sy,x,y,vf);if(clear(pts)){pts.forEach(([a,b])=>mark(a,b,kind));return true}}
   for(const [,x,y] of top){const pts=bfs(sx,sy,x,y);if(pts){pts.forEach(([a,b])=>mark(a,b,kind));return true}}
   return false};
  const door=h=>{const hx=wrapXf(h.x)|0,hy=h.y|0;for(const [dx,dy] of [[0,1],[-1,1],[1,1],[0,-1],[-1,0],[1,0]]){if(pass(hx+dx,hy+dy)||RT[(hy+dy)*W+wrapXf(hx+dx)])return[hx+dx,hy+dy]}return null};
  const root=n.cityCenter&&Hs.includes(n.cityCenter)?n.cityCenter:n.hs[0],rd=door(root);if(!rd)return;mark(rd[0],rd[1],2);hw.push(rd[1]*W+wrapXf(rd[0]));
  // main roads: each district hall joins the existing trunk network
  for(const d of (n.districts||[])){if(!d||d===root||!Hs.includes(d))continue;const dd=door(d);if(dd){rec=[];connect(dd[0],dd[1],2,60);hw.push(...rec);rec=null}}
  // every other building gets a door path that runs to the nearest road
  const rest=n.hs.filter(h=>h!==root&&!(n.districts||[]).includes(h)).sort((a,b)=>hyW(dX(a.x,root.x),a.y-root.y)-hyW(dX(b.x,root.x),b.y-root.y));
  for(const h of rest){const dd=door(h),sp=/Space Administration|Spacecraft Factory|Launch Pad/.test(h.type);if(dd)connect(dd[0],dd[1],sp?2:1,sp?90:22)} // v66: remote spaceport buildings are joined to the network by a trunk road (kind 2, up to 90 tiles) instead of the 22-tile side-road limit
  for(const i of list)RT[i]=RT[i]||1;
  if(n.highway)for(const i of hw)RT[i]=3; // v67: highways = the town-to-town trunk tiles, paved
 });
 roadGrid=RT;for(const t of trees)if(!t.dead&&RT[(t.y|0)*W+(wrapXf(t.x)|0)])removeTree(t);
 // paint the path layer tile-by-tile in the same pixel scale as the terrain
 roadCanvas.width=W*T;roadCanvas.height=H*T;rcx.imageSmoothingEnabled=false;
 const isR=(x,y)=>y>=0&&y<H&&RT[y*W+wrapXf(x)];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=RT[y*W+x];if(!k)continue;
  const hs=((x*73856093)^(y*19349663))>>>0,X=x*T,Y=y*T;
  if(k===3){rcx.fillStyle='#4b4e53';rcx.fillRect(X,Y,T,T);rcx.fillStyle='#5b5e63';rcx.fillRect(X+hs%(T-1),Y+(hs>>>4)%(T-1),1,1);rcx.fillRect(X+(hs>>>9)%(T-1),Y+(hs>>>13)%(T-1),1,1);rcx.fillStyle='#3d4045';rcx.fillRect(X+(hs>>>17)%(T-1),Y+(hs>>>21)%(T-1),1,1);
   const m=T>>1;rcx.fillStyle='#e9e4cf';const hz=isR(x-1,y)&&isR(x+1,y)&&!isR(x,y-1)&&!isR(x,y+1),vt=isR(x,y-1)&&isR(x,y+1)&&!isR(x-1,y)&&!isR(x+1,y);if(hz&&x%2===0)rcx.fillRect(X+1,Y+m,T-2,1);if(vt&&y%2===0)rcx.fillRect(X+m,Y+1,1,T-2);
   rcx.fillStyle='#8e9196';if(!isR(x,y-1))rcx.fillRect(X,Y,T,1);if(!isR(x,y+1))rcx.fillRect(X,Y+T-1,T,1);if(!isR(x-1,y))rcx.fillRect(X,Y,1,T);if(!isR(x+1,y))rcx.fillRect(X+T-1,Y,1,T);continue}
  rcx.fillStyle=k===2?'#d4b77c':'#c7a368';rcx.fillRect(X,Y,T,T);
  rcx.fillStyle=k===2?'#e2c98f':'#d8bb82';rcx.fillRect(X+hs%(T-1),Y+(hs>>>4)%(T-1),1,1);rcx.fillRect(X+(hs>>>8)%(T-1),Y+(hs>>>12)%(T-1),1,1);
  rcx.fillStyle=k===2?'#b99a62':'#ad8957';rcx.fillRect(X+(hs>>>16)%(T-1),Y+(hs>>>20)%(T-1),1,1);
  rcx.fillStyle='#9a7a4c';if(!isR(x,y+1))rcx.fillRect(X,Y+T-1,T,1);if(!isR(x-1,y))rcx.fillRect(X,Y,1,T);if(!isR(x+1,y))rcx.fillRect(X+T-1,Y,1,T);
  rcx.fillStyle='#e4cd98';if(!isR(x,y-1))rcx.fillRect(X,Y,T,1);
 }
}

function pnl(force){renderRallies();const key=day+'|'+N.map(n=>n?n.id+':'+n.era+':'+n.pop+':'+n.sol+':'+n.hs.length+':'+n.tech+':'+Math.floor(n.stock.food)+':'+Math.floor(n.stock.wood)+':'+Math.floor(n.stock.stone)+':'+Math.floor(n.stock.iron)+':'+Math.floor(n.stock.gold)+':'+[...n.en]+':'+[...n.unlocked].join(','):'').join('|')+active;if(force||key!=pk){pk=key;const a=N[active];$('nl').innerHTML=N.map(n=>n?`<div class="nr ${n.id==active?'on':''}" data-i="${n.id}"><i style="background:${n.css}"></i><b>${n.name}</b><small id="s${n.id}"></small><small>${ERAS[n.era]} · ${n.culture?n.culture.tag:''}</small>${a&&a!==n?`<button data-w="${n.id}" title="Toggle war">${a.en.has(n.id)?'':''}</button>`:''}</div>`:'').join('')||'<small>Place at least 10 people close together on land to found a nation. New nations begin with 20 housing spaces across five homes.</small>';if(a){$('dr').value=a.draft*100;$('dv').textContent=Math.round(a.draft*100)+'%';$('nd').innerHTML=`<div><b style="color:${a.css}">${a.name}</b> · ${ERAS[a.era]} Age</div><small>Culture: <b>${a.culture?a.culture.name:'Unrecorded'}</b> · Traits: ${a.culture?({0:'forest economy, food and timber',1:'stonework, industry and defense',2:'trade wealth and stronger caravans',3:'research, science and modern tactics'}[a.style]):'balanced'}</small><div class="statgrid"><div class="stat">Population<br><b>${a.pop}</b></div><div class="stat">Housing · ${homeCapacityPerHouse(a)} per home<br><b>${a.pop}/${housingCapacity(a)}</b></div><div class="stat">Children<br><b>${P.filter(p=>p.n===a.id&&p.ageDays<ADULT_AGE_DAYS).length}</b></div><div class="stat">Buildings<br><b>${a.hs.length}</b></div><div class="stat">Research<br><b>${a.tech}</b></div><div class="stat">Intelligence<br><b>${a.intelligence.toFixed(1)}×</b></div><div class="stat">Food<br><b>${Math.floor(a.stock.food)}</b></div><div class="stat">Wood / Stone<br><b>${Math.floor(a.stock.wood)} / ${Math.floor(a.stock.stone)}</b></div><div class="stat">Iron / Gold<br><b>${Math.floor(a.stock.iron)} / ${Math.floor(a.stock.gold)}</b></div><div class="stat">Coal / Copper<br><b>${Math.floor(a.stock.coal||0)} / ${Math.floor(a.stock.copper||0)}</b></div><div class="stat">Silver / Oil<br><b>${Math.floor(a.stock.silver||0)} / ${Math.floor(a.stock.oil||0)}</b></div><div class="stat">Uranium<br><b>${Math.floor(a.stock.uranium||0)}</b></div><div class="stat">Military<br><b>${a.sol}</b></div><div class="stat">Active Workers<br><b>${a.civ.filter(p=>p.job&&p.job!=='idle').length}</b></div><div class="stat">Trade Income<br><b>${Math.floor(a.tradeIncome||0)}</b></div><div class="stat">Settlements (colonies)<br><b>${(a.districts||[]).filter(h=>h&&Hs.includes(h)).length} (${colonyCount(a)})</b></div><div class="stat">War fatigue<br><b>${Math.round(a.warWeariness||0)}%</b></div><div class="stat">Highway<br><b>${a.highway?'Paved':hasTech(a,'engine')?'Planned':'Locked'}</b></div><div class="stat">Vehicles / Planes / Ships<br><b>${mobileCounts(a).vehicles} / ${mobileCounts(a).planes} / ${mobileCounts(a).ships}</b></div><div class="stat">People aboard ships<br><b>${ships.filter(v=>v.n===a.id).reduce((t,v)=>t+(v.pax||[]).filter(p=>p.aboard===v&&p.hp>0).length,0)}</b></div></div><small>Home capacity grows with the age: Medieval 4, Gunpowder 5, Industrial 6, Modern 8 residents per completed home. Children mature after ${ADULT_AGE_DAYS} days; citizens remain part of their nation unless killed by gameplay events. Housing occupied: ${a.pop}/${housingCapacity(a)} · ${homeCapacityPerHouse(a)} spaces per home.</small><small>Labour: ${['farm','wood','stone','iron','gold','coal','copper','silver','oil','uranium','deliver'].map(k=>{const c=a.civ.filter(p=>p.job===k).length;return c?`${k==='farm'?'Crops / farms':k==='wood'?'Tree harvesters':k==='stone'?'Stone quarry':k==='iron'?'Iron miners':k==='gold'?'Gold miners':(RES_LABEL[k]||'Returning')} ${c}`:null}).filter(Boolean).join(' · ')||'Workers are gathering near the city center'}.</small><small style="display:block;margin-top:4px">Age progress: ${Math.min(100,Math.round(a.ageProgress/(ERA_THRESH[a.era]||3200)*100))}% · City center: ${a.cityCenter?a.cityCenter.level:'not founded'}</small><h3>Connected settlements</h3><div class="techlist">${(a.districts||[]).filter(h=>h&&Hs.includes(h)).map((h,i)=>`<span class="tech">${i===0?'★ ':''}${h.townName||'Town'} · ${i===0?'Capital':h.colony?'Overseas colony':`Outpost ${i}`} · ${P.filter(p=>p.n===a.id&&!p.s&&nearestSettlement(a,p)===h).length} people <button data-rename-town="${i}" title="Rename town" style="font-size:10px;padding:1px 4px">✎</button></span>`).join('')||'Capital forming'}</div><h3>Culture landmarks</h3><div class="techlist">${CULTURE_LANDMARKS[a.style].map((nm,i)=>`<span class="tech ${i>a.era?'muted':''}">${i<=a.era&&a.hs.some(h=>h.type===nm)?'✓ ':''}${ERAS[i]}: ${nm}</span>`).join('')}</div><h3>Buildings</h3><div class="techlist">${[...new Set(a.hs.map(h=>h.type))].map(t=>`<span class="tech">${t} ×${a.hs.filter(h=>h.type===t).length}</span>`).join('')||'None yet'}</div><h3>Research effects</h3><small>${[hasTech(a,'agriculture')?'Farm output +':null,hasTech(a,'forestry')?'Wood gathering +':null,hasTech(a,'smithing')?'Weapon damage +':null,hasTech(a,'fortification')?'Building defence +':null,hasTech(a,'steam')?'Construction speed +':null,hasTech(a,'electricity')?'Industry output +':null,hasTech(a,'rail')?'Worker speed +':null,hasTech(a,'navigation')?'Trade reach and volume +':null,hasTech(a,'computing')?'Research and combat +':null,hasTech(a,'automation')?'Industry and farm output +':null,...newTechLines(a)].filter(Boolean).join(' · ')||'Research technologies to unlock visible bonuses.'}</small><h3>Branching research</h3>${['Economy','Industry','Military','Diplomacy','Society','Geology'].map(branch=>`<div class="branch"><b>${branch}</b><div class="techlist">${TECH_TREE.filter(t=>t.branch===branch).map(t=>`<button data-research="${t.id}" title="${t.desc}; cost ${8+t.age*6} gold${t.cost&&Object.keys(t.cost).length?' + '+Object.entries(t.cost).map(([k,v])=>v+' '+k).join(', '):''}" ${techAvailable(a,t)?'':'disabled'} class="${hasTech(a,t.id)?'on':''}">${hasTech(a,t.id)?'✓ ':''}${t.name}</button>`).join('')}</div></div>`).join('')}<h3>Nation controls</h3><div class="actionrow"><button data-rename-nation="1">Rename nation</button><button data-intel="up">+ Intelligence</button><button data-intel="down">− Intelligence</button><button data-evolution="1">Boost age progress</button></div><h3>Overseas colonies</h3><small>Ships carry settlers to unclaimed shores when resources run short, the home island fills up, or the nation just wants another outpost. Needs Shipbuilding and a Harbor.</small><div class="actionrow"><button data-colonize="1" class="${a.colonize===false?'':'on'}">Colonize: ${a.colonize===false?'OFF':'AUTO'}</button><button data-sendcolony="1" class="colonyLaunch"> LAUNCH COLONY SHIP</button></div><h3>Diplomacy</h3>${N.filter(b=>b&&b.id!==a.id).map(b=>{const mem=a.memories&&a.memories[b.id]||{wars:0,hostility:0,trust:0,traded:0};return `<div class="diplomacy"><small style="color:${b.css}">${b.name}: ${a.en.has(b.id)?'war':(a.relations[b.id]||'neutral')} · remembered wars ${mem.wars||0} · trust ${Math.round(mem.trust||0)} · exchanged ${Math.floor(mem.traded||0)}</small><button data-dip="trade:${b.id}">Trade</button><button data-dip="alliance:${b.id}">Alliance</button><button data-dip="rival:${b.id}">Rival</button><button data-dip="neutral:${b.id}">Neutral</button></div>`}).join('')}`}else{$('nd').innerHTML='<small>Select a nation to inspect its population, age, technology, and intelligence.</small>'}}
N.forEach(n=>{const e=n&&$('s'+n.id);if(e)e.textContent=n.pop+'p '+n.sol+'s '+n.hs.length+'h'})}
const bedSet=new Set();
function bedFlow(){if(!bedSet.size)return;const fl=[];for(const i of bedSet){if(ter[i]!==6){bedSet.delete(i);continue}const x=i%W,y=(i/W)|0;let wet=false;if(x>0&&ter[i-1]<2)wet=true;else if(x<W-1&&ter[i+1]<2)wet=true;else if(y>0&&ter[i-W]<2)wet=true;else if(y<H-1&&ter[i+W]<2)wet=true;if(wet&&R()<.35)fl.push(i)}if(!fl.length)return;landCompDay=-9999;for(const i of fl){const x=i%W,y=(i/W)|0;bedSet.delete(i);ter[i]=1;dt(x,y)}for(const i of fl){const x=i%W,y=(i/W)|0;let land=false;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=y+dy;if(a<0||b<0||a>=W||b>=H)continue;if(ter[b*W+a]>=2)land=true;dt(a,b)}if(!land){ter[i]=0;dt(x,y)}}workNodesDay=-999;oilDirty=true}
function crater(cx0,cy0,r){landCompDay=-9999;let mt=false;const rr=r*.9;for(let y=Math.max(0,Math.floor(cy0-rr));y<=Math.min(H-1,Math.ceil(cy0+rr));y++)for(let xu=Math.floor(cx0-rr);xu<=Math.ceil(cx0+rr);xu++){const x=wrapXf(xu);const d=hyW(x+.5-cx0,y+.5-cy0);if(d>rr)continue;const i=y*W+x;if(ter[i]===5)mt=true;ter[i]=6;bedSet.add(i);biome[i]=0;siteQty[i]=0;siteMaxQty[i]=0;topography[i]=0;resources[i]=0;resourceQty[i]=0;treeVariant[i]=0;resourceOffsetX[i]=0;resourceOffsetY[i]=0;dt(x,y)}if(mt){buildMountainPeaks();mountainLayerDirty=true;renderMountainLayer()}workNodesDay=-999;oilDirty=true}
function boom(x,y,r){crater(x,y,r);clearTreesNear(x,y,r);P.forEach(p=>{if(hyW(dX(p.x,x),p.y-y)<r)p.hp-=999});Hs.forEach(h=>{if(hyW(dX(h.x,x),h.y-y)<r)h.hp-=300});fx.push({x,y,l:20,t:'b',r})}
function cleanName(raw,max){return String(raw).replace(/[<>"&]/g,'').trim().slice(0,max)}
function renameTown(d){if(!d)return;const raw=prompt('Name this town:',d.townName||'');if(raw===null)return;const nm=cleanName(raw,22);if(!nm)return;d.townName=nm;log('The town of '+nm+' was renamed.');pnl(1)}
function renameNation(n){if(!n)return;const raw=prompt('Name this nation:',n.name);if(raw===null)return;const nm=cleanName(raw,24);if(!nm)return;n.name=nm;log('Nation renamed to '+nm+'.');pnl(1)}
function nameAt(wx,wy){
 // Nearest town hall / capital first, then any building or territory resolves to its nation.
 let bt=null,bd=3.2;for(const n of N){if(!n)continue;for(const d of (n.districts||[])){if(!d||!Hs.includes(d))continue;const dd=hyW(dX(d.x,wx),d.y-wy);if(dd<bd){bd=dd;bt=d}}}
 if(bt){renameTown(bt);return}
 let bh=null;bd=4.5;for(const h of Hs){const dd=hyW(dX(h.x,wx),h.y-wy);if(dd<bd){bd=dd;bh=h}}
 const tx=Math.floor(wx),ty=Math.floor(wy),o=bh?bh.n:(ty>=0&&ty<H?own[ty*W+wrapXf(tx)]:0);
 if(o&&N[o]){active=o;renameNation(N[o]);return}
 log('Click a person, a town hall, or a nation\'s land to name it.')}
function use(e,first){useRaw(e,first);if(tool==='oil'||TT[tool]!==undefined||tool==='bomb'||tool==='kill'||tool==='tsar')oilDirty=true}
function useRaw(e,first){const r=cv.getBoundingClientRect(),wx=wrapXf((e.clientX-r.left)/z+cam.x),wy=(e.clientY-r.top)/z+cam.y,br=+$('br').value;if(wy<0||wy>=H)return;
if(tool==='name'&&first){let best=null,bd=1.65;for(const p of P){const d=hyW(dX(p.x,wx),p.y-wy);if(d<bd){bd=d;best=p}}if(best){const lineage=best.parentNames?' · child of '+best.parentNames.mother+' and '+best.parentNames.father:' · founder / parentage unknown';const raw=prompt('Name this person'+lineage+traitLine(best)+':',best.name||'');if(raw!==null){const name=String(raw).replace(/[<>"&]/g,'').trim().slice(0,18);if(name){best.name=name;log('Person named '+name+'.')}else{best.name='';log('Person name cleared.')}}}else nameAt(wx,wy)}
else if(tool=='human'){const now=performance.now();if(!first&&now-lastSp<110)return;lastSp=now;for(let k=0;k<1+(br>>1)&&P.length<GLOBAL_POPULATION_LIMIT&&(window.WB_MODE!=='survival'||(window.WB_SPAWNED||0)<50);k++){const x=wx+(R()-.5)*br,y=wy+(R()-.5)*br;if(walk(x,y)){P.push(mkP(x,y,0));if(window.WB_MODE==='survival')window.WB_SPAWNED=Math.min(50,(window.WB_SPAWNED||0)+1)}}}
else if(TT[tool]!==undefined){landCompDay=-9999;for(let y=Math.floor(wy-br);y<=wy+br;y++)for(let xu=Math.floor(wx-br);xu<=wx+br;xu++)for(let x=wrapXf(xu),_o=0;_o<1;_o++)if(y>=0&&y<H&&dX(x+.5,wx)**2+(y+.5-wy)**2<=br*br+.5){const i=y*W+x;ter[i]=TT[tool];siteQty[i]=TT[tool]===4?(5+(R()*4|0)):TT[tool]===5?(12+(R()*13|0)):0;siteMaxQty[i]=siteQty[i];biome[i]=0;topography[i]=TT[tool]===5?Math.max(topography[i],.82+R()*.16):topography[i];if(TT[tool]<2||TT[tool]===5)clearTreesTile(x,y);if(TT[tool]<2){resources[i]=0;resourceQty[i]=0;treeVariant[i]=0;resourceOffsetX[i]=0;resourceOffsetY[i]=0}dt(x,y)}if(tool==='mountain'){buildMountainPeaks();mountainLayerDirty=true;renderMountainLayer()}workNodesDay=-999}
else if(['tree','forest','crop','iron','gold','coal','copper','silver','oil','uranium'].includes(tool)){
 const type=(tool==='tree'||tool==='forest')?1:tool==='iron'?2:tool==='gold'?3:tool==='crop'?4:RESID[tool];
 if(tool==='forest'){if(first||R()<.3)plantForest(wx,wy,br)}else if(tool==='tree'){
   const x=Math.floor(wx),y=Math.floor(wy),i=y*W+x;
   if(first)plantTree(wx,wy)
 }else{
   for(let y=Math.max(0,Math.floor(wy-br));y<=Math.min(H-1,wy+br);y++)for(let xu=Math.floor(wx-br);xu<=Math.floor(wx+br);xu++){const x=wrapXf(xu);
     if((x+.5-wx)**2+(y+.5-wy)**2>br*br+.5)continue;const i=y*W+x;if(ter[i]<2)continue;
     if(tool==='forest'&&R()>.86)continue;if(tool==='crop'&&ter[i]!==3)continue;if(type===1&&ter[i]===5)continue;if((type===2||type===3||(type>=5&&type!==8))&&ter[i]!==5)continue;if(type===8&&ter[i]===5)continue;
     resources[i]=type;resourceQty[i]=type===1?4+(R()*4|0):type===2?5+(R()*4|0):type===3?3+(R()*4|0):3+(R()*4|0);treeVariant[i]=type===1?(R()*6|0):0;resourceOffsetX[i]=(R()-.5)*.82;resourceOffsetY[i]=(R()-.5)*.58;dt(x,y)
   }
 }
 workNodesDay=-999
}
else if(tool.startsWith('seed_')){if(!seedBiome(wx,wy,br,SEED_IDS[tool])&&first)log('Seeds only take root on bare dirt of a different biome.')}
else if(POW[tool])POW[tool](wx,wy,br,first);
else if(tool=='bomb'&&first)boom(wx,wy,br*1.5+2);
else if(tool=='kill'){P=P.filter(p=>hyW(dX(p.x,wx),p.y-wy)>br);Hs=Hs.filter(h=>hyW(dX(h.x,wx),h.y-wy)>br)}
else if(tool=='rally'&&first&&N[active]){const n=N[active],near=ralliesOf(n).find(r=>hyW(r.x+.4-wx,r.y-1.2-wy)<1.2||hyW(dX(r.x,wx),r.y-wy)<1);
 if(near){selectRally(n,near);renderRallies()}
 else if(!walk(wx,wy))log('Rally flags need dry, walkable land.');
 else{addRally(n,wx,wy);renderRallies();log(n.name+' rally flag planted'+(n.cityCenter&&!sameLand(wx,wy,n.cityCenter.x,n.cityCenter.y)?'; ships will ferry soldiers across the water.':'; soldiers march to the flag.'))}}}
let drag=null;

let POWM=[];
function pwNear(x,y,r,fn){for(const p of P)if(p.hp>0&&hyW(dX(p.x,x),p.y-y)<r)fn(p)}
function pwDrop(p,id){if(p.traits&&p.traits.includes(id)){p.traits=p.traits.filter(t=>t!==id);recalcTraits(p)}}
function pwInfect(p){if(!hasTr(p,'infected')){if((p.traits=p.traits||[]).length>=6)p.traits.shift();p.traits.push('infected');if(R()<.1&&!hasTr(p,'madness'))p.traits.push('madness');recalcTraits(p);fx.push({x:p.x,y:p.y,l:8,t:'s'})}}
function pwZombie(p){if(!hasTr(p,'zombie')){(p.traits=p.traits||[]).push('zombie');recalcTraits(p);fx.push({x:p.x,y:p.y,l:8,t:'s'})}}
// v78: use the simulation's existing spatial grid for local disease effects instead of scanning every person.
function eachNearbyPerson(p,visit){
 const gx=(p.x/G)|0,gy=(p.y/G)|0;
 for(let oy=-1;oy<=1;oy++){const yy=gy+oy;if(yy<0||yy>=GH)continue;
  for(let ox=-1;ox<=1;ox++){let xx=gx+ox;if(xx<0)xx+=GW;else if(xx>=GW)xx-=GW;
   const bucket=cells[yy*GW+xx];if(!bucket)continue;
   for(const q of bucket)if(q!==p&&q.ageDays!==undefined&&visit(q))return true;
  }
 }
 return false;
}
function plagueTick(p){
 if(hasTr(p,'zombie')){p.hp-=.15;eachNearbyPerson(p,q=>{if(q.hp>0&&!hasTr(q,'zombie')&&Math.abs(dX(q.x,p.x))<1.5&&Math.abs(q.y-p.y)<1.5){q.hp-=1.5;if(R()<.4)pwZombie(q);return true}return false})}
 if(hasTr(p,'infected')){p.hp-=.4;eachNearbyPerson(p,q=>{if(q.hp>0&&!hasTr(q,'infected')&&Math.abs(dX(q.x,p.x))<1.6&&Math.abs(q.y-p.y)<1.6&&R()<.35)pwInfect(q);return false})}
 if(hasTr(p,'madness'))eachNearbyPerson(p,q=>{if(q.hp>0&&Math.abs(dX(q.x,p.x))<1.5&&Math.abs(q.y-p.y)<1.5){q.hp-=1.2;return true}return false});
}
const POW={
 tnt:(x,y,b,f)=>{if(f)POWM.push({k:'tnt',x,y,f:90})},
 landmine:(x,y,b,f)=>{if(f&&walk(x,y))POWM.push({k:'mine',x,y})},
 magnet:(x,y,b)=>pwNear(x,y,b*3+3,p=>{const nx=p.x+(dX(x,p.x))*.15,ny=p.y+(y-p.y)*.15;if(walk(nx,ny)){p.x=nx;p.y=ny}}),
 light:(x,y,b)=>pwNear(x,y,b+1.5,p=>{['infected','madness','cursed','zombie'].forEach(i=>pwDrop(p,i));p.hp=Math.min(p.mh,p.hp+1);if(R()<.02)grantTrait(p,'blessed');if(R()<.002)grantTrait(p,'immortal');if(R()<.1)fx.push({x:p.x,y:p.y,l:8,t:'s'})}),
 bloodrain:(x,y,b)=>pwNear(x,y,b+2,p=>{p.hp=Math.min(p.mh,p.hp+.6);if(R()<.08)fx.push({x:p.x,y:p.y,l:8,t:'s'})}),
 plague:(x,y,b)=>pwNear(x,y,b+1,p=>{if(R()<.5)pwInfect(p)}),
 tsar:(x,y,b,f)=>{if(f){boom(x,y,40);log('The Tsar Bomba detonates!')}},
 grenade:(x,y,b,f)=>{if(f)POWM.push({k:'gren',x,y,f:25})},
 antimatter:(x,y,b,f)=>{if(f){boom(x,y,18);log('An Antimatter Bomb erases everything nearby.')}},
 zombie:(x,y,b)=>pwNear(x,y,b+1,p=>{if(R()<.5)pwZombie(p)}),
 infinity:(x,y,b,f)=>{if(f){let k=0;for(const p of P)if(R()<.5){p.hp=0;k++}log('The Infinity Coin turns: '+k+' lives vanish.')}}
};
function powerTick(){bedFlow();if(!POWM.length)return;POWM=POWM.filter(m=>{if(m.k==='tnt'||m.k==='gren'){if(--m.f>0)return true;boom(m.x,m.y,m.k==='gren'?3:5);return false}for(const p of P)if(p.hp>0&&hyW(dX(p.x,m.x),p.y-m.y)<.7){boom(m.x,m.y,3);return false}return true})}
function drawPow(){for(const m of POWM){if(m.k==='tnt'||m.k==='gren'){cx.fillStyle=m.f%10<5?'#ff5040':'#c02818';cx.fillRect(m.x-.35,m.y-.35,.7,.5);cx.fillStyle='#fff';cx.fillRect(m.x-.05,m.y-.55,.1,.2)}else{cx.fillStyle='#2a2a2a';cx.fillRect(m.x-.3,m.y-.15,.6,.3);cx.fillStyle='#d44';cx.fillRect(m.x-.06,m.y-.25,.12,.1)}}}
$('pi').onclick=e=>{const b=e.target.closest('[data-pi]');if(!b)return;const a=b.dataset.pi;if(a==='close')closePerson();else if(a==='follow'&&selP){followP=!followP;lastPiHtml='';renderPerson(true)}else if(a==='rename'&&selP)renamePerson(selP)};
cv.onpointerdown=e=>{if(followP&&(tool=='pan'||e.button!=0)){followP=false;lastPiHtml=''}cv.setPointerCapture(e.pointerId);const pan=tool=='pan'||e.button!=0;drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,pan};if(!pan)use(e,true)};
cv.onpointermove=e=>{const r=cv.getBoundingClientRect();mw.x=(e.clientX-r.left)/z+cam.x;mw.y=(e.clientY-r.top)/z+cam.y;if(!drag)return;if(drag.pan){cam.x=wrapXf(cam.x-(e.clientX-drag.x)/z);cam.y-=(e.clientY-drag.y)/z;drag.x=e.clientX;drag.y=e.clientY}else use(e,false)};
cv.onpointerup=e=>{if(drag&&drag.pan&&tool==='pan'&&e.button===0&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<4){const r=cv.getBoundingClientRect(),wx=wrapXf((e.clientX-r.left)/z+cam.x),wy=(e.clientY-r.top)/z+cam.y;{const pad=Math.max(.15,4/z);for(const nn of N){if(!nn)continue;for(const r of ralliesOf(nn)){if(wx>=r.x-.3-pad&&wx<=r.x+1.4+pad&&wy>=r.y-1.9-pad&&wy<=r.y+.3+pad){active=nn.id;selectRally(nn,r);pnl(1);renderRallies();$('rp').classList.remove('hidden');$('tabs').querySelector('[data-tab=nations]').classList.add('on');drag=null;return}}}}
{let bp=null,bpd=Math.max(.8,Math.min(2.4,9/z));for(const q of P){if(q.hp<=0)continue;const d=hyW(dX(q.x,wx),(q.y-wy)*.9);if(d<bpd){bpd=d;bp=q}}if(bp){selectPerson(bp);drag=null;return}}let best=null,bd=4.5;for(const h of Hs){const d=hyW(dX(h.x,wx),h.y-wy);if(d<bd){bd=d;best=h.n}}const tileX=Math.floor(wx),tileY=Math.floor(wy),owner=tileY>=0&&tileY<H?own[tileY*W+wrapXf(tileX)]:0;const chosen=best||owner;if(chosen&&N[chosen]){active=chosen;pnl(1);$('rp').classList.remove('hidden');$('tabs').querySelector('[data-tab=nations]').classList.add('on')}}drag=null};cv.oncontextmenu=e=>e.preventDefault();
cv.onwheel=e=>{e.preventDefault();const r=cv.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top,wx=sx/z+cam.x,wy=sy/z+cam.y;z=Math.max(window.__zMin?window.__zMin():1.2,Math.min(40,z*(e.deltaY<0?1.15:.87)));cam.x=wrapXf(wx-sx/z);cam.y=wy-sy/z};
$('tb').onclick=e=>{const b=e.target.closest('[data-t]');if(b)setTool(b.dataset.t)};$('ltX').onclick=()=>setTool('pan');$('br').oninput=syncLt;$('brm').onclick=()=>{$('br').value=Math.max(1,+$('br').value-1);syncLt()};$('brp').onclick=()=>{$('br').value=Math.min(8,+$('br').value+1);syncLt()};
$('nd').onclick=e=>{const btn=e.target.closest('button')||e.target;const n=N[active];if(!n)return;if(btn.dataset.colonize!==undefined){n.colonize=n.colonize===false;pnl(1);return}if(btn.dataset.sendcolony!==undefined){if(!hasTech(n,'shipbuilding')||!harborPortsOf(n).length)log(n.name+' needs Shipbuilding and a finished Harbor to send colony ships.');else{n._forceColony=true;log(n.name+' is preparing a colony expedition.')}pnl(1);return}if(btn.dataset.renameNation!==undefined){renameNation(n);return}if(btn.dataset.renameTown!==undefined){renameTown((n.districts||[]).filter(h=>h&&Hs.includes(h))[+btn.dataset.renameTown]);return}if(btn.dataset.research){const t=TECH_TREE.find(x=>x.id===btn.dataset.research);if(t&&techAvailable(n,t)){if(research(n,t.id,false))n.ageProgress+=5;else log('Not enough resources to research '+t.name+'.')}pnl(1);return}if(btn.dataset.dip){const [rel,id]=btn.dataset.dip.split(':');setRelation(n.id,+id,rel);pnl(1);return}if(btn.dataset.boosttech){const available=TECH_TREE.filter(t=>techAvailable(n,t)&&techCostOk(n,t));if(available.length)research(n,available[0].id,true);else log(n.name+' has no available research.');pnl(1);return}if(btn.dataset.intel){n.intelligence=Math.max(.25,Math.min(3,n.intelligence+(btn.dataset.intel==='up'?.25:-.25)));pnl(1);return}if(btn.dataset.evolution){n.ageProgress+=Math.max(15,Math.floor(n.ageProgress*.08));pnl(1);return}};
$('nl').onclick=e=>{const w=e.target.dataset.w;if(w){setWar(active,+w,!N[active].en.has(+w));return}const r=e.target.closest('.nr');if(r){active=+r.dataset.i;pnl(1)}};
$('nl').onchange=e=>{};
$('dr').oninput=e=>{if(N[active])N[active].draft=e.target.value/100;$('dv').textContent=e.target.value+'%'};
$('rc').onclick=()=>{if(N[active]){deleteRally(N[active],N[active].rally);renderRallies()}};
$('rl').onclick=e=>{const n=N[active],b=e.target.closest('button');if(!n||!b)return;const id=+(b.dataset.rsel||b.dataset.rdel),r=ralliesOf(n).find(q=>q.id===id);if(b.dataset.rsel)selectRally(n,r);else deleteRally(n,r);renderRallies()};
addEventListener('keydown',e=>{if((e.key==='Delete'||e.key==='Backspace')&&!/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'')&&N[active]&&N[active].rally){deleteRally(N[active],N[active].rally);renderRallies();e.preventDefault()}});
$('pl').onclick=()=>{paused=!paused;$('pl').textContent=paused?'':'Ⅱ';$('pl').classList.toggle('on',!paused)};
$('worldSize').onchange=()=>{const v=$('worldSize').value;if(v==='custom'){const w=Number(prompt('Custom map width (160–800 tiles):','500'));if(!Number.isFinite(w)||w<160||w>800){$('worldSize').value=`${W}x${H}`;return}const h=Number(prompt('Custom map height (90–450 tiles):',String(Math.round(w*H/W))));if(!Number.isFinite(h)||h<90||h>450){$('worldSize').value=`${W}x${H}`;return}setWorldSize(w,h);$('worldSize').value='custom'}else{const [w,h]=v.split('x').map(Number);setWorldSize(w,h)}};if($('fast'))$('fast').onclick=()=>{evolutionBoost=false};$('nw').onclick=gen;$('ores').onclick=()=>{showOres=!showOres;$('ores').textContent=' Ores: '+(showOres?'SHOWN':'HIDDEN');$('ores').classList.toggle('on',!showOres);for(let y=0;y<H;y++)for(let x=0;x<W;x++)dt(x,y);mountainLayerDirty=true;renderMountainLayer()};$('wa').onclick=()=>{N.forEach(a=>N.forEach(b=>a&&b&&a!==b&&setWar(a.id,b.id,true)))};$('pa').onclick=()=>{N.forEach(a=>N.forEach(b=>a&&b&&a!==b&&setWar(a.id,b.id,false)))};
addEventListener('resize',resize);
function shadeRGB(rgb,amount){return `rgb(${rgb.map(v=>Math.max(0,Math.min(255,v+amount))).join(',')})`}
function visibleWorld(x,y,pad=2){return x>=cam.x-pad&&y>=cam.y-pad&&x<=cam.x+cv.width/z+pad&&y<=cam.y+cv.height/z+pad}
// ===================== WorldBox-style pixel sprites =====================
const HOUSE_MAP=["....oooooooo....","..ooRRRRRRRRoo..",".oRRRRrRRRRRRRo.","oRRrRRRRRRRrRRRo","oRRRRRRrRRRRRRRo","oqqqqqqqqqqqqqqo",".owwwwwwwwwwwwo.",".owwKKwwwwKKwwo.",".owwKKwwwwKKwwo.",".owwwwwDDwwwwwo.",".owwwwwDDwwwwwo.",".ossssssDDsssso.","..oooooooooooo.."];
const TOWER_TOP=["..oooooooooo..",".oRRRRRRRRRRo.","oRRRRRRRRRRRRo","oqqqqqqqqqqqqo"],TOWER_FL=[".owwwwwwwwwwo.",".owKKwwwwKKwo.",".owKKwwwwKKwo.",".obbbbbbbbbbo."],TOWER_BOT=[".owwwwwwwwwwo.",".owwwDDDDwwwo.",".owwwDDDDwwwo.",".osssssssssso.","..oooooooooo.."];
const WALLS=['#ecdcb2','#cdc8b4','#bd7152','#d3dfe2'],OUT='#2b1d14';
function bClass(n,type){
 if(type==='Mine')return'mine';if(type==='Oil Well')return'oilwell';
 if(type==='Harbor')return'harbor';if(type==='Garage')return'garage';if(type==='Airport')return'airport';if(type==='Nuclear Plant')return'nuclear';
 if((CULTURE_LANDMARKS[n.style]||[]).includes(type))return'landmark';
 return /City Center|Town Hall|City Hall|Capital Complex|District Hall/.test(type)?'hall':/Castle|Manor/.test(type)?'castle':/Farm/.test(type)?'farm':/Granary/.test(type)?'granary':/Lumber|Sawmill/.test(type)?'lumber':/Quarry/.test(type)?'quarry':/Blacksmith|Ironworks/.test(type)?'smith':/Market|Trading Post/.test(type)?'market':/Barracks/.test(type)?'barracks':/Hospital/.test(type)?'hospital':/Factory|Power Plant|Rail Depot|Research Lab|University|Airport|Space Administration|Spacecraft Factory|Launch Pad/.test(type)?'industry':'house';
}
/* ===== BV2: procedural WorldBox-style building sprites (culture style x age x nation seed) ===== */
function bvHash(a,b,c){let h=(Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,2147483629))|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295}
function bvParse(col){if(col[0]==='#'){return col.length===4?col.slice(1).split('').map(c=>parseInt(c+c,16)):[col.slice(1,3),col.slice(3,5),col.slice(5,7)].map(h=>parseInt(h,16))}return col.match(/\d+/g).slice(0,3).map(Number)}
function bvAdj(col,a){return'rgb('+bvParse(col).map(v=>Math.max(0,Math.min(255,Math.round(v+a)))).join(',')+')'}
function bvMix(a,b,t){const A=bvParse(a),B=bvParse(b);return'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(',')+')'}
const BV_ACC=['#f0c64a','#e8e0cc','#e0833a','#6fa8e0','#8fcf6a','#d878b8'],BV_DOOR=['#6b4426','#7a3b2e','#2f4f6b','#3d5a36','#5a3a5e','#8a5a2a'];
const BV_G5=['..#..|.###.|#####|.###.|..#..','#...#|.#.#.|..#..|.#.#.|#...#','..#..|..#..|#####|..#..|..#..','.###.|#...#|#.#.#|#...#|.###.','..#..|.###.|#####|.#.#.|.#.#.','#.#.#|#####|.###.|.###.|..#..','..#..|.#.#.|#...#|#####|#...#','##.##|#####|.###.|..#..|..#..'].map(s=>s.split('|'));
const BV_G3=['#.#|.#.|#.#','###|#.#|###','.#.|###|.#.','#..|.#.|..#','.#.|#.#|###','###|.#.|.#.'].map(s=>s.split('|'));
function bvCtx(w,h,n,e,v){
 const OX=8,OY=16,c=mkc(w+OX*2,h+OY),g=c.getContext('2d'),NS=((n.id|0)*131+5)>>>0,Q={c,g,w,h,n,e,v:v|0,smoke:[],NS,OX,OY};
 const F=Q.F=(col,x,y,ww=1,hh=1)=>{g.fillStyle=col;g.fillRect((x+OX)|0,(y+OY)|0,ww|0,hh|0)};
 const nz=Q.nz=(x,y,k=0)=>bvHash(x,y,NS+k*977+(Q.v*31));
 const base='rgb('+n.rgb.join(',')+')';
 Q.nat=base;Q.natL=bvAdj(base,46);Q.natD=bvAdj(base,-52);Q.acc=(n.flag&&n.flag.b)||BV_ACC[NS%6];Q.doorC=BV_DOOR[(NS>>>2)%6];Q.shut=BV_ACC[(NS>>>3)%6];Q.emb=NS%8;Q.fl=NS%6;
 Q.wall=(x,y,w,h,mat,b)=>{
  const L=bvAdj(b,24),D=bvAdj(b,-28),DD=bvAdj(b,-52);
  F(OUT,x-1,y-1,w+2,h+2);F(b,x,y,w,h);
  if(mat==='plank'){for(let j=2;j<h-1;j+=3)F(D,x,y+j,w,1);for(let j=0;j<h-1;j+=3)for(let i=0;i<w;i++)if(nz(i,j,1)<.12)F(L,x+i,y+j,1,1);for(let i=4+(nz(1,1,2)*3|0);i<w-2;i+=7)for(let j=0;j<h;j+=3)F(DD,x+i,y+j,1,1)}
  else if(mat==='stone'){for(let j=0,r=0;j<h-1;j+=3,r++){F(D,x,y+j+2,w,1);for(let i=(r&1)?3:0;i<w-1;i+=6)F(D,x+i,y+j,1,3);for(let i=1;i<w-3;i+=6)if(nz(i,j,3)<.5)F(L,x+i+((r&1)?3:0),y+j,2,1)}}
  else if(mat==='brick'){for(let j=0,r=0;j<h-1;j+=2,r++){F(D,x,y+j+1,w,1);for(let i=(r&1)?2:0;i<w;i+=4)F(D,x+i,y+j,1,1);for(let i=0;i<w;i+=4)if(nz(i,j,4)<.25)F(L,x+i+1,y+j,2,1)}}
  else if(mat==='timber'){const T='#5d3f22';F(T,x,y,w,1);F(T,x,y+h-3,w,1);const st=Math.max(7,(w/3)|0);for(let i=0;i<w;i+=st)F(T,x+i,y,1,h-2);F(T,x+w-1,y,1,h-2);
   for(let k=0;k<Math.min(4,h-5);k++){F(T,x+1+k,y+1+k,1,1);F(T,x+w-2-k,y+1+k,1,1)}for(let i=0;i<w*h/20;i++)if(nz(i,7,5)<.5)F(L,x+(nz(i,1,6)*w|0),y+(nz(i,2,6)*h|0),1,1)}
  else if(mat==='concrete'){for(let i=8;i<w-1;i+=8)F(D,x+i,y,1,h);for(let j=8;j<h-1;j+=8)F(D,x,y+j,w,1);for(let i=0;i<w*h/16;i++)if(nz(i,8,7)<.6)F(nz(i,9,7)<.5?L:D,x+(nz(i,1,8)*w|0),y+(nz(i,2,8)*h|0),1,1)}
  else if(mat==='glass'){for(let i=3;i<w-1;i+=4)F(bvAdj(b,-18),x+i,y,1,h);for(let j=3;j<h-1;j+=4)F(bvAdj(b,-18),x,y+j,w,1);for(let k=0;k<h;k+=5){F('#cfeaf8',x+2+((k*2)%(Math.max(1,w-4))),y+k,2,1)}}
  else{for(let i=0;i<w*h/14;i++){const px=x+(nz(i,1,9)*w|0),py=y+(nz(i,2,9)*h|0);F(nz(i,3,9)<.5?L:D,px,py,1,1)}if(mat==='marble')for(let j=4;j<h-2;j+=5)F(D,x+1,y+j,w-3,1)}
  F(L,x,y,1,h);F(D,x+w-2,y,2,h);F(DD,x,y+h-1,w,1)};
 // trapezoid roof; eaves row is bottom, width w; top width tw
 Q.roof=(x,y,w,h,tw,kind,col)=>{
  const L=bvAdj(col,34),D=bvAdj(col,-36),DD=bvAdj(col,-60);let cb=col;if(kind==='slate')cb=bvMix(col,'#6c7480',.5);else if(kind==='turf')cb=bvMix(col,'#6f8f3c',.55);else if(kind==='thatch')cb=bvMix(col,'#d8b868',.45);else if(kind==='metal')cb=bvMix(col,'#9fb0a8',.3);
  const l2=bvAdj(cb,32),d2=bvAdj(cb,-34);
  for(let r=0;r<h;r++){const fr=h>1?r/(h-1):1,rw=Math.max(1,Math.round(tw+(w-tw)*fr)),x0=x+((w-rw)>>1);
   F(OUT,x0-1,y+r,rw+2,1);F(cb,x0,y+r,rw,1);
   if(kind==='shingle'||kind==='slate'){if(r%2===1)F(d2,x0,y+r,rw,1);for(let i=((r>>1)&1)?1:3;i<rw;i+=4)F(d2,x0+i,y+r-(r%2?0:0),1,1);if(r%2===0)for(let i=0;i<rw;i+=4)F(l2,x0+i,y+r,1,1)}
   else if(kind==='tile'){if(r%3===2)F(d2,x0,y+r,rw,1);for(let i=(r%6<3)?0:2;i<rw;i+=4)F(l2,x0+i,y+r,2,1);for(let i=(r%6<3)?2:0;i<rw;i+=4)F(d2,x0+i,y+r,1,1)}
   else if(kind==='thatch'){for(let i=0;i<rw;i++){if((i+r)%3===0)F(d2,x0+i,y+r,1,1);else if(nz(i,r,10)<.22)F(l2,x0+i,y+r,1,1)}}
   else if(kind==='turf'){for(let i=0;i<rw;i++){if(nz(i,r,11)<.3)F('#5f8a35',x0+i,y+r,1,1);else if(nz(i,r,12)<.15)F('#8fb85a',x0+i,y+r,1,1)}}
   else if(kind==='metal'){for(let i=1;i<rw;i+=3)F(l2,x0+i,y+r,1,1);for(let i=2;i<rw;i+=3)F(d2,x0+i,y+r,1,1)}
   else if(kind==='crystal'){for(let i=0;i<rw;i++){if((i+r)%4===0)F('#e8f6ff',x0+i,y+r,1,1);else if((i+r)%4===2)F(d2,x0+i,y+r,1,1)}}
   F(l2,x0,y+r,1,1);F(d2,x0+rw-1,y+r,1,1);if(rw>3)F(d2,x0+rw-2,y+r,1,1)}
  F(OUT,x+((w-tw)>>1)-1,y-1,tw+2,1);F(DD,x,y+h-1,w,1);F(OUT,x-1,y+h-1,1,1);F(OUT,x+w,y+h-1,1,1)};
 Q.flat=(x,y,w,h,kind,col)=>{
  F(OUT,x-1,y-1,w+2,h+2);F(col,x,y,w,h);F(bvAdj(col,30),x,y,w,1);F(bvAdj(col,-40),x,y+h-1,w,1);F(bvAdj(col,-22),x+w-2,y,2,h);
  if(kind==='solar'){for(let i=1;i<w-3;i+=4){F('#233a66',x+i,y+1,3,Math.max(1,h-3));F('#4a74b8',x+i,y+1,3,1);F('#8fb4e8',x+i,y+1,1,1)}}
  else if(kind==='garden'){F('#5f9b3c',x,y-1,w,1);for(let i=0;i<w;i++)if(nz(i,1,13)<.4)F('#86c45a',x+i,y-1,1,1);for(let i=2;i<w-3;i+=5){F(OUT,x+i-1,y-3,4,3);F('#3f7a2c',x+i,y-3,3,2);F('#6fb04a',x+i,y-3,1,1)}}
  else if(kind==='crenel'){for(let i=0;i<w;i+=3){F(OUT,x+i-1,y-3,4,3);F(col,x+i,y-2,2,2)}}};
 Q.dome=(cxp,y,r,col,ribs)=>{const L=bvAdj(col,38),D=bvAdj(col,-34);
  for(let i=0;i<r;i++){const t=r-i-.5,hw=Math.max(1,Math.round(Math.sqrt(Math.max(0,r*r-t*t)))),x0=cxp-hw;F(OUT,x0-1,y+i,hw*2+2,1)}
  F(OUT,cxp-r-1,y+r-1,2*r+2,1);
  for(let i=0;i<r;i++){const t=r-i-.5,hw=Math.max(1,Math.round(Math.sqrt(Math.max(0,r*r-t*t)))),x0=cxp-hw;F(col,x0,y+i,hw*2,1);F(L,x0,y+i,Math.min(2,hw),1);F(D,x0+hw*2-Math.min(2,hw),y+i,Math.min(2,hw),1);if(ribs)for(let k=-hw+3;k<hw-1;k+=3)F(D,cxp+k,y+i,1,1)}
  F(OUT,cxp-1,y-3,3,3);F(Q.acc,cxp,y-3,1,2)};
 Q.win=(x,y,shape,lit,fr)=>{fr=fr||'#f2ead0';const gl=lit?'#ffd36e':'#79b4e2',gh=lit?'#fff0b0':'#bfe3f7';
  if(shape==='slit'){F(OUT,x,y-1,3,6);F(gl,x+1,y,1,4);F(gh,x+1,y,1,1);return}
  if(shape==='round'){F(OUT,x-1,y,5,4);F(OUT,x,y-1,3,6);F(gl,x,y,3,3);F(gh,x,y,1,1);F(fr,x+1,y,1,3);F(fr,x,y+1,3,1);return}
  F(OUT,x-1,y-1,5,6);if(shape==='arch'){F(OUT,x-1,y-1,5,6);F(gl,x,y+1,3,3);F(gl,x+1,y,1,1);F(gh,x,y+1,1,1)}else{F(gl,x,y,3,4);F(gh,x,y,1,1);if(shape==='cross'){F(fr,x+1,y,1,4);F(fr,x,y+1,3,1)}}
  F(fr,x-1,y+4,5,1)};
 Q.band=(x,y,w,lit)=>{F(OUT,x-1,y-1,w+2,4);F(lit?'#ffd36e':'#7fbbe6',x,y,w,2);for(let i=1;i<w-1;i+=5)F('#d4efff',x+i,y,2,1);F(bvAdj('#7fbbe6',-40),x,y+2,w,1)};
 Q.door=(x,y,w,h,style,col)=>{
  F(OUT,x-1,y-1,w+2,h+1);
  if(style==='glass'){F('#9fd0ee',x,y,w,h);F('#dff1fb',x,y,1,h);F('#56666f',x+(w>>1),y,1,h);F('#56666f',x,y,w,1);return}
  F(col,x,y,w,h);F(bvAdj(col,22),x,y,1,h);F(bvAdj(col,-26),x+w-1,y,1,h);for(let i=2;i<w-1;i+=2)F(bvAdj(col,-22),x+i,y,1,h);
  if(style==='arch'){F(OUT,x-1,y-1,1,2);F(OUT,x+w,y-1,1,2);F(OUT,x,y-1,1,1);F(OUT,x+w-1,y-1,1,1)}
  F('#e8c14a',x+w-2,y+(h>>1),1,1)};
 Q.flagDraw=(x,y,len=8)=>{F('#d8c7a1',x,y,1,len);F(OUT,x,y-1,1,1);F(OUT,x+1,y-1,7,1);if(n.flag&&window.WBFlag){const pxs=WBFlag.px(n.flag,6,5);for(let j=0;j<5;j++)for(let i=0;i<6;i++)F(pxs[j*6+i],x+1+i,y+j,1,1)}else{F(Q.nat,x+1,y,6,5);F(Q.natL,x+1,y,6,1);F(Q.natD,x+1,y+4,6,1)}F(OUT,x+7,y,1,5);F(OUT,x+1,y+5,6,1);
  if(!n.flag){const g3=BV_G3[Q.emb%6];for(let j=0;j<3;j++)for(let i=0;i<3;i++)if(g3[j][i]==='#')F(Q.acc,x+2+i,y+1+j,1,1)}};
 Q.flags=[];Q.flag=(x,y,len=8)=>{Q.flags.push([x,len])};
 // flags are planted on the top surface of the finished building so no pole ever floats
 Q.flush=()=>{const W2=c.width,H2=c.height,d=g.getImageData(0,0,W2,H2).data;const top=px=>{if(px<0||px>=W2)return-1;for(let yy=0;yy<H2;yy++)if(d[(yy*W2+px)*4+3]>8)return yy;return-1};
  for(const [fx,len] of Q.flags){let best=-1,bx=0;for(let o=0;o<=16&&best<0;o++)for(const sd of o?[1,-1]:[0]){const px=fx+OX+sd*o,t=top(px);if(t>=0){best=t;bx=px;break}}
   if(best<0)continue;Q.flagDraw(bx-OX,best-OY-len,len+1)}Q.flags=[]};
 Q.emblem=(x,y,col)=>{const g5=BV_G5[Q.emb];for(let j=0;j<5;j++)for(let i=0;i<5;i++)if(g5[j][i]==='#')F(col,x+i,y+j,1,1)};
 Q.chim=(x,y,h,w=3)=>{F(OUT,x-1,y-1,w+2,h+1);F('#8a8070',x,y,w,h);F('#b5aa94',x,y,1,h);F('#6a6254',x+w-1,y,1,h);F('#3b342b',x,y,w,1);Q.smoke.push([x+(w>>1),y-1])};
 Q.crate=(x,y,col)=>{col=col||'#a67c4a';F(OUT,x-1,y-1,5,5);F(col,x,y,3,3);F(bvAdj(col,28),x,y,3,1);F(bvAdj(col,-34),x,y+2,3,1);F(bvAdj(col,-34),x+1,y+1,1,1)};
 Q.barrel=(x,y)=>{F(OUT,x-1,y-1,5,6);F('#9a6a3a',x,y,3,4);F('#c28a52',x,y,1,4);F('#4a3524',x,y+1,3,1);F('#4a3524',x,y+3,3,1)};
 Q.hay=(x,y)=>{F(OUT,x-1,y-1,6,5);F('#e0c060',x,y,4,3);F('#f2dc88',x,y,4,1);F('#b89840',x,y+2,4,1);F('#b89840',x+1,y,1,3)};
 Q.bush=(x,y)=>{F(OUT,x-1,y-1,5,4);F('#4f8f35',x,y,3,2);F('#7bbf50',x,y,2,1);F('#3a6f28',x+1,y+1,2,1)};
 Q.lamp=(x,y)=>{F(OUT,x-1,y-1,3,6);F('#3b3b3b',x,y+1,1,4);F('#ffe07a',x,y,1,1)};
 Q.fence=(x,y,w)=>{for(let i=0;i<w;i+=2){F(OUT,x+i-1,y-1,3,4);F('#a8844c',x+i,y,1,2)}F('#c9a468',x,y,w,1)};
 Q.sign=(x,y,col)=>{F(OUT,x-1,y-1,7,5);F(col||'#d8b868',x,y,5,3);F(bvAdj(col||'#d8b868',-40),x,y+2,5,1);F(Q.nat,x+2,y+1,1,1)};
 Q.found=(x,y,w,col)=>{col=col||'#8b8678';F(OUT,x-1,y,w+2,3);F(col,x,y,w,2);F(bvAdj(col,26),x,y,w,1);F(bvAdj(col,-30),x,y+1,w,1)};
 return Q}

// ---- culture (n.style 0..3) x age (0..3) architecture table ----
const BV_STY=[
 [{mat:'plank',wc:'#a67c4a',rk:'thatch',pitch:'hip',win:'round',door:'arch',fx:'moss bush'},
  {mat:'timber',wc:'#e8dab0',rk:'shingle',pitch:'steep',win:'cross',door:'arch',fx:'vines flowers shutters'},
  {mat:'brick',wc:'#b4684a',rk:'metal',pitch:'hip',win:'arch',door:'sq',fx:'vines chim dormer'},
  {mat:'concrete',wc:'#dce4d4',rk:'garden',pitch:'flat',win:'band',door:'glass',fx:'tree'}],
 [{mat:'stone',wc:'#8c8a7c',rk:'turf',pitch:'hip',win:'slit',door:'sq',fx:'pelt'},
  {mat:'stone',wc:'#a2a090',rk:'slate',pitch:'steep',win:'slit',door:'arch',fx:'shield'},
  {mat:'brick',wc:'#7a5a50',rk:'slate',pitch:'hip',win:'sq',door:'sq',fx:'chim iron'},
  {mat:'concrete',wc:'#9ea3a6',rk:'solar',pitch:'flat',win:'band',door:'glass',fx:'antenna'}],
 [{mat:'timber',wc:'#efe2b8',rk:'shingle',pitch:'hip',win:'cross',door:'arch',fx:'awning sign'},
  {mat:'brick',wc:'#b9694a',rk:'tile',pitch:'step',win:'cross',door:'arch',fx:'shutters'},
  {mat:'brick',wc:'#a65a40',rk:'slate',pitch:'hip',win:'arch',door:'arch',fx:'clock chim cornice'},
  {mat:'glass',wc:'#6ea0c4',rk:'solar',pitch:'flat',win:'band',door:'glass',fx:'gold spire'}],
 [{mat:'plaster',wc:'#dcd5ee',rk:'thatch',pitch:'cone',win:'round',door:'arch',fx:'star'},
  {mat:'stone',wc:'#cfd2e0',rk:'tile',pitch:'dome',win:'arch',door:'arch',fx:'star arches'},
  {mat:'marble',wc:'#eceef4',rk:'metal',pitch:'dome',win:'arch',door:'arch',fx:'columns'},
  {mat:'glass',wc:'#e2edf6',rk:'crystal',pitch:'flat',win:'band',door:'glass',fx:'glow crystal'}]];
function bvNew(w,h,n,e,v){const Q=bvCtx(w,h,n,e,v);Q.k=BV_STY[(n.style|0)%4][Math.min(3,e|0)];Q.has=s=>Q.k.fx.indexOf(s)>=0;return Q}
// Generic building body: walls, roof by pitch, doors, windows and culture/age details.
function bvHouse(Q,o){
 const k=Q.k,F=Q.F,x=o.x,y=o.y,w=o.w,wh=o.wh,rh=o.rh,fl=o.fl||1,wy=y+rh,nd=o.doors||1,doorH=o.doorH||7,fh=Math.floor((wh-3)/fl),pitch=o.pitch||k.pitch,has=Q.has;
 let wc=o.wc||k.wc,mat=o.mat||k.mat;
 // tall stepped brick gable (guild townhouses) is drawn behind the walls
 if(pitch==='step'){const st=Math.max(2,Math.min(4,(rh/2)|0));for(let s=0;s<st;s++){const sw=w-2-s*4;if(sw<4)break;Q.wall(x+((w-sw)>>1),wy-(s+1)*2,sw,3,mat,wc)}F(OUT,x+((w-2)>>1)-1,wy-st*2-2,4,2);F(Q.acc,x+((w-2)>>1),wy-st*2-1,2,1);F(Q.nat,x+1,wy-2,w-2,1)}
 Q.wall(x,wy,w,wh,mat,wc);
 if(pitch==='hip'||pitch==='steep'){Q.roof(x,y,w,rh,pitch==='steep'?Math.max(2,(w/6)|0):Math.max(4,(w*.45)|0),k.rk,Q.nat);F(Q.natL,x,wy-1,w,1)}
 else if(pitch==='cone'){Q.roof(x,y+2,w,rh-2,1,k.rk,Q.nat);F(OUT,x+(w>>1)-1,y-1,3,3);F(Q.acc,x+(w>>1),y,1,1)}
 else if(pitch==='dome'){const r=Math.min(rh,w>>1);F(Q.natD,x,wy-1,w,1);F(OUT,x,wy-2,w,1);F(bvAdj(wc,10),x,wy-2,w,1);Q.dome(x+(w>>1),y+rh-r-1,r,Q.nat,true)}
 else if(pitch==='flat'){Q.flat(x,wy-2,w,3,'',Q.nat);if(k.rk==='solar'||k.rk==='garden'){Q.flat(x+1,wy-5,w-2,3,k.rk,bvAdj(wc,-20))}}
 // wall details behind openings
 if(has('iron'))for(let j=3;j<wh-2;j+=7)F('#3d4044',x+1,wy+j,w-3,1);
 if(has('gold')||k.mat==='glass'){F(Q.acc,x,wy,w,1);F(Q.acc,x,wy+wh-3,w,1)}
 if(has('cornice'))F(bvAdj(wc,38),x-1,wy,w+2,1);
 // doors
 const dcx=[];for(let i=0;i<nd;i++)dcx.push(x+Math.round((i+.5)*w/nd));
 for(const d of dcx){const dw=nd>1?3:(o.bigDoor?5:4);Q.door(d-(dw>>1),wy+wh-doorH-1,dw,doorH,k.door,Q.doorC);
  if(has('arches')||has('columns')){const dd=d-(dw>>1);F(OUT,dd-3,wy+wh-doorH-2,2,doorH+1);F(bvAdj(wc,16),dd-3,wy+wh-doorH-1,1,doorH);F(OUT,dd+dw+1,wy+wh-doorH-2,2,doorH+1);F(bvAdj(wc,16),dd+dw+1,wy+wh-doorH-1,1,doorH);F(bvAdj(wc,40),dd-4,wy+wh-doorH-3,dw+8,1)}
  if(has('awning')){const dd=d-(dw>>1);for(let i=-2;i<dw+2;i++)F(i%2?'#f4efe0':Q.nat,dd+i,wy+wh-doorH-3,1,2);F(OUT,dd-3,wy+wh-doorH-4,dw+6,1);F(bvAdj(Q.natD,0),dd-2,wy+wh-doorH-1,dw+4,1)}
  if(has('bush')&&nd===1){Q.bush(d-dw-2,wy+wh-3);Q.bush(d+dw,wy+wh-3)}
  if(has('flowers')&&nd===1){F('#6b4426',d-dw-3,wy+wh-3,3,1);F(['#e24a3a','#f2c44a','#e86ab0'][Q.fl%3],d-dw-3,wy+wh-4,1,1);F('#f4efe0',d-dw-1,wy+wh-4,1,1)}}
 // windows
 for(let f=0;f<fl;f++){const wyy=wy+2+f*fh,ground=f===fl-1;
  if(k.win==='band'){if(ground&&nd>0){const dd=dcx[0],bw=Math.max(3,Math.floor((dd-x-5)));if(nd===1){Q.band(x+2,wyy,Math.max(3,dd-x-6));Q.band(dd+4,wyy,Math.max(3,x+w-dd-6))}else Q.band(x+2,wyy,w-4)}else Q.band(x+2,wyy,w-4,Q.nz(f,1,20)<.3)}
  else{const c=o.wc2||Math.max(2,Math.round(w/7));for(let i=0;i<c;i++){const wxc=x+Math.round((i+.5)*w/c);if(ground&&dcx.some(d=>Math.abs(d-wxc)<5))continue;
    const wx=wxc-1,lit=Q.nz(i,f,21)<.25;if(k.win==='slit'&&fh<6&&false)continue;
    if(has('shutters')){F(Q.shut,wx-3,wyy-1,2,5);F(bvAdj(Q.shut,-34),wx-3,wyy+1,2,1);F(Q.shut,wx+4,wyy-1,2,5);F(bvAdj(Q.shut,-34),wx+4,wyy+1,2,1)}
    Q.win(wx,wyy,k.win,lit);
    if(has('flowers')&&f===0){F('#6b4426',wx-1,wyy+5,5,1);F(['#e24a3a','#f2c44a','#e86ab0'][(Q.fl+i)%3],wx,wyy+4,1,1);F('#f4efe0',wx+2,wyy+4,1,1)}}}}
 if(has('moss'))for(let i=0;i<w;i++)if(Q.nz(i,3,22)<.35)F('#5f8a35',x+i,wy+wh-2-(Q.nz(i,4,22)*3|0),1,1);
 if(has('vines'))for(let j=0;j<wh-3;j++){if(Q.nz(1,j,23)<.7)F('#4f8f35',x+w-2-(Q.nz(2,j,23)*2|0),wy+wh-3-j,1,1);if(Q.nz(3,j,23)<.5)F('#7bbf50',x+(Q.nz(4,j,23)*2|0),wy+wh-3-j,1,1)}
 if(has('shield'))if(!(nd>1)){const sx=dcx[0]+5;F(OUT,sx-1,wy+3,5,6);F(Q.nat,sx,wy+4,3,4);F(Q.acc,sx+1,wy+4,1,4)}
 if(has('pelt')){const px=x+2;F('#6b4a30',px,wy+2,3,4);F('#8a6a48',px,wy+2,3,1);F('#3a2a18',px+1,wy+5,1,1)}
 if(has('star'))Q.emblem(x+(w>>1)-2,wy-4+(pitch==='dome'?1:0),Q.acc);
 // roof extras
 const ccx=x+(Q.nz(1,2,24)<.5?Math.round(w*.25):Math.round(w*.65));
 if(has('chim')&&(pitch==='hip'||pitch==='steep')){for(let i=0;i<nd;i++){const cx0=nd>1?dcx[i]-1:ccx;Q.chim(cx0,y-1,Math.max(3,rh-1),3)}}
 if(has('dormer')&&pitch==='hip'&&rh>=7){F(OUT,x+3,y+2,6,6);F(Q.natD,x+3,y+2,6,2);F('#79b4e2',x+4,y+4,4,3)}
 if(has('clock')){F(OUT,x+(w>>1)-2,wy-6,6,6);F('#f4efe0',x+(w>>1)-1,wy-5,4,4);F('#222',x+(w>>1)+1,wy-5,1,2);F('#222',x+(w>>1)+1,wy-4,2,1)}
 if(has('sign')&&nd===1)Q.sign(x+w-9,wy+4,'#d8b868');
 if(has('antenna')){F('#444',x+w-5,wy-9,1,7);F('#888',x+w-7,wy-8,5,1);F('#d44',x+w-5,wy-10,1,1)}
 if(has('spire')){F(OUT,x+(w>>1)-1,wy-12,3,10);F(Q.acc,x+(w>>1),wy-11,1,9);F('#fff',x+(w>>1),wy-12,1,1)}
 if(has('crystal')){for(let i=0;i<3;i++){const cxs=x+3+i*((w-8)>>1);F(OUT,cxs-1,wy-9-(i%2)*2,5,8);F('#cfe8ff',cxs,wy-8-(i%2)*2,3,6);F('#ffffff',cxs,wy-8-(i%2)*2,1,5);F('#8fb4e8',cxs+2,wy-7-(i%2)*2,1,5)}}
 if(has('glow')){F('rgba(160,220,255,.5)',x,wy+wh-2,w,1)}
 if(has('tree')){Q.bush(x-2,wy+wh-3);Q.bush(x+w,wy+wh-3)}
 Q.found(x-1,wy+wh-1,w+2,k.mat==='stone'?'#7b786c':'#8b8678');
 return{wy,dcx}
}
// ---- homes ----
function bvCottage(Q){const o=bvHouse(Q,{x:3,y:4,w:18,wh:12,rh:8,fl:1,wc2:2});if(Q.has('chim')||Q.k.pitch==='hip'||Q.k.pitch==='steep')if(!Q.smoke.length&&Q.k.pitch!=='flat'&&Q.k.pitch!=='dome')Q.chim(Q.nz(1,5,1)<.5?6:15,3,5,3);if(Q.k.pitch==='dome'||Q.k.pitch==='flat'||Q.k.pitch==='cone')Q.smoke=[];Q.flag(20,0,6)}
function bvManor(Q){bvHouse(Q,{x:4,y:5,w:28,wh:20,rh:9,fl:2,wc2:3,bigDoor:true});if(!Q.smoke.length&&Q.k.pitch!=='flat'&&Q.k.pitch!=='dome'&&Q.k.pitch!=='cone')Q.chim(8,3,6,3);Q.flag(2,0,7)}
function bvWorkers(Q){bvHouse(Q,{x:3,y:5,w:34,wh:18,rh:8,fl:2,wc2:4,doors:3});if(!Q.smoke.length&&Q.k.pitch!=='flat'&&Q.k.pitch!=='dome'&&Q.k.pitch!=='cone')for(const cx0 of [7,18,29])Q.chim(cx0,3,5,3)}
function bvApartment(Q){const o=bvHouse(Q,{x:3,y:9,w:22,wh:34,rh:6,fl:4,wc2:3,pitch:Q.k.pitch==='hip'||Q.k.pitch==='steep'||Q.k.pitch==='step'?'flat':Q.k.pitch});Q.flag(23,2,6)}
// ---- town hall / city centre / capital ----
function bvHall(Q,cap){
 const k=Q.k,F=Q.F,W=Q.w,m=W>>1,tw=cap?14:12;
 // central tower behind main block
 const tY=2;bvHouse(Q,{x:m-(tw>>1),y:tY,w:tw,wh:cap?24:20,rh:cap?9:8,fl:cap?3:2,wc2:2,doors:0,doorH:0,pitch:k.pitch==='step'?'steep':k.pitch});
 const mw=W-8,my=tY+(cap?16:13);
 const o=bvHouse(Q,{x:4,y:my,w:mw,wh:cap?20:16,rh:cap?6:6,fl:2,wc2:4,bigDoor:true,doorH:8,pitch:k.pitch==='step'?'hip':k.pitch==='dome'?'hip':k.pitch==='cone'?'hip':k.pitch});
 const dd=o.dcx[0];Q.emblem(dd-2,o.wy+2,Q.acc);
 Q.flag(2,my-6,8);Q.flag(W-9,my-6,8);
 // steps and plaza
 Q.found(m-6,o.wy+(cap?20:16)+1,12,'#a8a496');
}
// ---- castle ----
function bvCastle(Q){
 const k=Q.k,F=Q.F,W=34,st=bvAdj(k.mat==='glass'?'#9aa6ae':k.mat==='concrete'?k.wc:'#bdbbac',0),stD=bvAdj(st,-36);
 const tower=(x,y,w,h)=>{Q.wall(x,y,w,h,k.mat==='glass'||k.mat==='plaster'||k.mat==='plank'||k.mat==='timber'?'stone':k.mat,st);
  for(let j=5;j<h-4;j+=8){Q.win(x+(w>>1)-1,y+j,'slit',false)}
  if(k.pitch==='flat'||k.pitch==='step'||k.mat==='concrete'){for(let i=0;i<w;i+=3){F(OUT,x+i-1,y-3,4,3);F(st,x+i,y-2,2,2)}F(OUT,x-1,y-1,w+2,1)}
  else if(k.pitch==='dome'){Q.dome(x+(w>>1),y-w+2,(w>>1)+1,Q.nat,true)}
  else{Q.roof(x,y-8,w,8,1,k.rk,Q.nat)}};
 tower(1,12,9,16);tower(W-10,12,9,16);
 Q.wall(8,10,18,18,k.mat==='glass'||k.mat==='plank'||k.mat==='timber'||k.mat==='plaster'?'stone':k.mat,st);
 for(let i=8;i<26;i+=3){F(OUT,i-1,7,4,3);F(st,i,8,2,2)}
 Q.win(12,14,'slit',false);Q.win(20,14,'slit',false);Q.emblem(14,16,Q.acc);
 F(OUT,12,21,10,8);F('#3a2b1d',13,22,8,7);for(let i=13;i<21;i+=2)F('#5a4128',i,22,1,7);F('#8a8a90',13,22,8,1);F('#8a8a90',13,25,8,1);
 Q.flag(16,0,10);Q.found(0,28,W,'#8b8678');
}

// ---- working buildings ----
const bvRoofy=Q=>Q.k.pitch!=='flat'&&Q.k.pitch!=='dome'&&Q.k.pitch!=='cone';
function bvLogs(Q,x,y,rows){for(let r=0;r<rows;r++)for(let i=0;i<=rows-r;i++){const lx=x+r+i*3,ly=y-r*3;Q.F(OUT,lx-1,ly-1,5,4);Q.F('#8a5a30',lx,ly,3,2);Q.F('#c9965a',lx,ly,1,2);Q.F('#e0b87a',lx,ly,1,1);Q.F('#5c3a1c',lx+2,ly+1,1,1)}}
function bvFarm(Q){const e=Q.e,F=Q.F;
 bvHouse(Q,{x:2,y:3,w:15,wh:10,rh:7,fl:1,wc2:1,doors:1,bigDoor:true});
 if(e>=2){F(OUT,19,2,6,14);F('#c9ced0',20,4,4,11);F('#eef0f2',20,4,1,11);F('#8a9096',23,4,1,11);F(Q.nat,19,2,6,3);F(Q.natL,19,2,6,1);for(let j=7;j<14;j+=3)F('#9aa0a6',20,j,4,1)}
 const fx=e>=2?27:19,fy=11,fw=e>=2?9:11;F(OUT,fx-1,fy-1,fw+2,10);F('#7b5a33',fx,fy,fw,8);
 for(let i=0;i<fw;i+=2){F('#4f8f35',fx+i,fy,1,8);for(let j=1;j<8;j+=2)if(Q.nz(i,j,30)<.6)F(e>=1?'#e6c957':'#8fcf5a',fx+i,fy+j,1,1)}
 if(e>=3){F(OUT,fx-1,fy-3,fw+2,5);F('rgba(170,225,245,.85)',fx,fy-2,fw,3);F('#ffffff',fx+1,fy-2,2,1);for(let i=0;i<fw;i+=3)F('#56666f',fx+i,fy-2,1,3)}
 else if(e===1){F(OUT,fx+4,fy-5,3,6);F('#d8b060',fx+5,fy-4,1,5);F('#8a5a30',fx+4,fy-3,3,1);F('#e8cf78',fx+4,fy-5,3,1)}
 else if(e===2){F('#6fb0e0',fx,fy+3,fw,1)}
 Q.hay(2,18);Q.fence(fx,19,fw);Q.flag(0,0,6)}
function bvGranary(Q){const e=Q.e,F=Q.F;
 bvHouse(Q,{x:3,y:4,w:16,wh:14,rh:7,fl:1,wc2:1,doors:1,wc:Q.k.mat==='glass'?'#c8c4b0':undefined});
 for(let j=3;j<12;j+=3)F('rgba(0,0,0,.18)',4,11+j,14,1);
 if(e>=2){for(const sx of [-2,18]){F(OUT,sx,6,6,14);F('#c9ced0',sx+1,8,4,11);F('#eef0f2',sx+1,8,1,11);F('#8a9096',sx+4,8,1,11);F(Q.natL,sx,5,6,3);for(let j=10;j<18;j+=3)F('#9aa0a6',sx+1,j,4,1)}}
 Q.barrel(1,20);Q.crate(18,20);Q.hay(8,22)}
function bvLumber(Q,saw){const e=Q.e,F=Q.F;
 bvHouse(Q,{x:2,y:4,w:saw?18:15,wh:11,rh:7,fl:1,wc2:1,doors:1,mat:'plank',wc:'#9a7448'});
 bvLogs(Q,saw?22:19,19,3);
 // chopping stump + axe
 F(OUT,1,19,6,5);F('#8a5a30',2,20,4,3);F('#c9965a',2,19,4,1);F('#6c6c70',6,15,1,5);F('#c9cdc8',5,15,3,2);
 if(saw||e>=1){const sx=saw?22:19;F(OUT,sx-1,3,9,10);F('#5a5a60',sx,4,7,8);F('#c9ced0',sx+1,5,5,5);F('#7a7a80',sx+3,6,1,3);F('#7a7a80',sx+2,7,3,1);Q.chim(sx+1,0,4,2)}
 else Q.flag(18,0,7);
 if(e>=2)Q.chim(5,1,4,3)}
function bvQuarry(Q){const e=Q.e,F=Q.F;
 F(OUT,0,5,30,15);F('#8e8c7e',1,6,28,13);F('#6e6c60',3,8,24,9);F('#5d5b50',6,10,18,6);
 for(const [bx,by,bw] of [[1,5,6],[22,5,7],[10,8,5],[17,13,6]]){F(OUT,bx-1,by-1,bw+2,4);F('#b9b7a8',bx,by,bw,2);F('#d6d4c4',bx,by,bw,1);F('#7c7a6c',bx,by+2,bw,1)}
 for(let i=0;i<10;i++)if(Q.nz(i,1,31)<.5)F(['#e8c14a','#c97a4a','#cfcdbc'][i%3],4+(Q.nz(i,2,31)*22|0),9+(Q.nz(i,3,31)*8|0),1,1);
 // crane: wood -> iron -> yellow steel
 const cc=e===0?'#6b4426':e===1?'#5a5a60':'#e8b43a';F(OUT,13,0,3,16);F(cc,14,0,1,15);F(cc,8,1,12,1);F(bvAdj(cc,-40),9,2,10,1);F('#d8c7a1',10,2,1,6);F('#8a8a90',9,8,3,2);
 for(let i=0;i<3;i++)F(bvAdj(cc,-30),15-i,3+i*3,1,1);
 // cut blocks + cart
 F(OUT,22,15,7,6);F('#cfcdbc',23,16,5,4);F('#e6e4d4',23,16,5,1);F('#8a8a80',23,19,5,1);F('#3a2a18',23,21,2,1);F('#3a2a18',26,21,2,1);
 if(e>=3){F(OUT,0,14,8,6);F('#e8b43a',1,15,6,3);F('#2b2b2b',1,18,6,2);F('#79b4e2',5,15,2,2)}
 Q.flag(25,0,6)}
function bvSmith(Q,iron){const e=Q.e,F=Q.F;
 bvHouse(Q,{x:2,y:4,w:iron?20:16,wh:12,rh:7,fl:1,wc2:1,doors:1,mat:'stone',wc:'#8a8578'});
 // open forge with glowing coals
 const fx=iron?24:19;F(OUT,fx-1,8,8,12);F('#4a4640',fx,9,6,10);F('#ff7a2a',fx+1,15,4,3);F('#ffc84a',fx+2,16,2,1);F('#2a2622',fx,9,6,2);
 F(OUT,fx-1,19,8,4);F('#3d3d42',fx,20,6,2);F('#6c6c74',fx,19,6,1);F('#6c6c74',fx+1,20,1,2);
 Q.chim(iron?8:7,0,5,3);if(iron)Q.chim(17,1,5,3);
 F(Q.nat,2,17,2,1);Q.crate(1,20);F('#c9cdc8',iron?19:15,21,3,1);F('#8a5a30',iron?22:18,21,1,2);
 if(e>=2){F('#ff9b3a',fx+1,17,4,1)}}
function bvMarket(Q,trade){const e=Q.e,F=Q.F;
 if(e>=2||trade){bvHouse(Q,{x:4,y:1,w:trade&&e<2?14:22,wh:9,rh:5,fl:1,wc2:2,doors:1,pitch:e>=3?'flat':'hip'})}
 const y0=12,sx=[2,16];for(let s=0;s<2;s++){const x=sx[s]+(trade?1:0),aw=13;
  F(OUT,x-1,y0-1,aw+2,5);for(let i=0;i<aw;i++)F((i>>1)%2?'#f4efe0':s?Q.natL:Q.nat,x+i,y0,1,3);F(Q.natD,x,y0+3,aw,1);for(let i=0;i<aw;i+=2)F(OUT,x+i,y0+4,1,1);
  F('#6b4426',x,y0+4,1,7);F('#6b4426',x+aw-1,y0+4,1,7);F(OUT,x+1,y0+8,aw-2,4);F('#a6794a',x+1,y0+8,aw-2,2);F('#c9965a',x+1,y0+8,aw-2,1);
  const goods=s?['#e8c14a','#c97a4a','#8fcf5a','#e8c14a']:['#e24a3a','#e8c14a','#6bb04a','#e24a3a'];for(let i=0;i<4;i++){F(goods[i],x+2+i*3,y0+6,2,2);F('#fff',x+2+i*3,y0+6,1,1)}}
 Q.barrel(0,21);Q.crate(27,21);if(e>=1)Q.flag(15,6,8)}
function bvBarracks(Q){const e=Q.e,F=Q.F;
 bvHouse(Q,{x:4,y:3,w:24,wh:14,rh:7,fl:1,wc2:3,doors:1,bigDoor:true,doorH:8});
 // weapon rack and shields
 F(OUT,0,13,5,9);F('#7a5a38',1,14,1,7);F('#7a5a38',3,14,1,7);F('#c9cdc8',1,12,1,3);F('#c9cdc8',3,12,1,3);F('#6b4426',0,19,5,1);
 for(let i=0;i<2;i++){const sx=29+i,sy=11+i*5;}
 F(OUT,28,14,5,5);F(Q.nat,29,15,3,3);F(Q.acc,30,15,1,3);F(Q.acc,29,16,3,1);
 // training dummy
 F(OUT,29,19,4,5);F('#a8844c',30,20,2,3);F('#7a5a38',29,21,4,1);F('#d8c898',30,19,2,1);
 if(e>=2){F('#8a8468',0,23,10,2);F('#a89c78',1,22,8,1);F('#2d3a2d',22,23,10,1)}
 Q.flag(14,-3+0,6);}
function bvHospital(Q){const e=Q.e,F=Q.F;
 bvHouse(Q,{x:3,y:4,w:22,wh:18,rh:6,fl:2,wc2:3,doors:1,bigDoor:true,mat:e>=3?'glass':'plaster',wc:e>=3?'#d8ecf6':'#f0f2ea'});
 // red cross sign
 F(OUT,11,1,7,7);F('#fff',12,2,5,5);F('#d44b3f',14,2,1,5);F('#d44b3f',12,4,5,1);
 if(e>=2){F(OUT,22,16,9,8);F('#f4f6f4',23,17,7,5);F('#d44b3f',26,17,1,4);F('#d44b3f',25,18,3,1);F('#79b4e2',23,18,2,2);F('#222',24,22,2,1);F('#222',28,22,2,1)}
 else{Q.bush(0,22);F('#4f8f35',24,19,1,3);F('#e86ab0',24,18,1,1);F('#f4efe0',26,20,1,1)}
 Q.flag(1,0,6)}
function bvFactory(Q){const e=Q.e,F=Q.F,k=Q.k;
 // main hall with sawtooth roof
 Q.wall(3,12,24,13,k.mat==='glass'?'concrete':k.mat==='timber'||k.mat==='plank'||k.mat==='plaster'?'brick':k.mat,k.mat==='concrete'||k.mat==='glass'?'#a9aeb0':'#9a6a52');
 for(let t=0;t<3;t++){const tx=3+t*8;for(let r=0;r<6;r++){F(OUT,tx-1,6+r,r+3,1)}F(OUT,tx-1,12,9,1);for(let r=0;r<6;r++){F(Q.nat,tx,6+r,r+2,1);if(r%2)F(Q.natD,tx,6+r,r+2,1)}F('#79b4e2',tx+6,7,2,5);F('#bfe3f7',tx+6,7,1,5)}
 for(let i=0;i<3;i++)Q.win(6+i*7,15,'sq',Q.nz(i,1,33)<.3);
 Q.door(11,19,6,6,'sq','#3b4542');F('#e8c14a',11,19,6,1);
 // stacks
 const sc=e>=3?'#d8dcd8':'#8a5a48';for(const [sx,sh] of [[28,22],[32,18]]){F(OUT,sx-1,25-sh-1,5,sh+1);F(sc,sx,25-sh,3,sh);F(bvAdj(sc,28),sx,25-sh,1,sh);F(bvAdj(sc,-34),sx+2,25-sh,1,sh);F('#e4483b',sx,25-sh,3,1);F('#e8e0cc',sx,25-sh+2,3,1);Q.smoke.push([sx+1,25-sh-1])}
 if(e>=3){F(OUT,3,3,10,3);F('#233a66',4,4,8,2);F('#4a74b8',4,4,8,1)}
 Q.found(2,24,26,'#7b786c');Q.crate(1,21);Q.crate(30,22)}
function bvDepot(Q){const e=Q.e,F=Q.F,k=Q.k;
 Q.wall(2,6,22,12,k.mat==='glass'||k.mat==='timber'||k.mat==='plank'?'brick':k.mat,k.mat==='concrete'?'#a9aeb0':'#a8644a');
 // arched roof
 for(let r=0;r<5;r++){F(OUT,2+(4-r)*1-1,1+r,22-(4-r)*2+2,1);F(r%2?Q.natD:Q.nat,2+(4-r),1+r,22-(4-r)*2,1)}F(Q.natL,5,1,17,1);
 F(OUT,5,9,16,9);F('#2c2f33',6,10,14,8);F('#e8c14a',6,10,14,1);for(let i=7;i<20;i+=3)F('#3d4044',i,11,1,7);
 Q.win(4,8,'sq',false);Q.win(21,8,'sq',false);
 // rails and wagon
 F(OUT,0,22,34,3);F('#6a6a70',0,23,34,1);F('#4a3a2a',0,22,34,1);for(let i=1;i<34;i+=3)F('#5a4028',i,22,1,3);
 F(OUT,21,14,12,8);F(Q.nat,22,15,10,5);F(Q.natL,22,15,10,1);F(Q.natD,22,19,10,1);F('#2b2b2b',22,20,3,2);F('#2b2b2b',29,20,3,2);if(e>=3)F('#79b4e2',23,16,3,2);else F('#3b3b3b',23,12,3,3);
 Q.smoke.push([24,11]);Q.flag(0,0,7)}
function bvPower(Q){const e=Q.e,F=Q.F;
 Q.wall(2,14,20,13,'concrete','#a9aeb0');F(OUT,1,12,22,3);F('#7a8088',2,13,20,1);F(Q.nat,2,12,20,1);
 for(let i=0;i<3;i++)Q.win(5+i*6,17,'sq',false);Q.door(9,21,6,6,'sq','#3b4542');
 // two striped stacks and a cooling tower
 for(const [sx,sh] of [[24,26],[29,22]]){F(OUT,sx-1,27-sh-1,5,sh+1);F('#d8dcd8',sx,27-sh,3,sh);F('#e4483b',sx,27-sh+2,3,3);F('#e4483b',sx,27-sh+8,3,3);F('#8a9096',sx+2,27-sh,1,sh);Q.smoke.push([sx+1,27-sh-1])}
 for(let r=0;r<12;r++){const w=Math.round(10-3*Math.sin(r/11*Math.PI)),x0=12-(w>>1);F(OUT,x0-1,r,w+2,1);F(r%3?'#cfd0c8':'#dcdcd4',x0,r,w,1);F('#9a9a92',x0+w-2,r,2,1)}
 Q.smoke.push([12,0]);F(OUT,0,27,34,3);F('#5f6368',1,28,32,2);F('#e8c14a',2,28,6,1);Q.found(0,26,23,'#7b786c');
 if(e>=3){F(OUT,24,3,0,0)}}
function bvLab(Q){const e=Q.e,F=Q.F,k=Q.k;
 bvHouse(Q,{x:3,y:6,w:22,wh:17,rh:7,fl:2,wc2:3,doors:1,mat:'glass',wc:'#cfe4ee',pitch:k.pitch==='dome'?'dome':'flat'});
 // satellite dish + antenna
 F(OUT,22,0,8,6);F('#e8eaec',23,1,6,3);F('#c0c4c8',23,3,6,1);F('#8a9096',26,4,1,3);F(Q.acc,25,1,1,1);F('#444',4,1,1,5);F('#888',2,2,5,1);F('#d44',4,0,1,1);
 F(OUT,26,17,6,7);F('#79b4e2',27,18,4,5);F('#bfe3f7',27,18,1,5);Q.flag(0,0,6)}
function bvUniv(Q){const o=Q.k;Q.k={...o,fx:o.fx+' columns clock'};bvHall(Q,false);Q.k=o}
function bvMine(Q){const e=Q.e,F=Q.F;
 F(OUT,0,3,24,15);F('#666b64',1,4,22,13);F('#7e8379',3,4,18,3);F('#8f948a',2,5,5,3);F('#565a54',15,8,6,7);
 for(let i=0;i<14;i++)F(['#e8c14a','#c97a4a','#9fb8c8'][i%3],2+(Q.nz(i,1,34)*20|0),5+(Q.nz(i,2,34)*10|0),1,1);
 F(OUT,5,7,14,11);F('#10161a',6,8,12,10);F('#1c242a',7,9,10,9);
 const tc=e>=2?'#7a7a80':'#8a6841';F(tc,5,7,2,11);F(tc,17,7,2,11);F(tc,5,6,14,2);F(bvAdj(tc,30),5,6,14,1);if(e<2)for(let i=7;i<17;i+=4)F(tc,i,6,1,3);
 F('#6b6f74',7,17,10,1);F('#8a8a90',7,18,10,1);F(OUT,9,13,6,5);F('#4a4a52',10,14,4,3);F('#2b2b32',10,14,4,1);F('#e8c14a',11,13,2,1);F('#2b2b2b',10,17,1,1);F('#2b2b2b',13,17,1,1);
 Q.lamp(3,15);F('#ffe07a',2,14,3,1);
 if(e>=1){F(OUT,19,0,5,7);F('#6a6a70',20,1,3,5);F('#c9ced0',20,1,1,5);F('#222',21,3,1,1)}
 Q.flag(1,0,6)}

// ---- infrastructure ----
function bvHarbor(Q){const e=Q.e,F=Q.F;
 bvHouse(Q,{x:3,y:6,w:18,wh:13,rh:7,fl:1,wc2:2,doors:1});
 // anchor emblem
 F(OUT,9,10,5,6);F('#cfd6da',11,10,1,5);F('#cfd6da',10,11,3,1);F('#cfd6da',9,14,1,1);F('#cfd6da',13,14,1,1);F('#cfd6da',10,15,3,1);
 if(e>=2){const cc=e>=3?'#e8b43a':'#c04a3a';F(OUT,24,0,2,22);F(cc,25,1,1,20);F(OUT,22,0,10,3);F(cc,23,1,8,1);F('#9aa0a6',30,1,1,7);F(OUT,28,8,5,4);F('#3d5a8a',29,9,3,2);
  for(let i=0;i<3;i++){const bc=[Q.nat,'#d8b030','#4a7ab8'][i];F(OUT,23+i*0,15,0,0);}
  F(OUT,22,17,11,8);F(Q.nat,23,18,4,3);F('#d8b030',27,18,4,3);F('#4a7ab8',25,21,4,3);F(bvAdj(Q.nat,-40),23,20,4,1)}
 else{F(OUT,24,1,3,20);F('#6b4426',25,1,1,19);F('#6b4426',24,3,10,1);F('#d8c7a1',31,3,1,5);F(OUT,29,8,5,4);F('#a6794a',30,9,3,2);Q.barrel(24,19);Q.crate(28,19)}
 F(OUT,0,20,4,5);F('#d8c7a1',1,21,2,3);F('#b0a080',1,22,2,1);Q.flag(1,0,6)}
function bvGarage(Q){const e=Q.e,F=Q.F,k=Q.k;
 Q.wall(2,8,26,14,k.mat==='timber'||k.mat==='plank'||k.mat==='plaster'?'brick':k.mat==='marble'?'concrete':k.mat,k.mat==='concrete'||k.mat==='glass'?'#aeb2b0':'#a8a99c');
 Q.flat(2,5,26,4,'',Q.nat);F(Q.natL,3,6,24,1);
 for(const bx of [4,16]){F(OUT,bx-1,12,10,11);F('#2c2f33',bx,13,8,9);F('#e8c14a',bx,13,8,1);for(let j=15;j<22;j+=2)F('#3d4044',bx,j,8,1)}
 F('#d44b3f',5,17,5,4);F('#79b4e2',7,15,3,2);F('#111',5,21,2,1);F('#111',8,21,2,1);F('#f0e0a0',4,18,1,1);
 F(OUT,10,0,10,4);F(Q.acc,11,1,8,2);F(Q.nat,13,1,1,2);F(Q.nat,16,1,1,2);
 F('#555',23,18,1,4);F('#d44',22,17,3,1);F('#222',27,19,3,3);F('#222',27,22,3,1);F('#444',28,20,1,1);Q.found(1,22,28,'#7b786c')}
function bvArms(Q){const F=Q.F;
 Q.wall(2,10,30,13,'concrete','#8e9288');
 F(OUT,1,6,32,5);for(let i=0;i<5;i++){F('#5d6a58',2+i*6,7,5,3);F('#7d8a70',2+i*6,7,5,1);F('#3a4436',6+i*6,7,1,3)}F(Q.nat,2,10,30,1);
 for(const sx of [6,26]){F(OUT,sx-1,0,5,9);F('#6b665e',sx,1,3,8);F('#c9432f',sx,2,3,1);F('#e8e0c8',sx,3,3,1);F('#c9432f',sx,4,3,1);F('rgba(95,95,95,.45)',sx,-1,3,1)}
 F(OUT,12,14,11,9);F('#2a2c2e',13,15,9,8);for(let i=0;i<9;i+=2)F('#e8c14a',13+i,15,1,1);for(let i=1;i<9;i+=2)F('#222',13+i,15,1,1);F('#3d4044',13,18,9,1);F('#3d4044',13,21,9,1);
 for(let i=0;i<4;i++){F('#555',26+i*2,17,1,1);F('#c8a23a',26+i*2,18,1,4)}F(OUT,25,22,8,1);
 F(OUT,3,18,7,5);F('#6e8a4e',4,19,5,3);F('#566f3a',4,20,5,1);F('#c9b27a',4,19,1,3);
 F(Q.nat,15,12,5,2);Q.flag(1,0,6);Q.found(1,22,32,'#7b786c')}
function bvAirport(Q){const e=Q.e,F=Q.F,k=Q.k;
 Q.wall(2,10,26,13,k.mat==='plank'||k.mat==='timber'?'plaster':k.mat==='brick'&&e<2?'plaster':k.mat==='glass'?'concrete':k.mat,k.mat==='glass'?'#d0d6d8':'#dcdfd4');
 F(OUT,1,7,28,4);F('#8a9aa0',2,8,26,2);F(Q.nat,2,9,26,1);Q.band(4,13,22);Q.band(4,17,22);Q.door(12,19,6,5,'glass');
 // control tower
 F(OUT,31,6,5,17);F('#e8eae0',32,8,3,14);F('#aeb4b0',34,8,1,14);F(OUT,29,0,9,7);F('#79b4e2',30,1,7,4);F('#bfe3f7',30,1,2,4);F('#8a9096',29,5,9,1);F('#d44b3f',33,-1,1,2);
 // windsock and flag
 F('#888',1,0,1,8);F(OUT,2,0,5,3);F('#e8734a',2,1,5,1);F('#fff',3,1,1,1);F('#fff',5,1,1,1);Q.flag(24,0,6);Q.found(1,22,28,'#9a9a92')}
function bvNuclear(Q){const F=Q.F;
 for(const c0 of [7,22])for(let r=0;r<18;r++){const w=Math.round(11-4*Math.sin(r/17*Math.PI)),x0=Math.round(c0-w/2);F(OUT,x0-1,6+r,w+2,1);F(r%3===0?'#c9c9c2':'#dcdcd4',x0,6+r,w,1);F('#9a9a92',x0+w-2,6+r,2,1)}
 for(const c0 of [7,22])for(let i=0;i<3;i++){F('rgba(240,240,240,'+(.7-i*.2)+')',c0-2+i,5-i*2,4,2)}
 Q.smoke.push([7,3],[22,3]);
 F(OUT,0,23,36,3);F('#8a8a82',1,24,34,2);F(OUT,10,14,12,10);F('#c3c8c4',11,15,10,8);F('#dfe4df',11,15,1,8);
 for(let r=0;r<5;r++){F(OUT,12+r*0,11+r*0,0,0)}
 F(OUT,12,9,8,6);F('#b8bdb9',13,10,6,5);F('#7dff4a',15,17,2,2);F('#e8e8e0',13,15,6,1);F('#7dff4a',12,12,1,1);
 F(Q.nat,1,23,34,1);F(OUT,28,16,7,9);F('#e8e8e0',29,17,5,7);F('#e8c14a',30,19,3,3);F('#222',31,20,1,1);F('#222',31,21,1,1);Q.flag(0,0,6)}
// ---- culture landmarks (4 per culture, one per age) ----
function bvCirc(Q,cx,cy,r,col,hl){const F=Q.F;for(let y=-r-1;y<=r+1;y++)for(let x=-r-1;x<=r+1;x++){const d=x*x+y*y;if(d<=(r+1)*(r+1)&&d>r*r)F(OUT,cx+x,cy+y,1,1)}for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(x*x+y*y<=r*r){F(x*x+y*y>r*r*.55&&x+y>0?bvAdj(col,-30):(hl&&x+y<-r*.4?bvAdj(col,36):col),cx+x,cy+y,1,1)}}
function bvStones(Q,cx,cy,rx,ry,n,hh){const F=Q.F;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,sx=Math.round(cx+Math.cos(a)*rx),sy=Math.round(cy+Math.sin(a)*ry),h=hh+(i%2);F(OUT,sx-2,sy-h-1,5,h+2);F('#9a9a90',sx-1,sy-h,3,h+1);F('#c0c0b4',sx-1,sy-h,1,h+1);F('#6e6e64',sx+1,sy-h,1,h+1);if(i%3===0)F('#5f8a35',sx-1,sy,3,1)}}
const BV_LM=[
 [Q=>{const F=Q.F; // Elder Grove: ancient tree and standing stones
   bvStones(Q,16,28,12,3,8,3);F(OUT,12,12,9,17);F('#6b4426',13,12,7,16);F('#8a5a30',13,12,2,16);F('#4a2f18',18,12,2,16);F('#3a2312',15,20,3,8);
   bvCirc(Q,16,8,9,'#3f7a2c',true);bvCirc(Q,8,13,6,'#4f8f35',true);bvCirc(Q,24,13,6,'#4f8f35',true);bvCirc(Q,16,4,5,'#6fb04a',true);
   for(let i=0;i<8;i++)F(['#f2c44a','#e86ab0','#f4efe0'][i%3],4+(Q.nz(i,1,40)*24|0),3+(Q.nz(i,2,40)*14|0),1,1);Q.flag(1,16,7)},
  Q=>{const F=Q.F; // Canopy Watchtower: treetop platform
   F(OUT,12,10,8,24);F('#6b4426',13,10,6,23);F('#8a5a30',13,10,2,23);F('#4a2f18',17,10,2,23);for(let j=14;j<32;j+=4)F('#d8c7a1',9,j,2,1);F('#6b4426',9,14,1,18);F('#6b4426',22,14,1,18);
   F(OUT,3,13,26,5);F('#a6794a',4,14,24,3);F('#c9965a',4,14,24,1);bvCirc(Q,6,10,5,'#4f8f35',true);bvCirc(Q,26,10,5,'#4f8f35',true);
   F(OUT,10,2,12,10);F('#9a7448',11,5,10,7);F('#b48a58',11,5,2,7);Q.win(15,7,'round',true);Q.roof(11,0,10,5,4,'thatch',Q.nat);Q.flag(24,2,9);Q.found(10,32,12,'#7b786c')},
  Q=>{const F=Q.F,k=Q.k; // Living Foundry: forge grown into roots
   Q.wall(4,12,24,15,'plank','#8a6a40');Q.roof(4,5,24,8,8,'shingle',Q.nat);F(OUT,12,16,8,11);F('#2a1a10',13,17,6,10);F('#5fe86a',14,20,4,5);F('#c8ffc8',15,21,2,2);
   Q.chim(7,0,7,4);Q.chim(22,1,6,4);for(let i=0;i<10;i++)F(Q.nz(i,1,41)<.5?'#4f8f35':'#7bbf50',3+(Q.nz(i,2,41)*26|0),12+(Q.nz(i,3,41)*15|0),1,1);
   for(const rx of [1,28]){F(OUT,rx-1,20,4,9);F('#6b4426',rx,20,2,8);F('#8a5a30',rx,20,1,8)}Q.win(6,17,'round',true);Q.win(24,17,'round',true);Q.found(3,26,26,'#7b786c');Q.flag(15,0,0)},
  Q=>{const F=Q.F; // Verdant Nexus: glowing crystal orb in a ring of trees
   F(OUT,6,26,20,4);F('#8b8678',7,27,18,2);F('#b0ac9a',7,27,18,1);F(OUT,12,20,8,7);F('#7b786c',13,21,6,5);F('#a8a496',13,21,1,5);
   for(let i=0;i<5;i++){const r=13-i*2;for(let y=-r;y<=r;y++){const hw=Math.round(Math.sqrt(r*r-y*y));F('rgba(140,255,160,.14)',16-hw,13+y,hw*2,1)}}
   bvCirc(Q,16,13,7,'#3fd070',true);F('#d8ffe0',13,9,3,2);F('#fff',13,9,1,1);for(let i=0;i<6;i++)F('#9dffb0',8+(Q.nz(i,1,42)*16|0),4+(Q.nz(i,2,42)*18|0),1,1);
   bvCirc(Q,3,23,4,'#3f7a2c',true);bvCirc(Q,29,23,4,'#3f7a2c',true);Q.flag(26,10,8)}],
 [Q=>{const F=Q.F; // Stone Moot: ring of monoliths around a council fire
   for(let y=-7;y<=7;y++){const hw=Math.round(15*Math.sqrt(1-(y/7.5)*(y/7.5)));F(OUT,16-hw-1,21+y,hw*2+2,1)}for(let y=-6;y<=6;y++){const hw=Math.round(14*Math.sqrt(1-(y/7)*(y/7)));F(y>3?'#8b8678':'#a8a496',16-hw,21+y,hw*2,1)}bvStones(Q,16,20,12,5,10,5);F(OUT,12,18,8,5);F('#6e6e64',13,19,6,3);F('#8a8a80',13,19,6,1);F('#ff7a2a',14,15,4,5);F('#ffc84a',15,16,2,3);F('#fff0a0',16,17,1,1);Q.smoke.push([16,13]);
   F(OUT,0,8,3,17);F('#6b4426',1,8,1,16);F(OUT,1,7,7,6);F(Q.nat,2,8,5,4);Q.emblem(3,9,Q.acc)},
  Q=>{const F=Q.F; // Granite Bastion: squat fortified tower
   Q.wall(5,10,22,20,'stone','#9a988a');for(let i=4;i<28;i+=4){F(OUT,i-1,6,5,5);F('#9a988a',i,7,3,4);F('#c0beb0',i,7,1,4)}F(OUT,4,9,24,2);F('#6e6c60',5,10,22,1);
   for(let j=14;j<28;j+=6)Q.win(8,j,'slit',false),Q.win(21,j,'slit',false);F(OUT,12,20,8,10);F('#3a2b1d',13,21,6,9);for(let i=13;i<19;i+=2)F('#5a4128',i,21,1,9);F('#8a8a90',13,21,6,1);F('#8a8a90',13,25,6,1);
   Q.emblem(14,13,Q.acc);Q.flag(15,-1,0);Q.flag(2,0,8);Q.flag(24,0,8);Q.found(4,29,24,'#7b786c')},
  Q=>{const F=Q.F; // Mountain Works: furnace hall in rock
   F(OUT,0,8,32,22);F('#666b64',1,9,30,20);F('#7e8379',3,9,26,4);F('#565a54',20,14,10,12);for(let i=0;i<18;i++)F(['#e8c14a','#c97a4a','#9fb8c8'][i%3],2+(Q.nz(i,1,43)*28|0),10+(Q.nz(i,2,43)*18|0),1,1);
   Q.wall(5,14,22,15,'brick','#6a4a40');Q.roof(5,9,22,6,14,'slate',Q.nat);F(OUT,12,18,8,11);F('#1a1210',13,19,6,10);F('#ff7a2a',14,23,4,5);F('#ffc84a',15,24,2,3);F('#ff7a2a',20,28,8,1);
   Q.chim(6,0,10,4);Q.chim(24,2,8,4);Q.win(7,18,'sq',true);Q.win(22,18,'sq',true);Q.found(4,28,24,'#7b786c')},
  Q=>{const F=Q.F; // Highland Citadel: layered keep with towers
   const st='#aaa89a';Q.wall(8,10,24,22,'stone',st);Q.wall(0,18,10,14,'stone',bvAdj(st,-12));Q.wall(30,18,10,14,'stone',bvAdj(st,-12));
   for(const [tx,ty,tw] of [[3,8,5],[33,8,5],[17,2,8]]){const tb=ty+(tw>5?0:0);for(let i=0;i<tw+2;i+=2){F(OUT,tx-1+i,ty-3,3,3);F(st,tx+i,ty-2,2,2)}Q.flag(tx+(tw>>1),ty-12,10)}
   for(let i=9;i<31;i+=3){F(OUT,i-1,7,3,3);F(st,i,8,2,2)}for(let j=14;j<30;j+=7){Q.win(12,j,'slit',false);Q.win(26,j,'slit',false)}
   F(OUT,16,22,10,10);F('#3a2b1d',17,23,8,9);for(let i=17;i<25;i+=2)F('#5a4128',i,23,1,9);F('#8a8a90',17,23,8,1);Q.emblem(19,14,Q.acc);Q.found(0,31,40,'#7b786c')}],
 [Q=>{const F=Q.F; // Guild Exchange: pillared hall with scales
   Q.wall(3,14,26,16,'timber','#efe2b8');Q.roof(3,6,26,9,12,'shingle',Q.nat);F(OUT,12,1,8,6);F(Q.acc,13,2,6,4);F('#8a6a2a',15,2,2,1);F('#8a6a2a',13,3,6,1);F('#8a6a2a',13,3,1,2);F('#8a6a2a',18,3,1,2);
   for(const px of [5,10,20,25]){F(OUT,px-1,15,4,16);F('#f4efe0',px,15,2,15);F('#c8c0a0',px+1,15,1,15)}F(OUT,13,20,6,10);F('#6b4426',14,21,4,9);F(Q.acc,14,21,4,1);
   Q.win(7,19,'cross',false);Q.win(22,19,'cross',false);Q.flag(1,0,6);Q.flag(24,0,6);Q.found(2,29,28,'#8b8678')},
  Q=>{const F=Q.F; // Powder Arsenal: domed magazine with cannon
   Q.wall(4,16,24,14,'brick','#a65a40');Q.dome(16,5,12,Q.nat,true);F(OUT,11,22,10,8);F('#2c2f33',12,23,8,7);F('#6a6a70',12,23,8,1);
   Q.barrel(0,25);Q.barrel(3,26);Q.barrel(29,25);F(OUT,22,23,10,6);F('#2b2b2b',23,24,7,3);F('#555',29,25,3,1);F(OUT,24,26,5,4);F('#6b4426',25,27,3,2);F('#2b2b2b',26,28,1,1);Q.win(7,20,'slit',false);Q.win(23,20,'slit',false);Q.flag(15,-1,0);Q.found(3,29,26,'#7b786c')},
  Q=>{const F=Q.F; // Merchant Exchange: bourse with clock tower and ticker
   Q.wall(2,18,28,13,'brick','#a65a40');Q.flat(2,15,28,4,'',Q.nat);F(Q.acc,3,16,26,1);Q.wall(12,2,9,17,'brick','#b86a4a');Q.roof(12,-2,9,5,3,'slate',Q.nat);
   F(OUT,13,5,7,7);F('#f4efe0',14,6,5,5);F('#222',16,6,1,3);F('#222',16,8,2,1);Q.band(4,21,24);F('#ffd36e',6,21,3,1);F('#8fcf6a',12,21,3,1);F('#e24a3a',20,21,3,1);
   Q.door(14,24,5,7,'arch',Q.doorC);for(const px of [4,26]){F(OUT,px-1,19,4,12);F('#f4efe0',px,19,2,11)}Q.found(1,30,30,'#8b8678');Q.flag(23,6,8)},
  Q=>{const F=Q.F; // Sky Market: glass tower with gold crown
   Q.wall(6,14,20,40,'glass','#5f9cc4');for(let j=18;j<52;j+=6)F(Q.acc,6,j,20,1);for(let j=17;j<50;j+=6){Q.band(8,j,16,Q.nz(j,1,44)<.3)}
   Q.dome(16,6,9,'#f0c64a',true);F(OUT,15,-6,3,12);F('#fff',16,-5,1,10);Q.flag(19,-6,0);Q.door(12,48,8,6,'glass');F(OUT,2,24,6,30);F('#4a7ab8',3,25,4,28);F('#8fb4e8',3,25,1,28);F(OUT,24,30,6,24);F('#4a7ab8',25,31,4,22);F('#8fb4e8',25,31,1,22);Q.found(1,53,30,'#7b786c')}],
 [Q=>{const F=Q.F; // Sage Archive: library under a great dome
   Q.wall(3,16,26,14,'plaster','#dcd5ee');Q.dome(16,3,12,Q.nat,true);for(let i=0;i<4;i++){Q.win(6+i*6,20,'arch',i%2===0)}F(OUT,13,23,6,7);F('#4a3a6a',14,24,4,6);F(Q.acc,14,24,4,1);for(let i=0;i<5;i++)F(['#e24a3a','#4a7ab8','#e8c14a','#8fcf6a','#d878b8'][i],5+i*1,28,1,2);Q.emblem(14,16,Q.acc);Q.found(2,29,28,'#8b8678')},
  Q=>{const F=Q.F; // Astral Observatory: tower with telescope
   Q.wall(10,12,12,20,'stone','#cfd2e0');for(let j=15;j<30;j+=6)Q.win(15,j,'arch',j>20);Q.dome(16,4,6,Q.nat,true);F('#1e2a44',15,5,3,3);F(OUT,14,1,5,4);F('#cfd6e0',15,1,3,4);F('#8a96a8',17,1,1,4);F(OUT,13,14,6,1);Q.door(13,26,6,6,'arch',Q.doorC);
   for(let i=0;i<7;i++)F('#fff',3+(Q.nz(i,1,45)*26|0),2+(Q.nz(i,2,45)*14|0),1,1);Q.flag(1,16,8);Q.found(8,31,16,'#8b8678')},
  Q=>{const F=Q.F; // Academy of Sciences: portico, pediment and dome
   Q.wall(3,18,26,13,'marble','#eceef4');for(let i=0;i<5;i++){const px=5+i*5;F(OUT,px-1,18,4,13);F('#f8f8fc',px,18,2,12);F('#c8cad4',px+1,18,1,12)}
   F(OUT,2,12,28,7);F('#dcdfe8',3,13,26,5);for(let r=0;r<5;r++){const pw=6+r*5,px=16-(pw>>1);F(OUT,px-1,8+r,pw+2,1);F(Q.nat,px,8+r,pw,1);if(r%2)F(Q.natD,px,8+r,pw,1)}Q.emblem(14,13,Q.acc);Q.dome(16,0,7,Q.nat,true);Q.door(13,24,6,7,'arch',Q.doorC);Q.found(2,30,28,'#9a9a92')},
  Q=>{const F=Q.F; // Quantum Spire: stepped glowing tiers topped with an energy crystal
   F(OUT,3,28,26,4);F('#8a96a8',4,29,24,2);F('#c0c8d8',4,29,24,1);
   for(const [ty,th,tw] of [[22,6,20],[15,7,14],[8,7,8],[2,6,4]]){const x0=16-(tw>>1);F(OUT,x0-1,ty-1,tw+2,th+2);F('#a8b4c8',x0,ty,tw,th);F('#d8e4f4',x0,ty,2,th);F('#7a88a0',x0+tw-2,ty,2,th);F('#9fd0ff',x0,ty,tw,1);F('rgba(160,230,255,.9)',x0+1,ty+th-2,tw-2,1);for(let i=2;i<tw-2;i+=4)F('#e8f6ff',x0+i,ty+2,1,2)}
   F(OUT,14,-3,5,5);F('#cfeaff',15,-2,3,3);F('#fff',15,-2,1,1);F('rgba(160,230,255,.5)',13,-4,7,1);Q.flag(26,18,10)}]];
// ---- dispatcher ----
const BV_P={cottage:[26,28,bvCottage],manor:[38,38,bvManor],workers:[42,34,bvWorkers],apartment:[34,52,bvApartment],hall:[42,42,Q=>bvHall(Q,false)],capital:[48,50,Q=>bvHall(Q,true)],univ:[42,42,bvUniv],castle:[36,32,bvCastle],
 farm:[40,26,bvFarm],granary:[34,28,bvGranary],lumber:[34,26,Q=>bvLumber(Q,false)],sawmill:[36,26,Q=>bvLumber(Q,true)],quarry:[32,24,bvQuarry],smith:[36,26,Q=>bvSmith(Q,false)],ironworks:[38,26,Q=>bvSmith(Q,true)],
 market:[34,26,Q=>bvMarket(Q,false)],tradepost:[34,26,Q=>bvMarket(Q,true)],barracks:[36,28,bvBarracks],hospital:[34,32,bvHospital],factory:[38,30,bvFactory],armsfactory:[36,28,bvArms],depot:[36,27,bvDepot],power:[38,32,bvPower],lab:[36,34,bvLab],
 mine:[26,20,bvMine],harbor:[36,27,bvHarbor],garage:[34,25,bvGarage],airport:[42,28,bvAirport],nuclear:[40,35,bvNuclear]};
function bvKind(n,type){
 const lm=(CULTURE_LANDMARKS[n.style]||[]).indexOf(type);if(lm>=0)return'lm'+lm;
 if(type==='Oil Well')return null;
 if(/Capital Complex/.test(type))return'capital';if(/City Center|Town Hall|City Hall|District Hall/.test(type))return'hall';
 const T={'Manor':'manor','Worker Housing':'workers','Apartment':'apartment','Castle':'castle','Farm':'farm','Mechanized Farm':'farm','Automated Farm':'farm','Granary':'granary','Lumber Camp':'lumber','Sawmill':'sawmill','Quarry':'quarry','Blacksmith':'smith','Ironworks':'ironworks','Market':'market','Trading Post':'tradepost','Barracks':'barracks','Hospital':'hospital','Factory':'factory','Rail Depot':'depot','Power Plant':'power','Research Lab':'lab','University':'univ','Airport':'airport','Harbor':'harbor','Garage':'garage','Arms Factory':'armsfactory','Nuclear Plant':'nuclear','Mine':'mine','Space Administration':'spaceadmin','Spacecraft Factory':'spacefactory','Launch Pad':'launchpad'};
 return T[type]||'cottage'}
function bvClean(Q){ // attach (with a thin post) or delete any piece that hovers above the ground without touching the building
 const c=Q.c,w=c.width,h=c.height,im=Q.g.getImageData(0,0,w,h),d=im.data,lab=new Int32Array(w*h).fill(-1),comps=[];
 const op=i=>d[i*4+3]>8;
 for(let i=0;i<w*h;i++){if(lab[i]>=0||!op(i))continue;const id=comps.length,st=[i],px=[];lab[i]=id;while(st.length){const j=st.pop();px.push(j);const x=j%w,y=(j/w)|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;const k=ny*w+nx;if(lab[k]<0&&op(k)){lab[k]=id;st.push(k)}}}comps.push(px)}
 if(comps.length<2)return;let mi=0;comps.forEach((p,i)=>{if(p.length>comps[mi].length)mi=i});
 let gy=0;for(const j of comps[mi]){const y=(j/w)|0;if(y>gy)gy=y}
 comps.forEach((px,id)=>{if(id===mi)return;let bot=0;for(const j of px){const y=(j/w)|0;if(y>bot)bot=y}if(bot>=gy-2)return;
  let bestLen=99,bestCol=-1,bestY=0;for(const j of px){const x=j%w,y=(j/w)|0;for(let yy=y+1;yy<h&&yy-y<=16;yy++){const k=yy*w+x;if(lab[k]===mi){if(yy-y<bestLen){bestLen=yy-y;bestCol=x;bestY=y}break}if(lab[k]>=0&&lab[k]!==id)break}}
  if(bestCol>=0){for(let yy=bestY+1;yy<bestY+bestLen;yy++){const k=yy*w+bestCol;if(!op(k)){const o=k*4;d[o]=138;d[o+1]=122;d[o+2]=96;d[o+3]=255}}}
  else for(const j of px)d[j*4+3]=0});
 Q.g.putImageData(im,0,0)}
function bvTrim(Q){bvClean(Q); // crop empty rows (and equal margins left/right) so every building stands on the ground at its anchor
 const c=Q.c,w=c.width,h=c.height,d=Q.g.getImageData(0,0,w,h).data;let t=h,b=-1,l=w,r=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>8){if(y<t)t=y;if(y>b)b=y;if(x<l)l=x;if(x>r)r=x}
 if(b<0)return c;const m=Math.min(l,w-1-r),nw=w-m*2,nh=b-t+1,o=mkc(nw,nh);o.getContext('2d').drawImage(c,m,t,nw,nh,0,0,nw,nh);
 o.smoke=Q.smoke.map(p=>[p[0]+Q.OX-m,p[1]+Q.OY-t]);return o}
function bV2(n,type,e,v){
 let k=bvKind(n,type);if(!k)return null;const P=k[0]==='l'&&k[1]==='m'?[34,38,BV_LM[(n.style|0)%4][+k[2]]]:BV_P[k];if(!P||!P[2])return null;
 v=(v|0)%3;const key='v2|'+k+'|'+e+'|'+n.id+'|'+n.style+'|'+n.rgb.join(',')+'|'+(n.flag?n.flag.sig:'')+'|'+v;let s=SPR.get(key);if(s)return s;
 const Q=bvNew(P[0],P[1],n,e,v);P[2](Q);Q.flush();s=bvTrim(Q);s.sc=.1;SPR.set(key,s);return s}

function bSprite(n,type,e,v){return bV2(n,type,e,v)||bSpriteLegacy(n,type,e)}
function bSpriteLegacy(n,type,e){
 const k=bClass(n,type),key='b|'+k+'|'+e+'|'+n.rgb.join(',')+'|'+(n.flag?n.flag.sig:'')+'|'+n.style;let s=SPR.get(key);if(s)return s;
 const cult=n.culture||CULTURES[0],wall=WALLS[e],rM=shadeRGB(n.rgb,0),rL=shadeRGB(n.rgb,48),rD=shadeRGB(n.rgb,-52);
 const pal={o:OUT,R:rL,r:rM,q:rD,w:wall,K:'#79b4e2',D:'#6b4426',s:'#9b9686',b:'#a58c54'};
 let c,g,F;const begin=(w,h)=>{c=mkc(w,h);g=c.getContext('2d');F=(col,x,y,w2,h2)=>{g.fillStyle=col;g.fillRect(x,y,w2,h2)}};
 const flag=(x,y)=>{F('#d8c7a1',x,y,1,6);if(n.flag&&window.WBFlag){const pxs=WBFlag.px(n.flag,4,3);pxs.forEach((c,i)=>F(c,x+1+i%4,y+((i/4)|0),1,1))}else{F(n.css,x+1,y,4,3);F(shadeRGB(n.rgb,-45),x+1,y+2,4,1)}};
 if(k==='house'){
   if(e===3){const rows=[...TOWER_TOP];for(let i=0;i<3;i++)rows.push(...TOWER_FL);rows.push(...TOWER_BOT);s=pixMap(rows,{...pal,w:'#dccfa8',K:'#5f93c4',b:'#a38b52',s:'#8a8470'})}
   else{s=pixMap(HOUSE_MAP,{...pal,w:e===0?wall:e===1?'#cdc8b4':'#bd7152',s:e===0?'#9b9686':'#7d7a6e'});
     if(e>=1){const g2=s.getContext('2d');g2.fillStyle=OUT;g2.fillRect(10,0,4,4);g2.fillStyle='#8a8070';g2.fillRect(11,1,2,3);g2.fillStyle='#b5aa94';g2.fillRect(11,1,1,3)}
     if(e===2){const g2=s.getContext('2d');g2.fillStyle='rgba(60,25,15,.35)';for(let y=6;y<11;y+=2)for(let x=2;x<14;x+=3)g2.fillRect(x+(y%4?1:0),y,2,1)}}
 }else if(k==='hall'||k==='landmark'){
   begin(24,22);const lm=k==='landmark',gold=lm?cult.accent:'#f0c64a',goldD='#b98a2a';
   F(OUT,0,11,24,11);F(wall,1,12,22,8);F(['#9a8f78','#807f76','#6f5a4c','#8a9a9e'][e],1,19,22,2);
   for(const wx of [3,6,15,18]){F(OUT,wx,14,3,4);F('#79b4e2',wx,14,3,3)}
   F(OUT,0,8,24,5);F(rM,1,9,22,3);F(rL,1,9,22,1);F(rD,1,11,22,1);
   F(OUT,7,3,10,10);F(wall,8,5,8,7);F('#79b4e2',10,7,1,3);F('#79b4e2',13,7,1,3);
   if(e<2){F(OUT,10,0,4,2);F(gold,11,1,2,1);F(OUT,7,2,10,4);F(gold,8,3,8,1);F(goldD,8,4,8,1)}
   else{F(OUT,11,0,2,3);F('#e4483b',11,0,2,1);F(OUT,7,2,10,4);F('#9aa8ad',8,3,8,1);F('#6f7e84',8,4,8,1)}
   F(OUT,9,15,6,6);F('#5a3a20',10,16,4,5);F(gold,10,16,4,1);
   flag(2,2);if(lm){F(gold,1,9,22,1);F(cult.accent,11,7,2,2)}
 }else if(k==='castle'){
   begin(22,20);const st='#bdbbac',stD='#8d8b7d';
   F(OUT,3,8,16,12);F(st,4,9,14,10);F(stD,4,17,14,2);
   for(const tx of [0,15]){F(OUT,tx,3,7,17);F(st,tx+1,4,5,15);F(stD,tx+1,16,5,3);F(OUT,tx+2,8,1,3);F(OUT,tx+4,8,1,3);for(let i=0;i<7;i+=2){F(OUT,tx+i,1,1,3);F(st,tx+i,2,1,1)}F(OUT,tx,3,7,1)}
   F(OUT,8,12,6,8);F('#3a2b1d',9,13,4,7);F(n.css,9,9,4,3);F(shadeRGB(n.rgb,-45),9,11,4,1);F(OUT,10,0,1,3);F(n.css,11,0,3,2);
   for(let i=4;i<16;i+=2)F(OUT,i+3,7,1,2);
 }else if(k==='farm'){
   begin(18,14);F(OUT,2,0,14,4);F(rM,3,1,12,2);F(rL,3,1,12,1);F(OUT,3,4,12,6);F('#c9a97a',4,4,10,5);F('#6b4426',7,6,4,3);F('#e8d9a8',7,7,4,1);F('#e8d9a8',8,6,1,3);
   F('#7b5a33',0,10,18,4);for(let x=0;x<18;x+=2){F('#6fb04a',x,10,1,3);F('#e6c957',x,10,1,1)}
 }else if(k==='granary'){
   begin(16,14);F(OUT,2,2,12,12);F('#d3bb86',3,3,10,10);F('#b79c64',3,6,10,1);F('#b79c64',3,9,10,1);F(OUT,1,0,14,4);F(rM,2,1,12,2);F(rL,2,1,12,1);F(OUT,6,9,4,5);F('#5f4528',7,10,2,4);
 }else if(k==='lumber'){
   s=pixMap(HOUSE_MAP,{...pal,w:'#9a7448',s:'#6f5632',K:'#d8b878'});const g2=s.getContext('2d');g2.fillStyle='#5c3a1c';g2.fillRect(10,9,6,4);for(let i=0;i<3;i++){g2.fillStyle='#8a5a30';g2.fillRect(10,9+i*1.3|0,6,1);g2.fillStyle='#e0b070';g2.fillRect(10,9+i*1.3|0,1,1)}
 }else if(k==='quarry'){
   begin(16,11);F(OUT,0,3,16,8);F('#8e8c7e',1,4,14,6);F('#5d5b50',3,5,10,4);F('#b9b7a8',2,3,3,2);F('#b9b7a8',11,3,3,2);F('#cfcdbc',6,7,2,2);F('#6b4426',13,0,1,6);F('#6b4426',11,0,4,1);F('#d8dcd8',9,1,2,1);
 }else if(k==='smith'){
   s=pixMap(HOUSE_MAP,{...pal,R:'#6d6d6d',r:'#585858',q:'#3d3d3d',w:'#a9a597',K:'#ff9b3a',s:'#6f6c60'});const g2=s.getContext('2d');g2.fillStyle=OUT;g2.fillRect(10,0,4,4);g2.fillStyle='#5a5148';g2.fillRect(11,1,2,3);g2.fillStyle=n.css;g2.fillRect(1,6,14,1);
 }else if(k==='market'){
   begin(18,13);F(OUT,0,2,18,5);for(let i=0;i<8;i++)F(i%2?'#f2ead0':n.css,1+i*2,3,2,3);F('#6b4426',1,7,1,6);F('#6b4426',16,7,1,6);F(OUT,2,9,14,4);F('#a6794a',3,10,12,2);F('#e24a3a',4,8,2,2);F('#e8c14a',8,8,2,2);F('#6bb04a',12,8,2,2);
 }else if(k==='barracks'){
   begin(18,15);F(OUT,1,5,16,10);F('#9b8567',2,6,14,8);F('#7d6a50',2,12,14,2);F(OUT,0,3,18,4);F(rM,1,4,16,2);F(rL,1,4,16,1);F(OUT,7,10,4,5);F('#4a3524',8,11,2,4);F('#d8dcd8',3,8,1,4);F('#d8dcd8',2,9,3,1);F('#d8dcd8',14,8,1,4);F('#d8dcd8',13,9,3,1);flag(8,0);
 }else if(k==='hospital'){
   begin(16,14);F(OUT,1,3,14,11);F('#eef0e6',2,4,12,9);F(OUT,0,2,16,3);F('#9aa79a',1,3,14,1);F('#d44b3f',7,6,2,5);F('#d44b3f',5,8,6,2);F(OUT,6,11,4,3);F('#5a6a60',7,12,2,2);
 }else if(k==='harbor'){
   begin(20,14);F(OUT,2,3,16,11);F('#b08a58',3,4,14,9);F('#8a6a3e',3,9,14,1);F(OUT,1,1,18,4);F(rM,2,2,16,2);F(rL,2,2,16,1);F(OUT,8,9,4,5);F('#4a3524',9,10,2,4);F('#cfa860',4,6,3,3);F('#8a5a30',4,6,3,1);F('#cfa860',13,6,3,3);F('#8a5a30',13,6,3,1);F('#5a7fa8',9,6,2,2);F('#d8dcd8',9,5,2,1);
 }else if(k==='garage'){
   begin(20,14);F(OUT,0,4,20,10);F('#a8a99c',1,5,18,8);F(OUT,0,2,20,4);F(rM,1,3,18,2);F(rL,1,3,18,1);F(OUT,2,8,7,6);F('#2c2f33',3,9,5,5);F('#e8c14a',3,9,5,1);F(OUT,11,8,7,6);F('#2c2f33',12,9,5,5);F('#e8c14a',12,9,5,1);F('#d44b3f',4,11,3,2);F('#79b4e2',5,10,1,1);F('#111',4,13,1,1);F('#111',6,13,1,1);F(OUT,7,0,6,3);F(n.css,8,1,4,1);
 }else if(k==='airport'){
   begin(24,16);F(OUT,0,6,18,10);F('#dcdfd4',1,7,16,8);F('#79b4e2',2,9,14,3);F(OUT,0,4,18,3);F('#8a9aa0',1,5,16,1);F(n.css,1,6,16,1);F(OUT,17,0,7,5);F('#79b4e2',18,1,5,3);F(OUT,18,5,5,11);F('#e8eae0',19,6,3,9);F('#d44b3f',20,0,1,1);F(OUT,7,12,4,4);F('#3b4542',8,13,2,3);
 }else if(k==='nuclear'){
   begin(24,22);for(const c0 of [5,18])for(let r=0;r<14;r++){const w=Math.round(9-3*Math.sin(r/13*Math.PI)),x0=Math.round(c0-w/2);F(OUT,x0-1,4+r,w+2,1);F(r%3===0?'#c9c9c2':'#dcdcd4',x0,4+r,w,1)}
   F(OUT,0,19,24,3);F('#8a8a82',1,20,22,2);F(OUT,8,12,8,9);F('#c3c8c4',9,13,6,7);F('#7dff4a',11,14,2,2);F('#e8e8e0',10,13,4,1);F(n.css,1,19,22,1);
 }else if(k==='mine'){
   begin(16,13);F(OUT,0,3,16,10);F('#666b64',1,4,14,8);F('#7e8379',3,4,10,2);F(OUT,4,6,8,7);F('#10161a',5,7,6,6);F('#8a6841',4,6,1,7);F('#8a6841',11,6,1,7);F('#8a6841',4,5,8,1);F('#6b6f74',6,11,4,2);F('#2b2b32',7,10,2,1);F('#d8c7a1',2,0,1,4);F(n.css,3,0,3,2);
 }else if(k==='oilwell'){
   begin(14,16);F('#0d0a0c',0,13,14,3);F('#2a1f33',2,14,6,1);F('#7a5a38',5,2,1,11);F('#7a5a38',8,2,1,11);F('#7a5a38',4,5,6,1);F('#7a5a38',4,9,6,1);F('#6b6f74',2,12,10,2);F('#d44b3f',0,1,9,2);F('#2b2b32',0,3,2,2);F('#d8dcd8',10,0,1,3);F(n.css,11,0,3,2);
 }else{ // industry
   begin(22,17);F(OUT,0,5,22,12);F('#8e9a98',1,6,20,10);F(OUT,0,3,22,3);F('#6b7674',1,4,20,2);F(n.css,1,4,20,1);for(let i=0;i<4;i++)F('#f0d070',3+i*5,9,3,3);F(OUT,9,12,5,5);F('#3b4542',10,13,3,4);
   F(OUT,17,0,4,6);F('#7a6a5c',18,1,2,5);F('#e4483b',18,1,2,1);F('#e8e0cc',18,3,2,1);
 }
 SPR.set(key,s||c);return s||c;
}
const SMOKE_AT={smith:[11.5,.5],industry:[19,0],nuclear:[5,3]};

const TOWN_A=['Oak','Stone','River','Fair','High','Mill','Raven','Elm','Gold','Wolf','Amber','Frost','Iron','Moss','Sun','Hawk','Ash','Bright','Cold','Dun','Red','Lake','Pine','Storm'],TOWN_B=['ford','haven','ton','wick','bury','field','gate','port','hollow','brook','stead','mere','vale','crest','watch','holm'],usedTowns=new Set();
function townName(n){for(let k=0;k<60;k++){const nm=TOWN_A[R()*TOWN_A.length|0]+TOWN_B[R()*TOWN_B.length|0];if(!usedTowns.has(nm)){usedTowns.add(nm);return nm}}const nm='Newtown '+(usedTowns.size+1);usedTowns.add(nm);return nm}
let viewMode='nation';
function lbl(text,sx,sy,fill,size,bar){cx.font=`bold ${size}px "Trebuchet MS",sans-serif`;cx.textAlign='center';cx.textBaseline='middle';cx.lineJoin='round';cx.lineWidth=Math.max(3,size/3.5);cx.strokeStyle='rgba(14,18,12,.92)';cx.strokeText(text,sx,sy);cx.fillStyle=fill;cx.fillText(text,sx,sy);if(bar){const w=cx.measureText(text).width;cx.fillStyle=bar;cx.fillRect(sx-w/2,sy+size*.62,w,3)}}
function drawLabels(){
 cx.setTransform(1,0,0,1,0,0);const vw=cv.width,vh=cv.height;
 if(viewMode==='nation'){
   N.forEach(n=>{if(!n||!n.hs.length)return;let ax=0,ay=0;n.hs.forEach(h=>{ax+=h.x;ay+=h.y});ax/=n.hs.length;ay/=n.hs.length;
     const sx=(cam.x+cv.width/z/2+dXf(ax,cam.x+cv.width/z/2)-cam.x)*z,sy=(ay-cam.y)*z-Math.min(30,z*2.4);if(sx<-150||sy<-40||sx>vw+150||sy>vh+40)return;
     const size=Math.max(11,Math.min(16,z*2.4));wbPlate(n.name.toUpperCase(),sx,sy,size,n.css,n.rgb,{emblem:1,tail:1});
     if(z>3){lbl(n.hs.length+' bldgs · '+(n.districts||[]).filter(d=>d&&Hs.includes(d)).length+' towns',sx,sy+size+4,'#f3e6b0',Math.max(9,size*.6))}});
 }else if(z>=2.2){
   N.forEach(n=>{if(!n)return;(n.districts||[]).forEach(d=>{if(!d||!d.townName||!Hs.includes(d))return;
     const sx=(cam.x+cv.width/z/2+dXf(d.x,cam.x+cv.width/z/2)-cam.x)*z,sy=(d.y-cam.y)*z-Math.max(22,z*3.4);if(sx<-120||sy<-30||sx>vw+120||sy>vh+30)return;
     let houses=0;for(const h of n.hs)if(hyW(dX(h.x,d.x),h.y-d.y)<10)houses++;
     const size=Math.max(11,Math.min(18,z*2.3)),cap=d===n.cityCenter;
     wbPlate((cap?'★ ':'')+d.townName,sx,sy,size,n.css,n.rgb,{fill:cap?'#ffe68c':'#fff',tail:cap});
     if(z>3.5)lbl(n.name+' · '+houses+' bldgs',sx,sy+size+3,'#d9e6c0',Math.max(9,size*.62))})});
 }
}

const K_B=.62,K_P=.95;

function drawInfra(h){
 if(h.stage<2)cx.globalAlpha=.55;
 // Dock, parking lot and ramp are laid out in world units, so undo the building scale while drawing them.
 cx.save();cx.translate(h.x,h.y+.5);cx.scale(1/K_B,1/K_B);cx.translate(-h.x,-h.y-.5);
 if(h.type==='Harbor'&&h.wdir){const d=h.wdir,L=pierOf(h).L,hw=.62;cx.save();cx.translate(h.x,h.y);cx.rotate(Math.atan2(d.dy,d.dx));
   cx.fillStyle='#4a3520';cx.fillRect(.3,-hw-.09,L+.1,2*hw+.18);cx.fillStyle='#9a7646';cx.fillRect(.35,-hw,L,2*hw);
   cx.fillStyle='#6d5030';for(let k=0;k<L*4;k++)cx.fillRect(.35+k*.25,-hw,.04,2*hw);
   cx.fillStyle='#7d5e38';cx.fillRect(.35,-hw,L,.06);cx.fillRect(.35,hw-.06,L,.06);
   cx.fillStyle='#3a2a18';for(let i=0,pc=pierOf(h).cap*2;i<pc;i++){const al=1.45+(i>>1)*1.25,sd=i&1?1:-1;cx.fillRect(al-.07,sd*hw-.07+(sd>0?.02:-.02),.14,.14)}
   cx.fillRect(.35+L-.1,-hw-.08,.14,.14);cx.fillRect(.35+L-.1,hw-.06,.14,.14);cx.restore()}
 if((h.type==='Garage'||h.type==='Factory')&&h.stage>=2){let cnt=0;for(const v of vehicles)if(v.homeB===h)cnt++;
   const rows=Math.max(2,Math.ceil(cnt/5)),x0=h.x-2.45,y0=h.y+1.25,w=4.9,hh=rows*.72+.3;
   cx.fillStyle='#2c2f33';cx.fillRect(x0-.08,y0-.08,w+.16,hh+.16);cx.fillStyle='#4b5057';cx.fillRect(x0,y0,w,hh);
   cx.fillStyle='#e9ecd6';for(let r=0;r<rows;r++)for(let c=0;c<=5;c++)cx.fillRect(x0+.2+c*.95-.02,y0+.15+r*.72,.04,.6)}
 if(h.type==='Airport'&&h.rw&&h.stage>=2){let cnt=0;for(const q of planes)if(q.fromBuilding===h)cnt++;
   const rows=Math.max(1,Math.ceil(cnt/4)),ax=h.rw.x0+.9,aw=4*1.8+.6,ay=h.y+1.3,ah=rows*1.4+.5;
   cx.fillStyle='#5a5e64';cx.fillRect(h.rw.x0+.3,h.y+.8,.9,.6);
   cx.fillStyle='#2f3236';cx.fillRect(ax-.08,ay-.08,aw+.16,ah+.16);cx.fillStyle='#6a6e74';cx.fillRect(ax,ay,aw,ah);
   cx.fillStyle='#e8d36a';for(let r=0;r<rows;r++)for(let c=0;c<=4;c++)cx.fillRect(h.rw.x0+1.3+c*1.8-.02,ay+.2+r*1.4,.04,1.1)}
 cx.restore();
 if(h.type==='Airport'&&h.rw){const y=h.y,x0=h.rw.x0-.4,w=h.rw.x1-h.rw.x0+.8;cx.fillStyle='#2f3236';cx.fillRect(x0,y-.1,w,1.0);cx.fillStyle='#5a5e64';cx.fillRect(x0+.1,y,w-.2,.8);cx.fillStyle='#eef0e0';for(let k=0;k<w-1.2;k+=1.1)cx.fillRect(x0+.6+k,y+.36,.6,.08);for(let k=0;k<4;k++){cx.fillRect(x0+.2,y+.08+k*.2,.35,.06);cx.fillRect(x0+w-.55,y+.08+k*.2,.35,.06)}cx.fillStyle='#6b6f74';cx.fillRect(h.x-1.7,y-.95,3.4,.85)}
 cx.globalAlpha=1;
}
function drawInfraSprite(h){const n=N[h.n]||h.ghost;if(!n||!visibleWorld(h.x,h.y,h.type==='Airport'?8:4))return;cx.save();cx.translate(h.x,h.y+.5);cx.scale(K_B,K_B);cx.translate(-h.x,-h.y-.5);drawInfra(h);cx.restore()}
function drawBuildingSprite(h,time){cx.save();cx.translate(h.x,h.y+.5);cx.scale(K_B,K_B);cx.translate(-h.x,-h.y-.5);drawBuildingRaw(h,time);cx.restore()}
function drawBuildingRaw(h,time){
 const n=N[h.n]||h.ghost;if(!n||!visibleWorld(h.x,h.y,h.type==='Airport'?8:4))return;
 const x=h.x,y=h.y+(h.type==='Airport'?-1.15:0),e=n.era,type=h.type||'Cottage';
 const spr=bSprite(n,type,e,h.id|0),SC=spr.sc||.135,w=spr.width*SC,hh=spr.height*SC,bx=x-w/2,by=y+.52-hh;
 cx.fillStyle='rgba(8,24,8,.28)';cx.beginPath();cx.ellipse(x,y+.5,w*.56,.3,0,0,Math.PI*2);cx.fill();
 if(h.stage>=2&&!h.ruin){const sk=Math.min(.9,hh*.26); // v47: cast shadow + contact shadow + stone plinth so buildings sit on the ground
   cx.fillStyle='rgba(10,20,8,.22)';cx.beginPath();cx.moveTo(bx+w*.04,y+.46);cx.lineTo(bx+w*.96,y+.46);cx.lineTo(bx+w*.96+sk,y+.7);cx.lineTo(bx+w*.04+sk*.6,y+.7);cx.closePath();cx.fill();
   cx.fillStyle='rgba(0,0,0,.34)';cx.beginPath();cx.ellipse(x,y+.53,w*.5,.12,0,0,Math.PI*2);cx.fill();
   cx.fillStyle='#4a4838';cx.fillRect(bx-.04,y+.47,w+.08,.1);cx.fillStyle='#7d7963';cx.fillRect(bx-.04,y+.47,w+.08,.05)}
 if(h.ruin){ // abandoned: gray roof, no smoke, crumbling and fading as it rots
   const f=Math.min(1,(h.ruinAge||0)/(h.ruinLife||1)),keep=f<.5?1:Math.max(.25,1-(f-.5)*1.5),sh=Math.max(1,Math.round(spr.height*keep));
   cx.globalAlpha=Math.max(.4,1-f*.55);cx.drawImage(spr,0,spr.height-sh,spr.width,sh,bx,y+.52-sh*SC,w,sh*SC);cx.globalAlpha=1;
   cx.fillStyle='#5d6b4a';cx.fillRect(bx+w*.15,y+.4,.3,.12);cx.fillRect(bx+w*.62,y+.34,.24,.14);
   if(f>.35){cx.fillStyle='#7a6f5c';cx.fillRect(bx+w*.4,y+.46,.22,.08);cx.fillRect(bx+w*.8,y+.44,.16,.08)}
   return}
 if(h.stage===0){ // building site: dirt pile, planks and stakes
   cx.fillStyle='#6f5030';cx.fillRect(x-.7,y+.1,1.4,.4);cx.fillStyle='#8f6c40';cx.fillRect(x-.55,y+.05,1.1,.3);cx.fillStyle='#b99358';cx.fillRect(x-.3,y,.6,.12);
   cx.fillStyle='#d9c08a';cx.fillRect(x-.75,y-.25,.1,.7);cx.fillRect(x+.65,y-.25,.1,.7);cx.fillStyle='#e8d6a0';cx.fillRect(x-.75,y-.25,1.5,.07);return}
 if(h.stage===1){const f=.42,sh=Math.max(1,Math.round(spr.height*f));cx.drawImage(spr,0,spr.height-sh,spr.width,sh,bx,y+.52-sh*SC,w,sh*SC);
   cx.fillStyle='#d9c08a';for(let q=-1;q<=1;q++)cx.fillRect(x+q*.55-.04,y+.52-sh*SC-.45,.08,.5);return}
 if(h.stage===2)cx.globalAlpha=.82;
 if(type==='Oil Well'&&h.stage>=3){cx.globalAlpha=1;drawPumpjack(h,x,y,time,n)}else cx.drawImage(spr,bx,by,w,hh);cx.globalAlpha=1;
 if(h.stage===2){cx.strokeStyle='#e8d6a0';cx.lineWidth=.07;cx.strokeRect(bx-.1,by+.1,w+.2,hh-.1);cx.beginPath();cx.moveTo(bx-.1,by+hh*.5);cx.lineTo(bx+w+.1,by+hh*.5);cx.stroke()}
 else{ // smoke from workshops
   const k=bClass(n,type),sms=spr.sc?(spr.smoke||[]):[SMOKE_AT[k]||(e>=1&&k==='house'?[11.5,.5]:null)];for(const sm of sms){
   if(sm&&z>2.5){const t=(time||0)/900+h.x*3;for(let q=0;q<3;q++){const ph=(t+q/3)%1;cx.fillStyle=`rgba(230,230,230,${.55*(1-ph)})`;cx.beginPath();cx.arc(bx+sm[0]*SC+Math.sin(ph*5+q)*.12,by+sm[1]*SC-ph*.9,.1+ph*.16,0,7);cx.fill()}}}
 }
 if(z>6&&h.hp<h.maxhp){cx.fillStyle='#302c25';cx.fillRect(x-.5,by-.25,1,.12);cx.fillStyle='#85bd57';cx.fillRect(x-.47,by-.22,.94*Math.max(0,h.hp/h.maxhp),.06)}
}

// ===== v12 Step 4: per-race outlined people (human / elf / dwarf / orc) =====
const WB_SK={elf:['#f4dcc0','#ecd0a8','#e6c79a','#f7e4cc'],dwarf:['#e0a37e','#d99470','#e8b08a','#cf8c66'],orc:['#6fa850','#62994a','#7cb55a','#5a8f45','#86a64a']},
WB_HAIR={elf:['#e8d27a','#d9dde0','#7a5a38','#3b2f2a','#c9a24a'],dwarf:['#c2622a','#7a4a28','#9a9a9a','#2a2220','#d9a24a'],orc:['#1d1a18','#3b2a22','#5a2a22','#1d1a18']},
WB_CLOTH={elf:['#4f8f5a','#3f7d6b','#7fb36a','#9bc08a'],dwarf:['#8a4a2a','#4a5f8a','#7a3a30','#6a6a52'],orc:['#6b4a2e','#7a3a2a','#4a4038','#5a4630']},
WB_PANTS={human:'#4a3f33',elf:'#3d5a46',dwarf:'#5a4030',orc:'#4a3a2a'},
WB_A={human:{hx:2,hy:1,hw:6,hh:5,ey:3,tx:3,ty:6,tw:4,th:4,ax:[2,7],ly:10,lx:[3,5],lw:2},
 elf:{hx:2,hy:1,hw:6,hh:4,ey:3,tx:3,ty:5,tw:4,th:5,ax:[2,7],ly:10,lx:[3,5],lw:2},
 dwarf:{hx:2,hy:3,hw:6,hh:3,ey:4,tx:1,ty:7,tw:8,th:4,ax:[0,9],ly:11,lx:[2,5],lw:3},
 orc:{hx:2,hy:1,hw:6,hh:5,ey:3,tx:2,ty:6,tw:6,th:4,ax:[1,8],ly:10,lx:[3,5],lw:2}};
function wbShd(h,a){const n=parseInt(h.slice(1),16),f=c=>Math.max(0,Math.min(255,c+a));return '#'+[(n>>16)&255,(n>>8)&255,n&255].map(f).map(c=>c.toString(16).padStart(2,'0')).join('')}
function wbHash(s){let h=7;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h}
function personSpr(p,n,role,frame,era,s,shirt){
 const race=(p.race&&WB_A[p.race])?p.race:'human';
 const key=['p2',race,role,p.skin,p.hair,shirt,frame,p.u|0,era,n?n.style:0,p.look|0,n?n.css:''].join('|');let c=SPR.get(key);if(c)return c;
 c=mkc(14,15);const tmp=mkc(14,15),g=tmp.getContext('2d'),F=(col,x,y,w=1,h=1)=>{g.fillStyle=col;g.fillRect(x+2,y+1,w,h)};
 const A=WB_A[race],look=p.look|0,u=p.u|0,hs=wbHash((p.skin||'')+(p.hair||'')+u),pick=a=>a[hs%a.length],css=n?n.css:'#c33',dk='#2b231c';
 const skin=race==='human'?(p.skin||'#edc193'):pick(WB_SK[race]),hair=race==='human'?(p.hair||'#4b3023'):pick(WB_HAIR[race]);
 const sk2=wbShd(skin,-28),sk3=wbShd(skin,16),hr2=wbShd(hair,-26),hr3=wbShd(hair,26);
 let body=race==='human'?shirt:pick(WB_CLOTH[race]);
 if(role==='farmer')body='#6fa04a';else if(role==='miner')body='#6e7570';else if(role==='merchant')body='#b08a3e';else if(role==='builder')body='#c08a4a';else if(role==='woodcutter')body='#9a5c38';
 const metal=era===3?'#657a83':era===2?'#69716c':'#c3c8b4';
 if(s)body=race==='elf'?'#5f8a52':race==='dwarf'?'#7d8394':race==='orc'?'#5a4a42':(era===3?'#657a83':era===2?'#69716c':u===1?'#8c9285':'#7d8068');
 const b2=wbShd(body,-30),b3=wbShd(body,22),pants=s?(race==='orc'?'#3a2f28':'#394038'):WB_PANTS[race],p2=wbShd(pants,-22);
 const boot=race==='elf'?'#6b4a2c':race==='orc'?wbShd(skin,-34):'#2f2620';
 // ---- legs (walk cycle)
 for(let k=0;k<2;k++){const x0=A.lx[k],lift=(frame===1&&k===1)||(frame===2&&k===0),rows=12-A.ly;
  const top=A.ly,bot=lift?11:12;F(pants,x0,top,A.lw,Math.max(1,bot-top-(race==='dwarf'?0:0)));F(p2,k?x0:x0+A.lw-1,top,1,Math.max(1,bot-top));F(boot,x0,bot-0,A.lw,1);if(lift)F(boot,x0,bot,A.lw,1)}
 // ---- torso
 F(body,A.tx,A.ty,A.tw,A.th);F(b3,A.tx,A.ty,A.tw,1);F(b2,A.tx+A.tw-1,A.ty+1,1,A.th-1);F('#3a2c20',A.tx,A.ty+A.th-1,A.tw,1);F('#d8b24a',A.tx+(A.tw>>1),A.ty+A.th-1,1,1);
 if(race==='human'&&!s&&role==='villager')F(b3,A.tx+1,A.ty+1,2,1);
 if(race==='elf'&&!s){F('#d5e2c2',A.tx+1,A.ty,2,1);F(b2,A.tx,A.ty+A.th-2,A.tw,1)}
 if(race==='orc'){F(wbShd(skin,-20),A.tx+1,A.ty+1,A.tw-2,1);if(!s){F('#6b4a2e',A.tx,A.ty,2,A.th-1);F('#4a3320',A.tx+1,A.ty+1,1,1);F('#6b4a2e',A.tx+A.tw-2,A.ty+2,2,1)}}
 if(race==='dwarf'&&!s)F(b3,A.tx,A.ty+1,A.tw,1);
 // ---- arms
 const aUp=frame===3,sleeve=race==='orc'?skin:body,sleeve2=race==='orc'?sk2:b2;
 F(sleeve,A.ax[0],A.ty,1,2);F(skin,A.ax[0],A.ty+2,1,1);
 if(aUp){F(sleeve,A.ax[1],A.ty-2,1,2);F(skin,A.ax[1],A.ty-3,1,1)}else{F(sleeve2,A.ax[1],A.ty,1,2);F(skin,A.ax[1],A.ty+2,1,1)}
 if(race==='orc'){F(s?'#58585f':'#4a4038',A.ax[0],A.ty-1,2,2);F('#c9cdc8',A.ax[0],A.ty-2,1,1);F(s?'#58585f':'#4a4038',A.ax[1]-1,A.ty-1,2,2);F('#c9cdc8',A.ax[1],A.ty-2,1,1)}
 // ---- head
 F(skin,A.hx,A.hy,A.hw,A.hh);F(sk2,A.hx+A.hw-1,A.hy+1,1,A.hh-1);F(sk3,A.hx+1,A.hy+1,2,1);
 const ey=A.hy+A.ey-1+ (race==='dwarf'?0:0);
 const eye=race==='orc'?'#c2271d':dk;F(eye,A.hx+1,A.hy+A.ey-1,1,1);F(eye,A.hx+4,A.hy+A.ey-1,1,1);
 if(race==='human'){F(wbShd(skin,-40),A.hx+2,A.hy+A.hh-1,2,1)}
 if(race==='elf'){F('#3f9a6a',A.hx+1,A.hy+A.ey-1,1,1);F('#3f9a6a',A.hx+4,A.hy+A.ey-1,1,1);F(skin,1,A.hy+1,1,1);F(skin,0,A.hy,1,1);F(skin,8,A.hy+1,1,1);F(skin,9,A.hy,1,1);F(sk2,0,A.hy,1,1);F(sk2,9,A.hy,1,1)}
 if(race==='dwarf'){F('#d98c6a',A.hx+2,A.hy+2,2,1);F(wbShd('#d98c6a',-30),A.hx+3,A.hy+2,1,1)}
 if(race==='orc'){F(wbShd(skin,-48),A.hx+1,A.hy+A.hh-1,A.hw-2,1);F('#f3efe0',A.hx+1,A.hy+A.hh-2,1,2);F('#f3efe0',A.hx+4,A.hy+A.hh-2,1,2);F(wbShd(skin,-24),A.hx+2,A.hy+A.ey,2,1);F(skin,1,A.hy+2,1,1);F(skin,8,A.hy+2,1,1);F(sk2,0,A.hy+1,1,1);F(sk2,9,A.hy+1,1,1)}
 // ---- hair / beard
 if(race==='human'){
   if(look===0){F(hair,A.hx,A.hy,A.hw,1);F(hair,A.hx,A.hy+1,1,1);F(hair,A.hx+5,A.hy+1,1,1);F(hr3,A.hx+1,A.hy,2,1)}
   else if(look===2){F(hair,A.hx,A.hy,A.hw,2);F(hair,A.hx,A.hy+2,1,3);F(hair,A.hx+5,A.hy+2,1,3);F(hr3,A.hx+1,A.hy,2,1);F(hr2,A.hx+5,A.hy+1,1,4)}
   else if(look===3&&role==='villager'){F(hair,A.hx,A.hy,A.hw,1);F('#6d4932',A.hx+1,A.hy+A.hh-2,4,2);F('#8a6446',A.hx+1,A.hy+A.hh-2,4,1)}
   else F(hair,A.hx,A.hy,A.hw,1)
 }else if(race==='elf'){
   F(hair,A.hx,A.hy,A.hw,1);F(hr3,A.hx+1,A.hy,3,1);F(hair,A.hx,A.hy+1,1,A.hh+3);F(hair,A.hx+5,A.hy+1,1,A.hh+3);F(hr2,A.hx+5,A.hy+2,1,A.hh+2);F(hair,A.hx+1,A.hy+1,1,1)
 }else if(race==='dwarf'){
   // great beard over chest
   F(hair,A.hx,A.hy+2,A.hw,2);F(hair,A.hx,A.hy+4,A.hw,1);F(hair,A.hx+1,A.hy+5,4,1);F(hair,A.hx+2,A.hy+6,2,1);F(hr3,A.hx+1,A.hy+3,2,1);F(hr3,A.hx+1,A.hy+5,1,1);F(hr2,A.hx+4,A.hy+4,2,2);F(hr2,A.hx+3,A.hy+6,1,1);
   F(hair,A.hx,A.hy,A.hw,1);
 }else{
   if(look%2===0){F('#1d1a18',A.hx+2,A.hy-1,2,2);F('#3b2a22',A.hx+2,A.hy,2,1)}else F(wbShd(skin,-12),A.hx,A.hy,A.hw,1)
 }
 // ---- headwear + gear
 const hx=A.hx,hy=A.hy,hw=A.hw,x1=A.ax[1]+1,ty=A.ty;
 if(s){
   const hm=race==='elf'?'#cfd9c8':race==='dwarf'?'#8a909e':race==='orc'?'#4a4a52':metal;
   F(hm,hx,hy,hw,2);F(wbShd(hm,-30),hx+hw-1,hy+1,1,1);F(wbShd(hm,24),hx+1,hy,2,1);
   if(race==='dwarf'){F('#d8b24a',hx+2,hy-1,2,1);F('#d9d3c0',hx-1,hy-2,1,2);F('#d9d3c0',hx+hw,hy-2,1,2);F(hm,hx+2,hy+2,2,1)}
   else if(race==='orc'){F(css,hx+1,hy-1,1,1);F(css,hx+4,hy-1,1,1);F('#c9cdc8',hx-1,hy-1,1,2);F('#c9cdc8',hx+hw,hy-1,1,2)}
   else if(race==='elf'){F('#e6d27a',hx+2,hy-1,2,1);F(css,hx+2,hy,2,1)}
   else{F(css,hx+2,hy-1,2,1);if(era===1)F(css,hx+3,hy-2,1,1);if(era>=2)F(wbShd(hm,-20),hx,hy+2,hw,1)}
   F(css,A.tx,ty+1,A.tw,1);F(css,A.tx+1,ty+2,A.tw-2,1);
   if(race==='human'&&era<2&&u===1){F('#8a5a30',x1-2,ty,2,4);F('#e8e0c0',x1-2,ty+1,1,1)}
   // weapon
   if(era>=2){F('#2e2e2e',x1-3,ty+1,4,1);F('#5a4a3a',x1-2,ty+2,1,1);F('#2e2e2e',x1,ty,1,1)}
   else if(race==='elf'){F('#e8e8e0',x1,ty-2,1,5);F('#8a6a3a',x1+1,ty-3,1,1);F('#8a6a3a',x1+1,ty-2,1,1);F('#8a6a3a',x1+1,ty,1,1);F('#8a6a3a',x1+1,ty+2,1,1);F('#8a6a3a',x1+1,ty+3,1,1)}
   else if(race==='dwarf'){F('#7a5a38',x1,ty-2,1,7);F('#c9cdc8',x1,ty-3,2,3);F('#e4e8e2',x1+1,ty-3,1,1)}
   else if(race==='orc'){F('#6a482b',x1,ty-1,1,6);F('#8a6a3c',x1,ty-3,2,3);F('#c9cdc8',x1+1,ty-4,1,1);F('#c9cdc8',x1+1,ty-2,1,1)}
   else if(u===2){F('#cfd6d0',x1,ty-3,1,6);F('#e6c770',x1-1,ty+3,3,1)}
   else{F('#7a5a38',x1,ty-3,1,10);F('#e4e8e2',x1,ty-4,1,2)}
 }else if(role==='farmer'){F('#e8cf78',hx-1,hy,hw+2,1);F('#d6bb62',hx+1,hy-1,hw-2,2);F('#b8923a',hx+1,hy,hw-2,1);F('#7a5a38',x1,ty-1,1,8);F('#d0d4cc',x1-1,ty-2,3,1);F('#d0d4cc',x1-1,ty-1,1,1);F('#d0d4cc',x1+1,ty-1,1,1)}
 else if(role==='miner'){F('#d9b44a',hx,hy,hw,2);F('#b8923a',hx,hy+1,hw,1);F('#fff0a0',hx+2,hy-1,2,1);F('#7a5a38',x1,ty,1,6);F('#c9cdc8',x1-2,ty-1,4,1);F('#c9cdc8',x1-2,ty,1,1)}
 else if(role==='woodcutter'){F('#7a4c28',hx,hy,hw,1);F('#5e3a1f',hx,hy+1,hw,1);F('#6a482b',x1,ty,1,6);F('#c3cabe',x1,ty-1,2,3);F('#e4e8e2',x1+1,ty-1,1,1)}
 else if(role==='merchant'){F('#40372b',hx+1,hy-1,hw-2,2);F('#e0bd5e',hx-1,hy+1,hw+2,1);F('#e0bd5e',hx+1,hy,hw-2,1);F('#6e4c31',A.ax[0]-1>=0?A.ax[0]-1:0,ty+2,2,3);F('#efcf69',A.ax[0],ty+3,1,1)}
 else if(role==='builder'){F('#e08a2c',hx,hy,hw,2);F('#f4b25a',hx+1,hy,3,1);F('#c26a1c',hx-1,hy+1,hw+2,1);F('#765336',x1,ty,1,5);F('#d0d4cc',x1-1,ty-1,3,1)}
 else if(race==='human'&&look===1){F('#d6bd8a',hx-1,hy,hw+2,1);F('#e6cfa0',hx+1,hy-1,hw-2,2)}
 else if(race==='elf'){F('#e6d27a',hx+1,hy,hw-2,1);F('#3f9a6a',hx+2,hy,2,1)}
 else if(race==='dwarf'){F('#6a482b',hx,hy,hw,1);F('#8a6a3c',hx+1,hy-1,hw-2,1);F('#6a482b',hx-1,hy,1,2);F('#6a482b',hx+hw,hy,1,2)}
 // ---- auto outline
 g.getImageData&&(()=>{const d=g.getImageData(0,0,14,15).data,o=c.getContext('2d');o.fillStyle='#1a1410';const A_=(x,y)=>x>=0&&y>=0&&x<14&&y<15&&d[(y*14+x)*4+3]>0;
  for(let y=0;y<15;y++)for(let x=0;x<14;x++)if(!A_(x,y)&&(A_(x-1,y)||A_(x+1,y)||A_(x,y-1)||A_(x,y+1)))o.fillRect(x,y,1,1);o.drawImage(tmp,0,0)})();
 SPR.set(key,c);return c;
}
function drawPersonSprite(p,time){cx.save();const lifeScale=p.ageDays<ADULT_AGE_DAYS?.58:p.ageDays>(p.lifeExpectancy||MIN_LIFESPAN_DAYS)*.75?.9:1;cx.translate(p.x,p.y+.35);cx.scale(K_P*lifeScale,K_P*lifeScale);cx.translate(-p.x,-p.y-.35);drawPersonRaw(p,time);cx.restore()}
function drawPersonRaw(p,time){
 if(!visibleWorld(p.x,p.y,2))return;
 const n=N[p.n],s=!!p.s,era=n?n.era:0,shirt=p.clothes||(n?n.css:'#b89b70');
 const role=s?'soldier':p.job==='farm'?'farmer':p.job==='wood'?'woodcutter':MINER_JOBS.includes(p.job)?'miner':p.job==='deliver'?'merchant':(p.profession||'villager');
 const moving=!!p.isMoving,t=time||0,phase=t/115+(p.walkSeed||0);
 let frame=0;if(moving)frame=Math.sin(phase)>0?1:2;else if(p.isWorking)frame=Math.sin(t/95+(p.walkSeed||0))>0?3:0;
 const spr=personSpr(p,n,role,frame,era,s,shirt),SC=.99/spr.height,w=spr.width*SC,hh=spr.height*SC,top=p.y+.36-hh;
 cx.fillStyle='rgba(8,24,8,.3)';cx.beginPath();cx.ellipse(p.x,p.y+.33,.3,.11,0,0,Math.PI*2);cx.fill();
 if((p.facing||1)<0){cx.save();cx.translate(p.x,0);cx.scale(-1,1);cx.drawImage(spr,-w/2,top,w,hh);cx.restore()}else cx.drawImage(spr,p.x-w/2,top,w,hh);
 if(s&&p.hp<p.mh&&z>4){cx.fillStyle='#30291f';cx.fillRect(p.x-.35,top-.2,.70,.08);cx.fillStyle='#c84f3b';cx.fillRect(p.x-.33,top-.18,.66*Math.max(0,p.hp/p.mh),.04)}
 if(p.name&&z>3.5){cx.font='.5px "Press Start 2P",monospace';cx.textAlign='center';cx.textBaseline='bottom';const tw=cx.measureText(p.name).width+.24;cx.fillStyle='rgba(20,29,22,.82)';cx.fillRect(p.x-tw/2,top-.5,tw,.2);cx.fillStyle='#fff0b4';cx.fillText(p.name.slice(0,16),p.x,top-.35)}
}

// ===================== 8-direction pixel sprites for vehicles, ships and aircraft =====================
// Each machine is a tiny voxel model that is pre-rendered once per heading (E, SE, S, SW, W, NW, N, NE) in a WorldBox-style 3/4 view,
// so every direction of travel has its own distinct sprite (cached after the first draw).
const _pc=new Map();
function parseCol(c){let r=_pc.get(c);if(r)return r;if(c[0]==='#'){const k=parseInt(c.slice(1),16);r=[k>>16&255,k>>8&255,k&255]}else{const m=c.match(/[\d.]+/g);r=[+m[0],+m[1],+m[2]]}_pc.set(c,r);return r}
function shadeC(c,f){return 'rgb('+parseCol(c).map(v=>Math.max(0,Math.min(255,Math.round(v*f)))).join(',')+')'}
function vbox(o,x0,x1,y0,y1,z0,z1,c){for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)o.push([x,y,z,c])}
function voxRender(vox,dir){
 const a=dir*Math.PI/4,ca=Math.round(Math.cos(a)*1e3)/1e3,sa=Math.round(Math.sin(a)*1e3)/1e3,pts=[];
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 for(const v of vox){const wx=v[0]*ca-v[1]*sa,wy=v[0]*sa+v[1]*ca,px=Math.round(wx*2),py=Math.round(wy-v[2]*2);pts.push({px,py,d:wy,z:v[2],c:v[3]});if(px<x0)x0=px;if(py<y0)y0=py;if(px+1>x1)x1=px+1;if(py+1>y1)y1=py+1}
 pts.sort((p,q)=>p.d-q.d||p.z-q.z);
 const pad=1,w=x1-x0+1+pad*2,h=y1-y0+1+pad*2,c=mkc(w,h),g=c.getContext('2d');
 for(const p of pts){const X=p.px-x0+pad,Y=p.py-y0+pad;g.fillStyle=shadeC(p.c,1.1);g.fillRect(X,Y,2,1);g.fillStyle=shadeC(p.c,.76);g.fillRect(X,Y+1,2,1)}
 // dark pixel outline, like WorldBox sprites
 const im=g.getImageData(0,0,w,h),d=im.data,out=g.createImageData(w,h),o=out.data;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;
  if(d[i+3]>0){o[i]=d[i];o[i+1]=d[i+1];o[i+2]=d[i+2];o[i+3]=255}
  else if((x>0&&d[i-1]>0)||(x<w-1&&d[i+7]>0)||(y>0&&d[i-w*4+3]>0)||(y<h-1&&d[i+w*4+3]>0)){o[i]=24;o[i+1]=17;o[i+2]=12;o[i+3]=215}}
 const c2=mkc(w,h);c2.getContext('2d').putImageData(out,0,0);
 return{c:c2,ax:pad-x0+1,ay:pad-y0+1};
}
function dirIdx(dx,dy){return((Math.round(Math.atan2(dy,dx)/(Math.PI/4))%8)+8)%8}
function headDir(o,dx,dy){if(hyW(dx,dy)>1e-4)o._hd=dirIdx(dx,dy);return o._hd||0}
function getVox(key,build,dir){const k=key+'|'+dir;let s=SPR.get(k);if(!s){s=voxRender(build(),dir);SPR.set(k,s)}return s}
function putVox(s,x,y,ps){cx.drawImage(s.c,x-s.ax*ps,y-s.ay*ps,s.c.width*ps,s.c.height*ps)}
const CARGO_COL={food:'#d6c35c',wood:'#976333',stone:'#9da8a2',iron:'#c2c9c5',gold:'#f2d86d',coal:'#2d2d33',copper:'#d9803c',silver:'#e4ecf8',oil:'#3a2a4a',uranium:'#7dff4a'};

// ---- models: +x is forward, y is sideways, z is up (1 unit = 1 voxel) ----
function vehVox(type,body,cargo){
 const v=[],dk='#1f2327',gl='#a9dfe8';
 if(type==='tank'){
  const ol='#6d7b55',ol2='#5a6846',tk='#2f3430';
  vbox(v,-4,4,-2,-1,0,1,tk);vbox(v,-4,4,1,2,0,1,tk);vbox(v,-3,3,0,0,0,1,'#3a403a');
  for(let x=-4;x<=4;x+=2){v.push([x,-2,0,'#59605a'],[x,2,0,'#59605a'])}
  vbox(v,-3,3,-2,2,2,2,ol);vbox(v,3,4,-1,1,2,2,ol2);
  vbox(v,-1,1,-1,1,3,3,ol2);vbox(v,0,1,-1,1,4,4,ol);
  vbox(v,2,5,0,0,3,3,'#3a3f35');v.push([5,0,3,'#868b7c']);
  vbox(v,-2,-2,0,0,3,5,'#222');v.push([-3,0,5,body],[-2,0,5,body]);
  vbox(v,-3,-3,-2,2,2,2,shadeC(ol,.8));v.push([2,-2,2,body],[2,2,2,body]);
 }else if(type==='truck'){
  vbox(v,-4,4,-1,1,1,1,'#4a4036');
  for(const x of[-3,-1,3])for(const y of[-1,1])v.push([x,y,0,dk]);
  vbox(v,-4,1,-1,1,2,2,'#9a7a4e');
  vbox(v,-4,1,-1,-1,3,3,'#b08a58');vbox(v,-4,1,1,1,3,3,'#b08a58');vbox(v,-4,-4,-1,1,3,3,'#b08a58');
  if(cargo)vbox(v,-3,0,0,0,3,4,cargo);
  vbox(v,2,4,-1,1,2,3,body);vbox(v,4,4,-1,1,3,3,gl);vbox(v,2,3,-1,1,4,4,shadeC(body,.85));
  v.push([4,-1,2,'#ffe48a'],[4,1,2,'#ffe48a'],[-4,-1,1,'#d9463a'],[-4,1,1,'#d9463a']);
 }else{
  vbox(v,-3,3,-1,1,1,1,body);
  for(const x of[-2,2])for(const y of[-1,1])v.push([x,y,0,dk]);
  vbox(v,-1,1,-1,1,2,2,gl);vbox(v,-1,1,-1,1,3,3,shadeC(body,.85));
  vbox(v,2,3,-1,1,2,2,shadeC(body,.92));
  v.push([3,-1,1,'#ffe48a'],[3,1,1,'#ffe48a'],[-3,-1,1,'#d9463a'],[-3,1,1,'#d9463a']);
 }
 return v;
}
function shipVox(kind,css,steam,cargo){
 const v=[],war=kind==='warship';
 const hullC=war?'#6f8174':'#8a5a30',darkC=war?'#46544b':'#53371d',deckC=war?'#8e9e92':'#c9a468',rimC=war?'#7d8f82':'#a06c3a';
 for(let x=-7;x<=7;x++){const h=x<=-7?1:x<=3?2:x<=5?1:0;
  for(let y=-h;y<=h;y++){if(Math.abs(y)<=Math.max(0,h-1))v.push([x,y,0,darkC]);v.push([x,y,1,hullC]);v.push([x,y,2,Math.abs(y)===h?rimC:deckC])}}
 for(let x=-3;x<=3;x++){v.push([x,2,1,css],[x,-2,1,css])}
 if(war){
  vbox(v,-4,-1,-1,1,3,4,'#9aa89e');vbox(v,-1,-1,-1,1,4,4,'#9fd8e6');
  vbox(v,-3,-2,0,0,5,6,'#3a3d3f');v.push([-3,0,6,css]);
  vbox(v,2,3,-1,1,3,3,'#7f8f84');vbox(v,4,6,0,0,3,3,'#33383a');v.push([6,0,3,'#8a9088']);
  vbox(v,-6,-5,-1,1,3,3,'#7f8f84');vbox(v,-5,-4,0,0,3,3,'#33383a');
  vbox(v,0,0,0,0,3,3,'#7f8f84');
  vbox(v,-1,-1,0,0,5,8,'#2a2a2a');v.push([-2,0,8,css],[-3,0,8,css]);
 }else if(steam){
  vbox(v,-6,-3,-1,1,3,4,'#b08a58');vbox(v,-6,-3,-1,1,5,5,shadeC(css,.85));vbox(v,-3,-3,-1,1,4,4,'#9fd8e6');
  vbox(v,-1,0,0,0,3,7,'#2d2d33');v.push([-1,0,7,css],[0,0,7,css]);
  vbox(v,2,3,0,0,3,7,'#4a3220');v.push([1,0,7,css],[0,0,7,css]);
  if(cargo)vbox(v,3,5,-1,1,3,3,cargo);
 }else{
  vbox(v,-6,-4,-1,1,3,4,'#b08a58');vbox(v,-6,-4,-1,1,5,5,shadeC(css,.85));vbox(v,-4,-4,-1,1,4,4,'#9fd8e6');
  vbox(v,0,0,0,0,3,9,'#4a3220');
  for(let z=4;z<=8;z++){const len=Math.round((9-z)*.8);for(let x=-len;x<=-1;x++)v.push([x,0,z,z===6?css:'#efe6c8'])}
  for(let z=3;z<=6;z++)for(let x=1;x<=5-(z-3);x++)v.push([x,0,z,'#f2ead0']);
  v.push([-1,0,9,css],[-2,0,9,css]);
  if(cargo)vbox(v,2,4,-1,1,3,3,cargo);
 }
 return v;
}
function planeVox(jet,css,bomb){
 const v=[],body=jet?'#cfd6da':'#e8eee2',wing=jet?'#aab3b8':'#d7dfd2',dk='#2a2f33',gl='#6fb7d6';
 if(jet){
  vbox(v,-4,2,-1,1,1,1,body);vbox(v,3,6,0,0,1,1,body);vbox(v,-6,-5,0,0,1,1,body);
  vbox(v,1,3,0,0,2,2,gl);vbox(v,-3,0,0,0,2,2,body);
  for(let y=-5;y<=5;y++){if(Math.abs(y)<=1)continue;const xm=2-Math.abs(y);for(let x=-5;x<=xm;x++)v.push([x,y,1,Math.abs(y)>=4?css:wing])}
  vbox(v,-6,-4,0,0,2,3,css);vbox(v,-6,-5,-2,2,1,1,wing);v.push([-7,0,1,'#ff9a3c']);
 }else{
  vbox(v,-3,3,-1,1,1,1,body);vbox(v,4,5,0,0,1,1,body);vbox(v,-5,-4,0,0,1,1,body);
  vbox(v,0,2,0,0,2,2,gl);vbox(v,-3,-1,0,0,2,2,body);
  for(let y=-6;y<=6;y++){if(Math.abs(y)<=1)continue;for(let x=-1;x<=1;x++)v.push([x,y,1,Math.abs(y)>=5?css:wing])}
  vbox(v,-5,-4,-3,3,1,1,wing);vbox(v,-5,-4,0,0,2,3,css);
  vbox(v,6,6,-1,1,1,1,dk);v.push([6,0,1,'#e0c070']);
 }
 if(bomb){v.push([0,-2,0,dk],[0,2,0,dk],[1,-2,0,'#edbf51'],[1,2,0,'#edbf51'])}
 return v;
}

// ===== Hand-pixelled WorldBox-style machines (no voxels): side / front / back sprites, mirrored for left =====
const vAcc=n=>BV_ACC[((((n.id|0)*131+5)>>>0)%6)];
const _shm=new Map();function sh(c,f){const k=c+'|'+f;let r=_shm.get(k);if(!r){r=shadeC(c,f);_shm.set(k,r)}return r}
function Pm(w,h){const g=new Array(w*h).fill(null);
 const o={w,h,g,p(x,y,c){x=Math.round(x);y=Math.round(y);if(c&&x>=0&&y>=0&&x<w&&y<h)g[y*w+x]=c},get(x,y){return x>=0&&y>=0&&x<w&&y<h?g[y*w+x]:null},
 r(x,y,ww,hh,c){for(let j=0;j<hh;j++)for(let i=0;i<ww;i++)o.p(x+i,y+j,c)},
 l(x0,y0,x1,y1,c){const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))||1;for(let i=0;i<=n;i++)o.p(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,c)},
 d(cxx,cyy,r,c,c2){for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(x*x+y*y<=r*r+.4)o.p(cxx+x,cyy+y,(c2&&(x+y)>r*.6)?c2:c)},
 fin(ax,ay){const OU='#2b1d14',c=mkc(w+2,h+2),q=c.getContext('2d'),im=q.createImageData(w+2,h+2),d=im.data,at=(x,y)=>x<0||y<0||x>=w||y>=h?null:g[y*w+x];
  for(let y=-1;y<=h;y++)for(let x=-1;x<=w;x++){let col=at(x,y),k=((y+1)*(w+2)+x+1)*4;if(!col&&(at(x-1,y)||at(x+1,y)||at(x,y-1)||at(x,y+1)))col=OU;if(!col)continue;const r=parseCol(col);d[k]=r[0];d[k+1]=r[1];d[k+2]=r[2];d[k+3]=255}
  q.putImageData(im,0,0);return{c,ax:ax+1,ay:ay+1}}};return o}
function viewOf(d){const a=d*Math.PI/4,cs=Math.cos(a),sn=Math.sin(a);if(Math.abs(cs)>.38)return{v:'s',f:cs<0};return{v:sn>0?'f':'b',f:false}}
function getSpr(key,build,d){const vw=viewOf(d),k=key+'|'+vw.v;let s=SPR.get(k);if(!s){s=build(vw.v);SPR.set(k,s)}return{s,f:vw.f}}
function putSpr(o,x,y,ps){const s=o.s;cx.save();cx.translate(x,y);if(o.f)cx.scale(-1,1);cx.drawImage(s.c,-s.ax*ps,-s.ay*ps,s.c.width*ps,s.c.height*ps);cx.restore()}
function cultCols(n){const st=n.style|0;return{st,css:n.css,acc:vAcc(n),hull:['#a8743f','#5b4a3d','#8a5a34','#e8ecf6'][st],rail:['#d2ad6a','#8c7b66',vAcc(n),'#a8bdf0'][st],sail:['#ece9cf','#cfd3d0','#f0eadb','#e4ecff'][st]}}
// ---------- ships ----------
function pxSail(P,mx,ya,yb,sw,C){
 for(let x=mx-sw;x<=mx+sw;x++){const u=Math.abs(x-mx)/sw,bot=yb-Math.round(1.6*(1-u*u))+1;
  for(let y=ya;y<=bot;y++){let f=1.04-.2*u*u+(x>mx?-.03:.02);if(y===bot)f*=.78;if(y>bot-3&&y<bot)f*=.94;if(x===mx-sw||x===mx+sw)f*=.8;
   let c=sh(C.sail,f);if(Math.abs(x-mx)===Math.round(sw/2)&&y>ya&&y<bot)c=sh(C.sail,f*.9);P.p(x,y,c)}}
 const mid=Math.round((ya+yb)/2);
 if(C.st===0){for(let x=mx-sw+1;x<mx+sw;x++)P.p(x,yb-1-Math.round(1.6*(1-Math.pow(Math.abs(x-mx)/sw,2))),sh('#6fae45',1))}
 else if(C.st===1){for(let x=mx-sw+1;x<mx+sw;x++){P.p(x,mid,C.css);P.p(x,mid+1,sh(C.css,.8))}P.p(mx,mid-2,'#fff');}
 else if(C.st===2){for(let y=ya+1;y<yb-1;y++){P.p(mx,y,C.css);P.p(mx+1,y,sh(C.css,.8))}for(let x=mx-sw+1;x<mx+sw;x++)if((x-mx)%3===0)P.p(x,ya+1,C.acc)}
 else{for(let x=mx-sw+1;x<mx+sw;x++){P.p(x,ya+1,'#8fb4ff');P.p(x,yb-2,'#8fb4ff')}P.p(mx,mid,'#bfe6ff');P.p(mx-1,mid,'#8fb4ff');P.p(mx+1,mid,'#8fb4ff');P.p(mx,mid-1,'#8fb4ff');P.p(mx,mid+1,'#8fb4ff')}
 P.l(mx-sw-1,ya-1,mx+sw+1,ya-1,'#5a3a1c');P.p(mx-sw-1,ya,'#5a3a1c');P.p(mx+sw+1,ya,'#5a3a1c')}
function pxFlag(P,x,y,C){for(let i=0;i<7;i++){const wv=Math.round(Math.sin(i*.8)*.7);for(let j=0;j<4;j++)P.p(x-i,y+j+wv,(j===3||i===6)?sh(C.css,.72):C.css)}P.p(x-2,y+1,'#fff');P.p(x-3,y+1,'#fff');P.p(x-2,y+2,'#fff');P.p(x-1,y,'#fff')}
function pxMast(P,mx,deck,top,C,nest){P.l(mx,deck,mx,top,'#4d311a');P.l(mx+1,deck,mx+1,top+2,'#6d4524');
 if(nest){const ny=top+Math.round((deck-top)*.2);P.r(mx-2,ny,5,1,'#7a4f28');P.p(mx-2,ny-1,'#5a3a1c');P.p(mx+2,ny-1,'#5a3a1c');P.r(mx-1,ny+1,3,1,'#4d311a')}}
// v55: WWII-style landing ship (LST): flat gray hull, stern bridge, open cargo deck, bow door that closes or lowers into a ramp. Kinds: 'landing' (door shut) / 'landing_open' (ramp down). Bow faces right.
function pxLandingSide(n,open){const L=50,hh=11,W=L+24,H=46,x0=6,wl=H-6,sheer=wl-hh,P=Pm(W,H),g1='#7e858b',g2='#656b71',g3='#9aa1a6',g4='#b4babe',dk='#3a3f44',css=n.css;
 for(let x=0;x<L;x++){const t=x/(L-1),bot=wl-(t<.1?Math.round((.1-t)/.1*3):0),top=sheer+(t<.06?1:0);for(let y=top;y<=bot;y++)P.p(x0+x,y,y<top+2?g3:y>bot-3?g2:g1)}
 P.r(x0+1,wl-2,L-2,1,'#5b3a30');for(let x=x0+7;x<x0+L-4;x+=9)P.r(x,sheer+3,1,hh-6,g2);P.r(x0+2,sheer+4,L-6,1,css);
 P.r(x0+15,sheer-1,L-18,1,g2);for(let x=x0+15;x<x0+L-2;x+=4)P.r(x,sheer-3,1,2,dk);
 P.r(x0+3,sheer-9,12,9,g3);P.r(x0+3,sheer-9,12,1,g4);P.r(x0+5,sheer-7,8,2,'#2c3a44');P.r(x0+6,sheer-14,6,5,g1);P.r(x0+6,sheer-14,6,1,g4);P.r(x0+7,sheer-12,4,1,'#2c3a44');
 P.r(x0+8,sheer-23,1,9,dk);P.r(x0+6,sheer-20,5,1,dk);P.r(x0+9,sheer-23,4,3,css);
 P.r(x0+16,sheer-6,3,6,g2);P.r(x0+16,sheer-6,3,1,'#2a2d30');P.r(x0+20,sheer-5,2,5,g2);P.r(x0+20,sheer-5,2,1,'#2a2d30');
 P.d(x0+L-10,sheer-3,2,g2);P.l(x0+L-10,sheer-3,x0+L-7,sheer-6,dk);
 for(let k=0;k<3;k++)P.r(x0+L-22+k*3,sheer+6,1,3,'#e8e8e0'); // hull number marks
 const bx=x0+L;
 if(!open){P.r(bx-1,sheer-8,3,hh+8,g3);P.r(bx-1,sheer-8,1,hh+8,g4);P.r(bx+1,sheer-8,1,hh+8,g2);for(let y=sheer-5;y<sheer+hh;y+=4)P.r(bx-1,y,3,1,g2);P.r(bx-2,sheer-9,5,1,g2)}
 else{P.r(bx-3,sheer-6,3,hh+5,'#23282c');for(let i=0;i<=18;i++){const y=sheer-6+Math.round(i*(hh+8)/18);P.r(bx-1+i,y,2,3,i%3?g3:g2)}P.l(bx-1,sheer-9,bx+9,sheer+1,dk);P.l(bx+9,sheer+1,bx+17,wl-1,dk);P.r(bx-2,sheer-9,3,1,g2)}
 return P.fin(Math.round(W/2),wl)}
function pxLandingFB(n,open,back){const W=34,H=44,wl=H-6,P=Pm(W,H),g1='#7e858b',g2='#656b71',g3='#9aa1a6',g4='#b4babe',css=n.css,cx0=17;
 for(let y=wl-12;y<=wl;y++)for(let x=cx0-12;x<=cx0+12;x++)P.p(x,y,y<wl-10?g3:y>wl-3?g2:g1);P.r(cx0-12,wl-2,25,1,'#5b3a30');P.r(cx0-11,wl-8,23,1,css);
 if(back){P.r(cx0-7,wl-22,14,10,g3);P.r(cx0-7,wl-22,14,1,g4);P.r(cx0-5,wl-20,10,2,'#2c3a44');P.r(cx0-4,wl-28,8,6,g1);P.r(cx0,wl-36,1,8,'#3a3f44');P.r(cx0+1,wl-36,4,3,css);P.r(cx0-9,wl-18,2,6,g2);P.r(cx0+8,wl-18,2,6,g2)}
 else if(!open){P.r(cx0-10,wl-20,21,10,g3);P.r(cx0-10,wl-20,21,1,g4);P.r(cx0,wl-20,1,10,g2);for(let y=wl-18;y<wl-10;y+=3)P.r(cx0-10,y,21,1,g2)}
 else{P.r(cx0-10,wl-20,21,10,'#23282c');for(let y=0;y<10;y++){const w=21+y;P.r(cx0-Math.floor(w/2),wl-10+y,w,1,y%3?g3:g2)}P.r(cx0-11,wl-21,3,11,g2);P.r(cx0+9,wl-21,3,11,g2)}
 return P.fin(Math.round(W/2),wl)}
function pxShipSide(kind,n,steam,cargo){
 const C=cultCols(n),st=C.st,war=kind==='warship',small=kind==='patrol'&&!steam&&!war,steamer=steam&&!war,
  L=war?44:small?24:38,hh=war?10:small?6:9,W=L+16,H=small?40:war?70:62,x0=7,wl=H-7,sheer=wl-hh,P=Pm(W,H);
 const hc=C.hull,top=x=>{const t=(x-x0)/(L-1);return sheer-(t<.3?Math.round((.3-t)/.3*2):0)-(t>.86?Math.round((t-.86)/.14*3):0)},
  bot=x=>{const t=(x-x0)/(L-1);return wl-Math.round(Math.max(0,(.14-t)/.14)*3)-Math.round(Math.max(0,(t-.8)/.2)*4)};
 // masts + sails first (behind hull)
 const masts=steamer?(small?[]:[]):war?[[x0+11,24,[[9,8],[7,7]]],[x0+21,30,[[10,9],[8,8],[6,6]]],[x0+32,22,[[8,7],[6,6]]]]:small?[[x0+11,20,[[10,7]]]]:[[x0+9,22,[[9,7],[6,6]]],[x0+19,28,[[10,8],[8,7],[5,5]]],[x0+29,22,[[8,7],[6,6]]]];
 for(const [mx,mh,tiers] of masts){const mt=sheer-mh;pxMast(P,mx,sheer,mt,C,mh>=18);let y=mt+4;for(const [th,sw] of tiers){pxSail(P,mx,y,y+th,sw,C);y+=th+2}pxFlag(P,mx,mt-4,C);
  if(st===3){P.p(mx,mt-5,'#fff');P.p(mx,mt-6,'#9fd0ff')}}
 // rigging
 if(masts.length){const a=masts[0][0],b=masts[masts.length-1][0],ta=sheer-masts[0][1],tb=sheer-masts[masts.length-1][1];P.l(a,ta+3,x0+2,sheer-3,'#7a6a58');P.l(b,tb+3,x0+L+3,sheer-5,'#7a6a58');
  for(const [mx,mh] of masts){P.l(mx,sheer-mh+4,mx-4,sheer,'#8a7a66');P.l(mx,sheer-mh+4,mx+4,sheer,'#8a7a66')}}
 // hull
 for(let x=x0;x<x0+L;x++){const t0=top(x),b0=bot(x);for(let y=t0;y<=b0;y++){const r=y-t0;let c;
  if(r===0)c=sh(C.rail,1.15);else if(r===1)c=sh(C.rail,.8);
  else{c=y%2===0?hc:sh(hc,.86);const low=(y-t0)/(b0-t0+1);c=sh(c,1.08-.34*low);
   if(!small&&(r===2||r===3))c=r===2?C.css:sh(C.css,.78);if(small&&r===2)c=C.css;
   if(!small&&r===5&&(x-x0)%4===1&&x>x0+7&&x<x0+L-4)c='#15110d';if(war&&r===8&&(x-x0)%4===3&&x>x0+7&&x<x0+L-4)c='#15110d';
   if(st===2&&r===4)c=sh(C.acc,1);if(st===0&&y>wl-3&&(x*7+y)%5<2)c='#4f8a38';if(st===1&&r>=4&&(x-x0)%6===0&&(y-t0)%3===0)c=sh(hc,1.4);
   if(y>=wl)c=sh(hc,.5);else if((x-x0+((y&1)*3))%7===0)c=sh(c,.82)}
  P.p(x,y,c)}}
 // prow / stem
 for(let k=1;k<=4;k++){const x=x0+L-1+k,yt=top(x0+L-1)-k+(k>3?1:0),yb=bot(x0+L-1)-k*2;for(let y=yt;y<=yb;y++)P.p(x,y,y===yt?sh(C.rail,1.1):sh(hc,.8+.05*k))}
 // stern castle
 const Lc=war?13:small?0:11;
 if(Lc){const ct=sheer-6;for(let x=x0;x<x0+Lc;x++)for(let y=ct;y<sheer;y++){let c=y===ct?sh(C.rail,1.2):(y-ct)%2?sh(hc,.9):sh(hc,1.05);if(x===x0)c=sh(c,.8);P.p(x,y,c)}
  for(let x=x0+2;x<x0+Lc-2;x+=3){P.p(x,ct+2,'#ffe27a');P.p(x+1,ct+2,'#ffd05a');P.p(x,ct+3,'#b98a2e')}
  for(let x=x0;x<x0+Lc;x++)if(x%2===0)P.p(x,ct-1,sh(C.rail,.9));
  if(st===2){P.r(x0-1,ct-3,1,3,'#5a3a1c');P.p(x0-1,ct-4,'#ffe27a');P.p(x0+Lc,ct-3,'#ffe27a')}
  if(st===3){P.r(x0+2,ct-2,2,2,'#bfe6ff');P.p(x0+3,ct-3,'#fff')}
  if(st===1){for(let x=x0+1;x<x0+Lc-1;x+=3){P.r(x,ct-2,2,2,C.css);P.p(x,ct-2,'#fff')}}}
 // forecastle
 if(!small&&!steamer){P.r(x0+L-8,sheer-3,7,3,sh(hc,.95));P.l(x0+L-8,sheer-3,x0+L-2,sheer-3,sh(C.rail,1.1))}
 // bowsprit + jib + figurehead
 const bx=x0+L+3,by=top(x0+L-1)-4;P.l(bx-3,by+1,bx+6,by-4,'#5a3a1c');
 if(!steamer){for(let i=0;i<5;i++)for(let j=0;j<=i;j++)P.p(bx+4-i+ (j>0?0:0),by-2+j*1+Math.round(i*.2),sh(C.sail,1-.03*j));}
 if(st===0){P.p(bx+7,by-5,'#7bbf50');P.p(bx+8,by-6,'#7bbf50');P.p(bx+6,by-5,'#4f8a38')}
 else if(st===1){P.r(bx+6,by-6,3,2,C.acc);P.p(bx+9,by-6,C.acc);P.p(bx+7,by-7,'#fff')}
 else if(st===2){P.p(bx+7,by-5,C.acc);P.p(bx+8,by-5,'#ffe27a')}else{P.p(bx+7,by-5,'#bfe6ff');P.p(bx+8,by-6,'#fff')}
 // steamer superstructure
 if(steamer){const dx=x0+Lc?x0+8:x0+8;P.r(dx,sheer-6,L-16,6,sh(hc,.95));P.l(dx,sheer-6,dx+L-17,sheer-6,sh(C.rail,1.2));for(let x=dx+2;x<dx+L-18;x+=3){P.p(x,sheer-4,'#ffe27a');P.p(x+1,sheer-4,'#ffd05a')}
  const fn=small?[x0+L/2-2]:[x0+L/2-6,x0+L/2+4];for(const fx of fn){for(let y=sheer-18;y<sheer-6;y++)for(let x=fx;x<fx+4;x++){let c=st===3?'#6f94d8':'#393b42';if(y>=sheer-14&&y<=sheer-13)c=C.css;if(y===sheer-18)c='#16130f';if(x===fx+3)c=sh(c,.75);P.p(x,y,c)}
   P.p(fx+1,sheer-19,'#9a9ea4');P.p(fx+2,sheer-21,'#bfc3c8');P.p(fx,sheer-22,'#d8dbdf')}
  if(st===2&&!small){P.r(x0+L/2-8,sheer-3,5,5,C.css);P.r(x0+L/2-8,sheer-1,5,1,'#15110d')}
  pxMast(P,x0+L-7,sheer,sheer-18,C,false);pxFlag(P,x0+L-7,sheer-22,C)}
 if(cargo){P.r(x0+L/2-5,sheer-4,10,4,cargo);P.r(x0+L/2-5,sheer-4,10,1,sh(cargo,1.25));P.r(x0+L/2-5,sheer-1,10,1,sh(cargo,.7))}
 return P.fin(Math.round(W/2),wl);
}
function pxShipFB(kind,n,steam,cargo,back){
 const C=cultCols(n),st=C.st,war=kind==='warship',small=kind==='patrol'&&!steam&&!war,steamer=steam&&!war,hw=war?9:small?5:8,hh=war?10:small?6:9,W=40,H=small?38:war?66:60,wl=H-7,sheer=wl-hh,m=W/2|0,P=Pm(W,H),hc=C.hull;
 const sw=small?7:war?9:8;
 if(!steamer){const mt=sheer-(small?20:war?30:27);P.l(m,sheer,m,mt,'#4d311a');let y=mt+4;const tiers=small?[[10,sw]]:war?[[9,sw],[8,sw-1],[6,sw-3]]:[[9,sw],[7,sw-1],[5,sw-3]];
  for(const [th,w] of tiers){for(let yy=y;yy<=y+th;yy++)for(let x=m-w;x<=m+w;x++){const u=Math.abs(x-m)/w;let f=1.05-.22*u*u;if(yy===y+th)f*=.78;if(x===m-w||x===m+w)f*=.8;let c=sh(C.sail,f);if(st===0&&yy>=y+th-1)c=sh('#6fae45',1);if(st===1&&yy===y+(th>>1))c=C.css;if(st===2&&Math.abs(x-m)<=0)c=C.css;if(st===3&&(yy===y+1||yy===y+th-1))c='#8fb4ff';P.p(x,yy,c)}
   P.l(m-w-1,y-1,m+w+1,y-1,'#5a3a1c');y+=th+2}
  pxFlag(P,m+3,mt-5,C);const ny=mt+5;P.r(m-2,ny,5,1,'#7a4f28')}
 else{for(const fx of small?[m-1]:[m-5,m+3]){for(let y=sheer-20;y<sheer-6;y++)for(let x=fx;x<fx+4;x++){let c=st===3?'#6f94d8':'#393b42';if(y>=sheer-16&&y<=sheer-15)c=C.css;if(y===sheer-20)c='#16130f';if(x===fx+3)c=sh(c,.75);P.p(x,y,c)}}}
 // hull seen end-on: trapezoid with planks
 for(let y=sheer;y<=wl;y++){const r=y-sheer,w=Math.round(hw*(.62+.38*Math.min(1,(r+1)/(hh*.55))));for(let x=m-w;x<=m+w;x++){let c;
   if(r===0)c=sh(C.rail,1.15);else if(r===1)c=sh(C.rail,.8);else{c=y%2?hc:sh(hc,.86);c=sh(c,1.08-.3*r/hh);if(!small&&(r===2||r===3))c=r===2?C.css:sh(C.css,.78);if(small&&r===2)c=C.css;if(st===2&&r===4)c=C.acc;if(x===m-w)c=sh(c,1.12);if(x===m+w)c=sh(c,.78);
    if(!small&&r===5&&Math.abs(x-m)%4===2&&Math.abs(x-m)<w-1&&!back)c='#15110d'}
   if(y>=wl)c=sh(hc,.5);P.p(x,y,c)}}
 if(back){for(let x=m-hw+2;x<=m+hw-2;x+=3){P.p(x,sheer+3,'#ffe27a');P.p(x+1,sheer+3,'#ffd05a');P.p(x,sheer+4,'#b98a2e')}if(!small){P.r(m-hw+1,sheer-4,hw*2-1,4,sh(hc,.95));P.l(m-hw+1,sheer-4,m+hw-1,sheer-4,sh(C.rail,1.2));for(let x=m-hw+3;x<=m+hw-3;x+=3)P.p(x,sheer-2,'#ffe27a')}}
 else{P.l(m,sheer-1,m,sheer-5,'#5a3a1c');if(st===0)P.p(m,sheer-6,'#7bbf50');if(st===1){P.r(m-1,sheer-6,3,2,C.acc)}if(st===2)P.p(m,sheer-6,C.acc);if(st===3)P.p(m,sheer-6,'#bfe6ff')}
 if(cargo)P.r(m-3,sheer-3,6,3,cargo);
 return P.fin(m,wl);
}
function shipSprite(kind,n,steam,cargo,v){if(kind==='landing'||kind==='landing_open'){const o=kind==='landing_open';return v==='s'?pxLandingSide(n,o):pxLandingFB(n,o,v==='b')}return v==='s'?pxShipSide(kind,n,steam,cargo):pxShipFB(kind,n,steam,cargo,v==='b')}
// ---------- ground vehicles ----------
function pxWheel(P,x,y,r,big){P.d(x,y,r,'#23262a');P.d(x,y,Math.max(1,r-1),'#3b4046');P.p(x,y,'#9aa2a8');if(r>=3){P.p(x,y-1,'#6d747b');P.p(x-1,y,'#6d747b')}}
function pxVehSide(type,n,cargo){
 const C=cultCols(n),st=C.st,e=Math.min(3,n.era|0),ph=e<=1?0:e===2?1:2,css=n.css,P=Pm(40,26),gy=22,dk='#1f2327',gl='#a9dfe8',lamp='#ffe48a',steel='#6d747b';
 const body=[ '#b8884e','#59616a',css,'#e8ecf6'][st],bd=sh(body,.78),bl=sh(body,1.2);
 const hov=st===3&&ph>=1;
 if(type==='tank'){
  const hc=['#6f8a4a','#59616a',css,'#d6deee'][st],hd=sh(hc,.78),hl=sh(hc,1.2);
  if(ph===0){ // wooden cannon wagon
   P.r(9,gy-9,22,6,'#9a6e3c');P.r(9,gy-9,22,1,'#c19358');P.r(9,gy-4,22,1,'#6d4a26');for(let x=11;x<30;x+=4)P.r(x,gy-8,1,4,'#7a5430');P.r(9,gy-6,22,1,css);
   P.r(13,gy-14,12,5,'#7a5430');P.r(13,gy-14,12,1,'#a67c46');P.r(14,gy-12,3,2,'#15110d');P.r(20,gy-12,3,2,'#15110d');P.r(21,gy-16,2,2,css);P.p(21,gy-17,'#fff');
   P.r(28,gy-10,10,3,'#2f3338');P.r(28,gy-10,10,1,'#5a6068');P.r(37,gy-10,2,3,'#15110d');P.d(12,gy-1,3,'#6d4a26');P.d(28,gy-1,3,'#6d4a26');P.p(12,gy-1,'#a67c46');P.p(28,gy-1,'#a67c46');
   if(st===0){P.p(10,gy-10,'#5f9b3c');P.p(11,gy-11,'#7bbf50')}if(st===1){P.r(15,gy-8,3,3,css);P.p(16,gy-7,'#fff')}if(st===2){P.r(9,gy-9,22,1,C.acc)}if(st===3){P.r(9,gy-3,22,1,'#9fd8ff')}
  }else{
   const tk=st===3?'#6fb4ff':'#2c302d';
   if(st!==3){P.r(5,gy-6,31,6,tk);P.r(6,gy-7,29,1,'#3a403c');for(let x=8;x<34;x+=4)P.d(x,gy-3,2,'#4a504b');P.d(7,gy-3,2,'#4a504b');P.d(34,gy-3,2,'#4a504b');for(let x=6;x<35;x+=2)P.p(x,gy,'#14100c')}else{P.r(6,gy-2,30,2,'#9fd8ff');P.r(8,gy-1,26,1,'#d8f0ff')}
   P.r(7,gy-12,28,6,hc);P.r(7,gy-12,28,1,hl);P.r(7,gy-7,28,1,hd);P.l(7,gy-12,4,gy-8,hc);P.l(35,gy-12,38,gy-8,hd);
   P.r(8,gy-10,26,1,css);if(st===1)for(let x=9;x<34;x+=3)P.p(x,gy-8,sh(hc,1.45));
   const tx=14,ty=gy-19;P.r(tx,ty,15,7,hc);P.r(tx,ty,15,1,hl);P.r(tx+14,ty+1,1,6,hd);P.r(tx,ty+6,15,1,hd);P.r(tx+2,ty+2,4,2,css);P.p(tx+3,ty+2,'#fff');
   P.r(tx+3,ty-2,5,2,hd);P.p(tx+4,ty-3,'#15110d');
   P.r(tx+15,ty+2,e>=3?12:9,3,steel);P.r(tx+15,ty+2,e>=3?12:9,1,'#9aa2a8');P.r(tx+15+(e>=3?12:9),ty+1,2,5,'#2a2e32');
   if(st===3){P.r(tx+1,ty+3,2,2,'#bfe6ff')}if(st===2){P.r(tx,ty,15,1,C.acc);P.r(7,gy-7,28,1,C.acc)}if(st===0){P.p(9,gy-12,'#7bbf50');P.p(12,gy-13,'#7bbf50')}}
  return P.fin(20,gy+1)}
 if(type==='truck'){
  const bx=ph===0?4:3;
  if(ph===0){ // ox wagon
   P.r(5,gy-10,22,2,'#7a5430');P.r(5,gy-10,22,1,'#a67c46');P.r(5,gy-14,1,4,'#7a5430');P.r(26,gy-14,1,4,'#7a5430');P.r(6,gy-8,20,5,'#8a6a40');P.r(6,gy-8,20,1,'#b08a58');for(let x=8;x<26;x+=4)P.r(x,gy-7,1,4,'#6d4a26');
   if(cargo){P.r(6,gy-13,20,5,cargo);P.r(6,gy-13,20,1,sh(cargo,1.3));P.r(6,gy-9,20,1,sh(cargo,.7))}else{P.r(5,gy-14,22,1,'#7a5430')}
   P.r(6,gy-8,20,1,css);P.r(24,gy-5,7,1,'#6d4a26');P.r(30,gy-8,6,5,'#8a5c34');P.r(33,gy-10,4,3,'#6b4a2a');P.p(36,gy-9,'#15110d');P.r(30,gy-9,1,2,'#4a3a2a');P.r(31,gy-3,1,3,'#6b4a2a');P.r(35,gy-3,1,3,'#6b4a2a');
   pxWheel(P,10,gy-2,3);pxWheel(P,23,gy-2,3);
  }else{
   const cab=ph===1?'#8a6a40':body,cabc=ph===1?[C.css][0]:body;
   P.r(bx,gy-5,35,5,'#3a3f44');P.r(bx+1,gy-6,33,1,'#50565c');
   const bc=[ '#a67c46','#6d747b',sh(body,.9),'#dfe7f6'][st];P.r(bx+1,gy-13,22,8,bc);P.r(bx+1,gy-13,22,1,sh(bc,1.25));P.r(bx+1,gy-6,22,1,sh(bc,.7));for(let x=bx+4;x<bx+22;x+=4)P.r(x,gy-12,1,6,sh(bc,.82));P.r(bx+1,gy-10,22,1,css);
   if(cargo){P.r(bx+1,gy-16,22,3,cargo);P.r(bx+1,gy-16,22,1,sh(cargo,1.3));P.r(bx+1,gy-14,22,1,sh(cargo,.7))}
   const cx0=bx+24;P.r(cx0,gy-12,10,7,ph===1?body:body);P.r(cx0,gy-12,10,1,bl);P.r(cx0+9,gy-12,1,7,bd);P.r(cx0+1,gy-11,5,4,gl);P.r(cx0+1,gy-11,5,1,'#e5f8fb');P.p(cx0+5,gy-8,sh(gl,.7));
   P.r(cx0+7,gy-8,3,3,sh(body,.9));P.p(cx0+9,gy-7,lamp);P.p(cx0+9,gy-6,lamp);P.r(cx0+10,gy-6,2,2,'#3a3f44');P.p(bx,gy-7,'#d9463a');
   if(st===0){P.r(bx+1,gy-13,22,1,'#5f9b3c')}if(st===1){for(let x=bx+2;x<bx+22;x+=3)P.p(x,gy-8,sh(bc,1.5))}if(st===2){P.r(bx+1,gy-14,22,1,C.acc);P.r(cx0,gy-13,10,1,C.acc)}if(st===3){P.r(bx+1,gy-3,35,1,'#7fc4ff')}
   if(!hov){pxWheel(P,bx+6,gy-2,3);pxWheel(P,bx+14,gy-2,3);pxWheel(P,bx+30,gy-2,3)}else{P.r(bx+3,gy-1,31,1,'#9fd8ff');P.r(bx+6,gy,26,1,'#bfe6ff')}}
  return P.fin(20,gy+1)}
 // car
 if(ph===0){ // horse carriage
  P.r(8,gy-9,15,6,'#8a5c34');P.r(8,gy-9,15,1,'#b08a58');P.r(8,gy-4,15,1,'#5a3a1c');P.r(8,gy-6,15,1,css);P.r(9,gy-14,13,1,'#6b4a2a');P.r(9,gy-13,1,4,'#6b4a2a');P.r(21,gy-13,1,4,'#6b4a2a');for(let x=9;x<22;x++)P.p(x,gy-15+(x%2?0:0),x%3?css:sh(css,.75));P.r(10,gy-12,10,3,'#e8d6a8');P.p(14,gy-11,'#b02828');P.p(16,gy-11,'#4a3a2a');
  pxWheel(P,11,gy-2,3);pxWheel(P,20,gy-2,3);P.l(23,gy-6,29,gy-6,'#4a3a2a');
  P.r(29,gy-10,8,4,'#9a6a3a');P.r(29,gy-10,8,1,'#b98a50');P.r(36,gy-13,3,3,'#8a5a30');P.p(38,gy-12,'#15110d');P.p(38,gy-11,'#d8c0a0');P.r(29,gy-6,1,5,'#5a3a1c');P.r(31,gy-6,1,5,'#7a5430');P.r(35,gy-6,1,5,'#5a3a1c');P.r(37,gy-6,1,5,'#7a5430');P.l(29,gy-10,28,gy-12,'#2a1d14');P.r(28,gy-9,2,2,css);
  if(st===0)P.p(10,gy-14,'#7bbf50');if(st===2)P.r(8,gy-9,15,1,C.acc);return P.fin(20,gy+1)}
 const bc2=ph===1?body:body,mod=ph===2;
 P.r(5,gy-6,30,4,bd);P.r(5,gy-7,30,2,bc2);P.r(5,gy-7,30,1,bl);P.l(4,gy-5,5,gy-7,bc2);P.l(36,gy-5,35,gy-7,bd);
 if(!mod){P.r(11,gy-12,16,6,bc2);P.r(11,gy-12,16,1,bl);P.r(12,gy-11,5,4,gl);P.r(18,gy-11,7,4,gl);P.r(12,gy-11,5,1,'#e5f8fb');P.r(18,gy-11,7,1,'#e5f8fb');P.r(17,gy-11,1,5,bd);P.p(10,gy-8,bc2);P.p(27,gy-8,bc2);P.l(9,gy-7,11,gy-12,bc2);P.l(27,gy-12,30,gy-7,bd)}
 else{P.l(10,gy-8,14,gy-13,bc2);P.r(14,gy-13,10,1,bl);P.l(24,gy-13,29,gy-8,bd);P.r(14,gy-12,10,4,gl);P.l(11,gy-8,14,gy-12,gl);P.l(24,gy-12,28,gy-8,sh(gl,.8));P.r(18,gy-12,1,4,bd);P.r(14,gy-12,10,1,'#e5f8fb')}
 P.r(5,gy-4,30,1,css);P.p(35,gy-6,lamp);P.p(34,gy-6,lamp);P.p(5,gy-6,'#d9463a');if(!mod)P.r(4,gy-3,2,1,'#c9ccd0');P.r(34,gy-3,2,1,'#c9ccd0');
 if(st===0){P.p(7,gy-8,'#7bbf50');P.p(8,gy-9,'#5f9b3c')}if(st===1){for(let x=7;x<34;x+=4)P.p(x,gy-5,sh(bd,1.5))}if(st===2){P.r(5,gy-7,30,1,C.acc);P.r(11,gy-13,16,1,C.acc)}if(st===3){P.r(5,gy-3,30,1,'#7fc4ff')}
 if(!hov){const wr=mod?3:3;pxWheel(P,10,gy-2,wr);pxWheel(P,30,gy-2,wr)}else{P.r(7,gy-1,26,1,'#9fd8ff');P.r(9,gy,22,1,'#bfe6ff')}
 return P.fin(20,gy+1);
}
function wbIsTank(t){return t==='tank'||t==='scout'||t==='heavy'||t==='arty'}
function pxVehFB(type,n,cargo,back){
 const C=cultCols(n),st=C.st,e=Math.min(3,n.era|0),ph=e<=1?0:e===2?1:2,css=n.css,P=Pm(24,26),gy=22,m=12,gl='#a9dfe8',lamp='#ffe48a';
 const body=['#b8884e','#59616a',css,'#e8ecf6'][st],bd=sh(body,.78),bl=sh(body,1.2),hov=st===3&&ph>=1;
 if(type==='tank'){const hc=['#6f8a4a','#59616a',css,'#d6deee'][st],hd=sh(hc,.78);
  if(ph===0){P.r(6,gy-9,12,6,'#9a6e3c');P.r(6,gy-9,12,1,'#c19358');P.r(6,gy-6,12,1,css);P.r(8,gy-13,8,4,'#7a5430');if(!back){P.r(10,gy-10,4,3,'#15110d');P.r(11,gy-11,2,1,'#5a6068')}P.d(5,gy-1,3,'#6d4a26');P.d(18,gy-1,3,'#6d4a26');return P.fin(m,gy+1)}
  P.r(3,gy-6,4,6,'#2c302d');P.r(17,gy-6,4,6,'#2c302d');P.r(3,gy-6,4,1,'#4a504b');P.r(17,gy-6,4,1,'#4a504b');P.r(6,gy-11,12,7,hc);P.r(6,gy-11,12,1,sh(hc,1.2));P.r(17,gy-11,1,7,hd);P.r(7,gy-9,10,1,css);
  P.r(8,gy-17,9,6,hc);P.r(8,gy-17,9,1,sh(hc,1.2));P.r(16,gy-16,1,5,hd);if(!back){P.r(11,gy-14,3,4,'#2a2e32');P.r(12,gy-13,1,2,'#5a6068');P.p(8,gy-8,lamp);P.p(15,gy-8,lamp)}else{P.r(10,gy-15,2,1,css);P.r(8,gy-12,9,1,hd)}if(st===3)P.r(4,gy-1,16,1,'#9fd8ff');return P.fin(m,gy+1)}
 const w=type==='truck'?18:14,x0=m-(w>>1),ht=type==='truck'?14:10;
 P.r(x0,gy-ht,w,ht-3,body);P.r(x0,gy-ht,w,1,bl);P.r(x0+w-1,gy-ht,1,ht-3,bd);P.r(x0,gy-5,w,1,css);
 if(!back){P.r(x0+2,gy-ht+1,w-4,5,gl);P.r(x0+2,gy-ht+1,w-4,1,'#e5f8fb');P.r(m,gy-ht+1,1,5,bd);P.r(x0+1,gy-6,3,2,lamp);P.r(x0+w-4,gy-6,3,2,lamp);P.r(x0+3,gy-4,w-6,2,'#3a3f44');P.r(m-1,gy-4,2,1,'#c9ccd0')}
 else{P.r(x0+2,gy-ht+1,w-4,4,type==='truck'?(cargo||sh(body,.7)):gl);P.r(x0+1,gy-6,2,2,'#d9463a');P.r(x0+w-3,gy-6,2,2,'#d9463a');P.r(x0+3,gy-4,w-6,2,'#3a3f44')}
 if(st===2)P.r(x0,gy-ht-1,w,1,C.acc);if(st===0)P.p(x0+2,gy-ht-1,'#7bbf50');
 if(!hov){P.r(x0-1,gy-3,3,3,'#23262a');P.r(x0+w-2,gy-3,3,3,'#23262a');P.r(x0-1,gy-3,3,1,'#4a5056');P.r(x0+w-2,gy-3,3,1,'#4a5056')}else{P.r(x0+1,gy-2,w-2,1,'#9fd8ff');P.r(x0+3,gy-1,w-6,1,'#bfe6ff')}
 return P.fin(m,gy+1);
}
function vehSprite(type,n,cargo,v){return v==='s'?pxVehSide(type,n,cargo):pxVehFB(type,n,cargo,v==='b')}
// ---------- planes ----------
// v60: C-17 style cargo plane: gray high-wing four-engine transport with a T-tail and a rear cargo ramp. Kinds: 'airlift' (ramp shut) / 'airlift_open' (ramp lowered). Nose faces right in the side view.
function pxCargoSide(n,open){const css=n.css,P=Pm(64,40),g1='#8a9096',g2='#6d7379',g3='#a9afb4',g4='#c3c8cc',dk='#23282c';
 for(let x=8;x<=58;x++){const hw=x<48?5:Math.round(5-(x-47)*.3),up=x<22?Math.round((22-x)*.28):0;for(let y=20-hw;y<=20+hw-up;y++)P.p(x,y,y<=20-hw+1?g4:y>=20+hw-up-1?g2:(y<20?g3:g1))}
 P.r(14,19,38,1,css);P.r(53,17,4,2,'#2c4a5e');P.p(57,18,'#6aa0c0');
 for(let y=3;y<=16;y++){const x=Math.round(14-(y-3)*.38);P.r(x-1,y,4,1,y<8?g3:g1)}P.r(9,5,5,3,css);P.r(5,2,13,2,g2);P.r(5,2,13,1,g3);
 P.r(22,13,20,2,g2);P.r(22,13,20,1,g3);P.r(36,14,9,1,g2);
 for(const [ex,ey,c1] of [[33,16,g1],[25,17,g2]]){P.r(ex,ey,8,4,c1);P.r(ex,ey,8,1,g4);P.r(ex+7,ey,1,4,dk);P.p(ex+6,ey+2,g4);P.r(ex+1,ey-2,2,2,g2)}
 P.r(28,25,16,3,g2);P.d(31,29,2,dk);P.d(36,29,2,dk);P.d(41,29,2,dk);P.r(52,25,2,3,g2);P.d(53,29,2,dk);
 if(!open){P.l(21,26,12,22,g2);P.l(12,22,12,19,g2)}
 else{P.r(11,18,9,7,dk);for(let i=0;i<=14;i++){const y=25+Math.round(i*.55);P.r(20-i,y,2,2,i%3?g3:g2)}P.l(21,25,5,34,'#3a3f44')}
 return P.fin(32,26)}
function pxCargoFB(n,open,back){const css=n.css,P=Pm(48,40),g1='#8a9096',g2='#6d7379',g3='#a9afb4',g4='#c3c8cc',dk='#23282c',cx0=24;
 for(let y=15;y<=26;y++){const hw=y<17||y>24?4:5;for(let x=cx0-hw;x<=cx0+hw;x++)P.p(x,y,y<17?g4:y>23?g2:g1)}
 P.r(2,13,44,2,g2);P.r(2,13,44,1,g3);P.r(2,15,44,1,sh(g2,.8));
 for(const ex of [8,17,31,40]){P.d(ex,19,2,g1,g2);P.p(ex,19,back?g2:dk);P.r(ex-1,16,3,2,g2)}
 P.r(cx0-8,25,5,4,g2);P.r(cx0+4,25,5,4,g2);P.d(cx0-6,30,2,dk);P.d(cx0+6,30,2,dk);P.d(cx0,29,1,dk);
 if(back){P.r(cx0-1,4,3,12,g3);P.r(cx0-1,6,3,3,css);P.r(11,3,26,2,g2);P.r(11,3,26,1,g3);
  if(!open){P.r(cx0-4,18,9,7,g2);P.r(cx0-4,18,9,1,g3);P.r(cx0,18,1,7,sh(g2,.7))}
  else{P.r(cx0-4,17,9,7,dk);for(let y=0;y<9;y++){const w=9+y;P.r(cx0-Math.floor(w/2),24+y,w,1,y%2?g3:g2)}}}
 else{P.r(cx0-3,16,7,2,'#2c4a5e');P.r(cx0-1,16,3,1,'#6aa0c0');P.r(cx0-4,22,9,1,css)}
 return P.fin(cx0,26)}
function pxPlaneSide(n,jet,bomb){
 const C=cultCols(n),st=C.st,css=n.css,P=Pm(48,34),m=17,hc=jet?['#d6e4cc','#9aa2a8',css,'#eef2fa'][st]:['#d7b678','#8d959b',css,'#eef2fa'][st],hd=sh(hc,.74),hl=sh(hc,1.15),wing=jet?['#b8cdae','#7f878d','#e8e0cc','#d2daee'][st]:['#bf9759','#7a8288','#f0e6c8','#d2daee'][st],wd=sh(wing,.76),dk='#262a2e',gl='#7ec6e0';
 if(jet){
  P.l(32,15,44,17,hc);P.l(32,19,44,17,hd);for(let x=14;x<=34;x++){const t=(x-14)/20,hw=Math.round(2.2*Math.sin(Math.PI*(.05+t*.9)));for(let y=17-hw;y<=17+hw;y++)P.p(x,y,y<=17-hw+1?hl:y>=17+hw-1?hd:hc)}
  for(let i=0;i<8;i++)for(let y=0;y<=2;y++)P.p(35+i,17-Math.round((8-i)*.25)+y-1,i>5?hl:hc);P.p(43,17,dk);P.p(44,17,dk);
  P.l(14,14,13,10,hd);P.l(15,14,14,9,hc);P.l(16,14,15,8,hc);P.r(13,9,4,3,css);P.l(14,12,18,12,css);
  const sw=st===1?7:5;P.l(22,19,15,19+sw,wd);P.l(23,19,18,19+sw,wing);P.l(26,19,22,19+sw,wing);P.l(28,19,26,19+sw,wd);P.r(15,19+sw,12,1,css);for(let y=19;y<19+sw;y++)for(let x=16;x<28;x++)if(!P.get(x,y)&&x>=22-(y-19)*(7/sw)&&x<=28-(y-19)*(2/sw))P.p(x,y,y%2?wing:sh(wing,1.1));
  P.d(22,14,0,wd);P.l(21,16,19,15,wd);
  P.r(27,15,6,2,gl);P.r(27,15,4,1,'#d8f3fb');P.p(26,16,dk);P.p(33,15,hc);
  P.r(28,18,5,2,'#3a3f44');P.r(29,18,3,1,'#14100c');if(st===3){P.r(11,17,3,1,'#7fc4ff');P.r(8,17,3,1,'#bfe6ff')}else{P.r(11,16,3,2,'#ff9a3a');P.r(9,17,3,1,'#ffd05a')}
  P.p(24,15,'#fff');P.d(24,18,0,css);P.r(22,17,3,1,css);
 }else{
  // propeller aircraft, 3/4 side
  for(let x=10;x<=38;x++){const t=(x-10)/28,hw=Math.round(3.2*Math.sin(Math.PI*(.12+t*.82))+ (t<.2?.8:0));for(let y=17-hw;y<=17+hw;y++)P.p(x,y,y<=17-hw+1?hl:y>=17+hw-1?hd:hc)}
  P.l(10,16,6,10,hd);P.l(11,15,8,10,hc);P.l(12,15,10,10,hc);P.r(5,9,6,2,css);P.l(8,10,11,15,css);P.l(7,16,3,15,wd);P.l(7,17,3,17,wing);P.l(8,18,4,18,wd);
  const bi=st===0;const wing2=(y0,len)=>{for(let j=0;j<len;j++){const yy=y0+j,xs=24-j*1.2;P.l(xs,yy,xs+11,yy,j%3===0?wing:sh(wing,1.05));P.p(xs,yy,wd);P.p(xs+11,yy,wd)}P.r(Math.round(24-len*1.2),y0+len,12,1,css)};
  wing2(19,6);if(bi){for(let j=0;j<5;j++){P.l(25-j*1.1,9+j,36-j*1.1,9+j,j%3===0?wing:sh(wing,1.05));P.p(25-j*1.1,9+j,wd)}P.r(27,14,1,5,'#5a3a1c');P.r(34,14,1,5,'#5a3a1c')}
  P.r(27,13,5,3,gl);P.r(27,13,5,1,'#d8f3fb');P.l(27,13,26,15,dk);
  P.r(35,15,5,5,hc);P.r(40,16,2,3,dk);P.r(40,12,1,10,'#9aa2a8');P.p(40,10,'#c9ccd0');P.p(40,23,'#c9ccd0');for(let y=11;y<=23;y++)if(y%2)P.p(41,y,'rgba(200,210,220,.6)');
  P.r(23,16,3,1,css);P.d(23,18,0,css);P.r(31,19,6,1,css);P.r(13,15,2,1,'#fff');
  if(st===3)P.r(4,17,5,1,'#7fc4ff');P.l(21,23,21,25,dk);P.l(31,23,31,25,dk);P.d(21,26,1,'#2a2e32');P.d(31,26,1,'#2a2e32');
 }
 if(bomb){P.d(24,24,1,'#2a2e32');P.d(28,24,1,'#2a2e32');P.p(24,23,'#d9463a');P.p(28,23,'#d9463a')}
 return P.fin(24,17)}
function pxPlaneFB(n,jet,bomb,back){
 const C=cultCols(n),st=C.st,css=n.css,P=Pm(44,28),m=22,hc=jet?['#d6e4cc','#9aa2a8',css,'#eef2fa'][st]:['#d7b678','#8d959b',css,'#eef2fa'][st],hd=sh(hc,.74),hl=sh(hc,1.15),wing=jet?['#b8cdae','#7f878d','#e8e0cc','#d2daee'][st]:['#bf9759','#7a8288','#f0e6c8','#d2daee'][st],wd=sh(wing,.76),dk='#262a2e',gl='#7ec6e0';
 const span=jet?16:19;
 for(let x=m-span;x<=m+span;x++){const u=Math.abs(x-m)/span,y=13+(jet?Math.round(u*3):0);P.p(x,y,sh(wing,1.1-.2*u));P.p(x,y+1,sh(wing,.95-.15*u));P.p(x,y+2,wd);if(!jet&&st===0){P.p(x,y-6,sh(wing,1.05));P.p(x,y-5,wd)}}
 if(!jet&&st===0){P.r(m-span+4,8,1,6,'#5a3a1c');P.r(m+span-4,8,1,6,'#5a3a1c')}
 P.r(m-span,13,3,3,css);P.r(m+span-2,13,3,3,css);
 for(let y=6;y<=17;y++){const hw=y<8?1:y<16?2:1;for(let x=m-hw;x<=m+hw;x++)P.p(x,y,x===m-hw?hl:x===m+hw?hd:hc)}
 if(!back){P.r(m-1,8,3,3,gl);P.p(m-1,8,'#d8f3fb');if(!jet){P.d(m,13,3,'rgba(190,200,210,.55)');P.p(m,13,dk);P.r(m-1,12,3,3,hc);P.p(m,13,dk)}else{P.r(m-2,12,5,3,'#3a3f44');P.r(m-1,13,3,1,dk)}}
 else{P.r(m-4,5,9,1,css);P.r(m,1,1,6,hc);P.r(m-1,1,3,1,css);P.r(m-5,5,11,1,wing)}
 if(st===3)P.r(m-2,18,5,1,'#7fc4ff');if(bomb){P.d(m-4,19,1,'#2a2e32');P.d(m+4,19,1,'#2a2e32')}
 return P.fin(m,15)}
function planeSprite(n,jet,bomb,v,ak){if(ak){const o=ak==='airlift_open';return v==='s'?pxCargoSide(n,o):pxCargoFB(n,o,v==='b')}return v==='s'?pxPlaneSide(n,jet,bomb):pxPlaneFB(n,jet,bomb,v==='b')}

function drawVehicleSprite(v,time){
 const vp=pathAt(v,v.t),ls=lotShift(v),x=vp.x+(ls?ls.x:0),y=vp.y+(ls?ls.y:0),n=N[v.n];if(!n||!visibleWorld(x,y,3))return;
 const sg=v.dir||1,d=headDir(v,vp.hx*sg,(vp.hy||0)*sg),cc=v.type==='truck'&&v.cargoAmount>0?(CARGO_COL[v.cargoKind]||'#f2d86d'):'',
  s=getSpr('veh3|'+v.type+'|'+n.style+wbNRace(n)+'|'+n.era+'|'+n.id+'|'+n.css+'|'+cc,vw=>vehSprite(v.type,n,cc,vw),d),L=v.type==='car'?.72:.98;
 cx.fillStyle='rgba(9,15,12,.38)';cx.beginPath();cx.ellipse(x,y+.12,L,.3,0,0,7);cx.fill();
 // v71: off-road tanks kick up a subtle animated dust trail.
 if(v.offroad&&wbIsTank(v.type)&&v.parkState!=='parked'&&Math.abs(v.speed||0)>.001){
  const mag=Math.max(.001,Math.hypot(vp.hx||0,vp.hy||0)),ux=(vp.hx||0)*sg/mag,uy=(vp.hy||0)*sg/mag,
   pulse=(time||0)/150+(v.t||0)*19,fade=.16+.08*(.5+.5*Math.sin(pulse));
  for(let k=0;k<2;k++){const back=.65+k*.42,side=Math.sin(pulse+k*1.7)*.12,px=x-ux*back-uy*side,py=y-uy*back+ux*side;
   cx.fillStyle='rgba(190,166,119,'+(fade*(1-k*.25))+')';cx.beginPath();cx.arc(px,py+.12,.11+k*.045,0,Math.PI*2);cx.fill()}
 }
 // v74: exhaust gets slightly fuller as road vehicles travel faster.
 if((v.type==='car'||v.type==='truck')&&v.parkState!=='parked'&&v.crew!==false&&Math.abs(v.speed||0)>.001){
  const mag=Math.max(.001,Math.hypot(vp.hx||0,vp.hy||0)),ux=(vp.hx||0)*sg/mag,uy=(vp.hy||0)*sg/mag,
   pulse=(time||0)/115+(v.t||0)*23,exhaustLevel=Math.min(1,Math.max(.2,Math.abs(v.speed||0)/.34));
  for(let k=0;k<2;k++){const back=.42+k*.34,side=Math.sin(pulse+k*1.9)*.055,px=x-ux*back-uy*side,py=y-uy*back+ux*side,
   alpha=(.075+.035*(.5+.5*Math.sin(pulse+k)))*exhaustLevel,radius=(.055+k*.025)*(.8+.2*exhaustLevel);
   cx.fillStyle='rgba(125,132,126,'+alpha+')';cx.beginPath();cx.arc(px,py+.08,radius,0,Math.PI*2);cx.fill()}
 }
 // v75: subtle rear tail lamps help show the orientation of cars and trucks.
 if(v.type==='car'||v.type==='truck'){
  const mag=Math.max(.001,Math.hypot(vp.hx||0,vp.hy||0)),ux=(vp.hx||0)*sg/mag,uy=(vp.hy||0)*sg/mag,
   rearX=x-ux*(v.type==='car'?.34:.43),rearY=y-uy*(v.type==='car'?.34:.43),
   lampSide=v.type==='car'?.17:.22;
  for(const side of [-1,1]){
   const lx=rearX-uy*side*lampSide,ly=rearY+ux*side*lampSide;
   cx.fillStyle='rgba(255,54,42,.22)';cx.beginPath();cx.arc(lx,ly+.075,.085,0,Math.PI*2);cx.fill();
   cx.fillStyle='rgba(244,75,58,.82)';cx.beginPath();cx.arc(lx,ly+.075,.035,0,Math.PI*2);cx.fill();
   // v76: white reverse lamps illuminate while the vehicle backs into position.
   if(v.dir<0){
    cx.fillStyle='rgba(235,244,224,.22)';cx.beginPath();cx.arc(lx,ly+.075,.105,0,Math.PI*2);cx.fill();
    cx.fillStyle='rgba(245,248,232,.9)';cx.beginPath();cx.arc(lx,ly+.075,.027,0,Math.PI*2);cx.fill();
   }
  }
  // v77: subtle warm front lamps make the direction of travel easier to read.
  if(v.dir>=0&&Math.abs(v.speed||0)>.01){
   const frontX=x+ux*(v.type==='car'?.39:.49),frontY=y+uy*(v.type==='car'?.39:.49);
   for(const side of [-1,1]){
    const hx=frontX-uy*side*lampSide*.78,hy=frontY+ux*side*lampSide*.78;
    cx.fillStyle='rgba(255,226,155,.16)';cx.beginPath();cx.arc(hx,hy+.07,.105,0,Math.PI*2);cx.fill();
    cx.fillStyle='rgba(255,239,190,.9)';cx.beginPath();cx.arc(hx,hy+.07,.035,0,Math.PI*2);cx.fill();
   }
  }
 }
 putSpr(s,x,y+.1,.06);
}
function drawPlaneSprite(p,time){
 const rs=rampShift(p),x=p.from.x+(dX(p.to.x,p.from.x))*p.t+(rs?rs.x:0),y=p.from.y+(p.to.y-p.from.y)*p.t+(rs?rs.y:0),n=N[p.n];if(!n||!visibleWorld(x,y,4))return;
 const sg=p.dir||1,d=headDir(p,(dX(p.to.x,p.from.x))*sg,(p.to.y-p.from.y)*sg),jet=hasTech(n,'jets'),bomb=p.mission==='bombing',ak=p.mission==='airlift'?(p.ramp?'airlift_open':'airlift'):null,
  s=getSpr('pl3|'+(jet?1:0)+'|'+(bomb?1:0)+'|'+(ak||'')+'|'+n.style+wbNRace(n)+'|'+n.id+'|'+n.css,vw=>planeSprite(n,jet,bomb,vw,ak),d),
  pdist=Math.max(1,hyW(dX(p.to.x,p.from.x),p.to.y-p.from.y)),lift=Math.min(1,p.rw?p.t*pdist/8:1,p.toRw?(1-p.t)*pdist/8:1);
 cx.fillStyle='rgba(10,20,27,'+(.38-.12*lift)+')';cx.beginPath();cx.ellipse(x+.25*lift,y+.28,1.05-.2*lift,.3,0,0,7);cx.fill();
 putSpr(s,x,y-.05-.95*lift,.07);
}
function drawShipSprite(s,time){
 const sp=pathAt(s,s.t),ds=dockShift(s),ln=ds?null:laneOff(s,sp),x=sp.x+(ds?ds.x:0)+(ln?ln.x:0),n=N[s.n];if(!n||!visibleWorld(x,sp.y,4))return;
 const sg=s.dir||1,d=headDir(s,sp.hx*sg,(sp.hy||0)*sg),steam=hasTech(n,'steamships'),cc=s.kind==='merchant'&&s.cargoAmount>0?(CARGO_COL[s.cargoKind]||'#e0c070'):'',
  spr=getSpr('sh3|'+s.kind+'|'+(steam?1:0)+'|'+n.style+wbNRace(n)+'|'+n.id+'|'+n.css+'|'+cc,vw=>shipSprite(s.kind,n,steam,cc,vw),d),ang=d*Math.PI/4,tt=(time||0)/420,y=sp.y+(ds?ds.y:0)+(ln?ln.y:0)+Math.sin(tt+x*1.3)*.03;
 cx.fillStyle='rgba(235,250,252,.22)';cx.beginPath();cx.ellipse(x,y+.3,1.35,.42,0,0,7);cx.fill();
 if(!(s.wait>0)&&s.state!=='idle'){for(let k=0;k<3;k++){const r=1.15+k*.55;cx.fillStyle='rgba(225,247,250,'+(.6-k*.17)+')';cx.fillRect(x-Math.cos(ang)*r-.14,y+.28-Math.sin(ang)*r*.5,.28,.07)}}
 putSpr(spr,x,y+.14,.06);
 if(s.veh&&s.veh.length){s.veh.forEach((q,i)=>{const u=-.35+i*.62,px=x+Math.cos(ang)*u,py=y-.38+Math.sin(ang)*u*.5;cx.fillStyle='rgba(0,0,0,.28)';cx.fillRect(px-.24,py+.1,.48,.07);cx.fillStyle=wbIsTank(q.type)?'#5a6b44':q.type==='truck'?'#8a6a3c':'#a84a3c';cx.fillRect(px-.22,py-.08,.44,.18);cx.fillStyle=wbIsTank(q.type)?'#6e8052':'#c9b27a';cx.fillRect(px-.1,py-.16,.2,.1)})}
 if(s.pax&&s.pax.length){let c=0;for(const p of s.pax){if(p.aboard!==s||p.hp<=0)continue;if(c>=10)break;const u=((c%5)-2)*.27,w=c<5?-.1:.12,px=x+Math.cos(ang)*u,py=y-.5+Math.sin(ang)*u*.5+w;cx.fillStyle='rgba(0,0,0,.25)';cx.fillRect(px-.07,py+.1,.14,.05);cx.fillStyle=p.s?n.css:'#d8b878';cx.fillRect(px-.06,py-.1,.12,.2);cx.fillStyle=p.s?'#c9ccd0':'#f0d2b2';cx.fillRect(px-.05,py-.18,.1,.09);c++}}
 if(s.kind==='warship'){const by=y-1.75;cx.fillStyle='#19221f';cx.fillRect(x-.5,by,1,.1);cx.fillStyle='#d85d45';cx.fillRect(x-.47,by+.02,.94*Math.max(0,(s.hp||70)/70),.06)}
}

function draw(time){cx.setTransform(1,0,0,1,0,0);cx.fillStyle='#2b66b8';cx.fillRect(0,0,cv.width,cv.height);cam.x=wrapXf(cam.x);const _c0=cam.x,_m0=0,_m1=Math.min(7,Math.floor((_c0+cv.width/z)/W));for(let _m=_m0;_m<=_m1;_m++){cam.x=_c0-_m*W;cx.save();cx.scale(z,z);cx.translate(-cam.x,-cam.y);cx.imageSmoothingEnabled=false;if(mountainLayerDirty)renderMountainLayer();{const vx0=Math.max(0,Math.floor(cam.x)-1),vx1=Math.min(W,Math.ceil(cam.x+cv.width/z)+1),vy0=Math.max(0,Math.floor(cam.y)-1),vy1=Math.min(H,Math.ceil(cam.y+cv.height/z)+1);if(vx1>vx0&&vy1>vy0)for(const im of [tc,roadCanvas,oc,mountainCanvas]){const f=im.width/W;cx.drawImage(im,vx0*f,vy0*f,(vx1-vx0)*f,(vy1-vy0)*f,vx0,vy0,vx1-vx0,vy1-vy0)}}
// Draw cached roads; avoid an expensive all-buildings comparison every animation frame.
cx.lineWidth=.22;
for(const r of roadCache){if(Math.max(r[0],r[2])<cam.x-1||Math.min(r[0],r[2])>cam.x+cv.width/z+1||Math.max(r[1],r[3])<cam.y-1||Math.min(r[1],r[3])>cam.y+cv.height/z+1)continue;cx.strokeStyle=r[5]?'rgba(93,70,44,.95)':'rgba(184,151,103,.72)';cx.lineWidth=r[5]?.48:.22;cx.beginPath();cx.moveTo(r[0],r[1]+.2);cx.lineTo(r[2],r[3]+.2);cx.stroke();if(r[5]){cx.strokeStyle='rgba(218,184,126,.88)';cx.lineWidth=.13;cx.beginPath();cx.moveTo(r[0],r[1]+.2);cx.lineTo(r[2],r[3]+.2);cx.stroke()}}
// Gold trade routes and tiny moving cargo carts make exchanges legible on the world map.
// Iterate only actual diplomatic links instead of comparing every nation with every other nation on every animation frame.
N.forEach(a=>{if(!a||!a.cityCenter||!a.relations)return;for(const bid in a.relations){if(a.relations[bid]!=='trade')continue;const b=N[bid];if(!b||b.id<=a.id||!b.cityCenter||a.en.has(b.id))continue;const ax=a.cityCenter.x,ay=a.cityCenter.y,bx=b.cityCenter.x,by=b.cityCenter.y;if(Math.max(ax,bx)<cam.x-1||Math.min(ax,bx)>cam.x+cv.width/z+1||Math.max(ay,by)<cam.y-1||Math.min(ay,by)>cam.y+cv.height/z+1)continue;cx.strokeStyle='rgba(244,205,93,.48)';cx.lineWidth=.11;cx.setLineDash([.55,.45]);cx.beginPath();cx.moveTo(ax,ay);cx.lineTo(bx,by);cx.stroke();cx.setLineDash([])}});
for(const cart of caravans){const a=N[cart.a],b=N[cart.b];if(!a?.cityCenter||!b?.cityCenter)continue;const x=a.cityCenter.x+(dX(b.cityCenter.x,a.cityCenter.x))*cart.t,y=a.cityCenter.y+(b.cityCenter.y-a.cityCenter.y)*cart.t;if(!visibleWorld(x,y,2))continue;cx.fillStyle='rgba(22,28,20,.6)';cx.fillRect(x-.3,y+.22,.62,.13);cx.fillStyle='#a87538';cx.fillRect(x-.28,y-.14,.55,.32);cx.fillStyle='#ffe38a';cx.fillRect(x-.2,y-.09,.18,.12);cx.fillStyle='#78502e';cx.fillRect(x-.23,y+.17,.13,.1);cx.fillRect(x+.12,y+.17,.13,.1)}
drawGraves();
// Mobile-unit sprites are drawn after the city and population so they remain visible above dense crowds.
N.forEach(n=>{if(!n)return;for(const r of ralliesOf(n)){const sel=n.rally===r;
 if(sel){const pul=.5+.5*Math.sin(performance.now()/260);cx.strokeStyle='rgba(255,236,150,'+(.55+.35*pul)+')';cx.lineWidth=.1;cx.beginPath();cx.ellipse(r.x,r.y+.1,.85+pul*.12,.38,0,0,7);cx.stroke()}
 cx.strokeStyle='#fff';cx.lineWidth=.1;cx.beginPath();cx.moveTo(r.x,r.y);cx.lineTo(r.x,r.y-1.8);cx.stroke();wbFlagWorld(n,r.x+.05,r.y-1.8,sel?1.4:1.1);
 if(sel){cx.fillStyle='#ffe896';cx.fillRect(r.x-.12,r.y-1.95,.24,.12)}}});
if(!(window.__lod>=2))Hs.forEach(h=>drawInfraSprite(h)); // buildings themselves are depth-sorted with people and trees in drawTreesAndPeople
// Mine entrances appear as crews extract the mountain and develop a permanent tunnel.
if(!(window.__lod>=2))for(const m of mines)drawMineSprite(m,time);
// Civic pins differentiate the capital from linked settlements, making regional growth easy to read.
N.forEach(n=>{if(!n)return;(n.districts||[]).forEach((h,i)=>{if(!h||!Hs.includes(h)||z<3.2)return;cx.fillStyle=i===0?'#ffe68c':'#d8c38b';cx.fillRect(h.x-.17,h.y-1.42,.34,.08);cx.fillStyle=n.css;cx.fillRect(h.x-.12,h.y-1.39,.24,.04);if(i>0){cx.fillStyle='#e5d2a0';cx.fillRect(h.x-.07,h.y-1.53,.14,.1)}})});
if(!(window.__lod>=2))drawTreesAndPeople(time);
if(selP&&selP.hp>0){wbSelRing(selP,time)}
// Keep boats, road vehicles, and aircraft on a foreground layer so houses and crowds do not hide them.
if(!(window.__lod>=2)){for(const ship of ships)drawShipSprite(ship,time);for(const v of vehicles)drawVehicleSprite(v,time);for(const p of planes)drawPlaneSprite(p,time)}
tr.forEach(wbTracer);cx.globalAlpha=1;
drawPow();fx.forEach(f=>{if(f.t==='b'){wbBoom(f)}else if(f.t==='work'){const a=f.l/15,phase=(15-f.l);if(f.kind==='wood'){cx.fillStyle='#7e5635';cx.fillRect(f.x-.24,a*.12+f.y-.2,.12,.12);cx.fillStyle='#8fc95c';cx.fillRect(f.x+.12,f.y-.3-a*.12,.13,.11);cx.fillStyle='#b9d978';cx.fillRect(f.x-.03,f.y-.42+a*.1,.08,.08)}else if(MINER_JOBS.includes(f.kind)){cx.fillStyle=ORE_FX[f.kind]||(f.kind==='gold'?'#ffe17a':'#d8e4df');cx.fillRect(f.x-.24-(phase%3)*.06,f.y-.1,.11,.11);cx.fillRect(f.x+.14+(phase%2)*.05,f.y-.3,.1,.1);cx.fillStyle='#efb65d';cx.fillRect(f.x+.01,f.y-.2,.07,.07)}else if(f.kind==='farm'){cx.fillStyle='#e4cf63';cx.fillRect(f.x-.22,f.y-.15,.09,.09);cx.fillRect(f.x+.12,f.y-.25,.1,.09);cx.fillStyle='#86b84b';cx.fillRect(f.x-.04,f.y-.34,.08,.17)}else{cx.fillStyle='#9ecb5b';cx.fillRect(f.x-.25,f.y-.12,.12,.08);cx.fillRect(f.x+.16,f.y-.23,.11,.08);cx.fillStyle='#e7cf83';cx.fillRect(f.x-.04,f.y-.31,.1,.16)}}else{cx.fillStyle='rgba(255,255,255,.8)';cx.beginPath();cx.arc(f.x,f.y,.3,0,7);cx.fill()}});
// Bombs visibly descend from high altitude before their impact effects resolve.
for(const b of bombs){const x=b.x+(b.tx-b.x)*b.t,y=b.y+(b.ty-b.y)*b.t;cx.fillStyle='rgba(18,23,24,.4)';cx.fillRect(x-.13,y+.16,.28,.08);cx.fillStyle='#262b27';cx.fillRect(x-.07,y-.12,.14,.28);cx.fillStyle='#f0b94b';cx.fillRect(x-.03,y+.08,.07,.08);cx.strokeStyle='rgba(241,228,177,.7)';cx.lineWidth=.06;cx.beginPath();cx.moveTo(x-.04,y-.5);cx.lineTo(x-.04,y-.17);cx.stroke();}
if(tool!='pan'&&tool!='rally'){const br=+$('br').value;cx.strokeStyle='rgba(255,239,163,.92)';cx.lineWidth=1/z;cx.setLineDash([.4,.25]);cx.beginPath();cx.arc(wrapXf(mw.x),mw.y,br,0,Math.PI*2);cx.stroke();cx.setLineDash([]);cx.fillStyle='rgba(255,232,142,.14)';cx.beginPath();cx.arc(wrapXf(mw.x),mw.y,br,0,Math.PI*2);cx.fill()}
cx.restore()}cam.x=_c0;if(!(window.__lod>=2))drawLabels(); /* v90: no labels baked into the globe texture */if((++drawFrame%8)===0){const hud='DAY '+day+'  ◆  POP '+P.length+'  ◆  NATIONS '+N.filter(Boolean).length;if(hud!==lastHudText){$('dy').textContent=hud;lastHudText=hud}}}
// ===================== MOD 1: Genes, Monolith, Eras, Shapers, Trait Editor =====================
TRAITS.miracle={n:'Miracle Born',ic:'',cat:'Spirit',born:1,w:1,m:{hp:1.4,life:1.3,work:1.1,learn:1.3},d:'Born of a miracle: +40% health, +30% lifespan, +10% work'};
TRAITS.weightless={n:'Weightless',ic:'',cat:'Divine',born:0,w:0,m:{spd:1.4,dmg:.85,hp:.9},d:'+40% speed, -15% damage, -10% health'};
BORN_TRAITS.push('miracle');
TOOLS.push(['monolith','','Monolith: pulses mutations, awakens new life'],['earthquake','','Earthquake: splits the land'],['vortex','','Vortex: scrambles terrain and biomes'],['sponge','','Sponge: erases ruins and scorch marks']);
Object.assign(TOOL_NAME,{monolith:TOOLS[TOOLS.length-4][2],earthquake:TOOLS[TOOLS.length-3][2],vortex:TOOLS[TOOLS.length-2][2],sponge:TOOLS[TOOLS.length-1][2]});
Object.assign(TOOL_ART,{
monolith:'<rect x="8" y="2" width="8" height="19" fill="#1c1f27"/><rect x="10" y="4" width="2" height="15" fill="#7cf0d4"/><rect x="6" y="21" width="12" height="2" fill="#555"/>',
earthquake:'<rect x="3" y="13" width="18" height="7" fill="#8a6a3a"/><rect x="3" y="11" width="7" height="2" fill="#6f9c3a"/><rect x="14" y="11" width="7" height="2" fill="#6f9c3a"/><path d="M11 6l-2 6 3 2-2 6" stroke="#20120a" stroke-width="2" fill="none"/>',
vortex:'<rect x="4" y="4" width="16" height="16" fill="#3a5fb0"/><rect x="7" y="7" width="10" height="10" fill="#7a5ad0"/><rect x="10" y="10" width="4" height="4" fill="#e8e0ff"/>',
sponge:'<rect x="4" y="8" width="16" height="10" fill="#e8c43a"/><rect x="7" y="11" width="3" height="3" fill="#b8922a"/><rect x="13" y="13" width="3" height="3" fill="#b8922a"/>'});
TABS.find(t=>t[0]==='powers')[3].push(['monolith','earthquake','vortex','sponge']);

// ---- Genetics: genotype (DNA string) + phenotype (visible trait) per subspecies ----
const SUBS={Common:{geno:'AAAAAA',trait:null,parent:null}};let geneLaw='normal';
const MX_SYL=['ka','vo','lin','dra','mer','sy','thu','bel','or','nax','ele','fyr','gor','ia','zel'],MX_PHENO=['strong','tough','swift','clever','longlived','fertile','brave','lucky','venomous','weightless','miracle'];
function mxName(){let s='';for(let i=0,k=2+(R()*2|0);i<k;i++)s+=MX_SYL[R()*MX_SYL.length|0];s=s[0].toUpperCase()+s.slice(1);return SUBS[s]?s+'-'+(R()*9|0):s}
function mxGeno(g){const a=g.split('');a[R()*a.length|0]='ACGT'[R()*4|0];return a.join('')}
function mxApply(p,id,force){const t=TRAITS[id];if(!t)return false;p.traits=p.traits||[];if(p.traits.includes(id))return false;
 if(force){for(const [a,b] of TRAIT_CONFLICT){const o=id===a?b:id===b?a:null;if(o&&p.traits.includes(o)){if((p.locked||[]).includes(o))return false;mxRemove(p,o,true)}}}else if(!traitFits(p,id))return false;
 p.traits.push(id);recalcTraits(p);if(t.m.life&&p.lifeExpectancy)p.lifeExpectancy=Math.round(p.lifeExpectancy*t.m.life);if(p.s&&t.m.hp){p.mh*=t.m.hp;p.hp=Math.min(p.mh,p.hp*t.m.hp)}return true}
function mxRemove(p,id,ign){if(!hasTr(p,id)||(!ign&&(p.locked||[]).includes(id)))return false;const t=TRAITS[id];p.traits=p.traits.filter(x=>x!==id);recalcTraits(p);
 if(t&&t.m.life&&p.lifeExpectancy)p.lifeExpectancy=Math.max(1,Math.round(p.lifeExpectancy/t.m.life));if(t&&p.s&&t.m.hp){p.mh/=t.m.hp;p.hp=Math.min(p.hp,p.mh)}return true}
function mxMutate(c,src){const base=SUBS[src]||SUBS.Common,name=mxName(),trait=MX_PHENO[R()*MX_PHENO.length|0];
 SUBS[name]={geno:mxGeno(base.geno),trait,parent:src,day};c.sub=name;mxApply(c,trait);fx.push({x:c.x,y:c.y,l:10,t:'s'});log('A new subspecies emerges: '+name+' ('+TRAITS[trait].ic+' '+TRAITS[trait].n+').');return name}
function mxRate(){return .02*(geneLaw==='spaghetti'?5:1)*.7}
function mxGenes(c,mo,fa){const ms=mo.sub||'Common',fs=fa.sub||'Common';let s=R()<.5?ms:fs;c.traits=c.traits||[];
 if(geneLaw==='spaghetti'){for(const sp of[ms,fs]){const S=SUBS[sp];if(S&&S.trait&&R()<.5)mxApply(c,S.trait)}
  if(R()<.12&&SUBS[s]&&SUBS[s].parent){const S=SUBS[s];mxRemove(c,S.trait,true);s=S.parent}}
 else{const S=SUBS[s];if(S&&S.trait&&R()<.92)mxApply(c,S.trait)}
 c.sub=s;if(R()<mxRate())mxMutate(c,s);recalcTraits(c)}
const _inh=inheritTraits;inheritTraits=function(c,mo,fa){_inh(c,mo,fa);mxGenes(c,mo,fa)};
const _pd=pwDrop;pwDrop=function(p,id){if(p.locked&&p.locked.includes(id))return;_pd(p,id)};

// ---- World-age cycle removed ----
// Gene mutation, monoliths, and other world systems continue without rotating global ages.
let mxShake=0,MONO=[];
function mxTick(){
 for(const m of MONO){m.t++;
  if(m.t%40===0){let ps=null;for(const p of P){if(p.hp<=0||hyW(dX(p.x,m.x),p.y-m.y)>14||R()>.15)continue;if(!ps)ps=mxMutate(p,p.sub||'Common');else{p.sub=ps;mxApply(p,SUBS[ps].trait)}}}
  if(m.t%160===0&&R()<.4){const S=mxName();SUBS[S]={geno:mxGeno('AAAAAA'),trait:'miracle',parent:'Common',day};let k=0;
   for(let i=0;i<3&&P.length<GLOBAL_POPULATION_LIMIT;i++){const x=m.x+(R()-.5)*5,y=m.y+(R()-.5)*5;if(!walk(x,y))continue;const q=mkP(x,y,0);q.sub=S;P.push(q);if(!q.traits)rollBornTraits(q);mxApply(q,'miracle');k++}
   if(k)log('The Monolith awakens '+k+' sentient beings: the '+S+'.')}}}
const _tick=tick;tick=function(){_tick();mxTick()};
const _dp=drawPow;drawPow=function(){_dp();for(const m of MONO){const ph=(m.t%40)/40;cx.fillStyle='#14161c';cx.fillRect(m.x-.35,m.y-1.6,.7,1.7);cx.fillStyle=ph<.5?'#7cf0d4':'#3a8f7c';cx.fillRect(m.x-.12,m.y-1.2,.24,.8);
 if(ph<.5){cx.strokeStyle='rgba(124,240,212,'+(.6*(1-ph*2))+')';cx.lineWidth=.1;cx.beginPath();cx.arc(m.x,m.y-.5,ph*2*14,0,7);cx.stroke()}}};
const _draw=draw;draw=function(t){if(mxShake>0){const dx=(R()-.5)*mxShake*.05,dy=(R()-.5)*mxShake*.05;cam.x+=dx;cam.y+=dy;mxShake--;_draw(t);cam.x-=dx;cam.y-=dy}else _draw(t)};
const _gen=gen;gen=function(){MONO=[];for(const k of Object.keys(SUBS))if(k!=='Common')delete SUBS[k];return _gen.apply(this,arguments)};

// ---- Powers: Monolith, Earthquake, Vortex, Sponge ----
POW.monolith=(x,y,b,f)=>{if(!f)return;if(!walk(x,y)){log('Monoliths need dry land.');return}if(MONO.length>=4){log('Only four Monoliths can stand at once.');return}MONO.push({x,y,t:0});log('A Monolith rises, pulsing with strange signals.')};
POW.earthquake=(x,y,b,f)=>{if(!f)return;let X=x,Y=y,a=R()*6.28;const len=10+b*4;
 for(let i=0;i<len;i++){a+=(R()-.5)*.7;X+=Math.cos(a);Y+=Math.sin(a);if(Y<1||Y>=H-1)break;crater(X,Y,1.1+R()*.5)}
 for(const p of P)if(hyW(dX(p.x,x),p.y-y)<len&&R()<.3)p.hp-=6+R()*10;for(const h of Hs)if(hyW(dX(h.x,x),h.y-y)<len&&R()<.5)h.hp-=60;
 mxShake=24;oilDirty=true;log('An earthquake splits the land!')};
POW.vortex=(x,y,b)=>{const r=b+2,idx=[];for(let j=Math.max(1,Math.floor(y-r));j<=Math.min(H-2,y+r);j++)for(let iu=Math.floor(x-r);iu<=x+r;iu++){const i=wrapXf(iu);const k=j*W+i;if((i+.5-x)**2+(j+.5-y)**2<=r*r&&(ter[k]===2||ter[k]===3))idx.push(k)}
 if(idx.length<2)return;for(const k of idx){if(R()<.5)continue;const o=idx[R()*idx.length|0],t=ter[k],bi=biome[k];ter[k]=ter[o];biome[k]=biome[o];ter[o]=t;biome[o]=bi}
 for(const k of idx)dt(k%W,(k/W)|0);if(R()<.3)fx.push({x,y,l:8,t:'s'})};
POW.sponge=(x,y,b)=>{const r=b+1.5;let n=0;for(const h of Hs)if(h.ruin&&hyW(dX(h.x,x),h.y-y)<r){h.hp=0;n++}if(n)ruinDirty=true;
 for(let j=Math.max(0,Math.floor(y-r));j<=Math.min(H-1,y+r);j++)for(let iu=Math.floor(x-r);iu<=x+r;iu++){const i=wrapXf(iu);const k=j*W+i;if((i+.5-x)**2+(j+.5-y)**2>r*r||ter[k]!==6)continue;ter[k]=3;bedSet.delete(k);biome[k]=0;landCompDay=-9999;dt(i,j)}};

// ---- Trait / Gene Editor inside the person inspector ----
let mxClip=null;
const mxEd=document.createElement('div');mxEd.id='ted';
mxEd.innerHTML='<h3> Gene &amp; Trait Editor</h3><div class="pr"><span>Subspecies</span><span id="tedSub"></span></div><div class="pr"><span>Locked</span><span id="tedLock"></span></div><div class="row2"><select id="tedSel" style="flex:1;min-width:0">'+Object.keys(TRAITS).map(k=>'<option value="'+k+'">'+TRAITS[k].ic+' '+TRAITS[k].n+'</option>').join('')+'</select><button data-ted="add">Inject</button></div><div class="row2"><button data-ted="del">Delete</button><button data-ted="lock">Lock / unlock</button></div><div class="row2"><button data-ted="copy">Copy traits</button><button data-ted="paste">Paste</button><button data-ted="lineage">To lineage</button></div>';
function mxEdRefresh(){const p=selP;if(!p)return;const S=SUBS[p.sub||'Common']||SUBS.Common;$('tedSub').textContent=(p.sub||'Common')+' · '+S.geno+(S.trait?' · '+TRAITS[S.trait].ic:'');$('tedLock').textContent=(p.locked||[]).map(i=>TRAITS[i]?TRAITS[i].ic:'').join(' ')||'none'}
const _rpm=renderPerson;renderPerson=function(force){if(mxEd.parentNode)mxEd.remove();_rpm(force);if(selP&&P.includes(selP)&&selP.hp>0){$('pi').appendChild(mxEd);mxEdRefresh()}};
mxEd.addEventListener('click',e=>{const b=e.target.closest('[data-ted]');if(!b||!selP)return;const p=selP,id=$('tedSel').value,a=b.dataset.ted;
 if(a==='add'){if(!mxApply(p,id,true))log('That trait cannot be injected (locked conflict or already present).');else log((p.name||'Unit')+' was given '+TRAITS[id].n+'.')}
 else if(a==='del'){if(!mxRemove(p,id))log('Cannot delete: trait missing or locked.')}
 else if(a==='lock'){p.locked=p.locked||[];if(p.locked.includes(id))p.locked=p.locked.filter(x=>x!==id);else if(hasTr(p,id))p.locked.push(id);else log('Inject the trait first, then lock it.')}
 else if(a==='copy'){mxClip=(p.traits||[]).slice();log('Copied '+mxClip.length+' traits.')}
 else if(a==='paste'){if(mxClip)for(const t of mxClip)mxApply(p,t,true)}
 else if(a==='lineage'){const sn=p.sub||'Common';let n=0;if(sn!=='Common')SUBS[sn].trait=id;for(const q of P)if(q.hp>0&&(q.sub||'Common')===sn&&mxApply(q,id,true))n++;log('Trait '+TRAITS[id].n+' spread to '+n+' of the '+sn+' lineage.')}
 lastPiHtml='';renderPerson(true)});
$('more').insertAdjacentHTML('beforeend','<label>Gene law <select id="geneLaw"><option value="normal">Normal</option><option value="spaghetti">Gene Spaghetti (mutant box)</option></select></label><button id="subList"> Subspecies</button>');
$('geneLaw').onchange=e=>{geneLaw=e.target.value;log(geneLaw==='spaghetti'?'Gene Spaghetti: mutations, blending and regression run wild.':'Genes return to normal inheritance.')};
$('subList').onclick=()=>{const c={};for(const p of P)if(p.hp>0)c[p.sub||'Common']=(c[p.sub||'Common']||0)+1;const l=Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k,v])=>k+' '+v);log('Subspecies: '+l.join(', '))};

// ===================== MOD 2: Shovel, Thought Bubbles, Inspector extras, God Possession =====================
TOOLS.push(['shovelup','','Shovel up: raise the land (water > sand > dirt > mountain)'],['shoveldown','','Shovel down: lower the land (mountain > dirt > sand > sea)']);
TOOL_NAME.shovelup=TOOLS[TOOLS.length-2][2];TOOL_NAME.shoveldown=TOOLS[TOOLS.length-1][2];
TOOL_ART.shovelup='<rect x="3" y="15" width="18" height="6" fill="#8a6a3a"/><rect x="8" y="9" width="8" height="6" fill="#a8844a"/><rect x="10" y="4" width="4" height="5" fill="#c9a35a"/><rect x="11" y="1" width="2" height="3" fill="#fff"/>';
TOOL_ART.shoveldown='<rect x="3" y="3" width="18" height="6" fill="#8a6a3a"/><rect x="8" y="9" width="8" height="6" fill="#2a2f3a"/><rect x="10" y="15" width="4" height="5" fill="#1a1e28"/><rect x="11" y="20" width="2" height="3" fill="#4a7fcf"/>';
TABS[0][3].push(['shovelup','shoveldown']);
function mxShovel(x,y,b,up){const r=b+.5;let mt=false;landCompDay=-9999;
 for(let j=Math.max(0,Math.floor(y-r));j<=Math.min(H-1,y+r);j++)for(let iu=Math.floor(x-r);iu<=x+r;iu++){const i=wrapXf(iu);const k=j*W+i;if((i+.5-x)**2+(j+.5-y)**2>r*r||R()<.7)continue;const t=ter[k];
  const n=up?(t<2?2:t===2?3:t===3?5:t):(t===5?3:t===3?2:t===2?0:t);if(n===t||t===6||t===4)continue;
  ter[k]=n;siteQty[k]=n===5?12+(R()*13|0):0;siteMaxQty[k]=siteQty[k];biome[k]=0;if(n===5){topography[k]=Math.max(topography[k],.82+R()*.16);mt=true}else if(t===5){topography[k]=0;mt=true}
  if(n<2||n===5)clearTreesTile(i,j);if(n<2){resources[k]=0;resourceQty[k]=0;treeVariant[k]=0;resourceOffsetX[k]=0;resourceOffsetY[k]=0}dt(i,j)}
 if(mt){buildMountainPeaks();mountainLayerDirty=true;renderMountainLayer()}workNodesDay=-999;oilDirty=true}
POW.shovelup=(x,y,b)=>mxShovel(x,y,b,true);POW.shoveldown=(x,y,b)=>mxShovel(x,y,b,false);

// ---- Thoughts ----
function mxThought(p){if(p.say&&day<p.sayUntil)return p.say;if(p===mxPoss)return'';if(p.hp<p.mh*.3)return'Ouch...';if(hasTr(p,'madness'))return'Hehehe...';if(hasTr(p,'zombie'))return'Brains...';
 if(p.s)return p.tg?'Charge!':'On guard';if((p.ageDays||0)<ADULT_AGE_DAYS)return'Play!';if(p.job&&JOB_LABEL[p.job])return JOB_LABEL[p.job]+'...';return mxHappy(p)>70?'Lovely day':'...'}
function mxHappy(p){let h=50;h+=Hs.some(q=>q.id===p.homeId)?15:-10;h+=(p.hp/Math.max(1,p.mh))*20-10;if(p.job)h+=5;
 if(hasTr(p,'blessed'))h+=15;if(hasTr(p,'miracle'))h+=10;if(hasTr(p,'cursed'))h-=20;if(hasTr(p,'madness'))h-=25;if(hasTr(p,'infected'))h-=15;
 return Math.max(0,Math.min(100,Math.round(h)))}
const mxBR=[]; // v86 cleanup: speech bubbles never overlap; they stack upward or are skipped
function mxBubble(p,txt){cx.font='.5px "Press Start 2P",monospace';const w=cx.measureText(txt).width+.5,X=p.x-w/2;let Y=p.y-1.7,sh=0;
 for(;;){const Yc=Y;if(!mxBR.some(r=>X<r.x+r.w+.1&&X+w>r.x-.1&&Yc<r.y+.95&&Yc+.85>r.y-.1))break;if(++sh>2)return;Y-=.95}
 mxBR.push({x:X,y:Y,w});cx.fillStyle='rgba(255,255,255,.92)';cx.fillRect(X,Y,w,.85);if(!sh){cx.fillStyle='#fff';cx.fillRect(p.x-.1,Y+.85,.2,.2)}cx.fillStyle='#222';cx.textBaseline='middle';cx.fillText(txt,X+.25,Y+.45)}
const _dp2=drawPow;drawPow=function(){_dp2();mxBR.length=0;if(selP&&selP.hp>0)mxBubble(selP,mxThought(selP));
 if(mxPoss&&mxPoss.hp>0&&selP!==mxPoss)mxBubble(mxPoss,'');
 if(z>=9){let n=0;const x0=cam.x-2,y0=cam.y-2,x1=cam.x+cv.width/z+2,y1=cam.y+cv.height/z+2;for(const p of P){if(n>=5)break;if(p===selP||p.hp<=0||p.x<x0||p.x>x1||p.y<y0||p.y>y1)continue;if(((p.id||0)+Math.floor(day/50))%7!==0)continue;mxBubble(p,mxThought(p));n++}}};

// ---- Inspector extras (happiness, destination) ----
const mxInfo=document.createElement('div');mxInfo.id='tinfo';
function mxInfoRefresh(){const p=selP;if(!p)return;const t=p.jobTarget,d=mxPoss===p?'Under your control':t?'('+(t.x|0)+', '+(t.y|0)+') '+Math.round(hyW(dX(t.x,p.x),t.y-p.y))+' tiles':p.tx!==undefined&&p.isMoving?'('+(p.tx|0)+', '+(p.ty|0)+')':'None';const hp=mxHappy(p);
 mxInfo.innerHTML='<h3>Mind</h3><div class="pr"><span>Thinking</span><span>'+piEsc(mxThought(p))+'</span></div><div class="pr"><span>Happiness</span><span>'+hp+'%</span></div><div class="bar2"><div style="width:'+hp+'%;background:'+(hp>60?'#85bd57':hp>35?'#e0b340':'#d85d45')+'"></div></div><div class="pr"><span>Destination</span><span>'+d+'</span></div><div class="pr"><span>Equipment</span><span>'+(p.s?(p.unitType||'Soldier')+' kit':'None')+'</span></div>'}
const _rpm2=renderPerson;renderPerson=function(force){if(mxInfo.parentNode)mxInfo.remove();_rpm2(force);if(selP&&P.includes(selP)&&selP.hp>0){$('pi').insertBefore(mxInfo,mxEd);mxInfoRefresh();mxPossBtn()}};

// ---- God Possession Mode ----
let mxPoss=null;const mxKeys={};
function mxPossBtn(){const b=mxEd.querySelector('#possBtn');if(b)b.textContent=mxPoss===selP?'Release control':'Possess (WASD)'}
mxEd.insertAdjacentHTML('beforeend','<div class="row2"><button id="possBtn">Possess (WASD)</button></div>');
mxEd.querySelector('#possBtn').onclick=()=>{if(!selP)return;if(mxPoss===selP){mxPoss=null;log('You release control.')}else{mxPoss=selP;followP=true;lastPiHtml='';log('Possessing '+(selP.name||'a unit')+': WASD move, F punch, E talk, Esc release.')}renderPerson(true)};
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||''))return;const k=e.key.toLowerCase();
 if(mxPoss&&'wasd'.includes(k)&&k.length===1||mxPoss&&k.startsWith('arrow')){mxKeys[k]=1;e.preventDefault()}
 if(!mxPoss)return;if(k==='escape'){mxPoss=null;log('You release control.')}
 if(k==='e'){const p=mxPoss;p.say=['Hello!','Nice day!','Greetings!'][R()*3|0];p.sayUntil=day+40;for(const q of P)if(q!==p&&q.hp>0&&hyW(dX(q.x,p.x),q.y-p.y)<3){q.say='Hi!';q.sayUntil=day+40}}});
addEventListener('keyup',e=>{delete mxKeys[e.key.toLowerCase()]});
const _stepP=stepP;stepP=function(p){if(p!==mxPoss)return _stepP(p);const x0=p.x,y0=p.y;_stepP(p);if(p.hp<=0){mxPoss=null;return}p.x=x0;p.y=y0;
 let dx=(mxKeys.d||mxKeys.arrowright?1:0)-(mxKeys.a||mxKeys.arrowleft?1:0),dy=(mxKeys.s||mxKeys.arrowdown?1:0)-(mxKeys.w||mxKeys.arrowup?1:0);
 if(dx||dy){const l=hyW(dx,dy),sp=.16*traitMul(p,'spd');dx=dx/l*sp;dy=dy/l*sp;if(walk(p.x+dx,p.y))p.x=wrapXf(p.x+dx);if(walk(p.x,p.y+dy))p.y+=dy;p.isMoving=true}};

// ===================== MOD 3: New biomes, Weather (rain + wind), Relationships & Kills =====================
BIO.push(
{id:10,name:'Birch',base:['#a9c78a','#a2c283','#b0cc92','#9bbd7c'],dk:'#7fa062',lt:'#d4e6bd',lt2:'#eaf3dc',acc:'#e8e8e0',dens:.6,regrow:1,trees:[[2,5],[1,2]]},
{id:11,name:'Maple',base:['#8a7a34','#847330','#907f3a','#7d6d2b'],dk:'#5e5220',lt:'#d8602a',lt2:'#e8a040',acc:'#b03a22',dens:.7,regrow:1,trees:[[13,4],[14,2],[3,1]]},
{id:12,name:'Rockland',base:['#8a8a88','#838381','#908f8d','#7c7c7a'],dk:'#5f5f5e',lt:'#b4b4b0',lt2:'#cfcfca',acc:'#4a4a4a',dens:.04,regrow:.1,trees:[[10,1],[9,1]]},
{id:13,name:'Celestial',base:['#b8d4f0','#b0cdec','#c0dbf5','#a8c6e6'],dk:'#86a8d0',lt:'#e8f4ff',lt2:'#ffffff',acc:'#f4e8a0',rare:'#ffe680',rare2:'#ffffff',dens:.35,regrow:.8,trees:[[9,3],[2,1]]},
{id:14,name:'Singularity Swamp',base:['#3a2f4e','#352b48','#403454','#30273f'],dk:'#221a30',lt:'#5a4a78',lt2:'#7a62a0',acc:'#8c3aa8',rare:'#c46aff',dens:.4,regrow:.5,trees:[[12,4],[10,3]]},
{id:15,name:'Paradox',base:['#4a8a8a','#8a4a8a','#8a8a4a','#4a4a8a'],dk:'#222233',lt:'#ffffff',lt2:'#ff80ff',acc:'#00ffff',rare:'#ffff00',rare2:'#ff00ff',dens:.3,regrow:.6,trees:[[11,2],[13,2],[9,2]]},
{id:16,name:'Clover',base:['#3fb04a','#3aa845','#45b850','#37a042'],dk:'#2a8035',lt:'#6fd878',lt2:'#9ff0a0',acc:'#ffffff',rare:'#ffffff',rare2:'#f090c0',dens:.1,regrow:.7,trees:[[2,3],[0,1]]});
{const nb=[['seed_birch',10,'Birch seed: pale woods, effect: none'],['seed_maple',11,'Maple seed: red-orange canopy'],['seed_rockland',12,'Rockland seed: barren grey stone ground'],['seed_celestial',13,'Celestial seed: heavenly ground that heals and blesses'],['seed_singularity',14,'Singularity Swamp seed: corrupted bog that infects and raises undead'],['seed_paradox',15,'Paradox seed: unstable ground that mutates those who stand on it'],['seed_clover',16,'Clover seed: lucky meadow that grants luck']];
 const ids=[];for(const [id,k,tip] of nb){const B=BIO[k];SEED_IDS[id]=k;ids.push(id);TOOLS.push([id,'',tip]);TOOL_NAME[id]=tip;
  TOOL_ART[id]='<path fill="#5e4026" d="M8 3h8v3H8z"/><path fill="#8d6a3f" d="M6 6h12l2 4v9l-2 3H6l-2-3v-9z"/><rect x="9" y="2" width="6" height="2" fill="#d2b274"/><rect x="7" y="10" width="10" height="8" fill="'+B.base[0]+'"/><rect x="7" y="10" width="10" height="2" fill="'+B.lt+'"/><rect x="9" y="13" width="2" height="2" fill="'+B.dk+'"/><rect x="13" y="15" width="2" height="2" fill="'+(B.rare||B.lt2||B.lt)+'"/><rect x="5" y="19" width="14" height="1" fill="#5e4026"/>'}
 TABS.find(t=>t[0]==='nature')[3].push(ids)}
function mxBiomeTick(){for(const p of P){if(p.hp<=0)continue;const b=biome[(p.y|0)*W+(p.x|0)];if(b<13)continue;
 if(b===13){p.hp=Math.min(p.mh,p.hp+2);if(R()<.01)grantTrait(p,'blessed')}
 else if(b===14){if(R()<.05)pwInfect(p);if(R()<.008)pwZombie(p)}
 else if(b===15){if(R()<.08)mxMutate(p,p.sub||'Common')}
 else if(b===16){if(R()<.03)grantTrait(p,'lucky')}}}

// ---- Weather ----
TOOLS.push(['rain','','Rain: waters bare dirt into meadow and heals people']);TOOL_NAME.rain=TOOLS[TOOLS.length-1][2];
TOOL_ART.rain='<rect x="4" y="5" width="16" height="6" fill="#8e9bb0"/><rect x="7" y="3" width="10" height="3" fill="#aab6c8"/><rect x="7" y="13" width="2" height="4" fill="#5aa0ff"/><rect x="12" y="15" width="2" height="4" fill="#5aa0ff"/><rect x="16" y="13" width="2" height="4" fill="#5aa0ff"/>';
TABS.find(t=>t[0]==='nature')[3].push(['rain']);
let mxWx={rain:false,wind:0,dir:0},mxRainSpots=[];const MX_DIRS=[[1,0,'→'],[0,1,'↓'],[-1,0,'←'],[0,-1,'↑']];
POW.rain=(x,y,b)=>{mxRainSpots.push({x,y,r:b+1.5,l:20});if(R()<.25)seedBiome(x+(R()-.5)*b*2,y+(R()-.5)*b*2,1.1,1);pwNear(x,y,b+1.5,p=>{p.hp=Math.min(p.mh,p.hp+.2)})};
$('more').insertAdjacentHTML('beforeend','<label>Weather <select id="wxSel"><option value="0">Clear</option><option value="1">Rain</option></select></label><label>Wind <select id="windSel"><option value="0">Calm</option><option value="1">Breeze</option><option value="2">Gale</option></select></label><button id="windDir">Wind →</button>');
$('wxSel').onchange=e=>{mxWx.rain=e.target.value==='1';log(mxWx.rain?'Rain begins to fall.':'The skies clear.')};
$('windSel').onchange=e=>{mxWx.wind=+e.target.value;log(['The wind dies down.','A breeze picks up.','A gale howls across the land.'][mxWx.wind])};
$('windDir').onclick=()=>{mxWx.dir=(mxWx.dir+1)%4;$('windDir').textContent='Wind '+MX_DIRS[mxWx.dir][2]};
function mxWeatherTick(){
 if(mxWx.rain&&day%20===0){for(let i=0;i<10;i++){const x=1+R()*(W-2)|0,y=1+R()*(H-2)|0,k=y*W+x;if(ter[k]===3&&biome[k]===0){seedBiome(x+.5,y+.5,1.2,1);break}}for(const p of P)if(p.hp>0)p.hp=Math.min(p.mh,p.hp+.2)}
 if(mxWx.wind&&day%(mxWx.wind===2?10:25)===0){const [dx,dy]=MX_DIRS[mxWx.dir];for(let i=0;i<40;i++){const x=1+R()*(W-2)|0,y=1+R()*(H-2)|0,k=y*W+x,b=biome[k];if(ter[k]!==3||b===0)continue;const tx=x+dx,ty=y+dy;if(ty<1||ty>=H-1)continue;const t=ty*W+tx;if(ter[t]!==3||biome[t]!==0)continue;
  biome[t]=b;const px=tx+.1+R()*.8,py=ty+.1+R()*.8;if(R()<BIO[b].dens*.5&&treeRoom(px,py,.85)&&!nearBuilding(px,py,1)&&!roadAt(tx,ty))addTree(px,py,{s:.85+R()*.3,v:pickBiomeVariant(BIO[b])});dt(tx,ty);break}}}
const _tick3=tick;tick=function(){_tick3();mxWeatherTick();if(day%40===0)mxBiomeTick()};
const _dp3=drawPow;drawPow=function(){_dp3();const t=performance.now(),vw=cv.width/z,vh=cv.height/z,[dx,dy]=MX_DIRS[mxWx.dir],sl=mxWx.wind?(mxWx.wind*.25):0;
 if(false&&mxWx.rain){cx.strokeStyle='rgba(170,200,255,.55)';cx.lineWidth=1/z;cx.beginPath();for(let i=0;i<150;i++){const px=cam.x+((i*53.17+t*.004*dx*mxWx.wind*20)%vw+vw)%vw,py=cam.y+((i*97.3+t*.03)%vh);cx.moveTo(px,py);cx.lineTo(px+dx*sl*2,py+.9)}cx.stroke()}
 if(mxWx.wind&&!mxWx.rain){cx.strokeStyle='rgba(255,255,255,.28)';cx.lineWidth=1/z;cx.beginPath();for(let i=0;i<40*mxWx.wind;i++){const u=(i*61.3+t*.01*mxWx.wind)%1000/1000,px=cam.x+((i*37.7+u*vw*dx*mxWx.wind+vw*10)%vw),py=cam.y+((i*71.9+u*vh*dy*mxWx.wind+vh*10)%vh);cx.moveTo(px,py);cx.lineTo(px+dx*1.6,py+dy*1.6)}cx.stroke()}
 mxRainSpots=mxRainSpots.filter(s=>--s.l>0);cx.strokeStyle='rgba(120,170,255,.7)';cx.lineWidth=1/z;cx.beginPath();for(const s of mxRainSpots)for(let i=0;i<6;i++){const a=R()*6.28,d=R()*s.r;const px=s.x+Math.cos(a)*d,py=s.y+Math.sin(a)*d;cx.moveTo(px,py-.6);cx.lineTo(px,py)}cx.stroke()};

// ---- Kills & relationships ----
const _fire=fire;fire=function(p,t){const r=_fire.apply(this,arguments);if(t&&p&&t.hp<=0&&!t._k&&t.x!==undefined&&t.ageDays!==undefined){t._k=1;p.kills=(p.kills||0)+1}return r};
const _mir=mxInfoRefresh;mxInfoRefresh=function(){_mir();const p=selP;if(!p)return;const kids=P.filter(q=>q.hp>0&&(q.motherId===p.id||q.fatherId===p.id)),sp=new Map();
 for(const q of P)if(q.hp>0&&(q.motherId===p.id||q.fatherId===p.id)){const o=q.motherId===p.id?q.fatherId:q.motherId;if(o)sp.set(o,(sp.get(o)||0)+1)}
 let spouse=null,bc=0;for(const [id,c] of sp)if(c>bc){const o=P.find(q=>q.id===id&&q.hp>0);if(o){spouse=o;bc=c}}
 const foe=p.tg&&p.tg.ageDays!==undefined?p.tg:null;
 mxInfo.innerHTML+='<h3>Relationships</h3><div class="pr"><span>Kills</span><span>'+(p.kills||0)+'</span></div><div class="pr"><span>Spouse</span><span>'+(spouse?piEsc(spouse.name||'Unnamed'):'None')+'</span></div><div class="pr"><span>Children</span><span>'+kids.length+(kids.length?' ('+kids.slice(0,3).map(k=>piEsc(k.name||'Unnamed')).join(', ')+(kids.length>3?'...':'')+')':'')+'</span></div><div class="pr"><span>Target enemy</span><span>'+(foe?piEsc(foe.name||'Enemy'):'None')+'</span></div>'};

// ===================== MOD 4: Races, Equipment, Loot Rain, Equipment Editor, path arrows =====================
const MX_RACE={human:{n:'Human',life:1,tr:[],pref:[],col:'#f0c99a'},elf:{n:'Elf',life:1.3,tr:['swift','clever'],pref:[2,10,1,16],col:'#9ae08a'},dwarf:{n:'Dwarf',life:1.15,tr:['tough','diligent'],pref:[12,4,3],col:'#d0a060'},orc:{n:'Orc',life:.85,tr:['strong','brave'],pref:[8,6,14,5],col:'#6fa850'}};
const mxHeadArt=(c,x)=>'<rect x="7" y="3" width="10" height="9" fill="'+c+'"/><rect x="9" y="6" width="2" height="2" fill="#111"/><rect x="13" y="6" width="2" height="2" fill="#111"/><rect x="6" y="12" width="12" height="9" fill="#5a4a3a"/>'+x;
TOOLS.push(['lootrain','','Loot Rain: drops weapons and armor on people']);
for(const t of TOOLS.slice(-1))TOOL_NAME[t[0]]=t[2];
TOOL_ART.elf=mxHeadArt('#9ae08a','<rect x="4" y="5" width="3" height="2" fill="#9ae08a"/><rect x="17" y="5" width="3" height="2" fill="#9ae08a"/>');
TOOL_ART.dwarf=mxHeadArt('#e8b890','<rect x="7" y="10" width="10" height="5" fill="#c0602a"/><rect x="6" y="2" width="12" height="3" fill="#777"/>');
TOOL_ART.orc=mxHeadArt('#6fa850','<rect x="8" y="10" width="2" height="3" fill="#fff"/><rect x="14" y="10" width="2" height="3" fill="#fff"/>');
TOOL_ART.lootrain='<rect x="4" y="3" width="16" height="5" fill="#8e9bb0"/><rect x="6" y="10" width="3" height="3" fill="#e8c43a"/><rect x="11" y="13" width="3" height="3" fill="#4aa0ff"/><rect x="15" y="10" width="3" height="3" fill="#d84a4a"/><rect x="9" y="18" width="3" height="3" fill="#e8c43a"/>';
TABS.find(t=>t[0]==='races')[3].push(['lootrain']);
function mxSetRace(p,r){p.race=r;const R0=MX_RACE[r];if(!p.traits)rollBornTraits(p);if(R0.life!==1&&p.lifeExpectancy)p.lifeExpectancy=Math.round(p.lifeExpectancy*R0.life);for(const t of R0.tr)mxApply(p,t,true)}
let mxLastSp=0;function mxSpawnRace(r,x,y,b,f){const now=performance.now();if(!f&&now-mxLastSp<110)return;mxLastSp=now;for(let k=0;k<1+(b>>1)&&P.length<GLOBAL_POPULATION_LIMIT;k++){const px=x+(R()-.5)*b,py=y+(R()-.5)*b;if(walk(px,py)){const p=mkP(px,py,0);if(!p.traits)rollBornTraits(p);mxSetRace(p,r);P.push(p)}}}
const _inh4=inheritTraits;inheritTraits=function(c,mo,fa){_inh4(c,mo,fa);c.race=R()<.5?(mo.race||'human'):(fa.race||'human');const R0=MX_RACE[c.race];if(R0&&c.race!=='human'){if(c.lifeExpectancy)c.lifeExpectancy=Math.round(c.lifeExpectancy*R0.life);for(const t of R0.tr)if(R()<.5)mxApply(c,t)}};
const _hp4=mxHappy;mxHappy=function(p){let h=_hp4(p);const R0=MX_RACE[p.race];if(R0&&R0.pref.length){const b=biome[(p.y|0)*W+(p.x|0)];h+=R0.pref.includes(b)?10:-3}return Math.max(0,Math.min(100,h))};

// ---- Equipment ----
const MX_W=[['Rusty Sword',10],['Iron Sword',25],['Steel Blade',45],['Mythril Axe',70],['Starforged Spear',100]],MX_A=[['Cloth Tunic',10],['Leather Armor',25],['Chainmail',50],['Plate Armor',90],['Dragon Mail',140]];
function mxItem(kind,tier){tier=Math.max(0,Math.min(4,tier));const d=(kind==='w'?MX_W:MX_A)[tier];return{n:d[0],tier,v:d[1],bonus:0,brand:null}}
function mxGive(p,kind,item){const slot=kind==='w'?'w':'a';p.eq=p.eq||{};const old=p.eq[slot];if(old)mxUnequip(p,slot);p.eq[slot]=item;if(slot==='a'){p.mh+=item.v+item.bonus;p.hp+=item.v+item.bonus}mxBrandApply(p,item)}
function mxUnequip(p,slot){const it=p.eq&&p.eq[slot];if(!it)return;if(slot==='a'){p.mh=Math.max(1,p.mh-it.v-it.bonus);p.hp=Math.min(p.hp,p.mh)}if(it.brand)mxRemove(p,it.brand==='eternal'?'immortal':'cursed',true);p.eq[slot]=null}
function mxBrandApply(p,it){if(it.brand==='eternal'){mxRemove(p,'cursed',true);mxApply(p,'immortal',true)}else if(it.brand==='cursed'){mxRemove(p,'blessed',true);mxRemove(p,'immortal',true);mxApply(p,'cursed',true)}}
const _tm4=traitMul;traitMul=function(p,k){let v=_tm4(p,k);if(k==='dmg'&&p.eq&&p.eq.w)v*=1+(p.eq.w.v+p.eq.w.bonus)/100;return v};
function mxLootRoll(){const r=R();return r<.5?0:r<.78?1:r<.92?2:r<.98?3:4}
POW.lootrain=(x,y,b)=>pwNear(x,y,b+1.5,p=>{if(R()>.2)return;const k=R()<.5?'w':'a',t=mxLootRoll(),cur=p.eq&&p.eq[k];if(cur&&cur.tier>=t)return;mxGive(p,k,mxItem(k,t));fx.push({x:p.x,y:p.y,l:8,t:'s'})});
const _fire4=fire;fire=function(p,t){const had=t&&t.hp>0&&t.eq;const r=_fire4.apply(this,arguments);if(had&&t.hp<=0&&p&&p.ageDays!==undefined)for(const k of['w','a']){const it=t.eq[k];if(it&&(!p.eq||!p.eq[k]||p.eq[k].tier<it.tier)){t.eq[k]=null;mxGive(p,k,it)}}return r};
const mxIt=it=>it?(it.brand==='eternal'?' ':it.brand==='cursed'?' ':'')+it.n+' +'+(it.v+it.bonus):'none';
const _mir4=mxInfoRefresh;mxInfoRefresh=function(){_mir4();const p=selP;if(!p)return;const R0=MX_RACE[p.race||'human'];
 mxInfo.innerHTML=mxInfo.innerHTML.replace('<h3>Mind</h3>','<h3>Mind</h3><div class="pr"><span>Race</span><span>'+R0.n+'</span></div>').replace(/(<span>Equipment<\/span><span>)[^<]*/,'$1'+(p.eq&&(p.eq.w||p.eq.a)?' '+mxIt(p.eq.w)+' ·  '+mxIt(p.eq.a):'None'))};
mxEd.insertAdjacentHTML('beforeend','<h3> Equipment Editor</h3><div class="row2"><button data-eq="w">Weapon+</button><button data-eq="a">Armor+</button><button data-eq="boost">Boost +5</button></div><div class="row2"><button data-eq="eternal">Brand Eternal</button><button data-eq="cursed">Brand Cursed</button><button data-eq="strip">Strip</button></div>');
mxEd.addEventListener('click',e=>{const b=e.target.closest('[data-eq]');if(!b||!selP)return;const p=selP,a=b.dataset.eq;p.eq=p.eq||{};
 if(a==='w'||a==='a'){const cur=p.eq[a];mxGive(p,a,cur?{...cur,tier:Math.min(4,cur.tier+1),n:(a==='w'?MX_W:MX_A)[Math.min(4,cur.tier+1)][0],v:(a==='w'?MX_W:MX_A)[Math.min(4,cur.tier+1)][1]}:mxItem(a,0))}
 else if(a==='boost'){const it=p.eq.w||p.eq.a;if(it){it.bonus+=5;if(it===p.eq.a){p.mh+=5;p.hp+=5}}}
 else if(a==='eternal'||a==='cursed'){const it=p.eq.w||p.eq.a;if(it){it.brand=a;mxBrandApply(p,it)}else log('Equip something first.')}
 else if(a==='strip'){mxUnequip(p,'w');mxUnequip(p,'a')}
 lastPiHtml='';renderPerson(true)});

// ---- Debug: path arrow + carrying icon ----
const _dp4=drawPow;drawPow=function(){_dp4();const p=selP;if(p&&p.hp>0){const t=p.jobTarget,tx=t?t.x:(p.isMoving&&p.tx!==undefined?p.tx:null),ty=t?t.y:p.ty;if(tx!==null&&tx!==undefined&&hyW(dX(tx,p.x),ty-p.y)>.8){const a=Math.atan2(ty-p.y,dX(tx,p.x));cx.strokeStyle='rgba(255,230,120,.85)';cx.lineWidth=1.5/z;cx.setLineDash([.3,.25]);cx.beginPath();cx.moveTo(p.x,p.y);cx.lineTo(tx,ty);cx.stroke();cx.setLineDash([]);cx.fillStyle='rgba(255,230,120,.95)';cx.beginPath();cx.moveTo(tx,ty);cx.lineTo(tx-Math.cos(a-.5)*.6,ty-Math.sin(a-.5)*.6);cx.lineTo(tx-Math.cos(a+.5)*.6,ty-Math.sin(a+.5)*.6);cx.fill()}}
 if(z>=8){const x0=cam.x-2,y0=cam.y-2,x1=cam.x+cv.width/z+2,y1=cam.y+cv.height/z+2;for(const q of P){if(!q.carry||q.x<x0||q.x>x1||q.y<y0||q.y>y1)continue;cx.fillStyle='#ffd24a';cx.beginPath();cx.arc(q.x+.45,q.y-.9,.22,0,7);cx.fill();cx.fillStyle='#a8741a';cx.fillRect(q.x+.4,q.y-.97,.1,.14)}}};

// ===================== MOD 5: Religion, Culture, Language editors, Books =====================
const MX_RITES={necro:['','Necromancy','Soldiers may gain Venomous (+30% damage)'],void:['','Void Protection','Members are immune to plague, madness and curses'],insight:['','Divine Insight','Members gain Clever/Wise and learn faster'],zeal:['','Zeal of Conquest','+15% damage for the whole nation']};
const MX_PHIL={expansion:['','Expansionism','Children more often'],isolation:['','Isolationism','Members slowly heal'],scholar:['','Scholarship','Learn 30% faster, more books'],warlike:['','Militarism','+10% damage']};
const MX_WORDS={none:['—','None',''],forge:['','Forge','+10% work'],sun:['','Sun','+15% farming'],storm:['','Storm','+10% damage'],aegis:['','Aegis','Members heal faster']};
function mxSoc(n){return n.soc||(n.soc={faith:null,mana:0,rites:{},phil:'expansion',harmony:50,writing:'scribble',verbal:50,word:'none',books:0})}
const mxMem=p=>{const n=N[p.n];return n&&n.soc?n.soc:null};
const _tm5=traitMul;traitMul=function(p,k){let v=_tm5(p,k);const s=mxMem(p);if(!s)return v;
 if(k==='dmg'){if(s.rites.zeal)v*=1.15;if(s.phil==='warlike')v*=1.1;if(s.word==='storm')v*=1.1}
 else if(k==='learn'){if(s.phil==='scholar')v*=1.3;v*=1+Math.min(.3,s.books*.02)+(s.rites.insight?.2:0)+(s.writing==='grammar'?.1:0)}
 else if(k==='cool'&&s.phil==='expansion')v*=.9;return v};
const _tw5=traitWork;traitWork=function(p,job){let v=_tw5(p,job);const s=mxMem(p);if(s){if(s.word==='forge')v*=1.1;if(s.word==='sun'&&job==='farm')v*=1.15}return v};
function mxSocTick(){if(day%20)return;for(const n of N){if(!n||!n.soc)continue;const s=n.soc,mem=n.civ||[];let alive=0,eligible=0,chosen=null,any=null;
 for(const p of mem){if(p.hp<=0)continue;alive++;any=p;if(hasTr(p,'clever')||hasTr(p,'wise')||p.ageDays>1500){eligible++;if(R()<1/eligible)chosen=p}
  if(s.rites.void){pwDrop(p,'infected');pwDrop(p,'madness');pwDrop(p,'cursed');pwDrop(p,'zombie')}
  if(s.rites.insight&&R()<.01)grantTrait(p,R()<.5?'clever':'wise');
  if(s.rites.necro&&p.s&&R()<.02)grantTrait(p,'venomous');
  if(s.phil==='isolation'||s.word==='aegis')p.hp=Math.min(p.mh,p.hp+(s.word==='aegis'?1:.5));
  if(s.faith&&R()<.03)fx.push({x:p.x,y:p.y,l:10,t:'s'})}
 if(s.faith){s.mana=Math.min(999,s.mana+Math.round(alive*.15*(1+(s.verbal-50)/200)))}
 s.harmony=Math.max(0,Math.min(100,s.harmony+(s.phil==='isolation'?1:0)+(s.writing==='grammar'?.5:0)-(alive>150?1:0)));
 if(s.faith&&alive&&R()<.5){const au=chosen||any;s.books++;if(au&&au.name)log(au.name+' authored "The Book of '+mxName()+'" in '+n.name+'.');
  if(s.phil==='scholar'&&R()<.5)s.books++}}}
const _tick5=tick;tick=function(){_tick5();mxSocTick()};
const _gen5=gen;gen=function(){for(const n of N)if(n)n.soc=null;return _gen5.apply(this,arguments)};
$('rp').insertAdjacentHTML('beforeend','<h3>Society (selected nation)</h3><div id="soc"><small>Select a nation to edit its faith, culture and language.</small></div>');
function mxSocUI(){const n=N[active],el=$('soc');if(!n){el.innerHTML='<small>Select a nation to edit its faith, culture and language.</small>';return}
 const s=mxSoc(n),sel=(id,o,cur)=>'<select id="'+id+'" style="width:100%">'+Object.entries(o).map(([k,v])=>'<option value="'+k+'"'+(k===cur?' selected':'')+'>'+v[0]+' '+v[1]+(v[2]?' - '+v[2]:'')+'</option>').join('')+'</select>';
 const key=n.id+'|'+s.faith+'|'+Object.keys(s.rites).filter(k=>s.rites[k]).join()+s.phil+s.writing+s.word;
 if(el.dataset.key!==key){el.dataset.key=key;
  el.innerHTML='<div class="pr"><span>Religion</span><span><input id="socFaith" maxlength="20" placeholder="Name a faith" value="'+piEsc(s.faith||'')+'" style="width:110px"></span></div>'
  +'<div>'+Object.entries(MX_RITES).map(([k,v])=>'<label style="display:block" title="'+v[2]+'"><input type="checkbox" data-rite="'+k+'"'+(s.rites[k]?' checked':'')+'> '+v[0]+' '+v[1]+'</label>').join('')+'</div>'
  +'<div class="pr"><span>Culture</span><span></span></div>'+sel('socPhil',MX_PHIL,s.phil)
  +'<div class="pr"><span>Language</span><span></span></div><select id="socWrit" style="width:100%"><option value="scribble"'+(s.writing==='scribble'?' selected':'')+'>Scribble (loose)</option><option value="grammar"'+(s.writing==='grammar'?' selected':'')+'>Strict grammar (+10% learning)</option></select>'
  +'<label style="display:block">Verbal transmission <input type="range" id="socVerb" min="0" max="100" value="'+s.verbal+'" style="width:90px"></label>'+sel('socWord',MX_WORDS,s.word)+'<div id="socStats"></div>'}
 $('socStats').innerHTML='<div class="pr"><span>Mana</span><span>'+s.mana+'</span></div><div class="pr"><span>Harmony</span><span>'+Math.round(s.harmony)+'%</span></div><div class="pr"><span>Books written</span><span>'+s.books+'</span></div>'}
$('soc').addEventListener('input',e=>{const n=N[active];if(!n)return;const s=mxSoc(n),t=e.target;
 if(t.id==='socFaith'){s.faith=cleanName(t.value,20)||null;if(s.faith&&e.type==='change')log(n.name+' follows '+s.faith+'.')}
 else if(t.dataset.rite){s.rites[t.dataset.rite]=t.checked;if(t.checked)log(n.name+' embraces '+MX_RITES[t.dataset.rite][1]+'.')}
 else if(t.id==='socPhil'){s.phil=t.value;log(n.name+' adopts '+MX_PHIL[t.value][1]+'.')}
 else if(t.id==='socWrit')s.writing=t.value;else if(t.id==='socVerb')s.verbal=+t.value;else if(t.id==='socWord'){s.word=t.value;if(t.value!=='none')log(n.name+' speaks the Power Word of '+MX_WORDS[t.value][1]+'.')}
 $('soc').dataset.key=n.id+'|'+s.faith+'|'+Object.keys(s.rites).filter(k=>s.rites[k]).join()+s.phil+s.writing+s.word});
setInterval(()=>{if(!$('rp').classList.contains('hidden')&&!(document.activeElement&&document.activeElement.id==='socFaith'))mxSocUI();else if(!$('rp').classList.contains('hidden')&&N[active])mxSocUI()},600);

// ===================== MOD 6: Fire & scorch, Infernal biome, Era effects, Conversion, Possession extras =====================
BIO.push({id:17,name:'Infernal',base:['#7a2a1c','#722618','#82301f','#6a2216'],dk:'#4a140c',lt:'#d8501c',lt2:'#ff9a30',acc:'#ffcf40',rare:'#ff6a20',rare2:'#ffd040',dens:.15,regrow:.2,trees:[[10,3],[13,1]]});
{const B=BIO[17],tip='Infernal seed: scorched hellish ground; its people are immune to fire and explosions';SEED_IDS.seed_infernal=17;TOOLS.push(['seed_infernal','',tip]);TOOL_NAME.seed_infernal=tip;
 TOOL_ART.seed_infernal='<path fill="#5e4026" d="M8 3h8v3H8z"/><path fill="#8d6a3f" d="M6 6h12l2 4v9l-2 3H6l-2-3v-9z"/><rect x="9" y="2" width="6" height="2" fill="#d2b274"/><rect x="7" y="10" width="10" height="8" fill="'+B.base[0]+'"/><rect x="7" y="10" width="10" height="2" fill="'+B.lt+'"/><rect x="9" y="13" width="2" height="2" fill="'+B.lt2+'"/><rect x="13" y="15" width="2" height="2" fill="'+B.rare+'"/><rect x="5" y="19" width="14" height="1" fill="#5e4026"/>';
 TABS.find(t=>t[0]==='nature')[3].push(['seed_infernal'])}
const mxInf=p=>biome[(p.y|0)*W+(p.x|0)]===17;
const _boom6=boom;boom=function(x,y,r){const keep=P.filter(p=>p.hp>0&&mxInf(p)&&hyW(dX(p.x,x),p.y-y)<r).map(p=>[p,p.hp]);_boom6(x,y,r);for(const [p,h] of keep)p.hp=h};
// ---- Fire ----
const MX_SCORCH=new Set();
TOOLS.push(['fire','','Fire: burns trees and people, leaves scorch marks (rain and Sponge clean up)']);TOOL_NAME.fire=TOOLS[TOOLS.length-1][2];
TOOL_ART.fire='<rect x="9" y="3" width="6" height="4" fill="#ffd040"/><rect x="7" y="7" width="10" height="6" fill="#ff8a20"/><rect x="5" y="13" width="14" height="7" fill="#d83a1c"/><rect x="10" y="9" width="4" height="6" fill="#ffe680"/>';
TABS.find(t=>t[0]==='powers')[3].push(['fire']);
POW.fire=(x,y,b)=>{pwNear(x,y,b+1,p=>{if(!mxInf(p)&&R()<.6)p.burn=60});
 if(R()<.5)clearTreesNear(x+(R()-.5)*b,y+(R()-.5)*b,Math.max(.8,b*.6));
 for(let j=Math.floor(y-b);j<=y+b;j++)for(let i=Math.floor(x-b);i<=x+b;i++){if(i<0||j<0||i>=W||j>=H||R()>.35||(i+.5-x)**2+(j+.5-y)**2>b*b+.5)continue;const k=j*W+i;if(ter[k]>=2&&ter[k]!==5&&MX_SCORCH.size<4000)MX_SCORCH.add(k)}};
const _rain6=POW.rain;POW.rain=(x,y,b)=>{_rain6(x,y,b);pwNear(x,y,b+1.5,p=>{p.burn=0});for(const k of[...MX_SCORCH]){const i=k%W,j=(k/W)|0;if((i+.5-x)**2+(j+.5-y)**2<b*b&&R()<.2)MX_SCORCH.delete(k)}};
const _sp6=POW.sponge;POW.sponge=(x,y,b)=>{_sp6(x,y,b);const r=b+1.5;for(const k of[...MX_SCORCH]){const i=k%W,j=(k/W)|0;if((i+.5-x)**2+(j+.5-y)**2<r*r)MX_SCORCH.delete(k)}};
function mxFireTick(){for(const p of P){if(!(p.burn>0)||p.hp<=0)continue;if(mxInf(p)){p.burn=0;continue}p.burn--;p.hp-=.5;if(R()<.2)for(const q of P)if(q!==p&&q.hp>0&&!(q.burn>0)&&Math.abs(dX(q.x,p.x))<1.2&&Math.abs(q.y-p.y)<1.2&&!mxInf(q)){q.burn=50;break}
  const k=(p.y|0)*W+(p.x|0);if(R()<.1&&ter[k]>=2&&ter[k]!==5&&MX_SCORCH.size<4000)MX_SCORCH.add(k)}
 if(mxWx.rain&&day%5===0)for(const p of P)p.burn=0}
const _dp6=drawPow;drawPow=function(){const x0=cam.x-1,y0=cam.y-1,x1=cam.x+cv.width/z+1,y1=cam.y+cv.height/z+1;cx.fillStyle='rgba(20,14,8,.45)';wbScorchDraw(x0,y0,x1,y1);
 _dp6();wbFxDraw(x0,y0,x1,y1)};
// ---- Faith conversion ----
function mxConvert(){if(day%40)return;const ns=N.filter(n=>n&&n.soc&&n.soc.faith);for(const a of ns)for(const m of N){if(!m||m===a||(m.soc&&m.soc.faith===a.soc.faith))continue;const ms=mxSoc(m);if(ms.faith&&a.soc.mana<ms.mana*1.5)continue;
  const A=P.filter(p=>p.n===a.id&&p.hp>0).slice(0,8),B=P.filter(p=>p.n===m.id&&p.hp>0).slice(0,8);if(!A.length||!B.length)continue;
  if(!A.some(p=>B.some(q=>hyW(dX(p.x,q.x),p.y-q.y)<10)))continue;if(R()<(ms.faith?.1:.3)){ms.faith=a.soc.faith;log(m.name+' converts to '+a.soc.faith+'.');for(const q of P)if(q.n===m.id&&q.hp>0)for(let i=0;i<2;i++)fx.push({x:q.x+(R()-.5),y:q.y-R(),l:12,t:'s'})}}}
const _tick6=tick;tick=function(){_tick6();mxFireTick();mxConvert();if(day%40===0)for(const p of P)if(p.hp>0&&mxInf(p)&&R()<.03)grantTrait(p,'venomous')};
const _gen6=gen;gen=function(){MX_SCORCH.clear();return _gen6.apply(this,arguments)};
// ---- Possession extras: J jump, K kick, Q item spell ----
let mxFace=[1,0],mxCd=0;
addEventListener('keydown',e=>{if(!mxPoss||/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||''))return;const k=e.key.toLowerCase(),p=mxPoss;
 const f={w:[0,-1],s:[0,1],a:[-1,0],d:[1,0],arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]}[k];if(f)mxFace=f;
 if(k==='j'){for(let d=3;d>=1;d--){const nx=p.x+mxFace[0]*d,ny=p.y+mxFace[1]*d;if(walk(nx,ny)){p.x=wrapXf(nx);p.y=ny;fx.push({x:nx,y:ny,l:6,t:'s'});p.say='Hup!';p.sayUntil=day+15;break}}}
 if(k==='k'){let b=null,bd=1.6;for(const q of P)if(q!==p&&q.hp>0){const d=hyW(dX(q.x,p.x),q.y-p.y);if(d<bd){bd=d;b=q}}if(b){b.hp-=4;const nx=b.x+mxFace[0]*3,ny=b.y+mxFace[1]*3;for(let d=3;d>=1;d--){const tx=b.x+mxFace[0]*d,ty=b.y+mxFace[1]*d;if(walk(tx,ty)){b.x=wrapXf(tx);b.y=ty;break}}fx.push({x:b.x,y:b.y,l:6,t:'s'});p.say='Take that!';p.sayUntil=day+20}}
 if(k==='q'){if(day<mxCd){log('Spell recharging...');return}mxCd=day+60;const w=p.eq&&p.eq.w,tx=p.x+mxFace[0]*4,ty=p.y+mxFace[1]*4;
  if(w&&w.brand==='cursed'){pwNear(tx,ty,3,q=>{if(q!==p)pwInfect(q)});p.say='Blight!'}
  else if(w){POW.fire(tx,ty,2);p.say='Fireball!'}
  else{pwNear(p.x,p.y,4,q=>{q.hp=Math.min(q.mh,q.hp+8);fx.push({x:q.x,y:q.y,l:8,t:'s'})});p.say='Mend!'}p.sayUntil=day+25}});

// ===================== MOD 7: Wildlife & animal subspecies, Civic structures, Clans, Rulers & schemes =====================
// ---- Wildlife ----
const ANI=[],ASUBS={},MX_SP={deer:{c:'#b58a55',pred:0,b:[1,2,10,11,16]},wolf:{c:'#8a8a92',pred:1,b:[3,4,12]},boar:{c:'#6a4a3a',pred:0,b:[2,5,8]},bear:{c:'#5a3f2e',pred:1,b:[2,3,11]}};
function mxAnimal(x,y,sp,sub){const a={x,y,sp,sub:sub||sp,hp:20,tx:x,ty:y};if(ASUBS[a.sub])a.hp*=ASUBS[a.sub].hp;ANI.push(a);return a}
function mxAnimalFor(b){const l=Object.keys(MX_SP).filter(k=>MX_SP[k].b.includes(b));return l.length?l[R()*l.length|0]:'deer'}
TOOLS.push(['animal','','Wildlife: releases animals that breed and mutate into subspecies']);TOOL_NAME.animal=TOOLS[TOOLS.length-1][2];
TOOL_ART.animal='<rect x="6" y="9" width="12" height="7" fill="#b58a55"/><rect x="16" y="6" width="4" height="4" fill="#b58a55"/><rect x="7" y="16" width="2" height="5" fill="#8a6a3a"/><rect x="15" y="16" width="2" height="5" fill="#8a6a3a"/><rect x="17" y="3" width="1" height="3" fill="#e8d8a0"/><rect x="19" y="3" width="1" height="3" fill="#e8d8a0"/>';
TABS.find(t=>t[0]==='nature')[3].push(['animal']);
POW.animal=(x,y,b,f)=>{if(!f)return;for(let i=0;i<1+(b>>1);i++){const px=x+(R()-.5)*b,py=y+(R()-.5)*b;if(walk(px,py)&&ANI.length<300)mxAnimal(px,py,mxAnimalFor(biome[(py|0)*W+(wrapXf(px)|0)]))}};
function mxAniTick(){
 if(day%100===0&&ANI.length<60){for(let i=0;i<8;i++){const x=1+R()*(W-2)|0,y=1+R()*(H-2)|0,b=biome[y*W+x];if(ter[y*W+x]===3&&b>0){mxAnimal(x+.5,y+.5,mxAnimalFor(b));break}}}
 if(day%150===0){const kids=[];for(const a of ANI){if(R()>.08||ANI.length+kids.length>=300)continue;let sub=a.sub;
   if(R()<mxRate()*3){const base=MX_SP[a.sp];sub=mxName()+'-'+a.sp;const c='#'+[0,0,0].map(()=>(80+R()*150|0).toString(16).padStart(2,'0')).join('');ASUBS[sub]={c,hp:1+R()*.6,sp:a.sp};log('A new animal subspecies appears: '+sub+'.')}
   kids.push([a.x+(R()-.5),a.y+(R()-.5),a.sp,sub])}for(const k of kids)if(walk(k[0],k[1]))mxAnimal(...k)}
 for(let i=ANI.length-1;i>=0;i--){const a=ANI[i];if(a.hp<=0){ANI.splice(i,1);continue}
  if(R()<.04){a.tx=a.x+(R()-.5)*8;a.ty=a.y+(R()-.5)*8}const d=hyW(a.tx-a.x,a.ty-a.y);if(d>.2){const nx=a.x+(a.tx-a.x)/d*.05,ny=a.y+(a.ty-a.y)/d*.05;if(walk(nx,ny)){a.x=nx;a.y=ny}else a.tx=a.x}
  if(MX_SP[a.sp].pred&&day%10===0){let near=0;for(const p of P)if(p.hp>0&&Math.abs(dX(p.x,a.x))<1.3&&Math.abs(p.y-a.y)<1.3){near++;if(R()<.25)p.hp-=1.2}if(near>=2)a.hp-=3*near}}
 for(const m of MONO)if(m.t%40===0)for(let i=ANI.length-1;i>=0;i--){const a=ANI[i];if(hyW(dX(a.x,m.x),a.y-m.y)>14||R()>.2)continue;
  const q=mkP(a.x,a.y,0);if(!q.traits)rollBornTraits(q);const nm=(ASUBS[a.sub]?a.sub.split('-')[0]:mxName())+'kin',tr=MX_PHENO[R()*MX_PHENO.length|0];SUBS[nm]={geno:mxGeno('AAAAAA'),trait:tr,parent:'Common',day};q.sub=nm;mxApply(q,tr);P.push(q);ANI.splice(i,1);fx.push({x:q.x,y:q.y,l:12,t:'s'});log('The Monolith awakens a '+a.sp+' into the sentient '+nm+'.')}}
const _dp7=drawPow;drawPow=function(){_dp7();const x0=cam.x-1,y0=cam.y-1,x1=cam.x+cv.width/z+1,y1=cam.y+cv.height/z+1;if(typeof wbAniDraw==='function')return wbAniDraw(x0,y0,x1,y1);for(const a of ANI){if(a.x<x0||a.x>x1||a.y<y0||a.y>y1)continue;const c=(ASUBS[a.sub]||MX_SP[a.sp]).c||MX_SP[a.sp].c;
  cx.fillStyle='rgba(0,0,0,.25)';cx.fillRect(a.x-.35,a.y+.1,.7,.2);cx.fillStyle=c;cx.fillRect(a.x-.35,a.y-.35,.7,.4);cx.fillRect(a.x+(a.tx>=a.x?.3:-.5),a.y-.5,.22,.3);cx.fillStyle='#222';cx.fillRect(a.x-.28,a.y+.05,.1,.2);cx.fillRect(a.x+.18,a.y+.05,.1,.2);if(MX_SP[a.sp].pred){cx.fillStyle='#d44';cx.fillRect(a.x+(a.tx>=a.x?.4:-.45),a.y-.42,.07,.07)}else if(a.sp==='deer'){cx.fillStyle='#e8d8a0';cx.fillRect(a.x+(a.tx>=a.x?.35:-.4),a.y-.7,.06,.2)}}};
const _gen7=gen;gen=function(){ANI.length=0;for(const k of Object.keys(ASUBS))delete ASUBS[k];MXB.length=0;return _gen7.apply(this,arguments)};

// ---- Civic structures ----
const MXS={u:{bonfire:.085,well:.085,statue:.085,library:.09},c:{},pal:{K:'#1b1410',Y:'#fff3a0',O:'#ffa726',R:'#e8452b',L:'#7a4a26',d:'#4e2f18',s:'#a4a49d',S:'#6a6a64',T:'#b5452f',t:'#8f3322',P:'#8a5a30',e:'#d8c28a',W:'#7cc2f4',w:'#3a82cf',h:'#cfcfc9',H:'#f3f3ee',N:'#a0a09b',n:'#6f6f6b',G:'#e6b83e',c:'#eadfbc',C:'#c4b68c',b:'#4a7fcf',B:'#2f56a0',q:'#c9402e',g:'#4f9a45',D:'#3b2415'},
m:{bonfire:['.....Y......','....YOY.....','...YOROY....','..YORYROY...','..OORYYROO..','..ORRYYRRO..','...ORRRRO...','sSLLLOOLLLSs','SsddLLLLddsS','.SSSSSSSSSS.'],
well:['....KKKK....','..KKTTTTKK..','.KTTTtTTTTK.','KTTtTTTTtTTK','.KKKKKKKKKK.','..KP....PK..','..KP.ee.PK..','..KP....PK..','KsSssSssSssK','KsWWWWWWWWsK','KsSwwwwwwSsK','.KSsSSsSSsK.','..KKKKKKKK..'],
statue:['....KKKK....','...KhhhhK...','...KhHhhK...','....KhhK....','..KKKhhKKK..','.KhhhhhhhhK.','.KhKhhhhKhK.','.KKKhhhhKKK.','....KhhK....','....KhhK....','...KhhhhK...','..KKKKKKKK..','.KnNNNNNNnK.','.KNNNnnNNNK.','KnNNNNNNNNnK','KKKKKKKKKKKK'],
library:['.......KK.......','......KGGK......','.....KGGGGK.....','..KKKKKKKKKKKK..','.KTTTTTTTTTTTTK.','KTtTTTTTTTTTTtTK','KKKKKKKKKKKKKKKK','.KcCKbBKKBbKCcK.','.KcCKqBKKBqKCcK.','.KcCKbBKDDBKCcK.','.KcCKgBKDDBKCcK.','.KcCKbBKDDBKCcK.','KKKKKKKKKKKKKKKK','KsSsSsSsSsSsSsSK','KKKKKKKKKKKKKKKK']}};
MXS.m.bonfireB=['....Y.......','...YOY.Y....','...YORYOY...','..OORYYROO..'].concat(MXS.m.bonfire.slice(4));
function mxRows(k,f){return MXS.m[k+(f&&MXS.m[k+'B']?'B':'')]}
function mxSprC(k,f){const key=k+(f?1:0);if(MXS.c[key])return MXS.c[key];const r=mxRows(k,f),w=Math.max(...r.map(s=>s.length)),c=document.createElement('canvas');c.width=w;c.height=r.length;const g=c.getContext('2d');r.forEach((row,y)=>{for(let x=0;x<row.length;x++){const p=MXS.pal[row[x]];if(p){g.fillStyle=p;g.fillRect(x,y,1,1)}}});return MXS.c[key]=c}
function mxArt(){const o={};for(const k of['bonfire','well','statue','library']){const r=mxRows(k,0),w=Math.max(...r.map(s=>s.length)),s=20/Math.max(w,r.length),ox=(24-w*s)/2,oy=(24-r.length*s)/2;let h='';r.forEach((row,y)=>{for(let x=0;x<row.length;x++){const p=MXS.pal[row[x]];if(p)h+=`<rect x="${(ox+x*s).toFixed(2)}" y="${(oy+y*s).toFixed(2)}" width="${(s+.04).toFixed(2)}" height="${(s+.04).toFixed(2)}" fill="${p}"/>`}});o[k]=h}return o}
function mxDrawStruct(s,x,y,f){const c=mxSprC(s.t,f),u=MXS.u[s.t]||.09,w=c.width*u,h=c.height*u;cx.fillStyle='rgba(10,20,8,.2)';cx.beginPath();cx.moveTo(x-w/2+u,y+.3);cx.lineTo(x+w/2-u,y+.3);cx.lineTo(x+w/2+h*.25,y+.5);cx.lineTo(x-w/2+h*.15,y+.5);cx.closePath();cx.fill();cx.fillStyle='rgba(0,0,0,.34)';cx.beginPath();cx.ellipse(x,y+.4,w*.42,.1,0,0,7);cx.fill();if(s.t==='bonfire'){cx.fillStyle='rgba(255,150,40,.16)';cx.beginPath();cx.arc(x,y,1.7,0,7);cx.fill();if(f){cx.fillStyle='#ffe27a';cx.fillRect(x+.18,y-1,.07,.07)}else{cx.fillStyle='#ffb040';cx.fillRect(x-.25,y-.95,.07,.07)}}cx.drawImage(c,x-w/2,y+.4-h,w,h)}
function mxBrush(br){const i=$('brv').firstChild,n=2*br+1,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d');g.fillStyle='#fff';for(let y=0;y<n;y++)for(let x=0;x<n;x++){const dx=x-br,dy=y-br;if(dx*dx+dy*dy<=br*br+br*.5)g.fillRect(x,y,1,1)}const d=n*Math.max(2,Math.floor(40/n));i.style.cssText=`width:${d}px;height:${d}px;background:url(${c.toDataURL()}) 0/100% 100%;image-rendering:pixelated;border-radius:0`}

const MXB=[],MX_CIV={bonfire:['','Bonfire: citizens gather, heal and cheer up'],well:['','Well: heals nearby people and puts out fires'],statue:['','Statue: extends the town border'],library:['','Library: knowledge node that produces books']};
for(const [k,v] of Object.entries(MX_CIV)){TOOLS.push([k,v[0],v[1]]);TOOL_NAME[k]=v[1]}
Object.assign(TOOL_ART,mxArt());
TABS.find(t=>t[0]==='races')[3].push(['bonfire','well','statue','library']);
function mxOwner(x,y){const o=own[(y|0)*W+(wrapXf(x)|0)];if(o&&N[o])return N[o];let b=null,bd=24;for(const n of N){if(!n||!n.cityCenter)continue;const d=hyW(dX(n.cityCenter.x,x),n.cityCenter.y-y);if(d<bd){bd=d;b=n}}return b}
function mxPlaceCiv(t,x,y,n){if(MXB.some(s=>hyW(dX(s.x,x),s.y-y)<1.6))return false;MXB.push({t,x:(x|0)+.5,y:(y|0)+.5,n:n.id});bldRebuild();fx.push({x,y,l:8,t:'s'});return true}
for(const k of Object.keys(MX_CIV))POW[k]=(x,y,b,f)=>{if(!f)return;if(!walk(x,y)){log('Structures need dry land.');return}const n=mxOwner(x,y);if(!n){log('No nation nearby to build for.');return}if(!mxPlaceCiv(k,x,y,n))log('Too close to another structure.')};
function mxAutoCiv(){if(day%60)return;for(const n of N){if(!n||!n.cityCenter||n.pop<5||(window.WBNation&&WBNation.holdEra(n)))continue;const mine=MXB.filter(s=>s.n===n.id),cnt=t=>mine.filter(s=>s.t===t).length,cc=n.cityCenter;
  const want=[['bonfire',1],['well',Math.min(4,n.pop/20|0)],['library',n.pop>=30?Math.min(2,1+(n.pop/80|0)):0],['statue',n.pop>=40?Math.min(3,1+(n.pop/100|0)):0]];
  for(const [t,max] of want){if(cnt(t)>=max)continue;const hs=Hs.filter(h=>h.n===n.id&&!h.ruin),base=t==='bonfire'?cc:hs.length?hs[R()*hs.length|0]:cc,rr=t==='statue'?8:t==='bonfire'?2:4;
   for(let i=0;i<8;i++){const x=base.x+(R()-.5)*2*rr,y=base.y+(R()-.5)*2*rr;if(y<1||y>=H-1||!walk(x,y)||Hs.some(h=>hyW(dX(h.x,x),h.y-y)<1.4))continue;if(mxPlaceCiv(t,x,y,n)){if(n.soc&&n.soc.faith===undefined);log(n.name+' builds a '+t+'.')}break}break}}
 for(let i=MXB.length-1;i>=0;i--)if(!N[MXB[i].n])MXB.splice(i,1)}
function mxCivTick(){if(day%20===0)for(const s of MXB){const n=N[s.n];if(!n)continue;
  if(s.t==='bonfire'||s.t==='well'){for(const p of P){if(p.hp<=0||Math.abs(dX(p.x,s.x))>5||Math.abs(p.y-s.y)>5)continue;if(hyW(dX(p.x,s.x),p.y-s.y)<(s.t==='well'?4:5)){p.hp=Math.min(p.mh,p.hp+(s.t==='well'?1:.4));if(s.t==='well')p.burn=0}}}
  else if(s.t==='library'&&day%100===0){const sc=mxSoc(n);sc.books++;for(const p of P)if(p.n===n.id&&p.hp>0&&hyW(dX(p.x,s.x),p.y-s.y)<8&&R()<.03)grantTrait(p,'wise')}
  else if(s.t==='statue'&&day%100===0){for(let j=Math.floor(s.y-7);j<=s.y+7;j++)for(let i=Math.floor(s.x-7);i<=s.x+7;i++){if(i<0||j<0||i>=W||j>=H||(i-s.x)**2+(j-s.y)**2>49)continue;const k=j*W+i;if(!own[k]&&ter[k]>=2)own[k]=n.id}}}}
const _hp7=mxHappy;mxHappy=function(p){let h=_hp7(p);for(const s of MXB)if(s.n===p.n&&(s.t==='bonfire'||s.t==='well'||s.t==='statue')&&hyW(dX(p.x,s.x),p.y-s.y)<6){h+=s.t==='statue'?4:8;break}return Math.min(100,h)};
const _dp8=drawPow;drawPow=function(){_dp8();const x0=cam.x-2,y0=cam.y-2,x1=cam.x+cv.width/z+2,y1=cam.y+cv.height/z+2,f=(performance.now()/120|0)%2;
 for(const s of MXB){if(s.x<x0||s.x>x1||s.y<y0||s.y>y1)continue;const x=s.x,y=s.y;
  mxDrawStruct(s,x,y,f)}};

// ---- Clans, rulers & schemes ----
const MX_CLANS=['Ash','Stone','Wolf','Raven','Oak','Iron','Fox','Storm','Gold','Thorn'];
function mxClan(p){if(!p.clan){const n=N[p.n];const k=n?n.id:0;p.clan=MX_CLANS[(k*3+(R()*4|0))%MX_CLANS.length]+'s'}return p.clan}
const _inh7=inheritTraits;inheritTraits=function(c,mo,fa){_inh7(c,mo,fa);c.clan=mxClan(fa)};
const mxAdults=n=>P.filter(p=>p.n===n.id&&p.hp>0&&(p.ageDays||0)>=ADULT_AGE_DAYS);
function mxRuler(n){const s=mxSoc(n);let r=P.find(p=>p.id===s.ruler&&p.hp>0&&p.n===n.id);if(!r){const a=mxAdults(n);if(!a.length)return null;a.sort((x,y)=>((y.ageDays||0)+(hasTr(y,'clever')?400:0)+(hasTr(y,'wise')?400:0))-((x.ageDays||0)+(hasTr(x,'clever')?400:0)+(hasTr(x,'wise')?400:0)));r=a[0];if(s.ruler)log((r.name||'An elder')+' claims the throne of '+n.name+'.');s.ruler=r.id}return r}
function mxClanLeader(n,clan){let b=null;for(const p of P)if(p.n===n.id&&p.hp>0&&mxClan(p)===clan&&(!b||(p.ageDays||0)>(b.ageDays||0)))b=p;return b}
function mxSchemes(){if(day%200)return;const alive=N.filter(n=>n&&n.pop>=8);for(const n of alive){const s=mxSoc(n);if(s.tax===undefined)s.tax=10;const ruler=mxRuler(n);if(!ruler)continue;
  if(R()<.3)s.tax=Math.max(0,Math.min(30,s.tax+(R()<.5?5:-5)));
  if(n.stock)n.stock.gold=(n.stock.gold||0)+Math.floor(n.pop*s.tax/100*2);s.harmony=Math.max(0,Math.min(100,s.harmony+(s.tax>20?-6:s.tax>12?-2:1)));
  if(s.harmony<30&&s.tax>=15&&R()<.3){log('Rebellion! '+(ruler.name||'The ruler')+' is overthrown in '+n.name+'.');ruler.hp-=ruler.mh*.6;s.ruler=null;s.harmony=55;s.tax=5;for(const h of Hs)if(h.n===n.id&&R()<.3)h.hp-=15;for(const p of P)if(p.n===n.id&&p.hp>0&&R()<.1){p.hp-=4;fx.push({x:p.x,y:p.y,l:8,t:'s'})}}
  const clans={};for(const p of mxAdults(n)){const c=mxClan(p);(clans[c]=clans[c]||[]).push(p)}
  const big=Object.entries(clans).filter(([c,l])=>l.length>=4);if(big.length>1&&R()<.15){const [c,l]=big[R()*big.length|0],lead=mxClanLeader(n,c),nc=MX_CLANS[R()*MX_CLANS.length|0]+'-Free';if(lead){let k=0;for(const p of l)if(p===lead||R()<.4){p.clan=nc;k++}log(lead.name?lead.name+' abandons the '+c+' clan to found the '+nc+' ('+k+' follow).':'Clan '+c+' splits; '+nc+' is founded.')}}
  for(const b of alive){if(b===n||n.relations[b.id]==='alliance'||n.en.has(b.id)||R()>.2)continue;const rel=n.relations[b.id]||'neutral';
   if(n.en.size&&!b.en.has(n.id)&&rel!=='rival'&&R()<.4){setRelation(n.id,b.id,'alliance');log(n.name+' and '+b.name+' form a defensive alliance.')}
   else if(rel==='neutral'){setRelation(n.id,b.id,'trade');log(n.name+' signs a trade agreement with '+b.name+'.')}break}}}
const _tick7=tick;tick=function(){_tick7();mxAniTick();mxAutoCiv();mxCivTick();mxSchemes()};
const _mir7=mxInfoRefresh;mxInfoRefresh=function(){_mir7();const p=selP;if(!p)return;const n=N[p.n],cl=mxClan(p),home=Hs.find(h=>h.id===p.homeId);let role='Citizen';
 if(n){const r=n.soc&&P.find(q=>q.id===n.soc.ruler);if(r===p)role=' Ruler';else if(mxClanLeader(n,cl)===p)role='Clan leader'}
 const al=n?Object.keys(n.relations||{}).filter(k=>n.relations[k]==='alliance'&&N[k]).map(k=>N[k].name):[];
 mxInfo.innerHTML+='<h3>Hierarchy</h3><div class="pr"><span>Family</span><span>'+(home?piEsc(home.townName||'House'):'Homeless')+'</span></div><div class="pr"><span>Clan</span><span>'+piEsc(cl)+'</span></div><div class="pr"><span>Station</span><span>'+role+'</span></div><div class="pr"><span>Kingdom</span><span>'+(n?piEsc(n.name):'None')+'</span></div><div class="pr"><span>Alliance</span><span>'+(al.length?piEsc(al.join(', ')):'None')+'</span></div>'};
const _socUI=mxSocUI;mxSocUI=function(){_socUI();const n=N[active],el=$('soc');if(!n)return;const s=mxSoc(n);if(s.tax===undefined)s.tax=10;
 if(!$('socTax')){el.insertAdjacentHTML('beforeend','<label style="display:block">Tax <input type="range" id="socTax" min="0" max="30" value="'+s.tax+'" style="width:90px"> <span id="socTaxV"></span></label><div id="socRuler"></div>')}
 const r=mxRuler(n);$('socTaxV').textContent=s.tax+'%';$('socRuler').innerHTML='<div class="pr"><span>Ruler</span><span>'+(r?piEsc(r.name||'Unnamed elder'):'None')+'</span></div>';if(document.activeElement!==$('socTax'))$('socTax').value=s.tax};
$('soc').addEventListener('input',e=>{if(e.target.id==='socTax'&&N[active])mxSoc(N[active]).tax=+e.target.value});

// ===================== v13: People part 2 (race professions, unit types, gear, portrait, children & elders) =====================
const WB_UT={
 elf:[['Wood Ranger','Glade Scout','Treewarden'],['Moon Archer','Wind Rider','Grove Guardian'],['Sunblade','Skyrunner','Thorn Marksman'],['Star Warden','Aether Scout','Lightbinder']],
 dwarf:[['Axeman','Pathfinder','Shieldbreaker'],['Hammerguard','Tunnel Scout','Bombard'],['Ironclad','Rail Scout','Steam Gunner'],['Exo-Guard','Drone Scout','Siege Walker']],
 orc:[['Grunt','Wolf Raider','Brute'],['Raider','Warg Rider','Ogre Crusher'],['Warbrute','Blitz Raider','Boom Brute'],['Warlord','Shock Raider','Juggernaut']]};
const WB_TITLE={
 elf:{farmer:'Grove-tender',woodcutter:'Tree-shaper',miner:'Gem-seeker',merchant:'Silk Trader',builder:'Wood-weaver',villager:'Elf'},
 dwarf:{farmer:'Mushroom Farmer',woodcutter:'Timberhewer',miner:'Delver',merchant:'Gold-broker',builder:'Stonewright',villager:'Dwarf'},
 orc:{farmer:'Boar-herder',woodcutter:'Hewer',miner:'Pit Digger',merchant:'Scrap Trader',builder:'Hut-raiser',villager:'Orc'}};
const _soldier13=soldier;soldier=function(p,u){_soldier13(p,u);const n=N[p.n];if(p.race&&WB_UT[p.race])p.unitType=WB_UT[p.race][Math.min(3,n?n.era:0)][u|0]||p.unitType};
function wbRole(p){return p.s?'soldier':p.job==='farm'?'farmer':p.job==='wood'?'woodcutter':MINER_JOBS.includes(p.job)?'miner':p.job==='deliver'?'merchant':(p.profession||'villager')}
function wbRaceOf(p){return(p.race&&WB_A[p.race])?p.race:'human'}
function wbTitle(p){const r=wbRaceOf(p),role=wbRole(p);if(p.s)return p.unitType||'Soldier';if(r!=='human'&&WB_TITLE[r][role])return WB_TITLE[r][role];return role?role[0].toUpperCase()+role.slice(1):'Villager'}
function wbStage(p){const a=p.ageDays||0;return a<ADULT_AGE_DAYS?'child':a>(p.lifeExpectancy||MIN_LIFESPAN_DAYS)*.75?'elder':'adult'}
// layer helper: draws extra pixels with an outline ring where they stick out of the silhouette
function wbLayer(B,draw,under){
 const L=mkc(14,15),lg=L.getContext('2d'),o=(col,x,y,w=1,h=1)=>{lg.fillStyle=col;lg.fillRect(x,y,w,h)};draw(o);
 const c=mkc(14,15),g=c.getContext('2d'),bd=B.getContext('2d').getImageData(0,0,14,15).data,ld=lg.getImageData(0,0,14,15).data,A=(d,x,y)=>x>=0&&y>=0&&x<14&&y<15&&d[(y*14+x)*4+3]>0;
 if(under)g.drawImage(B,0,0);
 g.fillStyle='#1a1410';
 for(let y=0;y<15;y++)for(let x=0;x<14;x++){if(A(ld,x,y))continue;if(!under&&A(bd,x,y))continue;if(A(ld,x-1,y)||A(ld,x+1,y)||A(ld,x,y-1)||A(ld,x,y+1))g.fillRect(x,y,1,1)}
 if(under){const t=mkc(14,15),tg=t.getContext('2d');tg.drawImage(c,0,0);tg.drawImage(L,0,0);tg.drawImage(B,0,0);return t}
 g.drawImage(B,0,0);g.drawImage(L,0,0);return c}
const WB_SH={human:[4,10,7],elf:[4,10,6],dwarf:[2,10,8],orc:[3,10,7]},WB_HT={human:1,elf:1,dwarf:3,orc:1},WB_BELT={human:10,elf:10,dwarf:11,orc:10};
function wbGear(race,role,p,n,era,u,css){
 const ht=WB_HT[race],metal=era===3?'#8fa6b0':era===2?'#8a918c':'#cfd3c0',metalD=wbShd(metal,-40),sh=WB_SH[race],by=WB_BELT[race];
 return o=>{
  if(role==='soldier'){
   if(u===2){o(metal,sh[0],sh[2],2,2);o(metalD,sh[0],sh[2]+1,2,1);o('#fff',sh[0],sh[2],1,1);o(metal,sh[1],sh[2],2,2);o(metalD,sh[1],sh[2]+1,2,1);o('#fff',sh[1],sh[2],1,1)}
   if(race==='dwarf'&&era>=1){for(let i=0;i<4;i++)o(i%2?'#2a6fa0':'#7ad0ff',4+i*2,by,1,1)}
   if(race==='orc'&&era>=2){o('#c9cdc8',sh[0]+1,sh[2]-1,1,1);o('#c9cdc8',sh[1],sh[2]-1,1,1)}
   if(race==='elf'&&era>=2){o('#e6d27a',sh[0],sh[2],1,2);o('#e6d27a',sh[1]+1,sh[2],1,2)}
   if(race==='human'&&era>=3){o('#7fd0e8',6,4,2,1)}
   return}
  if(race==='human'){
   if(role==='farmer'){o('#e6c957',9,2,1,2);o('#b8923a',9,4,1,1)}
   else if(role==='woodcutter'){o('#c0392b',5,7,4,1);o('#7a1f18',5,8,1,1);o('#7a1f18',8,8,1,1)}
   else if(role==='miner'){o('#8a909e',10,9,2,2);o('#ffe27a',10,9,1,1);o('#fff0a0',11,10,1,1)}
   else if(role==='merchant'){o('#c0392b',9,0,1,3);o('#e8a0a0',9,0,1,1);o('#6e4c31',3,8,2,3);o('#efcf69',3,9,1,1)}
   else if(role==='builder'){o('#d8c898',3,7,2,3);o('#7aa8d8',3,8,2,1);o('#c9a24a',5,10,4,1)}
  }else if(race==='elf'){
   if(role==='farmer'){o('#4f9a45',5,ht,4,1);o('#8fd060',5,ht,1,1);o('#8fd060',8,ht,1,1);o('#f2a8c8',6,ht-1,1,1);o('#d8f0a0',7,ht-1,1,1)}
   else if(role==='woodcutter'){o('#f0efe0',9,ht,1,3);o('#c8a050',9,ht+3,1,1);o('#3f9a6a',9,ht+1,1,1);o('#cfe0d0',11,6,1,4)}
   else if(role==='miner'){o('#3fb8b0',10,9,2,3);o('#d8fff8',10,9,1,1);o('#7ff0e0',11,10,1,2);o('#8a6a3a',10,8,2,1)}
   else if(role==='merchant'){o('#6a4a2a',3,8,2,3);o('#e8e0c0',3,7,2,1);o('#3f9a6a',3,9,2,1);o('#d8c898',11,8,1,3)}
   else if(role==='builder'){o('#e6d27a',5,ht,4,1);o('#8fd060',6,ht,1,1);o('#c9a24a',5,10,4,1);o('#5a8a4a',9,10,2,1)}
  }else if(race==='dwarf'){
   if(role==='farmer'){o('#4a2a1a',10,6,2,1);o('#ff9a30',12,5,1,1);o('#c0392b',5,10,1,2);o('#c0392b',8,10,1,2)}
   else if(role==='woodcutter'){o('#dfe4e0',11,5,2,3);o('#9aa2a8',11,7,1,1);o('#6a482b',11,8,1,3)}
   else if(role==='miner'){o('#8a909e',4,3,6,1);o('#ffe27a',6,2,2,1);o('#fff0a0',6,1,2,1);o('#c9cdc8',11,6,2,1);o('#6a482b',11,7,1,4)}
   else if(role==='merchant'){o('#f2d86d',5,8,4,1);o('#6a4a2a',10,10,2,2);o('#f2d86d',10,10,1,1);o('#f2d86d',4,9,1,1)}
   else if(role==='builder'){o('#6a482b',11,6,1,5);o('#9aa2a8',10,4,3,2);o('#d8dcd8',10,4,1,1);o('#c9a24a',4,11,6,1)}
  }else{
   if(role==='farmer'){o('#f3efe0',5,7,1,1);o('#f3efe0',8,7,1,1);o('#e0c060',9,5,2,1);o('#b8923a',10,6,1,1)}
   else if(role==='woodcutter'){o('#c2271d',5,4,1,2);o('#c2271d',8,4,1,2);o('#4a3a30',11,5,1,6);o('#9aa2a8',10,3,3,3);o('#d8dcd8',10,3,1,1)}
   else if(role==='miner'){o('#e8e2d0',5,ht,4,1);o('#f3efe0',6,ht-1,1,1);o('#ff8a20',11,3,1,2);o('#ffd040',11,2,1,1);o('#6a482b',11,5,1,4)}
   else if(role==='merchant'){o('#f2d86d',3,4,1,2);o('#8a6a3a',3,8,3,3);o('#5a4220',3,8,3,1);o('#d8c898',4,9,1,1)}
   else if(role==='builder'){o('#8a909e',3,7,2,1);o('#c9cdc8',3,6,1,1);o('#6a482b',11,6,1,5);o('#8a6a3c',10,4,3,2);o('#c9cdc8',12,3,1,1)}
  }}}
function wbCape(race,n,css){const col=race==='elf'?'#4f8f5a':race==='dwarf'?'#7a3a30':race==='orc'?'#4a3a30':css,trim=race==='elf'?css:wbShd(col,-40);
 return o=>{o(col,3,7,3,6);o(col,3,12,5,1);o(trim,3,13,5,1);o(wbShd(col,26),3,7,1,5)}}
const WB_SPRV=new Map();let wbCid=0;
const _ps13=personSpr;
personSpr=function(p,n,role,frame,era,s,shirt){
 const B=_ps13.apply(this,arguments),st=wbStage(p);if(B._id===undefined)B._id=++wbCid;
 const race=wbRaceOf(p),u=p.u|0,css=n?n.css:'#c33',key=[B._id,st,race,role,era,u,s?1:0,css].join('|');let c=WB_SPRV.get(key);if(c)return c;
 if(st==='child'){
  c=mkc(14,15);const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(B,0,0,14,8,0,3,14,8);g.drawImage(B,0,8,14,7,0,11,14,4);
  const px=g.getImageData(0,0,14,15),d=px.data;// rosy cheeks
  g.fillStyle='rgba(235,120,120,.55)';g.fillRect(5,8,1,1);g.fillRect(8,8,1,1);
 }else{
  c=B;
  if(s&&u===1)c=wbLayer(c,wbCape(race,n,css),true);
  c=wbLayer(c,wbGear(race,role,p,n,era,u,css),false);
  if(st==='elder'){
   const hs=wbHash((p.skin||'')+(p.hair||'')+u),hair=race==='human'?(p.hair||'#4b3023'):WB_HAIR[race][hs%WB_HAIR[race].length],
    map=[[hair,'#c9c9c9'],[wbShd(hair,-26),'#9a9a9a'],[wbShd(hair,26),'#efefef']].map(([a,b])=>[parseCol(a),parseCol(b)]);
   const t=mkc(14,15),tg=t.getContext('2d');tg.drawImage(c,0,0);const im=tg.getImageData(0,0,14,15),d=im.data;
   for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;for(const [a,b] of map){if(Math.abs(d[i]-a[0])<3&&Math.abs(d[i+1]-a[1])<3&&Math.abs(d[i+2]-a[2])<3){d[i]=b[0];d[i+1]=b[1];d[i+2]=b[2];break}}}
   tg.putImageData(im,0,0);
   const h=mkc(14,15),hg=h.getContext('2d');hg.drawImage(t,0,7,14,8,0,7,14,8);hg.drawImage(t,0,0,14,7,1,1,14,7);
   c=wbLayer(h,o=>{o('#7a5a38',11,9,1,5);o('#a8844c',10,8,2,1);o('#4a3320',11,14,1,1)},false);
  }
 }
 WB_SPRV.set(key,c);return c};
const _dps13=drawPersonSprite;
drawPersonSprite=function(p,time){const st=wbStage(p),keep=p.ageDays;
 cx.save();const sc=st==='child'?.78:st==='elder'?.9:1;cx.translate(p.x,p.y+.35);cx.scale(K_P*sc,K_P*sc);cx.translate(-p.x,-p.y-.35);drawPersonRaw(p,time);cx.restore()};
// ---- info panel: race titles + big portrait ----
const _rpm13=renderPerson;
renderPerson=function(force){_rpm13(force);if(!selP||!P.includes(selP)||selP.hp<=0)return;const el=$('pi');
 const rows=el.querySelectorAll('.pr');for(const r of rows){const a=r.firstChild;if(a&&a.textContent==='Role'&&!r.dataset.t){r.dataset.t=1;r.lastChild.textContent=wbTitle(selP)}}
 const n=N[selP.n],p=selP,role=wbRole(p),shirt=p.clothes||(n?n.css:'#b89b70'),spr=personSpr(p,n,role,0,n?n.era:0,!!p.s,shirt);
 if(spr._id===undefined)spr._id=++wbCid;const k=spr._id+'|'+(n?n.css:'');let box=$('ppor');
 if(!box||!box.isConnected){box=document.createElement('canvas');box.id='ppor';box.width=112;box.height=84;box.style.cssText='position:relative;inset:auto;display:block;margin:0 auto 6px;width:112px;height:84px;image-rendering:pixelated;border:3px solid #0e0f09;box-shadow:inset 0 0 0 2px #62644f;background:#1c2a22';el.insertBefore(box,el.firstChild);box.dataset.k=''}
 if(box.dataset.k!==k){box.dataset.k=k;const g=box.getContext('2d');g.imageSmoothingEnabled=false;
  const gr=g.createLinearGradient(0,0,0,84);gr.addColorStop(0,'#2f4a3c');gr.addColorStop(1,'#16241c');g.fillStyle=gr;g.fillRect(0,0,112,84);
  g.fillStyle=n?n.css:'#777';g.globalAlpha=.35;g.fillRect(0,64,112,20);g.globalAlpha=1;
  g.drawImage(spr,0,0,14,11,14,2,84,66)}};
// ---- spawn-tool portraits: outlined chunky heads ----
{const H=(bg,body)=>'<rect x="3" y="1" width="18" height="22" fill="none"/>'+body;
 TOOL_ART.human='<rect x="6" y="2" width="12" height="12" fill="#3a2418"/><rect x="7" y="3" width="10" height="10" fill="#edc193"/><rect x="7" y="3" width="10" height="3" fill="#4b3023"/><rect x="7" y="6" width="1" height="4" fill="#4b3023"/><rect x="16" y="6" width="1" height="4" fill="#4b3023"/><rect x="9" y="8" width="2" height="2" fill="#2b231c"/><rect x="13" y="8" width="2" height="2" fill="#2b231c"/><rect x="10" y="11" width="4" height="1" fill="#b87a5a"/><rect x="5" y="15" width="14" height="7" fill="#b75d48"/><rect x="5" y="15" width="14" height="2" fill="#d98a70"/><rect x="10" y="14" width="4" height="2" fill="#edc193"/>';
 TOOL_ART.elf='<rect x="7" y="1" width="10" height="3" fill="#e8d27a"/><rect x="6" y="3" width="12" height="11" fill="#e8d27a"/><rect x="8" y="5" width="8" height="8" fill="#f4dcc0"/><rect x="3" y="6" width="4" height="2" fill="#f4dcc0"/><rect x="2" y="5" width="2" height="2" fill="#f4dcc0"/><rect x="17" y="6" width="4" height="2" fill="#f4dcc0"/><rect x="20" y="5" width="2" height="2" fill="#f4dcc0"/><rect x="9" y="8" width="2" height="2" fill="#3f9a6a"/><rect x="13" y="8" width="2" height="2" fill="#3f9a6a"/><rect x="7" y="4" width="10" height="1" fill="#ffffa0"/><rect x="6" y="14" width="12" height="8" fill="#4f8f5a"/><rect x="9" y="14" width="6" height="2" fill="#d5e2c2"/>';
 TOOL_ART.dwarf='<rect x="5" y="1" width="14" height="5" fill="#8a909e"/><rect x="5" y="1" width="14" height="1" fill="#c9cdc8"/><rect x="3" y="2" width="3" height="2" fill="#e8e0d0"/><rect x="18" y="2" width="3" height="2" fill="#e8e0d0"/><rect x="7" y="6" width="10" height="5" fill="#e0a37e"/><rect x="9" y="7" width="2" height="2" fill="#2b231c"/><rect x="13" y="7" width="2" height="2" fill="#2b231c"/><rect x="11" y="9" width="2" height="2" fill="#d98c6a"/><rect x="5" y="10" width="14" height="8" fill="#c2622a"/><rect x="7" y="18" width="10" height="3" fill="#c2622a"/><rect x="9" y="21" width="6" height="1" fill="#9a4a1c"/><rect x="5" y="10" width="14" height="1" fill="#e0884a"/>';
 TOOL_ART.orc='<rect x="11" y="0" width="2" height="4" fill="#1d1a18"/><rect x="6" y="3" width="12" height="11" fill="#6fa850"/><rect x="6" y="3" width="12" height="2" fill="#86c060"/><rect x="3" y="6" width="3" height="3" fill="#62994a"/><rect x="18" y="6" width="3" height="3" fill="#62994a"/><rect x="7" y="6" width="10" height="1" fill="#2a3a1c"/><rect x="8" y="8" width="3" height="2" fill="#c2271d"/><rect x="13" y="8" width="3" height="2" fill="#c2271d"/><rect x="7" y="12" width="10" height="3" fill="#4f7a38"/><rect x="8" y="10" width="2" height="4" fill="#f3efe0"/><rect x="14" y="10" width="2" height="4" fill="#f3efe0"/><rect x="4" y="16" width="16" height="6" fill="#6b4a2e"/><rect x="6" y="17" width="2" height="2" fill="#c9cdc8"/><rect x="16" y="17" width="2" height="2" fill="#c9cdc8"/>'}

// ===================== v14: Buildings part 1 — per-race houses, halls, castles =====================
const WB_RI={human:0,elf:1,dwarf:2,orc:3};
const WB_BS={
 elf:[{mat:'plank',wc:'#c9a86a',rk:'garden',pitch:'cone',win:'round',door:'arch',fx:'vines flowers moss'},
  {mat:'timber',wc:'#f2ead0',rk:'garden',pitch:'steep',win:'arch',door:'arch',fx:'vines flowers star shutters'},
  {mat:'marble',wc:'#eef0e0',rk:'tile',pitch:'dome',win:'arch',door:'arch',fx:'columns vines star'},
  {mat:'glass',wc:'#cfeee0',rk:'crystal',pitch:'flat',win:'band',door:'glass',fx:'glow crystal tree'}],
 dwarf:[{mat:'stone',wc:'#77716a',rk:'turf',pitch:'hip',win:'slit',door:'sq',fx:'pelt iron'},
  {mat:'stone',wc:'#8d887c',rk:'slate',pitch:'hip',win:'slit',door:'sq',fx:'iron shield chim'},
  {mat:'brick',wc:'#6a4a40',rk:'slate',pitch:'hip',win:'sq',door:'sq',fx:'chim iron cornice'},
  {mat:'concrete',wc:'#7c8288',rk:'solar',pitch:'flat',win:'band',door:'glass',fx:'antenna gold iron'}],
 orc:[{mat:'plank',wc:'#6b4a30',rk:'turf',pitch:'hip',win:'slit',door:'sq',fx:'pelt'},
  {mat:'plank',wc:'#58402c',rk:'metal',pitch:'steep',win:'slit',door:'sq',fx:'pelt shield'},
  {mat:'brick',wc:'#664038',rk:'metal',pitch:'steep',win:'slit',door:'sq',fx:'iron chim pelt'},
  {mat:'concrete',wc:'#555a52',rk:'solar',pitch:'flat',win:'band',door:'glass',fx:'iron antenna'}]};
const WB_RACC={elf:['#8fd060','#e8d27a','#f2a8c8'],dwarf:['#f0c64a','#e0833a','#7ad0ff'],orc:['#c2271d','#d8d0b8','#e0833a']};
let _wbNR={t:0,m:{}};
function wbNRace(n){if(!n||n.id<=0)return n&&n._race||'human';const now=performance.now();if(now-_wbNR.t>2500){const cnt={};for(const p of P){if(!p||p.n==null)continue;const o=cnt[p.n]||(cnt[p.n]={});const r=p.race||'human';o[r]=(o[r]||0)+1}const m={};for(const id in cnt){let b='human',bv=-1;for(const r in cnt[id])if(cnt[id][r]>bv){bv=cnt[id][r];b=r}m[id]=b}_wbNR={t:now,m}}return _wbNR.m[n.id]||'human'}
const _bV14=bV2;
bV2=function(n,type,e,v){const r=wbNRace(n);if(r==='human'||!WB_BS[r])return _bV14(n,type,e,v);
 const n2=Object.assign(Object.create(Object.getPrototypeOf(n)),n,{id:n.id+1e6*WB_RI[r],_race:r});return _bV14(n2,type,e,v)};
const _bvNew14=bvNew;
bvNew=function(w,h,n,e,v){const Q=_bvNew14(w,h,n,e,v),r=n._race;if(r&&WB_BS[r]){Q.k=WB_BS[r][Math.min(3,e|0)];Q.race=r;Q.acc=WB_RACC[r][(n.id>>>0)%3];Q.has=s=>Q.k.fx.indexOf(s)>=0}return Q};
const _bvH14=bvHouse;
bvHouse=function(Q,o){const res=_bvH14(Q,o);const r=Q.race;if(!r)return res;const F=Q.F,x=o.x,y=o.y,w=o.w,wy=res.wy,wh=o.wh,e=Q.e|0,cxm=x+(w>>1),pitch=o.pitch||Q.k.pitch;
 if(r==='orc'){
  // spiked ridge + skull over doors + hide banner
  if(pitch==='hip'||pitch==='steep'){for(let i=0;i<3;i++){const sx=cxm-4+i*4;F(OUT,sx-1,y-4,3,4);F('#d8d0b8',sx,y-3,1,3);F('#f4efe0',sx,y-3,1,1)}}
  else if(pitch==='flat'){for(let i=x+1;i<x+w-2;i+=5){F(OUT,i-1,wy-9,3,3);F('#a8a8a0',i,wy-8,1,2)}}
  if(o.doors!==0&&res.dcx&&res.dcx.length===1){const d=res.dcx[0],sy=wy+wh-(o.doorH||7)-5;F(OUT,d-2,sy-1,5,4);F('#f4efe0',d-1,sy,3,2);F('#222',d-1,sy+1,1,1);F('#222',d+1,sy+1,1,1);F('#f4efe0',d,sy+2,1,1)}
  if(e>=1&&w>=24){F(OUT,x+w-4,wy+1,4,7);F('#8a1a14',x+w-3,wy+2,2,5);F('#c2271d',x+w-3,wy+2,2,1)}
 }else if(r==='elf'){
  // hanging lantern + leaf crest
  if(o.doors!==0&&res.dcx&&res.dcx.length===1){const d=res.dcx[0]+4,sy=wy+wh-(o.doorH||7)-1;F(OUT,d-1,sy-1,3,5);F('#6a4a2a',d,sy-1,1,1);F('#ffe27a',d,sy,1,2);F('#fff6b0',d,sy,1,1)}
  if(pitch==='steep'||pitch==='hip'||pitch==='cone'){F(OUT,cxm-2,y-4,5,4);F('#4f9a45',cxm-1,y-3,3,2);F('#8fd060',cxm-1,y-3,1,1);F('#f2a8c8',cxm+1,y-3,1,1)}
  if(e===0&&pitch==='cone'){for(let i=0;i<3;i++){F(OUT,x+2+i*5,y+1+i%2,4,3);F('#4f9a45',x+3+i*5,y+2+i%2,2,1)}}
 }else if(r==='dwarf'){
  // rune plaque above door, forge glow, gold trim
  if(o.doors!==0&&res.dcx&&res.dcx.length===1){const d=res.dcx[0],sy=wy+wh-(o.doorH||7)-4;F(OUT,d-3,sy-1,7,4);F('#4a4a50',d-2,sy,5,2);F('#f0c64a',d-1,sy,1,2);F('#f0c64a',d+1,sy,1,2);F('#7ad0ff',d,sy,1,1)}
  if(w>=22&&e<=2){F(OUT,x+w-6,wy+wh-11,5,6);F('#ff9a30',x+w-5,wy+wh-10,3,4);F('#ffe27a',x+w-4,wy+wh-9,1,2)}
  F('#d8a838',x,wy+wh-3,w,1);
  if(pitch==='hip'&&w>=18){F(OUT,x+w-7,y-3,4,4);F('#4a4a50',x+w-6,y-2,2,3);F('#8a8a90',x+w-6,y-2,1,3)}
 }
 return res};
// castle: race crowns
const _bvC14=bvCastle;
bvCastle=function(Q){_bvC14(Q);const r=Q.race;if(!r)return;const F=Q.F;
 if(r==='orc'){for(const tx of [2,25]){for(let i=0;i<3;i++){F(OUT,tx+i*3-1,6,3,6);F('#d8d0b8',tx+i*3,7,1,5)}}F(OUT,13,18,6,5);F('#f4efe0',14,19,4,3);F('#222',15,20,1,1);F('#222',17,20,1,1);F('#8a1a14',8,13,2,6);F('#c2271d',8,13,2,1)}
 else if(r==='elf'){for(const tx of [1,24]){for(let i=0;i<9;i+=2){F(OUT,tx+i-1,4,3,9);F('#f2ead0',tx+i,5,1,8);F('#8fd060',tx+i,3,1,2)}}F('#4f9a45',8,10,18,1);for(let i=9;i<26;i+=3){F('#8fd060',i,11,1,2);F('#f2a8c8',i,13,1,1)}}
 else if(r==='dwarf'){F('#d8a838',8,10,18,1);F(OUT,13,14,8,4);F('#4a4a50',14,15,6,2);for(let i=15;i<20;i+=2)F('#f0c64a',i,15,1,2);for(const tx of [1,25]){F('#d8a838',tx,12,9,1);F('#ff9a30',tx+4,6,1,2)}}};
BV_P.castle[2]=Q=>bvCastle(Q);
// larger halls get a race roof crest too (reuses bvHouse decoration); extra banners per race
const _bvHall14=bvHall;
bvHall=function(Q,cap){_bvHall14(Q,cap);const r=Q.race;if(!r)return;const F=Q.F,W=Q.w,col=r==='orc'?'#c2271d':r==='elf'?'#4f9a45':'#d8a838';
 for(const bx of [3,W-5]){F(OUT,bx-1,16,4,12);F(col,bx,17,2,10);F(wbShd?wbShd(col,-40):col,bx+1,17,1,10);F(col,bx,17,2,1)}};

// ===================== v15: Buildings part 2 — race yard props for workshops, farms, mines, ports =====================
const WB_WK={bvFarm:'farm',bvGranary:'granary',bvLumber:'lumber',bvQuarry:'quarry',bvSmith:'smith',bvMarket:'market',bvBarracks:'barracks',bvHospital:'hospital',bvMine:'mine',bvHarbor:'harbor',bvFactory:'factory',bvDepot:'depot',bvPower:'power',bvLab:'lab',bvGarage:'garage',bvAirport:'airport'};
for(const fn in WB_WK){const o=window[fn];if(typeof o!=='function')continue;const kind=WB_WK[fn];window[fn]=function(Q,a){Q.kind=kind;return o.call(this,Q,a)}}
for(const k in BV_P){const f=BV_P[k][2],nm=Object.keys(WB_WK).find(n=>typeof f==='function'&&f.name===n||false);if(nm)BV_P[k][2]=Q=>window[nm](Q)}
function wbProp(g,r,kind,px,py,era){ // px = left x, py = ground row (bottom); all rects outlined
 const f=(c,dx,dy,w=1,h=1)=>{g.fillStyle=c;g.fillRect(px+dx,py-dy-h+1,w,h)},O='#1a1410';
 const tech=era>=3;
 if(kind==='harbor'){const fc=r==='elf'?'#4f9a45':r==='dwarf'?'#e8b43a':'#c2271d';f(O,0,0,3,12);f('#6b4426',1,0,1,11);f(O,2,6,7,5);f(fc,3,7,5,3);f(wbShd(fc,40),3,9,5,1);
  if(r==='orc'){f('#f4efe0',4,8,2,1);f('#222',4,8,1,1)}if(r==='elf'){f('#f2a8c8',5,8,1,1)}if(r==='dwarf'){f('#4a4a50',5,8,1,2)}return}
 if(r==='elf'){
  if(kind==='farm'){f(O,0,0,7,8);f('#6b4426',0,0,1,6);f('#6b4426',6,0,1,6);f('#4f9a45',1,5,5,2);f('#8fd060',2,6,3,1);f('#f2a8c8',2,5,1,1);f('#fff',4,6,1,1);f('#f2a8c8',5,5,1,1)}
  else if(kind==='mine'||kind==='quarry'){f(O,0,0,8,8);for(const [dx,h,c] of [[0,4,'#3fb8b0'],[2,7,'#7ff0e0'],[5,5,'#3fb8b0']]){f(c,dx+1,0,2,h);f('#d8fff8',dx+1,h-1,1,1)}}
  else if(kind==='smith'||tech){f(O,0,0,6,8);f('#8a8a90',1,0,4,2);f('#cfe8ff',2,2,2,3);f('#fff',2,4,1,1);f('#9fd0ff',3,3,1,2)}
  else{f(O,0,0,7,10);f('#6a4a2a',3,0,1,5);f('#4f9a45',1,4,5,4);f('#8fd060',2,6,2,1);f('#f2a8c8',1,5,1,1);f('#f2a8c8',5,7,1,1);f('#fff',4,5,1,1)}
 }else if(r==='dwarf'){
  if(kind==='farm'){f(O,0,0,8,7);f('#e8e0d0',1,0,2,3);f('#c2271d',0,3,4,2);f('#fff',1,4,1,1);f('#e8e0d0',5,0,2,2);f('#c2271d',4,2,4,2);f('#fff',6,3,1,1)}
  else if(kind==='mine'||kind==='quarry'){f(O,0,0,9,7);f('#7a4a2a',1,1,7,3);f('#a8683a',1,3,7,1);f('#f0c64a',2,4,2,1);f('#ffe27a',5,4,2,2);f('#4a4a50',1,0,2,1);f('#4a4a50',6,0,2,1)}
  else if(kind==='market'||kind==='harbor'){f(O,0,0,6,8);f('#8a5a30',1,0,4,6);f('#f0c64a',1,2,4,1);f('#f0c64a',1,4,4,1)}
  else{f(O,0,0,8,7);f('#4a4a50',2,0,4,2);f('#9aa0a6',0,2,8,2);f('#dfe4e8',1,3,5,1);f('#ff9a30',6,4,1,1)}
 }else{
  if(kind==='farm'){f(O,0,0,9,7);f('#8a5a3a',1,1,6,3);f('#6a4026',1,3,6,1);f('#f4efe0',6,3,3,1);f('#f4efe0',7,2,1,2);f('#222',2,3,1,1);f('#6b4426',1,0,1,1);f('#6b4426',6,0,1,1)}
  else if(kind==='mine'||kind==='quarry'){f(O,0,0,8,10);f('#5a4a3a',3,0,2,6);f('#f4efe0',1,6,6,3);f('#222',2,7,1,1);f('#222',5,7,1,1);f('#c2271d',0,5,8,1)}
  else if(kind==='smith'||kind==='barracks'||kind==='factory'){f(O,0,0,8,9);f('#4a3a30',1,0,6,3);f('#6a4a3a',0,3,8,1);f('#ff8a20',2,4,4,2);f('#ffd040',3,5,2,1);f('#ffd040',4,6,1,1)}
  else{f(O,0,0,6,12);f('#6b4a30',2,0,2,9);f('#f4efe0',1,8,4,3);f('#222',2,9,1,1);f('#222',4,9,1,1);f('#c2271d',1,5,4,1);f('#c2271d',1,3,4,1)}
 }}
const _bvT15=bvTrim;
bvTrim=function(Q){const r=Q.race;if(r&&Q.kind){const c=Q.c,w=c.width,h=c.height,d=Q.g.getImageData(0,0,w,h).data;let b=-1,rt=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>8){if(y>b)b=y;if(x>rt)rt=x}
  if(b>=0&&rt+9<w){const px=rt+2;wbProp(Q.g,r,Q.kind,px,b-1,Q.e|0)}}
 return _bvT15(Q)};

// ===================== v16: Technology & units — per-race ships, vehicles, planes =====================
const WB_TST={elf:3,dwarf:1,orc:0};
const WB_TC={elf:{hull:'#d9e6c4',rail:'#8fd060',sail:'#eef8e4',tint:'rgba(110,200,120,.10)',band:'#8fd060'},
 dwarf:{hull:'#4e5258',rail:'#e0b040',sail:'#c8c0a8',tint:'rgba(70,90,130,.14)',band:'#e0b040'},
 orc:{hull:'#4a3626',rail:'#b0b0a8',sail:'#8a2a22',tint:'rgba(70,15,10,.28)',band:'#c2271d'}};
const _cc16=cultCols;
cultCols=function(n){const C=_cc16(n),r=n._race;if(r&&WB_TC[r]){const t=WB_TC[r];C.hull=t.hull;C.rail=t.rail;C.sail=t.sail}return C};
function wbTechN(n){const r=wbNRace(n);if(r==='human'||!WB_TST[r]&&r!=='orc')return n;return Object.assign(Object.create(Object.getPrototypeOf(n)),n,{style:WB_TST[r],_race:r})}
function wbTechFin(s,n){const r=n._race;if(!r||!s||!s.c)return s;const t=WB_TC[r],c=s.c,g=c.getContext('2d'),w=c.width,h=c.height;
 g.globalCompositeOperation='source-atop';g.fillStyle=t.tint;g.fillRect(0,0,w,h);
 // race trim band across the lower body
 g.fillStyle=t.band;g.globalAlpha=.85;g.fillRect(0,Math.round(h*.62),w,1);g.globalAlpha=1;g.globalCompositeOperation='source-over';return s}
const _ss16=shipSprite,_vs16=vehSprite,_ps16=planeSprite;
shipSprite=function(kind,n,steam,cargo,v){const m=wbTechN(n);return wbTechFin(_ss16(kind,m,steam,cargo,v),m)};
vehSprite=function(type,n,cargo,v){const m=wbTechN(n);return wbTechFin(_vs16(type,m,cargo,v),m)};
planeSprite=function(n,jet,bomb,v){const m=wbTechN(n);return wbTechFin(_ps16(m,jet,bomb,v),m)};

// ===================== v17: Animals — outlined, detailed, animated wildlife =====================
MX_SP.rabbit={c:'#c9b89a',pred:0,b:[1,2,5,8,10,16]};MX_SP.fox={c:'#d8782a',pred:0,b:[3,4,11,12]};
const WB_AS=new Map();
function wbAniSpr(sp,col,fr){const key=sp+'|'+col+'|'+fr;let c=WB_AS.get(key);if(c)return c;
 const W=20,H=16,L=mkc(W,H),g=L.getContext('2d'),R=(k,x,y,w=1,h=1)=>{g.fillStyle=k;g.fillRect(x,y,w,h)},
  B=col,Lt=wbShd(col,34),D=wbShd(col,-36),Wh='#f1ece0',E='#15110d',gy=13,
  legs=(xs,h,wd,c1,c2)=>xs.forEach((x,i)=>{const sx=x+((i%2)?(fr?-1:1):(fr?1:-1))*(wd>1?0:1);R(i<2?c2:c1,sx,gy-h+1,wd,h)});
 if(sp==='deer'){legs([4,6,11,13],4,1,D,D);R(B,3,6,10,4);R(Lt,4,6,8,1);R(Wh,4,9,9,1);R(D,3,9,1,1);R(B,11,3,2,4);R(B,12,3,4,3);R(D,15,4,1,2);R(E,14,4,1,1);R(B,12,2,1,1);R('#e8d8a0',13,0,1,3);R('#e8d8a0',15,0,1,3);R('#e8d8a0',12,1,1,1);R('#e8d8a0',14,1,1,1);R(Wh,2,6,1,2);
  for(const [x,y] of [[6,7],[8,7],[10,7]])R(Lt,x,y,1,1)}
 else if(sp==='wolf'||sp==='fox'){const fx=sp==='fox';legs([5,7,11,13],fx?3:4,1,D,D);R(B,3,6,10,4);R(Lt,4,6,8,1);R(fx?Wh:Lt,4,9,9,1);R(B,11,4,3,4);R(B,13,5,3,3);R(fx?'#1a1410':D,15,6,2,2);R(Wh,13,7,2,1);R(sp==='wolf'?'#e04030':E,13,5,1,1);R(B,11,3,1,2);R(B,13,3,1,2);R(D,11,3,1,1);R(D,13,3,1,1);
  R(B,1,4,3,2);R(fx?Wh:Lt,0,3,2,2);R(D,2,5,2,1);R(D,3,6,1,3)}
 else if(sp==='boar'){legs([5,7,11,13],2,1,D,D);R(B,3,5,10,6);R(D,4,4,8,1);R(Lt,5,5,6,1);R(D,3,9,10,2);R(B,12,6,4,5);R(D,14,6,1,1);R('#e8a0a0',15,8,2,2);R('#2a1a14',16,8,1,1);R(Wh,15,10,1,1);R(Wh,13,10,1,1);R(E,13,7,1,1);R(D,12,5,2,2);R(D,2,6,1,3)}
 else if(sp==='bear'){legs([4,6,11,13],3,2,D,D);R(B,2,4,11,7);R(Lt,3,4,9,1);R(D,2,9,11,2);R(B,3,3,6,1);R(B,12,4,4,5);R('#c9a47a',14,6,3,3);R('#15110d',16,6,1,1);R(E,13,5,1,1);R(B,12,3,2,1);R(B,15,3,1,1);R(D,2,6,1,3)}
 else if(sp==='rabbit'){legs([4,7],2,1,D,D);R(B,3,8,7,4);R(Lt,4,8,5,1);R(Wh,3,11,6,1);R(B,9,6,4,4);R('#e8a0a0',12,7,1,1);R(E,11,7,1,1);R(B,9,3,1,4);R(B,11,3,1,4);R('#e8a0a0',9,4,1,2);R(Wh,1,9,2,2);R(D,5,12,3,1)}
 else{legs([4,6,11,13],4,1,D,D);R(B,3,6,10,4);R(B,11,3,2,4);R(B,12,3,3,3);R(E,13,4,1,1)}
 // outline
 const id=g.getImageData(0,0,W,H),d=id.data,A=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&d[(y*W+x)*4+3]>0,o=mkc(W,H),og=o.getContext('2d');og.fillStyle='#1a1410';
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!A(x,y)&&(A(x-1,y)||A(x+1,y)||A(x,y-1)||A(x,y+1)))og.fillRect(x,y,1,1);og.drawImage(L,0,0);
 o.gy=gy+1;WB_AS.set(key,o);return o}
function wbAniDraw(x0,y0,x1,y1){const t=performance.now();
 for(const a of ANI){if(a.x<x0||a.x>x1||a.y<y0||a.y>y1)continue;const info=ASUBS[a.sub]||MX_SP[a.sp],col=info.c||MX_SP[a.sp].c,mv=hyW(a.tx-a.x,a.ty-a.y)>.2,fr=mv?((t/160+a.x*3)|0)&1:0,s=wbAniSpr(a.sp,col,fr),sc=a.sp==='rabbit'?.036:a.sp==='bear'?.058:.05,w=s.width*sc,h=s.height*sc,fl=a.tx<a.x,bob=mv&&fr?.02:0;
  cx.fillStyle='rgba(0,0,0,.28)';cx.beginPath();cx.ellipse(a.x,a.y+.2,w*.34,.12,0,0,7);cx.fill();
  cx.save();cx.translate(a.x,a.y+.22-bob);if(fl)cx.scale(-1,1);cx.drawImage(s,-w/2,-s.gy*sc,w,h);cx.restore();
  if(a.hp<(MX_SP[a.sp]?20:20)*.6){cx.fillStyle='#19221f';cx.fillRect(a.x-.3,a.y-h*.85,.6,.07);cx.fillStyle='#d85d45';cx.fillRect(a.x-.28,a.y-h*.85+.01,.56*Math.max(0,a.hp/20),.05)}}}
// ---- spawn-tool icon ----
TOOL_ART.animal='<rect x="5" y="11" width="13" height="7" fill="#1a1410"/><rect x="6" y="11" width="11" height="6" fill="#b58a55"/><rect x="7" y="11" width="8" height="1" fill="#d8b078"/><rect x="6" y="16" width="11" height="1" fill="#f1ece0"/><rect x="15" y="6" width="6" height="6" fill="#1a1410"/><rect x="16" y="7" width="4" height="4" fill="#b58a55"/><rect x="19" y="8" width="1" height="1" fill="#15110d"/><rect x="16" y="2" width="1" height="5" fill="#e8d8a0"/><rect x="19" y="2" width="1" height="5" fill="#e8d8a0"/><rect x="6" y="18" width="2" height="4" fill="#1a1410"/><rect x="7" y="18" width="1" height="3" fill="#8a6a3a"/><rect x="15" y="18" width="2" height="4" fill="#1a1410"/><rect x="15" y="18" width="1" height="3" fill="#8a6a3a"/>';

// ===================== v18: Hotbar icons — hand-redrawn nature set + outline/bevel pass for every icon =====================
const WB_IP={
 pan:{rows:['....K.K.....','...KkKkK....','...KkKkKK...','.KKKkKkKKK..','.KkKKKKKKKK.','.KKKKKKKKKK.','..KKKKKKKKK.','..KKKKKKKKd.','...KKKKKKKd.','....KKKKKdd.','....dddddd..'],p:{K:'#f0d9a0',k:'#c9a86a',d:'#b08a4a'}},
 water:{rows:['.....LL.....','.....LB.....','....LBBB....','....LBBB....','...LBBBBB...','..LBBBBBBB..','..LBBWBBBD..','..BBBWBBBD..','..BBBBBBBD..','...BBBBBD...','....DDDD....'],p:{L:'#a8e0ff',B:'#3a8fd8',D:'#2a5fa8',W:'#e8f6ff'}},
 sand:{rows:['............','....sS......','...sSSS.....','..sSSSSS....','..sSSgSSd...','.sSSSSSSSd..','.sSSSSSgSdd.','sSSSgSSSSSdd','sSSSSSSSSSdd','dddddddddddd'],p:{S:'#ecd28a',s:'#f8e8b0',g:'#c9a85a',d:'#b8924a'}},
 dirt:{rows:['.....GG.....','....GgGG....','....gT......','....T.......','...DDDD.....','..DBBBBBD...','.DBBbBBBBD..','DBBBBBBbBBD.','DBbBBBBBBBDD','dddddddddddd'],p:{G:'#5fa83a',g:'#8fd060',T:'#4a7a2a',D:'#6f4e2e',B:'#9a7248',b:'#b88a58',d:'#4a3420'}},
 mountain:{rows:['......W.....','.....WWw....','....WWwww...','...WWgwggw..','..GGgGGgGgW.','.GGGgGGGGggw','GGGGGGdGGGGG','GGgGGGddGGGd','GGGGGdddGGdd','dddddddddddd'],p:{W:'#ffffff',w:'#dfe8f0',G:'#8a8f98',g:'#a9aeb6',d:'#5a5f68'}},
 forest:{rows:['..P....P....','.PPP..PPP.P.','PPlPP.PlPPP.','.PPPPPPPPPP.','PPPlPP.PPlPP','.PPPP..PPP..','..tt....tt..','..tt..tt.t..'],p:{P:'#2f7a3c',l:'#4fa85a',t:'#6a4426'}},
 tree:{rows:['...GGGGG....','..GLLGGGG...','.GLLLGGGGG..','.GLLGGGGGD..','GGLGGGGGGDD.','GGGGGGGGGDD.','.GGGGGGDDD..','..DDDDDD....','....tT......','....tT......','...ttTT.....'],p:{G:'#3e9a3a',L:'#7fd05a',D:'#2a6a2e',t:'#8a5a30',T:'#6a4426'}},
 crop:{rows:['..Y..Y..Y...','.YyY.YyY.Y..','.YyY.YyY.Y..','..y...y..y..','.YyY.YyY.Yy.','..y...y..y..','..g...g..g..','..g...g..g..','.gg..gg..gg.','dddddddddddd'],p:{Y:'#f0d060',y:'#c9a030',g:'#5fa83a',d:'#6f4e2e'}},
 rain:{rows:['....CCCC....','..CCcCCCC...','.CcCCCCCCC..','CCCCCCCCCCC.','CCCCCCCCCCd.','.dddddddd...','..b..b..b...','.b..b..b....','..b..b..b...'],p:{C:'#aab6c8',c:'#d8e2f0',d:'#7a879a',b:'#4aa0e8'}},
 earthquake:{rows:['GGGGGGGGGGGG','GgGGGGGgGGGG','TTTTTTXTTTTT','BBBBBBXXBBBB','BBBBBXXBBbBB','BBbBBBXBBBBB','BBBBBXXBBBBB','BBBBBBXXBBbB','dddddXXddddd'],p:{G:'#5fa83a',g:'#8fd060',T:'#4a7a2a',B:'#9a7248',b:'#b88a58',d:'#6f4e2e',X:'#16110c'}}};
const WB_ORE={iron:{L:'#d8dde2',m:'#9aa4ae',d:'#626c78',S:'#f0f4f8'},gold:{L:'#fff0a0',m:'#f0c030',d:'#b8821c',S:'#ffffff'},coal:{L:'#6a6e78',m:'#34373f',d:'#181a20',S:'#9aa0b0'},copper:{L:'#f0a070',m:'#c8643a',d:'#8a3a20',S:'#7ad0a8'},silver:{L:'#f4f8ff',m:'#c0cad8',d:'#8794a8',S:'#ffffff'}};
const WB_ROCK=['............','....bbbb....','...bLLLbb...','..bLLSmmmb..','.bLmmmmmmmb.','.bmmmmSmmmd.','bmmmmmmmmmdd','bmSmmmmmmddd','.bddddddddd.','..bbbbbbbb..'];
const WB_G=new Map();
function wbRast(inner){const c=document.createElement('canvas');c.width=c.height=24;const g=c.getContext('2d');
 inner.replace(/<(rect|path)\b([^>]*?)\/?>/g,(m,tag,at)=>{const a={};at.replace(/([\w-]+)="([^"]*)"/g,(q,k,v)=>{a[k]=v});g.globalAlpha=a.opacity?+a.opacity:1;g.fillStyle=a.fill||'#000';
  if(tag==='rect')g.fillRect(+a.x||0,+a.y||0,+a.width,+a.height);else if(a.d)g.fill(new Path2D(a.d))});
 const d=g.getImageData(0,0,24,24).data,o=new Array(576).fill(null);for(let i=0;i<576;i++)if(d[i*4+3]>128)o[i]='rgb('+d[i*4]+','+d[i*4+1]+','+d[i*4+2]+')';return o}
function wbCells(rows,p){const o=new Array(576).fill(null),ox=Math.floor((12-Math.max(...rows.map(r=>r.length)))/2),oy=12-rows.length-(rows.length<11?0:0);
 rows.forEach((r,y)=>{for(let x=0;x<r.length;x++){const c=p[r[x]];if(!c)continue;for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){const X=(x+ox)*2+dx,Y=(y+Math.max(0,Math.floor((12-rows.length)/2+.5)))*2+dy;if(X<24&&Y<24)o[Y*24+X]=c}}});return o}
function wbShadeCol(col,k){const m=col.match(/\d+/g).map(Number);return'rgb('+m.map(v=>Math.max(0,Math.min(255,Math.round(v+k)))).join(',')+')'}
function wbHexRgb(h){if(h[0]!=='#')return h;const n=h.length===4?h.slice(1).split('').map(c=>parseInt(c+c,16)):[1,3,5].map(i=>parseInt(h.substr(i,2),16));return'rgb('+n.join(',')+')'}
function wbFinish(cells){ // 24x24 -> 28x28 with 2px outline + edge bevel; returns svg rect string
 const S=28,OUTc='#15110c',g=new Array(S*S).fill(null);
 for(let y=0;y<24;y++)for(let x=0;x<24;x++){const c=cells[y*24+x];if(c)g[(y+2)*S+x+2]=wbHexRgb(c)}
 const at=(x,y)=>x>=0&&y>=0&&x<S&&y<S?g[y*S+x]:null,out=g.slice();
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){if(g[y*S+x])continue;let hit=false;for(let dy=-2;dy<=2&&!hit;dy++)for(let dx=-2;dx<=2;dx++){if(Math.abs(dx)+Math.abs(dy)>2)continue;if(at(x+dx,y+dy)){hit=true;break}}if(hit)out[y*S+x]=OUTc}
 // bevel: lighten top/left silhouette edge, darken bottom/right (1px), only against outline/transparent
 const fin=out.slice(),isE=(x,y)=>{const v=out[y*S+x];return !v||v===OUTc};
 for(let y=1;y<S-1;y++)for(let x=1;x<S-1;x++){const c=g[y*S+x];if(!c)continue;
  if(isE(x,y-1)||isE(x-1,y))fin[y*S+x]=wbShadeCol(c,26);else if(isE(x,y+1)||isE(x+1,y))fin[y*S+x]=wbShadeCol(c,-30)}
 let s='';for(let y=0;y<S;y++){let x=0;while(x<S){const c=fin[y*S+x];if(!c){x++;continue}let e=x+1;while(e<S&&fin[y*S+e]===c)e++;s+='<rect x="'+x+'" y="'+y+'" width="'+(e-x)+'" height="1" fill="'+c+'"/>';x=e}}return s}
for(const id of Object.keys(TOOL_ART)){try{let cells;
  if(WB_IP[id])cells=wbCells(WB_IP[id].rows,WB_IP[id].p);
  else if(WB_ORE[id]){const P=WB_ORE[id];cells=wbCells(WB_ROCK,{b:'#15110c',L:P.L,m:P.m,d:P.d,S:P.S})}
  else cells=wbRast(TOOL_ART[id]);
  TOOL_ART[id]=wbFinish(cells)}catch(e){console.warn('icon',id,e)}}
toolSvg=function(id){return '<svg viewBox="0 0 28 28" aria-hidden="true" shape-rendering="crispEdges">'+(TOOL_ART[id]||'')+'</svg>'};
document.querySelectorAll('#tabs [data-tab]').forEach(b=>{const t=TABS.find(q=>q[0]===b.dataset.tab);if(t&&t[2]&&TOOL_ART[t[2]])b.innerHTML=toolSvg(t[2])});

// ===================== v19: Fire & effects — animated flames, embers, smoke, scorch, explosions, selection ring, tracers, rain =====================
const WB_FL=[],WB_PT=[];
function wbHash2(a,b){let h=(Math.imul(a|0,374761393)+Math.imul(b|0,668265263))|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295}
function wbFlame(x,y,s,seed,t){ // x,y = base centre in world units; s = size multiplier
 const u=.075*s,H=Math.round(11+2*Math.sin(t/110+seed)),MW=7,layers=[['#b01e14',1],['#f0661a',.74],['#ffbe30',.5],['#fff2a8',.24]];
 cx.fillStyle='rgba(255,120,30,.16)';cx.beginPath();cx.ellipse(x,y+.05,.55*s,.22*s,0,0,7);cx.fill();
 for(let k=0;k<layers.length;k++){const [col,f]=layers[k];cx.fillStyle=col;const hh=Math.max(2,Math.round(H*(k===0?1:f+.1)));
  for(let i=0;i<hh;i++){const fr=i/hh,w=Math.max(1,Math.round(MW*f*Math.pow(1-fr,.65)*(.8+.2*Math.sin(t/85+seed*2+i*.9)))),sw=Math.round(Math.sin(t/150+seed+i*.4)*fr*1.6),px=-Math.floor(w/2)+sw;
   cx.fillRect(x+px*u,y-(i+1)*u,w*u,u+.002)}}
 // tongue flickers off the top
 const tg=Math.round(Math.sin(t/70+seed*3)*1.5);cx.fillStyle='#f0661a';cx.fillRect(x+(tg-3)*u,y-(H+1)*u,u,u*2);cx.fillStyle='#ffbe30';cx.fillRect(x+(tg+2)*u,y-(H-1)*u,u,u*2)}
function wbEmit(x,y,k){if(WB_PT.length>500)return;
 if(k==='e')WB_PT.push({x,y,vx:(Math.random()-.5)*.012,vy:-.012-Math.random()*.02,l:40+Math.random()*30,m:70,t:'e'});
 else WB_PT.push({x,y,vx:(Math.random()-.5)*.008+.004,vy:-.008-Math.random()*.01,l:60+Math.random()*40,m:100,t:'s'})}
function wbFlameAdd(x,y,life,s){if(WB_FL.length<500)WB_FL.push({x,y,l:life,m:life,s:s||1,sd:Math.random()*100})}
const _powfire19=POW.fire;
POW.fire=function(x,y,b,f){_powfire19(x,y,b,f);const n=2+Math.round(b*2.2);for(let i=0;i<n;i++){const a=Math.random()*6.28,d=Math.sqrt(Math.random())*b,px=x+Math.cos(a)*d,py=y+Math.sin(a)*d,k=(py|0)*W+(wrapXf(px)|0);if(px>=0&&py>=0&&px<W&&py<H&&ter[k]>=2&&ter[k]!==5)wbFlameAdd(px,py+.3,160+Math.random()*260,.8+Math.random()*.5)}};
const _powrain19=POW.rain;POW.rain=function(x,y,b){_powrain19(x,y,b);for(const f of WB_FL)if(hyW(dX(f.x,x),f.y-y)<b+1.5)f.l=Math.min(f.l,12)};
const _powsp19=POW.sponge;if(_powsp19)POW.sponge=function(x,y,b){_powsp19(x,y,b);for(const f of WB_FL)if(hyW(dX(f.x,x),f.y-y)<b+1.5)f.l=0};
const _tick19=tick;tick=function(){_tick19();for(let i=WB_FL.length-1;i>=0;i--){const f=WB_FL[i];f.l-=(mxWx&&mxWx.rain)?4:1;if(f.l<=0)WB_FL.splice(i,1);else if(f.l>f.m*.5&&Math.random()<.004&&WB_FL.length<400){const a=Math.random()*6.28,px=f.x+Math.cos(a)*1.2,py=f.y+Math.sin(a)*1.2,k=(py|0)*W+(wrapXf(px)|0);if(px>0&&py>0&&px<W&&py<H&&ter[k]===3&&(typeof MX_SCORCH==='undefined'||!MX_SCORCH.has(k)))wbFlameAdd(px,py,f.m*.6,f.s*.9)}}};
const _gen19=gen;gen=function(){WB_FL.length=0;WB_PT.length=0;return _gen19.apply(this,arguments)};
function wbScorchDraw(x0,y0,x1,y1){for(const k of MX_SCORCH){const i=k%W,j=(k/W)|0;if(i<x0||i>x1||j<y0||j>y1)continue;
  cx.fillStyle='rgba(22,15,9,.55)';cx.fillRect(i,j,1,1);const h=wbHash2(i,j);cx.fillStyle='rgba(8,5,3,.55)';cx.fillRect(i+(h*.5),j+(wbHash2(j,i)*.5),.3,.25);cx.fillRect(i+.5+(h*.4),j+.45+(wbHash2(i+7,j)*.4),.25,.3);
  if(h<.4){cx.fillStyle='rgba(170,160,150,.45)';cx.fillRect(i+wbHash2(i,j+3)*.8,j+wbHash2(i+5,j)*.8,.14,.12)}}}
function wbFxDraw(x0,y0,x1,y1){const t=performance.now();
 for(const f of WB_FL){if(f.x<x0||f.x>x1||f.y<y0||f.y>y1)continue;const k=Math.min(1,f.l/40,(f.m-f.l)/30+.3);wbFlame(f.x,f.y,f.s*(.55+.45*k),f.sd,t);if(Math.random()<.05)wbEmit(f.x+(Math.random()-.5)*.3,f.y-.5*f.s,'e');if(Math.random()<.025)wbEmit(f.x,f.y-.9*f.s,'s')}
 for(const p of P){if(!(p.burn>0)||p.hp<=0||p.x<x0||p.x>x1||p.y<y0||p.y>y1)continue;wbFlame(p.x,p.y-.15,.7,p.x*7,t);if(Math.random()<.12)wbEmit(p.x,p.y-.7,'e');if(Math.random()<.05)wbEmit(p.x,p.y-.9,'s')}
 for(let i=WB_PT.length-1;i>=0;i--){const q=WB_PT[i];q.x+=q.vx;q.y+=q.vy;q.l--;if(q.l<=0){WB_PT.splice(i,1);continue}if(q.t==='s'){q.vx*=.99;q.vy*=.995}
  if(q.x<x0||q.x>x1||q.y<y0||q.y>y1)continue;const a=q.l/q.m;
  if(q.t==='e'){cx.fillStyle=a>.5?'rgba(255,220,90,'+Math.min(1,a*1.4)+')':'rgba(255,120,40,'+a*1.5+')';cx.fillRect(q.x,q.y,.07,.07)}
  else{const sz=.14+(1-a)*.34;cx.fillStyle='rgba(70,66,64,'+a*.34+')';cx.fillRect(q.x-sz/2,q.y-sz/2,sz,sz)}}}
function wbDisc(x,y,r,col){if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(r))return;r=Math.max(0,r);if(r<=0)return;const u=Math.max(.14,r/6);cx.fillStyle=col;for(let j=-r;j<=r;j+=u)for(let i=-r;i<=r;i+=u)if(i*i+j*j<=r*r)cx.fillRect(x+Math.round(i/u)*u,y+Math.round(j/u)*u,u+.003,u+.003)}
function wbBoom(f){if(!f||!Number.isFinite(f.x)||!Number.isFinite(f.y)||!Number.isFinite(f.r)||!Number.isFinite(f.l))return;const mx=f.r>2?20:12,a=Math.max(0,Math.min(1,f.l/mx)),p=1-a,R=Math.max(0,f.r);
 if(R<=0)return;
 if(!f._s){f._s=1;for(let i=0;i<Math.min(22,6+R*3);i++){wbEmit(f.x+(Math.random()-.5)*R,f.y+(Math.random()-.5)*R*.6,'s')}for(let i=0;i<10;i++)wbEmit(f.x+(Math.random()-.5)*R*.6,f.y,'e')}
 cx.strokeStyle='rgba(255,240,205,'+(a*.7)+')';cx.lineWidth=.12+R*.03;cx.beginPath();cx.arc(f.x,f.y,Math.max(0,R*(.5+p*.95)),0,7);cx.stroke();
 const rr=Math.max(0,R*(.35+p*.75));wbDisc(f.x,f.y,rr,'rgba(60,48,42,'+a*.55+')');wbDisc(f.x,f.y,rr*.88,'rgba(200,40,20,'+a*.9+')');wbDisc(f.x,f.y,rr*.7,'rgba(255,120,24,'+a+')');wbDisc(f.x,f.y,rr*.48,'rgba(255,200,60,'+a+')');if(a>.35)wbDisc(f.x,f.y,rr*.24,'rgba(255,250,210,'+a+')');
 cx.fillStyle='rgba(255,180,50,'+a+')';for(let i=0;i<12;i++){const an=i/12*6.283+i*.7,d=R*(.8+p*1.3)*(.7+wbHash2(i,3)*.5);cx.fillRect(f.x+Math.cos(an)*d,f.y+Math.sin(an)*d*.8-p*.5*(i%3),.1,.1)}}
function wbTracer(t){const a=t[4]/5,hot=t[5]>2;cx.globalAlpha=Math.max(0,a);cx.strokeStyle=hot?'rgba(255,110,50,.5)':'rgba(255,230,150,.45)';cx.lineWidth=3/z;cx.beginPath();cx.moveTo(t[0],t[1]);cx.lineTo(t[2],t[3]);cx.stroke();
 cx.strokeStyle=hot?'#ffb070':'#fff6c8';cx.lineWidth=1.4/z;cx.beginPath();cx.moveTo(t[0],t[1]);cx.lineTo(t[2],t[3]);cx.stroke();cx.fillStyle=hot?'#fff0c0':'#ffffff';const s=2.4/z;cx.fillRect(t[2]-s/2,t[3]-s/2,s,s);cx.globalAlpha=1}
function wbSelRing(p,time){const pul=.5+.5*Math.sin((time||0)/220),bob=Math.round(Math.sin((time||0)/200)*2)/8;
 cx.lineWidth=.14;cx.strokeStyle='rgba(20,14,8,.7)';cx.beginPath();cx.ellipse(p.x,p.y+.4,.66+pul*.06,.32+pul*.03,0,0,Math.PI*2);cx.stroke();
 cx.setLineDash([.2,.14]);cx.lineDashOffset=-(time||0)/900;cx.lineWidth=.09;cx.strokeStyle='rgba(255,236,140,'+(.8+.2*pul)+')';cx.beginPath();cx.ellipse(p.x,p.y+.4,.66+pul*.06,.32+pul*.03,0,0,Math.PI*2);cx.stroke();cx.setLineDash([]);
 const ay=p.y-1.55+bob,u=.1;for(let i=0;i<4;i++){const w=(4-i)*2-1;cx.fillStyle='#15110c';cx.fillRect(p.x-(w+2)*u/2,ay+i*u-u*.5,(w+2)*u,u*1.2)}
 for(let i=0;i<4;i++){const w=(4-i)*2-1;cx.fillStyle=i===0?'#fff0a0':'#ffd23c';cx.fillRect(p.x-w*u/2,ay+i*u,w*u,u)}}
const _dpw19=drawPow;drawPow=function(){_dpw19();if(typeof mxWx==='undefined'||!mxWx.rain)return;const t=performance.now(),vw=cv.width/z,vh=cv.height/z,sl=(mxWx.wind||0)*.2;
 cx.fillStyle='rgba(30,50,90,.10)';cx.fillRect(cam.x,cam.y,vw,vh);
 for(let i=0;i<110;i++){const px=cam.x+(((i*53.17+t*.004*sl*30)%vw)+vw)%vw,py=cam.y+((i*97.3+t*.035+i*13)%vh);cx.fillStyle='rgba(140,185,255,.8)';cx.fillRect(px,py,.07,.28);cx.fillStyle='rgba(225,240,255,.9)';cx.fillRect(px,py+.2,.07,.08)}
 for(let i=0;i<30;i++){const ph=((t*.0025+i*.37)%1),px=cam.x+((i*71.3)%vw),py=cam.y+((i*131.7)%vh);cx.strokeStyle='rgba(200,225,255,'+(.55*(1-ph))+')';cx.lineWidth=.05;cx.beginPath();cx.ellipse(px,py,.08+ph*.3,.04+ph*.15,0,0,7);cx.stroke()}};
// ---- fire tool icon (re-processed with outline/bevel) ----
TOOL_ART.fire=wbFinish(wbCells(['....Y.......','....YO......','...YOO..Y...','...YOOY.OY..','..YOYYOOOY..','..OOYWYOOO..','.ROOYWWYOOR.','.ROOYWWYOOR.','.RROOYYOORR.','..RRROOORR..','...RRRRRR...'],{R:'#b01e14',O:'#f0661a',Y:'#ffbe30',W:'#fff2a8'}));

// ===================== v20: Nation overlays — WorldBox-style territory fills, borders and kingdom banners =====================
function wbOvTile(d,i,n,own,x,y,b){const o=own[i],lt=v=>Math.min(255,v+46);
 const nb=(dx,dy)=>{const X=x+dx,Y=y+dy;return X>=0&&Y>=0&&X<W&&Y<H?own[Y*W+X]:-1};
 if(b){let foe=false;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const q=nb(dx,dy);if(q>0&&q!==o){foe=true;break}}
  d[i*4]=foe?Math.round(n.rgb[0]*.7):lt(n.rgb[0]);d[i*4+1]=foe?Math.round(n.rgb[1]*.7):lt(n.rgb[1]);d[i*4+2]=foe?Math.round(n.rgb[2]*.7):lt(n.rgb[2]);d[i*4+3]=240;return}
 let inner=false;for(const [dx,dy] of [[2,0],[-2,0],[0,2],[0,-2],[1,1],[-1,-1],[1,-1],[-1,1]]){if(nb(dx,dy)!==o){inner=true;break}}
 d[i*4]=n.rgb[0];d[i*4+1]=n.rgb[1];d[i*4+2]=n.rgb[2];d[i*4+3]=inner?150:((x+y)&1?78:56)}
function wbPlate(text,sx,sy,size,css,rgb,opt){opt=opt||{};const u=Math.max(2,Math.round(size/9)),f=`bold ${size}px "Trebuchet MS",sans-serif`;cx.font=f;const tw=Math.ceil(cx.measureText(text).width),pad=u*3,em=opt.emblem?u*7:0,
  w=tw+pad*2+em,h=size+u*4,x0=Math.round(sx-w/2),y0=Math.round(sy-h/2),O='#15110c',R=(c,x,y,ww,hh)=>{cx.fillStyle=c;cx.fillRect(Math.round(x),Math.round(y),Math.round(ww),Math.round(hh))};
 cx.textAlign='center';cx.textBaseline='middle';
 R('rgba(0,0,0,.35)',x0+u,y0+u*1.5,w,h);
 // outlined, corner-notched plate
 R(O,x0+u,y0,w-u*2,h);R(O,x0,y0+u,w,h-u*2);
 R('#3b392c',x0+u,y0+u,w-u*2,h-u*2);R('#3b392c',x0+u,y0+u,w-u*2,(h-u*2)/2);R('#2a281f',x0+u,y0+h/2,w-u*2,h/2-u);
 R('#6a6850',x0+u*2,y0+u,w-u*4,Math.max(1,u/2));
 R(css,x0+u,y0+h-u*2,w-u*2,u);R(shadeC(css,.6),x0+u,y0+h-u,w-u*2,u*.6);
 if(em){const ex=x0+u*2,ey=y0+u*2,es=h-u*4;R(O,ex-u*.5,ey-u*.5,es+u,es+u);R(css,ex,ey,es,es);R('rgba(255,255,255,.28)',ex,ey,es,es/3);R('rgba(0,0,0,.28)',ex,ey+es*.66,es,es/3);
  const c=Math.round(es/2);R('#fff4c8',ex+c-u/2,ey+u,u,es-u*2);R('#fff4c8',ex+u,ey+c-u/2,es-u*2,u)}
 cx.lineJoin='round';cx.lineWidth=Math.max(3,size/4);cx.strokeStyle='rgba(14,12,8,.9)';const tx=x0+pad+em+tw/2,ty=y0+h/2-u*.3;cx.strokeText(text,tx,ty);cx.fillStyle=opt.fill||'#fff';cx.fillText(text,tx,ty);
 if(opt.tail){const cxp=Math.round(sx);for(let i=0;i<3;i++){R(O,cxp-u*(3-i)-u*.5,y0+h+i*u,u*(3-i)*2+u,u);R(css,cxp-u*(3-i)+u*.5,y0+h+i*u,u*(3-i)*2-u,u)}R(O,cxp-u,y0+h+u*3,u*2,u)}}
// patch label sites

// ===================== v21: Hotbar reorganised into themed tabs/groups =====================
{const T=id=>TABS.find(t=>t[0]===id),by=(a)=>a.filter(i=>TOOL_ART[i]);
 const seedOrder=['seed_generic','seed_meadow','seed_clover','seed_forest','seed_birch','seed_maple','seed_autumn','seed_taiga','seed_tundra','seed_jungle','seed_savanna','seed_desert','seed_swamp','seed_rockland'];
 T('world')[3]=[['pan'],['water','sand','dirt','mountain'],['shovelup','shoveldown'],['rain','sponge']];
 T('races')[3]=[['human'],['animal'],['name','rally']];
 T('nature')[3]=[['tree','forest','crop'],['iron','coal','copper','silver','gold','uranium','oil']];
 const nat=T('nature'),idx=TABS.indexOf(nat);
 TABS.splice(idx+1,0,['biomes','Biomes','seed_meadow',[seedOrder,['seed_celestial','seed_infernal','seed_singularity','seed_paradox']]],
  ['civ','Civilization','library',[['bonfire','well','statue','library']]]);
 const pw=T('powers');pw[1]='Divine';pw[2]='light';pw[3]=[['light','bloodrain','lootrain'],['plague','zombie','magnet'],['monolith']];
 TABS.splice(TABS.indexOf(pw)+1,0,['destroy','Destruction','bomb',[['bomb','tnt','grenade','landmine'],['fire','earthquake','vortex'],['tsar','antimatter','infinity'],['kill']]]);
 // anything not placed anywhere goes to a catch-all group in Destruction so no tool is lost
 const placed=new Set(TABS.flatMap(t=>(t[3]||[]).flat()));const lost=TOOLS.map(t=>t[0]).filter(i=>!placed.has(i)&&!['pan'].includes(i));
 if(lost.length)T('destroy')[3].push(lost);
 $('tabs').innerHTML=TABS.filter(t=>t[0]!=='powers').map(t=>`<button class="tab${t[0]==curTab?' on':''}" data-tab="${t[0]}" title="${t[1]}">${t[2]?toolSvg(t[2]):DOTS}</button>`).join('')}
// ---- distinct biome-seed icons: a little terrain patch showing each biome's look ----
{const F={
 round:['....gGG.....','...gGGGG....','...GGGGGG...','....GGGG....','.....tt.....'],
 pine:['.....g......','....gGG.....','...gGGGG....','..gGGGGGG...','.....tt.....'],
 snow:['.....W......','....WGG.....','...WGGGG....','..WGGGGGG...','.....tt.....'],
 cactus:['.....G......','..G..Gg.....','..GG.G..G...','...GGG..G...','....GG.GG...'],
 acacia:['............','..GGGGGGGG..','.gGGGGGGGG..','.....tt.....','.....tt.....'],
 dead:['..t...t.....','...t.t..t...','....tt.t....','....tt......','....tt......'],
 palm:['..G.GGG.G...','...GGgGG....','....GtG.....','.....t......','.....t......'],
 flower:['............','..a....b....','....b..a....','..b.G..G.a..','...G..G..G..'],
 rock:['............','............','...rRR......','..rRRRr.....','.rRRRrRRR...'],
 crystal:['.....Q......','....QqQ...Q.','....QqQ..QqQ','..Q.QqQ..Qq.','.QqQ.Q......'],
 flame:['.....Y......','....YOY.....','...YOOOY....','...OROOR....','....RRR.....'],
 orb:['....qqq.....','...qQQQq....','...qQwQq....','...qQQQq....','....qqq.....'],
 sprout:['............','.....g......','....gGg.....','.....G......','.....G......'],
 clover:['............','...G.G......','..GGGGG.....','...G.G..G...','..G.GGGGG...']};
 const SD={ // id:[ground top, feature, palette]
  seed_generic:['#9a7248','sprout',{G:'#5fa83a',g:'#8fd060'}],
  seed_meadow:['#6fbf48','flower',{G:'#3f8a2a',a:'#ff7ab0',b:'#ffe05a'}],
  seed_clover:['#58b848','clover',{G:'#2f9a3a'}],
  seed_forest:['#3f8a3a','round',{G:'#256a2c',g:'#4fa84a',t:'#6a4426'}],
  seed_birch:['#8fc060','round',{G:'#a8d070',g:'#d8f0a0',t:'#ece8d8'}],
  seed_maple:['#7ab048','round',{G:'#d8481c',g:'#ff8a3a',t:'#6a4426'}],
  seed_autumn:['#b8803a','round',{G:'#e0902a',g:'#ffc84a',t:'#6a4426'}],
  seed_taiga:['#5a8a64','pine',{G:'#1f5a3c',g:'#3f8a5c',t:'#5a3a20'}],
  seed_tundra:['#e8f0f4','snow',{G:'#2f6a58',W:'#ffffff',t:'#5a3a20'}],
  seed_jungle:['#2f8a3a','palm',{G:'#1f9a3c',g:'#5fd05a',t:'#7a5a30'}],
  seed_savanna:['#c8b04a','acacia',{G:'#6a8a2a',g:'#9ab84a',t:'#6a4426'}],
  seed_desert:['#e6cc86','cactus',{G:'#3a9a4a',g:'#7ad070'}],
  seed_swamp:['#4f6a3a','dead',{t:'#4a3a2a'}],
  seed_rockland:['#8a8f98','rock',{r:'#6a6f78',R:'#b0b5bd'}],
  seed_celestial:['#e8e0ff','crystal',{Q:'#fff2a8',q:'#ffffff'}],
  seed_infernal:['#5a1e18','flame',{Y:'#ffe05a',O:'#ff8a20',R:'#c2271d'}],
  seed_singularity:['#4a3a66','orb',{q:'#2a1a44',Q:'#8a4ad8',w:'#e8c8ff'}],
  seed_paradox:['#6a4a98','orb',{q:'#2a3a88',Q:'#38c8d8',w:'#f0ffff'}]};
 const sh=(h,k)=>{const n=[1,3,5].map(i=>Math.max(0,Math.min(255,parseInt(h.substr(i,2),16)+k)));return'rgb('+n.join(',')+')'};
 for(const id in SD){if(!TOOL_ART[id])continue;const [top,feat,pal]=SD[id];
  const rows=F[feat].concat(['....TTTT....','..TTTtTTTT..','.TTTTTTTTTT.','SSSSSSSSSSSS','SSSSSSSSSSSS','dddddddddddd']);
  TOOL_ART[id]=wbFinish(wbCells(rows,Object.assign({T:sh(top,0),t:sh(top,-18),S:'#7a5a38',d:'#5a4028'},pal,feat==='dead'||feat==='round'||feat==='pine'||feat==='snow'||feat==='palm'||feat==='acacia'?{t:pal.t||'#5a3a20'}:{})))}
 document.querySelectorAll('#tabs [data-tab=biomes]').forEach(b=>b.innerHTML=toolSvg('seed_meadow'))}

let last=0,acc=0;function loop(t){const dt=Math.min(.05,(t-last)/1000);last=t;if(!paused){const popNow=typeof P!=='undefined'&&P?P.length:0;const loadFactor=popNow>=900?.28:popNow>=700?.38:popNow>=500?.52:popNow>=300?.72:1;acc+=dt*Math.min(28,6*2.6)*loadFactor;let count=0;const tickBudget=popNow>=900?1:2;while(acc>=1&&count<tickBudget){acc--;tick();count++}if(acc>2)acc=2}if(followP&&selP&&selP.hp>0){cam.x=selP.x-cv.width/z/2;cam.y=selP.y-cv.height/z/2}draw(t);if(selP&&t-lastPiT>250){lastPiT=t;renderPerson()}requestAnimationFrame(loop)}
function setView(m){viewMode=m;$('vw').textContent=m==='town'?' Town view':' Nation view';$('vw').classList.toggle('town',m==='town')}$('vw').onclick=()=>setView(viewMode==='nation'?'town':'nation');addEventListener('keydown',e=>{if((e.key==='v'||e.key==='V')&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))$('vw').click()});showTab('world');syncLt();gen();
if(typeof ResizeObserver!=='undefined'){
 const worldHost=$('st');
 if(worldHost){const worldResizeObserver=new ResizeObserver(()=>{resize()});worldResizeObserver.observe(worldHost)}
}
addEventListener('resize',resize,{passive:true});
log('Pick the human tool and click on dirt to place people.');requestAnimationFrame(loop);
/* ===== Warbox v22 patch layer ===== */
(function(){
// ---------- Settings panel alignment ----------
const st=document.createElement('style');st.textContent=`
#more.show{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:8px;align-items:stretch;padding:6px 8px}
#more>label,#more>button{box-sizing:border-box;min-height:50px;margin:0;width:100%;display:flex;font:inherit;font-size:11px;line-height:1.2;text-transform:uppercase;letter-spacing:.5px}
#more>label{flex-direction:column;justify-content:center;gap:4px;padding:5px 10px}
#more>button{flex-direction:row;align-items:center;justify-content:center;text-align:center;padding:5px 10px;cursor:pointer}
#more>label input[type=range],#more>label select{width:100%;box-sizing:border-box;margin:0}
#more>label select{height:24px;font-size:11px}
#dock:has(#more.show){height:min(48vh,310px)}
#panel:has(#more.show){overflow-y:auto;align-items:flex-start}
`;document.head.appendChild(st);
const more=$('more');
more.insertAdjacentHTML('beforeend','<label>Map type <select id="mapType" title="What New world / map size creates"><option value="random">Random world</option><option value="ocean">Blank ocean</option><option value="land">Blank land</option><option value="island">Small island</option></select></label><button id="blankBtn" title="Create an empty map of the chosen type and paint your own world">▢ New blank map</button>');

// ---------- Tools: shallow water ----------
TOOLS.push(['shallow','','Shallow water']);TT.shallow=1;TOOL_NAME.shallow='Shallow water';TOOL_NAME.water='Deep water';
const tint=(a,f,w)=>a.replace(/rgb\((\d+),(\d+),(\d+)\)/g,(m,r,g,b)=>'rgb('+[r,g,b].map(v=>Math.round(Math.min(255,v*f+w))).join(',')+')');
TOOL_ART.shallow=tint(TOOL_ART.water,1,28);TOOL_ART.water=tint(TOOL_ART.water,.62,0);
const wg=TABS.find(t=>t[0]==='world')[3][0];wg.splice(wg.indexOf('water')+1,0,'shallow');
showTab('world');

// ---------- Water depth (render-only; ter<2 logic untouched) ----------
let wd=null,wdW=0,wdH=0,wdTimer=0;
function buildDepth(){
 if(!wd||wdW!==W||wdH!==H){wd=new Uint8Array(W*H);wdW=W;wdH=H}
 const q=new Int32Array(W*H);let qh=0,qt=0;wd.fill(255);
 for(let i=0;i<W*H;i++)if(ter[i]>=2){wd[i]=0;q[qt++]=i}
 if(qt===0){wd.fill(40);return}
 while(qh<qt){const i=q[qh++],d=wd[i];if(d>=40)continue;const x=i%W,y=(i/W)|0;
  {const l=y*W+(x>0?x-1:W-1),r=y*W+(x<W-1?x+1:0);if(wd[l]===255){wd[l]=d+1;q[qt++]=l}if(wd[r]===255){wd[r]=d+1;q[qt++]=r}}
  if(y>0&&wd[i-W]===255){wd[i-W]=d+1;q[qt++]=i-W}if(y<H-1&&wd[i+W]===255){wd[i+W]=d+1;q[qt++]=i+W}}
 for(let i=0;i<W*H;i++)if(wd[i]===255)wd[i]=40;
}
const band=d=>d<=2?0:d<=4?1:d<=7?2:d<=11?3:4;
const ALPHA=[0,.10,.20,.31,.42];
const _dt=dt;
dt=function(x,y){_dt(x,y);if(x<0||y<0||x>=W||y>=H)return;const i=y*W+x,t=ter[i];if(t>=2||!wd||wdW!==W)return;
 let b=band(wd[i]);if(t===1)b=Math.min(b,1);
 // dither a tile's transition so bands blend instead of forming hard rings
 const hh=((x*7+y*13)&3);if(b>0&&b<4&&hh===0)b=Math.min(4,b+1);else if(b>1&&hh===1)b-=1;
 if(!b)return;tcx.fillStyle='rgba(6,22,80,'+ALPHA[b]+')';tcx.fillRect(x*T,y*T,T,T);
 if(b>=3&&((x*31+y*17)&15)===0){tcx.fillStyle='rgba(120,170,255,.18)';tcx.fillRect(x*T+1,y*T+2,2,1)}};
function redrawWater(){buildDepth();for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(ter[y*W+x]<2)dt(x,y)}
const _useRaw=useRaw;
useRaw=function(e,first){_useRaw(e,first);
 if(tool==='water'){const r=cv.getBoundingClientRect(),wx=wrapXf((e.clientX-r.left)/z+cam.x),wy=(e.clientY-r.top)/z+cam.y,br=+$('br').value;
  for(let y=Math.floor(wy-br)-1;y<=wy+br+1;y++)for(let xu=Math.floor(wx-br)-1;xu<=wx+br+1;xu++){const x=wrapXf(xu);if(y<0||y>=H)continue;const i=y*W+x;if(ter[i]>1)continue;let near=false;for(let dy=-2;dy<=2&&!near;dy++)for(let dx=-2;dx<=2;dx++){const a=wrapXf(x+dx),b2=y+dy;if(b2>=0&&b2<H&&ter[b2*W+a]>=2){near=true;break}}
   if(dX(x+.5,wx)**2+(y+.5-wy)**2<=br*br+4)ter[i]=near?1:0}}
 if(TT[tool]!==undefined){clearTimeout(wdTimer);wdTimer=setTimeout(()=>{buildDepth();redrawWater()},300)}};
// make existing handlers that captured useRaw by name still work
// ---------- Forest calming ----------
function regionVar(x,y){const i=(y|0)*W+(wrapXf(x)|0),B=BIO[biome[i]]||BIO[0],L=B.trees;if(!L||!L.length)return 0;
 const cx_=(x/9)|0,cy_=(y/9)|0;let h=((cx_*73856093)^(cy_*19349663))>>>0;h=(h^(h>>>13))*1274126177>>>0;let tot=0;for(const t of L)tot+=t[1];let r=(h%1000)/1000*tot;for(const t of L){r-=t[1];if(r<=0)return t[0]}return L[0][0]}
treeVarAt=function(x,y){const i=(y|0)*W+(wrapXf(x)|0);if(ter[i]!==3)return regionVar(x,y);const h=((x*2654435761)^(y*40503))>>>0;return h%100<82?regionVar(x,y):pickBiomeVariant(BIO[biome[i]]||BIO[0])};
function calmForests(){for(const t of trees){if(t.dead)continue;const h=((Math.floor(t.x*7)*2654435761)^(Math.floor(t.y*7)*40503))>>>0;if(h%100<82)t.v=regionVar(t.x,t.y)}treesDirty=true}
// ---------- Blank world ----------
function blankWorld(kind){
 ter.fill(0);biome.fill(0);resources.fill(0);resourceQty.fill(0);treeVariant.fill(0);resourceOffsetX.fill(0);resourceOffsetY.fill(0);siteQty.fill(0);siteMaxQty.fill(0);topography.fill(.5);
 trees=[];treeTile=new Map();treesDirty=true;
 if(kind==='land')ter.fill(3);
 else if(kind==='island'){const cx0=W/2,cy0=H/2,rx=W*.14,ry=H*.2;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const d=((x-cx0)/rx)**2+((y-cy0)/ry)**2,n=Math.sin(x*.21)*Math.cos(y*.17)*.12;const v=d+n;ter[y*W+x]=v<.8?3:v<1?2:v<1.5?1:0}}
 buildMountainPeaks();mountainLayerDirty=true;renderMountainLayer();
 buildDepth();for(let y=0;y<H;y++)for(let x=0;x<W;x++)dt(x,y);renderMountainLayer();
}
const _gen=gen;
gen=function(){_gen();const mt=$('mapType').value;if(mt!=='random')blankWorld(mt);else calmForests();buildDepth();for(let y=0;y<H;y++)for(let x=0;x<W;x++)dt(x,y);renderMountainLayer();
 if(mt!=='random')log('Blank map ready. Paint land, water, mountains and forests, then place people.')};
$('nw').onclick=gen;
$('blankBtn').onclick=()=>{if($('mapType').value==='random')$('mapType').value='ocean';gen()};
// ---------- Speech bubbles (clamped to viewport, wrapped, readable size) ----------
// v69: activity bubbles are spaced per frame so nearby villagers never get stacked labels.
const mxBubbleRects=[];
mxBubble=function(p,txt){
 if(!txt||!p)return;
 txt=String(txt);if(txt.length>34)txt=txt.slice(0,33)+'…';
 const fs=8.5/z, pad=fs*.65, gap=fs*.48;
 cx.save();cx.font=fs+'px "Press Start 2P",monospace';cx.textAlign='center';cx.textBaseline='alphabetic';cx.lineJoin='round';
 const w=cx.measureText(txt).width,half=w/2+pad;
 const left=cam.x+fs,right=cam.x+cv.width/z-fs;
 if(right-left<half*2){cx.restore();return}
 const X=Math.max(left+half,Math.min(right-half,p.x));
 // Try progressively higher lanes. A bubble is only drawn when its full text box
 // clears every bubble already placed this frame.
 const lanes=[1.15,1.9,2.65,3.4,4.15,4.9];
 let Y=0,chosen=null;
 for(const lift of lanes){
   const y=Math.max(cam.y+fs*1.6,p.y-lift);
   const r={l:X-half,r:X+half,t:y-fs*.95,b:y+fs*.28};
   if(!mxBubbleRects.some(q=>r.l<q.r+gap&&r.r>q.l-gap&&r.t<q.b+gap&&r.b>q.t-gap)){chosen=r;Y=y;break}
 }
 if(chosen){mxBubbleRects.push(chosen)}
 else {
   // Busy crowds: retain a faint hint only if it does not obscure an existing label.
   const y=Math.max(cam.y+fs*1.6,p.y-5.65),r={l:X-half,r:X+half,t:y-fs*.95,b:y+fs*.28};
   if(mxBubbleRects.some(q=>r.l<q.r+gap&&r.r>q.l-gap&&r.t<q.b+gap&&r.b>q.t-gap)){cx.restore();return}
   mxBubbleRects.push(r);Y=y;
 }
 cx.globalAlpha=chosen?.92:.38;cx.strokeStyle='rgba(8,12,20,.9)';cx.lineWidth=fs*.32;
 cx.strokeText(txt,X,Y);cx.fillStyle='#fff';cx.fillText(txt,X,Y);cx.restore()
};
const mxDrawPow69=drawPow;
drawPow=function(){mxBubbleRects.length=0;mxDrawPow69()};
window.wbRedrawWater=redrawWater;
// initial depth for the world generated before this patch loaded
buildDepth();for(let y=0;y<H;y++)for(let x=0;x<W;x++)dt(x,y);
})();

// ---------- v25: easier-to-read toolbar ----------
(function(){
const SH={pan:'Pan',human:'Human',name:'Name',water:'Deep',shallow:'Shallow',sand:'Sand',dirt:'Dirt',forest:'Forest',mountain:'Mountain',tree:'Tree',crop:'Crops',iron:'Iron',gold:'Gold',coal:'Coal',copper:'Copper',silver:'Silver',oil:'Oil',uranium:'Uranium',bomb:'Bomb',kill:'Erase',rally:'Rally',tnt:'TNT',landmine:'Mine',magnet:'Magnet',light:'Lightning',bloodrain:'Blood rain',plague:'Plague',tsar:'Tsar',infinity:'Infinity',grenade:'Grenade',antimatter:'Antimatter',zombie:'Zombie'};
const OV={seed_rockland:'Rock',shovelup:'Raise',shoveldown:'Lower',rain:'Rain',sponge:'Sponge',lootrain:'Loot rain',earthquake:'Quake',seed_generic:'Generic',seed_singularity:'Swamp+',elf:'Elf',dwarf:'Dwarf',orc:'Orc',animal:'Animals',bonfire:'Bonfire',monolith:'Monolith',fire:'Fire',vortex:'Vortex',tsar:'Tsar',infinity:'Infinity'};
const lab=id=>{if(OV[id])return OV[id];if(SH[id])return SH[id];if(id.indexOf('seed_')===0)return id.slice(5).replace(/^./,c=>c.toUpperCase());let n=(TOOL_NAME[id]||id).split(/[:(]/)[0].trim();return n.length>11?n.split(' ')[0]:n};
slot=function(id){return `<button class="slot${id==tool?' on':''}" data-t="${id}" aria-label="${TOOL_NAME[id]}" title="${TOOL_NAME[id]}">${toolSvg(id)}<span class="lb">${lab(id)}</span></button>`};
const st=document.createElement('style');st.textContent=`
#tb button.slot{width:80px;height:84px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;margin:0 2px}
#tb button.slot svg{width:46px;height:46px;flex:none;filter:drop-shadow(0 2px 0 rgba(0,0,0,.55))}
#tb button.slot .lb{position:relative;font:700 10px/1 system-ui,sans-serif;letter-spacing:.4px;text-transform:uppercase;color:#d9d9b8;max-width:72px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#tb button.slot.on .lb{color:#fff}
#tb button.slot.on::before{background:linear-gradient(#6a3426,#44211a)}
#tb .grp{gap:4px;padding:0 6px}
#panel{padding:8px 36px}
.tab{width:72px}
@media(max-width:700px){#tb button.slot{width:62px;height:70px}#tb button.slot svg{width:36px;height:36px}#tb button.slot .lb{font-size:9px;max-width:56px}}
`;document.head.appendChild(st);
{const g0=TABS.find(t=>t[0]==='world')[3];g0.forEach(g=>{const k=g.indexOf('shallow');if(k>=0)g.splice(k,1)});const g1=g0.find(g=>g.includes('water'));g1.splice(g1.indexOf('water')+1,0,'shallow')}
showTab(curTab||'world');
})();

// ---------- v27: presentation polish ----------
// ---- v28: pixel selects, behaviours ----
function mxPx(root){root.querySelectorAll('select:not([data-px])').forEach(sl=>{sl.dataset.px=1;sl.style.display='none';const b=document.createElement('button');b.className='pxsel';const upd=()=>b.textContent='< '+((sl.options[sl.selectedIndex]||{}).textContent||'')+' >';upd();const go=d=>{sl.selectedIndex=(sl.selectedIndex+d+sl.options.length)%sl.options.length;sl.dispatchEvent(new Event('change',{bubbles:true}));upd()};b.onclick=e=>{e.preventDefault();go(1)};b.oncontextmenu=e=>{e.preventDefault();go(-1)};sl.after(b);sl.addEventListener('change',upd)})}
try{const mo=$('more');mxPx(mo);new MutationObserver(()=>mxPx(mo)).observe(mo,{childList:true,subtree:true})}catch(e){}
function stepA(a,v){const d=hyW(a.tx-a.x,a.ty-a.y);if(d<.1)return;const nx=a.x+(a.tx-a.x)/d*v,ny=a.y+(a.ty-a.y)/d*v;if(walk(nx,ny)){a.x=nx;a.y=ny}else{a.tx=a.x;a.ty=a.y}}
const _mat=mxAniTick;mxAniTick=function(){_mat();if(day%2)return;for(const a of ANI){if(a.hp<=0)continue;const sp=MX_SP[a.sp];let bd=1e9,bt=null;
 if(sp.pred){for(const o of ANI){if(o===a||o.hp<=0||MX_SP[o.sp].pred)continue;const d=(dX(o.x,a.x))**2+(o.y-a.y)**2;if(d<bd){bd=d;bt=o}}
  if(bt&&bd<64){a.tx=bt.x;a.ty=bt.y;stepA(a,.09);if(bd<.5){bt.hp-=10;if(bt.hp<=0)a.hp=Math.min(a.hp+6,40)}}}
 else{let thr=null;bd=30;for(const p of P){if(p.hp<=0)continue;const d=(dX(p.x,a.x))**2+(p.y-a.y)**2;if(d<bd){bd=d;thr=p}}
  for(const o of ANI){if(!MX_SP[o.sp].pred)continue;const d=(dX(o.x,a.x))**2+(o.y-a.y)**2;if(d<bd){bd=d;thr=o}}
  if(thr){const dx=dX(a.x,thr.x),dy=a.y-thr.y,m=hyW(dx,dy)||1;a.tx=a.x+dx/m*6;a.ty=a.y+dy/m*6;stepA(a,.12)}
  else if(R()<.03){let bn=null;bd=100;for(const o of ANI){if(o===a||o.sp!==a.sp)continue;const d=(dX(o.x,a.x))**2+(o.y-a.y)**2;if(d>4&&d<bd){bd=d;bn=o}}if(bn){a.tx=bn.x+(R()-.5)*2;a.ty=bn.y+(R()-.5)*2}}}}};
const _stp=stepP;stepP=function(p){_stp.apply(this,arguments);if(p.hp>0&&!p.isMoving&&!p.isWorking&&day%3===0&&(mxNight>.4||(p.id||0)%3===0)){for(const s of MXB){if(s.t!=='bonfire'||s.n!==p.n)continue;const dx=dX(s.x,p.x),dy=s.y-p.y,d=hyW(dx,dy);if(d>1.4&&d<12){const nx=p.x+dx/d*.04,ny=p.y+dy/d*.04;if(walk(nx,ny)){p.x=nx;p.y=ny;p.isMoving=true}}break}}};
// ---- v28 title screen ----
(function(){
const css=document.createElement('style');css.textContent=`
#vig{position:fixed;inset:0;pointer-events:none;z-index:3;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 58%,rgba(6,10,24,.38) 100%)}
#title{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:#6ec6ff;transition:opacity .35s}
#title.gone{opacity:0;pointer-events:none}
#tcv{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated}
#title .card{position:relative;width:min(470px,92vw);text-align:center;color:#f1e6b8;padding:24px 22px 20px;background:#2b2c22;border:4px solid #000;box-shadow:inset 0 0 0 4px #4d4f3d,0 8px 0 #0008}
#title h1{margin:0;font:400 38px/1 var(--px);letter-spacing:2px;color:#ffd65a;text-shadow:0 4px 0 #a8402f,0 8px 0 #000}
#title .sub{margin:20px 0 16px;font:400 8px/1.4 var(--px);letter-spacing:1px;color:#aeb08f}
#title .lab{font:400 8px var(--px);color:#d9d9b8;text-align:left;margin:12px 0 6px}
#title .seg{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
#title .seg button{height:38px;font:400 8px var(--px);color:#f1e6b8;background:#3c3e32;border:3px solid #000;box-shadow:inset 0 3px 0 #5a5c48,inset 0 -3px 0 #25261c;cursor:pointer;border-radius:0}
#title .seg button.on{background:#e4a43b;color:#2b1a05;box-shadow:inset 0 3px 0 #ffd98a,inset 0 -3px 0 #a8702a}
#title .seg button:hover{filter:brightness(1.15)}
#tGo{margin-top:18px;width:100%;height:56px;font:400 16px var(--px);letter-spacing:3px;color:#fff;background:#e4483b;border:4px solid #000;box-shadow:inset 0 4px 0 #ff8f7c,inset 0 -4px 0 #a8281c,0 4px 0 #000;cursor:pointer;border-radius:0}
#tGo:hover{filter:brightness(1.12)}#tGo:active{transform:translateY(3px);box-shadow:inset 0 4px 0 #ff8f7c,inset 0 -4px 0 #a8281c,0 1px 0 #000}
#title .tip{margin-top:14px;font:400 7px/1.8 var(--px);color:#8d8f73}`;document.head.appendChild(css);
const v=document.createElement('div');v.id='vig';document.body.appendChild(v);
const seg=(id,a)=>'<div class="seg" id="'+id+'">'+a.map((o,i)=>'<button data-v="'+o[0]+'"'+(i===(id==='tSize'?1:0)?' class="on"':'')+'>'+o[1]+'</button>').join('')+'</div>';
const t=document.createElement('div');t.id='title';t.innerHTML='<canvas id="tcv" width="192" height="108"></canvas><div class="card"><h1>WARBOX</h1><div class="sub">PIXEL REALMS &amp; LIVING FORESTS</div><div class="lab">MAP</div>'+seg('tMap',[['random','RANDOM'],['ocean','OCEAN'],['land','LAND'],['island','ISLAND']])+'<div class="lab">WORLD SIZE</div>'+seg('tSize',[['320x180','SMALL'],['480x270','MEDIUM'],['640x360','LARGE'],['800x450','HUGE']])+'<button id="tGo">PLAY</button><div class="tip">SCROLL: ZOOM - RIGHT DRAG: PAN<br>PLACE 10+ PEOPLE TO FOUND A NATION</div></div>';
document.body.appendChild(t);
const sel={tMap:'random',tSize:'480x270'};
t.querySelectorAll('.seg').forEach(s=>s.onclick=e=>{const b=e.target.closest('button');if(!b)return;s.querySelectorAll('button').forEach(x=>x.classList.remove('on'));b.classList.add('on');sel[s.id]=b.dataset.v});
const tc2=$('tcv'),g=tc2.getContext('2d');let alive=true,T=0;
function scene(){if(!alive)return;T++;const W=192,H=108;
 const sky=['#4fa3e8','#62b4f0','#78c3f6','#92d2fa','#b0e0fc','#d2eefd'];sky.forEach((c,i)=>{g.fillStyle=c;g.fillRect(0,i*10,W,11)});
 g.fillStyle='#fff6b0';g.fillRect(150,14,12,12);g.fillStyle='#ffe566';g.fillRect(152,16,8,8);
 g.fillStyle='#fff';for(let i=0;i<5;i++){const x=((T*.15+i*50)%(W+40))-30,y=10+i*9;g.fillRect(x,y,24,5);g.fillRect(x+4,y-3,14,4);g.fillStyle='#dcecf8';g.fillRect(x,y+4,24,1);g.fillStyle='#fff'}
 g.fillStyle='#6d8aa8';for(let x=0;x<W;x+=2){g.fillRect(x,56-Math.abs(Math.sin(x*.05)*14+Math.sin(x*.13)*5),2,40)}
 g.fillStyle='#3a8f4a';for(let x=0;x<W;x+=2){g.fillRect(x,66-Math.abs(Math.sin(x*.04+1)*9),2,40)}
 g.fillStyle='#2a6fc0';g.fillRect(0,72,W,H-72);for(let y=72;y<H;y+=4)for(let x=(y*7)%12;x<W;x+=12){g.fillStyle=((x+T/8|0)+y)%5?'#3a82d6':'#8cc4f4';g.fillRect(x,y,3,1)}
 g.fillStyle='#e8d08a';g.fillRect(20,84,70,8);g.fillRect(14,88,82,6);g.fillStyle='#4aa04a';g.fillRect(24,80,62,5);
 for(const [x,h] of [[30,12],[44,16],[60,11],[76,14]]){g.fillStyle='#6a4a2a';g.fillRect(x,80-h/2,2,h/2+2);g.fillStyle='#2f7a3a';g.fillRect(x-4,72-h/2,10,7);g.fillStyle='#43a64f';g.fillRect(x-3,70-h/2,8,4)}
 g.fillStyle='#8a5a30';g.fillRect(100+((T/6)%6|0),96,16,3);g.fillStyle='#f4ecd0';g.fillRect(107+((T/6)%6|0),84,1,12);g.fillRect(108+((T/6)%6|0),85,8,9);
 requestAnimationFrame(scene)}scene();
$('tGo').onclick=()=>{const m=sel.tMap,sz=sel.tSize;$('mapType').value=m;
 if(sz!==$('worldSize').value){$('worldSize').value=sz;$('worldSize').onchange()}else if(m!=='random')gen();
 paused=false;$('pl').textContent='Ⅱ';$('pl').classList.add('on');alive=false;t.classList.add('gone');setTimeout(()=>t.remove(),400)};
paused=true;try{$('pl').textContent='';$('pl').classList.remove('on')}catch(e){}
})();

// ---- v28b: ambient life, building shadows, pixel labels ----
(function(){
const BD=[],BF=[],cols=['#ffd24a','#ff7aa8','#9ad6ff','#ffffff'];
for(let i=0;i<7;i++)BD.push({x:R()*W,y:R()*H,vx:.02+R()*.02,vy:(R()-.5)*.01,s:R()*9});
for(let i=0;i<16;i++)BF.push({x:R()*W,y:R()*H,a:R()*6,c:cols[i%4],k:99});
const _dp9=drawPow;drawPow=function(){_dp9();const t=performance.now(),x0=cam.x-2,y0=cam.y-2,x1=cam.x+cv.width/z+2,y1=cam.y+cv.height/z+2;
 for(const b of BD){b.x+=b.vx;b.y+=b.vy+Math.sin(t/900+b.s)*.004;if(b.x>W+4){b.x=-4;b.y=R()*H}
  if(b.x<x0||b.x>x1||b.y<y0||b.y>y1)continue;const f=((t/140+b.s)|0)&1;
  cx.fillStyle='rgba(0,0,0,.16)';cx.fillRect(b.x,b.y+1.6,.5,.12);cx.fillStyle='#2a2a30';cx.fillRect(b.x,b.y,.2,.15);
  if(f){cx.fillRect(b.x-.25,b.y-.15,.25,.1);cx.fillRect(b.x+.2,b.y-.15,.25,.1)}else{cx.fillRect(b.x-.25,b.y+.1,.25,.1);cx.fillRect(b.x+.2,b.y+.1,.25,.1)}}
 for(const b of BF){b.a+=(R()-.5)*.5;const nx=b.x+Math.cos(b.a)*.03,ny=b.y+Math.sin(b.a)*.03;
  if(walk(nx,ny)){b.x=nx;b.y=ny;b.k=0}else{b.a+=2;if(++b.k>40){for(let i=0;i<30;i++){const px=R()*W,py=R()*H;if(walk(px,py)){b.x=px;b.y=py;break}}b.k=0}}
  if(b.x<x0||b.x>x1||b.y<y0||b.y>y1)continue;const f=((t/110+b.x*9)|0)&1;cx.fillStyle=b.c;
  if(f)cx.fillRect(b.x-.14,b.y-.5,.28,.1);else cx.fillRect(b.x-.06,b.y-.5,.12,.1);cx.fillStyle='#222';cx.fillRect(b.x-.02,b.y-.48,.04,.12)}
 for(const s of MXB){if(s.t!=='bonfire'||s.x<x0||s.x>x1||s.y<y0||s.y>y1)continue;
  for(let k=0;k<4;k++){const ph=((t/700)+k/4)%1,px=s.x+.05+Math.sin(ph*6+k)*.15,py=s.y-.9-ph*1.2,sz=.14+ph*.12;cx.fillStyle='rgba(190,190,190,'+(.35*(1-ph)).toFixed(2)+')';cx.fillRect(px,py,sz,sz)}}};
const _dbs=drawBuildingSprite;drawBuildingSprite=function(h,time){cx.save();cx.shadowColor='rgba(0,0,0,.32)';cx.shadowBlur=0;cx.shadowOffsetX=z*.16;cx.shadowOffsetY=z*.08;_dbs(h,time);cx.restore()};
})();
// ---- v28c: day/night, sound ----
var mxNight=0;
(function(){
const hud=document.createElement('div');hud.id='tod';hud.style.cssText='background:#33342a;border:3px solid #1b1c14;color:#f6e7a8;padding:7px 8px;font-size:8px;box-shadow:inset 0 0 0 2px #4b4d3c';$('top').appendChild(hud);
const _drw=draw;draw=function(t){_drw(t);const ph=(performance.now()/150000)%1,d=Math.sin(ph*Math.PI*2);mxNight=Math.max(0,Math.min(1,(-d+.15)/.6));
 if(mxNight>.01&&!window.RZ){cx.save();cx.setTransform(1,0,0,1,0,0);cx.fillStyle='rgba(12,22,70,'+(mxNight*.42).toFixed(3)+')';cx.fillRect(0,0,cv.width,cv.height);cx.globalCompositeOperation='lighter';
  for(const s of MXB){if(s.t!=='bonfire')continue;const x=(s.x-cam.x)*z,y=(s.y-cam.y)*z,r=z*5;cx.fillStyle='rgba(255,150,40,'+(.12*mxNight).toFixed(3)+')';for(let k=5;k>=1;k--){cx.beginPath();cx.arc(x,y,r*k/5,0,7);cx.fill()}}cx.restore()}
 const lb=mxNight>.5?'NIGHT':mxNight>.15?'DUSK':'DAY';if(hud.textContent!==lb)hud.textContent=lb};
let AC=null,snd=true;
function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();return AC}
function beep(f,d,type,v,t0){const a=ac();if(!a||!snd)return;const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+(t0||0);o.type=type||'square';o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(v||.04,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+d)}
document.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('button,.tab')){ac();beep(660,.06,'square',.03);beep(990,.05,'square',.02,.04)}},true);
const sc=[261.6,293.7,329.6,392,440,523.3,587.3,659.3];let step=0,mel=2;
setInterval(()=>{if(!snd||!AC||document.hidden)return;if(step%4===0)beep(sc[((step/4|0)%4)*2%8]/2,.5,'triangle',.03);if(Math.random()<.6){mel=Math.max(0,Math.min(7,mel+(Math.random()*3|0)-1));beep(sc[mel],.22,'square',.012)}step++},260);
const b=document.createElement('button');b.id='snd';b.textContent='SND ON';b.style.cssText='height:34px;padding:0 8px;font-size:8px;background:#33342a;border:3px solid #1b1c14;color:#f6e7a8;box-shadow:inset 0 0 0 2px #4b4d3c;cursor:pointer';b.onclick=()=>{snd=!snd;b.textContent=snd?'SND ON':'SND OFF'};$('top').appendChild(b);
})();

// ---- v29: Realm Ledger, world events, achievements and minimap ----
(function(){
const css=document.createElement('style');css.textContent=`
.g29{position:absolute;z-index:6;font-family:"Trebuchet MS",sans-serif;color:#f6e7a8;background:linear-gradient(160deg,rgba(44,46,36,.92),rgba(26,28,21,.94));border:3px solid #1b1c14;border-radius:8px;box-shadow:inset 0 0 0 2px #5a5c46,0 6px 18px rgba(0,0,0,.45);backdrop-filter:blur(3px)}
#led{right:8px;top:48px;width:190px;padding:8px 10px;font-size:11px;display:none}
#led.visible{display:block}
#led h4{margin:0 0 6px;font-size:10px;letter-spacing:2px;color:#ffcf6a;text-transform:uppercase}
#led div{display:flex;justify-content:space-between;padding:2px 0;border-bottom:1px dashed #4d4f3b}#led b{color:#fff}
#mm{left:10px;bottom:calc(var(--dh) + 12px);padding:4px}#mm canvas{position:static;display:block;width:176px;height:99px;cursor:pointer;image-rendering:pixelated;border-radius:4px}
#toast{left:50%;top:84px;transform:translate(-50%,-20px);padding:9px 18px;font-size:13px;opacity:0;transition:all .4s;pointer-events:none;text-align:center;white-space:nowrap;border-color:#e8b85d}
#toast.s{opacity:1;transform:translate(-50%,0)}#toast b{display:block;font-size:9px;letter-spacing:3px;color:#ffcf6a}
#ledgerToggle{height:34px;padding:0 8px;font-size:8px;background:#33342a;border:3px solid #1b1c14;color:#f6e7a8;box-shadow:inset 0 0 0 2px #4b4d3c;cursor:pointer}
#ledgerToggle.on{background:#e4483b;color:#fff}
@media(max-width:700px){#led{top:48px;right:8px;width:170px}#mm canvas{width:120px;height:68px}}
`;
document.head.appendChild(css);
const st=$('st'),mk=(id,h)=>{const d=document.createElement('div');d.id=id;d.className='g29';d.innerHTML=h;st.appendChild(d);return d};
const led=mk('led','<h4>Realm Ledger</h4><div>Souls<b id="l1"></b></div><div>Nations<b id="l2"></b></div><div>Highest era<b id="l3"></b></div><div>Cities<b id="l4"></b></div>');
const mm=mk('mm','<canvas id="mmc" width="176" height="99"></canvas>'),mc=$('mmc').getContext('2d');
const ledgerButton=document.createElement('button');ledgerButton.id='ledgerToggle';ledgerButton.textContent=' LEDGER';ledgerButton.title='Show or hide the Realm Ledger';$('top').appendChild(ledgerButton);
ledgerButton.onclick=()=>{const on=led.classList.toggle('visible');ledgerButton.classList.toggle('on',on)};
const toast=mk('toast','');let tq=[],tb=false;
function say(h,s){tq.push([h,s]);if(!tb)nt()}
function nt(){const q=tq.shift();if(!q){tb=false;return}tb=true;toast.innerHTML='<b>'+q[0]+'</b>'+q[1];toast.classList.add('s');setTimeout(()=>{toast.classList.remove('s');setTimeout(nt,450)},3200)}
let met=[],flash=0;
function land(){for(let i=0;i<60;i++){const x=R()*W,y=R()*H;if(walk(x,y))return[x,y]}return null}
// Ambient world events; these are autonomous simulation events, not player mana powers.
setInterval(()=>{if(paused||document.hidden||P.length<8)return;const r=R();
 if(r<.3){P.forEach(p=>p.hp=Math.min(p.mh||100,p.hp+60));say('Golden Age','A time of plenty heals the realm')}
 else if(r<.55){const l=land();if(l){say('Omen','A star falls from the heavens!');met.push({x:l[0]-14,y:l[1]-40,tx:l[0],ty:l[1],t:0})}}
 else if(r<.75){const l=land();if(l){for(const p of P)if(hyW(dX(p.x,l[0]),p.y-l[1])<12&&R()<.5)p.hp-=1.5;say('Outbreak','A mild illness passes through a distant village')}}
 else{for(let i=1;i<N.length;i++)if(N[i]&&N[i].stock)N[i].stock.food+=12;say('Bountiful Harvest','Granaries overflow in every nation')}},60000);
// Realm Ledger stats only; achievement tracking and achievement popups are disabled.
setInterval(()=>{
 const l=(i,v)=>$('l'+i).textContent=v;l(1,P.length);l(2,Math.max(0,N.length-1));l(3,ERAS[Math.max(0,...N.map(n=>n?n.era:0))]||'—');l(4,Hs.filter(h=>h.hp>0).length)
},1000);
// Minimap and cinematic ambient effects.
let lt=performance.now(),mt=0;
const _d=draw;draw=function(t){_d(t);const now=performance.now(),dt=(now-lt)/1000;lt=now;
 if((mt+=dt)>.25){mt=0;mc.drawImage(tc,0,0,176,99);const sx=176/W,sy=99/H;for(const h of Hs){const n=N[h.n||h.nid||0];mc.fillStyle=n&&n.css?n.css:'#fff';mc.fillRect(h.x*sx-1,h.y*sy-1,2,2)}
 mc.strokeStyle='#fff';mc.lineWidth=1;{const zz=window.RZ||z,vw=Math.min(W,cv.width/zz),x0=wrapXf(window.RZ?window.RCX:cam.x),bh=cv.height/zz*sy,by=(window.RZ?window.RCY:cam.y)*sy;mc.beginPath();if(x0+vw<=W){mc.rect(x0*sx,by,vw*sx,bh)}else{mc.moveTo(x0*sx,by);mc.lineTo(W*sx,by);mc.moveTo(x0*sx,by+bh);mc.lineTo(W*sx,by+bh);mc.moveTo(x0*sx,by);mc.lineTo(x0*sx,by+bh);mc.moveTo(0,by);mc.lineTo((x0+vw-W)*sx,by);mc.moveTo(0,by+bh);mc.lineTo((x0+vw-W)*sx,by+bh);mc.moveTo((x0+vw-W)*sx,by);mc.lineTo((x0+vw-W)*sx,by+bh)}mc.stroke()}}
 cx.setTransform(1,0,0,1,0,0);const w=cv.width,h=cv.height;
 cx.save();cx.scale(z,z);cx.translate(-cam.x,-cam.y);
 for(let i=met.length-1;i>=0;i--){const m=met[i];m.t+=dt*1.6;const k=Math.min(1,m.t),X=m.x+(m.tx-m.x)*k,Y=m.y+(m.ty-m.y)*k;
  for(let j=0;j<8;j++){cx.fillStyle=j%2?'rgba(255,120,30,'+(.8-j*.09)+')':'rgba(255,230,120,'+(.8-j*.09)+')';cx.fillRect(X-(m.tx-m.x)*j*.012,Y-(m.ty-m.y)*j*.012,1.6-j*.12,1.6-j*.12)}
  if(k>=1){boom(m.tx,m.ty,6);flash=.9;met.splice(i,1)}}
 for(let i=0;i<26;i++){const x=cam.x+R()*w/z,y=cam.y+R()*h/z;if(x>0&&y>0&&x<W&&y<H&&ter[(y|0)*W+(wrapXf(x)|0)]<2){cx.fillStyle='rgba(255,255,255,'+(.2+R()*.4)+')';cx.fillRect(x,y,.5,.15)}}
 cx.restore();
 if(!window.RZ){const ct=now/1000;for(let i=0;i<6;i++){const X=((ct*14+i*w/4)%(w+500))-250,Y=(i*h/5+Math.sin(ct*.1+i)*50+h*.1)%h,r=130+i*28;const g=cx.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,'rgba(5,15,35,.16)');g.addColorStop(1,'rgba(5,15,35,0)');cx.fillStyle=g;cx.fillRect(X-r,Y-r,2*r,2*r)}
 cx.globalCompositeOperation='soft-light';cx.fillStyle='rgba(255,190,110,.22)';cx.fillRect(0,0,w,h);cx.globalCompositeOperation='source-over';
 const v=cx.createRadialGradient(w/2,h/2,Math.min(w,h)*.45,w/2,h/2,Math.max(w,h)*.78);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,10,.5)');cx.fillStyle=v;cx.fillRect(0,0,w,h)}
 if(flash>.02&&!window.RZ){cx.fillStyle='rgba(255,245,220,'+flash+')';cx.fillRect(0,0,w,h);flash*=.88}};
document.title='Warbox — Space Age';
setTimeout(()=>say('Realm Ledger','Use the Ledger button to show or hide world statistics'),1500);
})();
// ---- v30: Globe view ----
/* person panel: keep scroll position across re-renders */
{const _rpS=renderPerson;let _lastSel=null;renderPerson=function(f){const el=$('pi'),st=selP===_lastSel?el.scrollTop:0;_lastSel=selP;_rpS(f);if(selP&&el.scrollTop!==st)el.scrollTop=st}}
/* ===== v35 SPACE UPDATE: rocketry, launch pads, satellites, GPS, orbit overlay ===== */
TECH_TREE.push(
{id:'rocketry',name:'Rocketry',branch:'Military',age:3,req:['aviation','engine'],effect:'military',desc:'Unlocks Space Administration and Spacecraft Factory',cost:{oil:12}},
{id:'spaceflight',name:'Spaceflight',branch:'Industry',age:3,req:['rocketry','computing'],effect:'industry',desc:'Unlocks Launch Pads and orbital launches',cost:{oil:15,copper:8}},
{id:'satellites',name:'Satellites',branch:'Industry',age:3,req:['spaceflight','electronics'],effect:'research',desc:'Spacecraft Factories build satellites',cost:{copper:10,silver:6}},
{id:'gps',name:'GPS Network',branch:'Diplomacy',age:3,req:['satellites'],effect:'trade',desc:'Four or more working satellites give a nation GPS',cost:{}}
);
Object.assign(SPECIAL_COST,{'Space Administration':{wood:12,stone:12,iron:12,gold:12,copper:6},'Spacecraft Factory':{stone:14,iron:16,copper:8,gold:10,oil:6},'Launch Pad':{stone:16,iron:14,gold:10,oil:8}});

/* ---------- building sprites (same procedural kit as every other building) ---------- */
function spDisc(F,x0,y0,r,col){for(let y=-r-1;y<=r+1;y++){const hw=Math.round(Math.sqrt(Math.max(0,(r+1)*(r+1)-y*y)));F(OUT,x0-hw,y0+y,hw*2+1,1)}for(let y=-r;y<=r;y++){const hw=Math.round(Math.sqrt(Math.max(0,r*r-y*y)));F(col,x0-hw,y0+y,hw*2+1,1)}}
function spWallMat(k){return k.mat==='plank'||k.mat==='timber'||k.mat==='plaster'?'plaster':k.mat==='marble'?'concrete':k.mat}
function bvSpaceAdmin(Q){const e=Q.e,F=Q.F,k=Q.k,mat=spWallMat(k),gl=mat==='glass';
 Q.wall(2,16,36,15,gl?'concrete':mat,gl?'#d0d6d8':'#dcdfd4');
 F(OUT,1,13,38,4);F('#8a9aa0',2,14,36,2);F(Q.nat,2,15,36,1);
 Q.band(5,19,30);Q.door(16,24,8,7,'glass');
 spDisc(F,9,7,6,'#eef2f4');F('#b9c4cc',11,4,3,7);F('#fff',6,4,2,2);F(OUT,3,13,13,1);
 F(OUT,31,-4,3,18);F('#cfd6da',32,-3,1,17);F('#d44b3f',31,-6,3,2);
 F(OUT,19,5,11,5);F('#dfe6ea',20,6,9,3);F('#9aa6ae',20,8,9,1);F(OUT,24,1,2,5);F('#d44b3f',24,0,2,1);F('#cfd6da',24,2,1,3);
 if(Q.n.style===0){F('#4a7a2a',2,27,2,4);F('#5f9a3a',4,29,2,2);F('#4a7a2a',34,26,3,5)}
 if(Q.n.style===3){F('#9fd0ff',17,18,6,1);F('#cfeaff',18,17,4,1)}
 Q.flag(14,0,6);Q.found(1,31,38,'#9a9a92')}
function bvSpacecraftFactory(Q){const F=Q.F,k=Q.k,mat=spWallMat(k);
 Q.wall(2,14,32,17,mat==='glass'?'concrete':mat,'#c9ccc4');
 F(OUT,1,11,34,4);F('#7d8890',2,12,32,2);F(Q.nat,2,13,32,1);
 F(OUT,9,16,18,15);F('#23262a',10,17,16,14);for(let j=19;j<31;j+=3)F('#3b3f44',10,j,16,1);
 F('#e8eaf0',16,17,4,14);F('#aeb8c4',19,17,1,14);F(Q.nat,16,22,4,2);F('#d44b3f',17,17,2,2);
 F('#e8c14a',10,17,16,1);
 F(OUT,36,0,8,32);F('#8a929a',37,1,6,30);for(let j=2;j<30;j+=4){F('#5a626a',37,j,6,1);F('#5a626a',38+(j/4%2)*2,j+1,1,3)}
 F(OUT,26,1,18,3);F('#e8b43a',27,2,16,1);F('#2b1d14',29,4,1,5);F('#cfd6da',28,9,3,2);
 F(OUT,4,6,4,8);F('#555a60',5,7,2,6);Q.smoke.push([6,5]);
 Q.found(1,31,44,'#8d8c84')}
function bvLaunchPad(Q){const F=Q.F;
 F(OUT,0,27,40,8);F('#7d7e78',1,28,38,6);F('#a8a9a1',1,28,38,1);F('#5a5b56',1,33,38,1);
 F('#23262a',13,29,14,4);for(let i=0;i<14;i+=4){F('#e8c14a',13+i,29,2,1)}
 F(OUT,3,-4,8,33);F('#c0392b',4,-3,6,31);for(let j=0;j<28;j+=4){F('#7a1f16',4,j,6,1);F('#7a1f16',5+(j/4%2)*3,j+1,1,3)}
 F(OUT,10,7,6,3);F('#d8d0c0',11,8,4,1);F(OUT,10,16,6,3);F('#d8d0c0',11,17,4,1);
 for(const mx of [31,37]){F('#cfd6da',mx,-2,1,29);F(Q.nat,mx-1,-4,3,2)}
 F(OUT,27,17,5,11);F('#e8eaf0',28,18,3,9);F('#aeb8c4',30,18,1,9);F(Q.nat,28,22,3,1);
 F(OUT,33,19,5,9);F('#e8eaf0',34,20,3,7);F('#aeb8c4',36,20,1,7);
 F('#d44b3f',5,-6,2,2);Q.smoke.push([20,24])}
Object.assign(BV_P,{spaceadmin:[40,36,bvSpaceAdmin],spacefactory:[46,40,bvSpacecraftFactory],launchpad:[40,36,bvLaunchPad]});

let spAC=null;function spBeep(f,d,type,v,t0){try{if(!spAC)spAC=new(window.AudioContext||window.webkitAudioContext)();const a=spAC,t=a.currentTime+(t0||0),o=a.createOscillator(),g=a.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(v||.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+d)}catch(e){}}
/* ---------- state ---------- */
const SP={fl:[],sats:[],deb:[],puf:[],orb:true,fol:false,hit:[],last:performance.now(),nid:1,ld:0},SPTP=Math.PI*2,SPS=new Map();
function spReset(){SP.fl.length=0;SP.sats.length=0;SP.deb.length=0;SP.puf.length=0;SP.nid=1}
const _genSp=gen;gen=function(){spReset();return _genSp.apply(this,arguments)};
function spVec(lon,lat){const c=Math.cos(lat);return[c*Math.sin(lon),Math.sin(lat),c*Math.cos(lon)]}
function spWorldLL(x,y){return[(x/W-.5)*SPTP,(.5-y/H)*Math.PI]}
function spLLWorld(lon,lat){return[((lon/SPTP+.5)%1+1)%1*W,(.5-lat/Math.PI)*H]}
function spPos(f){const c=Math.cos(f.th),s=Math.sin(f.th),u=f.u,v=f.v;return[u[0]*c+v[0]*s,u[1]*c+v[1]*s,u[2]*c+v[2]*s]}
function spProj(p,alt,sv){const r=1+alt;
 if(sv.flat){const lat=Math.asin(Math.max(-1,Math.min(1,p[1]))),lon=Math.atan2(p[0],p[2]),[wx,wy]=spLLWorld(lon,lat);let dx=wx-(cam.x+sv.w/z/2);dx-=Math.round(dx/W)*W;return{x:sv.w/2+dx*z,y:(wy-cam.y)*z-alt*sv.Rs,vis:true,nz:1}}
 const cp=Math.cos(sv.pit),sp=Math.sin(sv.pit),cy=Math.cos(sv.yaw),sy=Math.sin(sv.yaw),nx=p[0]*cy-p[2]*sy,z1=p[0]*sy+p[2]*cy,ny=p[1]*cp-z1*sp,nz=p[1]*sp+z1*cp;
 return{x:sv.w/2+nx*sv.Rs*r,y:sv.h/2-ny*sv.Rs*r,vis:!(nz<0&&nx*nx+ny*ny<1),nz}}
function spNat(n){return n.space||(n.space={rockets:0,sats:0,pr:0,ps:0,launched:0,auto:true,force:false,nextL:0})}
function spOrbN(n){let c=0;for(const s of SP.sats)if(s.n===n.id)c++;return c}

/* ---------- sprites ---------- */
function spPal(n){const st=(n.style|0)%4,r=typeof wbNRace==='function'?wbNRace(n):'human';
 const b=[['#e8e2c8','#bfb48c','#4a8a3a','#7a5230'],['#b8bcc2','#868b93','#5a6068','#3a3d44'],['#f0d060','#c19a2c','#c0392b','#c0392b'],['#f2f6fa','#c0cad6','#4a78c8','#7ad0ff']][st].slice();
 if(r==='elf')b[2]='#6fc05a';else if(r==='dwarf')b[2]='#7a6a58';else if(r==='orc')b[3]='#6b8e23';return b}
function spRocketSpr(n){const key='r'+n.id+'|'+n.style+'|'+n.rgb.join(',')+'|'+(typeof wbNRace==='function'?wbNRace(n):'');let c=SPS.get(key);if(c)return c;
 c=document.createElement('canvas');c.width=13;c.height=32;const g=c.getContext('2d'),[B,S,Fn,Tp]=spPal(n),O='#1a1410',nat='rgb('+n.rgb.join(',')+')',F=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
 const hw=y=>y<8?[0,1,1,2,2,2,3,3][y]:3;
 for(let y=0;y<28;y++){const h=hw(y);F(O,6-h-1,y,h*2+3,1)}
 for(let y=0;y<28;y++){const h=hw(y);F(y<5?Tp:B,6-h,y,h*2+1,1);if(y>=3)F(S,6+h-1,y,2,1);if(y>=9&&y<27)F('#fff',6-h+1,y,1,1)}
 F(nat,3,14,7,2);F(S,3,22,7,1);F(O,5,9,3,3);F('#79c4ee',6,10,1,1);F('#bfe8ff',5,10,1,1);
 F(O,0,22,3,7);F(Fn,1,23,2,5);F(O,10,22,3,7);F(Fn,10,23,2,5);
 F(O,4,28,5,3);F('#6b6f75',5,28,3,2);F('#3a3d44',5,30,3,1);
 SPS.set(key,c);return c}
function spUpperSpr(n){const key='u'+n.id+'|'+n.style+'|'+n.rgb.join(',')+'|'+(typeof wbNRace==='function'?wbNRace(n):'');let c=SPS.get(key);if(c)return c;
 const full=spRocketSpr(n);c=document.createElement('canvas');c.width=13;c.height=24;const g=c.getContext('2d');g.drawImage(full,0,0,13,20,0,0,13,20);
 g.fillStyle='#1a1410';g.fillRect(2,19,9,1);g.fillRect(4,20,5,3);g.fillStyle='#6b6f75';g.fillRect(5,20,3,2);g.fillStyle='#3a3d44';g.fillRect(5,22,3,1);SPS.set(key,c);return c}
function spBoosterSpr(n){const key='b'+n.id+'|'+n.style+'|'+n.rgb.join(',')+'|'+(typeof wbNRace==='function'?wbNRace(n):'');let c=SPS.get(key);if(c)return c;
 const full=spRocketSpr(n);c=document.createElement('canvas');c.width=13;c.height=13;const g=c.getContext('2d');g.drawImage(full,0,19,13,13,0,0,13,13);
 g.fillStyle='#1a1410';g.fillRect(2,0,9,1);g.fillStyle='#8a8f96';g.fillRect(3,1,7,1);g.fillStyle='#3a3d44';g.fillRect(4,1,1,1);g.fillRect(8,1,1,1);SPS.set(key,c);return c}
function spSatSpr(n){const key='s2'+n.id+'|'+n.style+'|'+n.rgb.join(',')+'|'+(typeof wbNRace==='function'?wbNRace(n):'');let c=SPS.get(key);if(c)return c;
 c=document.createElement('canvas');c.width=19;c.height=13;const g=c.getContext('2d'),[B,S,Fn,Tp]=spPal(n),O='#1a1410',nat='rgb('+n.rgb.join(',')+')',F=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
 for(const px of [0,12]){F(O,px,3,7,7);F(Fn,px+1,4,5,5);F(nat,px+1,6,5,1);F(S,px+3,4,1,5);F('rgba(255,255,255,.4)',px+1,4,5,1)}
 F(O,6,5,1,3);F(O,12,5,1,3);F('#6b6f75',6,6,1,1);F('#6b6f75',12,6,1,1);
 F(O,7,1,5,11);F(B,8,2,3,9);F(S,10,3,1,8);F('#fff',8,3,1,6);F(Tp,8,2,3,2);F(nat,8,7,3,1);F(O,8,5,3,1);F('#79c4ee',9,5,1,1);F(O,9,0,1,2);F(Tp,9,0,1,1);F('#6b6f75',8,10,3,1);
 SPS.set(key,c);return c}
/* ---------- flights ---------- */
function spStart(n,pad,payload,test){
 const[lon,lat]=spWorldLL(pad.x,pad.y+.15),u=spVec(lon,lat),e=[Math.cos(lon),0,-Math.sin(lon)],nv=[-Math.sin(lat)*Math.sin(lon),Math.cos(lat),-Math.sin(lat)*Math.cos(lon)],az=.3+R()*.9,sg=R()<.5?1:-1,ca=Math.cos(az),sa=Math.sin(az)*sg;
 const v=[e[0]*ca+nv[0]*sa,e[1]*ca+nv[1]*sa,e[2]*ca+nv[2]*sa],s=spNat(n),pf=test?0:Math.max(.04,.3-.05*s.launched-.06*(n.intelligence||1)),will=R()<pf;
 const f={n:n.id,nat:n,pad,u,v,th:0,alt:0,phase:test?'count':'fuel',day0:day,t:0,f:0,payload,test,trail:[],tt:0,altT:.12+R()*.16,thI:.8+R()*.5,wX:pad.x,wY:pad.y+.15,failF:will?(R()<.4?.05+R()*.07:.3+R()*.45):9,stg:false,cd:0};
 SP.fl.push(f);return f}
function spAsc(f,ff){return{alt:f.altT*Math.pow(ff,1.5),th:0}}
function spSatFrom(f){const n=f.nat,sats=SP.sats;
 if(sats.length>=400){const i=sats.findIndex(s=>s.n===n.id);sats.splice(i<0?0:i,1)}
 const s={n:n.id,nat:n,u:f.u,v:f.v,th:0,em:0,alt:f.altT,w:.42*Math.pow(1.12/(1+f.altT),1.5),d0:day,end:day+7000+R()*3000,id:SP.nid++};sats.push(s);return s}
function spBlast(f,big){const n=24;for(let i=0;i<n;i++)SP.deb.push({u:f.u,v:f.v,th:f.th,alt:f.alt,va:(R()-.3)*.05,thv:(R()-.5)*.08,life:1+R()*1.4,age:0,col:i%3?'#ff8a1c':i%3===1?'#ffd84a':'#cfd6da',kind:'spark'});
 SP.deb.push({u:f.u,v:f.v,th:f.th,alt:f.alt,va:0,thv:0,life:.5,age:0,col:'#fff',kind:'flash'})}
function spStep(sim){
 for(let i=SP.fl.length-1;i>=0;i--){const f=SP.fl[i],n=f.nat;for(let j=f.trail.length-1;j>=0;j--){f.trail[j].age+=sim;if(f.trail[j].age>3)f.trail.splice(j,1)}
  if(N[f.n]!==n||!Hs.includes(f.pad)){SP.fl.splice(i,1);continue}
  if(f.phase==='fuel'){if(day-f.day0>=4){f.phase='count';f.t=0}}
  else if(f.phase==='count'){f.t+=sim;const c=Math.ceil(5-f.t);if(c!==f.cd&&c>=1&&c<=5){f.cd=c;spBeep(520+(5-c)*70,.09,'square',.05)}
   if(f.t>=5){f.phase='ascent';f.t=0;f.tt=0;try{spBeep(90,1.2,'sawtooth',.09);mxShake=Math.max(mxShake,30)}catch(e){}log(n.name+' rocket lifts off!')}}
  else if(f.phase==='ascent'){f.t+=sim;const ff=Math.min(1,f.t/16),a=spAsc(f,ff);f.f=ff;f.alt=a.alt;f.th=a.th;
   f.tt+=sim;if(f.tt>.07){f.tt=0;f.trail.push({p:spPos(f),alt:f.alt,age:0});if(f.trail.length>90)f.trail.shift()}
   if(ff<.3&&R()<.9)SP.puf.push({u:f.u,wx:f.wX,wy:f.wY,ox:(R()-.5)*2.4,age:0,life:2.2+R()*1.6});
   if(!f.stg&&ff>=.42){f.stg=true;SP.deb.push({u:f.u,v:f.v,th:f.th,alt:f.alt,va:-.012,thv:.02,life:6,age:0,col:f.nat.css||'#ccc',nat:f.nat,rd:R()<.5?1:-1,kind:'booster'});for(let q=0;q<8;q++)SP.deb.push({u:f.u,v:f.v,th:f.th,alt:f.alt,va:(R()-.6)*.02,thv:(R()-.5)*.03,life:.5+R()*.5,age:0,col:q%2?'#ff8a1c':'#ffd84a',kind:'spark'});spBeep(300,.15,'square',.05)}
   if(ff>=f.failF){spBlast(f);spBeep(70,.7,'sawtooth',.1);SP.fl.splice(i,1);
    if(f.failF<.15){try{boom(f.wX,f.wY,2.2)}catch(e){}log(n.name+' rocket exploded on the Launch Pad!')}else log(n.name+' rocket was lost during ascent.');spNat(n).failed=(spNat(n).failed||0)+1;continue}
   if(ff>=1){if(f.payload){spSatFrom(f);spNat(n).launched++;log(n.name+' placed a satellite in orbit.');spBeep(880,.12,'square',.05);spBeep(1180,.2,'square',.05,.12)}f.phase='deploy';f.t=0;f.alt=f.altT;f.va=1.5*f.altT/16+.01}}
  else if(f.phase==='deploy'){f.t+=sim;f.va+=.015*sim;f.alt+=f.va*sim;if(f.alt>1.6||f.t>9)SP.fl.splice(i,1)}}
 for(const s of SP.sats){if(s.em!=null){s.em+=sim;if(s.em>9)s.em=null}const rm=s.em==null?1:Math.min(1,Math.max(0,(s.em-.6)/1.5));s.th+=s.w*rm*sim}
 for(let i=SP.deb.length-1;i>=0;i--){const d=SP.deb[i];d.age+=sim;d.th+=d.thv*sim;d.alt+=d.va*sim;if(d.kind!=='flash')d.va-=.02*sim;if(d.age>d.life||d.alt<=0&&d.kind!=='flash')SP.deb.splice(i,1)}
 for(let i=SP.puf.length-1;i>=0;i--){const p=SP.puf[i];p.age+=sim;if(p.age>p.life)SP.puf.splice(i,1)}}

/* ---------- daily simulation: factory output, auto launches, GPS ---------- */
function spaceTick(){
 if(day<SP.ld)spReset();SP.ld=day;
 for(let i=SP.sats.length-1;i>=0;i--){const s=SP.sats[i];if(N[s.n]!==s.nat){SP.sats.splice(i,1);continue}if(day>s.end){log(s.nat.name+' retired an old satellite.');SP.sats.splice(i,1)}}
 for(const n of N){if(!n||!n.cityCenter||!n.unlocked)continue;
  const s=spNat(n),st=n.stock,mine=t=>Hs.find(h=>h.n===n.id&&h.type===t&&h.stage>=2),adm=mine('Space Administration'),fac=mine('Spacecraft Factory'),pad=mine('Launch Pad');
  if(hasTech(n,'rocketry')&&adm&&fac&&(n.adults||n.civ||[]).length>=6){const sp=1+(hasTech(n,'computing')?.4:0)+(hasTech(n,'automation')?.6:0);
   if(s.rockets<3){s.pr+=sp;if(s.pr>=70&&st.iron>=6&&(st.oil||0)>=4&&(st.copper||0)>=2&&st.gold>=1){st.iron-=6;st.oil-=4;st.copper-=2;st.gold-=1;s.rockets++;s.pr=0;log(n.name+' built a rocket.')}}
   if(hasTech(n,'satellites')&&s.sats<3){s.ps+=sp;if(s.ps>=40&&(st.copper||0)>=4&&(st.silver||0)>=3&&st.gold>=2){st.copper-=4;st.silver-=3;st.gold-=2;s.sats++;s.ps=0;log(n.name+' built a satellite.')}}}
  const busy=SP.fl.some(f=>f.n===n.id);
  if(hasTech(n,'spaceflight')&&pad&&!busy){
   if(s.rockets>0&&s.sats>0&&(s.auto||s.force)&&day>=(s.nextL||0)&&spOrbN(n)<24){s.rockets--;s.sats--;s.force=false;s.nextL=day+25;spStart(n,pad,true,false);log(n.name+' is fuelling a rocket at its Launch Pad.')}
   else if(s.force){s.force=false;log(n.name+' needs a rocket and a satellite from its Spacecraft Factory first.')}}
  else if(s.force){s.force=false;log(n.name+' needs Spaceflight, a Launch Pad and a free pad to launch.')}
  if(day%30===0&&hasTech(n,'rocketry')&&adm&&n.en&&n.en.size&&R()<.3){const foes=SP.sats.filter(q=>n.en.has(q.n));if(foes.length){const t=foes[R()*foes.length|0];SP.sats.splice(SP.sats.indexOf(t),1);SP.deb.push({u:t.u,v:t.v,th:t.th,alt:t.alt,va:0,thv:0,life:.6,age:0,col:'#fff',kind:'flash'});log(n.name+' shot down a '+t.nat.name+' satellite!')}}
  let c=0;for(const q of SP.sats)if(q.n===n.id)c++;const was=n.gps&&n.gps.active;
  n.gps={sats:c,coverage:Math.min(1,c/12),active:hasTech(n,'gps')&&c>=4};
  if(n.gps.active&&!was)log(n.name+' GPS network is online.');
  if(n.gps.active&&day%10===0)n.ageProgress+=1}}
window.hasGPS=n=>!!(n&&n.gps&&n.gps.active);window.gpsCoverage=n=>n&&n.gps?n.gps.coverage:0;
const _tickSp=tick;tick=function(){_tickSp();spaceTick()};

/* ---------- Nation panel section ---------- */
function spacePanel(a){const s=spNat(a),has=t=>Hs.some(h=>h.n===a.id&&h.type===t&&h.stage>=2),g=a.gps||{sats:0,coverage:0,active:false};
 if(!hasTech(a,'rocketry')&&!s.launched&&!spOrbN(a))return'<h3>Space programme</h3><small>Research Rocketry to begin. Rocketry → Spaceflight → Satellites → GPS.</small>';
 const ck=b=>b?'✓':'✗';
 return`<h3>Space programme</h3><small>Space Admin ${ck(has('Space Administration'))} · Factory ${ck(has('Spacecraft Factory'))} · Launch Pad ${ck(has('Launch Pad'))}<br>Rockets ready ${s.rockets} · Satellites ready ${s.sats} · In orbit ${spOrbN(a)} · Launches ${s.launched||0} · Lost ${s.failed||0}<br>GPS: <b>${g.active?'Active':'Offline'}</b> · coverage ${Math.round(g.coverage*100)}%</small><div style="height:6px;background:#222;border:2px solid #111;margin:3px 0"><div style="height:100%;width:${Math.round(g.coverage*100)}%;background:${a.css}"></div></div><div class="actionrow"><button data-space="auto" class="${s.auto?'on':''}">Auto launch: ${s.auto?'ON':'OFF'}</button><button data-space="launch">Launch now</button></div>`}
$('nd').addEventListener('click',e=>{const b=e.target.closest('[data-space]');if(!b)return;const n=N[active];if(!n)return;const s=spNat(n);
 if(b.dataset.space==='auto')s.auto=!s.auto;else if(b.dataset.space==='launch')s.force=true;pnl(1)});
/* ---------- settings buttons ---------- */
(function(){const mk=(id,t,fn)=>{const b=document.createElement('button');b.id=id;b.textContent=t;const o=$('ores');if(o)b.className=o.className;b.onclick=fn;$('more').appendChild(b);return b};
 const ob=mk('orbBtn','Orbit rings: ON',()=>{SP.orb=!SP.orb;ob.textContent='Orbit rings: '+(SP.orb?'ON':'OFF')}),
  fb=mk('folBtn','Follow launches: OFF',()=>{SP.fol=!SP.fol;fb.textContent='Follow launches: '+(SP.fol?'ON':'OFF')});})();

/* ---------- orbit / launch overlay (drawn above the sphere, so objects live in the black space) ---------- */
const spc=document.createElement('canvas');spc.style.cssText='position:absolute;pointer-events:none';cv.parentNode.insertBefore(spc,cv.nextSibling);const sg=spc.getContext('2d');
const spTip=document.createElement('div');spTip.style.cssText='position:fixed;z-index:50;display:none;pointer-events:none;background:#24251d;color:#f6e7a8;border:3px solid #111;padding:5px 8px;font:11px monospace;white-space:pre';document.body.appendChild(spTip);
window.addEventListener('pointermove',e=>{if(e.target!==cv){spTip.style.display='none';return}const r=cv.getBoundingClientRect(),mx=(e.clientX-r.left)*cv.width/r.width,my=(e.clientY-r.top)*cv.height/r.height;let best=null,bd=14;
 for(const h of SP.hit){const d=Math.hypot(h.x-mx,h.y-my);if(d<bd){bd=d;best=h}}
 if(best){const s=best.s,n=s.nat,own=n.gps&&n.gps.active;spTip.textContent=n.name+' satellite #'+s.id+'\nLaunched day '+s.d0+'\nAltitude '+Math.round(s.alt*6371)+' km\nGPS: '+(own?'active':'offline')+' ('+spOrbN(n)+' in orbit)';spTip.style.left=e.clientX+14+'px';spTip.style.top=e.clientY+10+'px';spTip.style.display='block'}else spTip.style.display='none'},true);
function spFlame(g,u,big){const ps=Math.max(2,Math.round(u*1.4)),L=big?9+(Math.random()*4|0):5+(Math.random()*3|0);
 for(let r=0;r<L;r++){const hw=Math.max(0,Math.round(2.6-r*.28+(Math.random()-.5))),col=r<2?'#fff6c8':r<4?'#ffd84a':r<L-2?'#ff8a1c':'#d8431c';
  for(let c=-hw;c<=hw;c++){if(r>3&&Math.random()<.2)continue;g.fillStyle=col;g.fillRect(Math.round(c*ps-ps/2),Math.round((r+1)*ps),ps,ps)}}}
function spLift(P,alt,sv){if(!sv.flat)P.y-=alt*sv.Rs*Math.max(0,P.nz)}
function spRot(u,sv){return 0;const a=spProj(u,0,sv),b=spProj(u,.04,sv),dx=b.x-a.x,dy=b.y-a.y;return Math.hypot(dx,dy)>.3?Math.atan2(dx,-dy):0}
function spDrawTrail(g,f,sv){const tile=sv.Rs*SPTP/W,gs=Math.max(2,Math.round(tile*.14));for(const t of f.trail){const P=spProj(t.p,t.alt,sv);if(!P.vis)continue;spLift(P,t.alt,sv);const k=Math.min(1,t.age/3),sz=gs*(1+Math.floor(k*2));g.globalAlpha=.7*(1-k);g.fillStyle=k<.15?'#ffb347':k<.4?'#e8e0d0':'#b8b8b0';g.fillRect(Math.round(P.x/gs)*gs-sz/2,Math.round(P.y/gs)*gs-sz/2,sz,sz)}g.globalAlpha=1}
function spDrawRocket(g,f,sv,now){const n=f.nat,P0=spProj(spPos(f),f.alt,sv);if(!P0.vis)return;spLift(P0,f.alt,sv);
 const rot=spRot(f.u,sv),tile=sv.Rs*SPTP/W,h=Math.max(24,Math.min(110,tile*3)),u=h/32,sw=13*u,spr=f.stg?spUpperSpr(n):spRocketSpr(n),SH=spr.height,BY=f.stg?23:30,dep=f.phase==='deploy',k=dep?Math.min(1,f.t/1.2):0;
 g.save();g.translate(P0.x,P0.y);g.rotate(rot);g.imageSmoothingEnabled=false;
 if(dep)g.globalAlpha=Math.max(0,Math.min(1,1-(f.t-5)/3.5));
 if(f.phase==='ascent')spFlame(g,u,!f.stg);
 if(!k)g.drawImage(spr,-sw/2,-BY*u,sw,SH*u);
 else{g.drawImage(spr,0,9,13,SH-9,-sw/2,(9-BY)*u,sw,(SH-9)*u);
  for(const sd of[-1,1]){g.save();g.translate((sd<0?1-6.5:12-6.5)*u,(9-BY)*u);g.rotate(sd*k*1.15);g.drawImage(spr,sd<0?0:6,0,7,9,sd<0?-1*u:-6*u,-9*u,7*u,9*u);g.restore()}}
 g.restore();
 if(f.phase==='count'){const c=Math.max(1,Math.ceil(5-f.t));g.font='bold 14px monospace';g.textAlign='center';g.lineWidth=3;g.strokeStyle='#000';g.fillStyle='#ffe27a';g.save();g.translate(P0.x,P0.y);g.rotate(rot);g.strokeText('T-'+c,0,-h-8);g.fillText('T-'+c,0,-h-8);g.restore()}
 else if(f.phase==='fuel'){g.font='bold 11px monospace';g.textAlign='center';g.lineWidth=3;g.strokeStyle='#000';g.fillStyle='#9fd0ff';g.save();g.translate(P0.x,P0.y);g.rotate(rot);g.strokeText('FUELLING',0,-h-8);g.fillText('FUELLING',0,-h-8);g.restore()}}
function spMini(){const m=document.getElementById('mmc');if(!m)return;const g=m.getContext('2d'),sx=m.width/W,sy=m.height/H;for(const h of Hs){if(h.type!=='Launch Pad'||h.stage<2)continue;const n=N[h.n];g.fillStyle='#000';g.fillRect(h.x*sx-3,h.y*sy-3,6,6);g.fillStyle=n?n.css:'#fff';g.fillRect(h.x*sx-2,h.y*sy-2,4,4);g.fillStyle='#fff';g.fillRect(h.x*sx-.5,h.y*sy-2,1,4)}
 for(const f of SP.fl){if(f.phase!=='ascent')continue;g.fillStyle='#ffb347';g.fillRect(f.wX*sx-2,f.wY*sy-2,4,4)}}
function spLoop(now){requestAnimationFrame(spLoop);try{spMini()}catch(e){}
 const dt=Math.min(.1,(now-SP.last)/1000);SP.last=now;const sim=typeof paused!=='undefined'&&paused?0:dt;
 try{spStep(sim)}catch(e){console.warn('space step',e)}
 const sv=window.__sv,g=sg;
 if(spc.width!==cv.width||spc.height!==cv.height){spc.width=cv.width;spc.height=cv.height}
 spc.style.left=cv.offsetLeft+'px';spc.style.top=cv.offsetTop+'px';spc.style.width=cv.clientWidth+'px';spc.style.height=cv.clientHeight+'px';
 g.clearRect(0,0,spc.width,spc.height);SP.hit.length=0;if(!sv)return;
 if(SP.fol&&!sv.globe){const f=SP.fl.find(q=>q.phase==='ascent');if(f){const[lo,la]=[Math.atan2(spPos(f)[0],spPos(f)[2]),Math.asin(spPos(f)[1])],[wx,wy]=spLLWorld(lo,la);let dx=wx-(cam.x+cv.width/z/2);dx-=Math.round(dx/W)*W;cam.x+=dx*.06;cam.y+=(wy-(cam.y+cv.height/z/2))*.06}}
 const tile=sv.Rs*SPTP/W;
 // ground smoke
 for(const p of SP.puf){const k=p.age/p.life,P=spProj(p.u,0,sv);if(!P.vis)continue;const gs=Math.max(2,Math.round(tile*.12)),r=Math.max(gs,Math.round(tile*(.25+k*1.1)/gs)*gs);g.globalAlpha=.6*(1-k);g.fillStyle=k<.25?'#e8d8b8':'#d4d4cc';g.fillRect(Math.round((P.x+p.ox*tile*k*1.4)/gs)*gs-r,Math.round((P.y-k*tile*.2)/gs)*gs-r/2,r*2,r)}g.globalAlpha=1;
 // orbit rings, then back-of-planet satellites are hidden by the visibility test
 if(SP.orb&&!sv.flat&&sv.Rs<Math.max(sv.w,sv.h)*.75){let ringN=0;for(const s of SP.sats){if(ringN++>80)break;const col=s.nat.css||'#fff';g.strokeStyle=col;g.globalAlpha=.2;g.lineWidth=1;g.beginPath();let pen=false;
   for(let i=0;i<=48;i++){const a=i/48*SPTP,c=Math.cos(a),sn=Math.sin(a),P=spProj([s.u[0]*c+s.v[0]*sn,s.u[1]*c+s.v[1]*sn,s.u[2]*c+s.v[2]*sn],s.alt,sv);if(!P.vis){pen=false;continue}spLift(P,s.alt,sv);if(pen)g.lineTo(P.x,P.y);else g.moveTo(P.x,P.y);pen=true}g.stroke()}g.globalAlpha=1}
 for(const f of SP.fl){if(f.trail.length)spDrawTrail(g,f,sv)}
 for(const f of SP.fl)spDrawRocket(g,f,sv,now);
 // debris, boosters, sparks
 for(const d of SP.deb){const P=spProj(spPos(d),d.alt,sv);if(!P.vis)continue;spLift(P,d.alt,sv);const k=d.age/d.life;
  if(d.kind==='flash'){g.globalAlpha=1-k;g.fillStyle='#fff';g.beginPath();g.arc(P.x,P.y,Math.max(8,tile*1.4)*(.4+k),0,SPTP);g.fill();g.globalAlpha=1}
  else if(d.kind==='booster'){const hb=Math.max(24,Math.min(110,tile*3)),ub=hb/32,sp2=spBoosterSpr(d.nat);g.save();g.translate(P.x,P.y);g.rotate(d.age*1.3*d.rd);g.globalAlpha=1-Math.max(0,k-.7)/.3;g.imageSmoothingEnabled=false;g.drawImage(sp2,-6.5*ub,-6.5*ub,13*ub,13*ub);g.restore();g.globalAlpha=1}
  else{g.globalAlpha=Math.max(0,1-k);g.fillStyle=d.col;const ss=Math.max(2,tile*.18);g.fillRect(P.x,P.y,ss,ss);g.globalAlpha=1}}
 // satellites
 if(!sv.flat&&sv.Rs<Math.max(sv.w,sv.h)*.75)for(const s of SP.sats){const P=spProj(spPos(s),s.alt,sv);if(!P.vis)continue;spLift(P,s.alt,sv);const spr=spSatSpr(s.nat),px=Math.max(26,Math.min(60,sv.Rs*.12)),sc=Math.max(1,Math.round(px/19)),em=s.em!=null&&s.em<1.2?s.em/1.2:1,ww=19*sc*(.4+.6*em),hh=13*sc*(.4+.6*em),rt=spRot(s.u,sv),hh0=Math.max(13,Math.min(110,sv.Rs*SPTP/W*3)),lift=em<1?(1-em)*hh0*.55:0,drop=0;
  g.imageSmoothingEnabled=false;g.save();g.translate(Math.round(P.x),Math.round(P.y)-lift-drop);g.drawImage(spr,-ww/2,-hh/2,ww,hh);g.restore();
  if(Math.sin(now/260+s.id*1.7)>.93){g.fillStyle='#fff';g.fillRect(Math.round(P.x-ww/2)+sc,Math.round(P.y-hh/2)+2*sc,2*sc,sc);g.fillRect(Math.round(P.x-ww/2)+2*sc,Math.round(P.y-hh/2)+sc,sc,3*sc)}
  SP.hit.push({x:P.x,y:P.y,s})}}
requestAnimationFrame(spLoop);

(function(){
const S=380,gc=document.createElement('canvas');gc.width=gc.height=S;const gx=gc.getContext('2d'),img=gx.createImageData(S,S),u=new Uint32Array(img.data.buffer);
const wc=document.createElement('canvas'),wx=wc.getContext('2d',{willReadFrequently:true});let wd=null,wf=0,CL=null,clW=0;
const idx=[],NX=new Float32Array(S*S),NY=new Float32Array(S*S),NZ=new Float32Array(S*S),RR=S/2-1,TP=Math.PI*2;
for(let j=0;j<S;j++)for(let i=0;i<S;i++){const a=(i+.5-S/2)/RR,b=-(j+.5-S/2)/RR,q=a*a+b*b;if(q<1){const k=j*S+i;NX[k]=a;NY[k]=b;NZ[k]=Math.sqrt(1-q);idx.push(k)}}
const stars=[];for(let i=0;i<150;i++)stars.push([R(),R(),R()]);
let gOn=false,gz=.9,yaw=0,pit=.3,drag=null,block=0,gk=0,zS=5,zT=3.5,ex=0,ey=0,tx=0,ty=0,tlo=0,tla=0;const dn=d=>((d+Math.PI)%TP+TP)%TP-Math.PI;
const hint=document.createElement('div');hint.className='g29';hint.style.cssText='left:50%;transform:translateX(-50%);bottom:calc(var(--dh) + 12px);padding:6px 14px;font-size:11px;display:none;pointer-events:none';hint.textContent='Scroll out through the atmosphere into space · Drag to rotate';$('st').appendChild(hint);
const btn=document.createElement('button');btn.textContent=' GLOBE';btn.style.cssText='height:34px;padding:0 8px;font-size:11px;font-weight:bold;background:#33342a;border:3px solid #1b1c14;color:#f6e7a8;box-shadow:inset 0 0 0 2px #4b4d3c;cursor:pointer';$('top').appendChild(btn);
function altitudeName(){
 const a=gz;
 return 'ORBIT';
}
function ui(){hint.style.display=gOn?'block':'none';hint.textContent=gOn?altitudeName()+' · Scroll in to descend · Drag to rotate · Click to use your power · DRAG button: hold-and-drag powers':'Scroll out to reach orbit';rotBtn.style.display=gOn?'':'none';btn.style.background=gOn?'#e4483b':'#33342a';const p=$('pw'),l=$('led');if(p)p.style.display=gOn?'none':'';}
function enter(){document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));const a=(cam.x+cv.width/z/2)/W,b=(cam.y+cv.height/z/2)/H;if(gk<=0){zS=z;ex=a*W;ey=b*H;yaw=(a-.5)*TP;pit=Math.max(-1.2,Math.min(1.2,(.5-b)*Math.PI));gz=.9}else{zS=1.2;ex=tx;ey=ty}gOn=true;ui()}
function leave(lo,la){gOn=false;block=performance.now()+900;tx=((lo/TP+.5)%1+1)%1*W;ty=(.5-la/Math.PI)*H;tlo=lo;tla=la;zT=3.5;ui()}
btn.onclick=()=>gOn?leave(yaw,pit):enter();
let gRot=true,gP=false;const rotBtn=document.createElement('button');rotBtn.style.cssText=btn.style.cssText;rotBtn.style.display='none';rotBtn.textContent=' DRAG: ROTATE';rotBtn.title='Left-drag rotates the globe (click uses your power). Click to switch: left-drag uses your power';rotBtn.onclick=()=>{gRot=!gRot;rotBtn.textContent=gRot?' DRAG: ROTATE':' DRAG: POWERS'};$('top').appendChild(rotBtn);
/* v32: the world is ALWAYS a sphere. Zoom sets its radius, so close up it looks almost flat. */
btn.style.display='none';
const so=document.createElement('canvas'),sox=so.getContext('2d');let soI=null,soU=null,sInit=false,lastC=null;
const zMin=()=>TP*.32*Math.min(cv.width,cv.height)/W;window.__zMin=zMin;
function tex(){if(wc.width!==W||wc.height!==H){wc.width=W;wc.height=H;wd=null}
 if(!wd||wf++%3===0){if(mountainLayerDirty)renderMountainLayer();wx.drawImage(tc,0,0,W,H);wx.drawImage(roadCanvas,0,0,W,H);wx.drawImage(oc,0,0,W,H);wx.drawImage(mountainCanvas,0,0,W,H);for(const b of Hs){const n=N[b.n||b.nid||0];wx.fillStyle=n&&n.css?n.css:'#fff';wx.fillRect(b.x-1,b.y-1,2.2,2.2)}wd=new Uint32Array(wx.getImageData(0,0,W,H).data.buffer)}}
function center(){const w=cv.width,h=cv.height;if(!sInit){sInit=true;z=zMin()*3.75;cam.x=W/2-w/z/2;cam.y=H/2-h/z/2}
 let ccx=cam.x+w/z/2,ccy=cam.y+h/z/2;z=Math.max(zMin(),Math.min(40,z));ccx=((ccx%W)+W)%W;ccy=Math.max(H*.04,Math.min(H*.96,ccy));cam.x=ccx-w/z/2;cam.y=ccy-h/z/2;window.__lod=z>=zMin()*2.6?0:2; // v89: flat map layers keep full detail; only the top (globe) layer skips entity drawing
 window.__sv={Rs:W*z/TP,yaw:(ccx/W-.5)*TP,pit:(.5-ccy/H)*Math.PI,flat:flatEnough(),globe:false,w:w,h:h};return[ccx,ccy]}
const flatEnough=()=>z>=zMin()*2.6; // v89: only the highest zoom-out layer is a globe; everything below is the flat map. A short fade (see fd) blends the two.
function globeTint(){return[0,0,0,0]}
function flatZoom(ccx,ccy){const w=cv.width,h=cv.height,Rs=W*z/TP,yaw0=(ccx/W-.5)*TP,pit0=(.5-ccy/H)*Math.PI,cp=Math.cos(pit0),sp=Math.sin(pit0),cy=Math.cos(yaw0),sy=Math.sin(yaw0);
 let mdx=1,mdy=1;const NX=28,NY=16;
 for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){const nx=((i/NX)*w-w/2)/Rs,ny=-((j/NY)*h-h/2)/Rs,q=nx*nx+ny*ny;if(q>=1)continue;
  const nz=Math.sqrt(1-q);let y1=ny*cp+nz*sp;if(y1>1)y1=1;else if(y1<-1)y1=-1;const z1=-ny*sp+nz*cp,x2=nx*cy+z1*sy,z2=-nx*sy+z1*cy,lon=Math.atan2(x2,z2),lat=Math.asin(y1);
  let wxw=(lon/TP+.5)*W;if(wxw>=W)wxw-=W;let dx=wxw-ccx;dx-=Math.round(dx/W)*W;const dy=(.5-lat/Math.PI)*H-ccy;
  if(Math.abs(dx)>mdx)mdx=Math.abs(dx);if(Math.abs(dy)>mdy)mdy=Math.abs(dy)}
 let zF=Math.min(w/2/(mdx+2),h/2/(mdy+2));zF=Math.max(zF,z/3,2.2);return Math.min(z,zF)}
let RZ=0,RCX=0,RCY=0;
// draw the flat map wider than the screen so the curved view never runs out of sharp pixels
function flatPass(t,ccx,ccy,zF){const zS=z,xS=cam.x,yS=cam.y,w=cv.width,h=cv.height;window.RZ=zS;window.RCX=xS;window.RCY=yS;z=zF;cam.x=ccx-w/zF/2;cam.y=ccy-h/zF/2;try{_g(t)}finally{z=zS;cam.x=xS;cam.y=yS;window.RZ=0}}
function fdCpu(t){const[ccx,ccy]=center();if(flatEnough()){_g(t);return}const zF=flatZoom(ccx,ccy);flatPass(t,ccx,ccy,zF);tex();const camYF=ccy-cv.height/zF/2;
 const w=cv.width,h=cv.height,Rs=W*z/TP,ds=w*h>700000?2:1,ow=Math.ceil(w/ds),oh=Math.ceil(h/ds);
 const fi=cx.getImageData(0,0,w,h),F=new Uint32Array(fi.data.buffer);
 if(so.width!==ow||so.height!==oh){so.width=ow;so.height=oh;soI=sox.createImageData(ow,oh);soU=new Uint32Array(soI.data.buffer)}
 const [tr,tg,tb,ta]=globeTint(),nn=mxNight>.01?mxNight*.42:0,yaw0=(ccx/W-.5)*TP,pit0=(.5-ccy/H)*Math.PI,cp=Math.cos(pit0),sp=Math.sin(pit0),cy=Math.cos(yaw0),sy=Math.sin(yaw0),HW=H-1,st=Math.max(0,Math.min(1,(1-Rs/Math.max(w,h))/.5));
 for(let oy=0;oy<oh;oy++)for(let ox=0;ox<ow;ox++){const k=oy*ow+ox,x=(ox+.5)*ds,y=(oy+.5)*ds,nx=(x-w/2)/Rs,ny=-(y-h/2)/Rs,q=nx*nx+ny*ny;
  if(q>=1){soU[k]=0;continue}
  const nz=Math.sqrt(1-q);let y1=ny*cp+nz*sp;if(y1>1)y1=1;else if(y1<-1)y1=-1;const z1=-ny*sp+nz*cp,x2=nx*cy+z1*sy,z2=-nx*sy+z1*cy,lon=Math.atan2(x2,z2),lat=Math.asin(y1);
  let wxw=(lon/TP+.5)*W;if(wxw>=W)wxw-=W;const wyw=(.5-lat/Math.PI)*H;
  let dx=wxw-ccx;dx-=Math.round(dx/W)*W;const vx=ccx+dx,fx=(w/2+dx*zF)|0,fy=((wyw-camYF)*zF)|0;let c;
  if(fx>=0&&fx<w&&fy>=0&&fy<h)c=F[fy*w+fx];else{let sX=wxw|0;if(sX>=W)sX=W-1;let sY=wyw|0;if(sY>HW)sY=HW;else if(sY<0)sY=0;c=wd[sY*W+sX]}
  let r=c&255,g=(c>>8)&255,b=(c>>16)&255;
  if(ta){r=r*(1-ta)+tr*255*ta;g=g*(1-ta)+tg*255*ta;b=b*(1-ta)+tb*255*ta}if(nn){r=r*(1-nn)+12*nn;g=g*(1-nn)+22*nn;b=b*(1-nn)+70*nn}
  const sh0=.3+.85*Math.max(0,-.45*nx+.5*ny+.74*nz),sh=1+(sh0-.93)*st,rim=Math.pow(1-nz,3)*st;
  r=r*sh*(1-rim)+90*rim;g=g*sh*(1-rim)+160*rim;b=b*sh*(1-rim)+255*rim;
  soU[k]=0xFF000000|((b>255?255:b)<<16)|((g>255?255:g)<<8)|(r>255?255:r)}
 sox.putImageData(soI,0,0);cx.setTransform(1,0,0,1,0,0);cx.globalAlpha=1;cx.fillStyle='#04050d';cx.fillRect(0,0,w,h);
 if(Rs<Math.max(w,h)){for(const s2 of stars){cx.fillStyle='rgba(255,255,255,'+(.3+.6*Math.abs(Math.sin(performance.now()/900+s2[2]*20)))+')';cx.fillRect(s2[0]*w,s2[1]*h,s2[2]>.8?2:1,s2[2]>.8?2:1)}
  const gl=cx.createRadialGradient(w/2,h/2,Rs*.95,w/2,h/2,Rs*1.2);gl.addColorStop(0,'rgba(110,170,255,.5)');gl.addColorStop(1,'rgba(110,170,255,0)');cx.fillStyle=gl;cx.fillRect(w/2-Rs*1.3,h/2-Rs*1.3,Rs*2.6,Rs*2.6)}
 cx.imageSmoothingEnabled=false;cx.drawImage(so,0,0,ow*ds,oh*ds)}
/* GPU sphere: same maths as the CPU path, run in a fragment shader */
let GL=null,glTried=false,glc,glP,glU={},glTF,glTT,glWf=0;
const VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS=`precision highp float;uniform sampler2D uF,uT;uniform vec2 uRes;uniform float uRs,uYaw,uPit,uCcx,uCamY,uZ,uW,uH,uSt,uNight;uniform vec4 uTint;
const float TP=6.2831853,PI=3.1415927;
void main(){vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);vec2 n=vec2(p.x-uRes.x*.5,-(p.y-uRes.y*.5))/uRs;float q=dot(n,n);
 if(q>=1.){float d=sqrt(q);vec3 c=vec3(.016,.02,.05)+vec3(.43,.67,1.)*(1.-smoothstep(1.,1.2,d))*.5;
  vec2 sc=floor(p/3.);float h=fract(sin(dot(sc,vec2(12.9898,78.233)))*43758.5453);if(h>.997)c+=vec3(.7);gl_FragColor=vec4(c,1.);return;}
 float nz=sqrt(1.-q),cp=cos(uPit),sp=sin(uPit),cy=cos(uYaw),sy=sin(uYaw);
 float y1=clamp(n.y*cp+nz*sp,-1.,1.),z1=-n.y*sp+nz*cp,x2=n.x*cy+z1*sy,z2=-n.x*sy+z1*cy;
 float lon=atan(x2,z2),lat=asin(y1),wxx=(lon/TP+.5)*uW;if(wxx>=uW)wxx-=uW;float wyy=(.5-lat/PI)*uH;
 float dx=wxx-uCcx;dx-=floor(dx/uW+.5)*uW;float vx=uCcx+dx,fx=uRes.x*.5+dx*uZ,fy=(wyy-uCamY)*uZ;vec3 c;
 if(fx>=0.&&fx<uRes.x&&fy>=0.&&fy<uRes.y)c=texture2D(uF,vec2(fx/uRes.x,fy/uRes.y)).rgb;
 else c=texture2D(uT,vec2((floor(min(wxx,uW-1.))+.5)/uW,(floor(clamp(wyy,0.,uH-1.))+.5)/uH)).rgb;
 c=mix(c,uTint.rgb,uTint.a);c=mix(c,vec3(.047,.086,.275),uNight*.42);
 float sh0=.3+.85*max(0.,-.45*n.x+.5*n.y+.74*nz),sh=1.+(sh0-.93)*uSt,rim=pow(1.-nz,3.)*uSt;
 c=c*sh*(1.-rim)+vec3(.353,.627,1.)*rim;gl_FragColor=vec4(c,1.);}`;
function initGL(){glTried=true;try{
 // Recreate the overlay canvas and every GPU resource after a context loss.
 if(glc&&glc.parentNode)glc.parentNode.removeChild(glc);
 glc=document.createElement('canvas');
 glc.addEventListener('webglcontextlost',e=>{
  if(e&&e.preventDefault)e.preventDefault();
  GL=null;glTried=true;glWf=0;
  glc.style.display='none';
  console.warn('Warbox globe WebGL context lost; using the CPU sphere until restoration.');
 });
 glc.addEventListener('webglcontextrestored',()=>{
  GL=null;glP=null;glU={};glTF=null;glTT=null;glWf=0;glTried=false;
  console.info('Warbox globe WebGL context restored; rebuilding shaders and textures.');
  requestAnimationFrame(()=>{try{if(typeof draw==='function')draw(performance.now())}catch(err){console.warn('Globe repaint after WebGL restoration failed',err)}});
 });
 const g=glc.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false});if(!g){glc=null;return;}
 const mk=(ty,src)=>{const sh=g.createShader(ty);g.shaderSource(sh,src);g.compileShader(sh);if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(sh));return sh};
 glP=g.createProgram();g.attachShader(glP,mk(g.VERTEX_SHADER,VS));g.attachShader(glP,mk(g.FRAGMENT_SHADER,FS));g.linkProgram(glP);if(!g.getProgramParameter(glP,g.LINK_STATUS))throw new Error('link');g.useProgram(glP);
 const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);const al=g.getAttribLocation(glP,'a');g.enableVertexAttribArray(al);g.vertexAttribPointer(al,2,g.FLOAT,false,0,0);
 for(const n of['uF','uT','uRes','uRs','uYaw','uPit','uCcx','uCamY','uZ','uW','uH','uSt','uNight','uTint'])glU[n]=g.getUniformLocation(glP,n);
 const mt=u=>{const t=g.createTexture();g.activeTexture(g.TEXTURE0+u);g.bindTexture(g.TEXTURE_2D,t);for(const[k,v]of[[g.TEXTURE_MIN_FILTER,g.NEAREST],[g.TEXTURE_MAG_FILTER,g.NEAREST],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v);return t};
 glTF=mt(0);glTT=mt(1);g.uniform1i(glU.uF,0);g.uniform1i(glU.uT,1);
 glc.style.cssText='position:absolute;pointer-events:none;display:none';cv.parentNode.insertBefore(glc,cv.nextSibling);GL=g}catch(err){GL=null;glTried=true;console.warn('WebGL sphere unavailable, using CPU',err)}}
let fdKey='',fdN=0,glOn=false;
function fd(t){if(!glTried)initGL();if(!GL){if(glc)glc.style.display='none';return fdCpu(t);}const[ccx,ccy]=center();
 if(flatEnough()){_g(t);glc.style.display='none';glOn=false;return}
 const zF=flatZoom(ccx,ccy),_k=ccx.toFixed(2)+'|'+ccy.toFixed(2)+'|'+z.toFixed(3)+'|'+cv.width+'x'+cv.height,_re=!(window.__lod>=2&&_k===fdKey&&(fdN++%3));if(_re){flatPass(t,ccx,ccy,zF);fdKey=_k} // v90: in the globe layer an idle camera only re-renders the flat texture every 3rd frame
 const g=GL,w=cv.width,h=cv.height,Rs=W*z/TP;
 if(glc.width!==w||glc.height!==h){glc.width=w;glc.height=h}
 glc.style.left=cv.offsetLeft+'px';glc.style.top=cv.offsetTop+'px';glc.style.width=cv.clientWidth+'px';glc.style.height=cv.clientHeight+'px';glc.style.display='';if(!glOn){glOn=true;glc.style.transition='none';glc.style.opacity='0';void glc.offsetWidth;glc.style.transition='opacity .35s'}glc.style.opacity='1'; /* v93: the globe is fully opaque in its layer (time-based fade-in on entry) so panning always matches what you see */
 if(wc.width!==W||wc.height!==H){wc.width=W;wc.height=H;glWf=0}
 g.viewport(0,0,w,h);
 if(glWf++%3===0){if(mountainLayerDirty)renderMountainLayer();wx.drawImage(tc,0,0,W,H);wx.drawImage(roadCanvas,0,0,W,H);wx.drawImage(oc,0,0,W,H);wx.drawImage(mountainCanvas,0,0,W,H);for(const b of Hs){const n=N[b.n||b.nid||0];wx.fillStyle=n&&n.css?n.css:'#fff';wx.fillRect(b.x-1,b.y-1,2.2,2.2)}
  g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,glTT);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,wc)}
 g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,glTF);if(_re)g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,cv);
 g.uniform2f(glU.uRes,w,h);g.uniform1f(glU.uRs,Rs);g.uniform1f(glU.uYaw,(ccx/W-.5)*TP);g.uniform1f(glU.uPit,(.5-ccy/H)*Math.PI);g.uniform1f(glU.uCcx,ccx);{const tt=globeTint();g.uniform1f(glU.uNight,mxNight>.01?mxNight:0);g.uniform4f(glU.uTint,tt[0],tt[1],tt[2],tt[3])}g.uniform1f(glU.uCamY,ccy-h/zF/2);g.uniform1f(glU.uZ,zF);g.uniform1f(glU.uW,W);g.uniform1f(glU.uH,H);g.uniform1f(glU.uSt,Math.max(0,Math.min(1,(1-Rs/Math.max(w,h))/.5)));
 g.drawArrays(g.TRIANGLE_STRIP,0,4)}
/* screen point -> flat-equivalent client coords the game's own handlers understand */
function fix(e,t){if(flatEnough()||(window.WB_PAN&&window.WB_PAN(e,t)))return{x:e.clientX,y:e.clientY};const r=cv.getBoundingClientRect(),w=cv.width,h=cv.height,Rs=W*z/TP;
 const nx=((e.clientX-r.left)*w/r.width-w/2)/Rs,ny=-((e.clientY-r.top)*h/r.height-h/2)/Rs,q=nx*nx+ny*ny;
 if(q>=1)return t==='pointerup'&&lastC?lastC:null;
 const ccx=cam.x+w/z/2,ccy=cam.y+h/z/2,yaw0=(ccx/W-.5)*TP,pit0=(.5-ccy/H)*Math.PI,cp=Math.cos(pit0),sp=Math.sin(pit0),cy=Math.cos(yaw0),sy=Math.sin(yaw0),nz=Math.sqrt(1-q);
 const y1=ny*cp+nz*sp,z1=-ny*sp+nz*cp,x2=nx*cy+z1*sy,z2=-nx*sy+z1*cy,lon=Math.atan2(x2,z2),lat=Math.asin(Math.max(-1,Math.min(1,y1)));
 let wxw=(lon/TP+.5)*W;let dx=wxw-ccx;dx-=Math.round(dx/W)*W;
 lastC={x:r.left+(w/2+dx*z)*r.width/w,y:r.top+((.5-lat/Math.PI)*H-cam.y)*z*r.height/h};return lastC}
/* globe: aim a pointer at the sphere, then feed the game's own tool handlers */
function aim(e,set){const r=cv.getBoundingClientRect(),w=cv.width,h=cv.height,Rs=Math.min(w,h)*gz/2,nx=((e.clientX-r.left)*w/r.width-w/2)/Rs,ny=-((e.clientY-r.top)*h/r.height-h/2)/Rs,q=nx*nx+ny*ny;if(q>=1)return false;if(set){const[lo,la]=v2ll(nx,ny,Math.sqrt(1-q)),wx=((lo/TP+.5)%1+1)%1*W,wy=(.5-la/Math.PI)*H;cam.x=wx-(e.clientX-r.left)/z;cam.y=wy-(e.clientY-r.top)/z}return true}
function gUse(e,t){if(t==='pointerdown'){window.WB_GPEND=null;if(gk<.98||tool==='pan'||e.shiftKey||e.button!==0||!aim(e,false))return false;if(gRot){window.WB_GPEND=e;return false}gP=true}
 if(!gP||t==='wheel')return false;const f=t==='pointermove'?cv.onpointermove:t==='pointerdown'?cv.onpointerdown:cv.onpointerup;
 const ok=aim(e,true);if(ok||t!=='pointermove'){if(f)f(e)}if(t==='pointerup'||t==='pointercancel'){gP=false}return true}
function v2ll(nx,ny,nz){const cp=Math.cos(pit),sp=Math.sin(pit),cy=Math.cos(yaw),sy=Math.sin(yaw),y1=ny*cp+nz*sp,z1=-ny*sp+nz*cp,x2=nx*cy+z1*sy,z2=-nx*sy+z1*cy;return[Math.atan2(x2,z2),Math.asin(Math.max(-1,Math.min(1,y1)))]}
function pick(e){if(gk<.98)return;const r=cv.getBoundingClientRect(),w=cv.width,h=cv.height,Rs=Math.min(w,h)*gz/2,nx=((e.clientX-r.left)*w/r.width-w/2)/Rs,ny=-((e.clientY-r.top)*h/r.height-h/2)/Rs,q=nx*nx+ny*ny;if(q<1){const[lo,la]=v2ll(nx,ny,Math.sqrt(1-q));leave(lo,la)}}
['pointerdown','pointermove','pointerup','pointercancel','mousedown','mousemove','mouseup','click','dblclick','touchstart','touchmove','touchend','wheel'].forEach(t=>document.addEventListener(t,e=>{
 const onC=e.target===cv;
 if(!gOn){
  // At the closest surface zoom, keep scrolling outward and smoothly enter orbit.
  // The surface camera's geographic center seeds the globe's yaw/pitch.
  if(onC&&t==='wheel'&&e.deltaY>0&&z<=zMin()*1.035){
   // Orbit is disabled: hold the camera at the closest surface zoom.
   e.preventDefault();e.stopImmediatePropagation();z=zMin();return;
  }
  if(onC&&t!=='wheel'&&performance.now()<block){e.stopImmediatePropagation();e.preventDefault()}
  return
 }
 if(!onC&&!drag&&!gP)return;e.stopImmediatePropagation();
 if((onC||gP)&&gUse(e,t))return;
 if(t==='wheel'){
  e.preventDefault();
  // Wheel down travels outward through the atmosphere into space; wheel up
  // reverses the same journey and eventually returns to the selected surface.
  gz*=e.deltaY<0?1.1:.91;
  if(gz>1.8){leave(yaw,pit);return}
  gz=Math.max(.8,Math.min(1.8,gz));
  hint.textContent=altitudeName()+' · Scroll in to descend · Drag to rotate';
  return
 }
 if(t==='pointerdown')drag={x:e.clientX,y:e.clientY,m:0};
 else if(t==='pointermove'&&drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.m+=Math.abs(dx)+Math.abs(dy);const k=.006/gz;yaw-=dx*k;pit=Math.max(-1.35,Math.min(1.35,pit+dy*k))}
 else if((t==='pointerup'||t==='pointercancel')&&drag){const m=drag.m;drag=null;if(m<6&&t==='pointerup'){const d0=window.WB_GPEND;window.WB_GPEND=null;if(d0){if(aim(e,true)){const px=new Proxy(d0,{get:(o,k)=>k==='clientX'?e.clientX:k==='clientY'?e.clientY:typeof o[k]==='function'?o[k].bind(o):o[k]});cv.setPointerCapture=()=>{};try{if(cv.onpointerdown)cv.onpointerdown(px);if(cv.onpointerup)cv.onpointerup(e)}catch(_){}finally{delete cv.setPointerCapture}}}else pick(e)}else window.WB_GPEND=null}
},{capture:true,passive:false}));
['pointerdown','pointermove','pointerup','wheel'].forEach(t=>document.addEventListener(t,e=>{if(gOn||e.target!==cv)return;const c=fix(e,t),f=cv['on'+t];if(!c||!f)return;e.stopImmediatePropagation();f(new Proxy(e,{get:(o,k)=>k==='clientX'?c.x:k==='clientY'?c.y:typeof o[k]==='function'?o[k].bind(o):o[k]}))},{capture:true,passive:false}));
function globe(now,e,gzE){
 const w=cv.width,h=cv.height;
 if(wc.width!==W||wc.height!==H){wc.width=W;wc.height=H;wd=null}
 if(clW!==W*H){clW=W*H;CL=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const v=Math.sin(x*.045+Math.sin(y*.09)*2.2)*Math.sin(y*.07+x*.02)+Math.sin(x*.13+y*.1)*.4;CL[y*W+x]=v>.45?Math.min(255,(v-.45)*520):0}}
 if(!wd||wf++%3===0){if(mountainLayerDirty)renderMountainLayer();wx.drawImage(tc,0,0,W,H);wx.drawImage(roadCanvas,0,0,W,H);wx.drawImage(oc,0,0,W,H);wx.drawImage(mountainCanvas,0,0,W,H);for(const b of Hs){const n=N[b.n||b.nid||0];wx.fillStyle=n&&n.css?n.css:'#fff';wx.fillRect(b.x-1,b.y-1,2.2,2.2)}wd=new Uint32Array(wx.getImageData(0,0,W,H).data.buffer)}
 const cp=Math.cos(pit),sp=Math.sin(pit),cy=Math.cos(yaw),sy=Math.sin(yaw),off=(now/400|0)%W,HW=H-1;
 for(let n=0;n<idx.length;n++){const k=idx[n],nx=NX[k],ny=NY[k],nz=NZ[k];
  let y1=ny*cp+nz*sp;if(y1>1)y1=1;else if(y1<-1)y1=-1;const z1=-ny*sp+nz*cp,x2=nx*cy+z1*sy,z2=-nx*sy+z1*cy;
  let sx=((Math.atan2(x2,z2)/TP+.5)*W)|0;if(sx>=W)sx-=W;else if(sx<0)sx+=W;let sY=((.5-Math.asin(y1)/Math.PI)*H)|0;if(sY>HW)sY=HW;else if(sY<0)sY=0;
  const c=wd[sY*W+sx],cl=CL[sY*W+(sx+off)%W];let r=c&255,g=(c>>8)&255,b=(c>>16)&255;
  if(cl){const a=cl/255*.5;r+=(255-r)*a;g+=(255-g)*a;b+=(255-b)*a}
  const sh=.3+.85*Math.max(0,-.45*nx+.5*ny+.74*nz),rim=Math.pow(1-nz,3);
  r=r*sh*(1-rim)+90*rim;g=g*sh*(1-rim)+160*rim;b=b*sh*(1-rim)+255*rim;
  u[k]=0xFF000000|((b>255?255:b)<<16)|((g>255?255:g)<<8)|(r>255?255:r)}
 gx.putImageData(img,0,0);
 cx.setTransform(1,0,0,1,0,0);cx.globalAlpha=e;cx.fillStyle='#04050d';cx.fillRect(0,0,w,h);
 for(const s of stars){cx.fillStyle='rgba(255,255,255,'+(.3+.6*Math.abs(Math.sin(now/900+s[2]*20)))+')';cx.fillRect(s[0]*w,s[1]*h,s[2]>.8?2:1,s[2]>.8?2:1)}
 const D=Math.min(w,h)*gzE,Rs=D/2,X=w/2,Y=h/2;window.__sv={Rs,yaw,pit,flat:false,globe:true,w,h};
 // Layered atmospheric scattering: the blue rim stays tight near the planet
 // and blooms into a broad, faint halo as the camera retreats into space.
 const altitude=Math.max(0,Math.min(1,(.88-gzE)/.76));
 const halo=cx.createRadialGradient(X,Y,Rs*.88,X,Y,Rs*(1.18+altitude*.62));
 halo.addColorStop(0,'rgba(110,170,255,0)');
 halo.addColorStop(.72,'rgba(110,170,255,'+(.24+altitude*.12)+')');
 halo.addColorStop(.86,'rgba(65,135,255,'+(.13+altitude*.08)+')');
 halo.addColorStop(1,'rgba(70,125,255,0)');
 
 cx.imageSmoothingEnabled=false;cx.drawImage(gc,X-Rs,Y-Rs,D,D);
 // A restrained, animated cloud veil fades in above the lower atmosphere.
 if(altitude>.12&&Rs>12){
  cx.save();cx.beginPath();cx.arc(X,Y,Rs*.985,0,TP);cx.clip();
  cx.globalAlpha=Math.min(.24,(altitude-.12)*.25);
  for(let k=0;k<34;k++){
   const a=k*2.399963+now*.000018*(k%2?1:-1),rr=Rs*(.18+.67*((k*37%101)/101));
   const px=X+Math.cos(a)*rr,py=Y+Math.sin(a)*rr*.72;
   cx.strokeStyle=k%3?'rgba(235,246,255,.8)':'rgba(190,225,255,.9)';
   cx.lineWidth=Math.max(1,Rs*.012);cx.beginPath();
   cx.ellipse(px,py,Rs*(.035+(k%4)*.009),Rs*(.012+(k%3)*.005),a,0,Math.PI*1.35);cx.stroke();
  }
  cx.restore();cx.globalAlpha=1;
 }
 cx.font='bold 12px Trebuchet MS';cx.textAlign='center';cx.lineWidth=3;cx.strokeStyle='#000';
 for(let i=1;i<N.length;i++){const nn=N[i],c=nn&&nn.cityCenter;if(!c||c.x==null)continue;const lo=(c.x/W-.5)*TP,la=(.5-c.y/H)*Math.PI,cl2=Math.cos(la),x2=cl2*Math.sin(lo),z2=cl2*Math.cos(lo),y1=Math.sin(la),nx=x2*cy-z2*sy,z1=x2*sy+z2*cy,ny=y1*cp-z1*sp,nz=y1*sp+z1*cp;if(nz<.15)continue;cx.globalAlpha=e*Math.min(1,nz*2);const px=X+nx*Rs,py=Y-ny*Rs;cx.strokeText(nn.name,px,py-6);cx.fillStyle=nn.css||'#fff';cx.fillText(nn.name,px,py-6);cx.globalAlpha=1}
 cx.globalAlpha=1;
}
const _g=draw;let lt2=performance.now(),gf=0;
draw=function(t){const now=performance.now(),dt=Math.min(.1,(now-lt2)/1000);lt2=now;
 gk=Math.max(0,Math.min(1,gk+(gOn?1:-1)*dt/.9));
 if(gk<=0&&!gOn){fd(t);return}
 const e=gk*gk*(3-2*gk);
 if(gOn&&gk<1){z=zS+(1.2-zS)*e;cam.x=ex-cv.width/z/2;cam.y=ey-cv.height/z/2}
 if(!gOn){z=1.3+(zT-1.3)*(1-e);cam.x=tx-cv.width/z/2;cam.y=ty-cv.height/z/2;const q=1-Math.exp(-dt*6);yaw+=dn(tlo-yaw)*q;pit+=(tla-pit)*q}
 if(gk<1||gf++%6===0)fd(t);
 if(gOn&&!drag&&!gP)yaw+=dt*.04;
 globe(now,e,gz*(1+(1-e)*.8))};
})();
