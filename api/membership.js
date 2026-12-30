'use strict';
/* No privileged key, no password or tokens in browser storage. Enable after QA/legal approval. */
const flag = (name) => process.env[name] === 'true';
function config() {
  const origin = process.env.CM_SITE_ORIGIN || 'https://www.carmezat.com';
  const url = process.env.CM_SUPABASE_URL || process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key = process.env.CM_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';
  const terms = process.env.CM_TERMS_URL || '', privacy = process.env.CM_KVKK_URL || '';
  const termsVersion=process.env.CM_TERMS_VERSION||'', kvkkVersion=process.env.CM_KVKK_VERSION||'';
  const legalURL = (value) => {try { return new URL(value).protocol==='https:' && new URL(value).origin===origin; } catch {return false;}};
  const validOrigin = (()=>{try{return new URL(origin).origin===origin && origin.startsWith('https://');}catch{return false;}})();
  const validProvider = (()=>{try{return new URL(url).origin===url && url.startsWith('https://');}catch{return false;}})();
  const methods={google:flag('CM_AUTH_GOOGLE'),apple:flag('CM_AUTH_APPLE'),sms:flag('CM_AUTH_SMS'),email:flag('CM_AUTH_EMAIL')};
  const enabled = Object.values(methods).some(Boolean) && flag('CM_MEMBERSHIP_ENABLED') && validOrigin && validProvider &&
    key.startsWith('sb_publishable_') && legalURL(terms) && legalURL(privacy) && !!termsVersion && !!kvkkVersion;
  return {enabled,origin,url,key,terms,privacy,termsVersion,kvkkVersion,methods};
}
function cookieJar(req,res){
  const cookies=new Map();
  for(const piece of String(req.headers.cookie||'').split(';')){
    const n=piece.indexOf('=');if(n<1)continue;
    const name=piece.slice(0,n).trim();
    if(!name.startsWith('__Host-cm-auth'))continue;
    try{cookies.set(name,decodeURIComponent(piece.slice(n+1).trim()))}catch{}
  }
  const outgoing=[];
  return {
    getAll:()=>Array.from(cookies,([name,value])=>({name,value})),
    setAll(items){
      for(const {name,value,options={}} of items){
        if(!/^__Host-cm-auth(?:[.-][a-z0-9.-]+)?$/i.test(name))throw Error('Cookie name');
        if(options.maxAge===0)cookies.delete(name);else cookies.set(name,value);
        let c=name+'='+encodeURIComponent(value)+'; Path=/; Secure; HttpOnly; SameSite=Lax';
        if(Number.isFinite(options.maxAge))c+='; Max-Age='+Math.max(0,Math.min(604800,Math.floor(options.maxAge)));
        if(options.expires instanceof Date)c+='; Expires='+options.expires.toUTCString();
        outgoing.push(c);
      }
      res.setHeader('Set-Cookie',outgoing);
    },
    clear(){this.setAll(Array.from(cookies.keys(),name=>({name,value:'',options:{maxAge:0}})))}
  };
}
const emailOK=v=>typeof v==='string'&&v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const phoneOK=v=>typeof v==='string'&&/^\+90[5][0-9]{9}$/.test(v);
const tokenOK=v=>typeof v==='string'&&/^[0-9]{6}$/.test(v);
const nameOK=v=>typeof v==='string'&&v.trim().length>=2&&v.trim().length<=100&&!/[\x00-\x1f\x7f]/.test(v);
function json(res,status,data){res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(data));}
function failure(res,status=400,code='invalid'){return json(res,status,{ok:false,code})}
function redirect(res,destination){res.statusCode=303;res.setHeader('Location',destination);res.end()}
const publicUser=(u)=>({id:u.id,email:u.email||null,phone:u.phone||null,name:u.user_metadata?.full_name||u.user_metadata?.name||null});
function createHandler(createServerClient,readConfig=config){
 return async(req,res)=>{
  res.setHeader('Cache-Control','no-store, private');res.setHeader('Pragma','no-cache');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  const c=readConfig();
  const requestURL=new URL(req.url||'/api/membership',c.origin);
  const callback=requestURL.searchParams.get('callback')==='1';
  if(req.method==='GET'&&!callback)return json(res,200,{ok:true,enabled:c.enabled,methods:c.enabled?c.methods:{google:false,apple:false,sms:false,email:false},terms:c.enabled?c.terms:null,privacy:c.enabled?c.privacy:null,termsVersion:c.enabled?c.termsVersion:null,kvkkVersion:c.enabled?c.kvkkVersion:null});
  if(!c.enabled)return callback?redirect(res,c.origin+'/?membership=unavailable'):failure(res,503,'unavailable');
  if(req.method==='POST'){
    if(req.headers.origin!==c.origin || (req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin'))return failure(res,403,'origin');
    if(!String(req.headers['content-type']||'').toLowerCase().startsWith('application/json'))return failure(res,415,'invalid');
  }else if(!(callback&&req.method==='GET'))return failure(res,405,'method');
  const jar=cookieJar(req,res);
  try{
    const supabase=createServerClient(c.url,c.key,{cookieOptions:{name:'__Host-cm-auth',httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:604800},cookies:jar,auth:{flowType:'pkce'}});
    const auth=supabase.auth;
    if(callback){
      const code=requestURL.searchParams.get('code');
      if(!code||code.length>2048)return redirect(res,c.origin+'/?membership=failed');
      const {error}=await auth.exchangeCodeForSession(code);
      if(error){jar.clear();return redirect(res,c.origin+'/?membership=failed')}
      return redirect(res,c.origin+'/?membership=account');
    }
    const raw=typeof req.body==='string'?req.body:JSON.stringify(req.body||{});
    if(raw.length>8192)return failure(res,413,'invalid');
    let b;try{b=JSON.parse(raw)}catch{return failure(res)}
    if(!b||typeof b!=='object'||Array.isArray(b))return failure(res);
    const failAuth=(e)=>failure(res,e?.status===429?429:400,e?.status===429?'rate':'auth');
    if(b.action==='oauth'){
      if(!['google','apple'].includes(b.provider)||!c.methods[b.provider]||b.notice!==true)return failure(res);
      const {data,error}=await auth.signInWithOAuth({provider:b.provider,options:{redirectTo:c.origin+'/api/membership?callback=1',skipBrowserRedirect:true}});
      if(error)return failAuth(error);
      const target=new URL(data.url);if(target.origin!==c.url)return failure(res,502,'unavailable');
      return json(res,200,{ok:true,url:target.href});
    }
    if(b.action==='send_code'||b.action==='verify_code'){
      const method=b.method,identifier=typeof b.identifier==='string'?b.identifier.trim():'';
      if(!['email','sms'].includes(method)||!c.methods[method]||(method==='email'?!emailOK(identifier):!phoneOK(identifier)))return failure(res);
      const credential=method==='email'?{email:identifier.toLowerCase()}:{phone:identifier};
      if(b.action==='send_code'){
        if(b.notice!==true||!['login','register'].includes(b.mode))return failure(res);
        const {error}=await auth.signInWithOtp({...credential,options:{shouldCreateUser:b.mode==='register',...(method==='sms'?{channel:'sms'}:{})}});
        // Do not disclose account existence. Preserve throttling.
        if(error&&error.status===429)return failure(res,429,'rate');
        if(error&&error.status>=500)return failure(res,503,'unavailable');
        return json(res,200,{ok:true,step:'verify'});
      }
      if(!tokenOK(b.token))return failure(res);
      const {data,error}=await auth.verifyOtp({...credential,token:b.token,type:method==='email'?'email':'sms'});
      if(error||!data.user||!data.session)return failAuth(error);
      return json(res,200,{ok:true,step:'account'});
    }
    if(b.action==='logout'){
      try{await auth.signOut({scope:'local'})}finally{jar.clear()}
      return json(res,200,{ok:true});
    }
    const {data:{user},error}=await auth.getUser(); // authoritative, not an unverified local session
    if(error||!user)return failure(res,401,'session');
    if(b.action==='complete'){
      if(!nameOK(b.name)||b.acceptTerms!==true||b.termsVersion!==c.termsVersion||b.kvkkVersion!==c.kvkkVersion)return failure(res);
      const {error:dbError}=await supabase.rpc('cm_complete_membership',{p_name:b.name.trim(),p_terms_version:c.termsVersion,p_kvkk_version:c.kvkkVersion});
      if(dbError)return failure(res,503,'unavailable');
    }else if(b.action!=='session')return failure(res,400,'invalid');
    const {data:profile,error:profileError}=await supabase.from('cm_membership_profiles').select('name,terms_version,kvkk_version,accepted_at').eq('id',user.id).maybeSingle();
    if(profileError)return failure(res,503,'unavailable');
    const {data:policy,error:policyError}=await supabase.from('cm_membership_policy').select('terms_version,kvkk_version').eq('id',1).maybeSingle();
    if(policyError||!policy)return failure(res,503,'unavailable');
    const complete=!!profile&&profile.terms_version===policy.terms_version&&profile.kvkk_version===policy.kvkk_version;
    return json(res,200,{ok:true,user:publicUser(user),profile:profile||null,complete,eids:'not_connected'});
  }catch{return failure(res,503,'unavailable')}
 }
}
module.exports=async(req,res)=>{
  // Load the official SDK only once provisioning is enabled; the disabled preview never calls the provider.
  const c=config();
  if(!c.enabled)return createHandler(()=>{throw Error('Disabled')},()=>c)(req,res);
  const {createServerClient}=require('@supabase/ssr');
  return createHandler(createServerClient,()=>c)(req,res);
}
module.exports.createHandler=createHandler;
