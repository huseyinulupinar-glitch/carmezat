// Read-only comparison of the licensed Araba Vakti CSV against Carmezat.
// Source: https://github.com/arabavakti/turkiye-sifir-arac-fiyatlari (CC BY 4.0).
// Usage: node scripts/audit-arabavakti.mjs <downloaded CSV> [brand]
import fs from 'node:fs';
import {readCatalogue} from './catalogue.mjs';

function parseCsv(input) {
  const records=[]; let record=[], value='', quoted=false;
  const endField=()=>{record.push(value);value='';};
  const endRecord=()=>{endField();if(record.some(Boolean))records.push(record);record=[];};
  const data=input.replace(/^\uFEFF/,'');
  for(let i=0;i<data.length;i++){
    const c=data[i];
    if(quoted){
      if(c==='"'&&data[i+1]==='"'){value+='"';i++;}
      else if(c==='"')quoted=false;
      else value+=c;
    }else if(c==='"'&&value==='')quoted=true;
    else if(c===',')endField();
    else if(c==='\n'||c==='\r'){if(c==='\r'&&data[i+1]==='\n')i++;endRecord();}
    else value+=c;
  }
  if(quoted)throw Error('Kapatılmamış CSV tırnağı.');
  if(record.length||value)endRecord();
  const header=records.shift()||[];
  for(const field of ['date','brand','model','class','trim','engine','fuel','transmission','model_year','power_hp','engine_cc'])
    if(!header.includes(field))throw Error('Eksik CSV alanı: '+field);
  return records.map((r,i)=>{
    if(r.length!==header.length)throw Error('CSV sütun sayısı hatalı: '+(i+2));
    return Object.fromEntries(header.map((h,j)=>[h,r[j]]));
  });
}

const norm=s=>String(s??'').normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase();
const fuels={PETROL:'Benzin',DIESEL:'Dizel',HYBRID:'Hibrit',ELECTRIC:'Elektrik'};
const trans={MANUAL:'Manuel',AUTOMATIC:'Otomatik',DCT:'Otomatik',SINGLE_SPEED:'Otomatik'};
const ignoredFiat=/^(Mirafiori|Regata|E-Doblo\b)/i;
export function compare(csv,catalogue,brand='Fiat'){
  const source=parseCsv(csv).filter(r=>norm(r.brand)===norm(brand));
  const rows=catalogue.filter(r=>norm(r.brand)===norm(brand));
  const scope=r=>!(r.class==='TICARI'&&!(brand==='Fiat'&&r.model==='Ulysse'))&&!(brand==='Fiat'&&ignoredFiat.test(r.model));
  const scoped=source.filter(scope);
  const variants=new Map();
  for(const r of scoped){
    const key=JSON.stringify(['model','model_year','trim','engine','fuel','transmission','power_hp','engine_cc'].map(k=>norm(r[k])));
    variants.set(key,r);
  }
  const result={brand,dates:[...new Set(source.map(r=>r.date))].sort(),sourceRows:source.length,excludedRows:source.length-scoped.length,scopedVariants:variants.size,currentCatalogueRows:rows.length,matched:0,unmatched:[],ambiguous:[],incomplete:[]};
  for(const r of variants.values()){
    const model=brand==='Fiat'&&r.model==='Egea Sedan'?'Egea':r.model;
    const fuel=fuels[r.fuel],gear=trans[r.transmission],hp=Number(r.power_hp),cc=Number(r.engine_cc);
    const litres=r.engine.match(/^([0-9]+[.,][0-9]+)\b/)?.[1]?.replace(',','.');
    const label=[r.model,r.model_year,r.engine,r.trim].join(' | ');
    if(!/^\d{4}$/.test(r.model_year)||!r.trim||!fuel||!gear||!hp||(!cc&&!litres&&fuel!=='Elektrik')){
      result.incomplete.push(label);continue;
    }
    const candidates=rows.filter(v=>norm(v.model)===norm(model)&&v.year===r.model_year&&norm(v.pack)===norm(r.trim)&&v.fuel===fuel&&v.trans===gear&&v.hp===hp&&
      (fuel==='Elektrik'?v.cc===null:cc?v.cc===cc:(v.cc/1000).toFixed(1)===Number(litres).toFixed(1)));
    if(candidates.length===1)result.matched++;
    else if(candidates.length===0)result.unmatched.push(label);
    else result.ambiguous.push(label);
  }
  return result;
}
if(process.argv[1]?.endsWith('/audit-arabavakti.mjs')){
  const [file,brand='Fiat']=process.argv.slice(2);
  if(!file)throw Error('CSV dosyasını belirtin.');
  console.log(JSON.stringify(compare(fs.readFileSync(file,'utf8'),readCatalogue().rows,brand),null,2));
}
