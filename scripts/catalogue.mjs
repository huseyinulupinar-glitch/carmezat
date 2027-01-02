// Usage: node scripts/catalogue.mjs audit | export <file> | import <file> [--write]
// Only data licensed for redistribution through a public site belongs in this HTML.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const defaultFile = fileURLToPath(new URL('../index.html', import.meta.url));
const start = '  /* CM_CATALOGUE_DATA_START */\n  const catalogue = ';
const end = ';\n  /* CM_CATALOGUE_DATA_END */';
const keys = ['brand','year','model','fuel','engine','trans','pack'];
const spec = ['cc','hp','body','drive'];
const allowed = {
  fuel: ['Benzin','Dizel','Hibrit','Elektrik','LPG','Benzin & LPG'],
  trans: ['Manuel','Otomatik','Yarı otomatik'],
  body: ['Sedan','HB','SUV','Station Wagon','Coupe','Cabrio','MPV','Pickup','Mikro Araç (L6e)'],
  drive: ['Önden Çekiş','Arkadan İtiş','4x4'],
};
const same = (a,b,fields) => fields.every(k=>a[k]===b[k]);
const norm = s => s.normalize('NFC').trim().replace(/\s+/gu,' ');
const identity = v => JSON.stringify(keys.map(k=>norm(v[k]).toLocaleLowerCase('tr')));
const fail = msg => { throw new Error(msg); };

export function readCatalogue(file=defaultFile) {
  const html = fs.readFileSync(file,'utf8');
  const i=html.indexOf(start), j=html.indexOf(end,i+start.length);
  if(i<0||j<0||html.indexOf(start,i+1)!==-1) fail('Katalog işaretleri eksik veya tekrarlı.');
  const rows=JSON.parse(html.slice(i+start.length,j));
  const brandMatch=html.match(/const brandsOto = (\[[^\n]+\]);/);
  if(!brandMatch) fail('Marka listesi bulunamadı.');
  return {html,rows,brands:JSON.parse(brandMatch[1]),i,j};
}

function normalize(input, brands, legacyAllowed=false) {
  if(!input || typeof input!=='object' || Array.isArray(input)) fail('Araç kaydı nesne olmalı.');
  const v={};
  for(const k of keys) {
    let raw=input[k];
    if(k==='year' && Number.isInteger(raw)) raw=String(raw);
    if(typeof raw!=='string' || !norm(raw) || norm(raw).length>180) fail('Eksik veya geçersiz alan: '+k);
    v[k]=norm(raw);
  }
  if(!/^\d{4}$/.test(v.year)||Number(v.year)<1886||Number(v.year)>new Date().getFullYear()+1) fail('Model yılı geçersiz: '+v.year);
  if(!brands.includes(v.brand)) fail('Marka listesinde yok: '+v.brand);
  const integer=(value,min,max) => Number.isInteger(value)&&value>=min&&value<=max;
  if(v.fuel==='Elektrik' ? input.cc!==null : !integer(input.cc,1,20000)) fail('Motor hacmi geçersiz.');
  if(!integer(input.hp,1,5000)) fail('Motor gücü geçersiz.');
  for(const k of ['body','drive']) v[k]=input[k];
  v.cc=input.cc;v.hp=input.hp;
  for(const [k,opts] of Object.entries(allowed)) if(!opts.includes(v[k])) fail('Geçersiz '+k+': '+v[k]);
  if(input.sourceStatus==='legacy'&&legacyAllowed) v.sourceStatus='legacy';
  else {
    if(input.sourceStatus!=='verified'||!Array.isArray(input.sources)||!input.sources.length||input.sources.length>10) fail('Yeni kayıt için doğrulama durumu ve kaynak adresi gerekli.');
    v.sourceStatus='verified';
    v.sources=[...new Set(input.sources.map(s=>{
      if(typeof s!=='string'||s.length>1500) fail('Kaynak adresi geçersiz.');
      const url=new URL(s);if(url.protocol!=='https:'||url.username||url.password) fail('Kaynak HTTPS olmalı.');
      return url.href;
    }))];
  }
  return v;
}
export function merge(existing,incoming,brands) {
  if(!Array.isArray(existing)||!Array.isArray(incoming)) fail('Araç listesi dizi olmalı.');
  const rows=[], mapping=new Map();
  const insert=(input,old)=>{
    const v=normalize(input,brands,old);
    const id=identity(v), prev=mapping.get(id);
    if(prev){
      if(old) fail('Mevcut katalogda tekrarlı seçim: '+id);
      if(!same(prev,v,[...keys,...spec])) fail('Çakışan seçim; mevcut kayıt korunuyor: '+id);
      return;
    }
    rows.push(v);mapping.set(id,v);
  };
  existing.forEach(x=>insert(x,true));
  const previous=rows.length;
  incoming.forEach(x=>insert(x,false));
  return {rows,added:rows.length-previous,skipped:incoming.length-(rows.length-previous)};
}
export function summarize(rows) {
  return {records:rows.length,brands:new Set(rows.map(v=>v.brand)).size,models:new Set(rows.map(v=>JSON.stringify([v.brand,v.model]))).size,verified:rows.filter(v=>v.sourceStatus==='verified').length,legacy:rows.filter(v=>v.sourceStatus==='legacy').length};
}
function safeJson(row) {
  return JSON.stringify(row).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
}
export function run(args) {
  const [command,file,...flags]=args;
  const data=readCatalogue();
  const initial=merge(data.rows,[],data.brands).rows;
  if(command==='audit'&&!file) console.log(JSON.stringify(summarize(initial),null,2));
  else if(command==='export'&&file&&!flags.length){
    fs.writeFileSync(path.resolve(file),JSON.stringify({schemaVersion:1,market:'TR',vehicles:initial},null,2)+'\n',{flag:'wx'});
    console.log(JSON.stringify(summarize(initial),null,2));
  } else if(command==='import'&&file&&flags.every(x=>x==='--write')&&flags.length<=1) {
    const parsed=JSON.parse(fs.readFileSync(file,'utf8'));
    if(parsed.schemaVersion!==1||parsed.market!=='TR'||!Array.isArray(parsed.vehicles)) fail('schemaVersion: 1, market: TR ve vehicles dizisi gerekli.');
    const merged=merge(initial,parsed.vehicles,data.brands);
    if(flags.includes('--write')&&merged.added) {
      const replacement='[\n'+merged.rows.map(v=>'    '+safeJson(v)).join(',\n')+'\n  ]';
      fs.writeFileSync(defaultFile,data.html.slice(0,data.i+start.length)+replacement+data.html.slice(data.j));
    }
    console.log(JSON.stringify({...summarize(merged.rows),added:merged.added,skipped:merged.skipped,written:flags.includes('--write')&&merged.added>0},null,2));
  } else fail('Kullanım: audit | export <yeni dosya> | import <dosya> [--write]');
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{run(process.argv.slice(2))}catch(e){console.error(e.message);process.exitCode=1;}
}
