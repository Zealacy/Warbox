/* Nation-scoped event feed: keep world chatter out of the HUD. */
(function(){
 const original=log;
 if(Array.isArray(logs))logs.length=0;
 const feed=document.getElementById('lg');if(feed)feed.textContent='';
 log=function(message){
  const n=(typeof window.WB_PLAYER!=='undefined'&&window.WB_PLAYER!=null&&typeof N!=='undefined')?N[window.WB_PLAYER]:null;
  if(window.WB_MODE==='survival'&&n){
   const m=String(message),low=m.toLowerCase(),name=String(n.name||'').toLowerCase();
   const rivals=(Array.isArray(N)?N.filter(q=>q&&q.id!==n.id).map(q=>String(q.name||'').toLowerCase()).filter(Boolean):[]);
   // Do not show world-feed chatter naming or describing other nations in Survival.
   const mentionsRival=rivals.some(r=>r.length>1&&low.includes(r));
   const worldChatter=/\b(rival nation|enemy nation|other nations?|neighbouring nations?|neighboring nations?|nations? have fallen|nation has been destroyed|rival has been destroyed)\b/i.test(m);
   const relevant=(name&&low.includes(name))||/\b(your|you|our)\b/i.test(m);
   if(mentionsRival||worldChatter||!relevant)return;
  }
  return original(message);
 };
})();
