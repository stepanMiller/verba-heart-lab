import {score2,prevent,sample,mmolPerMg} from './models.mjs';
import {topics} from './topics.mjs';
import {notes} from './notes.mjs';

const byId=id=>document.getElementById(id);
const buttons=(key,callback)=>document.querySelectorAll('[data-'+key+']').forEach(b=>{
  b.addEventListener('click',()=>callback(b.dataset[key],b));
});
const mark=(key,value)=>document.querySelectorAll('[data-'+key+']').forEach(b=>{
  b.setAttribute('aria-pressed',String(b.dataset[key]===String(value)));
});
const sources={
  logo:'../../public/verba-wordmark.png',
  blood:'../../public/assets/slide06-lipids.webp',
  heart:'./assets/heart.webp',
  vessel:'../../public/assets/vessel-mid.webp',
  elastic:'../../public/assets/vessel-early.webp',
  stiff:'../../public/assets/vessel-stiff.webp'
};
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const phone=matchMedia('(max-width: 800px)');
const scrollOptions=()=>({block:'start',behavior:reduce.matches?'instant':'smooth'});
const num=(n,d=1)=>n.toFixed(d).replace('.',',');
const pct=x=>x<.0005?'&lt;0,1':num(100*x);
const question=[
  'Каков риск первого сердечно-сосудистого события, включая инфаркт, инсульт или сердечную недостаточность?',
  'Каков риск инфаркта, смерти от ишемической болезни сердца или инсульта?',
  'Каков риск развития сердечной недостаточности?'
];
const p={...sample};
let kind='esc',unit='mmol',endpoint=0,years=10;
const numbers=['age','sbp','tc','hdl','egfr','bmi'];
const flags=['smoke','diabetes','treated','statin'];
const lipid=id=>id==='tc'||id==='hdl';
function displayField(id) {
  if(!Number.isFinite(p[id])) {byId(id).value='';return}
  const v=lipid(id)&&unit==='mg'?p[id]/mmolPerMg:p[id];
  byId(id).value=Number(v.toFixed(lipid(id)?3:2)).toString().replace('.',',');
}
function render(){
  const aha=kind==='prevent';
  const r=aha?prevent(p):score2(p);
  const in30=p.age>=30&&p.age<=59&&Number.isInteger(p.age);
  if(!in30) years=10;
  byId('risk').classList.toggle('is-aha',aha);
  byId('esc-tab').textContent=p.age>=70&&p.age<=89?'SCORE2-OP':'SCORE2';
  byId('where').hidden=aha;
  byId('what').hidden=!aha;
  byId('more').hidden=!aha;
  byId('question').textContent=aha?question[endpoint]:'Какова вероятность инфаркта, инсульта или смерти от сердечно-сосудистого заболевания в ближайшие 10 лет?';
  byId('time-note').textContent=in30?'Модель США. Для России не калибрована.':'Для России не калибрована. Прогноз на 30 лет доступен с 30 до 59 лет.';
  const tab30=document.querySelector('[data-years="30"]');
  tab30.disabled=!in30;
  mark('kind',kind);
  mark('sex',p.sex);
  mark('years',years);
  if(Number.isFinite(p.sbp)) byId('slider').value=p.sbp;
  byId('slider').style.setProperty('--x',((+byId('slider').value-90)/110*100)+'%');
  byId('hint').textContent=aha?'Для PREVENT рСКФ, ИМТ, диабет и терапия заданы условно. '+(endpoint===2?'Липиды и статин в расчёт СН не входят.':'ИМТ влияет только на прогноз сердечной недостаточности.'):'SCORE2 в 40–69 лет, SCORE2-OP в 70–89 лет. Пример без ССЗ, диабета, хронической болезни почек и семейной гиперхолестеринемии.';
  byId('model').textContent=aha?'PREVENT-'+['CVD','ASCVD','HF'][endpoint]:byId('esc-tab').textContent;
  byId('alert').hidden=!r.error;
  byId('alert').textContent=r.error?.message||'';
  if(!aha && ['egfr','statin','diabetes'].includes(r.error?.field))byId('alert').textContent+=' Проверьте вкладку PREVENT или сбросьте пример.';
  if(aha && r.error && lipid(r.error.field)){
    const label=r.error.field==='tc'?'Общий холестерин':'ХС ЛПВП';
    const bound=r.error.field==='tc'?['3,362–8,275','130–320']:['0,518–2,586','20–100'];
    byId('alert').textContent=label+' для PREVENT, '+(unit==='mg'?bound[1]+' мг/дл.':bound[0]+' ммоль/л.');
  }
  for(const id of numbers)byId(id).setAttribute('aria-invalid',String(r.error?.field===id));
  const bad=!!r.error;
  byId('compare').hidden=aha||bad;
  byId('readout').classList.toggle('invalid',bad);
  byId('time-note').hidden=bad;
  const v=bad?0:aha?(years===30?r.thirty:r.ten)[endpoint]:r.ten;
  byId('arc').setAttribute('stroke-dasharray',100*v+' 100');
  byId('point').style.transform='rotate('+(360*v)+'deg)';
  byId('value').innerHTML=bad?'<span class="oops">Проверьте<br>данные</span>':pct(v)+'<span>%</span>';
  byId('horizon').textContent=bad?'':('за '+(aha?years:10)+' лет');
  if(!aha&&!bad){
    const alt=p.region===3?0:3;
    byId('compare').innerHTML=(alt===0?'В регионе низкого риска':'В регионе очень высокого риска')+' <strong>'+pct(r.regions[alt])+'%</strong> <span aria-hidden="true">↗</span>';
  }
}
for(const id of numbers) {
  const field=byId(id);
  field.addEventListener('input',()=>{
    const v=field.value.trim().replace(',','.');
    p[id]=/^\d+(\.\d*)?$/.test(v)?Number(v)*(lipid(id)&&unit==='mg'?mmolPerMg:1):NaN;
    render();
  });
  field.addEventListener('blur',()=>{if(Number.isFinite(p[id]))displayField(id)});
}
for(const id of flags)byId(id).addEventListener('change',e=>{p[id]=e.target.checked;render()});
byId('units').addEventListener('change',e=>{unit=e.target.value;displayField('tc');displayField('hdl');render()});
byId('slider').addEventListener('input',e=>{p.sbp=+e.target.value;displayField('sbp');render()});
byId('region').addEventListener('change',e=>{p.region=+e.target.value;render()});
byId('compare').addEventListener('click',()=>{p.region=p.region===3?0:3;byId('region').value=p.region;render()});
byId('endpoint').addEventListener('change',e=>{endpoint=+e.target.value;render()});
buttons('sex',s=>{p.sex=s;render()});
buttons('kind',k=>{kind=k;render()});
buttons('years',v=>{years=+v;render()});
function reset(){
  Object.assign(p,sample);
  unit='mmol';years=10;endpoint=0;
  byId('endpoint').value='0';byId('region').value=p.region;byId('units').value=unit;
  for(const id of numbers)displayField(id);
  for(const id of flags)byId(id).checked=p[id];
  render();
}
byId('reset').addEventListener('click',reset);
reset();

const titleList=['Оценка риска',...topics.map(t=>t.label)];
const ids=['risk',...topics.map(t=>t.id)];
function buildDiagnostics(t,idx) {
  const section=document.createElement('section');
  section.className='screen diagnostics '+t.id;
  section.id=t.id;
  section.setAttribute('aria-labelledby',t.id+'-title');
  const cavi=t.id==='function'?`<div class="wave-art" hidden>
    <img src="${sources.elastic}" class="elastic" alt="">
    <img src="${sources.stiff}" class="stiff" alt="">
    <div class="vascular-wave"></div></div>`:'';
  section.innerHTML=`<div class="diag-layout">
    <div class="diag-copy">
      <div class="eyebrow">${t.label}</div>
      <h2 id="${t.id}-title">${t.title}</h2>
      <p class="lead">${t.intro}</p>
    </div>
    <div class="art" aria-hidden="true">
      <img class="still" alt="" draggable="false" src="${sources[t.art]}">${cavi}
    </div>
    <div class="menu" role="group" aria-label="${t.label}">
      ${t.items.map(([name],i)=>`<div class="method"><button type="button" class="method-pick" data-item="${i}" aria-controls="${t.id}-reading"><span>${name}</span><i aria-hidden="true">↗</i></button></div>`).join('')}
    </div>
    <div class="panel" id="${t.id}-reading" aria-live="polite"></div>
  </div>`;
  byId('review').append(section);
  const layout=section.querySelector('.diag-layout');
  const choices=[...section.querySelectorAll('button.method-pick')];
  const panel=section.querySelector('.panel');
  const wave=section.querySelector('.wave-art');
  const art=section.querySelector('.art'), menu=section.querySelector('.menu');
  let active=t.start??0;
  function place() {
    const parent=phone.matches?choices[active].parentNode:layout;
    if(panel.parentNode!==parent)parent.append(panel);
    if(wave && phone.matches && !wave.hidden)panel.prepend(art);
    else if(art.parentNode!==layout)layout.insertBefore(art,menu);
  }
  function show(i,clicked=false) {
    if(art.parentNode===panel)layout.insertBefore(art,menu);
    active=i;
    const [method,level,query,copy,trace,alternate]=t.items[i];
    choices.forEach((b,j)=>{
      b.setAttribute('aria-pressed',String(j===i));
      b.parentNode.classList.toggle('is-picked',i===j);
    });
    const isCavi=alternate==='cavi';
    if(wave){
      wave.hidden=!isCavi;
      wave.classList.remove('is-stiff');
      section.querySelector('.still').hidden=isCavi;
    }
    section.classList.toggle('is-cavi',isCavi);
    const diagram=trace?`<svg class="trace" viewBox="0 0 120 72" aria-hidden="true"><path d="${trace}"/></svg>`:'';
    const choice=isCavi?`<div class="trajectories" role="group" aria-label="Сравнение пульсовых волн">
      <button type="button" data-wave="elastic" aria-pressed="true">A · Эластичность сохранена</button>
      <button type="button" data-wave="stiff" aria-pressed="false">B · Волна быстрее</button>
      </div>`:'';
    panel.innerHTML=`<div class="reading">
      <div class="level micro">${level}</div>
      <div class="query"><h3>${query}</h3>${diagram}</div>
      ${choice}
      <dl>${copy.map(([name,answer])=>`<div><dt>${name}</dt> <dd>${answer}</dd></div>`).join('')}</dl>
    </div>`;
    if(isCavi)buttons('wave',key=>{
      wave.classList.toggle('is-stiff',key==='stiff');
      mark('wave',key);
      if(phone.matches && art.getBoundingClientRect().top<0)art.scrollIntoView(scrollOptions());
    });
    place();
    if(clicked&&phone.matches) {
      const trigger=choices[i];
      if(trigger.getBoundingClientRect().top<0||panel.getBoundingClientRect().bottom>innerHeight-20)
        trigger.scrollIntoView(scrollOptions());
    }
  }
  choices.forEach((b,j)=>b.addEventListener('click',()=>show(j,true)));
  phone.addEventListener('change',place);
  show(active);
}
topics.forEach(buildDiagnostics);

const arrow=(index,dir)=>{
  const target=index+dir;
  const label=dir>0?'Следующая сцена':'Предыдущая сцена';
  return ids[target]?`<a class="circle" href="#${ids[target]}" aria-label="${label}">${dir>0?'→':'←'}</a>`:'<span class="ghost"></span>';
};
const screens=ids.map(byId);
screens.forEach((section,i)=>{
  section.insertAdjacentHTML('afterbegin',`<header class="topline">
    <img src="${sources.logo}" alt="VERBA" class="wordmark" draggable="false">
    <nav aria-label="Навигация по сценам">${arrow(i,-1)}<span>0${i+1}</span><i></i><span>04</span>${arrow(i,1)}</nav>
  </header>`);
  const n=(i+1)%4;
  section.insertAdjacentHTML('beforeend',`<footer class="footline">
    <button type="button" data-notes="${i}">${i===0?'Как читать результат':'Пояснения и источники'} <span>＋</span></button>
    <span>${i===0?'Учебный расчёт. Тактику определяет врач.':'Исследования подбирает врач. Иллюстрация условна.'}</span>
    <a href="#${ids[n]}">${titleList[n]} <span>${n?'↓':'↑'}</span></a>
  </footer>`);
});
const dialog=byId('notes');
buttons('notes',i=>{
  byId('body-notes').innerHTML=notes[+i];
  dialog.showModal();dialog.scrollTop=0;
});
byId('close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{
  if(e.target===dialog&&Math.abs(e.clientX-innerWidth/2)>dialog.offsetWidth/2)dialog.close();
});
document.addEventListener('keydown',e=>{
  if(dialog.open || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest('input,select,textarea,[contenteditable]'))return;
  if(phone.matches&&['ArrowUp','ArrowDown','PageDown','PageUp'].includes(e.key))return;
  const dir=['ArrowLeft','PageUp','ArrowUp'].includes(e.key)?-1:['ArrowRight','PageDown','ArrowDown'].includes(e.key)?1:0;
  if(!dir)return;
  const current=screens.findIndex(s=>s.getBoundingClientRect().bottom>innerHeight*.4);
  const next=screens[current+dir];
  if(next){
    e.preventDefault();
    if(document.activeElement instanceof HTMLElement) document.activeElement.blur();
    next.scrollIntoView(scrollOptions());
    history.replaceState(null,'','#'+next.id);
  }
});
const observer=new IntersectionObserver(entries=>{
  for(const entry of entries)entry.target.classList.toggle('in-view',entry.isIntersecting);
});
screens.forEach(s=>observer.observe(s));
if(ids.includes(location.hash.slice(1))) byId(location.hash.slice(1)).scrollIntoView({behavior:'instant'});

