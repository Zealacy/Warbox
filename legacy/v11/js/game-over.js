(function(){
 'use strict';
 const style=document.createElement('style');
 style.textContent=`#wbGameOver{position:fixed;inset:0;z-index:20000;display:none;align-items:center;justify-content:center;padding:20px;background:rgba(5,7,6,.88);backdrop-filter:blur(3px);color:#f1e6b8;font-family:var(--px,monospace)}#wbGameOver.show{display:flex}#wbGameOver .panel{width:min(480px,94vw);padding:26px 22px;text-align:center;background:linear-gradient(160deg,#3b3028,#211d19);border:4px solid #090a07;box-shadow:inset 0 0 0 3px #756047,0 12px 40px #000b}#wbGameOver h1{margin:0 0 12px;color:#e95745;font-size:clamp(24px,6vw,42px);letter-spacing:3px}#wbGameOver p{font-size:10px;line-height:2;color:#d8cfb2}#wbGameOver button{margin-top:12px;padding:13px 22px;background:#a9362d;border:3px solid #090a07;box-shadow:inset 0 2px 0 #f17a62;color:white;font:inherit;font-size:10px;cursor:pointer}#wbGameOver button:hover{filter:brightness(1.2)}`;
 document.head.appendChild(style);
 const overlay=document.createElement('div');overlay.id='wbGameOver';
 overlay.innerHTML='<div class="panel"><h1>GAME OVER</h1><p>Your forces have fallen. This world has reached its end.</p><button type="button" id="wbGameOverRestart">RETURN TO MAIN MENU</button></div>';
 document.body.appendChild(overlay);
 let started=false,ended=false,checks=0;
 const restart=()=>location.reload();
 overlay.querySelector('#wbGameOverRestart').addEventListener('click',restart);
 function check(){
  if(ended)return;
  const title=document.getElementById('title');
  if(title&&!title.classList.contains('hide'))return;
  if(typeof N==='undefined'||typeof P==='undefined'||!Array.isArray(N)||!Array.isArray(P))return;
  if(N.some(n=>n))started=true;
  if(!started)return;
  const living=P.filter(p=>p&&p.hp>0);
  let defeated=false;
  const playerId=window.WB_PLAYER;
  if(playerId!==undefined&&playerId!==null){
   const nation=N[playerId];
   const people=living.filter(p=>p.n===playerId).length;
   const buildings=typeof Hs!=='undefined'?Hs.some(h=>h&&h.hp>0&&h.n===playerId):false;
   defeated=(!nation||people===0)&&!buildings;
  }else{
   defeated=living.length===0;
  }
  if(defeated){ended=true;overlay.classList.add('show');}
 }
 setInterval(()=>{checks++;try{check()}catch(e){}},1000);
 window.WB_SHOW_GAME_OVER=()=>{if(!ended){ended=true;overlay.classList.add('show')}};
})();
