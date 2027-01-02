// Reports actual coverage, not a completeness claim. Run with node scripts/audit-priority-catalogue.mjs.
import {readCatalogue} from './catalogue.mjs';
const priority=['Fiat','Renault','Volkswagen','Mercedes-Benz','BMW','Honda','Hyundai','Audi','Ford','Toyota','Opel','Citroen','Peugeot','Seat','Skoda','Volvo'];
const {rows}=readCatalogue();
const records=priority.map(brand=>{
 const all=rows.filter(v=>v.brand===brand);
 const models=[...new Set(all.map(v=>v.model))].sort((a,b)=>a.localeCompare(b,'tr')).map(model=>{
  const group=all.filter(v=>v.model===model);
  const years=[...new Set(group.map(v=>Number(v.year)))].sort((a,b)=>a-b);
  const present=new Set(years);
  const gaps=Array.from({length:Math.max(0,years.at(-1)-years[0]+1)},(_,i)=>years[0]+i).filter(y=>!present.has(y));
  return {model,combinations:group.length,verified:group.filter(v=>v.sourceStatus==='verified').length,years,gapsInsideRecordedRange:gaps};
 });
 return {brand,models:models.length,records:all.length,sourced:all.filter(v=>v.sourceStatus==='verified').length,legacy:all.filter(v=>v.sourceStatus==='legacy').length,coverage:'incomplete-or-not-proven',modelCoverage:models};
});
console.log(JSON.stringify({market:'TR',note:'Recorded model years only; gaps are review candidates, not confirmed production years. Models absent from the current catalogue are not enumerated by this audit.',priority:records},null,2));
