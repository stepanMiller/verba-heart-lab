const page=(x,y,w,html,cls='',css='')=>'<div class="box '+cls+'" style="left:'+x+'px;top:'+y+'px;width:'+w+'px;'+css+'">'+html+'</div>';
const txt=(x,y,w,s,f=32,css='',cls='')=>page(x,y,w,s,'txt '+cls,'font-size:'+f+'px;'+css);
const head=(x,y,w,s,f=88,css='',cls='')=>page(x,y,w,s,'hd '+cls,'font-size:'+f+'px;'+css);
const cap=(x,y,w,s,css='')=>txt(x,y,w,s,20,css,'cap');
const hair=(x,y,w,color='#18342b44')=>page(x,y,w,'','','height:1.5px;background:'+color);
const full=style=>page(0,0,1600,'','','height:900px;'+style);
const photo=(name,css='',cl='')=>page(0,0,1600,'<img src="'+asset(name)+'" style="width:100%;height:100%;object-fit:cover" alt="">',cl,'height:900px;'+css);
const num=i=>('0'+i).slice(-2);
const grad=(dir,colors)=>full('background:linear-gradient('+dir+','+colors+')');
const frame=(name,n,x,y,w,h,ax=.5,ay=.5,extra='',zoom=1)=>{
 let fw=Math.max(w,h*1.5)*1.012*zoom,fh=fw/1.5;
 return page(x,y,w,'<img class="living" src="'+asset(name+'.webp')+'" style="position:absolute;width:'+(fw*2)+'px;height:'+(fh*2)+'px;left:'+((w-fw)*ax-fw*(n%2))+'px;top:'+((h-fh)*ay-fh*(n>>1))+'px;transform-origin:'+(25+50*(n%2))+'% '+(25+50*(n>>1))+'%" alt="">','','height:'+h+'px;overflow:hidden;'+extra)
};
const cream=(from,to,col='#faf7ef')=>grad('90deg',col+' '+from+'%, '+col+'ee '+(from+(to-from)*.25)+'%,'+col+'00 '+to+'%');
const note=(s,w=1460,x=82,y=827,css='')=>txt(x,y,w,s,21,'line-height:1.28;'+css,'note');
function mark(i,dark=false){
 return page(83,56,141,'<img src="'+asset('mark.png')+'" width="138" style="'+(dark?'filter:brightness(0) invert(1);':'filter:brightness(.39) sepia(.26) hue-rotate(80deg)')+'" alt="VERBA">','mark')+
 txt(1453,58,70,num(i),23,'text-align:right;letter-spacing:2px;'+([2,7,11,13,14,15].includes(i)?'color:white;text-shadow:0 1px 7px #270f01;':''),'number');
}
const svg=(content,c='')=>page(0,0,1600,'<svg viewBox="0 0 1600 900" width="1600" height="900" xmlns="http://www.w3.org/2000/svg" fill="none">'+content+'</svg>',c,'pointer-events:none;');
const ring=(x,y,r,col='#fff7df')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+col+'" stroke-width="2"/><circle cx="'+x+'" cy="'+y+'" r="5" fill="'+col+'"/>';
const actions=(s)=>'<div class="acts">'+s+'</div>';
const nline=(n,x,y,text,w=735)=>page(x,y,w,'<span class="listnum">'+num(n)+'</span><span>'+text+'</span>','lineitem seq','--i:'+n);
function filaments(){
 let all='',pal=['#e6d0a1','#f7e9ce','#e0ae81','#d8cda3','#b5cbb4'];
 for(let i=0;i<5;i++){
  let y=312+94*i;
  for(let j=0;j<27;j++){
   let t=j/26-.5;const arc=156*t+Math.sin(5*i+3*j)*8;
   all+='<path d="M 546 '+y+' C 742 '+(y+arc)+' 800 '+(486-arc*.86)+' 991 483 S 1290 '+(178+153*i-arc*.3)+' 1612 '+(165+140*i+arc)+'" stroke="'+pal[i]+'" stroke-width="1.2" opacity="'+(.1+Math.abs(t)*.27)+'" />';
  }
  all+='<circle cx="546" cy="'+y+'" r="5.5" fill="#f1d5a4"/>';
 }
 return svg('<defs><radialGradient id="forest"><stop offset="0" stop-color="#27483b"/><stop offset="1" stop-color="#172e27" stop-opacity=".96"/></radialGradient></defs>'+all+'<circle cx="1212" cy="483" r="218" fill="url(#forest)" stroke="#ecdab5" stroke-width="1.3"/><circle cx="1212" cy="483" r="239" stroke="#ecdab54a" stroke-width="1"/><circle cx="993" cy="483" r="7" fill="#ffe4a8"/>','streams');
}
function wave(y,front,color,del){
 let z='';
 for(let k=-17;k<=17;k++){
 let d='M 93 '+(y+k*.9);
 for(let x=96;x<=1518;x+=4){
    let a=(x-front-2*k)/84;
    let dep=-94*Math.exp(-a*a)+28*Math.exp(-((a+1.68)**2)*1.87)-22*Math.exp(-((a+2.62)**2)*2.5);
    let f=y+dep*(1+.013*k)+k*.91+Math.sin(x*.008+k*.046)*k*.69;
    d+=' L '+x+' '+f.toFixed(1)
 }
 z+='<path d="'+d+'" stroke="'+color+'" opacity="'+(k===0?1:.165)+'" stroke-width="'+(k===0?3.5:1.35)+'"/>';
 }
 return svg(z+'<circle cx="'+front+'" cy="'+(y-94)+'" r="9" fill="'+color+'"/><circle cx="'+front+'" cy="'+(y-94)+'" r="18" stroke="'+color+'" opacity=".55"/>','wave '+del)
}
const rows=[['Какова электрическая активность сейчас?','ЭКГ'],['Как меняется ритм в обычной жизни?','Холтер'],['Как устроено и работает сердце?','ЭхоКГ'],['Как меняется давление днём и ночью?','СМАД'],['Насколько жёсткие артерии?','VaSera / CAVI']];
const data=[
()=>photo('slide01-hero.webp','','drift')+grad('90deg','#faf7ed98 0%,#faf7ed7c 32%,#faf7ed00 65%')+
 cap(88,193,850,'Профилактическая кардиология')+
 head(78,252,912,'Сердце<br><i>до симптомов</i>',133)+
 txt(87,553,675,'Как понять свой сердечно-сосудистый<br>риск и научиться им управлять',34)+
 hair(87,707,95)+txt(87,738,850,'Юлия Кондальская',30,'font-weight:600')+
 txt(87,791,880,'Врач-терапевт, кардиолог, заместитель главного врача<br>по медицинской части медицинского курорта VERBA',22),
()=>frame('people',0,227,0,1373,900,.6,.45)+cream(19,51)+
 head(76,186,796,'«Доктор, у меня<br><i>ничего не болит»</i>',91)+
 txt(85,467,708,'Зачем идти к кардиологу,<br>если я хорошо себя чувствую?',35)+
 hair(85,639,710)+
 cap(87,685,255,'Сегодня')+txt(87,735,275,'Как я себя<br>чувствую?',30)+
 cap(402,685,395,'В будущем')+txt(402,735,428,'От чего зависит<br>мой риск?',30,'','late'),
()=>page(0,0,1600,'<video id="beat" width="1600" height="900" poster="'+asset('cover.jpg')+'" src="'+asset('idle.mp4')+'" muted autoplay loop playsinline></video>','','height:900px')+
 cap(88,198,624,'Коронарные артерии')+head(81,248,745,'Как сердце<br><i>получает кровь?</i>',94)+
 txt(87,531,604,'Коронарные артерии доставляют кровь к сердечной мышце.',34)+
 page(86,734,550,'<button id="goFilm" class="enterfilm"><span><svg style="width:30px;height:30px;margin:14px" viewBox="0 0 28 28"><path d="M5 23 23 5M6 5h17v17"/></svg></span>Войти в артерию</button>'),
()=>photo('vessel-mid.webp','left:370px;width:1420px;','vessel')+cream(39,62)+
 head(79,163,842,'Один возраст.<br><i>Разный риск.</i>',90)+
 txt(85,384,700,'Двое мужчин чувствуют себя хорошо.<br>Какие факторы действуют на них годами?',30)+
 page(84,515,714,[
 ['Фактор','Первый мужчина','Второй мужчина'],['Курение','Не курит','Курит'],['Давление','В норме','Повышено'],['ЛПНП','В пределах цели','Выше цели']
 ].map((a,i)=>'<div class="cmp seq" style="--i:'+i+'"><b>'+a[0]+'</b><span>'+a[1]+'</span><em>'+a[2]+'</em></div>').join(''),'compare')+
 page(85,819,695,'<span>Сегодня</span><i></i><span>Спустя годы</span>','exposure')+
 note('Условный пример для двух ровесников.',680,84,756,'font-size:20px'),
()=>full('background:radial-gradient(ellipse at 75% 58%,#375344,#112c25 70%)')+filaments()+
 head(80,130,1450,'Как оценивают <i>общий риск?</i>',83)+
 ['Возраст и пол','Курение','Верхнее давление','Общий холестерин и ЛПВП','Регион риска'].map((s,k)=>txt(87,289+k*94,455,s,30,'--i:'+k+';','seq')).join('')+
 cap(1089,338,245,'SCORE2','text-align:center;color:#f6d59e;letter-spacing:5px')+
 head(1000,357,423,'10',183,'text-align:center;letter-spacing:-5px;')+
 head(1100,552,225,'<i>лет</i>',58,'text-align:center')+
 txt(87,773,1440,'SCORE2 оценивает вероятность первого сердечно-сосудистого события за 10 лет.',31,'color:#f9eedc'),
()=>frame('people',1,416,0,1184,900,.83,.55)+cream(39,64)+
 cap(87,162,740,'Давление в кабинете врача')+
 head(80,220,809,'«У меня рабочее <i>140</i>»',83)+
 txt(88,369,648,'Повышенное давление можно годами не чувствовать.',33)+
 hair(88,493,643)+
 cap(89,527,705,'Гипертония  ·  ESC 2024')+
 txt(87,578,761,'Верхнее ≥ 140 или нижнее ≥ 90',36,'font-weight:600;')+txt(88,668,687,'Повышенное давление ниже этих порогов<br>при верхнем 120–139 или нижнем 70–89.',28)+
 note('Единицы измерения · мм рт. ст. Показания проверяют повторно.',769,88,814),
()=>frame('objects',0,313,0,1287,900,.52,.58)+cream(27,54,'#faf4eb')+
 head(80,163,840,'Что стоит за цифрой<br><i>холестерина?</i>',82)+
 txt(88,404,640,'Холестерин ЛПНП',37,'font-weight:600;')+
 txt(87,472,590,'Целевой уровень зависит от общего сердечно-сосудистого риска.',30)+
 hair(88,600,586)+
 txt(87,626,645,'Липопротеин(а)',37,'font-weight:600;','late')+
 txt(87,687,544,'Его уровень во многом определяет наследственность.',30,'','late')+
 note('Частица показана условно.',570,88,828),
()=>head(79,130,1465,'Как образуется <i>тромб</i>',92)+
 ['vessel-mid','thrombus-rupture','thrombus-formed'].map((f,i)=>page(84+i*488,278,460,'<div class="cutpic"><img src="'+asset(f+'.webp')+'" alt=""></div><div class="sub"><span class="fig">'+num(i+1)+'</span>'+['Бляшка','Разрыв','Тромб'][i]+'</div><div class="subcopy">'+['Кровь проходит по сосуду.','Покрышка бляшки разрывается.','Сгусток может перекрыть кровоток.'][i]+'</div>','trio seq','--i:'+i)).join('')+
 note('Показан один из возможных сценариев.',1410,84,831),
()=>full('background:linear-gradient(155deg,#fdfbf5,#eeede3)')+
 head(80,126,1450,'Насколько эластичны <i>артерии?</i>',81)+
 txt(86,259,1400,'У ровесников жёсткость сосудистой стенки может различаться.',31)+
 cap(94,368,565,'Более эластичная артерия')+cap(94,551,565,'Более жёсткая артерия','color:#913e2e')+
 wave(483,879,'#446b5a','slow')+wave(662,1299,'#a1432e','fast')+
 txt(87,755,1460,'В VERBA жёсткость артерий дополнительно оценивают на аппарате VaSera по индексу CAVI.',28)+
 note('Движение волны показано условно. CAVI не определяет точный возраст сосудов.',1480,87,824),
()=>frame('objects',1,461,0,1139,900,.52,.5)+cream(30,54,'#f9f4e9')+
 cap(87,173,625,'Ишемический инсульт')+head(80,242,740,'Что происходит<br><i>в мозге?</i>',93)+
 txt(88,500,586,'Если артерия перекрыта, участок мозга получает меньше крови и кислорода.',34)+
 txt(88,722,618,'Симптомы могут возникнуть внезапно.',29,'color:#823c2d','late'),
()=>frame('objects',2,850,0,750,900,.62,.49)+cream(55,72,'#faf8f0')+
 head(80,132,983,'Какое исследование<br><i>мне нужно?</i>',77)+
 rows.map((a,i)=>page(86,363+i*85,842,'<button class="method" data-method="'+i+'"><span>'+a[0]+'</span><b>'+a[1]+'</b></button>','seq','--i:'+i)).join('')+
 note('Врач выбирает исследования под конкретную задачу.',866,86,831),
()=>photo('slide09-patient.webp','','drift')+cream(31,67)+
 cap(87,148,852,'SCORE2    /    Учебный пример')+head(81,204,980,'50 лет. <i>Жалоб нет.</i>',94)+
 txt(87,345,841,'Мужчина курит. Верхнее давление 140 мм рт. ст.<br>Общий холестерин 5,5 ммоль/л, ЛПВП 1,3 ммоль/л.',29)+
 hair(85,481,828)+cap(88,514,831,'Риск первого события за 10 лет')+
 head(79,551,412,'5,9<span class="pct">%</span>',122,'color:#244e3e;','seq')+head(507,551,390,'14<span class="pct">%</span>',122,'color:#923f2e;--i:2;','seq')+
 txt(87,692,345,'Регион низкого риска',28)+txt(514,692,447,'Регион очень высокого риска',28)+
 note('Пример из публикации SCORE2, European Heart Journal, 2021.',905,88,820),
()=>frame('people',2,365,0,1235,900,.74,.44)+cream(38,59)+
 head(81,148,811,'На что я могу<br><i>повлиять?</i>',95)+
 txt(87,390,747,'Возраст и наследственность изменить нельзя.<br>Вместе с врачом выберите, с чего начать.',29)+
 ['Контроль давления','Отказ от курения','Уровень атерогенных липидов','Показатели обмена веществ','Физическая активность'].map((s,i)=>page(87,548+i*58,710,'<span>·</span>'+s,'bullet seq','--i:'+i)).join(''),
()=>frame('objects',3,620,0,980,900,.52,.4)+cream(43,64)+
 head(78,149,908,'Ваши следующие<br><i>90 дней</i>',90)+
 ['Оценить общий риск','Выбрать 1–3 главных фактора','Уточнить, нужны ли обследования','Согласовать с врачом план действий','Решить, когда проверить результат'].map((s,i)=>nline(i+1,86,390+i*78,s,755)).join('')+
 note('Срок повторной оценки индивидуален.',780,87,827),
()=>frame('people',3,0,0,1600,900,.5,.46)+grad('90deg','#f8f2e5eb 0%,#f8f2e5c2 24%,#f8f2e52e 54%,transparent 67%')+
 cap(87,191,818,'Кардиология до симптомов')+
 head(79,267,943,'Что я могу сделать<br><i>уже сегодня?</i>',98)+
 txt(86,560,681,'Снизить риск до нуля невозможно.<br>Но на многое можно повлиять заранее.',31)+
 txt(86,791,840,'Юлия Кондальская   ·   врач-терапевт, кардиолог',23)
];
