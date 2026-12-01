(function(){
  // Rendering repeatedly depth-sorts and draws the visible world. Cap rendering
  // at ~30 FPS while leaving the simulation's own time accumulator untouched.
  let perfOn=true,lastRender=0;
  const btn=document.createElement('button');
  btn.id='perfBtn';btn.textContent=' PERFORMANCE: ON';
  btn.title='Toggle 30 FPS performance rendering; simulation speed is unchanged';
  btn.className='on';
  const top=document.getElementById('top');
  if(top)top.appendChild(btn);
  btn.addEventListener('click',()=>{
    perfOn=!perfOn;btn.classList.toggle('on',perfOn);
    btn.textContent=' PERFORMANCE: '+(perfOn?'ON':'OFF');lastRender=0;
  });
  const originalDraw=draw;
  draw=function(time){
    if(perfOn){const popNow=typeof P!=='undefined'&&P?P.length:0;const frameGap=popNow>=900?75:popNow>=600?55:32;if(lastRender&&time-lastRender<frameGap)return;lastRender=time;}
    return originalDraw(time);
  };
})();
