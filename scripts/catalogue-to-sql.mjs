// Generate an admin-only SQL seed/import from the approved, portable Carmezat JSON schema.
// No connection credentials or private licensed files are written to the repository.
import fs from 'node:fs';
import {readCatalogue,merge,summarize} from './catalogue.mjs';
const fields=['brand','year','model','fuel','engine','trans','pack','cc','hp','body','drive','source_status','sources'];
const [mode,input,out]=process.argv.slice(2);
const base=readCatalogue();
let rows;
if(mode==='seed'&&input&&out===undefined) rows=merge(base.rows,[],base.brands).rows;
else if(mode==='import'&&input&&out){
 const data=JSON.parse(fs.readFileSync(input,'utf8'));
 if(data.schemaVersion!==1||data.market!=='TR'||!Array.isArray(data.vehicles)) throw Error('Geçersiz veri dosyası');
 // New imports only; refuse data that conflicts with the embedded pilot.
 rows=merge(base.rows,data.vehicles,base.brands).rows.filter(v=>!base.rows.some(o=>['brand','year','model','fuel','engine','trans','pack'].every(k=>o[k]===v[k])));
} else throw Error('Usage: seed <output.sql> | import <verified.json> <output.sql>');
if(!rows.length) throw Error('No new rows');
const sqlString=v=>"'"+String(v).replace(/'/g,"''")+"'";
const literal=v=>v===null?'null':typeof v==='number'?String(v):sqlString(v);
const tuple=v=>'('+[
 ...['brand','year','model','fuel','engine','trans','pack','cc','hp','body','drive'].map(k=>literal(k==='year'?Number(v[k]):v[k])),
 sqlString(v.sourceStatus),sqlString(JSON.stringify(v.sources||[]))+'::jsonb'
].join(', ')+')';
const build='begin;\nset local standard_conforming_strings = on;\n'+
 'create temporary table cm_catalogue_import (like cm_catalogue.vehicles including defaults including constraints) on commit drop;\n'+
 // Exclude identity PK carried by LIKE? identity not included by default; temp id defaults to null with original not null, so drop it.
 'alter table cm_catalogue_import drop column id;\n'+
 'insert into cm_catalogue_import ('+fields.join(',')+') values\n'+rows.map(tuple).join(',\n')+';\n'+
 'do $check$ begin\n'+
 '  if exists (select 1 from cm_catalogue_import i join cm_catalogue.vehicles v using (market,brand,year,model,fuel,engine,trans,pack) where row(i.cc,i.hp,i.body,i.drive) is distinct from row(v.cc,v.hp,v.body,v.drive)) then raise exception \'Catalogue conflict: no data written\'; end if;\n'+
 'end $check$;\n'+
 'insert into cm_catalogue.vehicles ('+fields.join(',')+') select '+fields.join(',')+' from cm_catalogue_import on conflict (market,brand,year,model,fuel,engine,trans,pack) do nothing;\n'+
 'commit;\n';
fs.writeFileSync(mode==='seed'?input:out,build,{flag:'wx'});
console.log(JSON.stringify(summarize(rows)));
