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

test('2024/2025 Fiat verified variants maintain year, engine and transmission exclusions',()=>{
 const list=(model,year)=>rows.filter(v=>v.brand==='Fiat'&&v.model===model&&v.year===year&&v.sourceStatus==='verified');
 const s=list('Egea','2025'),c=list('Egea Cross','2025');
 assert.equal(s.length,12); assert.equal(c.length,8);
 assert(s.filter(v=>v.hp===95).every(v=>v.trans==='Manuel'));
 assert(s.filter(v=>v.hp===130).length===8);
 assert(c.filter(v=>v.hp===130).every(v=>v.trans==='Otomatik'&&v.fuel==='Dizel'));
 assert(!c.some(v=>v.pack==='Easy')); assert(!s.some(v=>v.pack==='Street'));
 assert.equal(list('Egea','2024').length,17); assert.equal(list('Egea Cross','2024').length,12);
});
test('Renault verified 2024 and 2025 configurations do not invent automatic LPG or 2WD mild hybrid Duster',()=>{
 const ren=(model,year)=>rows.filter(v=>v.brand==='Renault'&&v.model===model&&v.year===year&&v.sourceStatus==='verified');
 for(const y of ['2024','2025']){
  const d=ren('Duster',y); assert.equal(d.length,5);
  assert(d.filter(v=>v.hp===100).every(v=>v.fuel==='Benzin & LPG'&&v.trans==='Manuel'&&v.pack==='Evolution'&&v.drive==='Önden Çekiş'));
  assert(d.filter(v=>v.hp===130).every(v=>v.fuel==='Hibrit'&&v.trans==='Manuel'&&v.drive==='4x4'&&v.cc===1199));
  assert(d.filter(v=>v.hp===145).every(v=>v.trans==='Otomatik'&&v.drive==='Önden Çekiş'));
 }
 const cl=ren('Clio','2025'); assert.equal(cl.length,3); assert(cl.every(v=>v.trans==='Otomatik'));
 assert.equal(ren('Captur','2024').length,4); assert.equal(ren('Captur','2025').length,3);
 assert.equal(ren('Megane Sedan','2025').length,4); assert(ren('Megane Sedan','2025').every(v=>v.trans==='Otomatik'));
});
test('2026 Hyundai transmissions and drivetrain remain package-specific',()=>{
 const cars=(model,year='2026')=>rows.filter(v=>v.brand==='Hyundai'&&v.model===model&&v.year===year&&v.sourceStatus==='verified');
 for(const model of ['i20','Bayon']){const list=cars(model);assert.equal(list.length,4);assert.deepEqual(list.filter(v=>v.trans==='Manuel').map(v=>v.pack),['Jump']);assert(list.every(v=>v.hp===90&&v.cc===998));}
 const tuc=cars('Tucson'); assert.equal(tuc.length,4); assert(tuc.filter(v=>v.pack==='Elite Plus').every(v=>v.drive==='4x4'));assert(tuc.filter(v=>v.pack!=='Elite Plus').every(v=>v.drive==='Önden Çekiş'));assert.equal(cars('Tucson','2025').length,1);
 assert.equal(cars('i30').length,2);assert.equal(cars('Kona').length,1);
});

test('2025 Škoda, Seat, Cupra and Dacia exact fuel, engine and drivetrain choices',()=>{
 const cars=(brand,model,year='2025')=>rows.filter(v=>v.brand===brand&&v.model===model&&v.year===year&&v.sourceStatus==='verified');
 assert.equal(rows.filter(v=>v.brand==='Skoda'&&v.year==='2025'&&v.sourceStatus==='verified').length,40);
 const kod=cars('Skoda','Kodiaq');assert.equal(kod.length,6);assert(kod.filter(v=>v.hp===193||v.hp===265).every(v=>v.drive==='4x4'));assert(kod.filter(v=>v.hp===150).every(v=>v.drive==='Önden Çekiş'));
 const en=cars('Skoda','Enyaq Coupé');assert.equal(en.length,2);assert(en.find(v=>v.hp===285).drive==='4x4');assert(en.find(v=>v.hp===204).drive==='Arkadan İtiş');
 const seat=cars('Seat','Leon');assert.equal(seat.length,2);assert(seat.every(v=>v.fuel==='Hibrit'&&v.trans==='Otomatik'));
 const formentor=cars('Cupra','Formentor');assert.equal(formentor.length,5);assert.equal(formentor.find(v=>v.hp===333).drive,'4x4');assert(formentor.filter(v=>v.hp!==333).every(v=>v.drive==='Önden Çekiş'));
 const jog=cars('Dacia','Jogger');assert.equal(jog.length,2);assert(jog.every(v=>v.trans==='Manuel'));
});
test('New selectable brands and 2026 Jeep and Land Rover drivetrains',()=>{
 assert(brands.includes('Jeep')&&brands.includes('Land Rover'));
 const j=rows.filter(v=>v.brand==='Jeep'&&v.year==='2026');assert.equal(j.length,5);
 assert.equal(j.find(v=>v.model==='Avenger'&&v.hp===145).drive,'4x4');
 assert(j.filter(v=>v.model==='Compass').every(v=>v.hp===145&&v.drive==='Önden Çekiş'));
 const lr=rows.filter(v=>v.brand==='Land Rover'&&v.year==='2026');assert.equal(lr.length,27);
 assert(lr.every(v=>v.fuel==='Hibrit'&&v.trans==='Otomatik'));assert(lr.filter(v=>v.model==='Range Rover Evoque'&&v.hp===160).every(v=>v.drive==='Önden Çekiş'));
 assert(lr.filter(v=>v.model==='Range Rover Evoque'&&v.hp===269).every(v=>v.drive==='4x4'));
 assert(lr.filter(v=>v.model!=='Range Rover Evoque').every(v=>v.drive==='4x4'));
});

test('2024 model year lists contain only document-specific combinations',()=>{
 const cars=(brand,model)=>rows.filter(v=>v.brand===brand&&v.year==='2024'&&v.sourceStatus==='verified'&&(!model||v.model===model));
 assert.equal(cars('Skoda').length,37);
 assert.equal(cars('Seat').length,8);
 assert.equal(cars('Volkswagen').length,40);
 assert(cars('Skoda','Octavia').some(v=>v.hp===115&&v.pack==='Premium'));
 assert(cars('Skoda','Kamiq').some(v=>v.hp===150&&v.pack==='Elite'));
 assert(!cars('Skoda','Kodiaq').some(v=>v.pack==='RS'));
 assert.equal(cars('Skoda','Elroq').length,0);
 assert(!cars('Skoda','Superb').some(v=>v.hp===204));
 assert(cars('Seat','Arona').some(v=>v.hp===150&&v.pack==='FR Plus'));
 assert.equal(cars('Seat','Leon').length,1);
 assert.equal(cars('Seat','Leon')[0].hp,150);
 assert.equal(cars('Volkswagen','Tayron').length,0);
 assert(cars('Volkswagen','Passat').every(v=>v.body==='Station Wagon'));
});

test('Premium brands model years, fuels, transmission and body variants remain distinct',()=>{
 const cars=(b,y,model)=>rows.filter(v=>v.brand===b&&v.year===y&&v.sourceStatus==='verified'&&(!model||v.model===model));
 const m=cars('Mercedes-Benz','2026');assert.equal(m.length,46);
 assert(m.every(v=>v.trans==='Otomatik'));
 assert(m.filter(v=>v.fuel==='Elektrik').every(v=>v.cc===null));
 assert.deepEqual(cars('Mercedes-Benz','2026','A Serisi').map(v=>v.pack),['AMG']);
 assert(cars('Mercedes-Benz','2026','GLC').some(v=>v.fuel==='Elektrik'&&v.hp===489&&v.drive==='4x4'));
 assert(cars('Mercedes-Benz','2026','GLC').some(v=>v.fuel==='Hibrit'&&v.hp===170&&v.drive==='Arkadan İtiş'));
 const b=cars('BMW','2025');assert.equal(b.length,26);
 assert.equal(cars('BMW','2025','3 Serisi').length,3);
 assert(!b.some(v=>v.engine.startsWith('520i')));
 assert.equal(cars('BMW','2025','X1').length,2);
 assert(cars('BMW','2025','X1').every(v=>v.fuel==='Hibrit'&&v.drive==='4x4'));
 const p=cars('Porsche','2027');assert.equal(p.length,33);
 assert(p.every(v=>v.fuel==='Elektrik'&&v.cc===null&&v.trans==='Otomatik'));
 assert(p.some(v=>v.model==='Macan Electric'&&v.drive==='Arkadan İtiş'));
 assert(p.some(v=>v.engine.includes('Launch Control')));
 assert.equal(cars('Porsche','2026').length,0);
 const l=cars('Lexus','2026');assert.equal(l.length,10);
 assert(cars('Lexus','2026','LBX').every(v=>v.drive==='Önden Çekiş'&&v.hp===136));
 assert(brands.includes('KGM'));assert.equal(cars('KGM','2026').length,6);assert.equal(cars('KGM','2025').length,1);
 assert.equal(new Set(cars('KGM','2026','Torres').map(v=>v.drive)).size,2);
});

test('Chery MY24 Pro Max and MY26 Tiggo variants respect trim and drivetrain',()=>{
 const c=(y,m)=>rows.filter(v=>v.brand==='Chery'&&v.year===y&&v.model===m&&v.sourceStatus==='verified');
 assert.equal(c('2024','Tiggo 7 Pro Max').length,2);
 assert.equal(c('2024','Tiggo 8 Pro Max').length,2);
 assert.equal(c('2024','Omoda 5 Pro').length,3);
 const t=c('2026','Tiggo 7');assert.equal(t.length,3);
 assert.deepEqual(t.filter(v=>v.drive==='4x4').map(v=>v.pack),['Prestige']);
 assert(t.every(v=>v.cc===1598&&v.hp===145&&v.trans==='Otomatik'));
 assert.equal(c('2026','Tiggo 8').length,1);
 assert.equal(c('2026','Tiggo 7 Pro Max').length,0);
});

test('Renault MY23 exact trims and MY24 manual/automatic distinctions',()=>{
 const r=(m,y='2023')=>rows.filter(v=>v.brand==='Renault'&&v.year===y&&v.model===m&&v.sourceStatus==='verified');
 assert.equal(r('Clio').length,5);
 assert.deepEqual(r('Clio').filter(v=>v.trans==='Manuel'&&v.hp===90).map(v=>v.pack),['Touch']);
 assert.equal(r('Taliant').length,3);
 assert.equal(r('Megane Sedan').length,7);
 assert.equal(r('Megane Sedan').find(v=>v.pack==='Joy Comfort').trans,'Manuel');
 assert.equal(r('Megane Sedan','2024').find(v=>v.pack==='Joy Comfort').trans,'Otomatik');
 assert(r('Captur').every(v=>v.fuel==='Hibrit'&&v.trans==='Otomatik'));
 assert(r('Zoe').every(v=>v.cc===null&&v.hp===135));
});

test('Ford exact MY24/MY25 body, drivetrain, capacity and transmission',()=>{
 const f=(m,y)=>rows.filter(v=>v.brand==='Ford'&&v.year===y&&v.model===m&&v.sourceStatus==='verified');
 assert.equal(f('Kuga','2024').length,4);assert.equal(f('Kuga','2025').length,3);
 assert(f('Kuga','2024').every(v=>v.cc===1497&&v.drive==='Önden Çekiş'));
 assert.equal(f('Kuga','2025').filter(v=>v.pack==='Titanium ST').length,0);
 assert.equal(f('Puma','2025').length,3);
 assert.deepEqual(f('Puma','2024').filter(v=>v.trans==='Manuel').map(v=>v.pack),['Titanium']);
 assert(f('Focus','2024').every(v=>v.body==='Sedan'));
 assert(f('Focus Hatchback','2024').every(v=>v.body==='HB'));
 assert(f('Focus Station Wagon','2024').every(v=>v.body==='Station Wagon'));
 assert.equal(f('Focus','2025').length,2);
});

test('Audi and Opel versions contain source-specific engine and trim combinations',()=>{
 const a=(b,m,y)=>rows.filter(v=>v.brand===b&&v.model===m&&v.year===y&&v.sourceStatus==='verified');
 assert.equal(a('Audi','A3 Sportback','2026').length,2);
 assert(a('Audi','A3 Sedan','2025').every(v=>v.cc===1498&&v.fuel==='Hibrit'));
 assert(a('Audi','Q8','2026').every(v=>v.drive==='4x4'));
 const c=a('Opel','Corsa','2025');assert.equal(c.length,6);
 assert.deepEqual(c.filter(v=>v.trans==='Manuel').map(v=>v.pack),['Edition']);
 assert(c.filter(v=>v.fuel==='Hibrit').every(v=>v.cc===1199&&v.trans==='Otomatik'));
 assert.equal(a('Opel','Mokka','2025').length,3);
 assert.equal(a('Opel','Grandland','2025').length,4);
 assert(a('Opel','Grandland','2025').filter(v=>v.fuel==='Elektrik').every(v=>v.cc===null&&v.hp===213));
});

test('Highest-volume used models all have source-verified selectable rows',()=>{
 const targets=[['Fiat','Egea'],['Renault','Clio'],['Renault','Megane Sedan'],['Toyota','Corolla'],['Volkswagen','Passat'],['Honda','Civic'],['Fiat','Egea Cross'],['Hyundai','i20'],['Ford','Focus'],['Peugeot','3008']];
 for(const [brand,model] of targets)assert(rows.some(v=>v.brand===brand&&v.model===model&&v.sourceStatus==='verified'),brand+' '+model);
});
test('Popular Fiat and Corolla years preserve the exact engines and transmission',()=>{
 const cars=(b,m,y)=>rows.filter(v=>v.brand===b&&v.model===m&&v.year===y&&v.sourceStatus==='verified');
 for(const y of ['2021','2022','2023']){
  const cross=cars('Fiat','Egea Cross',y);
  assert(cross.length>0);
  assert(cross.filter(v=>v.engine==='1.4 Fire 95 HP').every(v=>v.trans==='Manuel'));
  assert(!cross.some(v=>v.pack==='Easy'));
  if(y==='2021')assert(cross.every(v=>v.trans==='Manuel'));
  else assert(cross.filter(v=>v.fuel==='Hibrit').every(v=>v.trans==='Otomatik'));
 }
 assert(!cars('Fiat','Egea','2021').some(v=>v.pack==='Easy'&&v.engine==='1.0 Firefly 100 HP'));
 assert(cars('Toyota','Corolla','2022').filter(v=>v.fuel==='Hibrit').every(v=>v.hp===122));
 for(const y of ['2023','2024','2025'])assert(cars('Toyota','Corolla',y).filter(v=>v.fuel==='Hibrit').every(v=>v.hp===140));
 assert.deepEqual(cars('Toyota','Corolla','2023').filter(v=>v.trans==='Manuel').map(v=>v.pack),['Vision']);
 assert(cars('Toyota','Corolla','2024').every(v=>v.trans==='Otomatik'));
});
test('Civic ECO, 3008 and i20 variants preserve their fuel, power, and gearbox',()=>{
 const cars=(b,m,y)=>rows.filter(v=>v.brand===b&&v.model===m&&v.year===y&&v.sourceStatus==='verified');
 const h=cars('Honda','Civic','2022');assert.equal(h.length,5);
 assert(h.filter(v=>v.fuel==='Benzin & LPG').every(v=>v.hp===129&&v.trans==='Otomatik'));
 assert(h.filter(v=>v.fuel==='Benzin').every(v=>v.hp===182&&v.trans==='Otomatik'));
 assert(cars('Peugeot','3008','2023').every(v=>v.trans==='Otomatik'&&v.hp===130));
 assert(cars('Peugeot','3008','2026').every(v=>v.hp===145&&v.fuel==='Hibrit'));
 assert.equal(cars('Hyundai','i20','2025').length,4);
 assert(cars('Hyundai','i20','2025').filter(v=>v.trans==='Manuel').every(v=>v.hp===79&&v.pack==='Jump'));
});
test('Previous Focus body distinctions stay separately selectable and Passat sedan precedes wagon',()=>{
 const c=(brand,model,y)=>rows.filter(v=>v.brand===brand&&v.model===model&&v.year===y&&v.sourceStatus==='verified');
 for(const year of ['2022','2023']) {
   for(const [model,body] of [['Focus','Sedan'],['Focus Hatchback','HB'],['Focus Station Wagon','Station Wagon']]){
     const r=c('Ford',model,year);assert(r.length>0);assert(r.every(v=>v.body===body));
   }
 }
 assert(c('Volkswagen','Passat','2022').every(v=>v.body==='Sedan'));
 assert(c('Volkswagen','Passat','2025').every(v=>v.body==='Station Wagon'));
});

test('Older Egea source years preserve manual Fire and exact trim distinctions',()=>{
 const c=(y)=>rows.filter(v=>v.brand==='Fiat'&&v.model==='Egea'&&v.year===y&&v.sourceStatus==='verified');
 assert(c('2016').some(v=>v.engine==='1.6 Multijet 120 HP'&&v.trans==='Otomatik'&&v.pack==='Urban'));
 assert(c('2017').some(v=>v.engine==='1.6 Multijet 120 HP'&&v.trans==='Otomatik'&&v.pack==='Comfort'));
 assert(c('2020').some(v=>v.pack==='Urban Plus'));assert(!c('2022').some(v=>v.pack==='Urban Plus'));
 assert.equal(c('2022').length,15);
 for(const y of ['2016','2017','2018','2019','2020','2022']) assert(c(y).filter(v=>v.engine==='1.4 Fire 95 HP').every(v=>v.trans==='Manuel'));
 assert(!rows.some(v=>v.brand==='Fiat'&&v.model==='Egea Cross'&&Number(v.year)<2021&&v.sourceStatus==='verified'));
});
test('Clio and Megane generation-specific engine and power records',()=>{
 const c=(m,y)=>rows.filter(v=>v.brand==='Renault'&&v.model===m&&v.year===y&&v.sourceStatus==='verified');
 assert(c('Clio','2019').some(v=>v.engine==='1.2 16V 75 HP'&&v.cc===1149&&v.trans==='Manuel'));
 assert(c('Clio','2020').some(v=>v.engine==='1.3 TCe 130 HP'&&v.cc===1332&&v.trans==='Otomatik'));
 assert(c('Clio','2021').some(v=>v.fuel==='Benzin & LPG'&&v.trans==='Manuel'));
 assert(c('Megane Sedan','2018').some(v=>v.engine==='1.2 TCe 130 HP'&&v.cc===1198&&v.trans==='Otomatik'));
 assert(c('Megane Sedan','2020').some(v=>v.engine==='1.5 Blue dCi 115 HP'&&v.trans==='Manuel'&&v.pack==='Joy'));
});
test('Corolla and Passat historical generation distinctions are source-specific',()=>{
 const c=(b,m,y)=>rows.filter(v=>v.brand===b&&v.model===m&&v.year===y&&v.sourceStatus==='verified');
 const t=(y)=>c('Toyota','Corolla',y),v=(y)=>c('Volkswagen','Passat',y);
 assert(t('2018').some(v=>v.engine==='1.4 D-4D 90 HP'&&v.trans==='Yarı otomatik'));
 assert(t('2019').filter(v=>v.fuel==='Hibrit').every(v=>v.hp===122&&v.trans==='Otomatik'));
 assert(t('2020').some(v=>v.engine==='1.6 Valvematic 132 HP'&&v.trans==='Manuel'));
 assert(t('2021').some(v=>v.engine==='1.5 125 HP'&&v.trans==='Manuel'));
 assert(v('2019').some(v=>v.pack==='Highline'&&v.hp===240&&v.drive==='4x4'));
 assert(v('2020').some(v=>v.pack==='Elegance'&&v.hp===240&&v.drive==='4x4'));
 assert(v('2021').filter(v=>v.fuel==='Dizel').every(v=>v.cc===1968));
});
test('Older Focus, Civic, i20 and 3008 have exact fuel/body/trim filters',()=>{
 const c=(b,m,y)=>rows.filter(v=>v.brand===b&&v.model===m&&v.year===y&&v.sourceStatus==='verified');
 for(const y of ['2020','2021'])for(const [m,body] of [['Focus','Sedan'],['Focus Hatchback','HB'],['Focus Station Wagon','Station Wagon']]){
 const rs=c('Ford',m,y);assert(rs.length>0);assert(rs.every(v=>v.body===body));
 assert(rs.some(v=>v.engine==='1.5 EcoBlue 120 HP'&&v.trans==='Manuel'));
 }
 assert(c('Honda','Civic','2019').some(v=>v.fuel==='Benzin & LPG'&&v.trans==='Manuel'));
 assert(c('Hyundai','i20','2021').some(v=>v.fuel==='Hibrit'&&v.hp===100&&v.trans==='Otomatik'));
 assert(c('Hyundai','i20','2023').some(v=>v.hp===84&&v.trans==='Manuel'));
 assert(c('Peugeot','3008','2025').some(v=>v.hp===195&&v.cc===1598&&v.fuel==='Hibrit'));
});

test('Fiat historical model-year selections retain exact engine, trim and transmission',()=>{
 const c=(m,y)=>rows.filter(v=>v.brand==='Fiat'&&v.model===m&&v.year===y&&v.sourceStatus==='verified');
 assert(c('Albea','2005').some(v=>v.engine==='1.2 16V 80 HP'&&v.trans==='Otomatik'&&v.pack==='Dynamic'));
 assert(c('Albea','2012').every(v=>v.trans==='Manuel'));
 assert(c('Albea','2012').some(v=>v.pack==='Sole Dynamic Plus CD'&&v.hp===70));
 assert(!c('Albea','2008').some(v=>v.pack.includes('Premio')));
 assert(c('Palio','2012').every(v=>v.trans==='Manuel'));
 assert(c('Linea','2008').some(v=>v.hp===90&&v.trans==='Otomatik'&&v.pack==='Emotion'));
 assert(c('Linea','2007').every(v=>v.trans==='Manuel'));
 assert(c('Linea','2012').some(v=>v.pack==='Via'&&v.hp===105));
 assert(c('Punto','2013').some(v=>v.hp===77&&v.trans==='Otomatik'&&v.pack==='Easy'));
 assert(c('Punto','2013').filter(v=>v.fuel==='Dizel').every(v=>v.trans==='Manuel'));
});
test('Fiat 500 family and Spider distinguish fuel, body, power and drive',()=>{
 const c=(m,y)=>rows.filter(v=>v.brand==='Fiat'&&v.model===m&&v.year===y&&v.sourceStatus==='verified');
 assert(c('500X','2015').some(v=>v.hp===170&&v.drive==='4x4'&&v.trans==='Otomatik'));
 assert(c('500X','2015').filter(v=>v.hp===140).every(v=>v.drive==='Önden Çekiş'));
 assert(c('500X','2020').some(v=>v.engine==='1.3 FireFly 150 HP'&&v.cc===1332&&v.trans==='Otomatik'));
 assert(c('500C','2015').every(v=>v.body==='Cabrio'&&v.trans==='Otomatik'));
 assert(c('500L','2013').filter(v=>v.trans==='Otomatik').every(v=>v.hp===85&&v.fuel==='Dizel'));
 assert(c('124 Spider','2017').every(v=>v.body==='Cabrio'&&v.drive==='Arkadan İtiş'));
 assert(c('Panda','2020').some(v=>v.hp===85&&v.drive==='4x4'&&v.trans==='Manuel'));
 for(const m of ['500e','500e 3+1','500e Cabrio'])assert(c(m,'2023').some(v=>v.cc===null&&v.hp===118&&v.fuel==='Elektrik'));
});

test('Fiat historical cars keep period-specific power ratings, body and gearbox',()=>{
 const c=(m,y)=>rows.filter(v=>v.brand==='Fiat'&&v.model===m&&v.year===y&&v.sourceStatus==='verified');
 assert.equal(c('Tipo','1998').length,5);
 assert(c('Tipo','1998').some(v=>v.engine==='1.4 i.e. 89 HP (SAE)'&&v.pack==='SX'&&v.cc===1372));
 assert(c('Tempra','1998').every(v=>v.trans==='Manuel'&&v.body==='Sedan'));
 assert(c('Tempra SW','1998').every(v=>v.body==='Station Wagon'));
 assert(c('Palio','2006').some(v=>v.engine==='1.2 16V 80 HP'&&v.pack==='HL'&&v.trans==='Otomatik'));
 assert(c('Palio','2006').filter(v=>v.engine==='1.2 8V 60 HP').every(v=>v.trans==='Manuel'));
 assert(c('Palio Weekend','2000').every(v=>v.body==='Station Wagon'));
 assert(c('126 Bis','1991').some(v=>v.cc===704&&v.hp===26&&v.drive==='Arkadan İtiş'));
 assert(c('Marea','2006').some(v=>v.hp===103&&v.pack==='Liberty'&&v.trans==='Manuel'));
});
test('Fiat Bravo generations preserve exact trim and Dualogic eligibility',()=>{
 const c=y=>rows.filter(v=>v.brand==='Fiat'&&v.model==='Bravo'&&v.year===y&&v.sourceStatus==='verified');
 assert.equal(c('2009').length,14);
 assert(c('2009').some(v=>v.engine==='1.4 T-Jet 150 HP'&&v.pack==='Sport'&&v.trans==='Manuel'));
 assert(c('2009').filter(v=>v.trans==='Otomatik').every(v=>v.hp===120&&['Dynamic','Emotion'].includes(v.pack)));
 assert(c('2010').some(v=>v.engine==='1.4 T-Jet 120 HP'&&v.pack==='Sports Style'&&v.trans==='Otomatik'));
 assert(c('2011').some(v=>v.engine==='1.4 MultiAir 140 HP'&&v.trans==='Manuel'));
 assert.equal(c('2014').length,8);
 assert(!c('2014').some(v=>v.pack==='Easy'&&v.hp===140));
 assert(!c('2014').some(v=>v.pack==='Pop'&&v.hp===120));
});

test('2026 Egea selects only documented diesel and trim combinations',()=>{
 const c=m=>rows.filter(v=>v.brand==='Fiat'&&v.model===m&&v.year==='2026');
 assert.equal(c('Egea').length,6);
 assert(c('Egea').every(v=>v.hp===130&&v.cc===1598&&v.fuel==='Dizel'&&v.body==='Sedan'));
 assert.equal(c('Egea Cross').length,4);
 assert(c('Egea Cross').every(v=>v.trans==='Otomatik'&&v.body==='SUV'));
});
test('Egea separate body variants constrain correct model-year, gear and trim',()=>{
 const c=(m,y)=>rows.filter(v=>v.brand==='Fiat'&&v.model===m&&v.year===y);
 assert(c('Egea Hatchback','2017').some(v=>v.engine==='1.4 T-Jet 120 HP'&&v.trans==='Manuel'&&v.pack==='Lounge Plus'));
 assert.equal(c('Egea Hatchback','2020').length,11);
 assert(c('Egea Hatchback','2020').filter(v=>v.hp===120).every(v=>v.trans==='Otomatik'));
 assert(c('Egea Station Wagon','2021').every(v=>v.body==='Station Wagon'&&v.trans==='Manuel'));
 assert(c('Egea Cross Wagon','2023').some(v=>v.pack==='Lounge'&&v.fuel==='Hibrit'&&v.trans==='Otomatik'));
 assert(!c('Egea Cross Wagon','2023').some(v=>v.engine==='1.4 Fire 95 HP'));
});
test('Topolino micro-vehicle body and electric selections are represented explicitly',()=>{
 const c=rows.filter(v=>v.brand==='Fiat'&&v.model==='Topolino');
 assert.equal(c.length,7);
 assert(c.every(v=>v.body==='Mikro Araç (L6e)'&&v.fuel==='Elektrik'&&v.cc===null&&v.hp===8&&v.trans==='Otomatik'));
 assert(c.some(v=>v.year==='2024'&&v.pack==='Dolcevita'));
 assert(!c.some(v=>v.year==='2026'&&v.pack==='Dolcevita'));
});
test('New Fiat models and Ulysse match exact documented model years',()=>{
 const c=(m,y)=>rows.filter(v=>v.brand==='Fiat'&&v.model===m&&v.year===y);
 for(const m of ['Fastback','Grizzly']){
  assert.equal(c(m,'2026').length,4);
  assert(c(m,'2026').every(v=>(v.fuel==='Benzin'&&v.hp===100&&v.trans==='Manuel')||(v.fuel==='Hibrit'&&v.hp===145&&v.trans==='Otomatik')));
 }
 assert(c('Ulysse','2025').every(v=>v.cc===1997&&v.hp===177&&v.body==='MPV'));
 assert(c('Ulysse','2026').every(v=>v.cc===2184&&v.hp===180&&v.trans==='Otomatik'));
 assert(c('Grande Panda','2025').some(v=>v.fuel==='Hibrit'&&v.hp===110&&v.pack==='Icon'));
 assert(c('Grande Panda','2026').every(v=>v.fuel==='Elektrik'));
 assert(c('600','2025').some(v=>v.fuel==='Hibrit'&&v.pack==='Urban'&&v.hp===136));
});

test('2016 Egea sedan, hatchback and station wagon preserve exact trims and gearboxes',()=>{
 const c=(m,y='2016')=>rows.filter(v=>v.brand==='Fiat'&&v.model===m&&v.year===y&&v.sourceStatus==='verified');
 const s=c('Egea'),h=c('Egea Hatchback'),w=c('Egea Station Wagon');
 assert.equal(s.length,12);assert.equal(h.length,13);assert.equal(w.length,7);
 assert(s.some(v=>v.pack==='Comfort'&&v.hp===120&&v.trans==='Otomatik'));
 assert(s.some(v=>v.pack==='Lounge'&&v.engine==='1.4 Fire 95 HP'));
 assert(!s.some(v=>v.pack==='Urban Plus'||v.pack==='Lounge Plus'));
 assert(h.some(v=>v.pack==='Lounge Plus'&&v.engine==='1.4 T-Jet 120 HP'&&v.trans==='Manuel'));
 assert(h.some(v=>v.pack==='Easy Plus'&&v.hp===120&&v.trans==='Otomatik'));
 assert(w.some(v=>v.pack==='Urban Plus'&&v.hp===120&&v.trans==='Otomatik'));
 assert(w.every(v=>v.body==='Station Wagon'));
 assert.equal(c('Egea','2015').length,6);
 assert(c('Egea','2015').every(v=>v.trans==='Manuel'));
});
test('Egea 2018–2024 audit verifies period and body combinations',()=>{
 const c=(m,y)=>rows.filter(v=>v.brand==='Fiat'&&v.model===m&&v.year===y&&v.sourceStatus==='verified');
 assert(c('Egea Hatchback','2018').some(v=>v.pack==='Mirror'&&v.hp===120&&v.trans==='Otomatik'));
 assert(c('Egea Station Wagon','2018').some(v=>v.pack==='Mirror'&&v.hp===95&&v.trans==='Manuel'));
 assert(c('Egea','2019').some(v=>v.pack==='Urban Plus'&&v.hp===120&&v.trans==='Otomatik'));
 assert(c('Egea Hatchback','2019').some(v=>v.pack==='Sport'&&v.hp===120&&v.trans==='Otomatik'));
 assert(c('Egea','2023').some(v=>v.pack==='Limited'&&v.fuel==='Hibrit'));
 assert.equal(c('Egea Cross Wagon','2024').length,5);
 assert(c('Egea Cross','2024').some(v=>v.pack==='Limited'&&v.fuel==='Hibrit'));
 assert(c('Egea','2024').some(v=>v.pack==='Easy'&&v.hp===130&&v.trans==='Manuel'));
 assert(!c('Egea','2024').some(v=>v.pack==='Urban Plus'));
});

test('Grande Punto and Punto Evo preserve verified generations and powertrain restrictions',()=>{
 const c=(m,y)=>rows.filter(v=>v.brand==='Fiat'&&v.model===m&&v.year===y&&v.sourceStatus==='verified');
 assert(c('Grande Punto','2006').some(v=>v.hp===95&&v.pack==='Emotion'));
 assert(c('Grande Punto','2007').some(v=>v.hp===90&&v.pack==='Emotion'&&v.trans==='Otomatik'));
 assert(c('Grande Punto','2009').some(v=>v.hp===120&&v.pack==='Sport'&&v.trans==='Manuel'));
 assert(c('Grande Punto','2009').some(v=>v.hp===75&&v.pack==='Fun'));
 assert(c('Punto Evo','2011').some(v=>v.pack==='My Life'&&v.hp===77&&v.trans==='Otomatik'));
 assert(c('Punto Evo','2011').some(v=>v.hp===105&&v.trans==='Manuel'));
 assert(c('Punto Evo','2011').filter(v=>v.hp===105).every(v=>v.trans==='Manuel'));
 assert(c('Punto','2012').some(v=>v.hp===95&&v.trans==='Otomatik'&&v.pack==='Lounge'));
 assert(c('Punto','2012').some(v=>v.hp===77&&v.trans==='Manuel'&&v.pack==='Pop'));
 assert(c('Punto','2014').some(v=>v.hp===75&&v.pack==='Urban'));
 assert.equal(c('Punto','2016').length,1);
});
test('Fiat 500 and Panda intermediate model years preserve documented trim, fuel and drive',()=>{
 const c=(m,y)=>rows.filter(v=>v.brand==='Fiat'&&v.model===m&&v.year===y&&v.sourceStatus==='verified');
 assert(c('500','2016').some(v=>v.pack==='Cult'&&v.trans==='Otomatik'));
 assert(c('500C','2016').every(v=>v.body==='Cabrio'&&v.trans==='Otomatik'));
 assert(c('500X','2016').some(v=>v.hp===170&&v.drive==='4x4'&&v.trans==='Otomatik'));
 assert(c('500X','2019').some(v=>v.hp===120&&v.fuel==='Dizel'&&v.trans==='Otomatik'));
 assert(c('Panda','2016').some(v=>v.pack==='Cross'&&v.drive==='4x4'&&v.hp===80));
 assert(c('500L','2021').every(v=>v.hp===95&&v.trans==='Manuel'));
 assert(c('500C','2023').every(v=>v.fuel==='Hibrit'&&v.body==='Cabrio'));
});

test('New Fiat historical rows preserve specific gear and trim relationships',()=>{
 const c=(m,y)=>rows.filter(v=>v.brand==='Fiat'&&v.model===m&&v.year===y);
 assert(c('Freemont','2013').some(v=>v.pack==='Urban'&&v.trans==='Manuel'&&v.drive==='Önden Çekiş'));
 assert(c('Freemont','2014').some(v=>v.pack==='Cross'&&v.trans==='Otomatik'&&v.drive==='4x4'));
 assert(c('Freemont','2015').every(v=>v.trans==='Otomatik'&&v.drive==='4x4'));
 assert(c('500L','2014').some(v=>v.pack==='Popstar'&&v.hp===85&&v.trans==='Otomatik'));
 assert(!c('500L','2014').some(v=>v.hp===105&&v.trans==='Otomatik'));
 assert(c('500L Living','2014').some(v=>v.pack==='Lounge Opening Edition'&&v.hp===120&&v.trans==='Manuel'));
 assert(c('Panda','2014').some(v=>v.pack==='Lounge'&&v.hp===85&&v.trans==='Otomatik'));
 assert(c('Sedici','2007').some(v=>v.drive==='4x4'&&v.trans==='Manuel'&&v.hp===107));
 assert(c('Linea','2014').some(v=>v.pack==='Easy'&&v.hp===105&&v.trans==='Manuel'));
});

test('Fiat early Panda, Punto, Stilo, Marea, Palio and Idea combinations are available',()=>{
 const c=(m,y)=>rows.filter(v=>v.brand==='Fiat'&&v.model===m&&v.year===y);
 for(const y of ['2004','2005','2006']){
  for(const trans of ['Manuel','Otomatik'])assert(c('Panda',y).some(v=>v.pack==='Dynamic'&&v.hp===60&&v.cc===1242&&v.trans===trans));
 }
 assert(c('Panda','2005').some(v=>v.pack==='Climbing'&&v.drive==='4x4'&&v.trans==='Manuel'));
 assert(c('Panda','2011').some(v=>v.pack==='Active'&&v.hp===69&&v.trans==='Manuel'));
 assert(c('Panda','2011').some(v=>v.pack==='Dynamic'&&v.hp===69&&v.trans==='Manuel'));
 for(const y of ['2004','2005'])assert(c('Punto',y).some(v=>v.pack==='Dynamic'&&v.fuel==='Dizel'&&v.cc===1248&&v.hp===70&&v.trans==='Manuel'));
 assert(c('Stilo','2003').some(v=>v.pack==='Active'&&v.body==='Station Wagon'&&v.hp===103));
 assert(c('Stilo','2006').some(v=>v.pack==='Active'&&v.cc===1368&&v.hp===95&&v.trans==='Manuel'));
 assert(c('Marea','1998').some(v=>v.pack==='ELX'&&v.cc===1581&&v.trans==='Otomatik'));
 assert(c('Marea','2001').some(v=>v.pack==='HLX'&&v.cc===1998&&v.hp===154));
 assert(c('Palio','1999').some(v=>v.pack==='EL'&&v.cc===1372&&v.hp===71));
 assert(c('Idea','2006').some(v=>v.pack==='Active'&&v.fuel==='Dizel'&&v.trans==='Manuel'));
});

test('Early Fiat 500 configurations keep model, engine and cabrio body relationships',()=>{
 const f=(model,y)=>rows.filter(v=>v.brand==='Fiat'&&v.model===model&&v.year===y);
 assert(f('500','2009').filter(v=>v.fuel==='Dizel').length===3);
 assert(f('500','2009').some(v=>v.pack==='Pop'&&v.hp===69&&v.trans==='Otomatik'));
 assert(f('500','2010').some(v=>v.pack==='Sport'&&v.hp===100&&v.trans==='Otomatik'));
 assert(f('500C','2010').every(v=>v.body==='Cabrio'));
 assert(f('500C','2012').some(v=>v.cc===1242&&v.hp===69&&v.trans==='Otomatik'));
 assert(f('500C','2013').some(v=>v.cc===1368&&v.hp===100&&v.trans==='Otomatik'));
});
test('Renault Clio and Sport Tourer years preserve exact model and gearbox relationships',()=>{
 const r=(model,y)=>rows.filter(v=>v.brand==='Renault'&&v.model===model&&v.year===y);
 for(const y of ['2013','2014']){
  assert.equal(r('Clio',y).length,14);
  assert(r('Clio',y).some(v=>v.pack==='Touch'&&v.hp===90&&v.fuel==='Dizel'&&v.trans==='Otomatik'));
  assert(r('Clio',y).filter(v=>v.hp===75).every(v=>v.trans==='Manuel'));
 }
 assert(r('Clio','2015').some(v=>v.pack==='Connect'&&v.trans==='Otomatik'));
 assert(r('Clio','2017').some(v=>v.pack==='GT Line'&&v.hp===120&&v.trans==='Manuel'));
 assert(r('Clio Sport Tourer','2017').length===5);
 assert(r('Clio Sport Tourer','2017').every(v=>v.body==='Station Wagon'));
 assert(!r('Clio Sport Tourer','2017').some(v=>v.engine==='0.9 TCe 90 HP'));
});
test('Renault historical models keep factory engine, fuel, drive and transmission choices',()=>{
 const r=(model,y)=>rows.filter(v=>v.brand==='Renault'&&v.model===model&&v.year===y);
 for(const y of ['2016','2017']){
  assert(r('Megane Sedan',y).some(v=>v.hp===130&&v.cc===1198&&v.trans==='Otomatik'&&v.pack==='Icon'));
  assert(r('Megane Hatchback',y).some(v=>v.hp===130&&v.cc===1197&&v.trans==='Manuel'));
  assert(r('Symbol',y).some(v=>v.pack==='Touch'&&v.hp===90&&v.trans==='Yarı otomatik'));
  assert(r('Kadjar',y).filter(v=>v.drive==='4x4').every(v=>v.hp===130&&v.fuel==='Dizel'&&v.trans==='Manuel'));
  assert(r('Talisman',y).some(v=>v.pack==='Icon'&&v.hp===160&&v.trans==='Otomatik'));
  assert(r('Talisman',y).some(v=>v.pack==='Touch'&&v.hp===110&&v.trans==='Otomatik'));
 }
 assert(r('Fluence','2015').some(v=>v.pack==='Touch'&&v.hp===115&&v.trans==='Otomatik'));
 assert(r('Captur','2015').some(v=>v.pack==='Outdoor'&&v.trans==='Otomatik'));
 assert(!r('Captur','2015').some(v=>v.pack==='Outdoor'&&v.engine==='0.9 TCe 90 HP'));
});
test('Fiat historical gaps and 2024 Cabrio retain engine specifications',()=>{
 const f=(model,y)=>rows.filter(v=>v.brand==='Fiat'&&v.model===model&&v.year===y);
 assert(f('500','2013').some(v=>v.pack==='Lounge'&&v.hp===69&&v.trans==='Otomatik'));
 for(const y of ['2008','2010']){
  assert(f('Panda',y).some(v=>v.pack==='Active'&&v.cc===1108&&v.hp===54&&v.trans==='Manuel'));
  assert(f('Panda',y).some(v=>v.pack==='Dynamic'&&v.cc===1242&&v.hp===60&&v.trans==='Otomatik'));
 }
 assert(f('Palio Weekend','1999').some(v=>v.pack==='HL'&&v.body==='Station Wagon'&&v.cc===1581));
 assert(f('500C','2024').some(v=>v.fuel==='Hibrit'&&v.body==='Cabrio'&&v.trans==='Manuel'));
});
test('Fluence and Megane historical years distinguish BVA, CVT, EDC and body families',()=>{
 const r=(model,y)=>rows.filter(v=>v.brand==='Renault'&&v.model===model&&v.year===y);
 assert(r('Fluence','2011').some(v=>v.pack==='Extreme Edition'&&v.hp===105&&v.fuel==='Benzin'&&v.trans==='Otomatik'));
 assert(r('Fluence','2012').some(v=>v.pack==='Bold Edition'&&v.hp===110&&v.trans==='Manuel'));
 assert(!r('Fluence','2012').some(v=>v.pack==='Icon'));
 assert(r('Fluence','2013').some(v=>v.pack==='Icon'&&v.hp===115&&v.trans==='Otomatik'));
 assert(r('Fluence','2014').some(v=>v.pack==='Icon Bej'&&v.hp===110&&v.fuel==='Dizel'&&v.trans==='Otomatik'));
 assert(r('Megane Hatchback','2014').some(v=>v.pack==='Play'&&v.hp===115&&v.trans==='Otomatik'));
 assert(r('Megane Coupe','2012').every(v=>v.body==='Coupe'));
 assert(r('Megane Cabriolet','2013').every(v=>v.body==='Cabrio'));
 assert(r('Megane Sport Tourer','2014').every(v=>v.body==='Station Wagon'));
});
test('Renault later SUVs and older Symbol, Scenic, Latitude selections are model-year specific',()=>{
 const r=(model,y)=>rows.filter(v=>v.brand==='Renault'&&v.model===model&&v.year===y);
 assert(r('Captur','2020').some(v=>v.pack==='Icon'&&v.cc===1333&&v.hp===155&&v.fuel==='Benzin'));
 assert(r('Captur','2022').some(v=>v.pack==='R.S. Line'&&v.hp===155&&v.fuel==='Hibrit'&&v.trans==='Otomatik'));
 assert(r('Symbol','2011').some(v=>v.pack==='Collection Limited Edition'&&v.hp===65&&v.trans==='Manuel'));
 assert(r('Symbol','2018').some(v=>v.pack==='Touch'&&v.trans==='Yarı otomatik'));
 assert(r('Kadjar','2019').some(v=>v.pack==='Touch Roof'&&v.hp===160&&v.trans==='Otomatik'));
 assert(r('Koleos','2018').some(v=>v.pack==='Icon'&&v.cc===1598&&v.trans==='Otomatik'));
 assert(r('Latitude','2012').some(v=>v.pack==='Executive'&&v.cc===1995&&v.trans==='Otomatik'));
 assert(r('Grand Scenic','2013').every(v=>v.body==='MPV'));
});
test('Sahibinden listing evidence adds specific Grande Punto automatic and Megane Expression options',()=>{
 const find=(brand,model,year,engine,pack)=>rows.find(v=>v.brand===brand&&v.model===model&&v.year===year&&v.engine===engine&&v.pack===pack&&v.trans==='Otomatik');
 for(const [year,pack] of [['2007','Dynamic'],['2008','Active'],['2011','Active']]){
  const v=find('Fiat','Grande Punto',year,'1.4 Fire 77 HP',pack);
  assert(v&&v.cc===1368&&v.fuel==='Benzin'&&v.body==='HB'&&v.sources.some(s=>s.startsWith('https://www.sahibinden.com/')));
 }
 const v=find('Renault','Megane Hatchback','2012','1.5 dCi 110 HP','Expression');
 assert(v&&v.cc===1461&&v.fuel==='Dizel'&&v.body==='HB');
});

test('Fiat 2011 selected 500 and 500C versions retain distinct diesel outputs and gearbox choices',()=>{
 const f=model=>rows.filter(v=>v.brand==='Fiat'&&v.year==='2011'&&v.model===model&&v.sourceStatus==='verified');
 assert(f('500').filter(v=>v.hp===75&&v.fuel==='Dizel').length===3);
 assert(f('500').filter(v=>v.hp===75&&v.fuel==='Dizel').every(v=>v.trans==='Manuel'&&v.body==='HB'));
 assert(f('500C').some(v=>v.pack==='Lounge'&&v.hp===69&&v.trans==='Otomatik'&&v.body==='Cabrio'));
 assert(f('500C').some(v=>v.pack==='Pop'&&v.hp===95&&v.fuel==='Dizel'&&v.trans==='Manuel'));
});
test('Renault Taliant launch years distinguish LPG and CVT',()=>{
 const t=year=>rows.filter(v=>v.brand==='Renault'&&v.model==='Taliant'&&v.year===year&&v.sourceStatus==='verified');
 assert(t('2021').some(v=>v.pack==='Touch'&&v.hp===100&&v.fuel==='Benzin & LPG'&&v.trans==='Manuel'));
 assert(t('2021').filter(v=>v.fuel==='Benzin & LPG').every(v=>v.trans==='Manuel'));
 assert(t('2022').some(v=>v.pack==='Touch'&&v.hp===90&&v.trans==='Otomatik'));
});
test('Renault 2026 new models retain selected market-specific engine and transmission relationships',()=>{
 const r=model=>rows.filter(v=>v.brand==='Renault'&&v.model===model&&v.year==='2026'&&v.sourceStatus==='verified');
 assert(r('Clio').some(v=>v.pack==='Esprit Alpine'&&v.hp===115&&v.trans==='Otomatik'));
 assert.equal(r('Boreal').length,6);
 assert(r('Boreal').filter(v=>v.hp===150).every(v=>v.drive==='4x4'&&v.fuel==='Hibrit'));
 assert(r('Duster').some(v=>v.hp===160&&v.cc===1789&&v.trans==='Otomatik'));
 assert(r('Duster').filter(v=>v.hp===150).every(v=>v.drive==='4x4'&&v.trans==='Otomatik'));
 assert(r('Duster').some(v=>v.hp===120&&v.fuel==='Benzin & LPG'&&v.trans==='Manuel'));
 assert(r('R5 E-Tech').every(v=>v.fuel==='Elektrik'&&v.cc===null&&v.trans==='Otomatik'));
 assert(r('Scenic E-Tech').some(v=>v.pack==='Esprit Alpine'&&v.hp===220&&v.body==='SUV'));
});

test('Fiat 500 model-year 2011 petrol automatic combinations have period-specific evidence',()=>{
 const list=rows.filter(v=>v.brand==='Fiat'&&v.model==='500'&&v.year==='2011'&&v.trans==='Otomatik'&&v.fuel==='Benzin');
 for(const hp of [69,100])for(const pack of ['Pop','Sport','Lounge']){
  assert(list.some(v=>v.hp===hp&&v.pack===pack&&v.body==='HB'));
 }
 assert(!list.some(v=>v.pack==='Cult'));
});

test('Renault 2010 Symbol selected diesel variants retain the year-specific package and manual gearbox',()=>{
 const list=rows.filter(v=>v.brand==='Renault'&&v.model==='Symbol'&&v.year==='2010'&&v.fuel==='Dizel');
 assert.equal(list.length,5);
 assert(list.every(v=>v.cc===1461&&v.trans==='Manuel'&&v.body==='Sedan'&&v.drive==='Önden Çekiş'));
 assert.deepEqual(list.filter(v=>v.hp===65).map(v=>v.pack),['Authentique','Expression','Expression Plus']);
 assert.deepEqual(list.filter(v=>v.hp===85).map(v=>v.pack),['Expression','Expression Plus']);
 assert(!list.some(v=>v.hp===80));
});

test('New Fiat 500 historical options preserve model year, body and gearbox',()=>{
 const f=(model,y)=>rows.filter(v=>v.brand==='Fiat'&&v.model===model&&v.year===y&&v.sourceStatus==='verified');
 for(const hp of [69,100]) for(const pack of ['Pop','Sport','Lounge'])
  assert(f('500','2011').some(v=>v.hp===hp&&v.pack===pack&&v.trans==='Manuel'&&v.body==='HB'));
 assert(f('500','2011').some(v=>v.pack==='Gucci'&&v.hp===69&&v.trans==='Manuel'));
 assert(f('500C','2012').some(v=>v.pack==='Gucci'&&v.trans==='Otomatik'&&v.body==='Cabrio'));
 assert(f('Panda','2009').some(v=>v.hp===54&&v.cc===1108&&v.trans==='Manuel'));
});
test('Added Renault selections retain body, trim, motor and actual model year relations',()=>{
 const r=(model,y)=>rows.filter(v=>v.brand==='Renault'&&v.model===model&&v.year===y&&v.sourceStatus==='verified');
 assert.equal(r('Clio','2012').filter(v=>['Joy','Touch','Icon'].includes(v.pack)).length,10);
 assert(r('Clio','2012').filter(v=>['Joy','Touch','Icon'].includes(v.pack)).every(v=>v.trans==='Manuel'));
 assert.equal(r('Clio Sport Tourer','2018').length,6);
 assert(r('Clio Sport Tourer','2018').every(v=>v.body==='Station Wagon'));
 assert(r('Clio Sport Tourer','2018').some(v=>v.pack==='Touch'&&v.hp===90&&v.trans==='Otomatik'));
 assert.equal(r('Megane E-Tech','2024').length,2);
 assert(r('Megane E-Tech','2024').every(v=>v.fuel==='Elektrik'&&v.cc===null));
 for(const year of ['2020','2021','2022']) assert(r('Koleos',year).some(v=>v.hp===160&&v.pack==='Icon'&&v.trans==='Otomatik'));
 assert(r('Kadjar','2020').some(v=>v.pack==='Touch Roof'&&v.hp===160&&v.trans==='Otomatik'));
 assert(r('Talisman','2021').some(v=>v.pack==='Icon'&&v.hp===160&&v.cc===1332));
 for(const year of ['2020','2021'])assert(r('Zoe',year).some(v=>v.pack==='Zen'&&v.hp===108&&v.cc===null&&v.fuel==='Elektrik'));
 assert(r('Symbol','2009').some(v=>v.pack==='Expression'&&v.hp===85&&v.trans==='Manuel'));
 assert(r('Symbol','2010').some(v=>v.pack==='Expression Plus'&&v.cc===1390&&v.fuel==='Benzin'));
 assert(r('Megane Hatchback','2010').some(v=>v.pack==='Impressor'&&v.cc===1397&&v.hp===130&&v.trans==='Manuel'));
 assert(r('Megane Hatchback','2010').some(v=>v.pack==='Dynamique'&&v.hp===105&&v.fuel==='Benzin'&&v.trans==='Otomatik'));
});
