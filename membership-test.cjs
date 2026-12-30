const assert=require('node:assert/strict');
const {createHandler}=require('./api/membership');
const c={enabled:true,origin:'https://www.carmezat.com',url:'https://test.supabase.co',key:'sb_publishable_test',terms:'https://www.carmezat.com/terms',privacy:'https://www.carmezat.com/privacy',termsVersion:'1',kvkkVersion:'1',methods:{google:true,apple:true,sms:true,email:true}};
let calls=[],profile=null;
const u={id:'abc',email:'test@example.test',user_metadata:{name:'Test Person'}};
const mocked=(url,key,opts)=>{
 const user=()=>({data:{user:u},error:null});
 return {auth:{
  signInWithOAuth:async({provider,options})=>{calls.push(['oauth',provider,options]);opts.cookies.setAll([{name:'__Host-cm-auth-code-verifier',value:'sample',options:{maxAge:600}}]);return {data:{url:url+'/auth/v1/authorize?provider='+provider},error:null}},
  exchangeCodeForSession:async(code)=>{calls.push(['callback',code]);return {error:null}},
  signInWithOtp:async(x)=>{calls.push(['send',x]);return {error:null}},
  verifyOtp:async(x)=>{calls.push(['verify',x]);return {data:{user:u,session:{access_token:'test'}},error:null}},
  getUser:async()=>user(),signOut:async()=>({error:null})
 },rpc:async(name,args)=>{calls.push(['rpc',args]);profile={name:args.p_name,terms_version:'1',kvkk_version:'1',accepted_at:'now'};return {error:null}},
 from:(table)=>({select(){return this},eq(){return this},async maybeSingle(){return {data:table==='cm_membership_profiles'?profile:{terms_version:'1',kvkk_version:'1'},error:null}}})}
};
const handler=createHandler(mocked,()=>c);
async function req(body,opts={}){
 const req={method:opts.method||'POST',url:opts.url||'/api/membership',headers:{origin:c.origin,'sec-fetch-site':'same-origin','content-type':'application/json',...opts.headers},body};
 const res={headers:{},setHeader(k,v){this.headers[k]=v},end(v){this.body=v?JSON.parse(v):null}};
 await (opts.handler||handler)(req,res);return res;
}
(async()=>{
 let r=await req(null,{method:'GET',handler:createHandler(()=>{throw Error('must not call')},()=>({...c,enabled:false}))});
 assert.equal(r.body.enabled,false);
 r=await req({action:'oauth',provider:'google',notice:true},{handler:createHandler(()=>{throw Error('must not call')},()=>({...c,enabled:false}))});assert.equal(r.statusCode,503);
 r=await req({action:'oauth',provider:'google',notice:true},{headers:{origin:'https://evil.test'}});assert.equal(r.statusCode,403);assert.equal(calls.length,0);
 r=await req({action:'oauth',provider:'evil',notice:true});assert.equal(r.statusCode,400);
 for(const provider of ['google','apple']){
  r=await req({action:'oauth',provider,notice:true});assert(r.body.url.startsWith(c.url));assert(r.headers['Set-Cookie'][0].includes('Secure; HttpOnly; SameSite=Lax'));assert.equal(calls.at(-1)[2].redirectTo,c.origin+'/api/membership?callback=1')
 }
 r=await req(null,{method:'GET',url:'/api/membership?callback=1&code=sample'});assert.equal(r.statusCode,303);assert.equal(r.headers.Location,c.origin+'/?membership=account');
 r=await req({action:'send_code',mode:'login',method:'sms',identifier:'+905551234567',notice:true});assert.equal(r.body.step,'verify');assert.equal(calls.at(-1)[1].options.shouldCreateUser,false);
 r=await req({action:'send_code',mode:'register',method:'sms',identifier:'+905551234567',notice:true});assert.equal(calls.at(-1)[1].options.shouldCreateUser,true);
 r=await req({action:'verify_code',method:'sms',identifier:'+905551234567',token:'x'});assert.equal(r.statusCode,400);
 r=await req({action:'verify_code',method:'sms',identifier:'+905551234567',token:'123456'});assert.equal(r.body.step,'account');
 r=await req({action:'session'});assert.equal(r.body.complete,false);assert.equal(r.body.eids,'not_connected');
 r=await req({action:'complete',name:'Test Person',acceptTerms:true,termsVersion:'old',kvkkVersion:'1'});assert.equal(r.statusCode,400);
 r=await req({action:'complete',name:'Test Person',acceptTerms:true,termsVersion:'1',kvkkVersion:'1'});assert.equal(r.body.complete,true);assert.equal(calls.at(-1)[1].p_name,'Test Person');
 r=await req({action:'logout'});assert.equal(r.body.ok,true);
 console.log('PASS mocked API: disabled gate, origin check, provider allowlist, OAuth redirect/cookies, callback, SMS login vs signup, OTP validation, authenticated profile, terms version and logout. No external requests.');
})().catch(e=>{console.error(e);process.exit(1)});
