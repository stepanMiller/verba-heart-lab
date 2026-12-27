import assert from 'node:assert/strict';
import {test} from 'node:test';
import {sample, prevent, score2, mmolPerMg} from '../models.mjs';
const pct = v => +(100*v).toFixed(1);
test('SCORE2 | published case used in scene 12 and its female counterpart',()=>{
  for(const [sex,low,veryHigh] of [['m',5.9,14],['f',4.2,13.7]]) {
    const r=score2({...sample,sex}).regions.map(pct);
    assert.deepEqual([r[0],r[3]],[low,veryHigh]);
  }
});
test('SCORE2 | U-Prevent public worked example (reported as an integer)',()=>{
  const r=score2({...sample,sex:'f',age:55,tc:7,hdl:1.5,smoke:false,region:0});
  assert.equal(Math.round(r.ten*100),3);
});
test('SCORE2 | Appendix Table 4 and HeartScore regression examples',()=>{
  for(const [sex,expected] of [['m',[6.3,8.1,8.8,15.1]],['f',[4.3,5.2,7.1,14.1]]]) {
    const r=score2({...sample,sex,tc:6.3,hdl:1.4}).regions.map(pct);
    assert.deepEqual(r,expected);
  }
  for(const [region,age,sex,smoke,sbp,tc,expected] of [[0,45,'m',false,110,5,1.1],[3,45,'f',true,140,5,6],[2,48,'m',true,160,8,10]]) {
    assert.equal(pct(score2({...sample,age,sex,smoke,sbp,tc,hdl:2,region}).ten),expected);
  }
});
test('SCORE2-OP | Appendix Table 3 and HeartScore regression examples',()=>{
  for(const [region,sex,smoke,sbp,tc,hdl,expected] of [
    [0,'m',true,140,5.5,1.3,18.6],[0,'f',true,140,5.5,1.3,15.2],
    [0,'m',false,140,5.5,1.3,13.3],[0,'f',false,110,5,2,6.1],
    [1,'m',true,140,5.5,1.3,23.9],[1,'f',true,140,5.5,1.3,20],
    [2,'m',true,140,6,1.3,29.2],[2,'f',true,110,5,2,19],
    [3,'m',true,140,6,1.3,40.8],[3,'f',true,140,6,1.3,46.2]
  ]) assert.equal(pct(score2({...sample,age:75,sex,smoke,sbp,tc,hdl,region}).ten),expected);
});
// Source: AHA PREVENT Online Calculator. Transcribed from CVD, ASCVD and HF
// results, in that order. No optional predictors. Inputs here are mg/dL.
const cases=[
  [{age:50,sex:'m',smoke:true,sbp:140,tc:213,hdl:50,egfr:90,bmi:25,diabetes:false,treated:false,statin:false},[6.5,4.3,2.6],[29.8,19.7,15.2]],
  [{age:59,sex:'f',smoke:false,sbp:158,tc:250,hdl:42,egfr:48,bmi:34,diabetes:true,treated:true,statin:true},[29.7,20,18],[62.8,46.3,46.9]],
  [{age:60,sex:'f',smoke:true,sbp:105,tc:180,hdl:65,egfr:110,bmi:23,diabetes:false,treated:false,statin:false},[5.2,2.7,2.7],null]
];
for(const [p,ten,thirty] of cases) test('AHA | '+p.sex+' '+p.age+' | all three outcomes',()=>{
  const r=prevent({...p,tc:p.tc*mmolPerMg,hdl:p.hdl*mmolPerMg});
  assert.deepEqual(r.ten.map(pct),ten);
  assert.deepEqual(r.thirty?.map(pct)??null,thirty);
});
test('Ranges and exclusions, no extrapolation',()=>{
  for(let age=25;age<96;age++){
    const q={...sample,age};
    assert.equal(score2(q).model,age<40||age>89?undefined:age<70?'SCORE2':'SCORE2-OP');
    assert.equal(!!prevent(q).ten,age>=30&&age<=79);
    assert.equal(!!prevent(q).thirty,age>=30&&age<=59);
  }
  for(const patch of [{diabetes:true},{egfr:59},{statin:true},{region:4},{age:49.1}]) assert.ok(score2({...sample,...patch}).error);
  for(const patch of [{tc:3.3},{tc:8.3},{hdl:.5},{hdl:2.6},{bmi:18.4},{bmi:40},{egfr:14},{egfr:141},{sbp:89},{sbp:201},{tc:NaN},{age:41.5}]) assert.ok(prevent({...sample,...patch}).error);
  for(const patch of [{tc:130*mmolPerMg,hdl:20*mmolPerMg,egfr:15,bmi:18.5,sbp:90},{tc:320*mmolPerMg,hdl:100*mmolPerMg,egfr:140,bmi:39.9,sbp:200}]) assert.ok(prevent({...sample,...patch}).ten);
});
test('Independent endpoints and exclusions of non-model terms',()=>{
  for(const year of ['ten','thirty']){
    const a=prevent(sample)[year], b=prevent({...sample,bmi:36})[year], c=prevent({...sample,statin:true,tc:6})[year];
    assert.deepEqual(a.slice(0,2),b.slice(0,2));assert.notEqual(a[2],b[2]);assert.equal(a[2],c[2]);
    assert.deepEqual(a,prevent({...sample,region:0,hba1c:8,cac:70})[year]);
  }
});
