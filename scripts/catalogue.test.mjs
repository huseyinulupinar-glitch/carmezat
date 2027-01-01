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

test('Source-backed expansion retains exact year and correct engine, gearbox, trim',()=>{
  const t=rows.filter(v=>v.model==='Taigo'&&v.brand==='Volkswagen'&&v.year==='2025');
  assert.equal(t.length,6);
  assert.deepEqual(t.filter(v=>v.engine==='1.0 TSI 95 HP').map(v=>[v.trans,v.pack]),[['Manuel','Life']]);
  const d=rows.filter(v=>v.model==='Duster'&&v.brand==='Renault'&&v.year==='2025');
  assert.equal(d.length,5);
  assert(d.filter(v=>v.engine==='1.2 Mild Hybrid 130 HP').every(v=>v.trans==='Manuel'&&v.drive==='4x4'));
  const o=rows.filter(v=>v.model==='Octavia'&&v.brand==='Skoda'&&v.year==='2025');
  assert.equal(o.length,5);
  assert(o.every(v=>v.trans==='Otomatik'));
  const e=rows.filter(v=>v.model==='Enyaq'&&v.year==='2025');
  assert.equal(e.length,2);
  assert(e.every(v=>v.fuel==='Elektrik'&&v.cc===null&&v.drive==='Arkadan İtiş'));
});
