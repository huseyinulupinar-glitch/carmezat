import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readCatalogue} from './catalogue.mjs';
import {applyBatch,buildSQL} from './verified-batch.mjs';
const {rows,brands}=readCatalogue();
const batch=JSON.parse(fs.readFileSync(new URL('../catalogue/2024-2026-tr-expansion.json',import.meta.url)));
const keys=['brand','year','model','fuel','engine','trans','pack'];
const id=v=>JSON.stringify(keys.map(k=>v[k]));
const addIds=new Set(batch.vehicles.map(id)), proIds=new Set(batch.verifiedExisting.map(id));
const before=rows.filter(v=>!addIds.has(id(v))).map(v=>{if(!proIds.has(id(v)))return v;const {sources,...r}=v;return {...r,sourceStatus:'legacy'}});
test('exact additive and explicit legacy promotions, idempotent replay',()=>{
 const result=applyBatch(before,batch,brands);
 assert.equal(result.added,107);assert.equal(result.promoted,9);
 assert.deepEqual(result.summary,{records:550,brands:33,models:78,verified:249,legacy:301});
 const replay=applyBatch(result.rows,batch,brands);
 assert.equal(replay.promoted,0);assert.equal(replay.added,0);
});
test('reject absence, specification discrepancy and duplicate',()=>{
 const v=batch.verifiedExisting[0];
 assert.throws(()=>applyBatch(before.filter(r=>id(r)!==id(v)),batch,brands),/Promotion/);
 assert.throws(()=>applyBatch(before,{...batch,verifiedExisting:[{...v,hp:v.hp+1}]},brands),/Promotion/);
 assert.throws(()=>applyBatch(before,{...batch,vehicles:[batch.vehicles[0],batch.vehicles[0]]},brands),/Duplicate/);
});
test('exact row and year selection; no fictitious Fiat auto petrol or Urban Plus',()=>{
 const q=(brand,year,model,engine)=>rows.filter(v=>v.brand===brand&&v.year===year&&v.model===model&&v.engine===engine);
 assert.deepEqual([...new Set(q('Fiat','2025','Egea','1.4 Fire 95 HP').map(v=>v.trans))],['Manuel']);
 assert(!q('Fiat','2025','Egea','1.4 Fire 95 HP').some(v=>v.pack==='Urban Plus'));
 assert.equal(q('Volkswagen','2026','T-Roc','1.5 eTSI 150 HP').length,3);
 assert.equal(q('Opel','2025','Corsa','1.2 Turbo 100 HP').length,2);
 assert.equal(q('Opel','2026','Corsa','1.2 Turbo 100 HP')[0].trans,'Manuel');
 assert.equal(q('Opel','2026','Grandland','239 kW 325 HP')[0].drive,'4x4');
});
test('generated migration equals checked-in migration',()=>{
 const {adds,promotions}=applyBatch(rows,batch,brands);
 assert.equal(buildSQL(adds,promotions),fs.readFileSync(new URL('../supabase/007_verified_catalogue_batch.sql',import.meta.url),'utf8'));
});
