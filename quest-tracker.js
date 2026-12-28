/* Quest Analytics v1: optional, local-first anonymous session summaries. */
(() => {
 'use strict';
 const script=document.currentScript, app=script?.dataset.app;
 const valid=/^[a-z0-9_-]{2,40}$/; if(!valid.test(app||'')) return;
 const cfg=window.QUEST_CONFIG||{}, url=String(cfg.url||'').replace(/\/$/,'');
 const key=String(cfg.publishableKey||'');
 const configured=/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)&&key.length>20&&!key.startsWith('sb_secret_');
 const prefix='quest-analytics-v1:'+app+':';
 const read=(k,otherwise)=>{try{return JSON.parse(localStorage.getItem(prefix+k))??otherwise}catch{return otherwise}};
 const write=(k,v)=>{try{localStorage.setItem(prefix+k,JSON.stringify(v));return true}catch{return false}};
 const remove=k=>{try{localStorage.removeItem(prefix+k)}catch{}};
 const id=()=>crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), b=>b.toString(16).padStart(2,'0')).join('').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/,'$1-$2-$3-$4-$5');
 let consent=read('consent',false)===true,player=read('player',null),s=null,currentMode=null,lastTick=performance.now(),lastInput=performance.now(),busy=false,retryAt=0,lastSent=0;
 const device=()=>{const w=screen.width;return matchMedia('(pointer: coarse)').matches?(w>=768?'tablet':'mobile'):'desktop'};
 function tick(){const now=performance.now(), elapsed=Math.max(0,Math.min((now-lastTick)/1000,5));lastTick=now;if(s&&document.visibilityState==='visible'&&now-lastInput<60000){s.active_seconds=Math.min(28800,s.active_seconds+elapsed)}}
 function queue(){if(!consent||!s)return;const now=new Date().toISOString();s.last_at=now;s.seq++;let q=read('queue',{});q[s.session_id]={...s,active_seconds:Math.floor(s.active_seconds)};const recent=Object.values(q).filter(x=>Date.parse(x.started_at)>Date.now()-30*86400e3).sort((a,b)=>Date.parse(b.last_at)-Date.parse(a.last_at)).slice(0,300);write('queue',Object.fromEntries(recent.map(x=>[x.session_id,x])))}
 function start(m){if(s&&s.mode===m)return;stop();currentMode=m;if(!consent||!valid.test(m||''))return;player=player||id();write('player',player);const now=new Date().toISOString();s={session_id:id(),player_id:player,app,mode:m,started_at:now,last_at:now,active_seconds:0,correct_count:0,error_count:0,seq:0,device:device()};lastTick=lastInput=performance.now();queue();}
 function stop(){if(s){tick();queue();s=null;flush()}currentMode=null}
 function answer(ok){if(!s)return;tick();lastInput=performance.now();s[ok?'correct_count':'error_count']++;queue()}
 async function flush(){if(!consent||!configured||busy||!navigator.onLine||Date.now()<retryAt)return;const items=Object.values(read('queue',{})).slice(0,30);if(!items.length)return;busy=true;try{const res=await fetch(url+'/rest/v1/rpc/quest_ingest',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({p_events:items}),keepalive:true});if(!res.ok)throw Error('sync');let current=read('queue',{});for(const x of items)if(current[x.session_id]?.seq===x.seq)delete current[x.session_id];write('queue',current);retryAt=0;}catch{retryAt=Date.now()+60000}finally{busy=false}}
 function setConsent(on){const m=currentMode;if(!on){s=null;consent=false;write('consent',false);remove('queue');remove('player');player=null;}else{consent=true;write('consent',true);if(m)start(m);flush()}syncCheckboxes()}
 function syncCheckboxes(){document.querySelectorAll('[data-quest-consent]').forEach(el=>el.checked=consent)}
 window.QuestAnalytics={start,stop,answer,setConsent,configured};
 for(const e of ['pointerdown','keydown','touchstart','pointermove'])document.addEventListener(e,()=>{lastInput=performance.now()},{passive:true});
 document.addEventListener('visibilitychange',()=>{tick();queue();if(document.hidden)flush();else{lastTick=performance.now();flush()}});
 window.addEventListener('pagehide',()=>{tick();queue();flush()});
 window.addEventListener('online',flush);
 setInterval(()=>{tick();if(s&&Date.now()-lastSent>=15000){queue();lastSent=Date.now()}flush()},5000);
 document.addEventListener('DOMContentLoaded',()=>{
  if(!configured)return;
  const label=document.createElement('label');label.style.cssText='display:flex;align-items:flex-start;gap:8px;max-width:550px;margin:12px auto;padding:9px 12px;font:inherit;font-size:13px;text-align:left;line-height:1.4;color:inherit;border:1px solid currentColor;border-radius:9px;opacity:.9;';
  const c=document.createElement('input');c.type='checkbox';c.dataset.questConsent='1';c.checked=consent;c.addEventListener('change',()=>setConsent(c.checked));c.style.cssText='margin-top:3px;flex:none';
  const t=document.createElement('span');t.textContent='Compartir estadísticas anónimas de uso (opcional). Se enviarán tiempo activo, juego, aciertos y errores; nunca tu nombre o correo. Puedes desactivarlo cuando quieras.';
  label.append(c,t);
  const form=document.querySelector('#nameForm');if(form)form.after(label);else document.body.append(label);
  const footer=document.querySelector('footer');if(footer){let clone=label.cloneNode(true);let cb=clone.querySelector('input');cb.addEventListener('change',()=>setConsent(cb.checked));footer.append(clone)}
  flush()
 });
})();
