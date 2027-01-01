const test=require('node:test');
const assert=require('node:assert/strict');
const {createHandler,parsePrefix,config}=require('../api/catalogue.js');
const conf={enabled:true,url:'https://test.supabase.co',key:'sb_publishable_test'};
const run=async(handler,url,method='GET')=>{
  let body,headers={};const res={setHeader:(k,v)=>headers[k]=v,end:v=>body=JSON.parse(v)};
  await handler({method,url},res);
  return {status:res.statusCode,headers,body};
};
test('Production and secret keys cannot enable this development endpoint',()=>{
  assert.equal(config({VERCEL_ENV:'production',SUPABASE_URL:conf.url,SUPABASE_PUBLISHABLE_KEY:conf.key}).enabled,false);
  assert.equal(config({VERCEL_ENV:'preview',SUPABASE_URL:conf.url,SUPABASE_PUBLISHABLE_KEY:'sb_secret_never'}).enabled,false);
  assert.equal(config({VERCEL_ENV:'preview',SUPABASE_URL:conf.url,SUPABASE_PUBLISHABLE_KEY:conf.key}).enabled,true);
  assert.equal(config({VERCEL_ENV:'preview',SUPABASE_URL:'https://example.com',SUPABASE_PUBLISHABLE_KEY:conf.key}).enabled,false);
});
test('Reject invalid or non-contiguous parameters before querying',()=>{
  for(const s of ['?year=2025','?brand=X&engine=Y','?brand=X&brand=Y','?brand=X&year=zzzz','?brand=%20X','?brand=X&source=secret','?__proto__=x'])assert.throws(()=>parsePrefix('/api/catalogue'+s));
  assert.deepEqual({...parsePrefix('/api/catalogue?brand=Volkswagen&year=2025')},{brand:'Volkswagen',year:'2025'});
});
test('Only one prefix is sent and individual options returned',async()=>{
  const handler=createHandler(async(url,opts)=>{
    assert.equal(url,conf.url+'/rest/v1/rpc/cm_catalogue_choices');
    assert.equal(opts.headers.apikey,conf.key);
    assert.deepEqual(JSON.parse(opts.body),{p_prefix:{brand:'Volkswagen',year:'2025'}});
    return {ok:true,json:async()=>({step:'model',options:['Golf']})};
  },()=>conf);
  const result=await run(handler,'/api/catalogue?brand=Volkswagen&year=2025');
  assert.equal(result.status,200);assert.deepEqual(result.body,{ok:true,step:'model',options:['Golf']});
  assert.equal(result.headers['Cache-Control'],'no-store');
});
test('No mutation, no query when disabled, no upstream error details',async()=>{
  const blocked=createHandler(()=>assert.fail('No request'),()=>({...conf,enabled:false}));
  assert.equal((await run(blocked,'/api/catalogue')).status,503);
  assert.equal((await run(blocked,'/api/catalogue','POST')).status,405);
  const failure=createHandler(async()=>{throw Error('private_error')},()=>conf);
  assert.deepEqual((await run(failure,'/api/catalogue')).body,{ok:false,code:'catalogue_unavailable'});
});
test('Exact vehicle responses omit internal provenance and refuse incorrect rows',async()=>{
  const prefix={brand:'Volkswagen',year:'2025',model:'Golf',fuel:'Hibrit',engine:'1.5 eTSI 150 HP',trans:'Otomatik',pack:'R-Line'};
  const url='/api/catalogue?'+new URLSearchParams(prefix);
  const handler=row=>createHandler(async()=>({ok:true,json:async()=>({step:'vehicle',vehicle:row})}),()=>conf);
  const result=await run(handler({...prefix,id:'321',cc:1498,hp:150,body:'HB',drive:'Önden Çekiş',sources:['not returned'],source_status:'verified'}),url);
  assert.equal(result.status,200);assert(!('sources' in result.body.vehicle));assert.equal(result.body.vehicle.hp,150);
  assert.equal((await run(handler(null),url)).status,404);
  assert.equal((await run(handler({...prefix,pack:'wrong'}),url)).status,503);
});
