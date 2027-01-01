'use strict';
// Read-only development API. No privileged database key and no full-dataset response.
const keys=['brand','year','model','fuel','engine','trans','pack'];
const hasOwn=(v,k)=>Object.prototype.hasOwnProperty.call(v,k);
function config(e=process.env){
  const url=e.CM_SUPABASE_URL||e.SUPABASE_URL||e.NEXT_PUBLIC_SUPABASE_URL||'';
  const key=e.CM_SUPABASE_PUBLISHABLE_KEY||e.SUPABASE_PUBLISHABLE_KEY||e.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||'';
  let valid=false;
  try {const u=new URL(url);valid=u.origin===url&&u.protocol==='https:'&&/^[a-z0-9]+\.supabase\.co$/.test(u.hostname)}catch{}
  return {enabled:e.VERCEL_ENV==='preview'&&valid&&key.startsWith('sb_publishable_'),url,key};
}
function parsePrefix(url){
  const parsed=new URL(url||'/api/catalogue','https://catalogue.invalid');
  if(parsed.search.length>2400)throw Error('invalid');
  const prefix=Object.create(null);
  let i=0;
  for(const [k,v] of parsed.searchParams){
    if(!keys.includes(k)||hasOwn(prefix,k)||!v||v.length>180||v.trim()!==v||/[\x00-\x1f\x7f]/.test(v))throw Error('invalid');
    prefix[k]=v;
    i++;
  }
  if(Object.keys(prefix).some(k=>!keys.slice(0,i).includes(k)))throw Error('invalid');
  if(hasOwn(prefix,'year')&&(!/^\d{4}$/.test(prefix.year)||+prefix.year<1886||+prefix.year>2100))throw Error('invalid');
  return prefix;
}
function createHandler(fetcher=fetch,readConfig=config){
  return async(req,res)=>{
    function send(status,data){res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(data))}
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    if(req.method!=='GET'){res.setHeader('Allow','GET');return send(405,{ok:false,code:'method'})}
    const c=readConfig();
    if(!c.enabled)return send(503,{ok:false,code:'catalogue_unavailable'});
    let prefix;
    try{prefix=parsePrefix(req.url)}catch{return send(400,{ok:false,code:'invalid_selection'})}
    try{
      const upstream=await fetcher(c.url+'/rest/v1/rpc/cm_catalogue_choices',{
        method:'POST',headers:{apikey:c.key,'Content-Type':'application/json','Accept':'application/json'},
        body:JSON.stringify({p_prefix:prefix}),signal:AbortSignal.timeout(5000)
      });
      if(!upstream.ok)return send(503,{ok:false,code:'catalogue_unavailable'});
      const data=await upstream.json();
      const step=keys[Object.keys(prefix).length]||'vehicle';
      if(!data||data.step!==step||(step==='vehicle'? !hasOwn(data,'vehicle'): !Array.isArray(data.options)||data.options.some(x=>typeof x!=='string')))return send(503,{ok:false,code:'catalogue_unavailable'});
      if(step==='vehicle') {
        const row=data.vehicle;
        if(row===null)return send(404,{ok:false,code:'not_found'});
        if(!row||keys.some(k=>row[k]!==prefix[k]))return send(503,{ok:false,code:'catalogue_unavailable'});
        const fields=['id',...keys,'cc','hp','body','drive'];
        return send(200,{ok:true,step,vehicle:Object.fromEntries(fields.map(k=>[k,row[k]]))});
      }
      return send(200,{ok:true,step,options:data.options});
    }catch{return send(503,{ok:false,code:'catalogue_unavailable'})}
  };
}
module.exports=createHandler();
module.exports.createHandler=createHandler;
module.exports.parsePrefix=parsePrefix;
module.exports.config=config;
