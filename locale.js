/* Local translations. Selection affects presentation only, not saved question IDs. */
(() => {
  'use strict';
  const dict=window.QUEST_TRANSLATIONS||{};
  const choices=['es','en','it'];let lang='es';
  try{const saved=localStorage.getItem('quest-ui-language');if(choices.includes(saved))lang=saved}catch{}
  const idx=()=>lang==='it'?1:0;
  const raw=(s)=>dict[s]?.[idx()]||s;
  const patterns=[
    [/^¡Hola, (.+)!$/,m=>['Hello, '+m[1]+'!','Ciao, '+m[1]+'!']],
    [/^¡Bravo, (.+)!$/,m=>['Well done, '+m[1]+'!','Bravo, '+m[1]+'!']],
    [/^(\d+) de (\d+) países conquistados$/,m=>[m[1]+' of '+m[2]+' countries found',m[1]+' di '+m[2]+' paesi conquistati']],
    [/^(\d+) \/ (\d+) aciertos$/,m=>[m[1]+' / '+m[2]+' correct',m[1]+' / '+m[2]+' corrette']],
    [/^PAÍS (.+)$/,m=>['COUNTRY '+m[1],'PAESE '+m[1]]],
    [/^PREGUNTA (.+)$/,m=>['QUESTION '+m[1],'DOMANDA '+m[1]]],
    [/^(.+) PARTES$/,m=>[m[1]+' PARTS',m[1]+' PARTI']],
    [/^(.+) aeronaves$/,m=>[m[1]+' aircraft',m[1]+' aeromobili']],
    [/^¿Cuál es la capital de (.+)\?$/,m=>['What is the capital of '+raw(m[1])+'?','Qual è la capitale di '+raw(m[1])+'?']],
    [/^¡Bravo, (.+)! Puedes elegir otro continente o reiniciar(?: el juego)?\.$/,m=>['Well done, '+m[1]+'! Choose another continent or reset.','Bravo, '+m[1]+'! Scegli un altro continente o azzera.']],
    [/^¡Casi, (.+)! Escucha de nuevo e inténtalo\.$/,m=>['Almost, '+m[1]+'! Listen again and try.','Quasi, '+m[1]+'! Ascolta di nuovo e riprova.']],
    [/^¡Casi, (.+)! Inténtalo otra vez\.$/,m=>['Almost, '+m[1]+'! Try again.','Quasi, '+m[1]+'! Riprova.']],
    [/^Casi, (.+)\. ¡Intenta otra vez!$/,m=>['Almost, '+m[1]+'! Try again.','Quasi, '+m[1]+'! Riprova.']],
    [/^¡Bravo, (.+)! Es (.+)\. Ahora elige el país\.$/,m=>['Well done, '+m[1]+'! It is '+raw(m[2])+'. Now choose the country.','Bravo, '+m[1]+'! È '+raw(m[2])+'. Ora scegli il paese.']],
    [/^¡Sigue intentando, (.+)! Estás a unos (.+) km del país correcto\.$/,m=>['Keep trying, '+m[1]+'! You are about '+m[2]+' km from the correct country.','Continua a provare, '+m[1]+'! Sei a circa '+m[2]+' km dal paese corretto.']],
    [/^Idiomas acertados: (\d+) · Errores de idioma: (\d+)$/,m=>['Languages correct: '+m[1]+' · Language mistakes: '+m[2],'Lingue indovinate: '+m[1]+' · Errori di lingua: '+m[2]]],
    [/^Errores totales: (\d+)$/,m=>['Total mistakes: '+m[1],'Errori totali: '+m[1]]],
    [/^(\d+) aciertos?$/,m=>[m[1]+' correct',m[1]+' corrette']],
    [/^(\d+) error(?:es)?$/,m=>[m[1]+(m[1]==='1'?' mistake':' mistakes'),m[1]+(m[1]==='1'?' errore':' errori')]],
    [/^✓ (.+)$/,m=>['✓ '+raw(m[1]),'✓ '+raw(m[1])]],
    [/^¡Bravo, (.+)! Elige otra aeronave en el selector\.$/,m=>['Well done, '+m[1]+'! Choose another aircraft.','Bravo, '+m[1]+'! Scegli un altro aeromobile.']],
    [/^¡Bravo, (.+)! Encontraste (.+)\.$/,m=>['Well done, '+m[1]+'! You found the '+raw(m[2])+'.','Bravo, '+m[1]+'! Hai trovato: '+raw(m[2])+'.']],
    [/^Tocaste: (.+)\. Busca (.+)\.$/,m=>['You selected: '+raw(m[1])+'. Find the '+raw(m[2])+'.','Hai selezionato: '+raw(m[1])+'. Cerca '+raw(m[2])+'.']],
    [/^Se borrarán los aciertos y errores de banderas, capitales, mapa e idiomas de (.+)\. Tu nombre y el progreso de otros jugadores se conservarán\.$/,m=>['All flag, capital, map and language results for '+m[1]+' will be erased. Your name and other players’ progress will be preserved.','Saranno cancellati i risultati di bandiere, capitali, mappa e lingue di '+m[1]+'. Il tuo nome e i progressi degli altri giocatori verranno conservati.']],
    [/^Se borrarán todos los aciertos y errores de (.+) de (.+)\. Los otros juegos conservarán su progreso\.$/,m=>['All results for '+raw(m[1])+' by '+m[2]+' will be erased. Other games will keep their progress.','Saranno cancellati tutti i risultati di '+raw(m[1])+' di '+m[2]+'. Gli altri giochi conserveranno i progressi.']],
    [/^Se borrarán los aciertos y errores de (.+) en los cuatro juegos\. Tu nombre y tema se conservarán\.$/,m=>['All results for '+m[1]+' in the four games will be erased. Your name and theme will be preserved.','Tutti i risultati di '+m[1]+' nei quattro giochi saranno cancellati. Nome e tema saranno conservati.']],
    [/^Se borrarán los aciertos y errores de (.+) en (.+)\. Tu nombre y tema se conservarán\.$/,m=>['Results for '+m[1]+' in '+raw(m[2])+' will be erased. Your name and theme will be preserved.','Saranno cancellati i risultati di '+m[1]+' in '+raw(m[2])+'. Nome e tema saranno conservati.']],
    [/^Foto: (.+)$/,m=>['Photo: '+m[1],'Foto: '+m[1]]],
  ];
  function translate(s){
    if(lang==='es'||!s||typeof s!=='string')return s;
    const t=s.trim();if(!t)return s;
    let out=raw(t);
    if(out===t){
      for(const [re,fn] of patterns){let m=t.match(re);if(m){out=fn(m)[idx()];break}}
      if(out===t&&t.includes(' · '))out=t.split(' · ').map(raw).join(' · ');
    }
    return s.replace(t,out);
  }
  const texts=new WeakMap(),attrs=new WeakMap(),attrNames=['title','aria-label','placeholder','alt','label','content'];
  function skip(el){return !el||el.closest('script,style,[data-no-translate],#languageSelect,#player,#profile')}
  function renderText(n){
    if(skip(n.parentElement))return;const text=n.data,old=texts.get(n);
    const src=old&&old.last===text?old.src:text;const next=translate(src);texts.set(n,{src,last:next});if(text!==next)n.data=next;
  }
  function renderAttrs(el){
    if(skip(el))return;let prev=attrs.get(el)||{};
    for(const attr of attrNames){if(!el.hasAttribute(attr)||(attr==='content'&&el.getAttribute('name')!=='description'))continue;const val=el.getAttribute(attr),old=prev[attr],src=old&&old.last===val?old.src:val,next=translate(src);prev[attr]={src,last:next};if(val!==next)el.setAttribute(attr,next)}attrs.set(el,prev);
  }
  function renderTree(node){if(node.nodeType===3){renderText(node);return}if(node.nodeType!==1||skip(node))return;renderAttrs(node);const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);while(walker.nextNode()){const n=walker.currentNode;if(n.nodeType===3)renderText(n);else renderAttrs(n)}}
  const observer=new MutationObserver(records=>{observer.disconnect();for(const r of records){if(r.type==='characterData')renderText(r.target);else if(r.type==='attributes')renderAttrs(r.target);else for(const n of r.addedNodes)renderTree(n)}observe()});
  function observe(){observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrNames})}
  function setLanguage(value){
    if(!choices.includes(value))return;lang=value;try{localStorage.setItem('quest-ui-language',lang)}catch{}document.documentElement.lang=lang;
    observer.disconnect();renderTree(document.documentElement);observe();window.dispatchEvent(new CustomEvent('quest-language-change',{detail:lang}));
  }
  window.QuestLocale={get lang(){return lang},t:translate,set:setLanguage};
  document.addEventListener('DOMContentLoaded',()=>{
    const selector=document.getElementById('languageSelect');selector.value=lang;selector.addEventListener('change',()=>setLanguage(selector.value));document.documentElement.lang=lang;renderTree(document.documentElement);observe();
  });
})();
