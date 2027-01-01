// Verified, additive batches with explicit promotion of identical legacy specs.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {readCatalogue,merge,summarize} from './catalogue.mjs';
const keys=['brand','year','model','fuel','engine','trans','pack'];
const specs=['cc','hp','body','drive'];
const id=v=>JSON.stringify(keys.map(k=>v[k]));
const eq=(a,b,fields)=>fields.every(k=>a[k]===b[k]);
const sql=v=>v===null?'null':typeof v==='number'?String(v):"'"+String(v).replaceAll("'","''")+"'";
export function applyBatch(base,batch,brands) {
  if(batch?.schemaVersion!==1||batch.market!=='TR'||!Array.isArray(batch.vehicles)||!Array.isArray(batch.verifiedExisting))throw Error('Invalid batch');
  const existing=merge(base,[],brands).rows;
  const changes=merge([],batch.vehicles.concat(batch.verifiedExisting),brands);
  if(changes.skipped)throw Error('Duplicate batch records');
  const adds=changes.rows.slice(0,batch.vehicles.length), promotions=changes.rows.slice(batch.vehicles.length);
  const index=new Map(existing.map(v=>[id(v),v]));
  let added=0,promoted=0;
  for(const v of adds){
    const old=index.get(id(v));
    if(old){if(!eq(v,old,specs)||old.sourceStatus!=='verified'||JSON.stringify(old.sources)!==JSON.stringify(v.sources))throw Error('Addition conflicts with existing row: '+id(v));}
    else{index.set(id(v),v);added++;}
  }
  for(const v of promotions){
    const old=index.get(id(v));
    if(!old||!eq(old,v,specs))throw Error('Promotion has no exact legacy match: '+id(v));
    if(old.sourceStatus==='verified'&&JSON.stringify(old.sources)!==JSON.stringify(v.sources))throw Error('Promotion source conflict: '+id(v));
    if(old.sourceStatus==='legacy'){index.set(id(v),v);promoted++;}
  }
  const rows=merge([...index.values()],[],brands).rows;
  return {rows,adds,promotions,added,promoted,summary:summarize(rows)};
}
export function buildSQL(adds,promotions) {
  const table='cm_catalogue_batch_2024_2026';
  const columns='brand,year,model,fuel,engine,trans,pack,cc,hp,body,drive,source_status,sources';
  const join='brand,year,model,fuel,engine,trans,pack';
  const lines=[...adds.map(v=>[v,false]),...promotions.map(v=>[v,true])].map(([v,p])=>'('+[...keys.map(k=>k==='year'?Number(v[k]):v[k]),...specs.map(k=>v[k]),v.sourceStatus].map(sql).join(',')+','+sql(JSON.stringify(v.sources))+'::jsonb,'+p+')');
  const n=lines.length;
  return `-- Carmezat TR verified catalogue: ${adds.length} additions; ${promotions.length} exact legacy promotions.
-- Atomic, idempotent, no deletion or specification modification.
do $cm_verified_batch$
begin
  lock table cm_catalogue.vehicles in share row exclusive mode;
  create temporary table ${table} on commit drop as
    select ${columns}, false as promote from cm_catalogue.vehicles with no data;
  insert into ${table} (${columns},promote) values
${lines.join(',\n')};
  if (select count(*) from ${table}) <> ${n}
    or (select count(distinct (brand,year,model,fuel,engine,trans,pack)) from ${table}) <> ${n}
    then raise exception 'Batch count mismatch'; end if;
  if exists (
    select 1 from ${table} i left join cm_catalogue.vehicles v
      on v.market='TR' and row(i.brand,i.year,i.model,i.fuel,i.engine,i.trans,i.pack)=row(v.brand,v.year,v.model,v.fuel,v.engine,v.trans,v.pack)
    where (i.promote and v.id is null) or (v.id is not null and
      (not v.active or row(i.cc,i.hp,i.body,i.drive) is distinct from row(v.cc,v.hp,v.body,v.drive)
       or (not i.promote and v.source_status<>'verified')
       or (v.source_status='verified' and v.sources is distinct from i.sources)))
  ) then raise exception 'Catalogue conflict: no records written'; end if;
  update cm_catalogue.vehicles v set source_status='verified', sources=i.sources
    from ${table} i where i.promote and v.market='TR' and v.source_status='legacy'
      and row(i.brand,i.year,i.model,i.fuel,i.engine,i.trans,i.pack)=row(v.brand,v.year,v.model,v.fuel,v.engine,v.trans,v.pack);
  insert into cm_catalogue.vehicles (${columns})
    select ${columns} from ${table} where not promote
    on conflict (market,brand,year,model,fuel,engine,trans,pack) do nothing;
  if (select count(*) from ${table} i join cm_catalogue.vehicles v using (${join})
      where v.market='TR' and v.active and v.source_status='verified' and v.sources=i.sources
      and row(i.cc,i.hp,i.body,i.drive) is not distinct from row(v.cc,v.hp,v.body,v.drive)) <> ${n}
    then raise exception 'Batch verification failed'; end if;
end;
$cm_verified_batch$;
`;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const root=fileURLToPath(new URL('../',import.meta.url));
  const data=readCatalogue(), batch=JSON.parse(fs.readFileSync(root+'catalogue/2024-2026-tr-expansion.json'));
  const out=applyBatch(data.rows,batch,data.brands);
  const replacement='[\n'+out.rows.map(v=>'    '+JSON.stringify(v).replace(/</g,'\\u003c')).join(',\n')+'\n  ]';
  if(process.argv.includes('--write')){
    fs.writeFileSync(root+'index.html',data.html.slice(0,data.i+'  /* CM_CATALOGUE_DATA_START */\n  const catalogue = '.length)+replacement+data.html.slice(data.j));
    fs.writeFileSync(root+'supabase/007_verified_catalogue_batch.sql',buildSQL(out.adds,out.promotions));
  }
  console.log(JSON.stringify({...out.summary,added:out.added,promoted:out.promoted},null,2));
}
