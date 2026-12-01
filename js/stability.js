(function(){
  'use strict';
  let failures=0,lastNotice=0,lastDrawRetry=0,drawFailed=false;
  const panel=document.createElement('div');
  panel.id='wbstability';
  panel.innerHTML='<strong>WARBOX SAFETY RECOVERY</strong><div id="wbstabilitymsg">A problem was detected.</div><button id="wbretry">Retry rendering</button><button id="wbcopy">Copy error details</button><button id="wbhidet">Hide</button>';
  document.body.appendChild(panel);
  let lastErrorText='No error details yet.';
  function show(msg,err){
    const now=Date.now();
    if(now-lastNotice<1500)return;
    lastNotice=now;
    lastErrorText=String(msg)+(err&&err.stack?'\n'+err.stack:'');
    panel.style.display='block';
    const el=document.getElementById('wbstabilitymsg');
    if(el)el.textContent=String(msg).slice(0,260)+' — simulation state has been protected where possible.';
    console.error('[Warbox stability]',msg,err||'');
  }
  document.getElementById('wbhidet').onclick=()=>panel.style.display='none';
  document.getElementById('wbcopy').onclick=()=>{
    const text='Warbox stability report\n'+lastErrorText+'\nDay: '+(typeof day!=='undefined'?day:'?')+
      '\nPopulation: '+(typeof P!=='undefined'&&P?P.length:'?')+
      '\nBuildings: '+(typeof Hs!=='undefined'&&Hs?Hs.length:'?')+
      '\nVehicles: '+(typeof vehicles!=='undefined'&&vehicles?vehicles.length:'?');
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).catch(()=>{});
  };
  document.getElementById('wbretry').onclick=()=>{
    try{
      const c=document.getElementById('c');
      if(c){const w=c.width,h=c.height;c.width=w;c.height=h;}
      drawFailed=false;panel.style.display='none';
      if(typeof draw==='function')draw(performance.now());
    }catch(e){show('Rendering retry failed: '+e.message,e);}
  };

  // Keep browser canvas context-loss events from becoming permanent black/blank layers.
  const mainCanvas=document.getElementById('c');
  if(mainCanvas){
    mainCanvas.addEventListener('contextlost',e=>{
      if(e&&e.preventDefault)e.preventDefault();
      show('The main map canvas lost its drawing context. Waiting for browser recovery.');
    });
    mainCanvas.addEventListener('contextrestored',()=>{
      try{
        // Resizing resets stale drawing state; the next frame repaints from world data.
        const w=mainCanvas.width,h=mainCanvas.height;
        mainCanvas.width=w;mainCanvas.height=h;
        drawFailed=false;show('Map canvas restored. Repainting the world.');
      }catch(err){show('Canvas restoration failed: '+err.message,err);}
    });
  }

  // A simulation exception is contained and pauses safely instead of killing the RAF loop.
  if(typeof tick==='function'){
    const safeTick=tick;
    tick=function(){
      try{return safeTick.apply(this,arguments);}
      catch(err){
        failures++;
        try{paused=true;}catch(_){}
        show('Simulation update error; simulation paused to protect the world (error '+failures+'): '+(err&&err.message||err),err);
        return;
      }
    };
  }

  // Rendering exceptions no longer terminate the animation-frame chain.
  if(typeof draw==='function'){
    const safeDraw=draw;
    draw=function(t){
      if(drawFailed && Date.now()-lastDrawRetry<1200)return;
      try{
        const result=safeDraw.apply(this,arguments);
        drawFailed=false;
        return result;
      }catch(err){
        drawFailed=true;lastDrawRetry=Date.now();
        show('Map rendering error; simulation can continue while rendering recovers: '+(err&&err.message||err),err);
      }
    };
  }

  // Ensure an unexpected exception elsewhere in the frame loop cannot permanently stop RAF.
  if(typeof loop==='function'){
    const safeLoop=loop;
    loop=function(t){
      try{return safeLoop.apply(this,arguments);}
      catch(err){
        show('Frame-loop error; restarting the next frame: '+(err&&err.message||err),err);
        requestAnimationFrame(loop);
      }
    };
  }

  // Lightweight visibility-aware frame pacing: do not accumulate huge elapsed time
  // when a tab is backgrounded and then attempt a burst of simulation updates.
  document.addEventListener('visibilitychange',()=>{
    try{
      if(document.hidden && typeof acc!=='undefined')acc=Math.min(acc,1);
      if(!document.hidden && typeof last!=='undefined')last=performance.now();
    }catch(_){}
  });
})();
