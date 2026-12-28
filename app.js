const $=id=>document.getElementById(id), regions=['América','Europa','Asia','África','Oceanía'], byId=new Map(COUNTRIES.map(c=>[c.id,c])), counts=Object.fromEntries(regions.map(r=>[r,COUNTRIES.filter(c=>c.region===r).length]));
const modes={flags:{title:'Banderas del mundo',name:'BANDERAS'},capital:{title:'Capitales del mundo',name:'CAPITALES'},map:{title:'Encuentra el país',name:'MAPA INTERACTIVO'},language:{title:'Idiomas del mundo',name:'IDIOMAS'}};
const memory=new Map();const languageCountries=[...new Set(LANGUAGES.flatMap(l=>l.countries))].filter(id=>byId.has(id));
const languageSet=new Set(languageCountries);const langById=new Map(LANGUAGES.map(l=>[l.id,l]));
const modeTotal=m=>m==='language'?languageCountries.length:COUNTRIES.length;
const regionTotal=r=>mode==='language'?languageCountries.filter(id=>byId.get(id).region===r).length:counts[r];
let phraseIdx=0,langTarget=null,langPhase='choose',langWrong=new Set(),phraseAudio=null,audioTimer=null;
const storage={get(k){if(memory.has(k))return memory.get(k);try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){memory.set(k,v);try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}};
const themeMedia=matchMedia('(prefers-color-scheme: dark)');
function applyTheme(theme,remember=false){
 const dark=theme==='dark';document.documentElement.dataset.theme=dark?'dark':'light';
 if(remember)storage.set('geoquest-theme',dark?'dark':'light');
 $('themeToggle').setAttribute('aria-pressed',String(dark));
 $('themeToggle').setAttribute('aria-label',dark?'Cambiar al modo claro':'Cambiar al modo oscuro');
 $('themeToggle').title=dark?'Cambiar al modo claro':'Cambiar al modo oscuro';
 $('themeIcon').textContent=dark?'☀':'☾';$('themeText').textContent=dark?'Claro':'Oscuro';
 document.querySelector('meta[name="theme-color"]').content=dark?'#101e2a':'#102a3a';
 if(motion)cancelMotion();
}
let name=storage.get('geoquest-name')||'',mode='flags', state,filter='Todos',target=null,answered=false,wrongIds=new Set(), skipped=new Set(), selected=null;
let box=[0,0,1000,500],motion=null,motionSpec=null,motionFrame=0,drag=null,moved=false,dragFrame=0,dragPending=null,mapLevel="low";
const projection=d3.geoNaturalEarth1().fitExtent([[16,12],[984,494]],{type:'Sphere'}),featureById=new Map(MAP_FEATURES.map(f=>[f.properties.id,f]));
const layer=d3.select('#mapLayer');layer.append('path').attr('d',MAP_GRID).attr('fill','none').attr('class','mapGrid').attr('stroke','var(--map-grid)').attr('stroke-opacity','1').attr('stroke-width','.7').attr('vector-effect','non-scaling-stroke');
const paths=layer.selectAll('path.country').data(MAP_FEATURES).join('path').attr('class','country').attr('d',d=>d.low).attr('data-id',d=>d.properties.id);
const tiny=COUNTRIES.filter(c=>c.area<1400||['SGP','VAT','MCO','SMR','AND','LIE','PSE','MDV'].includes(c.id));
const dots=layer.selectAll('circle.micro').data(tiny).join('circle').attr('class','micro').attr('data-id',d=>d.id).attr('cx',d=>projection([d.lon,d.lat])[0]).attr('cy',d=>projection([d.lon,d.lat])[1]).attr('r',2.4);
d3.select('#miniMap').selectAll('path').data(MAP_FEATURES).join('path').attr('d',d=>d.low).attr('fill','#93cdb5').attr('stroke','#204b55').attr('stroke-width',.7);
function key(m){return 'geoquest-v1-'+name.trim().toLocaleLowerCase('es')+'-'+m}
function emptyState(){return {solved:[],errors:Object.fromEntries(regions.map(r=>[r,0])),langHits:0,langErrors:0}}
function load(m){const s=storage.get(key(m));return s&&Array.isArray(s.solved)&&s.errors?s:emptyState()}
function save(){storage.set(key(mode),state)}
function show(page){if(page!=='game')window.QuestAnalytics?.stop();if(page!=='game'){stopPhrase();cancelMotion(false)}for(const p of ['welcome','menu','game'])$(p).hidden=p!==page;document.body.classList.toggle('game-active',page==='game');$('player').hidden=page==='welcome';$('player').textContent=name?'👤 '+name:'';$('welcomeReset').hidden=!name;window.scrollTo(0,0)}
function menu(){if(!name){show('welcome');return} $('greeting').textContent='¡Hola, '+name+'!';for(const m of Object.keys(modes))$('menu-'+m).textContent=load(m).solved.length+' de '+modeTotal(m)+' países conquistados';show('menu')}
$('name').value=name;$('nameForm').onsubmit=e=>{e.preventDefault();const n=$('name').value.trim();if(!n)return;name=n;storage.set('geoquest-name',name);menu()};$('brand').onclick=e=>{e.preventDefault();menu()};$('player').onclick=()=>{show('welcome');$('name').focus()};$('back').onclick=menu;
document.querySelectorAll('.mode').forEach(b=>b.onclick=()=>start(b.dataset.mode));
function start(m){window.QuestAnalytics?.start(m,name);mode=m;$('game').dataset.mode=m;setStats(false);state=load(m);filter='Todos';skipped=new Set();$('gameTitle').textContent=modes[m].title;$('modeName').textContent=modes[m].name;show('game');resetView(false);renderProgress();if(m==='language')choosePhrase();else question()}

function stopPhrase(){
 clearTimeout(audioTimer);audioTimer=null;
 if(phraseAudio){phraseAudio.pause();phraseAudio.ontimeupdate=null;phraseAudio.onended=null;phraseAudio=null}
 if('speechSynthesis' in window)window.speechSynthesis.cancel()
}
function playPhrase(){
 if(!langTarget||mode!=='language'||langPhase==='choose')return;
 stopPhrase();const lang=langTarget.id,text=PHRASES[phraseIdx][lang];
 const index=typeof AUDIO_INDEX!=='undefined'?AUDIO_INDEX[lang]?.[phraseIdx]:null;
 const audioBtn=$('playPhrase');if(audioBtn)audioBtn.textContent='Escuchando…';
 function restore(){const b=$('playPhrase');if(b)b.textContent='Escuchar otra vez'}
 function fallback(){
  if(phraseAudio){phraseAudio.pause();phraseAudio=null}
  if('speechSynthesis' in window){let u=new SpeechSynthesisUtterance(text);u.lang=langTarget.locale;u.rate=.82;u.onend=restore;u.onerror=()=>{restore();notify('No se pudo reproducir el audio. Puedes leer la frase.')};window.speechSynthesis.speak(u)}
  else{restore();notify('El audio no está disponible en este navegador.')}
 }
 if(!index){fallback();return}
 let a=new Audio('audio/'+lang+'.mp3');phraseAudio=a;a.preload='auto';a.currentTime=index[0];a.ontimeupdate=()=>{if(a.currentTime>=index[1]){a.pause();restore()}};a.onended=restore;a.onerror=()=>{if(phraseAudio===a)fallback()};
 a.play().then(()=>{if(phraseAudio===a)audioTimer=setTimeout(()=>{a.pause();restore()},(index[1]-index[0]+.2)*1000)}).catch(()=>{if(phraseAudio===a)fallback()})
}
function choosePhrase(){
 stopPhrase();langPhase='choose';answered=false;target=null;selected=null;resetView(true);$('quiz').hidden=false;$('celebration').hidden=true;$('languagePanel').hidden=false;$('flagPanel').hidden=true;$('choices').replaceChildren();$('feedback').textContent='';$('skip').hidden=true;$('mapTip').hidden=true;setQuestionExpanded(true);
 $('questionNum').textContent='IDIOMAS';$('regionChip').textContent='50 frases';$('question').textContent='Elige una frase para practicar';
 const panel=$('languagePanel');panel.replaceChildren();let label=document.createElement('label');label.htmlFor='phrasePicker';label.textContent='Frase en español';let sel=document.createElement('select');sel.id='phrasePicker';sel.className='phraseSelect';
 ['Saludos y cortesía','Conversación','Viajes y direcciones','Comida y compras','Emergencias y día a día'].forEach((g,j)=>{let group=document.createElement('optgroup');group.label=g;PHRASES.slice(j*10,j*10+10).forEach((p,i)=>{let o=document.createElement('option');o.value=j*10+i;o.dataset.noTranslate='';o.textContent=p[window.QuestLocale?.lang||'es'];group.append(o)});sel.append(group)});sel.value=String(phraseIdx);
 let b=document.createElement('button');b.className='primary phraseStart';b.textContent='Escuchar y jugar';b.onclick=()=>{phraseIdx=Number(sel.value);languageQuestion()};panel.append(label,sel,b);paint();
}
function sourcePhraseText(){const l=window.QuestLocale?.lang||'es';return ({es:'Frase elegida: ',en:'Selected phrase: ',it:'Frase scelta: '})[l]+PHRASES[phraseIdx][l]}
window.addEventListener('quest-language-change',()=>{const l=window.QuestLocale.lang;document.querySelectorAll('#phrasePicker option').forEach(o=>o.textContent=PHRASES[Number(o.value)][l]);const p=document.querySelector('.sourcePhrase');if(p)p.textContent=sourcePhraseText()});
function renderLanguagePanel(){
 const panel=$('languagePanel');panel.replaceChildren();panel.hidden=false;
 const phrase=document.createElement('p');phrase.className='sentence';phrase.dir='auto';phrase.dataset.noTranslate='';phrase.textContent=PHRASES[phraseIdx][langTarget.id];
 const b=document.createElement('button');b.id='playPhrase';b.className='audioButton';b.textContent='▶ Escuchar';b.onclick=playPhrase;
 const change=document.createElement('button');change.className='changePhrase';change.textContent='Cambiar frase';change.onclick=choosePhrase;
 const source=document.createElement('div');source.className='sourcePhrase';source.dataset.noTranslate='';source.textContent=sourcePhraseText();panel.append(phrase,b,source,change)
}
function languageQuestion(){
 stopPhrase();answered=false;langPhase='language';langWrong=new Set();wrongIds=new Set();selected=null;setQuestionExpanded(true);resetView(true);$('quiz').hidden=false;$('celebration').hidden=true;$('flagPanel').hidden=true;$('mapTip').hidden=true;$('skip').hidden=false;$('feedback').textContent='';$('feedback').className='feedback';$('choices').replaceChildren();
 const available=languageCountries.filter(id=>!state.solved.includes(id)&&(filter==='Todos'||byId.get(id).region===filter));
 if(!available.length){target=null;langTarget=null;$('question').textContent=filter==='Todos'?'¡Idiomas completados!':'¡Continente completado!';$('questionNum').textContent='¡Bien hecho!';$('regionChip').textContent=filter;$('languagePanel').hidden=true;$('skip').hidden=true;$('feedback').textContent='¡Bravo, '+name+'! Puedes elegir otro continente o reiniciar.';paint();return}
 let candidates=available.filter(id=>!skipped.has(id));if(!candidates.length){skipped.clear();candidates=available}
 const availableLangs=LANGUAGES.filter(l=>l.countries.some(id=>candidates.includes(id)));langTarget=shuffle(availableLangs)[0];target=byId.get(shuffle(langTarget.countries.filter(id=>candidates.includes(id)))[0]);
 $('questionNum').textContent='PASO 1 DE 2';$('regionChip').textContent='Idioma';$('question').textContent='¿Qué idioma estás escuchando?';renderLanguagePanel();
 const list=shuffle([langTarget,...shuffle(LANGUAGES.filter(l=>l.id!==langTarget.id)).slice(0,3)]);list.forEach((l,i)=>{const b=document.createElement('button');b.className='choice';b.dataset.lang=l.id;const n=document.createElement('b');n.textContent='ABCD'[i];const sp=document.createElement('span');sp.textContent=l.name;b.append(n,sp);b.onclick=()=>guessLanguage(l.id,b);$('choices').append(b)});paint();playPhrase()
}
function guessLanguage(id,button){
 if(langPhase!=='language'||!target||langWrong.has(id))return;
 if(id!==langTarget.id){window.QuestAnalytics?.answer(false);langWrong.add(id);button.classList.add('wrong');button.disabled=true;state.langErrors=(state.langErrors||0)+1;state.errors[target.region]=(state.errors[target.region]||0)+1;save();$('feedback').className='feedback bad';$('feedback').textContent='¡Casi, '+name+'! Escucha de nuevo e inténtalo.';renderProgress();return}
 window.QuestAnalytics?.answer(true);langPhase='country';state.langHits=(state.langHits||0)+1;save();
 $('questionNum').textContent='PASO 2 DE 2';$('regionChip').textContent=langTarget.name;
 $('question').textContent='¿En cuál de estos países es idioma oficial o principal?';$('feedback').className='feedback good';$('feedback').textContent='¡Bravo, '+name+'! Es '+langTarget.name+'. Ahora elige el país.';
 $('choices').replaceChildren();const forbidden=new Set([...langTarget.countries,...langTarget.avoid]);// Prefer unambiguous national-language distractors, not countries where the selected language is co-official.
 const safe=new Set('MEX ARG CHL COL PER ESP BRA PRT FRA DEU AUT ITA JPN CHN RUS KAZ USA GBR AUS NZL IRL SAU EGY JOR MAR TUN TUR GRC POL HUN CZE SVK FIN NOR SWE DNK ISL KOR THA VNM IDN MNG KHM LAO NPL BGD IRN ISR ETH ARM GEO ALB UKR ROU BGR SRB HRV SVN LTU LVA EST'.split(' '));const choices=COUNTRIES.filter(c=>safe.has(c.id)&&!forbidden.has(c.id)&&c.id!==target.id);
 const same=shuffle(choices.filter(c=>c.region===target.region));const others=shuffle(choices.filter(c=>c.region!==target.region));
 shuffle([target,...same.slice(0,2),...others.slice(0,3-Math.min(2,same.length))]).forEach((c,i)=>{const b=document.createElement('button');b.className='choice';b.dataset.id=c.id;const n=document.createElement('b');n.textContent='ABCD'[i];const t=document.createElement('span');t.textContent=c.name;b.append(n,t);b.onclick=()=>answer(c.id);$('choices').append(b)});renderProgress()
}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function question(){stopPhrase();$('languagePanel').hidden=mode!=='language';if(mode==='language'){languageQuestion();return}answered=false;wrongIds=new Set();selected=null;resetView(true);$('quiz').hidden=false;$('celebration').hidden=true;setQuestionExpanded(true);$('skip').hidden=false;$('feedback').textContent='';$('feedback').className='feedback';$('flagPanel').hidden=mode!=='flags';$('choices').replaceChildren();$('mapTip').hidden=true;
let pool=COUNTRIES.filter(c=>!state.solved.includes(c.id)&&(filter==='Todos'||c.region===filter));if(!pool.length){target=null;$('question').textContent=filter==='Todos'?'¡Vuelta al mundo completada!':'¡Continente completado!';$('regionChip').textContent=filter;$('questionNum').textContent='¡Bien hecho!';$('flagPanel').hidden=true;$('skip').hidden=true;$('feedback').textContent='¡Bravo, '+name+'! Puedes elegir otro continente o reiniciar el juego.';paint();return}
let candidates=pool.filter(c=>!skipped.has(c.id));if(!candidates.length){skipped.clear();candidates=pool}target=shuffle(candidates)[0];$('questionNum').textContent='PAÍS '+(state.solved.length+1)+' / 195';$('regionChip').textContent=filter==='Todos'?'Mundo':filter;
if(mode==='flags'){$('question').textContent='¿De qué país es esta bandera?';$('flag').src='flags/'+target.iso+'.svg';options('name')}
else if(mode==='capital'){$('question').textContent='¿Cuál es la capital de '+target.name+'?';options('cap')}
else{$('question').textContent='Encuentra este país';const t=document.createElement('div');t.className='targetName';t.textContent=target.name;const p=document.createElement('p');p.className='instruction';p.textContent='Toca el país en el mapa. Acerca o arrastra para explorar.';$('choices').append(t,p)}
paint()}
function options(field){let candidates=shuffle(COUNTRIES.filter(c=>c.id!==target.id&&c[field]!==target[field]&&c.region===target.region));let list=[target,...candidates.filter((c,i,a)=>a.findIndex(x=>x[field]===c[field])===i).slice(0,3)];shuffle(list).forEach((c,i)=>{const b=document.createElement('button');b.className='choice';b.dataset.id=c.id;const n=document.createElement('b');n.textContent='ABCD'[i];const t=document.createElement('span');t.textContent=c[field];b.append(n,t);b.onclick=()=>answer(c.id);$('choices').appendChild(b)})}
function answer(id){if(mode==='language'&&langPhase!=='country')return;if(answered||!target||(!byId.has(id)))return;const chosen=byId.get(id);if(id===target.id){window.QuestAnalytics?.answer(true);stopPhrase();answered=true;state.solved.push(id);save();$('quiz').hidden=true;$('celebrateTitle').textContent='¡Bravo, '+name+'!';$('celebrateText').textContent=mode==='capital'?target.cap+' · '+target.name:mode==='language'?langTarget.name+' · '+target.name:target.name+' · '+target.region;$('celebrateFlag').src='flags/'+target.iso+'.svg';$('celebration').hidden=false;selected=null;paint();zoomCountry(target);$('mapTip').textContent='✓ '+target.name;$('mapTip').hidden=false;if(!motionFrame&&!motion)setBox(box);renderProgress()}
else{window.QuestAnalytics?.answer(false);state.errors[target.region]=(state.errors[target.region]||0)+1;save();wrongIds.add(id);$('feedback').className='feedback bad';if(mode==='map'){selected=id;$('feedback').textContent='¡Sigue intentando, '+name+'! Estás a unos '+Math.round(distance(chosen,target)).toLocaleString('es-MX')+' km del país correcto.';paint()}else{$('feedback').textContent='¡Casi, '+name+'! Inténtalo otra vez.';document.querySelectorAll('.choice').forEach(b=>{if(b.dataset.id===id){b.classList.add('wrong');b.disabled=true}})}renderProgress()}}
function distance(a,b){const r=Math.PI/180,p=(b.lat-a.lat)*r,l=(b.lon-a.lon)*r,v=Math.sin(p/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(l/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.min(1,v)))}
function paint(){const cv=(id,base)=>base+(state?.solved.includes(id)?' solved':'')+(answered&&target?.id===id?' correct':'')+(selected===id?' selected':'')+(mode==='map'&&byId.has(id)?' interactive':'');paths.attr('class',d=>cv(d.properties.id,'country'));dots.attr('class',d=>cv(d.id,'micro'))}
paths.on('click',(e,d)=>{if(mode==='map'&&!moved)answer(d.properties.id)});dots.on('click',(e,d)=>{if(mode==='map'&&!moved)answer(d.id)});
function renderProgress(){const total=modeTotal(mode);$('totalCount').textContent=state.solved.length+' / '+total;$('statsSummary').textContent=state.solved.length+' / '+total;$('langStats').hidden=mode!=='language';$('langStats').textContent='Idiomas acertados: '+(state.langHits||0)+' · Errores de idioma: '+(state.langErrors||0);$('errTotal').textContent='Errores totales: '+Object.values(state.errors).reduce((a,b)=>a+b,0);$('filterAll').classList.toggle('active',filter==='Todos');$('continents').replaceChildren();regions.forEach(r=>{const n=state.solved.filter(id=>byId.get(id)?.region===r).length;let b=document.createElement('button');b.className='continent'+(filter===r?' active':'');b.innerHTML='<div class="continentTitle"><span>'+r+'</span><span>'+n+'/'+regionTotal(r)+'</span></div><div class="track"><span style="width:'+100*n/Math.max(1,regionTotal(r))+'%"></span></div><div class="continentMeta"><b>'+n+' acierto'+(n===1?'':'s')+'</b><span class="errors">'+(state.errors[r]||0)+' error'+((state.errors[r]||0)===1?'':'es')+'</span></div>';b.onclick=()=>{if(filter===r)return;filter=r;skipped.clear();setStats(false);renderProgress();question()};$('continents').append(b)})}
function setStats(open){$('statsPanel').hidden=!open;$('statsToggle').setAttribute('aria-expanded',String(open));$('statsChevron').textContent=open?'⌄':'⌃'}
$('statsToggle').onclick=()=>setStats($('statsPanel').hidden);
function setQuestionExpanded(open){$('quizBody').hidden=!open;$('collapseQuestion').setAttribute('aria-expanded',String(open));$('collapseQuestion').textContent=open?'−':'+';$('collapseQuestion').title=open?'Minimizar pregunta':'Mostrar pregunta'}
$('collapseQuestion').onclick=()=>setQuestionExpanded($('quizBody').hidden);
$('filterAll').onclick=()=>{filter='Todos';skipped.clear();setStats(false);renderProgress();question()};
$('next').onclick=question;$('skip').onclick=()=>{if(target)skipped.add(target.id);question()};
let resetScope=null,resetTrigger=null,toastTimer;
function openReset(scope,trigger){resetScope=scope;resetTrigger=trigger;$('resetTitle').textContent=scope==='all'?'¿Reiniciar todos los juegos?':'¿Reiniciar este juego?';$('resetDescription').textContent=scope==='all'?'Se borrarán los aciertos y errores de banderas, capitales, mapa e idiomas de '+name+'. Tu nombre y el progreso de otros jugadores se conservarán.':'Se borrarán todos los aciertos y errores de '+modes[mode].title+' de '+name+'. Los otros juegos conservarán su progreso.';$('resetOverlay').hidden=false;$('cancelReset').focus()}
function closeReset(){resetScope=null;$('resetOverlay').hidden=true;resetTrigger?.focus()}
function notify(msg){clearTimeout(toastTimer);$('toast').textContent=msg;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,3000)}
$('reset').onclick=()=>openReset('one',$('reset'));
$('resetAll').onclick=()=>openReset('all',$('resetAll'));$('welcomeReset').onclick=()=>openReset('all',$('welcomeReset'));
$('cancelReset').onclick=closeReset;$('resetOverlay').onclick=e=>{if(e.target===$('resetOverlay'))closeReset()};document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('resetOverlay').hidden)closeReset()});
$('confirmReset').onclick=()=>{const all=resetScope==='all';if(!resetScope)return;let persisted=true;if(all){for(const m of Object.keys(modes))if(!storage.set(key(m),emptyState()))persisted=false;closeReset();menu()}else{state=emptyState();persisted=storage.set(key(mode),state);filter='Todos';skipped.clear();closeReset();setStats(false);renderProgress();if(mode==='language')choosePhrase();else question()}notify(persisted?(all?'Todos los juegos se reiniciaron.':'Juego reiniciado.'):'Reiniciado para esta sesión; el navegador no permite guardar cambios.')};

function setBox(b){const level=b[2]>=450?'low':b[2]>=120?'mid':'full';if(level!==mapLevel){mapLevel=level;paths.attr('d',d=>d[level])}box=b;$('mapSvg').setAttribute('viewBox',b.join(' '));const r=Math.max(.10,2.4*b[2]/1000);dots.attr('r',d=>answered&&target?.id===d.id?r*2:r);if(answered&&target&&!$('mapTip').hidden){const pt=projection([target.lon,target.lat]),rect=$('mapSvg').getBoundingClientRect(),scale=Math.min(rect.width/b[2],rect.height/b[3]),x=(rect.width-b[2]*scale)/2+(pt[0]-b[0])*scale,y=(rect.height-b[3]*scale)/2+(pt[1]-b[1])*scale;$('mapTip').style.left=Math.max(60,Math.min(rect.width-60,x))+'px';$('mapTip').style.top=Math.max(80,Math.min(rect.height-85,y))+'px'}}
// Animate a single cached map image, never reproject or redraw SVG per frame.
const motionCanvas=$('mapMotion'),motionCtx=motionCanvas.getContext('2d'),motionPaths=new Map();
function snapshot(from,to){
 const palette=getComputedStyle(document.documentElement),color=n=>palette.getPropertyValue('--map-'+n).trim();
 const ctx=motionCtx,scale=motionCanvas.width/1000, detail=Math.min(from[2],to[2])<450?'mid':'low';
 ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,1000,500);
 ctx.lineJoin='round';ctx.lineWidth=.45;ctx.strokeStyle=color('grid');ctx.stroke(new Path2D(MAP_GRID));
 const solved=new Set(state?.solved||[]),correct=answered?target?.id:null;
 for(const f of MAP_FEATURES){const id=f.properties.id,k=id+':'+detail;let shape=motionPaths.get(k);if(!shape){shape=new Path2D(f[detail]);motionPaths.set(k,shape)}
 ctx.fillStyle=id===correct?color('correct'):id===selected?color('selected'):solved.has(id)?color('solved'):color('land');ctx.fill(shape);ctx.strokeStyle=id===correct?color('correct-border'):solved.has(id)?color('solved-border'):color('border');ctx.lineWidth=id===correct ? .65 : .32;ctx.stroke(shape)}
 const r=Math.max(.12,2.4*Math.min(from[2],to[2])/1000);
 for(const d of tiny){const pt=projection([d.lon,d.lat]);ctx.beginPath();ctx.arc(pt[0],pt[1],idRadius(d.id),0,Math.PI*2);ctx.fillStyle=d.id===correct?color('correct'):d.id===selected?color('selected'):solved.has(d.id)?color('solved'):color('dot');ctx.fill();ctx.strokeStyle=color('border');ctx.lineWidth=.34;ctx.stroke()}
 function idRadius(id){return id===correct?r*2:r}
}
function motionTransform(b){const r=$('mapFrame').getBoundingClientRect(),s=Math.min(r.width/b[2],r.height/b[3]);return 'translate('+((r.width-b[2]*s)/2-b[0]*s)+'px,'+((r.height-b[3]*s)/2-b[1]*s)+'px) scale('+s+')'}
function hideMotion(){motionCanvas.hidden=true;$('gameStage').classList.remove('map-moving')}
function cancelMotion(commit=true){
 if(motionFrame){cancelAnimationFrame(motionFrame);motionFrame=0}
 if(!motion)return;
 const a=motion,spec=motionSpec,p=a.effect.getComputedTiming().progress??0;
 motion=null;motionSpec=null;a.cancel();hideMotion();
 if(commit&&spec){const from=spec.from,to=spec.to;const k=Math.abs(to[2]-from[2])<.01?p:(1/((1-p)/from[2]+p/to[2])-from[2])/(to[2]-from[2]);setBox(from.map((v,i)=>v+(to[i]-v)*k))}
}
function animateBox(to){
 cancelMotion();
 if(box.every((v,i)=>Math.abs(v-to[i])<.01)||!motionCtx||!motionCanvas.animate||!window.Path2D||matchMedia('(prefers-reduced-motion: reduce)').matches){setBox(to);return}
 motionFrame=requestAnimationFrame(()=>{motionFrame=0;const from=[...box];if($('game').hidden){setBox(to);return}
 snapshot(from,to);motionCanvas.hidden=false;$('gameStage').classList.add('map-moving');
 const a=motionCanvas.animate([{transform:motionTransform(from)},{transform:motionTransform(to)}],{duration:590,easing:'cubic-bezier(.22,.75,.25,1)',fill:'both'});
 motion=a;motionSpec={from,to};a.onfinish=()=>{if(motion!==a)return;motion=null;motionSpec=null;setBox(to);hideMotion();a.cancel()};
 });
}
function resetView(anim){if(anim)animateBox([0,0,1000,500]);else{cancelMotion();setBox([0,0,1000,500])}}
function zoomCountry(c){let pt=projection([c.lon,c.lat]);let width=Math.min(700,Math.max(65,45+Math.sqrt(c.area)*.17));const feature=featureById.get(c.id);if(feature){const b=feature.bounds;const w=b[1][0]-b[0][0],h=b[1][1]-b[0][1];if(w<450&&h<300){width=Math.max(width,w*1.5,h*2.8);if(c.area<1400)pt=feature.centroid}}width=Math.min(720,width);animateBox([Math.max(0,Math.min(1000-width,pt[0]-width/2)),Math.max(0,Math.min(500-width/2,pt[1]-width/4)),width,width/2])}
function zoom(f){cancelMotion();const w=Math.max(12,Math.min(1000,box[2]*f)),h=w/2;setBox([Math.max(0,Math.min(1000-w,box[0]+(box[2]-w)/2)),Math.max(0,Math.min(500-h,box[1]+(box[3]-h)/2)),w,h])}
$('zoomIn').onclick=()=>zoom(.65);$('zoomOut').onclick=()=>zoom(1/.65);$('world').onclick=()=>resetView(true);
const svg=$('mapSvg');svg.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.2:.83)},{passive:false});svg.addEventListener('pointerdown',e=>{moved=false;cancelMotion();drag={x:e.clientX,y:e.clientY,b:[...box]}});window.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>5)moved=true;if(!moved)return;svg.classList.add('dragging');const rect=svg.getBoundingClientRect(),scale=Math.max(drag.b[2]/rect.width,drag.b[3]/rect.height);dragPending=[Math.max(0,Math.min(1000-box[2],drag.b[0]-dx*scale)),Math.max(0,Math.min(500-box[3],drag.b[1]-dy*scale)),box[2],box[3]];if(!dragFrame)dragFrame=requestAnimationFrame(flushDrag)});function flushDrag(){if(dragFrame)cancelAnimationFrame(dragFrame);dragFrame=0;if(dragPending){setBox(dragPending);dragPending=null}}function finishDrag(){flushDrag();drag=null;svg.classList.remove('dragging')}window.addEventListener('pointerup',finishDrag);window.addEventListener('pointercancel',finishDrag);
window.addEventListener('resize',()=>{if(motion)cancelMotion();setBox(box)});
function connection(){$('connection').textContent=navigator.onLine?'● En línea':'● Sin conexión'}window.addEventListener('online',connection);window.addEventListener('offline',connection);connection();
applyTheme(storage.get('geoquest-theme')||(themeMedia.matches?'dark':'light'));
$('themeToggle').onclick=()=>applyTheme(document.documentElement.dataset.theme==='dark'?'light':'dark',true);
themeMedia.addEventListener?.('change',e=>{if(!storage.get('geoquest-theme'))applyTheme(e.matches?'dark':'light')});
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(()=>{ $('connection').title='Recursos descargados; puedes jugar sin Internet.' }).catch(()=>{});show('welcome');
