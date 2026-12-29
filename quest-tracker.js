/* Quest Analytics v3: optional, local-first gameplay summaries with a chosen display name. */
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
 const privacySignal=()=>navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1';
 const defaultConsent=cfg.requireOptIn!==true;
 const preference=()=>!privacySignal()&&read('consent',defaultConsent)===true&&(cfg.requireOptIn!==true||read('named-consent',false)===true);
 const cleanName=v=>typeof v==='string'?Array.from(v.replace(/[\u0000-\u001f\u007f]/g,' ').trim()).slice(0,35).join(''):'';
 const profileKey=v=>cleanName(v).normalize('NFC').toLocaleLowerCase('es');
 // The pre-existing ID belonged to the last local profile. Retain it for that profile only.
 let formerName='';try{formerName=profileKey(JSON.parse(localStorage.getItem(app+'-name')||'""'))}catch{}
 let profileCache=new Map();
 function playerFor(display){
  const k=profileKey(display);let profiles=read('profiles',[]);
  if(!Array.isArray(profiles))profiles=[];
  profiles=profiles.filter(x=>Array.isArray(x)&&typeof x[0]==='string'&&typeof x[1]==='string');
  const old=read('player',null);
  if(old&&formerName&&!profiles.some(x=>x[0]===formerName||x[1]===old)){
   profiles.push([formerName,old]);write('profiles',profiles);
  }
  const found=profiles.find(x=>x[0]===k);
  if(found&&typeof found[1]==='string')return found[1];
  if(profileCache.has(k))return profileCache.get(k);
  const next=id();
  profiles.push([k,next]);write('profiles',profiles);profileCache.set(k,next);
  return next;
 }
 let consent=preference(),player=read('player',null),s=null,currentMode=null,currentName='',lastTick=performance.now(),lastInput=performance.now(),busy=false,retryAt=0,lastSent=0,request=null,generation=0,ready=false;
 function allowed(){return configured&&ready&&consent&&!privacySignal()&&read('consent',defaultConsent)!==false&&(cfg.requireOptIn!==true||read('named-consent',false)===true)}
 function disable(){generation++;s=null;consent=false;request?.abort();remove('queue');remove('player');remove('profiles');profileCache.clear();player=null;retryAt=0}
 if(!consent){if(privacySignal()||read('consent',null)===false)disable();else remove('queue')}
 const device=()=>{const w=screen.width;return matchMedia('(pointer: coarse)').matches?(w>=768?'tablet':'mobile'):'desktop'};
 function tick(){const now=performance.now(), elapsed=Math.max(0,Math.min((now-lastTick)/1000,5));lastTick=now;if(s&&document.visibilityState==='visible'&&now-lastInput<60000){s.active_seconds=Math.min(28800,s.active_seconds+elapsed)}}
 function queue(){if(!allowed()||!s)return;const now=new Date().toISOString();s.last_at=now;s.seq++;let q=read('queue',{});q[s.session_id]={...s,active_seconds:Math.floor(s.active_seconds)};const recent=Object.values(q).filter(x=>Date.parse(x.started_at)>Date.now()-30*86400e3).sort((a,b)=>Date.parse(b.last_at)-Date.parse(a.last_at)).slice(0,300);write('queue',Object.fromEntries(recent.map(x=>[x.session_id,x])))}
 function start(m,displayName){const display=cleanName(displayName);if(s&&s.mode===m&&s.player_name===display)return;stop();currentMode=m;currentName=display;if(!allowed()||!valid.test(m||'')||!display)return;player=playerFor(display);const now=new Date().toISOString();s={session_id:id(),player_id:player,player_name:display,app,mode:m,started_at:now,last_at:now,active_seconds:0,correct_count:0,error_count:0,seq:0,device:device()};lastTick=lastInput=performance.now();queue();}
 function stop(){if(s){tick();queue();s=null;flush()}currentMode=null;currentName=''}
 function answer(ok){if(!allowed()||!s)return;tick();lastInput=performance.now();s[ok?'correct_count':'error_count']++;queue()}
 async function flush(){
  if(!allowed()||busy||!navigator.onLine||Date.now()<retryAt)return;
  const items=Object.values(read('queue',{})).slice(0,30);if(!items.length)return;
  const epoch=generation,controller=new AbortController();request=controller;busy=true;
  try{
   const res=await fetch(url+'/rest/v1/rpc/quest_ingest',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({p_events:items}),keepalive:true,signal:controller.signal});
   if(!res.ok)throw Error('sync');if(epoch!==generation||!allowed())return;
   let current=read('queue',{});for(const x of items)if(current[x.session_id]?.seq===x.seq)delete current[x.session_id];write('queue',current);retryAt=0;
  }catch{if(epoch===generation&&allowed())retryAt=Date.now()+60000}
  finally{if(request===controller)request=null;busy=false}
 }
 function setConsent(on){
  const m=currentMode,n=currentName;
  if(!on||privacySignal()){write('consent',false);write('named-consent',false);disable()}
  else{consent=true;write('named-consent',true);write('consent',true);if(m&&!s)start(m,n);flush()}
  syncCheckboxes();
 }
 function syncCheckboxes(){document.querySelectorAll('[data-quest-consent]').forEach(el=>{el.checked=consent&&!privacySignal();el.disabled=privacySignal()})}
 window.addEventListener('storage',e=>{if(e.key===prefix+'consent'||e.key===prefix+'named-consent'||e.key===null){const on=preference();if(!on)disable();else if(!consent){consent=true;player=read('player',null);if(currentMode&&!s)start(currentMode,currentName)}syncCheckboxes()}});
 window.QuestAnalytics={start,stop,answer,setConsent,configured};
 for(const e of ['pointerdown','keydown','touchstart','pointermove'])document.addEventListener(e,()=>{lastInput=performance.now()},{passive:true});
 document.addEventListener('visibilitychange',()=>{tick();queue();if(document.hidden)flush();else{lastTick=performance.now();flush()}});
 window.addEventListener('pagehide',()=>{tick();queue();flush()});
 window.addEventListener('online',flush);
 setInterval(()=>{tick();if(s&&Date.now()-lastSent>=15000){queue();lastSent=Date.now()}flush()},5000);
 document.addEventListener('DOMContentLoaded',()=>{

  const words={
   es:['Privacidad y estadísticas','Cerrar','Compartir estadísticas de juego','Se envían a Quest Analytics el apodo, un identificador aleatorio, tipo de dispositivo, tiempo activo, juego, aciertos y errores. Solo administradores autorizados pueden consultarlos. No uses un nombre real. Puedes dejar de compartir aquí; se eliminan los envíos pendientes, no los datos ya recibidos.','Tu navegador solicita no compartir estadísticas.'],
   en:['Privacy and statistics','Close','Share game statistics','Quest Analytics receives your nickname, random ID, device type, active play time, game, correct answers and errors. Only authorized administrators can access them. Do not use a real name. You can stop sharing here; pending uploads are removed, not data already received.','Your browser requests that statistics not be shared.'],
   it:['Privacy e statistiche','Chiudi','Condividi statistiche di gioco','Quest Analytics riceve soprannome, ID casuale, tipo di dispositivo, tempo attivo, gioco, risposte corrette ed errori. Solo gli amministratori autorizzati possono consultarli. Non usare un nome reale. Puoi interrompere la condivisione qui; gli invii in coda vengono rimossi, non i dati già ricevuti.','Il browser chiede di non condividere statistiche.']
  };
  const form=document.querySelector('#welcome #nameForm');if(!form)return;
  const dialog=document.createElement('dialog');dialog.id='questPrivacyDialog';dialog.setAttribute('aria-labelledby','questPrivacyTitle');dialog.dataset.noTranslate='1';
  const heading=document.createElement('h2');heading.id='questPrivacyTitle';
  const open=document.createElement('button');open.id='questPrivacyButton';open.type='button';open.dataset.noTranslate='1';open.setAttribute('aria-haspopup','dialog');
  const close=document.createElement('button');close.type='button';close.addEventListener('click',()=>dialog.close());
  open.addEventListener('click',()=>dialog.showModal());
  dialog.addEventListener('close',()=>open.focus());
  function labels(){const w=words[document.documentElement.lang]||words.es;heading.textContent=w[0];open.textContent=w[0];close.textContent=w[1];caption.textContent=w[2];note.textContent=w[3];signal.textContent=privacySignal()?w[4]:'';}
  form.after(open);document.body.append(dialog);new MutationObserver(labels).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});

  const label=document.createElement('label'),c=document.createElement('input'),caption=document.createElement('span'),note=document.createElement('p'),signal=document.createElement('p');
  c.type='checkbox';c.dataset.questConsent='1';c.addEventListener('change',()=>setConsent(c.checked));label.append(c,caption);
  dialog.append(heading,label,note,signal,close);labels();syncCheckboxes();ready=configured;flush();

 });
})();
