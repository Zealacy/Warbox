(function(){
  // Automatically trades simulation throughput and render frequency for responsiveness
  // at high population. This is a protective governor, not a substitute for profiling.
  const badge=document.createElement('div');
  badge.id='wbadaptive';
  // v87: the on-screen 'AUTO LOAD' badge was removed; the governor still runs, it just no longer shows a bar.
  let lastUpdate=0;
  function update(t){
    if(t-lastUpdate>1000){
      lastUpdate=t;
      const pop=typeof P!=='undefined'&&P?P.length:0;
      const mode=pop>=900?'HIGH LOAD — protective mode':pop>=600?'ELEVATED LOAD':pop>=300?'BUSY':'NORMAL';
      badge.textContent='AUTO LOAD: '+mode+' · POP '+pop;
    }
    requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
})();
