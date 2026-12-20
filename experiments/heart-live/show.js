'use strict';
const $=id=>document.getElementById(id), all=s=>Array.from(document.querySelectorAll(s)), on=(id,fn)=>$(id).addEventListener('click',fn);
const pageNames=['Сердце до симптомов','Когда ничего не болит','Коронарные артерии','Риск и время','Общий риск по SCORE2','Давление','Холестерин','Ишемический инсульт'];
const pages=[1,2,3,4,5,6,7,10], times=[0,4200,8600,29360,36520,46520,54720,63800,74200];
const starts=Object.fromEntries(pages.map((p,i)=>[p,times[i]]));
const body=document.body, dialog=$('index'),flight=$('flight'),heart=$('heart'),film=$('film'),seek=$('seek');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'), rendering=new URLSearchParams(location.search).has('render');
const cap=x=>Math.max(0,Math.min(1,x)),smooth=x=>(x=cap(x),x*x*(3-2*x)), num=n=>('0'+n).slice(-2);
let page=0, running=false, clock=0,base=0,anim=0,inFilm=false,pressureOn=false,wall=-1,stroke=0,ex=false,low=false,fac=-1,pausedRun=false;
const vMode=window.vesselInit($('vessel')),bMode=window.brainInit($('flow'));
const choices=[true,true,true,false];
const riskLabels=[['Не курит','Курит'],['В норме','Повышено'],['В пределах цели','Выше цели'],['Нет','Есть']];
const factors=['Для людей 40–69 лет без диабета и выявленных сердечно-сосудистых заболеваний. Врач учитывает возраст и пол.','Даже если жалоб нет, для оценки важно, курит ли человек сейчас.','Врач учитывает систолическое давление. Это верхнее число при измерении.','Для расчёта нужны общий холестерин и холестерин ЛПВП. Одной общей цифры недостаточно.','В разных странах частота инфарктов и инсультов различается. Шкалу подбирают по региону.'];
const lipids=['ХС ЛПНП показывает, сколько холестерина несут частицы ЛПНП. Целевой уровень зависит от общего риска.','Аполипопротеин В помогает судить о числе частиц, которые могут задерживаться в стенках артерий.','Липопротеин(а) может повышать риск. Его уровень во многом определяется наследственностью.'];
const wallText=['Частицы ЛПНП переносят холестерин с током крови. Некоторые из них проникают во внутренний слой стенки артерии.','Часть этих частиц задерживается под внутренней выстилкой артерии. Здесь начинается накопление липидов.','Со временем в стенке может вырасти бляшка. Она занимает часть просвета, по которому течёт кровь.'];
const brainText=['По артериям кровь доставляет кислород к разным участкам мозга. Проследите за верхней ветвью.','Сгусток перекрыл ветвь артерии. Дальше по этой ветви поступает меньше крови.','Участку мозга не хватает кислорода. Без восстановления кровотока клетки могут погибнуть.'];
const press=(selector,active)=>all(selector).forEach((el,i)=>el.setAttribute('aria-pressed',i===active));
const fill=el=>el.style.setProperty('--x',100*(el.value-el.min)/(el.max-el.min)+'%');
function art(n) {all('.art').forEach(a=>a.classList.toggle('on',a.id==='a'+n))}
function text(id,html){if($(id).innerHTML!==html)$(id).innerHTML=html}
function risk(){
 all('[data-risk]').forEach((b,i)=>{b.setAttribute('aria-pressed',choices[i]);b.querySelector('em').textContent=riskLabels[i][+choices[i]]});
 let t=+$('years').value/100;fill($('years'));
 $('years').setAttribute('aria-valuetext',t<.2?'В начале наблюдения':t<.7?'Через несколько лет':'Спустя годы');
 // This crossfade illustrates a possible course. There is no numerical risk scale.
 let note=choices[3]?'При диабете врач применяет отдельную оценку риска.':choices.some(Boolean)?'Строки можно менять. Изменения сосуда показаны условно.':'В примере факторы совпадают. Это не исключает других рисков.';
 text('riskNote',note);
 vMode('years',choices.some(Boolean)?t:0);
}
window.mountTree();
function score(k=-1,sample=false,region=false){
 fac=k;ex=sample;low=region;
 press('[data-factor]',sample?4:k);
 $('dial').classList.toggle('example',sample);
 text('digits',sample?(low?'5,9%':'14,0%'):'10');text('period',sample?'за 10 лет':'лет');
 $('region').hidden=!sample;
 text('region','Сменить регион');
 text('sample',sample?'К факторам':'Пример из исследования');
 $('dial').setAttribute('aria-label',sample?'Вернуться к факторам':'Показать пример SCORE2');
 text('scoreText',sample?('Мужчина, 50 лет, курит. Верхнее АД 140 мм рт. ст. Общий ХС 5,5, ЛПВП 1,3 ммоль/л. Регион '+(low?'низкого':'очень высокого')+' риска.'):(k<0?'SCORE2 оценивает риск первого инфаркта, инсульта или смерти от сердечно-сосудистых причин за 10 лет.':factors[k]));
}
function pressure(open,value=140){
 pressureOn=open;art(open?4:6);
 $('threshold').hidden=open;document.querySelector('.bpcontrol').hidden=!open;
 text('bpLabel',open?'Верхнее давление':'Порог гипертонии на приёме');
 text('bpLead',open?'Чем выше давление, тем сильнее кровь давит на стенку артерии.':'Повышенное давление можно годами не&nbsp;чувствовать.');
 text('pressure','<span class="play"></span>'+(open?'К измерению давления':'Что чувствует стенка сосуда?'));
 if(!open){text('bpNote','Давление измеряют в мм рт. ст. Чтобы подтвердить диагноз, нужны повторные измерения.');return}
 $('bp').value=value;value=+$('bp').value;fill($('bp'));$('bpNum').value=value;
 $('bp').setAttribute('aria-valuetext',value+' мм рт. ст.');
 text('bpNote',value>=140?'При значении 140 и выше нужны повторные измерения. Стрелки показывают нагрузку на стенку.':value>=120?'Верхнее давление повышено. Врач также учитывает нижнее давление и повторные измерения.':'Верхнее давление ниже 120. Для оценки нужны оба показателя. Стрелки условно показывают нагрузку на стенку.');
 vMode('pressure',value);
}
function lipid(k){
 wall=-1;art(7);press('[data-lip]',k);
 text('lipTitle','Что стоит за цифрой<br><i>холестерина?</i>');text('lipText',lipids[k]);
 text('lipNote','Частица показана условно.');
 text('intoWall','<span class="play"></span>К стенке артерии');
 all('#lipTabs button').forEach((b,i)=>b.textContent=['ХС ЛПНП','АпоВ','Лп(а)'][i])
}
function layer(k){
 wall=k;art(4);press('[data-lip]',k);vMode('lipids',k);
 text('lipTitle','Как образуется<br><i>бляшка?</i>');text('lipText',wallText[k]);
 text('lipNote','Частицы увеличены. Бляшка может расти годами.');
 text('intoWall','<span class="play"></span>'+(k===2?'К липидному профилю':['Задержка частиц','Рост бляшки'][k]));
 all('#lipTabs button').forEach((b,i)=>b.textContent=['Поток','Стенка','Бляшка'][i])
}
function brain(k){
 stroke=k;press('[data-stroke]',k);bMode(k);text('brainText',brainText[k]);
 text('warning',k<2?'Симптомы могут возникнуть внезапно.':'Внезапно перекосило лицо, ослабла рука или нарушилась речь? Сразу звоните 103 или 112.');
}
function play(v){if(rendering)return;v.play().catch(()=>{if(v===flight){$('hold').textContent='Пуск';stop()}})}
function go(n,route=true){
 if(!pages.includes(n))n=1;
 if(!running){pausedRun=false;text('autoLabel','Автопоказ')}
 const previous=page;page=n;
 if(inFilm)leaveFilm();
 all("article").forEach(el=>el.hidden=el.id!=="s"+n);
 body.dataset.page=n;$('s'+n).hidden=false;art(n);
 if(n===10&&previous===7){$('curtain').classList.remove('flash');void $('curtain').offsetWidth;$('curtain').classList.add('flash')}
 $('number').textContent=num(n);
 $('prev').disabled=n===1;$('next').setAttribute('aria-label',n===10?'К началу':'Следующая сцена');
 all('[data-link]').forEach(b=>b.setAttribute('aria-current',+b.dataset.link===n));
 if(n===3){if(!reduced.matches)play(heart);flight.preload='auto'}else heart.pause();
 if(n===4){choices.splice(0,4,true,true,true,false);$('years').value=34;risk()}
 if(n===5)score();
 if(n===6)pressure(false);
 if(n===7)lipid(0);
 if(n===10)brain(0);
 if(route&&!rendering&&location.hash!=='#'+num(n)){try{history.replaceState(null,'','#'+num(n))}catch{}}
}
let forkAnimation=0;
function steady(){
 const cv=$('fork'),g=cv.getContext('2d'),start=performance.now();
 film.classList.add('held');text('hold','Повторить');
 function paint(now){
  if(!inFilm||!film.classList.contains('held'))return;
  g.clearRect(0,0,1280,720);
  for(let i=0;i<10;i++){
    let t=((now-start)*.00031+i*.169)%1,side=i%2===0?1:-1;
    let x=(side<0?402:872)+side*(140*t+Math.sin(i*23)*65),y=(side<0?426:250)+(t-.42)*460+Math.cos(i*46)*118;
    g.save();g.translate(x,y);g.rotate(i*79+t*2.3);g.scale(.27+t*t*1.15,.19+t*t*.62);
    g.globalAlpha=.83*Math.sin(Math.PI*t);
    let grad=g.createRadialGradient(5,-2,3,0,0,70);
    ['#5b0309','#940710','#dc2030','#ff7161','#8a0713','#5b0312'].forEach((c,j)=>grad.addColorStop([0,.48,.76,.86,.91,1][j],c));
    g.fillStyle=grad;g.beginPath();g.arc(0,0,70,0,Math.PI*2);g.fill();g.restore()
  }
  if(!reduced.matches)forkAnimation=requestAnimationFrame(paint)
 }
 paint(start);
}
function filmTime(){
 let t=flight.currentTime;seek.value=t;fill(seek);
 film.style.setProperty('--shift',(-70.2+4.6*smooth((t-3)/3)+10.04*smooth((t-15)/3.4))+'dvh');
 text('noteText',t<5.8?'От корня аорты…':t<10?'…в левую коронарную артерию.':t<16?'Кровь несёт кислород сердечной мышце.':'По ветвям артерии кровь идёт дальше.');
}
function enterFilm(){
 if(page!==3||inFilm)return;
 inFilm=true;film.hidden=false;heart.pause();body.classList.add('watching');$('s3').inert=true;
 film.classList.remove('held');flight.currentTime=2.6;filmTime();text('hold','Пауза');play(flight)
}
function leaveFilm(){
 inFilm=false;flight.pause();cancelAnimationFrame(forkAnimation);film.classList.remove('held');
 body.classList.remove('watching');$('s3').inert=false;film.hidden=true;
 if(page===3&&!reduced.matches)play(heart)
}
flight.addEventListener('timeupdate',filmTime);
flight.addEventListener('ended',()=>{if(inFilm)steady()});
flight.addEventListener('error',()=>{if(!inFilm)return;stop();leaveFilm();text('enter','Повторить загрузку пролёта')});
on('hold',()=>{stop();if(flight.ended||flight.currentTime>=19.96){film.classList.remove('held');flight.currentTime=2.6}
 if(flight.paused){play(flight);text('hold','Пауза')}else {flight.pause();text('hold','Пуск')}});
on('audio',()=>{flight.muted=!flight.muted;text('audio',flight.muted?'Звук':'Без звука')});
seek.oninput=()=>{stop();film.classList.remove('held');flight.currentTime=+seek.value;fill(seek);text('hold',flight.paused?'Пуск':'Пауза')};
on('backHeart',()=>{stop();leaveFilm()});on('enter',()=>{stop();if(flight.error)flight.load();enterFilm()});
function stop(){
 running=false;cancelAnimationFrame(anim);body.classList.remove('running');text('autoLabel','Автопоказ')
}
function move(d){
 stop();pausedRun=false;
 if(inFilm&&d<0){leaveFilm();return}
 let i=pages.indexOf(page)+d;
 go(pages[Math.max(0,i)%pages.length]);
}
function action(s,fn){all(s).forEach((el,i)=>el.onclick=()=>{stop();fn(i)})}
action('[data-risk]',i=>{choices[i]=!choices[i];risk()});
action('[data-factor]',i=>score(fac===i?-1:i));
action('[data-stroke]',brain);action('[data-lip]',i=>wall<0?lipid(i):layer(i));
on('sample',()=>{stop();score(-1,!ex)});on('dial',()=>{stop();score(-1,!ex)});on('region',()=>{stop();score(-1,true,!low)});
on('pressure',()=>{stop();pressure(!pressureOn)});
on('intoWall',()=>{stop();wall===2?lipid(0):layer(wall+1)});
$('years').oninput=()=>{stop();risk()};$('bp').oninput=()=>{stop();pressure(true,$('bp').value)};
on('prev',()=>move(-1));on('next',()=>move(1));
$('links').innerHTML=pages.map((n,i)=>'<button data-link="'+n+'"><span>'+num(n)+'</span>'+pageNames[i]+'</button>').join('');
all('details a').forEach(a=>{a.target='_blank';a.rel='noopener noreferrer'});
action('[data-link]',i=>{dialog.close();go(pages[i])});
on('menu',()=>{stop();if(inFilm){flight.pause();text('hold','Пуск')}dialog.showModal()});
on('close',()=>dialog.close());dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
if(!document.fullscreenEnabled)$('expand').hidden=true;
on('expand',async()=>{dialog.close();if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()});
document.onfullscreenchange=()=>text('expand',document.fullscreenElement?'Выйти из полного экрана':'На весь экран');
window.onhashchange=()=>{if(opening)finishIntro(false);stop();go(+location.hash.slice(1))};
document.addEventListener('keydown',e=>{
 if(dialog.open||e.altKey||e.metaKey||e.ctrlKey)return;
 if(opening){
  if(e.key==='Escape'||e.key==='ArrowRight'||e.key==='PageDown'){e.preventDefault();finishIntro()}
  else if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();toggleIntro()}
  return
 }
 if(pausedRun&&e.target.id!=='auto'){pausedRun=false;text('autoLabel','Автопоказ')}
 if(e.key==='Escape'){stop();if(inFilm)leaveFilm();return}
 if(e.target.tagName==='INPUT')return;
 if(e.key===' '&&e.target.tagName==='BUTTON')return;
 if([' ','ArrowRight','ArrowDown','PageDown','ArrowUp','ArrowLeft','PageUp'].includes(e.key)){
 e.preventDefault();move(['ArrowUp','ArrowLeft','PageUp'].includes(e.key)?-1:1)}
 if(e.key==='Home'||e.key==='End'){stop();go(e.key==='Home'?1:10)}
 if(/^[1-8]$/.test(e.key)){stop();go(pages[+e.key-1])}
});
let swipe=null;
document.addEventListener('touchstart',e=>{swipe=!opening&&!dialog.open&&!e.target.closest('input,button,a')&&e.touches.length===1?e.touches[0]:null},{passive:true});
document.addEventListener('touchend',e=>{if(!swipe)return;let dx=e.changedTouches[0].clientX-swipe.clientX,dy=e.changedTouches[0].clientY-swipe.clientY;swipe=null;
 if(Math.max(Math.abs(dx),Math.abs(dy))>52)move((Math.abs(dx)>Math.abs(dy)?dx:dy)<0?1:-1)
},{passive:true});
function atTime(t){
 const n=pages[Math.max(0,pages.findLastIndex(p=>t>=starts[p]))], d=t-starts[n];
 if(page!==n)go(n);
 if(n===3&&d>=3200&&!inFilm)enterFilm();
 if(n===4){
  const y=Math.round(6+89*smooth((d-900)/5000));
  const c=d>1900;
  if(+$('years').value!==y||choices[0]!==c){choices[0]=c;$('years').value=y;risk()}
 }
 if(n===5){
  const c=d<3150? -1 : d<5800?2:4,example=d>=5800,reg=d<7850&&example;
  if(fac!==c||ex!==example||reg!==low)score(c,example,reg)
 }
 if(n===6&&d>=3300){
  let v=5*Math.round((120+45*smooth((d-3650)/2600)-25*smooth((d-6600)/1200))/5);
  if(!pressureOn||+$('bp').value!==v)pressure(true,v)
 }
 if(n===7){
  let l=d<3050?-1:d<4720?0:d<6810?1:2;
  if(l!==wall){if(l<0)lipid(0);else layer(l)}
 }
 if(n===10){
  let b=d<3250?0:d<5900?1:2;if(stroke!==b)brain(b)
 }
 return d
}
function tick(now){
 if(!running)return;
 clock=Math.max(0,now-base);
 if(inFilm&&!flight.ended&&clock>12000){
   clock=11800+Math.max(0,(flight.currentTime-2.6)*1000);
   base=now-clock
 }
 if(clock>=times.at(-1)){stop();return}
 atTime(clock);$('show').style.setProperty('--pace',clock/times.at(-1)*100+'%');
 if(running)anim=requestAnimationFrame(tick);
}
function start(from){
 if(!pausedRun){flight.muted=true;text('audio','Звук')}
 if(!pausedRun){if(inFilm)leaveFilm();go(from);clock=starts[from]}
 else if(inFilm&&!flight.ended){play(flight);text('hold','Пауза')}
 base=performance.now()-clock;running=true;pausedRun=false;body.classList.add('running');
 text('autoLabel','Пауза');anim=requestAnimationFrame(tick)
}
function pauseShow(){
 pausedRun=true;stop();
 if(inFilm){flight.pause();text('hold','Пуск')}
 text('autoLabel','Продолжить')
}
const intro=$('intro'),prologue=$('prologue'),cue=$('cue');
let introSeen=false,opening=false,continueAfter=false,introRAF=0,introToken=0;
const lines=[
 [.35,4.85,'Сердце может <i>молчать.</i>'],
 [5.22,12.2,'Изменения в коронарных сосудах начинаются <i>раньше симптомов.</i>'],
 [18,22.15,'Их можно увидеть <i>вовремя.</i>']
];
function introState(){
 text('sound',intro.muted?'Включить звук':'Выключить звук');
 text('introHold',intro.paused?'Пуск':'Пауза')
}
function renderIntro(){
 if(!opening)return;
 const t=intro.currentTime;
 if(t>=23.965){finishIntro();return}
 const line=lines.find(([a,b])=>a<=t&&t<=b);
 if(line){
  text('cue',line[2]);cue.classList.toggle('long',line===lines[1]);
  cue.style.opacity=smooth((t-line[0])/.54)*smooth((line[1]-t)/.58)
 }else cue.style.opacity=0;
 intro.style.objectPosition=(50-34*smooth((t-21)/1.9))+'% 50%';
 prologue.style.opacity=1-smooth((t-22.44)/1.49);
 $('introProgress').style.transform='scaleX('+cap(t/24)+')';
 if(!intro.paused)introRAF=requestAnimationFrame(renderIntro)
}
function finishIntro(advance=continueAfter){
 if(!opening)return;
 ++introToken;introSeen=true;opening=false;cancelAnimationFrame(introRAF);
 intro.pause();prologue.hidden=true;$('show').inert=false;
 body.classList.remove('opening');body.classList.add('afterFilm');
 setTimeout(()=>body.classList.remove('afterFilm'),850);
 if(advance){start(1);if(document.hidden)pauseShow()}
}
function runIntro(){
 const id=introToken;
 $('launch').hidden=true;
 intro.play().catch(()=>{
  if(id!==introToken||!opening||document.hidden)return;
  if(intro.error){finishIntro();return}
  if(!intro.muted){intro.muted=true;introState();runIntro();return}
  $('launch').hidden=false;introState()
 })
}
function startIntro(advance,sound){
 stop();pausedRun=false;go(1,false);opening=true;continueAfter=advance;
 ++introToken;body.classList.add('opening');$('show').inert=true;
 prologue.hidden=false;prologue.style.opacity=1;intro.muted=!sound;
 if(intro.error)intro.load();
 intro.currentTime=0;introState();renderIntro();runIntro()
}
function toggleIntro(){if(intro.paused)runIntro();else intro.pause()}
intro.addEventListener('play',()=>{cancelAnimationFrame(introRAF);introState();renderIntro()});
intro.addEventListener('pause',()=>{cancelAnimationFrame(introRAF);if(opening)prologue.style.opacity=1;introState()});
intro.addEventListener('ended',()=>finishIntro());
intro.addEventListener('error',()=>finishIntro());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&opening)intro.pause()});
on('skip',()=>finishIntro());on('introHold',toggleIntro);
on('launch',()=>{intro.muted=false;introState();runIntro()});
on('sound',()=>{intro.muted=!intro.muted;introState();if(intro.paused)runIntro()});
on('reel',()=>startIntro(false,true));
on('auto',()=>running?pauseShow():page===1&&!pausedRun&&!introSeen?startIntro(true,true):start(page));

on('replay',()=>{dialog.close();startIntro(true,true)});
document.addEventListener('pointerdown',e=>{if(pausedRun&&!e.target.closest('#auto')){pausedRun=false;text('autoLabel','Автопоказ')}},{capture:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)pauseShow()});
go(+location.hash.slice(1)||1,false);
const playAll=new URLSearchParams(location.search).get('play')==='1';
if(!rendering&&!location.hash&&(playAll||!reduced.matches))startIntro(playAll,false);
if(rendering){
 body.classList.add('render');
 const ready=Promise.all(['objects.webp','people.webp','slide01-hero.webp','vessel-mid.webp','vessel-early.webp','vessel-late.webp','vessel-pressure-peak.webp'].map(n=>{const i=new Image;i.src='assets/'+n;return i.decode()}));
 const seekTo=async(v,t)=>{
  if(v.readyState<1)await new Promise(resolve=>v.addEventListener('loadedmetadata',resolve,{once:true}));
  if(Math.abs(v.currentTime-t)<.003&&v.readyState>=2&&!v.seeking)return;
  await new Promise(resolve=>{v.addEventListener('seeked',resolve,{once:true});v.currentTime=t})
 };
 window.captureFrame=async t=>{
  await ready;const d=atTime(t);
  if(page===5)window.paintTree(d/1000);
  if(page===6)window.pulseAt(d/1000);
  if(page===7)window.lipidAt(d/1000);
  if(page===3&&inFilm)await seekTo(flight,Math.min(19.958,2.6+(d-3200)/1000));
  else if(page===3)await seekTo(heart,(d%1000)/1000);
  if(page===4||page===6||page===7){
    let phase=page===4?+$('years').value/100:page===6?(+$('bp').value-110)/60:smooth((d-4720)/1230)+smooth((d-6810)/1230);
    if(page===4||pressureOn&&page===6||wall>=0&&page===7)$('vessel').drawAt(d/1000,phase)
  }
  if(page===10)$('flow').drawAt(d/1000,smooth((d-3250)/580),smooth((d-5900)/1700));
  const current=document.querySelector('.art.on');
  let local=page===6&&pressureOn?d-3300:page===7&&wall>=0?d-3050:d;
  current.style.opacity=smooth((local+140)/825);
  if(page===1)current.style.opacity=1;
  if(page===3&&inFilm)film.style.opacity=smooth((d-3200)/420);
  for(const a of document.getAnimations()){if(!a.animationName)continue;a.pause();a.currentTime=(a.animationName==='fade'&&inFilm)?d-3200:d}
  await document.fonts.ready;
 }
}
