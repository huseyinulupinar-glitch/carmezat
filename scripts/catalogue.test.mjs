import test from 'node:test';
import assert from 'node:assert/strict';
import {readCatalogue, merge, summarize} from './catalogue.mjs';

const {rows,brands}=readCatalogue();
const verified=rows.find(v=>v.sourceStatus==='verified');
const example={...verified,year:'2024',model:'Synthetic-test-model',pack:'Synthetic-test-trim'};
test('All embedded data structurally valid, no duplicate choice',()=>{
  assert.equal(merge(rows,[],brands).rows.length,rows.length);
  assert(summarize(rows).verified>0);
});
test('Duplicate verified imports are idempotent',()=>{
  assert.equal(merge(rows,[verified],brands).added,0);
});
test('Reject conflicting technical fields without changing existing catalogue',()=>{
  assert.throws(()=>merge(rows,[{...verified,hp:verified.hp+1}],brands),/Çakışan/);
});
test('Reject invalid date, unrecognized brand, missing source or data fields',()=>{
  for(const invalid of [{...example,year:'2200'},{...example,brand:'Unknown'},{...example,sources:[]},{...example,hp:null},{...example,pack:''},{...example,sourceStatus:'legacy'},{...example,sources:['javascript:alert(1)']}]) assert.throws(()=>merge(rows,[invalid],brands));
});
test('Valid distinct record adds exactly one row without fabricating other model years',()=>{
  const next=merge(rows,[example],brands);
  assert.equal(next.added,1);
  assert.equal(next.rows.filter(v=>v.model===example.model).length,1);
  assert.equal(next.rows.length,rows.length+1);
});
test('Year, engine, transmission and trim remain tied to the same record',()=>{
  const egea=rows.filter(v=>v.brand==='Fiat'&&v.model==='Egea'&&v.year==='2022');
  const manual=egea.filter(v=>v.engine==='1.4 Fire 95 HP');
  assert(manual.length>0&&manual.every(v=>v.trans==='Manuel'));
  assert(!egea.some(v=>v.pack==='Urban Plus'));
  const meg=rows.filter(v=>v.brand==='Renault'&&v.model==='Megane Sedan'&&v.year==='2024');
  assert.equal(meg.length,7);
  assert(!meg.some(v=>v.fuel==='Dizel'&&v.trans==='Manuel'));
  assert(!meg.some(v=>v.pack==='Joy Comfort'&&v.trans==='Manuel'));
  const golf=rows.filter(v=>v.brand==='Volkswagen'&&v.model==='Golf'&&v.year==='2025');
  assert.equal(golf.length,5);
  assert(!golf.some(v=>v.pack==='Impression'&&v.trans==='Otomatik'));
  assert(!golf.some(v=>v.hp===116&&v.pack==='R-Line'));
  const chr=rows.filter(v=>v.brand==='Toyota'&&v.model==='C-HR'&&v.year==='2024');
  assert.equal(chr.length,3);
  assert(chr.every(v=>v.trans==='Otomatik'&&v.fuel==='Hibrit'));
});

test('2025 VW additions preserve exact model-specific drivetrains and packages',()=>{
  const vw=model=>rows.filter(v=>v.brand==='Volkswagen'&&v.year==='2025'&&v.model===model);
  const taigo=vw('Taigo'); assert.equal(taigo.length,6); assert.deepEqual(taigo.filter(v=>v.trans==='Manuel').map(v=>v.pack),['Life']);
  assert(taigo.filter(v=>v.hp===150).every(v=>v.trans==='Otomatik'&&v.pack!=='Life'));
  const tiguan=vw('Tiguan'); assert.equal(tiguan.length,5); assert(tiguan.filter(v=>v.fuel==='Dizel').every(v=>v.drive==='4x4'&&v.pack!=='Life'));
  const tayron=vw('Tayron'); assert.equal(tayron.length,6); assert.equal(tayron.filter(v=>v.pack.includes('7 Koltuk')).length,3); assert(tayron.every(v=>v.trans==='Otomatik'&&v.fuel==='Hibrit'));
  const passat=vw('Passat'); assert.equal(passat.length,7); assert(passat.every(v=>v.body==='Station Wagon')); assert(passat.filter(v=>v.hp===193||v.hp===265).every(v=>v.drive==='4x4'));
  for(const model of ['ID.4','ID.7']) {const ev=vw(model); assert.equal(ev.length,1); assert(ev.every(v=>v.cc===null&&v.fuel==='Elektrik'&&v.drive==='Arkadan İtiş'));}
  assert.equal(vw('Golf GTI').length,1); assert.equal(vw('Golf R').length,1); assert.equal(vw('Touareg').length,2);
});
