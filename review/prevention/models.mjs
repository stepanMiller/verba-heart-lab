// SCORE2, EHJ 2021 ehab309 and Hageman et al., Table 1.
// SCORE2-OP, EHJ 2021 ehab312, supplementary methods. Primary prevention.
// Calibrations ordered by population: low, moderate, high, very high.
const esc = {
  score: {
    m: { survival: .9605, beta: [.3742,.6012,.2777,.1458,-.2698,-.0755,-.0255,-.0281,.0426],
      scale: [[-.5699,.7476],[-.1565,.8009],[.3207,.9360],[.5836,.8294]] },
    f: { survival: .9776, beta: [.4648,.7744,.3131,.1002,-.2606,-.1088,-.0277,-.0226,.0613],
      scale: [[-.7380,.7019],[-.3143,.7701],[.5710,.9369],[.9412,.8329]] }
  },
  op: {
    m: { survival: .7576, offset: -.0929, beta: [.0634,.3524,.0094,.0850,-.3564,-.0247,-.0005,.0073,.0091],
      scale: [[-.34,1.19],[.01,1.25],[.08,1.15],[.05,.70]] },
    f: { survival: .8082, offset: -.2290, beta: [.0789,.4921,.0102,.0605,-.3040,-.0255,-.0004,-.0009,.0154],
      scale: [[-.52,1.01],[-.10,1.10],[.38,1.09],[.38,.69]] }
  }
};
export const mmolPerMg = .02586;
export const sample = Object.freeze({age:50, sex:'m', smoke:true, sbp:140, tc:5.5, hdl:1.3, region:3,
  // Additional, explicitly synthetic values for the PREVENT demonstration.
  egfr:90, bmi:25, diabetes:false, treated:false, statin:false});
const dot = (x,b) => x.reduce((s,v,i)=>s+v*b[i],0);
const range = (value,min,max) => Number.isFinite(value) && value >= min-1e-10 && value <= max+1e-10;
const err = (field,message)=>({field,message});
export function validate(p, kind) {
  const aha = kind==='prevent';
  if(!aha && kind!=='esc') return err('kind','Выберите модель.');
  if(!['f','m'].includes(p.sex) || typeof p.smoke!=='boolean') return err('sex','Укажите пол и статус курения.');
  if(!Number.isInteger(p.age) || !(aha?range(p.age,30,79):range(p.age,40,89)))
    return err('age',aha ? 'Для PREVENT укажите возраст от 30 до 79 лет.' : 'Для SCORE2 и SCORE2-OP укажите возраст от 40 до 89 лет.');
  if(!Number.isInteger(p.sbp) || !range(p.sbp,90,200)) return err('sbp','Для примера укажите верхнее давление от 90 до 200 мм рт. ст.');
  if(!range(p.tc,aha?130*mmolPerMg:3,aha?320*mmolPerMg:8)) return err('tc',aha?'Общий холестерин вне диапазона PREVENT.':'Для примера нужен общий холестерин от 3 до 8 ммоль/л.');
  if(!range(p.hdl,aha?20*mmolPerMg:.5,aha?100*mmolPerMg:3)) return err('hdl',aha?'ХС ЛПВП вне диапазона PREVENT.':'Для примера нужен ХС ЛПВП от 0,5 до 3 ммоль/л.');
  if(p.hdl>=p.tc) return err('hdl','Холестерин ЛПВП должен быть ниже общего холестерина.');
  if(!aha) {
    if(![0,1,2,3].includes(p.region)) return err('region','Выберите регион риска ESC.');
    if(p.diabetes!==false) return err('diabetes','При диабете обычные шкалы SCORE2 и SCORE2-OP здесь не применяются.');
    if(!Number.isFinite(p.egfr)||p.egfr<60) return err('egfr','При сниженной или неизвестной рСКФ нужна отдельная оценка функции почек.');
    if(p.statin!==false) return err('statin','Для этой оценки ESC нужны исходные липиды до начала терапии статинами.');
  } else {
    if(!range(p.egfr,15,140)) return err('egfr','Укажите рСКФ от 15 до 140 мл/мин/1,73 м².');
    if(!range(p.bmi,18.5,39.9)) return err('bmi','Укажите ИМТ от 18,5 до 39,9 кг/м².');
    if(![p.diabetes,p.treated,p.statin].every(v=>typeof v==='boolean')) return err('diabetes','Уточните сведения о диабете и терапии.');
  }
  return null;
}
export function score2(p) {
  const error=validate(p,'esc');
  if(error) return {error};
  const op=p.age>=70;
  const {survival,offset=0,beta,scale}=esc[op?'op':'score'][p.sex];
  const a=op?p.age-73:(p.age-60)/5;
  const s=+p.smoke, b=op?p.sbp-150:(p.sbp-120)/20;
  const c=p.tc-6, h=op?p.hdl-1.4:(p.hdl-1.3)/.5;
  // Diabetes is excluded from this teaching population. Its terms are zero.
  const eta=offset+dot([a,s,b,c,h,a*s,a*b,a*c,a*h],beta);
  const logHazard=Math.log(-Math.log(survival))+eta;
  const regions=scale.map(([k,l])=>-Math.expm1(-Math.exp(k+l*logHazard)));
  return {model:op?'SCORE2-OP':'SCORE2',regions,ten:regions[p.region]};
}

// Khan et al., Circulation 2024, doi:10.1161/CIRCULATIONAHA.123.067626.
// Published base equations. Columns: CVD (F,M), ASCVD (F,M), HF (F,M).
// Rows match features() below. Zero for terms excluded from a specific model.
const beta10 = [
  [0.7939329, 0.7688528, 0.719883, 0.7099847, 0.8998235, 0.8972642], // Age per 10 years
  [0,0,0,0,0,0], // quadratic age term only at 30 years
  [0.0305239, 0.0736174, 0.1176967, 0.1658663, 0, 0], // non-HDL-C per 1 mmol/L
  [-0.1606857, -0.0954431, -0.151185, -0.1144285, 0, 0], // HDL-C per 0.3 mmol/L
  [-0.2394003, -0.4347345, -0.0835358, -0.2837212, -0.4559771, -0.6811466], // SBP <110 per 20 mmHg
  [0.3600781, 0.3362658, 0.3592852, 0.3239977, 0.3576505, 0.3634461], // SBP ≥110 per 20 mmHg
  [0.8667604, 0.7692857, 0.8348585, 0.7189597, 1.038346, 0.923776], // Diabetes
  [0.5360739, 0.4386871, 0.4831078, 0.3956973, 0.583916, 0.5023736], // Current smoking
  [0, 0, 0, 0, -0.0072294, -0.0485841], // BMI <30, per 5 kg/m2
  [0, 0, 0, 0, 0.2997706, 0.3726929], // BMI 30+, per 5 kg/m2
  [0.6045917, 0.5378979, 0.4864619, 0.3690075, 0.7451638, 0.6926917], // eGFR <60, per -15 ml
  [0.0433769, 0.0164827, 0.0397779, 0.0203619, 0.0557087, 0.0251827], // eGFR 60+, per -15 ml
  [0.3151672, 0.288879, 0.2265309, 0.2036522, 0.3534442, 0.2980922], // Anti-hypertensive use
  [-0.1477655, -0.1337349, -0.0592374, -0.0865581, 0, 0], // Statin use
  [-0.0663612, -0.0475924, -0.0395762, -0.0322916, -0.0981511, -0.0497731], // Treated SBP ≥110 mm Hg per 20 mm Hg
  [0.1197879, 0.150273, 0.0844423, 0.114563, 0, 0], // Treated non-HDL-C
  [-0.0819715, -0.0517874, -0.0567839, -0.0300005, 0, 0], // Age per 10yr * non-HDL-C per 1 mmol/L
  [0.0306769, 0.0191169, 0.0325692, 0.0232747, 0, 0], // Age per 10yr * HDL-C per 0.3 mmol/L
  [-0.0946348, -0.1049477, -0.1035985, -0.0927024, -0.0946663, -0.1289201], // Age per 10yr * SBP ≥110 mm Hg per 20 mmHg
  [-0.27057, -0.2251948, -0.2417542, -0.2018525, -0.3581041, -0.3040924], // Age per 10yr * diabetes
  [-0.078715, -0.0895067, -0.0791142, -0.0970527, -0.1159453, -0.1401688], // Age per 10yr * current smoking
  [0, 0, 0, 0, -0.003878, 0.0068126], // Age per 10yr * BMI 30+ per 5 kg/m2
  [-0.1637806, -0.1543702, -0.1671492, -0.1217081, -0.1884289, -0.1797778], // Age per 10yr * eGFR <60, per -15 ml
  [-3.307728, -3.031168, -3.819975, -3.500655, -4.310409, -3.946391], // Constant
];
const beta30 = [
  [0.5503079, 0.4627309, 0.4669202, 0.3994099, 0.6254374, 0.5681541], // Age per 10 years
  [-0.0928369, -0.0984281, -0.0893118, -0.0937484, -0.0983038, -0.1048388], // Age per 10 years squared
  [0.0409794, 0.0836088, 0.1256901, 0.1744643, 0, 0], // non-HDL-C per 1 mmol/L
  [-0.1663306, -0.1029824, -0.1542255, -0.120203, 0, 0], // HDL-C per 0.3 mmol/L
  [-0.1628654, -0.2140352, -0.0018093, -0.0665117, -0.3919241, -0.4761564], // SBP <110 per 20 mmHg
  [0.3299505, 0.2904325, 0.322949, 0.2753037, 0.3142295, 0.30324], // SBP ≥110 per 20 mmHg
  [0.6793894, 0.5331276, 0.6296707, 0.4790257, 0.8330787, 0.6840338], // Diabetes
  [0.3196112, 0.2141914, 0.268292, 0.1782635, 0.3438651, 0.2656273], // Current smoking
  [0, 0, 0, 0, 0.0594874, 0.0833107], // BMI <30, per 5 kg/m2
  [0, 0, 0, 0, 0.2525536, 0.26999], // BMI 30+, per 5 kg/m2
  [0.1857101, 0.1155556, 0.100106, -0.0218789, 0.2981642, 0.2541805], // eGFR <60, per -15 ml
  [0.0553528, 0.0603775, 0.0499663, 0.0602553, 0.0667159, 0.0638923], // eGFR 60+, per -15 ml
  [0.2894, 0.232714, 0.1875292, 0.1421182, 0.333921, 0.2583631], // Anti-hypertensive use
  [-0.075688, -0.0272112, 0.0152476, 0.0135996, 0, 0], // Statin use
  [-0.056367, -0.0384488, -0.0276123, -0.0218265, -0.0893177, -0.0391938], // Treated SBP ≥110 mm Hg per 20 mm Hg
  [0.1071019, 0.134192, 0.0736147, 0.1013148, 0, 0], // Treated non-HDL-C
  [-0.0751438, -0.0511759, -0.0521962, -0.0312619, 0, 0], // Age per 10yr * non-HDL-C per 1 mmol/L
  [0.0301786, 0.0165865, 0.0316918, 0.020673, 0, 0], // Age per 10yr * HDL-C per 0.3 mmol/L
  [-0.0998776, -0.1101437, -0.1046101, -0.0920935, -0.0974299, -0.1269124], // Age per 10yr * SBP ≥110 mm Hg per 20 mmHg
  [-0.3206166, -0.2585943, -0.2727793, -0.2159947, -0.404855, -0.3273572], // Age per 10yr * diabetes
  [-0.1607862, -0.1566406, -0.1530907, -0.1548811, -0.1982991, -0.2043019], // Age per 10yr * current smoking
  [0, 0, 0, 0, -0.0035619, -0.0182831], // Age per 10yr * BMI 30+ per 5 kg/m2
  [-0.1450788, -0.1166776, -0.1299149, -0.0712547, -0.1564215, -0.1342618], // Age per 10yr * eGFR <60, per -15 ml
  [-1.318827, -1.148204, -1.974074, -1.736444, -2.205379, -1.95751], // Constant
];
function features({age,tc,hdl,sbp,bmi,egfr,treated,statin,diabetes,smoke}) {
  const a=(age-55)/10, n=tc-hdl-3.5, h=(hdl-1.3)/.3;
  const b0=(Math.min(sbp,110)-110)/20, b1=(Math.max(sbp,110)-130)/20;
  const m0=(Math.min(bmi,30)-25)/5, m1=(Math.max(bmi,30)-30)/5;
  const g0=(60-Math.min(egfr,60))/15, g1=(90-Math.max(egfr,60))/15;
  return [a,a*a,n,h,b0,b1,+diabetes,+smoke,m0,m1,g0,g1,+treated,+statin,
    treated*b1,statin*n,a*n,a*h,a*b1,a*diabetes,a*smoke,a*m1,a*g0,1];
}
export function prevent(p) {
  const error=validate(p,'prevent');
  if(error) return {error};
  const x=features(p);
  function predict(table) {
    return ['CVD','ASCVD','HF'].map((_,j)=>{
      const col=j*2+Number(p.sex==='m');
      const logOdds=dot(x,table.map(row=>row[col]));
      return 1/(1+Math.exp(-logOdds));
    });
  }
  return {model:'PREVENT',ten:predict(beta10),thirty:p.age<=59?predict(beta30):null};
}
